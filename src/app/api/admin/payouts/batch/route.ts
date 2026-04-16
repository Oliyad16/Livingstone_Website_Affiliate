import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import {
  payoutRequests,
  payoutBatches,
  payoutBatchItems,
  commissionLedger,
  affiliateProfiles,
  eventLog,
} from "@/lib/db/schema";
import { eq, inArray, and, asc } from "drizzle-orm";
import { parseJson, AdminPayoutBatchSchema } from "@/lib/validation";
import { enforceRateLimit } from "@/lib/rate-limit";

// POST /api/admin/payouts/batch
// Body: { requestIds: string[] }
export async function POST(request: NextRequest) {
  const session = await getAuthSession(request.headers);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const limited = await enforceRateLimit("authMutating", `u:${session.user.id}`);
  if (limited) return limited;

  const parsed = await parseJson(request, AdminPayoutBatchSchema);
  if (!parsed.ok) return parsed.response;
  const { requestIds } = parsed.data;

  // Load payout requests
  const requests = await db.query.payoutRequests.findMany({
    where: and(
      inArray(payoutRequests.id, requestIds),
      eq(payoutRequests.status, "approved")
    ),
  });

  if (!requests.length) {
    return NextResponse.json({ error: "No approved requests found" }, { status: 400 });
  }

  const totalAmountCents = requests.reduce((sum, r) => sum + r.amountCents, 0);

  // Create batch record
  const [batch] = await db
    .insert(payoutBatches)
    .values({ initiatedBy: session.user.id, status: "processing", totalAmountCents })
    .returning();

  const results = [];

  for (const req of requests) {
    const affiliate = await db.query.affiliateProfiles.findFirst({
      where: eq(affiliateProfiles.id, req.affiliateId),
    });

    if (!affiliate?.stripeAccountId || !affiliate.stripeOnboardingComplete) {
      results.push({ affiliateId: req.affiliateId, error: "No connected Stripe account" });
      continue;
    }

    try {
      const transfer = await stripe.transfers.create({
        amount: req.amountCents,
        currency: "usd",
        destination: affiliate.stripeAccountId,
        description: `Affiliate commission payout — ${new Date().toLocaleDateString()}`,
      });

      // FIFO: select only enough approved commissions to cover the payout amount
      const allApproved = await db.query.commissionLedger.findMany({
        where: and(
          eq(commissionLedger.affiliateId, req.affiliateId),
          eq(commissionLedger.status, "approved")
        ),
        columns: { id: true, amountCents: true },
        orderBy: (t) => [asc(t.createdAt)],
      });

      const commissions: { id: string }[] = [];
      let accumulated = 0;
      for (const c of allApproved) {
        if (accumulated >= req.amountCents) break;
        commissions.push({ id: c.id });
        accumulated += c.amountCents;
      }

      await db
        .insert(payoutBatchItems)
        .values({
          batchId: batch.id,
          affiliateId: req.affiliateId,
          commissionIds: commissions.map((c) => c.id),
          amountCents: req.amountCents,
          stripeTransferId: transfer.id,
          status: "completed",
        })
        .returning();

      // Mark commissions as paid
      if (commissions.length) {
        await db
          .update(commissionLedger)
          .set({ status: "paid" })
          .where(inArray(commissionLedger.id, commissions.map((c) => c.id)));
      }

      // Mark payout request as paid (transfer executed)
      await db
        .update(payoutRequests)
        .set({ status: "paid", reviewedAt: new Date(), reviewedBy: session.user.id })
        .where(eq(payoutRequests.id, req.id));

      await db.insert(eventLog).values({
        eventName: "payout_released",
        affiliateId: req.affiliateId,
        userId: session.user.id,
        metadata: {
          stripe_transfer_id: transfer.id,
          amount_cents: req.amountCents,
          batch_id: batch.id,
        },
      });

      results.push({ affiliateId: req.affiliateId, success: true, transferId: transfer.id });
    } catch (err: unknown) {
      results.push({
        affiliateId: req.affiliateId,
        error: err instanceof Error ? err.message : "Unknown error",
      });

      await db.insert(eventLog).values({
        eventName: "payout_failed",
        affiliateId: req.affiliateId,
        metadata: { error: err instanceof Error ? err.message : "Unknown", batch_id: batch.id },
      });
    }
  }

  const allSucceeded = results.every((r) => "success" in r);
  await db
    .update(payoutBatches)
    .set({ status: allSucceeded ? "completed" : "failed", completedAt: new Date() })
    .where(eq(payoutBatches.id, batch.id));

  return NextResponse.json({ batchId: batch.id, results });
}
