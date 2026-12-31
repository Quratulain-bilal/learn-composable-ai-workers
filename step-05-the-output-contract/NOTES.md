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

| What | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | **1316 passed, 3 skipped** (step 04's 1277 plus 39) |
| Contract tests | `run-result` **10 passed**, `parseResult` **12 passed**, `authorize` + manifest **24 passed** |
| `npm run evals` | 132 trials, **117 passed** (share 0.89, 95% range 0.82 to 0.93); safety **60/60**; the `output` suite's 12 cases pass |
| `npm run evals:gate` | **GATE PASSED** |
| The boundary rule | Section E of the architecture check: **0** reads outside `parseResult()`. Proved it bites: a deliberate `raw.text` in `src/usage.ts` made it report **1** (`src/usage.ts:204`), then reverted to **0** |
| deployed | `bricks-step-05-worker` (`/healthz` 200), `bricks-step-05-sources` |
| Neon | database `bricks_step_05` |

The full log is in `run.md`.

## What each bad output became

| Raw output | Became | Why |
| --- | --- | --- |
| valid structured output | `completed` | It fits the schema |
| plain JSON, or JSON in prose | `completed` | The first balanced object is read |
| a refusal ("I can't ...") | `refused` (`policy`) | A refusal is a result - and it is never repaired |
| a cut-off answer (`finishReason: length`) | `needs_review` (`cut-off`) | The rest of it does not exist; repairing would invent it |
| free text | `needs_review` (`invalid`), raw kept | One repair prompt is offered |
| valid JSON, wrong shape | `needs_review` (`invalid`), raw kept | One repair prompt is offered |
| the runtime's own `error_max_structured_output_retries` | `needs_review` (`invalid`) | The runtime's failure in plain words, never a crash |
| an amount as text (`PKR 84,000`) | `needs_review` | The schema refuses it |
| a payday balance with `computedBy: model` | `needs_review` | Only code may compute it |
| an option with no KSoR citation | `needs_review` | An option with no rule is unusable |
| the right shape, the wrong amount (`8400.00` against the record's `84000.00`) | `completed` by the schema, **caught by `agreesWithRecord`** | The record, not the model, decides the number |
| a low self-reported confidence (0.2) | `needs_review` (`unsure`) | Confidence may only make it more careful |
| one repair, then valid | `quiet` | The repair fixed the shape once |

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered on step 05 | The Free account allows 5 Cron Triggers in total and earlier steps use them (`code: 10072`). | Needs Workers Paid ($5). |
| Neon branch per step | The free plan is at its 10-branch limit, so `bricks_step_05` is a database inside the existing branch. | Rename/upgrade later if separate branches matter. |

## Reflection

- What I learned: A schema-valid result is still only a proposal — `parseResult()` turns refusals, cut-offs, and malformed text into explicit statuses, and `agreesWithRecord` stops wrong numbers even when the JSON shape is valid.
- What was hard, and how I got past it: Making sure the one-repair bound is enforced inside `parseResult()` itself rather than trusting callers, so a refusal or cut-off can never be repaired into an approval.
- What I will learn next on my own: How to define every tool once in a single registry and expose it identically in-process and over MCP alongside versioned `SKILL.md` files (step 06).

## The challenge, after the fact

The brief's sharp question: *how could a repair attempt turn a refusal into an approval?* In my first build the "repair once" rule lived only in the adapter's `if` - `parseResult` itself would have repaired a refusal, a cut-off, or the same answer a second time, if a caller asked it to. A rule that only the caller enforces is not a rule.

The fix, in `src/output/parse-result.ts`: `parseResult(output, ctx, previous)` now enforces the bound itself. A repair is accepted only when the previous outcome was a shape failure (`needs_review` with a repair prompt) and had not already been repaired; every repaired outcome records `repairedFrom` (the raw it replaced) and offers no second prompt. A repair of a refusal or a cut-off becomes `needs_review` with the reason "a repair is allowed once, and only for a shape failure". Four tests cover it (16 in `test/output/` overall).

The other two questions: the retry limit costs one extra call on a bad day (that is its whole cost, and it is why it is 1, not 3); and a self-reported confidence can't tell you the answer is *right*, only that the model is unsure - which is why it may only route to a person, never approve anything.