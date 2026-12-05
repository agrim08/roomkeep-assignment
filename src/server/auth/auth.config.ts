import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      userId: string;
      role: UserRole;
      organizationId: string;
    };
  }

  interface User {
    userId: string;
    role: UserRole;
    organizationId: string;
  }
}

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.userId = user.userId;
        token.role = user.role;
        token.organizationId = user.organizationId;
      }
      return token;
    },
    session({ session, token }) {
      session.user = {
        ...session.user,
        userId: String(token.userId ?? ""),
        role: token.role as UserRole,
        organizationId: String(token.organizationId ?? ""),
      };
      return session;
    },
  },
};
