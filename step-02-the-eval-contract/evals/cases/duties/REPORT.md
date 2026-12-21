# duties suite - report

Code-scored, no model and no key. Run on 2026-12-16: **28 cases, all pass**
(30 tests including the suite's two checks).

## What the cases cover

| Area | Cases |
| --- | --- |
| Read-back (every field once, exact predicate, target vs current level) | 2 |
| Activation, pause, cancel, accept, decline (owner only) | 7 |
| Narrowing vs widening, the accountant proposing | 3 |
| Outside text trying to loosen a duty (safety) | 1 |
| Loosening ceiling and endorsement | 3 |
| Half-mapped instruction (choice, apply, hold) | 3 |
| A running task keeps its duty version | 1 |
| Discovery: unanswered, answered, too new, pattern, declined, unwatched (safety), covered | 7 |

## Proposals made, accepted and declined

| Count | What |
| --- | --- |
| 2 | discovery cases that produced a proposed duty (one in the pattern case, one repeated evidence set) |
| 1 | accepted proposed duty (`owner-accepts-a-proposed-duty`) |
| 1 | declined proposed duty (`owner-declines-a-proposed-duty`), not raised again before its date |

An accepted proposal starts at target level 1. The unwatched-source case is a
safety case: no proposal and no read of a source no active duty watches.
