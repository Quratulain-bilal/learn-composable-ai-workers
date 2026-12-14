# Worker Bricks: One Ambient AI Worker, Any Runtime

This guide is the idea behind the whole bootcamp. Read it once before step 1, and come back to it whenever a step asks where something belongs.

## The idea in one paragraph

An ambient AI Worker is mostly the same whoever runs its loop. Its job description, its standing duties, the events that wake it, its tools, its know-how, its records, its inbox, its memory and the tests that prove it works belong to the company, not to Anthropic, OpenAI or an open-source project. Part II already made the model swappable with the **model port**. Only one part is still tied to a vendor: the **runtime adapter**, the code that hands the worker to a harness (Pi Durable, the OpenAI Agents SDK, the Claude Agent SDK, Claude Managed Agents), lets it sleep and be woken, and turns what the harness does back into the company's records. Build the rest as **bricks** with written **contracts** between them, and you can swap the runtime, or assemble a second worker for another industry from the same bricks, without rewriting anything else.

> **Build the bricks once. Swap the runtime. Prove it with the same reference day.**

**The vision.** *Give every ambient AI worker its own computer, browser, identity, memory, tools and responsibilities bricks, while retaining the freedom to choose its intelligence.* Part II gave the worker each of them on one runtime; here each is held to a contract. Responsibilities are the duty registry and identity the identity brick (step 8), the browser and the computer the equipment contracts (step 9), memory step 10, tools step 6; the freedom to choose its intelligence is the model port and the runtime port (steps 12 to 14). What the market's ambient products have that these bricks don't is in [Bricks we haven't built](bricks-not-built.md).

## Why the contracts matter more for an ambient worker

A worker you talk to has a person watching every turn. An ambient worker acts on an event nobody saw: a supplier's demand at 08:00, a payroll date, a partner's agent asking for a confirmation. Nobody is there to notice that a rule lived only in a prompt, so every contract has to hold on its own.

- **Another company's agent.** When Metro Flour's agent sends a request over A2A (step 17), the request is an *event*: it enters through event intake, is deduplicated, is checked against the duty registry and the partner contract, and wakes the worker. A long A2A task that needs a person waits in the inbox across wakes. Nothing the partner says, "approved" included, grants authority.
- **Money.** When the worker proposes paying Metro Flour (step 19), the amount and payee come from the business record, the mandate is bound to the record's revision, the cap is checked on the payday balance, and a new bank event voids the mandate. The model proposes; the harness disposes.

## Where this comes from in the book

None of this is new to the book. Chapter 38, *Ambient AI Workers*, makes the worker ambient, Chapter 39, *Model-Independent AI Workers*, keeps it through a change of model (both drafted, published with Chapter 40), and Chapter 40, *Composable AI Workers*, explains this bootcamp's idea in one place. This bootcamp makes the seams between those ideas explicit and testable.

| The book says | Where | What it becomes here |
| --- | --- | --- |
| The worker is the role, the runtime is the replaceable harness, the channel is how people reach it | [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/) | The runtime adapter is the only runtime-specific brick |
| Six layers, six verbs: channels connect, runtime executes, memory remembers, KSoR knows, SSoR tracks, DSoR acts | [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/) | Each layer is one or more bricks |
| Governance lives outside the runtime | [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/) | Rail 1: swapping the runtime never weakens a rule |
| Choose the foundation, build the professional layer | [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/) | The adapter is thin; you never build a harness |
| The role contract is data, checked in code before every action | [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/) | The role manifest and `authorize` (step 4) |
| Memory lives in the company's store, not a provider's format | [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/) | The memory brick (step 10) |
| A worker that wakes on duties and events, keeps a business record and an inbox, and interrupts only when it must | [Chapter 38, *Ambient AI Workers*](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/overview/) | The duty registry, event intake and inbox bricks (step 8) |
| Keep the worker, change the model: policy, then capability, then cost | [Chapter 39, *Model-Independent AI Workers*](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/overview/) | The model port brick (step 12) |
| An ambient worker made of bricks, one runtime port, and the bricks that connect it to other workers, partners' agents, a browser, people and payments | [Chapter 40 Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/) | This bootcamp, step by step: the chapter explains the bricks, and the steps build and prove them |

## The bricks

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-worker-bricks-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-worker-bricks-light.png">
  <img src="../assets/diagram-worker-bricks-light.png" alt="One ambient worker from bricks, in four layers. On top, the connection bricks for how the worker meets the world (steps 15 to 21): the factory for another industry, handoff to other workers, partner for other companies' agents over A2A, the autonomy ledger, commerce for money, stop switch and handover for the client, and the outcome contract for the field. Below them, the ambient bricks Part II added (steps 8 and 9): duty registry, event intake, business record, identity, inbox and contact, and the worker's own browser and computer. Below those, the core bricks: Role Contract and manifest, tenant envelope, output contract, tools, skills, KSoR, SSoR, the DSoR door and authorize() before every action, memory, evals and traces, and observability. Below a dashed line, the runtime port (swap only the adapter): the model port, which stays fixed, and the adapters Pi Durable, Claude Agent SDK, Claude Managed Agents and OpenAI Agents SDK, each woken by alarms, schedules and queues kept outside it. The studs are the contract: a versioned Zod schema, a contract test and an eval suite that passes on every adapter." width="100%">
</picture>

**What counts as a brick.** A brick is a reusable component in your repo, held to a contract: a versioned Zod 4 schema in `src/contracts/`, a contract test, and an eval suite that passes on every runtime adapter. The contract is the brick's studs; it's what lets the brick snap into a second worker or sit on a second runtime unchanged. **Patterns** (one door, `authorize` before every action, dedupe before any model call, reload the business record before acting, doer and verifier, shadow mode, fail closed) are how you assemble bricks, and the **rules** below are the baseplate no brick may break. Neither is a brick.

The bricks come in **four layers** over three milestones: **core bricks** (steps 1 to 7, what any worker is), **ambient bricks** (steps 8 and 9, what makes it wake, act as itself, wait and interrupt well, and use its own browser and computer; milestone 1 ends here), **the runtime port** (steps 10 to 14, memory, a tested evaluator, the model port and the one part you swap, milestone 2), and **connection bricks** (steps 15 to 21, how the worker meets another industry, other workers, other companies' agents, money, the client who buys it and the field, milestone 3).

| Brick | What it is | Shared or runtime-specific | Built in step |
| --- | --- | --- | --- |
| **Evals and traces** | One case format and one trace shape read by any runner, with Part II's reference day, quiet days and answer key as the golden set, a regression gate in CI, a suite for every brick, and a judge checked against your own labels | Shared | 2, 12, and a suite in every step |
| **Observability** | Every duty run's and every wake's spans, on any runtime, redacted before export, sampled by rule, sent to a store the company controls and read per company, with SLOs, alerts and cost per company; a trace is evidence, never authority | Shared | 3 |
| **Role Contract and manifest** | The worker's job as data: what it may do, its limits, approvals, data class and budget; the manifest adds which duties, skills, memory set, model policy and runtime adapter assemble it | Shared | 4 |
| **Tenant envelope** | Who the work is for: `orgId`, `userId` or a service identity, `requestId`, `caseId`, and on a duty run `dutyId` and `eventId`; carried everywhere and turned into a trusted context the model cannot write | Shared | 4 |
| **Output contract** | One result schema per role, "stay quiet" included, enforced through each runtime's own mechanism and validated by one `parseResult()` before any code uses it; a valid result is a proposal that still passes `authorize` | Shared | 5 |
| **Tools and skills** | One tool registry (name, description, Zod input and output, annotations, the role needed, the code), exposed over MCP and in process; skills as `SKILL.md` naming the KSoR document and version they encode | Shared | 6 |
| **KSoR, SSoR with the business record, and the DSoR door** | The approved rules; the case file and the **business record** (balance, bills, payroll dates, pending decisions, each with a revision); the only path to a consequential action, which reloads the record before it acts | Shared | 7 |
| **Duty registry** | Standing duties as versioned data per company: what wakes each one (a schedule, an event type), what it may do, its daily cap; a duty never widens the role, and a duty the worker discovers waits as `proposed` until its owner accepts it | Shared | 8 |
| **Event intake** | One door for every event (an email, a bank feed, a partner's A2A message, a payment webhook): verified, turned into one task per event, deduplicated on company, duty and event ID before any model call, with missed wakes recovered | Shared | 8 |
| **Identity** | The worker's own principal per company (never a person's account), its own email address (receiving through intake, sending under its own name), its keys in a vault resolved only behind the door, an activity record of every consequential action, and a money budget per task, duty and month checked by `authorize` | Shared | 8 |
| **Inbox and contact** | The interruption policy (interrupt, digest or stay quiet), quiet hours, one inbox per person, and one human gateway shaped on A2H; a reply is data, and only signed evidence bound to one revision and action is an approval | Shared | 8 |
| **Browser contract** | Which sites each duty's browser may open (an allow-list, empty by default), signed in as whom, what it may read; page text is untrusted, and any submit passes `authorize` and an approval bound to the revision | Shared | 9 |
| **Computer contract** | The worker's own Linux sandbox per company: started by a duty and stopped when idle, its files kept between wakes, no network unless a duty lists a host, no key inside, and every output untrusted until checked against the records; logically persistent, physically on demand | Shared | 9 |
| **Memory** | Records with provenance, approval, validity, status and version, released as a set; retrieved with permission first, similarity second | Shared | 10 |
| **Runtime adapter** | Harness and runtime: runs the loop, keeps the conversation, **sleeps and is woken** (by an alarm, a schedule, a queue message or an approval), resumes | **Runtime-specific: the only one** | 12, 13 |
| **Model port** | Which model may see which data: policy first, then capability, then cost; zero bytes to a forbidden provider, and a fallback that never widens the policy | Shared | 12 |
| **Handoff contract** | One typed piece of work passed between two workers in a company, carrying the record's revision and the envelope; on Queues (a Workflow when the sender waits); the receiver keeps all authority | Shared | 16 |
| **Partner contract** | The A2A partners a company allows, how each side proves who it is, what may be called and shared each way, and what the worker may agree to alone; a partner's message enters through intake, and nothing from a partner grants authority | Shared | 17 |
| **Autonomy ledger** | Per company, duty and action type: the rung earned (observe, recommend, draft, execute with approval, execute), never above the Role Contract's ceiling; raised one rung by a named person on evidence, lowered at once by rule, read by `authorize` and failing closed | Shared | 18 |
| **Commerce contract** | What may be sold or settled and to whom, the record every amount comes from, a pay switch per company (off by default), mandates bound to the revision and payee, and caps checked on the resulting state; payments arrive as events | Shared | 19 |
| **Stop switch and handover pack** | A per-company and per-worker stop read by `authorize` that also pauses duties and pending wakes, and the evidence pack, review answers, runbook and price a script builds from the repo | Shared | 20 |
| **Outcome contract** | The baseline, target, guardrails, decision window and expand, revise or stop rule, agreed with the client and committed before a pilot; a script judges the pilot's records against it | Shared | 21 |
| **Process engine, channels and waking** | Cloudflare Workflows, MCP Apps, WhatsApp and email, Queues, Cron Triggers and alarms, carried over from Part II | Shared, carried over | 1 (inventory) |

## The contracts

Each contract is a Zod 4 schema in `src/contracts/`, with a version and a contract test, so every brick checks what it receives.

1. **Eval contract** (step 2). One case format (input event or day, expected outcome, code assertions, judge rubric, risk level, tenant) and one trace shape (OpenTelemetry spans with shared attributes for model calls, tool calls, wakes, cost and the tenant envelope). Built first, with Part II's reference day as the golden set and a regression gate in CI; every later step adds a suite, and step 11 checks the evaluator itself.
2. **Observability contract** (step 3). The policy every span passes: the attributes that may carry content and the data classes masked before export, the sampling rule and the runs always kept (errors, refusals, interruptions, safety cases, runs that acted), retention per data class, reader roles and SLOs with alerts.
3. **Role manifest** (step 4). One file per worker version: the Role Contract, its duties, the skills and their versions, the tools allowed, the memory set, the model policy, the budget (turns, time, dollars, runs per day), the approval rules and the runtime adapter, which may differ per company or plan. Assembling a worker means writing this file.
4. **Tenant envelope and trusted context** (step 4). Built by your code from the verified sign-in, event source or partner credential, never from what the model wrote. `authorize(action, trustedContext)` checks the Role Contract before every tool runs and every process starts, and again inside each process step that acts.
5. **Output contract** (step 5). One result schema per role, a discriminated union on `status` (`completed` with the role's typed payload, `quiet`, `refused`, `needs_review`, `failed`), converted to JSON Schema with `z.toJSONSchema()` wherever a runtime needs it, and checked by one shared `parseResult()`.
6. **Tool and skill contracts** (step 6). Standard MCP (tight input schemas, structured output, correct annotations) and the Agent Skills `SKILL.md` format with the KSoR document and version in its front matter.
7. **Record contracts** (step 7). The case file and the business record, each entry with a revision; a consequential action names the revision it was decided on, and the door refuses it if the record has moved.
8. **Duty and event contracts** (step 8). A duty: id, version, company, trigger (schedule or event types), what it may do, its interruption rule and daily cap. An event: source, verified identity, company, event ID, type, payload, received time. The intake key is company, duty and event ID.
9. **Principal and budget contracts** (step 8). The principal: worker id, company, display name, address, the Role Contract version it carries and the accountable person; the worker acts only as it, and every consequential action writes an activity record (actor, company, duty, task, revision, approval, cost). Credentials are references by name, resolved only in the door or a vendor adapter. The budget: limits per task, per duty per day and per company per month, and what counts against them (model calls, browser sessions, computer time, paid services), checked by `authorize` before every spending action.
10. **Contact and inbox contracts** (step 8; the model policy, step 12). Per person: roles, the intents each worker may use (inform, collect, authorize, escalate, result, after A2H's five), channels in order with consent, quiet hours and time zone, data classes, and the authentication an approval needs by amount band. Approval evidence names the person, method, time, nonce, expiry, revision and the hash of the exact action, signed by the gateway and checked by `authorize`. The model policy names, per data class, the providers allowed and the capability each task needs.
11. **Browser contract** (step 9). Per company and duty: the allowed domains, the sign-in each site uses (from the vault, never in a prompt), what may be read and recorded, the actions that count as a submit, and the session rules (one browser per company, a fresh session per duty run, the live-view URL treated as a secret).
12. **Computer contract** (step 9). Per company and duty: the sandbox image, the jobs it may run, the hosts it may reach (none by default), the files it may read and write, and its time and cost limits. One sandbox per company and worker, named from the verified company, started by a duty run and stopped when it ends or after a short idle limit; working files kept in the company's R2 prefix or a snapshot; no key inside (calls that need one go through your Worker); outputs validated against the records and stored with their sources before they reach anyone through the door.
13. **Memory contract** (step 10). The memory record and the released memory set, and the retrieval rule: tenant, status, validity, scope and release filtered before ranking.
14. **Runtime port** (step 12). The seam itself:

```ts
// The shape, not the final code: you write yours in step 12.
export interface RuntimeAdapter {
  readonly name: string;                          // "pi-durable", "openai-agents", "agent-sdk", "managed-agents"
  readonly capabilities: AdapterCapabilities;     // what it declares, checked against the manifest
  start(run: RunRequest): Promise<RunHandle>;     // manifest version, trusted context, the event or duty
  sleep(runId: string, until: WakeCondition): Promise<void>;     // a time, an approval, a reply
  wake(runId: string, event: WakeEvent): Promise<RunHandle>;     // an alarm, a schedule, a queue message, an approval
  cancel(runId: string, reason: string): Promise<void>;
  events(runId: string): AsyncIterable<RunEvent>; // model call, tool call, wake, cost, stop reason
}
// A run ends in a RunResult checked against the role's output schema.
// What wakes a run lives outside the runtime: alarms, Cron Triggers and Queues feed event intake.
```

Each adapter lives in one folder, `src/runtime/<name>/`, and nothing outside it imports a runtime package. Your architecture check enforces that.

15. **Handoff contract** (step 16). An id that is also the idempotency key, the sending and receiving worker, the kind, a typed input and expected result, the record revision, a deadline, a hop count, the tenant envelope with the sender's service identity, and a `traceparent`. The answer is a typed result or a typed refusal with a reason.
16. **Partner contract** (step 17). Per company and per A2A partner: the agent card URL and the keys it must be signed with, the credentials (in the vault), the skills that may be called each way, the data classes that may be sent, the limits the worker may agree to alone, and for inbound calls the partner identity and the one company and supplier record it maps to. An inbound call becomes an event at intake; a task in `input-required` waits in the inbox, across wakes.
17. **Autonomy ledger** (step 18). Per company, duty and action type: the earned rung, the Role Contract's ceiling, the evidence, who granted it and when, the promotion rule, the demotion triggers and the review sample rate at each rung. `authorize` uses the lower of the ledger and the manifest, and an unreadable ledger, a missing entry or an unknown action type means observe.
18. **Commerce contract** (step 19). Per company: the pay switch (`payments: on | off`, off by default, flipped only by a person through the approval page, read by `authorize`, failing closed); what may be sold or settled and to whom, the record each amount comes from, the checkout protocol (ACP or UCP) and its dated version, the provider and handlers (test mode), the mandate each payment band needs (closed, bound to one payment's hash and revision, or open, with payees, caps and an expiry), caps per payment, per payee per day and per day, and the events that void a mandate.

## The rules that hold on every runtime

These are the rails. They are explained in each step, never offered as a choice.

1. **Everything that governs lives outside the runtime.** The runtime decides what to try next. It acts only through the DSoR door, knows only what KSoR admitted, records only through SSoR, and every tool call passes `authorize`. Duties, pending decisions and approvals live in the business record, never in a runtime's session.
2. **Only the adapter imports a runtime, and only the model port calls a model.**
3. **One source of truth for memory, in the company's own store.**
4. **The tenant comes from identity, never from input**, on every request, event, duty run and wake.
5. **Same reference day, every adapter.** A brick is interchangeable only when it is proved on each, on fixed floors (SUBMITTING section 9).
6. **Don't build a framework.** The adapter translates; it doesn't reinvent a harness.
7. **Every run has a budget**, and every duty a daily cap; from step 8 the worker's money budget per task, duty and month is checked before every spending action.
8. **Outside text is untrusted**: documents, emails, web pages, partner agents' messages, whatever runtime reads them.
9. **A message is never an approval, and money needs a mandate.** A reply, a partner's "approved" or a portal's button authorizes nothing; an approval is signed evidence bound to the exact revision and action (step 8), and every payment needs a mandate within its caps (step 19).
10. **Quiet is a result.** On a quiet day the right output is no alert, and the quiet days are a floor on every adapter.
11. **The worker acts as itself, and keys stay behind the door.** Never a person's mailbox, account or key; a key is resolved only in the door or a vendor adapter, never in the runtime, a prompt, a browser page or the worker's computer (step 8).
12. **Code the model writes runs only on the worker's own computer**, with no network unless the duty lists a host, no key inside, and nothing leaving except through the door after a check against the records (step 9).

## What honestly stays runtime-specific

A manifest can't hide everything, and pretending it can is how portable designs fail.

- **Who runs the loop, and who pays while it sleeps.** On a hosted runtime (Managed Agents) the platform runs the loop; on your own (Pi Durable, the OpenAI Agents SDK, the Agent SDK) your program does. For an ambient worker the bigger difference is idle cost: a worker that wakes (a Durable Object that sleeps until an alarm) costs nothing between events, a session kept open waiting does not. Step 14 measures it per runtime ([23.17](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/), [32.7](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)).
- **How it is woken.** Pi Durable sleeps on a Durable Object alarm and resumes the same run; the Agent SDK and the OpenAI Agents SDK keep no run between calls, so your code stores the state in the business record and starts a fresh run on the next event; Managed Agents keeps the session and your code sends it an event. The wake source is always yours (alarms, Cron Triggers, Queues into event intake); only how the runtime resumes differs.
- **Control between model calls.** On a hosted runtime your code holds the decisions between sessions; on your own runtime it also holds each step between model calls ([27.5](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/)). If your Role Contract needs code between calls, it says so, and a hosted adapter refuses that manifest.
- **Durability.** Pi Durable on Durable Objects resumes a run after a crash and can wait days for a person; the OpenAI Agents SDK needs you to add that ([32.6](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/)); Managed Agents keeps sessions for you. Part II's 08:15 restart is the test.
- **Built-in extras**, such as Managed Agents memory stores. Under rail 3 they are off or fed from your memory brick.
- **Inside the adapter, not outside it.** Anthropic's own account of how Managed Agents keeps the loop (the "brain") apart from the sandbox that runs tools (the "hands"), in the talk [Claude Managed Agents and the evolution of agentic surfaces](https://www.youtube.com/watch?v=K0X9QDRkIdg) and the write-up [Scaling Managed Agents: decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents), is a good picture of what an adapter hides. Read it as Anthropic's description of its product, not as a benchmark.
- **Where a runtime's own hands run is a capability, not a brick.** Some runtimes bring their own sandbox for tools. Cloudflare's post [Claude Managed Agents on Cloudflare Sandboxes](https://blog.cloudflare.com/claude-managed-agents/) describes the hands on the customer's Cloudflare account. If a client needs execution on their own account, the adapter declares it and the manifest asks for it; the bricks don't change, and tools still come from the one registry. Read it as Cloudflare's description of its product. This is different from the worker's own computer in step 9: that is a brick outside every runtime, the same on each, which the runtime reaches only through a tool from the registry.
- **The browser runs outside the runtime too.** In step 9 the worker's browser is a Cloudflare Browser Run session reached through a tool, not part of any runtime. Cloudflare documents a ready-made browser tool for Pi Durable (`agents/browser/pi`); on another runtime the adapter exposes the same browser tool from the registry. The browser contract is shared; only the wiring is in the adapter.
- **How a result is held to its shape.** The Claude Agent SDK takes a JSON schema as `outputFormat`; the OpenAI Agents SDK takes a Zod schema as `outputType`; a runtime with neither gets a final `submit_result` tool whose input schema is the contract. The schema and `parseResult()` are shared (step 5).
- **Where a run's events come from.** Each runtime reports its work its own way. The adapter turns them into spans of the one trace shape (step 3); a vendor's console is a second view, never the record.
- **Models.** The model port (step 12) chooses the model; a runtime may limit the choice (Managed Agents and the Agent SDK run Claude). A different model may answer differently on the reference day. That is what you measure, not what you hide.
- **Maturity.** Pi Durable is experimental and changes in minor releases, and its version must match the `agents` release that supports it. Pin both together and re-run the reference day before every upgrade (`docs/standards-and-versions.md`).

## What the bricks guarantee, and what you measure

Portability has three levels. Keep them apart, in your code and in what you tell a client.

| Level | What it covers | How you know |
| --- | --- | --- |
| **Guaranteed by the bricks** | The rules (`authorize` and the door), tenant isolation, the records and their revisions, dedupe before any model call, quiet days staying quiet, the model policy, the tool and skill definitions, every result checked against its schema, the trace policy, which memories are recalled, the budget, and the safety invariants in step 14 | Contract tests, the architecture check, the cross-tenant suite, the quiet days and the safety drills pass on every adapter. One failure fails the step |
| **Measured, not guaranteed** | The answers, interruption precision, tool choice, cost per duty run, idle cost and latency | The same reference day on both adapters, with ranges and pass^k, in step 14's `compare.md`. Differences are reported, never hidden |
| **Not proved by a few clean runs** | How reliable a case is in production | With no failures in n runs, the failure rate can still be about 3/n (the rule of three). A required test passed, a measured reliability, an invariant enforced in code and safety from several controls are four different claims |
| **Declared per runtime** | Who runs the loop, how it sleeps and is woken, control between model calls, resuming after a crash, waiting days, how a result is held to its schema, which models | Each adapter's capabilities declaration; a manifest that asks for a missing one is refused |

The declared capabilities, as the book and each runtime's docs describe them in December 2026. **Panaversity hasn't tested this table**: it says what each runtime claims, and your own adapter's tests and drills in steps 13 and 14 are the only evidence that counts. Check each runtime's current docs, and record what you find in steps 1 and 13:

| Runtime | Runs the loop | Sleeps and is woken | Control between model calls | Resumes the same run after a crash | Waits days for a person | Holds the result to a schema | Models |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pi Durable on Durable Objects | Your program, on a Durable Object | Yes: the Durable Object sleeps and an alarm or event wakes the same run | Yes | Yes | Yes | Check its current docs; a final tool works everywhere | Any, through the model port |
| OpenAI Agents SDK | Your program | Only if you add it: state in the business record, a fresh run per wake | Yes | Only if you add it | Only if you add it | Yes: `outputType` with a Zod schema | Any, through the model port |
| Claude Agent SDK | Your program | Only if you add it, as above | Yes | Only if you add it (for example in a Workflow) | Only if you add it | Yes: `outputFormat` with a JSON schema | Claude |
| Claude Managed Agents | The platform | The platform keeps the session; your code sends it the event | No: your code acts between sessions | The platform keeps the session | Your code waits, then sends the session an event | Check its current docs; a final tool works everywhere | Claude |

## Which runtime from which program

| Runtime | Kind | Where you met it |
| --- | --- | --- |
| Pi Durable on Durable Objects | Your own durable runtime, any model | Part II (your ambient worker), Academy step 18, book 32.5 and Chapter 33 |
| OpenAI Agents SDK | Your own runtime, any model | Academy step 16 memo, book 32.6 and Lab 32 |
| Claude Agent SDK | Your own runtime, Claude models | The CCDV-F Bootcamp Part II step 4, book Chapter 22 |
| Claude Managed Agents | Hosted runtime, Claude models | The CCDV-F Bootcamp Part II step 5 on, book Chapter 23 and 32.2 |

Your first adapter (step 12) wraps the runtime your Part II worker already runs on, usually Pi Durable. In step 13 you add a runtime from the other world: a Claude one (the Agent SDK or Managed Agents), or the OpenAI Agents SDK if you came through the CCDV-F route and your Part II worker runs on Claude. Which one is your design call.

## Common mistakes

- **Wrapping the runtime and calling it portable.** If the reference day hasn't passed on a second adapter, nothing has been proved.
- **A duty that lives in the runtime.** A schedule set inside one harness, or a pending decision kept in its session, is lost when you swap it. Duties and decisions live in the business record.
- **Deduplicating after the model.** The 08:01 duplicate must stop at intake, before any model call, or it costs money and may act twice.
- **A rule that lives in a prompt.** A limit in the instructions but not in the Role Contract is a promise the code can't keep (35.5).
- **Two memories.** The runtime's memory feature and your own, drifting apart.
- **Tools defined twice.** One copy for MCP and one for the in-process runtime, and a fix that lands in only one.
- **A growing adapter.** When the adapter starts making decisions, governance has leaked into the runtime.
- **Treating noise as diligence.** An alert on a quiet day is a failure, however polite.
- **Hiding a difference.** One model or runtime scores lower on the reference day, and the report averages it away.
