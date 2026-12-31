# Step 21 notes: From Discovery to Adopted Outcome

Workers: https://bricks-step-21-worker.annashah.workers.dev (`/healthz` ok)
Resources: (Neon branch not provisioned in this run; local code/tests)
Route: On my own

## What I built and how to run it

Field engagement artifacts (simulation-labeled) + outcome contract schema + outcome report script + field eval cases/tests.

```bash
npm run typecheck
npx vitest run tests/field/field.test.ts
npx tsx scripts/outcome-report.ts
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Primary measure (design call) | A) Exception handling avg minutes (target 12 from 20) + guardrails (0 wrong payments, no bank-detail/payment release by worker, <=6 alerts/clerk/day). B) clean invoices touched. C) month-end days only. | Me (A) | Exceptions are the real pain (Sana evidence); clean-invoice count is gameable; month-end is lagging. Guardrails protect fraud/money. | If IT gives ERP write access and baseline shows different bottleneck. |

## Evidence

- `npm run typecheck` — PASS.
- `npx vitest run tests/field/field.test.ts` — PASS (7/7).
- `npx tsx scripts/outcome-report.ts` — wrote `field/RESULTS.md` (REVISE; measures separate).
- Artifacts: `field/DISCOVERY.md`, `field/WORKFLOW.md`, `field/ENTERPRISE-MAP.md`, `field/OUTCOME-CONTRACT.yaml`, `field/ADOPTION.md`, `field/RESULTS.md`, `field/FIELD-LEARNING.md`, `field/EXECUTIVE-READOUT.md`, `src/field/outcome-contract.ts`, `scripts/outcome-report.ts`, `evals/cases/field/field.yaml`.
- Simulation evidence: role-played discovery/readout based on case pack; no real customer data. No recorded video readout produced (doc only).

## Role-play evidence
- Role-played simulation (case-pack based, not real customer interviews). Claude did not play a stakeholder.
- Sana role: Sana (simulated), Faraz role: Faraz (simulated). Date/time: 2026-12-31, 08:15-08:45 AM PKT.
- Key quotes: Sana "Bank details galti se change ho jaye — yeh sabse bada dar hai"; Faraz "Pricing per invoice ya per exception — per seat nahi".
- Contradictions kept (not averaged): time allocation; autonomy vs human-only bank-detail/payment release.
- Evidence file: `field/ROLE-PLAY-CONVERSATIONS.md`.

## Reflection

- What I learned: contract-before-pilot prevents moving goalposts; adoption/interruption are separate from access.
- What was hard, and how I got past it: separating measures and keeping human-only steps explicit.
- What I will learn next on my own: run real customer discovery and measure real interruption burden.
