import { db } from "@/lib/db";
import { affiliateProfiles, leads, commissionLedger, payoutRequests, attributions } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileText, DollarSign, MousePointer } from "lucide-react";

export default async function AdminOverview() {
  const [
    activeAffiliates,
    pendingAffiliates,
    totalLeads,
    pendingLeads,
    totalClicks,
    pendingCommissions,
    pendingPayouts,
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(affiliateProfiles)
      .where(eq(affiliateProfiles.status, "active"))
      .then((r) => Number(r[0]?.count ?? 0)),

    db
      .select({ count: sql<number>`count(*)` })
      .from(affiliateProfiles)
      .where(eq(affiliateProfiles.status, "pending"))
      .then((r) => Number(r[0]?.count ?? 0)),

    db
      .select({ count: sql<number>`count(*)` })
      .from(leads)
      .then((r) => Number(r[0]?.count ?? 0)),

    db
      .select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, "submitted"))
      .then((r) => Number(r[0]?.count ?? 0)),

    db
      .select({ count: sql<number>`count(*)` })
      .from(attributions)
      .then((r) => Number(r[0]?.count ?? 0)),

    db
      .select({ total: sql<number>`coalesce(sum(amount_cents), 0)` })
      .from(commissionLedger)
      .where(eq(commissionLedger.status, "pending"))
      .then((r) => Number(r[0]?.total ?? 0)),

    db
      .select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(amount_cents), 0)` })
      .from(payoutRequests)
      .where(eq(payoutRequests.status, "pending"))
      .then((r) => ({ count: Number(r[0]?.count ?? 0), total: Number(r[0]?.total ?? 0) })),
  ]);

  const stats = [
    {
      label: "Active affiliates",
      value: activeAffiliates,
      sub: pendingAffiliates > 0 ? `${pendingAffiliates} pending approval` : undefined,
      icon: Users,
      color: "text-violet-600",
    },
    {
      label: "Total clicks",
      value: totalClicks.toLocaleString(),
      icon: MousePointer,
      color: "text-blue-600",
    },
    {
      label: "Leads",
      value: totalLeads,
      sub: pendingLeads > 0 ? `${pendingLeads} need attention` : undefined,
      icon: FileText,
      color: "text-green-600",
    },
    {
      label: "Pending commissions",
      value: `$${(pendingCommissions / 100).toFixed(2)}`,
      sub:
        pendingPayouts.count > 0
          ? `${pendingPayouts.count} payout requests ($${(pendingPayouts.total / 100).toFixed(2)})`
          : undefined,
      icon: DollarSign,
      color: "text-yellow-600",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Overview</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, sub, icon: Icon, color }) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Icon size={14} className={color} />
                {label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{value}</p>
              {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
