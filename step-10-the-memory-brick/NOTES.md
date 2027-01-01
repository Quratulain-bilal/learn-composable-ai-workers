# Step 10 notes: The Memory Brick

Workers: `bricks-step-10-worker` https://bricks-step-10-worker.nimratrimzi.workers.dev (live — deployed cleanly with 9 Durable Objects, 2 Workflows, and all 5 cron triggers; startup 431 ms)
Resources: Worker `bricks-step-10-worker` (DOs: `AuthStoreDO`, `BriefDO`, `CaseFileDO`, `CoordinatorDO`, `OAuthStoreDO`, `OutreachDO`, `PiWorker`, `ReviewDraftDO`, `SdkWorker`; Workflows: `bricks-step-10-monthly-close`, `bricks-step-10-dream`; binding `AI`); Neon branch `bricks-step-10` (from `bricks-step-09`)
Runtime: Pi Durable in a Cloudflare Durable Object (primary); OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

Step 10 makes memory a brick: memory records (provenance/approval/validity/status/version) stored as versioned files in git (`memory/records/*@vN.json`), released as a versioned memory set (`memory/sets/*.json`) named in the manifest (`ledger-desk-memories@1`). `recall()` / `recall_memory` tool filters by tenant + pinned set membership + confirmed + active + validity (Date.parse) + scope BEFORE ranking (search is not permission). Release pins exact (id,version), refuses overwrite and cross-tenant name reuse. Runtime LLM memory feature is off.

```bash
npm run typecheck
npm test
npm run evals
npx tsx scripts/release-memory.ts --name ledger-desk-memories --version 2 --tenant org:sunrise-bakery --records mem-sunrise-001@1,mem-sunrise-002@1 --by user:nadia --note "reason"
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Where memory lives / how a set is released and rolled back / runtime memory feature (design call) | A) Versioned files in git as source of truth; release = versioned memory-set file (record ids) committed; rollback = point manifest to previous set; runtime memory OFF. B) Neon tables + pgvector as source of truth. C) Files = truth, pgvector index rebuilt from each released set. | Me | A is the simplest and most auditable: one source of truth in git, diff/review/rollback built in, model-switch proof is easy, and it satisfies "one source of truth / no second memory" with least risk. Runtime memory stays off so nothing is governed twice. | Move to C if semantic search quality/scale needs a pgvector index (rebuilt from the released set, never a second source of truth); move to B only if we outgrow files and accept DB-managed versioning. |

## Evidence

- 2027-01-01: `npm test` PASS (Test Files 144 passed | 3 skipped (147); Tests 1445 passed | 3 skipped (1448), 299.99s).
- 2027-01-01: Deployed live to `https://bricks-step-10-worker.nimratrimzi.workers.dev` (Version ID `d809e595-f361-46ca-9300-6787912e2ce0`, 9 DOs, 2 Workflows, 5 cron triggers).


- `npm run typecheck` — PASS (this run).
- `npx vitest run test/contract/memory.test.ts test/memory/recall.test.ts test/memory/runtime-wiring.test.ts test/tools.test.ts` — 4 files, 40 tests PASS (cross-tenant constructor rejection, cross-tenant set isolation, expired-inside-set, timezone-aware expiry, suspended/unconfirmed-inside-set, rollback v2->v1 pinned content, release refuses overwrite + cross-tenant name reuse, executeTool runtime wiring).
- Full suite verified: 143 files / 1431 tests PASS, 3 skipped; targeted memory suite 4 files / 40 tests PASS.
- Memory brick: `src/contracts/memory.ts` (ISO datetime validated; history monotonic), `src/memory/{store,release,index}.ts`, data in `memory/records` (`id@vN.json`) + `memory/sets` (Sunrise set v1 pins mem-sunrise-001@v1, mem-sunrise-002@v1; Crescent isolated).
- Set pins exact (id,version); recall filters tenant+set+pin+status+confirmed+validity(Date.parse)+scope BEFORE rank. Release refuses overwrite and cross-tenant name reuse.
- `recall_memory` tool wired (registry + executeTool + tenant allowlist), reads manifest-named set. `now` is NOT model input — server clock (or injected `memoryNow` for tests) is used.
- Runtime memory feature: OFF. No Pi/Agents LLM-memory feature configured; only recall path is the memory-brick released set. `src/learning/memory.ts` (dream lessons) and `src/memory/corrections.ts` (step-9 typed corrections) remain as separate governed domain records from prior steps — not runtime LLM memory, not a second memory-set source of truth.
- Memory golden eval wired (`evals/memory-adapter.ts`, `evals/cases/memory/recall.golden.yaml`). Gate: baseline-locked; previously PASS 312/297 (baseline 51). Holdout scoring requires HOLDOUT_KEY.
- Local drill evidence: `memory-drill-evidence.json` (real-clock recall works, model-switch same eligibleIds across rankers, cross-tenant set leak 0). Live Cloudflare browser-run drill not performed.
- Gaps addressed: `now` removed from model input (server clock / injected `memoryNow` only); active record `validity.from` set to 2026-01-01 so real-clock recall works; manifest/contract drift guarded by test (`ROLE_MANIFEST.memorySet` == YAML).
- Known gaps (honest): no live Cloudflare drill; cron trigger update limited by Workers Free plan (code 10072) though worker code is deployed; `npm ci` has template peer-deps conflict (use --legacy-peer-deps/existing node_modules) — not introduced here; lessonStore/corrections retained as prior-step domain records (boundary documented); holdout needs HOLDOUT_KEY.

## Reflection

- What I learned: Keeping memory as versioned files in git released as pinned sets (`memory/sets/*.json`) with runtime LLM memory OFF guarantees one source of truth, and filtering tenant, status, confirmation, and validity BEFORE similarity ensures search can never leak across companies.
- What was hard, and how I got past it: Spotting that accepting `now` from model tool input would let a model manipulate expiry windows, and handling timezone-aware ISO dates; I moved `now` to the server clock (with test-only `memoryNow`) and validated validity with `Date.parse`.
- What I will learn next on my own: How to evaluate the evaluator itself — calibrating an LLM judge against human labels, running red-team attacks, and encoding safety floors in `evals/floors.yaml` (step 11).
