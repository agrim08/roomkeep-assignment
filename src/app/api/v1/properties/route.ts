import { createPropertySchema } from "@/schemas/inventory";
import { created, ok, route } from "@/server/http";
import { createProperty, listProperties } from "@/server/services/properties.service";

export const GET = route({
  permission: "properties:read",
  handler: async (ctx) => {
    const properties = await listProperties({
      user: ctx.user,
      organizationId: ctx.organizationId,
    });
    return ok(properties);
  },
});

export const POST = route({
  permission: "properties:write",
  bodySchema: createPropertySchema,
  handler: async (ctx) => {
    const property = await createProperty(
      { user: ctx.user, organizationId: ctx.organizationId },
      ctx.body
    );
    return created(property, `/api/v1/properties/${property.id}`);
  },
});
