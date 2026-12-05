import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { UserRole } from "@prisma/client";
import { getSessionUser, type SessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { hasPermission, type Permission } from "@/server/policies/permissions";
import { ERROR_CODES } from "./error-codes";
import {
  AppError,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnprocessableError,
} from "./errors";
import { errorResponse } from "./response";

export interface RouteContext<TBody = unknown, TQuery = unknown, TParams = Record<string, string>> {
  request: NextRequest;
  requestId: string;
  user: SessionUser;
  organizationId: string;
  propertyId: string | null;
  body: TBody;
  query: TQuery;
  params: TParams;
}

export interface PublicRouteContext<TParams = Record<string, string>> {
  request: NextRequest;
  requestId: string;
  params: TParams;
}

interface AuthenticatedRouteOptions<TBody, TQuery, TParams> {
  permission: Permission;
  propertyScoped?: boolean;
  bodySchema?: z.ZodType<TBody>;
  querySchema?: z.ZodType<TQuery>;
  handler: (ctx: RouteContext<TBody, TQuery, TParams>) => Promise<NextResponse>;
}

interface PublicRouteOptions<TParams> {
  public: true;
  handler: (ctx: PublicRouteContext<TParams>) => Promise<NextResponse>;
}

type RouteOptions<TBody, TQuery, TParams> =
  | AuthenticatedRouteOptions<TBody, TQuery, TParams>
  | PublicRouteOptions<TParams>;

type NextRouteParams<TParams> = {
  params?: Promise<TParams> | TParams;
};

async function verifyPropertyScope(user: SessionUser, propertyId: string): Promise<void> {
  const property = await db.property.findFirst({
    where: {
      id: propertyId,
      organizationId: user.organizationId,
    },
    select: { id: true },
  });

  if (!property) {
    throw new NotFoundError("Property not found.");
  }

  if (user.role === UserRole.OWNER) {
    return;
  }

  if (user.role === UserRole.RESIDENT) {
    const resident = await db.resident.findFirst({
      where: { userId: user.id, propertyId },
      select: { id: true },
    });
    if (!resident) {
      throw new NotFoundError("Property not found.");
    }
    return;
  }

  const assignment = await db.staffProperty.findUnique({
    where: {
      userId_propertyId: {
        userId: user.id,
        propertyId,
      },
    },
    select: { propertyId: true },
  });

  if (!assignment) {
    throw new NotFoundError("Property not found.");
  }
}

function zodIssuesToDetails(issues: z.core.$ZodIssue[]) {
  return issues.map((issue) => ({
    field: issue.path.join(".") || "root",
    message: issue.message,
  }));
}

export function route<TParams = Record<string, string>>(
  options: PublicRouteOptions<TParams>
): (request: NextRequest, context?: NextRouteParams<TParams>) => Promise<NextResponse>;

export function route<
  TBody = unknown,
  TQuery = unknown,
  TParams = Record<string, string>,
>(
  options: AuthenticatedRouteOptions<TBody, TQuery, TParams>
): (request: NextRequest, context?: NextRouteParams<TParams>) => Promise<NextResponse>;

export function route<
  TBody = unknown,
  TQuery = unknown,
  TParams = Record<string, string>,
>(options: RouteOptions<TBody, TQuery, TParams>) {
  return async function routeHandler(
    request: NextRequest,
    context?: NextRouteParams<TParams>
  ): Promise<NextResponse> {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    const resolvedParams = (context?.params ? await context.params : {}) as TParams;

    try {
      if ("public" in options && options.public) {
        return await options.handler({
          request,
          requestId,
          params: resolvedParams,
        });
      }

      const authOptions = options as AuthenticatedRouteOptions<TBody, TQuery, TParams>;
      const user = await getSessionUser();

      if (!hasPermission(user.role, authOptions.permission)) {
        throw new ForbiddenError();
      }

      let propertyId: string | null = null;
      if (authOptions.propertyScoped) {
        const headerPropertyId = request.headers.get("x-property-id")?.trim();
        if (!headerPropertyId) {
          throw new BadRequestError("Missing x-property-id header.");
        }
        await verifyPropertyScope(user, headerPropertyId);
        propertyId = headerPropertyId;
      }

      let body = undefined as TBody;
      if (authOptions.bodySchema) {
        let rawBody: unknown;
        try {
          rawBody = await request.json();
        } catch {
          throw new BadRequestError("Malformed JSON request body.");
        }

        const parsedBody = authOptions.bodySchema.safeParse(rawBody);
        if (!parsedBody.success) {
          throw new UnprocessableError(
            ERROR_CODES.VALIDATION_ERROR,
            "Request validation failed.",
            zodIssuesToDetails(parsedBody.error.issues)
          );
        }
        body = parsedBody.data;
      }

      let query = undefined as TQuery;
      if (authOptions.querySchema) {
        const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
        const parsedQuery = authOptions.querySchema.safeParse(searchParams);
        if (!parsedQuery.success) {
          throw new UnprocessableError(
            ERROR_CODES.VALIDATION_ERROR,
            "Query parameter validation failed.",
            zodIssuesToDetails(parsedQuery.error.issues)
          );
        }
        query = parsedQuery.data;
      }

      return await authOptions.handler({
        request,
        requestId,
        user,
        organizationId: user.organizationId,
        propertyId,
        body,
        query,
        params: resolvedParams,
      });
    } catch (error) {
      if (error instanceof AppError) {
        return errorResponse({
          status: error.status,
          code: error.code,
          message: error.message,
          details: error.details,
          requestId,
        });
      }

      console.error(`[${requestId}] Unhandled route error:`, error);
      return errorResponse({
        status: 500,
        code: ERROR_CODES.INTERNAL_ERROR,
        message: "An unexpected error occurred.",
        requestId,
      });
    }
  };
}
