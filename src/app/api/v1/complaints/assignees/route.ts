import { listComplaintAssigneesQuerySchema } from "@/schemas/complaints";
import { ok, route } from "@/server/http";
import { listComplaintAssignees } from "@/server/services/complaints.service";

export const GET = route({
  permission: "complaints:assign",
  propertyScoped: true,
  querySchema: listComplaintAssigneesQuerySchema,
  handler: async (ctx) => {
    const assignees = await listComplaintAssignees({
      organizationId: ctx.organizationId,
      propertyId: ctx.propertyId!,
      q: ctx.query.q,
    });
    return ok(assignees);
  },
});
