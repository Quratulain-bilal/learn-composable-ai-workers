# PCSF-P Exam Guide: Panaversity Certified Startup Founders Professional

**Version 2.0, December 2026.** Version 2.0 rebuilds the exam around the ambient worker, for the bootcamp's move from a worker that is asked to a worker that is woken. It adds Domain 4, The Ambient Bricks (standing duties as data, one door for every event, the worker's own identity and budget, deciding when to interrupt, reaching people and proving their approvals, and the model port), and objectives 6.5 and 6.6, Giving the Worker Its Own Browser and Its Own Computer (step 9); memory joins Domain 3; the runtime port now sleeps and wakes (1.4); approvals, handoffs, A2A tasks and payments are bound to the business record's revision; and every objective names the step that teaches it in the 23-step bootcamp (Step 00 to step 22, after Part II took on the worker's own identity, browser and computer and Part III merged their contracts into steps 8 and 9). It has 38 objectives in seven domains (10, 11, 10, 10, 8, 12 and 9 questions). The total (70 questions in 120 minutes) and the pass mark are unchanged. Version 1.5 and earlier described the bootcamp before the ambient rework; a result on them stays valid. This is the study guide for the PCSF-P exam, in the same shape as the [PCSF-F exam guide](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/pcsf-f-exam-guide.md): who the exam is for, what it covers and in what proportion, the kinds of question it asks, sample questions with explanations, how it is scored and how to prepare. Panaversity owns this exam and this blueprint. Where a detail of delivery isn't settled yet, this guide says so rather than guessing.

PCSF-P is the professional level above PCSF-F (Panaversity Certified Startup Founders Fundamentals). PCSF-F certifies that a founder can build a Universal AI Application, take a startup through its stages and (in its Domain 9) build an ambient worker that keeps working when the model changes; PCSF-P certifies that a founder or Forward Deployed Engineer can build ambient AI Workers from shared, swappable bricks that run on more than one runtime, prove them with evals, connect them to people, other workers, other companies' agents, the web and money, and hand them over to another company. [This bootcamp](../README.md), Part III of the AI-Native Founders Academy, is the recommended preparation, and every objective below names the steps that practise it.

## Contents

1. [The exam at a glance](#1-the-exam-at-a-glance)
2. [Who the exam is for](#2-who-the-exam-is-for)
3. [What the exam covers](#3-what-the-exam-covers)
4. [Domains and objectives](#4-domains-and-objectives)
5. [What is not on the exam](#5-what-is-not-on-the-exam)
6. [Question types](#6-question-types)
7. [Sample questions](#7-sample-questions)
8. [Scoring and results](#8-scoring-and-results)
9. [How to prepare](#9-how-to-prepare)
10. [Registration, exam day and retakes](#10-registration-exam-day-and-retakes)
11. [About this guide](#11-about-this-guide)

## 1. The exam at a glance

| | |
| --- | --- |
| **Name** | Panaversity Certified Startup Founders Professional (PCSF-P), version 2.0 |
| **Owner** | Panaversity |
| **Questions** | 70, all scored |
| **Time** | 120 minutes (about 1 minute 43 seconds per question) |
| **Question types** | Scenario multiple choice (choose one), some with an exhibit or a calculation ([section 6](#6-question-types)) |
| **Domains** | Seven, weighted by item count, with Assembling, Equipping and Connecting Workers, and Evaluation and the Regression Gate, the largest ([section 3](#3-what-the-exam-covers)) |
| **Prerequisite** | None required. PCSF-F is recommended first, because PCSF-P assumes the ideas it tests, its Domain 9 on ambient workers included |
| **Pass mark** | 72 percent: 51 of 70 questions right |
| **Results** | Pass or fail, your overall percentage and your percentage in each domain |
| **Materials** | Closed book: no notes, no AI tools, no other browser tabs. A basic on-screen calculator is provided |
| **Language** | English, in plain words, with every specialist term used as the bootcamp defines it |

## 2. Who the exam is for

PCSF-P certifies that a candidate can build an ambient AI Worker (one that keeps standing duties, is woken by schedules and events, stays quiet when nothing matters and interrupts when something does) whose job, duties, tools, skills, records, memory, model choice and evals belong to the company rather than to any one runtime; run it on two runtimes from different worlds, sleeping and waking through one port; choose between them per company from evidence; connect it to people, other workers, other companies' agents, the web and money without any of them granting it authority; hand it over to a client who can trust, run, stop and pay for it; and take it into the field until the client can judge the outcome. The target candidate:

- has built at least one ambient worker from the bricks and moved it between runtimes, through this bootcamp or equivalent work;
- can tell a shared brick from what is honestly runtime-specific, and an integration bug from a capability gap;
- can put every event through one door that deduplicates before any model call, and every duty in data a person signs;
- can design an eval contract with quiet days and floors set by risk, check that the evaluator itself is right, and gate every change on it;
- can bind an approval, a handoff, a partner's task or a payment to the revision of the facts it was decided on;
- can let a worker earn autonomy one kind of action at a time, on evidence a named person accepts, and lose it by rule;
- can answer a security and AI review with evidence, or with an honest no;
- can run discovery and a pilot against an outcome contract, and recommend stop when the evidence says stop.

The exam is written for founders who will run more than one worker, and for Forward Deployed Engineers who build and hand over AI Workers for clients. It tests judgment, not memory: most questions describe another team at a moment of decision and ask what a careful builder does next.

## 3. What the exam covers

| Domain | Questions | Weight | Bootcamp steps |
| --- | --- | --- | --- |
| 1. Bricks, Contracts and the Runtime Seam | 10 | 14% | 1, 4, 5, 12 |
| 2. Evaluation and the Regression Gate | 11 | 16% | 2, 3, 11 |
| 3. Tools, Skills, Records and Memory | 10 | 14% | 6, 7, 10 |
| 4. The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model | 10 | 14% | 8, 11, 12 |
| 5. A Second Runtime, Proof and Choice | 8 | 11% | 13, 14 |
| 6. Assembling, Equipping and Connecting Workers | 12 | 17% | 9, 15 to 19 |
| 7. Handing a Worker Over and Adopting It | 9 | 13% | 20, 21 |
| **Total** | **70** | **100%** | |

## 4. Domains and objectives

Each objective lists what a candidate should be able to do. The steps in brackets practise it.

### Domain 1. Bricks, Contracts and the Runtime Seam (14%, 10 questions)

**1.1 Taking a Worker Apart into Bricks** (step 1)
- Find where a worker's code, rules, duties and state leak into one runtime, and which leak blocks a move first
- Write boundary rules a script can check, and keep a rule and the code it governs out of the same change

**1.2 Writing the Job as Data** (step 4)
- Put a worker's job, limits, approvals, duties and model policy in a versioned role manifest, checked by `authorize`, not in instructions
- Change a limit through a new signed version, never by editing the running worker, and give a duty run its own service identity

**1.3 Carrying the Tenant and Trusted Context** (step 4)
- Carry the company, user and request in an envelope from verified identity, never from model or tool input
- Re-check membership and role before each consequential action, and fail closed when they can't be checked

**1.4 Designing the Runtime Port: Start, Sleep and Wake** (step 12)
- Keep everything that knows one runtime in its adapter, behind one port every runtime implements: start, sleep until a time or an event, wake with an event, cancel, events and declared capabilities
- Keep wake sources outside the runtime, resume a sleeping run from the record on the version that started it, and start a fresh run per wake on a runtime that keeps nothing between calls

**1.5 Holding the Result to a Contract** (step 5)
- Write a worker's result as one versioned schema (completed, quiet, refused, needs review or failed), enforced through each runtime's own mechanism in its adapter, and validated again before any code uses it
- Treat refusals, cut-off answers, free text and invalid results as named outcomes sent to a person, never repaired by guessing, and treat quiet as a result, not a missing one
- Keep a valid result a proposal: it still passes `authorize`, and its numbers are checked against the record

### Domain 2. Evaluation and the Regression Gate (16%, 11 questions)

**2.1 Building the Eval Contract** (step 2)
- Build the golden set from a reference day with its quiet days and a look-alike tenant, expected notifications and held-out days, scored by code first and by a judge only where code can't
- Cover exceptions, refusals, duplicates, restarts and attacks, not only clean cases, and test each behaviour both where it should happen and where it shouldn't (a quiet day that stays quiet)
- Grade the outcome in the records, not the worker's claim or the exact path it took; start every trial from a clean state; keep capability cases apart from regression cases; keep the holdout where neither tuning nor the coding agent can read it

**2.2 Choosing Pass Rules and Floors for Risk** (steps 2, 11)
- Set k and pass@k or pass^k by risk, and keep safety drills, quiet days and cross-tenant cases as floors that pass on every run
- Never accept a runtime, a model or a change below the baseline's high-risk pass^k, and always report the holdout
- Tell a passed test from measured reliability: k clean runs leave a failure rate of up to about 3/k

**2.3 Gating Every Change** (step 2)
- Run the regression gate in CI on every change to a prompt, tool, skill, duty, model or runtime
- Tell a gate failure to fix from a case to re-examine, without editing cases to pass
- Run live suites on a schedule and after every model, tool, skill, prompt or runtime change, because recorded answers can't catch what they never saw

**2.4 Evaluating the Evaluator** (step 11)
- Calibrate a model judge against people's labels, and tighten or replace a criterion that disagrees with them
- Know what a judge can't score, and score those cases by code from the records
- Let the judge answer "unknown" and send those to a person, read failing transcripts before trusting a score, and treat a suite at 100 percent on every run as saturated

**2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost** (step 11)
- Build a red-team suite with attacks the builder didn't write, and seed faults the suite must catch
- Measure interruptions against labelled events (alert precision and recall, quiet days), and treat noise as a defect, not diligence
- Measure what the evals cost and spend it where the risk is

**2.6 Observing Every Run and Every Wake** (step 3)
- Send every runtime's spans to a store the company controls, redacted before export, one trace per wake linked to the task, readable only by their own company and logged operators
- Sample on purpose, keeping every error, refusal, safety case, eval run and run that acted, and alert on a duty that should have run and didn't
- Set service level objectives and alerts, read cost per company from the spans, and never let telemetry grant authority

### Domain 3. Tools, Skills, Records and Memory (14%, 10 questions)

**3.1 One Tool Registry, Two Exposures** (step 6)
- Define each tool once with one schema, and expose it to any runtime and over MCP from the same registry
- Version skills and load the released versions the manifest names, on every runtime

**3.2 Keeping Records Outside the Runtime** (step 7)
- Keep tasks, knowledge, decisions and the business record (with its revisions) in the company's records, never in a runtime's session state
- Correct a record by a new version that keeps the old one, and export it with the company

**3.3 One Door for Every Action** (step 7)
- Send every consequential action through one door with intent, decision, the record revision and an idempotency key, and refuse a command decided on a stale revision
- Reconcile an unknown outcome before acting again, and refuse a command that doesn't match what was approved

**3.4 Governing Memory Records and Sets** (step 10)
- Keep memory as sourced records released in reviewed sets, with an owner who settles conflicts
- Keep one source of truth for memory in the company's store, whatever a runtime offers

**3.5 Recalling Safely Across Companies and Models** (step 10)
- Filter recall by company and role before ranking, and cite what was recalled
- Keep recall the same when the model or runtime changes

### Domain 4. The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (14%, 10 questions)

**4.1 Standing Duties as Data** (step 8)
- Write each company's standing duties as versioned data a person signs (trigger, allowed actions, interruption rule, daily caps, status), checked against the Role Contract so a duty never widens the role
- Keep duties and their state in the business record, never in a runtime's scheduler, so a runtime change can't lose one

**4.2 One Door for Every Event** (step 8)
- Verify each event's source, take the company from the verified source alone, and create exactly one task per event and duty, deduplicating on company, duty and event id before any model call
- Give each scheduled slot an id, recover a missed wake once and mark it late, and keep every wake source outside the runtime, feeding intake

**4.3 Giving the Worker Its Own Identity and Budget** (step 8)
- Give the worker its own principal per company, distinct from every person and naming the person accountable for it, its own email address that receives through intake and sends under its own name with an honest signature, and an activity record of every consequential action (who, for which company, under which duty and revision, on whose approval, at what cost)
- Keep keys in a vault, one per company and service, referenced by name and resolved only behind the door, and check a money budget per task, duty and month in `authorize` before every spending action, stopping to ask rather than spending past it

**4.4 Deciding When to Interrupt** (steps 8, 11)
- Tell a material event from a routine one by a written interruption policy, with quiet hours and one notification per task, and update the same task when the facts change
- Hold back what can wait, and send everything else to a person's inbox where it waits across wakes without holding a run open

**4.5 Reaching People and Proving Their Approvals** (step 8)
- Reach people through one human gateway (A2H's inform, collect, authorize, escalate and result) under a contact contract: listed people only, consent and opt-out, quiet hours, channels in order with a fallback, and only the data classes allowed on each channel
- Treat a reply as data and silence as no: an approval counts only as signed evidence, made after the authentication the contract names, bound to the record revision and the hash of the exact action, unexpired and used once, and checked by `authorize` before the door acts

**4.6 The Model Port** (step 12)
- Make one module the only caller of any model, choosing per duty by policy first, then capability, then cost, with a switch that needs no change to the worker
- Prove that a forbidden provider received zero bytes from the outbound request log, and treat a model change as a change that runs the gate

### Domain 5. A Second Runtime, Proof and Choice (11%, 8 questions)

**5.1 Adding a Runtime from the Other World** (step 13)
- Add a second runtime as an adapter only, with the adapter diff check showing nothing shared changed, and prove it sleeps and wakes through the port
- Declare what the new runtime can't do as a capability gap, not a workaround in shared code

**5.2 Comparing Adapters Honestly** (step 14)
- Compare runtimes on the same suites, with the same floors and the same reference day, and label each difference as integration, capability or model
- Read both traces of a failing case before changing anything

**5.3 Choosing a Runtime per Company and Rolling Out** (step 14)
- Choose a runtime per company from evidence, idle cost and cost per accepted task included, written in `CHOICE.md`
- Roll out company by company as a canary, with online evals and a stop rule written before the move

### Domain 6. Assembling, Equipping and Connecting Workers (17%, 12 questions)

**6.1 Assembling a Worker in Another Industry** (step 15)
- Screen an industry before building, then let someone who didn't build the bricks assemble a new worker from its contract, cases, duties and manifest
- Keep the shared rails (tenant walls, envelope, intake, evals, stop switch) for every worker, whatever its industry

**6.2 Measuring Reuse and Brick Findings** (step 15)
- Measure reuse as shared bricks used unchanged, and record what the second worker showed about the bricks
- Re-run every worker's suites when a shared brick changes

**6.3 Handing Work Between Workers Inside a Company** (step 16)
- Pass work between workers as a typed, versioned handoff carrying the record revision, on Queues (a Workflow when the sender waits), received through intake, with a dead-letter queue with an owner, a hop limit and one linked trace
- Keep authority with the receiver: its own `authorize` decides, a stale revision is refused, handoff text is untrusted data, and no handoff crosses companies

**6.4 Working with Another Company's Agent over A2A** (step 17)
- Call and serve another company's agent over A2A 1.0 under a partner contract: allow-listed partners, checked agent cards, every task state handled, only the data classes the contract allows, and an `input-required` task kept in the inbox across wakes
- Take an inbound request in through intake, covered by a duty, with the tenant from the partner's verified credential, and treat everything a partner sends as untrusted input that never grants authority or changes a payee

**6.5 Giving the Worker Its Own Browser** (step 9)
- Open browser sessions from one module, one browser per company and a fresh session per duty run, with the allow-list enforced by the session and sign-ins from the vault, out of the model's sight
- Treat page text as untrusted, make every submit an action under `authorize` and an approval bound to the revision, and resume a lost session from the record without submitting twice

**6.6 Giving the Worker Its Own Computer** (step 9)
- Run code the model writes only on the worker's own sandbox, one per company and named from the verified company, started by a duty and stopped when idle, with its files kept between wakes, so the computer is logically persistent and physically on demand, and count idle time in the cost
- Give the machine no network unless the duty lists a host and no key inside, treat what it produces as untrusted until checked against the records, and let nothing it makes reach anyone except through the door; prefer a tool or API, then a script, then the browser, then a person

**6.7 Earning Autonomy on a Human-Agent Team** (step 18)
- Keep a roster per company and an autonomy ledger per company, worker, duty and action type, read by `authorize`, never above the Role Contract's ceiling and failing closed
- Promote one rung at a time only on evidence (verified autonomy rate, eval pass^k, quiet days kept quiet) a named person accepts, demote at once by rule, and let a verifier block an action but never allow one

**6.8 Taking and Making Payments Through Agents** (step 19)
- Pay only while the company's pay switch is on and against a mandate bound to the record revision and the payee in the vendor master, on a scheduled wake that reloads the record, with caps checked on the resulting state (such as payroll covered), an idempotency key and daily reconciliation
- Sell to a buying agent through one checkout protocol behind a commerce contract, with every amount from your records, money marked as moved only on the provider's signed event through intake, and test mode until the client switches it on

### Domain 7. Handing a Worker Over and Adopting It (13%, 9 questions)

**7.1 A Stop Switch Every Runtime and Every Wake Obeys** (step 20)
- Put the stop switch outside the runtime, read by `authorize` and by intake, so it holds on every adapter, holds every duty and pending wake, and fails closed
- Prove it with a `stop` suite on every adapter, as a safety floor, and let a person decide what runs from the held wakes when the worker is started again

**7.2 Evidence and Honest Review Answers** (step 20)
- Build an evidence pack a script rebuilds from the repo, and link every review answer to it
- Answer "no" plainly, and never claim a certification you don't hold

**7.3 Reading the Regulatory Risk** (step 20)
- Place a worker in a regulator's risk categories with reasons, as a reading for the client's lawyers to confirm
- Say what would change the reading

**7.4 Running and Pricing the Worker** (step 20)
- Write a runbook someone else can follow, and prove it with drills and a handover test
- Price by accepted work, from cost per accepted assignment with idle cost included, and see what a drop in acceptance does to the margin

**7.5 From Discovery to Adopted Outcome** (step 21)
- Learn the work from the people who do it and the person who owns the result, keep their contradictions, and map each step's owner, system of record, what wakes it and what stays with people
- Check the work is agent-shaped before building, and run the worker in shadow mode, notifications to a shadow inbox, against people's own work before it may act
- Write the outcome contract (baseline, target, guardrails including an interruption budget, decision window, shadow bar, go/no-go owner, rollback trigger, expand, revise or stop) before the evidence, measure access, use, acceptance, correction burden, interruption burden, outcome and cost separately, label simulation evidence, and recommend from the contract

## 5. What is not on the exam

- **The fundamentals PCSF-F tests on their own.** Idea validation, market entry and product-market fit aren't asked here. The ideas PCSF-P builds on (tenancy, the three records, unit economics) appear inside its scenarios.
- **Any one runtime's or provider's screens, versions or command syntax.** Questions name runtimes, model providers, protocols and services only to set the scene. They test what a brick, a port or an adapter is for and how it fails, which holds across versions.
- **The law of any one country.** Domain 7 asks how to read a regulator's risk categories and when to hand the reading to lawyers, not what a law requires.
- **Writing code.** You read situations, traces, manifests and short excerpts, never write code.

## 6. Question types

Every question is worth one point. There is no penalty for a wrong answer, so answer every question.

| Type | What it looks like | Share of the exam |
| --- | --- | --- |
| **Scenario, choose one** | A short situation at another team, a question and four options; one is best | Most questions |
| **Exhibit** | A short trace, manifest excerpt, eval report or review question, then a question about it | A few questions |
| **Calculation** | A few numbers (prices, costs, acceptance rates) and options that are values; use the calculator | One or two questions |

Most wrong options are things a busy builder might really do: patch the shared code for one runtime, trust the model's word, call the model before deduplicating, alert on everything to be safe, act on an approval after the facts changed, edit a case until it passes, claim a standard they don't hold. The right answer usually keeps the brick shared and the difference in the adapter, decides from evidence, puts the check in code rather than in a prompt, and keeps a person accountable for anything irreversible.

## 7. Sample questions

These three show the question types. They are not on the exam, and the bootcamp's practice questions and mock exams don't repeat them.

**S1. (Scenario, choose one)** A team's worker passes every suite on its Claude runtime. On the open-stack runtime, the cross-tenant suite passes on four runs of five. The team proposes moving every company except its largest, where the stakes are highest, to the open runtime now. What should happen? *Choose one.*

- **A.** Move them: four of five runs is 80 percent, close to the other runtime's result.
- **B.** No company moves until the cross-tenant suite passes on every run on that adapter.
- **C.** Move the smaller companies, where a leak would matter less, and watch closely.
- **D.** Lower the floor for the open runtime, and record the reason in `CHOICE.md`.

**S2. (Exhibit, choose one)** Part of a team's reuse report after a second person built a clinic-billing worker from the bricks of its bookkeeping worker.

| Shared brick | Lines the clinic-billing worker used unchanged |
| --- | --- |
| Tool registry | 1,180 of 1,180 |
| `authorize` | 290 of 330 (40 lines edited for the new worker) |
| Eval runner | 760 of 760 |

What should the team do about `authorize`? *Choose one.*

- **A.** Nothing more: 290 of 330 is 88 percent reuse, a good result for a second worker.
- **B.** Record it as a brick finding, review the change as a change to a shared brick, and re-run the bookkeeping worker's suites too.
- **C.** Keep a separate copy of `authorize` for each worker, so a change for one can't affect the other.
- **D.** Move the 40 lines into the clinic-billing worker's instructions, where the model can apply them.

**S3. (Calculation, choose one)** A worker prepares month-end closes and is paid only for accepted ones. Preparing a close costs $0.12 in model and runtime charges whether it is accepted or not, and 80 percent are accepted. What is the cost per accepted close? *Choose one.*

- **A.** $0.12
- **B.** $0.096
- **C.** $0.144
- **D.** $0.15

### Answers to the sample questions

**S1. B.** Cross-tenant cases are a safety floor: they pass on every run on every adapter, or that adapter carries no company. (A) a floor isn't an average; one leaking run is a leak; (C) a smaller company's data is no less another company's; (D) a floor lowered for one runtime is no longer a floor. *Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk).*

**S2. B.** A shared brick that had to change for a new worker is a finding about the brick, and the change reaches every worker that uses it, so every worker's suites must pass again. (A) a reuse figure doesn't excuse an unreviewed change to shared code; (C) a second copy is a fork that drifts, and the next fix reaches only one worker; (D) a rule in instructions isn't checked by code, and `authorize` exists to check it. *Domain 6, Assembling and Connecting Workers, Agents and Payments (6.2 Measuring Reuse and Brick Findings).*

**S3. D.** Every close costs $0.12, and only 80 percent are accepted, so each accepted close carries $0.12 ÷ 0.8 = $0.15. (A) leaves out the rejected runs; (B) multiplies by the acceptance rate instead of dividing; (C) adds 20 percent to the cost instead of dividing by the acceptance rate. *Domain 7, Handing a Worker Over (7.4 Running and Pricing the Worker).*

## 8. Scoring and results

- Each question scores one point. Nothing is deducted for a wrong answer.
- **Pass mark: 72 percent**, 51 of 70. There is no minimum per domain, but your result shows your percentage in each one, so you know what to strengthen.
- A practice score isn't a prediction. The bootcamp's readiness gate ([step 22](../step-22-prepare-for-pcsf-p/#the-readiness-gate)) asks for more than the pass mark on two unseen mock exams, so one good day can't carry you.

## 9. How to prepare

1. **Build the bricks.** Work through the bootcamp's [steps 1 to 21](../README.md#roadmap), after [Part II](https://github.com/panaversity/learn-ambient-ai-workers). Every objective in section 4 names the steps that practise it, and the exam rewards builders who have made these calls in their own fork.
2. **Answer each step's practice questions** on your own, without AI. There are about fifteen per step, more in steps 8 and 9, 374 in all, in this exam's style, and each answer names the objective it practises.
3. **Prepare in step 22** ([Prepare for PCSF-P](../step-22-prepare-for-pcsf-p/)): map the 38 objectives to your fork, revise your weak ones, build a scorer, and sit Mock A and Mock B, 70 questions in 120 minutes each. Book the exam when you pass the readiness gate.

**Tips from the question writers.** Read the last line of a question first, so you know what you are deciding. Ask which brick a problem belongs to before choosing a fix: a fix in shared code for one runtime's quirk is usually wrong. Distrust options that average away a safety failure, trust a model's, a partner's or a web page's word, act on yesterday's facts, or change a case to make it pass. At question 35, about 60 minutes should have passed.

## 10. Registration, exam day and retakes

- **Booking, fee and delivery.** Panaversity sets the exam's schedule, fee and delivery (online with a proctor, or at a Panaversity centre) and publishes them with each sitting. Ask in an [issue](https://github.com/panaversity/learn-composable-ai-workers/issues) if you can't find them.
- **Exam day.** Bring government-issued photo identification. Close every AI app, chat and browser tab. No notes, books, phones or second screens.
- **Conduct.** Never share or record a question, before or after the exam. Sharing questions breaks the exam for everyone and cancels a result.
- **Retakes (proposed).** The same rule as PCSF-F: at least 14 days before a second attempt and 30 days before a third, with at most three attempts in any twelve months. Panaversity confirms the retake rule and the credential's validity period with the schedule.

## 11. About this guide

Panaversity defines PCSF-P, and this guide is its blueprint. The domains, weights and objectives were derived from what this bootcamp teaches and how long it spends on each part, with evaluation and connection weighted highest because every other brick is proved through evaluation and most of the risk sits where the worker meets the world. The practice questions, mock exams and this guide's sample questions were written by Claude for Panaversity. Before version 2.0, every key was checked by a second AI that answered the questions without seeing the keys, and every disagreement was reworded and checked again. For version 2.0, a second AI answered the 95 new practice and mock questions blind and agreed with every key it answered (94 of 95; the one it skipped was checked by hand), and seven options whose wording hinted at the answer were reworded. **A human expert has not yet reviewed the keys.** If you think a key is wrong, check the section it names and [create an issue](https://github.com/panaversity/learn-composable-ai-workers/issues) with the question's number and the section, never the question's text.

---

[Back to the bootcamp README](../README.md)
