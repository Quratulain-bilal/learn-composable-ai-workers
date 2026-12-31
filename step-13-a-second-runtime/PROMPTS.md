# PROMPTS.md — Step 13: A Second Runtime

Prompts written from the Step 13 brief, in order.

1. **Design call (which second runtime from the other world):**
   "Read step-13-a-second-runtime/README.md. My design call is Option A: add the OpenAI Agents SDK (`openai-agents`) as the second runtime from the other world for Crescent Sweets' IT team. It declares `sleep: false` honestly and resumes fresh from the task record on each wake, with all model calls routed through `src/models/`. Challenge my choice and check my predicted diff list."
   - Rewrite note: none.

2. **Second adapter, manifest, and adapter-diff check:**
   "Implement `src/runtime/openai-agents/adapter.ts`, add `manifests/ledger-desk@0.1.0-openai-agents.yaml` keeping the same Role Contract, skills, and memory set, and add `scripts/check-adapter-diff.sh` to verify zero unplanned files changed outside the adapter."
   - Rewrite note: moved `@openai/agents-openai` import out of `src/models/openai-compatible.ts` into `src/runtime/openai-agents/worker.ts` to keep rail 2 clean.

3. **Conformance tests and evals on both adapters:**
   "Run `tests/runtime/port.test.ts` on both `pi-durable` and `openai-agents`, add `evals/cases/adapter-conformance/adapter-conformance.yaml`, run typecheck, evals, and deploy `bricks-step-13-worker`."
   - Rewrite note: none.
