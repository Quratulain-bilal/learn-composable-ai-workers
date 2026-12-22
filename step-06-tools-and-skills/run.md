# Step 06 run evidence

Run on 22 December 2026, Windows 11, Node v24.18.0.

## 1. The copy and the baseline

Copied from `step-05-the-output-contract`, renamed to `bricks-step-06-<part>`, `compatibilityDate` today.

```
npm ci                    836 packages
npm run typecheck         PASS
```

## 2. Deploy

```
bricks-step-06-worker    https://bricks-step-06-worker.umayaimanshah.workers.dev
bricks-step-06-sources   https://bricks-step-06-sources.umayaimanshah.workers.dev
```

Cron Triggers refused again (the Free account's 5 are used by step 01; neither SUBMITTING.md nor this step's README grades them).

## 3. The brick

```
npx vitest run test/contract/exposures.test.ts        -> 6 passed
npx vitest run test/screens/ test/tools.test.ts test/mcp/ -> 74 passed
npx vitest run --maxWorkers=2                         -> 1350 passed | 3 skipped
npm run evals                                        -> 168 trials, 153 passed
npm run evals:gate                                   -> GATE PASSED
```

## 4. authorize in every handler

`src/tools/execute.ts` calls `authorizeAndRecord` before the door, with the contract generated from the registry (`src/policy/contract.ts`) and the trusted context from the verified session, never from the arguments. A refusal throws the existing `RoleDenied` and is written as a `refused` usage row.

The first full run caught a real bug in this: the contract was generated from the model-visible tools only, so the hidden screen tools were denied and 5 screen tests failed. The contract is now generated from every registered tool (a hidden tool is still callable), and all 1350 tests pass.

## 5. Drift proof

```
# description changed in TOOL_REGISTRY:
IN-PROCESS: DRIFT-PROOF List a month's recorded tran
MCP:        DRIFT-PROOF List a month's recorded tran
      Tests  1 passed (1)
# reverted: 0 markers left
```

## 6. Trace

```
node --experimental-strip-types scripts/make-trace.ts
wrote trace.png (workers-ai: workers-ai/@cf/openai/gpt-oss-120b, groq: groq/qwen/qwen3.8-27b, openai: openai/gpt-4o-mini)
```
