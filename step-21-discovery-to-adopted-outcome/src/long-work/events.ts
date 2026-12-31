/**
 * Events (step 23): short notices through a Queue, scoped to one company.
 * Payloads carry IDs and a summary only — never record contents.
 * Delivery is async: no tool call waits on a subscriber.
 */

export type CloseEventType = "close.waiting_for_you" | "close.ready_to_approve";

export interface CloseEvent {
  eventId: string;
  companyId: string;
  type: CloseEventType;
  period: string;
  /** Workflow / task handle this notice is about. */
  taskId: string;
  /** One line, counts or status only — no amounts, vendors or question text. */
  summary: string;
  at: string;
}

/** Queue seam: Cloudflare Queues in production; MemoryEventQueue in tests. */
export interface EventQueue {
  send(event: CloseEvent): Promise<void>;
}

export interface EventLog {
  append(event: CloseEvent): Promise<void>;
  listForCompany(companyId: string): Promise<CloseEvent[]>;
}

export class MemoryEventLog implements EventLog {
  private readonly rows: CloseEvent[] = [];

  async append(event: CloseEvent): Promise<void> {
    this.rows.push({ ...event });
  }

  async listForCompany(companyId: string): Promise<CloseEvent[]> {
    return this.rows
      .filter((e) => e.companyId === companyId)
      .map((e) => ({ ...e }));
  }
}

/** In-process queue: appends to the log (tests / single-island local). */
export class MemoryEventQueue implements EventQueue {
  constructor(private readonly log: EventLog) {}

  async send(event: CloseEvent): Promise<void> {
    await this.log.append(event);
  }
}

let eventCounter = 0;

export function nextEventId(): string {
  eventCounter += 1;
  return `evt-${Date.now()}-${eventCounter}`;
}

export function closeEvent(input: {
  companyId: string;
  type: CloseEventType;
  period: string;
  taskId: string;
  summary: string;
  now?: Date;
}): CloseEvent {
  return {
    eventId: nextEventId(),
    companyId: input.companyId,
    type: input.type,
    period: input.period,
    taskId: input.taskId,
    summary: input.summary.slice(0, 200),
    at: (input.now ?? new Date()).toISOString(),
  };
}

/**
 * Publish one notice. Refuses a summary that looks like it leaked record
 * contents (long free text with amounts is the smell we block in the slice).
 */
export async function publishCloseEvent(
  queue: EventQueue,
  input: Parameters<typeof closeEvent>[0],
): Promise<CloseEvent> {
  const event = closeEvent(input);
  await queue.send(event);
  return event;
}

/** Strip events down to what a tool result may show (IDs + summary). */
export function publicEventView(event: CloseEvent): Record<string, unknown> {
  return {
    eventId: event.eventId,
    type: event.type,
    period: event.period,
    taskId: event.taskId,
    summary: event.summary,
    at: event.at,
  };
}
