import { z } from "zod";

export const updateCashDrawerEmailSettingsSchema = z.object({
  cashDrawerEmailEnabled: z.boolean({
    message: "cashDrawerEmailEnabled must be true or false",
  }),
  cashDrawerEmailRecipients: z
    .array(
      z.string().email({ message: "Each recipient must be a valid email" }),
    )
    .max(10, { message: "Maximum 10 recipients allowed" }),
  cashDrawerEmailSendTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: "cashDrawerEmailSendTime must be in HH:MM 24-hour format",
  }),
});

export type UpdateCashDrawerEmailSettingsDTO = z.infer<
  typeof updateCashDrawerEmailSettingsSchema
>;
