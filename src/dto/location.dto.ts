import { z } from "zod";

// tenantId is deliberately NOT a field in this schema. It must always
// come from the authenticated request context (req.user.tenantId),
// never from the request body - otherwise any client could pass a
// different tenantId and write into another company's data.

export const createLocationSchema = z.object({
  name: z
    .string({ message: "Location name must be a string" })
    .min(2, { message: "Location name must be at least 2 characters" })
    .max(150, { message: "Location name must be at most 150 characters" }),

  city: z
    .string({ message: "City must be a string" })
    .min(2, { message: "City must be at least 2 characters" })
    .max(100, { message: "City must be at most 100 characters" }),

  address: z
    .string({ message: "Address must be a string" })
    .max(255, { message: "Address must be at most 255 characters" })
    .optional(),

  status: z
    .enum(["active", "inactive"], {
      message: "Status must be either active or inactive",
    })
    .optional(),
});
export const updateVipThresholdSchema = z.object({
  vipThreshold: z
    .number({ message: "vipThreshold must be a number" })
    .positive({ message: "vipThreshold must be greater than 0" }),
});

export type UpdateVipThresholdDTO = z.infer<typeof updateVipThresholdSchema>;

export type CreateLocationDTO = z.infer<typeof createLocationSchema>;

export const updateLocationSchema = createLocationSchema.partial();

export type UpdateLocationDTO = z.infer<typeof updateLocationSchema>;
