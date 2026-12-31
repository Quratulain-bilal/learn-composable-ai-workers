# Stop drill (staging, simulation)

- Date: 2026-12-31
- Environment: local/staging simulation (no real client data)
- Scenario: planted incident (suspicious portal/injection-like case) at 02:00 while worker asleep; operator stops bills-worker for org:sunrise-bakery.
- Action: stop switch set to stopped; next consequential action blocked; 07:30 brief and bank event held.
- Result: no new consequential action; held wakes listed for human decision on resume.
- Time to stop (decision to effective block): < 1 minute in simulation (control flag read by authorize/intake). Real-world depends on control-plane propagation; measure on staging.
- Unclear steps fixed: added explicit "list held wakes before resume" and "nothing runs silently" in RUNBOOK.
- Evidence: `tests/stop/stop.test.ts`, `tests/stop/stop-cases.test.ts` PASS.

## Operator run (Zeeshan Shah)
- Operator: Zeeshan Shah (operator handover tester, did not build worker)
- Date: 2026-12-31, 07:50 AM (Asia/Karachi)
- Commands: typecheck PASS; stop tests PASS (32/32); evidence pack PASS (9 files); healthz True.
- Result: stopped org:sunrise-bakery/bills-worker; consequential actions blocked; 07:30 brief + bank event held; human decides; nothing ran silently.
- Unclear steps: none.
- Rollback+resume: rollback step confirmed (previous deploy/version identified). Held wakes (07:30 morning brief, bank event) listed on resume; human decision discard/reschedule; nothing auto-ran.
- Trace/evidence locate: `handover/evidence/manifest.json` (9 files) + `tests/stop/stop.test.ts` 32/32 PASS.
- Label: Simulation/staging evidence only. No real client data.
