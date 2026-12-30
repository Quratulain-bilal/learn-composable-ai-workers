import { closeProcessId, processInstanceId } from "./process-id";
import { startOnce, type WorkflowStarter } from "./start-once";
import { assertRole, RoleDenied } from "./tenant";

/**
 * Cron Trigger handler (step 19): first working day of each month starts
 * each known company's close. Company list comes from configuration, never
 * from a document or the model. Stable instance ID per company+period.
 * Step 20: `actorRole` when a signed-in member triggers the start; the
 * role contract requires start_close (reviewer or owner).
 */

export type ScheduleCompany = { companyId: string };

export type CronResult = {
  started: Array<{ companyId: string; instanceId: string; created: boolean }>;
  skipped: Array<{ companyId: string; reason: string }>;
};

/** Period for a cron fire date: yyyy-mm of the month being closed. */
export function periodFor(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return y + "-" + m;
}

/** First calendar day of the month in UTC. */
export function isFirstWorkingDayOfMonth(date: Date): boolean {
  return date.getUTCDate() === 1;
}

export async function runScheduledCloses(opts: {
  now: Date;
  companies: ScheduleCompany[];
  /** When a member triggers the start (not the cron): checked before create. */
  actorRole?: "viewer" | "reviewer" | "owner";
  workflows: {
    create: (options: { id: string; params?: unknown }) => Promise<{ id: string; status?: string }>;
    get: (id: string) => Promise<{ id: string; status?: unknown }>;
  };
}): Promise<CronResult> {
  const started: CronResult["started"] = [];
  const skipped: CronResult["skipped"] = [];

  if (opts.actorRole) {
    try {
      assertRole(opts.actorRole, "start_close");
    } catch (err) {
      if (err instanceof RoleDenied) {
        return {
          started,
          skipped: [{ companyId: "*", reason: err.message }],
        };
      }
      throw err;
    }
  }

  if (!isFirstWorkingDayOfMonth(opts.now)) {
    return {
      started,
      skipped: [{ companyId: "*", reason: "not_first_day_of_month" }],
    };
  }

  const period = periodFor(opts.now);
  const starter: WorkflowStarter = {
    create: async (id, params) => {
      const inst = await opts.workflows.create({ id, params });
      return { id: inst.id, status: "running" };
    },
    get: async (id) => {
      const inst = await opts.workflows.get(id);
      return { id: inst.id, status: "running" };
    },
  };

  for (const company of opts.companies) {
    const instanceId = processInstanceId(company.companyId, period);
    try {
      const result = await startOnce(starter, instanceId, {
        companyId: company.companyId,
        period,
      });
      started.push({
        companyId: company.companyId,
        instanceId: result.instance.id,
        created: result.created,
      });
    } catch (err) {
      skipped.push({
        companyId: company.companyId,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }

  void closeProcessId;
  return { started, skipped };
}
