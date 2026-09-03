// import { z } from "zod";

// // Matches exactly what createRechargeOrder needs, minus tenantId and
// // phone - those always come from the authenticated session (see
// // authenticateCustomer.middleware.ts), never from the request body,
// // same reasoning as every other DTO in this codebase.
// export const initiateRechargeSchema = z.object({
//   customerId: z
//     .string({ message: "customerId must be a string" })
//     .uuid({ message: "customerId must be a valid UUID" }),

//   // PhonePe's own constraint on merchantOrderId: max 63 characters,
//   // letters/digits/underscore/hyphen only. Checking it here means a
//   // malformed ID gets rejected with a clear message BEFORE it ever
//   // reaches PhonePe's API.
//   clientOrderId: z
//     .string({ message: "clientOrderId must be a string" })
//     .min(1, { message: "clientOrderId is required" })
//     .max(63, { message: "clientOrderId must be at most 63 characters" })
//     .regex(/^[a-zA-Z0-9_-]+$/, {
//       message:
//         "clientOrderId can only contain letters, numbers, underscores, and hyphens",
//     }),

//   amount: z
//     .number({ message: "amount must be a number" })
//     .min(1, { message: "Minimum recharge amount is ₹1" })
//     .max(25000, { message: "Maximum recharge amount is ₹25000" }),
// });

// export type InitiateRechargeDTO = z.infer<typeof initiateRechargeSchema>;

import { z } from "zod";

// Matches exactly what createRechargeOrder needs, minus tenantId and
// phone - those always come from the authenticated session (see
// authenticateCustomer.middleware.ts), never from the request body,
// same reasoning as every other DTO in this codebase.
export const initiateRechargeSchema = z.object({
  customerId: z
    .string({ message: "customerId must be a string" })
    .uuid({ message: "customerId must be a valid UUID" }),

  // PhonePe's own constraint on merchantOrderId: max 63 characters,
  // letters/digits/underscore/hyphen only. Checking it here means a
  // malformed ID gets rejected with a clear message BEFORE it ever
  // reaches PhonePe's API.
  clientOrderId: z
    .string({ message: "clientOrderId must be a string" })
    .min(1, { message: "clientOrderId is required" })
    .max(63, { message: "clientOrderId must be at most 63 characters" })
    .regex(/^[a-zA-Z0-9_-]+$/, {
      message:
        "clientOrderId can only contain letters, numbers, underscores, and hyphens",
    }),

  // UPDATED - business minimum/maximum raised from ₹1/₹25,000 to the
  // real policy: ₹1,000 minimum, ₹50,000 maximum.
  amount: z
    .number({ message: "amount must be a number" })
    .min(1000, { message: "Minimum recharge amount is ₹1000" })
    .max(50000, { message: "Maximum recharge amount is ₹50000" }),

  // Optional - when present, the package's own basePrice/bonusValue
  // are what actually get charged and credited, not this `amount`
  // field. amount stays required so a non-package recharge (if ever
  // needed) keeps working exactly as before.
  packageId: z
    .string({ message: "packageId must be a string" })
    .uuid({ message: "packageId must be a valid UUID" })
    .optional(),
});

export type InitiateRechargeDTO = z.infer<typeof initiateRechargeSchema>;
