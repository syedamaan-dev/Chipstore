import "server-only";
import { headers } from "next/headers";
import { AppError } from "./http";

const buckets = new Map<string, { count: number; reset: number }>();

/**
 * Fixed-window in-memory rate limiter (per server instance).
 * For multi-instance production deployments back this with Redis/Upstash —
 * see docs/PRODUCTION_READINESS.md.
 */
export async function rateLimit(scope: string, limit: number, windowMs: number) {
  if (process.env.DISABLE_RATE_LIMIT === "true") return;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  b.count++;
  if (b.count > limit) throw new AppError("rate_limited", "Too many requests. Please wait a moment and try again.", 429);
}
