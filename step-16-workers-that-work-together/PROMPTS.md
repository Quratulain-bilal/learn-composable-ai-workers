# PROMPTS.md — Step 16: Workers That Work Together

Prompts written from the Step 16 brief, in order.

1. **Design call (coordination shape between two workers):**
   "Read step-16-workers-that-work-together/README.md. My design call is Option A: direct handoff queue (`bricks-step-16-handoffs` + DLQ `bricks-step-16-handoffs-dlq`) from bills worker to close worker, plus a Cloudflare Workflow (`HandoffWorkflow`) with `waitForEvent` + timeout only when the sender waits for an answer. Stale revision is refused with `stale_revision`, hop limit is 3, and authority never travels in the message. Challenge my design call."
   - Rewrite note: none.

2. **Handoff contract, service, close worker, and queue/workflow wiring:**
   "Implement `src/contracts/handoff.ts`, `src/handoffs/service.ts`, `src/handoffs/send.ts`, `src/handoffs/queue-consumer.ts`, `src/workflows/handoff.ts`, and the close worker manifest/contract/duty (`manifests/close-desk@0.1.0.yaml`, `manifests/contracts/close-desk@1.0.0.yaml`, `duties/keep-close-moving@v1.yaml`). Wire `queue()` in `src/index.ts` to route `handoff.v1` messages."
   - Rewrite note: added explicit dead-letter after repeated failures and hop-limit guard tested in `tests/handoff/service.test.ts`.

3. **Evals, queue provisioning, and deploy:**
   "Add `evals/cases/handoff/handoff.yaml` (11 cases) and `tests/handoff/{contract,service,cases}.test.ts`, provision `bricks-step-16-handoffs` and `bricks-step-16-handoffs-dlq`, verify typecheck + architecture check (`--fail`), and deploy `bricks-step-16-worker`."
   - Rewrite note: moved `@openai/agents-openai` out of `src/models/openai-compatible.ts` into `src/runtime/openai-agents/worker.ts` to keep rail 2 clean.
