import { noticeStaySchema } from "@/schemas/residents";
import { ok, route } from "@/server/http";
import { recordNotice } from "@/server/services/stays.service";

export const POST = route({
  permission: "stays:write",
  propertyScoped: true,
  bodySchema: noticeStaySchema,
  handler: async (ctx) => {
    const stay = await recordNotice(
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
