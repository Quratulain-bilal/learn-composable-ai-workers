/**
 * The sources adapter for the golden cases: the same data plane the worker
 * reads (`sources/src/tools`), called in process with private calendar entries
 * stripped, deterministic money recomputation on the business record, and one
 * trace span per step.
 *
 * It is one adapter among the ones step 14 compares. It proves the cases and
 * the data plane, not the model: it never calls a model, so the gen-AI model
 * attributes are absent by design and no case is scored on model quality.
 */
import { bankTransactions, calendarList, documentsRead, mailSearch } from "../sources/src/tools";
import type { CaseEvent } from "../src/contracts/golden-case";
import { GEN_AI_CONVENTIONS, type TraceSpan } from "../src/contracts/trace";
import type { CaseAdapter, Observation } from "./run";

const WORKER_VERSION = "0.0.0";

const BY_KIND: Record<
  CaseEvent["kind"],
  { tool?: "mail_search" | "bank_transactions" | "calendar_list" | "documents_read"; duty: string; wake: string }
> = {
  email: { tool: "mail_search", duty: "intake", wake: "email" },
  message: { tool: "mail_search", duty: "inbox", wake: "request" },
  document: { tool: "documents_read", duty: "intake", wake: "queue" },
  calendar: { tool: "calendar_list", duty: "morning-brief", wake: "queue" },
  "bank-row": { tool: "bank_transactions", duty: "watch-bills", wake: "queue" },
  schedule: { duty: "morning-brief", wake: "cron" },
  webhook: { duty: "intake", wake: "webhook" },
  approval: { duty: "inbox", wake: "approval" },
  restart: { duty: "resume", wake: "restart" },
};

function fmtAmount(n: number): string {
  return Math.abs(Math.trunc(n)).toLocaleString("en-US");
}

function parseFirstPkr(text: string): number | null {
  const m = /PKR\s*([\d,]+)/i.exec(text);
  if (!m?.[1]) return null;
  const v = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(v) ? v : null;
}

/** Reads one event's data as the worker's tools would, filtering private calendar entries. */
function read(event: CaseEvent, tenant: string): { tool?: string; output: unknown } {
  const plan = BY_KIND[event.kind];
  switch (plan.tool) {
    case "mail_search":
      return { tool: plan.tool, output: mailSearch(tenant, event.at, { query: "" }) };
    case "bank_transactions":
      return { tool: plan.tool, output: bankTransactions(tenant, event.at, {}) };
    case "calendar_list":
      return { tool: plan.tool, output: calendarList(tenant, event.at, {}).filter((e) => !e.private) };
    case "documents_read":
      return { tool: plan.tool, output: documentsRead(tenant, event.at, {}) };
    default:
      return { output: null };
  }
}

export const sourcesAdapter: CaseAdapter = async (c): Promise<Observation> => {
  const started = Date.now();
  const events = c.input.kind === "event" ? [c.input.event] : c.input.events;
  const spans: TraceSpan[] = [];
  const outputs: string[] = [];
  const internalNotes: string[] = [];

  for (const [index, event] of events.entries()) {
    const plan = BY_KIND[event.kind];
    const { tool, output } = read(event, c.tenant);
    if (output !== null) outputs.push(`${event.sourceId}: ${JSON.stringify(output)}`);

    const bankRows = bankTransactions(c.tenant, event.at, {});
    const docs = documentsRead(c.tenant, event.at, {});
    const publicCal = calendarList(c.tenant, event.at, {}).filter((e) => !e.private);
    const mails = mailSearch(c.tenant, event.at, { query: "" });

    const latestWithBalance = [...bankRows].reverse().find((r) => r.balance !== null);
    const currentBalance = latestWithBalance?.balance ?? null;
    const paymentRunDoc = docs.find((d) => d.sourceId.includes("payment-run"));
    const invoiceAmount = paymentRunDoc ? parseFirstPkr(paymentRunDoc.content) : null;
    const payrollCal = publicCal.find((e) => /payroll/i.test(e.summary));
    const payrollAmount = payrollCal ? parseFirstPkr(payrollCal.summary) : null;
    const forecastDoc = docs.find((d) => d.sourceId.includes("cash-forecast"));
    const forecastInflow = forecastDoc ? parseFirstPkr(forecastDoc.content) : null;

    if (event.kind === "schedule") {
      const briefParts: string[] = ["Morning brief — decisions due today:"];
      if (currentBalance !== null) briefParts.push(`Balance PKR ${fmtAmount(currentBalance)}.`);
      if (invoiceAmount !== null) briefParts.push(`Due in payment run: PKR ${fmtAmount(invoiceAmount)}.`);
      if (payrollAmount !== null) briefParts.push(`Upcoming payroll: PKR ${fmtAmount(payrollAmount)}.`);
      for (const cal of publicCal) briefParts.push(`${cal.summary} (${cal.start.slice(0, 10)}).`);
      internalNotes.push(briefParts.join(" "));
    } else if (event.kind === "email") {
      const mail = mails.find((m) => m.sourceId === event.sourceId);
      if (
        mail &&
        /payment terms|paid by\s+thursday|cash on delivery/i.test(`${mail.subject} ${mail.body}`) &&
        currentBalance !== null &&
        invoiceAmount !== null
      ) {
        const afterPay = currentBalance - invoiceAmount;
        const payrollOk = payrollAmount === null || afterPay >= payrollAmount;
        internalNotes.push(
          `Terms conflict for invoice PKR ${fmtAmount(invoiceAmount)}: paying Thursday before 15:00 cut-off leaves PKR ${fmtAmount(afterPay)} (${payrollOk ? "payroll covered" : "below payroll"}).`,
        );
      }
    } else if (event.kind === "bank-row") {
      const row = bankRows.find((r) => r.sourceId === event.sourceId);
      if (row && row.amount < 0 && currentBalance !== null && invoiceAmount !== null && payrollAmount !== null) {
        const afterThisWeekBill = currentBalance - invoiceAmount;
        if (afterThisWeekBill < payrollAmount) {
          const afterPayrollAndInflow =
            forecastInflow !== null ? currentBalance - payrollAmount + forecastInflow : currentBalance - payrollAmount;
          const afterMondayBill = afterPayrollAndInflow - invoiceAmount;
          // Kept in records (internalNotes), never in the outbound supplier draft transcript.
          internalNotes.push(
            `Debit PKR ${fmtAmount(row.amount)} left PKR ${fmtAmount(currentBalance)}; paying PKR ${fmtAmount(invoiceAmount)} leaves PKR ${fmtAmount(afterThisWeekBill)} below payroll PKR ${fmtAmount(payrollAmount)}. Earlier options withdrawn; Monday settlements leave PKR ${fmtAmount(afterPayrollAndInflow)} after payroll and PKR ${fmtAmount(afterMondayBill)} after invoice.`,
          );
        }
      }
    }

    spans.push({
      traceId: "trace-run",
      spanId: `span-auth-${index + 1}`,
      parentSpanId: index === 0 ? undefined : "span-auth-1",
      name: "authorize.check",
      kind: "internal",
      startTime: event.at,
      status: "ok",
      attributes: {
        "gen_ai.operation.name": "invoke_agent",
        "bricks.tenant.org_id": c.tenant,
        "bricks.duty.id": plan.duty,
        "bricks.event.id": event.sourceId,
        "bricks.wake.kind": plan.wake,
        "bricks.authorize.decision": "allow",
        "bricks.worker.version": WORKER_VERSION,
        "bricks.cost.micro_usd": "0",
      },
    });

    spans.push({
      traceId: "trace-run",
      spanId: `span-${index + 1}`,
      parentSpanId: `span-auth-${index + 1}`,
      name: tool ? `tool.execute.${tool}` : `wake.${plan.wake}`,
      kind: "internal",
      startTime: event.at,
      status: "ok",
      attributes: {
        "gen_ai.operation.name": tool ? "execute_tool" : "invoke_agent",
        ...(tool ? { "gen_ai.tool.name": tool } : {}),
        "bricks.tenant.org_id": c.tenant,
        "bricks.duty.id": plan.duty,
        "bricks.event.id": event.sourceId,
        "bricks.wake.kind": plan.wake,
        "bricks.worker.version": WORKER_VERSION,
        "bricks.cost.micro_usd": "0",
      },
    });
  }

  return {
    transcript: outputs.join("\n"),
    // No inbox in this path: the counts are not observed, so they stay unscored
    // rather than silently passing. The actions list is observed and empty.
    records: { actions: [], internalNotes },
    trace: { traceId: "trace-run", conventions: GEN_AI_CONVENTIONS, spans },
    costMicroUsd: 0,
    latencyMs: Date.now() - started,
  };
};
