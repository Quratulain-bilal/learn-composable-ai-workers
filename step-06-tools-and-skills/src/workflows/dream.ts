import {
  WorkflowEntrypoint,
  type WorkflowEvent,
  type WorkflowStep,
} from "cloudflare:workers";
import { experienceStore } from "../learning/experience";
import { lessonStore } from "../learning/memory";
import { candidateStore } from "../learning/candidates";
import { groqChat } from "../models/dream-chat";
import { runDream } from "../learning/dream";
import { runGate, type HeldOutCase } from "../learning/gate";

/**
 * Step 43: the dream â€” scheduled weekly per company (cron `0 9 * * 1`).
 * It reads that company's experience, proposes candidate lessons with a
 * model, and runs the gate. It writes candidates only; memory has no write
 * path here (its type is read-only in `runDream`).
 *
 * The proposer model is the cheapest one already passing this repo's evals
 * (`evals/promptfooconfig.yaml`, Groq `openai/gpt-oss-20b`). The judge must
 * differ from it â€” the gate refuses otherwise. Switching either reruns the
 * qualifying eval first (learning-rules.md Â§6).
 */

export type DreamParams = { companyId: string };

export type Env = {
  GROQ_API_KEY?: string;
  /** Cheapest qualifying model; default matches the repo's economy model. */
  DREAM_MODEL?: string;
  /** Judge â€” must differ from the proposer; default the repo's stronger model. */
  DREAM_JUDGE_MODEL?: string;
  /** JSON array of {id, text}: the company's held-out cases. Unset = gate waits. */
  DREAM_HELD_OUT?: string;
};

const PROPOSER_DEFAULT = "openai/gpt-oss-20b";
const JUDGE_DEFAULT = "openai/gpt-oss-120b";

function parseProposals(raw: string): Array<{ text: string; evidenceIds: string[] }> {
  const cleaned = raw.replace(/^```(?:json)?/gm, "").replace(/```/gm, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start < 0 || end < 0) throw new Error("dream proposer returned no JSON array");
  const parsed: unknown = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(parsed)) throw new Error("dream proposer JSON is not an array");
  return parsed.flatMap((p) => {
    if (
      p &&
      typeof p === "object" &&
      typeof (p as { text?: unknown }).text === "string" &&
      Array.isArray((p as { evidenceIds?: unknown }).evidenceIds)
    ) {
      return [
        {
          text: (p as { text: string }).text,
          evidenceIds: (p as { evidenceIds: unknown[] }).evidenceIds.filter(
            (x): x is string => typeof x === "string",
          ),
        },
      ];
    }
    return [];
  });
}

function parseHeldOut(raw: string | undefined): HeldOutCase[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((h) =>
      h && typeof h === "object" && typeof (h as { id?: unknown }).id === "string"
        ? [{ id: (h as { id: string }).id, text: String((h as { text?: unknown }).text ?? "") }]
        : [],
    );
  } catch {
    return [];
  }
}

export class Dream extends WorkflowEntrypoint<Env, DreamParams> {
  override async run(
    event: WorkflowEvent<DreamParams>,
    step: WorkflowStep,
  ): Promise<{
    companyId: string;
    proposed: number;
    gatePassed: number;
    gateFailed: number;
    gateWaiting: string | null;
  }> {
    const { companyId } = event.payload;
    if (!companyId) throw new Error("Dream requires companyId");
    const proposerModel = this.env.DREAM_MODEL ?? PROPOSER_DEFAULT;
    const judgeModel = this.env.DREAM_JUDGE_MODEL ?? JUDGE_DEFAULT;
    if (judgeModel === proposerModel) {
      throw new Error("dream: the judge model must differ from the proposer model");
    }

    const proposed = await step.do("propose-candidates", async () => {
      const experience = experienceStore();
      const result = await runDream(
        {
          experience,
          memory: lessonStore(),
          candidates: candidateStore(),
          proposerModel,
          propose: async (rows) => {
            const digest = rows
              .map(
                (r) =>
                  `- id=${r.id} case=${r.caseId ?? "-"} kind=${r.kind} in="${r.input}" out="${r.output}" person=${r.personAction ? (r.personAction.accepted ? "accepted" : "corrected: " + (r.personAction.note ?? "")) : "-"}`,
              )
              .join("\n");
            const raw = await groqChat(
              this.env,
              proposerModel,
              "You propose lessons for a bookkeeping worker. Reply with ONLY a JSON array. Each item: {\"text\": string (max 500 chars, one sentence rule), \"evidenceIds\": string[] (only ids from the list, at least 3 independent assignments)}. Propose nothing when the evidence is thin: reply [].",
              "Recent finished assignments:\n" + digest,
            );
            return parseProposals(raw);
          },
        },
        companyId,
      );
      return { proposed: result.proposed.length, rejected: result.rejected.length };
    });

    const gate = await step.do("gate-candidates", async () => {
      const heldOut = parseHeldOut(this.env.DREAM_HELD_OUT);
      if (heldOut.length === 0) {
        // Honest wait: without held-out cases the gate does not guess.
        return { passed: 0, failed: 0, waiting: "no held-out cases configured (DREAM_HELD_OUT)" };
      }
      const store = candidateStore();
      const experience = experienceStore();
      const pending = (await store.list(companyId)).filter((c) => c.status === "pending");
      let passed = 0;
      let failed = 0;
      for (const candidate of pending) {
        const result = await runGate({
          candidate,
          experience,
          heldOut,
          proposerModel,
          judgeModel,
          judge: async ({ caseText, candidateText }) => {
            const raw = await groqChat(
              this.env,
              judgeModel,
              "Score how well the lesson addresses the held-out case, 0.0 to 1.0. Reply with the number only.",
              "Held-out case: " + caseText + "\nLesson: " + candidateText,
            );
            const match = raw.match(/0?\.\d+|1(?:\.0+)?|0/);
            const score = match ? Number(match[0]) : Number.NaN;
            if (Number.isNaN(score)) throw new Error("judge returned no score: " + raw.slice(0, 80));
            return Math.max(0, Math.min(1, score));
          },
        });
        await store.recordGate(
          companyId,
          candidate.id,
          result.passed ? "gate-passed" : "gate-failed",
          result.reasons,
        );
        if (result.passed) passed += 1;
        else failed += 1;
      }
      return { passed, failed, waiting: null as string | null };
    });

    console.log(
      JSON.stringify({
        workflow: "dream",
        companyId,
        proposed: proposed.proposed,
        rejected: proposed.rejected,
        gatePassed: gate.passed,
        gateFailed: gate.failed,
        gateWaiting: gate.waiting,
      }),
    );

    return {
      companyId,
      proposed: proposed.proposed,
      gatePassed: gate.passed,
      gateFailed: gate.failed,
      gateWaiting: gate.waiting,
    };
  }
}
