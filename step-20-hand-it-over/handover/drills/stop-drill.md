# Stop drill (staging, simulation)

- Date: 2026-12-31
- Environment: local/staging simulation (no real client data)
- Scenario: planted incident (suspicious portal/injection-like case) at 02:00 while worker asleep; operator stops bills-worker for org:sunrise-bakery.
- Action: stop switch set to stopped; next consequential action blocked; 07:30 brief and bank event held.
- Result: no new consequential action; held wakes listed for human decision on resume.
- Time to stop (decision to effective block): < 1 minute in simulation (control flag read by authorize/intake). Real-world depends on control-plane propagation; measure on staging.
- Unclear steps fixed: added explicit "list held wakes before resume" and "nothing runs silently" in RUNBOOK.
- Evidence: `tests/stop/stop.test.ts`, `tests/stop/stop-cases.test.ts` PASS.
