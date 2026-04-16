/**
 * Structured logger backed by pino.
 *
 * Why pino over console:
 *   - JSON output by default → log aggregator (Datadog / Logtail /
 *     stdout in Vercel) can index fields without us writing custom
 *     parsers.
 *   - Per-call structured fields instead of "[scope] msg id=foo
 *     count=3" strings that you can't query.
 *   - Child loggers carry bindings (request ID, user ID) without us
 *     re-passing them at every call site.
 *   - Cheap when logs are filtered out — `info()` returns immediately
 *     if level is below threshold.
 *
 * Why a thin wrapper instead of importing pino at every call site:
 *   - Single seam to swap implementations later (e.g. opentelemetry).
 *   - Single place to configure transport for dev pretty-printing.
 *   - Easy to make logger.error() also call captureError() so we can't
 *     forget to wire Sentry on a new error path.
 *
 * Usage:
 *
 *   import { logger } from "@/lib/observability/logger";
 *   const log = logger.child({ scope: "payout-batch" });
 *   log.info({ batchId, count }, "release started");
 *   log.error({ err, payoutRequestId }, "transfer failed");
 *
 * The {fields} object always comes first, the message string second —
 * matches pino's idiomatic shape so anyone reading the code who's used
 * pino isn't surprised.
 */

import pino, { type Logger, type LoggerOptions } from "pino";

const isProd = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

const baseOptions: LoggerOptions = {
  // In production, emit raw JSON — log aggregators expect that.
  // In dev, pretty-print so devs can read the stream.
  // In test, default to "silent" so vitest output stays clean; tests
  // that want to assert on log output can construct their own logger.
  level: isTest ? "silent" : process.env.LOG_LEVEL ?? (isProd ? "info" : "debug"),
  base: {
    // Scrub host info — adds noise and risks leaking infra details.
    pid: undefined,
    hostname: undefined,
  },
  // Standardize the timestamp field name and shape so downstream
  // tooling doesn't have to guess.
  timestamp: pino.stdTimeFunctions.isoTime,
  // Redact known-sensitive paths defensively. pino's redact is fast
  // and covers anything we forget to scrub at the call site.
  redact: {
    paths: [
      "*.password",
      "*.token",
      "*.apiKey",
      "*.api_key",
      "*.secret",
      "*.authorization",
      "*.cookie",
      "headers.authorization",
      "headers.cookie",
      "req.headers.authorization",
      "req.headers.cookie",
    ],
    censor: "[redacted]",
  },
};

/**
 * Pretty-print transport in dev only. Skipped in production and edge
 * runtime to keep the logger as a single sync sink — pino-pretty
 * spawns a worker which won't work in edge or serverless cold starts.
 */
const transport =
  !isProd && !isTest && process.env.NEXT_RUNTIME !== "edge"
    ? pino.transport({
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "HH:MM:ss.l",
          ignore: "pid,hostname",
        },
      })
    : undefined;

export const logger: Logger = transport
  ? pino(baseOptions, transport)
  : pino(baseOptions);

// Re-export the Logger type so call sites can type their child loggers
// without importing pino directly.
export type { Logger } from "pino";
