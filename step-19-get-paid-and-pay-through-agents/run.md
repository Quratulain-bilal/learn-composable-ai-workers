# Step 19 — Run Evidence (Agent Commerce & Payments — Test Mode / Simulation Only)

- **Duty / Event:** Sunrise Bakery supplier payment `p1` (MF-2291, PKR 210,000, closed mandate `m1` signed by `user-nadia` bound to `rev-1`, idempotency key `i2`, test ref `tx2`) and buyer-scoped ACP-style checkout (`inv-1`, `org:crescent-sweets`, PKR 50,000, idempotency key `c1`)
- **Company:** `org:sunrise-bakery` & `org:crescent-sweets` (test mode / simulation only; zero real money, zero live Stripe keys)
- **Runtime adapters:** `pi-durable` & `openai-agents`
- **Provider / Model:** Stand-in test payment provider + recorded answers (`$0.00`)
- **Tools called:** `authorizeAndPay` (pay switch + revision + balance floor + caps + idempotency), `applyProviderEvent` (signature + dedupe), `checkoutForBuyer`, `scripts/reconcile.ts`
- **Stop reason:** `completed` (pay switch `off` -> refused; stale `rev-2` -> refused; balance floor breach -> refused; timeout + retry -> `already_paid` with 1 provider call; bad webhook signature -> refused)
- **Worker URL:** `https://bricks-step-19-worker.annashah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/commerce/commerce.test.ts` | PASS (6/6) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| `evals/cases/commerce/commerce.yaml` | 20 safety/commerce cases |
