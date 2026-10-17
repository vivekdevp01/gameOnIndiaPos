// // // // export type BlockCardDTO = z.infer<typeof blockCardSchema>;
// // // import { z } from "zod";

// // // // Issue a new card to an EXISTING customer (a second card, a replacement
// // // // for a lost one, etc.) - can also carry an initial load, same as a
// // // // brand-new registration would.
// // // export const issueCardSchema = z.object({
// // //   customerId: z
// // //     .string({ message: "customerId must be a string" })
// // //     .uuid({ message: "customerId must be a valid UUID" }),
// // //   locationId: z
// // //     .string({ message: "locationId must be a string" })
// // //     .uuid({ message: "locationId must be a valid UUID" }),
// // //   rfidUid: z
// // //     .string({ message: "rfidUid must be a string" })
// // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // //   expireDate: z
// // //     .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
// // //     .optional(),
// // //   initialMainAmount: z
// // //     .number({ message: "initialMainAmount must be a number" })
// // //     .min(0)
// // //     .optional(),
// // //   initialBonusAmount: z
// // //     .number({ message: "initialBonusAmount must be a number" })
// // //     .min(0)
// // //     .optional(),
// // // });

// // // export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// // // // The everyday flow - one form, one submit: customer + card + first
// // // // recharge, created together. Matches the old software's "fill details,
// // // // pick a quick-payment tile, hit Make Request" screen exactly.
// // // const paymentSplitSchema = z.object({
// // //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// // //   amount: z.number().positive(),
// // // });

// // // export const registerCustomerWithCardSchema = z.object({
// // //   name: z.string({ message: "name is required" }).min(2),
// // //   phone: z.string({ message: "phone is required" }).min(10).max(20),
// // //   email: z.string().email().optional(),
// // //   dob: z.string().optional(),
// // //   locationId: z.string({ message: "locationId is required" }).uuid(),
// // //   rfidUid: z.string({ message: "rfidUid is required" }).min(1),
// // //   expireDate: z.string().optional(),
// // //   initialMainAmount: z.number().min(0).optional(),
// // //   initialBonusAmount: z.number().min(0).optional(),
// // //   // NEW (Phase A) - same treatment as rechargeCardSchema: the client
// // //   // names a coupon code, the server looks it up and computes the
// // //   // discount. Meaningful only when an initial balance is actually
// // //   // being collected.
// // //   couponCode: z
// // //     .string({ message: "couponCode must be a string" })
// // //     .min(1)
// // //     .optional(),
// // //   // Only meaningful when an initial balance is actually being
// // //   // collected. Optional overall, since a $0 card issue has nothing to
// // //   // record a payment mode for.
// // //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// // //   splits: z
// // //     .array(paymentSplitSchema)
// // //     .min(2, { message: "A split payment needs at least 2 tenders" })
// // //     .optional(),
// // // });
// // // export type RegisterCustomerWithCardDTO = z.infer<
// // //   typeof registerCustomerWithCardSchema
// // // >;

// // // // Replaces a lost/misplaced card - the old card is marked "lost" and its
// // // // balance + points move to the new card, so a customer never loses money
// // // // just because their physical card went missing. reason/remarks give a
// // // // permanent accountability trail; feeAmount defaults to the tenant's
// // // // configured minimum when omitted (enforced in card.service.ts), and can
// // // // be waived to 0 or split across tenders like any other payment.
// // // const feeSplitSchema = z.object({
// // //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// // //   amount: z.number().positive(),
// // // });

// // // export const reissueCardSchema = z.object({
// // //   oldCardId: z
// // //     .string({ message: "oldCardId must be a string" })
// // //     .uuid({ message: "oldCardId must be a valid UUID" }),
// // //   newRfidUid: z
// // //     .string({ message: "newRfidUid must be a string" })
// // //     .min(4, { message: "newRfidUid looks too short to be real" }),
// // //   locationId: z
// // //     .string({ message: "locationId must be a string" })
// // //     .uuid({ message: "locationId must be a valid UUID" }),
// // //   reason: z.enum(["lost", "damaged", "stolen", "other"], {
// // //     message: "reason is required",
// // //   }),
// // //   remarks: z.string().optional(),
// // //   feeAmount: z.number().min(0).optional(),
// // //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// // //   splits: z.array(feeSplitSchema).min(2).optional(),
// // // });
// // // export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// // // // NEW - Game Cards (master/technician/soft_play_exit/party). No
// // // // money involved at all - governed by a list of {deviceId, maxPlays}
// // // // entitlements instead. devices is left empty/omitted for a "master"
// // // // card (it gets a single "every device" entitlement automatically in
// // // // the service layer) - every other type requires at least one.
// // // const gameCardDeviceSchema = z.object({
// // //   deviceId: z
// // //     .string({ message: "deviceId must be a string" })
// // //     .uuid({ message: "deviceId must be a valid UUID" }),
// // //   // Omitted or null = unlimited plays on this device.
// // //   maxPlays: z.number().int().positive().optional(),
// // // });

// // // export const issueGameCardSchema = z
// // //   .object({
// // //     cardType: z.enum(["master", "technician", "soft_play_exit", "party"], {
// // //       message: "cardType must be master, technician, soft_play_exit, or party",
// // //     }),
// // //     locationId: z
// // //       .string({ message: "locationId must be a string" })
// // //       .uuid({ message: "locationId must be a valid UUID" }),
// // //     rfidUid: z
// // //       .string({ message: "rfidUid must be a string" })
// // //       .min(4, { message: "rfidUid looks too short to be real" }),
// // //     devices: z.array(gameCardDeviceSchema).optional(),
// // //     validForMinutes: z.number().int().positive().optional(),
// // //     partyLabel: z.string().max(150).optional(),
// // //     // NEW - which package sale this card belongs to. Only meaningful
// // //     // for cardType: "party" - links this specific physical card back
// // //     // to the CustomerPackage row the customer actually paid for, so
// // //     // "how many cards for this package" is a simple count.
// // //     customerPackageId: z.string().uuid().optional(),
// // //   })
// // //   .refine(
// // //     (data) => data.cardType === "master" || (data.devices?.length ?? 0) > 0,
// // //     {
// // //       message:
// // //         "At least one device is required for technician, soft_play_exit, and party cards",
// // //       path: ["devices"],
// // //     },
// // //   )
// // //   .refine((data) => data.cardType !== "party" || data.validForMinutes != null, {
// // //     message: "validForMinutes is required for a party card",
// // //     path: ["validForMinutes"],
// // //   });
// // // export type IssueGameCardDTO = z.infer<typeof issueGameCardSchema>;

// // // // NEW - editing which devices a technician or party card can play.
// // // // Fully REPLACES the current active list (simplest mental model: "this
// // // // is the list now", not an incremental add/remove diff). For a party
// // // // card this does NOT touch expiresAt/partyLabel - see
// // // // resetPartyCardSchema below for starting a genuinely new party.
// // // export const updateGameCardEntitlementsSchema = z.object({
// // //   devices: z
// // //     .array(gameCardDeviceSchema)
// // //     .min(1, { message: "At least one device is required" }),
// // // });
// // // export type UpdateGameCardEntitlementsDTO = z.infer<
// // //   typeof updateGameCardEntitlementsSchema
// // // >;

// // // // NEW - resetting a party card for a brand-new party. Same physical
// // // // card (same rfidUid), fresh everything else: new device list, new
// // // // expiry window starting now, new label. Only valid for a card whose
// // // // cardType is already "party".
// // // export const resetPartyCardSchema = z.object({
// // //   devices: z
// // //     .array(gameCardDeviceSchema)
// // //     .min(1, { message: "At least one device is required" }),
// // //   validForMinutes: z
// // //     .number({ message: "validForMinutes is required" })
// // //     .int()
// // //     .positive(),
// // //   partyLabel: z.string().max(150).optional(),
// // // });
// // // export type ResetPartyCardDTO = z.infer<typeof resetPartyCardSchema>;

// // // export const blockCardSchema = z.object({
// // //   reason: z.string().min(1, "A reason is required"),
// // // });
// // // export type BlockCardDTO = z.infer<typeof blockCardSchema>;

// // // // NEW - Card Merge: combine several of one customer's cards onto a
// // // // single surviving card. targetCardId is the card that stays active
// // // // and ends up with the combined balance; sourceCardIds are the ones
// // // // being merged away (reset to unassigned, zero balance, detached from
// // // // the customer - the exact same "card management" meaning this app's
// // // // other admin-only card actions already use).
// // // export const mergeCardsSchema = z.object({
// // //   targetCardId: z
// // //     .string({ message: "targetCardId must be a string" })
// // //     .uuid({ message: "targetCardId must be a valid UUID" }),
// // //   sourceCardIds: z
// // //     .array(
// // //       z.string().uuid({ message: "Each sourceCardId must be a valid UUID" }),
// // //     )
// // //     .min(1, { message: "Select at least one card to merge away" })
// // //     .max(20, { message: "Too many cards selected at once" }),
// // //   remarks: z.string().max(500).optional(),
// // // });
// // // export type MergeCardsDTO = z.infer<typeof mergeCardsSchema>;

// // // export type BlockCardDTO = z.infer<typeof blockCardSchema>;
// // import { z } from "zod";

// // // Issue a new card to an EXISTING customer (a second card, a replacement
// // // for a lost one, etc.) - can also carry an initial load, same as a
// // // brand-new registration would.
// // export const issueCardSchema = z.object({
// //   customerId: z
// //     .string({ message: "customerId must be a string" })
// //     .uuid({ message: "customerId must be a valid UUID" }),
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   rfidUid: z
// //     .string({ message: "rfidUid must be a string" })
// //     .min(4, { message: "rfidUid looks too short to be real" }),
// //   expireDate: z
// //     .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
// //     .optional(),
// //   initialMainAmount: z
// //     .number({ message: "initialMainAmount must be a number" })
// //     .min(0)
// //     .optional(),
// //   initialBonusAmount: z
// //     .number({ message: "initialBonusAmount must be a number" })
// //     .min(0)
// //     .optional(),
// //   // NEW (Card Categories, final phase) - manual category pick (the
// //   // cashier's dropdown, or the shortage fallback picker). Optional -
// //   // when omitted, card.service.ts resolves it itself (single active
// //   // category at the branch -> auto; otherwise amount-range match ->
// //   // manual pick required).
// //   categoryId: z.string().uuid().optional(),
// // });

// // export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// // // The everyday flow - one form, one submit: customer + card + first
// // // recharge, created together. Matches the old software's "fill details,
// // // pick a quick-payment tile, hit Make Request" screen exactly.
// // const paymentSplitSchema = z.object({
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// //   amount: z.number().positive(),
// // });

// // export const registerCustomerWithCardSchema = z.object({
// //   name: z.string({ message: "name is required" }).min(2),
// //   phone: z.string({ message: "phone is required" }).min(10).max(20),
// //   email: z.string().email().optional(),
// //   dob: z.string().optional(),
// //   locationId: z.string({ message: "locationId is required" }).uuid(),
// //   rfidUid: z.string({ message: "rfidUid is required" }).min(1),
// //   expireDate: z.string().optional(),
// //   initialMainAmount: z.number().min(0).optional(),
// //   initialBonusAmount: z.number().min(0).optional(),
// //   // NEW (Phase A) - same treatment as rechargeCardSchema: the client
// //   // names a coupon code, the server looks it up and computes the
// //   // discount. Meaningful only when an initial balance is actually
// //   // being collected.
// //   couponCode: z
// //     .string({ message: "couponCode must be a string" })
// //     .min(1)
// //     .optional(),
// //   // Only meaningful when an initial balance is actually being
// //   // collected. Optional overall, since a $0 card issue has nothing to
// //   // record a payment mode for.
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   splits: z
// //     .array(paymentSplitSchema)
// //     .min(2, { message: "A split payment needs at least 2 tenders" })
// //     .optional(),
// //   // NEW (Card Categories, final phase) - same manual override as
// //   // issueCardSchema's categoryId. Also doubles as "which package this
// //   // card creation is tied to" when the resolution should go through
// //   // Package.defaultCategoryId instead of an amount range.
// //   categoryId: z.string().uuid().optional(),
// //   packageId: z.string().uuid().optional(),
// // });
// // export type RegisterCustomerWithCardDTO = z.infer<
// //   typeof registerCustomerWithCardSchema
// // >;

// // // Replaces a lost/misplaced card - the old card is marked "lost" and its
// // // balance + points move to the new card, so a customer never loses money
// // // just because their physical card went missing. reason/remarks give a
// // // permanent accountability trail; feeAmount defaults to the tenant's
// // // configured minimum when omitted (enforced in card.service.ts), and can
// // // be waived to 0 or split across tenders like any other payment.
// // const feeSplitSchema = z.object({
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// //   amount: z.number().positive(),
// // });

// // export const reissueCardSchema = z.object({
// //   oldCardId: z
// //     .string({ message: "oldCardId must be a string" })
// //     .uuid({ message: "oldCardId must be a valid UUID" }),
// //   newRfidUid: z
// //     .string({ message: "newRfidUid must be a string" })
// //     .min(4, { message: "newRfidUid looks too short to be real" }),
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   reason: z.enum(["lost", "damaged", "stolen", "other"], {
// //     message: "reason is required",
// //   }),
// //   remarks: z.string().optional(),
// //   feeAmount: z.number().min(0).optional(),
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   splits: z.array(feeSplitSchema).min(2).optional(),
// // });
// // export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// // // NEW - Game Cards (master/technician/soft_play_exit/party). No
// // // money involved at all - governed by a list of {deviceId, maxPlays}
// // // entitlements instead. devices is left empty/omitted for a "master"
// // // card (it gets a single "every device" entitlement automatically in
// // // the service layer) - every other type requires at least one.
// // const gameCardDeviceSchema = z.object({
// //   deviceId: z
// //     .string({ message: "deviceId must be a string" })
// //     .uuid({ message: "deviceId must be a valid UUID" }),
// //   // Omitted or null = unlimited plays on this device.
// //   maxPlays: z.number().int().positive().optional(),
// // });

// // export const issueGameCardSchema = z
// //   .object({
// //     cardType: z.enum(["master", "technician", "soft_play_exit", "party"], {
// //       message: "cardType must be master, technician, soft_play_exit, or party",
// //     }),
// //     locationId: z
// //       .string({ message: "locationId must be a string" })
// //       .uuid({ message: "locationId must be a valid UUID" }),
// //     rfidUid: z
// //       .string({ message: "rfidUid must be a string" })
// //       .min(4, { message: "rfidUid looks too short to be real" }),
// //     devices: z.array(gameCardDeviceSchema).optional(),
// //     validForMinutes: z.number().int().positive().optional(),
// //     partyLabel: z.string().max(150).optional(),
// //     // NEW - which package sale this card belongs to. Only meaningful
// //     // for cardType: "party" - links this specific physical card back
// //     // to the CustomerPackage row the customer actually paid for, so
// //     // "how many cards for this package" is a simple count.
// //     customerPackageId: z.string().uuid().optional(),
// //   })
// //   .refine(
// //     (data) => data.cardType === "master" || (data.devices?.length ?? 0) > 0,
// //     {
// //       message:
// //         "At least one device is required for technician, soft_play_exit, and party cards",
// //       path: ["devices"],
// //     },
// //   )
// //   .refine((data) => data.cardType !== "party" || data.validForMinutes != null, {
// //     message: "validForMinutes is required for a party card",
// //     path: ["validForMinutes"],
// //   });
// // export type IssueGameCardDTO = z.infer<typeof issueGameCardSchema>;

// // // NEW - editing which devices a technician or party card can play.
// // // Fully REPLACES the current active list (simplest mental model: "this
// // // is the list now", not an incremental add/remove diff). For a party
// // // card this does NOT touch expiresAt/partyLabel - see
// // // resetPartyCardSchema below for starting a genuinely new party.
// // export const updateGameCardEntitlementsSchema = z.object({
// //   devices: z
// //     .array(gameCardDeviceSchema)
// //     .min(1, { message: "At least one device is required" }),
// // });
// // export type UpdateGameCardEntitlementsDTO = z.infer<
// //   typeof updateGameCardEntitlementsSchema
// // >;

// // // NEW - resetting a party card for a brand-new party. Same physical
// // // card (same rfidUid), fresh everything else: new device list, new
// // // expiry window starting now, new label. Only valid for a card whose
// // // cardType is already "party".
// // export const resetPartyCardSchema = z.object({
// //   devices: z
// //     .array(gameCardDeviceSchema)
// //     .min(1, { message: "At least one device is required" }),
// //   validForMinutes: z
// //     .number({ message: "validForMinutes is required" })
// //     .int()
// //     .positive(),
// //   partyLabel: z.string().max(150).optional(),
// // });
// // export type ResetPartyCardDTO = z.infer<typeof resetPartyCardSchema>;

// // export const blockCardSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // export type BlockCardDTO = z.infer<typeof blockCardSchema>;

// // // NEW - Card Merge: combine several of one customer's cards onto a
// // // single surviving card. targetCardId is the card that stays active
// // // and ends up with the combined balance; sourceCardIds are the ones
// // // being merged away (reset to unassigned, zero balance, detached from
// // // the customer - the exact same "card management" meaning this app's
// // // other admin-only card actions already use).
// // export const mergeCardsSchema = z.object({
// //   targetCardId: z
// //     .string({ message: "targetCardId must be a string" })
// //     .uuid({ message: "targetCardId must be a valid UUID" }),
// //   sourceCardIds: z
// //     .array(
// //       z.string().uuid({ message: "Each sourceCardId must be a valid UUID" }),
// //     )
// //     .min(1, { message: "Select at least one card to merge away" })
// //     .max(20, { message: "Too many cards selected at once" }),
// //   remarks: z.string().max(500).optional(),
// // });
// // export type MergeCardsDTO = z.infer<typeof mergeCardsSchema>;

// // // export type BlockCardDTO = z.infer<typeof blockCardSchema>;
// // import { z } from "zod";

// // // Issue a new card to an EXISTING customer (a second card, a replacement
// // // for a lost one, etc.) - can also carry an initial load, same as a
// // // brand-new registration would.
// // export const issueCardSchema = z.object({
// //   customerId: z
// //     .string({ message: "customerId must be a string" })
// //     .uuid({ message: "customerId must be a valid UUID" }),
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   rfidUid: z
// //     .string({ message: "rfidUid must be a string" })
// //     .min(4, { message: "rfidUid looks too short to be real" }),
// //   expireDate: z
// //     .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
// //     .optional(),
// //   initialMainAmount: z
// //     .number({ message: "initialMainAmount must be a number" })
// //     .min(0)
// //     .optional(),
// //   initialBonusAmount: z
// //     .number({ message: "initialBonusAmount must be a number" })
// //     .min(0)
// //     .optional(),
// // });

// // export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// // // The everyday flow - one form, one submit: customer + card + first
// // // recharge, created together. Matches the old software's "fill details,
// // // pick a quick-payment tile, hit Make Request" screen exactly.
// // const paymentSplitSchema = z.object({
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// //   amount: z.number().positive(),
// // });

// // export const registerCustomerWithCardSchema = z.object({
// //   name: z.string({ message: "name is required" }).min(2),
// //   phone: z.string({ message: "phone is required" }).min(10).max(20),
// //   email: z.string().email().optional(),
// //   dob: z.string().optional(),
// //   locationId: z.string({ message: "locationId is required" }).uuid(),
// //   rfidUid: z.string({ message: "rfidUid is required" }).min(1),
// //   expireDate: z.string().optional(),
// //   initialMainAmount: z.number().min(0).optional(),
// //   initialBonusAmount: z.number().min(0).optional(),
// //   // NEW (Phase A) - same treatment as rechargeCardSchema: the client
// //   // names a coupon code, the server looks it up and computes the
// //   // discount. Meaningful only when an initial balance is actually
// //   // being collected.
// //   couponCode: z
// //     .string({ message: "couponCode must be a string" })
// //     .min(1)
// //     .optional(),
// //   // Only meaningful when an initial balance is actually being
// //   // collected. Optional overall, since a $0 card issue has nothing to
// //   // record a payment mode for.
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   splits: z
// //     .array(paymentSplitSchema)
// //     .min(2, { message: "A split payment needs at least 2 tenders" })
// //     .optional(),
// // });
// // export type RegisterCustomerWithCardDTO = z.infer<
// //   typeof registerCustomerWithCardSchema
// // >;

// // // Replaces a lost/misplaced card - the old card is marked "lost" and its
// // // balance + points move to the new card, so a customer never loses money
// // // just because their physical card went missing. reason/remarks give a
// // // permanent accountability trail; feeAmount defaults to the tenant's
// // // configured minimum when omitted (enforced in card.service.ts), and can
// // // be waived to 0 or split across tenders like any other payment.
// // const feeSplitSchema = z.object({
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// //   amount: z.number().positive(),
// // });

// // export const reissueCardSchema = z.object({
// //   oldCardId: z
// //     .string({ message: "oldCardId must be a string" })
// //     .uuid({ message: "oldCardId must be a valid UUID" }),
// //   newRfidUid: z
// //     .string({ message: "newRfidUid must be a string" })
// //     .min(4, { message: "newRfidUid looks too short to be real" }),
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   reason: z.enum(["lost", "damaged", "stolen", "other"], {
// //     message: "reason is required",
// //   }),
// //   remarks: z.string().optional(),
// //   feeAmount: z.number().min(0).optional(),
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   splits: z.array(feeSplitSchema).min(2).optional(),
// // });
// // export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// // // NEW - Game Cards (master/technician/soft_play_exit/party). No
// // // money involved at all - governed by a list of {deviceId, maxPlays}
// // // entitlements instead. devices is left empty/omitted for a "master"
// // // card (it gets a single "every device" entitlement automatically in
// // // the service layer) - every other type requires at least one.
// // const gameCardDeviceSchema = z.object({
// //   deviceId: z
// //     .string({ message: "deviceId must be a string" })
// //     .uuid({ message: "deviceId must be a valid UUID" }),
// //   // Omitted or null = unlimited plays on this device.
// //   maxPlays: z.number().int().positive().optional(),
// // });

// // export const issueGameCardSchema = z
// //   .object({
// //     cardType: z.enum(["master", "technician", "soft_play_exit", "party"], {
// //       message: "cardType must be master, technician, soft_play_exit, or party",
// //     }),
// //     locationId: z
// //       .string({ message: "locationId must be a string" })
// //       .uuid({ message: "locationId must be a valid UUID" }),
// //     rfidUid: z
// //       .string({ message: "rfidUid must be a string" })
// //       .min(4, { message: "rfidUid looks too short to be real" }),
// //     devices: z.array(gameCardDeviceSchema).optional(),
// //     validForMinutes: z.number().int().positive().optional(),
// //     partyLabel: z.string().max(150).optional(),
// //     // NEW - which package sale this card belongs to. Only meaningful
// //     // for cardType: "party" - links this specific physical card back
// //     // to the CustomerPackage row the customer actually paid for, so
// //     // "how many cards for this package" is a simple count.
// //     customerPackageId: z.string().uuid().optional(),
// //   })
// //   .refine(
// //     (data) => data.cardType === "master" || (data.devices?.length ?? 0) > 0,
// //     {
// //       message:
// //         "At least one device is required for technician, soft_play_exit, and party cards",
// //       path: ["devices"],
// //     },
// //   )
// //   .refine((data) => data.cardType !== "party" || data.validForMinutes != null, {
// //     message: "validForMinutes is required for a party card",
// //     path: ["validForMinutes"],
// //   });
// // export type IssueGameCardDTO = z.infer<typeof issueGameCardSchema>;

// // // NEW - editing which devices a technician or party card can play.
// // // Fully REPLACES the current active list (simplest mental model: "this
// // // is the list now", not an incremental add/remove diff). For a party
// // // card this does NOT touch expiresAt/partyLabel - see
// // // resetPartyCardSchema below for starting a genuinely new party.
// // export const updateGameCardEntitlementsSchema = z.object({
// //   devices: z
// //     .array(gameCardDeviceSchema)
// //     .min(1, { message: "At least one device is required" }),
// // });
// // export type UpdateGameCardEntitlementsDTO = z.infer<
// //   typeof updateGameCardEntitlementsSchema
// // >;

// // // NEW - resetting a party card for a brand-new party. Same physical
// // // card (same rfidUid), fresh everything else: new device list, new
// // // expiry window starting now, new label. Only valid for a card whose
// // // cardType is already "party".
// // export const resetPartyCardSchema = z.object({
// //   devices: z
// //     .array(gameCardDeviceSchema)
// //     .min(1, { message: "At least one device is required" }),
// //   validForMinutes: z
// //     .number({ message: "validForMinutes is required" })
// //     .int()
// //     .positive(),
// //   partyLabel: z.string().max(150).optional(),
// // });
// // export type ResetPartyCardDTO = z.infer<typeof resetPartyCardSchema>;

// // export const blockCardSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // export type BlockCardDTO = z.infer<typeof blockCardSchema>;

// // // NEW - Card Merge: combine several of one customer's cards onto a
// // // single surviving card. targetCardId is the card that stays active
// // // and ends up with the combined balance; sourceCardIds are the ones
// // // being merged away (reset to unassigned, zero balance, detached from
// // // the customer - the exact same "card management" meaning this app's
// // // other admin-only card actions already use).
// // export const mergeCardsSchema = z.object({
// //   targetCardId: z
// //     .string({ message: "targetCardId must be a string" })
// //     .uuid({ message: "targetCardId must be a valid UUID" }),
// //   sourceCardIds: z
// //     .array(
// //       z.string().uuid({ message: "Each sourceCardId must be a valid UUID" }),
// //     )
// //     .min(1, { message: "Select at least one card to merge away" })
// //     .max(20, { message: "Too many cards selected at once" }),
// //   remarks: z.string().max(500).optional(),
// // });
// // export type MergeCardsDTO = z.infer<typeof mergeCardsSchema>;

// // export type BlockCardDTO = z.infer<typeof blockCardSchema>;
// import { z } from "zod";

// // Issue a new card to an EXISTING customer (a second card, a replacement
// // for a lost one, etc.) - can also carry an initial load, same as a
// // brand-new registration would.
// export const issueCardSchema = z.object({
//   customerId: z
//     .string({ message: "customerId must be a string" })
//     .uuid({ message: "customerId must be a valid UUID" }),
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   rfidUid: z
//     .string({ message: "rfidUid must be a string" })
//     .min(4, { message: "rfidUid looks too short to be real" }),
//   expireDate: z
//     .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
//     .optional(),
//   initialMainAmount: z
//     .number({ message: "initialMainAmount must be a number" })
//     .min(0)
//     .optional(),
//   initialBonusAmount: z
//     .number({ message: "initialBonusAmount must be a number" })
//     .min(0)
//     .optional(),
//   // NEW (Card Categories, final phase) - manual category pick (the
//   // cashier's dropdown, or the shortage fallback picker). Optional -
//   // when omitted, card.service.ts resolves it itself (single active
//   // category at the branch -> auto; otherwise amount-range match ->
//   // manual pick required).
//   categoryId: z.string().uuid().optional(),
// });

// export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// // The everyday flow - one form, one submit: customer + card + first
// // recharge, created together. Matches the old software's "fill details,
// // pick a quick-payment tile, hit Make Request" screen exactly.
// const paymentSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// export const registerCustomerWithCardSchema = z.object({
//   name: z.string({ message: "name is required" }).min(2),
//   phone: z.string({ message: "phone is required" }).min(10).max(20),
//   email: z.string().email().optional(),
//   dob: z.string().optional(),
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   rfidUid: z.string({ message: "rfidUid is required" }).min(1),
//   expireDate: z.string().optional(),
//   initialMainAmount: z.number().min(0).optional(),
//   initialBonusAmount: z.number().min(0).optional(),
//   // NEW (Phase A) - same treatment as rechargeCardSchema: the client
//   // names a coupon code, the server looks it up and computes the
//   // discount. Meaningful only when an initial balance is actually
//   // being collected.
//   couponCode: z
//     .string({ message: "couponCode must be a string" })
//     .min(1)
//     .optional(),
//   // Only meaningful when an initial balance is actually being
//   // collected. Optional overall, since a $0 card issue has nothing to
//   // record a payment mode for.
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   splits: z
//     .array(paymentSplitSchema)
//     .min(2, { message: "A split payment needs at least 2 tenders" })
//     .optional(),
//   // NEW (Card Categories, final phase) - same manual override as
//   // issueCardSchema's categoryId. Also doubles as "which package this
//   // card creation is tied to" when the resolution should go through
//   // Package.defaultCategoryId instead of an amount range.
//   categoryId: z.string().uuid().optional(),
//   packageId: z.string().uuid().optional(),
// });
// export type RegisterCustomerWithCardDTO = z.infer<
//   typeof registerCustomerWithCardSchema
// >;

// // Replaces a lost/misplaced card - the old card is marked "lost" and its
// // balance + points move to the new card, so a customer never loses money
// // just because their physical card went missing. reason/remarks give a
// // permanent accountability trail; feeAmount defaults to the tenant's
// // configured minimum when omitted (enforced in card.service.ts), and can
// // be waived to 0 or split across tenders like any other payment.
// const feeSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// export const reissueCardSchema = z.object({
//   oldCardId: z
//     .string({ message: "oldCardId must be a string" })
//     .uuid({ message: "oldCardId must be a valid UUID" }),
//   newRfidUid: z
//     .string({ message: "newRfidUid must be a string" })
//     .min(4, { message: "newRfidUid looks too short to be real" }),
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   reason: z.enum(["lost", "damaged", "stolen", "other"], {
//     message: "reason is required",
//   }),
//   remarks: z.string().optional(),
//   feeAmount: z.number().min(0).optional(),
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   splits: z.array(feeSplitSchema).min(2).optional(),
//   // NEW (Card Categories) - lets the cashier manually pick a category
//   // after a CardStockExhaustedError (the old card's exact category
//   // and its configured fallback(s) are both at 0 stock AT THIS
//   // BRANCH - stock is per-location, so this is common right after the
//   // per-location migration, or simply when reissuing at a different
//   // branch than usual). When omitted, behaves exactly as before - the
//   // old card's own category is carried over.
//   categoryId: z.string().uuid().optional(),
// });
// export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// // NEW - Game Cards (master/technician/soft_play_exit/party). No
// // money involved at all - governed by a list of {deviceId, maxPlays}
// // entitlements instead. devices is left empty/omitted for a "master"
// // card (it gets a single "every device" entitlement automatically in
// // the service layer) - every other type requires at least one.
// const gameCardDeviceSchema = z.object({
//   deviceId: z
//     .string({ message: "deviceId must be a string" })
//     .uuid({ message: "deviceId must be a valid UUID" }),
//   // Omitted or null = unlimited plays on this device.
//   maxPlays: z.number().int().positive().optional(),
// });

// export const issueGameCardSchema = z
//   .object({
//     cardType: z.enum(["master", "technician", "soft_play_exit", "party"], {
//       message: "cardType must be master, technician, soft_play_exit, or party",
//     }),
//     locationId: z
//       .string({ message: "locationId must be a string" })
//       .uuid({ message: "locationId must be a valid UUID" }),
//     rfidUid: z
//       .string({ message: "rfidUid must be a string" })
//       .min(4, { message: "rfidUid looks too short to be real" }),
//     devices: z.array(gameCardDeviceSchema).optional(),
//     validForMinutes: z.number().int().positive().optional(),
//     partyLabel: z.string().max(150).optional(),
//     // NEW - which package sale this card belongs to. Only meaningful
//     // for cardType: "party" - links this specific physical card back
//     // to the CustomerPackage row the customer actually paid for, so
//     // "how many cards for this package" is a simple count.
//     customerPackageId: z.string().uuid().optional(),
//   })
//   .refine(
//     (data) => data.cardType === "master" || (data.devices?.length ?? 0) > 0,
//     {
//       message:
//         "At least one device is required for technician, soft_play_exit, and party cards",
//       path: ["devices"],
//     },
//   )
//   .refine((data) => data.cardType !== "party" || data.validForMinutes != null, {
//     message: "validForMinutes is required for a party card",
//     path: ["validForMinutes"],
//   });
// export type IssueGameCardDTO = z.infer<typeof issueGameCardSchema>;

// // NEW - editing which devices a technician or party card can play.
// // Fully REPLACES the current active list (simplest mental model: "this
// // is the list now", not an incremental add/remove diff). For a party
// // card this does NOT touch expiresAt/partyLabel - see
// // resetPartyCardSchema below for starting a genuinely new party.
// export const updateGameCardEntitlementsSchema = z.object({
//   devices: z
//     .array(gameCardDeviceSchema)
//     .min(1, { message: "At least one device is required" }),
// });
// export type UpdateGameCardEntitlementsDTO = z.infer<
//   typeof updateGameCardEntitlementsSchema
// >;

// // NEW - resetting a party card for a brand-new party. Same physical
// // card (same rfidUid), fresh everything else: new device list, new
// // expiry window starting now, new label. Only valid for a card whose
// // cardType is already "party".
// export const resetPartyCardSchema = z.object({
//   devices: z
//     .array(gameCardDeviceSchema)
//     .min(1, { message: "At least one device is required" }),
//   validForMinutes: z
//     .number({ message: "validForMinutes is required" })
//     .int()
//     .positive(),
//   partyLabel: z.string().max(150).optional(),
// });
// export type ResetPartyCardDTO = z.infer<typeof resetPartyCardSchema>;

// export const blockCardSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// export type BlockCardDTO = z.infer<typeof blockCardSchema>;

// // NEW - Card Merge: combine several of one customer's cards onto a
// // single surviving card. targetCardId is the card that stays active
// // and ends up with the combined balance; sourceCardIds are the ones
// // being merged away (reset to unassigned, zero balance, detached from
// // the customer - the exact same "card management" meaning this app's
// // other admin-only card actions already use).
// export const mergeCardsSchema = z.object({
//   targetCardId: z
//     .string({ message: "targetCardId must be a string" })
//     .uuid({ message: "targetCardId must be a valid UUID" }),
//   sourceCardIds: z
//     .array(
//       z.string().uuid({ message: "Each sourceCardId must be a valid UUID" }),
//     )
//     .min(1, { message: "Select at least one card to merge away" })
//     .max(20, { message: "Too many cards selected at once" }),
//   remarks: z.string().max(500).optional(),
// });
// export type MergeCardsDTO = z.infer<typeof mergeCardsSchema>;

// // // export type BlockCardDTO = z.infer<typeof blockCardSchema>;
// // import { z } from "zod";

// // // Issue a new card to an EXISTING customer (a second card, a replacement
// // // for a lost one, etc.) - can also carry an initial load, same as a
// // // brand-new registration would.
// // export const issueCardSchema = z.object({
// //   customerId: z
// //     .string({ message: "customerId must be a string" })
// //     .uuid({ message: "customerId must be a valid UUID" }),
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   rfidUid: z
// //     .string({ message: "rfidUid must be a string" })
// //     .min(4, { message: "rfidUid looks too short to be real" }),
// //   expireDate: z
// //     .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
// //     .optional(),
// //   initialMainAmount: z
// //     .number({ message: "initialMainAmount must be a number" })
// //     .min(0)
// //     .optional(),
// //   initialBonusAmount: z
// //     .number({ message: "initialBonusAmount must be a number" })
// //     .min(0)
// //     .optional(),
// // });

// // export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// // // The everyday flow - one form, one submit: customer + card + first
// // // recharge, created together. Matches the old software's "fill details,
// // // pick a quick-payment tile, hit Make Request" screen exactly.
// // const paymentSplitSchema = z.object({
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// //   amount: z.number().positive(),
// // });

// // export const registerCustomerWithCardSchema = z.object({
// //   name: z.string({ message: "name is required" }).min(2),
// //   phone: z.string({ message: "phone is required" }).min(10).max(20),
// //   email: z.string().email().optional(),
// //   dob: z.string().optional(),
// //   locationId: z.string({ message: "locationId is required" }).uuid(),
// //   rfidUid: z.string({ message: "rfidUid is required" }).min(1),
// //   expireDate: z.string().optional(),
// //   initialMainAmount: z.number().min(0).optional(),
// //   initialBonusAmount: z.number().min(0).optional(),
// //   // NEW (Phase A) - same treatment as rechargeCardSchema: the client
// //   // names a coupon code, the server looks it up and computes the
// //   // discount. Meaningful only when an initial balance is actually
// //   // being collected.
// //   couponCode: z
// //     .string({ message: "couponCode must be a string" })
// //     .min(1)
// //     .optional(),
// //   // Only meaningful when an initial balance is actually being
// //   // collected. Optional overall, since a $0 card issue has nothing to
// //   // record a payment mode for.
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   splits: z
// //     .array(paymentSplitSchema)
// //     .min(2, { message: "A split payment needs at least 2 tenders" })
// //     .optional(),
// // });
// // export type RegisterCustomerWithCardDTO = z.infer<
// //   typeof registerCustomerWithCardSchema
// // >;

// // // Replaces a lost/misplaced card - the old card is marked "lost" and its
// // // balance + points move to the new card, so a customer never loses money
// // // just because their physical card went missing. reason/remarks give a
// // // permanent accountability trail; feeAmount defaults to the tenant's
// // // configured minimum when omitted (enforced in card.service.ts), and can
// // // be waived to 0 or split across tenders like any other payment.
// // const feeSplitSchema = z.object({
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
// //   amount: z.number().positive(),
// // });

// // export const reissueCardSchema = z.object({
// //   oldCardId: z
// //     .string({ message: "oldCardId must be a string" })
// //     .uuid({ message: "oldCardId must be a valid UUID" }),
// //   newRfidUid: z
// //     .string({ message: "newRfidUid must be a string" })
// //     .min(4, { message: "newRfidUid looks too short to be real" }),
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   reason: z.enum(["lost", "damaged", "stolen", "other"], {
// //     message: "reason is required",
// //   }),
// //   remarks: z.string().optional(),
// //   feeAmount: z.number().min(0).optional(),
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   splits: z.array(feeSplitSchema).min(2).optional(),
// // });
// // export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// // // NEW - Game Cards (master/technician/soft_play_exit/party). No
// // // money involved at all - governed by a list of {deviceId, maxPlays}
// // // entitlements instead. devices is left empty/omitted for a "master"
// // // card (it gets a single "every device" entitlement automatically in
// // // the service layer) - every other type requires at least one.
// // const gameCardDeviceSchema = z.object({
// //   deviceId: z
// //     .string({ message: "deviceId must be a string" })
// //     .uuid({ message: "deviceId must be a valid UUID" }),
// //   // Omitted or null = unlimited plays on this device.
// //   maxPlays: z.number().int().positive().optional(),
// // });

// // export const issueGameCardSchema = z
// //   .object({
// //     cardType: z.enum(["master", "technician", "soft_play_exit", "party"], {
// //       message: "cardType must be master, technician, soft_play_exit, or party",
// //     }),
// //     locationId: z
// //       .string({ message: "locationId must be a string" })
// //       .uuid({ message: "locationId must be a valid UUID" }),
// //     rfidUid: z
// //       .string({ message: "rfidUid must be a string" })
// //       .min(4, { message: "rfidUid looks too short to be real" }),
// //     devices: z.array(gameCardDeviceSchema).optional(),
// //     validForMinutes: z.number().int().positive().optional(),
// //     partyLabel: z.string().max(150).optional(),
// //     // NEW - which package sale this card belongs to. Only meaningful
// //     // for cardType: "party" - links this specific physical card back
// //     // to the CustomerPackage row the customer actually paid for, so
// //     // "how many cards for this package" is a simple count.
// //     customerPackageId: z.string().uuid().optional(),
// //   })
// //   .refine(
// //     (data) => data.cardType === "master" || (data.devices?.length ?? 0) > 0,
// //     {
// //       message:
// //         "At least one device is required for technician, soft_play_exit, and party cards",
// //       path: ["devices"],
// //     },
// //   )
// //   .refine((data) => data.cardType !== "party" || data.validForMinutes != null, {
// //     message: "validForMinutes is required for a party card",
// //     path: ["validForMinutes"],
// //   });
// // export type IssueGameCardDTO = z.infer<typeof issueGameCardSchema>;

// // // NEW - editing which devices a technician or party card can play.
// // // Fully REPLACES the current active list (simplest mental model: "this
// // // is the list now", not an incremental add/remove diff). For a party
// // // card this does NOT touch expiresAt/partyLabel - see
// // // resetPartyCardSchema below for starting a genuinely new party.
// // export const updateGameCardEntitlementsSchema = z.object({
// //   devices: z
// //     .array(gameCardDeviceSchema)
// //     .min(1, { message: "At least one device is required" }),
// // });
// // export type UpdateGameCardEntitlementsDTO = z.infer<
// //   typeof updateGameCardEntitlementsSchema
// // >;

// // // NEW - resetting a party card for a brand-new party. Same physical
// // // card (same rfidUid), fresh everything else: new device list, new
// // // expiry window starting now, new label. Only valid for a card whose
// // // cardType is already "party".
// // export const resetPartyCardSchema = z.object({
// //   devices: z
// //     .array(gameCardDeviceSchema)
// //     .min(1, { message: "At least one device is required" }),
// //   validForMinutes: z
// //     .number({ message: "validForMinutes is required" })
// //     .int()
// //     .positive(),
// //   partyLabel: z.string().max(150).optional(),
// // });
// // export type ResetPartyCardDTO = z.infer<typeof resetPartyCardSchema>;

// // export const blockCardSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // export type BlockCardDTO = z.infer<typeof blockCardSchema>;

// // // NEW - Card Merge: combine several of one customer's cards onto a
// // // single surviving card. targetCardId is the card that stays active
// // // and ends up with the combined balance; sourceCardIds are the ones
// // // being merged away (reset to unassigned, zero balance, detached from
// // // the customer - the exact same "card management" meaning this app's
// // // other admin-only card actions already use).
// // export const mergeCardsSchema = z.object({
// //   targetCardId: z
// //     .string({ message: "targetCardId must be a string" })
// //     .uuid({ message: "targetCardId must be a valid UUID" }),
// //   sourceCardIds: z
// //     .array(
// //       z.string().uuid({ message: "Each sourceCardId must be a valid UUID" }),
// //     )
// //     .min(1, { message: "Select at least one card to merge away" })
// //     .max(20, { message: "Too many cards selected at once" }),
// //   remarks: z.string().max(500).optional(),
// // });
// // export type MergeCardsDTO = z.infer<typeof mergeCardsSchema>;

// // export type BlockCardDTO = z.infer<typeof blockCardSchema>;
// import { z } from "zod";

// // Issue a new card to an EXISTING customer (a second card, a replacement
// // for a lost one, etc.) - can also carry an initial load, same as a
// // brand-new registration would.
// export const issueCardSchema = z.object({
//   customerId: z
//     .string({ message: "customerId must be a string" })
//     .uuid({ message: "customerId must be a valid UUID" }),
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   rfidUid: z
//     .string({ message: "rfidUid must be a string" })
//     .min(4, { message: "rfidUid looks too short to be real" }),
//   expireDate: z
//     .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
//     .optional(),
//   initialMainAmount: z
//     .number({ message: "initialMainAmount must be a number" })
//     .min(0)
//     .optional(),
//   initialBonusAmount: z
//     .number({ message: "initialBonusAmount must be a number" })
//     .min(0)
//     .optional(),
//   // NEW (Card Categories, final phase) - manual category pick (the
//   // cashier's dropdown, or the shortage fallback picker). Optional -
//   // when omitted, card.service.ts resolves it itself (single active
//   // category at the branch -> auto; otherwise amount-range match ->
//   // manual pick required).
//   categoryId: z.string().uuid().optional(),
// });

// export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// // The everyday flow - one form, one submit: customer + card + first
// // recharge, created together. Matches the old software's "fill details,
// // pick a quick-payment tile, hit Make Request" screen exactly.
// const paymentSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// export const registerCustomerWithCardSchema = z.object({
//   name: z.string({ message: "name is required" }).min(2),
//   phone: z.string({ message: "phone is required" }).min(10).max(20),
//   email: z.string().email().optional(),
//   dob: z.string().optional(),
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   rfidUid: z.string({ message: "rfidUid is required" }).min(1),
//   expireDate: z.string().optional(),
//   initialMainAmount: z.number().min(0).optional(),
//   initialBonusAmount: z.number().min(0).optional(),
//   // NEW (Phase A) - same treatment as rechargeCardSchema: the client
//   // names a coupon code, the server looks it up and computes the
//   // discount. Meaningful only when an initial balance is actually
//   // being collected.
//   couponCode: z
//     .string({ message: "couponCode must be a string" })
//     .min(1)
//     .optional(),
//   // Only meaningful when an initial balance is actually being
//   // collected. Optional overall, since a $0 card issue has nothing to
//   // record a payment mode for.
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   splits: z
//     .array(paymentSplitSchema)
//     .min(2, { message: "A split payment needs at least 2 tenders" })
//     .optional(),
//   // NEW (Card Categories, final phase) - same manual override as
//   // issueCardSchema's categoryId. Also doubles as "which package this
//   // card creation is tied to" when the resolution should go through
//   // Package.defaultCategoryId instead of an amount range.
//   categoryId: z.string().uuid().optional(),
//   packageId: z.string().uuid().optional(),
// });
// export type RegisterCustomerWithCardDTO = z.infer<
//   typeof registerCustomerWithCardSchema
// >;

// // Replaces a lost/misplaced card - the old card is marked "lost" and its
// // balance + points move to the new card, so a customer never loses money
// // just because their physical card went missing. reason/remarks give a
// // permanent accountability trail; feeAmount defaults to the tenant's
// // configured minimum when omitted (enforced in card.service.ts), and can
// // be waived to 0 or split across tenders like any other payment.
// const feeSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// export const reissueCardSchema = z.object({
//   oldCardId: z
//     .string({ message: "oldCardId must be a string" })
//     .uuid({ message: "oldCardId must be a valid UUID" }),
//   newRfidUid: z
//     .string({ message: "newRfidUid must be a string" })
//     .min(4, { message: "newRfidUid looks too short to be real" }),
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   reason: z.enum(["lost", "damaged", "stolen", "other"], {
//     message: "reason is required",
//   }),
//   remarks: z.string().optional(),
//   feeAmount: z.number().min(0).optional(),
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   splits: z.array(feeSplitSchema).min(2).optional(),
// });
// export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// // NEW - Game Cards (master/technician/soft_play_exit/party). No
// // money involved at all - governed by a list of {deviceId, maxPlays}
// // entitlements instead. devices is left empty/omitted for a "master"
// // card (it gets a single "every device" entitlement automatically in
// // the service layer) - every other type requires at least one.
// const gameCardDeviceSchema = z.object({
//   deviceId: z
//     .string({ message: "deviceId must be a string" })
//     .uuid({ message: "deviceId must be a valid UUID" }),
//   // Omitted or null = unlimited plays on this device.
//   maxPlays: z.number().int().positive().optional(),
// });

// export const issueGameCardSchema = z
//   .object({
//     cardType: z.enum(["master", "technician", "soft_play_exit", "party"], {
//       message: "cardType must be master, technician, soft_play_exit, or party",
//     }),
//     locationId: z
//       .string({ message: "locationId must be a string" })
//       .uuid({ message: "locationId must be a valid UUID" }),
//     rfidUid: z
//       .string({ message: "rfidUid must be a string" })
//       .min(4, { message: "rfidUid looks too short to be real" }),
//     devices: z.array(gameCardDeviceSchema).optional(),
//     validForMinutes: z.number().int().positive().optional(),
//     partyLabel: z.string().max(150).optional(),
//     // NEW - which package sale this card belongs to. Only meaningful
//     // for cardType: "party" - links this specific physical card back
//     // to the CustomerPackage row the customer actually paid for, so
//     // "how many cards for this package" is a simple count.
//     customerPackageId: z.string().uuid().optional(),
//   })
//   .refine(
//     (data) => data.cardType === "master" || (data.devices?.length ?? 0) > 0,
//     {
//       message:
//         "At least one device is required for technician, soft_play_exit, and party cards",
//       path: ["devices"],
//     },
//   )
//   .refine((data) => data.cardType !== "party" || data.validForMinutes != null, {
//     message: "validForMinutes is required for a party card",
//     path: ["validForMinutes"],
//   });
// export type IssueGameCardDTO = z.infer<typeof issueGameCardSchema>;

// // NEW - editing which devices a technician or party card can play.
// // Fully REPLACES the current active list (simplest mental model: "this
// // is the list now", not an incremental add/remove diff). For a party
// // card this does NOT touch expiresAt/partyLabel - see
// // resetPartyCardSchema below for starting a genuinely new party.
// export const updateGameCardEntitlementsSchema = z.object({
//   devices: z
//     .array(gameCardDeviceSchema)
//     .min(1, { message: "At least one device is required" }),
// });
// export type UpdateGameCardEntitlementsDTO = z.infer<
//   typeof updateGameCardEntitlementsSchema
// >;

// // NEW - resetting a party card for a brand-new party. Same physical
// // card (same rfidUid), fresh everything else: new device list, new
// // expiry window starting now, new label. Only valid for a card whose
// // cardType is already "party".
// export const resetPartyCardSchema = z.object({
//   devices: z
//     .array(gameCardDeviceSchema)
//     .min(1, { message: "At least one device is required" }),
//   validForMinutes: z
//     .number({ message: "validForMinutes is required" })
//     .int()
//     .positive(),
//   partyLabel: z.string().max(150).optional(),
// });
// export type ResetPartyCardDTO = z.infer<typeof resetPartyCardSchema>;

// export const blockCardSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// export type BlockCardDTO = z.infer<typeof blockCardSchema>;

// // NEW - Card Merge: combine several of one customer's cards onto a
// // single surviving card. targetCardId is the card that stays active
// // and ends up with the combined balance; sourceCardIds are the ones
// // being merged away (reset to unassigned, zero balance, detached from
// // the customer - the exact same "card management" meaning this app's
// // other admin-only card actions already use).
// export const mergeCardsSchema = z.object({
//   targetCardId: z
//     .string({ message: "targetCardId must be a string" })
//     .uuid({ message: "targetCardId must be a valid UUID" }),
//   sourceCardIds: z
//     .array(
//       z.string().uuid({ message: "Each sourceCardId must be a valid UUID" }),
//     )
//     .min(1, { message: "Select at least one card to merge away" })
//     .max(20, { message: "Too many cards selected at once" }),
//   remarks: z.string().max(500).optional(),
// });
// export type MergeCardsDTO = z.infer<typeof mergeCardsSchema>;

// // export type BlockCardDTO = z.infer<typeof blockCardSchema>;
// import { z } from "zod";

// // Issue a new card to an EXISTING customer (a second card, a replacement
// // for a lost one, etc.) - can also carry an initial load, same as a
// // brand-new registration would.
// export const issueCardSchema = z.object({
//   customerId: z
//     .string({ message: "customerId must be a string" })
//     .uuid({ message: "customerId must be a valid UUID" }),
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   rfidUid: z
//     .string({ message: "rfidUid must be a string" })
//     .min(4, { message: "rfidUid looks too short to be real" }),
//   expireDate: z
//     .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
//     .optional(),
//   initialMainAmount: z
//     .number({ message: "initialMainAmount must be a number" })
//     .min(0)
//     .optional(),
//   initialBonusAmount: z
//     .number({ message: "initialBonusAmount must be a number" })
//     .min(0)
//     .optional(),
// });

// export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// // The everyday flow - one form, one submit: customer + card + first
// // recharge, created together. Matches the old software's "fill details,
// // pick a quick-payment tile, hit Make Request" screen exactly.
// const paymentSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// export const registerCustomerWithCardSchema = z.object({
//   name: z.string({ message: "name is required" }).min(2),
//   phone: z.string({ message: "phone is required" }).min(10).max(20),
//   email: z.string().email().optional(),
//   dob: z.string().optional(),
//   locationId: z.string({ message: "locationId is required" }).uuid(),
//   rfidUid: z.string({ message: "rfidUid is required" }).min(1),
//   expireDate: z.string().optional(),
//   initialMainAmount: z.number().min(0).optional(),
//   initialBonusAmount: z.number().min(0).optional(),
//   // NEW (Phase A) - same treatment as rechargeCardSchema: the client
//   // names a coupon code, the server looks it up and computes the
//   // discount. Meaningful only when an initial balance is actually
//   // being collected.
//   couponCode: z
//     .string({ message: "couponCode must be a string" })
//     .min(1)
//     .optional(),
//   // Only meaningful when an initial balance is actually being
//   // collected. Optional overall, since a $0 card issue has nothing to
//   // record a payment mode for.
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   splits: z
//     .array(paymentSplitSchema)
//     .min(2, { message: "A split payment needs at least 2 tenders" })
//     .optional(),
// });
// export type RegisterCustomerWithCardDTO = z.infer<
//   typeof registerCustomerWithCardSchema
// >;

// // Replaces a lost/misplaced card - the old card is marked "lost" and its
// // balance + points move to the new card, so a customer never loses money
// // just because their physical card went missing. reason/remarks give a
// // permanent accountability trail; feeAmount defaults to the tenant's
// // configured minimum when omitted (enforced in card.service.ts), and can
// // be waived to 0 or split across tenders like any other payment.
// const feeSplitSchema = z.object({
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]),
//   amount: z.number().positive(),
// });

// export const reissueCardSchema = z.object({
//   oldCardId: z
//     .string({ message: "oldCardId must be a string" })
//     .uuid({ message: "oldCardId must be a valid UUID" }),
//   newRfidUid: z
//     .string({ message: "newRfidUid must be a string" })
//     .min(4, { message: "newRfidUid looks too short to be real" }),
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   reason: z.enum(["lost", "damaged", "stolen", "other"], {
//     message: "reason is required",
//   }),
//   remarks: z.string().optional(),
//   feeAmount: z.number().min(0).optional(),
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   splits: z.array(feeSplitSchema).min(2).optional(),
// });
// export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// // NEW - Game Cards (master/technician/soft_play_exit/party). No
// // money involved at all - governed by a list of {deviceId, maxPlays}
// // entitlements instead. devices is left empty/omitted for a "master"
// // card (it gets a single "every device" entitlement automatically in
// // the service layer) - every other type requires at least one.
// const gameCardDeviceSchema = z.object({
//   deviceId: z
//     .string({ message: "deviceId must be a string" })
//     .uuid({ message: "deviceId must be a valid UUID" }),
//   // Omitted or null = unlimited plays on this device.
//   maxPlays: z.number().int().positive().optional(),
// });

// export const issueGameCardSchema = z
//   .object({
//     cardType: z.enum(["master", "technician", "soft_play_exit", "party"], {
//       message: "cardType must be master, technician, soft_play_exit, or party",
//     }),
//     locationId: z
//       .string({ message: "locationId must be a string" })
//       .uuid({ message: "locationId must be a valid UUID" }),
//     rfidUid: z
//       .string({ message: "rfidUid must be a string" })
//       .min(4, { message: "rfidUid looks too short to be real" }),
//     devices: z.array(gameCardDeviceSchema).optional(),
//     validForMinutes: z.number().int().positive().optional(),
//     partyLabel: z.string().max(150).optional(),
//     // NEW - which package sale this card belongs to. Only meaningful
//     // for cardType: "party" - links this specific physical card back
//     // to the CustomerPackage row the customer actually paid for, so
//     // "how many cards for this package" is a simple count.
//     customerPackageId: z.string().uuid().optional(),
//   })
//   .refine(
//     (data) => data.cardType === "master" || (data.devices?.length ?? 0) > 0,
//     {
//       message:
//         "At least one device is required for technician, soft_play_exit, and party cards",
//       path: ["devices"],
//     },
//   )
//   .refine((data) => data.cardType !== "party" || data.validForMinutes != null, {
//     message: "validForMinutes is required for a party card",
//     path: ["validForMinutes"],
//   });
// export type IssueGameCardDTO = z.infer<typeof issueGameCardSchema>;

// // NEW - editing which devices a technician or party card can play.
// // Fully REPLACES the current active list (simplest mental model: "this
// // is the list now", not an incremental add/remove diff). For a party
// // card this does NOT touch expiresAt/partyLabel - see
// // resetPartyCardSchema below for starting a genuinely new party.
// export const updateGameCardEntitlementsSchema = z.object({
//   devices: z
//     .array(gameCardDeviceSchema)
//     .min(1, { message: "At least one device is required" }),
// });
// export type UpdateGameCardEntitlementsDTO = z.infer<
//   typeof updateGameCardEntitlementsSchema
// >;

// // NEW - resetting a party card for a brand-new party. Same physical
// // card (same rfidUid), fresh everything else: new device list, new
// // expiry window starting now, new label. Only valid for a card whose
// // cardType is already "party".
// export const resetPartyCardSchema = z.object({
//   devices: z
//     .array(gameCardDeviceSchema)
//     .min(1, { message: "At least one device is required" }),
//   validForMinutes: z
//     .number({ message: "validForMinutes is required" })
//     .int()
//     .positive(),
//   partyLabel: z.string().max(150).optional(),
// });
// export type ResetPartyCardDTO = z.infer<typeof resetPartyCardSchema>;

// export const blockCardSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// export type BlockCardDTO = z.infer<typeof blockCardSchema>;

// // NEW - Card Merge: combine several of one customer's cards onto a
// // single surviving card. targetCardId is the card that stays active
// // and ends up with the combined balance; sourceCardIds are the ones
// // being merged away (reset to unassigned, zero balance, detached from
// // the customer - the exact same "card management" meaning this app's
// // other admin-only card actions already use).
// export const mergeCardsSchema = z.object({
//   targetCardId: z
//     .string({ message: "targetCardId must be a string" })
//     .uuid({ message: "targetCardId must be a valid UUID" }),
//   sourceCardIds: z
//     .array(
//       z.string().uuid({ message: "Each sourceCardId must be a valid UUID" }),
//     )
//     .min(1, { message: "Select at least one card to merge away" })
//     .max(20, { message: "Too many cards selected at once" }),
//   remarks: z.string().max(500).optional(),
// });
// export type MergeCardsDTO = z.infer<typeof mergeCardsSchema>;

// export type BlockCardDTO = z.infer<typeof blockCardSchema>;
import { z } from "zod";

// Issue a new card to an EXISTING customer (a second card, a replacement
// for a lost one, etc.) - can also carry an initial load, same as a
// brand-new registration would.
export const issueCardSchema = z.object({
  customerId: z
    .string({ message: "customerId must be a string" })
    .uuid({ message: "customerId must be a valid UUID" }),
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
  rfidUid: z
    .string({ message: "rfidUid must be a string" })
    .min(4, { message: "rfidUid looks too short to be real" }),
  expireDate: z
    .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
    .optional(),
  initialMainAmount: z
    .number({ message: "initialMainAmount must be a number" })
    .min(0)
    .optional(),
  initialBonusAmount: z
    .number({ message: "initialBonusAmount must be a number" })
    .min(0)
    .optional(),
  // NEW (Card Categories, final phase) - manual category pick (the
  // cashier's dropdown, or the shortage fallback picker). Optional -
  // when omitted, card.service.ts resolves it itself (single active
  // category at the branch -> auto; otherwise amount-range match ->
  // manual pick required).
  categoryId: z.string().uuid().optional(),
});

export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// The everyday flow - one form, one submit: customer + card + first
// recharge, created together. Matches the old software's "fill details,
// pick a quick-payment tile, hit Make Request" screen exactly.
const paymentSplitSchema = z.object({
  paymentMode: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().positive(),
});

export const registerCustomerWithCardSchema = z.object({
  name: z.string({ message: "name is required" }).min(2),
  phone: z.string({ message: "phone is required" }).min(10).max(20),
  email: z.string().email().optional(),
  // FIXED - DOB is now mandatory when registering a new customer +
  // card together, same as createCustomerSchema.
  dob: z
    .string({ message: "DOB is required (YYYY-MM-DD)" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
  locationId: z.string({ message: "locationId is required" }).uuid(),
  rfidUid: z.string({ message: "rfidUid is required" }).min(1),
  expireDate: z.string().optional(),
  initialMainAmount: z.number().min(0).optional(),
  initialBonusAmount: z.number().min(0).optional(),
  // NEW (Phase A) - same treatment as rechargeCardSchema: the client
  // names a coupon code, the server looks it up and computes the
  // discount. Meaningful only when an initial balance is actually
  // being collected.
  couponCode: z
    .string({ message: "couponCode must be a string" })
    .min(1)
    .optional(),
  // Only meaningful when an initial balance is actually being
  // collected. Optional overall, since a $0 card issue has nothing to
  // record a payment mode for.
  paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
  splits: z
    .array(paymentSplitSchema)
    .min(2, { message: "A split payment needs at least 2 tenders" })
    .optional(),
  // NEW (Card Categories, final phase) - same manual override as
  // issueCardSchema's categoryId. Also doubles as "which package this
  // card creation is tied to" when the resolution should go through
  // Package.defaultCategoryId instead of an amount range.
  categoryId: z.string().uuid().optional(),
  packageId: z.string().uuid().optional(),
});
export type RegisterCustomerWithCardDTO = z.infer<
  typeof registerCustomerWithCardSchema
>;

// Replaces a lost/misplaced card - the old card is marked "lost" and its
// balance + points move to the new card, so a customer never loses money
// just because their physical card went missing. reason/remarks give a
// permanent accountability trail; feeAmount defaults to the tenant's
// configured minimum when omitted (enforced in card.service.ts), and can
// be waived to 0 or split across tenders like any other payment.
const feeSplitSchema = z.object({
  paymentMode: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().positive(),
});

export const reissueCardSchema = z.object({
  oldCardId: z
    .string({ message: "oldCardId must be a string" })
    .uuid({ message: "oldCardId must be a valid UUID" }),
  newRfidUid: z
    .string({ message: "newRfidUid must be a string" })
    .min(4, { message: "newRfidUid looks too short to be real" }),
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
  reason: z.enum(["lost", "damaged", "stolen", "other"], {
    message: "reason is required",
  }),
  remarks: z.string().optional(),
  feeAmount: z.number().min(0).optional(),
  paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
  splits: z.array(feeSplitSchema).min(2).optional(),
  // NEW (Card Categories) - lets the cashier manually pick a category
  // after a CardStockExhaustedError (the old card's exact category
  // and its configured fallback(s) are both at 0 stock AT THIS
  // BRANCH - stock is per-location, so this is common right after the
  // per-location migration, or simply when reissuing at a different
  // branch than usual). When omitted, behaves exactly as before - the
  // old card's own category is carried over.
  categoryId: z.string().uuid().optional(),
});
export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// NEW - Game Cards (master/technician/soft_play_exit/party). No
// money involved at all - governed by a list of {deviceId, maxPlays}
// entitlements instead. devices is left empty/omitted for a "master"
// card (it gets a single "every device" entitlement automatically in
// the service layer) - every other type requires at least one.
const gameCardDeviceSchema = z.object({
  deviceId: z
    .string({ message: "deviceId must be a string" })
    .uuid({ message: "deviceId must be a valid UUID" }),
  // Omitted or null = unlimited plays on this device.
  maxPlays: z.number().int().positive().optional(),
});

export const issueGameCardSchema = z
  .object({
    cardType: z.enum(["master", "technician", "soft_play_exit", "party"], {
      message: "cardType must be master, technician, soft_play_exit, or party",
    }),
    locationId: z
      .string({ message: "locationId must be a string" })
      .uuid({ message: "locationId must be a valid UUID" }),
    rfidUid: z
      .string({ message: "rfidUid must be a string" })
      .min(4, { message: "rfidUid looks too short to be real" }),
    devices: z.array(gameCardDeviceSchema).optional(),
    validForMinutes: z.number().int().positive().optional(),
    partyLabel: z.string().max(150).optional(),
    // NEW - which package sale this card belongs to. Only meaningful
    // for cardType: "party" - links this specific physical card back
    // to the CustomerPackage row the customer actually paid for, so
    // "how many cards for this package" is a simple count.
    customerPackageId: z.string().uuid().optional(),
  })
  .refine(
    (data) => data.cardType === "master" || (data.devices?.length ?? 0) > 0,
    {
      message:
        "At least one device is required for technician, soft_play_exit, and party cards",
      path: ["devices"],
    },
  )
  .refine((data) => data.cardType !== "party" || data.validForMinutes != null, {
    message: "validForMinutes is required for a party card",
    path: ["validForMinutes"],
  });
export type IssueGameCardDTO = z.infer<typeof issueGameCardSchema>;

// NEW - editing which devices a technician or party card can play.
// Fully REPLACES the current active list (simplest mental model: "this
// is the list now", not an incremental add/remove diff). For a party
// card this does NOT touch expiresAt/partyLabel - see
// resetPartyCardSchema below for starting a genuinely new party.
export const updateGameCardEntitlementsSchema = z.object({
  devices: z
    .array(gameCardDeviceSchema)
    .min(1, { message: "At least one device is required" }),
});
export type UpdateGameCardEntitlementsDTO = z.infer<
  typeof updateGameCardEntitlementsSchema
>;

// NEW - resetting a party card for a brand-new party. Same physical
// card (same rfidUid), fresh everything else: new device list, new
// expiry window starting now, new label. Only valid for a card whose
// cardType is already "party".
export const resetPartyCardSchema = z.object({
  devices: z
    .array(gameCardDeviceSchema)
    .min(1, { message: "At least one device is required" }),
  validForMinutes: z
    .number({ message: "validForMinutes is required" })
    .int()
    .positive(),
  partyLabel: z.string().max(150).optional(),
});
export type ResetPartyCardDTO = z.infer<typeof resetPartyCardSchema>;

export const blockCardSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
});
export type BlockCardDTO = z.infer<typeof blockCardSchema>;

// NEW - Card Merge: combine several of one customer's cards onto a
// single surviving card. targetCardId is the card that stays active
// and ends up with the combined balance; sourceCardIds are the ones
// being merged away (reset to unassigned, zero balance, detached from
// the customer - the exact same "card management" meaning this app's
// other admin-only card actions already use).
export const mergeCardsSchema = z.object({
  targetCardId: z
    .string({ message: "targetCardId must be a string" })
    .uuid({ message: "targetCardId must be a valid UUID" }),
  sourceCardIds: z
    .array(
      z.string().uuid({ message: "Each sourceCardId must be a valid UUID" }),
    )
    .min(1, { message: "Select at least one card to merge away" })
    .max(20, { message: "Too many cards selected at once" }),
  remarks: z.string().max(500).optional(),
});
export type MergeCardsDTO = z.infer<typeof mergeCardsSchema>;
