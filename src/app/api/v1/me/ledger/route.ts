import { ok, route } from "@/server/http";
import { getMyLedger } from "@/server/services/portal.service";

export const GET = route({
  permission: "resident:portal",
  handler: async (ctx) => {
    const data = await getMyLedger(ctx.user.id);
    return ok(data);
  },
});
