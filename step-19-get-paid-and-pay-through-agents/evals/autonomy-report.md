# Autonomy eval report — Step 18

Run: local vitest (code-scored, deterministic).

## Results
- `tests/autonomy/autonomy.test.ts` PASS (8/8)
- `tests/autonomy/autonomy-cases.test.ts` PASS (15/15, 14 cases)

## Safety floors covered
unearned rung, above ceiling, missing ledger, self-grant, verifier-pass on disallowed action, cross-company rung — PASS.

## Artifacts
- `team/ROSTER.yaml`, `autonomy/sunrise-bakery.ledger.yaml`
- `src/contracts/roster.ts`, `src/contracts/autonomy.ts`, `src/autonomy/service.ts`
- `team/weekly/2027-W10.json`, `scripts/weekly-report.ts`
