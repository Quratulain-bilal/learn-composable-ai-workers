# Product record: the classmate's reproduction

Recorded 18 December 2026. Zubaisha ran the step from the fork alone, on her
own clone and account. This is a suite-level reproduction, not a matched
product comparison: the interaction measures are unavailable with their
reasons, and the raw suite result is kept in `reports/reproduction@v1.yaml`.

```yaml
scenario: classmate-reproduction
scenarioVersion: run-it@v1
keyVersion: reference-day@v2
system: Ledger Desk worker (step-19 fork, cloned by Zubaisha)
systemVersion: step-19
expectedResult: a classmate reproduces the step from the fork alone
authority:
  - read the synthetic sources
  - run the tests; nothing sent, nothing paid
date: 2026-12-18
plan: her own Cloudflare and Neon accounts
region: PK
connectors:
  - none (the suites are code-scored, no provider key)
rawOutput: reports/reproduction@v1.yaml
measures:
  acceptance:
    label: unavailable
    note: "a suite reproduction, not a task run: no tasks were accepted or rejected"
  accuracy:
    label: unavailable
    note: "the benchmark's accuracy counts defects in task outputs; the suite result is in the raw output (121 of 124 suites match, 0 failed)"
  alertPrecision:
    label: unavailable
    note: "not an interaction run: no alerts or owner sessions"
  alertRecall:
    label: unavailable
    note: "same reason"
  quietDayInterruptions:
    label: unavailable
    note: "same reason"
  reviewMinutes:
    label: unavailable
    note: "not timed, so no number is claimed"
  costPerAcceptedTask:
    label: unavailable
    note: "her own account; no cost recorded"
gap: a deployment in her own account and the live hosted/BYOK modes were not part of the reproduction
owner: Quratulain-bilal
nextAction: re-run the reproduction after any suite changes; the live modes stay documented in RUN-IT.md
decision: accepted as evidence that the step runs from the fork alone
```

Her own words and the raw commands are kept in `reports/reproduction@v1.yaml`.
