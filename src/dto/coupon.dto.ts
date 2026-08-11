import { z } from "zod";

export const createCouponSchema = z.object({
  code: z
    .string({ message: "code must be a string" })
    .min(3, { message: "code must be at least 3 characters" })
    .transform((v) => v.toUpperCase().trim()),
  type: z.enum(["percent", "flat"]),
  value: z
    .number({ message: "value must be a number" })
    .positive({ message: "value must be greater than 0" }),
  min_amount: z.number().min(0).optional(),
  max_discount: z.number().min(0).nullable().optional(),
  applies_to: z.enum(["all", "recharge", "package", "deposit"]).optional(),
  valid_from: z.string().nullable().optional(),
  valid_to: z.string().nullable().optional(),
  usage_limit: z.number().int().min(0).optional(),
  per_customer_limit: z.number().int().min(1).optional(),
  description: z.string().optional(),
});
export type CreateCouponDTO = z.infer<typeof createCouponSchema>;

// Used for BOTH the full-edit PUT and the status-only PATCH toggle - the
// frontend calls the same shape for either, just with fewer fields set
// for the toggle case.
export const updateCouponSchema = z.object({
  code: z
    .string()
    .min(3)
    .transform((v) => v.toUpperCase().trim())
    .optional(),
  type: z.enum(["percent", "flat"]).optional(),
  value: z.number().positive().optional(),
  min_amount: z.number().min(0).optional(),
  max_discount: z.number().min(0).nullable().optional(),
  applies_to: z.enum(["all", "recharge", "package", "deposit"]).optional(),
  valid_from: z.string().nullable().optional(),
  valid_to: z.string().nullable().optional(),
  usage_limit: z.number().int().min(0).optional(),
  per_customer_limit: z.number().int().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(["active", "inactive"]).optional(),
});
export type UpdateCouponDTO = z.infer<typeof updateCouponSchema>;

// NEW - the dry-run check a cashier's checkout screen calls before
// applying a code. Does NOT consume usage - see recordUsage() in the
// service for the step that actually marks it used, called only after
// a sale genuinely completes.
export const validateCouponSchema = z.object({
  code: z.string({ message: "code is required" }).min(1),
  amount: z
    .number({ message: "amount must be a number" })
    .positive({ message: "amount must be greater than 0" }),
  applies_to: z.enum(["recharge", "package", "deposit"]).optional(),
});
export type ValidateCouponDTO = z.infer<typeof validateCouponSchema>;
