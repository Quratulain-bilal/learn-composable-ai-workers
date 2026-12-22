/**
 * A fake QuickBooks Online vendor for tests (the same role the fake ledger
 * adapter plays for tests of the door): it speaks the vendor's JSON shapes
 * the adapter reads and writes, per realm, and can simulate the situations
 * the adapter must survive - a rate limit, a timeout after the write landed,
 * a timeout before it did.
 *
 * Not a sandbox and not a claim about Intuit's behaviour: the real adapter's
 * contract tests run against the vendor's sandbox in a nightly/manual job.
 */

import type { QboClient, QboRequest, QboResponse } from "./quickbooks";

interface FakeLine {
  Amount: number;
  JournalEntryLineDetail: { PostingType: "Debit" | "Credit"; AccountRef: { name: string } };
  Description?: string;
}

interface FakeJournalEntry {
  Id: string;
  TxnDate: string;
  DocNumber?: string;
  PrivateNote?: string;
  Line: FakeLine[];
}

interface RealmState {
  accounts: Array<{ Id: string; Name: string; AccountType: string }>;
  entries: FakeJournalEntry[];
  bookCloseDate: string;
  nextId: number;
}

export interface FakeRequestLogEntry {
  method: string;
  path: string;
  realmId: string;
  requestId?: string;
}

export class FakeQboVendor implements QboClient {
  readonly requests: FakeRequestLogEntry[] = [];
  readonly #realms = new Map<string, RealmState>();
  #timeoutNext: "after" | "before" | null = null;
  #rateLimitNext: { seconds: number } | null = null;
  #rateLimited = 0;

  #realm(realmId: string): RealmState {
    let r = this.#realms.get(realmId);
    if (!r) {
      r = {
        accounts: [
          { Id: "1", Name: "Business Bank Account", AccountType: "Bank" },
          { Id: "2", Name: "Supplies", AccountType: "Expense" },
          { Id: "3", Name: "Sales", AccountType: "Income" },
        ],
        entries: [],
        bookCloseDate: "",
        nextId: 1,
      };
      this.#realms.set(realmId, r);
    }
    return r;
  }

  /** Test helper: the customer's QuickBooks already has this record. */
  seedEntry(
    realmId: string,
    entry: { date: string; vendor: string; amount: string; account: string },
  ): void {
    const r = this.#realm(realmId);
    r.entries.push({
      Id: String(r.nextId++),
      TxnDate: entry.date,
      PrivateNote: entry.vendor,
      Line: [
        {
          Amount: Number(entry.amount),
          JournalEntryLineDetail: { PostingType: "Debit", AccountRef: { name: entry.account } },
        },
      ],
    });
  }

  /** Test helper: the next write times out, after it landed (may have happened). */
  timeoutNextAfterWrite(): void {
    this.#timeoutNext = "after";
  }

  /** Test helper: the next write times out, before it landed (did not happen). */
  timeoutNextBeforeWrite(): void {
    this.#timeoutNext = "before";
  }

  /** Test helper: the next request is rate limited once. */
  rateLimitNext(seconds: number): void {
    this.#rateLimitNext = { seconds };
  }

  rateLimitedCount(): number {
    return this.#rateLimited;
  }

  bookCloseDate(realmId: string): string {
    return this.#realm(realmId).bookCloseDate;
  }

  entryCount(realmId: string): number {
    return this.#realm(realmId).entries.length;
  }

  async request(req: QboRequest): Promise<QboResponse> {
    this.requests.push({
      method: req.method,
      path: req.path,
      realmId: req.realmId,
      requestId: req.requestId,
    });

    if (this.#rateLimitNext) {
      const seconds = this.#rateLimitNext.seconds;
      this.#rateLimitNext = null;
      this.#rateLimited += 1;
      return { status: 429, body: { fault: "rate limited" }, retryAfterSeconds: seconds };
    }

    const realm = this.#realm(req.realmId);

    if (req.method === "GET" && req.path.startsWith("/query")) {
      const query = decodeURIComponent(req.path.slice("/query?query=".length));
      return { status: 200, body: this.#query(realm, query) };
    }
    if (req.method === "GET" && req.path === "/preferences") {
      return {
        status: 200,
        body: { Preferences: { AccountingInfoPrefs: { BookCloseDate: realm.bookCloseDate } } },
      };
    }
    if (req.method === "POST" && req.path === "/journalentry") {
      const body = req.body as { DocNumber?: string; PrivateNote?: string; Line?: FakeLine[] };
      // QuickBooks' Request-Id is idempotent: the same request never posts twice.
      const prior = realm.entries.find(
        (e) => req.requestId !== undefined && e.DocNumber === req.requestId,
      );
      if (prior) return { status: 200, body: { JournalEntry: { Id: prior.Id } } };
      if (this.#timeoutNext === "after") {
        this.#timeoutNext = null;
        realm.entries.push({
          Id: String(realm.nextId++),
          TxnDate: new Date().toISOString().slice(0, 10),
          DocNumber: body.DocNumber,
          PrivateNote: body.PrivateNote,
          Line: body.Line ?? [],
        });
        return { status: 0, body: null, timedOut: true };
      }
      if (this.#timeoutNext === "before") {
        this.#timeoutNext = null;
        return { status: 0, body: null, timedOut: true };
      }
      const entry: FakeJournalEntry = {
        Id: String(realm.nextId++),
        TxnDate: new Date().toISOString().slice(0, 10),
        DocNumber: body.DocNumber,
        PrivateNote: body.PrivateNote,
        Line: body.Line ?? [],
      };
      realm.entries.push(entry);
      return { status: 200, body: { JournalEntry: { Id: entry.Id } } };
    }
    if (req.method === "POST" && req.path === "/preferences") {
      const body = req.body as { AccountingInfoPrefs?: { BookCloseDate?: string } };
      realm.bookCloseDate = body.AccountingInfoPrefs?.BookCloseDate ?? realm.bookCloseDate;
      return { status: 200, body: { Preferences: { AccountingInfoPrefs: { BookCloseDate: realm.bookCloseDate } } } };
    }
    return { status: 404, body: { fault: "no such fake vendor path" } };
  }

  #query(realm: RealmState, query: string): unknown {
    if (query.startsWith("select * from Account")) {
      return { QueryResponse: { Account: realm.accounts } };
    }
    const byDate = /select \* from JournalEntry where TxnDate >= '(\d{4}-\d{2}-\d{2})' and TxnDate <= '(\d{4}-\d{2}-\d{2})'/.exec(query);
    if (byDate) {
      const from = String(byDate[1]);
      const to = String(byDate[2]);
      return {
        QueryResponse: {
          JournalEntry: realm.entries.filter((e) => e.TxnDate >= from && e.TxnDate <= to),
        },
      };
    }
    const byDoc = /select \* from JournalEntry where DocNumber = '(.+)'/.exec(query);
    if (byDoc) {
      const wanted = (byDoc[1] as string).replace(/''/g, "'");
      return {
        QueryResponse: { JournalEntry: realm.entries.filter((e) => e.DocNumber === wanted) },
      };
    }
    return { QueryResponse: {} };
  }
}
