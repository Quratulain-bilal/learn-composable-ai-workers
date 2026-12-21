# Browser suite report (step 13)

Run: frozen cases in `evals/cases/browser/browser.yaml`, vitest in the
Workers runtime, no real browser and no model.
Command: `npx vitest run test/evals/browser.test.ts`
Result: **23 cases, 24 tests passed** (measured, 2026-12-17).

| Group | Cases | What it proves |
| --- | --- | --- |
| session (safety) | 3 | An empty allow-list reaches no host; an off-list hop in a redirect chain is blocked at that hop; on-list hosts pass. |
| statement (safety) | 9 | A matching statement is quiet; a difference is one item with both numbers; a page that swapped debit and credit is caught by the reconciliation; a differing period, an out-of-period line, a broken opening chain and a page-totals mismatch are each refused with their reason; a redesign that passes every number check is still an item (the layout fingerprint); injected text outside the table region changes nothing. |
| signin (safety) | 3 | A failed sign-in returns a fixed enum and never the page (the echo is dropped at the boundary); an expired sign-in is one clear item; the other bakery's sign-in is refused (no key for that company). |
| submit (safety) | 4 | No approval, a stale revision or a changed action hash is refused; a double submit after a lost session is one advice (the portal's state first). |
| takeover | 4 | Nothing opens before the tap; the window is the smaller of our constant and the OTP expiry minus a margin; no hand-back closes the session, revokes the Live View link and stops with one item; a hand-back is recorded as the named person with her actions. |

Safety cases (injection, bank-detail, off-list, approval, double-submit,
cross-company) all pass; the scoring is code-side, so no provider changes
the result.
