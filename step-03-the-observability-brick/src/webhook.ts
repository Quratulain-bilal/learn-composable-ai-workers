import { verifySignature } from "./webhook-signature";
import { Outbox, MemoryEventStore, type DomainEvent, type EventStore } from "./outbox";
import { processInstanceId, closeProcessId } from "./process-id";
import {
  startOnce,
  type WorkflowStarter,
  type WorkflowInstanceRef,
} from "./start-once";
import { assertRole, RoleDenied } from "./tenant";

/**
 * Signed web-event endpoint (step 19).
 * HMAC over the raw body; bad signature → 401; each eventId accepted once;
 * tenant must match the process id before anything is stored or started.
 * Step 20: when a session role is supplied, it must be allowed to start_close.
 */

export type WebhookBody = {
  companyId?: string;
  period?: string;
  eventId?: string;
  kind?: string;
  body?: Record<string, unknown>;
};

export type WebhookResult =
  | { status: number; json: Record<string, unknown> }
  | { status: number; error: string };

/** Shared in-memory store for local/dev; Neon outbox table lands in step 20. */
const defaultStore = new MemoryEventStore();

export function webhookEventStore(): EventStore {
  return defaultStore;
}

export function buildWorkflowStarter(binding: {
  create: (options: { id: string; params?: unknown }) => Promise<{ id: string; status?: string }>;
  get: (id: string) => Promise<{ id: string; status?: unknown }>;
}): WorkflowStarter {
  return {
    create: async (id, params) => {
      const inst = await binding.create({ id, params });
      return {
        id: inst.id,
        status: "running" as const,
      };
    },
    get: async (id) => {
      const inst = await binding.get(id);
      const raw = inst.status;
      const status =
        typeof raw === "string"
          ? raw
          : "running";
      return {
        id: inst.id,
        status: status as WorkflowInstanceRef["status"],
      };
    },
  };
}

export interface HandleWebhookOptions {
  secret: string;
  rawBody: string;
  signature: string | undefined | null;
  store?: EventStore;
  /**
   * Step 20: when present, checked against the role contract before the
   * Workflow is started. Cron/system callers omit this (config is authority).
   */
  actorRole?: "viewer" | "reviewer" | "owner";
  workflows?: {
    create: (options: { id: string; params?: unknown }) => Promise<{ id: string; status?: string }>;
    get: (id: string) => Promise<{ id: string; status?: unknown }>;
  };
}

export async function handleWebhook(
  opts: HandleWebhookOptions,
): Promise<WebhookResult> {
  if (!verifySignature(opts.rawBody, opts.signature, opts.secret)) {
    return { status: 401, error: "invalid signature" };
  }

  if (opts.actorRole) {
    try {
      assertRole(opts.actorRole, "start_close");
    } catch (err) {
      if (err instanceof RoleDenied) {
        return { status: 403, error: err.message };
      }
      throw err;
    }
  }

  let parsed: WebhookBody;
  try {
    parsed = JSON.parse(opts.rawBody) as WebhookBody;
  } catch {
    return { status: 400, error: "invalid json" };
  }

  const { companyId, period, eventId, kind } = parsed;
  if (!companyId || !period || !eventId || !kind) {
    return { status: 400, error: "companyId, period, eventId and kind are required" };
  }

  const processId = closeProcessId(companyId, period);
  const instanceId = processInstanceId(companyId, period);
  const store = opts.store ?? defaultStore;

  const event: DomainEvent = {
    eventId,
    processId,
    kind,
    companyId,
    body: parsed.body ?? {},
  };

  const outbox = new Outbox(store);
  const sent = await outbox.send(event);
  if (!sent.accepted) {
    if (sent.reason === "tenant_mismatch") {
      return { status: 403, error: "tenant mismatch" };
    }
    // Duplicate: already accepted — idempotent success, not an error.
    return {
      status: 200,
      json: { accepted: false, reason: "duplicate", eventId },
    };
  }

  // Side effect only after the event is accepted (outbox pattern).
  if (opts.workflows) {
    const starter = buildWorkflowStarter(opts.workflows);
    const started = await startOnce(starter, instanceId, { companyId, period });
    return {
      status: 200,
      json: {
        accepted: true,
        eventId,
        processId,
        instanceId: started.instance.id,
        created: started.created,
      },
    };
  }

  return { status: 200, json: { accepted: true, eventId, processId } };
}
