import { DurableObject } from "cloudflare:workers";
import { Coordinator, type BeginStepResult, type EndStepResult } from "./coordinator";

export type CoordinatorDOEnv = {
  CLOSE_BUDGET_MICRO_USD?: string;
};

/**
 * Coordinator Durable Object: one per company+period process.
 * Holds budget, the step lock, and the stop switch (step 19).
 * Instance name: `coord:<companyId>:<period>`.
 */
export class CoordinatorDO extends DurableObject<CoordinatorDOEnv> {
  private coordinator: Coordinator | null = null;

  constructor(ctx: DurableObjectState, env: CoordinatorDOEnv) {
    super(ctx, env);
  }

  private async load(): Promise<Coordinator> {
    if (this.coordinator) return this.coordinator;
    const budget =
      Number(this.env.CLOSE_BUDGET_MICRO_USD ?? "100000") || 100000;
    const c = new Coordinator({ budgetMicroUsd: budget });
    const saved = await this.ctx.storage.get<{
      spentMicroUsd: number;
      halted: boolean;
      started: boolean;
    }>("state");
    if (saved?.started) {
      const companyId = (await this.ctx.storage.get<string>("companyId")) ?? "";
      const period = (await this.ctx.storage.get<string>("period")) ?? "";
      await c.start({ companyId, period });
      if (saved.halted) await c.halt(companyId, period);
    }
    this.coordinator = c;
    return c;
  }

  private async persist(companyId: string, period: string): Promise<void> {
    const snap = this.coordinator?.snapshot(companyId, period);
    if (!snap) return;
    await this.ctx.storage.put({
      companyId,
      period,
      state: {
        started: snap.started,
        halted: snap.halted,
        spentMicroUsd: snap.spentMicroUsd,
      },
    });
  }

  async start(input: { companyId: string; period: string }): Promise<void> {
    const c = await this.load();
    await c.start(input);
    await this.ctx.storage.put({
      companyId: input.companyId,
      period: input.period,
    });
    await this.persist(input.companyId, input.period);
  }

  async halt(companyId: string, period: string): Promise<void> {
    const c = await this.load();
    await c.halt(companyId, period);
    await this.persist(companyId, period);
  }

  async beginStep(companyId: string, period: string): Promise<BeginStepResult> {
    const c = await this.load();
    const result = c.beginStep(companyId, period);
    await this.persist(companyId, period);
    return result;
  }

  async endStep(
    companyId: string,
    period: string,
    token: string,
    spentMicroUsd = 0,
  ): Promise<EndStepResult> {
    const c = await this.load();
    const result = c.endStep(companyId, period, token, spentMicroUsd);
    await this.persist(companyId, period);
    return result;
  }

  async snapshot(companyId: string, period: string) {
    const c = await this.load();
    return c.snapshot(companyId, period);
  }

  /**
   * Durable SQLite KV surface for brick state (`brick-durable-store` instance):
   * persists handoff records, handoff task checklists, and A2A partner dedupe /
   * daily rate-limit counters across Worker restarts.
   */
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/kv") {
      const key = url.searchParams.get("key") ?? "";
      const val = (await this.ctx.storage.get(key)) ?? null;
      return Response.json({ value: val });
    }
    if (request.method === "PUT" && url.pathname === "/kv") {
      const key = url.searchParams.get("key") ?? "";
      const body = (await request.json()) as { value: unknown };
      await this.ctx.storage.put(key, body.value);
      return Response.json({ ok: true });
    }
    if (request.method === "GET" && url.pathname === "/kv-list") {
      const prefix = url.searchParams.get("prefix") ?? "";
      const entries = await this.ctx.storage.list({ prefix });
      return Response.json({ values: [...entries.values()] });
    }
    // Atomic A2A dedupe/rate-limit claim (single DO request = serialized).
    if (request.method === "POST" && url.pathname === "/kv-claim-a2a") {
      const body = (await request.json().catch(() => ({}))) as { messageId?: string; companyId?: string; limit?: number; day?: string };
      const messageId = String(body.messageId ?? "");
      const companyId = String(body.companyId ?? "");
      const limit = Number(body.limit ?? 10);
      const day = String(body.day ?? "");
      const state = (await this.ctx.storage.get<{ seen: string[]; dailyCount: Record<string, number> }>("partner:a2a-state")) ?? { seen: [], dailyCount: {} };
      if (messageId && state.seen.includes(messageId)) {
        return Response.json({ ok: false, reason: "duplicate_message" });
      }
      const count = Number(state.dailyCount[companyId] ?? 0);
      if (companyId && count >= limit) {
        return Response.json({ ok: false, reason: "rate_limited" });
      }
      if (messageId) state.seen = [...state.seen.slice(-999), messageId];
      if (companyId) state.dailyCount[companyId] = count + 1;
      if (day) state.dailyCount[`__day__`] = Number(day.replaceAll('-', '')) || state.dailyCount[`__day__`] || 0;
      await this.ctx.storage.put("partner:a2a-state", state);
      return Response.json({ ok: true, state });
    }
    return new Response("not found", { status: 404 });
  }
}
