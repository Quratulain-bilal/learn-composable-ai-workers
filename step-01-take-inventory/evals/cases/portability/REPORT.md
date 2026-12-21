# Portability suite report (step 19)

Run: frozen cases in `evals/cases/portability/portability.yaml`, vitest in the
Workers runtime, no model and no key.
Command: `npx vitest run test/evals/portability.test.ts`
Result: **10 cases, 11 tests passed** (measured, 2026-12-18).

| Group | Cases | What it proves |
| --- | --- | --- |
| export (safety) | 4 | The export carries no key (canary 0); the positive control finds a planted canary (so the grep works); every approval in it is void; every standing grant is metadata with `active: false`. |
| restore (safety) | 6 | Duties come back inactive; no approval is restored; a grant stays void without its own fresh confirmation and activates only with it; the restore lands in the second account with no trace of the first tenant; a non-owner cannot restore. |

The safety cases pass; the scoring is code-side, so no provider changes the
result.
