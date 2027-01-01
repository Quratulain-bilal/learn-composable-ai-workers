# Step 12 — Run Evidence

- **Duty / Event:** Reference day & 08:15 kill / 08:30 wake drills through `adapterFor(manifest)` (`src/contracts/runtime-port.ts`) and model port (`src/contracts/model-port.ts`)
- **Company:** `org:sunrise-bakery` & `org:crescent-sweets`
- **Runtime adapter:** `pi-durable` (`src/runtime/pi-durable/adapter.ts`, 167 lines)
- **Provider / Model:** Routed strictly via `src/models/` (policy -> capability -> cost; zero bytes to forbidden providers; `$0.00` recorded run)
- **Tools called:** `adapterFor`, `resolveModel`, `authorize`, `door`
- **Stop reason:** `completed`
- **Worker URL:** `https://bricks-step-12-worker.umayaimanshah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/runtime/port.test.ts tests/runtime/model-port.test.ts` | PASS (2 files, 14 tests) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| `evals/cases/adapter-conformance/` & `evals/cases/model-port/` | Present and schema-valid |


## Live probe (real)
- Date: 2027-01-02 (real HTTP probe)
- Request: `GET https://bricks-step-12-worker.umayaimanshah.workers.dev/healthz`
- Status: `200`
- CF-RAY (request id): `a734d67dcfc3d1f8-MCT`
- Body: `{"ok":true}`
