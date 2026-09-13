// dto/platform.dto.ts
import { z } from "zod";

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
});
export type CreatePlanDTO = z.infer<typeof createPlanSchema>;

export const updatePlanSchema = z.object({
  label: z.string().min(1).max(100).optional(),
  price: z.number().nonnegative().optional(),
  features: z.array(z.string().min(1)).optional(),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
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
});
export type UpdateTenantDTO = z.infer<typeof updateTenantSchema>;
