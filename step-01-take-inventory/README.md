# Step 01: Take Inventory: Your Ambient Worker as Bricks

Before you change anything, you find out what your worker is made of. In this step you copy Ledger Desk's ambient worker from Part II into this repo, map every file onto the bricks, and find every place the runtime leaks into the rest: a runtime package imported by a tool, a rule that lives only in a prompt, memory kept in the runtime's own store, a trace format only one vendor reads, a duty or a pending decision kept in the runtime's session, a model called outside the model port, a key or a browser session the runtime can reach. Then you draw the brick boundaries yourself in `ARCHITECTURE.md`, and add an architecture check that will fail any change that crosses them.

> 🧾 **Ledger Desk's ask:** Crescent Sweets asked, "How much of your worker would you have to rewrite to run it on the runtime our IT team prefers, and would it still wake for payroll on the 5th?" Ledger Desk wants a straight answer, file by file, before it replies.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are one sealed product each: you can't see their parts or move them. This step maps your worker onto bricks, so every part of the bar you meet in Part II becomes a part you own, can test and can move.

> 🎓 **In a class?** This step is part of **class 1 of 17**, with step 00. Open the [class 1 workspace](../docs/classes/class-01.md) for the day's plan and the brief. In class: work items 1 to 4. At home: work items 5 and 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the one brick that belongs to a vendor.
- [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/). The worker is the role; the runtime is the replaceable harness.
- [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/). The map you sort your files onto.
- [4.8 Find each layer in your own app](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/both-ai-vendors/). The same exercise on a real app.
- [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/). The four parts you choose, and the layer you always build.
- [22.2 Where did each line of my loop go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/the-map/). How a library absorbs parts of a loop, which is exactly where runtime code hides.
- [Chapter 38, Ambient AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/overview/), with [38.2 Standing duties as data](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/standing-duties-as-data/) and [38.3 Triggers that fire once](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/triggers-that-fire-once/). Where an ambient worker's duties and wakes live.

**Official docs:**

- [Neon branching](https://neon.com/docs/introduction/branching). The branch this step's worker uses.

## Why this step matters

Every portability project that fails, fails the same way: someone wraps the runtime in an interface and calls it done, and the first real swap finds a tool that imports the SDK, a limit written only in the system prompt, a memory that lives in the vendor's store, and, for an ambient worker, a schedule set inside the harness that nobody moved. An inventory finds those before they cost you a week, or a missed payroll.

## The brick: all of them, on a map

- **What it is.** A table of every part of your worker, the brick it belongs to, and whether it is clean (no runtime code) or leaks (runtime code or a runtime-only format inside a shared part).
- **Why a worker needs it as a brick.** You can't put a seam where you can't see one. The inventory tells you where the contracts in steps 2 to 11 must go.
- **The contract.** `ARCHITECTURE.md`: which brick may call which, and the two rules that only `src/runtime/<adapter>/` imports a runtime package and only `src/models/` calls a model provider, enforced by `scripts/check-architecture.sh`.
- **What stays runtime-specific.** Today, probably more than you think: Part II built the worker on one runtime, so its alarms, its session and its resume logic may sit in shared code. By step 12, only the adapter folder.

## What you will learn

- Sort a real ambient worker's files onto the six layers and the bricks, the ambient ones included
- Recognise the six common leaks: runtime imports, rules in prompts, runtime-owned memory, runtime-only traces, duties or pending decisions held by the runtime, models called outside the port
- Write brick boundaries a script can check
- Make your own design call about where the boundaries go, and defend it against Claude's challenge

## What you will build

`step-01-take-inventory/` holds a copy of your ambient worker (from Part II's `step-19-done`) and its MCP server, deployed as `bricks-step-01-<part>` on a new Neon branch `bricks-step-01`, with the reference day and quiet days still passing. Beside the code:

- `INVENTORY.md`: one row per file or folder, with its brick, clean or leaks, and for each leak what leaks and which step will fix it; a short list of every runtime, harness and model-provider package with the exact version your fork pins; and a **wake table**: every duty and event type, what wakes it today (a Cron Trigger, a Durable Object alarm, a queue, an email route) and where its state waits in between.
- `ARCHITECTURE.md`, written by you: the bricks, which may call which, and the boundary rules in plain words.
- `scripts/check-architecture.sh`, run in CI, that lists every import of a runtime package outside `src/runtime/` and every model call outside `src/models/`. In this step it **reports** them (it can't fail yet: your worker isn't split). From step 12 it fails.

## Key concepts

- **Brick**: a part of the worker with one job and a written contract at its edge.
- **Leak**: runtime-specific code or format inside a brick that should be shared.
- **Boundary rule**: a sentence about which part may call or import which, written so a script can check it.
- **Inventory**: the file-by-file map of a worker onto its bricks.
- **Wake table**: for each duty and event, what wakes the worker and where the state it needs waits while it sleeps.

## Prerequisites

- [Step 00](../step-00-readiness-check/), with every check passed
- [Worker Bricks](../docs/worker-bricks.md), read once

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

This is the one step with a worked example: [Write your own brief](../docs/writing-your-own-brief.md#a-worked-example-step-1) turns instructions 1 and 2 below into prompts, so you can see the move once. From step 2 on, you write them all yourself.

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your worker's code from Part II's `step-19-run-it-anywhere-then-decide/` (your fork beside this one, at `../learn-ambient-ai-workers/`) into this folder, with its MCP server, its sandbox sources Worker and its fixtures, by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource (Workers, queues, Workflows, Durable Object namespaces, Cron Triggers) renamed `bricks-step-01-<part>`, a fresh `.dev.vars` from the example, a Neon branch `bricks-step-01` from your last branch, and `compatibilityDate` set to today in UTC. Have Claude list the plan before it copies anything. The typecheck, the tests, the reference day and the quiet days (with the runner you already have, from recorded answers, against your frozen key) pass before you change anything.

### The goal

A map of your worker you have checked yourself: every file on a brick, every leak named, every wake traced to where its state waits, and boundaries a script can check, so the next eleven steps know where the seams go.

### The architecture

- `INVENTORY.md`: one row per file or folder, with its brick (evals and traces, observability, role contract, tenant envelope, output, tools, skills, KSoR, SSoR and the business record, DSoR door, duties, event intake, identity, inbox and contact, browser, computer, model port, memory, process engine, channels, runtime), "clean" or "leaks", and for each leak the quoted line, its kind (one of the six) and the step that will fix it. Below the table, every runtime, harness and model-provider package with the exact version your fork pins, and the wake table.
- `ARCHITECTURE.md`, written by you: the bricks, which may call which, and the boundary rules in plain words.
- `scripts/check-architecture.sh`, run in CI: it **reports** every runtime or harness import outside `src/runtime/` (`@anthropic-ai/claude-agent-sdk`, the Managed Agents client, `@earendil-works/pi-durable`, `@earendil-works/pi-ai`, `agents`, `@openai/agents`), every model-provider call outside `src/models/`, and every other boundary your rules name. It can't fail yet; from step 12 it fails.

### The rails

- Only `src/runtime/<adapter>/` may import a runtime package, and only `src/models/` may call a model.
- Everything that governs (`authorize`, the DSoR door, KSoR, SSoR and the business record) lives outside the runtime, and so do duties and pending decisions.
- Claude drafts the inventory; you check it. Claude doesn't change any code in this step except the copy and the script.

### Your design call: where the boundaries go

Yours: the folders for the other bricks, whether your MCP server, your worker and your sources sandbox stay separate Workers, where the wake sources (alarms, Cron Triggers, queues) belong, and which leaks you fix in which step. Write `ARCHITECTURE.md` yourself (a diagram in text or Mermaid, the bricks, which may call which, the boundary rules). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-01: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which rule a script could not check as you wrote it, and which row of your wake table would be lost if the runtime were swapped tomorrow. Claude doesn't redraw or edit `ARCHITECTURE.md`; you do.

### The work, in order

1. Draft the inventory with Claude after it has read `docs/worker-bricks.md` and book lessons 4.1 and 32.1. Nothing is fixed yet.
2. Check it yourself: open five rows marked "clean" and two marked "leaks", read the code, and correct any row you disagree with. Note in `NOTES.md` how many rows you changed and why. An inventory you didn't check is Claude's opinion, not yours.
3. Fill in the wake table yourself, by following the reference day's five events (07:30, 08:00, 08:01, 08:15, 08:30) through the code. For each, write what woke the worker and where the pending decision lived until Nadia answered.
4. Make your design call and write `ARCHITECTURE.md`.
5. Have the architecture check written from your boundary rules, added to CI, and run. Its counts of runtime imports and model calls must match the leaks in the inventory; if they don't, find out which is wrong.
6. Answer Ledger Desk in `NOTES.md` in five sentences for a non-technical reader: what you would keep, what you would rewrite, whether payroll day would survive a runtime change today, and roughly how much work it is.

### Evidence to commit

`INVENTORY.md` with the wake table, `ARCHITECTURE.md`, `scripts/check-architecture.sh` in CI, `NOTES.md` (rows corrected, Ledger Desk's answer, Decisions, Reflection) and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The copied worker's typecheck and tests pass on `bricks-step-01`.
- The architecture check runs in CI, and its counts of runtime imports and model calls match the inventory.

**Evals**

- The reference day and the three quiet days, run with the runner you already have, score as they did at Part II's `step-19-done`. Write the scores in `NOTES.md`: step 2 turns them into the baseline every later step is measured against.

## Practice questions

> 📝 **Practice for PCSF-P.** Fourteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 1` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A team made its bills worker "portable" by wrapping the Agent SDK client in an interface. The first real swap found a tool that imports SDK types, an approval limit written only in the system prompt, and memories kept in the vendor's store. What should the team have done before writing the interface? *Choose one.*

- **A.** Write the second adapter straight away, since a real swap is the quickest way to find every place the runtime still leaks.
- **B.** Map every file onto the bricks and quote each leak, from runtime imports to rules that exist only in a prompt or a store.
- **C.** Tell the model in its system prompt to avoid runtime-specific behaviour, then rerun the golden set on the new runtime.
- **D.** Move the whole worker into one folder named after its runtime, so everything the swap touches sits in one place.

**2.** Claude's draft inventory marks these four parts of a worker. Which one is a leak? *Choose one.*

- **A.** A tool handler that calls `authorize` and then sends a Zod-checked command to the DSoR door.
- **B.** A skill whose front matter names the KSoR document and the version of it the skill encodes.
- **C.** A Workflow step that re-checks the user's current role in the database before posting a payment.
- **D.** A golden-set runner that scores each case by reading the vendor's own event stream format.

**3.** In step 1, `scripts/check-architecture.sh` lists every runtime import outside `src/runtime/` but doesn't fail CI. Why does it only report at this point? *Choose one.*

- **A.** The worker isn't split yet, so a failing check would block every commit until the port exists in step 12.
- **B.** A report is enough on its own, because a reviewer can catch a runtime import by eye in every pull request.
- **C.** Shell scripts can't fail a CI job reliably, so the rule moves into a Vitest test before it is enforced.
- **D.** Runtime imports are harmless until deploy, so the check only needs to fail on the production branch.

**4.** A learner is writing boundary rules for `ARCHITECTURE.md`. Which rule could a script check as written? *Choose one.*

- **A.** Tools are written carefully, so they never depend on the runtime.
- **B.** Runtime code stays small and easy to replace when a client asks.
- **C.** Nothing outside `src/runtime/` imports a runtime or harness package.
- **D.** Every adapter behaves as much like the others as it possibly can.

**5.** Claude drafts `INVENTORY.md` and marks 40 of 52 rows "clean". What should the learner do before relying on it? *Choose one.*

- **A.** Accept it as it is, given that Claude read every file and a second reading would only repeat the same work.
- **B.** Ask Claude to give each row a confidence score, and keep only the rows it rates above 90 percent.
- **C.** Open several "clean" and "leaks" rows, read the code, and note each row they corrected and why.
- **D.** Run the golden set on a second runtime; after all, a passing score shows the clean rows really are clean.

**6.** Ledger Desk's bills worker is reached from the portal and by email, and runs on Claude Managed Agents. In the book's terms, what is the worker? *Choose one.*

- **A.** The bills role itself: its contract, skills, tools, records and memory.
- **B.** The Managed Agents session that runs the loop for each invoice.
- **C.** The portal and the inbox through which people hand it invoices.
- **D.** The model it calls, since the model is what reads each invoice.

**7.** Which of these is part of the professional layer you always build, rather than the foundation you choose? *Choose one.*

- **A.** The harness that runs the agent loop, calls each of the tools and keeps the conversation going.
- **B.** The durable runtime that resumes a run after a crash or a restart.
- **C.** The model access, including the keys and the gateway in front of it.
- **D.** The role contract, the records and the evals that the client relies on.

**8.** An inventory finds "Never approve a payment over $5,000 without the finance manager" only in the system prompt. Why is this one of the four leaks? *Choose one.*

- **A.** It isn't a leak, because every runtime sends exactly the same system prompt to the model.
- **B.** Each runtime and model weighs a prompt differently, so the limit may not hold.
- **C.** Vendors cache prompts, so the rule could be served to a run for a different company.
- **D.** The rule makes the prompt longer, and every extra line raises the cost of each call.

**9.** Step 1 has you copy the worker into this repo, rename every deployed resource to `bricks-step-01-<part>` and plan a new Neon branch `bricks-step-01`. Why? *Choose one.*

- **A.** The earlier program's worker and data keep running unchanged while this step migrates its own branch.
- **B.** Cloudflare bills two Workers with the same name separately, so a new name avoids paying twice for one step.
- **C.** The model would otherwise see the earlier Worker's tools listed next to the new ones.
- **D.** Separate names let the golden-set scores from both programs be added into one total.

**10.** A learner asks Claude where the brick boundaries should go, and Claude offers a complete `ARCHITECTURE.md`. What does this bootcamp expect the learner to do? *Choose one.*

- **A.** Accept Claude's draft, given that it has seen far more architectures than any one learner has.
- **B.** Ask Claude for three drafts and keep the one with the fewest boundary rules in it.
- **C.** Write their own options and choice first, commit them, then let Claude challenge them.
- **D.** Leave the boundaries until step 12, when the runtime port shows where they must go.

**11.** A worker's case records store the runtime's own session ID as the only link between a case and its conversation. Why does the inventory mark this as a leak? *Choose one.*

- **A.** Session IDs are personal data, so storing them anywhere in a case record breaks privacy rules.
- **B.** The ID is long, so it slows every query that joins a case record to its conversation.
- **C.** A shared record now depends on one runtime's format, so a second runtime can't follow the case.
- **D.** Session IDs expire after a day, so the case record loses its link to the conversation overnight.

**12.** Step 1's inventory lists 9 runtime imports outside `src/runtime/`, but the first run of the architecture check reports 12. What should the learner do? *Choose one.*

- **A.** Trust the inventory: a person checked it, and change the script to report 9.
- **B.** Find the 3 imports the inventory missed, add them as leak rows, and keep the script.
- **C.** Average the two counts in `NOTES.md` and move on: step 12 removes them all anyway.
- **D.** Delete the 3 extra imports now, so the check and the inventory agree before committing.

**13.** Which description fits a brick, as step 1 uses the word? *Choose one.*

- **A.** A part of the worker with one job and a written contract at its edge.
- **B.** Any folder in the repo that has its own `package.json` and its own tests.
- **C.** A runtime feature, such as memory or permissions, that the vendor manages.
- **D.** A file Claude generated that the learner hasn't reviewed line by line yet.

**14.** Ledger Desk's owner asks, after step 1, how much of the worker must be rewritten. What should the five-sentence answer in `NOTES.md` give? *Choose one.*

- **A.** The full inventory table, so the owner can judge each of the 52 rows on their own.
- **B.** A promise that no rewrite is needed: the worker already runs well on its current runtime.
- **C.** The list of runtime imports from the architecture check, with the file name of each one.
- **D.** What to keep, what to rewrite and roughly how much, in words a non-technical reader follows.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** An inventory finds the leaks before the seam is drawn; an interface over a leaking worker hides them until the swap. (A) the swap does find the leaks, but only after a week of work built on the wrong seam; (C) the leaks are in the code and the stores, not in the model's behaviour; a prompt changes none of them; (D) that puts the shared parts inside the runtime's folder, which is the opposite of separating them. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [22.2 Where did each line of my loop go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/the-map/)

**2. D.** Scoring from one vendor's events ties the evals to that runtime: a trace only one runtime produces is one of the four leaks. (A) this is how a clean tool should look; nothing in it depends on the runtime; (B) a skill with its source named is shared know-how that any runtime can load; (C) the process engine is a shared brick, and the re-check is a rail, not runtime code. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/)

**3. A.** The check reports now so its count can be matched with the inventory, and fails from step 12 once there is somewhere legal for runtime code to live. (B) nobody reads every line when agents write the code; that is why the rule is checked by a script; (C) a script fails a job by exiting with a non-zero code; nothing about the language stops it; (D) an import in a shared brick is the leak itself, on every branch, whether or not it is deployed. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/)

**4. C.** A boundary rule names files and imports precisely enough for a script to test it. (A) "carefully" is a wish; a script can't tell careful code from careless code; (B) "small" and "easy" have no threshold a script could check; (D) behaviour is measured by the golden set later, not by a rule about files. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [4.8 Find each layer in your own app](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/both-ai-vendors/)

**5. C.** An inventory the learner didn't check is Claude's opinion; reading a sample of rows makes it theirs. (A) Claude can misread a file, and the learner has to be able to defend every row; (B) a model's confidence in its own answer isn't evidence that the row is right; (D) there is no second runtime yet, and a passing score says nothing about where the code leaks. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [4.8 Find each layer in your own app](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/both-ai-vendors/)

**6. A.** The worker is the role; the runtime is the replaceable harness and the channel is how people reach it (book 2.3). (B) that is the runtime, which this bootcamp makes replaceable; (C) those are channels, which connect people to the worker; (D) the model is one part of the foundation, chosen and replaceable. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/)

**7. D.** The foundation runs the loop; the professional layer is what makes it this client's worker, and you build it whatever you choose (book 32.1). (A) the harness is part of the foundation you choose, not build; (B) durability comes with the runtime you choose, such as Pi Durable; (C) model access is one of the foundation's parts, swapped per runtime. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)

**8. B.** A rule in a prompt is a request; moved into the contract and checked in code, it holds on every runtime. (A) the same words can be weighed differently, and some runtimes add text of their own; (C) prompt caching doesn't share one tenant's prompt with another, and it isn't the problem here; (D) a line's cost is tiny; the problem is that a prompt can't enforce a limit. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)

**9. A.** A step never shares resources with an earlier one, so a later migration can't break work that is still graded or in use. (B) two Workers can't share a name in one account at all; cost has nothing to do with it; (C) the model sees only the tools the adapter gives it, whatever the Worker is called; (D) scores from different programs aren't added; this step compares runtimes, not programs. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/)

**10. C.** Design calls are the learner's: they decide and commit first, and Claude challenges without picking. (A) then the architecture is Claude's, and the learner can't defend it; (B) choosing between Claude's drafts still leaves the design to Claude; (D) the port needs boundaries to sit behind; drawing them is step 1's job. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)

**11. C.** A brick that should be shared now carries one runtime's format, so a swap breaks it. (A) a session ID is an internal identifier; the problem is whose format it is, not privacy; (B) length isn't the issue; any key would be as fast; (D) expiry varies by runtime; the leak is that the record depends on that runtime at all. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)

**12. B.** The two counts must match; a script that finds more than the review means the inventory missed rows. (A) the script reads the code; bending it to the inventory hides real leaks; (C) step 12 needs an inventory that is right, not an averaged count; (D) step 1 maps the worker; it doesn't fix leaks yet, and deleting imports blind can break it. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [4.8 Find each layer in your own app](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/both-ai-vendors/)

**13. A.** A brick is defined by its job and its contract, not by its folder or its vendor. (B) a folder's packaging says nothing about whether it has one job or a contract; (C) vendor features are what the bricks keep the worker independent of; (D) review status is a workflow matter, not what makes something a brick. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/)

**14. D.** The answer is for a business reader: keep, rewrite and size, not raw tables. (A) a 52-row table hands the analysis back to the reader; (B) the inventory exists because leaks were found; promising none is untrue; (C) file names are evidence for you, not an answer for the owner. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)

</details>

## Submission checklist

- [ ] The worker and its MCP server run as `bricks-step-01-<part>` on the Neon branch `bricks-step-01`, with the reference day and quiet days passing as before
- [ ] `INVENTORY.md` covers every file, with every leak quoted and assigned to a step, and the rows you corrected noted in `NOTES.md`
- [ ] The wake table traces each of the reference day's events to what woke the worker and where its state waited
- [ ] `ARCHITECTURE.md` written by you, with boundary rules a script can check
- [ ] `scripts/check-architecture.sh` runs in CI and reports every runtime import outside `src/runtime/` and every model call outside `src/models/`
- [ ] Ledger Desk's answer in `NOTES.md`
- [ ] **Tenant isolation:** the cross-tenant suite you brought passes on `bricks-step-01`, Crescent Sweets' look-alike MF-2291 included
- [ ] **Evals:** the reference day's and quiet days' scores with your existing runner, recorded in `NOTES.md`
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-01-done` and pushed

## References

- [Worker Bricks](../docs/worker-bricks.md)
- Book: [Chapter 4, The Architecture in One Picture](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/), [Chapter 32, Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/), [Chapter 40, Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/)
- [Part II's reference day](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/reference-day.md)

---

[← Step 00: Readiness Check](../step-00-readiness-check/) · [Roadmap](../README.md#roadmap) · [Step 2: The Eval Contract →](../step-02-the-eval-contract/)
