# INDUSTRY — Shifa Physio (Clinic Billing)

## Industry screen (ambient worker fit)
- **Standing duties on a calendar:** claims due to two health panels on 3rd of month; remittance matching; short-payment review.
- **Outside events:** panel remittance files/responses arrive; claim status updates.
- **Changing business record:** claims, remittances, patient-account balances, short payments (money/dates change).
- **Human-kept decision:** approve/send claim, and approve any short-payment write-off. Worker drafts only.

## Worker
**Shifa Physio Billing Desk** (second worker, clinic industry) — drafts claims, matches remittances, flags short payments; never sends claims and never writes off short payments.

## Data classes / limits
- Patient clinical notes: NEVER sent to outside provider / never in model context.
- Billing/claim identifiers and amounts: only through approved model port + policy.
- Tenant isolation: clinic data separated by tenant.
