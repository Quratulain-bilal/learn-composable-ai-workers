# Class 12: Workers that work together

**Steps:** [Step 16](../../step-16-workers-that-work-together/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Real work doesn't stay inside one job. At 08:30 on the reference day the bills worker finds that MF-2291 can no longer stay in Friday's payment run, and that changes February's close, which is the close worker's job. Today that change would reach Imran by email, if anyone remembered. You assemble the close worker from the bricks by the step 15 method, then let a duty run hand it the change through a typed handoff on Cloudflare Queues: the tenant envelope and the business record's revision on every message, duplicate-safe delivery, a dead-letter queue with an owner, a loop guard, and one trace across both workers, even when they run on different runtimes. What you learn to check: authority never travels in a message, a message delivered twice must change nothing, and a receiver never acts on a stale picture of the books.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/), because class 12 lets two workers hand work to each other, and this lesson is every way a handoff fails.

- Step 16: Workers That Work Together: [40.3 Workers that hand off work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/workers-that-hand-off-work/); [34.2 Choosing the right mechanism](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/choosing-the-right-mechanism/); [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/); [27.3 An orchestrator and its subagents](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/an-orchestrator-and-its-subagents/); [27.4 What a subagent gets, and what it hands back](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/what-a-subagent-gets/)

**New words:** **handoff**, one typed piece of work passed from one worker to another in the same company, with its own id, deadline, envelope and record revision; **idempotent receiver**, a receiver that records each handoff id before it acts, so a second delivery of the same message changes nothing; **dead-letter queue**, where a message goes after its retries run out, so a failing handoff waits for a named person instead of disappearing; **revision check**, the receiver compares the handoff's record revision with the business record, and refuses to act on a stale picture of the books; **authority stays with the receiver**, the sender's permissions and approvals give the receiver no right to act; its own manifest and `authorize` decide; **loop guard**, a hop limit and a per-task budget shared by both workers, so a case can't bounce between them forever.

**By the end of this class, you can:**

- design a typed, versioned handoff contract and carry it on Cloudflare Queues (and a Workflow when the sender waits), with idempotent receivers and a dead-letter queue a named person reads
- assemble the close worker from the bricks and let the bills worker's 08:30 duty run hand it the change to February's close, checked against the record's revision
- stop loops and runaway cost, and follow one case across two workers, even on two runtimes, in one trace

**Your design calls:** step 16, how the workers coordinate. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer, your second runtime's docs and its provider's spending limit and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-16-workers-that-work-together/`: your design call on how the workers coordinate in `NOTES.md`; `src/contracts/handoff.ts` with its tests and a version field; sending behind the door; the handoff queue with its dead-letter queue and owner, and a Workflow for any waited-on handoff; the close worker's Role Contract, duties and manifest; receivers that check the envelope and revision, drop duplicates, run their own `authorize` and refuse with a reason; the loop guard; one linked trace; `evals/cases/handoff/` on the same adapter and on different adapters; two drill records; both workers deployed as `bricks-step-16-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-16-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Make your design call | Step 16, work item 1 |
| 1:35 | The evals first: the handoff suite, run against the current workers so you see every case fail | Step 16, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 16: Workers That Work Together

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 10 at home. The [step itself](../../step-16-workers-that-work-together/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Imran wants to hear from the close worker, not from a forwarded email, whenever the bills worker changes something that affects a close: a payment moved out of a run, an invoice that will now be paid next month. Ledger Desk asks you to let the bills worker hand each such change to the close worker, which updates the close checklist and prepares a note for Imran, without a person carrying it between them, and without the close worker ever acting on a picture of the books that is already out of date.

> 🏁 **Meet or beat Duet and Dots:** Both products can hand work on to other agents inside their own ecosystem. Your workers hand work to each other through a contract any runtime can keep, with the tenant envelope and the record going with the work.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 15 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-16-<part>`, queues included (a queue has one consumer, so a shared queue name lets this step take an earlier step's messages), a Neon branch `bricks-step-16` from `bricks-step-15`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 15.

#### The goal

Two workers in one company that pass a task between them without a person carrying it, where every handoff is typed, carries the revision it was decided on, delivered safely more than once, refused when the receiver may not act, stopped before it loops, and visible from start to end in one trace and in the task record.

#### The architecture

- `src/contracts/handoff.ts`: `Handoff`, `HandoffResult` and `HandoffRefusal`, with a version field. The tenant envelope in it is filled by the platform from the sending worker's service identity, never by model output.
- **Sending.** A worker hands off only through one function behind its door (`handOff(task, kind, input)`), which reads the task's current revision, writes the handoff to the task's record first and then enqueues it. A model asks for a handoff with a tool call; it never writes to the queue, and never sets the revision.
- **Carrying.** One handoff queue per deployment (`bricks-step-16-<part>-handoffs`) with a dead-letter queue and a named owner who reads it. When the sender must wait for the answer, a Workflow sends the handoff and waits with `waitForEvent` and a timeout; when the timeout passes, the task records it and goes to a person.
- **Receiving.** A handoff is an event: the consumer passes it to intake (step 8), which checks the envelope (company, sending worker, a version it understands) and deduplicates on its id, then the receiver reloads the business record and refuses a stale revision with a typed reason, then starts the receiving worker's run through `adapterFor(manifest)`. The receiver's `authorize` decides every action it takes; it may refuse the whole handoff with a typed reason, which is written back to the case.
- **Guards.** A hop count in the handoff and a hop limit in each manifest; a per-task budget both workers draw from; a handoff to a stopped or unknown worker is refused, not queued forever.
- **Seeing.** Every handoff, result and refusal is on the task record a person reads, and both workers' spans share one trace through the `traceparent`.
- `evals/cases/handoff/`: the handoff suite, scored by code from the records.

#### The rails

- **Authority never travels in a message.** The receiver checks its own manifest, limits and approvals for everything it does. "The bills worker already checked this" is data, not permission.
- **The tenant comes from identity.** The envelope is set by the platform from the sending worker's verified service identity; a handoff whose company doesn't match the receiver's run is refused. No handoff ever crosses companies.
- **At least once means idempotent.** Every receiver records the handoff id before acting, so a second delivery changes nothing.
- **The revision travels, the facts don't.** The receiver reads the facts from the record, never from the handoff's text, and acts only if the revision still matches.
- **Handoff text is untrusted input.** A note inside a handoff is read as data by the receiver's model; an instruction in it never changes the receiver's rules.
- **Every queue has a dead-letter queue with an owner.** A handoff that keeps failing waits for a named person, never disappears.
- **Nothing passes but the handoff.** No shared conversation, no hidden memory: the receiver reads what else it needs from the records, through its own door.

#### Your design call: how the workers coordinate

Yours: the shape of the coordination. Choose between at least these: a direct handoff from one worker to the other; a coordinator (a Workflow or a small routing worker) that owns the task and sends work to each; or events that each worker publishes to intake and the other's duties react to. Also decide what the receiver does with a stale revision (refuse and tell the sender, or reload and ask the sender to decide again). Also decide who owns the task while it is with the other worker, the hop limit, and what the sender does when the answer doesn't come. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-16: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: what happens when a third worker joins next quarter, what the close worker does if Nadia changes her mind at 08:40 after the 08:30 handoff, who Imran asks when a task is stuck between two workers, and which choice makes the task record easiest for a person to read.

#### The work, in order

1. Make your design call.
2. The evals first: the handoff suite, run against the current workers so you see every case fail.
3. The handoff contract, with schema tests and a version field.
4. Sending: `handOff` behind the door, writing to the task record before it enqueues.
5. Carrying: the queue and its dead-letter queue, then the Workflow for a handoff the sender waits on.
6. The close worker's contract, duties and manifest from the bricks. Then receiving: through intake, revision check, `authorize`, refusal with a reason, result on the task.
7. The guards: hop limit, per-task budget, stopped or unknown receiver.
8. One trace: `traceparent` in every handoff, and a check that both workers' spans join.
9. Run the suite with both workers on the same adapter, then with each on a different adapter. Then two drills on staging: the receiving worker down for ten minutes (handoffs wait, then drain, nothing lost or doubled), and a poison handoff that fails every time (it reaches the dead-letter queue and its owner is told).
10. Deploy as `bricks-step-16-<part>`.

#### Evidence to commit

`src/contracts/handoff.ts` and its tests, the sending and receiving code, the queue and Workflow configuration, `evals/cases/handoff/` and its report for both pairings of adapters, the two drill records with times, one linked trace exported to `NOTES.md` (or a screenshot of it), the live URLs, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Imran Qadir, Sunrise Bakery's reviewing accountant; ask until you know which changes from the bills worker must reach the close, what he wants to see on the close checklist, and what must never happen to a change on the way. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Deliver the same handoff to your buddy's close worker twice, then one with a stale revision; the first changes the close checklist once, the second changes nothing, and the third is refused with a reason. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 16: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 16 (how the workers coordinate) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 12

Plan about 10 to 14 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 16: work items 3 to 10, then tag `step-16-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 12.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 16.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 16 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 13](class-13.md)'s page.

**What you need:** Claude Pro and a little API credit: the handoff suite runs from recorded answers, with live runs for the drills. **Lower cost:** run the suite on both pairings from recorded runs in CI, and keep live runs to the two drills and one `run.md`.

---

← [Class 11](class-11.md) · [All classes](README.md) · [Class 13](class-13.md) →
