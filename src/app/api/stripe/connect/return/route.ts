import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { affiliateProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

/**
 * Stripe Connect onboarding return URL.
 *
 * Stripe redirects the user here after they complete (or abandon) the
 * Express onboarding flow. The query param `account` is populated by the
 * `return_url` we set when creating the account link in /api/stripe/connect/onboard.
 *
 * SECURITY: the `account` param is attacker-controllable. We MUST verify
 * that the account ID in the URL matches the calling user's own
 * affiliate profile before flipping `stripeOnboardingComplete = true`.
 * Without this check, any authenticated user (or unauthenticated request)
 * could mark an arbitrary affiliate as onboarded.
 */
export async function GET(request: NextRequest) {
  const accountId = request.nextUrl.searchParams.get("account");
  if (!accountId) {
    return NextResponse.redirect(new URL("/affiliate/payouts", request.url));
  }

  // Require an authenticated affiliate (or admin) session.
  const session = await getAuthSession(request.headers);
  if (!session || (session.user.role !== "affiliate" && session.user.role !== "admin")) {
    return NextResponse.redirect(
      new URL("/login?next=/affiliate/payouts", request.url)
    );
  }

  // Look up the calling user's own affiliate profile and verify the
  // account ID in the URL belongs to them. Admins are still scoped to
  // their own affiliate profile here — admin-level overrides should be
  // performed through dedicated admin endpoints, not the return URL.
  const affiliate = await db.query.affiliateProfiles.findFirst({
    where: eq(affiliateProfiles.userId, session.user.id),
  });

  if (!affiliate || affiliate.stripeAccountId !== accountId) {
    // Either the user has no affiliate profile, or the account ID was
    // tampered with / belongs to a different affiliate. Refuse to update
    // anything; surface a generic incomplete state to the user.
    return NextResponse.redirect(
      new URL("/affiliate/payouts?onboard=incomplete", request.url)
    );
  }

  // Verified: the account ID belongs to this user. Safe to ask Stripe
  // whether onboarding is complete and persist the result.
  const account = await stripe.accounts.retrieve(accountId);
  const complete = Boolean(
    account.details_submitted && !account.requirements?.currently_due?.length
  );

  if (complete) {
    await db
      .update(affiliateProfiles)
      .set({ stripeOnboardingComplete: true })
      .where(eq(affiliateProfiles.id, affiliate.id));
  }

  return NextResponse.redirect(
    new URL(`/affiliate/payouts?onboard=${complete ? "success" : "incomplete"}`, request.url)
  );
}
