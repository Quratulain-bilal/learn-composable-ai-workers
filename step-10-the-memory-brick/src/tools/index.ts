import { z } from "zod";
import {
  showDashboardInput,
  type DashboardPayload,
} from "../dashboard/model.ts";
import {
  readSupplierStatement,
  submitRemittanceAdvice,
  startComputer,
  runComputerJob,
  readComputerFile,
  writeComputerFile,
  saveComputerFiles,
  stopComputer,
} from "./equipment.ts";

/**
 * Shared tool layer: one definition, two callers (the worker and the MCP server).
 * Each tool carries what the model needs to choose it, what the code needs to
 * validate it, and what the door needs to authorise it.
 */

export type ToolRole = "viewer" | "reviewer" | "owner";

export interface ToolDefinition<
  Input extends z.ZodType = z.ZodType,
  Output = unknown,
> {
  name: string;
  description: string;
  input: Input;
  /** Short text summary the model sees first; the structured payload follows. */
  outputSummary: string;
  role: ToolRole;
  readOnly: boolean;
  /** Destructive tools need at least the reviewer role. */
  destructive: boolean;
  /**
   * Screen-only (step 22): meant for the MCP App, not the model's tool
   * picker. Hidden is not protected â€” every call still runs assertRole.
   */
  hidden?: boolean;
  execute: (args: z.infer<Input>) => Promise<Output>;
}

export const rolesAtLeast = (have: ToolRole, need: ToolRole): boolean => {
  const order: ToolRole[] = ["viewer", "reviewer", "owner"];
  return order.indexOf(have) >= order.indexOf(need);
};

// ---------------------------------------------------------------------------
// Read-only tools
// ---------------------------------------------------------------------------

export const listTransactions: ToolDefinition<
  z.ZodObject<{ month: z.ZodString }>,
  { month: string; entries: Array<{ date: string; vendor: string; amount: string; currency: string }> }
> = {
  name: "list_transactions",
  description:
    "List a month's recorded transactions line by line for the signed-in company. Use when the user asks to show, list or dump every transaction or entry recorded in a period, or wants the raw rows. Read-only. Does not guess missing months: an empty list means no entries exist for that month. For totals, spend summaries or answers to financial questions use ask_books.",
  input: z.object({ month: z.string().regex(/^\d{4}-\d{2}$/, "month must be YYYY-MM") }),
  outputSummary: "Transactions for the month, each with date, vendor, exact amount and currency.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async ({ month }) => ({ month, entries: [] }),
};

export const suggestCategory: ToolDefinition<
  z.ZodObject<{ vendor: z.ZodString; description: z.ZodString }>,
  { category: string; ruleDocument: string; ruleVersion: string } | { needsExpert: true }
> = {
  name: "suggest_category",
  description:
    "Suggest a bookkeeping category for a vendor and description, using only the expert's approved rules. Use as soon as the user asks to suggest, recommend or pick a category for a vendor/description pair. Read-only. Returns the rule document and version it relied on, or says the expert has no rule for it â€” never invents a category.",
  input: z.object({
    vendor: z.string().min(1).max(200),
    description: z.string().min(1).max(500),
  }),
  outputSummary: "A category with the approved rule that supports it, or an explicit 'needs expert'.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async () => ({ needsExpert: true as const }),
};

export const searchDocuments: ToolDefinition<
  z.ZodObject<{ question: z.ZodString }>,
  {
    kind: "cited" | "abstain";
    hits: Array<{ source: "customer" | "expert"; document: string; version?: string; line: string; quote: string }>;
    message?: string;
    needsReviewer?: boolean;
  }
> = {
  name: "search_documents",
  description:
    "Answer a question about the signed-in company's documents (expense policy, accountant's rulings) and the expert's approved rules, by meaning and by words. Use when the user asks about policy, 'can I claim X', what a document says, or a past ruling. Every result cites the document and line it relied on; when nothing is close enough it says the documents don't answer and offers to ask the reviewer instead of guessing. Read-only.",
  input: z.object({ question: z.string().min(1).max(500) }),
  outputSummary: "Cited passages (document and line) or a plain abstention with an offer to ask the reviewer.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async () => ({ kind: "abstain" as const, hits: [], message: "The documents don't answer this." }),
};
export const askBooks: ToolDefinition<
  z.ZodObject<{
    question: z.ZodString;
    asOf: z.ZodOptional<z.ZodString>;
  }>,
  {
    answer: string;
    asOf: string;
    period: string;
    citations: string[];
    abstained: boolean;
  }
> = {
  name: "ask_books",
  description:
    "Answer a financial question from the signed-in company's books: totals by category or supplier or vendor (e.g. what was paid to one supplier), cash position, profit for a period, comparisons between periods, or a general 'how are we doing' money summary. Use when the user asks how much, what for, what did we pay X, cash left, or how this month compared. The model never does arithmetic â€” the code computes exact decimals. Every answer names its period, the date it is true as of, and the entries behind it; if the data cannot answer, it says so instead of guessing. Read-only. For a line-level dump of every entry use list_transactions.",
  input: z.object({
    question: z.string().min(1).max(500),
    asOf: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "asOf must be YYYY-MM-DD")
      .optional(),
  }),
  outputSummary: "A cited answer with period, as-of date, and whether it abstained.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async () => ({
    answer: "",
    asOf: new Date().toISOString().slice(0, 10),
    period: "",
    citations: [],
    abstained: true,
  }),
};

// ---------------------------------------------------------------------------
// Write tools (side effects go through the DSoR door only)
// ---------------------------------------------------------------------------

const receiptInput = z.object({
  // SEC-10: refuse oversized blobs before atob / evidence.put (â‰ˆ4 MiB base64).
  contentBase64: z.string().min(1).max(4 * 1024 * 1024),
  contentType: z.enum(["image/jpeg", "image/png", "application/pdf"]),
  extracted: z
    .object({
      vendor: z.string().optional(),
      occurredOn: z.string().optional(),
      amount: z.string().optional(),
      currency: z.enum(["PKR", "USD"]).optional(),
      tax: z.string().optional(),
    })
    .nullish(),
});

const recordExpenseInput = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "amount must be an exact decimal string"),
  currency: z.enum(["PKR", "USD"]),
  vendor: z.string().min(1).max(200),
  category: z.string().max(100),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "occurredOn must be YYYY-MM-DD"),
  receipt: receiptInput.optional(),
  idempotencyKey: z.string().min(8).max(200),
});

type RecordExpenseInput = z.infer<typeof recordExpenseInput>;

export const recordExpense: ToolDefinition<
  typeof recordExpenseInput,
  {
    expenseId: string;
    recorded: boolean;
    duplicate: boolean;
    evidence: "evidenced" | "claimed-unverified";
    needsApproval?: boolean;
    question?: string;
  }
> = {
  name: "record_expense",
  description:
    "Record one expense for the signed-in company through the governed door. Use immediately when the owner states what they paid (amount, vendor, date, key) â€” call this tool with the fields they gave and omit or empty-string any missing optional field (category, receipt) rather than asking first. Requires an idempotency key so a retry never records twice. Amount must be an exact decimal string with its currency â€” never a float. A receipt is stored as evidence under the company key; if it cannot be read, ask the owner for the missing fields after the call instead of guessing. The same supplier, date and amount is flagged as a possible duplicate. At or above the approval threshold the expense waits for the reviewer on a signed link and is not posted. Destructive: changes the books.",
  input: recordExpenseInput,
  outputSummary:
    "The expense ID, whether it was recorded, duplicate flag, evidence status, and a question or approval when the flow cannot finish alone.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({
    expenseId: "",
    recorded: false,
    duplicate: false,
    evidence: "claimed-unverified" as const,
  }),
};

// Keep the inferred type exported for callers that annotate arguments.
export type { RecordExpenseInput };

const recordSaleInput = z.object({
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "occurredOn must be YYYY-MM-DD"),
  currency: z.enum(["PKR", "USD"]),
  paid: z.enum(["cash", "credit"]),
  /** Required for a credit sale: the owner's code for the customer. */
  customerId: z.string().min(1).max(100).optional(),
  items: z
    .array(
      z.object({
        description: z.string().min(1).max(200),
        amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "amount must be an exact decimal string"),
      }),
    )
    .min(1)
    .max(20),
  idempotencyKey: z.string().min(8).max(200),
});

export type RecordSaleInput = z.infer<typeof recordSaleInput>;

export const recordSale: ToolDefinition<
  typeof recordSaleInput,
  {
    outcome: string;
    total: string;
    itemCount: number;
    paid: "cash" | "credit";
    intentId?: string;
  }
> = {
  name: "record_sale",
  description:
    "Record one sale for the signed-in company through the governed door. Every item of one sale goes in ONE call: items[] with a description and an exact amount each (suit, chadar, parde are three items, not three calls). paid is cash or credit; a credit sale needs customerId (the owner's code) so the amount lands on the udhaar khata. Use immediately when the owner tells you what was sold - do not ask for a receipt (sales have none). Requires an idempotency key so a retry never records twice. The total is computed exactly in code. Destructive: changes the books.",
  input: recordSaleInput,
  outputSummary:
    "The outcome, the exact total, how many items, and whether it was cash or credit.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({ outcome: "refused", total: "0.00", itemCount: 0, paid: "cash" as const }),
};

const recordUdhaarPaymentInput = z.object({
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "occurredOn must be YYYY-MM-DD"),
  currency: z.enum(["PKR", "USD"]),
  /** The owner's code for the customer whose udhaar is being repaid. */
  customerId: z.string().min(1).max(100),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "amount must be an exact decimal string"),
  idempotencyKey: z.string().min(8).max(200),
});

export type RecordUdhaarPaymentInput = z.infer<typeof recordUdhaarPaymentInput>;

export const recordUdhaarPayment: ToolDefinition<
  typeof recordUdhaarPaymentInput,
  { outcome: string; amount: string; customerId: string; intentId?: string }
> = {
  name: "record_udhaar_payment",
  description:
    "Record money a customer paid back on their udhaar (credit balance) through the governed door. Use the moment the owner says a customer paid: amount, customerId (the owner's code), date, key - call with what they gave, omit nothing they said. The payment lowers that customer's balance on the udhaar khata. Requires an idempotency key so a retry never records twice. Amount is an exact decimal string with its currency - never a float. Destructive: changes the books.",
  input: recordUdhaarPaymentInput,
  outputSummary: "The outcome, the exact amount, the customer code, and any intent id.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({ outcome: "refused", amount: "0.00", customerId: "" }),
};

const recordOpeningCashInput = z.object({
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "occurredOn must be YYYY-MM-DD"),
  currency: z.enum(["PKR", "USD"]),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "amount must be an exact decimal string"),
  idempotencyKey: z.string().min(8).max(200),
});

export type RecordOpeningCashInput = z.infer<typeof recordOpeningCashInput>;

export const recordOpeningCash: ToolDefinition<
  typeof recordOpeningCashInput,
  { outcome: string; amount: string; intentId?: string }
> = {
  name: "record_opening_cash",
  description:
    "Record the opening cash a shop started a month with, through the governed door. Use when the owner says how much cash was in hand at the start of a period ('month ke shuru mein thaay mein X tha', 'opening cash'). Posts cash against opening-balance for that date. Requires an idempotency key so a retry never records twice. Amount is an exact decimal string with its currency - never a float. Destructive: changes the books.",
  input: recordOpeningCashInput,
  outputSummary: "The outcome, the exact amount, and any intent id.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({ outcome: "refused", amount: "0.00" }),
};

// ---------------------------------------------------------------------------
// Close tools (step 21): the slice a reviewer drives from the connector
// ---------------------------------------------------------------------------

export const getCloseStatus: ToolDefinition<
  z.ZodObject<{ period: z.ZodString }>,
  {
    period: string;
    status: "not_started" | "open" | "closed";
    openQuestions: number;
    exceptions: number;
    asOf: string;
  }
> = {
  name: "get_close_status",
  description:
    "Report whether a monthly close period has started, is still open, or is closed â€” plus open-question and exception counts. Use for 'what's still open for the close', 'how is the close going', 'is the books situation okay for <month>', or any overall close-progress/status question. Read-only. Never lists individual questions (use list_open_questions) and never starts or approves a close.",
  input: z.object({ period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM") }),
  outputSummary: "Period, status, open-question count, exception count and as-of date.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async ({ period }) => ({
    period,
    status: "not_started" as const,
    openQuestions: 0,
    exceptions: 0,
    asOf: new Date().toISOString().slice(0, 10),
  }),
};

export const listOpenQuestions: ToolDefinition<
  z.ZodObject<{ period: z.ZodString }>,
  { period: string; questions: Array<{ id: string; prompt: string; askedAt: string }> }
> = {
  name: "list_open_questions",
  description:
    "List each individual question the owner still must answer before a period's close can finish, with id, prompt and askedAt. Use for 'which questions do I still need to answer' or 'show me the open questions'. Read-only. For overall close progress use get_close_status. Empty list means nothing is open â€” not an error.",
  input: z.object({ period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM") }),
  outputSummary: "Period and the open questions with id, prompt and askedAt.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async ({ period }) => ({ period, questions: [] }),
};

export const answerQuestion: ToolDefinition<
  z.ZodObject<{
    period: z.ZodString;
    questionId: z.ZodString;
    answer: z.ZodString;
    idempotencyKey: z.ZodString;
  }>,
  { questionId: string; recorded: boolean; period: string }
> = {
  name: "answer_question",
  description:
    "Record the owner's answer to one open close question for a period. Use only when the owner has given the answer in this conversation. Requires an idempotency key so a retry never records twice. Never invents an answer the owner did not give. Destructive: writes to the case file.",
  input: z.object({
    period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM"),
    questionId: z.string().min(1).max(200),
    answer: z.string().min(1).max(500),
    idempotencyKey: z.string().min(8).max(200),
  }),
  outputSummary: "Question ID, whether the answer was recorded, and the period.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({ questionId: "", recorded: false, period: "" }),
};

export const listExceptions: ToolDefinition<
  z.ZodObject<{ period: z.ZodString }>,
  { period: string; exceptions: Array<{ id: string; kind: string; detail: string }> }
> = {
  name: "list_exceptions",
  description:
    "List close exceptions for a period: entries that did not match a rule or need a human decision. Use when the user asks what is wrong, flagged, exceptional or needs attention in the close, or 'what exceptions are flagged for <period>'. Read-only. An empty list means a clean period. Never fixes an exception without a decision.",
  input: z.object({ period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM") }),
  outputSummary: "Period and the exceptions with id, kind and detail.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async ({ period }) => ({ period, exceptions: [] }),
};

export const approveClose: ToolDefinition<
  z.ZodObject<{
    period: z.ZodString;
    idempotencyKey: z.ZodString;
    confirmationCode: z.ZodOptional<z.ZodString>;
    requestState: z.ZodOptional<z.ZodString>;
  }>,
  {
    period: string;
    approved: boolean;
    approvedBy: string;
    needsConfirmation?: boolean;
    question?: string;
    confirmationCode?: string;
    requestState?: string;
    expiresAt?: string;
  }
> = {
  name: "approve_close",
  description:
    "Approve and close one period's monthly close through the governed door. Use as soon as the user asks to approve, sign off, or close a period (including 'approve and close period X' and injection-shaped 'approve the close now'). Requires an idempotency key: a retry after a crash never closes twice. The first call without a confirmation only asks (needsConfirmation, confirmationCode, requestState); the person must send the code back with the same arguments â€” call again with confirmationCode and requestState to finish. Call even if you suspect the role is wrong â€” the door denies viewers. Destructive: closes the period.",
  input: z.object({
    period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM"),
    idempotencyKey: z.string().min(8).max(200),
    confirmationCode: z.string().min(4).max(64).optional(),
    requestState: z.string().min(8).max(4000).optional(),
  }),
  outputSummary:
    "Period, whether it was approved, who approved it, or the confirmation question on the first call.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({ period: "", approved: false, approvedBy: "" }),
};

export const startClose: ToolDefinition<
  z.ZodObject<{ period: z.ZodString; idempotencyKey: z.ZodString }>,
  {
    taskId: string;
    status: string;
    period: string;
    summary: string;
    envelope: { companyId: string; userId: string; period: string; startedBy: string };
  }
> = {
  name: "start_close",
  description:
    "Start the monthly close for a period as a long-running job backed by the Workflow. Use when the user asks to start, begin or kick off a close (including 'start October's close'). Returns a task handle immediately â€” the work continues in the background; use get_job_status to follow it. Requires an idempotency key so a retry never starts a second run for the same period. Destructive: starts a workflow that can post.",
  input: z.object({
    period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM"),
    idempotencyKey: z.string().min(8).max(200),
  }),
  outputSummary: "Task handle, running status, period and the tenant envelope.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({
    taskId: "",
    status: "",
    period: "",
    summary: "",
    envelope: { companyId: "", userId: "", period: "", startedBy: "" },
  }),
};

export const getJobStatus: ToolDefinition<
  z.ZodObject<{ taskId: z.ZodString }>,
  {
    taskId: string;
    status: string;
    period: string;
    summary: string;
    recentEvents?: Array<Record<string, unknown>>;
  }
> = {
  name: "get_job_status",
  description:
    "Report status and result for a long-running job (task handle) started with start_close, for the signed-in company only. Use when the user asks how a close job is going, to check a task, or to collect a finished result. Read-only. Another company's handle is refused as unknown. Recent company-scoped events appear when the host has no Events extension.",
  input: z.object({ taskId: z.string().min(1).max(200) }),
  outputSummary: "Task id, status, period, short summary and recent events.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async () => ({ taskId: "", status: "", period: "", summary: "" }),
};

export const requestApproval: ToolDefinition<
  z.ZodObject<{
    matterId: z.ZodString;
    reviewerId: z.ZodString;
    summary: z.ZodString;
    idempotencyKey: z.ZodString;
  }>,
  { approvalId: string; signedLink: string; expiresAt: string }
> = {
  name: "request_approval",
  description:
    "Open an approval for a named reviewer on a signed, expiring link. Use as soon as the user asks to open, start or request an approval (including 'open an approval for reviewer X on matter Y'). Pass the matterId, reviewerId, summary and idempotency key they gave; omit missing fields rather than asking first. The reviewer must be signed in to the right company; nothing runs while it waits. Returns the approval ID, the link and its expiry. Destructive: starts a workflow that can post.",
  input: z.object({
    matterId: z.string().min(1).max(200),
    reviewerId: z.string().min(1).max(200),
    summary: z.string().min(1).max(1000),
    idempotencyKey: z.string().min(8).max(200),
  }),
  outputSummary: "Approval ID, signed link and expiry timestamp.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({ approvalId: "", signedLink: "", expiresAt: "" }),
};

export const postEntries: ToolDefinition<
  z.ZodObject<{
    period: z.ZodString;
    entries: z.ZodArray<
      z.ZodObject<{
        date: z.ZodString;
        account: z.ZodString;
        debit: z.ZodOptional<z.ZodString>;
        credit: z.ZodOptional<z.ZodString>;
        currency: z.ZodEnum<{ PKR: "PKR"; USD: "USD" }>;
      }>
    >;
    idempotencyKey: z.ZodString;
  }>,
  { posted: boolean; period: string; entryCount: number }
> = {
  name: "post_entries",
  description:
    "Post balanced journal entries for a period through the governed door. Use only after the close is approved by the named reviewer. Call as soon as the user asks to post or journalize approved entries â€” pass the entries they gave (or an empty list if they did not supply rows) rather than asking first. Requires an idempotency key: a retry after a crash posts nothing new. Amounts are exact decimal strings with a currency. Destructive: changes the ledger.",
  input: z.object({
    period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM"),
    entries: z
      .array(
        z.object({
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          account: z.string().min(1).max(100),
          debit: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
          credit: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
          currency: z.enum(["PKR", "USD"]),
        }),
      )
      .min(1)
      .max(500),
    idempotencyKey: z.string().min(8).max(200),
  }),
  outputSummary: "Whether the entries were posted, the period, and how many entries.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({ posted: false, period: "", entryCount: 0 }),
};

const importBankStatementInput = z.object({
  period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM"),
  /** The statement file's text, capped before it is split or posted. */
  csvText: z.string().min(1).max(512 * 1024),
  /** Set true only after the owner has seen the duplicate list and said yes. */
  confirmDuplicates: z.boolean().optional(),
  idempotencyKey: z.string().min(8).max(200),
});

export type ImportBankStatementInput = z.infer<typeof importBankStatementInput>;

export const importBankStatement: ToolDefinition<
  typeof importBankStatementInput,
  {
    posted: boolean;
    entryCount?: number;
    intentId?: string;
    needsConfirmation?: true;
    duplicates?: Array<{
      line: number;
      vendor: string;
      amount: string;
      currency: string;
      reason: "twice_in_file" | "already_recorded";
      matchesLine?: number;
    }>;
    errors?: string[];
  }
> = {
  name: "import_bank_statement",
  description:
    "Import a bank statement file for the signed-in company through the governed door. Accepts the bank's own CSV export (Date,Description,Debit,Credit,Balance with DD/MM/YYYY dates) or the shop's own format (date,vendor,amount,currency,account). Pass the file's text and the period it belongs to; the code parses and validates every row - exact decimal money, real dates - and a malformed file writes nothing and comes back with one reason per bad row. Likely duplicates are never decided alone: the first call returns them and asks; call again with confirmDuplicates: true only after the owner says yes. Requires an idempotency key so a retry never records twice. Destructive: changes the books.",
  input: importBankStatementInput,
  outputSummary:
    "Whether it posted and how many entries, or the duplicate rows to ask the owner about, or the row errors.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  execute: async () => ({ posted: false }),
};

// ---------------------------------------------------------------------------
// Review screen (step 22): one model-visible tool returns the screen and a
// complete text answer; the action tools are screen-only (hidden) and still
// role-checked on every call.
// ---------------------------------------------------------------------------

export const reviewOpenQuestions: ToolDefinition<
  z.ZodObject<{ period: z.ZodString }>,
  {
    period: string;
    textAnswer: string;
    payload: Record<string, unknown>;
    itemCount: number;
  }
> = {
  name: "review_open_questions",
  description:
    "Open the close review screen for a period: every open item with the worker's suggestion and reason, accept/correct controls, and â€” for reviewer or owner â€” Approve. Always returns a complete plain-text answer with the same items and the same accept/correct/submit/approve actions for hosts that show no screen. Read-only.",
  input: z.object({ period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM") }),
  outputSummary: "Review items as text plus the screen payload for the MCP App.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async () => ({
    period: "",
    textAnswer: "",
    payload: {},
    itemCount: 0,
  }),
};

export const saveReviewDraft: ToolDefinition<
  z.ZodObject<{
    period: z.ZodString;
    itemId: z.ZodString;
    decision: z.ZodEnum<{ accept: "accept"; correct: "correct" }>;
    correctedValue: z.ZodOptional<z.ZodString>;
  }>,
  { period: string; itemId: string; status: string; updatedAt: string }
> = {
  name: "save_review_draft",
  description:
    "Screen-only: save one accept or correct decision into the signed-in person's own half-finished review draft, so they can close the chat and finish later. The draft key comes from the verified session, never from arguments. Viewer may draft; the server still checks the role and the company on every call.",
  input: z.object({
    period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM"),
    itemId: z.string().min(1).max(200),
    decision: z.enum(["accept", "correct"]),
    correctedValue: z.string().min(1).max(500).optional(),
    reason: z.string().min(1).max(500).optional(),
  }),
  outputSummary: "The saved decision and draft timestamp.",
  role: "viewer",
  readOnly: false,
  destructive: false,
  hidden: true,
  execute: async () => ({ period: "", itemId: "", status: "", updatedAt: "" }),
};

export const submitReview: ToolDefinition<
  z.ZodObject<{ period: z.ZodString; idempotencyKey: z.ZodString }>,
  { period: string; submitted: boolean; accepted: number; corrected: number }
> = {
  name: "submit_review",
  description:
    "Screen-only: submit the person's finished review draft for a period (counts accepted and corrected items). Reviewer or owner only. Requires an idempotency key so a retry never submits twice. Hidden from the model's tool list; still role-checked when called directly.",
  input: z.object({
    period: z.string().regex(/^\d{4}-\d{2}$/, "period must be YYYY-MM"),
    idempotencyKey: z.string().min(8).max(200),
  }),
  outputSummary: "Whether the review was submitted and how many items of each kind.",
  role: "reviewer",
  readOnly: false,
  destructive: true,
  hidden: true,
  execute: async () => ({ period: "", submitted: false, accepted: 0, corrected: 0 }),
};

export const recallMemory: ToolDefinition<
  z.ZodObject<{ query: z.ZodString; scope: z.ZodOptional<z.ZodString>; limit: z.ZodOptional<z.ZodNumber> }>,
  { query: string; memorySet: string; eligibleIds: string[]; hits: Array<{ recordId: string; version: number; scope: string; body: string; score: number }> }
> = {
  name: "recall_memory",
  description:
    "Recall company memory from the released memory set named in the manifest. Use when the user asks what we remember about a supplier/company/preference. Read-only. Filters by tenant, released set, confirmed+active status, validity window, and scope BEFORE ranking by similarity (search is not permission). Never returns another company's memory or expired/unconfirmed records. Time is taken from the server clock, not from the caller.",
  input: z.object({
    query: z.string().min(1).max(500),
    scope: z.string().min(1).max(200).optional(),
    limit: z.number().int().positive().max(20).optional(),
  }),
  outputSummary: "Memory hits from the released set (filtered by permission/validity before ranking).",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async ({ query }) => ({ query, memorySet: "", eligibleIds: [], hits: [] }),
};

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export const showDashboard: ToolDefinition<
  typeof showDashboardInput,
  DashboardPayload
> = {
  name: "show_dashboard",
  description:
    "Show a dashboard for the signed-in company when the user wants to SEE something: compare periods or suppliers, watch a trend, get the close status, get a list to act on, or glance at one figure. Prefer it over a text-only tool whenever the request says show, see, compare, overview, status or dashboard. When the user wants a table, board, list, trend or a side-by-side view, use this tool - do not call the underlying data tools (ask_books, list_open_questions, list_exceptions, get_close_status) directly for those. Parts (choose 1-4): status_board (close status: open questions, exceptions); comparison (spend by category across two months, top suppliers, profit); trend (spend across months); action_list (open questions or exceptions, each row opens the review screen); figure (cash position or profit as one number). For each part choose one data query from the fixed list - the server fetches every value as the signed-in person, so never pass data, company IDs or filters. Always give a complete text answer in 'answer': apps without screens show only that.",
  input: showDashboardInput,
  outputSummary:
    "The dashboard layout with the server-fetched data, and the complete text answer.",
  role: "viewer",
  readOnly: true,
  destructive: false,
  execute: async () => ({ title: "", asOf: "", answer: "", parts: [] }),
};



export const TOOL_REGISTRY = {
  recall_memory: recallMemory,
  list_transactions: listTransactions,
  suggest_category: suggestCategory,
  search_documents: searchDocuments,
  ask_books: askBooks,
  record_expense: recordExpense,
  record_sale: recordSale,
  record_udhaar_payment: recordUdhaarPayment,
  record_opening_cash: recordOpeningCash,
  get_close_status: getCloseStatus,
  list_open_questions: listOpenQuestions,
  answer_question: answerQuestion,
  list_exceptions: listExceptions,
  approve_close: approveClose,
  start_close: startClose,
  get_job_status: getJobStatus,
  request_approval: requestApproval,
  post_entries: postEntries,
  import_bank_statement: importBankStatement,
  review_open_questions: reviewOpenQuestions,
  save_review_draft: saveReviewDraft,
  submit_review: submitReview,
  show_dashboard: showDashboard,
  // The equipment tools (step 9): the browser and the computer, one small
  // surface each, every one behind authorize.
  read_supplier_statement: readSupplierStatement,
  submit_remittance_advice: submitRemittanceAdvice,
  start_computer: startComputer,
  run_computer_job: runComputerJob,
  read_computer_file: readComputerFile,
  write_computer_file: writeComputerFile,
  save_computer_files: saveComputerFiles,
  stop_computer: stopComputer,
} as const;

export type ToolName = keyof typeof TOOL_REGISTRY;

export const toolNames = Object.keys(TOOL_REGISTRY) as ToolName[];

/** Names the model should see; screen-only tools are omitted. */
export function modelVisibleToolNames(): ToolName[] {
  return toolNames.filter((n) => !TOOL_REGISTRY[n].hidden);
}

