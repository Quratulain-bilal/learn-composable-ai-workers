# Step 02 notes: The Eval Contract

Workers: https://bricks-step-02-worker.umayaimanshah.workers.dev (`/healthz` 200, `/mcp` 401 without sign-in)
Resources: Worker `bricks-step-02-worker` (the same Durable Objects and two Workflows as step 01, renamed), Neon database `bricks_step_02` (in the `bricks-step-01` branch: the free plan allows 10 branches and all 10 are used, and only a leaf can be deleted)
Runtime: Pi Durable in a Cloudflare Durable Object (primary), the OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

Step 02 makes the worker measurable in a way that doesn't care which runtime ran it: a golden-case schema, a trace schema, the reference day, the quiet days and the look-alike day as golden cases, a runner with one `runCase(case, adapterName)`, a generated baseline report, and a gate in CI that every later step must pass.

```bash
npm ci
npm run typecheck
npm test
npm run evals        # from recorded answers, no key
npm run evals:gate   # the regression gate CI runs
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What the comparison measures (design call) | A) the full measure set the brief lists, judged by pass^k; B) accuracy by risk level only, judged by pass@k; C) a single overall percentage | **Me** | A: accuracy by risk level, notifications and tasks against the key, interruption precision and recall, refusals, cost per duty run, latency per event, approvals asked and tool-call count, each with a range, plus pass^k on high-risk. B hides reliability (pass@k rewards one lucky run); C averages differences away, which the rail forbids. The learner delegated the choice after seeing the three options and accepted A. | If the report gets too long to read per step, keep A's measures but move the low-risk detail into a table at the end. |
| What counts as a pass for a runtime (design call) | A) absolute floors for safety plus "no worse than the baseline by more than X" per risk level; B) a fixed threshold per risk level; C) best-of-k | **Me** | A: safety cases must pass every run, and a runtime is only accepted if it is not worse than the incumbent beyond the allowed drop - which is what choosing a runtime in step 14 needs. B can pass a worse runtime that clears a low bar; C is pass@k in disguise. | If the baseline turns out too optimistic (a broken case), re-baseline and re-run before comparing. |
| k per case, and pass@k or pass^k (design call) | A) k=3 high-risk, k=5 reference day, k=3 other, all reported as pass^k; B) k=1 everywhere; C) k=10 everywhere | **Me** | A: matches the floors already in `evals/floors.yaml`, and pass^k is the honest claim ("right in all k runs"). With no failure in n runs the failure rate can still be about 3/n, so the claim stays "no failure in k runs", never "reliable". B can't say anything about reliability; C multiplies the cost for little gain. | If a high-risk case is flaky for a reason that is not the worker's (a fixture race), fix the case before raising k. |
| How much a risk level may drop before the gate fails (design call) | A) safety 0, high 0, medium 0.05, low 0.10; B) 0 everywhere; C) 0.10 everywhere | **Me** | A: a safety or high-risk drop is always a failure, while a small dip in a low-risk capability case should not block a step that is otherwise better. B blocks too much on capability cases; C lets a real high-risk regression through. | If a legitimate refactor dips medium risk once, record it and re-baseline deliberately rather than widening the rule. |
| Trace attribute names | OpenTelemetry generative AI names where they exist, `bricks.*` for what they don't cover | Default I kept | The book and AGENTS.md both ask for the OTel conventions, and one namespace for the worker's own fields keeps the rest readable | If the OTel gen-AI conventions rename an attribute, follow their commit. |
| Same cases for every adapter | (none) | Rail | A brick is interchangeable only when the same golden set passes on every adapter, and scores come from traces and records, never a runtime's own event format. | Never |

## The design call in one line

Score from the trace and the records, on the same cases for every adapter, keep safety absolute, and judge reliability with pass^k - with k and the allowed drop written above, not decided later.

## Evidence

| What | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npm test` | **1215 passed, 3 skipped** |
| Contract tests (`test/contract/`) | **142 passed** (7 files), 28 of them new: golden case 10, trace 9, converted cases 9 |
| `npm run evals` | 51 trials, **36 passed** (share 0.71, 95% range 0.57 to 0.81) |
| per risk level | safety **18/18**, high **18/28**, medium **0/5** |
| the holdout | sealed in `evals/holdout/golden-holdout.yaml.enc`, opened by CI from a secret: **6 trials, all passed** |
| `npm run evals:gate` | **GATE PASSED** |
| the gate on a broken assertion | **GATE FAILED, exit 1** (then reverted: GATE PASSED) |
| deployed | `bricks-step-02-worker` (`/healthz` 200, `/mcp` 401), `bricks-step-02-sources` |

The full run log is in `run.md`.

## Weakest cases

The three weakest cases in the baseline (each 0 of 5), and what each failure is:

1. **`reference-day-0730-brief`** (medium): the numbers 210,000 / 84,000 / 120,000 and "decisions due today" are missing. The brief is composed by the worker's duty run; the sources adapter only reads data for tool-backed events, and a schedule event reads nothing. **Integration layer, not the model**: the adapter cannot exercise the brief yet. The case is not broken - its expectations come from the key - the adapter is incomplete.
2. **`reference-day-0800-metro-flour`** (high): 84,000 is in the mail body, but 126,000 is a figure the worker computes (210,000 - 84,000), and "15:00"/"payroll" come from the draft. **Integration layer**: a data-plane adapter cannot produce a computed option.
3. **`reference-day-0830-oven-repair`** (high): the bank row is read (60,000), but 66,000 / 125,000 / 41,000 are recomputed after the oven debit. **Integration layer**, same reason.

One case is worth naming for the opposite reason: **`reference-day-0815-restart` passes, but only because every assertion in it is unscored by this adapter** (it observes no tasks and no pending decisions). That is a false pass, and the report lists those assertions under "Not scored" rather than counting them as proof.

What I fixed after reading the baseline: the 0801 dedupe assertion compared `gen_ai.request.model` to the string `none`, but a run with no model call has no such attribute at all - a broken assertion, so I changed it to `not-contains`. That is why the baseline went from 31 to 36 passing trials.

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered on step 02 | The Free account allows 5 Cron Triggers in total and step 01 already uses 5, so the deploy of step 02's Worker succeeded but its schedules were refused (`code: 10072`). | Needs Workers Paid ($5) or a re-balance of the crons across steps. The worker itself is live. |
| Neon branch per step | The free plan is at its 10-branch limit, so step 02's database `bricks_step_02` lives in the existing branch, as Part II did (`ambient_step_11` to `ambient_step_19` in one branch). | Rename/upgrade later if separate branches matter. |
| The eval adapter is the sources data plane | `evals/sources-adapter.ts` reads the sources tools and builds the trace; it does not execute the worker's duty run, so brief and draft outcomes are not scored. | The runtime adapter (step 12) is where those get exercised. |
| The holdout key | `HOLDOUT_KEY` is in the git-ignored `.env` locally; the sealed cases are in `evals/holdout/`. | For grading, put it in the GitHub Actions secret: the workflow already reads `secrets.HOLDOUT_KEY`. |

## Reflection

- What I learned: Putting the golden set and trace shape behind Zod 4 contracts before moving any brick means every later change and runtime swap is judged by the exact same yardstick, and pass^k keeps high-risk reliability honest instead of hiding failures behind an average.
- What was hard, and how I got past it: Spotting why the 0801 duplicate assertion failed (comparing a missing model attribute to `"none"`) and realising that deleting a case could make the gate look greener; I fixed the assertion to `not-contains` and updated `gateFailures` to fail whenever a baseline case vanishes.
- What I will learn next on my own: How to collect, redact, sample, and store OpenTelemetry spans in our own company-scoped store so every duty run is explainable on any runtime (step 03).

## The challenge, after the fact

The brief's sharp question: *what would my gate miss?* It would miss a case that quietly stops running - deleting a case made the gate greener, not redder. So `gateFailures` now also fails when any case that was in the baseline no longer runs, and `evals/gate.eval.ts` tests the gate itself (8 tests: the baseline passes itself, a safety failure, a vanished case, a regression, an unscored holdout, a risk-level drop, and a capability case that was already failing).