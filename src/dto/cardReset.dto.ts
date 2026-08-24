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

// NEW - deliberately a separate schema from resetCardSchema even
// though the shape overlaps. This backs recycleLostCard, not
// resetCard: a different action for a different situation (the
// customer already has a working replacement card and stays
// untouched - only the old, now-dead card gets wiped for reuse).
// Keeping it as its own schema means there's no reason field here at
// all - the service hardcodes "card_recycled_after_reissue" for this
// specific action, so there's nothing to accidentally set wrong.
export const recycleLostCardSchema = z.object({
  remarks: z.string().optional(),
  forceZeroBalance: z.boolean().optional(),
});
export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// NEW - backs archiveCard, the soft-delete action for a card that's
// already been recycled and is sitting unassigned with no further
// use. Just needs a reason on record for why it was archived.
export const archiveCardSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
});
export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;
