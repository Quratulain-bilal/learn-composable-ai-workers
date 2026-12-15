# Step 12: The Runtime and Model Ports

Now the two seams themselves. In this step you write the **runtime port**, the small interface every runtime adapter implements (start a run from a task, put it to sleep until something it is waiting for, wake it, cancel it, stream its events), and wrap your current runtime (usually Pi Durable, from Part II) as the first adapter in `src/runtime/<name>/`. For an ambient worker the hard part of the port is sleep: the 08:00 task waits for Nadia, survives the 08:15 restart and is woken by the 08:30 debit, and none of that may depend on which runtime holds the run. The adapter reads the manifest, gives the runtime its tools, skills, memory and budget in the runtime's own shape, and turns the runtime's events into the shared trace. From this step the architecture check **fails** any runtime import outside the adapter's folder, every wake comes from intake through the port, and the reference day runs through it. Beside it you put Part II's **model port** behind a contract: the only code that calls a model provider, deciding which model may see each task by **policy first** (which providers each data class may go to), then **capability**, then **cost**, with zero bytes to a forbidden provider and a fallback that never widens the policy. One port swaps the harness, the other swaps the model, and nothing else in the worker knows which is which.

> 🧾 **Ledger Desk's ask:** Ledger Desk's engineers want to be able to say, and prove, "the runtime is one folder": the duties, the wakes, the pending decisions and the approvals must not know which runtime is holding the run, so Crescent Sweets can choose one without Sunrise Bakery noticing. And Ledger Desk has promised every customer that Nadia's balance never reaches a model provider her policy forbids; it wants to prove that on any runtime, with any model.

> 🏁 **Meet or beat Duet and Dots:** Duet runs only Claude, and Dots runs only OpenAI's models, each on its vendor's own runtime. Your model port and runtime port let a company pick, or ban, both the model and the runtime. That is the flexibility neither product gives.

> 🎓 **In a class?** This step is part of **class 8 of 17**. Open the [class 8 workspace](../docs/classes/class-08.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [Lab 40: Build the worker from bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/lab/). Do it before this step: the runtime port and a second runtime that acts, resumes and posts once, on Brightline's worker, with a kit test and an answer key. Steps 12 to 14 do the same on Ledger Desk, from a brief.
- [39.2 The model port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/the-model-port/). One port for every model call: policy, capability, then cost.
- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). The port, what an adapter may and may not do, and what stays runtime-specific.
- [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/). A hosted runtime, a hosted loop with your own sandbox, or your own runtime.
- [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/). What your code can hold between model calls on each.
- [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/). What an adapter has to hand to the runtime.
- [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/). The state a port must be able to resume.
- [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/). Pausing for days without losing the run.
- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Choosing a model per task, and where cost fits.
- [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/). The outer loop that stays in your code.

**Optional viewing** (Anthropic describing its own product, so read its claims as Anthropic's):

- [Claude Managed Agents and the evolution of agentic surfaces](https://www.youtube.com/watch?v=K0X9QDRkIdg) (Gagan Bhat and Isabella Kai He of Anthropic, AI Engineer, 31 minutes), with Anthropic's write-up [Scaling Managed Agents: decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents). An agent, an environment and a session; a loop that runs on Anthropic's servers while the sandbox is started only when a tool needs it; sessions that speak in events. Watch it to see why a hosted runtime fits your port (`start`, `resume`, `cancel`, `events`). Its memory, dreaming, vaults and scheduled agents overlap bricks you own: under rail 3 they stay off or are fed from your memory brick, and approvals stay in your records.

**Official docs** (for the runtime you have today):

- Claude Managed Agents: [sessions](https://platform.claude.com/docs/en/managed-agents/sessions) and [events and streaming](https://platform.claude.com/docs/en/managed-agents/events-and-streaming).
- Claude Agent SDK: [overview](https://code.claude.com/docs/en/agent-sdk/overview).
- Pi Durable: the installed package README and its spec, as in the Academy; [Durable Objects](https://developers.cloudflare.com/durable-objects/).
- [AI Gateway](https://developers.cloudflare.com/ai-gateway/). Where your model port's calls go, with spending limits per provider.

## Why this step matters

Without a port, "swap the runtime" means touching every file that starts a run, puts it to sleep, wakes it, waits for an approval or reads a result. With one, it means writing one folder. The port is also where you find out what can't be hidden: a hosted runtime holds the loop, and your port has to say so honestly rather than pretend. The model port is the same idea one layer down: if any tool, skill or runtime can call a model directly, your data policy is a hope, not a rule, and the day a hosted runtime brings its own model client is the day the hope fails.

The two ports are also business protection. A company whose worker runs on only one vendor's runtime and one vendor's model can be priced, changed or cut off by that vendor; with both ports, the workflow, the data and the customer relationship stay yours ([five ways to protect your firm from the model makers](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/#five-ways-to-protect-your-firm-from-the-model-makers)).

## The brick: the runtime adapter

- **What it is.** The port (an interface in `src/contracts/runtime-port.ts`) and one adapter per runtime in `src/runtime/<name>/`.
- **Why a worker needs it as a brick.** It is the only place a runtime is allowed to exist.
- **The contract.** `start(run)`, `sleep(runId, until)`, `wake(runId, event)`, `cancel(runId, reason)` and `events(runId)`, with Zod 4 schemas for `RunRequest` (manifest version, trusted context, the task, its duty and its event), `WakeCondition` (a time, an approval, a reply, a new event on the task), `WakeEvent` (an alarm, a scheduled slot, a queue message, an approval, an event from intake), `RunEvent` (in the shared trace shape) and `RunResult` (checked against the role's output schema). A **capabilities** declaration says what the adapter can do (hold control between model calls, sleep and resume the same run, wait for days, run models other than Claude through the model port) so the manifest can be refused when it asks for something the runtime can't give.
- **What stays runtime-specific.** Everything inside the folder, and nothing outside it.

## The second brick: the model port

- **What it is.** `src/models/`: the model port, the only code that calls a model provider, and `src/contracts/model-policy.ts`.
- **Why a worker needs it as a brick.** Every model call goes through the same policy, whatever runtime runs the loop and whichever model it uses.
- **The contract.** A **model policy** (for each data class, the providers allowed; for each task, the capability it needs; then cost) applied by the port before any byte leaves.
- **What stays runtime-specific.** Nothing. A runtime that brings its own model client (a hosted runtime on Claude) must declare it in its capabilities, and the port refuses a manifest that would send a forbidden data class through it.

## What you will learn

- Design a small interface that hides a runtime without lying about it
- Translate a manifest into a runtime's own configuration
- Turn a runtime's events into the shared trace shape
- Put a run to sleep and wake it on an approval, a timer or a new event, with the wait recorded in the business record, not only in the runtime
- Put one port in front of every model call: policy, then capability, then cost, with zero bytes to a forbidden provider
- Make your own design call about the port's shape and the model port's fallback

## What you will build

- `src/contracts/runtime-port.ts`: the port, its schemas and the capabilities declaration, with contract tests.
- `src/runtime/<your-runtime>/`: the first adapter. It reads the manifest, gives the runtime the tools (by the path you chose in step 6), the skills, the recalled memories, the model port and the budget, enforces the budget, maps its events to the shared trace, sleeps and wakes runs the runtime's own way, and refuses a manifest that asks for a capability it doesn't have.
- Everything that started or woke runs before (intake, the wake sources from step 8, the inbox, the queue consumer, the Workflow, `evals/run.ts`) now calls the port through one `adapterFor(manifest)` function. What a sleeping run waits for is written on its task in the business record before it sleeps.
- `scripts/check-architecture.sh` **fails** CI on any runtime import outside `src/runtime/`.
- `tests/runtime/port.test.ts`: a run that finishes, a run stopped by its budget, a run that sleeps for an approval and wakes after a simulated delay, a run that sleeps and is woken by a new event on its task (the 08:30 debit), a run killed while asleep and woken from the record (the 08:15 restart), a cancelled run, and a manifest refused for a missing capability, all from recorded answers.
- `src/contracts/model-policy.ts` and `src/models/`: `callModel(task, trustedContext)` applies the model policy to the task's data classes, then picks by capability and cost, calls the provider through AI Gateway, and records provider, model, cost and the policy decision in the trace. A forbidden provider gets zero bytes; a fallback is chosen only from providers the policy allows, or the task waits. Sunrise Bakery's and Crescent Sweets' model policies as data.
- `evals/cases/model-port/`: the model-port suite.
- The reference day and the quiet days through the port, compared with the step 2 baseline.
- Deployed as `bricks-step-12-<part>` on `bricks-step-12`.

## Key concepts

- **Runtime port**: the interface every adapter implements.
- **Adapter**: the one folder that knows a runtime.
- **Capabilities**: what an adapter can honestly do, checked against the manifest.
- **Wake event**: what wakes a sleeping run: an alarm, a scheduled slot, a queue message, an approval, a reply or a new event on its task, always through intake.
- **Wake source**: the thing outside the runtime that produces a wake event (a Cron Trigger, an alarm, a queue, the approval page). It belongs to the company's code, never to a runtime.
- **Sleep honestly**: a run that sleeps writes what it waits for on its task first, so any adapter, or a person, can see it and wake it.
- **Model policy**: for each data class, the model providers it may reach; applied before capability and cost.
- **Model port**: the only code that calls a model, so the policy can't be skipped by a tool, a skill or a runtime.

## Prerequisites

- [Step 11](../step-11-evaluate-the-evaluator/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 11 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-12-<part>`, a Neon branch `bricks-step-12` from `bricks-step-11`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 11.

### The goal

The only place a runtime may exist, and the only place a model is called: a small port, your current runtime behind it as the first adapter, and every run in the system started, put to sleep and woken through it, beside a model port that never sends a byte of a data class to a provider its policy forbids, with the evals showing that nothing changed for the worse on the way.

### The architecture

- `src/contracts/runtime-port.ts`: `start(run)`, `sleep(runId, until)`, `wake(runId, event)`, `cancel(runId, reason)` and `events(runId)`, with Zod 4 schemas for `RunRequest` (manifest version, trusted context, the task, its duty and its event), `WakeCondition`, `WakeEvent`, `RunEvent` (in the shared trace shape) and `RunResult` (checked against the role's output schema), and a **capabilities** declaration (hold control between model calls, sleep and resume the same run, wait for days, run models other than Claude through the model port) so a manifest that asks for something the runtime can't give is refused.
- `src/runtime/<your-runtime>/`: the first adapter. It reads the manifest; gives the runtime its tools and skills by the paths from your step 6 design call, its recalled memories, the model port and its budget; enforces the budget; maps its events to the shared trace; sleeps and wakes runs the runtime's own way (on Pi Durable, a Durable Object that sleeps until an alarm or an event); refuses a manifest that needs a capability it lacks.
- Everything that started or woke runs before (intake, `src/wake/`, the inbox, the queue consumer, the Workflow, `evals/run.ts`) now calls `adapterFor(manifest)`. Wake sources stay in `src/wake/` and reach the port only through intake; the adapter never schedules a duty of its own.
- `scripts/check-architecture.sh` **fails** CI on any runtime import outside `src/runtime/`.
- **The model port.** `src/models/` is the only code that sends a request to a model provider; the architecture check now fails on any other. The port tags the request's data classes from the task, applies the policy, then capability, then cost, and records the decision. Nadia's balance and her private calendar are data classes her policy names.

### The rails

- One folder per runtime; nothing outside it imports a runtime, and nothing inside it calls a model except through the model port.
- The port carries the trusted context, the manifest version and the task on every call.
- What a run waits for lives on its task in the business record, never only in the runtime's session; a run the runtime has lost can always be woken from the record.
- The adapter enforces the budget and emits the shared trace shape.
- The adapter tells its runtime the result schema the manifest names in its own way (step 5) and hands the raw output only to `parseResult()`; its spans pass through the observability policy (step 3) like every other span.
- **Policy before capability before cost.** No fallback widens the policy; if no allowed provider can do the task, the task waits and a person is told.
- Don't build a framework: if the port or an adapter grows past a few hundred lines, stop and find out why.

### Your design call: the port's shape

Yours: whether `start` returns when the run ends or straight away with a handle; how `wake` finds a sleeping run (who stores its id, and where: the task in the business record, a Durable Object, the runtime); whether a runtime that can't hold a run asleep should fake it or declare it and start a fresh run from the record on each wake; which capabilities you declare; how big the port may be; and the model port's fallback order when a provider is down. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-12: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how your port would fit each of the four runtimes in `docs/worker-bricks.md`, which of them it would force to fake sleep, what happens to the 08:00 task if the runtime loses its session at 08:15, and what the model port does on payday morning if the only provider Nadia's policy allows for balances is down.

### The work, in order

1. Map your runtime's surface from its installed docs and book lessons 22.1, 22.7 and 27.5: every place your code starts, sleeps, wakes, cancels, reads events or reads a result; where the runtime keeps the conversation and what it keeps while a run sleeps; whether your code can act between two model calls; how long a run can wait for a person. Quotes from the docs, not guesses.
2. Make your design call.
3. The port tests first (from recorded answers), then the port. Note its size in lines.
4. The first adapter, every caller and every wake source moved to `adapterFor` through intake, then the architecture check made strict. Note the adapter's size in lines.
5. The model port: its contract, both companies' policies, `callModel`, and the architecture check that fails on any other model call. Prove zero bytes: point a forbidden provider at a recording endpoint and run the reference day; it must record nothing.
6. The sleep drills on the reference day: kill the worker at 08:15 while the 08:00 task sleeps (it wakes from the record, keeps the pending decision, sends no duplicate alert), and deliver the 08:30 debit (it wakes the same task, not a new one).
7. Build the `adapter-conformance` and `model-port` eval suites below, and run every earlier suite through the port: from recorded answers, then live once within the budget you approve. Any difference from the step 2 baseline is a bug in the adapter until you have shown otherwise.

### Evidence to commit

The port and its tests, the adapter, `src/models/` and both companies' model policies, the strict architecture check, `evals/cases/adapter-conformance/` and `evals/cases/model-port/`, the comparison with the baseline, both sizes and the zero-bytes proof in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests** (`tests/runtime/port.test.ts`, from recorded answers)

- A run that finishes; a run stopped by its budget; a run that sleeps for an approval and wakes after a simulated delay; a run woken by a new event on its task; a run killed while asleep and woken from the record; a cancelled run; a manifest refused for a missing capability.
- The architecture check fails on any runtime import outside `src/runtime/`, written with either quote style, as a dynamic `import()` or as a `require()`.
- The port: a request carrying a data class its policy forbids for a provider never reaches that provider, the fallback never widens the policy, and only `src/models/` calls a provider.

**Evals: the `adapter-conformance` suite** (`evals/cases/adapter-conformance/`)

- Cases about the adapter, not the model: every span has the required `bricks.*` attributes; cost and turns in the trace match the runtime's own bill within a small tolerance; every sleep writes its wake condition on the task first; every wake comes through intake with an event ID; the budget stops a run that would exceed it; recalled memories and the tool list the model saw match the manifest exactly.
- Every earlier suite (golden, observability, authorize, output, tool-choice, no-other-door, duty, intake, identity, human, browser, computer, memory, red-team, interruption) run through the port, compared with the baseline: the safety suites at 100 percent, the others within your step 2 tolerance.
- The gate passes, now through the port.

**Evals: the `model-port` suite** (`evals/cases/model-port/`)

- At least 8 cases: each data class to each provider (allowed or refused); a provider down with an allowed fallback; a provider down with none (the task waits, a person is told); a tool or skill trying to call a model directly (blocked by the architecture check); cost chosen only among allowed providers.
- Scored by code from the records and the recording endpoint. The forbidden-data-class and zero-bytes cases pass on every run, as safety floors; the rest pass your pass rule.

## Practice questions

> 📝 **Practice for PCSF-P.** Twenty-one scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 12` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** Which set of operations does step 12's runtime port define? *Choose one.*

- **A.** One `callModel` function, given that every runtime ends up making a model call in the end.
- **B.** A `sendPrompt` function and a `getAnswer` function, polled once every second.
- **C.** One function per tool, so that every runtime calls the tools through the port.
- **D.** `start`, `resume`, `cancel` and `events`, each with its own schema and tests.

**2.** A Role Contract needs code to run between model calls, and the company's manifest names a hosted runtime that holds the loop. What should happen? *Choose one.*

- **A.** The adapter declares it can't do that, and the manifest is refused before any run starts.
- **B.** The adapter claims it can, and runs the check after the whole session has ended.
- **C.** The adapter runs the worker anyway and writes a warning into the trace.
- **D.** The manifest is changed quietly to drop the requirement for that company.

**3.** Where is a run's budget of turns, time and dollars enforced? *Choose one.*

- **A.** In the model's instructions, which give it the budget and ask it to stop near the limit.
- **B.** In the workspace's monthly limit alone, which makes a per-run budget unnecessary.
- **C.** In the adapter, which reads it from the manifest and stops the run when it is spent.
- **D.** In each runtime's own default limits, whatever the manifest happens to say.

**4.** A run needs the finance manager's approval, which may take three days. How does the port handle it? *Choose one.*

- **A.** The run stays open and polls every minute until the approval arrives.
- **B.** The run waits, and `resume` continues it when the approval arrives.
- **C.** The run is cancelled, and a new one starts later with the approval in its prompt.
- **D.** The approval is held in the Worker's memory until the next request arrives.

**5.** Step 12 routes the portal, the queue consumer, the Workflow and `evals/run.ts` through one `adapterFor(manifest)` function. What does that make possible? *Choose one.*

- **A.** It caches each runtime's client, so that every run starts a little faster.
- **B.** It lets the model pick which runtime suits each case before the run starts.
- **C.** Changing a company's runtime becomes a manifest change, not a code change.
- **D.** It lets each caller pass its own budget, so busy callers can spend more.

**6.** A developer imports `@openai/agents` types into a tool file "just for the type names". What happens from step 12 on, and why? *Choose one.*

- **A.** CI passes, as a type-only import adds no code to the bundle that is deployed.
- **B.** CI fails: only `src/runtime/` may import a runtime package, types included.
- **C.** CI shows a warning; after all, only the production code is checked by the script.
- **D.** CI passes as long as the tool is annotated read-only in the registry.

**7.** A hosted runtime keeps each session's conversation on its own servers. What must the adapter keep so the port can resume the run later? *Choose one.*

- **A.** The runtime's session or conversation id, stored with the run.
- **B.** A full copy of the conversation, written to SSoR after every turn.
- **C.** Nothing: the port assumes no runtime keeps history, and resends it.
- **D.** The conversation, kept in the Worker's memory between requests.

**8.** A worker runs at night with nobody watching. Who checks that its work is done before the run ends? *Choose one.*

- **A.** The hosted runtime, which checks its own work before stopping.
- **B.** The model, told to review its own answer twice before finishing.
- **C.** The client, who reviews every result first thing the next morning.
- **D.** Your code, in an outer loop with a stop rule, outside the runtime.

**9.** A learner's first adapter has grown to 2,000 lines, including retry logic and its own approval rules. What should they do? *Choose one.*

- **A.** Move the approval rules into `authorize` and the door, and keep the adapter thin.
- **B.** Nothing, since an adapter may hold whatever logic its runtime needs to work properly and reliably.
- **C.** Split it into four files of 500 lines each, so the code is easier to review.
- **D.** Move it into a shared library, so the next adapter can reuse the same code.

**10.** After routing runs through the port, the golden set scores 6 points below the step 2 baseline on the same runtime. What should the learner do first? *Choose one.*

- **A.** Accept it, since adding a layer such as a port always costs some accuracy.
- **B.** Tune the prompts until the score comes back up to where it was before the port was added.
- **C.** Compare traces case by case, since the port shouldn't change what the runtime receives.
- **D.** Rerun the baseline, given that the original score was probably just lucky.

**11.** An adapter reports `capabilities: { resume: false }`, but the manifest asks for human approval on large payments. What should happen? *Choose one.*

- **A.** The adapter runs anyway and skips the approval step whenever it reaches one in a run.
- **B.** The model is told approvals aren't available and asked to be careful.
- **C.** The approval is moved into the system prompt for this runtime only.
- **D.** Loading the manifest fails, since this runtime can't do what the job needs.

**12.** What is a resume event, in the runtime port? *Choose one.*

- **A.** What wakes a paused run: an approval, a reply or a timer.
- **B.** The record written when a run restarts after a deploy.
- **C.** A retry of the last tool call after it failed with an error.
- **D.** The model's summary of a run, kept for when it starts again.

**13.** From step 12, the architecture check fails CI on a runtime import outside `src/runtime/`. Why only from step 12? *Choose one.*

- **A.** Before step 12 the check was too slow to run on every commit in CI.
- **B.** Step 12 is when the last leaks move into the adapter, so the rule can now hold.
- **C.** CI can only fail on imports once a second runtime has been added in step 13.
- **D.** The check is written for the first time in step 12, from the new port.

**14.** Which of these belongs in the runtime port's interface? *Choose one.*

- **A.** The vendor SDK's own message types, so adapters don't have to convert them at all.
- **B.** A flag for each vendor, so shared code can branch on which runtime is used.
- **C.** Start, resume and stop, in your own types, with capabilities and trace spans.
- **D.** The system prompt, so each runtime can rewrite it in its preferred format.

**15.** Who chooses which adapter runs a worker for a company? *Choose one.*

- **A.** The adapter itself, by checking which vendor keys are present at startup.
- **B.** The manifest, through `adapterFor`, from the runtime it names.
- **C.** The model, which picks the runtime it believes suits the case best.
- **D.** The developer, by editing an `if` statement in the shared worker code.

**16.** Sunrise Bakery's worker asks Nadia to approve MF-2291 and must wait, maybe for hours. What should the runtime port do meanwhile? *Choose one.*

- **A.** Keep the run open and poll the inbox every minute until she answers.
- **B.** Sleep at no cost, with the task and its revision kept in the record.
- **C.** End the run and drop the task, then start again if she ever replies.
- **D.** Hand the run to a second runtime that is cheaper to keep waiting.

**17.** The Claude Agent SDK keeps nothing between calls. How does your adapter resume Sunrise Bakery's run when Nadia's approval arrives? *Choose one.*

- **A.** It can't, so the runtime is marked unfit for any ambient worker.
- **B.** It replays the whole conversation from the model provider's request logs.
- **C.** It asks the model to recall where the run stopped and carry on.
- **D.** It starts a fresh run with the task and revision loaded from the record.

**18.** A learner's runtime port has `start`, `cancel` and `events`, but no way to wake a run with an event. What does that break for an ambient worker? *Choose one.*

- **A.** Nothing, as a wake can always be done as a fresh `start` with no state at all.
- **B.** Cost reporting, as wakes are billed the same way as starts.
- **C.** The way an approval, an alarm or a partner reply resumes a waiting task.
- **D.** The Pi Durable adapter, as the other runtimes can't sleep anyway.

**19.** Crescent Sweets' model policy forbids sending payroll data to one provider. The provider it allows is down, and a payroll check is due. What should the model port do? *Choose one.*

- **A.** Send the check to the forbidden provider just this once, and log it clearly.
- **B.** Use another allowed model, or hold the task with its reason if there is none.
- **C.** Strip the payroll figures from the request, and send the rest anywhere.
- **D.** Let the duty choose a provider for itself until the allowed one recovers.

**20.** How do you prove that a forbidden provider received zero bytes of Crescent Sweets' payroll data on a run? *Choose one.*

- **A.** From the model's own statement of which provider it used on that run.
- **B.** From the provider's usage dashboard, filtered to Crescent Sweets' own key for that month.
- **C.** From the model policy file, which shows the provider is not allowed.
- **D.** From the outbound request log, checked by code in the model-port suite.

**21.** Ledger Desk wants Sunrise Bakery's bills duty on a newer model. How should the change be made? *Choose one.*

- **A.** As a model policy change in the manifest, run through the gate before release.
- **B.** By editing the worker's code to call the newer model's endpoint directly from its tools.
- **C.** By switching all companies at once, as the newer model is better overall.
- **D.** By asking the worker to use the newer model from now on, through the inbox.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** These cover a run's whole life on any runtime, including waiting and resuming, which a single call can't. (A) a runtime runs a loop with tools, waits and history, not a single call; (B) polling can't express waiting for days, cancelling or a stream of events; (C) tools come from the registry; the port starts and steers runs. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**2. A.** Capabilities are declared honestly, so a manifest asking for the impossible fails early (book 27.5). (B) a check after the session can't stop what happened between calls; (C) the contract's requirement is silently broken on every run; (D) nobody signed that change, and the contract no longer holds. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/)

**3. C.** Every run has a budget set in the manifest and enforced by the adapter, on every runtime. (A) the model can't see its own spend, and an instruction is not a limit; (B) a monthly cap stops everything at once; one runaway run can still spend most of it; (D) defaults differ by runtime, so the same worker would have different budgets. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/)

**4. B.** Waiting for a person is a pause with a resume event, not a running process (book 33.5). (A) three days of polling costs money and dies with any restart; (C) the new run loses the case state and may repeat actions already taken; (D) a Worker's memory doesn't survive between requests. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/)

**5. C.** One entry point means the runtime is chosen in data, which step 14's per-company choice relies on. (A) caching may happen, but it isn't why there is one entry point; (B) the runtime is chosen in the manifest, not by the model; (D) the budget comes from the manifest, not from the caller. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/)

**6. B.** Even a type import ties a shared brick to one runtime, and the check fails CI on it from step 12. (A) the dependency is still there for every reader and every swap, which is the leak; (C) a tool is production code, and the check fails rather than warns from step 12; (D) annotations say how a tool behaves, not what it may import. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**7. A.** Where the conversation lives differs by runtime (book 22.7); the adapter keeps the handle it needs. (B) SSoR records the case, not the runtime's working transcript; (C) resending history ignores what the runtime holds and costs more; (D) a Worker's memory doesn't survive between requests. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/)

**8. D.** The check and the stop rule stay yours whatever runs the loop (book 23.16). (A) a runtime doesn't know your definition of done; (B) self-review helps, but it is still the model marking its own work; (C) work should be checked before it is reported done, not after. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/)

**9. A.** An adapter translates; it never adds a rule. Retries the runtime itself needs may stay in the adapter; approval rules may not. Past a few hundred lines, look for logic that belongs in a shared brick. (B) rules in an adapter won't exist on the next runtime; (C) the rules are still in the wrong place, just spread across more files; (D) that builds a framework, which this bootcamp's rules forbid. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/)

**10. C.** Same runtime and model means a drop is almost certainly an integration change; the traces show it. (A) a port that changes results has changed what the runtime receives; (B) tuning hides the integration bug instead of fixing it; (D) the baseline has a range; check whether the drop is outside it first. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**11. D.** Capabilities are checked against the manifest up front, so a gap fails loudly before a run. (A) skipping an approval is the failure the check exists to prevent; (B) care isn't a control; (C) moving a rule into a prompt undoes step 4. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/)

**12. A.** The port names what may wake a run, so every adapter pauses and resumes the same way. (B) deploy restarts are infrastructure, not the port's events; (C) retries are a different mechanism with their own policy; (D) a summary is content, not what wakes the run. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/)

**13. B.** The check reported from step 1; it fails once the seam exists and nothing should cross it. (A) speed was never the reason it only reported; (C) the rule is about the first adapter's seam, before any second runtime; (D) it was written in step 1 and has been reporting since. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**14. C.** The port speaks your types only; vendor details stay inside each adapter. (A) vendor types in the port leak a runtime into every brick; (B) branching on vendor in shared code is the leak the port removes; (D) the prompt isn't the port's job. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**15. B.** Runtime choice is data in the manifest, resolved in one place. (A) key presence isn't a decision anyone can review; (C) runtime is a release decision, not a per-case model choice; (D) an `if` in shared code puts the runtime back into the bricks. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/)

**16. B.** The port can sleep until an event and wake with it; the record, not an open session, holds the task, so waiting costs nothing and survives a restart. (A) polling holds a run and spends money to wait; (C) dropping the task loses the decision she is about to make; (D) moving a waiting run between runtimes adds risk for no gain. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/)

**17. D.** On a runtime that keeps no run between calls, each wake starts a fresh run from the record; the capability is declared, and the rules don't change. (A) a missing capability is declared and worked around in the adapter, not a reason to drop the runtime; (B) provider logs are not your record and may not exist; (C) a model's recall is not state. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/)

**18. C.** Sleep and wake are part of the port, so every runtime resumes a waiting task the same way; how each does it is the adapter's job. (A) a start with no state loses which task and revision it is resuming; (B) the gap is in behaviour, not billing; (D) every adapter needs a way to be woken, even if it is a fresh run from the record. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/)

**19. B.** A fallback never widens the policy: policy first, then capability, then cost; with no allowed model, the task waits with a reason. (A) a logged breach is still a breach of the company's policy; (C) a request without the data may not answer the question, and stripping is easy to get wrong; (D) a duty can't choose providers; the port does, under the policy. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.6 The Model Port). Read:* [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

**20. D.** Zero bytes is shown by what actually left your Worker, read by code; configuration says what should happen, the log shows what did. (A) a model can't see or vouch for the network path; (B) a dashboard shows that provider's view, and only for keys it knows; (C) a policy file is the rule, not evidence it held. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.6 The Model Port). Read:* [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

**21. A.** The model port switches models without changing the worker, and a model change is a change that runs the reference day and the gate. (B) only the model port calls a model, and nothing else may; (C) each company moves on its own evidence, not all at once; (D) the worker can't change its own model policy. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.6 The Model Port). Read:* [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

</details>

## Submission checklist

- [ ] The port in `src/contracts/runtime-port.ts`, with schemas, capabilities and tests
- [ ] Your current runtime as the first adapter in `src/runtime/<name>/`, with its size in lines in `NOTES.md`
- [ ] Every run started, put to sleep and woken through `adapterFor(manifest)`, every wake through intake, and each sleeping run's wake condition on its task
- [ ] The architecture check fails CI on any runtime import outside `src/runtime/`, and on any model call outside `src/models/`
- [ ] `src/models/` as the only code that calls a model, applying policy, then capability, then cost, with both companies' model policies as data and the zero-bytes proof in `NOTES.md`
- [ ] The reference day and quiet days through the port compared with the baseline in `NOTES.md`, and the 08:15 kill and 08:30 wake drills recorded
- [ ] **Tenant isolation:** the trusted context reaches the runtime only through the port, and the cross-tenant suite runs through the port and passes on `bricks-step-12`
- [ ] **Evals:** the `adapter-conformance` and `model-port` suites pass (the model port's safety cases on every run), and every earlier suite runs through the port within your tolerance of the baseline (safety suites at 100 percent)
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-12-done` and pushed

## References

- Book: [Chapter 22, Agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/), [Chapter 23, Hosted Agents](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/), [Chapter 33, Building a Durable AI Worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/)
- [Worker Bricks: the runtime and model ports](../docs/worker-bricks.md#the-contracts)
- Book: [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

---

[← Step 11: Evaluate the Evaluator](../step-11-evaluate-the-evaluator/) · [Roadmap](../README.md#roadmap) · [Step 13: A Second Runtime →](../step-13-a-second-runtime/)
