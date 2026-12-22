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
}
