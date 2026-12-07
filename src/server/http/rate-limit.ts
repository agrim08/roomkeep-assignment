export interface RateLimitOptions {
  limit: number;
  windowMs: number;
  now?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const buckets = new Map<string, number[]>();
const MAX_BUCKETS = 2000;

export const LOGIN_IP_LIMIT: RateLimitOptions = {
  limit: 15,
  windowMs: 60_000,
};

export const LOGIN_ACCOUNT_FAILURE_LIMIT: RateLimitOptions = {
  limit: 8,
  windowMs: 5 * 60_000,
};

function pruneOldBuckets(now: number, maxWindowMs: number) {
  if (buckets.size <= MAX_BUCKETS) return;
  const cutoff = now - maxWindowMs;
  for (const [key, timestamps] of buckets.entries()) {
    if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= cutoff) {
      buckets.delete(key);
    }
  }
}

export function checkRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = options.now ?? Date.now();
  const windowStart = now - options.windowMs;
  const recent = (buckets.get(key) ?? []).filter((ts) => ts > windowStart);

  if (recent.length === 0) {
    buckets.delete(key);
  } else {
    buckets.set(key, recent);
  }

  if (recent.length >= options.limit) {
    const oldest = recent[0];
    const retryAfterMs = Math.max(1000, oldest + options.windowMs - now);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  return {
    allowed: true,
    remaining: options.limit - recent.length,
    retryAfterSeconds: 0,
  };
}

export function consumeRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = options.now ?? Date.now();
  const status = checkRateLimit(key, { ...options, now });
  if (!status.allowed) {
    return status;
  }

  const recent = buckets.get(key) ?? [];
  recent.push(now);
  buckets.set(key, recent);
  pruneOldBuckets(now, options.windowMs);

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - recent.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

export function clearAllRateLimits() {
  buckets.clear();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}
