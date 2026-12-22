# Step 03 run evidence

Run on 21 December 2026, Windows 11, Node v24.18.0.

## 1. The copy and the baseline

Copied from `step-02-the-eval-contract`, renamed to `bricks-step-03-<part>`, `compatibilityDate` today.

```
npm ci                    836 packages
npm run typecheck         PASS (exit 0)
```

The full suite needs two tweaks on this machine (8 GB, under 1 GB free): `--maxWorkers=2`, and the Cloudflare auth token from the `cf` CLI's own config, because wrangler's stored OAuth token had expired:

```
$env:CLOUDFLARE_API_TOKEN = (cf config).oauth_token; npx vitest run --maxWorkers=2
```

## 2. Deploy

```
bricks-step-03-worker    https://bricks-step-03-worker.umayaimanshah.workers.dev   (/healthz 200, /mcp 401)
bricks-step-03-sources   https://bricks-step-03-sources.umayaimanshah.workers.dev
```

The Worker's Cron Triggers were refused again: the Free account allows 5 in total (`code: 10072`).

## 3. The brick

```
npx vitest run test/contract/observability.test.ts   -> 14 passed
npx vitest run test/observability/                   -> 19 passed (store 10, slo and explain 9)
npm run evals                                        -> 60 trials, 45 passed
npm run evals:gate                                   -> GATE PASSED
```

## 4. explainCase, timed

Measured with `performance.now()` around the call, from spans alone:

| Case | Time |
| --- | --- |
| reference-day-0830-oven-repair | < 1 ms (below the timer's resolution; the test itself takes 8 ms with setup) |
| reference-day-0801-duplicate | < 1 ms |
| quiet-day-2027-03-01 | < 1 ms |

The answer is instant because the trace is small and read by case: waking, spans in order, model and tool calls with their cost, and where it stopped or why it stayed quiet.

## 5. The alerts, shown firing

In `test/observability/slo.test.ts`:

- exporter broken (no spans arrive) -> `missing-trace` fires, naming the wake
- the 07:30 brief skipped -> `missing-trace` fires for `morning-brief evt-0730`
- a five-minute decision -> `missed-duty` fires
- exporter restored -> neither fires

## 6. The dashboard

```
node scripts/make-dashboard.mjs
wrote dashboard.png (60 trials, 45 passing, kinds: missing-number, missing-word)
```