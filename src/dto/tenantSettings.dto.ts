import { z } from "zod";

export const updateReissueFeeSchema = z.object({
  cardReissueFee: z.number().min(0, { message: "Fee cannot be negative" }),
});
export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

export const updateTenantProfileSchema = z.object({
  name: z.string().min(2).optional(),
  gstin: z.string().max(20).nullable().optional(),
  gstRate: z.number().min(0).max(100).optional(),
  logoUrl: z.string().url().nullable().optional(),
  supportPhone: z.string().max(20).nullable().optional(),
  supportEmail: z.string().email().nullable().optional(),
  // NEW - Branding
  tagline: z.string().max(200).nullable().optional(),
  primaryColor: z.string().max(20).nullable().optional(),
});
export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;
