# Load report — step 35

**Run:** 2026-12-11, 23:12:00–23:14:00 UTC (120 seconds wall)
**Target:** staging worker `ledger-desk-staging` (`https://ledger-desk-staging.cloud-afternoon.workers.dev`), version `247428fc-c247-4ceb-886b-fc31389cb517`
**Runner:** `test/load/run.mjs`. Raw metrics are kept per run under their date: the raw file of the run above (2026-12-11 23:12 UTC) was overwritten by a later run before it was renamed, and the committed `test/load/results-2026-12-12T0603.json` is that later run (started 2026-12-12 06:03 UTC, same staging worker and runner: verify p50 2,903 ms, burst p50 502 ms with all 100 closes started in 5.6 s, sustained p95 595 ms, isolation p95 515 ms, 0 errors in all four phases). From now on each run is committed under its own dated name.
**Model cost of the run: $0** (no model calls — tools and Workflows only). Budget cap was $0, approved by the founder before the run. Actual cost: $0.

## The current run of record (2026-12-13, 22:05 UTC)

Re-run after the renumbering and the fixes, on the same staging worker and the same real-Neon path. Raw file: `test/load/results-2026-12-13T2205.json`.

- Verify seed: 4 companies x 100 rows, OK.
- Burst: 100/100 closes started at once in **7.7 s**, 0 errors.
- Sustained: 4,000 calls at concurrency 50 in 117.1 s = **34.2 requests/second**, **p95 519 ms**, 0 errors.
- Isolation: **0 leaks, 0 wrong row counts**.
- Model cost: $0 (no model calls).

The sections below describe the 11 December run that brought the test up; its raw file was overwritten before it was renamed (see the Runner line).

This run is a **database** load test, not only a platform one: the 100 load companies read and write through the `native-neon` adapter over `NEON_DATABASE_URL`, their membership is re-checked in Neon, and the 10,000 rows live in Postgres. Every other company keeps the in-memory fake door.

## What ran

Ten times the pilot's monthly volume, with made-up companies only.

| | Pilot baseline | This run (10×) |
| --- | --- | --- |
| Shops | 10 (bookkeeper segment, interviews INT-07/INT-08: 7–12 shops) | **100** (`co-load-001`–`co-load-100`) |
| Entries/month | 1,000 (100 per shop) | **10,000** (100 per shop, seeded deterministically into Neon) |
| Closes | 10, spread over the month | **100, all started at once** (the busiest moment: the 1st at 06:00 UTC) |

The pilot's own recorded volume (pilot-01: one shop, four entries) is too small to be the baseline for a production-readiness claim; the segment's 7–12 shops is what the load is measured against. Seeded by `LOAD_SEED=1` (staging only), synthetic vendors only, never real people or customer data.

Phases: seed verify → burst (100 closes at once) → sustained (4,000 MCP calls at concurrency 50, a 60/20/10/10 mix of `list_transactions` / `ask_books` / `record_expense` / `get_close_status`) → isolation (all 100 companies re-read their own month).

## What held

| Phase | Calls | Errors | p50 | p95 | p99 | max |
| --- | --- | --- | --- | --- | --- | --- |
| Verify seed | 4 | 0 | 1,055 ms | 1,128 ms | 1,128 ms | 1,128 ms |
| Burst: 100 closes at once | 100 | 0 | 490 ms | 1,139 ms | 1,346 ms | 1,586 ms |
| Sustained month at 10× | 4,000 | 0 | 474 ms | 530 ms | 722 ms | 1,410 ms |
| Isolation re-read | 100 | 0 | 475 ms | 723 ms | 763 ms | 775 ms |

- **100/100 closes started in 5.3 s**, zero Workflow errors — the burst (every close at once) is what the platform was least sure about, and it held.
- **4,000 sustained calls in 107.2 s = 37.3 requests/second, zero errors.** By tool: `list_transactions` (the 100-row reads) p95 531 ms, `ask_books` p95 556 ms, `record_expense` p95 508 ms, `get_close_status` p95 512 ms.
- **Tenant isolation: 0 leaks, 0 wrong row counts.** All 100 load companies saw exactly their own 100 rows, never another company's (the cross-tenant suite in CI stays green; this run adds the made-up-companies check the step asks for).
- **The seed held too.** Before this run 100 rows were deleted from `co-load-100` and a fresh isolate was left to repair the gap: the worker's own `LOAD_SEED` block wrote them back (0 → 100, total 9,900 → 10,000) with no action from the runner.
- Steady-state latency sits inside the Workers limits read for this step. The account is on the **Workers Free plan** (confirmed in the Cloudflare dashboard on 2026-12-09): 100,000 requests/day and 10 ms CPU per request, with SQLite-backed Durable Objects. This run made 4,204 requests in 120 seconds — within the daily limit — and every request completed without a CPU or limit error.

The slow numbers are **cold starts**: the verify phase (the first four requests after a deploy) ran at ~1.1 s while each isolate loaded the module and ran the seed's count query; the first burst requests paid the same cost (p95 1.1 s) and warm calls settled at p50 474–490 ms. Startup time measured at deploy: 178–395 ms; the observed first-call cost is isolate cold start plus the seed check, not CPU-bound work.

Warm latency is higher than the 2026-12-09 run on the in-memory door (sustained p50 196 ms → 474 ms). That difference is the database: the point of this run was to put Neon on the path and measure it.

## What broke first, and the fix for each

Nothing broke during the run itself (0 errors in 4,204 calls). Four things broke **while bringing the test up**, all real, all fixed before the recorded run:

1. **The deploy landed on a host the runner did not name.** The CLI is authenticated to the account whose `workers.dev` subdomain is `cloud-afternoon`, so `cf deploy --mode staging` published `ledger-desk-staging.cloud-afternoon.workers.dev`, while `run.mjs` and the earlier report pointed at `ledger-desk-staging.learn-mcp-step-01.workers.dev` — a *different* account still running the previous build (it answered `documentId: "doc-1"` from the fake door where Neon returns a UUID). *Fix:* the runner's default base URL and this report now name the host the CLI actually deploys to, and the run was pointed at it explicitly.
2. **`NEON_DATABASE_URL` was not set on the worker at all.** `cf workers secrets list` came back empty, so `neonQuery` was undefined: no Neon door, no Neon membership store, and a load company had no membership to resolve — `identity_missing: No verified caller`, and for writes `permission_denied: role viewer cannot record_expense` (the empty-identity default role). *Fix:* `cf workers secrets update NEON_DATABASE_URL` with the dev-branch connection string, then a redeploy so the routed version carries the binding. Verified by `list_transactions` returning 100 rows for `co-load-001`. Setting the secret alone was not enough to make a load company usable, because the seed still had not written its membership (item 4).
3. **`dsor_intents` had no `intent_id` column.** Migration `0043_dsor_tables.sql` created the table with a bigserial `id`, but `src/dsor/adapters/native-neon.ts` returns and settles an intent by `intent_id`, so every write path failed with HTTP 400 `column "intent_id" does not exist` (`record_expense`, `start_close`). *Fix:* `migrations/0044_dsor_intents_intent_id.sql` adds the text key the adapter uses — the same shape as `idempotency_claims.intent_id` — applied to the `dev` branch and logged in `docs/deploy.md`. Verified: `record_expense` now returns `outcome: "posted"` with a UUID `intentId`, and `start_close` starts its Workflow.
4. **The seed ran at module scope, which Workers forbids.** Top-level `await fetch(...)` is asynchronous I/O in global scope, so the isolate logged `load_seed: failed — "Disallowed operation called within global scope"` and wrote nothing. *Fix:* the seed is now awaited from inside the `fetch` handler, once per isolate (`loadSeedDone` guard), so the first request pays one count query when the rows exist and a fresh database gets all 10,000 rows. Verified by the delete-and-repair check above.

Earlier findings from the 2026-12-09 run still stand and are unchanged: staging must use its own Workflow name (`monthly-close-staging`, Workflow names are unique per account) and the seed must register each load company with the membership store the door re-checks.

## Honest limits of this run

- **Row-level security is enabled but not forced on this database, and the connection role is `neondb_owner`, which bypasses RLS.** So tenant isolation in this run is enforced by the door — `WHERE company_id = $1` in every query plus the membership re-check — and **not by the database**. The RLS wall is only truly exercised as a non-owner role (`ledger_worker`), which `docs/debt-audit.md` already carries as debt. Nothing here should be read as "RLS proved under load".
- The load companies are **made-up** (`co-load-001`…`co-load-100`, `Load Vendor n-m`), written by the seed. No pilot or customer data was touched, and none is in the repository.
- The run measures one staging worker on the Free plan from one machine. It is not a proof about production, about other regions, or about behaviour under a longer window than two minutes.
- `cf observability tail` returned no events during this session, so the log join described below was **not** re-verified on this run; it was captured live on 2026-12-09 and the logging code has not changed since.

## Traces

Every MCP tool call emits one JSON log line — `{"mcp_tool", "companyId", "correlationId", "ok"}` — from `logCall` in `src/mcp/server.ts`, with no record contents; the correlation ID is generated per call in `src/tools/execute.ts` and travels back in the tool's `structuredContent.correlationId`, so a client-visible ID and the worker's log are the same string. Observability and tracing are enabled on both workers, so each of this run's 4,204 calls has a log line joinable on `correlationId`, and the run window above narrows any query.

Join proven live on staging after the 2026-12-09 run (15:35:46 local), on the same worker name and the same logging code:

```text
# what the client received (tools/call response, structuredContent):
correlationId: corr-1796812546847-2

# what the worker logged (`wrangler tail ledger-desk-staging`):
POST https://ledger-desk-staging.learn-mcp-step-01.workers.dev/mcp - Ok @ 12/9/2026, 3:35:46 PM
  (log) {"mcp_tool":"list_transactions","companyId":"co-load-007","correlationId":"corr-1796812546847-2","ok":true}
```

The same ID in both places is the whole trick: a customer report of "my listing was slow at 15:35" becomes one log query.

Tracing is enabled (`observability.traces.enabled`), each tool call runs inside an OTel custom span `mcp.tool`, and log lines carry the `traceId` as well — real capture from the same staging worker at 16:05:03 on 2026-12-09:

```text
{"mcp_tool":"list_transactions","companyId":"co-load-007","correlationId":"corr-1796814303924-1","traceId":"05f42766a0e883355e7c64f0bd35ac9d","ok":true}
```

The full end-to-end walkthrough (client → log → trace waterfall) is in `docs/service-levels.md`.

## Cost of the run

- **Model calls: 0. Model cost: $0** (cap $0, approved before running).
- Platform: 4,204 requests on the Workers Free plan (100,000/day) — within limits; no billable AI Gateway traffic. Cloudflare bill for the month: 0 USD (Free plan, no payment method on the account).

## Reproduce

```text
node test/load/run.mjs                       # staging URL is the default
node test/load/run.mjs <other-base-url>      # point it elsewhere
```

The target worker needs `LOAD_SEED=1` (staging only, set in `cloudflare.config.ts`) and the `NEON_DATABASE_URL` secret bound to the **routed** version — set the secret, then deploy. Migration `0044_dsor_intents_intent_id.sql` must already be on the branch the connection string points at.
