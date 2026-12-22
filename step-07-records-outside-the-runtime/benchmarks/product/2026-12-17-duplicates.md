# Product record: duplicates on the reference day

Recorded 17 December 2026. The trigger run for step 6: the 08:00 email, its
08:01 duplicate and a routine receipt, delivered through the queue intake,
plus the idle week (one tenant, seven days, 30 routine receipts a day, the
07:30 brief delivered twice daily).

```yaml
scenario: reference-day-duplicates
scenarioVersion: reference-day-duplicates@v1
keyVersion: step-06-triggers
system: Ledger Desk worker (ambient-step-06)
systemVersion: step-06
expectedResult: the 08:01 duplicate and the routine receipts open no second task and cost no model call
authority:
  - key every event by tenant, duty and source event ID before any model call
  - open one task per invoice key; a routine receipt opens none
date: 2026-12-17
region: PK
connectors:
  - chat
rawOutput: traces/step06-dedupe.json
measures:
  acceptance:
    label: measured
    counts: { numerator: 3, denominator: 3 }
    note: "three deliveries: the 08:00 email opened 1 task, the 08:01 duplicate was stopped by its held key, the routine receipt ended before a task"
  accuracy:
    label: measured
    counts: { numerator: 19, denominator: 19 }
    note: "the dedupe suite's 19 cases, scored by code: 0 critical defects"
  alertPrecision:
    label: unavailable
    note: "a trigger run sends no alerts; precision is the step-07 alerts suite"
  alertRecall:
    label: unavailable
    note: "a trigger run sends no alerts"
  quietDayInterruptions:
    label: measured
    value: 0
    counts: { numerator: 0, denominator: 217 }
    note: "the idle week: 210 routine receipts and 7 duplicate brief deliveries sent no notification"
  reviewMinutes:
    label: unavailable
    note: "not timed with a classmate, so no number is claimed"
  costPerAcceptedTask:
    label: measured
    value: 0
    note: "the duplicate and the routine deliveries made no model call"
gap: the seven brief runs in the idle week each cost one model call; their token price is not measured here (faux model, no key)
owner: Quratulain-bilal
nextAction: measure the brief's token cost on a live provider at the next live run
decision: duplicates are counted at the intake boundary, before any model call; the idle cost is code time plus the brief runs
```

Duplicate counts: 1 duplicate email stopped (same Message-ID) in the trace
run; in the idle week 7 duplicate brief deliveries were stopped and 210
routine receipts ended with no task - 217 deliveries there, 218 with the
duplicate email, that reached no model. The counts are code-scored;
`npm test` reproduces them and `scripts/measure-idle-week.ts` prints the
idle week.
