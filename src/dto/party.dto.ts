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
export const createPartySchema = z
  .object({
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
    label: z
      .string()
      .min(1)
      .max(100, {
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
    devices: z.array(partyCardDeviceSchema).min(1, {
      message: "At least one allowed game is required for a party card",
    }),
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
  })
  .refine((data) => data.packageId || data.unitPrice != null, {
    message: "unitPrice is required when no packageId is given",
    path: ["unitPrice"],
  });
export type CreatePartyDTO = z.infer<typeof createPartySchema>;

export const voidPartySchema = z.object({
  reason: z
    .string()
    .min(5, { message: "A genuine reason (5+ characters) is required" }),
});
export type VoidPartyDTO = z.infer<typeof voidPartySchema>;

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
