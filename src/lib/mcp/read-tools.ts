import { db } from "@/lib/db";
import {
  affiliateProfiles,
  attributions,
  commissionLedger,
  payoutRequests,
  users,
  leads,
} from "@/lib/db/schema";
import { eq, and, gte, lte, sql } from "drizzle-orm";

// ── Tool: list_affiliates ─────────────────────────────────────────────────────
export async function listAffiliates(args: { status?: string }) {
  const rows = await db
    .select({
      id: affiliateProfiles.id,
      code: affiliateProfiles.code,
      status: affiliateProfiles.status,
      stripeConnected: affiliateProfiles.stripeOnboardingComplete,
      email: users.email,
      name: users.name,
      clicks: sql<number>`(
        select count(*) from attributions where affiliate_id = affiliate_profiles.id
      )`,
      totalEarned: sql<number>`(
        select coalesce(sum(amount_cents), 0) from commission_ledger
        where affiliate_id = affiliate_profiles.id
      )`,
      pendingBalance: sql<number>`(
        select coalesce(sum(amount_cents), 0) from commission_ledger
        where affiliate_id = affiliate_profiles.id and status = 'approved'
      )`,
    })
    .from(affiliateProfiles)
    .leftJoin(users, eq(affiliateProfiles.userId, users.id))
    .where(
      args.status
        ? eq(affiliateProfiles.status, args.status as "active" | "pending" | "suspended")
        : undefined
    );

  return rows.map((r) => ({
    ...r,
    totalEarned: `$${(Number(r.totalEarned) / 100).toFixed(2)}`,
    pendingBalance: `$${(Number(r.pendingBalance) / 100).toFixed(2)}`,
  }));
}

// ── Tool: get_affiliate_stats ─────────────────────────────────────────────────
export async function getAffiliateStats(args: {
  affiliateId?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const from = args.dateFrom ? new Date(args.dateFrom) : new Date(Date.now() - 30 * 86400_000);
  const to = args.dateTo ? new Date(args.dateTo) : new Date();

  const [clickData, commData, leadData] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(attributions)
      .where(
        args.affiliateId
          ? and(
              eq(attributions.affiliateId, args.affiliateId),
              gte(attributions.createdAt, from),
              lte(attributions.createdAt, to)
            )
          : and(gte(attributions.createdAt, from), lte(attributions.createdAt, to))
      ),

    db
      .select({
        total: sql<number>`coalesce(sum(amount_cents), 0)`,
        count: sql<number>`count(*)`,
      })
      .from(commissionLedger)
      .where(
        args.affiliateId
          ? and(
              eq(commissionLedger.affiliateId, args.affiliateId),
              gte(commissionLedger.createdAt, from),
              lte(commissionLedger.createdAt, to)
            )
          : and(
              gte(commissionLedger.createdAt, from),
              lte(commissionLedger.createdAt, to)
            )
      ),

    db
      .select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(
        args.affiliateId
          ? and(
              eq(leads.affiliateId, args.affiliateId),
              gte(leads.createdAt, from),
              lte(leads.createdAt, to)
            )
          : and(gte(leads.createdAt, from), lte(leads.createdAt, to))
      ),
  ]);

  const clicks = Number(clickData[0]?.count ?? 0);
  const leadsCount = Number(leadData[0]?.count ?? 0);
  const conversions = Number(commData[0]?.count ?? 0);
  const revenue = Number(commData[0]?.total ?? 0);

  return {
    period: { from: from.toISOString(), to: to.toISOString() },
    affiliateId: args.affiliateId ?? "all",
    clicks,
    leads: leadsCount,
    conversions,
    conversionRate: clicks > 0 ? `${((conversions / clicks) * 100).toFixed(1)}%` : "0%",
    totalCommissions: `$${(revenue / 100).toFixed(2)}`,
  };
}

// ── Tool: get_payout_status ───────────────────────────────────────────────────
export async function getPayoutStatus() {
  const [pending, recentBatches] = await Promise.all([
    db
      .select({
        id: payoutRequests.id,
        affiliateId: payoutRequests.affiliateId,
        amountCents: payoutRequests.amountCents,
        requestedAt: payoutRequests.requestedAt,
        email: users.email,
      })
      .from(payoutRequests)
      .leftJoin(affiliateProfiles, eq(payoutRequests.affiliateId, affiliateProfiles.id))
      .leftJoin(users, eq(affiliateProfiles.userId, users.id))
      .where(eq(payoutRequests.status, "pending")),

    db.query.payoutBatches.findMany({
      orderBy: (t, { desc }) => [desc(t.createdAt)],
      limit: 5,
    }),
  ]);

  return {
    pendingRequests: pending.map((p) => ({
      id: p.id,
      affiliate: p.email,
      amount: `$${(p.amountCents / 100).toFixed(2)}`,
      requestedAt: p.requestedAt,
    })),
    pendingTotal: `$${(pending.reduce((s, p) => s + p.amountCents, 0) / 100).toFixed(2)}`,
    recentBatches: recentBatches.map((b) => ({
      id: b.id,
      status: b.status,
      total: `$${(b.totalAmountCents / 100).toFixed(2)}`,
      createdAt: b.createdAt,
    })),
  };
}

// ── Tool: generate_report ─────────────────────────────────────────────────────
export async function generateReport(args: { dateFrom?: string; dateTo?: string }) {
  const from = args.dateFrom ? new Date(args.dateFrom) : new Date(Date.now() - 30 * 86400_000);
  const to = args.dateTo ? new Date(args.dateTo) : new Date();

  const [overall, topAffiliates, leadStats] = await Promise.all([
    getAffiliateStats({ dateFrom: from.toISOString(), dateTo: to.toISOString() }),

    db
      .select({
        affiliateId: commissionLedger.affiliateId,
        email: users.email,
        total: sql<number>`coalesce(sum(commission_ledger.amount_cents), 0)`,
        conversions: sql<number>`count(*)`,
      })
      .from(commissionLedger)
      .leftJoin(affiliateProfiles, eq(commissionLedger.affiliateId, affiliateProfiles.id))
      .leftJoin(users, eq(affiliateProfiles.userId, users.id))
      .where(
        and(
          gte(commissionLedger.createdAt, from),
          lte(commissionLedger.createdAt, to)
        )
      )
      .groupBy(commissionLedger.affiliateId, users.email)
      .orderBy(sql`total desc`)
      .limit(5),

    db
      .select({
        status: leads.status,
        count: sql<number>`count(*)`,
      })
      .from(leads)
      .where(and(gte(leads.createdAt, from), lte(leads.createdAt, to)))
      .groupBy(leads.status),
  ]);

  return {
    period: { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) },
    summary: overall,
    topAffiliates: topAffiliates.map((a) => ({
      affiliate: a.email,
      conversions: Number(a.conversions),
      earned: `$${(Number(a.total) / 100).toFixed(2)}`,
    })),
    leadBreakdown: leadStats.reduce(
      (acc, s) => ({ ...acc, [s.status]: Number(s.count) }),
      {} as Record<string, number>
    ),
  };
}
