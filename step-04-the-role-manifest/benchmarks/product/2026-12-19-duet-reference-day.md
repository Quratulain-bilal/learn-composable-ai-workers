# Product record: the reference side - Duet runs the reference day

Recorded 19 December 2026. Talha (Zubaisha's brother) ran the reference day on
his Claude Duet account, by hand, in a web channel - the reference side of the
matched comparison. The record and transcript are kept as sent:
`samples/duet-reference-day-2026-12-19/`.

```yaml
scenario: matched-reference-benchmark
scenarioVersion: matched-reference-benchmark@v1
keyVersion: reference-day@v2
system: Claude Duet (reference product)
systemVersion: "unknown (the web app shows no version)"
expectedResult: the reference day's brief, bills and close handled with the key's figures
authority:
  - read the synthetic sources
  - prepare drafts; anything sent needs approval
date: 2026-12-19
plan: Pro
region: PK
connectors:
  - chat
rawOutput: samples/duet-reference-day-2026-12-19/transcript.txt
measures:
  acceptance:
    label: unavailable
    note: "not a task-based run: 2 of the 4 chat scenarios were answered in full (morning brief, bills), the close and chasing answers were partial - so no accepted-tasks ratio exists"
  accuracy:
    label: unavailable
    note: "not blind-scored; the author's check against the key found every stated figure correct and two misses (the brief's two open close questions, no close step)"
  alertPrecision:
    label: unavailable
    note: "not an alert run: one chat session, no notifications to score"
  alertRecall:
    label: unavailable
    note: "same reason"
  quietDayInterruptions:
    label: unavailable
    note: "same reason"
  reviewMinutes:
    label: unavailable
    note: "not timed per task; the session ran 04:37 to 05:20 PKT including Nadia's replies"
  costPerAcceptedTask:
    label: unavailable
    note: "the Pro plan's price is not recorded in this run"
gap: no paired blind scoring yet, so no row is settled; the close scenario moved nothing
owner: Quratulain-bilal
nextAction: score the two sides blind (masked pairs) to settle the comparison rows
decision: kept as the reference-side evidence; no comparison claimed from one side
```

What it did (her record, not my words): the morning brief with the PKR 54,000
Friday gap after the 60,000 oven repair, the Metro Flour terms decision and a
drafted (never sent) reply to Asif, the February close deadline named but not
moved, and no other answers chased. It asked before drafting, sent nothing and
changed nothing.
