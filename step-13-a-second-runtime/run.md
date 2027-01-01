# Step 13 — Run Evidence (Both Runtimes)

- **Duty / Event:** Reference day, quiet days, and 08:15 kill / 08:30 wake drills on both adapters behind one runtime port
- **Company:** `org:sunrise-bakery` & `org:crescent-sweets`
- **Runtime adapters:**
  1. `pi-durable` (`src/runtime/pi-durable/adapter.ts`, 167 lines) — durable sleep + DO alarm wake
  2. `openai-agents` (`src/runtime/openai-agents/adapter.ts`, 72 lines) — honest `sleep: false`, fresh run per wake from task record
- **Provider / Model:** Routed via `src/models/` (recorded answers, `$0.00` in CI)
- **Tools called:** Same tool registry (`authorize` + door) on both adapters
- **Stop reason:** `completed` on both adapters
- **Worker URL:** `https://bricks-step-13-worker.umayaimanshah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/runtime/port.test.ts` | PASS (11/11 tests across both `pi-durable` and `openai-agents`) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| `scripts/check-adapter-diff.sh` | PASS (0 unplanned files changed outside adapter) |
| `npm run evals` | PASS |


## Live probe (real)
- Date: 2027-01-02 (real HTTP probe)
- Request: `GET https://bricks-step-13-worker.umayaimanshah.workers.dev/healthz`
- Status: `200`
- CF-RAY (request id): `a734d6808a7fd1e8-MCT`
- Body: `{"ok":true}`
