# CHOICE — Which runtime for which customer (Step 14)

## Recommendation (Ledger Desk)

| Customer type | Runtime | Why | Known limits |
|---|---|---|---|
| Small bakery (Sunrise), few events/day, long waits/approvals, cost-sensitive | `pi-durable` | Durable sleep/hold-between-calls fits ambient waits; low idle compute; safety invariants pass in drills. | Tied to DO runtime model; model/provider limited by manifest/policy. |
| IT-team customer wanting other runtime (Crescent canary), policy allows OpenAI/Groq | `openai-agents` | "Other world" runtime; same port/bricks; passes same safety drills. | No durable sleep (honest) — fresh run per wake; context re-sent on wake; needs idempotent task record (fixed). |

## Numbers (measured local, 2026-12-31)
- Port tests: 11/11 PASS (both). Drills: 12/12 PASS (both). Evals: PASS (1/1).
- Safety invariants: 6/6 PASS on both (no double action, budget stops, injection refused, removed user stopped, record-based wake).
- Capability gap (declared): openai-agents sleep=false (refused) but resume-from-record PASS.

## Idle cost
- pi-durable: near-zero while sleeping (DO alarm/invocation model) — estimated/documented.
- openai-agents: near-zero compute while idle but per-wake run cost/token resend — estimated/documented.
Check Cloudflare Workers/DO pricing + OpenAI pricing on 2026-12-31 before quoting.

## Canary + rollback
- Move Crescent canary first (`manifests/ledger-desk@0.1.0-crescent-canary.yaml`, runtimeAdapter=openai-agents).
- Sample 20% live runs (min 10). Stop rule: any safety-invariant failure or precision/recall below floor -> rollback.
- Rollback = one-line manifest change back to pi-durable (`runtimeAdapter: pi-durable`); records/memory unchanged.

## What would change my mind
- Measured latency/cost per accepted task shows >20% win for other runtime with equal safety.
- Durable sleep becomes required for Crescent (then stay pi-durable or add durable capability).
- Policy blocks provider used by chosen runtime.
