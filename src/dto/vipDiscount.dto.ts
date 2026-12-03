import { z } from "zod";

// Percent is optional on purpose: null / 0 / blank all mean "VIP is off".
const percent = z
  .number({ message: "VIP discount must be a number" })
  .min(0, "VIP discount cannot be negative")
  .lt(100, "VIP discount must be less than 100%")
  .nullable()
  .optional();

// PUT /devices/vip-discount - only stores the branch percent
export const setVipDiscountSchema = z.object({
  locationId: z.string().uuid().optional(), // required for super admin
  percent,
});
export type SetVipDiscountDTO = z.infer<typeof setVipDiscountSchema>;

// POST /devices/vip-discount/apply - recalculates VIP prices on devices
export const applyVipDiscountSchema = z.object({
  locationId: z.string().uuid().optional(),
  percent,
  deviceIds: z.array(z.string().uuid()).min(1).optional(), // omitted = every device at the branch
  dryRun: z.boolean().optional(), // true = preview only, nothing is saved
});
export type ApplyVipDiscountDTO = z.infer<typeof applyVipDiscountSchema>;
