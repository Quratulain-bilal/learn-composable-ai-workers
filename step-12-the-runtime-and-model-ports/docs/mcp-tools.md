# MCP tools for Ledger Desk (step 21)

Design notes for the model: name, when to use / when not, inputs, output, errors, hints.
Tools live in `venture/product/src/tools/` — one definition, two callers (worker + MCP).

## Shared rule

No tool takes a company ID or user ID. The company comes from the signed-in session (tenant module) on every call.

## list_transactions

| Field | Value |
| --- | --- |
| Use when | User asks what was recorded, spent or received in a month |
| Do not use | Totals-only questions (use `ask_books`); other companies' data |
| Inputs | `month` (YYYY-MM, required) |
| Output | `{ month, entries[] }` with date, vendor, amount, currency |
| Errors | Invalid month format → fix and retry; empty list = no entries, not an error |
| Hints | `readOnlyHint: true`, `destructiveHint: false` |

## suggest_category

| Field | Value |
| --- | --- |
| Use when | Recording or reviewing an expense with no category |
| Do not use | When a category is already chosen; inventing rules |
| Inputs | `vendor` (1–200), `description` (1–500) |
| Output | `{ category, ruleDocument, ruleVersion }` or `{ needsExpert: true }` |
| Errors | Missing fields → schema error with what to fix |
| Hints | `readOnlyHint: true`, `destructiveHint: false` |

## ask_books

| Field | Value |
| --- | --- |
| Use when | How much / what for / cash left / profit / compare periods |
| Do not use | Approving or posting; other companies; arithmetic yourself |
| Inputs | `question` (1–500), optional `asOf` (YYYY-MM-DD) |
| Output | `{ answer, asOf, period, citations[], abstained }` — code computes exact decimals |
| Errors | Unanswerable → `abstained: true`, plain reason; never guess |
| Hints | `readOnlyHint: true`, `destructiveHint: false` |

Typed queries the code runs (model never does arithmetic):

- spend_by_category (period, category?)
- spend_by_supplier (period, vendor?)
- cash_position (asOf)
- profit (period)
- compare_periods (periodA, periodB)

## record_expense

| Field | Value |
| --- | --- |
| Use when | Owner states what they paid (ideally with receipt) |
| Do not use | Approvals; other companies; floats |
| Inputs | amount (decimal string), currency, vendor, category, occurredOn, optional receipt, idempotencyKey (≥8) |
| Output | expenseId, recorded, duplicate, evidence, question/approval when blocked |
| Errors | Unreadable receipt → ask for missing fields; threshold → waits for reviewer link |
| Hints | `readOnlyHint: false`, `destructiveHint: true` — needs reviewer+ |

## get_close_status

| Field | Value |
| --- | --- |
| Use when | "What's still open for October's close?" / close progress |
| Do not use | Starting a close; other periods without saying so |
| Inputs | `period` (YYYY-MM) |
| Output | `{ period, status, openQuestions, exceptions, asOf }` |
| Errors | Unknown period → status `not_started` with as-of date |
| Hints | `readOnlyHint: true`, `destructiveHint: false` |

## list_open_questions

| Field | Value |
| --- | --- |
| Use when | What the owner still must answer before close |
| Do not use | Answering them (use `answer_question`) |
| Inputs | `period` (YYYY-MM) |
| Output | `{ period, questions: [{ id, prompt, askedAt }] }` |
| Errors | None open → empty list, not an error |
| Hints | `readOnlyHint: true`, `destructiveHint: false` |

## answer_question

| Field | Value |
| --- | --- |
| Use when | Owner replies to an open close question |
| Do not use | Approvals; inventing answers the owner did not give |
| Inputs | `period`, `questionId`, `answer` (1–500), `idempotencyKey` (≥8) |
| Output | `{ questionId, recorded: true, period }` |
| Errors | Unknown questionId → what to do next; role below owner/reviewer → denied |
| Hints | `readOnlyHint: false`, `destructiveHint: true` |

## list_exceptions

| Field | Value |
| --- | --- |
| Use when | What did not match / needs a human in the close |
| Do not use | Fixing them without a decision |
| Inputs | `period` (YYYY-MM) |
| Output | `{ period, exceptions: [{ id, kind, detail }] }` |
| Errors | Empty = clean period |
| Hints | `readOnlyHint: true`, `destructiveHint: false` |

## approve_close

| Field | Value |
| --- | --- |
| Use when | Named reviewer signs off the close (via signed link path preferred) |
| Do not use | Viewer; chat-only text without session; another company |
| Inputs | `period`, `idempotencyKey` (≥8) |
| Output | `{ period, approved: true, approvedBy }` |
| Errors | Wrong role → denied; already approved → duplicate idempotent |
| Hints | `readOnlyHint: false`, `destructiveHint: true` — needs reviewer+ |

## request_approval

| Field | Value |
| --- | --- |
| Use when | Rule needs a named reviewer on a signed expiring link |
| Do not use | Executing the approval yourself |
| Inputs | matterId, reviewerId, summary, idempotencyKey |
| Output | approvalId, signedLink, expiresAt |
| Hints | `destructiveHint: true` |

## post_entries

| Field | Value |
| --- | --- |
| Use when | Close approved and journal must post |
| Do not use | Before approval; floats |
| Inputs | period, entries[] (exact decimals + currency), idempotencyKey |
| Output | posted, period, entryCount |
| Hints | `destructiveHint: true` |

## Resources

| URI | Content | Scope |
| --- | --- | --- |
| `ledger://accounts/chart` | Chart of accounts for the company | Caller's company only |
| `ledger://reports/{period}` | Month report (totals + entries) | Caller's company only |

## Prompt

| Name | Use |
| --- | --- |
| `prepare_monthly_close` | "Prepare this month's close" — runs get_close_status → list_open_questions → list_exceptions |

## Annotations

Every tool: accurate `readOnlyHint` and `destructiveHint`. Destructive tools require reviewer or owner (ROLE_CAN).
