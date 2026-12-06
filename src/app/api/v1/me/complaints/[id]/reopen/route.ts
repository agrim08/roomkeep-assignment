import { reopenComplaintSchema } from "@/schemas/complaints";
import { ok, route } from "@/server/http";
import { reopenMyComplaint } from "@/server/services/portal.service";

export const POST = route({
  permission: "resident:portal",
  bodySchema: reopenComplaintSchema,
  handler: async (ctx) => {
    const complaint = await reopenMyComplaint(ctx.user.id, ctx.params.id, ctx.body);
    return ok(complaint);
  },
});
