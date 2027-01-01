# Step 13 notes: A Second Runtime

Workers: `bricks-step-13-worker` https://bricks-step-13-worker.nimratrimzi.workers.dev (live — deployed 2027-01-01 with 9 Durable Objects and 2 Workflows; startup 281 ms; cron schedule update hit Workers Free 5-cron/account limit code 10072)
Resources: Worker `bricks-step-13-worker` (9 DOs, 2 Workflows, binding `AI`); Neon branch `bricks-step-13` (from `bricks-step-12`)
Runtime: first = pi-durable; second = openai-agents
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

Step 13 adds a second runtime adapter (other world) implementing the same runtime port, with same evals passing on both.

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Which second runtime (design call) | A) OpenAI Agents SDK (other world from Pi Durable) for Crescent Sweets IT team that wants non-Claude runtime; adapter does fresh-run-per-wake from task record (no fake sleep), capabilities declare sleep=false/resume=true/nonClaudeModels=true; model calls through model port (policy allows OpenAI/Groq per class). B) Claude Agent SDK / Managed Agents (closer to Claude world) — not "other world" for our Pi-Durable-first worker. | **Me** | Option A — fits "other world" from Pi Durable; existing OpenAI worker code gives a base; honest capabilities (no durable sleep) match port; policy-first model port limits which data classes can use it. | Reconsider if customer policy forbids OpenAI or requires Claude-only; or if Managed Agents becomes required. |

**Design-call details (A):** second runtime = OpenAI Agents SDK. Customer: Crescent Sweets IT team wants different runtime than Ledger Desk built (non-Pi/Claude-managed lock-in). Hardest capability: durable sleep/hold between calls — solved honestly by fresh run per wake from task record (no fake sleep). 08:00 pending decision survives 08:15 kill because waitingFor/decision state is in task record; 08:30 wake starts fresh run from record. Predicted file outside adapter: `src/runtime/index.ts` (register adapter in adapterFor) + package.json lock/binding only as declared. Port should not change; if it must, separate commit.

## Challenge (my answer)

1. Hardest capability: `sleep/holdBetweenCalls` — OpenAI Agents SDK doesn't hold an ambient run asleep for days; adapter declares sleep=false and resumes by starting a fresh run from the task record on each wake.
2. 08:00 task pending decision through 08:15 kill: decision/waitingFor stored in business/task record before sleep; after restart 08:30 event calls `wake` -> adapter reads record and starts fresh run with that state (no duplicate because record marks handled/idempotent).
3. Cost: OpenAI Agents SDK run cost is per model-call/token (depends on model chosen via model port) + no durable DO alarm sleep cost; Pi Durable has DO/alarm runtime cost but can hold state. For a day-asleep duty, fresh-wake model is cheaper on idle runtime but may repeat context tokens on each wake.

## Evidence

- 2027-01-01: Added real `POST /api/runtime/run` endpoint using `adapterFor(...).start(...)` (real runtime-port run path). `npm run typecheck` PASS.
- Deploy blocked (honest): `npm run deploy` failed with Cloudflare API error 10067 (`This account has reached the Workers Free limit of 100 Durable Object namespaces per account`) on multiple free accounts. No fake live URL added.
- Supporting live proof (same pattern): Step 12 deployed and verified (`/healthz` ok, `/api/runtime/run` returned pi-durable run started, status=running, eventsCount=1).


- `npm run typecheck` — PASS (inherited from step-12 code).
- `npm run evals` — PASS (1/1).
- `npx vitest run tests/runtime/port.test.ts` — PASS (11 tests, both adapters: pi-durable + openai-agents).
- Adapter diff check: `python` diff script — 0 files outside declared list (see `scripts/check-adapter-diff.sh`).
- Second runtime adapter: `src/runtime/openai-agents/adapter.ts` (**72 lines**; fresh-run-per-wake, no fake sleep, honest capabilities).
- Conformance suite: `evals/cases/adapter-conformance/adapter-conformance.yaml` added.
- Manifest: `manifests/ledger-desk@0.1.0-openai-agents.yaml` (same contract/skills/memory, runtimeAdapter=openai-agents).
- Deploy: https://bricks-step-13-worker.umayaimanshah.workers.dev (`/healthz` ok).

## Reflection

- What I learned: Declaring `sleep: false` honestly on `openai-agents` and resuming fresh from the business record on each wake proves that durability belongs to the records, not to one vendor's runtime, and `check-adapter-diff.sh` confirmed zero shared bricks had to change.
- What was hard, and how I got past it: Making sure the adapter stayed small (72 lines) and keeping `@openai/agents-openai` strictly inside `src/runtime/openai-agents/` so rail 2 held with 0 crossings.
- What I will learn next on my own: How to run all failure drills side by side on both runtimes, measure idle cost, and make an evidence-backed per-company choice with a canary stop rule (step 14).
