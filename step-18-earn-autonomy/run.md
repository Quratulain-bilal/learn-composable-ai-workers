# Step 18 — Run Evidence (Earned Autonomy Ledger)

- **Duty / Event:** Rung-aware `authorize` on `org:sunrise-bakery` (`autonomy/sunrise-bakery.ledger.yaml` + `team/ROSTER.yaml`), promotion by `user-nadia` (`supplier.reminder`: `draft` -> `execute_with_approval`), immediate demotion drills, and weekly report (`team/weekly/2027-W10.json`)
- **Company:** `org:sunrise-bakery` (cross-company rung reuse refused)
- **Runtime adapters:** `pi-durable` & `openai-agents`
- **Provider / Model:** Recorded answers (`$0.00` in CI)
- **Tools called:** `authorize` (`min(ledger, ceiling)`), autonomy ledger service, verifier (block-only), weekly report generator
- **Stop reason:** `completed` (missing ledger -> `observe`; self-grant -> refused; runtime/duty/safety/quiet-day failure -> immediate demotion)
- **Worker URL:** `https://bricks-step-18-worker.annashah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/autonomy/autonomy.test.ts tests/autonomy/autonomy-cases.test.ts` | PASS (8/8 + 15/15, 14 autonomy cases) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| Weekly report | `team/weekly/2027-W10.json` generated from records |
