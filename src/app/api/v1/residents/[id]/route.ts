import { updateResidentSchema } from "@/schemas/residents";
import { ok, route } from "@/server/http";
import { getResidentById, updateResident } from "@/server/services/residents.service";

export const GET = route({
  permission: "residents:read",
  propertyScoped: true,
  handler: async (ctx) => {
    const resident = await getResidentById(
      { organizationId: ctx.organizationId, propertyId: ctx.propertyId! },
      ctx.params.id
    );
    return ok(resident);
  },
});

export const PATCH = route({
  permission: "residents:write",
  propertyScoped: true,
  bodySchema: updateResidentSchema,
  handler: async (ctx) => {
    const resident = await updateResident(
      { organizationId: ctx.organizationId, propertyId: ctx.propertyId! },
      ctx.params.id,
      ctx.body
    );
    return ok(resident);
  },
});
