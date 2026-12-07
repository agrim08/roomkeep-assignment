import bcrypt from "bcryptjs";
import { Prisma, UserRole } from "@prisma/client";
import type { InviteStaffInput, ListStaffQuery, UpdateStaffInput } from "@/schemas/staff";
import { db } from "@/server/db";
import { ERROR_CODES } from "@/server/http/error-codes";
import { ConflictError, ForbiddenError, NotFoundError } from "@/server/http/errors";

export interface StaffContext {
  userId: string;
  organizationId: string;
}

const staffSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  staffProperties: {
    select: {
      property: {
        select: { id: true, name: true, code: true },
      },
    },
    orderBy: { property: { name: "asc" as const } },
  },
} satisfies Prisma.UserSelect;

function serializeStaff(
  user: Prisma.UserGetPayload<{ select: typeof staffSelect }>,
  allOrgProperties: { id: string; name: string; code: string }[]
) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    properties:
      user.role === UserRole.OWNER
        ? allOrgProperties
        : user.staffProperties.map((sp) => sp.property),
  };
}

async function assertOrgPropertiesExist(
  client: Prisma.TransactionClient | typeof db,
  organizationId: string,
  propertyIds: string[]
) {
  const uniqueIds = Array.from(new Set(propertyIds));
  const properties = await client.property.findMany({
    where: {
      id: { in: uniqueIds },
      organizationId,
      archivedAt: null,
    },
    select: { id: true },
  });

  if (properties.length !== uniqueIds.length) {
    throw new NotFoundError("One or more selected properties were not found.");
  }

  return uniqueIds;
}

export async function listStaff(ctx: StaffContext, query: ListStaffQuery) {
  const where: Prisma.UserWhereInput = {
    organizationId: ctx.organizationId,
    role: query.role ? query.role : { not: UserRole.RESIDENT },
    ...(query.status === "ACTIVE"
      ? { isActive: true }
      : query.status === "INACTIVE"
        ? { isActive: false }
        : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { email: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, rows, orgProperties] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
      select: staffSelect,
    }),
    db.property.findMany({
      where: { organizationId: ctx.organizationId, archivedAt: null },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    data: rows.map((row) => serializeStaff(row, orgProperties)),
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function inviteStaff(ctx: StaffContext, input: InviteStaffInput) {
  const email = input.email.toLowerCase();
  const uniquePropertyIds = await assertOrgPropertiesExist(
    db,
    ctx.organizationId,
    input.propertyIds
  );

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(
      ERROR_CODES.CONFLICT,
      `An account with email "${email}" already exists.`
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    const [created, orgProperties] = await Promise.all([
      db.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            organizationId: ctx.organizationId,
            name: input.name,
            email,
            passwordHash,
            role: input.role as UserRole,
            isActive: true,
            staffProperties: {
              createMany: {
                data: uniquePropertyIds.map((propertyId) => ({ propertyId })),
              },
            },
          },
          select: staffSelect,
        });

        await tx.auditLog.create({
          data: {
            organizationId: ctx.organizationId,
            actorId: ctx.userId,
            action: "STAFF_INVITE",
            entityType: "User",
            entityId: user.id,
            after: {
              name: user.name,
              email: user.email,
              role: user.role,
              propertyIds: uniquePropertyIds,
            },
          },
        });

        return user;
      }),
      db.property.findMany({
        where: { organizationId: ctx.organizationId, archivedAt: null },
        select: { id: true, name: true, code: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return serializeStaff(created, orgProperties);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ConflictError(
        ERROR_CODES.CONFLICT,
        `An account with email "${email}" already exists.`
      );
    }
    throw error;
  }
}

export async function updateStaffMember(
  ctx: StaffContext,
  staffId: string,
  input: UpdateStaffInput
) {
  const existing = await db.user.findFirst({
    where: {
      id: staffId,
      organizationId: ctx.organizationId,
      role: { not: UserRole.RESIDENT },
    },
    select: staffSelect,
  });

  if (!existing) {
    throw new NotFoundError("Staff member not found.");
  }

  if (existing.id === ctx.userId && input.isActive === false) {
    throw new ConflictError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      "You cannot revoke your own access."
    );
  }

  if (
    existing.role === UserRole.OWNER &&
    (input.isActive === false || input.role !== undefined || input.propertyIds !== undefined)
  ) {
    throw new ForbiddenError("Owner account permissions cannot be restricted here.");
  }

  const nextPropertyIds = input.propertyIds
    ? await assertOrgPropertiesExist(db, ctx.organizationId, input.propertyIds)
    : undefined;

  let action = "STAFF_UPDATE";
  if (input.isActive !== undefined && input.isActive !== existing.isActive) {
    action = input.isActive ? "STAFF_REACTIVATE" : "STAFF_REVOKE";
  }

  const [updated, orgProperties] = await Promise.all([
    db.$transaction(async (tx) => {
      if (nextPropertyIds !== undefined) {
        await tx.staffProperty.deleteMany({
          where: { userId: existing.id },
        });
        await tx.staffProperty.createMany({
          data: nextPropertyIds.map((propertyId) => ({
            userId: existing.id,
            propertyId,
          })),
        });
      }

      const user = await tx.user.update({
        where: { id: existing.id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.role !== undefined ? { role: input.role as UserRole } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
        select: staffSelect,
      });

      await tx.auditLog.create({
        data: {
          organizationId: ctx.organizationId,
          actorId: ctx.userId,
          action,
          entityType: "User",
          entityId: user.id,
          reason: input.reason || null,
          before: {
            name: existing.name,
            role: existing.role,
            isActive: existing.isActive,
            propertyIds: existing.staffProperties.map((sp) => sp.property.id),
          },
          after: {
            name: user.name,
            role: user.role,
            isActive: user.isActive,
            propertyIds: user.staffProperties.map((sp) => sp.property.id),
          },
        },
      });

      return user;
    }),
    db.property.findMany({
      where: { organizationId: ctx.organizationId, archivedAt: null },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return serializeStaff(updated, orgProperties);
}
