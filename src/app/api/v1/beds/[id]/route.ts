import { updateBedSchema } from "@/schemas/inventory";
import { ok, route } from "@/server/http";
import { updateBed } from "@/server/services/beds.service";

export const PATCH = route({
  permission: "beds:write",
  propertyScoped: true,
  bodySchema: updateBedSchema,
  handler: async (ctx) => {
    const bed = await updateBed({ propertyId: ctx.propertyId! }, ctx.params.id, ctx.body);
    return ok(bed);
  },
});
