/**
 * The platform's workers as versioned definitions, with the role contract
 * each is held to. The policy in docs/platform-policy.md is the source; this
 * file turns it into data the control plane registers.
 */

import type { RoleContract } from "./contracts";
import type { WorkerDefinition, WorkerRegistry } from "./workers";

export interface WorkerWithContract {
  definition: WorkerDefinition;
  contract: RoleContract;
  /** Runs as our own company's tenant (step 46), not a customer's. */
  internal?: boolean;
}

/**
 * Our own company, as a tenant on our own platform (step 46). Its workers
 * get the same contracts and walls as a customer's, and their tenant context
 * is this company - never a customer's.
 */
export const INTERNAL_TENANT = {
  companyId: "ledgerdesk-internal",
  name: "Ledger Desk (our own company)",
} as const;

export const WORKER_DEFINITIONS: WorkerWithContract[] = [
  {
    definition: {
      id: "categorizer",
      instructions: "Suggest a bookkeeping category for a bank line from the expert's approved rules.",
      tools: ["suggest_category", "list_transactions"],
    },
    contract: {
      workerId: "categorizer",
      tools: ["suggest_category", "list_transactions"],
      processes: [],
      dataClasses: ["customer-financial"],
    },
  },
  {
    definition: {
      id: "close",
      instructions: "Run a shop's monthly close and post only after the reviewer approves.",
      tools: [
        "start_close",
        "get_close_status",
        "list_exceptions",
        "approve_close",
        "post_entries",
      ],
    },
    contract: {
      workerId: "close",
      tools: [
        "start_close",
        "get_close_status",
        "list_exceptions",
        "approve_close",
        "post_entries",
      ],
      processes: ["monthly-close"],
      dataClasses: ["customer-financial"],
    },
  },
  {
    definition: {
      id: "owner-questions",
      instructions: "Answer the owner's money questions exactly from the books, or say you cannot.",
      tools: ["ask_books", "list_transactions", "get_close_status"],
    },
    contract: {
      workerId: "owner-questions",
      tools: ["ask_books", "list_transactions", "get_close_status"],
      processes: [],
      dataClasses: ["customer-financial", "personal"],
    },
  },
  {
    // Step 46: our own operation 1 (docs/internal-workers.md).
    internal: true,
    definition: {
      id: "support-triage",
      instructions:
        "Read an incoming support question and answer it from the product documentation, or route it to the right person with the question attached. Never touch a shop's money.",
      tools: ["search_documents"],
    },
    contract: {
      workerId: "support-triage",
      tools: ["search_documents"],
      processes: [],
      dataClasses: ["public"],
    },
  },
  {
    // Step 46: our own operation 2 (docs/internal-workers.md).
    internal: true,
    definition: {
      id: "renewal-tracking",
      instructions:
        "List who renews next month, send the reminder, review the contract of success against the metrics, and escalate anything that changed.",
      tools: ["get_close_status", "show_dashboard", "request_approval"],
    },
    contract: {
      workerId: "renewal-tracking",
      tools: ["get_close_status", "show_dashboard", "request_approval"],
      processes: [],
      dataClasses: ["customer-financial"],
    },
  },
];

export function registerAll(registry: WorkerRegistry): void {
  for (const { definition } of WORKER_DEFINITIONS) {
    registry.register(definition);
  }
}

export function contractFor(workerId: string): RoleContract {
  const found = WORKER_DEFINITIONS.find((w) => w.definition.id === workerId);
  if (!found) throw new Error(`unknown worker: ${workerId}`);
  return found.contract;
}
