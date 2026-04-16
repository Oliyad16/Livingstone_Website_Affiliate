import { z } from "zod";

/**
 * All API input schemas live here. Co-locating them makes it easy to:
 *   - re-use the same schema across the API route, the MCP tool, and
 *     the eventual frontend form
 *   - audit the validation surface in one place
 *   - keep enums in sync with the Drizzle schema
 *
 * If you change an enum here, also update src/lib/db/schema.ts and
 * (if exposed externally) the docs returned by /api/mcp/*.
 */

// ─── Shared primitives ────────────────────────────────────────────────────────

export const Uuid = z.string().uuid();

/**
 * Plain text the user typed — strip leading/trailing whitespace and
 * cap at a sane length so we don't accept multi-MB payloads.
 */
const ShortText = z.string().trim().min(1).max(200);
const LongText = z.string().trim().min(1).max(2000);

const PlanEnum = z.enum(["starter", "growth", "pro"]);
const AffiliateStatusEnum = z.enum(["pending", "active", "suspended"]);

/**
 * Commission rate stored in basis points. 10000 = 100%; the upper bound
 * here protects against accidentally setting a 50× payout. If a real
 * use case ever needs > 100% (referral bonuses?) raise it deliberately.
 */
const CommissionRateBps = z
  .number()
  .int()
  .min(0)
  .max(10000);

/** Money in cents. Positive integer, capped to keep accidental fat-fingers from draining payouts. */
const AmountCents = z
  .number()
  .int()
  .positive()
  .max(100_000_000); // $1,000,000

// ─── Affiliate-facing endpoints ───────────────────────────────────────────────

/** POST /api/payouts/request */
export const PayoutRequestSchema = z.object({
  amountCents: AmountCents,
});
export type PayoutRequestInput = z.infer<typeof PayoutRequestSchema>;

// ─── Admin endpoints ──────────────────────────────────────────────────────────

/** POST /api/admin/affiliates/update */
export const AdminUpdateAffiliateSchema = z
  .object({
    affiliateId: Uuid,
    status: AffiliateStatusEnum.optional(),
    commissionRate: CommissionRateBps.optional(),
  })
  .refine(
    (data) => data.status !== undefined || data.commissionRate !== undefined,
    { message: "At least one of status or commissionRate must be provided" }
  );
export type AdminUpdateAffiliateInput = z.infer<typeof AdminUpdateAffiliateSchema>;

/** POST /api/admin/payouts/batch */
export const AdminPayoutBatchSchema = z.object({
  requestIds: z
    .array(Uuid)
    .min(1, "At least one request ID required")
    .max(500, "Cannot batch more than 500 payouts at once"),
});
export type AdminPayoutBatchInput = z.infer<typeof AdminPayoutBatchSchema>;

// ─── Lead capture (public) ────────────────────────────────────────────────────

const LeadDataSchema = z
  .object({
    businessName: ShortText.optional(),
    websiteGoal: LongText.optional(),
    contactEmail: z.string().trim().email().max(254).optional(),
    contactPhone: z.string().trim().min(1).max(40).optional(),
    planInterest: PlanEnum.optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .catchall(z.unknown());

/** POST /api/leads — discriminated by `action` */
export const LeadActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    data: LeadDataSchema.optional(),
  }),
  z.object({
    action: z.literal("step"),
    leadId: Uuid,
    step: z.number().int().min(1).max(20).optional(),
    data: LeadDataSchema.optional(),
  }),
  z.object({
    action: z.literal("submit"),
    leadId: Uuid,
    data: LeadDataSchema.optional(),
  }),
  z.object({
    action: z.literal("abandon"),
    leadId: Uuid,
    step: z.number().int().min(1).max(20).optional(),
  }),
]);
export type LeadActionInput = z.infer<typeof LeadActionSchema>;

// ─── MCP write tools ──────────────────────────────────────────────────────────
//
// The /api/mcp/write route dispatches by `tool`; each branch needs its
// own schema. We export them as a discriminated union so the route can
// validate the whole envelope in one shot.

const McpUpdateAffiliateArgs = z
  .object({
    affiliateId: Uuid,
    status: AffiliateStatusEnum.optional(),
    commissionRateBps: CommissionRateBps.optional(),
  })
  .refine(
    (data) => data.status !== undefined || data.commissionRateBps !== undefined,
    { message: "At least one of status or commissionRateBps must be provided" }
  );

const McpApprovePayoutArgs = z.object({
  requestId: Uuid,
});

const McpTriggerPayoutBatchArgs = z.object({
  requestIds: z.array(Uuid).min(1).max(500),
});

export const McpWriteEnvelopeSchema = z.discriminatedUnion("tool", [
  z.object({ tool: z.literal("update_affiliate"), args: McpUpdateAffiliateArgs }),
  z.object({ tool: z.literal("approve_payout"), args: McpApprovePayoutArgs }),
  z.object({ tool: z.literal("trigger_payout_batch"), args: McpTriggerPayoutBatchArgs }),
]);
export type McpWriteEnvelope = z.infer<typeof McpWriteEnvelopeSchema>;
