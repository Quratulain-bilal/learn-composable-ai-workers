import type { SqlQuery } from "../dsor/adapters/native-neon";

/**
 * Step 35's load seed: the 100 made-up shops and their 100 November rows,
 * written to Neon instead of per-isolate memory, so the run measures the
 * database as well as the platform.
 *
 * Deterministic (every isolate reads the same rows), idempotent (safe to run
 * on every isolate start) and synthetic - made-up vendors only, never real
 * people or customer data. Invisible without a matching load-owner
 * membership.
 */

export const LOAD_COMPANIES = 100;
export const LOAD_ROWS_PER_COMPANY = 100;
/** Rows per INSERT: 500 rows x 7 parameters = 3,500 parameters, well inside
 * Postgres' 65,535 parameter limit and small enough for one HTTP body. */
const INSERT_CHUNK = 500;

/** `co-load-001` ... `co-load-100`. */
export function loadCompanyId(index: number): string {
  return `co-load-${String(index).padStart(3, "0")}`;
}

/** The made-up owner of shop N. */
export function loadOwner(index: number): string {
  return `load-owner-${index}`;
}

/** Only the load companies run on Neon; everything else keeps the live door. */
export function isLoadCompany(companyId: string): boolean {
  return /^co-load-\d{3}$/.test(companyId);
}

export interface LoadTransaction {
  id: string;
  company_id: string;
  date: string;
  vendor: string;
  amount: string;
  currency: string;
  category: string;
}

/** The 100 November rows of shop N, the same shape every isolate writes. */
export function loadTransactions(index: number): LoadTransaction[] {
  const rows: LoadTransaction[] = [];
  for (let j = 1; j <= LOAD_ROWS_PER_COMPANY; j++) {
    rows.push({
      id: `load-${index}-${j}`,
      company_id: loadCompanyId(index),
      date: `2026-11-${String(((j - 1) % 28) + 1).padStart(2, "0")}`,
      vendor: `Load Vendor ${index}-${j}`,
      amount: `${100 + ((index * j) % 900)}.00`,
      currency: j % 10 === 0 ? "USD" : "PKR",
      category: ["supplies", "utilities", "rent", "wages"][j % 4] ?? "supplies",
    });
  }
  return rows;
}

export interface LoadSeedResult {
  /** false when the rows were already in Neon and nothing was written. */
  wrote: boolean;
  companies: number;
  rows: number;
}

function placeholders(count: number, offset: number): string {
  const slots: string[] = [];
  for (let i = 0; i < count; i++) slots.push(`$${offset + i + 1}`);
  return `(${slots.join(", ")})`;
}

/**
 * Write the memberships first (the door re-checks the membership before it
 * reads a row), then the transactions in chunks. Every statement is
 * conflict-safe, so a second isolate - or a re-run after a partial write -
 * adds nothing twice.
 */
export async function seedLoadCompanies(query: SqlQuery): Promise<LoadSeedResult> {
  const wanted = LOAD_COMPANIES * LOAD_ROWS_PER_COMPANY;
  const seen = await query<{ companies: number; rows: number }>(
    `SELECT count(DISTINCT company_id)::int AS companies, count(*)::int AS rows
       FROM transactions WHERE company_id LIKE 'co-load-%'`,
  );
  const present = seen[0];
  const companies = Number(present?.companies ?? 0);
  const rows = Number(present?.rows ?? 0);
  if (companies >= LOAD_COMPANIES && rows >= wanted) {
    return { wrote: false, companies, rows };
  }

  const memberParams: unknown[] = [];
  const memberSlots: string[] = [];
  for (let i = 1; i <= LOAD_COMPANIES; i++) {
    memberParams.push(loadCompanyId(i), loadOwner(i), "owner");
    memberSlots.push(placeholders(3, memberParams.length - 3));
  }
  await query(
    `INSERT INTO memberships (company_id, user_id, role)
     VALUES ${memberSlots.join(", ")}
     ON CONFLICT DO NOTHING`,
    memberParams,
  );

  const all: LoadTransaction[] = [];
  for (let i = 1; i <= LOAD_COMPANIES; i++) all.push(...loadTransactions(i));
  for (let start = 0; start < all.length; start += INSERT_CHUNK) {
    const chunk = all.slice(start, start + INSERT_CHUNK);
    const params: unknown[] = [];
    const slots: string[] = [];
    for (const t of chunk) {
      params.push(t.id, t.company_id, t.date, t.vendor, t.amount, t.currency, t.category);
      slots.push(placeholders(7, params.length - 7));
    }
    await query(
      `INSERT INTO transactions (id, company_id, date, vendor, amount, currency, category)
       VALUES ${slots.join(", ")}
       ON CONFLICT (id) DO NOTHING`,
      params,
    );
  }

  return { wrote: true, companies: LOAD_COMPANIES, rows: all.length };
}
