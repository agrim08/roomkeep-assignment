import { NextResponse, type NextRequest } from "next/server";
import { handlers } from "@/server/auth";
import { consumeRateLimit, getClientIp, LOGIN_IP_LIMIT } from "@/server/http/rate-limit";

export const { GET } = handlers;

export async function POST(request: NextRequest) {
  const pathname = new URL(request.url).pathname;
  if (pathname.endsWith("/callback/credentials")) {
    const ip = getClientIp(request);
    const limit = consumeRateLimit(`login:ip:${ip}`, LOGIN_IP_LIMIT);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many sign-in attempts. Please wait a minute and try again.",
          },
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(limit.retryAfterSeconds),
          },
        }
      );
    }
  }

  return handlers.POST(request);
}
