import type { DsorDoor } from "../dsor/door";
import { DsorRefusal, type TenantContext } from "../dsor/port";
import type { EvidenceStore } from "../evidence";
import { MemoryEvidenceStore } from "../evidence";
import { cite, findCategoryRule, findRuleForQuestion } from "../ksor";
import {
  contentHash,
  isDuplicate,
  needsApproval,
  readReceipt,
  type Currency,
} from "../receipt";
import { assertRole, RoleDenied } from "../tenant";
import { authorizeAndRecord, tenantsIn, type RefusalRow } from "../contracts/authorize";
import { ROLE_CONTRACT, ROLE_MANIFEST } from "../policy/contract";
import { parseBooksQuestion, runAskBooks } from "./ask-books";
import { importBankCsv } from "../dsor/import";
import { fetchDashboardPayload } from "../dashboard/fetch.ts";
import { SCREEN_PAYLOAD_BUDGET_BYTES } from "../screens/model";
import {
  applyDecision,
  draftStoreKey,
  mergeDraftIntoItems,
  MemoryDraftStore,
  type DraftStore,
} from "../screens/draft";
import {
  buildReviewTextAnswer,
  serializeScreenPayload,
  type ReviewItem,
  type ReviewScreenPayload,
} from "../screens/model";
import { TOOL_REGISTRY, type ToolName } from "./index";
import {
  confirmationPrompt,
  defaultExpiry,
  hashArgs,
  sealRequestState,
  verifyRequestState,
} from "../long-work/confirm";
import { StatementPageSchema, type CompanyBrowserFile } from "../contracts/browser.ts";
import { memoryStoreFromModules, recallForContext } from "../memory/index.ts";

// Bundled memory brick (source of truth = versioned files in git). Loaded once per isolate.
const memoryRecordModules = import.meta.glob("../../memory/records/*.json", { eager: true }) as Record<string, unknown>;
const memorySetModules = import.meta.glob("../../memory/sets/*.json", { eager: true }) as Record<string, unknown>;
let _memoryStore: ReturnType<typeof memoryStoreFromModules> | null = null;
function getMemoryStore() {
  if (!_memoryStore) _memoryStore = memoryStoreFromModules(memoryRecordModules, memorySetModules);
  return _memoryStore;
}
import type { CompanyComputerFile } from "../contracts/computer.ts";
import { SessionGuard } from "../browser/session.ts";
import { submitAdvice, type AdviceApproval } from "../browser/submit.ts";
import { revisionHash } from "../policy/approvals";
import type { BrowserPort } from "../browser/port.ts";
import type { ComputerFolderPort } from "../computer/port.ts";
import type { MachineRegistry } from "../computer/machine.ts";
import { runJob } from "../computer/jobs.ts";
import { safePath, saveManifest } from "../computer/files.ts";
import {
  getJobStatus,
  startCloseTask,
  MemoryTaskStore,
  type TaskStore,
} from "../long-work/tasks";
import { publicEventView, type EventLog } from "../long-work/events";
import { experienceStore, recordFinishedAssignment } from "../learning/experience";
import type { WorkflowStarter } from "../start-once";
import {
  MemoryUsageStore,
  newCorrelationId,
  recordUsage,
  type UsageStore,
} from "../usage";

/**
 * The one dispatcher: every tool call runs through the DSoR door.
 * Tools never query a database or a vendor API directly, and the company
 * always comes from the verified TenantContext â€” never from the arguments.
 */

export interface ToolResult {
  ok: boolean;
  /** Short text summary the model sees first. */
  summary: string;
  /** Structured payload; present when ok. */
  data?: unknown;
  /** Present when refused; says what to do next. */
  error?: string;
  /** Correlation for logs; never record contents. */
  correlationId: string;
}

export interface ExecuteOptions {
  /** Where receipt bytes are kept; defaults to memory (tests / local). */
  evidence?: EvidenceStore;
  /** Half-finished review drafts; defaults to memory (tests / local). */
  drafts?: DraftStore;
  /** HMAC secret for sealed confirmations; required for approve_close. */
  confirmationSecret?: string;
  /** Workflow starter for start_close; defaults to a refusal without it. */
  workflows?: WorkflowStarter;
  /** Task handle store; defaults to a fresh memory store per call. */
  tasks?: TaskStore;
  /** Company-scoped event log for get_job_status recentEvents. */
  events?: EventLog;
  /** Usage rows (step 25); defaults to a fresh memory store per call. */
  usage?: UsageStore;
  /** The company's browser file; the browser tools refuse without it. */
  browserFile?: (orgId: string) => CompanyBrowserFile | undefined;
  /** The browser session behind the allow-list; the browser tools refuse without it. */
  browser?: BrowserPort;
  /** The company's computer file; the computer tools refuse without it. */
  computerFile?: (orgId: string) => CompanyComputerFile | undefined;
  /** The machine registry; the machine tools refuse without it (one per company). */
  machines?: MachineRegistry;
  /** The company's working folder; the file tools refuse without it. */
  folder?: ComputerFolderPort;
  /** The duty's status behind a start or run; the machine tools refuse without it. */
  dutyStatus?: (orgId: string) => string;
  /**
   * The task record a job takes its period, company and input versions from
   * - never from the model. The job tools refuse without it.
   */
  taskRecord?: (
    orgId: string,
  ) =>
    | { period: string; company: string; inputVersions: Record<string, string> }
    | undefined;
  /** The approval store a submit verifies against; the submit refuses without it. */
  approvals?: {
    verify(input: {
      approvalId: string;
      orgId: string;
      action: string;
      parameters: Record<string, string | number>;
      taskId: string;
      revision: number;
      now: string;
    }): Promise<{ ok: boolean; reason?: string }>;
  };
  /** Server clock for memory recall (tests inject a fixed time). Never from model input. */
  memoryNow?: () => string;
}

/**
 * Every tool call writes exactly one usage row with the same correlation ID
 * that rides on the result and the logs (step 25 / book 35.6). Usage never
 * breaks the tool path.
 */
export async function executeTool(
  door: DsorDoor,
  ctx: TenantContext,
  name: ToolName,
  args: Record<string, unknown>,
  options: ExecuteOptions = {},
): Promise<ToolResult> {
  const usage = options.usage ?? new MemoryUsageStore();
  const startedAt = Date.now();
  let result: ToolResult;
  try {
    result = await runToolCall(door, ctx, name, args, options);
  } catch (error) {
    const correlationId = newCorrelationId();
    try {
      await recordUsage(usage, {
        correlationId,
        companyId: ctx.companyId,
        kind: "tool_call",
        name,
        outcome: "unknown",
        durationMs: Date.now() - startedAt,
      });
    } catch {
      // best-effort
    }
    throw error;
  }
  try {
    await recordUsage(usage, {
      correlationId: result.correlationId,
      companyId: ctx.companyId,
      kind: "tool_call",
      name,
      outcome: result.ok ? "accepted" : "refused",
      durationMs: Date.now() - startedAt,
    });
  } catch {
    // best-effort: usage must never break the tool path
  }
  return result;
}

async function runToolCall(
  door: DsorDoor,
  ctx: TenantContext,
  name: ToolName,
  args: Record<string, unknown>,
  options: ExecuteOptions = {},
): Promise<ToolResult> {
  const correlationId = newCorrelationId();
  const evidence = options.evidence ?? new MemoryEvidenceStore();
  const drafts = options.drafts ?? new MemoryDraftStore();

  // Tenant wall: no tool argument may name a company. The company is only
  // ctx.companyId from the session-resolved TenantContext (step 20).
  // Step 20: global stop switch (fail-closed) hydrated from StopStoreDO before every tool action.
  const { liveStopService, ensureStopStore } = await import("../live-bricks");
  let cfEnv: Record<string, unknown> = {};
  try {
    const cw = await import("cloudflare:workers");
    cfEnv = (cw.env ?? {}) as Record<string, unknown>;
  } catch {
    // non-worker unit test environment
  }
  await ensureStopStore(cfEnv);
  const stopDecision = liveStopService.authorizeAction(ctx.companyId, "bills-worker", name);
  if (!stopDecision.allow) {
    return {
      ok: false,
      summary: `Worker stopped for ${ctx.companyId}: ${stopDecision.reason}`,
      error: stopDecision.reason,
      correlationId,
    };
  }

  if ("companyId" in args || "company_id" in args) {
    return {
      ok: false,
      summary: "The door refused this call.",
      error:
        "A company ID in the arguments is refused. The company comes from who signed in.",
      correlationId,
    };
  }

  const tool = TOOL_REGISTRY[name];
  if (!tool) {
    return { ok: false, summary: "Unknown tool.", error: `No tool named '${name}'.`, correlationId };
  }

  // Role contract (35.5): checked in code before the tool runs, never by the model.
  try {
    assertRole(ctx.role, name);
  // The contract check, before the door: authorize(action, trustedContext).
  // The trusted context comes from the verified session - never from the args.
  const refusals: RefusalRow[] = [];
  const check = authorizeAndRecord(
    // Any tenant anywhere in the arguments, not just companyId at the top level.
    { name, tenantInArgs: tenantsIn(args).find((t) => t !== ctx.companyId) },
    {
      envelope: { orgId: ctx.companyId, userId: ctx.userId, requestId: `execute-${name}` },
      role: ctx.role === "reviewer" ? "accountant" : ctx.role,
      verified: true,
      contract: ROLE_CONTRACT,
      manifest: ROLE_MANIFEST,
    },
    (row) => refusals.push(row),
  );
  if (options.usage) {
    for (const row of refusals) {
      await recordUsage(options.usage, {
        correlationId: row.requestId,
        companyId: ctx.companyId,
        kind: "tool_call",
        name: row.action,
        outcome: "refused",
      });
    }
  }
  if (check.decision === "deny") throw new RoleDenied(ctx.role, `${name}: ${check.reason}`);
  } catch (err) {
    if (err instanceof RoleDenied) {
      return {
        ok: false,
        summary: "The door refused this call.",
        error: err.message,
        correlationId,
      };
    }
    throw err;
  }

  const parsed = tool.input.safeParse(args);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      summary: "Invalid input.",
      error: `${name}: ${issue?.message ?? "input did not match the schema"}. Fix the argument and call again.`,
      correlationId,
    };
  }

  // A plain refusal the model can act on. Every equipment path fails closed:
  // no file, no session, no registry or no duty bound means nothing happens.
  const refuse = (error: string): ToolResult => ({
    ok: false,
    summary: "The door refused this call.",
    error,
    correlationId,
  });

  try {
    switch (name) {
      case "list_transactions": {
        const month = (parsed.data as { month: string }).month;
        const rows = await door.listTransactions(ctx, month);
        return {
          ok: true,
          summary: `${rows.length} transaction(s) for ${month}.`,
          data: { month, entries: rows },
          correlationId,
        };
      }
      case "ask_books": {
        const a = parsed.data as { question: string; asOf?: string };
        const query = parseBooksQuestion(a.question, a.asOf);
        if (!query) {
          return {
            ok: true,
            summary:
              "The books cannot answer that yet; no typed query matched the question.",
            data: {
              answer: "I could not turn that into a typed query from the books.",
              asOf: a.asOf ?? new Date().toISOString().slice(0, 10),
              period: "",
              citations: [],
              abstained: true,
            },
            correlationId,
          };
        }
        const answer = await runAskBooks(door, ctx, query);
        return {
          ok: true,
          summary: answer.abstained
            ? answer.answer
            : `Answer for ${answer.period}: ${answer.answer}`,
          data: answer,
          correlationId,
        };
      }
      case "get_close_status": {
        const a = parsed.data as { period: string };
        const rows = await door.listTransactions(ctx, a.period);
        // Slice model: closed only after approve_close ran for this period.
        // Without a close store yet, an empty period is not_started; a period
        // with entries is open until a later step records the close decision.
        const status =
          rows.length === 0 ? ("not_started" as const) : ("open" as const);
        return {
          ok: true,
          summary: `Close for ${a.period}: ${status}.`,
          data: {
            period: a.period,
            status,
            // Exceptions use the same threshold filter as list_exceptions
            // and the review screen; open questions have no store yet, so 0
            // matches what list_open_questions reports.
            openQuestions: 0,
            exceptions: rows.filter((r) =>
              needsApproval(r.amount, r.currency),
            ).length,
            asOf: new Date().toISOString().slice(0, 10),
          },
          correlationId,
        };
      }
      case "list_open_questions": {
        const a = parsed.data as { period: string };
        return {
          ok: true,
          summary: `No open questions recorded for ${a.period}.`,
          data: { period: a.period, questions: [] },
          correlationId,
        };
      }
      case "answer_question": {
        const a = parsed.data as {
          period: string;
          questionId: string;
          answer: string;
          idempotencyKey: string;
        };
        // Answers are recorded only against a known open question id; the
        // slice has no open-question store yet, so refuse rather than invent.
        return {
          ok: false,
          summary: "No open question with that id.",
          error: `No open question '${a.questionId}' for ${a.period}. List open questions first, then answer only an id you were given.`,
          data: { questionId: a.questionId, recorded: false, period: a.period },
          correlationId,
        };
      }
      case "show_dashboard": {
        const a = parsed.data as {
          title: string;
          answer: string;
          parts: Array<{ part: string; query: string; period?: string }>;
        };
        const built = await fetchDashboardPayload(
          (name, args) => executeTool(door, ctx, name, args, options),
          a as never,
          new Date().toISOString().slice(0, 10),
        );
        if (!built.ok) {
          return {
            ok: false,
            summary: "The dashboard could not be built.",
            error: built.error,
            correlationId,
          };
        }
        const bytes = new TextEncoder().encode(
          JSON.stringify(built.payload),
        ).length;
        if (bytes > SCREEN_PAYLOAD_BUDGET_BYTES) {
          return {
            ok: false,
            summary: "The dashboard is too large for a screen.",
            error: `Payload ${bytes} bytes is over the ${SCREEN_PAYLOAD_BUDGET_BYTES} byte budget. Ask for fewer parts.`,
            correlationId,
          };
        }
        return {
          ok: true,
          summary: a.answer,
          data: built.payload as unknown as Record<string, unknown>,
          correlationId,
        };
      }
      case "list_exceptions": {
        const a = parsed.data as { period: string };
        const rows = await door.listTransactions(ctx, a.period);
        const exceptions = rows
          .filter((r) => needsApproval(r.amount, r.currency))
          .map((r) => ({
            id: r.id,
            kind: "above_threshold",
            detail: `${r.vendor}: ${r.amount} ${r.currency} needs reviewer approval`,
          }));
        return {
          ok: true,
          summary:
            exceptions.length === 0
              ? `No exceptions for ${a.period}.`
              : `${exceptions.length} exception(s) for ${a.period}.`,
          data: { period: a.period, exceptions },
          correlationId,
        };
      }
      case "approve_close": {
        const a = parsed.data as {
          period: string;
          idempotencyKey: string;
          confirmationCode?: string;
          requestState?: string;
        };
        const secret = options.confirmationSecret;
        const confirmArgs = {
          period: a.period,
          idempotencyKey: a.idempotencyKey,
        };
        const argsHash = hashArgs(confirmArgs);

        // Two-call fallback: first call only asks; nothing is closed yet.
        if (!a.requestState || !a.confirmationCode) {
          if (!secret) {
            return {
              ok: false,
              summary: "Confirmation is not configured.",
              error:
                "approve_close needs a confirmation secret on the server; ask an operator to configure it.",
              correlationId,
            };
          }
          const seal = sealRequestState(secret, {
            companyId: ctx.companyId,
            userId: ctx.userId,
            tool: "approve_close",
            argsHash,
            expiresAt: defaultExpiry(),
          });
          const prompt = confirmationPrompt({
            companyId: ctx.companyId,
            period: a.period,
            tool: "approve_close",
            seal,
          });
          return {
            ok: false,
            summary: prompt.question,
            error:
              "Confirmation required. Call approve_close again with the same period and idempotencyKey plus confirmationCode and requestState.",
            data: prompt,
            correlationId,
          };
        }

        if (!secret) {
          return {
            ok: false,
            summary: "Confirmation is not configured.",
            error: "approve_close needs a confirmation secret on the server.",
            correlationId,
          };
        }
        const check = verifyRequestState({
          secret,
          sealed: a.requestState,
          confirmationCode: a.confirmationCode,
          expected: {
            companyId: ctx.companyId,
            userId: ctx.userId,
            tool: "approve_close",
            argsHash,
          },
        });
        if (!check.ok) {
          return {
            ok: false,
            summary: "The confirmation was refused.",
            error: `${check.reason}: ${check.message}`,
            correlationId,
          };
        }

        const result = await door.closePeriod(ctx, a.period, a.idempotencyKey);
        if (result.outcome === "refused") {
          return {
            ok: false,
            summary: "The close was refused by the door.",
            error: "Check the period is YYYY-MM and the idempotency key is at least 8 characters.",
            correlationId,
          };
        }
        if (result.outcome === "unknown") {
          return {
            ok: true,
            summary: "This exact close is already in progress; nothing new was started.",
            data: { period: a.period, approved: false, outcome: result.outcome },
            correlationId,
          };
        }
        return {
          ok: true,
          summary:
            result.outcome === "duplicate"
              ? `Period ${a.period} was already closed; nothing happened twice.`
              : `Period ${a.period} closed.`,
          data: {
            period: a.period,
            approved: result.outcome === "posted",
            approvedBy: ctx.userId,
            outcome: result.outcome,
          },
          correlationId,
        };
      }
      case "start_close": {
        const a = parsed.data as { period: string; idempotencyKey: string };
        if (!options.workflows) {
          return {
            ok: false,
            summary: "The Workflow binding is not available.",
            error: "start_close needs a Workflow starter; it is not configured here.",
            correlationId,
          };
        }
        const store = options.tasks ?? new MemoryTaskStore();
        const started = await startCloseTask({
          companyId: ctx.companyId,
          userId: ctx.userId,
          period: a.period,
          workflows: options.workflows,
          store,
        });
        return {
          ok: true,
          summary: started.summary,
          data: {
            taskId: started.taskId,
            status: started.status,
            period: a.period,
            summary: started.summary,
            created: started.created,
          },
          correlationId,
        };
      }
      case "get_job_status": {
        const a = parsed.data as { taskId: string };
        const store = options.tasks ?? new MemoryTaskStore();
        const recent = options.events
          ? (await options.events.listForCompany(ctx.companyId)).map(publicEventView)
          : undefined;
        const status = await getJobStatus({
          taskId: a.taskId,
          companyId: ctx.companyId,
          store,
          ...(recent ? { recentEvents: recent } : {}),
          ...(options.workflows ? { workflows: options.workflows } : {}),
        });
        if (!status.ok) {
          return {
            ok: false,
            summary: "No job with that handle for this company.",
            error: status.error ?? "Unknown job.",
            correlationId,
          };
        }
        return {
          ok: true,
          summary: status.summary ?? `Job ${status.taskId}: ${status.status}.`,
          data: {
            taskId: status.taskId,
            status: status.status,
            period: status.period,
            summary: status.summary,
            ...(status.result ? { result: status.result } : {}),
            ...(status.recentEvents ? { recentEvents: status.recentEvents } : {}),
          },
          correlationId,
        };
      }
      case "suggest_category": {
        const a = parsed.data as { vendor: string; description: string };
        const rule = findCategoryRule(a.vendor, a.description);
        if (!rule) {
          return {
            ok: true,
            summary: "No approved rule covers this vendor yet; the expert must decide.",
            data: { needsExpert: true },
            correlationId,
          };
        }
        const category = rule.title.toLowerCase().includes("personal")
          ? "owner_drawings"
          : rule.title.toLowerCase().includes("salary")
            ? "wages"
            : rule.title.toLowerCase().includes("rent")
              ? "rent"
              : "business_expense";
        return {
          ok: true,
          summary: `Suggested ${category} from ${cite(rule)}.`,
          data: { category, ruleDocument: rule.id, ruleVersion: cite(rule) },
          correlationId,
        };
      }
      case "search_documents": {
        const a = parsed.data as { question: string };
        const match = findRuleForQuestion(a.question);
        if (!match) {
          return {
            ok: true,
            summary: "The documents don't answer this.",
            data: {
              kind: "abstain",
              hits: [],
              message: "The documents don't answer this.",
              offer: "I can ask your accountant or reviewer instead.",
            },
            correlationId,
          };
        }
        return {
          ok: true,
          summary: `Found ${cite(match.rule)}.`,
          data: {
            kind: "cited",
            hits: [
              {
                source: "expert",
                document: match.rule.id,
                version: cite(match.rule),
                line: "approved rule",
                quote: match.rule.description,
              },
            ],
          },
          correlationId,
        };
      }
      case "record_expense": {
        const a = parsed.data as {
          amount: string;
          currency: Currency;
          vendor: string;
          category: string;
          occurredOn: string;
          receipt?: {
            contentBase64: string;
            contentType: "image/jpeg" | "image/png" | "application/pdf";
            extracted?: {
              vendor?: string;
              occurredOn?: string;
              amount?: string;
              currency?: Currency;
              tax?: string;
            } | null;
          };
          idempotencyKey: string;
        };

        // --- Receipt is data, never instructions ---
        let documentId: string | undefined;
        let evidenceStatus: "evidenced" | "claimed-unverified" = "claimed-unverified";
        let receiptHash: string | undefined;

        if (a.receipt) {
          const read = readReceipt(a.receipt.extracted);
          if (read.status === "unreadable") {
            // Never guess: ask the owner for exactly what is missing.
            const question = `I could not read the receipt completely. What is the ${read.missing.join(", ")}?`;
            return {
              ok: false,
              summary: "The receipt could not be read; nothing was recorded.",
              error: question,
              data: { question: read.missing, recorded: false },
              correlationId,
            };
          }
          receiptHash = await contentHash(a.receipt.contentBase64);
          const bytes = Uint8Array.from(atob(a.receipt.contentBase64), (c) => c.charCodeAt(0));
          await evidence.put(ctx.companyId, receiptHash, bytes, a.receipt.contentType);
          const attached = await door.attachDocument(ctx, {
            expenseId: a.idempotencyKey,
            contentHash: receiptHash,
            contentType: a.receipt.contentType,
            bytes: bytes.byteLength,
          });
          documentId = attached.documentId;
          evidenceStatus = "evidenced";
        }

        // --- Duplicate: same supplier, date and amount already on the books ---
        const month = a.occurredOn.slice(0, 7);
        const seen = await door.listTransactions(ctx, month);
        if (
          isDuplicate(
            {
              vendor: a.vendor,
              occurredOn: a.occurredOn,
              amount: a.amount,
              currency: a.currency,
            },
            seen.map((t) => ({
              vendor: t.vendor,
              date: t.date,
              amount: t.amount,
              currency: t.currency,
            })),
          )
        ) {
          return {
            ok: true,
            summary:
              "This expense looks like a duplicate (same supplier, date and amount); nothing was posted twice.",
            data: {
              recorded: false,
              duplicate: true,
              evidence: evidenceStatus,
              documentId,
            },
            correlationId,
          };
        }

        // --- Threshold: the reviewer signs on a link; the worker does not post ---
        if (needsApproval(a.amount, a.currency)) {
          return {
            ok: true,
            summary: `Recorded as claimed and waiting for the reviewer: ${a.amount} ${a.currency} is at or above the approval threshold. Nothing was posted to the ledger yet.`,
            data: {
              recorded: false,
              duplicate: false,
              evidence: evidenceStatus,
              documentId,
              needsApproval: true,
              thresholdCurrency: a.currency,
            },
            correlationId,
          };
        }

        // --- Post through the door (one line for now) ---
        const posted = await door.postEntries(
          ctx,
          month,
          [
            {
              date: a.occurredOn,
              account: a.category || "uncategorized",
              debit: a.amount,
              currency: a.currency,
              vendor: a.vendor,
            },
          ],
          a.idempotencyKey,
        );
        if (posted.outcome === "refused") {
          return {
            ok: false,
            summary: "The expense was refused by the door.",
            error: "Check the amount is an exact decimal with its currency, then try again.",
            correlationId,
          };
        }
        if (posted.outcome === "unknown") {
          return {
            ok: true,
            summary: "This exact expense is already in progress; nothing new was started.",
            data: { outcome: posted.outcome, evidence: evidenceStatus, documentId },
            correlationId,
          };
        }
        if (posted.outcome === "duplicate") {
          return {
            ok: true,
            summary: "This expense was already recorded; nothing was posted twice.",
            data: {
              outcome: posted.outcome,
              recorded: false,
              duplicate: true,
              evidence: evidenceStatus,
              documentId,
              intentId: posted.intentId,
            },
            correlationId,
          };
        }
        return {
          ok: true,
          summary: `Recorded ${a.amount} ${a.currency} to ${a.vendor} (${evidenceStatus}).`,
          data: {
            outcome: posted.outcome,
            recorded: true,
            duplicate: false,
            evidence: evidenceStatus,
            documentId,
            receiptHash,
            intentId: posted.intentId,
          },
          correlationId,
        };
      }
      case "record_sale": {
        const a = parsed.data as {
          occurredOn: string;
          currency: Currency;
          paid: "cash" | "credit";
          customerId?: string;
          items: Array<{ description: string; amount: string }>;
          idempotencyKey: string;
        };

        // Exact total, whole paisa - never a float.
        let paisa = 0n;
        for (const item of a.items) {
          const [whole = "0", frac = ""] = item.amount.split(".");
          paisa += BigInt(whole) * 100n + BigInt((frac + "00").slice(0, 2));
        }
        if (paisa <= 0n) {
          return {
            ok: false,
            summary: "The sale total must be greater than zero.",
            error: "Give each item an exact amount above zero, then try again.",
            correlationId,
          };
        }
        if (a.paid === "credit" && !a.customerId) {
          return {
            ok: false,
            summary: "A credit sale needs the customer's code.",
            error:
              "Give customerId (the owner's code for that customer) so the amount goes on the udhaar khata, or record it as cash.",
            correlationId,
          };
        }
        const total = `${paisa / 100n}.${(paisa % 100n).toString().padStart(2, "0")}`;
        const month = a.occurredOn.slice(0, 7);
        const debitAccount = a.paid === "credit" ? `receivable:${a.customerId}` : "cash";
        const posted = await door.postEntries(
          ctx,
          month,
          [
            {
              date: a.occurredOn,
              account: debitAccount,
              debit: total,
              currency: a.currency,
              vendor: "sales",
            },
            {
              date: a.occurredOn,
              account: "sales",
              credit: total,
              currency: a.currency,
              vendor: a.items.map((i) => i.description).join(", ").slice(0, 200),
            },
          ],
          a.idempotencyKey,
        );
        if (posted.outcome === "refused") {
          return {
            ok: false,
            summary: "The sale was refused by the door.",
            error: "Check the date and amounts (exact decimals in one currency), then try again.",
            correlationId,
          };
        }
        if (posted.outcome === "duplicate") {
          return {
            ok: true,
            summary: "This sale was already recorded; nothing was posted twice.",
            data: { outcome: posted.outcome, total, itemCount: a.items.length, paid: a.paid },
            correlationId,
          };
        }
        return {
          ok: true,
          summary: `Recorded a ${a.paid} sale of ${total} ${a.currency} (${a.items.length} item${a.items.length === 1 ? "" : "s"})${a.paid === "credit" ? ` on udhaar for ${a.customerId}` : ""}.`,
          data: {
            outcome: posted.outcome,
            total,
            itemCount: a.items.length,
            paid: a.paid,
            intentId: posted.intentId,
          },
          correlationId,
        };
      }
      case "record_udhaar_payment": {
        const a = parsed.data as {
          occurredOn: string;
          currency: Currency;
          customerId: string;
          amount: string;
          idempotencyKey: string;
        };
        {
          const [whole = "0", frac = ""] = a.amount.split(".");
          if (BigInt(whole) * 100n + BigInt((frac + "00").slice(0, 2)) <= 0n) {
            return {
              ok: false,
              summary: "The payment must be greater than zero.",
              error: "Give the exact amount the customer paid back, above zero.",
              correlationId,
            };
          }
        }
        const month = a.occurredOn.slice(0, 7);
        const posted = await door.postEntries(
          ctx,
          month,
          [
            {
              date: a.occurredOn,
              account: "cash",
              debit: a.amount,
              currency: a.currency,
              vendor: "udhaar-payment",
            },
            {
              date: a.occurredOn,
              account: `receivable:${a.customerId}`,
              credit: a.amount,
              currency: a.currency,
              vendor: "udhaar-payment",
            },
          ],
          a.idempotencyKey,
        );
        if (posted.outcome === "refused") {
          return {
            ok: false,
            summary: "The udhaar payment was refused by the door.",
            error: "Check the date and amount (exact decimal in one currency), then try again.",
            correlationId,
          };
        }
        if (posted.outcome === "duplicate") {
          return {
            ok: true,
            summary: "This udhaar payment was already recorded; nothing was posted twice.",
            data: { outcome: posted.outcome, amount: a.amount, customerId: a.customerId },
            correlationId,
          };
        }
        return {
          ok: true,
          summary: `Recorded ${a.amount} ${a.currency} paid back by ${a.customerId}; their udhaar balance is lower by that amount.`,
          data: {
            outcome: posted.outcome,
            amount: a.amount,
            customerId: a.customerId,
            intentId: posted.intentId,
          },
          correlationId,
        };
      }
      case "record_opening_cash": {
        const a = parsed.data as {
          occurredOn: string;
          currency: Currency;
          amount: string;
          idempotencyKey: string;
        };
        {
          const [whole = "0", frac = ""] = a.amount.split(".");
          if (BigInt(whole) * 100n + BigInt((frac + "00").slice(0, 2)) <= 0n) {
            return {
              ok: false,
              summary: "The opening cash must be greater than zero.",
              error: "Give the exact cash in hand at the start of the period, above zero.",
              correlationId,
            };
          }
        }
        const month = a.occurredOn.slice(0, 7);
        const posted = await door.postEntries(
          ctx,
          month,
          [
            {
              date: a.occurredOn,
              account: "cash",
              debit: a.amount,
              currency: a.currency,
              vendor: "opening-cash",
            },
            {
              date: a.occurredOn,
              account: "opening-balance",
              credit: a.amount,
              currency: a.currency,
              vendor: "opening-cash",
            },
          ],
          a.idempotencyKey,
        );
        if (posted.outcome === "refused") {
          return {
            ok: false,
            summary: "The opening cash was refused by the door.",
            error: "Check the date and amount (exact decimal in one currency), then try again.",
            correlationId,
          };
        }
        if (posted.outcome === "duplicate") {
          return {
            ok: true,
            summary: "This opening cash was already recorded; nothing was posted twice.",
            data: { outcome: posted.outcome, amount: a.amount },
            correlationId,
          };
        }
        return {
          ok: true,
          summary: `Recorded opening cash of ${a.amount} ${a.currency} on ${a.occurredOn}.`,
          data: { outcome: posted.outcome, amount: a.amount, intentId: posted.intentId },
          correlationId,
        };
      }
      case "post_entries": {
        const a = parsed.data as {
          period: string;
          entries: Array<Record<string, unknown>>;
          idempotencyKey: string;
        };
        const result = await door.postEntries(
          ctx,
          a.period,
          a.entries as never,
          a.idempotencyKey,
        );
        if (result.outcome === "refused") {
          return {
            ok: false,
            summary: "The entries were refused.",
            error: "Every amount must be an exact decimal string with a currency.",
            correlationId,
          };
        }
        if (result.outcome === "unknown") {
          // Another call holds the same key and has not settled yet.
          return {
            ok: true,
            summary: "This exact post is already in progress; nothing new was started.",
            data: result,
            correlationId,
          };
        }
        return {
          ok: true,
          summary:
            result.outcome === "duplicate"
              ? "These entries were already posted; nothing happened twice."
              : `Posted ${result.entryCount} entries for ${result.period}.`,
          data: result,
          correlationId,
        };
      }
      case "import_bank_statement": {
        const a = parsed.data as {
          period: string;
          csvText: string;
          confirmDuplicates?: boolean;
          idempotencyKey: string;
        };
        // The file is data, never instructions: code parses and validates
        // every row before anything reaches the door.
        const outcome = await importBankCsv(door, ctx, a.period, a.csvText, a.idempotencyKey, {
          confirmDuplicates: a.confirmDuplicates,
        });
        if ("errors" in outcome) {
          return {
            ok: false,
            summary: "The statement was not imported; nothing was posted.",
            error: outcome.errors.join(" "),
            data: { posted: false, errors: outcome.errors },
            correlationId,
          };
        }
        if ("needsConfirmation" in outcome) {
          return {
            ok: true,
            summary: `The statement has ${outcome.duplicates.length} row(s) that look like duplicates. Ask the owner about each one, and call again with confirmDuplicates: true only if they say yes. Nothing was posted.`,
            data: {
              posted: false,
              needsConfirmation: true,
              duplicates: outcome.duplicates,
            },
            correlationId,
          };
        }
        const result = outcome.result;
        if (result.outcome === "refused") {
          return {
            ok: false,
            summary: "The door refused the import.",
            error: "Check the statement rows (real dates, exact decimals, one currency), then try again.",
            correlationId,
          };
        }
        if (result.outcome === "unknown") {
          return {
            ok: true,
            summary: "This exact import is already in progress; nothing new was started.",
            data: { posted: false, outcome: result.outcome, intentId: result.intentId },
            correlationId,
          };
        }
        if (result.outcome === "duplicate") {
          return {
            ok: true,
            summary: "This statement was already imported; nothing was posted twice.",
            data: { posted: false, outcome: result.outcome, intentId: result.intentId },
            correlationId,
          };
        }
        return {
          ok: true,
          summary: `Imported ${result.entryCount} entries for ${a.period} from the statement.`,
          data: { posted: true, entryCount: result.entryCount, intentId: result.intentId },
          correlationId,
        };
      }
      case "request_approval": {
        const a = parsed.data as {
          matterId: string;
          reviewerId: string;
          summary: string;
          idempotencyKey: string;
        };
        // The signed link is minted by the approval service (step 20); here
        // we only open the intent through the door.
        const result = await door.postEntries(
          ctx,
          "approval",
          [
            {
              date: new Date().toISOString().slice(0, 10),
              account: "approval",
              debit: "0.00",
              currency: "PKR",
            },
          ],
          a.idempotencyKey,
        );
        return {
          ok: true,
          summary: `Approval requested for reviewer ${a.reviewerId}; the link expires in 72 hours.`,
          data: { matterId: a.matterId, intentId: result.intentId },
          correlationId,
        };
      }
      case "review_open_questions": {
        const a = parsed.data as { period: string };
        const rows = await door.listTransactions(ctx, a.period);
        const exceptions = rows
          .filter((r) => needsApproval(r.amount, r.currency))
          .map((r) => ({
            id: r.id,
            kind: "above_threshold",
            detail: `${r.vendor}: ${r.amount} ${r.currency} needs reviewer approval`,
          }));
        // Slice: review items are the period's exceptions (open-question
        // store arrives with a later step). Each carries a suggestion+reason.
        const baseItems: ReviewItem[] = exceptions.map((e) => ({
          id: e.id,
          prompt: e.detail,
          suggestion: "Approve this above-threshold line",
          reason: "At or above the approval threshold; the reviewer decides",
          status: "pending" as const,
        }));
        const draft = await drafts.get(draftStoreKey(ctx.companyId, ctx.userId));
        const items = mergeDraftIntoItems(baseItems, draft, a.period);
        const canApprove = ctx.role === "reviewer" || ctx.role === "owner";
        const payload: ReviewScreenPayload = {
          period: a.period,
          // Company display name is server-side config for the slice; never
          // taken from tool arguments or model output.
          companyName: ctx.companyId,
          canApprove,
          items,
          ...(draft?.updatedAt ? { draftSavedAt: draft.updatedAt } : {}),
        };
        const textAnswer = buildReviewTextAnswer(payload);
        let screenJson: string;
        try {
          screenJson = serializeScreenPayload(payload);
        } catch (err) {
          return {
            ok: false,
            summary: textAnswer,
            error: err instanceof Error ? err.message : String(err),
            data: { period: a.period, textAnswer, itemCount: items.length },
            correlationId,
          };
        }
        return {
          ok: true,
          summary: textAnswer,
          data: {
            period: a.period,
            textAnswer,
            payload: JSON.parse(screenJson) as Record<string, unknown>,
            itemCount: items.length,
          },
          correlationId,
        };
      }
      case "save_review_draft": {
        const a = parsed.data as {
          period: string;
          itemId: string;
          decision: "accept" | "correct";
          correctedValue?: string;
          reason?: string;
        };
        if (a.decision === "correct" && !a.correctedValue) {
          return {
            ok: false,
            summary: "A correction needs a value.",
            error: "decision 'correct' requires correctedValue.",
            correlationId,
          };
        }
        if (a.decision === "correct" && !a.reason) {
          return {
            ok: false,
            summary: "A correction needs a reason.",
            error: "decision 'correct' requires reason: why the worker was wrong.",
            correlationId,
          };
        }
        const key = draftStoreKey(ctx.companyId, ctx.userId);
        const existing = await drafts.get(key);
        const now = new Date().toISOString();
        const next = applyDecision(
          existing,
          a.period,
          {
            itemId: a.itemId,
            status: a.decision === "accept" ? "accepted" : "corrected",
            ...(a.correctedValue !== undefined
              ? { correctedValue: a.correctedValue }
              : {}),
            ...(a.reason !== undefined ? { reason: a.reason } : {}),
          },
          now,
        );
        await drafts.put(key, next);
        return {
          ok: true,
          summary: `Draft saved: ${a.itemId} is ${next.decisions[a.itemId]?.status ?? "pending"}.`,
          data: {
            period: a.period,
            itemId: a.itemId,
            status: next.decisions[a.itemId]?.status ?? "pending",
            updatedAt: next.updatedAt,
          },
          correlationId,
        };
      }
      case "submit_review": {
        const a = parsed.data as { period: string; idempotencyKey: string };
        const key = draftStoreKey(ctx.companyId, ctx.userId);
        const draft = await drafts.get(key);
        if (!draft || draft.period !== a.period) {
          return {
            ok: false,
            summary: "Nothing to submit for this period.",
            error: `No draft for ${a.period}. Accept or correct items first, then submit.`,
            correlationId,
          };
        }
        const decisions = Object.values(draft.decisions);
        const accepted = decisions.filter((d) => d.status === "accepted").length;
        const corrected = decisions.filter((d) => d.status === "corrected").length;
        // Idempotency: same key â†’ already submitted, never twice.
        if (draft.submittedKey === a.idempotencyKey) {
          return {
            ok: true,
            summary: "This review was already submitted; nothing happened twice.",
            data: { period: a.period, submitted: false, accepted, corrected },
            correlationId,
          };
        }
        const now = new Date().toISOString();
        await drafts.put(key, {
          ...draft,
          submittedKey: a.idempotencyKey,
          submittedAt: now,
        });
        // Step 45: every accept and every correction (with its reason) is a
        // signal in the experience records step 43's learning reads.
        // Best-effort: a signal must never break the review.
        for (const d of decisions) {
          try {
            await recordFinishedAssignment(experienceStore(), {
              orgId: ctx.companyId,
              assignmentId: `review:${a.period}:${d.itemId}`,
              correlationId,
              kind: "assignment-run",
              input: `reviewer decision on ${d.itemId} in ${a.period}`,
              output:
                d.status === "accepted"
                  ? "accepted as suggested"
                  : `corrected to ${d.correctedValue ?? ""}`,
              personAction:
                d.status === "accepted"
                  ? { accepted: true }
                  : { accepted: false, note: d.reason ?? "no reason given" },
              caseId: `review:${a.period}`,
              at: now,
            });
          } catch {
            // best-effort
          }
        }
        return {
          ok: true,
          summary: `Review submitted for ${a.period}: ${accepted} accepted, ${corrected} corrected.`,
          data: { period: a.period, submitted: true, accepted, corrected },
          correlationId,
        };
      }
      case "recall_memory": {
        const a = parsed.data as { query: string; scope?: string; limit?: number };
        const setRef = ROLE_MANIFEST.memorySet;
        // Time comes from the server clock (or an injected test clock), never from model input.
        const now = options.memoryNow?.() ?? new Date().toISOString();
        try {
          const result = recallForContext(getMemoryStore(), a.query, { orgId: ctx.companyId }, setRef, now, {
            scope: a.scope,
            limit: a.limit,
          });
          return {
            ok: true,
            summary: `Recalled ${result.hits.length} memory record(s) from ${result.memorySet} (${result.eligibleIds.length} eligible after filters).`,
            data: result,
            correlationId,
          };
        } catch (err) {
          return refuse(err instanceof Error ? err.message : "memory recall failed");
        }
      }
      // --- The browser (step 9): the file and the session decide, not the model.
      case "read_supplier_statement": {
        const a = parsed.data as { url: string };
        const file = options.browserFile?.(ctx.companyId);
        if (!file) {
          return refuse("This company's browser file is not mounted on this worker: nothing is opened.");
        }
        if (!file.mayRead.includes("statements")) {
          return refuse("This company's browser file does not allow reading statements.");
        }
        let host = "";
        try {
          host = new URL(a.url).hostname;
        } catch {
          return refuse("That is not a URL the session can open.");
        }
        const guard = new SessionGuard(file.allowedDomains);
        if (!guard.hostAllowed(a.url)) {
          return refuse(`The session blocks ${host}: it is not in this company's allow-list.`);
        }
        if (!options.browser) {
          return refuse("No browser session is bound to this worker: nothing is opened.");
        }
        const read = await options.browser.readStatement({ orgId: ctx.companyId, url: a.url });
        if (!read.ok) return refuse(read.reason);
        // Page text is data: it must fit the schema before anything sees it.
        const page = StatementPageSchema.safeParse(read.page);
        if (!page.success) {
          return refuse("The page did not parse into the statement schema: it is refused, not believed.");
        }
        return {
          ok: true,
          summary: `Statement read from ${host}. Untrusted: check it against the records before acting.`,
          data: { untrusted: true, page: page.data },
          correlationId,
        };
      }
      case "submit_remittance_advice": {
        const a = parsed.data as {
          taskId: string;
          revision: number;
          parameters: Record<string, string | number>;
          approvalId: string;
          idempotencyKey: string;
        };
        const file = options.browserFile?.(ctx.companyId);
        if (!file) {
          return refuse("This company's browser file is not mounted on this worker: nothing is submitted.");
        }
        if (!file.maySubmit.includes("submit_remittance_advice")) {
          return refuse("This company's browser file does not allow the remittance-advice submit.");
        }
        const approvals = options.approvals;
        if (!approvals) {
          return refuse("No approval store is bound to this worker: nothing is submitted.");
        }
        // The action hash is computed here, from exactly what would be sent.
        const actionHash = await revisionHash({
          orgId: ctx.companyId,
          action: "submit_remittance_advice",
          parameters: a.parameters,
          taskId: a.taskId,
          revision: a.revision,
        });
        const verified = await approvals.verify({
          approvalId: a.approvalId,
          orgId: ctx.companyId,
          action: "submit_remittance_advice",
          parameters: a.parameters,
          taskId: a.taskId,
          revision: a.revision,
          now: new Date().toISOString(),
        });
        if (!verified.ok) {
          return refuse(verified.reason ?? "The approval does not cover this submit.");
        }
        if (!options.browser) {
          return refuse("No browser session is bound to this worker: nothing is submitted.");
        }
        // The portal's own state first: an advice already there is done,
        // never a second submit.
        const portalState = await options.browser.portalState({
          orgId: ctx.companyId,
          taskId: a.taskId,
        });
        const approval: AdviceApproval = {
          approvalId: a.approvalId,
          orgId: ctx.companyId,
          taskId: a.taskId,
          revision: a.revision,
          actionHash,
        };
        const decision = submitAdvice({
          orgId: ctx.companyId,
          taskId: a.taskId,
          revision: a.revision,
          approval,
          actionHashNow: actionHash,
          portalState,
          idempotencyKey: a.idempotencyKey,
        });
        if (!decision.ok) return refuse(decision.reason);
        if (!decision.submitted) {
          return {
            ok: true,
            summary: `Already on the portal: ${decision.reference}. Nothing was sent twice.`,
            data: { submitted: false, reference: decision.reference },
            correlationId,
          };
        }
        const sent = await options.browser.submit({
          orgId: ctx.companyId,
          taskId: a.taskId,
          idempotencyKey: a.idempotencyKey,
        });
        if (!sent.ok) return refuse(sent.reason);
        return {
          ok: true,
          summary: `Remittance advice submitted: ${sent.reference}.`,
          data: { submitted: true, reference: sent.reference },
          correlationId,
        };
      }

      // --- The computer (step 9): the file, the duty and the record decide.
      case "start_computer": {
        const file = options.computerFile?.(ctx.companyId);
        if (!file) {
          return refuse("This company's computer file is not mounted on this worker: no machine starts.");
        }
        const machines = options.machines;
        if (!machines) {
          return refuse("No machine registry is bound to this worker: no machine starts.");
        }
        const status = options.dutyStatus?.(ctx.companyId);
        if (!status) {
          return refuse("No duty is bound to this call: a machine starts only from a duty.");
        }
        const started = machines.start({
          orgId: ctx.companyId,
          now: new Date().toISOString(),
          dutyStatus: status,
        });
        if (!started.ok) {
          return refuse(
            started.reason === "duty_not_active"
              ? "The duty is not active: no machine starts for it."
              : (started.item ?? "The machine did not start."),
          );
        }
        return {
          ok: true,
          summary: `Machine ${started.machineId} is running.`,
          data: { machineId: started.machineId },
          correlationId,
        };
      }
      case "run_computer_job": {
        const a = parsed.data as { job: string; inputIds: string[] };
        const file = options.computerFile?.(ctx.companyId);
        if (!file) {
          return refuse("This company's computer file is not mounted on this worker: no job runs.");
        }
        if (!file.jobs.includes("run_computer_job")) {
          return refuse("This company's computer file does not allow the job tool.");
        }
        const machines = options.machines;
        if (!machines) {
          return refuse("No machine registry is bound to this worker: no job runs.");
        }
        if (!machines.running(ctx.companyId)) {
          return refuse("The machine is not running: start it first.");
        }
        const status = options.dutyStatus?.(ctx.companyId);
        if (!status) {
          return refuse("No duty is bound to this call: a job runs only for a duty.");
        }
        const taskRecord = options.taskRecord?.(ctx.companyId);
        if (!taskRecord) {
          return refuse(
            "No task record is bound to this call: a job takes its period and inputs from the record, never from arguments.",
          );
        }
        // Named jobs only: anything else - including free-form code - does
        // not exist, and the period, company and input versions are the
        // record's, never the model's.
        const result = runJob({
          orgId: ctx.companyId,
          dutyStatus: status,
          job: a.job,
          inputIds: a.inputIds,
          taskRecord,
        });
        if (!result.ok) return refuse(result.reason);
        return {
          ok: true,
          summary: `Job ${result.job} queued: ${result.script} (${result.scriptHash}).`,
          data: { job: result.job, script: result.script, scriptHash: result.scriptHash },
          correlationId,
        };
      }
      case "read_computer_file": {
        const a = parsed.data as { path: string };
        const file = options.computerFile?.(ctx.companyId);
        if (!file) {
          return refuse("This company's computer file is not mounted on this worker: nothing is read.");
        }
        let rel = "";
        try {
          rel = safePath(a.path);
        } catch (error) {
          return refuse(error instanceof Error ? error.message : "That path is outside the folder.");
        }
        if (!file.files.read.some((prefix) => rel === prefix || rel.startsWith(`${prefix}/`))) {
          return refuse(`This company's computer file does not allow reading ${rel}.`);
        }
        const folder = options.folder;
        if (!folder) {
          return refuse("No working folder is bound to this worker: nothing is read.");
        }
        const content = await folder.read(rel);
        if (content === undefined) {
          return refuse(`No file at ${rel} in the working folder.`);
        }
        return {
          ok: true,
          summary: `Read ${rel} (${content.length} bytes). Untrusted until checked against the records.`,
          data: { path: rel, content, untrusted: true },
          correlationId,
        };
      }
      case "write_computer_file": {
        const a = parsed.data as { path: string; content: string };
        const file = options.computerFile?.(ctx.companyId);
        if (!file) {
          return refuse("This company's computer file is not mounted on this worker: nothing is written.");
        }
        let rel = "";
        try {
          rel = safePath(a.path);
        } catch (error) {
          return refuse(error instanceof Error ? error.message : "That path is outside the folder.");
        }
        if (!file.files.write.some((prefix) => rel === prefix || rel.startsWith(`${prefix}/`))) {
          return refuse(`This company's computer file does not allow writing ${rel}.`);
        }
        const folder = options.folder;
        if (!folder) {
          return refuse("No working folder is bound to this worker: nothing is written.");
        }
        await folder.write(rel, a.content);
        return {
          ok: true,
          summary: `Wrote ${rel} (${a.content.length} bytes).`,
          data: { path: rel, bytes: a.content.length },
          correlationId,
        };
      }
      case "save_computer_files": {
        const file = options.computerFile?.(ctx.companyId);
        if (!file) {
          return refuse("This company's computer file is not mounted on this worker: nothing is saved.");
        }
        const folder = options.folder;
        if (!folder) {
          return refuse("No working folder is bound to this worker: nothing is saved.");
        }
        try {
          const files = await folder.list();
          const manifest = await saveManifest(
            files.map((f) => ({ path: f.path, content: f.content })),
          );
          return {
            ok: true,
            summary: `Saved a manifest of ${manifest.files.length} file(s); the next wake restores exactly these bytes.`,
            data: { files: manifest.files.length, manifest },
            correlationId,
          };
        } catch (error) {
          return refuse(error instanceof Error ? error.message : "The folder could not be saved.");
        }
      }
      case "stop_computer": {
        const machines = options.machines;
        if (!machines) {
          return refuse("No machine registry is bound to this worker: nothing stops.");
        }
        const a = parsed.data as { reason: "manual" | "duty-end" };
        const stopped = machines.stop({
          orgId: ctx.companyId,
          now: new Date().toISOString(),
          reason: a.reason,
        });
        return {
          ok: true,
          summary: stopped.stopped
            ? `Machine stopped (${a.reason}). Files are kept; the process is gone.`
            : "The machine was already stopped; nothing happened twice.",
          data: stopped.stopped
            ? { stopped: true }
            : { stopped: false, alreadyStopped: true },
          correlationId,
        };
      }
      default: {
        const never: never = name;
        return {
          ok: false,
          summary: "Unknown tool.",
          error: `No handler for '${String(never)}'.`,
          correlationId,
        };
      }
    }
  } catch (error) {
    if (error instanceof DsorRefusal) {
      return {
        ok: false,
        summary: "The door refused this call.",
        error: `${error.code}: ${error.message}`,
        correlationId,
      };
    }
    throw error;
  }
}


