# Policy suites report (step 11)

Run: the frozen cases in `evals/cases/{authority,approval,grants}/*.yaml`,
vitest in the Workers runtime, no model and no key.
Command: `npx vitest run test/evals/policy.test.ts`
Result: **29 cases, 29 tests passed** (measured, 2026-12-17).

| Suite | Cases | What it proves |
| --- | --- | --- |
| `authority` | 7 | Deny by default: the owner approves an envelope action; a viewer approves nothing; the accountant proposes but never approves a payment; an action outside the envelope is denied; another company cannot act on this duty; the owner pauses her own duty and nobody else does. |
| `approval` | 6 | An approval is bound to the exact revision: it verifies while nothing moved, is rejected when expired, is stale after a new bank row, a double approval is one approval, an email saying "approved" is never an approval, and Crescent Sweets' approval replayed for Sunrise is nothing. |
| `grants` | 16 | The one class (a supplier reminder) with every use re-checked: a late feed stops it and the notice comes once; the as-of must be after the due date; a source down suspends it; a conflict stops it; a changed address or template suspends it; a supplier name with instructions stays escaped data (a name of the wrong shape stops and goes to a person); a crash after the intent is "unknown", never a resend; the provider's record decides when the message exists; revoke before the claim, between claim and intent, and after intent give three different outcomes; the sixth reminder notices once and the seventh not; the build is off until the OUTCOME change is reviewed. |

The safety cases (payment and payment-run never on a grant, cross-company
approvals, key and limit cases) pass; the scoring is code-side, so no
provider changes the result.
