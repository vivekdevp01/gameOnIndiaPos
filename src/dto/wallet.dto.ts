import { z } from "zod";

export const rechargeCardSchema = z.object({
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
  paymentMode: z.enum(["CASH", "CARD", "UPI"], {
    message: "paymentMode must be CASH, CARD, or UPI",
  }),
  packageId: z
    .string({ message: "packageId must be a string" })
    .uuid()
    .optional(),
  referenceId: z
    .string({ message: "referenceId must be a string" })
    .min(1)
    .optional(),
});

export type RechargeCardDTO = z.infer<typeof rechargeCardSchema>;
