# WORKFLOW.md (Simulation)

| Step | Owner | System of record | Worker may | Wake | Agent-shaped? simpler option ruled out |
|---|---|---|---|---|---|
| Invoice arrives (email/portal/export) | AP clerk | ERP + shared inbox | draft/triage | email/export event | build; rule-only can't read varied invoices/exceptions |
| Match PO+GR (clean) | AP clerk | ERP | draft recommendation | schedule/batch event | redirect simple cases to deterministic match rule; worker handles ambiguous |
| Exception triage (price/short/missing GR/duplicate) | Sana/AP clerk | ERP + Excel tracker | draft + request info | event (new exception) | build; needs judgement across sources |
| Chase missing GR | AP clerk / warehouse mgr | WhatsApp/ERP | draft message only (human sends) | schedule | build draft; sending is human-approved |
| Supplier bank-detail change | Sana + supplier call | Vendor master (ERP) | **NOT TOUCH** (human only) | n/a | human-only; fraud risk |
| Payment proposal | Sana | ERP | draft with approval | schedule before cut-off | build draft; release stays human |
| Release payment | Finance (Faraz/Sana) | Bank/ERP | **NOT TOUCH** (human approves/releases) | n/a | human-only; money movement |
| Month-end exception report | Sana | ERP/reporting DB | draft report | schedule | build |

At least one step stays with people: bank-detail changes and payment release stay human (reason: fraud/money risk, client constraint).
