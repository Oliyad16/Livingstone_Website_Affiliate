/**
 * Next.js instrumentation hook — runs once per server process before
 * any user code. We use it to bootstrap Sentry on the Node and Edge
 * runtimes.
 *
 * Why a single entry point instead of two sentry.{server,edge}.config.ts
 * files: Sentry 10's Next.js SDK still supports both patterns, but a
 * single `register()` keeps the surface area small and is the path the
 * official template now recommends.
 *
 * Behavior:
 *   - If SENTRY_DSN is unset, the SDK is not initialized at all. Local
 *     development and CI runs without a DSN are silently no-op'd; we do
 *     NOT emit a warning here because every dev would see it on every
 *     `next dev` boot.
 *   - In production, missing DSN is a deployment misconfiguration and
 *     should be caught by health checks, not by this file.
 */

export async function register() {
  if (!process.env.SENTRY_DSN) return;

  if (process.env.NEXT_RUNTIME === "nodejs") {
    const Sentry = await import("@sentry/nextjs");
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? "production",
      release: process.env.SENTRY_RELEASE,

      // Tracing is expensive — start at 10% and tune up only after we
      // have a baseline. Most of our value here is errors, not perf.
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),

      // We want every error captured — sampling errors hides incidents.
      sampleRate: 1.0,

      // PII handling: never send IPs / cookies / request bodies. The
      // "Send Default PII" toggle in the Sentry UI is a footgun; pin
      // it off here so it can't be flipped on by accident.
      sendDefaultPii: false,

      // Strip anything that looks like a Stripe key, JWT, or API token
      // from event payloads before transport. beforeSend runs on the
      // process that captured the event, so it's safe to do this here.
      beforeSend: (event) => scrubEvent(event),
    });
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    const Sentry = await import("@sentry/nextjs");
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? "production",
      release: process.env.SENTRY_RELEASE,
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
      sampleRate: 1.0,
      sendDefaultPii: false,
      beforeSend: (event) => scrubEvent(event),
    });
  }
}

/**
 * Forward Next.js request errors (server actions, route handlers) to
 * Sentry. Required by Next 15+ to wire `instrumentation.ts` to the
 * `onRequestError` hook — without this, route handler errors would
 * still bubble to the browser but never reach Sentry.
 *
 * Signature must structurally match Next's expected RequestErrorHandler.
 * We accept loosely-typed inputs and forward them to Sentry's own
 * `captureRequestError` which validates the shape.
 */
type SentryNextjs = typeof import("@sentry/nextjs");
export async function onRequestError(
  err: unknown,
  request: Parameters<SentryNextjs["captureRequestError"]>[1],
  context: Parameters<SentryNextjs["captureRequestError"]>[2]
) {
  if (!process.env.SENTRY_DSN) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(err, request, context);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const SENSITIVE_KEY_PATTERN = /(secret|password|api[-_]?key|token|authorization|cookie|stripe[-_]?key)/i;
const STRIPE_KEY_PATTERN = /\b(sk|pk|rk|whsec)_(?:test|live)_[A-Za-z0-9]{16,}\b/g;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g;

function scrubString(s: string): string {
  return s.replace(STRIPE_KEY_PATTERN, "[redacted-stripe]").replace(JWT_PATTERN, "[redacted-jwt]");
}

function scrubValue(v: unknown): unknown {
  if (typeof v === "string") return scrubString(v);
  if (Array.isArray(v)) return v.map(scrubValue);
  if (v && typeof v === "object") return scrubObject(v as Record<string, unknown>);
  return v;
}

function scrubObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      out[k] = "[redacted]";
      continue;
    }
    out[k] = scrubValue(v);
  }
  return out;
}

/**
 * Walk the event payload (which Sentry types as a deeply nested
 * discriminated union) and redact sensitive strings/keys in place.
 * We accept and return `unknown` to avoid having to mirror Sentry's
 * full Event type — the caller pins the typing back via a generic
 * helper.
 */
function scrubEvent<T>(event: T): T {
  return scrubValue(event) as T;
}
