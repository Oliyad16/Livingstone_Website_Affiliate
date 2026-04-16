/**
 * Sanity tests for the validation schemas. We don't try to test Zod
 * itself — just the contract of each schema (what it accepts/rejects)
 * so that future edits don't accidentally widen the API surface.
 */

import { describe, it, expect } from "vitest";
import {
  PayoutRequestSchema,
  AdminUpdateAffiliateSchema,
  AdminPayoutBatchSchema,
  LeadActionSchema,
  McpWriteEnvelopeSchema,
} from "@/lib/validation/schemas";

const VALID_UUID = "00000000-0000-4000-8000-000000000000";
const SECOND_UUID = "11111111-1111-4111-8111-111111111111";

describe("PayoutRequestSchema", () => {
  it("accepts a positive integer amount in cents", () => {
    expect(PayoutRequestSchema.parse({ amountCents: 5000 }).amountCents).toBe(5000);
  });

  it("rejects zero, negative, or fractional amounts", () => {
    expect(PayoutRequestSchema.safeParse({ amountCents: 0 }).success).toBe(false);
    expect(PayoutRequestSchema.safeParse({ amountCents: -100 }).success).toBe(false);
    expect(PayoutRequestSchema.safeParse({ amountCents: 12.5 }).success).toBe(false);
  });

  it("rejects non-numeric or missing values", () => {
    expect(PayoutRequestSchema.safeParse({ amountCents: "5000" }).success).toBe(false);
    expect(PayoutRequestSchema.safeParse({}).success).toBe(false);
  });

  it("caps at $1,000,000 to prevent fat-finger drains", () => {
    expect(PayoutRequestSchema.safeParse({ amountCents: 100_000_001 }).success).toBe(false);
  });
});

describe("AdminUpdateAffiliateSchema", () => {
  it("accepts status-only updates", () => {
    expect(
      AdminUpdateAffiliateSchema.parse({ affiliateId: VALID_UUID, status: "active" }).status
    ).toBe("active");
  });

  it("accepts commissionRate-only updates", () => {
    expect(
      AdminUpdateAffiliateSchema.parse({ affiliateId: VALID_UUID, commissionRate: 1500 })
        .commissionRate
    ).toBe(1500);
  });

  it("rejects when neither status nor commissionRate is provided", () => {
    expect(AdminUpdateAffiliateSchema.safeParse({ affiliateId: VALID_UUID }).success).toBe(false);
  });

  it("rejects unknown status values", () => {
    expect(
      AdminUpdateAffiliateSchema.safeParse({ affiliateId: VALID_UUID, status: "deleted" }).success
    ).toBe(false);
  });

  it("rejects commission rate outside 0..10000 bps", () => {
    expect(
      AdminUpdateAffiliateSchema.safeParse({ affiliateId: VALID_UUID, commissionRate: -1 }).success
    ).toBe(false);
    expect(
      AdminUpdateAffiliateSchema.safeParse({
        affiliateId: VALID_UUID,
        commissionRate: 10001,
      }).success
    ).toBe(false);
  });

  it("rejects malformed affiliate IDs", () => {
    expect(
      AdminUpdateAffiliateSchema.safeParse({ affiliateId: "not-a-uuid", status: "active" }).success
    ).toBe(false);
  });
});

describe("AdminPayoutBatchSchema", () => {
  it("accepts an array of UUIDs", () => {
    expect(
      AdminPayoutBatchSchema.parse({ requestIds: [VALID_UUID, SECOND_UUID] }).requestIds
    ).toHaveLength(2);
  });

  it("rejects an empty array", () => {
    expect(AdminPayoutBatchSchema.safeParse({ requestIds: [] }).success).toBe(false);
  });

  it("rejects non-UUID strings", () => {
    expect(
      AdminPayoutBatchSchema.safeParse({ requestIds: ["abc"] }).success
    ).toBe(false);
  });

  it("caps batch size at 500", () => {
    const ids = Array.from({ length: 501 }, () => VALID_UUID);
    expect(AdminPayoutBatchSchema.safeParse({ requestIds: ids }).success).toBe(false);
  });
});

describe("LeadActionSchema", () => {
  it("accepts a start action with optional data", () => {
    expect(LeadActionSchema.parse({ action: "start" }).action).toBe("start");
    expect(
      LeadActionSchema.parse({ action: "start", data: { businessName: "Acme" } }).action
    ).toBe("start");
  });

  it("requires leadId for step/submit/abandon", () => {
    expect(LeadActionSchema.safeParse({ action: "step", step: 2 }).success).toBe(false);
    expect(LeadActionSchema.safeParse({ action: "submit" }).success).toBe(false);
    expect(LeadActionSchema.safeParse({ action: "abandon" }).success).toBe(false);
  });

  it("rejects unknown actions", () => {
    expect(LeadActionSchema.safeParse({ action: "delete", leadId: VALID_UUID }).success).toBe(
      false
    );
  });

  it("validates planInterest enum", () => {
    expect(
      LeadActionSchema.safeParse({
        action: "step",
        leadId: VALID_UUID,
        step: 1,
        data: { planInterest: "enterprise" },
      }).success
    ).toBe(false);
    expect(
      LeadActionSchema.safeParse({
        action: "step",
        leadId: VALID_UUID,
        step: 1,
        data: { planInterest: "growth" },
      }).success
    ).toBe(true);
  });
});

describe("McpWriteEnvelopeSchema", () => {
  it("accepts each tool with valid args", () => {
    expect(
      McpWriteEnvelopeSchema.parse({
        tool: "update_affiliate",
        args: { affiliateId: VALID_UUID, status: "active" },
      }).tool
    ).toBe("update_affiliate");

    expect(
      McpWriteEnvelopeSchema.parse({
        tool: "approve_payout",
        args: { requestId: VALID_UUID },
      }).tool
    ).toBe("approve_payout");

    expect(
      McpWriteEnvelopeSchema.parse({
        tool: "trigger_payout_batch",
        args: { requestIds: [VALID_UUID] },
      }).tool
    ).toBe("trigger_payout_batch");
  });

  it("rejects an unknown tool", () => {
    expect(
      McpWriteEnvelopeSchema.safeParse({
        tool: "delete_everything",
        args: {},
      }).success
    ).toBe(false);
  });

  it("rejects missing args", () => {
    expect(
      McpWriteEnvelopeSchema.safeParse({ tool: "approve_payout" }).success
    ).toBe(false);
  });

  it("update_affiliate requires at least one mutable field", () => {
    expect(
      McpWriteEnvelopeSchema.safeParse({
        tool: "update_affiliate",
        args: { affiliateId: VALID_UUID },
      }).success
    ).toBe(false);
  });
});
