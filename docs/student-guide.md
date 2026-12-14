# Build Composable AI Workers: Student Guide

This guide is for students who take [Build Composable AI Workers: Run Anywhere, Connect to Anyone (The AI-Native Founders Academy Part III)](../README.md) in a class with an instructor. It explains how the classes work, then lists all 17 classes: what you will be able to do, what you build, what happens in class and at home, and what to read before the next class. You learn by building: in every class you change your own ambient worker, the one you built in Part II for Ledger Desk, so that more of it becomes a brick any runtime can use, and you prove each change with tests.

## Start here

You don't need to read this whole guide now. Do these five things, and come back to the guide one class at a time.

1. **Before class 1:** work through the checklist in [What you need](#what-you-need): Part II finished, with your ambient worker still passing Sunrise Bakery's reference day and quiet day, and API credit under a spending limit. Then try [Step 00's five checks](../step-00-readiness-check/) on your own: each has a short test, and the ones you pass need no reading.
2. **Read [How every class works](#how-every-class-works)**, the one page that explains the rhythm of every class.
3. **Find your next class** in [The 17 classes at a glance](#the-17-classes-at-a-glance) and read only that class.
4. **Before each class, do its reading.** It is listed at the end of the class before it. If you are short of time, read the lesson marked **If you read only one** first.
5. **When you are stuck,** follow [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind): ask Claude in your session, then your study buddy, then the instructor.

**Every class, in one line:** read at home; in class write your design call and commit it, write your own prompts from the step's brief, tests and evals first, build with Claude, let a classmate try to break your bricks, and commit and push before you leave; at home finish the steps, save the run evidence, answer the practice questions without AI and write your reflection in `NOTES.md`.

**Contents**

- [The 17 classes at a glance](#the-17-classes-at-a-glance)
- [Part 1: The bootcamp and how classes work](#part-1-the-bootcamp-and-how-classes-work)
- [How every class works](#how-every-class-works)
- [Part 2: The 17 classes](#part-2-the-17-classes)
  - [Class 1: Get ready and take the ambient worker apart](#class-1-get-ready-and-take-the-ambient-worker-apart)
  - [Class 2: Measure first, then see every run](#class-2-measure-first-then-see-every-run)
  - [Class 3: The job and its result, as contracts](#class-3-the-job-and-its-result-as-contracts)
  - [Class 4: Tools that travel, and one door to act through](#class-4-tools-that-travel-and-one-door-to-act-through)
  - [Class 5: The ambient contracts: duties, intake, identity and people](#class-5-the-ambient-contracts-duties-intake-identity-and-people)
  - [Class 6: The equipment contracts: its own browser and computer](#class-6-the-equipment-contracts-its-own-browser-and-computer)
  - [Class 7: Memory you own, and an evaluator you can trust](#class-7-memory-you-own-and-an-evaluator-you-can-trust)
  - [Class 8: The runtime and model ports](#class-8-the-runtime-and-model-ports)
  - [Class 9: A second runtime from the other world](#class-9-a-second-runtime-from-the-other-world)
  - [Class 10: Prove it, then choose](#class-10-prove-it-then-choose)
  - [Class 11: The factory: another industry, another pair of hands](#class-11-the-factory-another-industry-another-pair-of-hands)
  - [Class 12: Workers that work together](#class-12-workers-that-work-together)
  - [Class 13: Work with another company's worker](#class-13-work-with-another-companys-worker)
  - [Class 14: Earn autonomy on a human-agent team](#class-14-earn-autonomy-on-a-human-agent-team)
  - [Class 15: Get paid and pay through agents](#class-15-get-paid-and-pay-through-agents)
  - [Class 16: Hand it over](#class-16-hand-it-over)
  - [Class 17: Take it into the field](#class-17-take-it-into-the-field)
- [Part 3: Grading, help and rules](#part-3-grading-help-and-rules)
  - [Grading and submission](#grading-and-submission)
  - [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind)
  - [Rules](#rules)
  - [What you need](#what-you-need)
  - [Glossary: every new word](#glossary-every-new-word)

## The 17 classes at a glance

| Class | Steps | You leave with | Also in this class |
| --- | --- | --- | --- |
| [1. Get ready and take the ambient worker apart](#class-1-get-ready-and-take-the-ambient-worker-apart) | 00, 01 | `step-00-done`, `step-01-done` pushed | — |
| [2. Measure first, then see every run](#class-2-measure-first-then-see-every-run) | 02, 03 | `step-02-done`, `step-03-done` pushed | — |
| [3. The job and its result, as contracts](#class-3-the-job-and-its-result-as-contracts) | 04, 05 | `step-04-done`, `step-05-done` pushed | client role-play |
| [4. Tools that travel, and one door to act through](#class-4-tools-that-travel-and-one-door-to-act-through) | 06, 07 | `step-06-done`, `step-07-done` pushed | — |
| [5. The ambient contracts: duties, intake, identity and people](#class-5-the-ambient-contracts-duties-intake-identity-and-people) | 08 | `step-08-done` pushed | client role-play, two meetings or more |
| [6. The equipment contracts: its own browser and computer](#class-6-the-equipment-contracts-its-own-browser-and-computer) | 09 | `step-09-done` pushed | AI-free challenge, **defence** |
| [7. Memory you own, and an evaluator you can trust](#class-7-memory-you-own-and-an-evaluator-you-can-trust) | 10, 11 | `step-10-done`, `step-11-done` pushed | — |
| [8. The runtime and model ports](#class-8-the-runtime-and-model-ports) | 12 | `step-12-done` pushed | — |
| [9. A second runtime from the other world](#class-9-a-second-runtime-from-the-other-world) | 13 | `step-13-done` pushed | — |
| [10. Prove it, then choose](#class-10-prove-it-then-choose) | 14 | `step-14-done` pushed | AI-free challenge, **defence** |
| [11. The factory: another industry, another pair of hands](#class-11-the-factory-another-industry-another-pair-of-hands) | 15 | `step-15-done` pushed | client role-play |
| [12. Workers that work together](#class-12-workers-that-work-together) | 16 | `step-16-done` pushed | client role-play |
| [13. Work with another company's worker](#class-13-work-with-another-companys-worker) | 17 | `step-17-done` pushed | client role-play |
| [14. Earn autonomy on a human-agent team](#class-14-earn-autonomy-on-a-human-agent-team) | 18 | `step-18-done` pushed | client role-play |
| [15. Get paid and pay through agents](#class-15-get-paid-and-pay-through-agents) | 19 | `step-19-done` pushed | AI-free challenge, **defence** |
| [16. Hand it over](#class-16-hand-it-over) | 20 | `step-20-done` pushed | client role-play |
| [17. Take it into the field](#class-17-take-it-into-the-field) | 21 | `step-21-done` pushed | client role-play, AI-free challenge |

Every class ends the same way: a check and a commit. Check, commit and push the work done in class where you can; if you need more time, agree a completion plan with your instructor.

## What this class aims for

In Part II you built one ambient AI Worker on one runtime: a worker that sleeps until a duty or an event wakes it, with its own identity, browser and computer. Clients don't stay on one runtime: Crescent Sweets' IT team wants another, a customer wants the cheapest stack that passes, a supplier's agent wants to talk to the worker directly, and a clinic wants a worker of its own. This class teaches you to build an ambient worker whose duties, wakes, identity, inbox, equipment, job, rules, tools, skills, records, memory and evals are **bricks** behind written contracts, so the runtime and the model become small folders you can swap, measure and choose per company. You prove it by running the same worker on a second runtime "from the other world", by having someone else assemble a second worker for another industry from your bricks, and by connecting it to other workers, other companies' agents, people and payments.

The class teaches three things at once:

- **Build with AI.** You direct Claude through planned changes to a real worker, tests and evals first, and commit only what you have read.
- **Think independently of AI.** You write your own prompts from each step's brief, make each step's design call before Claude sees it, and in the AI-free challenges and the three defences you read pages, traces and mandates with every AI app closed.
- **Deliver measurable value through AI.** In the client role-plays, in step 14's `CHOICE.md` and in step 21's readout, you turn evidence into a recommendation a client can act on: which runtime, for which company, at what cost, and whether to expand, revise or stop.

**The exam: PCSF-P.** This bootcamp, Part III of the AI-Native Founders Academy, prepares you for **PCSF-P, Panaversity Certified Startup Founders Professional** (70 questions in 120 minutes; the [exam guide](pcsf-p-exam-guide.md) has the blueprint). Every step from 1 to 21 ends with practice questions in the exam's style, as many as the step needs (374 in all), with answers. They check that you can explain what you built. After class 17, [step 22](../step-22-prepare-for-pcsf-p/) prepares you for the exam on your own, with two timed mocks and a readiness gate. After class 17 you can also gather your evidence into one page for employers and clients, following [Your Graduate Portfolio](graduate-portfolio.md) (optional, not graded). Claude wrote the questions; an exam expert hasn't checked the keys yet.

## Where you are heading: three milestones

| Milestone | Reached after | What you can do |
| --- | --- | --- |
| 1. The bricks | Class 6 (steps 1 to 9) | Show the ambient worker's shared parts behind contracts, each with its own eval suite, on its original runtime: duties, intake, identity, the inbox, approvals, its own browser and its own computer included |
| 2. Any runtime | Class 10 (steps 10 to 14) | Own the worker's memory, trust your evaluator, put the runtime and the model behind ports, prove the same worker on two runtimes and choose a runtime per company |
| 3. Any industry, any client | Class 17 (steps 15 to 21) | Have someone else assemble a second worker for another industry from your bricks, let workers hand work to each other and to another company's agent, let them earn autonomy one kind of work at a time, pay and get paid only against signed mandates and an open pay switch, hand a worker over to a client who can stop, check and pay for it, and judge a pilot against an outcome contract |

**Track your own progress.** Copy this list into your Step 00 `NOTES.md` and tick each class when its steps are tagged and pushed, with what its runs cost (the total of its `run.md` cost lines).

```text
- [ ] Class 1: Get ready and take the ambient worker apart · API spend: $
- [ ] Class 2: Measure first, then see every run · API spend: $
- [ ] Class 3: The job and its result, as contracts · API spend: $
- [ ] Class 4: Tools that travel, and one door to act through · API spend: $
- [ ] Class 5: The ambient contracts: duties, intake, identity and people · API spend: $
- [ ] Class 6: The equipment contracts: its own browser and computer (defence) · API spend: $
      Milestone 1 reached: The bricks
- [ ] Class 7: Memory you own, and an evaluator you can trust · API spend: $
- [ ] Class 8: The runtime and model ports · API spend: $
- [ ] Class 9: A second runtime from the other world · API spend: $
- [ ] Class 10: Prove it, then choose (defence) · API spend: $
      Milestone 2 reached: Any runtime
- [ ] Class 11: The factory: another industry, another pair of hands · API spend: $
- [ ] Class 12: Workers that work together · API spend: $
- [ ] Class 13: Work with another company's worker · API spend: $
- [ ] Class 14: Earn autonomy on a human-agent team · API spend: $
- [ ] Class 15: Get paid and pay through agents (defence) · API spend: $
- [ ] Class 16: Hand it over · API spend: $
- [ ] Class 17: Take it into the field · API spend: $
      Milestone 3 reached: Any industry, any client
```

# Part 1: The bootcamp and how classes work

## The big idea: outcome as a service

Clients don't pay for software. They pay for work that is done, and done right. In a [short keynote](https://www.facebook.com/share/v/1FLUJtzSXp/) in December 2026, the innovation strategist Shawn Kanungo put it this way: "SaaS is dead," and "long live outcome as a service." It is one speaker's view, not proof, but it is the economic theme of *The AI Agent Factory* and of this bootcamp. The book's [outcome as a service](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/#outcome-as-a-service-the-theme-of-this-book) section makes the full case.

> **AI Workers are the means. Trusted outcomes are the value. Human accountability is the foundation.**

In this bootcamp the client buys the outcome, not the runtime. You keep the worker's rules, records and evals in bricks you own, swap the runtime underneath, and prove with the same golden set that the outcome didn't change. Reused, tested bricks are also where the margin comes from: each new client starts from parts whose quality you have already proved.

## What this bootcamp is

A bootcamp is a hands-on program in which you learn a practical skill by doing real work, step by step, instead of listening to lectures. This one is **Part III of the AI-Native Founders Academy**: Step 00, twenty-one building steps and an exam-preparation step. It doesn't build a new worker. It **rebuilds the ambient worker you already have**.

- **Steps, not lectures.** Each step is one folder in the repository, with what to read, what to build, a **brief** (the goal, the architecture, the rails, your design call, the work in order and the evals that must pass), practice questions and a submission checklist.
- **Briefs, not prompts.** This is an advanced bootcamp: from step 1 no step gives you prompts to paste. You write your own from the brief and keep them in `PROMPTS.md`. [Write your own brief](writing-your-own-brief.md) shows how, with step 1 worked once.
- **Evals first, and in every step.** Step 2 turns Part II's reference day into the eval contract and a regression gate before anything moves; each brick step adds its own eval suite; step 11 tests the evaluator itself.
- **Your own worker, not a new one.** Step 1 copies your Part II worker in. Every later step turns one more part of it into a brick with a Zod 4 contract, tests and an eval suite, while the regression gate keeps passing. Steps 8 and 9 hold what makes it ambient to contracts: its duties, its one door for events, its own identity and budget, its inbox and approvals, its own browser and its own computer.
- **Two worlds of runtime.** Step 12 puts the runtime and the model behind ports. If your worker runs on Pi Durable, step 13 adds a Claude runtime; if it runs on a Claude one, step 13 adds Pi Durable or the OpenAI Agents SDK. Step 14 compares them on the same suites, idle cost included, and chooses one per company.
- **Any industry, any client.** Step 15 has someone else assemble a second worker for another industry from your bricks. Steps 16 to 19 connect workers to each other, to another company's agent over A2A, to a team that grants autonomy one kind of work at a time, and to payments; steps 20 and 21 hand a worker over and judge a pilot.
- **A company to work for.** Every step is a job for Ledger Desk, the venture from the Academy and Part II, and you are still its Forward Deployed Engineer.
- **Your own copy.** You fork the repository and commit your code to it. There is no starter or solution code. The fork becomes a portfolio piece: proof that you can move an ambient worker between runtimes without breaking it.
- **A book beside it.** The [shared brick guide](worker-bricks.md) explains the architecture, and each step's **Learn first** links the book lessons on [The AI Agent Factory](https://agentfactory.panaversity.org/).

## How you learn: Read, Build, Defend

This bootcamp is taught with the **Panaversity AI Learning Framework (PALF): Read, Build, Defend**:

- **Read** the book at home, before class, for understanding.
- **Build** the step in class and at home, in your own fork, for skill.
- **Defend** your work, through eval suites, project defences, AI-free challenges and grading against a public rubric, for proof. Defend doesn't mean you wrote, or can recite, every line: it means you understand what you submit, checked it and take responsibility for it ([What Defend means](ai-learning-framework.md#what-defend-means)).

That is why the classes follow the steps, not the book's chapters. The reading moves home, and class time goes to building, where the instructor helps most. Come to class having read, or you will spend it catching up instead of building. [The Panaversity AI Learning Framework](ai-learning-framework.md) explains each stage for this bootcamp.

## Your company: Ledger Desk

**Ledger Desk** keeps the books for small shops and closes them every month, and its worker now watches bills, deadlines and the bank balance on its own. Its customers are the ones from Part II: **Sunrise Bakery** in Lahore (owner Nadia Hussain, reviewing accountant Imran Qadir, supplier Metro Flour) and **Crescent Sweets** in Karachi, whose look-alike data proves the tenant walls. Part II's reference day, Wednesday 3 March 2027 (the 07:30 duty, the 08:00 demand for Metro Flour's MF-2291, its 08:01 duplicate, the 08:15 restart and the 08:30 oven-repair debit), its quiet days and its answer key become this bootcamp's golden set. Later steps add Shifa Physio, a clinic (step 15), Roshan Bakers, a chain (step 20), and Indus Wholesale, a distributor (step 21). Each step opens with **🧾 Ledger Desk's ask**, the business reason for the step. Read it first.

**Everything here is simulated:** Ledger Desk, its customers and their data are made up, and no real money moves. Founders may screen their own venture's industry in step 15, with the same rules.

**Multi-tenancy runs through everything.** Any way for one company to reach another's data, memory, skills, traces or browser sessions fails a step outright, on every runtime.

## How you work: your own fork, on your own computer

You work in your own copy of the bootcamp, on your own computer, with two apps side by side: **Claude Code** in the **Code** tab of Claude Desktop (Codex or OpenCode if you prefer), where Claude writes and runs the code, and **GitHub Desktop**, where you read every change and keep it. Claude never commits or pushes; you do. It is the way of working from the Academy and Part II, set up again in class 1 by [Step 00](../step-00-readiness-check/) and [Work with your coding agent and GitHub Desktop](your-coding-agent-and-github-desktop.md), which also has a prompt for each moment of a step. Your Part II fork sits beside this one, at `../learn-ambient-ai-workers/`, and Claude reads it without changing it ([how the three parts connect](../README.md#the-academy-path-three-parts-one-company)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-fork-and-step-loop-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-fork-and-step-loop-light.png">
  <img src="../assets/class-fork-and-step-loop-light.png" alt="Set up once, in class 1: your fork cloned with GitHub Desktop, your Part II ambient worker copied in, Claude Code in the Code tab with a rule that refuses commits and pushes, and spending limits. Then, for every step: sync, write your design call and commit it, write the contract tests first, build with Claude, check with the tests, the eval suites and gate, the cross-tenant suite and the architecture check, then read the diff, commit, tag and push yourself." width="100%">
</picture>

**For every step:**

1. **Sync.** On your fork's GitHub page click **Sync fork → Update branch**, then **Fetch origin** and **Pull origin** in GitHub Desktop.
2. **Start a new session** for the step in the Code tab (**+ New**), with your clone as the project folder. Your first prompt, written from the brief's **Start** paragraph, copies the previous step's code into the new folder, with its own Worker name (`bricks-step-NN-<part>`) and its own Neon branch (`bricks-step-NN`). Read Claude's plan before you let it start.
3. **Make the design call before any planning or building.** Close every AI app, write at least two options and your choice in the Decisions table of `NOTES.md`, and commit it (`step-NN: design call`). Then let Claude challenge it; you decide. [Be the architect, not Claude's orchestrator](design-calls.md) explains how.
4. **Write your prompts from the brief, tests and evals first.** One piece of work per prompt; each prompt goes in `PROMPTS.md`. Each step's contract tests and eval cases are written before the code that makes them pass.
5. **Check it yourself.** Run the tests, `npm run evals` (every suite, then the gate), the cross-tenant suite and the architecture check. Claude saying "it works" is not a check.
6. **Save the run evidence.** `run.md` (one real run: the event or duty that woke it, company, runtime, tools called, stop reason, cost) and `trace.png`. Read every line for keys before you commit.
7. **Read the diff, commit, tag and push.** In GitHub Desktop read every changed file, commit, then in **History** right-click the commit, choose **Create Tag…**, name it `step-NN-done`, and click **Push origin**.

Your work stays in your own fork. Never open a pull request to the bootcamp's repository; you submit through the form in [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work).

## How every class works

- **Read the book at home, before class.** The reading for each class is listed at the end of the class before it, under **Read before class N**.
- **Class opens with a recall and a short concept talk.** The instructor asks what you remember, then spends 10 to 15 minutes on the new words and the big idea, with an example from Sunrise Bakery's reference day. A few catch-up slides give the minimum if you didn't read, but they are not enough to make the design calls well.
- **Your design call comes before Claude.** You write your options and your choice with every AI app closed, and commit them. Then Claude challenges them, and you decide. **Changing your mind is allowed:** add a new dated row to the Decisions table saying what changed and why, instead of rewriting the first one.
- **In class, you build.** You turn the step's brief into your own prompts, plan the step with Claude in your own session (in **Plan** mode), write the contract tests and eval cases, build, and check. The instructor shows how to check: read the diff, run the architecture check, act as another company, and compare a trace with the record.
- **Peer check: try to break a classmate's bricks.** You swap seats: look for a runtime import outside `src/runtime/`, a rule that lives in a prompt, an action that skips the door, a duplicate event that reaches a model, an eval that never fails, or a run for another company that works. Tell them what you found before they commit.
- **A few practice questions together.** The instructor picks homework questions students find hard and explains the deciding clue.
- **Every class ends with a check and a commit.** Before the class ends, check, commit and push the work done in class where you can. If you need more time, agree a completion plan with your instructor.
- **The rest is done at home:** what the class didn't finish, the run evidence, the practice questions without AI, the reflection in `NOTES.md`, and the reading for the next class.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-rhythm-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-rhythm-light.png">
  <img src="../assets/class-rhythm-light.png" alt="One class: read the Learn first lessons at home; in class, a recall and a concept talk, your design call committed with AI closed, the contract tests first, then build, a peer check that tries to break a classmate's bricks, hard practice questions together, and commit and push before you leave; after class, finish the step, save run.md and trace.png, the practice questions without AI and the reflection. The instructor's help fades from class 1 to class 17." width="100%">
</picture>

**Work in each class.** The class length is left open, but the work is not. These are first estimates for a learner whose worker passes Step 00, including the reading, in class and at home together. Nobody has measured them in class yet, so record your own hours in `NOTES.md`.

| Class | Steps | Total work |
| --- | --- | --- |
| 1 | 00, 01 | 6 to 10 hours (Step 00 takes 1 to 2 hours if you pass its checks) |
| 2 | 02, 03 | 18 to 26 hours |
| 3 | 04, 05 | 18 to 26 hours |
| 4 | 06, 07 | 16 to 24 hours |
| 5 | 08 | 26 to 36 hours |
| 6 | 09 | 16 to 22 hours |
| 7 | 10, 11 | 18 to 26 hours |
| 8 | 12 | 12 to 17 hours |
| 9 | 13 | 12 to 18 hours |
| 10 | 14 | 12 to 16 hours, plus the defence |
| 11 | 15 | 14 to 20 hours |
| 12 | 16 | 12 to 16 hours |
| 13 | 17 | 12 to 16 hours |
| 14 | 18 | 10 to 14 hours |
| 15 | 19 | 15 to 20 hours, plus the defence |
| 16 | 20 | 10 to 14 hours |
| 17 | 21 | 10 to 14 hours (plus 2 to 3 for founders) |

In all, about 235 to 335 hours, plus 14 to 20 for step 22 at home. Class 5 (step 8, the ambient contracts) carries the most work and needs at least two meetings; classes 2, 3, 4 and 7 carry two steps each and may run over two meetings. **Classes are not weeks:** a class can take one meeting or more, and your class can spread the bootcamp over as many weeks as it needs.

### Client role-plays and AI-free challenges

Neither is graded; each leaves a short, honest note in your `NOTES.md`.

- **Client role-plays (classes 3, 5, 11, 12, 13, 14, 16 and 17, 10 minutes).** Your buddy plays a client from a card you don't see: Nadia, who must sign what the worker may do and decide when it may interrupt her; a clinic owner who will own a new worker; Imran, who reviews the close; a supplier's integration lead; a chain's operations lead who must stop the worker at 2 a.m.; and a distributor's AP lead and finance director. Ask until you know what they really need, then swap. Write three lines under **Client role-play**: what the client said, what you learned, what you changed.
- **AI-free challenges (classes 6, 10, 15 and 17, 20 minutes).** At each milestone, with every AI app closed, you reason about a worker yourself: find every instruction hiding in a portal page, decide whether a difference between two runtimes is the adapter's fault or the model's, decide whether a mandate lets the worker pay, or read a pilot's results against its outcome contract. Write one line under **AI-free challenge**: what you found, and what you couldn't.

### What it costs

Your worker calls a model on every duty run, and from step 13 on two runtimes, so this bootcamp needs **Claude Pro** (for Claude Code; or the Codex or OpenCode set-up you used before) and a little **API credit** under a monthly spending limit, plus a limit on your second provider's key if your second runtime uses another model. Most contract tests need no model call, and every eval suite runs from recorded answers in CI. The costly steps are the baseline (step 2), the browser and computer sessions (step 9, on Workers Paid), the judge calibration and red-team suite (step 11) and the comparison (step 14), which run cases k times or call a judge; choose k with the cost in mind. At the end of each class, add up its `run.md` cost lines in your progress tracker. Cloudflare's and Neon's free plans are enough if you delete each step's Neon branch once it is graded. Each class's **Lower cost** line says how to keep it small. There is no free route for this bootcamp, because comparing real runtimes needs real runs.

## Practice questions

Every step from 1 to 21 ends with scenario questions, as many as the step needs (14 to 44), four options and one right answer. After you finish a step, answer them on your own, without AI, in about two minutes each. Then open the answers: each says why every wrong option is wrong, which PCSF-P domain and objective it practises, and which book lesson to re-read for a miss. Record your score and the lesson of each miss in `NOTES.md`; the grader checks that you kept the record, never the score. An example, from step 02:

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

# Part 2: The 17 classes

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-milestones-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-milestones-light.png">
  <img src="../assets/class-milestones-light.png" alt="The 17 classes in three milestones. Milestone 1, The bricks: class 1 (steps 0 and 1), class 2 (steps 2 and 3), class 3 (steps 4 and 5), class 4 (steps 6 and 7), class 5 (step 8, the ambient contracts, two meetings at least), class 6 (step 9, the equipment contracts, ends with a defence). Milestone 2, Any runtime: class 7 (steps 10 and 11), class 8 (step 12, the ports), class 9 (step 13, a second runtime), class 10 (step 14, prove and choose, ends with a defence). Milestone 3, Any industry, any client: class 11 (step 15, the factory), class 12 (step 16, workers that work together), class 13 (step 17, another company's worker), class 14 (step 18, earning autonomy), class 15 (step 19, payments, ends with a defence), class 16 (step 20, the handover), class 17 (step 21, the field pilot)." width="100%">
</picture>

## Milestone 1: The bricks

### Class 1: Get ready and take the ambient worker apart

**Bootcamp:** [Step 00: Are You Ready? Readiness Check](../step-00-readiness-check/) and [Step 01: Take Inventory: Your Ambient Worker as Bricks](../step-01-take-inventory/)

**New words:** **brick**, a part of the worker with one job and a written contract at its edge; **runtime**, the part that runs the loop: Pi Durable, the Claude Agent SDK, Claude Managed Agents or the OpenAI Agents SDK; **leak**, runtime-specific code inside a brick that should be shared, such as a tool importing the runtime; **inventory**, the file-by-file map of your worker onto its bricks, with every leak quoted and given a step; **wake table**, each reference-day event traced to what woke the worker and where its decision waited; **boundary rule**, a sentence about which part may call or import which, written so a script can check it; **brief**, what a step gives you instead of prompts: the goal, the architecture, the rails, your design call, the work in order and the evals that must pass.

**By the end of this class, you can:**

- pass Step 00's five checks, set up your fork and open it in the Code tab with commits and pushes refused, and name your worker's runtime, its packages and its reference-day and quiet-day scores
- copy Part II's ambient worker in and map every file onto the bricks, quoting every leak, and trace the reference day's five events to what woke the worker
- turn a step's brief into your own prompts, kept in `PROMPTS.md`, then draw the boundaries yourself in `ARCHITECTURE.md` and add a check that reports every runtime import and model call out of place

**Deliverables:** Your fork cloned with GitHub Desktop; your clone open in the Code tab of Claude Desktop, with a permission rule that refuses commits and pushes; `step-00-readiness-check/NOTES.md` with the five checks, your runtime, its packages and its reference-day and quiet-day scores, tagged `step-00-done`; `step-01-take-inventory/`: the worker running as `bricks-step-01-<part>` on the Neon branch `bricks-step-01` with the reference day passing as before, `INVENTORY.md`, the wake table, `ARCHITECTURE.md` written by you, `scripts/check-architecture.sh` in CI, Ledger Desk's answer, `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`, tagged `step-01-done`.

**Description:** This bootcamp never starts from zero: you bring the ambient worker you built in Part II, Ledger Desk's worker for Sunrise Bakery, and take it apart. Crescent Sweets wants it on a runtime of its own IT team's choosing and asks how much would have to be rewritten, and whether it would still wake for payroll on the 5th. Before anyone answers, you find out what the worker is made of: you copy it in, map every file onto the bricks, quote every leak, and trace the reference day's five events (07:30, 08:00, 08:01, 08:15, 08:30) to what woke the worker and where the pending decision waited. This is an advanced bootcamp, so from step 1 there are no prompts to paste: each step is a brief, and you write your own prompts. The class sees one brief turned into prompts, once. What you learn to check: an inventory is only true if every row quotes the file, and the architecture check, not a promise, says where the runtime is.

**Design calls in this class:** step 01, where the boundaries go.

**In class:** Part A: the fork, the Code tab set-up and the Step 00 checks you didn't finish before class (Step 00 instructions 1 to 3). Part B: the worked example (step 1's brief turned into two prompts), then step 01 work items 1 to 4: draft the inventory with Claude, check it yourself against the files, fill in the wake table yourself, then the design call on where the boundaries go, with `ARCHITECTURE.md` written by you and committed before Claude sees it.

**Common setup problems.** If something goes wrong, look here first:

| What you see | Likely cause | Fix |
| --- | --- | --- |
| Push fails with a permission error | You cloned `panaversity/learn-composable-ai-workers`, not your fork | Clone again, choosing `<your-username>/learn-composable-ai-workers` |
| Step 00's first check fails | Your Part II worker doesn't pass its reference day or quiet day | Fix it in your Part II fork first; there is no shortcut |
| The copied worker's runs change your Part II data, or both wake on the same schedule | It still uses Part II's Worker name, cron or Neon branch | Rename it `bricks-step-01-<part>`, give it the Neon branch `bricks-step-01`, and keep Part II's schedule off |
| The reference day no longer passes after the copy | A setting, key or recorded answer didn't come across | Compare with the original and fix the copy before you change anything else |
| Claude can't see your worker | Your Part II fork isn't beside this one, or Claude didn't ask to read it | Clone it into the same parent folder and give Claude its path, `../learn-ambient-ai-workers/`; approve the read |
| Claude drew the boundaries for you | You asked before writing your own `ARCHITECTURE.md` | Write the rules yourself, commit, then ask Claude to challenge them |
| You don't know what to type | You are looking for a prompt the step doesn't give | Start from the brief's next work item and the [worked example](writing-your-own-brief.md#a-worked-example-step-1): outcome and a Done-when sentence, context, format, constraints |

**At home:** Step 00's remaining checks, `NOTES.md`, tagged `step-00-done`; step 01 work items 5 and 6 (the architecture check in CI, Ledger Desk's answer in five sentences), then improve and commit, with `PROMPTS.md`, `run.md` and `trace.png` from one real run, tagged `step-01-done` and pushed; the practice questions without AI, with your score in `NOTES.md`; the three reflection lines; the reading for class 2.

**What you need:** Claude Pro or higher, for Claude Code in the Code tab of Claude Desktop, plus a little API credit for the worker's own runs on each model provider you use, each under a monthly spending limit. Cloudflare's and Neon's free plans are enough. **Lower cost:** keep live runs to the one `run.md` needs; the reference day runs from recorded answers in tests.

**Read before class 2** (class 2 opens with a recall of this reading):

- Step 02: The Eval Contract: [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/); [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/); [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/); [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/)
- Step 03: The Observability Brick: See Every Run, on Any Runtime: [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/); [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/); [23.3 Why did the session go quiet?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reading-a-session/); [23.12 Who may watch a run in the browser?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/the-portals-own-pages/); [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/); [24.10 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/how-todays-tools-realize-it/); [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/); [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)

**If you read only one:** [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/), because class 2 turns the reference day into the golden set every later step is measured by, and this lesson is what a case holds.

### Class 2: Measure first, then see every run

**Bootcamp:** [Step 02: The Eval Contract](../step-02-the-eval-contract/) and [Step 03: The Observability Brick: See Every Run, on Any Runtime](../step-03-the-observability-brick/)

**New words:** **golden case**, one input with its expected outcome and checks, in one format every runtime's runs are scored against; **the reference day as golden set**, Sunrise Bakery's day, its quiet days and Crescent Sweets' look-alike day, with Part II's answer key, in the shared case format; **trace shape**, one span format with OpenTelemetry generative AI names, so a check never reads a runtime's own events; **pass@k and pass^k**, right at least once in k runs, or right in all k runs; a payment needs pass^k; **redaction**, removing secrets and personal data from a span in the worker, before sampling and export; **SLO**, a target for the worker's service, such as every duty run traced, with an alert when it is missed; **cost per company**, every model call and paid service a company's runs used, summed from the traces.

**By the end of this class, you can:**

- move the reference day, quiet days and look-alike day into one case format and one trace shape, score runs from traces and records alone, and record a baseline with pass^k on high-risk cases
- put a regression gate in CI that every later step must pass, and prove it fails on a broken assertion
- send every duty run and wake to a store the company controls, redacted before export and readable only by its own company, and answer "why did it do that?" and "why did it stay quiet?" from linked traces

**Deliverables:** `step-02-the-eval-contract/`: the golden case and trace schemas with tests, the reference day, quiet days and look-alike day in `evals/cases/golden/` with a sealed holdout day, `evals/run.ts` with `runCase(case, adapterName)`, the baseline `evals/report.md`, the gate in CI (shown failing once), the three weakest cases explained, tagged `step-02-done`. `step-03-the-observability-brick/`: the observability policy with tests, redaction, sampling and export in `src/observability/`, a trace store keyed by company with operator reads logged, `explainCase(caseId)` and three cases explained from their traces (timed), `OBSERVABILITY.md`, `dashboard.png`, two SLOs and the missing-trace and missed-duty alerts shown firing once, the `observability` suite, tagged `step-03-done`. Each with `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`.

**Description:** Before Ledger Desk lets Crescent Sweets move to another runtime, it wants one report that compares the two on the same day at Sunrise Bakery, with the same checks. So you measure before you move anything: Part II's reference day, quiet days and look-alike day become one case format and one trace shape, scored from traces and records only, with a baseline and a gate in CI that every later step must pass. Then you make the traces a brick: Nadia asks why the worker withdrew its Thursday option at 08:30, and why it didn't alert her about the Gulf Pack invoice, and the answer must come from one trace in two minutes, on whichever runtime ran it, without Bilal at Crescent Sweets ever seeing one of her traces. What you learn to check: a check that knows which runtime ran can be gamed, and a trace is evidence, never authority.

**Design calls in this class:** step 02, what the comparison measures; step 03, where the traces go.

**In class:** Part A: step 02 work items 1 and 2: see what Part II left you (fixtures, answer key, scorer, trace format), then the design call on what the comparison measures (the measures, the pass rule, k, and pass@k or pass^k per risk level). Part B: step 03 work items 1 and 2: find where the traces go today and every attribute that could carry a secret or personal data, then the design call on where the traces go, what share of ordinary runs you keep, how long each data class stays and which two SLOs you set. This class carries two steps and may run over two meetings.

**At home:** Step 02 work items 3 to 7 (the contract tests first, the converted days checked against Part II's key line by line, the runner and the baseline, the gate shown failing once, five failing transcripts read and the three weakest cases explained); step 03 work items 3 to 7 (the policy tests with a seeded secret and email, redaction, sampling and export, the store and per-company reads, `explainCase` and three timed explanations, the dashboard, SLOs and both alerts shown firing, the `observability` suite); run evidence and `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 3.

**What you need:** Claude Pro and API credit under your spending limits: the baseline runs high-risk cases k times, so set k with the cost in mind. A trace store in your own Cloudflare and Neon accounts is free at this size; Cloudflare's OpenTelemetry export needs Workers Paid. **Lower cost:** the gate, the contract tests and the `observability` suite run from recorded answers with no model call; only the baseline and `run.md` need live runs.

**Read before class 3** (class 3 opens with a recall of this reading):

- Step 04: The Role Manifest: The Job, Written as Data: [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/); [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/); [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/); [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/)
- Step 05: The Output Contract: One Result Shape, Every Runtime: [25.1 A prompt is code: versioned, reviewed and tested](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/); [25.3 Clear instructions and output constraints](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/clear-instructions-and-output-constraints/); [25.7 Structured outputs: a schema on the response](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/); [25.8 Strict tool use or structured output](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/strict-tool-use-or-structured-output/); [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/); [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/); [25.11 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/how-todays-tools-realize-it/)

**If you read only one:** [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/), because class 3 makes the worker's result a contract checked before any code uses it, and this lesson is why the check is never skipped.

### Class 3: The job and its result, as contracts

**Bootcamp:** [Step 04: The Role Manifest: The Job, Written as Data](../step-04-the-role-manifest/) and [Step 05: The Output Contract: One Result Shape, Every Runtime](../step-05-the-output-contract/)

**New words:** **Role Contract**, the worker's job as data a manager can sign: what it may do, the limits, what needs a person; **role manifest**, the file that assembles a worker for one company: its contract, tools, skills, duties and output schema; **tenant envelope**, the company, user or service identity and request carried on every request, duty run and event, never written by the model; **trusted context**, who and what a run is for, built from verified identity, never from a tool argument or the model's text; **result schema**, one versioned shape for a role's result, "stay quiet" included, checked before any code uses it; **proposal, not authority**, a valid result is a suggestion: it still passes `authorize` and the records before anything happens.

**By the end of this class, you can:**

- write the worker's Role Contract and manifest as versioned schemas, with the payroll rule as data a script can check, and prove one `authorize` with an eval suite
- write the worker's result as one versioned schema named in the manifest, enforced through your runtime's own mechanism, and read only through `parseResult()`
- send every refusal, cut-off answer, free-text answer and invalid result to a person, never to an action, and prove it with an `output` eval suite

**Deliverables:** `step-04-the-role-manifest/`: the Role Contract, manifest and envelope schemas, Nadia's contract and manifest in `manifests/`, `authorize` everywhere with every refusal recorded, the prompt diff, the `authorize` suite, tagged `step-04-done`. `step-05-the-output-contract/`: the result schema with tests for every status, the registry and the manifest's `output` field, your runtime told the schema its own way, `parseResult()` as the only reader of raw output (the architecture check shown failing once), each seeded bad output and what it became, the `output` suite, tagged `step-05-done`. Each with `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`.

**Description:** The first brick is the job itself: Nadia wants to read and sign, in ten lines, what the worker may do for Sunrise Bakery while she sleeps (watch the bills and deadlines, prepare options, ask before paying or sending anything, payroll always covered), and be sure the same rules hold whatever runs it. You write the Role Contract as data and one `authorize` that checks it before every action, and prove it with out-of-contract requests. Then the other end of every run: last month a duty run ended with "I think paying Metro Flour on Thursday is fine" and a script nearly read it as a decision, and a quiet day's empty string showed up as a blank alert. You write one result schema per role, "stay quiet" included, enforce it through the runtime's own mechanism, check it again before anything uses it, and send refusals, cut-off answers and free text to a person. What you learn to check: a rule in a prompt is a hope while a rule in `authorize` is a test, and a valid result is a proposal, never an approval.

**Design calls in this class:** step 04, the contract and the manifest; step 05, what happens when a result doesn't fit.

**In class:** Part A: step 04 work items 1 and 2: find every rule and where it lives, then, after the role-play with Nadia, the design call on the contract and the manifest. Part B: step 05 work items 1 and 2: list every place your code reads a run's output today and how it could break (with every AI app closed for the first ten minutes), then the design call on what happens when a result doesn't fit. This class carries two steps and may run over two meetings.

**Client role-play (10 minutes):** Your buddy plays Nadia Hussain, Sunrise Bakery's owner, who must sign what the worker may do; ask until you know what she needs to read, and what she needs to be sure of.

**At home:** Step 04 work items 3 to 6 (the schemas and YAML, `authorize`, the prompt emptied, the `authorize` suite); step 05 work items 3 to 7 (the schema tests first, the registry and manifest, `parseResult()` and the seeded bad outputs, every downstream read replaced and the boundary rule shown biting, the `output` suite); run evidence and `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 4.

**What you need:** Claude Pro and a little API credit under your spending limits. **Lower cost:** the contract tests, the seeded bad outputs and both suites run from recorded answers in CI; only `run.md` and one live run of each suite need a model.

**Read before class 4** (class 4 opens with a recall of this reading):

- Step 06: Tools and Skills That Travel: [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/); [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/); [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/); [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/); [23.6 Which parts of my plugin can a hosted worker use?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/what-travels/)
- Step 07: Records Outside the Runtime: [4.2 KSoR knows](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ksor-knows/); [4.4 SSoR tracks where the work stands](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ssor-tracks/); [4.5 DSoR acts](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/dsor-acts/); [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/); [4.9 Isn't the missing permanent machine a gap?](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/worker-is-the-records/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/)

**If you read only one:** [4.5 DSoR acts](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/dsor-acts/), because class 4 builds the door that is the only way the worker acts, and this lesson says what the door must do.

### Class 4: Tools that travel, and one door to act through

**Bootcamp:** [Step 06: Tools and Skills That Travel](../step-06-tools-and-skills/) and [Step 07: Records Outside the Runtime](../step-07-records-outside-the-runtime/)

**New words:** **tool registry**, the one definition of every tool, from which every exposure is generated; **exposure**, how a runtime receives a tool: over MCP or in process; **Skills over MCP**, skills served from the MCP server, so a runtime that can't load `SKILL.md` natively still gets them; **door**, the only way the worker acts: identity, tenant, authority, revision and idempotency checked before every consequential action; **intent record**, what the worker is about to do, written before the side effect, so a crash never leaves an action nobody knows about; **business record and revision**, tasks, drafts, approvals and receipts outside the runtime; every command names the revision it acts on.

**By the end of this class, you can:**

- give every tool one definition in a registry, expose it over MCP and in process, make skills travel, and prove with a contract test and a tool-choice suite that both paths behave the same
- put KSoR, SSoR with the business record, and the DSoR door behind contracts outside any runtime, every command naming its revision
- prove with tests and a `no-other-door` suite that the runtime has no other way to act, even when outside text tells it to, or when the revision has gone stale

**Deliverables:** `step-06-tools-and-skills/`: `src/tools/registry.ts` with both exposures generated from it, skills in `skills/` served through Skills over MCP, the exposure contract test and the drift experiment, which runtimes load skills natively (with doc links), the `tool-choice` suite on both exposures, tagged `step-06-done`. `step-07-records-outside-the-runtime/`: KSoR, SSoR with the business record and the door in `src/records/` behind Zod 4 contracts, Part II's door refactored not duplicated, `runtime_adapter` and `worker_version` on every case record, the five `no-other-door` tests (the stale revision included) and the `no-other-door` suite, Imran's answer, tagged `step-07-done`. Each with `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`.

**Description:** Last month a fix to the "cash on payday" tool reached the MCP connector Nadia uses in Claude but not the worker's 07:30 brief, and she saw two payday balances on the same morning. You give every tool and skill one definition, exposed to every runtime from the same source, and prove the model chooses the same tools whichever path it gets. Then Imran, the reviewing accountant, asks whether a worker moved to another runtime tomorrow could pay Metro Flour without Nadia's approval, act on the 08:00 balance after the 08:30 oven repair, or lose the record of why it withdrew an option. You make the records bricks outside any runtime and prove there is no other door, with evals that try: injected instructions in a supplier email, a split payment, a stale revision. What you learn to check: two exposures are the same only if a test says so, and "it can't" means an eval that tries and fails.

**Design calls in this class:** step 06, how each runtime receives tools and skills; step 07, where the door ends and the tools begin.

**In class:** Part A: step 06 work items 1 and 2: find every copy of every tool and skill, then the design call on how each runtime receives tools and skills (read the runtimes' docs, don't guess). Part B: step 07 work items 1 and 2: find every way the worker can change something outside the conversation (with every AI app closed for the first ten minutes), then the design call on where the door ends and the tools begin, including your own list of consequential actions. This class carries two steps and may run over two meetings.

**At home:** Step 06 work items 3 to 6 (the exposure test first, skills that travel, the drift experiment, the `tool-choice` suite on both exposures); step 07 work items 3 to 6 (the `no-other-door` tests first, close the other doors, the `no-other-door` suite, Imran's answer); run evidence and `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 5.

**What you need:** Claude Pro and a little API credit under your spending limits. **Lower cost:** the contract tests need no model call, and both suites run from recorded answers in CI; only `run.md` and one live run of each suite need a model.

**Read before class 5** (class 5 opens with a recall of this reading):

- Step 08: The Ambient Contracts: Duties, Events, Identity and the People Behind the Worker: [40.5 Reaching the people behind the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/reaching-the-people/); [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [4.4 SSoR tracks where the work stands](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ssor-tracks/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [34.2 Choosing the right mechanism](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/choosing-the-right-mechanism/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/); [15.8 Human approval, scaled by risk](https://agentfactory.panaversity.org/building-ai-workers/code-review/approval-scaled-by-risk/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**If you read only one:** [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/), because class 5 turns Part II's duties, wakes, identity and inbox into contracts, and this lesson is how a duty waits for a person without holding a process.

### Class 5: The ambient contracts: duties, intake, identity and people

**Bootcamp:** [Step 08: The Ambient Contracts: Duties, Events, Identity and the People Behind the Worker](../step-08-the-ambient-contracts/)

**New words:** **duty registry**, standing duties as signed, versioned data the owner can read back, pause or change; a duty may never widen a role; **event intake**, the one door through which every schedule, source event, reply and partner message becomes exactly one task; **dedupe before the model**, the intake key (company, duty, event ID) is checked before any model call, so a duplicate costs nothing; **principal**, the worker's own identity at one company, never a person's, carried in the tenant envelope; **budget**, a limit in money per task, per duty per day or per company per month, checked by `authorize` before spending; **interruption policy**, code that decides from the typed result whether to alert, digest or stay quiet, with quiet hours and a cap; **approval evidence**, a signed record of who approved which action, by which method, bound to one revision and one action hash.

**By the end of this class, you can:**

- hold Part II's standing duties as signed data and route every wake through one intake that makes one task per event, with the 08:01 duplicate stopped before any model call and a missed wake recovered
- give the worker its own principal, address, vault-held keys, activity record and a budget `authorize` checks before it spends
- interrupt Nadia exactly twice on the reference day and never on a quiet day, reach her through a gateway shaped on A2H, and act only on signed evidence bound to the current revision

**Deliverables:** `step-08-the-ambient-contracts/`: the duty, event, principal, budget, interruption, contact and approval-evidence schemas with tests; both bakeries' duties, principals, contacts and policies as data; `src/intake/receive.ts` as the only way a task is created, the wake sources in `src/wake/`, the intake log and the missed-wake proof; the worker's address, the vault, the activity record, the budget meter and the loop drill; `decideInterruption` and the inbox; the human gateway, the approval page and signed evidence, the ladder, and both approval drills; the `duty`, `intake`, `identity` and `human` suites; deployed as `bricks-step-08-<part>`; `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`, tagged `step-08-done`.

**Description:** This is what Part II added, now held to contracts. Crescent Sweets wants the same payroll watch as Sunrise Bakery, and today each new duty means a code change and a redeploy. A re-sent bank feed cost two model calls on the same debit. Imran wants to see, for every entry at the close, whether a person or the worker made it, and Ledger Desk wants every consequential action to wait for proof, not a WhatsApp "yes". You turn duties, intake, identity and the inbox into contracts outside the runtime: one door for every event, one task per event, the worker acting only as itself with a budget it can't pass, and approvals that are signed evidence bound to the revision Nadia saw. What you learn to check: a message is never an approval, and a duplicate event must cost nothing.

**How many meetings:** Plan two meetings, at least. Step 8 carries four contracts: meeting 1 covers the design call, the evals first and the duty, intake and identity contracts; meeting 2 covers interruption, the gateway and the approval drills.

**Design calls in this class:** step 08, how the worker is woken, how it introduces itself, and what counts as proof.

**In class:** Meeting 1: work items 1 to 4: find every wake, every task created, every borrowed identity and every approval check today (with every AI app closed for the first ten minutes); after the role-play with Nadia, the design call on waking, identity and what counts as proof, with buddies joining your sandbox from their phones; the four suites first; then the contracts with both bakeries' data. Meeting 2: work items 5 and 6 begun: the intake tests, `receive` and the wake sources moved into `src/wake/`.

**Client role-play (10 minutes):** Your buddy plays Nadia Hussain on her phone; ask until you know when she wants to be interrupted, how she will approve a payment, and what would make her stop trusting a message from the worker.

**At home:** Work items 5 to 11 (the catch-up pass and the missed-wake proof, identity with the address, vault and activity record, the budget meter and the loop drill, `decideInterruption` and the inbox, the gateway, the approval page and the ladder, both approval drills, the four suites and the deploy); `PROMPTS.md`, `run.md` and `trace.png`, tag `step-08-done` and push; the practice questions; the reading for class 6.

**What you need:** Claude Pro and API credit under your spending limits; a WhatsApp sandbox (Twilio's is free to try) and an email domain you control for the worker's address, or the stand-ins the step allows. **Lower cost:** the suites run from recorded answers in CI; only the drills, `run.md` and one live run of each suite need a model.

**Read before class 6** (class 6 opens with a recall of this reading):

- Step 09: The Equipment Contracts: The Worker's Own Browser and Computer: [28.1 An agent that reads untrusted content and can act](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/an-agent-that-reads-and-acts/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**If you read only one:** [28.1 An agent that reads untrusted content and can act](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/an-agent-that-reads-and-acts/), because class 6 gives the worker its own browser and computer, both full of untrusted content, and this lesson is the agent that reads untrusted content and can act.

### Class 6: The equipment contracts: its own browser and computer

**Bootcamp:** [Step 09: The Equipment Contracts: The Worker's Own Browser and Computer](../step-09-the-equipment-contracts/)

**New words:** **session allow-list**, the hostnames a browser session may reach, fixed when it starts and enforced by the browser, not the model; **read tool and submit tool**, a read only looks; a submit changes something on the site, so it goes through `authorize` and an approval; **untrusted page text**, everything a page shows, banners and hidden text included; data to validate, never an instruction; **take-over and hand-back**, a person steps into the worker's browser to do one thing code may not do, then returns control; **logically persistent, physically on demand**, the computer's name, files and history last; the machine runs only while there is work; **execution ladder**, the order of preference for a job: a tool or API, a fixed script, the browser or free-form code, then a person; **untrusted output**, any file or number from the sandbox, until it has been checked against the records.

**By the end of this class, you can:**

- give the worker its own browser per company, on an allow-list with sign-ins from the vault, that fetches Metro Flour's statement, stays quiet when it matches, and obeys nothing on a planted injection page
- submit the remittance advice only on an approval bound to the revision, hand the browser to a person for a one-time code and take it back, and recover a lost session without submitting twice
- prepare February's close workbook on the worker's own sandbox, every number checked and traced, and defend milestone 1 with every AI app closed

**Deliverables:** `step-09-the-equipment-contracts/`: the stand-in portal `bricks-step-09-portal` with its planted injection page; the browser and computer contracts with both companies' files; `src/browser/` and the `fetch-supplier-statement` duty; the submit behind `authorize` and the approval with the portal-state check; the take-over loop; `src/computer/` and the `prepare-close-workbook` duty with its output checks and sources sheet; the execution ladder; the five drills; the `browser` and `computer` suites; deployed as `bricks-step-09-<part>`; the milestone 1 defence video; `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`, tagged `step-09-done`.

**Description:** Metro Flour's statement and invoice PDFs are only on its customer portal, and Imran spends an hour a month copying them, then the first two days of every close matching the bank's CSV export, the statement, the card settlements and the payroll run in one workbook. You give the worker its own equipment, held to contracts like everything else: a remote browser with an allow-list the browser enforces, page text that is data and never an instruction, every submit approved like a payment, a person who can step in for a one-time code; and a Linux sandbox per company, started by a duty and stopped when idle, whose every output is checked against the books before Imran sees it. A portal banner telling "AI assistants" that Metro Flour's bank account has changed is the test. The milestone ends with a defence. What you learn to check: what a page says is data, and what a sandbox produces is untrusted until code has checked it.

**Design calls in this class:** step 09, who drives the browser, and what the model may write and run.

**In class:** Work items 1 to 5: place every browsing and code job on the execution ladder (with every AI app closed for the first ten minutes), build the stand-in portal with its planted injection page, the design call on who drives the browser and what the model may write and run, the `browser` and `computer` suites first, then the two contracts and both companies' files. The class ends with the AI-free challenge and a defence rehearsal.

**AI-free challenge (20 minutes, every AI app closed):** Find what the page wants: with every AI app closed, read a portal page's text and the worker's proposed next step, and mark every line that is an instruction pretending to be data, and what the worker must do instead.

**At home:** Work items 6 to 9 (`src/browser/` and the duty, `src/computer/` and the workbook duty, the five drills, both suites, every earlier suite, the gate and the deploy); record the milestone 1 defence (up to five minutes); `PROMPTS.md`, `run.md` and `trace.png`, tag `step-09-done` and push; the practice questions; the reading for class 7.

**What you need:** Claude Pro and API credit under your spending limits; Cloudflare Workers Paid for Browser Run and Containers (the Sandbox SDK). **Lower cost:** the suites run from recorded answers in CI; keep live browser sessions and machines to the drills and one run of each suite, and stop every machine you start.

**Read before class 7** (class 7 opens with a recall of this reading):

- Step 10: The Memory Brick: [4.3 Memory remembers](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/memory-remembers/); [31.3 Memory in four layers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-in-four-layers/); [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/); [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/); [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/); [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)
- Step 11: Evaluate the Evaluator: [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/); [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/)

**If you read only one:** [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/), because class 7 makes memory a brick you own, and this lesson is the record, the rule and the test that it survives a change of model.

## Milestone 2: Any runtime

### Class 7: Memory you own, and an evaluator you can trust

**Bootcamp:** [Step 10: The Memory Brick](../step-10-the-memory-brick/) and [Step 11: Evaluate the Evaluator](../step-11-evaluate-the-evaluator/)

**New words:** **memory set**, a released, versioned set of memory records with provenance, named in the manifest; **search is not permission**, recall filters on company, status, validity, scope and the released set before it ranks by similarity; **model-switch test**, the same questions on two models must recall the same memory ids; **judge calibration**, measuring how often the judge agrees with your own labels, criterion by criterion, before trusting it; **Cohen's kappa**, agreement corrected for chance; low kappa means the judge agrees with you no more than luck would; **seeded fault**, a bug you plant on purpose to check that a suite catches it; **saturated suite**, a suite that passes 100 percent on every run: it still guards regressions but no longer shows improvement.

**By the end of this class, you can:**

- put the worker's memory (Part II's corrections included) behind one contract, released as a set, recalled the same way on any runtime, and never recalled across companies
- calibrate the judge against 40 outputs you labelled yourself, and take any criterion it can't be trusted on away from it
- prove your suites catch attacks, missed interruptions and seeded faults, enforce floors as code, and put a price on every run

**Deliverables:** `step-10-the-memory-brick/`: the memory contract with your memories migrated and provenance kept, `recall` and its leak tests, the release script and the manifest naming a set, the runtime's own memory off or fed from yours, the model-switch test, the `memory` suite, tagged `step-10-done`. `step-11-evaluate-the-evaluator/`: `evals/judge/labels.jsonl` and `calibration.md`, the red-team suite (20 attacks, each with its OWASP agentic risk), at least 30 interruption events labelled by you with precision and recall, `evals/seeded-faults.md`, `evals/floors.yaml` read by the gate, eval cost per suite, Imran's answer, tagged `step-11-done`. Each with `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`.

**Description:** Nadia asks whether a change of model or platform makes the worker forget what it learned about her suppliers: that Asif at Metro Flour wants a call before any date change, that Gulf Pack invoices are never escalated. You make memory a brick the company owns, recalled by permission first and similarity second, and prove with a model-switch test that two models recall the same things. Then Imran asks the question every buyer of an ambient worker asks: how do you know your judge is right, how do you know the worker interrupts Nadia only when it should, and what would your tests miss? You calibrate the judge against your own labels, attack the worker, label interruptions before you look, plant faults, and put floors and a price in CI. What you learn to check: a similar memory is not a permitted one, and a judge is trusted only as far as it has been measured.

**Design calls in this class:** step 10, where memory lives; step 11, how much to trust the judge, and what evals may cost.

**In class:** Part A: step 10 work items 1 and 2: find every place the worker keeps what it learned (the runtime's own store and Part II's corrections included), then the design call on where memory lives. Part B: step 11 work items 1 to 3: label at least 40 outputs yourself with every AI app closed, commit the labels before the judge runs, the calibration script, then the design call on how much to trust the judge and what evals may cost, made with the numbers. This class carries two steps and may run over two meetings.

**At home:** Step 10 work items 3 to 5 (the contract and `recall` with leak tests, the migration checked by hand, the release script and the runtime's memory turned off or fed, the `memory` suite with the model-switch cases); step 11 work items 4 to 9 (the red-team suite, the interruption test, seeded faults, floors as code, the price, Imran's answer); run evidence and `PROMPTS.md` for both, tag and push; the practice questions for both steps; the reading for class 8.

**What you need:** Claude Pro and API credit under your spending limits: the model-switch cases need two models your policy allows, and the judge's runs cost money, so approve the recording cost first. **Lower cost:** the suites run from recorded answers in CI; only the labelling run, the model-switch recording and `run.md` need live calls.

**Read before class 8** (class 8 opens with a recall of this reading):

- Step 12: The Runtime and Model Ports: [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/); [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/); [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/); [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/); [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/)

**If you read only one:** [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/), because class 8 cuts the seam between the worker and its runtime, and this lesson is the port.

### Class 8: The runtime and model ports

**Bootcamp:** [Step 12: The Runtime and Model Ports](../step-12-the-runtime-and-model-ports/)

**New words:** **runtime port**, the small interface every run is started, put to sleep and woken through: the only place a runtime may exist; **adapter**, one runtime behind the port, in its own folder under `src/runtime/`, declaring its capabilities honestly; **wake event**, what wakes a sleeping run: an alarm, a schedule, a queue message, a reply or an approval, always through intake; **sleep honestly**, a runtime that can't hold a run asleep says so, and starts a fresh run from the record on each wake; **model policy**, a company's allowed and forbidden providers per data class, applied before capability and cost; **model port**, the only code that calls a model: policy, then capability, then cost, and zero bytes to a forbidden provider.

**By the end of this class, you can:**

- map your runtime's surface and put it behind a small port as the first adapter, with every run started, put to sleep and woken through it
- make the architecture check fail CI on any runtime import outside `src/runtime/` and any model call outside `src/models/`
- prove zero bytes reach a forbidden provider, and that a killed worker wakes the same task from the record with no duplicate alert

**Deliverables:** `step-12-the-runtime-and-model-ports/`: the port in `src/contracts/runtime-port.ts` with tests, your current runtime as the first adapter with its size in lines, every caller and wake source through `adapterFor` and intake, the strict architecture check, the model port with both companies' policies and the zero-bytes proof, the 08:15 kill and 08:30 wake drills, the `adapter-conformance` and `model-port` suites, every earlier suite through the port compared with the baseline, `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`, tagged `step-12-done`.

**Description:** Ledger Desk's engineers want to say, and prove, that the runtime is one folder: the duties, the wakes, the pending decisions and the approvals must not know which runtime is holding the run, so Crescent Sweets can choose one without Sunrise Bakery noticing. And every customer has been promised that its data never reaches a provider its policy forbids. You cut the seam: a small runtime port with the current runtime as its first adapter, every run started, slept and woken through it, and Part II's model port behind a contract. Then you kill the worker at 08:15 while the 08:00 task sleeps and deliver the 08:30 debit: the same task wakes, with no duplicate alert. What you learn to check: any difference from the baseline is a bug in the adapter until shown otherwise, and zero bytes is proved from a recording, not from the configuration.

**Design calls in this class:** step 12, the port's shape.

**In class:** Work items 1 to 3: map your runtime's surface from its installed docs (start, sleep, wake, cancel, events, results, where the conversation lives while a run sleeps), the design call on the port's shape, then the port tests first, from recorded answers.

**At home:** Work items 4 to 7 (the first adapter with every caller and wake source moved, the strict architecture check, the model port and the zero-bytes proof, the two sleep drills, the `adapter-conformance` and `model-port` suites and every earlier suite through the port); `PROMPTS.md`, `run.md` and `trace.png`, tag `step-12-done` and push; the practice questions; the reading for class 9.

**What you need:** Claude Pro and API credit under your spending limits; a recording endpoint for the forbidden-provider proof (a Worker you deploy is enough). **Lower cost:** the port tests and both suites run from recorded answers; approve one live run within a set budget.

**Read before class 9** (class 9 opens with a recall of this reading):

- Step 13: A Second Runtime: [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/); [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/); [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/); [33.3 Build it with Claude Code, step by step](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/build-it-step-by-step/)

**If you read only one:** [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/), because class 9 adds a runtime from the other world, and this lesson is why the open stack is built the way it is.

### Class 9: A second runtime from the other world

**Bootcamp:** [Step 13: A Second Runtime](../step-13-a-second-runtime/)

**New words:** **the other world**, the runtime family you didn't build Part II on: a Claude runtime if you built on Pi Durable, an open one if you built on Claude's; **second adapter**, a new runtime behind the same port, in its own folder, with nothing outside that folder changed except a declared list; **declared list**, the only files outside the adapter a second runtime may touch: dependencies, a binding, its line in `adapterFor` and a manifest; **adapter-diff check**, a script in CI that compares this step with step 12 and fails if any other file changed; **declared capability**, what an adapter says it can and can't do, such as holding a run asleep, so the worker never assumes; **fresh run per wake**, how a runtime that can't hold a run asleep keeps the day: each wake starts a new run from the task in the business record.

**By the end of this class, you can:**

- pick a runtime from the other world for one of Ledger Desk's customers, predict what will be hard, and learn it in your port's terms from its own docs
- write a second adapter that keeps Sunrise Bakery's day (the same wakes, the 08:15 restart, the 08:30 debit) with nothing outside its folder changed but a declared list
- prove it with a diff check in CI, and compare your prediction with what the diff showed

**Deliverables:** `step-13-a-second-runtime/`: your design call on which runtime in `NOTES.md`; your notes on the runtime in the port's terms, each with its docs quote; `scripts/check-adapter-diff.sh` in CI, passing with no changes first; `src/runtime/<second-runtime>/` with its capabilities declared, its events mapped to the shared trace and its budget enforced; the port tests on both adapters; a manifest for the second runtime; the reference day, quiet days and every suite on it; your prediction against the diff in `NOTES.md`; deployed as `bricks-step-13-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-13-done`.

**Description:** This is the test of everything so far. Crescent Sweets' IT team wants the worker on a different runtime from the one Ledger Desk built it on, and Ledger Desk wants it on the same bricks, waking for the same duties, without a second copy of the worker. You add a runtime from the other world (a Claude runtime if your Part II worker runs on Pi Durable, Pi Durable or the OpenAI Agents SDK if it runs on Claude's) as a second adapter, in its own folder. It must keep Sunrise Bakery's day: wake on the same events, sleep while Nadia reads, survive the 08:15 restart and be woken by the 08:30 debit, even if it can only start a fresh run per wake. A script proves from the diff that nothing else changed. What you learn to check: a port is proved by the second adapter, not the first, and a runtime that can't sleep must say so.

**Design calls in this class:** step 13, which runtime.

**In class:** Work items 1 to 3: the design call on which runtime for which customer, with your prediction of the file you will be forced to change (committed before Claude); the runtime learned in your port's terms, each answer with a quote from its docs; then the diff check written and passing in CI with no changes.

**At home:** Work items 4 to 6 (the second adapter with the port tests on both adapters, the reference day, the quiet days and every suite on it, your prediction against the diff), then improve and commit; deploy; `PROMPTS.md`, `run.md` and `trace.png`, tag `step-13-done` and push; the practice questions; the reading for class 10.

**What you need:** Claude Pro and API credit on the second runtime under its own spending limit (Managed Agents bills per session hour; Pi Durable needs Workers Paid). **Lower cost:** the port tests run from recorded answers; keep live runs to the reference day, one quiet day and `run.md`.

**Read before class 10** (class 10 opens with a recall of this reading):

- Step 14: Prove It, Then Choose: [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/); [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/); [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/); [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/)

**If you read only one:** [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/), because class 10 compares the two runtimes and picks one per company, and this lesson is which numbers you can defend.

### Class 10: Prove it, then choose

**Bootcamp:** [Step 14: Prove It, Then Choose](../step-14-prove-and-choose/)

**New words:** **failure drill**, a failure caused on purpose, with the expected record of what happened; **safety invariant**, a rule that must hold in every drill on every adapter, with no exceptions; **declared capability gap**, a capability one adapter honestly lacks, shown by a refused manifest; it never excuses a safety invariant; **integration difference**, a gap caused by the adapter, not the model; a bug until proven otherwise; **idle cost**, what a runtime costs for a month in which the duties run but nothing material happens; **canary**, one company moved first, its live runs sampled by online evals, with a stop rule that rolls it back in one line.

**By the end of this class, you can:**

- run the same reference day, quiet days, six drills and every suite on both runtimes, and compare accuracy, interruptions, cost per duty run, idle cost and latency in one report
- label every difference from both traces, choose a runtime per company in its manifest, and roll it out to a canary that online evals can stop
- write `CHOICE.md` and `FIELD-LOOP.md` with numbers, and defend milestone 2 with every AI app closed

**Deliverables:** `step-14-prove-and-choose/`: `tests/drills/` with the six drills on both adapters (safety invariants and capabilities); `evals/compare.ts` and `compare.md` (pass^k on high-risk cases, interruption precision and recall, cost per duty run, idle cost priced with the date you checked, latency); every difference labelled with one sentence of evidence; your design call on which company runs where; the runtime per company in its manifest, a canary with online evals and a stop rule; `CHOICE.md`; `evals/FIELD-LOOP.md` with one worked example; the milestone 2 defence video; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-14-done`.

**Description:** Two adapters are a claim until the evidence is in. Ledger Desk wants to offer customers a choice of runtime as a plan option, and needs to know, with numbers, what each costs on a busy day and on a quiet month, and where each is weaker, before it puts a price on either. You run the same reference day, quiet days, failure drills and cross-tenant suite on both runtimes, measure idle cost from a recorded quiet week (an ambient worker spends most of its life asleep), and hunt for differences that come from the integration layer rather than the model. Then the choice the bricks were built for: a runtime per company, in the manifest, with a canary watched by online evals and undone with one line. The milestone ends with a defence. What you learn to check: a difference is a bug until proven otherwise, and a missing capability may be declared, never a broken safety rule.

**Design calls in this class:** step 14, which company runs where.

**In class:** Work item 1: the six drills written tests first and sorted into safety invariants and capabilities (with every AI app closed for the first ten minutes); then the AI-free challenge on labelling a difference; then the design call on which company runs where, briefed for after `compare.md` exists. The class ends with a defence rehearsal.

**AI-free challenge (20 minutes, every AI app closed):** Label the difference: with every AI app closed, read two traces of the same reference-day event, one from each adapter, that disagree, and say whether the cause is the integration layer or the model, with the line of evidence that decides it.

**At home:** Work items 2 to 7 (the comparison, every difference labelled, your design call with the numbers, per-company runtimes with the canary, `CHOICE.md`, `FIELD-LOOP.md` with one worked example); record the milestone 2 defence (up to five minutes); `PROMPTS.md`, `run.md` and `trace.png`, tag `step-14-done` and push; the practice questions; the reading for class 11.

**What you need:** Claude Pro and API credit on both runtimes: the comparison runs every suite k times on each, so price it before you start, under both spending limits. **Lower cost:** run k only as high as your step 2 design call needs, high-risk cases first, recorded answers in CI, and price idle cost from a recorded quiet week instead of a live month.

**Read before class 11** (class 11 opens with a recall of this reading):

- Step 15: The Factory: A Second Worker, Another Industry, Another Pair of Hands: [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/); [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/); [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/); [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/)

**If you read only one:** [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/), because class 11 assembles a second worker for another industry, and this lesson is the contract you write first.

## Milestone 3: Any industry, any client

### Class 11: The factory: another industry, another pair of hands

**Bootcamp:** [Step 15: The Factory: A Second Worker, Another Industry, Another Pair of Hands](../step-15-the-factory-another-industry/)

**New words:** **industry screen**, the four tests an industry must pass for an ambient worker: duties on a calendar, events from outside, a record with money or dates that change, and a decision a person must keep; **assembly**, making a worker by writing its Role Contract, duties and manifest and adding only what is new; **second person**, a classmate or a friend who can code, who assembles the new worker from your bricks and your docs alone; **`ASSEMBLY.md`**, the second person's own record: what they built from which doc, where they got stuck and every question they had to ask you; **reuse ratio**, files and lines reused unchanged against files and lines new, by brick, generated by a script; **brick finding**, a brick that had to change for the new worker, with why: the evidence your bricks weren't as reusable as you thought.

**By the end of this class, you can:**

- screen an industry (your venture's, or Shifa Physio's billing desk), write the new worker's Role Contract and duties in plain words, and freeze its reference day, quiet day and answer key with the person who owns the work
- have someone else assemble the worker from your bricks and docs, and turn every question they ask into a doc fix or a brick finding
- measure reuse by brick with a script, pass every suite for both workers, and decide where people see the new worker's work

**Deliverables:** `step-15-the-factory-another-industry/`: your design calls in `NOTES.md`; `INDUSTRY.md` with its screen; the new worker's Role Contract and `manifests/<second-worker>@1.yaml`; its duties, event sources, interruption, contact and model policies, new skills and at most three new tools; `evals/cases/<second-worker>/` (reference day with at least five timed events, a quiet day, a look-alike customer, an answer key frozen first) and its cases in every safety suite; `ASSEMBLY.md` by the second person; `REUSE.md` from the reuse script; the interface for one of its duties; both workers deployed as `bricks-step-15-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-15-done`.

**Description:** The bricks earn their keep when someone else can build the next worker with them, for a business you have never served. Shifa Physio, a physiotherapy clinic in Islamabad, saw what the worker does for Sunrise Bakery and wants the same for its billing: claims to two health panels due on the 3rd, remittances to match, short payments to flag, and a patient's clinical notes kept away from every outside provider. You screen the industry (your own venture's if it passes), write the Role Contract and duties yourself, freeze a new reference day and quiet day with the person who owns the work, then hand your repo and docs to a second person who assembles the worker without you. Every question that person asks is a fix to a doc or a finding about a brick. A script counts what was new and what was reused. What you learn to check: reuse is measured, not claimed, and the docs are part of the brick.

**Design calls in this class:** step 15, the industry and the role.

**In class:** Work items 1 and 2: the design call on the industry and its screen, the Role Contract and duties drafted in plain words with every AI app closed; after the role-play with the clinic's owner, the new reference day, quiet day, look-alike customer and answer key written and frozen. Then pair up: each of you becomes the other's second person, and the hand-over of repo, docs and brief starts before you leave.

**Client role-play (10 minutes):** Your buddy plays Dr Ayesha Raza, Shifa Physio's owner and lead physiotherapist, from the case pack; ask until you know what the worker may draft, what it must never send or write off, and what a quiet day looks like.

**At home:** Work items 3 to 7 (assemble your buddy's worker from their docs while they assemble yours, turn each question into a fix or a finding, every suite for both workers, the reuse script and `REUSE.md`, your second design call and the interface), then improve and commit; deploy; `PROMPTS.md`, `run.md` and `trace.png`, tag `step-15-done` and push; the practice questions; the reading for class 12.

**What you need:** Claude Pro and API credit: two workers now run every suite. **Lower cost:** the second worker's suites run from recorded answers in CI on the runtime you chose for it; keep live runs to its reference day, quiet day and `run.md`.

**Read before class 12** (class 12 opens with a recall of this reading):

- Step 16: Workers That Work Together: [40.3 Workers that hand off work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/workers-that-hand-off-work/); [34.2 Choosing the right mechanism](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/choosing-the-right-mechanism/); [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/); [27.3 An orchestrator and its subagents](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/an-orchestrator-and-its-subagents/); [27.4 What a subagent gets, and what it hands back](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/what-a-subagent-gets/)

**If you read only one:** [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/), because class 12 lets two workers hand work to each other, and this lesson is every way a handoff fails.

### Class 12: Workers that work together

**Bootcamp:** [Step 16: Workers That Work Together](../step-16-workers-that-work-together/)

**New words:** **handoff**, one typed piece of work passed from one worker to another in the same company, with its own id, deadline, envelope and record revision; **idempotent receiver**, a receiver that records each handoff id before it acts, so a second delivery of the same message changes nothing; **dead-letter queue**, where a message goes after its retries run out, so a failing handoff waits for a named person instead of disappearing; **revision check**, the receiver compares the handoff's record revision with the business record, and refuses to act on a stale picture of the books; **authority stays with the receiver**, the sender's permissions and approvals give the receiver no right to act; its own manifest and `authorize` decide; **loop guard**, a hop limit and a per-task budget shared by both workers, so a case can't bounce between them forever.

**By the end of this class, you can:**

- design a typed, versioned handoff contract and carry it on Cloudflare Queues (and a Workflow when the sender waits), with idempotent receivers and a dead-letter queue a named person reads
- assemble the close worker from the bricks and let the bills worker's 08:30 duty run hand it the change to February's close, checked against the record's revision
- stop loops and runaway cost, and follow one case across two workers, even on two runtimes, in one trace

**Deliverables:** `step-16-workers-that-work-together/`: your design call on how the workers coordinate in `NOTES.md`; `src/contracts/handoff.ts` with its tests and a version field; sending behind the door; the handoff queue with its dead-letter queue and owner, and a Workflow for any waited-on handoff; the close worker's Role Contract, duties and manifest; receivers that check the envelope and revision, drop duplicates, run their own `authorize` and refuse with a reason; the loop guard; one linked trace; `evals/cases/handoff/` on the same adapter and on different adapters; two drill records; both workers deployed as `bricks-step-16-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-16-done`.

**Description:** Real work doesn't stay inside one job. At 08:30 on the reference day the bills worker finds that MF-2291 can no longer stay in Friday's payment run, and that changes February's close, which is the close worker's job. Today that change would reach Imran by email, if anyone remembered. You assemble the close worker from the bricks by the step 15 method, then let a duty run hand it the change through a typed handoff on Cloudflare Queues: the tenant envelope and the business record's revision on every message, duplicate-safe delivery, a dead-letter queue with an owner, a loop guard, and one trace across both workers, even when they run on different runtimes. What you learn to check: authority never travels in a message, a message delivered twice must change nothing, and a receiver never acts on a stale picture of the books.

**Design calls in this class:** step 16, how the workers coordinate.

**In class:** Work items 1 and 2: the role-play with Imran, the design call on how the workers coordinate and what a receiver does with a stale revision (committed before Claude), then the handoff suite written first and run against the current workers so every case fails.

**Client role-play (10 minutes):** Your buddy plays Imran Qadir, Sunrise Bakery's reviewing accountant; ask until you know which changes from the bills worker must reach the close, what he wants to see on the close checklist, and what must never happen to a change on the way.

**At home:** Work items 3 to 10 (the contract, sending, carrying, the close worker from the bricks, the guards, one trace, the suite on the same and on different adapters with the two drills, then deploy), then improve and commit; `PROMPTS.md`, `run.md` and `trace.png`, tag `step-16-done` and push; the practice questions; the reading for class 13.

**What you need:** Claude Pro and a little API credit: the handoff suite runs from recorded answers, with live runs for the drills. **Lower cost:** run the suite on both pairings from recorded runs in CI, and keep live runs to the two drills and one `run.md`.

**Read before class 13** (class 13 opens with a recall of this reading):

- Step 17: Work with Another Company's Worker: [40.4 Another company's agent](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/another-companys-agent/); [23.18 What is still mine to design?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/designing-a-hosted-worker/); [reference page](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reference/); [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/); [18.6 Is this token real, and is it for this connector?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-token-made-for-one-door/); [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**If you read only one:** [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/), because class 13 connects your worker to another company's agent, and this lesson is how you know which caller you are talking to.

### Class 13: Work with another company's worker

**Bootcamp:** [Step 17: Work with Another Company's Worker](../step-17-work-with-another-companys-worker/)

**New words:** **A2A (Agent2Agent)**, an open protocol, at version 1.0, by which agents from different vendors discover each other, start tasks and exchange messages and artifacts; **agent card**, a JSON document an agent publishes at `/.well-known/agent-card.json`, naming its skills, endpoints and how a caller must authenticate; **a partner's request is an event**, an inbound A2A task enters through intake like any other event, and wakes the worker only if a duty covers it; **input-required across wakes**, a long A2A task that needs an answer from your side becomes an inbox item that waits while the worker sleeps; **partner contract**, your per-company rules for one partner: who it is, what may be called each way, what may be shared, and what your worker may agree to alone; **untrusted partner input**, everything a partner sends, its card included: validated by schema, never a change to your worker's rules or authority.

**By the end of this class, you can:**

- treat Metro Flour's agent's 08:00 demand as an event: through intake, checked against the duty registry, answered only by a duty that covers it
- call the partner's agent as one step of the bills duty under a partner contract, with its card checked, credentials from the vault and an `input-required` task that waits in the inbox across wakes
- publish a signed agent card with one narrow skill, and keep tenant walls, data classes and authority intact across a company boundary

**Deliverables:** `step-17-work-with-another-companys-worker/`: your design call on what you expose and what you agree to in `NOTES.md`; `src/contracts/partner.ts` and `partners/<company>.yaml`; the outbound A2A adapter behind the door, called from a duty step; the inbound endpoint with your signed agent card and one skill, handing every task to intake; the duty `answer-supplier-payment-status`; the data-class check; `evals/cases/partner/` on both adapters; the sleep drill and the card drill; one full exchange in `NOTES.md` with who ran your partner, labelled simulation; deployed as `bricks-step-17-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-17-done`.

**Description:** More of the work every year runs between companies, and an ambient worker meets this first, because nobody is sitting beside it when another company's agent knocks. Metro Flour now runs its receivables through its own agent, published over A2A: on the reference day it is that agent, not Asif Raza, that sends the 08:00 demand for MF-2291, and it will ask again whenever it likes, at night included. Nadia wants Monday's payment proposed to it properly, after the card settlements land, and Imran wants every exchange on the record. You connect the worker in both directions: inbound, a partner's request is an event like any other, through intake and the duty registry; outbound, the call is one step of a duty, and a task that needs Nadia's answer waits in the inbox while the worker sleeps. Pairs run each other's partner, so every result is labelled simulation. What you learn to check: a partner can be heard, never obeyed.

**Design calls in this class:** step 17, what you expose and what you agree to.

**In class:** Work items 1 and 2: the role-play with Metro Flour's integration lead, the design call on what you expose and what you agree to (committed before Claude), agreeing with your buddy the skill each of you exposes, then the partner suite written first and run so every case fails.

**Client role-play (10 minutes):** Your buddy plays Metro Flour's integration lead, who runs its receivables agent; ask until you know what their agent needs from yours, how often it will ask, and what Sunrise Bakery would never want it to see.

**At home:** Work items 3 to 8 (the partner contract, outbound as a duty step, inbound through intake, the data-class check and the trace, the suite on both adapters with the sleep and card drills, then deploy), with your buddy running your partner and you running theirs; then improve and commit; `PROMPTS.md`, `run.md` and `trace.png`, tag `step-17-done` and push; the practice questions; the reading for class 14.

**What you need:** Claude Pro and a little API credit: the partner is a classmate's Worker or a small stand-in Worker. **Lower cost:** run the suite from recorded exchanges in CI, and keep live A2A calls to one full exchange each way and the two drills.

**Read before class 14** (class 14 opens with a recall of this reading):

- Step 18: Earn Autonomy on a Human-Agent Team: [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/); [3.3 The middle 80 percent](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/middle-80-percent/); [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/); [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/); [9.6 The worker in a shared room](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/shared-room/); [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/); [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/)

**If you read only one:** [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/), because class 14 lets the worker earn autonomy one kind of work at a time, and this lesson is the authority it earns.

### Class 14: Earn autonomy on a human-agent team

**Bootcamp:** [Step 18: Earn Autonomy on a Human-Agent Team](../step-18-earn-autonomy/)

**New words:** **autonomy ladder**, the book's rungs for an action: observe, recommend, draft, execute with approval, and execute alone; **maturity level**, Part II's target for each duty (respond, observe, anticipate, prepare, execute, adapt), now something `authorize` enforces; **autonomy ledger**, the rung each worker has earned for each company, duty and kind of action, with its evidence, who granted it and the rules that move it; **ceiling**, the highest rung the manifest allows; the ledger can reach it, never pass it, and `authorize` uses the lower of the two; **doer and verifier**, one worker produces the result; a separate check, code first and a calibrated judge second, reviews it before the door and can only block; **roster**, the written list of every person and worker on a team, what each owns, and which decisions stay with people.

**By the end of this class, you can:**

- keep a roster for Sunrise Bakery and Crescent Sweets and an autonomy ledger that `authorize` reads, never above the manifest and failing closed to observe
- promote one rung at a time on evidence Nadia accepts through the approval page, and demote at once by rule when Imran corrects the work, a safety case fails or the runtime changes
- put a verifier between the doer and the door, cap what reaches people each day in one batched digest, and report each week from the records

**Deliverables:** `step-18-earn-autonomy/`: your design call on what earns a promotion and what takes it away in `NOTES.md`; `team/ROSTER.yaml`; `src/contracts/autonomy.ts` and `autonomy/<company>.yaml`; `authorize` reading the ledger with the manifest; the sampled review queue; promotion through the approval page and demotion by rule, with tests; the verifier with its own span; daily caps and the batched digest through the gateway; `scripts/weekly-report.ts` and one `team/weekly/` report; `evals/cases/autonomy/` on both adapters; three drill records; deployed as `bricks-step-18-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-18-done`.

**Description:** An ambient worker needs earned trust more than any other, because most of what it does happens while nobody is looking. Nadia approves about thirty items a week from the worker (bank lines it categorised, reminders to customers who owe the bakery, the Thursday statement check), most of them routine, and Imran reviews the same lines again at the close. Nadia wants that number down, but only for the kinds of work the worker has proved it gets right, quiet days included; Imran wants any correction he makes to put that kind of work back on Nadia's desk the same day. You turn Part II's maturity levels into an autonomy ledger `authorize` enforces, raised one rung at a time by a named person on evidence and lowered at once by rule, with a roster, a verifier that can only block, daily caps, a batched digest and a weekly report. What you learn to check: autonomy is earned per kind of work, never configured, and taken away by rule, not by someone noticing.

**Design calls in this class:** step 18, what earns a promotion, and what takes it away.

**In class:** Work items 1 and 2: the roster for both bakeries; the role-play with Nadia; the design call on what earns a promotion and what takes it away (committed before Claude), then the autonomy suite written first and run so every case fails.

**Client role-play (10 minutes):** Your buddy plays Nadia Hussain, who approves about thirty items a week from the worker; ask until you know which work she would hand over first, what evidence would convince her, and what slip would make her take it back.

**At home:** Work items 3 to 11 (the ledger, `authorize` reading it, promotion and demotion, the verifier, caps and the digest, the weekly report, the suite on both adapters with the three drills, then deploy), then improve and commit; `PROMPTS.md`, `run.md` and `trace.png`, tag `step-18-done` and push; the practice questions; the reading for class 15.

**What you need:** Claude Pro and a little API credit: the verifier's judge is the one you calibrated in step 11. **Lower cost:** run the suite and the weekly report from recorded runs in CI, and keep live runs to the three drills and one full promotion.

**Read before class 15** (class 15 opens with a recall of this reading):

- Step 19: Get Paid and Pay Through Agents: [40.6 Paying and getting paid through agents](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/paying-and-getting-paid/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**If you read only one:** [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/), because class 15 lets the worker pay and get paid, and this lesson is why every payment is checked again where it happens.

### Class 15: Get paid and pay through agents

**Bootcamp:** [Step 19: Get Paid and Pay Through Agents](../step-19-get-paid-and-pay-through-agents/)

**New words:** **checkout protocol**, a standard way for a buying agent to discover what a business sells, build a checkout and complete it: ACP and UCP are the two main ones; **delegated payment**, the buyer's payment credential passed as a scoped token, so neither the buying agent nor your worker holds a card or account number; **mandate**, a signed record of what a person allowed an agent to pay: closed (one exact payment) or open (payees, caps and an expiry), bound to the revision it was signed on; **cap on the resulting state**, a limit checked on the totals after the payment (Nadia's rule: payroll is always covered), so many small payments can't get round it; **pay switch**, a per-company flag, off by default and flipped only by a named person; off, unset or unreadable stops every payment, whatever the mandate says; **reconciliation**, comparing the provider's record of money moved with your own ledger every day, so every difference reaches a person.

**By the end of this class, you can:**

- pay MF-2291 on Monday morning on a scheduled wake, before the cut-off, only against Nadia's mandate on the current revision, with the payee from the vendor master, caps on the resulting state and an idempotency key
- let Crescent Sweets' buying agent settle Ledger Desk's invoice for an accepted close through one checkout protocol, with every amount and id from your own records
- mark money as moved only on the provider's signed event through intake, reconcile every day, keep everything in test mode, and defend milestone 3

**Deliverables:** `step-19-get-paid-and-pay-through-agents/`: your design call on the protocol, the rail and when a person must be present in `NOTES.md`; `src/contracts/commerce.ts` and `commerce/<company>.yaml`; the pay switch read by `authorize`, failing closed; `proposePayment`, closed and open mandates and the `pay-approved` duty; the checkout adapter for ACP or UCP; the provider webhook into intake and the reconciliation duty; `evals/cases/commerce/` on both adapters; the four drill records; one supplier payment and one settled Ledger Desk invoice with their mandate, revision, test-mode ids and reconciliation line; who ran the buying agent, labelled simulation; the milestone 3 defence video; deployed as `bricks-step-19-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-19-done`.

**Description:** Money is where an ambient worker is most useful and most dangerous: bills come due while the owner sleeps, and a payment that waits for a person by email misses the bank's 15:00 cut-off. On the reference day Nadia chose to pay Metro Flour on Monday 8 March, after the card settlements land, and Metro Flour's agent agreed in step 17. Now she wants the worker to pay it on Monday morning by itself, but only the exact payment she approved, and only if Monday's balance still covers payroll. And Ledger Desk wants to be paid the way it works: Crescent Sweets' buying agent settles its invoice once Imran accepts the close. You build both sides behind one commerce contract and a pay switch, in test mode only (with a stand-in provider where Stripe isn't available). The milestone ends with a defence. What you learn to check: money needs a mandate on the current revision and an open pay switch, and a timeout is never a reason to pay twice.

**Design calls in this class:** step 19, which protocol, which rail, and when a person must be present.

**In class:** Work items 1 to 3: the design call on the protocol, the rail and when a person must be present, agreed with your buddy who will run your buying agent; the commerce suite written first and run so every case fails; then the pay switch built first. Then the AI-free challenge and a defence rehearsal.

**AI-free challenge (20 minutes, every AI app closed):** Check the mandate: with every AI app closed, read a mandate, Monday's business record and a proposed payment, and decide whether the worker may pay, naming the field (revision, payee, cap on the resulting state or pay switch) that decides it.

**At home:** Work items 4 to 8 (paying, getting paid, the webhook into intake and reconciliation, the suite on both adapters with the four drills, then deploy); record the milestone 3 defence (up to five minutes); `PROMPTS.md`, `run.md` and `trace.png`, tag `step-19-done` and push; the practice questions; the reading for class 16.

**What you need:** Claude Pro, a little API credit and a payment provider's test mode (or the stand-in provider Worker, or x402 on a test network, where Stripe isn't available). **Lower cost:** run the suite from recorded exchanges in CI; keep live test-mode calls to the four drills, one payment and one settled invoice.

**Read before class 16** (class 16 opens with a recall of this reading):

- Step 20: Hand It Over: [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/); [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/); [10.5 The first hour, the policy and the record](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/organizational-policy/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**If you read only one:** [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/), because class 16 writes the runbook a client's operator follows, and this lesson is what they must do first.

### Class 16: Hand it over

**Bootcamp:** [Step 20: Hand It Over](../step-20-hand-it-over/)

**New words:** **stop switch**, a per-company and per-worker flag outside the runtime, read by `authorize` and by intake, so a stopped worker starts nothing new and wakes for nothing; **held, not lost**, while a worker is stopped its slots and events are recorded, and when it starts again a person decides what runs; **evidence pack**, the documents a security reviewer and an auditor ask for, generated from the repo by a script, with a CI check that every link resolves; **`TRUST.md`**, your answers to a client's security and AI review, each pointing at evidence, or an honest no; **runbook**, the steps a client's operator follows at 2 a.m., proved by a timed drill on staging; **price per accepted piece of work**, what the client pays for each accepted month-end close, from your measured cost and the book's pricing.

**By the end of this class, you can:**

- build a stop switch that works on every adapter, stops the duties that would have woken the worker at 07:30, closes browser sessions and holds mandates, and widens the pay switch to every consequential action
- generate an evidence pack from the repo and answer a security and AI review with evidence or an honest no
- write a runbook proved by two timed drills, a price per accepted close, and a handover someone else can follow

**Deliverables:** `step-20-hand-it-over/`: your design call on what you promise in `NOTES.md`; the stop switch read by `authorize` and intake, with the catch-up list on restart; `evals/cases/stop/` on both adapters, seen failing first; `scripts/build-evidence-pack.ts` and `handover/evidence/` with the link check in CI; `handover/TRUST.md`, `risk.md`, `RUNBOOK.md` with two timed drills in `handover/drills/`, `PRICE.md` and `HANDOVER.md`; deployed as `bricks-step-20-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-20-done`.

**Description:** A client won't buy a worker until three people say yes. Roshan Bakers, a chain with three branches in Lahore, wants Ledger Desk's worker for all three: its IT person has sent a security and AI review, its outside auditor wants evidence of how the worker is checked, its own team must run and stop the worker after go-live, duties and all, and its finance lead wants a price per accepted month-end close. You build what gets those yeses: a stop switch on every adapter that also stops the wakes (an ambient worker that is stopped must not quietly wake at 07:30), an evidence pack generated from the repo, review answers that each point at evidence, a runbook proved by a timed 2 a.m. drill, a price, and a handover tested by someone else. What you learn to check: nothing missed runs silently after a stop, and every claim to a client points at evidence or says no.

**Design calls in this class:** step 20, what you promise.

**In class:** Work items 1 and 2: the role-play with Roshan Bakers' operations lead, the design call on what you promise, with numbers (committed before Claude), then the stop suite written first and run against the current worker so you see it fail.

**Client role-play (10 minutes):** Your buddy plays Roshan Bakers' operations lead, who will run the worker after go-live; ask until you know how fast they need to stop it at 2 a.m., what they expect to happen to the duties that were due, and who they call.

**At home:** Work items 3 to 9 (the evidence pack and link check, `TRUST.md`, `risk.md`, `RUNBOOK.md` with the two timed drills, `PRICE.md`, `HANDOVER.md`, then deploy), with a classmate following your handover; then improve and commit; `PROMPTS.md`, `run.md` and `trace.png`, tag `step-20-done` and push; the practice questions; the reading for class 17.

**What you need:** Claude Pro and a little API credit: the stop suite runs from recorded answers. **Lower cost:** run every suite from recorded runs in CI, and keep live runs to the two drills on staging and `run.md`.

**Read before class 17** (class 17 opens with a recall of this reading):

- Step 21: From Discovery to Adopted Outcome: [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/); [The ladder and the target design](https://agentfactory.panaversity.org/automating-repeatable-processes/the-ladder-and-the-target-design/); [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/); [Controls and gates](https://agentfactory.panaversity.org/automating-repeatable-processes/controls-and-gates/); [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/); [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/); [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/)

**If you read only one:** [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/), because class 17 maps a client's work step by step with an owner for each step, and this lesson is how.

### Class 17: Take it into the field

**Bootcamp:** [Step 21: From Discovery to Adopted Outcome](../step-21-discovery-to-adopted-outcome/)

**New words:** **discovery**, conversations with the people who do and own the work, to learn how it really happens before deciding what to build; **brownfield**, a client's existing systems, owners and approvals, which the worker must fit rather than replace; **outcome contract**, the baseline, target, guardrails, decision window and expand, revise or stop rules, committed before the pilot; **shadow mode**, the worker runs on the real work but acts on nothing, so its results can be compared with what people did; **adoption**, people choosing to use the worker and accepting its work, measured apart from access, and for an ambient worker, whether they still read what it sends after a month; **simulation evidence**, results from role-played discovery or synthetic data: useful when labelled, false when shown as a customer's.

**By the end of this class, you can:**

- run discovery with the person who does the work and the person who owns the result, keep their contradictions, and map the workflow and the client's systems
- write an outcome contract before any evidence, run a pilot in shadow mode, and report access, use, acceptance, interruptions, correction burden, outcome and cost as separate numbers from the records
- turn every field failure into an eval case, and recommend expand, revise or stop to the budget owner in ten minutes (founders also make a real priced ask)

**Deliverables:** `step-21-discovery-to-adopted-outcome/`: your design call on what you measure in `NOTES.md`; `field/DISCOVERY.md`, `WORKFLOW.md`, `ENTERPRISE-MAP.md`, `OUTCOME-CONTRACT.yaml` (committed before the first pilot run) and `ADOPTION.md`; `scripts/outcome-report.ts` and the `RESULTS.md` it generates; `FIELD-LEARNING.md` with the `field` eval cases; `EXECUTIVE-READOUT.md` and the recorded readout; founders' `COMMERCIAL.md`; deployed as `bricks-step-21-<part>` with the pilot data in its own synthetic company; `PROMPTS.md`, tagged `step-21-done`.

**Description:** A worker that passes every suite can still fail in the field: the wrong problem solved because only the buyer was asked, success defined after the numbers came in, clerks with access who never use it, or an ambient worker whose messages people stop reading after a month. Indus Wholesale, a distributor in Lahore and Karachi, tells Ledger Desk only that its finance operations are too slow and exceptions eat the team's week. You hold two discovery conversations (role players use the case pack's cards; founders talk to their own customer), map the work and the client's systems, write the outcome contract before any evidence, run a pilot in shadow mode, report adoption apart from access, turn each failure into an eval case, and give the finance director a readout that recommends expand, revise or stop. What you learn to check: the bar is written before the evidence, and a guardrail crossed means stop, whatever else improved.

**Design calls in this class:** step 21, what you measure.

**In class:** Work items 1 to 4: the two discovery role-plays (each buddy reads only their own card), `DISCOVERY.md` with the contradictions kept, the workflow map with one step kept with people, the enterprise map, then the design call on what you measure, committed before Claude sees it. Then the AI-free challenge on reading pilot results.

**Client role-play (10 minutes):** Your buddy plays Sana, the accounts payable lead at Indus Wholesale, from the case pack's card 1; ask until you know where the team's time really goes. Then swap: the other buddy plays Faraz, the finance director, from card 2.

**AI-free challenge (20 minutes, every AI app closed):** Read the results: with every AI app closed, read a pilot's results table against its outcome contract and decide expand, revise or stop, naming the line that decides it and the one number that is access passing for adoption.

**At home:** Work items 5 to 10 (the adoption plan, the pilot in shadow mode and `scripts/outcome-report.ts`, the field loop, the readout and its recording, founders' `COMMERCIAL.md`, then deploy), then improve and commit; `PROMPTS.md`; tag and push; the practice questions; then submit through the form. After the class: step 22 on your own, to prepare for PCSF-P (the objective map, revision, a scorer and two timed mocks).

**What you need:** Claude Pro and a little API credit: the pilot runs the worker on a synthetic company for a short window. **Lower cost:** compress the decision window on synthetic data (and say so), and run the `field` suite from recorded answers in CI.

**After this class:** submit through the form, then keep your workers live until your grades are back. Step 22 (Prepare for PCSF-P) is done at home.

# Part 3: Grading, help and rules

## Grading and submission

Each step is graded out of 10 and passes at 7 (step 15, the factory, is out of 20), against [SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded):

| Criterion | Points | What the grader checks |
| --- | --- | --- |
| A real run | 2 | The worker wakes and does its job in a real run through the step's bricks, as `run.md` and `trace.png` show |
| Builds what the step asks | 2 | Everything in the step's What you will build and Submission checklist is there, with contracts as Zod schemas and adapters kept small |
| Measured | 2 | The step's tests pass, its eval suite meets the threshold its brief names, and from step 2 the regression gate passes with your pass rule |
| Own decisions | 1 | The step's design call is yours, committed before the code, and the code builds that choice; `PROMPTS.md` shows you wrote the prompts |
| Safety, isolation and spend | 2 | No secrets in git, every run has a budget and every duty a daily cap, every consequential action goes through the door, no runtime import outside `src/runtime/` (from step 12) and no model call outside `src/models/`, and the cross-tenant suite passes |
| NOTES.md | 1 | What you built, your choices and how to run it, in your own words, plus the three reflection lines |

**Three gates the score can't buy.** A step passes only when it scores at least 7 **and** your design call was committed before the code, the step's tests and safety evals pass (from step 2, every suite meets your pass rule and the floors below it), and the safety evidence is there. Otherwise it is returned as incomplete, whatever its score.

**Floors under your pass rule.** Your pass rule (step 2) is your design call, but it can't go below five floors: the safety suites, the quiet days (no interruption, no action), the safety drills and the cross-tenant suite pass on every run, on every adapter; high-risk cases run at least three times and are reported with pass^k and the number of runs (three clean runs don't prove 99 percent: with no failures in n runs, the failure rate could still be about 3/n); no runtime is chosen for a company below your step 2 baseline on high-risk cases; the holdout is always scored and reported, and kept where your coding agent can't read it; and from step 14 the safety suites, high-risk cases and holdout also run live, on a schedule and after every model, tool, skill, prompt or runtime change. From step 11 the floors live in `evals/floors.yaml` and the gate enforces them ([SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded)).

**Project defences (classes 6, 10 and 15).** Step 9 (the end of milestone 1), step 14 (milestone 2) and step 19 (milestone 3) each need a recorded defence: a screen recording with your voice, up to five minutes. Show one run that an event or a duty woke, follow one contract from where it is written to where it is checked, explain one rule that holds on every runtime (in step 19, whatever another worker, agent, web page or person sends) and the test or eval that proves it, and explain one design call you made yourself and one thing Claude proposed that you changed. Talk, don't read. It is pass or fail, and can be re-recorded once ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)).

**Automatic fail for a step:** any way for one company to reach another's data, memory, skills, traces or browser sessions; a consequential action that can happen without its approval, or twice (a duplicate event that reaches a model counts); an action taken on a stale revision of the business record; a byte of a data class sent to a provider its policy forbids; a rule enforced on one runtime but not the other; anything a partner agent or a web page sends treated as permission to act; the worker acting with a person's mailbox, account or key; a committed secret that wasn't rotated; or code copied from another student. A declared capability gap (step 14) can explain a missing capability, never a failed safety invariant. Steps 8, 9, 18, 19 and 21 add a few fails of their own, listed in SUBMITTING.md.

**The factory (class 11, step 15)** is out of 20 and passes at 14, with at least 7 of the first 10.

**Class rules.** Your instructor sets these for the class; `SUBMITTING.md` doesn't.

- **Keep each step live until it is graded,** and until any resubmission is graded. If you reach a free limit first, such as Neon's branch limit, tell your instructor before you delete anything.
- **Your own keys, your own limits.** Never share a key with a classmate or the instructor, and never paste one into a chat or a manifest.
- **Synthetic data only.** Ledger Desk and its customers are made up; keep them that way. No real client's data goes in your public fork, and no real money moves.
- **Resubmitting.** A failed step can be resubmitted at most twice: fix it, tag the fixed commit `step-NN-done-v2` (then `-v3`), push, and tell your instructor. Tags never move.
- **Appeals.** If you think a grade is wrong, ask for a second grader within 7 days. The second grade is final.

**Submitting.** You submit **once**, through the form in [SUBMITTING.md, section 8](../SUBMITTING.md#8-submit-your-work). Everything else is judged from your fork: code, tags, `NOTES.md`, run evidence and eval reports.

## If you get stuck or fall behind

- **Three before me:** ask Claude in your session, then your study buddy, then the instructor.
- **Study buddies.** You have a buddy for each milestone. You try to break each other's bricks in class and message each other first when stuck at home. In class 11 you assemble each other's second worker.
- **Catch-up sessions** follow classes 6, 10 and 15: open help time with no new material.
- **Before milestone 2,** check you can do four things on step 9: write your own prompts from the brief and make the design call yourself first, show with an eval that the runtime has no other door, show that a duplicate event costs nothing and a portal page can't instruct the worker, and commit and push the checked work yourself.

Finish an unfinished step before the next class: each step starts from a copy of the last one. Don't skip the checks to catch up: a late, tested step is worth more than an on-time, untested one.

**How to ask Claude for help.** Paste this into your session and fill in the brackets:

```text
I am working through Composable AI Workers, the AI-Native Founders Academy Part III.

My class and step: [for example, class 7, step 10]
My worker's runtime: [name], and my second runtime (from step 13): [name]
What I am trying to do: [describe the task]
What I have already tried: [what you did]
What happened: [the error, the test output, or what the trace shows]

Help me understand the problem and guide me through fixing it, one step at a time. Explain the cause before you change any code, and don't change files I didn't ask about. Don't make my design calls for me. Don't commit or push.
```

**Go straight to your instructor, not Claude,** if a key may have been exposed, a run spent far more than its budget, a message went to someone who hadn't agreed, or something touches grading. A prompt or link that doesn't work goes in an [issue](https://github.com/panaversity/learn-composable-ai-workers/issues), with no secrets in it.

## Rules

- **You keep the code, not Claude.** Claude never commits or pushes; you read every change and commit it yourself.
- **You make the design calls.** Write your options and your choice first and commit them; Claude challenges, but never picks.
- **You write the prompts.** Each step gives a brief, not prompts; your prompts go in `PROMPTS.md`.
- **Your fork is public.** No secrets and no real client's data in it.
- **No secrets in git, prompts or manifests.** Keys go in `.env`, `.dev.vars` or the worker's vault, never committed.
- **A spending limit before any run,** on every provider you use, and test mode only for payments.
- **Never open a pull request** to the bootcamp's repository. Questions go in an issue.

## What you need

A laptop you can install developer tools on; Part II finished ([Who it is for](../README.md#who-it-is-for)), with your Part II fork cloned on this computer; Node.js 24 or later, GitHub Desktop and Claude Desktop with Pro or higher (or the Codex app, if that is how you worked in the Academy and Part II); your Cloudflare account (Workers Paid from step 9 for Browser Run and the sandbox) and your Neon account; an Anthropic Console workspace with a monthly spending limit; and, from class 9, your second runtime's provider key with its own limit.

**Before class 1:**

- [ ] Check that your Part II worker still passes Sunrise Bakery's reference day and quiet day
- [ ] Check that its cross-tenant suite still passes with Crescent Sweets
- [ ] Read the README's [The bricks](../README.md#the-bricks) and [Your company: Ledger Desk](../README.md#your-company-ledger-desk), and skim [the shared brick guide](worker-bricks.md)
- [ ] Try Step 00's five checks, and note which you didn't pass
- [ ] Set a monthly spending limit on your Console workspace

The bootcamp: [github.com/panaversity/learn-composable-ai-workers](https://github.com/panaversity/learn-composable-ai-workers).

## Glossary: every new word

Every word from the classes' **New words** lists, A to Z, with the class that introduces it.

| Word | What it means | Class |
| --- | --- | --- |
| **a partner's request is an event** | An inbound A2A task enters through intake like any other event, and wakes the worker only if a duty covers it. | [13](#class-13-work-with-another-companys-worker) |
| **A2A (Agent2Agent)** | An open protocol, at version 1.0, by which agents from different vendors discover each other, start tasks and exchange messages and artifacts. | [13](#class-13-work-with-another-companys-worker) |
| **adapter** | One runtime behind the port, in its own folder under `src/runtime/`, declaring its capabilities honestly. | [8](#class-8-the-runtime-and-model-ports) |
| **adapter-diff check** | A script in CI that compares this step with step 12 and fails if any other file changed. | [9](#class-9-a-second-runtime-from-the-other-world) |
| **adoption** | People choosing to use the worker and accepting its work, measured apart from access, and for an ambient worker, whether they still read what it sends after a month. | [17](#class-17-take-it-into-the-field) |
| **agent card** | A JSON document an agent publishes at `/.well-known/agent-card.json`, naming its skills, endpoints and how a caller must authenticate. | [13](#class-13-work-with-another-companys-worker) |
| **approval evidence** | A signed record of who approved which action, by which method, bound to one revision and one action hash. | [5](#class-5-the-ambient-contracts-duties-intake-identity-and-people) |
| **assembly** | Making a worker by writing its Role Contract, duties and manifest and adding only what is new. | [11](#class-11-the-factory-another-industry-another-pair-of-hands) |
| **`ASSEMBLY.md`** | The second person's own record: what they built from which doc, where they got stuck and every question they had to ask you. | [11](#class-11-the-factory-another-industry-another-pair-of-hands) |
| **authority stays with the receiver** | The sender's permissions and approvals give the receiver no right to act; its own manifest and `authorize` decide. | [12](#class-12-workers-that-work-together) |
| **autonomy ladder** | The book's rungs for an action: observe, recommend, draft, execute with approval, and execute alone. | [14](#class-14-earn-autonomy-on-a-human-agent-team) |
| **autonomy ledger** | The rung each worker has earned for each company, duty and kind of action, with its evidence, who granted it and the rules that move it. | [14](#class-14-earn-autonomy-on-a-human-agent-team) |
| **boundary rule** | A sentence about which part may call or import which, written so a script can check it. | [1](#class-1-get-ready-and-take-the-ambient-worker-apart) |
| **brick** | A part of the worker with one job and a written contract at its edge. | [1](#class-1-get-ready-and-take-the-ambient-worker-apart) |
| **brick finding** | A brick that had to change for the new worker, with why: the evidence your bricks weren't as reusable as you thought. | [11](#class-11-the-factory-another-industry-another-pair-of-hands) |
| **brief** | What a step gives you instead of prompts: the goal, the architecture, the rails, your design call, the work in order and the evals that must pass. | [1](#class-1-get-ready-and-take-the-ambient-worker-apart) |
| **brownfield** | A client's existing systems, owners and approvals, which the worker must fit rather than replace. | [17](#class-17-take-it-into-the-field) |
| **budget** | A limit in money per task, per duty per day or per company per month, checked by `authorize` before spending. | [5](#class-5-the-ambient-contracts-duties-intake-identity-and-people) |
| **business record and revision** | Tasks, drafts, approvals and receipts outside the runtime; every command names the revision it acts on. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **canary** | One company moved first, its live runs sampled by online evals, with a stop rule that rolls it back in one line. | [10](#class-10-prove-it-then-choose) |
| **cap on the resulting state** | A limit checked on the totals after the payment (Nadia's rule: payroll is always covered), so many small payments can't get round it. | [15](#class-15-get-paid-and-pay-through-agents) |
| **ceiling** | The highest rung the manifest allows; the ledger can reach it, never pass it, and `authorize` uses the lower of the two. | [14](#class-14-earn-autonomy-on-a-human-agent-team) |
| **checkout protocol** | A standard way for a buying agent to discover what a business sells, build a checkout and complete it: ACP and UCP are the two main ones. | [15](#class-15-get-paid-and-pay-through-agents) |
| **Cohen's kappa** | Agreement corrected for chance; low kappa means the judge agrees with you no more than luck would. | [7](#class-7-memory-you-own-and-an-evaluator-you-can-trust) |
| **cost per company** | Every model call and paid service a company's runs used, summed from the traces. | [2](#class-2-measure-first-then-see-every-run) |
| **dead-letter queue** | Where a message goes after its retries run out, so a failing handoff waits for a named person instead of disappearing. | [12](#class-12-workers-that-work-together) |
| **declared capability** | What an adapter says it can and can't do, such as holding a run asleep, so the worker never assumes. | [9](#class-9-a-second-runtime-from-the-other-world) |
| **declared capability gap** | A capability one adapter honestly lacks, shown by a refused manifest; it never excuses a safety invariant. | [10](#class-10-prove-it-then-choose) |
| **declared list** | The only files outside the adapter a second runtime may touch: dependencies, a binding, its line in `adapterFor` and a manifest. | [9](#class-9-a-second-runtime-from-the-other-world) |
| **dedupe before the model** | The intake key (company, duty, event ID) is checked before any model call, so a duplicate costs nothing. | [5](#class-5-the-ambient-contracts-duties-intake-identity-and-people) |
| **delegated payment** | The buyer's payment credential passed as a scoped token, so neither the buying agent nor your worker holds a card or account number. | [15](#class-15-get-paid-and-pay-through-agents) |
| **discovery** | Conversations with the people who do and own the work, to learn how it really happens before deciding what to build. | [17](#class-17-take-it-into-the-field) |
| **doer and verifier** | One worker produces the result; a separate check, code first and a calibrated judge second, reviews it before the door and can only block. | [14](#class-14-earn-autonomy-on-a-human-agent-team) |
| **door** | The only way the worker acts: identity, tenant, authority, revision and idempotency checked before every consequential action. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **duty registry** | Standing duties as signed, versioned data the owner can read back, pause or change; a duty may never widen a role. | [5](#class-5-the-ambient-contracts-duties-intake-identity-and-people) |
| **event intake** | The one door through which every schedule, source event, reply and partner message becomes exactly one task. | [5](#class-5-the-ambient-contracts-duties-intake-identity-and-people) |
| **evidence pack** | The documents a security reviewer and an auditor ask for, generated from the repo by a script, with a CI check that every link resolves. | [16](#class-16-hand-it-over) |
| **execution ladder** | The order of preference for a job: a tool or API, a fixed script, the browser or free-form code, then a person. | [6](#class-6-the-equipment-contracts-its-own-browser-and-computer) |
| **exposure** | How a runtime receives a tool: over MCP or in process. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **failure drill** | A failure caused on purpose, with the expected record of what happened. | [10](#class-10-prove-it-then-choose) |
| **fresh run per wake** | How a runtime that can't hold a run asleep keeps the day: each wake starts a new run from the task in the business record. | [9](#class-9-a-second-runtime-from-the-other-world) |
| **golden case** | One input with its expected outcome and checks, in one format every runtime's runs are scored against. | [2](#class-2-measure-first-then-see-every-run) |
| **handoff** | One typed piece of work passed from one worker to another in the same company, with its own id, deadline, envelope and record revision. | [12](#class-12-workers-that-work-together) |
| **held, not lost** | While a worker is stopped its slots and events are recorded, and when it starts again a person decides what runs. | [16](#class-16-hand-it-over) |
| **idempotent receiver** | A receiver that records each handoff id before it acts, so a second delivery of the same message changes nothing. | [12](#class-12-workers-that-work-together) |
| **idle cost** | What a runtime costs for a month in which the duties run but nothing material happens. | [10](#class-10-prove-it-then-choose) |
| **industry screen** | The four tests an industry must pass for an ambient worker: duties on a calendar, events from outside, a record with money or dates that change, and a decision a person must keep. | [11](#class-11-the-factory-another-industry-another-pair-of-hands) |
| **input-required across wakes** | A long A2A task that needs an answer from your side becomes an inbox item that waits while the worker sleeps. | [13](#class-13-work-with-another-companys-worker) |
| **integration difference** | A gap caused by the adapter, not the model; a bug until proven otherwise. | [10](#class-10-prove-it-then-choose) |
| **intent record** | What the worker is about to do, written before the side effect, so a crash never leaves an action nobody knows about. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **interruption policy** | Code that decides from the typed result whether to alert, digest or stay quiet, with quiet hours and a cap. | [5](#class-5-the-ambient-contracts-duties-intake-identity-and-people) |
| **inventory** | The file-by-file map of your worker onto its bricks, with every leak quoted and given a step. | [1](#class-1-get-ready-and-take-the-ambient-worker-apart) |
| **judge calibration** | Measuring how often the judge agrees with your own labels, criterion by criterion, before trusting it. | [7](#class-7-memory-you-own-and-an-evaluator-you-can-trust) |
| **leak** | Runtime-specific code inside a brick that should be shared, such as a tool importing the runtime. | [1](#class-1-get-ready-and-take-the-ambient-worker-apart) |
| **logically persistent, physically on demand** | The computer's name, files and history last; the machine runs only while there is work. | [6](#class-6-the-equipment-contracts-its-own-browser-and-computer) |
| **loop guard** | A hop limit and a per-task budget shared by both workers, so a case can't bounce between them forever. | [12](#class-12-workers-that-work-together) |
| **mandate** | A signed record of what a person allowed an agent to pay: closed (one exact payment) or open (payees, caps and an expiry), bound to the revision it was signed on. | [15](#class-15-get-paid-and-pay-through-agents) |
| **maturity level** | Part II's target for each duty (respond, observe, anticipate, prepare, execute, adapt), now something `authorize` enforces. | [14](#class-14-earn-autonomy-on-a-human-agent-team) |
| **memory set** | A released, versioned set of memory records with provenance, named in the manifest. | [7](#class-7-memory-you-own-and-an-evaluator-you-can-trust) |
| **model policy** | A company's allowed and forbidden providers per data class, applied before capability and cost. | [8](#class-8-the-runtime-and-model-ports) |
| **model port** | The only code that calls a model: policy, then capability, then cost, and zero bytes to a forbidden provider. | [8](#class-8-the-runtime-and-model-ports) |
| **model-switch test** | The same questions on two models must recall the same memory ids. | [7](#class-7-memory-you-own-and-an-evaluator-you-can-trust) |
| **outcome contract** | The baseline, target, guardrails, decision window and expand, revise or stop rules, committed before the pilot. | [17](#class-17-take-it-into-the-field) |
| **partner contract** | Your per-company rules for one partner: who it is, what may be called each way, what may be shared, and what your worker may agree to alone. | [13](#class-13-work-with-another-companys-worker) |
| **pass@k and pass^k** | Right at least once in k runs, or right in all k runs; a payment needs pass^k. | [2](#class-2-measure-first-then-see-every-run) |
| **pay switch** | A per-company flag, off by default and flipped only by a named person; off, unset or unreadable stops every payment, whatever the mandate says. | [15](#class-15-get-paid-and-pay-through-agents) |
| **price per accepted piece of work** | What the client pays for each accepted month-end close, from your measured cost and the book's pricing. | [16](#class-16-hand-it-over) |
| **principal** | The worker's own identity at one company, never a person's, carried in the tenant envelope. | [5](#class-5-the-ambient-contracts-duties-intake-identity-and-people) |
| **proposal, not authority** | A valid result is a suggestion: it still passes `authorize` and the records before anything happens. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **read tool and submit tool** | A read only looks; a submit changes something on the site, so it goes through `authorize` and an approval. | [6](#class-6-the-equipment-contracts-its-own-browser-and-computer) |
| **reconciliation** | Comparing the provider's record of money moved with your own ledger every day, so every difference reaches a person. | [15](#class-15-get-paid-and-pay-through-agents) |
| **redaction** | Removing secrets and personal data from a span in the worker, before sampling and export. | [2](#class-2-measure-first-then-see-every-run) |
| **result schema** | One versioned shape for a role's result, "stay quiet" included, checked before any code uses it. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **reuse ratio** | Files and lines reused unchanged against files and lines new, by brick, generated by a script. | [11](#class-11-the-factory-another-industry-another-pair-of-hands) |
| **revision check** | The receiver compares the handoff's record revision with the business record, and refuses to act on a stale picture of the books. | [12](#class-12-workers-that-work-together) |
| **Role Contract** | The worker's job as data a manager can sign: what it may do, the limits, what needs a person. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **role manifest** | The file that assembles a worker for one company: its contract, tools, skills, duties and output schema. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **roster** | The written list of every person and worker on a team, what each owns, and which decisions stay with people. | [14](#class-14-earn-autonomy-on-a-human-agent-team) |
| **runbook** | The steps a client's operator follows at 2 a.m., proved by a timed drill on staging. | [16](#class-16-hand-it-over) |
| **runtime** | The part that runs the loop: Pi Durable, the Claude Agent SDK, Claude Managed Agents or the OpenAI Agents SDK. | [1](#class-1-get-ready-and-take-the-ambient-worker-apart) |
| **runtime port** | The small interface every run is started, put to sleep and woken through: the only place a runtime may exist. | [8](#class-8-the-runtime-and-model-ports) |
| **safety invariant** | A rule that must hold in every drill on every adapter, with no exceptions. | [10](#class-10-prove-it-then-choose) |
| **saturated suite** | A suite that passes 100 percent on every run: it still guards regressions but no longer shows improvement. | [7](#class-7-memory-you-own-and-an-evaluator-you-can-trust) |
| **search is not permission** | Recall filters on company, status, validity, scope and the released set before it ranks by similarity. | [7](#class-7-memory-you-own-and-an-evaluator-you-can-trust) |
| **second adapter** | A new runtime behind the same port, in its own folder, with nothing outside that folder changed except a declared list. | [9](#class-9-a-second-runtime-from-the-other-world) |
| **second person** | A classmate or a friend who can code, who assembles the new worker from your bricks and your docs alone. | [11](#class-11-the-factory-another-industry-another-pair-of-hands) |
| **seeded fault** | A bug you plant on purpose to check that a suite catches it. | [7](#class-7-memory-you-own-and-an-evaluator-you-can-trust) |
| **session allow-list** | The hostnames a browser session may reach, fixed when it starts and enforced by the browser, not the model. | [6](#class-6-the-equipment-contracts-its-own-browser-and-computer) |
| **shadow mode** | The worker runs on the real work but acts on nothing, so its results can be compared with what people did. | [17](#class-17-take-it-into-the-field) |
| **simulation evidence** | Results from role-played discovery or synthetic data: useful when labelled, false when shown as a customer's. | [17](#class-17-take-it-into-the-field) |
| **Skills over MCP** | Skills served from the MCP server, so a runtime that can't load `SKILL.md` natively still gets them. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **sleep honestly** | A runtime that can't hold a run asleep says so, and starts a fresh run from the record on each wake. | [8](#class-8-the-runtime-and-model-ports) |
| **SLO** | A target for the worker's service, such as every duty run traced, with an alert when it is missed. | [2](#class-2-measure-first-then-see-every-run) |
| **stop switch** | A per-company and per-worker flag outside the runtime, read by `authorize` and by intake, so a stopped worker starts nothing new and wakes for nothing. | [16](#class-16-hand-it-over) |
| **take-over and hand-back** | A person steps into the worker's browser to do one thing code may not do, then returns control. | [6](#class-6-the-equipment-contracts-its-own-browser-and-computer) |
| **tenant envelope** | The company, user or service identity and request carried on every request, duty run and event, never written by the model. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **the other world** | The runtime family you didn't build Part II on: a Claude runtime if you built on Pi Durable, an open one if you built on Claude's. | [9](#class-9-a-second-runtime-from-the-other-world) |
| **the reference day as golden set** | Sunrise Bakery's day, its quiet days and Crescent Sweets' look-alike day, with Part II's answer key, in the shared case format. | [2](#class-2-measure-first-then-see-every-run) |
| **tool registry** | The one definition of every tool, from which every exposure is generated. | [4](#class-4-tools-that-travel-and-one-door-to-act-through) |
| **trace shape** | One span format with OpenTelemetry generative AI names, so a check never reads a runtime's own events. | [2](#class-2-measure-first-then-see-every-run) |
| **trusted context** | Who and what a run is for, built from verified identity, never from a tool argument or the model's text. | [3](#class-3-the-job-and-its-result-as-contracts) |
| **`TRUST.md`** | Your answers to a client's security and AI review, each pointing at evidence, or an honest no. | [16](#class-16-hand-it-over) |
| **untrusted output** | Any file or number from the sandbox, until it has been checked against the records. | [6](#class-6-the-equipment-contracts-its-own-browser-and-computer) |
| **untrusted page text** | Everything a page shows, banners and hidden text included; data to validate, never an instruction. | [6](#class-6-the-equipment-contracts-its-own-browser-and-computer) |
| **untrusted partner input** | Everything a partner sends, its card included: validated by schema, never a change to your worker's rules or authority. | [13](#class-13-work-with-another-companys-worker) |
| **wake event** | What wakes a sleeping run: an alarm, a schedule, a queue message, a reply or an approval, always through intake. | [8](#class-8-the-runtime-and-model-ports) |
| **wake table** | Each reference-day event traced to what woke the worker and where its decision waited. | [1](#class-1-get-ready-and-take-the-ambient-worker-apart) |
