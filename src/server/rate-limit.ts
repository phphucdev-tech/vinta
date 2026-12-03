import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { rateLimits } from "@/server/db/schema";

export interface RateLimitRule {
  limit: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  lead: { limit: 5, windowMs: 10 * 60_000 },
  order: { limit: 10, windowMs: 10 * 60_000 },
  lookup: { limit: 20, windowMs: 10 * 60_000 },
  login: { limit: 8, windowMs: 15 * 60_000 },
  register: { limit: 5, windowMs: 60 * 60_000 },
  passwordReset: { limit: 3, windowMs: 30 * 60_000 },
  payment: { limit: 10, windowMs: 10 * 60_000 },
  vintai: { limit: 20, windowMs: 10 * 60_000 },
  /** Site-wide daily ceiling: ~3 Groq free-tier models x 200K tokens/day at ~1.9K tokens per question. */
  vintaiGlobal: { limit: 300, windowMs: 24 * 60 * 60_000 },
} as const satisfies Record<string, RateLimitRule>;

/**
 * Fixed-window counter stored in SQLite: one app process on one VPS, so no Redis needed.
 * Returns true when the request is allowed.
 */
export function consumeRateLimit(bucket: string, rule: RateLimitRule, now: number = Date.now()): boolean {
  const resetAt = now + rule.windowMs;
  const row = getDb()
    .insert(rateLimits)
    .values({ bucket, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.bucket,
      set: {
        count: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN ${resetAt} ELSE ${rateLimits.resetAt} END`,
      },
    })
    .returning({ count: rateLimits.count })
    .get();
  return row.count <= rule.limit;
}

export function pruneRateLimits(now: number = Date.now()): void {
  getDb().delete(rateLimits).where(sql`${rateLimits.resetAt} <= ${now}`).run();
}
