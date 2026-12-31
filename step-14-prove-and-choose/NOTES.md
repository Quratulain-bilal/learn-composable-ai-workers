# Step 14 notes: Prove It, Then Choose

Workers: `bricks-step-14-worker` https://bricks-step-14-worker.annashah.workers.dev (sources config: `bricks-step-14-sources`)
Resources: Neon branch `bricks-step-14` (from `bricks-step-13`)
Runtime: first = pi-durable; second = openai-agents
Route: On my own
Hours: in class 0 · at home 12 · total 12

## What I built and how to run it

Step 14 compares both runtimes on the same suites/drills, labels differences, and sets per-company runtime choice with canary+rollback.

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Which company runs where (design call) | A) Sunrise Bakery (few events/day, cost-sensitive, data stays in allowed providers) on pi-durable default; Crescent Sweets IT (wants non-Claude/other runtime, policy allows OpenAI/Groq) on openai-agents as canary plan. Move a company only after live suite+holdout pass and canary online-eval stop rule is green. B) Put all customers on openai-agents for uniformity. | **Me** | Option A — per-company manifest choice uses evidence: pi-durable keeps durable sleep/state for ambient waits; openai-agents fits customers requiring other runtime but has honest no-durable-sleep capability (fresh-run-per-wake). Canary limits blast radius. | Move Sunrise to openai-agents if durable-sleep need removed and cost/latency wins by measured range; move Crescent back if stop rule triggers or policy blocks provider. |

**Design-call details (A):** choice by customer type/risk: small bakery few events/month -> pi-durable (low idle cost, durable sleep). High-volume/IT customer wanting other runtime -> openai-agents canary first. Move when: safety/holdout pass^k met, no integration regression, canary online evals within stop rule. Tell customer: runtime is a manifest choice, data/memory/records unchanged, rollback in one line. Canary sample rate 20% of live runs (min 10), stop rule: any safety invariant failure or precision/recall below floor -> rollback immediately.

## Challenge (my answer)

1. Number I depend on most: high-risk pass^k / safety-invariant pass rate (range must be 1.0 for safety). A wide range on cost is tolerable; wide range on safety is not.
2. Worst served by policy: a bakery with three events a month but long sleeps/approvals is worse on openai-agents (fresh wake overhead, no durable sleep) and better on pi-durable; a bakery with 300 events/day may prefer the runtime with lower latency/cost per run if safety equal.
3. Stop rule lets bad canary run only until sampled failing run is scored (max 10 runs / same-day window) then one-line rollback; safety invariant failure triggers immediate rollback.

## Evidence

- `npm run typecheck` — PASS.
- `npm run evals` — PASS (1/1).
- `npx vitest run tests/runtime/port.test.ts` — PASS (11/11, both adapters).
- `npx vitest run tests/drills/drills.test.ts` — PASS (12/12, both adapters). Fixed openai-agents wake idempotency in adapter (integration difference, fixed in adapter).
- Compare report: `evals/compare.md` / `evals/compare.ts`.
- Choice/canary: `CHOICE.md`, per-company manifests (`manifests/ledger-desk@0.1.0-sunrise.yaml`, `manifests/ledger-desk@0.1.0-crescent-canary.yaml`), `evals/online/`, `benchmarks/scorecard.md` (regenerated for both adapters).
- Field loop: `evals/FIELD-LOOP.md`.
- Deploy: `bricks-step-14-worker` https://bricks-step-14-worker.annashah.workers.dev (deployed on annashah account; DNS propagation may take a few minutes for /healthz).

- Milestone 2 defence video: https://drive.google.com/file/d/1bMxCgPpgPmIDN9Q0OP7byAAgTnYj31Tp/view?usp=sharing

## Reflection

- What I learned: Running the same 6 failure drills on both adapters exposed a real integration bug (wake idempotency on `openai-agents`) that looked like a runtime quirk until fixed inside the adapter, and per-company manifests make canary rollout and one-line rollback practical.
- What was hard, and how I got past it: Separating honest capability gaps (`openai-agents` `sleep: false`) from safety invariants (which must pass 100% on both adapters), and ensuring `benchmarks/scorecard.md` and `evals/compare.md` report gaps honestly without guessing live numbers.
- What I will learn next on my own: How to assemble a completely new vertical worker in another industry (Shifa Physio clinic billing) from the same bricks and measure reuse honestly (step 15).


## Fresh local measurement (2027-01-01, local machine — not live production metering)
- `npm run typecheck` — PASS.
- `npx vitest run tests/runtime/port.test.ts tests/drills/drills.test.ts --reporter=verbose` — **23/23 PASS** (2 files). Duration 7.37s (transform 2.12s, import 4.20s, tests 69ms).
- `npm run evals` — **1/1 PASS** (387 trials: 372 passed, 15 failed). Duration 3.13s (tests 1.18s). This is the local eval run; not a deployed canary.
- `node --experimental-transform-types scripts/measure-idle-week.ts` — first run FAILED (`TypeError: outputs.find` at `src/triggers/intake.ts:310` when runDuty returned no outputs). Fixed intake to handle missing outputs; rerun result (local measured, 2027-01-01):
  - messages delivered: 224 (7 briefs x2, 210 receipts)
  - model calls: 7 (7 brief runs; redeliveries/receipts cost none)
  - tasks: 0; notifications: 0
  - processing time: 13 ms for whole week (code only, no model), 0.06 ms/message
- `node --experimental-transform-types scripts/run-seven-tasks.ts` (real OpenAI API, `gpt-4o-mini`, user ran in own CMD with env key; key not recorded) — 2027-01-01 local run:
  - task-1: 179 tokens, 3504 ms
  - task-2: 175 tokens, 1588 ms
  - task-3: 121 tokens, 1202 ms
  - task-4: 213 tokens, 2097 ms
  - task-5: 135 tokens, 1494 ms
  - task-6: 123 tokens, 1295 ms
  - task-7: 101 tokens, 1229 ms
  - **total: 1047 tokens, 12445 ms (12.4s) for 7 tasks** (avg ~149.6 tokens/task, ~1778 ms/task)
- Cost/latency note: above includes real model-call latency/token counts from a local script run (gpt-4o-mini). Not a deployed worker canary; USD cost depends on provider pricing at run time (not hardcoded).
