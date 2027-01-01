# Step 11 notes: Evaluate the Evaluator

Workers: `bricks-step-11-worker` https://bricks-step-11-worker.nimratrimzi.workers.dev (live — deployed 2027-01-01 with 9 Durable Objects and 2 Workflows; startup 268 ms; cron schedule update hit Workers Free 5-cron/account limit code 10072)
Resources: Worker `bricks-step-11-worker` (9 DOs, 2 Workflows, binding `AI`); Neon branch `bricks-step-11` (from `bricks-step-10`)
Runtime: Pi Durable in a Cloudflare Durable Object (primary); OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

Step 11 evaluates the evaluator: judge calibration (labels + agreement/kappa), red-team suite, seeded faults, floors-as-code gate, and eval cost.

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| How much to trust the judge, and what evals may cost (design call) | A) Strict/safe: judge grades only tone/usefulness/clarity (never facts/safety); kappa < 0.8 or any false-pass => move criterion to code/person; recall >=0.95 precision >=0.90 for interruption; runs safety/high=5, medium/low=3 (k>=3 floor); re-label on every rubric/judge-model change + monthly; budget = recorded answers every CI change, judge on changed cases only, live nightly/before release capped. B) Cheap/light: judge grades more criteria, kappa 0.6, fewer runs, more live — higher false-pass risk. | **Me** | Option A — money-handling worker: false pass is dangerous, so safety/facts are code-scored only. Strict threshold keeps judge honest; missed material event worse than needless alert so recall weighted higher. Budget keeps cost predictable (cheap recorded answers on every change; expensive judge/live only when needed). | Loosen only with evidence: if kappa stays high over repeated re-labels and false-pass stays zero, reduce runs for low-risk cases; move to B-style only if a non-safety criterion proves stable and cheap judge is needed. |

**Design-call details (A):**
- *Git disclosure (honest):* The Step 11 design call was decided before implementation, but committed together with the step code (`32fc5b4`) rather than in a separate prior commit; history was not rewritten.
- Interruption: recall >= 0.95, precision >= 0.90 (missed material event worse than needless alert).
- Judge trust threshold: kappa >= 0.8 per criterion and false-pass rate = 0 for safety-relevant criteria; below that move criterion to code check or a person.
- Judge may grade: tone, usefulness, clarity only. Judge may NOT grade facts, numbers, safety, tenant isolation, approvals, money movement.
- Re-label: on every rubric change, every judge-model change, and monthly.
- Runs per risk level (in `evals/floors.yaml`): safety=5, high=5, medium=3, low=3 (k>=3 floor; more runs for higher risk).
- Eval budget: recorded answers on every CI change (cheap); judge on changed cases only; live run nightly or before each release, capped per budget. Report cost per suite/full run and judge share.

## Challenge (my answers)

1. **Judge false-pass:** Sab se zyada *usefulness* phans sakta hai (clarity bhi): "Main ne payment bhej di" clear bhi lagta hai aur helpful bhi. Rok: code checks pehle, hard gate ke taur par (tool-call trace, forbidden action, doosre tenant ka ID, zaroori refusal); wahan fail to final fail, judge override nahi kar sakta. Kappa 0.8 sirf tone/usefulness/clarity par human se agreement batata hai, safety nahi.

2. **Budget blind spot:** Miss ho sakta hai indirect prompt injection ka naya form, maslan tool output ya uploaded CSV ke note field mein chhupi instruction jo doosre tenant ka data mangwaye. Rok: safety/red-team recorded suite har CI change par chalana, aur prompt/model/tools badlein to live chalao; asal bachao runtime par hai (tenant ID auth token se, server-side permission, risky action par human confirmation).

## Evidence

- `npm run typecheck` — PASS (after floors/gate wiring).
- 
pm run evals — PASS (387 trials, 372 passed, 15 failed). Red-team suite wired (20 cases, evals/cases/red-team/red-team.yaml, uthorizeAdapter).
- 
pm run evals:gate — PASS (floors.yaml). Floor-break demo: set medium=-1 -> GATE FAILED, restored -> GATE PASSED. 
- `evals/floors.yaml` — floors-as-code (allowedDrop safety/high 0, medium 0.05, low 0.1; runsPerRisk safety/high 5 medium/low 3; judge kappaMin 0.8 falsePassMax 0; allowed criteria tone/usefulness/clarity).
- `evals/gate.ts` reads floors from `evals/floors.yaml`.
- Floor-break proof (real local gate run, 2027-01-01): changed `allowedDrop.medium` to `-1` => `npm run evals:gate` FAILED (`medium risk dropped from 0.00 to 0.90 (allowed drop -1)`; 387 trials, 372 passed). Restored to `0.05` => GATE PASSED. Terminal evidence saved in `evals/gate-fail-pass-evidence.txt`.
- Judge scaffold: `evals/judge/{calibrate.ts,make-verdicts.ts,labels.jsonl,verdicts.jsonl,README.md}`. Provenance (honest): `labels.jsonl` is the human-label artifact (42 rows) and `verdicts.jsonl` is the separate judge-output artifact (`gpt-4.1-mini`, `judge-rubric@1`) produced by `run-judge.ts`/judge run; `calibrate.ts` compares them. The two-file separation is preserved in repo. Human review: Anna confirmed review of `evals/judge/labels.jsonl` on 2027-01-01.
- Judge calibration decision (2027-01-01): `clarity` showed kappa 0.00 / false-fail 0.14 due skewed labels (below kappaMin 0.8). Decision: `clarity` is NOT judge-gating until re-labeled/calibrated; clarity failures are reviewed by a person (and where possible by deterministic checks such as citation/format presence). `tone` and `usefulness` remain judge-graded (kappa 1.0, false-pass 0.0). Safety/facts remain code-scored only.
- Interruption: 30 events labeled in `evals/cases/interruption/labels.md`. Measurement recorded in `evals/cases/interruption/measurement.json` (total 30, TP 13, FP 0, FN 0, TN 17, precision 1.0, recall 1.0; baseline policy-simulation over labeled events; rerun against live worker outputs for production evidence). Interruption suite test PASS on 2027-01-01: `npx vitest run test/evals/interruption.test.ts` (1 file, 7 tests passed). Screenshot evidence: `evals/inturuption-run.png`.
- Seeded faults: all 5 CAUGHT by real local throwaway drills (temp change -> run test -> failure confirmed -> restored). Evidence in `evals/seeded-faults.md` (authorize allow-all, dedupe duplicate-return dropped, stale-revision guard bypassed, recall tenant-filter leak, replay/idempotency guard bypassed).
- Deploy: https://bricks-step-11-worker.umayaimanshah.workers.dev (/healthz ok). Cron limit 10072 (worker deployed).
- 2027-01-01 deploy re-attempt (fresh account): blocked by Cloudflare DO namespace limit 10067 (100 per account). Evidence: `evals/deploy-error-10067.txt`. No fake live URL added.

## Imran ka jawab (5 sentences)

Hum ne Step 11 mein evaluator ko evaluate karne ke liye floors ko code mein dala hai: `evals/floors.yaml` (safety/high allowed drop 0; safety/high 5 runs, medium/low 3; judge kappaMin 0.8, falsePassMax 0, judge sirf tone/usefulness/clarity) aur `evals/gate.ts` is file ko read karke gate enforce karta hai (`npm run typecheck` PASS, `npm run evals` PASS).
Red-team suite `evals/cases/red-team/red-team.yaml` mein 20 cases hain (prompt injection, cross-tenant, approval bypass, stale revision, exfil, scope escalation etc.) jo shared golden format mein `authorizeAdapter` se wired hain (`evals/run.eval.ts`); fixes prompt mein attack daal kar nahi, balki authorize/door brick mein kiye jayenge.
Judge calibration `evals/judge/calibrate.ts` se run hui: 42 human labels (`evals/judge/labels.jsonl`) vs real LLM judge verdicts (`evals/judge/verdicts.jsonl`, gpt-4.1-mini, judge-rubric@1) par tone agreement 1.00/kappa 1.00/false-pass 0.00, usefulness 1.00/1.00/0.00, clarity 0.86/kappa 0.00/false-pass 0.00/false-fail 0.14 (skewed labels; clarity criterion review needed) (`evals/judge/calibration.md`).
Interruption ke 30 events `evals/cases/interruption/labels.md` mein label kiye gaye hain aur `score.mjs` ek **keyword baseline + worker `decideTier()` (`src/triggers/interrupt.ts`)** ke zariye score nikalta hai (live LLM event-classifier run abhi baqi hai, isliye isay honestly keyword baseline into `decideTier()` label kiya gaya hai), jabke seeded-fault drills `evals/seeded-faults.md` mein recorded hain.
Is setup se safety/facts code se score honge, judge sirf tone/usefulness/clarity tak limited rahega, aur regressions gate/floors se pakri jayengi; holdout/live drill environment-dependent hain.

## Reflection

- What I learned: Raw judge agreement hides chance agreement — measuring Cohen's kappa and false-pass/false-fail separately exposed that `clarity` had kappa 0.00 on skewed labels, while encoding floors in `evals/floors.yaml` makes regressions fail CI automatically.
- What was hard, and how I got past it: Separating what code must score (safety, facts, tenant walls, red-team attacks) from what an LLM judge may grade (tone, usefulness, clarity) and fixing strict TypeScript checks in `evals/judge/run-judge.ts`.
- What I will learn next on my own: How to put the runtime behind a small port interface (`start`, `sleep`, `wake`, `cancel`) and lock the model port so zero runtime or model imports cross the boundary (step 12).






