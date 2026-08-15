import { z } from "zod";

export const createGstProfileSchema = z.object({
  label: z.string().min(1).max(100),
  legalName: z.string().min(1).max(200),
  // Real GSTINs are always exactly 15 characters: 2-digit state code +
  // 10-char PAN + entity code + "Z" + checksum. Enforcing exact length
  // catches typos without inventing an overly-strict regex that might
  // reject a genuinely valid GSTIN.
  gstin: z
    .string()
    .length(15)
    .transform((v) => v.toUpperCase()),
  address: z.string().max(2000).optional(),
  state: z.string().max(100).optional(),
  isDefault: z.boolean().optional(),
});
export type CreateGstProfileDTO = z.infer<typeof createGstProfileSchema>;

export const updateGstProfileSchema = createGstProfileSchema.partial();
export type UpdateGstProfileDTO = z.infer<typeof updateGstProfileSchema>;
