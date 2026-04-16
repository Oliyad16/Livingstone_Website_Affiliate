import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { affiliateProfiles, commissionRules, commissionRuleHistory, eventLog } from "@/lib/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { parseJson, AdminUpdateAffiliateSchema } from "@/lib/validation";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const session = await getAuthSession(request.headers);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const limited = await enforceRateLimit("authMutating", `u:${session.user.id}`);
  if (limited) return limited;

  const parsed = await parseJson(request, AdminUpdateAffiliateSchema);
  if (!parsed.ok) return parsed.response;
  const { affiliateId, status, commissionRate } = parsed.data;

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
