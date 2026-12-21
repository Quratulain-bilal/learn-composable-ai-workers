# Cost report: fifty made-up jobs (step 18)

**Date:** 5 December 2026. **Data:** made-up Ledger Desk supplies records only; no customer data and no real person's details.

## What ran

- Config: `venture/product/evals/cost50.yaml` — 50 cases in three kinds of work (the step 13 model's kinds), one economy model: Groq `openai/gpt-oss-20b`, through the same one-tool worker as step 16 (`spend_on_supplies`).
- Command: `npx promptfoo eval -c evals/cost50.yaml --output cost50.json --max-concurrency 1` (serial: a concurrency-4 run hit empty responses and was discarded).
- **49 jobs recorded** in `cost50.json` (one case did not emit a row; the config holds 50). **14 passed** their assertions. **19 returned model tokens; 30 came back empty** (free-tier throttling — no tokens, no cost).
- **Not on a Neon branch.** The Neon `dev` branch does not exist yet; these jobs ran through the Promptfoo worker on the same tool loop the Durable Object uses. Re-run on the dev branch once step 20 stands Neon up.

## Measured cost (Promptfoo + provider usage)

| Kind of work | Jobs | Passed | With tokens | Empty | Tokens | Cost (USD) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `monthly_total` (read a month's total) | 19 | 14 | 16 | 3 | 9,918 | 0.001181625 |
| `line_breakdown` (a supply line's amount) | 15 | 0 | 2 | 13 | 711 | 0.000119925 |
| `exception_chase` (refuse out-of-scope) | 15 | 0 | 1 | 14 | 282 | 0.000038025 |
| **Total** | **49** | **14** | **19** | **30** | **10,911** | **0.001339575** |

PKR at 277.66 per USD (step 10, assumption A8).

| Per job | USD | PKR |
| --- | ---: | ---: |
| Across all 49 (including empties) | 0.000027338 | 0.008 |
| Across the 19 that used the model | 0.000070504 | 0.02 |
| Per 1,000 tokens (this run) | 0.000123 | 0.03 |

Step 16 measured **PKR 0.03 per job** on the same model for five golden questions; this run agrees (PKR 0.02–0.03 per job that called the model).

## Compared with step 13

Step 13's cost model for one month-end close (Sonnet defaults, `first-price.md`):

| Line | Step 13 (assumed) | This run (measured model calls only) |
| --- | ---: | ---: |
| Tokens | PKR 400 | **PKR 0.02 per job** |
| Runtime | PKR 333 | not measured here |
| Owner review | PKR 1,000 | not measured here |
| **Total** | **PKR 1,733** | model line only |

**What this changes:** the token line in step 13 was the only line a better model could shrink, and on the economy stack it is already ~20,000× smaller than the PKR 400 assumption (Sonnet pricing × 1.6k tokens). **Owner review still dominates** — the same line `first-price.md` called "the line that matters most". A cheaper model does not move contribution; shorter review does.

**What this does not change:** PKR 5,000 price and PKR 1,733 cost still stand as paper numbers until runtime and review are measured on a real close. This report only replaces the token assumption with a measured figure.

## Limits (read before quoting any number)

1. **30 of 49 jobs returned empty** under free-tier throttling. Their cost is zero because no tokens were spent; their pass/fail is not evidence about quality. The 14 passes are almost all `monthly_total`.
2. **`line_breakdown` and `exception_chase` need a re-run** (or a paid key) before their quality is graded. Cost for the tokens they did spend is real.
3. **One tool, made-up data, three months.** Not a real month-end close.
4. **Not on Neon.** No `dev` branch yet; no Durable Object billing, no RLS query cost.
5. PKR conversion is assumption A8 — re-check before sharing.

## How to re-run

```sh
cd venture/product
# GROQ_API_KEY from .dev.vars
npx promptfoo eval -c evals/cost50.yaml --output cost50.json --max-concurrency 1
```

Replace empties with a paid key or a delay when the free tier throttles; keep `--max-concurrency 1` until then.
