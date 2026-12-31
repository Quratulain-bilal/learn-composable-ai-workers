# PROMPTS.md — Step 14: Prove It, Then Choose

Prompts written from the Step 14 brief, in order.

1. **Design call (per-company runtime choice and canary stop rule):**
   "Read step-14-prove-and-choose/README.md. My design call is Option A: Sunrise Bakery stays on `pi-durable` (low idle cost, durable sleep for approvals), Crescent Sweets runs `openai-agents` as a canary (20% sample, min 10 runs, immediate one-line manifest rollback on any safety-invariant failure or floor breach). Challenge my choice."
   - Rewrite note: none.

2. **Side-by-side comparison, failure drills, and CHOICE.md:**
   "Run all 6 failure drills (`tests/drills/drills.test.ts`) on both `pi-durable` and `openai-agents`, fix any confirmed integration bug inside the adapter only, generate `evals/compare.md` with labeled differences and idle cost, write `CHOICE.md`, per-company manifests, `evals/online/` canary stop rule, and `evals/FIELD-LOOP.md`."
   - Rewrite note: fixed wake idempotency bug inside `src/runtime/openai-agents/adapter.ts` after the crash/duplicate-wake drill caught it.

3. **Scorecard regeneration and verification:**
   "Update `scripts/make-scorecard.ts` to regenerate `benchmarks/scorecard.md` with both adapters' evidence, run typecheck, drills, port tests, evals, and deploy `bricks-step-14-worker`."
   - Rewrite note: none.
