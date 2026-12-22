/**
 * Step 49: the twelve-month financial model, from our own numbers.
 *
 * Every input carries a label - MEASURED (from a repo record) or ASSUMED -
 * and the output prints it. Money is integer US cents; percentages are
 * computed on them and rounded once, in the output only.
 *
 * Sources of the measured inputs:
 * - price and contribution: venture/docs/unit-economics.md (PKR 15,000 at an
 *   ASSUMED rate; the contribution is from demo rows, so it is labelled
 *   assumed too), venture/docs/pricing.md
 * - customers: the outreach tracker (2 pilots, 2 bookkeeper leads)
 *
 * Run: node --experimental-strip-types reports/financial-model.ts
 */

export type Label = "measured" | "assumed";

export interface Labelled<T> {
  value: T;
  label: Label;
  source: string;
}

export interface ModelInputs {
  /** Cash at the start, in US cents. */
  startingCashCents: Labelled<number>;
  /** What one shop pays per month, US cents. */
  pricePerCustomerCents: Labelled<number>;
  /** What one shop leaves after direct costs, US cents. */
  contributionPerCustomerCents: Labelled<number>;
  /** Founders' pay, the expert's review time, hosting and tools, per month. */
  fixedCostsCentsPerMonth: Labelled<number>;
  /** New paying shops per month. */
  newCustomersPerMonth: Labelled<number>;
  /** Shops lost per month, as a percentage (0-100). */
  churnPctPerMonth: Labelled<number>;
  /** Share of revenue by earning route (must sum to 100). */
  routeShares: Labelled<{ services: number; recurring: number; training: number }>;
}

export interface MonthRow {
  month: number;
  customers: number;
  revenueCents: number;
  contributionCents: number;
  fixedCents: number;
  netCents: number;
  cashCents: number;
  /** Revenue split by earning route. */
  routes: { services: number; recurring: number; training: number };
}

export interface ScenarioOutput {
  name: "slow" | "expected" | "fast";
  rows: MonthRow[];
  breakEvenCustomers: number;
  /** Months of cash left (12 = the whole year survives, 0 = none now). */
  runwayMonths: number;
  /** The first month contribution covers fixed costs, or null within the year. */
  firstMonthAtBreakEven: number | null;
  /** The lowest cash point (negative = the money that must come from somewhere). */
  minCashCents: number;
}

/** Fixed costs divided by contribution per customer, rounded up: the volume at which net is zero. */
export function breakEvenCustomers(inputs: ModelInputs): number {
  const per = inputs.contributionPerCustomerCents.value;
  if (per <= 0) return Infinity;
  return Math.ceil(inputs.fixedCostsCentsPerMonth.value / per);
}

/** Walk twelve months: customers grow by new minus churned, cash by net. */
export function runModel(inputs: ModelInputs, name: ScenarioOutput["name"]): ScenarioOutput {
  const price = inputs.pricePerCustomerCents.value;
  const per = inputs.contributionPerCustomerCents.value;
  const fixed = inputs.fixedCostsCentsPerMonth.value;
  const churn = inputs.churnPctPerMonth.value / 100;
  const shares = inputs.routeShares.value;

  let customers = 0;
  let cash = inputs.startingCashCents.value;
  const rows: MonthRow[] = [];
  for (let month = 1; month <= 12; month += 1) {
    const lost = Math.round(customers * churn);
    customers = customers - lost + inputs.newCustomersPerMonth.value;
    const revenueCents = customers * price;
    const contributionCents = customers * per;
    const netCents = contributionCents - fixed;
    cash += netCents;
    rows.push({
      month,
      customers,
      revenueCents,
      contributionCents,
      fixedCents: fixed,
      netCents,
      cashCents: cash,
      routes: {
        services: Math.round((revenueCents * shares.services) / 100),
        recurring: Math.round((revenueCents * shares.recurring) / 100),
        training: Math.round((revenueCents * shares.training) / 100),
      },
    });
  }
  const firstNegative = rows.find((r) => r.cashCents < 0);
  return {
    name,
    rows,
    breakEvenCustomers: breakEvenCustomers(inputs),
    runwayMonths: firstNegative ? firstNegative.month - 1 : 12,
    firstMonthAtBreakEven: rows.find((r) => r.netCents >= 0)?.month ?? null,
    minCashCents: Math.min(...rows.map((r) => r.cashCents)),
  };
}

const usd = (cents: number): string =>
  `${cents < 0 ? "-" : ""}$${(Math.abs(cents) / 100).toFixed(2)}`;

/** The shared inputs (all from the repo, labelled), per scenario. */
export function baseInputs(): Omit<ModelInputs, "newCustomersPerMonth" | "churnPctPerMonth"> {
  return {
    startingCashCents: {
      value: 0,
      label: "assumed",
      source: "no outside money recorded; bootstrap (the founder confirms the cash on hand)",
    },
    pricePerCustomerCents: {
      value: 5400,
      label: "assumed",
      source: "PKR 15,000/month at an assumed 278 PKR/USD (unit-economics.md); per-close pricing is the founder's decision",
    },
    contributionPerCustomerCents: {
      value: 4818,
      label: "assumed",
      source: "Contribution II per customer from demo rows (unit-economics.md) - demo rows and assumed prices, not bills",
    },
    fixedCostsCentsPerMonth: {
      value: 187000,
      label: "assumed",
      source:
        "founders' pay $1,500 + expert review $300 + hosting $20 + tools $50 = $1,870/month (all assumed; hosting is $0 today on free plans)",
    },
    routeShares: {
      value: { services: 100, recurring: 0, training: 0 },
      label: "assumed",
      source:
        "today: the work per close only. Recurring grows as shops stay; training only after deployments (no deployments yet)",
    },
  };
}

export function scenarios(): ModelInputs[] {
  const base = baseInputs();
  return [
    { ...base, newCustomersPerMonth: { value: 1, label: "assumed", source: "slow" }, churnPctPerMonth: { value: 2, label: "assumed", source: "slow" } },
    { ...base, newCustomersPerMonth: { value: 2, label: "assumed", source: "expected" }, churnPctPerMonth: { value: 1, label: "assumed", source: "expected" } },
    { ...base, newCustomersPerMonth: { value: 4, label: "assumed", source: "fast" }, churnPctPerMonth: { value: 0.5, label: "assumed", source: "fast" } },
  ];
}

function print(): void {
  const names: ScenarioOutput["name"][] = ["slow", "expected", "fast"];
  const outputs = scenarios().map((inputs, i) => runModel(inputs, names[i]!));
  for (const out of outputs) {
    console.log(`\n=== ${out.name} - break-even ${out.breakEvenCustomers} shops ===`);
    console.log("month  shops  revenue     contribution  fixed      net        cash");
    for (const r of out.rows) {
      console.log(
        `${String(r.month).padStart(5)}  ${String(r.customers).padStart(5)}  ${usd(r.revenueCents).padStart(9)}  ${usd(r.contributionCents).padStart(12)}  ${usd(r.fixedCents).padStart(9)}  ${usd(r.netCents).padStart(9)}  ${usd(r.cashCents).padStart(9)}`,
      );
    }
    console.log(
      `runway: ${out.runwayMonths} month(s) of cash · first month at break-even: ${out.firstMonthAtBreakEven ?? "not within the year"} · lowest cash: ${usd(out.minCashCents)}`,
    );
    const last = out.rows[out.rows.length - 1];
    if (last) {
      console.log(
        `month ${last.month} routes: services ${usd(last.routes.services)}, recurring ${usd(last.routes.recurring)}, training ${usd(last.routes.training)}`,
      );
    }
  }
  console.log(
    "\nEvery number above is a labelled assumption or a repo measurement - see the source of each input in baseInputs().",
  );
}

const isMain =
  typeof process !== "undefined" && process.argv?.[1]?.endsWith("financial-model.ts");
if (isMain) print();
