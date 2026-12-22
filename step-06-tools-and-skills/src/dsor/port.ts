/**
 * DSoR — the governed door to the customer's own records.
 * Port and shared types. The door runs the section 21 pipeline; adapters
 * implement the port. Tools never touch a database or a vendor API directly.
 */

export type Role = "viewer" | "reviewer" | "owner";

/** Everything the door trusts about the caller. Never taken from tool input. */
export interface TenantContext {
  companyId: string;
  userId: string;
  role: Role;
}

export interface Account {
  id: string;
  name: string;
  type: "asset" | "liability" | "equity" | "income" | "expense";
}

export interface Transaction {
  id: string;
  date: string;
  vendor: string;
  amount: string;
  currency: "PKR" | "USD";
  category: string;
}

export interface JournalEntry {
  date: string;
  account: string;
  debit?: string;
  credit?: string;
  currency: "PKR" | "USD";
  /** Supplier name when the line is an expense; used for duplicate checks. */
  vendor?: string;
}

export interface DocumentInput {
  expenseId: string;
  contentHash: string;
  contentType: string;
  bytes: number;
}

/** OUTCOME_UNKNOWN is never reported as success or failure. */
export type Outcome = "posted" | "duplicate" | "refused" | "unknown";

export interface PostResult {
  outcome: Outcome;
  period: string;
  entryCount: number;
  intentId: string;
}

export interface CloseResult {
  outcome: Outcome;
  period: string;
  intentId: string;
}

export interface AttachResult {
  documentId: string;
  duplicate: boolean;
}

export interface Decision {
  command: string;
  /** KSoR document + version the decision relied on, or "none". */
  ruleRef: string;
  outcome: Outcome;
  reason: string;
  at: string;
}

export interface Intent {
  command: string;
  idempotencyKey: string;
  at: string;
}

export interface IdempotencyClaim {
  claimed: boolean;
  /** Present when the key was already used: the prior intent's outcome. */
  priorOutcome?: Outcome;
  intentId?: string;
}

/**
 * The port: the only way the product reaches the customer's records.
 * Every method takes the TenantContext from the verified token; the company
 * is never an argument of a domain operation.
 */
export interface LedgerPort {
  readonly adapterId: string;

  /** Step 3 of the pipeline: authority re-checked in the database. */
  recheckAuthority(ctx: TenantContext): Promise<boolean>;

  /** Step 5: claim an idempotency key before any side effect. */
  claimIdempotency(ctx: TenantContext, key: string, command: string): Promise<IdempotencyClaim>;

  /** Step 8: record the decision before any answer leaves the door. */
  recordDecision(ctx: TenantContext, decision: Decision): Promise<void>;

  /** Step 10: record an intent before any side effect. */
  recordIntent(ctx: TenantContext, intent: Intent): Promise<string>;

  /** Step 11: settle an intent's outcome; "unknown" stays unknown until reconciliation. */
  settleOutcome(ctx: TenantContext, intentId: string, outcome: Outcome): Promise<void>;

  // Domain operations (called only after the pipeline passes)
  listAccounts(ctx: TenantContext): Promise<Account[]>;
  listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]>;
  postEntries(
    ctx: TenantContext,
    period: string,
    entries: JournalEntry[],
    idempotencyKey: string,
  ): Promise<PostResult>;
  attachDocument(ctx: TenantContext, doc: DocumentInput): Promise<AttachResult>;
  closePeriod(ctx: TenantContext, period: string, idempotencyKey: string): Promise<CloseResult>;
}

export class DsorRefusal extends Error {
  readonly code:
    | "identity_missing"
    | "tenant_mismatch"
    | "authority_failed"
    | "permission_denied"
    | "control_failed";
  constructor(code: DsorRefusal["code"], message: string) {
    super(message);
    this.name = "DsorRefusal";
    this.code = code;
  }
}
