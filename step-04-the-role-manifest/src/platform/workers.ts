/**
 * Control plane: versioned worker definitions, their lifecycle, and
 * assignments routed to an active worker and charged to one worker and one
 * company. One company's assignment never shares an instance or memory with
 * another company's.
 */

export type WorkerStatus = "active" | "suspended" | "retired";

export interface WorkerDefinition {
  id: string;
  instructions: string;
  tools: string[];
}

export interface WorkerVersion {
  version: number;
  definition: WorkerDefinition;
  registeredAt: string;
}

export interface WorkerRecord {
  id: string;
  status: WorkerStatus;
  versions: WorkerVersion[];
}

export class WorkerRegistry {
  private readonly records = new Map<string, WorkerRecord>();

  /** Add a new version. A new worker starts active; a retired one stays retired. */
  register(definition: WorkerDefinition): WorkerVersion {
    let record = this.records.get(definition.id);
    if (!record) {
      record = { id: definition.id, status: "active", versions: [] };
      this.records.set(definition.id, record);
    }
    const version: WorkerVersion = {
      version: record.versions.length + 1,
      definition: { ...definition, tools: [...definition.tools] },
      registeredAt: new Date().toISOString(),
    };
    record.versions.push(version);
    return version;
  }

  get(id: string): WorkerRecord {
    const r = this.records.get(id);
    if (!r) throw new Error(`unknown worker: ${id}`);
    return r;
  }

  current(id: string): WorkerVersion {
    const versions = this.get(id).versions;
    return versions[versions.length - 1]!;
  }

  suspend(id: string): void {
    const r = this.get(id);
    if (r.status !== "active") throw new Error(`worker ${id} is ${r.status}, cannot suspend`);
    r.status = "suspended";
  }

  resume(id: string): void {
    const r = this.get(id);
    if (r.status !== "suspended") throw new Error(`worker ${id} is ${r.status}, cannot resume`);
    r.status = "active";
  }

  /** Retire is final: a retired worker is never resumed. */
  retire(id: string): void {
    const r = this.get(id);
    r.status = "retired";
  }

  canTakeWork(id: string): boolean {
    return this.get(id).status === "active";
  }
}

export interface Assignment {
  companyId: string;
  workerId: string;
  workerVersion: number;
  activity: string;
  correlationId: string;
}

export interface PlatformUsage {
  companyId: string;
  workerId: string;
  workerVersion: number;
  activity: string;
  correlationId: string;
  at: string;
}

export interface PlatformUsageStore {
  record(usage: PlatformUsage): Promise<void>;
  listAll(): Promise<PlatformUsage[]>;
}

export class MemoryPlatformUsage implements PlatformUsageStore {
  private readonly rows: PlatformUsage[] = [];
  async record(usage: PlatformUsage): Promise<void> {
    this.rows.push({ ...usage });
  }
  async listAll(): Promise<PlatformUsage[]> {
    return this.rows.map((r) => ({ ...r }));
  }
  async listForCompany(companyId: string): Promise<PlatformUsage[]> {
    return this.rows.filter((r) => r.companyId === companyId).map((r) => ({ ...r }));
  }
}

export class AssignmentRouter {
  private readonly registry: WorkerRegistry;
  private readonly usage: PlatformUsageStore;
  /** Per-company worker instances; memory is never shared across companies. */
  private readonly instances = new Map<string, { companyId: string; memory: string[] }>();

  constructor(registry: WorkerRegistry, usage: PlatformUsageStore) {
    this.registry = registry;
    this.usage = usage;
  }

  async assign(companyId: string, workerId: string, activity: string): Promise<Assignment> {
    const record = this.registry.get(workerId);
    if (record.status !== "active") {
      throw new Error(`worker ${workerId} is ${record.status}; no assignment`);
    }
    const version = this.registry.current(workerId);
    const assignment: Assignment = {
      companyId,
      workerId,
      workerVersion: version.version,
      activity,
      correlationId: crypto.randomUUID(),
    };
    const key = `${companyId}:${workerId}`;
    let instance = this.instances.get(key);
    if (!instance) {
      instance = { companyId, memory: [] };
      this.instances.set(key, instance);
    }
    instance.memory.push(assignment.correlationId);

    await this.usage.record({
      companyId,
      workerId,
      workerVersion: version.version,
      activity,
      correlationId: assignment.correlationId,
      at: new Date().toISOString(),
    });
    return assignment;
  }

  /** Test helper: what one company's worker instance remembers. */
  memoryOf(companyId: string, workerId: string): string[] {
    return [...(this.instances.get(`${companyId}:${workerId}`)?.memory ?? [])];
  }
}
