# Runbook — the five most likely incidents

For each incident: **how to find it → how to stop it → how to fix it → how to tell customers.** Written for whoever is on call at 2 a.m.; follow it literally, in order. Customer communication never contains customer data beyond the customer's own company and an opaque case ID.

**Ground rules**
- One correlation ID or trace ID follows every job. Start every investigation with it (see `docs/service-levels.md`).
- Never trust memory: check the Worker version first (`cf workers deployments list`), then the logs, then the data.
- Prod and staging are two Workers: `ledger-desk-product` and `ledger-desk-staging`. Fix on staging first; the one exception is the emergency rollback in #4, which goes straight to prod.
- If customer data might be exposed, stop at incident #5's steps before anything else.

**Access (who has what; all logins from the founder's machine or the browser console)**
- `cf auth login` and Cloudflare dashboard: the founder (account owner). No other person has prod access yet; add one before launch.
- Neon console and the Neon API key: the founder. The key lives outside the repo and is revoked after use.
- Status page: `status/index.html` on GitHub Pages, edited by whoever is on call through a pull request to the fork.
- Ops probe token: a test bearer token for a made-up ops company, kept in the team password manager (never in the repo, chat or a ticket).

**Escalation**
- On call works alone for 30 minutes, then wakes the founder (phone on the subscription record). Anything touching customer data (a possible cross-tenant leak) wakes the founder immediately, no waiting.
- If the founder is unreachable for 60 minutes in a customer-visible outage, post the status page update alone and keep mitigating.

**Probe (what "known token" means)**
- One `tools/call` of `get_close_status` with `{"period":"2026-10"}` (it needs that one argument) against `https://ledger-desk-product.learn-mcp-step-01.workers.dev/mcp`, using the ops probe token.
- Interpreting: 5xx or timeout = platform down (#1). A refusal like `authority_failed` for the ops company = membership/config (#2b). One tool failing while the probe passes = #3. An HTTP 200 whose body is an error (`isError: true` or `ok:false`) counts as FAILURE, not success.

**Correlation ID when you don't have one**
- If the customer message has none: ask them for the exact time (UTC) and the company, then use their `companyId` as the search key in log lines for that window.
- For a platform-wide incident there is no single ID: take the `traceId` of any one failing request from the logs and investigate with that; the incident itself is tracked by its UTC start time.

**Which incident is it? (decide in the first five minutes)**
1. Run the probe (above). Then:
2. Probe fails with 5xx or timeout → **#1** (connector down).
3. Probe is refused (`authority_failed`) and several companies are affected → **#2b** (membership store).
4. Probe passes but one tool refuses → **#3** (one tool).
5. Errors started within 60 minutes of a deploy and the deployed version matches → treat as **#4** first (rollback), then return to the matching section.
6. A customer reports seeing another company's data → **#5** immediately, before anything else.

## 1. The connector is down for everyone (all tools failing)

**How to find it**
- Symptoms: every chat says the connector failed; the read-error alert fires (`"Customers can't see their books"`).
- Confirm: run the probe (see Probe above). 5xx or timeout → platform problem; a single tool refusing while the probe passes → go to #3.
- Logs: dashboard → Workers & Pages → `ledger-desk-product` → Observability. Recent deploy? `cf workers deployments list` and compare with when the errors started.

**How to stop it**
- Errors started **within 60 minutes** of a deploy → roll back now (see #4) before investigating further.
- Errors started **hours after** a deploy → treat it as a normal incident first (investigate); rollback only if the cause points at the deployed code.
- If not a deploy: nothing to "stop" server-side; the worker is already failing. Do not redeploy blindly on top.

**How to fix it**
- Check Cloudflare status (cloudflarestatus.com) for a platform incident → if platform, wait and monitor.
- If our code: reproduce on staging (`cf observability tail --worker ledger-desk-staging` while calling one tool), fix, test (`npx tsc --noEmit; npx vitest run`), deploy staging, verify, deploy prod.
- Durable Object errors on one object only → the object may be wedged; `cf observability tail` shows which class. After identifying it: dashboard → Durable Objects → the instance → restart/delete the instance (or wait for eviction), then re-run the probe. A redeploy is not the fix for a single wedged object.

**How to tell customers**
- Individual reply to the reporting customer (same 15-minute cadence as the status page): "We are on it. Nothing you recorded is lost or duplicated. Next update in 15 minutes." Only once verified (see below) may you add "your books are unchanged".
- Status page: first post **within 15 minutes** of confirming a real incident, then every **30 minutes** until resolved (more often if something changes): "Investigating" → "Identified" (only once known) → "Monitoring" (fix in, watching) → "Resolved" with what was affected and the window (times in UTC). One line, no internals, no other customer's data.
- Before saying "books unchanged": confirm no close or write proceeded during the incident (the door fails closed, but check the case file / audit log for that company), and that nothing posted twice.

## 2. A close is stuck (started, never ends)

**How to find it**
- Symptom: "A close is stuck" alert; or a customer says the month never finished.
- Logs: search `workflow:"monthly_close"` for the customer's `correlationId`/`jobId` (`company:<cid>:close:<yyyy-mm>`). A `status:"started"` with no `closed`/`timed_out`/`stopped` after 25 h is stuck (the two review windows are 1 day each).
- Case file: the matter's status in the case file DO shows where it stopped (`waiting_on_owner` = normal wait, `open` with no recent step = stuck).

**How to stop it**
- The coordinator is the stop switch: as the company owner, `halt_process` (tool) on that company/period, or `coordinator.halt(companyId, period)` from the Coordinator DO. This stops the workflow spending budget on further steps.
- Workflow instances can also be terminated from the dashboard (Workflows → monthly-close(-staging) → the instance → Terminate).

**How to fix it**
- Usual causes: a step threw and retried past its limit; the owner/accountant event never came (timeout path should handle it); budget refused (`endStep` reason `budget`).
- After halting: inspect the last completed step in the dashboard, fix the cause (e.g., raise `CLOSE_BUDGET_MICRO_USD`, or the owner answers), then re-start the close for that period. `start_close` is idempotent per instance ID, so a restarted job resumes the same instance if it is still alive, or creates a fresh one if the old one ended.
- The book is never silently re-posted: posting goes through the door with idempotency keys.

**How to tell customers**
- To the one customer: "Your December close paused while we fix X; your books are unchanged; we will resume it and confirm." Status page only if more than one customer is affected.

## 2b. `authority_failed` for many companies (membership store reset)

**How to find it**
- 15 min me ≥3 companies ke liye error: `authority_failed: The database no longer recognises this membership.`
- Workers metrics me incident ke shuru me isolate restart ya redeploy dikhta hai; staging (fresh state) par masla nahi aata.
- Logs ki har line me `companyId` hai: refusals me kitne alag companies hain wo count karen (ek = single-customer issue, kai = ye section).

**How to stop it**
- Server par rokne wali koi cheez nahi — door fails closed hai, isliye koi close aage nahi badhta. Bas customers ko batayen ke books unchanged hain.

**How to fix it**
1. Confirm: known members ki membership list khali hai? (isolate recycle ne memory stand-in uda di)
2. Better Auth org data (Neon) se memberships dobara load karen, ya members ko re-invite karen.
3. Ek customer par verify karen (read chal jaye).
4. Atki hui closes resume karen.
- **Permanent:** Neon adapter wiring — jab tak membership memory me hai, har isolate recycle par ye dohraye ga.

**How to tell customers**
- "Aapki books me koi tabdeeli nahi hui; hum 15 minute me update denge." Sirf us customer ka zikr, 15-min cadence.

## 3. One tool refuses for everyone (e.g., record_expense)
**How to find it**
- Symptom: expense-recording alert; chat says "permission denied" or "the door refused".
- Logs: `{mcp_tool:"record_expense", ok:false}` lines; read the `error` in the tool's response text.
- `permission_denied` for every role → role contract/config broke; `authority_failed` → membership store/runtime problem; `control_failed` → a KSoR rule refused (expected business behaviour, not an incident).

**How to stop it**
- If it writes bad data: disable the tool for customers by redeploying with it removed from the role contract (staging first). Reads keep working.

**How to fix it**
- Compare with staging: same refusal there? Then it is code/config → fix + test + deploy (staging → prod).
- Only in prod → runtime configuration difference (secrets, bindings). Check `cf workers secrets list` and the deploy output bindings; never print secret values.

**How to tell customers**
- "Recording expenses is temporarily unavailable; nothing you recorded was lost or duplicated; use the review screen meanwhile." Status page if it lasts more than an hour.

## 4. A bad deploy (rollback)

**How to find it**
- Errors or latency spike right after `cf deploy`; the version in `cf workers deployments list` matches the deploy time.

**How to stop it**
- Roll back to the previous version:

  ```text
  roll back in the Cloudflare dashboard (Workers - deployments - previous version)
  ```

  (or `cf workers deployments list` → pick the deployment **immediately before** the bad one → `roll back in the Cloudflare dashboard (Workers - deployments - previous version) <deployment-id>`). Do it on the affected worker only (`ledger-desk-product` by default; add `--mode staging` for staging).
- This is the **one action that skips staging** (the ground rule's exception): a rollback is the fastest way back to a version that was already verified. It is not a "blind redeploy" - it restores a known version, which is why #1's "do not redeploy blindly" does not forbid it.
- **Rollback risks, check before rolling back:**
  - Durable Object migrations are forward-only. If the bad deploy included a new migration (a new class in `cloudflare.config.ts`), old code may not understand objects already migrated → rollback can be unsafe; prefer a forward hotfix.
  - If the bad deploy added or renamed secrets/bindings, the old version may expect the old set → check `cf workers secrets list` and the deploy output.
  - When several deployments are recent, pick by timestamp and version ID, never by memory.

**How to fix it and know the rollback worked**
- Success criteria after rollback: the probe passes **3 consecutive times over 10 minutes**, the error alert clears (10 minutes with no read-error alert), and the dashboard error rate is back to its pre-deploy level. If not, roll back further or treat as #1.
- Then find the real cause on staging (reproduce, fix, full checks), redeploy staging, verify, redeploy prod.

**How to tell customers**
- If customers saw errors: one "Resolved" line with the window. If the rollback was invisible: no customer post needed.

## 5. A report that one company saw another's data (the worst one)

**How to find it**
- Treat any such report as true until proven otherwise. Get, from the customer: what they saw, when (UTC), and any screenshot with the correlation ID.
- Logs: the `correlationId` → `companyId` in the log line shows which company the request was served as. The tenant isolation suite (`npx vitest run test/tenant` or the cross-tenant suite from step 30) proves the wall in code but not in this one case.

**How to stop it**
- Immediately: pause the affected feature for everyone (disable the tool or roll back the deploy) before investigating.
- Do **not** ask the customer for more data than they already gave.

**How to fix it**
- Reproduce on staging with two made-up companies and the same call shape. If reproducible → code bug → fix with a failing test first (cross-tenant), then deploy.
- If not reproducible: audit the log lines for the window (company IDs only), the session minting path, and the row-level security of the Neon tables. Record findings.
- Per `docs/privacy-and-evidence.md`: never copy the customer's data into the repo or chat; work with synthetic data.

**How to tell customers**
- Affected customer first, privately, within 24 h: what happened, what data class was involved, what we did, what we are doing, one contact. Then the status page for the rest ("a bug affecting one account was fixed"). Follow the data-protection duties of the jurisdiction in `docs/founding-across-borders.md` if personal data was involved (notify as the law requires).

## Handling the alert itself

- Ack the alert when you start working, and note whether it names a tool and a company (our alerts carry tool + company IDs only).
- Do not silence it until the incident is resolved; a silenced alert hides the next one.
- If the alert does not name the tool/company, find the IDs from the logs and add that to the alert's query later - an alert you cannot act on is a gap.

## Closing an incident

1. Write the timeline (UTC: what you saw, what you tried, what you changed) into the incident's notes.
2. Post "Resolved" on the status page and reply to each affected customer.
3. Postmortem within 48 hours: what broke, how it was found, what changed, and which runbook section was wrong or missing - fix this runbook in the same commit.
4. Action items get an owner and a date, recorded in `venture/docs/decision-log.md`.
