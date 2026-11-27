// import { z } from "zod";

// export const paymentReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   paymentMode: z.enum(["CASH", "CARD", "UPI", "MIXED"]).optional(),
//   cashierId: z.string().uuid().optional(),
//   includeReversed: z
//     .union([z.literal("true"), z.literal("false")])
//     .optional()
//     .transform((v) => v === "true"),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type PaymentReportQuery = z.infer<typeof paymentReportQuerySchema>;

// export const lostCardReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   reason: z.enum(["lost", "damaged", "stolen", "other"]).optional(),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type LostCardReportQuery = z.infer<typeof lostCardReportQuerySchema>;

// // NEW - Customer Activity / Balance Report
// // export const customerActivityReportQuerySchema = z.object({
// //   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
// //   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
// //   locationId: z.string().uuid().optional(),
// //   search: z.string().optional(),
// //   page: z.coerce.number().int().min(1).optional(),
// //   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// // });
// // NEW - Customer Activity / Balance Report
// export const customerActivityReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   search: z.string().optional(),
//   rfidUid: z.string().trim().optional(), // NEW - card-tap filter, takes priority over search
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type CustomerActivityReportQuery = z.infer<
//   typeof customerActivityReportQuerySchema
// >;

// // NEW - Customer Package Report
// export const customerPackageReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   packageType: z
//     .enum([
//       "recharge_bonus",
//       "birthday_party",
//       "punch_card",
//       "combo",
//       "vip",
//       "complimentary",
//       "other",
//     ])
//     .optional(),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type CustomerPackageReportQuery = z.infer<
//   typeof customerPackageReportQuerySchema
// >;
// // Add both of these to src/dto/report.dto.ts, alongside your existing
// // paymentReportQuerySchema, lostCardReportQuerySchema, etc.
// // import { z } from "zod";

// export const tokenRedeemReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required" }),
//   endDate: z.string({ message: "endDate is required" }),
//   locationId: z.string().uuid().optional(),
//   // Optional - lets the frontend show "only tickets given out" or
//   // "only tickets spent" as a filter, without needing two separate
//   // endpoints for what's really the same underlying data.
//   direction: z.enum(["credit", "redeem"]).optional(),
//   page: z.coerce.number().int().min(1).default(1),
//   pageSize: z.coerce.number().int().min(1).max(200).default(50),
// });
// export type TokenRedeemReportQuery = z.infer<
//   typeof tokenRedeemReportQuerySchema
// >;

// export const directSaleReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required" }),
//   endDate: z.string({ message: "endDate is required" }),
//   locationId: z.string().uuid().optional(),
//   // Optional - "only prizes sold for cash" vs "only plain inventory
//   // items sold" vs everything, same pattern as direction above.
//   source: z.enum(["prize", "inventory"]).optional(),
//   paymentMode: z.enum(["CASH", "CARD", "UPI", "MIXED"]).optional(),
//   page: z.coerce.number().int().min(1).default(1),
//   pageSize: z.coerce.number().int().min(1).max(200).default(50),
// });
// export type DirectSaleReportQuery = z.infer<typeof directSaleReportQuerySchema>;
// // Add to src/dto/report.dto.ts (or dashboard.dto.ts if you split it
// // out separately)
// // import { z } from "zod";

// export const cashierDashboardQuerySchema = z.object({
//   // Required, not optional - the till always knows its own branch
//   // (useAuth's branchId), unlike the report endpoints where "all
//   // branches" is a valid default for a super admin.
//   locationId: z.string().uuid({ message: "locationId is required" }),
// });
// export type CashierDashboardQuery = z.infer<typeof cashierDashboardQuerySchema>;

// export const cardReversalReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   reason: z
//     .enum([
//       "wrong_package",
//       "cashier_error",
//       "customer_changed_mind",
//       "duplicate_charge",
//       "other",
//     ])
//     .optional(),
//   reversedBy: z.string().uuid().optional(),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type CardReversalReportQuery = z.infer<
//   typeof cardReversalReportQuerySchema
// >;

// export const vipCustomerReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   search: z.string().optional(),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type VipCustomerReportQuery = z.infer<
//   typeof vipCustomerReportQuerySchema
// >;
// export const peakHoursReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
// });
// export type PeakHoursReportQuery = z.infer<typeof peakHoursReportQuerySchema>;

// export const staffPerformanceReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type StaffPerformanceReportQuery = z.infer<
//   typeof staffPerformanceReportQuerySchema
// >;

// export const branchComparisonReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type BranchComparisonReportQuery = z.infer<
//   typeof branchComparisonReportQuerySchema
// >;

// export const newVsReturningReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   segment: z.enum(["new", "returning"]).optional(),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// export type NewVsReturningReportQuery = z.infer<
//   typeof newVsReturningReportQuerySchema
// >;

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

// Cashier view of the payment report. A cashier never chooses the date or
// the branch - the server pins both (today in IST, the cashier's own
// branch). The only thing a cashier picks is the scope: the whole branch
// ("branch") or only the recharges that cashier made ("mine").
export const cashierPaymentReportQuerySchema = z.object({
  scope: z.enum(["branch", "mine"]).default("branch"),
  paymentMode: z.enum(["CASH", "CARD", "UPI", "MIXED"]).optional(),
  includeReversed: z
    .union([z.literal("true"), z.literal("false")])
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type CashierPaymentReportQuery = z.infer<
  typeof cashierPaymentReportQuerySchema
>;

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
// export const customerActivityReportQuerySchema = z.object({
//   startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
//   endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
//   locationId: z.string().uuid().optional(),
//   search: z.string().optional(),
//   page: z.coerce.number().int().min(1).optional(),
//   pageSize: z.coerce.number().int().min(1).max(200).optional(),
// });
// NEW - Customer Activity / Balance Report
export const customerActivityReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  search: z.string().optional(),
  rfidUid: z.string().trim().optional(), // NEW - card-tap filter, takes priority over search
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
// Add both of these to src/dto/report.dto.ts, alongside your existing
// paymentReportQuerySchema, lostCardReportQuerySchema, etc.
// import { z } from "zod";

export const tokenRedeemReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required" }),
  endDate: z.string({ message: "endDate is required" }),
  locationId: z.string().uuid().optional(),
  // Optional - lets the frontend show "only tickets given out" or
  // "only tickets spent" as a filter, without needing two separate
  // endpoints for what's really the same underlying data.
  direction: z.enum(["credit", "redeem"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export type TokenRedeemReportQuery = z.infer<
  typeof tokenRedeemReportQuerySchema
>;

export const directSaleReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required" }),
  endDate: z.string({ message: "endDate is required" }),
  locationId: z.string().uuid().optional(),
  // Optional - "only prizes sold for cash" vs "only plain inventory
  // items sold" vs everything, same pattern as direction above.
  source: z.enum(["prize", "inventory"]).optional(),
  paymentMode: z.enum(["CASH", "CARD", "UPI", "MIXED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export type DirectSaleReportQuery = z.infer<typeof directSaleReportQuerySchema>;
// Add to src/dto/report.dto.ts (or dashboard.dto.ts if you split it
// out separately)
// import { z } from "zod";

export const cashierDashboardQuerySchema = z.object({
  // Required, not optional - the till always knows its own branch
  // (useAuth's branchId), unlike the report endpoints where "all
  // branches" is a valid default for a super admin.
  locationId: z.string().uuid({ message: "locationId is required" }),
});
export type CashierDashboardQuery = z.infer<typeof cashierDashboardQuerySchema>;

export const cardReversalReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  reason: z
    .enum([
      "wrong_package",
      "cashier_error",
      "customer_changed_mind",
      "duplicate_charge",
      "other",
    ])
    .optional(),
  reversedBy: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type CardReversalReportQuery = z.infer<
  typeof cardReversalReportQuerySchema
>;

export const vipCustomerReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type VipCustomerReportQuery = z.infer<
  typeof vipCustomerReportQuerySchema
>;
export const peakHoursReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
});
export type PeakHoursReportQuery = z.infer<typeof peakHoursReportQuerySchema>;

export const staffPerformanceReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type StaffPerformanceReportQuery = z.infer<
  typeof staffPerformanceReportQuerySchema
>;

export const branchComparisonReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type BranchComparisonReportQuery = z.infer<
  typeof branchComparisonReportQuerySchema
>;

export const newVsReturningReportQuerySchema = z.object({
  startDate: z.string({ message: "startDate is required (YYYY-MM-DD)" }),
  endDate: z.string({ message: "endDate is required (YYYY-MM-DD)" }),
  locationId: z.string().uuid().optional(),
  segment: z.enum(["new", "returning"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
});
export type NewVsReturningReportQuery = z.infer<
  typeof newVsReturningReportQuerySchema
>;
