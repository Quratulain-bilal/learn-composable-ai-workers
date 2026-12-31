# REUSE (draft)

Second worker: Shifa Physio Billing Desk (clinic billing). First worker: Sunrise Bakery ledger desk.

## Reused unchanged (intended)
- Runtime port + adapters (`src/runtime/*`, `src/contracts/runtime-port.ts`)
- Model port / routing (`src/contracts/model-port.ts`, `src/routing/router.ts`)
- Authorize/approvals/audit primitives (`src/contracts/authorize.ts`, `src/policy/*`)
- Tenant isolation / records door pattern (`src/records/*`, `src/dsor/*`)
- Observability/evals framework (`src/observability/*`, `evals/*` framework)

## New for Shifa Physio
- `INDUSTRY.md`
- `manifests/shifa-physio-billing@1.yaml`
- `manifests/contracts/shifa-physio-billing@1.0.0.yaml`
- `duties/submit-panel-claims@v1.yaml`
- `duties/match-remittances@v1.yaml`
- `skills/clinic-claims-triage/SKILL.md`
- `docs/shifa-physio-reference-day.draft.yaml` (draft, not approved)
- `ASSEMBLY.md`, `REUSE.md`, NOTES updates

## Brick findings / changes needed (from ASSEMBLY B1-B6)
- B1 contract/manifest hardcoded to ledger-desk (`src/policy/contract.ts`, `src/tools/execute.ts`) — NOT fixed (needs refactor).
- B2 output schema only ledger-desk (`src/contracts/run-result.ts`, `src/contracts/authorize.ts`) — NOT fixed.
- B3 eval runner fixed suite list (`evals/run.eval.ts`) — NOT wired for Shifa draft cases (would need adapter/fixtures).
- B4 no clinical_notes data class (`src/contracts/role-contract.ts`) — FIXED (added clinical-notes/claim-metadata/remittance/billing-amount/schedule data classes).
- B5 duty test expects only two Sunrise duties (`test/duties/registry.test.ts`) — FIXED (test now allows other workers' duties; Sunrise-specific assertions scoped).
- B6 record door accounting-only (`src/dsor/port.ts`) — NOT fixed.

Status: draft scaffold integrated. B4/B5 fixed with tests/typecheck passing. B1/B2/B3/B6 remain open. Shifa eval cases are draft artifacts, not wired into passing eval runner.
