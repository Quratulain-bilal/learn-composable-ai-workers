import { isAlreadyExists } from "./process-id";

export interface WorkflowInstanceRef {
  id: string;
  status: "queued" | "running" | "paused" | "errored" | "terminated" | "complete" | "waiting" | "unknown";
}

export interface WorkflowStarter {
  create(
    id: string,
    params?: Record<string, unknown>,
  ): Promise<WorkflowInstanceRef>;
  get(id: string): Promise<WorkflowInstanceRef>;
}

export interface StartOnceResult {
  instance: WorkflowInstanceRef;
  created: boolean;
}

/**
 * Start a Workflow instance exactly once for a stable id (34.5).
 *
 * If create() reports the instance already exists (tool replay after a crash,
 * or a concurrent start), fetch the existing instance instead of starting a
 * second one. Any other error is rethrown — the door never blindly retries.
 */
export async function startOnce(
  starter: WorkflowStarter,
  instanceId: string,
  params?: Record<string, unknown>,
): Promise<StartOnceResult> {
  try {
    const instance = await starter.create(instanceId, params);
    return { instance, created: true };
  } catch (err) {
    if (!isAlreadyExists(err)) throw err;
    const instance = await starter.get(instanceId);
    return { instance, created: false };
  }
}
