import { InvoiceLineKind, Prisma } from "@prisma/client";
import { addDays, firstDayOfMonth, lastDayOfMonth, todayIST } from "@/lib/dates";
import { prorateStaySegment } from "@/lib/proration";
import {
  type AdjustInvoiceInput,
  type ListInvoicesQuery,
  type RunBillingInput,
  type VoidInvoiceInput,
  runBillingSchema,
} from "@/schemas/billing";
import { db } from "@/server/db";
import { ERROR_CODES } from "@/server/http/error-codes";
import { ConflictError, NotFoundError, UnprocessableError } from "@/server/http/errors";

export interface BillingContext {
  userId: string;
  organizationId: string;
  propertyId: string;
}

export type DerivedInvoiceStatus = "ISSUED" | "PARTIALLY_PAID" | "PAID" | "VOID";

function toDbDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function computeInvoiceAmounts(
  invoice: {
    dueDate: Date;
    voidedAt: Date | null;
    lines: { amount: number }[];
    paymentAllocations: { amount: number; payment: { reversedAt: Date | null } }[];
  },
  todayStr: string = todayIST()
) {
  const totalAmount = invoice.lines.reduce((sum, line) => sum + line.amount, 0);
  const paidAmount = invoice.paymentAllocations
    .filter((alloc) => alloc.payment.reversedAt === null)
    .reduce((sum, alloc) => sum + alloc.amount, 0);
  const balanceDue = Math.max(0, totalAmount - paidAmount);
  const dueDateStr = invoice.dueDate.toISOString().slice(0, 10);

  let status: DerivedInvoiceStatus;
  if (invoice.voidedAt) {
    status = "VOID";
  } else if (balanceDue === 0) {
    status = "PAID";
  } else if (paidAmount > 0) {
    status = "PARTIALLY_PAID";
  } else {
    status = "ISSUED";
  }

  const isOverdue = status !== "PAID" && status !== "VOID" && dueDateStr < todayStr;

  return { totalAmount, paidAmount, balanceDue, status, isOverdue };
}

export async function runMonthlyBilling(ctx: BillingContext, input: RunBillingInput) {
  const parsed = runBillingSchema.safeParse(input);
  if (!parsed.success) {
    throw new UnprocessableError(
      ERROR_CODES.VALIDATION_ERROR,
      parsed.error.issues[0]?.message ?? "Invalid billing period."
    );
  }

  const periodFirst = firstDayOfMonth(input.period);
  const periodLast = lastDayOfMonth(input.period);
  const periodDbDate = toDbDate(periodFirst);

  const property = await db.property.findFirst({
    where: { id: ctx.propertyId, organizationId: ctx.organizationId },
    select: { id: true, code: true, dueDaysAfterPeriodStart: true },
  });

  if (!property) {
    throw new NotFoundError("Property not found.");
  }

  const dueDateStr = addDays(periodFirst, property.dueDaysAfterPeriodStart);
  const dueDbDate = toDbDate(dueDateStr);

  const stays = await db.stay.findMany({
    where: {
      propertyId: ctx.propertyId,
      startDate: { lte: toDbDate(periodLast) },
      OR: [{ endDate: null }, { endDate: { gte: periodDbDate } }],
    },
    include: {
      bed: {
        select: {
          label: true,
          room: { select: { name: true } },
        },
      },
    },
    orderBy: { startDate: "asc" },
  });

  const staysByResident = new Map<string, typeof stays>();
  for (const stay of stays) {
    const existing = staysByResident.get(stay.residentId) ?? [];
    existing.push(stay);
    staysByResident.set(stay.residentId, existing);
  }

  let created = 0;
  let skipped = 0;
  const periodCompact = input.period.replace("-", "");

  for (const [residentId, residentStays] of staysByResident.entries()) {
    const linesToCreate: {
      stayId: string;
      kind: InvoiceLineKind;
      description: string;
      amount: number;
    }[] = [];

    for (const stay of residentStays) {
      const startStr = stay.startDate.toISOString().slice(0, 10);
      const endStr = stay.endDate ? stay.endDate.toISOString().slice(0, 10) : null;
      const prorated = prorateStaySegment({
        monthlyRent: stay.monthlyRent,
        startDate: startStr,
        endDate: endStr,
        period: input.period,
      });

      if (prorated.amount > 0) {
        linesToCreate.push({
          stayId: stay.id,
          kind: InvoiceLineKind.RENT,
          description: `Rent ${input.period} (${stay.bed.room.name}/${stay.bed.label}, ${prorated.days}/${prorated.daysInPeriod} days)`,
          amount: prorated.amount,
        });
      }
    }

    if (linesToCreate.length === 0) {
      continue;
    }

    try {
      const result = await db.$transaction(
        async (tx) => {
          // Lock Resident row so concurrent billing runs / payments serialize credit allocation safely.
          await tx.$queryRaw`
            SELECT id FROM "Resident"
            WHERE id = ${residentId} AND "propertyId" = ${ctx.propertyId}
            FOR UPDATE
          `;

          const existingInvoice = await tx.invoice.findFirst({
            where: {
              residentId,
              period: periodDbDate,
              voidedAt: null,
            },
            select: { id: true },
          });

          if (existingInvoice) {
            return "SKIPPED" as const;
          }

          const updatedProperty = await tx.property.update({
            where: { id: property.id },
            data: { invoiceSeq: { increment: 1 } },
            select: { invoiceSeq: true },
          });

          const seqStr = String(updatedProperty.invoiceSeq).padStart(4, "0");
          const invoiceNumber = `INV-${property.code}-${periodCompact}-${seqStr}`;

          const newInvoice = await tx.invoice.create({
            data: {
              propertyId: ctx.propertyId,
              residentId,
              period: periodDbDate,
              number: invoiceNumber,
              dueDate: dueDbDate,
              lines: {
                create: linesToCreate,
              },
            },
            select: { id: true },
          });

          // Auto-apply any unallocated advance payment credit (FIFO by payment date).
          const residentPayments = await tx.payment.findMany({
            where: {
              propertyId: ctx.propertyId,
              residentId,
              reversedAt: null,
            },
            orderBy: [{ receivedOn: "asc" }, { createdAt: "asc" }],
            select: {
              id: true,
              amount: true,
              allocations: { select: { amount: true } },
            },
          });

          let invoiceRemaining = linesToCreate.reduce((sum, line) => sum + line.amount, 0);
          const creditAllocations: { paymentId: string; invoiceId: string; amount: number }[] = [];

          for (const pay of residentPayments) {
            if (invoiceRemaining <= 0) break;
            const allocatedSoFar = pay.allocations.reduce((sum, a) => sum + a.amount, 0);
            const availableCredit = pay.amount - allocatedSoFar;
            if (availableCredit <= 0) continue;

            const take = Math.min(invoiceRemaining, availableCredit);
            creditAllocations.push({
              paymentId: pay.id,
              invoiceId: newInvoice.id,
              amount: take,
            });
            invoiceRemaining -= take;
          }

          if (creditAllocations.length > 0) {
            await tx.paymentAllocation.createMany({ data: creditAllocations });
          }

          return "CREATED" as const;
        },
        { maxWait: 10000, timeout: 15000 }
      );

      if (result === "CREATED") {
        created += 1;
      } else {
        skipped += 1;
      }
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        skipped += 1;
        continue;
      }
      throw error;
    }
  }

  await db.auditLog.create({
    data: {
      organizationId: ctx.organizationId,
      propertyId: ctx.propertyId,
      actorId: ctx.userId,
      action: "BILLING_RUN",
      entityType: "Property",
      entityId: ctx.propertyId,
      after: { period: input.period, created, skipped },
    },
  });

  return { period: input.period, created, skipped };
}

export async function listInvoices(ctx: { propertyId: string }, query: ListInvoicesQuery) {
  const where: Prisma.InvoiceWhereInput = {
    propertyId: ctx.propertyId,
    ...(query.period ? { period: toDbDate(firstDayOfMonth(query.period)) } : {}),
    ...(query.residentId ? { residentId: query.residentId } : {}),
    ...(query.q
      ? {
          OR: [
            { number: { contains: query.q, mode: "insensitive" } },
            { resident: { fullName: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const rows = await db.invoice.findMany({
    where,
    orderBy: [{ period: "desc" }, { createdAt: "desc" }],
    include: {
      resident: { select: { id: true, fullName: true, phone: true } },
      lines: { select: { amount: true } },
      paymentAllocations: {
        select: {
          amount: true,
          payment: { select: { reversedAt: true } },
        },
      },
    },
  });

  const today = todayIST();
  const mapped = rows
    .map((inv) => {
      const amounts = computeInvoiceAmounts(inv, today);
      return {
        id: inv.id,
        number: inv.number,
        period: inv.period.toISOString().slice(0, 7),
        dueDate: inv.dueDate.toISOString().slice(0, 10),
        resident: inv.resident,
        voidedAt: inv.voidedAt?.toISOString() ?? null,
        voidReason: inv.voidReason,
        ...amounts,
      };
    })
    .filter((inv) => {
      if (!query.status) return true;
      if (query.status === "OVERDUE") return inv.isOverdue;
      return inv.status === query.status;
    });

  const total = mapped.length;
  const start = (query.page - 1) * query.pageSize;
  const paginated = mapped.slice(start, start + query.pageSize);

  return {
    data: paginated,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function getInvoiceById(ctx: { propertyId: string }, invoiceId: string) {
  const invoice = await db.invoice.findFirst({
    where: { id: invoiceId, propertyId: ctx.propertyId },
    include: {
      resident: { select: { id: true, fullName: true, phone: true } },
      lines: { orderBy: { createdAt: "asc" } },
      paymentAllocations: {
        include: {
          payment: {
            select: {
              id: true,
              receiptNumber: true,
              method: true,
              receivedOn: true,
              reversedAt: true,
            },
          },
        },
      },
    },
  });

  if (!invoice) {
    throw new NotFoundError("Invoice not found.");
  }

  const amounts = computeInvoiceAmounts(invoice);

  return {
    id: invoice.id,
    number: invoice.number,
    period: invoice.period.toISOString().slice(0, 7),
    dueDate: invoice.dueDate.toISOString().slice(0, 10),
    voidedAt: invoice.voidedAt?.toISOString() ?? null,
    voidReason: invoice.voidReason,
    resident: invoice.resident,
    lines: invoice.lines.map((l) => ({
      id: l.id,
      kind: l.kind,
      description: l.description,
      amount: l.amount,
    })),
    allocations: invoice.paymentAllocations.map((a) => ({
      id: a.id,
      amount: a.amount,
      paymentId: a.payment.id,
      receiptNumber: a.payment.receiptNumber,
      method: a.payment.method,
      receivedOn: a.payment.receivedOn.toISOString().slice(0, 10),
      reversedAt: a.payment.reversedAt?.toISOString() ?? null,
    })),
    ...amounts,
  };
}

export async function addInvoiceAdjustment(
  ctx: BillingContext,
  invoiceId: string,
  input: AdjustInvoiceInput
) {
  return db.$transaction(async (tx) => {
    const invoice = await tx.invoice.findFirst({
      where: { id: invoiceId, propertyId: ctx.propertyId },
      select: {
        id: true,
        dueDate: true,
        voidedAt: true,
        lines: { select: { amount: true } },
        paymentAllocations: {
          select: {
            amount: true,
            payment: { select: { reversedAt: true } },
          },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundError("Invoice not found.");
    }

    if (invoice.voidedAt) {
      throw new ConflictError(ERROR_CODES.INVOICE_VOIDED, "Cannot adjust a voided invoice.");
    }

    const { totalAmount, paidAmount } = computeInvoiceAmounts(invoice);
    const nextTotal = totalAmount + input.amount;

    if (nextTotal < 0) {
      throw new UnprocessableError(
        ERROR_CODES.VALIDATION_ERROR,
        "Adjustment cannot reduce the invoice total below zero."
      );
    }

    if (nextTotal < paidAmount) {
      throw new UnprocessableError(
        ERROR_CODES.VALIDATION_ERROR,
        "Adjustment cannot reduce the invoice total below the amount already paid."
      );
    }

    const line = await tx.invoiceLine.create({
      data: {
        invoiceId: invoice.id,
        kind: InvoiceLineKind.ADJUSTMENT,
        description: input.description,
        amount: input.amount,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "INVOICE_ADJUST",
        entityType: "Invoice",
        entityId: invoice.id,
        after: { lineId: line.id, description: input.description, amount: input.amount },
      },
    });

    return line;
  });
}

export async function voidInvoice(ctx: BillingContext, invoiceId: string, input: VoidInvoiceInput) {
  const invoice = await db.invoice.findFirst({
    where: { id: invoiceId, propertyId: ctx.propertyId },
    include: {
      paymentAllocations: {
        select: {
          id: true,
          payment: { select: { reversedAt: true } },
        },
      },
    },
  });

  if (!invoice) {
    throw new NotFoundError("Invoice not found.");
  }

  if (invoice.voidedAt) {
    throw new ConflictError(ERROR_CODES.INVOICE_VOIDED, "Invoice is already voided.");
  }

  const hasActivePayments = invoice.paymentAllocations.some((a) => a.payment.reversedAt === null);
  if (hasActivePayments) {
    throw new ConflictError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      "Reverse active payments allocated to this invoice before voiding."
    );
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        voidedAt: new Date(),
        voidReason: input.reason,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "INVOICE_VOID",
        entityType: "Invoice",
        entityId: invoice.id,
        reason: input.reason,
      },
    });

    return updated;
  });
}
