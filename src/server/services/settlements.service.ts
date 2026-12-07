import {
  DepositEntryType,
  PaymentMethod,
  Prisma,
  ResidentStatus,
  SettlementStatus,
  StayStatus,
  type UserRole,
} from "@prisma/client";
import type { FinalizeSettlementInput, UpsertSettlementDraftInput } from "@/schemas/settlements";
import { db } from "@/server/db";
import { assertBackdateAuthorized } from "@/server/http/backdate";
import { ERROR_CODES } from "@/server/http/error-codes";
import { ConflictError, NotFoundError, UnprocessableError } from "@/server/http/errors";

export interface SettlementContext {
  userId: string;
  organizationId: string;
  propertyId: string;
  userRole?: UserRole;
}

type DbClient = Prisma.TransactionClient | typeof db;

function toDbDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function isSerializationOrUniqueConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === "P2002" || error.code === "P2034")
  );
}

async function getStayDuesAndDeposit(
  client: DbClient,
  propertyId: string,
  stayId: string,
  residentId: string,
  fallbackDeposit: number
) {
  const [depositEntries, invoiceTotals] = await Promise.all([
    client.depositEntry.findMany({
      where: { stayId },
      select: { type: true, amount: true },
    }),
    client.$queryRaw<{ id: string; totalAmount: number; paidAmount: number }[]>`
      SELECT
        i.id,
        COALESCE((SELECT SUM(l.amount) FROM "InvoiceLine" l WHERE l."invoiceId" = i.id), 0)::int AS "totalAmount",
        COALESCE((
          SELECT SUM(pa.amount)
          FROM "PaymentAllocation" pa
          JOIN "Payment" p ON p.id = pa."paymentId"
          WHERE pa."invoiceId" = i.id AND p."reversedAt" IS NULL
        ), 0)::int AS "paidAmount"
      FROM "Invoice" i
      WHERE i."propertyId" = ${propertyId}
        AND i."residentId" = ${residentId}
        AND i."voidedAt" IS NULL
      ORDER BY i."dueDate" ASC, i.period ASC
    `,
  ]);

  let collectedDeposit = 0;
  let hasCollectedEntries = false;
  let hasRefundedEntry = false;

  for (const entry of depositEntries) {
    if (entry.type === DepositEntryType.COLLECTED) {
      hasCollectedEntries = true;
      collectedDeposit += entry.amount;
    } else if (entry.type === DepositEntryType.REFUNDED) {
      hasRefundedEntry = true;
    }
  }

  const depositHeld = hasCollectedEntries ? collectedDeposit : fallbackDeposit;

  const openInvoices = invoiceTotals
    .map((inv) => ({
      id: inv.id,
      balanceDue: Math.max(0, Number(inv.totalAmount) - Number(inv.paidAmount)),
    }))
    .filter((inv) => inv.balanceDue > 0);

  const outstandingDues = openInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0);

  return { depositHeld, hasRefundedEntry, outstandingDues, openInvoices };
}

export async function getSettlement(ctx: { propertyId: string }, stayId: string) {
  const stay = await db.stay.findFirst({
    where: { id: stayId, propertyId: ctx.propertyId },
    include: {
      resident: { select: { id: true, fullName: true } },
      bed: { select: { label: true, room: { select: { name: true } } } },
      settlement: {
        include: { lines: true },
      },
    },
  });

  if (!stay) {
    throw new NotFoundError("Stay not found.");
  }

  const { depositHeld, outstandingDues } = await getStayDuesAndDeposit(
    db,
    ctx.propertyId,
    stay.id,
    stay.residentId,
    stay.depositAmount
  );

  return {
    stayId: stay.id,
    stayStatus: stay.status,
    bedLabel: `${stay.bed.room.name}/${stay.bed.label}`,
    resident: stay.resident,
    depositHeld,
    outstandingDues,
    settlement: stay.settlement
      ? {
          id: stay.settlement.id,
          status: stay.settlement.status,
          depositHeld: stay.settlement.depositHeld,
          duesAdjusted: stay.settlement.duesAdjusted,
          totalDeductions: stay.settlement.totalDeductions,
          refundable: stay.settlement.refundable,
          finalizedAt: stay.settlement.finalizedAt?.toISOString() ?? null,
          lines: stay.settlement.lines.map((l) => ({
            id: l.id,
            label: l.label,
            amount: l.amount,
            reason: l.reason,
          })),
        }
      : null,
  };
}

export async function upsertSettlementDraft(
  ctx: SettlementContext,
  stayId: string,
  input: UpsertSettlementDraftInput
) {
  const stay = await db.stay.findFirst({
    where: { id: stayId, propertyId: ctx.propertyId },
    include: { settlement: true },
  });

  if (!stay) {
    throw new NotFoundError("Stay not found.");
  }

  if (stay.settlement?.status === SettlementStatus.FINALIZED) {
    throw new ConflictError(
      ERROR_CODES.SETTLEMENT_FINALIZED,
      "Settlement has already been finalized."
    );
  }

  const { depositHeld, outstandingDues } = await getStayDuesAndDeposit(
    db,
    ctx.propertyId,
    stay.id,
    stay.residentId,
    stay.depositAmount
  );

  const totalDeductions = input.lines.reduce((sum, l) => sum + l.amount, 0);
  if (totalDeductions > depositHeld) {
    throw new UnprocessableError(
      ERROR_CODES.REFUND_EXCEEDS_REFUNDABLE,
      "Total deductions cannot exceed the security deposit held."
    );
  }

  const maxAdjustable = depositHeld - totalDeductions;
  const duesAdjusted = input.adjustDuesAgainstDeposit
    ? Math.min(outstandingDues, maxAdjustable)
    : 0;
  const refundable = depositHeld - totalDeductions - duesAdjusted;

  if (refundable < 0) {
    throw new UnprocessableError(
      ERROR_CODES.REFUND_EXCEEDS_REFUNDABLE,
      "Refundable amount cannot be negative."
    );
  }

  return db.$transaction(
    async (tx) => {
      const settlement = await tx.settlement.upsert({
        where: { stayId: stay.id },
        update: {
          depositHeld,
          duesAdjusted,
          totalDeductions,
          refundable,
          preparedById: ctx.userId,
          lines: {
            deleteMany: {},
            create: input.lines,
          },
        },
        create: {
          stayId: stay.id,
          status: SettlementStatus.DRAFT,
          depositHeld,
          duesAdjusted,
          totalDeductions,
          refundable,
          preparedById: ctx.userId,
          lines: {
            create: input.lines,
          },
        },
        include: { lines: true },
      });

      await tx.auditLog.create({
        data: {
          organizationId: ctx.organizationId,
          propertyId: ctx.propertyId,
          actorId: ctx.userId,
          action: "SETTLEMENT_DRAFT",
          entityType: "Settlement",
          entityId: settlement.id,
          after: { depositHeld, totalDeductions, duesAdjusted, refundable },
        },
      });

      return settlement;
    },
    { maxWait: 10000, timeout: 15000 }
  );
}

export async function finalizeSettlement(
  ctx: SettlementContext,
  stayId: string,
  input: FinalizeSettlementInput
) {
  assertBackdateAuthorized({
    dateStr: input.endDate,
    userRole: ctx.userRole,
    fieldLabel: "Checkout date",
    allowFuture: true,
  });

  try {
    return await db.$transaction(
      async (tx) => {
        // Lock the Stay row first so subsequent reads run under a post-commit snapshot.
        const lockedRows = await tx.$queryRaw<
          {
            id: string;
            propertyId: string;
            residentId: string;
            startDate: Date;
            status: StayStatus;
            depositAmount: number;
          }[]
        >`
          SELECT id, "propertyId", "residentId", "startDate", status, "depositAmount"
          FROM "Stay"
          WHERE id = ${stayId} AND "propertyId" = ${ctx.propertyId}
          FOR UPDATE
        `;

        const stay = lockedRows[0];
        if (!stay || stay.propertyId !== ctx.propertyId) {
          throw new NotFoundError("Stay not found.");
        }

        const [settlement, duesAndDeposit] = await Promise.all([
          tx.settlement.findUnique({
            where: { stayId: stay.id },
            select: {
              id: true,
              status: true,
              totalDeductions: true,
              duesAdjusted: true,
            },
          }),
          getStayDuesAndDeposit(tx, ctx.propertyId, stay.id, stay.residentId, stay.depositAmount),
        ]);

        const { depositHeld, hasRefundedEntry, outstandingDues, openInvoices } = duesAndDeposit;

        if (settlement?.status === SettlementStatus.FINALIZED || hasRefundedEntry) {
          throw new ConflictError(
            ERROR_CODES.SETTLEMENT_FINALIZED,
            "Settlement has already been finalized."
          );
        }

        if (stay.status !== StayStatus.ACTIVE) {
          throw new ConflictError(
            ERROR_CODES.INVALID_STATE_TRANSITION,
            "Only an active stay can be settled."
          );
        }

        const startStr = stay.startDate.toISOString().slice(0, 10);
        if (input.endDate < startStr) {
          throw new UnprocessableError(
            ERROR_CODES.VALIDATION_ERROR,
            `Checkout date cannot be before check-in date (${startStr}).`
          );
        }

        const totalDeductions = settlement?.totalDeductions ?? 0;
        const duesAdjusted = settlement?.duesAdjusted ?? 0;
        const refundable = depositHeld - totalDeductions - duesAdjusted;

        if (refundable < 0) {
          throw new UnprocessableError(
            ERROR_CODES.REFUND_EXCEEDS_REFUNDABLE,
            "Refundable amount cannot be negative."
          );
        }

        if (outstandingDues - duesAdjusted > 0) {
          throw new UnprocessableError(
            ERROR_CODES.DUES_OUTSTANDING,
            "Outstanding dues must be paid or adjusted against deposit before finalizing."
          );
        }

        const depositEntriesToCreate: Prisma.DepositEntryCreateManyInput[] = [];

        if (duesAdjusted > 0) {
          let remaining = duesAdjusted;
          const allocations: { invoiceId: string; amount: number }[] = [];
          for (const inv of openInvoices) {
            if (remaining <= 0) break;
            const take = Math.min(remaining, inv.balanceDue);
            if (take > 0) {
              allocations.push({ invoiceId: inv.id, amount: take });
              remaining -= take;
            }
          }

          const updatedProperty = await tx.property.update({
            where: { id: ctx.propertyId },
            data: { receiptSeq: { increment: 1 } },
            select: { code: true, receiptSeq: true },
          });

          const periodTag = input.endDate.slice(0, 7).replace("-", "");
          const receiptNumber = `RCP-${updatedProperty.code}-${periodTag}-${String(
            updatedProperty.receiptSeq
          ).padStart(4, "0")}`;

          await tx.payment.create({
            data: {
              propertyId: ctx.propertyId,
              residentId: stay.residentId,
              amount: duesAdjusted,
              method: PaymentMethod.DEPOSIT_ADJUSTMENT,
              reference: `Settlement ${stay.id}`,
              receivedOn: toDbDate(input.endDate),
              receiptNumber,
              idempotencyKey: `settlement-adj-${stay.id}`,
              requestHash: `settlement-adj-${stay.id}`,
              recordedById: ctx.userId,
              allocations: { create: allocations },
            },
          });

          depositEntriesToCreate.push({
            stayId: stay.id,
            type: DepositEntryType.ADJUSTED_TO_DUES,
            amount: duesAdjusted,
            method: PaymentMethod.DEPOSIT_ADJUSTMENT,
            note: "Adjusted against outstanding dues at checkout",
            createdById: ctx.userId,
          });
        }

        if (totalDeductions > 0) {
          depositEntriesToCreate.push({
            stayId: stay.id,
            type: DepositEntryType.DEDUCTED,
            amount: totalDeductions,
            note: "Itemised checkout deductions",
            createdById: ctx.userId,
          });
        }

        if (refundable > 0) {
          depositEntriesToCreate.push({
            stayId: stay.id,
            type: DepositEntryType.REFUNDED,
            amount: refundable,
            method: input.refundMethod as PaymentMethod,
            note: "Security deposit refund at checkout",
            createdById: ctx.userId,
          });
        }

        if (depositEntriesToCreate.length > 0) {
          await tx.depositEntry.createMany({ data: depositEntriesToCreate });
        }

        const finalized = await tx.settlement.upsert({
          where: { stayId: stay.id },
          update: {
            status: SettlementStatus.FINALIZED,
            depositHeld,
            duesAdjusted,
            totalDeductions,
            refundable,
            finalizedById: ctx.userId,
            finalizedAt: new Date(),
          },
          create: {
            stayId: stay.id,
            status: SettlementStatus.FINALIZED,
            depositHeld,
            duesAdjusted,
            totalDeductions,
            refundable,
            preparedById: ctx.userId,
            finalizedById: ctx.userId,
            finalizedAt: new Date(),
          },
          include: { lines: true },
        });

        await Promise.all([
          tx.stay.update({
            where: { id: stay.id },
            data: {
              status: StayStatus.ENDED,
              endDate: toDbDate(input.endDate),
            },
          }),
          tx.resident.update({
            where: { id: stay.residentId },
            data: { status: ResidentStatus.FORMER },
          }),
          tx.auditLog.create({
            data: {
              organizationId: ctx.organizationId,
              propertyId: ctx.propertyId,
              actorId: ctx.userId,
              action: "SETTLEMENT_FINALIZE",
              entityType: "Settlement",
              entityId: finalized.id,
              after: {
                stayId: stay.id,
                endDate: input.endDate,
                depositHeld,
                totalDeductions,
                duesAdjusted,
                refundable,
              },
            },
          }),
        ]);

        return finalized;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 10000,
        timeout: 15000,
      }
    );
  } catch (error) {
    if (isSerializationOrUniqueConflict(error)) {
      throw new ConflictError(
        ERROR_CODES.SETTLEMENT_FINALIZED,
        "Settlement has already been finalized."
      );
    }
    throw error;
  }
}
