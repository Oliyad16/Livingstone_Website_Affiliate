import { db } from "@/lib/db";
import {
  affiliateProfiles,
  commissionRules,
  commissionRuleHistory,
  payoutRequests,
  payoutBatches,
  payoutBatchItems,
  commissionLedger,
  reconciliationQueue,
  eventLog,
} from "@/lib/db/schema";
import { eq, and, isNull, inArray, asc } from "drizzle-orm";
import { stripe } from "@/lib/stripe";
import { captureError } from "@/lib/observability/capture";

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
//
// Mirrors the same transactional + reconciliation guarantees as
// /api/admin/payouts/batch. See that route's header comment for the
// full rationale (B4 fix).
export async function triggerPayoutBatch(args: { requestIds: string[] }) {
  const requests = await db.query.payoutRequests.findMany({
    where: and(
      inArray(payoutRequests.id, args.requestIds),
      eq(payoutRequests.status, "approved")
    ),
  });

  if (!requests.length) return { error: "No approved requests found" };

  const total = requests.reduce((s, r) => s + r.amountCents, 0);
  const [batch] = await db
    .insert(payoutBatches)
    .values({ status: "processing", totalAmountCents: total })
    .returning();

  const results: Array<
    | { affiliateId: string; success: true; transferId: string }
    | { affiliateId: string; error: string }
  > = [];

  for (const req of requests) {
    const affiliate = await db.query.affiliateProfiles.findFirst({
      where: eq(affiliateProfiles.id, req.affiliateId),
    });
    if (!affiliate?.stripeAccountId || !affiliate.stripeOnboardingComplete) {
      await db.insert(payoutBatchItems).values({
        batchId: batch.id,
        affiliateId: req.affiliateId,
        commissionIds: [],
        amountCents: req.amountCents,
        status: "failed",
      });
      results.push({ affiliateId: req.affiliateId, error: "No connected Stripe account" });
      continue;
    }

    // Pre-select commissions to mark paid (FIFO).
    const allApproved = await db.query.commissionLedger.findMany({
      where: and(
        eq(commissionLedger.affiliateId, req.affiliateId),
        eq(commissionLedger.status, "approved")
      ),
      columns: { id: true, amountCents: true },
      orderBy: (t) => [asc(t.createdAt)],
    });
    const commissionIds: string[] = [];
    let accumulated = 0;
    for (const c of allApproved) {
      if (accumulated >= req.amountCents) break;
      commissionIds.push(c.id);
      accumulated += c.amountCents;
    }

    let transferId: string;
    try {
      const transfer = await stripe.transfers.create(
        {
          amount: req.amountCents,
          currency: "usd",
          destination: affiliate.stripeAccountId,
          metadata: {
            payout_request_id: req.id,
            affiliate_id: req.affiliateId,
            batch_id: batch.id,
            actor: MCP_ACTOR,
          },
        },
        { idempotencyKey: `payout_request:${req.id}` }
      );
      transferId = transfer.id;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Stripe transfer failed";
      await db.insert(payoutBatchItems).values({
        batchId: batch.id,
        affiliateId: req.affiliateId,
        commissionIds,
        amountCents: req.amountCents,
        status: "failed",
      });
      await db.insert(eventLog).values({
        eventName: "payout_failed",
        affiliateId: req.affiliateId,
        metadata: { error: message, batch_id: batch.id, payout_request_id: req.id, actor: MCP_ACTOR },
      });
      results.push({ affiliateId: req.affiliateId, error: message });
      continue;
    }

    try {
      await db.transaction(async (tx) => {
        await tx.insert(payoutBatchItems).values({
          batchId: batch.id,
          affiliateId: req.affiliateId,
          commissionIds,
          amountCents: req.amountCents,
          stripeTransferId: transferId,
          status: "completed",
        });
        if (commissionIds.length) {
          await tx
            .update(commissionLedger)
            .set({ status: "paid" })
            .where(inArray(commissionLedger.id, commissionIds));
        }
        await tx
          .update(payoutRequests)
          .set({ status: "paid", reviewedAt: new Date() })
          .where(eq(payoutRequests.id, req.id));
        await tx.insert(eventLog).values({
          eventName: "payout_released",
          affiliateId: req.affiliateId,
          metadata: {
            stripe_transfer_id: transferId,
            amount_cents: req.amountCents,
            batch_id: batch.id,
            payout_request_id: req.id,
            actor: MCP_ACTOR,
          },
        });
      });
      results.push({ affiliateId: req.affiliateId, success: true, transferId });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "DB write failed after transfer";
      try {
        await db.insert(reconciliationQueue).values({
          kind: "transfer_succeeded_db_failed",
          status: "pending",
          affiliateId: req.affiliateId,
          payoutRequestId: req.id,
          batchId: batch.id,
          stripeTransferId: transferId,
          amountCents: req.amountCents,
          errorMessage,
          metadata: { commission_ids: commissionIds, actor: MCP_ACTOR },
        });
      } catch (reconcileErr) {
        captureError(reconcileErr, {
          scope: "mcp.trigger_payout_batch.reconciliation-enqueue-failed",
          severity: "critical",
          stripeTransferId: transferId,
          payoutRequestId: req.id,
          batchId: batch.id,
          actor: MCP_ACTOR,
          originalError: errorMessage,
        });
      }
      await db.insert(eventLog).values({
        eventName: "payout_reconciliation_required",
        affiliateId: req.affiliateId,
        metadata: {
          stripe_transfer_id: transferId,
          payout_request_id: req.id,
          batch_id: batch.id,
          error: errorMessage,
          actor: MCP_ACTOR,
        },
      });
      results.push({
        affiliateId: req.affiliateId,
        error: `Transfer ${transferId} succeeded but DB update failed — reconciliation queued`,
      });
    }
  }

  const allSucceeded = results.every(
    (r): r is { affiliateId: string; success: true; transferId: string } => "success" in r
  );
  await db
    .update(payoutBatches)
    .set({ status: allSucceeded ? "completed" : "failed", completedAt: new Date() })
    .where(eq(payoutBatches.id, batch.id));

  return { batchId: batch.id, results };
}
