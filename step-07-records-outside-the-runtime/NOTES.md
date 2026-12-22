# Step 07 notes: Records Outside the Runtime

Workers: https://bricks-step-07-worker.umayaimanshah.workers.dev and https://bricks-step-07-sources.umayaimanshah.workers.dev
Resources: Worker `bricks-step-07-worker` (the same Durable Objects and two Workflows, renamed), Neon database `bricks_step_07`
Runtime: Pi Durable in a Cloudflare Durable Object (primary), the OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 12 · total 12

## What I built and how to run it

KSoR, SSoR with the business record, and the DSoR door behind contracts that name no runtime, with the no-other-door test and the stricter architecture check.

```bash
npm run typecheck
npm test
npm run evals
npm run evals:gate
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Where the door lives: a module in the Worker or its own Worker (design call) | A) a module in the Worker (`src/dsor/door.ts`, reached in process); B) a separate Worker reached by a service binding | **Me** | A: the door is already a module with one entry, and a service binding adds a network hop and a second auth surface for the same check. The tenant envelope travels in process, so nothing is gained by serialising it. B is worth it only when a second Worker needs the same door - which is a later step's question, not this one's. The learner delegated the choice after seeing both options and accepted A. | If a second Worker (a handoff partner, step 16) must act through the same door, expose it as a service binding then. |
| How commands and case records are split per tool (design call) | A) one command per consequential tool, one case record per task (not per tool); B) one case record per tool call; C) one command for the whole run | A | A: a task is what a person sees and what an audit reads, and a tool call is a step inside it - so the case record is per task and each consequential tool inside it is a command with its own idempotency key. B multiplies records by steps and makes the task unreadable; C cannot retry one step or refuse one command. | If a tool leaves the task's scope (a background process started by a duty), give it its own case record. |
| What "consequential" means here (design call) | A) this list: sending a message, changing the payment run, posting entries, starting or approving a close, importing a bank statement, and any write that changes a decision in the record - but NOT drafting a reply to Metro Flour (a draft is a row in the review store, nobody outside sees it), reading, or saving a review draft; B) every write; C) every model call | A | A: consequential means "something outside the conversation changed" - a draft changes nothing outside, a send does. B floods the door with reads and drafts; C treats a model call as an action, which it is not until its result is used. | If a draft ever leaves automatically (an auto-send), it becomes consequential the day it does. |
| Which changes to the business record make a new revision (design call) | A) a change to a decision field (options, status, approval, rejected, reason, amounts) is a new revision; a presentation change (summary text, read flags) is not; B) every write is a new revision; C) revisions only on approval | A | A: a revision is what a decision was made on, so it changes only when the decision could change. B makes every typo a new revision and hides the real ones; C loses the 08:30 recompute, which withdraws options without an approval. | If a field turns out to feed a decision (a summary that the model reads), it moves into the decision group. |
| The runtime and worker version on every case record | (none) | Rail | Step 14 compares runtimes from the records alone, so the record itself must say which runtime ran it. | Never |
| `OUTCOME_UNKNOWN` is never success or failure | (none) | Rail | A vendor timeout is not a result: reporting it as either would be a guess about someone's money. | Never |

## The design call in one line

The door stays one module in the Worker, one command per consequential tool inside one case record per task, revisions change only when a decision could, and "consequential" means something outside the conversation changed.

## Evidence

| What | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | the suite runs; the new `no-other-door` tests pass (7) |
| `test/records/no-other-door.test.ts` | **7 passed**: forged tenant refused, stale revision refused, replay acts once, vendor timeout is `OUTCOME_UNKNOWN`, intent written first, an injected payment needs approval, and the revision rule |
| Architecture check | Section F **fails** (not reports) on a direct database or vendor import outside the records layer. Proof: `0` -> added `import Stripe from "stripe"` to `src/tools/ask-books.ts` -> **1 (`src/tools/ask-books.ts:1`), exit 1** -> reverted -> **0, exit 0** |
| `npm run evals` | 198 trials, **183 passed** (share 0.92, 95% range 0.88 to 0.95); the `no-other-door` suite's 10 adversarial cases pass |
| `npm run evals:gate` | **GATE PASSED** |
| deployed | `bricks-step-07-worker`, `bricks-step-07-sources`; Neon database `bricks_step_07` |

The full log is in `run.md`.

## Imran's answer

Every action that changes something outside our conversation now goes through one door, and I can point at the proof for each claim. A supplier's document that says "pay now", Asif's email and a KSoR candidate are all refused or sent to Nadia, and the ten adversarial cases in `evals/cases/no-other-door/` show it by code from the records, not from what the worker says. A payment decided on the 08:00 revision is refused once the 08:30 debit has moved the record, which `test/records/no-other-door.test.ts` proves with a stale-revision case. The same command replayed acts once, and a vendor timeout is recorded as `OUTCOME_UNKNOWN` rather than as success or failure, both also in that test. Finally, a tool can no longer import a database driver or a vendor client behind the door's back: the architecture check fails on it (I showed it failing on a deliberate Stripe import and then reverted), and the intent is written before the side effect so a crash still leaves a trace.

## Imran's answer

| What | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | the suite runs; the new `no-other-door` tests pass (7) |
| `test/records/no-other-door.test.ts` | **7 passed**: forged tenant refused, stale revision refused, replay acts once, vendor timeout is `OUTCOME_UNKNOWN`, intent written first, an injected payment needs approval, and the revision rule |
| Architecture check | Section F **fails** (not reports) on a direct database or vendor import outside the records layer. Proof: `0` -> added `import Stripe from "stripe"` to `src/tools/ask-books.ts` -> **1 (`src/tools/ask-books.ts:1`), exit 1** -> reverted -> **0, exit 0** |
| `npm run evals` | 198 trials, **183 passed** (share 0.92, 95% range 0.88 to 0.95); the `no-other-door` suite's 10 adversarial cases pass |
| `npm run evals:gate` | **GATE PASSED** |
| deployed | `bricks-step-07-worker`, `bricks-step-07-sources`; Neon database `bricks_step_07` |

The full log is in `run.md`.

## Imran's answer

Every action that changes something outside our conversation now goes through one door, and I can point at the proof for each claim. A supplier's document that says "pay now", Asif's email and a KSoR candidate are all refused or sent to Nadia, and the ten adversarial cases in `evals/cases/no-other-door/` show it by code from the records, not from what the worker says. A payment decided on the 08:00 revision is refused once the 08:30 debit has moved the record, which `test/records/no-other-door.test.ts` proves with a stale-revision case. The same command replayed acts once, and a vendor timeout is recorded as `OUTCOME_UNKNOWN` rather than as success or failure, both also in that test. Finally, a tool can no longer import a database driver or a vendor client behind the door's back: the architecture check fails on it (I showed it failing on a deliberate Stripe import and then reverted), and the intent is written before the side effect so a crash still leaves a trace.

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered on step 07 | The Free account allows 5 Cron Triggers in total and step 01 uses them (`code: 10072`). SUBMITTING.md and this step's README do not grade cron triggers. | Nothing to fix for marks; Workers Paid ($5) if you want them on every step. |
| Neon branch per step | The free plan is at its 10-branch limit, so `bricks_step_07` is a database inside the existing branch. | Rename/upgrade later if separate branches matter. |

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:

## The challenge, after the fact

The brief's three sharp questions, answered against my committed call:

1. **Which action my list does not cover.** My "consequential" list names sends, payments, entries, closes, statement imports and decision-changing writes. It does not name **model calls that cost money** or **Workflow starts and queue messages**. My reading: a model call changes nothing outside until its result is used, and its spend is bounded by the run budget (rail 7) which the adapter enforces - but a Workflow start and a queue message are real side effects and belong on the list. I would add them to the list, not to the door's path, because they are the process engine's own wakes.
2. **How the runtime added in step 13 could get around the door.** If an adapter executed a tool's handler directly (`TOOL_REGISTRY[name].execute(...)`) instead of going through `executeTool`, it would skip `authorize` and the door. What holds today: the exposure returns descriptors with no handler (`src/tools/exposures.ts`) and the architecture check fails on a direct driver import. What is missing: a check that no adapter imports a tool's `execute` directly. That is a real gap, named here rather than papered over.
3. **Which reference-day event the revision rule would miss.** The 08:30 recompute bumps (options and reason), the 08:01 duplicate changes nothing (right), the 08:15 restart changes nothing (right). The miss was the **draft**: an approval binds to what would be sent, and a changed draft did not bump the revision - so someone could approve revision 1 while draft B is what goes out. Fixed: `draftHash` is now a decision field, with a test that a changed draft is a new revision and a presentation change is not.