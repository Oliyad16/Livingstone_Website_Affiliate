import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { affiliateProfiles, commissionLedger, subscriptionInvoices, subscriptions } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  batched: "bg-blue-100 text-blue-800",
  paid: "bg-gray-100 text-gray-800",
  disputed: "bg-red-100 text-red-800",
};

export default async function AffiliateEarnings() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const affiliate = await db.query.affiliateProfiles.findFirst({
    where: eq(affiliateProfiles.userId, session.user.id),
  });
  if (!affiliate) redirect("/affiliate");

  const ledgerRows = await db
    .select({
      id: commissionLedger.id,
      amountCents: commissionLedger.amountCents,
      type: commissionLedger.type,
      status: commissionLedger.status,
      createdAt: commissionLedger.createdAt,
      plan: subscriptions.plan,
      invoiceAmount: subscriptionInvoices.amountCents,
    })
    .from(commissionLedger)
    .leftJoin(subscriptionInvoices, eq(commissionLedger.subscriptionInvoiceId, subscriptionInvoices.id))
    .leftJoin(subscriptions, eq(subscriptionInvoices.subscriptionId, subscriptions.id))
    .where(eq(commissionLedger.affiliateId, affiliate.id))
    .orderBy(desc(commissionLedger.createdAt))
    .limit(100);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Earnings</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Commission history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledgerRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-gray-400 py-12">
                    No commissions yet. Start sharing your link!
                  </TableCell>
                </TableRow>
              )}
              {ledgerRows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-sm">
                    {new Date(row.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="capitalize text-sm">{row.plan ?? "—"}</TableCell>
                  <TableCell className="text-sm capitalize">
                    {row.type.replace("_", " ")}
                  </TableCell>
                  <TableCell className="font-medium">
                    ${(row.amountCents / 100).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[row.status] ?? ""}`}
                    >
                      {row.status}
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
