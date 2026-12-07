import { checkInSchema } from "@/schemas/residents";
import { created, route } from "@/server/http";
import { checkIn } from "@/server/services/stays.service";

export const POST = route({
  permission: "stays:write",
  propertyScoped: true,
  bodySchema: checkInSchema,
  handler: async (ctx) => {
    const stay = await checkIn(
      {
        userId: ctx.user.id,
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId!,
        userRole: ctx.user.role,
      },
      ctx.body
    );
    return created(stay, `/api/v1/stays/${stay.id}`);
  },
});
