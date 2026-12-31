/**
 * Step 38: fetch the dashboard's values on the server, as the signed-in
 * person. The model's input names a query from the fixed list; this code
 * decides which tool to call and with what arguments (book 20.10).
 */

import type { ToolResult } from "../tools/execute.ts";
import type { ToolName } from "../tools/index.ts";
import type {
  DashboardPartData,
  DashboardPayload,
  QueryName,
  ShowDashboardInput,
} from "./model.ts";
import { validateLayout } from "./model.ts";

export type SubToolCall = (
  name: ToolName,
  args: Record<string, unknown>,
) => Promise<ToolResult>;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function periodLabel(period: string): string {
  const [y, m] = period.split("-");
  const idx = Number(m) - 1;
  return `${MONTHS[idx] ?? m} ${y}`;
}

/** Exact decimal string ("4250.00") to micro units as BigInt. */
export function toMicro(decimal: string): bigint {
  const [whole = "0", frac = ""] = decimal.split(".");
  return BigInt(whole) * 1_000_000n + BigInt((frac + "000000").slice(0, 6));
}

/** Micro units back to an exact decimal string ("4250.000000"). */
export function fromMicro(micro: bigint): string {
  const sign = micro < 0n ? "-" : "";
  const abs = micro < 0n ? -micro : micro;
  return `${sign}${abs / 1_000_000n}.${(abs % 1_000_000n).toString().padStart(6, "0")}`;
}

function monthsEndingAt(period: string): string[] {
  const [y = 2026, m = 1] = period.split("-").map(Number);
  const out: string[] = [];
  for (let k = 2; k >= 0; k -= 1) {
    const d = new Date(Date.UTC(y, m - 1 - k, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

interface PartDeps {
  call: SubToolCall;
  period?: string;
}

async function dataForQuery(
  query: QueryName,
  { call, period }: PartDeps,
): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  const p = period ?? "";
  switch (query) {
    case "close_status": {
      const r = await call("get_close_status", { period: p });
      return r.ok ? { ok: true, data: r.data } : { ok: false, error: String(r.error) };
    }
    case "open_questions": {
      const r = await call("list_open_questions", { period: p || "2026-11" });
      if (!r.ok) return { ok: false, error: String(r.error) };
      const d = r.data as { questions?: Array<{ id?: string; question?: string }> };
      return {
        ok: true,
        data: {
          items: (d.questions ?? []).map((q) => ({
            id: q.id ?? "",
            label: q.question ?? "",
            tool: "review_open_questions",
            args: { period: p },
          })),
        },
      };
    }
    case "exceptions": {
      const r = await call("list_exceptions", { period: p });
      if (!r.ok) return { ok: false, error: String(r.error) };
      const d = r.data as { exceptions?: Array<{ id?: string; detail?: string }> };
      return {
        ok: true,
        data: {
          items: (d.exceptions ?? []).map((e) => ({
            id: e.id ?? "",
            label: e.detail ?? "",
            tool: "review_open_questions",
            args: { period: p },
          })),
        },
      };
    }
    case "spend_by_category":
    case "spend_by_supplier": {
      // One or two periods, computed in code from the signed-in company's rows.
      const months =
        query === "spend_by_category" ? monthsEndingAt(p).slice(-2) : [p];
      const sums = new Map<string, Map<string, bigint>>();
      for (const month of months) {
        const r = await call("list_transactions", { month });
        if (!r.ok) return { ok: false, error: String(r.error) };
        const entries =
          (r.data as { entries?: Array<{ vendor: string; category: string; amount: string; currency: string }> })
            .entries ?? [];
        for (const e of entries) {
          const key =
            query === "spend_by_category" ? e.category || "uncategorized" : e.vendor;
          const per = sums.get(key) ?? new Map<string, bigint>();
          per.set(e.currency, (per.get(e.currency) ?? 0n) + toMicro(e.amount));
          sums.set(key, per);
        }
      }
      const rows = [...sums.entries()]
        .map(([label, per]) => ({
          label,
          totals: [...per.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([currency, amount]) => ({
              currency,
              amount: amount.toString(),
              // Readable copy: `amount` is in millionths for the screen.
              text: `${currency} ${fromMicro(amount)}`,
            })),
        }))
        .sort((a, b) => {
          const av = a.totals.reduce((s, t) => s + BigInt(t.amount), 0n);
          const bv = b.totals.reduce((s, t) => s + BigInt(t.amount), 0n);
          return av > bv ? -1 : av < bv ? 1 : 0;
        })
        .slice(0, 8);
      return { ok: true, data: { kind: query, period: p, months, rows } };
    }
    case "profit":
    case "cash_position": {
      const question =
        query === "profit"
          ? `What was our profit in ${periodLabel(p)}?`
          : "How much cash do we have?";
      const r = await call("ask_books", {
        question,
        ...(p ? { asOf: `${p}-28` } : {}),
      });
      if (!r.ok) return { ok: false, error: String(r.error) };
      const d = r.data as {
        answer?: string;
        citations?: unknown;
        period?: string;
        asOf?: string;
        abstained?: boolean;
      };
      return {
        ok: true,
        data: {
          answer: d.answer ?? "",
          citations: d.citations ?? [],
          period: d.period ?? p,
          asOf: d.asOf ?? "",
          abstained: d.abstained ?? false,
        },
      };
    }
    case "monthly_spend": {
      const months = monthsEndingAt(p || new Date().toISOString().slice(0, 7));
      const points: Array<{
        month: string;
        totals: Array<{ currency: string; amount: string; text: string }>;
      }> = [];
      for (const month of months) {
        const r = await call("list_transactions", { month });
        if (!r.ok) return { ok: false, error: String(r.error) };
        const entries = (r.data as { entries?: Array<{ amount: string; currency: string }> }).entries ?? [];
        const sums = new Map<string, bigint>();
        for (const e of entries) {
          sums.set(e.currency, (sums.get(e.currency) ?? 0n) + toMicro(e.amount));
        }
        points.push({
          month,
          totals: [...sums.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([currency, micro]) => ({
              currency,
              amount: micro.toString(),
              // Readable copy: `amount` is in millionths for the screen.
              text: `${currency} ${fromMicro(micro)}`,
            })),
        });
      }
      return { ok: true, data: { points, amountUnit: "millionths (1/1,000,000): read text, not amount" } };
    }
    default:
      return { ok: false, error: `Unknown query '${query}'.` };
  }
}

export async function fetchDashboardPayload(
  call: SubToolCall,
  input: ShowDashboardInput,
  asOf: string,
): Promise<{ ok: true; payload: DashboardPayload } | { ok: false; error: string }> {
  const valid = validateLayout(input);
  if (!valid.ok) return valid;
  const parts: DashboardPartData[] = [];
  for (const p of input.parts) {
    const r = await dataForQuery(p.query, { call, period: p.period });
    if (!r.ok) return { ok: false, error: `Could not fetch '${p.query}': ${r.error}` };
    parts.push({ part: p.part, query: p.query, ...(p.period ? { period: p.period } : {}), data: r.data });
  }
  return {
    ok: true,
    payload: { title: input.title, asOf, answer: input.answer, parts },
  };
}
