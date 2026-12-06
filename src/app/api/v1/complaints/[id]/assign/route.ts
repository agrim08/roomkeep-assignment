import { assignComplaintSchema } from "@/schemas/complaints";
import { ok, route } from "@/server/http";
import { assignComplaint } from "@/server/services/complaints.service";

export const POST = route({
  permission: "complaints:assign",
  propertyScoped: true,
  bodySchema: assignComplaintSchema,
  handler: async (ctx) => {
    const complaint = await assignComplaint(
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
