# RUNBOOK — Ledger Desk worker (Roshan Bakers)

## Stop (first action)
1. Set stop switch to `stopped` for company/worker in control store (`control/stop-switches.yaml` or control-plane API).
2. Confirm: `authorize` returns stopped; intake holds new wakes (no runs started).
3. Record time stopped and reason.

## Roll back
1. Keep stop on. Identify last good deploy/manifest version.
2. Redeploy previous worker version (`npx cf deploy` from prior step folder) or revert manifest.
3. Re-run smoke + stop suite before resume.

## Investigate
1. Fetch trace/task record by task id.
2. Check held wakes list, provider/reconcile logs, A2A/commerce events.
3. Confirm no money moved (reconcile) / no unintended side effects.

## Resume
1. Review held wakes list (schedules/events/handoffs/A2A).
2. Human decides per item: run / discard / reschedule. Nothing runs silently.
3. Set switch to `running`; monitor first run.

## Deletion request (one company)
1. Stop company.
2. Delete tenant-scoped stores (D1/DO/KV/R2/vectorize records) per 35.7 map.
3. Generate deletion proof (counts/ids absent) and store in evidence.

## Contacts/ownership
- Owner after go-live: client ops lead (runs/stops), Ledger Desk (support per contract).
