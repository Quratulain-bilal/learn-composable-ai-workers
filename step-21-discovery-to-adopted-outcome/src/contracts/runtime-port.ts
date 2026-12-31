/**
 * The runtime port (step 12).
 *
 * Every runtime adapter implements this interface. The rest of the worker
 * starts/sleeps/wakes/cancels runs only through this port and never imports a
 * runtime package directly.
 *
 * Sleep rule: before sleeping, the adapter writes what the run is waiting for
 * onto the task record (business record). Wake is by run/task id and event,
 * so a restart (08:15) and a later event (08:30) resume the same logical task.
 */
import { z } from "zod";
import type { RoleManifest } from "./role-manifest";

export const RuntimeCapabilities = z.object({
  sleep: z.boolean(),                 // can hold a run asleep durably
  resume: z.boolean(),                // can resume from task record / prior state
  holdBetweenCalls: z.boolean(),      // can keep live state between calls
  cancel: z.boolean(),
  streamEvents: z.boolean(),
  nonClaudeModels: z.boolean(),
});
export type RuntimeCapabilities = z.infer<typeof RuntimeCapabilities>;

export const RunStatus = z.enum([
  "running",
  "sleeping",
  "completed",
  "failed",
  "cancelled",
  "budget_stopped",
]);
export type RunStatus = z.infer<typeof RunStatus>;

export const RunHandle = z.object({
  runId: z.string().min(1),
  taskId: z.string().min(1),
  tenant: z.string().min(1),
  runtime: z.string().min(1),
  status: RunStatus,
});
export type RunHandle = z.infer<typeof RunHandle>;

export type WaitingFor = {
  kind: "approval" | "event" | "timer" | "human";
  ref?: string;
  detail?: string;
};

export type StartRunInput = {
  runId: string;
  taskId: string;
  tenant: string;
  manifest: RoleManifest;
  input: unknown;
  /** Budget limit in USD/cents units as decided by caller; adapter enforces. */
  budgetLimitUsd?: number;
};

export type WakeInput = {
  runId: string;
  taskId: string;
  tenant: string;
  event: unknown;
  /** Task record state persisted before sleep (source of truth on restart). */
  taskRecord?: Record<string, unknown> | null;
};

export type RuntimeEvent = {
  at: string;
  kind: "started" | "slept" | "woken" | "completed" | "failed" | "cancelled" | "budget_stopped" | "trace";
  runId: string;
  taskId: string;
  tenant: string;
  runtime: string;
  detail?: Record<string, unknown>;
};

export interface RuntimeAdapter {
  readonly name: string;
  readonly capabilities: RuntimeCapabilities;
  /** Refuse a manifest that asks for a capability this runtime does not have. */
  assertManifest(manifest: RoleManifest): void;
  start(input: StartRunInput): Promise<RunHandle>;
  /** Sleep: adapter writes waitingFor to task record before returning. */
  sleep(runId: string, waitingFor: WaitingFor): Promise<RunHandle>;
  wake(input: WakeInput): Promise<RunHandle>;
  cancel(runId: string, reason: string): Promise<RunHandle>;
  status(runId: string): Promise<RunHandle | null>;
  events(runId: string): Promise<readonly RuntimeEvent[]>;
}

export function manifestNeeds(manifest: RoleManifest): (keyof RuntimeCapabilities)[] {
  // Minimal declaration: runtime must at least resume/cancel/streamEvents; sleep only if asked.
  const needs: (keyof RuntimeCapabilities)[] = ["resume", "cancel", "streamEvents"];
  // Convention: manifest.metadata?.needsSleep etc. If absent, no sleep required.
  const meta = (manifest as unknown as { metadata?: Record<string, unknown> }).metadata ?? {};
  if (meta.needsSleep === true) needs.push("sleep");
  if (meta.needsHoldBetweenCalls === true) needs.push("holdBetweenCalls");
  if (meta.needsNonClaudeModels === true) needs.push("nonClaudeModels");
  return needs;
}

export function assertCapabilities(name: string, caps: RuntimeCapabilities, manifest: RoleManifest): void {
  for (const need of manifestNeeds(manifest)) {
    if (!caps[need]) {
      throw new Error(`runtime ${name} lacks capability ${need} required by manifest ${manifest.worker}@${manifest.version}`);
    }
  }
}

