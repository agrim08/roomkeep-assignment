import { upsertSettlementDraftSchema } from "@/schemas/settlements";
import { ok, route } from "@/server/http";
import { getSettlement, upsertSettlementDraft } from "@/server/services/settlements.service";

export const GET = route({
  permission: "settlements:read",
  propertyScoped: true,
  handler: async (ctx) => {
    const data = await getSettlement({ propertyId: ctx.propertyId! }, ctx.params.id);
    return ok(data);
  },
});

export const PUT = route({
  permission: "settlements:draft",
  propertyScoped: true,
  bodySchema: upsertSettlementDraftSchema,
  handler: async (ctx) => {
    const settlement = await upsertSettlementDraft(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.params.id,
      ctx.body
    );
    return ok(settlement);
  },
});
