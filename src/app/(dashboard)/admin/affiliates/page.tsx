import { db } from "@/lib/db";
import {
  affiliateProfiles,
  users,
} from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AffiliateActions } from "@/components/admin/AffiliateActions";

export default async function AdminAffiliates() {
  const rows = await db
    .select({
      id: affiliateProfiles.id,
      code: affiliateProfiles.code,
      status: affiliateProfiles.status,
      createdAt: affiliateProfiles.createdAt,
      stripeConnected: affiliateProfiles.stripeOnboardingComplete,
      email: users.email,
      name: users.name,
      clicks: sql<number>`(
        select count(*) from attributions where affiliate_id = affiliate_profiles.id
      )`.as("clicks"),
      totalEarned: sql<number>`(
        select coalesce(sum(amount_cents), 0) from commission_ledger
        where affiliate_id = affiliate_profiles.id
      )`.as("total_earned"),
    })
    .from(affiliateProfiles)
    .leftJoin(users, eq(affiliateProfiles.userId, users.id))
    .orderBy(affiliateProfiles.createdAt);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Affiliates</h1>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Affiliate</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead>Total earned</TableHead>
                <TableHead>Stripe</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-gray-400 py-12">
                    No affiliates yet.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <div className="font-medium text-sm">{a.name ?? "—"}</div>
                    <div className="text-xs text-gray-400">{a.email}</div>
                  </TableCell>
                  <TableCell>
                    <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{a.code}</code>
                  </TableCell>
                  <TableCell className="text-sm">{Number(a.clicks).toLocaleString()}</TableCell>
                  <TableCell className="text-sm font-medium">
                    ${(Number(a.totalEarned) / 100).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        a.stripeConnected
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {a.stripeConnected ? "Connected" : "Not set up"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full capitalize font-medium ${
                        a.status === "active"
                          ? "bg-green-100 text-green-800"
                          : a.status === "suspended"
                          ? "bg-red-100 text-red-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {a.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    <AffiliateActions affiliateId={a.id} currentStatus={a.status ?? "pending"} />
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
