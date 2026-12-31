/**
 * Step 44 — the learning budget: stop rules for dreaming, per company.
 *
 * Two stops, both honest measures, neither a model's opinion:
 * 1. the company's learning budget for the period is spent;
 * 2. three dreams in a row passed nothing (a dream whose gate approves
 *    at least one lesson resets the streak).
 *
 * Spending is always recorded even when it goes over — the measurement
 * must stay true; only dreaming is blocked.
 */

export interface BudgetOptions {
  orgId: string;
  period: string; // YYYY-MM
  limitMicroUsd: number;
}

export interface SpendRecord {
  activity: "dream" | "gate" | "proposer" | "judge";
  microUsd: number;
}

export class LearningBudget {
  readonly orgId: string;
  readonly period: string;
  readonly limitMicroUsd: number;
  #spentMicroUsd = 0;
  #dreamStreakWithoutPass = 0;

  constructor(options: BudgetOptions) {
    this.orgId = options.orgId;
    this.period = options.period;
    this.limitMicroUsd = options.limitMicroUsd;
  }

  async spend(record: SpendRecord): Promise<void> {
    this.#spentMicroUsd += record.microUsd;
  }

  /** Record how many lessons the gate approved in the latest dream. */
  async recordDreamOutcome(passingLessons: number): Promise<void> {
    if (passingLessons > 0) {
      this.#dreamStreakWithoutPass = 0;
    } else {
      this.#dreamStreakWithoutPass += 1;
    }
  }

  async spentMicroUsd(): Promise<number> {
    return this.#spentMicroUsd;
  }

  async mayDream(): Promise<boolean> {
    if (this.#spentMicroUsd >= this.limitMicroUsd) return false;
    if (this.#dreamStreakWithoutPass >= 3) return false;
    return true;
  }

  async reason(): Promise<string> {
    if (this.#spentMicroUsd >= this.limitMicroUsd) {
      return `the learning budget for ${this.orgId} in ${this.period} is spent (${this.#spentMicroUsd} of ${this.limitMicroUsd} microUSD)`;
    }
    if (this.#dreamStreakWithoutPass >= 3) {
      return `three dreams in a row for ${this.orgId} passed nothing; dreaming stops until one passes`;
    }
    return "";
  }
}
