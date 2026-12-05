import { PaymentMethod, type Prisma } from "@prisma/client";
import type {
  ListPaymentsQuery,
  RecordPaymentInput,
  ReversePaymentInput,
} from "@/schemas/payments";
import { db } from "@/server/db";
import { ERROR_CODES } from "@/server/http/error-codes";
import {
  ConflictError,
  NotFoundError,
  UnprocessableError,
} from "@/server/http/errors";
import { hashRequestBody } from "@/server/http/idempotency";
import { computeInvoiceAmounts } from "./billing.service";

export interface PaymentContext {
  userId: string;
  organizationId: string;
  propertyId: string;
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

  const payment = await db.$transaction(async (tx) => {
    const resident = await tx.resident.findFirst({
      where: {
        id: input.residentId,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
      },
      select: { id: true },
    });

    if (!resident) {
      throw new NotFoundError("Resident not found.");
    }

    const invoices = await tx.invoice.findMany({
      where: {
        propertyId: ctx.propertyId,
        residentId: resident.id,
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

    const totalOutstanding = openInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0);

    if (input.amount > totalOutstanding) {
      throw new UnprocessableError(
        ERROR_CODES.OVERPAYMENT,
        `Payment exceeds total outstanding balance (${totalOutstanding} paise).`
      );
    }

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
        residentId: resident.id,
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
          residentId: resident.id,
          amount: input.amount,
          method: input.method,
          receiptNumber,
          allocations,
        },
      },
    });

    return createdPayment;
  });

  return { payment, replayed: false };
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

export async function getPaymentById(ctx: { organizationId: string }, paymentId: string) {
  const payment = await db.payment.findFirst({
    where: {
      id: paymentId,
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

  return {
    id: payment.id,
    receiptNumber: payment.receiptNumber,
    amount: payment.amount,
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
    }),
    db.depositEntry.findMany({
      where: { stay: { residentId: resident.id, propertyId: ctx.propertyId } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  let totalBilled = 0;
  let totalPaid = 0;

  const mappedInvoices = invoices.map((inv) => {
    const amounts = computeInvoiceAmounts(inv);
    if (!inv.voidedAt) {
      totalBilled += amounts.totalAmount;
      totalPaid += amounts.paidAmount;
    }
    return {
      id: inv.id,
      number: inv.number,
      period: inv.period.toISOString().slice(0, 7),
      dueDate: inv.dueDate.toISOString().slice(0, 10),
      ...amounts,
    };
  });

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
      balanceDue: Math.max(0, totalBilled - totalPaid),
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
