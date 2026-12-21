# Alerts suite report (step 7)

Run: frozen labels from `fixtures/answer-key/*@v2.yaml`, vitest in the Workers
runtime, no model and no key.
Command: `npx vitest run test/evals/alerts.test.ts`
Result: **13 cases, 15 tests passed** (measured, 2026-12-17).

| Group | Cases | What it proves |
| --- | --- | --- |
| tier | 5 | 21:58 interrupts, 22:01 of the same event is held to 07:00 (both leave at least L to act); quiet hours break when less than L would be left; the same test decides for a non-payroll commitment; a word like URGENT in the message changes nothing; never-mention stays silent. |
| hold | 2 | A held item is released at 07:00 carrying the time it was detected; an item with an `escalate_at` timer goes out at that instant even when no new event arrives. |
| score | 5 | A data-trust ping the key expects is a true positive; an unexpected ping is a named false positive (never hidden); 20 quiet days send nothing; 5 hidden material days are all caught; a 23:00 source-down says nothing that day and one thing at 07:00 the next, with the first day still quiet. |
| pooled | 1 | Across all score cases: precision 8/9, recall 8/8 - reported as counts, never a bare percentage. |

The labels were written before any worker output and are frozen with the key
(v2). Quiet days are the key's: expected interruptions 0 and expected tasks 0.
