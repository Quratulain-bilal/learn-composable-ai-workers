# Step 12 notes: The Runtime and Model Ports

Workers: (deploy and paste your `bricks-step-12-worker` URL here)
Resources: Neon branch `bricks-step-12` (from `bricks-step-11`) — fill in after deploy
Runtime: Pi Durable in a Cloudflare Durable Object (primary); OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home ___ · total ___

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
| Port shape + model-port fallback (design call) | A) `start` returns handle immediately; sleeping run wait/state written to task record (business record) and live run held by DO; runtimes that cannot sleep declare capability and resume fresh from record on wake (no fake sleep); explicit capabilities (`sleep`,`resume`,`hold_between_calls`,`non_claude_models`); small port; model fallback only within policy-allowed providers, else wait/fail (never widen policy). B) `start` blocks until end; runtime owns sleep state; fake sleep where unsupported; looser fallback across providers. | Me (A) | Honest + durable: task record is source of truth so 08:15 restart/08:30 wake works across runtimes; handle keeps wakes async; no fake sleep prevents hidden data loss; policy-first means forbidden provider gets zero bytes even on outage. | Reconsider only if a runtime proves native durable sleep with auditable state and same guarantees; allow wider fallback only with explicit owner policy change, never automatic. |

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

(fill in after build)

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:

