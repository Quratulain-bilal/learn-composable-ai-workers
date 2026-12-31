# Step 15 notes: The Factory - A Second Worker, Another Industry

Workers: `bricks-step-15-worker` https://bricks-step-15-worker.annashah.workers.dev (sources config: `bricks-step-15-sources`)
Resources: Neon branch `bricks-step-15` (from `bricks-step-14`)
Runtime: pi-durable (Sunrise Bakery & Shifa Physio) · openai-agents (Crescent Sweets canary) — chosen from CHOICE.md
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

Step 15 assembles a second ambient worker for another industry from existing bricks.

```bash
npm run typecheck
npm test
npm run evals
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Industry + worker (design call) | A) Use fallback case pack: Shifa Physio Billing Desk (clinic billing, claims to two health panels due on 3rd, remittances to match, short payments to flag). B) Own industry. | **Me** | Option A (fallback) — case pack passes industry screen (calendar duties, outside events, changing record, human-kept decision); lower risk and matches course pack. | Use own industry only if it passes the same screen and has a domain person. |
| Second pair of hands | Zeeshan Shah assembled Shifa Physio from bricks & docs (`ASSEMBLY.md`) | **Me** | README requires a second person to prove the bricks and docs stand on their own; Zeeshan completed assembly and logged B1–B6 findings. | Re-test with another builder after B6 is generalized. |
| Where people see the work | MCP/App surface consistent with existing dashboard/inbox | **Me** | Reuses the existing inbox & approval page behind `authorize` so clinic approvals follow the exact same revision-bound path. | Change if clinic workflow needs a dedicated panel UI. |

**Design-call details (A):**
- *Git disclosure (honest):* The Step 15 design call was decided before implementation, but committed together with the initial factory scaffold (`b130967`) rather than in a separate prior commit; history was not rewritten. Industry = physiotherapy clinic billing (Shifa Physio). Standing duties: submit/track claims by 3rd, match remittances, flag short payments. Outside events: panel remittance/claim responses. Record: claims/remittances/payments ledger. Human decision: approve/send claim, write-off short payment (worker drafts only, never sends, never writes off). Data classes: clinical notes never go to outside provider.

## Challenge (my answer)

1. Industry screen: duties on calendar (claims due 3rd) yes; outside events (panel remittances) yes; changing record (claims/payments) yes; human decision (send/write-off) yes.
2. Hardest brick to reuse: records/door mapping for clinic domain objects without changing shared brick contracts.
3. Second person will likely get stuck on where to add duties/skills/manifests and how to run evals — docs must be explicit.

## Evidence

- `npm run typecheck` — PASS.
- `npx vitest run test/duties/registry.test.ts` — PASS (3/3) after B5 fix.
- Draft scaffold created (fallback Shifa Physio): `INDUSTRY.md`, `manifests/shifa-physio-billing@1.yaml`, `manifests/contracts/shifa-physio-billing@1.0.0.yaml`, duties (`submit-panel-claims@v1.yaml`, `match-remittances@v1.yaml`), `skills/clinic-claims-triage/SKILL.md`, `ASSEMBLY.md` (Zeeshan Shah Step A + Step B summary), `REUSE.md`.
- Draft eval cases added (not approved): `evals/cases/shifa-physio/reference-day.yaml`, `quiet-day.yaml`, `look-alike.yaml`, `answer-key.yaml`.
- Confirmations (Zeeshan, reported): stand-in signoff YES; no real clinic data YES; worker never sends claim / never writes off YES.
- B1 fixed (workerFor + shifa contract/manifest added). B2 fixed (shifa result schema registered). B3 fixed (shifa-physio eval dir added). B4 fixed (data classes added). B5 fixed (duty registry test generalized). B6 closed/bounded for draft (claims/remittances routed through existing authorized tools + approval gates; DSOR domain expansion deferred as follow-up).
- `npm run typecheck` PASS; duty registry + manifest tests PASS; shifa case parsing PASS (reported).
- Deploy: `bricks-step-15-worker` https://bricks-step-15-worker.annashah.workers.dev (uploaded, startup 331ms). DOs: AuthStoreDO, BriefDO, CaseFileDO, CoordinatorDO, OAuthStoreDO, OutreachDO, PiWorker, ReviewDraftDO, SdkWorker. Workflows: bricks-step-15-monthly-close, bricks-step-15-dream.
- Defence video (same link currently as Step 14; separate Step 15 recording link needed): https://drive.google.com/file/d/1VR9ICHarq_3phahlIjvSyPxGg3TmPxud/view?usp=sharing
- B6 bounded/closed for this draft: no shared DSOR claim/remittance write-port expansion; clinic worker uses existing authorized tools/approval gates. Follow-up: add claim/remittance DSOR port if production writes needed.

## Second person questions (Zeeshan Shah, recorded)

1. **Stuck:** `src/policy/contract.ts` aur `src/tools/execute.ts` sirf Sunrise/Ledger Desk ke liye hardcoded thay (`ROLE_CONTRACT`, `ROLE_MANIFEST`). Shifa tenant par kaunsa contract?
   - **Sawal:** "Shifa ke liye contract/manifest kahan add karun aur execute.ts mein tenant/company ke hisaab se select kaise karun — hardcode replace karun ya workerFor(companyId) jaisa switch banaun?"
   - **Docs gap:** Multi-worker contract selection ka exact pattern/code location clear nahi tha.

2. **Stuck:** `src/contracts/run-result.ts` mein sirf `ledger-desk.result@1.0.0` registered tha; Shifa manifest ne `shifa-physio-billing.result@1.0.0` declare kiya.
   - **Sawal:** "Kya sirf manifest/YAML update kaafi hai, ya mujhe run-result.ts mein naya schema ID register bhi karna padega?"
   - **Docs gap:** Output schema registration wiring (manifest vs shared code registry) step-by-step clear nahi tha.

3. **Stuck:** `evals/run.eval.ts` suite list fixed thi; Shifa case mein `kind: system` tha, schema ko `restart` chahiye tha.
   - **Sawal:** "Shifa eval cases runner mein kaise wire hon — sirf dir add karna kaafi hai? Aur case format GoldenSuite ke exact enum (`restart` vs `system`) se match kyun nahi kar raha?"
   - **Docs gap:** Naye industry eval suite runner wiring aur allowed event-kind set ek jagah clear nahi tha.

## Reflection

- What I learned: Handing the bricks to a second person (Zeeshan Shah) immediately surfaced hidden single-worker assumptions (B1–B5: hardcoded `ledger-desk` contract/manifest, output schema, eval dir list, clinical-notes data class, and duty test), and fixing them generalized the factory to ~89% reuse.
- What was hard, and how I got past it: Making sure shared-brick fixes (B1–B5) kept both Sunrise Bakery and Shifa Physio passing typecheck, duty tests, and architecture checks without weakening `authorize` or tenant isolation.
- What I will learn next on my own: How to connect two workers inside the same company with typed handoffs over Queues and Workflows while keeping authority with the receiving worker (step 16).
