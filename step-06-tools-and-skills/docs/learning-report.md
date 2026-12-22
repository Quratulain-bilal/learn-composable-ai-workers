# Learning report — measured numbers only

**Date:** 2026-12-10 (step 43). Every number below says what it rests on. Nothing here is a projection.

## Cost per assignment, before and after the typed tool

| | Cost per assignment | Rests on |
| --- | --- | --- |
| **Before** (model reads a new bank statement file) | **$0.000105** | 15 held-out model jobs, total $0.001571, worker inference only — `venture/toolkit/tiny-worker/eval-report.md` |
| **After** (`parseBankCsv`, typed tool) | **$0.000000** | 0 model calls and 0 network calls, proven by `test/learning/typed-tool.test.ts` (fetch stubbed to throw); 2 typed-tool tests + the step-26 golden set (13 cases) |

The saving is per statement file, not per assignment: **measured on 18 executions** (15 model jobs + 3 typed-tool tests), not yet on real assignments through the release loop.

## Verified autonomy rate

**Not measurable yet: 0 real assignments have gone through the experience → dream → gate → release loop.**

- The step-42 gate demo ran on two **made-up companies** with scripted model answers — a demo of the mechanism, not evidence of autonomy.
- The denominator needs real assignments (a month's close actually run), the numerator the ones completed without a human touch. Both fill when the first real company's assignments are recorded by `recordExperience`.
- When they exist, this report states both counts, the date range and the company count — one number without its denominator will not appear here.

## What is measured today (context, different metrics)

- **Category accuracy:** 5/5 on the held-out set (15 jobs) for `openai/gpt-oss-120b` — step 6 eval-report.
- **Owners' reported time saved:** 3–4 hours per month — self-reports from 2 pilot interviews (steps 25–26), not a system measurement.
- **Canary routing rate:** **20 of 200** assignment IDs (10.0%) on the demo's ID set, deterministic (`hash % 10 === 0` targets one in ten; the exact count depends on the IDs), per company — `test/releases/release-demo.test.ts`, asserted 15-25 of 200 in `test/releases/releases.test.ts`.
- **Money spent on learning so far:** 0 microUSD against the budget; no production dream has run (the workflow is wired, the cron is `0 9 * * 1`, no release has been approved by the expert yet).

## Stops currently in force

- Budget: per company, per period (`LearningBudget`), spent recorded even over the limit; dreaming blocked over it.
- Streak: three dreams in a row with nothing passing stop dreaming until one passes.
- Neither stop has fired yet: **0 dreams, 0 releases, 0 rollbacks** on production.
