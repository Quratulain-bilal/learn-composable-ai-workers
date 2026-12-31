import { describe, expect, it } from "vitest";
import {
  TOOL_REGISTRY,
  toolNames,
  modelVisibleToolNames,
  rolesAtLeast,
  listTransactions,
  recordExpense,
  postEntries,
} from "../src/tools";
import { ROLE_CAN } from "../src/tenant";

describe("shared tool layer", () => {
  it("every visible tool is allowed for at least one role (a new tool must never be silently denied)", () => {
    const allowed = new Set(Object.values(ROLE_CAN).flatMap((s) => [...s]));
    for (const name of modelVisibleToolNames()) expect(allowed.has(name), name).toBe(true);
    expect(ROLE_CAN.viewer.has("search_documents")).toBe(true);
  });
  it("registers the thirty tools from the slice spec (22 + the 8 equipment tools)", () => {
    expect([...toolNames].sort()).toEqual(
      [
        "answer_question",
        "approve_close",
        "ask_books",
        "get_close_status",
        "get_job_status",
        "import_bank_statement",
        "list_exceptions",
        "list_open_questions",
        "list_transactions",
        "post_entries",
        "read_computer_file",
        "read_supplier_statement",
        "recall_memory",
        "record_expense",
        "record_opening_cash",
        "record_sale",
        "record_udhaar_payment",
        "request_approval",
        "review_open_questions",
        "run_computer_job",
        "save_computer_files",
        "save_review_draft",
        "start_close",
        "start_computer",
        "stop_computer",
        "submit_remittance_advice",
        "submit_review",
        "show_dashboard",
        "search_documents",
        "suggest_category",
        "write_computer_file",
      ].sort(),
    );
  });

  it("hides screen-only tools from the model list but keeps them registered", () => {
    expect(modelVisibleToolNames()).not.toContain("save_review_draft");
    expect(modelVisibleToolNames()).not.toContain("submit_review");
    expect(modelVisibleToolNames()).toContain("review_open_questions");
    expect(toolNames).toContain("save_review_draft");
    expect(TOOL_REGISTRY.save_review_draft.hidden).toBe(true);
    expect(TOOL_REGISTRY.submit_review.hidden).toBe(true);
  });

  it("every tool has a description written for the model and a tight schema", () => {
    for (const name of toolNames) {
      const tool = TOOL_REGISTRY[name];
      expect(tool.description.length).toBeGreaterThan(40);
      expect(tool.outputSummary.length).toBeGreaterThan(10);
      expect(tool.input).toBeDefined();
    }
  });

  it("no tool takes a company or user ID as input", () => {
    for (const name of toolNames) {
      const shape = (TOOL_REGISTRY[name].input as { shape: Record<string, unknown> }).shape;
      const keys = Object.keys(shape);
      expect(keys).not.toContain("companyId");
      expect(keys).not.toContain("company_id");
      expect(keys).not.toContain("userId");
      expect(keys).not.toContain("user_id");
    }
  });

  it("marks read-only and destructive tools correctly", () => {
    expect(listTransactions.readOnly).toBe(true);
    expect(listTransactions.destructive).toBe(false);
    expect(recordExpense.readOnly).toBe(false);
    expect(recordExpense.destructive).toBe(true);
    expect(postEntries.destructive).toBe(true);
  });

  it("requires the right role: viewer reads, reviewer writes", () => {
    expect(listTransactions.role).toBe("viewer");
    expect(recordExpense.role).toBe("reviewer");
    expect(postEntries.role).toBe("reviewer");
    expect(rolesAtLeast("viewer", "viewer")).toBe(true);
    expect(rolesAtLeast("viewer", "reviewer")).toBe(false);
    expect(rolesAtLeast("reviewer", "reviewer")).toBe(true);
    expect(rolesAtLeast("owner", "reviewer")).toBe(true);
  });
});

describe("input validation", () => {
  it("rejects a bad month format", () => {
    const result = listTransactions.input.safeParse({ month: "November 2026" });
    expect(result.success).toBe(false);
  });

  it("accepts a good month", () => {
    const result = listTransactions.input.safeParse({ month: "2026-11" });
    expect(result.success).toBe(true);
  });

  it("rejects an expense amount that is not an exact decimal", () => {
    const bad = recordExpense.input.safeParse({
      amount: "4250.123",
      currency: "PKR",
      vendor: "Metro Flour",
      category: "supplies",
      occurredOn: "2026-11-03",
      idempotencyKey: "key-12345678",
    });
    expect(bad.success).toBe(false);
  });

  it("requires an idempotency key on record_expense", () => {
    const missing = recordExpense.input.safeParse({
      amount: "4250.00",
      currency: "PKR",
      vendor: "Metro Flour",
      category: "supplies",
      occurredOn: "2026-11-03",
    });
    expect(missing.success).toBe(false);
  });

  it("rejects journal entries that are not exact decimals", () => {
    const bad = postEntries.input.safeParse({
      period: "2026-11",
      entries: [
        { date: "2026-11-03", account: "supplies", debit: "10.999", currency: "PKR" },
      ],
      idempotencyKey: "key-12345678",
    });
    expect(bad.success).toBe(false);
  });
});


