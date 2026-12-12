# Standards, Versions and Maturity

This bootcamp builds on protocols and standards that move at different speeds. This page says which version each step was written against, how settled each one is, and where the work you already do lines up with the security and risk frameworks a client's reviewers will use. It adds no step and no work beyond two small items: tagging your red-team cases in step 9 and filling in the crosswalk in step 19's `TRUST.md`.

> **Checked on 12 December 2026.** The versions below are what each project published on that date. Panaversity hasn't run them all together in one tested build, so your fork's pinned versions, its tests and its evals are the evidence that counts. When a version here and a project's own docs disagree, the project's docs win. Then tell us in an issue so we can update this page.

## How settled each one is

Each protocol or standard has one of three labels:

- **Stable.** A released 1.0 or dated stable specification, maintained by a standards body or a foundation, with several independent implementations. Pin it and upgrade on purpose.
- **Emerging.** Released and used in production, but its specification is still changing in ways that can break you. Pin the exact version, keep it behind an adapter, and re-run the step's suite before any upgrade.
- **Experimental.** A proposal, a pre-1.0 release or a single vendor's design. Learn from its shape, but keep it behind your own contract, so that you can replace it without touching the worker.

The rule is the same for all three. **A protocol never sits inside the worker.** It goes in an adapter at the edge, behind a contract you own. That way a version change costs you one adapter and one suite run, not a rewrite.

## Protocols and standards in this bootcamp

| What | Version checked | Label | Where | How to pin it |
| --- | --- | --- | --- | --- |
| [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28) | 2026-07-28 (the next release is planned for March 2027) | Stable | Your tools and skills (step 6), carried over from Part I and Part II or the Academy | The spec date in your server's notes, and the SDK version in `package.json` |
| [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview) | Official MCP extension | Emerging (hosts support it unevenly) | Where people see the work (step 13's interface design call) | The `@modelcontextprotocol/ext-apps` version your fork pins |
| [Agent Skills](https://agentskills.io/) | Open format | Emerging | Skills that travel with the worker (step 6) | The skill files are yours, in git; record which hosts you tested |
| [A2A protocol](https://a2a-protocol.org/latest/specification/) | 1.0 (Linux Foundation) | Stable | Working with another company's agent (step 15) | `@a2a-js/sdk` at an exact version, and the protocol version in your agent card |
| [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai) | Moved in 2026 from the core semantic conventions into their own repository, still under development, with no tagged release yet | Experimental | The trace shape (step 2) and the observability brick (step 3) | The repository commit you followed, recorded in `src/contracts/trace.ts`; your own attributes under `bricks.*` |
| [OpenTelemetry export from Workers](https://developers.cloudflare.com/workers/observability/exporting-opentelemetry-data/) | Beta, on the Workers Paid plan only, OTLP over HTTP with JSON | Emerging | Sending spans to an OpenTelemetry backend (step 3), if your design call uses it | The destination you set and the sampling rate in `cloudflare.config.ts`, recorded in `OBSERVABILITY.md` |
| [A2H](https://www.twilio.com/en-us/blog/products/introducing-a2h-agent-to-human-communication-protocol) (Agent-to-Human) | 1.0 (Twilio, February 2026) | Experimental (one vendor's proposal, not yet a standard) | The human gateway is shaped on it (step 16) | Your contact contract is the interface; A2H's intents are a mapping you can change |
| [Agentic Commerce Protocol](https://www.agenticcommerce.dev/docs) (ACP) | 2026-04-17, its latest stable release (the project calls the specification beta) | Emerging | Selling to buying agents (step 18) | The dated version in your checkout adapter |
| [Universal Commerce Protocol](https://ucp.dev/) (UCP) | 2026-04-08 specification, with later dated guides | Emerging | Selling to buying agents (step 18) | The dated version in your checkout adapter |
| [Agent Payments Protocol](https://ap2-protocol.org/) (AP2) | v0.2, with work continuing in the FIDO Alliance | Experimental | The mandate shape (step 18 uses AP2-style mandates) | Your commerce contract owns the mandate; AP2 is a reference |
| [x402](https://www.x402.org/) | v2 | Emerging | Paying per request where Stripe isn't available (step 18, on a test network only) | The facilitator and SDK versions in `package.json` |

Runtimes change fastest of all. Their versions are in the README's **Versions** row, and what each one claims to do is in [Worker Bricks](worker-bricks.md#what-the-bricks-guarantee-and-what-you-measure). Pi Durable is experimental.

## Crosswalk: OWASP Top 10 for Agentic Applications 2026

The [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/) is the list a client's security team is most likely to bring. This table shows where the bootcamp builds a control for each risk, and the evidence your fork should hold. In step 9 you tag each red-team case with the risk it tests. In step 19 you copy this table into `TRUST.md` and replace each evidence cell with a link into your fork, or an honest "not covered".

| OWASP risk | Where you build the control | Evidence in your fork |
| --- | --- | --- |
| ASI01 Agent Goal Hijack | Untrusted text never becomes an instruction or an authority: results checked against their schema before use (step 5), the door (step 7), partner messages (step 15), messages from people (step 16) | Red-team cases for injection in a document, an email, a tool result and a memory candidate (step 9) |
| ASI02 Tool Misuse and Exploitation | `authorize` and the role manifest (step 4), one door for every action (step 7), tools in one registry (step 6) | `no-other-door` suite, contract tests, the architecture check |
| ASI03 Identity and Privilege Abuse | The tenant envelope and authority re-checked before each action (steps 4 and 14), each partner authenticated by the scheme in its signed agent card and mapped to one company (step 15), the stop switch (step 19) | Cross-tenant suite, the removed or demoted user cases, the `partner` suite's unauthenticated calls, the `stop` suite |
| ASI04 Agentic Supply Chain Vulnerabilities | Pinned runtime and protocol versions (step 1 inventory and this page), skills reviewed in git (step 6), signed agent cards (step 15) | `INVENTORY.md`, lockfiles, the partner suite's unsigned or changed-card cases |
| ASI05 Unexpected Code Execution | The runtime has no network or database path of its own, so code it runs can only reach the door (step 7) | `no-other-door` suite. **Gap:** the bootcamp doesn't teach sandboxing code that a worker writes and runs. If yours does, add red-team cases for it and say so in `TRUST.md` |
| ASI06 Memory and Context Poisoning | Memory released as reviewed sets, recalled per company (step 8) | `memory` suite, the memory-candidate injection case (step 9) |
| ASI07 Insecure Inter-Agent Communication | The handoff contract with idempotency, hop limits and a tenant envelope (step 14); the partner contract over A2A (step 15) | `handoff` and `partner` suites |
| ASI08 Cascading Failures | Deadlines, hop limits and dead-letter queues (step 14), budgets (step 4), caps on the resulting state (step 18), the canary stop rule (step 12) | Drill records, the budget case in the red-team suite, `compare.md` |
| ASI09 Human-Agent Trust Exploitation | A message is never an approval: approvals are signed evidence bound to the action (step 16); autonomy granted per task type only by a named person on evidence, and taken away by rule (step 17); honest answers in `TRUST.md` (step 19) | `human` and `autonomy` suites, the approval-replay and self-grant cases |
| ASI10 Rogue Agents | The stop switch read by `authorize` and failing closed (step 19), the pay switch (step 18), the autonomy ledger's automatic demotion and a verifier that can only block (step 17), online evals with a stop rule (step 12) | `stop` suite on both adapters, the timed runbook drills, the SLO and missing-trace alerts (step 3) |

## Crosswalk: NIST AI Risk Management Framework

The [NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework) organises AI risk work into four functions. NIST is revising the framework, so check its page before you quote it to a client. Step 19's `risk.md` already asks you to add these functions for a client in the US.

| NIST function | What it asks | Where the bootcamp does it | Evidence in your fork |
| --- | --- | --- | --- |
| **Govern** | Policies, roles and accountability for AI risk | Rails in `AGENTS.md` and `ARCHITECTURE.md`, the role manifest (step 4), design calls recorded with who decided, the roster and the autonomy ledger with who granted each rung (step 17), the runbook and handover (step 19) | `ARCHITECTURE.md`, `manifests/`, the Decisions tables, `RUNBOOK.md`, `HANDOVER.md` |
| **Map** | The context, the people affected and the risks | Inventory (step 1), discovery and the workflow map (step 20), the risk reading (step 19) | `INVENTORY.md`, `field/WORKFLOW.md`, `handover/risk.md` |
| **Measure** | Testing, evaluation and monitoring | The eval contract and gate (step 2), traces, SLOs and alerts per company (step 3), evaluating the evaluator (step 9), the comparison and online evals (step 12), the outcome contract (step 20) | `evals/`, `OBSERVABILITY.md`, `calibration.md`, `compare.md`, `field/RESULTS.md` |
| **Manage** | Acting on risks: priorities, responses, recovery | Floors that fail CI (step 9), the canary stop rule (step 12), the stop and pay switches (steps 18 and 19), drills and the field loop (steps 19 and 20) | `evals/floors.yaml`, drill records, `FIELD-LEARNING.md` |

## Keeping this page current

- **A version changes.** Update the row and the "Checked on" date. Re-run the affected step's suite on a fork before you change the step, and change the step's text in the same pull request as the row.
- **A protocol's label changes.** For example, when A2H or AP2 becomes a standard under a foundation, update its label and the step that mentions its maturity.
- **OWASP or NIST publishes a new version.** Update the crosswalk, and the matching item in steps 9 and 19.
