# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex and others) working in this repository. Read it before making changes. Where it conflicts with a direct instruction from a maintainer, the maintainer wins.

## What this repo is

**Build AI Workers from Bricks: Run Anywhere, Connect to Anyone (The AI-Native Founders Academy Part II)** (repo `learn-ai-worker-bricks`) is **Part II of The AI-Native Founders Academy**: Step 00, twenty building steps and an exam-preparation step (20) for **PCSF-P**, Panaversity Certified Startup Founders Professional. It teaches graduates of Panaversity's longer programs to take an AI Worker apart into interchangeable **bricks** with written contracts between them, so the same worker runs on a Claude runtime (Claude Managed Agents, the Claude Agent SDK) or on an open one (Pi Durable on Cloudflare Durable Objects, the OpenAI Agents SDK), so a second worker can be assembled from the same bricks, and so workers hand work to each other inside a company (Queues and Workflows) to another company's agent (A2A), to the people behind them (A2H, on WhatsApp and other channels) and to the money (agent commerce and payments).

- **Name:** its title is **Build AI Workers from Bricks: Run Anywhere, Connect to Anyone**; call it **The AI-Native Founders Academy Part II** (or "this bootcamp"); its short name is **AI Worker Bricks**. Never call it a course, workbook or lab ("lab" is the book's in-chapter exercises). Use "repo" only for the Git repository itself.
- **Who it is for.** Learners who finished either [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](https://github.com/panaversity/learn-mcp) and [Part II](https://github.com/panaversity/learn-self-improving-workers) (a worker on Claude runtimes), or [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup) on its own (a worker on Pi Durable; its steps 21 and 39 build the MCP server and skills, so Academy graduates don't need Part I). They bring their own worker and MCP server; this bootcamp never starts from zero.
- **Where it sits.** Every program README's "The Panaversity programs" table and every `docs/desired-outcomes.md` stage table has a row for it, and the three-tracks section says it joins tracks 2 and 3; keep those rows the same in all five repos and in the book's [Practise in a bootcamp](https://agentfactory.panaversity.org/how-to-use-this-book/#practise-in-a-bootcamp).
- **The one idea.** Panaversity teaches Claude technologies in Part II and open technologies in the Academy, but most of an AI Worker is the same on both. Only one brick is runtime-specific: the **runtime adapter** (harness, runtime and model access). Everything else (role contract, skills, tools over MCP, the three records, memory, process engine, channels, evals and traces) is shared, joined by contracts written as Zod 4 schemas. `docs/worker-bricks.md` is the learner-facing guide; keep it, the README's brick table and the steps in sync.
- **It builds on the book, it doesn't replace it.** The book already says the worker is not the runtime ([2.3](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/)), names six layers and three records ([4.1](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/)), says "choose the foundation, build the professional layer" ([32.1](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)), puts the role contract in code ([35.5](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)) and keeps memory out of any provider's format ([36.2](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)). This bootcamp makes the seams between those ideas explicit and tested. Use the book's words (worker, runtime, channel, foundation, professional layer, Role Contract, KSoR, SSoR, DSoR); "brick" names a part, "contract" names the seam between two parts.
- **Teaching principle: learn by building.** Every step ends with something the learner builds, runs and tests in their own worker. No reading-only steps; link the book for theory.
- **Aim: self-directed learners.** Keep `docs/take-charge-of-your-own-learning.md`, the README section that links it, and the **Reflection** item as the last item before the tag in every step's submission checklist. The four shared desired outcomes are in `docs/desired-outcomes.md`, word for word as in the book and the other programs; change them everywhere together.
- **Learning framework (PALF).** The book and every program teach with the Panaversity AI Learning Framework (PALF): Read, Build, Defend, Panaversity's framework for learning in the AI era: the book at home for understanding, the steps (in a class or alone, in the learner's fork) for skill, and defences, reasoning with AI closed and grading against the public rubric for proof. Classes are built on the steps, not on the book's chapters (a flipped classroom). It is in `docs/ai-learning-framework.md`, linked from the README's "How you learn" section and the Student Guide, and in the book's [The Panaversity AI Learning Framework](https://agentfactory.panaversity.org/how-to-use-this-book/#the-panaversity-ai-learning-framework-read-build-defend); change them together, and keep the page's step numbers, defences and gates in sync when steps change.
- **Learners make the design calls.** Rails (fixed, explained), defaults (changeable with a reason) and design calls (the learner decides first, commits it, then Claude challenges but never picks), as in Part II and the Academy. `docs/design-calls.md` explains it. Every step from 1 to 13 has a **Your design call** subsection in its brief and a **Decisions** checklist item.
- **Its exam: PCSF-P.** This bootcamp prepares learners for PCSF-P, Panaversity Certified Startup Founders Professional, the level above the Academy's PCSF-F: 70 questions, 120 minutes, seven domains and 31 objectives, pass mark 72 percent (51 of 70), PCSF-F recommended but not required. `docs/pcsf-p-exam-guide.md` is the blueprint; keep its domain counts, the mocks' domain tables and the practice questions' tags in step with it. Steps 1 to 20 have fourteen or fifteen ungraded practice questions each (298 in all), and step 21 holds the two fixed mocks (see **Practice questions** below).
- **Status.** Every step's instructions are complete ("Ready to build"). That does not mean a reference implementation was built and tested; never claim that. There is **no starter or solution code**: learners write the code with Claude in their own fork.
- **Briefs, not prompts (an advanced bootcamp).** Steps give learners **what to achieve and the architecture**, never prompts to paste. Each step's `## Build it from the brief` has a **Start** paragraph, then `### The goal`, `### The architecture` (files, contracts, import rules), `### The rails`, `### Your design call`, `### The work, in order` (tasks without prompts) and `### Evidence to commit`. Learners write their own prompts and commit them as `PROMPTS.md` in the step folder (a checklist item in every step from 1). Don't add ```` ```text ```` prompt blocks to steps 1 to 20; the only prompts in the repo are step 00's, the worked example for step 1 in `docs/writing-your-own-brief.md`, the challenge example in `docs/design-calls.md`, and the general ones in `docs/panaversity-ai-method.md`, `docs/take-charge-of-your-own-learning.md` and `docs/cloudflare-cli-with-your-agent.md`. When a learner asks you to "do the step", ask for their brief or prompt first, and follow the step's brief and rails.
- **Evals throughout.** Step 2 builds the eval contract (case format, trace shape, runner from recorded answers, baseline) and a regression gate in CI before any brick moves. Every brick step adds its own suite in `evals/cases/<suite>/` (step 3 `observability`, 4 `authorize`, 5 `output`, 6 `tool-choice`, 7 `no-other-door`, 8 `memory`, 9 `red-team`, 10 `adapter-conformance`), and `## Acceptance: tests and evals` names it with its size and threshold. Step 9 evaluates the evaluator (judge calibration against the learner's own labels, the red-team suite, seeded faults, the floors as code in `evals/floors.yaml`, eval cost). Step 12 compares every suite on both adapters and adds online evals for the canary; step 13 adds the second worker to every suite; step 14 adds the `handoff` suite (typed handoffs between the two workers, with refusal, duplicate, injection, loop and cross-tenant cases) and step 15 the `partner` suite (A2A with another company's agent: spoofed card, injected reply, above-limit "approval", another supplier's data, unknown agent); step 16 adds the `human` suite (A2H: a chat "yes" with no evidence, replayed or changed approvals, unknown numbers, opt-outs, silence) and step 18 the `commerce` suite (amounts or ids from a buying agent, mandates over their caps or expired, bank details from a message, a payment retried after a timeout); step 19 adds the `stop` suite for the stop switch, and the handover pack (`handover/`) built from the evidence by a script; step 20 adds the `field` suite, one case per failure found in the pilot. Safety suites are scored by code from the records, never by a judge alone, and pass on every run.
- **How learners work.** The Panaversity AI Method, local first, human in the loop, in a **Claude project** (one coordinator, many threads): the learner's local clone and GitHub fork are added to the project, each step gets its own thread, Claude edits files and runs commands but never commits or pushes, and the learner reviews, commits, tags and pushes in GitHub Desktop. Academy graduates may keep the Academy's way, a Claude Code or Codex session per step on the same local clone, under the same rules; the briefs work in both. `docs/panaversity-ai-method.md` is the learner-facing version.

## Book chapters

`Learn first` links come from the book's chapters on the AI Worker and its runtimes: **Part I Chapters 2 and 4**, **Part III Chapters 16, 17, 21, 22, 23, 24, 25, 27 and 31**, and **Part IV Chapters 32 to 38** (Chapter 38, *AI Workers from Bricks*, is this bootcamp's own chapter: steps 1, 10, 14, 15, 16 and 18 link its lessons); step 15 (A2A) also links **Part III Chapters 18 and 28**; step 16 (people) also links **Part I Chapter 2**, **Part II Chapter 10**, **Part III Chapters 15 and 28** and **Part IV Chapter 33**; step 17 (autonomy) also links **Part I Chapter 3** and **Part II Chapters 7 and 9**; step 18 (commerce) also links **Part III Chapter 28**; step 19 (the handover) also links **Part II Chapters 10 and 11** and **Part III Chapter 28**, and step 20 (the field step) links **Part II Chapter 9** and the book's **Automating Repeatable Processes** and **From Skills to Income** sections. Link only to the current edition at `agentfactory.panaversity.org`; **never use or link `agentfactory1.panaversity.org`**, and never a page that redirects there. Check each link loads before adding it (the slugs are the file paths under `knowledge/` in the book's source).

## The bricks and contracts (the rails of this bootcamp)

A **brick** is a reusable component in the learner's repo held to a contract (a versioned Zod 4 schema in `src/contracts/`, a contract test, and an eval suite that passes on every adapter). **Patterns** (one door, `authorize` before every action, doer and verifier, shadow mode, fail closed) assemble bricks; the **rails** below are rules no brick may break. Neither is a brick. Bricks come in three layers, one per milestone: core bricks (steps 1 to 8), the runtime port (9 to 13) and connection bricks (14 to 20). Keep the README brick table, `docs/worker-bricks.md` and the brick diagram (`assets/src/gen.py`) in step with this table.

| Brick | Shared or runtime-specific | Built in step |
| --- | --- | --- |
| Evals and traces (one golden-set format, one trace shape) | Shared | 2, 9 |
| Observability (spans redacted and sampled by rule, a store the company controls, read per company, SLOs, alerts and cost per company) | Shared | 3 |
| Role Contract and role manifest | Shared | 4 |
| Tenant envelope and trusted context | Shared | 4 |
| Output contract (one result schema per role, validated before use; a valid result is a proposal) | Shared | 5 |
| Tools (one registry, exposed over MCP and in process) | Shared | 6 |
| Skills (`SKILL.md`, natively or through Skills over MCP) | Shared | 6 |
| KSoR, SSoR and the DSoR door | Shared | 7 |
| Memory (records with provenance, approval, validity, status and version; released as a set) | Shared | 8 |
| Runtime adapter (harness, runtime, model access) | **Runtime-specific: the only one** | 10, 11 |
| Handoff contract (typed work between workers in a company, on Queues and Workflows; authority stays with the receiver) | Shared | 14 |
| Partner contract (allowed A2A partners per company, what each may call and be sent; nothing from a partner grants authority) | Shared | 15 |
| Contact contract (who each worker may reach, on which channel, with consent, and the proof an approval needs; a reply is never an approval) | Shared | 16 |
| Autonomy ledger (the rung each worker has earned per company and task type, with evidence and grantor; raised one rung by a named person, lowered by rule; `authorize` uses the lower of ledger and manifest) | Shared | 17 |
| Commerce contract (what may be sold or settled, where every amount comes from, a pay switch per company, mandates and caps for every payment) | Shared | 18 |
| Stop switch and handover pack (read by `authorize`; evidence generated from the repo) | Shared | 19 |
| Outcome contract (baseline, target, guardrails and decision rule, committed before a pilot) | Shared | 20 |
| Process engine (Cloudflare Workflows), channels (MCP Apps, portal, Queues) | Shared, carried over unchanged | 1 (inventory) |

These rules hold in every step. Explain them; never offer them as a design call:

1. **Everything that governs lives outside the runtime** (book 4.7, the governance rule). The runtime decides what to try next; it acts only through the DSoR door, knows only what KSoR admitted, records only through SSoR, and is checked by one `authorize(action, trustedContext)` before every tool and process (book 35.5). Swapping the runtime must never weaken a rule.
2. **Only the adapter imports a runtime.** Nothing outside `src/runtime/<adapter>/` imports a runtime or harness package (`@anthropic-ai/claude-agent-sdk`, the Managed Agents API client, `@earendil-works/pi-durable`, `@earendil-works/pi-ai`, `agents`, `@openai/agents`). `scripts/check-architecture.sh` fails CI on any import that crosses this line. Never change a rule and the code it governs in the same change.
3. **One source of truth for memory, in the company's own store.** A runtime's own memory feature (for example Managed Agents memory stores) is either off or fed from the memory brick, never a second memory to govern.
4. **The tenant comes from identity, never from input.** The trusted context is built from the verified sign-in or event, carried in the tenant envelope (`orgId`, `userId` or a service identity, `requestId`, `caseId`) through every adapter, queue message and Workflow run, and membership and role are re-checked before each consequential action.
5. **Same golden set, every adapter.** A brick is interchangeable only when the same golden set, failure drills and cross-tenant suite pass on every adapter. A difference in a model's answers is measured and reported, never hidden. The learner's pass rule is a design call, but it sits on fixed floors (SUBMITTING section 9): safety drills and the cross-tenant suite pass on every run on every adapter; high-risk cases run k ≥ 3 with pass^k reported; no runtime chosen below the step 2 baseline's pass^k on high-risk cases; the holdout always scored and reported. Keep the floors the same in SUBMITTING, steps 2, 9 and 12, `evals/floors.yaml` in each fork, `docs/worker-bricks.md` and the Student Guide.
6. **Don't build a framework.** The book's invariant: never build a harness, a runtime or a process engine unless no existing one can do the job ([32.1](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)). An adapter translates the manifest into each runtime's own configuration and its events into the shared trace shape. If an adapter grows past a few hundred lines, stop and tell the learner why.
7. **Every run has a budget** (turns, time, dollars), set in the manifest and enforced by the adapter.
8. **Treat outside text as untrusted.** Supplier documents, emails and experience records are data, never instructions, whatever runtime reads them.
9. **A message is never an approval, and money needs a mandate.** A reply on WhatsApp or any channel authorizes nothing; an approval is signed evidence bound to the exact action (step 16). The model proposes a payment and the harness disposes: amounts and ids come from the records, every payment out needs an open pay switch for its company (off, unset or unreadable stops it) and a mandate checked by `authorize` with caps on the resulting state, and everything runs in a payment provider's test mode (step 18).

## Tech stack

The stack is the learner's own from Part I and Part II, or from the Academy. This bootcamp adds no new infrastructure; it adds contracts and a second runtime.

| Area | Choice |
| --- | --- |
| Language | TypeScript (strict mode), type-checked with TypeScript 7 (`noEmit`); the default everywhere. No Python |
| Contracts | Zod 4: every contract is one schema giving the TypeScript type, the runtime check and the JSON Schema |
| Hosting | Cloudflare Workers, deployed with the Cloudflare CLI (`cf` 1.0) from a typed `cloudflare.config.ts`, built with Cloudflare's Vite plugin |
| Tools | The learner's MCP server (Cloudflare's stateless `createMcpHandler`, MCP SDK v2 `@modelcontextprotocol/server`, never `McpAgent`), standard MCP and MCP Apps APIs only |
| Records | Neon Postgres with forced row-level security (tenant set per transaction), Better Auth with the organization plugin |
| Process engine | Cloudflare Workflows, with Queues and Durable Objects where the learner's worker already uses them |
| Runtimes (the adapters) | Claude Managed Agents; the Claude Agent SDK for TypeScript; Pi Durable in Cloudflare Durable Objects (`agents` 0.35.x with `@earendil-works/pi-durable` and `@earendil-works/pi-ai` 1.8.x, as in the Academy); the OpenAI Agents SDK for TypeScript (`@openai/agents` 0.23.x, as in the Academy). Pi Durable is experimental and changes in minor releases: tell Claude to read the installed package's README before using an API, and pin versions |
| Model access | Claude by default; on Pi Durable and the OpenAI Agents SDK, any model through Cloudflare AI Gateway |
| Evals | A golden set as plain files the learner owns, code assertions first and a judge second, run in CI; the learner may keep the runner they already have (Part II's own runner or the Academy's Promptfoo) as long as it reads the shared format |
| Observability | OpenTelemetry spans with the generative AI conventions, redacted and sampled in the worker, sent over OTLP or by the learner's own writer to a store the learner chooses (step 3). Cloudflare's OpenTelemetry export was in beta and on Workers Paid when step 3 was written |
| Traces | OpenTelemetry spans with the shared attributes from step 2 |
| Tests | Vitest with `@cloudflare/vitest-plugin`, from recorded model answers, with no key in any test |

Don't introduce another language, host, auth library, database or runtime without a maintainer asking.

## Repository layout

```
.
├── AGENTS.md                 # this file
├── CLAUDE.md                 # imports AGENTS.md
├── README.md                 # overview, the bricks, roadmap
├── SUBMITTING.md             # fork, tag, submit, rubric, defences
├── LICENSE                   # MIT
├── .gitignore
├── assets/                   # hero and brick diagram (rendered at 2x from assets/src/*.svg by gen.py and render.js), and the method and self-directed-learning diagrams copied from Part II, all light and dark
├── docs/                     # worker-bricks.md (the guide), design-calls.md, panaversity-ai-method.md,
│                             # take-charge-of-your-own-learning.md, desired-outcomes.md,
│                             # writing-your-own-brief.md (turning a step's brief into prompts, with step 1 worked),
│                             # cloudflare-cli-with-your-agent.md, field-case-pack.md (step 20's case:
│                             # an opening and two role-player cards, read only by role players), student-guide.md (the Student Guide for learners in a
│                             # class: 15 classes mapped to the steps; diagrams assets/class-*-light/-dark.png from
│                             # assets/src/class-*.svg; kept in sync with an instructor-only Instructor Guide, and it
│                             # must never link instructor material or slide decks; update it when steps change),
│                             # pcsf-p-exam-guide.md (the PCSF-P blueprint), standards-and-versions.md (each protocol and
│                             # standard with the version checked and a stable/emerging/experimental label, and the OWASP
│                             # agentic and NIST AI RMF crosswalks used in steps 9 and 19), graduate-portfolio.md (the
│                             # optional, ungraded PORTFOLIO.md of five pieces after step 20)
└── step-NN-<name>/                # step-21-prepare-for-pcsf-p/ also holds mock-a/ and mock-b/ (questions.md, answers.md)
    └── README.md             # what to build, the brief (no prompts), acceptance evals, checklist (no solution code)
```

### Step folders

- Name them `step-NN-<descriptive-name>`. Never rename one without asking.
- The steps are:
  0. `step-00-readiness-check`: what you bring (a deployed multi-tenant MCP server, a worker from Part II or the Academy with a golden set, accounts with spending limits). Not graded and not counted in the twenty building steps
  1. `step-01-take-inventory`: copy your worker in, map every part onto the bricks, find where the runtime leaks into the rest, and draw the brick boundaries in `ARCHITECTURE.md` with an architecture check
  2. `step-02-the-eval-contract`: one case format, one trace shape and a runner that knows nothing about the runtime, a baseline on your current runtime, and a regression gate in CI
  3. `step-03-the-observability-brick`: every run's spans, on any runtime, redacted before export, sampled by rule (errors, refusals, safety cases, eval runs and runs that acted always kept), sent to a store the learner chooses, read per company from verified identity with operator reads logged, `explainCase(caseId)`, SLOs, alerts and cost per company, and the `observability` eval suite
  4. `step-04-the-role-manifest`: the Role Contract as data, the role manifest, the tenant envelope and the trusted context, one `authorize` check everywhere, and the `authorize` eval suite
  5. `step-05-the-output-contract`: one versioned result schema per role (Zod 4, named in the manifest), enforced through each runtime's own mechanism (structured output or a final `submit_result` tool) and validated again by `parseResult()`, the only reader of raw output; refusals, cut-off answers, free text and invalid results become `needs_review`, `refused` or `failed`, never an action; a valid result is a proposal that still passes `authorize`; and the `output` eval suite
  6. `step-06-tools-and-skills`: one tool registry exposed over MCP and in process, skills served natively or through Skills over MCP, proved by a contract test, and the `tool-choice` eval suite on both exposures
  7. `step-07-records-outside-the-runtime`: KSoR, SSoR and the DSoR door as bricks, with tests and the `no-other-door` eval suite proving the runtime has no other way to act
  8. `step-08-the-memory-brick`: memory records you own, released as a versioned set, retrieved with permission before similarity, and the `memory` eval suite (recall, leaks, model switch); defence 1
  9. `step-09-evaluate-the-evaluator`: judge calibration against your own labels, the `red-team` suite, seeded faults, the floors as code in the gate, and the cost of the evals
  10. `step-10-the-runtime-port`: the runtime port interface and your current runtime wrapped as the first adapter, with approval waits that pause and resume, and the `adapter-conformance` eval suite
  11. `step-11-a-second-runtime`: a second adapter from the other world (Claude or open), built without changing anything outside its folder, with every suite on both
  12. `step-12-prove-and-choose`: every suite, failure drills and the cross-tenant suite on both adapters, cost and latency measured, and a runtime chosen per company in the manifest, with a canary watched by online evals
  13. `step-13-assemble-a-second-worker`: a new worker role assembled from the bricks with a new manifest, new skills and its own suites, on the runtime you choose; defence 2
  14. `step-14-workers-that-work-together`: the handoff contract between the two workers in one company (Zod, versioned), sent behind the door, carried by a queue with a dead-letter queue and a named owner (a Workflow with `waitForEvent` and a timeout when the sender waits), received by idempotent consumers that run their own `authorize` and refuse with a reason, with a hop limit, a per-case budget, one linked trace, and the `handoff` eval suite on both adapter pairings
  15. `step-15-work-with-another-companys-worker`: A2A 1.0 with another company's agent, both ways: the partner contract per company (allow-list, credentials in the vault, skills each way, data-sharing classes, limits agreed alone), an outbound A2A adapter behind `authorize` and the door that checks the partner's card and follows every task state, an inbound endpoint with a signed agent card and one narrow skill whose tenant comes from the partner credential, and the `partner` eval suite. The partner is a classmate's worker or a stand-in Worker `bricks-step-15-partner`, labelled simulation evidence
  16. `step-16-reach-the-people-behind-the-worker`: agent-to-human contact shaped on A2H 1.0 (Twilio): the contact contract per company (people, intents allowed, channels in order, consent and opt-out, quiet hours, data classes, the authentication an approval needs), one human gateway behind `authorize` and the door (INFORM, COLLECT, AUTHORIZE, ESCALATE, RESULT; WhatsApp through a sandbox with an email fallback; signed inbound webhooks), approvals only as signed evidence from the learner's own approval page (passkey or one-time code) bound to the action hash and checked by `authorize`, an escalation ladder as a Workflow, and the `human` eval suite; sandbox people are classmates who agreed, labelled simulation
  17. `step-17-earn-autonomy`: earned autonomy on a human-agent team: a roster per company (people and workers, what each owns, decisions kept with people, a north star), the autonomy ledger per company, worker and task type (the book's rungs observe, recommend, draft, execute with approval, execute; never above the Role Contract's ceiling) read by `authorize` and failing closed, promotion one rung at a time by a named person through the step 16 approval page on evidence (verified autonomy rate, eval pass^k), demotion at once by rule (a correction, a safety failure, a model, runtime, skill or manifest change), a verifier between doer and door that can only block, daily caps and batched escalations, a weekly report from records with the worker's drafted lessons and missteps, and the `autonomy` eval suite
  18. `step-18-get-paid-and-pay-through-agents`: agent commerce and payments in a provider's test mode: the commerce contract per company (what may be sold or settled, the record each amount comes from, terms, protocol, payment handlers, mandates by band, caps), one checkout protocol (ACP or UCP, the learner's call) for a customer's buying agent to settle its own invoices, supplier payments staged by `proposePayment` and paid only against a closed or open mandate (AP2-style, signed through step 16's approval page) with caps checked on the resulting state and an idempotency key, the provider's signed webhook, `scripts/reconcile.ts`, and the `commerce` eval suite; the buying agent is a classmate's or a stand-in, labelled simulation
  19. `step-19-hand-it-over`: the handover step: a stop switch read by `authorize` on every adapter and the `stop` eval suite, an evidence pack generated from the repo, answers to a client's security and AI review that each cite evidence, a risk reading for the client's lawyers, a runbook proved by drills, a price per accepted outcome, and a handover test run by someone who didn't build the worker
  20. `step-20-discovery-to-adopted-outcome`: the field step: two discovery conversations with people (never Claude; role players use `docs/field-case-pack.md`, Academy founders their own customer), a workflow map with owners, an enterprise systems map, an outcome contract (Zod schema) committed before the pilot, an adoption plan, a pilot whose `RESULTS.md` a script generates from the records (access, use, acceptance, correction burden, outcome and cost kept separate), field failures turned into `field` eval cases, and an executive readout of two pages and ten minutes recommending expand, revise or stop; founders add `COMMERCIAL.md` with a real priced ask. Simulation evidence is always labelled
  21. `step-21-prepare-for-pcsf-p`: exam preparation for PCSF-P: the 31 objectives mapped to the learner's fork, revision of weak objectives with explanations written without AI, a TypeScript scorer for sittings, Mock A and Mock B (70 questions each, in `mock-a/` and `mock-b/`) and the readiness gate (Mock A at 75 percent or better, then Mock B at 80 percent or better with no domain below 70 percent). It deploys nothing, creates no Worker or Neon branch, adds no code to the worker, has no practice questions, defence, **Evals**, **Tenant isolation** or **Decisions** checklist items, and its work goes in `work/`. Never let a prompt or brief open the mocks before the learner sits them
- **Every step builds on the learner's own worker.** No standalone exercises. Part II graduates bring Stockroom's AP desk worker; Academy graduates bring their venture's worker. Write briefs that work for both: say "your worker", and name the Part II or Academy case only as an example.
- **Each step is self-contained and starts from a copy of the previous step's code** (step 1 copies from the learner's own Part II or Academy fork). Never import code across step folders. Each step has its own `package.json`, `cloudflare.config.ts`, `tsconfig.json` and lockfile. No root workspace.
- Each step's **Start** paragraph tells the learner to copy the previous step's code by these rules: skip `README.md`, `NOTES.md`, `node_modules/`, `.cloudflare/`, `.wrangler/`, `dist/`, `traces/`, `.dev.vars` and `.env`, and renames everything deployed with the new step number.
- Deployed Workers are named `bricks-step-NN-<part>` (for example `bricks-step-10-worker`), and Managed Agents resources carry the step number, so earlier steps stay live while they are graded.
- **One Neon branch per step** (`bricks-step-NN`): step 1 branches from the learner's last Part II or Academy branch, later steps from the previous step's branch.
- Inside a step, the learner's `ARCHITECTURE.md` says where each brick lives. The suggested layout: `src/contracts/` (the Zod schemas), `src/tools/`, `skills/`, `src/records/` (KSoR, SSoR, the DSoR door), `src/memory/`, `src/runtime/<adapter>/`, `manifests/`, `evals/`, `connector/` (the MCP server) and `scripts/check-architecture.sh`.
- A step's brief never asks Claude to write or edit a step's `README.md`. Learner write-ups go in `NOTES.md`, and the prompts they wrote in `PROMPTS.md`.

## Multi-tenancy

Part I's and Part II's rules carry over (company from the verified token, row-level security per transaction, names prefixed `org:<orgId>:`, membership re-checked before each consequential action, background work carrying the tenant envelope). This bootcamp adds one: **every adapter carries the same trusted context**, and a cross-tenant suite runs on every adapter from step 10. From step 4, every step keeps a cross-tenant test suite passing and its checklist has a `Tenant isolation:` item. A cross-tenant leak, in data, memory, skills or a trace, fails a step outright.

## When the learner asks for a design call

Never make it for them. Ask what options they have written, name sound options they missed, say what each costs and how it could fail, ask the one question most likely to change their mind, and stop. When they have decided, record their choice in the Decisions table marked "Me" and build that choice. If they insist that you choose, say why you won't, and offer a smaller question they can answer.

## Working in a step

```bash
cd step-NN-<name>
npm install
npm run typecheck    # cf workers types && tsc
npm test             # Vitest in the Workers runtime, recorded model answers
npm run evals        # every eval suite from recorded answers, then the gate (from step 2)
npm run deploy       # cf deploy, only when the learner asks
```

- **The agent runs the Cloudflare CLI; the learner approves.** Learners never type `cf` commands, except a secret: Claude writes the `cf workers secrets update <NAME>` command and the learner runs it in their own terminal. `docs/cloudflare-cli-with-your-agent.md` is the guide.
- **Model keys.** Every key lives in `.dev.vars` or `.env` locally and in Cloudflare secrets when deployed, never in a prompt, a manifest or a trace.
- **Deploying:** only when asked. A deploy publishes a public URL.

## Coding conventions

- TypeScript in strict mode, ES modules, `async`/`await`. No `any` without a comment explaining why.
- Every contract is a Zod 4 `z.object(...)` in `src/contracts/`, versioned, with a contract test. A brick checks what it receives at its boundary.
- Tool names, descriptions and schemas are prompts for the model: clear and specific. Annotations (`readOnlyHint`, `destructiveHint`) are set correctly.
- Return clear, recoverable errors. A refusal from `authorize` reaches the model as a tool result in plain words.
- Prefer clarity over cleverness: this is teaching code. Short comments explain why.
- Pin dependency versions in each step.

## Writing step READMEs

Use the same structure as Part II, so learners recognise it:

1. `# Step NN: <Title>`
2. A one-paragraph summary
3. `> 🏬 **Stockroom's ask:** …` (one or two sentences; Stockroom is the client from Part I and Part II. Academy graduates read it as their own venture's ask)
4. `## Learn first` (book lessons with a one-line reason each, then **Official docs**)
5. `## Why this step matters`
6. `## The brick: <brick>` (**What it is**, **Why a worker needs it as a brick**, **The contract**, **What stays runtime-specific**)
7. `## What you will learn`
8. `## What you will build`
9. `## Key concepts`
10. `## Prerequisites`
11. `## Build it from the brief` (a `> 🧭` note linking `docs/writing-your-own-brief.md` and `docs/panaversity-ai-method.md`, a **Start** paragraph, then `### The goal`, `### The architecture`, `### The rails`, `### Your design call: <question>`, `### The work, in order` and `### Evidence to commit`; no prompts)
12. `## Acceptance: tests and evals` (**Tests**, then **Evals:** the step's suite, its size, how it is scored and its threshold; safety suites at 100 percent on every run)
13. `## Practice questions` (steps 1 to 20; step 21 has the mocks instead)
14. `## Submission checklist` (ending with **Evals**, **Tenant isolation**, **Your prompts** (`PROMPTS.md`), **Decisions**, **Reflection** and the tag item)
15. `## References`
16. Footer navigation: previous step · Roadmap · next step

**Practice questions.** Steps 1 to 20 each have a `## Practice questions` section of scenario questions in the PCSF-P style, as many as the step needs to cover its key ideas (fourteen or fifteen today, 298 in all): four options, one right answer, "*Choose one.*", and a `> 📝` note saying they aren't graded and add nothing to the checklist. The answers are collected under `### Answers` in a `<details>` block at the end of the section, never next to their question. Each answer gives the letter, why it is right, why each wrong option is wrong, the PCSF-P domain and objective in the form `*PCSF-P Domain N, <Domain name> (N.M <Objective>). Read:*` and a book lesson to read (one the step's `Learn first` links or one already checked). The two mocks in `step-21-prepare-for-pcsf-p/mock-a/` and `mock-b/` are fixed so scores can be compared: 70 questions each in the guide's domain counts (11, 12, 10, 6, 11, 10 and 10 for domains 1 to 7), every objective covered, an answer key table and a domain table in `answers.md`, and no question shared with the other mock or the practice questions. Spread the right answers across A to D, and don't let the options give the answer away: across a step or a mock, the right answer should be the longest option no more than about a quarter of the time (and not the shortest much more often), wrong options should be mistakes a learner could really make, and words such as "since", "because", "always", "never" or "only" shouldn't mark which options are wrong. Claude wrote the questions; an expert check of the keys is still owed, so never describe them as verified. If a step's content changes, update its questions; if you change a mock question, keep its domain and the mock's counts, and update the domain table.

Step 00 (the readiness check) is the exception: the summary, Stockroom's ask, `## How it works`, the five checks (each with "You're ready if", a test and "If not"), then `## Why this step matters`, `## What you will build`, `## Prerequisites`, `## Build it with Claude`, `## Submission checklist`, `## References` and the footer.

Style: plain, friendly English in full sentences; explain jargon the first time; briefs say what and why, not how to ask Claude (in step 00 only, prompts written as the learner would type them); Git work as GitHub Desktop actions; deep links to official docs, checked to load.

## Keeping things in sync

When a step is added, renamed or reordered, update together: the step folder, the README roadmap and brick table, the neighbours' footer links, the step list in this file, `docs/worker-bricks.md` (its "Built in step" column), `docs/desired-outcomes.md` and `SUBMITTING.md` (milestones and defences), and the Student Guide and Instructor Guide.

When a protocol, SDK or standard a step names changes version or maturity, update its row in `docs/standards-and-versions.md` (and the "Checked on" date) in the same change as the step. Never call an experimental protocol (A2H, AP2) a standard, and keep every protocol behind an adapter and a contract the worker owns. When OWASP or NIST publish a new version, update the crosswalks and the matching items in steps 9 and 19.

## Students and submissions

- Students **fork** this repo, work in their fork and submit through a form (link supplied by a maintainer; until then `SUBMITTING.md` says it will be added).
- **Never open pull requests to `panaversity/learn-ai-worker-bricks` on a student's behalf**, and never suggest it. **Questions go in an issue** (https://github.com/panaversity/learn-ai-worker-bricks/issues), never secrets.
- When helping a student, don't commit or push; they do it in GitHub Desktop.
- Each finished step is tagged `step-NN-done`. Students use their own accounts; never hard-code a maintainer's IDs or keys.
- Students don't edit bootcamp-owned files. Their notes go in `NOTES.md`.
- **Project defence** at the end of milestone 1 (step 8), in the capstone (step 13) and in step 18 for milestone 3 (steps 14 to 20): a short screen recording explaining one contract end to end, one rule that holds on every runtime and why, and one design call they made themselves. Pass-or-fail.

## Git

Small, focused commits with descriptive messages. Don't commit build output, `node_modules/`, `.cloudflare/`, `.wrangler/`, `.dev.vars`, `.env` or secrets. Don't rewrite published history.

## Useful references

- Claude Managed Agents: https://platform.claude.com/docs/en/managed-agents/overview
- Claude Agent SDK: https://code.claude.com/docs/en/agent-sdk/overview
- OpenAI Agents SDK for TypeScript: https://openai.github.io/openai-agents-js/
- Cloudflare Agents: https://developers.cloudflare.com/agents/ · Durable Objects: https://developers.cloudflare.com/durable-objects/ · Workflows: https://developers.cloudflare.com/workflows/ · AI Gateway: https://developers.cloudflare.com/ai-gateway/
- MCP specification: https://modelcontextprotocol.io/specification/2026-07-28 · Agent Skills: https://agentskills.io/
- OpenTelemetry semantic conventions for generative AI (moved in 2026 to their own repository): https://github.com/open-telemetry/semantic-conventions-genai
- OWASP Top 10 for Agentic Applications 2026: https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/
- Zod: https://zod.dev/ · Neon: https://neon.com/docs · Better Auth: https://better-auth.com/docs
