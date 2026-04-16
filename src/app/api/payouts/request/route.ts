import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { payoutRequests, eventLog, affiliateProfiles, commissionLedger } from "@/lib/db/schema";
import { eq, and, sum } from "drizzle-orm";
import { parseJson, PayoutRequestSchema } from "@/lib/validation";
import { enforceRateLimit } from "@/lib/rate-limit";

const MIN_PAYOUT_CENTS = 5000; // $50 minimum

export async function POST(request: NextRequest) {
  const session = await getAuthSession(request.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limited = await enforceRateLimit("payoutRequest", `u:${session.user.id}`);
  if (limited) return limited;

  const parsed = await parseJson(request, PayoutRequestSchema);
  if (!parsed.ok) return parsed.response;
  const { amountCents } = parsed.data;

  if (amountCents < MIN_PAYOUT_CENTS) {
    return NextResponse.json(
      { error: `Minimum payout is $${MIN_PAYOUT_CENTS / 100}` },
      { status: 400 }
    );
  }

  // Ownership: look up affiliate owned by the authenticated user
  const affiliate = await db.query.affiliateProfiles.findFirst({
    where: eq(affiliateProfiles.userId, session.user.id),
    columns: { id: true, status: true, stripeOnboardingComplete: true },
  });

  if (!affiliate) {
    return NextResponse.json({ error: "No affiliate profile found" }, { status: 403 });
  }

  if (affiliate.status !== "active") {
    return NextResponse.json({ error: "Affiliate account is not active" }, { status: 403 });
  }

  if (!affiliate.stripeOnboardingComplete) {
    return NextResponse.json(
      { error: "Complete Stripe onboarding before requesting a payout" },
      { status: 403 }
    );
  }

  // Balance check: sum of approved commissions
  const result = await db
    .select({ total: sum(commissionLedger.amountCents) })
    .from(commissionLedger)
    .where(
      and(
        eq(commissionLedger.affiliateId, affiliate.id),
        eq(commissionLedger.status, "approved")
      )
    );

  const approvedBalance = Number(result[0]?.total ?? 0);
  if (amountCents > approvedBalance) {
    return NextResponse.json(
      { error: `Insufficient balance. Available: $${(approvedBalance / 100).toFixed(2)}` },
      { status: 400 }
    );
  }

  const [payout] = await db
    .insert(payoutRequests)
    .values({ affiliateId: affiliate.id, amountCents, status: "pending" })
    .returning();

  await db.insert(eventLog).values({
    eventName: "payout_requested",
    userId: session.user.id,
    affiliateId: affiliate.id,
    metadata: { amount_cents: amountCents, payout_request_id: payout.id },
  });

  return NextResponse.json({ ok: true, id: payout.id });
}
