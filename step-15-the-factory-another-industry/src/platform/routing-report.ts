/**
 * Weekly routing report: calls per worker, activity and company, plus every
 * fallback taken and why. Cost is added by the caller from the model router.
 */

import type { PlatformUsage } from "./workers";

export interface FallbackTaken {
  activity: string;
  dataClass: string;
  from: string;
  to: string;
}

export interface RoutingReport {
  totalCalls: number;
  byWorker: Record<string, number>;
  byActivity: Record<string, number>;
  byCompany: Record<string, number>;
  fallbacks: FallbackTaken[];
}

const bump = (counts: Record<string, number>, key: string): void => {
  counts[key] = (counts[key] ?? 0) + 1;
};

export function buildRoutingReport(
  rows: PlatformUsage[],
  fallbacks: FallbackTaken[] = [],
): RoutingReport {
  const byWorker: Record<string, number> = {};
  const byActivity: Record<string, number> = {};
  const byCompany: Record<string, number> = {};
  for (const row of rows) {
    bump(byWorker, row.workerId);
    bump(byActivity, row.activity);
    bump(byCompany, row.companyId);
  }
  return {
    totalCalls: rows.length,
    byWorker,
    byActivity,
    byCompany,
    fallbacks: [...fallbacks],
  };
}
