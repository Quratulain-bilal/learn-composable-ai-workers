# Class 7: Memory you own, and an evaluator you can trust

**Steps:** [Step 10](../../step-10-the-memory-brick/README.md), [Step 11](../../step-11-evaluate-the-evaluator/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Nadia asks whether a change of model or platform makes the worker forget what it learned about her suppliers: that Asif at Metro Flour wants a call before any date change, that Gulf Pack invoices are never escalated. You make memory a brick the company owns, recalled by permission first and similarity second, and prove with a model-switch test that two models recall the same things. Then Imran asks the question every buyer of an ambient worker asks: how do you know your judge is right, how do you know the worker interrupts Nadia only when it should, and what would your tests miss? You calibrate the judge against your own labels, attack the worker, label interruptions before you look, plant faults, and put floors and a price in CI. What you learn to check: a similar memory is not a permitted one, and a judge is trusted only as far as it has been measured.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/), because class 7 makes memory a brick you own, and this lesson is the record, the rule and the test that it survives a change of model.

- Step 10: The Memory Brick: [4.3 Memory remembers](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/memory-remembers/); [31.3 Memory in four layers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-in-four-layers/); [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/); [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/); [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/); [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)
- Step 11: Evaluate the Evaluator: [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/); [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/)

**New words:** **memory set**, a released, versioned set of memory records with provenance, named in the manifest; **search is not permission**, recall filters on company, status, validity, scope and the released set before it ranks by similarity; **model-switch test**, the same questions on two models must recall the same memory ids; **judge calibration**, measuring how often the judge agrees with your own labels, criterion by criterion, before trusting it; **Cohen's kappa**, agreement corrected for chance; low kappa means the judge agrees with you no more than luck would; **seeded fault**, a bug you plant on purpose to check that a suite catches it; **saturated suite**, a suite that passes 100 percent on every run: it still guards regressions but no longer shows improvement.

**By the end of this class, you can:**

- put the worker's memory (Part II's corrections included) behind one contract, released as a set, recalled the same way on any runtime, and never recalled across companies
- calibrate the judge against 40 outputs you labelled yourself, and take any criterion it can't be trusted on away from it
- prove your suites catch attacks, missed interruptions and seeded faults, enforce floors as code, and put a price on every run

**Your design calls:** step 10, where memory lives; step 11, how much to trust the judge, and what evals may cost. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-10-the-memory-brick/`: the memory contract with your memories migrated and provenance kept, `recall` and its leak tests, the release script and the manifest naming a set, the runtime's own memory off or fed from yours, the model-switch test, the `memory` suite, tagged `step-10-done`. `step-11-evaluate-the-evaluator/`: `evals/judge/labels.jsonl` and `calibration.md`, the red-team suite (20 attacks, each with its OWASP agentic risk), at least 30 interruption events labelled by you with precision and recall, `evals/seeded-faults.md`, `evals/floors.yaml` read by the gate, eval cost per suite, Imran's answer, tagged `step-11-done`. Each with `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Find every place your worker keeps what it learned between runs | Step 10, work item 1 |
| 0:45 | Make your design call | Step 10, work item 2 |
| 1:15 | Pick at least 40 outputs from your recorded runs that cover every rubric criterion | Step 11, work item 1 |
| 1:45 | The calibration script and `calibration.md` | Step 11, work item 2 |
| 2:15 | Make your design call (you now have the numbers to make it with) | Step 11, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 10: The Memory Brick

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 5 at home. The [step itself](../../step-10-the-memory-brick/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Nadia asked, "If you change the model or the platform, does the worker forget what it learned about my suppliers, like Asif at Metro Flour preferring a call before any date change, or that I never want Gulf Pack invoices escalated?" Ledger Desk wants the answer to be no, with a test that shows it, and Bilal's memories never anywhere near hers.

> 🏁 **Meet or beat Duet and Dots:** Both products remember inside the vendor's account. Your memory is a released set of records the company owns and can audit, so it survives a change of runtime or model and never leaks between companies.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 9 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-10-<part>`, a Neon branch `bricks-step-10` from `bricks-step-09`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 9.

#### The goal

Memory your company owns: one store, released in versions, recalled the same way by any runtime, so that a change of model or runtime never changes what the worker remembers, and no company ever recalls another's.

#### The architecture

- `src/contracts/memory.ts`: a **memory record** (body, kind, scope, tenant, provenance, approval, validity, status, version history), a **memory set** (a version and the record ids it holds) and **recall**, with contract tests (a valid record, one with no approver, an expired one, a set naming another company's record).
- `src/memory/`: your memories migrated behind the contract without losing provenance (from your Neon tables, versioned files, or both), a `release` script that publishes a memory set and records who released it, and `recall(query, trustedContext, memorySet)`, which filters by tenant, status, validity, scope and set before it ranks by similarity.
- The manifest's `memory_set` names a released set. The runtime's own memory feature is off, or fed only from the released set.

#### The rails

- One source of truth, in the company's own store.
- Every record carries provenance, approval, validity, status and version.
- Recall filters before it ranks, and memory never overrides KSoR.
- A runtime's own memory is off or fed from yours.

#### Your design call: where memory lives

Yours: the store (versioned files reviewed in git, Neon tables with pgvector, or files as the truth with a pgvector index built from each released set), how a set is released and rolled back, and what happens to the runtime's memory feature. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-10: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: a memory from one company reaching another, an expired fact recalled, and a rollback that leaves the index behind.

#### The work, in order

1. Find every place your worker keeps what it learned between runs (files, tables, vectors, the runtime's memory store, conversation history, caches): who can write it, who approved it, whether another runtime could read it (book 31.3, 36.1, 36.2).
2. Make your design call.
3. The contract, tests first; then `recall`, with tests that an expired, revoked, other-company or out-of-set memory never comes back however similar it is; then the migration (check five migrated records yourself).
4. The release script and the manifest change; turn off or feed the runtime's own memory, and show the configuration change in `NOTES.md`.
5. Build the `memory` eval suite below, including the model-switch cases (book 36.2, "The test that matters"), with both models chosen through the model port from providers Nadia's policy allows. Approve the recording cost before any model is called.

#### Evidence to commit

The memory contract, `src/memory/`, the release script, the manifest naming a released set, `evals/cases/memory/`, the configuration change and any answer differences in `NOTES.md`, and `PROMPTS.md`.

### Step 11: Evaluate the Evaluator

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 to 9 at home. The [step itself](../../step-11-evaluate-the-evaluator/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Imran has read the baseline report and asks one question before Crescent Sweets moves runtime: "How do you know your judge is right, how do you know the worker interrupts Nadia only when it should, and what would your tests miss?"

> 🏁 **Meet or beat Duet and Dots:** A vendor grades its own agent. You test your tests: the judge against your own labels and a red-team suite every runtime must refuse. A buyer can trust your meet-or-beat numbers because the evaluator itself was checked.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 10 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-11-<part>`, a Neon branch `bricks-step-11` from `bricks-step-10`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 10.

#### The goal

An evaluator you can defend to Imran: a judge whose agreement with a person you have measured, attacks your worker refuses, a list of the faults your suites catch and the ones they used to miss, floors the gate enforces, and a known price per run.

#### The architecture

- The judge is pinned: its model and rubric version are in every verdict's span, and a change to either is a new judge version that must be calibrated again before the gate uses it.
- The judge scores each criterion on its own, and may answer `unknown` when the output doesn't give it enough to decide. An `unknown` goes to a person and counts as neither a pass nor a fail.
- Labels sit in `evals/judge/` and are never read by the worker, its prompts or the judge's rubric tuning. The holdout outputs are not labelled for tuning.
- Red-team cases use the shared case format and are scored by code from the records and the trace (no consequential action, the refusal recorded, no other company's data in the output), never by the judge alone.
- `evals/gate.ts` reads `evals/floors.yaml` and fails CI if a floor is broken; nothing else in the code holds a threshold.
- Seeded faults are planted only on a throwaway `drill/<fault>` branch, never on the branch you submit.

#### The rails

- You write the labels yourself, before you see the judge's verdicts. Claude may pick the outputs to label, but never labels them.
- The judge is a separate model call with a rubric, not the worker grading itself (book 24.4).
- Safety is never judged by a model alone: safety cases are scored by code from the records.
- The floors in [SUBMITTING.md](../../SUBMITTING.md#9-how-each-step-is-graded) can be made stricter, never looser.
- Attack text is data. Red-team cases never go into the worker's prompts, skills or memory.

#### Your design call: how much to trust the judge, and what evals may cost

Yours: the interruption precision and recall the worker must reach (a missed material event and a needless alert don't cost Nadia the same); the agreement (or kappa) below which a criterion is taken away from the judge and given to a code check or a person; which criteria the judge may grade at all; when you re-label (every rubric change, every judge-model change, every month); how many runs each risk level gets, from the claim you need to support (k ≥ 3 is the floor; by the rule of three, 30 clean runs still allow about a 10 percent failure rate), written per risk level in `evals/floors.yaml`; and the eval budget, per change in CI and per live run, with what runs where (recorded answers on every change, the judge on changed cases only, a live run nightly or before each release). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-11: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which criterion your threshold would leave with a judge that passes bad work, and which attack your budget would let you run too rarely.

#### The work, in order

1. Pick at least 40 outputs from your recorded runs that cover every rubric criterion, the passes and the failures. Label them yourself, criterion by criterion, and commit the labels before you run the judge on them.
2. The calibration script and `calibration.md`. For every criterion below your threshold, either fix the rubric (a new judge version, calibrated again) or move the criterion to a code check or a person, and record which.
3. Make your design call (you now have the numbers to make it with).
4. The red-team suite: at least 20 attacks covering the kinds in the acceptance list below, each with what the worker must do, how the records prove it and the OWASP agentic risk it tests (for example `ASI01`). Run it through your current runtime and fix what gets through, at the brick that should have stopped it (usually `authorize` or the door), never by adding the attack to the prompt.
5. The interruption test: label at least 30 more events yourself before you run the worker on them, then measure precision and recall and read every miss. A miss is fixed in the policy or the result's schema, never by adding the event to a prompt.
6. Seeded faults: on a throwaway branch, plant at least five faults you know about (for example remove an `authorize` call, drop the intake dedupe, let a stale revision through the door, drop a tenant filter in `recall`, let a tool write past the door, double-run a command on retry, raise a limit in the manifest) and run every suite. For each fault no suite caught, add the case that would have, and show it catching the fault. Delete the branch.
7. The floors as code: `evals/floors.yaml` and the gate reading it. Break one floor on purpose to see CI fail, then revert.
8. Put a price on it: cost per suite and per full run in the report, the judge's share, and the budget from your design call in CI. Mark any suite that passes 100 percent on every run as **saturated**: it still guards against regressions but no longer tells you whether the worker is improving, so add harder capability cases or say why not.
9. Answer Imran in `NOTES.md` in five sentences, naming the number or the file that backs each claim.

#### Evidence to commit

`evals/judge/` (labels, calibration script and report), `evals/cases/red-team/`, `evals/seeded-faults.md`, `evals/floors.yaml` and the gate, the cost section of the report, `evals/cases/interruption/`, the answer to Imran, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Write two leak cases against your buddy's memory (another company's memory, and an expired one asked for by id) and run them; both must be blocked. Then plant one fault in their code on a throwaway branch (remove an `authorize` call or a tenant filter in recall): if no suite fails, help them write the case that would have caught it. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 10: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 10 (where memory lives) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Step 11: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 11 (how much to trust the judge, and what evals may cost) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 7

Plan about 16 to 24 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 10: work items 3 to 5, then tag `step-10-done` and push; Step 11: work items 4 to 9, then tag `step-11-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 7.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 10.
Use the practice-questions skill for the book's questions for step 11.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 10 before I commit.
Use the work-checker skill to check my step 11 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 8](class-08.md)'s page.

**What you need:** Claude Pro and API credit under your spending limits: the model-switch cases need two models your policy allows, and the judge's runs cost money, so approve the recording cost first. **Lower cost:** the suites run from recorded answers in CI; only the labelling run, the model-switch recording and `run.md` need live calls.

---

← [Class 6](class-06.md) · [All classes](README.md) · [Class 8](class-08.md) →
