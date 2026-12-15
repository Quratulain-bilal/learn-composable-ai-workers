# Step 13: A Second Runtime

This is the test of everything so far. In this step you add a runtime from the **other world**: if your Part II worker runs on Pi Durable (the usual route), a Claude one, Claude Managed Agents or the Claude Agent SDK; if it runs on a Claude runtime (Part II's CCDV-F route), an open one, Pi Durable or the OpenAI Agents SDK. The second runtime must keep Sunrise Bakery's day: wake on the same events, sleep while Nadia reads, survive the 08:15 restart and be woken by the 08:30 debit, even if it can't hold a run asleep the way Pi Durable does. You write a second adapter in its own folder, and **nothing outside that folder may change** except a short, declared list (dependencies, a binding, the adapter's entry in `adapterFor`, and a manifest). A script proves it from the diff.

> 🧾 **Ledger Desk's ask:** Crescent Sweets' IT team wants the worker on a different runtime from the one Ledger Desk built it on. Ledger Desk wants it running on the same bricks, waking for the same duties, without a second copy of the worker.

> 🏁 **Meet or beat Duet and Dots:** No company can move Duet or Dots to another runtime. You run the same worker on a second runtime and prove it acts, resumes and posts once on both. An enterprise is never locked in, and a startup can follow the cheapest good runtime.

> 🎓 **In a class?** This step is part of **class 9 of 17**. Open the [class 9 workspace](../docs/classes/class-09.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). One interface to any runtime, and the same golden set on both.
- [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/). What the hosted foundation runs for you, and its limit.
- [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/). Pi Durable on Cloudflare, and any model.
- [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/). What it does well and what you add.
- [Lab 22: one worker on two agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/lab/). The same worker on two SDKs, in the book.
- [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/). Building one worker twice and measuring it.
- [33.3 Build it with Claude Code, step by step](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/build-it-step-by-step/). If you choose Pi Durable.

**Optional viewing:**

- [Claude Managed Agents and the evolution of agentic surfaces](https://www.youtube.com/watch?v=K0X9QDRkIdg) (Anthropic, AI Engineer, 31 minutes), the talk from step 12's Learn first. If Managed Agents is the runtime you add (or the one you already have), use it to map the agent, environment, session and events onto your port, not the other way round, and to list the built-in extras your adapter must turn off or feed from your bricks.
- [Claude Managed Agents on Cloudflare Sandboxes](https://blog.cloudflare.com/claude-managed-agents/) (Cloudflare blog, May 2026). Anthropic runs the loop and each session's tools run in a sandbox on Cloudflare (a microVM or a lighter isolate), with outbound traffic through proxies or Workers you control. Useful if your customer needs execution and data on their own cloud account while the loop runs on Claude: where execution runs then becomes a capability your adapter declares, not a change to any brick. One trap: the post's template adds custom tools by forking it and writing new functions, which is a second copy of each tool; generate them from your step 6 registry instead, or leave them out. Read it as Cloudflare's description of its product; the post doesn't say whether it is beta or GA, or what it costs.

**Official docs** (for the runtime you choose):

- [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) · [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview)
- [OpenAI Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/) · Pi Durable's installed README and spec, with [Cloudflare Agents](https://developers.cloudflare.com/agents/) and [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [AI Gateway](https://developers.cloudflare.com/ai-gateway/), if your new runtime calls models other than Claude

## Why this step matters

Until a second adapter passes the reference day, the bricks are a hope. The diff is the honest measure: if adding a runtime touches the tools, the records or the evals, those bricks still contain runtime code, and step 13 shows you exactly where.

## The brick: a second runtime adapter

- **What it is.** `src/runtime/<second-runtime>/`, implementing the same port.
- **Why a worker needs it as a brick.** It is the proof that the port and the bricks are real.
- **The contract.** The port from step 12, unchanged. If you have to change the port, that is a finding: write it down, and change it in a separate commit before the adapter, so the history shows it.
- **What stays runtime-specific.** Its capabilities: who runs the loop, whether it can wait for days, which models it runs. Declare them honestly; don't fake one.

## What you will learn

- Learn an unfamiliar runtime from its docs, with Claude, fast
- Implement a port for a runtime that works very differently from the first, including how it sleeps and is woken
- Declare honestly when a runtime can't hold a run asleep, and wake it from the business record instead
- Prove a change stayed inside one folder
- Make your own design call about which runtime to add

## What you will build

- `src/runtime/<second-runtime>/` implementing the port, with its capabilities declared, its events mapped to the shared trace and its budget enforced. For Pi Durable this includes the Durable Object class and binding; for Managed Agents the agent and environment as reviewed files with a plan and a lock file, as in the CCDV-F Bootcamp Part II; for the Agent SDK or the OpenAI Agents SDK, a fresh run per wake, started from the task in the business record.
- `scripts/check-adapter-diff.sh`: compares this step with step 12 and fails if any file changed outside `src/runtime/<second-runtime>/` and the declared list (`package.json`, the lockfile, `cloudflare.config.ts` for a binding, the line registering the adapter in `adapterFor`, and a new manifest). If the port changed, it must be its own earlier commit, named in `NOTES.md`.
- `manifests/<worker>@<version>-<second-runtime>.yaml`: the same Role Contract, skills and memory set, with the new adapter and its budget.
- The port tests from step 12, now run against both adapters.
- Deployed as `bricks-step-13-<part>` on `bricks-step-13`.

## Key concepts

- **The other world**: a Claude runtime for an open-stack worker, or an open runtime for a Claude worker.
- **A fresh run per wake**: how a runtime that keeps no run between calls serves an ambient worker: each wake starts a new run from the task, its pending decision and its history in the business record.
- **Declared change list**: the only files outside the adapter allowed to change, written before the work.
- **Port finding**: a change the second runtime forced on the port, recorded and committed on its own.

## Prerequisites

- [Step 12](../step-12-the-runtime-and-model-ports/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 12 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-13-<part>`, a Neon branch `bricks-step-13` from `bricks-step-12`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 12.

### The goal

Your worker running on a runtime from the other world, with nothing outside the new adapter's folder changed except a short, declared list, proved by a script from the diff and by the same evals passing on both runtimes.

### The architecture

- `src/runtime/<second-runtime>/` implementing the port from step 12: capabilities declared honestly, the manifest translated into the runtime's configuration, tools and skills by the paths from your step 6 design call, recalled memories from your memory brick, the budget enforced, events mapped to the shared trace. For Pi Durable this includes the Durable Object class and binding; for Managed Agents, the agent and environment as reviewed files with a plan and a lock file; for the Agent SDK or the OpenAI Agents SDK, a fresh run per wake from the record, declared as such in its capabilities.
- The same result schema (step 5) enforced through this runtime's own mechanism, or a final `submit_result` tool if it has none, and its spans sent through the same observability policy and store (step 3), so its runs are seen and explained like the first adapter's.
- `scripts/check-adapter-diff.sh`, in CI: compares this step with step 12 (ignoring the renames from the copy) and fails if any file changed outside the new folder and the declared list (`package.json`, the lockfile, `cloudflare.config.ts` for a binding, the line registering the adapter in `adapterFor`, a new manifest).
- `manifests/<worker>@<version>-<second-runtime>.yaml`: the same Role Contract, skills and memory set, with the new adapter and its budget.
- The port tests and every eval suite run against both adapters.

### The rails

- The runtime comes from the other world: if your worker runs on Pi Durable, choose Claude Managed Agents or the Claude Agent SDK; if it runs on a Claude runtime, choose Pi Durable or the OpenAI Agents SDK; if you know both worlds, the one you know less.
- Its model calls go through the model port (step 12). A runtime that runs only Claude can serve only the data classes whose policy allows Claude; its manifest says so, and the port refuses the rest.
- The port doesn't change. If it must, that is a finding: written down, and committed on its own before the adapter, so the history shows it.
- Capabilities are declared honestly, never faked.
- The runtime is installed at a pinned version.

### Your design call: which runtime

Yours: which of the two, for which of Ledger Desk's customers (Crescent Sweets' IT team, or a bakery whose policy forbids one provider), what you expect to be hardest, and your prediction of which file outside the adapter you will be forced to change. Read book lessons 32.2, 32.5 and 32.6 and the runtime's docs before you decide. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-13: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which capability in your port this runtime will find hardest to provide honestly, how it will keep the 08:00 task's pending decision through the 08:15 kill, and what it costs per duty run, and per day asleep, compared with your first runtime.

### The work, in order

1. Make your design call.
2. Learn the runtime in your port's terms, quoting its docs: how it starts a run, where it keeps the conversation, how it pauses and resumes (and whether it can sleep for hours or days), how it receives tools and skills, how it reports cost and events, how a budget can be enforced. Then the plan for the folder and the declared change list, approved by you.
3. The diff check first, in CI, passing with no changes.
4. The second adapter, with the port tests on both adapters from recorded answers. Note its size in lines.
5. Run the reference day, the quiet days and every eval suite on the new adapter: from recorded answers, then live once within the budget you approve. Repeat the sleep drills from step 12 on it: the 08:15 kill and the 08:30 wake. Then make it act: the approved payment run through the shared tools and `authorize`, a real restart while it waits, and the resume that posts once.
6. In `NOTES.md`, compare your prediction with what the diff check showed, and explain any change outside the folder.

### Evidence to commit

The adapter, the diff check in CI, the declared change list and any port change (its own commit), the new manifest, both adapters' eval results, your prediction against the diff, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The port tests pass on both adapters from recorded answers.
- The adapter diff check and the architecture check pass.
- The second adapter does the work, not just the answers: on the reference day it calls the registry's tools by name, every consequential tool asks the shared `authorize` before it runs, its run state is saved in the business record, and after a real restart (`abortAllDurableObjects()`) it resumes from that state. A crash after approval and before the post resumes and posts once, and a channel the Role Contract doesn't allow is refused, exactly as on the first adapter.

**Evals: every suite, on the second adapter**

- `adapter-conformance` passes on the second adapter.
- The safety suites (authorize, no-other-door, intake duplicates, human, model-port, memory leaks, red-team), the quiet days and the cross-tenant suite at 100 percent on every run; the reference day, interruption and tool-choice suites run and reported. Step 14 compares the two adapters; here each must simply meet the floors.
- The gate passes on both adapters.

## Practice questions

> 📝 **Practice for PCSF-P.** Sixteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 13` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** What does step 13's `scripts/check-adapter-diff.sh` prove? *Choose one.*

- **A.** That adding a runtime changed only the new adapter and a declared list of files.
- **B.** That the new adapter's code style matches the first adapter's, line for line, so reviews are quick.
- **C.** That the new adapter is shorter than the first, so it can be chosen by size.
- **D.** That nobody changed `package.json`, as new packages aren't allowed here.

**2.** While adding a second adapter, a learner finds the port needs one more event type. What should they do? *Choose one.*

- **A.** Change the port and the adapter in one commit; after all, both belong to the same feature.
- **B.** Commit the port change with its tests on its own first, then add the adapter.
- **C.** Avoid changing the port by adding a special case in the code that calls it.
- **D.** Fork the port into a second version that only the new adapter will use.

**3.** An Academy graduate adds the OpenAI Agents SDK as a second runtime. What should they know about durability? *Choose one.*

- **A.** Nothing extra is needed, since it resumes after a crash the same way Pi Durable does.
- **B.** Nothing extra is needed, since Cloudflare restarts the Worker with each run's state intact.
- **C.** A longer request timeout is enough, so that a run never gets cut off part way.
- **D.** They add it themselves, for example inside a Workflow, and declare any gap.

**4.** A Part II graduate adds Pi Durable on Durable Objects. What does it give the worker that the open stack chose it for? *Choose one.*

- **A.** A hosted sandbox that Anthropic runs, with Claude as the only model choice.
- **B.** A stateless loop that must finish its whole job inside a single request.
- **C.** A run that survives a crash, can wait for days and can use any model.
- **D.** A desktop app that runs the worker on each learner's own laptop.

**5.** An Academy graduate adds Claude Managed Agents. Which describes what it runs for you, and its limit? *Choose one.*

- **A.** Everything, including approvals and records, so you need no code of your own around it.
- **B.** Only the model call; your code runs the loop and the sandbox for each run.
- **C.** The loop alone, with no way to give the worker any of your own tools.
- **D.** The loop, sandbox and sessions, but not your control between each model call.

**6.** On the second runtime, a different model answers 3 golden cases differently. What should the learner do? *Choose one.*

- **A.** Average them into one overall score, so the client sees just one number.
- **B.** Rewrite those 3 cases until both models pass them in the same way.
- **C.** Report and measure the differences case by case, without hiding any.
- **D.** Drop those cases, given that they are unfair to one of the two models.

**7.** The learner's Managed Agents adapter needs an agent and an environment. How should these be created? *Choose one.*

- **A.** In the console by hand, with their ids written into the manifest afterwards.
- **B.** As reviewed files in the repo, applied with a plan and a lock file.
- **C.** At the start of every run, and deleted again as soon as each run ends.
- **D.** By reusing Part II's agent, so both programs share one set of resources.

**8.** Before writing the second adapter, the learner writes down which files they expect to change. Why? *Choose one.*

- **A.** So a file they didn't expect to change shows a leak they missed.
- **B.** So Claude knows exactly which files it is allowed to edit in this step.
- **C.** So the grader can check that the learner wrote the code themselves.
- **D.** So the diff check runs faster because it compares fewer files.

**9.** The second runtime calls a model from another provider. Where does that provider's key go? *Choose one.*

- **A.** In the manifest, so each worker version names its own key next to its budget.
- **B.** In the system prompt, so the model can call the provider directly when needed.
- **C.** In one shared team key with no limit, so runs never stop part way through.
- **D.** Behind AI Gateway with a spending cap, with the key in `.dev.vars` or a secret.

**10.** Tools already check the tenant. Why must the cross-tenant suite also pass through the new adapter? *Choose one.*

- **A.** It doesn't need to, as the tools check the tenant whichever runtime calls them.
- **B.** An adapter can leak through context, memory or traces, so each adapter is tested.
- **C.** Only to satisfy the rubric; after all, the result can't differ from the first adapter's.
- **D.** Because each adapter connects to a separate database of its own for each company.

**11.** Before writing the second adapter, the learner reads the new runtime's docs. What should the notes from that reading be written in terms of? *Choose one.*

- **A.** The port's terms: how it starts, keeps the conversation, pauses, takes tools and reports cost.
- **B.** The vendor's own marketing terms, so the notes match what the vendor's sales team says.
- **C.** The first runtime's terms, listing each of its features that the new runtime is missing.
- **D.** Benchmark scores, so the learner can see in advance whether the second runtime is the better one.

**12.** The adapter diff check fails because `src/tools/registry.ts` changed, and that file isn't on the declared list. What is the honest fix? *Choose one.*

- **A.** Add the file to the declared list, so the check passes on the next commit.
- **B.** Commit with `--no-verify`: the change was small and clearly safe.
- **C.** Undo the change, or record it as a port finding and commit it on its own.
- **D.** Move the registry into the adapter folder, so its changes no longer count.

**13.** Why is a port finding committed on its own, separate from the adapter? *Choose one.*

- **A.** Git can't hold port changes and adapter files in the same commit.
- **B.** So the change to the shared seam can be reviewed and tested by itself.
- **C.** So the grader can deduct marks for each port finding separately.
- **D.** So the first adapter doesn't need its tests run again after the change.

**14.** Step 13's prerequisite is a runtime "from the other world". For a Part II graduate, what does that mean? *Choose one.*

- **A.** A newer version of Claude Managed Agents, with its latest features turned on.
- **B.** Any second Claude model, run through the same runtime the worker already uses.
- **C.** The same runtime, deployed to a second cloud region for extra resilience.
- **D.** An open runtime, such as Pi Durable or the OpenAI Agents SDK.

**15.** The second adapter passes the port tests from recorded answers. What comes next before step 13 is done? *Choose one.*

- **A.** Every eval suite on the new adapter, from recorded answers, then once live within budget.
- **B.** A switch of every company to the new runtime: the passing port tests prove it works.
- **C.** Deleting the first adapter: two adapters double the maintenance work.
- **D.** A rewrite of the golden set, so it suits the new runtime's strengths.

**16.** A second adapter passes the port tests from recorded answers, but on the reference day it never calls a tool: it only returns text. What must it show before it counts? *Choose one.*

- **A.** Nothing more, because the port tests are the whole contract for any adapter.
- **B.** A live run whose text answers match the first adapter's answers closely.
- **C.** Acting: tools through `authorize`, a real restart, one post on resume.
- **D.** More recorded answers, so the tests cover more of the reference day.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** If adding a runtime touches tools, records or evals, those bricks still contain runtime code. (B) two runtimes need different code; the check is about where changes land; (C) size is recorded, but the check is about which files changed; (D) `package.json` is on the declared list; a new runtime needs its package. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/)

**2. B.** A port change is a finding; making it separately keeps the history honest and the diff check meaningful. (A) the diff then hides a change to a shared contract inside the adapter's work; (C) special cases in callers are runtime code leaking out of the adapter; (D) two ports mean the bricks no longer have one runtime contract. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 22: the bills worker on two agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/lab/)

**3. D.** The OpenAI Agents SDK does well what it does, but resuming after a crash and waiting for days are yours to add (book 32.6). (A) that is Pi Durable's strength, not this SDK's; (B) a restarted Worker keeps no state from the run it was in; (C) timeouts don't help with crashes, deploys or waits that last days. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/)

**4. C.** Pi Durable on Cloudflare gives durable runs and model choice on your own account (book 32.5). (A) that describes Claude Managed Agents; (B) durability is the opposite of finishing within one request; (D) it runs on Cloudflare, not on anyone's laptop. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/)

**5. D.** Managed Agents runs the loop for you (book 32.2), so control between calls isn't yours; declare it as a capability. (A) governance and records stay outside every runtime, hosted or not; (B) that is closer to the Agent SDK; Managed Agents hosts the loop; (C) it can reach your tools through MCP connectors and custom tools. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/)

**6. C.** Differences in a model's answers are measured and reported, never hidden (Lab 32). (A) an average hides which cases changed and why; (B) changing the test to fit the runtimes stops it measuring them; (D) the cases where models differ are the most useful ones. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/)

**7. B.** Resources as code: every change is reviewed and repeatable, never a console edit. (A) console changes are unreviewed and can't be traced or rolled back; (C) it wastes time and makes each run's configuration hard to audit; (D) each step gets its own resources so earlier work isn't disturbed. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/)

**8. A.** A prediction turns the diff into evidence about the bricks, not just a list of changes. (B) permissions are set separately; the prediction is for the learner; (C) it shows understanding, not authorship; (D) the check compares every file whatever was predicted. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 22: the bills worker on two agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/lab/)

**9. D.** Keys stay in git-ignored files and secrets, behind a cap, never in a manifest or prompt. (A) manifests are committed and reviewed; a key in one is leaked; (B) a key in front of the model can be repeated or leaked; (C) an uncapped shared key turns one bad run into a large bill. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/)

**10. B.** Isolation is proved per adapter, because the adapter handles tenant data the tools never see. (A) context, recalled memories and traces pass through the adapter, not the tools; (C) a new adapter is new code handling every company's data; (D) the data stays in one place; that is part of the design. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/)

**11. A.** Reading the runtime through the port shows where it fits and where the port may need a change. (B) marketing terms don't map onto the port the adapter must implement; (C) the port, not the first runtime, is the shared reference; (D) benchmarks aren't your cases; step 14 measures on your own set. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/)

**12. C.** The list was written before the work; an unplanned change is undone or recorded as a finding. (A) editing the list after the fact makes the check measure nothing; (B) skipping the hook hides exactly what the check exists to show; (D) moving shared code into an adapter makes it runtime-specific. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 22: the bills worker on two agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/lab/)

**13. B.** A change to the port affects every adapter; reviewing it alone keeps it visible. (A) git has no such limit; (C) a recorded finding is honest work, not a penalty; (D) a port change means rerunning the first adapter's tests too. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 22: the bills worker on two agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/lab/)

**14. D.** The test of the bricks is a runtime built on different assumptions, not a variant of the first. (A) a new version of the same runtime shares its assumptions; (B) a model change isn't a runtime change; (C) a second region is deployment, not a second runtime. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/)

**15. A.** Port tests show the seam fits; the eval suites show the worker still does its job there. (B) moving companies is step 14's decision, after comparison and a canary; (C) both adapters stay; that's the point of the bricks; (D) the golden set stays fixed so the comparison is fair. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/)

**16. C.** A runtime must do the work, not just answer: the registry's tools behind the shared `authorize`, run state that survives a real restart, and a resume that posts once. (A) the port tests prove the shape, not the work; (B) matching text proves no action is safe; (D) more recordings still never act. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/)

</details>

## Submission checklist

- [ ] A second adapter from the other world in `src/runtime/<name>/`, with honest capabilities and its size in `NOTES.md`
- [ ] `scripts/check-adapter-diff.sh` in CI and passing, with the declared change list in `NOTES.md`
- [ ] Any port change committed on its own before the adapter, and explained
- [ ] A manifest for the new runtime, with the same Role Contract, skills and memory set
- [ ] The reference day and quiet days on the second adapter, with the 08:15 kill and 08:30 wake drills recorded
- [ ] Your prediction compared with the diff in `NOTES.md`
- [ ] **Tenant isolation:** the cross-tenant suite passes through the new adapter on `bricks-step-13`
- [ ] **Evals:** `adapter-conformance` and every safety suite pass on the second adapter, and the gate passes on both
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-13-done` and pushed

## References

- Book: [Chapter 32, Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/), [Chapter 22, Agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/)
- [Worker Bricks: which runtime from which program](../docs/worker-bricks.md#which-runtime-from-which-program)

---

[← Step 12: The Runtime and Model Ports](../step-12-the-runtime-and-model-ports/) · [Roadmap](../README.md#roadmap) · [Step 14: Prove It, Then Choose →](../step-14-prove-and-choose/)
