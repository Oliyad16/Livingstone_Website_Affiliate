/**
 * Browser-side Sentry initialization. Next.js 15+ picks up this file
 * automatically and runs it on every page load before any user code.
 *
 * We deliberately keep the client SDK lean:
 *   - No Replay (high bandwidth, privacy review hasn't happened yet)
 *   - No BrowserTracing autoinstrumentation (we'll opt in per-route
 *     once we know which flows we care about)
 *   - No-op when NEXT_PUBLIC_SENTRY_DSN is unset, so dev and CI don't
 *     beacon to a real project.
 */

import * as Sentry from "@sentry/nextjs";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment:
      process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? "production",
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,

    // Browser errors don't usually need sampling — capture all.
    sampleRate: 1.0,

    // No tracing on the client until we have a perf budget.
    tracesSampleRate: 0,

    sendDefaultPii: false,

    // Keep the noise from extensions / 3rd-party scripts out.
    ignoreErrors: [
      "Non-Error promise rejection captured",
      "ResizeObserver loop limit exceeded",
      "ResizeObserver loop completed with undelivered notifications.",
      // Common browser-extension bridge errors:
      "chrome-extension://",
      "moz-extension://",
    ],
  });
}

// Re-export so future client code can `import { captureException } from
// "@/instrumentation-client"` if it wants — discouraged, but harmless.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
