import { createResidentSchema, listResidentsQuerySchema } from "@/schemas/residents";
import { created, list, route } from "@/server/http";
import { createResident, listResidents } from "@/server/services/residents.service";

export const GET = route({
  permission: "residents:read",
  propertyScoped: true,
  querySchema: listResidentsQuerySchema,
  handler: async (ctx) => {
    const result = await listResidents(
      { organizationId: ctx.organizationId, propertyId: ctx.propertyId! },
      ctx.query
    );
    return list(result.data, result.meta);
  },
});

export const POST = route({
  permission: "residents:write",
  propertyScoped: true,
  bodySchema: createResidentSchema,
  handler: async (ctx) => {
    const resident = await createResident(
      { organizationId: ctx.organizationId, propertyId: ctx.propertyId! },
      ctx.body
    );
    return created(resident, `/api/v1/residents/${resident.id}`);
  },
});
