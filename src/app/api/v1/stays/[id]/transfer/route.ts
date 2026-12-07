import { transferStaySchema } from "@/schemas/residents";
import { ok, route } from "@/server/http";
import { transferStay } from "@/server/services/stays.service";

export const POST = route({
  permission: "stays:write",
  propertyScoped: true,
  bodySchema: transferStaySchema,
  handler: async (ctx) => {
    const stay = await transferStay(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
        userRole: ctx.user.role,
      },
      ctx.params.id,
      ctx.body
    );
    return ok(stay);
  },
});
