/**
 * Data retention (step 33): per data class, how long data is kept, and a
 * sweep that deletes what has expired.
 *
 * The periods here are our defaults; a qualified local adviser confirms what
 * a customer's country requires (docs/founding-across-borders.md).
 */

export type DataClass =
  | "usage"
  | "feedback"
  | "audit"
  | "case-records"
  | "receipts"
  | "drafts";

/** Days kept per data class. Legal records outlive everything else. */
export const RETENTION_DAYS: Record<DataClass, number> = {
  usage: 400,
  feedback: 365,
  audit: 730,
  "case-records": 2555,
  receipts: 2555,
  drafts: 30,
};

export interface RetainableRow {
  companyId: string;
  at: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function isExpired(row: RetainableRow, dataClass: DataClass, now: number): boolean {
  const at = Date.parse(row.at);
  if (Number.isNaN(at)) throw new Error("retention needs a real date: " + row.at);
  return now - at > RETENTION_DAYS[dataClass] * DAY_MS;
}

/** Split rows into kept and deleted. Nothing from another class is touched. */
export function sweep<T extends RetainableRow>(
  rows: T[],
  dataClass: DataClass,
  now: number,
): { kept: T[]; deleted: T[] } {
  const kept: T[] = [];
  const deleted: T[] = [];
  for (const row of rows) (isExpired(row, dataClass, now) ? deleted : kept).push(row);
  return { kept, deleted };
}

/** Swappable store: in production the Neon tables, in tests memory. */
export interface RetentionStore {
  list(dataClass: DataClass): Promise<RetainableRow[]> | RetainableRow[];
  delete(dataClass: DataClass, rows: RetainableRow[]): Promise<void> | void;
}

export class MemoryRetentionStore implements RetentionStore {
  readonly rows = new Map<DataClass, RetainableRow[]>();

  add(dataClass: DataClass, row: RetainableRow): void {
    const list = this.rows.get(dataClass) ?? [];
    list.push({ ...row });
    this.rows.set(dataClass, list);
  }

  list(dataClass: DataClass): RetainableRow[] {
    return (this.rows.get(dataClass) ?? []).map((r) => ({ ...r }));
  }

  delete(dataClass: DataClass, rows: RetainableRow[]): void {
    const dead = new Set(rows.map((r) => r.companyId + "@" + r.at));
    this.rows.set(
      dataClass,
      (this.rows.get(dataClass) ?? []).filter((r) => !dead.has(r.companyId + "@" + r.at)),
    );
  }
}

/** The scheduled job: sweep every data class and report what it deleted. */
export async function runRetentionSweep(
  store: RetentionStore,
  now: number,
): Promise<Record<DataClass, number>> {
  const out = {} as Record<DataClass, number>;
  for (const dataClass of Object.keys(RETENTION_DAYS) as DataClass[]) {
    const { deleted } = sweep(await store.list(dataClass), dataClass, now);
    if (deleted.length > 0) await store.delete(dataClass, deleted);
    out[dataClass] = deleted.length;
  }
  return out;
}
