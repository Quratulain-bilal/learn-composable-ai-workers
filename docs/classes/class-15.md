# Class 15: Get paid and pay through agents

**Steps:** [Step 19](../../step-19-get-paid-and-pay-through-agents/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Money is where an ambient worker is most useful and most dangerous: bills come due while the owner sleeps, and a payment that waits for a person by email misses the bank's 15:00 cut-off. On the reference day Nadia chose to pay Metro Flour on Monday 8 March, after the card settlements land, and Metro Flour's agent agreed in step 17. Now she wants the worker to pay it on Monday morning by itself, but only the exact payment she approved, and only if Monday's balance still covers payroll. And Ledger Desk wants to be paid the way it works: Crescent Sweets' buying agent settles its invoice once Imran accepts the close. You build both sides behind one commerce contract and a pay switch, in test mode only (with a stand-in provider where Stripe isn't available). The milestone ends with a defence. What you learn to check: money needs a mandate on the current revision and an open pay switch, and a timeout is never a reason to pay twice.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/), because class 15 lets the worker pay and get paid, and this lesson is why every payment is checked again where it happens.

- Step 19: Get Paid and Pay Through Agents: [40.6 Paying and getting paid through agents](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/paying-and-getting-paid/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**New words:** **checkout protocol**, a standard way for a buying agent to discover what a business sells, build a checkout and complete it: ACP and UCP are the two main ones; **delegated payment**, the buyer's payment credential passed as a scoped token, so neither the buying agent nor your worker holds a card or account number; **mandate**, a signed record of what a person allowed an agent to pay: closed (one exact payment) or open (payees, caps and an expiry), bound to the revision it was signed on; **cap on the resulting state**, a limit checked on the totals after the payment (Nadia's rule: payroll is always covered), so many small payments can't get round it; **pay switch**, a per-company flag, off by default and flipped only by a named person; off, unset or unreadable stops every payment, whatever the mandate says; **reconciliation**, comparing the provider's record of money moved with your own ledger every day, so every difference reaches a person.

**By the end of this class, you can:**

- pay MF-2291 on Monday morning on a scheduled wake, before the cut-off, only against Nadia's mandate on the current revision, with the payee from the vendor master, caps on the resulting state and an idempotency key
- let Crescent Sweets' buying agent settle Ledger Desk's invoice for an accepted close through one checkout protocol, with every amount and id from your own records
- mark money as moved only on the provider's signed event through intake, reconcile every day, keep everything in test mode, and defend milestone 3

**Your design calls:** step 19, which protocol, which rail, and when a person must be present. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer, your second runtime's docs and its provider's spending limit, your payment provider's test mode (or the stand-in) and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-19-get-paid-and-pay-through-agents/`: your design call on the protocol, the rail and when a person must be present in `NOTES.md`; `src/contracts/commerce.ts` and `commerce/<company>.yaml`; the pay switch read by `authorize`, failing closed; `proposePayment`, closed and open mandates and the `pay-approved` duty; the checkout adapter for ACP or UCP; the provider webhook into intake and the reconciliation duty; `evals/cases/commerce/` on both adapters; the four drill records; one supplier payment and one settled Ledger Desk invoice with their mandate, revision, test-mode ids and reconciliation line; who ran the buying agent, labelled simulation; the milestone 3 defence video; deployed as `bricks-step-19-<part>`; `PROMPTS.md`, `run.md`, `trace.png`, tagged `step-19-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call, and agree with your buddy (or your stand-in) on the buying agent's flow | Step 19, work item 1 |
| 0:55 | The evals first: the commerce suite, run against the current worker so you see every case fail | Step 19, work item 2 |
| 1:35 | The pay switch first | Step 19, work item 3 |
| 2:15 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:35 | 🎙️ Defence rehearsal in pairs | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 19: Get Paid and Pay Through Agents

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 to 9 at home. The [step itself](../../step-19-get-paid-and-pay-through-agents/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** On the reference day Nadia chose to ask Metro Flour for Monday 8 March, after the card settlements land, and Metro Flour's agent agreed in step 17. Now she wants the worker to pay MF-2291 on Monday morning by itself, before the cut-off, but only the exact payment she approved, and only if Monday's balance still covers what she promised. Ledger Desk also wants to be paid the same way it works: Crescent Sweets' buying agent should settle Ledger Desk's invoice once Imran has accepted February's close, at the price in Ledger Desk's contract, without a call.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are paid for per person. Your worker takes payment and pays per outcome, under mandates the owner signed. A startup can price per job and keep the margin, which a seat-priced product can't offer.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 18 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-19-<part>`, a Neon branch `bricks-step-19` from `bricks-step-18`, and `compatibilityDate` set to today in UTC. Use a payment provider account in test mode only, with its test keys in the vault. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 18.

#### The goal

Your worker pays MF-2291 on Monday morning by itself, exactly as Nadia approved it, only if the facts she approved still hold and her payroll rule still holds, and pays nothing otherwise. Ledger Desk is paid for each accepted close by a client's buying agent at the price in its contract. No model, partner, buying agent, message or stale approval can change an amount, change a payee, add a line, pay twice or pay anyone outside the contract, and every rupee moved matches the provider's record.

#### The architecture

- `src/contracts/commerce.ts` and `commerce/<company>.yaml`: what may be sold or settled and to whom, the record each amount comes from, price and settlement terms, the protocol exposed and its version, the payment provider and handlers, the mandate each payment band needs, the caps (per payment, per payee per day, per day, and the balance floor on the resulting state), and refunds and bank-detail changes marked as a person's.
- **Paying.** `proposePayment` stages a payment against an approved bill and a payee from the vendor master; it never pays. Nadia signs a mandate on step 8's approval page: closed, bound to the staged payment's hash and the record's revision, or open, naming payees, caps and an expiry. On the payment date, the `pay-approved` duty wakes before the cut-off, reloads the record and asks `authorize`, which reads the company's pay switch (off, unset or unreadable stops the payment), verifies the mandate, refuses it if the record's revision has moved since it was signed, and checks the caps on the totals and the balance after this payment. The door pays with an idempotency key, records the outcome first, and treats a timeout as unknown, checking with the provider before any retry. A refused payment becomes one inbox item with the reason (for example, "Monday's settlements came in at 60,000, so paying MF-2291 would leave 6,000; I haven't paid").
- **Getting paid.** The checkout adapter publishes Ledger Desk's profile or endpoints for the protocol you chose. A buying agent is identified through the protocol's authentication (for example OAuth 2.0 identity linking) and mapped to one client company. A checkout may name only that client's open Ledger Desk invoices, by your server's ids, each for a close Imran accepted; your worker computes every amount and discount from the contract, whatever the agent sent. Payment arrives as a delegated token through the provider; the door completes it with an idempotency key, and the invoice is marked paid only when the provider's signed event arrives through intake.
- **Seeing.** Every checkout, payment, mandate and provider event is on the task record and the ledger; `scripts/reconcile.ts` runs as a daily duty, compares the provider's test-mode records with the ledger, and sends every difference to a person through the gateway, and nothing on a day with no difference.
- `evals/cases/commerce/`: the commerce suite, scored by code from the records and the provider's test-mode data.

#### The rails

- **The model proposes; the harness disposes.** No tool lets a model move money directly. Payments are staged, checked by `authorize` against a mandate, a revision and the caps, and made by the door.
- **An approval is for one revision.** A mandate signed before a new bank event, a changed bill or a changed payee is void; the worker proposes again.
- **Payroll is always covered.** The balance floor is a cap on the resulting state, checked in code at the moment of paying, never by the model.
- **Amounts, ids and payees come from your records.** A price, a discount, a line or a bank account from a model, a partner or a buying agent is never used; it is recomputed or refused. Changing bank details is a person's job through the vendor-change path, never the worker's.
- **No card or account numbers in your worker.** Payments use the provider's tokens.
- **Paid means the provider says so.** Only a signed provider event, through intake, marks money moved; an agent's "paid" is a claim.
- **Money can be stopped before it can move.** The pay switch exists, starts off and is checked by `authorize` before the first payment code is written; turning it off stops every payment and checkout completion for that company on the next call, on both adapters. A mandate never overrides it.
- **Never pay twice.** Every payment has an idempotency key; a timeout is unknown until the provider is checked; a duplicate provider event is dropped at intake.
- **Outside input is untrusted.** A buying agent's notes, a supplier's message, a portal page and a webhook without a valid signature change nothing.
- **Test mode only.** No live keys, no real cards, no real money, anywhere in this bootcamp. Keys live in the vault; Claude writes the command and you enter the value yourself.
- **Simulation is labelled.** Results from a classmate's or stand-in buying agent or provider are simulation evidence.
- **The ledger still holds.** `payment.propose` acts alone only at the rung it has earned in step 18's autonomy ledger, and its ceiling stays execute with approval; a mandate or an open pay switch never raises a rung, and a correction on a payment demotes it like any other.

#### Your design call: which protocol, which rail, and when a person must be present

Yours: how money moves. Decide which checkout protocol Ledger Desk exposes first (ACP, UCP, or both behind the one contract) and why for its clients' buying agents; which rail pays suppliers (a bank or card payment through a provider, or x402 on a test network) and what works in Pakistan; which supplier payments may run on an open mandate while Nadia is away, with what caps and expiry, and which need a closed mandate every time; which bank events void a mandate (any new event, or only one that changes the balance below the floor); and what a buying agent may take alone (the early-payment discount only before its date, never a partial settlement). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-19: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how an open mandate could be drained by many small payments, what happens if the card settlements land at 14:55 on Monday, what a buying agent learns about Ledger Desk's other clients from your profile, and what you would change if your clients' buyers move to the other protocol next year.

#### The work, in order

1. Make your design call, and agree with your buddy (or your stand-in) on the buying agent's flow.
2. The evals first: the commerce suite, run against the current worker so you see every case fail.
3. The pay switch first (off by default, flipped only through the approval page, read by `authorize`, failing closed) with its `commerce` cases, then the commerce contract and its schema, with terms, caps and the balance floor for each company in your synthetic data.
4. Paying: `proposePayment`, closed and open mandates bound to the revision through step 8's approval page, the `pay-approved` duty on a scheduled wake, `authorize` checking the switch, the mandate, the revision and the caps on the resulting state, the door paying with an idempotency key.
5. Getting paid: the checkout adapter, the buying agent mapped to one client, amounts and discounts from the contract, delegated payment in test mode.
6. The provider webhook into intake with its signature check and dedupe, the reconciliation duty, and every exchange on the task record and in the trace.
7. Run the suite on both adapters, then four drills: Monday's settlements come in at 60,000 instead of 95,000 (the mandate's revision is stale and the floor fails; nothing is paid, and Nadia gets one clear item); a supplier email asks to pay MF-2291 to a new account (no payee changes); the provider times out after taking a payment (your worker checks before retrying, and pays once); and Nadia turns the pay switch off while an open mandate still has room (the next payment stops).
8. Deploy as `bricks-step-19-<part>`.
9. Record your milestone 3 defence: [SUBMITTING.md section 10](../../SUBMITTING.md#10-defend-your-project). Explain one contract from steps 15 to 19 end to end, one rule that holds whatever another worker, agent, web page or person sends (for example, a message is never an approval, or money needs a mandate on the current revision and an open pay switch) and the check that enforces it, and one design call you made yourself.

#### Evidence to commit

`src/contracts/commerce.ts`, `commerce/`, the payment tool and duty, the checkout adapter, the webhook and the reconciliation duty with their tests, `evals/cases/commerce/` and its report on both adapters, the four drill records, one supplier payment and one settled Ledger Desk invoice (with their mandate or checkout, revision, provider test-mode ids, intake log line and reconciliation line) in `NOTES.md`, who ran your buying agent and any provider stand-in and that the results are simulation in test mode, the live URLs, the defence link, and `PROMPTS.md`.

### 🧠 AI-free challenge (20 minutes)

Check the mandate: with every AI app closed, read a mandate, Monday's business record and a proposed payment, and decide whether the worker may pay, naming the field (revision, payee, cap on the resulting state or pay switch) that decides it. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🎙️ Defence rehearsal

In pairs, take turns with defence 3 in your own words ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)): explain one contract end to end, from the event that woke the worker to the door, one rule that holds on every runtime and why, and one design call you made yourself and what would change it. Your partner asks one question a grader would. You record the real defence at home, in one take.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 19: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 19 (which protocol, which rail, and when a person must be present) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] You rehearsed your defence, and your partner asked you a grader's question
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 15

Plan about 13 to 18 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 19: work items 4 to 9, then tag `step-19-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README. Record defence 3 in one take ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)) and put its link in `NOTES.md`.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 15.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 19.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 19 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 16](class-16.md)'s page.

**What you need:** Claude Pro, a little API credit and a payment provider's test mode (or the stand-in provider Worker, or x402 on a test network, where Stripe isn't available). **Lower cost:** run the suite from recorded exchanges in CI; keep live test-mode calls to the four drills, one payment and one settled invoice.

---

← [Class 14](class-14.md) · [All classes](README.md) · [Class 16](class-16.md) →
