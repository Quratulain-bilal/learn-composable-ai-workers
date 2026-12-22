import type { ObservabilityPolicy, RunWhy } from "../contracts/observability";

/**
 * The sampler: which runs are kept.
 *
 * Errors, refusals, safety cases, eval runs and runs that acted or alerted are
 * always kept, whatever the rate. Ordinary runs are kept by a deterministic
 * share of their run ID, so the same run is kept or dropped every time it is
 * asked (a coin would make two readers disagree about the same run).
 */

export type RunFacts = {
	why: RunWhy;
	runId: string;
};

/** A stable share from 0 to 1, from the run ID alone. */
export function shareOf(id: string): number {
	let hash = 2166136261;
	for (const ch of id) {
		hash ^= ch.charCodeAt(0);
		hash = Math.imul(hash, 16777619);
	}
	return ((hash >>> 0) % 10_000) / 10_000;
}

export function shouldKeep(policy: ObservabilityPolicy, run: RunFacts): boolean {
	if (policy.sampling.alwaysKeep.includes(run.why)) return true;
	if (run.why === "ordinary") return shareOf(run.runId) < policy.sampling.ordinaryRate;
	return false;
}
