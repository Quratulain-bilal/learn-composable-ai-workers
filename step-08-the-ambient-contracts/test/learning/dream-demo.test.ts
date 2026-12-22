/**
 * Step 43 demo: one dream and one gate run per made-up company, with a
 * month of made-up experience. Recorded/scripted proposer and judge — no
 * key in any test. The output below is what NOTES.md records.
 */

import { describe, expect, it } from "vitest";
import {
  MemoryExperienceStore,
  recordFinishedAssignment,
} from "../../src/learning/experience";
import { MemoryLessonStore } from "../../src/learning/memory";
import { CandidateStore } from "../../src/learning/candidates";
import { runDream, type DreamProposal } from "../../src/learning/dream";
import { runGate } from "../../src/learning/gate";
import { TestEmbedder } from "../../src/search/embedder";

const embedder = new TestEmbedder();

type Theme = {
  correction: RegExp;
  note: string;
  lesson: string;
  heldOut: Array<{ id: string; text: string }>;
};

async function seedCompany(orgId: string, theme: Theme) {
  const experience = new MemoryExperienceStore();
  let n = 0;
  const themed: string[] = [];
  for (let i = 0; i < 4; i += 1) {
    n += 1;
    const row = await recordFinishedAssignment(experience, {
      orgId,
      assignmentId: `${orgId}-asg-${n}`,
      correlationId: `${orgId}-corr-${n}`,
      kind: "assignment-run",
      input: i % 2 === 0 ? "expense recorded" : "month-end review",
      output: "categorised",
      personAction: { accepted: false, note: theme.note },
      caseId: `${orgId}-case-${n}`,
      at: `2026-11-${String(4 + i * 7).padStart(2, "0")}T00:00:00Z`,
    });
    if (theme.correction.test(row.personAction?.note ?? "")) themed.push(row.id);
  }
  for (let i = 0; i < 4; i += 1) {
    n += 1;
    await recordFinishedAssignment(experience, {
      orgId,
      assignmentId: `${orgId}-asg-${n}`,
      correlationId: `${orgId}-corr-${n}`,
      kind: "assignment-run",
      input: "expense recorded",
      output: "categorised",
      personAction: { accepted: true },
      caseId: `${orgId}-case-${n}`,
      at: `2026-12-${String(1 + i * 3).padStart(2, "0")}T00:00:00Z`,
    });
  }
  return { experience, themed };
}

describe("one dream and one gate per made-up company", () => {
  it("runs the demo and keeps the companies apart", async () => {
    const alpha: Theme = {
      correction: /fuel|personal/i,
      note: "owner said the fuel was personal",
      lesson:
        "When the owner answers personal for fuel, categorise the expense as personal drawings, never as a business cost.",
      heldOut: [
        { id: "held-a1", text: "Owner answered personal for the fuel expense of PKR 5,000" },
        { id: "held-a2", text: "Fuel charged to business; owner says it was his car" },
        { id: "held-a3", text: "Petrol slip filed as business; owner corrects to personal" },
      ],
    };
    const beta: Theme = {
      correction: /split|invoice/i,
      note: "supplier split the invoice in two",
      lesson:
        "When one supplier invoice arrives split in two, record both halves against the same invoice number before matching.",
      heldOut: [
        { id: "held-b1", text: "Supplier sent two slips for one invoice" },
        { id: "held-b2", text: "Half the fabric bill arrived today, half next week" },
        { id: "held-b3", text: "Invoice matched twice because it was split" },
      ],
    };

    const seededAlpha = await seedCompany("co-alpha", alpha);
    const seededBeta = await seedCompany("co-beta", beta);

    // Scripted stand-in for the proposer model (recorded answers, no key).
    const proposerFor =
      (theme: Theme, themedIds: string[], extra?: DreamProposal) =>
      async (rows: Array<{ id: string }>): Promise<DreamProposal[]> => {
        const out: DreamProposal[] = [];
        if (themedIds.length >= 3) {
          out.push({ text: theme.lesson, evidenceIds: themedIds.slice(0, 4) });
        }
        if (extra && rows.length > 0) out.push(extra);
        return out;
      };

    const candidates = new CandidateStore();
    // One store for both companies — production is one Neon table with RLS,
    // where company is filtered before similarity. Two stores would make the
    // tenant wall invisible to the test.
    const memory = new MemoryLessonStore();

    const dreamAlpha = await runDream(
      {
        experience: seededAlpha.experience,
        memory,
        candidates,
        proposerModel: "openai/gpt-oss-20b (scripted in this test)",
        propose: proposerFor(alpha, seededAlpha.themed, {
          text: "Supplier invoices always arrive split in two",
          evidenceIds: ["exp-unknown-1", "exp-unknown-2", "exp-unknown-3"],
        }),
      },
      "co-alpha",
    );
    const dreamBeta = await runDream(
      {
        experience: seededBeta.experience,
        memory,
        candidates,
        proposerModel: "openai/gpt-oss-20b (scripted in this test)",
        propose: async (rows) => {
          const proposals: DreamProposal[] = [];
          if (seededBeta.themed.length >= 3) {
            proposals.push({ text: beta.lesson, evidenceIds: seededBeta.themed.slice(0, 4) });
          }
          // A second, weaker candidate to show the pass bar biting.
          proposals.push({
            text: "Never give a discount on any sale",
            evidenceIds: rows.slice(4, 7).map((r) => r.id),
          });
          return proposals;
        },
      },
      "co-beta",
    );

    const snapAlpha = memory.snapshot();

    // Gate: judge scripted (recorded scores), model different from proposer.
    const judgeFor =
      (scores: number[]) =>
      async (): Promise<number> =>
        scores.shift() ?? 0;

    const gateAlpha = await runGate({
      candidate: (await candidates.list("co-alpha"))[0]!,
      experience: seededAlpha.experience,
      heldOut: alpha.heldOut,
      proposerModel: "openai/gpt-oss-20b",
      judgeModel: "openai/gpt-oss-120b",
      judge: judgeFor([0.95, 0.9, 0.9]),
    });
    const betaList = await candidates.list("co-beta");
    const gateBetaGood = await runGate({
      candidate: betaList.find((c) => c.text === beta.lesson)!,
      experience: seededBeta.experience,
      heldOut: beta.heldOut,
      proposerModel: "openai/gpt-oss-20b",
      judgeModel: "openai/gpt-oss-120b",
      judge: judgeFor([0.95, 0.9, 0.9]),
    });
    const gateBetaWeak = await runGate({
      candidate: betaList.find((c) => c.text.startsWith("Never give"))!,
      experience: seededBeta.experience,
      heldOut: beta.heldOut,
      proposerModel: "openai/gpt-oss-20b",
      judgeModel: "openai/gpt-oss-120b",
      judge: judgeFor([0.9, 0.2, 0.9]),
    });

    // Record results on the candidates, as the workflow does.
    await candidates.recordGate(
      "co-alpha",
      (await candidates.list("co-alpha"))[0]!.id,
      gateAlpha.passed ? "gate-passed" : "gate-failed",
      gateAlpha.reasons,
    );
    await candidates.recordGate(
      "co-beta",
      betaList.find((c) => c.text === beta.lesson)!.id,
      gateBetaGood.passed ? "gate-passed" : "gate-failed",
      gateBetaGood.reasons,
    );
    await candidates.recordGate(
      "co-beta",
      betaList.find((c) => c.text.startsWith("Never give"))!.id,
      gateBetaWeak.passed ? "gate-passed" : "gate-failed",
      gateBetaWeak.reasons,
    );

    const report = {
      "co-alpha": {
        experienceRows: (await seededAlpha.experience.list("co-alpha")).length,
        proposed: dreamAlpha.proposed.map((c) => ({ text: c.text, evidence: c.evidence })),
        rejected: dreamAlpha.rejected,
        gate: {
          passed: gateAlpha.passed,
          checks: gateAlpha.codeChecks.map((c) => `${c.name}: ${c.ok ? "ok" : "FAIL"}`),
          judgeScores: gateAlpha.judgeScores,
        },
        memoryUnchangedByDream: memory.snapshot() === snapAlpha,
      },
      "co-beta": {
        experienceRows: (await seededBeta.experience.list("co-beta")).length,
        proposed: dreamBeta.proposed.map((c) => ({ text: c.text, evidence: c.evidence })),
        rejected: dreamBeta.rejected,
        gate: {
          good: { passed: gateBetaGood.passed, judgeScores: gateBetaGood.judgeScores },
          weak: {
            passed: gateBetaWeak.passed,
            judgeScores: gateBetaWeak.judgeScores,
            reasons: gateBetaWeak.reasons,
          },
        },
        memoryUnchangedByDream: memory.snapshot() === snapAlpha,
      },
    };
    console.log("DEMO REPORT\n" + JSON.stringify(report, null, 2));

    // The demo's claims, asserted:
    expect(dreamAlpha.proposed.length).toBe(1); // the foreign-evidence one is rejected
    expect(dreamAlpha.rejected[0]?.reason).toContain("another company");
    expect(dreamBeta.proposed.length).toBe(2);
    expect(memory.snapshot()).toBe(snapAlpha); // both dreams left memory byte-for-byte
    expect(gateAlpha.passed).toBe(true);
    expect(gateBetaGood.passed).toBe(true);
    expect(gateBetaWeak.passed).toBe(false);
    expect(gateBetaWeak.reasons.join(" ")).toMatch(/0\.6/);

    // Walls in the demo: alpha's lesson is invisible to beta, and after an
    // explicit share beta sees only what was shared.
    const alphaLesson = await memory.approve({
      orgId: "co-alpha",
      text: alpha.lesson,
      embedding: (await embedder.embed([alpha.lesson]))[0]!,
      provenance: dreamAlpha.proposed[0]!.evidence,
      approvedBy: "expert-alpha",
    });
    expect((await memory.search("co-beta", "fuel personal drawings", embedder)).length).toBe(0);
    await memory.share(alphaLesson.id, { approvedBy: "expert-alpha" });
    const sharedHits = await memory.search("co-beta", "fuel personal drawings", embedder);
    expect(sharedHits.some((h) => h.lessonId === alphaLesson.id)).toBe(true);
    // Beta's own unshared lesson is never visible from alpha's side:
    const betaLesson = await memory.approve({
      orgId: "co-beta",
      text: beta.lesson,
      embedding: (await embedder.embed([beta.lesson]))[0]!,
      provenance: dreamBeta.proposed[0]!.evidence,
      approvedBy: "expert-beta",
    });
    const alphaView = await memory.search(
      "co-alpha",
      "supplier invoice split in two",
      embedder,
    );
    expect(alphaView.some((h) => h.lessonId === betaLesson.id)).toBe(false);
  });
});
