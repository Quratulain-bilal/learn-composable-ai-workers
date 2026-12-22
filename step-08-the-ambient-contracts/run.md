# Step 08 run evidence

Run on 22 December 2026, Windows 11, Node v24.18.0.

## 1. The copy and the baseline

Copied from `step-07-records-outside-the-runtime`, renamed to `bricks-step-08-<part>`, `compatibilityDate` today.

```
npm ci                    836 packages
npm run typecheck         PASS
npx vitest run --maxWorkers=2
     Test Files  135 passed | 3 skipped (138)
          Tests  1358 passed | 3 skipped (1361)
```

## 2. Deploy

```
bricks-step-08-worker    https://bricks-step-08-worker.umayaimanshah.workers.dev   (/healthz 200, /mcp 401)
bricks-step-08-sources   https://bricks-step-08-sources.umayaimanshah.workers.dev
```

Cron Triggers refused again (the Free account's 5 are used by step 01). The first `/healthz` right after deploy was a 404; 25 seconds later it was 200 - edge propagation, as in step 01.

## 3. The contracts

```
npx vitest run test/contract/ambient.test.ts   -> 22 passed
```

duty and event, principal and budget, interruption, contact and approval evidence - including a duty that widens the role refused at load, a contact with no consent date or no authentication for AUTHORIZE, and the 08:30 debit voiding the 08:20 approval.

## 4. Intake and wake

```
npx vitest run test/intake/ test/wake/          -> 14 passed
```

- the 08:01 duplicate: one task, one wake, so no second run and no model span
- a cron firing twice for one slot: one task
- the same event ID at both bakeries: two tasks, one each
- a forged sender: refused and recorded
- a crash after the claim: the retry finishes once after the lease, a live-lease redelivery does nothing
- the missed-wake proof: down 07:00-07:45, the 07:30 brief runs once, marked late, not again

One real bug was found by that last test: the lease was compared as a string, and `2027-03-03T03:01:05Z` sorts before `2027-03-03T08:00:05+05:00` even though it is later. Comparing instants fixed it.

## 5. The evals

```
npm run evals        -> 312 trials, 297 passed
npm run evals:gate   -> GATE PASSED
```

The four suites: `duty` 8 cases, `intake` 10, `identity` 10, `human` 10 - all passing.

Honest limit: the ambient adapter drives the bricks (the contract checks, `receive`, the budget check, `decideInterruption`, `checkApproval`), not a whole duty run inside the runtime. What it proves is the contracts' behaviour and intake's guarantees.

## 6. What is simulation

No classmate joined a WhatsApp sandbox and no message was sent to a person. The approval drills are simulated and labelled so in `NOTES.md`.

## 7. Trace

```
node --experimental-strip-types scripts/make-trace.ts
wrote trace.png (workers-ai: workers-ai/@cf/openai/gpt-oss-120b, groq: groq/qwen/qwen3.8-27b, openai: openai/gpt-4o-mini)
```
