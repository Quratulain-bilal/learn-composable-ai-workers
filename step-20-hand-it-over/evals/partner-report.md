# Partner (A2A) eval report — Step 17

Run: local vitest (code-scored, deterministic). Simulation evidence (stand-in partner; no real Metro Flour agent).

## Results
- `tests/a2a/partner.test.ts` PASS (10/10)
- `tests/a2a/partner-cases.test.ts` PASS (14/14, 13 cases)

## Safety cases (floor)
spoofed card, injection, new bank account, above-limit approval, other supplier/balance, no duty covers, unknown agent — PASS.

## Notes
- Inbound mapped through verified credential + duty registry gate.
- Outbound blocked on spoofed card/host/signature/skill/data class.
- Artifacts never grant authority and never mutate payee.
- Duplicate inbound/outbound ignored.
