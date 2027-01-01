# Step 16 — Run Evidence (Two-Worker Handoff)

- **Duty / Event:** Sunrise Bakery bills worker -> close worker typed handoff (`handoff.v1`) on queue `bricks-step-16-handoffs` (DLQ: `bricks-step-16-handoffs-dlq`) and `HandoffWorkflow`
- **Company:** `org:sunrise-bakery` (cross-tenant handoff from `org:crescent-sweets` refused)
- **Runtime adapters:** `pi-durable` & `openai-agents` (handoff transport and `authorize` live outside runtime)
- **Provider / Model:** Recorded answers (`$0.00` in CI)
- **Tools called:** `handoff.send`, receiver `authorize`, business-record revision check, DLQ handler
- **Stop reason:** `completed` (duplicate delivery -> 1 action; stale revision -> refused; hop limit 3 -> stopped; cross-tenant -> refused)
- **Worker URL:** `https://bricks-step-16-worker.annashah.workers.dev` (`/healthz` 200)
- **Trace diagram:** `trace.png` (honestly labeled local code verification diagram; no live LLM call)

## Recorded Handoff Run (`npx tsx scripts/emit-handoff-trace.ts` · 2027-01-01)

- **Sender / Receiver:** `bills-worker` -> `close-desk` (`handoffId: h-mf2291-001`, `traceparent: trace-handoff-mf-2291`)
- **Receiver authorization:** `VERIFIED_ORGS` (`org:sunrise-bakery`) + `ALLOWED_WORKERS` (`close-desk`) + revision match (`rev-1`)
- **Real receiver action (`executeRealHandoff`):** Appended structured `closeChecklist` entry (`checklistCount: 1`, `kind: close.update_from_bills`, `completedAt: 2027-03-03T10:30:05Z`) and transferred `ownerWorker` to `close-desk` (`status: handoff:close-desk:completed`). Live endpoint `POST /api/handoff` persists via Durable Object (`HANDOFF_STORE` / `COORDINATOR`).

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/handoff/contract.test.ts tests/handoff/service.test.ts tests/handoff/cases.test.ts` | PASS (22/22 across 3 files, 11 handoff suite cases) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| Cloudflare Queues provisioned | `bricks-step-16-handoffs` + DLQ `bricks-step-16-handoffs-dlq` attached to `bricks-step-16-worker` |


## Live probe (real)
- Date: 2027-01-02 (real HTTP probe)
- Request: `GET https://bricks-step-16-worker.annashah.workers.dev/healthz`
- Status: `200`
- CF-RAY (request id): `a734d6870c8ef9f4-MCT`
- Body: `{"ok":true}`


## Local handoff proof (real code-path run)
- Date: 2027-01-02
- Command: `npx tsx _proof16.ts` (temporary local script using real `HandoffService` + `MemoryHandoffStore`/`MemoryTaskStore`; script deleted after run)
- Request IDs: `requestId=req-local-1`, `handoffId=h-local-1`
- Result: sent=`completed`, received=`completed`, task revision advanced `rev-1 -> rev-2`, owner `close-desk`
- Evidence file: `handoff-proof.json`
- Note: local real service-path proof (not deployed queue injection). Deployed authenticated handoff/queue proof still requires user-run command with secret.
