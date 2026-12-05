import { NextResponse } from "next/server";
import type { ErrorCode } from "./error-codes";
import type { ErrorDetail } from "./errors";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function ok<T>(data: T, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ data }, { status: 200, headers });
}

export function created<T>(data: T, location: string, headers?: HeadersInit): NextResponse {
  const mergedHeaders = new Headers(headers);
  mergedHeaders.set("Location", location);
  return NextResponse.json({ data }, { status: 201, headers: mergedHeaders });
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export function list<T>(data: T[], meta: PaginationMeta): NextResponse {
  return NextResponse.json({ data, meta }, { status: 200 });
}

export function errorResponse(params: {
  status: number;
  code: ErrorCode;
  message: string;
  details?: ErrorDetail[];
  requestId: string;
}): NextResponse {
  const { status, code, message, details, requestId } = params;
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
        requestId,
      },
    },
    { status }
  );
}
