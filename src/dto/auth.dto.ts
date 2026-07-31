import { z } from "zod";

export const loginSchema = z.object({
  username: z
    .string({ message: "Username must be a string" })
    .min(1, { message: "Username is required" }),
  password: z
    .string({ message: "Password must be a string" })
    .min(1, { message: "Password is required" }),
});

export type LoginDTO = z.infer<typeof loginSchema>;
