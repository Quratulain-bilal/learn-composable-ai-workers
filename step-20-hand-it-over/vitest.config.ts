import { cloudflareTest } from "@cloudflare/vitest-pool-workers";
import { defineConfig } from "vitest/config";

// The test runtime's own config. Workers are configured in
// cloudflare.config.ts (the stack rule) - there is no wrangler config and no
// wrangler dependency - so everything the worker needs to boot in Miniflare
// is declared here, as data: entrypoint, Durable Objects, queues, workflows
// and the test bindings. Secrets are never in this file: a test gets a dummy
// value or none at all.
export default defineConfig({
  // The OAuth flow test takes about a second alone but over five under a
  // full parallel run on a loaded machine; the 5s default made it flaky.
  // A timeout is a cap, not a delay: passing runs are not slowed down.
  test: {
    testTimeout: 30000,
  },
  plugins: [
    cloudflareTest({
      // Tests run offline with no key in any test: the pool's remote proxy
      // session (which would want a CLOUDFLARE_API_TOKEN) stays off.
      remoteBindings: false,
      main: "src/index.ts",
      miniflare: {
        // The pinned test toolchain (vitest-pool-workers 0.23.0 -> miniflare
        // 5.20260815.0-alpha -> workerd 1.20260815.1) only accepts dates up to
        // 2026-08-22; a later date (deploy uses 2026-12-22 in
        // cloudflare.config.ts) makes the runtime refuse to start, so tests
        // run on the newest date the pinned binary supports.
        compatibilityDate: "2026-08-22",
        compatibilityFlags: ["nodejs_compat"],
        cronTriggers: ["0 6 1 * *", "0 7 * * 1", "0 8 * * 1", "0 9 * * 1", "0 3 * * *", "30 2 * * *"],
        durableObjects: {
          PI_WORKER: { className: "PiWorker", useSQLite: true },
          SDK_WORKER: { className: "SdkWorker", useSQLite: true },
          CASE_FILE: { className: "CaseFileDO", useSQLite: true },
          COORDINATOR: { className: "CoordinatorDO", useSQLite: true },
          REVIEW_DRAFT: { className: "ReviewDraftDO", useSQLite: true },
          OAUTH_STORE: { className: "OAuthStoreDO", useSQLite: true },
          AUTH_STORE: { className: "AuthStoreDO", useSQLite: true },
          OUTREACH_STORE: { className: "OutreachDO", useSQLite: true },
          BRIEF_STORE: { className: "BriefDO", useSQLite: true },
          DUTY_RUN: { className: "DutyRunDO", useSQLite: true },
          STOP_STORE: { className: "StopStoreDO", useSQLite: true },
        },
        queueProducers: {
          SOURCE_EVENTS: { queueName: "bricks-step-10-source-events" },
        },
        queueConsumers: {
          "bricks-step-10-source-events": {
            maxRetries: 3,
            deadLetterQueue: "bricks-step-10-source-events-dlq",
          },
        },
        workflows: {
          MONTHLY_CLOSE: { name: "bricks-step-10-monthly-close", className: "MonthlyClose" },
          DREAM: { name: "bricks-step-10-dream", className: "Dream" },
        },
        ai: { binding: "AI" },
        bindings: {
          MODEL_PROVIDER: "faux",
          LIVE: process.env.LIVE ?? "",
          // The AuthStoreDO reads the secret from its own env (bindings),
          // not from the env a test passes to fetch. CI has no .dev.vars, so
          // without this the sign-in tests failed with "BETTER_AUTH_SECRET
          // not configured". A dummy value, never a real key - the
          // fail-closed test still passes its own empty env to the Worker,
          // which refuses before the DO is reached.
          BETTER_AUTH_SECRET: "test-secret-not-a-real-key",
        },
      },
    }),
  ],
});
