import { DsorDoor, type Control } from "./door";
import type { LedgerPort, TenantContext } from "./port";
import { FakeLedgerAdapter } from "./adapters/fake";
import { NeonLedgerAdapter, type SqlQuery } from "./adapters/native-neon";

export * from "./port";
export { DsorDoor, type Control } from "./door";
export { FakeLedgerAdapter } from "./adapters/fake";
export { NeonLedgerAdapter, type SqlQuery } from "./adapters/native-neon";
export {
  importBankCsv,
  parseBankCsv,
  IMPORT_HEADER,
  type DuplicateCandidate,
  type ImportOptions,
  type ImportOutcome,
  type ImportParse,
} from "./import";

export type AdapterId = "native-neon" | "fake";

export interface CompanySettings {
  /** Which adapter serves this company. From settings, never from tool input. */
  dsorAdapter: AdapterId;
}

export interface CreateDoorOptions {
  settings: CompanySettings;
  /** Required for native-neon; ignored for fake. */
  query?: SqlQuery;
  controls?: Control[];
}

/**
 * Build the door for one company. The adapter comes from the company's
 * settings row — the model, the tool arguments and the document can never
 * choose it.
 */
export function createDoor(options: CreateDoorOptions): DsorDoor {
  const port: LedgerPort = buildPort(options);
  return new DsorDoor({ port, controls: options.controls });
}

function buildPort(options: CreateDoorOptions): LedgerPort {
  switch (options.settings.dsorAdapter) {
    case "fake":
      return new FakeLedgerAdapter();
    case "native-neon":
      if (!options.query) {
        throw new Error("native-neon adapter requires a query function");
      }
      return new NeonLedgerAdapter(options.query);
    default: {
      const never: never = options.settings.dsorAdapter;
      throw new Error(`Unknown adapter: ${String(never)}`);
    }
  }
}

/** Convenience: a test door on the fake adapter with a member registered.
 * Pass `hasMember` in the live product so the door re-checks authority in
 * the one membership store the tenant module uses, not a second copy. */
export function createFakeDoor(
  company: { companyId: string; userId: string; role: TenantContext["role"] },
  controls?: Control[],
  hasMember?: (companyId: string, userId: string) => Promise<boolean>,
): { door: DsorDoor; adapter: FakeLedgerAdapter } {
  const adapter = new FakeLedgerAdapter(hasMember);
  adapter.addMember(company.companyId, company.userId, company.role);
  const door = new DsorDoor({ port: adapter, controls });
  return { door, adapter };
}
