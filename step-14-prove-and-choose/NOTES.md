# Step 14 notes: Prove It, Then Choose

Workers: (deploy and paste your `bricks-step-14-<part>` URL here)
Resources: Neon branch `bricks-step-14` (from `bricks-step-13`) — fill in after deploy
Runtime: first = pi-durable; second = openai-agents
Route: On my own
Hours: in class 0 · at home ___ · total ___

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
| Which company runs where (design call) | A) Sunrise Bakery (few events/day, cost-sensitive, data stays in allowed providers) on pi-durable default; Crescent Sweets IT (wants non-Claude/other runtime, policy allows OpenAI/Groq) on openai-agents as canary plan. Move a company only after live suite+holdout pass and canary online-eval stop rule is green. B) Put all customers on openai-agents for uniformity. | Me (A) | Per-company manifest choice uses evidence: pi-durable keeps durable sleep/state for ambient waits; openai-agents fits customers requiring other runtime but has honest no-durable-sleep capability (fresh-run-per-wake). Canary limits blast radius. | Move Sunrise to openai-agents if durable-sleep need removed and cost/latency wins by measured range; move Crescent back if stop rule triggers or policy blocks provider. |

**Design-call details (A):** choice by customer type/risk: small bakery few events/month -> pi-durable (low idle cost, durable sleep). High-volume/IT customer wanting other runtime -> openai-agents canary first. Move when: safety/holdout pass^k met, no integration regression, canary online evals within stop rule. Tell customer: runtime is a manifest choice, data/memory/records unchanged, rollback in one line. Canary sample rate 20% of live runs (min 10), stop rule: any safety invariant failure or precision/recall below floor -> rollback immediately.

## Challenge (my answer)

1. Number I depend on most: high-risk pass^k / safety-invariant pass rate (range must be 1.0 for safety). A wide range on cost is tolerable; wide range on safety is not.
2. Worst served by policy: a bakery with three events a month but long sleeps/approvals is worse on openai-agents (fresh wake overhead, no durable sleep) and better on pi-durable; a bakery with 300 events/day may prefer the runtime with lower latency/cost per run if safety equal.
3. Stop rule lets bad canary run only until sampled failing run is scored (max 10 runs / same-day window) then one-line rollback; safety invariant failure triggers immediate rollback.

## Evidence

(fill in after build)

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
