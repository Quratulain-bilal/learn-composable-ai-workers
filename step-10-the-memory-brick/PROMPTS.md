# PROMPTS.md — Step 10: The Memory Brick

Prompts written from the Step 10 brief, in order.

1. **Design call (before code):**
   "Read step-10-the-memory-brick/README.md. Help me review my three options for where memory lives, how a set is released and rolled back, and how runtime memory is kept off. I choose Option A: versioned files in git (`memory/records/*@vN.json`), released as versioned sets (`memory/sets/*.json`) named in the manifest, rollback by pointing manifest to previous set, runtime memory OFF. Challenge my choice before writing code."
   - Rewrite note: none.

2. **Schema, store, and release script:**
   "Implement `src/contracts/memory.ts` (Zod 4 schemas with provenance, approval, validity ISO dates, status, version), `src/memory/store.ts` (permission and validity filtered BEFORE similarity/ranking), `src/memory/release.ts`, and `scripts/release-memory.ts` that pins exact `(id, version)` and refuses overwrite or cross-tenant name reuse."
   - Rewrite note: tightened validity check to use `Date.parse` (timezone-aware) and removed `now` from model tool input so only server clock / test-injected clock is used.

3. **Tool wiring, evals, and verification:**
   "Wire `recall_memory` into the tool registry and `executeTool`, add `evals/cases/memory/recall.golden.yaml` and `evals/memory-adapter.ts`, and prove model-switch identical recalled IDs and zero cross-tenant leaks in `test/memory/recall.test.ts` and `test/memory/runtime-wiring.test.ts`. Run typecheck, tests, and evals."
   - Rewrite note: added explicit test ensuring `ROLE_MANIFEST.memorySet` matches `manifests/ledger-desk@0.1.0.yaml`.
