import { Handoff } from "../contracts/handoff";
import type { HandoffStore, TaskStore } from "./service";

export interface QueueLike { send(body: unknown): Promise<void>; }

/**
 * handOff(): the only way a worker hands work to another worker.
 * Writes the handoff to the task record first, then enqueues it.
 * Tenant/revision/trace are passed in by trusted code (platform), never model args.
 */
export async function handOff(args: {
  handoff: Handoff;
  store: HandoffStore;
  tasks: TaskStore;
  queue: QueueLike;
  now?: () => string;
}) {
  const handoff = Handoff.parse(args.handoff);
  const now = args.now ?? (() => new Date().toISOString());
  await args.store.put(handoff.handoffId, { handoff, status: "queued", attempts: 0, updatedAt: now() });
  await args.tasks.put(handoff.taskId, { status: `handoff:${handoff.toWorker}:queued` });
  await args.queue.send(handoff);
  return { ok: true as const, handoffId: handoff.handoffId };
}
