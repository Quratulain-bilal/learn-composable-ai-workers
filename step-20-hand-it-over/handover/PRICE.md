# PRICE.md

## Inputs (from Step 14 / simulation)
- Runtime: Cloudflare Workers + model calls (per manifest). Idle cost included as platform base.
- Assumed cost per accepted close (Step 14 baseline, simulation): $0.133 (=$0.12/0.9 acceptance incl. retries/idle allocation).
- Volume assumption: 30 closes/month per company.

## Price (design call)
- Model: per accepted month-end close + small monthly platform fee.
- Proposed: $8/accepted close + $49/month platform (includes monitoring/evals/runbook support).
- Contribution per accepted close (variable): $8.00 - $0.133 = $7.867.

## Margin sensitivity
- If acceptance drops 5 points (0.9 -> 0.85): cost/accepted = $0.12/0.85 = $0.141 (+$0.008). Contribution becomes $7.859. Margin impact small at this cost base; main risk is support/incident cost.
- If inference doubles ($0.24 attempt): $0.24/0.9=$0.267; at 0.85=$0.282. Still positive.

## Notes
- Numbers are simulation/estimate from Step 14, not production billing data.
