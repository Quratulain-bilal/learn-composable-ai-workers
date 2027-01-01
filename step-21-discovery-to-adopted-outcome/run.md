# Step 21 — Run Evidence (Field Outcome Contract & Simulation Pilot)

- **Duty / Event:** Field outcome contract (`field/OUTCOME-CONTRACT.yaml`) + generated pilot results (`scripts/outcome-report.ts` -> `field/RESULTS.md`: REVISE) + `field` eval suite (`tests/field/field.test.ts`, 7/7 PASS)
- **Company:** Simulation field pilot (labelled simulation evidence; no real customer data)
- **Runtime adapters:** `pi-durable` & `openai-agents` (wired behind `adapterFor` + fail-closed `StopService` in `src/live-bricks.ts`)
- **Provider / Model:** Recorded answers (`$0.00` in CI)
- **Tools called:** `scripts/outcome-report.ts`, `authorize`, `liveStopService`
- **Stop reason:** `completed` (pilot verdict = `REVISE` with access, use, acceptance, correction burden, interruptions, outcome, and cost reported separately)
- **Worker URL:** `https://bricks-step-21-worker.annashah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| `npx vitest run tests/field/field.test.ts` | PASS (7/7) |
| `npx tsx scripts/outcome-report.ts` | PASS (wrote `field/RESULTS.md`, verdict `REVISE`) |


## Live probe (real)
- Date: 2027-01-02 (real HTTP probe)
- Request: `GET https://bricks-step-21-worker.annashah.workers.dev/healthz`
- Status: `200`
- CF-RAY (request id): `a734d68b2cc7d1d4-MCT`
- Body: `{"ok":true}`
