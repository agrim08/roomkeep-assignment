import {
  DepositEntryType,
  PaymentMethod,
  ResidentStatus,
  SettlementStatus,
  StayStatus,
} from "@prisma/client";
import type {
  FinalizeSettlementInput,
  UpsertSettlementDraftInput,
} from "@/schemas/settlements";
import { db } from "@/server/db";
import { ERROR_CODES } from "@/server/http/error-codes";
import {
  ConflictError,
  NotFoundError,
  UnprocessableError,
} from "@/server/http/errors";
import { computeInvoiceAmounts } from "./billing.service";

export interface SettlementContext {
  userId: string;
  organizationId: string;
  propertyId: string;
}

function toDbDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

async function getStayDuesAndDeposit(
  propertyId: string,
  stayId: string,
  residentId: string,
  fallbackDeposit: number
) {
  const [depositEntries, invoices] = await Promise.all([
    db.depositEntry.findMany({
      where: { stayId, type: DepositEntryType.COLLECTED },
      select: { amount: true },
    }),
    db.invoice.findMany({
      where: { propertyId, residentId, voidedAt: null },
      orderBy: [{ dueDate: "asc" }, { period: "asc" }],
      include: {
        lines: { select: { amount: true } },
        paymentAllocations: {
          select: {
            amount: true,
            payment: { select: { reversedAt: true } },
          },
        },
      },
    }),
  ]);

  const depositHeld =
    depositEntries.length > 0
      ? depositEntries.reduce((sum, d) => sum + d.amount, 0)
      : fallbackDeposit;

  const openInvoices = invoices
    .map((inv) => ({
      id: inv.id,
      balanceDue: computeInvoiceAmounts(inv).balanceDue,
    }))
    .filter((inv) => inv.balanceDue > 0);

  const outstandingDues = openInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0);

  return { depositHeld, outstandingDues, openInvoices };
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

  return db.$transaction(async (tx) => {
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
  });
}

export async function finalizeSettlement(
  ctx: SettlementContext,
  stayId: string,
  input: FinalizeSettlementInput
) {
  return db.$transaction(async (tx) => {
    const stay = await tx.stay.findFirst({
      where: { id: stayId, propertyId: ctx.propertyId },
      include: {
        settlement: { include: { lines: true } },
      },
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

    const { depositHeld, outstandingDues, openInvoices } = await getStayDuesAndDeposit(
      ctx.propertyId,
      stay.id,
      stay.residentId,
      stay.depositAmount
    );

    const totalDeductions = stay.settlement?.totalDeductions ?? 0;
    const duesAdjusted = stay.settlement?.duesAdjusted ?? 0;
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

      await tx.depositEntry.create({
        data: {
          stayId: stay.id,
          type: DepositEntryType.ADJUSTED_TO_DUES,
          amount: duesAdjusted,
          method: PaymentMethod.DEPOSIT_ADJUSTMENT,
          note: "Adjusted against outstanding dues at checkout",
          createdById: ctx.userId,
        },
      });
    }

    if (totalDeductions > 0) {
      await tx.depositEntry.create({
        data: {
          stayId: stay.id,
          type: DepositEntryType.DEDUCTED,
          amount: totalDeductions,
          note: "Itemised checkout deductions",
          createdById: ctx.userId,
        },
      });
    }

    if (refundable > 0) {
      await tx.depositEntry.create({
        data: {
          stayId: stay.id,
          type: DepositEntryType.REFUNDED,
          amount: refundable,
          method: input.refundMethod as PaymentMethod,
          note: "Security deposit refund at checkout",
          createdById: ctx.userId,
        },
      });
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

    await tx.stay.update({
      where: { id: stay.id },
      data: {
        status: StayStatus.ENDED,
        endDate: toDbDate(input.endDate),
      },
    });

    await tx.resident.update({
      where: { id: stay.residentId },
      data: { status: ResidentStatus.FORMER },
    });

    await tx.auditLog.create({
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
    });

    return finalized;
  });
}
