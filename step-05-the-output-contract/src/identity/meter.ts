/**
 * The spending meter (step 10): every model call checks a limit before it
 * spends, with a worst-case reservation that is settled to the actual cost
 * afterwards. A reservation is a lease: if the process crashes before it is
 * settled, the lease expires and releases it, and the call reconciles from
 * the provider's own record instead. Limits are per task, per duty per day
 * and per company per month; the owner may tighten them inside Ledger Desk's
 * ceiling, never above it.
 *
 * Code-only alerts (no model tokens) have their own cap: deduplicated, one
 * per task revision, a daily ceiling with a single meta-alert, and the
 * payroll-fail alert outside that ceiling because it must never be silenced.
 */

export interface MeterLimits {
  readonly taskUsd: number;
  readonly dutyPerDayUsd: number;
  readonly companyPerMonthUsd: number;
}

export type LimitHit = "task" | "duty-day" | "company-month";

interface Reservation {
  readonly reservationId: string;
  readonly orgId: string;
  readonly dutyId: string;
  readonly taskId: string;
  readonly day: string;
  readonly month: string;
  readonly reservedUsd: number;
  actualUsd?: number;
  settledBy?: "call" | "lease-expiry";
  leaseUntilMs: number;
}

export interface ReserveResult {
  readonly ok: boolean;
  readonly reservationId?: string;
  readonly limit?: LimitHit;
  readonly reason?: string;
}

export class SpendingMeter {
  private readonly reservations = new Map<string, Reservation>();
  private seq = 0;

  constructor(
    private readonly limits: MeterLimits,
    private readonly leaseMs: number,
  ) {}

  private spentFor(predicate: (r: Reservation) => boolean): number {
    let total = 0;
    for (const r of this.reservations.values()) {
      if (!predicate(r)) continue;
      total += r.actualUsd ?? r.reservedUsd; // an unsettled lease counts as reserved
    }
    return total;
  }

  /** Check before the call: task, then duty-day, then company-month. */
  reserve(input: {
    orgId: string;
    dutyId: string;
    taskId: string;
    estimatedUsd: number;
    now: string;
  }): ReserveResult {
    const nowMs = Date.parse(input.now);
    const day = input.now.slice(0, 10);
    const month = input.now.slice(0, 7);
    const task = this.spentFor((r) => r.orgId === input.orgId && r.taskId === input.taskId);
    const checks: Array<[LimitHit, number, number]> = [
      ["task", task + input.estimatedUsd, this.limits.taskUsd],
      [
        "duty-day",
        this.spentFor((r) => r.orgId === input.orgId && r.dutyId === input.dutyId && r.day === day) +
          input.estimatedUsd,
        this.limits.dutyPerDayUsd,
      ],
      [
        "company-month",
        this.spentFor((r) => r.orgId === input.orgId && r.month === month) + input.estimatedUsd,
        this.limits.companyPerMonthUsd,
      ],
    ];
    for (const [limit, wouldBe, cap] of checks) {
      if (wouldBe > cap) {
        const capText = cap < 1 ? `$${cap.toFixed(5)}` : `$${cap.toFixed(2)}`;
        return {
          ok: false,
          limit,
          reason: `${limit} limit: $${wouldBe.toFixed(5)} would pass ${capText}`,
        };
      }
    }
    this.seq += 1;
    const reservationId = `res-${this.seq}`;
    this.reservations.set(reservationId, {
      reservationId,
      orgId: input.orgId,
      dutyId: input.dutyId,
      taskId: input.taskId,
      day,
      month,
      reservedUsd: input.estimatedUsd,
      leaseUntilMs: nowMs + this.leaseMs,
    });
    return { ok: true, reservationId };
  }

  /** The call finished: release the reserve, charge the actual. */
  settle(input: { reservationId: string; actualUsd: number; settledBy?: "call" | "lease-expiry" }): void {
    const row = this.reservations.get(input.reservationId);
    if (!row) throw new Error("no such reservation");
    if (row.actualUsd !== undefined) throw new Error("that reservation is already settled");
    this.reservations.set(input.reservationId, {
      ...row,
      actualUsd: input.actualUsd,
      settledBy: input.settledBy ?? "call",
    });
  }

  /** A crashed call's lease runs out: release it; the provider record reconciles the actual. */
  releaseExpired(now: string): number {
    const nowMs = Date.parse(now);
    let released = 0;
    for (const [id, row] of this.reservations) {
      if (row.actualUsd === undefined && row.leaseUntilMs <= nowMs) {
        this.reservations.set(id, { ...row, actualUsd: 0, settledBy: "lease-expiry" });
        released += 1;
      }
    }
    return released;
  }

  taskCost(taskId: string): { reserved: number; actual: number } {
    let reserved = 0;
    let actual = 0;
    for (const r of this.reservations.values()) {
      if (r.taskId !== taskId) continue;
      if (r.actualUsd === undefined) reserved += r.reservedUsd;
      else actual += r.actualUsd;
    }
    return { reserved, actual };
  }

  /**
   * The one reconciliation question: do the tasks' actuals add up to the
   * meter's total? Unsettled leases are shown as unreconciled, never hidden.
   */
  reconcile(): { ok: boolean; meterTotal: number; taskSum: number; unreconciled: number } {
    const meterTotal = this.spentFor(() => true);
    const taskSum = [...this.reservations.values()]
      .filter((r) => r.actualUsd !== undefined)
      .reduce((sum, r) => sum + (r.actualUsd ?? 0), 0);
    const unreconciled = [...this.reservations.values()].filter((r) => r.actualUsd === undefined).length;
    return { ok: Math.abs(meterTotal - taskSum) < 1e-9 && unreconciled === 0, meterTotal, taskSum, unreconciled };
  }
}

/** The owner may tighten inside the ceiling; going above it is Ledger Desk's. */
export function tightenLimits(input: {
  ceiling: MeterLimits;
  current: MeterLimits;
  proposed: MeterLimits;
  by: { role: "owner" | "accountant" | "viewer"; verified: boolean };
}): { ok: true; limits: MeterLimits } | { ok: false; reason: string } {
  if (input.by.role !== "owner" || !input.by.verified) {
    return { ok: false, reason: "only the owner's verified identity sets limits" };
  }
  for (const key of ["taskUsd", "dutyPerDayUsd", "companyPerMonthUsd"] as const) {
    if (input.proposed[key] > input.ceiling[key]) {
      return {
        ok: false,
        reason: `${key} above the ceiling is loosening: only Ledger Desk can raise the ceiling`,
      };
    }
    if (input.proposed[key] > input.current[key]) {
      return { ok: false, reason: `${key} can only be tightened from the inbox` };
    }
  }
  return { ok: true, limits: input.proposed };
}

// --- Code-only alerts -------------------------------------------------------

export interface CodeAlertInput {
  readonly orgId: string;
  readonly dutyId: string;
  readonly eventId: string;
  readonly taskId: string;
  readonly revision: number;
  /** The payroll-fail alert is outside the ceiling, but still once per event/revision. */
  readonly payrollFail?: boolean;
  readonly text: string;
  readonly at: string;
}

export class CodeAlerts {
  private readonly sentKeys = new Set<string>();
  private readonly perDay = new Map<string, number>();

  constructor(private readonly ceilingPerDay: number) {}

  send(input: CodeAlertInput): { sent: boolean; meta?: string; wentToBrief?: boolean } {
    const day = input.at.slice(0, 10);
    const eventKey = `${input.orgId}\u0000${input.dutyId}\u0000${input.eventId}`;
    // One alert per task revision, whatever event carries it.
    const revisionKey = `${input.orgId}\u0000${input.taskId}\u0000${input.revision}`;
    if (this.sentKeys.has(revisionKey)) return { sent: false }; // already once
    this.sentKeys.add(revisionKey);
    this.sentKeys.add(eventKey);

    if (input.payrollFail) {
      // Safety is never silenced by a spend ceiling - but it sends once.
      return { sent: true };
    }
    const count = this.perDay.get(day) ?? 0;
    if (count >= this.ceilingPerDay) {
      const metaKey = `${day}\u0000meta`;
      if (!this.sentKeys.has(metaKey)) {
        this.sentKeys.add(metaKey);
        return {
          sent: false,
          wentToBrief: true,
          meta: "bahut zyada alerts, kuch ruka hua hai - is din ke baaki alerts brief mein",
        };
      }
      return { sent: false, wentToBrief: true };
    }
    this.perDay.set(day, count + 1);
    return { sent: true };
  }
}
