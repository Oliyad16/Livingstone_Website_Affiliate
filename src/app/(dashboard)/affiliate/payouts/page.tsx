import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  affiliateProfiles,
  commissionLedger,
  payoutRequests,
} from "@/lib/db/schema";
import { eq, sql, and } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RequestPayoutButton, ConnectStripeButton } from "@/components/affiliate/PayoutActions";

export default async function AffiliatePayouts({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const affiliate = await db.query.affiliateProfiles.findFirst({
    where: eq(affiliateProfiles.userId, session.user.id),
  });
  if (!affiliate) redirect("/affiliate");

  const approvedBalance = await db
    .select({ total: sql<number>`coalesce(sum(amount_cents), 0)` })
    .from(commissionLedger)
    .where(
      and(eq(commissionLedger.affiliateId, affiliate.id), eq(commissionLedger.status, "approved"))
    )
    .then((r) => Number(r[0]?.total ?? 0));

  const recentPayouts = await db.query.payoutRequests.findMany({
    where: eq(payoutRequests.affiliateId, affiliate.id),
    orderBy: (t, { desc }) => [desc(t.requestedAt)],
    limit: 20,
  });

  const MIN_PAYOUT_CENTS = 5000; // $50 minimum
  const canRequest = approvedBalance >= MIN_PAYOUT_CENTS && affiliate.stripeOnboardingComplete;

  const onboardStatus = params.onboard;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Payouts</h1>

      {onboardStatus === "success" && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-800 text-sm">
          Stripe account connected successfully. You can now receive payouts.
        </div>
      )}
      {onboardStatus === "incomplete" && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-yellow-800 text-sm">
          Stripe onboarding is incomplete. Please finish setting up your account to receive payouts.
        </div>
      )}

      {/* Stripe Connect status */}
      {!affiliate.stripeOnboardingComplete && (
        <Card className="border-violet-200 bg-violet-50">
          <CardContent className="pt-6">
            <h3 className="font-semibold mb-1">Connect your Stripe account</h3>
            <p className="text-sm text-gray-600 mb-4">
              To receive payouts, you need to connect a Stripe account. This takes about 5 minutes.
            </p>
            <ConnectStripeButton />
          </CardContent>
        </Card>
      )}

      {/* Balance card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Available for payout</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold mb-4">${(approvedBalance / 100).toFixed(2)}</p>
          {approvedBalance < MIN_PAYOUT_CENTS && (
            <p className="text-sm text-gray-500 mb-4">
              Minimum payout is $50.00. You need $
              {((MIN_PAYOUT_CENTS - approvedBalance) / 100).toFixed(2)} more.
            </p>
          )}
          <RequestPayoutButton
            affiliateId={affiliate.id}
            amountCents={approvedBalance}
            disabled={!canRequest}
          />
        </CardContent>
      </Card>

      {/* Payout history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payout history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentPayouts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-gray-400 py-8">
                    No payouts yet.
                  </TableCell>
                </TableRow>
              )}
              {recentPayouts.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="text-sm">
                    {new Date(p.requestedAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="font-medium">${(p.amountCents / 100).toFixed(2)}</TableCell>
                  <TableCell>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                        p.status === "approved"
                          ? "bg-green-100 text-green-800"
                          : p.status === "rejected"
                          ? "bg-red-100 text-red-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {p.status}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
