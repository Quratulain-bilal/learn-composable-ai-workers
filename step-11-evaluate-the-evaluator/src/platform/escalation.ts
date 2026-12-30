/**
 * Step 46: escalation from an internal worker to a person.
 *
 * A worker that reaches its contract's limit opens an escalation: who it is
 * for (by role), why, and a deadline from the contract's SLA. It stays in
 * the queue until that role claims it; past the deadline it is OVERDUE and
 * listed - never silently dropped, never closed by the worker itself.
 */

export type EscalationStatus = "open" | "claimed" | "resolved";

export interface Escalation {
  id: string;
  companyId: string;
  workerId: string;
  reason: string;
  /** The role that must handle it, never a personal name. */
  toRole: "viewer" | "reviewer" | "owner";
  slaHours: number;
  openedAt: string;
  deadlineAt: string;
  status: EscalationStatus;
  claimedBy?: string;
  resolvedAt?: string;
}

export class EscalationQueue {
  readonly #rows = new Map<string, Escalation>();
  #seq = 0;

  open(input: {
    companyId: string;
    workerId: string;
    reason: string;
    toRole: Escalation["toRole"];
    slaHours: number;
    now?: Date;
  }): Escalation {
    const now = input.now ?? new Date();
    this.#seq += 1;
    const row: Escalation = {
      id: `esc-${this.#seq}`,
      companyId: input.companyId,
      workerId: input.workerId,
      reason: input.reason,
      toRole: input.toRole,
      slaHours: input.slaHours,
      openedAt: now.toISOString(),
      deadlineAt: new Date(now.getTime() + input.slaHours * 3_600_000).toISOString(),
      status: "open",
    };
    this.#rows.set(row.id, row);
    return { ...row };
  }

  /** A person of that role claims it: this is the "reached a person" record. */
  claim(id: string, by: { userId: string; role: Escalation["toRole"]; now?: Date }): Escalation {
    const row = this.#rows.get(id);
    if (!row) throw new Error(`unknown escalation: ${id}`);
    if (row.status !== "open") throw new Error(`escalation ${id} is ${row.status}`);
    if (by.role !== row.toRole) {
      throw new Error(`escalation ${id} is for role ${row.toRole}, not ${by.role}`);
    }
    const now = by.now ?? new Date();
    const claimed: Escalation = {
      ...row,
      status: "claimed",
      claimedBy: by.userId,
      resolvedAt: now.toISOString(),
    };
    this.#rows.set(id, claimed);
    return { ...claimed };
  }

  /** Open escalations a role must handle, oldest first. */
  openFor(role: Escalation["toRole"]): Escalation[] {
    return [...this.#rows.values()]
      .filter((r) => r.status === "open" && r.toRole === role)
      .sort((a, b) => a.deadlineAt.localeCompare(b.deadlineAt))
      .map((r) => ({ ...r }));
  }

  /** Open past their deadline: the founder sees these. */
  overdue(now = new Date()): Escalation[] {
    return [...this.#rows.values()]
      .filter((r) => r.status === "open" && r.deadlineAt <= now.toISOString())
      .map((r) => ({ ...r }));
  }
}
