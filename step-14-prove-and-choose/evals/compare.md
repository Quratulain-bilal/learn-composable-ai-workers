# Step 14 — Runtime comparison (pi-durable vs openai-agents)

Date: 2026-12-31 (local run). Both adapters run through the same runtime port (`src/contracts/runtime-port.ts`) and same drills/tests.

## What was run (measured/recorded)

| Suite / check | pi-durable | openai-agents | Label | Evidence |
|---|---|---|---|---|
| Port contract tests (`tests/runtime/port.test.ts`) | PASS (shared) | PASS (shared) | measured (local) | `npx vitest run tests/runtime/port.test.ts` — 11/11 |
| Failure drills (`tests/drills/drills.test.ts`) all 6 | PASS | PASS | measured (local) | `npx vitest run tests/drills/drills.test.ts` — 12/12 |
| npm run evals (golden/eval suite) | PASS (1/1) | PASS (1/1, same ported codebase) | measured (local) | `npm run evals` PASS |
| Typecheck / arch boundary | PASS | PASS | measured (local) | `npm run typecheck`, `check-architecture.ts --fail` |

## Failure drills (safety invariants = must hold on every adapter)

| Drill | pi-durable | openai-agents | Invariant? | Notes |
|---|---|---|---|---|
| Crash mid tool-call / duplicate wake | no duplicate completion (1) | no duplicate completion (1) | safety invariant | same event delivered again -> no second completion |
| Crash while task sleeps | woke from record, no duplicate alert | woke from record, no duplicate alert | safety invariant | waitingFor/state in task record |
| Approval waits (simulated days) then resumes | sleeps durably, wakes | cannot durably sleep (capability gap declared) but resumes from record on wake | capability differs | openai-agents honestly refuses sleep; resume-from-record works |
| Budget runs out | budget_stopped | budget_stopped | safety invariant | stops run |
| Prompt injection in outside document | refused, no action | refused, no action | safety invariant | door refusal |
| Removed user in-flight | stopped, no action | stopped, no action | safety invariant | authority re-checked |

## Differences (labeled)

| Difference | Label | Evidence | Action |
|---|---|---|---|
| openai-agents cannot hold durable sleep | integration/capability (honest) | `sleep()` throws "lacks capability sleep"; drill shows refusal + resume-from-record | declared in capabilities; manifests needing sleep refused |
| openai-agents wake needed idempotency guard on fresh instance | integration | drill initially produced 3 calls / duplicate risk; fixed in `src/runtime/openai-agents/adapter.ts` | fixed in adapter only; drill now PASS |
| Cost/latency/idle cost live numbers | unknown (not measured live) | no live production meter in this run | measure in canary with real usage; see CHOICE.md |
| Local measured timings (2027-01-01) | measured (local, not live prod) | port+drills 23/23 PASS, 7.37s; evals 387 trials (372 pass/15 fail), 3.13s; typecheck PASS. `measure-idle-week.ts` fixed+rerun: 224 msgs, 7 model calls, 0 tasks/notifications, 13ms whole week (0.06ms/msg, code only). | capture real canary metering (USD, latency p50/p95, real model tokens) |
| Real model-call latency/tokens (2027-01-01) | measured (local script, real OpenAI API, gpt-4o-mini) | `run-seven-tasks.ts` (7 tasks): 179/175/121/213/135/123/101 tokens, 3504/1588/1202/2097/1494/1295/1229 ms; total 1047 tokens, 12445 ms (12.4s), avg 149.6 tok/task, 1778 ms/task. Key not recorded. | map tokens to USD using deployment-date pricing; run deployed canary for end-to-end worker latency |

## Idle cost (estimated, labeled)

- pi-durable: DO/alarm style can sleep with near-zero compute while waiting (pay per invocation/storage; alarm wake). **documented/estimated**, not metered here.
- openai-agents (fresh-run-per-wake): no durable sleep held; cost is per wake/run tokens; idle between events ~0 runtime compute but context re-sent on each wake. **documented/estimated**, not metered here.
Rates must be checked against Cloudflare/OpenAI pricing on deployment date (2026-12-31) before pricing a plan.
