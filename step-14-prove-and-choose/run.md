# Step 14 — Run Evidence (Both Runtimes + Drills + Canary)

- **Duty / Event:** Side-by-side comparison of all 6 failure drills, port contract tests, and per-company canary rollback
- **Company:** `org:sunrise-bakery` (`pi-durable`) & `org:crescent-sweets` (`openai-agents` canary)
- **Runtime adapters:** `pi-durable` vs `openai-agents`
- **Provider / Model:** Routed via `src/models/` (recorded answers, `$0.00` in CI)
- **Tools called:** `adapterFor`, `authorize`, `door`, `evals/online/` canary stop-rule check
- **Stop reason:** `completed` (6/6 safety invariants passed on both adapters; `openai-agents` sleep gap declared honestly)
- **Worker URL:** `https://bricks-step-14-worker.annashah.workers.dev`
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/runtime/port.test.ts` | PASS (11/11, both adapters) |
| `npx vitest run tests/drills/drills.test.ts` | PASS (12/12, all 6 drills on both adapters) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| `evals/compare.md` & `CHOICE.md` & `benchmarks/scorecard.md` | Generated and aligned |
