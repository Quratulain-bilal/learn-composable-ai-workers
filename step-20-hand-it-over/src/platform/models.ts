/**
 * Model registry and router: every call picks a model by activity and data
 * class. A fallback never sends data to a model whose class it does not allow
 * - if nothing is allowed, the call is refused.
 */

import type { DataClass } from "./contracts";

export interface ModelEntry {
  id: string;
  provider: string;
  model: string;
  allowedDataClasses: DataClass[];
  /** USD per million input tokens, exact decimal string. */
  inputPerMTokUsd: string;
  /** USD per million output tokens, exact decimal string. */
  outputPerMTokUsd: string;
}

export class ModelRefusal extends Error {
  readonly code = "no_model_for_data_class" as const;
  constructor(activity: string, dataClass: DataClass) {
    super(`No model allowed for activity '${activity}' with data class '${dataClass}'.`);
    this.name = "ModelRefusal";
  }
}

const TOKENS_PER_PRICE = 1_000_000n;

const toMicro = (usd: string): bigint => {
  if (!/^\d+(\.\d{1,6})?$/.test(usd)) throw new Error(`bad USD amount: ${usd}`);
  const [whole = "0", frac = ""] = usd.split(".");
  return BigInt(whole) * 1_000_000n + BigInt((frac + "000000").slice(0, 6));
};

export class ModelRegistry {
  private readonly models = new Map<string, ModelEntry>();

  add(entry: ModelEntry): void {
    this.models.set(entry.id, { ...entry, allowedDataClasses: [...entry.allowedDataClasses] });
  }

  get(id: string): ModelEntry {
    const m = this.models.get(id);
    if (!m) throw new Error(`unknown model: ${id}`);
    return m;
  }

  all(): ModelEntry[] {
    return [...this.models.values()];
  }
}

export class ModelRouter {
  private readonly registry: ModelRegistry;
  /** activity -> model IDs, most preferred first. */
  private readonly routes: Record<string, string[]>;
  /** Every fallback taken, for the routing report. */
  readonly fallbacks: Array<{ activity: string; dataClass: DataClass; from: string; to: string }> = [];

  constructor(registry: ModelRegistry, routes: Record<string, string[]>) {
    this.registry = registry;
    this.routes = routes;
  }

  /**
   * First model in the activity's order whose class allows this data.
   * Records a fallback when it is not the first choice. Refuses if none.
   */
  route(activity: string, dataClass: DataClass): ModelEntry {
    const order = this.routes[activity] ?? [];
    for (let i = 0; i < order.length; i++) {
      const model = this.registry.get(order[i]!);
      if (model.allowedDataClasses.includes(dataClass)) {
        if (i > 0) {
          this.fallbacks.push({ activity, dataClass, from: order[0]!, to: model.id });
        }
        return model;
      }
    }
    throw new ModelRefusal(activity, dataClass);
  }

  /** Exact cost in micro-USD (integer), so money never uses a float. */
  costMicroUsd(modelId: string, tokensIn: number, tokensOut: number): bigint {
    const m = this.registry.get(modelId);
    const micro =
      BigInt(tokensIn) * toMicro(m.inputPerMTokUsd) +
      BigInt(tokensOut) * toMicro(m.outputPerMTokUsd);
    return micro / TOKENS_PER_PRICE;
  }
}
