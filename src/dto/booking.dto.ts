// // // // import { z } from "zod";

// // // // export const BOOKING_CATEGORIES = [
// // // //   "birthday_party",
// // // //   "anniversary",
// // // //   "corporate_event",
// // // //   "reunion",
// // // //   "get_together",
// // // //   "other",
// // // // ] as const;
// // // // export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

// // // // export const BOOKING_STATUSES = [
// // // //   "requested",
// // // //   "confirmed",
// // // //   "completed",
// // // //   "cancelled",
// // // // ] as const;
// // // // export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// // // // export const BOOKING_SOURCES = ["in_store", "online"] as const;
// // // // export type BookingSource = (typeof BOOKING_SOURCES)[number];

// // // // const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
// // // // const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

// // // // // Exactly one of customerId or guestName is required - a booking
// // // // // either traces to a real, searchable Customer record, or it's for a
// // // // // one-off guest who was never registered (never gets a card, never
// // // // // shows up in customer search, exists only on this booking). Refined
// // // // // below rather than making both optional independently, so the two
// // // // // paths can't accidentally both be set (which name would be
// // // // // authoritative?) or both be empty (nobody to book for).
// // // // export const createBookingSchema = z
// // // //   .object({
// // // //     locationId: z.string().uuid().optional(), // required for superadmin, ignored (filled from own branch) for location_admin
// // // //     customerId: z.string().uuid().optional(),
// // // //     guestName: z.string().min(1).max(150).optional(),
// // // //     guestPhone: z.string().max(20).optional(),
// // // //     category: z.enum(BOOKING_CATEGORIES),
// // // //     customCategory: z.string().max(100).optional(),
// // // //     eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// // // //     startTime: z.string().regex(timeRegex, "Use HH:MM"),
// // // //     durationHours: z.number().positive().max(24),
// // // //     guestsAdults: z.number().int().min(0).default(0),
// // // //     guestsChildren: z.number().int().min(0).default(0),
// // // //     packageId: z.string().uuid().optional(),
// // // //     price: z.number().min(0),
// // // //     roomId: z.string().uuid().optional(),
// // // //     hostId: z.string().uuid().optional(),
// // // //     notes: z.string().optional(),
// // // //   })
// // // //   .refine((data) => !!data.customerId !== !!data.guestName, {
// // // //     message:
// // // //       "Provide either an existing customer or a guest name, not both or neither",
// // // //     path: ["customerId"],
// // // //   });
// // // // export type CreateBookingDTO = z.infer<typeof createBookingSchema>;

// // // // // Everything here is optional - this is a PATCH, used for editing
// // // // // event details, reassigning room/host, or updating guest counts.
// // // // // Deliberately does NOT include status - that's a business decision
// // // // // with its own audit trail (confirmedBy/cancelledReason/etc), not a
// // // // // field to overwrite in a generic update.
// // // // export const updateBookingSchema = z.object({
// // // //   category: z.enum(BOOKING_CATEGORIES).optional(),
// // // //   customCategory: z.string().max(100).optional(),
// // // //   guestName: z.string().min(1).max(150).optional(),
// // // //   guestPhone: z.string().max(20).optional(),
// // // //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD").optional(),
// // // //   startTime: z.string().regex(timeRegex, "Use HH:MM").optional(),
// // // //   durationHours: z.number().positive().max(24).optional(),
// // // //   guestsAdults: z.number().int().min(0).optional(),
// // // //   guestsChildren: z.number().int().min(0).optional(),
// // // //   packageId: z.string().uuid().nullable().optional(),
// // // //   price: z.number().min(0).optional(),
// // // //   roomId: z.string().uuid().nullable().optional(),
// // // //   hostId: z.string().uuid().nullable().optional(),
// // // //   notes: z.string().nullable().optional(),
// // // // });
// // // // export type UpdateBookingDTO = z.infer<typeof updateBookingSchema>;

// // // // export const cancelBookingSchema = z.object({
// // // //   reason: z.string().min(1, "A reason is required"),
// // // // });
// // // // export type CancelBookingDTO = z.infer<typeof cancelBookingSchema>;

// // // // export const TENDER_TYPES = ["cash", "card", "upi"] as const;
// // // // export type TenderType = (typeof TENDER_TYPES)[number];

// // // // export const recordBookingPaymentSchema = z.object({
// // // //   amount: z.number().positive(),
// // // //   tender: z.enum(TENDER_TYPES),
// // // //   notes: z.string().max(255).optional(),
// // // // });
// // // // export type RecordBookingPaymentDTO = z.infer<
// // // //   typeof recordBookingPaymentSchema
// // // // >;

// // // // export interface ListBookingsDTO {
// // // //   locationId?: string;
// // // //   status?: BookingStatus;
// // // //   startDate?: string; // inclusive range for the calendar view
// // // //   endDate?: string;
// // // //   customerId?: string;
// // // //   // NEW - optional cap, for callers that deliberately want "just the
// // // //   // most recent N" rather than every matching booking. Only applied
// // // //   // when explicitly passed - the Bookings.jsx calendar/list views
// // // //   // never set this and keep their exact existing behavior.
// // // //   limit?: number;
// // // // }

// // // // // The customer-app side - deliberately a narrower shape than the
// // // // // staff-side create. A customer never sets price, room, or host -
// // // // // those are the store's call once they review the request. Ready to
// // // // // wire in whenever the app-side auth middleware exists; nothing here
// // // // // needs to change to support it.
// // // // export const requestBookingSchema = z.object({
// // // //   locationId: z.string().uuid(),
// // // //   category: z.enum(BOOKING_CATEGORIES),
// // // //   customCategory: z.string().max(100).optional(),
// // // //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// // // //   startTime: z.string().regex(timeRegex, "Use HH:MM"),
// // // //   durationHours: z.number().positive().max(24),
// // // //   guestsAdults: z.number().int().min(0).default(0),
// // // //   guestsChildren: z.number().int().min(0).default(0),
// // // //   packageId: z.string().uuid().optional(),
// // // //   notes: z.string().optional(),
// // // // });
// // // // export type RequestBookingDTO = z.infer<typeof requestBookingSchema>;

// // // // export const createRoomSchema = z.object({
// // // //   locationId: z.string().uuid().optional(),
// // // //   name: z.string().min(1).max(100),
// // // //   capacity: z.number().int().positive(),
// // // // });
// // // // export type CreateRoomDTO = z.infer<typeof createRoomSchema>;

// // // // export const updateRoomSchema = z.object({
// // // //   name: z.string().min(1).max(100).optional(),
// // // //   capacity: z.number().int().positive().optional(),
// // // //   status: z.enum(["active", "inactive"]).optional(),
// // // // });
// // // // // Add to src/dto/booking.dto.ts, alongside recordBookingPaymen

// // // // // Same shape and same reasoning as editPaymentModeSchema in
// // // // // cardReset.dto.ts - lowercase here since BookingPayment.tender uses
// // // // // lowercase ("cash"/"card"/"upi") where WalletTransaction.paymentMode
// // // // // uses uppercase. No MIXED/split equivalent exists on booking
// // // // // payments at all, so there's nothing to exclude here the way the
// // // // // card version excludes editing into MIXED.
// // // // export type UpdateRoomDTO = z.infer<typeof updateRoomSchema>;
// // // // export const editBookingPaymentTenderSchema = z.object({
// // // //   newTender: z.enum(["cash", "card", "upi"], {
// // // //     message: "newTender must be cash, card, or upi",
// // // //   }),
// // // //   reason: z
// // // //     .string()
// // // //     .min(1, "A reason is required when correcting a payment's tender")
// // // //     .max(500),
// // // // });
// // // // export type EditBookingPaymentTenderDTO = z.infer<
// // // //   typeof editBookingPaymentTenderSchema
// // // // >;

// // // import { z } from "zod";

// // // export const BOOKING_CATEGORIES = [
// // //   "birthday_party",
// // //   "anniversary",
// // //   "corporate_event",
// // //   "reunion",
// // //   "get_together",
// // //   "other",
// // // ] as const;
// // // export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

// // // export const BOOKING_STATUSES = [
// // //   "requested",
// // //   "confirmed",
// // //   "completed",
// // //   "cancelled",
// // // ] as const;
// // // export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// // // export const BOOKING_SOURCES = ["in_store", "online"] as const;
// // // export type BookingSource = (typeof BOOKING_SOURCES)[number];

// // // const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
// // // const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

// // // // Exactly one of customerId or guestName is required - a booking
// // // // either traces to a real, searchable Customer record, or it's for a
// // // // one-off guest who was never registered (never gets a card, never
// // // // shows up in customer search, exists only on this booking). Refined
// // // // below rather than making both optional independently, so the two
// // // // paths can't accidentally both be set (which name would be
// // // // authoritative?) or both be empty (nobody to book for).
// // // export const createBookingSchema = z
// // //   .object({
// // //     locationId: z.string().uuid().optional(), // required for superadmin, ignored (filled from own branch) for location_admin
// // //     customerId: z.string().uuid().optional(),
// // //     guestName: z.string().min(1).max(150).optional(),
// // //     guestPhone: z.string().max(20).optional(),
// // //     category: z.enum(BOOKING_CATEGORIES),
// // //     customCategory: z.string().max(100).optional(),
// // //     eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// // //     startTime: z.string().regex(timeRegex, "Use HH:MM"),
// // //     durationHours: z.number().positive().max(24),
// // //     guestsAdults: z.number().int().min(0).default(0),
// // //     guestsChildren: z.number().int().min(0).default(0),
// // //     packageId: z.string().uuid().optional(),
// // //     price: z.number().min(0),
// // //     roomId: z.string().uuid().optional(),
// // //     hostId: z.string().uuid().optional(),
// // //     notes: z.string().optional(),
// // //     // NEW - set by the UI after the manager saw the "same room, same time"
// // //     // warning and chose to go ahead anyway.
// // //     force: z.boolean().optional(),
// // //   })
// // //   .refine((data) => !!data.customerId !== !!data.guestName, {
// // //     message:
// // //       "Provide either an existing customer or a guest name, not both or neither",
// // //     path: ["customerId"],
// // //   });
// // // export type CreateBookingDTO = z.infer<typeof createBookingSchema>;

// // // // Everything here is optional - this is a PATCH, used for editing
// // // // event details, reassigning room/host, or updating guest counts.
// // // // Deliberately does NOT include status - that's a business decision
// // // // with its own audit trail (confirmedBy/cancelledReason/etc), not a
// // // // field to overwrite in a generic update.
// // // export const updateBookingSchema = z.object({
// // //   category: z.enum(BOOKING_CATEGORIES).optional(),
// // //   customCategory: z.string().max(100).optional(),
// // //   guestName: z.string().min(1).max(150).optional(),
// // //   guestPhone: z.string().max(20).optional(),
// // //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD").optional(),
// // //   startTime: z.string().regex(timeRegex, "Use HH:MM").optional(),
// // //   durationHours: z.number().positive().max(24).optional(),
// // //   guestsAdults: z.number().int().min(0).optional(),
// // //   guestsChildren: z.number().int().min(0).optional(),
// // //   packageId: z.string().uuid().nullable().optional(),
// // //   price: z.number().min(0).optional(),
// // //   roomId: z.string().uuid().nullable().optional(),
// // //   hostId: z.string().uuid().nullable().optional(),
// // //   notes: z.string().nullable().optional(),
// // //   force: z.boolean().optional(),
// // // });
// // // export type UpdateBookingDTO = z.infer<typeof updateBookingSchema>;

// // // export const cancelBookingSchema = z.object({
// // //   reason: z.string().min(1, "A reason is required"),
// // //   // NEW - what happens to money already taken on this booking. Required by
// // //   // the service when any advance exists: "refund" = handed back (cash drawer
// // //   // entry is reversed, reports show it as reversed); "keep" = customer
// // //   // forfeits it (stays in revenue).
// // //   advanceAction: z.enum(["refund", "keep"]).optional(),
// // // });
// // // export type CancelBookingDTO = z.infer<typeof cancelBookingSchema>;

// // // export const TENDER_TYPES = ["cash", "card", "upi"] as const;
// // // export type TenderType = (typeof TENDER_TYPES)[number];

// // // export const recordBookingPaymentSchema = z.object({
// // //   amount: z.number().positive(),
// // //   tender: z.enum(TENDER_TYPES),
// // //   notes: z.string().max(255).optional(),
// // // });
// // // export type RecordBookingPaymentDTO = z.infer<
// // //   typeof recordBookingPaymentSchema
// // // >;

// // // // NEW - cashier-safe guest-count change.
// // // export const updateGuestsSchema = z.object({
// // //   guestsAdults: z.number().int().min(0).max(500),
// // //   guestsChildren: z.number().int().min(0).max(500),
// // // });
// // // export type UpdateGuestsDTO = z.infer<typeof updateGuestsSchema>;

// // // export interface ListBookingsDTO {
// // //   locationId?: string;
// // //   status?: BookingStatus;
// // //   startDate?: string; // inclusive range for the calendar view
// // //   endDate?: string;
// // //   customerId?: string;
// // //   // NEW - optional cap, for callers that deliberately want "just the
// // //   // most recent N" rather than every matching booking. Only applied
// // //   // when explicitly passed - the Bookings.jsx calendar/list views
// // //   // never set this and keep their exact existing behavior.
// // //   limit?: number;
// // // }

// // // // The customer-app side - deliberately a narrower shape than the
// // // // staff-side create. A customer never sets price, room, or host -
// // // // those are the store's call once they review the request. Ready to
// // // // wire in whenever the app-side auth middleware exists; nothing here
// // // // needs to change to support it.
// // // export const requestBookingSchema = z.object({
// // //   locationId: z.string().uuid(),
// // //   category: z.enum(BOOKING_CATEGORIES),
// // //   customCategory: z.string().max(100).optional(),
// // //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// // //   startTime: z.string().regex(timeRegex, "Use HH:MM"),
// // //   durationHours: z.number().positive().max(24),
// // //   guestsAdults: z.number().int().min(0).default(0),
// // //   guestsChildren: z.number().int().min(0).default(0),
// // //   packageId: z.string().uuid().optional(),
// // //   notes: z.string().optional(),
// // // });
// // // export type RequestBookingDTO = z.infer<typeof requestBookingSchema>;

// // // export const createRoomSchema = z.object({
// // //   locationId: z.string().uuid().optional(),
// // //   name: z.string().min(1).max(100),
// // //   capacity: z.number().int().positive(),
// // // });
// // // export type CreateRoomDTO = z.infer<typeof createRoomSchema>;

// // // export const updateRoomSchema = z.object({
// // //   name: z.string().min(1).max(100).optional(),
// // //   capacity: z.number().int().positive().optional(),
// // //   status: z.enum(["active", "inactive"]).optional(),
// // // });
// // // // Add to src/dto/booking.dto.ts, alongside recordBookingPaymen

// // // // Same shape and same reasoning as editPaymentModeSchema in
// // // // cardReset.dto.ts - lowercase here since BookingPayment.tender uses
// // // // lowercase ("cash"/"card"/"upi") where WalletTransaction.paymentMode
// // // // uses uppercase. No MIXED/split equivalent exists on booking
// // // // payments at all, so there's nothing to exclude here the way the
// // // // card version excludes editing into MIXED.
// // // export type UpdateRoomDTO = z.infer<typeof updateRoomSchema>;
// // // export const editBookingPaymentTenderSchema = z.object({
// // //   newTender: z.enum(["cash", "card", "upi"], {
// // //     message: "newTender must be cash, card, or upi",
// // //   }),
// // //   reason: z
// // //     .string()
// // //     .min(1, "A reason is required when correcting a payment's tender")
// // //     .max(500),
// // // });
// // // export type EditBookingPaymentTenderDTO = z.infer<
// // //   typeof editBookingPaymentTenderSchema
// // // >;

// // // import { z } from "zod";

// // // export const BOOKING_CATEGORIES = [
// // //   "birthday_party",
// // //   "anniversary",
// // //   "corporate_event",
// // //   "reunion",
// // //   "get_together",
// // //   "other",
// // // ] as const;
// // // export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

// // // export const BOOKING_STATUSES = [
// // //   "requested",
// // //   "confirmed",
// // //   "completed",
// // //   "cancelled",
// // // ] as const;
// // // export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// // // export const BOOKING_SOURCES = ["in_store", "online"] as const;
// // // export type BookingSource = (typeof BOOKING_SOURCES)[number];

// // // const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
// // // const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

// // // // Exactly one of customerId or guestName is required - a booking
// // // // either traces to a real, searchable Customer record, or it's for a
// // // // one-off guest who was never registered (never gets a card, never
// // // // shows up in customer search, exists only on this booking). Refined
// // // // below rather than making both optional independently, so the two
// // // // paths can't accidentally both be set (which name would be
// // // // authoritative?) or both be empty (nobody to book for).
// // // export const createBookingSchema = z
// // //   .object({
// // //     locationId: z.string().uuid().optional(), // required for superadmin, ignored (filled from own branch) for location_admin
// // //     customerId: z.string().uuid().optional(),
// // //     guestName: z.string().min(1).max(150).optional(),
// // //     guestPhone: z.string().max(20).optional(),
// // //     category: z.enum(BOOKING_CATEGORIES),
// // //     customCategory: z.string().max(100).optional(),
// // //     eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// // //     startTime: z.string().regex(timeRegex, "Use HH:MM"),
// // //     durationHours: z.number().positive().max(24),
// // //     guestsAdults: z.number().int().min(0).default(0),
// // //     guestsChildren: z.number().int().min(0).default(0),
// // //     packageId: z.string().uuid().optional(),
// // //     price: z.number().min(0),
// // //     roomId: z.string().uuid().optional(),
// // //     hostId: z.string().uuid().optional(),
// // //     notes: z.string().optional(),
// // //   })
// // //   .refine((data) => !!data.customerId !== !!data.guestName, {
// // //     message:
// // //       "Provide either an existing customer or a guest name, not both or neither",
// // //     path: ["customerId"],
// // //   });
// // // export type CreateBookingDTO = z.infer<typeof createBookingSchema>;

// // // // Everything here is optional - this is a PATCH, used for editing
// // // // event details, reassigning room/host, or updating guest counts.
// // // // Deliberately does NOT include status - that's a business decision
// // // // with its own audit trail (confirmedBy/cancelledReason/etc), not a
// // // // field to overwrite in a generic update.
// // // export const updateBookingSchema = z.object({
// // //   category: z.enum(BOOKING_CATEGORIES).optional(),
// // //   customCategory: z.string().max(100).optional(),
// // //   guestName: z.string().min(1).max(150).optional(),
// // //   guestPhone: z.string().max(20).optional(),
// // //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD").optional(),
// // //   startTime: z.string().regex(timeRegex, "Use HH:MM").optional(),
// // //   durationHours: z.number().positive().max(24).optional(),
// // //   guestsAdults: z.number().int().min(0).optional(),
// // //   guestsChildren: z.number().int().min(0).optional(),
// // //   packageId: z.string().uuid().nullable().optional(),
// // //   price: z.number().min(0).optional(),
// // //   roomId: z.string().uuid().nullable().optional(),
// // //   hostId: z.string().uuid().nullable().optional(),
// // //   notes: z.string().nullable().optional(),
// // // });
// // // export type UpdateBookingDTO = z.infer<typeof updateBookingSchema>;

// // // export const cancelBookingSchema = z.object({
// // //   reason: z.string().min(1, "A reason is required"),
// // // });
// // // export type CancelBookingDTO = z.infer<typeof cancelBookingSchema>;

// // // export const TENDER_TYPES = ["cash", "card", "upi"] as const;
// // // export type TenderType = (typeof TENDER_TYPES)[number];

// // // export const recordBookingPaymentSchema = z.object({
// // //   amount: z.number().positive(),
// // //   tender: z.enum(TENDER_TYPES),
// // //   notes: z.string().max(255).optional(),
// // // });
// // // export type RecordBookingPaymentDTO = z.infer<
// // //   typeof recordBookingPaymentSchema
// // // >;

// // // export interface ListBookingsDTO {
// // //   locationId?: string;
// // //   status?: BookingStatus;
// // //   startDate?: string; // inclusive range for the calendar view
// // //   endDate?: string;
// // //   customerId?: string;
// // //   // NEW - optional cap, for callers that deliberately want "just the
// // //   // most recent N" rather than every matching booking. Only applied
// // //   // when explicitly passed - the Bookings.jsx calendar/list views
// // //   // never set this and keep their exact existing behavior.
// // //   limit?: number;
// // // }

// // // // The customer-app side - deliberately a narrower shape than the
// // // // staff-side create. A customer never sets price, room, or host -
// // // // those are the store's call once they review the request. Ready to
// // // // wire in whenever the app-side auth middleware exists; nothing here
// // // // needs to change to support it.
// // // export const requestBookingSchema = z.object({
// // //   locationId: z.string().uuid(),
// // //   category: z.enum(BOOKING_CATEGORIES),
// // //   customCategory: z.string().max(100).optional(),
// // //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// // //   startTime: z.string().regex(timeRegex, "Use HH:MM"),
// // //   durationHours: z.number().positive().max(24),
// // //   guestsAdults: z.number().int().min(0).default(0),
// // //   guestsChildren: z.number().int().min(0).default(0),
// // //   packageId: z.string().uuid().optional(),
// // //   notes: z.string().optional(),
// // // });
// // // export type RequestBookingDTO = z.infer<typeof requestBookingSchema>;

// // // export const createRoomSchema = z.object({
// // //   locationId: z.string().uuid().optional(),
// // //   name: z.string().min(1).max(100),
// // //   capacity: z.number().int().positive(),
// // // });
// // // export type CreateRoomDTO = z.infer<typeof createRoomSchema>;

// // // export const updateRoomSchema = z.object({
// // //   name: z.string().min(1).max(100).optional(),
// // //   capacity: z.number().int().positive().optional(),
// // //   status: z.enum(["active", "inactive"]).optional(),
// // // });
// // // // Add to src/dto/booking.dto.ts, alongside recordBookingPaymen

// // // // Same shape and same reasoning as editPaymentModeSchema in
// // // // cardReset.dto.ts - lowercase here since BookingPayment.tender uses
// // // // lowercase ("cash"/"card"/"upi") where WalletTransaction.paymentMode
// // // // uses uppercase. No MIXED/split equivalent exists on booking
// // // // payments at all, so there's nothing to exclude here the way the
// // // // card version excludes editing into MIXED.
// // // export type UpdateRoomDTO = z.infer<typeof updateRoomSchema>;
// // // export const editBookingPaymentTenderSchema = z.object({
// // //   newTender: z.enum(["cash", "card", "upi"], {
// // //     message: "newTender must be cash, card, or upi",
// // //   }),
// // //   reason: z
// // //     .string()
// // //     .min(1, "A reason is required when correcting a payment's tender")
// // //     .max(500),
// // // });
// // // export type EditBookingPaymentTenderDTO = z.infer<
// // //   typeof editBookingPaymentTenderSchema
// // // >;

// // import { z } from "zod";

// // export const BOOKING_CATEGORIES = [
// //   "birthday_party",
// //   "anniversary",
// //   "corporate_event",
// //   "reunion",
// //   "get_together",
// //   "other",
// // ] as const;
// // export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

// // export const BOOKING_STATUSES = [
// //   "requested",
// //   "confirmed",
// //   "completed",
// //   "cancelled",
// // ] as const;
// // export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// // export const BOOKING_SOURCES = ["in_store", "online"] as const;
// // export type BookingSource = (typeof BOOKING_SOURCES)[number];

// // const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
// // const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

// // // Exactly one of customerId or guestName is required - a booking
// // // either traces to a real, searchable Customer record, or it's for a
// // // one-off guest who was never registered (never gets a card, never
// // // shows up in customer search, exists only on this booking). Refined
// // // below rather than making both optional independently, so the two
// // // paths can't accidentally both be set (which name would be
// // // authoritative?) or both be empty (nobody to book for).
// // export const createBookingSchema = z
// //   .object({
// //     locationId: z.string().uuid().optional(), // required for superadmin, ignored (filled from own branch) for location_admin
// //     customerId: z.string().uuid().optional(),
// //     guestName: z.string().min(1).max(150).optional(),
// //     guestPhone: z.string().max(20).optional(),
// //     category: z.enum(BOOKING_CATEGORIES),
// //     customCategory: z.string().max(100).optional(),
// //     eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// //     startTime: z.string().regex(timeRegex, "Use HH:MM"),
// //     durationHours: z.number().positive().max(24),
// //     guestsAdults: z.number().int().min(0).default(0),
// //     guestsChildren: z.number().int().min(0).default(0),
// //     packageId: z.string().uuid().optional(),
// //     price: z.number().min(0),
// //     roomId: z.string().uuid().optional(),
// //     hostId: z.string().uuid().optional(),
// //     notes: z.string().optional(),
// //     // NEW - set by the UI after the manager saw the "same room, same time"
// //     // warning and chose to go ahead anyway.
// //     force: z.boolean().optional(),
// //   })
// //   .refine((data) => !!data.customerId !== !!data.guestName, {
// //     message:
// //       "Provide either an existing customer or a guest name, not both or neither",
// //     path: ["customerId"],
// //   });
// // export type CreateBookingDTO = z.infer<typeof createBookingSchema>;

// // // Everything here is optional - this is a PATCH, used for editing
// // // event details, reassigning room/host, or updating guest counts.
// // // Deliberately does NOT include status - that's a business decision
// // // with its own audit trail (confirmedBy/cancelledReason/etc), not a
// // // field to overwrite in a generic update.
// // export const updateBookingSchema = z.object({
// //   category: z.enum(BOOKING_CATEGORIES).optional(),
// //   customCategory: z.string().max(100).optional(),
// //   guestName: z.string().min(1).max(150).optional(),
// //   guestPhone: z.string().max(20).optional(),
// //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD").optional(),
// //   startTime: z.string().regex(timeRegex, "Use HH:MM").optional(),
// //   durationHours: z.number().positive().max(24).optional(),
// //   guestsAdults: z.number().int().min(0).optional(),
// //   guestsChildren: z.number().int().min(0).optional(),
// //   packageId: z.string().uuid().nullable().optional(),
// //   price: z.number().min(0).optional(),
// //   roomId: z.string().uuid().nullable().optional(),
// //   hostId: z.string().uuid().nullable().optional(),
// //   notes: z.string().nullable().optional(),
// //   force: z.boolean().optional(),
// // });
// // export type UpdateBookingDTO = z.infer<typeof updateBookingSchema>;

// // export const cancelBookingSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// //   // NEW - what happens to money already taken on this booking. Required by
// //   // the service when any advance exists: "refund" = handed back (cash drawer
// //   // entry is reversed, reports show it as reversed); "keep" = customer
// //   // forfeits it (stays in revenue).
// //   advanceAction: z.enum(["refund", "keep"]).optional(),
// // });
// // export type CancelBookingDTO = z.infer<typeof cancelBookingSchema>;

// // export const TENDER_TYPES = ["cash", "card", "upi"] as const;
// // export type TenderType = (typeof TENDER_TYPES)[number];

// // export const recordBookingPaymentSchema = z.object({
// //   amount: z.number().positive(),
// //   tender: z.enum(TENDER_TYPES),
// //   notes: z.string().max(255).optional(),
// //   // NEW (Phase 1) - one key per attempt, made by the screen. Same key again =
// //   // the first result is returned, so a double tap never records two payments.
// //   clientRequestId: z.string().min(8).max(64).optional(),
// // });
// // export type RecordBookingPaymentDTO = z.infer<
// //   typeof recordBookingPaymentSchema
// // >;

// // // NEW - cashier-safe guest-count change.
// // export const updateGuestsSchema = z.object({
// //   guestsAdults: z.number().int().min(0).max(500),
// //   guestsChildren: z.number().int().min(0).max(500),
// // });
// // export type UpdateGuestsDTO = z.infer<typeof updateGuestsSchema>;

// // export interface ListBookingsDTO {
// //   locationId?: string;
// //   status?: BookingStatus;
// //   startDate?: string; // inclusive range for the calendar view
// //   endDate?: string;
// //   customerId?: string;
// //   // NEW - optional cap, for callers that deliberately want "just the
// //   // most recent N" rather than every matching booking. Only applied
// //   // when explicitly passed - the Bookings.jsx calendar/list views
// //   // never set this and keep their exact existing behavior.
// //   limit?: number;
// // }

// // // The customer-app side - deliberately a narrower shape than the
// // // staff-side create. A customer never sets price, room, or host -
// // // those are the store's call once they review the request. Ready to
// // // wire in whenever the app-side auth middleware exists; nothing here
// // // needs to change to support it.
// // export const requestBookingSchema = z.object({
// //   locationId: z.string().uuid(),
// //   category: z.enum(BOOKING_CATEGORIES),
// //   customCategory: z.string().max(100).optional(),
// //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// //   startTime: z.string().regex(timeRegex, "Use HH:MM"),
// //   durationHours: z.number().positive().max(24),
// //   guestsAdults: z.number().int().min(0).default(0),
// //   guestsChildren: z.number().int().min(0).default(0),
// //   packageId: z.string().uuid().optional(),
// //   notes: z.string().optional(),
// // });
// // export type RequestBookingDTO = z.infer<typeof requestBookingSchema>;

// // export const createRoomSchema = z.object({
// //   locationId: z.string().uuid().optional(),
// //   name: z.string().min(1).max(100),
// //   capacity: z.number().int().positive(),
// // });
// // export type CreateRoomDTO = z.infer<typeof createRoomSchema>;

// // export const updateRoomSchema = z.object({
// //   name: z.string().min(1).max(100).optional(),
// //   capacity: z.number().int().positive().optional(),
// //   status: z.enum(["active", "inactive"]).optional(),
// // });
// // // Add to src/dto/booking.dto.ts, alongside recordBookingPaymen

// // // Same shape and same reasoning as editPaymentModeSchema in
// // // cardReset.dto.ts - lowercase here since BookingPayment.tender uses
// // // lowercase ("cash"/"card"/"upi") where WalletTransaction.paymentMode
// // // uses uppercase. No MIXED/split equivalent exists on booking
// // // payments at all, so there's nothing to exclude here the way the
// // // card version excludes editing into MIXED.
// // export type UpdateRoomDTO = z.infer<typeof updateRoomSchema>;
// // // NEW (Phase 1) - undo (part of) a payment. A refund row is added; nothing is
// // // deleted. Manager / owner only (see the router).
// // export const refundBookingPaymentSchema = z.object({
// //   amount: z.number().positive().optional(), // omit = refund what is left of it
// //   reason: z.string().trim().min(5, "Write a reason (5+ characters)").max(250),
// //   clientRequestId: z.string().min(8).max(64).optional(),
// // });
// // export type RefundBookingPaymentDTO = z.infer<
// //   typeof refundBookingPaymentSchema
// // >;

// // export const editBookingPaymentTenderSchema = z.object({
// //   newTender: z.enum(["cash", "card", "upi"], {
// //     message: "newTender must be cash, card, or upi",
// //   }),
// //   reason: z
// //     .string()
// //     .min(1, "A reason is required when correcting a payment's tender")
// //     .max(500),
// // });
// // export type EditBookingPaymentTenderDTO = z.infer<
// //   typeof editBookingPaymentTenderSchema
// // >;

// // import { z } from "zod";

// // export const BOOKING_CATEGORIES = [
// //   "birthday_party",
// //   "anniversary",
// //   "corporate_event",
// //   "reunion",
// //   "get_together",
// //   "other",
// // ] as const;
// // export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

// // export const BOOKING_STATUSES = [
// //   "requested",
// //   "confirmed",
// //   "completed",
// //   "cancelled",
// // ] as const;
// // export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// // export const BOOKING_SOURCES = ["in_store", "online"] as const;
// // export type BookingSource = (typeof BOOKING_SOURCES)[number];

// // const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
// // const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

// // // Exactly one of customerId or guestName is required - a booking
// // // either traces to a real, searchable Customer record, or it's for a
// // // one-off guest who was never registered (never gets a card, never
// // // shows up in customer search, exists only on this booking). Refined
// // // below rather than making both optional independently, so the two
// // // paths can't accidentally both be set (which name would be
// // // authoritative?) or both be empty (nobody to book for).
// // export const createBookingSchema = z
// //   .object({
// //     locationId: z.string().uuid().optional(), // required for superadmin, ignored (filled from own branch) for location_admin
// //     customerId: z.string().uuid().optional(),
// //     guestName: z.string().min(1).max(150).optional(),
// //     guestPhone: z.string().max(20).optional(),
// //     category: z.enum(BOOKING_CATEGORIES),
// //     customCategory: z.string().max(100).optional(),
// //     eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// //     startTime: z.string().regex(timeRegex, "Use HH:MM"),
// //     durationHours: z.number().positive().max(24),
// //     guestsAdults: z.number().int().min(0).default(0),
// //     guestsChildren: z.number().int().min(0).default(0),
// //     packageId: z.string().uuid().optional(),
// //     price: z.number().min(0),
// //     roomId: z.string().uuid().optional(),
// //     hostId: z.string().uuid().optional(),
// //     notes: z.string().optional(),
// //   })
// //   .refine((data) => !!data.customerId !== !!data.guestName, {
// //     message:
// //       "Provide either an existing customer or a guest name, not both or neither",
// //     path: ["customerId"],
// //   });
// // export type CreateBookingDTO = z.infer<typeof createBookingSchema>;

// // // Everything here is optional - this is a PATCH, used for editing
// // // event details, reassigning room/host, or updating guest counts.
// // // Deliberately does NOT include status - that's a business decision
// // // with its own audit trail (confirmedBy/cancelledReason/etc), not a
// // // field to overwrite in a generic update.
// // export const updateBookingSchema = z.object({
// //   category: z.enum(BOOKING_CATEGORIES).optional(),
// //   customCategory: z.string().max(100).optional(),
// //   guestName: z.string().min(1).max(150).optional(),
// //   guestPhone: z.string().max(20).optional(),
// //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD").optional(),
// //   startTime: z.string().regex(timeRegex, "Use HH:MM").optional(),
// //   durationHours: z.number().positive().max(24).optional(),
// //   guestsAdults: z.number().int().min(0).optional(),
// //   guestsChildren: z.number().int().min(0).optional(),
// //   packageId: z.string().uuid().nullable().optional(),
// //   price: z.number().min(0).optional(),
// //   roomId: z.string().uuid().nullable().optional(),
// //   hostId: z.string().uuid().nullable().optional(),
// //   notes: z.string().nullable().optional(),
// // });
// // export type UpdateBookingDTO = z.infer<typeof updateBookingSchema>;

// // export const cancelBookingSchema = z.object({
// //   reason: z.string().min(1, "A reason is required"),
// // });
// // export type CancelBookingDTO = z.infer<typeof cancelBookingSchema>;

// // export const TENDER_TYPES = ["cash", "card", "upi"] as const;
// // export type TenderType = (typeof TENDER_TYPES)[number];

// // export const recordBookingPaymentSchema = z.object({
// //   amount: z.number().positive(),
// //   tender: z.enum(TENDER_TYPES),
// //   notes: z.string().max(255).optional(),
// // });
// // export type RecordBookingPaymentDTO = z.infer<
// //   typeof recordBookingPaymentSchema
// // >;

// // export interface ListBookingsDTO {
// //   locationId?: string;
// //   status?: BookingStatus;
// //   startDate?: string; // inclusive range for the calendar view
// //   endDate?: string;
// //   customerId?: string;
// //   // NEW - optional cap, for callers that deliberately want "just the
// //   // most recent N" rather than every matching booking. Only applied
// //   // when explicitly passed - the Bookings.jsx calendar/list views
// //   // never set this and keep their exact existing behavior.
// //   limit?: number;
// // }

// // // The customer-app side - deliberately a narrower shape than the
// // // staff-side create. A customer never sets price, room, or host -
// // // those are the store's call once they review the request. Ready to
// // // wire in whenever the app-side auth middleware exists; nothing here
// // // needs to change to support it.
// // export const requestBookingSchema = z.object({
// //   locationId: z.string().uuid(),
// //   category: z.enum(BOOKING_CATEGORIES),
// //   customCategory: z.string().max(100).optional(),
// //   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
// //   startTime: z.string().regex(timeRegex, "Use HH:MM"),
// //   durationHours: z.number().positive().max(24),
// //   guestsAdults: z.number().int().min(0).default(0),
// //   guestsChildren: z.number().int().min(0).default(0),
// //   packageId: z.string().uuid().optional(),
// //   notes: z.string().optional(),
// // });
// // export type RequestBookingDTO = z.infer<typeof requestBookingSchema>;

// // export const createRoomSchema = z.object({
// //   locationId: z.string().uuid().optional(),
// //   name: z.string().min(1).max(100),
// //   capacity: z.number().int().positive(),
// // });
// // export type CreateRoomDTO = z.infer<typeof createRoomSchema>;

// // export const updateRoomSchema = z.object({
// //   name: z.string().min(1).max(100).optional(),
// //   capacity: z.number().int().positive().optional(),
// //   status: z.enum(["active", "inactive"]).optional(),
// // });
// // // Add to src/dto/booking.dto.ts, alongside recordBookingPaymen

// // // Same shape and same reasoning as editPaymentModeSchema in
// // // cardReset.dto.ts - lowercase here since BookingPayment.tender uses
// // // lowercase ("cash"/"card"/"upi") where WalletTransaction.paymentMode
// // // uses uppercase. No MIXED/split equivalent exists on booking
// // // payments at all, so there's nothing to exclude here the way the
// // // card version excludes editing into MIXED.
// // export type UpdateRoomDTO = z.infer<typeof updateRoomSchema>;
// // export const editBookingPaymentTenderSchema = z.object({
// //   newTender: z.enum(["cash", "card", "upi"], {
// //     message: "newTender must be cash, card, or upi",
// //   }),
// //   reason: z
// //     .string()
// //     .min(1, "A reason is required when correcting a payment's tender")
// //     .max(500),
// // });
// // export type EditBookingPaymentTenderDTO = z.infer<
// //   typeof editBookingPaymentTenderSchema
// // >;

// import { z } from "zod";

// export const BOOKING_CATEGORIES = [
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
//   "other",
// ] as const;
// export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

// export const BOOKING_STATUSES = [
//   "requested",
//   "confirmed",
//   "completed",
//   "cancelled",
// ] as const;
// export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// export const BOOKING_SOURCES = ["in_store", "online"] as const;
// export type BookingSource = (typeof BOOKING_SOURCES)[number];

// const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
// const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

// // Exactly one of customerId or guestName is required - a booking
// // either traces to a real, searchable Customer record, or it's for a
// // one-off guest who was never registered (never gets a card, never
// // shows up in customer search, exists only on this booking). Refined
// // below rather than making both optional independently, so the two
// // paths can't accidentally both be set (which name would be
// // authoritative?) or both be empty (nobody to book for).
// export const createBookingSchema = z
//   .object({
//     locationId: z.string().uuid().optional(), // required for superadmin, ignored (filled from own branch) for location_admin
//     customerId: z.string().uuid().optional(),
//     guestName: z.string().min(1).max(150).optional(),
//     guestPhone: z.string().max(20).optional(),
//     category: z.enum(BOOKING_CATEGORIES),
//     customCategory: z.string().max(100).optional(),
//     eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
//     startTime: z.string().regex(timeRegex, "Use HH:MM"),
//     durationHours: z.number().positive().max(24),
//     guestsAdults: z.number().int().min(0).default(0),
//     guestsChildren: z.number().int().min(0).default(0),
//     packageId: z.string().uuid().optional(),
//     price: z.number().min(0),
//     roomId: z.string().uuid().optional(),
//     hostId: z.string().uuid().optional(),
//     notes: z.string().optional(),
//     // NEW - set by the UI after the manager saw the "same room, same time"
//     // warning and chose to go ahead anyway.
//     force: z.boolean().optional(),
//   })
//   .refine((data) => !!data.customerId !== !!data.guestName, {
//     message:
//       "Provide either an existing customer or a guest name, not both or neither",
//     path: ["customerId"],
//   });
// export type CreateBookingDTO = z.infer<typeof createBookingSchema>;

// // Everything here is optional - this is a PATCH, used for editing
// // event details, reassigning room/host, or updating guest counts.
// // Deliberately does NOT include status - that's a business decision
// // with its own audit trail (confirmedBy/cancelledReason/etc), not a
// // field to overwrite in a generic update.
// export const updateBookingSchema = z.object({
//   category: z.enum(BOOKING_CATEGORIES).optional(),
//   customCategory: z.string().max(100).optional(),
//   guestName: z.string().min(1).max(150).optional(),
//   guestPhone: z.string().max(20).optional(),
//   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD").optional(),
//   startTime: z.string().regex(timeRegex, "Use HH:MM").optional(),
//   durationHours: z.number().positive().max(24).optional(),
//   guestsAdults: z.number().int().min(0).optional(),
//   guestsChildren: z.number().int().min(0).optional(),
//   packageId: z.string().uuid().nullable().optional(),
//   price: z.number().min(0).optional(),
//   roomId: z.string().uuid().nullable().optional(),
//   hostId: z.string().uuid().nullable().optional(),
//   notes: z.string().nullable().optional(),
//   force: z.boolean().optional(),
// });
// export type UpdateBookingDTO = z.infer<typeof updateBookingSchema>;

// export const cancelBookingSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
//   // NEW - what happens to money already taken on this booking. Required by
//   // the service when any advance exists: "refund" = handed back (cash drawer
//   // entry is reversed, reports show it as reversed); "keep" = customer
//   // forfeits it (stays in revenue).
//   advanceAction: z.enum(["refund", "keep"]).optional(),
//   // NEW (Phase 2) - a cancellation fee the manager keeps out of the advance:
//   // the rest is refunded. Only with advanceAction "refund".
//   cancelFee: z.number().min(0).optional(),
// });
// export type CancelBookingDTO = z.infer<typeof cancelBookingSchema>;

// export const TENDER_TYPES = ["cash", "card", "upi"] as const;
// export type TenderType = (typeof TENDER_TYPES)[number];

// export const recordBookingPaymentSchema = z.object({
//   amount: z.number().positive(),
//   tender: z.enum(TENDER_TYPES),
//   notes: z.string().max(255).optional(),
//   // NEW (Phase 1) - one key per attempt, made by the screen. Same key again =
//   // the first result is returned, so a double tap never records two payments.
//   clientRequestId: z.string().min(8).max(64).optional(),
// });
// export type RecordBookingPaymentDTO = z.infer<
//   typeof recordBookingPaymentSchema
// >;

// // NEW - cashier-safe guest-count change.
// export const updateGuestsSchema = z.object({
//   guestsAdults: z.number().int().min(0).max(500),
//   guestsChildren: z.number().int().min(0).max(500),
// });
// export type UpdateGuestsDTO = z.infer<typeof updateGuestsSchema>;

// export interface ListBookingsDTO {
//   locationId?: string;
//   status?: BookingStatus;
//   startDate?: string; // inclusive range for the calendar view
//   endDate?: string;
//   customerId?: string;
//   // NEW - optional cap, for callers that deliberately want "just the
//   // most recent N" rather than every matching booking. Only applied
//   // when explicitly passed - the Bookings.jsx calendar/list views
//   // never set this and keep their exact existing behavior.
//   limit?: number;
// }

// // The customer-app side - deliberately a narrower shape than the
// // staff-side create. A customer never sets price, room, or host -
// // those are the store's call once they review the request. Ready to
// // wire in whenever the app-side auth middleware exists; nothing here
// // needs to change to support it.
// export const requestBookingSchema = z.object({
//   locationId: z.string().uuid(),
//   category: z.enum(BOOKING_CATEGORIES),
//   customCategory: z.string().max(100).optional(),
//   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
//   startTime: z.string().regex(timeRegex, "Use HH:MM"),
//   durationHours: z.number().positive().max(24),
//   guestsAdults: z.number().int().min(0).default(0),
//   guestsChildren: z.number().int().min(0).default(0),
//   packageId: z.string().uuid().optional(),
//   notes: z.string().optional(),
// });
// export type RequestBookingDTO = z.infer<typeof requestBookingSchema>;

// export const createRoomSchema = z.object({
//   locationId: z.string().uuid().optional(),
//   name: z.string().min(1).max(100),
//   capacity: z.number().int().positive(),
// });
// export type CreateRoomDTO = z.infer<typeof createRoomSchema>;

// export const updateRoomSchema = z.object({
//   name: z.string().min(1).max(100).optional(),
//   capacity: z.number().int().positive().optional(),
//   status: z.enum(["active", "inactive"]).optional(),
// });
// // Add to src/dto/booking.dto.ts, alongside recordBookingPaymen

// // Same shape and same reasoning as editPaymentModeSchema in
// // cardReset.dto.ts - lowercase here since BookingPayment.tender uses
// // lowercase ("cash"/"card"/"upi") where WalletTransaction.paymentMode
// // uses uppercase. No MIXED/split equivalent exists on booking
// // payments at all, so there's nothing to exclude here the way the
// // card version excludes editing into MIXED.
// export type UpdateRoomDTO = z.infer<typeof updateRoomSchema>;
// // NEW (Phase 1) - undo (part of) a payment. A refund row is added; nothing is
// // deleted. Manager / owner only (see the router).
// export const refundBookingPaymentSchema = z.object({
//   amount: z.number().positive().optional(), // omit = refund what is left of it
//   reason: z.string().trim().min(5, "Write a reason (5+ characters)").max(250),
//   clientRequestId: z.string().min(8).max(64).optional(),
// });
// export type RefundBookingPaymentDTO = z.infer<
//   typeof refundBookingPaymentSchema
// >;

// export const editBookingPaymentTenderSchema = z.object({
//   newTender: z.enum(["cash", "card", "upi"], {
//     message: "newTender must be cash, card, or upi",
//   }),
//   reason: z
//     .string()
//     .min(1, "A reason is required when correcting a payment's tender")
//     .max(500),
// });
// export type EditBookingPaymentTenderDTO = z.infer<
//   typeof editBookingPaymentTenderSchema
// >;

// import { z } from "zod";

// export const BOOKING_CATEGORIES = [
//   "birthday_party",
//   "anniversary",
//   "corporate_event",
//   "reunion",
//   "get_together",
//   "other",
// ] as const;
// export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

// export const BOOKING_STATUSES = [
//   "requested",
//   "confirmed",
//   "completed",
//   "cancelled",
// ] as const;
// export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// export const BOOKING_SOURCES = ["in_store", "online"] as const;
// export type BookingSource = (typeof BOOKING_SOURCES)[number];

// const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
// const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

// // Exactly one of customerId or guestName is required - a booking
// // either traces to a real, searchable Customer record, or it's for a
// // one-off guest who was never registered (never gets a card, never
// // shows up in customer search, exists only on this booking). Refined
// // below rather than making both optional independently, so the two
// // paths can't accidentally both be set (which name would be
// // authoritative?) or both be empty (nobody to book for).
// export const createBookingSchema = z
//   .object({
//     locationId: z.string().uuid().optional(), // required for superadmin, ignored (filled from own branch) for location_admin
//     customerId: z.string().uuid().optional(),
//     guestName: z.string().min(1).max(150).optional(),
//     guestPhone: z.string().max(20).optional(),
//     category: z.enum(BOOKING_CATEGORIES),
//     customCategory: z.string().max(100).optional(),
//     eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
//     startTime: z.string().regex(timeRegex, "Use HH:MM"),
//     durationHours: z.number().positive().max(24),
//     guestsAdults: z.number().int().min(0).default(0),
//     guestsChildren: z.number().int().min(0).default(0),
//     packageId: z.string().uuid().optional(),
//     price: z.number().min(0),
//     roomId: z.string().uuid().optional(),
//     hostId: z.string().uuid().optional(),
//     notes: z.string().optional(),
//   })
//   .refine((data) => !!data.customerId !== !!data.guestName, {
//     message:
//       "Provide either an existing customer or a guest name, not both or neither",
//     path: ["customerId"],
//   });
// export type CreateBookingDTO = z.infer<typeof createBookingSchema>;

// // Everything here is optional - this is a PATCH, used for editing
// // event details, reassigning room/host, or updating guest counts.
// // Deliberately does NOT include status - that's a business decision
// // with its own audit trail (confirmedBy/cancelledReason/etc), not a
// // field to overwrite in a generic update.
// export const updateBookingSchema = z.object({
//   category: z.enum(BOOKING_CATEGORIES).optional(),
//   customCategory: z.string().max(100).optional(),
//   guestName: z.string().min(1).max(150).optional(),
//   guestPhone: z.string().max(20).optional(),
//   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD").optional(),
//   startTime: z.string().regex(timeRegex, "Use HH:MM").optional(),
//   durationHours: z.number().positive().max(24).optional(),
//   guestsAdults: z.number().int().min(0).optional(),
//   guestsChildren: z.number().int().min(0).optional(),
//   packageId: z.string().uuid().nullable().optional(),
//   price: z.number().min(0).optional(),
//   roomId: z.string().uuid().nullable().optional(),
//   hostId: z.string().uuid().nullable().optional(),
//   notes: z.string().nullable().optional(),
// });
// export type UpdateBookingDTO = z.infer<typeof updateBookingSchema>;

// export const cancelBookingSchema = z.object({
//   reason: z.string().min(1, "A reason is required"),
// });
// export type CancelBookingDTO = z.infer<typeof cancelBookingSchema>;

// export const TENDER_TYPES = ["cash", "card", "upi"] as const;
// export type TenderType = (typeof TENDER_TYPES)[number];

// export const recordBookingPaymentSchema = z.object({
//   amount: z.number().positive(),
//   tender: z.enum(TENDER_TYPES),
//   notes: z.string().max(255).optional(),
// });
// export type RecordBookingPaymentDTO = z.infer<
//   typeof recordBookingPaymentSchema
// >;

// export interface ListBookingsDTO {
//   locationId?: string;
//   status?: BookingStatus;
//   startDate?: string; // inclusive range for the calendar view
//   endDate?: string;
//   customerId?: string;
//   // NEW - optional cap, for callers that deliberately want "just the
//   // most recent N" rather than every matching booking. Only applied
//   // when explicitly passed - the Bookings.jsx calendar/list views
//   // never set this and keep their exact existing behavior.
//   limit?: number;
// }

// // The customer-app side - deliberately a narrower shape than the
// // staff-side create. A customer never sets price, room, or host -
// // those are the store's call once they review the request. Ready to
// // wire in whenever the app-side auth middleware exists; nothing here
// // needs to change to support it.
// export const requestBookingSchema = z.object({
//   locationId: z.string().uuid(),
//   category: z.enum(BOOKING_CATEGORIES),
//   customCategory: z.string().max(100).optional(),
//   eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
//   startTime: z.string().regex(timeRegex, "Use HH:MM"),
//   durationHours: z.number().positive().max(24),
//   guestsAdults: z.number().int().min(0).default(0),
//   guestsChildren: z.number().int().min(0).default(0),
//   packageId: z.string().uuid().optional(),
//   notes: z.string().optional(),
// });
// export type RequestBookingDTO = z.infer<typeof requestBookingSchema>;

// export const createRoomSchema = z.object({
//   locationId: z.string().uuid().optional(),
//   name: z.string().min(1).max(100),
//   capacity: z.number().int().positive(),
// });
// export type CreateRoomDTO = z.infer<typeof createRoomSchema>;

// export const updateRoomSchema = z.object({
//   name: z.string().min(1).max(100).optional(),
//   capacity: z.number().int().positive().optional(),
//   status: z.enum(["active", "inactive"]).optional(),
// });
// // Add to src/dto/booking.dto.ts, alongside recordBookingPaymen

// // Same shape and same reasoning as editPaymentModeSchema in
// // cardReset.dto.ts - lowercase here since BookingPayment.tender uses
// // lowercase ("cash"/"card"/"upi") where WalletTransaction.paymentMode
// // uses uppercase. No MIXED/split equivalent exists on booking
// // payments at all, so there's nothing to exclude here the way the
// // card version excludes editing into MIXED.
// export type UpdateRoomDTO = z.infer<typeof updateRoomSchema>;
// export const editBookingPaymentTenderSchema = z.object({
//   newTender: z.enum(["cash", "card", "upi"], {
//     message: "newTender must be cash, card, or upi",
//   }),
//   reason: z
//     .string()
//     .min(1, "A reason is required when correcting a payment's tender")
//     .max(500),
// });
// export type EditBookingPaymentTenderDTO = z.infer<
//   typeof editBookingPaymentTenderSchema
// >;

import { z } from "zod";

export const BOOKING_CATEGORIES = [
  "birthday_party",
  "anniversary",
  "corporate_event",
  "reunion",
  "get_together",
  "other",
] as const;
export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

export const BOOKING_STATUSES = [
  "requested",
  "confirmed",
  "completed",
  "cancelled",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_SOURCES = ["in_store", "online"] as const;
export type BookingSource = (typeof BOOKING_SOURCES)[number];

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;
// Phase 3 - a guest phone is either empty or exactly 10 digits (no letters).
const guestPhoneField = z
  .string()
  .trim()
  .max(20)
  .refine((v) => v === "" || /^\d{10}$/.test(v), {
    message: "Phone number must be exactly 10 digits",
  })
  .transform((v) => (v === "" ? undefined : v));
const guestNameField = z.string().trim().min(2, "Name is too short").max(150);

// Exactly one of customerId or guestName is required - a booking
// either traces to a real, searchable Customer record, or it's for a
// one-off guest who was never registered (never gets a card, never
// shows up in customer search, exists only on this booking). Refined
// below rather than making both optional independently, so the two
// paths can't accidentally both be set (which name would be
// authoritative?) or both be empty (nobody to book for).
export const createBookingSchema = z
  .object({
    locationId: z.string().uuid().optional(), // required for superadmin, ignored (filled from own branch) for location_admin
    customerId: z.string().uuid().optional(),
    guestName: guestNameField.optional(),
    guestPhone: guestPhoneField.optional(),
    category: z.enum(BOOKING_CATEGORIES),
    customCategory: z.string().max(100).optional(),
    eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
    startTime: z.string().regex(timeRegex, "Use HH:MM"),
    durationHours: z.number().positive().max(24),
    guestsAdults: z.number().int().min(0).max(500).default(0),
    guestsChildren: z.number().int().min(0).max(500).default(0),
    packageId: z.string().uuid().optional(),
    price: z.number().min(0).max(10000000),
    roomId: z.string().uuid().optional(),
    hostId: z.string().uuid().optional(),
    notes: z.string().optional(),
    // NEW - set by the UI after the manager saw the "same room, same time"
    // warning and chose to go ahead anyway.
    force: z.boolean().optional(),
  })
  .refine((data) => !!data.customerId !== !!data.guestName, {
    message:
      "Provide either an existing customer or a guest name, not both or neither",
    path: ["customerId"],
  });
export type CreateBookingDTO = z.infer<typeof createBookingSchema>;

// Everything here is optional - this is a PATCH, used for editing
// event details, reassigning room/host, or updating guest counts.
// Deliberately does NOT include status - that's a business decision
// with its own audit trail (confirmedBy/cancelledReason/etc), not a
// field to overwrite in a generic update.
export const updateBookingSchema = z.object({
  category: z.enum(BOOKING_CATEGORIES).optional(),
  customCategory: z.string().max(100).optional(),
  guestName: guestNameField.optional(),
  guestPhone: guestPhoneField.optional(),
  eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD").optional(),
  startTime: z.string().regex(timeRegex, "Use HH:MM").optional(),
  durationHours: z.number().positive().max(24).optional(),
  guestsAdults: z.number().int().min(0).optional(),
  guestsChildren: z.number().int().min(0).optional(),
  packageId: z.string().uuid().nullable().optional(),
  price: z.number().min(0).optional(),
  roomId: z.string().uuid().nullable().optional(),
  hostId: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
  force: z.boolean().optional(),
});
export type UpdateBookingDTO = z.infer<typeof updateBookingSchema>;

export const cancelBookingSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
  // NEW - what happens to money already taken on this booking. Required by
  // the service when any advance exists: "refund" = handed back (cash drawer
  // entry is reversed, reports show it as reversed); "keep" = customer
  // forfeits it (stays in revenue).
  advanceAction: z.enum(["refund", "keep"]).optional(),
  // NEW (Phase 2) - a cancellation fee the manager keeps out of the advance:
  // the rest is refunded. Only with advanceAction "refund".
  cancelFee: z.number().min(0).optional(),
});
export type CancelBookingDTO = z.infer<typeof cancelBookingSchema>;

export const TENDER_TYPES = ["cash", "card", "upi"] as const;
export type TenderType = (typeof TENDER_TYPES)[number];

export const recordBookingPaymentSchema = z.object({
  amount: z.number().positive(),
  tender: z.enum(TENDER_TYPES),
  notes: z.string().max(255).optional(),
  // NEW (Phase 1) - one key per attempt, made by the screen. Same key again =
  // the first result is returned, so a double tap never records two payments.
  clientRequestId: z.string().min(8).max(64).optional(),
});
// Phase 3 - one payment that is split over several bookings of the SAME
// customer, oldest first. The key is required so a double tap can't charge
// twice.
export const recordGroupPaymentSchema = z.object({
  bookingIds: z.array(z.string().uuid()).min(2).max(20),
  amount: z.number().positive(),
  tender: z.enum(TENDER_TYPES),
  notes: z.string().max(200).optional(),
  clientRequestId: z.string().min(8).max(50),
});
export type RecordGroupPaymentDTO = z.infer<typeof recordGroupPaymentSchema>;

export type RecordBookingPaymentDTO = z.infer<
  typeof recordBookingPaymentSchema
>;

// NEW - cashier-safe guest-count change.
export const updateGuestsSchema = z.object({
  guestsAdults: z.number().int().min(0).max(500),
  guestsChildren: z.number().int().min(0).max(500),
});
export type UpdateGuestsDTO = z.infer<typeof updateGuestsSchema>;

export interface ListBookingsDTO {
  locationId?: string;
  status?: BookingStatus;
  startDate?: string; // inclusive range for the calendar view
  endDate?: string;
  customerId?: string;
  // NEW - optional cap, for callers that deliberately want "just the
  // most recent N" rather than every matching booking. Only applied
  // when explicitly passed - the Bookings.jsx calendar/list views
  // never set this and keep their exact existing behavior.
  limit?: number;
}

// The customer-app side - deliberately a narrower shape than the
// staff-side create. A customer never sets price, room, or host -
// those are the store's call once they review the request. Ready to
// wire in whenever the app-side auth middleware exists; nothing here
// needs to change to support it.
export const requestBookingSchema = z.object({
  locationId: z.string().uuid(),
  category: z.enum(BOOKING_CATEGORIES),
  customCategory: z.string().max(100).optional(),
  eventDate: z.string().regex(dateRegex, "Use YYYY-MM-DD"),
  startTime: z.string().regex(timeRegex, "Use HH:MM"),
  durationHours: z.number().positive().max(24),
  guestsAdults: z.number().int().min(0).default(0),
  guestsChildren: z.number().int().min(0).default(0),
  packageId: z.string().uuid().optional(),
  notes: z.string().optional(),
});
export type RequestBookingDTO = z.infer<typeof requestBookingSchema>;

export const createRoomSchema = z.object({
  locationId: z.string().uuid().optional(),
  name: z.string().min(1).max(100),
  capacity: z.number().int().positive(),
});
export type CreateRoomDTO = z.infer<typeof createRoomSchema>;

export const updateRoomSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  capacity: z.number().int().positive().optional(),
  status: z.enum(["active", "inactive"]).optional(),
});
// Add to src/dto/booking.dto.ts, alongside recordBookingPaymen

// Same shape and same reasoning as editPaymentModeSchema in
// cardReset.dto.ts - lowercase here since BookingPayment.tender uses
// lowercase ("cash"/"card"/"upi") where WalletTransaction.paymentMode
// uses uppercase. No MIXED/split equivalent exists on booking
// payments at all, so there's nothing to exclude here the way the
// card version excludes editing into MIXED.
export type UpdateRoomDTO = z.infer<typeof updateRoomSchema>;
// NEW (Phase 1) - undo (part of) a payment. A refund row is added; nothing is
// deleted. Manager / owner only (see the router).
export const refundBookingPaymentSchema = z.object({
  amount: z.number().positive().optional(), // omit = refund what is left of it
  reason: z.string().trim().min(5, "Write a reason (5+ characters)").max(250),
  clientRequestId: z.string().min(8).max(64).optional(),
});
export type RefundBookingPaymentDTO = z.infer<
  typeof refundBookingPaymentSchema
>;

export const editBookingPaymentTenderSchema = z.object({
  newTender: z.enum(["cash", "card", "upi"], {
    message: "newTender must be cash, card, or upi",
  }),
  reason: z
    .string()
    .min(1, "A reason is required when correcting a payment's tender")
    .max(500),
});
export type EditBookingPaymentTenderDTO = z.infer<
  typeof editBookingPaymentTenderSchema
>;
