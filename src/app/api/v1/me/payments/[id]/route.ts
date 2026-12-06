import { ok, route } from "@/server/http";
import { getMyPaymentById } from "@/server/services/portal.service";

export const GET = route({
  permission: "resident:portal",
  handler: async (ctx) => {
    const receipt = await getMyPaymentById(ctx.user.id, ctx.params.id);
    return ok(receipt);
  },
});
