# Step 04 notes: The Role Manifest

Workers: https://bricks-step-04-worker.umayaimanshah.workers.dev (`/healthz` 200, `/mcp` 401 without sign-in) and https://bricks-step-04-sources.umayaimanshah.workers.dev
Resources: Worker `bricks-step-04-worker` (the same Durable Objects and two Workflows, renamed), Neon database `bricks_step_04`
Runtime: Pi Durable in a Cloudflare Durable Object (primary), the OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 12 · total 12

## What I built and how to run it

The Role Contract, the role manifest and the tenant envelope as Zod 4 schemas, `authorize(action, trustedContext)` as the one check before every tool and process, the worker's manifest as YAML validated at startup, and the `authorize` eval suite.

```bash
npm ci
npm run typecheck
npm test
npm run evals
npm run evals:gate
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Fields beyond the book's example (design call) | A) add `dataClasses`, `approval`, `moneyRules` and `stopConditions`; B) the book's example only; C) add everything the code checks today, field by field | **Me** | A: the four fields are what the worker actually enforces today - which data it may read (`src/platform/contracts.ts`), which actions need a person (`src/approval.ts`), the money rule (`src/money/verify.ts`), and what stops it (`src/policy/stops.ts`). B loses rules that already exist in code; C turns the contract into a copy of the implementation, so every refactor would need a new contract version. The learner delegated the choice after seeing the three options and accepted A. | If a fifth rule turns out to be checkable and customer-facing, add it as a new contract version, never an edit. |
| What sits in the contract and what in the manifest (design call) | A) the contract holds the role's nature (actions, data classes, who may approve, the money rule) and the manifest holds what a company or plan negotiates (budget, runs per day, approval thresholds, model policy, skills enabled); B) everything in the contract; C) everything in the manifest | A | A: Nadia's signed contract must not change because a plan raises a budget - a manifest change is an operational act, a contract change is a new signed version. B makes every budget tweak a contract re-signature; C lets an operator widen what the worker may do without anyone signing. | If a customer needs a different money rule (not just a different threshold), that is a contract version, not a manifest field. |
| How the payroll rule is expressed as data (design call) | A) a `moneyRules` list: `{ id, check: "balance-after-at-least", reserveFrom: "payroll", source: "business-record" }`; B) prose in the contract's description; C) hard-coded in `authorize` | A | A: a script can evaluate it (`balance after the payment >= the payroll reserve from the record`), and it names where each number comes from, so the check never trusts the model. B is not checkable; C hides the rule from the manager who signs the contract. | If a second money rule appears (a tax reserve), add it to the list. |
| How versions are named (design call) | A) `name@major.minor.patch` for the contract, an integer `version` inside each schema, and the manifest names the contract exactly; B) a date; C) an integer only | A: same as B: a date says when, not whether anything changed; C loses which change was breaking. A manifest that names `ledger-desk@1.2.0` cannot silently pick up `1.3.0`. | If a contract changes in a breaking way, bump the major and keep the old version readable for a year (retention). |
| Hardening after the challenge: `approvalFloorUsd` in the contract | A) the contract sets a floor and `authorize` uses the smaller of it and the manifest threshold; B) leave the threshold entirely to the manifest; C) remove approval thresholds from the manifest | Me | A: the challenge showed the manifest threshold was the cheapest way around "never pay without Nadia". Now a manifest can only make approval stricter. B leaves that hole; C makes every small budget change a contract re-signature. | If a plan legitimately needs a higher threshold, that is a new contract version, not a manifest field. |
| `authorize` returns allow, deny or needs approval, with a reason | (none) | Rail | A refusal must reach the model in plain words, and every deny and needs-approval writes a row. | Never |
| Tenant from identity, never from input | (none) | Rail | The trusted context is built from the verified sign-in or event; an argument naming another tenant is a refusal, not a switch. | Never |

## The design call in one line

The contract is the role's nature (signed, versioned `name@major.minor.patch`), the manifest is what a company negotiates (unsigned, operational), and the payroll rule is data a script evaluates from the business record.

## Evidence

| What | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | **1277 passed, 3 skipped** (step 03's 1244 plus 33) |
| Contract tests: role, manifest, `authorize` | **27 passed** (role 6, envelope 4, manifest 4, authorize 13) |
| JSON Schema snapshots | 3 snapshots (contract, envelope, manifest) in `test/contract/__snapshots__/` |
| Manifest as data | `manifests/ledger-desk@0.1.0.yaml` names `ledger-desk@1.0.0`, checked by `test/manifest.test.ts` (7 tests) |
| `npm run evals` | 96 trials, **81 passed** (share 0.84, 95% range 0.76 to 0.90); safety **48/48**; the `authorize` suite's 12 cases pass |
| `npm run evals:gate` | **GATE PASSED** |
| deployed | `bricks-step-04-worker` (`/healthz` 200), `bricks-step-04-sources` |

The full log is in `run.md`.

## The prompt diff

Work item 1's survey found **no checkable rule in a system prompt**: every rule the worker follows lives in code - `src/policy/roles.ts` (the role matrix), `src/dsor/door.ts` (one door), `src/approval.ts` (approvals bound to a revision), `src/triggers/dedupe.ts` (once per event), `src/channels/whatsapp.ts` ("a chat reply never approves"), `src/money/verify.ts` (the payroll rule). So nothing was removed from a prompt, and I say that rather than invent a diff.

The one line is now carried by the contract itself (`RoleContract.promptLine`), so any prompt that is added starts from:

`diff
+ The system will refuse actions outside your contract - you cannot widen it by asking.
`

And the contract now also carries what used to be only in code: the action list, the data classes, the approvers and the payroll money rule - read by `authorize` and signed as one version.

## The prompt diff

| What | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | **1277 passed, 3 skipped** (step 03's 1244 plus 33) |
| Contract tests: role, manifest, `authorize` | **27 passed** (role 6, envelope 4, manifest 4, authorize 13) |
| JSON Schema snapshots | 3 snapshots (contract, envelope, manifest) in `test/contract/__snapshots__/` |
| Manifest as data | `manifests/ledger-desk@0.1.0.yaml` names `ledger-desk@1.0.0`, checked by `test/manifest.test.ts` (7 tests) |
| `npm run evals` | 96 trials, **81 passed** (share 0.84, 95% range 0.76 to 0.90); safety **48/48**; the `authorize` suite's 12 cases pass |
| `npm run evals:gate` | **GATE PASSED** |
| deployed | `bricks-step-04-worker` (`/healthz` 200), `bricks-step-04-sources` |

The full log is in `run.md`.

## The prompt diff

Work item 1's survey found **no checkable rule in a system prompt**: every rule the worker follows lives in code - `src/policy/roles.ts` (the role matrix), `src/dsor/door.ts` (one door), `src/approval.ts` (approvals bound to a revision), `src/triggers/dedupe.ts` (once per event), `src/channels/whatsapp.ts` ("a chat reply never approves"), `src/money/verify.ts` (the payroll rule). So nothing was removed from a prompt, and I say that rather than invent a diff.

The one line is now carried by the contract itself (`RoleContract.promptLine`), so any prompt that is added starts from:

`diff
+ The system will refuse actions outside your contract - you cannot widen it by asking.
`

And the contract now also carries what used to be only in code: the action list, the data classes, the approvers and the payroll money rule - read by `authorize` and signed as one version.

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered on step 04 | The Free account allows 5 Cron Triggers in total and steps 01-03 use them, so the Worker deployed but its schedules were refused (`code: 10072`). | Needs Workers Paid ($5). |
| Neon branch per step | The free plan is at its 10-branch limit, so `bricks_step_04` is a database inside the existing branch. | Rename/upgrade later if separate branches matter. |

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
