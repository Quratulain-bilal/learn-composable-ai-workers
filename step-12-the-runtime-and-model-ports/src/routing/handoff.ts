/**
 * The handoff record (step 16): classifier to drafter, minimal and neutral.
 * An allowlist - only IDs and code-verified values cross; the classifier's
 * free text (reason, summary) does not, because in the drafter's context it
 * would be model-written text, an injection route. The drafter reads the
 * sources again from their IDs.
 */
import type { TaskClass } from "./class.ts";

export const HANDOFF_SCHEMA_VERSION = 1;

export interface VerifiedValue {
  readonly field: string;
  readonly value: string;
  readonly sourceId: string;
}

export interface HandoffRecord {
  readonly schemaVersion: typeof HANDOFF_SCHEMA_VERSION;
  readonly taskId: string;
  readonly revision: number;
  readonly dutyId: string;
  readonly class: TaskClass;
  readonly sourceIds: readonly string[];
  readonly verifiedValues: readonly VerifiedValue[];
  readonly contentHash: string;
}

function pickVerified(raw: Record<string, unknown>): VerifiedValue {
  return {
    field: String(raw.field ?? ""),
    value: String(raw.value ?? ""),
    sourceId: String(raw.sourceId ?? ""),
  };
}

/**
 * Only the listed fields survive. Anything a classifier adds later - a
 * summary, a reason, a "confidence note" - has no branch to get out.
 */
export async function makeHandoff(
  input: {
    taskId: string;
    revision: number;
    dutyId: string;
    class: TaskClass;
    sourceIds: readonly string[];
    verifiedValues: ReadonlyArray<Record<string, unknown>>;
  } & Record<string, unknown>,
): Promise<HandoffRecord> {
  const base: Omit<HandoffRecord, "contentHash"> = {
    schemaVersion: HANDOFF_SCHEMA_VERSION,
    taskId: input.taskId,
    revision: input.revision,
    dutyId: input.dutyId,
    class: input.class,
    sourceIds: input.sourceIds.map(String),
    verifiedValues: input.verifiedValues.map(pickVerified),
  };
  return { ...base, contentHash: await hashOf(base) };
}

async function hashOf(value: object): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(value, Object.keys(value).sort())),
  );
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
