import { reversePaymentSchema } from "@/schemas/payments";
import { ok, route } from "@/server/http";
import { reversePayment } from "@/server/services/payments.service";

export const POST = route({
  permission: "payments:reverse",
  propertyScoped: true,
  bodySchema: reversePaymentSchema,
  handler: async (ctx) => {
    const payment = await reversePayment(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.params.id,
      ctx.body
    );
    return ok(payment);
  },
});
