import type { CreatePropertyInput, UpdatePropertyInput } from "@/schemas/inventory";
import type { SessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { ConflictError, NotFoundError } from "@/server/http";

export interface OrgContext {
  user: SessionUser;
  organizationId: string;
}

export async function listProperties(ctx: OrgContext) {
  return db.property.findMany({
    where: {
      organizationId: ctx.organizationId,
    },
    orderBy: [{ archivedAt: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      code: true,
      address: true,
      dueDaysAfterPeriodStart: true,
      archivedAt: true,
      createdAt: true,
    },
  });
}

export async function createProperty(ctx: OrgContext, input: CreatePropertyInput) {
  const existing = await db.property.findUnique({
    where: {
      organizationId_code: {
        organizationId: ctx.organizationId,
        code: input.code,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("VALIDATION_ERROR", `Property code "${input.code}" is already in use.`);
  }

  return db.$transaction(async (tx) => {
    const property = await tx.property.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        code: input.code,
        address: input.address,
        dueDaysAfterPeriodStart: input.dueDaysAfterPeriodStart,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: property.id,
        actorId: ctx.user.id,
        action: "PROPERTY_CREATE",
        entityType: "Property",
        entityId: property.id,
        after: { name: property.name, code: property.code },
      },
    });

    return property;
  });
}

export async function updateProperty(ctx: OrgContext, propertyId: string, input: UpdatePropertyInput) {
  const existing = await db.property.findFirst({
    where: { id: propertyId, organizationId: ctx.organizationId },
  });

  if (!existing) {
    throw new NotFoundError("Property not found.");
  }

  if (input.code && input.code !== existing.code) {
    const duplicate = await db.property.findUnique({
      where: {
        organizationId_code: {
          organizationId: ctx.organizationId,
          code: input.code,
        },
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictError(
        "VALIDATION_ERROR",
        `Property code "${input.code}" is already in use.`
      );
    }
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.property.update({
      where: { id: existing.id },
      data: input,
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: updated.id,
        actorId: ctx.user.id,
        action: "PROPERTY_UPDATE",
        entityType: "Property",
        entityId: updated.id,
        before: { name: existing.name, code: existing.code, address: existing.address },
        after: { name: updated.name, code: updated.code, address: updated.address },
      },
    });

    return updated;
  });
}

export async function archiveProperty(ctx: OrgContext, propertyId: string) {
  const existing = await db.property.findFirst({
    where: { id: propertyId, organizationId: ctx.organizationId },
  });

  if (!existing) {
    throw new NotFoundError("Property not found.");
  }

  if (existing.archivedAt) {
    return existing;
  }

  return db.$transaction(async (tx) => {
    const archived = await tx.property.update({
      where: { id: existing.id },
      data: { archivedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        organizationId: ctx.organizationId,
        propertyId: archived.id,
        actorId: ctx.user.id,
        action: "PROPERTY_ARCHIVE",
        entityType: "Property",
        entityId: archived.id,
      },
    });

    return archived;
  });
}
