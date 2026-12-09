import { z } from "zod";

const money = z
  .number({ message: "Enter a valid amount" })
  .positive("Amount must be above ₹0")
  .max(10_000_000);

export const refundBalanceSchema = z.object({
  locationId: z.string().uuid("locationId is required"),
  amount: money,
  refundMode: z.enum(["CASH", "UPI", "CARD", "BANK"], {
    message: "Choose how the money was handed back",
  }),
  reasonCode: z.enum(
    [
      "customer_request",
      "customer_leaving",
      "card_not_needed",
      "wrong_recharge",
      "goodwill",
      "other",
    ],
    { message: "Choose a reason" },
  ),
  remarks: z.string().max(500).optional().nullable(),
  referenceNo: z.string().max(100).optional().nullable(),
  clientRequestId: z.string().min(8).max(64).optional().nullable(),
  closeCard: z.boolean().optional(),
  resetReason: z
    .enum([
      "customer_relocated",
      "card_abandoned",
      "customer_lost_card_permanently",
      "other",
    ])
    .optional(),
});
export type RefundBalanceBody = z.infer<typeof refundBalanceSchema>;

export const refundSettingsSchema = z.object({
  scope: z.string().min(1).max(40),
  maxRefundAmount: z.number().positive().max(10_000_000).nullable(),
});

export const refundListQuerySchema = z.object({
  locationId: z.string().uuid().optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  kind: z.enum(["balance", "reversal_payout"]).optional(),
  mode: z.enum(["CASH", "UPI", "CARD", "BANK", "NONE"]).optional(),
  cardId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

/** Optional "how was the money handed back" on the existing reverse endpoints. */
export const reversalPayoutSchema = z.object({
  mode: z.enum(["NONE", "CASH", "UPI", "CARD", "BANK"]),
  referenceNo: z.string().max(100).optional().nullable(),
  remarks: z.string().max(500).optional().nullable(),
  clientRequestId: z.string().min(8).max(64).optional().nullable(),
});
export type ReversalPayoutBody = z.infer<typeof reversalPayoutSchema>;

const bucket = z.enum(["ticket", "bonus", "main"]);

export const conversionInputSchema = z.object({
  locationId: z.string().uuid("locationId is required"),
  source: z.enum(["ticket", "bonus", "main", "bonus_main"], {
    message: "Choose what to convert from",
  }),
  amount: z
    .number({ message: "Enter how much to convert" })
    .positive()
    .max(10_000_000),
  clientRequestId: z.string().min(8).max(64).optional().nullable(),
});
export type ConversionInputBody = z.infer<typeof conversionInputSchema>;

export const conversionRateSchema = z.object({
  scope: z.string().min(1).max(40),
  fromBucket: bucket,
  toBucket: bucket,
  fromUnits: z.number().positive().max(1_000_000),
  toUnits: z.number().positive().max(1_000_000),
  isEnabled: z.boolean(),
  minFrom: z.number().min(0).max(10_000_000).optional().nullable(),
  maxFromPerTxn: z.number().min(0).max(10_000_000).optional().nullable(),
  maxFromPerCardDay: z.number().min(0).max(10_000_000).optional().nullable(),
});

export const conversionReverseSchema = z.object({
  reason: z.string().min(3).max(300),
});

export const conversionListQuerySchema = z.object({
  locationId: z.string().uuid().optional(),
  cardId: z.string().uuid().optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});
