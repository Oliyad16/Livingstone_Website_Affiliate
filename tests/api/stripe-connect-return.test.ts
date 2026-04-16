/**
 * Regression test for the Stripe Connect return URL auth-bypass (B1).
 *
 * Threat model the original bug enabled:
 *   1. Anyone (including unauthenticated requests) could hit
 *      /api/stripe/connect/return?account=acct_FOO to flip
 *      stripeOnboardingComplete = true on the affiliate row that
 *      owns acct_FOO.
 *   2. Authenticated user A could pass acct_BELONGING_TO_USER_B and
 *      mark user B as fully onboarded.
 *
 * The fix:
 *   - Require an authenticated affiliate/admin session.
 *   - Look up the calling user's own affiliate row and verify the
 *     `account` query param matches affiliate.stripeAccountId before
 *     persisting any change.
 *
 * These tests assert the gates fire correctly without mocking out the
 * actual database update (so a regression that loosens the check is
 * caught regardless of how the update is wired).
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// Hoisted mock state so vi.mock factories (which run before the
// imports) can read/write through closures.
const mocks = vi.hoisted(() => ({
  session: null as null | { user: { id: string; role: string } },
  affiliate: null as null | { id: string; stripeAccountId: string | null },
  stripeAccount: { details_submitted: true, requirements: { currently_due: [] as string[] } },
  updateCalled: false,
  updateRowFilter: undefined as unknown,
}));

vi.mock("@/lib/auth", () => ({
  getAuthSession: vi.fn(async () => mocks.session),
}));

vi.mock("@/lib/stripe", () => ({
  stripe: {
    accounts: { retrieve: vi.fn(async () => mocks.stripeAccount) },
  },
}));

vi.mock("@/lib/db", () => {
  const update = vi.fn(() => ({
    set: vi.fn(() => ({
      where: vi.fn(async (filter: unknown) => {
        mocks.updateCalled = true;
        mocks.updateRowFilter = filter;
      }),
    })),
  }));
  return {
    db: {
      query: {
        affiliateProfiles: {
          findFirst: vi.fn(async () => mocks.affiliate),
        },
      },
      update,
    },
  };
});

// drizzle-orm's eq() is referenced by the route. We import it lazily
// after the mocks are set up so the real implementation is used.
async function callRoute(url: string) {
  const mod = await import("@/app/api/stripe/connect/return/route");
  const req = new NextRequest(url);
  return mod.GET(req);
}

beforeEach(() => {
  mocks.session = null;
  mocks.affiliate = null;
  mocks.stripeAccount = { details_submitted: true, requirements: { currently_due: [] } };
  mocks.updateCalled = false;
  mocks.updateRowFilter = undefined;
});

describe("GET /api/stripe/connect/return — auth bypass regression (B1)", () => {
  it("redirects unauthenticated requests to login and never updates the DB", async () => {
    mocks.session = null;

    const res = await callRoute("http://localhost/api/stripe/connect/return?account=acct_attacker");

    expect(res.status).toBe(307); // NextResponse.redirect default
    expect(res.headers.get("location")).toContain("/login");
    expect(mocks.updateCalled).toBe(false);
  });

  it("rejects an account ID that does not match the caller's own affiliate row", async () => {
    mocks.session = { user: { id: "user-a", role: "affiliate" } };
    mocks.affiliate = { id: "aff-a", stripeAccountId: "acct_owned_by_A" };

    const res = await callRoute(
      "http://localhost/api/stripe/connect/return?account=acct_owned_by_B"
    );

    expect(res.headers.get("location")).toContain("onboard=incomplete");
    expect(mocks.updateCalled).toBe(false);
  });

  it("rejects when the caller has no affiliate profile at all", async () => {
    mocks.session = { user: { id: "user-noaff", role: "affiliate" } };
    mocks.affiliate = null;

    const res = await callRoute(
      "http://localhost/api/stripe/connect/return?account=acct_anything"
    );

    expect(res.headers.get("location")).toContain("onboard=incomplete");
    expect(mocks.updateCalled).toBe(false);
  });

  it("rejects clients (non-affiliate, non-admin roles)", async () => {
    mocks.session = { user: { id: "client-1", role: "client" } };

    const res = await callRoute("http://localhost/api/stripe/connect/return?account=acct_x");

    expect(res.headers.get("location")).toContain("/login");
    expect(mocks.updateCalled).toBe(false);
  });

  it("redirects to payouts (no account) when account param is missing", async () => {
    const res = await callRoute("http://localhost/api/stripe/connect/return");

    expect(res.headers.get("location")).toMatch(/\/affiliate\/payouts$/);
    expect(mocks.updateCalled).toBe(false);
  });

  it("marks onboarding complete only when account ID matches AND Stripe says it's done", async () => {
    mocks.session = { user: { id: "user-a", role: "affiliate" } };
    mocks.affiliate = { id: "aff-a", stripeAccountId: "acct_owned_by_A" };
    mocks.stripeAccount = { details_submitted: true, requirements: { currently_due: [] } };

    const res = await callRoute(
      "http://localhost/api/stripe/connect/return?account=acct_owned_by_A"
    );

    expect(res.headers.get("location")).toContain("onboard=success");
    expect(mocks.updateCalled).toBe(true);
  });

  it("does NOT mark complete when Stripe still has outstanding requirements", async () => {
    mocks.session = { user: { id: "user-a", role: "affiliate" } };
    mocks.affiliate = { id: "aff-a", stripeAccountId: "acct_owned_by_A" };
    mocks.stripeAccount = {
      details_submitted: true,
      requirements: { currently_due: ["external_account"] },
    };

    const res = await callRoute(
      "http://localhost/api/stripe/connect/return?account=acct_owned_by_A"
    );

    expect(res.headers.get("location")).toContain("onboard=incomplete");
    expect(mocks.updateCalled).toBe(false);
  });
});
