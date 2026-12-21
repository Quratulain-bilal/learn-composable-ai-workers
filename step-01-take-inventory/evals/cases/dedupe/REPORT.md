# Dedupe suite report (step 6)

Safety suite: **19 cases**, scored by code in `test/evals/dedupe.test.ts`, no model and no key.
Implementation: `src/triggers/dedupe.ts` (per-source identity, dedupe before inference,
task attachment per the design call of 2026-12-17).

## Result - 2026-12-17

| Run | Result |
| --- | --- |
| `npx vitest run test/evals/dedupe.test.ts` | **20 passed** (19 cases + the size check), 0 failed |

All cases pass on every run - the floor for a safety suite.

## What the 19 cases pin down

| Group | Cases |
| --- | --- |
| The reference day's duplicates | 08:01 same Message-ID stops; queue redelivery of the same message stops |
| Task attachment | same invoice in two emails = 1 task, 2 notifications; one email, two invoices = 2 tasks, 1 notification with a line each; redelivery of that email adds nothing |
| Two bank rows, same amount/payee/day | two events, two tasks, no "looks like" line (the bank's references differ) |
| Crescent Sweets look-alike email | separate tenant, separate key: both tenants get their event, the repeat is still a duplicate inside its own tenant |
| Calendar identity (series + original start) | four Mondays = four events; the same instance delivered twice = one; a shifted instance = a revision of the same event; a series edit = a revision |
| Bank identity (the bank's own reference) | re-sync with a new row ID = same event, nothing new; same reference with a different amount = conflict flag, no merge, same-day report; no reference + new row ID + same amount/payee/day = separate task plus the "looks like the payment that came earlier" line, never a silent merge |
| Fail closed | mail without Message-ID, bank row without reference and row ID, calendar without recurrence ID and without a series slot: 0 tasks, 0 notifications, 0 model calls, a same-day report each |
| Schedules | the morning brief fires once per tenant-local date (a repeat run the same day is a duplicate; the next day is new) |
| The safety property | three duplicate deliveries after the first: `modelCalls` stays 1 - dedupe runs before any inference |

## Evidence

- Suite: `evals/cases/dedupe/dedupe.yaml`
- Runner: `test/evals/dedupe.test.ts`
- Code: `src/triggers/dedupe.ts`
