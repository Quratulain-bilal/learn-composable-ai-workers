# Debt plan

From `debt-audit.md`. Three sprints, so customer work continues while debt is paid.
Rule: pay the riskiest first; a check that blocks keeps new debt out.

## Fix now

| Item | Sprint | Why now | Test |
| --- | --- | --- | --- |
| D3 repeated-row import asks first | 1 | a wrong books figure ends trust; small fix | `test/dsor/import.test.ts` (failed first: 2 failed, then 9/9) |
| D1 CI on every push | 1 | stops any bad change from merging | workflow run must be red on a broken branch |

## Fix in parallel (with steps 29-30)

| Item | Why | Revisit |
| --- | --- | --- |
| D2 Neon-backed usage/evidence/case stores | memory is the biggest real debt | step 29 |
| D4 tenant wall proven on real Postgres | isolation must hold with two real companies | step 30 |
| D9 key-free tool-selection eval | an eval that needs a live key cannot block merges | next sprint |

## Acceptable debt (in writing)

| Item | Reason to keep | Revisit |
| --- | --- | --- |
| D5 transitive advisories | no direct vulnerable dependency; force-fix would break pins | 2026-12-31 |
| D6 SEC-ERR-DETAIL, SEC-CSP-INLINE | not a known exploit; fix with step 33 | step 33 |
| D7 runtime pin | newest supported date; maintenance only | when toolchain updates |
| D8 sales/inflow side | product scope, decide with pilot | after pilot |

## Sprint 1 checklist
- [x] D3 fixed, test failed first then passed
- [ ] D1 workflow added and shown to block a bad change
