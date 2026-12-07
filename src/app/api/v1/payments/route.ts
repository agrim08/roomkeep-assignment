import { listPaymentsQuerySchema, recordPaymentSchema } from "@/schemas/payments";
import { created, list, ok, requireIdempotencyKey, route } from "@/server/http";
import { listPayments, recordPayment } from "@/server/services/payments.service";

export const GET = route({
  permission: "payments:read",
  propertyScoped: true,
  querySchema: listPaymentsQuerySchema,
  handler: async (ctx) => {
    const result = await listPayments({ propertyId: ctx.propertyId! }, ctx.query);
    return list(result.data, result.meta);
  },
});

export const POST = route({
  permission: "payments:write",
  propertyScoped: true,
  bodySchema: recordPaymentSchema,
  handler: async (ctx) => {
    const idempotencyKey = requireIdempotencyKey(ctx.request);
    const { payment, replayed } = await recordPayment(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
        userRole: ctx.user.role,
      },
      ctx.body,
      idempotencyKey
    );

    if (replayed) {
      return ok(payment, { "Idempotent-Replay": "true" });
    }
    return created(payment, `/api/v1/payments/${payment.id}`);
  },
});
