ALTER TABLE "accounts"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "id" TYPE text USING "id"::text,
  ALTER COLUMN "id" SET DEFAULT gen_random_uuid()::text;

ALTER TABLE "auth_sessions"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "id" TYPE text USING "id"::text,
  ALTER COLUMN "id" SET DEFAULT gen_random_uuid()::text;

ALTER TABLE "verifications"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "id" TYPE text USING "id"::text,
  ALTER COLUMN "id" SET DEFAULT gen_random_uuid()::text;
