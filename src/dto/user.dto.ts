import { z } from "zod";

// Role is deliberately restricted here - creating another tenant_super_admin
// or a platform_admin is NOT something this endpoint should ever allow,
// even for a tenant super admin. That has to happen through a separate,
// more tightly controlled path (or manually), not self-service creation.
export const createUserSchema = z.object({
  name: z
    .string({ message: "Name must be a string" })
    .min(2, { message: "Name must be at least 2 characters" }),
  username: z
    .string({ message: "Username must be a string" })
    .min(3, { message: "Username must be at least 3 characters" }),
  password: z
    .string({ message: "Password must be a string" })
    .min(8, { message: "Password must be at least 8 characters" }),
  role: z.enum(["location_admin", "cashier"], {
    message: "Role must be location_admin or cashier",
  }),
  locationIds: z
    .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
    .min(1, { message: "At least one location must be assigned" }),
});

export type CreateUserDTO = z.infer<typeof createUserSchema>;
