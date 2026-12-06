import { expenseSummaryQuerySchema } from "@/schemas/expenses";
import { ok, route } from "@/server/http";
import { getExpenseSummary } from "@/server/services/expenses.service";

export const GET = route({
  permission: "expenses:read",
  propertyScoped: true,
  querySchema: expenseSummaryQuerySchema,
  handler: async (ctx) => {
    const summary = await getExpenseSummary({ propertyId: ctx.propertyId! }, ctx.query);
    return ok(summary);
  },
});
