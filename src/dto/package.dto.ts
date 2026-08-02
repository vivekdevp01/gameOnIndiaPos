import { z } from "zod";

export const createPackageSchema = z.object({
  name: z
    .string({ message: "Name must be a string" })
    .min(2, { message: "Name must be at least 2 characters" }),
  type: z.enum(["recharge_bonus", "birthday_party", "punch_card", "combo"], {
    message:
      "type must be recharge_bonus, birthday_party, punch_card, or combo",
  }),
  basePrice: z.number({ message: "basePrice must be a number" }).min(0),
  bonusValue: z
    .number({ message: "bonusValue must be a number" })
    .min(0)
    .optional(),
  guestCount: z
    .number({ message: "guestCount must be a number" })
    .int()
    .min(1)
    .optional(),
  validityDays: z
    .number({ message: "validityDays must be a number" })
    .int()
    .min(1)
    .optional(),
});

export type CreatePackageDTO = z.infer<typeof createPackageSchema>;
