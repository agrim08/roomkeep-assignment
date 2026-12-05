import { StayStatus } from "@prisma/client";
import type { CreateRoomInput, ListRoomsQuery, UpdateRoomInput } from "@/schemas/inventory";
import { db } from "@/server/db";
import { ConflictError, NotFoundError } from "@/server/http";

export interface PropertyContext {
  propertyId: string;
}

export async function listRooms(ctx: PropertyContext, query: ListRoomsQuery) {
  const rooms = await db.room.findMany({
    where: {
      propertyId: ctx.propertyId,
      ...(query.floor ? { floor: query.floor } : {}),
    },
    orderBy: [{ floor: "asc" }, { name: "asc" }],
    include: {
      beds: {
        orderBy: { label: "asc" },
        include: {
          stays: {
            where: { status: StayStatus.ACTIVE },
            take: 1,
            select: {
              id: true,
              residentId: true,
              resident: {
                select: { id: true, fullName: true },
              },
            },
          },
        },
      },
    },
  });

  const search = query.q?.toLowerCase();

  const mappedRooms = rooms
    .map((room) => {
      const beds = room.beds
        .map((bed) => {
          const activeStay = bed.stays[0] ?? null;
          const isOccupied = Boolean(activeStay);
          return {
            id: bed.id,
            roomId: bed.roomId,
            label: bed.label,
            status: bed.status,
            blockReason: bed.blockReason,
            isOccupied,
            activeStayId: activeStay?.id ?? null,
            resident: activeStay?.resident ?? null,
          };
        })
        .filter((bed) => {
          if (query.status && bed.status !== query.status) {
            return false;
          }
          if (query.occupancy === "OCCUPIED" && !bed.isOccupied) {
            return false;
          }
          if (query.occupancy === "FREE" && (bed.isOccupied || bed.status === "BLOCKED")) {
            return false;
          }
          if (search) {
            const roomMatches = room.name.toLowerCase().includes(search);
            const bedMatches = `${room.name}/${bed.label}`.toLowerCase().includes(search);
            const residentMatches = bed.resident?.fullName.toLowerCase().includes(search) ?? false;
            return roomMatches || bedMatches || residentMatches;
          }
          return true;
        });

      return {
        id: room.id,
        propertyId: room.propertyId,
        name: room.name,
        floor: room.floor,
        type: room.type,
        monthlyRent: room.monthlyRent,
        beds,
      };
    })
    .filter((room) => {
      if (query.status || query.occupancy || search) {
        return room.beds.length > 0;
      }
      return true;
    });

  // Capacity summary across the entire property (unfiltered)
  let physicalBeds = 0;
  let sellableBeds = 0;
  let occupiedBeds = 0;
  let blockedBeds = 0;

  for (const room of rooms) {
    for (const bed of room.beds) {
      physicalBeds += 1;
      if (bed.status === "BLOCKED") {
        blockedBeds += 1;
      } else {
        sellableBeds += 1;
      }
      if (bed.stays.length > 0) {
        occupiedBeds += 1;
      }
    }
  }

  return {
    rooms: mappedRooms,
    summary: {
      physicalBeds,
      sellableBeds,
      occupiedBeds,
      freeBeds: sellableBeds - occupiedBeds,
      blockedBeds,
    },
  };
}

export async function createRoom(ctx: PropertyContext, input: CreateRoomInput) {
  const existing = await db.room.findUnique({
    where: {
      propertyId_name: {
        propertyId: ctx.propertyId,
        name: input.name,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("VALIDATION_ERROR", `Room "${input.name}" already exists.`);
  }

  return db.room.create({
    data: {
      propertyId: ctx.propertyId,
      name: input.name,
      floor: input.floor,
      type: input.type,
      monthlyRent: input.monthlyRent,
    },
  });
}

export async function updateRoom(ctx: PropertyContext, roomId: string, input: UpdateRoomInput) {
  const existing = await db.room.findFirst({
    where: { id: roomId, propertyId: ctx.propertyId },
  });

  if (!existing) {
    throw new NotFoundError("Room not found.");
  }

  if (input.name && input.name !== existing.name) {
    const duplicate = await db.room.findUnique({
      where: {
        propertyId_name: {
          propertyId: ctx.propertyId,
          name: input.name,
        },
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictError("VALIDATION_ERROR", `Room "${input.name}" already exists.`);
    }
  }

  return db.room.update({
    where: { id: existing.id },
    data: input,
  });
}
