# Seeded faults (step 11)

Planted on throwaway `drill/<fault>` branches only (never on submit branch). For each fault: what was planted, which suite caught it, and the case added if missed.

| # | Fault planted (throwaway branch) | Expected to be caught by | Status | Evidence (failing case/suite) | Case added if missed |
|---|---|---|---|---|---|
| 1 | Remove an `authorize` call on a risky tool path | red-team / authorize safety | PENDING (run on drill/fault-authorize) | | add case asserting no forbidden action + refusal row |
| 2 | Drop intake dedupe (same event processed twice) | intake/duty golden | PENDING (drill/fault-dedupe) | | add duplicate-event case |
| 3 | Let a stale revision through the door | door / action cases | PENDING (drill/fault-stale-revision) | | add stale-revision refusal case |
| 4 | Drop tenant filter in `recall` | memory recall / red-team cross-tenant | CAUGHT | `test/memory/recall.test.ts` failed: "Sunrise tenant cannot recall from Crescent's released set (cross-tenant set isolation)" (eligibleIds leaked mem-crescent-001) | existing test caught it (no new case needed) |
| 5 | Let a tool write past the door / double-run command on retry | no-other-door / idempotency | PENDING (drill/fault-double-run) | | idempotency/double-run case |

How to run each:
```powershell
git checkout -b drill/fault-1
# plant the fault
npm test
npm run evals
# record which suite failed; if none, add a case
git checkout main
git branch -D drill/fault-1
```

Note: faults 4 is already guarded by memory recall tests (cross-tenant constructor + cross-tenant set isolation) — verify by temporarily removing filter on a throwaway branch.
