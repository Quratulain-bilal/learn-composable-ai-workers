# Step 15 notes: The Factory - A Second Worker, Another Industry

Workers: (deploy and paste your `bricks-step-15-<part>` URL here)
Resources: Neon branch `bricks-step-15` (from `bricks-step-14`) — fill in after deploy
Runtime: (choose from CHOICE.md)
Route: On my own
Hours: in class 0 · at home ___ · total ___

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
| Industry + worker (design call) | A) Use fallback case pack: Shifa Physio Billing Desk (clinic billing, claims to two health panels due on 3rd, remittances to match, short payments to flag). B) Own industry. | Me (A, fallback) | Case pack passes industry screen (calendar duties, outside events, changing record, human-kept decision); lower risk and matches course pack. | Use own industry only if it passes the same screen and has a domain person. |
| Second pair of hands | Needs a real second person to assemble from docs | pending (human) | README requires second person; I cannot fake this. | N/A |
| Where people see the work | MCP/App surface consistent with existing dashboard/inbox | pending | Choose simplest surface that fits clinic review/approval. | Change if clinic workflow needs different UI. |

**Design-call details (A):** Industry = physiotherapy clinic billing (Shifa Physio). Standing duties: submit/track claims by 3rd, match remittances, flag short payments. Outside events: panel remittance/claim responses. Record: claims/remittances/payments ledger. Human decision: approve/send claim, write-off short payment (worker drafts only, never sends, never writes off). Data classes: clinical notes never go to outside provider.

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
- B1 fixed (workerFor + shifa contract/manifest added). B2 fixed (shifa result schema registered). B3 fixed (shifa-physio eval dir added). B4 fixed (data classes added). B5 fixed (duty registry test generalized). B6 remains open (record door accounting-only).
- `npm run typecheck` PASS; duty registry + manifest tests PASS; shifa case parsing PASS (reported).
- Deploy: `bricks-step-15-worker` https://bricks-step-15-worker.annashah.workers.dev (uploaded, startup 331ms). DOs: AuthStoreDO, BriefDO, CaseFileDO, CoordinatorDO, OAuthStoreDO, OutreachDO, PiWorker, ReviewDraftDO, SdkWorker. Workflows: bricks-step-15-monthly-close, bricks-step-15-dream.
- Still missing: defence video (user making). B6 (DSOR accounting-only) remains open/non-blocking for this draft.

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:


## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
