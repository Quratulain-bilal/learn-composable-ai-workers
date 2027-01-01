import { DurableObject } from "cloudflare:workers";
import type { StopRegistry } from "../contracts/stop";
import type { HeldWake, StopStore } from "./service";

type StopState = { registry: StopRegistry | null; held: HeldWake[] };

export class StopStoreDO extends DurableObject {
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/state") {
      const state = (await this.ctx.storage.get<StopState>("state")) ?? null;
      return Response.json(state);
    }
    if (request.method === "PUT" && url.pathname === "/state") {
      const body = (await request.json()) as StopState;
      await this.ctx.storage.put("state", body);
      return Response.json({ ok: true });
    }
    return new Response("not found", { status: 404 });
  }
}

export class DurableStopStore implements StopStore {
  constructor(private readonly ns: DurableObjectNamespace<StopStoreDO>) {}
  private stub() {
    return this.ns.get(this.ns.idFromName("stop-store"));
  }
  async load(): Promise<StopState | null> {
    const res = await this.stub().fetch("https://stop/state");
    if (!res.ok) return null;
    return (await res.json()) as StopState | null;
  }
  async save(state: StopState): Promise<void> {
    await this.stub().fetch("https://stop/state", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(state),
    });
  }
}
