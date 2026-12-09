// import { z } from "zod";

// export const updateLocationReceiptSettingsSchema = z.object({
//   phone: z.string().max(20).nullable().optional(),
//   gstin: z.string().max(20).nullable().optional(),
//   receiptFooterText: z.string().max(200).nullable().optional(),
//   receiptTermsText: z.string().max(300).nullable().optional(),
//   paperWidthMm: z.number().int().min(40).max(120).optional(),
//   // NEW - branch identity code (e.g. "JAL"). Persistence restricted to
//   // tenant_super_admin at the service level, same pattern as reissue
//   // fee - this stays in the shared schema since GET/PATCH share it,
//   // but store managers submitting this field simply won't have it applied.
//   branchCode: z.string().max(10).nullable().optional(),
// });
// export type UpdateLocationReceiptSettingsDTO = z.infer<
//   typeof updateLocationReceiptSettingsSchema
// >;

import { z } from "zod";

export const updateLocationReceiptSettingsSchema = z.object({
  phone: z.string().max(20).nullable().optional(),
  gstin: z.string().max(20).nullable().optional(),
  receiptFooterText: z.string().max(200).nullable().optional(),
  receiptTermsText: z.string().max(300).nullable().optional(),
  paperWidthMm: z.number().int().min(40).max(120).optional(),
  // NEW - branch identity code (e.g. "JAL"). Persistence restricted to
  // tenant_super_admin at the service level, same pattern as reissue
  // fee - this stays in the shared schema since GET/PATCH share it,
  // but store managers submitting this field simply won't have it applied.
  branchCode: z.string().max(10).nullable().optional(),
});
export type UpdateLocationReceiptSettingsDTO = z.infer<
  typeof updateLocationReceiptSettingsSchema
>;

// Per-branch default soft-play time. null = "no branch default" (back to the
// reader's own setting, else 60 minutes).
export const SOFT_PLAY_MIN_MINUTES = 5;
export const SOFT_PLAY_MAX_MINUTES = 480;
export const updateSoftPlayDefaultSchema = z.object({
  minutes: z
    .number({ invalid_type_error: "Enter the soft play time in minutes" })
    .int("Soft play time must be a whole number of minutes")
    .min(SOFT_PLAY_MIN_MINUTES, `At least ${SOFT_PLAY_MIN_MINUTES} minutes`)
    .max(SOFT_PLAY_MAX_MINUTES, `At most ${SOFT_PLAY_MAX_MINUTES} minutes`)
    .nullable(),
});
export type UpdateSoftPlayDefaultDTO = z.infer<
  typeof updateSoftPlayDefaultSchema
>;
