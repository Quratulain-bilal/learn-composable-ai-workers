# Step 19 notes: Get Paid and Pay Through Agents

Workers: (deploy and paste your `bricks-step-19-<part>` URL here)
Resources: Neon branch `bricks-step-19` (from `bricks-step-18`) — fill in after deploy
Runtime: (per manifest)
Route: On my own
Hours: in class 0 · at home ___ · total ___

## What I built and how to run it

Step 19 adds commerce contract, pay switch (fail-closed), mandates bound to revision, payment staging/authorize/door idempotency, checkout adapter (ACP-style stand-in), provider-event intake/reconciliation, and commerce evals.

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Checkout + rail (design call) | A) Expose ACP-style checkout adapter first (delegated token/test mode) behind one commerce contract; pay suppliers via provider stand-in/test rail with idempotency keys (Pakistan-safe, no live Stripe account needed). B) UCP-first. C) real Stripe live rail. | Me (A) | A fits Pakistan constraint, keeps contract protocol-agnostic, and satisfies test-mode-only rule. UCP can plug behind same contract later. No live keys allowed. | Switch/add UCP when buyer agents require it; switch rail when compliant local rail available. |
| Mandates / caps | A) Closed mandate for supplier payment above routine threshold or changed facts; open mandate only for named payees with per-payment/per-day/per-payee caps, expiry, and balance-floor check. B) open mandate for everything. | Me (A) | Prevents draining by many small payments and stale-approval payment. | Tighten to closed-only if incidents occur. |

**Design-call details (A):**
- Pay switch per company (`off` default). Unset/unreadable => off. Checked by authorize before any money moves.
- Amounts/payees/ids from records only. Model/buyer/partner cannot set amount/payee/bank account.
- Mandate bound to exact payment hash + record revision + payee from vendor master. Any new revision (bank event/bill change/payee change) voids mandate.
- Balance floor checked on resulting state (payroll covered). Caps checked per payment/payee/day.
- Idempotency key on every pay/checkout completion; provider timeout => unknown then provider check before retry.
- Provider signed events enter via intake; money marked moved only on signed event. Duplicate event deduped.
- Buying agent gets only its own open invoices/prices computed from contract; no other client data.

## Challenge (my answer)
1. Open mandate drain: per-payment/per-payee/per-day caps + expiry + floor on resulting state.
2. Settlements land 14:55 Monday short: revision/floor recheck at pay time => refuse, one clear inbox item.
3. Buyer learns nothing about other clients: mapped to own company, server-issued ids only.
4. If buyers move to UCP: keep commerce contract stable, swap checkout adapter.

## Evidence

- `npm run typecheck` — PASS.
- `npx vitest run tests/commerce/commerce.test.ts` — PASS (6/6).
- Built: `src/contracts/commerce.ts`, `commerce/sunrise-bakery.yaml`, `src/commerce/service.ts`, `evals/cases/commerce/commerce.yaml`, `evals/commerce-report.md`, `scripts/reconcile.ts`.
- Simulation/test mode only. No real money. Provider stand-in (no live Stripe keys). Buying agent simulated.
- Key drills evidenced by tests: pay switch off blocks; stale revision/floor blocks; timeout+idempotency prevents double pay; bad signature rejected/duplicate deduped; buyer scoped + amount mismatch refused.
- Deploy: `bricks-step-19-worker` https://bricks-step-19-worker.annashah.workers.dev (`/healthz` ok). Cron trigger limit 10072 (worker/workflows deployed). Test mode/simulation only.

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
