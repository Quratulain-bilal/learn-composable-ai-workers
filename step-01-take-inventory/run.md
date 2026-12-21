# Step 01 run evidence

Run on 20-21 December 2026, Windows 11, Node v24.18.0, npm 11.1.0, Python 3.11.9.

## 1. The copy and the baseline (before any change)

Copied from Part II's `step-19-run-it-anywhere-then-decide/` (`757bacc`) with the
copy rules in `AGENTS.md`, then renamed every deployed resource to
`bricks-step-01-<part>` and set `compatibilityDate` to `2026-12-20`.

```
npm ci                                         836 packages
npm run typecheck (tsc --noEmit)                PASS, exit 0
npm test                                       1215 passed | 3 skipped (125 files)
```

## 2. The test toolchain's date limit

The pinned test toolchain (`@cloudflare/vitest-pool-workers` 0.23.0 → `miniflare`
5.20260815.0-alpha → `workerd` 1.20260815.1) only accepts compatibility dates up
to `2026-08-22`; a later date makes the runtime refuse to start. `npm overrides`
were tried and removed; `vitest.config.ts` now overrides the date for tests only,
and the deploy configs keep `2026-12-20`.

## 3. The architecture check

```
node --experimental-strip-types scripts/check-architecture.ts
bash scripts/check-architecture.sh

architecture check: ...\step-01-take-inventory

A. runtime imports outside src/runtime/: 8
B. model calls outside src/models/: 1
C. runtime imports inside src/models/ (exempt at step 1): 7
REPORT ONLY: 9 crossing(s). This step reports; step 12 fails on them.
EXIT=0
```

`test/scripts/check-architecture.test.ts`: **7 passed** (the existing test, unchanged).

## 4. The golden set, in this step

```
npx vitest run test/evals/reference-day.test.ts \
               test/evals/reference-day-turning-points.test.ts \
               test/evals/alerts.test.ts
     Test Files  3 passed (3)
          Tests  27 passed (27)

npx vitest run test/cross-tenant
     Test Files  5 passed (5)
          Tests  26 passed (26)
```

Reference day: 10 of 10 cases pass. Quiet days: 20 quiet days, 0 interruptions,
0 new tasks; precision 8/9, recall 8/8, all 5 hidden-material days caught.

## 5. Deploy

```
npm run deploy
Uploaded bricks-step-01-worker (21.90 sec)
Deployed bricks-step-01-worker triggers (6.70 sec)
  https://bricks-step-01-worker.umayaimanshah.workers.dev
  schedule: 0 6 1 * *   schedule: 0 7 * * 1   schedule: 0 8 * * 1
  schedule: 0 9 * * 1   schedule: 0 3 * * *
  workflow: bricks-step-01-monthly-close
  workflow: bricks-step-01-dream
Current Version ID: 72c308a5-6973-4eb8-a8dd-9f36c90ce21c
Deploy complete
```

Live checks (after the edge propagated):

```
GET  /healthz  -> 200  {"ok":true}
GET  /          -> 302
POST /mcp       -> 401  (refuses a caller who has not signed in)
```

`cf workers list` on the account shows one Worker: `bricks-step-01-worker`.


The sources sandbox Worker is deployed too, as ricks-step-01-sources
(version a7ba848):

`
https://bricks-step-01-sources.umayaimanshah.workers.dev
`

cf deploy has no --config flag and sources/cloudflare.config.ts names its
entrypoint relative to the step root (sources/src/index.ts), so it was
deployed by swapping the root cloudflare.config.ts for the sources one,
running cf deploy, and restoring the root file. / answers 404 by design: the
Worker serves /portal/<page>.

## 6. Trace

`trace.png` is rendered from the newest qualification run per provider:

```
node --experimental-strip-types scripts/make-trace.ts
wrote trace.png (workers-ai: workers-ai/@cf/openai/gpt-oss-120b,
                 groq: groq/qwen/qwen3.8-27b,
                 openai: openai/gpt-4o-mini)
```
## 7. Live model calls

Keys were added to the git-ignored .dev.vars for this (never committed).

**Through the Workers AI binding** (no provider key needed):

`
$env:LIVE="1"; npx vitest run test/live/smoke-ai.test.ts
     Test Files  1 passed (1)
          Tests  1 passed (1)
     Duration  54.96s
`

The test calls @cf/zai-org/glm-4.7-flash once through workersAiAdapter
and asserts the reply is not empty.

**Through the model port on Groq** (
pm run eval, promptfoo, 5 golden
questions x 2 models):

`
$env:GROQ_API_KEY = <from .dev.vars>; npm run eval
Results:
  ✓ 9 passed (90.00%)
  ✗ 1 failed (10.00%)
  0 errors (0%)
Duration: 4s (concurrency: 4)
Total Tokens: 6,956 (5,514 prompt, 1,442 completion)
`

Cost: free tier, about 0 dollars. The one failure is a model answer, not the
code: for "How much did we spend on fabric in October 2026?", gpt-oss-120b
answered 41,000 PKR without the word "fabric", so the regex assertion missed;
gpt-oss-20b passed the same case. The reference day (section 4) is the
graded runner and passes 27 of 27.