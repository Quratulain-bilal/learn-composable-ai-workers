/**
 * The router (step 16, behind model port step 12): per call it checks, in this
 * order, the tenant, the allowed list (step 15), qualification, the budget -
 * and only then picks by capability and cost. The actual decision is made by the
 * model port (policy first, then capability, then cost). A prohibited provider
 * gets zero bytes even on failover.
 */
import { decideProvider, newCounters, type PortCounters, type ProviderPolicy } from "../models/provider-policy.ts";
import { resolveModel, sameRoute, type ModelRoute } from "../contracts/model-port.ts";
import type { TaskClass } from "./class.ts";

export interface RouteRef {
  readonly provider: string;
  readonly modelId: string;
}

export interface RouteCandidate extends RouteRef {
  readonly qualifiedForDuty: boolean;
  readonly capabilityFloorMet: boolean;
  readonly costPer1kUsd: number;
  readonly available?: boolean;
}

export type RouteDecision =
  | { readonly ok: true; readonly route: RouteRef; readonly reason: string }
  | {
      readonly ok: false;
      readonly reason: "no_qualified_provider" | "prohibited";
      readonly item: string;
    };

const same = (a: RouteRef, b: RouteRef): boolean => sameRoute(a, b);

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
  // Count policy decision (keeps counters meaningful) without building adapter.
  for (const c of input.candidates) {
    decideProvider({ policy: input.policy, provider: c.provider, counters: input.counters ?? newCounters(), buildAdapter: () => {} });
  }

  const decision = resolveModel({
    tenant: input.orgId,
    taskClass: input.finalClass,
    candidates: input.candidates,
    allowedProviders: input.policy.allowed,
    prohibitedProviders: input.policy.prohibited,
    incumbent: input.incumbent,
    challengerPromoted: input.challengerPromoted,
    budgetTight: !input.budgetOk,
  });

  if (decision.ok) return { ok: true, route: decision.route, reason: decision.reason };
  if (decision.reason === "policy_denied") {
    return { ok: false, reason: "prohibited", item: `no_qualified_provider: ${decision.detail}` };
  }
  return { ok: false, reason: "no_qualified_provider", item: `no_qualified_provider: ${decision.detail}` };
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
    if (candidate.available === false) continue; // unavailable; try next allowed
    return { ok: true, route, item: `primary fail hua, route ${route.provider} par gaya` };
  }
  return sawProhibited
    ? { ok: false, reason: "prohibited", item: "failover route prohibited - kuch nahi bheja gaya" }
    : { ok: false, reason: "no_approved_failover", item: "no approved failover route - duty blocked" };
}

