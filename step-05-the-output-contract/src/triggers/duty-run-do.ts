/**
 * The duty run that waits (step 6): a run that needs an approval stops on
 * an alarm instead of a timer, so the Durable Object sleeps between the ask
 * and the answer. The approval (or the alarm) resumes it; nothing holds the
 * object in memory while it waits.
 */
import { DurableObject } from "cloudflare:workers";
import { z } from "zod";

/** The one wait a run may have open at a time, keyed by its action key. */
export const PendingWait = z.strictObject({
  actionKey: z.string().min(1),
  taskId: z.string().min(1),
  revision: z.number().int().min(1),
  requestedAt: z.string().min(1),
  /** The instant the alarm fires if no approval arrives first. */
  wakesAt: z.string().min(1),
  state: z.enum(["waiting", "resumed", "timedOut"]),
  resumedAt: z.string().optional(),
});
export type PendingWait = z.infer<typeof PendingWait>;

export interface WaitResult {
  readonly state: "waiting" | "resumed" | "timedOut";
  readonly wakesAt: string;
  readonly resumedAt?: string;
}

/**
 * One per duty run. The id comes from the tenant envelope the caller
 * already resolved, never from tool input.
 */
export class DutyRunDO extends DurableObject<Record<string, never>> {
  static idFor(orgId: string, dutyId: string, runId: string): string {
    return `run:${orgId}:${dutyId}:${runId}`;
  }

  /** Stop and sleep until `wakesAt` (24 simulated hours in the tests). */
  async requestWait(input: {
    actionKey: string;
    taskId: string;
    revision: number;
    now: string;
    waitMs: number;
  }): Promise<WaitResult> {
    const nowMs = Date.parse(input.now);
    if (Number.isNaN(nowMs)) throw new Error(`not a time: ${input.now}`);
    const wakesAt = new Date(nowMs + input.waitMs).toISOString();
    const wait: PendingWait = {
      actionKey: input.actionKey,
      taskId: input.taskId,
      revision: input.revision,
      requestedAt: input.now,
      wakesAt,
      state: "waiting",
    };
    await this.ctx.storage.put("wait", wait);
    // The alarm IS the sleep: the object has nothing else to do until then.
    await this.ctx.storage.setAlarm(Date.parse(wakesAt));
    return { state: "waiting", wakesAt };
  }

  /**
   * The approval arrives: the run resumes now and the alarm is cancelled,
   * so the object never wakes for a decision it already has.
   */
  async grant(input: { actionKey: string; now: string }): Promise<WaitResult> {
    const wait = await this.ctx.storage.get<PendingWait>("wait");
    if (!wait || wait.actionKey !== input.actionKey || wait.state !== "waiting") {
      throw new Error("no waiting run for that action key");
    }
    const resumed: PendingWait = { ...wait, state: "resumed", resumedAt: input.now };
    await this.ctx.storage.put("wait", resumed);
    await this.ctx.storage.deleteAlarm();
    return { state: "resumed", wakesAt: resumed.wakesAt, resumedAt: input.now };
  }

  /** The alarm fired first: the wait ends as timed out, not as a resume. */
  override async alarm(): Promise<void> {
    const wait = await this.ctx.storage.get<PendingWait>("wait");
    if (!wait || wait.state !== "waiting") return;
    await this.ctx.storage.put("wait", {
      ...wait,
      state: "timedOut",
      resumedAt: new Date().toISOString(),
    });
  }

  async status(): Promise<WaitResult | null> {
    const wait = await this.ctx.storage.get<PendingWait>("wait");
    if (!wait) return null;
    return {
      state: wait.state,
      wakesAt: wait.wakesAt,
      ...(wait.resumedAt !== undefined ? { resumedAt: wait.resumedAt } : {}),
    };
  }
}
