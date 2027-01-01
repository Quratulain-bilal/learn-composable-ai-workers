import { DurableObject } from "cloudflare:workers";
import type { HandoffRecord, HandoffStore, TaskRecord, TaskStore } from "./service";

type State = { handoffs: Record<string, HandoffRecord>; tasks: Record<string, TaskRecord> };

export class HandoffStoreDO extends DurableObject {
  private state: State = { handoffs: {}, tasks: {} };
  private loaded = false;

  private async load() {
    if (this.loaded) return;
    const stored = await this.ctx.storage.get<State>("state");
    if (stored) this.state = stored;
    this.loaded = true;
  }
  private async save() { await this.ctx.storage.put("state", this.state); }

  async getHandoff(id: string): Promise<HandoffRecord | null> {
    await this.load();
    return this.state.handoffs[id] ?? null;
  }
  async putHandoff(id: string, rec: HandoffRecord): Promise<void> {
    await this.load();
    this.state.handoffs[id] = rec;
    await this.save();
  }
  async listByTask(taskId: string): Promise<HandoffRecord[]> {
    await this.load();
    return Object.values(this.state.handoffs).filter((r) => r.handoff.taskId === taskId);
  }
  async getTask(taskId: string): Promise<TaskRecord | null> {
    await this.load();
    return this.state.tasks[taskId] ?? null;
  }
  async putTask(taskId: string, patch: Partial<TaskRecord>): Promise<void> {
    await this.load();
    const cur = this.state.tasks[taskId] ?? { taskId, orgId: "", recordRevision: "", ownerWorker: "" };
    this.state.tasks[taskId] = { ...cur, ...patch, taskId };
    await this.save();
  }
  async seedTask(rec: TaskRecord): Promise<void> {
    await this.load();
    this.state.tasks[rec.taskId] = rec;
    await this.save();
  }
}

export class DurableHandoffStore implements HandoffStore {
  constructor(private readonly stub: DurableObjectStub<HandoffStoreDO>) {}
  get(id: string) { return this.stub.getHandoff(id); }
  put(id: string, rec: HandoffRecord) { return this.stub.putHandoff(id, rec); }
  listByTask(taskId: string) { return this.stub.listByTask(taskId); }
}

export class DurableTaskStore implements TaskStore {
  constructor(private readonly stub: DurableObjectStub<HandoffStoreDO>) {}
  get(taskId: string) { return this.stub.getTask(taskId); }
  async put(taskId: string, patch: Partial<TaskRecord>) { await this.stub.putTask(taskId, patch); }
  seed(rec: TaskRecord) { return this.stub.seedTask(rec); }
}
