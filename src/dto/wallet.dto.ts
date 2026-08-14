// import { z } from "zod";

// export const rechargeCardSchema = z.object({
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   amountMain: z
//     .number({ message: "amountMain must be a number" })
//     .min(0, { message: "amountMain cannot be negative" }),
//   amountBonus: z
//     .number({ message: "amountBonus must be a number" })
//     .min(0)
//     .optional(),
//   discountPct: z
//     .number({ message: "discountPct must be a number" })
//     .min(0)
//     .max(100, { message: "discountPct cannot exceed 100" })
//     .optional(),
//   paymentMode: z.enum(["CASH", "CARD", "UPI"], {
//     message: "paymentMode must be CASH, CARD, or UPI",
//   }),
//   packageId: z
//     .string({ message: "packageId must be a string" })
//     .uuid()
//     .optional(),
//   referenceId: z
//     .string({ message: "referenceId must be a string" })
//     .min(1)
//     .optional(),
// });

// export type RechargeCardDTO = z.infer<typeof rechargeCardSchema>;

import { z } from "zod";

const paymentSplitSchema = z.object({
  paymentMode: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().positive(),
});

export const rechargeCardSchema = z
  .object({
    locationId: z
      .string({ message: "locationId must be a string" })
      .uuid({ message: "locationId must be a valid UUID" }),
    amountMain: z
      .number({ message: "amountMain must be a number" })
      .min(0, { message: "amountMain cannot be negative" }),
    amountBonus: z
      .number({ message: "amountBonus must be a number" })
      .min(0)
      .optional(),
    discountPct: z
      .number({ message: "discountPct must be a number" })
      .min(0)
      .max(100, { message: "discountPct cannot exceed 100" })
      .optional(),
    // Now optional - required only when splits isn't provided, enforced
    // below with .refine() rather than at the schema-shape level.
    paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
    // NEW - split payment support. When provided, paymentMode is ignored
    // and the transaction is recorded as "MIXED" instead.
    splits: z
      .array(paymentSplitSchema)
      .min(2, {
        message:
          "A split payment needs at least 2 tenders - use paymentMode instead for a single tender",
      })
      .optional(),
    packageId: z
      .string({ message: "packageId must be a string" })
      .uuid()
      .optional(),
    referenceId: z
      .string({ message: "referenceId must be a string" })
      .min(1)
      .optional(),
  })
  .refine((data) => data.paymentMode || data.splits, {
    message: "Either paymentMode or splits is required",
  });

export type RechargeCardDTO = z.infer<typeof rechargeCardSchema>;
