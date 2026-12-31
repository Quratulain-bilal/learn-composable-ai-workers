# PROMPTS.md — Step 17: Work with Another Company's Worker

Prompts written from the Step 17 brief, in order.

1. **Design call (partner trust boundary & `input-required` across wakes):**
   "Read step-17-work-with-another-companys-worker/README.md. My design call is Option A: one partner contract file per company and partner (`partners/metroflour.partner.yaml`), inbound A2A messages verified by credential and routed through intake + duty registry, outbound calls only through the A2A adapter with host/card/signature and data-class checks, and `input-required` tasks mapped to the task record while the worker sleeps. Partner text never grants authority. Challenge my call."
   - Rewrite note: none.

2. **Partner contract, A2A adapter, agent card, and eval suite:**
   "Implement `src/contracts/partner.ts`, `partners/metroflour.partner.yaml`, `src/a2a/partner-service.ts`, `src/a2a/endpoint.ts`, `public/agent-card.json`, `evals/cases/partner/partner.yaml` (13 cases), and `tests/a2a/{partner,partner-cases}.test.ts`."
   - Rewrite note: added explicit checks refusing spoofed cards, new bank accounts, and above-limit partner "approvals".

3. **Partner simulation evidence and deploy:**
   "Run the stand-in partner simulation with Zeeshan Shah (`PARTNER-EVIDENCE.md`), label every partner result as simulation evidence, verify typecheck + architecture check (`--fail`), and deploy `bricks-step-17-worker`."
   - Rewrite note: moved `@openai/agents-openai` out of `src/models/openai-compatible.ts` into `src/runtime/openai-agents/worker.ts` to keep rail 2 clean.
