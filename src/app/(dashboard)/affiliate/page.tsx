import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { affiliateProfiles, attributions, commissionLedger } from "@/lib/db/schema";
import { eq, and, inArray, sql } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MousePointer, DollarSign, Clock } from "lucide-react";

export default async function AffiliateDashboard() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const affiliate = await db.query.affiliateProfiles.findFirst({
    where: eq(affiliateProfiles.userId, session.user.id),
  });

  if (!affiliate) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold mb-2">Affiliate account not set up</h2>
        <p className="text-gray-500">Please contact support to activate your affiliate account.</p>
      </div>
    );
  }

  if (affiliate.status === "pending") {
    return (
      <div className="text-center py-20">
        <Badge variant="secondary" className="mb-4">Pending approval</Badge>
        <h2 className="text-2xl font-bold mb-2">Your account is under review</h2>
        <p className="text-gray-500">We&apos;ll notify you once approved — usually within 24 hours.</p>
      </div>
    );
  }

  // Stats
  const [clickCount, approvedBalance, pendingBalance] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(attributions)
      .where(eq(attributions.affiliateId, affiliate.id))
      .then((r) => Number(r[0]?.count ?? 0)),

    db
      .select({ total: sql<number>`coalesce(sum(amount_cents), 0)` })
      .from(commissionLedger)
      .where(
        and(
          eq(commissionLedger.affiliateId, affiliate.id),
          inArray(commissionLedger.status, ["approved"])
        )
      )
      .then((r) => Number(r[0]?.total ?? 0)),

    db
      .select({ total: sql<number>`coalesce(sum(amount_cents), 0)` })
      .from(commissionLedger)
      .where(
        and(
          eq(commissionLedger.affiliateId, affiliate.id),
          eq(commissionLedger.status, "pending")
        )
      )
      .then((r) => Number(r[0]?.total ?? 0)),
  ]);

  const stats = [
    {
      label: "Total clicks",
      value: clickCount.toLocaleString(),
      icon: MousePointer,
      color: "text-blue-600",
    },
    {
      label: "Available balance",
      value: `$${(approvedBalance / 100).toFixed(2)}`,
      icon: DollarSign,
      color: "text-green-600",
    },
    {
      label: "Pending review",
      value: `$${(pendingBalance / 100).toFixed(2)}`,
      icon: Clock,
      color: "text-yellow-600",
    },
  ];

  const referralUrl = `${process.env.NEXT_PUBLIC_APP_URL}/ref/${affiliate.code}`;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="text-gray-500 mt-1">Here&apos;s how your referrals are performing.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Icon size={14} className={color} />
                {label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Referral link */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your referral link</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <code className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm font-mono truncate">
              {referralUrl}
            </code>
            <CopyButton text={referralUrl} />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Share this link. When someone visits and subscribes within 30 days, you earn a
            commission on every payment.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  "use client";
  return (
    <button
      onClick={() => navigator.clipboard.writeText(text)}
      className="px-4 py-2 bg-violet-600 text-white text-sm rounded-lg hover:bg-violet-700 transition-colors whitespace-nowrap"
    >
      Copy link
    </button>
  );
}
