# Class 17: Take it into the field

**Steps:** [Step 21](../../step-21-discovery-to-adopted-outcome/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** A worker that passes every suite can still fail in the field: the wrong problem solved because only the buyer was asked, success defined after the numbers came in, clerks with access who never use it, or an ambient worker whose messages people stop reading after a month. Indus Wholesale, a distributor in Lahore and Karachi, tells Ledger Desk only that its finance operations are too slow and exceptions eat the team's week. You hold two discovery conversations (role players use the case pack's cards; founders talk to their own customer), map the work and the client's systems, write the outcome contract before any evidence, run a pilot in shadow mode, report adoption apart from access, turn each failure into an eval case, and give the finance director a readout that recommends expand, revise or stop. What you learn to check: the bar is written before the evidence, and a guardrail crossed means stop, whatever else improved.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/), because class 17 maps a client's work step by step with an owner for each step, and this lesson is how.

- Step 21: From Discovery to Adopted Outcome: [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/); [The ladder and the target design](https://agentfactory.panaversity.org/automating-repeatable-processes/the-ladder-and-the-target-design/); [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/); [Controls and gates](https://agentfactory.panaversity.org/automating-repeatable-processes/controls-and-gates/); [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/); [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/); [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/)

**New words:** **discovery**, conversations with the people who do and own the work, to learn how it really happens before deciding what to build; **brownfield**, a client's existing systems, owners and approvals, which the worker must fit rather than replace; **outcome contract**, the baseline, target, guardrails, decision window and expand, revise or stop rules, committed before the pilot; **shadow mode**, the worker runs on the real work but acts on nothing, so its results can be compared with what people did; **adoption**, people choosing to use the worker and accepting its work, measured apart from access, and for an ambient worker, whether they still read what it sends after a month; **simulation evidence**, results from role-played discovery or synthetic data: useful when labelled, false when shown as a customer's.

**By the end of this class, you can:**

- run discovery with the person who does the work and the person who owns the result, keep their contradictions, and map the workflow and the client's systems
- write an outcome contract before any evidence, run a pilot in shadow mode, and report access, use, acceptance, interruptions, correction burden, outcome and cost as separate numbers from the records
- turn every field failure into an eval case, and recommend expand, revise or stop to the budget owner in ten minutes (founders also make a real priced ask)

**Your design calls:** step 21, what you measure. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer, your second runtime's docs and its provider's spending limit, your payment provider's test mode (or the stand-in) and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-21-discovery-to-adopted-outcome/`: your design call on what you measure in `NOTES.md`; `field/DISCOVERY.md`, `WORKFLOW.md`, `ENTERPRISE-MAP.md`, `OUTCOME-CONTRACT.yaml` (committed before the first pilot run) and `ADOPTION.md`; `scripts/outcome-report.ts` and the `RESULTS.md` it generates; `FIELD-LEARNING.md` with the `field` eval cases; `EXECUTIVE-READOUT.md` and the recorded readout; founders' `COMMERCIAL.md`; deployed as `bricks-step-21-<part>` with the pilot data in its own synthetic company; `PROMPTS.md`, tagged `step-21-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | **Discovery.** Hold the two conversations | Step 21, work item 1 |
| 0:55 | **Workflow.** Write `WORKFLOW.md` | Step 21, work item 2 |
| 1:25 | **Brownfield.** Write `ENTERPRISE-MAP.md` | Step 21, work item 3 |
| 1:55 | **Design call and outcome contract.** Make your design call | Step 21, work item 4 |
| 2:20 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 21: From Discovery to Adopted Outcome

Today: work items 1 to 4 of the brief's **The work, in order**; work items 5 to 10 at home. The [step itself](../../step-21-discovery-to-adopted-outcome/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Indus Wholesale, a distributor in Lahore and Karachi and far bigger than Sunrise Bakery, wrote one line to Ledger Desk: its finance operations are too slow and exceptions eat the team's week. Ledger Desk asks you, as its FDE, to find out what the work really is, agree what success means before the pilot, run its ambient worker on it for the agreed window, and tell the finance director, with evidence, whether to expand, revise or stop.

> 🏁 **Meet or beat Duet and Dots:** The vendors sell a general assistant. You start from a real client's vague problem and finish with an adopted outcome. That fit to one business's work is where a serverless ambient worker beats a personal assistant.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 20 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-21-<part>`, a Neon branch `bricks-step-21` from `bricks-step-20`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 20.

#### The goal

An engagement you could repeat with a real client: the work understood from the people who do it, success defined before the evidence, a pilot measured on use and outcome rather than access, every field failure turned into a gate, and a recommendation the budget owner can act on.

#### The architecture

- `field/` holds the engagement files. They are written by you, except `RESULTS.md`, which `scripts/outcome-report.ts` writes from the records.
- `OUTCOME-CONTRACT.yaml` has a schema (Zod 4, in `src/field/`), and the report script refuses to run against a contract that fails it or was changed after the pilot started (it compares the contract's commit with the first pilot run's time).
- The pilot runs Ledger Desk's ambient worker for a synthetic company, `indus-pilot` (or your customer's), with its own duties in the registry, through the same bricks and gates as every other company: no shortcut, no special adapter, no new authority.
- The report reads only records: the SSoR, traces and eval reports. It never reads a chat or a person's memory of what happened.

#### The rails

- **Two people, never Claude.** Discovery is two conversations with people: one who does the work and one who owns the result. Claude may help you prepare questions and read your notes, but never plays a stakeholder.
- **Simulation is labelled.** Role-played conversations and synthetic invoices are simulation evidence, marked as such in every file and in the readout.
- **The contract comes first.** Baseline, target, guardrails, the shadow bar, the go/no-go owner, the rollback trigger and the expand/revise/stop rules are committed before the first pilot run. Changing them afterwards starts a new pilot.
- **Shadow before action.** Nothing the pilot worker does takes effect until its shadow results meet the contract and the go/no-go owner has said go.
- **Measures stay separate.** Access, use, acceptance, correction burden, interruption burden, business outcome and cost are reported apart; none stands in for another.
- **No new authority.** Steps the client keeps with people (for Indus: bank-detail changes and releasing payments) stay out of the worker's role manifest, whatever the pilot shows.
- **Stop means stop.** A guardrail crossed means the readout recommends stop, whatever else improved.

#### Your design call: what you measure

Yours: the outcome you sign up to move and how you measure it. Decide the primary business measure (for example, exception handling time, month-end close days, or duplicate payments caught), the baseline method, the target, the guardrails, the decision window, and the result that means expand, revise or stop. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-21: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which measure the clerks could improve without the business improving, which number you can't get without IT's help, how many alerts a day Sana's clerks will read before they stop, and what result would make you recommend stop.

#### The work, in order

1. **Discovery.** Hold the two conversations (role players use the [case pack](../../docs/field-case-pack.md) cards; Academy founders use their own customer). Write `DISCOVERY.md`: who you spoke with (role, not private details), the work in their words, volumes and times with where each number came from, what each person fears and wants, and every contradiction between them, kept and not averaged.
2. **Workflow.** Write `WORKFLOW.md`: every step from invoice arrival to payment, with its owner, its system of record, and whether the worker may draft, act with approval, or not touch it, and for each step the worker takes, what wakes it (a schedule, an email, an ERP export, a goods receipt arriving). At least one step stays with people, with the reason. Before any step goes to the worker, check that it is agent-shaped: name the simpler option you ruled out for it, and mark each candidate step build, delay, redirect (to plain code or a tool the client has) or backlog.
3. **Brownfield.** Write `ENTERPRISE-MAP.md`: every system the worker would read or write, who approves that access, what happens when it is down, and what you need from IT before go-live.
4. **Design call and outcome contract.** Make your design call, then write and commit `OUTCOME-CONTRACT.yaml` with the measured baseline before any pilot run. Besides the target and guardrails, it names the shadow bar the worker must meet before it acts, the one person who makes the go/no-go decision, and the rollback trigger.
5. **Adoption plan.** Write `ADOPTION.md`: who uses the worker first, how they are introduced, what they stop doing, how corrections reach you, and what signal means revise rather than stop.
6. **Pilot.** Start in shadow mode: the worker's duties wake and run on the pilot's cases with nothing written past the door and every notification sent to a shadow inbox, not to people, and its results and the clerks' own results are scored on the same rubric. New errors found in shadow go into `evals/cases/field/`. Only once shadow meets the contract's bar, and the go/no-go owner says go, does the worker act, with every action reviewed at first. Then run the worker on the pilot company for the decision window (a compressed window on synthetic data is fine, and says so). Build `scripts/outcome-report.ts` and generate `RESULTS.md`: access, use, acceptance, correction burden, interruption burden (alerts per person per day, how many were worth it, how many were read), business outcome and cost (idle cost included), each with its number, its source and its comparison with the contract.
7. **Field loop.** For every failure the pilot showed, follow your step 14 `FIELD-LOOP.md`: failure, then an eval case in `evals/cases/field/`, then the fix, then the gate it now passes, then the evidence. Record each in `FIELD-LEARNING.md`.
8. **Readout.** Write `EXECUTIVE-READOUT.md` for the budget owner: the problem as discovery found it, what was measured, the result against the contract, the risks, and one recommendation (expand, revise or stop) with its conditions. Two pages at most. Record yourself giving it in ten minutes or less, and add the link to `NOTES.md`.
9. **Founders only.** Write `COMMERCIAL.md`: whether this pilot is services work for one customer or the start of a product (with the evidence for your answer), your priced pilot offer from step 20's `PRICE.md`, the ask you made to a real buyer, their answer and its reason, and what you change because of it. A "no" with its reason passes; not asking does not.
10. Deploy as `bricks-step-21-<part>`.

#### Evidence to commit

Everything in `field/`, `src/field/` (the contract schema), `scripts/outcome-report.ts`, the new cases in `evals/cases/field/`, the readout link and the live URLs in `NOTES.md`, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Sana, the accounts payable lead at Indus Wholesale, from the case pack's card 1; ask until you know where the team's time really goes. Then swap: the other buddy plays Faraz, the finance director, from card 2. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🧠 AI-free challenge (20 minutes)

Read the results: with every AI app closed, read a pilot's results table against its outcome contract and decide expand, revise or stop, naming the line that decides it and the one number that is access passing for adoption. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Read your buddy's `OUTCOME-CONTRACT.yaml` and check its commit is older than their first pilot run; then read their readout and say, in one sentence, what it recommends and which number decides it. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 21: today's work (work items 1 to 4) is done, or you know exactly what is left
- [ ] Your design call for step 21 (what you measure) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 17

Plan about 8 to 12 hours, plus step 22 at home (14 to 20 hours, with the two timed mocks). Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 21: work items 5 to 10, then tag `step-21-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 17.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 21.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 21 before I commit.
```

**5. Submit milestone 3,** last, once everything above is committed, tagged and pushed: update the form with your fork's URL, `21` as the last step you completed, and defence 3's video link ([SUBMITTING, section 8](../../SUBMITTING.md#8-submit-your-work)).

**6. Then, after the last class: [step 22, Prepare for PCSF-P](../../step-22-prepare-for-pcsf-p/README.md),** on your own at home (14 to 20 hours, often over two or three weeks): map the 38 objectives to your own work, revise the weak ones (explanations written without AI first), build your scorer, then sit **Mock A** and, at least two days later and once every Mock A miss is revised, **Mock B**, each 70 questions in 120 minutes, against the [readiness gate](../../step-22-prepare-for-pcsf-p/README.md#the-readiness-gate). Sit each one timed, in one sitting: in a new session with the practice-questions skill, which shows one question at a time, records your answer in `work/sittings.md` and gives no verdict and no help until you finish, then marks the sitting and goes through what you missed; or on paper, with every AI app closed. Never paste a mock question into a chat yourself.

```text
Mock A
```

**What you need:** Claude Pro and a little API credit: the pilot runs the worker on a synthetic company for a short window. **Lower cost:** compress the decision window on synthetic data (and say so), and run the `field` suite from recorded answers in CI.

---

← [Class 16](class-16.md) · [All classes](README.md)
