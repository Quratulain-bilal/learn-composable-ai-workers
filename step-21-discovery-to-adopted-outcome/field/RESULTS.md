# RESULTS.md — Indus Wholesale AP exceptions pilot (simulation)

> Generated from records by scripts/outcome-report.ts. Simulation evidence.

## Contract
- Primary measure: exception_handling_minutes_avg target=12 baseline=20
- Decision window: 30 days
- Guardrails: g1-wrong-payment, g2-bank-detail, g3-interruptions

## Measures (reported separately)
| Measure | Value | Source | Comparison |
|---|---:|---|---|
| access | 3 | pilot records | n/a |
| use | 3 | pilot records | n/a |
| acceptance | 0.82 | pilot records | >=80% target |
| correction_burden_minutes | 18 | pilot records | lower is better |
| interruption_alerts_per_clerk_per_day | 4 | pilot records | <= 6 |
| alerts_worth_it_pct | 0.75 | pilot records | higher is better |
| alerts_read_pct | 0.88 | pilot records | higher is better |
| business_outcome_exception_minutes_avg | 14 | pilot records | target 12 |
| cost_usd_per_exception | 0.19 | pilot records + model usage | includes idle |

## Recommendation
- REVISE (guardrailBreached=false, targetMet=false)
- Rule: stop means stop if any guardrail crossed.
