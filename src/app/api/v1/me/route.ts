import { ok, route } from "@/server/http";
import { getMe } from "@/server/services/me.service";

export const GET = route({
  permission: "me:read",
  handler: async (ctx) => {
    const me = await getMe(ctx.user);
    return ok(me);
  },
});
