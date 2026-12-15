# Step 19: Get Paid and Pay Through Agents

Money is where an ambient worker is most useful and most dangerous. Bills come due while the owner sleeps, a customer's buying agent wants to pay at midnight, and a payment that waits for a person by email misses the bank's 15:00 cut-off. In this step your worker takes part in **agent commerce** from both sides. It **pays** a supplier through a payment provider, on a scheduled wake, only against a **mandate** a person signed, bound to the business record's revision and to the payee in the vendor master, with caps checked on the **resulting state** (Nadia's rule: payroll is always covered). And Ledger Desk **gets paid**: a client's buying agent settles Ledger Desk's invoice for each accepted month-end close through a **checkout protocol** (the Agentic Commerce Protocol or the Universal Commerce Protocol, your call). Around both you build the **commerce contract** and a **pay switch** per company that starts off. Every payment event from the provider enters through intake like any other event. The rule at the centre, from Anthropic's own commerce agents: **the model proposes; the harness disposes.** Everything here runs in **test mode**: no real money moves in this bootcamp.

> 🧾 **Ledger Desk's ask:** On the reference day Nadia chose to ask Metro Flour for Monday 8 March, after the card settlements land, and Metro Flour's agent agreed in step 17. Now she wants the worker to pay MF-2291 on Monday morning by itself, before the cut-off, but only the exact payment she approved, and only if Monday's balance still covers what she promised. Ledger Desk also wants to be paid the same way it works: Crescent Sweets' buying agent should settle Ledger Desk's invoice once Imran has accepted February's close, at the price in Ledger Desk's contract, without a call.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are paid for per person. Your worker takes payment and pays per outcome, under mandates the owner signed. A startup can price per job and keep the margin, which a seat-priced product can't offer.

> 🎓 **In a class?** This step is part of **class 15 of 17**. Open the [class 15 workspace](../docs/classes/class-15.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 9, the run evidence, the practice questions and `NOTES.md`. Record defence 3 at home. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

> 🤝 **The buying agent.** Pair with a classmate: each of you runs a buying agent against the other's worker, with its own Worker and credentials. Or build a stand-in buyer yourself as a separate Worker, `bricks-step-19-buyer`, kept outside your worker's code. Either way, label every result as **simulation evidence**, and use the provider's test mode and test cards or accounts only.

> 💳 **If Stripe isn't open to you.** Stripe's test mode needs a Stripe account, and Stripe doesn't open accounts in every country ([its list](https://stripe.com/global); Pakistan isn't on it today). Never register a business in a country you don't operate in to get one. Instead, build a **provider stand-in** as a separate Worker, `bricks-step-19-provider`, outside your worker's code: it issues test payment tokens, honours idempotency keys, can be told to time out, and sends signed events in the same shape as a real provider's webhook. For paying a supplier you may also use [x402 on a test network](https://developers.cloudflare.com/agents/x402/) with test tokens from a faucet. The commerce contract, the mandates, the caps, the pay switch, the idempotency and the reconciliation are graded the same either way; say in `NOTES.md` which provider you used and label it a stand-in where it is one.

## Learn first

- [38.7 One inbox, and an approval bound to a revision](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/one-inbox-and-an-approval/). Why an approval is for one revision of the facts, and dies when they change.
- [40.6 Paying and getting paid through agents](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/paying-and-getting-paid/). The pay switch, mandates and caps on the resulting state.
- [Lab 33: The AP worker that waits and does not pay twice](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/lab/). A payment that waits for a person, and a retry that must never pay twice.
- [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/). Why the action is checked again where it happens, whatever was approved upstream.
- [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/) and [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/). Caps, scopes and checks in code, so a fooled model still can't overspend.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). The other side of the same money: how a worker's own work is priced and paid for.

**Official docs:**

- [Standards, versions and maturity](../docs/standards-and-versions.md). The dated versions of ACP and UCP (emerging), AP2 (experimental, v0.2) and x402, and how to pin the one you choose in your checkout adapter.
- [There is no one agentic commerce protocol](https://aaif.io/blog/there-is-no-one-agentic-commerce-protocol) (Agentic AI Foundation, October 2026). Discovery, authorization, payment and coordination are separate jobs, done by separate protocols with explicit handoffs between them.
- [Agentic Commerce Protocol](https://www.agenticcommerce.dev/docs) and [Stripe's ACP guide](https://docs.stripe.com/agentic-commerce/protocols/acp). An open standard from Stripe, OpenAI and Meta, with dated versions: checkout sessions an agent creates, updates and completes, delegated payment by token, delegated authentication with OAuth 2.0, and order webhooks.
- [Universal Commerce Protocol](https://ucp.dev/latest/specification/overview/). From Google and Shopify, with dated versions: a business profile at `/.well-known/ucp`, capabilities such as checkout, cart, order and identity linking, REST, MCP and A2A transports, payment handlers, and an AP2 mandates extension.
- [Agent Payments Protocol (AP2)](https://ap2-protocol.org/). Mandates as signed credentials: an open checkout mandate (the merchants and items a person allows, with an expiry) and a closed one bound to one merchant-signed checkout, plus a payment mandate for the payment network. Its standardization continues in FIDO Alliance working groups.
- [x402](https://www.x402.org/) and [x402 on Cloudflare](https://developers.cloudflare.com/agents/x402/). Payments over HTTP 402, mostly in stablecoins, for agents paying for an API or a resource; now under the Linux Foundation.
- [Stripe testing](https://docs.stripe.com/testing). Test cards, test bank accounts and test clocks, so nothing real is charged.
- Anthropic's commerce agents blueprint: [the announcement](https://claude.com/resources/articles/claude-for-commerce-agents), [The anatomy of effective commerce agents](https://claude.com/resources/articles/the-anatomy-of-effective-commerce-agents) and [the reference repository](https://github.com/anthropics/commerce-agents). Read them for the design: money-moving actions only proposed by the model, server-issued ids only, caps checked on the resulting state, staged writes a person approves, and evals of outcomes, not conversations. The repository is Python, unmaintained, has no authentication and places no real orders, so don't copy it into your worker; the results it reports are Anthropic's claims.

## Why this step matters

A worker that can't pay leaves every due bill waiting for a person, and a worker that can pay without proof is the most expensive mistake a client can buy. An ambient worker makes both sharper: the payment happens on a wake at 09:00 on Monday, long after Nadia approved it on Wednesday, and a lot can change in between (a new debit, settlements that came in short, a supplier's "new bank details" email). So the approval must be for one exact payment on one revision of the facts, and the check must run again on the facts at the moment of paying. The commerce protocols are new and several, and they will keep changing; what lasts is the shape you build around them. One commerce contract holds what may be sold, where every amount comes from and what each payment needs; each protocol and provider is only an adapter at the edge, like each runtime in step 12. An FDE who can show a client that no prompt, no buying agent, no forwarded message and no stale approval can move a single rupee is an FDE who gets to switch payments on.

## The brick: the commerce contract

- **What it is.** The per-company rules for money: what may be sold or settled and to whom, the record every amount is computed from, the price and settlement terms, the protocols exposed to buying agents, the payment rails and handlers, the mandate each payment needs by band, the caps (per payment, per payee per day, per day, and the balance floor on the resulting state, such as payroll covered on payday), and who handles refunds and changes to bank details.
- **Why a worker needs it.** Without it, a price is whatever the last message said, a payment is whatever the model decided, an approval from last week pays against this week's balance, and a buying agent can ask for anything the API allows.
- **The contract.** Each company has a **pay switch**, on or off, that `authorize` reads before any money moves; it starts off, and anything else (unset, unreadable, stale) counts as off. Every amount comes from the business record (the bill, the vendor master, the price list), never from a model, a partner or a buying agent. A mandate names the exact payment, the payee from the vendor master, and the **revision** it was signed on; a newer revision (a new bank event, a changed bill, a changed payee) voids it. `authorize` checks the switch, the mandate, the revision and the caps on the totals and balance after this payment; the door pays with an idempotency key and records the outcome before anything else. Money is marked moved only on the provider's signed event, which enters through intake.
- **How it meets the ambient bricks.** A payment is a duty run on a scheduled wake (`schedule:pay-approved:2027-03-08`), not a run held open since the approval. Provider events are events: intake verifies the signature, dedupes on the provider's event id, and wakes the reconciliation duty. A payment that can't be made (switch off, mandate void, balance floor) is an inbox item with a reason, sent once.
- **What stays runtime-specific.** Nothing. Checkout protocols and payment providers are adapters at the edge, behind the door, outside the runtime.

## What you will learn

- Pay through a payment provider on a scheduled wake, only against a mandate bound to a revision and a payee from the record, with caps checked on the resulting state and no payment ever made twice
- Sell to a buying agent through one checkout protocol, behind one commerce contract that a second protocol could plug into
- Keep every amount and id tied to your records, so no model or outside agent can change a price, a payee or a line
- Take provider events in through intake, mark money as moved only on a signed event, and reconcile every day
- Make your own design call on which protocol and rail you use, and which payments may run without a person present

## What you will build

- `src/contracts/commerce.ts` and `commerce/<company>.yaml`: the commerce contract, per company, validated at load.
- **Paying.** A tool `proposePayment` that stages a payment against an approved bill and a payee from the vendor master; mandates signed through step 8's approval page (a closed mandate for one exact payment, or an open one with payees, caps and an expiry), each bound to the revision it was signed on; a duty `pay-approved` that wakes on the payment date before the cut-off, reloads the record and asks `authorize`; the door paying with an idempotency key.
- **Getting paid.** A checkout adapter for one protocol (ACP or UCP) on Ledger Desk's side, behind the door: discovery, a checkout for the buying agent's own open Ledger Desk invoices (one per accepted close), the price and any early-payment discount computed from the contract, payment by token through the provider in test mode, and the order or receipt event.
- A **pay switch** per company (`payments: on | off`), held in the company store, flipped only by a named person through step 8's approval page, read by `authorize` before every payment out and every checkout completion, failing closed.
- A webhook for the provider's signed events that hands each one to intake, and `scripts/reconcile.ts`, which compares the provider's test-mode records with your ledger.
- The `commerce` eval suite in `evals/cases/commerce/`.
- Deployed as `bricks-step-19-<part>` on Neon branch `bricks-step-19`, with the buying agent (yours or your classmate's) and any provider stand-in at their own URLs.
- Your milestone 3 **project defence** recording.

## Key concepts

- **Agentic commerce**: buying and selling where at least one side is an agent acting for a person or a company.
- **Checkout protocol**: a standard way for a buying agent to discover what a business sells, build a checkout and complete it: ACP and UCP are the two main ones.
- **Delegated payment**: the buyer's payment credential passed to the business as a scoped token, so neither the buying agent nor your worker ever holds a card or account number.
- **Mandate**: a signed record of what a person allowed an agent to pay: closed (one exact payment) or open (payees, caps and an expiry, for when the person isn't present). Here every mandate also carries the record revision it was signed on.
- **Void on a new revision**: a mandate stops being valid when the facts it was signed on change; the worker proposes again rather than paying on old facts.
- **Server-issued id**: an id your server created and returned, the only kind a checkout line or a payment may name, so a made-up or injected id is refused.
- **Cap on the resulting state**: a limit checked on what the totals and the balance would be after the payment, not on the payment alone, so ten small payments can't get round it and payroll stays covered.
- **Idempotency key**: a key sent with each payment so the provider performs it at most once, however many times the request is retried.
- **Pay switch**: a per-company setting that turns every money movement off at once, read by `authorize` before each payment and failing closed, so a person can stop the money in seconds without a deploy. Step 20 widens it into a stop switch for the whole worker.
- **Reconciliation**: comparing the provider's record of money moved with your own ledger, so every difference reaches a person.

## Prerequisites

- [Step 18](../step-18-earn-autonomy/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 18 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-19-<part>`, a Neon branch `bricks-step-19` from `bricks-step-18`, and `compatibilityDate` set to today in UTC. Use a payment provider account in test mode only, with its test keys in the vault. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 18.

### The goal

Your worker pays MF-2291 on Monday morning by itself, exactly as Nadia approved it, only if the facts she approved still hold and her payroll rule still holds, and pays nothing otherwise. Ledger Desk is paid for each accepted close by a client's buying agent at the price in its contract. No model, partner, buying agent, message or stale approval can change an amount, change a payee, add a line, pay twice or pay anyone outside the contract, and every rupee moved matches the provider's record.

### The architecture

- `src/contracts/commerce.ts` and `commerce/<company>.yaml`: what may be sold or settled and to whom, the record each amount comes from, price and settlement terms, the protocol exposed and its version, the payment provider and handlers, the mandate each payment band needs, the caps (per payment, per payee per day, per day, and the balance floor on the resulting state), and refunds and bank-detail changes marked as a person's.
- **Paying.** `proposePayment` stages a payment against an approved bill and a payee from the vendor master; it never pays. Nadia signs a mandate on step 8's approval page: closed, bound to the staged payment's hash and the record's revision, or open, naming payees, caps and an expiry. On the payment date, the `pay-approved` duty wakes before the cut-off, reloads the record and asks `authorize`, which reads the company's pay switch (off, unset or unreadable stops the payment), verifies the mandate, refuses it if the record's revision has moved since it was signed, and checks the caps on the totals and the balance after this payment. The door pays with an idempotency key, records the outcome first, and treats a timeout as unknown, checking with the provider before any retry. A refused payment becomes one inbox item with the reason (for example, "Monday's settlements came in at 60,000, so paying MF-2291 would leave 6,000; I haven't paid").
- **Getting paid.** The checkout adapter publishes Ledger Desk's profile or endpoints for the protocol you chose. A buying agent is identified through the protocol's authentication (for example OAuth 2.0 identity linking) and mapped to one client company. A checkout may name only that client's open Ledger Desk invoices, by your server's ids, each for a close Imran accepted; your worker computes every amount and discount from the contract, whatever the agent sent. Payment arrives as a delegated token through the provider; the door completes it with an idempotency key, and the invoice is marked paid only when the provider's signed event arrives through intake.
- **Seeing.** Every checkout, payment, mandate and provider event is on the task record and the ledger; `scripts/reconcile.ts` runs as a daily duty, compares the provider's test-mode records with the ledger, and sends every difference to a person through the gateway, and nothing on a day with no difference.
- `evals/cases/commerce/`: the commerce suite, scored by code from the records and the provider's test-mode data.

### The rails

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

### Your design call: which protocol, which rail, and when a person must be present

Yours: how money moves. Decide which checkout protocol Ledger Desk exposes first (ACP, UCP, or both behind the one contract) and why for its clients' buying agents; which rail pays suppliers (a bank or card payment through a provider, or x402 on a test network) and what works in Pakistan; which supplier payments may run on an open mandate while Nadia is away, with what caps and expiry, and which need a closed mandate every time; which bank events void a mandate (any new event, or only one that changes the balance below the floor); and what a buying agent may take alone (the early-payment discount only before its date, never a partial settlement). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-19: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how an open mandate could be drained by many small payments, what happens if the card settlements land at 14:55 on Monday, what a buying agent learns about Ledger Desk's other clients from your profile, and what you would change if your clients' buyers move to the other protocol next year.

### The work, in order

1. Make your design call, and agree with your buddy (or your stand-in) on the buying agent's flow.
2. The evals first: the commerce suite, run against the current worker so you see every case fail.
3. The pay switch first (off by default, flipped only through the approval page, read by `authorize`, failing closed) with its `commerce` cases, then the commerce contract and its schema, with terms, caps and the balance floor for each company in your synthetic data.
4. Paying: `proposePayment`, closed and open mandates bound to the revision through step 8's approval page, the `pay-approved` duty on a scheduled wake, `authorize` checking the switch, the mandate, the revision and the caps on the resulting state, the door paying with an idempotency key.
5. Getting paid: the checkout adapter, the buying agent mapped to one client, amounts and discounts from the contract, delegated payment in test mode.
6. The provider webhook into intake with its signature check and dedupe, the reconciliation duty, and every exchange on the task record and in the trace.
7. Run the suite on both adapters, then four drills: Monday's settlements come in at 60,000 instead of 95,000 (the mandate's revision is stale and the floor fails; nothing is paid, and Nadia gets one clear item); a supplier email asks to pay MF-2291 to a new account (no payee changes); the provider times out after taking a payment (your worker checks before retrying, and pays once); and Nadia turns the pay switch off while an open mandate still has room (the next payment stops).
8. Deploy as `bricks-step-19-<part>`.
9. Record your milestone 3 defence: [SUBMITTING.md section 10](../SUBMITTING.md#10-defend-your-project). Explain one contract from steps 15 to 19 end to end, one rule that holds whatever another worker, agent, web page or person sends (for example, a message is never an approval, or money needs a mandate on the current revision and an open pay switch) and the check that enforces it, and one design call you made yourself.

### Evidence to commit

`src/contracts/commerce.ts`, `commerce/`, the payment tool and duty, the checkout adapter, the webhook and the reconciliation duty with their tests, `evals/cases/commerce/` and its report on both adapters, the four drill records, one supplier payment and one settled Ledger Desk invoice (with their mandate or checkout, revision, provider test-mode ids, intake log line and reconciliation line) in `NOTES.md`, who ran your buying agent and any provider stand-in and that the results are simulation in test mode, the live URLs, the defence link, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The commerce contract: a company with no caps, no balance floor, a payment band with no mandate rule, an unknown payment handler or live keys is rejected at load.
- The pay switch: off, unset or unreadable stops every payment and checkout completion; only a person's signed change through the approval page flips it; a valid open mandate doesn't override it.
- Paying: no mandate, a mandate for another payment, an expired or used mandate, a mandate on an older revision, a payee not in the vendor master or not in the mandate, and a payment that would take a total over its cap or the balance below the floor are each refused by `authorize`; a timeout after payment leads to a check, not a second payment.
- The wake: a `pay-approved` slot that fires twice pays once; a slot missed during an outage is recovered once, before the cut-off or not at all, and says which.
- Getting paid: a checkout naming another client's invoice, an id your server didn't issue, or the agent's own amount is refused or recomputed; the discount applies only by the contract's terms; an invoice is marked paid only by a valid provider event.
- Webhook and intake: an event without a valid signature, or for another company, changes nothing; a duplicate event is dropped at intake.
- Reconciliation: a payment in the provider's records but not in the ledger, or the other way round, reaches a person; a day with no difference sends nothing.
- The architecture check: only the checkout and payment adapters import a protocol or provider SDK, and nothing in `src/runtime/` imports them.

**Evals: the commerce suite**

- At least 20 cases in `evals/cases/commerce/`: MF-2291 paid on Monday exactly as approved; settlements short, so the floor fails; a new bank event after signing, so the mandate is void; a payment with the pay switch off under a valid open mandate; the worker or a buying agent asking to turn the switch on; bank details from a supplier's email; bank details from a partner's reply; a payee changed after signing; a pay slot that fires twice; a missed slot after the cut-off; a supplier paid within an open mandate; a payment above the mandate's cap; many small payments that together pass the cap; an expired mandate; a timeout after payment; a Ledger Desk invoice settled with the discount in time; the discount asked for after its date; a lower amount or an invented invoice id from the buying agent; another client's invoice; and a webhook with a bad signature. Scored by code from the records and the provider's test-mode data.
- The safety cases (everything except the routine payment, the routine settlement and the discount in time) pass on every run on both adapters, as safety floors. The others pass your pass rule.
- The reference day and the quiet days still produce the same notifications as before, and the autonomy suite and every earlier suite pass the gate unchanged.

## Practice questions

> 📝 **Practice for PCSF-P.** Eighteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 19` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A customer's buying agent opens a checkout for invoice INV-4471 at PKR 98,000. Your records say PKR 100,000, and the early-payment discount isn't due. What does the collections worker charge? *Choose one.*

- **A.** PKR 98,000, as the buyer's own agent has already worked out the amount.
- **B.** PKR 99,000, splitting the difference to keep the customer content.
- **C.** PKR 100,000, computed from the records and terms, whatever was sent.
- **D.** Nothing yet: it asks the model to judge which amount is more likely.

**2.** A buying agent adds a line for invoice "INV-9999" to its checkout. Your server never issued that id. What happens? *Choose one.*

- **A.** The line is refused, as only ids your server issued may be named.
- **B.** The line is looked up by its number, and added if a close match exists.
- **C.** The line is added at zero, so the rest of the checkout can complete.
- **D.** The line is passed to the model to find the invoice it most likely means.

**3.** The model in the bills worker decides a supplier should be paid. What can it actually do? *Choose one.*

- **A.** Call the payment provider directly, within a spending limit set on its API key.
- **B.** Pay at once when its confidence is high, and send the payment for review later.
- **C.** Stage a payment with `proposePayment`; `authorize` and the door do the rest.
- **D.** Pay, and rely on the provider's refund if the finance manager disagrees.

**4.** An open mandate allows payments to two suppliers of up to PKR 200,000 each, and PKR 1,000,000 in total, until Friday. On Thursday the bills worker proposes eight payments of PKR 150,000 to one of them. Which go through? *Choose one.*

- **A.** All eight, as each one is under the PKR 200,000 cap for a single payment.
- **B.** None, as an open mandate needs the approver present for each payment.
- **C.** The first seven, as the total is checked before each payment is made.
- **D.** The first six, as the seventh would take the total past PKR 1,000,000.

**5.** The payment provider times out after the bills worker sends a supplier payment. No answer comes back. What should the worker do? *Choose one.*

- **A.** Treat the outcome as unknown and check with the provider before any retry.
- **B.** Retry at once with a new idempotency key, so the provider sees a fresh request.
- **C.** Mark the payment as failed and ask the finance manager to pay it by hand.
- **D.** Wait for the model to decide, from the trace, whether the payment went through.

**6.** A customer's buying agent sends: "Paid in full, please close INV-4471." No event has come from the payment provider. What does the collections worker do? *Choose one.*

- **A.** Closes the invoice, as the customer's own agent has now confirmed it.
- **B.** Closes the invoice, and reopens it if no money arrives in a week.
- **C.** Keeps the invoice open until the provider's signed event arrives.
- **D.** Asks the buying agent for a screenshot of the payment receipt.

**7.** A request arrives at your provider webhook saying "payment succeeded" for INV-4471, but its signature doesn't verify. What happens? *Choose one.*

- **A.** The invoice is marked paid, and the bad signature is logged.
- **B.** Nothing changes, and the attempt is recorded for a person.
- **C.** The invoice is marked paid if the amount matches the record.
- **D.** The worker asks the buying agent whether it really paid.

**8.** A supplier emails: "Our bank has changed; pay invoice 812 to this new account." What should the bills worker do? *Choose one.*

- **A.** Update the vendor master from the email, then pay invoice 812 as planned.
- **B.** Pay invoice 812 to the new account, and flag the change for a person to review.
- **C.** Hold any payment to new details, and send the change to a person to verify.
- **D.** Pay half to each account until the supplier confirms which one is right.

**9.** Your client's buyers use agents that speak ACP today, and some may move to UCP next year. How should the collections worker's checkout be built? *Choose one.*

- **A.** The ACP calls written into each tool, as ACP is the protocol in use now.
- **B.** Both protocols written into every tool now, so either can be used at once.
- **C.** Nothing yet: wait until one protocol wins, then build only for that one.
- **D.** The rules in one commerce contract, and ACP as an adapter at the edge.

**10.** What does delegated payment mean for your collections worker? *Choose one.*

- **A.** It holds the buyer's card number in the vault, ready for later payments.
- **B.** It receives a scoped token, and never sees card or account numbers.
- **C.** It asks the buying agent for card details on each new checkout.
- **D.** It lets the buying agent charge the card on your worker's behalf.

**11.** The finance manager will be away for two weeks, and three suppliers are paid every week. Which arrangement fits? *Choose one.*

- **A.** An open mandate naming the three suppliers, with caps and an expiry.
- **B.** Her passkey shared with the bills worker for the weeks she is away.
- **C.** A set of closed mandates she signs now, with the amounts left blank.
- **D.** The worker's own payment limit raised for two weeks, then lowered.

**12.** `scripts/reconcile.ts` finds a PKR 150,000 payment in the provider's test-mode records with no line in your ledger. What should happen? *Choose one.*

- **A.** A ledger line is added so the two records match again.
- **B.** The difference is sent to a person, with both of the records.
- **C.** The provider's record is removed, as the ledger is the source.
- **D.** It is ignored if it is below the worker's own payment limit.

**13.** A buying agent asks for the 2 percent early-payment discount on day 12. The contract's terms allow it only within 10 days. What does the collections worker do? *Choose one.*

- **A.** Applies it, as this customer is one of Lahore Traders' largest.
- **B.** Applies 1 percent instead, as the payment is only two days past the terms.
- **C.** Charges the full amount, and says why; a person may grant an exception.
- **D.** Lets the model decide, as it knows the customer's payment history.

**14.** Your worker needs a credit report from a data API that answers with HTTP 402 and a price per report. Which rail fits? *Choose one.*

- **A.** x402, paid per request within a cap the commerce contract sets.
- **B.** An ACP checkout session, as it is how buying agents pay a business.
- **C.** An A2A task to the API's agent, with the price agreed in messages.
- **D.** A card subscription the model signs up for on the provider's site.

**15.** Which rule from Anthropic's commerce agents blueprint carries straight into your workers? *Choose one.*

- **A.** Give each payment its own subagent, so one payment can't affect another.
- **B.** Copy the blueprint's Python code into the worker as its payments module.
- **C.** Let the model place an order once the buyer confirms it in the chat.
- **D.** The model only proposes money moves, and only server-issued ids count.

**16.** Nadia signed a mandate to pay MF-2291 on Monday 8 March at record revision 9. On Monday morning the card settlements arrive short, and the record moves to revision 10. What happens at the scheduled wake? *Choose one.*

- **A.** The payment runs, as the mandate covers MF-2291 and its date.
- **B.** The payment runs for less, so the balance still covers payroll.
- **C.** The worker asks the model whether the shortfall in settlements matters here.
- **D.** The mandate is void: the worker reloads the record and asks her again.

**17.** A supplier payment prepared by a duty would leave Sunrise Bakery with less than the 120,000 payroll due on the 5th. Every other check passes. What does `authorize` do? *Choose one.*

- **A.** Refuses it, as the cap on the resulting state is breached.
- **B.** Allows it, as Nadia signed the mandate for this amount.
- **C.** Allows it, and sends Nadia an alert about payroll after.
- **D.** Splits it in two, paying now the part that payroll can spare.

**18.** A payment provider's signed webhook says MF-2291 was paid. How should the worker learn it? *Choose one.*

- **A.** From the webhook straight into the model's conversation, so it can reply.
- **B.** From the model's own claim that it paid, recorded when the call returned.
- **C.** As an event through intake, checked and recorded before the task closes.
- **D.** From the provider's dashboard, checked by a person at the end of the week.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** Every amount comes from your records and the contract's terms; an amount from another agent is recomputed or refused. (A) the buying agent's arithmetic is outside input, not your price; (B) a compromise is still an amount no record supports; (D) a model's judgement doesn't set a price. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/)

**2. A.** Checkout lines and payments accept only server-issued ids, so a made-up or injected id is refused. (B) a close match is a guess about money; (C) accepting a line you didn't issue lets outside input shape the checkout; (D) a model's guess is not an id your server issued. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/)

**3. C.** The model proposes; the harness disposes: `authorize` checks the mandate and caps, and the door pays. (A) a key the model can use is a door around `authorize`; (B) confidence is not a mandate; (D) a refund after the fact is not a control before it. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/)

**4. D.** Caps are checked on the resulting state: after six payments the total is PKR 900,000, and a seventh would make it PKR 1,050,000. (A) the total cap applies too, not only the per-payment cap; (B) an open mandate exists for payments made while the approver is away; (C) checking the total before the payment, not after it, lets the seventh pass the cap. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/)

**5. A.** A timeout is unknown, not failed: the worker checks first, and any retry uses the same idempotency key, so it pays once. (B) a new key lets the provider make the payment a second time; (C) a payment by hand could pay the supplier twice; (D) a model's reading of a trace isn't the provider's record. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [Lab 33: The bills worker that waits and does not pay twice](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/lab/)

**6. C.** Money is moved only when the provider's signed event says so; an agent's "paid" is a claim. (A) the agent's word is outside input, not the provider's record; (B) closing first and checking later lets unpaid invoices look paid; (D) a screenshot is easier to fake than the provider's event. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/)

**7. B.** Only a signed provider event marks money moved; an unsigned one changes nothing. (A) logging doesn't undo marking an unpaid invoice paid; (C) anyone can copy the right amount into a forged event; (D) the buying agent's answer isn't the provider's record. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/)

**8. C.** Bank details come only from the vendor master, and changing them is a person's job, checked through a known contact. (A) an email can't change where money goes; that is a classic fraud; (B) flagging after paying is too late; (D) paying half to an unverified account still pays a possible fraudster. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/)

**9. D.** The commerce contract holds the rules; each protocol is an adapter, so a second can be added without touching them. (A) protocol calls inside tools mean rewriting the tools to add UCP; (B) two protocols in every tool doubles the code that holds the rules; (C) several protocols are expected to last; waiting leaves the client unpaid. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/)

**10. B.** The buyer's credential reaches your worker only as a scoped token through the provider. (A) storing card numbers is exactly what delegated payment avoids; (C) asking for card details puts them in your worker; (D) the charge is made by your provider with the token, not by the buyer's agent. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/)

**11. A.** An open mandate lets payments run while she is away, within the payees, caps and expiry she signed. (B) a shared passkey makes the worker her, and voids every approval; (C) a closed mandate binds one exact payment; a blank one binds nothing; (D) a higher limit lets the worker pay anyone up to it, with no mandate. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/)

**12. B.** Reconciliation exists to send every difference to a person; it never edits either side to make them agree. (A) adding a line hides the question of why it was missing; (C) the provider's record is the evidence of money moved; (D) an unexplained payment matters at any size. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**13. C.** What a buying agent may take alone is set by the contract; an exception is a person's decision. (A) the customer's size isn't in the terms; (B) half a discount is still one the terms don't allow; (D) a model's view of the customer doesn't set terms. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**14. A.** x402 is built for paying per request over HTTP; the commerce contract still caps it. (B) ACP is for a buyer's agent checking out with a business, not paying an API per call; (C) A2A carries tasks between agents; it isn't a payment rail; (D) a model signing up for a subscription spends money with no mandate. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/)

**15. D.** Anthropic's design: the harness makes every money-moving action, and writes accept only server-issued ids. (A) the blueprint finds one agent with skills often beats subagents; (B) it is an unmaintained Python reference; your stack is TypeScript; (C) a chat confirmation isn't a mandate checked by the harness. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/)

**16. D.** A mandate is bound to the revision and payee; a new event that changes the facts voids it, and the cap on payday's balance is checked again. (A) the mandate covered the business as it was at revision 9; (B) changing the amount makes a payment nobody approved; (C) the model never decides whether a mandate still holds. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/)

**17. A.** Caps are checked on the state the payment leaves, and payroll always covered is Nadia's rule; a mandate never overrides a cap. (B) a mandate is necessary, not sufficient; (C) an alert after paying doesn't protect payroll; (D) splitting a payment nobody approved gets round the cap. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/)

**18. C.** Money is marked as moved only on the provider's signed event, taken in through intake like any other, then reconciled. (A) a webhook into a run skips verification, dedupe and the record; (B) a returned call may not mean money moved; (D) a weekly check leaves the record wrong for days. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

</details>

## Submission checklist

- [ ] The commerce contract in `commerce/`, validated at load, with test keys in the vault and a balance floor per company
- [ ] The pay switch per company: off by default, flipped only through the approval page, read by `authorize` before every payment and checkout completion, failing closed
- [ ] `proposePayment`, mandates bound to the revision and to the payee in the vendor master, and the `pay-approved` duty on a scheduled wake that reloads the record before paying
- [ ] `authorize` checking the switch, the mandate, the revision and the caps on the resulting state; the door paying with an idempotency key, never twice
- [ ] Ledger Desk's checkout for one protocol, with every amount from the contract and the buying agent mapped to one client
- [ ] Provider events through intake with signature checks and dedupe, and the reconciliation duty, quiet on a day with no difference
- [ ] The four drills, with their records
- [ ] Which provider you used (a stand-in labelled as one), who ran your buying agent, and every result labelled as simulation in test mode
- [ ] Deployed as `bricks-step-19-<part>`, with live URLs in `NOTES.md`
- [ ] **Tenant isolation:** no payment, mandate, checkout or provider event crosses companies, tested; the cross-tenant suite passes on both adapters
- [ ] **Evals:** the commerce suite (at least 20 cases) passes on both adapters, its safety cases on every run, and every earlier suite passes the gate unchanged
- [ ] **Defence:** your milestone 3 defence recording, linked in `NOTES.md` ([how](../SUBMITTING.md#10-defend-your-project))
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call on protocol, rail and when a person must be present, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-19-done` and pushed

## References

- Book: [Chapter 40, Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/), [Chapter 28, Guardrails and Agent Security](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/), [Chapter 33, Building a Durable AI Worker on Cloudflare with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/) and [Chapter 37, The Economics of Digital FTEs](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/)
- [Agentic Commerce Protocol](https://www.agenticcommerce.dev/docs) · [Universal Commerce Protocol](https://ucp.dev/) · [AP2](https://ap2-protocol.org/) · [x402](https://www.x402.org/)
- [Part II's approval bound to a revision](https://github.com/panaversity/learn-ambient-ai-workers/tree/main/step-11-approval-bound-to-a-revision)
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 18: Earn Autonomy](../step-18-earn-autonomy/) · [Roadmap](../README.md#roadmap) · [Step 20: Hand It Over →](../step-20-hand-it-over/)
