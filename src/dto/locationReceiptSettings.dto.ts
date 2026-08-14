import { z } from "zod";

export const updateLocationReceiptSettingsSchema = z.object({
  phone: z.string().max(20).nullable().optional(),
  gstin: z.string().max(20).nullable().optional(),
  receiptFooterText: z.string().max(200).nullable().optional(),
  receiptTermsText: z.string().max(300).nullable().optional(),
  paperWidthMm: z
    .number()
    .int()
    .refine((v) => v === 58 || v === 80, { message: "Must be 58 or 80" })
    .optional(),
  // NEW - branch identity code (e.g. "JAL"). Persistence restricted to
  // tenant_super_admin at the service level, same pattern as reissue
  // fee - this stays in the shared schema since GET/PATCH share it,
  // but store managers submitting this field simply won't have it applied.
  branchCode: z.string().max(10).nullable().optional(),
});
export type UpdateLocationReceiptSettingsDTO = z.infer<
  typeof updateLocationReceiptSettingsSchema
>;
