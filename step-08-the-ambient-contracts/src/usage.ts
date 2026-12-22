/**
 * Usage rows (step 25, book 35.6): one row per model/tool call for a job,
 * with one correlation ID that follows the job through the worker, the
 * Workflow, the MCP server and the logs. The company always comes from the
 * verified TenantContext — never from tool input.
 *
 * Two stores implement the interface: MemoryUsageStore is the local stand-in
 * (tests, local, and any worker without the secret), and NeonUsageStore
 * (`src/neon/usage-store.ts`) writes the same shape to the `usage_rows` table
 * (`migrations/0025_usage_rows.sql`, RLS on `app.current_company_id`). The
 * caller picks: a worker with `NEON_DATABASE_URL` persists, one without it
 * says so in the brief's missing reasons rather than inventing a number.
 */

export type UsageKind =
  | "tool_call"
  | "workflow_step"
  | "model_call"
  | "close"
  | "review";

export type UsageOutcome = "accepted" | "corrected" | "refused" | "unknown";

export interface UsageRow {
  /** One ID per job; the same value appears on every row of that job. */
  correlationId: string;
  companyId: string;
  /** Workflow instance / task id when the call belongs to a long job. */
  jobId?: string;
  kind: UsageKind;
  /** Tool or step name — never free-text contents. */
  name: string;
  model?: string;
  tokensIn: number;
  tokensOut: number;
  /** Exact decimal as a string; never a float (DSoR money rule). */
  costMicroUsd: string;
  reviewMinutes: number;
  outcome: UsageOutcome;
  at: string;
  /** Wall time of the call in milliseconds (step 35 service levels). */
  durationMs?: number;
}

export interface UsageStore {
  put(row: UsageRow): Promise<void>;
  /** Company-scoped read for the weekly report. Never returns other tenants. */
  listForCompany(companyId: string): Promise<UsageRow[]>;
  listAll(): Promise<UsageRow[]>;
  /** Rows with `from <= at < to` (ISO strings), oldest first — the brief's week window. */
  listBetween(from: string, to: string): Promise<UsageRow[]>;
}

/** In-memory store for tests and local; Neon replaces it when the secret is set. */
export class MemoryUsageStore implements UsageStore {
  private readonly rows: UsageRow[] = [];

  async put(row: UsageRow): Promise<void> {
    this.rows.push({ ...row });
  }

  async listForCompany(companyId: string): Promise<UsageRow[]> {
    return this.rows.filter((r) => r.companyId === companyId).map((r) => ({ ...r }));
  }

  async listAll(): Promise<UsageRow[]> {
    return this.rows.map((r) => ({ ...r }));
  }

  async listBetween(from: string, to: string): Promise<UsageRow[]> {
    return this.rows
      .filter((r) => r.at >= from && r.at < to)
      .map((r) => ({ ...r }));
  }
}

let usageCorrelationCounter = 0;

/** Fresh correlation ID for a job or call. Prefer passing an existing one. */
export function newCorrelationId(): string {
  usageCorrelationCounter += 1;
  return `corr-${Date.now()}-${usageCorrelationCounter}`;
}

export interface RecordUsageInput {
  correlationId: string;
  companyId: string;
  jobId?: string;
  kind: UsageKind;
  name: string;
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  costMicroUsd?: string;
  reviewMinutes?: number;
  outcome?: UsageOutcome;
  durationMs?: number;
  now?: Date;
}

/** Append one usage row. Callers must pass the tenant's companyId from ctx. */
export async function recordUsage(
  store: UsageStore,
  input: RecordUsageInput,
): Promise<UsageRow> {
  const row: UsageRow = {
    correlationId: input.correlationId,
    companyId: input.companyId,
    ...(input.jobId ? { jobId: input.jobId } : {}),
    kind: input.kind,
    name: input.name,
    ...(input.model ? { model: input.model } : {}),
    tokensIn: input.tokensIn ?? 0,
    tokensOut: input.tokensOut ?? 0,
    costMicroUsd: input.costMicroUsd ?? "0",
    reviewMinutes: input.reviewMinutes ?? 0,
    outcome: input.outcome ?? "unknown",
    at: (input.now ?? new Date()).toISOString(),
    ...(input.durationMs !== undefined ? { durationMs: input.durationMs } : {}),
  };
  await store.put(row);
  return row;
}

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  activeCompanies: number;
  jobs: number;
  toolCalls: number;
  costMicroUsd: string;
  /** Share of accepted outcomes among accepted+corrected (book 36.8). */
  acceptedWithoutCorrection: number | null;
  corrected: number;
  accepted: number;
  byCompany: Array<{ companyId: string; jobs: number; costMicroUsd: string }>;
}

function weekBounds(around: Date): { start: Date; end: Date } {
  const d = new Date(around);
  const day = d.getUTCDay();
  const offset = day === 0 ? 6 : day - 1; // Monday start
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - offset));
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return { start, end };
}

/**
 * Weekly report (book 36.8): active companies, jobs, cost, and the share of
 * work a person accepted without correcting (verified-autonomy baseline).
 * Made-up rows are fine for the step 25 demo; the real baseline starts step 26.
 */
export function buildWeeklyReport(rows: UsageRow[], around = new Date()): WeeklyReport {
  const { start, end } = weekBounds(around);
  const inWeek = rows.filter((r) => {
    const t = Date.parse(r.at);
    return t >= start.getTime() && t < end.getTime();
  });

  const companies = new Set(inWeek.map((r) => r.companyId));
  const jobs = new Set(
    inWeek.filter((r) => r.jobId).map((r) => r.jobId as string),
  );
  // A job is counted even without jobId when it is a close/review kind.
  const closeJobs = inWeek.filter((r) => r.kind === "close" || r.kind === "review");
  const jobCount = jobs.size + (jobs.size === 0 ? new Set(closeJobs.map((r) => r.correlationId)).size : 0);

  let cost = 0n;
  for (const r of inWeek) {
    cost += BigInt(r.costMicroUsd || "0");
  }

  const accepted = inWeek.filter((r) => r.outcome === "accepted").length;
  const corrected = inWeek.filter((r) => r.outcome === "corrected").length;
  const decided = accepted + corrected;
  const acceptedWithoutCorrection = decided === 0 ? null : accepted / decided;

  const byCompanyMap = new Map<string, { jobs: number; cost: bigint }>();
  for (const r of inWeek) {
    const cur = byCompanyMap.get(r.companyId) ?? { jobs: 0, cost: 0n };
    if (r.jobId || r.kind === "close" || r.kind === "review") cur.jobs += 1;
    cur.cost += BigInt(r.costMicroUsd || "0");
    byCompanyMap.set(r.companyId, cur);
  }

  return {
    weekStart: start.toISOString().slice(0, 10),
    weekEnd: end.toISOString().slice(0, 10),
    activeCompanies: companies.size,
    jobs: jobCount,
    toolCalls: inWeek.filter((r) => r.kind === "tool_call").length,
    costMicroUsd: cost.toString(),
    acceptedWithoutCorrection,
    corrected,
    accepted,
    byCompany: [...byCompanyMap.entries()].map(([companyId, v]) => ({
      companyId,
      jobs: v.jobs,
      costMicroUsd: v.cost.toString(),
    })),
  };
}

