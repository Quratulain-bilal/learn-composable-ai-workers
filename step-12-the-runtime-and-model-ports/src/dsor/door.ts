import {
  type AttachResult,
  type CloseResult,
  type Decision,
  type DocumentInput,
  type Intent,
  type JournalEntry,
  type LedgerPort,
  type Outcome,
  type PostResult,
  type TenantContext,
  DsorRefusal,
} from "./port";

/**
 * The command pipeline, in the DSoR specification's order:
 * identity → tenant → authority re-checked → permission denied by default →
 * idempotency claim → fresh state → controls from KSoR → decision recorded
 * before any answer → refusals included → intent before any side effect →
 * outcome settled (never claim unknown as success or failure) → money as
 * exact decimals with a currency.
 */

export interface Control {
  id: string;
  /** Human-readable rule from KSoR, cited by document and version. */
  ruleRef: string;
  /** Return false to refuse the command. */
  allow: (ctx: TenantContext, args: Record<string, unknown>) => boolean;
  reason: string;
}

export interface DoorOptions {
  port: LedgerPort;
  /** Controls compiled from KSoR policies for this company. */
  controls?: Control[];
}

const requireIdentity = (ctx: TenantContext | undefined): TenantContext => {
  if (!ctx || !ctx.companyId || !ctx.userId) {
    throw new DsorRefusal("identity_missing", "No verified caller: the command is refused.");
  }
  return ctx;
};

const PERMISSION: Record<string, "viewer" | "reviewer" | "owner"> = {
  listAccounts: "viewer",
  listTransactions: "viewer",
  postEntries: "reviewer",
  attachDocument: "reviewer",
  closePeriod: "reviewer",
};

const roleAtLeast = (have: string, need: string): boolean => {
  const order = ["viewer", "reviewer", "owner"];
  return order.indexOf(have) >= order.indexOf(need);
};

export class DsorDoor {
  private readonly port: LedgerPort;
  private readonly controls: Control[];

  constructor(options: DoorOptions) {
    this.port = options.port;
    this.controls = options.controls ?? [];
  }

  get adapterId(): string {
    return this.port.adapterId;
  }

  private async refuse(
    ctx: TenantContext | undefined,
    command: string,
    code: "identity_missing" | "tenant_mismatch" | "authority_failed" | "permission_denied" | "control_failed",
    reason: string,
    ruleRef = "none",
  ): Promise<never> {
    if (ctx && ctx.companyId && ctx.userId) {
      await this.port.recordDecision(ctx, {
        command,
        ruleRef,
        outcome: "refused",
        reason,
        at: new Date().toISOString(),
      });
    }
    throw new DsorRefusal(code, reason);
  }

  private async run<T>(
    ctx: TenantContext | undefined,
    command: string,
    requiredRole: "viewer" | "reviewer" | "owner",
    args: Record<string, unknown>,
    body: (ctx: TenantContext) => Promise<T>,
  ): Promise<T> {
    // 1. identity — from the verified token, never from input
    if (!ctx || !ctx.companyId || !ctx.userId) {
      throw new DsorRefusal("identity_missing", "No verified caller: the command is refused.");
    }

    // 2. tenant — ctx.companyId is the only company; domain args never carry one
    if ("companyId" in args || "company_id" in args) {
      await this.refuse(ctx, command, "tenant_mismatch", "A company ID in the arguments is refused.");
    }

    // 3. authority re-checked in the database
    const authoritative = await this.port.recheckAuthority(ctx);
    if (!authoritative) {
      await this.refuse(
        ctx,
        command,
        "authority_failed",
        "The database no longer recognises this membership.",
      );
    }

    // 4. permission denied by default
    if (!roleAtLeast(ctx.role, requiredRole)) {
      await this.refuse(
        ctx,
        command,
        "permission_denied",
        `Role '${ctx.role}' may not run '${command}' (needs '${requiredRole}' or higher).`,
      );
    }

    // 7. controls compiled from KSoR policies (run before the side effect)
    for (const control of this.controls) {
      if (!control.allow(ctx, args)) {
        await this.refuse(
          ctx,
          command,
          "control_failed",
          control.reason,
          control.ruleRef,
        );
      }
    }

    return body(ctx);
  }

  async listAccounts(ctx: TenantContext): Promise<AccountList> {
    return this.run(ctx, "listAccounts", "viewer", {}, (c) => this.port.listAccounts(c));
  }

  async listTransactions(ctx: TenantContext, month: string): Promise<TxnList> {
    return this.run(ctx, "listTransactions", "viewer", { month }, (c) =>
      this.port.listTransactions(c, month),
    );
  }

  async postEntries(
    ctx: TenantContext,
    period: string,
    entries: JournalEntry[],
    idempotencyKey: string,
  ): Promise<PostResult> {
    return this.run(
      ctx,
      "postEntries",
      "reviewer",
      { period, entries, idempotencyKey },
      async (c) => {
        // 5. idempotency claim before any side effect
        const claim = await this.port.claimIdempotency(c, idempotencyKey, "postEntries");
        if (!claim.claimed) {
          // Refusal included in the record; the prior outcome stands.
          const prior = claim.priorOutcome ?? "unknown";
          const result: Outcome = prior === "posted" ? "duplicate" : prior;
          await this.port.recordDecision(c, {
            command: "postEntries",
            ruleRef: "idempotency",
            outcome: result,
            reason: "Idempotency key already used; no second post.",
            at: new Date().toISOString(),
          });
          return {
            outcome: result,
            period,
            entryCount: 0,
            intentId: claim.intentId ?? "",
          };
        }

        // 10. intent before any side effect
        const intentId = await this.port.recordIntent(c, {
          command: "postEntries",
          idempotencyKey,
          at: new Date().toISOString(),
        });

        // 6 + side effect through the port only
        const result = await this.port.postEntries(c, period, entries, idempotencyKey);

        // 8. decision recorded before the answer leaves
        await this.port.recordDecision(c, {
          command: "postEntries",
          ruleRef: "none",
          outcome: result.outcome,
          reason: `Posted ${result.entryCount} entries for ${period}.`,
          at: new Date().toISOString(),
        });

        // 11. settle the outcome; unknown is never reported as success
        await this.port.settleOutcome(c, intentId, result.outcome);
        return { ...result, intentId };
      },
    );
  }

  async attachDocument(ctx: TenantContext, doc: DocumentInput): Promise<AttachResult> {
    return this.run(ctx, "attachDocument", "reviewer", { ...doc }, async (c) => {
      const claim = await this.port.claimIdempotency(c, `attach:${doc.contentHash}`, "attachDocument");
      // The port is the source of truth for the document ID: it returns the
      // existing ID when the hash was seen before, duplicate or not.
      const result = await this.port.attachDocument(c, doc);
      if (!claim.claimed || result.duplicate) {
        await this.port.recordDecision(c, {
          command: "attachDocument",
          ruleRef: "idempotency",
          outcome: "duplicate",
          reason: "This document hash was already attached.",
          at: new Date().toISOString(),
        });
        if (claim.intentId) {
          await this.port.settleOutcome(c, claim.intentId, "duplicate");
        }
        return { ...result, duplicate: true };
      }
      const intentId = claim.intentId ?? (await this.port.recordIntent(c, {
        command: "attachDocument",
        idempotencyKey: `attach:${doc.contentHash}`,
        at: new Date().toISOString(),
      }));
      await this.port.recordDecision(c, {
        command: "attachDocument",
        ruleRef: "none",
        outcome: "posted",
        reason: "Document attached as evidence.",
        at: new Date().toISOString(),
      });
      await this.port.settleOutcome(c, intentId, "posted");
      return result;
    });
  }

  async closePeriod(ctx: TenantContext, period: string, idempotencyKey: string): Promise<CloseResult> {
    return this.run(ctx, "closePeriod", "reviewer", { period, idempotencyKey }, async (c) => {
      const claim = await this.port.claimIdempotency(c, idempotencyKey, "closePeriod");
      if (!claim.claimed) {
        const prior = claim.priorOutcome ?? "unknown";
        const result: Outcome = prior === "posted" ? "duplicate" : prior;
        await this.port.recordDecision(c, {
          command: "closePeriod",
          ruleRef: "idempotency",
          outcome: result,
          reason: "Idempotency key already used; period not closed twice.",
          at: new Date().toISOString(),
        });
        return {
          outcome: result,
          period,
          intentId: claim.intentId ?? "",
        };
      }
      const intentId = await this.port.recordIntent(c, {
        command: "closePeriod",
        idempotencyKey,
        at: new Date().toISOString(),
      });
      const result = await this.port.closePeriod(c, period, idempotencyKey);
      await this.port.recordDecision(c, {
        command: "closePeriod",
        ruleRef: "none",
        outcome: result.outcome,
        reason: `Close for ${period}: ${result.outcome}.`,
        at: new Date().toISOString(),
      });
      await this.port.settleOutcome(c, intentId, result.outcome);
      return { ...result, intentId };
    });
  }
}

type AccountList = Awaited<ReturnType<LedgerPort["listAccounts"]>>;
type TxnList = Awaited<ReturnType<LedgerPort["listTransactions"]>>;
