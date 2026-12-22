/**
 * Coordinator (step 19): per company+period budget, a step lock, and a stop
 * switch. Halt is scoped so one tenant's stop never freezes another.
 *
 * Plain class for unit tests; a Durable Object wrapper binds it in production.
 */

export interface CoordinatorConfig {
  budgetMicroUsd: number;
}

export interface BeginStepResult {
  ok: boolean;
  token?: string;
  reason?: "stopped" | "budget" | "already_running" | "not_started";
}

export interface EndStepResult {
  ok: boolean;
  reason?: "unknown_token" | "budget" | "not_running";
  spentMicroUsd?: number;
}

interface ProcessState {
  started: boolean;
  halted: boolean;
  spentMicroUsd: number;
  activeToken: string | null;
  tokenSeq: number;
}

function key(companyId: string, period: string): string {
  return companyId + " " + period;
}

export class Coordinator {
  private readonly processes = new Map<string, ProcessState>();

  constructor(private readonly config: CoordinatorConfig) {}

  async start(input: { companyId: string; period: string }): Promise<void> {
    const k = key(input.companyId, input.period);
    const existing = this.processes.get(k);
    if (existing) {
      existing.started = true;
      return;
    }
    this.processes.set(k, {
      started: true,
      halted: false,
      spentMicroUsd: 0,
      activeToken: null,
      tokenSeq: 0,
    });
  }

  async halt(companyId: string, period: string): Promise<void> {
    const state = this.processes.get(key(companyId, period));
    if (state) state.halted = true;
  }

  beginStep(companyId: string, period: string): BeginStepResult {
    const state = this.processes.get(key(companyId, period));
    if (!state || !state.started) return { ok: false, reason: "not_started" };
    if (state.halted) return { ok: false, reason: "stopped" };
    if (state.activeToken) return { ok: false, reason: "already_running" };
    if (state.spentMicroUsd >= this.config.budgetMicroUsd) {
      return { ok: false, reason: "budget" };
    }
    state.tokenSeq += 1;
    const token = "step-" + state.tokenSeq;
    state.activeToken = token;
    return { ok: true, token };
  }

  endStep(
    companyId: string,
    period: string,
    token: string,
    spentMicroUsd = 0,
  ): EndStepResult {
    const state = this.processes.get(key(companyId, period));
    if (!state) return { ok: false, reason: "not_running" };
    if (state.activeToken !== token) return { ok: false, reason: "unknown_token" };

    state.activeToken = null;
    state.spentMicroUsd += spentMicroUsd;
    if (state.spentMicroUsd > this.config.budgetMicroUsd) {
      state.halted = true;
      return { ok: false, reason: "budget", spentMicroUsd: state.spentMicroUsd };
    }
    return { ok: true, spentMicroUsd: state.spentMicroUsd };
  }

  snapshot(
    companyId: string,
    period: string,
  ): {
    started: boolean;
    halted: boolean;
    spentMicroUsd: number;
    activeToken: string | null;
  } | null {
    const state = this.processes.get(key(companyId, period));
    if (!state) return null;
    return {
      started: state.started,
      halted: state.halted,
      spentMicroUsd: state.spentMicroUsd,
      activeToken: state.activeToken,
    };
  }
}
