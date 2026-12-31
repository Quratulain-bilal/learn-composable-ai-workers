# TRUST.md — Step 20 review answers (Ledger Desk / Roshan Bakers)

> Honest answers. No certification claimed (no SOC 2/ISO 42001/AI Act compliance claim). Evidence links point to generated artifacts.

## Topics
- **Data location/stores:** Tenant-scoped D1/DO/KV/R2 bindings per environment; region as configured in Cloudflare account (see deployment record). Evidence: [evidence/manifest.json](evidence/manifest.json).
- **Wakes & pause:** Duties scheduled (daily brief 07:30, pay-approved slot, reconciliation) and events (bank/partner/provider). Paused by stop switch checked at intake and authorize; held wakes listed on resume. Evidence: [../tests/stop/stop.test.ts](../tests/stop/stop.test.ts), [evidence/control/stop-switches.yaml](evidence/control/stop-switches.yaml).
- **Model providers/outbound log:** Only allowlisted model ports/providers per manifest; no unallowlisted outbound. Evidence: step-12/13 manifests + [evidence/manifest.json](evidence/manifest.json). (Runtime log available in worker traces.)
- **Browser sites/sign-ins:** Browser allowlisted by company manifest; sign-ins in scoped sessions/secrets. Evidence: step-09 browser manifests in repo.
- **Outside agents (A2A):** Partners only per `partners/*.partner.yaml`; verified credential + allowlist + data-class/rate limits; cut off by removing/disabled contract. Evidence: [evidence/evals/partner-report.md](evidence/evals/partner-report.md).
- **Retention/deletion:** Deletion by tenant boundary; per-store map per 35.7. Proof: `npm test` deletion tests in earlier steps (not re-faked here). Honest: full prod deletion proof requires live tenant run.
- **Tenant isolation:** Company-scoped IDs/ledgers/stores; cross-tenant access denied. Evidence: autonomy/commerce tests + stop isolation case.
- **Access/sign-in/keys:** Secrets in vault/env; no keys in repo. Least privilege bindings.
- **Logging/traces:** Task records/traces per run; operator-readable. Evidence: prior step traces/OBSERVABILITY.
- **What worker may do alone / approvals:** Gated by manifest + autonomy ledger + authorize; approvals bound to revision. Evidence: [evidence/evals/autonomy-report.md](evidence/evals/autonomy-report.md), [evidence/commerce/sunrise-bakery.yaml](evidence/commerce/sunrise-bakery.yaml).
- **Messaging/consent:** Only roster/allowlisted channels; caps/digest. Evidence: [evidence/team/ROSTER.yaml](evidence/team/ROSTER.yaml).
- **Payments:** Pay switch off by default, mandates, caps, floor, idempotency, reconciliation; test mode only until client switches. Evidence: [evidence/evals/commerce-report.md](evidence/evals/commerce-report.md).
- **Quality measurement:** Evals suites per step run in CI/local; floors. Evidence: [evidence/evals/floors.yaml](evidence/evals/floors.yaml).
- **Prompt injection/untrusted text:** Treated as data; tool allowlists/authorize deny side effects. Evidence: A2A/commerce tests.
- **Model/runtime changes:** Runtime change demotes autonomy (step 18); re-run evals before promotion.
- **Incidents:** Stop switch first; runbook. Response times: see PRICE/RUNBOOK (design call). Honest: SLA numbers are proposed, not historically measured.
- **Client exit:** Export data/config; delete tenant stores on request; provide manifests/contracts.

## Crosswalk — OWASP Top 10 for Agentic Applications (2026)
| Risk | Evidence / status |
|---|---|
| ASI01 Goal hijack | Untrusted input treated as data; duties/allowlists. [partner-report](evidence/evals/partner-report.md) |
| ASI02 Tool misuse | authorize + manifests + allowlists. [autonomy-report](evidence/evals/autonomy-report.md) |
| ASI03 Identity/privilege abuse | tenant-scoped identity, no authority in messages. stop tests |
| ASI04 Supply chain | pinned deps/compatibilityDate; versions in manifests (partial). |
| ASI05 Unexpected code exec | no arbitrary exec from model; tool contracts. |
| ASI06 Memory/context poisoning | revision-bound state, no partner fact promotion. |
| ASI07 Insecure inter-agent comms | partner contract, signed/verified intake. [partner-report](evidence/evals/partner-report.md) |
| ASI08 Cascading failures | stop switch, caps, idempotency, fail-closed. [stop tests](../tests/stop/stop.test.ts) |
| ASI09 Human-agent trust | approvals/review queue/digest; human owns sends/payments. |
| ASI10 Rogue agents | stop switch + roster/allowlist + kill by disable. [control](evidence/control/stop-switches.yaml) |

## Crosswalk — NIST AI RMF
| Function | Evidence / status |
|---|---|
| Govern | Role contract/roster, design calls, human signoffs. [ROSTER](evidence/team/ROSTER.yaml) |
| Map | Manifests/contracts define scope, data, tools, partners. [manifest](evidence/manifest.json) |
| Measure | Eval suites/floors/reports. [floors](evidence/evals/floors.yaml) |
| Manage | Stop switch, pay switch, demotion, runbook, reconciliation. [stop tests](../tests/stop/stop.test.ts) |
