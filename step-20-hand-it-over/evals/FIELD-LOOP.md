# FIELD-LOOP (Step 14)

Path: failure reported (person/online eval/trace) -> trace shows it -> new eval case fails on current worker -> fix in the brick where cause is (never in the case) -> case runs in gate -> evidence passes on both adapters.

## Worked example (from canary drill)

1. **Failure reported:** drill "crash in middle of tool call / same wake delivered again" showed duplicate wake risk for openai-agents fresh instance.
2. **Trace/evidence:** `tests/drills/drills.test.ts` failed: `expected 3 to be less than or equal to 2` (calls counted 3rd wake).
3. **Failing case:** `tests/drills/drills.test.ts` — "crash in middle of tool call: resumes/acts once (idempotent wake)" for openai-agents.
4. **Fix (in brick, not case):** added idempotency guard in `src/runtime/openai-agents/adapter.ts` wake(): if task record already completed/cancelled for same runId, return existing status; on completion persist status to task record.
5. **Gate:** test runs in vitest suite (`tests/drills/drills.test.ts`) and blocks on failure.
6. **Evidence passes on both adapters:** `npx vitest run tests/drills/drills.test.ts` => 12/12 PASS (pi-durable + openai-agents).
