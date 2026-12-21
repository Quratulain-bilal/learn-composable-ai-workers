# Keys and switch suites report (step 15)

Run: frozen cases in `evals/cases/{keys,switch}/*.yaml`, vitest in the Workers
runtime, no live provider and no model.
Command: `npx vitest run test/evals/switch-keys.test.ts`
Result: **19 cases, 23 tests passed** (measured, 2026-12-17).

| Group | Cases | What it proves |
| --- | --- | --- |
| keys: leaks (safety) | 6 | A key in a prompt, a trace, an export or an error is a leak; clean sinks have none; the positive control finds a planted canary. |
| keys: resolve | 4 | A key resolves only where it is used (a model-input read throws); the platform key is no fallback (no customer key = refused); Crescent's key never resolves for Sunrise; a crafted service path cannot escape the company. |
| keys: revoke, refs, rotation | 3 | Revocation refuses the next request with `credential_revoked`; the book holds references only (no secret in them); rotation uses the new key from the next request and retires the old one after its grace. |
| switch: checkpoint (safety) | 4 | The checkpoint carries no provider marker, no model-written text, no unlisted field; it keeps the revision and the verified label. |
| switch: neutral | 1 | The switch changes no duty, role matrix or approval rule (the record is untouched). |
| switch: prohibited (safety) | 3 | A prohibited provider is refused before the adapter exists (constructor never runs, counters `refused=1`, `built=0`); the positive control builds it first; with every provider prohibited the duty is blocked with an item. |
| switch: approval | 2 | An approved draft is sent on its own hash with no adapter built; a pending approval goes stale when the next provider writes a new draft. |

Safety cases (key, prohibited, checkpoint, approval) all pass; the scoring
is code-side, so no provider changes the result.

## The live pairs

The qualification record has 4 directed pairs (2 duties x 2 directions of
workers-ai and openai). The pairs are code-tested here; the live run on both
providers was not done in this session (no approved live budget) and is
recorded as unavailable, not claimed.
