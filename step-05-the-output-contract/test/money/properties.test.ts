import { describe, expect, it } from "vitest";
import {
  addDays,
  compareDates,
  daysInMonth,
  formatAmount,
  formatCivilDate,
  money,
  parseAmount,
  parseCivilDate,
  payrollCheck,
  transferState,
  verifyOptions,
  type CivilDate,
} from "../../src/money/index.ts";

// Property tests without a dependency: a seeded generator and invariants
// that must hold for every input, not only the reference day's.

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20270303);
const whole = (max: number): number => Math.floor(random() * max);

describe("money properties", () => {
  it("formats and parses back to the same whole-rupee amount", () => {
    for (let i = 0; i < 200; i++) {
      const value = money(whole(100_000_000) * 100);
      expect(parseAmount(formatAmount(value))).toEqual(value);
    }
  });

  it("adding days then removing them returns the same date", () => {
    for (let i = 0; i < 200; i++) {
      const date: CivilDate = {
        year: 2026 + whole(5),
        month: 1 + whole(12),
        day: 1,
      };
      const safe = { ...date, day: 1 + whole(daysInMonth(date.year, date.month)) };
      const days = whole(400) - 200;
      expect(compareDates(addDays(addDays(safe, days), -days), safe)).toBe(0);
    }
  });

  it("the payroll rule is exactly balanceOnPayday >= payroll", () => {
    for (let i = 0; i < 200; i++) {
      const opening = whole(500_000) * 100;
      const payroll = whole(200_000) * 100;
      const check = payrollCheck({
        opening: money(opening),
        payday: parseCivilDate("2027-03-05"),
        payroll: money(payroll),
        payments: [],
      });
      expect(check.covered).toBe(opening >= payroll);
    }
  });

  it("never offers an option that would leave payday below payroll", () => {
    for (let i = 0; i < 300; i++) {
      const opening = whole(400_000) * 100;
      const payment = whole(300_000) * 100;
      const payroll = whole(200_000) * 100;
      const outcome = verifyOptions(
        [
          {
            id: "pay",
            description: "pay the invoice",
            kind: "pay",
            payment: { amount: money(payment), date: parseCivilDate("2027-03-04") },
          },
        ],
        {
          tenant: "org:sunrise-bakery",
          bank: {
            balance: money(opening),
            asOf: "2027-03-03T08:00:00+05:00",
            sourceId: "bank/row",
            tenant: "org:sunrise-bakery",
          },
          payroll: money(payroll),
          payday: parseCivilDate("2027-03-05"),
        },
      );
      if (opening - payment < payroll) {
        expect(outcome.verified, `opening ${opening} payment ${payment} payroll ${payroll}`).toHaveLength(0);
        expect(outcome.dropped).toHaveLength(1);
      } else {
        expect(outcome.verified).toHaveLength(1);
      }
    }
  });

  it("a same-day transfer is open exactly before 15:00 Pakistan time", () => {
    for (let hour = 0; hour < 24; hour++) {
      const now = `2027-03-03T${String(hour).padStart(2, "0")}:00:00+05:00`;
      expect(transferState(parseCivilDate("2027-03-03"), now)).toBe(hour < 15 ? "open" : "closed");
    }
  });

  it("every day past a month's length is refused, never rolled forward", () => {
    for (const [year, month] of [
      [2027, 2],
      [2028, 2],
      [2027, 4],
      [2027, 12],
    ] as const) {
      const length = daysInMonth(year, month);
      expect(() =>
        parseCivilDate(`${year}-${String(month).padStart(2, "0")}-${String(length + 1).padStart(2, "0")}`),
      ).toThrow();
      expect(formatCivilDate(parseCivilDate(`${year}-${String(month).padStart(2, "0")}-${String(length).padStart(2, "0")}`))).toContain(String(year));
    }
  });
});
