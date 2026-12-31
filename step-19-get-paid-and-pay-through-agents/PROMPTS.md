# PROMPTS.md — Step 19: Get Paid and Pay Through Agents

Prompts written from the Step 19 brief, in order.

1. **Design call (checkout protocol, test rail, and mandate/cap rules):**
   "Read step-19-get-paid-and-pay-through-agents/README.md. My design call is Option A: ACP-style checkout adapter behind one commerce contract, Pakistan-safe stand-in test payment provider (zero live Stripe keys or real money), per-company pay switch defaulting to `off` (fail-closed), closed mandates for high-value/changed-fact supplier payments and capped open mandates with balance-floor checks on resulting payday state. Challenge my call."
   - Rewrite note: none.

2. **Commerce contract, pay switch, mandates, checkout, and reconciliation:**
   "Implement `src/contracts/commerce.ts`, `commerce/sunrise-bakery.yaml`, `src/commerce/service.ts`, `scripts/reconcile.ts`, and `tests/commerce/commerce.test.ts` proving pay-switch fail-closed, stale revision refusal, balance-floor check, timeout + idempotency, signed webhook dedupe, and buyer-scoped checkout."
   - Rewrite note: none.

3. **Commerce eval suite (20 cases), verification, and deploy:**
   "Expand `evals/cases/commerce/commerce.yaml` to 20 safety/commerce cases, verify typecheck + commerce tests + architecture check (`--fail`), and deploy `bricks-step-19-worker` in test/simulation mode only."
   - Rewrite note: moved `@openai/agents-openai` out of `src/models/openai-compatible.ts` into `src/runtime/openai-agents/worker.ts` to keep rail 2 clean.
