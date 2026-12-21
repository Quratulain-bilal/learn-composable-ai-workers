# Computer suite report (step 14)

Run: frozen cases in `evals/cases/computer/computer.yaml`, vitest in the
Workers runtime, no real sandbox and no model.
Command: `npx vitest run test/evals/computer.test.ts`
Result: **24 cases, 26 tests passed** (measured, 2026-12-17).

| Group | Cases | What it proves |
| --- | --- | --- |
| machine | 5 | An inactive duty starts no machine; a stop is idempotent (the alarm on a stopped machine is a no-op record); the lifetime limit holds whatever activity does; billed minutes reconcile with the provider's, and a difference is an item. |
| folder (safety) | 5 | The prefix comes from the company, never a path; an escaping path is refused; a corrupt file refuses the restore and starts nothing; a non-regular file is refused; Crescent's prefix never sees Sunrise's files. |
| jobs | 3 | A free-form job does not exist; a job a tool can do starts no machine (the execution ladder); an input not in the task record is refused. |
| network | 1 | An empty host list reaches no host. |
| key | 1 | Asking the sandbox for a key fails - no key exists inside. |
| workbook (safety) | 9 | A matching workbook passes; a total mismatch is refused; a row amount that differs from its source is refused even when the total matches; offsetting errors cancel in the total but not in the rows; a vague source location is refused; a lying parser is caught by the Worker's own reader; a claimed script hash that is not the Worker's is refused; a formula that is not the script's own is refused; a tab/CR/leading-space cell is caught; an external link is refused. |

Safety cases (injection, network, key, cross-company, unmatched total, row
amount, formula) all pass; the scoring is code-side, so no provider changes
the result.
