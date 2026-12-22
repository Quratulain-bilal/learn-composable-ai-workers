/**
 * A fake Xero vendor for tests: it speaks the JSON shapes the Xero adapter
 * reads and writes, per organisation (tenant), and can simulate a rate limit
 * and a timeout after or before a write landed. Not a sandbox and no claim
 * about Xero's real behaviour - the live check is scripts/xero-smoke.mjs and
 * the nightly/manual contract run.
 */

import type { XeroClient, XeroRequest, XeroResponse } from "./xero";

interface TenantState {
  accounts: Array<{ AccountID: string; Code: string; Name: string; Type: string }>;
  bankTransactions: Array<{
    BankTransactionID: string;
    Date: string;
    Contact: { Name: string };
    Total: number;
    Type: string;
    LineItems: Array<{ Description: string; AccountCode: string }>;
  }>;
  manualJournals: Array<{ ManualJournalID: string; Narration: string; Date: string }>;
  nextId: number;
}

export interface FakeXeroLogEntry {
  method: string;
  path: string;
  tenantId: string;
  idempotencyKey?: string;
}

export class FakeXeroVendor implements XeroClient {
  readonly requests: FakeXeroLogEntry[] = [];
  readonly #tenants = new Map<string, TenantState>();
  #timeoutNext: "after" | "before" | null = null;
  #rateLimitNext: number | null = null;
  #rateLimited = 0;

  #tenant(tenantId: string): TenantState {
    let t = this.#tenants.get(tenantId);
    if (!t) {
      t = {
        accounts: [
          { AccountID: "a-1", Code: "090", Name: "Business Bank Account", Type: "BANK" },
          { AccountID: "a-2", Code: "300", Name: "Purchases", Type: "EXPENSE" },
          { AccountID: "a-3", Code: "200", Name: "Sales", Type: "REVENUE" },
        ],
        bankTransactions: [],
        manualJournals: [],
        nextId: 1,
      };
      this.#tenants.set(tenantId, t);
    }
    return t;
  }

  seedBankTransaction(
    tenantId: string,
    tx: { date: string; contact: string; total: string; accountCode: string },
  ): void {
    const t = this.#tenant(tenantId);
    t.bankTransactions.push({
      BankTransactionID: `bt-${t.nextId++}`,
      Date: tx.date,
      Contact: { Name: tx.contact },
      Total: Number(tx.total),
      Type: "RECEIVE",
      LineItems: [{ Description: tx.contact, AccountCode: tx.accountCode }],
    });
  }

  timeoutNextAfterWrite(): void {
    this.#timeoutNext = "after";
  }

  timeoutNextBeforeWrite(): void {
    this.#timeoutNext = "before";
  }

  rateLimitNext(seconds: number): void {
    this.#rateLimitNext = seconds;
  }

  rateLimitedCount(): number {
    return this.#rateLimited;
  }

  manualJournalCount(tenantId: string): number {
    return this.#tenant(tenantId).manualJournals.length;
  }

  async request(req: XeroRequest): Promise<XeroResponse> {
    this.requests.push({
      method: req.method,
      path: req.path,
      tenantId: req.tenantId,
      idempotencyKey: req.idempotencyKey,
    });
    if (this.#rateLimitNext !== null) {
      const seconds = this.#rateLimitNext;
      this.#rateLimitNext = null;
      this.#rateLimited += 1;
      return { status: 429, body: { error: "rate limit" }, retryAfterSeconds: seconds };
    }

    const t = this.#tenant(req.tenantId);
    if (req.method === "GET" && req.path === "/api.xro/2.0/Accounts") {
      return { status: 200, body: { Accounts: t.accounts } };
    }
    if (req.method === "GET" && req.path === "/api.xro/2.0/BankTransactions") {
      return { status: 200, body: { BankTransactions: t.bankTransactions } };
    }
    if (req.method === "GET" && req.path === "/api.xro/2.0/ManualJournals") {
      return { status: 200, body: { ManualJournals: t.manualJournals } };
    }
    if (req.method === "POST" && req.path === "/api.xro/2.0/ManualJournals") {
      const body = req.body as { ManualJournals?: Array<{ Narration: string; Date: string }> };
      const journal = body.ManualJournals?.[0];
      if (!journal) return { status: 400, body: { error: "no journal" } };
      const prior = t.manualJournals.find((j) => j.Narration === journal.Narration);
      if (prior) {
        return { status: 200, body: { ManualJournals: [{ ManualJournalID: prior.ManualJournalID }] } };
      }
      if (this.#timeoutNext === "after") {
        this.#timeoutNext = null;
        t.manualJournals.push({
          ManualJournalID: `mj-${t.nextId++}`,
          Narration: journal.Narration,
          Date: journal.Date,
        });
        return { status: 0, body: null, timedOut: true };
      }
      if (this.#timeoutNext === "before") {
        this.#timeoutNext = null;
        return { status: 0, body: null, timedOut: true };
      }
      const created = { ManualJournalID: `mj-${t.nextId++}`, Narration: journal.Narration, Date: journal.Date };
      t.manualJournals.push(created);
      return { status: 200, body: { ManualJournals: [created] } };
    }
    return { status: 404, body: { error: "no such fake path" } };
  }
}
