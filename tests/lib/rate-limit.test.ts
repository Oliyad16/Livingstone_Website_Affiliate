/**
 * Tests for the rate-limit helpers.
 *
 * Two paths are exercised here:
 *   1. No Upstash env vars → limiter should fail-open (dev mode).
 *   2. clientIp() should pull the first XFF entry / fall through to
 *      x-real-ip / fall back to "unknown".
 *
 * The full Redis-backed behavior is best validated via integration
 * tests against a real Upstash instance (Week 7); unit-mocking the
 * Upstash client buys us little because the contract we care about is
 * "remote answers exactly what we asked".
 */

import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";

beforeEach(() => {
  // Each test gets a fresh module instance so the warned-once flag
  // and lazy redis singleton don't bleed across cases.
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
});

describe("rate-limit (dev mode, no Upstash configured)", () => {
  it("checkRateLimit fails open when env vars are unset", async () => {
    const { checkRateLimit } = await import("@/lib/rate-limit");
    const result = await checkRateLimit("leadCapture", "ip:127.0.0.1");
    expect(result.ok).toBe(true);
    expect(result.remaining).toBe(Infinity);
  });

  it("enforceRateLimit returns null (= proceed) when env vars are unset", async () => {
    const { enforceRateLimit } = await import("@/lib/rate-limit");
    const result = await enforceRateLimit("payoutRequest", "u:abc");
    expect(result).toBeNull();
  });
});

describe("clientIp", () => {
  it("returns the first entry from x-forwarded-for", async () => {
    const { clientIp } = await import("@/lib/rate-limit");
    const req = new NextRequest("http://x/", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1, 10.0.0.2" },
    });
    expect(clientIp(req)).toBe("203.0.113.7");
  });

  it("trims whitespace around the first entry", async () => {
    const { clientIp } = await import("@/lib/rate-limit");
    const req = new NextRequest("http://x/", {
      headers: { "x-forwarded-for": "  198.51.100.42 , 10.0.0.1" },
    });
    expect(clientIp(req)).toBe("198.51.100.42");
  });

  it("falls back to x-real-ip when no XFF header", async () => {
    const { clientIp } = await import("@/lib/rate-limit");
    const req = new NextRequest("http://x/", {
      headers: { "x-real-ip": "192.0.2.99" },
    });
    expect(clientIp(req)).toBe("192.0.2.99");
  });

  it("returns 'unknown' when no IP headers are present", async () => {
    const { clientIp } = await import("@/lib/rate-limit");
    const req = new NextRequest("http://x/");
    expect(clientIp(req)).toBe("unknown");
  });
});
