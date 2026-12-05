import { listBedsQuerySchema } from "@/schemas/inventory";
import { list, route } from "@/server/http";
import { listBeds } from "@/server/services/beds.service";

export const GET = route({
  permission: "beds:read",
  propertyScoped: true,
  querySchema: listBedsQuerySchema,
  handler: async (ctx) => {
    const result = await listBeds({ propertyId: ctx.propertyId! }, ctx.query);
    return list(result.data, result.meta);
  },
});
