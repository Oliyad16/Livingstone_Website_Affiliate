import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uuid,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum("user_role", ["admin", "affiliate", "client"]);
export const affiliateStatusEnum = pgEnum("affiliate_status", ["pending", "active", "suspended"]);
export const leadStatusEnum = pgEnum("lead_status", [
  "submitted",
  "contacted",
  "approved",
  "rejected",
  "converted",
]);
export const planEnum = pgEnum("plan", ["starter", "growth", "pro"]);
export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "active",
  "canceled",
  "past_due",
  "trialing",
]);
export const commissionTypeEnum = pgEnum("commission_type", ["first_sale", "recurring"]);
export const commissionStatusEnum = pgEnum("commission_status", [
  "pending",
  "approved",
  "batched",
  "paid",
  "disputed",
]);
export const commissionRuleTypeEnum = pgEnum("commission_rule_type", ["percentage", "flat"]);
export const payoutRequestStatusEnum = pgEnum("payout_request_status", [
  "pending",
  "approved",
  "rejected",
  "paid",
]);
export const payoutBatchStatusEnum = pgEnum("payout_batch_status", [
  "processing",
  "completed",
  "failed",
]);
export const payoutBatchItemStatusEnum = pgEnum("payout_batch_item_status", [
  "pending",
  "completed",
  "failed",
]);
export const reconciliationStatusEnum = pgEnum("reconciliation_status", [
  "pending", // needs operator attention
  "resolved", // operator confirmed the inconsistency was reconciled
  "abandoned", // operator confirmed no action needed (e.g. duplicate alert)
]);
export const reconciliationKindEnum = pgEnum("reconciliation_kind", [
  // Stripe transfer succeeded but DB writes failed — money sent, ledger
  // does not reflect it yet. Operator must verify and re-mark commissions
  // paid + payout request paid by hand (or via re-run).
  "transfer_succeeded_db_failed",
  // DB transaction reported success but Stripe webhook later said the
  // transfer reversed/failed. Operator must roll back the ledger state.
  "transfer_reversed_after_db_commit",
  // Catch-all for anything else worth flagging.
  "other",
]);

// ─── Identity & Sessions ──────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  role: userRoleEnum("role").notNull().default("client"),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// BetterAuth tables
export const accounts = pgTable("accounts", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()::text`),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const authSessions = pgTable("auth_sessions", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()::text`),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()::text`),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const visitorSessions = pgTable(
  "visitor_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    affiliateId: uuid("affiliate_id"),
    referralCode: text("referral_code"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    deviceType: text("device_type"),
    landingPageVariant: text("landing_page_variant"),
    experimentVariant: text("experiment_variant"),
    firstSeenAt: timestamp("first_seen_at").notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
  },
  (t) => [index("visitor_sessions_affiliate_idx").on(t.affiliateId)]
);

// ─── Affiliate Layer ──────────────────────────────────────────────────────────

export const affiliateProfiles = pgTable(
  "affiliate_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    status: affiliateStatusEnum("status").notNull().default("pending"),
    stripeAccountId: text("stripe_account_id"),
    stripeOnboardingComplete: boolean("stripe_onboarding_complete").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("affiliate_code_idx").on(t.code)]
);

export const attributions = pgTable(
  "attributions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    affiliateId: uuid("affiliate_id")
      .notNull()
      .references(() => affiliateProfiles.id),
    sessionId: uuid("session_id").references(() => visitorSessions.id, { onDelete: "set null" }),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    referrer: text("referrer"),
    pageUrl: text("page_url"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("attributions_affiliate_idx").on(t.affiliateId),
    index("attributions_created_idx").on(t.createdAt),
  ]
);

export const commissionRules = pgTable("commission_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  affiliateId: uuid("affiliate_id").references(() => affiliateProfiles.id, {
    onDelete: "cascade",
  }),
  rate: integer("rate").notNull(), // basis points (e.g., 2000 = 20%)
  type: commissionRuleTypeEnum("type").notNull().default("percentage"),
  plan: planEnum("plan"), // null = applies to all plans
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const commissionRuleHistory = pgTable("commission_rule_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  ruleId: uuid("rule_id")
    .notNull()
    .references(() => commissionRules.id),
  oldRate: integer("old_rate").notNull(),
  newRate: integer("new_rate").notNull(),
  changedBy: uuid("changed_by").references(() => users.id, { onDelete: "set null" }),
  changedAt: timestamp("changed_at").notNull().defaultNow(),
});

// ─── Client & Billing Layer ───────────────────────────────────────────────────

export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  attributedToAffiliateId: uuid("attributed_to_affiliate_id").references(
    () => affiliateProfiles.id,
    { onDelete: "set null" }
  ),
  sessionId: uuid("session_id").references(() => visitorSessions.id, { onDelete: "set null" }),
  stripeCustomerId: text("stripe_customer_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "set null" }),
    affiliateId: uuid("affiliate_id").references(() => affiliateProfiles.id, {
      onDelete: "set null",
    }),
    sessionId: uuid("session_id").references(() => visitorSessions.id, { onDelete: "set null" }),
    status: leadStatusEnum("status").notNull().default("submitted"),
    currentStep: integer("current_step").notNull().default(1),
    lastCompletedStep: integer("last_completed_step").notNull().default(0),
    abandonedAt: timestamp("abandoned_at"),
    submittedAt: timestamp("submitted_at"),
    businessName: text("business_name"),
    websiteGoal: text("website_goal"),
    planInterest: planEnum("plan_interest"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("leads_affiliate_idx").on(t.affiliateId), index("leads_status_idx").on(t.status)]
);

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => clients.id),
  stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  plan: planEnum("plan").notNull(),
  status: subscriptionStatusEnum("status").notNull().default("active"),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  canceledAt: timestamp("canceled_at"),
});

export const subscriptionInvoices = pgTable(
  "subscription_invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subscriptionId: uuid("subscription_id")
      .notNull()
      .references(() => subscriptions.id),
    stripeInvoiceId: text("stripe_invoice_id").notNull().unique(),
    amountCents: integer("amount_cents").notNull(),
    status: text("status").notNull(), // draft | open | paid | uncollectible | void
    periodStart: timestamp("period_start"),
    periodEnd: timestamp("period_end"),
    paidAt: timestamp("paid_at"),
  },
  (t) => [index("invoices_subscription_idx").on(t.subscriptionId)]
);

// ─── Commission Ledger ────────────────────────────────────────────────────────

export const commissionLedger = pgTable(
  "commission_ledger",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    affiliateId: uuid("affiliate_id")
      .notNull()
      .references(() => affiliateProfiles.id),
    subscriptionInvoiceId: uuid("subscription_invoice_id")
      .notNull()
      .references(() => subscriptionInvoices.id),
    ruleId: uuid("rule_id").references(() => commissionRules.id, { onDelete: "set null" }),
    amountCents: integer("amount_cents").notNull(),
    type: commissionTypeEnum("type").notNull(),
    status: commissionStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    // No updatedAt — this is append-only; status changes are tracked in event_log
  },
  (t) => [
    index("ledger_affiliate_idx").on(t.affiliateId),
    index("ledger_status_idx").on(t.status),
    index("ledger_created_idx").on(t.createdAt),
  ]
);

export const payoutRequests = pgTable(
  "payout_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    affiliateId: uuid("affiliate_id")
      .notNull()
      .references(() => affiliateProfiles.id),
    amountCents: integer("amount_cents").notNull(),
    status: payoutRequestStatusEnum("status").notNull().default("pending"),
    requestedAt: timestamp("requested_at").notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [index("payout_req_affiliate_idx").on(t.affiliateId)]
);

export const payoutBatches = pgTable("payout_batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  initiatedBy: uuid("initiated_by").references(() => users.id, { onDelete: "set null" }),
  status: payoutBatchStatusEnum("status").notNull().default("processing"),
  totalAmountCents: integer("total_amount_cents").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const payoutBatchItems = pgTable(
  "payout_batch_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => payoutBatches.id),
    affiliateId: uuid("affiliate_id")
      .notNull()
      .references(() => affiliateProfiles.id),
    commissionIds: uuid("commission_ids").array().notNull(),
    amountCents: integer("amount_cents").notNull(),
    stripeTransferId: text("stripe_transfer_id"),
    status: payoutBatchItemStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("batch_items_batch_idx").on(t.batchId)]
);

// ─── Reconciliation Queue ─────────────────────────────────────────────────────
//
// Append-only record of payout-pipeline inconsistencies that need
// operator action. The most important case is "Stripe accepted the
// transfer but our DB writes failed" — we MUST NOT silently retry
// the transfer (double-pay) or silently mark the payout as paid
// without verifying. Operators read this table, reconcile by hand
// or via tooling, and mark rows resolved.

export const reconciliationQueue = pgTable(
  "reconciliation_queue",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: reconciliationKindEnum("kind").notNull(),
    status: reconciliationStatusEnum("status").notNull().default("pending"),

    // Who/what is affected — all nullable because some kinds don't
    // have all of these.
    affiliateId: uuid("affiliate_id").references(() => affiliateProfiles.id, {
      onDelete: "set null",
    }),
    payoutRequestId: uuid("payout_request_id").references(() => payoutRequests.id, {
      onDelete: "set null",
    }),
    batchId: uuid("batch_id").references(() => payoutBatches.id, { onDelete: "set null" }),
    stripeTransferId: text("stripe_transfer_id"),
    amountCents: integer("amount_cents"),

    // Diagnostics
    errorMessage: text("error_message"),
    metadata: jsonb("metadata"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at"),
    resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
    resolutionNotes: text("resolution_notes"),
  },
  (t) => [
    index("reconciliation_status_idx").on(t.status),
    index("reconciliation_kind_idx").on(t.kind),
    index("reconciliation_created_idx").on(t.createdAt),
  ]
);

// ─── Event Log ────────────────────────────────────────────────────────────────

export const eventLog = pgTable(
  "event_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventName: text("event_name").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    affiliateId: uuid("affiliate_id").references(() => affiliateProfiles.id, {
      onDelete: "set null",
    }),
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "set null" }),
    sessionId: uuid("session_id").references(() => visitorSessions.id, { onDelete: "set null" }),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    page: text("page"),
    step: integer("step"),
    deviceType: text("device_type"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    experimentVariant: text("experiment_variant"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("event_log_event_name_idx").on(t.eventName),
    index("event_log_affiliate_idx").on(t.affiliateId),
    index("event_log_created_idx").on(t.createdAt),
    index("event_log_session_idx").on(t.sessionId),
  ]
);
