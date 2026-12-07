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

  const [property, stays] = await Promise.all([
    db.property.findFirst({
      where: { id: ctx.propertyId, organizationId: ctx.organizationId },
      select: { id: true, code: true, dueDaysAfterPeriodStart: true },
    }),
    db.stay.findMany({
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
    }),
  ]);

  if (!property) {
    throw new NotFoundError("Property not found.");
  }

  const dueDateStr = addDays(periodFirst, property.dueDaysAfterPeriodStart);
  const dueDbDate = toDbDate(dueDateStr);

  const staysByResident = new Map<string, typeof stays>();
  for (const stay of stays) {
    const existing = staysByResident.get(stay.residentId) ?? [];
    existing.push(stay);
    staysByResident.set(stay.residentId, existing);
  }

  const candidates: {
    residentId: string;
    lines: {
      stayId: string;
      kind: InvoiceLineKind;
      description: string;
      amount: number;
    }[];
    totalAmount: number;
  }[] = [];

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

    if (linesToCreate.length > 0) {
      candidates.push({
        residentId,
        lines: linesToCreate,
        totalAmount: linesToCreate.reduce((sum, l) => sum + l.amount, 0),
      });
    }
  }

  if (candidates.length === 0) {
    await db.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "BILLING_RUN",
        entityType: "Property",
        entityId: ctx.propertyId,
        after: { period: input.period, created: 0, skipped: 0 },
      },
    });
    return { period: input.period, created: 0, skipped: 0 };
  }

  const periodCompact = input.period.replace("-", "");
  const candidateResidentIds = candidates.map((c) => c.residentId).sort();

  const { created, skipped } = await db.$transaction(
    async (tx) => {
      // Lock all candidate residents in deterministic ID order so billing & payments serialize cleanly.
      await tx.$queryRaw`
        SELECT id FROM "Resident"
        WHERE id IN (${Prisma.join(candidateResidentIds)})
          AND "propertyId" = ${ctx.propertyId}
        ORDER BY id
        FOR UPDATE
      `;

      const existingInvoices = await tx.invoice.findMany({
        where: {
          residentId: { in: candidateResidentIds },
          period: periodDbDate,
          voidedAt: null,
        },
        select: { residentId: true },
      });

      const existingSet = new Set(existingInvoices.map((inv) => inv.residentId));
      const toCreate = candidates.filter((c) => !existingSet.has(c.residentId));
      const skippedCount = candidates.length - toCreate.length;

      if (toCreate.length > 0) {
        const toCreateIds = toCreate.map((c) => c.residentId);

        const [creditRows, updatedProperty] = await Promise.all([
          tx.$queryRaw<{ id: string; residentId: string; availableCredit: number }[]>`
            SELECT
              p.id,
              p."residentId",
              (p.amount - COALESCE(SUM(pa.amount), 0))::int AS "availableCredit"
            FROM "Payment" p
            LEFT JOIN "PaymentAllocation" pa ON pa."paymentId" = p.id
            WHERE p."propertyId" = ${ctx.propertyId}
              AND p."residentId" IN (${Prisma.join(toCreateIds)})
              AND p."reversedAt" IS NULL
            GROUP BY p.id, p."residentId", p.amount, p."receivedOn", p."createdAt"
            HAVING p.amount > COALESCE(SUM(pa.amount), 0)
            ORDER BY p."receivedOn" ASC, p."createdAt" ASC
          `,
          tx.property.update({
            where: { id: property.id },
            data: { invoiceSeq: { increment: toCreate.length } },
            select: { invoiceSeq: true },
          }),
        ]);

        const startSeq = updatedProperty.invoiceSeq - toCreate.length + 1;

        const createdInvoices = await tx.invoice.createManyAndReturn({
          data: toCreate.map((c, idx) => ({
            propertyId: ctx.propertyId,
            residentId: c.residentId,
            period: periodDbDate,
            number: `INV-${property.code}-${periodCompact}-${String(startSeq + idx).padStart(4, "0")}`,
            dueDate: dueDbDate,
          })),
          select: { id: true, residentId: true },
        });

        const invoiceIdByResident = new Map(createdInvoices.map((inv) => [inv.residentId, inv.id]));

        const invoiceLineRows: {
          invoiceId: string;
          stayId: string;
          kind: InvoiceLineKind;
          description: string;
          amount: number;
        }[] = [];

        const creditsByResident = new Map<string, { id: string; availableCredit: number }[]>();
        for (const row of creditRows) {
          const list = creditsByResident.get(row.residentId) ?? [];
          list.push({ id: row.id, availableCredit: Number(row.availableCredit) });
          creditsByResident.set(row.residentId, list);
        }

        const creditAllocationRows: {
          paymentId: string;
          invoiceId: string;
          amount: number;
        }[] = [];

        for (const candidate of toCreate) {
          const invoiceId = invoiceIdByResident.get(candidate.residentId);
          if (!invoiceId) continue;

          for (const line of candidate.lines) {
            invoiceLineRows.push({
              invoiceId,
              stayId: line.stayId,
              kind: line.kind,
              description: line.description,
              amount: line.amount,
            });
          }

          let remaining = candidate.totalAmount;
          const payCredits = creditsByResident.get(candidate.residentId) ?? [];
          for (const credit of payCredits) {
            if (remaining <= 0) break;
            if (credit.availableCredit <= 0) continue;
            const take = Math.min(remaining, credit.availableCredit);
            creditAllocationRows.push({
              paymentId: credit.id,
              invoiceId,
              amount: take,
            });
            credit.availableCredit -= take;
            remaining -= take;
          }
        }

        await tx.invoiceLine.createMany({ data: invoiceLineRows });

        if (creditAllocationRows.length > 0) {
          await tx.paymentAllocation.createMany({ data: creditAllocationRows });
        }
      }

      await tx.auditLog.create({
        data: {
          organizationId: ctx.organizationId,
          propertyId: ctx.propertyId,
          actorId: ctx.userId,
          action: "BILLING_RUN",
          entityType: "Property",
          entityId: ctx.propertyId,
          after: {
            period: input.period,
            created: toCreate.length,
            skipped: skippedCount,
          },
        },
      });

      return { created: toCreate.length, skipped: skippedCount };
    },
    { maxWait: 10000, timeout: 15000 }
  );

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
