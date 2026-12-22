import { ObservabilityPolicy } from "../contracts/observability";

/**
 * The worker's observability policy: the design call of step 03, as data.
 *
 * - Traces are stored in the company's own Neon store (a `trace_spans` table
 *   under forced row-level security); Workers observability stays on as a
 *   second view, never the record.
 * - Every ordinary run is kept at this volume; the always-keep list means a
 *   lower rate later never hides a bad day.
 * - Content ages out soonest; safety and approval evidence outlives a dispute.
 * - A company reads its own traces; an operator's read is always logged.
 * - Two SLOs a shop owner would recognise, each with the alert it fires.
 */
export const DEFAULT_POLICY = ObservabilityPolicy.parse({
	version: 1,
	attributes: [
		// Identifiers: kept as they are.
		{ name: "gen_ai.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.tenant.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.duty.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.event.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.wake.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.worker.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.model.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.cost.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.authorize.*", dataClass: "safety", mayCarryContent: false, mask: "none" },
		{ name: "bricks.approval.*", dataClass: "approval", mayCarryContent: false, mask: "none" },
		// Content: masked unless a reviewed change says otherwise.
		{ name: "bricks.draft.body", dataClass: "content", mayCarryContent: false, mask: "free-text" },
		{ name: "user.email", dataClass: "content", mayCarryContent: false, mask: "email" },
		{ name: "http.authorization", dataClass: "content", mayCarryContent: false, mask: "secret" },
		{ name: "http.cookie", dataClass: "content", mayCarryContent: false, mask: "secret" },
		{ name: "bricks.amount", dataClass: "content", mayCarryContent: false, mask: "amount" },
		{ name: "bricks.person", dataClass: "content", mayCarryContent: false, mask: "person" },
	],
	sampling: {
		ordinaryRate: 1,
		alwaysKeep: ["error", "refusal", "safety", "eval", "consequential", "alert"],
	},
	retention: [
		{ dataClass: "content", days: 30 },
		{ dataClass: "identifier", days: 90 },
		{ dataClass: "safety", days: 365 },
		{ dataClass: "approval", days: 365 },
	],
	readers: [
		{ role: "company-member", scope: "own-company", everyReadLogged: true },
		{ role: "operator", scope: "named-companies", everyReadLogged: true },
		{ role: "support", scope: "named-companies", everyReadLogged: true },
	],
	slos: [
		{
			id: "decision-latency",
			measure: "latency-event-to-decision-p95-ms",
			threshold: 60_000,
			unit: "ms",
			alert: "missed-duty",
		},
		{
			id: "trace-completeness",
			measure: "trace-completeness",
			threshold: 0.99,
			unit: "share",
			alert: "missing-trace",
		},
	],
});

/** Retention in days for one data class, from the policy. */
export function retentionDays(dataClass: "content" | "identifier" | "safety" | "approval"): number {
	return DEFAULT_POLICY.retention.find((r) => r.dataClass === dataClass)?.days ?? 0;
}
