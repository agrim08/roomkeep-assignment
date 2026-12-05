import { createBedSchema } from "@/schemas/inventory";
import { created, route } from "@/server/http";
import { createBed } from "@/server/services/beds.service";

export const POST = route({
  permission: "beds:write",
  propertyScoped: true,
  bodySchema: createBedSchema,
  handler: async (ctx) => {
    const bed = await createBed({ propertyId: ctx.propertyId! }, ctx.params.id, ctx.body);
    return created(bed, `/api/v1/beds/${bed.id}`);
  },
});
