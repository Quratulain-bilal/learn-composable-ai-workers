# Step 12 notes: The Runtime and Model Ports

Workers: `bricks-step-12-worker` https://bricks-step-12-worker.umayaimanshah.workers.dev (`/healthz` ok). Cron trigger update failed due Workers Free 5-cron/account limit (code 10072); worker/workflows deployed.
Resources: Neon branch `bricks-step-12` (from `bricks-step-11`) — fill in after deploy
Runtime: Pi Durable in a Cloudflare Durable Object (primary); OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 12 · total 12

## What I built and how to run it

Step 12 adds the runtime port + first adapter and the model port (policy first, then capability, then cost).

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Port shape + model-port fallback (design call) | A) `start` returns handle immediately; sleeping run wait/state written to task record (business record) and live run held by DO; runtimes that cannot sleep declare capability and resume fresh from record on wake (no fake sleep); explicit capabilities (`sleep`,`resume`,`hold_between_calls`,`non_claude_models`); small port; model fallback only within policy-allowed providers, else wait/fail (never widen policy). B) `start` blocks until end; runtime owns sleep state; fake sleep where unsupported; looser fallback across providers. | **Me** | Option A — honest + durable: task record is source of truth so 08:15 restart/08:30 wake works across runtimes; handle keeps wakes async; no fake sleep prevents hidden data loss; policy-first means forbidden provider gets zero bytes even on outage. | Reconsider only if a runtime proves native durable sleep with auditable state and same guarantees; allow wider fallback only with explicit owner policy change, never automatic. |

**Design-call details (A):**
- `start(run)` returns a handle immediately (runId/status); result/events read via port.
- Sleep/wake: before sleep write `waitingFor` on task record (business record). `wake(runId,event)` finds run by task record + adapter/DO id; DO holds live run when available.
- No fake sleep: adapter declares capabilities; if it cannot hold sleep, it refuses that capability and resumes from record on wake (fresh run from persisted state).
- Capabilities declared explicitly (e.g. sleep, resume, hold_between_calls, cancel, stream_events, non_claude_models).
- Port stays small (single interface + schemas).
- Model port fallback: policy first (allowed providers for data class) -> capability -> cost. If allowed provider is down, try next policy-allowed provider; if none, wait/fail. Never widen policy / never send bytes to forbidden provider.

## Challenge (my answer)

1. `docs/worker-bricks.md` ke 4 runtimes: jo runtime durable sleep/state rakhta hai (jaise DO/alarm style) wo A mein fit hai; jo runtime sleep hold nahi kar sakta usay fake sleep nahi karne dunga — capability declare karega aur wake par task record se fresh run resume hoga.
2. 08:00 task sleep par hai, 08:15 par runtime session lose hota hai: wait/state task record (business record) mein pehle se likha hoga, isliye restart ke baad wahi record padh kar resume hoga; duplicate alert se bachne ke liye idempotency/check “already notified?” record mein hoga.
3. Payday morning par balances ke liye sirf ek provider policy-allowed hai aur wo down hai: policy widen nahi hogi, forbidden provider ko zero bytes. Agar koi aur policy-allowed provider hai to wahi use hoga; warna task wait/fail karega aur owner ko signal jayega.

## Evidence

- Deploy: https://bricks-step-12-worker.umayaimanshah.workers.dev (`/healthz` ok).

- `npm run typecheck` — PASS.
- `npx vitest run tests/runtime/port.test.ts tests/runtime/model-port.test.ts` — PASS (2 files, 14 tests).
- `node --experimental-strip-types scripts/check-architecture.ts . --fail` — PASS (no boundary crossings).
- `npm test` (full) — pre-existing `test/scripts/gate.test.ts` mismatch (6 fail) also fails on step-11; Step-12 deliverable tests PASS.
- Runtime port: `src/contracts/runtime-port.ts` (small interface + capabilities + schemas).
- Runtime adapter: `src/runtime/pi-durable/adapter.ts` (**167 lines**; start/sleep/wake/cancel/status/events; writes waitingFor to task record before sleep; resumes from record on wake; refuses unsupported capabilities) + `src/runtime/openai-agents/adapter.ts` (**72 lines**; honest: no fake sleep, resume-from-record). Single entrypoint `adapterFor()` in `src/runtime/index.ts`.
- Model port & zero-bytes proof: `src/contracts/model-port.ts` + `src/models/embed.ts` (Workers AI call behind model boundary); router wired through model port (`src/routing/router.ts` uses `resolveModel`, policy first -> capability -> cost, no policy widening; `tests/runtime/model-port.test.ts` proves zero bytes sent to forbidden providers).
- Eval suites: `evals/cases/adapter-conformance/adapter-conformance.yaml` and `evals/cases/model-port/model-port.yaml` added.
- Architecture: all runtime package imports moved behind `src/runtime/` (including moving `@openai/agents-openai` out of `src/models/openai-compatible.ts` into `src/runtime/openai-agents/worker.ts`); `check-architecture.ts . --fail` passes with 0 crossings.
- Holdout: scored by evals/gate when `HOLDOUT_KEY` is provided (key not in repo).

## Reflection

- What I learned: Keeping the runtime port small (167 lines for `pi-durable`) and persisting `waitingFor` in the business record before sleeping means the runtime becomes genuinely swappable, and strict rail-2 enforcement caught even a subtle `@openai/agents-openai` import hiding in `src/models/`.
- What was hard, and how I got past it: Separating the OpenAI client factory (`src/models/openai-compatible.ts`) from the OpenAI Agents SDK wrapper (`src/runtime/openai-agents/worker.ts`) so neither `src/models/` nor `src/runtime/` crossed the other's boundary.
- What I will learn next on my own: How to add a second runtime from the other world (`openai-agents`) without touching shared bricks, and prove it with `scripts/check-adapter-diff.sh` (step 13).

