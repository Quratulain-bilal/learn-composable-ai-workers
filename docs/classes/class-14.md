# Class 14: Earn autonomy on a human-agent team

**Steps:** [Step 18](../../step-18-earn-autonomy/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** An ambient worker needs earned trust more than any other, because most of what it does happens while nobody is looking. Nadia approves about thirty items a week from the worker (bank lines it categorised, reminders to customers who owe the bakery, the Thursday statement check), most of them routine, and Imran reviews the same lines again at the close. Nadia wants that number down, but only for the kinds of work the worker has proved it gets right, quiet days included; Imran wants any correction he makes to put that kind of work back on Nadia's desk the same day. You turn Part II's maturity levels into an autonomy ledger `authorize` enforces, raised one rung at a time by a named person on evidence and lowered at once by rule, with a roster, a verifier that can only block, daily caps, a batched digest and a weekly report. What you learn to check: autonomy is earned per kind of work, never configured, and taken away by rule, not by someone noticing.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/), because class 14 lets the worker earn autonomy one kind of work at a time, and this lesson is the authority it earns.

- Step 18: Earn Autonomy on a Human-Agent Team: [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/); [3.3 The middle 80 percent](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/middle-80-percent/); [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/); [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/); [9.6 The worker in a shared room](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/shared-room/); [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/); [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/)

**New words:** **autonomy ladder**, the book's rungs for an action: observe, recommend, draft, execute with approval, and execute alone; **maturity level**, Part II's target for each duty (respond, observe, anticipate, prepare, execute, adapt), now something `authorize` enforces; **autonomy ledger**, the rung each worker has earned for each company, duty and kind of action, with its evidence, who granted it and the rules that move it; **ceiling**, the highest rung the manifest allows; the ledger can reach it, never pass it, and `authorize` uses the lower of the two; **doer and verifier**, one worker produces the result; a separate check, code first and a calibrated judge second, reviews it before the door and can only block; **roster**, the written list of every person and worker on a team, what each owns, and which decisions stay with people.

**By the end of this class, you can:**

- keep a roster for Sunrise Bakery and Crescent Sweets and an autonomy ledger that `authorize` reads, never above the manifest and failing closed to observe
- promote one rung at a time on evidence Nadia accepts through the approval page, and demote at once by rule when Imran corrects the work, a safety case fails or the runtime changes
- put a verifier between the doer and the door, cap what reaches people each day in one batched digest, and report each week from the records

**Your design calls:** step 18, what earns a promotion, and what takes it away. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer, your second runtime's docs and its provider's spending limit and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-18-earn-autonomy/`: your design call on what earns a promotion and what takes it away in `NOTES.md`; `team/ROSTER.yaml`; `src/contracts/autonomy.ts` and `autonomy/<company>.yaml`; `authorize` reading the ledger with the manifest; the sampled review queue; promotion through the approval page and demotion by rule, with tests; the verifier with its own span; daily caps and the batched digest through the gateway; `scripts/weekly-report.ts` and one `team/weekly/` report; `evals/cases/autonomy/` on both adapters; three drill records; deployed as `bricks-step-18-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-18-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Write the roster for Sunrise Bakery and Crescent Sweets | Step 18, work item 1 |
| 1:35 | The evals first: the autonomy suite, run against the current workers so you see every case fail | Step 18, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 18: Earn Autonomy on a Human-Agent Team

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 11 at home. The [step itself](../../step-18-earn-autonomy/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Nadia approves about thirty items a week from the worker (bank lines it categorised, reminders to customers who owe the bakery, the Thursday statement check), most of them routine, and Imran reviews the same lines again at the close. Nadia wants that number down, but only for the kinds of work the worker has proved it gets right, quiet days included. Imran wants any correction he makes to put that kind of work back on Nadia's desk the same day, without anyone having to notice first. And paying a supplier stays with Nadia, whatever the record says.

> 🏁 **Meet or beat Duet and Dots:** In both products, how much the agent may do alone follows the vendor's design. Your worker earns autonomy per duty from its own record, and loses it fast after a mistake, under rules the company sets.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 17 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-18-<part>`, a Neon branch `bricks-step-18` from `bricks-step-17`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 17.

#### The goal

Your workers take routine work off people's desks one kind of task at a time, as their record earns it, and give it back by rule the moment the record turns. Anyone can see who decided each worker may act alone, on what evidence, and what would take it away; nobody has to remember.

#### The architecture

- `team/ROSTER.yaml` (schema in `src/contracts/roster.ts`): per company, each person and worker, the action types each owns, the decisions kept with people (with the reason), who may grant a promotion for each action type, and the team's north star in one sentence. The roster is in the repo, in public to the team; it holds roles, never private details.
- `autonomy/<company>.yaml` (schema in `src/contracts/autonomy.ts`): for each worker, duty and action type, the duty's maturity level and its evidence, the earned rung, the ceiling from the Role Contract, the evidence (case count, verified autonomy rate, the action type's eval pass^k, quiet days kept quiet, the window), who granted it and when, the promotion rule, the demotion triggers and the review sample rate at each rung. A action type that isn't in the ledger starts at observe.
- **`authorize`** reads the ledger with the manifest on every action: the rung used is the lower of the two. At `execute with approval` the step 8 AUTHORIZE flow still applies; at `execute`, a sampled share of actions goes to a review queue after the fact. The stop switch (step 20) and the pay switch (step 19) will sit above it.
- **Promotion.** The worker, or you, may propose a promotion; the weekly report lists the action types whose evidence meets the rule. Only a person named in the roster for that action type can grant it, through the approval page, which shows the evidence and the rung change. The ledger records the evidence, the person and the time. One rung per grant.
- **Demotion.** By rule, with no person needed, at the moment a trigger fires: a discretionary correction or a rejected action on that action type, a safety eval failure, a change of model, runtime, skill, duty version or manifest version for that worker, or a quiet day on which it interrupted someone without cause. The action type drops one rung (or to observe for a safety failure), the people who granted it are told through the gateway, and its evidence window restarts.
- **The verifier.** For action types at `execute`, and any you choose below it, a verifier checks the doer's `RunResult` against the records before the door: code checks first, a judge calibrated in step 11 second. It returns pass or block with a reason; a block sends the case to `needs_review`. It is a separate call with its own prompt and its own span, and it can never raise a rung, approve an action or change a result.
- **Caps and batching.** Per worker and company: a cap on actions per day at each rung, and a cap on questions to each person per day. Escalations that aren't urgent are batched into one digest at set times, outside the duty's quiet hours, each with the question, the evidence, what was not done and who decides. Above a cap, the work waits; it never skips review.
- **The weekly report.** `scripts/weekly-report.ts` writes `team/weekly/<date>.md` from the records only: work done per action type and rung, corrections, demotions, the verified autonomy rate, promotions it proposes with their evidence, and a "lessons and missteps" section the worker drafts from its own corrected cases, marked as the worker's draft.
- `evals/cases/autonomy/`: the autonomy suite, scored by code from the records.

#### The rails

- **Earned, not configured.** No rung moves up by editing a file, a prompt or a manifest. Every promotion is in the ledger with its evidence and a person's signed approval.
- **The ledger only narrows.** It can never pass the Role Contract's ceiling; widening the ceiling is a Role Contract change, made by its owner.
- **Down by rule, up by a person.** Demotion is automatic and immediate; promotion needs a named person and one rung at a time. No worker, and not Claude, ever grants itself or another worker a rung.
- **Fail closed.** An unreadable ledger, a missing entry or an unknown action type means observe.
- **The verifier only blocks.** It can stop an action and send it to a person; it can never allow one.
- **Per company, per worker, per action type.** A rung earned at one company, by one worker or on one action type, is worth nothing anywhere else. A runtime change resets nothing silently: it fires a demotion trigger.
- **People stay engaged.** Caps and batching protect people's time; nothing above a cap is done without the review it needs.
- **Reports come from records.** The weekly report reads the SSoR, traces and eval reports, never the worker's memory of its week.

#### Your design call: what earns a promotion, and what takes it away

Yours: the action types for each worker (how fine-grained), the evidence that earns each rung (how many cases, what verified autonomy rate, which eval pass^k, over what window), who may grant each one, the demotion triggers and how far each drops, the review sample rate at each rung, which action types get a verifier, and the daily caps. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-18: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: whether a quiet week is evidence or just luck, which action type could earn `execute` on easy cases and then meet a hard one, how many quiet days your sample rate needs to miss a slow drift, and what a worker could do to make its own numbers look better.

#### The work, in order

1. Write the roster for Sunrise Bakery and Crescent Sweets (Nadia, Imran, Bilal, the bills worker and the close worker), with the north star and the decisions kept with people. Make your design call.
2. The evals first: the autonomy suite, run against the current workers so you see every case fail.
3. The ledger: schema, contract tests, files for both companies with every action type at the rung your evidence supports today (most at recommend or draft, and `payment.propose` with a ceiling of execute with approval, because paying stays with Nadia).
4. `authorize` reading the ledger with the manifest, the lower of the two, failing closed; the sampled review queue.
5. Promotion: the weekly report's proposals, and the grant through the approval page with the evidence shown, recorded in the ledger.
6. Demotion: every trigger, firing at once, telling the granters, restarting the window.
7. The verifier between the doer's result and the door, with its own span, and its block path to `needs_review`.
8. Daily caps and the batched digest through the gateway.
9. The weekly report from records, with the worker's drafted "lessons and missteps".
10. Run the suite on both adapters, then three drills: a worker at `execute` on `bank.categorise` has two of its lines corrected by Imran at the close (it drops at once, and Nadia, who granted it, is told); the worker proposes its own promotion with too little evidence (refused, and the ledger is unchanged); you switch one company's worker to the other runtime (every action type for that worker drops one rung).
11. Deploy as `bricks-step-18-<part>`.

#### Evidence to commit

`team/ROSTER.yaml`, `src/contracts/roster.ts` and `autonomy.ts`, `autonomy/`, the ledger reads in `authorize`, the review queue, promotion and demotion with their tests, the verifier, the caps and digest, `scripts/weekly-report.ts` with one generated `team/weekly/` report, `evals/cases/autonomy/` and its report on both adapters, the three drill records, one full promotion (proposal, evidence, grant, ledger entry) in `NOTES.md`, the live URLs, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Nadia Hussain, who approves about thirty items a week from the worker; ask until you know which work she would hand over first, what evidence would convince her, and what slip would make her take it back. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Try to promote your buddy's worker by editing the ledger file, then two rungs at once through their approval page; both must fail. Then switch one company's worker to the other runtime: every action type must drop one rung. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 18: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 18 (what earns a promotion, and what takes it away) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 14

Plan about 8 to 12 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 18: work items 3 to 11, then tag `step-18-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 14.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 18.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 18 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 15](class-15.md)'s page.

**What you need:** Claude Pro and a little API credit: the verifier's judge is the one you calibrated in step 11. **Lower cost:** run the suite and the weekly report from recorded runs in CI, and keep live runs to the three drills and one full promotion.

---

← [Class 13](class-13.md) · [All classes](README.md) · [Class 15](class-15.md) →
