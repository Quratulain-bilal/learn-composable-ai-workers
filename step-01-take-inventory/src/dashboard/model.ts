/**
 * Step 38: dashboard model - the approved parts and the fixed list of data
 * queries. The model chooses a layout from these enums; it never names a
 * company, SQL or a filter expression (book 20.10).
 */

import { z } from "zod";

export const PART_NAMES = [
  "status_board",
  "comparison",
  "trend",
  "action_list",
  "figure",
] as const;
export type PartName = (typeof PART_NAMES)[number];

export const QUERY_NAMES = [
  "close_status",
  "open_questions",
  "exceptions",
  "spend_by_category",
  "spend_by_supplier",
  "profit",
  "cash_position",
  "monthly_spend",
] as const;
export type QueryName = (typeof QUERY_NAMES)[number];

/** Which queries each approved part may show. */
export const PART_QUERIES: Record<PartName, readonly QueryName[]> = {
  status_board: ["close_status"],
  comparison: ["spend_by_category", "spend_by_supplier", "profit"],
  trend: ["monthly_spend"],
  action_list: ["open_questions", "exceptions"],
  figure: ["cash_position", "profit"],
};

/** Queries that need a period (YYYY-MM) from the model. */
export const QUERIES_NEEDING_PERIOD: readonly QueryName[] = [
  "close_status",
  "exceptions",
  "spend_by_category",
  "spend_by_supplier",
  "profit",
];

export const dashboardPartInput = z.object({
  part: z
    .enum(PART_NAMES)
    .describe(
      "Which approved screen part to show: status_board (close status), comparison (spend by category/supplier, profit), trend (spend across months), action_list (rows to act on), figure (one number).",
    ),
  query: z
    .enum(QUERY_NAMES)
    .describe(
      "Which data to show; must be allowed for the part. status_board: close_status; comparison: spend_by_category, spend_by_supplier, profit; trend: monthly_spend; action_list: open_questions, exceptions; figure: cash_position, profit.",
    ),
  period: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM")
    .describe(
      "Month as YYYY-MM, required for close_status, exceptions, spend_by_category, spend_by_supplier and profit.",
    )
    .optional(),
});

export const showDashboardInput = z.object({
  /** Short title for the screen. */
  title: z.string().min(1).max(80).describe("A short title for the screen."),
  /**
   * The complete text answer - always present, for AI apps that show no
   * screens (20.9). The screen adds to it, never replaces it.
   */
  answer: z
    .string()
    .min(1)
    .max(1500)
    .describe("The complete answer in words; apps without screens show only this."),
  parts: z
    .array(dashboardPartInput)
    .min(1)
    .max(4)
    .describe("One to four parts; each chooses one data query from the fixed list."),
});

export type ShowDashboardInput = z.infer<typeof showDashboardInput>;

export interface DashboardPartData {
  part: PartName;
  query: QueryName;
  period?: string;
  data: unknown;
}

/** What the host pushes into the sandboxed screen. Identifiers only. */
export interface DashboardPayload {
  title: string;
  asOf: string;
  answer: string;
  parts: DashboardPartData[];
}

/** Check the pairing and the period rule; a pure function, easy to test. */
export function validateLayout(
  input: ShowDashboardInput,
): { ok: true } | { ok: false; error: string } {
  for (const p of input.parts) {
    if (!PART_QUERIES[p.part].includes(p.query)) {
      return {
        ok: false,
        error: `The part '${p.part}' may not show '${p.query}'. Allowed: ${PART_QUERIES[p.part].join(", ")}.`,
      };
    }
    if (QUERIES_NEEDING_PERIOD.includes(p.query) && !p.period) {
      return {
        ok: false,
        error: `The query '${p.query}' needs a period (YYYY-MM).`,
      };
    }
  }
  return { ok: true };
}
