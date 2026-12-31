import { z } from "zod";
export const MoneyMinor = z.number().int().nonnegative();
export const MandateKind = z.enum(["closed","open"]);
export const CommerceContract = z.object({
  version: z.literal("commerce.v1"),
  companyId: z.string().regex(/^org:/),
  currency: z.string().min(1),
  paySwitch: z.enum(["on","off"]).default("off"),
  providers: z.array(z.object({ name: z.string().min(1), mode: z.literal("test"), handler: z.string().min(1) })).min(1),
  protocol: z.object({ name: z.enum(["acp","ucp"]), version: z.string().min(1) }),
  caps: z.object({ perPaymentMinor: MoneyMinor, perPayeePerDayMinor: MoneyMinor, perDayMinor: MoneyMinor, balanceFloorMinor: MoneyMinor }),
  mandateRules: z.object({ closedRequiredAboveMinor: MoneyMinor, openMandateAllowed: z.boolean(), openMandateExpiryDaysMax: z.number().int().positive() }),
  allowedPayees: z.array(z.string().min(1)).min(1),
  refunds: z.literal("human_only"),
  bankDetailChanges: z.literal("human_only"),
});
export type CommerceContract = z.infer<typeof CommerceContract>;

export const Mandate = z.object({
  mandateId: z.string().min(1),
  kind: MandateKind,
  companyId: z.string().regex(/^org:/),
  signedBy: z.string().min(1),
  signedAt: z.string().min(1),
  expiresAt: z.string().min(1).optional(),
  recordRevision: z.string().min(1),
  paymentHash: z.string().min(1),
  payeeId: z.string().min(1),
  amountMinor: MoneyMinor,
  currency: z.string().min(1),
});
export type Mandate = z.infer<typeof Mandate>;
