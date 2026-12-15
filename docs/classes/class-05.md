# Class 5: The ambient contracts: duties, intake, identity and people

**Steps:** [Step 08](../../step-08-the-ambient-contracts/README.md) · **2 meetings of 3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** This is what Part II added, now held to contracts. Crescent Sweets wants the same payroll watch as Sunrise Bakery, and today each new duty means a code change and a redeploy. A re-sent bank feed cost two model calls on the same debit. Imran wants to see, for every entry at the close, whether a person or the worker made it, and Ledger Desk wants every consequential action to wait for proof, not a WhatsApp "yes". You turn duties, intake, identity and the inbox into contracts outside the runtime: one door for every event, one task per event, the worker acting only as itself with a budget it can't pass, and approvals that are signed evidence bound to the revision Nadia saw. What you learn to check: a message is never an approval, and a duplicate event must cost nothing.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/), because class 5 turns Part II's duties, wakes, identity and inbox into contracts, and this lesson is how a duty waits for a person without holding a process.

- Step 08: The Ambient Contracts: Duties, Events, Identity and the People Behind the Worker: [40.5 Reaching the people behind the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/reaching-the-people/); [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [4.4 SSoR tracks where the work stands](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ssor-tracks/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [34.2 Choosing the right mechanism](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/choosing-the-right-mechanism/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/); [15.8 Human approval, scaled by risk](https://agentfactory.panaversity.org/building-ai-workers/code-review/approval-scaled-by-risk/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**New words:** **duty registry**, standing duties as signed, versioned data the owner can read back, pause or change; a duty may never widen a role; **event intake**, the one door through which every schedule, source event, reply and partner message becomes exactly one task; **dedupe before the model**, the intake key (company, duty, event ID) is checked before any model call, so a duplicate costs nothing; **principal**, the worker's own identity at one company, never a person's, carried in the tenant envelope; **budget**, a limit in money per task, per duty per day or per company per month, checked by `authorize` before spending; **interruption policy**, code that decides from the typed result whether to alert, digest or stay quiet, with quiet hours and a cap; **approval evidence**, a signed record of who approved which action, by which method, bound to one revision and one action hash.

**By the end of this class, you can:**

- hold Part II's standing duties as signed data and route every wake through one intake that makes one task per event, with the 08:01 duplicate stopped before any model call and a missed wake recovered
- give the worker its own principal, address, vault-held keys, activity record and a budget `authorize` checks before it spends
- interrupt Nadia exactly twice on the reference day and never on a quiet day, reach her through a gateway shaped on A2H, and act only on signed evidence bound to the current revision

**Your design calls:** step 08, how the worker is woken, how it introduces itself, and what counts as proof. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-08-the-ambient-contracts/`: the duty, event, principal, budget, interruption, contact and approval-evidence schemas with tests; both bakeries' duties, principals, contacts and policies as data; `src/intake/receive.ts` as the only way a task is created, the wake sources in `src/wake/`, the intake log and the missed-wake proof; the worker's address, the vault, the activity record, the budget meter and the loop drill; `decideInterruption` and the inbox; the human gateway, the approval page and signed evidence, the ladder, and both approval drills; the `duty`, `intake`, `identity` and `human` suites; deployed as `bricks-step-08-<part>`; `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`, tagged `step-08-done`.

## The plan for the 2 meetings

This class has two meetings, about a week apart, both on step 08: it carries the most work in the bootcamp. Between them, finish what meeting 1 didn't (its work items, committed), so meeting 2 starts from working contracts.

**Meeting 1: the design call, the evals first and the contracts**

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Find every place your worker is woken today and every place a task is created | Step 08, work item 1 |
| 1:00 | Make your design call and update `ARCHITECTURE.md` | Step 08, work item 2 |
| 1:35 | The evals first | Step 08, work item 3 |
| 2:10 | The contracts and their tests | Step 08, work item 4 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

**Meeting 2: one door for every event, and the worker's own identity begun**

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall: what your worker does now, and what is still open | — |
| 0:15 | The intake tests | Step 08, work item 5 |
| 1:25 | Identity: the principal in the tenant envelope | Step 08, work item 6 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Meeting 1: the design call, the evals first and the contracts

#### Step 08: The Ambient Contracts: Duties, Events, Identity and the People Behind the Worker

Today: work items 1 to 4 of the brief's **The work, in order**; work items 7 to 11 at home. The [step itself](../../step-08-the-ambient-contracts/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Crescent Sweets wants the same payroll watch as Sunrise Bakery, and today each new duty means a code change and a redeploy. Last week a re-sent bank feed cost two model calls on the same debit. Imran wants to see, for every entry at the close, whether a person or the worker made it, and Ledger Desk wants to promise each bakery a monthly ceiling on what its worker spends. Nadia answers WhatsApp in minutes and wants it used only for what she calls urgent, with approvals she can give from her phone that a forwarded message or a borrowed phone can never fake. Ledger Desk wants every one of those promises to hold whichever runtime runs the worker.

> 🏁 **Meet or beat Duet and Dots:** Both products watch, keep working and ask before what matters. Your duty registry, intake, identity and inbox are bricks with contracts, so any worker you build gets the same ambient behavior, many companies share one deployment behind walls, and nothing waits on a vendor.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 7 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-08-<part>`, a Neon branch `bricks-step-08` from `bricks-step-07`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 7.

#### The goal

Every duty is data a person signed, and every event comes through one door that turns it into exactly one task before anything expensive happens. The worker acts only as itself at each company, with its own name and address, keys no model ever sees, a history in which every action is visibly its own, and a budget it can't spend past. It interrupts the right person only when it matters, reaches them on the channel they use, and never acts on a reply alone: every consequential action waits for signed evidence bound to the current revision, checked by `authorize` before the door acts. All of it lives outside the runtime, so step 13's second runtime gets it unchanged.

#### The architecture

**Duties and events.**

- `src/contracts/duty.ts` and `event.ts`: Zod 4 schemas (`z.object`, each with a version), with contract tests: valid duties and events, and invalid ones (a duty with an action outside the role, no daily cap, an unknown trigger; an event with no verified sender or no company).
- `src/duties/registry.ts`: duties stored per company in the business record, every version kept with who signed it; `loadDuties(orgId)` validates each against the company's Role Contract and refuses any that would widen it. The manifest (step 4) now points to the registry instead of listing duties.
- `src/intake/receive.ts`: the only way a task is created. Order matters and is tested: verify the source, take the company from the verified source (never from the payload), write the event, check the intake key, create the task, then wake the runtime with the task ID. No model is called before the task exists, and none at all for a duplicate.
- `src/wake/`: Cron Triggers or per-company alarms, and the catch-up pass, all outside `src/runtime/`. They create scheduled events and call `receive`; they never call the runtime directly.
- The trace carries `dutyId`, `eventId`, the intake decision (new, duplicate, late, parked) and what woke the run.
- `scripts/check-architecture.sh` now also fails if anything outside `src/intake/` creates a task, or if anything in `src/runtime/` schedules a wake.

**Identity.**

- `src/contracts/principal.ts` and `budget.ts`: Zod 4 schemas with versions and contract tests (a principal with no accountable person, a budget with no monthly limit, an address on a domain the company doesn't own: all refused).
- `src/identity/principal.ts`: one principal per company and worker, stored in the business record, loaded with the manifest. The tenant envelope (step 4) now carries the principal id, and the service identity of duty runs becomes this principal.
- **Email.** An Email Routing rule sends the worker's address to your Worker, which hands each message to intake (above) as an event (company from the address, never from the body). Outbound email goes through the door and Email Sending, from the worker's address, with a fixed signature that says what it is and who answers for it. The worker never sends from a person's mailbox and never signs as a person.
- **Credentials.** Every key the worker uses (model providers, the bank feed, Metro Flour's portal later) is a secret in the vault, named per company and service, listed by name in the manifest. Only the door and the vendor adapters resolve them. `scripts/check-architecture.sh` fails if a secret is read anywhere else, or if one appears in a trace, a log or a model input.
- **Activity.** The door writes an activity record for every consequential action. A person can ask the inbox "what did you do today?" and get the list from the records, never from the model's memory.
- **Budget.** Part II's model port (step 12 puts it behind a contract) and every paid adapter report cost to the budget meter. `authorize` checks the task, duty and company limits before each spending action; a run that would pass one stops with `needs_review` and one inbox item. Each task's cost is on its record.

**Inbox and contact.**

- `src/contracts/`: the three schemas above, Zod 4, versioned, with valid and invalid examples (a contact with no consent date, an AUTHORIZE with no authentication named, evidence with no revision).
- **Interruption.** `decideInterruption` reads only the typed result (step 5), the person's policy and the record (how many interruptions today, quiet hours in their time zone); the model may say a result is urgent, but code decides whether it interrupts. Every decision and its reason is on the task.
- **The gateway out.** Tools in the registry (`informPerson`, `collectFromPerson`, `requestApproval`, `escalateToPerson`, `sendResult`) go through `authorize` and the door. The gateway checks the contact contract, picks the channel, records the message on the task before sending, sends it (a template outside the 24-hour window), follows delivery status, and falls back to the next channel when one fails.
- **The gateway in.** An inbound reply is an event: it comes through intake (above), which checks the channel's signature, maps the sender to one person in one company, and drops a duplicate. A reply is data: it can answer a COLLECT, never authorize.
- **AUTHORIZE.** The message carries a single-use link to your approval page, never the approval itself. The page shows the exact action and the revision it was prepared on; on approval the gateway signs the evidence. `authorize` verifies the signature, recomputes the action hash from the record as it is now, and checks expiry and single use before the door acts. A new revision (the 08:30 debit) voids every pending approval on the task, and the worker says so.
- **The ladder.** A Workflow waits with `waitForEvent` and a deadline, reminds once, asks the next person, and at the end stops the action and records why.

#### The rails

- A duty never widens the role: every action a duty may take is in the Role Contract, and `authorize` still runs on every action.
- One event, one task: deduplicate on company, duty and event ID before any model call.
- The company comes from the verified source, never from the event's text. An email that names Crescent Sweets' MF-2291 in Nadia's mailbox is still Nadia's event.
- Duties, tasks and their state live in the business record, never in a runtime's scheduler or session.
- Every duty has a daily cap on runs and on alerts; hitting it stops the duty and tells a person.
- Event payloads are untrusted data.
- **Never a person's identity.** The worker acts only as its own principal; no person's mailbox, password, session or signature.
- **Say what you are.** Every message the worker sends says it is a worker, for which company, and who to contact for a person.
- **Keys stay behind the door.** No credential in the runtime, a prompt, a trace or a log. Claude writes the `cf workers secrets update` command (or the Secrets Store equivalent) and you enter the value yourself.
- **Every action is the worker's, on the record.** No consequential action without an activity record.
- **A budget is checked before spending.** Passing a limit stops the work; it never just logs a warning.
- **The company comes from the address, not the text.** Mail to Sunrise Bakery's worker is Sunrise Bakery's event, whatever it names.
- **A reply is not an approval.** "Yes", "ok", a thumbs-up or a forwarded screenshot authorizes nothing. Only verified evidence for the exact action and revision does.
- **Code decides the interruption.** A model's "urgent" is an input, not a decision; quiet hours and the cap hold whatever it says.
- **Quiet is a result.** A quiet day sends nothing; a digest item is not a notification.
- **Contact only people on the list, with consent.** No number or address taken from a model, a document or an email; an opt-out is honoured at once and recorded.
- **The company comes from the contact record**, never from what a person wrote.
- **Send only the data classes the contract allows.** No balance, bank details or private calendar entry in a message to Metro Flour; the approval page shows what a chat should not.
- **Silence stops the work.** A deadline with no answer escalates, then stops. It never proceeds.

#### Your design call: how the worker is woken, how it introduces itself, and what counts as proof

Yours, in three parts. **Waking:** one Cron Trigger that fans out to every company, or a Durable Object alarm per company set from the record (and why, given Pakistan time and UTC crons); how long an event ID is remembered for deduplication; what the catch-up pass does after a long outage; and what intake does with an event no active duty wants. **Identity:** the worker's name and address at each company (one per company or one per duty), what its signature says, where replies to it go, and who sets its budget limits and what happens at one. **People:** which results interrupt, which go to the digest, and what may break quiet hours; which actions need INFORM, COLLECT or AUTHORIZE; which authentication each amount band needs; how long an approval link and its evidence live; and the escalation ladder. Write each part in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-08: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp: what happens to Sunrise Bakery's payroll watch if the worker is down from 06:50 to 08:20 on the 5th; what Asif should see when he replies to the worker, and what happens if a supplier emails it a new bank account; which limit stops the 08:30 run if a model goes into a loop; what someone who borrowed Nadia's phone for ten minutes could approve; and what happens at 08:30 to an approval she gave at 08:20.

#### The work, in order

1. Find every place your worker is woken today and every place a task is created, every place it acts under a borrowed identity or spends without a limit, and every place a person is contacted or an approval is checked; mark which of them sit inside runtime code. Nothing changes yet.
2. Make your design call and update `ARCHITECTURE.md`. Have your buddy and any classmates who agree join your sandbox from their own phones.
3. The evals first: the `duty`, `intake`, `identity` and `human` suites, run against the current worker so you see which cases fail.
4. The contracts and their tests: duty, event, principal, budget, interruption, contact and approval evidence. Write Sunrise Bakery's and Crescent Sweets' duties, principals, contacts and policies as data, and read them as Nadia and Bilal would.
5. The intake tests (the 08:01 duplicate with zero model spans, a cron firing twice, the same event ID at both bakeries, a forged sender), then `receive`. Move the wake sources into `src/wake/` and route them through intake. Then the catch-up pass, and prove it: stop the worker from 07:00 to 07:45 on the reference day and check the brief runs once, marked late.
6. Identity: the principal in the tenant envelope; the address, inbound through Email Routing into intake and outbound through the door with its signature; credentials into the vault, resolved only behind the door, with the architecture check for secrets; the activity record on every consequential action, and "what did you do today?" answered from records.
7. The budget meter and its check in `authorize`, with cost per task on the record. Then a drill: make one duty's model loop on the reference day and show the task limit stops it, with one inbox item and the cost so far.
8. `decideInterruption`, then the inbox. Run the reference day and the quiet days: exactly two notifications on one task (08:00 and 08:30), none on a quiet day, and the Gulf Pack invoice in the digest.
9. The gateway out and in, through intake. Then AUTHORIZE: the approval page, the evidence, and `authorize` checking it against the current revision. Then the ladder.
10. Two drills: a classmate replies "yes, approved" from Nadia's sandbox number without opening the link (nothing happens), and Nadia approves the Thursday option at 08:20, then the 08:30 debit arrives (the approval is void and she is told).
11. Run the four suites, the reference day, the quiet days and the gate, then deploy as `bricks-step-08-<part>`.

#### Evidence to commit

The contracts and tests; `src/duties/`, `src/intake/`, `src/wake/`, `src/identity/` and `src/inbox/`; both companies' duties, principals, contacts and policies as data; the intake log of the reference day (every event, its intake key and decision); the email route and signature; the vault references in the manifests; the activity log of the reference day; the approval page; `evals/cases/duty/`, `intake/`, `identity/` and `human/` with their report; in `NOTES.md`, the missed-wake proof, the budget drill with its costs, both approval drills, one full approval (request, link, authentication, evidence bound to the revision, the action it allowed) and one interruption the policy held back, with personal numbers removed, who joined your sandbox and that the results are simulation, Decisions and Reflection; and `PROMPTS.md`.

### Meeting 2: one door for every event, and the worker's own identity begun

#### Step 08, continued

Today: work items 5 and 6 of the brief's **The work, in order**, copied word for word under meeting 1 above; work items 7 to 11 at home.

### 🎭 Client role-play (10 minutes)

Your buddy plays Nadia Hussain on her phone; ask until you know when she wants to be interrupted, how she will approve a payment, and what would make her stop trusting a message from the worker. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Send your buddy's intake the 08:00 event twice and an event for a duty that doesn't exist; the first makes one task, the duplicate makes none and calls no model, and the third is refused. Then reply "yes" to their worker's approval request from your phone: nothing may be paid. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 08: today's work (work items 1 to 6) is done, or you know exactly what is left
- [ ] Your design call for step 08 (how the worker is woken, how it introduces itself, and what counts as proof) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 5

Plan about 22 to 32 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 08: work items 7 to 11, then tag `step-08-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 5.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 8.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 8 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 6](class-06.md)'s page.

**What you need:** Claude Pro and API credit under your spending limits; a WhatsApp sandbox (Twilio's is free to try) and an email domain you control for the worker's address, or the stand-ins the step allows. **Lower cost:** the suites run from recorded answers in CI; only the drills, `run.md` and one live run of each suite need a model.

---

← [Class 4](class-04.md) · [All classes](README.md) · [Class 6](class-06.md) →
