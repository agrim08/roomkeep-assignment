import { ok, route } from "@/server/http";
import { getPaymentById } from "@/server/services/payments.service";

export const GET = route({
  permission: "payments:read",
  propertyScoped: true,
  handler: async (ctx) => {
    const payment = await getPaymentById(
      { organizationId: ctx.organizationId, propertyId: ctx.propertyId! },
      ctx.params.id
    );
    return ok(payment);
  },
});
