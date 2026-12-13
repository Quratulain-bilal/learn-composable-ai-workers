# Build AI Workers from Bricks: Run Anywhere, Connect to Anyone

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.png">
  <img src="assets/hero-light.png" alt="Build AI Workers from Bricks: Run Anywhere, Connect to Anyone, the AI-Native Founders Academy Part II: build the bricks once, swap only the runtime, use it in Claude, ChatGPT and any MCP client, connect to workers, partners, people and money, and prove it with the same golden set. At the top, three clients: Claude, ChatGPT and any MCP client, above a line marked universal AI app: MCP, MCP Apps, Agent Skills, Skills over MCP. Below it a wall of bricks: connection bricks Partner, Contact and Commerce, then Role Contract, Tools, Skills, KSoR, SSoR, the DSoR door, Memory, Evals and Observability. Under a dashed line marked runtime port sit four runtimes: Claude Managed Agents, Claude Agent SDK, Pi Durable on Cloudflare and OpenAI Agents SDK. Swap one, keep the rest." width="100%">
</picture>

*Part II of [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup), for its graduates and for graduates of the CCDV-F Bootcamp Part II (which follows Part I). Short name: **AI Worker Bricks**. It prepares you for **PCSF-P**, Panaversity Certified Startup Founders Professional.*

In [Part II](https://github.com/panaversity/learn-self-improving-workers) you built an AI Worker on Claude's runtimes: the Claude Agent SDK and Claude Managed Agents. In [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup) you built one on an open stack: Pi Durable on Cloudflare, with the OpenAI Agents SDK as the alternative. Look closely and the two workers are mostly the same: the same MCP server, the same skills, the same records, the same tenant rules, the same evals. Only the part that runs the loop is different.

This bootcamp takes your worker apart into **bricks** with written **contracts** between them, so you can **swap the runtime** without rewriting anything else, prove it with the **same golden set**, choose a runtime **per company**, and **assemble a second worker** from the same bricks. Then you add the bricks that **connect** a worker to the world around it: other workers, another company's agents, the people it works for, money, and the client who buys it.

> **Build the bricks once. Swap the runtime. Connect to anyone. Prove it with the same golden set.**

> 🧱 **What we mean by bricks.** Think of Lego. Each brick does one job: the worker's job description, its tools, its records, its memory, its evals, its link to another worker, its way to take a payment. Every brick has the same kind of studs, a written contract that says exactly what goes in and what comes out, checked by tests, so it snaps into any worker and onto any runtime. You build a brick once and reuse it: a second worker is mostly the same bricks in a new arrangement, and moving to another runtime means swapping one brick, not rebuilding the wall. Most bricks aren't AI themselves. They're the ordinary, tested parts that make an AI worker safe, portable and sellable, and the model sits in just one of them, the runtime. [The bricks](#the-bricks) below lists them all.

It is the hands-on companion to [The AI Agent Factory, Second Edition](https://agentfactory.panaversity.org/). **You learn by building.** The book already says the worker is not the runtime ([2.3](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/)) and that you choose the foundation and build the professional layer ([32.1](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)). Its [Chapter 38, AI Workers from Bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/), explains this bootcamp's idea whole. Here you make it true in your own code, and test it.

## Why this bootcamp

- **Your clients won't all want the same runtime.** One wants Claude and Anthropic's hosting; another wants its data and models on its own account; a third wants the cheapest model that passes. An FDE or founder who can move a worker between runtimes, with evidence, can say yes to all three.
- **Vendor lock-in is a business risk.** If your worker's memory, rules and tests live inside one vendor's product, the company rents its own know-how. If they live in bricks you own, the runtime becomes a choice you can revisit.
- **Your second worker should take days, not months.** Once the bricks exist, a new role is a new Role Contract, a manifest and a few new skills.
- **Focused.** Twenty building steps (about 200 to 295 hours) on the worker you already have, then a step that prepares you for the PCSF-P exam. No new infrastructure: contracts, a second runtime, the proof, workers that work together inside a company and with another company's, workers that reach people on WhatsApp and take and make payments through agents, the handover and a field pilot.
- **Briefs, not prompts.** This is an advanced bootcamp, so after step 1 no step gives you prompts. Each step gives you a **brief**: the goal, the architecture, the rails, the evals that must pass and the evidence to commit. You write your own prompts, and keep them in `PROMPTS.md`. [Write your own brief](docs/writing-your-own-brief.md) shows how.
- **Evals first, and in every step.** Step 2 builds the eval contract and a regression gate before any brick moves, every brick step adds its own eval suite, and step 9 tests the evaluator itself before you swap a runtime.

## The big idea: outcome as a service

Customers don't want to be in the software business. They want the work done. In a [short keynote](https://www.facebook.com/share/v/1FLUJtzSXp/) in December 2026, the innovation strategist Shawn Kanungo argued that they want to pay for "outcomes," and that software is going headless, used by AI agents in the background. That is one speaker's view, not proof, but *The AI Agent Factory* makes [outcome as a service](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/#outcome-as-a-service-the-theme-of-this-book) its main theme. Bricks are how you deliver it across clients: the client buys the outcome, not the runtime. So you keep the worker's rules, records and evals in bricks you own, swap the runtime underneath, and prove with the same golden set that the outcome didn't change. Reused, tested bricks are also where the margin comes from: every new client and every new worker starts from parts whose quality you have already proved, so each accepted outcome costs less to deliver.

> **AI Workers are the means. Trusted outcomes are the value. Human accountability is the foundation.**

## The bricks

**What a brick is.** A brick is a **reusable component**: code in your repo (for example `src/records/`, `src/observability/`, `src/commerce/`) that every worker you build, on every runtime, uses as it is. What makes it a brick rather than just some code is its **studs**, the **contract** it is held to: a versioned Zod 4 schema in `src/contracts/`, a contract test, and an eval suite that must pass on every runtime adapter. Two more words keep the idea honest:

- **Patterns** are how you assemble bricks, not bricks themselves: one door to act through, `authorize` before every action, doer and verifier, shadow mode before action, fail closed. You'll meet each one in the step that needs it.
- **Rails** are the rules no brick may break, the baseplate everything sits on: the tenant comes from identity, never from input; everything that governs lives outside the runtime; a message is never an approval, and money needs a mandate. [The rules that hold on every runtime](docs/worker-bricks.md#the-rules-that-hold-on-every-runtime) lists them all.

So a brick is neither a pattern nor only an architecture diagram: it's a part you build once, own, test and reuse.

**Three layers, one per milestone.**

1. **Core bricks** (steps 1 to 8): what a worker is made of, from its job and its tools to its records, memory, evals and traces.
2. **The runtime port** (steps 9 to 13): the one part you swap, proved with the same golden set on a Claude runtime and an open one.
3. **Connection bricks** (steps 14 to 20): how a worker meets the world, other workers, another company's agents, people, money, a client who buys it, and a field pilot.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/diagram-worker-bricks-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/diagram-worker-bricks-light.png">
  <img src="assets/diagram-worker-bricks-light.png" alt="One worker from bricks, in three layers. On top, seven connection bricks for how the worker meets the world (steps 14 to 20): handoff to other workers (14), partner for other companies' agents (15), contact for people (16), the autonomy ledger of earned rungs (17), commerce for money (18), stop switch and handover for the client (19), and the outcome contract for the field (20). In the middle, the core bricks (steps 1 to 8): Role Contract and manifest, tenant envelope, output contract, tools, skills, KSoR, SSoR, the DSoR door and authorize() before every action (which govern from outside the runtime), memory, evals and traces, observability, Workflows and channels. Below a dashed line, the runtime port (steps 9 to 13, swap only this) and four runtime adapters: Claude Managed Agents, Claude Agent SDK, Pi Durable and OpenAI Agents SDK. The studs are the contract: a versioned Zod schema, a contract test and an eval suite that passes on every adapter." width="100%">
</picture>

| Layer | Brick | What it is | Runtime-specific? | Step |
| --- | --- | --- | --- | --- |
| Core | Role Contract and manifest | The worker's job as data, and the file that assembles a worker | No | 4 |
| Core | Tenant envelope | Who the work is for, carried everywhere, never written by the model | No | 4 |
| Core | Output contract | One result shape per role, checked before any code uses it; anything else goes to a person | No | 5 |
| Core | Tools | One registry, exposed over MCP and in process | No | 6 |
| Core | Skills | `SKILL.md` know-how, natively or through Skills over MCP | No | 6 |
| Core | KSoR, SSoR, DSoR door | What the worker knows, where each case stands, and the only way it acts | No | 7 |
| Core | Memory | Records you own, released as a versioned set | No | 8 |
| Core | Evals and traces | One case format, one trace shape, a regression gate, a calibrated judge and a suite per brick | No | 2, 9, and every step |
| Core | Observability | Every run's spans in a store the company controls, redacted, sampled by rule, read per company, with SLOs and cost per company | No | 3 |
| Core | Process engine and channels | Workflows, Queues, MCP Apps, portal | No (carried over) | 1 |
| **Runtime port** | **Runtime adapter** | Managed Agents, Agent SDK, Pi Durable or OpenAI Agents SDK | **Yes: the only one** | 10, 11 |
| Connection | Handoff contract | One typed piece of work passed between two workers in a company, on Queues and Workflows, with authority kept by the receiver | No | 14 |
| Connection | Partner contract | Which outside agents a company allows over A2A, what each may call and be sent, and nothing from them granting authority | No | 15 |
| Connection | Contact contract | Who each worker may reach, on which channel, with whose consent, and the proof an approval needs; a chat reply is never an approval | No | 16 |
| Connection | Autonomy ledger | The rung each worker has earned for each kind of task, per company, with its evidence and who granted it; up by a person, down by rule | No | 17 |
| Connection | Commerce contract | What may be sold or settled, where every amount comes from, a pay switch that stops all money for a company, and the mandate and caps every payment needs | No | 18 |
| Connection | Stop switch and handover pack | A stop every runtime obeys, and the evidence, runbook and price a client needs to buy the worker | No | 19 |
| Connection | Outcome contract | Baseline, target, guardrails and the expand, revise or stop rule, agreed before the pilot | No | 20 |

**[Worker Bricks: One AI Worker, Any Runtime](docs/worker-bricks.md)** explains each brick, the contracts, the rules that hold on every runtime, and what honestly stays runtime-specific.

## Who it is for

You finished one of these two routes:

- **[Part I](https://github.com/panaversity/learn-mcp) and [Part II](https://github.com/panaversity/learn-self-improving-workers)**: you bring the multi-tenant MCP server from Part I and Stockroom's AP desk worker on Claude Managed Agents, and in step 11 you add an open runtime.
- **[The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup)**, on its own: you bring your venture's worker on Pi Durable and its MCP connector (Academy steps 21 and 39 build the multi-tenant MCP server and skills this bootcamp needs, so Part I is not required), and in step 11 you add a Claude runtime.

Finished both? Bring either worker, and add the runtime you know less well. [Step 00](step-00-readiness-check/) checks that you are ready.

### The exam: PCSF-P

This bootcamp prepares you for **PCSF-P, Panaversity Certified Startup Founders Professional**, the professional level above the Academy's PCSF-F: 70 questions in 120 minutes, seven domains, pass mark 72 percent. The **[PCSF-P exam guide](docs/pcsf-p-exam-guide.md)** has the blueprint. Every step from 1 to 19 ends with fourteen or fifteen practice questions in the exam's style (298 in all), each answer naming the objective it practises, and [step 21](step-21-prepare-for-pcsf-p/) prepares you for the exam with two timed 70-question mocks and a readiness gate. PCSF-F is recommended before PCSF-P but not required, so graduates of the CCDV-F route can sit it too. For CCDV-F itself, the exam steps are in [Part II of the CCDV-F Bootcamp](https://github.com/panaversity/learn-self-improving-workers).

## Desired outcomes

The book and every Panaversity program share four [desired outcomes](docs/desired-outcomes.md): **a self-directed learner**, **a confident AI-native professional**, **a builder who contributes** and **a responsible steward of AI**. Here, that means you can take an AI Worker apart into parts you own, move it between runtimes with evidence, and keep every rule in force wherever it runs.

## Take charge of your own learning

The skill that lasts is teaching yourself the next tool, and runtimes change faster than anything else in this stack. In every step you set your own goal, make Claude explain its work instead of just doing it, and end with three reflection lines in `NOTES.md`: what you learned, what was hard and how you got past it, and what you will learn next on your own. **[Take charge of your own learning](docs/take-charge-of-your-own-learning.md)** shows how. If you can't explain what you submit, you haven't learned it yet.

### Be the architect, not Claude's orchestrator

Claude writes most of the code, but it doesn't make your decisions. Some rules are **rails** (only the adapter imports a runtime; everything that governs lives outside it). The stack and names are **defaults** you may change with a reason. And every step has a **design call** that is yours: you write your options and your choice first and commit them, then Claude challenges it, and you decide. **[Be the architect](docs/design-calls.md)** explains how.

## How you learn: Read, Build, Defend

This bootcamp is taught with the **[Panaversity AI Learning Framework (PALF): Read, Build, Defend](docs/ai-learning-framework.md)**, the way the book and every Panaversity program work together. **Read** the book at home, for understanding. **Build** each step in your own fork, in a class or on your own, for skill. **Defend** your work, through eval suites, project defences, AI-free challenges and grading against a public rubric, for proof that someone else can check. Classes follow the steps, not the book's chapters: you read before class, and class time goes to building, with the instructor beside you. Competence first; the certificate follows.

## Your client: Stockroom

Stockroom, the startup from Part I and Part II that sells AI-native back-office software to small distributors and retailers, is signing bigger customers. One insists its data and model calls stay on its own cloud account; another wants the cheapest model that meets the accuracy target; Stockroom itself wants a second worker (a collections desk, say) without building a second platform. You are its FDE. Each step opens with **🏬 Stockroom's ask**.

Coming from the Academy? Read every ask as your own venture's: your first enterprise customer, your cost target, your second worker.

## Tech stack

No new infrastructure. You keep your own stack from Part I and Part II, or from the Academy (TypeScript, Zod 4, Cloudflare Workers and the `cf` CLI, Neon with row-level security, Better Auth, your MCP server, Workflows) and add:

| Area | Choice |
| --- | --- |
| Contracts | [Zod 4](https://zod.dev/) schemas in `src/contracts/`, each versioned and tested |
| Runtimes | [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview), the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview), Pi Durable on [Durable Objects](https://developers.cloudflare.com/durable-objects/) (as in the Academy) and the [OpenAI Agents SDK](https://openai.github.io/openai-agents-js/), each behind one adapter |
| Model access | Claude by default; any model through [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/) on the open runtimes |
| Evals and traces | Your golden set in one shared format; [OpenTelemetry](https://github.com/open-telemetry/semantic-conventions-genai) spans with shared attributes |
| Between workers | [Cloudflare Queues](https://developers.cloudflare.com/queues/) and Workflows inside a company (step 14); the [A2A protocol](https://a2a-protocol.org/latest/) 1.0 with another company's agent (step 15) |
| People and payments | A human gateway shaped on [A2H](https://www.twilio.com/en-us/blog/products/introducing-a2h-agent-to-human-communication-protocol), with WhatsApp through [Twilio's sandbox](https://www.twilio.com/docs/whatsapp/sandbox) and email (step 16); one checkout protocol, [ACP](https://www.agenticcommerce.dev/docs) or [UCP](https://ucp.dev/), AP2-style mandates and a payment provider in test mode (step 18) |
| Architecture check | `scripts/check-architecture.sh` in CI: nothing outside `src/runtime/` imports a runtime |
| Versions | Keep the exact versions your Part II or Academy fork pins (in December 2026 the book uses `agents` 0.35 with Pi Durable 1.8, and `@openai/agents` 0.23), list them in step 1's inventory, and re-run the golden set before any upgrade. Runtime packages change quickly; their own docs, not this README, are the authority. Every protocol and standard the steps use, with the version checked, how settled it is (stable, emerging or experimental) and how to pin it, is in [Standards, versions and maturity](docs/standards-and-versions.md) |

## Getting started

### Prerequisites

- Part I and Part II, or the Academy, finished, with your forks cloned on this computer
- Node.js 24 or later, [GitHub Desktop](https://desktop.github.com/download/), [Claude Desktop](https://claude.com/download) with a Pro plan or higher (or, if you came from the Academy, the Codex app you used there)
- Your Cloudflare and Neon accounts, an [Anthropic Console](https://platform.claude.com/) workspace with a monthly spending limit, and (if your second runtime uses another model) that provider's key with a spending limit

#### What it costs

Your worker calls a model on every run, on two runtimes, so this bootcamp costs a little money. Every run has a dollar budget from step 4, the golden set runs from recorded answers in tests, and live runs are capped in each step. Cloudflare's and Neon's free plans are enough if you delete each step's Neon branch once it is graded.

### How we work: local first, human in the loop

This bootcamp follows the **[Panaversity AI Method](docs/panaversity-ai-method.md)**:

1. **Clone your fork** with GitHub Desktop, next to your Part I and Part II forks or your Academy fork.
2. **Make a Claude project** for the bootcamp with your local `learn-ai-worker-bricks` folder, your GitHub fork, and your Part II or Academy folder (read-only is enough). In its instructions write: *"Work in my local clone of learn-ai-worker-bricks. Read AGENTS.md first. Never commit or push: I review, commit and push in GitHub Desktop."*
3. **Work in threads**, one per step, started from the project's coordinator. Each step gives you a brief, not prompts: write your own from it ([how](docs/writing-your-own-brief.md)) and keep them in `PROMPTS.md`.
   Coming from the Academy, where you worked in **Claude Code or Codex** instead of a Claude project? Keep working that way: open your local clone in the Code tab of Claude Desktop or in the Codex app, one session per step. Codex reads `AGENTS.md` and Claude Code reads `CLAUDE.md`, which imports it, so the same rules apply, and the prompts you write work in either.
4. **You commit, not Claude.** Read the diff, then commit, tag and push in GitHub Desktop.
5. **Least access.** Routine commands under narrow permissions, anything sensitive approved by you, never a `git push`. Claude runs the Cloudflare CLI and you approve each command ([guide](docs/cloudflare-cli-with-your-agent.md)). Keys stay in `.env` and `.dev.vars`, never in a prompt or a manifest.
6. **Improve, then check and commit.** Run the tests and the evals, grade the work out of 10 with evidence, improve in rounds toward 9.5 (the [Dr. Gilsdorf method](https://agentfactory.panaversity.org/claude-and-chatgpt-2/new-way-of-working/how-the-panaversity-team-works/#how-do-we-improve-the-work)). A failed test or a cross-tenant leak means the step isn't done, whatever the grade says.

### Set up: fork, clone and sync

> ⛔ **Do not open pull requests to this repository.** Your work stays in your fork, and you submit through the form in [SUBMITTING.md](SUBMITTING.md).

> 💬 **Have a question? [Create an issue](https://github.com/panaversity/learn-ai-worker-bricks/issues).** Name the step in the title, and never paste a key or a token.

1. **Fork** [panaversity/learn-ai-worker-bricks](https://github.com/panaversity/learn-ai-worker-bricks) to your own account.
2. **Clone your fork** in GitHub Desktop (**File → Clone Repository**) and choose **For my own purposes**.
3. **Set up your Claude project** as in [How we work](#how-we-work-local-first-human-in-the-loop).
4. **Keep your fork in sync** before each step: **Sync fork → Update branch** on GitHub, then **Fetch origin** and **Pull origin** in GitHub Desktop.
5. **Work, tag and submit.** Tag each finished step `step-NN-done` and push it.

**Taking this bootcamp in a class?** Read the [Student Guide](docs/student-guide.md): the fifteen classes, what you build in each, the reading before each, and how classes are graded.

## Roadmap

| Step | What you build | Brick | Book | Hours | Instructions |
| --- | --- | --- | --- | --- | --- |
| [00](step-00-readiness-check/) | Readiness check: what you bring | | 2, 4 | 1 to 2 | Ready to build |
| [01](step-01-take-inventory/) | Map your worker onto the bricks and draw the boundaries | All | 2.3, 4, 32.1 | 5 to 8 | Ready to build |
| [02](step-02-the-eval-contract/) | One case format, one trace shape, a baseline and a regression gate in CI | Evals, traces | 24 | 8 to 12 | Ready to build |
| [03](step-03-the-observability-brick/) | Every run's spans in a store the company controls: redacted before export, sampled by rule, read per company, with SLOs, alerts and cost per company; the observability evals | Observability | 21.10, 22.8, 23.3, 24.7, 35.6 | 10 to 14 | Ready to build |
| [04](step-04-the-role-manifest/) | Role Contract as data, the manifest, the tenant envelope, one `authorize`; the `authorize` evals | Role, envelope | 2.6, 35.5 | 8 to 12 | Ready to build |
| [05](step-05-the-output-contract/) | One result schema per role, enforced through each runtime's own mechanism and validated before use; refusals, cut-off and free-text answers sent to a person; the output evals | Output contract | 25 | 10 to 14 | Ready to build |
| [06](step-06-tools-and-skills/) | One tool registry, two exposures; skills that travel; the tool-choice evals | Tools, skills | 16, 17 | 8 to 12 | Ready to build |
| [07](step-07-records-outside-the-runtime/) | KSoR, SSoR and the DSoR door outside the runtime; the no-other-door evals | Records | 4.2 to 4.7 | 8 to 12 | Ready to build |
| [08](step-08-the-memory-brick/) | Memory you own, released as a set; recall, leak and model-switch evals | Memory | 31.3, 36.2 | 10 to 14 | Ready to build |
| [09](step-09-evaluate-the-evaluator/) | Evaluate the evaluator: judge calibration, a red-team suite, seeded faults, floors as code, eval cost | Evals, traces | 24.5, 28.2, 36.4 | 8 to 12 | Ready to build |
| [10](step-10-the-runtime-port/) | The runtime port, and your runtime as the first adapter; the conformance evals | Runtime | 23.17, 27.5, 33 | 10 to 14 | Ready to build |
| [11](step-11-a-second-runtime/) | A second runtime from the other world, every suite on both | Runtime | 32.2, 32.5, 32.6 | 12 to 18 | Ready to build |
| [12](step-12-prove-and-choose/) | The same suites and drills on both; a runtime per company, with a canary watched by online evals | All | 32.3, 32.7, 35.4 | 12 to 16 | Ready to build |
| [13](step-13-assemble-a-second-worker/) | A second worker assembled from the bricks, with its own suites | All | 35, 37.6 | 14 to 20 | Ready to build |
| [14](step-14-workers-that-work-together/) | Workers that work together: a typed handoff between two workers on Queues and Workflows, idempotent receivers, a dead-letter queue with an owner, a hop limit and one trace across both | Handoff contract | 27.2 to 27.4, 34.2, 34.5, 34.6 | 12 to 16 | Ready to build |
| [15](step-15-work-with-another-companys-worker/) | Work with another company's worker over A2A: a partner contract, an outbound claim followed through every task state, a signed agent card with one skill, and nothing from a partner granting authority | Partner contract | 18.5, 18.6, 18.12, 23.18, 28.4, 28.6 | 12 to 16 | Ready to build |
| [16](step-16-reach-the-people-behind-the-worker/) | Reach the people behind the worker: a contact contract, one human gateway shaped on A2H (WhatsApp with an email fallback), approvals only as signed evidence bound to the exact action, an escalation ladder, and the human evals | Contact contract | 2.3, 10.4, 15.8, 23.9, 28.2, 28.6, 33.5, 34.6 | 12 to 16 | Ready to build |
| [17](step-17-earn-autonomy/) | Earn autonomy on a human-agent team: a roster, an autonomy ledger per task type read by `authorize`, promotion one rung at a time on evidence a named person accepts, demotion at once by rule, a verifier that can only block, daily caps and a weekly report; the autonomy evals | Autonomy ledger | 3.3, 7.1, 9.6, 36.8, 37.3 | 10 to 14 | Ready to build |
| [18](step-18-get-paid-and-pay-through-agents/) | Get paid and pay through agents: a commerce contract, one checkout protocol (ACP or UCP) for a customer's buying agent, a pay switch per company that fails closed, supplier payments only against a signed mandate with caps, the provider's signed events and daily reconciliation, all in test mode | Commerce contract | 28.3, 28.4, 34.6, 37.4, Lab 33 | 15 to 20 | Ready to build |
| [19](step-19-hand-it-over/) | Hand it over: a stop switch on every runtime, an evidence pack, a security and AI review, a runbook proved by a drill, a price per accepted outcome, and a handover test | Handover | 11.1, 28.6, 35.7, 37.4 | 10 to 14 | Ready to build |
| [20](step-20-discovery-to-adopted-outcome/) | From discovery to adopted outcome: two discovery conversations, a workflow and systems map, an outcome contract written first, a measured pilot, field failures turned into evals, and an executive readout (founders add a priced ask) | Outcome contract | 9.1, Automating Repeatable Processes | 10 to 14 (+2 to 3 for founders) | Ready to build |
| [21](step-21-prepare-for-pcsf-p/) | Prepare for PCSF-P: map the 31 objectives to your fork, revise weak ones, build a scorer, sit Mock A and Mock B against the readiness gate | Exam preparation | | 14 to 20 | Ready to build |

**How long it takes.** The hours are first estimates for a learner whose worker passes Step 00, including the **Learn first** reading and the practice questions; they haven't been measured on a cohort yet, so record your own in each step's `NOTES.md`. In total, expect about **200 to 295 hours** for steps 1 to 20 (about fourteen to twenty weeks at 15 hours a week), plus 14 to 20 hours for step 21.

### Milestones

| Milestone | Steps | You can show | Defence |
| --- | --- | --- | --- |
| 1. The bricks | 1 to 8 | Your worker's shared parts behind contracts, each with its own eval suite, on its original runtime | Step 8 |
| 2. Any runtime | 9 to 13 | An evaluator you have tested, the same worker proved on two runtimes, a runtime chosen per company, and a second worker assembled from the bricks | Step 13 |
| 3. Any client | 14 to 20 | Workers that hand work to each other and to another company's agent, workers that reach people on WhatsApp, earn autonomy one kind of task at a time, and take and make payments only against signed proof and an open pay switch, a worker handed over to a client who can stop, check and pay for it, and a pilot judged against an outcome contract | Step 18 (steps 19 and 20 are proved by people outside your team: the handover test and the executive readout) |

Step 21, after the milestones, prepares you for PCSF-P. It deploys nothing and has no defence. When you finish step 20, you can also gather five pieces of your evidence into one page for employers and clients, following [Your Graduate Portfolio](docs/graduate-portfolio.md). It is optional and isn't graded.

### How each step works

Each step folder has a `README.md` with Stockroom's ask, the book lessons to read first, what to build, **a brief** (the goal, the architecture, the rails, your design call and the work in order, with no prompts), the acceptance tests and evals, fourteen or fifteen ungraded practice questions in the PCSF-P style, and a submission checklist. You turn the brief into your own prompts and keep them in `PROMPTS.md` ([how](docs/writing-your-own-brief.md)). There is no starter or solution code: you write the code, with Claude, in your fork. Your notes go in `NOTES.md` in the step folder.

## Official documentation

- [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) · [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) · [OpenAI Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/)
- [Cloudflare Agents](https://developers.cloudflare.com/agents/) · [Durable Objects](https://developers.cloudflare.com/durable-objects/) · [Workflows](https://developers.cloudflare.com/workflows/) · [AI Gateway](https://developers.cloudflare.com/ai-gateway/)
- [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28) · [Agent Skills](https://agentskills.io/) · [Zod](https://zod.dev/) · [Neon](https://neon.com/docs) · [A2A specification](https://a2a-protocol.org/latest/specification/)

## The Panaversity programs

Four hands-on programs, and the Academy's Part II that joins two of them, follow *[The AI Agent Factory](https://agentfactory.panaversity.org/)*, each built in your own GitHub fork. Together they take you from managing AI Workers, to building them, to making them improve, to founding a company on them.

| Program | For | What you learn to do | Prepares for |
| --- | --- | --- | --- |
| [Put AI Workers to Work: The CCAO-F Bootcamp](https://github.com/panaversity/learn-ai-at-work) | Anyone, with no AI, coding or GitHub experience | Manage AI Workers: brief them, check their work, and sign before anything leaves the company | PCAO-F, then CCAO-F |
| [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](https://github.com/panaversity/learn-mcp) | Builders, after PCAO-F | Build multi-tenant remote MCP servers and apps for Claude and ChatGPT | PCDV-F, then CCDV-F |
| [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers) | Builders, after Part I | Build AI Workers that hold a role, improve from feedback and are sold by the work they do | PCDV-F, then CCDV-F |
| [The AI-Native Founders Academy: Build a Universal AI Application, Become a One-Person Unicorn](https://github.com/panaversity/learn-ai-native-startup) | Founders, alone or as a founding pair; needs no other program first | A structured venture-building academy for the AI Worker economy: take your own startup from idea to a company that runs without you | PCSF-F |
| **Build AI Workers from Bricks: Run Anywhere, Connect to Anyone (The AI-Native Founders Academy Part II)** (you are here) | Founders after the Academy, or builders after Part II (which follows Part I) | Take an AI Worker apart into bricks you own, run the same worker on a Claude runtime or an open one, proved with the same golden set, and hand it over to a client | PCSF-P |

The book's [Practise in a bootcamp](https://agentfactory.panaversity.org/how-to-use-this-book/#practise-in-a-bootcamp) says which one fits you. All four ask you to read [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/).

### Three tracks, one AI workforce business

Most AI courses teach you to build agents. *The AI Agent Factory* teaches you to build an AI workforce business, and three of these programs are its three tracks:

| Track | The outcome | Built on | Program |
| --- | --- | --- | --- |
| 1 | **Build what AI Workers use.** | MCP Apps on Cloudflare | [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](https://github.com/panaversity/learn-mcp) |
| 2 | **Build AI Workers for enterprises.** | Claude Managed Agents | [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers) |
| 3 | **Build your own AI-native services company.** | Cloudflare and Pi Durable | [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup) |

**Joining tracks 2 and 3:** this bootcamp, the Academy's Part II, shows that a worker built on Claude runtimes (track 2) and one built on an open stack (track 3) are mostly the same bricks, and teaches you to move a worker between them.

## License

[MIT](LICENSE)
