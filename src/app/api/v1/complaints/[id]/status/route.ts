import { updateComplaintStatusSchema } from "@/schemas/complaints";
import { ok, route } from "@/server/http";
import { updateComplaintStatus } from "@/server/services/complaints.service";

export const POST = route({
  permission: "complaints:status",
  propertyScoped: true,
  bodySchema: updateComplaintStatusSchema,
  handler: async (ctx) => {
    const complaint = await updateComplaintStatus(
      {
        user: ctx.user,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.params.id,
      ctx.body
    );
    return ok(complaint);
  },
});
