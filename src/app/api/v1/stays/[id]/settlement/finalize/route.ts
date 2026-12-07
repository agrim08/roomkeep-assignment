import { finalizeSettlementSchema } from "@/schemas/settlements";
import { ok, route } from "@/server/http";
import { finalizeSettlement } from "@/server/services/settlements.service";

export const POST = route({
  permission: "settlements:finalize",
  propertyScoped: true,
  bodySchema: finalizeSettlementSchema,
  handler: async (ctx) => {
    const settlement = await finalizeSettlement(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
        userRole: ctx.user.role,
      },
      ctx.params.id,
      ctx.body
    );
    return ok(settlement);
  },
});
