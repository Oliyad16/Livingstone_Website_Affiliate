import { db } from "@/lib/db";
import {
  affiliateProfiles,
  commissionRules,
  commissionRuleHistory,
  payoutRequests,
  eventLog,
} from "@/lib/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { stripe } from "@/lib/stripe";

// All write tools log to event_log with actor = "mcp_agent"
const MCP_ACTOR = "mcp_agent";

// ── Tool: update_affiliate ────────────────────────────────────────────────────
export async function updateAffiliate(args: {
  affiliateId: string;
  status?: "active" | "suspended" | "pending";
  commissionRateBps?: number; // basis points
}) {
  const { affiliateId, status, commissionRateBps } = args;

  if (status) {
    await db
      .update(affiliateProfiles)
      .set({ status })
      .where(eq(affiliateProfiles.id, affiliateId));

    await db.insert(eventLog).values({
      eventName: status === "active" ? "affiliate_approved" : "affiliate_suspended",
      affiliateId,
      metadata: { new_status: status, actor: MCP_ACTOR },
    });
  }

  if (commissionRateBps !== undefined) {
    const existing = await db.query.commissionRules.findFirst({
      where: and(eq(commissionRules.affiliateId, affiliateId), isNull(commissionRules.plan)),
    });

    if (existing) {
      await db.insert(commissionRuleHistory).values({
        ruleId: existing.id,
        oldRate: existing.rate,
        newRate: commissionRateBps,
        // changedBy is null for machine-initiated changes; actor is logged to event_log
      });
      await db
        .update(commissionRules)
        .set({ rate: commissionRateBps })
        .where(eq(commissionRules.id, existing.id));
    } else {
      await db.insert(commissionRules).values({
        affiliateId,
        rate: commissionRateBps,
        type: "percentage",
      });
    }
  }

  return { ok: true, affiliateId };
}

// ── Tool: approve_payout ──────────────────────────────────────────────────────
export async function approvePayout(args: { requestId: string }) {
  await db
    .update(payoutRequests)
    .set({ status: "approved", reviewedAt: new Date() })
    .where(eq(payoutRequests.id, args.requestId));

  await db.insert(eventLog).values({
    eventName: "payout_approved",
    metadata: { payout_request_id: args.requestId, actor: MCP_ACTOR },
  });

  return { ok: true, requestId: args.requestId };
}

// ── Tool: trigger_payout_batch ────────────────────────────────────────────────
// Delegates to the batch API logic inline
export async function triggerPayoutBatch(args: { requestIds: string[] }) {
  const { payoutBatches, payoutBatchItems, commissionLedger } = await import("@/lib/db/schema");
  const { inArray } = await import("drizzle-orm");

  const requests = await db.query.payoutRequests.findMany({
    where: and(
      inArray(payoutRequests.id, args.requestIds),
      eq(payoutRequests.status, "approved")
    ),
  });

  if (!requests.length) return { error: "No approved requests found" };

  const total = requests.reduce((s, r) => s + r.amountCents, 0);
  // MCP-triggered batches have no human actor; initiatedBy is nullable for machine triggers
  const [batch] = await db
    .insert(payoutBatches)
    .values({ status: "processing", totalAmountCents: total })
    .returning();

  const results = [];
  for (const req of requests) {
    const affiliate = await db.query.affiliateProfiles.findFirst({
      where: eq(affiliateProfiles.id, req.affiliateId),
    });
    if (!affiliate?.stripeAccountId) {
      results.push({ affiliateId: req.affiliateId, error: "No Stripe account" });
      continue;
    }
    try {
      const transfer = await stripe.transfers.create({
        amount: req.amountCents,
        currency: "usd",
        destination: affiliate.stripeAccountId,
      });
      const commissions = await db.query.commissionLedger.findMany({
        where: and(
          eq(commissionLedger.affiliateId, req.affiliateId),
          eq(commissionLedger.status, "approved")
        ),
        columns: { id: true },
      });
      await db.insert(payoutBatchItems).values({
        batchId: batch.id,
        affiliateId: req.affiliateId,
        commissionIds: commissions.map((c) => c.id),
        amountCents: req.amountCents,
        stripeTransferId: transfer.id,
        status: "completed",
      });
      if (commissions.length) {
        await db
          .update(commissionLedger)
          .set({ status: "paid" })
          .where(inArray(commissionLedger.id, commissions.map((c) => c.id)));
      }
      results.push({ affiliateId: req.affiliateId, success: true });
    } catch (e: unknown) {
      results.push({ affiliateId: req.affiliateId, error: e instanceof Error ? e.message : "Error" });
    }
  }

  return { batchId: batch.id, results };
}
