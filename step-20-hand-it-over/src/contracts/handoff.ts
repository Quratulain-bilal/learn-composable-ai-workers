import { z } from "zod";
import { TenantEnvelope } from "./tenant-envelope";

export const HANDOFF_VERSION = "handoff.v1";

export const HandoffKind = z.enum([
  "close.update_from_bills",
  "close.review_request",
  "close.note_for_imran",
]);
export type HandoffKind = z.infer<typeof HandoffKind>;

export const HandoffStatus = z.enum([
  "queued",
  "accepted",
  "refused",
  "completed",
  "timed_out",
  "dead_lettered",
]);
export type HandoffStatus = z.infer<typeof HandoffStatus>;

export const Handoff = z.object({
  version: z.literal(HANDOFF_VERSION),
  handoffId: z.string().min(1),
  tenant: TenantEnvelope,
  fromWorker: z.string().min(1),
  toWorker: z.string().min(1),
  kind: HandoffKind,
  taskId: z.string().min(1),
  caseId: z.string().min(1).optional(),
  recordRevision: z.string().min(1),
  input: z.record(z.string(), z.unknown()),
  expectedResult: z.string().min(1),
  deadlineAt: z.string().datetime({ offset: true }),
  hopCount: z.number().int().min(0),
  maxHops: z.number().int().min(1).default(3),
  traceparent: z.string().min(1),
  sentAt: z.string().datetime({ offset: true }),
});
export type Handoff = z.infer<typeof Handoff>;

export const HandoffResult = z.object({
  version: z.literal(HANDOFF_VERSION),
  handoffId: z.string().min(1),
  tenant: TenantEnvelope,
  fromWorker: z.string().min(1),
  toWorker: z.string().min(1),
  taskId: z.string().min(1),
  status: z.enum(["completed"]),
  result: z.record(z.string(), z.unknown()),
  traceparent: z.string().min(1),
  completedAt: z.string().datetime({ offset: true }),
});
export type HandoffResult = z.infer<typeof HandoffResult>;

export const HandoffRefusalReason = z.enum([
  "unauthorized",
  "stale_revision",
  "duplicate",
  "unknown_worker",
  "stopped_worker",
  "cross_tenant",
  "invalid_envelope",
  "timeout",
  "hop_limit",
  "budget_exceeded",
  "bad_request",
]);
export type HandoffRefusalReason = z.infer<typeof HandoffRefusalReason>;

export const HandoffRefusal = z.object({
  version: z.literal(HANDOFF_VERSION),
  handoffId: z.string().min(1),
  tenant: TenantEnvelope,
  fromWorker: z.string().min(1),
  toWorker: z.string().min(1),
  taskId: z.string().min(1),
  status: z.enum(["refused"]),
  reason: HandoffRefusalReason,
  detail: z.string().optional(),
  currentRevision: z.string().optional(),
  traceparent: z.string().min(1),
  refusedAt: z.string().datetime({ offset: true }),
});
export type HandoffRefusal = z.infer<typeof HandoffRefusal>;

export type HandoffOutcome = HandoffResult | HandoffRefusal;

export function parseHandoff(input: unknown) {
  return Handoff.safeParse(input);
}
export function parseHandoffOutcome(input: unknown) {
  const r = HandoffResult.safeParse(input);
  if (r.success) return r;
  return HandoffRefusal.safeParse(input);
}
