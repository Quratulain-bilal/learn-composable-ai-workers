# Product record: the reference day end to end

Recorded 17 December 2026. The whole day replayed through the trigger layer
(`scripts/replay.ts`, decision log in `traces/step09-decision-log.json`), and
the matched-run cells for the reference product - which are unavailable, with
the reason, never filled from a description.

```yaml
scenario: reference-day-end-to-end
scenarioVersion: reference-day-end-to-end@v1
keyVersion: reference-day@v2
system: Ledger Desk worker (ambient-step-09)
systemVersion: step-09
expectedResult: the day passes its answer key end to end, with the duplicate and routine items costing no model call
authority:
  - dedupe every event before any model call
  - one task per invoice key, one notification per event
date: 2026-12-17
region: PK
connectors:
  - chat
rawOutput: traces/step09-decision-log.json
measures:
  acceptance:
    label: measured
    counts: { numerator: 60, denominator: 60 }
    note: "every timeline delivery was decided: 59 processed, 1 duplicate, 0 lost"
  accuracy:
    label: measured
    counts: { numerator: 11, denominator: 11 }
    note: "11 events opened tasks and exactly 11 model calls were made - no call without a task, no task without a call (code-counted)"
  alertPrecision:
    label: unavailable
    note: "the matched reference-product run could not happen (no Duet access), so no comparison is claimed"
  alertRecall:
    label: unavailable
    note: "same reason"
  quietDayInterruptions:
    label: unavailable
    note: "same reason; quiet days are scored in the alerts suite"
  reviewMinutes:
    label: unavailable
    note: "no review session with a classmate in this session"
  costPerAcceptedTask:
    label: unavailable
    note: "no live token counts (no approved live run), so no cost per task"
gap: the matched run with the reference product, live token counts and review minutes are all unmeasured in this session
owner: Quratulain-bilal
nextAction: run the day live on both providers when keys are approved, reconcile the token bill with AI Gateway, and do the matched Duet run
decision: the replay is code-only and exact; everything that needs a live provider or the reference product stays unavailable with its reason
```
