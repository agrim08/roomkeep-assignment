import { updatePropertySchema } from "@/schemas/inventory";
import { ok, route } from "@/server/http";
import { updateProperty } from "@/server/services/properties.service";

export const PATCH = route({
  permission: "properties:write",
  bodySchema: updatePropertySchema,
  handler: async (ctx) => {
    const property = await updateProperty(
      { user: ctx.user, organizationId: ctx.organizationId },
      ctx.params.id,
      ctx.body
    );
    return ok(property);
  },
});
