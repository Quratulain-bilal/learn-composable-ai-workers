/**
 * The company's machine (step 14): one sandbox per company, started by a duty
 * and stopped after it. Every start and stop is a record (for the billing
 * reconciliation), a stop is idempotent, and a machine has a lifetime limit
 * as well as each run - so a background process that resets "idle" still
 * cannot keep the machine alive forever.
 */

export interface MachineLimits {
  readonly idleMinutes: number;
  readonly perRunMaxMinutes: number;
  readonly machineMaxMinutes: number;
}

export interface MachineRecord {
  readonly machineId: string;
  readonly orgId: string;
  readonly startedAt: string;
  stoppedAt?: string;
  stopReason?: string;
  readonly runs: string[];
}

export interface MachineEvent {
  readonly machineId: string;
  readonly orgId: string;
  readonly kind: "start" | "stop" | "already-stopped";
  readonly at: string;
  readonly reason?: string;
}

export type StartResult =
  | { readonly ok: true; readonly machineId: string }
  | { readonly ok: false; readonly reason: "duty_not_active" | "start_failed"; readonly item?: string };

export class MachineRegistry {
  private readonly machines = new Map<string, MachineRecord>();
  private readonly events: MachineEvent[] = [];
  private startAttempts = 0;

  /** The machine id is the company's: one machine, never two. */
  machineIdFor(orgId: string): string {
    return `machine:${orgId}`;
  }

  /**
   * Start, only for an active duty; if the machine is already up it is
   * reused, never started twice. A start failure retries a bounded number of
   * times, checking the status first - the timeout's outcome is unknown, so a
   * blind retry could pay for two machines.
   */
  start(input: {
    orgId: string;
    now: string;
    dutyStatus: string;
    maxAttempts?: number;
    sandboxIsUp?: (attempt: number) => boolean;
  }): StartResult {
    if (input.dutyStatus !== "active") {
      return { ok: false, reason: "duty_not_active" };
    }
    const machineId = this.machineIdFor(input.orgId);
    const existing = this.machines.get(machineId);
    if (existing && existing.stoppedAt === undefined) {
      this.events.push({ machineId, orgId: input.orgId, kind: "start", at: input.now, reason: "already running" });
      return { ok: true, machineId };
    }
    const maxAttempts = input.maxAttempts ?? 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      this.startAttempts += 1;
      const up = input.sandboxIsUp ? input.sandboxIsUp(attempt) : true;
      if (!up) continue;
      this.machines.set(machineId, {
        machineId,
        orgId: input.orgId,
        startedAt: input.now,
        runs: [],
      });
      this.events.push({ machineId, orgId: input.orgId, kind: "start", at: input.now });
      return { ok: true, machineId };
    }
    return {
      ok: false,
      reason: "start_failed",
      item: "workbook nahi bana: computer start nahi hua",
    };
  }

  /** Stop is idempotent: an alarm on a stopped machine is a no-op record. */
  stop(input: { orgId: string; now: string; reason: "duty-end" | "idle-limit" | "hard-max" | "manual" }): {
    stopped: boolean;
    alreadyStopped?: boolean;
  } {
    const machineId = this.machineIdFor(input.orgId);
    const machine = this.machines.get(machineId);
    if (!machine) return { stopped: false, alreadyStopped: true };
    if (machine.stoppedAt !== undefined) {
      this.events.push({ machineId, orgId: input.orgId, kind: "already-stopped", at: input.now });
      return { stopped: false, alreadyStopped: true };
    }
    this.machines.set(machineId, { ...machine, stoppedAt: input.now, stopReason: input.reason });
    this.events.push({ machineId, orgId: input.orgId, kind: "stop", at: input.now, reason: input.reason });
    return { stopped: true };
  }

  /** The absolute lifetime limit, whatever a run or background process does. */
  lifetimeExceeded(input: { orgId: string; now: string; limits: MachineLimits }): boolean {
    const machine = this.machines.get(this.machineIdFor(input.orgId));
    if (!machine || machine.stoppedAt !== undefined) return false;
    const minutes = (Date.parse(input.now) - Date.parse(machine.startedAt)) / 60_000;
    return minutes >= input.limits.machineMaxMinutes;
  }

  runExceeded(input: { startedAt: string; now: string; limits: MachineLimits }): boolean {
    const minutes = (Date.parse(input.now) - Date.parse(input.startedAt)) / 60_000;
    return minutes >= input.limits.perRunMaxMinutes;
  }

  running(orgId: string): boolean {
    const machine = this.machines.get(this.machineIdFor(orgId));
    return machine !== undefined && machine.stoppedAt === undefined;
  }

  /** Minutes from our own start/stop records - the number billing is checked against. */
  billedMinutes(orgId: string): number {
    const machine = this.machines.get(this.machineIdFor(orgId));
    if (!machine) return 0;
    const end = machine.stoppedAt ? Date.parse(machine.stoppedAt) : Date.parse(machine.startedAt);
    return Math.round((end - Date.parse(machine.startedAt)) / 60_000);
  }

  /** "N minutes in our record, N minutes billed" - a difference is an item, never a claim. */
  reconcile(input: {
    orgId: string;
    billedMinutesFromProvider: number;
  }): { ok: boolean; ours: number; theirs: number; item?: string } {
    const ours = this.billedMinutes(input.orgId);
    const theirs = input.billedMinutesFromProvider;
    return ours === theirs
      ? { ok: true, ours, theirs }
      : {
          ok: false,
          ours,
          theirs,
          item: `machine minutes differ: our record ${ours}, billed ${theirs}`,
        };
  }

  eventLog(orgId: string): MachineEvent[] {
    return this.events.filter((e) => e.orgId === orgId);
  }
}
