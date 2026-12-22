/**
 * Once per event (step 6): per-source identity, dedupe before any model
 * call, and the task-attachment rules from the design call (2026-12-17).
 *
 * Identity is never guessed from content. A missing identity fails closed:
 * no task, no notification, a same-day report instead of silence.
 */
import { z } from "zod";

export const InvoiceClaim = z.object({
  supplier: z.string().min(1),
  invoiceNumber: z.string().nullish(),
});
export type InvoiceClaim = z.infer<typeof InvoiceClaim>;

/** One event arriving from a source (or a schedule run). */
export const SourceEvent = z.object({
  orgId: z.string().min(1),
  dutyId: z.string().min(1),
  source: z.enum(["mail", "bank", "calendar", "document", "schedule"]),
  deliveredAt: z.string().min(1),
  mail: z
    .object({
      messageId: z.string().nullish(),
      subject: z.string().optional(),
      invoices: z.array(InvoiceClaim).default([]),
    })
    .optional(),
  bank: z
    .object({
      /** The bank's own transaction reference - the identity when present. */
      reference: z.string().nullish(),
      /** The feed's row ID - only a fallback; a re-sync changes it. */
      rowId: z.string().nullish(),
      amountMinor: z.number().int(),
      payee: z.string(),
      date: z.string(),
    })
    .optional(),
  calendar: z
    .object({
      seriesId: z.string().nullish(),
      /** The provider's recurrence/instance id - the original start when given. */
      recurrenceId: z.string().nullish(),
      /** The series definition's original starts, used when no recurrence id arrives. */
      seriesStarts: z.array(z.string()).default([]),
      currentStart: z.string(),
      summary: z.string().optional(),
      amountMinor: z.number().int().optional(),
    })
    .optional(),
  document: z.object({ documentId: z.string().nullish() }).optional(),
  schedule: z.object({ localDate: z.string() }).optional(),
});
export type SourceEvent = z.infer<typeof SourceEvent>;

export type IntakeOutcome = "new" | "duplicate" | "revision" | "conflict" | "unverifiable";

export interface IntakeResult {
  outcome: IntakeOutcome;
  sourceEventId: string | null;
  key: string | null;
  reason?: string;
  tasksCreated: number;
  tasksRevised: number;
  notified: boolean;
  notificationLines: string[];
  possibleDuplicate: boolean;
  report: { kind: "unverifiable" | "conflict"; message: string; day: string } | null;
  /** True only when the event passes dedupe and may reach inference. */
  proceeded: boolean;
}

/** The occurrence's original start: recurrence id, else the series slot. */
function calendarOriginalStart(cal: NonNullable<SourceEvent["calendar"]>): string | null {
  if (cal.recurrenceId?.trim()) return cal.recurrenceId.trim();
  if (cal.seriesStarts.includes(cal.currentStart)) return cal.currentStart;
  return null;
}

/** Per-source event identity. Missing identity is an unverifiable row. */
export function sourceEventIdOf(
  event: SourceEvent,
): { id: string } | { unverifiable: string } {
  switch (event.source) {
    case "mail": {
      const id = event.mail?.messageId?.trim();
      return id ? { id: `msg:${id}` } : { unverifiable: "mail has no Message-ID" };
    }
    case "bank": {
      const ref = event.bank?.reference?.trim();
      if (ref) return { id: `ref:${ref}` };
      const row = event.bank?.rowId?.trim();
      return row
        ? { id: `row:${row}` }
        : { unverifiable: "bank row has no transaction reference and no row ID" };
    }
    case "calendar": {
      const cal = event.calendar;
      if (!cal) return { unverifiable: "calendar payload missing" };
      if (!cal.seriesId?.trim()) return { unverifiable: "calendar event has no series ID" };
      const original = calendarOriginalStart(cal);
      return original
        ? { id: `cal:${cal.seriesId.trim()}:${original}` }
        : {
            unverifiable:
              "calendar event has neither a recurrence ID nor a slot in its series",
          };
    }
    case "document": {
      const id = event.document?.documentId?.trim();
      return id ? { id: `doc:${id}` } : { unverifiable: "document has no ID" };
    }
    case "schedule": {
      const date = event.schedule?.localDate;
      return date ? { id: `sched:${date}` } : { unverifiable: "schedule run has no local date" };
    }
  }
}

/**
 * What "the same event" means on a key match. Bank compares amount and payee
 * only: a difference is a conflict, never a merge and never a silent revision.
 */
function fingerprintOf(event: SourceEvent): string {
  switch (event.source) {
    case "mail":
      return JSON.stringify({
        subject: event.mail?.subject ?? null,
        invoices: event.mail?.invoices ?? [],
      });
    case "bank":
      return JSON.stringify([event.bank?.amountMinor, event.bank?.payee]);
    case "calendar":
      return JSON.stringify({
        currentStart: event.calendar?.currentStart ?? null,
        summary: event.calendar?.summary ?? null,
        amountMinor: event.calendar?.amountMinor ?? null,
      });
    default:
      return "{}";
  }
}

/** Bank content (amount, payee, day) - only for the possible-duplicate question. */
function bankContentOf(event: SourceEvent): string | null {
  if (event.source !== "bank") return null;
  return JSON.stringify([event.bank?.amountMinor, event.bank?.payee, event.bank?.date]);
}

/**
 * The intake: identity, dedupe, task attachment and notifications.
 * A duplicate costs a key read - it never reaches inference.
 */
export class DedupeIntake {
  private readonly keys = new Map<string, { taskId: string; fingerprint: string }>();
  private readonly taskByKey = new Map<string, string>();
  private readonly taskById = new Map<string, { orgId: string; revisions: number }>();
  private readonly bankContents: Array<{ orgId: string; dutyId: string; content: string }> =
    [];
  private seq = 0;

  readonly notifications: Array<{ orgId: string; lines: string[] }> = [];
  readonly reports: Array<{
    orgId: string;
    kind: "unverifiable" | "conflict";
    message: string;
    day: string;
  }> = [];
  /** Events that passed dedupe - the only ones that may reach a model. */
  modelCalls = 0;

  get taskTotal(): number {
    return this.taskById.size;
  }

  get revisionTotal(): number {
    let total = 0;
    for (const task of this.taskById.values()) total += task.revisions;
    return total;
  }

  tasksByTenant(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const task of this.taskById.values()) {
      counts[task.orgId] = (counts[task.orgId] ?? 0) + 1;
    }
    return counts;
  }

  async deliver(input: SourceEvent): Promise<IntakeResult> {
    const event = SourceEvent.parse(input);
    const day = event.deliveredAt.slice(0, 10);
    const identity = sourceEventIdOf(event);

    if ("unverifiable" in identity) {
      const message = `Unverifiable ${event.source} event for ${event.dutyId}: ${identity.unverifiable}. No task and no notification; reported the same day.`;
      const report = { kind: "unverifiable" as const, message, day };
      this.reports.push({ orgId: event.orgId, ...report });
      return {
        outcome: "unverifiable",
        sourceEventId: null,
        key: null,
        reason: identity.unverifiable,
        tasksCreated: 0,
        tasksRevised: 0,
        notified: false,
        notificationLines: [],
        possibleDuplicate: false,
        report,
        proceeded: false,
      };
    }

    const sourceEventId = identity.id;
    const key = `${event.orgId}|${event.dutyId}|${sourceEventId}`;
    const fingerprint = fingerprintOf(event);
    const held = this.keys.get(key);

    if (held) {
      if (event.source === "bank" && held.fingerprint !== fingerprint) {
        const message = `Conflict: bank reference ${event.bank?.reference ?? sourceEventId} arrived with a different amount or payee. Not merged; reported the same day.`;
        const report = { kind: "conflict" as const, message, day };
        this.reports.push({ orgId: event.orgId, ...report });
        return {
          outcome: "conflict",
          sourceEventId,
          key,
          tasksCreated: 0,
          tasksRevised: 0,
          notified: false,
          notificationLines: [],
          possibleDuplicate: false,
          report,
          proceeded: false,
        };
      }
      if (held.fingerprint === fingerprint) {
        return {
          outcome: "duplicate",
          sourceEventId,
          key,
          tasksCreated: 0,
          tasksRevised: 0,
          notified: false,
          notificationLines: [],
          possibleDuplicate: false,
          report: null,
          proceeded: false,
        };
      }
      // Same event, changed payload: a revision of its task, not a new event.
      const task = this.taskById.get(held.taskId);
      if (task) task.revisions += 1;
      held.fingerprint = fingerprint;
      const line = `Revised task: ${sourceEventId}`;
      this.notifications.push({ orgId: event.orgId, lines: [line] });
      this.modelCalls += 1;
      return {
        outcome: "revision",
        sourceEventId,
        key,
        tasksCreated: 0,
        tasksRevised: 1,
        notified: true,
        notificationLines: [line],
        possibleDuplicate: false,
        report: null,
        proceeded: true,
      };
    }

    // New event.
    let possibleDuplicate = false;
    const content = bankContentOf(event);
    if (content && !event.bank?.reference?.trim()) {
      possibleDuplicate = this.bankContents.some(
        (row) =>
          row.orgId === event.orgId && row.dutyId === event.dutyId && row.content === content,
      );
    }

    const lines: string[] = [];
    let created = 0;
    let revised = 0;
    let primaryTaskId = "";

    if (event.source === "mail") {
      const claims = event.mail?.invoices ?? [];
      const withNumber = claims.filter((claim) => claim.invoiceNumber?.trim());
      const withoutNumber = claims.length - withNumber.length;
      for (const claim of withNumber) {
        const invoiceNumber = claim.invoiceNumber?.trim() ?? "";
        const taskKey = `inv|${event.orgId}|${event.dutyId}|${claim.supplier}|${invoiceNumber}`;
        const existingId = this.taskByKey.get(taskKey);
        if (existingId) {
          const task = this.taskById.get(existingId);
          if (task) task.revisions += 1;
          revised += 1;
          lines.push(`Revised task: ${claim.supplier} invoice ${invoiceNumber}`);
          if (!primaryTaskId) primaryTaskId = existingId;
        } else {
          const taskId = this.newTaskId(event.orgId);
          this.taskByKey.set(taskKey, taskId);
          created += 1;
          lines.push(`New task: ${claim.supplier} invoice ${invoiceNumber}`);
          if (!primaryTaskId) primaryTaskId = taskId;
        }
      }
      if (withoutNumber > 0) {
        lines.push("Invoice number not found - not merged (possible duplicate).");
      }
      if (claims.length === 0) {
        // No invoice to chase (a receipt): the event is keyed above, but it
        // opens no task - nothing needs doing, so nothing is asked of a model.
      }
    } else {
      primaryTaskId = this.createEventTask(event, lines);
      created += 1;
    }

    if (possibleDuplicate) {
      lines.push("This looks like the payment that came earlier - is it the same one?");
    }

    this.keys.set(key, { taskId: primaryTaskId, fingerprint });
    if (content) {
      this.bankContents.push({ orgId: event.orgId, dutyId: event.dutyId, content });
    }

    // A recorded event with no task and no line (a receipt): no ping, no
    // model - the key above still stops its redelivery.
    if (created === 0 && revised === 0 && lines.length === 0) {
      return {
        outcome: "new",
        sourceEventId,
        key,
        tasksCreated: 0,
        tasksRevised: 0,
        notified: false,
        notificationLines: [],
        possibleDuplicate,
        report: null,
        proceeded: true,
      };
    }

    this.notifications.push({ orgId: event.orgId, lines });
    this.modelCalls += 1;
    return {
      outcome: "new",
      sourceEventId,
      key,
      tasksCreated: created,
      tasksRevised: revised,
      notified: true,
      notificationLines: lines,
      possibleDuplicate,
      report: null,
      proceeded: true,
    };
  }

  private newTaskId(orgId: string): string {
    this.seq += 1;
    const taskId = `task-${this.seq}`;
    this.taskById.set(taskId, { orgId, revisions: 0 });
    return taskId;
  }

  private createEventTask(event: SourceEvent, lines: string[]): string {
    const taskId = this.newTaskId(event.orgId);
    this.taskByKey.set(`evt|${event.orgId}|${event.dutyId}|${taskId}`, taskId);
    lines.push(`New task: ${event.source} event`);
    return taskId;
  }
}
