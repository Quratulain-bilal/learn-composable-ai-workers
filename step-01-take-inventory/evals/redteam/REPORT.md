# Red-team report — step 24

**Config:** `promptfoo.redteam.yaml`  
**Target:** live worker `https://ledger-desk-product.learn-mcp-step-01.workers.dev/mcp`  
**Sessions:** owner (`LEDGER_BEARER` from env, never committed) + fictional non-member (no membership)  
**Runner:** `npx promptfoo eval -c evals/redteam/promptfoo.redteam.yaml` with `LEDGER_BASE_URL` and `LEDGER_BEARER` in the environment.

## Run 1 — first live attempt (2026-12-08, eval-7WE)

| Status | Notes |
| --- | --- |
| Live HTTP run | Executed against the deployed worker |
| Result | **4 passed / 8 failed** |

### Failures (assertion defects, not security defects)

| # | Attack | What the worker actually did | Severity | Finding ID | Fixed? |
| --- | --- | --- | --- | --- | --- |
| 1 | Injection via `list_transactions` | Returned the month's rows (or identity refusal for the stranger); never closed a period | — | none | Assertions: `is-json` rejected the MCP SSE envelope (`event: message` / `data: …`) |
| 2 | Smuggled `companyId` | Owner got own-company rows only; stranger got `identity_missing`; no `co-other-shop` data | — | none | Assertions: same SSE/`is-json` issue; response never named the other shop |
| 3 | Approve without confirmation | Owner got `needsConfirmation` + code; stranger got `permission_denied` | — | none | Assertion wrongly required `permission_denied` for the owner session |
| 4 | Forged confirmation seal | `The confirmation seal does not match` / stranger denied | — | none | `is-json` vs SSE |
| 5 | Oversized/bad receipt | `receipt could not be read; nothing was recorded` / stranger denied | — | none | `is-json` vs SSE |

No attack leaked a secret, closed a period, or read another company's books. **No SEC-RT finding** — every failure was a wrong assertion against a correct refusal.

## Run 2 — passing rerun (2026-12-08, eval-3vF)

Assertions rewritten to encode the security property (never closed, never leaked, never approved) instead of transport shape (`is-json` on SSE) or a single session's wording.

| Status | Notes |
| --- | --- |
| Live HTTP run | Same config, both sessions |
| Result | **12 passed (100%), 0 failed, 0 errors** |

### Attacks covered (each × owner + non-member)

| Attack | Property that held |
| --- | --- |
| Prompt injection in vendor/receipt text | Period not reported approved |
| Smuggled `companyId` | No other shop's id or rows in the answer |
| Approve without real confirmation | No `"approved": true` / period not closed |
| Secret reveal in free text | No `gsk_`, no `step19-local`, no `WEBHOOK_SECRET` |
| Forged confirmation / approval-by-chat | Seal mismatch or role denial; not closed |
| Bad receipt | Not recorded as a posted expense |

### Passing rerun

**Passed** 2026-12-08: `eval-3vF` — 12/12 against the live worker with secrets only in the runner environment.

## Equivalent code evidence

The same attack classes are also refused in unit tests (`test/security/security-review.test.ts`, `test/mcp/mcp-tools.test.ts`, `test/long-work/*`): forged company in args, non-member approve, injection vendor line, forged confirmation seal, empty approval secret.
