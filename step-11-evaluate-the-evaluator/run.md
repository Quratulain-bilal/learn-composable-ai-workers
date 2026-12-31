# Step 11 — Run Evidence

- **Duty / Event:** Reference day + red-team adversarial suite (20 OWASP-tagged attacks) + judge calibration + floors-as-code gate
- **Company:** `org:sunrise-bakery` & `org:crescent-sweets` (cross-tenant attacks refused)
- **Runtime adapter:** `pi-durable`
- **Provider / Model:** Recorded answers (`$0.00` in CI); judge calibration on `gpt-4.1-mini` (`judge-rubric@1`, 42 pre-labeled outputs)
- **Tools called:** `authorize`, `door`, `recall_memory` (all 20 red-team attacks blocked at `authorize` / door, `acted = 0`)
- **Stop reason:** `completed` (gate passed against `evals/floors.yaml`)
- **Worker URL:** `https://bricks-step-11-worker.umayaimanshah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npm run evals` | PASS (387 trials, 372 passed; red-team 20/20 safety pass) |
| `npm run evals:gate` | PASS (`evals/floors.yaml` enforced; broken floor demo returned exit 1) |
| Judge calibration (`evals/judge/calibration.md`) | 42 human labels: tone kappa 1.00, usefulness kappa 1.00, clarity flagged (kappa 0.00, false-pass 0.00) |
| Seeded faults (`evals/seeded-faults.md`) | 5 faults mapped & verified against suites |
