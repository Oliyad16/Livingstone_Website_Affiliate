/**
 * Global Vitest setup. Runs once before any test files load.
 *
 * Keep side effects minimal — most setup belongs in per-file
 * `beforeEach` so tests stay isolated and discoverable.
 */

// Default to a deterministic NODE_ENV for tests. Use bracket assignment
// so we don't trip over @types/node marking NODE_ENV as readonly.
(process.env as Record<string, string>).NODE_ENV ??= "test";

// Minimal env vars used by modules at import time. Tests that need
// real values should set their own (per-test) before importing.
process.env.NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
process.env.BETTER_AUTH_URL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY ?? "sk_test_dummy";
process.env.STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_dummy";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://test:test@localhost:5432/test";

// Make sure Sentry stays a no-op in tests even if a developer has a
// DSN set in their shell. captureError() is allowed to fall through to
// console.error; we just don't want network beacons during CI.
delete process.env.SENTRY_DSN;
delete process.env.NEXT_PUBLIC_SENTRY_DSN;
