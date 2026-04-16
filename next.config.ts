import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  serverExternalPackages: ["posthog-node", "postgres"],
  // Next 16 walks up the tree and picks the first package-lock it
  // finds, which in our Cowork sandbox is the workspace-level one.
  // Pin the root explicitly so Turbopack doesn't emit a warning and
  // doesn't risk misreading dependencies.
  turbopack: {
    root: __dirname,
  },
};

/**
 * Wrap the config with Sentry's webpack plugin so source maps get
 * uploaded and the SDK auto-instruments the build. The plugin is a
 * no-op when SENTRY_AUTH_TOKEN / SENTRY_ORG / SENTRY_PROJECT are not
 * set (e.g. local dev), so it's safe to ship unconditionally.
 *
 * Options chosen:
 *   - silent: don't spam build logs unless there's a real error.
 *   - widenClientFileUpload: upload all files in `.next/static`, not
 *     just the obvious chunks — needed for accurate stack traces in
 *     React Server Components.
 *   - tunnelRoute: route Sentry beacons through our own /monitoring
 *     path so ad blockers don't drop them. The route is created lazily
 *     by the SDK; nothing for us to wire up.
 *   - hideSourceMaps: keep the .map files out of the public asset
 *     directory after upload — we don't want to leak our source.
 *   - disableLogger: tree-shake Sentry's own internal logger to
 *     shrink client bundle size.
 */
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,

  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: "/monitoring",
  // Keep .map files out of the public asset directory after upload —
  // we don't want to leak source. (Sentry 10 renamed the v9
  // `hideSourceMaps` flag to this nested option.)
  sourcemaps: { deleteSourcemapsAfterUpload: true },
  // `disableLogger: true` was the Sentry v9 knob. In v10 the
  // recommended replacement is Webpack's tree-shaking hint — skipped
  // here because the warning even notes it's a no-op under Turbopack
  // (Next 16's default bundler), so the Sentry SDK already strips its
  // own debug logs in production builds without extra config.
});
