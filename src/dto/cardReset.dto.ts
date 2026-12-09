// // // // import { z } from "zod";

// // // // export const resetCardSchema = z.object({
// // // //   reason: z.enum(
// // // //     [
// // // //       "customer_relocated",
// // // //       "card_abandoned",
// // // //       "customer_lost_card_permanently",
// // // //       "other",
// // // //     ],
// // // //     {
// // // //       message: "reason is required",
// // // //     },
// // // //   ),
// // // //   remarks: z.string().optional(),
// // // //   forceZeroBalance: z.boolean().optional(),
// // // // });
// // // // export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// // // // export const reverseTransactionSchema = z.object({
// // // //   reason: z.enum(
// // // //     [
// // // //       "wrong_package",
// // // //       "cashier_error",
// // // //       "customer_changed_mind",
// // // //       "duplicate_charge",
// // // //       "other",
// // // //     ],
// // // //     {
// // // //       message: "reason is required",
// // // //     },
// // // //   ),
// // // //   remarks: z.string().optional(),
// // // // });
// // // // export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // // // // NEW - deliberately a separate schema from resetCardSchema even
// // // // // though the shape overlaps. This backs recycleLostCard, not
// // // // // resetCard: a different action for a different situation (the
// // // // // customer already has a working replacement card and stays
// // // // // untouched - only the old, now-dead card gets wiped for reuse).
// // // // // Keeping it as its own schema means there's no reason field here at
// // // // // all - the service hardcodes "card_recycled_after_reissue" for this
// // // // // specific action, so there's nothing to accidentally set wrong.
// // // // export const recycleLostCardSchema = z.object({
// // // //   remarks: z.string().optional(),
// // // //   forceZeroBalance: z.boolean().optional(),
// // // // });
// // // // export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // // // // NEW - backs archiveCard, the soft-delete action for a card that's
// // // // // already been recycled and is sitting unassigned with no further
// // // // // use. Just needs a reason on record for why it was archived.
// // // // export const archiveCardSchema = z.object({
// // // //   reason: z.string().min(1, "A reason is required"),
// // // // });
// // // // // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // // // // your other card-related DTOs).
// // // // // import { z } from "zod";

// // // // // Deliberately excludes MIXED (split payments) from what you can
// // // // // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // // // // simple, safe fix. Editing INTO a split payment would need real
// // // // // split amounts entered, which is a different, bigger action than
// // // // // "fix a typo" - not something to fold into this endpoint.
// // // // export const editPaymentModeSchema = z.object({
// // // //   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
// // // //     message: "newPaymentMode must be CASH, CARD, or UPI",
// // // //   }),
// // // //   reason: z
// // // //     .string()
// // // //     .min(1, "A reason is required when correcting a payment mode")
// // // //     .max(500),
// // // // });
// // // // export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// // // // export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;

// // // import { z } from "zod";

// // // export const resetCardSchema = z.object({
// // //   reason: z.enum(
// // //     [
// // //       "customer_relocated",
// // //       "card_abandoned",
// // //       "customer_lost_card_permanently",
// // //       "other",
// // //     ],
// // //     {
// // //       message: "reason is required",
// // //     },
// // //   ),
// // //   remarks: z.string().optional(),
// // //   forceZeroBalance: z.boolean().optional(),
// // //   // NEW (multi-branch) - which branch the cashier is actually standing
// // //   // at while resetting this card, so getCardResetHistory can show the
// // //   // right branch's own manager this reset, not just the card's home
// // //   // branch. Required so every new reset records it; old rows (from
// // //   // before this field existed) simply have no location on record.
// // //   locationId: z.string().uuid({ message: "locationId is required" }),
// // // });
// // // export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// // // export const reverseTransactionSchema = z.object({
// // //   reason: z.enum(
// // //     [
// // //       "wrong_package",
// // //       "cashier_error",
// // //       "customer_changed_mind",
// // //       "duplicate_charge",
// // //       "other",
// // //     ],
// // //     {
// // //       message: "reason is required",
// // //     },
// // //   ),
// // //   remarks: z.string().optional(),
// // // });
// // // export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // // // NEW - deliberately a separate schema from resetCardSchema even
// // // // though the shape overlaps. This backs recycleLostCard, not
// // // // resetCard: a different action for a different situation (the
// // // // customer already has a working replacement card and stays
// // // // untouched - only the old, now-dead card gets wiped for reuse).
// // // // Keeping it as its own schema means there's no reason field here at
// // // // all - the service hardcodes "card_recycled_after_reissue" for this
// // // // specific action, so there's nothing to accidentally set wrong.
// // // export const recycleLostCardSchema = z.object({
// // //   remarks: z.string().optional(),
// // //   forceZeroBalance: z.boolean().optional(),
// // // });
// // // export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // // // NEW - backs archiveCard, the soft-delete action for a card that's
// // // // already been recycled and is sitting unassigned with no further
// // // // use. Just needs a reason on record for why it was archived.
// // // export const archiveCardSchema = z.object({
// // //   reason: z.string().min(1, "A reason is required"),
// // // });
// // // // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // // // your other card-related DTOs).
// // // // import { z } from "zod";

// // // // Deliberately excludes MIXED (split payments) from what you can
// // // // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // // // simple, safe fix. Editing INTO a split payment would need real
// // // // split amounts entered, which is a different, bigger action than
// // // // "fix a typo" - not something to fold into this endpoint.
// // // export const editPaymentModeSchema = z.object({
// // //   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
// // //     message: "newPaymentMode must be CASH, CARD, or UPI",
// // //   }),
// // //   reason: z
// // //     .string()
// // //     .min(1, "A reason is required when correcting a payment mode")
// // //     .max(500),
// // // });
// // // export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// // // export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;
// // import { z } from "zod";

// // export const resetCardSchema = z.object({
// //   reason: z.enum(
// //     [
// //       "customer_relocated",
// //       "card_abandoned",
// //       "customer_lost_card_permanently",
// //       "other",
// //     ],
// //     {
// //       message: "reason is required",
// //     },
// //   ),
// //   remarks: z.string().optional(),
// //   forceZeroBalance: z.boolean().optional(),
// //   // NEW (multi-branch) - which branch the cashier is actually standing
// //   // at while resetting this card, so getCardResetHistory can show the
// //   // right branch's own manager this reset, not just the card's home
// //   // branch. Required so every new reset records it; old rows (from
// //   // before this field existed) simply have no location on record.
// //   locationId: z.string().uuid({ message: "locationId is required" }),
// // });
// // export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// // export const reverseTransactionSchema = z.object({
// //   reason: z.enum(
// //     [
// //       "wrong_package",
// //       "cashier_error",
// //       "customer_changed_mind",
// //       "duplicate_charge",
// //       "other",
// //     ],
// //     {
// //       message: "reason is required",
// //     },
// //   ),
// //   remarks: z.string().optional(),
// // });
// // export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // // NEW - deliberately a separate schema from resetCardSchema even
// // // though the shape overlaps. This backs recycleLostCard, not
// // // resetCard: a different action for a different situation (the
// // // customer already has a working replacement card and stays
// // // untouched - only the old, now-dead card gets wiped for reuse).
// // // Keeping it as its own schema means there's no reason field here at
// // // all - the service hardcodes "card_recycled_after_reissue" for this
// // // specific action, so there's nothing to accidentally set wrong.
// // export const recycleLostCardSchema = z.object({
// //   remarks: z.string().optional(),
// //   forceZeroBalance: z.boolean().optional(),
// // });
// // export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // // NEW - backs archiveCard, the soft-delete action for a card that's
// // // already been recycled and is sitting unassigned with no further
// // // use. Just needs a reason on record for why it was archived.
// // export const archiveCardSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // // your other card-related DTOs).
// // // import { z } from "zod";

// // // Deliberately excludes MIXED (split payments) from what you can
// // // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // // simple, safe fix. Editing INTO a split payment would need real
// // // split amounts entered, which is a different, bigger action than
// // // "fix a typo" - not something to fold into this endpoint.
// // export const editPaymentModeSchema = z.object({
// //   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
// //     message: "newPaymentMode must be CASH, CARD, or UPI",
// //   }),
// //   reason: z
// //     .string()
// //     .min(1, "A reason is required when correcting a payment mode")
// //     .max(500),
// // });
// // export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// // export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;

// // // import { z } from "zod";

// // // export const resetCardSchema = z.object({
// // //   reason: z.enum(
// // //     [
// // //       "customer_relocated",
// // //       "card_abandoned",
// // //       "customer_lost_card_permanently",
// // //       "other",
// // //     ],
// // //     {
// // //       message: "reason is required",
// // //     },
// // //   ),
// // //   remarks: z.string().optional(),
// // //   forceZeroBalance: z.boolean().optional(),
// // // });
// // // export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// // // export const reverseTransactionSchema = z.object({
// // //   reason: z.enum(
// // //     [
// // //       "wrong_package",
// // //       "cashier_error",
// // //       "customer_changed_mind",
// // //       "duplicate_charge",
// // //       "other",
// // //     ],
// // //     {
// // //       message: "reason is required",
// // //     },
// // //   ),
// // //   remarks: z.string().optional(),
// // // });
// // // export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // // // NEW - deliberately a separate schema from resetCardSchema even
// // // // though the shape overlaps. This backs recycleLostCard, not
// // // // resetCard: a different action for a different situation (the
// // // // customer already has a working replacement card and stays
// // // // untouched - only the old, now-dead card gets wiped for reuse).
// // // // Keeping it as its own schema means there's no reason field here at
// // // // all - the service hardcodes "card_recycled_after_reissue" for this
// // // // specific action, so there's nothing to accidentally set wrong.
// // // export const recycleLostCardSchema = z.object({
// // //   remarks: z.string().optional(),
// // //   forceZeroBalance: z.boolean().optional(),
// // // });
// // // export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // // // NEW - backs archiveCard, the soft-delete action for a card that's
// // // // already been recycled and is sitting unassigned with no further
// // // // use. Just needs a reason on record for why it was archived.
// // // export const archiveCardSchema = z.object({
// // //   reason: z.string().min(1, "A reason is required"),
// // // });
// // // // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // // // your other card-related DTOs).
// // // // import { z } from "zod";

// // // // Deliberately excludes MIXED (split payments) from what you can
// // // // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // // // simple, safe fix. Editing INTO a split payment would need real
// // // // split amounts entered, which is a different, bigger action than
// // // // "fix a typo" - not something to fold into this endpoint.
// // // export const editPaymentModeSchema = z.object({
// // //   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
// // //     message: "newPaymentMode must be CASH, CARD, or UPI",
// // //   }),
// // //   reason: z
// // //     .string()
// // //     .min(1, "A reason is required when correcting a payment mode")
// // //     .max(500),
// // // });
// // // export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// // // export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;

// // import { z } from "zod";

// // export const resetCardSchema = z.object({
// //   reason: z.enum(
// //     [
// //       "customer_relocated",
// //       "card_abandoned",
// //       "customer_lost_card_permanently",
// //       "other",
// //     ],
// //     {
// //       message: "reason is required",
// //     },
// //   ),
// //   remarks: z.string().optional(),
// //   forceZeroBalance: z.boolean().optional(),
// //   // NEW (multi-branch) - which branch the cashier is actually standing
// //   // at while resetting this card, so getCardResetHistory can show the
// //   // right branch's own manager this reset, not just the card's home
// //   // branch. Required so every new reset records it; old rows (from
// //   // before this field existed) simply have no location on record.
// //   locationId: z.string().uuid({ message: "locationId is required" }),
// // });
// // export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// // export const reverseTransactionSchema = z.object({
// //   reason: z.enum(
// //     [
// //       "wrong_package",
// //       "cashier_error",
// //       "customer_changed_mind",
// //       "duplicate_charge",
// //       "other",
// //     ],
// //     {
// //       message: "reason is required",
// //     },
// //   ),
// //   remarks: z.string().optional(),
// // });
// // export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // // NEW - deliberately a separate schema from resetCardSchema even
// // // though the shape overlaps. This backs recycleLostCard, not
// // // resetCard: a different action for a different situation (the
// // // customer already has a working replacement card and stays
// // // untouched - only the old, now-dead card gets wiped for reuse).
// // // Keeping it as its own schema means there's no reason field here at
// // // all - the service hardcodes "card_recycled_after_reissue" for this
// // // specific action, so there's nothing to accidentally set wrong.
// // export const recycleLostCardSchema = z.object({
// //   remarks: z.string().optional(),
// //   forceZeroBalance: z.boolean().optional(),
// // });
// // export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // // NEW - backs archiveCard, the soft-delete action for a card that's
// // // already been recycled and is sitting unassigned with no further
// // // use. Just needs a reason on record for why it was archived.
// // export const archiveCardSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // // your other card-related DTOs).
// // // import { z } from "zod";

// // // Deliberately excludes MIXED (split payments) from what you can
// // // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // // simple, safe fix. Editing INTO a split payment would need real
// // // split amounts entered, which is a different, bigger action than
// // // "fix a typo" - not something to fold into this endpoint.
// // export const editPaymentModeSchema = z.object({
// //   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
// //     message: "newPaymentMode must be CASH, CARD, or UPI",
// //   }),
// //   reason: z
// //     .string()
// //     .min(1, "A reason is required when correcting a payment mode")
// //     .max(500),
// // });
// // export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// // export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;
// import { z } from "zod";

// // NEW - "write what went wrong" switch.
// // With REQUIRE_REVERSAL_REMARKS=true (Railway variable) every reversal /
// // card reset / recycle must carry a written note of at least 5 characters
// // (who made the mistake and what it was). Default is OFF so the current
// // POS screens keep working until they send the note; switch it ON right
// // after the frontend update.
// const remarksRequired = () => process.env.REQUIRE_REVERSAL_REMARKS === "true";
// const REMARKS_MSG =
//   "Write what went wrong and who made the mistake (at least 5 characters)";
// function needRemarks(data: { remarks?: string }, ctx: z.RefinementCtx) {
//   if (remarksRequired() && (data.remarks ?? "").trim().length < 5) {
//     ctx.addIssue({ code: "custom", path: ["remarks"], message: REMARKS_MSG });
//   }
// }

// export const resetCardSchema = z
//   .object({
//     reason: z.enum(
//       [
//         "customer_relocated",
//         "card_abandoned",
//         "customer_lost_card_permanently",
//         "other",
//       ],
//       {
//         message: "reason is required",
//       },
//     ),
//     remarks: z.string().optional(),
//     forceZeroBalance: z.boolean().optional(),
//     // NEW (multi-branch) - which branch the cashier is actually standing
//     // at while resetting this card, so getCardResetHistory can show the
//     // right branch's own manager this reset, not just the card's home
//     // branch. Required so every new reset records it; old rows (from
//     // before this field existed) simply have no location on record.
//     locationId: z.string().uuid({ message: "locationId is required" }),
//   })
//   .superRefine(needRemarks);
// export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// export const reverseTransactionSchema = z
//   .object({
//     reason: z.enum(
//       [
//         "wrong_package",
//         "cashier_error",
//         "customer_changed_mind",
//         "duplicate_charge",
//         "other",
//       ],
//       {
//         message: "reason is required",
//       },
//     ),
//     remarks: z.string().optional(),
//   })
//   .superRefine(needRemarks);
// export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // NEW - deliberately a separate schema from resetCardSchema even
// // though the shape overlaps. This backs recycleLostCard, not
// // resetCard: a different action for a different situation (the
// // customer already has a working replacement card and stays
// // untouched - only the old, now-dead card gets wiped for reuse).
// // Keeping it as its own schema means there's no reason field here at
// // all - the service hardcodes "card_recycled_after_reissue" for this
// // specific action, so there's nothing to accidentally set wrong.
// export const recycleLostCardSchema = z
//   .object({
//     remarks: z.string().optional(),
//     forceZeroBalance: z.boolean().optional(),
//   })
//   .superRefine(needRemarks);
// export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // NEW - backs archiveCard, the soft-delete action for a card that's
// // already been recycled and is sitting unassigned with no further
// // use. Just needs a reason on record for why it was archived.
// export const archiveCardSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // your other card-related DTOs).
// // import { z } from "zod";

// // Deliberately excludes MIXED (split payments) from what you can
// // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // simple, safe fix. Editing INTO a split payment would need real
// // split amounts entered, which is a different, bigger action than
// // "fix a typo" - not something to fold into this endpoint.
// export const editPaymentModeSchema = z.object({
//   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
//     message: "newPaymentMode must be CASH, CARD, or UPI",
//   }),
//   reason: z
//     .string()
//     .min(1, "A reason is required when correcting a payment mode")
//     .max(500),
// });
// export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;

// // // import { z } from "zod";

// // // export const resetCardSchema = z.object({
// // //   reason: z.enum(
// // //     [
// // //       "customer_relocated",
// // //       "card_abandoned",
// // //       "customer_lost_card_permanently",
// // //       "other",
// // //     ],
// // //     {
// // //       message: "reason is required",
// // //     },
// // //   ),
// // //   remarks: z.string().optional(),
// // //   forceZeroBalance: z.boolean().optional(),
// // // });
// // // export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// // // export const reverseTransactionSchema = z.object({
// // //   reason: z.enum(
// // //     [
// // //       "wrong_package",
// // //       "cashier_error",
// // //       "customer_changed_mind",
// // //       "duplicate_charge",
// // //       "other",
// // //     ],
// // //     {
// // //       message: "reason is required",
// // //     },
// // //   ),
// // //   remarks: z.string().optional(),
// // // });
// // // export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // // // NEW - deliberately a separate schema from resetCardSchema even
// // // // though the shape overlaps. This backs recycleLostCard, not
// // // // resetCard: a different action for a different situation (the
// // // // customer already has a working replacement card and stays
// // // // untouched - only the old, now-dead card gets wiped for reuse).
// // // // Keeping it as its own schema means there's no reason field here at
// // // // all - the service hardcodes "card_recycled_after_reissue" for this
// // // // specific action, so there's nothing to accidentally set wrong.
// // // export const recycleLostCardSchema = z.object({
// // //   remarks: z.string().optional(),
// // //   forceZeroBalance: z.boolean().optional(),
// // // });
// // // export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // // // NEW - backs archiveCard, the soft-delete action for a card that's
// // // // already been recycled and is sitting unassigned with no further
// // // // use. Just needs a reason on record for why it was archived.
// // // export const archiveCardSchema = z.object({
// // //   reason: z.string().min(1, "A reason is required"),
// // // });
// // // // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // // // your other card-related DTOs).
// // // // import { z } from "zod";

// // // // Deliberately excludes MIXED (split payments) from what you can
// // // // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // // // simple, safe fix. Editing INTO a split payment would need real
// // // // split amounts entered, which is a different, bigger action than
// // // // "fix a typo" - not something to fold into this endpoint.
// // // export const editPaymentModeSchema = z.object({
// // //   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
// // //     message: "newPaymentMode must be CASH, CARD, or UPI",
// // //   }),
// // //   reason: z
// // //     .string()
// // //     .min(1, "A reason is required when correcting a payment mode")
// // //     .max(500),
// // // });
// // // export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// // // export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;

// // import { z } from "zod";

// // export const resetCardSchema = z.object({
// //   reason: z.enum(
// //     [
// //       "customer_relocated",
// //       "card_abandoned",
// //       "customer_lost_card_permanently",
// //       "other",
// //     ],
// //     {
// //       message: "reason is required",
// //     },
// //   ),
// //   remarks: z.string().optional(),
// //   forceZeroBalance: z.boolean().optional(),
// //   // NEW (multi-branch) - which branch the cashier is actually standing
// //   // at while resetting this card, so getCardResetHistory can show the
// //   // right branch's own manager this reset, not just the card's home
// //   // branch. Required so every new reset records it; old rows (from
// //   // before this field existed) simply have no location on record.
// //   locationId: z.string().uuid({ message: "locationId is required" }),
// // });
// // export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// // export const reverseTransactionSchema = z.object({
// //   reason: z.enum(
// //     [
// //       "wrong_package",
// //       "cashier_error",
// //       "customer_changed_mind",
// //       "duplicate_charge",
// //       "other",
// //     ],
// //     {
// //       message: "reason is required",
// //     },
// //   ),
// //   remarks: z.string().optional(),
// // });
// // export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // // NEW - deliberately a separate schema from resetCardSchema even
// // // though the shape overlaps. This backs recycleLostCard, not
// // // resetCard: a different action for a different situation (the
// // // customer already has a working replacement card and stays
// // // untouched - only the old, now-dead card gets wiped for reuse).
// // // Keeping it as its own schema means there's no reason field here at
// // // all - the service hardcodes "card_recycled_after_reissue" for this
// // // specific action, so there's nothing to accidentally set wrong.
// // export const recycleLostCardSchema = z.object({
// //   remarks: z.string().optional(),
// //   forceZeroBalance: z.boolean().optional(),
// // });
// // export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // // NEW - backs archiveCard, the soft-delete action for a card that's
// // // already been recycled and is sitting unassigned with no further
// // // use. Just needs a reason on record for why it was archived.
// // export const archiveCardSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // // your other card-related DTOs).
// // // import { z } from "zod";

// // // Deliberately excludes MIXED (split payments) from what you can
// // // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // // simple, safe fix. Editing INTO a split payment would need real
// // // split amounts entered, which is a different, bigger action than
// // // "fix a typo" - not something to fold into this endpoint.
// // export const editPaymentModeSchema = z.object({
// //   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
// //     message: "newPaymentMode must be CASH, CARD, or UPI",
// //   }),
// //   reason: z
// //     .string()
// //     .min(1, "A reason is required when correcting a payment mode")
// //     .max(500),
// // });
// // export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// // export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;
// import { z } from "zod";

// export const resetCardSchema = z.object({
//   reason: z.enum(
//     [
//       "customer_relocated",
//       "card_abandoned",
//       "customer_lost_card_permanently",
//       "other",
//     ],
//     {
//       message: "reason is required",
//     },
//   ),
//   remarks: z.string().optional(),
//   forceZeroBalance: z.boolean().optional(),
//   // NEW (multi-branch) - which branch the cashier is actually standing
//   // at while resetting this card, so getCardResetHistory can show the
//   // right branch's own manager this reset, not just the card's home
//   // branch. Required so every new reset records it; old rows (from
//   // before this field existed) simply have no location on record.
//   locationId: z.string().uuid({ message: "locationId is required" }),
// });
// export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// export const reverseTransactionSchema = z.object({
//   reason: z.enum(
//     [
//       "wrong_package",
//       "cashier_error",
//       "customer_changed_mind",
//       "duplicate_charge",
//       "other",
//     ],
//     {
//       message: "reason is required",
//     },
//   ),
//   remarks: z.string().optional(),
// });
// export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // NEW - deliberately a separate schema from resetCardSchema even
// // though the shape overlaps. This backs recycleLostCard, not
// // resetCard: a different action for a different situation (the
// // customer already has a working replacement card and stays
// // untouched - only the old, now-dead card gets wiped for reuse).
// // Keeping it as its own schema means there's no reason field here at
// // all - the service hardcodes "card_recycled_after_reissue" for this
// // specific action, so there's nothing to accidentally set wrong.
// export const recycleLostCardSchema = z.object({
//   remarks: z.string().optional(),
//   forceZeroBalance: z.boolean().optional(),
// });
// export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // NEW - backs archiveCard, the soft-delete action for a card that's
// // already been recycled and is sitting unassigned with no further
// // use. Just needs a reason on record for why it was archived.
// export const archiveCardSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // your other card-related DTOs).
// // import { z } from "zod";

// // Deliberately excludes MIXED (split payments) from what you can
// // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // simple, safe fix. Editing INTO a split payment would need real
// // split amounts entered, which is a different, bigger action than
// // "fix a typo" - not something to fold into this endpoint.
// export const editPaymentModeSchema = z.object({
//   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
//     message: "newPaymentMode must be CASH, CARD, or UPI",
//   }),
//   reason: z
//     .string()
//     .min(1, "A reason is required when correcting a payment mode")
//     .max(500),
// });
// export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;

// // import { z } from "zod";

// // export const resetCardSchema = z.object({
// //   reason: z.enum(
// //     [
// //       "customer_relocated",
// //       "card_abandoned",
// //       "customer_lost_card_permanently",
// //       "other",
// //     ],
// //     {
// //       message: "reason is required",
// //     },
// //   ),
// //   remarks: z.string().optional(),
// //   forceZeroBalance: z.boolean().optional(),
// // });
// // export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// // export const reverseTransactionSchema = z.object({
// //   reason: z.enum(
// //     [
// //       "wrong_package",
// //       "cashier_error",
// //       "customer_changed_mind",
// //       "duplicate_charge",
// //       "other",
// //     ],
// //     {
// //       message: "reason is required",
// //     },
// //   ),
// //   remarks: z.string().optional(),
// // });
// // export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // // NEW - deliberately a separate schema from resetCardSchema even
// // // though the shape overlaps. This backs recycleLostCard, not
// // // resetCard: a different action for a different situation (the
// // // customer already has a working replacement card and stays
// // // untouched - only the old, now-dead card gets wiped for reuse).
// // // Keeping it as its own schema means there's no reason field here at
// // // all - the service hardcodes "card_recycled_after_reissue" for this
// // // specific action, so there's nothing to accidentally set wrong.
// // export const recycleLostCardSchema = z.object({
// //   remarks: z.string().optional(),
// //   forceZeroBalance: z.boolean().optional(),
// // });
// // export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // // NEW - backs archiveCard, the soft-delete action for a card that's
// // // already been recycled and is sitting unassigned with no further
// // // use. Just needs a reason on record for why it was archived.
// // export const archiveCardSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // // your other card-related DTOs).
// // // import { z } from "zod";

// // // Deliberately excludes MIXED (split payments) from what you can
// // // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // // simple, safe fix. Editing INTO a split payment would need real
// // // split amounts entered, which is a different, bigger action than
// // // "fix a typo" - not something to fold into this endpoint.
// // export const editPaymentModeSchema = z.object({
// //   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
// //     message: "newPaymentMode must be CASH, CARD, or UPI",
// //   }),
// //   reason: z
// //     .string()
// //     .min(1, "A reason is required when correcting a payment mode")
// //     .max(500),
// // });
// // export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// // export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;

// import { z } from "zod";

// export const resetCardSchema = z.object({
//   reason: z.enum(
//     [
//       "customer_relocated",
//       "card_abandoned",
//       "customer_lost_card_permanently",
//       "other",
//     ],
//     {
//       message: "reason is required",
//     },
//   ),
//   remarks: z.string().optional(),
//   forceZeroBalance: z.boolean().optional(),
//   // NEW (multi-branch) - which branch the cashier is actually standing
//   // at while resetting this card, so getCardResetHistory can show the
//   // right branch's own manager this reset, not just the card's home
//   // branch. Required so every new reset records it; old rows (from
//   // before this field existed) simply have no location on record.
//   locationId: z.string().uuid({ message: "locationId is required" }),
// });
// export type ResetCardDTO = z.infer<typeof resetCardSchema>;

// export const reverseTransactionSchema = z.object({
//   reason: z.enum(
//     [
//       "wrong_package",
//       "cashier_error",
//       "customer_changed_mind",
//       "duplicate_charge",
//       "other",
//     ],
//     {
//       message: "reason is required",
//     },
//   ),
//   remarks: z.string().optional(),
// });
// export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// // NEW - deliberately a separate schema from resetCardSchema even
// // though the shape overlaps. This backs recycleLostCard, not
// // resetCard: a different action for a different situation (the
// // customer already has a working replacement card and stays
// // untouched - only the old, now-dead card gets wiped for reuse).
// // Keeping it as its own schema means there's no reason field here at
// // all - the service hardcodes "card_recycled_after_reissue" for this
// // specific action, so there's nothing to accidentally set wrong.
// export const recycleLostCardSchema = z.object({
//   remarks: z.string().optional(),
//   forceZeroBalance: z.boolean().optional(),
// });
// export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// // NEW - backs archiveCard, the soft-delete action for a card that's
// // already been recycled and is sitting unassigned with no further
// // use. Just needs a reason on record for why it was archived.
// export const archiveCardSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// // Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// // your other card-related DTOs).
// // import { z } from "zod";

// // Deliberately excludes MIXED (split payments) from what you can
// // correct TO - editing a single mistaken tender (Cash -> UPI) is a
// // simple, safe fix. Editing INTO a split payment would need real
// // split amounts entered, which is a different, bigger action than
// // "fix a typo" - not something to fold into this endpoint.
// export const editPaymentModeSchema = z.object({
//   newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
//     message: "newPaymentMode must be CASH, CARD, or UPI",
//   }),
//   reason: z
//     .string()
//     .min(1, "A reason is required when correcting a payment mode")
//     .max(500),
// });
// export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
// export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;
import { z } from "zod";

// NEW - "write what went wrong" switch.
// With REQUIRE_REVERSAL_REMARKS=true (Railway variable) every reversal /
// card reset / recycle must carry a written note of at least 5 characters
// (who made the mistake and what it was). Default is OFF so the current
// POS screens keep working until they send the note; switch it ON right
// after the frontend update.
const remarksRequired = () => process.env.REQUIRE_REVERSAL_REMARKS === "true";
const REMARKS_MSG =
  "Write what went wrong and who made the mistake (at least 5 characters)";
function needRemarks(data: { remarks?: string }, ctx: z.RefinementCtx) {
  if (remarksRequired() && (data.remarks ?? "").trim().length < 5) {
    ctx.addIssue({ code: "custom", path: ["remarks"], message: REMARKS_MSG });
  }
}

export const resetCardSchema = z
  .object({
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
    // NEW (multi-branch) - which branch the cashier is actually standing
    // at while resetting this card, so getCardResetHistory can show the
    // right branch's own manager this reset, not just the card's home
    // branch. Required so every new reset records it; old rows (from
    // before this field existed) simply have no location on record.
    locationId: z.string().uuid({ message: "locationId is required" }),
  })
  .superRefine(needRemarks);
export type ResetCardDTO = z.infer<typeof resetCardSchema>;

export const reverseTransactionSchema = z
  .object({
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
    // NEW - optional: how the money was handed back (see cardRefund.service).
    payout: z
      .object({
        mode: z.enum(["NONE", "CASH", "UPI", "CARD", "BANK"]),
        referenceNo: z.string().max(100).optional().nullable(),
        remarks: z.string().max(500).optional().nullable(),
        clientRequestId: z.string().min(8).max(64).optional().nullable(),
      })
      .optional(),
  })
  .superRefine(needRemarks);
export type ReverseTransactionDTO = z.infer<typeof reverseTransactionSchema>;

// NEW - deliberately a separate schema from resetCardSchema even
// though the shape overlaps. This backs recycleLostCard, not
// resetCard: a different action for a different situation (the
// customer already has a working replacement card and stays
// untouched - only the old, now-dead card gets wiped for reuse).
// Keeping it as its own schema means there's no reason field here at
// all - the service hardcodes "card_recycled_after_reissue" for this
// specific action, so there's nothing to accidentally set wrong.
export const recycleLostCardSchema = z
  .object({
    remarks: z.string().optional(),
    forceZeroBalance: z.boolean().optional(),
  })
  .superRefine(needRemarks);
export type RecycleLostCardDTO = z.infer<typeof recycleLostCardSchema>;

// NEW - backs archiveCard, the soft-delete action for a card that's
// already been recycled and is sitting unassigned with no further
// use. Just needs a reason on record for why it was archived.
export const archiveCardSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
});
// Add to src/dto/cardReset.dto.ts (or wherever makes sense alongside
// your other card-related DTOs).
// import { z } from "zod";

// Deliberately excludes MIXED (split payments) from what you can
// correct TO - editing a single mistaken tender (Cash -> UPI) is a
// simple, safe fix. Editing INTO a split payment would need real
// split amounts entered, which is a different, bigger action than
// "fix a typo" - not something to fold into this endpoint.
export const editPaymentModeSchema = z.object({
  newPaymentMode: z.enum(["CASH", "CARD", "UPI"], {
    message: "newPaymentMode must be CASH, CARD, or UPI",
  }),
  reason: z
    .string()
    .min(1, "A reason is required when correcting a payment mode")
    .max(500),
});
export type EditPaymentModeDTO = z.infer<typeof editPaymentModeSchema>;
export type ArchiveCardDTO = z.infer<typeof archiveCardSchema>;
