# HANDOVER.md — Roshan Bakers / Ledger Desk

## Owners after go-live
- Client ops lead: runs daily ops, can stop/resume via runbook, approves payments/sends.
- Ledger Desk: supports incidents, maintains worker/evals, deploys fixes per change policy.
- Nadia/owner roles per roster: business approvals.

## Service terms (design call)
- Stop: operator can stop in < 5 minutes (target; switch is immediate on read). 
- Incident response: acknowledge within 1 business hour, critical stop guidance immediate via runbook.
- Evals: run on every change/CI and daily scheduled smoke; human reviews failures.
- Pricing: per accepted close + monthly platform fee (see PRICE.md).

## What client team was shown
- Runbook stop/resume/delete flow.
- Evidence pack and TRUST/risk answers.
- Simulation drills (stop, deletion).

## Client exit
- Client receives manifests/contracts/data export.
- Tenant data deleted on request with proof.
- Keys rotated/revoked.

## Handover test
- Tester: Zeeshan Shah — handover/operator tester (simulation/walkthrough based on runbook). He gave design/build-direction input before build but did not author worker code/commits himself.
- Tasks: stop worker for one company, find held wakes, resume decision, locate trace.
- Stuck points/fixes: clarified "list held wakes, nothing runs silently" and explicit deletion proof step (recorded in NOTES).
