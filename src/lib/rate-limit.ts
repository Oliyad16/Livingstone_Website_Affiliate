import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/observability/logger";

const log = logger.child({ scope: "rate-limit" });

/**
 * Rate-limiting helpers backed by Upstash Redis.
 *
 * Why per-route limiters: each public surface has a different abuse
 * profile (lead spam vs. payout API hammering vs. referral click
 * scraping), so we want different windows and budgets per route.
 *
 * Why fail-open: if Upstash is unreachable we'd rather degrade to
 * "no rate limit" than refuse all traffic. The failure is logged via
 * structured pino at warn level so dashboards can alert. Failing
 * closed for the public payment-adjacent endpoints would be a denial
 * of service we're inflicting on ourselves.
 *
 * Configuration: requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
 * to be set. If either is missing, the limiter degrades to a no-op
 * (with a one-time warning) so local development works without Redis.
 */

let redis: Redis | null = null;
let warnedMissingEnv = false;

function getRedis(): Redis | null {
  if (redis) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    if (!warnedMissingEnv) {
      log.warn(
        { hasUrl: Boolean(url), hasToken: Boolean(token) },
        "UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN missing — rate limiting disabled"
      );
      warnedMissingEnv = true;
    }
    return null;
  }
  redis = new Redis({ url, token });
  return redis;
}

/**
 * Build a sliding-window limiter. Sliding window is the right default
 * for "N requests per period" — it prevents the boundary-burst problem
 * that fixed windows have.
 */
function buildLimiter(prefix: string, requests: number, window: `${number} ${"s" | "m" | "h"}`) {
  const r = getRedis();
  if (!r) return null;
  return new Ratelimit({
    redis: r,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: true,
    prefix: `la:rl:${prefix}`,
  });
}

// ─── Per-route limiters ──────────────────────────────────────────────────────
//
// Lazy-initialized so importing this module from a route doesn't
// instantiate Redis at build time.

type LimiterMap = {
  leadCapture: ReturnType<typeof buildLimiter>;
  payoutRequest: ReturnType<typeof buildLimiter>;
  mcpWrite: ReturnType<typeof buildLimiter>;
  authMutating: ReturnType<typeof buildLimiter>;
  referralClick: ReturnType<typeof buildLimiter>;
};

let limiters: LimiterMap | null = null;

function getLimiters(): LimiterMap {
  if (limiters) return limiters;
  limiters = {
    // Lead capture: ~one form per ~30s for a normal user, plenty of
    // headroom for legitimate bursts. Per IP.
    leadCapture: buildLimiter("lead", 20, "1 m"),
    // Payout requests: humans don't request payouts faster than a few
    // per minute even when impatient. Per affiliate user (caller sets
    // the identifier).
    payoutRequest: buildLimiter("payout", 10, "1 m"),
    // MCP write: machine-to-machine, but a runaway agent could fire
    // hundreds. Cap to 60/m on the API key (passed as identifier).
    mcpWrite: buildLimiter("mcp", 60, "1 m"),
    // Generic auth-adjacent mutations (admin endpoints) — modest cap.
    authMutating: buildLimiter("authmut", 30, "1 m"),
    // Referral redirect: heavily public, click farms abuse this. 60/m
    // per IP is plenty for any normal browsing pattern.
    referralClick: buildLimiter("ref", 60, "1 m"),
  };
  return limiters;
}

// ─── Identifier extraction ───────────────────────────────────────────────────

/**
 * Pick a stable identifier for rate-limiting. Prefer the most specific
 * known caller (user ID, then IP). Falls back to "unknown" only if
 * nothing usable is present, which would lump all such requests into
 * one bucket — acceptable degradation.
 */
export function clientIp(request: NextRequest): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    // First entry is the original client; later entries are added by proxies.
    return xff.split(",")[0]?.trim() || "unknown";
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}

// ─── Apply helpers ───────────────────────────────────────────────────────────

export type LimiterKey = keyof LimiterMap;

export interface RateLimitResult {
  ok: boolean;
  limit: number;
  remaining: number;
  reset: number; // epoch ms
}

/**
 * Check the limiter for `key` against `identifier`. Returns
 * { ok: true } if no limiter is configured (e.g. dev without
 * Upstash env vars).
 */
export async function checkRateLimit(
  key: LimiterKey,
  identifier: string
): Promise<RateLimitResult> {
  const limiter = getLimiters()[key];
  if (!limiter) return { ok: true, limit: Infinity, remaining: Infinity, reset: 0 };

  try {
    const { success, limit, remaining, reset } = await limiter.limit(identifier);
    return { ok: success, limit, remaining, reset };
  } catch (err) {
    log.warn(
      {
        err: err instanceof Error ? err.message : String(err),
        limiter: key,
        identifier,
      },
      "limiter check failed — failing open"
    );
    return { ok: true, limit: Infinity, remaining: Infinity, reset: 0 };
  }
}

/**
 * Convenience wrapper that returns a 429 NextResponse when limited,
 * or null when the request should proceed. Sets standard
 * RateLimit-* response headers so callers can debug without us
 * having to remember.
 */
export async function enforceRateLimit(
  key: LimiterKey,
  identifier: string
): Promise<NextResponse | null> {
  const result = await checkRateLimit(key, identifier);
  if (result.ok) return null;
  const retryAfterSec = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
  return NextResponse.json(
    {
      error: "Too many requests",
      retryAfter: retryAfterSec,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
        "RateLimit-Limit": String(result.limit),
        "RateLimit-Remaining": String(result.remaining),
        "RateLimit-Reset": String(Math.ceil(result.reset / 1000)),
      },
    }
  );
}
