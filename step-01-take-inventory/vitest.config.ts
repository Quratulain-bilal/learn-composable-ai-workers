import { cloudflareTest } from "@cloudflare/vitest-pool-workers";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The OAuth flow test takes about a second alone but over five under a
  // full parallel run on a loaded machine; the 5s default made it flaky.
  // A timeout is a cap, not a delay: passing runs are not slowed down.
  test: {
    testTimeout: 30000,
  },
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        // wrangler.jsonc carries today's compatibilityDate for deploy, but the
        // pinned test toolchain (vitest-pool-workers 0.23.0 -> miniflare
        // 5.20260815.0-alpha -> workerd 1.20260815.1) only accepts dates up to
        // 2026-08-22; a later date makes the runtime refuse to start, so tests
        // run on the newest date the pinned binary supports.
        compatibilityDate: "2026-08-22",
        bindings: {
          MODEL_PROVIDER: "faux",
          LIVE: process.env.LIVE ?? "",
          // The AuthStoreDO reads the secret from its own env (bindings),
          // not from the env a test passes to fetch. Locally .dev.vars
          // provides it; CI has no .dev.vars, so the sign-in tests failed
          // with "BETTER_AUTH_SECRET not configured". A dummy value, never
          // a real key — the fail-closed test still passes its own empty
          // env to the Worker, which refuses before the DO is reached.
          BETTER_AUTH_SECRET: "test-secret-not-a-real-key",
        },
      },
    }),
  ],
});
