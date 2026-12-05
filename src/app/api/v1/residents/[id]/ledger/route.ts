import { ok, route } from "@/server/http";
import { getResidentLedger } from "@/server/services/payments.service";

export const GET = route({
  permission: "residents:ledger:read",
  propertyScoped: true,
  handler: async (ctx) => {
    const ledger = await getResidentLedger(
      {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
      },
      ctx.params.id
    );
    return ok(ledger);
  },
});
