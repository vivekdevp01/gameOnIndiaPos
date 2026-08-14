// // // import { z } from "zod";

// // // export const createPackageSchema = z.object({
// // //   name: z
// // //     .string({ message: "Name must be a string" })
// // //     .min(2, { message: "Name must be at least 2 characters" }),
// // //   type: z.enum(["recharge_bonus", "birthday_party", "punch_card", "combo"], {
// // //     message:
// // //       "type must be recharge_bonus, birthday_party, punch_card, or combo",
// // //   }),
// // //   basePrice: z.number({ message: "basePrice must be a number" }).min(0),
// // //   bonusValue: z
// // //     .number({ message: "bonusValue must be a number" })
// // //     .min(0)
// // //     .optional(),
// // //   guestCount: z
// // //     .number({ message: "guestCount must be a number" })
// // //     .int()
// // //     .min(1)
// // //     .optional(),
// // //   validityDays: z
// // //     .number({ message: "validityDays must be a number" })
// // //     .int()
// // //     .min(1)
// // //     .optional(),
// // // });

// // // export type CreatePackageDTO = z.infer<typeof createPackageSchema>;

// // import { z } from "zod";

// // const packageTypes = [
// //   "recharge_bonus",
// //   "birthday_party",
// //   "punch_card",
// //   "combo",
// //   "vip",
// //   "complimentary",
// //   "other",
// // ] as const;

// // export const createPackageSchema = z.object({
// //   name: z.string({ message: "name is required" }).min(2),
// //   type: z.enum(packageTypes, {
// //     message: `type must be one of: ${packageTypes.join(", ")}`,
// //   }),
// //   basePrice: z.number({ message: "basePrice must be a number" }).min(0),
// //   bonusValue: z.number().min(0).optional(),
// //   guestCount: z.number().int().min(1).nullable().optional(),
// //   validityDays: z.number().int().min(1).nullable().optional(),
// //   durationHours: z.number().min(0).max(999).nullable().optional(),
// //   validityHours: z.number().int().min(1).nullable().optional(),
// // });
// // export type CreatePackageDTO = z.infer<typeof createPackageSchema>;

// // export const updatePackageSchema = createPackageSchema.partial().extend({
// //   status: z.enum(["active", "inactive"]).optional(),
// // });
// // export type UpdatePackageDTO = z.infer<typeof updatePackageSchema>;

// // export const assignPackageSchema = z.object({
// //   packageId: z.string({ message: "packageId is required" }).uuid(),
// //   customerId: z.string({ message: "customerId is required" }).uuid(),
// //   cardId: z.string().uuid().nullable().optional(),
// //   locationId: z.string({ message: "locationId is required" }).uuid(),
// //   amountPaid: z.number().min(0).optional(),
// //   guestCount: z.number().int().min(1).optional(),
// // });
// // export type AssignPackageDTO = z.infer<typeof assignPackageSchema>;

// import { z } from "zod";

// const packageTypes = [
//   "recharge_bonus",
//   "birthday_party",
//   "punch_card",
//   "combo",
//   "vip",
//   "complimentary",
//   "other",
// ] as const;

// export const createPackageSchema = z.object({
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   name: z.string({ message: "name is required" }).min(2),
//   type: z.enum(packageTypes, {
//     message: `type must be one of: ${packageTypes.join(", ")}`,
//   }),
//   basePrice: z.number({ message: "basePrice must be a number" }).min(0),
//   bonusValue: z.number().min(0).optional(),
//   guestCount: z.number().int().min(1).nullable().optional(),
//   validityDays: z.number().int().min(1).nullable().optional(),
//   durationHours: z.number().min(0).max(999).nullable().optional(),
//   validityHours: z.number().int().min(1).nullable().optional(),
// });
// export type CreatePackageDTO = z.infer<typeof createPackageSchema>;

// // locationId deliberately excluded here - like inventory items, a
// // package's branch is fixed at creation, not editable afterward.
// export const updatePackageSchema = createPackageSchema
//   .omit({ locationId: true })
//   .partial()
//   .extend({ status: z.enum(["active", "inactive"]).optional() });
// export type UpdatePackageDTO = z.infer<typeof updatePackageSchema>;

// export const assignPackageSchema = z.object({
//   packageId: z.string({ message: "packageId is required" }).uuid(),
//   customerId: z.string({ message: "customerId is required" }).uuid(),
//   cardId: z.string().uuid().nullable().optional(),
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   amountPaid: z.number().min(0).optional(),
//   guestCount: z.number().int().min(1).optional(),
// });
// export type AssignPackageDTO = z.infer<typeof assignPackageSchema>;

import { z } from "zod";

const packageTypes = [
  "recharge_bonus",
  "birthday_party",
  "punch_card",
  "combo",
  "vip",
  "complimentary",
  "other",
] as const;

export const createPackageSchema = z.object({
  locationId: z.string({ message: "locationId is required" }).uuid(),
  name: z.string({ message: "name is required" }).min(2),
  type: z.enum(packageTypes, {
    message: `type must be one of: ${packageTypes.join(", ")}`,
  }),
  basePrice: z.number({ message: "basePrice must be a number" }).min(0),
  bonusValue: z.number().min(0).optional(),
  guestCount: z.number().int().min(1).nullable().optional(),
  validityDays: z.number().int().min(1).nullable().optional(),
  durationHours: z.number().min(0).max(999).nullable().optional(),
  validityHours: z.number().int().min(1).nullable().optional(),
});
export type CreatePackageDTO = z.infer<typeof createPackageSchema>;

// locationId deliberately excluded here - like inventory items, a
// package's branch is fixed at creation, not editable afterward.
export const updatePackageSchema = createPackageSchema
  .omit({ locationId: true })
  .partial()
  .extend({ status: z.enum(["active", "inactive"]).optional() });
export type UpdatePackageDTO = z.infer<typeof updatePackageSchema>;

const paymentSplitSchema = z.object({
  paymentMode: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().positive(),
});

export const assignPackageSchema = z.object({
  packageId: z.string({ message: "packageId is required" }).uuid(),
  customerId: z.string({ message: "customerId is required" }).uuid(),
  cardId: z.string().uuid().nullable().optional(),
  locationId: z.string({ message: "locationId is required" }).uuid(),
  amountPaid: z.number().min(0).optional(),
  guestCount: z.number().int().min(1).optional(),
  // NEW - required only when the package's basePrice is being collected
  // as real money onto the card (enforced in the service, not here,
  // since it depends on the package's actual basePrice).
  paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
  splits: z
    .array(paymentSplitSchema)
    .min(2, { message: "A split payment needs at least 2 tenders" })
    .optional(),
});
export type AssignPackageDTO = z.infer<typeof assignPackageSchema>;
