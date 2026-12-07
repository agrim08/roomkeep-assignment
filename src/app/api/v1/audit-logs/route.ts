import { listAuditLogsQuerySchema } from "@/schemas/audit-logs";
import { list, route } from "@/server/http";
import { listAuditLogs } from "@/server/services/audit-logs.service";

export const GET = route({
  permission: "audit:read",
  querySchema: listAuditLogsQuerySchema,
  handler: async (ctx) => {
    const result = await listAuditLogs({ organizationId: ctx.organizationId }, ctx.query);
    return list(result.data, result.meta);
  },
});
