# Class 9: A second runtime from the other world

**Steps:** [Step 13](../../step-13-a-second-runtime/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** This is the test of everything so far. Crescent Sweets' IT team wants the worker on a different runtime from the one Ledger Desk built it on, and Ledger Desk wants it on the same bricks, waking for the same duties, without a second copy of the worker. You add a runtime from the other world (a Claude runtime if your Part II worker runs on Pi Durable, Pi Durable or the OpenAI Agents SDK if it runs on Claude's) as a second adapter, in its own folder. It must keep Sunrise Bakery's day: wake on the same events, sleep while Nadia reads, survive the 08:15 restart and be woken by the 08:30 debit, even if it can only start a fresh run per wake. A script proves from the diff that nothing else changed. What you learn to check: a port is proved by the second adapter, not the first, and a runtime that can't sleep must say so.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/), because class 9 adds a runtime from the other world, and this lesson is why the open stack is built the way it is.

- Step 13: A Second Runtime: [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/); [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/); [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/); [33.3 Build it with Claude Code, step by step](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/build-it-step-by-step/)

**New words:** **the other world**, the runtime family you didn't build Part II on: a Claude runtime if you built on Pi Durable, an open one if you built on Claude's; **second adapter**, a new runtime behind the same port, in its own folder, with nothing outside that folder changed except a declared list; **declared list**, the only files outside the adapter a second runtime may touch: dependencies, a binding, its line in `adapterFor` and a manifest; **adapter-diff check**, a script in CI that compares this step with step 12 and fails if any other file changed; **declared capability**, what an adapter says it can and can't do, such as holding a run asleep, so the worker never assumes; **fresh run per wake**, how a runtime that can't hold a run asleep keeps the day: each wake starts a new run from the task in the business record.

**By the end of this class, you can:**

- pick a runtime from the other world for one of Ledger Desk's customers, predict what will be hard, and learn it in your port's terms from its own docs
- write a second adapter that keeps Sunrise Bakery's day (the same wakes, the 08:15 restart, the 08:30 debit) with nothing outside its folder changed but a declared list
- prove it with a diff check in CI, and compare your prediction with what the diff showed

**Your design calls:** step 13, which runtime. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer, your second runtime's docs and its provider's spending limit and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-13-a-second-runtime/`: your design call on which runtime in `NOTES.md`; your notes on the runtime in the port's terms, each with its docs quote; `scripts/check-adapter-diff.sh` in CI, passing with no changes first; `src/runtime/<second-runtime>/` with its capabilities declared, its events mapped to the shared trace and its budget enforced; the port tests on both adapters; a manifest for the second runtime; the reference day, quiet days and every suite on it; your prediction against the diff in `NOTES.md`; deployed as `bricks-step-13-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-13-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call | Step 13, work item 1 |
| 1:05 | Learn the runtime in your port's terms, quoting its docs | Step 13, work item 2 |
| 1:55 | The diff check first, in CI, passing with no changes | Step 13, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 13: A Second Runtime

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 to 6 at home. The [step itself](../../step-13-a-second-runtime/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Crescent Sweets' IT team wants the worker on a different runtime from the one Ledger Desk built it on. Ledger Desk wants it running on the same bricks, waking for the same duties, without a second copy of the worker.

> 🏁 **Meet or beat Duet and Dots:** No company can move Duet or Dots to another runtime. You run the same worker on a second runtime and prove it acts, resumes and posts once on both. An enterprise is never locked in, and a startup can follow the cheapest good runtime.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 12 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-13-<part>`, a Neon branch `bricks-step-13` from `bricks-step-12`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 12.

#### The goal

Your worker running on a runtime from the other world, with nothing outside the new adapter's folder changed except a short, declared list, proved by a script from the diff and by the same evals passing on both runtimes.

#### The architecture

- `src/runtime/<second-runtime>/` implementing the port from step 12: capabilities declared honestly, the manifest translated into the runtime's configuration, tools and skills by the paths from your step 6 design call, recalled memories from your memory brick, the budget enforced, events mapped to the shared trace. For Pi Durable this includes the Durable Object class and binding; for Managed Agents, the agent and environment as reviewed files with a plan and a lock file; for the Agent SDK or the OpenAI Agents SDK, a fresh run per wake from the record, declared as such in its capabilities.
- The same result schema (step 5) enforced through this runtime's own mechanism, or a final `submit_result` tool if it has none, and its spans sent through the same observability policy and store (step 3), so its runs are seen and explained like the first adapter's.
- `scripts/check-adapter-diff.sh`, in CI: compares this step with step 12 (ignoring the renames from the copy) and fails if any file changed outside the new folder and the declared list (`package.json`, the lockfile, `cloudflare.config.ts` for a binding, the line registering the adapter in `adapterFor`, a new manifest).
- `manifests/<worker>@<version>-<second-runtime>.yaml`: the same Role Contract, skills and memory set, with the new adapter and its budget.
- The port tests and every eval suite run against both adapters.

#### The rails

- The runtime comes from the other world: if your worker runs on Pi Durable, choose Claude Managed Agents or the Claude Agent SDK; if it runs on a Claude runtime, choose Pi Durable or the OpenAI Agents SDK; if you know both worlds, the one you know less.
- Its model calls go through the model port (step 12). A runtime that runs only Claude can serve only the data classes whose policy allows Claude; its manifest says so, and the port refuses the rest.
- The port doesn't change. If it must, that is a finding: written down, and committed on its own before the adapter, so the history shows it.
- Capabilities are declared honestly, never faked.
- The runtime is installed at a pinned version.

#### Your design call: which runtime

Yours: which of the two, for which of Ledger Desk's customers (Crescent Sweets' IT team, or a bakery whose policy forbids one provider), what you expect to be hardest, and your prediction of which file outside the adapter you will be forced to change. Read book lessons 32.2, 32.5 and 32.6 and the runtime's docs before you decide. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-13: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which capability in your port this runtime will find hardest to provide honestly, how it will keep the 08:00 task's pending decision through the 08:15 kill, and what it costs per duty run, and per day asleep, compared with your first runtime.

#### The work, in order

1. Make your design call.
2. Learn the runtime in your port's terms, quoting its docs: how it starts a run, where it keeps the conversation, how it pauses and resumes (and whether it can sleep for hours or days), how it receives tools and skills, how it reports cost and events, how a budget can be enforced. Then the plan for the folder and the declared change list, approved by you.
3. The diff check first, in CI, passing with no changes.
4. The second adapter, with the port tests on both adapters from recorded answers. Note its size in lines.
5. Run the reference day, the quiet days and every eval suite on the new adapter: from recorded answers, then live once within the budget you approve. Repeat the sleep drills from step 12 on it: the 08:15 kill and the 08:30 wake. Then make it act: the approved payment run through the shared tools and `authorize`, a real restart while it waits, and the resume that posts once.
6. In `NOTES.md`, compare your prediction with what the diff check showed, and explain any change outside the folder.

#### Evidence to commit

The adapter, the diff check in CI, the declared change list and any port change (its own commit), the new manifest, both adapters' eval results, your prediction against the diff, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Change one file outside your buddy's adapter folder that isn't on their declared list, and run their diff check; it must fail. Then read their declared capabilities and find one the runtime's docs don't support. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 13: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 13 (which runtime) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 9

Plan about 10 to 16 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 13: work items 4 to 6, then tag `step-13-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 9.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 13.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 13 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 10](class-10.md)'s page.

**What you need:** Claude Pro and API credit on the second runtime under its own spending limit (Managed Agents bills per session hour; Pi Durable needs Workers Paid). **Lower cost:** the port tests run from recorded answers; keep live runs to the reference day, one quiet day and `run.md`.

---

← [Class 8](class-08.md) · [All classes](README.md) · [Class 10](class-10.md) →
