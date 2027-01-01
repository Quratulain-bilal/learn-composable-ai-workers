import { RoleManifest } from "./contracts/role-manifest";
import { adapterFor } from "./runtime/index";
import type { TaskWaitStore } from "./runtime/pi-durable/adapter";

const noopTaskWaitStore: TaskWaitStore = { async get() { return null; }, async put() {} };

export async function handleRuntimeRun(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/runtime/run" || request.method !== "POST") return null;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ ok: false, reason: "invalid_json" }, { status: 400 });
  const runtimeAdapter = String(body.runtimeAdapter ?? "pi-durable");
  const manifest = RoleManifest.parse({
    worker: "ledger-desk",
    version: "1.0.0",
    roleContract: "ledger-desk@1.0.0",
    budget: { maxTurns: 4, maxSeconds: 30, maxCostUsd: 0.05, runsPerDay: 10, approvalThresholdUsd: 500 },
    runtimeAdapter,
  });
  const adapter = adapterFor(manifest, { taskStore: noopTaskWaitStore });
  adapter.assertManifest(manifest);
  const run = await adapter.start({
    runId: String(body.runId ?? "run-demo-1"),
    taskId: String(body.taskId ?? "task-demo-1"),
    tenant: String(body.tenant ?? "org:sunrise-bakery"),
    manifest,
    input: body.input ?? { kind: "demo" },
    budgetLimitUsd: 0.05,
  });
  const events = await adapter.events(run.runId);
  return Response.json({ ok: true, adapter: adapter.name, capabilities: adapter.capabilities, run, eventsCount: events.length });
}
