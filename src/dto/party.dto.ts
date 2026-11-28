// // // // // // src/dto/party.dto.ts
// // // // // import { z } from "zod";

// // // // // const partyCardDeviceSchema = z.object({
// // // // //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// // // // //   maxPlays: z.number().int().positive().optional(),
// // // // // });

// // // // // const partyCardSchema = z.object({
// // // // //   rfidUid: z
// // // // //     .string({ message: "rfidUid must be a string" })
// // // // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // // // // });

// // // // // export const PARTY_CATEGORIES = [
// // // // //   "birthday_party",
// // // // //   "anniversary",
// // // // //   "corporate_event",
// // // // //   "reunion",
// // // // //   "get_together",
// // // // //   "other",
// // // // // ] as const;

// // // // // // Creates a party and issues ALL of its cards in one call - this IS
// // // // // // "how many cards", there's no separate count field: cards.length is
// // // // // // the count. Every card in a party shares the same label, the same
// // // // // // allowed-games list, and the same soft-play window - a party is, by
// // // // // // definition, one uniform batch.
// // // // // export const createPartySchema = z
// // // // //   .object({
// // // // //     locationId: z.string().uuid(),
// // // // //     // Which booking this party is for. Optional only because a
// // // // //     // genuinely booking-less party can still be created (e.g. data
// // // // //     // migrated from before this feature existed) - the normal flow
// // // // //     // (including a walk-in party, which gets a quick in-store
// // // // //     // booking created for it first) always has one.
// // // // //     bookingId: z.string().uuid().optional(),
// // // // //     packageId: z.string().uuid().optional(),
// // // // //     // Links back to a specific customer's purchased package (created
// // // // //     // via package.service.ts's assignPackage), when this party traces
// // // // //     // to one. Optional - plenty of parties are priced directly,
// // // // //     // with no separate "customer bought a package" step.
// // // // //     customerPackageId: z.string().uuid().optional(),
// // // // //     label: z
// // // // //       .string()
// // // // //       .min(1)
// // // // //       .max(100, {
// // // // //         message: "Keep the label short - it shows on the device screen too",
// // // // //       }),
// // // // //     category: z.enum(PARTY_CATEGORIES).default("other"),
// // // // //     cards: z
// // // // //       .array(partyCardSchema)
// // // // //       .min(1, { message: "At least one card is required" }),
// // // // //     // The per-card rate. Optional when packageId is given (the
// // // // //     // package's own basePrice is used); required otherwise, since
// // // // //     // there's nothing else to derive a list price from.
// // // // //     unitPrice: z.number().min(0).optional(),
// // // // //     // What was actually agreed/charged in total. Omit this to charge
// // // // //     // the full list price (cards.length x unitPrice) with no
// // // // //     // discount at all.
// // // // //     finalTotal: z.number().min(0).optional(),
// // // // //     // Required the moment finalTotal comes in under the list price -
// // // // //     // enforced in the service, where the actual list price is known.
// // // // //     discountReason: z.string().min(5).optional(),
// // // // //     devices: z.array(partyCardDeviceSchema).min(1, {
// // // // //       message: "At least one allowed game is required for a party card",
// // // // //     }),
// // // // //     // How long EVERY card in this party stays active overall (the
// // // // //     // party's whole duration) - after this, the card stops working
// // // // //     // entirely. Required, same rule issueGameCardSchema already
// // // // //     // enforces for a standalone party card.
// // // // //     durationMinutes: z
// // // // //       .number()
// // // // //       .int()
// // // // //       .positive({ message: "durationMinutes is required for a party" }),
// // // // //     // Minutes of soft play every card in this party gets at the
// // // // //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// // // // //     // above (that's how long the card lasts; this is how long one
// // // // //     // soft-play session on it runs). Omit to use the branch's normal
// // // // //     // default (60 minutes) - see cardService note for where this is
// // // // //     // actually read.
// // // // //     softPlayMinutes: z.number().int().positive().optional(),
// // // // //   })
// // // // //   .refine((data) => data.packageId || data.unitPrice != null, {
// // // // //     message: "unitPrice is required when no packageId is given",
// // // // //     path: ["unitPrice"],
// // // // //   });
// // // // // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // // // // export const voidPartySchema = z.object({
// // // // //   reason: z
// // // // //     .string()
// // // // //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // // // // });
// // // // // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // // // export const listPartiesSchema = z.object({
// // // // //   locationId: z.string().uuid().optional(),
// // // // //   bookingId: z.string().uuid().optional(),
// // // // //   startDate: z
// // // // //     .string()
// // // // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // // // //     .optional(),
// // // // //   endDate: z
// // // // //     .string()
// // // // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // // // //     .optional(),
// // // // //   page: z.coerce.number().int().positive().optional(),
// // // // //   pageSize: z.coerce.number().int().positive().optional(),
// // // // // });
// // // // // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // // // src/dto/party.dto.ts
// // // // import { z } from "zod";

// // // // const partyCardDeviceSchema = z.object({
// // // //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// // // //   maxPlays: z.number().int().positive().optional(),
// // // // });

// // // // const partyCardSchema = z.object({
// // // //   rfidUid: z
// // // //     .string({ message: "rfidUid must be a string" })
// // // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // // // });

// // // // export const PARTY_CATEGORIES = [
// // // //   "birthday_party",
// // // //   "anniversary",
// // // //   "corporate_event",
// // // //   "reunion",
// // // //   "get_together",
// // // //   "other",
// // // // ] as const;

// // // // // Creates a party and issues ALL of its cards in one call - this IS
// // // // // "how many cards", there's no separate count field: cards.length is
// // // // // the count. Every card in a party shares the same label, the same
// // // // // allowed-games list, and the same soft-play window - a party is, by
// // // // // definition, one uniform batch.
// // // // export const createPartySchema = z
// // // //   .object({
// // // //     locationId: z.string().uuid(),
// // // //     // Which booking this party is for. Optional only because a
// // // //     // genuinely booking-less party can still be created (e.g. data
// // // //     // migrated from before this feature existed) - the normal flow
// // // //     // (including a walk-in party, which gets a quick in-store
// // // //     // booking created for it first) always has one.
// // // //     bookingId: z.string().uuid().optional(),
// // // //     packageId: z.string().uuid().optional(),
// // // //     // Links back to a specific customer's purchased package (created
// // // //     // via package.service.ts's assignPackage), when this party traces
// // // //     // to one. Optional - plenty of parties are priced directly,
// // // //     // with no separate "customer bought a package" step.
// // // //     customerPackageId: z.string().uuid().optional(),
// // // //     label: z.string().min(1).max(100, {
// // // //       message: "Keep the label short - it shows on the device screen too",
// // // //     }),
// // // //     category: z.enum(PARTY_CATEGORIES).default("other"),
// // // //     cards: z
// // // //       .array(partyCardSchema)
// // // //       .min(1, { message: "At least one card is required" }),
// // // //     // The per-card rate. Optional when packageId is given (the
// // // //     // package's own basePrice is used); required otherwise, since
// // // //     // there's nothing else to derive a list price from.
// // // //     unitPrice: z.number().min(0).optional(),
// // // //     // What was actually agreed/charged in total. Omit this to charge
// // // //     // the full list price (cards.length x unitPrice) with no
// // // //     // discount at all.
// // // //     finalTotal: z.number().min(0).optional(),
// // // //     // Required the moment finalTotal comes in under the list price -
// // // //     // enforced in the service, where the actual list price is known.
// // // //     discountReason: z.string().min(5).optional(),
// // // //     devices: z.array(partyCardDeviceSchema).min(1, {
// // // //       message: "At least one allowed game is required for a party card",
// // // //     }),
// // // //     // How long EVERY card in this party stays active overall (the
// // // //     // party's whole duration) - after this, the card stops working
// // // //     // entirely. Required, same rule issueGameCardSchema already
// // // //     // enforces for a standalone party card.
// // // //     durationMinutes: z
// // // //       .number()
// // // //       .int()
// // // //       .positive({ message: "durationMinutes is required for a party" }),
// // // //     // Minutes of soft play every card in this party gets at the
// // // //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// // // //     // above (that's how long the card lasts; this is how long one
// // // //     // soft-play session on it runs). Omit to use the branch's normal
// // // //     // default (60 minutes) - see cardService note for where this is
// // // //     // actually read.
// // // //     softPlayMinutes: z.number().int().positive().optional(),
// // // //   })
// // // //   .refine((data) => data.packageId || data.unitPrice != null, {
// // // //     message: "unitPrice is required when no packageId is given",
// // // //     path: ["unitPrice"],
// // // //   });
// // // // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // // // export const voidPartySchema = z.object({
// // // //   reason: z
// // // //     .string()
// // // //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // // // });
// // // // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // // // NEW - adds MORE cards to a party that's already running, instead of
// // // // // forcing a second, disconnected Party record for latecomers. Most
// // // // // fields are deliberately absent here (no label/category/devices/
// // // // // durationMinutes) because they're all INHERITED from the party
// // // // // being added to, in the service - see addCardsToParty's own comment
// // // // // for exactly what's copied vs what this lets you override.
// // // // export const addCardsToPartySchema = z.object({
// // // //   cards: z
// // // //     .array(partyCardSchema)
// // // //     .min(1, { message: "At least one card is required" }),
// // // //   // Defaults to the party's own existing unitPrice when omitted - only
// // // //   // pass this to charge the new cards at a different rate than the
// // // //   // original batch was charged.
// // // //   unitPrice: z.number().min(0).optional(),
// // // //   // What was actually agreed for just these NEW cards (on top of the
// // // //   // party's existing total). Omit to charge the full list price
// // // //   // (cards.length x unitPrice) with no discount.
// // // //   finalTotal: z.number().min(0).optional(),
// // // //   // Required the moment finalTotal comes in under these new cards'
// // // //   // own list price - enforced in the service.
// // // //   discountReason: z.string().min(5).optional(),
// // // //   // NEW - "match" (default, omit this field) copies the REMAINING
// // // //   // time off one of the party's own still-active cards, so a
// // // //   // latecomer's card ends when the rest of the party does. Passing an
// // // //   // explicit number here instead gives the new cards THEIR OWN fresh
// // // //   // duration - for the genuine case where staff wants to deliberately
// // // //   // run these particular cards longer/shorter than the original batch
// // // //   // (e.g. the party itself got extended, or these are for a separate
// // // //   // after-party slot). Service-level validation only - "did you
// // // //   // really mean a custom duration" is a judgment call for staff, not
// // // //   // something a schema can gatekeep.
// // // //   durationMinutes: z.number().int().positive().optional(),
// // // // });
// // // // export type AddCardsToPartyDTO = z.infer<typeof addCardsToPartySchema>;

// // // // export const listPartiesSchema = z.object({
// // // //   locationId: z.string().uuid().optional(),
// // // //   bookingId: z.string().uuid().optional(),
// // // //   startDate: z
// // // //     .string()
// // // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // // //     .optional(),
// // // //   endDate: z
// // // //     .string()
// // // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // // //     .optional(),
// // // //   page: z.coerce.number().int().positive().optional(),
// // // //   pageSize: z.coerce.number().int().positive().optional(),
// // // // });
// // // // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // // // src/dto/party.dto.ts
// // // // import { z } from "zod";

// // // // const partyCardDeviceSchema = z.object({
// // // //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// // // //   maxPlays: z.number().int().positive().optional(),
// // // // });

// // // // const partyCardSchema = z.object({
// // // //   rfidUid: z
// // // //     .string({ message: "rfidUid must be a string" })
// // // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // // // });

// // // // export const PARTY_CATEGORIES = [
// // // //   "birthday_party",
// // // //   "anniversary",
// // // //   "corporate_event",
// // // //   "reunion",
// // // //   "get_together",
// // // //   "other",
// // // // ] as const;

// // // // // Creates a party and issues ALL of its cards in one call - this IS
// // // // // "how many cards", there's no separate count field: cards.length is
// // // // // the count. Every card in a party shares the same label, the same
// // // // // allowed-games list, and the same soft-play window - a party is, by
// // // // // definition, one uniform batch.
// // // // export const createPartySchema = z
// // // //   .object({
// // // //     locationId: z.string().uuid(),
// // // //     // Which booking this party is for. Optional only because a
// // // //     // genuinely booking-less party can still be created (e.g. data
// // // //     // migrated from before this feature existed) - the normal flow
// // // //     // (including a walk-in party, which gets a quick in-store
// // // //     // booking created for it first) always has one.
// // // //     bookingId: z.string().uuid().optional(),
// // // //     packageId: z.string().uuid().optional(),
// // // //     // Links back to a specific customer's purchased package (created
// // // //     // via package.service.ts's assignPackage), when this party traces
// // // //     // to one. Optional - plenty of parties are priced directly,
// // // //     // with no separate "customer bought a package" step.
// // // //     customerPackageId: z.string().uuid().optional(),
// // // //     label: z
// // // //       .string()
// // // //       .min(1)
// // // //       .max(100, {
// // // //         message: "Keep the label short - it shows on the device screen too",
// // // //       }),
// // // //     category: z.enum(PARTY_CATEGORIES).default("other"),
// // // //     cards: z
// // // //       .array(partyCardSchema)
// // // //       .min(1, { message: "At least one card is required" }),
// // // //     // The per-card rate. Optional when packageId is given (the
// // // //     // package's own basePrice is used); required otherwise, since
// // // //     // there's nothing else to derive a list price from.
// // // //     unitPrice: z.number().min(0).optional(),
// // // //     // What was actually agreed/charged in total. Omit this to charge
// // // //     // the full list price (cards.length x unitPrice) with no
// // // //     // discount at all.
// // // //     finalTotal: z.number().min(0).optional(),
// // // //     // Required the moment finalTotal comes in under the list price -
// // // //     // enforced in the service, where the actual list price is known.
// // // //     discountReason: z.string().min(5).optional(),
// // // //     devices: z.array(partyCardDeviceSchema).min(1, {
// // // //       message: "At least one allowed game is required for a party card",
// // // //     }),
// // // //     // How long EVERY card in this party stays active overall (the
// // // //     // party's whole duration) - after this, the card stops working
// // // //     // entirely. Required, same rule issueGameCardSchema already
// // // //     // enforces for a standalone party card.
// // // //     durationMinutes: z
// // // //       .number()
// // // //       .int()
// // // //       .positive({ message: "durationMinutes is required for a party" }),
// // // //     // Minutes of soft play every card in this party gets at the
// // // //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// // // //     // above (that's how long the card lasts; this is how long one
// // // //     // soft-play session on it runs). Omit to use the branch's normal
// // // //     // default (60 minutes) - see cardService note for where this is
// // // //     // actually read.
// // // //     softPlayMinutes: z.number().int().positive().optional(),
// // // //   })
// // // //   .refine((data) => data.packageId || data.unitPrice != null, {
// // // //     message: "unitPrice is required when no packageId is given",
// // // //     path: ["unitPrice"],
// // // //   });
// // // // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // // // export const voidPartySchema = z.object({
// // // //   reason: z
// // // //     .string()
// // // //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // // // });
// // // // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // // export const listPartiesSchema = z.object({
// // // //   locationId: z.string().uuid().optional(),
// // // //   bookingId: z.string().uuid().optional(),
// // // //   startDate: z
// // // //     .string()
// // // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // // //     .optional(),
// // // //   endDate: z
// // // //     .string()
// // // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // // //     .optional(),
// // // //   page: z.coerce.number().int().positive().optional(),
// // // //   pageSize: z.coerce.number().int().positive().optional(),
// // // // });
// // // // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // // src/dto/party.dto.ts
// // // import { z } from "zod";

// // // const partyCardDeviceSchema = z.object({
// // //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// // //   maxPlays: z.number().int().positive().optional(),
// // // });

// // // const partyCardSchema = z.object({
// // //   rfidUid: z
// // //     .string({ message: "rfidUid must be a string" })
// // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // // });

// // // export const PARTY_CATEGORIES = [
// // //   "birthday_party",
// // //   "anniversary",
// // //   "corporate_event",
// // //   "reunion",
// // //   "get_together",
// // //   "other",
// // // ] as const;

// // // // Creates a party and issues ALL of its cards in one call - this IS
// // // // "how many cards", there's no separate count field: cards.length is
// // // // the count. Every card in a party shares the same label, the same
// // // // allowed-games list, and the same soft-play window - a party is, by
// // // // definition, one uniform batch.
// // // export const createPartySchema = z.object({
// // //   locationId: z.string().uuid(),
// // //   // Which booking this party is for. Optional only because a
// // //   // genuinely booking-less party can still be created (e.g. data
// // //   // migrated from before this feature existed) - the normal flow
// // //   // (including a walk-in party, which gets a quick in-store
// // //   // booking created for it first) always has one.
// // //   bookingId: z.string().uuid().optional(),
// // //   packageId: z.string().uuid().optional(),
// // //   // Links back to a specific customer's purchased package (created
// // //   // via package.service.ts's assignPackage), when this party traces
// // //   // to one. Optional - plenty of parties are priced directly,
// // //   // with no separate "customer bought a package" step.
// // //   customerPackageId: z.string().uuid().optional(),
// // //   label: z.string().min(1).max(100, {
// // //     message: "Keep the label short - it shows on the device screen too",
// // //   }),
// // //   category: z.enum(PARTY_CATEGORIES).default("other"),
// // //   cards: z
// // //     .array(partyCardSchema)
// // //     .min(1, { message: "At least one card is required" }),
// // //   // The per-card rate. Optional when packageId is given (the
// // //   // package's own basePrice is used); required otherwise, since
// // //   // there's nothing else to derive a list price from.
// // //   unitPrice: z.number().min(0).optional(),
// // //   // What was actually agreed/charged in total. Omit this to charge
// // //   // the full list price (cards.length x unitPrice) with no
// // //   // discount at all.
// // //   finalTotal: z.number().min(0).optional(),
// // //   // Required the moment finalTotal comes in under the list price -
// // //   // enforced in the service, where the actual list price is known.
// // //   discountReason: z.string().min(5).optional(),
// // //   // CHANGED - optional now: when a package with preset games is chosen
// // //   // and no list is sent, the package's games are used. The service still
// // //   // refuses a party that ends up with no games at all.
// // //   devices: z.array(partyCardDeviceSchema).optional(),
// // //   // How long EVERY card in this party stays active overall (the
// // //   // party's whole duration) - after this, the card stops working
// // //   // entirely. Required, same rule issueGameCardSchema already
// // //   // enforces for a standalone party card.
// // //   durationMinutes: z
// // //     .number()
// // //     .int()
// // //     .positive({ message: "durationMinutes is required for a party" }),
// // //   // Minutes of soft play every card in this party gets at the
// // //   // soft-play exit scanner - a SEPARATE thing from durationMinutes
// // //   // above (that's how long the card lasts; this is how long one
// // //   // soft-play session on it runs). Omit to use the branch's normal
// // //   // default (60 minutes) - see cardService note for where this is
// // //   // actually read.
// // //   softPlayMinutes: z.number().int().positive().optional(),
// // // });
// // // // CHANGED - the old rule "unitPrice is required when no packageId is given"
// // // // is gone on purpose: a party can now be opened with the cards first and the
// // // // rate / discount settled at the end (see setPartyPricingSchema below).
// // // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // // export const voidPartySchema = z.object({
// // //   reason: z
// // //     .string()
// // //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // // });
// // // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // // NEW - adds MORE cards to a party that's already running, instead of
// // // // forcing a second, disconnected Party record for latecomers. Most
// // // // fields are deliberately absent here (no label/category/devices/
// // // // durationMinutes) because they're all INHERITED from the party
// // // // being added to, in the service - see addCardsToParty's own comment
// // // // for exactly what's copied vs what this lets you override.
// // // export const addCardsToPartySchema = z.object({
// // //   cards: z
// // //     .array(partyCardSchema)
// // //     .min(1, { message: "At least one card is required" }),
// // //   // Defaults to the party's own existing unitPrice when omitted - only
// // //   // pass this to charge the new cards at a different rate than the
// // //   // original batch was charged.
// // //   unitPrice: z.number().min(0).optional(),
// // //   // What was actually agreed for just these NEW cards (on top of the
// // //   // party's existing total). Omit to charge the full list price
// // //   // (cards.length x unitPrice) with no discount.
// // //   finalTotal: z.number().min(0).optional(),
// // //   // Required the moment finalTotal comes in under these new cards'
// // //   // own list price - enforced in the service.
// // //   discountReason: z.string().min(5).optional(),
// // //   // NEW - "match" (default, omit this field) copies the REMAINING
// // //   // time off one of the party's own still-active cards, so a
// // //   // latecomer's card ends when the rest of the party does. Passing an
// // //   // explicit number here instead gives the new cards THEIR OWN fresh
// // //   // duration - for the genuine case where staff wants to deliberately
// // //   // run these particular cards longer/shorter than the original batch
// // //   // (e.g. the party itself got extended, or these are for a separate
// // //   // after-party slot). Service-level validation only - "did you
// // //   // really mean a custom duration" is a judgment call for staff, not
// // //   // something a schema can gatekeep.
// // //   durationMinutes: z.number().int().positive().optional(),
// // // });
// // // export type AddCardsToPartyDTO = z.infer<typeof addCardsToPartySchema>;

// // // export const listPartiesSchema = z.object({
// // //   locationId: z.string().uuid().optional(),
// // //   bookingId: z.string().uuid().optional(),
// // //   startDate: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // //     .optional(),
// // //   endDate: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // //     .optional(),
// // //   page: z.coerce.number().int().positive().optional(),
// // //   pageSize: z.coerce.number().int().positive().optional(),
// // // });
// // // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // // ---------------------------------------------------------------------
// // // // NEW - party "open bill" (settle later) endpoints
// // // // ---------------------------------------------------------------------

// // // // Change the rate and/or discount of a still-open party. Give the discount as
// // // // EITHER a rupee amount OR a percent, never both. Discounts need a reason.
// // // export const setPartyPricingSchema = z
// // //   .object({
// // //     unitPrice: z.number().min(0).optional(),
// // //     discountAmount: z.number().min(0).optional(),
// // //     discountPercent: z.number().min(0).max(100).optional(),
// // //     discountReason: z.string().min(5).optional(),
// // //   })
// // //   .refine((d) => !(d.discountAmount != null && d.discountPercent != null), {
// // //     message: "Give the discount as an amount OR a percent, not both",
// // //     path: ["discountAmount"],
// // //   })
// // //   .refine(
// // //     (d) =>
// // //       d.unitPrice != null ||
// // //       d.discountAmount != null ||
// // //       d.discountPercent != null,
// // //     { message: "Nothing to change", path: ["unitPrice"] },
// // //   );
// // // export type SetPartyPricingDTO = z.infer<typeof setPartyPricingSchema>;

// // // // Take UNUSED cards off an open party (the bill goes down with them).
// // // export const removePartyCardsSchema = z.object({
// // //   cardIds: z
// // //     .array(z.string().uuid())
// // //     .min(1, { message: "Pick at least one card to remove" })
// // //     .max(500),
// // // });
// // // export type RemovePartyCardsDTO = z.infer<typeof removePartyCardsSchema>;

// // // // Super admin only - permanently remove a (test) party and everything it
// // // // created. The party name must be typed exactly, plus a real reason.
// // // export const purgePartySchema = z.object({
// // //   confirmLabel: z
// // //     .string()
// // //     .min(1, { message: "Type the party name to confirm" }),
// // //   reason: z
// // //     .string()
// // //     .min(5, { message: "A genuine reason (5+ characters) is required" })
// // //     .max(500),
// // // });
// // // export type PurgePartyDTO = z.infer<typeof purgePartySchema>;

// // // // // src/dto/party.dto.ts
// // // // import { z } from "zod";

// // // // const partyCardDeviceSchema = z.object({
// // // //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// // // //   maxPlays: z.number().int().positive().optional(),
// // // // });

// // // // const partyCardSchema = z.object({
// // // //   rfidUid: z
// // // //     .string({ message: "rfidUid must be a string" })
// // // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // // // });

// // // // export const PARTY_CATEGORIES = [
// // // //   "birthday_party",
// // // //   "anniversary",
// // // //   "corporate_event",
// // // //   "reunion",
// // // //   "get_together",
// // // //   "other",
// // // // ] as const;

// // // // // Creates a party and issues ALL of its cards in one call - this IS
// // // // // "how many cards", there's no separate count field: cards.length is
// // // // // the count. Every card in a party shares the same label, the same
// // // // // allowed-games list, and the same soft-play window - a party is, by
// // // // // definition, one uniform batch.
// // // // export const createPartySchema = z
// // // //   .object({
// // // //     locationId: z.string().uuid(),
// // // //     // Which booking this party is for. Optional only because a
// // // //     // genuinely booking-less party can still be created (e.g. data
// // // //     // migrated from before this feature existed) - the normal flow
// // // //     // (including a walk-in party, which gets a quick in-store
// // // //     // booking created for it first) always has one.
// // // //     bookingId: z.string().uuid().optional(),
// // // //     packageId: z.string().uuid().optional(),
// // // //     // Links back to a specific customer's purchased package (created
// // // //     // via package.service.ts's assignPackage), when this party traces
// // // //     // to one. Optional - plenty of parties are priced directly,
// // // //     // with no separate "customer bought a package" step.
// // // //     customerPackageId: z.string().uuid().optional(),
// // // //     label: z
// // // //       .string()
// // // //       .min(1)
// // // //       .max(100, {
// // // //         message: "Keep the label short - it shows on the device screen too",
// // // //       }),
// // // //     category: z.enum(PARTY_CATEGORIES).default("other"),
// // // //     cards: z
// // // //       .array(partyCardSchema)
// // // //       .min(1, { message: "At least one card is required" }),
// // // //     // The per-card rate. Optional when packageId is given (the
// // // //     // package's own basePrice is used); required otherwise, since
// // // //     // there's nothing else to derive a list price from.
// // // //     unitPrice: z.number().min(0).optional(),
// // // //     // What was actually agreed/charged in total. Omit this to charge
// // // //     // the full list price (cards.length x unitPrice) with no
// // // //     // discount at all.
// // // //     finalTotal: z.number().min(0).optional(),
// // // //     // Required the moment finalTotal comes in under the list price -
// // // //     // enforced in the service, where the actual list price is known.
// // // //     discountReason: z.string().min(5).optional(),
// // // //     devices: z.array(partyCardDeviceSchema).min(1, {
// // // //       message: "At least one allowed game is required for a party card",
// // // //     }),
// // // //     // How long EVERY card in this party stays active overall (the
// // // //     // party's whole duration) - after this, the card stops working
// // // //     // entirely. Required, same rule issueGameCardSchema already
// // // //     // enforces for a standalone party card.
// // // //     durationMinutes: z
// // // //       .number()
// // // //       .int()
// // // //       .positive({ message: "durationMinutes is required for a party" }),
// // // //     // Minutes of soft play every card in this party gets at the
// // // //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// // // //     // above (that's how long the card lasts; this is how long one
// // // //     // soft-play session on it runs). Omit to use the branch's normal
// // // //     // default (60 minutes) - see cardService note for where this is
// // // //     // actually read.
// // // //     softPlayMinutes: z.number().int().positive().optional(),
// // // //   })
// // // //   .refine((data) => data.packageId || data.unitPrice != null, {
// // // //     message: "unitPrice is required when no packageId is given",
// // // //     path: ["unitPrice"],
// // // //   });
// // // // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // // // export const voidPartySchema = z.object({
// // // //   reason: z
// // // //     .string()
// // // //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // // // });
// // // // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // // export const listPartiesSchema = z.object({
// // // //   locationId: z.string().uuid().optional(),
// // // //   bookingId: z.string().uuid().optional(),
// // // //   startDate: z
// // // //     .string()
// // // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // // //     .optional(),
// // // //   endDate: z
// // // //     .string()
// // // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // // //     .optional(),
// // // //   page: z.coerce.number().int().positive().optional(),
// // // //   pageSize: z.coerce.number().int().positive().optional(),
// // // // });
// // // // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // // src/dto/party.dto.ts
// // // import { z } from "zod";

// // // const partyCardDeviceSchema = z.object({
// // //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// // //   maxPlays: z.number().int().positive().optional(),
// // // });

// // // const partyCardSchema = z.object({
// // //   rfidUid: z
// // //     .string({ message: "rfidUid must be a string" })
// // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // // });

// // // export const PARTY_CATEGORIES = [
// // //   "birthday_party",
// // //   "anniversary",
// // //   "corporate_event",
// // //   "reunion",
// // //   "get_together",
// // //   "other",
// // // ] as const;

// // // // Creates a party and issues ALL of its cards in one call - this IS
// // // // "how many cards", there's no separate count field: cards.length is
// // // // the count. Every card in a party shares the same label, the same
// // // // allowed-games list, and the same soft-play window - a party is, by
// // // // definition, one uniform batch.
// // // export const createPartySchema = z
// // //   .object({
// // //     locationId: z.string().uuid(),
// // //     // Which booking this party is for. Optional only because a
// // //     // genuinely booking-less party can still be created (e.g. data
// // //     // migrated from before this feature existed) - the normal flow
// // //     // (including a walk-in party, which gets a quick in-store
// // //     // booking created for it first) always has one.
// // //     bookingId: z.string().uuid().optional(),
// // //     packageId: z.string().uuid().optional(),
// // //     // Links back to a specific customer's purchased package (created
// // //     // via package.service.ts's assignPackage), when this party traces
// // //     // to one. Optional - plenty of parties are priced directly,
// // //     // with no separate "customer bought a package" step.
// // //     customerPackageId: z.string().uuid().optional(),
// // //     label: z.string().min(1).max(100, {
// // //       message: "Keep the label short - it shows on the device screen too",
// // //     }),
// // //     category: z.enum(PARTY_CATEGORIES).default("other"),
// // //     cards: z
// // //       .array(partyCardSchema)
// // //       .min(1, { message: "At least one card is required" }),
// // //     // The per-card rate. Optional when packageId is given (the
// // //     // package's own basePrice is used); required otherwise, since
// // //     // there's nothing else to derive a list price from.
// // //     unitPrice: z.number().min(0).optional(),
// // //     // What was actually agreed/charged in total. Omit this to charge
// // //     // the full list price (cards.length x unitPrice) with no
// // //     // discount at all.
// // //     finalTotal: z.number().min(0).optional(),
// // //     // Required the moment finalTotal comes in under the list price -
// // //     // enforced in the service, where the actual list price is known.
// // //     discountReason: z.string().min(5).optional(),
// // //     devices: z.array(partyCardDeviceSchema).min(1, {
// // //       message: "At least one allowed game is required for a party card",
// // //     }),
// // //     // How long EVERY card in this party stays active overall (the
// // //     // party's whole duration) - after this, the card stops working
// // //     // entirely. Required, same rule issueGameCardSchema already
// // //     // enforces for a standalone party card.
// // //     durationMinutes: z
// // //       .number()
// // //       .int()
// // //       .positive({ message: "durationMinutes is required for a party" }),
// // //     // Minutes of soft play every card in this party gets at the
// // //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// // //     // above (that's how long the card lasts; this is how long one
// // //     // soft-play session on it runs). Omit to use the branch's normal
// // //     // default (60 minutes) - see cardService note for where this is
// // //     // actually read.
// // //     softPlayMinutes: z.number().int().positive().optional(),
// // //   })
// // //   .refine((data) => data.packageId || data.unitPrice != null, {
// // //     message: "unitPrice is required when no packageId is given",
// // //     path: ["unitPrice"],
// // //   });
// // // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // // export const voidPartySchema = z.object({
// // //   reason: z
// // //     .string()
// // //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // // });
// // // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // // NEW - adds MORE cards to a party that's already running, instead of
// // // // forcing a second, disconnected Party record for latecomers. Most
// // // // fields are deliberately absent here (no label/category/devices/
// // // // durationMinutes) because they're all INHERITED from the party
// // // // being added to, in the service - see addCardsToParty's own comment
// // // // for exactly what's copied vs what this lets you override.
// // // export const addCardsToPartySchema = z.object({
// // //   cards: z
// // //     .array(partyCardSchema)
// // //     .min(1, { message: "At least one card is required" }),
// // //   // Defaults to the party's own existing unitPrice when omitted - only
// // //   // pass this to charge the new cards at a different rate than the
// // //   // original batch was charged.
// // //   unitPrice: z.number().min(0).optional(),
// // //   // What was actually agreed for just these NEW cards (on top of the
// // //   // party's existing total). Omit to charge the full list price
// // //   // (cards.length x unitPrice) with no discount.
// // //   finalTotal: z.number().min(0).optional(),
// // //   // Required the moment finalTotal comes in under these new cards'
// // //   // own list price - enforced in the service.
// // //   discountReason: z.string().min(5).optional(),
// // //   // NEW - "match" (default, omit this field) copies the REMAINING
// // //   // time off one of the party's own still-active cards, so a
// // //   // latecomer's card ends when the rest of the party does. Passing an
// // //   // explicit number here instead gives the new cards THEIR OWN fresh
// // //   // duration - for the genuine case where staff wants to deliberately
// // //   // run these particular cards longer/shorter than the original batch
// // //   // (e.g. the party itself got extended, or these are for a separate
// // //   // after-party slot). Service-level validation only - "did you
// // //   // really mean a custom duration" is a judgment call for staff, not
// // //   // something a schema can gatekeep.
// // //   durationMinutes: z.number().int().positive().optional(),
// // // });
// // // export type AddCardsToPartyDTO = z.infer<typeof addCardsToPartySchema>;

// // // export const listPartiesSchema = z.object({
// // //   locationId: z.string().uuid().optional(),
// // //   bookingId: z.string().uuid().optional(),
// // //   startDate: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // //     .optional(),
// // //   endDate: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // //     .optional(),
// // //   page: z.coerce.number().int().positive().optional(),
// // //   pageSize: z.coerce.number().int().positive().optional(),
// // // });
// // // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // // src/dto/party.dto.ts
// // // import { z } from "zod";

// // // const partyCardDeviceSchema = z.object({
// // //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// // //   maxPlays: z.number().int().positive().optional(),
// // // });

// // // const partyCardSchema = z.object({
// // //   rfidUid: z
// // //     .string({ message: "rfidUid must be a string" })
// // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // // });

// // // export const PARTY_CATEGORIES = [
// // //   "birthday_party",
// // //   "anniversary",
// // //   "corporate_event",
// // //   "reunion",
// // //   "get_together",
// // //   "other",
// // // ] as const;

// // // // Creates a party and issues ALL of its cards in one call - this IS
// // // // "how many cards", there's no separate count field: cards.length is
// // // // the count. Every card in a party shares the same label, the same
// // // // allowed-games list, and the same soft-play window - a party is, by
// // // // definition, one uniform batch.
// // // export const createPartySchema = z
// // //   .object({
// // //     locationId: z.string().uuid(),
// // //     // Which booking this party is for. Optional only because a
// // //     // genuinely booking-less party can still be created (e.g. data
// // //     // migrated from before this feature existed) - the normal flow
// // //     // (including a walk-in party, which gets a quick in-store
// // //     // booking created for it first) always has one.
// // //     bookingId: z.string().uuid().optional(),
// // //     packageId: z.string().uuid().optional(),
// // //     // Links back to a specific customer's purchased package (created
// // //     // via package.service.ts's assignPackage), when this party traces
// // //     // to one. Optional - plenty of parties are priced directly,
// // //     // with no separate "customer bought a package" step.
// // //     customerPackageId: z.string().uuid().optional(),
// // //     label: z
// // //       .string()
// // //       .min(1)
// // //       .max(100, {
// // //         message: "Keep the label short - it shows on the device screen too",
// // //       }),
// // //     category: z.enum(PARTY_CATEGORIES).default("other"),
// // //     cards: z
// // //       .array(partyCardSchema)
// // //       .min(1, { message: "At least one card is required" }),
// // //     // The per-card rate. Optional when packageId is given (the
// // //     // package's own basePrice is used); required otherwise, since
// // //     // there's nothing else to derive a list price from.
// // //     unitPrice: z.number().min(0).optional(),
// // //     // What was actually agreed/charged in total. Omit this to charge
// // //     // the full list price (cards.length x unitPrice) with no
// // //     // discount at all.
// // //     finalTotal: z.number().min(0).optional(),
// // //     // Required the moment finalTotal comes in under the list price -
// // //     // enforced in the service, where the actual list price is known.
// // //     discountReason: z.string().min(5).optional(),
// // //     devices: z.array(partyCardDeviceSchema).min(1, {
// // //       message: "At least one allowed game is required for a party card",
// // //     }),
// // //     // How long EVERY card in this party stays active overall (the
// // //     // party's whole duration) - after this, the card stops working
// // //     // entirely. Required, same rule issueGameCardSchema already
// // //     // enforces for a standalone party card.
// // //     durationMinutes: z
// // //       .number()
// // //       .int()
// // //       .positive({ message: "durationMinutes is required for a party" }),
// // //     // Minutes of soft play every card in this party gets at the
// // //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// // //     // above (that's how long the card lasts; this is how long one
// // //     // soft-play session on it runs). Omit to use the branch's normal
// // //     // default (60 minutes) - see cardService note for where this is
// // //     // actually read.
// // //     softPlayMinutes: z.number().int().positive().optional(),
// // //   })
// // //   .refine((data) => data.packageId || data.unitPrice != null, {
// // //     message: "unitPrice is required when no packageId is given",
// // //     path: ["unitPrice"],
// // //   });
// // // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // // export const voidPartySchema = z.object({
// // //   reason: z
// // //     .string()
// // //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // // });
// // // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // export const listPartiesSchema = z.object({
// // //   locationId: z.string().uuid().optional(),
// // //   bookingId: z.string().uuid().optional(),
// // //   startDate: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // //     .optional(),
// // //   endDate: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // //     .optional(),
// // //   page: z.coerce.number().int().positive().optional(),
// // //   pageSize: z.coerce.number().int().positive().optional(),
// // // });
// // // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // src/dto/party.dto.ts
// // import { z } from "zod";

// // const partyCardDeviceSchema = z.object({
// //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// //   maxPlays: z.number().int().positive().optional(),
// // });

// // const partyCardSchema = z.object({
// //   rfidUid: z
// //     .string({ message: "rfidUid must be a string" })
// //     .min(4, { message: "rfidUid looks too short to be real" }),
// // });

// // export const PARTY_CATEGORIES = [
// //   "birthday_party",
// //   "anniversary",
// //   "corporate_event",
// //   "reunion",
// //   "get_together",
// //   "other",
// // ] as const;

// // // Creates a party and issues ALL of its cards in one call - this IS
// // // "how many cards", there's no separate count field: cards.length is
// // // the count. Every card in a party shares the same label, the same
// // // allowed-games list, and the same soft-play window - a party is, by
// // // definition, one uniform batch.
// // export const createPartySchema = z.object({
// //   locationId: z.string().uuid(),
// //   // Which booking this party is for. Optional only because a
// //   // genuinely booking-less party can still be created (e.g. data
// //   // migrated from before this feature existed) - the normal flow
// //   // (including a walk-in party, which gets a quick in-store
// //   // booking created for it first) always has one.
// //   bookingId: z.string().uuid().optional(),
// //   packageId: z.string().uuid().optional(),
// //   // Links back to a specific customer's purchased package (created
// //   // via package.service.ts's assignPackage), when this party traces
// //   // to one. Optional - plenty of parties are priced directly,
// //   // with no separate "customer bought a package" step.
// //   customerPackageId: z.string().uuid().optional(),
// //   label: z.string().min(1).max(100, {
// //     message: "Keep the label short - it shows on the device screen too",
// //   }),
// //   category: z.enum(PARTY_CATEGORIES).default("other"),
// //   cards: z
// //     .array(partyCardSchema)
// //     .min(1, { message: "At least one card is required" }),
// //   // The per-card rate. Optional when packageId is given (the
// //   // package's own basePrice is used); required otherwise, since
// //   // there's nothing else to derive a list price from.
// //   unitPrice: z.number().min(0).optional(),
// //   // What was actually agreed/charged in total. Omit this to charge
// //   // the full list price (cards.length x unitPrice) with no
// //   // discount at all.
// //   finalTotal: z.number().min(0).optional(),
// //   // Required the moment finalTotal comes in under the list price -
// //   // enforced in the service, where the actual list price is known.
// //   discountReason: z.string().min(5).optional(),
// //   // CHANGED - optional now: when a package with preset games is chosen
// //   // and no list is sent, the package's games are used. The service still
// //   // refuses a party that ends up with no games at all.
// //   devices: z.array(partyCardDeviceSchema).optional(),
// //   // How long EVERY card in this party stays active overall (the
// //   // party's whole duration) - after this, the card stops working
// //   // entirely. Required, same rule issueGameCardSchema already
// //   // enforces for a standalone party card.
// //   durationMinutes: z
// //     .number()
// //     .int()
// //     .positive({ message: "durationMinutes is required for a party" }),
// //   // Minutes of soft play every card in this party gets at the
// //   // soft-play exit scanner - a SEPARATE thing from durationMinutes
// //   // above (that's how long the card lasts; this is how long one
// //   // soft-play session on it runs). Omit to use the branch's normal
// //   // default (60 minutes) - see cardService note for where this is
// //   // actually read.
// //   softPlayMinutes: z.number().int().positive().optional(),
// // });
// // // CHANGED - the old rule "unitPrice is required when no packageId is given"
// // // is gone on purpose: a party can now be opened with the cards first and the
// // // rate / discount settled at the end (see setPartyPricingSchema below).
// // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // export const voidPartySchema = z.object({
// //   reason: z
// //     .string()
// //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// //   // NEW (Phase 1) - only needed when the party sits on a REAL booking that
// //   // already has an advance: what to do with that money.
// //   advanceAction: z.enum(["refund", "keep"]).optional(),
// // });
// // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // NEW - adds MORE cards to a party that's already running, instead of
// // // forcing a second, disconnected Party record for latecomers. Most
// // // fields are deliberately absent here (no label/category/devices/
// // // durationMinutes) because they're all INHERITED from the party
// // // being added to, in the service - see addCardsToParty's own comment
// // // for exactly what's copied vs what this lets you override.
// // export const addCardsToPartySchema = z.object({
// //   cards: z
// //     .array(partyCardSchema)
// //     .min(1, { message: "At least one card is required" }),
// //   // Defaults to the party's own existing unitPrice when omitted - only
// //   // pass this to charge the new cards at a different rate than the
// //   // original batch was charged.
// //   unitPrice: z.number().min(0).optional(),
// //   // What was actually agreed for just these NEW cards (on top of the
// //   // party's existing total). Omit to charge the full list price
// //   // (cards.length x unitPrice) with no discount.
// //   finalTotal: z.number().min(0).optional(),
// //   // Required the moment finalTotal comes in under these new cards'
// //   // own list price - enforced in the service.
// //   discountReason: z.string().min(5).optional(),
// //   // NEW - "match" (default, omit this field) copies the REMAINING
// //   // time off one of the party's own still-active cards, so a
// //   // latecomer's card ends when the rest of the party does. Passing an
// //   // explicit number here instead gives the new cards THEIR OWN fresh
// //   // duration - for the genuine case where staff wants to deliberately
// //   // run these particular cards longer/shorter than the original batch
// //   // (e.g. the party itself got extended, or these are for a separate
// //   // after-party slot). Service-level validation only - "did you
// //   // really mean a custom duration" is a judgment call for staff, not
// //   // something a schema can gatekeep.
// //   durationMinutes: z.number().int().positive().optional(),
// // });
// // export type AddCardsToPartyDTO = z.infer<typeof addCardsToPartySchema>;

// // export const listPartiesSchema = z.object({
// //   locationId: z.string().uuid().optional(),
// //   bookingId: z.string().uuid().optional(),
// //   startDate: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// //     .optional(),
// //   endDate: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// //     .optional(),
// //   page: z.coerce.number().int().positive().optional(),
// //   pageSize: z.coerce.number().int().positive().optional(),
// // });
// // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // ---------------------------------------------------------------------
// // // NEW - party "open bill" (settle later) endpoints
// // // ---------------------------------------------------------------------

// // // Change the rate and/or discount of a still-open party. Give the discount as
// // // EITHER a rupee amount OR a percent, never both. Discounts need a reason.
// // export const setPartyPricingSchema = z
// //   .object({
// //     unitPrice: z.number().min(0).optional(),
// //     discountAmount: z.number().min(0).optional(),
// //     discountPercent: z.number().min(0).max(100).optional(),
// //     discountReason: z.string().min(5).optional(),
// //   })
// //   .refine((d) => !(d.discountAmount != null && d.discountPercent != null), {
// //     message: "Give the discount as an amount OR a percent, not both",
// //     path: ["discountAmount"],
// //   })
// //   .refine(
// //     (d) =>
// //       d.unitPrice != null ||
// //       d.discountAmount != null ||
// //       d.discountPercent != null,
// //     { message: "Nothing to change", path: ["unitPrice"] },
// //   );
// // export type SetPartyPricingDTO = z.infer<typeof setPartyPricingSchema>;

// // // Take UNUSED cards off an open party (the bill goes down with them).
// // export const removePartyCardsSchema = z.object({
// //   cardIds: z
// //     .array(z.string().uuid())
// //     .min(1, { message: "Pick at least one card to remove" })
// //     .max(500),
// // });
// // export type RemovePartyCardsDTO = z.infer<typeof removePartyCardsSchema>;

// // // Super admin only - permanently remove a (test) party and everything it
// // // created. The party name must be typed exactly, plus a real reason.
// // export const purgePartySchema = z.object({
// //   confirmLabel: z
// //     .string()
// //     .min(1, { message: "Type the party name to confirm" }),
// //   reason: z
// //     .string()
// //     .min(5, { message: "A genuine reason (5+ characters) is required" })
// //     .max(500),
// // });
// // export type PurgePartyDTO = z.infer<typeof purgePartySchema>;

// // // // src/dto/party.dto.ts
// // // import { z } from "zod";

// // // const partyCardDeviceSchema = z.object({
// // //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// // //   maxPlays: z.number().int().positive().optional(),
// // // });

// // // const partyCardSchema = z.object({
// // //   rfidUid: z
// // //     .string({ message: "rfidUid must be a string" })
// // //     .min(4, { message: "rfidUid looks too short to be real" }),
// // // });

// // // export const PARTY_CATEGORIES = [
// // //   "birthday_party",
// // //   "anniversary",
// // //   "corporate_event",
// // //   "reunion",
// // //   "get_together",
// // //   "other",
// // // ] as const;

// // // // Creates a party and issues ALL of its cards in one call - this IS
// // // // "how many cards", there's no separate count field: cards.length is
// // // // the count. Every card in a party shares the same label, the same
// // // // allowed-games list, and the same soft-play window - a party is, by
// // // // definition, one uniform batch.
// // // export const createPartySchema = z
// // //   .object({
// // //     locationId: z.string().uuid(),
// // //     // Which booking this party is for. Optional only because a
// // //     // genuinely booking-less party can still be created (e.g. data
// // //     // migrated from before this feature existed) - the normal flow
// // //     // (including a walk-in party, which gets a quick in-store
// // //     // booking created for it first) always has one.
// // //     bookingId: z.string().uuid().optional(),
// // //     packageId: z.string().uuid().optional(),
// // //     // Links back to a specific customer's purchased package (created
// // //     // via package.service.ts's assignPackage), when this party traces
// // //     // to one. Optional - plenty of parties are priced directly,
// // //     // with no separate "customer bought a package" step.
// // //     customerPackageId: z.string().uuid().optional(),
// // //     label: z
// // //       .string()
// // //       .min(1)
// // //       .max(100, {
// // //         message: "Keep the label short - it shows on the device screen too",
// // //       }),
// // //     category: z.enum(PARTY_CATEGORIES).default("other"),
// // //     cards: z
// // //       .array(partyCardSchema)
// // //       .min(1, { message: "At least one card is required" }),
// // //     // The per-card rate. Optional when packageId is given (the
// // //     // package's own basePrice is used); required otherwise, since
// // //     // there's nothing else to derive a list price from.
// // //     unitPrice: z.number().min(0).optional(),
// // //     // What was actually agreed/charged in total. Omit this to charge
// // //     // the full list price (cards.length x unitPrice) with no
// // //     // discount at all.
// // //     finalTotal: z.number().min(0).optional(),
// // //     // Required the moment finalTotal comes in under the list price -
// // //     // enforced in the service, where the actual list price is known.
// // //     discountReason: z.string().min(5).optional(),
// // //     devices: z.array(partyCardDeviceSchema).min(1, {
// // //       message: "At least one allowed game is required for a party card",
// // //     }),
// // //     // How long EVERY card in this party stays active overall (the
// // //     // party's whole duration) - after this, the card stops working
// // //     // entirely. Required, same rule issueGameCardSchema already
// // //     // enforces for a standalone party card.
// // //     durationMinutes: z
// // //       .number()
// // //       .int()
// // //       .positive({ message: "durationMinutes is required for a party" }),
// // //     // Minutes of soft play every card in this party gets at the
// // //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// // //     // above (that's how long the card lasts; this is how long one
// // //     // soft-play session on it runs). Omit to use the branch's normal
// // //     // default (60 minutes) - see cardService note for where this is
// // //     // actually read.
// // //     softPlayMinutes: z.number().int().positive().optional(),
// // //   })
// // //   .refine((data) => data.packageId || data.unitPrice != null, {
// // //     message: "unitPrice is required when no packageId is given",
// // //     path: ["unitPrice"],
// // //   });
// // // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // // export const voidPartySchema = z.object({
// // //   reason: z
// // //     .string()
// // //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // // });
// // // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // export const listPartiesSchema = z.object({
// // //   locationId: z.string().uuid().optional(),
// // //   bookingId: z.string().uuid().optional(),
// // //   startDate: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // //     .optional(),
// // //   endDate: z
// // //     .string()
// // //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// // //     .optional(),
// // //   page: z.coerce.number().int().positive().optional(),
// // //   pageSize: z.coerce.number().int().positive().optional(),
// // // });
// // // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // src/dto/party.dto.ts
// // import { z } from "zod";

// // const partyCardDeviceSchema = z.object({
// //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// //   maxPlays: z.number().int().positive().optional(),
// // });

// // const partyCardSchema = z.object({
// //   rfidUid: z
// //     .string({ message: "rfidUid must be a string" })
// //     .min(4, { message: "rfidUid looks too short to be real" }),
// // });

// // export const PARTY_CATEGORIES = [
// //   "birthday_party",
// //   "anniversary",
// //   "corporate_event",
// //   "reunion",
// //   "get_together",
// //   "other",
// // ] as const;

// // // Creates a party and issues ALL of its cards in one call - this IS
// // // "how many cards", there's no separate count field: cards.length is
// // // the count. Every card in a party shares the same label, the same
// // // allowed-games list, and the same soft-play window - a party is, by
// // // definition, one uniform batch.
// // export const createPartySchema = z
// //   .object({
// //     locationId: z.string().uuid(),
// //     // Which booking this party is for. Optional only because a
// //     // genuinely booking-less party can still be created (e.g. data
// //     // migrated from before this feature existed) - the normal flow
// //     // (including a walk-in party, which gets a quick in-store
// //     // booking created for it first) always has one.
// //     bookingId: z.string().uuid().optional(),
// //     packageId: z.string().uuid().optional(),
// //     // Links back to a specific customer's purchased package (created
// //     // via package.service.ts's assignPackage), when this party traces
// //     // to one. Optional - plenty of parties are priced directly,
// //     // with no separate "customer bought a package" step.
// //     customerPackageId: z.string().uuid().optional(),
// //     label: z.string().min(1).max(100, {
// //       message: "Keep the label short - it shows on the device screen too",
// //     }),
// //     category: z.enum(PARTY_CATEGORIES).default("other"),
// //     cards: z
// //       .array(partyCardSchema)
// //       .min(1, { message: "At least one card is required" }),
// //     // The per-card rate. Optional when packageId is given (the
// //     // package's own basePrice is used); required otherwise, since
// //     // there's nothing else to derive a list price from.
// //     unitPrice: z.number().min(0).optional(),
// //     // What was actually agreed/charged in total. Omit this to charge
// //     // the full list price (cards.length x unitPrice) with no
// //     // discount at all.
// //     finalTotal: z.number().min(0).optional(),
// //     // Required the moment finalTotal comes in under the list price -
// //     // enforced in the service, where the actual list price is known.
// //     discountReason: z.string().min(5).optional(),
// //     devices: z.array(partyCardDeviceSchema).min(1, {
// //       message: "At least one allowed game is required for a party card",
// //     }),
// //     // How long EVERY card in this party stays active overall (the
// //     // party's whole duration) - after this, the card stops working
// //     // entirely. Required, same rule issueGameCardSchema already
// //     // enforces for a standalone party card.
// //     durationMinutes: z
// //       .number()
// //       .int()
// //       .positive({ message: "durationMinutes is required for a party" }),
// //     // Minutes of soft play every card in this party gets at the
// //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// //     // above (that's how long the card lasts; this is how long one
// //     // soft-play session on it runs). Omit to use the branch's normal
// //     // default (60 minutes) - see cardService note for where this is
// //     // actually read.
// //     softPlayMinutes: z.number().int().positive().optional(),
// //   })
// //   .refine((data) => data.packageId || data.unitPrice != null, {
// //     message: "unitPrice is required when no packageId is given",
// //     path: ["unitPrice"],
// //   });
// // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // export const voidPartySchema = z.object({
// //   reason: z
// //     .string()
// //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // });
// // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // // NEW - adds MORE cards to a party that's already running, instead of
// // // forcing a second, disconnected Party record for latecomers. Most
// // // fields are deliberately absent here (no label/category/devices/
// // // durationMinutes) because they're all INHERITED from the party
// // // being added to, in the service - see addCardsToParty's own comment
// // // for exactly what's copied vs what this lets you override.
// // export const addCardsToPartySchema = z.object({
// //   cards: z
// //     .array(partyCardSchema)
// //     .min(1, { message: "At least one card is required" }),
// //   // Defaults to the party's own existing unitPrice when omitted - only
// //   // pass this to charge the new cards at a different rate than the
// //   // original batch was charged.
// //   unitPrice: z.number().min(0).optional(),
// //   // What was actually agreed for just these NEW cards (on top of the
// //   // party's existing total). Omit to charge the full list price
// //   // (cards.length x unitPrice) with no discount.
// //   finalTotal: z.number().min(0).optional(),
// //   // Required the moment finalTotal comes in under these new cards'
// //   // own list price - enforced in the service.
// //   discountReason: z.string().min(5).optional(),
// //   // NEW - "match" (default, omit this field) copies the REMAINING
// //   // time off one of the party's own still-active cards, so a
// //   // latecomer's card ends when the rest of the party does. Passing an
// //   // explicit number here instead gives the new cards THEIR OWN fresh
// //   // duration - for the genuine case where staff wants to deliberately
// //   // run these particular cards longer/shorter than the original batch
// //   // (e.g. the party itself got extended, or these are for a separate
// //   // after-party slot). Service-level validation only - "did you
// //   // really mean a custom duration" is a judgment call for staff, not
// //   // something a schema can gatekeep.
// //   durationMinutes: z.number().int().positive().optional(),
// // });
// // export type AddCardsToPartyDTO = z.infer<typeof addCardsToPartySchema>;

// // export const listPartiesSchema = z.object({
// //   locationId: z.string().uuid().optional(),
// //   bookingId: z.string().uuid().optional(),
// //   startDate: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// //     .optional(),
// //   endDate: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// //     .optional(),
// //   page: z.coerce.number().int().positive().optional(),
// //   pageSize: z.coerce.number().int().positive().optional(),
// // });
// // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // // src/dto/party.dto.ts
// // import { z } from "zod";

// // const partyCardDeviceSchema = z.object({
// //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// //   maxPlays: z.number().int().positive().optional(),
// // });

// // const partyCardSchema = z.object({
// //   rfidUid: z
// //     .string({ message: "rfidUid must be a string" })
// //     .min(4, { message: "rfidUid looks too short to be real" }),
// // });

// // export const PARTY_CATEGORIES = [
// //   "birthday_party",
// //   "anniversary",
// //   "corporate_event",
// //   "reunion",
// //   "get_together",
// //   "other",
// // ] as const;

// // // Creates a party and issues ALL of its cards in one call - this IS
// // // "how many cards", there's no separate count field: cards.length is
// // // the count. Every card in a party shares the same label, the same
// // // allowed-games list, and the same soft-play window - a party is, by
// // // definition, one uniform batch.
// // export const createPartySchema = z
// //   .object({
// //     locationId: z.string().uuid(),
// //     // Which booking this party is for. Optional only because a
// //     // genuinely booking-less party can still be created (e.g. data
// //     // migrated from before this feature existed) - the normal flow
// //     // (including a walk-in party, which gets a quick in-store
// //     // booking created for it first) always has one.
// //     bookingId: z.string().uuid().optional(),
// //     packageId: z.string().uuid().optional(),
// //     // Links back to a specific customer's purchased package (created
// //     // via package.service.ts's assignPackage), when this party traces
// //     // to one. Optional - plenty of parties are priced directly,
// //     // with no separate "customer bought a package" step.
// //     customerPackageId: z.string().uuid().optional(),
// //     label: z
// //       .string()
// //       .min(1)
// //       .max(100, {
// //         message: "Keep the label short - it shows on the device screen too",
// //       }),
// //     category: z.enum(PARTY_CATEGORIES).default("other"),
// //     cards: z
// //       .array(partyCardSchema)
// //       .min(1, { message: "At least one card is required" }),
// //     // The per-card rate. Optional when packageId is given (the
// //     // package's own basePrice is used); required otherwise, since
// //     // there's nothing else to derive a list price from.
// //     unitPrice: z.number().min(0).optional(),
// //     // What was actually agreed/charged in total. Omit this to charge
// //     // the full list price (cards.length x unitPrice) with no
// //     // discount at all.
// //     finalTotal: z.number().min(0).optional(),
// //     // Required the moment finalTotal comes in under the list price -
// //     // enforced in the service, where the actual list price is known.
// //     discountReason: z.string().min(5).optional(),
// //     devices: z.array(partyCardDeviceSchema).min(1, {
// //       message: "At least one allowed game is required for a party card",
// //     }),
// //     // How long EVERY card in this party stays active overall (the
// //     // party's whole duration) - after this, the card stops working
// //     // entirely. Required, same rule issueGameCardSchema already
// //     // enforces for a standalone party card.
// //     durationMinutes: z
// //       .number()
// //       .int()
// //       .positive({ message: "durationMinutes is required for a party" }),
// //     // Minutes of soft play every card in this party gets at the
// //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// //     // above (that's how long the card lasts; this is how long one
// //     // soft-play session on it runs). Omit to use the branch's normal
// //     // default (60 minutes) - see cardService note for where this is
// //     // actually read.
// //     softPlayMinutes: z.number().int().positive().optional(),
// //   })
// //   .refine((data) => data.packageId || data.unitPrice != null, {
// //     message: "unitPrice is required when no packageId is given",
// //     path: ["unitPrice"],
// //   });
// // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // export const voidPartySchema = z.object({
// //   reason: z
// //     .string()
// //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // });
// // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // export const listPartiesSchema = z.object({
// //   locationId: z.string().uuid().optional(),
// //   bookingId: z.string().uuid().optional(),
// //   startDate: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// //     .optional(),
// //   endDate: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// //     .optional(),
// //   page: z.coerce.number().int().positive().optional(),
// //   pageSize: z.coerce.number().int().positive().optional(),
// // });
// // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // src/dto/party.dto.ts
// import { z } from "zod";

// const partyCardDeviceSchema = z.object({
//   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
//   maxPlays: z.number().int().positive().optional(),
// });

// const partyCardSchema = z.object({
//   rfidUid: z
//     .string({ message: "rfidUid must be a string" })
//     .min(4, { message: "rfidUid looks too short to be real" }),
// });

// export const PARTY_CATEGORIES = [
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
//   "other",
// ] as const;

// // Creates a party and issues ALL of its cards in one call - this IS
// // "how many cards", there's no separate count field: cards.length is
// // the count. Every card in a party shares the same label, the same
// // allowed-games list, and the same soft-play window - a party is, by
// // definition, one uniform batch.
// export const createPartySchema = z.object({
//   locationId: z.string().uuid(),
//   // Which booking this party is for. Optional only because a
//   // genuinely booking-less party can still be created (e.g. data
//   // migrated from before this feature existed) - the normal flow
//   // (including a walk-in party, which gets a quick in-store
//   // booking created for it first) always has one.
//   bookingId: z.string().uuid().optional(),
//   packageId: z.string().uuid().optional(),
//   // Links back to a specific customer's purchased package (created
//   // via package.service.ts's assignPackage), when this party traces
//   // to one. Optional - plenty of parties are priced directly,
//   // with no separate "customer bought a package" step.
//   customerPackageId: z.string().uuid().optional(),
//   label: z.string().min(1).max(100, {
//     message: "Keep the label short - it shows on the device screen too",
//   }),
//   category: z.enum(PARTY_CATEGORIES).default("other"),
//   cards: z
//     .array(partyCardSchema)
//     .min(1, { message: "At least one card is required" }),
//   // The per-card rate. Optional when packageId is given (the
//   // package's own basePrice is used); required otherwise, since
//   // there's nothing else to derive a list price from.
//   unitPrice: z.number().min(0).optional(),
//   // What was actually agreed/charged in total. Omit this to charge
//   // the full list price (cards.length x unitPrice) with no
//   // discount at all.
//   finalTotal: z.number().min(0).optional(),
//   // Required the moment finalTotal comes in under the list price -
//   // enforced in the service, where the actual list price is known.
//   discountReason: z.string().min(5).optional(),
//   // CHANGED - optional now: when a package with preset games is chosen
//   // and no list is sent, the package's games are used. The service still
//   // refuses a party that ends up with no games at all.
//   devices: z.array(partyCardDeviceSchema).optional(),
//   // How long EVERY card in this party stays active overall (the
//   // party's whole duration) - after this, the card stops working
//   // entirely. Required, same rule issueGameCardSchema already
//   // enforces for a standalone party card.
//   durationMinutes: z
//     .number()
//     .int()
//     .positive({ message: "durationMinutes is required for a party" }),
//   // Minutes of soft play every card in this party gets at the
//   // soft-play exit scanner - a SEPARATE thing from durationMinutes
//   // above (that's how long the card lasts; this is how long one
//   // soft-play session on it runs). Omit to use the branch's normal
//   // default (60 minutes) - see cardService note for where this is
//   // actually read.
//   softPlayMinutes: z.number().int().positive().optional(),
//   // Phase 2 - a walk-in party (no booking yet) is created in ONE step: the
//   // hidden booking, the advance and the party all save together or not at all.
//   walkIn: z
//     .object({
//       guestName: z.string().trim().max(150).optional(),
//       guestPhone: z.string().trim().max(20).optional(),
//       advanceAmount: z.number().min(0).optional(),
//       tender: z.enum(["cash", "card", "upi"]).optional(),
//       clientRequestId: z.string().min(8).max(64).optional(),
//     })
//     .optional(),
// });
// // CHANGED - the old rule "unitPrice is required when no packageId is given"
// // is gone on purpose: a party can now be opened with the cards first and the
// // rate / discount settled at the end (see setPartyPricingSchema below).
// export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// export const voidPartySchema = z.object({
//   reason: z
//     .string()
//     .min(5, { message: "A genuine reason (5+ characters) is required" }),
//   // NEW (Phase 1) - only needed when the party sits on a REAL booking that
//   // already has an advance: what to do with that money.
//   advanceAction: z.enum(["refund", "keep"]).optional(),
// });
// export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // NEW - adds MORE cards to a party that's already running, instead of
// // forcing a second, disconnected Party record for latecomers. Most
// // fields are deliberately absent here (no label/category/devices/
// // durationMinutes) because they're all INHERITED from the party
// // being added to, in the service - see addCardsToParty's own comment
// // for exactly what's copied vs what this lets you override.
// export const addCardsToPartySchema = z.object({
//   cards: z
//     .array(partyCardSchema)
//     .min(1, { message: "At least one card is required" }),
//   // Defaults to the party's own existing unitPrice when omitted - only
//   // pass this to charge the new cards at a different rate than the
//   // original batch was charged.
//   unitPrice: z.number().min(0).optional(),
//   // What was actually agreed for just these NEW cards (on top of the
//   // party's existing total). Omit to charge the full list price
//   // (cards.length x unitPrice) with no discount.
//   finalTotal: z.number().min(0).optional(),
//   // Required the moment finalTotal comes in under these new cards'
//   // own list price - enforced in the service.
//   discountReason: z.string().min(5).optional(),
//   // NEW - "match" (default, omit this field) copies the REMAINING
//   // time off one of the party's own still-active cards, so a
//   // latecomer's card ends when the rest of the party does. Passing an
//   // explicit number here instead gives the new cards THEIR OWN fresh
//   // duration - for the genuine case where staff wants to deliberately
//   // run these particular cards longer/shorter than the original batch
//   // (e.g. the party itself got extended, or these are for a separate
//   // after-party slot). Service-level validation only - "did you
//   // really mean a custom duration" is a judgment call for staff, not
//   // something a schema can gatekeep.
//   durationMinutes: z.number().int().positive().optional(),
// });
// export type AddCardsToPartyDTO = z.infer<typeof addCardsToPartySchema>;

// export const listPartiesSchema = z.object({
//   locationId: z.string().uuid().optional(),
//   bookingId: z.string().uuid().optional(),
//   startDate: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .optional(),
//   endDate: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .optional(),
//   page: z.coerce.number().int().positive().optional(),
//   pageSize: z.coerce.number().int().positive().optional(),
// });
// export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // ---------------------------------------------------------------------
// // NEW - party "open bill" (settle later) endpoints
// // ---------------------------------------------------------------------

// // Change the rate and/or discount of a still-open party. Give the discount as
// // EITHER a rupee amount OR a percent, never both. Discounts need a reason.
// export const setPartyPricingSchema = z
//   .object({
//     unitPrice: z.number().min(0).optional(),
//     discountAmount: z.number().min(0).optional(),
//     discountPercent: z.number().min(0).max(100).optional(),
//     discountReason: z.string().min(5).optional(),
//   })
//   .refine((d) => !(d.discountAmount != null && d.discountPercent != null), {
//     message: "Give the discount as an amount OR a percent, not both",
//     path: ["discountAmount"],
//   })
//   .refine(
//     (d) =>
//       d.unitPrice != null ||
//       d.discountAmount != null ||
//       d.discountPercent != null,
//     { message: "Nothing to change", path: ["unitPrice"] },
//   );
// export type SetPartyPricingDTO = z.infer<typeof setPartyPricingSchema>;

// // Take UNUSED cards off an open party (the bill goes down with them).
// // ── Phase 2 ─────────────────────────────────────────────────────────
// // Settle: when more was paid than the final bill the manager says what to do
// // with the extra - hand it back, or add it to the bill as extra items.
// export const settlePartySchema = z.object({
//   excessAction: z.enum(["refund", "items"]).optional(),
//   extraLabel: z.string().trim().max(150).optional(),
// });
// export type SettlePartyDTO = z.infer<typeof settlePartySchema>;

// // The ONE number typed at the end: how many cards came back.
// export const setLostCardsSchema = z.object({
//   cardsReturned: z.number().int().min(0),
//   feePerCard: z.number().min(0).optional(), // manager / owner only
// });
// export type SetLostCardsDTO = z.infer<typeof setLostCardsSchema>;

// export const addPartyChargeSchema = z.object({
//   label: z.string().trim().min(2).max(150),
//   amount: z.number().positive(),
// });
// export type AddPartyChargeDTO = z.infer<typeof addPartyChargeSchema>;

// export const waivePartyChargeSchema = z.object({
//   waivedAmount: z.number().min(0),
//   reason: z.string().trim().max(250).optional(),
// });
// export type WaivePartyChargeDTO = z.infer<typeof waivePartyChargeSchema>;

// export const removePartyCardsSchema = z.object({
//   cardIds: z
//     .array(z.string().uuid())
//     .min(1, { message: "Pick at least one card to remove" })
//     .max(500),
// });
// export type RemovePartyCardsDTO = z.infer<typeof removePartyCardsSchema>;

// // Super admin only - permanently remove a (test) party and everything it
// // created. The party name must be typed exactly, plus a real reason.
// export const purgePartySchema = z.object({
//   confirmLabel: z
//     .string()
//     .min(1, { message: "Type the party name to confirm" }),
//   reason: z
//     .string()
//     .min(5, { message: "A genuine reason (5+ characters) is required" })
//     .max(500),
// });
// export type PurgePartyDTO = z.infer<typeof purgePartySchema>;

// // // src/dto/party.dto.ts
// // import { z } from "zod";

// // const partyCardDeviceSchema = z.object({
// //   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
// //   maxPlays: z.number().int().positive().optional(),
// // });

// // const partyCardSchema = z.object({
// //   rfidUid: z
// //     .string({ message: "rfidUid must be a string" })
// //     .min(4, { message: "rfidUid looks too short to be real" }),
// // });

// // export const PARTY_CATEGORIES = [
// //   "birthday_party",
// //   "anniversary",
// //   "corporate_event",
// //   "reunion",
// //   "get_together",
// //   "other",
// // ] as const;

// // // Creates a party and issues ALL of its cards in one call - this IS
// // // "how many cards", there's no separate count field: cards.length is
// // // the count. Every card in a party shares the same label, the same
// // // allowed-games list, and the same soft-play window - a party is, by
// // // definition, one uniform batch.
// // export const createPartySchema = z
// //   .object({
// //     locationId: z.string().uuid(),
// //     // Which booking this party is for. Optional only because a
// //     // genuinely booking-less party can still be created (e.g. data
// //     // migrated from before this feature existed) - the normal flow
// //     // (including a walk-in party, which gets a quick in-store
// //     // booking created for it first) always has one.
// //     bookingId: z.string().uuid().optional(),
// //     packageId: z.string().uuid().optional(),
// //     // Links back to a specific customer's purchased package (created
// //     // via package.service.ts's assignPackage), when this party traces
// //     // to one. Optional - plenty of parties are priced directly,
// //     // with no separate "customer bought a package" step.
// //     customerPackageId: z.string().uuid().optional(),
// //     label: z
// //       .string()
// //       .min(1)
// //       .max(100, {
// //         message: "Keep the label short - it shows on the device screen too",
// //       }),
// //     category: z.enum(PARTY_CATEGORIES).default("other"),
// //     cards: z
// //       .array(partyCardSchema)
// //       .min(1, { message: "At least one card is required" }),
// //     // The per-card rate. Optional when packageId is given (the
// //     // package's own basePrice is used); required otherwise, since
// //     // there's nothing else to derive a list price from.
// //     unitPrice: z.number().min(0).optional(),
// //     // What was actually agreed/charged in total. Omit this to charge
// //     // the full list price (cards.length x unitPrice) with no
// //     // discount at all.
// //     finalTotal: z.number().min(0).optional(),
// //     // Required the moment finalTotal comes in under the list price -
// //     // enforced in the service, where the actual list price is known.
// //     discountReason: z.string().min(5).optional(),
// //     devices: z.array(partyCardDeviceSchema).min(1, {
// //       message: "At least one allowed game is required for a party card",
// //     }),
// //     // How long EVERY card in this party stays active overall (the
// //     // party's whole duration) - after this, the card stops working
// //     // entirely. Required, same rule issueGameCardSchema already
// //     // enforces for a standalone party card.
// //     durationMinutes: z
// //       .number()
// //       .int()
// //       .positive({ message: "durationMinutes is required for a party" }),
// //     // Minutes of soft play every card in this party gets at the
// //     // soft-play exit scanner - a SEPARATE thing from durationMinutes
// //     // above (that's how long the card lasts; this is how long one
// //     // soft-play session on it runs). Omit to use the branch's normal
// //     // default (60 minutes) - see cardService note for where this is
// //     // actually read.
// //     softPlayMinutes: z.number().int().positive().optional(),
// //   })
// //   .refine((data) => data.packageId || data.unitPrice != null, {
// //     message: "unitPrice is required when no packageId is given",
// //     path: ["unitPrice"],
// //   });
// // export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// // export const voidPartySchema = z.object({
// //   reason: z
// //     .string()
// //     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// // });
// // export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // export const listPartiesSchema = z.object({
// //   locationId: z.string().uuid().optional(),
// //   bookingId: z.string().uuid().optional(),
// //   startDate: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// //     .optional(),
// //   endDate: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/)
// //     .optional(),
// //   page: z.coerce.number().int().positive().optional(),
// //   pageSize: z.coerce.number().int().positive().optional(),
// // });
// // export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // src/dto/party.dto.ts
// import { z } from "zod";

// const partyCardDeviceSchema = z.object({
//   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
//   maxPlays: z.number().int().positive().optional(),
// });

// const partyCardSchema = z.object({
//   rfidUid: z
//     .string({ message: "rfidUid must be a string" })
//     .min(4, { message: "rfidUid looks too short to be real" }),
// });

// export const PARTY_CATEGORIES = [
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
//   "other",
// ] as const;

// // Creates a party and issues ALL of its cards in one call - this IS
// // "how many cards", there's no separate count field: cards.length is
// // the count. Every card in a party shares the same label, the same
// // allowed-games list, and the same soft-play window - a party is, by
// // definition, one uniform batch.
// export const createPartySchema = z
//   .object({
//     locationId: z.string().uuid(),
//     // Which booking this party is for. Optional only because a
//     // genuinely booking-less party can still be created (e.g. data
//     // migrated from before this feature existed) - the normal flow
//     // (including a walk-in party, which gets a quick in-store
//     // booking created for it first) always has one.
//     bookingId: z.string().uuid().optional(),
//     packageId: z.string().uuid().optional(),
//     // Links back to a specific customer's purchased package (created
//     // via package.service.ts's assignPackage), when this party traces
//     // to one. Optional - plenty of parties are priced directly,
//     // with no separate "customer bought a package" step.
//     customerPackageId: z.string().uuid().optional(),
//     label: z.string().min(1).max(100, {
//       message: "Keep the label short - it shows on the device screen too",
//     }),
//     category: z.enum(PARTY_CATEGORIES).default("other"),
//     cards: z
//       .array(partyCardSchema)
//       .min(1, { message: "At least one card is required" }),
//     // The per-card rate. Optional when packageId is given (the
//     // package's own basePrice is used); required otherwise, since
//     // there's nothing else to derive a list price from.
//     unitPrice: z.number().min(0).optional(),
//     // What was actually agreed/charged in total. Omit this to charge
//     // the full list price (cards.length x unitPrice) with no
//     // discount at all.
//     finalTotal: z.number().min(0).optional(),
//     // Required the moment finalTotal comes in under the list price -
//     // enforced in the service, where the actual list price is known.
//     discountReason: z.string().min(5).optional(),
//     devices: z.array(partyCardDeviceSchema).min(1, {
//       message: "At least one allowed game is required for a party card",
//     }),
//     // How long EVERY card in this party stays active overall (the
//     // party's whole duration) - after this, the card stops working
//     // entirely. Required, same rule issueGameCardSchema already
//     // enforces for a standalone party card.
//     durationMinutes: z
//       .number()
//       .int()
//       .positive({ message: "durationMinutes is required for a party" }),
//     // Minutes of soft play every card in this party gets at the
//     // soft-play exit scanner - a SEPARATE thing from durationMinutes
//     // above (that's how long the card lasts; this is how long one
//     // soft-play session on it runs). Omit to use the branch's normal
//     // default (60 minutes) - see cardService note for where this is
//     // actually read.
//     softPlayMinutes: z.number().int().positive().optional(),
//   })
//   .refine((data) => data.packageId || data.unitPrice != null, {
//     message: "unitPrice is required when no packageId is given",
//     path: ["unitPrice"],
//   });
// export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// export const voidPartySchema = z.object({
//   reason: z
//     .string()
//     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// });
// export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// // NEW - adds MORE cards to a party that's already running, instead of
// // forcing a second, disconnected Party record for latecomers. Most
// // fields are deliberately absent here (no label/category/devices/
// // durationMinutes) because they're all INHERITED from the party
// // being added to, in the service - see addCardsToParty's own comment
// // for exactly what's copied vs what this lets you override.
// export const addCardsToPartySchema = z.object({
//   cards: z
//     .array(partyCardSchema)
//     .min(1, { message: "At least one card is required" }),
//   // Defaults to the party's own existing unitPrice when omitted - only
//   // pass this to charge the new cards at a different rate than the
//   // original batch was charged.
//   unitPrice: z.number().min(0).optional(),
//   // What was actually agreed for just these NEW cards (on top of the
//   // party's existing total). Omit to charge the full list price
//   // (cards.length x unitPrice) with no discount.
//   finalTotal: z.number().min(0).optional(),
//   // Required the moment finalTotal comes in under these new cards'
//   // own list price - enforced in the service.
//   discountReason: z.string().min(5).optional(),
//   // NEW - "match" (default, omit this field) copies the REMAINING
//   // time off one of the party's own still-active cards, so a
//   // latecomer's card ends when the rest of the party does. Passing an
//   // explicit number here instead gives the new cards THEIR OWN fresh
//   // duration - for the genuine case where staff wants to deliberately
//   // run these particular cards longer/shorter than the original batch
//   // (e.g. the party itself got extended, or these are for a separate
//   // after-party slot). Service-level validation only - "did you
//   // really mean a custom duration" is a judgment call for staff, not
//   // something a schema can gatekeep.
//   durationMinutes: z.number().int().positive().optional(),
// });
// export type AddCardsToPartyDTO = z.infer<typeof addCardsToPartySchema>;

// export const listPartiesSchema = z.object({
//   locationId: z.string().uuid().optional(),
//   bookingId: z.string().uuid().optional(),
//   startDate: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .optional(),
//   endDate: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .optional(),
//   page: z.coerce.number().int().positive().optional(),
//   pageSize: z.coerce.number().int().positive().optional(),
// });
// export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// // src/dto/party.dto.ts
// import { z } from "zod";

// const partyCardDeviceSchema = z.object({
//   deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
//   maxPlays: z.number().int().positive().optional(),
// });

// const partyCardSchema = z.object({
//   rfidUid: z
//     .string({ message: "rfidUid must be a string" })
//     .min(4, { message: "rfidUid looks too short to be real" }),
// });

// export const PARTY_CATEGORIES = [
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
//   "other",
// ] as const;

// // Creates a party and issues ALL of its cards in one call - this IS
// // "how many cards", there's no separate count field: cards.length is
// // the count. Every card in a party shares the same label, the same
// // allowed-games list, and the same soft-play window - a party is, by
// // definition, one uniform batch.
// export const createPartySchema = z
//   .object({
//     locationId: z.string().uuid(),
//     // Which booking this party is for. Optional only because a
//     // genuinely booking-less party can still be created (e.g. data
//     // migrated from before this feature existed) - the normal flow
//     // (including a walk-in party, which gets a quick in-store
//     // booking created for it first) always has one.
//     bookingId: z.string().uuid().optional(),
//     packageId: z.string().uuid().optional(),
//     // Links back to a specific customer's purchased package (created
//     // via package.service.ts's assignPackage), when this party traces
//     // to one. Optional - plenty of parties are priced directly,
//     // with no separate "customer bought a package" step.
//     customerPackageId: z.string().uuid().optional(),
//     label: z
//       .string()
//       .min(1)
//       .max(100, {
//         message: "Keep the label short - it shows on the device screen too",
//       }),
//     category: z.enum(PARTY_CATEGORIES).default("other"),
//     cards: z
//       .array(partyCardSchema)
//       .min(1, { message: "At least one card is required" }),
//     // The per-card rate. Optional when packageId is given (the
//     // package's own basePrice is used); required otherwise, since
//     // there's nothing else to derive a list price from.
//     unitPrice: z.number().min(0).optional(),
//     // What was actually agreed/charged in total. Omit this to charge
//     // the full list price (cards.length x unitPrice) with no
//     // discount at all.
//     finalTotal: z.number().min(0).optional(),
//     // Required the moment finalTotal comes in under the list price -
//     // enforced in the service, where the actual list price is known.
//     discountReason: z.string().min(5).optional(),
//     devices: z.array(partyCardDeviceSchema).min(1, {
//       message: "At least one allowed game is required for a party card",
//     }),
//     // How long EVERY card in this party stays active overall (the
//     // party's whole duration) - after this, the card stops working
//     // entirely. Required, same rule issueGameCardSchema already
//     // enforces for a standalone party card.
//     durationMinutes: z
//       .number()
//       .int()
//       .positive({ message: "durationMinutes is required for a party" }),
//     // Minutes of soft play every card in this party gets at the
//     // soft-play exit scanner - a SEPARATE thing from durationMinutes
//     // above (that's how long the card lasts; this is how long one
//     // soft-play session on it runs). Omit to use the branch's normal
//     // default (60 minutes) - see cardService note for where this is
//     // actually read.
//     softPlayMinutes: z.number().int().positive().optional(),
//   })
//   .refine((data) => data.packageId || data.unitPrice != null, {
//     message: "unitPrice is required when no packageId is given",
//     path: ["unitPrice"],
//   });
// export type CreatePartyDTO = z.infer<typeof createPartySchema>;

// export const voidPartySchema = z.object({
//   reason: z
//     .string()
//     .min(5, { message: "A genuine reason (5+ characters) is required" }),
// });
// export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// export const listPartiesSchema = z.object({
//   locationId: z.string().uuid().optional(),
//   bookingId: z.string().uuid().optional(),
//   startDate: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .optional(),
//   endDate: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .optional(),
//   page: z.coerce.number().int().positive().optional(),
//   pageSize: z.coerce.number().int().positive().optional(),
// });
// export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// src/dto/party.dto.ts
import { z } from "zod";

const partyCardDeviceSchema = z.object({
  deviceId: z.string({ message: "deviceId must be a string" }).uuid(),
  maxPlays: z.number().int().positive().optional(),
});

const partyCardSchema = z.object({
  rfidUid: z
    .string({ message: "rfidUid must be a string" })
    .min(4, { message: "rfidUid looks too short to be real" }),
});

export const PARTY_CATEGORIES = [
  "birthday_party",
  "anniversary",
  "corporate_event",
  "reunion",
  "get_together",
  "other",
] as const;

// Creates a party and issues ALL of its cards in one call - this IS
// "how many cards", there's no separate count field: cards.length is
// the count. Every card in a party shares the same label, the same
// allowed-games list, and the same soft-play window - a party is, by
// definition, one uniform batch.
export const createPartySchema = z.object({
  locationId: z.string().uuid(),
  // Which booking this party is for. Optional only because a
  // genuinely booking-less party can still be created (e.g. data
  // migrated from before this feature existed) - the normal flow
  // (including a walk-in party, which gets a quick in-store
  // booking created for it first) always has one.
  bookingId: z.string().uuid().optional(),
  packageId: z.string().uuid().optional(),
  // Links back to a specific customer's purchased package (created
  // via package.service.ts's assignPackage), when this party traces
  // to one. Optional - plenty of parties are priced directly,
  // with no separate "customer bought a package" step.
  customerPackageId: z.string().uuid().optional(),
  label: z.string().min(1).max(100, {
    message: "Keep the label short - it shows on the device screen too",
  }),
  category: z.enum(PARTY_CATEGORIES).default("other"),
  cards: z
    .array(partyCardSchema)
    .min(1, { message: "At least one card is required" }),
  // The per-card rate. Optional when packageId is given (the
  // package's own basePrice is used); required otherwise, since
  // there's nothing else to derive a list price from.
  unitPrice: z.number().min(0).optional(),
  // What was actually agreed/charged in total. Omit this to charge
  // the full list price (cards.length x unitPrice) with no
  // discount at all.
  finalTotal: z.number().min(0).optional(),
  // Required the moment finalTotal comes in under the list price -
  // enforced in the service, where the actual list price is known.
  discountReason: z.string().min(5).optional(),
  // CHANGED - optional now: when a package with preset games is chosen
  // and no list is sent, the package's games are used. The service still
  // refuses a party that ends up with no games at all.
  devices: z.array(partyCardDeviceSchema).optional(),
  // How long EVERY card in this party stays active overall (the
  // party's whole duration) - after this, the card stops working
  // entirely. Required, same rule issueGameCardSchema already
  // enforces for a standalone party card.
  durationMinutes: z
    .number()
    .int()
    .positive({ message: "durationMinutes is required for a party" }),
  // Minutes of soft play every card in this party gets at the
  // soft-play exit scanner - a SEPARATE thing from durationMinutes
  // above (that's how long the card lasts; this is how long one
  // soft-play session on it runs). Omit to use the branch's normal
  // default (60 minutes) - see cardService note for where this is
  // actually read.
  softPlayMinutes: z.number().int().positive().optional(),
  // Phase 2 - a walk-in party (no booking yet) is created in ONE step: the
  // hidden booking, the advance and the party all save together or not at all.
  walkIn: z
    .object({
      guestName: z.string().trim().max(150).optional(),
      guestPhone: z.string().trim().max(20).optional(),
      advanceAmount: z.number().min(0).optional(),
      tender: z.enum(["cash", "card", "upi"]).optional(),
      clientRequestId: z.string().min(8).max(64).optional(),
    })
    .optional(),
});
// CHANGED - the old rule "unitPrice is required when no packageId is given"
// is gone on purpose: a party can now be opened with the cards first and the
// rate / discount settled at the end (see setPartyPricingSchema below).
export type CreatePartyDTO = z.infer<typeof createPartySchema>;

export const voidPartySchema = z.object({
  reason: z
    .string()
    .min(5, { message: "A genuine reason (5+ characters) is required" }),
  // NEW (Phase 1) - only needed when the party sits on a REAL booking that
  // already has an advance: what to do with that money.
  advanceAction: z.enum(["refund", "keep"]).optional(),
});
export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

// NEW - adds MORE cards to a party that's already running, instead of
// forcing a second, disconnected Party record for latecomers. Most
// fields are deliberately absent here (no label/category/devices/
// durationMinutes) because they're all INHERITED from the party
// being added to, in the service - see addCardsToParty's own comment
// for exactly what's copied vs what this lets you override.
export const addCardsToPartySchema = z.object({
  cards: z
    .array(partyCardSchema)
    .min(1, { message: "At least one card is required" }),
  // Defaults to the party's own existing unitPrice when omitted - only
  // pass this to charge the new cards at a different rate than the
  // original batch was charged.
  unitPrice: z.number().min(0).optional(),
  // What was actually agreed for just these NEW cards (on top of the
  // party's existing total). Omit to charge the full list price
  // (cards.length x unitPrice) with no discount.
  finalTotal: z.number().min(0).optional(),
  // Required the moment finalTotal comes in under these new cards'
  // own list price - enforced in the service.
  discountReason: z.string().min(5).optional(),
  // NEW - "match" (default, omit this field) copies the REMAINING
  // time off one of the party's own still-active cards, so a
  // latecomer's card ends when the rest of the party does. Passing an
  // explicit number here instead gives the new cards THEIR OWN fresh
  // duration - for the genuine case where staff wants to deliberately
  // run these particular cards longer/shorter than the original batch
  // (e.g. the party itself got extended, or these are for a separate
  // after-party slot). Service-level validation only - "did you
  // really mean a custom duration" is a judgment call for staff, not
  // something a schema can gatekeep.
  durationMinutes: z.number().int().positive().max(1440).optional(),
});
export type AddCardsToPartyDTO = z.infer<typeof addCardsToPartySchema>;

// Phase 3 - give a running party's cards MORE time (the event ran long).
// Without cardIds every live card of the party is extended.
export const extendPartySchema = z.object({
  minutes: z.number().int().min(5).max(720),
  cardIds: z.array(z.string().uuid()).min(1).max(500).optional(),
  reason: z.string().trim().max(200).optional(),
});
export type ExtendPartyDTO = z.infer<typeof extendPartySchema>;

export const listPartiesSchema = z.object({
  locationId: z.string().uuid().optional(),
  bookingId: z.string().uuid().optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});
export type ListPartiesDTO = z.infer<typeof listPartiesSchema>;

// ---------------------------------------------------------------------
// NEW - party "open bill" (settle later) endpoints
// ---------------------------------------------------------------------

// Change the rate and/or discount of a still-open party. Give the discount as
// EITHER a rupee amount OR a percent, never both. Discounts need a reason.
export const setPartyPricingSchema = z
  .object({
    unitPrice: z.number().min(0).optional(),
    discountAmount: z.number().min(0).optional(),
    discountPercent: z.number().min(0).max(100).optional(),
    discountReason: z.string().min(5).optional(),
  })
  .refine((d) => !(d.discountAmount != null && d.discountPercent != null), {
    message: "Give the discount as an amount OR a percent, not both",
    path: ["discountAmount"],
  })
  .refine(
    (d) =>
      d.unitPrice != null ||
      d.discountAmount != null ||
      d.discountPercent != null,
    { message: "Nothing to change", path: ["unitPrice"] },
  );
export type SetPartyPricingDTO = z.infer<typeof setPartyPricingSchema>;

// Take UNUSED cards off an open party (the bill goes down with them).
// ── Phase 2 ─────────────────────────────────────────────────────────
// Settle: when more was paid than the final bill the manager says what to do
// with the extra - hand it back, or add it to the bill as extra items.
export const settlePartySchema = z.object({
  excessAction: z.enum(["refund", "items"]).optional(),
  extraLabel: z.string().trim().max(150).optional(),
});
export type SettlePartyDTO = z.infer<typeof settlePartySchema>;

// The ONE number typed at the end: how many cards came back.
export const setLostCardsSchema = z.object({
  cardsReturned: z.number().int().min(0),
  feePerCard: z.number().min(0).optional(), // manager / owner only
});
export type SetLostCardsDTO = z.infer<typeof setLostCardsSchema>;

export const addPartyChargeSchema = z.object({
  label: z.string().trim().min(2).max(150),
  amount: z.number().positive(),
});
export type AddPartyChargeDTO = z.infer<typeof addPartyChargeSchema>;

export const waivePartyChargeSchema = z.object({
  waivedAmount: z.number().min(0),
  reason: z.string().trim().max(250).optional(),
});
export type WaivePartyChargeDTO = z.infer<typeof waivePartyChargeSchema>;

export const removePartyCardsSchema = z.object({
  cardIds: z
    .array(z.string().uuid())
    .min(1, { message: "Pick at least one card to remove" })
    .max(500),
});
export type RemovePartyCardsDTO = z.infer<typeof removePartyCardsSchema>;

// Super admin only - permanently remove a (test) party and everything it
// created. The party name must be typed exactly, plus a real reason.
export const purgePartySchema = z.object({
  confirmLabel: z
    .string()
    .min(1, { message: "Type the party name to confirm" }),
  reason: z
    .string()
    .min(5, { message: "A genuine reason (5+ characters) is required" })
    .max(500),
});
export type PurgePartyDTO = z.infer<typeof purgePartySchema>;
