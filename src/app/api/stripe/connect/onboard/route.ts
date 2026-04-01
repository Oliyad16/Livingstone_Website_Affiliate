import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { affiliateProfiles, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || (session.user.role !== "affiliate" && session.user.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const affiliate = await db.query.affiliateProfiles.findFirst({
    where: eq(affiliateProfiles.userId, session.user.id),
  });
  if (!affiliate) return NextResponse.json({ error: "Affiliate not found" }, { status: 404 });

  let accountId = affiliate.stripeAccountId;

  // Create connected account if it doesn't exist
  if (!accountId) {
    const user = await db.query.users.findFirst({
      where: eq(users.id, session.user.id),
    });

    const account = await stripe.accounts.create({
      email: user?.email,
      controller: {
        losses: { payments: "application" },
        fees: { payer: "application" },
        stripe_dashboard: { type: "express" },
      },
    });

    accountId = account.id;
    await db
      .update(affiliateProfiles)
      .set({ stripeAccountId: accountId })
      .where(eq(affiliateProfiles.id, affiliate.id));
  }

  // Create onboarding link
  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${process.env.NEXT_PUBLIC_APP_URL}/affiliate/payouts?onboard=refresh`,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/stripe/connect/return?account=${accountId}`,
    type: "account_onboarding",
  });

  return NextResponse.json({ url: accountLink.url });
}
