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
- B1 contract/manifest hardcoded to ledger-desk (`src/policy/contract.ts`, `src/tools/execute.ts`)
- B2 output schema only ledger-desk (`src/contracts/run-result.ts`, `src/contracts/authorize.ts`)
- B3 eval runner fixed suite list (`evals/run.eval.ts`)
- B4 no clinical_notes data class (`src/contracts/role-contract.ts`)
- B5 duty test expects only two Sunrise duties (`test/duties/registry.test.ts`)
- B6 record door accounting-only (`src/dsor/port.ts`)

Status: draft scaffold only; shared-code changes not applied yet except none. Requires second-person assembly + domain signoff.
