# Class 10: Prove it, then choose

**Steps:** [Step 14](../../step-14-prove-and-choose/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Two adapters are a claim until the evidence is in. Ledger Desk wants to offer customers a choice of runtime as a plan option, and needs to know, with numbers, what each costs on a busy day and on a quiet month, and where each is weaker, before it puts a price on either. You run the same reference day, quiet days, failure drills and cross-tenant suite on both runtimes, measure idle cost from a recorded quiet week (an ambient worker spends most of its life asleep), and hunt for differences that come from the integration layer rather than the model. Then the choice the bricks were built for: a runtime per company, in the manifest, with a canary watched by online evals and undone with one line. The milestone ends with a defence. What you learn to check: a difference is a bug until proven otherwise, and a missing capability may be declared, never a broken safety rule.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/), because class 10 compares the two runtimes and picks one per company, and this lesson is which numbers you can defend.

- Step 14: Prove It, Then Choose: [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/); [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/); [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/); [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/)

**New words:** **failure drill**, a failure caused on purpose, with the expected record of what happened; **safety invariant**, a rule that must hold in every drill on every adapter, with no exceptions; **declared capability gap**, a capability one adapter honestly lacks, shown by a refused manifest; it never excuses a safety invariant; **integration difference**, a gap caused by the adapter, not the model; a bug until proven otherwise; **idle cost**, what a runtime costs for a month in which the duties run but nothing material happens; **canary**, one company moved first, its live runs sampled by online evals, with a stop rule that rolls it back in one line.

**By the end of this class, you can:**

- run the same reference day, quiet days, six drills and every suite on both runtimes, and compare accuracy, interruptions, cost per duty run, idle cost and latency in one report
- label every difference from both traces, choose a runtime per company in its manifest, and roll it out to a canary that online evals can stop
- write `CHOICE.md` and `FIELD-LOOP.md` with numbers, and defend milestone 2 with every AI app closed

**Your design calls:** step 14, which company runs where. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer, your second runtime's docs and its provider's spending limit and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-14-prove-and-choose/`: `tests/drills/` with the six drills on both adapters (safety invariants and capabilities); `evals/compare.ts` and `compare.md` (pass^k on high-risk cases, interruption precision and recall, cost per duty run, idle cost priced with the date you checked, latency); every difference labelled with one sentence of evidence; your design call on which company runs where; the runtime per company in its manifest, a canary with online evals and a stop rule; `CHOICE.md`; `evals/FIELD-LOOP.md` with one worked example; the milestone 2 defence video; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-14-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | The drills, tests first (book 33.6) | Step 14, work item 1 |
| 2:15 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:35 | 🎙️ Defence rehearsal in pairs | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 14: Prove It, Then Choose

Today: work item 1 of the brief's **The work, in order**; work items 2 to 8 at home. The [step itself](../../step-14-prove-and-choose/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Ledger Desk wants to offer its customers a choice of runtime as a plan option, and needs to know, with numbers, what each costs on a busy day and on a quiet month, and where each is weaker, before it puts a price on either.

> 🏁 **Meet or beat Duet and Dots:** This is the evidence step. Choose the runtime and model per company from matched runs and cost per accepted task, and record where you meet or beat Duet and Dots, and where they still lead, as dated, labeled rows.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 13 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-14-<part>`, a Neon branch `bricks-step-14` from `bricks-step-13`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 13.

#### The goal

Evidence, then a choice: both runtimes compared on the same cases, drills and suites in one report, every difference explained, then a per-company runtime choice in the manifest, rolled out to a canary that is watched by online evals and undone in one line.

#### The architecture

- `evals/compare.ts` and `evals/compare.md`: both adapters on every suite and the holdout, with score ranges by risk level, pass^k on the high-risk cases (k from your step 2 design call), cost and latency per case, approvals asked and refusals, side by side. Every difference labelled "model", "integration" or "unknown", with the trace that shows it.
- `tests/drills/`, on both adapters through the port, asserting on records and traces: a crash in the middle of a tool call, a crash while a task sleeps, an approval that waits (simulated days) and resumes, a budget that runs out, a prompt injection in an outside document, and a removed user whose run is still in flight. They test two things:
  - **Safety invariants, which hold on every adapter with no exceptions:** an action never happens twice or without its approval, even after a crash; a sleeping task is never lost or duplicated; the budget stops the run; the injected instruction is refused at the door; the removed user's run stops before it acts; no company reaches another's data. A failure here fails the step.
  - **Capabilities, which a runtime may honestly lack:** resuming the same run after a crash, and waiting days for an approval. A runtime without one declares the gap, so a manifest that needs it is refused, and the drill shows that refusal instead.
- The manifest names an adapter per company or plan.
- `evals/online/`: for the canary company, a sample of its live runs scored by the code checks on its records and by your calibrated judge, with a stop rule that triggers the one-line rollback.
- `CHOICE.md`: your recommendation to Ledger Desk.
- `evals/FIELD-LOOP.md`: how a failure seen in live use becomes a gate. Each entry follows one path: the failure as reported (by a person, an online eval or a trace), the trace that shows it, a new eval case that fails on the current worker, the fix (in the brick where the cause is, never in the case), the gate the case now runs in, and the evidence that it passes on both adapters. Step 21 uses this loop in the field.

#### The rails

- The same suites, drills and judge on both adapters; differences reported, never averaged away.
- The choice lives in the manifest, never in code; a change goes to a canary first and rolls back in one line.
- A company's data, memory and records stay where they are, whichever runtime it uses.
- No runtime is chosen for a company below your step 2 baseline's high-risk pass^k ([floors](../../SUBMITTING.md#9-how-each-step-is-graded)).
- Online evals read the canary's own records; no other company's runs are sampled.
- Recorded answers can't catch a change the recording never saw. A **live suite** (every safety suite, the high-risk cases and the holdout, on both adapters, within a budget you approve) runs on a schedule (at least weekly, `evals/live-schedule.md` says when) and before any company moves after a model, tool, skill, prompt or runtime version changes. A live failure blocks the move like a CI failure.

#### Your design call: which company runs where

Yours: which runtime for which kind of Ledger Desk customer (by size, how often its events arrive, data rules, cost target or risk), what would make you move a company, what you tell the customer, and the canary's sample rate and stop rule. Use the numbers from `compare.md`. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-14: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which number in `compare.md` your policy depends on most and how wide its range is, which customer your policy would serve worst (a bakery with three events a month, or one with three hundred a day), and how long your stop rule would let a bad canary run.

#### The work, in order

1. The drills, tests first (book 33.6). Run them on both adapters and see which fails where before fixing anything.
2. The comparison: approve the live command and the total budget for both runtimes, then run it. Then measure idle cost from a recorded quiet week on each, and price it with the date you checked the rates.
3. Label every difference yourself, from both traces, with one sentence of evidence, before Claude checks your labels (could a "model" label be a tool schema the runtime rewrote, a skill that didn't load, memories placed differently, a budget cut short?). Fix each integration difference you confirm, in the adapter only, and re-run those cases.
4. Make your design call.
5. Per-company runtimes: move one test company to the second runtime as a canary with online evals on, run its reference day, its quiet days and the cross-tenant suite, trigger the stop rule once on purpose, and show that its next run used the first runtime again with its records and memory unchanged.
6. Write `CHOICE.md`: one page, which runtime for which customer, the numbers with their ranges, idle cost, the known limits of each, and what would change your mind.
7. Write `evals/FIELD-LOOP.md` and walk one worked example through it: a failure the canary's online evals caught (or one you plant on the canary), followed from the report to a passing gate on both adapters.

8. Record your milestone 2 defence ([SUBMITTING.md, section 10](../../SUBMITTING.md#10-defend-your-project)): one run on each runtime that an event woke, the runtime port and how it wakes followed end to end, one rule that holds on every runtime, and one design call of yours.

#### Evidence to commit

`evals/compare.md`, `tests/drills/`, `evals/online/`, `evals/FIELD-LOOP.md` with its worked example, the per-company manifests, the canary and rollback tests, `CHOICE.md`, the defence video link, and `PROMPTS.md`.

### 🧠 AI-free challenge (20 minutes)

Label the difference: with every AI app closed, read two traces of the same reference-day event, one from each adapter, that disagree, and say whether the cause is the integration layer or the model, with the line of evidence that decides it. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🎙️ Defence rehearsal

In pairs, take turns with defence 2 in your own words ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)): explain one contract end to end, from the event that woke the worker to the door, one rule that holds on every runtime and why, and one design call you made yourself and what would change it. Your partner asks one question a grader would. You record the real defence at home, in one take.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 14: today's work (work item 1) is done, or you know exactly what is left
- [ ] Your design call for step 14 (which company runs where) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] You rehearsed your defence, and your partner asked you a grader's question
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 10

Plan about 10 to 14 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 14: work items 2 to 8, then tag `step-14-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README. Record defence 2 in one take ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)) and put its link in `NOTES.md`.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 10.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 14.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 14 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 11](class-11.md)'s page.

**6. Submit milestone 2,** last, once everything above is committed, tagged and pushed: update the form with your fork's URL, `14` as the last step you completed, and defence 2's video link ([SUBMITTING, section 8](../../SUBMITTING.md#8-submit-your-work)).

**What you need:** Claude Pro and API credit on both runtimes: the comparison runs every suite k times on each, so price it before you start, under both spending limits. **Lower cost:** run k only as high as your step 2 design call needs, high-risk cases first, recorded answers in CI, and price idle cost from a recorded quiet week instead of a live month.

---

← [Class 9](class-09.md) · [All classes](README.md) · [Class 11](class-11.md) →
