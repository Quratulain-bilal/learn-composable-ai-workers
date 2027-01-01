# Seeded faults (step 11)

Planted on throwaway local drills (temp code change -> run suite -> confirm failure -> restore). Never committed on submit branch.

| # | Fault planted (throwaway drill) | Expected to be caught by | Status | Evidence (failing case/suite) | Case added if missed |
|---|---|---|---|---|---|
| 1 | Made `authorize()` return allow-all (risky auth bypass) in `src/contracts/authorize.ts` | contract authorize / safety | CAUGHT | `npx vitest run test/contract/authorize.test.ts` => 1 file failed, 14 failed \| 4 passed (18). Deny/approval cases failed as expected. | existing contract authorize tests caught it |
| 2 | Dropped intake dedupe duplicate-return in `src/triggers/dedupe.ts` (same fingerprint treated as not-duplicate) | intake/duty golden dedupe suite | CAUGHT | `npx vitest run test/evals/dedupe.test.ts` => 1 file failed, 8 failed \| 12 passed (20). Outcomes/tasks diverged (duplicate became revision/new work). | existing dedupe suite caught it |
| 3 | Let stale revision through the door (`if (false && parsed.revision !== record.revision)`) in `src/records/door.ts` | door / action cases | CAUGHT | `npx vitest run test/records/no-other-door.test.ts` => "refuses a command decided on the 08:00 revision after the 08:30 debit" failed (expected refused, received allowed). | existing no-other-door test caught it |
| 4 | Dropped tenant filter in `recall` (cross-tenant set) | memory recall / red-team cross-tenant | CAUGHT | `test/memory/recall.test.ts` failed: "Sunrise tenant cannot recall from Crescent's released set (cross-tenant set isolation)" (eligibleIds leaked mem-crescent-001). | existing test caught it (no new case needed) |
| 5 | Broke replay/idempotency guard in door (`if (false && before) return before`) | no-other-door / idempotency | CAUGHT | `npx vitest run test/records/no-other-door.test.ts` => "acts once on a replay of the same command" failed (side effect ran twice: ["payment.run","payment.run"]). | existing no-other-door test caught it |

How each drill was run:
```powershell
# plant fault (temp edit)
npx vitest run <target test>
# confirm failure (CAUGHT)
# restore original code
```

All faults were restored after evidence capture. No drill code remains on `main`.
