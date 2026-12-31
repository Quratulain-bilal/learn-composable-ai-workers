import { z } from "zod";
export const StopState = z.enum(["running","stopped"]);
export const StopSwitch = z.object({
  version: z.literal("stop.v1"),
  companyId: z.string().regex(/^org:/),
  workerId: z.string().min(1).optional(), // omitted = company-wide
  state: StopState,
  updatedBy: z.string().min(1),
  updatedAt: z.string().min(1),
  reason: z.string().min(1).optional(),
});
export type StopSwitch = z.infer<typeof StopSwitch>;
export const StopRegistry = z.object({ version: z.literal("stop-registry.v1"), switches: z.array(StopSwitch) });
export type StopRegistry = z.infer<typeof StopRegistry>;
