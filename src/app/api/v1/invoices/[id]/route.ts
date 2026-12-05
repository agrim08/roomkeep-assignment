import { ok, route } from "@/server/http";
import { getInvoiceById } from "@/server/services/billing.service";

export const GET = route({
  permission: "invoices:read",
  propertyScoped: true,
  handler: async (ctx) => {
    const invoice = await getInvoiceById({ propertyId: ctx.propertyId! }, ctx.params.id);
    return ok(invoice);
  },
});
