import { parse } from "yaml";
import { PartnerRegistry, PartnerService } from "./a2a/partner-service";
import { CommerceContract } from "./contracts/commerce";
import { CommerceService } from "./commerce/service";
import { RoleManifest } from "./contracts/role-manifest";
import { adapterFor } from "./runtime/index";
import type { TaskWaitStore } from "./runtime/pi-durable/adapter";
import { verifySignature } from "./webhook-signature";

/**
 * Live brick wiring (Step 19): connects partner A2A and commerce webhook
 * services, plus runtime port (`adapterFor`) capabilities.
 *
 * Security: webhook signatures verified server-side (HMAC); partner secrets
 * resolved from env (never accept public secretRef literal). Fail closed.
 */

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

const PARTNER_DUTIES: Record<string, string[]> = {
  "org:sunrise-bakery": ["payment-status", "confirm-payment-date"],
};

function loadPartnerRegistry(): PartnerRegistry {
  const registry = new PartnerRegistry();
  for (const raw of Object.values(partnerFiles)) {
    try { registry.add(parse(raw)); } catch { /* ignore invalid partner file */ }
  }
  return registry;
}

function partnerSecretsFromEnv(env: Record<string, string | undefined> = {}): Record<string, string> {
  const secrets: Record<string, string> = {};
  const metroflour = env.METROFLOUR_PARTNER_SECRET;
  if (metroflour) secrets["vault:metroflour-bearer"] = metroflour;
  return secrets;
}

function loadCommerceService(): CommerceService | null {
  const raw = Object.values(commerceFiles)[0];
  if (!raw) return null;
  try {
    const contract = CommerceContract.parse(parse(raw));
    return new CommerceService(contract, { "vendor-metro-flour": "Metro Flour" });
  } catch {
    return null;
  }
}

export const livePartnerRegistry = loadPartnerRegistry();
export const livePartnerService = new PartnerService(livePartnerRegistry, PARTNER_DUTIES);
export const liveCommerceService = loadCommerceService();

export async function handleLiveA2A(
  request: Request,
  env: Record<string, string | undefined> = {},
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname === "/.well-known/agent-card.json") {
    const card = Object.values(agentCardFiles)[0] ?? "{}";
    return new Response(card, { headers: { "content-type": "application/json" } });
  }
  if (url.pathname === "/a2a" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return Response.json({ ok: false, reason: "invalid_json" }, { status: 400 });
    const { loadDurablePartnerState, saveDurablePartnerState } = await import("./durable-brick-stores");
    const envObj = env as unknown as Record<string, unknown>;
    livePartnerService.importState(await loadDurablePartnerState(envObj));
    livePartnerService.setSecrets(partnerSecretsFromEnv(env));
    const res = livePartnerService.receiveInbound(body as never);
    await saveDurablePartnerState(envObj, livePartnerService.exportState());
    return Response.json(res, { status: res.ok ? 200 : 403 });
  }
  return null;
}

export async function handleLiveCommerceWebhook(
  request: Request,
  env: Record<string, string | undefined> = {},
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/commerce/webhook" || request.method !== "POST") return null;
  if (!liveCommerceService) {
    return Response.json({ ok: false, reason: "commerce_unavailable" }, { status: 503 });
  }
  const raw = await request.text();
  const body = (() => { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; } })();
  if (!body) return Response.json({ ok: false, reason: "invalid_json" }, { status: 400 });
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
