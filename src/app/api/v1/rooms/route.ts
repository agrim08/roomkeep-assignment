import { createRoomSchema, listRoomsQuerySchema } from "@/schemas/inventory";
import { created, ok, route } from "@/server/http";
import { createRoom, listRooms } from "@/server/services/rooms.service";

export const GET = route({
  permission: "rooms:read",
  propertyScoped: true,
  querySchema: listRoomsQuerySchema,
  handler: async (ctx) => {
    const data = await listRooms({ propertyId: ctx.propertyId! }, ctx.query);
    return ok(data);
  },
});

export const POST = route({
  permission: "rooms:write",
  propertyScoped: true,
  bodySchema: createRoomSchema,
  handler: async (ctx) => {
    const room = await createRoom({ propertyId: ctx.propertyId! }, ctx.body);
    return created(room, `/api/v1/rooms/${room.id}`);
  },
});
