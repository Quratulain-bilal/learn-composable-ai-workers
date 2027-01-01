import { RoleManifest } from "./contracts/role-manifest";
import { adapterFor } from "./runtime/index";
import type { TaskWaitStore } from "./runtime/pi-durable/adapter";

const VERIFIED_ORGS = new Set([
  "org:sunrise-bakery",
  "org:crescent-sweets",
  "org:shifa-physio",
]);

const noopTaskWaitStore: TaskWaitStore = { async get() { return null; }, async put() {} };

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
    runId: String(body.runId ?? `run-${Date.now()}`),
    taskId: String(body.taskId ?? `task-${Date.now()}`),
    tenant,
    manifest,
    input: body.input ?? { kind: "watch-bills" },
    budgetLimitUsd: 0.05,
  });
  const events = await adapter.events(run.runId);
  return Response.json({ ok: true, adapter: adapter.name, capabilities: adapter.capabilities, run, eventsCount: events.length });
}
