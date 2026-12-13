import { z } from "zod";

const rfid = z
  .string({ message: "Card number is required" })
  .trim()
  .min(1, { message: "Card number is required" })
  .max(64);

export const mergePreviewSchema = z.object({
  targetRfid: rfid,
  sourceRfids: z
    .array(rfid)
    .min(1, { message: "Add at least one card to merge away" })
    .max(10),
});
export type MergePreviewDTO = z.infer<typeof mergePreviewSchema>;

export const mergeByRfidSchema = mergePreviewSchema.extend({
  confirmDifferentPhone: z.boolean().optional(),
  reason: z.string().trim().max(255).optional(),
});
export type MergeByRfidDTO = z.infer<typeof mergeByRfidSchema>;

export const mergeIntoNewSchema = z.object({
  newRfid: rfid,
  /** every existing card to merge (2-10). */
  cardRfids: z
    .array(rfid)
    .min(2, { message: "Add at least 2 cards to merge into a new card" })
    .max(10),
  /** whose customer / expiry / category the new card inherits. Default: first card. */
  primaryRfid: rfid.optional(),
  confirmDifferentPhone: z.boolean().optional(),
  reason: z.string().trim().max(255).optional(),
  // ---- reissue fee (same rules as /cards/reissue)
  feeAmount: z.number().min(0).max(100000).optional(),
  waiveFee: z.boolean().optional(),
  waiveReason: z.string().trim().max(255).optional(),
  paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
  categoryId: z.string().uuid().optional(),
});
export type MergeIntoNewDTO = z.infer<typeof mergeIntoNewSchema>;

export const replaceFaultyCardSchema = z.object({
  oldRfid: rfid,
  newRfid: rfid,
  reason: z.enum(["faulty", "damaged", "not_reading", "other"]),
  remarks: z.string().trim().max(255).optional(),
});
export type ReplaceFaultyCardDTO = z.infer<typeof replaceFaultyCardSchema>;

export const bulkRebootSchema = z
  .object({
    deviceIds: z.array(z.string().uuid()).min(1).max(500).optional(),
    all: z.boolean().optional(),
    locationId: z.string().uuid().optional(),
  })
  .refine((v) => (v.deviceIds?.length ? !v.all : !!v.all), {
    message: "Send either deviceIds (selected) or all:true",
  });
export type BulkRebootDTO = z.infer<typeof bulkRebootSchema>;

export const bulkCancelRebootSchema = z.object({
  deviceIds: z.array(z.string().uuid()).min(1).max(500),
});
export type BulkCancelRebootDTO = z.infer<typeof bulkCancelRebootSchema>;
