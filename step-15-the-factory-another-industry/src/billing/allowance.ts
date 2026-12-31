/**
 * The monthly allowance (step 18): a count of accepted ambient tasks per
 * company per calendar month, kept in the record - never in memory. A restart
 * reads the same row, a duplicate task counts once (the task ID is the key),
 * and the month changes only because the key's month changes: there is no
 * reset function for a restart to call.
 */
export interface AllowanceRow {
  readonly orgId: string;
  readonly month: string;
  readonly acceptedTaskIds: readonly string[];
  readonly urgentTaskIds: readonly string[];
}

/** The durable store the count lives in (Neon in production, a map here). */
export interface AllowanceStore {
  get(orgId: string, month: string): AllowanceRow | null;
  put(row: AllowanceRow): void;
}

export class MemoryAllowanceStore implements AllowanceStore {
  private readonly rows = new Map<string, AllowanceRow>();
  get(orgId: string, month: string): AllowanceRow | null {
    const row = this.rows.get(`${orgId}\u0000${month}`);
    return row ? structuredClone(row) : null;
  }
  put(row: AllowanceRow): void {
    this.rows.set(`${row.orgId}\u0000${row.month}`, structuredClone(row));
  }
  /** A test-only peek, to tamper with the count on purpose. */
  tamper(orgId: string, month: string, accepted: number): void {
    const row = this.get(orgId, month) ?? { orgId, month, acceptedTaskIds: [], urgentTaskIds: [] };
    this.put({
      ...row,
      acceptedTaskIds: Array.from({ length: accepted }, (_, i) => `tampered-${i}`),
    });
  }
}

const monthOf = (at: string): string => at.slice(0, 7);

export interface CountResult {
  readonly counted: boolean;
  readonly used: number;
  readonly deferred: boolean;
  readonly warning?: string;
  readonly item?: string;
}

export class AllowanceMeter {
  constructor(
    private readonly store: AllowanceStore,
    private readonly allowance: number,
    private readonly urgentOverageCap: number,
  ) {}

  /**
   * Count one accepted task. Idempotent by task ID, in the row's month: a
   * retry or a duplicate delivery never double counts, and a restart reads
   * the same row.
   */
  countAccepted(input: {
    orgId: string;
    taskId: string;
    at: string;
    /** Due within L: never deferred - it is urgent from the start. */
    dueWithinLead?: boolean;
  }): CountResult {
    const month = monthOf(input.at);
    const row = this.store.get(input.orgId, month) ?? {
      orgId: input.orgId,
      month,
      acceptedTaskIds: [],
      urgentTaskIds: [],
    };
    if (row.acceptedTaskIds.includes(input.taskId)) {
      return { counted: false, used: row.acceptedTaskIds.length, deferred: false };
    }
    if (!input.dueWithinLead && row.acceptedTaskIds.length >= this.allowance) {
      return {
        counted: false,
        used: row.acceptedTaskIds.length,
        deferred: true,
        item: `allowance khatam, non-urgent ambient kaam ruka hua hai: ${this.allowance} accepted tasks is mahine`,
      };
    }
    const next: AllowanceRow = {
      ...row,
      acceptedTaskIds: [...row.acceptedTaskIds, input.taskId],
    };
    this.store.put(next);
    const used = next.acceptedTaskIds.length;
    const ratio = used / this.allowance;
    return {
      counted: true,
      used,
      deferred: false,
      ...(ratio >= 0.8 && ratio < 1
        ? { warning: `allowance ${Math.round(ratio * 100)}% par: ${this.allowance - used} tasks baaqi` }
        : {}),
      ...(input.dueWithinLead ? { item: "due within L: promoted to urgent, not deferred" } : {}),
    };
  }

  /**
   * An urgent task runs even at 100%, flagged; the overage has its own cap and
   * going past it raises an item for both the owner and us - urgent stays
   * running, because stopping it would be against safety.
   */
  urgent(input: { orgId: string; taskId: string; at: string }): {
    allowed: true;
    flagged: boolean;
    overage: number;
    item?: string;
  } {
    const month = monthOf(input.at);
    const row = this.store.get(input.orgId, month) ?? {
      orgId: input.orgId,
      month,
      acceptedTaskIds: [],
      urgentTaskIds: [],
    };
    if (row.urgentTaskIds.includes(input.taskId)) {
      return { allowed: true, flagged: false, overage: row.urgentTaskIds.length };
    }
    const next = { ...row, urgentTaskIds: [...row.urgentTaskIds, input.taskId] };
    this.store.put(next);
    const overage = next.urgentTaskIds.length;
    return {
      allowed: true,
      flagged: true,
      overage,
      ...(overage > this.urgentOverageCap
        ? { item: "urgent bhi bohat hain, kuch masla hai - owner aur operator ko dikhaya gaya" }
        : {}),
    };
  }

  status(orgId: string, at: string): { used: number; remaining: number; pct: number } {
    const row = this.store.get(orgId, monthOf(at));
    const used = row?.acceptedTaskIds.length ?? 0;
    return {
      used,
      remaining: Math.max(0, this.allowance - used),
      pct: Math.round((used / this.allowance) * 100),
    };
  }
}
