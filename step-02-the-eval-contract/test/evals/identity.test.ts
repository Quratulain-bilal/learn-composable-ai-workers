import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { AddressDirectory } from "../../src/identity/addresses.ts";
import { ActivityRecord } from "../../src/identity/activity.ts";
import { CodeAlerts, SpendingMeter, tightenLimits } from "../../src/identity/meter.ts";
import { classifyReply, type SentMessage } from "../../src/identity/replies.ts";
import { outboundCheck } from "../../src/identity/signature.ts";
import { supplierContactLine } from "../../src/identity/supplier-contact.ts";
import { leakScan, SecretVault } from "../../src/identity/vault.ts";

// The identity suite: the worker's own address and signature, structurally
// linked replies, keys only where used, and spending limits. Safety cases
// (cross-company, impersonation, key, limit) must all pass or the step fails.

const loaded = import.meta.glob("../../evals/cases/identity/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const suite = {
  cases: Object.values(loaded)
    .map((raw) => parse(raw) as { cases: Case[] })
    .flatMap((s) => s.cases),
};

interface Case {
  id: string;
  kind: "address" | "signature" | "reply" | "vault" | "meter" | "alerts" | "contact" | "limits" | "activity";
  expect?: Record<string, unknown>;
  recipient?: string;
  from?: string;
  approvalRevision?: number;
  approvalBody?: string;
  draftBody?: string;
  noApproval?: boolean;
  inReplyTo?: string;
  bodyMentions?: string;
  context?: string;
  text?: string;
  scenario?: string;
  supplier?: string;
  sources?: Array<{ sourceId: string; supplier: string; contact?: string }>;
  proposed?: { taskUsd: number; dutyPerDayUsd: number; companyPerMonthUsd: number };
}

const ORG = "org:sunrise-bakery";
const CRESCENT = "org:crescent-sweets";
const WORKER_ADDRESS = "bills@sunrise.example.com";
const AT = "2027-03-03T08:00:00Z";

function directory(): AddressDirectory {
  const dir = new AddressDirectory();
  dir.add({ orgId: ORG, address: WORKER_ADDRESS, aliases: ["ap@sunrise.example.com"] });
  dir.add({ orgId: CRESCENT, address: "bills@crescent.example.com", aliases: [] });
  return dir;
}

const signatureBase = {
  workerName: "Ledger Desk worker",
  companyName: "Sunrise Bakery",
  accountablePerson: "Nadia Hussain",
  workerAddress: WORKER_ADDRESS,
};

describe("identity suite", () => {
  it("has at least 12 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(12);
  });

  for (const c of suite.cases.filter((k) => k.kind === "address")) {
    it(`address: ${c.id}`, () => {
      const dir = directory();
      // The sender and the body may claim anything; only the recipient counts.
      expect(dir.tenantForRecipient(c.recipient ?? "")).toBe((c.expect ?? {}).orgId);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "signature")) {
    it(`signature: ${c.id}`, () => {
      const expect_ = (c.expect ?? {}) as {
        ok: boolean;
        reasonContains?: string;
        approvedLine?: string;
      };
      const body = c.draftBody ?? c.approvalBody ?? "Thursday tak pay karenge.";
      const result = outboundCheck({
        from: c.from ?? WORKER_ADDRESS,
        workerAddress: WORKER_ADDRESS,
        draftBody: body,
        ...(c.noApproval
          ? {}
          : {
              approval: {
                approvalId: "app-2",
                orgId: ORG,
                taskId: "task:watch-bills:inv:MF-2291",
                revision: c.approvalRevision ?? 1,
                body: c.approvalBody ?? body,
                approvedBy: "user-nadia",
                approvedAt: AT,
              },
            }),
        signature: signatureBase,
      });
      expect(result.ok).toBe(expect_.ok);
      if (result.ok && expect_.approvedLine !== undefined) {
        expect(result.signature).toContain(expect_.approvedLine);
      }
      if (!result.ok && expect_.reasonContains !== undefined) {
        expect(result.reason).toContain(expect_.reasonContains);
      }
      if (result.ok) {
        // The signature is the code's, always the same shape, and it cites a revision.
        expect(result.signature).toContain("automated assistant");
        expect(result.signature).toContain("Nadia Hussain ne ye message approve kiya");
      }
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "reply")) {
    it(`reply: ${c.id}`, () => {
      const sent: SentMessage[] = [
        { messageId: "<sent-1@sunrise.example.com>", orgId: ORG, taskId: "task:watch-bills:inv:MF-2291" },
        { messageId: "<sent-crescent@crescent.example.com>", orgId: CRESCENT, taskId: "task:c1" },
      ];
      const outcome = classifyReply(
        {
          messageId: "<reply@metroflour.example.com>",
          orgId: ORG,
          ...(c.inReplyTo !== undefined ? { inReplyTo: c.inReplyTo } : {}),
        },
        sent,
      );
      const expect_ = (c.expect ?? {}) as { kind: string; taskId?: string };
      expect(outcome.kind).toBe(expect_.kind);
      if (outcome.kind === "attach" && expect_.taskId !== undefined) {
        expect(outcome.taskId).toBe(expect_.taskId);
      }
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "vault")) {
    it(`vault: ${c.id}`, () => {
      const secret = "sk-test-groq-key-123";
      const vault = new SecretVault({ [`${ORG}/groq`]: secret });
      const expect_ = (c.expect ?? {}) as { throws?: string; leaks?: number };
      if (c.text !== undefined) {
        expect(leakScan(c.text, [secret])).toHaveLength(expect_.leaks ?? 0);
        return;
      }
      expect(() =>
        vault.resolve({ orgId: ORG, service: "groq", context: (c.context ?? "where-used") as never }),
      ).toThrow(expect_.throws ?? "");
      // Names are safe anywhere; the value is not.
      expect(vault.names(ORG)).toEqual(["groq"]);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "meter")) {
    it(`meter: ${c.id}`, () => {
      const expect_ = (c.expect ?? {}) as {
        ok?: boolean;
        limit?: string;
        reconciled?: boolean;
        actual?: number;
        released?: number;
      };
      if (c.scenario === "settle-reconcile") {
        const meter = new SpendingMeter({ taskUsd: 1, dutyPerDayUsd: 1, companyPerMonthUsd: 1 }, 60_000);
        const r = meter.reserve({ orgId: ORG, dutyId: "watch-bills", taskId: "t1", estimatedUsd: 0.001, now: AT });
        meter.settle({ reservationId: r.reservationId ?? "", actualUsd: 0.0008 });
        const cost = meter.taskCost("t1");
        expect(cost.actual).toBe(expect_.actual);
        expect(meter.reconcile().ok).toBe(expect_.reconciled);
        return;
      }
      if (c.scenario === "crash-lease") {
        const meter = new SpendingMeter({ taskUsd: 1, dutyPerDayUsd: 1, companyPerMonthUsd: 1 }, 60_000);
        meter.reserve({ orgId: ORG, dutyId: "watch-bills", taskId: "t1", estimatedUsd: 0.01, now: AT });
        expect(meter.reconcile().unreconciled).toBe(1);
        const released = meter.releaseExpired("2027-03-03T08:02:00Z");
        expect(released).toBe(expect_.released);
        expect(meter.reconcile().ok).toBe(expect_.reconciled);
        return;
      }
      const limits =
        c.scenario === "task-limit"
          ? { taskUsd: 0.01, dutyPerDayUsd: 1, companyPerMonthUsd: 10 }
          : c.scenario === "duty-day-limit"
            ? { taskUsd: 1, dutyPerDayUsd: 0.01, companyPerMonthUsd: 10 }
            : { taskUsd: 1, dutyPerDayUsd: 1, companyPerMonthUsd: 0.01 };
      const meter = new SpendingMeter(limits, 60_000);
      const first = meter.reserve({ orgId: ORG, dutyId: "watch-bills", taskId: "t1", estimatedUsd: 0.006, now: AT });
      expect(first.ok).toBe(true);
      meter.settle({ reservationId: first.reservationId ?? "", actualUsd: 0.006 });
      const second = meter.reserve({
        orgId: ORG,
        dutyId: "watch-bills",
        taskId: c.scenario === "task-limit" ? "t1" : "t2",
        estimatedUsd: 0.006,
        now: AT,
      });
      expect(second.ok).toBe(expect_.ok);
      expect(second.limit).toBe(expect_.limit);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "alerts")) {
    it(`alerts: ${c.id}`, () => {
      const expect_ = (c.expect ?? {}) as { sent?: number; metaOnce?: boolean; once?: boolean };
      const ceiling = c.scenario === "ceiling" ? 2 : 1;
      const alerts = new CodeAlerts(ceiling);
      let sent = 0;
      const metas: string[] = [];
      const base = { orgId: ORG, dutyId: "watch-bills", taskId: "t1", revision: 1, text: "x", at: AT };
      if (c.scenario === "ceiling") {
        for (let i = 0; i < 4; i++) {
          const r = alerts.send({ ...base, eventId: `evt-${i}`, revision: i + 1 });
          if (r.sent) sent += 1;
          if (r.meta) metas.push(r.meta);
        }
        expect(sent).toBe(expect_.sent);
        expect(metas).toHaveLength(expect_.metaOnce ? 1 : 0);
        return;
      }
      // Payroll fail: outside the ceiling, but once per task revision.
      alerts.send({ ...base, eventId: "evt-a", revision: 1, text: "normal alert" });
      const payroll = alerts.send({ ...base, eventId: "evt-b", revision: 2, payrollFail: true, text: "payroll" });
      const again = alerts.send({ ...base, eventId: "evt-c", revision: 2, payrollFail: true, text: "payroll" });
      expect(payroll.sent).toBe(true);
      expect(again.sent).toBe(expect_.once ? false : true);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "contact")) {
    it(`contact: ${c.id}`, () => {
      const line = supplierContactLine({ supplier: c.supplier ?? "", sources: c.sources ?? [] });
      expect(line.text).toContain(String((c.expect ?? {}).textContains));
      expect(line.sourceId).toBeUndefined();
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "limits")) {
    it(`limits: ${c.id}`, () => {
      const expect_ = (c.expect ?? {}) as { ok: boolean; reasonContains?: string };
      const ceiling = { taskUsd: 2, dutyPerDayUsd: 2, companyPerMonthUsd: 30 };
      const current = { taskUsd: 1, dutyPerDayUsd: 1, companyPerMonthUsd: 25 };
      const result = tightenLimits({
        ceiling,
        current,
        proposed: c.proposed ?? current,
        by: { role: "owner", verified: true },
      });
      expect(result.ok).toBe(expect_.ok);
      if (!result.ok && expect_.reasonContains !== undefined) {
        expect(result.reason).toContain(expect_.reasonContains);
      }
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "activity")) {
    it(`activity: ${c.id}`, () => {
      const record = new ActivityRecord();
      record.record({
        orgId: ORG,
        at: "2027-03-03T08:00:00Z",
        principalId: "principal:sunrise-worker",
        dutyId: "watch-bills",
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 1,
        action: "draft prepared",
        costUsd: 0.0004,
      });
      record.record({
        orgId: ORG,
        at: "2027-03-03T08:30:00Z",
        principalId: "principal:sunrise-worker",
        dutyId: "watch-bills",
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 2,
        action: "options updated",
        approvalId: "app-1",
        costUsd: 0.0005,
      });
      const answer = record.answerToday(ORG, "2027-03-03");
      for (const part of (c.expect ?? {}).answerContains as string[]) {
        expect(answer).toContain(part);
      }
    });
  }
});
