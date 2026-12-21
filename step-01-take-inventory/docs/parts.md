# Parts library - what customers ask, and what answers it

From the pilot contracts of success, the interviews (INT-07/INT-08 bookkeepers with 7-12 shops), the connector eval intents (`evals/connector.jsonl`) and step 26 feedback. No customer names anywhere.

## Questions that arrived and had no screen

| Question (customer's words, condensed) | Where it came from | What would answer it |
| --- | --- | --- |
| "kitna kharcha hua, cash kitna bacha?" | pilot-01, pilot-02 | one figure with its source (cash), spend by category |
| "kis se lena hai?" (who owes us) | pilot-02 | a list to act on (receivables) |
| "mera mahina band kyun nahi ho raha?" | pilot-01 | a status board + the open questions list |
| "mere saare shops ke closes kahan hain?" | bookkeeper segment (7-12 shops) | a status board, one row per shop |
| "is mahine pichhle mahine se zyada kharcha hua?" | interviews | a comparison of two periods |
| "kaun supplier sabse mehnga hai?" | INT-07 | a comparison or table by supplier |
| "kaise chal raha hai poore saal me?" | INT-08 | a trend over months |

## The five approved parts

| Part | What it draws | Fixed data queries it may show |
| --- | --- | --- |
| `status_board` | One row per company: close status, open questions, exceptions, running job status (step 23 task state) | `close_status` |
| `comparison` | Two things side by side with a delta column | `spend_by_category` (two periods), `spend_by_supplier` (one period, top 5), `profit` (two periods) |
| `trend` | A small line/bar of one metric across months | `monthly_spend`, `monthly_profit` |
| `action_list` | Rows to act on, each one a click from the step 22 review screen | `open_questions`, `exceptions`, `receivables` |
| `figure` | One number, large, with its period, as-of date and source | `cash_position`, `profit` (one period) |

## The fixed list of data queries (the enum the model chooses from)

`close_status`, `open_questions`, `exceptions`, `spend_by_category`, `spend_by_supplier`, `profit`, `cash_position`, `monthly_spend`, `monthly_profit`, `receivables`

Each query is served by the server as the signed-in person through the tenant module and role contract - the model names a query, never SQL, a company, or a filter expression.

## What the parts do NOT answer (deliberate)

- Anything needing a free-form chart or a page the model writes: that is the open way, refused (20.10).
- Cross-client figures for an accountant: served only for the companies they serve, from the same `status_board` query with a company filter the server applies from the membership store - never from model input.

## Why not fewer parts

`figure` and `trend` both show one metric, but a customer asking "cash kitna bacha" wants one big number with its source, and "kaise chal raha" wants the shape over months. Merging them would make one part do two jobs and test worse.
