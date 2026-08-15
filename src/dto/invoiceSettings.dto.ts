import { z } from "zod";

export const updateInvoiceSettingsSchema = z.object({
  pan: z.string().max(20).nullable().optional(),
  businessAddress: z.string().max(2000).nullable().optional(),
  bankAccountName: z.string().max(150).nullable().optional(),
  bankAccountNumber: z.string().max(50).nullable().optional(),
  bankIfsc: z.string().max(20).nullable().optional(),
  bankAccountType: z.string().max(30).nullable().optional(),
  bankName: z.string().max(150).nullable().optional(),
});
export type UpdateInvoiceSettingsDTO = z.infer<
  typeof updateInvoiceSettingsSchema
>;
