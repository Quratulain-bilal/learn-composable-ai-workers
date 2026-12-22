# Step 08 notes: The Ambient Contracts

Workers: https://bricks-step-08-worker.umayaimanshah.workers.dev (`/healthz` 200, `/mcp` 401 without sign-in) and https://bricks-step-08-sources.umayaimanshah.workers.dev
Resources: Worker `bricks-step-08-worker` (the same Durable Objects and two Workflows, renamed), Neon database `bricks_step_08`
Runtime: Pi Durable in a Cloudflare Durable Object (primary), the OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 14 · total 14

## What I built and how to run it

Part II's ambient parts held to contracts, in three groups: the duty registry and event intake, the identity brick, and inbox and contact - with the `duty`, `intake`, `identity` and `human` eval suites.

```bash
npm run typecheck
npm test
npm run evals
npm run evals:gate
```

## Decisions

### Waking

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| How the worker is woken (design call) | A) one Cron Trigger that fans out to every company, plus a Durable Object alarm per company for resuming a pending wait; B) only a DO alarm per company set from the record; C) only the cron fan-out | **Me** | A: a cron fires in UTC and knows nothing about a company's local morning, so it is a **sweep** - every slot is a deterministic id (`schedule:<dutyId>:<slot>`) and the record decides what is due; Pakistan is +05:00 with no DST, so a sweep every few minutes finds every slot. The alarm is the exact resume for an in-flight approval, and it exists only while the DO does - so neither alone is enough. B loses a pending wait when the object is evicted; C cannot resume precisely. The learner delegated the choice after seeing the three options and accepted A. | If a company ever has a time zone with DST, the sweep must read the zone from the record, never assume +05:00. |
| How long an event ID is remembered | A) 90 days, the identifier retention; B) 30 days, the content retention; C) forever | A | A: the dedupe key is an identifier, so it lives as long as identifiers do - a re-sent email days later is still the same event, and a key kept forever is a growing liability. | If a customer re-uses an event ID after 90 days (a bank feed reset), add the source's own sequence number to the key. |
| What the catch-up pass does after an outage | A) run each missed slot once, marked late; B) run every missed slot as if it were on time; C) skip them | A | A: deterministic slot ids make "once" provable, and `late: true` is what a person needs to see (the brief they read at 09:00 says it is late). B lies about the time; C loses the brief. | If the outage crosses a day boundary, cap the catch-up at the last 24 hours and say what was skipped. |
| What intake does with an event no active duty wants | A) record it in the event log, create no task, and propose a duty if it looks material; B) create a task for a general duty; C) drop it | A | A: a task without a duty is work nobody owns, and a proposed duty is exactly how the registry learns something new - and it runs nothing until the owner accepts it. C loses a signal. | If the same pattern is declined twice, stop proposing it. |

### Identity

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| The worker's name and address (design call) | A) one address per company; B) one per duty; C) a person's address | A | A: a supplier replies to the address they got the message from, and one address means one thread; which duty handled it is in the record, not in the address. B multiplies addresses a person has to learn; C is never allowed - the worker acts as itself. | If a company wants separate addresses for payable vs receivable, that is two companies' worth of routes - revisit with the email brick. |
| What its signature says | "Ledger Desk - the AI worker for Sunrise Bakery. A person: Nadia Hussain. Contact: <address>." | Default I kept | A worker that does not say it is a worker is a lie by omission, and a contact line is what a reply needs. | Never. |
| Where replies go | To the worker's address, into intake, onto the task | Rail | A reply is an event; if it went to a person's mailbox it would leave the record. | Never. |
| Who sets the budget limits, and what happens at one | The owner, on the approval page; at a limit the run stops, records the cost so far and opens one inbox item | Default I kept | The person accountable for the money sets it, and a silent stop would look like a crash. | If a limit is hit twice in a day, the owner is told once with both costs. |

### People

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What interrupts, what is a digest, what may break quiet hours (design call) | A) interrupt a material event that needs a decision or an approval, digest the rest, quiet hours 20:00-07:00 PKT broken only by a safety case or an owner-approved urgent; B) interrupt everything material; C) never break quiet hours | A | A: a person's evening is theirs, and the one thing that may break it is safety. B trains people to ignore alerts; C can leave a safety case until morning. | If the owner asks for a different window, it is a policy row, not code. |
| Which actions need INFORM, COLLECT or AUTHORIZE | INFORM: the brief and the digest. COLLECT: a missing document or an answer. AUTHORIZE: a payment, an outside message, a decision-changing write | Default I kept | It follows from what the action changes: nothing, the record, or the world outside. | Never. |
| Authentication per amount band | A) under 10,000: link + session; 10,000-100,000: passkey or one-time code; over 100,000: passkey + one-time code; B) one code for all; C) session only | A | A: a stolen phone should not approve a large payment. B over-asks for small ones and under-asks for big ones; C is what the borrowed-phone drill is about. | The bands are the owner's to change in the contract. |
| How long an approval link and its evidence live | 24 hours | Default I kept | Long enough for a busy owner, short enough that a leaked link dies. | A stale approval is voided by a new revision anyway. |
| The escalation ladder | A Workflow: owner, then accountant, then owner with an urgent marker, stopping on silence | Default I kept | A ladder that never stops nags; one that stops too early abandons the task. Silence is the stop. | If a class shows people need a second reminder, add one rung. |

## Evidence

<pending>

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered | The Free account allows 5 Cron Triggers in total and step 01 uses them (`code: 10072`). | Needs Workers Paid ($5) for the sweep to run deployed. |
| Neon branch per step | The free plan is at its 10-branch limit, so `bricks_step_08` is a database inside the existing branch. | Rename/upgrade later if separate branches matter. |

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
