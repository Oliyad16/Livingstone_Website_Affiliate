-- 0002_reconciliation_queue.sql
--
-- Adds the reconciliation_queue table for tracking payout-pipeline
-- inconsistencies that need operator action (B4 fix).

DO $$ BEGIN
  CREATE TYPE "reconciliation_status" AS ENUM ('pending', 'resolved', 'abandoned');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "reconciliation_kind" AS ENUM (
    'transfer_succeeded_db_failed',
    'transfer_reversed_after_db_commit',
    'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "reconciliation_queue" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "kind" "reconciliation_kind" NOT NULL,
  "status" "reconciliation_status" NOT NULL DEFAULT 'pending',

  "affiliate_id"      uuid REFERENCES "affiliate_profiles"("id") ON DELETE SET NULL,
  "payout_request_id" uuid REFERENCES "payout_requests"("id")    ON DELETE SET NULL,
  "batch_id"          uuid REFERENCES "payout_batches"("id")     ON DELETE SET NULL,
  "stripe_transfer_id" text,
  "amount_cents" integer,

  "error_message"     text,
  "metadata"          jsonb,

  "created_at"        timestamp NOT NULL DEFAULT now(),
  "resolved_at"       timestamp,
  "resolved_by"       uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "resolution_notes"  text
);

CREATE INDEX IF NOT EXISTS "reconciliation_status_idx"  ON "reconciliation_queue" ("status");
CREATE INDEX IF NOT EXISTS "reconciliation_kind_idx"    ON "reconciliation_queue" ("kind");
CREATE INDEX IF NOT EXISTS "reconciliation_created_idx" ON "reconciliation_queue" ("created_at");
