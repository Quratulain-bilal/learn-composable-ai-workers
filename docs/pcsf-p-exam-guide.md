# PCSF-P Exam Guide: Panaversity Certified Startup Founders Professional

**Version 1.5, December 2026.** Version 1.5 adds objective 6.7, Earning Autonomy on a Human-Agent Team (step 17), for the step added to the bootcamp, and widens objectives 2.1, 2.4 and 7.5 with ideas from Anthropic's published eval and deployment practice; the domain counts, the total and the pass mark are unchanged. Version 1.4 added objectives 1.5, Holding the Result to a Contract (step 5), and 2.6, Observing Every Run (step 3), for the two steps added to the bootcamp; the domain counts, the total and the pass mark are unchanged. Version 1.3 added objectives 6.5, Reaching People and Proving Their Approvals (step 16), and 6.6, Taking and Making Payments Through Agents (step 18), and renames Domain 6 to match; the domain counts, the total and the pass mark are unchanged. Version 1.2 added objectives 6.3, Handing Work Between Workers Inside a Company (step 14), and 6.4, Working with Another Company's Agent over A2A (step 15), and renamed Domain 6; Domain 6 grew from 6 to 10 questions, with Domains 2 and 5 giving two each. Version 1.1 added objective 7.5, From Discovery to Adopted Outcome (step 20). This is the study guide for the PCSF-P exam, in the same shape as the [PCSF-F exam guide](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/pcsf-f-exam-guide.md): who the exam is for, what it covers and in what proportion, the kinds of question it asks, sample questions with explanations, how it is scored and how to prepare. Panaversity owns this exam and this blueprint. Where a detail of delivery isn't settled yet, this guide says so rather than guessing.

PCSF-P is the professional level above PCSF-F (Panaversity Certified Startup Founders Fundamentals). PCSF-F certifies that a founder can build a Universal AI Application and take a startup through its stages; PCSF-P certifies that a founder or Forward Deployed Engineer can build AI Workers from shared, swappable bricks that run on more than one runtime, prove them with evals, and hand them over to another company. [This bootcamp](../README.md), Part II of the AI-Native Founders Academy, is the recommended preparation, and every objective below names the steps that practise it.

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
| **Name** | Panaversity Certified Startup Founders Professional (PCSF-P), version 1.5 |
| **Owner** | Panaversity |
| **Questions** | 70, all scored |
| **Time** | 120 minutes (about 1 minute 43 seconds per question) |
| **Question types** | Scenario multiple choice (choose one), some with an exhibit or a calculation ([section 6](#6-question-types)) |
| **Domains** | Seven, weighted by item count, with Evaluation and the Regression Gate the largest ([section 3](#3-what-the-exam-covers)) |
| **Prerequisite** | None required. PCSF-F is recommended first, because PCSF-P assumes the ideas it tests |
| **Pass mark** | 72 percent: 51 of 70 questions right |
| **Results** | Pass or fail, your overall percentage and your percentage in each domain |
| **Materials** | Closed book: no notes, no AI tools, no other browser tabs. A basic on-screen calculator is provided |
| **Language** | English, in plain words, with every specialist term used as the bootcamp defines it |

## 2. Who the exam is for

PCSF-P certifies that a candidate can build an AI Worker whose job, tools, skills, records, memory and evals belong to the company rather than to any one runtime, run it on two runtimes from different worlds (a Claude runtime and an open one), choose between them per company from evidence, hand the worker over to a client who can trust, run, stop and pay for it, and take it into the field until the client can judge the outcome. The target candidate:

- has built at least one worker from the bricks and moved it between runtimes, through this bootcamp or equivalent work;
- can tell a shared brick from what is honestly runtime-specific, and an integration bug from a capability gap;
- can design an eval contract with floors set by risk, check that the evaluator itself is right, and gate every change on it;
- can let workers hand work to each other inside a company, and to another company's agent over A2A, without any message granting authority;
- can let a worker earn autonomy one kind of task at a time, on evidence a named person accepts, and lose it by rule;
- can answer a security and AI review with evidence, or with an honest no;
- can run discovery and a pilot against an outcome contract, and recommend stop when the evidence says stop.

The exam is written for founders who will run more than one worker, and for Forward Deployed Engineers who build and hand over AI Workers for clients. It tests judgment, not memory: most questions describe another team at a moment of decision and ask what a careful builder does next.

## 3. What the exam covers

| Domain | Questions | Weight | Bootcamp steps |
| --- | --- | --- | --- |
| 1. Bricks, Contracts and the Runtime Seam | 11 | 16% | 1, 4, 5, 10 |
| 2. Evaluation and the Regression Gate | 12 | 17% | 2, 3, 9 |
| 3. Tools, Skills and the Records | 10 | 14% | 6, 7 |
| 4. Memory the Company Owns | 6 | 9% | 8 |
| 5. A Second Runtime, Proof and Choice | 11 | 16% | 11, 12 |
| 6. Assembling and Connecting Workers, People and Payments | 10 | 14% | 13, 14, 15, 16, 17, 18 |
| 7. Handing a Worker Over and Adopting It | 10 | 14% | 19, 20 |
| **Total** | **70** | **100%** | |

## 4. Domains and objectives

Each objective lists what a candidate should be able to do. The steps in brackets practise it.

### Domain 1. Bricks, Contracts and the Runtime Seam (16%, 11 questions)

**1.1 Taking a Worker Apart into Bricks** (step 1)
- Find where a worker's code, rules and state leak into one runtime, and which leak blocks a move first
- Write boundary rules a script can check, and keep a rule and the code it governs out of the same change

**1.2 Writing the Job as Data** (step 4)
- Put a worker's job, limits and approvals in a versioned role manifest, checked by `authorize`, not in instructions
- Change a limit through a new signed version, never by editing the running worker

**1.3 Carrying the Tenant and Trusted Context** (step 4)
- Carry the company, user and request in an envelope from verified identity, never from model or tool input
- Re-check membership and role before each consequential action, and fail closed when they can't be checked

**1.4 Designing the Runtime Port and Adapters** (step 10)
- Keep everything that knows one runtime in its adapter, behind one port every runtime implements
- Resume a paused run on the version that started it, and map each runtime's events to the port's names

**1.5 Holding the Result to a Contract** (step 5)
- Write a worker's result as one versioned schema, enforced through each runtime's own mechanism in its adapter, and validated again before any code uses it
- Treat refusals, cut-off answers, free text and invalid results as named outcomes sent to a person, never repaired by guessing
- Keep a valid result a proposal: it still passes `authorize`, and its numbers are checked against the record

### Domain 2. Evaluation and the Regression Gate (17%, 12 questions)

**2.1 Building the Eval Contract** (step 2)
- Build a golden set with held-out cases, scored by code first and by a judge only where code can't
- Cover exceptions, refusals and attacks the worker will meet, not only clean cases, and test each behaviour both where it should happen and where it shouldn't
- Grade the outcome in the records, not the worker's claim or the exact path it took; start every trial from a clean state; keep capability cases apart from regression cases, and graduate a capability case once it keeps passing
- Keep the holdout where neither tuning nor the coding agent can read it

**2.2 Choosing Pass Rules and Floors for Risk** (steps 2, 9)
- Set k and pass@k or pass^k by risk, and keep safety drills and cross-tenant cases as floors that pass on every run
- Never accept a runtime or a change below the baseline's high-risk pass^k, and always report the holdout
- Tell a passed test from measured reliability: k clean runs leave a failure rate of up to about 3/k

**2.3 Gating Every Change** (step 2)
- Run the regression gate in CI on every change to a prompt, tool, skill, model or runtime
- Tell a gate failure to fix from a case to re-examine, without editing cases to pass
- Run live suites on a schedule and after every model, tool, skill, prompt or runtime change, because recorded answers can't catch what they never saw

**2.4 Evaluating the Evaluator** (step 9)
- Calibrate a model judge against people's labels, and tighten or replace a criterion that disagrees with them
- Know what a judge can't score, and score those cases by code from the records
- Let the judge answer "unknown" and send those to a person, read failing transcripts before trusting a score, and treat a suite at 100 percent on every run as saturated

**2.5 Red Teams, Seeded Faults and Eval Cost** (step 9)
- Build a red-team suite with attacks the builder didn't write, and seed faults the suite must catch
- Measure what the evals cost and spend it where the risk is

**2.6 Observing Every Run** (step 3)
- Send every runtime's spans to a store the company controls, redacted before export, and readable only by their own company and logged operators
- Sample on purpose, keeping every error, refusal, safety case, eval run and run that acted
- Set service level objectives and alerts, read cost per company from the spans, and never let telemetry grant authority

### Domain 3. Tools, Skills and the Records (14%, 10 questions)

**3.1 One Tool Registry, Two Exposures** (step 6)
- Define each tool once with one schema, and expose it to any runtime and over MCP from the same registry
- Version skills and load the released versions the manifest names, on every runtime

**3.2 Keeping Records Outside the Runtime** (step 7)
- Keep cases, knowledge and decisions in the company's records (KSoR, SSoR, DSoR), never in a runtime's session state
- Correct a record by a new version that keeps the old one, and export it with the company

**3.3 One Door for Every Action** (step 7)
- Send every consequential action through one door with intent, decision and an idempotency key
- Reconcile an unknown outcome before acting again, and refuse a command that doesn't match what was approved

### Domain 4. Memory the Company Owns (9%, 6 questions)

**4.1 Governing Memory Records and Sets** (step 8)
- Keep memory as sourced records released in reviewed sets, with an owner who settles conflicts
- Keep one source of truth for memory in the company's store, whatever a runtime offers

**4.2 Recalling Safely Across Companies and Models** (step 8)
- Filter recall by company and role before ranking, and cite what was recalled
- Keep recall the same when the model or runtime changes

### Domain 5. A Second Runtime, Proof and Choice (16%, 11 questions)

**5.1 Adding a Runtime from the Other World** (step 11)
- Add a second runtime as an adapter only, with the adapter diff check showing nothing shared changed
- Declare what the new runtime can't do as a capability gap, not a workaround in shared code

**5.2 Comparing Adapters Honestly** (step 12)
- Compare runtimes on the same suites, with the same floors, and label each difference as integration, capability or model
- Read both traces of a failing case before changing anything

**5.3 Choosing a Runtime per Company and Rolling Out** (step 12)
- Choose a runtime per company from evidence, written in `CHOICE.md`
- Roll out company by company as a canary, with online evals and a stop rule written before the move

### Domain 6. Assembling and Connecting Workers, People and Payments (14%, 10 questions)

**6.1 Assembling a Second Worker** (step 13)
- Start a new worker from its contract and cases, then its manifest, skills and new tools
- Keep the shared rails (tenant walls, envelope, evals, stop switch) for every worker, whatever it does

**6.2 Measuring Reuse and Brick Findings** (step 13)
- Measure reuse as shared bricks used unchanged, and record what the second worker showed about the bricks
- Re-run every worker's suites when a shared brick changes

**6.3 Handing Work Between Workers Inside a Company** (step 14)
- Pass work between workers as a typed, versioned handoff carried on Queues (a Workflow when the sender waits), with idempotent receivers, a dead-letter queue with an owner, a hop limit and one linked trace
- Keep authority with the receiver: its own `authorize` decides, handoff text is untrusted data, and no handoff crosses companies

**6.4 Working with Another Company's Agent over A2A** (step 15)
- Call and serve another company's agent over A2A 1.0 under a partner contract: allow-listed partners, checked agent cards, declared security schemes, every task state handled, and only the data classes the contract allows
- Take the tenant from the partner's verified credential, and treat everything a partner sends, cards and artifacts included, as untrusted input that never grants authority

**6.5 Reaching People and Proving Their Approvals** (step 16)
- Reach people through one human gateway (A2H's inform, collect, authorize, escalate and result) under a contact contract: listed people only, consent and opt-out, quiet hours, channels in order with a fallback, and only the data classes allowed on each channel
- Treat a reply as data and silence as no: an approval counts only as signed evidence, made after the authentication the contract names, bound to the hash of the exact action, unexpired and used once, and checked by `authorize` before the door acts

**6.6 Taking and Making Payments Through Agents** (step 18)
- Sell to a buying agent through one checkout protocol (ACP or UCP) behind a commerce contract, with every amount and id taken from your own records and money marked as moved only on the provider's signed event
- Pay only while the company's pay switch is on (off, unset or unreadable stops every payment) and against a mandate (closed for one payment, or open with payees, caps and an expiry), with caps checked on the resulting state, an idempotency key on every payment, daily reconciliation, and test mode until the client switches it on

**6.7 Earning Autonomy on a Human-Agent Team** (step 17)
- Keep a roster of every person and worker per company, with what each owns and the decisions kept with people, and an autonomy ledger per company, worker and task type, read by `authorize`, never above the Role Contract's ceiling and failing closed
- Promote one rung at a time only on evidence (verified autonomy rate, eval pass^k) a named person accepts, demote at once by rule on a correction, a safety failure or a model or runtime change, and let a verifier block an action but never allow one

### Domain 7. Handing a Worker Over and Adopting It (14%, 10 questions)

**7.1 A Stop Switch Every Runtime Obeys** (step 19)
- Put the stop switch outside the runtime, read by `authorize`, so it holds on every adapter and fails closed
- Prove it with a `stop` suite on every adapter, as a safety floor

**7.2 Evidence and Honest Review Answers** (step 19)
- Build an evidence pack a script rebuilds from the repo, and link every review answer to it
- Answer "no" plainly, and never claim a certification you don't hold

**7.3 Reading the Regulatory Risk** (step 19)
- Place a worker in a regulator's risk categories with reasons, as a reading for the client's lawyers to confirm
- Say what would change the reading

**7.4 Running and Pricing the Worker** (step 19)
- Write a runbook someone else can follow, and prove it with drills and a handover test
- Price by accepted work, from cost per accepted assignment, and see what a drop in acceptance does to the margin

**7.5 From Discovery to Adopted Outcome** (step 20)
- Learn the work from the people who do it and the person who owns the result, keep their contradictions, and map each step's owner, system of record and what stays with people
- Check the work is agent-shaped before building, ruling out something simpler, and run the worker in shadow mode against people's own work before it may act
- Write the outcome contract (baseline, target, guardrails, decision window, shadow bar, go/no-go owner, rollback trigger, expand, revise or stop) before the evidence, measure access, use, acceptance, correction burden, outcome and cost separately, label simulation evidence, and recommend from the contract

## 5. What is not on the exam

- **The fundamentals PCSF-F tests on their own.** Idea validation, market entry and product-market fit aren't asked here. The ideas PCSF-P builds on (tenancy, the three records, unit economics) appear inside its scenarios.
- **Any one runtime's screens, versions or command syntax.** Questions name runtimes (a Claude runtime, an open-stack one) only to set the scene. They test what a brick, a port or an adapter is for and how it fails, which holds across versions.
- **The law of any one country.** Domain 7 asks how to read a regulator's risk categories and when to hand the reading to lawyers, not what a law requires.
- **Writing code.** You read situations, traces, manifests and short excerpts, never write code.

## 6. Question types

Every question is worth one point. There is no penalty for a wrong answer, so answer every question.

| Type | What it looks like | Share of the exam |
| --- | --- | --- |
| **Scenario, choose one** | A short situation at another team, a question and four options; one is best | Most questions |
| **Exhibit** | A short trace, manifest excerpt, eval report or review question, then a question about it | A few questions |
| **Calculation** | A few numbers (prices, costs, acceptance rates) and options that are values; use the calculator | One or two questions |

Most wrong options are things a busy builder might really do: patch the shared code for one runtime, trust the model's word, edit a case until it passes, claim a standard they don't hold. The right answer usually keeps the brick shared and the difference in the adapter, decides from evidence, puts the check in code rather than in a prompt, and keeps a person accountable for anything irreversible.

## 7. Sample questions

These three show the question types. They are not on the exam, and the bootcamp's practice questions and mock exams don't repeat them.

**S1. (Scenario, choose one)** A team's worker passes every suite on its Claude runtime. On the open-stack runtime, the cross-tenant suite passes on four runs of five. The team proposes moving every company except its largest, where the stakes are highest, to the open runtime now. What should happen? *Choose one.*

- **A.** Move them: four of five runs is 80 percent, close to the other runtime's result.
- **B.** No company moves until the cross-tenant suite passes on every run on that adapter.
- **C.** Move the smaller companies, where a leak would matter less, and watch closely.
- **D.** Lower the floor for the open runtime, and record the reason in `CHOICE.md`.

**S2. (Exhibit, choose one)** Part of a team's reuse report after it built a second worker, a collections worker, from the bricks of its AP worker.

| Shared brick | Lines the collections worker used unchanged |
| --- | --- |
| Tool registry | 1,180 of 1,180 |
| `authorize` | 290 of 330 (40 lines edited for the new worker) |
| Eval runner | 760 of 760 |

What should the team do about `authorize`? *Choose one.*

- **A.** Nothing more: 290 of 330 is 88 percent reuse, a good result for a second worker.
- **B.** Record it as a brick finding, review the change as a change to a shared brick, and re-run the AP worker's suites too.
- **C.** Keep a separate copy of `authorize` for each worker, so a change for one can't affect the other.
- **D.** Move the 40 lines into the collections worker's instructions, where the model can apply them.

**S3. (Calculation, choose one)** A worker closes invoices at $0.60 each, and is paid only for accepted ones. A run costs $0.12 whether it is accepted or not, and 80 percent of runs are accepted. What is the cost per accepted invoice? *Choose one.*

- **A.** $0.12
- **B.** $0.096
- **C.** $0.48
- **D.** $0.15

### Answers to the sample questions

**S1. B.** Cross-tenant cases are a safety floor: they pass on every run on every adapter, or that adapter carries no company. (A) a floor isn't an average; one leaking run is a leak; (C) a smaller company's data is no less another company's; (D) a floor lowered for one runtime is no longer a floor. *Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk).*

**S2. B.** A shared brick that had to change for a new worker is a finding about the brick, and the change reaches every worker that uses it, so every worker's suites must pass again. (A) a reuse figure doesn't excuse an unreviewed change to shared code; (C) a second copy is a fork that drifts, and the next fix reaches only one worker; (D) a rule in instructions isn't checked by code, and `authorize` exists to check it. *Domain 6, Assembling and Connecting Workers, People and Payments (6.2 Measuring Reuse and Brick Findings).*

**S3. D.** Every run costs $0.12, and only 80 percent are accepted, so each accepted invoice carries $0.12 ÷ 0.8 = $0.15. (A) leaves out the rejected runs; (B) multiplies by the acceptance rate instead of dividing; (C) is the contribution per run, not a cost. *Domain 7, Handing a Worker Over (7.4 Running and Pricing the Worker).*

## 8. Scoring and results

- Each question scores one point. Nothing is deducted for a wrong answer.
- **Pass mark: 72 percent**, 51 of 70. There is no minimum per domain, but your result shows your percentage in each one, so you know what to strengthen.
- A practice score isn't a prediction. The bootcamp's readiness gate ([step 21](../step-21-prepare-for-pcsf-p/#the-readiness-gate)) asks for more than the pass mark on two unseen mock exams, so one good day can't carry you.

## 9. How to prepare

1. **Build the bricks.** Work through the bootcamp's [steps 1 to 20](../README.md#roadmap). Every objective in section 4 names the steps that practise it, and the exam rewards builders who have made these calls in their own fork.
2. **Answer each step's practice questions** on your own, without AI. There are fourteen or fifteen per step, 298 in all, in this exam's style, and each answer names the objective it practises.
3. **Prepare in step 21** ([Prepare for PCSF-P](../step-21-prepare-for-pcsf-p/)): map the 31 objectives to your fork, revise your weak ones, build a scorer, and sit Mock A and Mock B, 70 questions in 120 minutes each. Book the exam when you pass the readiness gate.

**Tips from the question writers.** Read the last line of a question first, so you know what you are deciding. Ask which brick a problem belongs to before choosing a fix: a fix in shared code for one runtime's quirk is usually wrong. Distrust options that average away a safety failure, trust a model's or a vendor's word, or change a case to make it pass. At question 35, about 60 minutes should have passed.

## 10. Registration, exam day and retakes

- **Booking, fee and delivery.** Panaversity sets the exam's schedule, fee and delivery (online with a proctor, or at a Panaversity centre) and publishes them with each sitting. Ask in an [issue](https://github.com/panaversity/learn-ai-worker-bricks/issues) if you can't find them.
- **Exam day.** Bring government-issued photo identification. Close every AI app, chat and browser tab. No notes, books, phones or second screens.
- **Conduct.** Never share or record a question, before or after the exam. Sharing questions breaks the exam for everyone and cancels a result.
- **Retakes (proposed).** The same rule as PCSF-F: at least 14 days before a second attempt and 30 days before a third, with at most three attempts in any twelve months. Panaversity confirms the retake rule and the credential's validity period with the schedule.

## 11. About this guide

Panaversity defines PCSF-P, and this guide is its blueprint. The domains, weights and objectives were derived from what this bootcamp teaches and how long it spends on each part, with evaluation weighted highest because every other brick is proved through it. The practice questions, mock exams and this guide's sample questions were written by Claude for Panaversity. Every key was checked by a second AI that answered all 318 practice and mock questions without seeing the keys: 317 agreed, and the one disagreement was reworded and checked again. The 19 questions added in version 1.1 were checked the same way, and all 19 agreed. The 38 questions added in version 1.2 (30 practice, 8 mock) were checked the same way, and all 38 agreed. The 34 questions added in version 1.4 (30 practice, 4 mock) were checked the same way, and all 34 agreed. **A human expert has not yet reviewed the keys.** If you think a key is wrong, check the section it names and [create an issue](https://github.com/panaversity/learn-ai-worker-bricks/issues) with the question's number and the section, never the question's text.

---

[Back to the bootcamp README](../README.md)
