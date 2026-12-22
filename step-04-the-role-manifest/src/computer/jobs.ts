/**
 * The jobs the computer may run (step 14): fixed scripts in the repo, each
 * with a build-time hash the Worker writes into the output - never read back
 * from the script's own claims. There is no free-form code job: the design
 * call says the tool does not exist, so no policy is needed for it.
 */

export interface JobSpec {
  readonly script: string;
  /** Build-time constant: a run cannot claim another script's hash. */
  readonly scriptHash: string;
}

export const JOB_REGISTRY: Record<string, JobSpec> = {
  "reconcile-bank": { script: "scripts/jobs/reconcile-bank.ts", scriptHash: "sha256:reconcile-bank@v1" },
  "build-workbook": { script: "scripts/jobs/build-workbook.ts", scriptHash: "sha256:build-workbook@v1" },
};

export type JobResult =
  | { readonly ok: true; readonly job: string; readonly script: string; readonly scriptHash: string }
  | { readonly ok: false; readonly reason: string };

/**
 * The one job tool, behind authorize. The model picks a job's name and the
 * input ids; the period, company and input versions come from the task
 * record, never from the model.
 */
export function runJob(input: {
  orgId: string;
  dutyStatus: string;
  job: string;
  inputIds: readonly string[];
  taskRecord: { readonly period: string; readonly company: string; readonly inputVersions: Record<string, string> };
}): JobResult {
  if (input.dutyStatus !== "active") {
    return { ok: false, reason: "the duty is not active: no machine runs for it" };
  }
  const spec = JOB_REGISTRY[input.job];
  if (!spec) {
    // Named jobs only: anything else - including free-form code - does not exist.
    return { ok: false, reason: `no such job: ${input.job}. Only fixed scripts run here` };
  }
  for (const id of input.inputIds) {
    if (!(id in input.taskRecord.inputVersions)) {
      return { ok: false, reason: `input ${id} is not in this task's record` };
    }
  }
  return { ok: true, job: input.job, script: spec.script, scriptHash: spec.scriptHash };
}

// --- The execution ladder, network and keys --------------------------------

/** The order of preference for a job: a tool, a fixed script, the browser, then a person. */
export type Rung = "tool" | "script" | "browser" | "person";

const LADDER: Record<string, Rung> = {
  "fetch-bank-rows": "tool", // bank_transactions already does it
  "reconcile-bank": "script",
  "build-workbook": "script",
  "portal-statement": "browser",
};

/** The cheapest rung that can do the job - a machine starts only below "tool". */
export function chooseRung(job: string): Rung {
  return LADDER[job] ?? "person";
}

/** A machine with no listed hosts reaches no host: the list is the only door. */
export function sandboxCanReach(hostList: readonly string[], host: string): boolean {
  return hostList.some((h) => host === h || host.endsWith(`.${h}`));
}

/** Inside the sandbox there is no key, so asking for one cannot succeed. */
export function requestKeyInsideSandbox(): never {
  throw new Error("no key exists inside the sandbox; an API call goes through the Worker entrypoint");
}
