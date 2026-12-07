import { importResidentsSchema } from "@/schemas/residents";
import { ok, route } from "@/server/http";
import { importResidents } from "@/server/services/residents.service";

export const POST = route({
  permission: "residents:write",
  propertyScoped: true,
  bodySchema: importResidentsSchema,
  handler: async (ctx) => {
    const result = await importResidents(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.body
    );
    return ok(result);
  },
});
