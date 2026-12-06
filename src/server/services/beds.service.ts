import { BedStatus, StayStatus, type Prisma } from "@prisma/client";
import type {
  BlockBedInput,
  CreateBedInput,
  ListBedsQuery,
  UpdateBedInput,
} from "@/schemas/inventory";
import { db } from "@/server/db";
import { ConflictError, ERROR_CODES, NotFoundError } from "@/server/http";
import type { PropertyContext } from "./rooms.service";

export async function listBeds(ctx: PropertyContext, query: ListBedsQuery) {
  const searchParts = query.q
    ? query.q
        .split(/[\/\s]+/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const where: Prisma.BedWhereInput = {
    propertyId: ctx.propertyId,
    ...(query.roomId ? { roomId: query.roomId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.occupancy === "OCCUPIED"
      ? { stays: { some: { status: StayStatus.ACTIVE } } }
      : query.occupancy === "FREE"
        ? {
            status: BedStatus.AVAILABLE,
            stays: { none: { status: StayStatus.ACTIVE } },
          }
        : {}),
    ...(query.q
      ? {
          OR: [
            { label: { contains: query.q, mode: "insensitive" } },
            { room: { name: { contains: query.q, mode: "insensitive" } } },
            ...(searchParts.length >= 2
              ? [
                  {
                    AND: [
                      { room: { name: { contains: searchParts[0], mode: "insensitive" as const } } },
                      { label: { contains: searchParts.slice(1).join("/"), mode: "insensitive" as const } },
                    ],
                  },
                ]
              : []),
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    db.bed.count({ where }),
    db.bed.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: [{ room: { name: "asc" } }, { label: "asc" }],
      include: {
        room: { select: { id: true, name: true, floor: true, monthlyRent: true } },
        stays: {
          where: { status: StayStatus.ACTIVE },
          take: 1,
          select: {
            id: true,
            resident: { select: { id: true, fullName: true } },
          },
        },
      },
    }),
  ]);

  const data = rows.map((bed) => {
    const activeStay = bed.stays[0] ?? null;
    return {
      id: bed.id,
      roomId: bed.roomId,
      roomName: bed.room.name,
      floor: bed.room.floor,
      monthlyRent: bed.room.monthlyRent,
      label: bed.label,
      status: bed.status,
      blockReason: bed.blockReason,
      isOccupied: Boolean(activeStay),
      activeStayId: activeStay?.id ?? null,
      resident: activeStay?.resident ?? null,
    };
  });

  return {
    data,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function createBed(ctx: PropertyContext, roomId: string, input: CreateBedInput) {
  const room = await db.room.findFirst({
    where: { id: roomId, propertyId: ctx.propertyId },
    select: { id: true },
  });

  if (!room) {
    throw new NotFoundError("Room not found.");
  }

  const existing = await db.bed.findUnique({
    where: { roomId_label: { roomId: room.id, label: input.label } },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(
      ERROR_CODES.VALIDATION_ERROR,
      `Bed "${input.label}" already exists in this room.`
    );
  }

  return db.bed.create({
    data: {
      roomId: room.id,
      propertyId: ctx.propertyId,
      label: input.label,
      status: BedStatus.AVAILABLE,
    },
  });
}

export async function updateBed(ctx: PropertyContext, bedId: string, input: UpdateBedInput) {
  const existing = await db.bed.findFirst({
    where: { id: bedId, propertyId: ctx.propertyId },
  });

  if (!existing) {
    throw new NotFoundError("Bed not found.");
  }

  if (input.label !== existing.label) {
    const duplicate = await db.bed.findUnique({
      where: { roomId_label: { roomId: existing.roomId, label: input.label } },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictError(
        ERROR_CODES.VALIDATION_ERROR,
        `Bed "${input.label}" already exists in this room.`
      );
    }
  }

  return db.bed.update({
    where: { id: existing.id },
    data: { label: input.label },
  });
}

export async function blockBed(ctx: PropertyContext, bedId: string, input: BlockBedInput) {
  const bed = await db.bed.findFirst({
    where: { id: bedId, propertyId: ctx.propertyId },
    include: {
      stays: {
        where: { status: StayStatus.ACTIVE },
        take: 1,
        select: { id: true },
      },
    },
  });

  if (!bed) {
    throw new NotFoundError("Bed not found.");
  }

  if (bed.stays.length > 0) {
    throw new ConflictError(
      ERROR_CODES.BED_OCCUPIED,
      "Cannot block a bed that currently has an active stay."
    );
  }

  return db.bed.update({
    where: { id: bed.id },
    data: {
      status: BedStatus.BLOCKED,
      blockReason: input.reason,
    },
  });
}

export async function unblockBed(ctx: PropertyContext, bedId: string) {
  const bed = await db.bed.findFirst({
    where: { id: bedId, propertyId: ctx.propertyId },
  });

  if (!bed) {
    throw new NotFoundError("Bed not found.");
  }

  return db.bed.update({
    where: { id: bed.id },
    data: {
      status: BedStatus.AVAILABLE,
      blockReason: null,
    },
  });
}
