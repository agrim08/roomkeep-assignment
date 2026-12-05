import { ok, route } from "@/server/http";
import { checkHealth } from "@/server/services/health.service";

export const GET = route({
  public: true,
  handler: async () => {
    const health = await checkHealth();
    return ok(health);
  },
});
