import { z } from "zod";

export const createTenantSchema = z.object({
  name: z.string().min(2).max(150),
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "slug must be lowercase letters, numbers, and hyphens only"),
  billingEmail: z.string().email().optional(),
  plan: z.enum(["trial", "basic", "pro", "enterprise"]).optional(),
  timezone: z.string().optional(),
});

export type CreateTenantDTO = z.infer<typeof createTenantSchema>;

export const updateTenantSchema = createTenantSchema.partial();

export type UpdateTenantDTO = z.infer<typeof updateTenantSchema>;