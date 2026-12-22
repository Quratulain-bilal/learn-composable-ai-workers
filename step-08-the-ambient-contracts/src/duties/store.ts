import { assertTenant, type TenantQuery, type TenantSql } from "../records/tenant-sql.ts";
import { DutyRecord, type DutyRecord as Duty } from "./types.ts";

/** Only src/duties/ writes duties (ARCHITECTURE.md, step 5). */
export interface DutyStore {
  put(duty: Duty): Promise<Duty>;
  get(orgId: string, dutyId: string): Promise<Duty | null>;
  list(orgId: string): Promise<Duty[]>;
  history(orgId: string, dutyId: string): Promise<Duty[]>;
}

function latest(versions: readonly Duty[]): Duty | null {
  if (versions.length === 0) return null;
  return [...versions].sort((a, b) => b.version - a.version)[0] ?? null;
}

/** In-memory versions for tests and local; every key starts with the tenant. */
export class MemoryDutyStore implements DutyStore {
  private readonly rows = new Map<string, Duty>();

  private key(orgId: string, dutyId: string, version: number): string {
    return `${orgId}\u0000${dutyId}\u0000${version}`;
  }

  async put(duty: Duty): Promise<Duty> {
    const valid = DutyRecord.parse(duty);
    assertTenant(valid.orgId);
    this.rows.set(this.key(valid.orgId, valid.dutyId, valid.version), structuredClone(valid));
    return structuredClone(valid);
  }

  async get(orgId: string, dutyId: string): Promise<Duty | null> {
    assertTenant(orgId);
    const versions = await this.history(orgId, dutyId);
    return latest(versions);
  }

  async list(orgId: string): Promise<Duty[]> {
    assertTenant(orgId);
    const byDuty = new Map<string, Duty[]>();
    for (const duty of this.rows.values()) {
      if (duty.orgId !== orgId) continue;
      byDuty.set(duty.dutyId, [...(byDuty.get(duty.dutyId) ?? []), duty]);
    }
    return [...byDuty.values()]
      .map((versions) => latest(versions))
      .filter((duty): duty is Duty => duty !== null);
  }

  async history(orgId: string, dutyId: string): Promise<Duty[]> {
    assertTenant(orgId);
    return [...this.rows.values()]
      .filter((duty) => duty.orgId === orgId && duty.dutyId === dutyId)
      .sort((a, b) => a.version - b.version)
      .map((duty) => structuredClone(duty));
  }
}

type Row = Record<string, unknown>;

function parseRecord(value: unknown): Duty {
  if (typeof value === "string") return DutyRecord.parse(JSON.parse(value));
  return DutyRecord.parse(value);
}

/**
 * Duty versions in Neon: the `duties` head row (per version) and the
 * immutable `duty_versions.record` snapshot, written in one tenant
 * transaction. Every statement carries org_id first; RLS is the wall.
 */
export class NeonDutyStore implements DutyStore {
  constructor(private readonly tenant: TenantSql) {}

  private async run<T>(orgId: string, work: (query: TenantQuery) => Promise<T>): Promise<T> {
    assertTenant(orgId);
    return this.tenant(orgId, work);
  }

  async put(duty: Duty): Promise<Duty> {
    const valid = DutyRecord.parse(duty);
    return this.run(valid.orgId, async (query) => {
      await query(
        `insert into duties
           (org_id, duty_id, name, version, status, owner_id, target_level,
            proposed_by, evidence, declined_until, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::timestamptz, $11::timestamptz, $12::timestamptz)
         on conflict (org_id, duty_id, version) do update
           set name = excluded.name,
               status = excluded.status,
               owner_id = excluded.owner_id,
               target_level = excluded.target_level,
               proposed_by = excluded.proposed_by,
               evidence = excluded.evidence,
               declined_until = excluded.declined_until,
               updated_at = excluded.updated_at`,
        [
          valid.orgId,
          valid.dutyId,
          valid.name,
          valid.version,
          valid.status,
          valid.ownerId,
          valid.envelope.targetLevel,
          valid.proposedBy ?? null,
          JSON.stringify(valid.evidence),
          valid.declinedUntil ?? null,
          valid.createdAt,
          valid.updatedAt,
        ],
      );
      await query(
        `insert into duty_versions (org_id, duty_id, version, record, created_at)
         values ($1, $2, $3, $4::jsonb, $5::timestamptz)
         on conflict (org_id, duty_id, version) do nothing`,
        [valid.orgId, valid.dutyId, valid.version, JSON.stringify(valid), valid.updatedAt],
      );
      return valid;
    });
  }

  async get(orgId: string, dutyId: string): Promise<Duty | null> {
    return this.run(orgId, async (query) => {
      const rows = await query<Row>(
        `select record from duty_versions
          where org_id = $1 and duty_id = $2
          order by version desc limit 1`,
        [orgId, dutyId],
      );
      return rows[0] ? parseRecord(rows[0].record) : null;
    });
  }

  async list(orgId: string): Promise<Duty[]> {
    return this.run(orgId, async (query) => {
      const rows = await query<Row>(
        `select distinct on (duty_id) record from duty_versions
          where org_id = $1
          order by duty_id, version desc`,
        [orgId],
      );
      return rows.map((row) => parseRecord(row.record));
    });
  }

  async history(orgId: string, dutyId: string): Promise<Duty[]> {
    return this.run(orgId, async (query) => {
      const rows = await query<Row>(
        `select record from duty_versions
          where org_id = $1 and duty_id = $2
          order by version asc`,
        [orgId, dutyId],
      );
      return rows.map((row) => parseRecord(row.record));
    });
  }
}
