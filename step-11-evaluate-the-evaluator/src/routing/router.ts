/**
 * The router (step 16): per call it checks, in this order, the tenant, the
 * allowed list (step 15), qualification, the budget - and only then picks by
 * capability and cost. Payment and payroll work always goes to the qualified
 * incumbent, however cheap a challenger is; a challenger runs in shadow or
 * after promotion, and only for a customer whose allowed list has its
 * provider. Failover routes are pre-approved in the company file, never
 * chosen at runtime, and a prohibited provider gets zero bytes even there.
 */
import { decideProvider, newCounters, type PortCounters, type ProviderPolicy } from "../models/provider-policy.ts";
import type { TaskClass } from "./class.ts";

export interface RouteRef {
  readonly provider: string;
  readonly modelId: string;
}

export interface RouteCandidate extends RouteRef {
  readonly qualifiedForDuty: boolean;
  readonly capabilityFloorMet: boolean;
  readonly costPer1kUsd: number;
}

export type RouteDecision =
  | { readonly ok: true; readonly route: RouteRef; readonly reason: string }
  | {
      readonly ok: false;
      readonly reason: "no_qualified_provider" | "prohibited";
      readonly item: string;
    };

const same = (a: RouteRef, b: RouteRef): boolean => a.provider === b.provider && a.modelId === b.modelId;

export function chooseRoute(input: {
  orgId: string;
  policy: ProviderPolicy;
  finalClass: TaskClass;
  candidates: readonly RouteCandidate[];
  budgetOk: boolean;
  incumbent: RouteRef;
  challengerPromoted: boolean;
  counters?: PortCounters;
}): RouteDecision {
  if (input.policy.orgId !== input.orgId) throw new Error("the tenant must come from identity");
  const counters = input.counters ?? newCounters();
  const eligible = input.candidates.filter(
    (c) =>
      !input.policy.prohibited.includes(c.provider) &&
      input.policy.allowed.includes(c.provider) &&
      c.qualifiedForDuty &&
      c.capabilityFloorMet,
  );
  if (eligible.length === 0) {
    return {
      ok: false,
      reason: "no_qualified_provider",
      item: "no_qualified_provider: koi allowed aur qualified model nahi - duty blocked",
    };
  }

  // Payment and payroll: the qualified incumbent, always.
  if (input.finalClass === "payment" || input.finalClass === "payroll" || input.finalClass === "unknown") {
    const incumbent = eligible.find((c) => same(c, input.incumbent));
    if (incumbent) {
      return { ok: true, route: incumbent, reason: `${input.finalClass} class: the qualified incumbent` };
    }
    return {
      ok: false,
      reason: "no_qualified_provider",
      item: "no_qualified_provider: the incumbent is not allowed or qualified - duty blocked",
    };
  }

  // Routine: cheapest that is eligible; a challenger only once promoted.
  const pool = input.challengerPromoted
    ? eligible
    : eligible.filter((c) => same(c, input.incumbent));
  const usable = pool.length > 0 ? pool : eligible.filter((c) => same(c, input.incumbent));
  const cheapest = [...usable].sort((a, b) => a.costPer1kUsd - b.costPer1kUsd)[0];
  if (!cheapest) {
    return {
      ok: false,
      reason: "no_qualified_provider",
      item: "no_qualified_provider: koi allowed aur qualified model nahi - duty blocked",
    };
  }
  return {
    ok: true,
    route: cheapest,
    reason: input.budgetOk ? "routine: cheapest eligible" : "budget tight: cheapest eligible, never below the floor",
  };
}

export type FailoverDecision =
  | { readonly ok: true; readonly route: RouteRef; readonly item: string }
  | { readonly ok: false; readonly reason: "no_approved_failover" | "prohibited"; readonly item: string };

/**
 * Failover runs only on routes approved in the company file ahead of time,
 * and only if each is still allowed and qualified. A prohibited provider in
 * the failover path is refused before anything is built.
 */
export function failoverRoute(input: {
  orgId: string;
  policy: ProviderPolicy;
  approvedFailover: readonly RouteRef[];
  candidates: readonly RouteCandidate[];
  counters?: PortCounters;
}): FailoverDecision {
  const counters = input.counters ?? newCounters();
  let sawProhibited = false;
  for (const route of input.approvedFailover) {
    const decision = decideProvider({
      policy: input.policy,
      provider: route.provider,
      counters,
      buildAdapter: () => {},
    });
    if (!decision.ok) {
      if (decision.reason === "provider_prohibited") sawProhibited = true;
      continue;
    }
    const candidate = input.candidates.find((c) => same(c, route));
    if (!candidate || !candidate.qualifiedForDuty || !candidate.capabilityFloorMet) continue;
    return { ok: true, route, item: `primary fail hua, route ${route.provider} par gaya` };
  }
  return sawProhibited
    ? { ok: false, reason: "prohibited", item: "failover route prohibited - kuch nahi bheja gaya" }
    : { ok: false, reason: "no_approved_failover", item: "no approved failover route - duty blocked" };
}
