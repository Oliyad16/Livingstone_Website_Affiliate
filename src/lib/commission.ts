import { db } from "@/lib/db";
import { commissionRules } from "@/lib/db/schema";
import { eq, and, isNull, or } from "drizzle-orm";

type Plan = "starter" | "growth" | "pro";

/**
 * Resolves the commission amount in cents for a given affiliate + plan combination.
 * Checks for affiliate-specific rule first, then falls back to global default.
 * Rate is stored in basis points (1500 = 15%).
 */
export async function resolveCommission(
  affiliateId: string,
  plan: Plan,
  invoiceAmountCents: number
): Promise<{ amountCents: number; ruleId: string | null }> {
  // Try affiliate + plan specific rule first
  const specificRule = await db.query.commissionRules.findFirst({
    where: and(
      eq(commissionRules.affiliateId, affiliateId),
      eq(commissionRules.plan, plan),
      eq(commissionRules.active, true)
    ),
  });

  // Then affiliate-wide rule (no plan restriction)
  const affiliateRule =
    specificRule ??
    (await db.query.commissionRules.findFirst({
      where: and(
        eq(commissionRules.affiliateId, affiliateId),
        isNull(commissionRules.plan),
        eq(commissionRules.active, true)
      ),
    }));

  // Then global default
  const rule =
    affiliateRule ??
    (await db.query.commissionRules.findFirst({
      where: and(
        isNull(commissionRules.affiliateId),
        or(isNull(commissionRules.plan), eq(commissionRules.plan, plan)),
        eq(commissionRules.active, true)
      ),
    }));

  if (!rule) {
    // Fallback: 15% of invoice amount
    return {
      amountCents: Math.floor(invoiceAmountCents * 0.15),
      ruleId: null,
    };
  }

  const amountCents =
    rule.type === "percentage"
      ? Math.floor((invoiceAmountCents * rule.rate) / 10000) // basis points
      : rule.rate; // flat amount in cents

  return { amountCents, ruleId: rule.id };
}
