/**
 * The activity record (step 10): one row for every consequential action, and
 * "what did you do today?" answered from the rows - never from a model's
 * account of itself.
 */
import { z } from "zod";

export const ActivityEntry = z.strictObject({
  orgId: z.string().startsWith("org:"),
  at: z.string().min(1),
  principalId: z.string().min(1), // the worker's own principal, never a person
  dutyId: z.string().min(1),
  taskId: z.string().min(1),
  revision: z.int().positive(),
  action: z.string().min(1),
  approvalId: z.string().optional(),
  costUsd: z.number().nonnegative(),
});
export type ActivityEntry = z.infer<typeof ActivityEntry>;

export class ActivityRecord {
  private readonly rows: ActivityEntry[] = [];

  record(entry: ActivityEntry): ActivityEntry {
    const parsed = ActivityEntry.parse(entry);
    this.rows.push(parsed);
    return parsed;
  }

  forDay(orgId: string, day: string): ActivityEntry[] {
    return this.rows.filter((r) => r.orgId === orgId && r.at.slice(0, 10) === day);
  }

  /** The inbox's "what did you do today?" - built from the rows, in order. */
  answerToday(orgId: string, day: string): string {
    const rows = this.forDay(orgId, day);
    if (rows.length === 0) return "Aaj main ne is company ke liye kuch nahi kiya.";
    const lines = rows.map(
      (r) =>
        `${r.at.slice(11, 16)} - ${r.action}: task ${r.taskId} revision ${r.revision}${r.approvalId ? ` (approval ${r.approvalId})` : ""}, $${r.costUsd.toFixed(5)}`,
    );
    const total = rows.reduce((sum, r) => sum + r.costUsd, 0);
    return [`Aaj main ne ${rows.length} kaam kiye:`, ...lines, `Total: $${total.toFixed(5)}`].join("\n");
  }
}
