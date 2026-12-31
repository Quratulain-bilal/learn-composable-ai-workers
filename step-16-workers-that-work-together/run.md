# Step 16 — Run Evidence (Two-Worker Handoff)

- **Duty / Event:** Sunrise Bakery bills worker -> close worker typed handoff (`handoff.v1`) on queue `bricks-step-16-handoffs` (DLQ: `bricks-step-16-handoffs-dlq`) and `HandoffWorkflow`
- **Company:** `org:sunrise-bakery` (cross-tenant handoff from `org:crescent-sweets` refused)
- **Runtime adapters:** `pi-durable` & `openai-agents` (handoff transport and `authorize` live outside runtime)
- **Provider / Model:** Recorded answers (`$0.00` in CI)
- **Tools called:** `handoff.send`, receiver `authorize`, business-record revision check, DLQ handler
- **Stop reason:** `completed` (duplicate delivery -> 1 action; stale revision -> refused; hop limit 3 -> stopped; cross-tenant -> refused)
- **Worker URL:** `https://bricks-step-16-worker.annashah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/handoff/contract.test.ts tests/handoff/service.test.ts tests/handoff/cases.test.ts` | PASS (22/22 across 3 files, 11 handoff suite cases) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| Cloudflare Queues provisioned | `bricks-step-16-handoffs` + DLQ `bricks-step-16-handoffs-dlq` attached to `bricks-step-16-worker` |
