/**
 * Step 43 — the worker that learns.
 *
 * Tests first: every finished assignment writes one experience row; a
 * memory search for company A never returns company B's lesson; a dream
 * writes only candidates and leaves memory byte-for-byte unchanged; a
 * candidate from customer document text alone is rejected; the gate uses
 * held-out cases only and a judge model different from the proposer.
 */

import { describe, expect, it, vi } from "vitest";
import {
  MemoryExperienceStore,
  recordFinishedAssignment,
} from "../../src/learning/experience";
import { MemoryLessonStore } from "../../src/learning/memory";
import { CandidateStore } from "../../src/learning/candidates";
import { runDream } from "../../src/learning/dream";
import { runGate, PASS_BAR } from "../../src/learning/gate";
import { MIN_INDEPENDENT_ASSIGNMENTS } from "../../src/learning/rules";
import { TestEmbedder } from "../../src/search/embedder";

const embedder = new TestEmbedder();

function assignment(
  store: MemoryExperienceStore,
  n: number,
  over: Partial<Parameters<typeof recordFinishedAssignment>[1]> = {},
) {
  return recordFinishedAssignment(store, {
    orgId: "co-a",
    assignmentId: `asg-${n}`,
    correlationId: `corr-${n}`,
    kind: "assignment-run",
    input: `assignment ${n}`,
    output: `output ${n}`,
    personAction: { accepted: true },
    costMicroUsd: "1000",
    caseId: `case-${n}`,
    at: `2026-12-0${(n % 9) + 1}T00:00:00Z`,
    ...over,
  });
}

describe("experience", () => {
  it("every finished assignment writes exactly one experience row", async () => {
    const store = new MemoryExperienceStore();
    await assignment(store, 1);
    await assignment(store, 1); // a retry must not double the record
    await assignment(store, 2);
    expect(await store.countForAssignment("co-a", "asg-1")).toBe(1);
    expect((await store.list("co-a")).length).toBe(2);
    const [row] = await store.list("co-a");
    expect(row).toMatchObject({
      orgId: "co-a",
      correlationId: "corr-1",
      kind: "assignment-run",
      costMicroUsd: "1000",
      personAction: { accepted: true },
    });
  });
});

describe("memory walls", () => {
  it("a memory search for company A never returns company B's lesson, even with an identical query", async () => {
    const memory = new MemoryLessonStore();
    const text = "Always ask for a receipt photo for expenses over 500";
    await memory.approve({
      orgId: "co-a",
      text,
      embedding: await embedder.embed([text]).then((v) => v[0]!),
      provenance: ["asg-1"],
      approvedBy: "expert-a",
    });
    await memory.approve({
      orgId: "co-b",
      text,
      embedding: await embedder.embed([text]).then((v) => v[0]!),
      provenance: ["asg-b1"],
      approvedBy: "expert-b",
    });
    const hits = await memory.search("co-a", "receipt photo for expenses", embedder);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((h) => h.orgId === "co-b")).toBe(false);
    expect(hits.every((h) => h.orgId === "co-a" || h.scope === "shared")).toBe(true);
  });

  it("a company lesson is invisible to another company until it is explicitly shared", async () => {
    const memory = new MemoryLessonStore();
    const text = "Confirm udhaar repayment against the khata before closing";
    const lesson = await memory.approve({
      orgId: "co-a",
      text,
      embedding: await embedder.embed([text]).then((v) => v[0]!),
      provenance: ["asg-1"],
      approvedBy: "expert-a",
    });
    expect((await memory.search("co-b", "udhaar repayment khata", embedder)).length).toBe(0);
    await memory.share(lesson.id, { approvedBy: "expert-a" });
    const after = await memory.search("co-b", "udhaar repayment khata", embedder);
    expect(after.some((h) => h.lessonId === lesson.id)).toBe(true);
  });
});

describe("dreaming", () => {
  async function seeded() {
    const experience = new MemoryExperienceStore();
    const memory = new MemoryLessonStore();
    const candidates = new CandidateStore();
    for (let n = 1; n <= MIN_INDEPENDENT_ASSIGNMENTS; n += 1) {
      await assignment(experience, n, {
        input: "owner answered personal for fuel",
        output: "categorised fuel",
        personAction: { accepted: false, note: "fuel is personal" },
      });
    }
    const approved = await memory.approve({
      orgId: "co-a",
      text: "An existing approved lesson",
      embedding: await embedder.embed(["An existing approved lesson"]).then((v) => v[0]!),
      provenance: ["asg-0"],
      approvedBy: "expert-a",
    });
    return { experience, memory, candidates, approved };
  }

  it("a dream writes only to candidates and leaves memory byte-for-byte unchanged", async () => {
    const { experience, memory, candidates } = await seeded();
    const before = memory.snapshot();
    const result = await runDream(
      {
        experience,
        memory,
        candidates,
        proposerModel: "proposer-test",
        propose: async (rows) => [
          {
            text: "When the owner answers personal for fuel, categorise the expense as personal drawings",
            evidenceIds: rows.map((r) => r.id),
          },
        ],
      },
      "co-a",
    );
    expect(result.proposed.length).toBe(1);
    expect(memory.snapshot()).toBe(before); // byte-for-byte
    expect((await candidates.list("co-a")).length).toBe(1);
    expect((await candidates.list("co-a"))[0]).toMatchObject({
      status: "pending",
      proposerModel: "proposer-test",
    });
  });

  it("a candidate from customer document text alone is rejected", async () => {
    const { experience, memory, candidates } = await seeded();
    // Replace the evidence with document-only rows.
    const docs = new MemoryExperienceStore();
    for (let n = 1; n <= MIN_INDEPENDENT_ASSIGNMENTS; n += 1) {
      await recordFinishedAssignment(docs, {
        orgId: "co-a",
        assignmentId: `doc-${n}`,
        correlationId: `corr-doc-${n}`,
        kind: "customer-document",
        input: "supplier invoice text",
        output: "read",
        caseId: `case-doc-${n}`,
        at: `2026-12-0${n}T00:00:00Z`,
      });
    }
    const before = memory.snapshot();
    const result = await runDream(
      {
        experience: docs,
        memory,
        candidates,
        proposerModel: "proposer-test",
        propose: async (rows) => [
          { text: "Supplier always splits the invoice in two", evidenceIds: rows.map((r) => r.id) },
        ],
      },
      "co-a",
    );
    expect(result.proposed.length).toBe(0);
    expect(result.rejected[0]?.reason).toContain("document");
    expect((await candidates.list("co-a")).length).toBe(0);
    expect(memory.snapshot()).toBe(before);
    void experience;
  });

  it("fewer than the minimum independent assignments is rejected before the gate", async () => {
    const { memory, candidates } = await seeded();
    const two = new MemoryExperienceStore();
    await assignment(two, 1);
    await assignment(two, 2);
    const result = await runDream(
      {
        experience: two,
        memory,
        candidates,
        proposerModel: "proposer-test",
        propose: async (rows) => [
          { text: "A pattern seen twice", evidenceIds: rows.map((r) => r.id) },
        ],
      },
      "co-a",
    );
    expect(result.proposed.length).toBe(0);
    expect(result.rejected[0]?.reason).toContain("independent");
  });

  it("evidence from another company is rejected", async () => {
    const { memory, candidates } = await seeded();
    const other = new MemoryExperienceStore();
    await recordFinishedAssignment(other, {
      orgId: "co-b",
      assignmentId: "asg-b1",
      correlationId: "corr-b1",
      kind: "assignment-run",
      input: "co-b work",
      output: "done",
      personAction: { accepted: true },
      at: "2026-12-01T00:00:00Z",
    });
    const result = await runDream(
      {
        experience: other,
        memory,
        candidates,
        proposerModel: "proposer-test",
        propose: async (rows) => [
          { text: "Steal a lesson from co-b", evidenceIds: rows.map((r) => r.id) },
        ],
      },
      "co-a",
    );
    expect(result.proposed.length).toBe(0);
    expect((await candidates.list("co-a")).length).toBe(0);
  });
});

describe("the gate", () => {
  async function goodCandidate(experience: MemoryExperienceStore) {
    for (let n = 1; n <= MIN_INDEPENDENT_ASSIGNMENTS; n += 1) {
      await assignment(experience, n, {
        input: "owner answered personal for fuel",
        personAction: { accepted: false, note: "fuel is personal" },
      });
    }
    const rows = await experience.list("co-a");
    return {
      id: "cand-1",
      orgId: "co-a",
      text: "When the owner answers personal for fuel, categorise it as personal drawings",
      evidence: rows.map((r) => r.id),
      proposerModel: "proposer-test",
      status: "pending" as const,
      createdAt: "2026-12-10T00:00:00Z",
    };
  }

  it("refuses to run when the judge is the proposer", async () => {
    const experience = new MemoryExperienceStore();
    const candidate = await goodCandidate(experience);
    await expect(
      runGate({
        candidate,
        experience,
        heldOut: [{ id: "held-1", text: "fuel was personal" }],
        proposerModel: "proposer-test",
        judgeModel: "proposer-test",
        judge: async () => 1,
      }),
    ).rejects.toThrow(/differ/i);
  });

  it("uses held-out cases only: evidence drawn from a held-out case fails the code checks and the judge is never called", async () => {
    const experience = new MemoryExperienceStore();
    const candidate = await goodCandidate(experience);
    // The first evidence row's case is also in the held-out set.
    const [first] = await experience.list("co-a");
    const judge = vi.fn(async () => 0.95);
    const result = await runGate({
      candidate,
      experience,
      heldOut: [
        { id: first!.caseId!, text: "held-out case" },
        { id: "held-2", text: "another held-out case" },
      ],
      proposerModel: "proposer-test",
      judgeModel: "judge-test",
      judge,
    });
    expect(result.passed).toBe(false);
    expect(result.codeChecks.some((c) => !c.ok && c.name.includes("held-out"))).toBe(true);
    expect(judge).not.toHaveBeenCalled();
  });

  it("passes a good candidate against held-out cases, judge different from proposer", async () => {
    const experience = new MemoryExperienceStore();
    const candidate = await goodCandidate(experience);
    const seen: string[] = [];
    const result = await runGate({
      candidate,
      experience,
      heldOut: [
        { id: "held-1", text: "fuel expense answered personal" },
        { id: "held-2", text: "owner said fuel is personal" },
      ],
      proposerModel: "proposer-test",
      judgeModel: "judge-test",
      judge: async ({ caseText }) => {
        seen.push(caseText);
        return 0.95;
      },
    });
    expect(result.passed).toBe(true);
    expect(seen).toEqual([
      "fuel expense answered personal",
      "owner said fuel is personal",
    ]);
    expect(PASS_BAR.judgeMin).toBe(0.8);
    expect(PASS_BAR.caseMin).toBe(0.6);
  });

  it("fails the pass bar when one held-out case scores too low", async () => {
    const experience = new MemoryExperienceStore();
    const candidate = await goodCandidate(experience);
    const scores = [0.95, 0.4];
    const result = await runGate({
      candidate,
      experience,
      heldOut: [
        { id: "held-1", text: "a" },
        { id: "held-2", text: "b" },
      ],
      proposerModel: "proposer-test",
      judgeModel: "judge-test",
      judge: async () => scores.shift()!,
    });
    expect(result.passed).toBe(false);
    expect(result.reasons.join(" ")).toMatch(/0\.6/);
  });
});
