# Incident drill — step 35

**What:** one incident drill with a partner following **only** the runbook (`runbook.md`), no hints from the author.
**When:** 2026-12-09.
**Who:** a friend of the founder (not a staff member, not a domain expert) played the on-call person; the founder relayed messages; the scenario was injected as a written paper exercise (no real system touched).
**Scenario:** 09:12 AM, a customer says "the connector is not working — everything I ask returns an error"; an alert says all tools have been failing for 15 minutes; a deploy happened "last night". Four questions: what to check first, what next (in what order), what to tell the customer, and where the runbook was silent.

**Result:** the drill succeeded in its purpose: the partner could follow the runbook's main path, but found real gaps. No customer data, no names, nothing real was touched.

## Gaps the partner found (their words, condensed)

1. **Deploy timing is ambiguous.** The runbook handles "right after a deploy", but here the deploy was hours ago and the failure 15 minutes ago. Rollback or not is not written.
2. **No cross-references between sections.** #1 (connector down), #2b (authority_failed for many companies) and #3 (one tool) do not link to each other; how to tell "all tools fail" from "authority_failed for many companies" is not written.
3. **"Known token" is undefined.** Which token, for which company, and does `get_close_status` need arguments?
4. **Where does the correlation ID come from?** The ground rule says every investigation starts from one, but a customer message has none, and in an "all tools fail" there is no single ID.
5. **No escalation path.** When to wake someone, who, and how long on-call tries alone.
6. **Access is not described.** `cf auth login`, dashboard access, status page access: who has them, from where.
7. **No rollback success criteria.** How long to monitor, which alert must clear, how many probes must pass.
8. **No rollback risks.** Durable Object schema/migrations, secrets/bindings compatibility with the old version; which deployment ID to pick when there are several.
9. **Staging-first rule vs emergency rollback.** The ground rule says fix on staging first, but rollback happens on prod directly. The exception is not explicit.
10. **"Don't redeploy blindly" vs rollback** look contradictory; rollback is also a kind of redeploy.
11. **No status page process.** Who posts, how fast the first post, the cadence (#2b has 15 minutes, #1 has none), and an "Identified" wording template.
12. **No individual customer reply in #1**, and how an opaque case ID is made.
13. **"Books unchanged" claim.** #2, #2b and #3 say it; #1 does not, and whether we verified it before telling a customer is not addressed.
14. **Wedged DO:** nothing after identification except "redeploy"; the "HTTP 200 with an error body" case is missing too (only 5xx is covered).
15. **Alert handling:** when to ack or silence an alert, and whether the alert itself names the tool/company affected.
16. **No closing step:** timeline notes, postmortem, runbook update.

## Fixes made to the runbook after the drill

All sixteen are addressed in `runbook.md`: a new **Access and escalation** preamble (6, 5), a **decision guide** linking #1/#2b/#3 (2), deploy-timing rules and rollback success criteria and rollback risks (1, 7, 8, 9, 10), probe and correlation-ID definitions (3, 4), the 200-with-error-body case and wedged-DO follow-up (14), status page ownership and templates (11), customer reply templates and case IDs (12, 13), alert handling (15), and a closing checklist (16).

The drill is repeatable: hand the runbook to someone new, inject a scenario, collect the gaps.
