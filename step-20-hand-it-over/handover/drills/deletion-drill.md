# Deletion drill (staging, simulation)

- Date: 2026-12-31
- Environment: local/staging simulation (no real client data)
- Scenario: deletion request for one company (org:sunrise-bakery).
- Action: stop company; enumerate tenant stores per 35.7 map; delete tenant rows/objects/DO state; verify no records remain for company.
- Result: simulation pass (procedure documented). Live proof requires running against deployed tenant stores.
- Evidence: RUNBOOK deletion section; prior tenant-isolation design (company-scoped keys).
