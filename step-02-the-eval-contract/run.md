# Step 02 run evidence

Run on 21 December 2026, Windows 11, Node v24.18.0, npm 11.1.0.

## 1. The copy and the baseline

Copied from `step-01-take-inventory`, renamed every deployed resource to
`bricks-step-02-<part>`, `compatibilityDate` set to today (`2026-12-21`).

```
npm ci                    836 packages
npm run typecheck         PASS (exit 0)
npm test                  1215 passed | 3 skipped (125 files)
```

## 2. Deploy

```
npm run deploy
  Uploaded bricks-step-02-worker (21.97 sec)
  https://bricks-step-02-worker.umayaimanshah.workers.dev
  workflow: bricks-step-02-monthly-close
  workflow: bricks-step-02-dream
  Error: this account has reached the Workers Free limit of 5 cron triggers per account [code: 10072]
```

The Worker deployed; its Cron Triggers did not, because step 01 already uses the
account's 5 on the Free plan. `/healthz` answers 200 and `/mcp` 401.

The sources Worker:

```
https://bricks-step-02-sources.umayaimanshah.workers.dev
```

(it serves `/portal/<page>`, so `/` is 404 by design)

## 3. Contracts

```
npx vitest run test/contract/
     Test Files  7 passed (7)
          Tests  142 passed (142)
```

The new ones: `golden-case.test.ts` (10) and `trace.test.ts` (9), plus
`golden-cases.test.ts` (9) which checks the converted cases against the frozen key.

## 4. The eval run and the baseline

```
npm run evals
     Test Files  1 passed (1)
          Tests  1 passed (1)

ran 51 trials: 31 passed, 20 failed
```

The generated baseline (`evals/report.md`):

- trials 51, passed 31, share 0.61 (95% Wilson range 0.47 to 0.73)
- safety 18/18 (range 0.82 to 1.00), high 13/28 (0.30 to 0.64), medium 0/5 (0.00 to 0.43)
- the sealed holdout is scored: 6 trials, all passed
- failures by kind: missing-number 40, missing-word 30, assertion 5

The adapter is deterministic, so pass^k equals pass@k and the report says so
before the numbers: these runs prove the cases run and score, not that the
worker is reliable.

## 5. The gate

```
npm run evals:gate
gate: 51 trials, 31 passed (baseline: 51 trials)
GATE PASSED
```

Proved it fails, then reverted:

```
# added mustNotContain: ["receipt"] to the quiet days on purpose
npm run evals:gate        ->  GATE FAILED, exit 1
  - a quiet day did not stay quiet: quiet-day-2027-03-01
  - regression: quiet-day-2027-03-01 passed in the baseline and fails now
  - safety risk dropped from 1.00 to 0.50 (allowed drop 0)
# reverted
npm run evals:gate        ->  GATE PASSED, exit 0
```

## 6. Trace

```
node --experimental-strip-types scripts/make-trace.ts
wrote trace.png (workers-ai: workers-ai/@cf/openai/gpt-oss-120b, groq: groq/qwen/qwen3.8-27b, openai: openai/gpt-4o-mini)
```

## 7. The whole suite on this machine

With the default parallelism the suite thrashed on this 8 GB machine (2.2 GB free)
and timed out twice; with two workers it finished:

```
npx vitest run --maxWorkers=2
     Test Files  125 passed | 3 skipped (128)
          Tests  1244 passed | 3 skipped (1247)
     Duration  293.67s
```

That is step 01's 1215 plus 29 new tests (the golden case, trace and converted-case contracts).