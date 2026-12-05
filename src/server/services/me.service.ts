import { UserRole } from "@prisma/client";
import type { SessionUser } from "@/server/auth/session";
import { db } from "@/server/db";

export async function getMe(user: SessionUser) {
  let properties: { id: string; name: string; code: string }[] = [];

  if (user.role === UserRole.OWNER) {
    properties = await db.property.findMany({
      where: {
        organizationId: user.organizationId,
        archivedAt: null,
      },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    });
  } else if (user.role === UserRole.RESIDENT) {
    const resident = await db.resident.findFirst({
      where: { userId: user.id, organizationId: user.organizationId },
      select: {
        property: {
          select: { id: true, name: true, code: true },
        },
      },
    });
    if (resident?.property) {
      properties = [resident.property];
    }
  } else {
    const assignments = await db.staffProperty.findMany({
      where: {
        userId: user.id,
        property: {
          organizationId: user.organizationId,
          archivedAt: null,
        },
      },
      select: {
        property: {
          select: { id: true, name: true, code: true },
        },
      },
      orderBy: { property: { name: "asc" } },
    });
    properties = assignments.map((a) => a.property);
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId,
    properties,
  };
}
