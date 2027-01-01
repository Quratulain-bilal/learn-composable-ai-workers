import { handleWebhook, webhookEventStore } from "./webhook";
import { runScheduledCloses, periodFor, isFirstWorkingDayOfMonth } from "./schedule";
import { sandboxFarm } from "./platform/sandbox";
import { processInstanceId } from "./process-id";
import { handleApi } from "./api/v1";
import {
  ApiKeyStore,
  type ApiKeyRecord,
  type ToolRole,
} from "./platform/api-keys";
import { FixedWindowLimiter } from "./platform/rate-limit";
import { createFakeDoor } from "./dsor";
import { defaultControls } from "./ksor/controls";
import { neonHttpQuery } from "./neon/http-sql";
import { seedLoadCompanies, isLoadCompany } from "./neon/load-seed";
import { createDoorPicker } from "./neon/door-picker";
import { NeonUsageStore } from "./neon/usage-store";
import { deleteExpiredPlaceholders } from "./privacy/neon-store";
import { MemoryUsageStore, type UsageStore } from "./usage";
import {
  MemoryMembershipStore,
  resolveTenant,
  type MembershipStore,
  type Session,
} from "./tenant";
import { NeonMembershipStore } from "./tenant/neon";
import {
  handleWhatsAppMessage,
  PhoneLinkStore,
  verifyWhatsAppSignature,
} from "./channels/whatsapp";
import { createMcpHandler } from "./runtime/cloudflare-agents/mcp";
import { env as cloudflareEnv } from "cloudflare:workers";
import { createLedgerMcpServer, DEFAULT_PLANS_URL, planFor, productConnectionRules, productSkills } from "./mcp/server";
import { mayConnect } from "./skills/index.ts";
import { SHARED_SKILL_MD, SHARED_SKILL_NAME } from "./skills/shared-method.ts";
import { MemoryOAuthStore, type OAuthStore } from "./oauth/index.ts";
import { DurableOAuthStore, OAuthStoreDO } from "./oauth/store-do.ts";
import { OutreachClient, OutreachDO } from "./outreach/store-do.ts";
import { BriefClient, BriefDO } from "./brief/store-do.ts";
import { buildBrief, closedOnTimeFromRows, deliverWhatsApp, mondayOf } from "./brief/index.ts";
import { privacyHtml, supportHtml, termsHtml } from "./legal/pages.ts";
import { AuthStoreDO } from "./auth/store-do.ts";
import { signInHtml } from "./sign-in/pages.ts";
import {
  authorizationServerMetadata,
  handleAuthorize,
  handleRegister,
  handleToken,
  protectedResourceMetadata,
} from "./oauth/routes.ts";
import { checkPaid, type PaidAction } from "./billing/index.ts";
import { handlePlansCheckout, handleStripeWebhook, plansPageHtml } from "./billing/routes.ts";
import { StripeBillingPort } from "./billing/stripe.ts";
import { ReviewDraftDO } from "./screens/review-draft-do";
import type { DutyRunDO } from "./triggers/duty-run-do";
import { StopStoreDO } from "./stop/store-do";
import type { DraftStore, ReviewDraft } from "./screens/draft";
import { MemoryTaskStore, type TaskRecord, type TaskStore } from "./long-work/tasks";
import { MemoryEventLog, MemoryEventQueue, publishCloseEvent, type EventLog } from "./long-work/events";
import type { WorkflowStarter } from "./start-once";
import { MemoryRecordStore } from "./records/memory-store";
import { NeonRecordStore } from "./records/neon-store";
import { neonTenantSql } from "./records/tenant-neon";
import type { RecordStore } from "./records/types";
import { MemoryActionKeyStore } from "./triggers/action-keys";
import {
  MemoryLeaseStore,
  processQueueMessage,
  type LeaseStore,
  type QueueMessage,
} from "./triggers/intake";
import { NeonLeaseStore } from "./triggers/lease-neon";

export { PiWorker } from "./pi-worker";
export { SdkWorker } from "./sdk-worker";
export { MonthlyClose } from "./workflows/monthly-close";
export { Dream } from "./workflows/dream";
export { HandoffWorkflow } from "./workflows/handoff";
export { CaseFileDO } from "./case-file-do";
export { OAuthStoreDO } from "./oauth/store-do";
export { OutreachDO } from "./outreach/store-do";
export { BriefDO } from "./brief/store-do";
export { CoordinatorDO } from "./coordinator-do";
export { ReviewDraftDO } from "./screens/review-draft-do";
export { AuthStoreDO } from "./auth/store-do";
export { DutyRunDO } from "./triggers/duty-run-do";
export { StopStoreDO } from "./stop/store-do";

type WorkflowBinding = {
  create: (options: { id: string; params?: unknown }) => Promise<{ id: string; status?: string }>;
  get: (id: string) => Promise<{
    id: string;
    status?: () => Promise<{ status?: string }>;
    sendEvent?: (event: { type: string; payload: unknown }) => Promise<void>;
  }>;
};

type Env = {
  MONTHLY_CLOSE: WorkflowBinding;
  /** The dream (step 43): weekly per company, candidates only. */
  DREAM?: WorkflowBinding;
  CASE_FILE: DurableObjectNamespace;
  COORDINATOR: DurableObjectNamespace;
  REVIEW_DRAFT: DurableObjectNamespace<ReviewDraftDO>;
  /** OAuth clients, codes and tokens (step 40): one Durable Object, all isolates. */
  OAUTH_STORE?: DurableObjectNamespace<OAuthStoreDO>;
  /** Sign-in accounts, sessions and memberships (steps 20/26): one Durable Object. */
  AUTH_STORE?: DurableObjectNamespace<AuthStoreDO>;
  /** Outreach tracker and batches (step 41): one Durable Object, all isolates. */
  OUTREACH_STORE?: DurableObjectNamespace<OutreachDO>;
  /** The weekly metrics brief (step 42): one Durable Object, all isolates. */
  BRIEF_STORE?: DurableObjectNamespace<BriefDO>;
  /** A duty run waiting for an approval on an alarm (step 6): one per run. */
  DUTY_RUN?: DurableObjectNamespace<DutyRunDO>;
  /** Durable stop switch + held wakes (step 20), survives restart. */
  STOP_STORE?: DurableObjectNamespace<StopStoreDO>;
  /** WhatsApp Cloud API for delivering the brief (step 42); all optional. */
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_ID?: string;
  WHATSAPP_API_VERSION?: string;
  FOUNDER_WHATSAPP?: string;
  WEBHOOK_SECRET?: string;
  CLOSE_COMPANIES?: string;
  CLOSE_BUDGET_MICRO_USD?: string;
  /** WhatsApp app secret for X-Hub-Signature-256 (step 20). */
  WHATSAPP_APP_SECRET?: string;
  /** Better Auth secret; never logged. */
  BETTER_AUTH_SECRET?: string;
  /** Step 24 SEC-01: set to "1" only in local/demo to accept unsigned Bearer sessions. */
  ALLOW_TEST_BEARER?: string;
  /** Shows the demo sign-in fields on the OAuth consent page (staging only). */
  OAUTH_DEMO?: string;
  /** OpenAI apps directory domain-verification token (step 40). */
  OPENAI_APPS_CHALLENGE?: string;
  /** Plans page on our own site (step 37); never a checkout in chat. */
  PLANS_URL?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_ID?: string;
  /** The meter's event name (Stripe Billing meters). */
  STRIPE_METER_EVENT?: string;
  /** Step 35 load test: set to "1" only on staging to seed the 100 load companies. */
  LOAD_SEED?: string;
  /** Neon connection string (a Worker secret): the DSoR door's real SqlQuery. */
  NEON_DATABASE_URL?: string;
  /** The sources Worker's events, delivered at least once (step 6). */
  SOURCE_EVENTS?: Queue<QueueMessage>;
};

/**
 * Draft store over ReviewDraftDO (step 22): the object id is always
 * `org:<companyId>:user:<userId>` from the verified context Ã¢â‚¬â€ never from
 * tool input. Another person or company gets a different object.
 * Uses the Workers runtime `env` binding (the MCP factory only receives
 * requestInfo, not env).
 */
function draftsFromEnv(bindings: Env): DraftStore {
  return {
    async get(key: string): Promise<ReviewDraft | null> {
      const stub = bindings.REVIEW_DRAFT.get(bindings.REVIEW_DRAFT.idFromName(key));
      return stub.get(key);
    },
    async delete(key: string): Promise<void> {
      const stub = bindings.REVIEW_DRAFT.get(bindings.REVIEW_DRAFT.idFromName(key));
      await stub.delete(key);
    },
    async put(key: string, draft: ReviewDraft): Promise<void> {
      const stub = bindings.REVIEW_DRAFT.get(bindings.REVIEW_DRAFT.idFromName(key));
      await stub.put(key, draft);
    },
  };
}

/** Drafts for the current request's env (cloudflare:workers runtime binding). */
function currentDrafts(): DraftStore | undefined {
  try {
    const runtime = cloudflareEnv as unknown as Partial<Env>;
    if (runtime.REVIEW_DRAFT) return draftsFromEnv(runtime as Env);
  } catch {
    // Outside a Workers request (unit tests): fall back to memory drafts.
  }
  return undefined;
}

/** Process-scoped stores for the slice; Neon tables replace them after step 20.
 * Exported so the connector-identity test can forget a membership the way a
 * fresh isolate would (it never saw the web sign-in that created it). */
export const membershipStore = new MemoryMembershipStore();
/**
 * OAuth clients, codes and tokens for the connector. In production OAuthStoreDO
 * (durable, shared by every isolate); memory is the local stand-in in tests.
 */
const memoryOAuthStore = new MemoryOAuthStore();
function oauthStoreFor(env: Partial<Env> | undefined): OAuthStore {
  return env?.OAUTH_STORE
    ? new DurableOAuthStore(env.OAUTH_STORE)
    : memoryOAuthStore;
}
// Demo membership for the live connector (step 22 screenshots): the signed-in
// slice owner of the made-up company. Neon replaces this after step 20.
membershipStore.add("co-demo-shop", "slice-owner", "owner");
const phoneLinks = new PhoneLinkStore();
// Long-work stores (step 23): task handles and company-scoped events.
// Memory is the honest local stand-in until a DO/Queue binding lands.
const taskStore: TaskStore = new MemoryTaskStore();
const eventLog: EventLog = new MemoryEventLog();
const eventQueue = new MemoryEventQueue(eventLog);
const sliceDoor = createFakeDoor(
  { companyId: "co-demo-shop", userId: "slice-owner", role: "owner" },
  defaultControls(() => false),
  // The door re-checks authority in the same membership store the tenant
  // module resolves from - one source, so a connector token and a web
  // session are recognised alike and a removed member is refused here.
  (companyId, userId) =>
    membershipStore.get(companyId, userId).then((m) => m !== null),
);
// Made-up October 2026 lines so the review screen has something to show.
// Synthetic vendors only Ã¢â‚¬â€ never real people or customer data.
sliceDoor.adapter.seedTransactions("co-demo-shop", [
  {
    id: "txn-oct-1",
    date: "2026-10-05",
    vendor: "Metro Flour Co",
    amount: "4250.00",
    currency: "PKR",
    category: "supplies",
  },
  {
    id: "txn-oct-2",
    date: "2026-10-12",
    vendor: "City Electric",
    amount: "18000.00",
    currency: "PKR",
    category: "utilities",
  },
  {
    id: "txn-oct-3",
    date: "2026-10-20",
    vendor: "Harbor Freight",
    amount: "75.00",
    currency: "USD",
    category: "supplies",
  },
]);

// Step 35 load test (staging only, LOAD_SEED=1): ten times the pilot
// segment's monthly volume as made-up companies - 100 shops x 100 entries =
// 10,000 rows plus each shop's owner membership, written to Neon rather than
// per-isolate memory, so the run measures the database as well as the
// platform. Deterministic and idempotent; synthetic vendors only, never real
// people or customer data. Invisible without a matching load-owner
// membership.
const loadEnv = (cloudflareEnv ?? {}) as Partial<Env>;
const loadSeeded = loadEnv.LOAD_SEED === "1";
/** The real query, present only when the secret is configured (staging). */
const neonQuery =
  loadSeeded && loadEnv.NEON_DATABASE_URL
    ? neonHttpQuery(loadEnv.NEON_DATABASE_URL)
    : undefined;

/**
 * One usage store for the whole worker (step 25 wired to Neon, 2026-12-12):
 * with `NEON_DATABASE_URL` every face - MCP, API and the close workflow -
 * persists usage rows to `usage_rows`, so a restart keeps them and the
 * Monday brief can read a real week. Without the secret the memory stand-in
 * is used and the brief names that as the reason a number is missing.
 */
const usageStore: UsageStore = loadEnv.NEON_DATABASE_URL
  ? new NeonUsageStore(neonHttpQuery(loadEnv.NEON_DATABASE_URL))
  : new MemoryUsageStore();

// Queue intake (step 6): with a connection string the lease and the record
// live in Neon (migrations 0048/0049), so a restart keeps the claim; without
// one the memory stores stand in, the same honest-local rule as above. The
// lease is what makes an at-least-once redelivery safe to ignore.
const sourceSql = loadEnv.NEON_DATABASE_URL ? neonHttpQuery(loadEnv.NEON_DATABASE_URL) : null;
const sourceLease: LeaseStore = sourceSql ? new NeonLeaseStore(sourceSql) : new MemoryLeaseStore();
const sourceRecords: RecordStore = sourceSql
  ? new NeonRecordStore(neonTenantSql(sourceSql))
  : new MemoryRecordStore();
const sourceActionKeys = new MemoryActionKeyStore();

/**
 * Step 35's load seed, awaited from inside the request handler. Workers
 * forbids asynchronous I/O in global scope, so the seed cannot run at module
 * load: the first request of an isolate pays for it (one count query when the
 * rows are already there) and every later request in that isolate reuses the
 * result. A failure is logged once and never retried inside the isolate.
 */
let loadSeedDone = false;
async function runLoadSeed(): Promise<void> {
  if (loadSeedDone) return;
  loadSeedDone = true;
  if (!neonQuery) {
    if (loadSeeded) {
      console.log(
        JSON.stringify({
          load_seed: "skipped",
          reason: "NEON_DATABASE_URL is not configured on this worker",
        }),
      );
    }
    return;
  }
  try {
    const seeded = await seedLoadCompanies(neonQuery);
    console.log(
      JSON.stringify({
        load_seed: seeded.wrote ? "written" : "already present",
        companies: seeded.companies,
        rows: seeded.rows,
      }),
    );
  } catch (err) {
    // Never the connection string: the verify phase reports a missing seed.
    console.log(
      JSON.stringify({
        load_seed: "failed",
        reason: String(err instanceof Error ? err.message : err).replace(
          /\b[a-z]+:\/\/\S+/gi,
          "[url]",
        ),
      }),
    );
  }
}

/**
 * The door for one company, chosen by its settings (step 35): a load
 * company runs on the Neon adapter over the real query, every other company
 * keeps the fake door the live product has always used. The command
 * pipeline runs inside whichever door serves the company, so identity,
 * tenant, authority, permission and the KSoR controls are the same either
 * way.
 */
const doorFor = createDoorPicker({
  fallback: sliceDoor.door,
  query: neonQuery,
  neonForLoadCompanies: loadSeeded,
  controls: defaultControls(() => false),
});

/**
 * Membership for every resolve (step 35): the live product keeps the
 * in-memory store it has always used, and a load company's row is read from
 * Neon - the same table the door re-checks, so the two can never disagree.
 */
const loadMemberships = neonQuery ? new NeonMembershipStore(neonQuery) : null;
const memberships: MembershipStore = {
  async get(companyId: string, userId: string) {
    if (loadMemberships && isLoadCompany(companyId)) {
      return loadMemberships.get(companyId, userId);
    }
    return membershipStore.get(companyId, userId);
  },
  async listForUser(userId: string) {
    const own = await membershipStore.listForUser(userId);
    if (!loadMemberships) return own;
    return [...own, ...(await loadMemberships.listForUser(userId))];
  },
};

// Step 39: skills over MCP. The expert's shared method is served to every
// customer; the demo company gets its own skill from its settings. The
// shared approval here is PROVISIONAL (the founder), the qualified expert's
// approval must be recorded with approveShared before real customers.
productSkills.putShared(SHARED_SKILL_NAME, "How Ledger Desk decides business or personal.", [
  { path: "SKILL.md", content: SHARED_SKILL_MD },
]);
await productSkills.approveShared(
  SHARED_SKILL_NAME,
  1,
  "founder-provisional-expert-approval",
);
productSkills.putCompanySkill({
  companyId: "co-demo-shop",
  chartOfAccounts: ["Cash", "Sales", "Supplies", "Utilities", "Rent", "Fuel - Van"],
  approvalLimits: [
    { currency: "PKR", amount: "10000" },
    { currency: "USD", amount: "50" },
  ],
  ownerRules: ["Fuel is always the van, never personal."],
});
await productSkills.approveCompany("co-demo-shop", 1, "slice-owner");

function parseCompanies(raw: string | undefined): Array<{ companyId: string }> {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((companyId) => ({ companyId }));
}

/** Wrap the Workflow binding as the start_close WorkflowStarter. */
function workflowsFromBinding(binding: WorkflowBinding): WorkflowStarter {
  return {
    async create(id, params) {
      const inst = await binding.create({ id, params });
      return { id: inst.id, status: "running" as const };
    },
    async get(id) {
      const inst = await binding.get(id);
      let status:
        | "queued"
        | "running"
        | "paused"
        | "errored"
        | "terminated"
        | "complete"
        | "waiting"
        | "unknown" = "running";
      if (typeof inst.status === "function") {
        const s = await inst.status();
        const raw = String(s?.status ?? "unknown");
        status =
          raw === "complete" ||
          raw === "queued" ||
          raw === "paused" ||
          raw === "errored" ||
          raw === "terminated" ||
          raw === "waiting" ||
          raw === "running"
            ? raw
            : "unknown";
      }
      return { id: inst.id, status };
    },
  };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// --- Public API keys (step 29): hashed, scoped, revocable, rate-limited ---
// In-memory until the Neon tables land (same stand-in as the other stores).
const apiKeys = new ApiKeyStore();
const apiLimiter = new FixedWindowLimiter(60, 60_000);

async function keyFromRequest(request: Request): Promise<ApiKeyRecord | null> {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ld_")) return null;
  return apiKeys.verify(auth.slice("Bearer ".length));
}

/** The scope an endpoint needs, or undefined for an open route. */
function scopeFor(method: string, path: string): string | undefined {
  if (path === "/api/v1/keys") return "admin:keys";
  if (method === "GET" && path === "/api/v1/transactions") return "read:transactions";
  if (method === "POST" && path === "/api/v1/expenses") return "write:expenses";
  if (method === "POST" && path === "/api/v1/approvals") return "write:close";
  if (method === "GET" && path.startsWith("/api/v1/approvals/")) return "read:close";
  return undefined;
}

/**
 * Stateless MCP handler (step 21): created once at module level, never
 * McpAgent. Each request builds a fresh server from the verified session
 * (cookie or bearer) through the step 20 tenant module. No session Ã¢â€ â€™ no
 * company Ã¢â€ â€™ every tool refuses at the door.
 */
const mcpHandler = createMcpHandler(
  async (mcpCtx) => {
    const request = mcpCtx.requestInfo;
    const runtimeEnv = ((cloudflareEnv ?? {}) as Partial<Env>) ?? {};
    const session = request ? await sessionFromRequest(request, runtimeEnv) : null;
    const resolved = session
      ? await resolveTenant(session, memberships)
      : null;
    // Step 39 (20.13): the company's owner decides who may connect. A person
    // outside the connection rules is refused at sign-in, before any skill
    // or tool runs.
    if (
      resolved &&
      !mayConnect(resolved.companyId, resolved.role, productConnectionRules)
    ) {
      console.log(
        JSON.stringify({
          mcp_connection_refused: "owner_rules",
          companyId: resolved.companyId,
          role: resolved.role,
        }),
      );
    }
    const connected = resolved
      ? mayConnect(resolved.companyId, resolved.role, productConnectionRules)
      : true;
    // Unverified caller: empty identity fails the door's identity step.
    const ctx = resolved && connected
      ? { companyId: resolved.companyId, userId: resolved.userId, role: resolved.role }
      : { companyId: "", userId: "", role: "viewer" as const };
    // Draft DO when running in Workers; memory drafts in unit tests.
    const drafts = ctx.companyId && ctx.userId ? currentDrafts() : undefined;
    return createLedgerMcpServer({
      door: doorFor(ctx.companyId),
      ctx,
      approvalSecret: "",
      serverUrl: request?.url,
      plansUrl: runtimeEnv.PLANS_URL ?? DEFAULT_PLANS_URL,
      ...(runtimeEnv.STRIPE_SECRET_KEY
        ? {
            billing: new StripeBillingPort({
              secretKey: runtimeEnv.STRIPE_SECRET_KEY,
              meterEventName:
                runtimeEnv.STRIPE_METER_EVENT ?? "ledger_accepted_close",
            }),
          }
        : {}),
      execute: {
        // Persisted usage rows (the Neon store when the secret is set).
        usage: usageStore,
        ...(drafts ? { drafts } : {}),
        // Step 23: sealed confirmations + task handle + company events.
        confirmationSecret: runtimeEnv.WEBHOOK_SECRET ?? "",
        workflows: workflowsFromBinding(
          runtimeEnv.MONTHLY_CLOSE as WorkflowBinding,
        ),
        tasks: taskStore,
        events: eventLog,
      },
    });
  },
  { route: "/mcp" },
);

/** Session from Better Auth cookie, or a test bearer only when
 * `ALLOW_TEST_BEARER=1` (step 24 SEC-01: unsigned base64 is fail-closed
 * by default; never from the body).
 */
async function sessionFromRequest(request: Request, env: Partial<Env> | undefined): Promise<Session | null> {
  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    // An OAuth access token from our own authorization server (consented in
    // the browser, bound to one company and user).
    const grant = await oauthStoreFor(env).validate(auth.slice("Bearer ".length));
    if (grant) {
      // The grant names the company; the membership is re-checked in the
      // auth store (the one place sign-in writes it) and cached here the
      // same way a cookie session caches it. Without this the door sees a
      // company the isolate's memory has never heard of - `identity_missing`.
      const authStore = env?.AUTH_STORE;
      if (authStore) {
        try {
          const role = await authStore
            .get(authStore.idFromName("auth"))
            .grantRole(grant.userId, grant.companyId);
          if (role) {
            membershipStore.add(grant.companyId, grant.userId, role);
          }
        } catch {
          // No store or no row: resolveTenant refuses below (fail closed).
        }
      }
      return { userId: grant.userId, activeCompanyId: grant.companyId };
    }
    // Fail closed: unsigned demo tokens only when the operator opts in.
    if (env?.ALLOW_TEST_BEARER !== "1") return null;
    try {
      const parsed = JSON.parse(atob(auth.slice("Bearer ".length))) as Session;
      if (parsed?.userId && typeof parsed.userId === "string") return parsed;
    } catch {
      return null;
    }
    return null;
  }
  // Web sign-in session: validated inside the auth Durable Object, which
  // re-checks company membership in the same store (a removed member is
  // refused here, before any route sees them).
  const authStore = env?.AUTH_STORE;
  if (authStore) {
    try {
      const resolved = await authStore
        .get(authStore.idFromName("auth"))
        .resolveSession(new URL(request.url).origin, request.headers.get("cookie") ?? "");
      if (resolved) {
        if (resolved.activeCompanyId && resolved.role) {
          membershipStore.add(resolved.activeCompanyId, resolved.userId, resolved.role);
        }
        return {
          userId: resolved.userId,
          ...(resolved.activeCompanyId && resolved.role
            ? { activeCompanyId: resolved.activeCompanyId }
            : {}),
        };
      }
    } catch {
      // Fall through to the legacy cookie below.
    }
  }
  const cookie = request.headers.get("cookie") ?? "";
  const user = /(?:^|;\s*)lw_user=([^;]+)/.exec(cookie)?.[1];
  const org = /(?:^|;\s*)lw_org=([^;]+)/.exec(cookie)?.[1];
  if (!user) return null;
  return {
    userId: decodeURIComponent(user),
    ...(org ? { activeCompanyId: decodeURIComponent(org) } : {}),
  };
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Step 35: the load seed runs here, not at module load (Workers forbids
    // async I/O in global scope). One count query per isolate once Neon has
    // the rows; the first request in a fresh database writes all of them.
    await runLoadSeed();

    // OpenAI apps directory: the exact domain-verification token (step 40).
    // Plain text, nothing else - the directory checks it byte for byte.
    if (url.pathname === "/.well-known/openai-apps-challenge") {
      return new Response(env.OPENAI_APPS_CHALLENGE ?? "", {
        headers: { "content-type": "text/plain" },
      });
    }


    // Step 17-20 live bricks: A2A partner endpoint, commerce webhook, runtime capabilities.
    if (url.pathname === "/.well-known/agent-card.json" || url.pathname === "/a2a") {
      const { handleLiveA2A } = await import("./live-bricks");
      const res = await handleLiveA2A(request, env as unknown as Record<string, string | undefined>);
      if (res) return res;
    }
    if (url.pathname === "/api/commerce/webhook" && request.method === "POST") {
      const { handleLiveCommerceWebhook } = await import("./live-bricks");
      const res = await handleLiveCommerceWebhook(request, env as unknown as Record<string, string | undefined>);
      if (res) return res;
    }
    if (url.pathname === "/api/runtime/capabilities" && request.method === "GET") {
      const { liveRuntimeCapabilities } = await import("./live-bricks");
      return liveRuntimeCapabilities();
    }

    // Stop/resume control plane (step 20): no redeploy/file edit needed.
    if ((url.pathname === "/api/stop" || url.pathname === "/api/resume") && request.method === "POST") {
      const { liveStopService, ensureStopStore } = await import("./live-bricks");
      await ensureStopStore(env as unknown as Record<string, unknown>);
      const secret = request.headers.get("x-admin-secret") ?? "";
      const expected = env.WEBHOOK_SECRET ?? "";
      if (!expected || secret !== expected) {
        return Response.json({ ok: false, reason: "unauthorized" }, { status: 401 });
      }
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return Response.json({ ok: false, reason: "invalid_json" }, { status: 400 });
      const companyId = String(body.companyId ?? "");
      const workerId = String(body.workerId ?? "bills-worker");
      const by = String(body.by ?? "admin");
      const at = new Date().toISOString();
      try {
        if (url.pathname === "/api/stop") {
          const res = await liveStopService.stop(companyId, workerId, by, at, typeof body.reason === "string" ? body.reason : undefined);
          return Response.json({ ok: true, ...res });
        }
        const res = await liveStopService.resume(companyId, workerId, by, at);
        return Response.json({ ok: true, ...res });
      } catch (err) {
        return Response.json({ ok: false, reason: err instanceof Error ? err.message : "stop_error" }, { status: 400 });
      }
    }
    if (url.pathname === "/api/stop/status" && request.method === "GET") {
      const secret =
        request.headers.get("x-admin-secret") ??
        (request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");
      const expected = env.WEBHOOK_SECRET ?? "";
      if (!expected || secret !== expected) {
        return Response.json({ ok: false, reason: "unauthorized" }, { status: 401 });
      }
      const { liveStopService, ensureStopStore } = await import("./live-bricks");
      await ensureStopStore(env as unknown as Record<string, unknown>);
      const companyId = url.searchParams.get("companyId") ?? "";
      const workerId = url.searchParams.get("workerId") ?? "bills-worker";
      return Response.json({ companyId, workerId, stopped: liveStopService.isStopped(companyId, workerId), held: liveStopService.listHeld(companyId, workerId) });
    }

    // Step 16: authenticated live handoff sender + receiver route backed by Durable Object storage.
    if (url.pathname === "/api/handoff" && request.method === "POST") {
      const expectedSecret = env.WEBHOOK_SECRET;
      const auth = request.headers.get("authorization") ?? "";
      if (!expectedSecret || auth !== `Bearer ${expectedSecret}`) {
        return Response.json({ ok: false, reason: "unauthorized" }, { status: 401 });
      }
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return Response.json({ ok: false, reason: "invalid_json" }, { status: 400 });
      const { HandoffService } = await import("./handoffs/service");
      const { handoffStoresFor, executeRealHandoff } = await import("./durable-brick-stores");
      const VERIFIED_ORGS = new Set(["org:sunrise-bakery", "org:crescent-sweets", "org:shifa-physio"]);
      const ALLOWED_WORKERS = new Set(["bills-worker", "close-desk", "verifier-worker"]);
      const claimedOrg = String((body.tenant as Record<string, unknown> | undefined)?.orgId ?? "");
      const { store, tasks, durable } = await handoffStoresFor(env as unknown as Record<string, unknown>, claimedOrg || "global");
      const taskId = typeof body.taskId === "string" ? body.taskId : "";
      const existingTaskBefore = taskId ? await tasks.get(taskId) : null;
      // Seed task only once (first handoff). Never overwrite an existing task record,
      // otherwise a caller could reset recordRevision and bypass stale-revision checks.
      if (!existingTaskBefore && body.seedTask && typeof body.seedTask === "object") {
        if (!VERIFIED_ORGS.has(claimedOrg)) {
          return Response.json({ ok: false, reason: "unverified_tenant" }, { status: 403 });
        }
        const st = body.seedTask as Record<string, unknown>;
        const seedTaskId = String(st.taskId ?? taskId);
        const seedOrg = String(st.orgId ?? claimedOrg);
        if (!taskId || seedTaskId !== taskId || seedOrg !== claimedOrg) {
          return Response.json({ ok: false, reason: "seed_task_mismatch" }, { status: 400 });
        }
        await tasks.put(seedTaskId, {
          taskId: seedTaskId,
          orgId: claimedOrg,
          recordRevision: String(st.recordRevision ?? body.recordRevision ?? "rev-1"),
          ownerWorker: String(st.ownerWorker ?? body.fromWorker ?? "bills-worker"),
          budgetRemainingUsd: Number(st.budgetRemainingUsd ?? 1),
        });
      }
      const { authorizeLiveHandoff } = await import("./live-bricks");
      const svc = new HandoffService(
        store,
        tasks,
        (h) => authorizeLiveHandoff(h as never, env as unknown as Record<string, unknown>),
        () => new Date().toISOString(),
      );
      try {
        const sent = await svc.send(body as never, { knownWorkers: [...ALLOWED_WORKERS] });
        const existingTask = taskId ? await tasks.get(taskId) : existingTaskBefore;
        const received = await svc.receive(body as never, {
          expectedOrgId: existingTask?.orgId ?? (VERIFIED_ORGS.has(claimedOrg) ? claimedOrg : "__UNVERIFIED_ORG__"),
          receiverWorker: String(body.toWorker ?? ""),
          currentRevision: async (taskId) => (await tasks.get(taskId))?.recordRevision ?? null,
          execute: (h) => executeRealHandoff(h, tasks),
        });
        return Response.json(
          { ok: true, durable, sent: sent.record.status, received, task: body.taskId ? await tasks.get(String(body.taskId)) : null },
          { status: 200 },
        );
      } catch (err) {
        return Response.json({ ok: false, reason: err instanceof Error ? err.message : "handoff_failed" }, { status: 400 });
      }
    }

    // --- OAuth for the MCP connector (the directories' requirement) ---
    if (url.pathname === "/.well-known/oauth-protected-resource") {
      return protectedResourceMetadata(request);
    }
    if (url.pathname === "/.well-known/oauth-authorization-server") {
      return authorizationServerMetadata(request);
    }
    if (url.pathname === "/register" && request.method === "POST") {
      return handleRegister(request, oauthStoreFor(env));
    }
    if (url.pathname === "/authorize") {
      // No web session yet: send the person to sign in, and back here after.
      // The connector's window shows this page, so it must carry the form.
      // The demo page (staging only) still renders without a session: it
      // carries its own identity fields, and the tests drive it that way.
      const session = await sessionFromRequest(request, env);
      if (request.method === "GET" && !session && env?.OAUTH_DEMO !== "1") {
        return Response.redirect(
          `${url.origin}/sign-in?next=${encodeURIComponent(url.pathname + url.search)}`,
          302,
        );
      }
      // On Allow, the identity comes from the verified session - never from
      // the form, which cannot carry it (only the demo page had text fields).
      let authorizeRequest = request;
      if (request.method === "POST" && session) {
        const form = new URLSearchParams(await request.text());
        form.set("companyId", session.activeCompanyId ?? "");
        form.set("userId", session.userId);
        authorizeRequest = new Request(request.url, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: form.toString(),
        });
      }
      return handleAuthorize(authorizeRequest, oauthStoreFor(env), env, async (companyId, userId) => {
        const resolved = await resolveTenant(
          { userId, activeCompanyId: companyId },
          memberships,
        );
        return resolved !== null;
      });
    }
    if (url.pathname === "/token" && request.method === "POST") {
      return handleToken(request, oauthStoreFor(env));
    }

    // --- Stateless MCP connector (step 21) ---
    if (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/")) {
      // No caller identity at all: say where to authenticate (MCP OAuth
      // discovery) instead of a bare refusal buried in a tool error.
      if (!(await sessionFromRequest(request, env))) {
        return new Response(JSON.stringify({ error: "unauthorized" }), {
          status: 401,
          headers: {
            "content-type": "application/json",
            "www-authenticate": `Bearer resource_metadata="${url.origin}/.well-known/oauth-protected-resource"`,
          },
        });
      }
      // claude.ai opens its MCP requests with MCP-Protocol-Version:
      // 2026-07-28, a draft this SDK does not serve, so it answers 400.
      // The tool client falls back to 2025-11-25 and tools work, but the
      // MCP App iframe's resources/read does not retry, never mounts the
      // view, and Claude shows "There was a problem displaying content"
      // (anthropics/claude-ai-mcp#1074, #781, #471). Rewrite only versions
      // outside the ones we speak; initialize still answers with the
      // version we really serve, so negotiation stays honest.
      const spoken = new Set(["2025-03-26", "2025-06-18", "2025-11-25"]);
      const asked = request.headers.get("mcp-protocol-version");
      let mcpRequest = request;
      if (asked !== null && !spoken.has(asked)) {
        const headers = new Headers(request.headers);
        headers.set("mcp-protocol-version", "2025-11-25");
        mcpRequest = new Request(request, { headers });
      }
      // One log line per MCP request: the observability tail's header
      // capture is lossy, and we need to know whether the host fetches
      // the ui:// resource at all (screen debugging, step 34).
      try {
        const probe = (await mcpRequest.clone().json()) as {
          method?: string;
          params?: { uri?: string };
        };
        console.log(
          JSON.stringify({
            mcpMethod: probe.method ?? null,
            uri: probe.params?.uri ?? null,
          }),
        );
      } catch {
        console.log(JSON.stringify({ mcpMethod: "unparsed" }));
      }
      return mcpHandler(mcpRequest, env, ctx);
    }

    // --- WhatsApp channel (step 20) ---
    if (request.method === "POST" && url.pathname === "/channels/whatsapp") {
      const secret = env.WHATSAPP_APP_SECRET;
      if (!secret) return json(500, { error: "WHATSAPP_APP_SECRET not configured" });
      const rawBody = await request.text();
      const signature =
        request.headers.get("x-hub-signature-256") ??
        request.headers.get("x-hub-signature");
      if (!verifyWhatsAppSignature(rawBody, signature, secret)) {
        return json(401, { error: "invalid signature" });
      }
      let payload: {
        entry?: Array<{
          changes?: Array<{
            value?: {
              messages?: Array<{ id?: string; from?: string; text?: { body?: string } }>;
            };
          }>;
        }>;
      };
      try {
        payload = JSON.parse(rawBody);
      } catch {
        return json(400, { error: "invalid json" });
      }
      const message =
        payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
      if (!message?.id || !message.from) {
        return json(200, { ok: true, ignored: true });
      }
      const reply = handleWhatsAppMessage(phoneLinks, {
        messageId: message.id,
        from: message.from,
        text: message.text?.body,
        hasMedia: false,
      });
      // Chat replies never approve; invitations and hand-offs only.
      return json(200, { ok: true, reply: reply.kind });
    }

    // Number linking: issue / confirm one-time codes (signed-in session only).
    if (request.method === "POST" && url.pathname === "/api/v1/phone/link") {
      const session = await sessionFromRequest(request, env);
      if (!session?.userId || !session.activeCompanyId) {
        return json(401, { error: "Sign in with an active company first." });
      }
      const body = (await request.json().catch(() => null)) as {
        phoneE164?: string;
        code?: string;
      } | null;
      if (!body?.phoneE164) return json(400, { error: "phoneE164 is required" });
      if (body.code) {
        const link = phoneLinks.confirmCode(body.phoneE164, body.code);
        if (!link) return json(403, { error: "invalid or expired code" });
        if (link.userId !== session.userId || link.companyId !== session.activeCompanyId) {
          return json(403, { error: "code was issued for a different member" });
        }
        return json(200, { linked: true, companyId: link.companyId });
      }
      // Only owner/reviewer may link a number for their company.
      const membership = await memberships.get(
        session.activeCompanyId,
        session.userId,
      );
      const role = membership?.role;
      if (role !== "owner" && role !== "reviewer") {
        return json(403, { error: "permission_denied: only owner or reviewer may link a phone" });
      }
      // SEC-04: never silently overwrite an already-linked number.
      if (phoneLinks.get(body.phoneE164)) {
        return json(409, { error: "That number is already linked. Unlink it first." });
      }
      const pending = phoneLinks.issueCode({
        phoneE164: body.phoneE164,
        companyId: session.activeCompanyId,
        userId: session.userId,
        role,
      });
      // Code is shown in the signed-in app only; never logged here.
      return json(200, { issued: true, code: pending.code, expiresInMs: pending.expiresAt - Date.now() });
    }

    // --- Small API (step 20), now also a public API with company keys (step 29) ---
    if (url.pathname.startsWith("/api/v1/")) {
      const keyRecord = await keyFromRequest(request);
      const session = keyRecord
        ? { userId: keyRecord.createdBy, activeCompanyId: keyRecord.companyId }
        : await sessionFromRequest(request, env);
      let body: unknown = undefined;
      if (request.method !== "GET") {
        body = await request.json().catch(() => undefined);
      }
      const query: Record<string, string> = {};
      url.searchParams.forEach((v, k) => {
        query[k] = v;
      });

      // A key is rate-limited and may only call what its scope allows.
      if (keyRecord) {
        const limit = apiLimiter.check(keyRecord.id, Date.now());
        if (!limit.allowed) {
          return new Response(JSON.stringify({ error: "rate limit exceeded" }), {
            status: 429,
            headers: { "content-type": "application/json", "retry-after": String(limit.retryAfter) },
          });
        }
        const need = scopeFor(request.method, url.pathname);
        if (need && !apiKeys.hasScope(keyRecord, need)) {
          return json(403, { error: `API key lacks scope '${need}'.` });
        }
      }

      // Owner manages keys: create (secret shown once) or revoke.
      if (url.pathname === "/api/v1/keys" && (request.method === "POST" || request.method === "DELETE")) {
        const ctx = session
          ? keyRecord
            ? { companyId: keyRecord.companyId, userId: session.userId, role: keyRecord.role }
            : await resolveTenant(session, memberships)
          : null;
        if (!ctx) return json(401, { error: "Sign in required." });
        if (ctx.role !== "owner") return json(403, { error: "Only an owner may manage API keys." });
        if (request.method === "POST") {
          const wanted = (body as { role?: string } | undefined)?.role;
          const role: ToolRole =
            wanted === "viewer" || wanted === "reviewer" || wanted === "owner" ? wanted : "viewer";
          const { record, secret } = await apiKeys.issue(ctx.companyId, role, ctx.userId);
          return json(201, {
            id: record.id,
            role: record.role,
            scopes: record.scopes,
            secret,
            note: "Store this secret now; it is shown once.",
          });
        }
        const id = (body as { id?: string } | undefined)?.id ?? "";
        const revoked = apiKeys.revokeForCompany(id, ctx.companyId);
        return revoked ? json(200, { ok: true, id }) : json(404, { error: "unknown key" });
      }

      // --- Outreach (step 41): drafts from the ID-only tracker, the founder
      // approves each batch, and the founder sends it. The worker never sends.
      if (url.pathname.startsWith("/api/v1/outreach")) {
        const ctx = session
          ? keyRecord
            ? { companyId: keyRecord.companyId, userId: session.userId, role: keyRecord.role }
            : await resolveTenant(session, memberships)
          : null;
        if (!ctx) return json(401, { error: "Sign in required." });
        if (ctx.role !== "owner") return json(403, { error: "Only an owner may run outreach." });
        if (!env.OUTREACH_STORE) return json(500, { error: "OUTREACH_STORE not configured." });
        const outreach = new OutreachClient(env.OUTREACH_STORE);
        const today = new Date().toISOString().slice(0, 10);
        if (url.pathname === "/api/v1/outreach/tracker" && request.method === "POST") {
          const csv = String((body as { csv?: string } | undefined)?.csv ?? "");
          return json(200, await outreach.seedTracker(csv));
        }
        if (url.pathname === "/api/v1/outreach/draft" && request.method === "POST") {
          const batch = await outreach.draft(today);
          return json(200, batch ?? { none: "Nothing due, or a batch is still waiting for approval." });
        }
        if (url.pathname === "/api/v1/outreach/batch" && request.method === "GET") {
          return json(200, (await outreach.latestBatch()) ?? { none: "No batch yet." });
        }
        if (url.pathname === "/api/v1/outreach/approve" && request.method === "POST") {
          const batchId = String((body as { batchId?: string } | undefined)?.batchId ?? "");
          const batch = await outreach.approve(batchId);
          return batch ? json(200, batch) : json(404, { error: "No pending batch with that id." });
        }
        if (url.pathname === "/api/v1/outreach/sent" && request.method === "POST") {
          const batchId = String((body as { batchId?: string } | undefined)?.batchId ?? "");
          const batch = await outreach.markSent(batchId, today);
          return batch ? json(200, batch) : json(404, { error: "No approved batch with that id." });
        }
        if (url.pathname === "/api/v1/outreach/replied" && request.method === "POST") {
          const contactId = String((body as { contactId?: string } | undefined)?.contactId ?? "");
          const ok = await outreach.markReplied(contactId);
          return ok ? json(200, { replied: contactId }) : json(404, { error: "Unknown contact id." });
        }
        return json(404, { error: "Unknown outreach route." });
      }

      // --- The weekly brief (step 42): the last one the cron built. ---
      if (url.pathname === "/api/v1/brief/latest" && request.method === "GET") {
        const ctx = session
          ? keyRecord
            ? { companyId: keyRecord.companyId, userId: session.userId, role: keyRecord.role }
            : await resolveTenant(session, memberships)
          : null;
        if (!ctx) return json(401, { error: "Sign in required." });
        if (ctx.role !== "owner") return json(403, { error: "Only an owner may read the brief." });
        if (!env.BRIEF_STORE) return json(500, { error: "BRIEF_STORE not configured." });
        const brief = await new BriefClient(env.BRIEF_STORE).latest();
        return json(200, brief ?? { none: "No brief yet." });
      }


      // SEC-08: approval routes fail closed without a configured secret.
      if (url.pathname.includes("/approvals") && !env.WEBHOOK_SECRET) {
        return json(500, { error: "WEBHOOK_SECRET not configured" });
      }
      // Paid check on the server (step 37): reads stay open, new work needs
      // an active plan with room. Never a checkout here - only a link.
      const apiSession = session;
      if (apiSession) {
        const apiCtx = keyRecord
          ? { companyId: keyRecord.companyId }
          : await resolveTenant(apiSession, memberships);
        if (apiCtx) {
          const action: PaidAction =
            request.method === "GET"
              ? "read"
              : url.pathname.includes("/approvals")
                ? "start_work"
                : "write";
          const check = checkPaid(
            planFor(apiCtx.companyId),
            action,
            env.PLANS_URL ?? DEFAULT_PLANS_URL,
          );
          if (!check.allowed) {
            return json(402, { error: check.reason, plansUrl: check.plansUrl });
          }
        }
      }
      const result = await handleApi(
        {
          door: sliceDoor.door,
          // The company is only known once the session resolves, so the API
          // picks the same door the MCP face would for that company (step 35).
          doorFor: (c) => doorFor(c.companyId),
          approvalSecret: env.WEBHOOK_SECRET ?? "",
          usage: usageStore,
          resolve: (s) =>
            keyRecord
              ? Promise.resolve({
                  companyId: keyRecord.companyId,
                  userId: s.userId,
                  role: keyRecord.role,
                })
              : resolveTenant(s, memberships),
        },
        {
          method: request.method,
          path: url.pathname,
          query,
          body,
          session,
        },
      );
      return json(result.status, result.json);
    }

    // --- Sign-in (the customer door's web session, steps 20/26) ---
    if (url.pathname.startsWith("/api/auth/")) {
      if (!env.AUTH_STORE || !env.BETTER_AUTH_SECRET) {
        return json(503, { error: "sign-in is not configured on this deployment" });
      }
      return env.AUTH_STORE.get(env.AUTH_STORE.idFromName("auth")).fetch(request);
    }
    if (url.pathname === "/sign-in" && request.method === "GET") {
      const next = url.searchParams.get("next");
      return new Response(signInHtml(next ?? undefined), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (url.pathname === "/sign-in" && request.method === "POST") {
      // The no-JS path: a plain form post, relayed to the auth store, whose
      // cookies come back on the redirect. The JS card uses the API directly.
      if (!env.AUTH_STORE || !env.BETTER_AUTH_SECRET) {
        return json(503, { error: "sign-in is not configured on this deployment" });
      }
      const form = await request.formData();
      const email = String(form.get("email") ?? "");
      const password = String(form.get("password") ?? "");
      const rawNext = String(form.get("next") ?? "/");
      // Only a path on this site: never an open redirect.
      const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
      const auth = env.AUTH_STORE.get(env.AUTH_STORE.idFromName("auth"));
      const internal = await auth.fetch(
        new Request(`${url.origin}/api/auth/sign-in/email`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: url.origin,
            ...(request.headers.get("cookie") ? { cookie: request.headers.get("cookie") as string } : {}),
          },
          body: JSON.stringify({ email, password }),
        }),
      );
      if (!internal.ok) {
        return new Response(signInHtml(), {
          status: 401,
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }
      const headers = new Headers({ location: next });
      for (const cookie of internal.headers.getSetCookie()) headers.append("set-cookie", cookie);
      return new Response(null, { status: 303, headers });
    }
    if (url.pathname === "/" && request.method === "GET") {
      return Response.redirect(`${url.origin}/sign-in`, 302);
    }

    // --- Public pages the directories require (step 40) ---
    if (url.pathname === "/privacy" && request.method === "GET") {
      return new Response(privacyHtml(), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (url.pathname === "/terms" && request.method === "GET") {
      return new Response(termsHtml(), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (url.pathname === "/support" && request.method === "GET") {
      return new Response(supportHtml(), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }

    // --- Billing (step 37): plans page, checkout, Stripe webhook ---
    // Payment happens on our own page, never inside a chat.
    if (url.pathname === "/plans" && request.method === "GET") {
      return new Response(plansPageHtml(`${url.origin}/plans`), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (url.pathname === "/plans/checkout" && request.method === "POST") {
      const billingSession = await sessionFromRequest(request, env);
      const billingCtx = billingSession
        ? await resolveTenant(billingSession, memberships)
        : null;
      if (!billingCtx) return json(401, { error: "Sign in required." });
      return handlePlansCheckout(billingCtx.companyId, url.origin, env);
    }
    if (url.pathname === "/webhooks/stripe" && request.method === "POST") {
      return handleStripeWebhook(request, env);
    }

    if (request.method === "POST" && url.pathname === "/webhook/close") {
      const secret = env.WEBHOOK_SECRET;
      if (!secret) return json(500, { error: "WEBHOOK_SECRET not configured" });
      const rawBody = await request.text();
      const signature =
        request.headers.get("x-signature") ??
        request.headers.get("x-webhook-signature");
      const result = await handleWebhook({
        secret,
        rawBody,
        signature,
        store: webhookEventStore(),
        workflows: env.MONTHLY_CLOSE,
      });
      if ("error" in result) return json(result.status, { error: result.error });
      return json(result.status, result.json);
    }

    // Review events: owner answers / accountant sign-off into the waiting Workflow.
    if (request.method === "POST" && url.pathname === "/webhook/review") {
      const secret = env.WEBHOOK_SECRET;
      if (!secret) return json(500, { error: "WEBHOOK_SECRET not configured" });
      const rawBody = await request.text();
      const signature =
        request.headers.get("x-signature") ??
        request.headers.get("x-webhook-signature");
      const { verifySignature } = await import("./webhook-signature");
      if (!verifySignature(rawBody, signature, secret)) {
        return json(401, { error: "invalid signature" });
      }
      let body: {
        companyId?: string;
        period?: string;
        type?: string;
        payload?: Record<string, unknown>;
      };
      try {
        body = JSON.parse(rawBody);
      } catch {
        return json(400, { error: "invalid json" });
      }
      if (!body.companyId || !body.period || !body.type || !body.payload) {
        return json(400, { error: "companyId, period, type and payload are required" });
      }
      // SEC-03: only the review event types the Workflow understands.
      const ALLOWED_REVIEW_EVENTS = new Set([
        "owner_answers",
        "accountant_sign_off",
        "owner_answer",
        "accountant_signoff",
      ]);
      if (!ALLOWED_REVIEW_EVENTS.has(body.type)) {
        return json(400, { error: "unknown review event type" });
      }
      if (
        body.payload.companyId !== body.companyId ||
        body.payload.period !== body.period
      ) {
        return json(403, { error: "tenant mismatch" });
      }
      const instanceId = processInstanceId(body.companyId, body.period);
      try {
        const instance = await env.MONTHLY_CLOSE.get(instanceId);
        let status = "unknown";
        if (typeof instance.status === "function") {
          const s = await instance.status();
          status = s?.status ?? "unknown";
        }
        if (typeof instance.sendEvent !== "function") {
          return json(404, {
            error: "workflow binding cannot deliver events",
            instanceId,
          });
        }
        await instance.sendEvent({ type: body.type, payload: body.payload });
        return json(200, {
          accepted: true,
          instanceId,
          type: body.type,
          status,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return json(404, {
          error: "failed to deliver review event",
          instanceId,
          detail: message,
        });
      }
    }


    if (url.pathname === "/api/runtime/run" && request.method === "POST") {
      const { handleRuntimeRun } = await import("./live-runtime");
      const res = await handleRuntimeRun(request, env as unknown as Record<string, string | undefined>);
      if (res) return res;
    }
    if (request.method === "GET" && url.pathname === "/healthz") {
      return json(200, { ok: true });
    }

    // Approval-link page (step 22): same review bundle as the MCP App face.
    // A valid signed token injects __LEDGER_REVIEW_PAYLOAD__; the static
    // shell never holds customer data. Actions still go through /api/v1
    // with a signed-in session (openApprovalForSession).
    if (request.method === "GET" && url.pathname.startsWith("/approval")) {
      const { REVIEW_BUNDLE_HTML } = await import("./screens/review-bundle");
      const { approvalPageHtml, tokenFromApprovalUrl } = await import(
        "./screens/approval-page"
      );
      const result = await approvalPageHtml({
        bundleHtml: REVIEW_BUNDLE_HTML,
        tokenEncoded: tokenFromApprovalUrl(url),
        secret: env.WEBHOOK_SECRET ?? "",
      });
      return new Response(result.html, {
        status: result.status,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "content-security-policy":
            "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
        },
      });
    }

    return json(404, { error: "not found" });
  },

  async scheduled(controller: ScheduledController, env: Env): Promise<void> {
    const now = new Date();
    const { liveStopService, ensureStopStore } = await import("./live-bricks");
    await ensureStopStore(env as unknown as Record<string, unknown>);
    const isStopped = (companyId: string, workerId = "bills-worker") =>
      liveStopService.isStopped(companyId, workerId);
    // Weekly metrics brief (step 42, Monday 07:00): built, stored and delivered
    // without me. Missing numbers are named as missing, never guessed.
    if (controller.cron === "0 7 * * 1") {
      if (env.BRIEF_STORE) {
        const briefs = new BriefClient(env.BRIEF_STORE);
        const previous = await briefs.latest();
        const companies = parseCompanies(env.CLOSE_COMPANIES);
        const paying = companies.filter((c) => {
          const plan = planFor(c.companyId);
          return plan.plan !== "none" && plan.status === "active";
        }).length;
        // Shops closed on time, from persisted usage rows (definition in
        // src/brief/index.ts, set before any close ran through this path).
        // Every other missing number keeps its named reason - never a guess.
        const missing: Record<string, string> = {
          "open exceptions": "computed from transactions above threshold through the door; the cron has no per-company session, so this needs its own slice",
          "cost per close (USD)": "usage rows now persist, but model costs are not metered on the tool path - a computed cost would read 0.00 and mislead",
          "new customers from the channel": "the outreach store counts batches, not won customers yet",
        };
        let closedOnTime: number | null = null;
        if (env.NEON_DATABASE_URL) {
          try {
            const monday = mondayOf(now);
            const weekEnd = new Date(Date.parse(`${monday}T00:00:00Z`) + 7 * 24 * 60 * 60 * 1000)
              .toISOString()
              .slice(0, 10);
            const rows = await new NeonUsageStore(neonHttpQuery(env.NEON_DATABASE_URL)).listBetween(
              `${monday}T00:00:00.000Z`,
              `${weekEnd}T00:00:00.000Z`,
            );
            closedOnTime = closedOnTimeFromRows(rows, monday);
          } catch {
            closedOnTime = null;
            missing["shops closed on time"] = "the usage table could not be read this week (query failed)";
          }
        } else {
          missing["shops closed on time"] =
            "NEON_DATABASE_URL is not on this worker - usage rows are in memory until the production cutover";
        }
        if (env.NEON_DATABASE_URL) {
          // Privacy placeholder mapping: keep it no longer than the chosen 7 days.
          try {
            await deleteExpiredPlaceholders(neonHttpQuery(env.NEON_DATABASE_URL));
          } catch {
            // A failed cleanup retries on the next cron; it never blocks the brief.
          }
        }
        const brief = buildBrief(
          {
            week: mondayOf(now),
            shopsClosedOnTime: closedOnTime,
            openExceptions: null,
            costPerCloseUsd: null,
            newCustomersFromChannel: null,
            payingCustomers: paying,
          },
          previous?.numbers ?? null,
          missing,
        );
        await briefs.record(brief);
        const delivered = await deliverWhatsApp(env, brief.text);
        console.log(
          "weekly brief",
          brief.week,
          delivered ? "delivered" : "stored (delivery not configured)",
        );
      }
      return;
    }
    // Weekly outreach draft (step 41, Monday 08:00): drafts only, never sends;
    // the founder approves the batch before anything goes out.
    if (controller.cron === "0 8 * * 1") {
      const stopped = parseCompanies(env.CLOSE_COMPANIES).filter((c) => isStopped(c.companyId, "outreach-worker"));
      if (stopped.length > 0) {
        for (const c of stopped) {
          await liveStopService.intakeWake({ id: `cron:outreach:${c.companyId}:${now.toISOString().slice(0, 10)}`, companyId: c.companyId, workerId: "outreach-worker", kind: "schedule", at: now.toISOString(), summary: "weekly outreach draft (held by stop switch)" });
        }
        console.log("outreach cron held (stop switch)", stopped.map((c) => c.companyId).join(","));
        return;
      }
      if (env.OUTREACH_STORE) {
        const outreach = new OutreachClient(env.OUTREACH_STORE);
        const batch = await outreach.draft(now.toISOString().slice(0, 10));
        console.log(
          "outreach cron",
          batch
            ? `batch ${batch.id}: ${batch.messages.length} drafts waiting for approval`
            : "nothing due",
        );
      }
      return;
    }
    // Weekly dream (step 43, Monday 09:00): one Dream workflow per company
    // from config. It proposes candidates and gates them; it never writes
    // memory â€” the expert approves that, separately.
    if (controller.cron === "0 9 * * 1") {
      if (!env.DREAM) return;
      const companiesAll = parseCompanies(env.CLOSE_COMPANIES);
      for (const c of companiesAll.filter((c) => isStopped(c.companyId, "bills-worker"))) {
        await liveStopService.intakeWake({ id: `cron:dream:${c.companyId}:${now.toISOString().slice(0, 10)}`, companyId: c.companyId, workerId: "bills-worker", kind: "schedule", at: now.toISOString(), summary: "weekly dream (held by stop switch)" });
        console.log("dream cron held (stop switch)", c.companyId);
      }
      const companies = companiesAll.filter((c) => !isStopped(c.companyId, "bills-worker"));
      const day = now.toISOString().slice(0, 10).replace(/-/g, "");
      let started = 0;
      for (const c of companies) {
        try {
          await env.DREAM.create({
            id: `dream_${c.companyId}_${day}`,
            params: { companyId: c.companyId },
          });
          started += 1;
        } catch (err) {
          // Console only: company id from config, message has no record contents.
          console.log(
            "dream cron",
            c.companyId,
            err instanceof Error ? err.message : String(err),
          );
        }
      }
      console.log("dream cron", day, "started", started, "of", companies.length);
      return;
    }
    if (controller.cron === "0 3 * * *") {
      // Nightly sandbox reset (step 47): tomorrow's prospect starts clean.
      const cleared = sandboxFarm().resetAll();
      console.log("sandbox cron", "reset", cleared);
      return;
    }
    if (!isFirstWorkingDayOfMonth(now)) return;
    const companies = parseCompanies(env.CLOSE_COMPANIES);
    if (companies.length === 0) return;
    // Paid check before a process start (step 37): a company without an
    // active plan is skipped, reads are unaffected.
    const allowed: typeof companies = [];
    for (const c of companies) {
      if (isStopped(c.companyId, "bills-worker")) {
        console.log("monthly-close cron held (stop switch)", c.companyId);
        await liveStopService.intakeWake({ id: `cron:monthly-close:${c.companyId}:${periodFor(now)}`, companyId: c.companyId, workerId: "bills-worker", kind: "schedule", at: now.toISOString(), summary: `monthly close ${periodFor(now)} (held by stop switch)` });
        continue;
      }
      const check = checkPaid(planFor(c.companyId), "start_work", env.PLANS_URL ?? DEFAULT_PLANS_URL);
      if (!check.allowed) {
        console.log("monthly-close cron skipped (plan)", c.companyId);
        continue;
      }
      allowed.push(c);
    }
    if (allowed.length === 0) return;
    const result = await runScheduledCloses({
      now,
      companies: allowed,
      workflows: env.MONTHLY_CLOSE,
    });
    // Console only: no customer data in logs beyond company ids from config.
    console.log(
      "monthly-close cron",
      periodFor(now),
      "started",
      result.started.length,
      "skipped",
      result.skipped.length,
    );
  },

  // The queue intake (step 6): dedupe and the lease run before anything
  // else. A throw leaves the batch unacked, and the retry after the lease
  // expires finishes the work once instead of doing it twice.
  async queue(batch: MessageBatch<QueueMessage | any>, env?: Env): Promise<void> {
    const envRecord = (env ?? {}) as unknown as Record<string, unknown>;
    const { ensureStopStore, liveStopService, authorizeLiveHandoff, resolveVerifiedHandoffOrg } = await import("./live-bricks");
    await ensureStopStore(envRecord);
    for (const message of batch.messages) {
      const body: any = message.body;
      // Step 16-20: handoff queue messages routed with durable store, real authorization, verified tenant, and stop switch.
      if (body && body.version === "handoff.v1" && body.handoffId && body.toWorker) {
        const { handleHandoffQueueBatch } = await import("./handoffs/queue-consumer");
        const { handoffStoresFor, executeRealHandoff } = await import("./durable-brick-stores");
        const claimedOrg = typeof body.tenant?.orgId === "string" ? body.tenant.orgId : "global";
        const { store, tasks } = await handoffStoresFor(envRecord, claimedOrg);
        const existingTask = body.taskId ? await tasks.get(String(body.taskId)) : null;
        await handleHandoffQueueBatch({ messages: [message as any] }, {
          store, tasks,
          authorize: (h) => authorizeLiveHandoff(h, envRecord),
          expectedOrgId: (orgId) => resolveVerifiedHandoffOrg(orgId, existingTask?.orgId),
          currentRevision: async (taskId) => (await tasks.get(taskId))?.recordRevision ?? null,
          execute: (h) => executeRealHandoff(h, tasks),
          deadLetterAfter: 3,
        });
        continue;
      }
      // Step 20: check global stop switch before processing any queued source event.
      const qOrg = typeof body?.orgId === "string" ? body.orgId : "org:sunrise-bakery";
      const wakeCheck = await liveStopService.intakeWake({
        id: String(body?.eventId ?? message.id ?? "queue-evt"),
        companyId: qOrg,
        workerId: "bills-worker",
        kind: "event",
        at: new Date().toISOString(),
        summary: `queue event ${String(body?.kind ?? "unknown")}`,
      });
      if (!wakeCheck.accepted) {
        continue;
      }
      await processQueueMessage(
        {
          lease: sourceLease,
          records: sourceRecords,
          actionKeys: sourceActionKeys,
          notify: ({ orgId, sourceEventId }) => console.log("notify", orgId, sourceEventId),
          report: ({ orgId, message: text, day }) => console.warn("report", day, orgId, text),
        },
        message.body as QueueMessage,
        new Date().toISOString(),
      );
    }
  },
};



