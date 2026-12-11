import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "@/server/env";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const memory = new Map<string, { count: number; reset: number }>();
const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis =
  redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

// Upstash limiters are fixed-budget: one limiter per (limit) value so the
// per-route budgets passed to rateLimit() are actually honored.
const limiters = new Map<number, Ratelimit>();
function limiterFor(limit: number) {
  if (!redis) return null;
  let limiter = limiters.get(limit);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, "1 m"),
      prefix: `gatherly:security:${limit}`,
      analytics: false,
    });
    limiters.set(limit, limiter);
  }
  return limiter;
}

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function csrfOriginOK(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).origin === new URL(env().SITE_URL).origin;
  } catch {
    return false;
  }
}

function memoryLimit(key: string, limit: number) {
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.reset < now) {
    memory.set(key, { count: 1, reset: now + 60_000 });
    return { success: true, remaining: limit - 1, reset: now + 60_000 };
  }
  entry.count += 1;
  if (memory.size > 10_000) {
    for (const [id, value] of memory) if (value.reset < now) memory.delete(id);
    // Hard cap: evict oldest (Map insertion order) until bounded again.
    while (memory.size > 10_000) {
      const oldest = memory.keys().next().value;
      if (oldest === undefined) break;
      memory.delete(oldest);
    }
  }
  return {
    success: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    reset: entry.reset,
  };
}

export async function rateLimit(key: string, limit = 10) {
  const limiter = limiterFor(limit);
  if (limiter) {
    try {
      const result = await limiter.limit(key);
      return { success: result.success, remaining: result.remaining, reset: result.reset };
    } catch (error) {
      // Fail open to the in-memory limiter rather than taking auth routes down
      // with a Redis outage.
      console.error("Rate limiter backend unavailable, falling back to memory", error);
    }
  }
  return memoryLimit(key, limit);
}

export function clientKey(request: Request) {
  let trustProxy = false;
  try {
    trustProxy = env().TRUST_PROXY === "true";
  } catch {
    trustProxy = process.env.TRUST_PROXY === "true";
  }
  // The trusted proxy appends the real client IP last; earlier entries are
  // client-supplied and spoofable, so never key budgets on the first hop.
  const forwarded = trustProxy
    ? request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
    : null;
  return forwarded || "local";
}

export function noStore(response: Response) {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  return response;
}

/** Reject oversized JSON bodies before parsing (content-length pre-check). */
export function bodyTooLarge(request: Request, maxBytes = 256_000) {
  const len = Number(request.headers.get("content-length") || 0);
  return Number.isFinite(len) && len > maxBytes;
}
