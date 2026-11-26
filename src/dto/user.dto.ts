// // // import { z } from "zod";

// // // // Role is deliberately restricted here - creating another tenant_super_admin
// // // // or a platform_admin is NOT something this endpoint should ever allow,
// // // // even for a tenant super admin. That has to happen through a separate,
// // // // more tightly controlled path (or manually), not self-service creation.
// // // export const createUserSchema = z.object({
// // //   name: z
// // //     .string({ message: "Name must be a string" })
// // //     .min(2, { message: "Name must be at least 2 characters" }),
// // //   username: z
// // //     .string({ message: "Username must be a string" })
// // //     .min(3, { message: "Username must be at least 3 characters" }),
// // //   password: z
// // //     .string({ message: "Password must be a string" })
// // //     .min(8, { message: "Password must be at least 8 characters" }),
// // //   role: z.enum(["location_admin", "cashier"], {
// // //     message: "Role must be location_admin or cashier",
// // //   }),
// // //   locationIds: z
// // //     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
// // //     .min(1, { message: "At least one location must be assigned" }),
// // //   kioskLocked: z.boolean().optional(), // NEW
// // // });

// // // export type CreateUserDTO = z.infer<typeof createUserSchema>;

// // // // NEW - every field optional (a PATCH only sends what's changing).
// // // // Same role restriction as createUserSchema, for the same reason: this
// // // // endpoint must never be able to turn someone into a tenant_super_admin
// // // // or platform_admin, even on an edit.
// // // export const updateUserSchema = z.object({
// // //   name: z
// // //     .string({ message: "Name must be a string" })
// // //     .min(2, { message: "Name must be at least 2 characters" })
// // //     .optional(),
// // //   username: z
// // //     .string({ message: "Username must be a string" })
// // //     .min(3, { message: "Username must be at least 3 characters" })
// // //     .optional(),
// // //   password: z
// // //     .string({ message: "Password must be a string" })
// // //     .min(8, { message: "Password must be at least 8 characters" })
// // //     .optional(),
// // //   role: z
// // //     .enum(["location_admin", "cashier"], {
// // //       message: "Role must be location_admin or cashier",
// // //     })
// // //     .optional(),
// // //   locationIds: z
// // //     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
// // //     .min(1, { message: "At least one location must be assigned" })
// // //     .optional(),
// // //   kioskLocked: z.boolean().optional(), // NEW
// // // });

// // // export type UpdateUserDTO = z.infer<typeof updateUserSchema>;
// // import { z } from "zod";

// // // Role is deliberately restricted here - creating another tenant_super_admin
// // // or a platform_admin is NOT something this endpoint should ever allow,
// // // even for a tenant super admin. That has to happen through a separate,
// // // more tightly controlled path (or manually), not self-service creation.
// // export const createUserSchema = z.object({
// //   name: z
// //     .string({ message: "Name must be a string" })
// //     .min(2, { message: "Name must be at least 2 characters" }),
// //   username: z
// //     .string({ message: "Username must be a string" })
// //     .min(3, { message: "Username must be at least 3 characters" }),
// //   password: z
// //     .string({ message: "Password must be a string" })
// //     .min(8, { message: "Password must be at least 8 characters" }),
// //   // "controller" is accepted here but the service refuses it until the role
// //   // is switched on (ENABLE_ROLES) and the company is allowed to have one.
// //   role: z.enum(["location_admin", "cashier", "controller"], {
// //     message: "Role must be location_admin, cashier or controller",
// //   }),
// //   locationIds: z
// //     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
// //     .min(1, { message: "At least one location must be assigned" }),
// //   kioskLocked: z.boolean().optional(), // NEW
// // });

// // export type CreateUserDTO = z.infer<typeof createUserSchema>;

// // // NEW - every field optional (a PATCH only sends what's changing).
// // // Same role restriction as createUserSchema, for the same reason: this
// // // endpoint must never be able to turn someone into a tenant_super_admin
// // // or platform_admin, even on an edit.
// // export const updateUserSchema = z.object({
// //   name: z
// //     .string({ message: "Name must be a string" })
// //     .min(2, { message: "Name must be at least 2 characters" })
// //     .optional(),
// //   username: z
// //     .string({ message: "Username must be a string" })
// //     .min(3, { message: "Username must be at least 3 characters" })
// //     .optional(),
// //   password: z
// //     .string({ message: "Password must be a string" })
// //     .min(8, { message: "Password must be at least 8 characters" })
// //     .optional(),
// //   role: z
// //     .enum(["location_admin", "cashier", "controller"], {
// //       message: "Role must be location_admin, cashier or controller",
// //     })
// //     .optional(),
// //   locationIds: z
// //     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
// //     .min(1, { message: "At least one location must be assigned" })
// //     .optional(),
// //   kioskLocked: z.boolean().optional(), // NEW
// // });

// // export type UpdateUserDTO = z.infer<typeof updateUserSchema>;

// // import { z } from "zod";

// // // Role is deliberately restricted here - creating another tenant_super_admin
// // // or a platform_admin is NOT something this endpoint should ever allow,
// // // even for a tenant super admin. That has to happen through a separate,
// // // more tightly controlled path (or manually), not self-service creation.
// // export const createUserSchema = z.object({
// //   name: z
// //     .string({ message: "Name must be a string" })
// //     .min(2, { message: "Name must be at least 2 characters" }),
// //   username: z
// //     .string({ message: "Username must be a string" })
// //     .min(3, { message: "Username must be at least 3 characters" }),
// //   password: z
// //     .string({ message: "Password must be a string" })
// //     .min(8, { message: "Password must be at least 8 characters" }),
// //   role: z.enum(["location_admin", "cashier"], {
// //     message: "Role must be location_admin or cashier",
// //   }),
// //   locationIds: z
// //     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
// //     .min(1, { message: "At least one location must be assigned" }),
// //   kioskLocked: z.boolean().optional(), // NEW
// // });

// // export type CreateUserDTO = z.infer<typeof createUserSchema>;

// // // NEW - every field optional (a PATCH only sends what's changing).
// // // Same role restriction as createUserSchema, for the same reason: this
// // // endpoint must never be able to turn someone into a tenant_super_admin
// // // or platform_admin, even on an edit.
// // export const updateUserSchema = z.object({
// //   name: z
// //     .string({ message: "Name must be a string" })
// //     .min(2, { message: "Name must be at least 2 characters" })
// //     .optional(),
// //   username: z
// //     .string({ message: "Username must be a string" })
// //     .min(3, { message: "Username must be at least 3 characters" })
// //     .optional(),
// //   password: z
// //     .string({ message: "Password must be a string" })
// //     .min(8, { message: "Password must be at least 8 characters" })
// //     .optional(),
// //   role: z
// //     .enum(["location_admin", "cashier"], {
// //       message: "Role must be location_admin or cashier",
// //     })
// //     .optional(),
// //   locationIds: z
// //     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
// //     .min(1, { message: "At least one location must be assigned" })
// //     .optional(),
// //   kioskLocked: z.boolean().optional(), // NEW
// // });

// // export type UpdateUserDTO = z.infer<typeof updateUserSchema>;
// import { z } from "zod";

// // Role is deliberately restricted here - creating another tenant_super_admin
// // or a platform_admin is NOT something this endpoint should ever allow,
// // even for a tenant super admin. That has to happen through a separate,
// // more tightly controlled path (or manually), not self-service creation.
// export const createUserSchema = z.object({
//   name: z
//     .string({ message: "Name must be a string" })
//     .min(2, { message: "Name must be at least 2 characters" }),
//   username: z
//     .string({ message: "Username must be a string" })
//     .trim()
//     .min(3, { message: "Username must be at least 3 characters" })
//     .max(100, { message: "Username must be at most 100 characters" }),
//   password: z
//     .string({ message: "Password must be a string" })
//     .min(8, { message: "Password must be at least 8 characters" }),
//   // "controller" is accepted here but the service refuses it until the role
//   // is switched on (ENABLE_ROLES) and the company is allowed to have one.
//   role: z.enum(["location_admin", "cashier", "controller"], {
//     message: "Role must be location_admin, cashier or controller",
//   }),
//   locationIds: z
//     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
//     .min(1, { message: "At least one location must be assigned" }),
//   kioskLocked: z.boolean().optional(), // NEW
// });

// export type CreateUserDTO = z.infer<typeof createUserSchema>;

// // NEW - every field optional (a PATCH only sends what's changing).
// // Same role restriction as createUserSchema, for the same reason: this
// // endpoint must never be able to turn someone into a tenant_super_admin
// // or platform_admin, even on an edit.
// export const updateUserSchema = z.object({
//   name: z
//     .string({ message: "Name must be a string" })
//     .min(2, { message: "Name must be at least 2 characters" })
//     .optional(),
//   username: z
//     .string({ message: "Username must be a string" })
//     .trim()
//     .min(3, { message: "Username must be at least 3 characters" })
//     .max(100, { message: "Username must be at most 100 characters" })
//     .optional(),
//   password: z
//     .string({ message: "Password must be a string" })
//     .min(8, { message: "Password must be at least 8 characters" })
//     .optional(),
//   role: z
//     .enum(["location_admin", "cashier", "controller"], {
//       message: "Role must be location_admin, cashier or controller",
//     })
//     .optional(),
//   locationIds: z
//     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
//     .min(1, { message: "At least one location must be assigned" })
//     .optional(),
//   kioskLocked: z.boolean().optional(), // NEW
// });

// export type UpdateUserDTO = z.infer<typeof updateUserSchema>;

// // import { z } from "zod";

// // // Role is deliberately restricted here - creating another tenant_super_admin
// // // or a platform_admin is NOT something this endpoint should ever allow,
// // // even for a tenant super admin. That has to happen through a separate,
// // // more tightly controlled path (or manually), not self-service creation.
// // export const createUserSchema = z.object({
// //   name: z
// //     .string({ message: "Name must be a string" })
// //     .min(2, { message: "Name must be at least 2 characters" }),
// //   username: z
// //     .string({ message: "Username must be a string" })
// //     .min(3, { message: "Username must be at least 3 characters" }),
// //   password: z
// //     .string({ message: "Password must be a string" })
// //     .min(8, { message: "Password must be at least 8 characters" }),
// //   role: z.enum(["location_admin", "cashier"], {
// //     message: "Role must be location_admin or cashier",
// //   }),
// //   locationIds: z
// //     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
// //     .min(1, { message: "At least one location must be assigned" }),
// //   kioskLocked: z.boolean().optional(), // NEW
// // });

// // export type CreateUserDTO = z.infer<typeof createUserSchema>;

// // // NEW - every field optional (a PATCH only sends what's changing).
// // // Same role restriction as createUserSchema, for the same reason: this
// // // endpoint must never be able to turn someone into a tenant_super_admin
// // // or platform_admin, even on an edit.
// // export const updateUserSchema = z.object({
// //   name: z
// //     .string({ message: "Name must be a string" })
// //     .min(2, { message: "Name must be at least 2 characters" })
// //     .optional(),
// //   username: z
// //     .string({ message: "Username must be a string" })
// //     .min(3, { message: "Username must be at least 3 characters" })
// //     .optional(),
// //   password: z
// //     .string({ message: "Password must be a string" })
// //     .min(8, { message: "Password must be at least 8 characters" })
// //     .optional(),
// //   role: z
// //     .enum(["location_admin", "cashier"], {
// //       message: "Role must be location_admin or cashier",
// //     })
// //     .optional(),
// //   locationIds: z
// //     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
// //     .min(1, { message: "At least one location must be assigned" })
// //     .optional(),
// //   kioskLocked: z.boolean().optional(), // NEW
// // });

// // export type UpdateUserDTO = z.infer<typeof updateUserSchema>;
// import { z } from "zod";

// // Role is deliberately restricted here - creating another tenant_super_admin
// // or a platform_admin is NOT something this endpoint should ever allow,
// // even for a tenant super admin. That has to happen through a separate,
// // more tightly controlled path (or manually), not self-service creation.
// export const createUserSchema = z.object({
//   name: z
//     .string({ message: "Name must be a string" })
//     .min(2, { message: "Name must be at least 2 characters" }),
//   username: z
//     .string({ message: "Username must be a string" })
//     .min(3, { message: "Username must be at least 3 characters" }),
//   password: z
//     .string({ message: "Password must be a string" })
//     .min(8, { message: "Password must be at least 8 characters" }),
//   // "controller" is accepted here but the service refuses it until the role
//   // is switched on (ENABLE_ROLES) and the company is allowed to have one.
//   role: z.enum(["location_admin", "cashier", "controller"], {
//     message: "Role must be location_admin, cashier or controller",
//   }),
//   locationIds: z
//     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
//     .min(1, { message: "At least one location must be assigned" }),
//   kioskLocked: z.boolean().optional(), // NEW
// });

// export type CreateUserDTO = z.infer<typeof createUserSchema>;

// // NEW - every field optional (a PATCH only sends what's changing).
// // Same role restriction as createUserSchema, for the same reason: this
// // endpoint must never be able to turn someone into a tenant_super_admin
// // or platform_admin, even on an edit.
// export const updateUserSchema = z.object({
//   name: z
//     .string({ message: "Name must be a string" })
//     .min(2, { message: "Name must be at least 2 characters" })
//     .optional(),
//   username: z
//     .string({ message: "Username must be a string" })
//     .min(3, { message: "Username must be at least 3 characters" })
//     .optional(),
//   password: z
//     .string({ message: "Password must be a string" })
//     .min(8, { message: "Password must be at least 8 characters" })
//     .optional(),
//   role: z
//     .enum(["location_admin", "cashier", "controller"], {
//       message: "Role must be location_admin, cashier or controller",
//     })
//     .optional(),
//   locationIds: z
//     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
//     .min(1, { message: "At least one location must be assigned" })
//     .optional(),
//   kioskLocked: z.boolean().optional(), // NEW
// });

// export type UpdateUserDTO = z.infer<typeof updateUserSchema>;

// import { z } from "zod";

// // Role is deliberately restricted here - creating another tenant_super_admin
// // or a platform_admin is NOT something this endpoint should ever allow,
// // even for a tenant super admin. That has to happen through a separate,
// // more tightly controlled path (or manually), not self-service creation.
// export const createUserSchema = z.object({
//   name: z
//     .string({ message: "Name must be a string" })
//     .min(2, { message: "Name must be at least 2 characters" }),
//   username: z
//     .string({ message: "Username must be a string" })
//     .min(3, { message: "Username must be at least 3 characters" }),
//   password: z
//     .string({ message: "Password must be a string" })
//     .min(8, { message: "Password must be at least 8 characters" }),
//   role: z.enum(["location_admin", "cashier"], {
//     message: "Role must be location_admin or cashier",
//   }),
//   locationIds: z
//     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
//     .min(1, { message: "At least one location must be assigned" }),
//   kioskLocked: z.boolean().optional(), // NEW
// });

// export type CreateUserDTO = z.infer<typeof createUserSchema>;

// // NEW - every field optional (a PATCH only sends what's changing).
// // Same role restriction as createUserSchema, for the same reason: this
// // endpoint must never be able to turn someone into a tenant_super_admin
// // or platform_admin, even on an edit.
// export const updateUserSchema = z.object({
//   name: z
//     .string({ message: "Name must be a string" })
//     .min(2, { message: "Name must be at least 2 characters" })
//     .optional(),
//   username: z
//     .string({ message: "Username must be a string" })
//     .min(3, { message: "Username must be at least 3 characters" })
//     .optional(),
//   password: z
//     .string({ message: "Password must be a string" })
//     .min(8, { message: "Password must be at least 8 characters" })
//     .optional(),
//   role: z
//     .enum(["location_admin", "cashier"], {
//       message: "Role must be location_admin or cashier",
//     })
//     .optional(),
//   locationIds: z
//     .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
//     .min(1, { message: "At least one location must be assigned" })
//     .optional(),
//   kioskLocked: z.boolean().optional(), // NEW
// });

// export type UpdateUserDTO = z.infer<typeof updateUserSchema>;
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
    .trim()
    .min(3, { message: "Username must be at least 3 characters" })
    .max(100, { message: "Username must be at most 100 characters" }),
  password: z
    .string({ message: "Password must be a string" })
    // 6 is the shortest any role may have (a cashier); the service applies
    // the real per-role minimum (8 for everyone else).
    .min(6, { message: "Password must be at least 6 characters" }),
  // "controller" is accepted here but the service refuses it until the role
  // is switched on (ENABLE_ROLES) and the company is allowed to have one.
  role: z.enum(["location_admin", "cashier", "controller"], {
    message: "Role must be location_admin, cashier or controller",
  }),
  locationIds: z
    .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
    .min(1, { message: "At least one location must be assigned" }),
  kioskLocked: z.boolean().optional(), // NEW
});

export type CreateUserDTO = z.infer<typeof createUserSchema>;

// NEW - every field optional (a PATCH only sends what's changing).
// Same role restriction as createUserSchema, for the same reason: this
// endpoint must never be able to turn someone into a tenant_super_admin
// or platform_admin, even on an edit.
export const updateUserSchema = z.object({
  name: z
    .string({ message: "Name must be a string" })
    .min(2, { message: "Name must be at least 2 characters" })
    .optional(),
  username: z
    .string({ message: "Username must be a string" })
    .trim()
    .min(3, { message: "Username must be at least 3 characters" })
    .max(100, { message: "Username must be at most 100 characters" })
    .optional(),
  password: z
    .string({ message: "Password must be a string" })
    .min(6, { message: "Password must be at least 6 characters" })
    .optional(),
  role: z
    .enum(["location_admin", "cashier", "controller"], {
      message: "Role must be location_admin, cashier or controller",
    })
    .optional(),
  locationIds: z
    .array(z.string().uuid({ message: "Each locationId must be a valid UUID" }))
    .min(1, { message: "At least one location must be assigned" })
    .optional(),
  kioskLocked: z.boolean().optional(), // NEW
});

export type UpdateUserDTO = z.infer<typeof updateUserSchema>;
