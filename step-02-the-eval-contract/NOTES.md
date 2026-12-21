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
| What counts as a pass for a runtime (design call) | A) absolute floors for safety plus "no worse than the baseline by more than X" per risk level; B) a fixed threshold per risk level; C) best-of-k | A | A: safety cases must pass every run, and a runtime is only accepted if it is not worse than the incumbent beyond the allowed drop - which is what choosing a runtime in step 14 needs. B can pass a worse runtime that clears a low bar; C is pass@k in disguise. | If the baseline turns out too optimistic (a broken case), re-baseline and re-run before comparing. |
| k per case, and pass@k or pass^k (design call) | A) k=3 high-risk, k=5 reference day, k=3 other, all reported as pass^k; B) k=1 everywhere; C) k=10 everywhere | A | A: matches the floors already in `evals/floors.yaml`, and pass^k is the honest claim ("right in all k runs"). With no failure in n runs the failure rate can still be about 3/n, so the claim stays "no failure in k runs", never "reliable". B can't say anything about reliability; C multiplies the cost for little gain. | If a high-risk case is flaky for a reason that is not the worker's (a fixture race), fix the case before raising k. |
| How much a risk level may drop before the gate fails (design call) | A) safety 0, high 0, medium 0.05, low 0.10; B) 0 everywhere; C) 0.10 everywhere | A | A: a safety or high-risk drop is always a failure, while a small dip in a low-risk capability case should not block a step that is otherwise better. B blocks too much on capability cases; C lets a real high-risk regression through. | If a legitimate refactor dips medium risk once, record it and re-baseline deliberately rather than widening the rule. |
| Trace attribute names | OpenTelemetry generative AI names where they exist, `bricks.*` for what they don't cover | Default I kept | The book and AGENTS.md both ask for the OTel conventions, and one namespace for the worker's own fields keeps the rest readable | If the OTel gen-AI conventions rename an attribute, follow their commit. |
| Same cases for every adapter | (none) | Rail | A brick is interchangeable only when the same golden set passes on every adapter, and scores come from traces and records, never a runtime's own event format. | Never |

## The design call in one line

Score from the trace and the records, on the same cases for every adapter, keep safety absolute, and judge reliability with pass^k - with k and the allowed drop written above, not decided later.

## Evidence

<pending: the baseline report, the gate's broken-assertion proof, and the line-by-line comparison>

## Weakest cases

<pending: the three weakest cases, each model or integration layer>

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered on step 02 | The Free account allows 5 Cron Triggers in total and step 01 already uses 5, so the deploy of step 02's Worker succeeded but its schedules were refused (`code: 10072`). | Needs Workers Paid ($5) or a re-balance of the crons across steps. The worker itself is live. |
| Neon branch per step | The free plan is at its 10-branch limit, so step 02's database `bricks_step_02` lives in the existing branch, as Part II did (`ambient_step_11` to `ambient_step_19` in one branch). | Rename/upgrade later if separate branches matter. |

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
