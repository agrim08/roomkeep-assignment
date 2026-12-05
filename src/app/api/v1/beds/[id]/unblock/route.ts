import { ok, route } from "@/server/http";
import { unblockBed } from "@/server/services/beds.service";

export const POST = route({
  permission: "beds:write",
  propertyScoped: true,
  handler: async (ctx) => {
    const bed = await unblockBed({ propertyId: ctx.propertyId! }, ctx.params.id);
    return ok(bed);
  },
});
