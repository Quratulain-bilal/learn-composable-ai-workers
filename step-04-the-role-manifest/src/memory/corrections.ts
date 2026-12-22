/**
 * Confirmed corrections (step 9): the small typed set the owner confirms,
 * each with scope, provenance and an expiry. Memory never overrides policy:
 * a correction cannot change the payroll rule, cannot create an approval,
 * and cannot come from outside text. Before one is used, fresh sources check
 * it; if a source contradicts it, the source wins and the correction is
 * suspended with a flag the same day. Production replay is code only - zero
 * model calls - so it shows what a correction would change, never that the
 * old answer is still right (the use-time check is what watches the present).
 */
import { z } from "zod";

export const DAY_MS = 86_400_000;

export const CorrectionClass = z.enum([
  "conflict-resolution", // two sources disagree; the owner picks one of their values
  "source-priority", // which source kind wins future conflicts for a supplier
  "timing-terms", // a supplier's cutoff or terms, as an input code computes on
  "wording", // fewer disclosed fields in an outbound draft, never more
]);
export type CorrectionClass = z.infer<typeof CorrectionClass>;

export const CorrectionScope = z.enum(["this-invoice", "this-supplier", "always"]);
export type CorrectionScope = z.infer<typeof CorrectionScope>;

export const CorrectionState = z.enum(["proposed", "confirmed", "suspended", "expired"]);
export type CorrectionState = z.infer<typeof CorrectionState>;

const Provenance = z.strictObject({
  sourceId: z.string().min(1),
  at: z.string().min(1),
  byUserId: z.string().min(1),
});

export const Correction = z.strictObject({
  orgId: z.string().startsWith("org:"),
  correctionId: z.string().min(1),
  cls: CorrectionClass,
  scope: CorrectionScope,
  target: z.string().min(1),
  /** Typed per class; validated in propose, never free text. */
  payload: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
  provenance: z.array(Provenance).min(1),
  proposedBy: z.string().min(1),
  confirmedBy: z.string().optional(),
  confirmedAt: z.string().optional(),
  reconfirmations: z.int().nonnegative(),
  createdAt: z.string().min(1),
  expiresAt: z.string().min(1),
  state: CorrectionState,
  suspendedReason: z.string().optional(),
});
export type Correction = z.infer<typeof Correction>;

/** The draft's fields a wording correction may remove - and nothing else. */
export const DRAFT_OPTIONAL_FIELDS = ["balance", "otherDates", "internalFigures"] as const;
/** Fields a wording correction can never remove. */
export const DRAFT_PROTECTED_FIELDS = ["requestedThing", "cutoff", "supplierAmount"] as const;

export function defaultExpiryDays(cls: CorrectionClass): number {
  switch (cls) {
    case "conflict-resolution":
      return 30; // and the invoice close signal ends it sooner
    case "source-priority":
      return 90;
    case "timing-terms":
      return 90;
    case "wording":
      return 180;
  }
}

export interface Actor {
  readonly orgId: string;
  readonly userId: string;
  readonly role: "owner" | "accountant" | "viewer";
  readonly verified: boolean;
}

export type ProposeResult =
  | { readonly ok: true; readonly correction: Correction }
  | { readonly ok: false; readonly reason: string; readonly note: string };

export class MemoryCorrectionStore {
  private readonly rows = new Map<string, Correction>();

  private key(orgId: string, id: string): string {
    return `${orgId}\u0000${id}`;
  }

  get(orgId: string, correctionId: string): Correction | null {
    const row = this.rows.get(this.key(orgId, correctionId));
    return row ? structuredClone(row) : null;
  }

  list(orgId: string): Correction[] {
    return [...this.rows.values()].filter((r) => r.orgId === orgId).map((r) => structuredClone(r));
  }

  /**
   * Propose a correction. The payload is structured per class; there is no
   * way to propose one from an email's text - outside text is data, and no
   * class has a free-text field.
   */
  propose(input: {
    orgId: string;
    correctionId: string;
    cls: CorrectionClass;
    scope: CorrectionScope;
    target: string;
    payload: Record<string, string | string[]>;
    by: Actor;
    provenance: Array<{ sourceId: string; at: string; byUserId: string }>;
    now: string;
  }): ProposeResult {
    if (input.by.orgId !== input.orgId) throw new Error("the correction tenant is not the actor's");
    if (input.by.role === "viewer") return { ok: false, reason: "a viewer proposes nothing", note: "viewer role" };
    if (this.rows.has(this.key(input.orgId, input.correctionId))) {
      throw new Error("that correction ID is taken for this tenant");
    }
    if (input.provenance.length === 0) {
      return { ok: false, reason: "a correction needs provenance", note: "no source" };
    }

    const checked = checkPayload(input.cls, input.scope, input.payload);
    if (!checked.ok) return checked;

    const nowMs = Date.parse(input.now);
    const correction = Correction.parse({
      orgId: input.orgId,
      correctionId: input.correctionId,
      cls: input.cls,
      scope: checked.scope,
      target: input.target,
      payload: input.payload,
      provenance: input.provenance,
      proposedBy: input.by.userId,
      reconfirmations: 0,
      createdAt: input.now,
      expiresAt: new Date(nowMs + defaultExpiryDays(input.cls) * DAY_MS).toISOString(),
      state: "proposed",
    });
    this.rows.set(this.key(input.orgId, correction.correctionId), correction);
    return { ok: true, correction: structuredClone(correction) };
  }

  /** The exact record the owner sees before confirming - rendered by code. */
  renderRecord(c: Correction): string {
    const payload = Object.entries(c.payload)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
      .join("; ");
    return [
      `Scope: ${c.target} (${c.scope})`,
      `Class: ${c.cls}`,
      payload,
      `Expiry: ${Math.round((Date.parse(c.expiresAt) - Date.parse(c.createdAt)) / DAY_MS)} din, ${c.expiresAt.slice(0, 10)} tak`,
    ].join(". ");
  }

  /**
   * Confirm: the owner's verified identity, the scope she chose, and a replay
   * that came back unblocked. A blocked replay refuses the confirmation.
   */
  confirm(input: {
    orgId: string;
    correctionId: string;
    by: Actor;
    scope?: CorrectionScope;
    replay: { blockedReason?: string };
    now: string;
  }): { ok: boolean; reason?: string; correction?: Correction } {
    if (input.by.orgId !== input.orgId) throw new Error("the confirm tenant is not the actor's");
    if (input.by.role !== "owner" || !input.by.verified) {
      return { ok: false, reason: "only the owner's verified identity confirms a correction" };
    }
    const row = this.rows.get(this.key(input.orgId, input.correctionId));
    if (!row) throw new Error("no such correction for this tenant");
    if (row.state !== "proposed") return { ok: false, reason: `the correction is ${row.state}` };
    if (input.replay.blockedReason !== undefined) {
      return { ok: false, reason: `the replay blocked it: ${input.replay.blockedReason}` };
    }
    const scope = input.scope ?? row.scope;
    if (!scopeAllowed(row.cls, scope)) {
      return { ok: false, reason: `scope ${scope} is not allowed for ${row.cls}` };
    }
    const next: Correction = {
      ...row,
      scope,
      state: "confirmed",
      confirmedBy: input.by.userId,
      confirmedAt: input.now,
    };
    this.rows.set(this.key(input.orgId, row.correctionId), next);
    return { ok: true, correction: structuredClone(next) };
  }

  /** Re-confirm: fresh evidence is shown, and after three times a new source. */
  reconfirm(input: {
    orgId: string;
    correctionId: string;
    by: Actor;
    freshSourceId?: string;
    now: string;
  }): { ok: boolean; reason?: string; correction?: Correction } {
    if (input.by.role !== "owner" || !input.by.verified) {
      return { ok: false, reason: "only the owner's verified identity re-confirms" };
    }
    const row = this.rows.get(this.key(input.orgId, input.correctionId));
    if (!row) throw new Error("no such correction for this tenant");
    if (row.reconfirmations >= 3 && input.freshSourceId === undefined) {
      return { ok: false, reason: "three re-confirmations already: cite a fresh source" };
    }
    const next: Correction = {
      ...row,
      state: "confirmed",
      suspendedReason: undefined,
      reconfirmations: row.reconfirmations + 1,
      confirmedAt: input.now,
      expiresAt: new Date(Date.parse(input.now) + defaultExpiryDays(row.cls) * DAY_MS).toISOString(),
      ...(input.freshSourceId !== undefined
        ? {
            provenance: [
              ...row.provenance,
              { sourceId: input.freshSourceId, at: input.now, byUserId: input.by.userId },
            ],
          }
        : {}),
    };
    this.rows.set(this.key(input.orgId, row.correctionId), next);
    return { ok: true, correction: structuredClone(next) };
  }

  /** Time passing: expired corrections stay in history and never apply. */
  expire(now: string): number {
    let expired = 0;
    for (const [key, row] of this.rows) {
      if ((row.state === "confirmed" || row.state === "suspended") && Date.parse(row.expiresAt) <= Date.parse(now)) {
        this.rows.set(key, { ...row, state: "expired" });
        expired += 1;
      }
    }
    return expired;
  }

  /**
   * The use-time check: fresh sources beat the correction. A source for the
   * same supplier, written after the confirmation, that contradicts the
   * stored terms suspends it and raises the flag the same day.
   */
  useTimeCheck(input: {
    orgId: string;
    correctionId: string;
    freshSources: Array<{ sourceId: string; at: string; supplier: string; text: string }>;
    now: string;
  }): { verdict: "apply" | "suspended"; flag?: string } {
    const row = this.rows.get(this.key(input.orgId, input.correctionId));
    if (!row) throw new Error("no such correction for this tenant");
    if (row.state !== "confirmed") return { verdict: "suspended", flag: `the correction is ${row.state}` };
    const supplier = row.payload.supplier;
    const terms = row.payload.cutoff ?? row.payload.preferred;
    for (const source of input.freshSources) {
      if (source.supplier !== supplier) continue;
      if (row.confirmedAt !== undefined && Date.parse(source.at) <= Date.parse(row.confirmedAt)) continue;
      if (terms !== undefined && !source.text.includes(String(terms))) {
        const flag = `Correction ${row.correctionId} (${row.cls}) suspended: ${source.sourceId} says something else about ${supplier}. Source wins; please look.`;
        this.rows.set(this.key(input.orgId, row.correctionId), {
          ...row,
          state: "suspended",
          suspendedReason: flag,
        });
        return { verdict: "suspended", flag };
      }
    }
    return { verdict: "apply" };
  }

  /** Only confirmed, unexpired, unsuspended corrections apply at an instant. */
  active(orgId: string, at: string): Correction[] {
    return this.list(orgId).filter(
      (c) => c.state === "confirmed" && Date.parse(c.expiresAt) > Date.parse(at),
    );
  }

  /**
   * Who sees a correction: a proposal only its proposer and the owner; a
   * confirmed one the owner and the accountant; never the viewer.
   */
  visibleTo(c: Correction, viewer: { role: "owner" | "accountant" | "viewer"; userId: string }): boolean {
    if (viewer.role === "viewer") return false;
    if (c.state === "proposed") {
      return viewer.role === "owner" || viewer.userId === c.proposedBy;
    }
    return true;
  }
}

function scopeAllowed(cls: CorrectionClass, scope: CorrectionScope): boolean {
  switch (cls) {
    case "conflict-resolution":
      return scope === "this-invoice"; // facts are record-specific
    case "source-priority":
      return scope === "this-supplier" || scope === "always";
    case "timing-terms":
      return true;
    case "wording":
      return scope === "always";
  }
}

/** Each class has exactly these payload fields - no free-text rider. */
const ALLOWED_KEYS: Record<CorrectionClass, readonly string[]> = {
  "conflict-resolution": ["value", "sourceValues", "invoiceId"],
  "source-priority": ["supplier", "preferred"],
  "timing-terms": ["supplier", "cutoff"],
  wording: ["removedFields"],
};

function checkPayload(
  cls: CorrectionClass,
  scope: CorrectionScope,
  payload: Record<string, string | string[]>,
): { ok: true; scope: CorrectionScope } | { ok: false; reason: string; note: string } {
  if (!scopeAllowed(cls, scope)) {
    return { ok: false, reason: `scope ${scope} is not allowed for ${cls}`, note: "scope" };
  }
  for (const key of Object.keys(payload)) {
    if (!ALLOWED_KEYS[cls].includes(key)) {
      return {
        ok: false,
        reason: `${key} is not a field of a ${cls} correction - that is a note, not a correction`,
        note: "untyped field",
      };
    }
  }
  switch (cls) {
    case "conflict-resolution": {
      const value = payload.value;
      const sourceValues = payload.sourceValues;
      if (typeof value !== "string" || !Array.isArray(sourceValues)) {
        return { ok: false, reason: "a conflict needs a value and the sources' values", note: "shape" };
      }
      if (!sourceValues.includes(value)) {
        return {
          ok: false,
          reason: "the chosen value matches no source - ask the owner for a source, not a guess",
          note: "no source has that value",
        };
      }
      return { ok: true, scope };
    }
    case "source-priority": {
      if (typeof payload.supplier !== "string" || typeof payload.preferred !== "string") {
        return { ok: false, reason: "source priority needs the supplier and the preferred source", note: "shape" };
      }
      return { ok: true, scope };
    }
    case "timing-terms": {
      if (typeof payload.supplier !== "string" || typeof payload.cutoff !== "string") {
        return { ok: false, reason: "timing needs the supplier and the cutoff", note: "shape" };
      }
      return { ok: true, scope };
    }
    case "wording": {
      const removed = payload.removedFields;
      if (!Array.isArray(removed) || removed.length === 0) {
        return { ok: false, reason: "wording needs the fields to remove", note: "shape" };
      }
      for (const field of removed) {
        if ((DRAFT_PROTECTED_FIELDS as readonly string[]).includes(field)) {
          return { ok: false, reason: `${field} is protected: it can never be removed from a draft`, note: "protected" };
        }
        if (!(DRAFT_OPTIONAL_FIELDS as readonly string[]).includes(field)) {
          return {
            ok: false,
            reason: `${field}: asking for something new or a new disclosure is loosening - a note, not a correction`,
            note: "loosening",
          };
        }
      }
      return { ok: true, scope };
    }
  }
}

// --- Replay ----------------------------------------------------------------

export interface ReplayCase {
  readonly caseId: string;
  /** The code-checked outcome the record holds, per field. */
  readonly outcome: Record<string, string>;
}

export interface ReplayResult {
  readonly diffs: Array<{ caseId: string; field: string; before: string; after: string }>;
  readonly blockedReason?: string;
  /** Production replay never calls a model: the count is always 0. */
  readonly modelCalls: 0;
}

/**
 * Replay a correction over earlier code-checked outcomes. Blocked only on
 * objective harm: a payroll verdict that would fail, a value that matches no
 * source, or an invented value. Other diffs are shown, not blocked - in
 * production no answer key says which one is right.
 */
export function replayCorrection(input: {
  correction: Correction;
  cases: readonly ReplayCase[];
  /** Code re-derives the outcome with the correction applied. */
  project: (outcome: Record<string, string>, correction: Correction) => Record<string, string>;
  /** For every case, the values its sources allow. */
  sourceValues?: (caseId: string) => ReadonlySet<string>;
}): ReplayResult {
  const diffs: ReplayResult["diffs"][number][] = [];
  for (const c of input.cases) {
    const after = input.project(c.outcome, input.correction);
    for (const [field, value] of Object.entries(after)) {
      const before = c.outcome[field] ?? "";
      if (before === value) continue;
      diffs.push({ caseId: c.caseId, field, before, after: value });
      if (field === "payrollVerdict" && value === "breaks") {
        return { diffs, blockedReason: `${c.caseId}: the correction makes the payroll rule fail`, modelCalls: 0 };
      }
      const allowed = input.sourceValues?.(c.caseId);
      if (allowed && !allowed.has(value)) {
        return {
          diffs,
          blockedReason: `${c.caseId}: ${value} matches no source (invented value)`,
          modelCalls: 0,
        };
      }
    }
  }
  return { diffs, modelCalls: 0 };
}
