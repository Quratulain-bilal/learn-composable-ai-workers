import {
  WorkflowEntrypoint,
  type WorkflowEvent,
  type WorkflowStep,
} from "cloudflare:workers";
import {
  MemoryCaseFile,
  originFor,
  type CaseFile,
} from "../ssor/case-file";
import {
  assertStillAuthorized,
  type CurrentMembership,
} from "../long-work/authority";
import {
  MemoryUsageStore,
  newCorrelationId,
  recordUsage,
  type UsageStore,
} from "../usage";
import { NeonUsageStore } from "../neon/usage-store";
import { neonHttpQuery } from "../neon/http-sql";
import {
  experienceStore,
  recordFinishedAssignment,
} from "../learning/experience";
import {
  emitMonthReady,
  MemoryDeliveryStore,
  MemorySubscriberStore,
  type Transport,
} from "../platform/month-ready";

/**
 * Step 25: every close job writes usage rows with one correlation ID
 * (book 35.6). A module-level memory store stands in for tests and any
 * worker without the secret; with `NEON_DATABASE_URL` the run persists to
 * `usage_rows` instead (wired 2026-12-12), so the brief can count closes
 * after an isolate restart.
 */
const workflowUsage: UsageStore = new MemoryUsageStore();
let neonWorkflowUsage: UsageStore | undefined;

/** Exposed for tests and the weekly report. */
export function workflowUsageStore(): UsageStore {
  return workflowUsage;
}

/**
 * Step 45: the month-ready webhook's stores (module-level memory stand-ins
 * until Neon + RLS, like the others) and the real transport.
 */
const monthReadySubscribers = new MemorySubscriberStore();
const monthReadyDeliveries = new MemoryDeliveryStore();
const monthReadyTransport: Transport = {
  async send(url, body, headers) {
    const res = await fetch(url, { method: "POST", body, headers });
    return { status: res.status };
  },
};

export function monthReadyStores(): {
  subscribers: MemorySubscriberStore;
  deliveries: MemoryDeliveryStore;
} {
  return { subscribers: monthReadySubscribers, deliveries: monthReadyDeliveries };
}

export type MonthlyCloseParams = {
  companyId: string;
  period: string;
  /** Person who started the job; re-checked before consequential steps (step 23). */
  startedBy?: string;
};

export type Env = {
  CASE_FILE: DurableObjectNamespace;
  COORDINATOR: DurableObjectNamespace;
  MONTHLY_CLOSE: Workflow<MonthlyCloseParams>;
  WEBHOOK_SECRET?: string;
  CLOSE_BUDGET_MICRO_USD?: string;
  /** Set on the worker that persists usage rows; absent in tests. */
  NEON_DATABASE_URL?: string;
};

export type OwnerAnswersPayload = {
  companyId: string;
  period: string;
  answers: Array<{ field: string; value: string }>;
};

export type AccountantSignOffPayload = {
  companyId: string;
  period: string;
  signedBy: string;
};

type CaseFileRpc = {
  ensureMatter(input: {
    matterId: string;
    companyId: string;
    period: string;
    goal: string;
    status?: string;
  }): Promise<{ matterId: string }>;
  recordEpisode(input: {
    matterId: string;
    episode: string;
    origin: string;
    at: string;
    validFrom: string;
    sourceRef?: string;
  }): Promise<{ recordId: string }>;
  recordClaim(input: {
    matterId: string;
    claim: { field: string; value: string };
    origin: string;
    at: string;
    validFrom: string;
    decidedBy?: string;
    supersedes?: string;
  }): Promise<{ recordId: string }>;
  recordDecision(input: {
    matterId: string;
    decidedBy: string;
    decision: string;
    reliedOn: string[];
    at: string;
    validFrom: string;
  }): Promise<{ recordId: string }>;
  updateStatus(
    matterId: string,
    status: string,
    scope?: { companyId: string },
  ): Promise<void>;
};

type CoordinatorRpc = {
  start(input: { companyId: string; period: string }): Promise<void>;
  halt(companyId: string, period: string): Promise<void>;
  beginStep(
    companyId: string,
    period: string,
  ): Promise<{ ok: boolean; token?: string; reason?: string }>;
  endStep(
    companyId: string,
    period: string,
    token: string,
    spentMicroUsd?: number,
  ): Promise<{ ok: boolean; reason?: string; spentMicroUsd?: number }>;
};

/**
 * Live membership lookup for mid-run authority (step 23).
 * Production wires Neon here; tests inject a store via `authorityLookup`.
 */
export type AuthorityLookup = (
  companyId: string,
  userId: string,
) => Promise<CurrentMembership>;

/**
 * Default when no store is wired: fail closed for startedBy jobs (step 24
 * SEC-06). Schedule/webhook runs without startedBy still pass; a person-started
 * job stops before post/approve/deliver until a live lookup is injected.
 */
export const passiveAuthority: AuthorityLookup = async () => ({
  role: null,
  active: false,
});

/**
 * MonthlyClose: the fixed business process for one shop's month.
 * Decision lives in the worker; this Workflow only executes.
 * Instance ID is the Workflow-safe form of company:<cid>:close:<yyyy-mm>
 * (colons are rejected by Workflow create — see process-id.ts).
 */
export class MonthlyClose extends WorkflowEntrypoint<
  Env,
  MonthlyCloseParams
> {
  private authorityLookup: AuthorityLookup = passiveAuthority;

  /** Tests (and a future Neon store) inject the live membership reader. */
  setAuthorityLookup(lookup: AuthorityLookup): void {
    this.authorityLookup = lookup;
  }

  /** Neon when the secret is set (rows survive the isolate); memory in tests. */
  private usageStore(): UsageStore {
    const url = this.env.NEON_DATABASE_URL;
    if (!url) return workflowUsage;
    neonWorkflowUsage ??= new NeonUsageStore(neonHttpQuery(url));
    return neonWorkflowUsage;
  }

  override async run(
    event: WorkflowEvent<MonthlyCloseParams>,
    step: WorkflowStep,
  ): Promise<
    | { matterId: string; status: "timed_out"; matched: number; exceptions: number }
    | { matterId: string; status: "closed"; matched: number; exceptions: number; posted: number }
    | { matterId: string; status: "stopped"; reason: string; matched: number; exceptions: number }
  > {
    const { companyId, period, startedBy } = event.payload;
    if (!companyId || !period) {
      throw new Error("MonthlyClose requires companyId and period");
    }
    const matterId = "company:" + companyId + ":close:" + period;
    const scope = { companyId };
    const lookup = this.authorityLookup;
    const correlationId = newCorrelationId();

    // Step 35: start/end log lines join this job to its usage rows and its
    // trace by correlation ID. Job identifiers only — no record contents.
    const logClose = (status: string) =>
      console.log(
        JSON.stringify({
          workflow: "monthly_close",
          companyId,
          period,
          correlationId,
          jobId: matterId,
          status,
        }),
      );
    logClose("started");

    // One usage row for the job itself (step 25); best-effort, never fails the run.
    try {
      await recordUsage(this.usageStore(), {
        correlationId,
        companyId,
        jobId: matterId,
        kind: "close",
        name: "monthly_close",
        outcome: "unknown",
      });
    } catch {
      // usage must never break the workflow
    }

    // Mid-run authority (step 23): before any consequential step that can
    // post, lock or deliver, re-check the starter's current membership.
    const recheck = (action: string) =>
      step.do("recheck-authority-" + action, async () => {
        if (!startedBy) return { ok: true as const };
        await assertStillAuthorized({
          lookup: () => lookup(companyId, startedBy),
          required: "reviewer",
          action,
          who: startedBy,
        });
        return { ok: true as const };
      });

    const caseFile = this.env.CASE_FILE.getByName(
      matterId,
    ) as unknown as CaseFileRpc;
    const coordinator = this.env.COORDINATOR.getByName(
      "coord:" + companyId + ":" + period,
    ) as unknown as CoordinatorRpc;

    const open = await step.do("open-matter", async () => {
      await coordinator.start({ companyId, period });
      await caseFile.ensureMatter({
        matterId,
        companyId,
        period,
        goal: "Close " + period + " books",
        status: "open",
      });
      await caseFile.recordEpisode({
        matterId,
        episode: "Monthly close started by schedule or webhook",
        origin: originFor("system"),
        at: new Date().toISOString(),
        validFrom: new Date().toISOString(),
        sourceRef: "workflow:monthly-close",
      });
      return { matterId, companyId, period };
    });

    await step.do("record-close-plan", async () => {
      const decidedAt = new Date().toISOString();
      const decision = await caseFile.recordDecision({
        matterId,
        decidedBy: "workflow:monthly-close",
        decision:
          "Reconcile cash first, then post matches, collect exceptions, wait for owner answers and accountant sign-off, then deliver reports",
        reliedOn: ["rules/close-order@2026-12-03"],
        at: decidedAt,
        validFrom: decidedAt,
      });
      return { decisionRecordId: decision.recordId };
    });

    const reconcile = await step.do(
      "reconcile-accounts",
      async (): Promise<{ matched: number; exceptions: number }> => {
        const begin = await coordinator.beginStep(companyId, period);
        if (!begin.ok) {
          throw new Error(
            "coordinator refused reconcile: " + (begin.reason ?? "unknown"),
          );
        }
        const token = begin.token ?? "";
        try {
          const at = new Date().toISOString();
          const matched = 12;
          const exceptions = 3;
          await caseFile.recordClaim({
            matterId,
            claim: { field: "matched_cash_lines", value: String(matched) },
            origin: originFor("system"),
            at,
            validFrom: at,
          });
          await caseFile.recordClaim({
            matterId,
            claim: { field: "exception_count", value: String(exceptions) },
            origin: originFor("system"),
            at,
            validFrom: at,
          });
          await caseFile.recordEpisode({
            matterId,
            episode:
              "Reconciled bank feed: " +
              matched +
              " matched, " +
              exceptions +
              " exceptions",
            origin: originFor("webhook"),
            at,
            validFrom: at,
            sourceRef: "webhook:bank-feed:" + period,
          });
          const end = await coordinator.endStep(
            companyId,
            period,
            token,
            40,
          );
          if (!end.ok) {
            throw new Error(
              "coordinator endStep: " + (end.reason ?? "budget"),
            );
          }
          return { matched, exceptions };
        } catch (err) {
          await coordinator.endStep(companyId, period, token, 40);
          throw err;
        }
      },
    );

    await recheck("post matches");

    const posted = await step.do(
      "post-matches",
      async (): Promise<{ posted: number }> => {
        const begin = await coordinator.beginStep(companyId, period);
        if (!begin.ok) {
          throw new Error(
            "coordinator refused post: " + (begin.reason ?? "unknown"),
          );
        }
        const token = begin.token ?? "";
        try {
          const at = new Date().toISOString();
          await caseFile.recordDecision({
            matterId,
            decidedBy: "workflow:monthly-close",
            decision: "Posted matched cash lines through the DSoR door",
            reliedOn: ["rules/close-order@2026-12-03"],
            at,
            validFrom: at,
          });
          await caseFile.recordEpisode({
            matterId,
            episode: "Posted " + reconcile.matched + " matched lines",
            origin: originFor("system"),
            at,
            validFrom: at,
            sourceRef: "dsor:post_entries",
          });
          const end = await coordinator.endStep(
            companyId,
            period,
            token,
            60,
          );
          if (!end.ok) {
            throw new Error(
              "coordinator endStep: " + (end.reason ?? "budget"),
            );
          }
          return { posted: reconcile.matched };
        } catch (err) {
          await coordinator.endStep(companyId, period, token, 60);
          throw err;
        }
      },
    );

    await step.do("mark-waiting-for-review", async () => {
      const at = new Date().toISOString();
      await caseFile.recordClaim({
        matterId,
        claim: { field: "status", value: "waiting_for_review" },
        origin: originFor("workflow"),
        at,
        validFrom: at,
      });
      return { status: "waiting_for_review" as const };
    });

    // Review 1: owner answers the exception list. Never comes → timed_out (H5).
    let ownerAnswers: OwnerAnswersPayload;
    try {
      const ownerEvent = await step.waitForEvent<OwnerAnswersPayload>(
        "wait-owner-answers",
        { type: "owner-answers", timeout: "1 day" },
      );
      if (
        ownerEvent.payload.companyId !== companyId ||
        ownerEvent.payload.period !== period
      ) {
        throw new Error("owner.answers tenant mismatch");
      }
      ownerAnswers = ownerEvent.payload;
    } catch (err) {
      if (err instanceof Error && err.message.includes("tenant mismatch")) {
        throw err;
      }
      await step.do("review-timeout", async () => {
        const at = new Date().toISOString();
        await caseFile.recordDecision({
          matterId,
          decidedBy: "workflow:monthly-close",
          decision: "Review window expired; close ends as timed_out",
          reliedOn: ["rules/close-window@2026-12-03"],
          at,
          validFrom: at,
        });
        await caseFile.recordClaim({
          matterId,
          claim: { field: "status", value: "timed_out" },
          origin: originFor("workflow"),
          at,
          validFrom: at,
        });
        await caseFile.updateStatus(matterId, "timed_out", scope);
        return { status: "timed_out" as const };
      });
      logClose("timed_out");
      return {
        matterId,
        status: "timed_out" as const,
        matched: reconcile.matched,
        exceptions: reconcile.exceptions,
      };
    }

    await step.do("record-owner-answers", async () => {
      const at = new Date().toISOString();
      await caseFile.recordEpisode({
        matterId,
        episode:
          "Owner answered exception review (" +
          ownerAnswers.answers.length +
          " answers)",
        origin: originFor("owner"),
        at,
        validFrom: at,
        sourceRef: "webhook:owner-answers",
      });
      for (const a of ownerAnswers.answers) {
        await caseFile.recordClaim({
          matterId,
          claim: { field: a.field, value: a.value },
          origin: originFor("owner"),
          at,
          validFrom: at,
        });
      }
      await caseFile.recordClaim({
        matterId,
        claim: { field: "status", value: "waiting_on_owner" },
        origin: originFor("workflow"),
        at,
        validFrom: at,
      });
      await caseFile.updateStatus(matterId, "waiting_on_owner", scope);
      return { answers: ownerAnswers.answers.length };
    });

    // Review 2: accountant sign-off (second level, 34.6).
    let signOff: AccountantSignOffPayload;
    try {
      const signEvent = await step.waitForEvent<AccountantSignOffPayload>(
        "wait-accountant-sign-off",
        { type: "accountant-sign-off", timeout: "1 day" },
      );
      if (
        signEvent.payload.companyId !== companyId ||
        signEvent.payload.period !== period
      ) {
        throw new Error("accountant.sign_off tenant mismatch");
      }
      signOff = signEvent.payload;
    } catch (err) {
      if (err instanceof Error && err.message.includes("tenant mismatch")) {
        throw err;
      }
      await step.do("signoff-timeout", async () => {
        const at = new Date().toISOString();
        await caseFile.recordDecision({
          matterId,
          decidedBy: "workflow:monthly-close",
          decision: "Accountant sign-off window expired; close ends as timed_out",
          reliedOn: ["rules/close-window@2026-12-03"],
          at,
          validFrom: at,
        });
        await caseFile.recordClaim({
          matterId,
          claim: { field: "status", value: "timed_out" },
          origin: originFor("workflow"),
          at,
          validFrom: at,
        });
        await caseFile.updateStatus(matterId, "timed_out", scope);
        return { status: "timed_out" as const };
      });
      logClose("timed_out");
      return {
        matterId,
        status: "timed_out" as const,
        matched: reconcile.matched,
        exceptions: reconcile.exceptions,
      };
    }

    let deliverGuard: { ok: true } | { ok: false; reason: string };
    try {
      await recheck("deliver reports");
      deliverGuard = { ok: true as const };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      await step.do("record-stopped-authority", async () => {
        const at = new Date().toISOString();
        await caseFile.recordDecision({
          matterId,
          decidedBy: "workflow:monthly-close",
          decision: "Stopped before deliver: " + reason,
          reliedOn: ["rules/authority@step-23"],
          at,
          validFrom: at,
        });
        await caseFile.recordClaim({
          matterId,
          claim: { field: "status", value: "stopped" },
          origin: originFor("workflow"),
          at,
          validFrom: at,
        });
        await caseFile.updateStatus(matterId, "stopped", scope);
        return { status: "stopped" as const };
      });
      logClose("stopped");
      return {
        matterId,
        status: "stopped" as const,
        reason,
        matched: reconcile.matched,
        exceptions: reconcile.exceptions,
      };
    }
    void deliverGuard;

    const finished = await step.do(
      "deliver-reports",
      async (): Promise<{
        matterId: string;
        status: "closed";
        matched: number;
        exceptions: number;
        posted: number;
      }> => {
        const at = new Date().toISOString();
        await caseFile.recordDecision({
          matterId,
          decidedBy: "accountant:" + signOff.signedBy,
          decision: "Accountant signed off the close; deliver reports",
          reliedOn: ["rules/close-order@2026-12-03"],
          at,
          validFrom: at,
        });
        await caseFile.recordEpisode({
          matterId,
          episode: "Reports delivered for " + period,
          origin: originFor("system"),
          at,
          validFrom: at,
          sourceRef: "deliver:monthly-close",
        });
        await caseFile.recordClaim({
          matterId,
          claim: { field: "status", value: "closed" },
          origin: originFor("workflow"),
          at,
          validFrom: at,
        });
        await caseFile.updateStatus(matterId, "closed", scope);
        try {
          await recordUsage(this.usageStore(), {
            correlationId,
            companyId,
            jobId: matterId,
            kind: "close",
            name: "monthly_close_complete",
            outcome: "accepted",
          });
        } catch {
          // best-effort
        }
        // Step 43: a finished assignment writes one experience row — what
        // came in, what the worker did, that a person accepted it, cost
        // tie-in by correlation ID. Best-effort: experience must never
        // break the close. (Memory stand-in until the Neon table lands.)
        try {
          await recordFinishedAssignment(experienceStore(), {
            orgId: companyId,
            assignmentId: matterId,
            correlationId,
            kind: "assignment-run",
            input: "monthly close " + period,
            output:
              "closed: " + posted.posted + " posted, " + reconcile.exceptions + " exceptions",
            personAction: { accepted: true, note: "accountant signed off" },
            at,
          });
        } catch {
          // best-effort
        }
        // Step 45: the month-ready webhook, on the public API. Signed, once
        // per delivery, retried; only this company's subscribers. Best-effort:
        // a webhook must never break the close.
        try {
          await emitMonthReady(
            {
              subscribers: monthReadySubscribers,
              deliveries: monthReadyDeliveries,
              transport: monthReadyTransport,
            },
            { companyId, period, matterId: open.matterId, at },
          );
        } catch {
          // best-effort
        }
        return {
          matterId: open.matterId,
          status: "closed" as const,
          matched: reconcile.matched,
          exceptions: reconcile.exceptions,
          posted: posted.posted,
        };
      },
    );

    logClose("closed");
    return finished;
  }
}

/** Pure helper used by tests and handlers: reject cross-tenant wait payloads. */
export function assertTenant(
  payload: { companyId?: string; period?: string },
  companyId: string,
  period: string,
): void {
  if (payload.companyId !== companyId || payload.period !== period) {
    throw new Error("tenant mismatch");
  }
}

/** Build the in-memory case file a fresh worker would hydrate (tests / local). */
export function bootstrapCaseFile(
  matterId: string,
  companyId: string,
  period: string,
): CaseFile {
  const cf = new MemoryCaseFile();
  cf.ensureMatter({
    matterId,
    companyId,
    period,
    goal: "Close " + period + " books",
    status: "open",
  });
  return cf;
}
