# ARCHITECTURE: where the bricks go

Step 01 · boundaries drawn 20 December 2026 · checked by `scripts/check-architecture.sh`.

> **Who decided this.** The four calls in this file are the learner's to make
> (`AGENTS.md`, *When the learner asks for a design call*). The learner delegated
> all four to Claude on 20 December 2026, so they are recorded in `NOTES.md`'s
> Decisions table as **decided by Claude on the learner's delegation**, not as
> "Me". Challenge any row and this file changes; Claude does not redraw it
> without being told.

## The one idea

Most of Ledger Desk's worker is the same on every runtime. Exactly one brick is
runtime-specific — the **runtime adapter** — and exactly one brick is allowed to
talk to a model — the **model port**. Everything else is shared and joined by
contracts in `src/contracts/`.

```mermaid
flowchart TB
    subgraph shared [Shared bricks - no runtime import, no model call]
        intake[Event intake]
        duties[Duty registry]
        triggers[Waking / triggers]
        identity[Identity]
        inbox[Inbox and contact]
        records[KSoR / SSoR / DSoR door]
        policy[Role contract + authorize]
        tools[Tools + skills]
        memory[Memory]
        output[Output contract]
        browser[Browser]
        computer[Computer]
        channels[Channels]
        process[Process engine]
        evals[Evals and traces]
    end

    subgraph port [The two allowed exceptions]
        models[Model port - src/models/]
        runtime[Runtime adapter - src/runtime/adapter/]
    end

    events[Schedule, queue, alarm, email, webhook] --> intake
    intake -->|one task per event, deduped| duties
    duties --> triggers
    triggers -->|start a duty run| runtime
    runtime -->|trusted context + event| policy
    policy -->|authorize before every action| records
    records -->|read / write only through the door| tools
    tools -->|one registry, MCP or in process| browser
    tools --> computer
    tools --> models
    models -->|the only model call| runtime
    runtime -->|result| output
    output --> inbox
    inbox --> channels
    evals -.->|scores every run| shared
```

## Target folder map

This is where each brick **will** live. Nothing moves in this step (the rail:
Claude changes only the copy and the script); the moves land with the step that
builds the brick, so each one is small and the reference day is re-run after it.

| Brick | Lives at | Moves in |
| --- | --- | --- |
| Contracts (Zod 4 schemas) | `src/contracts/` | step 2 |
| Evals and traces | `evals/`, `test/`, `scripts/` | already there |
| Observability | `src/observability/` (new) | step 3 |
| Role contract, tenant envelope, `authorize` | `src/policy/`, `src/tenant/` | already there (step 4 hardens) |
| Output contract | `src/untrusted/`, `src/legal/` | step 5 |
| Tools + skills | `src/tools/`, `skills/` | already there (step 6 adds `connector/`) |
| KSoR, SSoR + business record, DSoR door | `src/records/` ← merges `src/ksor/`, `src/ssor/`, `src/dsor/`, `src/money/`, `src/neon/` | step 7 |
| Duty registry | `src/duties/` | already there |
| Event intake | `src/intake/` ← merges `src/triggers/` intake half | step 8 |
| Identity | `src/identity/` | already there |
| Inbox and contact | `src/inbox/` | already there |
| Memory | `src/memory/` | already there |
| Browser | `src/browser/` | already there |
| Computer | `src/computer/` | already there |
| **Model port** | **`src/models/`** | already there; held to a contract in step 12 |
| Channels | `src/channels/` | already there |
| Process engine | `src/workflows/`, `src/long-work/` | already there |
| Waking / triggers | `src/triggers/` | already there |
| **Runtime adapter** | **`src/runtime/pi-durable/`** ← `src/pi-worker.ts` · **`src/runtime/openai-agents/`** ← `src/sdk-worker.ts` | step 12 |
| Manifests, duties as data | `manifests/`, `duties/` | step 8 |
| MCP server and app | `connector/` (folder first; its own Worker only if step 6 needs one) | step 6 |
| Sources sandbox Worker | `sources/` (stays its own Worker) | — |

## Which brick may call which

| Caller | May reach | Never reaches |
| --- | --- | --- |
| Event intake | duty registry, KSoR (write the event) | a model, a tool, the door |
| Waking / triggers | event intake, the runtime adapter (to *start* a run) | the model, a tool directly |
| **Runtime adapter** | anything, but only through `authorize` and the DSoR door | its own memory of the company's facts |
| **Model port** | a model provider | a record, a tool, a key outside the vault |
| `authorize` / role contract | KSoR, SSoR, the autonomy ledger | a model, a runtime session |
| Tools (one registry) | the DSoR door, browser, computer, memory | a model, a record directly |
| Browser / computer | the door, untrusted output | a key, a record outside the door |
| Inbox / channels | the door, approvals | a model call of its own |
| Evals and traces | anything, read-only, redacted | a live key, another company's rows |

## The boundary rules (what the script checks)

1. **Only `src/runtime/<adapter>/` imports a runtime or harness package.**
   Nothing outside it may import `@earendil-works/pi-durable`,
   `@earendil-works/pi-ai`, `@earendil-works/pi-schema`, `agents`,
   `@openai/agents`, `@anthropic-ai/claude-agent-sdk` or the Managed Agents
   client. `src/models/` is exempt at step 1 (it *is* the harness's model
   client) and is held to its own contract in step 12.
2. **Only `src/models/` calls a model.** Nothing outside it may import a model
   client (`openai`, `groq-sdk`, `@openai/agents-openai`,
   `@anthropic-ai/sdk`), name a provider host (`api.groq.com`,
   `api.openai.com`, `api.anthropic.com`) or call the Workers AI binding with a
   `"@cf/..."` model id.
3. **Everything that governs lives outside the runtime.** `authorize`, the DSoR
   door, KSoR, SSoR, the business record, duties and pending decisions are rows
   in the company's own store, never a runtime's session.
4. **The tenant comes from identity, never from input.** `orgId` travels in the
   trusted context through every queue message, Workflow run and wake.
5. **Wake sources sit outside the runtime.** Cron Triggers and queue bindings
   live in `wrangler.jsonc`; their dispatch is `scheduled()` / `queue()` in
   `src/index.ts`; the wake *logic* is `src/triggers/`. Step 12 moves the
   *declaration* of sleep-and-wake into `src/runtime/<adapter>/`, because that
   is what the runtime port is; the bindings stay in config on every runtime.
6. **Outside text is untrusted**, and a message is never an approval.

Rules 1 and 2 are enforced by `scripts/check-architecture.sh` (in
`.github/workflows/architecture.yml`). Rules 3 to 6 are checked by tests and,
from step 12, by the `no-other-door` and `adapter-conformance` suites.

## What the check reports today

```
A. runtime imports outside src/runtime/: 8
B. model calls outside src/models/:       1
C. runtime imports inside src/models/:    7   (exempt at step 1)
D. governing state in a runtime storage: 12   (rule 3, reported)
REPORT ONLY: 9 crossing(s). This step reports; step 12 fails on them.
```

The 9 crossings are rows L1–L4, L11, L15–L18 of `INVENTORY.md`. From step 12
the same script runs with `--fail` and the job goes red on any crossing.

## The question the check cannot answer

Rule 3 ("everything that governs lives outside the runtime") is only partly
checkable: it says *where a decision is stored*, not *which file imports which
package*. Section D of the check now reports every `ctx.storage.put/get/delete/
setAlarm` in the worker, so the 12 places that keep state in the runtime are
listed by a script, not by eye. What the script cannot do is tell a cache from a
commitment - a pending wait and a cached page look the same to it - so a person
still decides which row governs, and the `no-other-door` suite in step 7 is the
real test of this rule.
