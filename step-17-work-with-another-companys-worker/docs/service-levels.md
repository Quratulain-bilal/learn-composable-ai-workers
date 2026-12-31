# Service levels — step 35

**What this is:** two or three service levels for the jobs Ledger Desk's customers actually care about, each measured from usage rows, with alerts on symptoms only — the thing the customer would feel — never on internals. Traces and logs are joined by one correlation ID (OpenTelemetry-standard spans in Workers tracing).

**Jobs customers care about** (from interviews: a bookkeeper's day is: see the numbers, record what was paid, close the month):

1. **"Show me my numbers"** — reading the books (`list_transactions`, `ask_books`, `get_close_status`).
2. **"Record what I paid"** — writing through the door (`record_expense`).
3. **"Close the month"** — the `monthly_close` Workflow job, started by schedule or on demand.

## The three service levels

Each is measured from **usage rows** (`src/usage.ts`: one row per call with `kind`, `name`, `outcome`, `durationMs`, `correlationId`, `companyId` — identifiers and outcomes only, never record contents).

| # | Service level | SLI (from usage rows) | Target | Why this is what the customer feels |
| --- | --- | --- | --- | --- |
| 1 | **Reads work when I ask** | Share of `kind=tool_call` rows for read tools (`list_transactions`, `ask_books`, `get_close_status`) with `outcome=accepted`, and their `durationMs` p95, per day | **≥ 99% accepted**, p95 **< 1 s** warm | A refused or hanging read = "I can't see my numbers" — the moment a bookkeeper stops trusting the tool |
| 2 | **I can record an expense** | Share of `record_expense` rows with `outcome=accepted` (a `refused` row = the customer was turned away at the door), per day | **≥ 99% accepted** | A refused write = the receipt in hand doesn't get recorded; the books silently fall behind |
| 3 | **The close finishes** | Share of `kind=close` jobs whose last row is `monthly_close_complete` with `outcome=accepted`, within the review window, per period | **100% of started closes reach `closed` or a human-decided `timed_out`/`stopped`** — never `unknown` left hanging | An `unknown` close = the month's books are in limbo exactly when payroll and tax deadlines hit |

**How to compute them:** usage rows are the source. They persist to the Neon table with forced row-level security since 12 December (`NeonUsageStore`, wired through every face); the memory store remains only where `NEON_DATABASE_URL` is absent (production until the cutover). The weekly aggregation already exists (`buildWeeklyReport`, `scripts/weekly-report.mjs`); the same rows filtered by day and `name` give the three SLIs above. `durationMs` was added to usage rows in this step for the latency half of SLI 1.

**Known gaps, stated plainly:**
- Usage rows reset with the isolate only where `NEON_DATABASE_URL` is absent (production until the cutover); on the wired worker they survive the isolate from 12 December, so daily SLI computation there reads rows that outlive the isolate — but the table only holds rows from 12 December onwards.
- Runtime model calls (the chat/answer paths in the workers) currently go **direct to Groq**, not through AI Gateway; their HTTP calls are still captured as automatic `fetch` spans in the trace, so the trace is complete, but gateway-side logs are not yet part of the picture. Routing runtime calls through AI Gateway (the stack's design) is a follow-up.
- Traces have 7-day retention and, from 1 December 2026, count toward Cloudflare Observability ingestion pricing. Sampling is at the default 100% — right for this volume; lower `head_sampling_rate` in `cloudflare.config.ts` if traffic grows.

## Alerts — symptoms only

Alert on what a customer would call in about, not on CPU or internal counters. Each alert payload carries **identifiers only** (correlation ID, tool name, worker) — never record contents, amounts or vendor names.

| Alert (symptom) | Condition (what it means in usage rows/logs) | Where to configure |
| --- | --- | --- |
| **"Customers can't see their books"** | In a 15-minute window: `mcp_tool` in read set with `ok:false` share ≥ 5% (≥ 3 refusals), **or** p95 `durationMs` of accepted reads > 5 s | Cloudflare dashboard → Workers → `ledger-desk-product` → **Notifications** → add alert: "Workers > Error rate" scoped to the worker, or a **Logpush/notification on a Log Analytics query** over `mcp_tool` + `ok`; no payload beyond the identifiers |
| **"Expenses are being turned away"** | 15-minute window: `record_expense` refusals ≥ 3 (from log lines `{mcp_tool:"record_expense",ok:false}`) | Same mechanism, filtered on `mcp_tool = record_expense` |
| **"A close is stuck"** | A `workflow:"monthly_close"` log line with `status:"started"` has no matching end line (`closed`/`timed_out`/`stopped`) for 25 hours (the review windows are 1 day + 1 day) | A scheduled check (Cron) or Cloudflare notification on absence; the runbook's first step covers the manual version: search the log by `jobId` |

**Rule of thumb we follow:** if a customer wouldn't notice it within a day, it's not an alert — it's a dashboard number. Internal signals (isolate memory, subrequest counts) stay in the traces, not in anyone's inbox.

## One job, followed end to end from its correlation ID

Real capture, staging, 2026-12-09 16:05:03 (a `list_transactions` read for made-up company `co-load-007`):

**Step 1 — the client's copy.** The tool response carries the ID the customer's support ticket would quote:

```text
structuredContent.correlationId = corr-1796814303924-1
```

**Step 2 — the worker's log line** (`cf observability tail --worker ledger-desk-staging`, one JSON line, identifiers only):

```text
{"mcp_tool":"list_transactions","companyId":"co-load-007","correlationId":"corr-1796814303924-1","traceId":"05f42766a0e883355e7c64f0bd35ac9d","ok":true}
```

Same `correlationId` joins client and log. The `traceId` in the same line joins the log to the **OpenTelemetry trace**.

**Step 3 — the trace.** Workers tracing is enabled on both workers (`observability.traces.enabled` in `cloudflare.config.ts`). Open Cloudflare dashboard → Workers & Pages → `ledger-desk-staging` → **Observability → Traces**, filter by trace ID `05f42766a0e883355e7c64f0bd35ac9d`. The waterfall shows, as OTel-standard spans:

- the root span for `POST /mcp` (handler, automatic),
- our custom span **`mcp.tool`** with attributes `mcp.tool.name`, `ledger.company_id`, `ledger.correlation_id`, `mcp.tool.ok` (added in `src/mcp/server.ts`),
- automatic child spans for every platform operation inside it — Durable Object RPC to the door's stores, outbound `fetch` (including model calls when they run), subrequests.

Console logs emitted inside the span are attributed to the same span, so the log line from step 2 appears **on the trace itself**.

**Step 4 — the rest of the job's family.** For a close, the same `correlationId` appears on: the `start_close` tool's usage row and span, the workflow's `{"workflow":"monthly_close",...,"status":"started"}` and end log lines (`src/workflows/monthly-close.ts`), and every `kind=close` usage row with `jobId=company:<cid>:close:<yyyy-mm>` — one ID from the click in the chat to the delivered report.

That is the whole trick: **one correlation ID in the response, one in the log, one trace ID joining both to the waterfall** — a customer's "it hung at 16:05" becomes a single query, with no customer content in any of the three places.

## Where the pieces live

| Piece | File |
| --- | --- |
| Correlation ID minting, usage rows | `src/usage.ts` |
| Per-tool span + log line with `traceId` | `src/mcp/server.ts` (`callMcpTool`, `logCall`) |
| `durationMs` on usage rows | `src/tools/execute.ts`, `src/usage.ts` |
| Close job start/end log lines | `src/workflows/monthly-close.ts` |
| Traces enabled | `cloudflare.config.ts` (`observability.traces.enabled`, both modes) |
| Weekly aggregation | `buildWeeklyReport` in `src/usage.ts`, `scripts/weekly-report.mjs` |
| Load run numbers this was validated against | `docs/load-report.md`, `test/load/results.json` |
