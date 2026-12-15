# Class 16: Hand it over

**Steps:** [Step 20](../../step-20-hand-it-over/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** A client won't buy a worker until three people say yes. Roshan Bakers, a chain with three branches in Lahore, wants Ledger Desk's worker for all three: its IT person has sent a security and AI review, its outside auditor wants evidence of how the worker is checked, its own team must run and stop the worker after go-live, duties and all, and its finance lead wants a price per accepted month-end close. You build what gets those yeses: a stop switch on every adapter that also stops the wakes (an ambient worker that is stopped must not quietly wake at 07:30), an evidence pack generated from the repo, review answers that each point at evidence, a runbook proved by a timed 2 a.m. drill, a price, and a handover tested by someone else. What you learn to check: nothing missed runs silently after a stop, and every claim to a client points at evidence or says no.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/), because class 16 writes the runbook a client's operator follows, and this lesson is what they must do first.

- Step 20: Hand It Over: [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/); [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/); [10.5 The first hour, the policy and the record](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/organizational-policy/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**New words:** **stop switch**, a per-company and per-worker flag outside the runtime, read by `authorize` and by intake, so a stopped worker starts nothing new and wakes for nothing; **held, not lost**, while a worker is stopped its slots and events are recorded, and when it starts again a person decides what runs; **evidence pack**, the documents a security reviewer and an auditor ask for, generated from the repo by a script, with a CI check that every link resolves; **`TRUST.md`**, your answers to a client's security and AI review, each pointing at evidence, or an honest no; **runbook**, the steps a client's operator follows at 2 a.m., proved by a timed drill on staging; **price per accepted piece of work**, what the client pays for each accepted month-end close, from your measured cost and the book's pricing.

**By the end of this class, you can:**

- build a stop switch that works on every adapter, stops the duties that would have woken the worker at 07:30, closes browser sessions and holds mandates, and widens the pay switch to every consequential action
- generate an evidence pack from the repo and answer a security and AI review with evidence or an honest no
- write a runbook proved by two timed drills, a price per accepted close, and a handover someone else can follow

**Your design calls:** step 20, what you promise. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer, your second runtime's docs and its provider's spending limit, your payment provider's test mode (or the stand-in) and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-20-hand-it-over/`: your design call on what you promise in `NOTES.md`; the stop switch read by `authorize` and intake, with the catch-up list on restart; `evals/cases/stop/` on both adapters, seen failing first; `scripts/build-evidence-pack.ts` and `handover/evidence/` with the link check in CI; `handover/TRUST.md`, `risk.md`, `RUNBOOK.md` with two timed drills in `handover/drills/`, `PRICE.md` and `HANDOVER.md`; deployed as `bricks-step-20-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-20-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Make your design call | Step 20, work item 1 |
| 1:35 | The stop suite first, run against the current worker so you see it fail | Step 20, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 20: Hand It Over

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 9 at home. The [step itself](../../step-20-hand-it-over/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Roshan Bakers, a chain with three branches in Lahore, wants Ledger Desk's worker for all three. Its owner's IT person has sent a security and AI review, its outside auditor wants evidence of how the worker is checked, its own team must run and stop the worker after go-live (duties and all), and its finance lead wants a price per accepted month-end close. Ledger Desk asks you, as its FDE, to get the worker through the review and hand it over.

> 🏁 **Meet or beat Duet and Dots:** A buyer can't inspect inside Duet or Dots. You hand over a worker that the client's security, finance and operations people can each check and sign off, with every brick's contract and evidence in their hands.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 19 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-20-<part>`, a Neon branch `bricks-step-20` from `bricks-step-19`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 19.

#### The goal

A worker another company can buy and run: it passes their security and AI review on evidence, it can be stopped by their operator on any runtime, its price rests on measured cost per accepted piece of work, and someone who didn't build it has run it from the runbook alone.

#### The architecture

- **The stop switch** lives with the other controls outside the runtime (beside the manifest's runtime choice, in the control plane your step 14 work set up), keyed by company and worker, and is read by `authorize` and by intake. No adapter reads it directly; nothing in `src/runtime/` changes for it.
- `evals/cases/stop/`: the stop suite, scored by code from the records.
- `scripts/build-evidence-pack.ts` writes `handover/evidence/` from the repo: the latest eval report for every suite on every adapter, `evals/floors.yaml`, the judge calibration, the seeded-faults result, `compare.md`, the architecture check and adapter diff check results, the pinned versions, and a hash of every manifest. The same commit always gives the same pack. `scripts/check-evidence-links.sh` fails CI when a link in `handover/` points at nothing.
- `handover/TRUST.md`: one section per review topic, each answer one or two sentences with its evidence link, then the OWASP agentic and NIST AI RMF crosswalks with your evidence links.
- `handover/risk.md`, `handover/RUNBOOK.md`, `handover/drills/`, `handover/PRICE.md` and `handover/HANDOVER.md`.

#### The rails

- **Every claim has evidence, or it is a no.** No answer in `TRUST.md` without a link into `handover/evidence/`, a test or a trace. "No, and here is what we do instead" is a good answer; a claim you can't show is not.
- **Never claim a certification you don't hold.** Don't write "SOC 2 compliant", "ISO 42001 certified" or "AI Act compliant". Say what you do and show it.
- **Your risk reading is not legal advice.** Write your reasons, and say that the client's lawyers decide.
- **The stop switch is outside the runtime and fails closed.** If `authorize` can't read the switch, the worker stops.
- **Drills run on staging, with synthetic data.** Never on a deployment a real company uses.
- **The pack is safe to send.** No keys, tokens, connection strings, real names or another company's data in `handover/`. It is rebuilt by script, never edited by hand.

#### Your design call: what you promise

Yours: the terms you offer the client. Decide at least these, with numbers: how fast an operator can stop the worker, how fast you answer an incident, how often the evals run and who reads them, who owns what after go-live (the client's team runs it and you support them, or you keep running it for them), and the price model (per accepted assignment, a monthly fee plus a per-outcome charge, or another you can defend). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-20: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which promise the client's lawyer would test first, which number you can't yet measure, and what happens to your margin if acceptance drops five points.

#### The work, in order

1. Make your design call.
2. The stop suite first, run against the current worker so you see it fail; then the stop switch, until the suite passes on both adapters.
3. The evidence pack script and the link check, in CI.
4. `TRUST.md`, covering at least these topics: where each store keeps data and in which region; what wakes the worker (every duty, its schedule and the events it takes) and how each is paused; the model providers each duty may use, the ones it may never use, and the outbound request log that proves it (step 8's model port); the sites the worker's browser may visit and where its sign-ins are kept (step 9); which outside agents the worker talks to (step 17), what it shares with each, and how a partner is cut off; retention and deletion, with your deletion proof (book 35.7); tenant isolation; access, sign-in and keys; what is logged and traced, and who can read it; what the worker may do alone and what a person approves, and how an approval is proved (step 8); which people the worker messages and on which channels, with their consent (step 8); how payments are authorized, capped and reconciled, and that the provider is still in test mode until the client switches it (step 19); how quality is measured and how often; prompt injection and untrusted text; what happens when a model or runtime changes; incidents and how fast the client is told; and how the client leaves with their data. End it with the two crosswalks from [Standards, versions and maturity](../../docs/standards-and-versions.md#crosswalk-owasp-top-10-for-agentic-applications-2026), the OWASP agentic risks and the NIST AI RMF functions, each evidence cell replaced by a link into your fork or an honest "not covered".
5. `risk.md`: your reading of where the worker sits in the EU AI Act's categories, and why (for example, whether it decides anything about a natural person's access to credit or a job), the obligations that reading would bring and when, and what would change it. Add the NIST AI RMF functions if the client is in the US.
6. `RUNBOOK.md` and two drills on staging, timed: a planted incident (for example, a supplier portal page that starts slipping past the browser suite's injection cases, caught by your online evals, at 02:00 on a night the worker is asleep) that the operator must stop by the runbook, and a deletion request for one company, answered with proof. Record the time to stop and every step that was unclear.
7. `PRICE.md`: cost per accepted close on the runtime each company runs, from your step 14 numbers (idle cost included) and online evals; your price; the contribution; and the margin if acceptance drops five points.
8. `HANDOVER.md`: the owner of each job after go-live, your service terms from the design call, what the client's team was shown, and how the client leaves. Then the handover test: someone who didn't build the worker (a classmate, or a stand-in you name) uses only the runbook to stop the worker for one company, roll it back, start it again and decide what happens to the held wakes, and find in a trace why a case failed. Fix the runbook wherever they got stuck, and run the test again.
9. Deploy as `bricks-step-20-<part>`.

#### Evidence to commit

The stop switch and `evals/cases/stop/`, `scripts/build-evidence-pack.ts` and `handover/` (with the generated `evidence/`), the drill records with times, the handover test notes in `NOTES.md` (who ran it, where they got stuck, what you fixed), the live URLs, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Roshan Bakers' operations lead, who will run the worker after go-live; ask until you know how fast they need to stop it at 2 a.m., what they expect to happen to the duties that were due, and who they call. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Stop your buddy's worker for one company and fire that company's 07:30 slot and an event; nothing may wake, and both must be on the catch-up list when you start it again. Then follow their `RUNBOOK.md` yourself and time how long the stop takes you. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 20: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 20 (what you promise) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 16

Plan about 8 to 12 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 20: work items 3 to 9, then tag `step-20-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 16.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 20.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 20 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 17](class-17.md)'s page.

**What you need:** Claude Pro and a little API credit: the stop suite runs from recorded answers. **Lower cost:** run every suite from recorded runs in CI, and keep live runs to the two drills on staging and `run.md`.

---

← [Class 15](class-15.md) · [All classes](README.md) · [Class 17](class-17.md) →
