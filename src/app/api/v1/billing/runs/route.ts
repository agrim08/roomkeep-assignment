import { runBillingSchema } from "@/schemas/billing";
import { ok, route } from "@/server/http";
import { runMonthlyBilling } from "@/server/services/billing.service";

export const POST = route({
  permission: "billing:run",
  propertyScoped: true,
  bodySchema: runBillingSchema,
  handler: async (ctx) => {
    const summary = await runMonthlyBilling(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.body
    );
    return ok(summary);
  },
});
