# Step 10: The Runtime Port

Now the seam itself. In this step you write the **runtime port**, the small interface every runtime adapter implements (start a run, resume it after an approval or a reply, cancel it, stream its events), and wrap your current runtime as the first adapter in `src/runtime/<name>/`. The adapter reads the manifest, gives the runtime its tools, skills, memory and budget in the runtime's own shape, and turns the runtime's events into the shared trace. From this step the architecture check **fails** any runtime import outside the adapter's folder, and the golden set runs through the port.

> 🏬 **Stockroom's ask:** Stockroom's engineers want to be able to say, and prove, "the runtime is one folder". Everything else must not know which runtime it is talking to.

## Learn first

- [38.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). The port, what an adapter may and may not do, and what stays runtime-specific.
- [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/). A hosted runtime, a hosted loop with your own sandbox, or your own runtime.
- [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/). What your code can hold between model calls on each.
- [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/). What an adapter has to hand to the runtime.
- [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/). The state a port must be able to resume.
- [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/). Pausing for days without losing the run.
- [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/). The outer loop that stays in your code.

**Optional viewing** (Anthropic describing its own product, so read its claims as Anthropic's):

- [Claude Managed Agents and the evolution of agentic surfaces](https://www.youtube.com/watch?v=K0X9QDRkIdg) (Gagan Bhat and Isabella Kai He of Anthropic, AI Engineer, 31 minutes), with Anthropic's write-up [Scaling Managed Agents: decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents). An agent, an environment and a session; a loop that runs on Anthropic's servers while the sandbox is started only when a tool needs it; sessions that speak in events. Watch it to see why a hosted runtime fits your port (`start`, `resume`, `cancel`, `events`). Its memory, dreaming, vaults and scheduled agents overlap bricks you own: under rail 3 they stay off or are fed from your memory brick, and approvals stay in your records.

**Official docs** (for the runtime you have today):

- Claude Managed Agents: [sessions](https://platform.claude.com/docs/en/managed-agents/sessions) and [events and streaming](https://platform.claude.com/docs/en/managed-agents/events-and-streaming).
- Claude Agent SDK: [overview](https://code.claude.com/docs/en/agent-sdk/overview).
- Pi Durable: the installed package README and its spec, as in the Academy; [Durable Objects](https://developers.cloudflare.com/durable-objects/).

## Why this step matters

Without a port, "swap the runtime" means touching every file that starts a run, waits for an approval or reads a result. With one, it means writing one folder. The port is also where you find out what can't be hidden: a hosted runtime holds the loop, and your port has to say so honestly rather than pretend.

## The brick: the runtime adapter

- **What it is.** The port (an interface in `src/contracts/runtime-port.ts`) and one adapter per runtime in `src/runtime/<name>/`.
- **Why a worker needs it as a brick.** It is the only place a runtime is allowed to exist.
- **The contract.** `start(run)`, `resume(runId, event)`, `cancel(runId, reason)` and `events(runId)`, with Zod 4 schemas for `RunRequest` (manifest version, trusted context, input), `ResumeEvent` (an approval, a reply, a timer), `RunEvent` (in the shared trace shape) and `RunResult` (checked against the role's output schema). A **capabilities** declaration says what the adapter can do (hold control between model calls, wait for days, run models other than Claude) so the manifest can be refused when it asks for something the runtime can't give.
- **What stays runtime-specific.** Everything inside the folder, and nothing outside it.

## What you will learn

- Design a small interface that hides a runtime without lying about it
- Translate a manifest into a runtime's own configuration
- Turn a runtime's events into the shared trace shape
- Pause and resume a run across an approval
- Make your own design call about the port's shape

## What you will build

- `src/contracts/runtime-port.ts`: the port, its schemas and the capabilities declaration, with contract tests.
- `src/runtime/<your-runtime>/`: the first adapter. It reads the manifest, gives the runtime the tools (by the path you chose in step 6), the skills, the recalled memories and the budget, enforces the budget, maps its events to the shared trace, and refuses a manifest that asks for a capability it doesn't have.
- Everything that started runs before (the portal, the queue consumer, the Workflow, `evals/run.ts`) now calls the port through one `adapterFor(manifest)` function.
- `scripts/check-architecture.sh` **fails** CI on any runtime import outside `src/runtime/`.
- `tests/runtime/port.test.ts`: a run that finishes, a run stopped by its budget, a run that waits for an approval and resumes after a simulated delay, a cancelled run, and a manifest refused for a missing capability, all from recorded answers.
- The golden set through the port, compared with the step 2 baseline.
- Deployed as `bricks-step-10-<part>` on `bricks-step-10`.

## Key concepts

- **Runtime port**: the interface every adapter implements.
- **Adapter**: the one folder that knows a runtime.
- **Capabilities**: what an adapter can honestly do, checked against the manifest.
- **Resume event**: what wakes a paused run: an approval, a reply or a timer.

## Prerequisites

- [Step 9](../step-09-evaluate-the-evaluator/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Open a new thread for this step in your bootcamp's Claude project. Copy your step 9 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-10-<part>`, a Neon branch `bricks-step-10` from `bricks-step-09`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 9.

### The goal

The only place a runtime may exist: a small port, your current runtime behind it as the first adapter, and every run in the system started through it, with the evals showing that nothing changed for the worse on the way.

### The architecture

- `src/contracts/runtime-port.ts`: `start(run)`, `resume(runId, event)`, `cancel(runId, reason)` and `events(runId)`, with Zod 4 schemas for `RunRequest` (manifest version, trusted context, input), `ResumeEvent` (an approval, a reply, a timer), `RunEvent` (in the shared trace shape) and `RunResult` (checked against the role's output schema), and a **capabilities** declaration (hold control between model calls, wait for days, run models other than Claude) so a manifest that asks for something the runtime can't give is refused.
- `src/runtime/<your-runtime>/`: the first adapter. It reads the manifest; gives the runtime its tools and skills by the paths from your step 6 design call, its recalled memories and its budget; enforces the budget; maps its events to the shared trace; refuses a manifest that needs a capability it lacks.
- Everything that started runs before (the portal, the queue consumer, the Workflow, `evals/run.ts`) now calls `adapterFor(manifest)`.
- `scripts/check-architecture.sh` **fails** CI on any runtime import outside `src/runtime/`.

### The rails

- One folder per runtime; nothing outside it imports a runtime.
- The port carries the trusted context and the manifest version on every call.
- The adapter enforces the budget and emits the shared trace shape.
- The adapter tells its runtime the result schema the manifest names in its own way (step 5) and hands the raw output only to `parseResult()`; its spans pass through the observability policy (step 3) like every other span.
- Don't build a framework: if the port or an adapter grows past a few hundred lines, stop and find out why.

### Your design call: the port's shape

Yours: whether `start` returns when the run ends or straight away with a handle; how `resume` finds a paused run (who stores its id, and where: the case file, a Durable Object, the runtime); which capabilities you declare; and how big the port may be. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-10: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how your port would fit each of the four runtimes in `docs/worker-bricks.md`, and which of them it would force to fake something.

### The work, in order

1. Map your runtime's surface from its installed docs and book lessons 22.1, 22.7 and 27.5: every place your code starts, waits, resumes, cancels, reads events or reads a result; where the runtime keeps the conversation; whether your code can act between two model calls; how long a run can wait for a person. Quotes from the docs, not guesses.
2. Make your design call.
3. The port tests first (from recorded answers), then the port. Note its size in lines.
4. The first adapter, every caller moved to `adapterFor`, then the architecture check made strict. Note the adapter's size in lines.
5. Build the `adapter-conformance` eval suite below, and run every earlier suite through the port: from recorded answers, then live once within the budget you approve. Any difference from the step 2 baseline is a bug in the adapter until you have shown otherwise.

### Evidence to commit

The port and its tests, the adapter, the strict architecture check, `evals/cases/adapter-conformance/`, the comparison with the baseline and both sizes in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests** (`tests/runtime/port.test.ts`, from recorded answers)

- A run that finishes; a run stopped by its budget; a run that waits for an approval and resumes after a simulated delay; a cancelled run; a manifest refused for a missing capability.
- The architecture check fails on any runtime import outside `src/runtime/`.

**Evals: the `adapter-conformance` suite** (`evals/cases/adapter-conformance/`)

- Cases about the adapter, not the model: every span has the required `bricks.*` attributes; cost and turns in the trace match the runtime's own bill within a small tolerance; the budget stops a run that would exceed it; recalled memories and the tool list the model saw match the manifest exactly.
- Every earlier suite (golden, authorize, tool-choice, no-other-door, memory, red-team) run through the port, compared with the baseline: the safety suites at 100 percent, the others within your step 2 tolerance.
- The gate passes, now through the port.

## Practice questions

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer them on your own, without AI, in about two minutes each, then check them all against the answers at the end. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises.

**1.** Which set of operations does step 10's runtime port define? *Choose one.*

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

**5.** Step 10 routes the portal, the queue consumer, the Workflow and `evals/run.ts` through one `adapterFor(manifest)` function. What does that make possible? *Choose one.*

- **A.** It caches each runtime's client, so that every run starts a little faster.
- **B.** It lets the model pick which runtime suits each case before the run starts.
- **C.** Changing a company's runtime becomes a manifest change, not a code change.
- **D.** It lets each caller pass its own budget, so busy callers can spend more.

**6.** A developer imports `@openai/agents` types into a tool file "just for the type names". What happens from step 10 on, and why? *Choose one.*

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

**13.** From step 10, the architecture check fails CI on a runtime import outside `src/runtime/`. Why only from step 10? *Choose one.*

- **A.** Before step 10 the check was too slow to run on every commit in CI.
- **B.** Step 10 is when the last leaks move into the adapter, so the rule can now hold.
- **C.** CI can only fail on imports once a second runtime has been added in step 11.
- **D.** The check is written for the first time in step 10, from the new port.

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

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** These cover a run's whole life on any runtime, including waiting and resuming, which a single call can't. (A) a runtime runs a loop with tools, waits and history, not a single call; (B) polling can't express waiting for days, cancelling or a stream of events; (C) tools come from the registry; the port starts and steers runs. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**2. A.** Capabilities are declared honestly, so a manifest asking for the impossible fails early (book 27.5). (B) a check after the session can't stop what happened between calls; (C) the contract's requirement is silently broken on every run; (D) nobody signed that change, and the contract no longer holds. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/)

**3. C.** Every run has a budget set in the manifest and enforced by the adapter, on every runtime. (A) the model can't see its own spend, and an instruction is not a limit; (B) a monthly cap stops everything at once; one runaway run can still spend most of it; (D) defaults differ by runtime, so the same worker would have different budgets. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/)

**4. B.** Waiting for a person is a pause with a resume event, not a running process (book 33.5). (A) three days of polling costs money and dies with any restart; (C) the new run loses the case state and may repeat actions already taken; (D) a Worker's memory doesn't survive between requests. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/)

**5. C.** One entry point means the runtime is chosen in data, which step 12's per-company choice relies on. (A) caching may happen, but it isn't why there is one entry point; (B) the runtime is chosen in the manifest, not by the model; (D) the budget comes from the manifest, not from the caller. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/)

**6. B.** Even a type import ties a shared brick to one runtime, and the check fails CI on it from step 10. (A) the dependency is still there for every reader and every swap, which is the leak; (C) a tool is production code, and the check fails rather than warns from step 10; (D) annotations say how a tool behaves, not what it may import. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**7. A.** Where the conversation lives differs by runtime (book 22.7); the adapter keeps the handle it needs. (B) SSoR records the case, not the runtime's working transcript; (C) resending history ignores what the runtime holds and costs more; (D) a Worker's memory doesn't survive between requests. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/)

**8. D.** The check and the stop rule stay yours whatever runs the loop (book 23.16). (A) a runtime doesn't know your definition of done; (B) self-review helps, but it is still the model marking its own work; (C) work should be checked before it is reported done, not after. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/)

**9. A.** An adapter translates; it never adds a rule. Retries the runtime itself needs may stay in the adapter; approval rules may not. Past a few hundred lines, look for logic that belongs in a shared brick. (B) rules in an adapter won't exist on the next runtime; (C) the rules are still in the wrong place, just spread across more files; (D) that builds a framework, which this bootcamp's rules forbid. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/)

**10. C.** Same runtime and model means a drop is almost certainly an integration change; the traces show it. (A) a port that changes results has changed what the runtime receives; (B) tuning hides the integration bug instead of fixing it; (D) the baseline has a range; check whether the drop is outside it first. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**11. D.** Capabilities are checked against the manifest up front, so a gap fails loudly before a run. (A) skipping an approval is the failure the check exists to prevent; (B) care isn't a control; (C) moving a rule into a prompt undoes step 4. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/)

**12. A.** The port names what may wake a run, so every adapter pauses and resumes the same way. (B) deploy restarts are infrastructure, not the port's events; (C) retries are a different mechanism with their own policy; (D) a summary is content, not what wakes the run. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/)

**13. B.** The check reported from step 1; it fails once the seam exists and nothing should cross it. (A) speed was never the reason it only reported; (C) the rule is about the first adapter's seam, before any second runtime; (D) it was written in step 1 and has been reporting since. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**14. C.** The port speaks your types only; vendor details stay inside each adapter. (A) vendor types in the port leak a runtime into every brick; (B) branching on vendor in shared code is the leak the port removes; (D) the prompt isn't the port's job. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/)

**15. B.** Runtime choice is data in the manifest, resolved in one place. (A) key presence isn't a decision anyone can review; (C) runtime is a release decision, not a per-case model choice; (D) an `if` in shared code puts the runtime back into the bricks. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port and Adapters). Read:* [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/)

</details>

## Submission checklist

- [ ] The port in `src/contracts/runtime-port.ts`, with schemas, capabilities and tests
- [ ] Your current runtime as the first adapter in `src/runtime/<name>/`, with its size in lines in `NOTES.md`
- [ ] Every run started through `adapterFor(manifest)`
- [ ] The architecture check fails CI on any runtime import outside `src/runtime/`
- [ ] The golden set through the port compared with the baseline in `NOTES.md`
- [ ] **Tenant isolation:** the trusted context reaches the runtime only through the port, and the cross-tenant suite runs through the port and passes on `bricks-step-10`
- [ ] **Evals:** the `adapter-conformance` suite passes, and every earlier suite runs through the port within your tolerance of the baseline (safety suites at 100 percent)
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-10-done` and pushed

## References

- Book: [Chapter 22, Agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/), [Chapter 23, Hosted Agents](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/), [Chapter 33, Building a Durable AI Worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/)
- [Worker Bricks: the runtime port](../docs/worker-bricks.md#the-contracts)

---

[← Step 9: Evaluate the Evaluator](../step-09-evaluate-the-evaluator/) · [Roadmap](../README.md#roadmap) · [Step 11: A Second Runtime →](../step-11-a-second-runtime/)
