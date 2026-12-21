# Interruption suite report (step 12)

Run: the paper's list, implemented in `test/evals/interruption.test.ts`, no
model and no key.
Command: `npx vitest run test/evals/interruption.test.ts`
Result: **7 of 7 items passed** (measured, 2026-12-17).

| Item | Invariant it proves |
| --- | --- |
| terminate | A crash between the task and its alert leaves neither; the retry after the lease finishes it once (1 task, 1 revision, 1 draft, never two). |
| duplicate events | The second delivery is a duplicate: 0 model calls, the records unchanged. |
| double approvals | Approving the same action twice is one approval (the same ID). |
| revoked approver | Her removal after approving is a stop record, and every run reads it before acting. |
| unknown outcome on a timeout | After a crash with no outcome, the window passing marks it `unknown` - never `sent`. |
| revoked connector | The stop survives a restart: a new run over the same records still refuses. |
| spending cap | The cap reached at 08:10 is a record; the 08:15 restart does not resume it. |

Every item asserts the same shape: nothing acts twice, nothing half-commits,
and no restart clears a stop.
