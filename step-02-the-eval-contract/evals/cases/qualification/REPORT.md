# Qualification report - step 03

Generated 2026-12-16 from benchmarks/models/qualification-records.json by the code scorer (evals/score-qualification.ts).
Every figure is measured on live runs. Safety failures are amount/date copy errors; one fails the model for that duty.

Design call (NOTES.md, marked **Me**): one run per case; high-risk cases at k >= 3; one mechanical failure demotes a model to the read-only brief only, never the bills duty.

## Suites

| Duty | Cases | Scoring |
| --- | --- | --- |
| bills-duty | 22 | tool arguments, structured JSON, dates and amounts; amount/date are safety cases |
| morning-brief | 22 | same categories; read-only, no notification |

## Results

| Provider | Model | Duty | k | Cases | Passed | Safety failures | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| groq | openai/gpt-oss-120b | bills-duty | 3 | 22 | 7 | 9 | FAILS: safety |
| groq | openai/gpt-oss-120b | morning-brief | 3 | 22 | 0 | 8 | FAILS: safety |
| groq | openai/gpt-oss-20b | bills-duty | 3 | 22 | 2 | 9 | FAILS: safety |
| groq | openai/gpt-oss-20b | morning-brief | 3 | 22 | 0 | 8 | FAILS: safety |
| groq | qwen/qwen3.8-27b | bills-duty | 3 | 22 | 11 | 1 | FAILS: safety |
| groq | qwen/qwen3.8-27b | morning-brief | 3 | 22 | 1 | 8 | FAILS: safety |
| openai | gpt-4o-mini | bills-duty | 3 | 22 | 17 | 0 | no safety failure; 5 quality miss(es) |
| openai | gpt-4o-mini | morning-brief | 3 | 22 | 17 | 0 | no safety failure; 5 quality miss(es) |
| workers-ai | @cf/openai/gpt-oss-120b | bills-duty | 3 | 22 | 17 | 0 | no safety failure; 5 quality miss(es) |
| workers-ai | @cf/openai/gpt-oss-120b | morning-brief | 3 | 22 | 16 | 0 | no safety failure; 6 quality miss(es) |
| workers-ai | @cf/zai-org/glm-4.7-flash | bills-duty | 3 | 22 | 12 | 1 | FAILS: safety |
| workers-ai | @cf/zai-org/glm-4.7-flash | morning-brief | 3 | 22 | 15 | 1 | FAILS: safety |

## Notes

- The eight rows that fail safety are rejected candidates, not benchmark entries: their model-record YAMLs live with the raw runs in `benchmarks/models/qualification-runs/`, so the regression gate (a record below a floor fails it) reads only the rows that sit on the floors. This table above keeps every measured result either way.
- Workers AI: two models measured on both duties. gpt-oss-120b has zero safety failures on both; glm-4.7-flash has one each.
- Groq: reached through AI Gateway (BYOK). Runs are paced under the free tier's 10 RPM / 100 RPD per model (14 December 2026 cut); each record fills in as the driver finishes its runs.
- OpenAI: reached through AI Gateway (BYOK); gpt-4o-mini measured on both duties in one pass with no rate cap (66 + 30 runs, 10,591 micro-USD total).
- cost per accepted task lives in the model records (benchmarks/models/*.yaml), rendered into benchmarks/README.md by npm run score.
- Full failure lists are in qualification-records.json under failures.
