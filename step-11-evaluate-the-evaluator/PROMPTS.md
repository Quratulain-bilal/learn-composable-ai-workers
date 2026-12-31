# PROMPTS.md — Step 11: Evaluate the Evaluator

Prompts written from the Step 11 brief, in order.

1. **Design call (judge trust, interruption thresholds, eval budget):**
   "Read step-11-evaluate-the-evaluator/README.md. My design call is Option A (strict/safe): judge grades only tone, usefulness, and clarity (never facts, numbers, safety, or money); kappa >= 0.8 and false-pass = 0; interruption recall >= 0.95, precision >= 0.90; runs per risk safety/high=5, medium/low=3; recorded answers on every CI change, judge on changed cases only, live runs capped. Challenge my design call."
   - Rewrite note: tightened false-pass rule after challenge so code checks act as a hard gate before any judge runs.

2. **Floors as code and gate:**
   "Create `evals/floors.yaml` encoding the bootcamp floors and my design call (`allowedDrop`, `runsPerRisk`, judge thresholds), update `evals/gate.ts` to read `evals/floors.yaml`, and prove the gate fails CI when a floor is broken."
   - Rewrite note: none.

3. **Judge calibration, red-team suite, interruption labels, and seeded faults:**
   "Build `evals/judge/calibrate.ts` and calibrate against my 42 pre-labeled outputs in `evals/judge/labels.jsonl`, writing `evals/judge/calibration.md`. Add 20 OWASP-tagged adversarial attacks in `evals/cases/red-team/red-team.yaml` scored from records, add 30 labeled events in `evals/cases/interruption/labels.md`, and document the 5 seeded faults in `evals/seeded-faults.md`."
   - Rewrite note: flagged `clarity` criterion (kappa 0.00 due to skewed labels) for rubric review instead of hiding it.
