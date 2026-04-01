import { db } from "@/lib/db";
import { payoutRequests, affiliateProfiles, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PayoutBatchPanel } from "@/components/admin/PayoutBatchPanel";

export default async function AdminPayouts() {
  const pending = await db
    .select({
      id: payoutRequests.id,
      amountCents: payoutRequests.amountCents,
      status: payoutRequests.status,
      requestedAt: payoutRequests.requestedAt,
      affiliateId: payoutRequests.affiliateId,
      email: users.email,
      name: users.name,
      stripeConnected: affiliateProfiles.stripeOnboardingComplete,
    })
    .from(payoutRequests)
    .leftJoin(affiliateProfiles, eq(payoutRequests.affiliateId, affiliateProfiles.id))
    .leftJoin(users, eq(affiliateProfiles.userId, users.id))
    .where(eq(payoutRequests.status, "pending"))
    .orderBy(payoutRequests.requestedAt);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Payouts</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pending payout requests</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <input type="checkbox" className="rounded" readOnly />
                </TableHead>
                <TableHead>Affiliate</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Stripe</TableHead>
                <TableHead>Requested</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pending.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-gray-400 py-12">
                    No pending payout requests.
                  </TableCell>
                </TableRow>
              )}
              {pending.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <input type="checkbox" value={p.id} className="rounded" />
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-sm">{p.name ?? "—"}</div>
                    <div className="text-xs text-gray-400">{p.email}</div>
                  </TableCell>
                  <TableCell className="font-medium">${(p.amountCents / 100).toFixed(2)}</TableCell>
                  <TableCell>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        p.stripeConnected
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {p.stripeConnected ? "Ready" : "Not connected"}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {new Date(p.requestedAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {pending.length > 0 && (
        <div className="mt-4">
          <PayoutBatchPanel requestIds={pending.map((p) => p.id)} />
        </div>
      )}
    </div>
  );
}
