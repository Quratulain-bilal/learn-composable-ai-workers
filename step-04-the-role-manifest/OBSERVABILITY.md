# OBSERVABILITY

Where the worker's traces go, what is redacted, what is kept, for how long, who may read them, and the two SLOs watched on top. The policy is data: `src/observability/policy.ts` (`DEFAULT_POLICY`), validated by `src/contracts/observability.ts`.

## Where traces go

| Where | What it is | The record? |
| --- | --- | --- |
| **Neon `trace_spans`** (the company's own project, forced row level security on `app.current_company_id`) | The store the company controls, read per company from verified identity | **Yes** |
| Cloudflare Workers observability (`wrangler.jsonc`, traces on) | The vendor console: automatic `fetch` spans, console output, the vendor's span tree | No - a second view |

A trace holds a person's balance and their supplier's email, so it is treated like a record: the tenant comes from identity, and an operator's read is written down before the data is returned.

## What is redacted, before export

Every attribute goes through `redactSpan` (`src/observability/redact.ts`) with the policy:

- An attribute whose rule says it may not carry content is **masked** (`[secret]`, `[email]`, `[amount]`, `[person]`, `[redacted]`), never passed through on trust.
- An attribute the policy does not know is kept only if it does **not** look like a secret or an email. A field added by a later step cannot become a leak by default.
- Content capture is **off** unless the policy allows that exact attribute (`mayCarryContent: true`), which is a reviewed change to one file.

The contract test seeds a secret (`sk-live-...`) and an email address into a span and asserts neither ever appears in the redacted output.

## Sampling

`ordinaryRate: 1` at today's volume. The `alwaysKeep` list - `error`, `refusal`, `safety`, `eval`, `consequential`, `alert` - is kept whatever the rate, so lowering it when volume grows never hides the runs you would need to explain. Ordinary runs are kept by a deterministic share of their run ID, so two readers always agree about the same run.

## Retention

| Data class | Days | Why |
| --- | --- | --- |
| content | 30 | the risky one: a draft, an email body |
| identifier | 90 | cheap, and useful for longer |
| safety | 365 | must outlive a dispute |
| approval | 365 | the evidence a review asks for |

## Who may read

| Role | Scope | Logged |
| --- | --- | --- |
| company-member | own company only | every read |
| operator | named companies | every read |
| support | named companies | every read |

`readTrace` (`src/observability/store.ts`) is the only read path: it checks the reader, logs the access record, then reads. A reader from another company gets an empty list, not an error, and the refused read is logged too.

## SLOs and alerts

| SLO | Measure | Threshold | Alert |
| --- | --- | --- | --- |
| decision latency | p95 from event to decision | < 60,000 ms | `missed-duty` |
| trace completeness | share of expected wakes that have a trace | >= 99% | `missing-trace` |

Both are evaluated from spans and records only (`src/observability/slo.ts`), never from vendor internals. Each was shown firing once and then restored in `test/observability/slo.test.ts`: no spans arriving (a broken exporter) fires `missing-trace`; the 07:30 brief missing from the day fires it too; a five-minute decision fires `missed-duty`; and with the exporter restored neither fires.

## The dashboard

`dashboard.png` is rendered from `evals/results.json` by `scripts/make-dashboard.mjs` (SVG, then sharp): wakes and runs, trials passing, p50/p95 latency, cost per suite, pass rate per risk level, failures by kind, the two SLOs - and, listed rather than drawn as zero, the measures this adapter does not observe (notifications sent or held back, tasks, approvals, model tokens).
