import { blockBedSchema } from "@/schemas/inventory";
import { ok, route } from "@/server/http";
import { blockBed } from "@/server/services/beds.service";

export const POST = route({
  permission: "beds:write",
  propertyScoped: true,
  bodySchema: blockBedSchema,
  handler: async (ctx) => {
    const bed = await blockBed({ propertyId: ctx.propertyId! }, ctx.params.id, ctx.body);
    return ok(bed);
  },
});
