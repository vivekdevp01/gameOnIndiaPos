import { z } from "zod";

const tender = z.enum(["CASH", "CARD", "UPI"]);

export const ensureSalesAccountSchema = z.object({
  locationId: z.string({ message: "locationId is required" }).uuid(),
});
export type EnsureSalesAccountDTO = z.infer<typeof ensureSalesAccountSchema>;

export const createQuickSaleSchema = z
  .object({
    locationId: z.string({ message: "locationId is required" }).uuid(),
    amount: z
      .number({ message: "amount must be a number" })
      .positive("Amount must be more than 0")
      .max(1000000, "Amount looks too large - please check"),
    paymentMode: tender.optional(),
    splits: z
      .array(z.object({ paymentMode: tender, amount: z.number().positive() }))
      .min(2, { message: "A split payment needs at least 2 tenders" })
      .optional(),
    // sent once per screen-load by the phone, so a double tap / retry on bad
    // network can never ring the same sale twice
    clientRequestId: z.string().min(8).max(100).optional(),
  })
  .refine((d) => d.paymentMode || d.splits, {
    message: "Choose how the customer paid",
  });
export type CreateQuickSaleDTO = z.infer<typeof createQuickSaleSchema>;
