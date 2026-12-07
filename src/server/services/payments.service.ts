import { PaymentMethod, Prisma, type UserRole } from "@prisma/client";
import type {
  ListPaymentsQuery,
  RecordPaymentInput,
  ReversePaymentInput,
} from "@/schemas/payments";
import { db } from "@/server/db";
import { assertBackdateAuthorized } from "@/server/http/backdate";
import { ERROR_CODES } from "@/server/http/error-codes";
import { ConflictError, NotFoundError } from "@/server/http/errors";
import { hashRequestBody } from "@/server/http/idempotency";
import { computeInvoiceAmounts } from "./billing.service";

export interface PaymentContext {
  userId: string;
  organizationId: string;
  propertyId: string;
  userRole?: UserRole;
}

function toDbDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export async function recordPayment(
  ctx: PaymentContext,
  input: RecordPaymentInput,
  idempotencyKey: string
) {
  const requestHash = hashRequestBody(input);

  const existing = await db.payment.findUnique({
    where: { idempotencyKey },
    include: { allocations: true },
  });

  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw new ConflictError(
        ERROR_CODES.IDEMPOTENCY_KEY_REUSED,
        "Idempotency-Key was already used with a different request payload."
      );
    }
    return { payment: existing, replayed: true };
  }

  assertBackdateAuthorized({
    dateStr: input.receivedOn,
    userRole: ctx.userRole,
    fieldLabel: "Payment date",
    allowFuture: false,
  });

  let payment;
  try {
    payment = await db.$transaction(
      async (tx) => {
        // Serialize concurrent payment writes for the same resident so allocations stay consistent.
        const lockedResidents = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM "Resident"
          WHERE id = ${input.residentId}
            AND "organizationId" = ${ctx.organizationId}
            AND "propertyId" = ${ctx.propertyId}
          FOR UPDATE
        `;

        if (lockedResidents.length === 0) {
          throw new NotFoundError("Resident not found.");
        }

        const existingInTx = await tx.payment.findUnique({
          where: { idempotencyKey },
          include: { allocations: true },
        });

        if (existingInTx) {
          if (existingInTx.requestHash !== requestHash) {
            throw new ConflictError(
              ERROR_CODES.IDEMPOTENCY_KEY_REUSED,
              "Idempotency-Key was already used with a different request payload."
            );
          }
          return { payment: existingInTx, replayed: true as const };
        }

        const invoices = await tx.invoice.findMany({
          where: {
            propertyId: ctx.propertyId,
            residentId: input.residentId,
            voidedAt: null,
            ...(input.invoiceId ? { id: input.invoiceId } : {}),
          },
          orderBy: [{ dueDate: "asc" }, { period: "asc" }, { createdAt: "asc" }],
          include: {
            lines: { select: { amount: true } },
            paymentAllocations: {
              select: {
                amount: true,
                payment: { select: { reversedAt: true } },
              },
            },
          },
        });

        if (input.invoiceId && invoices.length === 0) {
          throw new NotFoundError("Target invoice not found or voided.");
        }

        const openInvoices = invoices
          .map((inv) => ({
            id: inv.id,
            balanceDue: computeInvoiceAmounts(inv).balanceDue,
          }))
          .filter((inv) => inv.balanceDue > 0);

        let remaining = input.amount;
        const allocations: { invoiceId: string; amount: number }[] = [];

        for (const inv of openInvoices) {
          if (remaining <= 0) break;
          const take = Math.min(remaining, inv.balanceDue);
          if (take > 0) {
            allocations.push({ invoiceId: inv.id, amount: take });
            remaining -= take;
          }
        }

        const advanceCredit = remaining;

        const updatedProperty = await tx.property.update({
          where: { id: ctx.propertyId },
          data: { receiptSeq: { increment: 1 } },
          select: { code: true, receiptSeq: true },
        });

        const periodTag = input.receivedOn.slice(0, 7).replace("-", "");
        const receiptNumber = `RCP-${updatedProperty.code}-${periodTag}-${String(
          updatedProperty.receiptSeq
        ).padStart(4, "0")}`;

        const createdPayment = await tx.payment.create({
          data: {
            propertyId: ctx.propertyId,
            residentId: input.residentId,
            amount: input.amount,
            method: input.method as PaymentMethod,
            reference: input.reference || null,
            receivedOn: toDbDate(input.receivedOn),
            receiptNumber,
            idempotencyKey,
            requestHash,
            recordedById: ctx.userId,
            allocations: {
              create: allocations,
            },
          },
          include: { allocations: true },
        });

        await tx.auditLog.create({
          data: {
            organizationId: ctx.organizationId,
            propertyId: ctx.propertyId,
            actorId: ctx.userId,
            action: "PAYMENT_RECORD",
            entityType: "Payment",
            entityId: createdPayment.id,
            after: {
              residentId: input.residentId,
              amount: input.amount,
              method: input.method,
              receiptNumber,
              allocations,
              advanceCredit,
            },
          },
        });

        return { payment: createdPayment, replayed: false as const };
      },
      { maxWait: 10000, timeout: 15000 }
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const raced = await db.payment.findUnique({
        where: { idempotencyKey },
        include: { allocations: true },
      });
      if (raced) {
        if (raced.requestHash !== requestHash) {
          throw new ConflictError(
            ERROR_CODES.IDEMPOTENCY_KEY_REUSED,
            "Idempotency-Key was already used with a different request payload."
          );
        }
        return { payment: raced, replayed: true };
      }
      throw new ConflictError(
        ERROR_CODES.CONFLICT,
        "Concurrent payment update detected. Please retry."
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      throw new ConflictError(
        ERROR_CODES.CONFLICT,
        "Concurrent payment transaction conflict. Please retry."
      );
    }
    throw error;
  }

  return payment;
}

export async function listPayments(ctx: { propertyId: string }, query: ListPaymentsQuery) {
  const where: Prisma.PaymentWhereInput = {
    propertyId: ctx.propertyId,
    ...(query.residentId ? { residentId: query.residentId } : {}),
    ...(query.method ? { method: query.method } : {}),
    ...(query.q
      ? {
          OR: [
            { receiptNumber: { contains: query.q, mode: "insensitive" } },
            { reference: { contains: query.q, mode: "insensitive" } },
            { resident: { fullName: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    db.payment.count({ where }),
    db.payment.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: [{ receivedOn: "desc" }, { createdAt: "desc" }],
      include: {
        resident: { select: { id: true, fullName: true } },
      },
    }),
  ]);

  const data = rows.map((p) => ({
    id: p.id,
    receiptNumber: p.receiptNumber,
    amount: p.amount,
    method: p.method,
    reference: p.reference,
    receivedOn: p.receivedOn.toISOString().slice(0, 10),
    reversedAt: p.reversedAt?.toISOString() ?? null,
    reverseReason: p.reverseReason,
    resident: p.resident,
  }));

  return {
    data,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function getPaymentById(
  ctx: { organizationId: string; propertyId: string },
  paymentId: string
) {
  const payment = await db.payment.findFirst({
    where: {
      id: paymentId,
      propertyId: ctx.propertyId,
      property: { organizationId: ctx.organizationId },
    },
    include: {
      property: { select: { id: true, name: true, code: true, address: true } },
      resident: { select: { id: true, fullName: true, phone: true } },
      recordedBy: { select: { id: true, name: true } },
      allocations: {
        include: {
          invoice: { select: { id: true, number: true, period: true } },
        },
      },
    },
  });

  if (!payment) {
    throw new NotFoundError("Payment not found.");
  }

  const allocatedAmount = payment.allocations.reduce((sum, a) => sum + a.amount, 0);
  const advanceCredit = payment.reversedAt ? 0 : Math.max(0, payment.amount - allocatedAmount);

  return {
    id: payment.id,
    receiptNumber: payment.receiptNumber,
    amount: payment.amount,
    allocatedAmount,
    advanceCredit,
    method: payment.method,
    reference: payment.reference,
    receivedOn: payment.receivedOn.toISOString().slice(0, 10),
    reversedAt: payment.reversedAt?.toISOString() ?? null,
    reverseReason: payment.reverseReason,
    property: payment.property,
    resident: payment.resident,
    recordedBy: payment.recordedBy,
    allocations: payment.allocations.map((a) => ({
      invoiceId: a.invoice.id,
      invoiceNumber: a.invoice.number,
      period: a.invoice.period.toISOString().slice(0, 7),
      amount: a.amount,
    })),
  };
}

export async function reversePayment(
  ctx: PaymentContext,
  paymentId: string,
  input: ReversePaymentInput
) {
  const payment = await db.payment.findFirst({
    where: { id: paymentId, propertyId: ctx.propertyId },
    select: { id: true, reversedAt: true, method: true, amount: true },
  });

  if (!payment) {
    throw new NotFoundError("Payment not found.");
  }

  if (payment.reversedAt) {
    throw new ConflictError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      "Payment has already been reversed."
    );
  }

  if (payment.method === PaymentMethod.DEPOSIT_ADJUSTMENT) {
    throw new ConflictError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      "Settlement deposit adjustments cannot be reversed directly."
    );
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.payment.update({
      where: { id: payment.id },
      data: {
        reversedAt: new Date(),
        reverseReason: input.reason,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "PAYMENT_REVERSE",
        entityType: "Payment",
        entityId: payment.id,
        reason: input.reason,
        after: { amount: payment.amount },
      },
    });

    return updated;
  });
}

export async function getResidentLedger(
  ctx: { organizationId: string; propertyId: string },
  residentId: string
) {
  const resident = await db.resident.findFirst({
    where: {
      id: residentId,
      organizationId: ctx.organizationId,
      propertyId: ctx.propertyId,
    },
    select: { id: true, fullName: true },
  });

  if (!resident) {
    throw new NotFoundError("Resident not found.");
  }

  const [invoices, payments, deposits] = await Promise.all([
    db.invoice.findMany({
      where: { residentId: resident.id, propertyId: ctx.propertyId },
      orderBy: [{ period: "desc" }],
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
    db.payment.findMany({
      where: { residentId: resident.id, propertyId: ctx.propertyId },
      orderBy: [{ receivedOn: "desc" }, { createdAt: "desc" }],
      include: {
        allocations: { select: { amount: true } },
      },
    }),
    db.depositEntry.findMany({
      where: { stay: { residentId: resident.id, propertyId: ctx.propertyId } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  let totalBilled = 0;
  let totalAllocated = 0;

  const mappedInvoices = invoices.map((inv) => {
    const amounts = computeInvoiceAmounts(inv);
    if (!inv.voidedAt) {
      totalBilled += amounts.totalAmount;
      totalAllocated += amounts.paidAmount;
    }
    return {
      id: inv.id,
      number: inv.number,
      period: inv.period.toISOString().slice(0, 7),
      dueDate: inv.dueDate.toISOString().slice(0, 10),
      ...amounts,
    };
  });

  let totalPaid = 0;
  let creditBalance = 0;
  for (const p of payments) {
    if (p.reversedAt) continue;
    totalPaid += p.amount;
    const allocatedOnPay = p.allocations.reduce((sum, a) => sum + a.amount, 0);
    creditBalance += Math.max(0, p.amount - allocatedOnPay);
  }

  let depositHeld = 0;
  for (const d of deposits) {
    if (d.type === "COLLECTED") depositHeld += d.amount;
    else depositHeld -= d.amount;
  }

  return {
    resident,
    summary: {
      totalBilled,
      totalPaid,
      balanceDue: Math.max(0, totalBilled - totalAllocated),
      creditBalance,
      depositHeld: Math.max(0, depositHeld),
    },
    invoices: mappedInvoices,
    payments: payments.map((p) => ({
      id: p.id,
      receiptNumber: p.receiptNumber,
      amount: p.amount,
      method: p.method,
      reference: p.reference,
      receivedOn: p.receivedOn.toISOString().slice(0, 10),
      reversedAt: p.reversedAt?.toISOString() ?? null,
      reverseReason: p.reverseReason,
    })),
    deposits: deposits.map((d) => ({
      id: d.id,
      type: d.type,
      amount: d.amount,
      method: d.method,
      note: d.note,
      createdAt: d.createdAt.toISOString(),
    })),
  };
}
