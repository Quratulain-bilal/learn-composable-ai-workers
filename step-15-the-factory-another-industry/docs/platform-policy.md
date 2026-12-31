# Platform policy

My decisions about who may see what and do what. Enforced in code (`src/platform/contracts.ts`), checked on every tool call.

## Data classes

| Class | Examples | Never |
| --- | --- | --- |
| `public` | tool descriptions, the academy docs | nothing sensitive |
| `customer-financial` | transactions, totals, bank lines, receipts, closes | never leaves the customer's tenant |
| `personal` | a person's name, phone, email, address | never in Git, never to a model not allowed below |

## Workers (definitions)

| Worker | Job | Tools | Data classes |
| --- | --- | --- | --- |
| `categorizer` | suggest a category for a bank line | `suggest_category`, `list_transactions` | `customer-financial` |
| `close` | run the monthly close | `start_close`, `get_close_status`, `list_exceptions`, `approve_close`, `post_entries` | `customer-financial` |
| `owner-questions` | answer the owner from the books | `ask_books`, `list_transactions`, `get_close_status` | `customer-financial`, `personal` |

Only `close` may post entries or approve. No worker may read another company's data.

## Models per data class

Draft from each provider's data terms — checked with a professional before a customer relies on it.

| Data class | Allowed models | Open-weight allowed? |
| --- | --- | --- |
| `public` | any registered model | yes |
| `customer-financial` | `groq/openai/gpt-oss-120b` (default), `groq/openai/gpt-oss-20b` (economy) | only on a host whose terms keep data out of training; Workers AI may be trialled |
| `personal` | `groq/openai/gpt-oss-120b` only | no |

Fallback stays inside the class: if no allowed model is left, **refuse**, never send.

## API scopes per role

| Role | Scopes |
| --- | --- |
| viewer | `read:transactions`, `read:close` |
| reviewer | viewer + `write:expenses`, `write:close` |
| owner | reviewer + `admin:keys`, `admin:webhooks` |

A key carries one company and its role's scopes only. Revoked keys are refused at once.

## Events a customer may subscribe to

- `close.ready` (a period closed; payload has period and status only)
- `close.needs_review` (open questions waiting)

Webhooks are signed, retried, and a repeated delivery is not acted on twice.
