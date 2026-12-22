import type { FlowAction } from "./index.ts";

/**
 * The operating point per flow kind, chosen from `privacy-filter-eval.md`
 * (step 31). Where a miss is the expensive mistake the threshold is lower;
 * where false marks only add noise to logs, higher.
 */

export type FlowKind = "provider" | "logs" | "gateway" | "webhook" | "eval" | "index" | "memory" | "records";

export const FLOW_OPERATING_POINTS: Record<FlowKind, number> = {
  provider: 0.3,
  webhook: 0.3,
  logs: 0.7,
  gateway: 0.7,
  eval: 0.5,
  index: 0.5,
  memory: 0.5,
  records: 0.5,
};

export interface FlowPolicy {
  flow: string;
  kind: FlowKind;
  action: FlowAction;
}

export function operatingPoint(kind: FlowKind): number {
  return FLOW_OPERATING_POINTS[kind];
}
