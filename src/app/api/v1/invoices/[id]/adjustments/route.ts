import { adjustInvoiceSchema } from "@/schemas/billing";
import { created, route } from "@/server/http";
import { addInvoiceAdjustment } from "@/server/services/billing.service";

export const POST = route({
  permission: "invoices:adjust",
  propertyScoped: true,
  bodySchema: adjustInvoiceSchema,
  handler: async (ctx) => {
    const line = await addInvoiceAdjustment(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.params.id,
      ctx.body
    );
    return created(line, `/api/v1/invoices/${ctx.params.id}`);
  },
});
