# Ledger Desk — architecture

The product is a **Universal AI Application**: one shared core the founder owns and two faces. This document maps it onto the four layers of the [Universal AI Application architecture](../../docs/universal-ai-application.md#the-architecture) and the book's six layers. Each part is marked **slice** (built in the MVP) or **later**, with the step that builds it.

## Channels (what the customer uses)

| Channel | Face | Status | Step |
| --- | --- | --- | --- |
| Standalone AI Worker on WhatsApp (expense with receipt, questions) | 1 | slice | 20 |
| Signed approval links (reviewer signs the close) | 1 | slice | 20 |
| MCP connector inside Claude and ChatGPT (`spend_on_supplies`, later `ask_books`) | 2 | slice (connector) / later (apps) | 21 / 22, 37 |
| Email, your own site, schedules | 1 | later | 40 |

## Layer 1 — the two faces

| Part | What it does | Status | Step |
| --- | --- | --- | --- |
| Standalone AI Worker (Pi Durable, one Durable Object per conversation) | Runs the conversations: records an expense, answers a books question | slice | 18 |
| Cloudflare Workflow per business process (`MonthlyClose`) | Fixed steps of the close: reconcile, post, wait for answers, deliver | slice | 19 |
| MCP server (`createMcpHandler`, stateless, multi-tenant) | Exposes the same tools to Claude and ChatGPT | slice | 21 |
| MCP App screens | Interactive screens inside the host AI app | later | 22, 37 |
| Skills over MCP | The expert's approved rules as skills the host can load | later | 38 |
| Generative UI | Charts and tables rendered in the chat | later | 37 |

## Layer 2 — the product core

| Part | What it does | Status | Step |
| --- | --- | --- | --- |
| One tool layer (`record_expense`, `ask_books`, `spend_on_supplies`) | All work the worker can do; called by both faces | slice | 18, 21 |
| Role contract and approvals | owner / reviewer / viewer; approvals only by signed link | slice | 20 |
| **KSoR** — expert's approved rules in `venture/ksor/` | The only source of rules the worker trusts; cited by document and version | slice (rules exist; search later) | 8 / 31 |
| **SSoR** — one append-only case file per matter | `matters` + `case_records`: claims with origin, decisions before actions | slice (schema) | 19 |
| **DSoR** — the governed door (`src/dsor/`) | One port, adapters (`native-neon`, `fake` first); identity, authority, permission, idempotency, controls, decision-before-answer, intent-before-side-effect, exact money | slice (native + fake) | 17–18, 44 (external adapters) |
| Model router and paid check | Route by activity and data class; charge before heavy work | later | 32, 36 |
| Memory (pgvector) | Remembers facts, never decides | later | 42 |

## Layer 3 — trust

| Part | What it does | Status | Step |
| --- | --- | --- | --- |
| Better Auth with organization plugin | Sign-in, companies, roles, invitations | slice | 20 |
| Tenant module | Company from session, re-checked in DB, `set_config` per transaction | slice | 20 |
| Row-level security in Neon | Database blocks cross-company reads | slice | 5, 20 |
| Cross-tenant test suite in CI | Two made-up companies can never reach each other | slice | 30 |
| Audit log, security review, evals | Who did what; Promptfoo golden sets; red team | later (evals exist from 16) | 24, 32, 33 |

## Layer 4 — data and infrastructure

| Part | What it does | Status | Step |
| --- | --- | --- | --- |
| Neon Postgres (shared tables, forced RLS) | All customer records; pgvector later | slice | 5, 20 |
| Durable Objects (SQLite-backed) | Conversation state for the worker | slice | 18 |
| Cloudflare Workflows, Queues, Cron | The close, at-least-once delivery, schedules | slice | 19 |
| Cloudflare Workers, AI Gateway | One Worker; model access routed and metered | slice (Worker) / later (Gateway) | 5 / 32 |
| Stripe | Billing | later | 36 |
| Customer systems (QuickBooks, Xero) | Reached **only** through the DSoR door | later | 44 |

## The book's six layers, three records

| Book layer | Ledger Desk part | Notes |
| --- | --- | --- |
| **Channels** connect | WhatsApp, signed links, MCP in Claude/ChatGPT | Face 1 and face 2 |
| **Runtime** executes | Pi Durable worker, Workflows, Queues | One object per conversation |
| **Memory** remembers | Neon (later pgvector) | Never decides |
| **KSoR** knows | `venture/ksor/` expert-approved rules | Cited, never invented |
| **SSoR** tracks | `matters` + `case_records` case file | Origin on every claim |
| **DSoR** acts | `src/dsor/` port + adapters | Evidence with every decision |

## The ownership line

Above the line: the host AI apps own the chat, the model and the conversation UI. Below the line everything is ours: both faces, the core, trust, data. A customer record never lives only inside a chat; a rule never lives only in one face; memory never decides.

## The mirror rule (external adapters, step 45)

When a customer's books live in their own system (QuickBooks Online first, reached through the DSoR adapter), **the vendor's records are the truth**:

- **Read live, write once.** Every write is preceded by a fresh read of the vendor's state, because the accountant may change records there directly. A timeout is `OUTCOME_UNKNOWN`: never retried blindly, reconciled by looking the entry up by its idempotency key, and settled by a person when the lookup cannot.
- **Kept in Neon (the mirror):** only what the product needs to work and to prove itself - our audit log of every action (decisions, intents, outcomes), the embeddings step 32's search by meaning uses (each with its source ID and a last-synced time), and the golden-set fixtures used by evals and tests. It is never the truth for the books.
- **Refresh:** from the vendor's change notifications (webhooks or a change feed) plus a nightly check that lists anything new, changed or deleted.
- **Stale, never guessed:** an entry older than the mirror's limit is marked stale and is not used to answer - the product reads it live from the vendor instead, or says it cannot.

## Flags (things this architecture must not become)

- A rule written in only one face — rejected: one tool layer, both faces call it.
- A rule anywhere but the KSoR — rejected: approved knowledge lives in `venture/ksor/`.
- Memory deciding anything — rejected: memory is context, the door decides.
- A customer record only inside a chat — rejected: Neon with RLS is the store; the DSoR door is the only way in and out.
