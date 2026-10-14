// import { z } from "zod";

// export const createCouponSchema = z.object({
//   code: z
//     .string({ message: "code must be a string" })
//     .min(3, { message: "code must be at least 3 characters" })
//     .transform((v) => v.toUpperCase().trim()),
//   type: z.enum(["percent", "flat"]),
//   value: z
//     .number({ message: "value must be a number" })
//     .positive({ message: "value must be greater than 0" }),
//   min_amount: z.number().min(0).optional(),
//   max_discount: z.number().min(0).nullable().optional(),
//   applies_to: z.enum(["all", "recharge", "package", "deposit"]).optional(),
//   valid_from: z.string().nullable().optional(),
//   valid_to: z.string().nullable().optional(),
//   usage_limit: z.number().int().min(0).optional(),
//   per_customer_limit: z.number().int().min(1).optional(),
//   description: z.string().optional(),
// });
// export type CreateCouponDTO = z.infer<typeof createCouponSchema>;

// // Used for BOTH the full-edit PUT and the status-only PATCH toggle - the
// // frontend calls the same shape for either, just with fewer fields set
// // for the toggle case.
// export const updateCouponSchema = z.object({
//   code: z
//     .string()
//     .min(3)
//     .transform((v) => v.toUpperCase().trim())
//     .optional(),
//   type: z.enum(["percent", "flat"]).optional(),
//   value: z.number().positive().optional(),
//   min_amount: z.number().min(0).optional(),
//   max_discount: z.number().min(0).nullable().optional(),
//   applies_to: z.enum(["all", "recharge", "package", "deposit"]).optional(),
//   valid_from: z.string().nullable().optional(),
//   valid_to: z.string().nullable().optional(),
//   usage_limit: z.number().int().min(0).optional(),
//   per_customer_limit: z.number().int().min(1).optional(),
//   description: z.string().optional(),
//   status: z.enum(["active", "inactive"]).optional(),
// });
// export type UpdateCouponDTO = z.infer<typeof updateCouponSchema>;

// // The dry-run check a cashier's checkout screen calls before applying a
// // code. Does NOT consume usage - see recordUsage() in the service for
// // the step that actually marks it used, called only after a sale
// // genuinely completes. customerId is optional - a brand-new customer
// // being created doesn't exist yet at the moment a coupon is applied
// // during signup, so per_customer_limit genuinely can't (and doesn't
// // need to) be checked there.
// export const validateCouponSchema = z.object({
//   code: z.string({ message: "code is required" }).min(1),
//   amount: z
//     .number({ message: "amount must be a number" })
//     .positive({ message: "amount must be greater than 0" }),
//   applies_to: z.enum(["recharge", "package", "deposit"]).optional(),
//   customerId: z.string().uuid().optional(),
// });
// export type ValidateCouponDTO = z.infer<typeof validateCouponSchema>;

// // NEW - the body for POST /coupons/:id/use. customerId is required here
// // (unlike validate) since usage is only ever recorded after a real sale
// // completes, by which point the customer definitely exists.
// export const recordCouponUsageSchema = z.object({
//   customerId: z.string({ message: "customerId is required" }).uuid(),
//   cardId: z.string().uuid().nullable().optional(),
// });
// export type RecordCouponUsageDTO = z.infer<typeof recordCouponUsageSchema>;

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
  // NEW - which branch this coupon is scoped to. Omitted/null means
  // "All Branches" (the only behavior that existed before this field)
  // - a tenant_super_admin can use that; a location_admin's request
  // always ends up scoped to their own branch regardless of what they
  // send here (coupon.service.ts's resolveLocationId enforces that).
  location_id: z.string().uuid().nullable().optional(),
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
  // NEW - same meaning as createCouponSchema's own field. Omitting
  // this key entirely leaves the coupon's existing branch scope
  // untouched (coupon.service.ts only resolves/changes it when the
  // key is actually present in the request body).
  location_id: z.string().uuid().nullable().optional(),
});
export type UpdateCouponDTO = z.infer<typeof updateCouponSchema>;

// The dry-run check a cashier's checkout screen calls before applying a
// code. Does NOT consume usage - see recordUsage() in the service for
// the step that actually marks it used, called only after a sale
// genuinely completes. customerId is optional - a brand-new customer
// being created doesn't exist yet at the moment a coupon is applied
// during signup, so per_customer_limit genuinely can't (and doesn't
// need to) be checked there.
export const validateCouponSchema = z.object({
  code: z.string({ message: "code is required" }).min(1),
  amount: z
    .number({ message: "amount must be a number" })
    .positive({ message: "amount must be greater than 0" }),
  applies_to: z.enum(["recharge", "package", "deposit"]).optional(),
  customerId: z.string().uuid().optional(),
  // NEW - which branch this sale is actually happening at, so a
  // branch-scoped coupon can be rejected outside its own branch. The
  // cashier's checkout screen already knows its own locationId (it's
  // already sending it for the sale itself), so this is just passed
  // alongside the existing fields - optional so an older client that
  // doesn't send it yet still gets today's behavior (no branch check).
  locationId: z.string().uuid().optional(),
});
export type ValidateCouponDTO = z.infer<typeof validateCouponSchema>;

// NEW - the body for POST /coupons/:id/use. customerId is required here
// (unlike validate) since usage is only ever recorded after a real sale
// completes, by which point the customer definitely exists.
export const recordCouponUsageSchema = z.object({
  customerId: z.string({ message: "customerId is required" }).uuid(),
  cardId: z.string().uuid().nullable().optional(),
});
export type RecordCouponUsageDTO = z.infer<typeof recordCouponUsageSchema>;
