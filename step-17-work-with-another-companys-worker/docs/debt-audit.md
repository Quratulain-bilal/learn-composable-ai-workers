# Debt audit — Ledger Desk product

Date: 2026-12-08. Auditor: founder with the AI co-founder, read critically.
Question asked of every item: **what happens at ten times today's customers?**

## Findings

### D1. No continuous integration in the fork
- **Evidence:** `.github/workflows/` does not exist in the repository.
- **Risk at 10x:** a broken change (failed test, tenant leak) merges unnoticed; every step is one bad push away from a regression.
- **Fix cost:** small (one workflow file).

### D2. Production paths use in-memory stores
- **Evidence:** `src/mcp/server.ts:34` (`const defaultUsage: UsageStore = new MemoryUsageStore()`), `src/tools/execute.ts:98` (usage defaults to a fresh memory store per call), `src/tools/execute.ts:139` (evidence defaults to `MemoryEvidenceStore`).
- **Risk at 10x:** usage, evidence and case data are lost on every restart and are not shared between isolates; weekly reports and the tenant wall are only as real as the memory they sit in. This is the biggest honest debt.
- **Fix cost:** medium; belongs with steps 29-30 (Neon-backed stores + RLS).

### D3. Bulk import could not see a repeated row
- **Evidence:** `src/dsor/import.ts` before 2026-12-08 posted a file with the same vendor and amount twice without asking (pilot-01: a real repeat purchase can look identical).
- **Status:** fixed 2026-12-08 — the import now returns the likely duplicates and posts only after the owner confirms (`confirmDuplicates`). Test failed first (2 failed), then passed (9/9).
- **Risk at 10x:** a doubled books error the owner never agreed to.

### D4. Tenant-wall proofs run against fake/memory adapters
- **Evidence:** cross-tenant suite uses `FakeLedgerAdapter`; the `usage_rows` RLS policy (`migrations/0025_usage_rows.sql`) is only truly exercised as `ledger_worker` on real Postgres.
- **Risk at 10x:** an isolation bug could stay hidden until two real companies share the platform.
- **Fix cost:** medium; prove on a Neon branch, keep the suite in CI (step 30).

### D5. Transitive dependency vulnerabilities
- **Evidence:** `npm audit` reports transitive advisories (recorded at step 24); no production dependency is directly vulnerable.
- **Decision:** accepted in writing with revisit dates (see `decision-log.md`, 2026-12-08). Do **not** run `npm audit fix --force` (it would break pinned versions).
- **Revisit:** 2026-12-31, or when a fix is available without a major bump.

### D6. Two accepted security findings from step 24
- **Evidence:** `SEC-ERR-DETAIL` (`src/index.ts` around 455-460), `SEC-CSP-INLINE` (`src/index.ts` around 487-488).
- **Risk at 10x:** error detail and inline CSP weaken defence in depth; not a known exploit.
- **Revisit:** step 33 (security as product).

### D7. Runtime pinned to the newest supported date
- **Evidence:** `compatibility_date` at the current workerd maximum (2026-08-22).
- **Risk at 10x:** low now; a maintenance item when the toolchain updates.

### D8. Expenses only — no sales/inflow side
- **Evidence:** pilot-01 (2026-12-08): "sirf kharcha dekh kar pata nahi chalta ke faida hua ya nuqsan".
- **Type:** product scope gap, not a bug. Scheduled as a feature after the pilot, not sprint-1 debt.

### D9. The tool-selection eval is not key-free
- **Evidence:** `evals/promptfooconfig.yaml` and `evals/worker-provider.ts` call the live Groq model; without `GROQ_API_KEY` it scores 0/10 (seen locally 2026-12-08). So it cannot block a merge yet.
- **Risk at 10x:** the model behaviour the eval protects is unchecked on every push.
- **Fix cost:** medium; record the model's answers once, then score offline with no key.
- **CI for now:** the eval step skips cleanly when the key is absent, instead of failing everything.

## Checked and found clean
- Money is exact decimal strings with a currency; no float arithmetic in the money path.
- Every tool call writes exactly one usage row (`src/tools/execute.ts` wrapper).
- The door refuses a company ID smuggled through arguments (`src/dsor/door.ts` step 2).
