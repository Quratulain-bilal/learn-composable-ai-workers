# Product record: our worker's duty set-up

Recorded 16 December 2026. This is the set-up effort for step 5: four standing
duties as versioned records, read back in full and activated only by their
owner's verified yes.

```yaml
scenario: duty-set-up
scenarioVersion: duty-set-up@v1
keyVersion: step-05-duties
system: Ledger Desk worker (ambient-step-05)
systemVersion: step-05
expectedResult: four duties as versioned records, read back in full, activated only by the owner's verified yes
authority:
  - read Nadia's instructions from WhatsApp or the chat
  - write duty versions and read them back in plain words
  - propose a duty, never start one
date: 2026-12-16
region: PK
connectors:
  - chat
rawOutput: traces/step05-duties.json
measures:
  acceptance:
    label: measured
    counts: { numerator: 4, denominator: 4 }
    note: "the four duties the owner asked for were created, read back and activated by her verified yes"
  accuracy:
    label: measured
    counts: { numerator: 28, denominator: 28 }
    note: "critical defects counted by code in the duties suite: 0 in 28 checks (read-back exact, activation authority, pause/narrow/cancel, discovery)"
  alertPrecision:
    label: unavailable
    note: "a set-up run sends no alerts"
  alertRecall:
    label: unavailable
    note: "a set-up run sends no alerts"
  quietDayInterruptions:
    label: unavailable
    note: "not a quiet day; quiet days are measured with the reference-day suite"
  reviewMinutes:
    label: unavailable
    note: "the set-up was not timed with a classmate, so no number is claimed"
  costPerAcceptedTask:
    label: measured
    value: 0
    note: "the measured set-up, read-back and activation ran with no model call"
gap: set-up minutes and messages were not measured with a classmate, so review time stays empty
owner: Quratulain-bilal
nextAction: time the set-up with a classmate at the next milestone to fill review minutes
decision: set-up effort is recorded as four owner confirmations; timing stays unavailable until it is measured with a classmate
```

Set-up effort: four duties, one owner reply ("yes") each to activate. Minutes
and messages were **not** measured with a classmate, so no number is claimed;
the read-back, activation and discovery behaviour behind these counts is
code-scored by the `duties` suite (28 cases).
