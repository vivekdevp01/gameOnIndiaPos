import { z } from "zod";

export const resetCardSchema = z.object({
  reason: z.enum(
    [
      "customer_relocated",
      "card_abandoned",
      "customer_lost_card_permanently",
      "other",
    ],
    {
      message: "reason is required",
    },
  ),
  remarks: z.string().optional(),
  forceZeroBalance: z.boolean().optional(),
});
export type ResetCardDTO = z.infer<typeof resetCardSchema>;

export const reverseTransactionSchema = z.object({
  reason: z.enum(
    [
      "wrong_package",
      "cashier_error",
      "customer_changed_mind",
      "duplicate_charge",
      "other",
    ],
    {
      message: "reason is required",
    },
  ),
  remarks: z.string().optional(),
});
export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;
