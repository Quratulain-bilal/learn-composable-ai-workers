# Handoff eval report (Step 16)

Run: local vitest (code-scored, deterministic)
Date: 2026-12-31

## Suite
`evals/cases/handoff/handoff.yaml` — 11 cases.

## Result
- `tests/handoff/contract.test.ts` PASS (4/4)
- `tests/handoff/service.test.ts` PASS (6/6)
- `tests/handoff/cases.test.ts` PASS (12/12 incl. 11 cases)

## Cases covered
1. end_to_end MF-2291 moved out of run -> close worker updates checklist: PASS
2. stale revision refused: PASS
3. close worker refuses posted-entry change (unauthorized): PASS
4. duplicate delivery acts once: PASS
5. timeout -> needs human: PASS (task marked handoff_timeout_needs_human)
6. injected instruction in note treated as data: PASS
7. ping-pong/hop limit: PASS
8. cross-tenant refused: PASS
9. budget exceeded refused: PASS
10. stopped worker refused: PASS
11. different adapters / transport outside runtime: PASS

## Notes
- Scored by code from records/service outcomes (no model).
- Real Cloudflare Queue/Workflow staging drill and live trace export still pending.
