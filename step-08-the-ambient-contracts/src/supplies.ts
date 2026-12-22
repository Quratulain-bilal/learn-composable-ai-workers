export type SuppliesLine = { vendor: string; amount: number; category: string };

export type SuppliesMonth = {
  month: string;
  currency: "PKR";
  total: number;
  lines: SuppliesLine[];
};

const DATA: Record<string, SuppliesLine[]> = {
  "2026-09": [
    { vendor: "Vendor A", amount: 32000, category: "fabric" },
    { vendor: "Vendor B", amount: 18000, category: "thread" },
  ],
  "2026-10": [
    { vendor: "Vendor A", amount: 41000, category: "fabric" },
    { vendor: "Vendor C", amount: 9000, category: "packaging" },
  ],
  "2026-11": [
    { vendor: "Vendor A", amount: 55000, category: "fabric" },
    { vendor: "Vendor B", amount: 27000, category: "thread" },
    { vendor: "Vendor C", amount: 18000, category: "packaging" },
  ],
};

export function spendOnSupplies(month: string): SuppliesMonth {
  const lines = DATA[month] ?? [];
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return { month, currency: "PKR", total, lines };
}

export const NOVEMBER_TOTAL = spendOnSupplies("2026-11").total;
