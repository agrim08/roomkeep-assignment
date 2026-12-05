export interface ApiErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];
  readonly requestId?: string;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: ApiErrorDetail[];
    requestId?: string;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

export interface ApiPaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiListResult<T> {
  data: T[];
  meta: ApiPaginationMeta;
}

let activePropertyId: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setActivePropertyId(propertyId: string | null): void {
  activePropertyId = propertyId;
}

export function getActivePropertyId(): string | null {
  return activePropertyId;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  propertyId?: string | null;
  idempotencyKey?: string;
}

async function executeRequest<TPayload>(
  path: string,
  options: ApiFetchOptions
): Promise<{ status: number; payload: TPayload | null }> {
  const { body, propertyId, idempotencyKey, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);

  if (body !== undefined && !mergedHeaders.has("Content-Type")) {
    mergedHeaders.set("Content-Type", "application/json");
  }

  const effectivePropertyId = propertyId !== undefined ? propertyId : activePropertyId;
  if (effectivePropertyId) {
    mergedHeaders.set("x-property-id", effectivePropertyId);
  }

  if (idempotencyKey) {
    mergedHeaders.set("Idempotency-Key", idempotencyKey);
  }

  const response = await fetch(path, {
    ...rest,
    headers: mergedHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401) {
    unauthorizedHandler?.();
    throw new ApiError({
      status: 401,
      code: "UNAUTHORIZED",
      message: "Your session has expired. Please sign in again.",
    });
  }

  if (response.status === 204) {
    return { status: 204, payload: null };
  }

  const payload = (await response.json().catch(() => null)) as
    | (TPayload & {
        error?: { code?: string; message?: string; details?: ApiErrorDetail[]; requestId?: string };
      })
    | null;

  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      code: payload?.error?.code ?? "INTERNAL_ERROR",
      message: payload?.error?.message ?? "Request failed.",
      details: payload?.error?.details,
      requestId: payload?.error?.requestId,
    });
  }

  return { status: response.status, payload };
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { status, payload } = await executeRequest<{ data?: T }>(path, options);
  if (status === 204 || !payload) {
    return undefined as T;
  }
  return (payload.data ?? payload) as T;
}

export async function apiFetchList<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<ApiListResult<T>> {
  const { payload } = await executeRequest<{ data?: T[]; meta?: ApiPaginationMeta }>(
    path,
    options
  );
  return {
    data: payload?.data ?? [],
    meta: payload?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 1 },
  };
}
