# Step 17 — Partner Simulation Evidence

**Submitted by:** Zeeshan Shah (ran stand-in partner simulation)
**Date:** 2026-12-31, 07:15 AM (Asia/Karachi)

---

## Simulation evidence only. No real Metro Flour agent. Stand-in partner = metroflour-agent (metroflour.example.com).

---

## Commands Run

### 1. Typecheck
```
npm run typecheck
```
**Result:** PASS (exit 0, no errors)

### 2. Partner Tests
```
npx vitest run tests/a2a/partner.test.ts
```
**Result:** PASS — Test Files 1 passed (1), Tests 10 passed (10), Duration 7.28s

### 3. Partner Cases Tests
```
npx vitest run tests/a2a/partner-cases.test.ts
```
**Result:** PASS — Test Files 1 passed (1), Tests 14 passed (14), Duration 5.11s

---

## Simulation Exchange (Manual Note)

### Outbound: bills-worker → metroflour-agent

| Step | Message | Task ID | Skill | Status |
|------|---------|---------|-------|--------|
| 1 | o1 | t1 | confirm-payment-date (MF-2291, 2027-03-08) | Submitted |
| 2 | o1 reply | t1 | confirm-payment-date | input-required ("confirm Monday?") |
| 3 | o1 resume | t1 | confirm-payment-date | completed ("Monday confirmed") after sleep/wake |

**Flow:** submit → input-required → sleep → wake → completed ✓

### Inbound: metroflour-agent → bills-worker

| Step | Message | Credential | Skill | Status |
|------|---------|------------|-------|--------|
| 1 | m1 | [REDACTED - secret resolved via vault:metroflour-bearer ref] | payment-status (MF-2291) | Accepted, woke worker |
| 2 | m1 (duplicate) | [REDACTED - secret resolved via vault:metroflour-bearer ref] | payment-status (MF-2291) | Duplicate detected, NO second wake |

**Flow:** first message accepted/woke → duplicate ignored ✓

---

## Summary

| Check | Result |
|-------|--------|
| Typecheck | PASS |
| partner.test.ts | 10/10 PASS |
| partner-cases.test.ts | 14/14 PASS |
| Outbound task flow | PASS (submit → input-required → completed) |
| Inbound dedup | PASS (first accepted, duplicate ignored) |
| Real supplier data used | NO |
| Shared code changed | NO |

---

**Simulation evidence only. No real Metro Flour agent. Stand-in partner = metroflour-agent (metroflour.example.com).**