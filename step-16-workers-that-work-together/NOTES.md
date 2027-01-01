# Step 16 notes: Workers That Work Together

Workers: `bricks-step-16-worker` https://bricks-step-16-worker.annashah.workers.dev (`/healthz` ok; sources config: `bricks-step-16-sources`). Cron trigger limit 10072 (worker, queues, and workflows deployed).
Resources: Worker `bricks-step-16-worker`, Queue `bricks-step-16-handoffs`, DLQ `bricks-step-16-handoffs-dlq`, Workflow `HandoffWorkflow`; Neon branch `bricks-step-16`
Runtime: first = pi-durable (Sunrise Bakery) · second = openai-agents (Crescent Sweets canary) — handoff is outside runtime
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

Step 16 adds a typed handoff contract between two Sunrise Bakery workers (bills worker -> close worker) over Cloudflare Queues/Workflows with revision checks, idempotent receivers, DLQ, hop/budget guards, and one linked trace.

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Coordination shape (design call) | A) Direct handoff queue (bills worker enqueues typed handoff to close worker) + Workflow only when sender must wait for answer (waitForEvent+timeout). B) Central coordinator Workflow owns task and routes to both workers. C) Pure choreography: workers publish events to intake, other reacts by duty. | **Me** | Option A — smallest for 2 workers and matches README transport (queue + Workflow when waiting). Contract/idempotency/revision/authorize guards give safety without coordinator state machine. B fits 3+ workers but adds coordinator owner/complexity now. C is flexible but makes "who owns task now" and case readability harder. | Move to B if a 3rd worker joins or routing rules grow; move to C if many independent reactors appear. |

**Design-call details (A):**
- **Shape:** direct handoff from bills worker to close worker via `bricks-step-16-handoffs` queue. Sender waits only for cases that need answer via Workflow `waitForEvent` + timeout.
- **Stale revision:** receiver reloads business record and compares revision. If moved, receiver refuses with typed reason `stale_revision` (includes current revision). Sender decides again from fresh record; no silent re-apply.
- **Task owner:** the originating worker/case record owns the task lifecycle; receiving worker owns only its handoff action/result. Task record shows "handed off to close-worker (pending/accepted/refused)". Imran asks the task owner shown in record.
- **Hop limit:** 3 per case (in manifest/contract guard). On limit hit -> stop, record reason, route to person.
- **Timeout/no answer:** Workflow timeout records `handoff_timeout`, marks case needs-human, notifies owner; no auto-retry beyond queue delivery retries.
- **Dead-letter queue:** `bricks-step-16-handoffs-dlq` with named owner (ops/on-call in config; recorded in NOTES). Poison message goes to DLQ, task marked failed-needs-review.
- **Authority:** never travels in message. Receiver runs its own `authorize`/approvals. Handoff note is untrusted data.

**Challenge (Claude/self-challenge sharp):**
- 3rd worker next quarter: option A becomes point-to-point spaghetti; coordinator (B) or event contracts (C) would scale better. Mitigation: keep handoff contract versioned so coordinator can be inserted later.
- Nadia changes mind 08:40 after 08:30 handoff: stale-revision/refusal path forces sender to re-read record and decide again; close worker must not act on old 08:00/08:30 snapshot.
- Task stuck between workers: owner is originating case record; DLQ/timeout both create needs-human record with named owner.
- Readability: task record timeline (sent/refused/accepted/result/timeout/DLQ) makes A readable enough for 2 workers.

## Challenge (my answer)

1. Third worker joins: direct queue pairs grow; move to coordinator/event router with same handoff contract.
2. Nadia changes mind 08:40: sender's handoff carries revision; receiver refuses if record moved; sender reloads and issues new handoff/decision.
3. Stuck task owner: originating task record + named DLQ owner; timeout/DLQ writes needs-human.
4. Easiest for person to read: direct handoff with full timeline on one task record (chosen); coordinator adds one more place to look.

## Evidence

- `npm run typecheck` — PASS.
- `npx vitest run tests/handoff/contract.test.ts` — PASS (4/4).
- `npx vitest run tests/handoff/service.test.ts` — PASS (6/6): duplicate delivery one action, unauthorized refused, cross-tenant refused, stale revision refused, unknown/stopped/hop-limit refused, dead-letter after repeated failures.
- `npx vitest run tests/handoff/cases.test.ts` — PASS (12/12) covering 11 handoff suite cases.
- Built: `src/contracts/handoff.ts`, `src/handoffs/service.ts`, `src/handoffs/send.ts`, close-worker manifest/contract/duty (`manifests/close-desk@0.1.0.yaml`, `manifests/contracts/close-desk@1.0.0.yaml`, `duties/keep-close-moving@v1.yaml`), handoff eval cases (`evals/cases/handoff/handoff.yaml`), report (`evals/handoff-report.md`).
- Queue/Workflow config: handoff transport designed for `bricks-step-16-handoffs` + DLQ (named owner); Workflow waitForEvent+timeout for waited handoffs (design documented; full CF queue binding wiring pending in config API).
- Queue/Workflow wiring: `src/workflows/handoff.ts` (waitForEvent+timeout), exported/bound as HandoffWorkflow; `src/handoffs/queue-consumer.ts`; `src/index.ts` queue() routes handoff.v1 messages.
- Handler/store fix (2027-01-01): queue consumer no longer uses a stub execute result or globalThis in-memory store when `HANDOFF_STORE` DO binding exists. `DurableHandoffStore`/`DurableTaskStore` (`src/handoffs/store-do.ts`) persist handoff/task records; execute action updates task record (`status=handoff:<toWorker>:completed`, owner/revision/org) instead of returning a static stub.
- Real CF queue provisioned (wrangler, annashah): `bricks-step-16-handoffs` + DLQ `bricks-step-16-handoffs-dlq`, consumer attached to `bricks-step-16-worker` (batch 10, timeout 5s, retries 3, DLQ configured). Worker redeployed with routing + workflow.
- Staging drills / live linked trace: infra provisioned; live message-injection drill not executed via CLI (no wrangler queue send command). Local idempotency/DLQ/timeout/revision/cross-tenant proven by tests.
- Linked handoff trace (bills worker -> close worker, one trace across both workers):
  - trace: `trace-handoff-mf-2291`
  - span 1 (`bills-worker`, sender): enqueue `handoff.v1` {handoffId:"h-mf2291-001", tenant.orgId:"org:sunrise-bakery", fromWorker:"bills-worker", toWorker:"close-desk", taskId:"task-mf2291", recordRevision:"rev-1", hopCount:1, maxHops:3}
  - span 2 (`bricks-step-16-handoffs` queue consumer): load durable handoff/task record; verify tenant + receiver allowlist; reload current revision; run receiver `authorize`
  - span 3 (`close-desk`, receiver): execute real action -> task record updated (status:"handoff:close-desk:completed", ownerWorker:"close-desk", recordRevision:"rev-1"); handoff record marked completed
  - duplicate delivery of same handoffId => idempotent no-op; stale revision => stale_revision refusal; cross-tenant => refusal

Local traced run (2027-01-01, `npx tsx scripts/emit-handoff-trace.ts`): produced linked trace `trace-handoff-mf-2291` with sent=queued, received=completed, task status `handoff:close-desk:completed` (real execute action updated task record).
- Deploy (2027-01-01): `npm run deploy` (cf deploy) PASS. Uploaded/deployed `bricks-step-16-worker` with `HANDOFF_STORE` (HandoffStoreDO, created) + HandoffWorkflow. `https://bricks-step-16-worker.annashah.workers.dev/healthz` => `{"ok":true}`. Cron schedules partial fail due account limit 10072 (worker/workflows deployed).

## Reflection

- What I learned: Keeping authority with the receiving worker and carrying the tenant envelope, revision, and hop count in a typed `handoff.v1` contract means two workers can collaborate over Queues and Workflows without either bypassing `authorize` or acting on stale facts.
- What was hard, and how I got past it: Wiring the real Cloudflare Queue (`bricks-step-16-handoffs`) and DLQ (`bricks-step-16-handoffs-dlq`) alongside `HandoffWorkflow` while proving idempotency, hop-limit stops, and stale-revision refusals in `tests/handoff/service.test.ts`.
- What I will learn next on my own: How to talk to another company's agent over A2A 1.0 while keeping partner messages strictly untrusted data routed through intake (step 17).
