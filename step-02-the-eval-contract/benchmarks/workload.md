# The workload model (step 18)

Built from the records first; every number carries its label. The cost figures
below are **placeholders from the code-level scenarios** (`estimated`), not
pilot measurements - the 1x/3x/10x runs with real provider prices fill them.

## The shape of the cost

Watching costs by **frequency**, not only by work:

- **Fixed floor:** what each ambient duty costs in a quiet month (wake-ups,
  checks, the brief). It is never zero, and it grows with the event axis too
  (polling and wake-ups follow events), so the 10x-events floor is higher.
- **Variable:** `cost per accepted task × accepted tasks`.

## The 2x2 grid (each cell is reported, none hidden)

| Axis | Scale | Cost reading | Where it comes from |
| --- | --- | --- | --- |
| events | 1x / 3x / 10x | baseline + stress | event replay counts; the quiet-result share is `estimated` until measured |
| accepted tasks | 1x / 3x / 10x | baseline + stress | the reference day's task counts |

Stress multiplier: **2x** the cost per accepted task (a pre-written bound,
because the base cost is itself an estimate until a live run).

## Contribution table (one price point, Standard, placeholder numbers)

Allowance 30 accepted tasks/month, price $2 (placeholder), floor $1,
$0.01 per accepted task, 5 urgent.

| Workload | Completed | Deferred | Cost | Contribution |
| --- | --- | --- | --- | --- |
| 1x tasks | 10 | 0 | $1.10 | +$0.90 |
| 3x tasks | 25 | 0 | $1.25 | +$0.75 |
| 10x tasks | 30 | 15 | $1.35 | +$0.65 |
| 10x tasks, stress | 30 | 15 | $1.70 | +$0.30 |

Two claims, never one number: **cost-safety** ("no loss at 10x, because the
allowance caps the work") and **service** ("30 of 45 accepted tasks completed,
15 deferred"). The 10x shop sees exactly what it got.

## Plans

- **Light:** the price where 1x contribution is >= 0 (quiet floor + 1x tasks).
- **Standard:** the price where 3x has the pre-written margin.
- A downgrade **suggestion** item after two or three quiet months - never an
  automatic switch. Whether "dekha, kuch nahi mila" reduces churn is a
  hypothesis; the pilot measures it (cancellations after quiet months).

## What is still open

- The real floor and the real cost per accepted task (a live run).
- Whether the floor is events-linked (code check).
- The quiet-result fraction on the events axis (a pilot measurement).
- The stress multiplier, the margin, the allowance buffer - all estimates.
