import { PartnerRegistry, PartnerService } from "./partner-service";

export function makePartnerHandler(reg: PartnerRegistry, duties: Record<string,string[]>) {
  const svc = new PartnerService(reg, duties);
  return async (req: Request) => {
    const url = new URL(req.url);
    if (url.pathname === "/.well-known/agent-card.json") {
      return new Response(await (await fetch(new URL("/agent-card.json", url.origin))).text(), { headers: { "content-type":"application/json" } });
    }
    if (url.pathname !== "/a2a" || req.method !== "POST") return new Response("not found", { status: 404 });
    const body = await req.json() as any;
    // body: { messageId, partnerId, credential, companyId, skillId, invoiceId?, asksAbout?, at }
    const r = svc.receiveInbound(body);
    return Response.json(r, { status: r.ok ? 200 : 403 });
  };
}
