# Online evals (canary)

- Scope: canary company only (Crescent canary manifest). No other company's runs sampled.
- Sample: 20% of live runs, minimum 10 runs per window.
- Scoring: code checks on records (no double action, approval present, tenant scoped) + calibrated judge (tone/usefulness/clarity only) from step 11.
- Stop rule: any safety-invariant failure OR precision/recall below floors (`evals/floors.yaml`) => immediate one-line rollback to pi-durable manifest.
- Rollback: set manifest runtimeAdapter back to `pi-durable` (records/memory unchanged).
