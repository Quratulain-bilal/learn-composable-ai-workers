/**
 * Step 44 — the canary: about one assignment in ten for its company runs
 * on the new release, the rest on the current one; when the canary's
 * measures are worse than the current release's, it rolls back by
 * itself. The hash is deterministic, so the same assignment always
 * routes the same way within a company, and the orgId is the store key,
 * so one company's canary never touches another company's assignments.
 */

import type { ReleaseStore } from "./release";

export interface RouteResult {
  orgId: string;
  assignmentId: string;
  releaseNumber: number | null;
  canary: boolean;
}

/** djb2 over the assignment id — deterministic, no randomness to seed. */
function hashAssignment(assignmentId: string): number {
  let h = 5381;
  for (let i = 0; i < assignmentId.length; i += 1) {
    h = ((h << 5) + h + assignmentId.charCodeAt(i)) >>> 0;
  }
  return h;
}

/** One assignment in ten: hash % 10 === 0. */
export const CANARY_MODULUS = 10;

export async function routeAssignment(
  store: ReleaseStore,
  orgId: string,
  assignmentId: string,
): Promise<RouteResult> {
  const current = await store.current(orgId);
  const canary = await store.canaryNumber(orgId);
  if (current === null && canary === null) {
    // Another company (or one with no releases at all): no release of
    // this company's wall is visible here.
    return { orgId, assignmentId, releaseNumber: null, canary: false };
  }
  if (canary !== null && hashAssignment(assignmentId) % CANARY_MODULUS === 0) {
    return { orgId, assignmentId, releaseNumber: canary, canary: true };
  }
  return { orgId, assignmentId, releaseNumber: current?.number ?? null, canary: false };
}

export interface CanaryMetrics {
  accuracy: number;
  costMicroUsdPerAssignment: number;
  assignments: number;
}

export interface CanaryInput {
  canary: CanaryMetrics;
  current: CanaryMetrics;
  measures: {
    /** Roll back when canary accuracy is worse by at least this much (0 = any drop). */
    minAccuracyDelta: number;
  };
}

export interface CanaryVerdict {
  rolledBack: boolean;
  reason: string;
}

/**
 * Compare the canary on my measures against the current release and
 * decide: keep (promote) or roll back automatically. Both companies'
 * numbers come from the caller's own records — never from the model.
 */
export async function evaluateCanary(
  store: ReleaseStore,
  orgId: string,
  input: CanaryInput,
): Promise<CanaryVerdict> {
  const canaryNumber = await store.canaryNumber(orgId);
  if (canaryNumber === null) {
    throw new Error(`company ${orgId} has no canary running`);
  }
  const accuracyDelta = input.canary.accuracy - input.current.accuracy;
  const worseAccuracy = accuracyDelta < -input.measures.minAccuracyDelta
    || (input.measures.minAccuracyDelta === 0 && accuracyDelta < 0);
  const worseCost = input.canary.costMicroUsdPerAssignment > input.current.costMicroUsdPerAssignment
    && input.canary.accuracy < input.current.accuracy;

  if (worseAccuracy || worseCost) {
    await store.markRolledBack(orgId, canaryNumber);
    return {
      rolledBack: true,
      reason: `release ${canaryNumber} rolled back: accuracy ${input.canary.accuracy} vs ${input.current.accuracy}, cost ${input.canary.costMicroUsdPerAssignment} vs ${input.current.costMicroUsdPerAssignment} microUSD per assignment over ${input.canary.assignments} assignments`,
    };
  }
  await store.promoteCanary(orgId, canaryNumber);
  return {
    rolledBack: false,
    reason: `release ${canaryNumber} kept: accuracy ${input.canary.accuracy} vs ${input.current.accuracy} over ${input.canary.assignments} assignments`,
  };
}
