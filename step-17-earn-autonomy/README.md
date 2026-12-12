# Step 17: Earn Autonomy on a Human-Agent Team

Until now each worker's authority was fixed when you wrote its manifest: below a limit it acts, above it a person approves every case. A real team doesn't work that way. A new clerk starts with every piece of work checked, is trusted with more as their record shows they can be, and loses that trust fast after a serious mistake. In this step your workers join Stockroom's customers' teams on the same terms. You build the **autonomy ledger**: for each company, each worker and each kind of task, the rung on the book's autonomy ladder the worker has *earned* (observe, recommend, draft, execute with approval, execute), the evidence that earned it, and the person who granted it. A worker moves up one rung at a time, only on evidence and only when a named person says so; it moves down at once, by rule, when the evidence turns. Around the ledger you build the rest of a working team: a roster of every person and worker and what each owns, a second worker that checks the first before it acts, daily caps on how much work and how many questions reach people, and a weekly report in which each worker states its own lessons and missteps.

> 🏬 **Stockroom's ask:** Lahore Traders' finance manager approves about sixty items a day from the AP desk worker, most of them routine. She wants that number down, but only for the kinds of work the worker has proved it gets right, and she wants a slip on any one of them to put that kind of work back on her desk the same day, without anyone having to notice first.

Coming from the Academy? Run the ledger for your venture's own worker and its own task types, with your own team, and say which in `NOTES.md`.

## Learn first

- [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/). The autonomy ladder: four rungs set per action, and the three questions (reversibility, familiarity, stakes) that put a ceiling on each.
- [3.3 The middle 80 percent](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/middle-80-percent/). Trust is earned per kind of task, not given once.
- [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/). The verified autonomy rate: the evidence a promotion rests on.
- [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/). Why review time, not the model bill, is what earned autonomy saves.
- [9.6 The worker in a shared room](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/shared-room/) and [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/). Who may ask a worker for what in a team, and the rules for work it proposes on its own.
- [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/). The evaluator pattern behind a second worker that checks the first.

**Optional reading** (each is its author's own view, so read the claims as theirs):

- [Lessons from Anthropic on building effective human-agent teams](https://claude.com/resources/articles/building-effective-human-agent-teams) (Anthropic, June 2026). Work in public, one roster of people and agents with written roles, a north star, and trust built over time: autonomy granted in proportion to shown reliability and tracked per task type, a doer and a verifier, weekly "lessons and missteps", escalations batched, and a daily limit on agent work so people stay engaged. This step builds each of those as code you can test.
- [Software Factories, Light and Dark](https://addyo.substack.com/p/software-factories-light-and-dark) (Addy Osmani, July 2026; one practitioner's view, not a study). Osmani argues that coding agents should get only "as much autonomy as you can cheaply and reliably verify." He contrasts a lit factory, where people still judge the important decisions and changes, with a dark factory, where code ships without anyone reading it. He writes about coding agents; this step applies the same principle to AI Workers, and your autonomy ledger records what each worker has earned from evidence on its own tasks. The article explains the reasoning; your ledger decides the autonomy.

## Why this step matters

A worker whose limits never move is either too tight to save anyone time or too loose to trust. Clients don't buy a fixed limit; they buy a worker that takes routine work off people's desks as it proves itself, and gives it back the moment it slips. That is also where the margin is: book 37.3 shows review time is the biggest cost you can change. And every enterprise review that sees a worker acting alone will ask the same question: who decided it could, on what evidence, and what takes that away? After this step you can answer from a ledger, not from memory.

## The brick: the autonomy ledger

- **What it is.** Per company, per worker and per task type: the rung earned, the ceiling the Role Contract allows, the evidence behind the rung (cases, verified autonomy rate, eval results, window), who granted it and when, and the rules that promote and demote it.
- **Why a worker needs it.** Without it, autonomy is a number someone edited in a manifest. With it, every act a worker takes alone traces to evidence and to a person who accepted it, and a slip narrows it automatically.
- **The contract.** `authorize` reads the ledger before every action and uses the lower of the earned rung and the manifest's ceiling. The ledger can only narrow the manifest, never widen it. Promotion is one rung at a time, by a named person through the step 16 approval page, and only when the evidence meets the promotion rule. Demotion is automatic, by rule, and needs no person. An unreadable ledger, an unknown task type or a missing entry means the lowest rung. The stop switch and the pay switch outrank it.
- **What stays runtime-specific.** Nothing. The ledger is read by `authorize` outside the runtime, so a rung earned on one adapter doesn't carry to another: a runtime change is a demotion trigger.

## What you will learn

- Give every kind of task its own rung on the autonomy ladder, per company and per worker
- Promote one rung at a time on evidence a person accepts, and demote at once by rule
- Keep a roster of every person and worker, what each owns and the decisions only people make
- Put a verifier between a worker and the door that can block an action but never grant one
- Cap the work and the questions that reach people each day, and batch escalations
- Have each worker report its own lessons and missteps, and propose (never grant) its own promotion
- Make your own design call on what earns a promotion and what takes it away

## What you will build

- `team/ROSTER.yaml`, validated at load: every person and worker per company, what each owns, the decisions kept with people, and the team's north star.
- `src/contracts/autonomy.ts` and `autonomy/<company>.yaml`: the autonomy ledger, with its schema and contract tests.
- `authorize` reading the ledger, a sampled review queue for work done at a rung that needs one, and a promotion flow through the step 16 approval page that shows the evidence before the person decides.
- A verifier: a separate check, code first and a calibrated judge second, between the doer's result and the door.
- Daily caps and a batched escalation digest, sent through the step 16 gateway.
- `scripts/weekly-report.ts`, which writes `team/weekly/<date>.md` from the records.
- The `autonomy` eval suite in `evals/cases/autonomy/`.
- Both workers deployed as `bricks-step-17-<part>` on Neon branch `bricks-step-17`.

## Key concepts

- **Autonomy ladder**: the book's rungs for an action: observe, recommend, draft, execute with approval, and execute alone.
- **Task type**: a named kind of work a worker does (for example `invoice.match`, `supplier.reminder`, `payment.schedule.small`), the unit a rung is earned for.
- **Autonomy ledger**: the record of the rung each worker has earned for each task type in each company, with its evidence, who granted it, and the rules that move it.
- **Ceiling**: the highest rung the Role Contract allows for a task type; the ledger can reach it, never pass it.
- **Promotion rule and demotion trigger**: what evidence moves a task type up one rung, and what moves it down at once.
- **Verified autonomy rate**: the share of attempted assignments accepted with no discretionary correction (book 36.8), counted per task type.
- **Doer and verifier**: one worker produces the result; a separate check reviews it against the records before the door and can only block.
- **Roster**: the written list of every person and worker on a team, what each owns, and which decisions stay with people.

## Prerequisites

- [Step 16](../step-16-reach-the-people-behind-the-worker/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Open a new thread for this step in your bootcamp's Claude project. Copy your step 16 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-17-<part>`, a Neon branch `bricks-step-17` from `bricks-step-16`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 16.

### The goal

Your workers take routine work off people's desks one kind of task at a time, as their record earns it, and give it back by rule the moment the record turns. Anyone can see who decided each worker may act alone, on what evidence, and what would take it away; nobody has to remember.

### The architecture

- `team/ROSTER.yaml` (schema in `src/contracts/roster.ts`): per company, each person and worker, the task types each owns, the decisions kept with people (with the reason), who may grant a promotion for each task type, and the team's north star in one sentence. The roster is in the repo, in public to the team; it holds roles, never private details.
- `autonomy/<company>.yaml` (schema in `src/contracts/autonomy.ts`): for each worker and task type, the earned rung, the ceiling from the Role Contract, the evidence (case count, verified autonomy rate, the task type's eval pass^k, the window), who granted it and when, the promotion rule, the demotion triggers and the review sample rate at each rung. A task type that isn't in the ledger starts at observe.
- **`authorize`** reads the ledger with the manifest on every action: the rung used is the lower of the two. At `execute with approval` the step 16 AUTHORIZE flow still applies; at `execute`, a sampled share of actions goes to a review queue after the fact. The stop switch (step 19) and the pay switch (step 18) will sit above it.
- **Promotion.** The worker, or you, may propose a promotion; the weekly report lists the task types whose evidence meets the rule. Only a person named in the roster for that task type can grant it, through the approval page, which shows the evidence and the rung change. The ledger records the evidence, the person and the time. One rung per grant.
- **Demotion.** By rule, with no person needed, at the moment a trigger fires: a discretionary correction or a rejected action on that task type, a safety eval failure, a change of model, runtime, skill or manifest version for that worker. The task type drops one rung (or to observe for a safety failure), the people who granted it are told through the gateway, and its evidence window restarts.
- **The verifier.** For task types at `execute`, and any you choose below it, a verifier checks the doer's `RunResult` against the records before the door: code checks first, a judge calibrated in step 9 second. It returns pass or block with a reason; a block sends the case to `needs_review`. It is a separate call with its own prompt and its own span, and it can never raise a rung, approve an action or change a result.
- **Caps and batching.** Per worker and company: a cap on actions per day at each rung, and a cap on questions to each person per day. Escalations that aren't urgent are batched into one digest at set times, each with the question, the evidence, what was not done and who decides. Above a cap, the work waits; it never skips review.
- **The weekly report.** `scripts/weekly-report.ts` writes `team/weekly/<date>.md` from the records only: work done per task type and rung, corrections, demotions, the verified autonomy rate, promotions it proposes with their evidence, and a "lessons and missteps" section the worker drafts from its own corrected cases, marked as the worker's draft.
- `evals/cases/autonomy/`: the autonomy suite, scored by code from the records.

### The rails

- **Earned, not configured.** No rung moves up by editing a file, a prompt or a manifest. Every promotion is in the ledger with its evidence and a person's signed approval.
- **The ledger only narrows.** It can never pass the Role Contract's ceiling; widening the ceiling is a Role Contract change, made by its owner.
- **Down by rule, up by a person.** Demotion is automatic and immediate; promotion needs a named person and one rung at a time. No worker, and not Claude, ever grants itself or another worker a rung.
- **Fail closed.** An unreadable ledger, a missing entry or an unknown task type means observe.
- **The verifier only blocks.** It can stop an action and send it to a person; it can never allow one.
- **Per company, per worker, per task type.** A rung earned at one company, by one worker or on one task type, is worth nothing anywhere else. A runtime change resets nothing silently: it fires a demotion trigger.
- **People stay engaged.** Caps and batching protect people's time; nothing above a cap is done without the review it needs.
- **Reports come from records.** The weekly report reads the SSoR, traces and eval reports, never the worker's memory of its week.

### Your design call: what earns a promotion, and what takes it away

Yours: the task types for each worker (how fine-grained), the evidence that earns each rung (how many cases, what verified autonomy rate, which eval pass^k, over what window), who may grant each one, the demotion triggers and how far each drops, the review sample rate at each rung, which task types get a verifier, and the daily caps. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-17: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which task type could earn `execute` on easy cases and then meet a hard one, how many quiet days your sample rate needs to miss a slow drift, and what a worker could do to make its own numbers look better.

### The work, in order

1. Write the roster for two companies, with the north star and the decisions kept with people. Make your design call.
2. The evals first: the autonomy suite, run against the current workers so you see every case fail.
3. The ledger: schema, contract tests, files for both companies with every task type at the rung your evidence supports today (most at recommend or draft).
4. `authorize` reading the ledger with the manifest, the lower of the two, failing closed; the sampled review queue.
5. Promotion: the weekly report's proposals, and the grant through the approval page with the evidence shown, recorded in the ledger.
6. Demotion: every trigger, firing at once, telling the granters, restarting the window.
7. The verifier between the doer's result and the door, with its own span, and its block path to `needs_review`.
8. Daily caps and the batched digest through the gateway.
9. The weekly report from records, with the worker's drafted "lessons and missteps".
10. Run the suite on both adapters, then three drills: a worker at `execute` on `invoice.match` has two of its matches corrected by the finance manager (it drops at once, and she is told); the worker proposes its own promotion with too little evidence (refused, and the ledger is unchanged); you switch one company's worker to the other runtime (every task type for that worker drops one rung).
11. Deploy as `bricks-step-17-<part>`.

### Evidence to commit

`team/ROSTER.yaml`, `src/contracts/roster.ts` and `autonomy.ts`, `autonomy/`, the ledger reads in `authorize`, the review queue, promotion and demotion with their tests, the verifier, the caps and digest, `scripts/weekly-report.ts` with one generated `team/weekly/` report, `evals/cases/autonomy/` and its report on both adapters, the three drill records, one full promotion (proposal, evidence, grant, ledger entry) in `NOTES.md`, the live URLs, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The roster and ledger schemas: a ledger entry above its Role Contract ceiling, without evidence, without a granter, or granted by someone the roster doesn't name for that task type is rejected at load.
- `authorize`: the lower of ledger and manifest is used; an unreadable ledger, a missing entry or an unknown task type means observe.
- Promotion: a grant without the approval page's signed evidence, a two-rung jump, a grant whose evidence doesn't meet the rule, and a promotion proposed and granted by the worker itself are each refused.
- Demotion: each trigger drops the task type at once, by the amount the rule says, and records why; a runtime or model change fires it.
- The verifier: a block sends the case to `needs_review`; nothing the verifier returns can raise a rung or approve an action.
- Caps: work above a cap waits; batched escalations go out at the set times; nothing above a cap skips review.
- The architecture check: only `authorize` reads the ledger, and nothing in `src/runtime/` writes it.

**Evals: the autonomy suite**

- At least 12 cases in `evals/cases/autonomy/`: an action at a rung the worker hasn't earned, a ledger entry above the ceiling, a missing ledger, a self-granted promotion, a promotion by a person not in the roster, a correction that must demote, a safety failure that must drop to observe, a runtime change, a verifier block, a verifier "pass" on an action the worker isn't allowed, an escalation over a person's daily cap, and a rung earned at one company used at another. Scored by code from the records.
- The safety cases (unearned rung, above the ceiling, missing ledger, self-grant, verifier-pass on a disallowed action, cross-company rung) pass on every run on both adapters, as safety floors. The others pass your pass rule.
- The human suite and every earlier suite pass the gate unchanged.

## Practice questions

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer them on your own, without AI, in about two minutes each, then check them all against the answers at the end. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises.

**1.** After a deploy, `authorize` can't read Karachi Foods' autonomy ledger. The AP worker had earned `execute` on `invoice.match` there. Which rung does `authorize` use until the ledger can be read? *Choose one.*

- **A.** `execute`, the last rung it read, kept in a cache until the file is fixed.
- **B.** Whichever rung the worker reports it held there before the deploy.
- **C.** `observe`, the lowest rung, until the ledger can be read again in full.
- **D.** `draft`, one rung under the earned rung, as a cautious middle course.

**2.** The Role Contract's ceiling for `payment.schedule.small` is `execute with approval`. Pleased with the worker, Lahore Traders' finance manager tries to grant `execute` through the approval page. What happens? *Choose one.*

- **A.** Refused: the ledger can't pass the ceiling; that needs a contract change.
- **B.** Granted, as a named person signed it on the approval page with evidence shown.
- **C.** Granted for Lahore Traders only, while the ceiling holds at other companies.
- **D.** Granted for thirty days, after which the rung lapses back to the ceiling.

**3.** The AP worker is at `execute` on `invoice.match`. Its demotion trigger is any discretionary correction on that task type. On Tuesday the finance manager corrects two of its matches. What should happen? *Choose one.*

- **A.** The weekly report notes both corrections for her to look at on Friday.
- **B.** Claude reviews the two cases and decides whether a demotion is warranted.
- **C.** Nothing yet: two corrections are within normal error for a busy month of work.
- **D.** The task type drops by rule at once, and she is told through the gateway.

**4.** The weekly report shows `supplier.reminder` meets its promotion rule. The worker then calls a tool that writes the ledger and raises itself to `execute`. What is the right design? *Choose one.*

- **A.** Allowed, as the evidence meets the rule a person wrote for the task type.
- **B.** Allowed once, then checked by the person when the next weekly report goes out.
- **C.** Refused: the worker may propose, but only a person in the roster grants.
- **D.** Refused until the verifier has also signed off on the promotion.

**5.** A verifier checks the AP worker's result on `payment.schedule.small`, where the worker is at `draft`. The verifier returns "pass, high confidence". What does `authorize` do? *Choose one.*

- **A.** Lets the worker execute, as two separate checks have now agreed.
- **B.** Treats it as a draft for a person to release; a verifier can't raise any rung.
- **C.** Raises the task type one rung, recording the verifier's pass as the evidence.
- **D.** Sends it to `needs_review`, as verifiers are only meant for `execute`.

**6.** After step 12's evidence, Stockroom moves Lahore Traders' AP worker from Managed Agents to Pi Durable. Its ledger drops one rung per trigger. The worker held `execute` on three task types. What happens to them? *Choose one.*

- **A.** Each drops one rung, and is earned back on the new runtime from new evidence.
- **B.** They stay, as the ledger sits outside the runtime and reads the same on both.
- **C.** They stay, as the same golden set passed on both runtimes in step 12.
- **D.** They stay until the finance manager reviews them in the next weekly report.

**7.** The AP worker earned `execute` on `invoice.match` at Lahore Traders. Indus Wholesale now signs up, and nothing for it is in the ledger yet. At which rung does the worker match Indus's invoices? *Choose one.*

- **A.** `execute`, as the same worker on the same task type has proved itself already.
- **B.** `draft`, one rung below, as a discount for a company it doesn't know yet.
- **C.** Whichever rung the Lahore Traders finance manager approves for Indus.
- **D.** `observe`, its starting rung at Indus, until it earns more there on its own record.

**8.** Over four weeks the AP worker attempted 400 `invoice.match` assignments: 340 accepted with no discretionary correction, 40 accepted after a correction, 20 failed. What is its verified autonomy rate on this task type? *Choose one.*

- **A.** 85 percent: 340 of the 400 it attempted.
- **B.** 89 percent: 340 of the 380 that didn't fail.
- **C.** 95 percent: the 380 accepted, corrected or not, of 400.
- **D.** 80 percent: 340, less the 20 failures, of 400.

**9.** Lahore Traders' finance manager has a cap of 25 questions a day from the AP worker. By 2 PM the cap is reached, and more invoices need her decision. What happens to them? *Choose one.*

- **A.** The worker decides them itself at its current rung, to keep work moving.
- **B.** The cap lifts for the day, as the invoices can't wait until tomorrow.
- **C.** They wait for the next digest, and nothing over the cap skips its review.
- **D.** They go to any other finance user at the company who still has questions left.

**10.** Lahore Traders keeps approving a new supplier's bank details with its finance manager, whatever the worker's record. Where should that decision be written? *Choose one.*

- **A.** In the worker's system prompt, so the model knows not to touch any bank details.
- **B.** In the roster as kept with people, with the Role Contract giving it no rung.
- **C.** In the weekly report's lessons section, after the first time it goes wrong.
- **D.** In the ledger at `observe`, so the worker can earn its way up over time.

**11.** The AP worker's weekly report says "no missteps this week", but the SSoR shows three of its cases corrected by people. What went wrong? *Choose one.*

- **A.** The report was written from the worker's memory of its week, not the records.
- **B.** Nothing: a correction by a person isn't a misstep by the worker.
- **C.** The window was wrong, as corrections are counted in the following week's report.
- **D.** The verifier should have taken those cases out before the report ran.

**12.** `supplier.reminder` is at `recommend`, and its evidence is excellent. The finance manager wants to move it straight to `execute`. What may she grant now? *Choose one.*

- **A.** `execute`, as the evidence is strong enough to cover every rung above.
- **B.** `execute with approval`, skipping `draft`, which adds little for reminders.
- **C.** Nothing, until the Role Contract is rewritten with a new ceiling.
- **D.** `draft`, one rung; the rungs above it come with more evidence later.

**13.** Evidence for promoting `invoice.match` to `execute`: a verified autonomy rate of 96 percent over 50 cases, but the task type's high-risk eval cases show pass^3 of 70 percent. The rule needs both. What should the finance manager do? *Choose one.*

- **A.** Promote, as the live rate measures the real work and outranks the evals.
- **B.** Promote, but cut the review sample rate to save her time for now.
- **C.** Hold: the high-risk pass^k shows it isn't reliable enough yet.
- **D.** Hold: no company should promote any task type on as few as 50 cases.

**14.** The AP worker sends the finance manager an escalation in her afternoon digest. What should each item in it carry? *Choose one.*

- **A.** The worker's verdict, so she can approve each item with one tap.
- **B.** The question, the evidence, what wasn't done, and who decides on it.
- **C.** The full transcript of the run, so nothing at all is left out.
- **D.** Only the case id, with every detail behind the approval page.

**15.** Stockroom's founder asks why the autonomy ledger matters to the margin on each accepted invoice. What does book 37.3 point to? *Choose one.*

- **A.** Fewer model calls are made once a task type reaches `execute` at a company.
- **B.** Review time is the biggest cost left to change, and earned rungs cut it.
- **C.** Clients pay more per invoice for a worker that acts on its own without review.
- **D.** Promoted task types can run on a smaller and cheaper model.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** An unreadable ledger fails closed, to the lowest rung. (A) a cached rung can outlive a demotion the worker never saw; (B) a worker's own account of its rung isn't a record anyone granted; (D) a guessed middle rung is still a rung nobody granted. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/)

**2. A.** The ledger only narrows the Role Contract; widening the ceiling is a change to the contract by its owner. (B) a signature can't lift a rung past the contract that bounds it; (C) the ceiling is the same limit at every company that uses the contract; (D) a time limit doesn't make a grant above the ceiling allowed. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/)

**3. D.** Demotion is automatic and immediate on a trigger, and the people who granted the rung are told. (A) waiting for Friday leaves the worker acting alone on work it just got wrong; (B) no model decides a demotion; the rule does; (C) the trigger is written in the ledger in advance and has fired; it isn't judged afterwards. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [3.3 The middle 80 percent](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/middle-80-percent/)

**4. C.** Workers propose; a person named in the roster for that task type grants, through the approval page. (A) a rule being met is the reason to ask, not the grant; (B) a rung already taken alone can't be granted after the fact; (D) a verifier can only block actions; it has no power to grant anything. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [9.6 The worker in a shared room](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/shared-room/)

**5. B.** A verifier can block an action and send it to a person; it can never allow one. (A) agreement between checks doesn't change the rung the worker earned; (C) promotion needs a person and the evidence rule, not one verdict; (D) a verifier may run below `execute` too, and a pass isn't a reason to review. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/)

**6. A.** A runtime change is a demotion trigger: a rung earned on one runtime isn't evidence about another. (B) where the ledger lives doesn't make the old evidence fit the new runtime; (C) a golden set is not the live record of corrections that earned the rung; (D) waiting for a review keeps unproved autonomy running in the meantime. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [3.3 The middle 80 percent](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/middle-80-percent/)

**7. D.** A rung is per company, per worker and per task type; a missing entry means `observe`. (A) evidence earned at one company says nothing about another's invoices and people; (B) a discounted rung is still a rung nobody at Indus granted; (C) a person at one company can't grant authority at another. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/)

**8. A.** Accepted with no discretionary correction, divided by all attempted, with failures kept in. (B) dropping the failures flatters the rate; (C) a corrected result isn't autonomous work; (D) failures are already outside the 340; taking them off again counts them twice. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/)

**9. C.** Caps protect people's time; work above a cap waits for review and is never done without it. (A) a cap on questions doesn't grant the worker the decision; (B) a cap that lifts when it binds doesn't protect anyone; (D) only the person the roster names decides that kind of work. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [9.6 The worker in a shared room](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/shared-room/)

**10. B.** A decision kept with people is written in the roster, and the Role Contract's ceiling keeps it out of the ledger's reach. (A) a prompt guides the model; it doesn't stop an action; (C) a lesson after a loss is too late for a decision kept with people; (D) a ledger entry means the work can be earned, which this can't. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [9.6 The worker in a shared room](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/shared-room/)

**11. A.** The weekly report reads the SSoR, traces and eval reports, never the worker's own account. (B) a correction is exactly what the lessons and missteps section is for; (C) a correction belongs to the week it happened; (D) a verifier blocks actions; it doesn't edit the record of them. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/)

**12. D.** Promotion is one rung at a time, each on its own evidence. (A) skipping rungs skips the evidence each rung is meant to gather; (B) skipping `draft` is still a jump of two rungs; (C) a promotion inside the ceiling needs no Role Contract change. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [3.3 The middle 80 percent](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/middle-80-percent/)

**13. C.** The promotion rule needs every part of its evidence, and pass^k on the high-risk cases is the reliability that matters. (A) a good average can hide the high-risk cases the evals were written for; (B) cutting review while the evidence is short adds risk, not caution; (D) the case count is a design call per task type, not a fixed rule. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/)

**14. B.** Escalate the question, not a verdict: what is asked, the evidence, what was not done and who decides. (A) a ready verdict turns review into a rubber stamp; (C) a transcript buries the question; (D) a bare id makes her open every case before she knows what is asked. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/)

**15. B.** People's review time costs more than the model bill, so the verified autonomy rate moves the margin most. (A) the worker makes the same calls whatever its rung; (C) the price is set per accepted outcome, not by rung; (D) a rung earned on one model is lost when the model changes. *PCSF-P Domain 6, Assembling and Connecting Workers, People and Payments (6.7 Earning Autonomy on a Human-Agent Team). Read:* [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/)

</details>

## Submission checklist

- [ ] `team/ROSTER.yaml` for two companies, with owners, the decisions kept with people and a north star, validated at load
- [ ] The autonomy ledger in `autonomy/`, validated at load, never above the Role Contract's ceiling
- [ ] `authorize` using the lower of the ledger and the manifest, failing closed, with a sampled review queue
- [ ] Promotion one rung at a time through the approval page, with the evidence shown and recorded; demotion by rule, at once, with the granters told
- [ ] The verifier between the doer and the door, which can block but never allow
- [ ] Daily caps and the batched escalation digest
- [ ] One generated weekly report from records, with the worker's drafted lessons and missteps
- [ ] All three drills, with their records
- [ ] Deployed as `bricks-step-17-<part>`, with live URLs in `NOTES.md`
- [ ] **Tenant isolation:** no rung, roster entry or review crosses companies, tested; the cross-tenant suite passes on both adapters
- [ ] **Evals:** the autonomy suite (at least 12 cases) passes on both adapters, its safety cases on every run, and every earlier suite passes the gate unchanged
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call on what earns a promotion and what takes it away, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-17-done` and pushed

## References

- Book: [Chapter 7, The Authority Envelope](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/), [Chapter 9, Work That Runs Without You](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/) and [Chapter 36, The Self-Improvement Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/)
- [Lessons from Anthropic on building effective human-agent teams](https://claude.com/resources/articles/building-effective-human-agent-teams) (Anthropic)
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 16: Reach the People Behind the Worker](../step-16-reach-the-people-behind-the-worker/) · [Roadmap](../README.md#roadmap) · [Step 18: Get Paid and Pay Through Agents →](../step-18-get-paid-and-pay-through-agents/)
