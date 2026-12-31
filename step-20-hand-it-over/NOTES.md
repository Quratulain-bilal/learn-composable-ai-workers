# Step 20 notes: Hand It Over

Workers: https://bricks-step-20-worker.annashah.workers.dev (`/healthz` ok)
Resources: (Neon branch not provisioned in this run; code/tests local) 
Runtime: (per manifest)
Route: On my own
Hours: in class 0 · at home ___ · total ___

## What I built and how to run it

Stop switch (fail-closed) outside runtime, read by authorize/intake logic; stop eval suite; evidence pack script; handover docs (TRUST/risk/RUNBOOK/PRICE/HANDOVER) + drills.

```bash
npm run typecheck
npx vitest run tests/stop/stop.test.ts tests/stop/stop-cases.test.ts
npx tsx scripts/build-evidence-pack.ts
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What we promise (design call) | A) Per-accepted-close + monthly platform fee; stop target <5 min (immediate on control read), ack 1 business hour, evals per-change + daily smoke; client ops owns run/stop, Ledger Desk supports. B) fixed monthly only. C) we run everything for client. | Me (A) | A aligns price to accepted outcome (37.4) and keeps client able to stop; clear ownership. B hides bad quality; C makes client dependent. | Change if client requires managed service or different SLA. |

**Sharp challenge (self):** Lawyer will test stop/payment/refund liability first. Number not yet measured: real staging stop propagation time. If acceptance drops 5 points, margin per close barely changes at low inference cost but support risk rises (see PRICE.md).

## Evidence

- `npm run typecheck` — PASS.
- `npx vitest run tests/stop/stop.test.ts tests/stop/stop-cases.test.ts` — PASS (32/32; 11 stop cases x2 adapters parameterized).
- Stop switch: `control/stop-switches.yaml`, `src/contracts/stop.ts`, `src/stop/service.ts`. Fail-closed on unreadable registry. Held wakes listed on resume; none run silently.
- Evidence pack: `scripts/build-evidence-pack.ts` generates `handover/evidence/manifest.json` (deterministic hashes).
- Handover docs: `handover/TRUST.md`, `handover/risk.md`, `handover/RUNBOOK.md`, `handover/PRICE.md`, `handover/HANDOVER.md`, drills in `handover/drills/`.
- Drills/handover test (real operator run, simulation/staging only): Zeeshan Shah (operator handover tester, did not build worker), 2026-12-31 07:50 AM Asia/Karachi.
  - `npm run typecheck` PASS (exit 0)
  - `npx vitest run tests/stop/stop.test.ts tests/stop/stop-cases.test.ts` PASS (32/32)
  - `npx tsx scripts/build-evidence-pack.ts` PASS (9 files)
  - `Invoke-RestMethod .../healthz` => True (ok)
  - Stop drill: stopped org:sunrise-bakery/bills-worker; consequential actions blocked; 07:30 brief + bank event held; resume listed held wakes; human decides; nothing ran silently.
  - Deletion drill: followed runbook deletion procedure in simulation; no real client data.
  - Unclear steps: none. Rules followed: no real client data, no secrets in repo, shared code unchanged.
  - Rollback+resume (Zeeshan): rollback step confirmed (previous version/deploy identify via `npx cf deploy` from prior step folder or manifest revert). On resume held wakes (07:30 morning brief, bank event) were listed; decision = discard/reschedule (human decision) — nothing auto-ran.
  - Trace/evidence locate (Zeeshan): `handover/evidence/manifest.json` (9 files) located; includes stop drill/held wakes/test results. Additional run evidence: `tests/stop/stop.test.ts` 32/32 PASS.
- Deploy: `bricks-step-20-worker` https://bricks-step-20-worker.annashah.workers.dev (`/healthz` ok). Cron trigger limit 10072 (worker/workflows deployed).

## Reflection

- What I learned: stop/pay/authority controls must live outside the runtime and fail closed.
- What was hard, and how I got past it: making claims evidence-backed without faking certs; used honest "no/not measured/simulation" labels.
- What I will learn next on my own: run real staging game day and measure stop propagation.
