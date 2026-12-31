# Executive Readout — Indus Wholesale Pilot (Simulation)

## Problem (from discovery)
Finance ops slow; exceptions eat the week. 3,000 invoices/month, ~900 exceptions (15-25 min each, 1/3 wait on warehouse). Month-end close 8 working days. Duplicate payments ~1/quarter; bank-detail changes are highest fraud risk. (Simulation evidence; role-played.)

## What was measured
Access/use/acceptance/correction burden/interruption burden/outcome/cost reported separately (see RESULTS.md). Shadow mode first; no autonomous bank-detail/payment release.

## Result vs contract
Primary: exception handling avg 14 min (baseline 20, target 12) — improved, missed target. Acceptance 82%. Alerts 4/clerk/day (within 6). Alerts read 88%. No wrong payments, no bank-detail/payment release by worker. Cost $0.19/exception (simulation).

## Risks
- Clerks may ignore alerts if volume rises.
- ERP write access not approved; value limited to drafts.
- Simulation data only; real volumes/systems may differ.

## Recommendation: **REVISE** (then expand)
- Revise: tune exception triage + GR-chase drafts for 2 weeks; target <=12 min. Keep human-only bank detail/payment release.
- Expand only if target met, guardrails clean, IT read access approved.
- Stop if any wrong payment/guardrail breach or clerks refuse.

*10-minute readout; link recorded in NOTES (simulation).*
