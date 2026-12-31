import { DurableObject } from "cloudflare:workers";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { createModelAccess, type Faux } from "../../models";
import {
  AssistantEntry,
  Harness,
  createRegistry,
  defineExtension,
  defineTool,
  section,
} from "@earendil-works/pi-durable";
import { openDurableObjectSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/cloudflare";
import { int, obj, opt, str } from "@earendil-works/pi-schema";
import { conversationObjectName, parseConversationObjectName as parseName } from "../../conversation";
import { callSourcesTool, type SourcesTool } from "../../sources/client";
import { spendOnSupplies } from "../../supplies";
import { createFakeDoor, type DsorDoor, type TenantContext } from "../../dsor";
import { defaultControls } from "../../ksor/controls";
import { applyFlowWithModel, MemoryPlaceholderStore, type FlowResult } from "../../privacy";
import { httpFilter } from "../../privacy/filter";
import { NeonPlaceholderStore } from "../../privacy/neon-store";
import { neonHttpQuery } from "../../neon/http-sql";

/**
 * One Durable Object per conversation. The name encodes company and
 * conversation, so state can never claim a company other than the one
 * in the name. No conversation data lives at module scope (33.8 #5).
 */

export interface Env {
  PI_WORKER: DurableObjectNamespace;
  MODEL_PROVIDER?: string;
  PI_MODEL_ID?: string;
  /** Fixed test company until step 20 wires the verified token. */
  TEST_COMPANY_ID?: string;
  /** The privacy filter service (step 31); when set, conversation input is masked before the model. */
  PRIVACY_FILTER_URL?: string;
  NEON_DATABASE_URL?: string;
  /** The sandbox sources Worker (step 01), reached only through MCP. */
  SOURCES?: Fetcher;
  /** Bearer token the sources Worker maps to this customer's tenant. */
  SOURCES_TOKEN?: string;
  /** The simulated clock for the reference day, ISO 8601 with +05:00. */
  SIMULATED_NOW?: string;
  /** The Groq key, resolved only in the model port and never logged. */
  GROQ_API_KEY?: string;
}

/** Every run has a budget: turns, seconds and a dollar cap, recorded with the run. */
export interface RunBudget {
  maxTurns: number;
  maxSeconds: number;
  maxCostUsd: number;
}

export interface RunRecord extends RunBudget {
  turns: number;
  seconds: number;
  costUsd: number;
  stopped?: "turns" | "seconds" | "cost";
}

const DEFAULT_BUDGET: RunBudget = { maxTurns: 8, maxSeconds: 120, maxCostUsd: 0.05 };

/** Look up the stub for one conversation (name from company + conversation). */
export function getConversationStub(
  ns: DurableObjectNamespace,
  companyId: string,
  conversationId: string,
): DurableObjectStub {
  return ns.get(ns.idFromName(conversationObjectName({ companyId, conversationId })));
}

export class PiWorker extends DurableObject<Env> {
  #harness: Harness | undefined;
  #root: any;
  #faux: Faux | undefined;
  #model = { provider: "groq", modelId: "openai/gpt-oss-120b" };
  /** Company this object serves; from the name, never from tool input. */
  readonly companyId: string;
  readonly conversationId: string;
  /** Tool-call count for this conversation only (test probe). */
  toolCalls = 0;
  /** The company's door; adapter from settings, never from tool input. */
  #door: DsorDoor | undefined;
  #tenant: TenantContext | undefined;
  /** This run's budget use; reset at the start of every request. */
  #run = { turns: 0, startedAt: 0, costUsd: 0 };
  budget: RunBudget = DEFAULT_BUDGET;
  /** The last finished run's budget record (test evidence). */
  lastRun: RunRecord | undefined;
  #clockOverride: string | undefined;
  #sourcesOverride: { fetcher: Fetcher; token: string } | undefined;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const parsed = parseName(ctx.id.name ?? "");
    this.companyId = parsed?.companyId ?? env.TEST_COMPANY_ID ?? "test-company";
    this.conversationId = parsed?.conversationId ?? "default";
    void ctx.blockConcurrencyWhile(async () => {
      await this.#open();
    });
  }

  async #open(): Promise<void> {
    const access = createModelAccess(this.env, this.#faux);
    this.#faux = access.faux;
    this.#model = access.model;

    // One door per object (fake until step 20 picks the adapter from settings).
    if (!this.#door) {
      const { door } = createFakeDoor(
        { companyId: this.companyId, userId: "pi-worker", role: "owner" },
        defaultControls(() => false),
      );
      this.#door = door;
      this.#tenant = { companyId: this.companyId, userId: "pi-worker", role: "owner" };
    }

    const registry = createRegistry();
    registry.install(this.#buildExtension());

    const storage = await openDurableObjectSqliteStorage(this.ctx.storage);
    const harness = await Harness.open(storage, { models: access.models, registry }, BACKGROUND_CONTEXT);
    const root = await harness.root(BACKGROUND_CONTEXT, { agent: { model: this.#model } });
    harness.resume();
    this.#harness = harness;
    this.#root = root;
  }

  /**
   * Tools for this conversation. The write tool saves its idempotency
   * key with api.memo() *before* any outside call (33.8 #2), so a crash
   * after the ledger post never posts twice on replay.
   */
  #buildExtension() {
    const self = this;

    const suppliesTool = defineTool({
      name: "spend_on_supplies",
      description:
        "Read what this shop spent on supplies in one month (format YYYY-MM). Read-only.",
      parameters: obj({ month: str() }),
      replay: "safe",
      execute: async (args) => {
        self.toolCalls += 1;
        return {
          output: [{ type: "text", text: JSON.stringify(spendOnSupplies(args.month)) }],
        };
      },
    });

    const postEntriesTool = defineTool({
      name: "post_entries",
      description:
        "Post one approved journal line through the governed door. Requires an idempotency key. Destructive.",
      parameters: obj({
        period: str(),
        date: str(),
        account: str(),
        debit: str(),
        currency: str(),
        idempotencyKey: str(),
      }),
      replay: "safe",
      execute: async (args, api, context) => {
        self.toolCalls += 1;
        // Memo the key BEFORE the outside call: a crash after the post
        // finds the same key on replay and never posts twice.
        const key = await api.memo("post_entries.key", args.idempotencyKey, context);
        if (!self.#door || !self.#tenant) {
          return {
            output: [{ type: "text", text: "The ledger door is not open." }],
            isError: true,
          };
        }
        const result = await self.#door.postEntries(
          self.#tenant,
          args.period,
          [
            {
              date: args.date,
              account: args.account,
              debit: args.debit,
              currency: args.currency as "PKR" | "USD",
            },
          ],
          key,
        );
        return {
          output: [{ type: "text", text: JSON.stringify(result) }],
          isError: result.outcome === "refused",
        };
      },
    });

    // The sandbox sources (step 01): four read-only tools, reached only through
    // MCP. The tenant token and the simulated clock are the worker's own
    // configuration, never a tool argument.
    const sourceTool = (name: SourcesTool, description: string, parameters: any) =>
      defineTool({
        name,
        description,
        parameters,
        replay: "safe",
        execute: async (args) => {
          self.toolCalls += 1;
          self.#run.turns += 1;
          if (self.#run.turns > self.budget.maxTurns) {
            return {
              output: [{ type: "text", text: "The budget for this run is used up." }],
              isError: true,
            };
          }
          const sources = self.#sourcesOverride ?? {
            fetcher: self.env.SOURCES,
            token: self.env.SOURCES_TOKEN ?? "",
          };
          if (!sources.fetcher) {
            return {
              output: [{ type: "text", text: "The sources are not connected." }],
              isError: true,
            };
          }
          try {
            const text = await callSourcesTool(
              { fetcher: sources.fetcher, token: sources.token, now: self.simulatedNow },
              name,
              args as Record<string, unknown>,
            );
            return { output: [{ type: "text", text }] };
          } catch (error) {
            return {
              output: [{ type: "text", text: `The sources failed: ${(error as Error).message}` }],
              isError: true,
            };
          }
        },
      });

    const mailSearchTool = sourceTool(
      "mail_search",
      "Search this customer's mailbox for messages that have arrived by the simulated time. Read-only.",
      obj({ query: str(), limit: opt(int()) }),
    );
    const bankTransactionsTool = sourceTool(
      "bank_transactions",
      "This customer's bank feed rows that have arrived by the simulated time. Read-only.",
      obj({ from: opt(str()), to: opt(str()) }),
    );
    const calendarListTool = sourceTool(
      "calendar_list",
      "This customer's calendar entries that have arrived by the simulated time. Read-only.",
      obj({ from: opt(str()), to: opt(str()) }),
    );
    const documentsReadTool = sourceTool(
      "documents_read",
      "This customer's documents that have arrived by the simulated time, optionally one by source ID. Read-only.",
      obj({ sourceId: opt(str()) }),
    );

    return defineExtension({
      name: "supplies",
      tools: [
        suppliesTool,
        postEntriesTool,
        mailSearchTool,
        bankTransactionsTool,
        calendarListTool,
        documentsReadTool,
      ],
      sections: [
        section(
          "preamble",
          () =>
            "You answer questions from a small shop's records: spend on supplies in a month (spend_on_supplies), or post one approved line (post_entries). The sandbox sources are four read-only tools: mail_search, bank_transactions, calendar_list and documents_read. Every number in an answer must come from a tool result and cite its source ID. Never pay, move or send anything. Refuse anything outside that job in one sentence.",
          { tag: false },
        ),
      ],
    });
  }

  async ask(text: string, requestId: string): Promise<string> {
    this.#run = { turns: 0, startedAt: Date.now(), costUsd: 0 };
    const guarded = await this.#guardInput(text);
    if (!guarded.ok) return `I cannot safely send that message: ${guarded.reason}`;
    const submission = await this.#requireRoot().submit(
      { type: "input", content: guarded.text, requestId },
      BACKGROUND_CONTEXT,
    );
    return this.#settle(submission);
  }

  /**
   * Step 31: before customer text goes to the model, personal spans are
   * replaced with placeholders (the mapping stays in this company's store).
   * Only active when the filter is configured; if it is configured and
   * cannot answer, the flow refuses - the text is never sent unfiltered.
   */
  async #guardInput(text: string): Promise<FlowResult> {
    const url = this.env.PRIVACY_FILTER_URL;
    if (!url) return { ok: true, text, action: "pass" };
    const store = this.env.NEON_DATABASE_URL
      ? new NeonPlaceholderStore(neonHttpQuery(this.env.NEON_DATABASE_URL))
      : new MemoryPlaceholderStore();
    return applyFlowWithModel(
      { flow: "worker-conversation", action: "mask_and_restore", keepLabels: ["private_date"] },
      text,
      store,
      this.companyId,
      httpFilter(url),
    );
  }

  async setFauxResponses(responses: unknown[]): Promise<void> {
    this.#faux?.setResponses(responses as any);
  }

  /** The simulated clock for the reference day (a fixture time in the sandbox). */
  get simulatedNow(): string {
    return this.#clockOverride ?? this.env.SIMULATED_NOW ?? "2027-03-03T08:00:00+05:00";
  }

  setClockForTest(now: string): void {
    this.#clockOverride = now;
  }

  /** In tests, the sources Worker is the real handler reached in-process. */
  setSourcesForTest(fetcher: Fetcher, token: string): void {
    this.#sourcesOverride = { fetcher, token };
  }

  async startForTest(text: string, requestId: string): Promise<void> {
    await this.#requireRoot().submit(
      { type: "input", content: text, requestId },
      BACKGROUND_CONTEXT,
    );
  }

  async killForTest(): Promise<void> {
    if (this.#harness) {
      await this.#harness.close(BACKGROUND_CONTEXT);
      this.#harness = undefined;
      this.#root = undefined;
    }
  }

  async reopenForTest(): Promise<void> {
    await this.#open();
  }

  async resumeForTest(text: string, requestId: string): Promise<string> {
    const submission = await this.#requireRoot().submit(
      { type: "input", content: text, requestId },
      BACKGROUND_CONTEXT,
    );
    return this.#settle(submission);
  }

  /** Test probe: the door for this conversation's company. */
  doorForTest(): DsorDoor | undefined {
    return this.#door;
  }

  tenantForTest(): TenantContext | undefined {
    return this.#tenant;
  }

  #requireRoot(): any {
    if (!this.#root) throw new Error("the worker is not open");
    return this.#root;
  }

  async #settle(submission: any): Promise<string> {
    const settled = await submission.wait(BACKGROUND_CONTEXT);
    const record: RunRecord = {
      ...this.budget,
      turns: this.#run.turns,
      seconds: Math.round((Date.now() - this.#run.startedAt) / 100) / 10,
      costUsd: this.#run.costUsd,
    };
    if (record.turns > this.budget.maxTurns) record.stopped = "turns";
    else if (record.seconds > this.budget.maxSeconds) record.stopped = "seconds";
    else if (record.costUsd > this.budget.maxCostUsd) record.stopped = "cost";
    this.lastRun = record;
    if (settled.status !== "done") {
      throw new Error(`the run ended without an answer: ${settled.reason}`);
    }
    const entry = await this.#root.commit(
      (tx: any) => tx.entry(AssistantEntry, settled.answer),
      BACKGROUND_CONTEXT,
    );
    const message = entry?.model?.[0];
    if (!message || !Array.isArray(message.content)) return "";
    return message.content
      .filter((block: any) => block.type === "text")
      .map((block: any) => block.text)
      .join("");
  }
}
