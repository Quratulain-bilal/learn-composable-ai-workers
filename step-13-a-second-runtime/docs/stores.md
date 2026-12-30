# Stores of customer data

Every place customer data lives or passes through, its tenant key, and how it is deleted (step 30, book 35.7).

| # | Store | What it holds | Tenant key | Deleting it |
| --- | --- | --- | --- | --- |
| 1 | Neon Postgres (`migrations/0025_usage_rows.sql`, `0026_feedback_items.sql`) | usage rows, feedback items; in production also the platform tables | `company_id` + RLS on `app.current_company_id` | `DELETE ... WHERE company_id = $1` as `ledger_worker`; verify count = 0 |
| 1b | Neon Postgres: `documents` and `passages` (`migrations/0031_documents_passages.sql`) | uploaded policies and rulings split into passages, with embeddings (pgvector) | `org_id` + forced RLS on `app.current_company_id` | delete by `org_id`; passages cascade from their document |
| 1c | Neon Postgres: `knowledge_passages` | the expert's approved rules (not customer data) | none - the same for every company; read-only for the app | not a customer's data; republished from the admitted rules only |
| 1d | Neon Postgres: `audit_log` (`migrations/0032_audit_log.sql`) | sign-ins, role changes, approvals, exports, deletions, admin actions (append-only) | `company_id` + forced RLS; owner-only read | never updated or deleted; ages out by retention |
| 2 | Case file Durable Object (`CASE_FILE`, `CaseFileDO`) | matters and case records (append-only) | one DO per company/matter (`company:` prefix) | erase personal columns, **append an erasure record**; keep the matter's shape and decisions |
| 3 | Coordinator Durable Object (`COORDINATOR`) | budget, lock, stop switch | one DO per company | `deleteAll()` on the company's DO |
| 4 | Review-draft Durable Object (`REVIEW_DRAFT`) | half-finished reviews | `org:<companyId>:user:<userId>` | `deleteAll()` for each object of the company |
| 5 | Worker Durable Objects (`PI_WORKER`, `SDK_WORKER`) | per-conversation history and memory | one DO per conversation, named from company + conversation | `deleteAll()` for the conversation (or every object of the company) |
| 6 | Workflow instances (`MONTHLY_CLOSE`) | close run state and events | instance id `company_<cid>_close_<yyyy-mm>` | terminate instances for the company; workflow logs follow the platform's retention |
| 7 | Usage / decision / intent / evidence stores (`src/dsor`, `src/usage`) | what the door decided, what it attached | `companyId` on every record | in production the Neon tables (#1); in-memory stand-ins cleared per company |
| 8 | Receipt files | the owner's receipt photos/PDFs | `org:<orgId>` prefix (R2 planned) | delete every object under the company's prefix. **Note:** no R2 binding is configured yet, so receipts currently live in the evidence store (#7) |
| 9 | Messaging channel (`src/channels/whatsapp`, `PhoneLinkStore`) | phone number â†” company link, one-time codes | the linked company | unlink the phone number; codes expire |
| 10 | API keys (`src/platform/api-keys.ts`) | hashed key, scopes, company | `companyId` | revoke (key is refused at once); hash rows deleted with the company |
| 11 | MCP server (`/mcp`) | nothing of its own; stateless per request | none needed (session only) | nothing to delete; covered by #1-#8 |
| 12 | AI Gateway logs (`ledger-desk`) | request/response metadata and payloads | **none by default** (account-level) | set log retention / `log_management`; add tenant metadata to filter. âš  no tenant key |
| 13 | Worker observability logs (`observability.enabled`) | console output and request metadata | **none by default** | platform log retention. âš  no tenant key; keep customer text out of logs |
| 14 | Model providers (Groq, Workers AI) | prompts and answers sent for inference | **none we control** | per provider terms; we cannot delete their copies. âš  no tenant key |
| 15 | Messaging platform (Meta/WhatsApp) | copies of messages on their side | their account model | per their terms; we cannot delete their copies. âš  no tenant key |
| 16 | AI Gateway cache | cached model answers | none (cache is off: `cache_ttl` 0) | nothing cached today; purge the gateway if turned on |
| 17 | Neon Postgres: `privacy_placeholders` (`migrations/0045_privacy_placeholders.sql`) | the real values behind masked placeholders (itself personal data) | `company_id` + RLS on `app.current_company_id`; every query passes the company as a parameter | `DELETE ... WHERE company_id = $1` (deletion scripts); the retention job deletes rows older than 7 days |

## Stores with no tenant key (honest gaps)

- **#12 AI Gateway logs**, **#13 observability logs**: account-level by default. Mitigation: add company metadata to gateway requests and keep customer text out of logs; use log management limits.
- **#14 model providers**, **#15 messaging platform**: outside our control. Stated in `deletion.md`.

## Rule

Every store we own has a tenant key and a deletion path. Every store we do not own is named, with what we can and cannot do.


