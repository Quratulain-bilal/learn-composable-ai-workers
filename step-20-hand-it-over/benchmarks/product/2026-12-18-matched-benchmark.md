# Product record: the matched reference benchmark

Recorded 18 December 2026. The protocol is committed; the matched
reference-day runs are not possible in this session (Duet answered the seven
chat tasks only, `reports/duet-run@v1.yaml` - it never ran the reference
day), so every comparison cell is unavailable with its reason - never filled
from a vendor's description.

```yaml
scenario: matched-reference-benchmark
scenarioVersion: matched-reference-benchmark@v1
keyVersion: reference-day@v2
system: Ledger Desk worker (ambient-step-17) and Claude Duet (reference)
systemVersion: step-17
expectedResult: the same day given to both systems, scored blind, both records published
authority:
  - read the synthetic sources
  - prepare drafts; anything sent needs approval
date: 2026-12-18
region: PK
connectors:
  - chat
rawOutput: benchmarks/scorecard.md
measures:
  acceptance:
    label: unavailable
    note: "no matched reference-day run: Duet answered the seven chat tasks only"
  accuracy:
    label: unavailable
    note: "same reason"
  alertPrecision:
    label: unavailable
    note: "same reason (our side is in the alerts suite: 8/9)"
  alertRecall:
    label: unavailable
    note: "same reason (our side: 8/8)"
  quietDayInterruptions:
    label: unavailable
    note: "same reason (our side: 0 on 20 quiet days)"
  reviewMinutes:
    label: unavailable
    note: "no stand-in owner session in this session"
  costPerAcceptedTask:
    label: unavailable
    note: "no live token counts (no approved live run)"
gap: the matched comparison is the gap; the protocol and the blind-scoring code are ready for it
owner: Quratulain-bilal
nextAction: get reference-product access (or record it as permanently unavailable), then run PROTOCOL.md
decision: no comparison is claimed without matched runs
```
