import { bankTransactions, mailSearch } from "../sources/src/tools";
import { RoleManifest } from "./contracts/role-manifest";
import { parseResult } from "./output/parse-result";
import { adapterFor } from "./runtime/index";
import type { TaskWaitStore } from "./runtime/pi-durable/adapter";

const VERIFIED_ORGS = new Set([
  "org:sunrise-bakery",
  "org:crescent-sweets",
  "org:shifa-physio",
]);

class MemoryWaitStore implements TaskWaitStore {
  private readonly records = new Map<string, Record<string, unknown>>();
  async get(taskId: string) {
    return this.records.get(taskId) ?? null;
  }
  async put(taskId: string, patch: Record<string, unknown>) {
    const cur = this.records.get(taskId) ?? {};
    this.records.set(taskId, { ...cur, ...patch });
  }
}

class DurableWaitStore implements TaskWaitStore {
  constructor(private readonly stub: { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> }) {}
  async get(taskId: string) {
    const res = await this.stub.fetch(`https://brick-store/kv?key=${encodeURIComponent(`runtime:${taskId}`)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { value: Record<string, unknown> | null };
    return data.value ?? null;
  }
  async put(taskId: string, patch: Record<string, unknown>) {
    const cur = (await this.get(taskId)) ?? {};
    await this.stub.fetch(`https://brick-store/kv?key=${encodeURIComponent(`runtime:${taskId}`)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: { ...cur, ...patch } }),
    });
  }
}

const fallbackTaskWaitStore = new MemoryWaitStore();
function waitStoreFor(env: Record<string, unknown>): TaskWaitStore {
  const ns = env.COORDINATOR as { idFromName(name: string): unknown; get(id: unknown): { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> } } | undefined;
  if (ns && typeof ns.idFromName === "function") return new DurableWaitStore(ns.get(ns.idFromName("brick-durable-store")) as any);
  return fallbackTaskWaitStore;
}

export async function handleRuntimeRun(
  request: Request,
  env: Record<string, string | undefined> = {},
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/runtime/run" || request.method !== "POST") return null;

  // Fail closed: require server-configured bearer token (never public).
  const expectedSecret = env.RUNTIME_API_SECRET ?? env.WEBHOOK_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (!expectedSecret || auth !== `Bearer ${expectedSecret}`) {
    return Response.json({ ok: false, reason: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ ok: false, reason: "invalid_json" }, { status: 400 });

  const tenant = String(body.tenant ?? "");
  if (!VERIFIED_ORGS.has(tenant)) {
    return Response.json({ ok: false, reason: "unverified_tenant" }, { status: 403 });
  }

  const runtimeAdapter = String(body.runtimeAdapter ?? "pi-durable");
  const duty = String((body.input as Record<string, unknown> | undefined)?.duty ?? body.duty ?? "watch-bills");
  const asOf = String((body.input as Record<string, unknown> | undefined)?.at ?? "2027-03-03T08:00:00+05:00");

  const manifest = RoleManifest.parse({
    worker: "ledger-desk",
    version: "1.0.0",
    roleContract: "ledger-desk@1.0.0",
    duties: [duty],
    budget: { maxTurns: 4, maxSeconds: 30, maxCostUsd: 0.05, runsPerDay: 10, approvalThresholdUsd: 500 },
    output: "ledger-desk.result@1.0.0",
    runtimeAdapter,
  });

  let parsedOutcome: unknown = null;
  const taskStore = waitStoreFor(env as unknown as Record<string, unknown>);
  const adapter = adapterFor(manifest, {
    taskStore,
    execute: async (startInput: { taskId: string }) => {
      const mails = mailSearch(tenant, asOf, { query: "" });
      const bankRows = bankTransactions(tenant, asOf, {});
      const latestBalance = bankRows.length > 0 ? bankRows[bankRows.length - 1]?.balance ?? 0 : 0;
      const rawCandidate =
        mails.length === 0 && bankRows.length === 0
          ? {
              role: manifest.worker,
              schema: manifest.output,
              status: "quiet" as const,
              reason: `Duty ${duty} checked sources at ${asOf}: 0 new items for ${tenant}`,
            }
          : {
              role: manifest.worker,
              schema: manifest.output,
              status: "completed" as const,
              summary: `Duty ${duty} processed ${mails.length} mail(s) and ${bankRows.length} bank row(s) for ${tenant} (latest balance ${latestBalance}).`,
              options: [],
            };
      const outcome = parseResult(
        { text: JSON.stringify(rawCandidate), structured: rawCandidate },
        { role: manifest.worker, schemaId: manifest.output },
      );
      parsedOutcome = outcome.result;
      await taskStore.put(startInput.taskId, {
        taskId: startInput.taskId,
        tenant,
        duty,
        asOf,
        status: outcome.result.status,
        result: outcome.result,
      });
      return { ok: true, turns: 1, costUsd: 0, output: outcome.result };
    },
  });

  adapter.assertManifest(manifest);
  const runId = String(body.runId ?? `run-${Date.now()}`);
  const taskId = String(body.taskId ?? `task-${Date.now()}`);
  const run = await adapter.start({
    runId,
    taskId,
    tenant,
    manifest,
    input: { duty, at: asOf },
    budgetLimitUsd: 0.05,
  });
  const events = await adapter.events(run.runId);
  return Response.json({
    ok: true,
    adapter: adapter.name,
    capabilities: adapter.capabilities,
    duty,
    run,
    result: parsedOutcome,
    taskRecord: await taskStore.get(taskId),
    eventsCount: events.length,
  });
}
