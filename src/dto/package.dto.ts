// // import { z } from "zod";

// // const packageTypes = [
// //   "recharge_bonus",
// //   "birthday_party",
// //   "anniversary",
// //   "corporate_event",
// //   "reunion",
// //   "get_together",
// //   "punch_card",
// //   "combo",
// //   "vip",
// //   "complimentary",
// //   "other",
// // ] as const;

// // // Which types are "event-style" (a customer picks a date/guest count
// // // and requests a booking) vs "wallet-style" (recharge_bonus,
// // // punch_card, combo, vip, complimentary - sold/assigned directly at
// // // the POS, no event to book). Used by the admin form to decide
// // // whether the customer-facing detail section (description, image,
// // // inclusions, terms) opens by default - never to require it. A
// // // wallet-style package can still optionally carry these if a store
// // // wants to advertise it in the app (e.g. "Recharge ₹1000, get ₹200
// // // free").
// // export const EVENT_PACKAGE_TYPES = [
// //   "birthday_party",
// //   "anniversary",
// //   "corporate_event",
// //   "reunion",
// //   "get_together",
// // ] as const;

// // export const createPackageSchema = z.object({
// //   locationId: z.string({ message: "locationId is required" }).uuid(),
// //   name: z.string({ message: "name is required" }).min(2),
// //   // Optional and Markdown-capable - **bold**, "- " bullet lists,
// //   // blank lines for paragraphs. Nothing requires this to be filled;
// //   // a recharge_bonus package can skip it entirely.
// //   description: z.string().max(4000).nullable().optional(),
// //   imageUrl: z.string().max(500).nullable().optional(),
// //   type: z.enum(packageTypes, {
// //     message: `type must be one of: ${packageTypes.join(", ")}`,
// //   }),
// //   // "flat" (default) keeps basePrice meaning what it always has;
// //   // "per_head" means basePrice is a rate the app multiplies by the
// //   // guest count the customer enters.
// //   pricingType: z.enum(["flat", "per_head"]).optional(),
// //   basePrice: z.number({ message: "basePrice must be a number" }).min(0),
// //   bonusValue: z.number().min(0).optional(),
// //   guestCount: z.number().int().min(1).nullable().optional(),
// //   minGuests: z.number().int().min(1).nullable().optional(),
// //   maxGuests: z.number().int().min(1).nullable().optional(),
// //   validityDays: z.number().int().min(1).nullable().optional(),
// //   durationHours: z.number().min(0).max(999).nullable().optional(),
// //   validityHours: z.number().int().min(1).nullable().optional(),
// //   // Short plain-text checklist lines, e.g. ["Unlimited Games", "Burger, Noodles & Fries"]
// //   inclusions: z.array(z.string().min(1).max(200)).max(30).optional(),
// //   // e.g. ["Age limit 3 to 8 years", "Weight limit 35kg"]
// //   terms: z.array(z.string().min(1).max(300)).max(30).optional(),
// //   highlightTag: z.string().max(50).nullable().optional(),
// //   displayOrder: z.number().int().optional(),
// //   // NEW (Card Categories) - pins this package to a specific card
// //   // category (e.g. every "Birthday Party - Gold" sale always hands
// //   // out a Gold card), so card.service.ts's category resolution
// //   // (Package.defaultCategoryId -> amount-range -> manual pick) can use
// //   // it as its highest-priority match. Optional - most packages won't
// //   // set this at all, and resolution just falls through to the
// //   // amount-range/manual steps exactly as before.
// //   defaultCategoryId: z.string().uuid().nullable().optional(),
// //   // NEW - preset games for parties made from this package.
// //   defaultDevices: z
// //     .array(
// //       z.object({
// //         deviceId: z.string().uuid(),
// //         maxPlays: z.number().int().positive().nullable().optional(),
// //       }),
// //     )
// //     .max(200)
// //     .nullable()
// //     .optional(),
// // });
// // export type CreatePackageDTO = z.infer<typeof createPackageSchema>;

// // // locationId deliberately excluded here - like inventory items, a
// // // package's branch is fixed at creation, not editable afterward.
// // export const updatePackageSchema = createPackageSchema
// //   .omit({ locationId: true })
// //   .partial()
// //   .extend({ status: z.enum(["active", "inactive"]).optional() });
// // export type UpdatePackageDTO = z.infer<typeof updatePackageSchema>;

// // const paymentSplitSchema = z.object({
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// //   amount: z.number().positive(),
// // });

// // export const assignPackageSchema = z.object({
// //   packageId: z.string({ message: "packageId is required" }).uuid(),
// //   customerId: z.string({ message: "customerId is required" }).uuid(),
// //   cardId: z.string().uuid().nullable().optional(),
// //   locationId: z.string({ message: "locationId is required" }).uuid(),
// //   amountPaid: z.number().min(0).optional(),
// //   guestCount: z.number().int().min(1).optional(),
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   splits: z
// //     .array(paymentSplitSchema)
// //     .min(2, { message: "A split payment needs at least 2 tenders" })
// //     .optional(),
// // });
// // export type AssignPackageDTO = z.infer<typeof assignPackageSchema>;

// import { z } from "zod";

// const packageTypes = [
//   "recharge_bonus",
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
//   "punch_card",
//   "combo",
//   "vip",
//   "complimentary",
//   "other",
// ] as const;

// // Which types are "event-style" (a customer picks a date/guest count
// // and requests a booking) vs "wallet-style" (recharge_bonus,
// // punch_card, combo, vip, complimentary - sold/assigned directly at
// // the POS, no event to book). Used by the admin form to decide
// // whether the customer-facing detail section (description, image,
// // inclusions, terms) opens by default - never to require it. A
// // wallet-style package can still optionally carry these if a store
// // wants to advertise it in the app (e.g. "Recharge ₹1000, get ₹200
// // free").
// export const EVENT_PACKAGE_TYPES = [
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
// ] as const;

// export const createPackageSchema = z.object({
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   name: z.string({ message: "name is required" }).min(2),
//   // Optional and Markdown-capable - **bold**, "- " bullet lists,
//   // blank lines for paragraphs. Nothing requires this to be filled;
//   // a recharge_bonus package can skip it entirely.
//   description: z.string().max(4000).nullable().optional(),
//   imageUrl: z.string().max(500).nullable().optional(),
//   type: z.enum(packageTypes, {
//     message: `type must be one of: ${packageTypes.join(", ")}`,
//   }),
//   // "flat" (default) keeps basePrice meaning what it always has;
//   // "per_head" means basePrice is a rate the app multiplies by the
//   // guest count the customer enters.
//   pricingType: z.enum(["flat", "per_head"]).optional(),
//   basePrice: z.number({ message: "basePrice must be a number" }).min(0),
//   bonusValue: z.number().min(0).optional(),
//   guestCount: z.number().int().min(1).nullable().optional(),
//   minGuests: z.number().int().min(1).nullable().optional(),
//   maxGuests: z.number().int().min(1).nullable().optional(),
//   validityDays: z.number().int().min(1).nullable().optional(),
//   durationHours: z.number().min(0).max(999).nullable().optional(),
//   validityHours: z.number().int().min(1).nullable().optional(),
//   // Short plain-text checklist lines, e.g. ["Unlimited Games", "Burger, Noodles & Fries"]
//   inclusions: z.array(z.string().min(1).max(200)).max(30).optional(),
//   // e.g. ["Age limit 3 to 8 years", "Weight limit 35kg"]
//   terms: z.array(z.string().min(1).max(300)).max(30).optional(),
//   highlightTag: z.string().max(50).nullable().optional(),
//   displayOrder: z.number().int().optional(),
//   // NEW (Card Categories) - pins this package to a specific card
//   // category (e.g. every "Birthday Party - Gold" sale always hands
//   // out a Gold card), so card.service.ts's category resolution
//   // (Package.defaultCategoryId -> amount-range -> manual pick) can use
//   // it as its highest-priority match. Optional - most packages won't
//   // set this at all, and resolution just falls through to the
//   // amount-range/manual steps exactly as before.
//   defaultCategoryId: z.string().uuid().nullable().optional(),
//   // NEW - preset games for parties made from this package.
//   defaultDevices: z
//     .array(
//       z.object({
//         deviceId: z.string().uuid(),
//         maxPlays: z.number().int().positive().nullable().optional(),
//       }),
//     )
//     .max(200)
//     .nullable()
//     .optional(),
// });
// export type CreatePackageDTO = z.infer<typeof createPackageSchema>;

// // locationId deliberately excluded here - like inventory items, a
// // package's branch is fixed at creation, not editable afterward.
// export const updatePackageSchema = createPackageSchema
//   .omit({ locationId: true })
//   .partial()
//   .extend({ status: z.enum(["active", "inactive"]).optional() });
// export type UpdatePackageDTO = z.infer<typeof updatePackageSchema>;

// const paymentSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// export const assignPackageSchema = z.object({
//   packageId: z.string({ message: "packageId is required" }).uuid(),
//   customerId: z.string({ message: "customerId is required" }).uuid(),
//   cardId: z.string().uuid().nullable().optional(),
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   amountPaid: z.number().min(0).optional(),
//   guestCount: z.number().int().min(1).optional(),
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   splits: z
//     .array(paymentSplitSchema)
//     .min(2, { message: "A split payment needs at least 2 tenders" })
//     .optional(),
//   // NEW - one id per sale ATTEMPT, made by the till. A double-press, a
//   // slow-network retry or a second terminal repeating the same attempt
//   // carries the same id, so the sale is only ever applied once.
//   referenceId: z.string().uuid().optional(),
// });
// export type AssignPackageDTO = z.infer<typeof assignPackageSchema>;

// import { z } from "zod";

// const packageTypes = [
//   "recharge_bonus",
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
//   "punch_card",
//   "combo",
//   "vip",
//   "complimentary",
//   "other",
// ] as const;

// // Which types are "event-style" (a customer picks a date/guest count
// // and requests a booking) vs "wallet-style" (recharge_bonus,
// // punch_card, combo, vip, complimentary - sold/assigned directly at
// // the POS, no event to book). Used by the admin form to decide
// // whether the customer-facing detail section (description, image,
// // inclusions, terms) opens by default - never to require it. A
// // wallet-style package can still optionally carry these if a store
// // wants to advertise it in the app (e.g. "Recharge ₹1000, get ₹200
// // free").
// export const EVENT_PACKAGE_TYPES = [
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
// ] as const;

// export const createPackageSchema = z.object({
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   name: z.string({ message: "name is required" }).min(2),
//   // Optional and Markdown-capable - **bold**, "- " bullet lists,
//   // blank lines for paragraphs. Nothing requires this to be filled;
//   // a recharge_bonus package can skip it entirely.
//   description: z.string().max(4000).nullable().optional(),
//   imageUrl: z.string().max(500).nullable().optional(),
//   type: z.enum(packageTypes, {
//     message: `type must be one of: ${packageTypes.join(", ")}`,
//   }),
//   // "flat" (default) keeps basePrice meaning what it always has;
//   // "per_head" means basePrice is a rate the app multiplies by the
//   // guest count the customer enters.
//   pricingType: z.enum(["flat", "per_head"]).optional(),
//   basePrice: z.number({ message: "basePrice must be a number" }).min(0),
//   bonusValue: z.number().min(0).optional(),
//   guestCount: z.number().int().min(1).nullable().optional(),
//   minGuests: z.number().int().min(1).nullable().optional(),
//   maxGuests: z.number().int().min(1).nullable().optional(),
//   validityDays: z.number().int().min(1).nullable().optional(),
//   durationHours: z.number().min(0).max(999).nullable().optional(),
//   validityHours: z.number().int().min(1).nullable().optional(),
//   // Short plain-text checklist lines, e.g. ["Unlimited Games", "Burger, Noodles & Fries"]
//   inclusions: z.array(z.string().min(1).max(200)).max(30).optional(),
//   // e.g. ["Age limit 3 to 8 years", "Weight limit 35kg"]
//   terms: z.array(z.string().min(1).max(300)).max(30).optional(),
//   highlightTag: z.string().max(50).nullable().optional(),
//   displayOrder: z.number().int().optional(),
//   // NEW (Card Categories) - pins this package to a specific card
//   // category (e.g. every "Birthday Party - Gold" sale always hands
//   // out a Gold card), so card.service.ts's category resolution
//   // (Package.defaultCategoryId -> amount-range -> manual pick) can use
//   // it as its highest-priority match. Optional - most packages won't
//   // set this at all, and resolution just falls through to the
//   // amount-range/manual steps exactly as before.
//   defaultCategoryId: z.string().uuid().nullable().optional(),
//   // NEW - preset games for parties made from this package.
//   defaultDevices: z
//     .array(
//       z.object({
//         deviceId: z.string().uuid(),
//         maxPlays: z.number().int().positive().nullable().optional(),
//       }),
//     )
//     .max(200)
//     .nullable()
//     .optional(),
// });
// export type CreatePackageDTO = z.infer<typeof createPackageSchema>;

// // locationId deliberately excluded here - like inventory items, a
// // package's branch is fixed at creation, not editable afterward.
// export const updatePackageSchema = createPackageSchema
//   .omit({ locationId: true })
//   .partial()
//   .extend({ status: z.enum(["active", "inactive"]).optional() });
// export type UpdatePackageDTO = z.infer<typeof updatePackageSchema>;

// const paymentSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// export const assignPackageSchema = z.object({
//   packageId: z.string({ message: "packageId is required" }).uuid(),
//   customerId: z.string({ message: "customerId is required" }).uuid(),
//   cardId: z.string().uuid().nullable().optional(),
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   amountPaid: z.number().min(0).optional(),
//   guestCount: z.number().int().min(1).optional(),
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   splits: z
//     .array(paymentSplitSchema)
//     .min(2, { message: "A split payment needs at least 2 tenders" })
//     .optional(),
// });
// export type AssignPackageDTO = z.infer<typeof assignPackageSchema>;

import { z } from "zod";

const packageTypes = [
  "recharge_bonus",
  "birthday_party",
  "anniversary",
  "corporate_event",
  "reunion",
  "get_together",
  "punch_card",
  "combo",
  "vip",
  "complimentary",
  "other",
] as const;

// Which types are "event-style" (a customer picks a date/guest count
// and requests a booking) vs "wallet-style" (recharge_bonus,
// punch_card, combo, vip, complimentary - sold/assigned directly at
// the POS, no event to book). Used by the admin form to decide
// whether the customer-facing detail section (description, image,
// inclusions, terms) opens by default - never to require it. A
// wallet-style package can still optionally carry these if a store
// wants to advertise it in the app (e.g. "Recharge ₹1000, get ₹200
// free").
export const EVENT_PACKAGE_TYPES = [
  "birthday_party",
  "anniversary",
  "corporate_event",
  "reunion",
  "get_together",
] as const;

export const createPackageSchema = z.object({
  locationId: z.string({ message: "locationId is required" }).uuid(),
  name: z.string({ message: "name is required" }).min(2),
  // Optional and Markdown-capable - **bold**, "- " bullet lists,
  // blank lines for paragraphs. Nothing requires this to be filled;
  // a recharge_bonus package can skip it entirely.
  description: z.string().max(4000).nullable().optional(),
  imageUrl: z.string().max(500).nullable().optional(),
  type: z.enum(packageTypes, {
    message: `type must be one of: ${packageTypes.join(", ")}`,
  }),
  // "flat" (default) keeps basePrice meaning what it always has;
  // "per_head" means basePrice is a rate the app multiplies by the
  // guest count the customer enters.
  pricingType: z.enum(["flat", "per_head"]).optional(),
  basePrice: z.number({ message: "basePrice must be a number" }).min(0),
  bonusValue: z.number().min(0).optional(),
  guestCount: z.number().int().min(1).nullable().optional(),
  minGuests: z.number().int().min(1).nullable().optional(),
  maxGuests: z.number().int().min(1).nullable().optional(),
  validityDays: z.number().int().min(1).nullable().optional(),
  durationHours: z.number().min(0).max(999).nullable().optional(),
  validityHours: z.number().int().min(1).nullable().optional(),
  // Short plain-text checklist lines, e.g. ["Unlimited Games", "Burger, Noodles & Fries"]
  inclusions: z.array(z.string().min(1).max(200)).max(30).optional(),
  // e.g. ["Age limit 3 to 8 years", "Weight limit 35kg"]
  terms: z.array(z.string().min(1).max(300)).max(30).optional(),
  highlightTag: z.string().max(50).nullable().optional(),
  // Card colour as "#RRGGBB". null = use the default for the package type.
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "color must look like #3E63FF")
    .nullable()
    .optional(),
  displayOrder: z.number().int().optional(),
  // NEW (Card Categories) - pins this package to a specific card
  // category (e.g. every "Birthday Party - Gold" sale always hands
  // out a Gold card), so card.service.ts's category resolution
  // (Package.defaultCategoryId -> amount-range -> manual pick) can use
  // it as its highest-priority match. Optional - most packages won't
  // set this at all, and resolution just falls through to the
  // amount-range/manual steps exactly as before.
  defaultCategoryId: z.string().uuid().nullable().optional(),
  // NEW - preset games for parties made from this package.
  defaultDevices: z
    .array(
      z.object({
        deviceId: z.string().uuid(),
        maxPlays: z.number().int().positive().nullable().optional(),
      }),
    )
    .max(200)
    .nullable()
    .optional(),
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
  paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
  splits: z
    .array(paymentSplitSchema)
    .min(2, { message: "A split payment needs at least 2 tenders" })
    .optional(),
  // NEW - one id per sale ATTEMPT, made by the till. A double-press, a
  // slow-network retry or a second terminal repeating the same attempt
  // carries the same id, so the sale is only ever applied once.
  referenceId: z.string().uuid().optional(),
});
export type AssignPackageDTO = z.infer<typeof assignPackageSchema>;
