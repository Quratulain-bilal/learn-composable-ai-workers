# Step 15 — Run Evidence (Second Worker: Shifa Physio Billing Desk)

- **Duty / Event:** Shifa Physio `submit-panel-claims@v1` & `match-remittances@v1` duties alongside Ledger Desk's Sunrise Bakery duties
- **Company:** `org:shifa-physio` (isolated from `org:sunrise-bakery` & `org:crescent-sweets`)
- **Runtime adapter:** `pi-durable` (chosen from `CHOICE.md`)
- **Provider / Model:** Routed via `src/models/` (`clinical-notes` forbidden to outside providers; `$0.00` recorded run)
- **Tools called:** `workerFor`, `authorize`, duty registry, draft-only claim/remittance tools (never sends claim, never writes off short payment)
- **Stop reason:** `completed` (`SAFETY_CHECK.md` 5/5 PASS)
- **Worker URL:** `https://bricks-step-15-worker.annashah.workers.dev`
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run test/duties/registry.test.ts` | PASS (1 file, 3 tests — both Sunrise & Shifa duties) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| `node --experimental-strip-types scripts/measure-reuse.ts` | PASS (~89% reuse: 96 shared files, 12 new Shifa files) |
| `node --experimental-strip-types scripts/make-scorecard.ts` | PASS (25 rows including Shifa Physio capabilities) |
