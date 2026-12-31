# Commerce eval report — Step 19

Run: local vitest (code-scored, deterministic). Test mode / simulation only.

## Results
- `tests/commerce/commerce.test.ts` PASS (6/6)

## Key cases covered
- pay switch off blocks (fail closed)
- stale revision / changed facts refused
- balance floor on resulting state
- timeout/idempotency no double pay
- bad signature rejected, duplicate event deduped
- buyer scoped to own company, amount from contract
