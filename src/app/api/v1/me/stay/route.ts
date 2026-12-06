import { ok, route } from "@/server/http";
import { getMyStay } from "@/server/services/portal.service";

export const GET = route({
  permission: "resident:portal",
  handler: async (ctx) => {
    const data = await getMyStay(ctx.user.id);
    return ok(data);
  },
});
