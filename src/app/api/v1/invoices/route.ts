import { listInvoicesQuerySchema } from "@/schemas/billing";
import { list, route } from "@/server/http";
import { listInvoices } from "@/server/services/billing.service";

export const GET = route({
  permission: "invoices:read",
  propertyScoped: true,
  querySchema: listInvoicesQuerySchema,
  handler: async (ctx) => {
    const result = await listInvoices({ propertyId: ctx.propertyId! }, ctx.query);
    return list(result.data, result.meta);
  },
});
