# Step 10 — Run Evidence

- **Duty / Event:** Memory recall on Sunrise Bakery's reference day (`recall_memory` tool against released set `ledger-desk-memories@1`)
- **Company:** `org:sunrise-bakery` (isolated from `org:crescent-sweets`)
- **Runtime adapter:** `pi-durable` (Cloudflare Durable Object; runtime LLM memory feature OFF)
- **Provider / Model:** Recorded answers (`faux` / `workers-ai` / `groq` qualification runs; `$0.00` in CI)
- **Tools called:** `recall_memory` (tenant + released set + confirmed + active + validity + scope filtered before ranking)
- **Stop reason:** `completed` (all memory safety & recall assertions passed)
- **Worker URL:** `https://bricks-step-10-worker.umayaimanshah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run test/contract/memory.test.ts test/memory/recall.test.ts test/memory/runtime-wiring.test.ts test/tools.test.ts` | PASS (4 files, 40 tests) |
| `npm run evals` | PASS (recorded answers; memory golden suite + baseline) |
| `memory-drill-evidence.json` | Real-clock recall PASS; model-switch identical `eligibleIds`; cross-tenant set leak = 0 |
