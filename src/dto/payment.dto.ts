// // import { z } from "zod";

// // // Matches exactly what createRechargeOrder needs, minus tenantId and
// // // phone - those always come from the authenticated session (see
// // // authenticateCustomer.middleware.ts), never from the request body,
// // // same reasoning as every other DTO in this codebase.
// // export const initiateRechargeSchema = z.object({
// //   customerId: z
// //     .string({ message: "customerId must be a string" })
// //     .uuid({ message: "customerId must be a valid UUID" }),

// //   // PhonePe's own constraint on merchantOrderId: max 63 characters,
// //   // letters/digits/underscore/hyphen only. Checking it here means a
// //   // malformed ID gets rejected with a clear message BEFORE it ever
// //   // reaches PhonePe's API.
// //   clientOrderId: z
// //     .string({ message: "clientOrderId must be a string" })
// //     .min(1, { message: "clientOrderId is required" })
// //     .max(63, { message: "clientOrderId must be at most 63 characters" })
// //     .regex(/^[a-zA-Z0-9_-]+$/, {
// //       message:
// //         "clientOrderId can only contain letters, numbers, underscores, and hyphens",
// //     }),

// //   // UPDATED - business minimum/maximum raised from ₹1/₹25,000 to the
// //   // real policy: ₹1,000 minimum, ₹50,000 maximum.
// //   amount: z
// //     .number({ message: "amount must be a number" })
// //     .min(1000, { message: "Minimum recharge amount is ₹1000" })
// //     .max(50000, { message: "Maximum recharge amount is ₹50000" }),

// //   // Optional - when present, the package's own basePrice/bonusValue
// //   // are what actually get charged and credited, not this `amount`
// //   // field. amount stays required so a non-package recharge (if ever
// //   // needed) keeps working exactly as before.
// //   packageId: z
// //     .string({ message: "packageId must be a string" })
// //     .uuid({ message: "packageId must be a valid UUID" })
// //     .optional(),
// // });

// // export type InitiateRechargeDTO = z.infer<typeof initiateRechargeSchema>;

// import { z } from "zod";

// // Matches exactly what createRechargeOrder needs, minus tenantId and
// // phone - those always come from the authenticated session (see
// // authenticateCustomer.middleware.ts), never from the request body,
// // same reasoning as every other DTO in this codebase.
// export const initiateRechargeSchema = z.object({
//   customerId: z
//     .string({ message: "customerId must be a string" })
//     .uuid({ message: "customerId must be a valid UUID" }),

//   // Razorpay's own constraint on a Payment Link's reference_id: max
//   // 40 characters, letters/digits/underscore/hyphen only. Checking it
//   // here means a malformed id gets rejected with a clear message
//   // BEFORE it ever reaches Razorpay's API (see
//   // callRazorpayCreatePaymentLink in payment.service.ts, which sends
//   // this value straight through as reference_id).
//   clientOrderId: z
//     .string({ message: "clientOrderId must be a string" })
//     .min(1, { message: "clientOrderId is required" })
//     .max(40, { message: "clientOrderId must be at most 40 characters" })
//     .regex(/^[a-zA-Z0-9_-]+$/, {
//       message:
//         "clientOrderId can only contain letters, numbers, underscores, and hyphens",
//     }),

//   // UPDATED - business minimum/maximum raised from ₹1/₹25,000 to the
//   // real policy: ₹1,000 minimum, ₹50,000 maximum.
//   amount: z
//     .number({ message: "amount must be a number" })
//     .min(1000, { message: "Minimum recharge amount is ₹1000" })
//     .max(50000, { message: "Maximum recharge amount is ₹50000" }),

//   // Optional - when present, the package's own basePrice/bonusValue
//   // are what actually get charged and credited, not this `amount`
//   // field. amount stays required so a non-package recharge (if ever
//   // needed) keeps working exactly as before.
//   packageId: z
//     .string({ message: "packageId must be a string" })
//     .uuid({ message: "packageId must be a valid UUID" })
//     .optional(),
// });

// export type InitiateRechargeDTO = z.infer<typeof initiateRechargeSchema>;

// // NEW - admin-triggered refund (tenant_super_admin / location_admin,
// // see payment.router.ts). amount is REQUIRED, never inferred - a
// // partial refund is a deliberate, explicit amount every time, never
// // "whatever's left" by default, which could silently refund more
// // than intended if the service's own remaining-balance math is ever
// // wrong.
// export const initiateRefundSchema = z.object({
//   paymentOrderId: z
//     .string()
//     .uuid({ message: "paymentOrderId must be a valid UUID" }),
//   amount: z.number().positive({ message: "amount must be greater than 0" }),
//   reason: z
//     .string()
//     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// });
// export type InitiateRefundDTO = z.infer<typeof initiateRefundSchema>;

// // NEW - query params for GET /payments/report. All optional - no
// // filter at all means "everything this role is allowed to see".
// export const paymentsReportQuerySchema = z.object({
//   locationId: z.string().uuid().optional(),
//   status: z
//     .enum(["pending", "success", "failed", "cancelled", "expired"])
//     .optional(),
//   startDate: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .optional(),
//   endDate: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .optional(),
//   page: z.coerce.number().int().positive().optional(),
//   pageSize: z.coerce.number().int().positive().max(100).optional(),
// });
// export type PaymentsReportQueryDTO = z.infer<typeof paymentsReportQuerySchema>;

import { z } from "zod";

// Matches exactly what createRechargeOrder needs, minus tenantId and
// phone - those always come from the authenticated session (see
// authenticateCustomer.middleware.ts), never from the request body,
// same reasoning as every other DTO in this codebase.
export const initiateRechargeSchema = z
  .object({
    customerId: z
      .string({ message: "customerId must be a string" })
      .uuid({ message: "customerId must be a valid UUID" }),

    // Razorpay's own constraint on a Payment Link's reference_id: max
    // 40 characters, letters/digits/underscore/hyphen only. Checking it
    // here means a malformed id gets rejected with a clear message
    // BEFORE it ever reaches Razorpay's API (see
    // callRazorpayCreatePaymentLink in payment.service.ts, which sends
    // this value straight through as reference_id).
    clientOrderId: z
      .string({ message: "clientOrderId must be a string" })
      .min(1, { message: "clientOrderId is required" })
      .max(40, { message: "clientOrderId must be at most 40 characters" })
      .regex(/^[a-zA-Z0-9_-]+$/, {
        message:
          "clientOrderId can only contain letters, numbers, underscores, and hyphens",
      }),

    // The ₹1,000-₹50,000 business policy applies ONLY to a free-form
    // recharge (no packageId) - this field is just a positive number
    // here, and the real ₹1,000/₹50,000 bounds are enforced below, by
    // superRefine, conditional on packageId being absent. When a
    // package IS given, this amount field is sent for the DTO's shape
    // but never actually used for pricing (createRechargeOrder
    // overwrites it entirely with the package's own basePrice - see
    // that function's comment on why) - a package's price was already
    // a deliberate choice when the package itself was created, and
    // isn't something this unrelated policy floor should block. This
    // is what lets a genuinely small package (a ₹1 test/trial top-up,
    // a promotional recharge) actually work.
    amount: z.number({ message: "amount must be a number" }).positive({
      message: "amount must be greater than 0",
    }),

    // Optional - when present, the package's own basePrice/bonusValue
    // are what actually get charged and credited, not the `amount`
    // field above. amount stays required so a non-package recharge
    // (if ever needed) keeps working exactly as before.
    packageId: z
      .string({ message: "packageId must be a string" })
      .uuid({ message: "packageId must be a valid UUID" })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.packageId) return; // package's own price rules, not this policy
    if (data.amount < 1000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amount"],
        message: "Minimum recharge amount is ₹1000",
      });
    }
    if (data.amount > 50000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amount"],
        message: "Maximum recharge amount is ₹50000",
      });
    }
  });

export type InitiateRechargeDTO = z.infer<typeof initiateRechargeSchema>;

// NEW - admin-triggered refund (tenant_super_admin / location_admin,
// see payment.router.ts). amount is REQUIRED, never inferred - a
// partial refund is a deliberate, explicit amount every time, never
// "whatever's left" by default, which could silently refund more
// than intended if the service's own remaining-balance math is ever
// wrong.
export const initiateRefundSchema = z.object({
  paymentOrderId: z
    .string()
    .uuid({ message: "paymentOrderId must be a valid UUID" }),
  amount: z.number().positive({ message: "amount must be greater than 0" }),
  reason: z
    .string()
    .min(5, { message: "A genuine reason (5+ characters) is required" }),
});
export type InitiateRefundDTO = z.infer<typeof initiateRefundSchema>;

// NEW - query params for GET /payments/report. All optional - no
// filter at all means "everything this role is allowed to see".
export const paymentsReportQuerySchema = z.object({
  locationId: z.string().uuid().optional(),
  status: z
    .enum(["pending", "success", "failed", "cancelled", "expired"])
    .optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(100).optional(),
});
export type PaymentsReportQueryDTO = z.infer<typeof paymentsReportQuerySchema>;
