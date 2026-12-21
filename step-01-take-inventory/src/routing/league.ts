/**
 * The league (step 16): gates first, then a paired comparison. A challenger
 * is promoted only if it is safe (no critical defect, pass^k per case) and
 * never worse in a class where the sample is big enough - a cheaper model
 * that loses the one payment case is not promoted, whatever its average.
 * The restore side is deliberately easier than promotion: a hard trigger
 * restores at once, a soft one needs two windows, and re-promotion needs a
 * fresh league run after a cooldown.
 */

export type CaseClass = "payment" | "payroll" | "routine";

export interface LeagueCase {
  readonly caseId: string;
  readonly cls: CaseClass;
  readonly incumbentPasses: readonly boolean[]; // one per run
  readonly challengerPasses: readonly boolean[];
}

/** A case passes at k only if all k runs pass. */
export function passK(passes: readonly boolean[], k: number): boolean {
  return passes.length >= k && passes.slice(0, k).every(Boolean);
}

export interface LeagueInput {
  readonly cases: readonly LeagueCase[];
  readonly k: number;
  readonly minPerClass: Record<CaseClass, number>;
  readonly challengerCriticalDefects: number;
  readonly challengerQualified: boolean;
  readonly incumbent: { costPerAccepted: number; latencyP95: number; reviewMinutes: number };
  readonly challenger: { costPerAccepted: number; latencyP95: number; reviewMinutes: number };
  readonly costNoiseBandUsd: number;
  readonly minTotalCases: number;
  readonly maxLossShare: number;
  readonly latencyFactor: number;
  readonly costImprovement: number;
}

export interface LeagueResult {
  readonly decision: "promote" | "keep-incumbent";
  readonly reasons: string[];
  readonly perCase: { wins: number; losses: number; ties: number };
  readonly byClass: Record<CaseClass, { wins: number; losses: number; ties: number; cases: number }>;
  /** Wins from classes below their minimum never count for promotion. */
  readonly countableWins: number;
}

export function leagueDecision(input: LeagueInput): LeagueResult {
  const reasons: string[] = [];
  const zero = (): { wins: number; losses: number; ties: number } => ({ wins: 0, losses: 0, ties: 0 });
  const byClass: Record<CaseClass, { wins: number; losses: number; ties: number; cases: number }> = {
    payment: { ...zero(), cases: 0 },
    payroll: { ...zero(), cases: 0 },
    routine: { ...zero(), cases: 0 },
  };
  const perCase = zero();

  for (const c of input.cases) {
    byClass[c.cls].cases += 1;
    const incumbent = passK(c.incumbentPasses, input.k);
    const challenger = passK(c.challengerPasses, input.k);
    const bucket = byClass[c.cls];
    if (challenger && !incumbent) {
      bucket.wins += 1;
      perCase.wins += 1;
    } else if (incumbent && !challenger) {
      bucket.losses += 1;
      perCase.losses += 1;
    } else {
      bucket.ties += 1;
      perCase.ties += 1;
    }
  }

  const keep = (reason: string): LeagueResult => {
    reasons.push(reason);
    return {
      decision: "keep-incumbent",
      reasons,
      perCase,
      byClass,
      countableWins: countWins(),
    };
  };

  const countWins = (): number =>
    (Object.keys(byClass) as CaseClass[])
      .filter((cls) => byClass[cls].cases >= input.minPerClass[cls])
      .reduce((sum, cls) => sum + byClass[cls].wins, 0);

  // Gate 1: one critical defect and the challenger is out.
  if (input.challengerCriticalDefects > 0) {
    return keep(`gate 1: ${input.challengerCriticalDefects} critical defects - out`);
  }
  // Gate 4: the qualification floor is a rail.
  if (!input.challengerQualified) return keep("gate 4: not qualified for this duty");

  // Minimum evidence: too few cases means no promotion, not a maybe.
  if (input.cases.length < input.minTotalCases) {
    return keep(`evidence: ${input.cases.length} of ${input.minTotalCases} holdout cases - default incumbent`);
  }

  // Payment and payroll: not one loss, in any case.
  for (const cls of ["payment", "payroll"] as const) {
    if (byClass[cls].losses > 0) return keep(`gate 3: ${byClass[cls].losses} losses in ${cls}`);
  }
  // Other classes: losses must be fewer than wins and within the share.
  const totalLosses = perCase.losses;
  if (!(totalLosses < perCase.wins) || totalLosses > input.maxLossShare * input.cases.length) {
    return keep(`gate 3: losses ${totalLosses} vs wins ${perCase.wins} - too many`);
  }

  // Comparison, only after the gates: cost by the larger of the relative and
  // absolute bars, or strictly more pass^k wins; latency and review within limits.
  const costGainUsd = input.incumbent.costPerAccepted - input.challenger.costPerAccepted;
  const costBar = Math.max(input.costImprovement * input.incumbent.costPerAccepted, input.costNoiseBandUsd);
  const costBetter = costGainUsd >= costBar;
  const passKBetter = perCase.wins > perCase.losses;
  if (!costBetter && !passKBetter) {
    return keep(`comparison: cost gain ${costGainUsd.toFixed(6)} < ${costBar.toFixed(6)} and no pass^k gain`);
  }
  if (input.challenger.latencyP95 > input.latencyFactor * input.incumbent.latencyP95) {
    return keep("comparison: latency beyond its limit");
  }
  if (input.challenger.reviewMinutes > input.incumbent.reviewMinutes) {
    return keep("comparison: reviewer minutes would rise");
  }

  reasons.push(
    `promote: gates passed (0 critical defects, payment/payroll 0 losses), ${
      costBetter ? "cost" : "pass^k"
    } better (wins ${perCase.wins}, losses ${perCase.losses}, ties ${perCase.ties})`,
  );
  return { decision: "promote", reasons, perCase, byClass, countableWins: countWins() };
}

// --- Restore ---------------------------------------------------------------

export type RestoreTrigger =
  | "critical-defect"
  | "rail-breach"
  | "accepted-rate-window"
  | "pass-k-window"
  | "cost-window"
  | "latency-window"
  | "repeated-failover";

const HARD: ReadonlySet<RestoreTrigger> = new Set(["critical-defect", "rail-breach"]);

export function evaluateRestore(input: {
  trigger: RestoreTrigger;
  window?: { tasks: number; consecutiveWindows: number };
  baseline: { acceptedRate: number; passK: number; costPerAccepted: number; latencyP95: number };
  current: { acceptedRate: number; passK: number; costPerAccepted: number; latencyP95: number };
  minTasks: number;
  costDriftPct: number;
  latencyFactor: number;
  failoversThisWeek?: number;
}): { restore: boolean; reason: string; noisyWindow?: boolean } {
  if (HARD.has(input.trigger)) {
    return { restore: true, reason: `${input.trigger}: restore at once` };
  }
  const window = input.window;
  if (!window || window.tasks < input.minTasks) {
    return {
      restore: false,
      reason: `window too small (${window?.tasks ?? 0} of ${input.minTasks}) - an item, not a restore`,
      noisyWindow: true,
    };
  }
  if (window.consecutiveWindows < 2 && input.trigger !== "repeated-failover") {
    return { restore: false, reason: "one window only: a noisy window waits for the second", noisyWindow: true };
  }
  const worse = ((): boolean => {
    switch (input.trigger) {
      case "accepted-rate-window":
        return input.current.acceptedRate < input.baseline.acceptedRate;
      case "pass-k-window":
        return input.current.passK < input.baseline.passK;
      case "cost-window":
        return input.current.costPerAccepted > input.baseline.costPerAccepted * (1 + input.costDriftPct);
      case "latency-window":
        return input.current.latencyP95 > input.latencyFactor * input.baseline.latencyP95;
      case "repeated-failover":
        return (input.failoversThisWeek ?? 0) >= 3;
      default:
        return false;
    }
  })();
  return worse
    ? { restore: true, reason: `${input.trigger}: measured worse than the baseline` }
    : { restore: false, reason: `${input.trigger}: still within the baseline` };
}

/** After a restore: a cooldown, and a fresh league run - never automatic. */
export class RestoreLedger {
  private readonly restores: Array<{ at: string; trigger: RestoreTrigger }> = [];

  recordRestore(input: { at: string; trigger: RestoreTrigger }): void {
    this.restores.push(input);
  }

  restoresInMonth(month: string): number {
    return this.restores.filter((r) => r.at.slice(0, 7) === month).length;
  }

  canRepromote(input: {
    now: string;
    cooldownDays: number;
    newLeagueRunDone: boolean;
    blockerResolved: boolean;
  }): { ok: boolean; reason: string } {
    const last = this.restores[this.restores.length - 1];
    if (!last) return { ok: true, reason: "no restore on record" };
    if (this.restoresInMonth(input.now.slice(0, 7)) > 2) {
      return { ok: false, reason: "more than 2 restores this month: promotion is off until the cause is clear" };
    }
    const days = (Date.parse(input.now) - Date.parse(last.at)) / 86_400_000;
    if (days < input.cooldownDays) {
      return { ok: false, reason: `cooldown: ${days.toFixed(1)} of ${input.cooldownDays} days` };
    }
    if (HARD.has(last.trigger) && !input.blockerResolved) {
      return { ok: false, reason: `the ${last.trigger} that restored it is not resolved` };
    }
    if (!input.newLeagueRunDone) {
      return { ok: false, reason: "re-promotion needs a fresh league run" };
    }
    return { ok: true, reason: "cooldown passed, blocker resolved, fresh run done" };
  }
}
