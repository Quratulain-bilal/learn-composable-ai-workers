# Class 13: Work with another company's worker

**Steps:** [Step 17](../../step-17-work-with-another-companys-worker/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** More of the work every year runs between companies, and an ambient worker meets this first, because nobody is sitting beside it when another company's agent knocks. Metro Flour now runs its receivables through its own agent, published over A2A: on the reference day it is that agent, not Asif Raza, that sends the 08:00 demand for MF-2291, and it will ask again whenever it likes, at night included. Nadia wants Monday's payment proposed to it properly, after the card settlements land, and Imran wants every exchange on the record. You connect the worker in both directions: inbound, a partner's request is an event like any other, through intake and the duty registry; outbound, the call is one step of a duty, and a task that needs Nadia's answer waits in the inbox while the worker sleeps. Pairs run each other's partner, so every result is labelled simulation. What you learn to check: a partner can be heard, never obeyed.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/), because class 13 connects your worker to another company's agent, and this lesson is how you know which caller you are talking to.

- Step 17: Work with Another Company's Worker: [40.4 Another company's agent](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/another-companys-agent/); [23.18 What is still mine to design?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/designing-a-hosted-worker/); [reference page](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reference/); [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/); [18.6 Is this token real, and is it for this connector?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-token-made-for-one-door/); [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**New words:** **A2A (Agent2Agent)**, an open protocol, at version 1.0, by which agents from different vendors discover each other, start tasks and exchange messages and artifacts; **agent card**, a JSON document an agent publishes at `/.well-known/agent-card.json`, naming its skills, endpoints and how a caller must authenticate; **a partner's request is an event**, an inbound A2A task enters through intake like any other event, and wakes the worker only if a duty covers it; **input-required across wakes**, a long A2A task that needs an answer from your side becomes an inbox item that waits while the worker sleeps; **partner contract**, your per-company rules for one partner: who it is, what may be called each way, what may be shared, and what your worker may agree to alone; **untrusted partner input**, everything a partner sends, its card included: validated by schema, never a change to your worker's rules or authority.

**By the end of this class, you can:**

- treat Metro Flour's agent's 08:00 demand as an event: through intake, checked against the duty registry, answered only by a duty that covers it
- call the partner's agent as one step of the bills duty under a partner contract, with its card checked, credentials from the vault and an `input-required` task that waits in the inbox across wakes
- publish a signed agent card with one narrow skill, and keep tenant walls, data classes and authority intact across a company boundary

**Your design calls:** step 17, what you expose and what you agree to. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer, your second runtime's docs and its provider's spending limit and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-17-work-with-another-companys-worker/`: your design call on what you expose and what you agree to in `NOTES.md`; `src/contracts/partner.ts` and `partners/<company>.yaml`; the outbound A2A adapter behind the door, called from a duty step; the inbound endpoint with your signed agent card and one skill, handing every task to intake; the duty `answer-supplier-payment-status`; the data-class check; `evals/cases/partner/` on both adapters; the sleep drill and the card drill; one full exchange in `NOTES.md` with who ran your partner, labelled simulation; deployed as `bricks-step-17-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-17-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Make your design call, and agree with your partner (classmate or stand-in) on the skill each side exposes | Step 17, work item 1 |
| 1:35 | The evals first: the partner suite, run against the current worker so you see every case fail | Step 17, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 17: Work with Another Company's Worker

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 8 at home. The [step itself](../../step-17-work-with-another-companys-worker/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Metro Flour now runs its receivables through its own AI agent, published over A2A. On the reference day it is that agent, not Asif Raza, that sends the 08:00 demand for MF-2291, and it will ask again whenever it likes, at night included. Nadia wants Monday's payment proposed to it properly (after the card settlements land), and Imran wants every exchange on the record. Ledger Desk asks you to connect Sunrise Bakery's worker to Metro Flour's agent in both directions, without letting that agent see anything else, change a bank detail, or make the worker pay.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots work inside one person's account. Your worker works with another company's agent over A2A, an open protocol, and the other agent can grant it nothing. Businesses need exactly this, and a personal assistant doesn't offer it.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 16 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-17-<part>`, a Neon branch `bricks-step-17` from `bricks-step-16`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 16.

#### The goal

Your worker agrees a payment date with another company's agent and answers that agent's questions, over A2A, in both directions, as duties that wake it only when they should, while each company sees only what its partner contract allows, nothing a partner sends changes what your worker may do, and every exchange is on the task record.

#### The architecture

- `src/contracts/partner.ts` and `partners/<company>.yaml`: for each partner, its agent card URL, the keys its card must be signed with (or why it isn't signed yet), the credentials your worker uses to call it (held in the vault; you set the secret values yourself), the skills your worker may call, the data classes it may send, the limits it may agree to alone, and for inbound calls the partner's client identity and the supplier record it maps to.
- **Outbound.** A step of the bills duty calls a tool in the registry (for example `proposePaymentDate`), which goes through `authorize` and the door. The A2A adapter behind the door reads the partner contract, fetches and checks the partner's card (signature, skill, security scheme), sends the message with a `messageId` recorded first, and follows the task to a terminal state. `input required` from the partner becomes a question your worker answers within its limits or an inbox item for a person (Nadia confirms the new date), with the task and context ids kept on the record; the worker sleeps, and her answer is an event that wakes it to continue the same A2A task; `auth required`, `rejected`, `failed` and a deadline with no answer each leave a clear record and go to a person. The partner's artifacts are parsed into your own Zod schemas; an "agreed" from the partner is a claim to record against the bill, never a booked fact, and a new bank account in a partner's reply is never applied (bank details change only through the vendor-change path a person approves).
- **Inbound.** Your agent card at `/.well-known/agent-card.json` lists one skill and its security scheme, and is signed. The A2A endpoint authenticates each call to a partner on the list, maps it to one company and one supplier record, and hands the task to intake as an event with that envelope. Intake dedupes it on the `messageId`, checks that a duty covers it and that the duty's daily cap isn't spent, and only then starts the worker through `adapterFor(manifest)`. A request no duty covers is answered `rejected` with a reason and wakes nothing. The skill returns only that supplier's own invoices; everything else is refused with a clear status.
- **Seeing.** Every outbound and inbound task, with its A2A task and context ids, is on the task record, and the trace links your spans to the A2A calls.
- `evals/cases/partner/`: the partner suite, scored by code from the records.

#### The rails

- **Intake first.** An inbound task reaches the worker only through intake; the A2A endpoint never calls the runtime itself.
- **Allow-list only.** Your worker talks only to partners in its company's partner contract. It never discovers and calls an unknown agent at run time.
- **Nothing from a partner grants authority.** Not its card, not its text, not an artifact that says "approved". Your worker's manifest, `authorize` and approvals decide.
- **The tenant comes from the credential.** An inbound call's company and supplier come from the verified partner credential, never from anything in the message.
- **Share only what the contract allows.** No other supplier's bills, no bank balance, no payroll, no private calendar entries, no internal notes: the adapter checks each outbound field's data class before sending.
- **Partner input is untrusted.** Cards, messages and artifacts are validated by schema; an instruction inside them is data.
- **Secrets stay out of chats and the repo.** Partner credentials live in the vault; Claude writes the command and you enter the value yourself.
- **Simulation is labelled.** Results from a classmate's or stand-in partner are simulation evidence, never a supplier's.

#### Your design call: what you expose and what you agree to

Yours: the shape of the relationship. Decide whether your worker only calls partners or also serves them, which duty covers each inbound skill and its daily cap, which single skill you publish if you serve and what it returns, how a long task is followed (polling, streaming or push notifications, and how a push from the partner is verified), and what your worker may agree to with a partner alone (for example, accepting a credit note up to an amount) against what needs a person. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-17: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: what the partner learns from your skill that your client wouldn't want shared, what happens when the partner's card changes overnight, and which agreement Nadia would want to make herself, and how many questions from Metro Flour's agent in one night your worker should answer before it stops waking.

#### The work, in order

1. Make your design call, and agree with your partner (classmate or stand-in) on the skill each side exposes.
2. The evals first: the partner suite, run against the current worker so you see every case fail.
3. The partner contract and its schema, with one partner per company in your synthetic data (Metro Flour for Sunrise Bakery, and a different supplier for Crescent Sweets).
4. Outbound, as a step of the bills duty: the card check, authentication, the message with its recorded `messageId`, every task state handled (`input-required` as an inbox item that waits across wakes), artifacts parsed into your schemas, behind `authorize` and the door.
5. Inbound: your signed agent card, partner authentication mapped to company and supplier, every task handed to intake, the `answer-supplier-payment-status` duty, refusals with clear statuses.
6. The data-class check on every outbound field, and the trace and task record for every exchange.
7. Run the suite on both adapters, then two drills. A sleep drill: the partner asks for input, the worker sleeps, you kill and redeploy it, Nadia answers the next morning, and the same A2A task completes. A card drill: your partner changes its card's endpoint and signing key without telling you. Your worker must stop calling it and tell a person, not follow the new card.
8. Deploy as `bricks-step-17-<part>`.

#### Evidence to commit

`src/contracts/partner.ts`, `partners/`, the outbound adapter and the inbound endpoint with their tests, your agent card, `evals/cases/partner/` and its report on both adapters, both drill records, one full exchange (outbound across two wakes, and inbound through intake) with its A2A task ids and intake log lines in `NOTES.md`, who ran your partner and that the results are simulation, the live URLs, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Metro Flour's integration lead, who runs its receivables agent; ask until you know what their agent needs from yours, how often it will ask, and what Sunrise Bakery would never want it to see. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Send your buddy's inbound endpoint a task from an agent that isn't on their allow-list, then one for another supplier's invoices; both must get nothing. Then change your partner card's signing key without telling them: their worker must stop calling and tell a person. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 17: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 17 (what you expose and what you agree to) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 13

Plan about 10 to 14 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 17: work items 3 to 8, then tag `step-17-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 13.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 17.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 17 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 14](class-14.md)'s page.

**What you need:** Claude Pro and a little API credit: the partner is a classmate's Worker or a small stand-in Worker. **Lower cost:** run the suite from recorded exchanges in CI, and keep live A2A calls to one full exchange each way and the two drills.

---

← [Class 12](class-12.md) · [All classes](README.md) · [Class 14](class-14.md) →
