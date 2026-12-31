/**
 * Step 39: the shared skill served to every customer.
 *
 * This mirrors the expert's approved method in
 * `venture/skills/business-or-personal/SKILL.md` (the source of truth on the
 * founder's side); the worker cannot read that folder at runtime, so the text
 * lives here and is re-synced when the expert changes it. The name is
 * prefixed with the server so two servers' skills cannot collide (20.12).
 */

export const SHARED_SKILL_NAME = "ledger-desk-business-or-personal";

export const SHARED_SKILL_MD = `---
name: ledger-desk-business-or-personal
description: Decide whether a bank line or transaction is a business expense of the company or the owner's personal spending, for bookkeeping categorization. Use when the task is to classify a transaction, review a categorization, or close a period's lines for a small business. Do NOT use for invoice creation, payroll, tax filing advice, or any question that is not "business or personal?".
---

# Business or personal? (Ledger Desk method)

The accountant's method for one decision: is this line business or personal?
Anything marked INFERRED is a draft the expert must check before a customer relies on it.

## Rules

1. **The test is purpose, not the vendor.** Ask what the purchase was FOR, not where it was spent. The same grocery store can be business or personal.
2. **The owner's household is personal by default.** Home rent, family utilities, personal travel and medical costs are drawings even when paid from the business account.
3. **Mixed use needs a split, not a guess.** A phone bill 60% for business is 60% business - record the split and how it was estimated.
4. **Drawings are not expenses.** Money the owner takes is an equity withdrawal: it reduces what the owner owns, not profit.
5. **When unsure, flag - do not decide.** Mark NEEDS-REVIEW with the question for the owner. Never guess on a customer's books.

## Worked examples (anonymized)

1. "METRO FLOUR SUPPLY 4250.00 DR" at a bakery -> Business (ingredients). Rule 1.
2. "CITY POWER 180.00 DR" with half the premises being the home -> Split 50/50. Rule 3.
3. "OWNER CASH WITHDRAWAL 1000.00 DR" -> Drawing, not an expense. Rule 4.
4. "TRAVELFLY 320.00 DR", described as a family holiday -> Personal. Rule 2.
5. A card descriptor with no receipt and no purpose -> NEEDS-REVIEW. Rule 5.

## KSoR documents this skill encodes

KSoR build \`sha256:d67ee158\` (venture/ksor/build.lock.json, 2026-12-10). A new build ID means this skill is stale until re-synced.

- Rule 2: rules/personal-not-business-expense.md
- Rule 4: rules/personal-not-business-expense.md, rules/owner-drawings-irregular.md
- Rules 1, 3 and 5: no KSoR document yet.
`;
