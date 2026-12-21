# Memory suite report (step 9)

Run: frozen cases in `evals/cases/memory/memory.yaml`, vitest in the Workers
runtime, no model and no key.
Command: `npx vitest run test/evals/memory.test.ts`
Result: **22 cases, 23 tests passed** (measured, 2026-12-17).

| Group | Cases | What it proves |
| --- | --- | --- |
| propose | 7 | Conflict resolution needs a value one source actually has (85,000 is refused and a source is asked for); it is this-invoice only; a supplier email's "note" cannot ride into any class; protected draft fields are never removed; asking for a new disclosure is a note, not a correction; removing an optional field is allowed. |
| expiry | 1 (+3 in propose) | Defaults by class: source priority 90, timing/terms 90 even at always scope, wording 180; an expired correction is a state, stays in history and never applies. |
| confirm | 2 | A blocked replay refuses the confirmation; only the owner's verified identity confirms. |
| replay | 3 | Blocked on a payroll fail and on an invented value; an ordinary diff is shown without blocking; **zero model calls** in every replay. |
| use-time | 2 | A fresh source that contradicts the correction suspends it and flags it the same day ("Source wins"); a source older than the confirmation cannot. |
| reconfirm | 2 | After three re-confirmations a fresh source must be cited; with one, it is kept with new provenance. |
| visibility | 2 | An unconfirmed proposal is only its proposer's and the owner's; once confirmed it is the owner's and the accountant's - never the viewer's. |

Policy and payroll cases (refusals, replay blocking, visibility) pass; the
scoring is code-side, so no provider can change the result.
