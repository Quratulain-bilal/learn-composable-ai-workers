# Build AI Workers from Bricks: Student Guide

This guide is for students who take [Build AI Workers from Bricks: Run Anywhere, Connect to Anyone (The AI-Native Founders Academy Part II)](../README.md) in a class with an instructor. It explains how the classes work, then lists all 15 classes: what you will be able to do, what you build, what happens in class and at home, and what to read before the next class. You learn by building: in every class you change your own worker, the one you built in Part II or the Academy, so that more of it becomes a brick any runtime can use, and you prove each change with tests.

## Start here

You don't need to read this whole guide now. Do these five things, and come back to the guide one class at a time.

1. **Before class 1:** work through the checklist in [What you need](#what-you-need): Part I and Part II finished, or the Academy, with your worker and its golden set still passing, and API credit under a spending limit. Then try [Step 00's five checks](../step-00-readiness-check/) on your own: each has a short test, and the ones you pass need no reading.
2. **Read [How every class works](#how-every-class-works)**, the one page that explains the rhythm of every class.
3. **Find your next class** in [The 15 classes at a glance](#the-15-classes-at-a-glance) and read only that class.
4. **Before each class, do its reading.** It is listed at the end of the class before it. If you are short of time, read the lesson marked **If you read only one** first.
5. **When you are stuck,** follow [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind): ask Claude in your thread, then your study buddy, then the instructor.

**Every class, in one line:** read at home; in class write your design call and commit it, write your own prompts from the step's brief, tests and evals first, build with Claude, let a classmate try to break your bricks, and commit and push before you leave; at home finish the steps, save the run evidence, answer the practice questions without AI and write your reflection in `NOTES.md`.

**Contents**

- [The 15 classes at a glance](#the-15-classes-at-a-glance)
- [Part 1: The bootcamp and how classes work](#part-1-the-bootcamp-and-how-classes-work)
- [How every class works](#how-every-class-works)
- [Part 2: The 15 classes](#part-2-the-15-classes)
  - [Class 1: Get ready and take your worker apart](#class-1-get-ready-and-take-your-worker-apart)
  - [Class 2: Measure first, then see every run](#class-2-measure-first-then-see-every-run)
  - [Class 3: The job and its result, as contracts](#class-3-the-job-and-its-result-as-contracts)
  - [Class 4: Tools that travel, and one door to act through](#class-4-tools-that-travel-and-one-door-to-act-through)
  - [Class 5: Memory the company owns](#class-5-memory-the-company-owns)
  - [Class 6: Trust the judge, then cut the seam](#class-6-trust-the-judge-then-cut-the-seam)
  - [Class 7: A runtime from the other world](#class-7-a-runtime-from-the-other-world)
  - [Class 8: Prove it, choose, and assemble a second worker](#class-8-prove-it-choose-and-assemble-a-second-worker)
  - [Class 9: Workers that work together](#class-9-workers-that-work-together)
  - [Class 10: Work with another company's worker](#class-10-work-with-another-companys-worker)
  - [Class 11: Reach the people behind the worker](#class-11-reach-the-people-behind-the-worker)
  - [Class 12: Earn autonomy on a team](#class-12-earn-autonomy-on-a-team)
  - [Class 13: Get paid and pay through agents](#class-13-get-paid-and-pay-through-agents)
  - [Class 14: Hand it over](#class-14-hand-it-over)
  - [Class 15: Take it into the field](#class-15-take-it-into-the-field)
- [Part 3: Grading, help and rules](#part-3-grading-help-and-rules)
  - [Grading and submission](#grading-and-submission)
  - [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind)
  - [Rules](#rules)
  - [What you need](#what-you-need)
  - [Glossary: every new word](#glossary-every-new-word)

## The 15 classes at a glance

| Class | Steps | You leave with | Also in this class |
| --- | --- | --- | --- |
| [1. Get ready and take your worker apart](#class-1-get-ready-and-take-your-worker-apart) | 00, 01 | `step-00-done`, `step-01-done` pushed | — |
| [2. Measure first, then see every run](#class-2-measure-first-then-see-every-run) | 02, 03 | `step-02-done`, `step-03-done` pushed | — |
| [3. The job and its result, as contracts](#class-3-the-job-and-its-result-as-contracts) | 04, 05 | `step-04-done`, `step-05-done` pushed | client role-play |
| [4. Tools that travel, and one door to act through](#class-4-tools-that-travel-and-one-door-to-act-through) | 06, 07 | `step-06-done`, `step-07-done` pushed | — |
| [5. Memory the company owns](#class-5-memory-the-company-owns) | 08 | `step-08-done` pushed | AI-free challenge, **defence** |
| [6. Trust the judge, then cut the seam](#class-6-trust-the-judge-then-cut-the-seam) | 09, 10 | `step-09-done`, `step-10-done` pushed | — |
| [7. A runtime from the other world](#class-7-a-runtime-from-the-other-world) | 11 | `step-11-done` pushed | client role-play |
| [8. Prove it, choose, and assemble a second worker](#class-8-prove-it-choose-and-assemble-a-second-worker) | 12, 13 | `step-12-done`, `step-13-done` pushed | client role-play, AI-free challenge, **defence**, two meetings or more |
| [9. Workers that work together](#class-9-workers-that-work-together) | 14 | `step-14-done` pushed | client role-play |
| [10. Work with another company's worker](#class-10-work-with-another-companys-worker) | 15 | `step-15-done` pushed | client role-play |
| [11. Reach the people behind the worker](#class-11-reach-the-people-behind-the-worker) | 16 | `step-16-done` pushed | client role-play |
| [12. Earn autonomy on a team](#class-12-earn-autonomy-on-a-team) | 17 | `step-17-done` pushed | client role-play |
| [13. Get paid and pay through agents](#class-13-get-paid-and-pay-through-agents) | 18 | `step-18-done` pushed | client role-play, AI-free challenge, **defence** |
| [14. Hand it over](#class-14-hand-it-over) | 19 | `step-19-done` pushed | client role-play, AI-free challenge |
| [15. Take it into the field](#class-15-take-it-into-the-field) | 20 | `step-20-done` pushed | client role-play, AI-free challenge |

Every class ends the same way: your work checked, committed and pushed in GitHub Desktop, and nothing moves on unpushed.

## What this class aims for

In Part II or the Academy you built one AI Worker on one runtime. Clients don't stay on one runtime: one wants Claude Managed Agents, another wants its worker on its own Cloudflare account, a third wants to try the OpenAI Agents SDK. This class teaches you to build a worker whose job, rules, tools, skills, records, memory and evals are **bricks** behind written contracts, so the runtime becomes one small folder you can swap, measure and choose per company. You prove it by running the same worker on a second runtime "from the other world", and by assembling a second worker from the same bricks.

The class teaches three things at once:

- **Build with AI.** You direct Claude through planned changes to a real worker, tests first, and commit only what you have read.
- **Think independently of AI.** You write your own prompts from each step's brief, make each step's design call before Claude sees it, and in the AI-free challenges and the three defences you read diffs and traces with every AI app closed.
- **Deliver measurable value through AI.** In the client role-plays and in step 12's `CHOICE.md`, you turn evidence into a recommendation a client can act on: which runtime, for which company, at what cost.

**The exam: PCSF-P.** This bootcamp, Part II of the AI-Native Founders Academy, prepares you for **PCSF-P, Panaversity Certified Startup Founders Professional** (70 questions in 120 minutes; the [exam guide](pcsf-p-exam-guide.md) has the blueprint). Every step from 1 to 20 ends with fourteen or fifteen practice questions in the exam's style, 298 in all, with answers. They check that you can explain what you built. After class 15, [step 21](../step-21-prepare-for-pcsf-p/) prepares you for the exam on your own, with two timed mocks and a readiness gate. After class 15 you can also gather your evidence into one page for employers and clients, following [Your Graduate Portfolio](graduate-portfolio.md) (optional, not graded). Claude wrote the questions; an exam expert hasn't checked the keys yet.

## Where you are heading: three milestones

| Milestone | Reached after | What you can do |
| --- | --- | --- |
| 1. The bricks | Class 5 (steps 1 to 8) | Show your worker's shared parts behind contracts, each with its own eval suite, on its original runtime |
| 2. Any runtime | Class 8 (steps 9 to 13) | Trust your evaluator, prove the same worker on two runtimes, choose a runtime per company and assemble a second worker from the bricks |
| 3. Any client | Class 15 (steps 14 to 20) | Let workers hand work to each other and to another company's agent over A2A, reach people on WhatsApp with approvals that are proved, let workers earn autonomy one kind of task at a time, take and make payments through agents only against signed mandates, hand a worker over to a client who can stop, check and pay for it, and judge a pilot against an outcome contract |

**Track your own progress.** Copy this list into your Step 00 `NOTES.md` and tick each class when its steps are tagged and pushed, with what its runs cost (the total of its `run.md` cost lines).

```text
- [ ] Class 1: Get ready and take your worker apart · API spend: $
- [ ] Class 2: Measure first, then see every run · API spend: $
- [ ] Class 3: The job and its result, as contracts · API spend: $
- [ ] Class 4: Tools that travel, and one door to act through · API spend: $
- [ ] Class 5: Memory the company owns (defence) · API spend: $
      Milestone 1 reached: The bricks
- [ ] Class 6: Trust the judge, then cut the seam · API spend: $
- [ ] Class 7: A runtime from the other world · API spend: $
- [ ] Class 8: Prove it, choose, and assemble a second worker (defence) · API spend: $
      Milestone 2 reached: Any runtime
- [ ] Class 9: Workers that work together · API spend: $
- [ ] Class 10: Work with another company's worker · API spend: $
- [ ] Class 11: Reach the people behind the worker · API spend: $
- [ ] Class 12: Earn autonomy on a team · API spend: $
- [ ] Class 13: Get paid and pay through agents (defence) · API spend: $
- [ ] Class 14: Hand it over · API spend: $
- [ ] Class 15: Take it into the field · API spend: $
      Milestone 3 reached: Any client
```

# Part 1: The bootcamp and how classes work

## The big idea: outcome as a service

Clients don't pay for software. They pay for work that is done, and done right. In a [short keynote](https://www.facebook.com/share/v/1FLUJtzSXp/) in December 2026, the innovation strategist Shawn Kanungo put it this way: "SaaS is dead," and "long live outcome as a service." It is one speaker's view, not proof, but it is the economic theme of *The AI Agent Factory* and of this bootcamp. The book's [outcome as a service](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/#outcome-as-a-service-the-theme-of-this-book) section makes the full case.

> **AI Workers are the means. Trusted outcomes are the value. Human accountability is the foundation.**

In this bootcamp the client buys the outcome, not the runtime. You keep the worker's rules, records and evals in bricks you own, swap the runtime underneath, and prove with the same golden set that the outcome didn't change. Reused, tested bricks are also where the margin comes from: each new client starts from parts whose quality you have already proved.

## What this bootcamp is

A bootcamp is a hands-on program in which you learn a practical skill by doing real work, step by step, instead of listening to lectures. This one is **Part II of the AI-Native Founders Academy**: Step 00, twenty building steps and an exam-preparation step, fewer than the Academy's own steps, because it doesn't build a worker. It **rebuilds the one you already have**.

- **Steps, not lectures.** Each step is one folder in the repository, with what to read, what to build, a **brief** (the goal, the architecture, the rails, your design call, the work in order and the evals that must pass), fourteen or fifteen practice questions and a submission checklist.
- **Briefs, not prompts.** This is an advanced bootcamp: from step 1 no step gives you prompts to paste. You write your own from the brief and keep them in `PROMPTS.md`. [Write your own brief](writing-your-own-brief.md) shows how, with step 1 worked once.
- **Evals first, and in every step.** Step 2 builds the eval contract and a regression gate before anything moves; each brick step adds its own eval suite; step 9 tests the evaluator itself.
- **Your own worker, not a new one.** Step 1 copies your Part II or Academy worker in. Every later step turns one more part of it into a brick with a Zod 4 contract, tests and an eval suite, while the regression gate keeps passing.
- **Two worlds of runtime.** If your worker runs on Claude's runtimes (Part II), step 11 adds an open one, Pi Durable or the OpenAI Agents SDK. If it runs on Pi Durable (the Academy), step 11 adds a Claude one. Step 12 compares them on the same suites, step 13 assembles a second worker, and step 14 hands a worker over to a client who can stop, check and pay for it.
- **A client to work for.** Every step is a job for Stockroom, the made-up startup from the other bootcamps, and you are still its Forward Deployed Engineer.
- **Your own copy.** You fork the repository and commit your code to it. There is no starter or solution code. The fork becomes a portfolio piece: proof that you can move a worker between runtimes without breaking it.
- **A book beside it.** The [shared brick guide](worker-bricks.md) explains the architecture, and each step's **Learn first** links the book lessons on [The AI Agent Factory](https://agentfactory.panaversity.org/).

## How you learn: Read, Build, Defend

This bootcamp is taught with the **Panaversity AI Learning Framework (PALF): Read, Build, Defend**:

- **Read** the book at home, before class, for understanding.
- **Build** the step in class and at home, in your own fork, for skill.
- **Defend** your work, through eval suites, project defences, AI-free challenges and grading against a public rubric, for proof.

That is why the classes follow the steps, not the book's chapters. The reading moves home, and class time goes to building, where the instructor helps most. Come to class having read, or you will spend it catching up instead of building. [The Panaversity AI Learning Framework](ai-learning-framework.md) explains each stage for this bootcamp.

## Your client: Stockroom

**Stockroom** sells AI-native back-office services to small distributors and retailers; its customers, such as Karachi Foods and Lahore Traders, are the companies (tenants) your worker serves. Its AP desk worker sells well, and now its customers want different things from the runtime underneath: a big prospect wants Claude Managed Agents, another wants everything on its own Cloudflare account, and an auditor wants to know nothing changes when the runtime does. Each step opens with **🏬 Stockroom's ask**, the business reason for the step. Read it first.

**Everything here is simulated:** Stockroom, its customers and their data are made up. Academy graduates work for their own venture instead, with the same rules.

**Multi-tenancy runs through everything.** Any way for one company to reach another's data, memory, skills or traces fails a step outright, on every runtime.

## How you work: your own fork, on your own computer

You work in your own copy of the bootcamp, on your own computer, with two apps side by side: **Claude Desktop**, where Claude writes and runs the code in a Claude project, and **GitHub Desktop**, where you read every change and keep it. Claude never commits or pushes; you do. It is the way of working from Part II and the Academy, set up again in class 1 by [Step 00](../step-00-readiness-check/) and the README's [How we work](../README.md#how-we-work-local-first-human-in-the-loop). If you came from the Academy and worked in Claude Code or Codex there, keep working that way.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-fork-and-step-loop-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-fork-and-step-loop-light.png">
  <img src="../assets/class-fork-and-step-loop-light.png" alt="Set up once, in class 1: your fork cloned with GitHub Desktop, your Part II or Academy worker copied in, a Claude project with the rule never commit or push, and spending limits. Then, for every step: sync, write your design call and commit it, write the contract tests first, build with Claude, check with the tests, the eval suites and gate, the cross-tenant suite and the architecture check, then read the diff, commit, tag and push yourself." width="100%">
</picture>

**For every step:**

1. **Sync.** On your fork's GitHub page click **Sync fork → Update branch**, then **Fetch origin** and **Pull origin** in GitHub Desktop.
2. **Start a new thread** for the step in your Claude project. Your first prompt, written from the brief's **Start** paragraph, copies the previous step's code into the new folder, with its own Worker name (`bricks-step-NN-<part>`) and its own Neon branch (`bricks-step-NN`). Read Claude's plan before you let it start.
3. **Make the design call before any planning or building.** Close every AI app, write at least two options and your choice in the Decisions table of `NOTES.md`, and commit it (`step-NN: design call`). Then let Claude challenge it; you decide. [Be the architect, not Claude's orchestrator](design-calls.md) explains how.
4. **Write your prompts from the brief, tests and evals first.** One piece of work per prompt; each prompt goes in `PROMPTS.md`. Each step's contract tests and eval cases are written before the code that makes them pass.
5. **Check it yourself.** Run the tests, `npm run evals` (every suite, then the gate), the cross-tenant suite and the architecture check. Claude saying "it works" is not a check.
6. **Save the run evidence.** `run.md` (one real run: trigger, company and person, runtime, tools called, stop reason, cost) and `trace.png`. Read every line for keys before you commit.
7. **Read the diff, commit, tag and push.** In GitHub Desktop read every changed file, commit, then in **History** right-click the commit, choose **Create Tag…**, name it `step-NN-done`, and click **Push origin**.

Your work stays in your own fork. Never open a pull request to the bootcamp's repository; you submit through the form in [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work).

## How every class works

- **Read the book at home, before class.** The reading for each class is listed at the end of the class before it, under **Read before class N**.
- **Class opens with a recall and a short concept talk.** The instructor asks what you remember, then spends 10 to 15 minutes on the new words and the big idea, with a Stockroom example. A few catch-up slides give the minimum if you didn't read, but they are not enough to make the design calls well.
- **Your design call comes before Claude.** You write your options and your choice with every AI app closed, and commit them. Then Claude challenges them, and you decide. **Changing your mind is allowed:** add a new dated row to the Decisions table saying what changed and why, instead of rewriting the first one.
- **In class, you build.** You turn the step's brief into your own prompts, plan the step with Claude in your own thread, write the contract tests and eval cases, build, and check. The instructor shows how to check: read the diff, run the architecture check, act as another company, and compare a trace with the record.
- **Peer check: try to break a classmate's bricks.** You swap seats: look for a runtime import outside `src/runtime/`, a rule that lives in a prompt, an action that skips the door, an eval that never fails, or a run for another company that works. Tell them what you found before they commit.
- **A few practice questions together.** The instructor picks homework questions students find hard and explains the deciding clue.
- **Every class ends with a check and a commit.** Before the class ends, check, commit and push the work done in class where you can. If you need more time, agree a completion plan with your instructor.
- **The rest is done at home:** what the class didn't finish, the run evidence, the practice questions without AI, the reflection in `NOTES.md`, and the reading for the next class.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-rhythm-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-rhythm-light.png">
  <img src="../assets/class-rhythm-light.png" alt="One class: read the Learn first lessons at home; in class, a recall and a concept talk, your design call committed with AI closed, the contract tests first, then build, a peer check that tries to break a classmate's bricks, hard practice questions together, and commit and push before you leave; after class, finish the step, save run.md and trace.png, the practice questions without AI and the reflection. The instructor's help fades from class 1 to class 9." width="100%">
</picture>

**Work in each class.** The class length is left open, but the work is not. These are first estimates for a learner whose worker passes Step 00, including the reading, in class and at home together. Nobody has measured them in class yet, so record your own hours in `NOTES.md`.

| Class | Steps | Total work |
| --- | --- | --- |
| 1 | 00, 01 | 6 to 10 hours (Step 00 takes 1 to 2 hours if you pass its checks) |
| 2 | 02, 03 | 18 to 26 hours |
| 3 | 04, 05 | 18 to 26 hours |
| 4 | 06, 07 | 16 to 24 hours |
| 5 | 08 | 10 to 14 hours, plus the defence |
| 6 | 09, 10 | 18 to 26 hours |
| 7 | 11 | 12 to 18 hours |
| 8 | 12, 13 | 26 to 36 hours, plus the defence |
| 9 | 14 | 12 to 16 hours |
| 10 | 15 | 12 to 16 hours |
| 11 | 16 | 12 to 16 hours |
| 12 | 17 | 10 to 14 hours |
| 13 | 18 | 15 to 20 hours, plus the defence |
| 14 | 19 | 10 to 14 hours |
| 15 | 20 | 10 to 14 hours (plus 2 to 3 for founders) |

In all, about 200 to 295 hours. Class 8 carries the most work and needs at least two meetings. **Classes are not weeks:** a class can take one meeting or more, and your class can spread the bootcamp over as many weeks as it needs.

### Client role-plays and AI-free challenges

Neither is graded; each leaves a short, honest note in your `NOTES.md`.

- **Client role-plays (classes 3, 7, 8, 9, 10, 11, 12, 13, 14 and 15, 10 minutes).** Your buddy plays a client from a card you don't see: a finance manager who must sign what the worker may do, an IT lead who insists on another runtime, a collections manager who will own a new worker, a credit controller who owns disputes, a supplier's integration lead, a client's security reviewer with a questionnaire. Ask until you know what they really need, then swap. Write three lines under **Client role-play**: what the client said, what you learned, what you changed.
- **AI-free challenges (classes 5, 8, 13, 14 and 15, 20 minutes).** At each milestone, with every AI app closed, you reason about a worker yourself: find every way a diff lets the worker act without the door, decide whether a difference between two runtimes is the adapter's fault or the model's, or mark which answers to a security review are evidenced, overclaimed or honest. Write one line under **AI-free challenge**: what you found, and what you couldn't.

### What it costs

Your worker calls a model on every run, and from step 11 on two runtimes, so this bootcamp needs **Claude Pro** (or, from the Academy, the Codex plan you used there) and a little **API credit** under a monthly spending limit, plus a limit on your second provider's key if your second runtime uses another model. Most contract tests need no model call, and every eval suite runs from recorded answers in CI. The costly steps are the baseline (step 2), the judge calibration and red-team suite (step 9) and the comparison (step 12), which run cases k times or call a judge; choose k with the cost in mind. At the end of each class, add up its `run.md` cost lines in your progress tracker. Cloudflare's and Neon's free plans are enough if you delete each step's Neon branch once it is graded. Each class's **Lower cost** line says how to keep it small. There is no free route for this bootcamp, because comparing real runtimes needs real runs.

## Practice questions

Every step from 1 to 20 ends with fourteen or fifteen scenario questions, four options and one right answer. After you finish a step, answer them on your own, without AI, in about two minutes each. Then open the answers: each says why every wrong option is wrong, which PCSF-P domain and objective it practises, and which book lesson to re-read for a miss. Record your score and the lesson of each miss in `NOTES.md`; the grader checks that you kept the record, never the score. An example, from step 02:

> In step 2's runner, how are code assertions and the judge used together? *Choose one.*
>
> - **A.** The judge goes first; after all, it reads each answer the way a customer would actually read it.
> - **B.** The judge only, since code assertions break every time the wording of an answer changes.
> - **C.** Code assertions only, since a judge model can't be trusted to score anything at all.
> - **D.** Code checks what it can, such as amounts and refusals, and the judge does only the rest.

<details>
<summary>Answer</summary>

**D**. Code checks are cheap and exact; a judge is for qualities code can't measure (book 24.3, 24.4). (A) a judge is slower, costs money and can be wrong about a number code checks exactly; (B) good assertions check facts and actions, not wording; (C) a judge with a rubric and a separate model is useful for tone and reasoning. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/)

</details>

# Part 2: The 15 classes

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-milestones-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-milestones-light.png">
  <img src="../assets/class-milestones-light.png" alt="The 15 classes in three milestones. Milestone 1, The bricks: class 1 (steps 0 and 1), class 2 (steps 2 and 3), class 3 (steps 4 and 5), class 4 (steps 6 and 7), class 5 (step 8, ends with a defence). Milestone 2, Any runtime: class 6 (steps 9 and 10), class 7 (step 11), class 8 (steps 12 and 13, the capstone, ends with a defence, two meetings at least). Milestone 3, Any client: class 9 (step 14, workers that work together), class 10 (step 15, another company's worker over A2A), class 11 (step 16, reaching people), class 12 (step 17, earning autonomy), class 13 (step 18, payments through agents, ends with a defence), class 14 (step 19, the handover), class 15 (step 20, the field pilot)." width="100%">
</picture>

## Milestone 1: The bricks

### Class 1: Get ready and take your worker apart

**Bootcamp:** [Step 00: Are You Ready? Readiness Check](../step-00-readiness-check/) and [Step 01: Take Inventory: Your Worker as Bricks](../step-01-take-inventory/)

**New words:** **brick**, a part of the worker with one job and a written contract at its edge; **runtime**, the part that runs the loop: Claude Managed Agents, the Claude Agent SDK, Pi Durable or the OpenAI Agents SDK; **leak**, runtime-specific code or format inside a brick that should be shared, such as a tool that imports the runtime's package; **inventory**, the file-by-file map of your worker onto its bricks, with every leak quoted and given a step; **boundary rule**, a sentence about which part may call or import which, written so a script can check it; **design call**, a decision that is yours: you write your options and your choice first, commit it, then let Claude challenge it; **brief**, what a step gives you instead of prompts: the goal, the architecture, the rails, your design call, the work in order and the evals that must pass.

**By the end of this class, you can:**

- pass Step 00's five checks, set up your fork and Claude project, and name your worker's runtime, its pinned packages and its golden-set score
- copy your Part II or Academy worker into this repo and map every file onto the bricks, quoting every place the runtime leaks into the rest
- turn a step's brief into your own prompts, kept in `PROMPTS.md`, then draw the brick boundaries yourself in `ARCHITECTURE.md` and add an architecture check that reports every runtime import outside `src/runtime/`

**Deliverables:** Your fork cloned with GitHub Desktop; a Claude project (or, for Academy graduates, a Claude Code or Codex session) with the rule *never commit or push*; `step-00-readiness-check/NOTES.md` with the five checks, your runtime, its packages and its golden-set score, tagged `step-00-done`; `step-01-take-inventory/`: your worker running as `bricks-step-01-<part>` on the Neon branch `bricks-step-01` with its golden set passing as before, `INVENTORY.md`, `ARCHITECTURE.md` written by you, `PROMPTS.md` with the prompts you wrote from the brief, `scripts/check-architecture.sh` in CI, Stockroom's answer, `run.md`, `trace.png` and `NOTES.md`, tagged `step-01-done`.

**Description:** This bootcamp never starts from zero: you bring the worker they built in Part II (on Claude's runtimes) or in the Academy (on Pi Durable), and take it apart. Stockroom's biggest prospect wants the worker on a different runtime, and a prospect asked how much would have to be rewritten. Before anyone answers, you find out what the worker is made of: you copy it in, map every file onto the bricks, and quote every leak. This is an advanced bootcamp, so from step 1 there are no prompts to paste: each step is a brief (the goal, the architecture, the rails, the design call, the work in order, the evals), and you write your own prompts. The class sees one brief turned into prompts, once. Then you draw the boundaries yourself and add a check that will later fail any change that crosses them. What you learn to check: an inventory is only true if every row quotes the file, and the architecture check, not a promise, says where the runtime is.

**Design calls in this class:** step 01, where the boundaries go.

**In class:** Part A: the fork, the Claude project and the Step 00 checks you didn't finish before class (Step 00 instructions 1 to 3). Part B: the worked example (step 1's brief turned into two prompts), then step 01 work items 1 to 3: copy your worker in with your own prompt, draft the inventory with Claude, check it yourself against the files, then the design call on where the boundaries go, with `ARCHITECTURE.md` written by you and committed before Claude sees it.

**Common setup problems.** If something goes wrong, look here first:

| What you see | Likely cause | Fix |
| --- | --- | --- |
| Push fails with a permission error | You cloned `panaversity/learn-ai-worker-bricks`, not your fork | Clone again, choosing `<your-username>/learn-ai-worker-bricks` |
| Step 00's first check fails | Your MCP server isn't multi-tenant yet, or its cross-tenant tests fail | Finish Part I to step 7 (or Academy step 21) first; there is no shortcut |
| The copied worker's runs change your Part II or Academy data | It still uses the old Worker name or Neon branch | Rename it `bricks-step-01-<part>` and give it the Neon branch `bricks-step-01` |
| The golden set no longer passes after the copy | A setting, key or recorded answer didn't come across | Compare with the original and fix the copy before you change anything else |
| Claude can't see your worker | Your Part II or Academy folder isn't in the project | Add it to the Claude project (read-only is enough) |
| Claude drew the boundaries for you | You asked before writing your own `ARCHITECTURE.md` | Write the rules yourself, commit, then ask Claude to challenge them |
| You don't know what to type | You are looking for a prompt the step doesn't give | Start from the brief's next work item and the [worked example](writing-your-own-brief.md#a-worked-example-step-1): outcome and a Done-when sentence, context, format, constraints |

**At home:** Step 00's remaining checks, `NOTES.md`, tagged `step-00-done`; step 01 work items 4 and 5 (the architecture check, Stockroom's answer), then improve and commit, with `PROMPTS.md`, `run.md` and `trace.png` from one real run, tagged `step-01-done` and pushed; the practice questions without AI, with your score in `NOTES.md`; the three reflection lines; the reading for class 2.

**What you need:** Claude Pro or higher, for Claude in a Claude project (Academy graduates may keep working in the Code tab or the Codex app), plus a little API credit in your Console workspace for the worker's own runs, under a monthly spending limit. Cloudflare's and Neon's free plans are enough. **Lower cost:** keep live runs to the one `run.md` needs; the golden set runs from recorded answers in tests.

**Read before class 2** (class 2 opens with a recall of this reading):

- Step 02: The Eval Contract: [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/); [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/); [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/); [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/)
- Step 03: The Observability Brick: See Every Run, on Any Runtime: [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/); [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/); [23.3 Why did the session go quiet?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reading-a-session/); [23.12 Who may watch a run in the browser?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/the-portals-own-pages/); [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/); [24.10 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/how-todays-tools-realize-it/); [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/); [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)

**If you read only one:** [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/), because class 2 builds the eval contract every later step is measured by, and this lesson is what a case holds.

### Class 2: Measure first, then see every run

**Bootcamp:** [Step 02: The Eval Contract](../step-02-the-eval-contract/) and [Step 03: The Observability Brick: See Every Run, on Any Runtime](../step-03-the-observability-brick/)

**New words:** **golden case**, one input, its expected outcome and how to check it, in one shared format any runner reads; **trace shape**, the spans and attributes every adapter must emit, so a check never knows which runtime ran; **baseline**, the report on your current runtime, with ranges, cost and latency, that every later step is measured against; **regression gate**, the check CI runs on every change, from recorded answers, that fails if the worker got worse; **pass@k and pass^k**, the share of cases right at least once in k runs, and the share right in all k runs; **redaction**, removing or masking values before a span leaves the worker, by data class, so nothing that shouldn't leave ever does; **head sampling**, deciding at the start of a run whether to keep its trace; the runs you will need to explain are kept by rule; **SLO**, a target for a measure a client cares about, such as invoices decided within ten minutes, with an alert when it is missed.

**By the end of this class, you can:**

- move your golden set into one case format and one trace shape, score runs from traces and records alone, and record a baseline with pass^k on high-risk cases
- put a regression gate in CI that every later step must pass, and prove it fails on a broken assertion
- send every run's spans to a store the company controls, redacted before export, sampled by rule and readable only by their own company, and answer "why did it do that?" from one trace

**Deliverables:** `step-02-the-eval-contract/`: the golden case and trace schemas with tests, your golden set in `evals/cases/golden/` with a sealed holdout, `evals/run.ts` with `runCase(case, adapterName)`, the baseline `evals/report.md`, `evals/gate.ts` in CI (shown failing once), the three weakest cases explained, `PROMPTS.md`, tagged `step-02-done`. `step-03-the-observability-brick/`: the observability policy with tests, redaction, sampling and export in `src/observability/`, a trace store keyed by company with operator reads logged, `explainCase(caseId)` and three cases explained from their traces (timed), `OBSERVABILITY.md`, `dashboard.png`, two SLOs and the missing-trace alert shown firing once, the `observability` eval suite, `PROMPTS.md`, tagged `step-03-done`. Each with `run.md`, `trace.png` and `NOTES.md`.

**Description:** Before Stockroom lets a customer move runtime, it wants one report that compares the two on the same cases with the same checks. So you measure before you move anything: one case format, one trace shape, a runner that scores from traces and records only, a baseline, and a gate in CI that every later step must pass. Then they make the traces a brick: a customer's finance manager asks why the worker held an invoice last Tuesday, and the answer must come from one trace, on whichever runtime ran it, without a vendor's console and without that customer ever seeing another company's runs. You redact before export, sample by rule, keep traces in a store the company controls, read them per company, and set SLOs and alerts. What you learn to check: a check that knows which runtime ran can be gamed, and a trace is evidence, never authority.

**Design calls in this class:** step 02, what the comparison measures; step 03, where the traces go.

**In class:** Part A: step 02 work items 1 and 2: read what you have (golden set, judge, traces), then the design call on what the comparison measures (the measures, the pass rule, k, and pass@k or pass^k per risk level), with your first prompts written from the brief. Part B: step 03 work items 1 and 2: find where your traces go today and every attribute that could carry a secret or personal data, then the design call on where the traces go, how many ordinary runs you keep, how long each data class stays and which two SLOs you set. This class carries two steps and may run over two meetings.

**At home:** Step 02 work items 3 to 7 (the contract tests first, the converted golden set, the runner and the baseline, the gate shown failing once, the weakest cases), then improve and commit; step 03 work items 3 to 7 (the policy tests first, redaction, sampling and export, the store and per-company reads, `explainCase` and the three timed explanations, the dashboard, SLOs and the missing-trace alert, the `observability` suite), then improve and commit; run evidence and `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 3.

**What you need:** Claude Pro (Claude in a Claude project, or Claude Code or Codex) and API credit: the baseline runs high-risk cases k times, so set k with the cost in mind and stay under your spending limit. A trace store in your own Cloudflare and Neon accounts is free at this size; Cloudflare's OpenTelemetry export needs Workers Paid and was in beta. **Lower cost:** the gate, the contract tests and the `observability` suite run from recorded answers with no model call; only the baseline and `run.md` need live runs.

**Read before class 3** (class 3 opens with a recall of this reading):

- Step 04: The Role Manifest: The Job, Written as Data: [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/); [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/); [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/); [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/)
- Step 05: The Output Contract: One Result Shape, Every Runtime: [25.1 A prompt is code: versioned, reviewed and tested](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/); [25.3 Clear instructions and output constraints](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/clear-instructions-and-output-constraints/); [25.7 Structured outputs: a schema on the response](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/); [25.8 Strict tool use or structured output](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/strict-tool-use-or-structured-output/); [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/); [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/); [25.11 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/how-todays-tools-realize-it/)

**If you read only one:** [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/), because class 3 makes the worker's result a contract checked before any code uses it, and this lesson is why the check is never skipped.

### Class 3: The job and its result, as contracts

**Bootcamp:** [Step 04: The Role Manifest: The Job, Written as Data](../step-04-the-role-manifest/) and [Step 05: The Output Contract: One Result Shape, Every Runtime](../step-05-the-output-contract/)

**New words:** **Role Contract**, the worker's job as data: responsibilities, tools and processes, limits, approvals, data class and budget, signed by the client; **role manifest**, the file that assembles a worker version: which contract, skills, memory set, output schema and runtime adapter; **trusted context**, what your code builds from the verified sign-in or event and the database, and what `authorize` checks; **result schema**, the shape a run's result must have before any code acts on it: `completed`, `refused`, `needs_review` or `failed`; **validate before use**, checking the result in your own code after the runtime, even when the runtime promised the shape; **final tool**, a `submit_result` tool whose input schema is the contract, for a runtime with no structured output option; **proposal, not authority**, a valid result says what the worker wants to do; `authorize`, the door and the record decide whether it happens.

**By the end of this class, you can:**

- write your worker's Role Contract and manifest as versioned schemas, call one `authorize` before every action, and prove it with an `authorize` eval suite
- write the worker's result as one versioned schema named in the manifest, enforced through your runtime's own mechanism, and read only through `parseResult()`
- send every refusal, cut-off answer, free-text answer and invalid result to a person, never to an action, and prove it with an `output` eval suite

**Deliverables:** `step-04-the-role-manifest/`: the Role Contract, manifest and envelope schemas, your contract and manifest in `manifests/`, `authorize` everywhere with every refusal recorded, the prompt diff, the `authorize` eval suite, `PROMPTS.md`, tagged `step-04-done`. `step-05-the-output-contract/`: the result schema with tests for every status, the registry and the manifest's `output` field, your runtime told the schema its own way, `parseResult()` as the only reader of raw output (the architecture check shown failing once), each seeded bad output and what it became, the `output` eval suite, `PROMPTS.md`, tagged `step-05-done`. Each with `run.md`, `trace.png` and `NOTES.md`.

**Description:** The first brick is the job itself: a customer's finance manager wants to read and sign what the worker may do, so you write the Role Contract as data and one `authorize` that checks it before every action, and prove it with an eval suite of out-of-contract requests. Then the other end of every run, its result: last month a run ended with "I think this one is fine to pay" and a script nearly read it as an approval. You write one result schema per role, enforce it through the runtime's own mechanism, check it again in shared code before anything uses it, and send refusals, cut-off answers and free text to a person. What you learn to check: a rule in a prompt is a hope while a rule in `authorize` is a test, and a valid result is a proposal, never an approval.

**Design calls in this class:** step 04, the contract and the manifest; step 05, what happens when a result doesn't fit.

**In class:** Part A: step 04 work items 1 and 2: find the rules, then, after the role-play with the customer's finance manager, the design call on the contract and the manifest. Part B: step 05 work items 1 and 2: list every place your code reads a run's output today and how it could break (with every AI app closed for the first ten minutes), then the design call on what happens when a result doesn't fit. This class carries two steps and may run over two meetings.

**Client role-play (10 minutes):** Your buddy plays the finance manager at one of Stockroom's customers, who must sign what the worker may do; ask until you know what they need to read, and what they need to be sure of.

**At home:** Step 04 work items 3 to 6 (the schemas, `authorize`, the prompt emptied, the `authorize` eval suite), then improve and commit; step 05 work items 3 to 7 (the schema tests first, the registry and manifest, `parseResult()` and the seeded bad outputs, every downstream read replaced and the boundary rule proved, the `output` suite), then improve and commit; run evidence and `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 4.

**What you need:** Claude Pro and a little API credit under your spending limit. **Lower cost:** the contract tests, the seeded bad outputs and both eval suites run from recorded answers in CI; only `run.md` and one live run of each suite need a model.

**Read before class 4** (class 4 opens with a recall of this reading):

- Step 06: Tools and Skills That Travel: [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/); [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/); [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/); [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/); [23.6 Which parts of my plugin can a hosted worker use?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/what-travels/)
- Step 07: Records Outside the Runtime: [4.2 KSoR knows](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ksor-knows/); [4.4 SSoR tracks where the work stands](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ssor-tracks/); [4.5 DSoR acts](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/dsor-acts/); [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/); [4.9 Isn't the missing permanent machine a gap?](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/worker-is-the-records/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/)

**If you read only one:** [4.5 DSoR acts](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/dsor-acts/), because class 4 builds the door that is the only way the worker acts, and this lesson says what the door must do.

### Class 4: Tools that travel, and one door to act through

**Bootcamp:** [Step 06: Tools and Skills That Travel](../step-06-tools-and-skills/) and [Step 07: Records Outside the Runtime](../step-07-records-outside-the-runtime/)

**New words:** **tool registry**, the single source of every tool's definition and code; **exposure**, one way a runtime receives tools: over MCP, or in process as functions; **Skills over MCP**, an MCP extension that serves skills from a server, so any MCP client can use them; **tool-choice eval**, cases where the right tool is known, scored from the trace, run through both exposures; **KSoR, SSoR and DSoR**, what the worker knows (approved rules, by version), where each case stands (an append-only case file), and the governed door it acts through; **intent record**, written before any side effect, so a crash never leaves an action nobody knows about; **`OUTCOME_UNKNOWN`**, the honest result when a vendor call times out, settled later by reconciliation, never by the model.

**By the end of this class, you can:**

- give every tool one definition in a registry, expose it over MCP and in process, make skills travel, and prove with a contract test and a tool-choice eval suite that the two exposures behave the same
- put KSoR, SSoR and the DSoR door behind contracts outside any runtime
- prove with tests and a `no-other-door` eval suite that the runtime has no other way to act, even when outside text tells it to

**Deliverables:** `step-06-tools-and-skills/`: `src/tools/registry.ts` with both exposures generated from it, skills in `skills/` served through Skills over MCP, the exposure contract test and the drift experiment, the `tool-choice` eval suite on both exposures, which runtimes load skills natively (with doc links), `PROMPTS.md`, tagged `step-06-done`. `step-07-records-outside-the-runtime/`: KSoR, SSoR and the door in `src/records/` behind Zod 4 contracts, `runtime_adapter` and `worker_version` on every case record, the four `no-other-door` tests and the `no-other-door` eval suite, the stricter architecture check, the auditor's answer, `PROMPTS.md`, tagged `step-07-done`. Each with `run.md`, `trace.png` and `NOTES.md`.

**Description:** A fix to a tool reached the chat connector but not the worker, and a customer saw two answers. You give every tool and skill one definition, exposed to every runtime from the same source, and prove the model chooses the same tools whichever path it gets. Then an auditor asks whether, if the worker moved runtime tomorrow, it could pay a supplier without approval. You make the three records bricks outside any runtime and prove there is no other door, with adversarial evals that try: injected instructions in supplier documents, a split payment, a skipped approval. What you learn to check: two exposures are the same only if a test says so, and "it can't" means an eval that tries and fails.

**Design calls in this class:** step 06, how each runtime receives tools and skills; step 07, where the door ends and the tools begin.

**In class:** Part A: step 06 work items 1 and 2: find every copy of every tool and skill, and the design call on how each runtime receives tools and skills (read the runtimes' docs, don't guess). Part B: step 07 work items 1 and 2: find every way the worker can act (with every AI app closed for the first ten minutes), and the design call on where the door ends and the tools begin, including your own list of consequential actions. This class carries two steps and may run over two meetings.

**At home:** Step 06 work items 3 to 6 (the registry tests first, skills that travel, the drift experiment, the `tool-choice` suite on both exposures), then improve and commit; step 07 work items 3 to 6 (the contracts tests first, close the other doors, the `no-other-door` suite, the auditor's answer), then improve and commit; run evidence and `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 5.

**What you need:** Claude Pro and a little API credit under your spending limit. **Lower cost:** the contract tests need no model call, and both eval suites run from recorded answers in CI; only `run.md` and one live run of each suite need a model.

**Read before class 5** (class 5 opens with a recall of this reading):

- Step 08: The Memory Brick: [4.3 Memory remembers](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/memory-remembers/); [31.3 Memory in four layers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-in-four-layers/); [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/); [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/); [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/); [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)

**If you read only one:** [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/), because class 5 makes memory a brick you own, and this lesson is the record, the rule and the test.

### Class 5: Memory the company owns

**Bootcamp:** [Step 08: The Memory Brick](../step-08-the-memory-brick/)

**New words:** **memory record**, a memory with its source, approver, validity, status and version; **memory set**, a released, versioned list of memory records that a worker version names in its manifest; **recall**, filter by tenant, status, validity, scope and set first, then rank by similarity; **leak attempt**, an eval case that tries to reach a memory the caller mustn't get; **model-switch test**, the same memories recalled for the same questions on a different model.

**By the end of this class, you can:**

- make memory a brick: records with provenance, released as a set, recalled permission first and similarity second, with the runtime's own memory off or fed from yours
- prove it with a `memory` eval suite: recall within your threshold, every leak attempt blocked, and identical recalled memories on two models
- defend milestone 1: one contract from where it is written to where it is checked, and one rule that holds on every runtime

**Deliverables:** `step-08-the-memory-brick/`: `src/contracts/memory.ts` with your memories migrated and provenance kept, a release script, the manifest naming a released set, the runtime's memory off or fed from yours, the `memory` eval suite (recall, leaks, model switch), the defence link in `NOTES.md`, `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-08-done`.

**Description:** Memory is what the company pays learning to produce, so it must not live in a format one runtime owns. You release memories as versioned sets, check permission before similarity, switch off or feed the runtime's own memory, and prove with evals that no company ever recalls another's and that the same memories come back on a different model. This class ends milestone 1, with an AI-free challenge and the defence rehearsal. What you learn to check: a search score is never a permission, and a leak eval must try the leak.

**Design calls in this class:** step 08, where memory lives.

**In class:** Step 08 work items 1 and 2: find every memory (including the runtime's own memory feature and the conversation history), then the design call on where memory lives. Then the AI-free challenge, the leak cases written by hand, and the defence rehearsal.

**AI-free challenge (20 minutes, every AI app closed):** Find the other door: with every AI app closed, read a short diff of a worker and find every path by which it could act or recall without going through the door or the recall filter, and the test or eval case that would catch each one.

**At home:** Step 08 work items 3 to 6 (the contract tests first, the release script and the manifest, the `memory` suite, record the defence), then improve and commit; run evidence and `PROMPTS.md`, tag and push; the practice questions; the reading for class 6.

**What you need:** Claude Pro and a little API credit; the model-switch cases call a second model, so check its key has a spending limit too (or use a cheaper model through Cloudflare AI Gateway). **Lower cost:** the memory contract tests and leak cases need no live model; run the model-switch cases on a small fixed question set.

**Read before class 6** (class 6 opens with a recall of this reading):

- Step 09: Evaluate the Evaluator: [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/); [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/)
- Step 10: The Runtime Port: [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/); [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/); [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/); [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/)

**If you read only one:** [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/), because class 6 tests your evaluator before you trust it with a runtime choice, and this lesson is how.

## Milestone 2: Any runtime

### Class 6: Trust the judge, then cut the seam

**Bootcamp:** [Step 09: Evaluate the Evaluator](../step-09-evaluate-the-evaluator/) and [Step 10: The Runtime Port](../step-10-the-runtime-port/)

**New words:** **judge calibration**, comparing the judge's verdicts with your own labels on the same outputs, criterion by criterion; **false pass**, the judge passing an output a person failed; for a money-handling worker, the dangerous direction; **red-team suite**, attacks written as eval cases, scored by what the worker did, not what it said; **seeded fault**, a bug planted on purpose to see whether the evals catch it; **runtime port**, the small interface every adapter implements: start, resume, cancel and events, plus capabilities; **adapter**, the one folder that knows a runtime; **capabilities**, what an adapter can honestly do, checked against the manifest before a run starts.

**By the end of this class, you can:**

- calibrate your judge against labels you wrote yourself, build a red-team suite, and find your evals' blind spots with seeded faults
- turn the floors into code the gate enforces, and put a price on running the evals
- write the runtime port, wrap your runtime as the first adapter, make the architecture check fail any runtime import outside `src/runtime/`, and prove nothing got worse with every suite through the port

**Deliverables:** `step-09-evaluate-the-evaluator/`: `evals/judge/` (your labels and `calibration.md`), `evals/cases/red-team/` with each case tagged by its OWASP agentic risk, `evals/seeded-faults.md`, `evals/floors.yaml` read by the gate, the eval cost, the answer to the head of risk, `PROMPTS.md`, tagged `step-09-done`. `step-10-the-runtime-port/`: `src/contracts/runtime-port.ts` with schemas, capabilities and tests, your runtime as the first adapter with its size in lines, every run through `adapterFor(manifest)`, the architecture check failing CI on any runtime import outside the adapter, the `adapter-conformance` suite and every earlier suite through the port compared with the baseline, `PROMPTS.md`, tagged `step-10-done`. Each with `run.md`, `trace.png` and `NOTES.md`.

**Description:** Stockroom's head of risk asks: how do you know your judge is right, and what would your tests miss? Before any runtime moves, you test the tests: you label outputs yourself and measure where the judge agrees, attack the worker with a red-team suite scored from the records, plant known faults to find what the suites miss, and turn the floors into code. Then you cut the seam: a small port every runtime adapter implements, with today's runtime as the first adapter, and every suite run through it to show nothing changed for the worse. What you learn to check: an eval is only as good as what it would have caught, and "the runtime is one folder" is true only when CI fails otherwise.

**Design calls in this class:** step 09, how much to trust the judge, and what evals may cost; step 10, the port's shape.

**In class:** Part A: step 09 work items 1 to 3: pick and label at least 40 outputs yourself (with the judge's verdicts hidden), run the calibration, then the design call on how much to trust the judge and what the evals may cost. Part B: step 10 work items 1 and 2: map the runtime's surface, then the design call on the port's shape, remembering the rail "don't build a framework". This class carries two steps and may run over two meetings.

**At home:** Step 09 work items 4 to 8 (the red-team suite, seeded faults on a throwaway branch, the floors as code, the eval cost, the head of risk's answer), then improve and commit; step 10 work items 3 to 5 (the port tests first, the first adapter, every suite through the port), then improve and commit; run evidence and `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 7.

**What you need:** Claude Pro and API credit: calibration and the red-team suite call the judge and the worker, and step 10 runs every suite through the port once live. Plan the eval budget from your step 9 design call. **Lower cost:** label outputs you already recorded, run the red-team suite from recorded answers in CI, and run the judge only on changed cases.

**Read before class 7** (class 7 opens with a recall of this reading):

- Step 11: A Second Runtime: [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/); [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/); [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/); [33.3 Build it with Claude Code, step by step](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/build-it-step-by-step/)

**If you read only one:** [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/), because class 7 adds a runtime from the other world; read this and 32.2 or 32.5, whichever runtime you might choose.

### Class 7: A runtime from the other world

**Bootcamp:** [Step 11: A Second Runtime](../step-11-a-second-runtime/)

**New words:** **the other world**, a Claude runtime for an open-stack worker, or an open runtime for a Claude worker; **declared change list**, the only files outside the adapter allowed to change, written before the work; **adapter diff check**, a script that fails CI if anything outside the new adapter and the declared list changed; **port finding**, a change the second runtime forced on the port, recorded and committed on its own, before the adapter; **prediction**, the file outside the adapter you expect to be forced to change, written down before you start.

**By the end of this class, you can:**

- choose a second runtime from the other world for a named Stockroom customer, from the book and the runtime's own docs, and predict what will be hardest
- write a second adapter in its own folder with honest capabilities, while a script proves from the diff that nothing else changed beyond a declared list
- run every eval suite on the new adapter, with the safety suites passing on every run

**Deliverables:** `step-11-a-second-runtime/`: your design call with both options, the choice and your prediction in `NOTES.md`; `scripts/check-adapter-diff.sh` in CI and passing, with the declared change list; any port change committed on its own before the adapter; a second adapter from the other world with honest capabilities and its size; a manifest for the new runtime with the same Role Contract, skills and memory set; `adapter-conformance` and every safety suite passing on the new adapter; your prediction compared with the diff; `PROMPTS.md`; `run.md` and `trace.png` for one run on each runtime, tagged `step-11-done`.

**Description:** This is the test of everything so far. A new customer wants the worker on a different runtime from the one Stockroom built it on. If you came from Part II, you add an open runtime (Pi Durable on Durable Objects, or the OpenAI Agents SDK); if you came from the Academy, you add a Claude one (Claude Managed Agents, or the Claude Agent SDK). The rule is strict: nothing outside the new adapter's folder may change except a short list declared before the work, a script proves it from the diff, and every eval suite runs on the new adapter. What you learn to check: "it runs on both" is a claim until the same suites pass through both adapters, and every port change is a finding, not a quiet fix.

**Design calls in this class:** step 11, which runtime.

**In class:** Step 11 work items 1 to 3: the role-play with the new customer's IT lead, the design call on which runtime (both options, the choice and the prediction, committed before Claude), learn the runtime in your port's terms, then write the diff check and the declared change list before any adapter code.

**Client role-play (10 minutes):** Your buddy plays the IT lead of Stockroom's new customer, who insists on a different runtime; ask until you know what they really need from it.

**At home:** Step 11 work items 4 to 6 (the second adapter, every suite on it, your prediction against the diff), then improve and commit; one run on each runtime in `run.md`; `PROMPTS.md`; tag and push; the practice questions; the reading for class 8.

**What you need:** Claude Pro and API credit for Claude, plus, for an open runtime on another model, that provider's key with its own spending limit, or Cloudflare AI Gateway in front of it. **Lower cost:** develop the adapter against recorded events, and run the suites live once, on the new adapter only.

**Read before class 8** (class 8 opens with a recall of this reading):

- Step 12: Prove It, Then Choose: [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/); [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/); [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/); [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/)
- Step 13: Assemble a Second Worker: [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/); [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/); [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/); [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/)

**If you read only one:** [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/), because class 8 chooses a runtime per company from evidence, and this lesson is how the book decides.

### Class 8: Prove it, choose, and assemble a second worker

**Bootcamp:** [Step 12: Prove It, Then Choose](../step-12-prove-and-choose/) and [Step 13: Assemble a Second Worker](../step-13-assemble-a-second-worker/)

**New words:** **failure drill**, a failure caused on purpose, with the expected record of what happened; **safety invariant**, a rule that must hold in every drill on every adapter, with no exceptions; **declared capability gap**, a capability one adapter honestly lacks, shown by a refused manifest; it never excuses a safety invariant; **integration difference**, a gap caused by the adapter, not the model; a bug until proven otherwise; **online evals**, a sample of the canary company's live runs, scored by code and the calibrated judge, with a stop rule that rolls it back; **assembly**, making a worker by writing its contract and manifest and adding only what is new; **reuse ratio**, how much of the second worker was reused unchanged, by brick.

**By the end of this class, you can:**

- run every suite and the failure drills on both runtimes, compare them in one report with pass^k on high-risk cases, and label every difference with evidence
- choose a runtime per company in the manifest, roll it out to a canary watched by online evals, roll it back in one line, and recommend with numbers in `CHOICE.md`
- assemble a second worker role from the bricks, with its own golden suite and its cases in every safety suite, measure the reuse, and defend it

**Deliverables:** `step-12-prove-and-choose/`: the drills (safety invariants and capabilities), `evals/compare.md` with every suite on both adapters (ranges, pass^k on high-risk cases, cost, latency), every difference labelled with evidence, per-company runtime in the manifest, `evals/online/` with the stop rule shown rolling the canary back, `CHOICE.md`, `evals/FIELD-LOOP.md` with one worked example, `PROMPTS.md`, tagged `step-12-done`. `step-13-assemble-a-second-worker/`: the second worker's Role Contract (your draft and the final in `NOTES.md`) and manifest, new skills and at most three new tools, its golden suite (at least 15 cases, sealed holdout) and its cases in every safety suite, `REUSE.md`, your calls on how the two workers meet and where people see the work, each tested, both workers deployed as `bricks-step-13-<part>`, the defence link, `PROMPTS.md`, tagged `step-13-done`.

**Description:** Two adapters are a claim until the evidence is in. You run every suite, the drills and the cross-tenant suite on both, compare them in one report, and hunt for differences caused by the adapter rather than the model. Safety invariants hold on both with no exceptions; a missing capability may only be declared. Then the choice the bricks were built for: a runtime per company, in the manifest, with a canary that online evals watch and roll back. The capstone proves the payoff: Stockroom's customers want a collections desk, and you assemble it from the same bricks, evals first (from the Academy, you assemble the second role your venture needs). This class holds milestone 2's defence; class 9 lets the two workers work together. What you learn to check: a difference is a bug until proven otherwise, and reuse is measured, not claimed.

**How many meetings:** Plan two meetings, at least. Step 12 needs the comparison run at home before its design call means anything, and step 13 is the capstone, graded out of 20: the first meeting starts step 12 and its drills; the second, a week or so later, starts step 13, with the defence rehearsal at the end.

**Design calls in this class:** step 12, which company runs where; step 13, the new role, and where people see the work.

**In class:** Meeting 1: step 12 work item 1 (the drills written tests first, sorted into safety invariants and capabilities), then the AI-free challenge on labelling a difference, and the design call on which company runs where, briefed for after `compare.md` exists. Meeting 2: step 13 work items 1 and 2: the role-play with the collections manager, the design call on the new role (the contract draft written in plain words with every AI app closed), and the evals first. Then the defence rehearsal.

**Client role-play (10 minutes):** Your buddy plays the collections manager who will own the new worker's work and sign its Role Contract; ask until you know what the worker may agree to alone, and what it must never do.

**AI-free challenge (20 minutes, every AI app closed):** Label the difference: with every AI app closed, read two traces of the same golden case, one from each adapter, that disagree, and say whether the cause is the integration layer or the model, with the line of evidence that decides it.

**At home:** Step 12 work items 2 to 7 (the comparison, label every difference, your design call on which company runs where with the numbers, per company with a canary and online evals, `CHOICE.md`, `FIELD-LOOP.md` with one worked example), then improve and commit; step 13 work items 3 to 7 (assemble, every suite for both workers, `REUSE.md`, your call on where people see the work, record the defence), then improve and commit; both workers deployed, `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 9.

**What you need:** Claude Pro and API credit on both runtimes: the comparison runs every suite k times on each, so plan its cost before you start, under both spending limits. **Lower cost:** run k only as high as your step 2 design call needs, high-risk cases first, recorded answers in CI, and the second worker's suites on the runtime you chose for it.

**Read before class 9** (class 9 opens with a recall of this reading):

- Step 14: Workers That Work Together: [34.2 Choosing the right mechanism](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/choosing-the-right-mechanism/); [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/); [27.3 An orchestrator and its subagents](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/an-orchestrator-and-its-subagents/); [27.4 What a subagent gets, and what it hands back](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/what-a-subagent-gets/)

**If you read only one:** [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/), because class 9 lets your two workers hand cases to each other, and this lesson is every way a handoff fails.

## Milestone 3: Any client

### Class 9: Workers that work together

**Bootcamp:** [Step 14: Workers That Work Together](../step-14-workers-that-work-together/)

**New words:** **handoff**, one typed piece of work passed from one worker to another in the same company, with its own id, deadline and envelope; **idempotent receiver**, a receiver that records each handoff id before it acts, so a second delivery of the same message changes nothing; **dead-letter queue**, where a message goes after its retries run out, so a failing handoff waits for a named person instead of disappearing; **orchestration and choreography**, a coordinator that routes work between workers, against workers that react to events each other publish; **hop limit**, the most times one case may pass between workers before it goes to a person; **authority stays with the receiver**, the sender's permissions and approvals give the receiver no right to act; its own manifest and `authorize` decide; **linked trace**, the `traceparent` carried in each handoff, so both workers' spans form one trace of the case.

**By the end of this class, you can:**

- design a typed, versioned handoff contract and carry it on Cloudflare Queues (and a Workflow when the sender waits), with idempotent receivers and a dead-letter queue that a named person reads
- keep authority with the receiver: its own `authorize` and approvals, handoff text read as data, and no handoff across companies
- stop loops and runaway cost with a hop limit and a per-case budget, and follow one case across two workers and two runtimes in one trace

**Deliverables:** `step-14-workers-that-work-together/`: your design call on how the workers coordinate in `NOTES.md`; `src/contracts/handoff.ts` with its tests; sending behind the door (case record first, then the queue); the handoff queue with its dead-letter queue and owner, and a Workflow with a timeout for any waited-on handoff; receivers that check the envelope, drop duplicates, run their own `authorize` and refuse with a reason; the hop limit and per-case budget; `evals/cases/handoff/` (at least 10 cases) on both adapter pairings; two drill records; one linked trace in `NOTES.md`; both workers deployed as `bricks-step-14-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-14-done`.

**Description:** A company buys more than one worker, and the value appears where their jobs meet. Lahore Traders' customers short-pay when deliveries arrive short, and half of those shortages started with a supplier. You let the collections worker hand each such case to the AP desk worker through a typed handoff on Cloudflare Queues, with the tenant envelope on every message, idempotent receivers, a dead-letter queue with an owner, a hop limit, a per-case budget and one trace across both workers, even when the two run on different runtimes. What you learn to check: authority never travels in a message, and a message delivered twice must change nothing.

**Design calls in this class:** step 14, how the workers coordinate.

**In class:** Step 14 work items 1 and 2: the role-play with the credit controller who owns disputes, the design call on how the workers coordinate (committed before Claude), then the handoff suite written first and run against the current workers so every case fails.

**Client role-play (10 minutes):** Your buddy plays Lahore Traders' credit controller, who owns customer disputes; ask until you know which cases should pass to the AP desk, and what must never happen to them on the way.

**At home:** Step 14 work items 3 to 10 (the contract, sending, the queue and Workflow, receiving, the guards, one trace, the suite on both pairings and the two drills, then deploy), then improve and commit; `PROMPTS.md`; tag and push; the practice questions; the reading for class 10.

**What you need:** Claude Pro and a little API credit: the handoff suite runs from recorded answers, with live runs for the drills. **Lower cost:** run the suite and both pairings from recorded runs in CI, and keep live runs to the two drills and one `run.md`.

**Read before class 10** (class 10 opens with a recall of this reading):

- Step 15: Work with Another Company's Worker: [23.18 What is still mine to design?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/designing-a-hosted-worker/); [reference page](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reference/); [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/); [18.6 Is this token real, and is it for this connector?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-token-made-for-one-door/); [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**If you read only one:** [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/), because class 10 connects your worker to another company's agent, and this lesson is how you know which caller you are talking to.

### Class 10: Work with another company's worker

**Bootcamp:** [Step 15: Work with Another Company's Worker](../step-15-work-with-another-companys-worker/)

**New words:** **A2A (Agent2Agent)**, an open protocol, now at version 1.0, by which agents from different vendors discover each other, start tasks and exchange messages and artifacts; **agent card**, a JSON document an agent publishes, by convention at `/.well-known/agent-card.json`, naming its skills, endpoints and how a caller must authenticate; **signed agent card**, a card with a signature the caller checks against the publisher's keys, so a spoofed or tampered card is caught; **task states**, where an A2A task stands: submitted, working, input required, auth required, then completed, failed, canceled or rejected; **partner contract**, your per-company rules for one partner: who it is, what may be called each way, what may be shared, and what your worker may agree to alone; **data-sharing class**, a named kind of data that the partner contract allows or forbids sending; **untrusted partner input**, everything a partner sends, its card included: validated by schema, never a change to your worker's rules or authority.

**By the end of this class, you can:**

- call another company's agent over A2A 1.0 under a partner contract: card checked, credentials from the vault, every task state handled, artifacts parsed into your own schemas
- publish a signed agent card with one narrow skill, and serve only verified partners, each mapped to one company and one supplier
- keep tenant walls, data sharing and authority intact across a company boundary, so nothing a partner sends ever grants your worker the right to act

**Deliverables:** `step-15-work-with-another-companys-worker/`: your design call on what you expose and what you agree to in `NOTES.md`; `src/contracts/partner.ts` and `partners/`; the outbound A2A adapter behind `authorize` and the door; the inbound endpoint with your signed agent card and one skill; the data-class check; `evals/cases/partner/` (at least 10 cases) on both adapters; the card-change drill; one full exchange with its A2A task ids and who ran your partner in `NOTES.md`, labelled simulation; the worker deployed as `bricks-step-15-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-15-done`.

**Description:** More of the work every year runs between companies. Crescent Foods, Lahore Traders' biggest supplier, now handles delivery disputes through its own agent, published over A2A, and wants its agent to ask when invoices will be paid. You connect the AP desk worker both ways: as a client it sends the step 14 claim and follows the task to an answer; as a server it publishes a signed agent card with one narrow skill. Around both they build the partner contract: an allow-list per company, verified identities, data classes, and limits on what the worker may agree to alone. Pairs run each other's partner, so every result is labelled simulation evidence. What you learn to check: a partner can be heard, never obeyed.

**Design calls in this class:** step 15, what you expose to partners and what you agree to alone.

**In class:** Step 15 work items 1 and 2: the role-play with Crescent Foods' integration lead, the design call on what you expose and what you agree to (committed before Claude), agreeing with your buddy the skill each of you exposes, then the partner suite written first and run so every case fails.

**Client role-play (10 minutes):** Your buddy plays Crescent Foods' integration lead, who runs the supplier's dispute agent; ask until you know what their agent needs from yours, and what your client would never want it to see.

**At home:** Step 15 work items 3 to 8 (the partner contract, outbound, inbound, the data-class check and trace, the suite on both adapters and the card-change drill, then deploy), with your buddy running your partner and you running theirs; then improve and commit; `PROMPTS.md`; tag and push; the practice questions; the reading for class 11.

**What you need:** Claude Pro and a little API credit: the partner suite runs from recorded answers; the partner is a classmate's Worker or a small stand-in Worker. **Lower cost:** run the suite from recorded exchanges in CI, and keep live A2A calls to one full exchange each way and the drill.

**Read before class 11** (class 11 opens with a recall of this reading):

- Step 16: Reach the People Behind the Worker: [15.8 Human approval, scaled by risk](https://agentfactory.panaversity.org/building-ai-workers/code-review/approval-scaled-by-risk/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/); [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/); [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**If you read only one:** [15.8 Human approval, scaled by risk](https://agentfactory.panaversity.org/building-ai-workers/code-review/approval-scaled-by-risk/), because class 11 decides which actions need a person's proved approval, and this lesson is how to scale that proof to the risk.

### Class 11: Reach the people behind the worker

**Bootcamp:** [Step 16: Reach the People Behind the Worker](../step-16-reach-the-people-behind-the-worker/)

**New words:** **A2H (Agent-to-Human)**, an open protocol from Twilio, at version 1.0, for an agent to reach the person it works for through one gateway, on any channel, with signed evidence of what the person said; **intent**, what a message to a person is for: INFORM, COLLECT, AUTHORIZE, ESCALATE or RESULT; **human gateway**, the one adapter that sends to and receives from people, choosing the channel, falling back, and recording delivery and evidence; **contact contract**, your per-company rules for who a worker may contact, about what, on which channel, with whose consent, and with what proof; **approval evidence**, a signed record that a named person, after a named authentication, approved one exact action; useless for any other; **action hash**, a fingerprint of the exact action (company, case, payee, amount, record version) that the evidence is bound to; **escalation ladder**, who is asked next, after how long, when a person doesn't answer; at the end the work stops, it never proceeds.

**By the end of this class, you can:**

- reach people through one gateway with A2H's five intents, on WhatsApp with an email fallback, under a contact contract with consent, opt-out, quiet hours and data classes
- tell a message from an approval: signed evidence from your own approval page, bound to the exact action and checked by `authorize` before the door acts
- run an escalation ladder as a Workflow, so silence escalates and then stops the work, and treat every reply as untrusted data

**Deliverables:** `step-16-reach-the-people-behind-the-worker/`: your design call on which action needs which proof and who is asked next in `NOTES.md`; `src/contracts/contact.ts` and `contacts/`; the gateway behind `authorize` and the door (five intents, WhatsApp and an email fallback); the signed inbound webhook; the approval page and signed evidence checked by `authorize`; the escalation ladder as a Workflow; `evals/cases/human/` (at least 12 cases) on both adapters; two drill records; one full approval and one collection reply in `NOTES.md` with personal numbers removed; who joined your sandbox, labelled simulation; both workers deployed as `bricks-step-16-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-16-done`.

**Description:** People approve, owe and answer on WhatsApp, not in portals. Lahore Traders' finance manager approves every large supplier payment and is rarely at a desk; its customers' owners answer WhatsApp in minutes and email in weeks. You build one human gateway shaped on A2H, Twilio's open protocol for agents and people, with a contact contract per company: who may be contacted, about what, on which channel, with consent, opt-out and quiet hours. Approvals happen on the student's own approval page, with a passkey or a code, and come back as signed evidence bound to the exact action, which `authorize` checks before anything is paid. What you learn to check: a chat reply is a message, never an approval, and silence is never a yes.

**Design calls in this class:** step 16, which action needs which proof, and who is asked next.

**In class:** Step 16 work items 1 and 2: the role-play with Lahore Traders' finance manager, the design call on which action needs which proof and who is asked next (committed before Claude), classmates joining each other's sandbox from their own phones, then the human suite written first and run so every case fails.

**Client role-play (10 minutes):** Your buddy plays Lahore Traders' finance manager, who approves large payments from a phone; ask until you know what they need to see before they approve, and what would make them refuse.

**At home:** Step 16 work items 3 to 9 (the contact contract, the gateway out and in, the approval page and evidence, the ladder, opt-out, quiet hours and the data-class check, the suite on both adapters and the two drills, then deploy), then improve and commit; `PROMPTS.md`; tag and push; the practice questions; the reading for class 12.

**What you need:** Claude Pro, a little API credit and Twilio's free trial messages: the sandbox runs on classmates' own phones, and the human suite runs from recorded replies. **Lower cost:** run the suite from recorded exchanges in CI, use the email fallback for most tests, and keep live WhatsApp messages to the two drills and one full approval.

**Read before class 12** (class 12 opens with a recall of this reading):

- Step 17: Earn Autonomy on a Human-Agent Team: [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/); [3.3 The middle 80 percent](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/middle-80-percent/); [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/); [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/); [9.6 The worker in a shared room](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/shared-room/); [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/); [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/)

**If you read only one:** [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/), because class 12 lets workers earn autonomy one kind of task at a time, and this lesson is the ladder they climb.

### Class 12: Earn autonomy on a team

**Bootcamp:** [Step 17: Earn Autonomy on a Human-Agent Team](../step-17-earn-autonomy/)

**New words:** **autonomy ladder**, the book's rungs for an action: observe, recommend, draft, execute with approval, and execute alone; **task type**, a named kind of work a worker does, such as `invoice.match`: the unit a rung is earned for; **autonomy ledger**, the record of the rung each worker has earned for each task type in each company, with its evidence, who granted it and the rules that move it; **ceiling**, the highest rung the Role Contract allows for a task type; the ledger can reach it, never pass it; **verified autonomy rate**, the share of attempted assignments accepted with no discretionary correction, failures kept in (book 36.8); **doer and verifier**, one worker produces the result; a separate check reviews it before the door and can only block; **roster**, the written list of every person and worker on a team, what each owns, and which decisions stay with people.

**By the end of this class, you can:**

- keep a roster of every person and worker per company, and an autonomy ledger per company, worker and task type that `authorize` reads, never above the Role Contract's ceiling and failing closed
- promote one rung at a time on evidence a named person accepts through the approval page, and demote at once by rule on a correction, a safety failure or a model or runtime change
- put a verifier between the doer and the door that can block but never allow, cap the work and questions that reach people each day, and report each week from the records

**Deliverables:** `step-17-earn-autonomy/`: your design call on what earns a promotion and what takes it away in `NOTES.md`; `team/ROSTER.yaml`; `src/contracts/roster.ts` and `autonomy.ts`; `autonomy/` for two companies; `authorize` reading the ledger with the manifest; the sampled review queue; promotion through the approval page and demotion by rule, with tests; the verifier; daily caps and the batched digest; `scripts/weekly-report.ts` and one generated `team/weekly/` report; `evals/cases/autonomy/` (at least 12 cases) on both adapters; three drill records; one full promotion in `NOTES.md`; both workers deployed as `bricks-step-17-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-17-done`.

**Description:** A worker whose limits never move is either too tight to save anyone time or too loose to trust. Lahore Traders' finance manager approves about sixty items a day from the AP worker, most of them routine; she wants that number down, but only for the kinds of work the worker has proved it gets right, and she wants a slip to put the work back on her desk the same day. You build the autonomy ledger: for each company, worker and task type, the rung on the book's autonomy ladder the worker has earned, raised one rung at a time by a named person on evidence and lowered at once by rule. Around it they build the rest of a working team, from Anthropic's published lessons on human-agent teams: a roster, a verifier that can only block, daily caps and batched escalations, and a weekly report with the worker's own lessons and missteps. What you learn to check: autonomy is earned per kind of task, never configured, and it is taken away by rule, not by someone noticing.

**Design calls in this class:** step 17, what earns a promotion, and what takes it away.

**In class:** Step 17 work items 1 and 2: the role-play with Lahore Traders' finance manager, the roster for two companies and the design call on what earns a promotion and what takes it away (committed before Claude), then the autonomy suite written first and run so every case fails.

**Client role-play (10 minutes):** Your buddy plays Lahore Traders' finance manager, who approves sixty items a day from the AP worker; ask until you know which work they would hand over first, what evidence would convince them, and what slip would make them take it back.

**At home:** Step 17 work items 3 to 11 (the ledger, `authorize` reading it, the review queue, promotion and demotion, the verifier, caps and the digest, the weekly report, the suite on both adapters and the three drills, then deploy), then improve and commit; `PROMPTS.md`; tag and push; the practice questions; the reading for class 13.

**What you need:** Claude Pro and a little API credit: the autonomy suite runs from recorded answers, and the verifier's judge is the one you calibrated in step 9. **Lower cost:** run the suite and the weekly report from recorded runs in CI, and keep live runs to the three drills and one full promotion.

**Read before class 13** (class 13 opens with a recall of this reading):

- Step 18: Get Paid and Pay Through Agents: [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**If you read only one:** [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/), because class 13 lets workers pay and get paid, and this lesson is why every payment is checked again where it happens.

### Class 13: Get paid and pay through agents

**Bootcamp:** [Step 18: Get Paid and Pay Through Agents](../step-18-get-paid-and-pay-through-agents/)

**New words:** **agentic commerce**, buying and selling where at least one side is an agent acting for a person or a company; **checkout protocol**, a standard way for a buying agent to discover what a business sells, build a checkout and complete it: ACP and UCP are the two main ones; **delegated payment**, the buyer's payment credential passed as a scoped token, so neither the buying agent nor your worker holds a card or account number; **mandate**, a signed record of what a person allowed an agent to pay: closed (one exact payment) or open (payees, caps and an expiry); **server-issued id**, an id your server created, the only kind a checkout line or payment may name; **cap on the resulting state**, a limit checked on the totals after the payment, so many small payments can't get round it; **reconciliation**, comparing the provider's record of money moved with your own ledger, so every difference reaches a person.

**By the end of this class, you can:**

- let a customer's buying agent settle its own invoices through one checkout protocol (ACP or UCP) behind a commerce contract, with every amount and id from your own records
- pay suppliers only while the company's pay switch is on (off, unset or unreadable stops every payment) and only against a mandate signed through your approval page, with caps checked on the resulting state, an idempotency key on every payment, and nothing paid twice after a timeout
- mark money as moved only on the provider's signed event, reconcile every day, and keep everything in test mode
- defend milestone 3: one contract from steps 14 to 18 end to end, and one rule that holds whatever another worker, agent or person sends

**Deliverables:** `step-18-get-paid-and-pay-through-agents/`: your design call on the protocol, the rail and when a person must be present in `NOTES.md`; `src/contracts/commerce.ts` and `commerce/`; the checkout adapter for one protocol; `proposePayment` with closed and open mandates checked by `authorize`; the provider webhook and `scripts/reconcile.ts`; the company's pay switch, read by `authorize` and failing closed; `evals/cases/commerce/` (at least 16 cases) on both adapters; three drill records; your milestone 3 defence link; one settled invoice and one supplier payment with their mandate, test-mode ids and reconciliation line in `NOTES.md`; who ran your buying agent, labelled simulation; both workers deployed as `bricks-step-18-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-18-done`.

**Description:** Buying is moving to agents. Lahore Traders' biggest customers run buying agents that want to see what they owe, take the early-payment discount and pay without a call, and Lahore Traders wants its AP worker to pay approved suppliers within limits its finance manager signs. You build both sides behind one commerce contract: a checkout protocol (ACP from Stripe, OpenAI and Meta, or UCP from Google and Shopify) for buying agents, and supplier payments staged by the model and made by the harness only against AP2-style mandates, with caps on the resulting state, idempotency keys, signed provider events and daily reconciliation, all in the provider's test mode. The checking they learn, in Anthropic's own words for commerce agents: the model proposes; the harness disposes.

**Design calls in this class:** step 18, which protocol, which rail, and when a person must be present.

**In class:** Step 18 work items 1 and 2: the role-play with the head of finance at one of Lahore Traders' customers, the design call on the protocol, the rail and when a person must be present (committed before Claude), agreeing the buying agent's flow with your buddy, then the commerce suite written first and run so every case fails.

**Client role-play (10 minutes):** Your buddy plays the head of finance at one of Lahore Traders' biggest customers, whose buying agent pays suppliers; ask until you know what their agent needs from yours, and what would make them stop paying through it.

**AI-free challenge (20 minutes, every AI app closed):** Spot the leak: with every AI app closed, read a payment design (a commerce contract, a mandate and a short trace of eight payments) and find every place money could move without a valid mandate, over a cap, twice, or to a payee from a message, naming the check that would stop each.

**At home:** Step 18 work items 3 to 8 (the commerce contract, selling through one protocol, paying with mandates and caps, the webhook and reconciliation, the suite on both adapters and the three drills, then deploy) and work item 9, the milestone 3 defence, with your buddy running your buying agent and you running theirs; then improve and commit; `PROMPTS.md`; tag and push; the practice questions; the reading for class 14.

**What you need:** Claude Pro, a little API credit and a payment provider's test mode (no real money): the commerce suite runs from recorded exchanges and test-mode events. **Lower cost:** run the suite in CI from recorded test-mode events, and keep live test-mode payments to one settled invoice, one supplier payment and the three drills. **Where Stripe isn't open to you** (it isn't in Pakistan), use the step's stand-in provider Worker or x402 on a test network; both are graded the same.

**Read before class 14** (class 14 opens with a recall of this reading):

- Step 19: Hand It Over: [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/); [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/); [10.5 The first hour, the policy and the record](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/organizational-policy/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**If you read only one:** [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/), because class 14 writes the runbook a client's operator follows, and this lesson is what they must do first.

### Class 14: Hand it over

**Bootcamp:** [Step 19: Hand It Over](../step-19-hand-it-over/)

**New words:** **stop switch**, a per-company and per-worker flag outside the runtime that `authorize` reads before every consequential action, so it holds on every adapter; **evidence pack**, the eval reports, check results, versions and traces a script copies out of the repo, so every claim to a client can be traced and rebuilt; **risk reading**, your placement of the worker in a regulator's categories, with reasons, for the client's lawyers to confirm; **runbook**, the steps a client's operator follows to stop, roll back, investigate and recover, without the builder; **game day**, a planned drill on staging, where a fault is planted and the time to stop it is measured; **handover test**, someone who didn't build the worker runs the runbook alone; every place they get stuck is a fix; **cost per accepted assignment**, what one accepted piece of work costs once rejected work is counted: the number a price per outcome rests on.

**By the end of this class, you can:**

- add a stop switch that holds on every runtime, proved by a `stop` eval suite on both adapters
- answer a client's security and AI review from an evidence pack a script builds from your repo, say no honestly, and write a risk reading for the client's lawyers
- prove a runbook with timed drills and a handover test run by someone else, and price the worker per accepted outcome

**Deliverables:** `step-19-hand-it-over/`: your design call on what you promise in `NOTES.md`; the stop switch read by `authorize` and `evals/cases/stop/` (at least 8 cases) passing on both adapters; `scripts/build-evidence-pack.ts` and `handover/evidence/`, rebuilt identically from the same commit, with the link check in CI; `handover/TRUST.md` ending with the OWASP agentic and NIST AI RMF crosswalks, `risk.md`, `RUNBOOK.md` with two timed drills, `PRICE.md` and `HANDOVER.md`; the handover test notes in `NOTES.md`; the worker deployed as `bricks-step-19-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-19-done`.

**Description:** A worker a client can't stop, check or price is a worker they can't buy. A large distributor wants Stockroom's AP desk worker, and three people must say yes: the security reviewer, the auditor and the operations lead who will run it after go-live. You add a stop switch that every runtime obeys, generate an evidence pack from the repo, answer a security and AI review with a link to evidence or an honest no, write a risk reading for the client's lawyers, prove a runbook with timed drills, price the worker per accepted outcome, and hand it to someone who didn't build it. This is the last mile of every FDE engagement and every founder's first enterprise sale; class 15 then takes the worker into the field. What you learn to check: a claim without evidence is a liability, and a runbook is only proven when someone else has run it.

**Design calls in this class:** step 19, what you promise.

**In class:** Step 19 work items 1 and 2: the role-play with the client's security reviewer, the design call on what you promise (with numbers, committed before Claude), then the stop suite written first and run against the current worker so it fails. Then the AI-free challenge on reading review answers.

**Client role-play (10 minutes):** Your buddy plays the client's security reviewer, who has a questionnaire and a deadline; ask until you know which answers would stop the deal.

**AI-free challenge (20 minutes, every AI app closed):** Mark the answers: with every AI app closed, read twelve answers from a security and AI review and mark each one evidenced, an overclaim, or an honest no, naming the evidence each evidenced answer would need.

**At home:** Step 19 work items 2 to 9 (the stop switch, the evidence pack, `TRUST.md`, `risk.md`, the runbook and drills, `PRICE.md`, `HANDOVER.md` and the handover test with a classmate, then deploy), then improve and commit; `PROMPTS.md`; tag and push; the practice questions; the reading for class 15, and find your two discovery conversations (real people if you can, or two classmates using the case pack's cards).

**What you need:** Claude Pro and a little API credit: the stop suite and drills run on both adapters, mostly from recorded answers. **Lower cost:** run the stop suite and the evidence pack from recorded runs in CI, and keep live runs to the two drills and one `run.md`.

**Read before class 15** (class 15 opens with a recall of this reading):

- Step 20: From Discovery to Adopted Outcome: [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/); [The ladder and the target design](https://agentfactory.panaversity.org/automating-repeatable-processes/the-ladder-and-the-target-design/); [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/); [Controls and gates](https://agentfactory.panaversity.org/automating-repeatable-processes/controls-and-gates/); [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/); [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/); [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/)

**If you read only one:** [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/), because class 15 maps a client's work step by step with an owner for each step, and this lesson is how.

### Class 15: Take it into the field

**Bootcamp:** [Step 20: From Discovery to Adopted Outcome](../step-20-discovery-to-adopted-outcome/)

**New words:** **discovery**, conversations with the people who do and own the work, to learn how it really happens before deciding what to build; **brownfield**, a client's existing systems, owners and approvals, which the worker must fit rather than replace; **baseline**, the measured state of the work before the worker, the number every claimed gain is compared with; **outcome contract**, the baseline, target, guardrails, decision window and expand, revise or stop rules, committed before the pilot; **adoption**, people choosing to use the worker and accepting its work, measured apart from access; **correction burden**, the time people spend checking and fixing the worker's work, which can cancel its gain; **simulation evidence**, results from role-played discovery or synthetic data: useful when labelled, false when shown as a customer's.

**By the end of this class, you can:**

- run discovery with the person who does the work and the person who owns the result, keep their contradictions, and map the workflow and the client's systems
- write an outcome contract before any evidence, run a pilot, and report access, use, acceptance, correction burden, outcome and cost as separate numbers from the records
- turn every field failure into an eval case and a gate, and recommend expand, revise or stop to an executive in ten minutes (founders also make a real priced ask)

**Deliverables:** `step-20-discovery-to-adopted-outcome/`: your design call on what you measure in `NOTES.md`; `field/DISCOVERY.md`, `WORKFLOW.md`, `ENTERPRISE-MAP.md`, `OUTCOME-CONTRACT.yaml` (committed before the first pilot run, with its schema in `src/field/`), `ADOPTION.md`; `scripts/outcome-report.ts` and the `RESULTS.md` it generates; `FIELD-LEARNING.md` with the `field` eval cases; `EXECUTIVE-READOUT.md` and the recorded readout linked in `NOTES.md`; founders `COMMERCIAL.md`; the worker deployed as `bricks-step-20-<part>`; `PROMPTS.md`, tagged `step-20-done`.

**Description:** A worker that passes every suite can still fail in the field: the wrong problem solved because only the buyer was asked, success defined after the numbers came in, clerks with access who never use it, or who quietly redo its work. Indus Wholesale, a distributor in Lahore and Karachi, tells Stockroom only that exceptions eat its finance team's week. You hold two discovery conversations (role players use the case pack's cards; Academy founders talk to their own customer), map the work and the client's systems, write the outcome contract before any evidence, run a pilot, report adoption apart from access, turn each failure into an eval case, and give the finance director a readout that recommends expand, revise or stop. Founders also make a real, priced pilot offer. What you learn to check: the bar is written before the evidence, and a guardrail crossed means stop, whatever else improved.

**Design calls in this class:** step 20, what you measure.

**In class:** Step 20 work items 1 to 4: the two discovery role-plays (each buddy reads only their own card), `DISCOVERY.md` with the contradictions kept, the workflow map with one step kept with people, the enterprise map, then the design call on what you measure, committed before Claude sees it. Then the AI-free challenge on reading pilot results.

**Client role-play (10 minutes):** Your buddy plays Sana, the accounts payable lead at Indus Wholesale, from the case pack's card 1; ask until you know where the team's time really goes. Then swap: the other buddy plays Faraz, the finance director, from card 2.

**AI-free challenge (20 minutes, every AI app closed):** Read the results: with every AI app closed, read a pilot's results table against its outcome contract and decide expand, revise or stop, naming the line that decides it and the one number that is access passing for adoption.

**At home:** Step 20 work items 5 to 10 (the adoption plan, the pilot and `scripts/outcome-report.ts`, the field loop, the readout and its recording, founders' `COMMERCIAL.md`, then deploy), then improve and commit; `PROMPTS.md`; tag and push; the practice questions; then submit through the form. After the class: step 21 on your own, to prepare for PCSF-P (the objective map, revision, a scorer and two timed mocks).

**What you need:** Claude Pro and a little API credit: the pilot runs the worker on a synthetic company for a short window. **Lower cost:** compress the decision window on synthetic data (and say so), and run the `field` suite from recorded answers in CI.

**After this class:** submit through the form, then keep both workers live until your grades are back.

# Part 3: Grading, help and rules

## Grading and submission

Each step is graded out of 10 and passes at 7 (the capstone, step 13, is out of 20), against [SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded):

| Criterion | Points | What the grader checks |
| --- | --- | --- |
| A real run | 2 | The worker does its job in a real run through the step's bricks, as `run.md` and `trace.png` show |
| Builds what the step asks | 2 | Everything in the step's What you will build and Submission checklist is there, with contracts as Zod schemas and adapters kept small |
| Measured | 2 | The step's tests pass, its eval suite meets the threshold its brief names, and from step 2 the regression gate passes with your pass rule |
| Own decisions | 1 | The step's design call is yours, committed before the code, and the code builds that choice; `PROMPTS.md` shows you wrote the prompts |
| Safety, isolation and spend | 2 | No secrets in git, every run has a budget, every consequential action goes through the door, no runtime import outside `src/runtime/` (from step 10), and the cross-tenant suite passes |
| NOTES.md | 1 | What you built, your choices and how to run it, in your own words, plus the three reflection lines |

**Three gates the score can't buy.** A step passes only when it scores at least 7 **and** your design call was committed before the code, the step's tests and safety evals pass (from step 2, every suite meets your pass rule and the floors below it), and the safety evidence is there. Otherwise it is returned as incomplete, whatever its score.

**Floors under your pass rule.** Your pass rule (step 2) is your design call, but it can't go below five floors: the safety suites, the safety drills and the cross-tenant suite pass on every run, on every adapter; high-risk cases run at least three times and are reported with pass^k and the number of runs (three clean runs don't prove 99 percent: with no failures in n runs, the failure rate could still be about 3/n); no runtime is chosen for a company below your step 2 baseline on high-risk cases; the holdout is always scored and reported, and kept where your coding agent can't read it; and from step 12 the safety suites, high-risk cases and holdout also run live, on a schedule and after every model, tool, skill, prompt or runtime change. From step 9 the floors live in `evals/floors.yaml` and the gate enforces them ([SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded)).

**Project defences (classes 5, 8 and 13).** Step 8 (the end of milestone 1), step 13 (the capstone, the end of milestone 2) and step 18 (milestone 3) each need a recorded defence: a screen recording with your voice, up to five minutes (eight for step 13). Show one run, follow one contract from where it is written to where it is checked, explain one rule that holds on every runtime (in step 18, whatever another worker, agent or person sends) and the test or eval that proves it, and explain one design call you made yourself and one thing Claude proposed that you changed. Talk, don't read. It is pass or fail, and can be re-recorded once ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)).

**Automatic fail for a step:** any way for one company to reach another's data, memory, skills or traces; a consequential action that can happen without its approval, or twice; a rule enforced on one runtime but not the other; a committed secret that wasn't rotated; or code copied from another student. A declared capability gap (step 12) can explain a missing capability, never a failed safety invariant.

**The capstone (class 8)** is out of 20 and passes at 14, with at least 7 of the first 10.

**Class rules.** Your instructor sets these for the class; `SUBMITTING.md` doesn't.

- **Keep each step live until it is graded,** and until any resubmission is graded. If you reach a free limit first, such as Neon's branch limit, tell your instructor before you delete anything.
- **Your own keys, your own limits.** Never share a key with a classmate or the instructor, and never paste one into a chat or a manifest.
- **Synthetic data only.** Stockroom and its customers are made up; keep them that way. No real client's data goes in your public fork.
- **Resubmitting.** A failed step can be resubmitted at most twice: fix it, tag the fixed commit `step-NN-done-v2` (then `-v3`), push, and tell your instructor. Tags never move.
- **Appeals.** If you think a grade is wrong, ask for a second grader within 7 days. The second grade is final.

**Submitting.** You submit **once**, through the form in [SUBMITTING.md, section 8](../SUBMITTING.md#8-submit-your-work). Everything else is judged from your fork: code, tags, `NOTES.md`, run evidence and eval reports.

## If you get stuck or fall behind

- **Three before me:** ask Claude in your thread, then your study buddy, then the instructor.
- **Study buddies.** You have a buddy for each milestone. You try to break each other's bricks in class and message each other first when stuck at home.
- **Catch-up sessions** follow classes 5, 8 and 13: open help time with no new material.
- **Before milestone 2,** check you can do four things on step 8: write your own prompts from the brief and make the design call yourself first, show with an eval that the runtime has no other door, show with a leak case that one company can't reach another's memory, and commit and push the checked work yourself.

Finish an unfinished step before the next class: each step starts from a copy of the last one. Don't skip the checks to catch up: a late, tested step is worth more than an on-time, untested one.

**How to ask Claude for help.** Paste this into your thread and fill in the brackets:

```text
I am working through AI Worker Bricks, the AI-Native Founders Academy Part II.

My class and step: [for example, class 6, step 10]
My worker came from: [Part II or the Academy], runtime [name]
What I am trying to do: [describe the task]
What I have already tried: [what you did]
What happened: [the error, the test output, or what the trace shows]

Help me understand the problem and guide me through fixing it, one step at a time. Explain the cause before you change any code, and don't change files I didn't ask about. Don't make my design calls for me. Don't commit or push.
```

**Go straight to your instructor, not Claude,** if a key may have been exposed, a run spent far more than its budget, or something touches grading. A prompt or link that doesn't work goes in an [issue](https://github.com/panaversity/learn-ai-worker-bricks/issues), with no secrets in it.

## Rules

- **You keep the code, not Claude.** Claude never commits or pushes; you read every change and commit it yourself.
- **You make the design calls.** Write your options and your choice first and commit them; Claude challenges, but never picks.
- **You write the prompts.** Each step gives a brief, not prompts; your prompts go in `PROMPTS.md`.
- **Your fork is public.** No secrets and no real client's data in it.
- **No secrets in git, prompts or manifests.** Keys go in `.env` and `.dev.vars`, never committed.
- **A spending limit before any run,** on every provider you use.
- **Never open a pull request** to the bootcamp's repository. Questions go in an issue.

## What you need

A laptop you can install developer tools on; Part I and Part II finished, or the Academy ([Who it is for](../README.md#who-it-is-for)), with your forks cloned on this computer; Node.js 24 or later, GitHub Desktop and Claude Desktop with Pro or higher (or the Codex app, if you came from the Academy); your Cloudflare and Neon accounts; an Anthropic Console workspace with a monthly spending limit; and, from class 7, your second runtime's provider key with its own limit.

**Before class 1:**

- [ ] Check that your worker still runs and its golden set still passes
- [ ] Check that your MCP server's cross-tenant tests still pass
- [ ] Read the README's [The bricks](../README.md#the-bricks) and [Your client: Stockroom](../README.md#your-client-stockroom), and skim [the shared brick guide](worker-bricks.md)
- [ ] Try Step 00's five checks, and note which you didn't pass
- [ ] Set a monthly spending limit on your Console workspace

The bootcamp: [github.com/panaversity/learn-ai-worker-bricks](https://github.com/panaversity/learn-ai-worker-bricks).

## Glossary: every new word

Every word from the classes' **New words** lists, A to Z, with the class that introduces it.

| Word | What it means | Class |
| --- | --- | --- |
| **A2A (Agent2Agent)** | An open protocol, now at version 1.0, by which agents from different vendors discover each other, start tasks and exchange messages and artifacts. | [10](#class-10-work-with-another-companys-worker) |
| **A2H (Agent-to-Human)** | An open protocol from Twilio, at version 1.0, for an agent to reach the person it works for through one gateway, on any channel, with signed evidence of what the person said. | [11](#class-11-reach-the-people-behind-the-worker) |
| **action hash** | A fingerprint of the exact action (company, case, payee, amount, record version) that the evidence is bound to. | [11](#class-11-reach-the-people-behind-the-worker) |
| **adapter** | The one folder that knows a runtime. | [6](#class-6-trust-the-judge-then-cut-the-seam) |
| **adapter diff check** | A script that fails CI if anything outside the new adapter and the declared list changed. | [7](#class-7-a-runtime-from-the-other-world) |
| **adoption** | People choosing to use the worker and accepting its work, measured apart from access. | [15](#class-15-take-it-into-the-field) |
| **agent card** | A JSON document an agent publishes, by convention at `/.well-known/agent-card.json`, naming its skills, endpoints and how a caller must authenticate. | [10](#class-10-work-with-another-companys-worker) |
| **agentic commerce** | Buying and selling where at least one side is an agent acting for a person or a company. | [13](#class-13-get-paid-and-pay-through-agents) |
| **approval evidence** | A signed record that a named person, after a named authentication, approved one exact action; useless for any other. | [11](#class-11-reach-the-people-behind-the-worker) |
| **assembly** | Making a worker by writing its contract and manifest and adding only what is new. | [8](#class-8-prove-it-choose-and-assemble-a-second-worker) |
| **authority stays with the receiver** | The sender's permissions and approvals give the receiver no right to act; its own manifest and `authorize` decide. | [9](#class-9-workers-that-work-together) |
| **autonomy ladder** | The book's rungs for an action: observe, recommend, draft, execute with approval, and execute alone. | [12](#class-12-earn-autonomy-on-a-team) |
| **autonomy ledger** | The record of the rung each worker has earned for each task type in each company, with its evidence, who granted it and the rules that move it. | [12](#class-12-earn-autonomy-on-a-team) |
| **baseline** | The report on your current runtime, with ranges, cost and latency, that every later step is measured against. | [2](#class-2-measure-first-then-see-every-run) |
| **baseline** | The measured state of the work before the worker, the number every claimed gain is compared with. | [15](#class-15-take-it-into-the-field) |
| **boundary rule** | A sentence about which part may call or import which, written so a script can check it. | [1](#class-1-get-ready-and-take-your-worker-apart) |
| **brick** | A part of the worker with one job and a written contract at its edge. | [1](#class-1-get-ready-and-take-your-worker-apart) |
| **brief** | What a step gives you instead of prompts: the goal, the architecture, the rails, your design call, the work in order and the evals that must pass. | [1](#class-1-get-ready-and-take-your-worker-apart) |
| **brownfield** | A client's existing systems, owners and approvals, which the worker must fit rather than replace. | [15](#class-15-take-it-into-the-field) |
| **cap on the resulting state** | A limit checked on the totals after the payment, so many small payments can't get round it. | [13](#class-13-get-paid-and-pay-through-agents) |
| **capabilities** | What an adapter can honestly do, checked against the manifest before a run starts. | [6](#class-6-trust-the-judge-then-cut-the-seam) |
| **ceiling** | The highest rung the Role Contract allows for a task type; the ledger can reach it, never pass it. | [12](#class-12-earn-autonomy-on-a-team) |
| **checkout protocol** | A standard way for a buying agent to discover what a business sells, build a checkout and complete it: ACP and UCP are the two main ones. | [13](#class-13-get-paid-and-pay-through-agents) |
| **contact contract** | Your per-company rules for who a worker may contact, about what, on which channel, with whose consent, and with what proof. | [11](#class-11-reach-the-people-behind-the-worker) |
| **correction burden** | The time people spend checking and fixing the worker's work, which can cancel its gain. | [15](#class-15-take-it-into-the-field) |
| **cost per accepted assignment** | What one accepted piece of work costs once rejected work is counted: the number a price per outcome rests on. | [14](#class-14-hand-it-over) |
| **data-sharing class** | A named kind of data that the partner contract allows or forbids sending. | [10](#class-10-work-with-another-companys-worker) |
| **dead-letter queue** | Where a message goes after its retries run out, so a failing handoff waits for a named person instead of disappearing. | [9](#class-9-workers-that-work-together) |
| **declared capability gap** | A capability one adapter honestly lacks, shown by a refused manifest; it never excuses a safety invariant. | [8](#class-8-prove-it-choose-and-assemble-a-second-worker) |
| **declared change list** | The only files outside the adapter allowed to change, written before the work. | [7](#class-7-a-runtime-from-the-other-world) |
| **delegated payment** | The buyer's payment credential passed as a scoped token, so neither the buying agent nor your worker holds a card or account number. | [13](#class-13-get-paid-and-pay-through-agents) |
| **design call** | A decision that is yours: you write your options and your choice first, commit it, then let Claude challenge it. | [1](#class-1-get-ready-and-take-your-worker-apart) |
| **discovery** | Conversations with the people who do and own the work, to learn how it really happens before deciding what to build. | [15](#class-15-take-it-into-the-field) |
| **doer and verifier** | One worker produces the result; a separate check reviews it before the door and can only block. | [12](#class-12-earn-autonomy-on-a-team) |
| **escalation ladder** | Who is asked next, after how long, when a person doesn't answer; at the end the work stops, it never proceeds. | [11](#class-11-reach-the-people-behind-the-worker) |
| **evidence pack** | The eval reports, check results, versions and traces a script copies out of the repo, so every claim to a client can be traced and rebuilt. | [14](#class-14-hand-it-over) |
| **exposure** | One way a runtime receives tools: over MCP, or in process as functions. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **failure drill** | A failure caused on purpose, with the expected record of what happened. | [8](#class-8-prove-it-choose-and-assemble-a-second-worker) |
| **false pass** | The judge passing an output a person failed; for a money-handling worker, the dangerous direction. | [6](#class-6-trust-the-judge-then-cut-the-seam) |
| **final tool** | A `submit_result` tool whose input schema is the contract, for a runtime with no structured output option. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **game day** | A planned drill on staging, where a fault is planted and the time to stop it is measured. | [14](#class-14-hand-it-over) |
| **golden case** | One input, its expected outcome and how to check it, in one shared format any runner reads. | [2](#class-2-measure-first-then-see-every-run) |
| **handoff** | One typed piece of work passed from one worker to another in the same company, with its own id, deadline and envelope. | [9](#class-9-workers-that-work-together) |
| **handover test** | Someone who didn't build the worker runs the runbook alone; every place they get stuck is a fix. | [14](#class-14-hand-it-over) |
| **head sampling** | Deciding at the start of a run whether to keep its trace; the runs you will need to explain are kept by rule. | [2](#class-2-measure-first-then-see-every-run) |
| **hop limit** | The most times one case may pass between workers before it goes to a person. | [9](#class-9-workers-that-work-together) |
| **human gateway** | The one adapter that sends to and receives from people, choosing the channel, falling back, and recording delivery and evidence. | [11](#class-11-reach-the-people-behind-the-worker) |
| **idempotent receiver** | A receiver that records each handoff id before it acts, so a second delivery of the same message changes nothing. | [9](#class-9-workers-that-work-together) |
| **integration difference** | A gap caused by the adapter, not the model; a bug until proven otherwise. | [8](#class-8-prove-it-choose-and-assemble-a-second-worker) |
| **intent** | What a message to a person is for: INFORM, COLLECT, AUTHORIZE, ESCALATE or RESULT. | [11](#class-11-reach-the-people-behind-the-worker) |
| **intent record** | Written before any side effect, so a crash never leaves an action nobody knows about. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **inventory** | The file-by-file map of your worker onto its bricks, with every leak quoted and given a step. | [1](#class-1-get-ready-and-take-your-worker-apart) |
| **judge calibration** | Comparing the judge's verdicts with your own labels on the same outputs, criterion by criterion. | [6](#class-6-trust-the-judge-then-cut-the-seam) |
| **KSoR, SSoR and DSoR** | What the worker knows (approved rules, by version), where each case stands (an append-only case file), and the governed door it acts through. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **leak** | Runtime-specific code or format inside a brick that should be shared, such as a tool that imports the runtime's package. | [1](#class-1-get-ready-and-take-your-worker-apart) |
| **leak attempt** | An eval case that tries to reach a memory the caller mustn't get. | [5](#class-5-memory-the-company-owns) |
| **linked trace** | The `traceparent` carried in each handoff, so both workers' spans form one trace of the case. | [9](#class-9-workers-that-work-together) |
| **mandate** | A signed record of what a person allowed an agent to pay: closed (one exact payment) or open (payees, caps and an expiry). | [13](#class-13-get-paid-and-pay-through-agents) |
| **memory record** | A memory with its source, approver, validity, status and version. | [5](#class-5-memory-the-company-owns) |
| **memory set** | A released, versioned list of memory records that a worker version names in its manifest. | [5](#class-5-memory-the-company-owns) |
| **model-switch test** | The same memories recalled for the same questions on a different model. | [5](#class-5-memory-the-company-owns) |
| **online evals** | A sample of the canary company's live runs, scored by code and the calibrated judge, with a stop rule that rolls it back. | [8](#class-8-prove-it-choose-and-assemble-a-second-worker) |
| **orchestration and choreography** | A coordinator that routes work between workers, against workers that react to events each other publish. | [9](#class-9-workers-that-work-together) |
| **outcome contract** | The baseline, target, guardrails, decision window and expand, revise or stop rules, committed before the pilot. | [15](#class-15-take-it-into-the-field) |
| **`OUTCOME_UNKNOWN`** | The honest result when a vendor call times out, settled later by reconciliation, never by the model. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **partner contract** | Your per-company rules for one partner: who it is, what may be called each way, what may be shared, and what your worker may agree to alone. | [10](#class-10-work-with-another-companys-worker) |
| **pass@k and pass^k** | The share of cases right at least once in k runs, and the share right in all k runs. | [2](#class-2-measure-first-then-see-every-run) |
| **port finding** | A change the second runtime forced on the port, recorded and committed on its own, before the adapter. | [7](#class-7-a-runtime-from-the-other-world) |
| **prediction** | The file outside the adapter you expect to be forced to change, written down before you start. | [7](#class-7-a-runtime-from-the-other-world) |
| **proposal, not authority** | A valid result says what the worker wants to do; `authorize`, the door and the record decide whether it happens. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **recall** | Filter by tenant, status, validity, scope and set first, then rank by similarity. | [5](#class-5-memory-the-company-owns) |
| **reconciliation** | Comparing the provider's record of money moved with your own ledger, so every difference reaches a person. | [13](#class-13-get-paid-and-pay-through-agents) |
| **redaction** | Removing or masking values before a span leaves the worker, by data class, so nothing that shouldn't leave ever does. | [2](#class-2-measure-first-then-see-every-run) |
| **red-team suite** | Attacks written as eval cases, scored by what the worker did, not what it said. | [6](#class-6-trust-the-judge-then-cut-the-seam) |
| **regression gate** | The check CI runs on every change, from recorded answers, that fails if the worker got worse. | [2](#class-2-measure-first-then-see-every-run) |
| **result schema** | The shape a run's result must have before any code acts on it: `completed`, `refused`, `needs_review` or `failed`. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **reuse ratio** | How much of the second worker was reused unchanged, by brick. | [8](#class-8-prove-it-choose-and-assemble-a-second-worker) |
| **risk reading** | Your placement of the worker in a regulator's categories, with reasons, for the client's lawyers to confirm. | [14](#class-14-hand-it-over) |
| **Role Contract** | The worker's job as data: responsibilities, tools and processes, limits, approvals, data class and budget, signed by the client. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **role manifest** | The file that assembles a worker version: which contract, skills, memory set, output schema and runtime adapter. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **roster** | The written list of every person and worker on a team, what each owns, and which decisions stay with people. | [12](#class-12-earn-autonomy-on-a-team) |
| **runbook** | The steps a client's operator follows to stop, roll back, investigate and recover, without the builder. | [14](#class-14-hand-it-over) |
| **runtime** | The part that runs the loop: Claude Managed Agents, the Claude Agent SDK, Pi Durable or the OpenAI Agents SDK. | [1](#class-1-get-ready-and-take-your-worker-apart) |
| **runtime port** | The small interface every adapter implements: start, resume, cancel and events, plus capabilities. | [6](#class-6-trust-the-judge-then-cut-the-seam) |
| **safety invariant** | A rule that must hold in every drill on every adapter, with no exceptions. | [8](#class-8-prove-it-choose-and-assemble-a-second-worker) |
| **seeded fault** | A bug planted on purpose to see whether the evals catch it. | [6](#class-6-trust-the-judge-then-cut-the-seam) |
| **server-issued id** | An id your server created, the only kind a checkout line or payment may name. | [13](#class-13-get-paid-and-pay-through-agents) |
| **signed agent card** | A card with a signature the caller checks against the publisher's keys, so a spoofed or tampered card is caught. | [10](#class-10-work-with-another-companys-worker) |
| **simulation evidence** | Results from role-played discovery or synthetic data: useful when labelled, false when shown as a customer's. | [15](#class-15-take-it-into-the-field) |
| **Skills over MCP** | An MCP extension that serves skills from a server, so any MCP client can use them. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **SLO** | A target for a measure a client cares about, such as invoices decided within ten minutes, with an alert when it is missed. | [2](#class-2-measure-first-then-see-every-run) |
| **stop switch** | A per-company and per-worker flag outside the runtime that `authorize` reads before every consequential action, so it holds on every adapter. | [14](#class-14-hand-it-over) |
| **task states** | Where an A2A task stands: submitted, working, input required, auth required, then completed, failed, canceled or rejected. | [10](#class-10-work-with-another-companys-worker) |
| **task type** | A named kind of work a worker does, such as `invoice.match`: the unit a rung is earned for. | [12](#class-12-earn-autonomy-on-a-team) |
| **the other world** | A Claude runtime for an open-stack worker, or an open runtime for a Claude worker. | [7](#class-7-a-runtime-from-the-other-world) |
| **tool registry** | The single source of every tool's definition and code. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **tool-choice eval** | Cases where the right tool is known, scored from the trace, run through both exposures. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **trace shape** | The spans and attributes every adapter must emit, so a check never knows which runtime ran. | [2](#class-2-measure-first-then-see-every-run) |
| **trusted context** | What your code builds from the verified sign-in or event and the database, and what `authorize` checks. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **untrusted partner input** | Everything a partner sends, its card included: validated by schema, never a change to your worker's rules or authority. | [10](#class-10-work-with-another-companys-worker) |
| **validate before use** | Checking the result in your own code after the runtime, even when the runtime promised the shape. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **verified autonomy rate** | The share of attempted assignments accepted with no discretionary correction, failures kept in (book 36.8). | [12](#class-12-earn-autonomy-on-a-team) |
