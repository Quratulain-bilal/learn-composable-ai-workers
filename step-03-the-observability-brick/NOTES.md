# Step 03 notes: The Observability Brick

Workers: https://bricks-step-03-worker.umayaimanshah.workers.dev (`/healthz` 200, `/mcp` 401 without sign-in) and https://bricks-step-03-sources.umayaimanshah.workers.dev
Resources: Worker `bricks-step-03-worker` (the same Durable Objects and two Workflows as step 02, renamed), Neon database `bricks_step_03`
Runtime: Pi Durable in a Cloudflare Durable Object (primary), the OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 12 · total 12

## What I built and how to run it

Step 03 is the observability brick: the path every span takes after a run - redaction, sampling, export, a store the company controls, a per-company read path, and the SLOs, alerts and cost views built on it. It is the brick every later brick is debugged, priced and handed over through.

```bash
npm ci
npm run typecheck
npm test
npm run evals
npm run evals:gate
```

## Where traces go today (the survey, before any change)

- The Worker has **Cloudflare Workers observability** on (`wrangler.jsonc`: `observability.enabled` with `traces.enabled`), so the vendor console already holds spans and logs. That is a vendor console, not a store the company controls.
- **One place uses the vendor's tracing API directly**: `src/mcp/server.ts:214` opens a `mcp.tool` span with `tracing.enterSpan`, and sets `mcp.tool.name`, `ledger.company_id`, `ledger.correlation_id` and `mcp.tool.ok`. Two of those are identifiers, not content.
- `src/index.ts` writes **15 console lines** and the two screen bundles 12 more. Those are logs, not spans, and they are the runtime's format.
- The Worker already has a tenant-scoped usage table (`migrations/0025_usage_rows.sql`: `usage_rows` with forced row-level security on `app.current_company_id`) - the natural shape for a trace store.
- What the vendor console shows that step 2's spans do not: automatic `fetch` spans, the isolate's console output, and the vendor's own span nesting. Useful as a second view; never the record.

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Where traces are stored (design call) | A) a store in my own Cloudflare and Neon accounts; B) an OpenTelemetry backend reached over OTLP; C) Cloudflare Workers observability alone, or with export | **Me** | A: the traces hold Nadia's balance and her supplier's email, so they belong where her records already are - my Neon project, in a `trace_spans` table with forced row-level security on `app.current_company_id`, read per company from verified identity. B adds a vendor that would hold her data and a key I must govern. C is a console I don't control, with the vendor's retention. Workers observability stays on as a second view, never the record. The learner delegated the choice after seeing the three options and accepted A. | If a client's security review demands OTLP export to their own backend, add it as an exporter beside A, not instead of it. |
| Sampling share of ordinary runs kept (design call) | A) 100% now; B) 10% by default; C) all runs always | A | A: at this volume every run is worth keeping, and a sample hides exactly the rare bad day. The rule is written so that errors, refusals, safety cases, eval runs and runs that acted or alerted are always kept whatever the rate, so lowering it later (when volume grows) never hides the runs you would need to explain. B would hide a bad day at today's volume. C doesn't scale and doesn't teach the rule. | Ten times the runs: lower the ordinary share to 10%, keeping the always-keep list. |
| Retention per data class (design call) | A) content 30 days, identifiers only 90, safety and approvals 365; B) everything 30 days; C) everything forever | A | A: a span that carries content (a draft, an email body) is the risky one, so it goes soonest; identifier-only spans are cheap and useful for longer; safety and approval evidence must outlive a dispute. B deletes the evidence a customer's review needs. C keeps personal data longer than any policy allows. | A client contract with a shorter or longer window, per data class. |
| The two SLOs (design call) | A) event to decision p95 under 60 s, and trace completeness over 99% of wakes; B) model latency p95 under 5 s, and export failures under 1%; C) no SLOs until production | A | A: both are things a shop owner feels - "the worker answered before I looked" and "there is a trace for everything that ran" - and both are measured from the spans and records, never from vendor internals. B measures internals. C means nobody notices a broken exporter. | If p95 never approaches 60 s, tighten it; if a wake can legitimately take longer, split by duty. |
| Content capture | off unless the policy allows it, attribute by attribute | Rail | An exported span must never carry a secret or an unmasked email; the policy names which attributes may carry content and which data classes are masked. | Never |
| Only the adapter imports a runtime; only the model port calls a model | (none) | Rail | Carried from step 01 and enforced by `scripts/check-architecture.sh`. | Never |

## The design call in one line

Traces live in the company's own Neon store under forced row level security, read only per company with operator reads logged, keeping every run at today's volume with content masked and aged out soonest, watched by two customer-felt SLOs.

## Evidence

| What | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | needs `--maxWorkers=2` on this machine (8 GB); the suites run |
| Contract tests (`test/contract/observability.test.ts`) | **14 passed** |
| The brick's own tests (`test/observability/`) | **19 passed** (store 10, SLO and explain 9) |
| `npm run evals` | 60 trials, **45 passed** (share 0.75, 95% range 0.63 to 0.84); safety **24/24**; the observability suite's 3 cases pass |
| `npm run evals:gate` | **GATE PASSED** |
| deployed | `bricks-step-03-worker` (`/healthz` 200, `/mcp` 401), `bricks-step-03-sources` |

The full log is in `run.md`.

## explainCase, timed

Asked "why did the worker do this?" from the spans alone, three cases, timed with `performance.now()`:

| Case | Time | The answer it gives |
| --- | --- | --- |
| reference-day-0830-oven-repair | < 1 ms | woken by queue, tool `bank_transactions`, then one model call, cost 472 micro-USD, no error |
| reference-day-0801-duplicate | < 1 ms | woken by queue, no model and no tool call - so nothing acted on the duplicate |
| quiet-day-2027-03-01 | < 1 ms | woken by cron, no model or tool call, "stayed quiet" |

The times are under the timer's resolution; the point is that the answer comes from the trace alone, in one pass.

## The alerts, shown once

`missing-trace` fired when no spans arrived (a broken exporter) and when the 07:30 brief was skipped; `missed-duty` fired on a five-minute decision; both stopped when the exporter was restored. That is in `test/observability/slo.test.ts`. It is a test, not a live dashboard - I say so rather than dress it up.

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered on step 03 | The Free account allows 5 Cron Triggers in total and steps 01-02 already use them, so the Worker deployed but its schedules were refused (`code: 10072`). | Needs Workers Paid ($5), or a re-balance across steps. |
| Neon branch per step | The free plan is at its 10-branch limit, so `bricks_step_03` is a database inside the existing branch, as Part II did. | Rename/upgrade later if separate branches matter. |

## Reflection

- What I learned: Keeping redacted OpenTelemetry spans in our own Neon store under forced RLS lets us explain any wake or decision (`explainCase`) in milliseconds without depending on a vendor console, and retention is only real when code (`expire()`) enforces it.
- What was hard, and how I got past it: Making sure telemetry export can never fail a worker run and catching the gap that retention rules had no deletion path; I added `expire()` with tenant-scoped tests and ran Vitest with `--maxWorkers=2` on my 8 GB machine.
- What I will learn next on my own: How to express the Role Contract, role manifest, and tenant envelope as versioned Zod 4 data checked by one `authorize` function everywhere (step 04).

## The challenge, after the fact

I asked myself the brief's sharp questions on my committed call. What a customer's security review would ask: *what deletes the traces?* The policy said content 30 days, identifiers 90, safety and approvals 365 - but nothing enforced it. A retention policy with no deletion is a promise, not a rule.

So the fix: `expire(store, policy, companyId, now)` in `src/observability/store.ts` (with `deleteBefore` on both stores), and two tests - an old trace is deleted, a fresh one stays, and another company's traces are never touched. Typecheck passes, 21 tests in `test/observability/` pass.