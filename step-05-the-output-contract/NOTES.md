# Step 05 notes: The Output Contract

Workers: https://bricks-step-05-worker.umayaimanshah.workers.dev and https://bricks-step-05-sources.umayaimanshah.workers.dev
Resources: Worker `bricks-step-05-worker` (the same Durable Objects and two Workflows, renamed), Neon database `bricks_step_05`
Runtime: Pi Durable in a Cloudflare Durable Object (primary), the OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

One versioned result schema per role (`src/contracts/run-result.ts`), a registry, the manifest's `output` field, and `parseResult()` - the only function that reads a runtime's raw output.

```bash
npm run typecheck
npm test
npm run evals
npm run evals:gate
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| A result that fails the schema: repair once or send it straight to a person (design call) | A) one repair attempt, then a person; B) straight to `needs_review`; C) repair until it fits | **Me** | A: a model that returned almost-the-shape often fixes it when it is told the exact validation error, and one attempt is bounded. B wastes a run on a typo. C is how a refusal could be talked into an approval - each retry is another chance for the model to change its answer - so it is capped at one, and a repair never re-runs the tools, only the formatting. The learner delegated the choice after seeing the three options and accepted A. | If the repair ever changed a status (refused to completed), remove it: a repair may only fix shape, never meaning. |
| How many structured-output retries the runtime gets (design call) | A) 1; B) 0; C) 3 | A | A: one retry costs one call and catches a genuine slip; 0 gives up too early on a strict schema; 3 triples the cost on a bad day and is where a model starts guessing. | If the runtime's own retry counter is visible in the trace, follow it rather than adding my own. |
| Structured output or a final tool call (design call) | A) structured output where the runtime offers it, else a `submit_result` tool; B always a tool; C always structured output | A | A: each runtime's native mechanism is what the brief asks for, and the tool is the fallback where there is none - the schema is the same either way. B fights the runtime; C doesn't work on a runtime without it. | If a runtime's structured output ignores JSON Schema refinements, use the tool there. |
| Does `completed` carry confidence, and what does a low value do (design call) | A) optional confidence, and below 0.5 becomes `needs_review` (never an approval); B) no confidence; C) confidence decides the action | A | A: it can only make the worker *more* careful - a low value asks a person - never less. C would let a number the model writes approve something, and a self-reported confidence can't tell you it's *right*, only that it's unsure. | If the calibration in step 11 shows the number means nothing, drop it. |

## The design call in one line

A valid result is a proposal: shape is repaired once at most, a person sees anything that still doesn't fit, and no number the model writes can approve anything.

## Evidence

<pending>

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered on step 05 | The Free account allows 5 Cron Triggers in total and earlier steps use them (`code: 10072`). | Needs Workers Paid ($5). |
| Neon branch per step | The free plan is at its 10-branch limit, so `bricks_step_05` is a database inside the existing branch. | Rename/upgrade later if separate branches matter. |

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
