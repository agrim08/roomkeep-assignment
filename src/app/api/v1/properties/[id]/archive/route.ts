import { ok, route } from "@/server/http";
import { archiveProperty } from "@/server/services/properties.service";

export const POST = route({
  permission: "properties:write",
  handler: async (ctx) => {
    const property = await archiveProperty(
      { user: ctx.user, organizationId: ctx.organizationId },
      ctx.params.id
    );
    return ok(property);
  },
});
