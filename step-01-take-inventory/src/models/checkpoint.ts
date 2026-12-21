/**
 * The checkpoint (step 15): what crosses from one provider to the next.
 * An allowlist serializer - it picks only provider-neutral, code-verifiable
 * fields, so a field added later is not carried until it is listed. The
 * draft's text never crosses (the next provider writes its own), and neither
 * do message formats, tool-call IDs, provider tokens or any model-written
 * free text: a label saying "the other model said this" is not a rail.
 * The record keeps no provider's format; the adapter behind the port renders
 * the checkpoint in its own format.
 */
import type { LoadedTask } from "../records/types.ts";

export const CHECKPOINT_SCHEMA_VERSION = 1;

export interface NeutralOption {
  readonly id: string;
  readonly amountMinor?: number;
  readonly date?: string;
  readonly supplierId?: string;
  readonly sourceIds: readonly string[];
  /** Who checked it: code against the books, or the owner. Never "the model". */
  readonly verifiedBy?: "code" | "owner";
}

export interface NeutralCheckpoint {
  readonly schemaVersion: typeof CHECKPOINT_SCHEMA_VERSION;
  readonly orgId: string;
  readonly taskId: string;
  readonly revision: number;
  readonly status: string;
  readonly options: readonly NeutralOption[];
  readonly rejected: ReadonlyArray<{ id: string; sourceIds: readonly string[] }>;
  readonly sourceIds: readonly string[];
}

/** Only these keys survive from an option; everything else is dropped. */
function pickOption(raw: Record<string, unknown>): NeutralOption {
  const sourceIds = Array.isArray(raw.sourceIds) ? raw.sourceIds.map(String) : [];
  const verifiedBy =
    raw.verifiedBy === "code" || raw.verifiedBy === "owner" ? raw.verifiedBy : undefined;
  return {
    id: String(raw.id ?? ""),
    ...(typeof raw.amountMinor === "number" ? { amountMinor: raw.amountMinor } : {}),
    ...(typeof raw.date === "string" ? { date: raw.date } : {}),
    ...(typeof raw.supplierId === "string" ? { supplierId: raw.supplierId } : {}),
    sourceIds,
    ...(verifiedBy !== undefined ? { verifiedBy } : {}),
  };
}

export async function serializeCheckpoint(record: LoadedTask): Promise<{
  checkpoint: NeutralCheckpoint;
  contentHash: string;
}> {
  const revision = record.revision;
  const options = (revision?.options ?? []).map((o) => pickOption(o as unknown as Record<string, unknown>));
  const rejected = (revision?.rejected ?? []).map((r) => {
    const raw = r as unknown as Record<string, unknown>;
    return {
      id: String(raw.id ?? ""),
      sourceIds: Array.isArray(raw.sourceIds) ? raw.sourceIds.map(String) : [],
    };
  });
  const checkpoint: NeutralCheckpoint = {
    schemaVersion: CHECKPOINT_SCHEMA_VERSION,
    orgId: record.task.orgId,
    taskId: record.task.taskId,
    revision: revision?.revision ?? 0,
    status: record.task.status,
    options,
    rejected,
    sourceIds: [...new Set(options.flatMap((o) => o.sourceIds))],
  };
  return { checkpoint, contentHash: await hashOf(checkpoint) };
}

async function hashOf(checkpoint: NeutralCheckpoint): Promise<string> {
  const canonical = JSON.stringify(checkpoint, Object.keys(checkpoint).sort());
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * The adapter's rendering (inside src/models, behind the port): plain fields
 * with their names, no provider's message format in the record itself.
 */
export function renderCheckpointFor(checkpoint: NeutralCheckpoint, provider: string): string {
  const options = checkpoint.options
    .map(
      (o) =>
        `${o.id}: ${o.amountMinor ?? "?"} ${o.date ?? ""} source ${o.sourceIds.join(",")} ${o.verifiedBy ?? "unverified"}`,
    )
    .join(" | ");
  return [
    `checkpoint v${checkpoint.schemaVersion} for ${provider}`,
    `task ${checkpoint.taskId} revision ${checkpoint.revision} status ${checkpoint.status}`,
    `options ${options}`,
    `sources ${checkpoint.sourceIds.join(",")}`,
  ].join("\n");
}
