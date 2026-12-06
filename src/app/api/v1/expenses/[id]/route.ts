import { noContent, route } from "@/server/http";
import { deleteExpense } from "@/server/services/expenses.service";

export const DELETE = route({
  permission: "expenses:delete",
  propertyScoped: true,
  handler: async (ctx) => {
    const { id } = await ctx.params;
    await deleteExpense(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      id
    );
    return noContent();
  },
});
