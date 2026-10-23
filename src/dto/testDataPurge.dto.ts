// dto/testDataPurge.dto.ts
import { z } from "zod";

// The super admin must type the customer's name exactly (checked in the
// service) and give a real reason - this is the permanent-removal action.
export const purgeCustomerSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, "Reason must be at least 10 characters")
    .max(500),
  confirmName: z
    .string()
    .trim()
    .min(1, "Type the customer's name to confirm")
    .max(200),
});

export type PurgeCustomerDTO = z.infer<typeof purgeCustomerSchema>;
