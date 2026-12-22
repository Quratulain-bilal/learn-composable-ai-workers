/**
 * The inbox's actions (step 8): what Nadia can do from an item. Each one
 * calls the same duties code as everywhere else - the inbox is a view, not a
 * second path - and a click acts as the person who clicked, in their company.
 */
import { changeDuty, pauseDuty } from "../duties/operations.ts";
import type { DutyStore } from "../duties/store.ts";
import type { DutyActor, DutyRecord as Duty } from "../duties/types.ts";

/** Pause the duty from its item: the next event then opens no task. */
export function pauseFromInbox(input: {
  actor: DutyActor;
  duty: Duty;
  store: DutyStore;
  at: string;
}) {
  return pauseDuty({
    duty: input.duty,
    actor: input.actor,
    store: input.store,
    at: input.at,
  });
}

/** Disconnect one source from the item: the duty is narrowed to the rest. */
export function disconnectSourceFromInbox(input: {
  actor: DutyActor;
  duty: Duty;
  source: string;
  store: DutyStore;
  at: string;
}) {
  if (!input.duty.scope.sources.includes(input.source)) {
    throw new Error("the duty does not use that source");
  }
  return changeDuty({
    current: input.duty,
    proposal: {
      changes: [
        {
          field: "scope.sources",
          value: input.duty.scope.sources.filter((s) => s !== input.source),
        },
      ],
      unmapped: [],
    },
    actor: input.actor,
    store: input.store,
    at: input.at,
  });
}

/** Narrow the duty's suppliers from the item. */
export function narrowSuppliersFromInbox(input: {
  actor: DutyActor;
  duty: Duty;
  suppliers: readonly string[];
  store: DutyStore;
  at: string;
}) {
  const allowed = new Set(input.duty.scope.suppliers);
  for (const supplier of input.suppliers) {
    if (!allowed.has(supplier)) throw new Error(`the duty does not serve ${supplier}`);
  }
  const narrowed = input.duty.scope.suppliers.filter((s) => input.suppliers.includes(s));
  if (narrowed.length === 0) throw new Error("narrowing to nothing is a pause, not a narrow");
  return changeDuty({
    current: input.duty,
    proposal: {
      changes: [{ field: "scope.suppliers", value: narrowed }],
      unmapped: [],
    },
    actor: input.actor,
    store: input.store,
    at: input.at,
  });
}
