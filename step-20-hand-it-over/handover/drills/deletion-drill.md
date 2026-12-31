# Deletion drill (staging, simulation)

- Date: 2026-12-31
- Environment: local/staging simulation (no real client data)
- Scenario: deletion request for one company (org:sunrise-bakery).
- Action: stop company; enumerate tenant stores per 35.7 map; delete tenant rows/objects/DO state; verify no records remain for company.
- Result: simulation pass (procedure documented). Live proof requires running against deployed tenant stores.
- Evidence: RUNBOOK deletion section; prior tenant-isolation design (company-scoped keys).

## Operator run (Zeeshan Shah)
- Operator: Zeeshan Shah (operator handover tester, did not build worker)
- Date: 2026-12-31, 07:50 AM (Asia/Karachi)
- Result: followed runbook deletion procedure in simulation; no real client data.
- Unclear steps: none.
- Label: Simulation/staging evidence only. No real client data.
