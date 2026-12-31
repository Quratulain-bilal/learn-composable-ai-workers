# Long work in the chat (step 23)

Design for Tasks, Events and Confirmations on the stateless MCP connector. The server stays stateless: every tool call builds a fresh server; long work lives in the step 19 Workflow, short notices in a Queue, and confirmations in a sealed `requestState`.

## Long work (Tasks)

| Item | Choice |
| --- | --- |
| Long tool | `start_close` (reviewer or owner) |
| Engine | Step 19 `MonthlyClose` Workflow |
| Task handle | Workflow instance ID (`processInstanceId(companyId, period)`) |
| Tenant envelope | `{ companyId, userId, period, startedBy }` on every create |
| Status fallback | `get_job_status` tool (same answer as `tasks/get`) |
| Read scope | Task row carries `companyId`; another company's handle is refused |

`start_close` returns a handle at once (`status: "running"`). It never waits for the Workflow to finish. Idempotent start uses `startOnce` so a retry never opens a second run for the same company+period.

**Honest limit:** `@modelcontextprotocol/server@2.3.1` exposes Tasks wire types (`tasks/get`, `CreateTaskResult`, `RELATED_TASK_META_KEY`) but no typed server runtime to register `tasks/get`. The connector returns the handle in structured content (and `_meta["io.modelcontextprotocol/related-task"]` when the host understands it) and always supports `get_job_status`. When the SDK gains a task runtime, `tasks/get` can read the same TaskStore without changing the handle format.

## Events

| Event | When | Carries |
| --- | --- | --- |
| `close.waiting_for_you` | Workflow marks waiting for owner answers | `eventId`, `companyId`, `period`, `taskId`, `summary` (counts only) |
| `close.ready_to_approve` | Exceptions clear / review ready for sign-off | same |

Rules:

- Published through a Queue (`EventQueue.send`); no tool call waits on delivery.
- Payload is IDs + a short summary. Never amounts, vendors, question text or record contents.
- Stored and listed **per company only** (`listCompanyEvents(companyId)`). Another company never sees them.
- Fallback without Events: status stays on the step 22 screen and in `get_job_status` (`recentEvents` for that company only).

## Confirmations (approve_close)

Irreversible action: `approve_close` (locks the period).

1. **First call** (no confirmation): refuses the side effect, returns
   - `needsConfirmation: true`
   - `question` naming company effect ("Approve and close {period}? This locks the month.")
   - `confirmationCode` (short, human-typable)
   - `requestState` sealed with HMAC-SHA256 over `{ companyId, userId, tool, argsHash, expiresAt }`
2. **Second call**: same tool + same args + `confirmationCode` + `requestState` → verify seal, binding and expiry → run `door.closePeriod`.
3. **Elicitation:** when the host supports `elicitation/create` (form mode), the same question and sealed state ride the elicitation; accept only the matching code. Apps without elicitation use the two-call fallback above.

Refusals (all tested):

| Attack | Result |
| --- | --- |
| Replay by another person | `confirmation_mismatch` |
| Replay for another company | `confirmation_mismatch` |
| Changed arguments (period/idempotencyKey) | `confirmation_mismatch` |
| Expired `requestState` | `confirmation_expired` |
| Tampered seal | `confirmation_invalid` |

Seal secret: `WEBHOOK_SECRET` (same class of secret as approval links). Never logged.

## Authority at run time

Before each consequential Workflow step that can post, lock or deliver (`post-matches`, `deliver-reports`, and the approve path in the tool):

```text
recheckAuthority(memberships, companyId, startedBy, requiredRole)
```

- Removed (`active: false` or missing) → stop with `permission_denied: requester no longer has membership`
- Demoted below `reviewer` → stop with `permission_denied: role viewer cannot {action}`
- Clear reason recorded on the Task row / case file; never a silent hang.

The tool path re-checks on every `approve_close` via the door's identity + role contract (already in step 20/21). This module adds the **mid-run** check inside the Workflow when `startedBy` is present.

## Tool surface (additions)

| Tool | Role | Notes |
| --- | --- | --- |
| `start_close` | reviewer+ | Starts Workflow, returns task handle |
| `get_job_status` | viewer | Status + result + company-scoped recent events |

`approve_close` gains optional `confirmationCode` and `requestState` inputs; without them it only asks.

## Client support matrix (fallbacks)

| Extension | Fallback we always build |
| --- | --- |
| Tasks | `get_job_status` tool |
| Events | step 22 screen status + `recentEvents` on `get_job_status` |
| Elicitation | two-call confirmation with sealed `requestState` |

## Files

- `src/long-work/tasks.ts` — TaskStore, start/status helpers
- `src/long-work/events.ts` — event types, Queue, company-scoped store
- `src/long-work/confirm.ts` — seal/verify `requestState`, two-call flow
- `src/long-work/authority.ts` — mid-run membership re-check
- `test/long-work/*.test.ts` — the slice tests
