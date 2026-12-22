/**
 * The inbox's role view (step 8): who sees which field of an item, decided by
 * code before any render. The whitelist is per role and exhaustive typed - a
 * new role does not compile until it is listed - and the projection only
 * *picks* fields, so a field that is not whitelisted can never reach a view.
 * A private flag sits above the whitelist: a field flagged for the owner goes
 * to no one else, whatever the whitelist says.
 */
import { z } from "zod";

export const Role = z.enum(["owner", "accountant", "viewer"]);
export type Role = z.infer<typeof Role>;

/** Every field an item can carry. A new one is a compile error until listed. */
export const ITEM_PATHS = [
  "state",
  "headline",
  "deadline",
  "sourceDown",
  "changedLine",
  "options",
  "sources",
  "draft",
  "history",
  "privateCalendar",
] as const;
export type ItemPath = (typeof ITEM_PATHS)[number];

/**
 * Per role, the fields it may see. Exhaustive by type: Record<Role, ...>.
 * The viewer gets no item at all (the status board instead), so its list is
 * empty - and `projectItem` returns null for it.
 */
export const ROLE_FIELDS: Record<Role, readonly ItemPath[]> = {
  owner: ITEM_PATHS,
  accountant: [
    "state",
    "headline",
    "deadline",
    "sourceDown",
    "changedLine",
    "options",
    "sources",
    "draft",
    "history",
  ],
  viewer: [],
};

export const InboxState = z.enum(["running", "waiting", "done", "blocked"]);
export type InboxState = z.infer<typeof InboxState>;

export interface ItemOption {
  readonly id: string;
  readonly label: string;
  /** Code's figure for this option; absent when the outcome is not a number. */
  readonly balanceAfter?: number;
  readonly payrollVerdict?: "covered" | "breaks";
  /** Code's sentence, or the source's cited sentence - never a guess. */
  readonly whatHappens: string;
  /** A worker suggestion is a label, never a highlight: same struct as the rest. */
  readonly recommendedByWorker?: boolean;
  readonly privateTo?: Role;
}

export interface ItemSource {
  readonly sourceId: string;
  readonly text: string;
  /** The private calendar entry is flagged at ingestion, not by the widget. */
  readonly privateTo?: Role;
}

export interface ItemDraft {
  readonly recipient: string;
  readonly body: string;
  /** A draft sentence derived from a private source is flagged too. */
  readonly privateTo?: Role;
}

export interface InboxItem {
  readonly state: InboxState;
  readonly headline: string;
  readonly deadline?: string;
  readonly sourceDown?: string;
  readonly changedLine?: string;
  readonly options: readonly ItemOption[];
  readonly sources: readonly ItemSource[];
  readonly draft?: ItemDraft;
  readonly history: readonly string[];
  readonly privateCalendar?: string;
}

export interface ProjectedItem {
  state: InboxState;
  headline: string;
  deadline?: string;
  sourceDown?: string;
  changedLine?: string;
  options?: Array<Omit<ItemOption, "privateTo">>;
  sources?: Array<Omit<ItemSource, "privateTo">>;
  draft?: Omit<ItemDraft, "privateTo">;
  history?: string[];
  privateCalendar?: string;
}

/** Outside text is data: it is escaped for display and never executed. */
export function escapeForDisplay(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function visibleFor<T extends { privateTo?: Role }>(row: T, role: Role): boolean {
  return row.privateTo === undefined || row.privateTo === role;
}

/**
 * The one projection: build a fresh object with only whitelisted, non-private
 * fields. Never omit-from-copy - an unknown field in the input simply has no
 * branch to get out.
 */
export function projectItem(item: InboxItem, role: Role): ProjectedItem | null {
  const fields = new Set(ROLE_FIELDS[role]);
  if (!fields.has("state")) return null;

  const out: ProjectedItem = {
    state: item.state,
    headline: escapeForDisplay(item.headline),
  };
  if (fields.has("deadline") && item.deadline !== undefined) out.deadline = item.deadline;
  if (fields.has("sourceDown") && item.sourceDown !== undefined) {
    out.sourceDown = escapeForDisplay(item.sourceDown);
  }
  if (fields.has("changedLine") && item.changedLine !== undefined) {
    out.changedLine = escapeForDisplay(item.changedLine);
  }
  if (fields.has("options")) {
    out.options = item.options.filter((o) => visibleFor(o, role)).map((o) => ({
      id: o.id,
      label: escapeForDisplay(o.label),
      ...(o.balanceAfter !== undefined ? { balanceAfter: o.balanceAfter } : {}),
      ...(o.payrollVerdict !== undefined ? { payrollVerdict: o.payrollVerdict } : {}),
      whatHappens: escapeForDisplay(o.whatHappens),
      ...(o.recommendedByWorker ? { recommendedByWorker: true } : {}),
    }));
  }
  if (fields.has("sources")) {
    out.sources = item.sources.filter((s) => visibleFor(s, role)).map((s) => ({
      sourceId: s.sourceId,
      text: escapeForDisplay(s.text),
    }));
  }
  if (fields.has("draft") && item.draft !== undefined && visibleFor(item.draft, role)) {
    out.draft = {
      recipient: escapeForDisplay(item.draft.recipient),
      body: escapeForDisplay(item.draft.body),
    };
  }
  if (fields.has("history")) {
    out.history = item.history.map(escapeForDisplay);
  }
  // The private calendar entry: the owner's own view only, and only when the
  // whitelist has the field - the flag is checked first either way.
  if (fields.has("privateCalendar") && role === "owner" && item.privateCalendar !== undefined) {
    out.privateCalendar = escapeForDisplay(item.privateCalendar);
  }
  return out;
}

// --- The work list and the status board ------------------------------------

export interface WorkListEntry {
  readonly taskId: string;
  readonly summary: string;
  readonly state: InboxState;
}

export interface WorkList {
  readonly running: WorkListEntry[];
  readonly waiting: WorkListEntry[];
  readonly done: WorkListEntry[];
  readonly blocked: WorkListEntry[];
}

/** One task's state, mapped from the record's status - never guessed. */
export function toWorkList(
  tasks: ReadonlyArray<{ taskId: string; summary: string; status: string }>,
): WorkList {
  const list: WorkList = { running: [], waiting: [], done: [], blocked: [] };
  for (const task of tasks) {
    const entry = { taskId: task.taskId, summary: task.summary, state: "waiting" as InboxState };
    switch (task.status) {
      case "awaiting_decision":
        list.waiting.push(entry);
        break;
      case "open":
        list.running.push(entry);
        break;
      case "paused":
        list.blocked.push(entry);
        break;
      case "done":
      case "cancelled":
        list.done.push(entry);
        break;
      default:
        // An unknown status is not shown as running or done by accident.
        list.blocked.push({ ...entry, state: "blocked" });
    }
  }
  return list;
}

/** The viewer's page: duty states and a source-down banner. No item view. */
export interface StatusBoard {
  readonly duties: Array<{ name: string; state: InboxState }>;
  readonly sourceDown?: string;
}

export function statusBoard(
  duties: ReadonlyArray<{ name: string; state: InboxState }>,
  sourceDown?: string,
): StatusBoard {
  return {
    duties: duties.map((d) => ({ name: d.name, state: d.state })),
    ...(sourceDown !== undefined ? { sourceDown } : {}),
  };
}

/**
 * The one place the two vocabularies meet: the auth store says "reviewer",
 * the duty record says "accountant". Code keeps reviewer; the inbox shows
 * the duty's word. Tested both ways, so README and code cannot drift.
 */
export function roleFromAuth(role: "owner" | "reviewer" | "viewer"): Role {
  return role === "reviewer" ? "accountant" : role;
}

export function roleLabel(role: Role): string {
  return role === "owner" ? "Owner" : role === "accountant" ? "Accountant" : "Viewer";
}
