/**
 * Step 44 — releases: a frozen manifest of what the worker runs for one
 * company, with per-company numbers and a one-command rollback.
 *
 * In-memory stand-in (like step 43's memory stores): one isolate's map,
 * not production-safe. The contract is the immutability and the tenant
 * wall; moving the store to Neon + RLS is the step that moves the other
 * stores (steps 29-30).
 *
 * Candidate progress lives partly in step 43's CandidateStore (pending ->
 * gate-passed / gate-failed); a release records the rest in its manifest
 * (fromCandidates, gatedHow, approvedBy) and in its own status (current ->
 * superseded, or rolled-back when a canary loses). A release is immutable
 * once created: its manifest is deep-frozen, so a later edit throws
 * instead of silently changing what customers run.
 */

export type ReleaseStatus =
  | "current"
  | "superseded"
  | "rolled-back";

export interface ReleaseManifest {
  /** Lesson IDs from lesson_memory that this release ships. */
  lessons: string[];
  /** Typed tools this release enables (names from the tool registry). */
  typedTools: string[];
  /** Candidate IDs the lessons came from. */
  fromCandidates: string[];
  /** How the gate was run: date, judge model, floor. */
  gatedHow: string;
  /** Who approved it: the expert's identity, never the model's words. */
  approvedBy: string;
}

export interface Release {
  readonly orgId: string;
  readonly number: number;
  readonly parentNumber: number | null;
  readonly manifest: Readonly<ReleaseManifest>;
  readonly status: ReleaseStatus;
  readonly createdAt: string;
}

export interface CreateReleaseInput {
  orgId: string;
  manifest: ReleaseManifest;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return Object.freeze(value);
}

interface OrgState {
  releases: Map<number, Release>;
  current: number | null;
  canary: number | null;
  nextNumber: number;
}

/**
 * One store per company wall: every lookup is keyed by orgId, and
 * routeAssignment never lets one company's release reach another
 * company's assignment (test: "never sends another company's assignment
 * to the canary").
 */
export class ReleaseStore {
  #orgs = new Map<string, OrgState>();

  #state(orgId: string): OrgState {
    let s = this.#orgs.get(orgId);
    if (!s) {
      s = { releases: new Map(), current: null, canary: null, nextNumber: 1 };
      this.#orgs.set(orgId, s);
    }
    return s;
  }

  async get(orgId: string, number: number): Promise<Release | null> {
    return this.#state(orgId).releases.get(number) ?? null;
  }

  async current(orgId: string): Promise<Release | null> {
    const s = this.#state(orgId);
    return s.current === null ? null : (s.releases.get(s.current) ?? null);
  }

  async canaryNumber(orgId: string): Promise<number | null> {
    return this.#state(orgId).canary;
  }

  async add(release: Release): Promise<void> {
    const s = this.#state(release.orgId);
    const prior = s.current;
    s.releases.set(release.number, release);
    if (prior !== null) {
      const old = s.releases.get(prior);
      if (old) s.releases.set(prior, deepFreeze({ ...old, status: "superseded" }));
    }
    s.current = release.number;
    s.nextNumber = Math.max(s.nextNumber, release.number + 1);
  }

  /** Put a new release under test: current steps back to its parent. */
  async startCanary(orgId: string, number: number): Promise<void> {
    const s = this.#state(orgId);
    const release = s.releases.get(number);
    if (!release) throw new Error(`release ${orgId}#${number} does not exist`);
    if (release.parentNumber === null) {
      throw new Error("the first release has no canary: there is nothing to fall back to");
    }
    s.canary = number;
    s.current = release.parentNumber;
    const parent = s.releases.get(release.parentNumber);
    if (parent) s.releases.set(parent.number, deepFreeze({ ...parent, status: "current" }));
  }

  async promoteCanary(orgId: string, number: number): Promise<void> {
    const s = this.#state(orgId);
    const release = s.releases.get(number);
    if (!release) throw new Error(`release ${orgId}#${number} does not exist`);
    s.canary = null;
    s.current = number;
    s.releases.set(number, deepFreeze({ ...release, status: "current" }));
    if (release.parentNumber !== null) {
      const parent = s.releases.get(release.parentNumber);
      if (parent) s.releases.set(parent.number, deepFreeze({ ...parent, status: "superseded" }));
    }
  }

  async markRolledBack(orgId: string, number: number): Promise<void> {
    const s = this.#state(orgId);
    const release = s.releases.get(number);
    if (!release) throw new Error(`release ${orgId}#${number} does not exist`);
    if (s.canary === number) s.canary = null;
    s.releases.set(number, deepFreeze({ ...release, status: "rolled-back" }));
    if (release.parentNumber !== null && s.current !== release.parentNumber) {
      s.current = release.parentNumber;
      const parent = s.releases.get(release.parentNumber);
      if (parent) s.releases.set(parent.number, deepFreeze({ ...parent, status: "current" }));
    }
  }

  async nextNumber(orgId: string): Promise<number> {
    return this.#state(orgId).nextNumber;
  }

  async parentId(orgId: string): Promise<number | null> {
    return this.#state(orgId).current;
  }
}

/**
 * Create a release: the manifest is deep-frozen, so mutating it later
 * throws ("immutable") instead of changing what customers run.
 */
export async function createRelease(
  store: ReleaseStore,
  input: CreateReleaseInput,
): Promise<Release> {
  const number = await store.nextNumber(input.orgId);
  const parentNumber = await store.parentId(input.orgId);
  const release: Release = {
    orgId: input.orgId,
    number,
    parentNumber,
    manifest: deepFreeze({
      lessons: [...input.manifest.lessons],
      typedTools: [...input.manifest.typedTools],
      fromCandidates: [...input.manifest.fromCandidates],
      gatedHow: input.manifest.gatedHow,
      approvedBy: input.manifest.approvedBy,
    }),
    status: "current",
    createdAt: new Date().toISOString(),
  };
  await store.add(release);
  return deepFreeze(release);
}

/**
 * One-command manual rollback: the current release steps back to its
 * parent (test: "manual rollback restores the previous release in one
 * command").
 */
export async function rollbackRelease(
  store: ReleaseStore,
  orgId: string,
  by: { by: string; reason: string },
): Promise<{ restored: number | null; by: string; reason: string }> {
  const current = await store.current(orgId);
  if (!current) throw new Error(`company ${orgId} has no release to roll back`);
  const target = current.parentNumber;
  if (target === null) throw new Error(`release ${orgId}#${current.number} has no parent`);
  await store.markRolledBack(orgId, current.number);
  return { restored: target, by: by.by, reason: by.reason };
}
