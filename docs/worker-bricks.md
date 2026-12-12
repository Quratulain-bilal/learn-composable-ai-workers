# Worker Bricks: One AI Worker, Any Runtime

This guide is the idea behind the whole bootcamp. Read it once before step 1, and come back to it whenever a step asks where something belongs.

## The idea in one paragraph

An AI Worker is mostly the same whoever runs its loop. Its job description, its tools, its know-how, its records, its memory and the tests that prove it works belong to the company, not to Anthropic, OpenAI or an open-source project. Only one part is tied to a vendor: the **runtime adapter**, the code that hands the worker to a harness (Claude Managed Agents, the Claude Agent SDK, Pi Durable, the OpenAI Agents SDK) and turns what the harness does back into the company's records. Build the rest as **bricks** with written **contracts** between them, and you can swap the runtime, or assemble a second worker from the same bricks, without rewriting anything else.

> **Build the bricks once. Swap the runtime. Prove it with the same golden set.**

## Where this comes from in the book

None of this is new to the book, and its Chapter 38, *AI Workers from Bricks*, now explains the whole idea in one place. This bootcamp makes the seams between its ideas explicit and testable.

| The book says | Where | What it becomes here |
| --- | --- | --- |
| The worker is the role, the runtime is the replaceable harness, the channel is how people reach it | [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/) | The runtime adapter is the only runtime-specific brick |
| Six layers, six verbs: channels connect, runtime executes, memory remembers, KSoR knows, SSoR tracks, DSoR acts | [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/) | Each layer is one or more bricks |
| Governance lives outside the runtime | [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/) | Rail 1: swapping the runtime never weakens a rule |
| Choose the foundation, build the professional layer | [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/) | The adapter is thin; you never build a harness |
| The role contract is data, checked in code before every action | [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/) | The role manifest and `authorize` (step 4) |
| Memory lives in the company's store, not a provider's format | [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/) | The memory brick (step 8) |
| A worker made of bricks, one runtime port, and the bricks that connect it to other workers, partners' agents, people and payments | [Chapter 38 AI Workers from Bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/) | This bootcamp, step by step: the chapter explains the bricks, and the steps build and prove them |

## The bricks

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-worker-bricks-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-worker-bricks-light.png">
  <img src="../assets/diagram-worker-bricks-light.png" alt="One worker from bricks, in three layers. On top, seven connection bricks for how the worker meets the world (steps 14 to 20): handoff to other workers (14), partner for other companies' agents (15), contact for people (16), the autonomy ledger of earned rungs (17), commerce for money (18), stop switch and handover for the client (19), and the outcome contract for the field (20). In the middle, the core bricks (steps 1 to 8): Role Contract and manifest, tenant envelope, output contract, tools, skills, KSoR, SSoR, the DSoR door and authorize() before every action (which govern from outside the runtime), memory, evals and traces, observability, Workflows and channels. Below a dashed line, the runtime port (steps 9 to 13, swap only this) and four runtime adapters: Claude Managed Agents, Claude Agent SDK, Pi Durable and OpenAI Agents SDK. The studs are the contract: a versioned Zod schema, a contract test and an eval suite that passes on every adapter." width="100%">
</picture>

**What counts as a brick.** A brick is a reusable component in your repo, held to a contract: a versioned Zod 4 schema in `src/contracts/`, a contract test, and an eval suite that passes on every runtime adapter. The contract is the brick's studs; it's what lets the brick snap into a second worker or sit on a second runtime unchanged. **Patterns** (one door, `authorize` before every action, doer and verifier, shadow mode, fail closed) are how you assemble bricks, and the **rules** below are the baseplate no brick may break. Neither is a brick.

The bricks come in **three layers**, one per milestone: **core bricks** (steps 1 to 8, what a worker is), **the runtime port** (steps 9 to 13, the one part you swap), and **connection bricks** (steps 14 to 20, how a worker meets other workers, other companies' agents, people, money, the client who buys it, and the field).

| Brick | What it is | Shared or runtime-specific | Built in step |
| --- | --- | --- | --- |
| **Role Contract and manifest** | The worker's job as data: duties, tools and processes it may use, limits, approvals, data class, budget; the manifest adds which skills, memory set and runtime adapter assemble it | Shared | 4 |
| **Tenant envelope** | Who the work is for: `orgId`, `userId` or a service identity, `requestId`, `caseId`, carried everywhere and turned into a trusted context the model cannot write | Shared | 4 |
| **Output contract** | One result schema per role, named in the manifest, enforced through each runtime's own mechanism and validated by one `parseResult()` before any code uses it; refusals, cut-off answers and free text go to a person, and a valid result is a proposal that still passes `authorize` | Shared | 5 |
| **Tools** | One registry: name, description, Zod input and output, annotations, the role needed, and the code. Exposed over MCP to runtimes that speak MCP, and in process to those that don't | Shared | 6 |
| **Skills** | Know-how as `SKILL.md`, naming the KSoR document and version it encodes. Loaded natively where the runtime supports skills, otherwise through Skills over MCP | Shared | 6 |
| **KSoR** | The approved rules and knowledge, cited by document and version | Shared | 7 |
| **SSoR** | The case file: append-only, one writer per case, decisions recorded before actions | Shared | 7 |
| **DSoR door** | The only path to a consequential action: identity, tenant, `authorize`, idempotency, the decision recorded, intent before side effect | Shared | 7 |
| **Memory** | Records with provenance, approval, validity, status and version, released as a set; retrieved with permission first, similarity second | Shared | 8 |
| **Evals and traces** | One case format and one trace shape read by any runner, a regression gate in CI, a suite for every brick, and a judge checked against your own labels | Shared | 2, 9, and a suite in every step |
| **Observability** | Every run's spans, on any runtime, redacted before export, sampled by rule, sent to a store the company controls and read per company, with SLOs, alerts and cost per company; a trace is evidence, never authority | Shared | 3 |
| **Process engine** | Cloudflare Workflows for long processes with steps, waits and retries | Shared, carried over | 1 |
| **Channels** | MCP connector and MCP Apps, a portal, email and webhooks into Queues | Shared, carried over | 1 |
| **Runtime adapter** | Harness, runtime and model access: runs the loop, keeps the conversation, waits, resumes | **Runtime-specific: the only one** | 10, 11 |
| **Handoff contract** | One typed piece of work passed between two workers in a company: id, envelope, deadline, hop count, `traceparent`; carried on Queues (a Workflow when the sender waits); the receiver keeps all authority | Shared | 14 |
| **Partner contract** | The A2A partners a company allows, how each side proves who it is, what may be called and shared each way, and what the worker may agree to alone; nothing from a partner grants authority | Shared | 15 |
| **Contact contract** | The people each worker may reach per company, the intents allowed with each, channels in order, consent and opt-out, quiet hours, data classes, and the authentication an approval needs; a reply is data, and only signed evidence bound to the action hash is an approval | Shared | 16 |
| **Autonomy ledger** | Per company, worker and task type: the rung earned on the autonomy ladder (observe, recommend, draft, execute with approval, execute), never above the Role Contract's ceiling, with the evidence, who granted it and the rules that move it; read by `authorize` and failing closed, raised one rung by a named person on evidence, lowered at once by rule; a verifier may block an action but never allow one | Shared | 17 |
| **Commerce contract** | What each worker may sell or settle and to whom, the record every amount comes from, terms, the checkout protocol and payment handlers, a pay switch per company read by `authorize` and failing closed, the mandate each payment band needs, and caps checked on the resulting state; the model proposes, the harness disposes | Shared | 18 |
| **Stop switch and handover pack** | A per-company and per-worker stop read by `authorize`, so it holds on every runtime, and the evidence pack, review answers, runbook and price a script and you build from the repo so a client can trust, run, stop and pay for the worker | Shared | 19 |
| **Outcome contract** | The baseline, target, guardrails, decision window and expand, revise or stop rule, agreed with the client and committed before a pilot; a script judges the pilot's records against it | Shared | 20 |

## The contracts

Each contract is a Zod 4 schema in `src/contracts/`, with a version and a contract test, so every brick checks what it receives.

1. **Role manifest** (step 4). One file per worker version. It names the Role Contract, the skills and their versions, the tools allowed on each MCP server, the memory set, the budget (turns, time, dollars), the approval rules and the runtime adapter, which may differ per company or plan. Assembling a worker means writing this file.
2. **Tenant envelope and trusted context** (step 4). Built by your code from the verified sign-in or event, never from what the model wrote. `authorize(action, trustedContext)` checks the Role Contract before every tool runs and every process starts, and again inside each process step that acts.
3. **Output contract** (step 5). One result schema per role, a discriminated union on `status` (`completed` with the role's typed payload, `refused`, `needs_review`, `failed`), versioned, named in the manifest and converted to JSON Schema with `z.toJSONSchema()` wherever a runtime needs it. Each adapter tells its runtime the schema its own way (structured output, or a final `submit_result` tool), and one shared `parseResult()` validates every result before any code uses it.
4. **Tool contract** (step 6). Standard MCP: tight input schemas, structured output, correct annotations, elicitation for confirmations.
5. **Skill contract** (step 6). The Agent Skills `SKILL.md` format, with the KSoR document and version it encodes in its front matter.
6. **Memory contract** (step 8). The memory record and the released memory set, and the retrieval rule: tenant, status, validity, scope and release filtered before ranking.
7. **Eval contract** (step 2). One golden-set case format (input, expected outcome, code assertions, judge rubric, risk level, tenant) and one trace shape (OpenTelemetry spans with shared attributes for model calls, tool calls, cost and the tenant envelope). Built first, before any brick moves, with a regression gate in CI; every later step adds a suite to it (`observability`, `authorize`, `output`, `tool-choice`, `no-other-door`, `memory`, `red-team`, `adapter-conformance`), and step 9 checks the evaluator itself: the judge against your own labels, seeded faults, and the floors as code.
8. **Observability contract** (step 3). The policy every span passes after the run: the attributes that may carry content and the data classes masked before export, the sampling rule and the runs always kept (errors, refusals, safety cases, eval runs, runs that acted), retention per data class, the reader roles (a company sees only its own traces; operator reads are logged) and the SLOs with their alerts.
9. **Runtime port** (step 10). The seam itself:

```ts
// The shape, not the final code: you write yours in step 10.
export interface RuntimeAdapter {
  readonly name: string;                         // "managed-agents", "agent-sdk", "pi-durable", "openai-agents"
  start(run: RunRequest): Promise<RunHandle>;    // manifest version, trusted context, input
  resume(runId: string, event: ResumeEvent): Promise<RunHandle>; // an approval, a reply, a timer
  cancel(runId: string, reason: string): Promise<void>;
  events(runId: string): AsyncIterable<RunEvent>; // model call, tool call, cost, stop reason
}
// A run ends in a RunResult checked against the role's output schema.
```

Each adapter lives in one folder, `src/runtime/<name>/`, and nothing outside it imports a runtime package. Your architecture check enforces that.

10. **Handoff contract** (step 14). One piece of work passed between two workers in the same company: an id that is also the idempotency key, the sending and receiving worker, the kind, a typed input and expected result, a deadline, a hop count, the tenant envelope with the sender's service identity, and a `traceparent`. The answer is a typed result or a typed refusal with a reason.
11. **Partner contract** (step 15). Per company and per A2A partner: the agent card URL and the keys it must be signed with, the credentials (in the vault), the skills that may be called each way, the data classes that may be sent, the limits the worker may agree to alone, and for inbound calls the partner identity and the one company and supplier record it maps to.
12. **Contact contract** (step 16). Per company and per person: roles, the intents each worker may use (inform, collect, authorize, escalate, result, after A2H's five), channels in order with consent and its date, quiet hours and time zone, the data classes a message may carry, and the authentication an AUTHORIZE needs by amount band. Approval evidence names the person, method, time, nonce, expiry and the hash of the exact action, signed by the gateway and checked by `authorize`.
13. **Autonomy ledger** (step 17). Per company, worker and task type: the earned rung, the Role Contract's ceiling, the evidence (cases, verified autonomy rate, the task type's eval pass^k, the window), who granted it and when, the promotion rule, the demotion triggers and the review sample rate at each rung. `authorize` uses the lower of the ledger and the manifest, and an unreadable ledger, a missing entry or an unknown task type means observe. A promotion is one rung, granted by a person the roster names through the approval page; a demotion fires by rule on a correction, a safety failure or a change of model, runtime, skill or manifest. The roster (`team/ROSTER.yaml`) beside it names every person and worker, what each owns and the decisions kept with people.
14. **Commerce contract** (step 18). Per company: a pay switch (`payments: on | off`, off by default, flipped only by a person through the approval page, read by `authorize`, failing closed); what may be sold or settled and to whom, the record each amount comes from, discount and settlement terms, the checkout protocol (ACP or UCP) and its dated version, the payment provider and handlers (test mode), the mandate each payment band needs (closed, bound to one payment's hash, or open, with payees, caps and an expiry), the caps per payment, per payee per day and per day, and refunds and bank-detail changes marked as a person's.

## The rules that hold on every runtime

These are the rails. They are explained in each step, never offered as a choice.

1. **Everything that governs lives outside the runtime.** The runtime decides what to try next. It acts only through the DSoR door, knows only what KSoR admitted, records only through SSoR, and every tool call passes `authorize`.
2. **Only the adapter imports a runtime.**
3. **One source of truth for memory, in the company's own store.**
4. **The tenant comes from identity, never from input.**
5. **Same golden set, every adapter.** A brick is interchangeable only when it is proved on each.
6. **Don't build a framework.** The adapter translates; it doesn't reinvent a harness.
7. **Every run has a budget.**
8. **Outside text is untrusted**, whatever runtime reads it.
9. **A message is never an approval, and money needs a mandate.** A reply on any channel authorizes nothing; an approval is signed evidence bound to the exact action (step 16), and every payment needs a mandate within its caps (step 18).

## What honestly stays runtime-specific

A manifest can't hide everything, and pretending it can is how portable designs fail.

- **Who runs the loop, and who pays for it.** On a hosted runtime (Managed Agents) the platform runs the loop; on your own (the Agent SDK, Pi Durable, the OpenAI Agents SDK) your program does. That changes cost, idle cost and what you can test locally ([23.17](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/), [32.7](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)).
- **Control between model calls.** On a hosted runtime your code holds the decisions between sessions; on your own runtime it also holds each step between model calls ([27.5](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/)). If your Role Contract needs code between calls, it says so, and a hosted adapter refuses that manifest.
- **Durability.** Pi Durable on Durable Objects resumes a run after a crash and can wait days for a person; the OpenAI Agents SDK needs you to add that ([32.6](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/)); Managed Agents keeps sessions for you.
- **Built-in extras**, such as Managed Agents memory stores. Under rail 3 they are off or fed from your memory brick.
- **Inside the adapter, not outside it.** Anthropic's own account of how Managed Agents keeps the loop (the "brain") apart from the sandbox that runs tools (the "hands"), in the talk [Claude Managed Agents and the evolution of agentic surfaces](https://www.youtube.com/watch?v=K0X9QDRkIdg) and the write-up [Scaling Managed Agents: decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents), is a good picture of what an adapter hides. Read it as Anthropic's description of its product, not as a benchmark.
- **Where the hands run is a capability, not a brick.** Cloudflare's post [Claude Managed Agents on Cloudflare Sandboxes](https://blog.cloudflare.com/claude-managed-agents/) describes the same split with the hands on Cloudflare: each session's tools run in a sandbox on the customer's Cloudflare account, with outbound traffic through proxies they control. If a client needs execution on their own account, the adapter declares it and the manifest asks for it; the bricks don't change. Tools still come from the one registry, never from a second set written inside the sandbox template. Read it as Cloudflare's description of its product.
- **How a result is held to its shape.** The Claude Agent SDK takes a JSON schema as `outputFormat` and returns `structured_output`; the OpenAI Agents SDK takes a Zod schema as `outputType`; a runtime with neither gets a final `submit_result` tool whose input schema is the contract. That wiring lives in the adapter. The schema, and the check in `parseResult()` before any code uses the result, are shared (step 5).
- **Where a run's events come from.** Each runtime reports its work its own way (a hosted session log, SDK trace processors, your own loop's events). The adapter turns them into spans of the one trace shape, and the observability brick takes it from there (step 3); a vendor's console is a second view, never the record.
- **Models.** Managed Agents and the Agent SDK run Claude; Pi Durable and the OpenAI Agents SDK can run any model through AI Gateway. A different model may answer differently on the same golden set. That is what you measure, not what you hide.
- **Maturity.** Pi Durable is experimental and changes in minor releases. Pin versions and re-run the golden set before every upgrade.

## What the bricks guarantee, and what you measure

Portability has three levels. Keep them apart, in your code and in what you tell a client.

| Level | What it covers | How you know |
| --- | --- | --- |
| **Guaranteed by the bricks** | The rules (`authorize` and the door), tenant isolation, the records, the tool and skill definitions, every result checked against its schema before use, the trace policy (redaction, sampling, who may read), which memories are recalled, the budget, and the safety invariants in step 12 | Contract tests, the architecture check, the cross-tenant suite and the safety drills pass on every adapter. One failure fails the step |
| **Measured, not guaranteed** | The answers, tool choice, cost per case and latency | The same golden set on both adapters, with ranges and pass^k, in step 12's `compare.md`. Differences are reported, never hidden |
| **Not proved by a few clean runs** | How reliable a case is in production | With no failures in n runs, the failure rate can still be about 3/n (the rule of three). A required test passed, a measured reliability, an invariant enforced in code and safety from several controls are four different claims |
| **Declared per runtime** | Who runs the loop, control between model calls, resuming after a crash, waiting days, how a result is held to its schema, which models | Each adapter's capabilities declaration; a manifest that asks for a missing one is refused |

The declared capabilities, as the book and each runtime's docs describe them in December 2026. **Panaversity hasn't tested this table**: it says what each runtime claims, and your own adapter's tests and drills in steps 11 and 12 are the only evidence that counts. Check each runtime's current docs, and record what you find in steps 6 and 11:

| Runtime | Runs the loop | Control between model calls | Resumes the same run after a crash | Waits days for a person | Holds the result to a schema | Models |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Managed Agents | The platform | No: your code acts between sessions | The platform keeps the session | Your code waits, then sends the session an event | Check its current docs; a final tool works everywhere | Claude |
| Claude Agent SDK | Your program | Yes | Only if you add it (for example in a Workflow) | Only if you add it | Yes: `outputFormat` with a JSON schema | Claude |
| Pi Durable on Durable Objects | Your program, on a Durable Object | Yes | Yes | Yes | Check its current docs; a final tool works everywhere | Any, through AI Gateway |
| OpenAI Agents SDK | Your program | Yes | Only if you add it | Only if you add it | Yes: `outputType` with a Zod schema | Any, through AI Gateway |

## Which runtime from which program

| Runtime | Kind | Where you met it |
| --- | --- | --- |
| Claude Agent SDK | Your own runtime, Claude models | Part II step 4, book Chapter 22 |
| Claude Managed Agents | Hosted runtime, Claude models | Part II step 5 on, book Chapter 23 and 32.2 |
| Pi Durable on Durable Objects | Your own durable runtime, any model | Academy step 18, book Chapters 32.5 and 33 |
| OpenAI Agents SDK | Your own runtime, any model | Academy step 16 memo, book 32.6 and Lab 32 |

In step 11 you add a runtime from the other world: Part II graduates add an open one, Academy graduates add a Claude one. Which one is your design call.

## Common mistakes

- **Wrapping the runtime and calling it portable.** If the golden set hasn't passed on a second adapter, nothing has been proved.
- **A rule that lives in a prompt.** A limit in the instructions but not in the Role Contract is a promise the code can't keep (35.5).
- **Two memories.** The runtime's memory feature and your own, drifting apart.
- **Tools defined twice.** One copy for MCP and one for the in-process runtime, and a fix that lands in only one.
- **A growing adapter.** When the adapter starts making decisions, governance has leaked into the runtime.
- **Hiding a difference.** One model scores lower on the golden set, and the report averages it away.
