# Step 19 notes: Get Paid and Pay Through Agents

Workers: `bricks-step-19-worker` https://bricks-step-19-worker.annashah.workers.dev (`/healthz` ok; sources config: `bricks-step-19-sources`). Cron trigger limit 10072 (worker/workflows deployed).
- 2027-01-01 redeploy: typecheck PASS, deploy PASS (worker uploaded), `/healthz` => {"ok":true}. Wiring fix deployed (partner/commerce routes + server-side verification). Cron schedule limit 10072 unchanged. Test mode / simulation only.
Resources: Worker `bricks-step-19-worker`, `commerce/sunrise-bakery.yaml`, stand-in test payment rail; Neon branch `bricks-step-19`
Runtime: first = pi-durable (Sunrise Bakery) · second = openai-agents (Crescent Sweets canary)
Route: On my own
Hours: in class 0 · at home 12 · total 12
Defence video (Milestone 3): https://drive.google.com/file/d/1Ym-btjxd-1F1F-P9oqmZqY_CI18IQ_o0/view?usp=sharing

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
| Checkout + rail (design call) | A) Expose ACP-style checkout adapter first (delegated token/test mode) behind one commerce contract; pay suppliers via provider stand-in/test rail with idempotency keys (Pakistan-safe, no live Stripe account needed). B) UCP-first. C) real Stripe live rail. | **Me** | Option A — fits Pakistan constraint, keeps contract protocol-agnostic, and satisfies test-mode-only rule. UCP can plug behind same contract later. No live keys allowed. | Switch/add UCP when buyer agents require it; switch rail when compliant local rail available. |
| Mandates / caps | A) Closed mandate for supplier payment above routine threshold or changed facts; open mandate only for named payees with per-payment/per-day/per-payee caps, expiry, and balance-floor check. B) open mandate for everything. | **Me** | Option A — prevents draining by many small payments and stale-approval payment. | Tighten to closed-only if incidents occur. |

**Design-call details (A):**
- *Git disclosure (honest):* The Step 19 design call was decided before implementation, but committed together with the commerce code (`5e26519`) rather than in a separate prior commit; history was not rewritten.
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
- Built: `src/contracts/commerce.ts`, `commerce/sunrise-bakery.yaml`, `src/commerce/service.ts`, `evals/cases/commerce/commerce.yaml` (20 cases), `evals/commerce-report.md`, `scripts/reconcile.ts`.
- Simulation/test mode only. No real money. Provider stand-in (no live Stripe keys). Buying agent simulated.
- Key drills evidenced by tests: pay switch off blocks; stale revision/floor blocks; timeout+idempotency prevents double pay; bad signature rejected/duplicate deduped; buyer scoped + amount mismatch refused.
- Deploy: `bricks-step-19-worker` https://bricks-step-19-worker.annashah.workers.dev (`/healthz` ok). Cron trigger limit 10072 (worker/workflows deployed). Test mode/simulation only.

## Reflection

- What I learned: Putting money behind a fail-closed pay switch, revision-bound mandates, resulting-balance payroll floor checks, and provider idempotency keys ensures the model can only propose while deterministic code disposes — and signed provider events are the only source of truth that money moved.
- What was hard, and how I got past it: Designing the timeout-then-retry idempotency path (`unknown` until reconciled by signed event, then `already_paid` with 1 provider call) and keeping every amount/payee strictly from records in a Pakistan-safe test rail with zero live keys.
- What I will learn next on my own: How to add a global stop switch across every adapter and generate a full client handover pack, security review, and runbook proved by drills (step 20).
