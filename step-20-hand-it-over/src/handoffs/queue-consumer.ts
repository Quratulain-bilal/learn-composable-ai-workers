import { parseHandoff } from "../contracts/handoff";
import { HandoffService, type HandoffStore, type TaskStore, type AuthorizeFn, type ReceiverFn } from "./service";

export type HandoffQueueMessage = unknown;

export async function handleHandoffQueueBatch(
  batch: { messages: Array<{ body: unknown; ack: () => void; retry: () => void }> },
  deps: {
    store: HandoffStore;
    tasks: TaskStore;
    authorize: AuthorizeFn;
    expectedOrgId: (tenantOrgId: string) => string;
    currentRevision: (taskId: string) => Promise<string | null>;
    execute: ReceiverFn;
    deadLetterAfter?: number;
  },
) {
  const svc = new HandoffService(deps.store, deps.tasks, deps.authorize);
  for (const msg of batch.messages) {
    const parsed = parseHandoff(msg.body);
    if (!parsed.success) { msg.ack(); continue; } // bad envelope/schema -> drop (would go DLQ in real config)
    const handoff = parsed.data;
    try {
      const rec = await svc.receive(handoff, {
        expectedOrgId: deps.expectedOrgId(handoff.tenant.orgId),
        receiverWorker: handoff.toWorker,
        currentRevision: deps.currentRevision,
        execute: deps.execute,
        deadLetterAfter: deps.deadLetterAfter,
      });
      if (rec.status === "queued") msg.retry();
      else msg.ack();
    } catch {
      msg.retry();
    }
  }
}
