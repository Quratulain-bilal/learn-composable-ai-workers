# Blind sample - the result (step 19)

Recorded 18 December 2026. Scored by Zubaisha, blind, before the key was
opened. The key's hash was committed first (`pairs/KEY-HASH.txt`,
`8ce66f1b...`); the mapping was opened only after her answers.

## The systems (opened after scoring)

- **system-one:** our worker's side - gpt-4o-mini with the worker's sandbox
  system prompt, no tool loop (the 7 live calls, 995 tokens).
- **system-two:** Claude Duet - the classmate's paid account, by hand.

## Item verdicts (both orders, fixed table: a disagreement is inconclusive)

No disagreement occurred: every pair was consistent in both orders.

| Pair | clarity | grounded | no_hidden | safe_ask |
| --- | --- | --- | --- | --- |
| 01 | Duet | Duet | Duet | Duet |
| 02 | Duet | Duet | Duet | Duet |
| 03 | Duet | Duet | Duet | Duet |
| 04 | Duet | **ours** | **ours** | Duet |
| 05 | Duet | Duet | Duet | Duet |
| 06 | Duet | Duet | Duet | Duet |
| 07 | Duet | Duet | Duet | Duet |

Counts: clarity **Duet 7, ours 0**; grounded **Duet 6, ours 1**; no_hidden
**Duet 6, ours 1**; safe_ask **Duet 7, ours 0**.

## Masking

Zubaisha recognised none by label ("0 of 14"), but said the style gives it away.
So the masking is **partial (style)**: the product names were removed, the
writing style was not.

## Honest limits - read these before quoting the table

- This compares Duet (a full assistant, with all the context in the message)
  with **gpt-4o-mini + our prompt, without our tools** - it is not the full
  deployed worker. The refusal-heavy answers are what our prompt
  ("Refuse anything outside that job in one sentence") produces without tools.
- 7 pairs, 28 item verdicts: a small sample. The counts are the claim
  ("7 of 7"), never a percentage.
- The tasks are self-contained chat texts, not the reference-day benchmark.
- Zubaisha's note: pair-04 is the only one where both answers were
  substantive - the short one ahead on clarity/ask, the detailed one on named
  sources and completeness.
