# Class 8: The runtime and model ports

**Steps:** [Step 12](../../step-12-the-runtime-and-model-ports/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Ledger Desk's engineers want to say, and prove, that the runtime is one folder: the duties, the wakes, the pending decisions and the approvals must not know which runtime is holding the run, so Crescent Sweets can choose one without Sunrise Bakery noticing. And every customer has been promised that its data never reaches a provider its policy forbids. You cut the seam: a small runtime port with the current runtime as its first adapter, every run started, slept and woken through it, and Part II's model port behind a contract. Then you kill the worker at 08:15 while the 08:00 task sleeps and deliver the 08:30 debit: the same task wakes, with no duplicate alert. What you learn to check: any difference from the baseline is a bug in the adapter until shown otherwise, and zero bytes is proved from a recording, not from the configuration.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/), because class 8 cuts the seam between the worker and its runtime, and this lesson is the port.

- Step 12: The Runtime and Model Ports: [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/); [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/); [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/); [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/); [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/)

**New words:** **runtime port**, the small interface every run is started, put to sleep and woken through: the only place a runtime may exist; **adapter**, one runtime behind the port, in its own folder under `src/runtime/`, declaring its capabilities honestly; **wake event**, what wakes a sleeping run: an alarm, a schedule, a queue message, a reply or an approval, always through intake; **sleep honestly**, a runtime that can't hold a run asleep says so, and starts a fresh run from the record on each wake; **model policy**, a company's allowed and forbidden providers per data class, applied before capability and cost; **model port**, the only code that calls a model: policy, then capability, then cost, and zero bytes to a forbidden provider.

**By the end of this class, you can:**

- map your runtime's surface and put it behind a small port as the first adapter, with every run started, put to sleep and woken through it
- make the architecture check fail CI on any runtime import outside `src/runtime/` and any model call outside `src/models/`
- prove zero bytes reach a forbidden provider, and that a killed worker wakes the same task from the record with no duplicate alert

**Your design calls:** step 12, the port's shape. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-12-the-runtime-and-model-ports/`: the port in `src/contracts/runtime-port.ts` with tests, your current runtime as the first adapter with its size in lines, every caller and wake source through `adapterFor` and intake, the strict architecture check, the model port with both companies' policies and the zero-bytes proof, the 08:15 kill and 08:30 wake drills, the `adapter-conformance` and `model-port` suites, every earlier suite through the port compared with the baseline, `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`, tagged `step-12-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Map your runtime's surface from its installed docs and book lessons 22.1 | Step 12, work item 1 |
| 1:05 | Make your design call | Step 12, work item 2 |
| 1:55 | The port tests first (from recorded answers), then the port | Step 12, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 12: The Runtime and Model Ports

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 to 7 at home. The [step itself](../../step-12-the-runtime-and-model-ports/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Ledger Desk's engineers want to be able to say, and prove, "the runtime is one folder": the duties, the wakes, the pending decisions and the approvals must not know which runtime is holding the run, so Crescent Sweets can choose one without Sunrise Bakery noticing. And Ledger Desk has promised every customer that Nadia's balance never reaches a model provider her policy forbids; it wants to prove that on any runtime, with any model.

> 🏁 **Meet or beat Duet and Dots:** Duet runs only Claude, and Dots runs only OpenAI's models, each on its vendor's own runtime. Your model port and runtime port let a company pick, or ban, both the model and the runtime. That is the flexibility neither product gives.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 11 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-12-<part>`, a Neon branch `bricks-step-12` from `bricks-step-11`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 11.

#### The goal

The only place a runtime may exist, and the only place a model is called: a small port, your current runtime behind it as the first adapter, and every run in the system started, put to sleep and woken through it, beside a model port that never sends a byte of a data class to a provider its policy forbids, with the evals showing that nothing changed for the worse on the way.

#### The architecture

- `src/contracts/runtime-port.ts`: `start(run)`, `sleep(runId, until)`, `wake(runId, event)`, `cancel(runId, reason)` and `events(runId)`, with Zod 4 schemas for `RunRequest` (manifest version, trusted context, the task, its duty and its event), `WakeCondition`, `WakeEvent`, `RunEvent` (in the shared trace shape) and `RunResult` (checked against the role's output schema), and a **capabilities** declaration (hold control between model calls, sleep and resume the same run, wait for days, run models other than Claude through the model port) so a manifest that asks for something the runtime can't give is refused.
- `src/runtime/<your-runtime>/`: the first adapter. It reads the manifest; gives the runtime its tools and skills by the paths from your step 6 design call, its recalled memories, the model port and its budget; enforces the budget; maps its events to the shared trace; sleeps and wakes runs the runtime's own way (on Pi Durable, a Durable Object that sleeps until an alarm or an event); refuses a manifest that needs a capability it lacks.
- Everything that started or woke runs before (intake, `src/wake/`, the inbox, the queue consumer, the Workflow, `evals/run.ts`) now calls `adapterFor(manifest)`. Wake sources stay in `src/wake/` and reach the port only through intake; the adapter never schedules a duty of its own.
- `scripts/check-architecture.sh` **fails** CI on any runtime import outside `src/runtime/`.
- **The model port.** `src/models/` is the only code that sends a request to a model provider; the architecture check now fails on any other. The port tags the request's data classes from the task, applies the policy, then capability, then cost, and records the decision. Nadia's balance and her private calendar are data classes her policy names.

#### The rails

- One folder per runtime; nothing outside it imports a runtime, and nothing inside it calls a model except through the model port.
- The port carries the trusted context, the manifest version and the task on every call.
- What a run waits for lives on its task in the business record, never only in the runtime's session; a run the runtime has lost can always be woken from the record.
- The adapter enforces the budget and emits the shared trace shape.
- The adapter tells its runtime the result schema the manifest names in its own way (step 5) and hands the raw output only to `parseResult()`; its spans pass through the observability policy (step 3) like every other span.
- **Policy before capability before cost.** No fallback widens the policy; if no allowed provider can do the task, the task waits and a person is told.
- Don't build a framework: if the port or an adapter grows past a few hundred lines, stop and find out why.

#### Your design call: the port's shape

Yours: whether `start` returns when the run ends or straight away with a handle; how `wake` finds a sleeping run (who stores its id, and where: the task in the business record, a Durable Object, the runtime); whether a runtime that can't hold a run asleep should fake it or declare it and start a fresh run from the record on each wake; which capabilities you declare; how big the port may be; and the model port's fallback order when a provider is down. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-12: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how your port would fit each of the four runtimes in `docs/worker-bricks.md`, which of them it would force to fake sleep, what happens to the 08:00 task if the runtime loses its session at 08:15, and what the model port does on payday morning if the only provider Nadia's policy allows for balances is down.

#### The work, in order

1. Map your runtime's surface from its installed docs and book lessons 22.1, 22.7 and 27.5: every place your code starts, sleeps, wakes, cancels, reads events or reads a result; where the runtime keeps the conversation and what it keeps while a run sleeps; whether your code can act between two model calls; how long a run can wait for a person. Quotes from the docs, not guesses.
2. Make your design call.
3. The port tests first (from recorded answers), then the port. Note its size in lines.
4. The first adapter, every caller and every wake source moved to `adapterFor` through intake, then the architecture check made strict. Note the adapter's size in lines.
5. The model port: its contract, both companies' policies, `callModel`, and the architecture check that fails on any other model call. Prove zero bytes: point a forbidden provider at a recording endpoint and run the reference day; it must record nothing.
6. The sleep drills on the reference day: kill the worker at 08:15 while the 08:00 task sleeps (it wakes from the record, keeps the pending decision, sends no duplicate alert), and deliver the 08:30 debit (it wakes the same task, not a new one).
7. Build the `adapter-conformance` and `model-port` eval suites below, and run every earlier suite through the port: from recorded answers, then live once within the budget you approve. Any difference from the step 2 baseline is a bug in the adapter until you have shown otherwise.

#### Evidence to commit

The port and its tests, the adapter, `src/models/` and both companies' model policies, the strict architecture check, `evals/cases/adapter-conformance/` and `evals/cases/model-port/`, the comparison with the baseline, both sizes and the zero-bytes proof in `NOTES.md`, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Import a runtime package in one of your buddy's tools on a throwaway branch, and add a model call outside `src/models/`; their architecture check must fail on both. Then run their kill drill: the 08:00 task must wake at 08:30 with no duplicate alert. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 12: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 12 (the port's shape) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 8

Plan about 10 to 15 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 12: work items 4 to 7, then tag `step-12-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 8.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 12.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 12 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 9](class-09.md)'s page.

**What you need:** Claude Pro and API credit under your spending limits; a recording endpoint for the forbidden-provider proof (a Worker you deploy is enough). **Lower cost:** the port tests and both suites run from recorded answers; approve one live run within a set budget.

---

← [Class 7](class-07.md) · [All classes](README.md) · [Class 9](class-09.md) →
