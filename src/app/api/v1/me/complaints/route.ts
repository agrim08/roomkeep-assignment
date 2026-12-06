import { createComplaintSchema } from "@/schemas/complaints";
import { created, ok, route } from "@/server/http";
import { createMyComplaint, listMyComplaints } from "@/server/services/portal.service";

export const GET = route({
  permission: "resident:portal",
  handler: async (ctx) => {
    const data = await listMyComplaints(ctx.user.id);
    return ok(data);
  },
});

export const POST = route({
  permission: "resident:portal",
  bodySchema: createComplaintSchema,
  handler: async (ctx) => {
    const complaint = await createMyComplaint(ctx.user.id, ctx.body);
    return created(complaint, `/api/v1/me/complaints`);
  },
});
