import type { Prisma } from "@prisma/client";
import { firstDayOfMonth, lastDayOfMonth, parseDateOnly } from "@/lib/dates";
import type {
  CreateExpenseInput,
  ExpenseSummaryQuery,
  ListExpensesQuery,
} from "@/schemas/expenses";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/http";

function toDateOnlyISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function toUtcDate(dateStr: string): Date {
  parseDateOnly(dateStr);
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function getPeriodDateRange(period?: string): { gte: Date; lte: Date } | undefined {
  if (!period) return undefined;
  return {
    gte: toUtcDate(firstDayOfMonth(period)),
    lte: toUtcDate(lastDayOfMonth(period)),
  };
}

export async function listExpenses(
  scope: { propertyId: string },
  query: ListExpensesQuery
) {
  const { page, pageSize, category, period, q } = query;
  const dateRange = getPeriodDateRange(period);

  const where: Prisma.ExpenseWhereInput = {
    propertyId: scope.propertyId,
    ...(category ? { category } : {}),
    ...(dateRange ? { spentOn: dateRange } : {}),
    ...(q
      ? {
          OR: [
            { category: { contains: q, mode: "insensitive" } },
            { vendor: { contains: q, mode: "insensitive" } },
            { note: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    db.expense.findMany({
      where,
      orderBy: [{ spentOn: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    }),
    db.expense.count({ where }),
  ]);

  return {
    data: rows.map((row) => ({
      id: row.id,
      category: row.category,
      vendor: row.vendor,
      amount: row.amount,
      spentOn: toDateOnlyISO(row.spentOn),
      note: row.note,
      createdBy: row.createdBy,
      createdAt: row.createdAt.toISOString(),
    })),
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function getExpenseSummary(
  scope: { propertyId: string },
  query: ExpenseSummaryQuery
) {
  const dateRange = getPeriodDateRange(query.period);

  const [collectionsAgg, expensesAgg] = await Promise.all([
    db.payment.aggregate({
      where: {
        propertyId: scope.propertyId,
        reversedAt: null,
        method: { not: "DEPOSIT_ADJUSTMENT" },
        ...(dateRange ? { receivedOn: dateRange } : {}),
      },
      _sum: { amount: true },
    }),
    db.expense.aggregate({
      where: {
        propertyId: scope.propertyId,
        ...(dateRange ? { spentOn: dateRange } : {}),
      },
      _sum: { amount: true },
    }),
  ]);

  const collectionsPaise = collectionsAgg._sum.amount ?? 0;
  const expensesPaise = expensesAgg._sum.amount ?? 0;

  return {
    period: query.period ?? null,
    collectionsPaise,
    expensesPaise,
    netCashFlowPaise: collectionsPaise - expensesPaise,
  };
}

export async function createExpense(
  ctx: { userId: string; organizationId: string; propertyId: string },
  input: CreateExpenseInput
) {
  const spentOnDate = toUtcDate(input.spentOn);

  const expense = await db.$transaction(async (tx) => {
    const created = await tx.expense.create({
      data: {
        propertyId: ctx.propertyId,
        category: input.category,
        vendor: input.vendor || null,
        amount: input.amount,
        spentOn: spentOnDate,
        note: input.note || null,
        createdById: ctx.userId,
      },
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "EXPENSE_CREATED",
        entityType: "Expense",
        entityId: created.id,
        after: {
          category: created.category,
          vendor: created.vendor,
          amount: created.amount,
          spentOn: input.spentOn,
        },
      },
    });

    return created;
  });

  return {
    id: expense.id,
    category: expense.category,
    vendor: expense.vendor,
    amount: expense.amount,
    spentOn: toDateOnlyISO(expense.spentOn),
    note: expense.note,
    createdBy: expense.createdBy,
    createdAt: expense.createdAt.toISOString(),
  };
}

export async function deleteExpense(
  ctx: { userId: string; organizationId: string; propertyId: string },
  expenseId: string
) {
  const existing = await db.expense.findFirst({
    where: { id: expenseId, propertyId: ctx.propertyId },
  });
  if (!existing) {
    throw new NotFoundError("Expense not found.");
  }

  await db.$transaction(async (tx) => {
    await tx.expense.delete({ where: { id: existing.id } });
    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "EXPENSE_DELETED",
        entityType: "Expense",
        entityId: existing.id,
        before: {
          category: existing.category,
          vendor: existing.vendor,
          amount: existing.amount,
          spentOn: toDateOnlyISO(existing.spentOn),
        },
      },
    });
  });
}
