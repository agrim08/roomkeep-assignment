import type { Prisma } from "@prisma/client";
import type {
  CreateAnnouncementInput,
  ListAnnouncementsQuery,
} from "@/schemas/announcements";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/http";

export async function listAnnouncements(
  scope: { propertyId: string },
  query: ListAnnouncementsQuery
) {
  const { page, pageSize, audience } = query;
  const where: Prisma.AnnouncementWhereInput = {
    propertyId: scope.propertyId,
    ...(audience ? { audience } : {}),
  };

  const [rows, total] = await Promise.all([
    db.announcement.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    }),
    db.announcement.count({ where }),
  ]);

  return {
    data: rows.map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      audience: row.audience,
      createdBy: row.createdBy,
      createdAt: row.createdAt.toISOString(),
    })),
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function listMyAnnouncements(userId: string) {
  const resident = await db.resident.findFirst({
    where: { userId },
    select: { propertyId: true },
  });
  if (!resident) {
    return [];
  }

  const rows = await db.announcement.findMany({
    where: {
      propertyId: resident.propertyId,
      audience: { in: ["ALL", "RESIDENTS"] },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      createdBy: { select: { id: true, name: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    audience: row.audience,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function createAnnouncement(
  ctx: { userId: string; organizationId: string; propertyId: string },
  input: CreateAnnouncementInput
) {
  const created = await db.$transaction(async (tx) => {
    const announcement = await tx.announcement.create({
      data: {
        propertyId: ctx.propertyId,
        title: input.title,
        body: input.body,
        audience: input.audience,
        createdById: ctx.userId,
      },
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "ANNOUNCEMENT_CREATED",
        entityType: "Announcement",
        entityId: announcement.id,
        after: {
          title: announcement.title,
          audience: announcement.audience,
        },
      },
    });

    return announcement;
  });

  return {
    id: created.id,
    title: created.title,
    body: created.body,
    audience: created.audience,
    createdBy: created.createdBy,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function deleteAnnouncement(
  ctx: { userId: string; organizationId: string; propertyId: string },
  announcementId: string
) {
  const existing = await db.announcement.findFirst({
    where: { id: announcementId, propertyId: ctx.propertyId },
  });
  if (!existing) {
    throw new NotFoundError("Announcement not found.");
  }

  await db.$transaction(async (tx) => {
    await tx.announcement.delete({ where: { id: existing.id } });
    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: ctx.propertyId,
        actorId: ctx.userId,
        action: "ANNOUNCEMENT_DELETED",
        entityType: "Announcement",
        entityId: existing.id,
        before: {
          title: existing.title,
          audience: existing.audience,
        },
      },
    });
  });
}
