import { createExpenseSchema, listExpensesQuerySchema } from "@/schemas/expenses";
import { created, list, route } from "@/server/http";
import { createExpense, listExpenses } from "@/server/services/expenses.service";

export const GET = route({
  permission: "expenses:read",
  propertyScoped: true,
  querySchema: listExpensesQuerySchema,
  handler: async (ctx) => {
    const result = await listExpenses({ propertyId: ctx.propertyId! }, ctx.query);
    return list(result.data, result.meta);
  },
});

export const POST = route({
  permission: "expenses:write",
  propertyScoped: true,
  bodySchema: createExpenseSchema,
  handler: async (ctx) => {
    const expense = await createExpense(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.body
    );
    return created(expense, `/api/v1/expenses/${expense.id}`);
  },
});
