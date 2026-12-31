import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  activateDuty,
  DutyActor,
  DutyRecord,
  MemoryDutyStore,
  pauseDuty,
  readBackText,
  taskForEvent,
  type DutyRecord as Duty,
} from "../../src/duties/index.ts";

// Nadia's four duties as records: only her verified yes activates them.

const loaded = import.meta.glob("../../fixtures/duties/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const fixture = parse(Object.values(loaded)[0] ?? "") as {
  tenant: string;
  ownerId: string;
  duties: Array<Record<string, unknown>>;
};

function record(entry: Record<string, unknown>): Duty {
  const scope = (entry.scope ?? {}) as Record<string, unknown>;
  return DutyRecord.parse({
    ...entry,
    orgId: fixture.tenant,
    ownerId: fixture.ownerId,
    version: 1,
    status: "draft",
    proposedBy: "owner",
    evidence: [],
    unresolved: [],
    createdAt: "2027-03-01T00:00:00Z",
    updatedAt: "2027-03-01T00:00:00Z",
    deadline: entry.deadline ?? undefined,
    scope: { ...scope, maxAmountMinor: scope.maxAmountMinor ?? undefined },
  });
}

function nadia(role: "owner" | "accountant" | "viewer" = "owner", userId = fixture.ownerId) {
  return DutyActor.parse({ orgId: fixture.tenant, userId, role, verified: true });
}

describe("Nadia's four duties", () => {
  it("all four are records the schema accepts", () => {
    expect(fixture.duties).toHaveLength(4);
    for (const entry of fixture.duties) expect(() => record(entry)).not.toThrow();
  });

  it("only her verified yes activates each one, and the read-back is complete", async () => {
    for (const entry of fixture.duties) {
      const duty = record(entry);
      const store = new MemoryDutyStore();
      await store.put(duty);
      const refused = await activateDuty({
        duty,
        actor: nadia("viewer", "user-asif"),
        store,
        at: "2027-03-03T07:00:00+05:00",
      });
      expect(refused.applied).toBe(false);

      const result = await activateDuty({
        duty,
        actor: nadia(),
        store,
        at: "2027-03-03T07:05:00+05:00",
      });
      expect(result.applied).toBe(true);
      expect(result.duty?.status).toBe("active");
      expect(result.duty?.version).toBe(2);
      const back = readBackText(result.duty!, 0);
      expect(back).toContain(`Owner: ${fixture.ownerId}.`);
      expect(back).toContain("Target level:");
      expect(back).toContain("Current level: 0.");
      expect(back).toContain("Approval needed before:");
    }
  });

  it("a paused duty creates no task; an active one records its duty version", async () => {
    const duty = record(fixture.duties[1]!);
    const store = new MemoryDutyStore();
    await store.put(duty);
    const active = (await activateDuty({ duty, actor: nadia(), store, at: "t" })).duty!;
    expect(taskForEvent({ duty: active, eventId: "evt-1", at: "t" }).task?.dutyVersion).toBe(2);

    const paused = (await pauseDuty({ duty: active, actor: nadia(), store, at: "t" })).duty!;
    expect(taskForEvent({ duty: paused, eventId: "evt-1", at: "t" }).created).toBe(false);
  });
});
