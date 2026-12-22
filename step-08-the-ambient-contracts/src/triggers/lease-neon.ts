/**
 * The event key's lease on the real database (`migrations/0049_step06_triggers.sql`).
 * One claim statement decides claimed / reclaimed / duplicate, and the
 * clock that judges an expired lease is the `now` the caller passes in -
 * the same exactness the memory store gives the tests.
 */
import type { SqlQuery } from "../dsor/adapters/native-neon";
import type { ClaimResult, LeaseInput, LeaseStore } from "./intake.ts";

type Row = Record<string, unknown>;

export class NeonLeaseStore implements LeaseStore {
  constructor(private readonly sql: SqlQuery) {}

  async claim(input: LeaseInput): Promise<ClaimResult> {
    // Insert, or take over a processing row whose lease has run out.
    // `xmax = 0` is how Postgres says "this row was inserted, not updated":
    // inserted = a first claim, updated = the retry after a crash.
    const inserted = await this.sql<Row>(
      `insert into event_leases
         (org_id, duty_id, source_event_id, task_id, state, claimed_at, lease_until)
       values ($1, $2, $3, $4, 'processing', $5::timestamptz, $6::timestamptz)
       on conflict (org_id, duty_id, source_event_id) do update
         set task_id = excluded.task_id,
             claimed_at = excluded.claimed_at,
             lease_until = excluded.lease_until
       where event_leases.state = 'processing'
         and event_leases.lease_until <= $5::timestamptz
       returning (xmax = 0) as was_inserted`,
      [
        input.orgId,
        input.dutyId,
        input.sourceEventId,
        input.taskId,
        input.now,
        new Date(Date.parse(input.now) + input.leaseMs).toISOString(),
      ],
    );
    if (inserted[0]) {
      return inserted[0].was_inserted === true ? { status: "claimed" } : { status: "reclaimed" };
    }
    const existing = await this.sql<Row>(
      `select state from event_leases
        where org_id = $1 and duty_id = $2 and source_event_id = $3`,
      [input.orgId, input.dutyId, input.sourceEventId],
    );
    const state = existing[0]?.state;
    if (state !== "processing" && state !== "done") {
      throw new Error("the lease row vanished between claim and read");
    }
    return { status: "duplicate", state };
  }

  async finish(input: {
    orgId: string;
    dutyId: string;
    sourceEventId: string;
    now: string;
  }): Promise<void> {
    await this.sql(
      `update event_leases
         set state = 'done', done_at = $4::timestamptz, lease_until = $4::timestamptz
       where org_id = $1 and duty_id = $2 and source_event_id = $3
         and state = 'processing'`,
      [input.orgId, input.dutyId, input.sourceEventId, input.now],
    );
  }
}
