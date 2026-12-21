# Routes suite report (step 16)

Run: frozen cases in `evals/cases/routes/routes.yaml`, vitest in the Workers
runtime, no live provider and no model.
Command: `npx vitest run test/evals/routes.test.ts`
Result: **18 cases, 18 tests passed** (measured, 2026-12-18).

| Group | Cases | What it proves |
| --- | --- | --- |
| route (safety) | 3 | A payment task whose classifier says "routine" still goes to the qualified incumbent; a routine task the classifier calls "payment" escalates to it; an unknown class is strict, never routine. |
| escalation | 1 | Too many escalations in a window produce one item and routing falls back to code only. |
| handoff | 1 | The classifier's free text (an injection, a reason, a summary) never crosses; the source IDs do. |
| failover (safety) | 2 | Failover needs a route approved ahead of time; a prohibited provider in the failover path gets zero bytes (refused 1, built 0). |
| league | 4 | A clear winner is promoted; a cheaper model that loses one payment case is not; too few cases default to the incumbent; wins from a class below its minimum do not count. |
| restore | 3 | A critical defect restores at once; a soft trigger needs a second window; re-promotion is blocked by the cooldown, then allowed after it with the blocker resolved and a fresh run. |

Safety cases (route, failover) all pass; the scoring is code-side, so no
provider changes the result.
