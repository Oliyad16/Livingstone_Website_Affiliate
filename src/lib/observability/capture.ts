/**
 * Thin wrapper around Sentry capture so call sites don't need to import
 * the SDK directly (and so we get a single seam to swap or augment with
 * pino structured logging in Week 1.9).
 *
 * Usage:
 *
 *   import { captureError } from "@/lib/observability/capture";
 *   try {
 *     await something();
 *   } catch (err) {
 *     captureError(err, { scope: "payout-batch", payoutRequestId: req.id });
 *     throw err;
 *   }
 *
 * No-ops when SENTRY_DSN is unset (which means `register()` in
 * instrumentation.ts skipped init). The wrapper still falls through to
 * console.error so the error is visible in dev/CI logs regardless.
 */

import * as Sentry from "@sentry/nextjs";
import { logger } from "@/lib/observability/logger";

export type CaptureContext = Record<string, unknown>;

/**
 * Capture a thrown error with optional structured context.
 *
 * @param err     The thrown value. Strings and objects are accepted —
 *                Sentry coerces non-Error values to a synthetic Error.
 * @param context Free-form key/value pairs attached as Sentry "extra".
 *                Don't put PII here; use redacted IDs only.
 */
export function captureError(err: unknown, context?: CaptureContext): void {
  // Always log structured locally so dev / CI doesn't lose the trace
  // when Sentry is disabled. pino's redact handles known-sensitive
  // field names defensively.
  logger.error({ err, ...(context ?? {}) }, "captureError");

  if (!process.env.SENTRY_DSN) return;

  Sentry.withScope((scope) => {
    if (context) {
      for (const [k, v] of Object.entries(context)) {
        scope.setExtra(k, v);
      }
    }
    Sentry.captureException(err);
  });
}

/**
 * Record a non-error event (e.g. "reconciliation row enqueued"). Use
 * sparingly — every message costs Sentry quota. For warnings, prefer
 * pino once it's wired in Week 1.9.
 */
export function captureMessage(
  message: string,
  level: "info" | "warning" | "error" = "info",
  context?: CaptureContext
): void {
  if (!process.env.SENTRY_DSN) return;
  Sentry.withScope((scope) => {
    scope.setLevel(level);
    if (context) {
      for (const [k, v] of Object.entries(context)) {
        scope.setExtra(k, v);
      }
    }
    Sentry.captureMessage(message);
  });
}
