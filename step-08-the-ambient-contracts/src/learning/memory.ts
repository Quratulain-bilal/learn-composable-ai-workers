/**
 * Memory: approved lessons the worker reads (step 43).
 *
 * Every lesson carries its company, scope, provenance (the experience IDs
 * it came from), version and status. Search filters by company (or by
 * shared-after-explicit-approval) BEFORE similarity scoring, so the closest
 * lesson in the whole store can never be another company's.
 *
 * The dream has no write path here: `runDream` accepts memory read-only
 * (`{ snapshot(): string }`). Only `approve` and `share` write, and both
 * record who approved. A module-level store stands in until the Neon +
 * pgvector table lands (migration `0042_experience_memory.sql`).
 */

import { type Embedder, cosine, tokenize } from "../search/embedder.js";

export type LessonScope = "company" | "shared";
export type LessonStatus = "active" | "retired";

export interface Lesson {
  id: string;
  orgId: string;
  text: string;
  embedding: number[];
  scope: LessonScope;
  provenance: string[];
  version: number;
  status: LessonStatus;
  approvedBy: string;
  approvedAt: string;
}

export interface ScoredLesson {
  lessonId: string;
  orgId: string;
  scope: LessonScope;
  text: string;
  score: number;
}

export type Approval = {
  orgId: string;
  text: string;
  embedding: number[];
  provenance: string[];
  approvedBy: string;
  scope?: LessonScope;
  at?: string;
};

export class MemoryLessonStore {
  private rows: Lesson[] = [];
  private seq = 0;

  /**
   * The expert's approval is what admits a lesson. The gate never calls
   * this; only a person (through the expert's own path) does.
   */
  async approve(approval: Approval): Promise<Lesson> {
    if (!approval.text.trim()) throw new Error("empty lesson");
    this.seq += 1;
    const lesson: Lesson = {
      id: `lm-${this.seq}`,
      orgId: approval.orgId,
      text: approval.text,
      embedding: approval.embedding,
      scope: approval.scope ?? "company",
      provenance: approval.provenance,
      version: 1,
      status: "active",
      approvedBy: approval.approvedBy,
      approvedAt: approval.at ?? new Date().toISOString(),
    };
    this.rows.push(lesson);
    return lesson;
  }

  /** Explicit second approval: a company lesson becomes shared. */
  async share(lessonId: string, opts: { approvedBy: string; at?: string }): Promise<Lesson> {
    const lesson = this.rows.find((r) => r.id === lessonId);
    if (!lesson) throw new Error("no such lesson");
    lesson.scope = "shared";
    lesson.approvedBy = opts.approvedBy;
    lesson.approvedAt = opts.at ?? new Date().toISOString();
    return lesson;
  }

  async retire(lessonId: string): Promise<void> {
    const lesson = this.rows.find((r) => r.id === lessonId);
    if (lesson) lesson.status = "retired";
  }

  count(orgId?: string): number {
    return this.rows.filter(
      (r) => r.status === "active" && (orgId === undefined || r.orgId === orgId),
    ).length;
  }

  /** Tenant wall: filter first, score second. */
  async search(
    orgId: string,
    question: string,
    embedder: Embedder,
    limit = 5,
  ): Promise<ScoredLesson[]> {
    const [qvec] = await embedder.embed([question]);
    const visible = this.rows.filter(
      (r) => r.status === "active" && (r.orgId === orgId || r.scope === "shared"),
    );
    const q = new Set(tokenize(question));
    return visible
      .map((r) => {
        const pts = new Set(tokenize(r.text));
        let hit = 0;
        for (const t of q) if (pts.has(t)) hit += 1;
        const word = q.size ? hit / q.size : 0;
        return {
          lessonId: r.id,
          orgId: r.orgId,
          scope: r.scope,
          text: r.text,
          score: 0.6 * cosine(qvec ?? [], r.embedding) + 0.4 * word,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  /** Stable serialization: tests compare this byte-for-byte around a dream. */
  snapshot(): string {
    return JSON.stringify(
      this.rows.map((r) => ({
        id: r.id,
        orgId: r.orgId,
        text: r.text,
        embedding: r.embedding,
        scope: r.scope,
        provenance: r.provenance,
        version: r.version,
        status: r.status,
        approvedBy: r.approvedBy,
        approvedAt: r.approvedAt,
      })),
    );
  }
}

/** Process-wide stand-in until the Neon + pgvector table is wired. */
const defaultStore = new MemoryLessonStore();
export function lessonStore(): MemoryLessonStore {
  return defaultStore;
}
