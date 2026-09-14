// // // // // dto/platform.dto.ts
// // // // import { z } from "zod";

// // // // export const createPlanSchema = z.object({
// // // //   id: z
// // // //     .string()
// // // //     .min(2)
// // // //     .max(50)
// // // //     .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
// // // //   label: z.string().min(1).max(100),
// // // //   price: z.number().nonnegative(),
// // // //   features: z.array(z.string().min(1)).default([]),
// // // //   displayOrder: z.number().int().optional(),
// // // // });
// // // // export type CreatePlanDTO = z.infer<typeof createPlanSchema>;

// // // // export const updatePlanSchema = z.object({
// // // //   label: z.string().min(1).max(100).optional(),
// // // //   price: z.number().nonnegative().optional(),
// // // //   features: z.array(z.string().min(1)).optional(),
// // // //   displayOrder: z.number().int().optional(),
// // // //   isActive: z.boolean().optional(),
// // // // });
// // // // export type UpdatePlanDTO = z.infer<typeof updatePlanSchema>;

// // // // export const createTenantSchema = z.object({
// // // //   company_name: z.string().min(1),
// // // //   plan: z.string().min(1),
// // // //   admin_name: z.string().min(1),
// // // //   admin_email: z.string().email(),
// // // //   admin_password: z.string().min(6),
// // // //   logo_url: z.string().url().optional().or(z.literal("")),
// // // //   primary_color: z.string().optional(),
// // // //   contact_phone: z.string().optional(),
// // // // });
// // // // export type CreateTenantDTO = z.infer<typeof createTenantSchema>;

// // // // export const updateTenantSchema = z.object({
// // // //   company_name: z.string().min(1).optional(),
// // // //   plan: z.string().min(1).optional(),
// // // //   status: z.enum(["active", "suspended", "cancelled"]).optional(),
// // // //   logo_url: z.string().optional(),
// // // //   primary_color: z.string().optional(),
// // // //   contact_email: z.string().email().optional().or(z.literal("")),
// // // //   contact_phone: z.string().optional(),
// // // // });
// // // // export type UpdateTenantDTO = z.infer<typeof updateTenantSchema>;

// // // // dto/platform.dto.ts
// // // import { z } from "zod";

// // // // NEW - the fixed, known set of feature keys a plan can include.
// // // // Checkboxes on the frontend are built directly from this list -
// // // // keeping it here means backend and frontend can never drift out of
// // // // sync on what a valid feature key even is.
// // // export const AVAILABLE_FEATURES = [
// // //   { key: "multi_branch", label: "Multiple Branches" },
// // //   { key: "unlimited_staff", label: "Unlimited Staff Accounts" },
// // //   { key: "bookings", label: "Bookings & Party Requests" },
// // //   { key: "automation", label: "Automation Rules & Scheduling" },
// // //   { key: "advanced_reports", label: "Advanced Reports & Exports" },
// // //   { key: "multi_gstin", label: "Multi-GSTIN Invoicing" },
// // //   { key: "custom_branding", label: "Custom Branding" },
// // //   { key: "priority_support", label: "Priority Support" },
// // //   { key: "api_access", label: "API Access" },
// // // ] as const;

// // // export const createPlanSchema = z.object({
// // //   id: z
// // //     .string()
// // //     .min(2)
// // //     .max(50)
// // //     .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
// // //   label: z.string().min(1).max(100),
// // //   price: z.number().nonnegative(),
// // //   features: z.array(z.string().min(1)).default([]),
// // //   displayOrder: z.number().int().optional(),
// // //   // NEW - real plan controls
// // //   trialDays: z.number().int().min(0).optional(),
// // //   maxBranches: z.number().int().positive().nullable().optional(),
// // //   maxUsers: z.number().int().positive().nullable().optional(),
// // // });
// // // export type CreatePlanDTO = z.infer<typeof createPlanSchema>;

// // // export const updatePlanSchema = z.object({
// // //   label: z.string().min(1).max(100).optional(),
// // //   price: z.number().nonnegative().optional(),
// // //   features: z.array(z.string().min(1)).optional(),
// // //   displayOrder: z.number().int().optional(),
// // //   isActive: z.boolean().optional(),
// // //   trialDays: z.number().int().min(0).optional(),
// // //   maxBranches: z.number().int().positive().nullable().optional(),
// // //   maxUsers: z.number().int().positive().nullable().optional(),
// // // });
// // // export type UpdatePlanDTO = z.infer<typeof updatePlanSchema>;

// // // export const createTenantSchema = z.object({
// // //   company_name: z.string().min(1),
// // //   plan: z.string().min(1),
// // //   admin_name: z.string().min(1),
// // //   admin_email: z.string().email(),
// // //   admin_password: z.string().min(6),
// // //   logo_url: z.string().url().optional().or(z.literal("")),
// // //   primary_color: z.string().optional(),
// // //   contact_phone: z.string().optional(),
// // // });
// // // export type CreateTenantDTO = z.infer<typeof createTenantSchema>;

// // // export const updateTenantSchema = z.object({
// // //   company_name: z.string().min(1).optional(),
// // //   plan: z.string().min(1).optional(),
// // //   status: z.enum(["active", "suspended", "cancelled"]).optional(),
// // //   logo_url: z.string().optional(),
// // //   primary_color: z.string().optional(),
// // //   contact_email: z.string().email().optional().or(z.literal("")),
// // //   contact_phone: z.string().optional(),
// // //   // NEW - subscription management
// // //   subscription_expires_at: z.string().datetime().optional().or(z.literal("")),
// // //   is_internal: z.boolean().optional(),
// // // });
// // // export type UpdateTenantDTO = z.infer<typeof updateTenantSchema>;

// // // // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action
// // // // buttons use this, rather than making the platform admin manually
// // // // pick an exact date every time a payment comes in.
// // // export const extendSubscriptionSchema = z.object({
// // //   days: z.number().int().positive(),
// // // });
// // // export type ExtendSubscriptionDTO = z.infer<typeof extendSubscriptionSchema>;

// // // // NEW - bulk tenant actions, for selecting multiple rows in the
// // // // Tenants table and acting on all of them at once.
// // // export const bulkTenantActionSchema = z
// // //   .object({
// // //     tenantIds: z.array(z.string().uuid()).min(1),
// // //     action: z.enum(["suspend", "reactivate", "change-plan"]),
// // //     newPlan: z.string().min(1).optional(),
// // //   })
// // //   .refine((data) => data.action !== "change-plan" || !!data.newPlan, {
// // //     message: "newPlan is required when action is 'change-plan'",
// // //     path: ["newPlan"],
// // //   });
// // // export type BulkTenantActionDTO = z.infer<typeof bulkTenantActionSchema>;

// // // dto/platform.dto.ts
// // import { z } from "zod";

// // // NEW - the fixed, known set of feature keys a plan can include.
// // // Checkboxes on the frontend are built directly from this list -
// // // keeping it here means backend and frontend can never drift out of
// // // sync on what a valid feature key even is.
// // export const AVAILABLE_FEATURES = [
// //   { key: "multi_branch", label: "Multiple Branches" },
// //   { key: "unlimited_staff", label: "Unlimited Staff Accounts" },
// //   { key: "bookings", label: "Bookings & Party Requests" },
// //   { key: "automation", label: "Automation Rules & Scheduling" },
// //   { key: "advanced_reports", label: "Advanced Reports & Exports" },
// //   { key: "multi_gstin", label: "Multi-GSTIN Invoicing" },
// //   { key: "custom_branding", label: "Custom Branding" },
// //   { key: "priority_support", label: "Priority Support" },
// //   { key: "api_access", label: "API Access" },
// // ] as const;

// // export const createPlanSchema = z.object({
// //   id: z
// //     .string()
// //     .min(2)
// //     .max(50)
// //     .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
// //   label: z.string().min(1).max(100),
// //   price: z.number().nonnegative(),
// //   features: z.array(z.string().min(1)).default([]),
// //   displayOrder: z.number().int().optional(),
// //   // NEW - real plan controls
// //   trialDays: z.number().int().min(0).optional(),
// //   maxBranches: z.number().int().positive().nullable().optional(),
// //   maxUsers: z.number().int().positive().nullable().optional(),
// // });
// // export type CreatePlanDTO = z.infer<typeof createPlanSchema>;

// // export const updatePlanSchema = z.object({
// //   label: z.string().min(1).max(100).optional(),
// //   price: z.number().nonnegative().optional(),
// //   features: z.array(z.string().min(1)).optional(),
// //   displayOrder: z.number().int().optional(),
// //   isActive: z.boolean().optional(),
// //   trialDays: z.number().int().min(0).optional(),
// //   maxBranches: z.number().int().positive().nullable().optional(),
// //   maxUsers: z.number().int().positive().nullable().optional(),
// // });
// // export type UpdatePlanDTO = z.infer<typeof updatePlanSchema>;

// // export const createTenantSchema = z.object({
// //   company_name: z.string().min(1),
// //   plan: z.string().min(1),
// //   admin_name: z.string().min(1),
// //   admin_email: z.string().email(),
// //   admin_password: z.string().min(6),
// //   logo_url: z.string().url().optional().or(z.literal("")),
// //   primary_color: z.string().optional(),
// //   contact_phone: z.string().optional(),
// // });
// // export type CreateTenantDTO = z.infer<typeof createTenantSchema>;

// // export const updateTenantSchema = z.object({
// //   company_name: z.string().min(1).optional(),
// //   plan: z.string().min(1).optional(),
// //   status: z.enum(["active", "suspended", "cancelled"]).optional(),
// //   logo_url: z.string().optional(),
// //   primary_color: z.string().optional(),
// //   contact_email: z.string().email().optional().or(z.literal("")),
// //   contact_phone: z.string().optional(),
// //   // NEW - subscription management
// //   subscription_expires_at: z.string().datetime().optional().or(z.literal("")),
// //   is_internal: z.boolean().optional(),
// // });
// // export type UpdateTenantDTO = z.infer<typeof updateTenantSchema>;

// // // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action
// // // buttons use this, rather than making the platform admin manually
// // // pick an exact date every time a payment comes in.
// // export const extendSubscriptionSchema = z.object({
// //   days: z.number().int().positive(),
// // });
// // export type ExtendSubscriptionDTO = z.infer<typeof extendSubscriptionSchema>;

// // // NEW - bulk tenant actions, for selecting multiple rows in the
// // // Tenants table and acting on all of them at once.
// // export const bulkTenantActionSchema = z.object({
// //   tenantIds: z.array(z.string().uuid()).min(1),
// //   action: z.enum(["suspend", "reactivate", "change-plan"]),
// //   newPlan: z.string().min(1).optional(),
// // }).refine(
// //   (data) => data.action !== "change-plan" || !!data.newPlan,
// //   { message: "newPlan is required when action is 'change-plan'", path: ["newPlan"] },
// // );
// // export type BulkTenantActionDTO = z.infer<typeof bulkTenantActionSchema>;

// // // NEW - recording a real payment. periodStart/periodEnd are computed
// // // server-side from monthsPaid, not trusted from the client - a
// // // platform admin says "they paid for 3 months", the server decides
// // // what dates that actually covers based on the tenant's current
// // // subscription_expires_at.
// // export const recordPaymentSchema = z.object({
// //   amount: z.number().nonnegative(),
// //   monthsPaid: z.number().int().positive(),
// //   paymentMethod: z.string().optional(),
// //   notes: z.string().optional(),
// // });
// // export type RecordPaymentDTO = z.infer<typeof recordPaymentSchema>;
// // dto/platform.dto.ts
// import { z } from "zod";

// // NEW - the fixed, known set of feature keys a plan can include.
// // Checkboxes on the frontend are built directly from this list -
// // keeping it here means backend and frontend can never drift out of
// // sync on what a valid feature key even is.
// export const AVAILABLE_FEATURES = [
//   { key: "multi_branch", label: "Multiple Branches" },
//   { key: "unlimited_staff", label: "Unlimited Staff Accounts" },
//   { key: "bookings", label: "Bookings & Party Requests" },
//   { key: "automation", label: "Automation Rules & Scheduling" },
//   { key: "advanced_reports", label: "Advanced Reports & Exports" },
//   { key: "multi_gstin", label: "Multi-GSTIN Invoicing" },
//   { key: "custom_branding", label: "Custom Branding" },
//   { key: "priority_support", label: "Priority Support" },
//   { key: "api_access", label: "API Access" },
//   // NEW
//   { key: "gst_invoicing", label: "GST Invoicing" },
//   { key: "soft_play", label: "Soft Play Display" },
//   { key: "coupons", label: "Discount Coupons" },
//   { key: "inventory_management", label: "Inventory Management" },
// ] as const;

// export const createPlanSchema = z.object({
//   id: z
//     .string()
//     .min(2)
//     .max(50)
//     .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
//   label: z.string().min(1).max(100),
//   price: z.number().nonnegative(),
//   features: z.array(z.string().min(1)).default([]),
//   displayOrder: z.number().int().optional(),
//   // NEW - real plan controls
//   trialDays: z.number().int().min(0).optional(),
//   maxBranches: z.number().int().positive().nullable().optional(),
//   maxUsers: z.number().int().positive().nullable().optional(),
// });
// export type CreatePlanDTO = z.infer<typeof createPlanSchema>;

// export const updatePlanSchema = z.object({
//   label: z.string().min(1).max(100).optional(),
//   price: z.number().nonnegative().optional(),
//   features: z.array(z.string().min(1)).optional(),
//   displayOrder: z.number().int().optional(),
//   isActive: z.boolean().optional(),
//   trialDays: z.number().int().min(0).optional(),
//   maxBranches: z.number().int().positive().nullable().optional(),
//   maxUsers: z.number().int().positive().nullable().optional(),
// });
// export type UpdatePlanDTO = z.infer<typeof updatePlanSchema>;

// export const createTenantSchema = z.object({
//   company_name: z.string().min(1),
//   plan: z.string().min(1),
//   admin_name: z.string().min(1),
//   admin_email: z.string().email(),
//   admin_password: z.string().min(6),
//   logo_url: z.string().url().optional().or(z.literal("")),
//   primary_color: z.string().optional(),
//   contact_phone: z.string().optional(),
// });
// export type CreateTenantDTO = z.infer<typeof createTenantSchema>;

// export const updateTenantSchema = z.object({
//   company_name: z.string().min(1).optional(),
//   plan: z.string().min(1).optional(),
//   status: z.enum(["active", "suspended", "cancelled"]).optional(),
//   logo_url: z.string().optional(),
//   primary_color: z.string().optional(),
//   contact_email: z.string().email().optional().or(z.literal("")),
//   contact_phone: z.string().optional(),
//   // NEW - subscription management
//   subscription_expires_at: z.string().datetime().optional().or(z.literal("")),
//   is_internal: z.boolean().optional(),
// });
// export type UpdateTenantDTO = z.infer<typeof updateTenantSchema>;

// // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action
// // buttons use this, rather than making the platform admin manually
// // pick an exact date every time a payment comes in.
// export const extendSubscriptionSchema = z.object({
//   days: z.number().int().positive(),
// });
// export type ExtendSubscriptionDTO = z.infer<typeof extendSubscriptionSchema>;

// // NEW - bulk tenant actions, for selecting multiple rows in the
// // Tenants table and acting on all of them at once.
// export const bulkTenantActionSchema = z
//   .object({
//     tenantIds: z.array(z.string().uuid()).min(1),
//     action: z.enum(["suspend", "reactivate", "change-plan"]),
//     newPlan: z.string().min(1).optional(),
//   })
//   .refine((data) => data.action !== "change-plan" || !!data.newPlan, {
//     message: "newPlan is required when action is 'change-plan'",
//     path: ["newPlan"],
//   });
// export type BulkTenantActionDTO = z.infer<typeof bulkTenantActionSchema>;

// // NEW - recording a real payment. periodStart/periodEnd are computed
// // server-side from monthsPaid, not trusted from the client - a
// // platform admin says "they paid for 3 months", the server decides
// // what dates that actually covers based on the tenant's current
// // subscription_expires_at.
// export const recordPaymentSchema = z.object({
//   amount: z.number().nonnegative(),
//   monthsPaid: z.number().int().positive(),
//   paymentMethod: z.string().optional(),
//   notes: z.string().optional(),
// });
// export type RecordPaymentDTO = z.infer<typeof recordPaymentSchema>;

// dto/platform.dto.ts
import { z } from "zod";

// NEW - the fixed, known set of feature keys a plan can include.
// Checkboxes on the frontend are built directly from this list -
// keeping it here means backend and frontend can never drift out of
// sync on what a valid feature key even is.
export const AVAILABLE_FEATURES = [
  { key: "multi_branch", label: "Multiple Branches" },
  { key: "unlimited_staff", label: "Unlimited Staff Accounts" },
  { key: "bookings", label: "Bookings & Party Requests" },
  { key: "automation", label: "Automation Rules & Scheduling" },
  { key: "advanced_reports", label: "Advanced Reports & Exports" },
  { key: "multi_gstin", label: "Multi-GSTIN Invoicing" },
  { key: "custom_branding", label: "Custom Branding" },
  { key: "priority_support", label: "Priority Support" },
  { key: "api_access", label: "API Access" },
  // NEW
  { key: "gst_invoicing", label: "GST Invoicing" },
  { key: "soft_play", label: "Soft Play Display" },
  { key: "coupons", label: "Discount Coupons" },
  { key: "inventory_management", label: "Inventory Management" },
  { key: "expense_management", label: "Expense Management" },
] as const;

export const createPlanSchema = z.object({
  id: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
  label: z.string().min(1).max(100),
  price: z.number().nonnegative(),
  features: z.array(z.string().min(1)).default([]),
  displayOrder: z.number().int().optional(),
  // NEW - real plan controls
  trialDays: z.number().int().min(0).optional(),
  maxBranches: z.number().int().positive().nullable().optional(),
  maxUsers: z.number().int().positive().nullable().optional(),
});
export type CreatePlanDTO = z.infer<typeof createPlanSchema>;

export const updatePlanSchema = z.object({
  label: z.string().min(1).max(100).optional(),
  price: z.number().nonnegative().optional(),
  features: z.array(z.string().min(1)).optional(),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  trialDays: z.number().int().min(0).optional(),
  maxBranches: z.number().int().positive().nullable().optional(),
  maxUsers: z.number().int().positive().nullable().optional(),
});
export type UpdatePlanDTO = z.infer<typeof updatePlanSchema>;

export const createTenantSchema = z.object({
  company_name: z.string().min(1),
  plan: z.string().min(1),
  admin_name: z.string().min(1),
  admin_email: z.string().email(),
  admin_password: z.string().min(6),
  logo_url: z.string().url().optional().or(z.literal("")),
  primary_color: z.string().optional(),
  contact_phone: z.string().optional(),
});
export type CreateTenantDTO = z.infer<typeof createTenantSchema>;

export const updateTenantSchema = z.object({
  company_name: z.string().min(1).optional(),
  plan: z.string().min(1).optional(),
  status: z.enum(["active", "suspended", "cancelled"]).optional(),
  logo_url: z.string().optional(),
  primary_color: z.string().optional(),
  contact_email: z.string().email().optional().or(z.literal("")),
  contact_phone: z.string().optional(),
  // NEW - subscription management
  subscription_expires_at: z.string().datetime().optional().or(z.literal("")),
  is_internal: z.boolean().optional(),
});
export type UpdateTenantDTO = z.infer<typeof updateTenantSchema>;

// NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action
// buttons use this, rather than making the platform admin manually
// pick an exact date every time a payment comes in.
export const extendSubscriptionSchema = z.object({
  days: z.number().int().positive(),
});
export type ExtendSubscriptionDTO = z.infer<typeof extendSubscriptionSchema>;

// NEW - bulk tenant actions, for selecting multiple rows in the
// Tenants table and acting on all of them at once.
export const bulkTenantActionSchema = z
  .object({
    tenantIds: z.array(z.string().uuid()).min(1),
    action: z.enum(["suspend", "reactivate", "change-plan"]),
    newPlan: z.string().min(1).optional(),
  })
  .refine((data) => data.action !== "change-plan" || !!data.newPlan, {
    message: "newPlan is required when action is 'change-plan'",
    path: ["newPlan"],
  });
export type BulkTenantActionDTO = z.infer<typeof bulkTenantActionSchema>;

// NEW - recording a real payment. periodStart/periodEnd are computed
// server-side from monthsPaid, not trusted from the client - a
// platform admin says "they paid for 3 months", the server decides
// what dates that actually covers based on the tenant's current
// subscription_expires_at.
export const recordPaymentSchema = z.object({
  amount: z.number().nonnegative(),
  monthsPaid: z.number().int().positive(),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
});
export type RecordPaymentDTO = z.infer<typeof recordPaymentSchema>;
