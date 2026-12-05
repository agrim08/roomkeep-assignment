import { updateRoomSchema } from "@/schemas/inventory";
import { ok, route } from "@/server/http";
import { updateRoom } from "@/server/services/rooms.service";

export const PATCH = route({
  permission: "rooms:write",
  propertyScoped: true,
  bodySchema: updateRoomSchema,
  handler: async (ctx) => {
    const room = await updateRoom({ propertyId: ctx.propertyId! }, ctx.params.id, ctx.body);
    return ok(room);
  },
});
