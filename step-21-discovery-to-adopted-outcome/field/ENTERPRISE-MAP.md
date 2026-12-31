# ENTERPRISE-MAP.md (Simulation)

| System | Access | Approver | If down | Needed before go-live |
|---|---|---|---|---|
| ERP (on-prem) reporting DB | read | IT head Kamran | use last export; no writes | read-only DB creds, IP allowlist/VPN |
| ERP write/API | none in pilot (drafts only) | Kamran + procurement | n/a | written sign-off for any write scope |
| Shared inbox | read metadata/attachments (scoped) | Kamran/IT security | queue retries | mailbox scope + audit |
| Bank/payment rail | no direct access in pilot | Faraz/Kamran | manual | never in pilot; mandates+pay switch later |
| WhatsApp | draft only, human sends | Sana/Faraz | manual follow-up | approved channel policy |

Data residency: Pakistan or approved cloud region. No real customer data in pilot; synthetic only.
