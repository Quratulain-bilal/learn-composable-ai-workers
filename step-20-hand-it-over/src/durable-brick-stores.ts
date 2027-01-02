import type { Handoff } from "./contracts/handoff";
import {
  MemoryHandoffStore,
  MemoryTaskStore,
  type HandoffRecord,
  type HandoffStore,
  type TaskRecord,
  type TaskStore,
} from "./handoffs/service";

type DoNamespaceLike = {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
};

function stubFor(env: Record<string, unknown> = {}) {
  const ns = env.COORDINATOR as DoNamespaceLike | undefined;
  if (!ns || typeof ns.idFromName !== "function") return null;
  return ns.get(ns.idFromName("brick-durable-store"));
}

async function doGet<T>(stub: NonNullable<ReturnType<typeof stubFor>>, key: string): Promise<T | null> {
  const res = await stub.fetch(`https://brick-store/kv?key=${encodeURIComponent(key)}`);
  if (!res.ok) return null;
  const data = (await res.json()) as { value: T | null };
  return data.value ?? null;
}

async function doPut(stub: NonNullable<ReturnType<typeof stubFor>>, key: string, value: unknown): Promise<void> {
  await stub.fetch(`https://brick-store/kv?key=${encodeURIComponent(key)}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ value }),
  });
}

async function doList<T>(stub: NonNullable<ReturnType<typeof stubFor>>, prefix: string): Promise<T[]> {
  const res = await stub.fetch(`https://brick-store/kv-list?prefix=${encodeURIComponent(prefix)}`);
  if (!res.ok) return [];
  const data = (await res.json()) as { values?: T[] };
  return data.values ?? [];
}

export class DurableHandoffStore implements HandoffStore {
  constructor(private readonly stub: NonNullable<ReturnType<typeof stubFor>>) {}
  async get(id: string): Promise<HandoffRecord | null> {
    return doGet<HandoffRecord>(this.stub, `handoff:${id}`);
  }
  async put(id: string, rec: HandoffRecord): Promise<void> {
    await doPut(this.stub, `handoff:${id}`, rec);
  }
  async listByTask(taskId: string): Promise<HandoffRecord[]> {
    const all = await doList<HandoffRecord>(this.stub, "handoff:");
    return all.filter((r) => r?.handoff?.taskId === taskId);
  }
}

export type ChecklistEntry = {
  handoffId: string;
  kind: string;
  fromWorker: string;
  toWorker: string;
  recordRevision: string;
  input: Record<string, unknown>;
  completedAt: string;
};

export type ExtendedTaskRecord = TaskRecord & {
  closeChecklist?: ChecklistEntry[];
  updatedAt?: string;
};

export class DurableHandoffTaskStore implements TaskStore {
  constructor(private readonly stub: NonNullable<ReturnType<typeof stubFor>>) {}
  async get(taskId: string): Promise<ExtendedTaskRecord | null> {
    return doGet<ExtendedTaskRecord>(this.stub, `handoff-task:${taskId}`);
  }
  async put(taskId: string, patch: Partial<ExtendedTaskRecord>): Promise<void> {
    const cur = (await this.get(taskId)) ?? {
      taskId,
      orgId: "",
      recordRevision: "",
      ownerWorker: "",
      closeChecklist: [],
    };
    await doPut(this.stub, `handoff-task:${taskId}`, { ...cur, ...patch });
  }
}

const fallbackHandoffStore = new MemoryHandoffStore();
const fallbackTaskStore = new MemoryTaskStore();

/** Returns Durable Object-backed stores in production (`HANDOFF_STORE` or `COORDINATOR`), or shared memory fallback in unit tests. */
export async function handoffStoresFor(
  env: Record<string, unknown> = {},
  orgId = "global",
): Promise<{
  store: HandoffStore;
  tasks: TaskStore;
  durable: boolean;
}> {
  const handoffNs = env.HANDOFF_STORE as DoNamespaceLike | undefined;
  if (handoffNs && typeof handoffNs.idFromName === "function") {
    try {
      const mod = await import("./handoffs/store-do");
      const stub = handoffNs.get(handoffNs.idFromName(orgId)) as never;
      return {
        store: new mod.DurableHandoffStore(stub),
        tasks: new mod.DurableTaskStore(stub),
        durable: true,
      };
    } catch {
      // fall through to COORDINATOR DO SQLite store
    }
  }
  const stub = stubFor(env);
  if (stub) {
    return {
      store: new DurableHandoffStore(stub),
      tasks: new DurableHandoffTaskStore(stub),
      durable: true,
    };
  }
  return { store: fallbackHandoffStore, tasks: fallbackTaskStore, durable: false };
}

/**
 * Real handoff receiver execution: updates the task's close checklist, transfers
 * `ownerWorker` to `h.toWorker`, records revision & timestamp, and persists to
 * the task store (no hardcoded `{ checklist_updated: true }` stub).
 */
export async function executeRealHandoff(
  h: Handoff,
  tasks: TaskStore,
  now: () => string = () => new Date().toISOString(),
): Promise<{ ok: boolean; result: Record<string, unknown> }> {
  const existing = ((await tasks.get(h.taskId)) as ExtendedTaskRecord | null) ?? null;
  const priorList = Array.isArray(existing?.closeChecklist) ? existing!.closeChecklist! : [];
  const completedAt = now();
  const entry: ChecklistEntry = {
    handoffId: h.handoffId,
    kind: h.kind,
    fromWorker: h.fromWorker,
    toWorker: h.toWorker,
    recordRevision: h.recordRevision,
    input: (h.input ?? {}) as Record<string, unknown>,
    completedAt,
  };
  const alreadyRecorded = priorList.some((item) => item.handoffId === h.handoffId);
  const nextList = alreadyRecorded ? priorList : [...priorList, entry];
  await (tasks as DurableHandoffTaskStore).put(h.taskId, {
    taskId: h.taskId,
    orgId: existing?.orgId || h.tenant.orgId,
    recordRevision: h.recordRevision,
    ownerWorker: h.toWorker,
    status: `handoff:${h.toWorker}:completed`,
    closeChecklist: nextList,
    updatedAt: completedAt,
  });
  return {
    ok: true,
    result: {
      taskId: h.taskId,
      ownerWorker: h.toWorker,
      recordRevision: h.recordRevision,
      checklistCount: nextList.length,
      latestItem: entry,
    },
  };
}

export type PersistedPartnerState = {
  seen: string[];
  dailyCount: Record<string, number>;
};

export async function loadDurablePartnerState(
  env: Record<string, unknown> = {},
): Promise<PersistedPartnerState | null> {
  const stub = stubFor(env);
  if (!stub) return null;
  return doGet<PersistedPartnerState>(stub, "partner:a2a-state");
}

export async function saveDurablePartnerState(
  env: Record<string, unknown> = {},
  state: PersistedPartnerState,
): Promise<void> {
  const stub = stubFor(env);
  if (!stub) return;
  await doPut(stub, "partner:a2a-state", state);
}


export async function claimDurablePartnerMessage(
  env: Record<string, unknown> = {},
  input: { messageId: string; companyId: string; limit: number; day: string },
): Promise<{ ok: boolean; reason?: string } | null> {
  const stub = stubFor(env);
  if (!stub) return null;
  const res = await stub.fetch("https://brick-store/kv-claim-a2a", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) return null;
  return (await res.json()) as { ok: boolean; reason?: string };
}
