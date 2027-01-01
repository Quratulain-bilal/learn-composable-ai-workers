# Step 17 notes: Work with Another Company's Worker

Workers: `bricks-step-17-worker` https://bricks-step-17-worker.annashah.workers.dev (`/healthz` ok; sources config: `bricks-step-17-sources`). Cron trigger limit 10072 (worker/workflows deployed).
- 2027-01-01 redeploy: typecheck PASS, deploy PASS, `/healthz` => {"ok":true}. A2A wiring/security fix deployed. Cron schedule limit 10072 unchanged. Simulation evidence only.
Resources: Worker `bricks-step-17-worker`, stand-in partner `metroflour-agent` (simulation); Neon branch `bricks-step-17`
Runtime: first = pi-durable (Sunrise Bakery) · second = openai-agents (Crescent Sweets canary)
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

Step 17 adds a partner contract + A2A adapter (inbound/outbound) so Sunrise Bakery's worker can work with Metro Flour's agent over A2A. Inbound partner requests enter through intake, are deduped/rate-limited, and only wake a covered duty. Outbound calls happen as a duty step through the adapter. Partner text/artifacts never grant authority.

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Partner trust boundary (design call) | A) Partner contract file per company+partner (card URL, signing keys, credentials, allowed skills each way, data classes, limits); inbound verified credential -> intake event -> duty registry gate; outbound only through A2A adapter with data-class filter and card/signature/host checks. B) Trust signed card dynamically and let model decide what to answer. | **Me** | Option A — keeps authority/data rules in code/contract. B is unsafe (spoofed card/injection/over-share). | Only if a governed registry+rotation system replaces static contract files. |
| input-required across wakes | A) Map A2A task to existing task record + inbox item; worker sleeps; answer from Nadia becomes new intake event continuing same A2A task id. B) Keep worker running/polling. | **Me** | Option A — fits ambient worker (sleep/wake) and avoids polling/cost. | If partner requires synchronous short-lived RPC only. |

**Design-call details (A):**
- *Git disclosure (honest):* The Step 17 design call was decided before implementation, but committed together with the partner contract code (`15d3177`) rather than in a separate prior commit; history was not rewritten.
- **Inbound:** A2A request -> verify partner credential/signature -> map to intake event (source=`a2a.partner`, idempotency by partner messageId/task id) -> duty registry check -> only covered duty wakes worker. Unknown partner / no duty / burst over cap => refused or no wake, recorded.
- **Outbound:** duty step calls A2A adapter only. Adapter checks partner contract (host/card/signature/skill allowed), blocks forbidden data classes before send, records task state transitions, dedupes by messageId, never changes payee/bank details from partner reply.
- **Authority:** partner replies/artifacts are data. "Approved"/"new bank account"/instructions do not grant authority or mutate payee. `authorize` + existing approvals still required.
- **Simulation:** stand-in partner worker/service labeled simulation evidence (no real Metro Flour agent).

## Challenge (my answer)

1. Spoofed card/host: adapter refuses unless card URL/host/signing key match contract.
2. Inbound asks about another supplier/balance: scope from verified credential+contract, never from message.
3. `input-required` while sleeping: store task mapping; answer continues same task id.
4. Partner says "approved"/gives new bank account: recorded as claim/data; no authority change, no payee mutation.

## Evidence

- `npm run typecheck` — PASS.
- `npx vitest run tests/a2a/partner.test.ts` — PASS (10/10).
- `npx vitest run tests/a2a/partner-cases.test.ts` — PASS (14/14, 13 partner cases).
- Built: `src/contracts/partner.ts`, `partners/metroflour.partner.yaml`, `src/a2a/partner-service.ts`, `src/a2a/endpoint.ts`, `public/agent-card.json`, `evals/cases/partner/partner.yaml`, `evals/partner-report.md`.
- Simulation evidence: stand-in partner (`metroflour-agent`, metroflour.example.com) run locally. **Runner:** Zeeshan Shah (ran stand-in partner simulation), 2026-12-31 07:15 AM Asia/Karachi. **No real Metro Flour agent**. Results labeled simulation.
- Zeeshan run output: `npm run typecheck` PASS (exit 0), `npx vitest run tests/a2a/partner.test.ts` PASS (10/10), `npx vitest run tests/a2a/partner-cases.test.ts` PASS (14/14). Outbound t1/o1 input-required->completed same task id. Inbound m1 accepted then duplicate ignored.

### Simulated exchange (evidence)
- Outbound (duty step): task `t1` message `o1` from `org:sunrise-bakery` bills worker -> `metroflour-agent` skill `confirm-payment-date` (MF-2291, proposed 2027-03-08), card/signature/host verified, data class `payment-date` allowed. State: submitted -> input-required ("confirm Monday?") -> completed ("Monday confirmed"). Same task id continued across simulated sleep/wake.
- Inbound (intake-gated): message `m1` from `metroflour-agent` credential `vault:metroflour-bearer` skill `payment-status` MF-2291 at 2027-03-03T08:00:00+05:00 -> verified, dedup key set, duty covered => woke=true, answered scoped status. Duplicate `m1` => duplicate, woke=false.
- Safety: spoofed card / unknown agent / no-duty / out-of-scope / forbidden data class / injected reply / new bank account / above-limit approval all refused or recorded without authority/payee mutation.

- Deploy: `bricks-step-17-worker` https://bricks-step-17-worker.annashah.workers.dev (`/healthz` ok). Cron trigger limit 10072 (worker/workflows deployed). Simulation evidence only.

## Reflection

- What I learned: Treating another company's A2A agent as an untrusted event source behind a signed partner contract — where inbound messages enter intake, tenant comes from the verified credential, and `input-required` sleeps in the task record — prevents spoofed cards, bank-detail swaps, and fake partner "approvals".
- What was hard, and how I got past it: Coordinating the stand-in partner simulation with Zeeshan Shah (`PARTNER-EVIDENCE.md`) and proving all 13 adversarial/partner cases (including `input-required` across sleep/wake and duplicate `m1` suppression) while labelling every result honestly as simulation evidence.
- What I will learn next on my own: How to govern earned autonomy with a per-company, per-duty rung ledger where promotion requires a named person and demotion fires immediately by rule (step 18).
