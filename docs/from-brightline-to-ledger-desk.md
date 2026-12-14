# From Brightline to Ledger Desk: carrying the labs into the bootcamp

The book's labs and the Academy's Parts II and III teach the same ideas in two different businesses. **That is on purpose.** If you can only build a worker for the business you practised on, you have learned a recipe, not a skill. This page shows what carries over unchanged, what you must rebuild, and which assumptions you must check again.

## The two businesses

| | Book and labs (Chapters 38 to 40) | Parts II and III (Ambient and Composable AI Workers) |
| --- | --- | --- |
| Who builds the worker | **Brightline**, an AI-native services firm | **Ledger Desk**, your own venture from the Academy |
| The worker | An accounts payable (AP) worker | A bookkeeping and month-end close worker |
| The reference customer | **Lahore Foods** | **Sunrise Bakery** in Lahore |
| Who decides | **Farah Malik**, the finance lead (Ayesha, a clerk, may not approve) | **Nadia Hussain**, the owner, and **Imran Qadir**, the reviewing accountant |
| The second company | Acme | Crescent Sweets in Karachi |
| The reference day | Tuesday 24 November 2026 | Wednesday 3 March 2027 |
| How you build | A request to Claude Code for each task, with **What good looks like**, a kit test and an answer key per task | A brief you write yourself, a design call you make first, and evidence you commit; graded by the rubric and defended without AI |
| What runs | Stand-ins in the lab folder: a local record, recorded model replies, a stand-in portal, sandbox and providers | The real services: Cloudflare Workers, Queues, Workflows, Browser Run and Sandbox, Neon, AI Gateway and two real model providers |

The numbers on the day are deliberately the same: Metro Flour's invoice MF-2291 for 84,000, a balance of 210,000, payroll of 120,000, an oven repair of 60,000 and card settlements of 95,000. So the arithmetic you checked in Lab 38 is the arithmetic you check here.

## What carries over unchanged

These are the ideas. They hold in any business, and your code should keep them word for word:

- **The application keeps the commitments. A model only proposes, and code checks.** Every figure, date and payee comes from the record or from code, never from the model.
- **A standing duty is data** the owner reads back, changes, pauses or cancels.
- **Each event counts once.** An event key (company, duty, source event ID) is recorded before any model call, as *processing*, then *done*.
- **Two notifications on one task** on the reference day: the alert at 08:00 and one update at 08:30. Quiet days send nothing.
- **An approval is bound to the revision the person saw**, and policy is checked again at the moment of action. A message is never an approval.
- **The worker has its own identity, browser and computer**, each fenced by code you own.
- **Every model call goes through one port**, and a prohibited provider gets zero bytes.
- **Two benchmark records**, with every row labeled measured, documented or unavailable.

## What you must rebuild

These are implementations. The lab gave you one; here you design your own.

| In the lab | In the bootcamp |
| --- | --- |
| `fixtures/ambient/reference-day.jsonl`, written for you | Sunrise Bakery's fixtures and answer key, written by you in step 1 and frozen before the first run |
| A local record standing in for Neon | Neon, with row-level security and one branch per step |
| Recorded model replies | Real providers through AI Gateway, with real cost and real variation between runs |
| A stand-in portal and sandbox | Cloudflare Browser Run and Sandbox, with sessions that expire and bills that run while a machine is up |
| One kit test per lab | Your own tests and eval suites, with thresholds you set and defend |
| Farah's cash rule as given | Nadia's rule, *payroll is always covered*, which you turn into code yourself |

## Assumptions to check again

These held in Brightline's story. Don't assume they hold for Ledger Desk. Check each one and write down what you found in `NOTES.md`:

1. **Who may approve.** At Lahore Foods a finance lead approves and a clerk may not. At Sunrise Bakery the owner approves payments and messages, and the accountant approves entries and the close. Two kinds of approval, two roles.
2. **What "urgent" means.** Nadia has defined it herself: a payment that could bounce, a supplier that could stop deliveries, or a books deadline that could be missed. Your interruption rule must use her words, not Farah's.
3. **Quiet hours.** Nadia's are 22:00 to 07:00, not Lahore Foods' 20:00 to 07:00.
4. **Currencies and time zones.** Gulf Pack invoices in UAE dirhams from Dubai (UTC+4). The lab had one currency.
5. **Privacy.** Nadia's calendar holds a private entry that must never appear in anything sent outside the bakery. The lab had no such rule.
6. **The model and the cost are real.** A recorded reply never varies and never costs money. A real one does both, so run each case more than once and count failed attempts in the cost.
7. **The comparison is real.** In the lab, Duet and Dots rows can be documented. Here, try to run them; where you can't, record unavailable with the reason and the date.

## When to do each lab

This page is the same in both bootcamps. Here, Lab 40 matters most: do it before step 12, where the runtime port begins.

| Lab | Do it before | Why |
| --- | --- | --- |
| [Lab 38: Run the reference day](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/lab/) | Step 9 (ideally before step 1) | The whole reference day with a restart, on stand-ins, with an answer key |
| [Lab 39: Switch the provider, then choose one](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/lab/) | Step 15 | The switch at a checkpoint, zero bytes to a prohibited provider, and a small league |
| [Lab 40: Build the worker from bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/lab/) | Composable AI Workers, step 12 | The runtime port and a second runtime that does the work |

A lab is a drill with an answer key. A bootcamp step is the match: no key, your own design, and a defence. Do the drill first, then play the match.
