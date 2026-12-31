# PROMPTS.md — Step 15: The Factory — Another Industry

Prompts written from the Step 15 brief, in order.

1. **Design call (second industry and worker scope):**
   "Read step-15-the-factory-another-industry/README.md and docs/factory-case-pack.md. My design call is Option A (fallback case pack): Shifa Physio Billing Desk (physiotherapy clinic billing — claims due 3rd, remittance matching, short-payment flags; draft-only, never sends claims or writes off short payments; clinical notes forbidden to outside providers). Challenge my choice."
   - Rewrite note: none.

2. **Second worker assembly and shared-brick findings (B1–B6):**
   "Create `INDUSTRY.md`, integrate Zeeshan Shah's assembly artifacts (`manifests/shifa-physio-billing@1.yaml`, `manifests/contracts/shifa-physio-billing@1.0.0.yaml`, `duties/submit-panel-claims@v1.yaml`, `duties/match-remittances@v1.yaml`, `skills/clinic-claims-triage/SKILL.md`, `evals/cases/shifa-physio/*`, `ASSEMBLY.md`, `SAFETY_CHECK.md`), and fix shared-brick findings B1–B5 (`workerFor`, output schema registration, eval runner suite list, clinical-notes data class, generalized duty test)."
   - Rewrite note: fixed B5 duty registry test after adding Shifa duties broke the old hardcoded 2-duty assertion.

3. **Reuse measurement, scorecard rows, and deploy:**
   "Add `scripts/measure-reuse.ts` to generate `REUSE.md` from actual file counts with hours/cost vs Ledger Desk and B1–B6 status, extend `scripts/make-scorecard.ts` with Shifa Physio rows, verify typecheck + tests + architecture check, and deploy `bricks-step-15-worker`."
   - Rewrite note: none.
