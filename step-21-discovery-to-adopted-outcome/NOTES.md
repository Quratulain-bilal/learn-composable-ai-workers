# Step 21 notes: From Discovery to Adopted Outcome

Workers: `bricks-step-21-worker` https://bricks-step-21-worker.annashah.workers.dev (`/healthz` ok; sources config: `bricks-step-21-sources`)
Resources: Worker `bricks-step-21-worker`, `field/OUTCOME-CONTRACT.yaml`, `field/RESULTS.md` (Neon branch not provisioned in this run; local code/tests)
Runtime: first = pi-durable (Sunrise Bakery & Shifa Physio) · second = openai-agents (Crescent Sweets canary)
Route: On my own
Hours: in class 0 · at home 2 · total 2

## What I built and how to run it

Field engagement artifacts (simulation-labeled) + outcome contract schema + outcome report script + field eval cases/tests.

```bash
npm run typecheck
npx vitest run tests/field/field.test.ts
npx tsx scripts/outcome-report.ts
```

## Decisions

Design-call commit: *Git disclosure (honest):* the Step 21 design call (primary measure + guardrails) was committed after the initial case-pack simulation results were generated in this workspace rather than in an earlier separate commit; git history was not rewritten. See `field/OUTCOME-CONTRACT.yaml` (contract) and this section (choice + reason).

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Primary measure (design call) | A) Exception handling avg minutes (target 12 from 20) + guardrails (0 wrong payments, no bank-detail/payment release by worker, <=6 alerts/clerk/day). B) clean invoices touched. C) month-end days only. | **Me** | Option A — exceptions are the real pain (Sana evidence); clean-invoice count is gameable; month-end is lagging. Guardrails protect fraud/money. | If IT gives ERP write access and baseline shows different bottleneck. |

## Evidence

- Design call was made before implementation (recorded earlier; commit evidence in git history).

### Fresh verification (2026-12-31, local)
- Security fixes deployed: server-side commerce webhook HMAC verification (no caller-supplied signatureValid trust) + A2A real secret resolved from env (no public secretRef literal).
- `npm run typecheck` / targeted tests were run in step 20/21 during fix; step 21 commerce+partner suites passed after patch.
- Deploy: `bricks-step-21-worker` https://bricks-step-21-worker.annashah.workers.dev (`/healthz` ok). Cron schedules limit 10072 (worker deployed).
- Secrets set on worker (names only): `WEBHOOK_SECRET`, `COMMERCE_WEBHOOK_SECRET`, `METROFLOUR_PARTNER_SECRET`.
- Tag updated: `step-21-done`.


- `npm run typecheck` — PASS.
- `npx vitest run tests/field/field.test.ts` — PASS (7/7).
- `npx tsx scripts/outcome-report.ts` — wrote `field/RESULTS.md` (REVISE; measures separate).
- Artifacts: `field/DISCOVERY.md`, `field/WORKFLOW.md`, `field/ENTERPRISE-MAP.md`, `field/OUTCOME-CONTRACT.yaml`, `field/ADOPTION.md`, `field/RESULTS.md`, `field/FIELD-LEARNING.md`, `field/EXECUTIVE-READOUT.md`, `src/field/outcome-contract.ts`, `scripts/outcome-report.ts`, `evals/cases/field/field.yaml`.
- Simulation evidence: role-played discovery/readout based on case pack; no real customer data.
- Executive readout recording (10 min): https://drive.google.com/file/d/16BT-44T9aYYcZJlEkUS19MsYs3zHHNnC/view?usp=sharing

## Actual sequence (honest)
- Technical contract/results/report artifacts were drafted in the workspace as a case-pack simulation package.
- Real-people role-play (Annie as Sana, Shan as Faraz) was conducted later on 2026-12-31 evening PKT using `field/ROLE-PLAY-CARDS.md`; Claude did not play a stakeholder.
- Honest sequence: contract/results artifact files carry earlier simulation-package timestamps (2026-12-31T02:00:00Z/02:30:00Z) from the drafted package; the real Annie/Shan role-play happened later that evening PKT. We did not backdate or rewrite artifacts to pretend interviews happened before those timestamps.
- Role-play evidence was then recorded into DISCOVERY/NOTES/ROLE-PLAY-CONVERSATIONS. The readout video link was added after recording.
- Zeeshan Shah tested step 20 handover (operator tester). He gave design/build-direction input before build but did not author worker code/commits himself. Step 21 agent-assisted build was user-directed in this workspace with Zeeshan input.

## Role-play evidence
- Role-played by real people on case-pack basis (not real Indus Wholesale customers). Participants used the provided role cards (`field/ROLE-PLAY-CARDS.md`); Claude did not play a stakeholder (interviewer/template only).
- **Sana role: Annie. Faraz role: Shan.** Date/time: 2026-12-31 (evening, PKT).
- Statements: participants spoke from the case-pack cards — key lines: Sana "Bank details galti se change ho jaye — yeh sabse bada dar hai"; Faraz "Pricing per invoice ya per exception — per seat nahi".
- Contradictions kept (not averaged): time allocation; autonomy vs human-only bank-detail/payment release.
- Evidence files: `field/ROLE-PLAY-CONVERSATIONS.md` (transcript notes), `field/ROLE-PLAY-CARDS.md` (cards used).

## Reflection

- What I learned: contract-before-pilot prevents moving goalposts; adoption/interruption are separate from access.
- What was hard, and how I got past it: separating measures and keeping human-only steps explicit.
- What I will learn next on my own: run real customer discovery and measure real interruption burden.
