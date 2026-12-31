import { z } from "zod";
export const Rung = z.enum(["observe","recommend","draft","execute_with_approval","execute"]);
export type Rung = z.infer<typeof Rung>;
export const RUNG_ORDER: Record<Rung, number> = { observe:0, recommend:1, draft:2, execute_with_approval:3, execute:4 };
export function minRung(a:Rung,b:Rung):Rung { return RUNG_ORDER[a] <= RUNG_ORDER[b] ? a : b; }
export function maxRung(a:Rung,b:Rung):Rung { return RUNG_ORDER[a] >= RUNG_ORDER[b] ? a : b; }
export const LedgerEntry = z.object({
  companyId: z.string().regex(/^org:/),
  workerId: z.string().min(1),
  dutyId: z.string().min(1),
  actionType: z.string().min(1),
  rung: Rung,
  ceiling: Rung,
  grantedBy: z.string().min(1),
  evidence: z.array(z.string().min(1)).min(1),
  updatedAt: z.string().min(1),
});
export type LedgerEntry = z.infer<typeof LedgerEntry>;
export const AutonomyLedger = z.object({ version: z.literal("autonomy-ledger.v1"), entries: z.array(LedgerEntry) });
export type AutonomyLedger = z.infer<typeof AutonomyLedger>;
export function rungAllows(rung:Rung, action:"observe"|"recommend"|"draft"|"execute"):boolean {
  if (action==="observe") return true;
  if (action==="recommend") return RUNG_ORDER[rung] >= 1;
  if (action==="draft") return RUNG_ORDER[rung] >= 2;
  if (action==="execute") return RUNG_ORDER[rung] >= 4;
  return false;
}
