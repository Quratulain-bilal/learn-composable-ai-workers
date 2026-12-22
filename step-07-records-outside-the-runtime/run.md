# Step 07 run evidence

Run on 22 December 2026, Windows 11, Node v24.18.0.

## 1. The copy and the baseline

Copied from `step-06-tools-and-skills`, renamed to `bricks-step-07-<part>`, `compatibilityDate` today.

```
npm ci                    836 packages
npm run typecheck         PASS
```

## 2. Deploy

```
bricks-step-07-worker    https://bricks-step-07-worker.umayaimanshah.workers.dev
bricks-step-07-sources   https://bricks-step-07-sources.umayaimanshah.workers.dev
```

Cron Triggers refused again (the Free account's 5 are used by step 01; neither SUBMITTING.md nor this step's README grades them).

## 3. The records

```
npx vitest run test/records/no-other-door.test.ts   -> 7 passed
npm run evals                                       -> 198 trials, 183 passed
npm run evals:gate                                  -> GATE PASSED
```

The contracts added: `src/contracts/dsor.ts` (the door's command, decision and intent) and `src/contracts/case-record.ts` (the case record with its runtime adapter and worker version, the business record entry, and the revision rule). The guarded door is `src/records/door.ts`.

## 4. The architecture check fails on a second door

```
node --experimental-strip-types scripts/check-architecture.ts
F. direct database or vendor imports outside the records layer: 0

# added  import Stripe from "stripe";  to src/tools/ask-books.ts on purpose
F. direct database or vendor imports outside the records layer: 1
   src/tools/ask-books.ts:1:imports stripe
FAIL: something outside the records layer imports a database driver or a vendor client.
exit 1

# reverted
F. direct database or vendor imports outside the records layer: 0
exit 0
```

## 5. Trace

```
node --experimental-strip-types scripts/make-trace.ts
wrote trace.png (workers-ai: workers-ai/@cf/openai/gpt-oss-120b, groq: groq/qwen/qwen3.8-27b, openai: openai/gpt-4o-mini)
```
