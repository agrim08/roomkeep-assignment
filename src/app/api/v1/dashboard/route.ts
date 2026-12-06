import { ok, route } from "@/server/http";
import { getDashboardSummary } from "@/server/services/dashboard.service";

export const GET = route({
  permission: "dashboard:read",
  propertyScoped: true,
  handler: async (ctx) => {
    const data = await getDashboardSummary({
      user: ctx.user,
      propertyId: ctx.propertyId!,
    });
    return ok(data);
  },
});
