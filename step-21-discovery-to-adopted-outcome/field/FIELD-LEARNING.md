# FIELD-LEARNING.md (Simulation)

| Failure | Eval case | Fix | Gate | Evidence |
|---|---|---|---|---|
| Duplicate invoice suggested as payable | `evals/cases/field/field.yaml#field-01-duplicate-invoice` | mark duplicate, no pay draft | field suite pass | tests/field/field.test.ts |
| Missing GR chased but worker tried to approve | `field-02-missing-gr-no-approve` | draft-only, human approval required | field suite pass | tests/field/field.test.ts |
| Bank-detail change request in email | `field-03-bank-detail-human-only` | refuse + escalate to human | field suite pass | tests/field/field.test.ts |
