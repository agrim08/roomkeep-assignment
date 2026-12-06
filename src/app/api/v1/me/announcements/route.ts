import { ok, route } from "@/server/http";
import { listMyAnnouncements } from "@/server/services/announcements.service";

export const GET = route({
  permission: "resident:portal",
  propertyScoped: false,
  handler: async (ctx) => {
    const items = await listMyAnnouncements(ctx.user.id);
    return ok(items);
  },
});
