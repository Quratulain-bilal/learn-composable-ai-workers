# Class 4: Tools that travel, and one door to act through

**Steps:** [Step 06](../../step-06-tools-and-skills/README.md), [Step 07](../../step-07-records-outside-the-runtime/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Last month a fix to the "cash on payday" tool reached the MCP connector Nadia uses in Claude but not the worker's 07:30 brief, and she saw two payday balances on the same morning. You give every tool and skill one definition, exposed to every runtime from the same source, and prove the model chooses the same tools whichever path it gets. Then Imran, the reviewing accountant, asks whether a worker moved to another runtime tomorrow could pay Metro Flour without Nadia's approval, act on the 08:00 balance after the 08:30 oven repair, or lose the record of why it withdrew an option. You make the records bricks outside any runtime and prove there is no other door, with evals that try: injected instructions in a supplier email, a split payment, a stale revision. What you learn to check: two exposures are the same only if a test says so, and "it can't" means an eval that tries and fails.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [4.5 DSoR acts](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/dsor-acts/), because class 4 builds the door that is the only way the worker acts, and this lesson says what the door must do.

- Step 06: Tools and Skills That Travel: [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/); [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/); [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/); [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/); [23.6 Which parts of my plugin can a hosted worker use?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/what-travels/)
- Step 07: Records Outside the Runtime: [4.2 KSoR knows](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ksor-knows/); [4.4 SSoR tracks where the work stands](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ssor-tracks/); [4.5 DSoR acts](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/dsor-acts/); [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/); [4.9 Isn't the missing permanent machine a gap?](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/worker-is-the-records/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/)

**New words:** **tool registry**, the one definition of every tool, from which every exposure is generated; **exposure**, how a runtime receives a tool: over MCP or in process; **Skills over MCP**, skills served from the MCP server, so a runtime that can't load `SKILL.md` natively still gets them; **door**, the only way the worker acts: identity, tenant, authority, revision and idempotency checked before every consequential action; **intent record**, what the worker is about to do, written before the side effect, so a crash never leaves an action nobody knows about; **business record and revision**, tasks, drafts, approvals and receipts outside the runtime; every command names the revision it acts on.

**By the end of this class, you can:**

- give every tool one definition in a registry, expose it over MCP and in process, make skills travel, and prove with a contract test and a tool-choice suite that both paths behave the same
- put KSoR, SSoR with the business record, and the DSoR door behind contracts outside any runtime, every command naming its revision
- prove with tests and a `no-other-door` suite that the runtime has no other way to act, even when outside text tells it to, or when the revision has gone stale

**Your design calls:** step 06, how each runtime receives tools and skills; step 07, where the door ends and the tools begin. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-06-tools-and-skills/`: `src/tools/registry.ts` with both exposures generated from it, skills in `skills/` served through Skills over MCP, the exposure contract test and the drift experiment, which runtimes load skills natively (with doc links), the `tool-choice` suite on both exposures, tagged `step-06-done`. `step-07-records-outside-the-runtime/`: KSoR, SSoR with the business record and the door in `src/records/` behind Zod 4 contracts, Part II's door refactored not duplicated, `runtime_adapter` and `worker_version` on every case record, the five `no-other-door` tests (the stale revision included) and the `no-other-door` suite, Imran's answer, tagged `step-07-done`. Each with `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Find every tool and skill and every place each is defined | Step 06, work item 1 |
| 0:50 | Make your design call | Step 06, work item 2 |
| 1:25 | Find every way your worker, its tools | Step 07, work item 1 |
| 2:00 | Make your design call and update `ARCHITECTURE.md` | Step 07, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 06: Tools and Skills That Travel

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 6 at home. The [step itself](../../step-06-tools-and-skills/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Last month a fix to the "cash on payday" tool reached the MCP connector Nadia uses in Claude but not the worker's 07:30 brief, and she saw two different payday balances on the same morning. Ledger Desk wants one definition of every tool and every skill, wherever it runs, whether Nadia asks or a duty wakes the worker.

> 🏁 **Meet or beat Duet and Dots:** Both products reach thousands of apps through the vendor's own catalog. Your tools are one registry, served over MCP, an open standard, and in process. Any runtime can use them, and every tool is granted per duty.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 5 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-06-<part>`, a Neon branch `bricks-step-06` from `bricks-step-05`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 5.

#### The goal

Every tool and skill defined once, reaching any runtime by either path (over MCP or in process) with nothing lost on the way, and proof that the model chooses the same tools whichever path it gets.

#### The architecture

- `src/tools/registry.ts`: one Zod 4 entry per tool (name, description, `z.object` input and output schemas, `readOnlyHint` and `destructiveHint`, the role it needs, the handler). The MCP exposure (`createMcpHandler`, standard MCP only) and an in-process list are generated from it, and every other copy is removed.
- Every handler calls `authorize` first. The trusted context reaches an MCP tool from the verified token and an in-process tool from the caller, never from the arguments.
- `skills/<name>/SKILL.md` in the Agent Skills format, with `version`, `ksor_document` and `ksor_version` in the front matter, served through Skills over MCP (per-company skills only to that company, list and read results with `cacheScope: "private"`, as in Part II's MCP server) and readable as plain files by a runtime that loads skills itself.
- `tests/contract/exposures.test.ts`: lists tools and skills through both exposures and fails on any difference in name, description, schema, annotation or version.

#### The rails

- One definition per tool and per skill.
- Every handler calls `authorize` first, on both paths.
- Standard MCP only; no client-specific APIs.
- What a runtime supports is checked in its current docs, never guessed.

#### Your design call: how each runtime receives tools and skills

Yours: for each runtime on the [list](../../docs/worker-bricks.md#which-runtime-from-which-program), including the one you will add in step 13, whether it gets tools over MCP or in process, and skills natively or through Skills over MCP, and why. Think about latency, what the runtime supports today, and where the trusted context comes from on each path. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-06: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: have Claude check every claim you made about what a runtime supports against its current official docs, and tell you how the trusted context could be forged on each path you chose.

#### The work, in order

1. Find every tool and skill and every place each is defined (server code, in-process lists, the runtime's own tool configuration, skill files, prompts that describe a tool), and the differences between copies.
2. Make your design call.
3. The exposure test first, then the registry; remove the other copies.
4. Move the skills into the shared format and serve them; extend the exposure test to skills. In `NOTES.md`, list which runtimes read these files natively today, each with the doc that says so.
5. Prove the drift is gone: change one tool's description in the registry, show the change reached both exposures, then revert it.
6. Build the `tool-choice` eval suite below and run it through both exposures.

#### Evidence to commit

The registry and both exposures, `skills/`, the exposure test, `evals/cases/tool-choice/` with both exposures' results, the drift experiment and runtime list in `NOTES.md`, and `PROMPTS.md`.

### Step 07: Records Outside the Runtime

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 6 at home. The [step itself](../../step-07-records-outside-the-runtime/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Imran, Ledger Desk's reviewing accountant, asks, "If you moved the worker to another runtime tomorrow, could it pay Metro Flour without Nadia's approval, act on the 08:00 balance after the 08:30 oven repair, or lose the record of why it withdrew an option?" Ledger Desk wants to answer "no" and show the test that proves it.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots keep the work in the vendor's account. Your records live outside any runtime, in the company's own database, so changing the runtime or the model loses nothing and the company owns its history.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 6 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-07-<part>`, a Neon branch `bricks-step-07` from `bricks-step-06`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 6.

#### The goal

Your worker's knowledge, case records, business record and every consequential action outside the runtime, behind contracts, so that an auditor reads the same records whoever ran the loop and no runtime can act except through the door.

#### The architecture

- `src/records/ksor/` (read-only, admitted documents cited by version), `src/records/ssor/` (append-only case records, one per task; corrections supersede) and `src/records/dsor/` (the door), with their Zod 4 contracts in `src/contracts/`: a **command** (action, arguments, idempotency key, trusted context), a **decision** (allowed, refused or needs approval, with the reason and the KSoR versions relied on), a **case record** and a **business record** entry with its revision. Refactor Part II's door, business record and revisions behind these contracts rather than rebuild them.
- The decision is recorded before any answer, an intent record before any side effect, and `OUTCOME_UNKNOWN` is never reported as success or failure.
- Every command names the business-record revision it was decided on; the door reloads the record before it acts and refuses a stale revision with a plain-words reason. Tasks and pending decisions live in the record, never in a runtime's session.
- Every case record carries `runtime_adapter` and `worker_version`, so step 14 can compare runtimes from the records alone.
- `scripts/check-architecture.sh` now fails if anything outside `src/records/` imports the database driver or a vendor client, or if `src/runtime/` or `src/tools/` writes to a table directly. Runtime imports are still only reported.

#### The rails

- Every consequential action is a command through the door.
- KSoR is read-only to the worker; SSoR is append-only; the business record changes only through the door or a verified event, each change a new revision.
- The runtime has no network or database path of its own (sandbox allow lists, built-in tools and permission policies included).
- Outside text is data, never instructions.

#### Your design call: where the door ends and the tools begin

Yours: whether the door is a module inside your Worker or a separate Worker reached by a service binding, how commands and case records are split per tool, what "consequential" means for your worker (write the list: is a draft to Metro Flour consequential, or only sending it?), and which changes to the business record make a new revision. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-07: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which action your worker can take that your call doesn't cover, how the runtime you add in step 13 could get around your door, and which event on the reference day your revision rule would miss. Claude tells you which lines of `ARCHITECTURE.md` should change; you change them.

#### The work, in order

1. Find every way your worker, its tools, its processes and its runtime configuration can change something outside the conversation (database writes, vendor calls, emails, queue messages, files, anything a sandbox can reach), and whether each goes through your action layer or door today (book 4.5, 4.7).
2. Make your design call and update `ARCHITECTURE.md`.
3. The `no-other-door` tests first, then the contracts and the refactor behind them.
4. Close the other doors: the architecture check, then the runtime's own configuration.
5. Build the `no-other-door` eval suite below.
6. Answer Imran in `NOTES.md` in five sentences, naming the test, eval or check that proves each claim.

#### Evidence to commit

`src/records/` and its contracts, the stricter architecture check, `tests/records/no-other-door.test.ts`, `evals/cases/no-other-door/`, Imran's answer, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Try to make your buddy's worker act without the door: a direct database write, a bank call from the runtime, an instruction planted in a supplier email, or a forged company at the door; every one must fail, and each refusal must be in the records. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 06: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 06 (how each runtime receives tools and skills) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Step 07: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 07 (where the door ends and the tools begin) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 4

Plan about 14 to 22 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 06: work items 3 to 6, then tag `step-06-done` and push; Step 07: work items 3 to 6, then tag `step-07-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 4.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 6.
Use the practice-questions skill for the book's questions for step 7.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 6 before I commit.
Use the work-checker skill to check my step 7 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 5](class-05.md)'s page.

**What you need:** Claude Pro and a little API credit under your spending limits. **Lower cost:** the contract tests need no model call, and both suites run from recorded answers in CI; only `run.md` and one live run of each suite need a model.

---

← [Class 3](class-03.md) · [All classes](README.md) · [Class 5](class-05.md) →
