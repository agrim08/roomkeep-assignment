import { ok, route } from "@/server/http";
import { getComplaintById } from "@/server/services/complaints.service";

export const GET = route({
  permission: "complaints:read",
  propertyScoped: true,
  handler: async (ctx) => {
    const complaint = await getComplaintById(
      {
        user: ctx.user,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.params.id
    );
    return ok(complaint);
  },
});
