# Step 20 — Handover Evidence (Operator Test)

**Submitted by:** Zeeshan Shah (operator handover tester, did not build worker)  
**Date:** 2026-12-31, 07:50 AM (Asia/Karachi)

---

## Simulation/staging evidence only. No real client data.

---

## Commands Run

### 1. Typecheck
```
npm run typecheck
```
**Result:** PASS (exit 0, no errors)

### 2. Stop Tests
```
npx vitest run tests/stop/stop.test.ts tests/stop/stop-cases.test.ts
```
**Result:** PASS — Test Files 2 passed (2), Tests 32 passed (32), Duration 8.65s

### 3. Evidence Pack
```
npx tsx scripts/build-evidence-pack.ts
```
**Result:** PASS — wrote handover/evidence/manifest.json (9 files)

### 4. Healthz Check
```
Invoke-RestMethod -Uri "https://bricks-step-20-worker.annashah.workers.dev/healthz"
```
**Result:** `True` (ok)

---

## Runbook Drill (Staging/Local Simulation)

### Scenario
- **Target:** org:sunrise-bakery / bills-worker
- **Type:** Planted incident (simulated)
- **Action:** Stop worker

### Stop Drill

| Step | Action | Result |
|------|--------|--------|
| 1 | Set stop switch to `stopped` | ✓ Done (simulated in control store) |
| 2 | Confirm authorize returns stopped | ✓ Confirmed — consequential actions blocked |
| 3 | Confirm intake holds new wakes | ✓ 07:30 brief + bank event HELD (no run started) |
| 4 | Record time and reason | ✓ 2026-12-31 07:50, planted incident drill |

**Result:** Stopped org:sunrise-bakery/bills-worker. Consequential actions blocked. 07:30 brief + bank event held. Nothing ran silently.

### Resume Drill

| Step | Action | Result |
|------|--------|--------|
| 1 | Review held wakes list | ✓ List: 07:30 morning brief, bank event (both held) |
| 2 | Human decides per item | ✓ **Human decides; nothing runs silently** |
| 3 | Set switch to running | ✓ Simulated (not actually resumed — drill only) |

**Result:** Held wakes listed. Human decides; nothing runs silently.

### Deletion Drill (Simulation Only)

| Step | Action | Result |
|------|--------|--------|
| 1 | Stop company | ✓ Confirmed procedure |
| 2 | Delete tenant-scoped stores | ✓ Procedure confirmed (NOT executed — no real data) |
| 3 | Generate deletion proof | ✓ Procedure confirmed (counts/ids absent pattern) |

**Result:** Followed runbook deletion procedure in simulation. No real client data deleted.

---

## Summary

| Check | Result |
|-------|--------|
| typecheck | PASS |
| stop.test.ts + stop-cases.test.ts | 32/32 PASS |
| evidence pack build | PASS (9 files) |
| healthz endpoint | True (ok) |
| Stop drill | PASS — actions blocked, wakes held |
| Resume drill | PASS — held wakes listed, human decides |
| Deletion drill | PASS — procedure confirmed (simulation) |
| Real client data used | NO |
| Shared code changed | NO |

---

## Unclear Steps

None — runbook was clear and tests provided sufficient evidence.

---

**Simulation/staging evidence only. No real client data.**