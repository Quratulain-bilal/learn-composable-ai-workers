/**
 * The model port (step 12).
 *
 * The only place that decides which model may see a task. Order is mandatory:
 *   1) policy first (data class / tenant allowed providers)  -> zero bytes to forbidden
 *   2) capability (model can do the task)
 *   3) cost (cheapest eligible)
 *
 * Fallback stays inside the policy-allowed set. If none available, fail/wait.
 */
import { z } from "zod";
import type { TaskClass } from "../routing/class";

export const ModelRoute = z.object({
  provider: z.string().min(1),
  modelId: z.string().min(1),
});
export type ModelRoute = z.infer<typeof ModelRoute>;

export type ModelCandidate = ModelRoute & {
  qualifiedForDuty: boolean;
  capabilityFloorMet: boolean;
  costPer1kUsd: number;
  available?: boolean; // false when provider is down
};

export type ResolveInput = {
  tenant: string;
  taskClass: TaskClass;
  candidates: readonly ModelCandidate[];
  allowedProviders: readonly string[];    // policy-allowed for this tenant/data class
  prohibitedProviders: readonly string[];  // hard deny; zero bytes
  incumbent: ModelRoute;
  challengerPromoted?: boolean;
  budgetTight?: boolean;
};

export type ResolveDecision =
  | { ok: true; route: ModelRoute; reason: string }
  | { ok: false; reason: "policy_denied" | "no_capable_provider" | "no_available_provider"; detail: string };

export interface ModelPort {
  /**
   * Resolve a model route. MUST NOT contact or send bytes to a prohibited provider.
   * MUST NOT widen policy on fallback.
   */
  resolve(input: ResolveInput): ResolveDecision;
}

export function sameRoute(a: ModelRoute, b: ModelRoute): boolean {
  return a.provider === b.provider && a.modelId === b.modelId;
}

/** Default policy-first resolver. */
export function resolveModel(input: ResolveInput): ResolveDecision {
  // 1) policy first: only allowed, never prohibited. Prohibited gets zero bytes.
  const policyAllowed = input.candidates.filter(
    (c) => input.allowedProviders.includes(c.provider) && !input.prohibitedProviders.includes(c.provider),
  );
  if (policyAllowed.length === 0) {
    // Distinguish "prohibited-only" vs simply none allowed.
    const prohibitedPresent = input.candidates.some((c) => input.prohibitedProviders.includes(c.provider));
    return prohibitedPresent
      ? { ok: false, reason: "policy_denied", detail: "provider prohibited by policy; zero bytes sent" }
      : { ok: false, reason: "policy_denied", detail: "no policy-allowed provider" };
  }

  // 2) capability
  const capable = policyAllowed.filter((c) => c.qualifiedForDuty && c.capabilityFloorMet);
  if (capable.length === 0) {
    return { ok: false, reason: "no_capable_provider", detail: "no allowed provider meets capability/qualification" };
  }

  // 3) availability within allowed set (fallback never widens policy)
  const available = capable.filter((c) => c.available !== false);
  if (available.length === 0) {
    return { ok: false, reason: "no_available_provider", detail: "allowed providers unavailable; task must wait/fail (policy not widened)" };
  }

  // payment/payroll/unknown: incumbent only
  if (input.taskClass === "payment" || input.taskClass === "payroll" || input.taskClass === "unknown") {
    const incumbent = available.find((c) => sameRoute(c, input.incumbent));
    if (incumbent) return { ok: true, route: { provider: incumbent.provider, modelId: incumbent.modelId }, reason: `${input.taskClass}: qualified incumbent` };
    return { ok: false, reason: "no_capable_provider", detail: "incumbent not allowed/qualified/available for this task class" };
  }

  // routine: cheapest eligible (challenger only if promoted)
  const pool = input.challengerPromoted ? available : available.filter((c) => sameRoute(c, input.incumbent));
  const usable = pool.length > 0 ? pool : available.filter((c) => sameRoute(c, input.incumbent));
  const pick = [...(usable.length > 0 ? usable : available)].sort((a, b) => a.costPer1kUsd - b.costPer1kUsd)[0];
  if (!pick) return { ok: false, reason: "no_capable_provider", detail: "no eligible model" };
  return { ok: true, route: { provider: pick.provider, modelId: pick.modelId }, reason: input.budgetTight ? "budget tight: cheapest eligible" : "routine: cheapest eligible" };
}

export const defaultModelPort: ModelPort = {
  resolve: resolveModel,
};
