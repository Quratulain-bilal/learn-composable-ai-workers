import { z } from "zod";

export const OutcomeContract = z.object({
  version: z.literal("outcome-contract.v1"),
  companyId: z.string().min(1),
  pilotName: z.string().min(1),
  baseline: z.object({
    measuredAt: z.string().min(1),
    method: z.string().min(1),
    metrics: z.record(z.string(), z.union([z.number(), z.string()])),
  }),
  target: z.object({
    primaryMeasure: z.string().min(1),
    targetValue: z.union([z.number(), z.string()]),
    decisionWindowDays: z.number().int().positive(),
  }),
  guardrails: z.array(z.object({
    id: z.string().min(1),
    description: z.string().min(1),
    metric: z.string().min(1),
    limit: z.union([z.number(), z.string()]),
  })).min(1),
  shadowBar: z.object({
    description: z.string().min(1),
    minShadowCases: z.number().int().positive(),
    maxCriticalErrors: z.number().int().nonnegative(),
  }),
  goNoGoOwner: z.object({ name: z.string().min(1), role: z.string().min(1) }),
  rollbackTrigger: z.object({ description: z.string().min(1) }),
  stopRules: z.array(z.string().min(1)).min(1),
  expandRules: z.array(z.string().min(1)).min(1),
  reviseRules: z.array(z.string().min(1)).min(1),
  contractCommittedAt: z.string().min(1),
  pilotStartedAt: z.string().min(1),
});
export type OutcomeContract = z.infer<typeof OutcomeContract>;
