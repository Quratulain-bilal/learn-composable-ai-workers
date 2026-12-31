# PROMPTS.md — Step 18: Earn Autonomy on a Human-Agent Team

Prompts written from the Step 18 brief, in order.

1. **Design call (autonomy ledger and promotion/demotion rules):**
   "Read step-18-earn-autonomy/README.md. My design call is Option A: per-company, per-worker, per-duty, per-action-type rung ledger (`observe`, `recommend`, `draft`, `execute_with_approval`, `execute`). `authorize` enforces `min(ledger, ceiling)` and fails closed to `observe` when missing/unreadable. Promotion is one rung up only by a roster-named person with evidence; demotion is immediate by rule (correction, safety failure, runtime/model/duty change, quiet-day alert). Challenge my call."
   - Rewrite note: none.

2. **Roster, autonomy ledger, service, weekly report, and evals:**
   "Implement `team/ROSTER.yaml`, `autonomy/sunrise-bakery.ledger.yaml`, `src/contracts/roster.ts`, `src/contracts/autonomy.ts`, `src/autonomy/service.ts`, `scripts/weekly-report.ts` (generating `team/weekly/2027-W10.json`), `evals/cases/autonomy/autonomy.yaml` (14 cases), and `tests/autonomy/{autonomy,autonomy-cases}.test.ts`."
   - Rewrite note: added verifier-blocks and verifier-pass-grants-no-authority tests to prove verifier can only block.

3. **Verification and deploy:**
   "Run typecheck, autonomy tests (8/8 + 15/15), architecture check (`--fail`), and deploy `bricks-step-18-worker`."
   - Rewrite note: moved `@openai/agents-openai` out of `src/models/openai-compatible.ts` into `src/runtime/openai-agents/worker.ts` to keep rail 2 clean.
