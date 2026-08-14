import { z } from "zod";

export const paymentReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  paymentMode: z.enum(["CASH", "CARD", "UPI", "MIXED"]).optional(),
  cashierId: z.string().uuid().optional(),
  includeReversed: z
    .union([z.literal("true"), z.literal("false")])
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type PaymentReportQuery = z.infer<typeof paymentReportQuerySchema>;

export const lostCardReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  reason: z.enum(["lost", "damaged", "stolen", "other"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type LostCardReportQuery = z.infer<typeof lostCardReportQuerySchema>;

// NEW - Customer Activity / Balance Report
export const customerActivityReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type CustomerActivityReportQuery = z.infer<
  typeof customerActivityReportQuerySchema
>;

// NEW - Customer Package Report
export const customerPackageReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  packageType: z
    .enum([
      "recharge_bonus",
      "birthday_party",
      "punch_card",
      "combo",
      "vip",
      "complimentary",
      "other",
    ])
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type CustomerPackageReportQuery = z.infer<
  typeof customerPackageReportQuerySchema
>;
