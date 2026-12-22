/**
 * Step 47: the sandbox tenant. A prospect tries Ledger Desk on made-up data,
 * with no path to a real customer's records.
 *
 * - Every sandbox company is `sandbox-<session>`; its adapter is its own
 *   in-memory instance with made-up rows only.
 * - The port refuses any context that is not that sandbox's own company, so
 *   a real tenant's context can never read the sandbox and the sandbox can
 *   never reach a real customer's books.
 * - `resetAll()` runs on the nightly cron: tomorrow's prospect starts clean.
 */

import { FakeLedgerAdapter } from "../dsor/adapters/fake";
import { DsorDoor } from "../dsor/door";
import { DsorRefusal, type LedgerPort, type TenantContext } from "../dsor/port";
import type {
  Account,
  AttachResult,
  CloseResult,
  Decision,
  DocumentInput,
  IdempotencyClaim,
  Intent,
  JournalEntry,
  Outcome,
  PostResult,
  Transaction,
} from "../dsor/port";

export const SANDBOX_PREFIX = "sandbox-";

/** The visitor of every sandbox: made-up, no sign-in. */
export const SANDBOX_USER = "sandbox-visitor";

class SandboxPort implements LedgerPort {
  readonly adapterId = "sandbox";
  readonly inner: FakeLedgerAdapter;
  readonly companyId: string;

  constructor(inner: FakeLedgerAdapter, companyId: string) {
    this.inner = inner;
    this.companyId = companyId;
  }

  #check(ctx: TenantContext): void {
    if (ctx.companyId !== this.companyId) {
      throw new DsorRefusal(
        "tenant_mismatch",
        "The sandbox only serves its own sandbox company.",
      );
    }
  }

  async recheckAuthority(ctx: TenantContext): Promise<boolean> {
    this.#check(ctx);
    return this.inner.recheckAuthority(ctx);
  }
  async claimIdempotency(ctx: TenantContext, key: string, command: string): Promise<IdempotencyClaim> {
    this.#check(ctx);
    return this.inner.claimIdempotency(ctx, key, command);
  }
  async recordDecision(ctx: TenantContext, decision: Decision): Promise<void> {
    this.#check(ctx);
    return this.inner.recordDecision(ctx, decision);
  }
  async recordIntent(ctx: TenantContext, intent: Intent): Promise<string> {
    this.#check(ctx);
    return this.inner.recordIntent(ctx, intent);
  }
  async settleOutcome(ctx: TenantContext, intentId: string, outcome: Outcome): Promise<void> {
    this.#check(ctx);
    return this.inner.settleOutcome(ctx, intentId, outcome);
  }
  async listAccounts(ctx: TenantContext): Promise<Account[]> {
    this.#check(ctx);
    return this.inner.listAccounts(ctx);
  }
  async listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]> {
    this.#check(ctx);
    return this.inner.listTransactions(ctx, month);
  }
  async postEntries(
    ctx: TenantContext,
    period: string,
    entries: JournalEntry[],
    idempotencyKey: string,
  ): Promise<PostResult> {
    this.#check(ctx);
    return this.inner.postEntries(ctx, period, entries, idempotencyKey);
  }
  async attachDocument(ctx: TenantContext, doc: DocumentInput): Promise<AttachResult> {
    this.#check(ctx);
    return this.inner.attachDocument(ctx, doc);
  }
  async closePeriod(ctx: TenantContext, period: string, idempotencyKey: string): Promise<CloseResult> {
    this.#check(ctx);
    return this.inner.closePeriod(ctx, period, idempotencyKey);
  }
}

interface Sandbox {
  companyId: string;
  door: DsorDoor;
  ctx: TenantContext;
}

const MADE_UP_ROWS: Transaction[] = [
  {
    id: "sb-t1",
    date: "2026-12-02",
    vendor: "Made-up Fabric Supplier",
    amount: "12500.00",
    currency: "PKR",
    category: "supplies",
  },
  {
    id: "sb-t2",
    date: "2026-12-05",
    vendor: "Made-up Customer",
    amount: "8000.00",
    currency: "PKR",
    category: "sales",
  },
  {
    id: "sb-t3",
    date: "2026-12-08",
    vendor: "Made-up Electricity",
    amount: "3200.00",
    currency: "PKR",
    category: "utilities",
  },
];

export class SandboxFarm {
  readonly #sandboxes = new Map<string, Sandbox>();

  /** One sandbox per prospect session, created fresh with made-up data. */
  create(sessionId: string): Sandbox {
    const existing = this.#sandboxes.get(sessionId);
    if (existing) return existing;

    const companyId = `${SANDBOX_PREFIX}${sessionId}`;
    const inner = new FakeLedgerAdapter();
    const ctx: TenantContext = { companyId, userId: SANDBOX_USER, role: "owner" };
    inner.addMember(companyId, SANDBOX_USER, "owner");
    inner.seedTransactions(companyId, MADE_UP_ROWS.map((r) => ({ ...r })));
    const door = new DsorDoor({ port: new SandboxPort(inner, companyId) });
    const sandbox: Sandbox = { companyId, door, ctx };
    this.#sandboxes.set(sessionId, sandbox);
    return sandbox;
  }

  /** Nightly: every sandbox starts clean tomorrow. */
  resetAll(): number {
    const count = this.#sandboxes.size;
    this.#sandboxes.clear();
    return count;
  }

  size(): number {
    return this.#sandboxes.size;
  }
}

const farm = new SandboxFarm();
export function sandboxFarm(): SandboxFarm {
  return farm;
}
