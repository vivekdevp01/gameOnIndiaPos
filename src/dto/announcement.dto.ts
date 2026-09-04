import { z } from "zod";

export const ANNOUNCEMENT_TYPES = ["new_store", "event", "offer"] as const;

export const createAnnouncementSchema = z.object({
  locationId: z.string().uuid().nullable().optional(),
  title: z.string().min(1).max(150),
  body: z.string().min(1),
  type: z.enum(ANNOUNCEMENT_TYPES).default("offer"),
  imageUrl: z.string().url().nullable().optional(),
  // Omit to publish immediately; set a future date to schedule it.
  publishedAt: z.string().datetime().optional(),
});

export const updateAnnouncementSchema = z.object({
  locationId: z.string().uuid().nullable().optional(),
  title: z.string().min(1).max(150).optional(),
  body: z.string().min(1).optional(),
  type: z.enum(ANNOUNCEMENT_TYPES).optional(),
  imageUrl: z.string().url().nullable().optional(),
  isActive: z.boolean().optional(),
  publishedAt: z.string().datetime().optional(),
});

export type CreateAnnouncementDTO = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementDTO = z.infer<typeof updateAnnouncementSchema>;
