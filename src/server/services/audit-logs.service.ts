import type { Prisma } from "@prisma/client";
import type { ListAuditLogsQuery } from "@/schemas/audit-logs";
import { db } from "@/server/db";

export async function listAuditLogs(ctx: { organizationId: string }, query: ListAuditLogsQuery) {
  const createdAtFilter: Prisma.DateTimeFilter = {};
  if (query.from) {
    createdAtFilter.gte = new Date(`${query.from}T00:00:00.000+05:30`);
  }
  if (query.to) {
    createdAtFilter.lte = new Date(`${query.to}T23:59:59.999+05:30`);
  }

  const where: Prisma.AuditLogWhereInput = {
    organizationId: ctx.organizationId,
    ...(query.propertyId ? { propertyId: query.propertyId } : {}),
    ...(query.action ? { action: query.action } : {}),
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.from || query.to ? { createdAt: createdAtFilter } : {}),
    ...(query.q
      ? {
          OR: [
            { action: { contains: query.q, mode: "insensitive" } },
            { entityType: { contains: query.q, mode: "insensitive" } },
            { entityId: { contains: query.q, mode: "insensitive" } },
            { reason: { contains: query.q, mode: "insensitive" } },
            { actor: { name: { contains: query.q, mode: "insensitive" } } },
            { actor: { email: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        actor: { select: { id: true, name: true, email: true, role: true } },
        property: { select: { id: true, name: true, code: true } },
      },
    }),
  ]);

  return {
    data: rows.map((row) => ({
      id: row.id,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      reason: row.reason,
      before: row.before,
      after: row.after,
      createdAt: row.createdAt.toISOString(),
      actor: row.actor,
      property: row.property,
    })),
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}
