import { z } from "zod";
export const RosterPerson = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.enum(["owner","approver","reviewer","accountant"]),
  canGrant: z.array(z.string().min(1)).default([]), // action types
  dailyQuestionCap: z.number().int().nonnegative().default(25),
});
export const RosterWorker = z.object({ id: z.string().min(1), kind: z.enum(["worker","verifier"]), owns: z.array(z.string().min(1)).default([]) });
export const Roster = z.object({
  version: z.literal("roster.v1"),
  companyId: z.string().regex(/^org:/),
  people: z.array(RosterPerson).min(1),
  workers: z.array(RosterWorker).min(1),
});
export type Roster = z.infer<typeof Roster>;
