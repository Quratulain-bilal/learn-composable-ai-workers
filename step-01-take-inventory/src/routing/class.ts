/**
 * The task's class (step 16): code reads it from the record - the duty, the
 * task type, the structured fields - and the classifier may only make it
 * *stricter*. A classifier that says "routine" about a payment changes
 * nothing; one that says "payment" about a routine task escalates. An
 * unreadable task is the strict class, never routine. When the classifier
 * escalates too often, a window says so and routing falls back to code only.
 */
import { z } from "zod";

export const TaskClass = z.enum(["payment", "payroll", "routine", "unknown"]);
export type TaskClass = z.infer<typeof TaskClass>;

/** Higher is stricter. unknown sits with the strict ones on purpose. */
const STRICTNESS: Record<TaskClass, number> = {
  routine: 0,
  unknown: 2,
  payroll: 2,
  payment: 2,
};

/** Code's class, from the record only - never from a model's words. */
export function classFromRecord(input: {
  dutyId: string;
  action?: string;
  taskType?: string;
}): TaskClass {
  if (input.action === "payment.run" || input.taskType === "payment") return "payment";
  if (input.dutyId.includes("payroll") || input.taskType === "payroll") return "payroll";
  if (input.dutyId === "watch-bills" || input.dutyId === "chase-missing") return "routine";
  return "unknown";
}

/**
 * The final class: the stricter of code's and the classifier's. The
 * classifier never lowers it.
 */
export function routeClass(
  codeClass: TaskClass,
  classifierClass: TaskClass | null,
): { final: TaskClass; escalated: boolean } {
  if (classifierClass === null) return { final: codeClass, escalated: false };
  const stricter =
    STRICTNESS[classifierClass] > STRICTNESS[codeClass] ? classifierClass : codeClass;
  return { final: stricter, escalated: stricter !== codeClass };
}

/** A window of classifier decisions: its escalation rate, and the cap. */
export class EscalationWindow {
  private total = 0;
  private escalated = 0;

  constructor(private readonly capRate: number) {}

  record(input: { codeClass: TaskClass; classifierClass: TaskClass }): {
    escalated: boolean;
    suspect: boolean;
    item?: string;
  } {
    this.total += 1;
    const { escalated } = routeClass(input.codeClass, input.classifierClass);
    if (escalated) this.escalated += 1;
    const rate = this.total > 0 ? this.escalated / this.total : 0;
    if (this.total >= 10 && rate > this.capRate) {
      return {
        escalated,
        suspect: true,
        item: `classifier shak mein hai: ${this.escalated} of ${this.total} escalations - routing code-only`,
      };
    }
    return { escalated, suspect: false };
  }

  counts(): { escalated: number; total: number } {
    return { escalated: this.escalated, total: this.total };
  }
}
