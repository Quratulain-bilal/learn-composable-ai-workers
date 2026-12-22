import { createDoor, type Control, type SqlQuery } from "../dsor";
import type { DsorDoor } from "../dsor/door";
import { isLoadCompany } from "./load-seed";

/**
 * Which door serves which company (step 35), decided by the company's
 * settings - never by the model, a tool argument or a document. A load
 * company gets the Neon adapter over the real `SqlQuery`; every other
 * company keeps the fake door the live product has always used, so nothing
 * about the live path changes.
 *
 * One door per company, built once per isolate: the door holds no company
 * state, only the adapter and the KSoR controls it runs every command
 * through.
 */

export interface DoorPickerOptions {
  /** The door every company keeps unless its settings say otherwise. */
  fallback: DsorDoor;
  /** The real Neon query; without it nobody can be served by the adapter. */
  query?: SqlQuery;
  /** False outside the load-test deployment: the Neon door stays off. */
  neonForLoadCompanies: boolean;
  controls?: Control[];
}

export function createDoorPicker(
  options: DoorPickerOptions,
): (companyId: string) => DsorDoor {
  const doors = new Map<string, DsorDoor>();
  return (companyId: string): DsorDoor => {
    if (!options.query || !options.neonForLoadCompanies || !isLoadCompany(companyId)) {
      return options.fallback;
    }
    let door = doors.get(companyId);
    if (!door) {
      door = createDoor({
        settings: { dsorAdapter: "native-neon" },
        query: options.query,
        controls: options.controls,
      });
      doors.set(companyId, door);
    }
    return door;
  };
}
