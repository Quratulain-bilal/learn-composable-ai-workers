import { z } from "zod";

export const DataClass = z.enum(["public","customer-financial","personal","secret","supplier-invoice-status","payment-date","bank-details","other-supplier","balance"]);
export type DataClass = z.infer<typeof DataClass>;

export const PartnerSkill = z.object({
  id: z.string().min(1),
  direction: z.enum(["inbound","outbound"]),
  description: z.string().min(1),
});
export type PartnerSkill = z.infer<typeof PartnerSkill>;

export const PartnerContract = z.object({
  version: z.literal("partner.v1"),
  companyId: z.string().regex(/^org:/),
  partnerId: z.string().min(1),
  agentCardUrl: z.string().url(),
  allowedHosts: z.array(z.string().min(1)).min(1),
  signingKeys: z.array(z.string().min(1)).min(1),
  credentials: z.object({ type: z.enum(["bearer","mtls","api-key"]), secretRef: z.string().min(1) }),
  skills: z.array(PartnerSkill).min(1),
  allowedDataClasses: z.array(DataClass).min(1),
  forbiddenDataClasses: z.array(DataClass).default([]),
  rateLimitPerDay: z.number().int().positive().default(100),
  notes: z.string().optional(),
});
export type PartnerContract = z.infer<typeof PartnerContract>;

export function parsePartnerContract(input: unknown) {
  return PartnerContract.safeParse(input);
}
