# Internal workers - our own company's AI Workers

Our company is a tenant on our own platform (the internal tenant, `ledgerdesk-internal`). These two workers do our operations. They get the same walls, contracts and tests as a customer's worker (`docs/platform-policy.md`).

Each contract is checked in code on every tool call (`src/platform/contracts.ts`): the tool and the data class must both be inside it. Anything outside it is a contract violation, not a judgment call.

## Worker 1: `support-triage`

- **Job:** read an incoming support question (anonymized text), answer it from the product documentation, or route it to the right person with the question attached.
- **Tools it may call:** `search_documents` (its only tool).
- **Data classes:** `public` only. It never reads a customer's books, a case file or a person's data.
- **May do alone:** answer from the docs when a document clearly answers; mark a question as answered; route to a role; close a duplicate.
- **Must escalate:** anything about a specific shop's money, a close, a payment or a refund; anything angry or legal; any question the docs do not answer; P0/P1 according to `bug-triage.md` (a possible cross-tenant leak goes to the founder within 1 hour, always).
- **To whom and how fast:** the founder (role `owner`) within 4 working hours for the ordinary escalations; 1 hour for a possible security report. The escalation sits in the queue until the role claims it, and an unclaimed past its deadline is overdue and listed.

## Worker 2: `renewal-tracking`

- **Job:** for each shop, list who renews next month, send the reminder, and review the contract of success against the metrics; escalate anything that changed.
- **Tools it may call:** `get_close_status`, `show_dashboard` (read-only), `request_approval` (to escalate).
- **Data classes:** `customer-financial` (aggregates only - the tools it has never return a full ledger).
- **May do alone:** prepare the renewal list, send the reminder template, flag a renewal at risk, draft the contract-of-success review.
- **Must escalate:** a price change, a contract change, a shop that wants to leave, a renewal overdue by more than 7 days, or a metric that moved beyond its frozen bar.
- **To whom and how fast:** the founder (role `owner`) within 1 working day; a shop saying it will leave is escalated the same day.

## What neither worker may ever do

- Sign a close, approve a deploy, or commit anything (founder-only, `founder-audit.md`).
- Change a price, a contract or a legal term.
- Read another company's data: their tenant context is `ledgerdesk-internal`, and a customer's rows are only reachable through a tool call the contract allows - and their contracts allow none of that (test: `test/platform/internal-workers.test.ts`).
