import { parse } from "yaml";
import { PartnerRegistry, PartnerService } from "./a2a/partner-service";
import { Roster } from "./contracts/roster";
import { AutonomyLedger } from "./contracts/autonomy";
import { AutonomyService } from "./autonomy/service";

const partnerFiles = import.meta.glob("../partners/*.partner.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const agentCardFiles = import.meta.glob("../public/agent-card.json", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const rosterFiles = import.meta.glob("../team/ROSTER.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const ledgerFiles = import.meta.glob("../autonomy/sunrise-bakery.ledger.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const PARTNER_DUTIES: Record<string, string[]> = { "org:sunrise-bakery": ["payment-status", "confirm-payment-date"] };

function loadPartnerRegistry(): PartnerRegistry {
  const registry = new PartnerRegistry();
  for (const raw of Object.values(partnerFiles)) { try { registry.add(parse(raw)); } catch {} }
  return registry;
}
function partnerSecretsFromEnv(env: Record<string, string | undefined> = {}): Record<string, string> {
  const secrets: Record<string, string> = {};
  const metroflour = env.METROFLOUR_PARTNER_SECRET;
  if (metroflour) secrets["vault:metroflour-bearer"] = metroflour;
  return secrets;
}
function loadAutonomyService(): AutonomyService | null {
  const rawRoster = Object.values(rosterFiles)[0];
  const rawLedger = Object.values(ledgerFiles)[0];
  if (!rawRoster || !rawLedger) return null;
  try { return new AutonomyService(Roster.parse(parse(rawRoster)), AutonomyLedger.parse(parse(rawLedger))); } catch { return null; }
}
export const livePartnerRegistry = loadPartnerRegistry();
export const livePartnerService = new PartnerService(livePartnerRegistry, PARTNER_DUTIES);
export const liveAutonomyService = loadAutonomyService();

export async function handleLiveA2A(request: Request, env: Record<string, string | undefined> = {}): Promise<Response | null> {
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
