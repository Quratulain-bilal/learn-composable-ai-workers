/**
 * Stop records (step 12): a revoked connector, a reached spending cap or a
 * removed approver is a record, not a variable. Every run reads the stops
 * first, and a restart reads the same records - so a restart cannot clear a
 * stop. The store is durable in production (Neon under row-level security);
 * the memory one is for tests and local.
 */
import { z } from "zod";

export const StopKind = z.enum(["connector-revoked", "spending-cap", "approver-removed"]);
export type StopKind = z.infer<typeof StopKind>;

export const StopRecord = z.strictObject({
  orgId: z.string().startsWith("org:"),
  stopId: z.string().min(1),
  kind: StopKind,
  /** What is stopped: a connector id, a limit scope, or a user id. */
  subject: z.string().min(1),
  reason: z.string().min(1),
  at: z.string().min(1),
});
export type StopRecord = z.infer<typeof StopRecord>;

export interface StopStore {
  all(orgId: string): StopRecord[];
  put(record: StopRecord): void;
}

export class MemoryStopStore implements StopStore {
  private readonly rows: StopRecord[] = [];
  all(orgId: string): StopRecord[] {
    return this.rows.filter((r) => r.orgId === orgId).map((r) => structuredClone(r));
  }
  put(record: StopRecord): void {
    const parsed = StopRecord.parse(record);
    const key = `${parsed.orgId}\u0000${parsed.stopId}`;
    if (this.rows.some((r) => `${r.orgId}\u0000${r.stopId}` === key)) return; // once
    this.rows.push(parsed);
  }
}

export function recordStop(
  store: StopStore,
  input: { orgId: string; stopId: string; kind: StopKind; subject: string; reason: string; at: string },
): StopRecord {
  const record = StopRecord.parse(input);
  store.put(record);
  return record;
}

/** Is this thing stopped? A stop has no expiry: only a person clears it. */
export function stoppedFor(
  store: StopStore,
  input: { orgId: string; kind: StopKind; subject?: string },
): StopRecord | null {
  const hit = store
    .all(input.orgId)
    .find((r) => r.kind === input.kind && (input.subject === undefined || r.subject === input.subject));
  return hit ?? null;
}

/**
 * The first thing every run does: read the stops. A restart is a new call of
 * this over the same store, so it sees the same records.
 */
export function runStart(
  store: StopStore,
  orgId: string,
): { proceed: boolean; stops: StopRecord[] } {
  const stops = store.all(orgId);
  return { proceed: stops.length === 0, stops };
}
