# Personal-data flows

Every flow in which customer text goes somewhere, what personal data it can carry, whether the destination needs it, and the action chosen for it (step 31). The action column is policy: the founder's AI co-founder drafted each action from `privacy-filter-eval.md` and the store list in `stores.md`, and the founder reviews it before the step is signed off. The two hardest choices are in `venture/docs/decision-log.md`.

Actions: **pass** (the destination is allowed it and needs it) · **mask** (replace spans with a label) · **mask and restore** (numbered placeholders, mapping in our own database, real values put back only in code) · **route** (send to a model whose data class allows it) · **refuse**.

| # | Flow | Where it goes | What personal data it can carry | Does the destination need it? | Action |
| --- | --- | --- | --- | --- | --- |
| 1 | Worker conversation request (Pi Durable DO, each model call) | Model provider through AI Gateway (`ledger-desk`) | Owner messages, receipts text, bank lines, names, phones, accounts | No - the model needs the business fact, not the identity | **mask and restore** (keeps `private_date`: measured below) |
| 2 | Worker conversation response | Back into the conversation DO | The model's answer (may echo masked or invented values) | Yes, it is the answer | **pass** |
| 3 | MCP tool calls (connector face) | Tool layer, then the door | Whatever the caller put in the arguments | The door needs the record; the model needs the result | **mask and restore** on anything sent onward to a model; **pass** inside the company's own tenant context |
| 4 | Worker log lines (`logCall`, `mcpMethod`) | Cloudflare observability logs | Identifiers only today: companyId, tool name, correlationId, traceId, ok | No | **pass, under the rule**: never record contents; any future log of text must mask first |
| 5 | OpenTelemetry traces (`mcp.tool` spans) | Workers Observability | Span names, timings, correlation/trace IDs | No | **pass, same rule** |
| 6 | AI Gateway logs (`ledger-desk`) | Cloudflare account-level logs | Request/response bodies and metadata | No - and it has no tenant key | **mask** before the request leaves us, plus log-management limits (the gateway's own copy is outside our deletion control; `stores.md` #12) |
| 7 | WhatsApp webhook (inbound message text) | `src/channels/whatsapp.ts` → conversation | Full message text as the owner typed it | Yes - it is the input; the identity comes from the verified phone link, never the text | **mask and restore** for anything forwarded to a provider |
| 8 | Eval sets (`evals/*.jsonl`, edge cases) | Repository | Synthetic made-up values; expert edge cases are business text | Yes, for measuring | **pass** for synthetic; **refuse** real pilot text (never goes in an eval set) |
| 9 | Search index (`documents`, `passages`, `knowledge_passages`) | Neon with forced RLS; embeddings via Workers AI | Customer policy documents, the expert's rules | Yes, inside the tenant's own database | **pass** (stays in our RLS database; only embeddings leave, to Workers AI); query text to a model: **mask** |
| 10 | Worker memory (`src/learning`, from step 43) | Neon, per company | Learned facts that may quote customers | Only the business fact | **pass** for expert-approved rules; **mask** for customer-derived memory before it reaches a model |
| 11 | Receipt files and case records (DSoR, SSoR) | Evidence store / R2, case-file DO | Receipts, payees, decisions | Yes - governed records the close needs | **pass** inside the door; the model sees **masked** text, and the payee is restored by code from these records |
| 12 | Usage rows (`src/usage`) | Neon `usage_rows` | Numbers and identifiers, no contents | N/A | **pass** (no text by design) |
| 13 | Placeholder mapping (this step) | Neon `privacy_placeholders`, RLS by company | The real values themselves - it is personal data | Only code that restores needs it | **stored masked form only**, retention **7 days** |

## Retention of the placeholder mapping

The mapping exists only so that code can put a real value back into a record it is posting (flow 11). That happens inside one close run, so the mapping is kept **7 days** and then deleted by the scheduled job (`deleteExpiredPlaceholders`), which has a test. It is added to `stores.md` and to both deletion scripts.

## Operating points (per flow, chosen from `privacy-filter-eval.md`)

| Flow kind | Threshold | Why |
| --- | --- | --- |
| Text going to a model provider (flows 1, 3, 7) | **0.3** | A miss is the expensive mistake there: the destination may not see personal data. Rules cover the fixed formats the model misses. |
| Logs, traces, gateway (flows 4, 5, 6) | No text passes; if ever, **0.7** | False marks would hide real content in noise; the rule is to not log text at all. |
| Eval sets and documents (flows 8, 9) | **0.5** | Balanced: a masked business name costs a little, a missed name costs a leak into the indexes. |

## One measured exception: dates stay

Run through the filter, the worker's golden five lose the month token in 2 of 5 questions (`October 2026 (2026-10)?` at 0.788, `September 2026 (2026-09)?` at 0.977, both marked `private_date`) - and the worker cannot answer a month question without the month. The date label's precision on our corpus is 0.143 anyway. So provider flows keep `private_date` spans (`keepLabels`), and a flow that handles dates of birth (payroll) must not. The full golden-set accuracy comparison is still to run.

## When the filter cannot answerFail closed, per the README's rule: a flow marked mask, mask-and-restore or refuse **refuses** the text when the filter is down - it never sends it unfiltered (test: `test/privacy/privacy.test.ts`, "the filter is down"). A flow marked pass is unaffected because it never depended on the filter.
