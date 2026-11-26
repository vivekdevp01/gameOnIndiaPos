// // import { z } from "zod";

// // export const loginSchema = z.object({
// //   username: z
// //     .string({ message: "Username must be a string" })
// //     .min(1, { message: "Username is required" }),
// //   password: z
// //     .string({ message: "Password must be a string" })
// //     .min(1, { message: "Password is required" }),
// // });

// // export type LoginDTO = z.infer<typeof loginSchema>;

// import { z } from "zod";

// export const loginSchema = z.object({
//   username: z
//     .string({ message: "Username must be a string" })
//     .min(1, { message: "Username is required" }),
//   password: z
//     .string({ message: "Password must be a string" })
//     .min(1, { message: "Password is required" }),
//   // NEW, both optional - existing clients keep working without them.
//   // `tenant` = the company code (slug); `scope: "platform"` = the platform
//   // admin sign-in page (matches only platform staff).
//   tenant: z.string().trim().min(1).max(80).optional(),
//   scope: z.enum(["platform"]).optional(),
// });

// export type LoginDTO = z.infer<typeof loginSchema>;

// import { z } from "zod";

// export const loginSchema = z.object({
//   username: z
//     .string({ message: "Username must be a string" })
//     .min(1, { message: "Username is required" }),
//   password: z
//     .string({ message: "Password must be a string" })
//     .min(1, { message: "Password is required" }),
// });

// export type LoginDTO = z.infer<typeof loginSchema>;

import { z } from "zod";

export const loginSchema = z.object({
  username: z
    .string({ message: "Username must be a string" })
    .min(1, { message: "Username is required" }),
  password: z
    .string({ message: "Password must be a string" })
    .min(1, { message: "Password is required" }),
  // NEW, both optional - existing clients keep working without them.
  // `tenant` = the company code (slug); `scope: "platform"` = the platform
  // admin sign-in page (matches only platform staff).
  tenant: z.string().trim().min(1).max(80).optional(),
  scope: z.enum(["platform"]).optional(),
  // Company code remembered on this device. Only a tie-breaker when several
  // companies share a Login ID; ignored if wrong.
  hint: z.string().trim().min(1).max(80).optional(),
});

export type LoginDTO = z.infer<typeof loginSchema>;
