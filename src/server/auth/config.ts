import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { loginSchema } from "@/schemas/auth";
import { db } from "@/server/db";
import {
  checkRateLimit,
  consumeRateLimit,
  LOGIN_ACCOUNT_FAILURE_LIMIT,
  resetRateLimit,
} from "@/server/http/rate-limit";
import { authConfig } from "./auth.config";

class RateLimitedLoginError extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const emailLimitKey = `login:email:${email}`;

        if (!checkRateLimit(emailLimitKey, LOGIN_ACCOUNT_FAILURE_LIMIT).allowed) {
          throw new RateLimitedLoginError();
        }

        const findActiveUser = () =>
          db.user.findUnique({
            where: { email },
            select: {
              id: true,
              organizationId: true,
              role: true,
              passwordHash: true,
              isActive: true,
            },
          });

        let user;
        try {
          user = await findActiveUser();
        } catch {
          // Retry once in case serverless Postgres (e.g. Neon) is waking from idle suspend.
          await new Promise((resolve) => setTimeout(resolve, 400));
          user = await findActiveUser();
        }

        if (!user || !user.isActive) {
          consumeRateLimit(emailLimitKey, LOGIN_ACCOUNT_FAILURE_LIMIT);
          return null;
        }

        const passwordMatches = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!passwordMatches) {
          consumeRateLimit(emailLimitKey, LOGIN_ACCOUNT_FAILURE_LIMIT);
          return null;
        }

        resetRateLimit(emailLimitKey);

        return {
          id: user.id,
          userId: user.id,
          role: user.role,
          organizationId: user.organizationId,
        };
      },
    }),
  ],
});
