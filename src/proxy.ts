import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/server/auth/auth.config";

const { auth } = NextAuth(authConfig);

const STAFF_PREFIXES = [
  "/dashboard",
  "/rooms",
  "/residents",
  "/billing",
  "/payments",
  "/expenses",
  "/complaints",
  "/announcements",
  "/staff",
  "/audit-log",
];

function isStaffPath(pathname: string): boolean {
  return STAFF_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isReceiptPath(pathname: string): boolean {
  return pathname === "/receipts" || pathname.startsWith("/receipts/");
}

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const sessionUser = req.auth?.user;
  const isAuthenticated = Boolean(sessionUser?.userId);

  // Never redirect API routes; route() returns JSON 401/403/404 envelopes.
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  if (pathname === "/login") {
    if (isAuthenticated) {
      const target = sessionUser?.role === "RESIDENT" ? "/portal" : "/dashboard";
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  const requiresAuth =
    pathname === "/portal" ||
    pathname.startsWith("/portal/") ||
    isReceiptPath(pathname) ||
    isStaffPath(pathname);

  if (requiresAuth && !isAuthenticated) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthenticated && sessionUser?.role === "RESIDENT" && isStaffPath(pathname)) {
    return NextResponse.redirect(new URL("/portal", req.url));
  }

  if (
    isAuthenticated &&
    sessionUser?.role !== "RESIDENT" &&
    (pathname === "/portal" || pathname.startsWith("/portal/"))
  ) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
});

export default proxy;

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
