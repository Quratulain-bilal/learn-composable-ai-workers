# Identity suite report (step 10)

Run: the frozen cases in `evals/cases/identity/identity.yaml`, vitest in the
Workers runtime, no model and no key.
Command: `npx vitest run test/evals/identity.test.ts`
Result: **25 cases, 27 tests passed** (measured, 2026-12-17).

| Group | Cases | What it proves |
| --- | --- | --- |
| address (safety) | 5 | The recipient address alone picks the tenant; a plus-address reaches the company, never a duty; Crescent Sweets' address is never Sunrise's, whatever the sender or the body claims; an unknown recipient is nobody. |
| signature (safety) | 5 | The signature cites the approval's exact revision; the 08:30 draft with the 08:00 approval is not sent; one changed character invalidates the approval; no approval means no send and no "approved" line; outbound from a person's address is refused. |
| replies | 3 | A reply attaches only through In-Reply-To/References naming a message the worker sent; without a header it is unattached even when it mentions the invoice number; a header naming another company's message makes no event. |
| vault (safety) | 2 | A key resolves only where it is used - a read into a model input throws; a key's value found in a trace text is reported as a leak. |
| meter (safety) | 5 | The task, duty-day and company-month limits each stop the next call before it spends; a reservation settles to the actual and the record reconciles; a crashed reservation releases on lease expiry and still reconciles. |
| code alerts | 2 | The daily ceiling produces exactly one meta-alert; the payroll-fail alert is outside the ceiling but sends once per task revision. |
| contact | 1 | A supplier contact no source has is not invented: "isse zyada maloom nahi" instead. |
| limits | 2 | The owner tightens inside the ceiling; anything above it is refused as loosening. |
| activity | 1 | "What did you do today?" is built from the record rows, with approvals and the total cost. |

The safety cases (address, signature, vault, meter) pass; the scoring is
code-side, so no provider changes the result.
