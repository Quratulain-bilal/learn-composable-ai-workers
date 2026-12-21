/**
 * The workload model and the price rule (step 18): 1x, 3x and 10x on both
 * axes (events and accepted tasks) and both cost readings (baseline and a
 * stress multiplier). Two claims stay apart: cost-safety (no loss, because the
 * allowance caps the work) and service (how much of the work was completed,
 * with the deferred count). A price point is "pass" only on measured cells;
 * estimated ones are "provisional".
 */
export interface WorkloadPoint {
  readonly id: string;
  readonly axis: "events" | "tasks";
  readonly scale: 1 | 3 | 10;
  readonly costVariant: "baseline" | "stress";
  readonly floorUsd: number;
  readonly acceptedTasks: number;
  readonly urgentTasks: number;
  readonly costPerAcceptedUsd: number;
  readonly label: "measured" | "estimated";
}

export interface PricePoint {
  readonly priceUsd: number;
  readonly plan: "Light" | "Standard";
}

export interface ContributionRow {
  readonly workload: string;
  readonly completed: number;
  readonly deferred: number;
  readonly costUsd: number;
  readonly contributionUsd: number;
  readonly label: "measured" | "estimated";
}

export interface PriceTable {
  readonly priceUsd: number;
  readonly plan: string;
  readonly rows: ContributionRow[];
  /** No loss even at the stress cost, on the 10x task axis. */
  readonly costSafetyPass: boolean;
  /** Only measured cells may make a "pass". */
  readonly evidence: "measured" | "provisional";
}

export function contributionTable(input: {
  workloads: readonly WorkloadPoint[];
  prices: readonly PricePoint[];
  allowance: number;
}): PriceTable[] {
  return input.prices.map((price) => {
    const rows: ContributionRow[] = input.workloads.map((w) => {
      const nonUrgent = Math.max(0, w.acceptedTasks - w.urgentTasks);
      const completed = Math.min(nonUrgent, input.allowance);
      const deferred = nonUrgent - completed;
      // Urgent runs whatever the allowance says.
      const costUsd = w.floorUsd + (completed + w.urgentTasks) * w.costPerAcceptedUsd;
      return {
        workload: w.id,
        completed,
        deferred,
        costUsd,
        contributionUsd: price.priceUsd - costUsd,
        label: w.label,
      };
    });
    const tenX = input.workloads
      .map((w, i) => ({ w, row: rows[i]! }))
      .filter(({ w }) => w.axis === "tasks" && w.scale === 10);
    const costSafetyPass = tenX.every(({ row }) => row.contributionUsd >= 0);
    const evidence = input.workloads.every((w) => w.label === "measured") ? "measured" : "provisional";
    return { priceUsd: price.priceUsd, plan: price.plan, rows, costSafetyPass, evidence };
  });
}

/**
 * The rule, written before the table: on the 10x task axis,
 * - baseline cost: contribution >= 0;
 * - stress cost: contribution >= -tolerance (a pre-written loss bound).
 * A price point that fails on the stress cell is not "maybe": it is out.
 */
export function priceRule(input: {
  tables: readonly PriceTable[];
  stressRows: readonly ContributionRow[];
  toleranceUsd: number;
}): Array<{ priceUsd: number; plan: string; pass: boolean; reasons: string[] }> {
  return input.tables.map((table) => {
    const reasons: string[] = [];
    if (!table.costSafetyPass) reasons.push("10x par baseline cost contribution negative hai");
    const stress = input.stressRows.find((r) => r.workload.includes("10x-tasks-stress"));
    if (stress && stress.contributionUsd < -input.toleranceUsd) {
      reasons.push(`10x stress cost par contribution ${stress.contributionUsd.toFixed(4)} < -${input.toleranceUsd}`);
    }
    if (table.evidence !== "measured") {
      reasons.push("provisional: kuch cells estimated hain");
    }
    return {
      priceUsd: table.priceUsd,
      plan: table.plan,
      pass: reasons.length === 0,
      reasons,
    };
  });
}
