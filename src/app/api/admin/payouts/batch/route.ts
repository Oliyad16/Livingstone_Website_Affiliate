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
  reconciliationQueue,
} from "@/lib/db/schema";
import { eq, inArray, and, asc } from "drizzle-orm";
import { parseJson, AdminPayoutBatchSchema } from "@/lib/validation";
import { enforceRateLimit } from "@/lib/rate-limit";
import { captureError } from "@/lib/observability/capture";

/**
 * POST /api/admin/payouts/batch
 * Body: { requestIds: string[] }
 *
 * Releases approved payout requests via Stripe Connect transfers.
 *
 * SAFETY (B4 fix):
 *   The previous implementation called stripe.transfers.create() and
 *   then updated four tables sequentially. If the Postgres writes
 *   failed for any reason, money was already moved on Stripe but our
 *   ledger said the affiliate was still unpaid. The next batch run
 *   would happily double-pay them.
 *
 *   This version:
 *     1. Creates the Stripe transfer FIRST (it's the only step we
 *        cannot roll back) but pre-selects the commission IDs to be
 *        marked paid, so we know exactly what to update.
 *     2. Wraps every DB write that depends on the transfer succeeding
 *        in a single db.transaction() — atomically marks the
 *        commissions paid, the payout request paid, the batch item
 *        completed, and writes the audit log.
 *     3. If the transaction throws AFTER the transfer succeeded, we
 *        enqueue a reconciliation_queue row (kind:
 *        transfer_succeeded_db_failed) and continue with the next
 *        request. An operator must reconcile that row by hand before
 *        re-running the affected request.
 *     4. Stripe transfers always specify an idempotency key derived
 *        from the payout_request id. Re-runs against the same request
 *        won't create a duplicate transfer.
 *
 *   Failure modes covered:
 *     - Stripe transfer rejected: nothing committed, batch item
 *       written with status:"failed", payout request stays approved.
 *     - Stripe succeeded + DB failed: reconciliation row enqueued.
 *     - Stripe succeeded + DB succeeded: happy path.
 */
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

  // Load approved payout requests in scope.
  const requests = await db.query.payoutRequests.findMany({
    where: and(inArray(payoutRequests.id, requestIds), eq(payoutRequests.status, "approved")),
  });

  if (!requests.length) {
    return NextResponse.json({ error: "No approved requests found" }, { status: 400 });
  }

  const totalAmountCents = requests.reduce((sum, r) => sum + r.amountCents, 0);

  // Create the batch row up front so every per-request write can FK
  // to it (and so the batch is visible mid-flight in operator queries).
  const [batch] = await db
    .insert(payoutBatches)
    .values({ initiatedBy: session.user.id, status: "processing", totalAmountCents })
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
      // Pre-flight failure — nothing to roll back. Record a failed
      // batch item so it shows up in admin reports.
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

    // Pre-select the commissions we'll mark paid. FIFO: only enough
    // approved commissions to cover this payout amount.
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
      // Idempotency key tied to the payout request, NOT the batch —
      // so a re-run of the same request after a partial failure
      // returns the existing transfer instead of creating a duplicate.
      const transfer = await stripe.transfers.create(
        {
          amount: req.amountCents,
          currency: "usd",
          destination: affiliate.stripeAccountId,
          description: `Affiliate commission payout — ${new Date().toLocaleDateString()}`,
          metadata: {
            payout_request_id: req.id,
            affiliate_id: req.affiliateId,
            batch_id: batch.id,
          },
        },
        { idempotencyKey: `payout_request:${req.id}` }
      );
      transferId = transfer.id;
    } catch (err: unknown) {
      // Transfer creation failed — Stripe didn't move money. Safe to
      // record a failed batch item and move on.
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
        userId: session.user.id,
        metadata: { error: message, batch_id: batch.id, payout_request_id: req.id },
      });
      results.push({ affiliateId: req.affiliateId, error: message });
      continue;
    }

    // Stripe transfer succeeded. From here on, any failure leaves us
    // in an inconsistent state and we MUST file a reconciliation row.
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
          .set({ status: "paid", reviewedAt: new Date(), reviewedBy: session.user.id })
          .where(eq(payoutRequests.id, req.id));

        await tx.insert(eventLog).values({
          eventName: "payout_released",
          affiliateId: req.affiliateId,
          userId: session.user.id,
          metadata: {
            stripe_transfer_id: transferId,
            amount_cents: req.amountCents,
            batch_id: batch.id,
            payout_request_id: req.id,
            commission_count: commissionIds.length,
          },
        });
      });

      results.push({ affiliateId: req.affiliateId, success: true, transferId });
    } catch (err: unknown) {
      // Money sent. Ledger NOT updated. File for operator review.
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
          metadata: {
            commission_ids: commissionIds,
            initiated_by: session.user.id,
          },
        });
      } catch (reconcileErr) {
        // If even the reconciliation insert fails, log to Sentry as a
        // last resort. We swallow this nested error so the outer loop
        // continues — the operator will spot the issue from Stripe's
        // side regardless, but we want the alert too.
        captureError(reconcileErr, {
          scope: "payout-batch.reconciliation-enqueue-failed",
          severity: "critical",
          stripeTransferId: transferId,
          payoutRequestId: req.id,
          batchId: batch.id,
          originalError: errorMessage,
        });
      }
      await db.insert(eventLog).values({
        eventName: "payout_reconciliation_required",
        affiliateId: req.affiliateId,
        userId: session.user.id,
        metadata: {
          stripe_transfer_id: transferId,
          payout_request_id: req.id,
          batch_id: batch.id,
          error: errorMessage,
        },
      });
      results.push({
        affiliateId: req.affiliateId,
        error: `Transfer ${transferId} succeeded but DB update failed — reconciliation queued`,
      });
    }
  }

  const allSucceeded = results.every((r): r is { affiliateId: string; success: true; transferId: string } => "success" in r);
  await db
    .update(payoutBatches)
    .set({ status: allSucceeded ? "completed" : "failed", completedAt: new Date() })
    .where(eq(payoutBatches.id, batch.id));

  return NextResponse.json({ batchId: batch.id, results });
}
