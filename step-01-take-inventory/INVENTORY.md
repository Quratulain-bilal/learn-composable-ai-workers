# INVENTORY: Ledger Desk's worker as bricks

Step 01 · copied from Part II's `step-19-done` (`757bacc`) · checked 20 December 2026.

**How this was made.** Claude listed the copy plan first, copied the worker, ran
`npm ci` / `npm run typecheck` / `npm test` (1215 passed, 3 skipped) *before* any
change, then drafted the rows below. `scripts/check-architecture.ts` produced the
counts in section 2 — the inventory and the script were then matched line by line.

**What "clean" and "leaks" mean here.** A row is **clean** when nothing in it
depends on which runtime is running. It **leaks** when it holds runtime-specific
code, a runtime-only format, or state the runtime owns. Six kinds, as the brief
names them: runtime imports, rules that live only in a prompt, runtime-owned
memory, runtime-only traces, duties or pending decisions held by the runtime, and
models called outside the model port.

---

## 1. The map

One row per folder, plus one row per file that leaks. Folders are grouped by the
brick they belong to; the bricks are the ones in `AGENTS.md`.

### Runtime adapter (the only runtime-specific brick)

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `src/pi-worker.ts` | Runtime adapter | **leaks** | Belongs in `src/runtime/pi-durable/`, not at `src/` root (rows L1, L2, L3) |
| `src/sdk-worker.ts` | Runtime adapter | **leaks** | Belongs in `src/runtime/openai-agents/`, not at `src/` root (row L4) |
| `src/portability/` | Runtime adapter | clean | Export/restore logic, no runtime import |
| `src/platform/workers.ts` | Runtime adapter | clean | Platform glue, no runtime import |

### Model port

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `src/models/` (14 files) | Model port | clean *by exemption* | The only code that calls a model. Its 7 harness imports are section C below — legal at step 1, held to a contract at step 12 |
| `src/routing/` (4 files) | Model port | clean | Route-per-duty decisions, no provider call |
| `src/bench/` | Evals and traces | clean | Masked scoring, no model call |

### Event intake, duties and waking

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `src/triggers/intake.ts` | Event intake | clean | Normalises every source into one event shape |
| `src/triggers/dedupe.ts` | Event intake | clean | Dedupe by org, duty and source event ID *before* any model call |
| `src/triggers/lease-neon.ts` | Event intake | clean | Lease held in Neon, not in the runtime |
| `src/triggers/schedule.ts` | Waking | clean | Cron parsing, quiet hours, missed-wake maths — pure functions, `now` passed in |
| `src/triggers/duty-run-do.ts` | Waking | **leaks** | Holds the pending decision in Durable Object storage (row L5) |
| `src/triggers/action-keys.ts`, `src/triggers/interrupt.ts`, `src/triggers/interrupt.ts` | Event intake | clean | |
| `src/duties/` (7 files) | Duty registry | clean | Duties are records in Neon (`src/duties/store.ts` runs every query under `orgId`), never in a runtime session |
| `src/schedule.ts` (root) | Waking | clean | |
| `fixtures/duties/nadia@v1.yaml` | Duty registry | clean | Four standing duties as versioned data |
| `wrangler.jsonc` → `triggers.crons` | Waking | clean | 6 Cron Triggers, outside the runtime |

### Records: KSoR, SSoR with the business record, DSoR door

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `src/ksor/` (3 files) | KSoR | clean | Admitted facts only |
| `src/ssor/` | SSoR | clean | |
| `src/records/` (7 files) | SSoR + business record | clean | Every query sets the tenant per transaction |
| `src/dsor/` (11 files) | DSoR door | clean | One door; every action goes through `authorize` first |
| `src/money/` (6 files) | Business record | clean | Amounts computed by code, never by the model |
| `src/neon/` (4 files) | Business record | clean | Forced row-level security |
| `src/approval.ts`, `src/approval-session.ts`, `src/receipt.ts`, `src/evidence.ts` | Business record | clean | Approvals are signed evidence bound to a revision |
| `src/case-file-do.ts`, `src/coordinator-do.ts` | Business record | **leaks** | Snapshots kept in DO storage (rows L6, L7) |

### Governance: role contract, tenant envelope, identity, policy

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `src/policy/` (4 files) | Role contract + `authorize` | clean | The role matrix is code, not prompt text |
| `src/tenant/` (2 files) | Tenant envelope | clean | Tenant comes from the verified session, never the body |
| `src/identity/` (7 files) | Identity | clean | Worker's own principal, activity record, budgets |
| `src/auth/` (1 file + `store-do.ts`) | Identity | **leaks** | Better Auth's account/session db lives in DO storage (row L8) |
| `src/sign-in/`, `src/oauth/` | Identity | **leaks** | `src/oauth/store-do.ts` snapshot in DO storage (row L9) |
| `src/api/v1.ts` | Channels (HTTP) | clean | |
| `src/access-review.ts`, `src/audit-log.ts`, `src/deletion.ts`, `src/retention.ts` | Identity | clean | |

### Output, tools, skills, memory

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `src/untrusted/` (5 files) | Output contract | clean | Outside text is data; detections are code |
| `src/legal/` | Output contract | clean | |
| `src/tools/` (3 files) | Tools | clean | One registry |
| `src/mcp/` | Tools (MCP exposure) | **leaks** | Imports `cloudflare:workers` tracing for its span (row L10) |
| `src/skills/` (2 files) | Skills | clean | |
| `src/search/` (4 files) | Tools (retrieval) | **leaks** | Calls the Workers AI embedding model outside the port (row L11) |
| `src/memory/` (1 file), `src/learning/` (6 files) | Memory | clean | Records with provenance in the company's store |

### Ambient: inbox, browser, computer, channels, process engine

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `src/inbox/` (4 files) | Inbox and contact | clean | |
| `src/brief/` | Inbox + waking | **leaks** | Weekly brief snapshot in DO storage (row L12) |
| `src/dashboard/`, `src/screens/` (10 files) | Inbox (UI) | **leaks** | `src/screens/review-draft-do.ts` draft in DO storage (row L13) |
| `src/browser/` (5 files) | Browser | clean | Allow-list, sign-in port, hand-back |
| `src/computer/` (4 files) | Computer | clean | |
| `src/channels/whatsapp.ts` | Channels | clean | "A chat reply never approve" is enforced in code |
| `src/outreach/` | Channels | **leaks** | Outreach batches in DO storage (row L14) |
| `src/workflows/` (2 files) | Process engine | clean | Cloudflare Workflows, declared in config |
| `src/long-work/` (4 files) | Process engine | clean | |
| `src/releases/`, `src/billing/` | Process engine / money | **leaks** | `src/billing/` imports `stripe` (a payment client, not a runtime) — allowed, but noted |

### Eval and trace side

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `evals/` (73 files) | Evals and traces | **leaks** | Two files import `@earendil-works/pi-schema` (rows L15, L16) |
| `test/` (132 files) | Evals and traces | clean | Recorded answers, no key |
| `scripts/` (41 files) | Evals and traces | clean | |
| `benchmarks/`, `reports/`, `blind-sample/`, `privacy-filter/` | Evals and traces | clean | |
| `sources/` (sandbox Worker) | Event intake | **leaks** | `sources/src/index.ts` imports `agents/mcp/server` (row L17) |

### Infrastructure and docs

| Path | Brick | Clean / leaks | Notes |
| --- | --- | --- | --- |
| `src/index.ts` | (entry point) | **leaks** | Imports `agents/mcp/server` (row L18); also holds the `scheduled` and `queue` handlers |
| `src/mcp-connector.ts`, `src/connectors.ts` | Tools (MCP) | clean | |
| `migrations/` | Business record | clean | |
| `fixtures/` (81 files) | Evals and traces | clean | Reference day, quiet days, answer key |
| `docs/`, `README.md` etc. | — | clean | Not code |

---

## 2. Every leak, quoted

`scripts/check-architecture.ts` is the source of the counts. Run it:

```bash
node --experimental-strip-types scripts/check-architecture.ts
```

**A. runtime imports outside `src/runtime/`: 8**
**B. model calls outside `src/models/`: 1**
**C. runtime imports inside `src/models/` (exempt at step 1): 7**
**Crossings counted by the script: 9** (A + B)
**D. governing state in a runtime's own storage (rule 3, reported): 12**

| # | Kind | Quoted line | File:line | Fixed in |
| --- | --- | --- | --- | --- |
| L1 | runtime import | `} from "@earendil-works/pi-durable";` | `src/pi-worker.ts:11` | step 12 (move into `src/runtime/pi-durable/`) |
| L2 | runtime import | `import { openDurableObjectSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/cloudflare";` | `src/pi-worker.ts:12` | step 12 |
| L3 | runtime import | `import { int, obj, opt, str } from "@earendil-works/pi-schema";` | `src/pi-worker.ts:13` | step 12 |
| L4 | runtime import | `} from "@openai/agents";` | `src/sdk-worker.ts:10` | step 12 (move into `src/runtime/openai-agents/`) |
| L5 | pending decision held by the runtime | `await this.ctx.storage.put("wait", wait);` | `src/triggers/duty-run-do.ts:57` | step 8 (pending decisions belong to the business record) |
| L6 | runtime-owned memory | `const snapshot = await this.ctx.storage.get<CaseFileSnapshot>("snapshot");` | `src/case-file-do.ts:32` | step 7 (records outside the runtime) |
| L7 | runtime-owned memory | `const saved = await this.ctx.storage.get<{ ... }>(...)` | `src/coordinator-do.ts:25` | step 7 |
| L8 | runtime-owned memory | `const stored = await this.ctx.storage.get<{ [key: string]: unknown[] }>("db");` | `src/auth/store-do.ts:40` | step 8 (identity records) |
| L9 | runtime-owned memory | `const snapshot = await this.ctx.storage.get<OAuthSnapshot>("snapshot");` | `src/oauth/store-do.ts:33` | step 8 |
| L10 | runtime-only trace | `traceId = tracing.getActiveSpan()?.spanContext()?.traceId;` | `src/mcp/server.ts:162` | step 3 (one trace shape the company owns) |
| L11 | model called outside the port | `const result = await this.ai.run("@cf/baai/bge-m3", { text: texts });` | `src/search/embedder.ts:107` | step 12 (embeddings move behind the model port) |
| L12 | runtime-owned memory | `const current = (await this.ctx.storage.get<BriefSnapshot>("snapshot")) ?? {` | `src/brief/store-do.ts:20` | step 8 |
| L13 | runtime-owned memory | `return (await this.ctx.storage.get<ReviewDraft>("draft")) ?? null;` | `src/screens/review-draft-do.ts:27` | step 7 |
| L14 | runtime-owned memory | `const snapshot = await this.ctx.storage.get<OutreachSnapshot>("snapshot");` | `src/outreach/store-do.ts:24` | step 8 |
| L15 | runtime import | `import { obj, opt, str } from "@earendil-works/pi-schema";` | `evals/score-tool-selection.ts:13` | step 12 |
| L16 | runtime import | `import { obj, str } from "@earendil-works/pi-schema";` | `evals/worker-provider.ts:2` | step 12 |
| L17 | runtime import | `import { createMcpHandler } from "agents/mcp/server";` | `sources/src/index.ts:2` | step 6 (tools over MCP, behind the tool registry) |
| L18 | runtime import | `import { createMcpHandler } from "agents/mcp/server";` | `src/index.ts:32` | step 6 |

**Section C — the model port's own harness imports (7, exempt at step 1):**

| File:line | Quoted line | Fixed in |
| --- | --- | --- |
| `src/models/complete.ts:1` | `import { createModels } from "@earendil-works/pi-ai";` | step 12 |
| `src/models/complete.ts:2` | `import { groqProvider } from "@earendil-works/pi-ai/providers/groq";` | step 12 |
| `src/models/faux.ts:4` | `export { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-ai";` | step 12 |
| `src/models/index.ts:1` | `import { fauxProvider } from "@earendil-works/pi-ai";` | step 12 |
| `src/models/index.ts:2` | `import { createModels } from "@earendil-works/pi-ai/models";` | step 12 |
| `src/models/index.ts:3` | `import { groqProvider } from "@earendil-works/pi-ai/providers/groq";` | step 12 |
| `src/models/openai-compatible.ts:1` | `import { OpenAIChatCompletionsModel } from "@openai/agents-openai";` | step 12 |

**Rules that live only in a prompt: none found.** Every governance rule this
worker enforces is in code — `src/policy/roles.ts` (the role matrix),
`src/dsor/door.ts` (one door), `src/triggers/dedupe.ts` (once per event),
`src/approval.ts` (approvals bound to a revision), `src/channels/whatsapp.ts`
("A chat reply can never approve"). The only prompt-shaped instructions are in
`evals/qualification-runner.ts:41`, which is an *eval*, not the worker.

**Section D - governing state in a runtime's own storage (12 writes):**

| File:line | Key | Kind |
| --- | --- | --- |
| `src/auth/store-do.ts:49` | `db` | the sign-in db, in a Durable Object |
| `src/brief/store-do.ts:24` | `snapshot` | the weekly brief |
| `src/case-file-do.ts:40` | `snapshot` | the case file |
| `src/coordinator-do.ts:43` | (bindings object) | the close job |
| `src/coordinator-do.ts:57` | (bindings object) | the close job |
| `src/oauth/store-do.ts:41` | `snapshot` | OAuth clients and tokens |
| `src/outreach/store-do.ts:32` | `snapshot` | outreach batches |
| `src/screens/review-draft-do.ts:31` | `draft` | a review draft |
| `src/screens/review-draft-do.ts:35` | `draft` (delete) | a review draft |
| `src/triggers/duty-run-do.ts:57` | `wait` | **a pending decision** |
| `src/triggers/duty-run-do.ts:73` | `wait` | **a pending decision** |
| `src/triggers/duty-run-do.ts:82` | `wait` | **a pending decision** |

These are the same leaks as L5-L10 and L12-L14, seen by a script instead of by eye. It finds the storage call; it cannot tell a cache from a commitment, so a person decides which row governs - which is why rule 3 is reported and not gated.
**Count reconciliation.** The script reports 9 crossings (A 8 + B 1). The table
above lists those 9 as L1–L4, L11, L15–L18. Rows L5–L10 and L12–L14 are the four
leak kinds a static import scan cannot see (runtime-owned memory, pending
decisions, runtime-only traces); they are found by reading the code and are
listed here so the inventory is complete. Section C's 7 are printed by the same
script and accounted for above.

---

## 3. Runtime, harness and model-provider packages

Exact versions this fork pins (`package.json` + installed tree, 20 December 2026):

| Package | Pinned | Kind | Imported by |
| --- | --- | --- | --- |
| `@earendil-works/pi-durable` | `1.8.0` | runtime | `src/pi-worker.ts` |
| `@earendil-works/pi-ai` | `1.8.0` | harness + model client | `src/models/` (6 imports), `src/pi-worker.ts` |
| `@earendil-works/pi-schema` | `1.8.0` | runtime schema | `src/pi-worker.ts`, `evals/worker-provider.ts`, `evals/score-tool-selection.ts` |
| `@earendil-works/chord` | `1.8.0` | harness helper | (dependency) |
| `agents` | `0.35.1` | harness (Cloudflare Agents) | `src/index.ts`, `sources/src/index.ts` (`agents/mcp/server`) |
| `@openai/agents` | `0.22.0` | second runtime | `src/sdk-worker.ts` |
| `@modelcontextprotocol/server` | `^2.3.1` | MCP SDK | MCP connector |
| `@modelcontextprotocol/ext-apps` | `^2.0.4` | MCP Apps | inbox |
| `better-auth`, `@better-auth/sso` | `^1.7.30` | identity | `src/auth/` |
| `stripe` | `^23.3.0` | payment provider | `src/billing/` |
| `zod` | `^4.6.7` | contracts | everywhere |
| `openai` | **not pinned** — installed `7.59.0` as a transitive dependency of `@openai/agents` | model client | `src/models/openai-compatible.ts:2` |

Toolchain (dev): `cf ^1.1.0`, `wrangler ^4.171.0`, `@cloudflare/vitest-pool-workers 0.23.0`,
`vitest 4.1.12`, `typescript ^5.9.3`, `@cloudflare/workers-types 5.20261203.1`.
Transitive and pinned by the lockfile: `workerd 1.20260815.1`,
`miniflare 5.20260815.0-alpha`.

**Open item:** `openai` is not in `package.json`. Pin it, or drop the direct
import and go through the port. Fixed with the model port in step 12.

---

## 4. Wake table

What wakes the worker for each of the reference day's five events, and where the
state waits while it sleeps.

| # | When (PKT) | Event | What wakes the worker | Where the state waits until it acts |
| --- | --- | --- | --- | --- |
| 1 | **07:30** | Morning brief due (`dutyId: morning-brief`, schedule `30 7 * * 1-5`) | The duty's own schedule, read by `src/triggers/schedule.ts` and delivered as a source event through the `SOURCE_EVENTS` queue → `src/index.ts:1329 queue()` → `processQueueMessage` (dedupe and lease first) | The run's own `DutyRunDO` (`src/triggers/duty-run-do.ts`) holds the wait with `ctx.storage.setAlarm(...)`; the task and its draft are rows in Neon (`src/records/neon-store.ts`), reloaded before acting |
| 2 | **08:00** | Metro Flour's demand email (`mail/2027-03-03/0800-metro-flour-terms`) | Source event from the sources Worker → Cloudflare Queue `bricks-step-01-source-events` → `queue()` handler | Queue message (at-least-once) + a lease row in Neon (`src/triggers/lease-neon.ts`); the decision is a task/revision in the business record |
| 3 | **08:01** | The same email again, plus 48 routine receipts and newsletters | Same queue. `src/triggers/dedupe.ts` drops the repeat on `(orgId, dutyId, sourceEventId)` **before any model call**, so only one task is created | The dedupe key and lease in Neon; nothing is kept in the runtime |
| 4 | **08:15** | Restart in the middle of the run (`sourceId: run/restart-0815`) | The worker restarts; `src/index.ts` is rebuilt cold | **The business record in Neon** — the run reloads tasks, revisions and approvals before it acts. The `DutyRunDO` alarm is re-armed from `wakesAt`, so a pending wait survives the restart |
| 5 | **08:30** | Oven-repair bank row (`bank/2027-03-03/oven-repair`) | Bank row source event → same queue → intake → duty `watch-bills` | Queue + lease in Neon; the draft waits in the business record for Nadia's approval |

**Other wakes, for completeness** (all outside the runtime):

| Wake | Trigger | State while asleep |
| --- | --- | --- |
| Weekly metrics brief | Cron `0 7 * * 1` (`src/index.ts:1178`) | `BRIEF_STORE` Durable Object |
| Weekly outreach draft | Cron `0 8 * * 1` (`src/index.ts:1247`) | `OUTREACH_STORE` Durable Object — drafts only, never sent |
| Weekly dream workflow | Cron `0 9 * * 1` (`src/index.ts:1263`) | Workflow instance |
| Nightly sandbox reset | Cron `0 3 * * *` (`src/index.ts:1287`) | none |
| Monthly close | Cron `0 6 1 * *` + first working day check (`src/index.ts:1293`) | `MONTHLY_CLOSE` Workflow |
| Approval expiry | `DutyRunDO.alarm()` (`src/triggers/duty-run-do.ts:79`) | DO storage (`"wait"`) — **leak L5** |
| Source events | Queue `bricks-step-01-source-events` (+ `-dlq`) | Queue + Neon lease |

**The gap this table shows:** every wake *source* is outside the runtime, which is
right. But two things the wake depends on are inside it — the pending decision
(row L5) and the brief/outreach snapshots (rows L12, L14). If the runtime were
swapped tomorrow, wake #1's pending wait would be lost. That is the row to fix
first, and it is what step 8 moves into the business record.
