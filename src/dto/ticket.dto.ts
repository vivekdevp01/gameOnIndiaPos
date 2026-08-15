import { z } from "zod";

export const addTicketsSchema = z.object({
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
  amountTickets: z
    .number({ message: "amountTickets must be a number" })
    .int({ message: "Tickets must be a whole number" })
    .positive({ message: "Enter at least 1 ticket" })
    .max(100000, {
      message: "That's more than 100,000 tickets - check the amount",
    }),
  reason: z.enum(
    ["game_win", "manual_entry", "promotional", "correction", "other"],
    { message: "reason is required" },
  ),
  remarks: z.string().max(500).optional(),
  referenceId: z.string().min(1).optional(),
});
export type AddTicketsDTO = z.infer<typeof addTicketsSchema>;
