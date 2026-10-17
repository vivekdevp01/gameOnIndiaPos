// import { z } from "zod";

// export const createCustomerSchema = z.object({
//   name: z
//     .string({ message: "Name must be a string" })
//     .min(2, { message: "Name must be at least 2 characters" }),
//   phone: z
//     .string({ message: "Phone must be a string" })
//     .min(10, { message: "Phone must be at least 10 digits" })
//     .max(20, { message: "Phone must be at most 20 characters" }),
//   email: z
//     .string({ message: "Email must be a string" })
//     .email({ message: "Email must be a valid email address" })
//     .optional(),
//   dob: z
//     .string({ message: "DOB must be a string in YYYY-MM-DD format" })
//     .optional(),
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
// });

// export type CreateCustomerDTO = z.infer<typeof createCustomerSchema>;

// export const updateCustomerSchema = createCustomerSchema
//   .omit({ locationId: true }) // which branch registered a customer never changes after creation
//   .partial();

// export type UpdateCustomerDTO = z.infer<typeof updateCustomerSchema>;

import { z } from "zod";

export const createCustomerSchema = z.object({
  name: z
    .string({ message: "Name must be a string" })
    .min(2, { message: "Name must be at least 2 characters" }),
  phone: z
    .string({ message: "Phone must be a string" })
    .min(10, { message: "Phone must be at least 10 digits" })
    .max(20, { message: "Phone must be at most 20 characters" }),
  email: z
    .string({ message: "Email must be a string" })
    .email({ message: "Email must be a valid email address" })
    .optional(),
  // FIXED - DOB is now mandatory for every new customer, not
  // optional. Also validated against the actual YYYY-MM-DD shape
  // instead of accepting any string - a free-typed entry in the
  // frontend's new manual-entry field could otherwise send something
  // like "15/03/2010" straight through to a DATEONLY column.
  dob: z
    .string({ message: "DOB is required (YYYY-MM-DD)" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
});

export type CreateCustomerDTO = z.infer<typeof createCustomerSchema>;

export const updateCustomerSchema = createCustomerSchema
  .omit({ locationId: true }) // which branch registered a customer never changes after creation
  .partial();

export type UpdateCustomerDTO = z.infer<typeof updateCustomerSchema>;
