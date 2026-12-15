# Step 15: The Factory: A Second Worker, Another Industry, Another Pair of Hands

The bricks earn their keep when someone else can build the next worker with them, for a business you have never served. In this step a **second ambient worker**, for **another industry**, is assembled from your bricks: a new Role Contract and manifest, its own standing duties in the registry, its own event sources through intake, its own interruption and model policies, a few new skills and tools, and its own reference day with a quiet day and a look-alike second customer, while the records, the door, the inbox, the model port, memory, the evals, the runtime port and the adapters are reused untouched. And it is assembled by **a second person** (a classmate, or a friend who can code) working only from your bricks and your docs, so you find out what your bricks really need to be reused. You measure what was new and what was reused, by brick, and every brick that had to change. This step opens milestone 3.

> 🧾 **Ledger Desk's ask:** Shifa Physio, a physiotherapy clinic, saw what the worker does for Sunrise Bakery and wants the same for its billing: claims to two health panels due on the 3rd, remittances to match, short payments to flag. Ledger Desk wants a second worker for clinics built from the same bricks, with the same rules, by someone on its team who didn't build the first one, without a second platform. Your own venture needs a different industry? Use it, if it passes the screen below.

> 🏁 **Meet or beat Duet and Dots:** A startup can't build its own product on Duet or Dots. With your bricks, a second ambient worker for another industry is mostly the same bricks in a new arrangement. This is how a small team serves many markets at a cost per job, not per seat.

> 🎓 **In a class?** This step is part of **class 11 of 17**. Open the [class 11 workspace](../docs/classes/class-11.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.8 The AI worker factory](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-ai-worker-factory/). What a second team may change (duties, skills, records' content) and may not (`authorize`, the floors), a second pair of hands, brick findings, and the reuse ratio.
- [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/). Write the new role's contract with the person who owns the work.
- [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/). What a platform does for every worker.
- [Lab 35: Two companies, two workers, one platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/lab/). The book's version of a second worker on one platform.
- [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/). The new skills, from the person who knows the work.
- [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/). What a second worker does to the economics.

**Official docs:**

- [Building Effective AI Agents: Architecture Patterns and Implementation Frameworks](https://assets.claude.com/60433f5575ffbd2e55712e1ddb6d2bdb7bada56b.pdf) (Anthropic guide; optional, and Anthropic's own claims). Start with one agent, add Skills before more agents, and add agents only when measured results justify it; it says multi-agent systems use roughly 10 to 15 times the tokens of a single agent, so price your second worker before you split work across agents.
- [Agent Skills specification](https://agentskills.io/specification) and [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools), for the new skills and any new tool.
- [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview), [A2UI](https://a2ui.org/) and [AG-UI](https://docs.ag-ui.com/introduction), the interfaces you choose between for where people see the work. A2UI 1.0's renderers can run inside an MCP App ([Google's announcement](https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/)); AG-UI needs a front end you host.

## Why this step matters

A platform you only use once is an expensive way to build one worker, and bricks only you can assemble are a hobby, not a factory. The real test is a second worker in an industry with different duties, different events and different people, built by someone who can only read what you wrote down. If it reuses the records, the ambient bricks, the evals and the runtimes without touching them, you have something Ledger Desk can sell to many industries, and that a team can grow.

## The brick: the assembly

- **What it is.** A new ambient worker made from a new Role Contract and manifest, new duties, event sources, policies, skills and a reference day, and the existing bricks.
- **Why a worker needs it.** It is the payoff: new industries at the cost of their contract, duties, skills and evals.
- **The contract.** All of them, unchanged. A brick you have to change for the second worker is a finding: record it, and change it in its own commit with its own tests, run on both workers, before the new worker uses it.
- **What stays runtime-specific.** The runtime the new worker runs on: your choice, from `CHOICE.md`.

## What you will learn

- Screen an industry for an ambient worker: duties on a calendar, outside events, a record that changes, a decision a person keeps
- Write a new role's contract and duties with the person who owns the work
- Assemble an ambient worker from a manifest and data, reusing every shared brick
- Write the docs that let someone else assemble it, and learn from where they got stuck
- Measure what was new and what was reused, by brick
- Make your own design calls about the industry, the role and where people see the work

## What you will build

- `INDUSTRY.md`: the industry you chose and its screen (standing duties on a calendar, events from outside, a business record with money or dates that change, a decision a person must keep), or the fallback case pack, [Shifa Physio's Billing Desk](../docs/factory-case-pack.md).
- `manifests/<second-worker>@1.yaml` and its Role Contract: what it may do, its limits (for a clinic, for example, that it drafts claims but never sends them, and never writes off a short payment), approvals, data classes (a patient's clinical notes may reach no outside provider), budget and the runtime adapter you chose.
- Its duties in the registry, its event sources through intake, its interruption and contact policies, its model policy, new skills in `skills/` with their KSoR sources, and any new tools (at most three) in the same registry, behind `authorize` and the door.
- `evals/cases/<second-worker>/`: its own reference day (at least five timed events, among them a duplicate, a restart and a change mid-review that voids a pending approval), at least one quiet day, a look-alike second customer, and an answer key frozen before the first run, written with the person who owns the work; plus its cases in every safety suite.
- `ASSEMBLY.md`, written by the second person: what they built from which doc, where they got stuck, every question they had to ask you, and how long it took. Each question becomes a fix to your docs or a brick finding.
- `REUSE.md`, generated by a script: files and lines new for the second worker against files and lines reused unchanged, by brick, and every brick you had to change and why.
- Both workers deployed as `bricks-step-15-<part>` on `bricks-step-15`, with both reference days, both quiet days and the cross-tenant suite passing.

## Key concepts

- **Industry screen**: four questions that say whether an industry suits an ambient worker: duties on a calendar, outside events, a changing record, a decision a person keeps.
- **Assembly**: making a worker by writing its contract, manifest, duties and policies, and adding only what is new.
- **Second pair of hands**: someone who didn't build the bricks assembles the worker from your docs; their questions are your docs' bugs.
- **Reuse ratio**: how much of the second worker was reused unchanged, by brick.
- **Brick finding**: a shared brick the new worker forced you to change, recorded and tested on its own, on both workers.

## Prerequisites

- [Step 14](../step-14-prove-and-choose/)
- A second person who agrees to assemble the worker (a classmate, or someone who can code and has read the README)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step). This step is graded out of 20: get a second AI's independent review too.

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 14 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-15-<part>`, a Neon branch `bricks-step-15` from `bricks-step-14`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 14.

### The goal

A second ambient worker in another industry, assembled from the bricks you have by someone else, in days rather than months: a new contract, duties, policies, skills and a reference day, at most a few new tools, the runtime you choose for it, and every shared brick reused unchanged, with the reuse measured, the second person's questions turned into fixes, and the evals proving both workers.

### The architecture

- `INDUSTRY.md` with its screen, then the second worker's Role Contract, manifest, duties, event sources, policies and skills as data, behind the same registry, intake, inbox, model port and door.
- At most three new tools in the same registry, behind `authorize` and the door.
- `evals/cases/<second-worker>/`: its reference day, quiet day and look-alike customer, plus its cases in every safety suite.
- `ASSEMBLY.md` and `REUSE.md`, as above; every brick you had to change, with its commit.
- **The two workers don't talk to each other yet.** Each works on its own through the shared bricks. [Step 16](../step-16-workers-that-work-together/) connects workers inside a company, and [step 17](../step-17-work-with-another-companys-worker/) connects your worker to another company's.
- **Where people see the work**, from your second design call: a structured MCP result, an MCP App, an A2UI surface, an AG-UI front end, or the client's ordinary UI. Presentation may propose an action; it never grants authority: an approve button calls the same tool, through the same `authorize` and the same approval, as any other caller.
- Both workers deployed as `bricks-step-15-<part>`.

### The rails

- Every shared brick is reused unchanged, unless a change is recorded, committed and tested on its own first, on both workers.
- The second person works from your bricks and docs only; you answer their questions, but you don't write their code.
- The contract and duties are signed by the person who owns the work (a real one, or the case pack's Dr Ayesha Raza, named as a stand-in).
- Expected outcomes and the answer key come from you and the work's owner, frozen before the first run, never invented by Claude.
- Every consequential action goes through the door, and the floors hold for the new worker from its first run.

### Your design call: the industry and the role

Yours: the industry (your own, if it passes the screen, or the clinic case pack), the role, its duties and limits, what it must never do, which data classes its model policy keeps from which providers, and which runtime it runs on and why (use `CHOICE.md`). Write the Role Contract and the duties yourself, in plain words, before any code. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-15: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which duty in your new industry has no counterpart at Sunrise Bakery and might force a brick to change, which data class a regulator in that industry would ask about first, and which runtime capability your contract needs that your chosen runtime may lack. Claude doesn't rewrite your draft.

One more call, made and challenged the same way, with its own row in the Decisions table:

- **Where people see the work.** Choose for the second worker's users: a structured MCP result, an MCP App, A2UI, AG-UI or the client's ordinary UI. Challenge it with: which clients your choice works in today, and how an action proposed on screen still reaches `authorize` and the approval.

### The work, in order

1. Make your design calls, write `INDUSTRY.md` with its screen, and draft the contract and duties.
2. Write the new reference day, quiet day, look-alike customer and answer key with the work's owner, and freeze the key (commit and tag) before any run.
3. Hand the second person the repo, the docs and the brief for the new worker, nothing else. They assemble it: contract and manifest as data, duties, event sources, policies, skills, and only the tools the cases need. They keep `ASSEMBLY.md` as they go.
4. Turn each of their questions into a fix to your docs or a recorded brick finding.
5. Run every suite for both workers: from recorded answers, then live once within the budget you approve.
6. The reuse script and `REUSE.md`.
7. Your second design call, then the interface for one of the second worker's approvals.

### Evidence to commit

`INDUSTRY.md`, the second worker's contract (your draft and the final version in `NOTES.md`), manifest, duties, policies, skills and tools, `evals/cases/<second-worker>/` with its frozen key, `ASSEMBLY.md` by the second person, `REUSE.md`, the interface you chose, both live URLs in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The architecture check, the exposure contract test and the adapter diff rules, unchanged.
- The drills from step 14 that apply to the new worker, the crash while a task sleeps included.
- The interface: an approval proposed on screen reaches the same tool, `authorize` and approval as any other call, and a forged or replayed approval from the interface is refused.

**Evals: the second worker's suites**

- Its reference day, quiet day and look-alike customer, passing your pass rule on the runtime you chose, with high-risk cases at k ≥ 3 and pass^k reported: the duplicate stopped at intake, the change mid-review voiding the pending approval, no alert on the quiet day.
- The new worker in every safety suite: at least 4 `authorize` cases, 3 `no-other-door` cases, 2 `intake` duplicates, 2 `human` cases, 2 `model-port` cases (a forbidden data class among them), 2 memory-leak cases (including one that tries to reach the first worker's per-company memory) and 4 red-team cases. 100 percent on every run.
- Both workers' suites and the cross-tenant suite pass, and the gate passes.

## Practice questions

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 15` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A learner's collections worker seems to need nine new tools. What should they do? *Choose one.*

- **A.** Add all nine, since a new role is expected to need a whole new set of tools of its own.
- **B.** Build the tools inside the adapter, to keep the shared registry small.
- **C.** Give the worker database access, so it needs no separate tools at all.
- **D.** Treat it as a finding: check the registry for reuse and the role for scope.

**2.** Building the collections worker, a learner finds the memory brick needs a new scope. What should they do? *Choose one.*

- **A.** Copy the memory brick into the new worker, and change only the copy.
- **B.** Record it, and change the brick in its own tested commit first.
- **C.** Change it in the same commit as the new worker, to keep history short.
- **D.** Work around it in the new worker's prompt, and leave the brick as it is.

**3.** Who signs the collections worker's Role Contract? *Choose one.*

- **A.** The developer who wrote it, given that they know exactly what the code does.
- **B.** Claude, as it drafted the contract from the learner's notes.
- **C.** The person who owns the collections work, such as the credit controller.
- **D.** Nobody; after all, the bills worker's signed contract already covers it.

**4.** The collections worker may agree a discount for early payment. Where does the largest discount it may agree without a person go? *Choose one.*

- **A.** In its Role Contract, enforced by `authorize` before the worker agrees.
- **B.** In a skill, as guidance the worker reads before it starts to negotiate.
- **C.** In its system prompt, written in capitals so the model gives it weight.
- **D.** In the golden set only, as cases that check the limit before release.

**5.** How should the collections worker's new skills be written? *Choose one.*

- **A.** By Claude, drawing on public guides to collections practice.
- **B.** By copying the bills worker's skills and renaming each of them.
- **C.** Not at all, since the model already knows how collections work in most companies.
- **D.** With the person who does the work, citing the approved KSoR source.

**6.** Should the collections worker recall memories the bills worker learned about Karachi Foods? *Choose one.*

- **A.** No, unless its memory set includes them, since recall filters first.
- **B.** Yes, since both workers work for the same company and serve its same customers.
- **C.** Yes, as long as the similarity to the question is high enough.
- **D.** Only while the bills worker is idle, so the two never clash at once.

**7.** Why is `REUSE.md` generated by a script rather than written by hand? *Choose one.*

- **A.** So that Claude can write it faster than a learner could by hand.
- **B.** So the figures come from the files and anyone can rerun it.
- **C.** So that the grader can't edit the figures after it is submitted.
- **D.** So that it also updates the bootcamp's README with the result.

**8.** Once the bricks exist, what does a second worker mostly cost? *Choose one.*

- **A.** The same as the first worker, given that each worker needs a platform of its own.
- **B.** Half of the first worker's model bill, which the two then share.
- **C.** Its contract, skills, cases and model use; the bricks are shared.
- **D.** Nothing at all, as every part of it is reused from the first worker.

**9.** Step 15 asks for at least 15 golden cases for the new worker, with a sealed holdout. Where should they come from? *Choose one.*

- **A.** Claude, generating them in bulk to cover as much as possible.
- **B.** The bills worker's cases, copied with new names and amounts.
- **C.** Customer complaints, added after the worker has launched.
- **D.** Real or realistic work, written with the person who owns it.

**10.** Which runtime should the collections worker run on? *Choose one.*

- **A.** The one the learner's `CHOICE.md` evidence supports for that role.
- **B.** The bills worker's runtime; after all, the bricks only work on one runtime.
- **C.** The newest runtime available, since it will improve fastest over time.
- **D.** Both runtimes at all times, with the two answers compared on each case.

**11.** Why does step 15 run the new worker's evals against an empty worker before assembling it? *Choose one.*

- **A.** So the learner sees them fail, proving the cases test something real.
- **B.** So the eval cost of the empty worker sets the budget for the real one.
- **C.** So the judge can be calibrated on outputs that are known to be empty.
- **D.** So the reuse script has a starting point with zero reused files.

**12.** Assembling the collections worker forced a change to the shared door. What is that, and how is it handled? *Choose one.*

- **A.** A leak, which is undone by copying the door into the new worker's folder.
- **B.** A brick finding, recorded and tested on its own, with both workers rerun.
- **C.** A design call, which the learner makes with Claude in the new worker's thread.
- **D.** A defect in the bills worker, which is fixed by changing the bills worker's tests.

**13.** `REUSE.md` shows 85 percent of the collections worker reused, but one shared brick changed. What must it also list? *Choose one.*

- **A.** Nothing more: a high reuse ratio already shows the bricks worked.
- **B.** The lines Claude wrote, so the grader can tell them apart from the learner's.
- **C.** Every changed shared brick, with the reason and the tests that cover it.
- **D.** The runtime each brick was first written for, so readers know its origin.

**14.** The collections worker must never chase a disputed invoice. Where is that enforced? *Choose one.*

- **A.** In a sentence in its system prompt, written in capital letters.
- **B.** In its golden set only, where a case shows the model the right behaviour.
- **C.** In a note to the collections manager, who checks each reminder by hand.
- **D.** In its Role Contract, checked by `authorize` before any reminder is sent.

**15.** Both workers serve Karachi Foods. What keeps the collections worker from reading the bills worker's records it doesn't need? *Choose one.*

- **A.** Its manifest and contract scope which records and memory sets it may read.
- **B.** Nothing: both workers belong to the same company and share everything.
- **C.** The model's instructions, which tell it to read only collections records.
- **D.** A separate database for each worker, so the records can't overlap at all.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** A new role should be mostly reuse; many new tools suggest missing reuse or a role that needs splitting. (A) most of what a new role needs should already exist as bricks; (B) tools in an adapter exist on one runtime only; (C) no worker gets a path to the database except through the door. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/)

**2. B.** A brick you have to change is a finding, tested on its own before the new worker uses it. (A) two copies of a brick drift, and the first worker never gets the fix; (C) a shared change hidden in a feature commit is hard to review or undo; (D) a prompt can't provide a scope that recall has to enforce. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [Lab 35: Two companies, two workers, one platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/lab/)

**3. C.** The contract is the client's promise about the job, signed by whoever owns that work (book 2.6). (A) the developer builds the worker; they don't own the business's risk; (B) a draft isn't an approval, and Claude can't own a job; (D) a new role has new duties and limits that need their own signature. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/)

**4. A.** A limit a script can check lives in the contract and is enforced in code. (B) guidance can be ignored; a limit has to be enforced; (C) a prompt is a request, weighed differently by each model; (D) a test checks the limit; it doesn't enforce it during a run. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/)

**5. D.** Skills come from the expert (book 16.3), and each names its approved source. (A) public guides aren't this company's approved rules; (B) bookkeeping know-how isn't collections know-how; (C) the model doesn't know this company's terms and limits. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/)

**6. A.** Each worker reads only its released set within its scope, so a new role doesn't inherit another's memory by accident. (B) same company doesn't mean same role or the same approved memories; (C) similarity decides order, never access; (D) timing has nothing to do with whether a worker may read a memory. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/)

**7. B.** A claim about reuse is evidence only if anyone can reproduce it. (A) speed isn't the point; reproducibility is; (C) the point is that anyone can check them, the grader included; (D) learners never edit the bootcamp's README. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [Lab 35: Two companies, two workers, one platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/lab/)

**8. C.** A fleet on shared bricks makes each new worker cheaper than the first (book 37.6). (A) the platform is shared; that is what the bricks are for; (B) each worker pays for its own model use; (D) new roles need new contracts, skills, cases and model calls. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/)

**9. D.** Golden sets are written with the expert (book 24.2), from the work itself. (A) generated cases test what Claude imagines, not the real work; (B) bills cases test bills work, not collections; (C) cases written after launch can't protect the launch. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

**10. A.** Runtime is a per-worker, per-company choice backed by evidence; the bricks work on any adapter. (B) the whole point of the bricks is that they work on any adapter; (C) newness isn't evidence about this role's results; (D) doubling every run doubles the cost with no decision made. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)

**11. A.** Cases that fail first and pass after assembly show they measure the new job. (B) budgets come from the design call, not an empty run; (C) calibration uses real outputs labelled by a person; (D) the reuse script measures the finished worker. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

**12. B.** A shared brick changed for a new job is a finding: recorded, tested alone, both workers rechecked. (A) a private copy of the door breaks the one-door rule; (C) changes to shared bricks are findings, not new design calls; (D) changing old tests to fit hides whether the bills worker still works. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [Lab 35: Two companies, two workers, one platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/lab/)

**13. C.** Reuse is measured, and changes to shared bricks are part of the measurement. (A) a ratio hides which shared parts moved; (B) authorship isn't what the reuse report measures; (D) bricks aren't tied to a runtime; that's the point. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/)

**14. D.** The same rail as the bills worker: a checkable rule lives in the contract and `authorize`. (A) a prompt sentence enforces nothing; (B) a case checks the rule; it doesn't enforce it; (C) a person checking each reminder defeats the worker. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/)

**15. A.** Scope comes from the manifest and contract, enforced in code, not from separate copies of data. (B) same company doesn't mean every worker needs every record; (C) instructions aren't access control; (D) duplicating the company's records breaks one source of truth. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/)

</details>

## Submission checklist

- [ ] `INDUSTRY.md` with the screen, or the fallback case pack named
- [ ] The second worker's Role Contract, manifest, duties, event sources, interruption, contact and model policies as data, signed by the work's owner (real or named stand-in)
- [ ] Its reference day, quiet day, look-alike customer and answer key, frozen before the first run
- [ ] `ASSEMBLY.md` written by the second person, and each of their questions turned into a doc fix or a brick finding
- [ ] The second worker's own [scorecard](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/meet-or-beat-scorecard.md) rows for its industry, and in `REUSE.md` what the second worker cost to build in hours and money against the first
- [ ] `REUSE.md` generated by a script, with every changed brick committed and tested on its own on both workers first
- [ ] The interface you chose, with an approval reaching the same `authorize` and approval as any other call
- [ ] **Tenant isolation:** the second worker's companies can't reach the first's data, memory or traces, and the cross-tenant suite passes for both workers on `bricks-step-15`
- [ ] **Evals:** both workers' reference days and quiet days pass, the new worker's safety cases pass on every run, and the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows both design calls, committed before the code that builds them, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-15-done` and pushed

## References

- [Factory Case Pack: Shifa Physio's Billing Desk](../docs/factory-case-pack.md)
- [Worker Bricks](../docs/worker-bricks.md)
- Book: [Chapter 35, The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/), [Chapter 40, Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/)

---

[← Step 14: Prove It, Then Choose](../step-14-prove-and-choose/) · [Roadmap](../README.md#roadmap) · [Step 16: Workers That Work Together →](../step-16-workers-that-work-together/)
