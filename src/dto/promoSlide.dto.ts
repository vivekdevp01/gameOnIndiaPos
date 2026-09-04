import { z } from "zod";

export const createPromoSlideSchema = z.object({
  locationId: z.string().uuid().nullable().optional(),
  title: z.string().min(1).max(150),
  subtitle: z.string().max(255).nullable().optional(),
  imageUrl: z.string().url(),
  displayOrder: z.number().int().optional(),
});

export const updatePromoSlideSchema = z.object({
  locationId: z.string().uuid().nullable().optional(),
  title: z.string().min(1).max(150).optional(),
  subtitle: z.string().max(255).nullable().optional(),
  imageUrl: z.string().url().optional(),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export type CreatePromoSlideDTO = z.infer<typeof createPromoSlideSchema>;
export type UpdatePromoSlideDTO = z.infer<typeof updatePromoSlideSchema>;
