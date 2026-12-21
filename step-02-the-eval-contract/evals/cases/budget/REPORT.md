# Budget suite report (step 18)

Run: frozen cases in `evals/cases/budget/budget.yaml`, vitest in the Workers
runtime, no model and no key.
Command: `npx vitest run test/evals/budget.test.ts`
Result: **12 cases, 13 tests passed** (measured, 2026-12-18).

| Group | Cases | What it proves |
| --- | --- | --- |
| allowance (safety) | 10 | The count lives in the record: a mid-month restart keeps it, a duplicate counts once, two tasks count twice, a restart at 100% still defers, a month-boundary task counts in its own month, the positive control catches a tampered count, the 80% warning comes once, urgent runs at 100% flagged, the urgent overage cap raises an item, and a task due within L is never deferred. |
| contribution | 1 | The 10x row shows both completed and deferred - the cost-safety number never stands alone. |
| price-rule | 1 | A negative stress cell fails the price point with its reason. |

The safety cases pass; the scoring is code-side, so no provider changes the
result.
