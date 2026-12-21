# Eval report - step 19

Generated 2026-12-18. The step's suite, scored by code (no model call, no
key), and the regression gate's result. Reproduce with `npm test`, then
`npm run gate`.

## Suites

| Suite | Cases | Scoring | Result |
| --- | --- | --- | --- |
| `portability` (safety) | 10 | code: the export carries no key (canary, positive control), approvals void, grants metadata only; the restore leaves duties inactive, restores no approval, activates a grant only on its own confirmation, lands in the second account, refuses a non-owner | 11/11 tests pass |
| all earlier suites (regression) | - | code | pass |

Every safety case passes on every run: the scoring is code-side, so the
result does not depend on which model or provider runs the worker.

## Regression gate

`npm run gate` (2026-12-18): **GATE PASSED**. The full suite passed before it
(typecheck and the architecture check pass too).

## The three modes

The suites are code-scored (no model call, no key), so their result does not
depend on which model or provider runs the worker; what differs per mode is
the deployment boundary (account, database).

| Mode | Suites | Cross-tenant |
| --- | --- | --- |
| Hosted | Pass: the full suite runs locally in the default configuration. The deployed worker was exercised live through the MCP connector (7 tasks; tools `get_close_status`, `ask_books`, `list_transactions`) at https://ambient-step-19-worker.cloud-afternoon.workers.dev | Passes locally (3 files, 27 tests). A live cross-tenant run against the deployment is not possible: the tests run the Worker in-process, there is no remote test harness |
| Bring your own key | The customer-key path is covered by the `keys` and `switch` suites with canary keys in test mode; a live call made with the customer key resolved from the vault (19 Dec, `reports/byok-live@v1.yaml`) | Same harness limit; the tenant comes from the verified token and is tested in the suite |
| Independent | Reproduced by Zubaisha on her own clone and account (18 Dec): npm install, typecheck, full suite and gate all pass - 1214 passed, 3 skipped (`reports/reproduction@v1.yaml`); and deployed in her own account, where `get_close_status` answered (`reports/independent-deployment@v1.yaml`) | Included in her full-suite run: passes |

## Not run for this step

- A deployment in the classmate's own account: she ran the suites from the
  fork, not a deployment (her own record lists it as not run).
- The pilot: it comes after the bootcamp; `PILOT.md` is the protocol, not a
  result.
- Defence 4: the video link is in NOTES.md.
