import type { UserRole } from "@prisma/client";
import { db } from "@/server/db";
import { UnauthorizedError } from "@/server/http/errors";
import { auth } from "./config";

export interface SessionUser {
  id: string;
  organizationId: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
}

/**
 * Resolves the authenticated user from the JWT session and re-checks `isActive`
 * in Postgres on every request so deactivated users are immediately rejected with 401.
 */
export async function getSessionUser(): Promise<SessionUser> {
  const session = await auth();
  const userId = session?.user?.userId;

  if (!userId) {
    throw new UnauthorizedError("Authentication required.");
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      organizationId: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw new UnauthorizedError("Your account is inactive or no longer exists.");
  }

  return user;
}
