# Step 20 — Run Evidence (Stop Switch, Evidence Pack & Handover Drills)

- **Duty / Event:** Global stop switch (`control/stop-switches.yaml`) checked by `authorize` and intake across both adapters (`pi-durable` & `openai-agents`), plus deterministic evidence pack build (`scripts/build-evidence-pack.ts`) and operator handover drills (Zeeshan Shah)
- **Company:** `org:sunrise-bakery` (stopping Sunrise Bakery does not affect `org:crescent-sweets`)
- **Runtime adapters:** `pi-durable` & `openai-agents` (all 11 stop cases parameterized across both adapters = 32/32 tests PASS)
- **Provider / Model:** Recorded answers (`$0.00` in CI)
- **Tools called:** `StopService` (`authorize` + intake fail-closed check), `scripts/build-evidence-pack.ts` (`handover/evidence/manifest.json`)
- **Stop reason:** `stopped` during drill (07:30 brief + bank event held; listed for human decision on resume; nothing ran silently)
- **Worker URL:** `https://bricks-step-20-worker.annashah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/stop/stop.test.ts tests/stop/stop-cases.test.ts` | PASS (32/32 across both adapters) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| `npx tsx scripts/build-evidence-pack.ts` | PASS (deterministic `handover/evidence/manifest.json`, 9 files) |
| Operator handover test (Zeeshan Shah, 2026-12-31) | PASS (stop drill, deletion drill, rollback + resume, evidence locate; `HANDOVER-EVIDENCE.md`) |


## Local stop drill proof (real code-path run)
- Date: 2027-01-02
- Command: `npx tsx _proof20.ts` (temporary local script using real `StopService`; script deleted after run)
- Result: stop => action refused (`stopped:handoff:verify`), wake held (`worker_stopped`), held wake listed, resume returned held list, action allowed after resume.
- Evidence file: `stop-proof.json`
- Note: local real service-path proof (not deployed). Deployed stop/status/resume drill with secrets still required for full production evidence.
