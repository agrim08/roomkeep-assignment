import { addComplaintCommentSchema } from "@/schemas/complaints";
import { created, route } from "@/server/http";
import { addComplaintComment } from "@/server/services/complaints.service";

export const POST = route({
  permission: "complaints:comment",
  propertyScoped: true,
  bodySchema: addComplaintCommentSchema,
  handler: async (ctx) => {
    const event = await addComplaintComment(
      {
        user: ctx.user,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.params.id,
      ctx.body
    );
    return created(event, `/api/v1/complaints/${ctx.params.id}`);
  },
});
