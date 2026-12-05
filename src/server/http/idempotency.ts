import crypto from "node:crypto";
import { ERROR_CODES } from "./error-codes";
import { BadRequestError } from "./errors";

export function hashRequestBody(body: unknown): string {
  const serialized = JSON.stringify(body ?? null);
  return crypto.createHash("sha256").update(serialized).digest("hex");
}

export function requireIdempotencyKey(request: Request): string {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key) {
    throw new BadRequestError(
      "Missing Idempotency-Key header.",
      ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED
    );
  }
  return key;
}
