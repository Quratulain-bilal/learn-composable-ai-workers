# PROMPTS.md — Step 12: The Runtime and Model Ports

Prompts written from the Step 12 brief, in order.

1. **Design call (port shape, sleep/wake, model-port fallback):**
   "Read step-12-the-runtime-and-model-ports/README.md. My design call is Option A: `start(run)` returns a handle immediately, sleeping run state (`waitingFor`) is written to the business/task record, runtimes without durable sleep declare `sleep: false` honestly and resume fresh from the record on wake (no fake sleep), and model-port fallback stays strictly within policy-allowed providers (zero bytes to forbidden providers). Challenge my call."
   - Rewrite note: none.

2. **Runtime port and first adapter:**
   "Define `src/contracts/runtime-port.ts` with schemas and capabilities, wrap Pi Durable in `src/runtime/pi-durable/adapter.ts`, add `src/runtime/index.ts` (`adapterFor(manifest)`), and move all runtime package imports under `src/runtime/` so `scripts/check-architecture.ts --fail` passes with zero crossings."
   - Rewrite note: moved `@openai/agents-openai` out of `src/models/openai-compatible.ts` into `src/runtime/openai-agents/worker.ts` so `src/models/` has zero runtime imports (rail 2).

3. **Model port contract, tests, and eval suites:**
   "Create `src/contracts/model-port.ts`, move Workers AI embedding calls behind `src/models/embed.ts`, wire `src/routing/router.ts` to apply policy -> capability -> cost, add `tests/runtime/port.test.ts`, `tests/runtime/model-port.test.ts`, and golden eval suites under `evals/cases/adapter-conformance/` and `evals/cases/model-port/`."
   - Rewrite note: none.
