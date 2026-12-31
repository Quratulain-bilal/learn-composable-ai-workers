/**
 * Dreaming (step 43): the second loop. It reads one company's recent
 * experience and proposes candidate lessons — never a lesson, never a
 * write to memory. The gate (and then the expert) comes after.
 *
 * The proposer is injected: tests and CI use a scripted proposer (recorded
 * answers, no key); production wires the cheapest model that passes the
 * qualifying eval (`DREAM_MODEL`), as a setting, not a rewrite.
 */

import type { ExperienceRecord, ExperienceStore } from "./experience.js";
import type { CandidateStore } from "./candidates.js";
import type { Candidate } from "./candidates.js";
import { MAX_LESSON_CHARS, MIN_INDEPENDENT_ASSIGNMENTS } from "./rules.js";

export type DreamProposal = {
  text: string;
  evidenceIds: string[];
};

export type DreamDeps = {
  experience: ExperienceStore;
  /**
   * Read-only by type: the dream cannot call approve/share even by mistake.
   * The test compares this snapshot byte-for-byte around a dream.
   */
  memory: { snapshot(): string };
  candidates: CandidateStore;
  proposerModel: string;
  /** The model step (scripted in tests, a real model in production). */
  propose: (rows: ExperienceRecord[]) => Promise<DreamProposal[]>;
};

export type DreamRejection = { text: string; reason: string };

export type DreamResult = {
  proposed: Candidate[];
  rejected: DreamRejection[];
};

/**
 * One dream for one company. Writes candidates only; memory is never
 * touched (its type has no write methods).
 */
export async function runDream(deps: DreamDeps, orgId: string): Promise<DreamResult> {
  const proposed: Candidate[] = [];
  const rejected: DreamRejection[] = [];

  const rows = await deps.experience.list(orgId);
  if (rows.length === 0) return { proposed, rejected };

  const proposals = await deps.propose(rows);
  const byId = new Map(rows.map((r) => [r.id, r]));
  let seq = 0;

  for (const proposal of proposals) {
    const evidence: ExperienceRecord[] = [];
    let foreign = false;
    for (const id of proposal.evidenceIds) {
      const row = byId.get(id);
      if (!row) {
        foreign = true; // unknown here = another company's or stale
        break;
      }
      evidence.push(row);
    }
    if (foreign || evidence.length === 0) {
      rejected.push({
        text: proposal.text,
        reason: "evidence from another company or unknown",
      });
      continue;
    }

    const assignments = new Set(evidence.map((r) => r.assignmentId));
    if (assignments.size < MIN_INDEPENDENT_ASSIGNMENTS) {
      rejected.push({
        text: proposal.text,
        reason: `fewer than ${MIN_INDEPENDENT_ASSIGNMENTS} independent assignments`,
      });
      continue;
    }

    if (evidence.every((r) => r.kind === "customer-document")) {
      rejected.push({
        text: proposal.text,
        reason: "customer document text alone may never become a lesson",
      });
      continue;
    }

    const text = proposal.text.trim();
    if (!text || text.length > MAX_LESSON_CHARS) {
      rejected.push({ text: proposal.text, reason: "empty or over-long lesson text" });
      continue;
    }

    seq += 1;
    const candidate: Candidate = {
      id: `cand-${orgId}-${Date.now()}-${seq}`,
      orgId,
      text,
      evidence: evidence.map((r) => r.id),
      proposerModel: deps.proposerModel,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    await deps.candidates.put(candidate);
    proposed.push(candidate);
  }

  return { proposed, rejected };
}
