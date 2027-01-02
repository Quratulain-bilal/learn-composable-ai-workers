import { parse } from "yaml";
import { StopRegistry } from "./contracts/stop";
import { StopService } from "./stop/service";
import { Roster } from "./contracts/roster";
import { AutonomyLedger } from "./contracts/autonomy";
import { AutonomyService } from "./autonomy/service";
import { PartnerRegistry, PartnerService } from "./a2a/partner-service";
import { CommerceContract } from "./contracts/commerce";
import { CommerceService } from "./commerce/service";
import { RoleManifest } from "./contracts/role-manifest";
import { adapterFor } from "./runtime/index";
import type { TaskWaitStore } from "./runtime/pi-durable/adapter";
import type { Handoff } from "./contracts/handoff";
import { verifySignature } from "./webhook-signature";
import { DurableStopStore } from "./stop/store-do";

/**
 * Live brick wiring: connects the stop switch, autonomy ledger, partner A2A
 * service, commerce webhook service, and runtime port (`adapterFor`) to the
 * deployed Worker (`src/index.ts`) and tool dispatcher (`src/tools/execute.ts`).
 *
 * Every control fails closed: an unreadable stop switch stops all actions;
 * an unknown tenant or unauthorized handoff is refused.
 */

const stopFiles = import.meta.glob("../control/stop-switches.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const rosterFiles = import.meta.glob("../team/ROSTER.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const ledgerFiles = import.meta.glob("../autonomy/sunrise-bakery.ledger.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const partnerFiles = import.meta.glob("../partners/*.partner.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const commerceFiles = import.meta.glob("../commerce/sunrise-bakery.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const agentCardFiles = import.meta.glob("../public/agent-card.json", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const VERIFIED_ORGS = new Set([
  "org:sunrise-bakery",
  "org:crescent-sweets",
  "org:shifa-physio",
]);

const ALLOWED_HANDOFF_WORKERS = new Set(["bills-worker", "close-desk", "verifier-worker"]);

function loadStopService(): StopService {
  const raw = Object.values(stopFiles)[0];
  if (!raw) return new StopService(null); // fail closed
  try {
    return new StopService(StopRegistry.parse(parse(raw)));
  } catch {
    return new StopService(null); // fail closed on unreadable registry
  }
}

function loadAutonomyService(): AutonomyService | null {
  const rawRoster = Object.values(rosterFiles)[0];
  const rawLedger = Object.values(ledgerFiles)[0];
  if (!rawRoster || !rawLedger) return null;
  try {
    return new AutonomyService(
      Roster.parse(parse(rawRoster)),
      AutonomyLedger.parse(parse(rawLedger)),
    );
  } catch {
    return null;
  }
}

const PARTNER_DUTIES: Record<string, string[]> = {
  "org:sunrise-bakery": ["payment-status", "confirm-payment-date"],
};

function loadPartnerRegistry(): PartnerRegistry {
  const registry = new PartnerRegistry();
  for (const raw of Object.values(partnerFiles)) {
    try {
      registry.add(parse(raw));
    } catch {
      // ignore invalid partner file
    }
  }
  return registry;
}

function partnerSecretsFromEnv(env: Record<string, string | undefined> = {}): Record<string, string> {
  const secrets: Record<string, string> = {};
  // Real secret comes from environment (vault/secret store in production).
  // The partner contract stores only a secretRef name, never the secret value.
  const metroflour = env.METROFLOUR_PARTNER_SECRET;
  if (metroflour) secrets["vault:metroflour-bearer"] = metroflour;
  return secrets;
}

function loadPartnerService(secrets: Record<string, string> = {}): PartnerService {
  return new PartnerService(loadPartnerRegistry(), PARTNER_DUTIES, secrets);
}

function loadCommerceService(): CommerceService | null {
  const raw = Object.values(commerceFiles)[0];
  if (!raw) return null;
  try {
    const contract = CommerceContract.parse(parse(raw));
    // Pay switch stays strictly as configured in contract (off by default, fail closed).
    return new CommerceService(contract, { "vendor-metro-flour": "Metro Flour" });
  } catch {
    return null;
  }
}

export const liveStopService = loadStopService();
export const liveAutonomyService = loadAutonomyService();
export const livePartnerRegistry = loadPartnerRegistry();
export const livePartnerService = loadPartnerService(); // no secrets: used only for local/test wiring without live env
export const liveCommerceService = loadCommerceService();

let stopStoreAttached = false;
export async function ensureStopStore(env: Record<string, unknown> = {}): Promise<void> {
  const ns = (env as { STOP_STORE?: DurableObjectNamespace }).STOP_STORE;
  if (ns && !stopStoreAttached) {
    liveStopService.attachStore(new DurableStopStore(ns as never));
    stopStoreAttached = true;
  }
  // Always hydrate from StopStoreDO so every Worker isolate sees the latest stop state.
  await liveStopService.hydrate();
}

/**
 * Resolves the expected orgId for an inbound handoff from verified company
 * registration — never blindly echoing an unverified tenant back to itself.
 */
export function resolveVerifiedHandoffOrg(
  claimedOrgId: string,
  existingTaskOrgId?: string | null,
): string {
  if (existingTaskOrgId) return existingTaskOrgId;
  return VERIFIED_ORGS.has(claimedOrgId) ? claimedOrgId : "__UNVERIFIED_ORG__";
}

/**
 * Real receiver authorization for inbound handoffs: checks the global stop
 * switch (fail-closed), verified tenant, allowed receiver worker, and autonomy
 * ledger before any handoff executes.
 */
export async function authorizeLiveHandoff(
  handoff: {
    tenant: { orgId: string; dutyId?: string };
    toWorker: string;
    kind: string;
    action?: string;
    handoffId?: string;
    taskId?: string;
  },
  env: Record<string, unknown> = {},
): Promise<{ allow: boolean; reason?: string }> {
  await ensureStopStore(env);
  const orgId = handoff.tenant.orgId;
  const receiverWorker = handoff.toWorker;
  const action = handoff.action ?? handoff.kind;
  if (!VERIFIED_ORGS.has(orgId)) {
    return { allow: false, reason: "unverified_tenant" };
  }
  if (!ALLOWED_HANDOFF_WORKERS.has(receiverWorker)) {
    return { allow: false, reason: "unknown_receiver_worker" };
  }
  const stopDecision = liveStopService.authorizeAction(orgId, receiverWorker, action);
  if (!stopDecision.allow) {
    await liveStopService.intakeWake({
      id: handoff.handoffId ?? `handoff-${Date.now()}`,
      companyId: orgId,
      workerId: receiverWorker,
      kind: "handoff",
      at: new Date().toISOString(),
      summary: `held handoff ${action} for task ${handoff.taskId ?? "unknown"}`,
    });
    return { allow: false, reason: stopDecision.reason };
  }
  if (liveAutonomyService && orgId === "org:sunrise-bakery") {
    const rung = liveAutonomyService.authorize(
      orgId,
      receiverWorker,
      handoff.tenant.dutyId ?? "keep-close-moving",
      action,
      "execute_with_approval",
      "draft",
    );
    if (!rung.allow) {
      return { allow: false, reason: rung.reason };
    }
  }
  return { allow: true };
}

/** Handles /.well-known/agent-card.json and POST /a2a for live A2A traffic. */
export async function handleLiveA2A(
  request: Request,
  env: Record<string, string | undefined> = {},
): Promise<Response | null> {
  await ensureStopStore(env as unknown as Record<string, unknown>);
  const url = new URL(request.url);
  if (url.pathname === "/.well-known/agent-card.json") {
    const card = Object.values(agentCardFiles)[0] ?? "{}";
    return new Response(card, { headers: { "content-type": "application/json" } });
  }
  if (url.pathname === "/a2a" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return Response.json({ ok: false, reason: "invalid_json" }, { status: 400 });
    const companyId = typeof body.companyId === "string" ? body.companyId : "";
    const stopCheck = await liveStopService.intakeWake({
      id: String(body.messageId ?? "a2a-msg"),
      companyId,
      workerId: "bills-worker",
      kind: "a2a",
      at: new Date().toISOString(),
      summary: `a2a ${String(body.skillId ?? "unknown")}`,
    });
    if (!stopCheck.accepted) {
      return Response.json({ ok: false, reason: stopCheck.reason, held: true }, { status: 503 });
    }
    // Resolve partner secrets from env (real secret), not from the public secretRef name.
    // Hydrate and persist seen message IDs and daily counts in Durable Object storage across restarts.
    const { loadDurablePartnerState, saveDurablePartnerState, claimDurablePartnerMessage } = await import("./durable-brick-stores");
    const envObj = env as unknown as Record<string, unknown>;
    const messageId = String(body.messageId ?? "");
    // Atomic dedupe/rate-limit claim in DO (prevents concurrent duplicate acceptance).
    const atomic = await claimDurablePartnerMessage(envObj, { messageId, companyId, limit: 10, day: new Date().toISOString().slice(0,10) });
    if (atomic && !atomic.ok) {
      return Response.json({ ok: false, reason: atomic.reason }, { status: 403 });
    }
    livePartnerService.importState(await loadDurablePartnerState(envObj));
    livePartnerService.setSecrets(partnerSecretsFromEnv(env));
    // If atomic claim already reserved this message, mirror it locally to avoid double-count/reject.
    if (atomic?.ok && messageId) {
      const st = livePartnerService.exportState();
      if (!st.seen.includes(messageId)) st.seen = [...st.seen, messageId];
      livePartnerService.importState(st);
    }
    const res = livePartnerService.receiveInbound(body as never);
    await saveDurablePartnerState(envObj, livePartnerService.exportState());
    return Response.json(res, { status: res.ok ? 200 : 403 });
  }
  return null;
}

/** Handles POST /api/commerce/webhook (signed provider events, fail-closed). */
export async function handleLiveCommerceWebhook(
  request: Request,
  env: Record<string, string | undefined> = {},
): Promise<Response | null> {
  await ensureStopStore(env as unknown as Record<string, unknown>);
  const url = new URL(request.url);
  if (url.pathname !== "/api/commerce/webhook" || request.method !== "POST") return null;
  if (!liveCommerceService) {
    return Response.json({ ok: false, reason: "commerce_unavailable" }, { status: 503 });
  }
  const raw = await request.text();
  const body = (() => {
    try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; }
  })();
  if (!body) return Response.json({ ok: false, reason: "invalid_json" }, { status: 400 });
  // Verify signature server-side. Never trust a caller-supplied signatureValid flag.
  const signature =
    request.headers.get("x-webhook-signature") ??
    request.headers.get("x-signature") ??
    (typeof body.signature === "string" ? body.signature : undefined);
  const secret = env.COMMERCE_WEBHOOK_SECRET ?? env.WEBHOOK_SECRET ?? "";
  const signatureValid = verifySignature(raw, signature, secret);
  const res = liveCommerceService.applyProviderEvent({
    providerEventId: String(body.providerEventId ?? ""),
    signatureValid,
    type: String(body.type ?? "payment.failed") as "payment.succeeded" | "payment.failed" | "payment.refunded",
    idempotencyKey: typeof body.idempotencyKey === "string" ? body.idempotencyKey : undefined,
  });
  return Response.json(res, { status: res.ok ? 200 : 403 });
}

const noopTaskWaitStore: TaskWaitStore = {
  async get() { return null; },
  async put() {},
};

function manifestForAdapter(runtimeAdapter: string): RoleManifest {
  return RoleManifest.parse({
    worker: "ledger-desk",
    version: "1.0.0",
    roleContract: "ledger-desk@1.0.0",
    budget: { maxTurns: 12, maxSeconds: 120, maxCostUsd: 0.25, runsPerDay: 50, approvalThresholdUsd: 500 },
    runtimeAdapter,
  });
}

/** Exposes declared runtime adapter capabilities via adapterFor(). */
export function liveRuntimeCapabilities(): Response {
  const pi = adapterFor(manifestForAdapter("pi-durable"), { taskStore: noopTaskWaitStore });
  const oai = adapterFor(manifestForAdapter("openai-agents"), { taskStore: noopTaskWaitStore });
  return Response.json({
    adapters: [
      { name: pi.name, capabilities: pi.capabilities },
      { name: oai.name, capabilities: oai.capabilities },
    ],
  });
}
