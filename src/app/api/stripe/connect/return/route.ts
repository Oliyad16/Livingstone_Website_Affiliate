import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { affiliateProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const accountId = request.nextUrl.searchParams.get("account");
  if (!accountId) return NextResponse.redirect(new URL("/affiliate/payouts", request.url));

  // Check if onboarding is complete
  const account = await stripe.accounts.retrieve(accountId);
  const complete = account.details_submitted && !account.requirements?.currently_due?.length;

  if (complete) {
    await db
      .update(affiliateProfiles)
      .set({ stripeOnboardingComplete: true })
      .where(eq(affiliateProfiles.stripeAccountId, accountId));
  }

  return NextResponse.redirect(
    new URL(`/affiliate/payouts?onboard=${complete ? "success" : "incomplete"}`, request.url)
  );
}
