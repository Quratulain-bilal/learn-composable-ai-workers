import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import type { Handoff } from "../contracts/handoff";

export type HandoffWorkflowParams = {
  handoff: Handoff;
  waitForResultMs?: number;
};

export type HandoffResultEvent = {
  handoffId: string;
  ok: boolean;
};

/**
 * Workflow for a handoff where the sender waits for the other worker's answer.
 * Uses waitForEvent with timeout. On timeout the caller records needs-human.
 */
export class HandoffWorkflow extends WorkflowEntrypoint<unknown, HandoffWorkflowParams> {
  override async run(event: WorkflowEvent<HandoffWorkflowParams>, step: WorkflowStep) {
    const { handoff } = event.payload;
    await step.do("record-handoff-sent", async () => ({ handoffId: handoff.handoffId, status: "queued" as const }));

    const timeoutSeconds = Math.max(1, Math.floor((event.payload.waitForResultMs ?? 60000) / 1000));
    const waited = await step.waitForEvent<HandoffResultEvent>("await-handoff-result", {
      type: `handoff.result.${handoff.handoffId}`,
      timeout: `${timeoutSeconds} seconds`,
    } as any).catch(() => null);

    if (!waited) {
      return await step.do("handoff-timeout", async () => ({ handoffId: handoff.handoffId, status: "timed_out" as const, needsHuman: true }));
    }
    return await step.do("handoff-completed", async () => ({ handoffId: handoff.handoffId, status: "completed" as const, ok: waited.payload.ok }));
  }
}
