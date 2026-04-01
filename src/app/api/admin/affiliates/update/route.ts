import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { affiliateProfiles, commissionRules, commissionRuleHistory, eventLog } from "@/lib/db/schema";
import { eq, and, isNull } from "drizzle-orm";

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { affiliateId, status, commissionRate } = await request.json();
  if (!affiliateId) return NextResponse.json({ error: "Missing affiliateId" }, { status: 400 });

  // Update status
  if (status) {
    await db
      .update(affiliateProfiles)
      .set({ status })
      .where(eq(affiliateProfiles.id, affiliateId));

    const eventName =
      status === "active"
        ? "affiliate_approved"
        : status === "suspended"
        ? "affiliate_suspended"
        : "affiliate_status_changed";

    await db.insert(eventLog).values({
      eventName,
      affiliateId,
      userId: session.user.id,
      metadata: { new_status: status },
    });
  }

  // Update commission rate
  if (commissionRate !== undefined) {
    const existing = await db.query.commissionRules.findFirst({
      where: and(eq(commissionRules.affiliateId, affiliateId), isNull(commissionRules.plan)),
    });

    if (existing) {
      await db.insert(commissionRuleHistory).values({
        ruleId: existing.id,
        oldRate: existing.rate,
        newRate: commissionRate,
        changedBy: session.user.id,
      });
      await db
        .update(commissionRules)
        .set({ rate: commissionRate })
        .where(eq(commissionRules.id, existing.id));
    } else {
      await db.insert(commissionRules).values({
        affiliateId,
        rate: commissionRate,
        type: "percentage",
      });
    }
  }

  return NextResponse.json({ ok: true });
}
