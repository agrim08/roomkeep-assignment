import { voidInvoiceSchema } from "@/schemas/billing";
import { ok, route } from "@/server/http";
import { voidInvoice } from "@/server/services/billing.service";

export const POST = route({
  permission: "invoices:void",
  propertyScoped: true,
  bodySchema: voidInvoiceSchema,
  handler: async (ctx) => {
    const invoice = await voidInvoice(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.params.id,
      ctx.body
    );
    return ok(invoice);
  },
});
