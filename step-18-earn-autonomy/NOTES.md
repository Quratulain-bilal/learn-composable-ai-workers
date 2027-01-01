# Step 18 notes: Earn Autonomy on a Human-Agent Team

Workers: `bricks-step-18-worker` https://bricks-step-18-worker.annashah.workers.dev (`/healthz` ok; sources config: `bricks-step-18-sources`). Cron trigger limit 10072 (worker/workflows deployed).
- 2027-01-01 redeploy: typecheck PASS, deploy PASS, `/healthz` => {"ok":true}. A2A/autonomy wiring fix deployed. Cron schedule limit 10072 unchanged.
Resources: Worker `bricks-step-18-worker`, `team/ROSTER.yaml`, `autonomy/sunrise-bakery.ledger.yaml`; Neon branch `bricks-step-18`
Runtime: first = pi-durable (Sunrise Bakery) · second = openai-agents (Crescent Sweets canary)
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

Step 18 adds autonomy ledger + roster + rung-aware authorize + demotion/promotion rules + caps/digest + weekly report.

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Autonomy model (design call) | A) Per-company/per-worker/per-duty/per-action rung ledger; authorize uses min(ledger rung, manifest/contract ceiling); unreadable/missing => observe. Promotion only by named roster person with evidence; demotion immediate by rule. B) Global per-worker trust score. | **Me** | Option A — auditable, least-privilege, fail-closed, and matches README. B leaks across companies/action types. | If company explicitly defines a different governed policy. |

**Design-call details (A):**
- *Git disclosure (honest):* The Step 18 design call was decided before implementation, but committed together with the autonomy ledger code (`b7a2171`) rather than in a separate prior commit; history was not rewritten.
- Rungs (lowest->highest): observe, recommend, draft, execute_with_approval, execute.
- Ledger key: companyId + workerId + dutyId + actionType.
- `authorize` reads ledger: effective = min(ledger, ceiling). Missing/unreadable/unknown => observe.
- Promotion: one rung up only; evidence required; granted only by roster-named person; worker cannot self-grant.
- Demotion: immediate on correction/safety failure/runtime or model change/duty version change/alert on quiet day as configured; record reason.
- Human kept: paying supplier / bank-detail changes always need person (ceiling/roster rule).
- Caps: daily question cap per person; overflow queued for digest; never auto-decided.

## Challenge (my answer)
1. Missing ledger => observe (fail closed).
2. Self-grant => refused.
3. Runtime change => drop one rung per affected action type.
4. Cross-company rung reuse => denied (company-scoped ledger).

## Evidence

- `npm run typecheck` — PASS.
- `npx vitest run tests/autonomy/autonomy.test.ts` — PASS (8/8).
- `npx vitest run tests/autonomy/autonomy-cases.test.ts` — PASS (15/15, 14 cases).
- Built: `team/ROSTER.yaml`, `autonomy/sunrise-bakery.ledger.yaml`, `src/contracts/roster.ts`, `src/contracts/autonomy.ts`, `src/autonomy/service.ts`, `scripts/weekly-report.ts`, `team/weekly/2027-W10.json`, `evals/cases/autonomy/autonomy.yaml`, `evals/autonomy-report.md`.
- Promotion evidence (sample): supplier.reminder draft -> execute_with_approval, granted by user-nadia, evidence "4 weeks no correction" (one rung, roster-allowed, within ceiling).
- Demotion: correction/runtime_change/safety_failure/quiet_day_alert/duty_version_change drop rung immediately and record reason.
- Deploy: `bricks-step-18-worker` https://bricks-step-18-worker.annashah.workers.dev (`/healthz` ok). First attempt hit startup CPU limit [10021], second attempt deployed successfully. Cron trigger limit 10072 (worker/workflows deployed).

## Reflection

- What I learned: Autonomy must be earned per company, duty, and action type — `authorize` takes `min(ledger, ceiling)`, fails closed to `observe` when unreadable, lets a verifier only block (never grant authority), and drops a rung immediately on a correction, quiet-day alert, or runtime change.
- What was hard, and how I got past it: Handling the first deploy's startup CPU limit (`code: 10021`) and making sure all 14 autonomy cases (self-grant refusal, cross-company isolation, verifier block-only, immediate demotion) passed cleanly in `tests/autonomy/`.
- What I will learn next on my own: How to connect an ambient worker to money safely with a fail-closed pay switch, revision-bound mandates, payday balance-floor checks, and test-mode reconciliation (step 19).
