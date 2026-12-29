import { describe, expect, it } from "vitest";
import { createFakeDoor } from "../../src/dsor";
import { defaultControls } from "../../src/ksor/controls";
import { executeTool } from "../../src/tools/execute";
import { MemoryTaskStore, startCloseTask } from "../../src/long-work/tasks";
import { hashArgs, sealRequestState, defaultExpiry } from "../../src/long-work/confirm";
import type { WorkflowStarter } from "../../src/start-once";

const SECRET = "slice-confirmation-secret";

function door() {
  return createFakeDoor(
    { companyId: "co-demo-shop", userId: "slice-owner", role: "owner" },
    defaultControls(() => false),
  );
}

function workflows(): WorkflowStarter {
  return {
    async create(id) {
      return { id, status: "running" as const };
    },
    async get(id) {
      return { id, status: "running" as const };
    },
  };
}

const ctx = {
  companyId: "co-demo-shop",
  userId: "slice-owner",
  role: "owner" as const,
};

describe("approve_close two-call confirmation through the tool dispatcher", () => {
  it("first call asks for confirmation and does not close", async () => {
    const d = door();
    const result = await executeTool(
      d.door,
      ctx,
      "approve_close",
      { period: "2026-10", idempotencyKey: "key-approve-1" },
      { confirmationSecret: SECRET },
    );
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/confirmation/i);
    const data = result.data as Record<string, unknown> | undefined;
    expect(data?.needsConfirmation).toBe(true);
    expect(typeof data?.confirmationCode).toBe("string");
    expect(typeof data?.requestState).toBe("string");
    const status = await executeTool(d.door, ctx, "get_close_status", {
      period: "2026-10",
    });
    expect((status.data as { status: string }).status).not.toBe("closed");
  });

  it("second call with the code and sealed state closes", async () => {
    const d = door();
    const first = await executeTool(
      d.door,
      ctx,
      "approve_close",
      { period: "2026-10", idempotencyKey: "key-approve-2" },
      { confirmationSecret: SECRET },
    );
    const data = first.data as {
      confirmationCode: string;
      requestState: string;
    };
    const second = await executeTool(
      d.door,
      ctx,
      "approve_close",
      {
        period: "2026-10",
        idempotencyKey: "key-approve-2",
        confirmationCode: data.confirmationCode,
        requestState: data.requestState,
      },
      { confirmationSecret: SECRET },
    );
    expect(second.ok).toBe(true);
    expect((second.data as { approved: boolean }).approved).toBe(true);
  });

  it("refuses a seal replayed by another person", async () => {
    const d = door();
    const args = { period: "2026-10", idempotencyKey: "key-approve-3" };
    const seal = sealRequestState(SECRET, {
      companyId: "co-demo-shop",
      userId: "someone-else",
      tool: "approve_close",
      argsHash: hashArgs(args),
      expiresAt: defaultExpiry(),
    });
    const result = await executeTool(
      d.door,
      ctx,
      "approve_close",
      {
        ...args,
        confirmationCode: seal.confirmationCode,
        requestState: seal.sealed,
      },
      { confirmationSecret: SECRET },
    );
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/different person|confirmation/i);
  });

  it("refuses a seal for another company", async () => {
    const d = door();
    const args = { period: "2026-10", idempotencyKey: "key-approve-4" };
    const seal = sealRequestState(SECRET, {
      companyId: "co-other",
      userId: "slice-owner",
      tool: "approve_close",
      argsHash: hashArgs(args),
      expiresAt: defaultExpiry(),
    });
    const result = await executeTool(
      d.door,
      ctx,
      "approve_close",
      {
        ...args,
        confirmationCode: seal.confirmationCode,
        requestState: seal.sealed,
      },
      { confirmationSecret: SECRET },
    );
    expect(result.ok).toBe(false);
  });

  it("refuses an expired seal", async () => {
    const d = door();
    const args = { period: "2026-10", idempotencyKey: "key-approve-5" };
    const seal = sealRequestState(SECRET, {
      companyId: "co-demo-shop",
      userId: "slice-owner",
      tool: "approve_close",
      argsHash: hashArgs(args),
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    });
    const result = await executeTool(
      d.door,
      ctx,
      "approve_close",
      {
        ...args,
        confirmationCode: seal.confirmationCode,
        requestState: seal.sealed,
      },
      { confirmationSecret: SECRET },
    );
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/expired/i);
  });

  it("refuses changed arguments under a valid seal", async () => {
    const d = door();
    const seal = sealRequestState(SECRET, {
      companyId: "co-demo-shop",
      userId: "slice-owner",
      tool: "approve_close",
      argsHash: hashArgs({ period: "2026-10", idempotencyKey: "key-approve-6" }),
      expiresAt: defaultExpiry(),
    });
    const result = await executeTool(
      d.door,
      ctx,
      "approve_close",
      {
        period: "2026-11",
        idempotencyKey: "key-approve-6-other",
        confirmationCode: seal.confirmationCode,
        requestState: seal.sealed,
      },
      { confirmationSecret: SECRET },
    );
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/different person|confirmation/i);
  });
});

describe("start_close and get_job_status through the tool dispatcher", () => {
  it("start_close returns a handle at once", async () => {
    const d = door();
    const store = new MemoryTaskStore();
    const result = await executeTool(
      d.door,
      ctx,
      "start_close",
      { period: "2026-10", idempotencyKey: "key-start-close-1" },
      { workflows: workflows(), tasks: store },
    );
    expect(result.ok).toBe(true);
    const data = result.data as { taskId: string; status: string };
    expect(data.taskId).toBe("company_co-demo-shop_close_2026-10");
    expect(data.status).toBe("running");
  });

  it("get_job_status is company-scoped", async () => {
    const d = door();
    const store = new MemoryTaskStore();
    await startCloseTask({
      companyId: "co-demo-shop",
      userId: "slice-owner",
      period: "2026-10",
      workflows: workflows(),
      store,
    });
    const mine = await executeTool(d.door, ctx, "get_job_status", {
      taskId: "company_co-demo-shop_close_2026-10",
    }, { tasks: store });
    expect(mine.ok).toBe(true);

    const otherCtx = { companyId: "co-other", userId: "eve", role: "owner" as const };
    const other = await executeTool(d.door, otherCtx, "get_job_status", {
      taskId: "company_co-demo-shop_close_2026-10",
    }, { tasks: store });
    expect(other.ok).toBe(false);
    expect(other.error).toMatch(/for this company/);
  });
});
