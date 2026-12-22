import { z } from "zod";

/**
 * A standing duty is the owner's instruction, kept as data: a Zod-checked
 * record with a version. The tenant comes from identity, never from input.
 */

export const DutyStatus = z.enum(["draft", "proposed", "active", "paused", "cancelled"]);
export type DutyStatus = z.infer<typeof DutyStatus>;

export const DutyLevel = z.int().min(0).max(5);

export const DutyScope = z.strictObject({
  sources: z.array(z.string().min(1)),
  suppliers: z.array(z.string().min(1)),
  /** The most this duty may touch, in minor units; absent means no cap. */
  maxAmountMinor: z.int().nonnegative().optional(),
  actions: z.array(z.enum(["read", "draft", "prepare", "send", "pay"])),
});
export type DutyScope = z.infer<typeof DutyScope>;

export const ClockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "expected HH:MM");

export const QuietHours = z.strictObject({
  start: ClockTime,
  end: ClockTime,
});
export type QuietHours = z.infer<typeof QuietHours>;

/**
 * The authority envelope: what the worker may do without asking. Only this
 * envelope is compared for tightening; the payroll rule and the urgent-alert
 * bypass are protected in src/money/, not fields here.
 */
export const AuthorityEnvelope = z.strictObject({
  /** Action IDs that need the owner's approval first. */
  approvals: z.array(z.string().min(1)),
  /** Payments below this amount need no approval; 0 asks for everything. */
  autoApproveBelowMinor: z.int().nonnegative(),
  quietHours: QuietHours,
  stopConditions: z.array(z.string().min(1)),
  targetLevel: DutyLevel,
});
export type AuthorityEnvelope = z.infer<typeof AuthorityEnvelope>;

export const DutyRecord = z.strictObject({
  orgId: z.string().startsWith("org:"),
  dutyId: z.string().min(1),
  name: z.string().min(1),
  version: z.int().positive(),
  status: DutyStatus,
  ownerId: z.string().min(1),
  scope: DutyScope,
  schedule: z.array(z.string().min(1)),
  events: z.array(z.string().min(1)),
  deadline: z.string().optional(),
  envelope: AuthorityEnvelope,
  proposedBy: z.enum(["owner", "worker", "accountant"]).optional(),
  evidence: z.array(z.string()).default([]),
  /** A declined proposal is not raised again before this date. */
  declinedUntil: z.string().optional(),
  /** Instructions that mapped to no field; shown, never applied by the model. */
  unresolved: z.array(z.string()).default([]),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});
export type DutyRecord = z.infer<typeof DutyRecord>;

export const DutyActor = z.strictObject({
  orgId: z.string().startsWith("org:"),
  userId: z.string().min(1),
  role: z.enum(["owner", "accountant", "viewer"]),
  /** True only for a verified sign-in or verified owner reply, never a chat body. */
  verified: z.literal(true),
});
export type DutyActor = z.infer<typeof DutyActor>;

export const DutyField = z.enum([
  "name",
  "scope.sources",
  "scope.suppliers",
  "scope.maxAmountMinor",
  "scope.actions",
  "schedule",
  "events",
  "deadline",
  "envelope.approvals",
  "envelope.autoApproveBelowMinor",
  "envelope.quietHours",
  "envelope.stopConditions",
  "envelope.targetLevel",
]);
export type DutyField = z.infer<typeof DutyField>;

export const DutyChange = z.strictObject({
  field: DutyField,
  value: z.unknown(),
});
export type DutyChange = z.infer<typeof DutyChange>;

/** What a model may return: a structured change plus text it could not map. */
export const DutyProposal = z.strictObject({
  changes: z.array(DutyChange),
  unmapped: z.array(z.string()).default([]),
});
export type DutyProposal = z.infer<typeof DutyProposal>;

/** The accountant's ceiling for loosening. The accountant proposes, never applies. */
export const LooseningCeiling = z.strictObject({
  orgId: z.string().startsWith("org:"),
  dutyId: z.string().min(1),
  /** The owner may raise auto-approval up to this amount on her own. */
  autoApproveCeilingMinor: z.int().nonnegative(),
  /** Above the ceiling, the accountant endorsed up to this amount. */
  endorsedAboveMinor: z.int().nonnegative().optional(),
  setBy: z.string().min(1),
  updatedAt: z.string().min(1),
});
export type LooseningCeiling = z.infer<typeof LooseningCeiling>;

export const DutyEvent = z.strictObject({
  eventId: z.string().min(1),
  sourceId: z.string().min(1),
  kind: z.enum(["supplier-question", "invoice", "bank-row", "other"]),
  at: z.string().min(1),
  supplier: z.string().optional(),
  answered: z.boolean().optional(),
  amountMinor: z.int().optional(),
  dueDate: z.string().optional(),
  subject: z.string().optional(),
});
export type DutyEvent = z.infer<typeof DutyEvent>;

export function assertOrg(orgId: string): void {
  if (!orgId.startsWith("org:") || orgId.length <= 4) {
    throw new Error("the tenant must come from identity, as org:<id>");
  }
}
