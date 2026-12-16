# Class 1: Get ready and take the ambient worker apart

**Steps:** [Step 00](../../step-00-readiness-check/README.md), [Step 01](../../step-01-take-inventory/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** This bootcamp never starts from zero: you bring the ambient worker you built in Part II, Ledger Desk's worker for Sunrise Bakery, and take it apart. Crescent Sweets wants it on a runtime of its own IT team's choosing and asks how much would have to be rewritten, and whether it would still wake for payroll on the 5th. Before anyone answers, you find out what the worker is made of: you copy it in, map every file onto the bricks, quote every leak, and trace the reference day's five events (07:30, 08:00, 08:01, 08:15, 08:30) to what woke the worker and where the pending decision waited. This is an advanced bootcamp, so from step 1 there are no prompts to paste: each step is a brief, and you write your own prompts. The class sees one brief turned into prompts, once. What you learn to check: an inventory is only true if every row quotes the file, and the architecture check, not a promise, says where the runtime is.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [The worker as bricks](../worker-bricks.md), so you arrive knowing what a brick is, which one is the only runtime-specific one, and what you will map your worker onto.

- **Step 00:** nothing to read first: its five checks tell you what to read if you need it.
- **Step 01:** [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/), [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/), [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/), [4.8 Find each layer in your own app](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/both-ai-vendors/), [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/), [22.2 Where did each line of my loop go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/the-map/), [Chapter 38, Ambient AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/overview/).
- **Also:** [Writing your own brief](../writing-your-own-brief.md), because from step 1 each step gives you a brief, not prompts.

**New words:** **AI Worker**, an app that holds a job rather than answering a question, like Claude Duet and OpenAI Dots (in full, a Proactive, Always-on, and Ambient Vertical AI Worker; also called a Digital Chief of Staff); **brick**, a part of the worker with one job and a written contract at its edge; **runtime**, the part that runs the loop: Pi Durable, the Claude Agent SDK, Claude Managed Agents or the OpenAI Agents SDK; **leak**, runtime-specific code inside a brick that should be shared, such as a tool importing the runtime; **inventory**, the file-by-file map of your worker onto its bricks, with every leak quoted and given a step; **wake table**, each reference-day event traced to what woke the worker and where its decision waited; **boundary rule**, a sentence about which part may call or import which, written so a script can check it; **brief**, what a step gives you instead of prompts: the goal, the architecture, the rails, your design call, the work in order and the evals that must pass.

**By the end of this class, you can:**

- pass Step 00's five checks, set up your fork and open it in the Code tab with commits and pushes refused, and name your worker's runtime, its packages and its reference-day and quiet-day scores
- copy Part II's ambient worker in and map every file onto the bricks, quoting every leak, and trace the reference day's five events to what woke the worker
- turn a step's brief into your own prompts, kept in `PROMPTS.md`, then draw the boundaries yourself in `ARCHITECTURE.md` and add a check that reports every runtime import and model call out of place

**Your design calls:** step 01, where the boundaries go. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** the Code tab of Claude Desktop (or Codex or OpenCode), GitHub Desktop, a terminal, this fork and your Part II fork beside it (`../learn-ambient-ai-workers/`, read only), and your Cloudflare, Neon and model-provider accounts with spending limits set.

**What you'll make** (much of it is finished at home): Your fork cloned with GitHub Desktop; your clone open in the Code tab of Claude Desktop, with a permission rule that refuses commits and pushes; `step-00-readiness-check/NOTES.md` with the five checks, your runtime, its packages and its reference-day and quiet-day scores, tagged `step-00-done`; `step-01-take-inventory/`: the worker running as `bricks-step-01-<part>` on the Neon branch `bricks-step-01` with the reference day passing as before, `INVENTORY.md`, the wake table, `ARCHITECTURE.md` written by you, `scripts/check-architecture.sh` in CI, Ledger Desk's answer, `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`, tagged `step-01-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Fork, clone and open it | Step 00, instruction 1 |
| 0:35 | Start a session for this step | Step 00, instruction 2 |
| 0:55 | Run the checks | Step 00, instruction 3 |
| 1:15 | Draft the inventory with Claude after it has read `docs/worker-bricks.md` and book lessons 4.1 and 32.1 | Step 01, work item 1 |
| 1:35 | Check it yourself | Step 01, work item 2 |
| 1:55 | Fill in the wake table yourself, by following the reference day's five events | Step 01, work item 3 |
| 2:15 | Make your design call and write `ARCHITECTURE.md` | Step 01, work item 4 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 00: Are You Ready? Readiness Check

Today: instructions 1 to 3, in this order; instruction 4 at home. The [step itself](../../step-00-readiness-check/README.md) has the five checks with their tests and what to read if one fails.

> 🧾 **Ledger Desk's ask:** Crescent Sweets, Ledger Desk's second customer, has asked to run the worker on a runtime of its choice, and a physiotherapy clinic wants a worker of its own. Before Ledger Desk promises either, it wants to know what you already have and what you would have to build.

**1. Fork, clone and open it.** Fork [panaversity/learn-composable-ai-workers](https://github.com/panaversity/learn-composable-ai-workers) and clone your fork in GitHub Desktop, into the same parent folder as your Part II fork (`learn-ambient-ai-workers`). Open it in the Code tab of Claude Desktop (or Codex or OpenCode) and follow [Set up once](../../docs/your-coding-agent-and-github-desktop.md#set-up-once), including the set-up prompt that refuses `git commit` and `git push`.

**2. Start a session for this step.**

```text
Read AGENTS.md and docs/worker-bricks.md. In two short paragraphs, tell me what this bootcamp will ask of my ambient worker, and which of the five readiness checks in step-00-readiness-check/README.md you can help me test from my files. Don't change any file.
```

Your fork also brings the bootcamp's two skills, in `.claude/skills/` for Claude Code and `.agents/skills/` for Codex: the [work-checker](../../docs/work-checker.md), which checks a step before you commit it, and [practice-questions](../../docs/practice-questions.md), which asks you a step's questions one at a time and, in step 22, runs Mock A and Mock B as timed sittings. Check both work, in the same session:

```text
Run the work-checker skill's self-test and the practice-questions skill's self-test, and tell me how many tests each passed. Then use the work-checker skill to check step-00-readiness-check, without --run. Don't change any file.
```

(In the chat tab, upload `skills/work-checker-skill.zip` and `skills/practice-questions-skill.zip` in **Settings → Capabilities** instead.)

**3. Run the checks.** Take each check's test. For check 1, ask:

```text
Read my Part II fork at ../learn-ambient-ai-workers/ without changing it. Find my worker's last completed step, list every runtime, harness and model-provider package it imports and the files that import them, list where its duties, events and pending decisions are stored, where its own identity, browser and computer are wired in, and tell me the command that runs the reference day and the quiet days from recorded answers against my frozen answer key. Don't run anything that calls a model until I approve the command and its budget.
```

Run the day yourself after approving the command, and write the score in `NOTES.md`.

**At home, instruction 4, word for word:**

**4. Save, commit and tag.** Write `step-00-readiness-check/NOTES.md` with each check's result, the gaps and your plan. In GitHub Desktop, commit `step-00: readiness check`, tag it `step-00-done` and push.

### Step 01: Take Inventory: Your Ambient Worker as Bricks

Today: work items 1 to 4 of the brief's **The work, in order**; work items 5 and 6 at home. The [step itself](../../step-01-take-inventory/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Crescent Sweets asked, "How much of your worker would you have to rewrite to run it on the runtime our IT team prefers, and would it still wake for payroll on the 5th?" Ledger Desk wants a straight answer, file by file, before it replies.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are one sealed product each: you can't see their parts or move them. This step maps your worker onto bricks, so every part of the bar you meet in Part II becomes a part you own, can test and can move.

**The brief, word for word:**

This is the one step with a worked example: [Write your own brief](../../docs/writing-your-own-brief.md#a-worked-example-step-1) turns instructions 1 and 2 below into prompts, so you can see the move once. From step 2 on, you write them all yourself.

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your worker's code from Part II's `step-19-run-it-anywhere-then-decide/` (your fork beside this one, at `../learn-ambient-ai-workers/`) into this folder, with its MCP server, its sandbox sources Worker and its fixtures, by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource (Workers, queues, Workflows, Durable Object namespaces, Cron Triggers) renamed `bricks-step-01-<part>`, a fresh `.dev.vars` from the example, a Neon branch `bricks-step-01` from your last branch, and `compatibilityDate` set to today in UTC. Have Claude list the plan before it copies anything. The typecheck, the tests, the reference day and the quiet days (with the runner you already have, from recorded answers, against your frozen key) pass before you change anything.

#### The goal

A map of your worker you have checked yourself: every file on a brick, every leak named, every wake traced to where its state waits, and boundaries a script can check, so the next eleven steps know where the seams go.

#### The architecture

- `INVENTORY.md`: one row per file or folder, with its brick (evals and traces, observability, role contract, tenant envelope, output, tools, skills, KSoR, SSoR and the business record, DSoR door, duties, event intake, identity, inbox and contact, browser, computer, model port, memory, process engine, channels, runtime), "clean" or "leaks", and for each leak the quoted line, its kind (one of the six) and the step that will fix it. Below the table, every runtime, harness and model-provider package with the exact version your fork pins, and the wake table.
- `ARCHITECTURE.md`, written by you: the bricks, which may call which, and the boundary rules in plain words.
- `scripts/check-architecture.sh`, run in CI: it **reports** every runtime or harness import outside `src/runtime/` (`@anthropic-ai/claude-agent-sdk`, the Managed Agents client, `@earendil-works/pi-durable`, `@earendil-works/pi-ai`, `agents`, `@openai/agents`), every model-provider call outside `src/models/`, and every other boundary your rules name. It can't fail yet; from step 12 it fails.

#### The rails

- Only `src/runtime/<adapter>/` may import a runtime package, and only `src/models/` may call a model.
- Everything that governs (`authorize`, the DSoR door, KSoR, SSoR and the business record) lives outside the runtime, and so do duties and pending decisions.
- Claude drafts the inventory; you check it. Claude doesn't change any code in this step except the copy and the script.

#### Your design call: where the boundaries go

Yours: the folders for the other bricks, whether your MCP server, your worker and your sources sandbox stay separate Workers, where the wake sources (alarms, Cron Triggers, queues) belong, and which leaks you fix in which step. Write `ARCHITECTURE.md` yourself (a diagram in text or Mermaid, the bricks, which may call which, the boundary rules). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-01: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which rule a script could not check as you wrote it, and which row of your wake table would be lost if the runtime were swapped tomorrow. Claude doesn't redraw or edit `ARCHITECTURE.md`; you do.

#### The work, in order

1. Draft the inventory with Claude after it has read `docs/worker-bricks.md` and book lessons 4.1 and 32.1. Nothing is fixed yet.
2. Check it yourself: open five rows marked "clean" and two marked "leaks", read the code, and correct any row you disagree with. Note in `NOTES.md` how many rows you changed and why. An inventory you didn't check is Claude's opinion, not yours.
3. Fill in the wake table yourself, by following the reference day's five events (07:30, 08:00, 08:01, 08:15, 08:30) through the code. For each, write what woke the worker and where the pending decision lived until Nadia answered.
4. Make your design call and write `ARCHITECTURE.md`.
5. Have the architecture check written from your boundary rules, added to CI, and run. Its counts of runtime imports and model calls must match the leaks in the inventory; if they don't, find out which is wrong.
6. Answer Ledger Desk in `NOTES.md` in five sentences for a non-technical reader: what you would keep, what you would rewrite, whether payroll day would survive a runtime change today, and roughly how much work it is.

#### Evidence to commit

`INVENTORY.md` with the wake table, `ARCHITECTURE.md`, `scripts/check-architecture.sh` in CI, `NOTES.md` (rows corrected, Ledger Desk's answer, Decisions, Reflection) and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Open three rows of your buddy's `INVENTORY.md` at random and find each quoted line in the file it names; then find one wake or one leak their inventory missed. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 00: today's work (instructions 1 to 3) is done, or you know exactly what is left
- [ ] Step 01: today's work (work items 1 to 4) is done, or you know exactly what is left
- [ ] Your design call for step 01 (where the boundaries go) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 1

Plan about 3 to 7 hours, less if you pass Step 00's checks quickly. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 00: instruction 4, then tag `step-00-done` and push; Step 01: work items 5 and 6, then tag `step-01-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 1.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 1.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 0 before I commit.
Use the work-checker skill to check my step 1 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 2](class-02.md)'s page.

**What you need:** Claude Pro or higher, for Claude Code in the Code tab of Claude Desktop, plus a little API credit for the worker's own runs on each model provider you use, each under a monthly spending limit. Cloudflare's and Neon's free plans are enough. **Lower cost:** keep live runs to the one `run.md` needs; the reference day runs from recorded answers in tests.

---

[All classes](README.md) · [Class 2](class-02.md) →
