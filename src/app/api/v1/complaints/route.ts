import { listComplaintsQuerySchema } from "@/schemas/complaints";
import { list, route } from "@/server/http";
import { listComplaints } from "@/server/services/complaints.service";

export const GET = route({
  permission: "complaints:read",
  propertyScoped: true,
  querySchema: listComplaintsQuerySchema,
  handler: async (ctx) => {
    const result = await listComplaints(
      {
        user: ctx.user,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.query
    );
    return list(result.data, result.meta);
  },
});
