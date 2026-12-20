# Build Composable AI Workers: Run Anywhere, Connect to Anyone

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.png">
  <img src="assets/hero-light.png" alt="Build Composable AI Workers: Run Anywhere, Connect to Anyone, the AI-Native Founders Academy Part III, for graduates of the Academy Part II: give every ambient brick a contract you own, build the bricks once, swap only the runtime, use it in Claude, ChatGPT and any MCP client, connect to workers, partners, people and money, and prove it with the same reference day. At the top, three clients: Claude, ChatGPT and any MCP client, above a line marked universal AI app: MCP, MCP Apps, Agent Skills, Skills over MCP. Below it a wall of bricks: connection bricks Partner, Commerce and Autonomy; ambient bricks Duties, Identity and Browser; then Role Contract, Tools, Skills, KSoR, SSoR and the DSoR door. Under a dashed line marked runtime port sit four runtimes: Claude Managed Agents, Claude Agent SDK, Pi Durable on Cloudflare and OpenAI Agents SDK. Swap one, keep the rest." width="100%">
</picture>

*Part III of [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup), for graduates of its [Part II](https://github.com/panaversity/learn-ambient-ai-workers). Short name: **Composable AI Workers**. It prepares you for **PCSF-P**, Panaversity Certified Startup Founders Professional.*

> [!IMPORTANT]
> **The world's two biggest AI labs have changed what software is.** OpenAI launched [Dots](https://openai.com/index/introducing-dots/). Anthropic launched [Claude Duet](https://claude.com/product/claude-duet). Neither waits for you to type a prompt. They watch your work, notice what needs doing, prepare it in the background on their own computer, and ask you only before what matters. **Part II built one of your own. Here you build a factory of them**, from bricks that run anywhere and connect to anyone.

**Our mission.** We are developing Proactive, Always-on, and Ambient Vertical AI Workers using an open technology stack. Our ambitious goal is to build industry-specific AI products that meet or beat Anthropic’s Claude Duet and OpenAI Dots in their respective verticals, offering businesses greater flexibility, lower costs, and full control over their AI infrastructure.

In [Part II](https://github.com/panaversity/learn-ambient-ai-workers) you made Ledger Desk's worker **ambient**. It holds standing duties for Sunrise Bakery, wakes on a schedule or an event, decides when an owner needs to hear from it, keeps every commitment in the business record, asks before it pays or sends anything, and keeps all of that when its model changes. You changed the model. You never changed what runs the loop: the worker still lives on Pi Durable on Cloudflare, and every rule it obeys is tangled up with that one runtime.

This bootcamp takes the ambient worker apart into **bricks** with written **contracts** between them. Its duties, its event intake, its business record, its inbox and its model port become bricks beside the ones every worker has (its job, its tools, its records, its memory, its evals). Then you **swap the runtime** without rewriting anything else and prove it with the **same reference day** on both. You run a factory: a **second worker in another industry**, assembled from the same bricks by someone else. Then you add the bricks that **connect** an ambient worker to the world: an identity of its own, other workers, another company's agents, a browser and a computer of its own, the people it works for, money, and the client who buys it.

> **Build the bricks once. Swap the runtime. Connect to anyone. Prove it with the same reference day.**

**The goal: vertical AI Workers like Claude Duet and OpenAI Dots.** The main objective of the Academy's Parts II and III is to build **vertical AI Workers**: apps like Anthropic's [Claude Duet](https://claude.com/product/claude-duet) and OpenAI's [Dots](https://openai.com/index/introducing-dots/), each built for one industry's work. We call them **AI Workers** (their makers call them proactive or always-on agents). Our full name takes from both: **Proactive, Always-on, and Ambient Vertical AI Workers**, also called **Digital Chiefs of Staff** (Anthropic says Duet works "like a chief of staff would"). Duet and Dots are horizontal, one general app for any professional; a vertical worker knows its industry's records, deadlines, rules and approvers, is checked against that industry's answer key and is sold to that industry's companies. An AI Worker has a place of its own to work (its own computer, browser and files), acts first, takes a responsibility rather than a prompt, has an identity on the team, asks before high-stakes actions such as a payment, and still needs a manager. The same app can serve one person as an assistant or a company as a worker; this Academy builds the worker side. Part II built one vertical worker, for bookkeeping, on one runtime. This bootcamp builds vertical AI Workers from bricks: most bricks are the same in every industry, so the next vertical worker (step 15's factory) is a new role, duties, skills and records on bricks you already proved, on the runtime each client wants. Part II's [Why we call them AI Workers](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/the-always-on-shift.md#why-we-call-them-ai-workers) gives the vendors' own words.

**Our vision:** *give every ambient AI worker its own computer, browser, identity, memory, tools and responsibilities bricks, while retaining the freedom to choose its intelligence.* Each of those is a brick here: Part II gave your worker each of them on one runtime; here each becomes a brick with a contract: responsibilities are the duty registry and identity the identity brick (step 8), the browser and the computer the equipment contracts (step 9), memory step 10, tools step 6, and the freedom to choose its intelligence is the model port and the runtime port (steps 12 to 14). We don't build every brick the market's ambient products have; [Bricks we haven't built](docs/bricks-not-built.md) lists the rest, so you know what is left and can build it yourself.

> 🧱 **What we mean by bricks.** Think of Lego. Each brick does one job: the worker's job description, its standing duties, its tools, its records, its inbox, its memory, its evals, its link to another company's agent, its way to take a payment. Every brick has the same kind of studs, a written contract that says exactly what goes in and what comes out, checked by tests, so it snaps into any worker and onto any runtime. You build a brick once and reuse it: a second worker is mostly the same bricks in a new arrangement, and moving to another runtime means swapping one brick, not rebuilding the wall. Most bricks aren't AI themselves. They're the ordinary, tested parts that make an AI worker safe, portable and sellable, and the model sits behind just two of them, the model port and the runtime. The hard part isn't snapping bricks together; it's proving that each one keeps its promise, which is why every brick comes with its own eval suite. [The bricks](#the-bricks) below lists them all.

**The bar: meet or beat Claude Duet and OpenAI Dots.** Part II built one serverless ambient worker that does what those two products do for a business's work: it watches, finds work nobody assigned, keeps working, reports briefly, follows standing rules and asks before what matters. This bootcamp makes that worker the better choice for companies, by making every part of it a brick. Duet and Dots are good AI Workers for one person, but for most companies, and above all for startups, they are the wrong shape: priced per person, not per job; one vendor's models on one vendor's runtime; the work and the rules in the vendor's account; and nothing a startup can sell as its own product. Your bricks answer each point. They cost almost nothing on a quiet day, serve many companies behind walls, let a company choose or ban the model and the runtime, keep every record in the company's own database, and assemble into a new worker for a new industry in days. Every step opens with a 🏁 **Meet or beat** line that says which part of that answer it builds. The book makes the full argument in [Why Duet and Dots don't fit most companies](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/from-asked-to-ambient/#why-duet-and-dots-dont-fit-most-companies).

**Why the contracts matter more for an ambient worker.** A worker that waits for a prompt has a person in front of every action: someone asked, someone read the answer. An ambient worker acts at 2 a.m. on an event nobody saw. So the contracts have to hold when nobody is watching. Two examples run through this bootcamp:

- **Another company's agent.** Metro Flour's agent sends Sunrise Bakery a revised invoice over A2A in the middle of the night. It arrives as an event, wakes the worker through the same intake brick as an email, is checked against the duty that may act on it, and can still grant nothing: no payment, no change to the payment run, no new authority. An A2A task can last for days, so when the other agent needs an answer the task waits in the owner's inbox while the worker sleeps (steps 8 and 17).
- **Money.** A supplier payment prepared by a duty runs only under a mandate the owner signed, bound to the exact revision she saw, with a cap checked on the balance it leaves on payday, and only while her company's pay switch is on. A new bank event, like the oven repair, voids the mandate before the worker can use it (step 19).

It is the hands-on companion to [The AI Agent Factory, Second Edition](https://agentfactory.panaversity.org/). **You learn by building.** The book already says the worker is not the runtime ([2.3](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/)) and that you choose the foundation and build the professional layer ([32.1](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)). Its Chapter 38 made a worker ambient, its Chapter 39 kept it while its model changed, and its [Chapter 40, Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/), explains this bootcamp's idea whole. Here you make it true in your own code, and test it.

## Why this bootcamp

- **Your customers won't all want the same runtime.** One wants Claude and Anthropic's hosting; another wants its data and model calls on its own cloud account; a third wants the cheapest stack that passes. An FDE or founder who can move an ambient worker between runtimes, with the same reference day as evidence, can say yes to all three.
- **Vendor lock-in is a business risk, and it is worse for an ambient worker.** If its duties, pending decisions and approvals live inside one vendor's product, the company rents its own commitments. If they live in bricks you own, the runtime becomes a choice you can revisit.
- **Your second worker should take days, not months.** Once the bricks exist, a new worker in another industry is a new role, new duties, new skills and new records on the same bricks, and someone else can assemble it.
- **An ambient worker meets more of the world.** It talks to other companies' agents, opens supplier portals that have no API, reaches people on WhatsApp, and moves money. Each of those is a brick with a contract, and each contract is tested when nobody is watching.
- **Focused.** Twenty-one building steps (about 235 to 335 hours) on the worker you already have, then a step that prepares you for the PCSF-P exam. No new platform: contracts, a second runtime, the proof, the factory, and the connection bricks.
- **Briefs, not prompts.** This is an advanced bootcamp, so after step 1 no step gives you prompts. Each step gives you a **brief**: the goal, the architecture, the rails, the evals that must pass and the evidence to commit. You write your own prompts, and keep them in `PROMPTS.md`. [Write your own brief](docs/writing-your-own-brief.md) shows how.
- **Evals first, and in every step.** Step 2 turns Part II's reference day and quiet days into the golden set and a regression gate before any brick moves, every brick step adds its own eval suite, and step 11 tests the evaluator itself before you swap a runtime.

## The big idea: outcome as a service

Customers don't want to be in the software business. They want the work done. In a [short keynote](https://www.facebook.com/share/v/1FLUJtzSXp/) in December 2026, the innovation strategist Shawn Kanungo argued that they want to pay for "outcomes," and that software is going headless, used by AI agents in the background. That is one speaker's view, not proof, but *The AI Agent Factory* makes [outcome as a service](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/#outcome-as-a-service-the-theme-of-this-book) its main theme. An ambient worker is that idea at its plainest: nobody opens it, and the buyer judges it only by the work that arrives. Bricks are how you deliver it across customers: the customer buys the outcome, not the runtime. So you keep the worker's duties, rules, records and evals in bricks you own, swap the runtime underneath, and prove with the same reference day that the outcome didn't change. Reused, tested bricks are also where the margin comes from: every new client and every new worker starts from parts whose quality you have already proved, so each accepted outcome costs less to deliver.

> **AI Workers are the means. Trusted outcomes are the value. Human accountability is the foundation.**

Three more lines guide how you work in this bootcamp:

- **Humans define intent. AI Workers execute. Humans verify outcomes.** How people and AI Workers share the work.
- **Build. Govern. Verify. Improve.** How you look after an AI Worker over its whole life. The [Panaversity AI Method](docs/panaversity-ai-method.md#what-each-step-leaves-behind) shows the steps where you do each part.
- **The platforms are rented. The knowledge and the controls are yours.** Why you keep the knowledge, the rules and the tests yourself, whatever model or platform runs the work.

## The bricks

**What a brick is.** A brick is a **reusable component**: code in your repo (for example `src/records/`, `src/duties/`, `src/commerce/`) that every worker you build, on every runtime, uses as it is. What makes it a brick rather than just some code is its **studs**, the **contract** it is held to: a versioned Zod 4 schema in `src/contracts/`, a contract test, and an eval suite that must pass on every runtime adapter. Two more words keep the idea honest:

- **Patterns** are how you assemble bricks, not bricks themselves: one door to act through, `authorize` before every action, dedupe before any model call, reload the record before acting, doer and verifier, shadow mode before action, fail closed. You'll meet each one in the step that needs it.
- **Rails** are the rules no brick may break, the baseplate everything sits on: the tenant comes from identity, never from input; everything that governs lives outside the runtime; a message is never an approval, and money needs a mandate. [The rules that hold on every runtime](docs/worker-bricks.md#the-rules-that-hold-on-every-runtime) lists them all.

So a brick is neither a pattern nor only an architecture diagram: it's a part you build once, own, test and reuse.

**Four layers, three milestones.**

1. **Core bricks** (steps 1 to 7): what every worker is made of, from its job and its tools to its records, evals and traces.
2. **Ambient bricks** (steps 8 and 9): what Part II added, now held to contracts: standing duties, event intake, the business record's tasks and revisions, the worker's own principal, address, keys and budget, the inbox with its contact channels (step 8), and its own browser and computer (step 9).
3. **The runtime port** (steps 10 to 14): memory and a tested evaluator first, then the two ports (the runtime, which is the one part you swap, and the model), proved with the same reference day on a Claude runtime and an open one, and a runtime that can sleep and be woken.
4. **Connection bricks** (steps 15 to 21): the factory in another industry, then how an ambient worker meets the world: other workers, another company's agents, earned autonomy, money, a client who buys it, and a field pilot.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/diagram-worker-bricks-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/diagram-worker-bricks-light.png">
  <img src="assets/diagram-worker-bricks-light.png" alt="One ambient worker from bricks, in four layers. On top, the connection bricks for how the worker meets the world: the factory for another industry, handoff to other workers, partner for other companies' agents over A2A, the autonomy ledger, commerce for money, stop switch and handover for the client, and the outcome contract for the field. Below them, the ambient bricks Part II added: duty registry, event intake, business record, identity, inbox and contact, and the worker's own browser and computer. Below those, the core bricks: Role Contract and manifest, tenant envelope, output contract, tools, skills, KSoR, SSoR, the DSoR door and authorize() before every action, memory, evals and traces, and observability. Below a dashed line, the runtime port (swap only the adapter): the model port, which stays fixed, and the adapters Pi Durable, Claude Agent SDK, Claude Managed Agents and OpenAI Agents SDK, each woken by alarms, schedules and queues kept outside it. The studs are the contract: a versioned Zod schema, a contract test and an eval suite that passes on every adapter." width="100%">
</picture>

| Layer | Brick | What it is | Runtime-specific? | Step |
| --- | --- | --- | --- | --- |
| Core | Role Contract and manifest | The worker's job as data, and the file that assembles a worker | No | 4 |
| Core | Tenant envelope | Who the work is for, carried on every request, duty run and event, never written by the model | No | 4 |
| Core | Output contract | One result shape per role, including "stay quiet", checked before any code uses it; anything else goes to a person | No | 5 |
| Core | Tools and skills | One registry, exposed over MCP and in process; `SKILL.md` know-how, natively or through Skills over MCP | No | 6 |
| Core | KSoR, SSoR, DSoR door | What the worker knows, where each case stands, and the only way it acts | No | 7 |
| Core | Evals and traces | One case format, one trace shape, a regression gate, a calibrated judge and a suite per brick | No | 2, 11, and every step |
| Core | Observability | Spans for every duty run and every wake, in a store the company controls, redacted, read per company, with SLOs and cost per company | No | 3 |
| **Ambient** | **Duty registry** | Standing duties as versioned data the owner can read back, pause or change; a duty may never widen a role | No | 8 |
| **Ambient** | **Event intake** | Every schedule, source event, reply and partner message turned into one task per event, deduplicated on company, duty and event ID before any model call | No | 8 |
| **Ambient** | **Business record** | Tasks, revisions, drafts, approvals and receipts that outlive any runtime; a restart reloads them before acting | No | 7, 8 |
| **Ambient** | **Identity** | The worker's own principal per company, its own email address, its keys in a vault resolved only behind the door, an activity record of every action, and a budget in money it can't spend past | No | 8 |
| **Ambient** | **Inbox and contact** | When to speak and to whom (interruption policy, quiet hours, one inbox per person), and how and where (WhatsApp, email, the MCP App); an approval is signed evidence bound to one revision | No | 8 |
| **Ambient** | **Browser contract** | Which sites the worker's own browser may open for which duty, signed in as whom, what it may read and what any submit needs | No | 9 |
| **Ambient** | **Computer contract** | The worker's own sandbox per company: started by a duty, stopped when idle, its files kept between wakes, no network or keys unless a duty allows, and every output untrusted until checked | No | 9 |
| Core | Memory | Records you own, released as a versioned set | No | 10 |
| **Runtime port** | **Runtime adapter** | Pi Durable, the Claude Agent SDK, Claude Managed Agents or the OpenAI Agents SDK, with a declared way to sleep and be woken | **Yes: the only one** | 12, 13 |
| **Runtime port** | **Model port** | The only code that talks to a model: policy, then capability, then cost, and zero bytes to a forbidden provider | No | 12 |
| Connection | Handoff contract | One typed piece of work passed between two workers in a company, on Queues and Workflows, with the task's revision and the tenant envelope travelling with it | No | 16 |
| Connection | Partner contract | Which outside agents a company allows over A2A, what each may call and be sent, its messages arriving as events, and nothing from them granting authority | No | 17 |
| Connection | Autonomy ledger | The rung each duty has earned for each kind of action, per company, with its evidence and who granted it; up by a person, down by rule | No | 18 |
| Connection | Commerce contract | What may be sold or settled, where every amount comes from, a pay switch that stops all money for a company, and the mandate and caps every payment needs | No | 19 |
| Connection | Stop switch and handover pack | A stop every runtime obeys, duties and pending wakes included, and the evidence, runbook and price a client needs to buy the worker | No | 20 |
| Connection | Outcome contract | Baseline, target, guardrails and the expand, revise or stop rule, agreed before the pilot | No | 21 |

**[Worker Bricks: One Ambient AI Worker, Any Runtime](docs/worker-bricks.md)** explains each brick, the contracts, the rules that hold on every runtime, and what honestly stays runtime-specific. You carry two things over from Part II and finish them here: the [meet-or-beat scorecard](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/meet-or-beat-scorecard.md) (redone on the bricks in step 14 and for the second worker in step 15) and the [final report, *Does it pay?*](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/does-it-pay.md) (redone in step 20 for the bricks, the second worker and two runtimes). [From Brightline to Ledger Desk](docs/from-brightline-to-ledger-desk.md) maps the book's labs onto both bootcamps.

## Who it is for

You finished **[Part II, Build Serverless Ambient AI Workers](https://github.com/panaversity/learn-ambient-ai-workers)**, by either of its routes: after the Academy, or after the CCDV-F Bootcamp Part II and the book's Labs 33 and 34. You bring Ledger Desk's ambient worker at `step-19-done`: Pi Durable on Cloudflare, standing duties for Sunrise Bakery and Crescent Sweets, the business record in Neon, the inbox in your MCP App and on WhatsApp, the model port, its own address, keys and budget, its own browser and computer, and the reference day with its answer key. Part II also gave it its own identity, browser and computer (its steps 10, 13 and 14), which steps 8 and 9 hold to contracts. In step 13 you add a runtime from the other world: a Claude one (the Claude Agent SDK or Claude Managed Agents), or the OpenAI Agents SDK. [Step 00](step-00-readiness-check/) checks that you are ready.

**Your own company comes after Part IV.** You take this part and Part IV, [Physical AI Workers](https://github.com/panaversity/learn-physical-ai), on Ledger Desk, then make your [Domain Switch Fork](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/domain-switch-fork.md) ([why](#the-academy-path-four-parts-one-company)). Step 15 already shows the bricks working in another industry.

### The exam: PCSF-P

This bootcamp prepares you for **PCSF-P, Panaversity Certified Startup Founders Professional**, the professional level above the Academy's PCSF-F: 70 questions in 120 minutes, seven domains, pass mark 72 percent. The **[PCSF-P exam guide](docs/pcsf-p-exam-guide.md)** has the blueprint. Every step from 1 to 21 ends with practice questions in the exam's style, each answer naming the objective it practises, and [step 22](step-22-prepare-for-pcsf-p/) prepares you for the exam with two timed 70-question mocks and a readiness gate. Sit each mock timed, on paper or in the [practice-questions skill](docs/practice-questions.md)'s timed mode. PCSF-F, which Part II's full mocks prepare you for, is recommended before PCSF-P but not required.

## Desired outcomes

The book and every Panaversity program share four [desired outcomes](docs/desired-outcomes.md): **a self-directed learner**, **a confident AI-native professional**, **a builder who contributes** and **a responsible steward of AI**. Here, that means you can take an ambient AI Worker apart into parts you own, move it between runtimes with evidence, hand its bricks to someone else for another industry, and keep every rule in force wherever it runs and whoever is watching.

## Take charge of your own learning

The skill that lasts is teaching yourself the next tool, and runtimes change faster than anything else in this stack. In every step you set your own goal, make Claude explain its work instead of just doing it, and end with three reflection lines in `NOTES.md`: what you learned, what was hard and how you got past it, and what you will learn next on your own. **[Take charge of your own learning](docs/take-charge-of-your-own-learning.md)** shows how. If you can't explain what you submit, you haven't learned it yet.

### Be the architect, not Claude's orchestrator

Claude writes most of the code, but it doesn't make your decisions. Some rules are **rails** (only the adapter imports a runtime; everything that governs lives outside it). The stack and names are **defaults** you may change with a reason. And every step has a **design call** that is yours: you write your options and your choice first and commit them, then Claude challenges it, and you decide. **[Be the architect](docs/design-calls.md)** explains how.

## How you learn: Read, Build, Defend

This bootcamp is taught with the **[Panaversity AI Learning Framework (PALF): Read, Build, Defend](docs/ai-learning-framework.md)**, the way the book and every Panaversity program work together. **Read** the book at home, for understanding. **Build** each step in your own fork, in a class or on your own, for skill. **Defend** your work, through eval suites, project defences, AI-free challenges and grading against a public rubric, for proof that someone else can check. Classes follow the steps, not the book's chapters: you read before class, and class time goes to building, with the instructor beside you. Competence first; the certificate follows.

## Your company: Ledger Desk

You keep the venture from the Academy and Part II. **Ledger Desk** keeps the books for small shops and closes them every month, and its worker now watches bills, deadlines and the bank balance on its own. Ledger Desk is growing, and growth brings asks its one-runtime worker can't meet: a bakery chain that wants its data and model calls kept on its own cloud account, a customer who wants the cheapest stack that passes, a supplier whose agent wants to talk to Ledger Desk's worker directly, a portal with no API, and a second line of business in another industry. Each step opens with **🧾 Ledger Desk's ask**.

The customers are the ones from Part II: **Sunrise Bakery** in Lahore (owner Nadia Hussain, reviewing accountant Imran Qadir, supplier Metro Flour) and **Crescent Sweets** in Karachi (owner Bilal Ahmed), whose look-alike data is what proves the tenant walls. Part II's reference day, Wednesday 3 March 2027, its quiet days and its answer key become this bootcamp's golden set: the day every brick and every runtime must pass, unchanged. Everyone in them is fictional, and no real money moves.

## Tech stack

No new platform. You keep the stack from the Academy and Part II (TypeScript, Zod 4, Cloudflare Workers and the `cf` CLI, Pi Durable on Durable Objects, Queues, Workflows and Cron Triggers, Neon with row-level security, Better Auth, your MCP server and app, WhatsApp) and add:

| Area | Choice |
| --- | --- |
| Contracts | [Zod 4](https://zod.dev/) schemas in `src/contracts/`, each versioned and tested |
| Runtimes | Pi Durable on [Durable Objects](https://developers.cloudflare.com/durable-objects/) (from Part II), and from the other world the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview), [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) or the [OpenAI Agents SDK](https://openai.github.io/openai-agents-js/), each behind one adapter |
| Waking | Cron Triggers, Queues and Durable Object alarms, kept outside the runtime and recorded as events |
| Model access | Your model port from Part II; [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/) on the open runtimes |
| Evals and traces | Part II's reference day and quiet days as the golden set in one shared format; [OpenTelemetry](https://github.com/open-telemetry/semantic-conventions-genai) spans with shared attributes |
| Between workers | [Cloudflare Queues](https://developers.cloudflare.com/queues/) and Workflows inside a company (step 16); the [A2A protocol](https://a2a-protocol.org/latest/) 1.0 with another company's agent (step 17) |
| The worker's own identity | [Email Routing and Email Sending](https://developers.cloudflare.com/email-service/) for its own address (sending is in beta), and [Secrets Store](https://developers.cloudflare.com/secrets-store/) or Worker secrets for its keys (step 8) |
| The worker's own browser | [Cloudflare Browser Run](https://developers.cloudflare.com/browser-run/) through the Agents SDK's [browser tools](https://developers.cloudflare.com/agents/tools/browser/) (`agents/browser`), started only when a duty needs it (step 9) |
| The worker's own computer | A Linux [Sandbox](https://developers.cloudflare.com/sandbox/) on Cloudflare Containers (Workers Paid; parts in public beta), started by a duty, stopped when idle, its files kept in R2 or a snapshot (step 9) |
| People and payments | Your inbox and WhatsApp from Part II, behind a human gateway shaped on [A2H](https://www.twilio.com/en-us/blog/products/introducing-a2h-agent-to-human-communication-protocol) (step 8); one checkout protocol, [ACP](https://www.agenticcommerce.dev/docs) or [UCP](https://ucp.dev/), AP2-style mandates and a payment provider in test mode (step 19) |
| Architecture check | `scripts/check-architecture.sh` in CI: nothing outside `src/runtime/` imports a runtime, and nothing outside `src/models/` calls a model |
| Versions | Keep the exact versions your Part II fork pins (in December 2026 the book uses `agents` 0.35 with Pi Durable 1.8, and `@openai/agents` 0.23), list them in step 1's inventory, and re-run the reference day before any upgrade. Pi Durable is experimental and each `agents` release supports one Pi minor version, so pin them together. Runtime packages change quickly; their own docs, not this README, are the authority. Every protocol and standard the steps use, with the version checked, how settled it is (stable, emerging or experimental) and how to pin it, is in [Standards, versions and maturity](docs/standards-and-versions.md) |

## The Academy path: four parts, one company

The AI-Native Founders Academy is one path in four parts. You build **one company, Ledger Desk**, the worked example, and each part starts from the code and evidence the last one left you. You work the same way in all four: Claude Code in the **Code** tab of Claude Desktop (Codex or OpenCode if you prefer) beside **GitHub Desktop**, one session per step, and you commit every change yourself ([how](docs/your-coding-agent-and-github-desktop.md)).

**One blueprint for an AI-native company.** Together, the four parts are a plan you follow to build a real company, then adapt to your own client or industry. Each step gives you a brief, the architecture and the tests, never finished code, so what you build is your own.

> [!IMPORTANT]
> **The [Domain Switch Fork](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/domain-switch-fork.md) is what turns the Academy from one worked example into a blueprint.** You learn the whole company on Ledger Desk, the default worked example. After you have completed the whole worked example, all four parts, you switch it to your own market or client. Most of what you built works in any field, so you keep it. You rewrite only the part that is about the work itself, and you redo the evidence (interviews, pilots and payments) with real people there. Part III proves it: [step 15](step-15-the-factory-another-industry/README.md) builds a second worker in another industry from the same bricks.

| Part | Bootcamp | Steps | You finish with | Exam | Named milestone |
| --- | --- | --- | --- | --- | --- |
| I | [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup) | 00 to 54 | A Universal AI Application with a durable AI Worker on Pi Durable, its MCP App, three governed records and a launched company | PCSF-F, Domains 1 to 8 | |
| II | [Ambient AI Workers](https://github.com/panaversity/learn-ambient-ai-workers) | 00 to 19 | The same worker made ambient: standing duties, events, its own identity, browser and computer, any model, benchmarked against Duet and Dots, priced, and judged by `DOES-IT-PAY.md` | PCSF-F, Domain 9 and the full mocks | Ambient Worker Builder (step 9), AI-Native Startup Founder (step 19) |
| III | **Composable AI Workers** (this bootcamp) | 00 to 22 | That worker as bricks with contracts, on two runtimes, a second worker in another industry, connected to other workers, paid through agents and handed over to a client | PCSF-P | AI Worker Factory Architect (step 21) |
| IV | [Physical AI Workers](https://github.com/panaversity/learn-physical-ai) | 00 to 32 | That worker with a body: devices behind three checks, ready for MHS, a small factory line, a site of many devices behind a gateway, and production firmware in Rust | PCPAI-F | MHS-Ready Physical AI Worker Builder (step 29) |

**How the parts connect.**

- **Your forks sit side by side.** Clone each part's fork into the same parent folder (for example `Documents/GitHub/`): `learn-ai-native-startup`, `learn-ambient-ai-workers`, `learn-composable-ai-workers`, then `learn-physical-ai`. Each part reads the one before by its path (`../learn-ai-native-startup/`, `../learn-ambient-ai-workers/`, `../learn-composable-ai-workers/`) and never changes it, so every earlier grade stays exactly as it was.
- **Part II starts where Part I's building ends,** at the step 51 capstone. Its Step 00 checks your Academy platform and worker; its step 1 copies them in. Joining from the CCDV-F Bootcamp Part II with the book's Labs 33 and 34 works too.
- **Part III starts from Part II's step 19.** Its Step 00 checks that your ambient worker still passes Sunrise Bakery's reference day; its step 1 copies it in from Part II's `step-19-run-it-anywhere-then-decide/`.
- **Part IV starts from Part III.** Its Step 00 checks that your Part III worker still passes Sunrise Bakery's reference day; its step 1 copies it in by path from `../learn-composable-ai-workers/`. Robotics, embedded and factory engineers can start through its Step 00b instead.
- **Your evidence travels with you.** The decision log, the benchmark records, the meet-or-beat scorecard and `DOES-IT-PAY.md` are carried forward and extended, not started again.
- **Read, Build, Defend, in every part.** Each part reads the book before it builds: Part I, Chapters 12 to 37; Part II, above all Chapters 38 and 39; Part III, above all Chapter 40; Part IV, the chapters its work stands on and the official docs for the hardware ([the framework](docs/ai-learning-framework.md)).
- **One Examination Board.** The same AI Examination Board grades all four parts and names the milestones ([Three named milestones](https://github.com/panaversity/learn-ambient-ai-workers#three-named-milestones)).

## Getting started

### Prerequisites

- Part II finished, with your Part II fork cloned on this computer
- Node.js 24 or later, [GitHub Desktop](https://desktop.github.com/download/), [Claude Desktop](https://claude.com/download) with a Pro plan or higher, for Claude Code in its **Code** tab, the default (Codex or OpenCode work too, if you prefer)
- Your Cloudflare and Neon accounts, an [Anthropic Console](https://platform.claude.com/) workspace with a monthly spending limit, and (if your second runtime uses another model) that provider's key with a spending limit

#### What it costs

Your worker calls a model on every duty run, on two runtimes, so this bootcamp costs a little money. Every run has a dollar budget from step 4, the reference day runs from recorded answers in tests, and live runs are capped in each step. Browser Run sessions in step 9 are kept short and closed by rule. Cloudflare's and Neon's free plans are enough for most steps if you delete each step's Neon branch once it is graded; some Cloudflare features a step names (OpenTelemetry export, for example) need the Workers Paid plan, and the step says so.

### How we work: local first, human in the loop

This bootcamp follows the **[Panaversity AI Method](docs/panaversity-ai-method.md)**:

1. **Clone your fork** with GitHub Desktop, next to your Part II fork.
2. **Open your clone in the Code tab of Claude Desktop**, with the environment set to **Local** and the project folder set to your clone, as in the Academy and Part II. Claude Code reads `CLAUDE.md`, which loads `AGENTS.md`: never commit or push. **Codex** and **OpenCode** are optional, and read `AGENTS.md` directly. Set a permission rule that refuses `git commit` and `git push` ([Work with your coding agent and GitHub Desktop](docs/your-coding-agent-and-github-desktop.md) has the prompt). Claude reads your Part II fork beside it by its path, `../learn-ambient-ai-workers/`, and never changes it.
3. **One session per step.** Start a new session (**+ New**) for each step, and plan first in **Plan** mode. Each step gives you a brief, not prompts: write your own from it ([how](docs/writing-your-own-brief.md)) and keep them in `PROMPTS.md`.
4. **You commit, not Claude.** Read the diff, then commit, tag and push in GitHub Desktop.
5. **Least access.** Routine commands under narrow permissions, anything sensitive approved by you, never a `git push`. Claude runs the Cloudflare CLI and you approve each command ([guide](docs/cloudflare-cli-with-your-agent.md)). Keys stay in `.env` and `.dev.vars`, never in a prompt or a manifest.
6. **Improve, then check and commit.** Run the tests and the evals, grade the work out of 10 with evidence, improve in rounds toward 9.5 (the [Dr. Gilsdorf method](https://agentfactory.panaversity.org/claude-and-chatgpt-2/new-way-of-working/how-the-panaversity-team-works/#how-do-we-improve-the-work)). A failed test or a cross-tenant leak means the step isn't done, whatever the grade says.

### Set up: fork, clone and sync

> ⛔ **Do not open pull requests to this repository.** Your work stays in your fork, and you submit through the form in [SUBMITTING.md](SUBMITTING.md).

> 💬 **Have a question? [Create an issue](https://github.com/panaversity/learn-composable-ai-workers/issues).** Name the step in the title, and never paste a key or a token.

1. **Fork** [panaversity/learn-composable-ai-workers](https://github.com/panaversity/learn-composable-ai-workers) to your own account.
2. **Clone your fork** in GitHub Desktop (**File → Clone Repository**) and choose **For my own purposes**.
3. **Open your clone in your coding agent** as in [How we work](#how-we-work-local-first-human-in-the-loop) and [Work with your coding agent and GitHub Desktop](docs/your-coding-agent-and-github-desktop.md).
4. **Keep your fork in sync** before each step: **Sync fork → Update branch** on GitHub, then **Fetch origin** and **Pull origin** in GitHub Desktop.
5. **Work, tag and submit.** Tag each finished step `step-NN-done` and push it.

> 🎓 **Taking this bootcamp in a class?** Two pages, two jobs. At the start of the semester, set up with the **[Student Guide](docs/student-guide.md#start-here-at-the-start-of-the-semester)**: what you need, Step 00 and the bootcamp's two skills, how classes work, grading and the rules. Every week after that, work from **[Your class, week by week](docs/classes/README.md)** and the class's workspace: the reading before class, a plan for each 3-hour meeting, each step's brief word for word, and the home work. The [semester edition](docs/semester-edition.md) has the timetable of the 17 classes (18 meetings, one 18-week semester or two quarters, about 11 to 17 hours a week at home) and the [layout for your step notes](docs/notes-template.md). In a class you submit after each milestone; on your own, you submit once at the end. Two skills come with your fork for every step: the [work-checker](docs/work-checker.md), which checks a step before you commit it, and [practice-questions](docs/practice-questions.md), which asks you a step's questions one at a time and runs step 22's two mocks as timed sittings.

## Roadmap

| Step | What you build | Brick | Book | Hours | Instructions |
| --- | --- | --- | --- | --- | --- |
| [00](step-00-readiness-check/) | Readiness check: Part II's ambient worker at `step-19-done`, its reference day, and your spending limits | | 2, 38, 39 | 1 to 2 | Ready to build |
| [01](step-01-take-inventory/) | Map the ambient worker onto the bricks, its five ambient parts included, and draw the boundaries | All | 2.3, 4, 32.1, 40.1 | 5 to 8 | Ready to build |
| [02](step-02-the-eval-contract/) | The reference day and quiet days as the golden set: one case format, one trace shape, a baseline and a regression gate in CI | Evals, traces | 24, 38 | 8 to 12 | Ready to build |
| [03](step-03-the-observability-brick/) | Spans for every duty run and every wake in a store the company controls: redacted, sampled by rule, read per company, with SLOs, alerts and cost per company | Observability | 21.10, 22.8, 23.3, 24.7, 35.6 | 10 to 14 | Ready to build |
| [04](step-04-the-role-manifest/) | Role Contract as data, the manifest, the tenant envelope on every duty run and event, one `authorize`; the `authorize` evals | Role, envelope | 2.6, 35.5 | 8 to 12 | Ready to build |
| [05](step-05-the-output-contract/) | One result schema per role, "stay quiet" included, enforced through each runtime's own mechanism and validated before use; the output evals | Output contract | 25 | 10 to 14 | Ready to build |
| [06](step-06-tools-and-skills/) | One tool registry, two exposures; skills that travel; the tool-choice evals | Tools, skills | 16, 17 | 8 to 12 | Ready to build |
| [07](step-07-records-outside-the-runtime/) | KSoR, SSoR with the business record, and the DSoR door outside the runtime; the no-other-door evals | Records | 4.2 to 4.7, 38 | 8 to 12 | Ready to build |
| [08](step-08-the-ambient-contracts/) | The ambient contracts: standing duties as signed data and one door for every event (one task per event, dedupe before any model call, missed wakes recovered); the worker's own principal, address, keys behind the door, activity record and budget; the inbox and one human gateway shaped on A2H, with approvals as signed evidence bound to one revision; the `duty`, `intake`, `identity` and `human` evals | Duty registry, event intake, identity, inbox and contact | 7.1, 9.1 to 9.3, 18.5, 28.2, 28.4, 33.5, 33.6, 34.3, 34.6, 35.5, 37.4, 38 | 26 to 36 | Ready to build |
| [09](step-09-the-equipment-contracts/) | The equipment contracts: the worker's own browser (sites allowed per duty, sign-ins kept from the model, page text untrusted, any submit through `authorize` and an approval, take-over and hand-back) and its own computer (a sandbox per company started by a duty and stopped when idle, files kept between wakes, no network or keys inside, outputs checked against the records); the `browser` and `computer` evals. **Defence 1** | Browser contract, computer contract | 28.1 to 28.4, 28.6, 37.4, 40.7 | 16 to 22 | Ready to build |
| [10](step-10-the-memory-brick/) | Memory you own, released as a set; corrections from Part II kept as memory; recall, leak and model-switch evals | Memory | 31.3, 36.2 | 10 to 14 | Ready to build |
| [11](step-11-evaluate-the-evaluator/) | Evaluate the evaluator: judge calibration, interruption precision and recall, quiet days that must stay quiet, a red-team suite, seeded faults, floors as code, eval cost | Evals, traces | 24.5, 28.2, 36.4 | 8 to 12 | Ready to build |
| [12](step-12-the-runtime-and-model-ports/) | The runtime and model ports: the runtime port, with waking (sleep at no cost, woken by an alarm, a schedule or a queue) and Pi Durable as the first adapter; Part II's model port behind a contract (policy, then capability, then cost, zero bytes to a forbidden provider); the conformance and `model-port` evals | Runtime, model port | 23.17, 27.5, 33, 35.4, 40.2 | 12 to 17 | Ready to build |
| [13](step-13-a-second-runtime/) | A second runtime from the other world, with the reference day and its restart passing on both | Runtime | 32.2, 32.5, 32.6 | 12 to 18 | Ready to build |
| [14](step-14-prove-and-choose/) | The same suites and drills on both; idle cost per runtime; a runtime per company, with a canary watched by online evals. **Defence 2** | All | 32.3, 32.7, 35.4 | 12 to 16 | Ready to build |
| [15](step-15-the-factory-another-industry/) | The factory: a second ambient worker in another industry from the same bricks, assembled by someone else from your bricks and docs | All | 35, 37.6, 40.8 | 14 to 20 | Ready to build |
| [16](step-16-workers-that-work-together/) | Workers that work together: a duty run hands a task to a second worker on Queues and Workflows, with the revision and the tenant envelope travelling with it | Handoff contract | 27.2 to 27.4, 34.2, 34.5, 34.6, 40.3 | 12 to 16 | Ready to build |
| [17](step-17-work-with-another-companys-worker/) | Work with another company's worker over A2A: Metro Flour's agent as a partner, its messages waking the worker through intake, long tasks waiting in the inbox, a signed agent card with one skill, and nothing from a partner granting authority | Partner contract | 18.5, 18.6, 18.12, 23.18, 28.4, 28.6, 40.4 | 12 to 16 | Ready to build |
| [18](step-18-earn-autonomy/) | Earn autonomy: Part II's maturity scale joined to an autonomy ledger per duty and action, promotion one rung at a time on evidence a named person accepts, demotion at once by rule, daily caps and a weekly report; the autonomy evals | Autonomy ledger | 3.3, 7.1, 9.6, 36.8, 37.3 | 10 to 14 | Ready to build |
| [19](step-19-get-paid-and-pay-through-agents/) | Get paid and pay through agents: the supplier payment a duty prepares, paid only under a mandate bound to the revision with a cap on payday's balance and an open pay switch; Ledger Desk paid per accepted close through ACP or UCP; payments arriving as events; all in test mode. **Defence 3** | Commerce contract | 28.3, 28.4, 34.6, 37.4, 40.6, Lab 33 | 15 to 20 | Ready to build |
| [20](step-20-hand-it-over/) | Hand it over: a stop switch that also stops duties and pending wakes, an evidence pack, a security and AI review, a runbook proved by a drill, a price per accepted outcome, and a handover test | Handover | 11.1, 28.6, 35.7, 37.4 | 10 to 14 | Ready to build |
| [21](step-21-discovery-to-adopted-outcome/) | From discovery to adopted outcome: two discovery conversations, a workflow and systems map, an outcome contract written first, a measured pilot, field failures turned into evals, and an executive readout (founders add a priced ask) | Outcome contract | 9.1, Automating Repeatable Processes | 10 to 14 (+2 to 3 for founders) | Ready to build |
| [22](step-22-prepare-for-pcsf-p/) | Prepare for PCSF-P: map the objectives to your fork, revise weak ones, build a scorer, sit Mock A and Mock B against the readiness gate | Exam preparation | | 14 to 20 | Ready to build |

**How long it takes.** The hours are first estimates for a learner whose worker passes Step 00, including the **Learn first** reading and the practice questions; they haven't been measured on a cohort yet, so record your own in each step's `NOTES.md`. In total, expect about **235 to 335 hours** for steps 1 to 21 (about sixteen to twenty-two weeks at 15 hours a week), plus 14 to 20 hours for step 22.

### Milestones

| Milestone | Steps | You can show | Defence |
| --- | --- | --- | --- |
| 1. The bricks | 1 to 9 | Your ambient worker's shared parts behind contracts, its duties, intake, identity, inbox, browser and computer included, each with its own eval suite, passing the reference day on its original runtime | Step 9 |
| 2. Any runtime | 10 to 14 | Memory you own, an evaluator you have tested, a model port behind a contract, the same ambient worker proved on two runtimes with the reference day and its restart, a runtime that sleeps and wakes, and a runtime chosen per company | Step 14 |
| 3. Any industry, any client | 15 to 21 | A second worker in another industry assembled by someone else from your bricks, workers that hand work to each other and to another company's agent, autonomy earned one duty at a time, payments only against signed proof and an open pay switch, a worker handed over to a client who can stop, check and pay for it, and a pilot judged against an outcome contract | Step 19 (steps 20 and 21 are proved by people outside your team: the handover test and the executive readout) |

Step 22, after the milestones, prepares you for PCSF-P. It deploys nothing and has no defence. When you finish step 21, you can also gather five pieces of your evidence into one page for employers and clients, following [Your Graduate Portfolio](docs/graduate-portfolio.md). It is optional and isn't graded.

**Named milestone: AI Worker Factory Architect.** When every step from 1 to 21 passes, with the defences at steps 9, 14 and 19, The AI Examination Board names you an **AI Worker Factory Architect** in your feedback letter. It is the third of the Academy's three named milestones, after **Ambient Worker Builder** and **AI-Native Startup Founder** in Part II ([how they fit together](https://github.com/panaversity/learn-ambient-ai-workers#three-named-milestones)). It records work the Board checked; it isn't a certification exam, and PCSF-P is separate.

### What we haven't built

The market's ambient products do things this bootcamp doesn't: voice in Urdu, a phone app, Telegram and Slack, a person's own computer, a graphical desktop, personal shopping, a calendar of its own, and more. **[Bricks we haven't built](docs/bricks-not-built.md)** lists each one with where Claude Duet and OpenAI Dots offer it (as their documentation described it on 13 December 2026), why it was left out, and which of your bricks it would plug into, so you can build it yourself after step 21. It also lists what your worker does that neither product documents: waking on events rather than checking on a timer, a model and runtime the company chooses, a budget in money per task, and a cost per accepted outcome.

### How each step works

Each step folder has a `README.md` with Ledger Desk's ask, the book lessons to read first, what to build, **a brief** (the goal, the architecture, the rails, your design call and the work in order, with no prompts), the acceptance tests and evals, ungraded practice questions in the PCSF-P style, and a submission checklist. You turn the brief into your own prompts and keep them in `PROMPTS.md` ([how](docs/writing-your-own-brief.md)). There is no starter or solution code: you write the code, with Claude, in your fork. Your notes go in `NOTES.md` in the step folder.

## Official documentation

- [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) · [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) · [OpenAI Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/)
- [Cloudflare Agents](https://developers.cloudflare.com/agents/) · [Agents browser tools](https://developers.cloudflare.com/agents/tools/browser/) · [Browser Run](https://developers.cloudflare.com/browser-run/) · [Durable Objects](https://developers.cloudflare.com/durable-objects/) · [Workflows](https://developers.cloudflare.com/workflows/) · [AI Gateway](https://developers.cloudflare.com/ai-gateway/)
- [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28) · [Agent Skills](https://agentskills.io/) · [Zod](https://zod.dev/) · [Neon](https://neon.com/docs) · [A2A specification](https://a2a-protocol.org/latest/specification/)

## The Panaversity programs

Seven hands-on bootcamps follow *[The AI Agent Factory](https://agentfactory.panaversity.org/)*, each built in your own GitHub fork. They are one path, not seven separate courses: together they take you from managing AI Workers, to building them, to making them improve, to founding a company on them, to workers that act on their own, connect to anyone and act in the physical world.

### Seven bootcamps, one path

```mermaid
flowchart LR
  B1["1. AI at Work (CCAO-F)"]
  B2["2. MCP Apps (CCDV-F Part I)"]
  B3["3. Self-Improving AI Workers (CCDV-F Part II)"]
  B4["4. Founders Academy (Part I)"]
  B5["5. Ambient AI Workers (Academy Part II)"]
  B6["6. Composable AI Workers (Academy Part III)"]
  B7["7. Physical AI Workers (Academy Part IV)"]
  B1 --> B2 --> B3
  B4 --> B5 --> B6 --> B7
  B1 -.-> B4
  B3 -. "with Labs 33 and 34" .-> B5
  B3 -.-> B4
  classDef here fill:#cce3fd,stroke:#1f6feb,stroke-width:3px
  class B6 here
```

Pick the route that fits your goal:

- **Manager route:** bootcamp 1 only. You manage AI Workers in your own job and pass PCAO-F, then CCAO-F.
- **Developer (FDE) route:** bootcamps 1, 2 and 3. You build MCP Apps and self-improving AI Workers for clients and pass PCDV-F, then CCDV-F.
- **Founder route:** bootcamps 4, 5, 6 and 7, the Academy's four parts. You build your own AI-native company and pass PCSF-F, PCSF-P and PCPAI-F. Bootcamp 4 needs no other program first.
- **Builder to founder:** after bootcamp 3 and the book's Labs 33 and 34, join the founder route at bootcamp 5, or start the Academy at bootcamp 4.
- **Physical AI engineers:** robotics, embedded and factory engineers may enter bootcamp 7 directly through its Step 00b.

**What stays the same in all seven.** You fork the bootcamp, clone it with GitHub Desktop, and build with a coding agent (Claude, with alternatives each bootcamp names) that never commits or pushes: you read every diff, commit, tag and push yourself. Every bootcamp teaches with [Read, Build, Defend](https://agentfactory.panaversity.org/how-to-use-this-book/#the-panaversity-ai-learning-framework-read-build-defend) and shares the same four desired outcomes. The AI Examination Board grades your submissions, and its grades feed one consolidated [Official All Pakistan AI Talent Ranking](https://github.com/panaversity/learn-mcp/blob/main/RANKING.md).

**What carries forward.** Your forks sit side by side, and later bootcamps build on earlier work: the briefing and checking habits of bootcamp 1 become tests and evals in bootcamp 2; bootcamp 2's MCP server is the tool your AI Worker uses in bootcamp 3; and Ledger Desk, the Academy's worked example of an AI-native company, is the same company whose worker becomes ambient in bootcamp 5, composable in bootcamp 6 and physical in bootcamp 7.

| # | Bootcamp | For | What you learn to do | Prepares for |
| --- | --- | --- | --- | --- |
| 1 | [Put AI Workers to Work: The CCAO-F Bootcamp](https://github.com/panaversity/learn-ai-at-work) | Anyone, with no AI, coding or GitHub experience | Manage AI Workers: brief them, check their work, and sign before anything leaves the company | PCAO-F, then CCAO-F |
| 2 | [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](https://github.com/panaversity/learn-mcp) | Builders, after PCAO-F | Build multi-tenant remote MCP servers and apps for Claude and ChatGPT | PCDV-F, then CCDV-F |
| 3 | [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers) | Builders, after Part I | Build AI Workers that hold a role, improve from feedback and are sold by the work they do | PCDV-F, then CCDV-F |
| 4 | [The AI-Native Founders Academy: Build a Universal AI Application, Become an FDE or a One-Person Unicorn](https://github.com/panaversity/learn-ai-native-startup) | Founders, alone or as a founding pair; needs no other program first | A structured venture-building academy for the AI Worker economy: take your own startup from idea to a company that runs without you | PCSF-F |
| 5 | [Build Serverless Ambient AI Workers: Keep the Worker, Change the Model (The AI-Native Founders Academy Part II)](https://github.com/panaversity/learn-ambient-ai-workers) | Founders after the Academy, or builders after bootcamp 3 and the book's Labs 33 and 34 | Make the Ledger Desk worker ambient: it holds standing duties, acts on its own only where the owner has allowed it, has its own identity, browser and computer, keeps every rule when its model changes, and is benchmarked honestly against the market's reference product | PCSF-F (Domain 9) |
| 6 | **Build Composable AI Workers: Run Anywhere, Connect to Anyone (The AI-Native Founders Academy Part III)** (you are here) | Graduates of the Academy Part II | Take the ambient worker apart into bricks with contracts you own, run it on a Claude or an open runtime proved with the same golden set, connect it to other workers and to another company's agent over A2A, reach people on WhatsApp, take and make payments through agents, and hand it over to a client | PCSF-P |
| 7 | [Build Physical AI Workers Ready for the Model Hardware Standard: AI-Native Factories, Robots and Humanoids in 2027 and Beyond (The AI-Native Founders Academy Part IV)](https://github.com/panaversity/learn-physical-ai) | Graduates of the Academy Part III, or robotics, embedded and factory engineers through Step 00b | Give the worker a body: sensors and actuators behind three checks, a driver and reference file in the MHS shape, a small factory line, a site of many devices behind a gateway, and production firmware in Rust | PCPAI-F |

The book's [Practise in a bootcamp](https://agentfactory.panaversity.org/how-to-use-this-book/#practise-in-a-bootcamp) says which one fits you. All seven ask you to read [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/).

### Three tracks, one AI workforce business

Most AI courses teach you to build agents. *The AI Agent Factory* teaches you to build an AI workforce business, and three of these bootcamps are its three tracks:

| Track | The outcome | Built on | Bootcamp |
| --- | --- | --- | --- |
| 1 | **Build what AI Workers use.** | MCP Apps on Cloudflare | [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](https://github.com/panaversity/learn-mcp) |
| 2 | **Build AI Workers for enterprises.** | Claude Managed Agents | [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers) |
| 3 | **Build your own AI-native services company.** | Cloudflare and Pi Durable | [The AI-Native Founders Academy: Build a Universal AI Application, Become an FDE or a One-Person Unicorn](https://github.com/panaversity/learn-ai-native-startup) |

**Going further on track 3, and joining tracks 2 and 3:** bootcamp 5 makes the Academy's worker ambient and free of any one model, bootcamp 6 shows that a worker on Claude runtimes and one on an open stack are mostly the same bricks, and bootcamp 7 takes it into the physical world. This bootcamp joins tracks 2 and 3: a worker on Claude runtimes (track 2) and one on an open stack (track 3) are mostly the same bricks, and you learn to move an ambient worker between them.

**Where you came from.** You arrive from bootcamp 5, [Ambient AI Workers](https://github.com/panaversity/learn-ambient-ai-workers), whose step 19 is your starting point (see [The Academy path](#the-academy-path-four-parts-one-company)). Next comes bootcamp 7, [Physical AI Workers](https://github.com/panaversity/learn-physical-ai), whose step 1 copies in your finished Part III worker and gives it a body. If you came by the founder route, bootcamps 2 and 3 are the way to CCDV-F.

## License

[MIT](LICENSE)
