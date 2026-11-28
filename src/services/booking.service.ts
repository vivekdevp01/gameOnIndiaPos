// // // // // import { Op, Transaction } from "sequelize";
// // // // // import Booking from "../db/models/booking";
// // // // // import BookingPayment from "../db/models/bookingPayment";
// // // // // import Party from "../db/models/party";
// // // // // import PartyRoom from "../db/models/partyRoom";
// // // // // import Customer from "../db/models/customer";
// // // // // import Package from "../db/models/package";
// // // // // import Employee from "../db/models/employee";
// // // // // import Location from "../db/models/location";
// // // // // import sequelize from "../db/models/sequelize";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   ConflictError,
// // // // //   ForbiddenError,
// // // // //   NotFoundError,
// // // // // } from "../utils/errors/app.error";
// // // // // import {
// // // // //   CreateBookingDTO,
// // // // //   UpdateBookingDTO,
// // // // //   RecordBookingPaymentDTO,
// // // // //   EditBookingPaymentTenderDTO,
// // // // //   ListBookingsDTO,
// // // // //   RequestBookingDTO,
// // // // //   CreateRoomDTO,
// // // // //   UpdateRoomDTO,
// // // // // } from "../dto/booking.dto";
// // // // // import expoPushService from "./expoPush.service";
// // // // // // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // // // // // (see the comment inside listBookings).
// // // // // import { istTodayISO } from "../utils/date.util";

// // // // // interface CreatorContext {
// // // // //   tenantId: string;
// // // // //   userId: string;
// // // // //   role: string;
// // // // //   locationIds: string[];
// // // // // }

// // // // // // A customer's own auth context, distinct from staff CreatorContext -
// // // // // // used only by requestBooking, the app-side entry point.
// // // // // interface CustomerContext {
// // // // //   tenantId: string;
// // // // //   customerId: string;
// // // // // }

// // // // // const BOOKING_INCLUDES = [
// // // // //   {
// // // // //     model: Customer,
// // // // //     attributes: ["id", "name", "phone", "email"],
// // // // //   },
// // // // //   { model: Package, attributes: ["id", "name", "type"] },
// // // // //   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
// // // // //   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
// // // // //   { model: Location, attributes: ["id", "name", "address"] },
// // // // // ];

// // // // // class BookingService {
// // // // //   // Same pattern as every other service in this codebase.
// // // // //   private async assertLocationAllowed(
// // // // //     creator: CreatorContext,
// // // // //     locationId: string,
// // // // //   ) {
// // // // //     if (
// // // // //       creator.role !== "tenant_super_admin" &&
// // // // //       !creator.locationIds.includes(locationId)
// // // // //     ) {
// // // // //       throw new ForbiddenError(
// // // // //         "You can only manage bookings at your own branch",
// // // // //       );
// // // // //     }
// // // // //   }

// // // // //   // Sums the payment trail rather than trusting a stored total - the
// // // // //   // same reasoning as every other money figure in this system:
// // // // //   // reconstructable from source records, never a number that can
// // // // //   // silently drift from what actually happened.
// // // // //   private async computePaymentSummary(
// // // // //     bookingId: string,
// // // // //     price: string,
// // // // //     transaction?: Transaction,
// // // // //   ) {
// // // // //     const payments = await BookingPayment.findAll({
// // // // //       where: { bookingId },
// // // // //       order: [["createdAt", "ASC"]],
// // // // //       transaction,
// // // // //     });
// // // // //     const amountPaid = payments.reduce(
// // // // //       (sum, p) => sum + parseFloat(p.amount),
// // // // //       0,
// // // // //     );
// // // // //     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
// // // // //     return {
// // // // //       payments,
// // // // //       amountPaid: amountPaid.toFixed(2),
// // // // //       balanceDue: balanceDue.toFixed(2),
// // // // //     };
// // // // //   }

// // // // //   private async attachPaymentSummary(booking: Booking) {
// // // // //     const { payments, amountPaid, balanceDue } =
// // // // //       await this.computePaymentSummary(booking.id, booking.price);
// // // // //     const plain = booking.toJSON() as any;
// // // // //     plain.payments = payments;
// // // // //     plain.amountPaid = amountPaid;
// // // // //     plain.balanceDue = balanceDue;
// // // // //     return plain;
// // // // //   }

// // // // //   // Point-in-time copy of what this package promises, captured the
// // // // //   // moment it's attached to a booking. See the migration's comment on
// // // // //   // package_snapshot for why this isn't just a live join - an old
// // // // //   // booking's confirmation must keep showing what was actually
// // // // //   // promised, even if the package is later renamed, repriced, or
// // // // //   // deactivated.
// // // // //   // private buildPackageSnapshot(pkg: Package) {
// // // // //   //   return {
// // // // //   //     id: pkg.id,
// // // // //   //     name: pkg.name,
// // // // //   //     type: pkg.type,
// // // // //   //     basePrice: pkg.basePrice,
// // // // //   //     bonusValue: pkg.bonusValue,
// // // // //   //     guestCount: pkg.guestCount,
// // // // //   //     durationHours: pkg.durationHours,
// // // // //   //   };
// // // // //   // }
// // // // //   private buildPackageSnapshot(pkg: Package) {
// // // // //     return {
// // // // //       id: pkg.id,
// // // // //       name: pkg.name,
// // // // //       type: pkg.type,
// // // // //       pricingType: pkg.pricingType,
// // // // //       basePrice: pkg.basePrice,
// // // // //       bonusValue: pkg.bonusValue,
// // // // //       guestCount: pkg.guestCount,
// // // // //       durationHours: pkg.durationHours,
// // // // //     };
// // // // //   }

// // // // //   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
// // // // //     const locationId =
// // // // //       creator.role === "tenant_super_admin"
// // // // //         ? data.locationId
// // // // //         : creator.locationIds[0];
// // // // //     if (!locationId) {
// // // // //       throw new BadRequestError("locationId is required");
// // // // //     }
// // // // //     await this.assertLocationAllowed(creator, locationId);

// // // // //     // Exactly one of these is set - the schema's refine() already
// // // // //     // guarantees that, this just resolves which path applies. A guest
// // // // //     // booking never touches the Customer table at all - no card, no
// // // // //     // profile, nothing searchable later, exactly as asked.
// // // // //     if (data.customerId) {
// // // // //       const customer = await Customer.findOne({
// // // // //         where: {
// // // // //           id: data.customerId,
// // // // //           tenantId: creator.tenantId,
// // // // //           deletedAt: null,
// // // // //         },
// // // // //       });
// // // // //       if (!customer) throw new NotFoundError("Customer not found");
// // // // //     }

// // // // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // // //     }

// // // // //     let packageSnapshot: Record<string, any> | null = null;
// // // // //     if (data.packageId) {
// // // // //       const pkg = await Package.findOne({
// // // // //         where: {
// // // // //           id: data.packageId,
// // // // //           tenantId: creator.tenantId,
// // // // //           deletedAt: null,
// // // // //         },
// // // // //       });
// // // // //       if (!pkg) throw new NotFoundError("Package not found");
// // // // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // // // //     }

// // // // //     if (data.roomId) {
// // // // //       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
// // // // //     }

// // // // //     if (data.hostId) {
// // // // //       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
// // // // //     }

// // // // //     await this.assertNoConflict(
// // // // //       creator.tenantId,
// // // // //       locationId,
// // // // //       data.eventDate,
// // // // //       data.startTime,
// // // // //       data.durationHours,
// // // // //       data.roomId,
// // // // //     );

// // // // //     // Staff typing this in directly IS the confirmation - there's no
// // // // //     // "pending review" step for a booking the store manager themselves
// // // // //     // created, unlike an online request nobody at the store has seen
// // // // //     // yet. Saves an unnecessary extra click for the common case.
// // // // //     const booking = await Booking.create({
// // // // //       tenantId: creator.tenantId,
// // // // //       locationId,
// // // // //       customerId: data.customerId || null,
// // // // //       guestName: data.guestName?.trim() || null,
// // // // //       guestPhone: data.guestPhone?.trim() || null,
// // // // //       category: data.category,
// // // // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // // // //       eventDate: data.eventDate,
// // // // //       startTime: data.startTime,
// // // // //       durationHours: String(data.durationHours),
// // // // //       guestsAdults: data.guestsAdults ?? 0,
// // // // //       guestsChildren: data.guestsChildren ?? 0,
// // // // //       packageId: data.packageId || null,
// // // // //       packageSnapshot,
// // // // //       price: String(data.price),
// // // // //       roomId: data.roomId || null,
// // // // //       hostId: data.hostId || null,
// // // // //       status: "confirmed",
// // // // //       source: "in_store",
// // // // //       notes: data.notes || null,
// // // // //       createdByUserId: creator.userId,
// // // // //       confirmedBy: creator.userId,
// // // // //       confirmedAt: new Date(),
// // // // //     } as any);

// // // // //     return this.getBookingById(creator, booking.id);
// // // // //   }

// // // // //   // The app-side entry point. Distinct from createBooking: a customer
// // // // //   // never sets price/room/host, and lands as "requested" so a store
// // // // //   // manager reviews and confirms it (createBooking's staff-typed-it-in
// // // // //   // shortcut doesn't apply here - nobody at the store has seen this
// // // // //   // yet). Not wired to a route yet - ready the moment the customer-app
// // // // //   // auth middleware exists, no schema or logic changes needed.
// // // // //   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // // // //   //   const location = await Location.findOne({
// // // // //   //     where: { id: data.locationId, tenantId: customer.tenantId },
// // // // //   //   });
// // // // //   //   if (!location) throw new NotFoundError("Branch not found");

// // // // //   //   if (data.category === "other" && !data.customCategory?.trim()) {
// // // // //   //     throw new BadRequestError('Enter a category name when using "Other"');
// // // // //   //   }

// // // // //   //   // let price = "0";
// // // // //   //   // let packageSnapshot: Record<string, any> | null = null;
// // // // //   //   // if (data.packageId) {
// // // // //   //   //   const pkg = await Package.findOne({
// // // // //   //   //     where: {
// // // // //   //   //       id: data.packageId,
// // // // //   //   //       tenantId: customer.tenantId,
// // // // //   //   //       deletedAt: null,
// // // // //   //   //     },
// // // // //   //   //   });
// // // // //   //   //   if (!pkg) throw new NotFoundError("Package not found");
// // // // //   //   //   price = pkg.basePrice;
// // // // //   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // // // //   //   // }
// // // // //   //   let price = "0";
// // // // //   //   let packageSnapshot: Record<string, any> | null = null;
// // // // //   //   if (data.packageId) {
// // // // //   //     const pkg = await Package.findOne({
// // // // //   //       where: {
// // // // //   //         id: data.packageId,
// // // // //   //         tenantId: customer.tenantId,
// // // // //   //         deletedAt: null,
// // // // //   //       },
// // // // //   //     });
// // // // //   //     if (!pkg) throw new NotFoundError("Package not found");
// // // // //   //     // FIXED - this used to just take pkg.basePrice as-is, so every
// // // // //   //     // online request stored the flat per-child rate (e.g. "700")
// // // // //   //     // as if it were the whole booking's price, regardless of how
// // // // //   //     // many children were entered. Only children are billed - see
// // // // //   //     // the same rule enforced client-side in party-request.tsx.
// // // // //   //     const childCount = data.guestsChildren ?? 0;
// // // // //   //     price =
// // // // //   //       pkg.pricingType === "per_head"
// // // // //   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // // // //   //         : pkg.basePrice;
// // // // //   //     packageSnapshot = this.buildPackageSnapshot(pkg);
// // // // //   //   }

// // // // //   //   const booking = await Booking.create({
// // // // //   //     tenantId: customer.tenantId,
// // // // //   //     locationId: data.locationId,
// // // // //   //     customerId: customer.customerId,
// // // // //   //     category: data.category,
// // // // //   //     customCategory: data.category === "other" ? data.customCategory! : null,
// // // // //   //     eventDate: data.eventDate,
// // // // //   //     startTime: data.startTime,
// // // // //   //     durationHours: String(data.durationHours),
// // // // //   //     guestsAdults: data.guestsAdults ?? 0,
// // // // //   //     guestsChildren: data.guestsChildren ?? 0,
// // // // //   //     packageId: data.packageId || null,
// // // // //   //     packageSnapshot,
// // // // //   //     price,
// // // // //   //     status: "requested",
// // // // //   //     source: "online",
// // // // //   //     notes: data.notes || null,
// // // // //   //   } as any);

// // // // //   //   return booking;
// // // // //   // }
// // // // //   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // // // //     const location = await Location.findOne({
// // // // //       where: { id: data.locationId, tenantId: customer.tenantId },
// // // // //     });
// // // // //     if (!location) throw new NotFoundError("Branch not found");

// // // // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // // //     }

// // // // //     // let price = "0";
// // // // //     // let packageSnapshot: Record<string, any> | null = null;
// // // // //     // if (data.packageId) {
// // // // //     //   const pkg = await Package.findOne({
// // // // //     //     where: {
// // // // //     //       id: data.packageId,
// // // // //     //       tenantId: customer.tenantId,
// // // // //     //       deletedAt: null,
// // // // //     //     },
// // // // //     //   });
// // // // //     //   if (!pkg) throw new NotFoundError("Package not found");
// // // // //     //   price = pkg.basePrice;
// // // // //     //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // // // //     // }
// // // // //     let price = "0";
// // // // //     let packageSnapshot: Record<string, any> | null = null;
// // // // //     if (data.packageId) {
// // // // //       const pkg = await Package.findOne({
// // // // //         where: {
// // // // //           id: data.packageId,
// // // // //           tenantId: customer.tenantId,
// // // // //           deletedAt: null,
// // // // //         },
// // // // //       });
// // // // //       if (!pkg) throw new NotFoundError("Package not found");
// // // // //       // FIXED - this used to just take pkg.basePrice as-is, so every
// // // // //       // online request stored the flat per-child rate (e.g. "700")
// // // // //       // as if it were the whole booking's price, regardless of how
// // // // //       // many children were entered. Only children are billed - see
// // // // //       // the same rule enforced client-side in party-request.tsx.
// // // // //       const childCount = data.guestsChildren ?? 0;
// // // // //       price =
// // // // //         pkg.pricingType === "per_head"
// // // // //           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // // // //           : pkg.basePrice;
// // // // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // // // //     }

// // // // //     // NEW - stops a customer from raising a second request for the
// // // // //     // same event date while an earlier one is still live. "Live"
// // // // //     // means anything except cancelled - a confirmed booking and a
// // // // //     // still-pending request for that date both count, since either
// // // // //     // way there's already a real request on file for that day.
// // // // //     const existingForDate = await Booking.findOne({
// // // // //       where: {
// // // // //         tenantId: customer.tenantId,
// // // // //         customerId: customer.customerId,
// // // // //         eventDate: data.eventDate,
// // // // //         status: { [Op.notIn]: ["cancelled"] },
// // // // //       },
// // // // //     });
// // // // //     if (existingForDate) {
// // // // //       throw new ConflictError(
// // // // //         "You've already submitted a request for this date - check My Bookings for its status.",
// // // // //       );
// // // // //     }

// // // // //     const booking = await Booking.create({
// // // // //       tenantId: customer.tenantId,
// // // // //       locationId: data.locationId,
// // // // //       customerId: customer.customerId,
// // // // //       category: data.category,
// // // // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // // // //       eventDate: data.eventDate,
// // // // //       startTime: data.startTime,
// // // // //       durationHours: String(data.durationHours),
// // // // //       guestsAdults: data.guestsAdults ?? 0,
// // // // //       guestsChildren: data.guestsChildren ?? 0,
// // // // //       packageId: data.packageId || null,
// // // // //       packageSnapshot,
// // // // //       price,
// // // // //       status: "requested",
// // // // //       source: "online",
// // // // //       notes: data.notes || null,
// // // // //     } as any);

// // // // //     return booking;
// // // // //   }
// // // // //   // Customer-facing: every booking they've ever requested, any status -
// // // // //   // so they can track a request from "requested" through to "confirmed",
// // // // //   // or see past parties. Same BOOKING_INCLUDES as the staff view.
// // // // //   async getMyBookings(customer: CustomerContext) {
// // // // //     const bookings = await Booking.findAll({
// // // // //       where: { tenantId: customer.tenantId, customerId: customer.customerId },
// // // // //       include: BOOKING_INCLUDES,
// // // // //       order: [
// // // // //         ["eventDate", "DESC"],
// // // // //         ["startTime", "DESC"],
// // // // //       ],
// // // // //     });
// // // // //     return bookings;
// // // // //   }

// // // // //   async updateBooking(
// // // // //     creator: CreatorContext,
// // // // //     bookingId: string,
// // // // //     data: UpdateBookingDTO,
// // // // //   ) {
// // // // //     const booking = await this.findAccessible(creator, bookingId);

// // // // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // // // //       throw new BadRequestError(
// // // // //         `Can't edit a booking that's already ${booking.status}`,
// // // // //       );
// // // // //     }

// // // // //     const nextCategory = data.category ?? booking.category;
// // // // //     const nextCustomCategory =
// // // // //       data.customCategory !== undefined
// // // // //         ? data.customCategory
// // // // //         : booking.customCategory;
// // // // //     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
// // // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // // //     }

// // // // //     if (data.roomId) {
// // // // //       await this.assertRoomAvailable(
// // // // //         creator.tenantId,
// // // // //         booking.locationId,
// // // // //         data.roomId,
// // // // //       );
// // // // //     }
// // // // //     if (data.hostId) {
// // // // //       await this.assertHostValid(
// // // // //         creator.tenantId,
// // // // //         booking.locationId,
// // // // //         data.hostId,
// // // // //       );
// // // // //     }

// // // // //     // Only worth re-checking when the actual scheduling inputs
// // // // //     // change - editing notes or guest counts can't create a new
// // // // //     // conflict, and re-running this on every edit would be wasted
// // // // //     // work for the common case.
// // // // //     const nextEventDate = data.eventDate ?? booking.eventDate;
// // // // //     const nextStartTime = data.startTime ?? booking.startTime;
// // // // //     const nextDurationHours =
// // // // //       data.durationHours ?? Number(booking.durationHours);
// // // // //     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
// // // // //     const schedulingChanged =
// // // // //       data.eventDate !== undefined ||
// // // // //       data.startTime !== undefined ||
// // // // //       data.durationHours !== undefined ||
// // // // //       data.roomId !== undefined;
// // // // //     if (schedulingChanged) {
// // // // //       await this.assertNoConflict(
// // // // //         creator.tenantId,
// // // // //         booking.locationId,
// // // // //         nextEventDate,
// // // // //         nextStartTime,
// // // // //         nextDurationHours,
// // // // //         nextRoomId,
// // // // //         booking.id,
// // // // //       );
// // // // //     }

// // // // //     // Changing which package is attached means the snapshot has to
// // // // //     // change with it - otherwise the confirmation would keep showing
// // // // //     // whatever the OLD package promised. Explicitly clearing the
// // // // //     // package (packageId: null) clears the snapshot too, rather than
// // // // //     // leaving a snapshot with nothing to point at.
// // // // //     let packageSnapshot = booking.packageSnapshot;
// // // // //     if (data.packageId !== undefined) {
// // // // //       if (data.packageId === null) {
// // // // //         packageSnapshot = null;
// // // // //       } else {
// // // // //         const pkg = await Package.findOne({
// // // // //           where: {
// // // // //             id: data.packageId,
// // // // //             tenantId: creator.tenantId,
// // // // //             deletedAt: null,
// // // // //           },
// // // // //         });
// // // // //         if (!pkg) throw new NotFoundError("Package not found");
// // // // //         packageSnapshot = this.buildPackageSnapshot(pkg);
// // // // //       }
// // // // //     }

// // // // //     await booking.update({
// // // // //       category: nextCategory,
// // // // //       customCategory: nextCategory === "other" ? nextCustomCategory : null,
// // // // //       guestName:
// // // // //         data.guestName !== undefined
// // // // //           ? data.guestName.trim()
// // // // //           : booking.guestName,
// // // // //       guestPhone:
// // // // //         data.guestPhone !== undefined
// // // // //           ? data.guestPhone.trim()
// // // // //           : booking.guestPhone,
// // // // //       eventDate: nextEventDate,
// // // // //       startTime: nextStartTime,
// // // // //       durationHours: String(nextDurationHours),
// // // // //       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
// // // // //       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
// // // // //       packageId:
// // // // //         data.packageId !== undefined ? data.packageId : booking.packageId,
// // // // //       packageSnapshot,
// // // // //       price: data.price != null ? String(data.price) : booking.price,
// // // // //       roomId: nextRoomId,
// // // // //       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
// // // // //       notes: data.notes !== undefined ? data.notes : booking.notes,
// // // // //     });

// // // // //     return this.getBookingById(creator, booking.id);
// // // // //   }

// // // // //   // Specifically for reviewing an online request - staff-created
// // // // //   // bookings are already confirmed at creation, so this mainly
// // // // //   // matters for the app-side flow once it exists.
// // // // //   // async confirmBooking(creator: CreatorContext, bookingId: string) {
// // // // //   //   const booking = await this.findAccessible(creator, bookingId);
// // // // //   //   if (booking.status !== "requested") {
// // // // //   //     throw new BadRequestError(
// // // // //   //       `Can't confirm a booking that's already ${booking.status}`,
// // // // //   //     );
// // // // //   //   }
// // // // //   //   // A requested booking (from the future app-side flow, or one left
// // // // //   //   // pending) might now conflict with something confirmed since it
// // // // //   //   // was made - worth catching at the moment it becomes a real
// // // // //   //   // commitment, same as createBooking's auto-confirm already does.
// // // // //   //   await this.assertNoConflict(
// // // // //   //     creator.tenantId,
// // // // //   //     booking.locationId,
// // // // //   //     booking.eventDate,
// // // // //   //     booking.startTime,
// // // // //   //     Number(booking.durationHours),
// // // // //   //     booking.roomId,
// // // // //   //     booking.id,
// // // // //   //   );
// // // // //   //   await booking.update({
// // // // //   //     status: "confirmed",
// // // // //   //     confirmedBy: creator.userId,
// // // // //   //     confirmedAt: new Date(),
// // // // //   //   });
// // // // //   //   return this.getBookingById(creator, booking.id);
// // // // //   // }

// // // // //   async confirmBooking(creator: CreatorContext, bookingId: string) {
// // // // //     const booking = await this.findAccessible(creator, bookingId);
// // // // //     if (booking.status !== "requested") {
// // // // //       throw new BadRequestError(
// // // // //         `Can't confirm a booking that's already ${booking.status}`,
// // // // //       );
// // // // //     }
// // // // //     // A requested booking (from the future app-side flow, or one left
// // // // //     // pending) might now conflict with something confirmed since it
// // // // //     // was made - worth catching at the moment it becomes a real
// // // // //     // commitment, same as createBooking's auto-confirm already does.
// // // // //     await this.assertNoConflict(
// // // // //       creator.tenantId,
// // // // //       booking.locationId,
// // // // //       booking.eventDate,
// // // // //       booking.startTime,
// // // // //       Number(booking.durationHours),
// // // // //       booking.roomId,
// // // // //       booking.id,
// // // // //     );
// // // // //     await booking.update({
// // // // //       status: "confirmed",
// // // // //       confirmedBy: creator.userId,
// // // // //       confirmedAt: new Date(),
// // // // //     });

// // // // //     // NEW - push notification the moment staff confirms it, not just
// // // // //     // whenever the customer next happens to open the app. Silently
// // // // //     // does nothing if the customer never granted push permission.
// // // // //     if (booking.customerId) {
// // // // //       const customer = await Customer.findOne({
// // // // //         where: { id: booking.customerId },
// // // // //       });
// // // // //       if (customer?.pushToken) {
// // // // //         await expoPushService.send({
// // // // //           to: customer.pushToken,
// // // // //           title: "Your booking is confirmed! 🎉",
// // // // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
// // // // //           data: { type: "booking_confirmed", bookingId: booking.id },
// // // // //         });
// // // // //       }
// // // // //     }

// // // // //     return this.getBookingById(creator, booking.id);
// // // // //   }
// // // // //   async completeBooking(creator: CreatorContext, bookingId: string) {
// // // // //     const booking = await this.findAccessible(creator, bookingId);
// // // // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // // // //       throw new BadRequestError(`This booking is already ${booking.status}`);
// // // // //     }
// // // // //     await booking.update({ status: "completed" });
// // // // //     return this.getBookingById(creator, booking.id);
// // // // //   }

// // // // //   // async cancelBooking(
// // // // //   //   creator: CreatorContext,
// // // // //   //   bookingId: string,
// // // // //   //   reason: string,
// // // // //   // ) {
// // // // //   //   if (!reason?.trim()) {
// // // // //   //     throw new BadRequestError(
// // // // //   //       "A reason is required before cancelling a booking",
// // // // //   //     );
// // // // //   //   }
// // // // //   //   const booking = await this.findAccessible(creator, bookingId);
// // // // //   //   if (booking.status === "cancelled") {
// // // // //   //     throw new BadRequestError("This booking is already cancelled");
// // // // //   //   }
// // // // //   //   await booking.update({
// // // // //   //     status: "cancelled",
// // // // //   //     cancelledBy: creator.userId,
// // // // //   //     cancelledAt: new Date(),
// // // // //   //     cancelledReason: reason.trim(),
// // // // //   //   });
// // // // //   //   return this.getBookingById(creator, booking.id);
// // // // //   // }
// // // // //   async cancelBooking(
// // // // //     creator: CreatorContext,
// // // // //     bookingId: string,
// // // // //     reason: string,
// // // // //   ) {
// // // // //     if (!reason?.trim()) {
// // // // //       throw new BadRequestError(
// // // // //         "A reason is required before cancelling a booking",
// // // // //       );
// // // // //     }
// // // // //     const booking = await this.findAccessible(creator, bookingId);
// // // // //     if (booking.status === "cancelled") {
// // // // //       throw new BadRequestError("This booking is already cancelled");
// // // // //     }
// // // // //     await booking.update({
// // // // //       status: "cancelled",
// // // // //       cancelledBy: creator.userId,
// // // // //       cancelledAt: new Date(),
// // // // //       cancelledReason: reason.trim(),
// // // // //     });

// // // // //     // NEW - lets the customer know their booking was cancelled and
// // // // //     // why, rather than only finding out if they happen to open the
// // // // //     // app and check later.
// // // // //     if (booking.customerId) {
// // // // //       const customer = await Customer.findOne({
// // // // //         where: { id: booking.customerId },
// // // // //       });
// // // // //       if (customer?.pushToken) {
// // // // //         await expoPushService.send({
// // // // //           to: customer.pushToken,
// // // // //           title: "Your booking was cancelled",
// // // // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
// // // // //           data: { type: "booking_cancelled", bookingId: booking.id },
// // // // //         });
// // // // //       }
// // // // //     }

// // // // //     return this.getBookingById(creator, booking.id);
// // // // //   }
// // // // //   async recordPayment(
// // // // //     creator: CreatorContext,
// // // // //     bookingId: string,
// // // // //     data: RecordBookingPaymentDTO,
// // // // //   ) {
// // // // //     const booking = await this.findAccessible(creator, bookingId);
// // // // //     if (booking.status === "cancelled") {
// // // // //       throw new BadRequestError(
// // // // //         "Can't record a payment against a cancelled booking",
// // // // //       );
// // // // //     }

// // // // //     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
// // // // //     // than what was actually due (and there are no refunds to fix it later).
// // // // //     //  * a settled party's bill is locked - nothing more can be collected;
// // // // //     //  * when the booking has a price, a payment can't exceed the balance.
// // // // //     // A booking with price 0 ("amount to be decided later") still accepts an
// // // // //     // advance, exactly as before.
// // // // //     const linkedParty = await Party.findOne({
// // // // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // // // //       attributes: ["id", "settledAt", "status"],
// // // // //     });
// // // // //     if (linkedParty?.settledAt) {
// // // // //       throw new BadRequestError(
// // // // //         "This party is settled and its bill is locked - no more payments can be recorded",
// // // // //       );
// // // // //     }
// // // // //     const bookingPrice = Number(booking.price || 0);
// // // // //     if (bookingPrice > 0) {
// // // // //       const existing = await BookingPayment.findAll({
// // // // //         where: { tenantId: creator.tenantId, bookingId: booking.id },
// // // // //         attributes: ["amount"],
// // // // //       });
// // // // //       const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
// // // // //       const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
// // // // //       if (Number(data.amount) > due + 0.005) {
// // // // //         throw new BadRequestError(
// // // // //           due > 0
// // // // //             ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
// // // // //             : "This booking is already fully paid - nothing more is due",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     await sequelize.transaction(async (transaction: Transaction) => {
// // // // //       await BookingPayment.create(
// // // // //         {
// // // // //           tenantId: creator.tenantId,
// // // // //           bookingId: booking.id,
// // // // //           amount: String(data.amount),
// // // // //           tender: data.tender,
// // // // //           notes: data.notes || null,
// // // // //           recordedBy: creator.userId,
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );
// // // // //     });

// // // // //     return this.getBookingById(creator, booking.id);
// // // // //   }

// // // // //   // Corrects a mistaken tender after the fact - advance genuinely
// // // // //   // taken via UPI, recorded as cash in the rush of a busy counter.
// // // // //   // The payment itself (amount, which booking it belongs to) is
// // // // //   // untouched - only the tender is corrected, with a reason on file
// // // // //   // and the original value preserved for audit. originalTender is
// // // // //   // only ever set on the FIRST edit, so a payment corrected twice
// // // // //   // still shows what it truly started as.
// // // // //   async editPaymentTender(
// // // // //     creator: CreatorContext,
// // // // //     bookingId: string,
// // // // //     paymentId: string,
// // // // //     data: EditBookingPaymentTenderDTO,
// // // // //   ) {
// // // // //     const booking = await this.findAccessible(creator, bookingId);

// // // // //     const payment = await BookingPayment.findOne({
// // // // //       where: {
// // // // //         id: paymentId,
// // // // //         bookingId: booking.id,
// // // // //         tenantId: creator.tenantId,
// // // // //       },
// // // // //     });
// // // // //     if (!payment) {
// // // // //       throw new NotFoundError("Payment not found on this booking");
// // // // //     }
// // // // //     if (payment.tender === data.newTender) {
// // // // //       throw new BadRequestError(
// // // // //         `This payment is already recorded as ${data.newTender}`,
// // // // //       );
// // // // //     }

// // // // //     await payment.update({
// // // // //       originalTender: payment.originalTender ?? payment.tender,
// // // // //       tender: data.newTender,
// // // // //       tenderEditedBy: creator.userId,
// // // // //       tenderEditedAt: new Date(),
// // // // //       tenderEditReason: data.reason,
// // // // //     } as any);

// // // // //     return this.getBookingById(creator, booking.id);
// // // // //   }

// // // // //   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
// // // // //     const where: any = { tenantId: creator.tenantId };

// // // // //     if (creator.role === "tenant_super_admin") {
// // // // //       if (filters.locationId) where.locationId = filters.locationId;
// // // // //     } else {
// // // // //       where.locationId = { [Op.in]: creator.locationIds };
// // // // //     }

// // // // //     // NEW - auto-expiry for stale "requested" bookings. A booking that
// // // // //     // was only ever "requested" (never confirmed) and whose eventDate
// // // // //     // has already passed has no reason to keep showing as "Pending"
// // // // //     // forever - the event date it was requested for is gone, there's
// // // // //     // nothing left to accept. There's no cron/scheduled job anywhere
// // // // //     // in this app, so rather than add one, this runs as a side effect
// // // // //     // of every listBookings call: any "requested" row in the same
// // // // //     // tenant/location scope this caller can already see, with
// // // // //     // eventDate before today (IST), is flipped to "cancelled" right
// // // // //     // here, before the SELECT below runs - so the caller always gets
// // // // //     // fresh, already-corrected statuses, same call, no separate step.
// // // // //     // This is the ONLY automatic status transition in the whole
// // // // //     // booking flow - "confirmed" bookings never auto-change; completing
// // // // //     // or cancelling those is still always an explicit admin action via
// // // // //     // PATCH /:id/complete or /:id/cancel.
// // // // //     await Booking.update(
// // // // //       { status: "cancelled" },
// // // // //       {
// // // // //         where: {
// // // // //           ...where,
// // // // //           status: "requested",
// // // // //           eventDate: { [Op.lt]: istTodayISO() },
// // // // //         },
// // // // //       },
// // // // //     );

// // // // //     if (filters.status) where.status = filters.status;
// // // // //     if (filters.customerId) where.customerId = filters.customerId;

// // // // //     if (filters.startDate && filters.endDate) {
// // // // //       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
// // // // //     } else if (filters.startDate) {
// // // // //       where.eventDate = { [Op.gte]: filters.startDate };
// // // // //     } else if (filters.endDate) {
// // // // //       where.eventDate = { [Op.lte]: filters.endDate };
// // // // //     }

// // // // //     const bookings = await Booking.findAll({
// // // // //       where,
// // // // //       include: BOOKING_INCLUDES,
// // // // //       // NEW - when a caller caps the result with `limit`, order by
// // // // //       // most-recently-submitted first instead of by event date. The
// // // // //       // one caller that uses `limit` (the dashboard's "New Party
// // // // //       // Requests" widget) wants the latest requests, not whichever
// // // // //       // ones happen to have the earliest event date - ordering by
// // // // //       // eventDate could otherwise push a just-submitted request out
// // // // //       // of the capped result behind older requests for closer dates.
// // // // //       order: filters.limit
// // // // //         ? [["createdAt", "DESC"]]
// // // // //         : [
// // // // //             ["eventDate", "ASC"],
// // // // //             ["startTime", "ASC"],
// // // // //           ],
// // // // //       ...(filters.limit ? { limit: filters.limit } : {}),
// // // // //     });

// // // // //     // N+1 on payment sums is fine here - a calendar month's worth of
// // // // //     // bookings is a small, bounded list, not an unbounded table scan,
// // // // //     // and when a limit is used it's bounded by that instead.
// // // // //     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
// // // // //   }

// // // // //   async getBookingById(creator: CreatorContext, bookingId: string) {
// // // // //     const booking = await this.findAccessible(creator, bookingId, true);
// // // // //     return this.attachPaymentSummary(booking);
// // // // //   }

// // // // //   private async findAccessible(
// // // // //     creator: CreatorContext,
// // // // //     bookingId: string,
// // // // //     withIncludes = false,
// // // // //   ) {
// // // // //     const booking = await Booking.findOne({
// // // // //       where: { id: bookingId, tenantId: creator.tenantId },
// // // // //       include: withIncludes ? BOOKING_INCLUDES : undefined,
// // // // //     });
// // // // //     if (!booking) throw new NotFoundError("Booking not found");
// // // // //     await this.assertLocationAllowed(creator, booking.locationId);

// // // // //     // NEW - the same auto-expiry listBookings does for a whole list,
// // // // //     // applied here too for a SINGLE booking fetched directly by id
// // // // //     // (BookingDetailModal, or any of confirmBooking/updateBooking/
// // // // //     // completeBooking/cancelBooking/recordPayment below, which all
// // // // //     // start by calling this). Without this, a booking opened straight
// // // // //     // by id (a deep link, or clicking it before any list ever
// // // // //     // reloaded it) could still show stale as "requested" even past
// // // // //     // its event date - and worse, confirmBooking would have let staff
// // // // //     // "confirm" a request for a date that's already gone. Flipping it
// // // // //     // here first means every path into a single booking sees the
// // // // //     // same corrected status as the list does, and confirmBooking's
// // // // //     // own `status !== "requested"` check now correctly rejects it
// // // // //     // with "already cancelled" instead of allowing a stale confirm.
// // // // //     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
// // // // //       await booking.update({ status: "cancelled" });
// // // // //     }

// // // // //     return booking;
// // // // //   }

// // // // //   private async assertRoomAvailable(
// // // // //     tenantId: string,
// // // // //     locationId: string,
// // // // //     roomId: string,
// // // // //   ) {
// // // // //     const room = await PartyRoom.findOne({
// // // // //       where: { id: roomId, tenantId, locationId, status: "active" },
// // // // //     });
// // // // //     if (!room) {
// // // // //       throw new BadRequestError("That room isn't available at this branch");
// // // // //     }
// // // // //   }

// // // // //   private async assertHostValid(
// // // // //     tenantId: string,
// // // // //     locationId: string,
// // // // //     hostId: string,
// // // // //   ) {
// // // // //     const host = await Employee.findOne({
// // // // //       where: { id: hostId, tenantId, locationId, status: "active" },
// // // // //     });
// // // // //     if (!host) {
// // // // //       throw new BadRequestError("That employee isn't available at this branch");
// // // // //     }
// // // // //   }

// // // // //   private timeToMinutes(t: string): number {
// // // // //     const [h, m] = t.split(":").map(Number);
// // // // //     return h * 60 + m;
// // // // //   }

// // // // //   // The actual fix for "how can two bookings exist at the same time
// // // // //   // in the same store" - checked on both create and update, since
// // // // //   // changing a time or room on an existing booking can create a new
// // // // //   // conflict just as easily as making a fresh one can. Two bookings
// // // // //   // whose times overlap are only allowed to coexist when BOTH have a
// // // // //   // different, explicitly assigned room - proof they're genuinely in
// // // // //   // separate physical spaces. Anything else (same room, or either one
// // // // //   // missing a room) is treated as a conflict, since there's no way to
// // // // //   // be sure they're not competing for the same space.
// // // // //   private async assertNoConflict(
// // // // //     tenantId: string,
// // // // //     locationId: string,
// // // // //     eventDate: string,
// // // // //     startTime: string,
// // // // //     durationHours: number,
// // // // //     roomId: string | null | undefined,
// // // // //     excludeBookingId?: string,
// // // // //   ) {
// // // // //     const newStart = this.timeToMinutes(startTime);
// // // // //     const newEnd = newStart + Math.round(durationHours * 60);

// // // // //     const where: any = {
// // // // //       tenantId,
// // // // //       locationId,
// // // // //       eventDate,
// // // // //       status: { [Op.notIn]: ["cancelled", "completed"] },
// // // // //     };
// // // // //     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

// // // // //     const sameDayBookings = await Booking.findAll({ where });

// // // // //     for (const existing of sameDayBookings) {
// // // // //       const existingStart = this.timeToMinutes(existing.startTime);
// // // // //       const existingEnd =
// // // // //         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
// // // // //       const overlaps = newStart < existingEnd && existingStart < newEnd;
// // // // //       if (!overlaps) continue;

// // // // //       const differentAssignedRooms =
// // // // //         roomId && existing.roomId && roomId !== existing.roomId;
// // // // //       if (differentAssignedRooms) continue;

// // // // //       throw new ConflictError(
// // // // //         `This overlaps with an existing ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h)` +
// // // // //           (existing.roomId
// // // // //             ? ""
// // // // //             : " - assign different rooms to both bookings to allow them to run at the same time"),
// // // // //       );
// // // // //     }
// // // // //   }

// // // // //   // --- Party rooms ---

// // // // //   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
// // // // //     const locationId =
// // // // //       creator.role === "tenant_super_admin"
// // // // //         ? data.locationId
// // // // //         : creator.locationIds[0];
// // // // //     if (!locationId) throw new BadRequestError("locationId is required");
// // // // //     await this.assertLocationAllowed(creator, locationId);

// // // // //     return PartyRoom.create({
// // // // //       tenantId: creator.tenantId,
// // // // //       locationId,
// // // // //       name: data.name,
// // // // //       capacity: data.capacity,
// // // // //     } as any);
// // // // //   }

// // // // //   async updateRoom(
// // // // //     creator: CreatorContext,
// // // // //     roomId: string,
// // // // //     data: UpdateRoomDTO,
// // // // //   ) {
// // // // //     const room = await PartyRoom.findOne({
// // // // //       where: { id: roomId, tenantId: creator.tenantId },
// // // // //     });
// // // // //     if (!room) throw new NotFoundError("Room not found");
// // // // //     await this.assertLocationAllowed(creator, room.locationId);

// // // // //     await room.update({
// // // // //       name: data.name ?? room.name,
// // // // //       capacity: data.capacity ?? room.capacity,
// // // // //       status: data.status ?? room.status,
// // // // //     });
// // // // //     return room;
// // // // //   }

// // // // //   async listRooms(creator: CreatorContext, locationId?: string) {
// // // // //     const where: any = { tenantId: creator.tenantId, status: "active" };
// // // // //     if (creator.role === "tenant_super_admin") {
// // // // //       if (locationId) where.locationId = locationId;
// // // // //     } else {
// // // // //       where.locationId = { [Op.in]: creator.locationIds };
// // // // //     }
// // // // //     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
// // // // //   }
// // // // // }

// // // // // export default new BookingService();

// // // // import { Op, Transaction } from "sequelize";
// // // // import Booking from "../db/models/booking";
// // // // import BookingPayment from "../db/models/bookingPayment";
// // // // import Party from "../db/models/party";
// // // // import PartyRoom from "../db/models/partyRoom";
// // // // import Customer from "../db/models/customer";
// // // // import Package from "../db/models/package";
// // // // import Employee from "../db/models/employee";
// // // // import Location from "../db/models/location";
// // // // import sequelize from "../db/models/sequelize";
// // // // import {
// // // //   BadRequestError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // // } from "../utils/errors/app.error";
// // // // import {
// // // //   CreateBookingDTO,
// // // //   UpdateBookingDTO,
// // // //   RecordBookingPaymentDTO,
// // // //   EditBookingPaymentTenderDTO,
// // // //   ListBookingsDTO,
// // // //   RequestBookingDTO,
// // // //   CreateRoomDTO,
// // // //   UpdateRoomDTO,
// // // //   UpdateGuestsDTO,
// // // // } from "../dto/booking.dto";
// // // // import expoPushService from "./expoPush.service";
// // // // import cashDrawerService from "./cashDrawer.service";
// // // // // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // // // // (see the comment inside listBookings).
// // // // import { istTodayISO } from "../utils/date.util";

// // // // // MUST stay identical to the prefix CreatePartyModal.jsx / party.service.ts use
// // // // // for a walk-in party's behind-the-scenes booking. A walk-in is happening NOW
// // // // // in the shop, so it can never "clash" with a calendar booking or another
// // // // // walk-in - the store can run any number of parties at the same time.
// // // // export const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";
// // // // const isAutoWalkIn = (notes?: string | null) =>
// // // //   typeof notes === "string" && notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // // A customer's own auth context, distinct from staff CreatorContext -
// // // // // used only by requestBooking, the app-side entry point.
// // // // interface CustomerContext {
// // // //   tenantId: string;
// // // //   customerId: string;
// // // // }

// // // // const BOOKING_INCLUDES = [
// // // //   {
// // // //     model: Customer,
// // // //     attributes: ["id", "name", "phone", "email"],
// // // //   },
// // // //   { model: Package, attributes: ["id", "name", "type"] },
// // // //   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
// // // //   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
// // // //   { model: Location, attributes: ["id", "name", "address"] },
// // // // ];

// // // // class BookingService {
// // // //   // Same pattern as every other service in this codebase.
// // // //   private async assertLocationAllowed(
// // // //     creator: CreatorContext,
// // // //     locationId: string,
// // // //   ) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(locationId)
// // // //     ) {
// // // //       throw new ForbiddenError(
// // // //         "You can only manage bookings at your own branch",
// // // //       );
// // // //     }
// // // //   }

// // // //   // Sums the payment trail rather than trusting a stored total - the
// // // //   // same reasoning as every other money figure in this system:
// // // //   // reconstructable from source records, never a number that can
// // // //   // silently drift from what actually happened.
// // // //   private async computePaymentSummary(
// // // //     bookingId: string,
// // // //     price: string,
// // // //     transaction?: Transaction,
// // // //   ) {
// // // //     const payments = await BookingPayment.findAll({
// // // //       where: { bookingId },
// // // //       order: [["createdAt", "ASC"]],
// // // //       transaction,
// // // //     });
// // // //     const amountPaid = payments.reduce(
// // // //       (sum, p) => sum + parseFloat(p.amount),
// // // //       0,
// // // //     );
// // // //     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
// // // //     return {
// // // //       payments,
// // // //       amountPaid: amountPaid.toFixed(2),
// // // //       balanceDue: balanceDue.toFixed(2),
// // // //     };
// // // //   }

// // // //   private async attachPaymentSummary(booking: Booking) {
// // // //     const { payments, amountPaid, balanceDue } =
// // // //       await this.computePaymentSummary(booking.id, booking.price);
// // // //     const plain = booking.toJSON() as any;
// // // //     plain.payments = payments;
// // // //     plain.amountPaid = amountPaid;
// // // //     plain.balanceDue = balanceDue;
// // // //     return plain;
// // // //   }

// // // //   // Point-in-time copy of what this package promises, captured the
// // // //   // moment it's attached to a booking. See the migration's comment on
// // // //   // package_snapshot for why this isn't just a live join - an old
// // // //   // booking's confirmation must keep showing what was actually
// // // //   // promised, even if the package is later renamed, repriced, or
// // // //   // deactivated.
// // // //   // private buildPackageSnapshot(pkg: Package) {
// // // //   //   return {
// // // //   //     id: pkg.id,
// // // //   //     name: pkg.name,
// // // //   //     type: pkg.type,
// // // //   //     basePrice: pkg.basePrice,
// // // //   //     bonusValue: pkg.bonusValue,
// // // //   //     guestCount: pkg.guestCount,
// // // //   //     durationHours: pkg.durationHours,
// // // //   //   };
// // // //   // }
// // // //   private buildPackageSnapshot(pkg: Package) {
// // // //     return {
// // // //       id: pkg.id,
// // // //       name: pkg.name,
// // // //       type: pkg.type,
// // // //       pricingType: pkg.pricingType,
// // // //       basePrice: pkg.basePrice,
// // // //       bonusValue: pkg.bonusValue,
// // // //       guestCount: pkg.guestCount,
// // // //       durationHours: pkg.durationHours,
// // // //     };
// // // //   }

// // // //   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
// // // //     const locationId =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? data.locationId
// // // //         : creator.locationIds[0];
// // // //     if (!locationId) {
// // // //       throw new BadRequestError("locationId is required");
// // // //     }
// // // //     await this.assertLocationAllowed(creator, locationId);

// // // //     // Exactly one of these is set - the schema's refine() already
// // // //     // guarantees that, this just resolves which path applies. A guest
// // // //     // booking never touches the Customer table at all - no card, no
// // // //     // profile, nothing searchable later, exactly as asked.
// // // //     if (data.customerId) {
// // // //       const customer = await Customer.findOne({
// // // //         where: {
// // // //           id: data.customerId,
// // // //           tenantId: creator.tenantId,
// // // //           deletedAt: null,
// // // //         },
// // // //       });
// // // //       if (!customer) throw new NotFoundError("Customer not found");
// // // //     }

// // // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // //     }

// // // //     let packageSnapshot: Record<string, any> | null = null;
// // // //     if (data.packageId) {
// // // //       const pkg = await Package.findOne({
// // // //         where: {
// // // //           id: data.packageId,
// // // //           tenantId: creator.tenantId,
// // // //           deletedAt: null,
// // // //         },
// // // //       });
// // // //       if (!pkg) throw new NotFoundError("Package not found");
// // // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //     }

// // // //     if (data.roomId) {
// // // //       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
// // // //     }

// // // //     if (data.hostId) {
// // // //       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
// // // //     }

// // // //     if (!isAutoWalkIn(data.notes)) {
// // // //       await this.assertNoConflict(
// // // //         creator.tenantId,
// // // //         locationId,
// // // //         data.eventDate,
// // // //         data.startTime,
// // // //         data.durationHours,
// // // //         data.roomId,
// // // //         undefined,
// // // //         data.force,
// // // //       );
// // // //     }

// // // //     // Staff typing this in directly IS the confirmation - there's no
// // // //     // "pending review" step for a booking the store manager themselves
// // // //     // created, unlike an online request nobody at the store has seen
// // // //     // yet. Saves an unnecessary extra click for the common case.
// // // //     const booking = await Booking.create({
// // // //       tenantId: creator.tenantId,
// // // //       locationId,
// // // //       customerId: data.customerId || null,
// // // //       guestName: data.guestName?.trim() || null,
// // // //       guestPhone: data.guestPhone?.trim() || null,
// // // //       category: data.category,
// // // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // // //       eventDate: data.eventDate,
// // // //       startTime: data.startTime,
// // // //       durationHours: String(data.durationHours),
// // // //       guestsAdults: data.guestsAdults ?? 0,
// // // //       guestsChildren: data.guestsChildren ?? 0,
// // // //       packageId: data.packageId || null,
// // // //       packageSnapshot,
// // // //       price: String(data.price),
// // // //       roomId: data.roomId || null,
// // // //       hostId: data.hostId || null,
// // // //       status: "confirmed",
// // // //       source: "in_store",
// // // //       notes: data.notes || null,
// // // //       createdByUserId: creator.userId,
// // // //       confirmedBy: creator.userId,
// // // //       confirmedAt: new Date(),
// // // //     } as any);

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // The app-side entry point. Distinct from createBooking: a customer
// // // //   // never sets price/room/host, and lands as "requested" so a store
// // // //   // manager reviews and confirms it (createBooking's staff-typed-it-in
// // // //   // shortcut doesn't apply here - nobody at the store has seen this
// // // //   // yet). Not wired to a route yet - ready the moment the customer-app
// // // //   // auth middleware exists, no schema or logic changes needed.
// // // //   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // // //   //   const location = await Location.findOne({
// // // //   //     where: { id: data.locationId, tenantId: customer.tenantId },
// // // //   //   });
// // // //   //   if (!location) throw new NotFoundError("Branch not found");

// // // //   //   if (data.category === "other" && !data.customCategory?.trim()) {
// // // //   //     throw new BadRequestError('Enter a category name when using "Other"');
// // // //   //   }

// // // //   //   // let price = "0";
// // // //   //   // let packageSnapshot: Record<string, any> | null = null;
// // // //   //   // if (data.packageId) {
// // // //   //   //   const pkg = await Package.findOne({
// // // //   //   //     where: {
// // // //   //   //       id: data.packageId,
// // // //   //   //       tenantId: customer.tenantId,
// // // //   //   //       deletedAt: null,
// // // //   //   //     },
// // // //   //   //   });
// // // //   //   //   if (!pkg) throw new NotFoundError("Package not found");
// // // //   //   //   price = pkg.basePrice;
// // // //   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //   //   // }
// // // //   //   let price = "0";
// // // //   //   let packageSnapshot: Record<string, any> | null = null;
// // // //   //   if (data.packageId) {
// // // //   //     const pkg = await Package.findOne({
// // // //   //       where: {
// // // //   //         id: data.packageId,
// // // //   //         tenantId: customer.tenantId,
// // // //   //         deletedAt: null,
// // // //   //       },
// // // //   //     });
// // // //   //     if (!pkg) throw new NotFoundError("Package not found");
// // // //   //     // FIXED - this used to just take pkg.basePrice as-is, so every
// // // //   //     // online request stored the flat per-child rate (e.g. "700")
// // // //   //     // as if it were the whole booking's price, regardless of how
// // // //   //     // many children were entered. Only children are billed - see
// // // //   //     // the same rule enforced client-side in party-request.tsx.
// // // //   //     const childCount = data.guestsChildren ?? 0;
// // // //   //     price =
// // // //   //       pkg.pricingType === "per_head"
// // // //   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // // //   //         : pkg.basePrice;
// // // //   //     packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //   //   }

// // // //   //   const booking = await Booking.create({
// // // //   //     tenantId: customer.tenantId,
// // // //   //     locationId: data.locationId,
// // // //   //     customerId: customer.customerId,
// // // //   //     category: data.category,
// // // //   //     customCategory: data.category === "other" ? data.customCategory! : null,
// // // //   //     eventDate: data.eventDate,
// // // //   //     startTime: data.startTime,
// // // //   //     durationHours: String(data.durationHours),
// // // //   //     guestsAdults: data.guestsAdults ?? 0,
// // // //   //     guestsChildren: data.guestsChildren ?? 0,
// // // //   //     packageId: data.packageId || null,
// // // //   //     packageSnapshot,
// // // //   //     price,
// // // //   //     status: "requested",
// // // //   //     source: "online",
// // // //   //     notes: data.notes || null,
// // // //   //   } as any);

// // // //   //   return booking;
// // // //   // }
// // // //   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // // //     const location = await Location.findOne({
// // // //       where: { id: data.locationId, tenantId: customer.tenantId },
// // // //     });
// // // //     if (!location) throw new NotFoundError("Branch not found");

// // // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // //     }

// // // //     // let price = "0";
// // // //     // let packageSnapshot: Record<string, any> | null = null;
// // // //     // if (data.packageId) {
// // // //     //   const pkg = await Package.findOne({
// // // //     //     where: {
// // // //     //       id: data.packageId,
// // // //     //       tenantId: customer.tenantId,
// // // //     //       deletedAt: null,
// // // //     //     },
// // // //     //   });
// // // //     //   if (!pkg) throw new NotFoundError("Package not found");
// // // //     //   price = pkg.basePrice;
// // // //     //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //     // }
// // // //     let price = "0";
// // // //     let packageSnapshot: Record<string, any> | null = null;
// // // //     if (data.packageId) {
// // // //       const pkg = await Package.findOne({
// // // //         where: {
// // // //           id: data.packageId,
// // // //           tenantId: customer.tenantId,
// // // //           deletedAt: null,
// // // //         },
// // // //       });
// // // //       if (!pkg) throw new NotFoundError("Package not found");
// // // //       // FIXED - this used to just take pkg.basePrice as-is, so every
// // // //       // online request stored the flat per-child rate (e.g. "700")
// // // //       // as if it were the whole booking's price, regardless of how
// // // //       // many children were entered. Only children are billed - see
// // // //       // the same rule enforced client-side in party-request.tsx.
// // // //       const childCount = data.guestsChildren ?? 0;
// // // //       price =
// // // //         pkg.pricingType === "per_head"
// // // //           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // // //           : pkg.basePrice;
// // // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //     }

// // // //     // NEW - stops a customer from raising a second request for the
// // // //     // same event date while an earlier one is still live. "Live"
// // // //     // means anything except cancelled - a confirmed booking and a
// // // //     // still-pending request for that date both count, since either
// // // //     // way there's already a real request on file for that day.
// // // //     const existingForDate = await Booking.findOne({
// // // //       where: {
// // // //         tenantId: customer.tenantId,
// // // //         customerId: customer.customerId,
// // // //         eventDate: data.eventDate,
// // // //         status: { [Op.notIn]: ["cancelled"] },
// // // //       },
// // // //     });
// // // //     if (existingForDate) {
// // // //       throw new ConflictError(
// // // //         "You've already submitted a request for this date - check My Bookings for its status.",
// // // //       );
// // // //     }

// // // //     const booking = await Booking.create({
// // // //       tenantId: customer.tenantId,
// // // //       locationId: data.locationId,
// // // //       customerId: customer.customerId,
// // // //       category: data.category,
// // // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // // //       eventDate: data.eventDate,
// // // //       startTime: data.startTime,
// // // //       durationHours: String(data.durationHours),
// // // //       guestsAdults: data.guestsAdults ?? 0,
// // // //       guestsChildren: data.guestsChildren ?? 0,
// // // //       packageId: data.packageId || null,
// // // //       packageSnapshot,
// // // //       price,
// // // //       status: "requested",
// // // //       source: "online",
// // // //       notes: data.notes || null,
// // // //     } as any);

// // // //     return booking;
// // // //   }
// // // //   // Customer-facing: every booking they've ever requested, any status -
// // // //   // so they can track a request from "requested" through to "confirmed",
// // // //   // or see past parties. Same BOOKING_INCLUDES as the staff view.
// // // //   async getMyBookings(customer: CustomerContext) {
// // // //     const bookings = await Booking.findAll({
// // // //       where: { tenantId: customer.tenantId, customerId: customer.customerId },
// // // //       include: BOOKING_INCLUDES,
// // // //       order: [
// // // //         ["eventDate", "DESC"],
// // // //         ["startTime", "DESC"],
// // // //       ],
// // // //     });
// // // //     return bookings;
// // // //   }

// // // //   async updateBooking(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     data: UpdateBookingDTO,
// // // //   ) {
// // // //     const booking = await this.findAccessible(creator, bookingId);

// // // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // // //       throw new BadRequestError(
// // // //         `Can't edit a booking that's already ${booking.status}`,
// // // //       );
// // // //     }

// // // //     const nextCategory = data.category ?? booking.category;
// // // //     const nextCustomCategory =
// // // //       data.customCategory !== undefined
// // // //         ? data.customCategory
// // // //         : booking.customCategory;
// // // //     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
// // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // //     }

// // // //     if (data.roomId) {
// // // //       await this.assertRoomAvailable(
// // // //         creator.tenantId,
// // // //         booking.locationId,
// // // //         data.roomId,
// // // //       );
// // // //     }
// // // //     if (data.hostId) {
// // // //       await this.assertHostValid(
// // // //         creator.tenantId,
// // // //         booking.locationId,
// // // //         data.hostId,
// // // //       );
// // // //     }

// // // //     // Only worth re-checking when the actual scheduling inputs
// // // //     // change - editing notes or guest counts can't create a new
// // // //     // conflict, and re-running this on every edit would be wasted
// // // //     // work for the common case.
// // // //     const nextEventDate = data.eventDate ?? booking.eventDate;
// // // //     const nextStartTime = data.startTime ?? booking.startTime;
// // // //     const nextDurationHours =
// // // //       data.durationHours ?? Number(booking.durationHours);
// // // //     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
// // // //     const schedulingChanged =
// // // //       data.eventDate !== undefined ||
// // // //       data.startTime !== undefined ||
// // // //       data.durationHours !== undefined ||
// // // //       data.roomId !== undefined;
// // // //     if (schedulingChanged && !isAutoWalkIn(booking.notes)) {
// // // //       await this.assertNoConflict(
// // // //         creator.tenantId,
// // // //         booking.locationId,
// // // //         nextEventDate,
// // // //         nextStartTime,
// // // //         nextDurationHours,
// // // //         nextRoomId,
// // // //         booking.id,
// // // //         data.force,
// // // //       );
// // // //     }

// // // //     // Changing which package is attached means the snapshot has to
// // // //     // change with it - otherwise the confirmation would keep showing
// // // //     // whatever the OLD package promised. Explicitly clearing the
// // // //     // package (packageId: null) clears the snapshot too, rather than
// // // //     // leaving a snapshot with nothing to point at.
// // // //     let packageSnapshot = booking.packageSnapshot;
// // // //     if (data.packageId !== undefined) {
// // // //       if (data.packageId === null) {
// // // //         packageSnapshot = null;
// // // //       } else {
// // // //         const pkg = await Package.findOne({
// // // //           where: {
// // // //             id: data.packageId,
// // // //             tenantId: creator.tenantId,
// // // //             deletedAt: null,
// // // //           },
// // // //         });
// // // //         if (!pkg) throw new NotFoundError("Package not found");
// // // //         packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //       }
// // // //     }

// // // //     await booking.update({
// // // //       category: nextCategory,
// // // //       customCategory: nextCategory === "other" ? nextCustomCategory : null,
// // // //       guestName:
// // // //         data.guestName !== undefined
// // // //           ? data.guestName.trim()
// // // //           : booking.guestName,
// // // //       guestPhone:
// // // //         data.guestPhone !== undefined
// // // //           ? data.guestPhone.trim()
// // // //           : booking.guestPhone,
// // // //       eventDate: nextEventDate,
// // // //       startTime: nextStartTime,
// // // //       durationHours: String(nextDurationHours),
// // // //       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
// // // //       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
// // // //       packageId:
// // // //         data.packageId !== undefined ? data.packageId : booking.packageId,
// // // //       packageSnapshot,
// // // //       price: data.price != null ? String(data.price) : booking.price,
// // // //       roomId: nextRoomId,
// // // //       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
// // // //       notes: data.notes !== undefined ? data.notes : booking.notes,
// // // //     });

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // Specifically for reviewing an online request - staff-created
// // // //   // bookings are already confirmed at creation, so this mainly
// // // //   // matters for the app-side flow once it exists.
// // // //   // async confirmBooking(creator: CreatorContext, bookingId: string) {
// // // //   //   const booking = await this.findAccessible(creator, bookingId);
// // // //   //   if (booking.status !== "requested") {
// // // //   //     throw new BadRequestError(
// // // //   //       `Can't confirm a booking that's already ${booking.status}`,
// // // //   //     );
// // // //   //   }
// // // //   //   // A requested booking (from the future app-side flow, or one left
// // // //   //   // pending) might now conflict with something confirmed since it
// // // //   //   // was made - worth catching at the moment it becomes a real
// // // //   //   // commitment, same as createBooking's auto-confirm already does.
// // // //   //   await this.assertNoConflict(
// // // //   //     creator.tenantId,
// // // //   //     booking.locationId,
// // // //   //     booking.eventDate,
// // // //   //     booking.startTime,
// // // //   //     Number(booking.durationHours),
// // // //   //     booking.roomId,
// // // //   //     booking.id,
// // // //   //   );
// // // //   //   await booking.update({
// // // //   //     status: "confirmed",
// // // //   //     confirmedBy: creator.userId,
// // // //   //     confirmedAt: new Date(),
// // // //   //   });
// // // //   //   return this.getBookingById(creator, booking.id);
// // // //   // }

// // // //   async confirmBooking(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     force?: boolean,
// // // //   ) {
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status !== "requested") {
// // // //       throw new BadRequestError(
// // // //         `Can't confirm a booking that's already ${booking.status}`,
// // // //       );
// // // //     }
// // // //     // A requested booking (from the future app-side flow, or one left
// // // //     // pending) might now conflict with something confirmed since it
// // // //     // was made - worth catching at the moment it becomes a real
// // // //     // commitment, same as createBooking's auto-confirm already does.
// // // //     if (!isAutoWalkIn(booking.notes)) {
// // // //       await this.assertNoConflict(
// // // //         creator.tenantId,
// // // //         booking.locationId,
// // // //         booking.eventDate,
// // // //         booking.startTime,
// // // //         Number(booking.durationHours),
// // // //         booking.roomId,
// // // //         booking.id,
// // // //         force,
// // // //       );
// // // //     }
// // // //     await booking.update({
// // // //       status: "confirmed",
// // // //       confirmedBy: creator.userId,
// // // //       confirmedAt: new Date(),
// // // //     });

// // // //     // NEW - push notification the moment staff confirms it, not just
// // // //     // whenever the customer next happens to open the app. Silently
// // // //     // does nothing if the customer never granted push permission.
// // // //     if (booking.customerId) {
// // // //       const customer = await Customer.findOne({
// // // //         where: { id: booking.customerId },
// // // //       });
// // // //       if (customer?.pushToken) {
// // // //         await expoPushService.send({
// // // //           to: customer.pushToken,
// // // //           title: "Your booking is confirmed! 🎉",
// // // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
// // // //           data: { type: "booking_confirmed", bookingId: booking.id },
// // // //         });
// // // //       }
// // // //     }

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }
// // // //   async completeBooking(creator: CreatorContext, bookingId: string) {
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // // //       throw new BadRequestError(`This booking is already ${booking.status}`);
// // // //     }
// // // //     await booking.update({ status: "completed" });
// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // async cancelBooking(
// // // //   //   creator: CreatorContext,
// // // //   //   bookingId: string,
// // // //   //   reason: string,
// // // //   // ) {
// // // //   //   if (!reason?.trim()) {
// // // //   //     throw new BadRequestError(
// // // //   //       "A reason is required before cancelling a booking",
// // // //   //     );
// // // //   //   }
// // // //   //   const booking = await this.findAccessible(creator, bookingId);
// // // //   //   if (booking.status === "cancelled") {
// // // //   //     throw new BadRequestError("This booking is already cancelled");
// // // //   //   }
// // // //   //   await booking.update({
// // // //   //     status: "cancelled",
// // // //   //     cancelledBy: creator.userId,
// // // //   //     cancelledAt: new Date(),
// // // //   //     cancelledReason: reason.trim(),
// // // //   //   });
// // // //   //   return this.getBookingById(creator, booking.id);
// // // //   // }
// // // //   async cancelBooking(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     reason: string,
// // // //     advanceAction?: "refund" | "keep",
// // // //   ) {
// // // //     if (!reason?.trim()) {
// // // //       throw new BadRequestError(
// // // //         "A reason is required before cancelling a booking",
// // // //       );
// // // //     }
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status === "cancelled") {
// // // //       throw new BadRequestError("This booking is already cancelled");
// // // //     }

// // // //     // NEW - a party that is already open on this booking must be voided
// // // //     // first (that also switches its cards off); cancelling only the booking
// // // //     // would leave live party cards behind.
// // // //     const linkedParty = await Party.findOne({
// // // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // // //       attributes: ["id", "status", "settledAt", "label"],
// // // //     });
// // // //     if (linkedParty && linkedParty.status !== "voided") {
// // // //       throw new BadRequestError(
// // // //         `A party ("${linkedParty.label}") is already open on this booking. Void the party first, then cancel the booking.`,
// // // //       );
// // // //     }

// // // //     // NEW - money already taken must be dealt with explicitly, otherwise the
// // // //     // reports call it "reversed" while the cash is still in the drawer.
// // // //     const payments = await BookingPayment.findAll({
// // // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // // //     });
// // // //     const paidTotal = payments.reduce((s, p) => s + Number(p.amount), 0);
// // // //     if (paidTotal > 0 && !advanceAction) {
// // // //       throw new BadRequestError(
// // // //         `₹${paidTotal.toFixed(2)} advance was taken on this booking. Choose whether it is refunded or kept.`,
// // // //       );
// // // //     }

// // // //     // Refund first: if the cash-drawer day is already closed this throws and
// // // //     // nothing is cancelled, so books and drawer can never disagree. Safe to
// // // //     // retry - a payment already reversed nets to zero and is skipped.
// // // //     if (paidTotal > 0 && advanceAction === "refund") {
// // // //       for (const p of payments) {
// // // //         await cashDrawerService.reverseMovementsForSource(
// // // //           "booking_payment",
// // // //           p.id,
// // // //           creator.userId,
// // // //           `Booking cancelled - advance refunded (${reason.trim()})`.slice(
// // // //             0,
// // // //             250,
// // // //           ),
// // // //         );
// // // //       }
// // // //     }

// // // //     await booking.update({
// // // //       status: "cancelled",
// // // //       cancelledBy: creator.userId,
// // // //       cancelledAt: new Date(),
// // // //       cancelledReason: reason.trim(),
// // // //       advanceForfeited: paidTotal > 0 && advanceAction === "keep",
// // // //     } as any);

// // // //     // NEW - lets the customer know their booking was cancelled and
// // // //     // why, rather than only finding out if they happen to open the
// // // //     // app and check later.
// // // //     if (booking.customerId) {
// // // //       const customer = await Customer.findOne({
// // // //         where: { id: booking.customerId },
// // // //       });
// // // //       if (customer?.pushToken) {
// // // //         await expoPushService.send({
// // // //           to: customer.pushToken,
// // // //           title: "Your booking was cancelled",
// // // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
// // // //           data: { type: "booking_cancelled", bookingId: booking.id },
// // // //         });
// // // //       }
// // // //     }

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // NEW - the guest count is a plan, not a contract: it can be corrected until
// // // //   // the event is over / the bill is settled. Cashier-safe (no price override).
// // // //   // If the attached package is priced per head the price follows the new
// // // //   // child count - but never below what was already paid.
// // // //   async updateGuests(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     data: UpdateGuestsDTO,
// // // //   ) {
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // // //       throw new BadRequestError(
// // // //         `Can't change guests on a ${booking.status} booking`,
// // // //       );
// // // //     }
// // // //     const linkedParty = await Party.findOne({
// // // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // // //       attributes: ["id", "settledAt", "status"],
// // // //     });
// // // //     if (linkedParty?.settledAt) {
// // // //       throw new BadRequestError(
// // // //         "This party is settled - guest numbers are locked",
// // // //       );
// // // //     }

// // // //     let nextPrice = booking.price;
// // // //     const snap: any = booking.packageSnapshot;
// // // //     if (snap?.pricingType === "per_head" && !linkedParty) {
// // // //       nextPrice = (parseFloat(snap.basePrice) * data.guestsChildren).toFixed(2);
// // // //       const { amountPaid } = await this.computePaymentSummary(
// // // //         booking.id,
// // // //         nextPrice,
// // // //       );
// // // //       if (parseFloat(amountPaid) > parseFloat(nextPrice) + 0.005) {
// // // //         throw new BadRequestError(
// // // //           `With ${data.guestsChildren} children the total would be ₹${nextPrice}, but ₹${amountPaid} is already paid. Ask a manager to adjust.`,
// // // //         );
// // // //       }
// // // //     }

// // // //     await booking.update({
// // // //       guestsAdults: data.guestsAdults,
// // // //       guestsChildren: data.guestsChildren,
// // // //       price: nextPrice,
// // // //     });
// // // //     return this.getBookingById(creator, booking.id);
// // // //   }
// // // //   async recordPayment(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     data: RecordBookingPaymentDTO,
// // // //   ) {
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status === "cancelled") {
// // // //       throw new BadRequestError(
// // // //         "Can't record a payment against a cancelled booking",
// // // //       );
// // // //     }

// // // //     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
// // // //     // than what was actually due (and there are no refunds to fix it later).
// // // //     //  * a settled party's bill is locked - nothing more can be collected;
// // // //     //  * when the booking has a price, a payment can't exceed the balance.
// // // //     // A booking with price 0 ("amount to be decided later") still accepts an
// // // //     // advance, exactly as before.
// // // //     const linkedParty = await Party.findOne({
// // // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // // //       attributes: ["id", "settledAt", "status"],
// // // //     });
// // // //     if (linkedParty?.settledAt) {
// // // //       throw new BadRequestError(
// // // //         "This party is settled and its bill is locked - no more payments can be recorded",
// // // //       );
// // // //     }
// // // //     await sequelize.transaction(async (transaction: Transaction) => {
// // // //       // NEW - lock the booking row, then check the balance INSIDE the same
// // // //       // transaction, so two people taking an advance at the same moment can't
// // // //       // together collect more than is due.
// // // //       const locked = await Booking.findOne({
// // // //         where: { id: booking.id, tenantId: creator.tenantId },
// // // //         transaction,
// // // //         lock: transaction.LOCK.UPDATE,
// // // //       });
// // // //       const bookingPrice = Number(locked?.price || 0);
// // // //       if (bookingPrice > 0) {
// // // //         const existing = await BookingPayment.findAll({
// // // //           where: { tenantId: creator.tenantId, bookingId: booking.id },
// // // //           attributes: ["amount"],
// // // //           transaction,
// // // //         });
// // // //         const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
// // // //         const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
// // // //         if (Number(data.amount) > due + 0.005) {
// // // //           throw new BadRequestError(
// // // //             due > 0
// // // //               ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
// // // //               : "This booking is already fully paid - nothing more is due",
// // // //           );
// // // //         }
// // // //       }
// // // //       await BookingPayment.create(
// // // //         {
// // // //           tenantId: creator.tenantId,
// // // //           bookingId: booking.id,
// // // //           amount: String(data.amount),
// // // //           tender: data.tender,
// // // //           notes: data.notes || null,
// // // //           recordedBy: creator.userId,
// // // //         } as any,
// // // //         { transaction },
// // // //       );
// // // //     });

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // Corrects a mistaken tender after the fact - advance genuinely
// // // //   // taken via UPI, recorded as cash in the rush of a busy counter.
// // // //   // The payment itself (amount, which booking it belongs to) is
// // // //   // untouched - only the tender is corrected, with a reason on file
// // // //   // and the original value preserved for audit. originalTender is
// // // //   // only ever set on the FIRST edit, so a payment corrected twice
// // // //   // still shows what it truly started as.
// // // //   async editPaymentTender(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     paymentId: string,
// // // //     data: EditBookingPaymentTenderDTO,
// // // //   ) {
// // // //     const booking = await this.findAccessible(creator, bookingId);

// // // //     const payment = await BookingPayment.findOne({
// // // //       where: {
// // // //         id: paymentId,
// // // //         bookingId: booking.id,
// // // //         tenantId: creator.tenantId,
// // // //       },
// // // //     });
// // // //     if (!payment) {
// // // //       throw new NotFoundError("Payment not found on this booking");
// // // //     }
// // // //     if (payment.tender === data.newTender) {
// // // //       throw new BadRequestError(
// // // //         `This payment is already recorded as ${data.newTender}`,
// // // //       );
// // // //     }

// // // //     await payment.update({
// // // //       originalTender: payment.originalTender ?? payment.tender,
// // // //       tender: data.newTender,
// // // //       tenderEditedBy: creator.userId,
// // // //       tenderEditedAt: new Date(),
// // // //       tenderEditReason: data.reason,
// // // //     } as any);

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
// // // //     const where: any = { tenantId: creator.tenantId };

// // // //     if (creator.role === "tenant_super_admin") {
// // // //       if (filters.locationId) where.locationId = filters.locationId;
// // // //     } else {
// // // //       where.locationId = { [Op.in]: creator.locationIds };
// // // //     }

// // // //     // NEW - auto-expiry for stale "requested" bookings. A booking that
// // // //     // was only ever "requested" (never confirmed) and whose eventDate
// // // //     // has already passed has no reason to keep showing as "Pending"
// // // //     // forever - the event date it was requested for is gone, there's
// // // //     // nothing left to accept. There's no cron/scheduled job anywhere
// // // //     // in this app, so rather than add one, this runs as a side effect
// // // //     // of every listBookings call: any "requested" row in the same
// // // //     // tenant/location scope this caller can already see, with
// // // //     // eventDate before today (IST), is flipped to "cancelled" right
// // // //     // here, before the SELECT below runs - so the caller always gets
// // // //     // fresh, already-corrected statuses, same call, no separate step.
// // // //     // This is the ONLY automatic status transition in the whole
// // // //     // booking flow - "confirmed" bookings never auto-change; completing
// // // //     // or cancelling those is still always an explicit admin action via
// // // //     // PATCH /:id/complete or /:id/cancel.
// // // //     await Booking.update(
// // // //       { status: "cancelled" },
// // // //       {
// // // //         where: {
// // // //           ...where,
// // // //           status: "requested",
// // // //           eventDate: { [Op.lt]: istTodayISO() },
// // // //         },
// // // //       },
// // // //     );

// // // //     if (filters.status) where.status = filters.status;
// // // //     if (filters.customerId) where.customerId = filters.customerId;

// // // //     if (filters.startDate && filters.endDate) {
// // // //       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
// // // //     } else if (filters.startDate) {
// // // //       where.eventDate = { [Op.gte]: filters.startDate };
// // // //     } else if (filters.endDate) {
// // // //       where.eventDate = { [Op.lte]: filters.endDate };
// // // //     }

// // // //     const bookings = await Booking.findAll({
// // // //       where,
// // // //       include: BOOKING_INCLUDES,
// // // //       // NEW - when a caller caps the result with `limit`, order by
// // // //       // most-recently-submitted first instead of by event date. The
// // // //       // one caller that uses `limit` (the dashboard's "New Party
// // // //       // Requests" widget) wants the latest requests, not whichever
// // // //       // ones happen to have the earliest event date - ordering by
// // // //       // eventDate could otherwise push a just-submitted request out
// // // //       // of the capped result behind older requests for closer dates.
// // // //       order: filters.limit
// // // //         ? [["createdAt", "DESC"]]
// // // //         : [
// // // //             ["eventDate", "ASC"],
// // // //             ["startTime", "ASC"],
// // // //           ],
// // // //       ...(filters.limit ? { limit: filters.limit } : {}),
// // // //     });

// // // //     // N+1 on payment sums is fine here - a calendar month's worth of
// // // //     // bookings is a small, bounded list, not an unbounded table scan,
// // // //     // and when a limit is used it's bounded by that instead.
// // // //     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
// // // //   }

// // // //   async getBookingById(creator: CreatorContext, bookingId: string) {
// // // //     const booking = await this.findAccessible(creator, bookingId, true);
// // // //     return this.attachPaymentSummary(booking);
// // // //   }

// // // //   private async findAccessible(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     withIncludes = false,
// // // //   ) {
// // // //     const booking = await Booking.findOne({
// // // //       where: { id: bookingId, tenantId: creator.tenantId },
// // // //       include: withIncludes ? BOOKING_INCLUDES : undefined,
// // // //     });
// // // //     if (!booking) throw new NotFoundError("Booking not found");
// // // //     await this.assertLocationAllowed(creator, booking.locationId);

// // // //     // NEW - the same auto-expiry listBookings does for a whole list,
// // // //     // applied here too for a SINGLE booking fetched directly by id
// // // //     // (BookingDetailModal, or any of confirmBooking/updateBooking/
// // // //     // completeBooking/cancelBooking/recordPayment below, which all
// // // //     // start by calling this). Without this, a booking opened straight
// // // //     // by id (a deep link, or clicking it before any list ever
// // // //     // reloaded it) could still show stale as "requested" even past
// // // //     // its event date - and worse, confirmBooking would have let staff
// // // //     // "confirm" a request for a date that's already gone. Flipping it
// // // //     // here first means every path into a single booking sees the
// // // //     // same corrected status as the list does, and confirmBooking's
// // // //     // own `status !== "requested"` check now correctly rejects it
// // // //     // with "already cancelled" instead of allowing a stale confirm.
// // // //     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
// // // //       await booking.update({ status: "cancelled" });
// // // //     }

// // // //     return booking;
// // // //   }

// // // //   private async assertRoomAvailable(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     roomId: string,
// // // //   ) {
// // // //     const room = await PartyRoom.findOne({
// // // //       where: { id: roomId, tenantId, locationId, status: "active" },
// // // //     });
// // // //     if (!room) {
// // // //       throw new BadRequestError("That room isn't available at this branch");
// // // //     }
// // // //   }

// // // //   private async assertHostValid(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     hostId: string,
// // // //   ) {
// // // //     const host = await Employee.findOne({
// // // //       where: { id: hostId, tenantId, locationId, status: "active" },
// // // //     });
// // // //     if (!host) {
// // // //       throw new BadRequestError("That employee isn't available at this branch");
// // // //     }
// // // //   }

// // // //   private timeToMinutes(t: string): number {
// // // //     const [h, m] = t.split(":").map(Number);
// // // //     return h * 60 + m;
// // // //   }

// // // //   // The actual fix for "how can two bookings exist at the same time
// // // //   // in the same store" - checked on both create and update, since
// // // //   // changing a time or room on an existing booking can create a new
// // // //   // conflict just as easily as making a fresh one can. Two bookings
// // // //   // whose times overlap are only allowed to coexist when BOTH have a
// // // //   // different, explicitly assigned room - proof they're genuinely in
// // // //   // separate physical spaces. Anything else (same room, or either one
// // // //   // missing a room) is treated as a conflict, since there's no way to
// // // //   // be sure they're not competing for the same space.
// // // //   // CHANGED - the store can run any number of parties at the same time, so a
// // // //   // time overlap alone is NOT a conflict. The only thing worth warning about
// // // //   // is two bookings in the SAME explicitly-assigned room at overlapping times,
// // // //   // and even that can be overridden (`force`) after the manager has seen the
// // // //   // warning. Walk-in parties (auto bookings) never take part in this check.
// // // //   private async assertNoConflict(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     eventDate: string,
// // // //     startTime: string,
// // // //     durationHours: number,
// // // //     roomId: string | null | undefined,
// // // //     excludeBookingId?: string,
// // // //     force?: boolean,
// // // //   ) {
// // // //     if (!roomId || force) return;
// // // //     const newStart = this.timeToMinutes(startTime);
// // // //     const newEnd = newStart + Math.round(durationHours * 60);

// // // //     const where: any = {
// // // //       tenantId,
// // // //       locationId,
// // // //       eventDate,
// // // //       roomId,
// // // //       status: { [Op.notIn]: ["cancelled", "completed"] },
// // // //     };
// // // //     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

// // // //     const sameRoom = await Booking.findAll({ where });

// // // //     for (const existing of sameRoom) {
// // // //       if (isAutoWalkIn(existing.notes)) continue;
// // // //       const existingStart = this.timeToMinutes(existing.startTime);
// // // //       const existingEnd =
// // // //         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
// // // //       const overlaps = newStart < existingEnd && existingStart < newEnd;
// // // //       if (!overlaps) continue;

// // // //       throw new ConflictError(
// // // //         `This room already has a ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h). Pick another room, or continue anyway.`,
// // // //       );
// // // //     }
// // // //   }

// // // //   // --- Party rooms ---

// // // //   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
// // // //     const locationId =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? data.locationId
// // // //         : creator.locationIds[0];
// // // //     if (!locationId) throw new BadRequestError("locationId is required");
// // // //     await this.assertLocationAllowed(creator, locationId);

// // // //     return PartyRoom.create({
// // // //       tenantId: creator.tenantId,
// // // //       locationId,
// // // //       name: data.name,
// // // //       capacity: data.capacity,
// // // //     } as any);
// // // //   }

// // // //   async updateRoom(
// // // //     creator: CreatorContext,
// // // //     roomId: string,
// // // //     data: UpdateRoomDTO,
// // // //   ) {
// // // //     const room = await PartyRoom.findOne({
// // // //       where: { id: roomId, tenantId: creator.tenantId },
// // // //     });
// // // //     if (!room) throw new NotFoundError("Room not found");
// // // //     await this.assertLocationAllowed(creator, room.locationId);

// // // //     await room.update({
// // // //       name: data.name ?? room.name,
// // // //       capacity: data.capacity ?? room.capacity,
// // // //       status: data.status ?? room.status,
// // // //     });
// // // //     return room;
// // // //   }

// // // //   async listRooms(creator: CreatorContext, locationId?: string) {
// // // //     const where: any = { tenantId: creator.tenantId, status: "active" };
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       if (locationId) where.locationId = locationId;
// // // //     } else {
// // // //       where.locationId = { [Op.in]: creator.locationIds };
// // // //     }
// // // //     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
// // // //   }
// // // // }

// // // // export default new BookingService();

// // // // import { Op, Transaction } from "sequelize";
// // // // import Booking from "../db/models/booking";
// // // // import BookingPayment from "../db/models/bookingPayment";
// // // // import Party from "../db/models/party";
// // // // import PartyRoom from "../db/models/partyRoom";
// // // // import Customer from "../db/models/customer";
// // // // import Package from "../db/models/package";
// // // // import Employee from "../db/models/employee";
// // // // import Location from "../db/models/location";
// // // // import sequelize from "../db/models/sequelize";
// // // // import {
// // // //   BadRequestError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // // } from "../utils/errors/app.error";
// // // // import {
// // // //   CreateBookingDTO,
// // // //   UpdateBookingDTO,
// // // //   RecordBookingPaymentDTO,
// // // //   EditBookingPaymentTenderDTO,
// // // //   ListBookingsDTO,
// // // //   RequestBookingDTO,
// // // //   CreateRoomDTO,
// // // //   UpdateRoomDTO,
// // // // } from "../dto/booking.dto";
// // // // import expoPushService from "./expoPush.service";
// // // // // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // // // // (see the comment inside listBookings).
// // // // import { istTodayISO } from "../utils/date.util";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // // A customer's own auth context, distinct from staff CreatorContext -
// // // // // used only by requestBooking, the app-side entry point.
// // // // interface CustomerContext {
// // // //   tenantId: string;
// // // //   customerId: string;
// // // // }

// // // // const BOOKING_INCLUDES = [
// // // //   {
// // // //     model: Customer,
// // // //     attributes: ["id", "name", "phone", "email"],
// // // //   },
// // // //   { model: Package, attributes: ["id", "name", "type"] },
// // // //   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
// // // //   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
// // // //   { model: Location, attributes: ["id", "name", "address"] },
// // // // ];

// // // // class BookingService {
// // // //   // Same pattern as every other service in this codebase.
// // // //   private async assertLocationAllowed(
// // // //     creator: CreatorContext,
// // // //     locationId: string,
// // // //   ) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(locationId)
// // // //     ) {
// // // //       throw new ForbiddenError(
// // // //         "You can only manage bookings at your own branch",
// // // //       );
// // // //     }
// // // //   }

// // // //   // Sums the payment trail rather than trusting a stored total - the
// // // //   // same reasoning as every other money figure in this system:
// // // //   // reconstructable from source records, never a number that can
// // // //   // silently drift from what actually happened.
// // // //   private async computePaymentSummary(
// // // //     bookingId: string,
// // // //     price: string,
// // // //     transaction?: Transaction,
// // // //   ) {
// // // //     const payments = await BookingPayment.findAll({
// // // //       where: { bookingId },
// // // //       order: [["createdAt", "ASC"]],
// // // //       transaction,
// // // //     });
// // // //     const amountPaid = payments.reduce(
// // // //       (sum, p) => sum + parseFloat(p.amount),
// // // //       0,
// // // //     );
// // // //     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
// // // //     return {
// // // //       payments,
// // // //       amountPaid: amountPaid.toFixed(2),
// // // //       balanceDue: balanceDue.toFixed(2),
// // // //     };
// // // //   }

// // // //   private async attachPaymentSummary(booking: Booking) {
// // // //     const { payments, amountPaid, balanceDue } =
// // // //       await this.computePaymentSummary(booking.id, booking.price);
// // // //     const plain = booking.toJSON() as any;
// // // //     plain.payments = payments;
// // // //     plain.amountPaid = amountPaid;
// // // //     plain.balanceDue = balanceDue;
// // // //     return plain;
// // // //   }

// // // //   // Point-in-time copy of what this package promises, captured the
// // // //   // moment it's attached to a booking. See the migration's comment on
// // // //   // package_snapshot for why this isn't just a live join - an old
// // // //   // booking's confirmation must keep showing what was actually
// // // //   // promised, even if the package is later renamed, repriced, or
// // // //   // deactivated.
// // // //   // private buildPackageSnapshot(pkg: Package) {
// // // //   //   return {
// // // //   //     id: pkg.id,
// // // //   //     name: pkg.name,
// // // //   //     type: pkg.type,
// // // //   //     basePrice: pkg.basePrice,
// // // //   //     bonusValue: pkg.bonusValue,
// // // //   //     guestCount: pkg.guestCount,
// // // //   //     durationHours: pkg.durationHours,
// // // //   //   };
// // // //   // }
// // // //   private buildPackageSnapshot(pkg: Package) {
// // // //     return {
// // // //       id: pkg.id,
// // // //       name: pkg.name,
// // // //       type: pkg.type,
// // // //       pricingType: pkg.pricingType,
// // // //       basePrice: pkg.basePrice,
// // // //       bonusValue: pkg.bonusValue,
// // // //       guestCount: pkg.guestCount,
// // // //       durationHours: pkg.durationHours,
// // // //     };
// // // //   }

// // // //   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
// // // //     const locationId =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? data.locationId
// // // //         : creator.locationIds[0];
// // // //     if (!locationId) {
// // // //       throw new BadRequestError("locationId is required");
// // // //     }
// // // //     await this.assertLocationAllowed(creator, locationId);

// // // //     // Exactly one of these is set - the schema's refine() already
// // // //     // guarantees that, this just resolves which path applies. A guest
// // // //     // booking never touches the Customer table at all - no card, no
// // // //     // profile, nothing searchable later, exactly as asked.
// // // //     if (data.customerId) {
// // // //       const customer = await Customer.findOne({
// // // //         where: {
// // // //           id: data.customerId,
// // // //           tenantId: creator.tenantId,
// // // //           deletedAt: null,
// // // //         },
// // // //       });
// // // //       if (!customer) throw new NotFoundError("Customer not found");
// // // //     }

// // // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // //     }

// // // //     let packageSnapshot: Record<string, any> | null = null;
// // // //     if (data.packageId) {
// // // //       const pkg = await Package.findOne({
// // // //         where: {
// // // //           id: data.packageId,
// // // //           tenantId: creator.tenantId,
// // // //           deletedAt: null,
// // // //         },
// // // //       });
// // // //       if (!pkg) throw new NotFoundError("Package not found");
// // // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //     }

// // // //     if (data.roomId) {
// // // //       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
// // // //     }

// // // //     if (data.hostId) {
// // // //       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
// // // //     }

// // // //     await this.assertNoConflict(
// // // //       creator.tenantId,
// // // //       locationId,
// // // //       data.eventDate,
// // // //       data.startTime,
// // // //       data.durationHours,
// // // //       data.roomId,
// // // //     );

// // // //     // Staff typing this in directly IS the confirmation - there's no
// // // //     // "pending review" step for a booking the store manager themselves
// // // //     // created, unlike an online request nobody at the store has seen
// // // //     // yet. Saves an unnecessary extra click for the common case.
// // // //     const booking = await Booking.create({
// // // //       tenantId: creator.tenantId,
// // // //       locationId,
// // // //       customerId: data.customerId || null,
// // // //       guestName: data.guestName?.trim() || null,
// // // //       guestPhone: data.guestPhone?.trim() || null,
// // // //       category: data.category,
// // // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // // //       eventDate: data.eventDate,
// // // //       startTime: data.startTime,
// // // //       durationHours: String(data.durationHours),
// // // //       guestsAdults: data.guestsAdults ?? 0,
// // // //       guestsChildren: data.guestsChildren ?? 0,
// // // //       packageId: data.packageId || null,
// // // //       packageSnapshot,
// // // //       price: String(data.price),
// // // //       roomId: data.roomId || null,
// // // //       hostId: data.hostId || null,
// // // //       status: "confirmed",
// // // //       source: "in_store",
// // // //       notes: data.notes || null,
// // // //       createdByUserId: creator.userId,
// // // //       confirmedBy: creator.userId,
// // // //       confirmedAt: new Date(),
// // // //     } as any);

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // The app-side entry point. Distinct from createBooking: a customer
// // // //   // never sets price/room/host, and lands as "requested" so a store
// // // //   // manager reviews and confirms it (createBooking's staff-typed-it-in
// // // //   // shortcut doesn't apply here - nobody at the store has seen this
// // // //   // yet). Not wired to a route yet - ready the moment the customer-app
// // // //   // auth middleware exists, no schema or logic changes needed.
// // // //   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // // //   //   const location = await Location.findOne({
// // // //   //     where: { id: data.locationId, tenantId: customer.tenantId },
// // // //   //   });
// // // //   //   if (!location) throw new NotFoundError("Branch not found");

// // // //   //   if (data.category === "other" && !data.customCategory?.trim()) {
// // // //   //     throw new BadRequestError('Enter a category name when using "Other"');
// // // //   //   }

// // // //   //   // let price = "0";
// // // //   //   // let packageSnapshot: Record<string, any> | null = null;
// // // //   //   // if (data.packageId) {
// // // //   //   //   const pkg = await Package.findOne({
// // // //   //   //     where: {
// // // //   //   //       id: data.packageId,
// // // //   //   //       tenantId: customer.tenantId,
// // // //   //   //       deletedAt: null,
// // // //   //   //     },
// // // //   //   //   });
// // // //   //   //   if (!pkg) throw new NotFoundError("Package not found");
// // // //   //   //   price = pkg.basePrice;
// // // //   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //   //   // }
// // // //   //   let price = "0";
// // // //   //   let packageSnapshot: Record<string, any> | null = null;
// // // //   //   if (data.packageId) {
// // // //   //     const pkg = await Package.findOne({
// // // //   //       where: {
// // // //   //         id: data.packageId,
// // // //   //         tenantId: customer.tenantId,
// // // //   //         deletedAt: null,
// // // //   //       },
// // // //   //     });
// // // //   //     if (!pkg) throw new NotFoundError("Package not found");
// // // //   //     // FIXED - this used to just take pkg.basePrice as-is, so every
// // // //   //     // online request stored the flat per-child rate (e.g. "700")
// // // //   //     // as if it were the whole booking's price, regardless of how
// // // //   //     // many children were entered. Only children are billed - see
// // // //   //     // the same rule enforced client-side in party-request.tsx.
// // // //   //     const childCount = data.guestsChildren ?? 0;
// // // //   //     price =
// // // //   //       pkg.pricingType === "per_head"
// // // //   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // // //   //         : pkg.basePrice;
// // // //   //     packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //   //   }

// // // //   //   const booking = await Booking.create({
// // // //   //     tenantId: customer.tenantId,
// // // //   //     locationId: data.locationId,
// // // //   //     customerId: customer.customerId,
// // // //   //     category: data.category,
// // // //   //     customCategory: data.category === "other" ? data.customCategory! : null,
// // // //   //     eventDate: data.eventDate,
// // // //   //     startTime: data.startTime,
// // // //   //     durationHours: String(data.durationHours),
// // // //   //     guestsAdults: data.guestsAdults ?? 0,
// // // //   //     guestsChildren: data.guestsChildren ?? 0,
// // // //   //     packageId: data.packageId || null,
// // // //   //     packageSnapshot,
// // // //   //     price,
// // // //   //     status: "requested",
// // // //   //     source: "online",
// // // //   //     notes: data.notes || null,
// // // //   //   } as any);

// // // //   //   return booking;
// // // //   // }
// // // //   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // // //     const location = await Location.findOne({
// // // //       where: { id: data.locationId, tenantId: customer.tenantId },
// // // //     });
// // // //     if (!location) throw new NotFoundError("Branch not found");

// // // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // //     }

// // // //     // let price = "0";
// // // //     // let packageSnapshot: Record<string, any> | null = null;
// // // //     // if (data.packageId) {
// // // //     //   const pkg = await Package.findOne({
// // // //     //     where: {
// // // //     //       id: data.packageId,
// // // //     //       tenantId: customer.tenantId,
// // // //     //       deletedAt: null,
// // // //     //     },
// // // //     //   });
// // // //     //   if (!pkg) throw new NotFoundError("Package not found");
// // // //     //   price = pkg.basePrice;
// // // //     //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //     // }
// // // //     let price = "0";
// // // //     let packageSnapshot: Record<string, any> | null = null;
// // // //     if (data.packageId) {
// // // //       const pkg = await Package.findOne({
// // // //         where: {
// // // //           id: data.packageId,
// // // //           tenantId: customer.tenantId,
// // // //           deletedAt: null,
// // // //         },
// // // //       });
// // // //       if (!pkg) throw new NotFoundError("Package not found");
// // // //       // FIXED - this used to just take pkg.basePrice as-is, so every
// // // //       // online request stored the flat per-child rate (e.g. "700")
// // // //       // as if it were the whole booking's price, regardless of how
// // // //       // many children were entered. Only children are billed - see
// // // //       // the same rule enforced client-side in party-request.tsx.
// // // //       const childCount = data.guestsChildren ?? 0;
// // // //       price =
// // // //         pkg.pricingType === "per_head"
// // // //           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // // //           : pkg.basePrice;
// // // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //     }

// // // //     // NEW - stops a customer from raising a second request for the
// // // //     // same event date while an earlier one is still live. "Live"
// // // //     // means anything except cancelled - a confirmed booking and a
// // // //     // still-pending request for that date both count, since either
// // // //     // way there's already a real request on file for that day.
// // // //     const existingForDate = await Booking.findOne({
// // // //       where: {
// // // //         tenantId: customer.tenantId,
// // // //         customerId: customer.customerId,
// // // //         eventDate: data.eventDate,
// // // //         status: { [Op.notIn]: ["cancelled"] },
// // // //       },
// // // //     });
// // // //     if (existingForDate) {
// // // //       throw new ConflictError(
// // // //         "You've already submitted a request for this date - check My Bookings for its status.",
// // // //       );
// // // //     }

// // // //     const booking = await Booking.create({
// // // //       tenantId: customer.tenantId,
// // // //       locationId: data.locationId,
// // // //       customerId: customer.customerId,
// // // //       category: data.category,
// // // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // // //       eventDate: data.eventDate,
// // // //       startTime: data.startTime,
// // // //       durationHours: String(data.durationHours),
// // // //       guestsAdults: data.guestsAdults ?? 0,
// // // //       guestsChildren: data.guestsChildren ?? 0,
// // // //       packageId: data.packageId || null,
// // // //       packageSnapshot,
// // // //       price,
// // // //       status: "requested",
// // // //       source: "online",
// // // //       notes: data.notes || null,
// // // //     } as any);

// // // //     return booking;
// // // //   }
// // // //   // Customer-facing: every booking they've ever requested, any status -
// // // //   // so they can track a request from "requested" through to "confirmed",
// // // //   // or see past parties. Same BOOKING_INCLUDES as the staff view.
// // // //   async getMyBookings(customer: CustomerContext) {
// // // //     const bookings = await Booking.findAll({
// // // //       where: { tenantId: customer.tenantId, customerId: customer.customerId },
// // // //       include: BOOKING_INCLUDES,
// // // //       order: [
// // // //         ["eventDate", "DESC"],
// // // //         ["startTime", "DESC"],
// // // //       ],
// // // //     });
// // // //     return bookings;
// // // //   }

// // // //   async updateBooking(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     data: UpdateBookingDTO,
// // // //   ) {
// // // //     const booking = await this.findAccessible(creator, bookingId);

// // // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // // //       throw new BadRequestError(
// // // //         `Can't edit a booking that's already ${booking.status}`,
// // // //       );
// // // //     }

// // // //     const nextCategory = data.category ?? booking.category;
// // // //     const nextCustomCategory =
// // // //       data.customCategory !== undefined
// // // //         ? data.customCategory
// // // //         : booking.customCategory;
// // // //     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
// // // //       throw new BadRequestError('Enter a category name when using "Other"');
// // // //     }

// // // //     if (data.roomId) {
// // // //       await this.assertRoomAvailable(
// // // //         creator.tenantId,
// // // //         booking.locationId,
// // // //         data.roomId,
// // // //       );
// // // //     }
// // // //     if (data.hostId) {
// // // //       await this.assertHostValid(
// // // //         creator.tenantId,
// // // //         booking.locationId,
// // // //         data.hostId,
// // // //       );
// // // //     }

// // // //     // Only worth re-checking when the actual scheduling inputs
// // // //     // change - editing notes or guest counts can't create a new
// // // //     // conflict, and re-running this on every edit would be wasted
// // // //     // work for the common case.
// // // //     const nextEventDate = data.eventDate ?? booking.eventDate;
// // // //     const nextStartTime = data.startTime ?? booking.startTime;
// // // //     const nextDurationHours =
// // // //       data.durationHours ?? Number(booking.durationHours);
// // // //     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
// // // //     const schedulingChanged =
// // // //       data.eventDate !== undefined ||
// // // //       data.startTime !== undefined ||
// // // //       data.durationHours !== undefined ||
// // // //       data.roomId !== undefined;
// // // //     if (schedulingChanged) {
// // // //       await this.assertNoConflict(
// // // //         creator.tenantId,
// // // //         booking.locationId,
// // // //         nextEventDate,
// // // //         nextStartTime,
// // // //         nextDurationHours,
// // // //         nextRoomId,
// // // //         booking.id,
// // // //       );
// // // //     }

// // // //     // Changing which package is attached means the snapshot has to
// // // //     // change with it - otherwise the confirmation would keep showing
// // // //     // whatever the OLD package promised. Explicitly clearing the
// // // //     // package (packageId: null) clears the snapshot too, rather than
// // // //     // leaving a snapshot with nothing to point at.
// // // //     let packageSnapshot = booking.packageSnapshot;
// // // //     if (data.packageId !== undefined) {
// // // //       if (data.packageId === null) {
// // // //         packageSnapshot = null;
// // // //       } else {
// // // //         const pkg = await Package.findOne({
// // // //           where: {
// // // //             id: data.packageId,
// // // //             tenantId: creator.tenantId,
// // // //             deletedAt: null,
// // // //           },
// // // //         });
// // // //         if (!pkg) throw new NotFoundError("Package not found");
// // // //         packageSnapshot = this.buildPackageSnapshot(pkg);
// // // //       }
// // // //     }

// // // //     await booking.update({
// // // //       category: nextCategory,
// // // //       customCategory: nextCategory === "other" ? nextCustomCategory : null,
// // // //       guestName:
// // // //         data.guestName !== undefined
// // // //           ? data.guestName.trim()
// // // //           : booking.guestName,
// // // //       guestPhone:
// // // //         data.guestPhone !== undefined
// // // //           ? data.guestPhone.trim()
// // // //           : booking.guestPhone,
// // // //       eventDate: nextEventDate,
// // // //       startTime: nextStartTime,
// // // //       durationHours: String(nextDurationHours),
// // // //       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
// // // //       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
// // // //       packageId:
// // // //         data.packageId !== undefined ? data.packageId : booking.packageId,
// // // //       packageSnapshot,
// // // //       price: data.price != null ? String(data.price) : booking.price,
// // // //       roomId: nextRoomId,
// // // //       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
// // // //       notes: data.notes !== undefined ? data.notes : booking.notes,
// // // //     });

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // Specifically for reviewing an online request - staff-created
// // // //   // bookings are already confirmed at creation, so this mainly
// // // //   // matters for the app-side flow once it exists.
// // // //   // async confirmBooking(creator: CreatorContext, bookingId: string) {
// // // //   //   const booking = await this.findAccessible(creator, bookingId);
// // // //   //   if (booking.status !== "requested") {
// // // //   //     throw new BadRequestError(
// // // //   //       `Can't confirm a booking that's already ${booking.status}`,
// // // //   //     );
// // // //   //   }
// // // //   //   // A requested booking (from the future app-side flow, or one left
// // // //   //   // pending) might now conflict with something confirmed since it
// // // //   //   // was made - worth catching at the moment it becomes a real
// // // //   //   // commitment, same as createBooking's auto-confirm already does.
// // // //   //   await this.assertNoConflict(
// // // //   //     creator.tenantId,
// // // //   //     booking.locationId,
// // // //   //     booking.eventDate,
// // // //   //     booking.startTime,
// // // //   //     Number(booking.durationHours),
// // // //   //     booking.roomId,
// // // //   //     booking.id,
// // // //   //   );
// // // //   //   await booking.update({
// // // //   //     status: "confirmed",
// // // //   //     confirmedBy: creator.userId,
// // // //   //     confirmedAt: new Date(),
// // // //   //   });
// // // //   //   return this.getBookingById(creator, booking.id);
// // // //   // }

// // // //   async confirmBooking(creator: CreatorContext, bookingId: string) {
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status !== "requested") {
// // // //       throw new BadRequestError(
// // // //         `Can't confirm a booking that's already ${booking.status}`,
// // // //       );
// // // //     }
// // // //     // A requested booking (from the future app-side flow, or one left
// // // //     // pending) might now conflict with something confirmed since it
// // // //     // was made - worth catching at the moment it becomes a real
// // // //     // commitment, same as createBooking's auto-confirm already does.
// // // //     await this.assertNoConflict(
// // // //       creator.tenantId,
// // // //       booking.locationId,
// // // //       booking.eventDate,
// // // //       booking.startTime,
// // // //       Number(booking.durationHours),
// // // //       booking.roomId,
// // // //       booking.id,
// // // //     );
// // // //     await booking.update({
// // // //       status: "confirmed",
// // // //       confirmedBy: creator.userId,
// // // //       confirmedAt: new Date(),
// // // //     });

// // // //     // NEW - push notification the moment staff confirms it, not just
// // // //     // whenever the customer next happens to open the app. Silently
// // // //     // does nothing if the customer never granted push permission.
// // // //     if (booking.customerId) {
// // // //       const customer = await Customer.findOne({
// // // //         where: { id: booking.customerId },
// // // //       });
// // // //       if (customer?.pushToken) {
// // // //         await expoPushService.send({
// // // //           to: customer.pushToken,
// // // //           title: "Your booking is confirmed! 🎉",
// // // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
// // // //           data: { type: "booking_confirmed", bookingId: booking.id },
// // // //         });
// // // //       }
// // // //     }

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }
// // // //   async completeBooking(creator: CreatorContext, bookingId: string) {
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // // //       throw new BadRequestError(`This booking is already ${booking.status}`);
// // // //     }
// // // //     await booking.update({ status: "completed" });
// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // async cancelBooking(
// // // //   //   creator: CreatorContext,
// // // //   //   bookingId: string,
// // // //   //   reason: string,
// // // //   // ) {
// // // //   //   if (!reason?.trim()) {
// // // //   //     throw new BadRequestError(
// // // //   //       "A reason is required before cancelling a booking",
// // // //   //     );
// // // //   //   }
// // // //   //   const booking = await this.findAccessible(creator, bookingId);
// // // //   //   if (booking.status === "cancelled") {
// // // //   //     throw new BadRequestError("This booking is already cancelled");
// // // //   //   }
// // // //   //   await booking.update({
// // // //   //     status: "cancelled",
// // // //   //     cancelledBy: creator.userId,
// // // //   //     cancelledAt: new Date(),
// // // //   //     cancelledReason: reason.trim(),
// // // //   //   });
// // // //   //   return this.getBookingById(creator, booking.id);
// // // //   // }
// // // //   async cancelBooking(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     reason: string,
// // // //   ) {
// // // //     if (!reason?.trim()) {
// // // //       throw new BadRequestError(
// // // //         "A reason is required before cancelling a booking",
// // // //       );
// // // //     }
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status === "cancelled") {
// // // //       throw new BadRequestError("This booking is already cancelled");
// // // //     }
// // // //     await booking.update({
// // // //       status: "cancelled",
// // // //       cancelledBy: creator.userId,
// // // //       cancelledAt: new Date(),
// // // //       cancelledReason: reason.trim(),
// // // //     });

// // // //     // NEW - lets the customer know their booking was cancelled and
// // // //     // why, rather than only finding out if they happen to open the
// // // //     // app and check later.
// // // //     if (booking.customerId) {
// // // //       const customer = await Customer.findOne({
// // // //         where: { id: booking.customerId },
// // // //       });
// // // //       if (customer?.pushToken) {
// // // //         await expoPushService.send({
// // // //           to: customer.pushToken,
// // // //           title: "Your booking was cancelled",
// // // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
// // // //           data: { type: "booking_cancelled", bookingId: booking.id },
// // // //         });
// // // //       }
// // // //     }

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }
// // // //   async recordPayment(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     data: RecordBookingPaymentDTO,
// // // //   ) {
// // // //     const booking = await this.findAccessible(creator, bookingId);
// // // //     if (booking.status === "cancelled") {
// // // //       throw new BadRequestError(
// // // //         "Can't record a payment against a cancelled booking",
// // // //       );
// // // //     }

// // // //     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
// // // //     // than what was actually due (and there are no refunds to fix it later).
// // // //     //  * a settled party's bill is locked - nothing more can be collected;
// // // //     //  * when the booking has a price, a payment can't exceed the balance.
// // // //     // A booking with price 0 ("amount to be decided later") still accepts an
// // // //     // advance, exactly as before.
// // // //     const linkedParty = await Party.findOne({
// // // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // // //       attributes: ["id", "settledAt", "status"],
// // // //     });
// // // //     if (linkedParty?.settledAt) {
// // // //       throw new BadRequestError(
// // // //         "This party is settled and its bill is locked - no more payments can be recorded",
// // // //       );
// // // //     }
// // // //     const bookingPrice = Number(booking.price || 0);
// // // //     if (bookingPrice > 0) {
// // // //       const existing = await BookingPayment.findAll({
// // // //         where: { tenantId: creator.tenantId, bookingId: booking.id },
// // // //         attributes: ["amount"],
// // // //       });
// // // //       const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
// // // //       const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
// // // //       if (Number(data.amount) > due + 0.005) {
// // // //         throw new BadRequestError(
// // // //           due > 0
// // // //             ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
// // // //             : "This booking is already fully paid - nothing more is due",
// // // //         );
// // // //       }
// // // //     }

// // // //     await sequelize.transaction(async (transaction: Transaction) => {
// // // //       await BookingPayment.create(
// // // //         {
// // // //           tenantId: creator.tenantId,
// // // //           bookingId: booking.id,
// // // //           amount: String(data.amount),
// // // //           tender: data.tender,
// // // //           notes: data.notes || null,
// // // //           recordedBy: creator.userId,
// // // //         } as any,
// // // //         { transaction },
// // // //       );
// // // //     });

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   // Corrects a mistaken tender after the fact - advance genuinely
// // // //   // taken via UPI, recorded as cash in the rush of a busy counter.
// // // //   // The payment itself (amount, which booking it belongs to) is
// // // //   // untouched - only the tender is corrected, with a reason on file
// // // //   // and the original value preserved for audit. originalTender is
// // // //   // only ever set on the FIRST edit, so a payment corrected twice
// // // //   // still shows what it truly started as.
// // // //   async editPaymentTender(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     paymentId: string,
// // // //     data: EditBookingPaymentTenderDTO,
// // // //   ) {
// // // //     const booking = await this.findAccessible(creator, bookingId);

// // // //     const payment = await BookingPayment.findOne({
// // // //       where: {
// // // //         id: paymentId,
// // // //         bookingId: booking.id,
// // // //         tenantId: creator.tenantId,
// // // //       },
// // // //     });
// // // //     if (!payment) {
// // // //       throw new NotFoundError("Payment not found on this booking");
// // // //     }
// // // //     if (payment.tender === data.newTender) {
// // // //       throw new BadRequestError(
// // // //         `This payment is already recorded as ${data.newTender}`,
// // // //       );
// // // //     }

// // // //     await payment.update({
// // // //       originalTender: payment.originalTender ?? payment.tender,
// // // //       tender: data.newTender,
// // // //       tenderEditedBy: creator.userId,
// // // //       tenderEditedAt: new Date(),
// // // //       tenderEditReason: data.reason,
// // // //     } as any);

// // // //     return this.getBookingById(creator, booking.id);
// // // //   }

// // // //   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
// // // //     const where: any = { tenantId: creator.tenantId };

// // // //     if (creator.role === "tenant_super_admin") {
// // // //       if (filters.locationId) where.locationId = filters.locationId;
// // // //     } else {
// // // //       where.locationId = { [Op.in]: creator.locationIds };
// // // //     }

// // // //     // NEW - auto-expiry for stale "requested" bookings. A booking that
// // // //     // was only ever "requested" (never confirmed) and whose eventDate
// // // //     // has already passed has no reason to keep showing as "Pending"
// // // //     // forever - the event date it was requested for is gone, there's
// // // //     // nothing left to accept. There's no cron/scheduled job anywhere
// // // //     // in this app, so rather than add one, this runs as a side effect
// // // //     // of every listBookings call: any "requested" row in the same
// // // //     // tenant/location scope this caller can already see, with
// // // //     // eventDate before today (IST), is flipped to "cancelled" right
// // // //     // here, before the SELECT below runs - so the caller always gets
// // // //     // fresh, already-corrected statuses, same call, no separate step.
// // // //     // This is the ONLY automatic status transition in the whole
// // // //     // booking flow - "confirmed" bookings never auto-change; completing
// // // //     // or cancelling those is still always an explicit admin action via
// // // //     // PATCH /:id/complete or /:id/cancel.
// // // //     await Booking.update(
// // // //       { status: "cancelled" },
// // // //       {
// // // //         where: {
// // // //           ...where,
// // // //           status: "requested",
// // // //           eventDate: { [Op.lt]: istTodayISO() },
// // // //         },
// // // //       },
// // // //     );

// // // //     if (filters.status) where.status = filters.status;
// // // //     if (filters.customerId) where.customerId = filters.customerId;

// // // //     if (filters.startDate && filters.endDate) {
// // // //       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
// // // //     } else if (filters.startDate) {
// // // //       where.eventDate = { [Op.gte]: filters.startDate };
// // // //     } else if (filters.endDate) {
// // // //       where.eventDate = { [Op.lte]: filters.endDate };
// // // //     }

// // // //     const bookings = await Booking.findAll({
// // // //       where,
// // // //       include: BOOKING_INCLUDES,
// // // //       // NEW - when a caller caps the result with `limit`, order by
// // // //       // most-recently-submitted first instead of by event date. The
// // // //       // one caller that uses `limit` (the dashboard's "New Party
// // // //       // Requests" widget) wants the latest requests, not whichever
// // // //       // ones happen to have the earliest event date - ordering by
// // // //       // eventDate could otherwise push a just-submitted request out
// // // //       // of the capped result behind older requests for closer dates.
// // // //       order: filters.limit
// // // //         ? [["createdAt", "DESC"]]
// // // //         : [
// // // //             ["eventDate", "ASC"],
// // // //             ["startTime", "ASC"],
// // // //           ],
// // // //       ...(filters.limit ? { limit: filters.limit } : {}),
// // // //     });

// // // //     // N+1 on payment sums is fine here - a calendar month's worth of
// // // //     // bookings is a small, bounded list, not an unbounded table scan,
// // // //     // and when a limit is used it's bounded by that instead.
// // // //     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
// // // //   }

// // // //   async getBookingById(creator: CreatorContext, bookingId: string) {
// // // //     const booking = await this.findAccessible(creator, bookingId, true);
// // // //     return this.attachPaymentSummary(booking);
// // // //   }

// // // //   private async findAccessible(
// // // //     creator: CreatorContext,
// // // //     bookingId: string,
// // // //     withIncludes = false,
// // // //   ) {
// // // //     const booking = await Booking.findOne({
// // // //       where: { id: bookingId, tenantId: creator.tenantId },
// // // //       include: withIncludes ? BOOKING_INCLUDES : undefined,
// // // //     });
// // // //     if (!booking) throw new NotFoundError("Booking not found");
// // // //     await this.assertLocationAllowed(creator, booking.locationId);

// // // //     // NEW - the same auto-expiry listBookings does for a whole list,
// // // //     // applied here too for a SINGLE booking fetched directly by id
// // // //     // (BookingDetailModal, or any of confirmBooking/updateBooking/
// // // //     // completeBooking/cancelBooking/recordPayment below, which all
// // // //     // start by calling this). Without this, a booking opened straight
// // // //     // by id (a deep link, or clicking it before any list ever
// // // //     // reloaded it) could still show stale as "requested" even past
// // // //     // its event date - and worse, confirmBooking would have let staff
// // // //     // "confirm" a request for a date that's already gone. Flipping it
// // // //     // here first means every path into a single booking sees the
// // // //     // same corrected status as the list does, and confirmBooking's
// // // //     // own `status !== "requested"` check now correctly rejects it
// // // //     // with "already cancelled" instead of allowing a stale confirm.
// // // //     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
// // // //       await booking.update({ status: "cancelled" });
// // // //     }

// // // //     return booking;
// // // //   }

// // // //   private async assertRoomAvailable(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     roomId: string,
// // // //   ) {
// // // //     const room = await PartyRoom.findOne({
// // // //       where: { id: roomId, tenantId, locationId, status: "active" },
// // // //     });
// // // //     if (!room) {
// // // //       throw new BadRequestError("That room isn't available at this branch");
// // // //     }
// // // //   }

// // // //   private async assertHostValid(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     hostId: string,
// // // //   ) {
// // // //     const host = await Employee.findOne({
// // // //       where: { id: hostId, tenantId, locationId, status: "active" },
// // // //     });
// // // //     if (!host) {
// // // //       throw new BadRequestError("That employee isn't available at this branch");
// // // //     }
// // // //   }

// // // //   private timeToMinutes(t: string): number {
// // // //     const [h, m] = t.split(":").map(Number);
// // // //     return h * 60 + m;
// // // //   }

// // // //   // The actual fix for "how can two bookings exist at the same time
// // // //   // in the same store" - checked on both create and update, since
// // // //   // changing a time or room on an existing booking can create a new
// // // //   // conflict just as easily as making a fresh one can. Two bookings
// // // //   // whose times overlap are only allowed to coexist when BOTH have a
// // // //   // different, explicitly assigned room - proof they're genuinely in
// // // //   // separate physical spaces. Anything else (same room, or either one
// // // //   // missing a room) is treated as a conflict, since there's no way to
// // // //   // be sure they're not competing for the same space.
// // // //   private async assertNoConflict(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     eventDate: string,
// // // //     startTime: string,
// // // //     durationHours: number,
// // // //     roomId: string | null | undefined,
// // // //     excludeBookingId?: string,
// // // //   ) {
// // // //     const newStart = this.timeToMinutes(startTime);
// // // //     const newEnd = newStart + Math.round(durationHours * 60);

// // // //     const where: any = {
// // // //       tenantId,
// // // //       locationId,
// // // //       eventDate,
// // // //       status: { [Op.notIn]: ["cancelled", "completed"] },
// // // //     };
// // // //     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

// // // //     const sameDayBookings = await Booking.findAll({ where });

// // // //     for (const existing of sameDayBookings) {
// // // //       const existingStart = this.timeToMinutes(existing.startTime);
// // // //       const existingEnd =
// // // //         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
// // // //       const overlaps = newStart < existingEnd && existingStart < newEnd;
// // // //       if (!overlaps) continue;

// // // //       const differentAssignedRooms =
// // // //         roomId && existing.roomId && roomId !== existing.roomId;
// // // //       if (differentAssignedRooms) continue;

// // // //       throw new ConflictError(
// // // //         `This overlaps with an existing ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h)` +
// // // //           (existing.roomId
// // // //             ? ""
// // // //             : " - assign different rooms to both bookings to allow them to run at the same time"),
// // // //       );
// // // //     }
// // // //   }

// // // //   // --- Party rooms ---

// // // //   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
// // // //     const locationId =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? data.locationId
// // // //         : creator.locationIds[0];
// // // //     if (!locationId) throw new BadRequestError("locationId is required");
// // // //     await this.assertLocationAllowed(creator, locationId);

// // // //     return PartyRoom.create({
// // // //       tenantId: creator.tenantId,
// // // //       locationId,
// // // //       name: data.name,
// // // //       capacity: data.capacity,
// // // //     } as any);
// // // //   }

// // // //   async updateRoom(
// // // //     creator: CreatorContext,
// // // //     roomId: string,
// // // //     data: UpdateRoomDTO,
// // // //   ) {
// // // //     const room = await PartyRoom.findOne({
// // // //       where: { id: roomId, tenantId: creator.tenantId },
// // // //     });
// // // //     if (!room) throw new NotFoundError("Room not found");
// // // //     await this.assertLocationAllowed(creator, room.locationId);

// // // //     await room.update({
// // // //       name: data.name ?? room.name,
// // // //       capacity: data.capacity ?? room.capacity,
// // // //       status: data.status ?? room.status,
// // // //     });
// // // //     return room;
// // // //   }

// // // //   async listRooms(creator: CreatorContext, locationId?: string) {
// // // //     const where: any = { tenantId: creator.tenantId, status: "active" };
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       if (locationId) where.locationId = locationId;
// // // //     } else {
// // // //       where.locationId = { [Op.in]: creator.locationIds };
// // // //     }
// // // //     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
// // // //   }
// // // // }

// // // // export default new BookingService();

// // // import { Op, Transaction } from "sequelize";
// // // import Booking from "../db/models/booking";
// // // import BookingPayment from "../db/models/bookingPayment";
// // // import Party from "../db/models/party";
// // // import PartyRoom from "../db/models/partyRoom";
// // // import Customer from "../db/models/customer";
// // // import Package from "../db/models/package";
// // // import Employee from "../db/models/employee";
// // // import Location from "../db/models/location";
// // // import sequelize from "../db/models/sequelize";
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreateBookingDTO,
// // //   UpdateBookingDTO,
// // //   RecordBookingPaymentDTO,
// // //   EditBookingPaymentTenderDTO,
// // //   RefundBookingPaymentDTO,
// // //   ListBookingsDTO,
// // //   RequestBookingDTO,
// // //   CreateRoomDTO,
// // //   UpdateRoomDTO,
// // //   UpdateGuestsDTO,
// // // } from "../dto/booking.dto";
// // // import expoPushService from "./expoPush.service";
// // // import cashDrawerService from "./cashDrawer.service";
// // // import { refundPaymentInTx } from "./bookingRefund.service";
// // // // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // // // (see the comment inside listBookings).
// // // import { istTodayISO } from "../utils/date.util";

// // // // MUST stay identical to the prefix CreatePartyModal.jsx / party.service.ts use
// // // // for a walk-in party's behind-the-scenes booking. A walk-in is happening NOW
// // // // in the shop, so it can never "clash" with a calendar booking or another
// // // // walk-in - the store can run any number of parties at the same time.
// // // export const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";
// // // const isAutoWalkIn = (notes?: string | null) =>
// // //   typeof notes === "string" && notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // // A customer's own auth context, distinct from staff CreatorContext -
// // // // used only by requestBooking, the app-side entry point.
// // // interface CustomerContext {
// // //   tenantId: string;
// // //   customerId: string;
// // // }

// // // const BOOKING_INCLUDES = [
// // //   {
// // //     model: Customer,
// // //     attributes: ["id", "name", "phone", "email"],
// // //   },
// // //   { model: Package, attributes: ["id", "name", "type"] },
// // //   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
// // //   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
// // //   { model: Location, attributes: ["id", "name", "address"] },
// // // ];

// // // class BookingService {
// // //   // Same pattern as every other service in this codebase.
// // //   private async assertLocationAllowed(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //   ) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only manage bookings at your own branch",
// // //       );
// // //     }
// // //   }

// // //   // Sums the payment trail rather than trusting a stored total - the
// // //   // same reasoning as every other money figure in this system:
// // //   // reconstructable from source records, never a number that can
// // //   // silently drift from what actually happened.
// // //   private async computePaymentSummary(
// // //     bookingId: string,
// // //     price: string,
// // //     transaction?: Transaction,
// // //   ) {
// // //     const payments = await BookingPayment.findAll({
// // //       where: { bookingId },
// // //       order: [["createdAt", "ASC"]],
// // //       transaction,
// // //     });
// // //     const amountPaid = payments.reduce(
// // //       (sum, p) => sum + parseFloat(p.amount),
// // //       0,
// // //     );
// // //     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
// // //     return {
// // //       payments,
// // //       amountPaid: amountPaid.toFixed(2),
// // //       balanceDue: balanceDue.toFixed(2),
// // //     };
// // //   }

// // //   private async attachPaymentSummary(booking: Booking) {
// // //     const { payments, amountPaid, balanceDue } =
// // //       await this.computePaymentSummary(booking.id, booking.price);
// // //     const plain = booking.toJSON() as any;
// // //     plain.payments = payments;
// // //     plain.amountPaid = amountPaid;
// // //     plain.balanceDue = balanceDue;
// // //     return plain;
// // //   }

// // //   // Point-in-time copy of what this package promises, captured the
// // //   // moment it's attached to a booking. See the migration's comment on
// // //   // package_snapshot for why this isn't just a live join - an old
// // //   // booking's confirmation must keep showing what was actually
// // //   // promised, even if the package is later renamed, repriced, or
// // //   // deactivated.
// // //   // private buildPackageSnapshot(pkg: Package) {
// // //   //   return {
// // //   //     id: pkg.id,
// // //   //     name: pkg.name,
// // //   //     type: pkg.type,
// // //   //     basePrice: pkg.basePrice,
// // //   //     bonusValue: pkg.bonusValue,
// // //   //     guestCount: pkg.guestCount,
// // //   //     durationHours: pkg.durationHours,
// // //   //   };
// // //   // }
// // //   private buildPackageSnapshot(pkg: Package) {
// // //     return {
// // //       id: pkg.id,
// // //       name: pkg.name,
// // //       type: pkg.type,
// // //       pricingType: pkg.pricingType,
// // //       basePrice: pkg.basePrice,
// // //       bonusValue: pkg.bonusValue,
// // //       guestCount: pkg.guestCount,
// // //       durationHours: pkg.durationHours,
// // //     };
// // //   }

// // //   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
// // //     const locationId =
// // //       creator.role === "tenant_super_admin"
// // //         ? data.locationId
// // //         : creator.locationIds[0];
// // //     if (!locationId) {
// // //       throw new BadRequestError("locationId is required");
// // //     }
// // //     await this.assertLocationAllowed(creator, locationId);

// // //     // Exactly one of these is set - the schema's refine() already
// // //     // guarantees that, this just resolves which path applies. A guest
// // //     // booking never touches the Customer table at all - no card, no
// // //     // profile, nothing searchable later, exactly as asked.
// // //     if (data.customerId) {
// // //       const customer = await Customer.findOne({
// // //         where: {
// // //           id: data.customerId,
// // //           tenantId: creator.tenantId,
// // //           deletedAt: null,
// // //         },
// // //       });
// // //       if (!customer) throw new NotFoundError("Customer not found");
// // //     }

// // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // //       throw new BadRequestError('Enter a category name when using "Other"');
// // //     }

// // //     let packageSnapshot: Record<string, any> | null = null;
// // //     if (data.packageId) {
// // //       const pkg = await Package.findOne({
// // //         where: {
// // //           id: data.packageId,
// // //           tenantId: creator.tenantId,
// // //           deletedAt: null,
// // //         },
// // //       });
// // //       if (!pkg) throw new NotFoundError("Package not found");
// // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // //     }

// // //     if (data.roomId) {
// // //       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
// // //     }

// // //     if (data.hostId) {
// // //       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
// // //     }

// // //     if (!isAutoWalkIn(data.notes)) {
// // //       await this.assertNoConflict(
// // //         creator.tenantId,
// // //         locationId,
// // //         data.eventDate,
// // //         data.startTime,
// // //         data.durationHours,
// // //         data.roomId,
// // //         undefined,
// // //         data.force,
// // //       );
// // //     }

// // //     // Staff typing this in directly IS the confirmation - there's no
// // //     // "pending review" step for a booking the store manager themselves
// // //     // created, unlike an online request nobody at the store has seen
// // //     // yet. Saves an unnecessary extra click for the common case.
// // //     const booking = await Booking.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       customerId: data.customerId || null,
// // //       guestName: data.guestName?.trim() || null,
// // //       guestPhone: data.guestPhone?.trim() || null,
// // //       category: data.category,
// // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // //       eventDate: data.eventDate,
// // //       startTime: data.startTime,
// // //       durationHours: String(data.durationHours),
// // //       guestsAdults: data.guestsAdults ?? 0,
// // //       guestsChildren: data.guestsChildren ?? 0,
// // //       packageId: data.packageId || null,
// // //       packageSnapshot,
// // //       price: String(data.price),
// // //       roomId: data.roomId || null,
// // //       hostId: data.hostId || null,
// // //       status: "confirmed",
// // //       source: "in_store",
// // //       notes: data.notes || null,
// // //       createdByUserId: creator.userId,
// // //       confirmedBy: creator.userId,
// // //       confirmedAt: new Date(),
// // //     } as any);

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // The app-side entry point. Distinct from createBooking: a customer
// // //   // never sets price/room/host, and lands as "requested" so a store
// // //   // manager reviews and confirms it (createBooking's staff-typed-it-in
// // //   // shortcut doesn't apply here - nobody at the store has seen this
// // //   // yet). Not wired to a route yet - ready the moment the customer-app
// // //   // auth middleware exists, no schema or logic changes needed.
// // //   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // //   //   const location = await Location.findOne({
// // //   //     where: { id: data.locationId, tenantId: customer.tenantId },
// // //   //   });
// // //   //   if (!location) throw new NotFoundError("Branch not found");

// // //   //   if (data.category === "other" && !data.customCategory?.trim()) {
// // //   //     throw new BadRequestError('Enter a category name when using "Other"');
// // //   //   }

// // //   //   // let price = "0";
// // //   //   // let packageSnapshot: Record<string, any> | null = null;
// // //   //   // if (data.packageId) {
// // //   //   //   const pkg = await Package.findOne({
// // //   //   //     where: {
// // //   //   //       id: data.packageId,
// // //   //   //       tenantId: customer.tenantId,
// // //   //   //       deletedAt: null,
// // //   //   //     },
// // //   //   //   });
// // //   //   //   if (!pkg) throw new NotFoundError("Package not found");
// // //   //   //   price = pkg.basePrice;
// // //   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // //   //   // }
// // //   //   let price = "0";
// // //   //   let packageSnapshot: Record<string, any> | null = null;
// // //   //   if (data.packageId) {
// // //   //     const pkg = await Package.findOne({
// // //   //       where: {
// // //   //         id: data.packageId,
// // //   //         tenantId: customer.tenantId,
// // //   //         deletedAt: null,
// // //   //       },
// // //   //     });
// // //   //     if (!pkg) throw new NotFoundError("Package not found");
// // //   //     // FIXED - this used to just take pkg.basePrice as-is, so every
// // //   //     // online request stored the flat per-child rate (e.g. "700")
// // //   //     // as if it were the whole booking's price, regardless of how
// // //   //     // many children were entered. Only children are billed - see
// // //   //     // the same rule enforced client-side in party-request.tsx.
// // //   //     const childCount = data.guestsChildren ?? 0;
// // //   //     price =
// // //   //       pkg.pricingType === "per_head"
// // //   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // //   //         : pkg.basePrice;
// // //   //     packageSnapshot = this.buildPackageSnapshot(pkg);
// // //   //   }

// // //   //   const booking = await Booking.create({
// // //   //     tenantId: customer.tenantId,
// // //   //     locationId: data.locationId,
// // //   //     customerId: customer.customerId,
// // //   //     category: data.category,
// // //   //     customCategory: data.category === "other" ? data.customCategory! : null,
// // //   //     eventDate: data.eventDate,
// // //   //     startTime: data.startTime,
// // //   //     durationHours: String(data.durationHours),
// // //   //     guestsAdults: data.guestsAdults ?? 0,
// // //   //     guestsChildren: data.guestsChildren ?? 0,
// // //   //     packageId: data.packageId || null,
// // //   //     packageSnapshot,
// // //   //     price,
// // //   //     status: "requested",
// // //   //     source: "online",
// // //   //     notes: data.notes || null,
// // //   //   } as any);

// // //   //   return booking;
// // //   // }
// // //   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // //     const location = await Location.findOne({
// // //       where: { id: data.locationId, tenantId: customer.tenantId },
// // //     });
// // //     if (!location) throw new NotFoundError("Branch not found");

// // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // //       throw new BadRequestError('Enter a category name when using "Other"');
// // //     }

// // //     // let price = "0";
// // //     // let packageSnapshot: Record<string, any> | null = null;
// // //     // if (data.packageId) {
// // //     //   const pkg = await Package.findOne({
// // //     //     where: {
// // //     //       id: data.packageId,
// // //     //       tenantId: customer.tenantId,
// // //     //       deletedAt: null,
// // //     //     },
// // //     //   });
// // //     //   if (!pkg) throw new NotFoundError("Package not found");
// // //     //   price = pkg.basePrice;
// // //     //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // //     // }
// // //     let price = "0";
// // //     let packageSnapshot: Record<string, any> | null = null;
// // //     if (data.packageId) {
// // //       const pkg = await Package.findOne({
// // //         where: {
// // //           id: data.packageId,
// // //           tenantId: customer.tenantId,
// // //           deletedAt: null,
// // //         },
// // //       });
// // //       if (!pkg) throw new NotFoundError("Package not found");
// // //       // FIXED - this used to just take pkg.basePrice as-is, so every
// // //       // online request stored the flat per-child rate (e.g. "700")
// // //       // as if it were the whole booking's price, regardless of how
// // //       // many children were entered. Only children are billed - see
// // //       // the same rule enforced client-side in party-request.tsx.
// // //       const childCount = data.guestsChildren ?? 0;
// // //       price =
// // //         pkg.pricingType === "per_head"
// // //           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // //           : pkg.basePrice;
// // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // //     }

// // //     // NEW - stops a customer from raising a second request for the
// // //     // same event date while an earlier one is still live. "Live"
// // //     // means anything except cancelled - a confirmed booking and a
// // //     // still-pending request for that date both count, since either
// // //     // way there's already a real request on file for that day.
// // //     const existingForDate = await Booking.findOne({
// // //       where: {
// // //         tenantId: customer.tenantId,
// // //         customerId: customer.customerId,
// // //         eventDate: data.eventDate,
// // //         status: { [Op.notIn]: ["cancelled"] },
// // //       },
// // //     });
// // //     if (existingForDate) {
// // //       throw new ConflictError(
// // //         "You've already submitted a request for this date - check My Bookings for its status.",
// // //       );
// // //     }

// // //     const booking = await Booking.create({
// // //       tenantId: customer.tenantId,
// // //       locationId: data.locationId,
// // //       customerId: customer.customerId,
// // //       category: data.category,
// // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // //       eventDate: data.eventDate,
// // //       startTime: data.startTime,
// // //       durationHours: String(data.durationHours),
// // //       guestsAdults: data.guestsAdults ?? 0,
// // //       guestsChildren: data.guestsChildren ?? 0,
// // //       packageId: data.packageId || null,
// // //       packageSnapshot,
// // //       price,
// // //       status: "requested",
// // //       source: "online",
// // //       notes: data.notes || null,
// // //     } as any);

// // //     return booking;
// // //   }
// // //   // Customer-facing: every booking they've ever requested, any status -
// // //   // so they can track a request from "requested" through to "confirmed",
// // //   // or see past parties. Same BOOKING_INCLUDES as the staff view.
// // //   async getMyBookings(customer: CustomerContext) {
// // //     const bookings = await Booking.findAll({
// // //       where: { tenantId: customer.tenantId, customerId: customer.customerId },
// // //       include: BOOKING_INCLUDES,
// // //       order: [
// // //         ["eventDate", "DESC"],
// // //         ["startTime", "DESC"],
// // //       ],
// // //     });
// // //     return bookings;
// // //   }

// // //   async updateBooking(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     data: UpdateBookingDTO,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);

// // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // //       throw new BadRequestError(
// // //         `Can't edit a booking that's already ${booking.status}`,
// // //       );
// // //     }

// // //     const nextCategory = data.category ?? booking.category;
// // //     const nextCustomCategory =
// // //       data.customCategory !== undefined
// // //         ? data.customCategory
// // //         : booking.customCategory;
// // //     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
// // //       throw new BadRequestError('Enter a category name when using "Other"');
// // //     }

// // //     if (data.roomId) {
// // //       await this.assertRoomAvailable(
// // //         creator.tenantId,
// // //         booking.locationId,
// // //         data.roomId,
// // //       );
// // //     }
// // //     if (data.hostId) {
// // //       await this.assertHostValid(
// // //         creator.tenantId,
// // //         booking.locationId,
// // //         data.hostId,
// // //       );
// // //     }

// // //     // Only worth re-checking when the actual scheduling inputs
// // //     // change - editing notes or guest counts can't create a new
// // //     // conflict, and re-running this on every edit would be wasted
// // //     // work for the common case.
// // //     const nextEventDate = data.eventDate ?? booking.eventDate;
// // //     const nextStartTime = data.startTime ?? booking.startTime;
// // //     const nextDurationHours =
// // //       data.durationHours ?? Number(booking.durationHours);
// // //     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
// // //     const schedulingChanged =
// // //       data.eventDate !== undefined ||
// // //       data.startTime !== undefined ||
// // //       data.durationHours !== undefined ||
// // //       data.roomId !== undefined;
// // //     if (schedulingChanged && !isAutoWalkIn(booking.notes)) {
// // //       await this.assertNoConflict(
// // //         creator.tenantId,
// // //         booking.locationId,
// // //         nextEventDate,
// // //         nextStartTime,
// // //         nextDurationHours,
// // //         nextRoomId,
// // //         booking.id,
// // //         data.force,
// // //       );
// // //     }

// // //     // Changing which package is attached means the snapshot has to
// // //     // change with it - otherwise the confirmation would keep showing
// // //     // whatever the OLD package promised. Explicitly clearing the
// // //     // package (packageId: null) clears the snapshot too, rather than
// // //     // leaving a snapshot with nothing to point at.
// // //     let packageSnapshot = booking.packageSnapshot;
// // //     if (data.packageId !== undefined) {
// // //       if (data.packageId === null) {
// // //         packageSnapshot = null;
// // //       } else {
// // //         const pkg = await Package.findOne({
// // //           where: {
// // //             id: data.packageId,
// // //             tenantId: creator.tenantId,
// // //             deletedAt: null,
// // //           },
// // //         });
// // //         if (!pkg) throw new NotFoundError("Package not found");
// // //         packageSnapshot = this.buildPackageSnapshot(pkg);
// // //       }
// // //     }

// // //     await booking.update({
// // //       category: nextCategory,
// // //       customCategory: nextCategory === "other" ? nextCustomCategory : null,
// // //       guestName:
// // //         data.guestName !== undefined
// // //           ? data.guestName.trim()
// // //           : booking.guestName,
// // //       guestPhone:
// // //         data.guestPhone !== undefined
// // //           ? data.guestPhone.trim()
// // //           : booking.guestPhone,
// // //       eventDate: nextEventDate,
// // //       startTime: nextStartTime,
// // //       durationHours: String(nextDurationHours),
// // //       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
// // //       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
// // //       packageId:
// // //         data.packageId !== undefined ? data.packageId : booking.packageId,
// // //       packageSnapshot,
// // //       price: data.price != null ? String(data.price) : booking.price,
// // //       roomId: nextRoomId,
// // //       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
// // //       notes: data.notes !== undefined ? data.notes : booking.notes,
// // //     });

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // Specifically for reviewing an online request - staff-created
// // //   // bookings are already confirmed at creation, so this mainly
// // //   // matters for the app-side flow once it exists.
// // //   // async confirmBooking(creator: CreatorContext, bookingId: string) {
// // //   //   const booking = await this.findAccessible(creator, bookingId);
// // //   //   if (booking.status !== "requested") {
// // //   //     throw new BadRequestError(
// // //   //       `Can't confirm a booking that's already ${booking.status}`,
// // //   //     );
// // //   //   }
// // //   //   // A requested booking (from the future app-side flow, or one left
// // //   //   // pending) might now conflict with something confirmed since it
// // //   //   // was made - worth catching at the moment it becomes a real
// // //   //   // commitment, same as createBooking's auto-confirm already does.
// // //   //   await this.assertNoConflict(
// // //   //     creator.tenantId,
// // //   //     booking.locationId,
// // //   //     booking.eventDate,
// // //   //     booking.startTime,
// // //   //     Number(booking.durationHours),
// // //   //     booking.roomId,
// // //   //     booking.id,
// // //   //   );
// // //   //   await booking.update({
// // //   //     status: "confirmed",
// // //   //     confirmedBy: creator.userId,
// // //   //     confirmedAt: new Date(),
// // //   //   });
// // //   //   return this.getBookingById(creator, booking.id);
// // //   // }

// // //   async confirmBooking(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     force?: boolean,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);
// // //     if (booking.status !== "requested") {
// // //       throw new BadRequestError(
// // //         `Can't confirm a booking that's already ${booking.status}`,
// // //       );
// // //     }
// // //     // A requested booking (from the future app-side flow, or one left
// // //     // pending) might now conflict with something confirmed since it
// // //     // was made - worth catching at the moment it becomes a real
// // //     // commitment, same as createBooking's auto-confirm already does.
// // //     if (!isAutoWalkIn(booking.notes)) {
// // //       await this.assertNoConflict(
// // //         creator.tenantId,
// // //         booking.locationId,
// // //         booking.eventDate,
// // //         booking.startTime,
// // //         Number(booking.durationHours),
// // //         booking.roomId,
// // //         booking.id,
// // //         force,
// // //       );
// // //     }
// // //     await booking.update({
// // //       status: "confirmed",
// // //       confirmedBy: creator.userId,
// // //       confirmedAt: new Date(),
// // //     });

// // //     // NEW - push notification the moment staff confirms it, not just
// // //     // whenever the customer next happens to open the app. Silently
// // //     // does nothing if the customer never granted push permission.
// // //     if (booking.customerId) {
// // //       const customer = await Customer.findOne({
// // //         where: { id: booking.customerId },
// // //       });
// // //       if (customer?.pushToken) {
// // //         await expoPushService.send({
// // //           to: customer.pushToken,
// // //           title: "Your booking is confirmed! 🎉",
// // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
// // //           data: { type: "booking_confirmed", bookingId: booking.id },
// // //         });
// // //       }
// // //     }

// // //     return this.getBookingById(creator, booking.id);
// // //   }
// // //   async completeBooking(creator: CreatorContext, bookingId: string) {
// // //     const booking = await this.findAccessible(creator, bookingId);
// // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // //       throw new BadRequestError(`This booking is already ${booking.status}`);
// // //     }
// // //     await booking.update({ status: "completed" });
// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // async cancelBooking(
// // //   //   creator: CreatorContext,
// // //   //   bookingId: string,
// // //   //   reason: string,
// // //   // ) {
// // //   //   if (!reason?.trim()) {
// // //   //     throw new BadRequestError(
// // //   //       "A reason is required before cancelling a booking",
// // //   //     );
// // //   //   }
// // //   //   const booking = await this.findAccessible(creator, bookingId);
// // //   //   if (booking.status === "cancelled") {
// // //   //     throw new BadRequestError("This booking is already cancelled");
// // //   //   }
// // //   //   await booking.update({
// // //   //     status: "cancelled",
// // //   //     cancelledBy: creator.userId,
// // //   //     cancelledAt: new Date(),
// // //   //     cancelledReason: reason.trim(),
// // //   //   });
// // //   //   return this.getBookingById(creator, booking.id);
// // //   // }
// // //   async cancelBooking(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     reason: string,
// // //     advanceAction?: "refund" | "keep",
// // //   ) {
// // //     if (!reason?.trim()) {
// // //       throw new BadRequestError(
// // //         "A reason is required before cancelling a booking",
// // //       );
// // //     }
// // //     const booking = await this.findAccessible(creator, bookingId);
// // //     if (booking.status === "cancelled") {
// // //       throw new BadRequestError("This booking is already cancelled");
// // //     }

// // //     // NEW - a party that is already open on this booking must be voided
// // //     // first (that also switches its cards off); cancelling only the booking
// // //     // would leave live party cards behind.
// // //     const linkedParty = await Party.findOne({
// // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // //       attributes: ["id", "status", "settledAt", "label"],
// // //     });
// // //     if (linkedParty && linkedParty.status !== "voided") {
// // //       throw new BadRequestError(
// // //         `A party ("${linkedParty.label}") is already open on this booking. Void the party first, then cancel the booking.`,
// // //       );
// // //     }

// // //     // NEW - money already taken must be dealt with explicitly, otherwise the
// // //     // reports call it "reversed" while the cash is still in the drawer.
// // //     const payments = await BookingPayment.findAll({
// // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // //     });
// // //     const paidTotal = payments.reduce((s, p) => s + Number(p.amount), 0);
// // //     if (paidTotal > 0 && !advanceAction) {
// // //       throw new BadRequestError(
// // //         `₹${paidTotal.toFixed(2)} advance was taken on this booking. Choose whether it is refunded or kept.`,
// // //       );
// // //     }

// // //     // CHANGED (Phase 1) - the drawer reversal and the cancel are ONE
// // //     // transaction now. If the cash-drawer day is closed the whole cancel rolls
// // //     // back, so books and drawer can never disagree (before, a failure half way
// // //     // through the payments could leave some reversed and the booking open).
// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       if (paidTotal > 0 && advanceAction === "refund") {
// // //         for (const p of payments) {
// // //           if (p.kind === "refund") continue;
// // //           await cashDrawerService.reverseMovementsForSourceInTx(
// // //             "booking_payment",
// // //             p.id,
// // //             creator.userId,
// // //             `Booking cancelled - advance refunded (${reason.trim()})`.slice(
// // //               0,
// // //               250,
// // //             ),
// // //             transaction,
// // //           );
// // //         }
// // //       }

// // //       await booking.update(
// // //         {
// // //           status: "cancelled",
// // //           cancelledBy: creator.userId,
// // //           cancelledAt: new Date(),
// // //           cancelledReason: reason.trim(),
// // //           advanceForfeited: paidTotal > 0 && advanceAction === "keep",
// // //         } as any,
// // //         { transaction },
// // //       );
// // //     });

// // //     // NEW - lets the customer know their booking was cancelled and
// // //     // why, rather than only finding out if they happen to open the
// // //     // app and check later.
// // //     if (booking.customerId) {
// // //       const customer = await Customer.findOne({
// // //         where: { id: booking.customerId },
// // //       });
// // //       if (customer?.pushToken) {
// // //         await expoPushService.send({
// // //           to: customer.pushToken,
// // //           title: "Your booking was cancelled",
// // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
// // //           data: { type: "booking_cancelled", bookingId: booking.id },
// // //         });
// // //       }
// // //     }

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // NEW - the guest count is a plan, not a contract: it can be corrected until
// // //   // the event is over / the bill is settled. Cashier-safe (no price override).
// // //   // If the attached package is priced per head the price follows the new
// // //   // child count - but never below what was already paid.
// // //   async updateGuests(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     data: UpdateGuestsDTO,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);
// // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // //       throw new BadRequestError(
// // //         `Can't change guests on a ${booking.status} booking`,
// // //       );
// // //     }
// // //     const linkedParty = await Party.findOne({
// // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // //       attributes: ["id", "settledAt", "status"],
// // //     });
// // //     if (linkedParty?.settledAt) {
// // //       throw new BadRequestError(
// // //         "This party is settled - guest numbers are locked",
// // //       );
// // //     }

// // //     let nextPrice = booking.price;
// // //     const snap: any = booking.packageSnapshot;
// // //     if (snap?.pricingType === "per_head" && !linkedParty) {
// // //       nextPrice = (parseFloat(snap.basePrice) * data.guestsChildren).toFixed(2);
// // //       const { amountPaid } = await this.computePaymentSummary(
// // //         booking.id,
// // //         nextPrice,
// // //       );
// // //       if (parseFloat(amountPaid) > parseFloat(nextPrice) + 0.005) {
// // //         throw new BadRequestError(
// // //           `With ${data.guestsChildren} children the total would be ₹${nextPrice}, but ₹${amountPaid} is already paid. Ask a manager to adjust.`,
// // //         );
// // //       }
// // //     }

// // //     await booking.update({
// // //       guestsAdults: data.guestsAdults,
// // //       guestsChildren: data.guestsChildren,
// // //       price: nextPrice,
// // //     });
// // //     return this.getBookingById(creator, booking.id);
// // //   }
// // //   async recordPayment(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     data: RecordBookingPaymentDTO,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);

// // //     // NEW (Phase 1) - same key again (double tap / retry) = answer the first
// // //     // attempt, never record a second payment.
// // //     if (data.clientRequestId) {
// // //       const seen = await BookingPayment.findOne({
// // //         where: {
// // //           tenantId: creator.tenantId,
// // //           clientRequestId: data.clientRequestId,
// // //         },
// // //       });
// // //       if (seen) {
// // //         if (seen.bookingId !== booking.id) {
// // //           throw new ConflictError(
// // //             "This request was already used for a different booking",
// // //           );
// // //         }
// // //         return this.getBookingById(creator, booking.id);
// // //       }
// // //     }

// // //     if (booking.status === "cancelled") {
// // //       throw new BadRequestError(
// // //         "Can't record a payment against a cancelled booking",
// // //       );
// // //     }

// // //     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
// // //     // than what was actually due (and there are no refunds to fix it later).
// // //     //  * a settled party's bill is locked - nothing more can be collected;
// // //     //  * when the booking has a price, a payment can't exceed the balance.
// // //     // A booking with price 0 ("amount to be decided later") still accepts an
// // //     // advance, exactly as before.
// // //     const linkedParty = await Party.findOne({
// // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // //       attributes: ["id", "settledAt", "status"],
// // //     });
// // //     if (linkedParty?.settledAt) {
// // //       throw new BadRequestError(
// // //         "This party is settled and its bill is locked - no more payments can be recorded",
// // //       );
// // //     }
// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       // NEW - lock the booking row, then check the balance INSIDE the same
// // //       // transaction, so two people taking an advance at the same moment can't
// // //       // together collect more than is due.
// // //       const locked = await Booking.findOne({
// // //         where: { id: booking.id, tenantId: creator.tenantId },
// // //         transaction,
// // //         lock: transaction.LOCK.UPDATE,
// // //       });
// // //       const bookingPrice = Number(locked?.price || 0);
// // //       if (bookingPrice > 0) {
// // //         const existing = await BookingPayment.findAll({
// // //           where: { tenantId: creator.tenantId, bookingId: booking.id },
// // //           attributes: ["amount"],
// // //           transaction,
// // //         });
// // //         const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
// // //         const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
// // //         if (Number(data.amount) > due + 0.005) {
// // //           throw new BadRequestError(
// // //             due > 0
// // //               ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
// // //               : "This booking is already fully paid - nothing more is due",
// // //           );
// // //         }
// // //       }
// // //       await BookingPayment.create(
// // //         {
// // //           tenantId: creator.tenantId,
// // //           bookingId: booking.id,
// // //           amount: String(data.amount),
// // //           tender: data.tender,
// // //           notes: data.notes || null,
// // //           recordedBy: creator.userId,
// // //           clientRequestId: data.clientRequestId ?? null,
// // //         } as any,
// // //         { transaction },
// // //       );
// // //     });

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // NEW (Phase 1) - undo (part of) a payment taken by mistake (wrong amount,
// // //   // wrong booking, customer changed their mind). Manager / owner only (router).
// // //   // Adds a negative "refund" row - nothing is deleted - and, for cash, takes the
// // //   // money back out of the cash drawer in the SAME transaction.
// // //   async refundPayment(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     paymentId: string,
// // //     data: RefundBookingPaymentDTO,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);

// // //     if (data.clientRequestId) {
// // //       const seen = await BookingPayment.findOne({
// // //         where: {
// // //           tenantId: creator.tenantId,
// // //           clientRequestId: data.clientRequestId,
// // //         },
// // //       });
// // //       if (seen) return this.getBookingById(creator, booking.id);
// // //     }

// // //     const linkedParty = await Party.findOne({
// // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // //       attributes: ["id", "settledAt"],
// // //     });
// // //     if (linkedParty?.settledAt) {
// // //       throw new BadRequestError(
// // //         "This party is settled and its bill is locked - a payment can't be refunded here",
// // //       );
// // //     }

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       // one refund at a time per booking, so two managers can't refund the
// // //       // same rupee together
// // //       await Booking.findOne({
// // //         where: { id: booking.id, tenantId: creator.tenantId },
// // //         transaction,
// // //         lock: transaction.LOCK.UPDATE,
// // //       });
// // //       const payment = await BookingPayment.findOne({
// // //         where: {
// // //           id: paymentId,
// // //           bookingId: booking.id,
// // //           tenantId: creator.tenantId,
// // //         },
// // //         transaction,
// // //       });
// // //       if (!payment)
// // //         throw new NotFoundError("Payment not found on this booking");
// // //       await refundPaymentInTx(
// // //         {
// // //           tenantId: creator.tenantId,
// // //           booking,
// // //           payment,
// // //           amount: data.amount,
// // //           reason: data.reason.trim(),
// // //           actorId: creator.userId,
// // //           clientRequestId: data.clientRequestId ?? null,
// // //         },
// // //         transaction,
// // //       );
// // //     });

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // Corrects a mistaken tender after the fact - advance genuinely
// // //   // taken via UPI, recorded as cash in the rush of a busy counter.
// // //   // The payment itself (amount, which booking it belongs to) is
// // //   // untouched - only the tender is corrected, with a reason on file
// // //   // and the original value preserved for audit. originalTender is
// // //   // only ever set on the FIRST edit, so a payment corrected twice
// // //   // still shows what it truly started as.
// // //   async editPaymentTender(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     paymentId: string,
// // //     data: EditBookingPaymentTenderDTO,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);

// // //     const payment = await BookingPayment.findOne({
// // //       where: {
// // //         id: paymentId,
// // //         bookingId: booking.id,
// // //         tenantId: creator.tenantId,
// // //       },
// // //     });
// // //     if (!payment) {
// // //       throw new NotFoundError("Payment not found on this booking");
// // //     }
// // //     if (payment.kind === "refund") {
// // //       throw new BadRequestError("A refund entry can't be edited");
// // //     }
// // //     const alreadyRefunded = await BookingPayment.count({
// // //       where: { tenantId: creator.tenantId, refundOfPaymentId: payment.id },
// // //     });
// // //     if (alreadyRefunded > 0) {
// // //       throw new BadRequestError(
// // //         "Part of this payment has been refunded, so its mode can't be changed",
// // //       );
// // //     }
// // //     if (payment.tender === data.newTender) {
// // //       throw new BadRequestError(
// // //         `This payment is already recorded as ${data.newTender}`,
// // //       );
// // //     }

// // //     await payment.update({
// // //       originalTender: payment.originalTender ?? payment.tender,
// // //       tender: data.newTender,
// // //       tenderEditedBy: creator.userId,
// // //       tenderEditedAt: new Date(),
// // //       tenderEditReason: data.reason,
// // //     } as any);

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
// // //     const where: any = { tenantId: creator.tenantId };

// // //     if (creator.role === "tenant_super_admin") {
// // //       if (filters.locationId) where.locationId = filters.locationId;
// // //     } else {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }

// // //     // NEW - auto-expiry for stale "requested" bookings. A booking that
// // //     // was only ever "requested" (never confirmed) and whose eventDate
// // //     // has already passed has no reason to keep showing as "Pending"
// // //     // forever - the event date it was requested for is gone, there's
// // //     // nothing left to accept. There's no cron/scheduled job anywhere
// // //     // in this app, so rather than add one, this runs as a side effect
// // //     // of every listBookings call: any "requested" row in the same
// // //     // tenant/location scope this caller can already see, with
// // //     // eventDate before today (IST), is flipped to "cancelled" right
// // //     // here, before the SELECT below runs - so the caller always gets
// // //     // fresh, already-corrected statuses, same call, no separate step.
// // //     // This is the ONLY automatic status transition in the whole
// // //     // booking flow - "confirmed" bookings never auto-change; completing
// // //     // or cancelling those is still always an explicit admin action via
// // //     // PATCH /:id/complete or /:id/cancel.
// // //     await Booking.update(
// // //       { status: "cancelled" },
// // //       {
// // //         where: {
// // //           ...where,
// // //           status: "requested",
// // //           eventDate: { [Op.lt]: istTodayISO() },
// // //           // NEW (Phase 1) - never silently cancel a request that has money on
// // //           // it: reports would call that money "reversed" while the cash is
// // //           // still in the drawer. Those stay visible for staff to decide.
// // //           [Op.and]: [
// // //             sequelize.literal(
// // //               "NOT EXISTS (SELECT 1 FROM booking_payments bp WHERE bp.booking_id = bookings.id)",
// // //             ),
// // //           ],
// // //         },
// // //       },
// // //     );

// // //     if (filters.status) where.status = filters.status;
// // //     if (filters.customerId) where.customerId = filters.customerId;

// // //     if (filters.startDate && filters.endDate) {
// // //       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
// // //     } else if (filters.startDate) {
// // //       where.eventDate = { [Op.gte]: filters.startDate };
// // //     } else if (filters.endDate) {
// // //       where.eventDate = { [Op.lte]: filters.endDate };
// // //     }

// // //     const bookings = await Booking.findAll({
// // //       where,
// // //       include: BOOKING_INCLUDES,
// // //       // NEW - when a caller caps the result with `limit`, order by
// // //       // most-recently-submitted first instead of by event date. The
// // //       // one caller that uses `limit` (the dashboard's "New Party
// // //       // Requests" widget) wants the latest requests, not whichever
// // //       // ones happen to have the earliest event date - ordering by
// // //       // eventDate could otherwise push a just-submitted request out
// // //       // of the capped result behind older requests for closer dates.
// // //       order: filters.limit
// // //         ? [["createdAt", "DESC"]]
// // //         : [
// // //             ["eventDate", "ASC"],
// // //             ["startTime", "ASC"],
// // //           ],
// // //       ...(filters.limit ? { limit: filters.limit } : {}),
// // //     });

// // //     // N+1 on payment sums is fine here - a calendar month's worth of
// // //     // bookings is a small, bounded list, not an unbounded table scan,
// // //     // and when a limit is used it's bounded by that instead.
// // //     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
// // //   }

// // //   async getBookingById(creator: CreatorContext, bookingId: string) {
// // //     const booking = await this.findAccessible(creator, bookingId, true);
// // //     return this.attachPaymentSummary(booking);
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     withIncludes = false,
// // //   ) {
// // //     const booking = await Booking.findOne({
// // //       where: { id: bookingId, tenantId: creator.tenantId },
// // //       include: withIncludes ? BOOKING_INCLUDES : undefined,
// // //     });
// // //     if (!booking) throw new NotFoundError("Booking not found");
// // //     await this.assertLocationAllowed(creator, booking.locationId);

// // //     // NEW - the same auto-expiry listBookings does for a whole list,
// // //     // applied here too for a SINGLE booking fetched directly by id
// // //     // (BookingDetailModal, or any of confirmBooking/updateBooking/
// // //     // completeBooking/cancelBooking/recordPayment below, which all
// // //     // start by calling this). Without this, a booking opened straight
// // //     // by id (a deep link, or clicking it before any list ever
// // //     // reloaded it) could still show stale as "requested" even past
// // //     // its event date - and worse, confirmBooking would have let staff
// // //     // "confirm" a request for a date that's already gone. Flipping it
// // //     // here first means every path into a single booking sees the
// // //     // same corrected status as the list does, and confirmBooking's
// // //     // own `status !== "requested"` check now correctly rejects it
// // //     // with "already cancelled" instead of allowing a stale confirm.
// // //     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
// // //       await booking.update({ status: "cancelled" });
// // //     }

// // //     return booking;
// // //   }

// // //   private async assertRoomAvailable(
// // //     tenantId: string,
// // //     locationId: string,
// // //     roomId: string,
// // //   ) {
// // //     const room = await PartyRoom.findOne({
// // //       where: { id: roomId, tenantId, locationId, status: "active" },
// // //     });
// // //     if (!room) {
// // //       throw new BadRequestError("That room isn't available at this branch");
// // //     }
// // //   }

// // //   private async assertHostValid(
// // //     tenantId: string,
// // //     locationId: string,
// // //     hostId: string,
// // //   ) {
// // //     const host = await Employee.findOne({
// // //       where: { id: hostId, tenantId, locationId, status: "active" },
// // //     });
// // //     if (!host) {
// // //       throw new BadRequestError("That employee isn't available at this branch");
// // //     }
// // //   }

// // //   private timeToMinutes(t: string): number {
// // //     const [h, m] = t.split(":").map(Number);
// // //     return h * 60 + m;
// // //   }

// // //   // The actual fix for "how can two bookings exist at the same time
// // //   // in the same store" - checked on both create and update, since
// // //   // changing a time or room on an existing booking can create a new
// // //   // conflict just as easily as making a fresh one can. Two bookings
// // //   // whose times overlap are only allowed to coexist when BOTH have a
// // //   // different, explicitly assigned room - proof they're genuinely in
// // //   // separate physical spaces. Anything else (same room, or either one
// // //   // missing a room) is treated as a conflict, since there's no way to
// // //   // be sure they're not competing for the same space.
// // //   // CHANGED - the store can run any number of parties at the same time, so a
// // //   // time overlap alone is NOT a conflict. The only thing worth warning about
// // //   // is two bookings in the SAME explicitly-assigned room at overlapping times,
// // //   // and even that can be overridden (`force`) after the manager has seen the
// // //   // warning. Walk-in parties (auto bookings) never take part in this check.
// // //   private async assertNoConflict(
// // //     tenantId: string,
// // //     locationId: string,
// // //     eventDate: string,
// // //     startTime: string,
// // //     durationHours: number,
// // //     roomId: string | null | undefined,
// // //     excludeBookingId?: string,
// // //     force?: boolean,
// // //   ) {
// // //     if (!roomId || force) return;
// // //     const newStart = this.timeToMinutes(startTime);
// // //     const newEnd = newStart + Math.round(durationHours * 60);

// // //     const where: any = {
// // //       tenantId,
// // //       locationId,
// // //       eventDate,
// // //       roomId,
// // //       status: { [Op.notIn]: ["cancelled", "completed"] },
// // //     };
// // //     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

// // //     const sameRoom = await Booking.findAll({ where });

// // //     for (const existing of sameRoom) {
// // //       if (isAutoWalkIn(existing.notes)) continue;
// // //       const existingStart = this.timeToMinutes(existing.startTime);
// // //       const existingEnd =
// // //         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
// // //       const overlaps = newStart < existingEnd && existingStart < newEnd;
// // //       if (!overlaps) continue;

// // //       throw new ConflictError(
// // //         `This room already has a ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h). Pick another room, or continue anyway.`,
// // //       );
// // //     }
// // //   }

// // //   // --- Party rooms ---

// // //   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
// // //     const locationId =
// // //       creator.role === "tenant_super_admin"
// // //         ? data.locationId
// // //         : creator.locationIds[0];
// // //     if (!locationId) throw new BadRequestError("locationId is required");
// // //     await this.assertLocationAllowed(creator, locationId);

// // //     return PartyRoom.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       name: data.name,
// // //       capacity: data.capacity,
// // //     } as any);
// // //   }

// // //   async updateRoom(
// // //     creator: CreatorContext,
// // //     roomId: string,
// // //     data: UpdateRoomDTO,
// // //   ) {
// // //     const room = await PartyRoom.findOne({
// // //       where: { id: roomId, tenantId: creator.tenantId },
// // //     });
// // //     if (!room) throw new NotFoundError("Room not found");
// // //     await this.assertLocationAllowed(creator, room.locationId);

// // //     await room.update({
// // //       name: data.name ?? room.name,
// // //       capacity: data.capacity ?? room.capacity,
// // //       status: data.status ?? room.status,
// // //     });
// // //     return room;
// // //   }

// // //   async listRooms(creator: CreatorContext, locationId?: string) {
// // //     const where: any = { tenantId: creator.tenantId, status: "active" };
// // //     if (creator.role === "tenant_super_admin") {
// // //       if (locationId) where.locationId = locationId;
// // //     } else {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
// // //   }
// // // }

// // // export default new BookingService();

// // // import { Op, Transaction } from "sequelize";
// // // import Booking from "../db/models/booking";
// // // import BookingPayment from "../db/models/bookingPayment";
// // // import Party from "../db/models/party";
// // // import PartyRoom from "../db/models/partyRoom";
// // // import Customer from "../db/models/customer";
// // // import Package from "../db/models/package";
// // // import Employee from "../db/models/employee";
// // // import Location from "../db/models/location";
// // // import sequelize from "../db/models/sequelize";
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreateBookingDTO,
// // //   UpdateBookingDTO,
// // //   RecordBookingPaymentDTO,
// // //   EditBookingPaymentTenderDTO,
// // //   ListBookingsDTO,
// // //   RequestBookingDTO,
// // //   CreateRoomDTO,
// // //   UpdateRoomDTO,
// // // } from "../dto/booking.dto";
// // // import expoPushService from "./expoPush.service";
// // // // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // // // (see the comment inside listBookings).
// // // import { istTodayISO } from "../utils/date.util";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // // A customer's own auth context, distinct from staff CreatorContext -
// // // // used only by requestBooking, the app-side entry point.
// // // interface CustomerContext {
// // //   tenantId: string;
// // //   customerId: string;
// // // }

// // // const BOOKING_INCLUDES = [
// // //   {
// // //     model: Customer,
// // //     attributes: ["id", "name", "phone", "email"],
// // //   },
// // //   { model: Package, attributes: ["id", "name", "type"] },
// // //   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
// // //   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
// // //   { model: Location, attributes: ["id", "name", "address"] },
// // // ];

// // // class BookingService {
// // //   // Same pattern as every other service in this codebase.
// // //   private async assertLocationAllowed(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //   ) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only manage bookings at your own branch",
// // //       );
// // //     }
// // //   }

// // //   // Sums the payment trail rather than trusting a stored total - the
// // //   // same reasoning as every other money figure in this system:
// // //   // reconstructable from source records, never a number that can
// // //   // silently drift from what actually happened.
// // //   private async computePaymentSummary(
// // //     bookingId: string,
// // //     price: string,
// // //     transaction?: Transaction,
// // //   ) {
// // //     const payments = await BookingPayment.findAll({
// // //       where: { bookingId },
// // //       order: [["createdAt", "ASC"]],
// // //       transaction,
// // //     });
// // //     const amountPaid = payments.reduce(
// // //       (sum, p) => sum + parseFloat(p.amount),
// // //       0,
// // //     );
// // //     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
// // //     return {
// // //       payments,
// // //       amountPaid: amountPaid.toFixed(2),
// // //       balanceDue: balanceDue.toFixed(2),
// // //     };
// // //   }

// // //   private async attachPaymentSummary(booking: Booking) {
// // //     const { payments, amountPaid, balanceDue } =
// // //       await this.computePaymentSummary(booking.id, booking.price);
// // //     const plain = booking.toJSON() as any;
// // //     plain.payments = payments;
// // //     plain.amountPaid = amountPaid;
// // //     plain.balanceDue = balanceDue;
// // //     return plain;
// // //   }

// // //   // Point-in-time copy of what this package promises, captured the
// // //   // moment it's attached to a booking. See the migration's comment on
// // //   // package_snapshot for why this isn't just a live join - an old
// // //   // booking's confirmation must keep showing what was actually
// // //   // promised, even if the package is later renamed, repriced, or
// // //   // deactivated.
// // //   // private buildPackageSnapshot(pkg: Package) {
// // //   //   return {
// // //   //     id: pkg.id,
// // //   //     name: pkg.name,
// // //   //     type: pkg.type,
// // //   //     basePrice: pkg.basePrice,
// // //   //     bonusValue: pkg.bonusValue,
// // //   //     guestCount: pkg.guestCount,
// // //   //     durationHours: pkg.durationHours,
// // //   //   };
// // //   // }
// // //   private buildPackageSnapshot(pkg: Package) {
// // //     return {
// // //       id: pkg.id,
// // //       name: pkg.name,
// // //       type: pkg.type,
// // //       pricingType: pkg.pricingType,
// // //       basePrice: pkg.basePrice,
// // //       bonusValue: pkg.bonusValue,
// // //       guestCount: pkg.guestCount,
// // //       durationHours: pkg.durationHours,
// // //     };
// // //   }

// // //   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
// // //     const locationId =
// // //       creator.role === "tenant_super_admin"
// // //         ? data.locationId
// // //         : creator.locationIds[0];
// // //     if (!locationId) {
// // //       throw new BadRequestError("locationId is required");
// // //     }
// // //     await this.assertLocationAllowed(creator, locationId);

// // //     // Exactly one of these is set - the schema's refine() already
// // //     // guarantees that, this just resolves which path applies. A guest
// // //     // booking never touches the Customer table at all - no card, no
// // //     // profile, nothing searchable later, exactly as asked.
// // //     if (data.customerId) {
// // //       const customer = await Customer.findOne({
// // //         where: {
// // //           id: data.customerId,
// // //           tenantId: creator.tenantId,
// // //           deletedAt: null,
// // //         },
// // //       });
// // //       if (!customer) throw new NotFoundError("Customer not found");
// // //     }

// // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // //       throw new BadRequestError('Enter a category name when using "Other"');
// // //     }

// // //     let packageSnapshot: Record<string, any> | null = null;
// // //     if (data.packageId) {
// // //       const pkg = await Package.findOne({
// // //         where: {
// // //           id: data.packageId,
// // //           tenantId: creator.tenantId,
// // //           deletedAt: null,
// // //         },
// // //       });
// // //       if (!pkg) throw new NotFoundError("Package not found");
// // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // //     }

// // //     if (data.roomId) {
// // //       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
// // //     }

// // //     if (data.hostId) {
// // //       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
// // //     }

// // //     await this.assertNoConflict(
// // //       creator.tenantId,
// // //       locationId,
// // //       data.eventDate,
// // //       data.startTime,
// // //       data.durationHours,
// // //       data.roomId,
// // //     );

// // //     // Staff typing this in directly IS the confirmation - there's no
// // //     // "pending review" step for a booking the store manager themselves
// // //     // created, unlike an online request nobody at the store has seen
// // //     // yet. Saves an unnecessary extra click for the common case.
// // //     const booking = await Booking.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       customerId: data.customerId || null,
// // //       guestName: data.guestName?.trim() || null,
// // //       guestPhone: data.guestPhone?.trim() || null,
// // //       category: data.category,
// // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // //       eventDate: data.eventDate,
// // //       startTime: data.startTime,
// // //       durationHours: String(data.durationHours),
// // //       guestsAdults: data.guestsAdults ?? 0,
// // //       guestsChildren: data.guestsChildren ?? 0,
// // //       packageId: data.packageId || null,
// // //       packageSnapshot,
// // //       price: String(data.price),
// // //       roomId: data.roomId || null,
// // //       hostId: data.hostId || null,
// // //       status: "confirmed",
// // //       source: "in_store",
// // //       notes: data.notes || null,
// // //       createdByUserId: creator.userId,
// // //       confirmedBy: creator.userId,
// // //       confirmedAt: new Date(),
// // //     } as any);

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // The app-side entry point. Distinct from createBooking: a customer
// // //   // never sets price/room/host, and lands as "requested" so a store
// // //   // manager reviews and confirms it (createBooking's staff-typed-it-in
// // //   // shortcut doesn't apply here - nobody at the store has seen this
// // //   // yet). Not wired to a route yet - ready the moment the customer-app
// // //   // auth middleware exists, no schema or logic changes needed.
// // //   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // //   //   const location = await Location.findOne({
// // //   //     where: { id: data.locationId, tenantId: customer.tenantId },
// // //   //   });
// // //   //   if (!location) throw new NotFoundError("Branch not found");

// // //   //   if (data.category === "other" && !data.customCategory?.trim()) {
// // //   //     throw new BadRequestError('Enter a category name when using "Other"');
// // //   //   }

// // //   //   // let price = "0";
// // //   //   // let packageSnapshot: Record<string, any> | null = null;
// // //   //   // if (data.packageId) {
// // //   //   //   const pkg = await Package.findOne({
// // //   //   //     where: {
// // //   //   //       id: data.packageId,
// // //   //   //       tenantId: customer.tenantId,
// // //   //   //       deletedAt: null,
// // //   //   //     },
// // //   //   //   });
// // //   //   //   if (!pkg) throw new NotFoundError("Package not found");
// // //   //   //   price = pkg.basePrice;
// // //   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // //   //   // }
// // //   //   let price = "0";
// // //   //   let packageSnapshot: Record<string, any> | null = null;
// // //   //   if (data.packageId) {
// // //   //     const pkg = await Package.findOne({
// // //   //       where: {
// // //   //         id: data.packageId,
// // //   //         tenantId: customer.tenantId,
// // //   //         deletedAt: null,
// // //   //       },
// // //   //     });
// // //   //     if (!pkg) throw new NotFoundError("Package not found");
// // //   //     // FIXED - this used to just take pkg.basePrice as-is, so every
// // //   //     // online request stored the flat per-child rate (e.g. "700")
// // //   //     // as if it were the whole booking's price, regardless of how
// // //   //     // many children were entered. Only children are billed - see
// // //   //     // the same rule enforced client-side in party-request.tsx.
// // //   //     const childCount = data.guestsChildren ?? 0;
// // //   //     price =
// // //   //       pkg.pricingType === "per_head"
// // //   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // //   //         : pkg.basePrice;
// // //   //     packageSnapshot = this.buildPackageSnapshot(pkg);
// // //   //   }

// // //   //   const booking = await Booking.create({
// // //   //     tenantId: customer.tenantId,
// // //   //     locationId: data.locationId,
// // //   //     customerId: customer.customerId,
// // //   //     category: data.category,
// // //   //     customCategory: data.category === "other" ? data.customCategory! : null,
// // //   //     eventDate: data.eventDate,
// // //   //     startTime: data.startTime,
// // //   //     durationHours: String(data.durationHours),
// // //   //     guestsAdults: data.guestsAdults ?? 0,
// // //   //     guestsChildren: data.guestsChildren ?? 0,
// // //   //     packageId: data.packageId || null,
// // //   //     packageSnapshot,
// // //   //     price,
// // //   //     status: "requested",
// // //   //     source: "online",
// // //   //     notes: data.notes || null,
// // //   //   } as any);

// // //   //   return booking;
// // //   // }
// // //   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// // //     const location = await Location.findOne({
// // //       where: { id: data.locationId, tenantId: customer.tenantId },
// // //     });
// // //     if (!location) throw new NotFoundError("Branch not found");

// // //     if (data.category === "other" && !data.customCategory?.trim()) {
// // //       throw new BadRequestError('Enter a category name when using "Other"');
// // //     }

// // //     // let price = "0";
// // //     // let packageSnapshot: Record<string, any> | null = null;
// // //     // if (data.packageId) {
// // //     //   const pkg = await Package.findOne({
// // //     //     where: {
// // //     //       id: data.packageId,
// // //     //       tenantId: customer.tenantId,
// // //     //       deletedAt: null,
// // //     //     },
// // //     //   });
// // //     //   if (!pkg) throw new NotFoundError("Package not found");
// // //     //   price = pkg.basePrice;
// // //     //   packageSnapshot = this.buildPackageSnapshot(pkg);
// // //     // }
// // //     let price = "0";
// // //     let packageSnapshot: Record<string, any> | null = null;
// // //     if (data.packageId) {
// // //       const pkg = await Package.findOne({
// // //         where: {
// // //           id: data.packageId,
// // //           tenantId: customer.tenantId,
// // //           deletedAt: null,
// // //         },
// // //       });
// // //       if (!pkg) throw new NotFoundError("Package not found");
// // //       // FIXED - this used to just take pkg.basePrice as-is, so every
// // //       // online request stored the flat per-child rate (e.g. "700")
// // //       // as if it were the whole booking's price, regardless of how
// // //       // many children were entered. Only children are billed - see
// // //       // the same rule enforced client-side in party-request.tsx.
// // //       const childCount = data.guestsChildren ?? 0;
// // //       price =
// // //         pkg.pricingType === "per_head"
// // //           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// // //           : pkg.basePrice;
// // //       packageSnapshot = this.buildPackageSnapshot(pkg);
// // //     }

// // //     // NEW - stops a customer from raising a second request for the
// // //     // same event date while an earlier one is still live. "Live"
// // //     // means anything except cancelled - a confirmed booking and a
// // //     // still-pending request for that date both count, since either
// // //     // way there's already a real request on file for that day.
// // //     const existingForDate = await Booking.findOne({
// // //       where: {
// // //         tenantId: customer.tenantId,
// // //         customerId: customer.customerId,
// // //         eventDate: data.eventDate,
// // //         status: { [Op.notIn]: ["cancelled"] },
// // //       },
// // //     });
// // //     if (existingForDate) {
// // //       throw new ConflictError(
// // //         "You've already submitted a request for this date - check My Bookings for its status.",
// // //       );
// // //     }

// // //     const booking = await Booking.create({
// // //       tenantId: customer.tenantId,
// // //       locationId: data.locationId,
// // //       customerId: customer.customerId,
// // //       category: data.category,
// // //       customCategory: data.category === "other" ? data.customCategory! : null,
// // //       eventDate: data.eventDate,
// // //       startTime: data.startTime,
// // //       durationHours: String(data.durationHours),
// // //       guestsAdults: data.guestsAdults ?? 0,
// // //       guestsChildren: data.guestsChildren ?? 0,
// // //       packageId: data.packageId || null,
// // //       packageSnapshot,
// // //       price,
// // //       status: "requested",
// // //       source: "online",
// // //       notes: data.notes || null,
// // //     } as any);

// // //     return booking;
// // //   }
// // //   // Customer-facing: every booking they've ever requested, any status -
// // //   // so they can track a request from "requested" through to "confirmed",
// // //   // or see past parties. Same BOOKING_INCLUDES as the staff view.
// // //   async getMyBookings(customer: CustomerContext) {
// // //     const bookings = await Booking.findAll({
// // //       where: { tenantId: customer.tenantId, customerId: customer.customerId },
// // //       include: BOOKING_INCLUDES,
// // //       order: [
// // //         ["eventDate", "DESC"],
// // //         ["startTime", "DESC"],
// // //       ],
// // //     });
// // //     return bookings;
// // //   }

// // //   async updateBooking(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     data: UpdateBookingDTO,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);

// // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // //       throw new BadRequestError(
// // //         `Can't edit a booking that's already ${booking.status}`,
// // //       );
// // //     }

// // //     const nextCategory = data.category ?? booking.category;
// // //     const nextCustomCategory =
// // //       data.customCategory !== undefined
// // //         ? data.customCategory
// // //         : booking.customCategory;
// // //     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
// // //       throw new BadRequestError('Enter a category name when using "Other"');
// // //     }

// // //     if (data.roomId) {
// // //       await this.assertRoomAvailable(
// // //         creator.tenantId,
// // //         booking.locationId,
// // //         data.roomId,
// // //       );
// // //     }
// // //     if (data.hostId) {
// // //       await this.assertHostValid(
// // //         creator.tenantId,
// // //         booking.locationId,
// // //         data.hostId,
// // //       );
// // //     }

// // //     // Only worth re-checking when the actual scheduling inputs
// // //     // change - editing notes or guest counts can't create a new
// // //     // conflict, and re-running this on every edit would be wasted
// // //     // work for the common case.
// // //     const nextEventDate = data.eventDate ?? booking.eventDate;
// // //     const nextStartTime = data.startTime ?? booking.startTime;
// // //     const nextDurationHours =
// // //       data.durationHours ?? Number(booking.durationHours);
// // //     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
// // //     const schedulingChanged =
// // //       data.eventDate !== undefined ||
// // //       data.startTime !== undefined ||
// // //       data.durationHours !== undefined ||
// // //       data.roomId !== undefined;
// // //     if (schedulingChanged) {
// // //       await this.assertNoConflict(
// // //         creator.tenantId,
// // //         booking.locationId,
// // //         nextEventDate,
// // //         nextStartTime,
// // //         nextDurationHours,
// // //         nextRoomId,
// // //         booking.id,
// // //       );
// // //     }

// // //     // Changing which package is attached means the snapshot has to
// // //     // change with it - otherwise the confirmation would keep showing
// // //     // whatever the OLD package promised. Explicitly clearing the
// // //     // package (packageId: null) clears the snapshot too, rather than
// // //     // leaving a snapshot with nothing to point at.
// // //     let packageSnapshot = booking.packageSnapshot;
// // //     if (data.packageId !== undefined) {
// // //       if (data.packageId === null) {
// // //         packageSnapshot = null;
// // //       } else {
// // //         const pkg = await Package.findOne({
// // //           where: {
// // //             id: data.packageId,
// // //             tenantId: creator.tenantId,
// // //             deletedAt: null,
// // //           },
// // //         });
// // //         if (!pkg) throw new NotFoundError("Package not found");
// // //         packageSnapshot = this.buildPackageSnapshot(pkg);
// // //       }
// // //     }

// // //     await booking.update({
// // //       category: nextCategory,
// // //       customCategory: nextCategory === "other" ? nextCustomCategory : null,
// // //       guestName:
// // //         data.guestName !== undefined
// // //           ? data.guestName.trim()
// // //           : booking.guestName,
// // //       guestPhone:
// // //         data.guestPhone !== undefined
// // //           ? data.guestPhone.trim()
// // //           : booking.guestPhone,
// // //       eventDate: nextEventDate,
// // //       startTime: nextStartTime,
// // //       durationHours: String(nextDurationHours),
// // //       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
// // //       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
// // //       packageId:
// // //         data.packageId !== undefined ? data.packageId : booking.packageId,
// // //       packageSnapshot,
// // //       price: data.price != null ? String(data.price) : booking.price,
// // //       roomId: nextRoomId,
// // //       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
// // //       notes: data.notes !== undefined ? data.notes : booking.notes,
// // //     });

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // Specifically for reviewing an online request - staff-created
// // //   // bookings are already confirmed at creation, so this mainly
// // //   // matters for the app-side flow once it exists.
// // //   // async confirmBooking(creator: CreatorContext, bookingId: string) {
// // //   //   const booking = await this.findAccessible(creator, bookingId);
// // //   //   if (booking.status !== "requested") {
// // //   //     throw new BadRequestError(
// // //   //       `Can't confirm a booking that's already ${booking.status}`,
// // //   //     );
// // //   //   }
// // //   //   // A requested booking (from the future app-side flow, or one left
// // //   //   // pending) might now conflict with something confirmed since it
// // //   //   // was made - worth catching at the moment it becomes a real
// // //   //   // commitment, same as createBooking's auto-confirm already does.
// // //   //   await this.assertNoConflict(
// // //   //     creator.tenantId,
// // //   //     booking.locationId,
// // //   //     booking.eventDate,
// // //   //     booking.startTime,
// // //   //     Number(booking.durationHours),
// // //   //     booking.roomId,
// // //   //     booking.id,
// // //   //   );
// // //   //   await booking.update({
// // //   //     status: "confirmed",
// // //   //     confirmedBy: creator.userId,
// // //   //     confirmedAt: new Date(),
// // //   //   });
// // //   //   return this.getBookingById(creator, booking.id);
// // //   // }

// // //   async confirmBooking(creator: CreatorContext, bookingId: string) {
// // //     const booking = await this.findAccessible(creator, bookingId);
// // //     if (booking.status !== "requested") {
// // //       throw new BadRequestError(
// // //         `Can't confirm a booking that's already ${booking.status}`,
// // //       );
// // //     }
// // //     // A requested booking (from the future app-side flow, or one left
// // //     // pending) might now conflict with something confirmed since it
// // //     // was made - worth catching at the moment it becomes a real
// // //     // commitment, same as createBooking's auto-confirm already does.
// // //     await this.assertNoConflict(
// // //       creator.tenantId,
// // //       booking.locationId,
// // //       booking.eventDate,
// // //       booking.startTime,
// // //       Number(booking.durationHours),
// // //       booking.roomId,
// // //       booking.id,
// // //     );
// // //     await booking.update({
// // //       status: "confirmed",
// // //       confirmedBy: creator.userId,
// // //       confirmedAt: new Date(),
// // //     });

// // //     // NEW - push notification the moment staff confirms it, not just
// // //     // whenever the customer next happens to open the app. Silently
// // //     // does nothing if the customer never granted push permission.
// // //     if (booking.customerId) {
// // //       const customer = await Customer.findOne({
// // //         where: { id: booking.customerId },
// // //       });
// // //       if (customer?.pushToken) {
// // //         await expoPushService.send({
// // //           to: customer.pushToken,
// // //           title: "Your booking is confirmed! 🎉",
// // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
// // //           data: { type: "booking_confirmed", bookingId: booking.id },
// // //         });
// // //       }
// // //     }

// // //     return this.getBookingById(creator, booking.id);
// // //   }
// // //   async completeBooking(creator: CreatorContext, bookingId: string) {
// // //     const booking = await this.findAccessible(creator, bookingId);
// // //     if (booking.status === "cancelled" || booking.status === "completed") {
// // //       throw new BadRequestError(`This booking is already ${booking.status}`);
// // //     }
// // //     await booking.update({ status: "completed" });
// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // async cancelBooking(
// // //   //   creator: CreatorContext,
// // //   //   bookingId: string,
// // //   //   reason: string,
// // //   // ) {
// // //   //   if (!reason?.trim()) {
// // //   //     throw new BadRequestError(
// // //   //       "A reason is required before cancelling a booking",
// // //   //     );
// // //   //   }
// // //   //   const booking = await this.findAccessible(creator, bookingId);
// // //   //   if (booking.status === "cancelled") {
// // //   //     throw new BadRequestError("This booking is already cancelled");
// // //   //   }
// // //   //   await booking.update({
// // //   //     status: "cancelled",
// // //   //     cancelledBy: creator.userId,
// // //   //     cancelledAt: new Date(),
// // //   //     cancelledReason: reason.trim(),
// // //   //   });
// // //   //   return this.getBookingById(creator, booking.id);
// // //   // }
// // //   async cancelBooking(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     reason: string,
// // //   ) {
// // //     if (!reason?.trim()) {
// // //       throw new BadRequestError(
// // //         "A reason is required before cancelling a booking",
// // //       );
// // //     }
// // //     const booking = await this.findAccessible(creator, bookingId);
// // //     if (booking.status === "cancelled") {
// // //       throw new BadRequestError("This booking is already cancelled");
// // //     }
// // //     await booking.update({
// // //       status: "cancelled",
// // //       cancelledBy: creator.userId,
// // //       cancelledAt: new Date(),
// // //       cancelledReason: reason.trim(),
// // //     });

// // //     // NEW - lets the customer know their booking was cancelled and
// // //     // why, rather than only finding out if they happen to open the
// // //     // app and check later.
// // //     if (booking.customerId) {
// // //       const customer = await Customer.findOne({
// // //         where: { id: booking.customerId },
// // //       });
// // //       if (customer?.pushToken) {
// // //         await expoPushService.send({
// // //           to: customer.pushToken,
// // //           title: "Your booking was cancelled",
// // //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
// // //           data: { type: "booking_cancelled", bookingId: booking.id },
// // //         });
// // //       }
// // //     }

// // //     return this.getBookingById(creator, booking.id);
// // //   }
// // //   async recordPayment(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     data: RecordBookingPaymentDTO,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);
// // //     if (booking.status === "cancelled") {
// // //       throw new BadRequestError(
// // //         "Can't record a payment against a cancelled booking",
// // //       );
// // //     }

// // //     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
// // //     // than what was actually due (and there are no refunds to fix it later).
// // //     //  * a settled party's bill is locked - nothing more can be collected;
// // //     //  * when the booking has a price, a payment can't exceed the balance.
// // //     // A booking with price 0 ("amount to be decided later") still accepts an
// // //     // advance, exactly as before.
// // //     const linkedParty = await Party.findOne({
// // //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// // //       attributes: ["id", "settledAt", "status"],
// // //     });
// // //     if (linkedParty?.settledAt) {
// // //       throw new BadRequestError(
// // //         "This party is settled and its bill is locked - no more payments can be recorded",
// // //       );
// // //     }
// // //     const bookingPrice = Number(booking.price || 0);
// // //     if (bookingPrice > 0) {
// // //       const existing = await BookingPayment.findAll({
// // //         where: { tenantId: creator.tenantId, bookingId: booking.id },
// // //         attributes: ["amount"],
// // //       });
// // //       const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
// // //       const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
// // //       if (Number(data.amount) > due + 0.005) {
// // //         throw new BadRequestError(
// // //           due > 0
// // //             ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
// // //             : "This booking is already fully paid - nothing more is due",
// // //         );
// // //       }
// // //     }

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       await BookingPayment.create(
// // //         {
// // //           tenantId: creator.tenantId,
// // //           bookingId: booking.id,
// // //           amount: String(data.amount),
// // //           tender: data.tender,
// // //           notes: data.notes || null,
// // //           recordedBy: creator.userId,
// // //         } as any,
// // //         { transaction },
// // //       );
// // //     });

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   // Corrects a mistaken tender after the fact - advance genuinely
// // //   // taken via UPI, recorded as cash in the rush of a busy counter.
// // //   // The payment itself (amount, which booking it belongs to) is
// // //   // untouched - only the tender is corrected, with a reason on file
// // //   // and the original value preserved for audit. originalTender is
// // //   // only ever set on the FIRST edit, so a payment corrected twice
// // //   // still shows what it truly started as.
// // //   async editPaymentTender(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     paymentId: string,
// // //     data: EditBookingPaymentTenderDTO,
// // //   ) {
// // //     const booking = await this.findAccessible(creator, bookingId);

// // //     const payment = await BookingPayment.findOne({
// // //       where: {
// // //         id: paymentId,
// // //         bookingId: booking.id,
// // //         tenantId: creator.tenantId,
// // //       },
// // //     });
// // //     if (!payment) {
// // //       throw new NotFoundError("Payment not found on this booking");
// // //     }
// // //     if (payment.tender === data.newTender) {
// // //       throw new BadRequestError(
// // //         `This payment is already recorded as ${data.newTender}`,
// // //       );
// // //     }

// // //     await payment.update({
// // //       originalTender: payment.originalTender ?? payment.tender,
// // //       tender: data.newTender,
// // //       tenderEditedBy: creator.userId,
// // //       tenderEditedAt: new Date(),
// // //       tenderEditReason: data.reason,
// // //     } as any);

// // //     return this.getBookingById(creator, booking.id);
// // //   }

// // //   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
// // //     const where: any = { tenantId: creator.tenantId };

// // //     if (creator.role === "tenant_super_admin") {
// // //       if (filters.locationId) where.locationId = filters.locationId;
// // //     } else {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }

// // //     // NEW - auto-expiry for stale "requested" bookings. A booking that
// // //     // was only ever "requested" (never confirmed) and whose eventDate
// // //     // has already passed has no reason to keep showing as "Pending"
// // //     // forever - the event date it was requested for is gone, there's
// // //     // nothing left to accept. There's no cron/scheduled job anywhere
// // //     // in this app, so rather than add one, this runs as a side effect
// // //     // of every listBookings call: any "requested" row in the same
// // //     // tenant/location scope this caller can already see, with
// // //     // eventDate before today (IST), is flipped to "cancelled" right
// // //     // here, before the SELECT below runs - so the caller always gets
// // //     // fresh, already-corrected statuses, same call, no separate step.
// // //     // This is the ONLY automatic status transition in the whole
// // //     // booking flow - "confirmed" bookings never auto-change; completing
// // //     // or cancelling those is still always an explicit admin action via
// // //     // PATCH /:id/complete or /:id/cancel.
// // //     await Booking.update(
// // //       { status: "cancelled" },
// // //       {
// // //         where: {
// // //           ...where,
// // //           status: "requested",
// // //           eventDate: { [Op.lt]: istTodayISO() },
// // //         },
// // //       },
// // //     );

// // //     if (filters.status) where.status = filters.status;
// // //     if (filters.customerId) where.customerId = filters.customerId;

// // //     if (filters.startDate && filters.endDate) {
// // //       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
// // //     } else if (filters.startDate) {
// // //       where.eventDate = { [Op.gte]: filters.startDate };
// // //     } else if (filters.endDate) {
// // //       where.eventDate = { [Op.lte]: filters.endDate };
// // //     }

// // //     const bookings = await Booking.findAll({
// // //       where,
// // //       include: BOOKING_INCLUDES,
// // //       // NEW - when a caller caps the result with `limit`, order by
// // //       // most-recently-submitted first instead of by event date. The
// // //       // one caller that uses `limit` (the dashboard's "New Party
// // //       // Requests" widget) wants the latest requests, not whichever
// // //       // ones happen to have the earliest event date - ordering by
// // //       // eventDate could otherwise push a just-submitted request out
// // //       // of the capped result behind older requests for closer dates.
// // //       order: filters.limit
// // //         ? [["createdAt", "DESC"]]
// // //         : [
// // //             ["eventDate", "ASC"],
// // //             ["startTime", "ASC"],
// // //           ],
// // //       ...(filters.limit ? { limit: filters.limit } : {}),
// // //     });

// // //     // N+1 on payment sums is fine here - a calendar month's worth of
// // //     // bookings is a small, bounded list, not an unbounded table scan,
// // //     // and when a limit is used it's bounded by that instead.
// // //     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
// // //   }

// // //   async getBookingById(creator: CreatorContext, bookingId: string) {
// // //     const booking = await this.findAccessible(creator, bookingId, true);
// // //     return this.attachPaymentSummary(booking);
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     bookingId: string,
// // //     withIncludes = false,
// // //   ) {
// // //     const booking = await Booking.findOne({
// // //       where: { id: bookingId, tenantId: creator.tenantId },
// // //       include: withIncludes ? BOOKING_INCLUDES : undefined,
// // //     });
// // //     if (!booking) throw new NotFoundError("Booking not found");
// // //     await this.assertLocationAllowed(creator, booking.locationId);

// // //     // NEW - the same auto-expiry listBookings does for a whole list,
// // //     // applied here too for a SINGLE booking fetched directly by id
// // //     // (BookingDetailModal, or any of confirmBooking/updateBooking/
// // //     // completeBooking/cancelBooking/recordPayment below, which all
// // //     // start by calling this). Without this, a booking opened straight
// // //     // by id (a deep link, or clicking it before any list ever
// // //     // reloaded it) could still show stale as "requested" even past
// // //     // its event date - and worse, confirmBooking would have let staff
// // //     // "confirm" a request for a date that's already gone. Flipping it
// // //     // here first means every path into a single booking sees the
// // //     // same corrected status as the list does, and confirmBooking's
// // //     // own `status !== "requested"` check now correctly rejects it
// // //     // with "already cancelled" instead of allowing a stale confirm.
// // //     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
// // //       await booking.update({ status: "cancelled" });
// // //     }

// // //     return booking;
// // //   }

// // //   private async assertRoomAvailable(
// // //     tenantId: string,
// // //     locationId: string,
// // //     roomId: string,
// // //   ) {
// // //     const room = await PartyRoom.findOne({
// // //       where: { id: roomId, tenantId, locationId, status: "active" },
// // //     });
// // //     if (!room) {
// // //       throw new BadRequestError("That room isn't available at this branch");
// // //     }
// // //   }

// // //   private async assertHostValid(
// // //     tenantId: string,
// // //     locationId: string,
// // //     hostId: string,
// // //   ) {
// // //     const host = await Employee.findOne({
// // //       where: { id: hostId, tenantId, locationId, status: "active" },
// // //     });
// // //     if (!host) {
// // //       throw new BadRequestError("That employee isn't available at this branch");
// // //     }
// // //   }

// // //   private timeToMinutes(t: string): number {
// // //     const [h, m] = t.split(":").map(Number);
// // //     return h * 60 + m;
// // //   }

// // //   // The actual fix for "how can two bookings exist at the same time
// // //   // in the same store" - checked on both create and update, since
// // //   // changing a time or room on an existing booking can create a new
// // //   // conflict just as easily as making a fresh one can. Two bookings
// // //   // whose times overlap are only allowed to coexist when BOTH have a
// // //   // different, explicitly assigned room - proof they're genuinely in
// // //   // separate physical spaces. Anything else (same room, or either one
// // //   // missing a room) is treated as a conflict, since there's no way to
// // //   // be sure they're not competing for the same space.
// // //   private async assertNoConflict(
// // //     tenantId: string,
// // //     locationId: string,
// // //     eventDate: string,
// // //     startTime: string,
// // //     durationHours: number,
// // //     roomId: string | null | undefined,
// // //     excludeBookingId?: string,
// // //   ) {
// // //     const newStart = this.timeToMinutes(startTime);
// // //     const newEnd = newStart + Math.round(durationHours * 60);

// // //     const where: any = {
// // //       tenantId,
// // //       locationId,
// // //       eventDate,
// // //       status: { [Op.notIn]: ["cancelled", "completed"] },
// // //     };
// // //     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

// // //     const sameDayBookings = await Booking.findAll({ where });

// // //     for (const existing of sameDayBookings) {
// // //       const existingStart = this.timeToMinutes(existing.startTime);
// // //       const existingEnd =
// // //         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
// // //       const overlaps = newStart < existingEnd && existingStart < newEnd;
// // //       if (!overlaps) continue;

// // //       const differentAssignedRooms =
// // //         roomId && existing.roomId && roomId !== existing.roomId;
// // //       if (differentAssignedRooms) continue;

// // //       throw new ConflictError(
// // //         `This overlaps with an existing ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h)` +
// // //           (existing.roomId
// // //             ? ""
// // //             : " - assign different rooms to both bookings to allow them to run at the same time"),
// // //       );
// // //     }
// // //   }

// // //   // --- Party rooms ---

// // //   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
// // //     const locationId =
// // //       creator.role === "tenant_super_admin"
// // //         ? data.locationId
// // //         : creator.locationIds[0];
// // //     if (!locationId) throw new BadRequestError("locationId is required");
// // //     await this.assertLocationAllowed(creator, locationId);

// // //     return PartyRoom.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       name: data.name,
// // //       capacity: data.capacity,
// // //     } as any);
// // //   }

// // //   async updateRoom(
// // //     creator: CreatorContext,
// // //     roomId: string,
// // //     data: UpdateRoomDTO,
// // //   ) {
// // //     const room = await PartyRoom.findOne({
// // //       where: { id: roomId, tenantId: creator.tenantId },
// // //     });
// // //     if (!room) throw new NotFoundError("Room not found");
// // //     await this.assertLocationAllowed(creator, room.locationId);

// // //     await room.update({
// // //       name: data.name ?? room.name,
// // //       capacity: data.capacity ?? room.capacity,
// // //       status: data.status ?? room.status,
// // //     });
// // //     return room;
// // //   }

// // //   async listRooms(creator: CreatorContext, locationId?: string) {
// // //     const where: any = { tenantId: creator.tenantId, status: "active" };
// // //     if (creator.role === "tenant_super_admin") {
// // //       if (locationId) where.locationId = locationId;
// // //     } else {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
// // //   }
// // // }

// // // export default new BookingService();

// // import { Op, Transaction } from "sequelize";
// // import Booking from "../db/models/booking";
// // import BookingPayment from "../db/models/bookingPayment";
// // import Party from "../db/models/party";
// // import PartyRoom from "../db/models/partyRoom";
// // import Customer from "../db/models/customer";
// // import Package from "../db/models/package";
// // import Employee from "../db/models/employee";
// // import Location from "../db/models/location";
// // import sequelize from "../db/models/sequelize";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreateBookingDTO,
// //   UpdateBookingDTO,
// //   RecordBookingPaymentDTO,
// //   EditBookingPaymentTenderDTO,
// //   RefundBookingPaymentDTO,
// //   ListBookingsDTO,
// //   RequestBookingDTO,
// //   CreateRoomDTO,
// //   UpdateRoomDTO,
// //   UpdateGuestsDTO,
// // } from "../dto/booking.dto";
// // import expoPushService from "./expoPush.service";
// // import cashDrawerService from "./cashDrawer.service";
// // import {
// //   refundPaymentInTx,
// //   refundAmountInTx,
// //   netPaidOnBooking,
// // } from "./bookingRefund.service";
// // // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // // (see the comment inside listBookings).
// // import { istTodayISO } from "../utils/date.util";

// // // MUST stay identical to the prefix CreatePartyModal.jsx / party.service.ts use
// // // for a walk-in party's behind-the-scenes booking. A walk-in is happening NOW
// // // in the shop, so it can never "clash" with a calendar booking or another
// // // walk-in - the store can run any number of parties at the same time.
// // export const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";
// // const isAutoWalkIn = (notes?: string | null) =>
// //   typeof notes === "string" && notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // A customer's own auth context, distinct from staff CreatorContext -
// // // used only by requestBooking, the app-side entry point.
// // interface CustomerContext {
// //   tenantId: string;
// //   customerId: string;
// // }

// // const BOOKING_INCLUDES = [
// //   {
// //     model: Customer,
// //     attributes: ["id", "name", "phone", "email"],
// //   },
// //   { model: Package, attributes: ["id", "name", "type"] },
// //   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
// //   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
// //   { model: Location, attributes: ["id", "name", "address"] },
// // ];

// // class BookingService {
// //   // Same pattern as every other service in this codebase.
// //   private async assertLocationAllowed(
// //     creator: CreatorContext,
// //     locationId: string,
// //   ) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage bookings at your own branch",
// //       );
// //     }
// //   }

// //   // Sums the payment trail rather than trusting a stored total - the
// //   // same reasoning as every other money figure in this system:
// //   // reconstructable from source records, never a number that can
// //   // silently drift from what actually happened.
// //   private async computePaymentSummary(
// //     bookingId: string,
// //     price: string,
// //     transaction?: Transaction,
// //   ) {
// //     const payments = await BookingPayment.findAll({
// //       where: { bookingId },
// //       order: [["createdAt", "ASC"]],
// //       transaction,
// //     });
// //     const amountPaid = payments.reduce(
// //       (sum, p) => sum + parseFloat(p.amount),
// //       0,
// //     );
// //     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
// //     return {
// //       payments,
// //       amountPaid: amountPaid.toFixed(2),
// //       balanceDue: balanceDue.toFixed(2),
// //     };
// //   }

// //   private async attachPaymentSummary(booking: Booking) {
// //     const { payments, amountPaid, balanceDue } =
// //       await this.computePaymentSummary(booking.id, booking.price);
// //     const plain = booking.toJSON() as any;
// //     plain.payments = payments;
// //     plain.amountPaid = amountPaid;
// //     plain.balanceDue = balanceDue;
// //     return plain;
// //   }

// //   // Point-in-time copy of what this package promises, captured the
// //   // moment it's attached to a booking. See the migration's comment on
// //   // package_snapshot for why this isn't just a live join - an old
// //   // booking's confirmation must keep showing what was actually
// //   // promised, even if the package is later renamed, repriced, or
// //   // deactivated.
// //   // private buildPackageSnapshot(pkg: Package) {
// //   //   return {
// //   //     id: pkg.id,
// //   //     name: pkg.name,
// //   //     type: pkg.type,
// //   //     basePrice: pkg.basePrice,
// //   //     bonusValue: pkg.bonusValue,
// //   //     guestCount: pkg.guestCount,
// //   //     durationHours: pkg.durationHours,
// //   //   };
// //   // }
// //   private buildPackageSnapshot(pkg: Package) {
// //     return {
// //       id: pkg.id,
// //       name: pkg.name,
// //       type: pkg.type,
// //       pricingType: pkg.pricingType,
// //       basePrice: pkg.basePrice,
// //       bonusValue: pkg.bonusValue,
// //       guestCount: pkg.guestCount,
// //       durationHours: pkg.durationHours,
// //     };
// //   }

// //   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
// //     const locationId =
// //       creator.role === "tenant_super_admin"
// //         ? data.locationId
// //         : creator.locationIds[0];
// //     if (!locationId) {
// //       throw new BadRequestError("locationId is required");
// //     }
// //     await this.assertLocationAllowed(creator, locationId);

// //     // Exactly one of these is set - the schema's refine() already
// //     // guarantees that, this just resolves which path applies. A guest
// //     // booking never touches the Customer table at all - no card, no
// //     // profile, nothing searchable later, exactly as asked.
// //     if (data.customerId) {
// //       const customer = await Customer.findOne({
// //         where: {
// //           id: data.customerId,
// //           tenantId: creator.tenantId,
// //           deletedAt: null,
// //         },
// //       });
// //       if (!customer) throw new NotFoundError("Customer not found");
// //     }

// //     if (data.category === "other" && !data.customCategory?.trim()) {
// //       throw new BadRequestError('Enter a category name when using "Other"');
// //     }

// //     let packageSnapshot: Record<string, any> | null = null;
// //     if (data.packageId) {
// //       const pkg = await Package.findOne({
// //         where: {
// //           id: data.packageId,
// //           tenantId: creator.tenantId,
// //           deletedAt: null,
// //         },
// //       });
// //       if (!pkg) throw new NotFoundError("Package not found");
// //       packageSnapshot = this.buildPackageSnapshot(pkg);
// //     }

// //     if (data.roomId) {
// //       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
// //     }

// //     if (data.hostId) {
// //       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
// //     }

// //     if (!isAutoWalkIn(data.notes)) {
// //       await this.assertNoConflict(
// //         creator.tenantId,
// //         locationId,
// //         data.eventDate,
// //         data.startTime,
// //         data.durationHours,
// //         data.roomId,
// //         undefined,
// //         data.force,
// //       );
// //     }

// //     // Staff typing this in directly IS the confirmation - there's no
// //     // "pending review" step for a booking the store manager themselves
// //     // created, unlike an online request nobody at the store has seen
// //     // yet. Saves an unnecessary extra click for the common case.
// //     const booking = await Booking.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       customerId: data.customerId || null,
// //       guestName: data.guestName?.trim() || null,
// //       guestPhone: data.guestPhone?.trim() || null,
// //       category: data.category,
// //       customCategory: data.category === "other" ? data.customCategory! : null,
// //       eventDate: data.eventDate,
// //       startTime: data.startTime,
// //       durationHours: String(data.durationHours),
// //       guestsAdults: data.guestsAdults ?? 0,
// //       guestsChildren: data.guestsChildren ?? 0,
// //       packageId: data.packageId || null,
// //       packageSnapshot,
// //       price: String(data.price),
// //       roomId: data.roomId || null,
// //       hostId: data.hostId || null,
// //       status: "confirmed",
// //       source: "in_store",
// //       notes: data.notes || null,
// //       createdByUserId: creator.userId,
// //       confirmedBy: creator.userId,
// //       confirmedAt: new Date(),
// //     } as any);

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // The app-side entry point. Distinct from createBooking: a customer
// //   // never sets price/room/host, and lands as "requested" so a store
// //   // manager reviews and confirms it (createBooking's staff-typed-it-in
// //   // shortcut doesn't apply here - nobody at the store has seen this
// //   // yet). Not wired to a route yet - ready the moment the customer-app
// //   // auth middleware exists, no schema or logic changes needed.
// //   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// //   //   const location = await Location.findOne({
// //   //     where: { id: data.locationId, tenantId: customer.tenantId },
// //   //   });
// //   //   if (!location) throw new NotFoundError("Branch not found");

// //   //   if (data.category === "other" && !data.customCategory?.trim()) {
// //   //     throw new BadRequestError('Enter a category name when using "Other"');
// //   //   }

// //   //   // let price = "0";
// //   //   // let packageSnapshot: Record<string, any> | null = null;
// //   //   // if (data.packageId) {
// //   //   //   const pkg = await Package.findOne({
// //   //   //     where: {
// //   //   //       id: data.packageId,
// //   //   //       tenantId: customer.tenantId,
// //   //   //       deletedAt: null,
// //   //   //     },
// //   //   //   });
// //   //   //   if (!pkg) throw new NotFoundError("Package not found");
// //   //   //   price = pkg.basePrice;
// //   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
// //   //   // }
// //   //   let price = "0";
// //   //   let packageSnapshot: Record<string, any> | null = null;
// //   //   if (data.packageId) {
// //   //     const pkg = await Package.findOne({
// //   //       where: {
// //   //         id: data.packageId,
// //   //         tenantId: customer.tenantId,
// //   //         deletedAt: null,
// //   //       },
// //   //     });
// //   //     if (!pkg) throw new NotFoundError("Package not found");
// //   //     // FIXED - this used to just take pkg.basePrice as-is, so every
// //   //     // online request stored the flat per-child rate (e.g. "700")
// //   //     // as if it were the whole booking's price, regardless of how
// //   //     // many children were entered. Only children are billed - see
// //   //     // the same rule enforced client-side in party-request.tsx.
// //   //     const childCount = data.guestsChildren ?? 0;
// //   //     price =
// //   //       pkg.pricingType === "per_head"
// //   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// //   //         : pkg.basePrice;
// //   //     packageSnapshot = this.buildPackageSnapshot(pkg);
// //   //   }

// //   //   const booking = await Booking.create({
// //   //     tenantId: customer.tenantId,
// //   //     locationId: data.locationId,
// //   //     customerId: customer.customerId,
// //   //     category: data.category,
// //   //     customCategory: data.category === "other" ? data.customCategory! : null,
// //   //     eventDate: data.eventDate,
// //   //     startTime: data.startTime,
// //   //     durationHours: String(data.durationHours),
// //   //     guestsAdults: data.guestsAdults ?? 0,
// //   //     guestsChildren: data.guestsChildren ?? 0,
// //   //     packageId: data.packageId || null,
// //   //     packageSnapshot,
// //   //     price,
// //   //     status: "requested",
// //   //     source: "online",
// //   //     notes: data.notes || null,
// //   //   } as any);

// //   //   return booking;
// //   // }
// //   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// //     const location = await Location.findOne({
// //       where: { id: data.locationId, tenantId: customer.tenantId },
// //     });
// //     if (!location) throw new NotFoundError("Branch not found");

// //     if (data.category === "other" && !data.customCategory?.trim()) {
// //       throw new BadRequestError('Enter a category name when using "Other"');
// //     }

// //     // let price = "0";
// //     // let packageSnapshot: Record<string, any> | null = null;
// //     // if (data.packageId) {
// //     //   const pkg = await Package.findOne({
// //     //     where: {
// //     //       id: data.packageId,
// //     //       tenantId: customer.tenantId,
// //     //       deletedAt: null,
// //     //     },
// //     //   });
// //     //   if (!pkg) throw new NotFoundError("Package not found");
// //     //   price = pkg.basePrice;
// //     //   packageSnapshot = this.buildPackageSnapshot(pkg);
// //     // }
// //     let price = "0";
// //     let packageSnapshot: Record<string, any> | null = null;
// //     if (data.packageId) {
// //       const pkg = await Package.findOne({
// //         where: {
// //           id: data.packageId,
// //           tenantId: customer.tenantId,
// //           deletedAt: null,
// //         },
// //       });
// //       if (!pkg) throw new NotFoundError("Package not found");
// //       // FIXED - this used to just take pkg.basePrice as-is, so every
// //       // online request stored the flat per-child rate (e.g. "700")
// //       // as if it were the whole booking's price, regardless of how
// //       // many children were entered. Only children are billed - see
// //       // the same rule enforced client-side in party-request.tsx.
// //       const childCount = data.guestsChildren ?? 0;
// //       price =
// //         pkg.pricingType === "per_head"
// //           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// //           : pkg.basePrice;
// //       packageSnapshot = this.buildPackageSnapshot(pkg);
// //     }

// //     // NEW - stops a customer from raising a second request for the
// //     // same event date while an earlier one is still live. "Live"
// //     // means anything except cancelled - a confirmed booking and a
// //     // still-pending request for that date both count, since either
// //     // way there's already a real request on file for that day.
// //     const existingForDate = await Booking.findOne({
// //       where: {
// //         tenantId: customer.tenantId,
// //         customerId: customer.customerId,
// //         eventDate: data.eventDate,
// //         status: { [Op.notIn]: ["cancelled"] },
// //       },
// //     });
// //     if (existingForDate) {
// //       throw new ConflictError(
// //         "You've already submitted a request for this date - check My Bookings for its status.",
// //       );
// //     }

// //     const booking = await Booking.create({
// //       tenantId: customer.tenantId,
// //       locationId: data.locationId,
// //       customerId: customer.customerId,
// //       category: data.category,
// //       customCategory: data.category === "other" ? data.customCategory! : null,
// //       eventDate: data.eventDate,
// //       startTime: data.startTime,
// //       durationHours: String(data.durationHours),
// //       guestsAdults: data.guestsAdults ?? 0,
// //       guestsChildren: data.guestsChildren ?? 0,
// //       packageId: data.packageId || null,
// //       packageSnapshot,
// //       price,
// //       status: "requested",
// //       source: "online",
// //       notes: data.notes || null,
// //     } as any);

// //     return booking;
// //   }
// //   // Customer-facing: every booking they've ever requested, any status -
// //   // so they can track a request from "requested" through to "confirmed",
// //   // or see past parties. Same BOOKING_INCLUDES as the staff view.
// //   async getMyBookings(customer: CustomerContext) {
// //     const bookings = await Booking.findAll({
// //       where: { tenantId: customer.tenantId, customerId: customer.customerId },
// //       include: BOOKING_INCLUDES,
// //       order: [
// //         ["eventDate", "DESC"],
// //         ["startTime", "DESC"],
// //       ],
// //     });
// //     return bookings;
// //   }

// //   async updateBooking(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     data: UpdateBookingDTO,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);

// //     if (booking.status === "cancelled" || booking.status === "completed") {
// //       throw new BadRequestError(
// //         `Can't edit a booking that's already ${booking.status}`,
// //       );
// //     }

// //     const nextCategory = data.category ?? booking.category;
// //     const nextCustomCategory =
// //       data.customCategory !== undefined
// //         ? data.customCategory
// //         : booking.customCategory;
// //     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
// //       throw new BadRequestError('Enter a category name when using "Other"');
// //     }

// //     if (data.roomId) {
// //       await this.assertRoomAvailable(
// //         creator.tenantId,
// //         booking.locationId,
// //         data.roomId,
// //       );
// //     }
// //     if (data.hostId) {
// //       await this.assertHostValid(
// //         creator.tenantId,
// //         booking.locationId,
// //         data.hostId,
// //       );
// //     }

// //     // Only worth re-checking when the actual scheduling inputs
// //     // change - editing notes or guest counts can't create a new
// //     // conflict, and re-running this on every edit would be wasted
// //     // work for the common case.
// //     const nextEventDate = data.eventDate ?? booking.eventDate;
// //     const nextStartTime = data.startTime ?? booking.startTime;
// //     const nextDurationHours =
// //       data.durationHours ?? Number(booking.durationHours);
// //     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
// //     const schedulingChanged =
// //       data.eventDate !== undefined ||
// //       data.startTime !== undefined ||
// //       data.durationHours !== undefined ||
// //       data.roomId !== undefined;
// //     if (schedulingChanged && !isAutoWalkIn(booking.notes)) {
// //       await this.assertNoConflict(
// //         creator.tenantId,
// //         booking.locationId,
// //         nextEventDate,
// //         nextStartTime,
// //         nextDurationHours,
// //         nextRoomId,
// //         booking.id,
// //         data.force,
// //       );
// //     }

// //     // Changing which package is attached means the snapshot has to
// //     // change with it - otherwise the confirmation would keep showing
// //     // whatever the OLD package promised. Explicitly clearing the
// //     // package (packageId: null) clears the snapshot too, rather than
// //     // leaving a snapshot with nothing to point at.
// //     let packageSnapshot = booking.packageSnapshot;
// //     if (data.packageId !== undefined) {
// //       if (data.packageId === null) {
// //         packageSnapshot = null;
// //       } else {
// //         const pkg = await Package.findOne({
// //           where: {
// //             id: data.packageId,
// //             tenantId: creator.tenantId,
// //             deletedAt: null,
// //           },
// //         });
// //         if (!pkg) throw new NotFoundError("Package not found");
// //         packageSnapshot = this.buildPackageSnapshot(pkg);
// //       }
// //     }

// //     await booking.update({
// //       category: nextCategory,
// //       customCategory: nextCategory === "other" ? nextCustomCategory : null,
// //       guestName:
// //         data.guestName !== undefined
// //           ? data.guestName.trim()
// //           : booking.guestName,
// //       guestPhone:
// //         data.guestPhone !== undefined
// //           ? data.guestPhone.trim()
// //           : booking.guestPhone,
// //       eventDate: nextEventDate,
// //       startTime: nextStartTime,
// //       durationHours: String(nextDurationHours),
// //       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
// //       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
// //       packageId:
// //         data.packageId !== undefined ? data.packageId : booking.packageId,
// //       packageSnapshot,
// //       price: data.price != null ? String(data.price) : booking.price,
// //       roomId: nextRoomId,
// //       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
// //       notes: data.notes !== undefined ? data.notes : booking.notes,
// //     });

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // Specifically for reviewing an online request - staff-created
// //   // bookings are already confirmed at creation, so this mainly
// //   // matters for the app-side flow once it exists.
// //   // async confirmBooking(creator: CreatorContext, bookingId: string) {
// //   //   const booking = await this.findAccessible(creator, bookingId);
// //   //   if (booking.status !== "requested") {
// //   //     throw new BadRequestError(
// //   //       `Can't confirm a booking that's already ${booking.status}`,
// //   //     );
// //   //   }
// //   //   // A requested booking (from the future app-side flow, or one left
// //   //   // pending) might now conflict with something confirmed since it
// //   //   // was made - worth catching at the moment it becomes a real
// //   //   // commitment, same as createBooking's auto-confirm already does.
// //   //   await this.assertNoConflict(
// //   //     creator.tenantId,
// //   //     booking.locationId,
// //   //     booking.eventDate,
// //   //     booking.startTime,
// //   //     Number(booking.durationHours),
// //   //     booking.roomId,
// //   //     booking.id,
// //   //   );
// //   //   await booking.update({
// //   //     status: "confirmed",
// //   //     confirmedBy: creator.userId,
// //   //     confirmedAt: new Date(),
// //   //   });
// //   //   return this.getBookingById(creator, booking.id);
// //   // }

// //   async confirmBooking(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     force?: boolean,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);
// //     if (booking.status !== "requested") {
// //       throw new BadRequestError(
// //         `Can't confirm a booking that's already ${booking.status}`,
// //       );
// //     }
// //     // A requested booking (from the future app-side flow, or one left
// //     // pending) might now conflict with something confirmed since it
// //     // was made - worth catching at the moment it becomes a real
// //     // commitment, same as createBooking's auto-confirm already does.
// //     if (!isAutoWalkIn(booking.notes)) {
// //       await this.assertNoConflict(
// //         creator.tenantId,
// //         booking.locationId,
// //         booking.eventDate,
// //         booking.startTime,
// //         Number(booking.durationHours),
// //         booking.roomId,
// //         booking.id,
// //         force,
// //       );
// //     }
// //     await booking.update({
// //       status: "confirmed",
// //       confirmedBy: creator.userId,
// //       confirmedAt: new Date(),
// //     });

// //     // NEW - push notification the moment staff confirms it, not just
// //     // whenever the customer next happens to open the app. Silently
// //     // does nothing if the customer never granted push permission.
// //     if (booking.customerId) {
// //       const customer = await Customer.findOne({
// //         where: { id: booking.customerId },
// //       });
// //       if (customer?.pushToken) {
// //         await expoPushService.send({
// //           to: customer.pushToken,
// //           title: "Your booking is confirmed! 🎉",
// //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
// //           data: { type: "booking_confirmed", bookingId: booking.id },
// //         });
// //       }
// //     }

// //     return this.getBookingById(creator, booking.id);
// //   }
// //   async completeBooking(creator: CreatorContext, bookingId: string) {
// //     const booking = await this.findAccessible(creator, bookingId);
// //     if (booking.status === "cancelled" || booking.status === "completed") {
// //       throw new BadRequestError(`This booking is already ${booking.status}`);
// //     }
// //     // NEW (Phase 2) - a party that is still open on this booking is settled
// //     // from its bill (settling completes the booking), and a booking can't be
// //     // completed while money is still due.
// //     const openParty = await Party.findOne({
// //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// //       attributes: ["id", "status", "settledAt", "label"],
// //     });
// //     if (openParty && openParty.status !== "voided" && !openParty.settledAt) {
// //       throw new BadRequestError(
// //         `The party "${openParty.label}" is still open. Settle it from its bill - that completes this booking.`,
// //       );
// //     }
// //     const paidNet = await netPaidOnBooking(creator.tenantId, booking.id);
// //     const owed = Math.round((Number(booking.price) - paidNet) * 100) / 100;
// //     if (owed > 0.005) {
// //       throw new BadRequestError(
// //         `₹${owed.toFixed(2)} is still due on this booking. Collect it first, then complete.`,
// //       );
// //     }
// //     await booking.update({ status: "completed" });
// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // async cancelBooking(
// //   //   creator: CreatorContext,
// //   //   bookingId: string,
// //   //   reason: string,
// //   // ) {
// //   //   if (!reason?.trim()) {
// //   //     throw new BadRequestError(
// //   //       "A reason is required before cancelling a booking",
// //   //     );
// //   //   }
// //   //   const booking = await this.findAccessible(creator, bookingId);
// //   //   if (booking.status === "cancelled") {
// //   //     throw new BadRequestError("This booking is already cancelled");
// //   //   }
// //   //   await booking.update({
// //   //     status: "cancelled",
// //   //     cancelledBy: creator.userId,
// //   //     cancelledAt: new Date(),
// //   //     cancelledReason: reason.trim(),
// //   //   });
// //   //   return this.getBookingById(creator, booking.id);
// //   // }
// //   async cancelBooking(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     reason: string,
// //     advanceAction?: "refund" | "keep",
// //     cancelFee?: number,
// //   ) {
// //     if (!reason?.trim()) {
// //       throw new BadRequestError(
// //         "A reason is required before cancelling a booking",
// //       );
// //     }
// //     const booking = await this.findAccessible(creator, bookingId);
// //     if (booking.status === "cancelled") {
// //       throw new BadRequestError("This booking is already cancelled");
// //     }

// //     // NEW - a party that is already open on this booking must be voided
// //     // first (that also switches its cards off); cancelling only the booking
// //     // would leave live party cards behind.
// //     const linkedParty = await Party.findOne({
// //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// //       attributes: ["id", "status", "settledAt", "label"],
// //     });
// //     if (linkedParty && linkedParty.status !== "voided") {
// //       throw new BadRequestError(
// //         `A party ("${linkedParty.label}") is already open on this booking. Void the party first, then cancel the booking.`,
// //       );
// //     }

// //     // NEW - money already taken must be dealt with explicitly, otherwise the
// //     // reports call it "reversed" while the cash is still in the drawer.
// //     const payments = await BookingPayment.findAll({
// //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// //     });
// //     const paidTotal = payments.reduce((s, p) => s + Number(p.amount), 0);
// //     if (paidTotal > 0 && !advanceAction) {
// //       throw new BadRequestError(
// //         `₹${paidTotal.toFixed(2)} advance was taken on this booking. Choose whether it is refunded or kept.`,
// //       );
// //     }

// //     // NEW (Phase 2) - cancel but keep a fee. The manager sets the fee; the rest
// //     // of the advance goes back as proper refund lines (cash leaves the drawer),
// //     // and the fee stays as the booking's revenue.
// //     const fee = Math.round(Number(cancelFee ?? 0) * 100) / 100;
// //     if (fee > 0) {
// //       if (advanceAction !== "refund") {
// //         throw new BadRequestError(
// //           "A cancellation fee can only be kept when the rest of the advance is refunded",
// //         );
// //       }
// //       if (fee > paidTotal + 0.005) {
// //         throw new BadRequestError(
// //           `The fee (₹${fee}) can't be more than the advance taken (₹${paidTotal.toFixed(2)})`,
// //         );
// //       }
// //     }
// //     const keepFee = fee > 0.004 && fee < paidTotal - 0.005;

// //     // CHANGED (Phase 1) - the drawer reversal and the cancel are ONE
// //     // transaction now. If the cash-drawer day is closed the whole cancel rolls
// //     // back, so books and drawer can never disagree (before, a failure half way
// //     // through the payments could leave some reversed and the booking open).
// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       if (keepFee) {
// //         await refundAmountInTx(
// //           {
// //             tenantId: creator.tenantId,
// //             booking,
// //             amount: Math.round((paidTotal - fee) * 100) / 100,
// //             reason:
// //               `Booking cancelled - Rs ${fee} cancellation fee kept (${reason.trim()})`.slice(
// //                 0,
// //                 200,
// //               ),
// //             actorId: creator.userId,
// //           },
// //           transaction,
// //         );
// //       } else if (paidTotal > 0 && advanceAction === "refund") {
// //         for (const p of payments) {
// //           if (p.kind === "refund") continue;
// //           await cashDrawerService.reverseMovementsForSourceInTx(
// //             "booking_payment",
// //             p.id,
// //             creator.userId,
// //             `Booking cancelled - advance refunded (${reason.trim()})`.slice(
// //               0,
// //               250,
// //             ),
// //             transaction,
// //           );
// //         }
// //       }

// //       await booking.update(
// //         {
// //           status: "cancelled",
// //           cancelledBy: creator.userId,
// //           cancelledAt: new Date(),
// //           cancelledReason: keepFee
// //             ? `${reason.trim()} (cancellation fee ₹${fee} kept)`.slice(0, 500)
// //             : reason.trim(),
// //           // the fee that is kept stays in revenue, so it counts as forfeited
// //           advanceForfeited:
// //             keepFee || (paidTotal > 0 && advanceAction === "keep"),
// //         } as any,
// //         { transaction },
// //       );
// //     });

// //     // NEW - lets the customer know their booking was cancelled and
// //     // why, rather than only finding out if they happen to open the
// //     // app and check later.
// //     if (booking.customerId) {
// //       const customer = await Customer.findOne({
// //         where: { id: booking.customerId },
// //       });
// //       if (customer?.pushToken) {
// //         await expoPushService.send({
// //           to: customer.pushToken,
// //           title: "Your booking was cancelled",
// //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
// //           data: { type: "booking_cancelled", bookingId: booking.id },
// //         });
// //       }
// //     }

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // NEW - the guest count is a plan, not a contract: it can be corrected until
// //   // the event is over / the bill is settled. Cashier-safe (no price override).
// //   // If the attached package is priced per head the price follows the new
// //   // child count - but never below what was already paid.
// //   async updateGuests(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     data: UpdateGuestsDTO,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);
// //     if (booking.status === "cancelled" || booking.status === "completed") {
// //       throw new BadRequestError(
// //         `Can't change guests on a ${booking.status} booking`,
// //       );
// //     }
// //     const linkedParty = await Party.findOne({
// //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// //       attributes: ["id", "settledAt", "status"],
// //     });
// //     if (linkedParty?.settledAt) {
// //       throw new BadRequestError(
// //         "This party is settled - guest numbers are locked",
// //       );
// //     }

// //     let nextPrice = booking.price;
// //     const snap: any = booking.packageSnapshot;
// //     if (snap?.pricingType === "per_head" && !linkedParty) {
// //       nextPrice = (parseFloat(snap.basePrice) * data.guestsChildren).toFixed(2);
// //       const { amountPaid } = await this.computePaymentSummary(
// //         booking.id,
// //         nextPrice,
// //       );
// //       if (parseFloat(amountPaid) > parseFloat(nextPrice) + 0.005) {
// //         throw new BadRequestError(
// //           `With ${data.guestsChildren} children the total would be ₹${nextPrice}, but ₹${amountPaid} is already paid. Ask a manager to adjust.`,
// //         );
// //       }
// //     }

// //     await booking.update({
// //       guestsAdults: data.guestsAdults,
// //       guestsChildren: data.guestsChildren,
// //       price: nextPrice,
// //     });
// //     return this.getBookingById(creator, booking.id);
// //   }
// //   async recordPayment(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     data: RecordBookingPaymentDTO,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);

// //     // NEW (Phase 1) - same key again (double tap / retry) = answer the first
// //     // attempt, never record a second payment.
// //     if (data.clientRequestId) {
// //       const seen = await BookingPayment.findOne({
// //         where: {
// //           tenantId: creator.tenantId,
// //           clientRequestId: data.clientRequestId,
// //         },
// //       });
// //       if (seen) {
// //         if (seen.bookingId !== booking.id) {
// //           throw new ConflictError(
// //             "This request was already used for a different booking",
// //           );
// //         }
// //         return this.getBookingById(creator, booking.id);
// //       }
// //     }

// //     if (booking.status === "cancelled") {
// //       throw new BadRequestError(
// //         "Can't record a payment against a cancelled booking",
// //       );
// //     }

// //     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
// //     // than what was actually due (and there are no refunds to fix it later).
// //     //  * a settled party's bill is locked - nothing more can be collected;
// //     //  * when the booking has a price, a payment can't exceed the balance.
// //     // A booking with price 0 ("amount to be decided later") still accepts an
// //     // advance, exactly as before.
// //     const linkedParty = await Party.findOne({
// //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// //       attributes: ["id", "settledAt", "status"],
// //     });
// //     if (linkedParty?.settledAt) {
// //       throw new BadRequestError(
// //         "This party is settled and its bill is locked - no more payments can be recorded",
// //       );
// //     }
// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       // NEW - lock the booking row, then check the balance INSIDE the same
// //       // transaction, so two people taking an advance at the same moment can't
// //       // together collect more than is due.
// //       const locked = await Booking.findOne({
// //         where: { id: booking.id, tenantId: creator.tenantId },
// //         transaction,
// //         lock: transaction.LOCK.UPDATE,
// //       });
// //       const bookingPrice = Number(locked?.price || 0);
// //       if (bookingPrice > 0) {
// //         const existing = await BookingPayment.findAll({
// //           where: { tenantId: creator.tenantId, bookingId: booking.id },
// //           attributes: ["amount"],
// //           transaction,
// //         });
// //         const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
// //         const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
// //         if (Number(data.amount) > due + 0.005) {
// //           throw new BadRequestError(
// //             due > 0
// //               ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
// //               : "This booking is already fully paid - nothing more is due",
// //           );
// //         }
// //       }
// //       await BookingPayment.create(
// //         {
// //           tenantId: creator.tenantId,
// //           bookingId: booking.id,
// //           amount: String(data.amount),
// //           tender: data.tender,
// //           notes: data.notes || null,
// //           recordedBy: creator.userId,
// //           clientRequestId: data.clientRequestId ?? null,
// //         } as any,
// //         { transaction },
// //       );
// //     });

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // NEW (Phase 1) - undo (part of) a payment taken by mistake (wrong amount,
// //   // wrong booking, customer changed their mind). Manager / owner only (router).
// //   // Adds a negative "refund" row - nothing is deleted - and, for cash, takes the
// //   // money back out of the cash drawer in the SAME transaction.
// //   async refundPayment(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     paymentId: string,
// //     data: RefundBookingPaymentDTO,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);

// //     if (data.clientRequestId) {
// //       const seen = await BookingPayment.findOne({
// //         where: {
// //           tenantId: creator.tenantId,
// //           clientRequestId: data.clientRequestId,
// //         },
// //       });
// //       if (seen) return this.getBookingById(creator, booking.id);
// //     }

// //     const linkedParty = await Party.findOne({
// //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// //       attributes: ["id", "settledAt"],
// //     });
// //     if (linkedParty?.settledAt) {
// //       throw new BadRequestError(
// //         "This party is settled and its bill is locked - a payment can't be refunded here",
// //       );
// //     }

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       // one refund at a time per booking, so two managers can't refund the
// //       // same rupee together
// //       await Booking.findOne({
// //         where: { id: booking.id, tenantId: creator.tenantId },
// //         transaction,
// //         lock: transaction.LOCK.UPDATE,
// //       });
// //       const payment = await BookingPayment.findOne({
// //         where: {
// //           id: paymentId,
// //           bookingId: booking.id,
// //           tenantId: creator.tenantId,
// //         },
// //         transaction,
// //       });
// //       if (!payment)
// //         throw new NotFoundError("Payment not found on this booking");
// //       await refundPaymentInTx(
// //         {
// //           tenantId: creator.tenantId,
// //           booking,
// //           payment,
// //           amount: data.amount,
// //           reason: data.reason.trim(),
// //           actorId: creator.userId,
// //           clientRequestId: data.clientRequestId ?? null,
// //         },
// //         transaction,
// //       );
// //     });

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // Corrects a mistaken tender after the fact - advance genuinely
// //   // taken via UPI, recorded as cash in the rush of a busy counter.
// //   // The payment itself (amount, which booking it belongs to) is
// //   // untouched - only the tender is corrected, with a reason on file
// //   // and the original value preserved for audit. originalTender is
// //   // only ever set on the FIRST edit, so a payment corrected twice
// //   // still shows what it truly started as.
// //   async editPaymentTender(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     paymentId: string,
// //     data: EditBookingPaymentTenderDTO,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);

// //     const payment = await BookingPayment.findOne({
// //       where: {
// //         id: paymentId,
// //         bookingId: booking.id,
// //         tenantId: creator.tenantId,
// //       },
// //     });
// //     if (!payment) {
// //       throw new NotFoundError("Payment not found on this booking");
// //     }
// //     if (payment.kind === "refund") {
// //       throw new BadRequestError("A refund entry can't be edited");
// //     }
// //     const alreadyRefunded = await BookingPayment.count({
// //       where: { tenantId: creator.tenantId, refundOfPaymentId: payment.id },
// //     });
// //     if (alreadyRefunded > 0) {
// //       throw new BadRequestError(
// //         "Part of this payment has been refunded, so its mode can't be changed",
// //       );
// //     }
// //     if (payment.tender === data.newTender) {
// //       throw new BadRequestError(
// //         `This payment is already recorded as ${data.newTender}`,
// //       );
// //     }

// //     await payment.update({
// //       originalTender: payment.originalTender ?? payment.tender,
// //       tender: data.newTender,
// //       tenderEditedBy: creator.userId,
// //       tenderEditedAt: new Date(),
// //       tenderEditReason: data.reason,
// //     } as any);

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role === "tenant_super_admin") {
// //       if (filters.locationId) where.locationId = filters.locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }

// //     // NEW - auto-expiry for stale "requested" bookings. A booking that
// //     // was only ever "requested" (never confirmed) and whose eventDate
// //     // has already passed has no reason to keep showing as "Pending"
// //     // forever - the event date it was requested for is gone, there's
// //     // nothing left to accept. There's no cron/scheduled job anywhere
// //     // in this app, so rather than add one, this runs as a side effect
// //     // of every listBookings call: any "requested" row in the same
// //     // tenant/location scope this caller can already see, with
// //     // eventDate before today (IST), is flipped to "cancelled" right
// //     // here, before the SELECT below runs - so the caller always gets
// //     // fresh, already-corrected statuses, same call, no separate step.
// //     // This is the ONLY automatic status transition in the whole
// //     // booking flow - "confirmed" bookings never auto-change; completing
// //     // or cancelling those is still always an explicit admin action via
// //     // PATCH /:id/complete or /:id/cancel.
// //     await Booking.update(
// //       { status: "cancelled" },
// //       {
// //         where: {
// //           ...where,
// //           status: "requested",
// //           eventDate: { [Op.lt]: istTodayISO() },
// //           // NEW (Phase 1) - never silently cancel a request that has money on
// //           // it: reports would call that money "reversed" while the cash is
// //           // still in the drawer. Those stay visible for staff to decide.
// //           [Op.and]: [
// //             sequelize.literal(
// //               "NOT EXISTS (SELECT 1 FROM booking_payments bp WHERE bp.booking_id = bookings.id)",
// //             ),
// //           ],
// //         },
// //       },
// //     );

// //     if (filters.status) where.status = filters.status;
// //     if (filters.customerId) where.customerId = filters.customerId;

// //     if (filters.startDate && filters.endDate) {
// //       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
// //     } else if (filters.startDate) {
// //       where.eventDate = { [Op.gte]: filters.startDate };
// //     } else if (filters.endDate) {
// //       where.eventDate = { [Op.lte]: filters.endDate };
// //     }

// //     const bookings = await Booking.findAll({
// //       where,
// //       include: BOOKING_INCLUDES,
// //       // NEW - when a caller caps the result with `limit`, order by
// //       // most-recently-submitted first instead of by event date. The
// //       // one caller that uses `limit` (the dashboard's "New Party
// //       // Requests" widget) wants the latest requests, not whichever
// //       // ones happen to have the earliest event date - ordering by
// //       // eventDate could otherwise push a just-submitted request out
// //       // of the capped result behind older requests for closer dates.
// //       order: filters.limit
// //         ? [["createdAt", "DESC"]]
// //         : [
// //             ["eventDate", "ASC"],
// //             ["startTime", "ASC"],
// //           ],
// //       ...(filters.limit ? { limit: filters.limit } : {}),
// //     });

// //     // N+1 on payment sums is fine here - a calendar month's worth of
// //     // bookings is a small, bounded list, not an unbounded table scan,
// //     // and when a limit is used it's bounded by that instead.
// //     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
// //   }

// //   async getBookingById(creator: CreatorContext, bookingId: string) {
// //     const booking = await this.findAccessible(creator, bookingId, true);
// //     return this.attachPaymentSummary(booking);
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     withIncludes = false,
// //   ) {
// //     const booking = await Booking.findOne({
// //       where: { id: bookingId, tenantId: creator.tenantId },
// //       include: withIncludes ? BOOKING_INCLUDES : undefined,
// //     });
// //     if (!booking) throw new NotFoundError("Booking not found");
// //     await this.assertLocationAllowed(creator, booking.locationId);

// //     // NEW - the same auto-expiry listBookings does for a whole list,
// //     // applied here too for a SINGLE booking fetched directly by id
// //     // (BookingDetailModal, or any of confirmBooking/updateBooking/
// //     // completeBooking/cancelBooking/recordPayment below, which all
// //     // start by calling this). Without this, a booking opened straight
// //     // by id (a deep link, or clicking it before any list ever
// //     // reloaded it) could still show stale as "requested" even past
// //     // its event date - and worse, confirmBooking would have let staff
// //     // "confirm" a request for a date that's already gone. Flipping it
// //     // here first means every path into a single booking sees the
// //     // same corrected status as the list does, and confirmBooking's
// //     // own `status !== "requested"` check now correctly rejects it
// //     // with "already cancelled" instead of allowing a stale confirm.
// //     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
// //       await booking.update({ status: "cancelled" });
// //     }

// //     return booking;
// //   }

// //   private async assertRoomAvailable(
// //     tenantId: string,
// //     locationId: string,
// //     roomId: string,
// //   ) {
// //     const room = await PartyRoom.findOne({
// //       where: { id: roomId, tenantId, locationId, status: "active" },
// //     });
// //     if (!room) {
// //       throw new BadRequestError("That room isn't available at this branch");
// //     }
// //   }

// //   private async assertHostValid(
// //     tenantId: string,
// //     locationId: string,
// //     hostId: string,
// //   ) {
// //     const host = await Employee.findOne({
// //       where: { id: hostId, tenantId, locationId, status: "active" },
// //     });
// //     if (!host) {
// //       throw new BadRequestError("That employee isn't available at this branch");
// //     }
// //   }

// //   private timeToMinutes(t: string): number {
// //     const [h, m] = t.split(":").map(Number);
// //     return h * 60 + m;
// //   }

// //   // The actual fix for "how can two bookings exist at the same time
// //   // in the same store" - checked on both create and update, since
// //   // changing a time or room on an existing booking can create a new
// //   // conflict just as easily as making a fresh one can. Two bookings
// //   // whose times overlap are only allowed to coexist when BOTH have a
// //   // different, explicitly assigned room - proof they're genuinely in
// //   // separate physical spaces. Anything else (same room, or either one
// //   // missing a room) is treated as a conflict, since there's no way to
// //   // be sure they're not competing for the same space.
// //   // CHANGED - the store can run any number of parties at the same time, so a
// //   // time overlap alone is NOT a conflict. The only thing worth warning about
// //   // is two bookings in the SAME explicitly-assigned room at overlapping times,
// //   // and even that can be overridden (`force`) after the manager has seen the
// //   // warning. Walk-in parties (auto bookings) never take part in this check.
// //   private async assertNoConflict(
// //     tenantId: string,
// //     locationId: string,
// //     eventDate: string,
// //     startTime: string,
// //     durationHours: number,
// //     roomId: string | null | undefined,
// //     excludeBookingId?: string,
// //     force?: boolean,
// //   ) {
// //     if (!roomId || force) return;
// //     const newStart = this.timeToMinutes(startTime);
// //     const newEnd = newStart + Math.round(durationHours * 60);

// //     const where: any = {
// //       tenantId,
// //       locationId,
// //       eventDate,
// //       roomId,
// //       status: { [Op.notIn]: ["cancelled", "completed"] },
// //     };
// //     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

// //     const sameRoom = await Booking.findAll({ where });

// //     for (const existing of sameRoom) {
// //       if (isAutoWalkIn(existing.notes)) continue;
// //       const existingStart = this.timeToMinutes(existing.startTime);
// //       const existingEnd =
// //         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
// //       const overlaps = newStart < existingEnd && existingStart < newEnd;
// //       if (!overlaps) continue;

// //       throw new ConflictError(
// //         `This room already has a ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h). Pick another room, or continue anyway.`,
// //       );
// //     }
// //   }

// //   // --- Party rooms ---

// //   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
// //     const locationId =
// //       creator.role === "tenant_super_admin"
// //         ? data.locationId
// //         : creator.locationIds[0];
// //     if (!locationId) throw new BadRequestError("locationId is required");
// //     await this.assertLocationAllowed(creator, locationId);

// //     return PartyRoom.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       name: data.name,
// //       capacity: data.capacity,
// //     } as any);
// //   }

// //   async updateRoom(
// //     creator: CreatorContext,
// //     roomId: string,
// //     data: UpdateRoomDTO,
// //   ) {
// //     const room = await PartyRoom.findOne({
// //       where: { id: roomId, tenantId: creator.tenantId },
// //     });
// //     if (!room) throw new NotFoundError("Room not found");
// //     await this.assertLocationAllowed(creator, room.locationId);

// //     await room.update({
// //       name: data.name ?? room.name,
// //       capacity: data.capacity ?? room.capacity,
// //       status: data.status ?? room.status,
// //     });
// //     return room;
// //   }

// //   async listRooms(creator: CreatorContext, locationId?: string) {
// //     const where: any = { tenantId: creator.tenantId, status: "active" };
// //     if (creator.role === "tenant_super_admin") {
// //       if (locationId) where.locationId = locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
// //   }
// // }

// // export default new BookingService();

// // import { Op, Transaction } from "sequelize";
// // import Booking from "../db/models/booking";
// // import BookingPayment from "../db/models/bookingPayment";
// // import Party from "../db/models/party";
// // import PartyRoom from "../db/models/partyRoom";
// // import Customer from "../db/models/customer";
// // import Package from "../db/models/package";
// // import Employee from "../db/models/employee";
// // import Location from "../db/models/location";
// // import sequelize from "../db/models/sequelize";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreateBookingDTO,
// //   UpdateBookingDTO,
// //   RecordBookingPaymentDTO,
// //   EditBookingPaymentTenderDTO,
// //   ListBookingsDTO,
// //   RequestBookingDTO,
// //   CreateRoomDTO,
// //   UpdateRoomDTO,
// // } from "../dto/booking.dto";
// // import expoPushService from "./expoPush.service";
// // // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // // (see the comment inside listBookings).
// // import { istTodayISO } from "../utils/date.util";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // A customer's own auth context, distinct from staff CreatorContext -
// // // used only by requestBooking, the app-side entry point.
// // interface CustomerContext {
// //   tenantId: string;
// //   customerId: string;
// // }

// // const BOOKING_INCLUDES = [
// //   {
// //     model: Customer,
// //     attributes: ["id", "name", "phone", "email"],
// //   },
// //   { model: Package, attributes: ["id", "name", "type"] },
// //   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
// //   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
// //   { model: Location, attributes: ["id", "name", "address"] },
// // ];

// // class BookingService {
// //   // Same pattern as every other service in this codebase.
// //   private async assertLocationAllowed(
// //     creator: CreatorContext,
// //     locationId: string,
// //   ) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage bookings at your own branch",
// //       );
// //     }
// //   }

// //   // Sums the payment trail rather than trusting a stored total - the
// //   // same reasoning as every other money figure in this system:
// //   // reconstructable from source records, never a number that can
// //   // silently drift from what actually happened.
// //   private async computePaymentSummary(
// //     bookingId: string,
// //     price: string,
// //     transaction?: Transaction,
// //   ) {
// //     const payments = await BookingPayment.findAll({
// //       where: { bookingId },
// //       order: [["createdAt", "ASC"]],
// //       transaction,
// //     });
// //     const amountPaid = payments.reduce(
// //       (sum, p) => sum + parseFloat(p.amount),
// //       0,
// //     );
// //     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
// //     return {
// //       payments,
// //       amountPaid: amountPaid.toFixed(2),
// //       balanceDue: balanceDue.toFixed(2),
// //     };
// //   }

// //   private async attachPaymentSummary(booking: Booking) {
// //     const { payments, amountPaid, balanceDue } =
// //       await this.computePaymentSummary(booking.id, booking.price);
// //     const plain = booking.toJSON() as any;
// //     plain.payments = payments;
// //     plain.amountPaid = amountPaid;
// //     plain.balanceDue = balanceDue;
// //     return plain;
// //   }

// //   // Point-in-time copy of what this package promises, captured the
// //   // moment it's attached to a booking. See the migration's comment on
// //   // package_snapshot for why this isn't just a live join - an old
// //   // booking's confirmation must keep showing what was actually
// //   // promised, even if the package is later renamed, repriced, or
// //   // deactivated.
// //   // private buildPackageSnapshot(pkg: Package) {
// //   //   return {
// //   //     id: pkg.id,
// //   //     name: pkg.name,
// //   //     type: pkg.type,
// //   //     basePrice: pkg.basePrice,
// //   //     bonusValue: pkg.bonusValue,
// //   //     guestCount: pkg.guestCount,
// //   //     durationHours: pkg.durationHours,
// //   //   };
// //   // }
// //   private buildPackageSnapshot(pkg: Package) {
// //     return {
// //       id: pkg.id,
// //       name: pkg.name,
// //       type: pkg.type,
// //       pricingType: pkg.pricingType,
// //       basePrice: pkg.basePrice,
// //       bonusValue: pkg.bonusValue,
// //       guestCount: pkg.guestCount,
// //       durationHours: pkg.durationHours,
// //     };
// //   }

// //   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
// //     const locationId =
// //       creator.role === "tenant_super_admin"
// //         ? data.locationId
// //         : creator.locationIds[0];
// //     if (!locationId) {
// //       throw new BadRequestError("locationId is required");
// //     }
// //     await this.assertLocationAllowed(creator, locationId);

// //     // Exactly one of these is set - the schema's refine() already
// //     // guarantees that, this just resolves which path applies. A guest
// //     // booking never touches the Customer table at all - no card, no
// //     // profile, nothing searchable later, exactly as asked.
// //     if (data.customerId) {
// //       const customer = await Customer.findOne({
// //         where: {
// //           id: data.customerId,
// //           tenantId: creator.tenantId,
// //           deletedAt: null,
// //         },
// //       });
// //       if (!customer) throw new NotFoundError("Customer not found");
// //     }

// //     if (data.category === "other" && !data.customCategory?.trim()) {
// //       throw new BadRequestError('Enter a category name when using "Other"');
// //     }

// //     let packageSnapshot: Record<string, any> | null = null;
// //     if (data.packageId) {
// //       const pkg = await Package.findOne({
// //         where: {
// //           id: data.packageId,
// //           tenantId: creator.tenantId,
// //           deletedAt: null,
// //         },
// //       });
// //       if (!pkg) throw new NotFoundError("Package not found");
// //       packageSnapshot = this.buildPackageSnapshot(pkg);
// //     }

// //     if (data.roomId) {
// //       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
// //     }

// //     if (data.hostId) {
// //       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
// //     }

// //     await this.assertNoConflict(
// //       creator.tenantId,
// //       locationId,
// //       data.eventDate,
// //       data.startTime,
// //       data.durationHours,
// //       data.roomId,
// //     );

// //     // Staff typing this in directly IS the confirmation - there's no
// //     // "pending review" step for a booking the store manager themselves
// //     // created, unlike an online request nobody at the store has seen
// //     // yet. Saves an unnecessary extra click for the common case.
// //     const booking = await Booking.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       customerId: data.customerId || null,
// //       guestName: data.guestName?.trim() || null,
// //       guestPhone: data.guestPhone?.trim() || null,
// //       category: data.category,
// //       customCategory: data.category === "other" ? data.customCategory! : null,
// //       eventDate: data.eventDate,
// //       startTime: data.startTime,
// //       durationHours: String(data.durationHours),
// //       guestsAdults: data.guestsAdults ?? 0,
// //       guestsChildren: data.guestsChildren ?? 0,
// //       packageId: data.packageId || null,
// //       packageSnapshot,
// //       price: String(data.price),
// //       roomId: data.roomId || null,
// //       hostId: data.hostId || null,
// //       status: "confirmed",
// //       source: "in_store",
// //       notes: data.notes || null,
// //       createdByUserId: creator.userId,
// //       confirmedBy: creator.userId,
// //       confirmedAt: new Date(),
// //     } as any);

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // The app-side entry point. Distinct from createBooking: a customer
// //   // never sets price/room/host, and lands as "requested" so a store
// //   // manager reviews and confirms it (createBooking's staff-typed-it-in
// //   // shortcut doesn't apply here - nobody at the store has seen this
// //   // yet). Not wired to a route yet - ready the moment the customer-app
// //   // auth middleware exists, no schema or logic changes needed.
// //   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// //   //   const location = await Location.findOne({
// //   //     where: { id: data.locationId, tenantId: customer.tenantId },
// //   //   });
// //   //   if (!location) throw new NotFoundError("Branch not found");

// //   //   if (data.category === "other" && !data.customCategory?.trim()) {
// //   //     throw new BadRequestError('Enter a category name when using "Other"');
// //   //   }

// //   //   // let price = "0";
// //   //   // let packageSnapshot: Record<string, any> | null = null;
// //   //   // if (data.packageId) {
// //   //   //   const pkg = await Package.findOne({
// //   //   //     where: {
// //   //   //       id: data.packageId,
// //   //   //       tenantId: customer.tenantId,
// //   //   //       deletedAt: null,
// //   //   //     },
// //   //   //   });
// //   //   //   if (!pkg) throw new NotFoundError("Package not found");
// //   //   //   price = pkg.basePrice;
// //   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
// //   //   // }
// //   //   let price = "0";
// //   //   let packageSnapshot: Record<string, any> | null = null;
// //   //   if (data.packageId) {
// //   //     const pkg = await Package.findOne({
// //   //       where: {
// //   //         id: data.packageId,
// //   //         tenantId: customer.tenantId,
// //   //         deletedAt: null,
// //   //       },
// //   //     });
// //   //     if (!pkg) throw new NotFoundError("Package not found");
// //   //     // FIXED - this used to just take pkg.basePrice as-is, so every
// //   //     // online request stored the flat per-child rate (e.g. "700")
// //   //     // as if it were the whole booking's price, regardless of how
// //   //     // many children were entered. Only children are billed - see
// //   //     // the same rule enforced client-side in party-request.tsx.
// //   //     const childCount = data.guestsChildren ?? 0;
// //   //     price =
// //   //       pkg.pricingType === "per_head"
// //   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// //   //         : pkg.basePrice;
// //   //     packageSnapshot = this.buildPackageSnapshot(pkg);
// //   //   }

// //   //   const booking = await Booking.create({
// //   //     tenantId: customer.tenantId,
// //   //     locationId: data.locationId,
// //   //     customerId: customer.customerId,
// //   //     category: data.category,
// //   //     customCategory: data.category === "other" ? data.customCategory! : null,
// //   //     eventDate: data.eventDate,
// //   //     startTime: data.startTime,
// //   //     durationHours: String(data.durationHours),
// //   //     guestsAdults: data.guestsAdults ?? 0,
// //   //     guestsChildren: data.guestsChildren ?? 0,
// //   //     packageId: data.packageId || null,
// //   //     packageSnapshot,
// //   //     price,
// //   //     status: "requested",
// //   //     source: "online",
// //   //     notes: data.notes || null,
// //   //   } as any);

// //   //   return booking;
// //   // }
// //   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
// //     const location = await Location.findOne({
// //       where: { id: data.locationId, tenantId: customer.tenantId },
// //     });
// //     if (!location) throw new NotFoundError("Branch not found");

// //     if (data.category === "other" && !data.customCategory?.trim()) {
// //       throw new BadRequestError('Enter a category name when using "Other"');
// //     }

// //     // let price = "0";
// //     // let packageSnapshot: Record<string, any> | null = null;
// //     // if (data.packageId) {
// //     //   const pkg = await Package.findOne({
// //     //     where: {
// //     //       id: data.packageId,
// //     //       tenantId: customer.tenantId,
// //     //       deletedAt: null,
// //     //     },
// //     //   });
// //     //   if (!pkg) throw new NotFoundError("Package not found");
// //     //   price = pkg.basePrice;
// //     //   packageSnapshot = this.buildPackageSnapshot(pkg);
// //     // }
// //     let price = "0";
// //     let packageSnapshot: Record<string, any> | null = null;
// //     if (data.packageId) {
// //       const pkg = await Package.findOne({
// //         where: {
// //           id: data.packageId,
// //           tenantId: customer.tenantId,
// //           deletedAt: null,
// //         },
// //       });
// //       if (!pkg) throw new NotFoundError("Package not found");
// //       // FIXED - this used to just take pkg.basePrice as-is, so every
// //       // online request stored the flat per-child rate (e.g. "700")
// //       // as if it were the whole booking's price, regardless of how
// //       // many children were entered. Only children are billed - see
// //       // the same rule enforced client-side in party-request.tsx.
// //       const childCount = data.guestsChildren ?? 0;
// //       price =
// //         pkg.pricingType === "per_head"
// //           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
// //           : pkg.basePrice;
// //       packageSnapshot = this.buildPackageSnapshot(pkg);
// //     }

// //     // NEW - stops a customer from raising a second request for the
// //     // same event date while an earlier one is still live. "Live"
// //     // means anything except cancelled - a confirmed booking and a
// //     // still-pending request for that date both count, since either
// //     // way there's already a real request on file for that day.
// //     const existingForDate = await Booking.findOne({
// //       where: {
// //         tenantId: customer.tenantId,
// //         customerId: customer.customerId,
// //         eventDate: data.eventDate,
// //         status: { [Op.notIn]: ["cancelled"] },
// //       },
// //     });
// //     if (existingForDate) {
// //       throw new ConflictError(
// //         "You've already submitted a request for this date - check My Bookings for its status.",
// //       );
// //     }

// //     const booking = await Booking.create({
// //       tenantId: customer.tenantId,
// //       locationId: data.locationId,
// //       customerId: customer.customerId,
// //       category: data.category,
// //       customCategory: data.category === "other" ? data.customCategory! : null,
// //       eventDate: data.eventDate,
// //       startTime: data.startTime,
// //       durationHours: String(data.durationHours),
// //       guestsAdults: data.guestsAdults ?? 0,
// //       guestsChildren: data.guestsChildren ?? 0,
// //       packageId: data.packageId || null,
// //       packageSnapshot,
// //       price,
// //       status: "requested",
// //       source: "online",
// //       notes: data.notes || null,
// //     } as any);

// //     return booking;
// //   }
// //   // Customer-facing: every booking they've ever requested, any status -
// //   // so they can track a request from "requested" through to "confirmed",
// //   // or see past parties. Same BOOKING_INCLUDES as the staff view.
// //   async getMyBookings(customer: CustomerContext) {
// //     const bookings = await Booking.findAll({
// //       where: { tenantId: customer.tenantId, customerId: customer.customerId },
// //       include: BOOKING_INCLUDES,
// //       order: [
// //         ["eventDate", "DESC"],
// //         ["startTime", "DESC"],
// //       ],
// //     });
// //     return bookings;
// //   }

// //   async updateBooking(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     data: UpdateBookingDTO,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);

// //     if (booking.status === "cancelled" || booking.status === "completed") {
// //       throw new BadRequestError(
// //         `Can't edit a booking that's already ${booking.status}`,
// //       );
// //     }

// //     const nextCategory = data.category ?? booking.category;
// //     const nextCustomCategory =
// //       data.customCategory !== undefined
// //         ? data.customCategory
// //         : booking.customCategory;
// //     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
// //       throw new BadRequestError('Enter a category name when using "Other"');
// //     }

// //     if (data.roomId) {
// //       await this.assertRoomAvailable(
// //         creator.tenantId,
// //         booking.locationId,
// //         data.roomId,
// //       );
// //     }
// //     if (data.hostId) {
// //       await this.assertHostValid(
// //         creator.tenantId,
// //         booking.locationId,
// //         data.hostId,
// //       );
// //     }

// //     // Only worth re-checking when the actual scheduling inputs
// //     // change - editing notes or guest counts can't create a new
// //     // conflict, and re-running this on every edit would be wasted
// //     // work for the common case.
// //     const nextEventDate = data.eventDate ?? booking.eventDate;
// //     const nextStartTime = data.startTime ?? booking.startTime;
// //     const nextDurationHours =
// //       data.durationHours ?? Number(booking.durationHours);
// //     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
// //     const schedulingChanged =
// //       data.eventDate !== undefined ||
// //       data.startTime !== undefined ||
// //       data.durationHours !== undefined ||
// //       data.roomId !== undefined;
// //     if (schedulingChanged) {
// //       await this.assertNoConflict(
// //         creator.tenantId,
// //         booking.locationId,
// //         nextEventDate,
// //         nextStartTime,
// //         nextDurationHours,
// //         nextRoomId,
// //         booking.id,
// //       );
// //     }

// //     // Changing which package is attached means the snapshot has to
// //     // change with it - otherwise the confirmation would keep showing
// //     // whatever the OLD package promised. Explicitly clearing the
// //     // package (packageId: null) clears the snapshot too, rather than
// //     // leaving a snapshot with nothing to point at.
// //     let packageSnapshot = booking.packageSnapshot;
// //     if (data.packageId !== undefined) {
// //       if (data.packageId === null) {
// //         packageSnapshot = null;
// //       } else {
// //         const pkg = await Package.findOne({
// //           where: {
// //             id: data.packageId,
// //             tenantId: creator.tenantId,
// //             deletedAt: null,
// //           },
// //         });
// //         if (!pkg) throw new NotFoundError("Package not found");
// //         packageSnapshot = this.buildPackageSnapshot(pkg);
// //       }
// //     }

// //     await booking.update({
// //       category: nextCategory,
// //       customCategory: nextCategory === "other" ? nextCustomCategory : null,
// //       guestName:
// //         data.guestName !== undefined
// //           ? data.guestName.trim()
// //           : booking.guestName,
// //       guestPhone:
// //         data.guestPhone !== undefined
// //           ? data.guestPhone.trim()
// //           : booking.guestPhone,
// //       eventDate: nextEventDate,
// //       startTime: nextStartTime,
// //       durationHours: String(nextDurationHours),
// //       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
// //       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
// //       packageId:
// //         data.packageId !== undefined ? data.packageId : booking.packageId,
// //       packageSnapshot,
// //       price: data.price != null ? String(data.price) : booking.price,
// //       roomId: nextRoomId,
// //       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
// //       notes: data.notes !== undefined ? data.notes : booking.notes,
// //     });

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // Specifically for reviewing an online request - staff-created
// //   // bookings are already confirmed at creation, so this mainly
// //   // matters for the app-side flow once it exists.
// //   // async confirmBooking(creator: CreatorContext, bookingId: string) {
// //   //   const booking = await this.findAccessible(creator, bookingId);
// //   //   if (booking.status !== "requested") {
// //   //     throw new BadRequestError(
// //   //       `Can't confirm a booking that's already ${booking.status}`,
// //   //     );
// //   //   }
// //   //   // A requested booking (from the future app-side flow, or one left
// //   //   // pending) might now conflict with something confirmed since it
// //   //   // was made - worth catching at the moment it becomes a real
// //   //   // commitment, same as createBooking's auto-confirm already does.
// //   //   await this.assertNoConflict(
// //   //     creator.tenantId,
// //   //     booking.locationId,
// //   //     booking.eventDate,
// //   //     booking.startTime,
// //   //     Number(booking.durationHours),
// //   //     booking.roomId,
// //   //     booking.id,
// //   //   );
// //   //   await booking.update({
// //   //     status: "confirmed",
// //   //     confirmedBy: creator.userId,
// //   //     confirmedAt: new Date(),
// //   //   });
// //   //   return this.getBookingById(creator, booking.id);
// //   // }

// //   async confirmBooking(creator: CreatorContext, bookingId: string) {
// //     const booking = await this.findAccessible(creator, bookingId);
// //     if (booking.status !== "requested") {
// //       throw new BadRequestError(
// //         `Can't confirm a booking that's already ${booking.status}`,
// //       );
// //     }
// //     // A requested booking (from the future app-side flow, or one left
// //     // pending) might now conflict with something confirmed since it
// //     // was made - worth catching at the moment it becomes a real
// //     // commitment, same as createBooking's auto-confirm already does.
// //     await this.assertNoConflict(
// //       creator.tenantId,
// //       booking.locationId,
// //       booking.eventDate,
// //       booking.startTime,
// //       Number(booking.durationHours),
// //       booking.roomId,
// //       booking.id,
// //     );
// //     await booking.update({
// //       status: "confirmed",
// //       confirmedBy: creator.userId,
// //       confirmedAt: new Date(),
// //     });

// //     // NEW - push notification the moment staff confirms it, not just
// //     // whenever the customer next happens to open the app. Silently
// //     // does nothing if the customer never granted push permission.
// //     if (booking.customerId) {
// //       const customer = await Customer.findOne({
// //         where: { id: booking.customerId },
// //       });
// //       if (customer?.pushToken) {
// //         await expoPushService.send({
// //           to: customer.pushToken,
// //           title: "Your booking is confirmed! 🎉",
// //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
// //           data: { type: "booking_confirmed", bookingId: booking.id },
// //         });
// //       }
// //     }

// //     return this.getBookingById(creator, booking.id);
// //   }
// //   async completeBooking(creator: CreatorContext, bookingId: string) {
// //     const booking = await this.findAccessible(creator, bookingId);
// //     if (booking.status === "cancelled" || booking.status === "completed") {
// //       throw new BadRequestError(`This booking is already ${booking.status}`);
// //     }
// //     await booking.update({ status: "completed" });
// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // async cancelBooking(
// //   //   creator: CreatorContext,
// //   //   bookingId: string,
// //   //   reason: string,
// //   // ) {
// //   //   if (!reason?.trim()) {
// //   //     throw new BadRequestError(
// //   //       "A reason is required before cancelling a booking",
// //   //     );
// //   //   }
// //   //   const booking = await this.findAccessible(creator, bookingId);
// //   //   if (booking.status === "cancelled") {
// //   //     throw new BadRequestError("This booking is already cancelled");
// //   //   }
// //   //   await booking.update({
// //   //     status: "cancelled",
// //   //     cancelledBy: creator.userId,
// //   //     cancelledAt: new Date(),
// //   //     cancelledReason: reason.trim(),
// //   //   });
// //   //   return this.getBookingById(creator, booking.id);
// //   // }
// //   async cancelBooking(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     reason: string,
// //   ) {
// //     if (!reason?.trim()) {
// //       throw new BadRequestError(
// //         "A reason is required before cancelling a booking",
// //       );
// //     }
// //     const booking = await this.findAccessible(creator, bookingId);
// //     if (booking.status === "cancelled") {
// //       throw new BadRequestError("This booking is already cancelled");
// //     }
// //     await booking.update({
// //       status: "cancelled",
// //       cancelledBy: creator.userId,
// //       cancelledAt: new Date(),
// //       cancelledReason: reason.trim(),
// //     });

// //     // NEW - lets the customer know their booking was cancelled and
// //     // why, rather than only finding out if they happen to open the
// //     // app and check later.
// //     if (booking.customerId) {
// //       const customer = await Customer.findOne({
// //         where: { id: booking.customerId },
// //       });
// //       if (customer?.pushToken) {
// //         await expoPushService.send({
// //           to: customer.pushToken,
// //           title: "Your booking was cancelled",
// //           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
// //           data: { type: "booking_cancelled", bookingId: booking.id },
// //         });
// //       }
// //     }

// //     return this.getBookingById(creator, booking.id);
// //   }
// //   async recordPayment(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     data: RecordBookingPaymentDTO,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);
// //     if (booking.status === "cancelled") {
// //       throw new BadRequestError(
// //         "Can't record a payment against a cancelled booking",
// //       );
// //     }

// //     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
// //     // than what was actually due (and there are no refunds to fix it later).
// //     //  * a settled party's bill is locked - nothing more can be collected;
// //     //  * when the booking has a price, a payment can't exceed the balance.
// //     // A booking with price 0 ("amount to be decided later") still accepts an
// //     // advance, exactly as before.
// //     const linkedParty = await Party.findOne({
// //       where: { bookingId: booking.id, tenantId: creator.tenantId },
// //       attributes: ["id", "settledAt", "status"],
// //     });
// //     if (linkedParty?.settledAt) {
// //       throw new BadRequestError(
// //         "This party is settled and its bill is locked - no more payments can be recorded",
// //       );
// //     }
// //     const bookingPrice = Number(booking.price || 0);
// //     if (bookingPrice > 0) {
// //       const existing = await BookingPayment.findAll({
// //         where: { tenantId: creator.tenantId, bookingId: booking.id },
// //         attributes: ["amount"],
// //       });
// //       const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
// //       const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
// //       if (Number(data.amount) > due + 0.005) {
// //         throw new BadRequestError(
// //           due > 0
// //             ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
// //             : "This booking is already fully paid - nothing more is due",
// //         );
// //       }
// //     }

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       await BookingPayment.create(
// //         {
// //           tenantId: creator.tenantId,
// //           bookingId: booking.id,
// //           amount: String(data.amount),
// //           tender: data.tender,
// //           notes: data.notes || null,
// //           recordedBy: creator.userId,
// //         } as any,
// //         { transaction },
// //       );
// //     });

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   // Corrects a mistaken tender after the fact - advance genuinely
// //   // taken via UPI, recorded as cash in the rush of a busy counter.
// //   // The payment itself (amount, which booking it belongs to) is
// //   // untouched - only the tender is corrected, with a reason on file
// //   // and the original value preserved for audit. originalTender is
// //   // only ever set on the FIRST edit, so a payment corrected twice
// //   // still shows what it truly started as.
// //   async editPaymentTender(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     paymentId: string,
// //     data: EditBookingPaymentTenderDTO,
// //   ) {
// //     const booking = await this.findAccessible(creator, bookingId);

// //     const payment = await BookingPayment.findOne({
// //       where: {
// //         id: paymentId,
// //         bookingId: booking.id,
// //         tenantId: creator.tenantId,
// //       },
// //     });
// //     if (!payment) {
// //       throw new NotFoundError("Payment not found on this booking");
// //     }
// //     if (payment.tender === data.newTender) {
// //       throw new BadRequestError(
// //         `This payment is already recorded as ${data.newTender}`,
// //       );
// //     }

// //     await payment.update({
// //       originalTender: payment.originalTender ?? payment.tender,
// //       tender: data.newTender,
// //       tenderEditedBy: creator.userId,
// //       tenderEditedAt: new Date(),
// //       tenderEditReason: data.reason,
// //     } as any);

// //     return this.getBookingById(creator, booking.id);
// //   }

// //   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role === "tenant_super_admin") {
// //       if (filters.locationId) where.locationId = filters.locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }

// //     // NEW - auto-expiry for stale "requested" bookings. A booking that
// //     // was only ever "requested" (never confirmed) and whose eventDate
// //     // has already passed has no reason to keep showing as "Pending"
// //     // forever - the event date it was requested for is gone, there's
// //     // nothing left to accept. There's no cron/scheduled job anywhere
// //     // in this app, so rather than add one, this runs as a side effect
// //     // of every listBookings call: any "requested" row in the same
// //     // tenant/location scope this caller can already see, with
// //     // eventDate before today (IST), is flipped to "cancelled" right
// //     // here, before the SELECT below runs - so the caller always gets
// //     // fresh, already-corrected statuses, same call, no separate step.
// //     // This is the ONLY automatic status transition in the whole
// //     // booking flow - "confirmed" bookings never auto-change; completing
// //     // or cancelling those is still always an explicit admin action via
// //     // PATCH /:id/complete or /:id/cancel.
// //     await Booking.update(
// //       { status: "cancelled" },
// //       {
// //         where: {
// //           ...where,
// //           status: "requested",
// //           eventDate: { [Op.lt]: istTodayISO() },
// //         },
// //       },
// //     );

// //     if (filters.status) where.status = filters.status;
// //     if (filters.customerId) where.customerId = filters.customerId;

// //     if (filters.startDate && filters.endDate) {
// //       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
// //     } else if (filters.startDate) {
// //       where.eventDate = { [Op.gte]: filters.startDate };
// //     } else if (filters.endDate) {
// //       where.eventDate = { [Op.lte]: filters.endDate };
// //     }

// //     const bookings = await Booking.findAll({
// //       where,
// //       include: BOOKING_INCLUDES,
// //       // NEW - when a caller caps the result with `limit`, order by
// //       // most-recently-submitted first instead of by event date. The
// //       // one caller that uses `limit` (the dashboard's "New Party
// //       // Requests" widget) wants the latest requests, not whichever
// //       // ones happen to have the earliest event date - ordering by
// //       // eventDate could otherwise push a just-submitted request out
// //       // of the capped result behind older requests for closer dates.
// //       order: filters.limit
// //         ? [["createdAt", "DESC"]]
// //         : [
// //             ["eventDate", "ASC"],
// //             ["startTime", "ASC"],
// //           ],
// //       ...(filters.limit ? { limit: filters.limit } : {}),
// //     });

// //     // N+1 on payment sums is fine here - a calendar month's worth of
// //     // bookings is a small, bounded list, not an unbounded table scan,
// //     // and when a limit is used it's bounded by that instead.
// //     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
// //   }

// //   async getBookingById(creator: CreatorContext, bookingId: string) {
// //     const booking = await this.findAccessible(creator, bookingId, true);
// //     return this.attachPaymentSummary(booking);
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     bookingId: string,
// //     withIncludes = false,
// //   ) {
// //     const booking = await Booking.findOne({
// //       where: { id: bookingId, tenantId: creator.tenantId },
// //       include: withIncludes ? BOOKING_INCLUDES : undefined,
// //     });
// //     if (!booking) throw new NotFoundError("Booking not found");
// //     await this.assertLocationAllowed(creator, booking.locationId);

// //     // NEW - the same auto-expiry listBookings does for a whole list,
// //     // applied here too for a SINGLE booking fetched directly by id
// //     // (BookingDetailModal, or any of confirmBooking/updateBooking/
// //     // completeBooking/cancelBooking/recordPayment below, which all
// //     // start by calling this). Without this, a booking opened straight
// //     // by id (a deep link, or clicking it before any list ever
// //     // reloaded it) could still show stale as "requested" even past
// //     // its event date - and worse, confirmBooking would have let staff
// //     // "confirm" a request for a date that's already gone. Flipping it
// //     // here first means every path into a single booking sees the
// //     // same corrected status as the list does, and confirmBooking's
// //     // own `status !== "requested"` check now correctly rejects it
// //     // with "already cancelled" instead of allowing a stale confirm.
// //     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
// //       await booking.update({ status: "cancelled" });
// //     }

// //     return booking;
// //   }

// //   private async assertRoomAvailable(
// //     tenantId: string,
// //     locationId: string,
// //     roomId: string,
// //   ) {
// //     const room = await PartyRoom.findOne({
// //       where: { id: roomId, tenantId, locationId, status: "active" },
// //     });
// //     if (!room) {
// //       throw new BadRequestError("That room isn't available at this branch");
// //     }
// //   }

// //   private async assertHostValid(
// //     tenantId: string,
// //     locationId: string,
// //     hostId: string,
// //   ) {
// //     const host = await Employee.findOne({
// //       where: { id: hostId, tenantId, locationId, status: "active" },
// //     });
// //     if (!host) {
// //       throw new BadRequestError("That employee isn't available at this branch");
// //     }
// //   }

// //   private timeToMinutes(t: string): number {
// //     const [h, m] = t.split(":").map(Number);
// //     return h * 60 + m;
// //   }

// //   // The actual fix for "how can two bookings exist at the same time
// //   // in the same store" - checked on both create and update, since
// //   // changing a time or room on an existing booking can create a new
// //   // conflict just as easily as making a fresh one can. Two bookings
// //   // whose times overlap are only allowed to coexist when BOTH have a
// //   // different, explicitly assigned room - proof they're genuinely in
// //   // separate physical spaces. Anything else (same room, or either one
// //   // missing a room) is treated as a conflict, since there's no way to
// //   // be sure they're not competing for the same space.
// //   private async assertNoConflict(
// //     tenantId: string,
// //     locationId: string,
// //     eventDate: string,
// //     startTime: string,
// //     durationHours: number,
// //     roomId: string | null | undefined,
// //     excludeBookingId?: string,
// //   ) {
// //     const newStart = this.timeToMinutes(startTime);
// //     const newEnd = newStart + Math.round(durationHours * 60);

// //     const where: any = {
// //       tenantId,
// //       locationId,
// //       eventDate,
// //       status: { [Op.notIn]: ["cancelled", "completed"] },
// //     };
// //     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

// //     const sameDayBookings = await Booking.findAll({ where });

// //     for (const existing of sameDayBookings) {
// //       const existingStart = this.timeToMinutes(existing.startTime);
// //       const existingEnd =
// //         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
// //       const overlaps = newStart < existingEnd && existingStart < newEnd;
// //       if (!overlaps) continue;

// //       const differentAssignedRooms =
// //         roomId && existing.roomId && roomId !== existing.roomId;
// //       if (differentAssignedRooms) continue;

// //       throw new ConflictError(
// //         `This overlaps with an existing ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h)` +
// //           (existing.roomId
// //             ? ""
// //             : " - assign different rooms to both bookings to allow them to run at the same time"),
// //       );
// //     }
// //   }

// //   // --- Party rooms ---

// //   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
// //     const locationId =
// //       creator.role === "tenant_super_admin"
// //         ? data.locationId
// //         : creator.locationIds[0];
// //     if (!locationId) throw new BadRequestError("locationId is required");
// //     await this.assertLocationAllowed(creator, locationId);

// //     return PartyRoom.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       name: data.name,
// //       capacity: data.capacity,
// //     } as any);
// //   }

// //   async updateRoom(
// //     creator: CreatorContext,
// //     roomId: string,
// //     data: UpdateRoomDTO,
// //   ) {
// //     const room = await PartyRoom.findOne({
// //       where: { id: roomId, tenantId: creator.tenantId },
// //     });
// //     if (!room) throw new NotFoundError("Room not found");
// //     await this.assertLocationAllowed(creator, room.locationId);

// //     await room.update({
// //       name: data.name ?? room.name,
// //       capacity: data.capacity ?? room.capacity,
// //       status: data.status ?? room.status,
// //     });
// //     return room;
// //   }

// //   async listRooms(creator: CreatorContext, locationId?: string) {
// //     const where: any = { tenantId: creator.tenantId, status: "active" };
// //     if (creator.role === "tenant_super_admin") {
// //       if (locationId) where.locationId = locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
// //   }
// // }

// // export default new BookingService();

// import { Op, Transaction } from "sequelize";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import Party from "../db/models/party";
// import PartyRoom from "../db/models/partyRoom";
// import Customer from "../db/models/customer";
// import Package from "../db/models/package";
// import Employee from "../db/models/employee";
// import Location from "../db/models/location";
// import sequelize from "../db/models/sequelize";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CreateBookingDTO,
//   UpdateBookingDTO,
//   RecordBookingPaymentDTO,
//   RecordGroupPaymentDTO,
//   EditBookingPaymentTenderDTO,
//   RefundBookingPaymentDTO,
//   ListBookingsDTO,
//   RequestBookingDTO,
//   CreateRoomDTO,
//   UpdateRoomDTO,
//   UpdateGuestsDTO,
// } from "../dto/booking.dto";
// import expoPushService from "./expoPush.service";
// import cashDrawerService from "./cashDrawer.service";
// import {
//   refundPaymentInTx,
//   refundAmountInTx,
//   netPaidOnBooking,
// } from "./bookingRefund.service";
// // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // (see the comment inside listBookings).
// import { istTodayISO } from "../utils/date.util";

// // MUST stay identical to the prefix CreatePartyModal.jsx / party.service.ts use
// // for a walk-in party's behind-the-scenes booking. A walk-in is happening NOW
// // in the shop, so it can never "clash" with a calendar booking or another
// // walk-in - the store can run any number of parties at the same time.
// export const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";
// const isAutoWalkIn = (notes?: string | null) =>
//   typeof notes === "string" && notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // A customer's own auth context, distinct from staff CreatorContext -
// // used only by requestBooking, the app-side entry point.
// interface CustomerContext {
//   tenantId: string;
//   customerId: string;
// }

// const BOOKING_INCLUDES = [
//   {
//     model: Customer,
//     attributes: ["id", "name", "phone", "email"],
//   },
//   { model: Package, attributes: ["id", "name", "type"] },
//   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
//   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
//   { model: Location, attributes: ["id", "name", "address"] },
// ];

// class BookingService {
//   // Same pattern as every other service in this codebase.
//   private async assertLocationAllowed(
//     creator: CreatorContext,
//     locationId: string,
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage bookings at your own branch",
//       );
//     }
//   }

//   // Sums the payment trail rather than trusting a stored total - the
//   // same reasoning as every other money figure in this system:
//   // reconstructable from source records, never a number that can
//   // silently drift from what actually happened.
//   private async computePaymentSummary(
//     bookingId: string,
//     price: string,
//     transaction?: Transaction,
//   ) {
//     const payments = await BookingPayment.findAll({
//       where: { bookingId },
//       order: [["createdAt", "ASC"]],
//       transaction,
//     });
//     const amountPaid = payments.reduce(
//       (sum, p) => sum + parseFloat(p.amount),
//       0,
//     );
//     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
//     return {
//       payments,
//       amountPaid: amountPaid.toFixed(2),
//       balanceDue: balanceDue.toFixed(2),
//     };
//   }

//   private async attachPaymentSummary(booking: Booking) {
//     const { payments, amountPaid, balanceDue } =
//       await this.computePaymentSummary(booking.id, booking.price);
//     const plain = booking.toJSON() as any;
//     plain.payments = payments;
//     plain.amountPaid = amountPaid;
//     plain.balanceDue = balanceDue;
//     return plain;
//   }

//   // Point-in-time copy of what this package promises, captured the
//   // moment it's attached to a booking. See the migration's comment on
//   // package_snapshot for why this isn't just a live join - an old
//   // booking's confirmation must keep showing what was actually
//   // promised, even if the package is later renamed, repriced, or
//   // deactivated.
//   // private buildPackageSnapshot(pkg: Package) {
//   //   return {
//   //     id: pkg.id,
//   //     name: pkg.name,
//   //     type: pkg.type,
//   //     basePrice: pkg.basePrice,
//   //     bonusValue: pkg.bonusValue,
//   //     guestCount: pkg.guestCount,
//   //     durationHours: pkg.durationHours,
//   //   };
//   // }
//   private buildPackageSnapshot(pkg: Package) {
//     return {
//       id: pkg.id,
//       name: pkg.name,
//       type: pkg.type,
//       pricingType: pkg.pricingType,
//       basePrice: pkg.basePrice,
//       bonusValue: pkg.bonusValue,
//       guestCount: pkg.guestCount,
//       durationHours: pkg.durationHours,
//     };
//   }

//   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
//     const locationId =
//       creator.role === "tenant_super_admin"
//         ? data.locationId
//         : creator.locationIds[0];
//     if (!locationId) {
//       throw new BadRequestError("locationId is required");
//     }
//     await this.assertLocationAllowed(creator, locationId);

//     // Exactly one of these is set - the schema's refine() already
//     // guarantees that, this just resolves which path applies. A guest
//     // booking never touches the Customer table at all - no card, no
//     // profile, nothing searchable later, exactly as asked.
//     if (data.customerId) {
//       const customer = await Customer.findOne({
//         where: {
//           id: data.customerId,
//           tenantId: creator.tenantId,
//           deletedAt: null,
//         },
//       });
//       if (!customer) throw new NotFoundError("Customer not found");
//     }

//     if (data.category === "other" && !data.customCategory?.trim()) {
//       throw new BadRequestError('Enter a category name when using "Other"');
//     }

//     let packageSnapshot: Record<string, any> | null = null;
//     if (data.packageId) {
//       const pkg = await Package.findOne({
//         where: {
//           id: data.packageId,
//           tenantId: creator.tenantId,
//           deletedAt: null,
//         },
//       });
//       if (!pkg) throw new NotFoundError("Package not found");
//       packageSnapshot = this.buildPackageSnapshot(pkg);
//     }

//     if (data.roomId) {
//       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
//     }

//     if (data.hostId) {
//       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
//     }

//     if (!isAutoWalkIn(data.notes)) {
//       await this.assertNoConflict(
//         creator.tenantId,
//         locationId,
//         data.eventDate,
//         data.startTime,
//         data.durationHours,
//         data.roomId,
//         undefined,
//         data.force,
//       );
//     }

//     // Staff typing this in directly IS the confirmation - there's no
//     // "pending review" step for a booking the store manager themselves
//     // created, unlike an online request nobody at the store has seen
//     // yet. Saves an unnecessary extra click for the common case.
//     const booking = await Booking.create({
//       tenantId: creator.tenantId,
//       locationId,
//       customerId: data.customerId || null,
//       guestName: data.guestName?.trim() || null,
//       guestPhone: data.guestPhone?.trim() || null,
//       category: data.category,
//       customCategory: data.category === "other" ? data.customCategory! : null,
//       eventDate: data.eventDate,
//       startTime: data.startTime,
//       durationHours: String(data.durationHours),
//       guestsAdults: data.guestsAdults ?? 0,
//       guestsChildren: data.guestsChildren ?? 0,
//       packageId: data.packageId || null,
//       packageSnapshot,
//       price: String(data.price),
//       roomId: data.roomId || null,
//       hostId: data.hostId || null,
//       status: "confirmed",
//       source: "in_store",
//       notes: data.notes || null,
//       createdByUserId: creator.userId,
//       confirmedBy: creator.userId,
//       confirmedAt: new Date(),
//     } as any);

//     return this.getBookingById(creator, booking.id);
//   }

//   // The app-side entry point. Distinct from createBooking: a customer
//   // never sets price/room/host, and lands as "requested" so a store
//   // manager reviews and confirms it (createBooking's staff-typed-it-in
//   // shortcut doesn't apply here - nobody at the store has seen this
//   // yet). Not wired to a route yet - ready the moment the customer-app
//   // auth middleware exists, no schema or logic changes needed.
//   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
//   //   const location = await Location.findOne({
//   //     where: { id: data.locationId, tenantId: customer.tenantId },
//   //   });
//   //   if (!location) throw new NotFoundError("Branch not found");

//   //   if (data.category === "other" && !data.customCategory?.trim()) {
//   //     throw new BadRequestError('Enter a category name when using "Other"');
//   //   }

//   //   // let price = "0";
//   //   // let packageSnapshot: Record<string, any> | null = null;
//   //   // if (data.packageId) {
//   //   //   const pkg = await Package.findOne({
//   //   //     where: {
//   //   //       id: data.packageId,
//   //   //       tenantId: customer.tenantId,
//   //   //       deletedAt: null,
//   //   //     },
//   //   //   });
//   //   //   if (!pkg) throw new NotFoundError("Package not found");
//   //   //   price = pkg.basePrice;
//   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
//   //   // }
//   //   let price = "0";
//   //   let packageSnapshot: Record<string, any> | null = null;
//   //   if (data.packageId) {
//   //     const pkg = await Package.findOne({
//   //       where: {
//   //         id: data.packageId,
//   //         tenantId: customer.tenantId,
//   //         deletedAt: null,
//   //       },
//   //     });
//   //     if (!pkg) throw new NotFoundError("Package not found");
//   //     // FIXED - this used to just take pkg.basePrice as-is, so every
//   //     // online request stored the flat per-child rate (e.g. "700")
//   //     // as if it were the whole booking's price, regardless of how
//   //     // many children were entered. Only children are billed - see
//   //     // the same rule enforced client-side in party-request.tsx.
//   //     const childCount = data.guestsChildren ?? 0;
//   //     price =
//   //       pkg.pricingType === "per_head"
//   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
//   //         : pkg.basePrice;
//   //     packageSnapshot = this.buildPackageSnapshot(pkg);
//   //   }

//   //   const booking = await Booking.create({
//   //     tenantId: customer.tenantId,
//   //     locationId: data.locationId,
//   //     customerId: customer.customerId,
//   //     category: data.category,
//   //     customCategory: data.category === "other" ? data.customCategory! : null,
//   //     eventDate: data.eventDate,
//   //     startTime: data.startTime,
//   //     durationHours: String(data.durationHours),
//   //     guestsAdults: data.guestsAdults ?? 0,
//   //     guestsChildren: data.guestsChildren ?? 0,
//   //     packageId: data.packageId || null,
//   //     packageSnapshot,
//   //     price,
//   //     status: "requested",
//   //     source: "online",
//   //     notes: data.notes || null,
//   //   } as any);

//   //   return booking;
//   // }
//   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
//     const location = await Location.findOne({
//       where: { id: data.locationId, tenantId: customer.tenantId },
//     });
//     if (!location) throw new NotFoundError("Branch not found");

//     if (data.category === "other" && !data.customCategory?.trim()) {
//       throw new BadRequestError('Enter a category name when using "Other"');
//     }

//     // let price = "0";
//     // let packageSnapshot: Record<string, any> | null = null;
//     // if (data.packageId) {
//     //   const pkg = await Package.findOne({
//     //     where: {
//     //       id: data.packageId,
//     //       tenantId: customer.tenantId,
//     //       deletedAt: null,
//     //     },
//     //   });
//     //   if (!pkg) throw new NotFoundError("Package not found");
//     //   price = pkg.basePrice;
//     //   packageSnapshot = this.buildPackageSnapshot(pkg);
//     // }
//     let price = "0";
//     let packageSnapshot: Record<string, any> | null = null;
//     if (data.packageId) {
//       const pkg = await Package.findOne({
//         where: {
//           id: data.packageId,
//           tenantId: customer.tenantId,
//           deletedAt: null,
//         },
//       });
//       if (!pkg) throw new NotFoundError("Package not found");
//       // FIXED - this used to just take pkg.basePrice as-is, so every
//       // online request stored the flat per-child rate (e.g. "700")
//       // as if it were the whole booking's price, regardless of how
//       // many children were entered. Only children are billed - see
//       // the same rule enforced client-side in party-request.tsx.
//       const childCount = data.guestsChildren ?? 0;
//       price =
//         pkg.pricingType === "per_head"
//           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
//           : pkg.basePrice;
//       packageSnapshot = this.buildPackageSnapshot(pkg);
//     }

//     // NEW - stops a customer from raising a second request for the
//     // same event date while an earlier one is still live. "Live"
//     // means anything except cancelled - a confirmed booking and a
//     // still-pending request for that date both count, since either
//     // way there's already a real request on file for that day.
//     const existingForDate = await Booking.findOne({
//       where: {
//         tenantId: customer.tenantId,
//         customerId: customer.customerId,
//         eventDate: data.eventDate,
//         status: { [Op.notIn]: ["cancelled"] },
//       },
//     });
//     if (existingForDate) {
//       throw new ConflictError(
//         "You've already submitted a request for this date - check My Bookings for its status.",
//       );
//     }

//     const booking = await Booking.create({
//       tenantId: customer.tenantId,
//       locationId: data.locationId,
//       customerId: customer.customerId,
//       category: data.category,
//       customCategory: data.category === "other" ? data.customCategory! : null,
//       eventDate: data.eventDate,
//       startTime: data.startTime,
//       durationHours: String(data.durationHours),
//       guestsAdults: data.guestsAdults ?? 0,
//       guestsChildren: data.guestsChildren ?? 0,
//       packageId: data.packageId || null,
//       packageSnapshot,
//       price,
//       status: "requested",
//       source: "online",
//       notes: data.notes || null,
//     } as any);

//     return booking;
//   }
//   // Customer-facing: every booking they've ever requested, any status -
//   // so they can track a request from "requested" through to "confirmed",
//   // or see past parties. Same BOOKING_INCLUDES as the staff view.
//   async getMyBookings(customer: CustomerContext) {
//     const bookings = await Booking.findAll({
//       where: { tenantId: customer.tenantId, customerId: customer.customerId },
//       include: BOOKING_INCLUDES,
//       order: [
//         ["eventDate", "DESC"],
//         ["startTime", "DESC"],
//       ],
//     });
//     return bookings;
//   }

//   async updateBooking(
//     creator: CreatorContext,
//     bookingId: string,
//     data: UpdateBookingDTO,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);

//     if (booking.status === "cancelled" || booking.status === "completed") {
//       throw new BadRequestError(
//         `Can't edit a booking that's already ${booking.status}`,
//       );
//     }

//     const nextCategory = data.category ?? booking.category;
//     const nextCustomCategory =
//       data.customCategory !== undefined
//         ? data.customCategory
//         : booking.customCategory;
//     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
//       throw new BadRequestError('Enter a category name when using "Other"');
//     }

//     if (data.roomId) {
//       await this.assertRoomAvailable(
//         creator.tenantId,
//         booking.locationId,
//         data.roomId,
//       );
//     }
//     if (data.hostId) {
//       await this.assertHostValid(
//         creator.tenantId,
//         booking.locationId,
//         data.hostId,
//       );
//     }

//     // Only worth re-checking when the actual scheduling inputs
//     // change - editing notes or guest counts can't create a new
//     // conflict, and re-running this on every edit would be wasted
//     // work for the common case.
//     const nextEventDate = data.eventDate ?? booking.eventDate;
//     const nextStartTime = data.startTime ?? booking.startTime;
//     const nextDurationHours =
//       data.durationHours ?? Number(booking.durationHours);
//     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
//     const schedulingChanged =
//       data.eventDate !== undefined ||
//       data.startTime !== undefined ||
//       data.durationHours !== undefined ||
//       data.roomId !== undefined;
//     if (schedulingChanged && !isAutoWalkIn(booking.notes)) {
//       await this.assertNoConflict(
//         creator.tenantId,
//         booking.locationId,
//         nextEventDate,
//         nextStartTime,
//         nextDurationHours,
//         nextRoomId,
//         booking.id,
//         data.force,
//       );
//     }

//     // Changing which package is attached means the snapshot has to
//     // change with it - otherwise the confirmation would keep showing
//     // whatever the OLD package promised. Explicitly clearing the
//     // package (packageId: null) clears the snapshot too, rather than
//     // leaving a snapshot with nothing to point at.
//     let packageSnapshot = booking.packageSnapshot;
//     if (data.packageId !== undefined) {
//       if (data.packageId === null) {
//         packageSnapshot = null;
//       } else {
//         const pkg = await Package.findOne({
//           where: {
//             id: data.packageId,
//             tenantId: creator.tenantId,
//             deletedAt: null,
//           },
//         });
//         if (!pkg) throw new NotFoundError("Package not found");
//         packageSnapshot = this.buildPackageSnapshot(pkg);
//       }
//     }

//     await booking.update({
//       category: nextCategory,
//       customCategory: nextCategory === "other" ? nextCustomCategory : null,
//       guestName:
//         data.guestName !== undefined
//           ? data.guestName.trim()
//           : booking.guestName,
//       guestPhone:
//         data.guestPhone !== undefined
//           ? data.guestPhone.trim()
//           : booking.guestPhone,
//       eventDate: nextEventDate,
//       startTime: nextStartTime,
//       durationHours: String(nextDurationHours),
//       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
//       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
//       packageId:
//         data.packageId !== undefined ? data.packageId : booking.packageId,
//       packageSnapshot,
//       price: data.price != null ? String(data.price) : booking.price,
//       roomId: nextRoomId,
//       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
//       notes: data.notes !== undefined ? data.notes : booking.notes,
//     });

//     return this.getBookingById(creator, booking.id);
//   }

//   // Specifically for reviewing an online request - staff-created
//   // bookings are already confirmed at creation, so this mainly
//   // matters for the app-side flow once it exists.
//   // async confirmBooking(creator: CreatorContext, bookingId: string) {
//   //   const booking = await this.findAccessible(creator, bookingId);
//   //   if (booking.status !== "requested") {
//   //     throw new BadRequestError(
//   //       `Can't confirm a booking that's already ${booking.status}`,
//   //     );
//   //   }
//   //   // A requested booking (from the future app-side flow, or one left
//   //   // pending) might now conflict with something confirmed since it
//   //   // was made - worth catching at the moment it becomes a real
//   //   // commitment, same as createBooking's auto-confirm already does.
//   //   await this.assertNoConflict(
//   //     creator.tenantId,
//   //     booking.locationId,
//   //     booking.eventDate,
//   //     booking.startTime,
//   //     Number(booking.durationHours),
//   //     booking.roomId,
//   //     booking.id,
//   //   );
//   //   await booking.update({
//   //     status: "confirmed",
//   //     confirmedBy: creator.userId,
//   //     confirmedAt: new Date(),
//   //   });
//   //   return this.getBookingById(creator, booking.id);
//   // }

//   async confirmBooking(
//     creator: CreatorContext,
//     bookingId: string,
//     force?: boolean,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);
//     if (booking.status !== "requested") {
//       throw new BadRequestError(
//         `Can't confirm a booking that's already ${booking.status}`,
//       );
//     }
//     // A requested booking (from the future app-side flow, or one left
//     // pending) might now conflict with something confirmed since it
//     // was made - worth catching at the moment it becomes a real
//     // commitment, same as createBooking's auto-confirm already does.
//     if (!isAutoWalkIn(booking.notes)) {
//       await this.assertNoConflict(
//         creator.tenantId,
//         booking.locationId,
//         booking.eventDate,
//         booking.startTime,
//         Number(booking.durationHours),
//         booking.roomId,
//         booking.id,
//         force,
//       );
//     }
//     await booking.update({
//       status: "confirmed",
//       confirmedBy: creator.userId,
//       confirmedAt: new Date(),
//     });

//     // NEW - push notification the moment staff confirms it, not just
//     // whenever the customer next happens to open the app. Silently
//     // does nothing if the customer never granted push permission.
//     if (booking.customerId) {
//       const customer = await Customer.findOne({
//         where: { id: booking.customerId },
//       });
//       if (customer?.pushToken) {
//         await expoPushService.send({
//           to: customer.pushToken,
//           title: "Your booking is confirmed! 🎉",
//           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
//           data: { type: "booking_confirmed", bookingId: booking.id },
//         });
//       }
//     }

//     return this.getBookingById(creator, booking.id);
//   }
//   async completeBooking(creator: CreatorContext, bookingId: string) {
//     const booking = await this.findAccessible(creator, bookingId);
//     if (booking.status === "cancelled" || booking.status === "completed") {
//       throw new BadRequestError(`This booking is already ${booking.status}`);
//     }
//     // NEW (Phase 2) - a party that is still open on this booking is settled
//     // from its bill (settling completes the booking), and a booking can't be
//     // completed while money is still due.
//     const openParty = await Party.findOne({
//       where: { bookingId: booking.id, tenantId: creator.tenantId },
//       attributes: ["id", "status", "settledAt", "label"],
//     });
//     if (openParty && openParty.status !== "voided" && !openParty.settledAt) {
//       throw new BadRequestError(
//         `The party "${openParty.label}" is still open. Settle it from its bill - that completes this booking.`,
//       );
//     }
//     const paidNet = await netPaidOnBooking(creator.tenantId, booking.id);
//     const owed = Math.round((Number(booking.price) - paidNet) * 100) / 100;
//     if (owed > 0.005) {
//       throw new BadRequestError(
//         `₹${owed.toFixed(2)} is still due on this booking. Collect it first, then complete.`,
//       );
//     }
//     await booking.update({ status: "completed" });
//     return this.getBookingById(creator, booking.id);
//   }

//   // async cancelBooking(
//   //   creator: CreatorContext,
//   //   bookingId: string,
//   //   reason: string,
//   // ) {
//   //   if (!reason?.trim()) {
//   //     throw new BadRequestError(
//   //       "A reason is required before cancelling a booking",
//   //     );
//   //   }
//   //   const booking = await this.findAccessible(creator, bookingId);
//   //   if (booking.status === "cancelled") {
//   //     throw new BadRequestError("This booking is already cancelled");
//   //   }
//   //   await booking.update({
//   //     status: "cancelled",
//   //     cancelledBy: creator.userId,
//   //     cancelledAt: new Date(),
//   //     cancelledReason: reason.trim(),
//   //   });
//   //   return this.getBookingById(creator, booking.id);
//   // }
//   async cancelBooking(
//     creator: CreatorContext,
//     bookingId: string,
//     reason: string,
//     advanceAction?: "refund" | "keep",
//     cancelFee?: number,
//   ) {
//     if (!reason?.trim()) {
//       throw new BadRequestError(
//         "A reason is required before cancelling a booking",
//       );
//     }
//     const booking = await this.findAccessible(creator, bookingId);
//     if (booking.status === "cancelled") {
//       throw new BadRequestError("This booking is already cancelled");
//     }

//     // NEW - a party that is already open on this booking must be voided
//     // first (that also switches its cards off); cancelling only the booking
//     // would leave live party cards behind.
//     const linkedParty = await Party.findOne({
//       where: { bookingId: booking.id, tenantId: creator.tenantId },
//       attributes: ["id", "status", "settledAt", "label"],
//     });
//     if (linkedParty && linkedParty.status !== "voided") {
//       throw new BadRequestError(
//         `A party ("${linkedParty.label}") is already open on this booking. Void the party first, then cancel the booking.`,
//       );
//     }

//     // NEW - money already taken must be dealt with explicitly, otherwise the
//     // reports call it "reversed" while the cash is still in the drawer.
//     const payments = await BookingPayment.findAll({
//       where: { bookingId: booking.id, tenantId: creator.tenantId },
//     });
//     const paidTotal = payments.reduce((s, p) => s + Number(p.amount), 0);
//     if (paidTotal > 0 && !advanceAction) {
//       throw new BadRequestError(
//         `₹${paidTotal.toFixed(2)} advance was taken on this booking. Choose whether it is refunded or kept.`,
//       );
//     }

//     // NEW (Phase 2) - cancel but keep a fee. The manager sets the fee; the rest
//     // of the advance goes back as proper refund lines (cash leaves the drawer),
//     // and the fee stays as the booking's revenue.
//     const fee = Math.round(Number(cancelFee ?? 0) * 100) / 100;
//     if (fee > 0) {
//       if (advanceAction !== "refund") {
//         throw new BadRequestError(
//           "A cancellation fee can only be kept when the rest of the advance is refunded",
//         );
//       }
//       if (fee > paidTotal + 0.005) {
//         throw new BadRequestError(
//           `The fee (₹${fee}) can't be more than the advance taken (₹${paidTotal.toFixed(2)})`,
//         );
//       }
//     }
//     const keepFee = fee > 0.004 && fee < paidTotal - 0.005;

//     // CHANGED (Phase 1) - the drawer reversal and the cancel are ONE
//     // transaction now. If the cash-drawer day is closed the whole cancel rolls
//     // back, so books and drawer can never disagree (before, a failure half way
//     // through the payments could leave some reversed and the booking open).
//     await sequelize.transaction(async (transaction: Transaction) => {
//       if (keepFee) {
//         await refundAmountInTx(
//           {
//             tenantId: creator.tenantId,
//             booking,
//             amount: Math.round((paidTotal - fee) * 100) / 100,
//             reason:
//               `Booking cancelled - Rs ${fee} cancellation fee kept (${reason.trim()})`.slice(
//                 0,
//                 200,
//               ),
//             actorId: creator.userId,
//           },
//           transaction,
//         );
//       } else if (paidTotal > 0 && advanceAction === "refund") {
//         for (const p of payments) {
//           if (p.kind === "refund") continue;
//           await cashDrawerService.reverseMovementsForSourceInTx(
//             "booking_payment",
//             p.id,
//             creator.userId,
//             `Booking cancelled - advance refunded (${reason.trim()})`.slice(
//               0,
//               250,
//             ),
//             transaction,
//           );
//         }
//       }

//       await booking.update(
//         {
//           status: "cancelled",
//           cancelledBy: creator.userId,
//           cancelledAt: new Date(),
//           cancelledReason: keepFee
//             ? `${reason.trim()} (cancellation fee ₹${fee} kept)`.slice(0, 500)
//             : reason.trim(),
//           // the fee that is kept stays in revenue, so it counts as forfeited
//           advanceForfeited:
//             keepFee || (paidTotal > 0 && advanceAction === "keep"),
//         } as any,
//         { transaction },
//       );
//     });

//     // NEW - lets the customer know their booking was cancelled and
//     // why, rather than only finding out if they happen to open the
//     // app and check later.
//     if (booking.customerId) {
//       const customer = await Customer.findOne({
//         where: { id: booking.customerId },
//       });
//       if (customer?.pushToken) {
//         await expoPushService.send({
//           to: customer.pushToken,
//           title: "Your booking was cancelled",
//           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
//           data: { type: "booking_cancelled", bookingId: booking.id },
//         });
//       }
//     }

//     return this.getBookingById(creator, booking.id);
//   }

//   // NEW - the guest count is a plan, not a contract: it can be corrected until
//   // the event is over / the bill is settled. Cashier-safe (no price override).
//   // If the attached package is priced per head the price follows the new
//   // child count - but never below what was already paid.
//   async updateGuests(
//     creator: CreatorContext,
//     bookingId: string,
//     data: UpdateGuestsDTO,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);
//     if (booking.status === "cancelled" || booking.status === "completed") {
//       throw new BadRequestError(
//         `Can't change guests on a ${booking.status} booking`,
//       );
//     }
//     const linkedParty = await Party.findOne({
//       where: { bookingId: booking.id, tenantId: creator.tenantId },
//       attributes: ["id", "settledAt", "status"],
//     });
//     if (linkedParty?.settledAt) {
//       throw new BadRequestError(
//         "This party is settled - guest numbers are locked",
//       );
//     }

//     let nextPrice = booking.price;
//     const snap: any = booking.packageSnapshot;
//     if (snap?.pricingType === "per_head" && !linkedParty) {
//       nextPrice = (parseFloat(snap.basePrice) * data.guestsChildren).toFixed(2);
//       const { amountPaid } = await this.computePaymentSummary(
//         booking.id,
//         nextPrice,
//       );
//       if (parseFloat(amountPaid) > parseFloat(nextPrice) + 0.005) {
//         throw new BadRequestError(
//           `With ${data.guestsChildren} children the total would be ₹${nextPrice}, but ₹${amountPaid} is already paid. Ask a manager to adjust.`,
//         );
//       }
//     }

//     await booking.update({
//       guestsAdults: data.guestsAdults,
//       guestsChildren: data.guestsChildren,
//       price: nextPrice,
//     });
//     return this.getBookingById(creator, booking.id);
//   }
//   async recordPayment(
//     creator: CreatorContext,
//     bookingId: string,
//     data: RecordBookingPaymentDTO,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);

//     // NEW (Phase 1) - same key again (double tap / retry) = answer the first
//     // attempt, never record a second payment.
//     if (data.clientRequestId) {
//       const seen = await BookingPayment.findOne({
//         where: {
//           tenantId: creator.tenantId,
//           clientRequestId: data.clientRequestId,
//         },
//       });
//       if (seen) {
//         if (seen.bookingId !== booking.id) {
//           throw new ConflictError(
//             "This request was already used for a different booking",
//           );
//         }
//         return this.getBookingById(creator, booking.id);
//       }
//     }

//     if (booking.status === "cancelled") {
//       throw new BadRequestError(
//         "Can't record a payment against a cancelled booking",
//       );
//     }

//     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
//     // than what was actually due (and there are no refunds to fix it later).
//     //  * a settled party's bill is locked - nothing more can be collected;
//     //  * when the booking has a price, a payment can't exceed the balance.
//     // A booking with price 0 ("amount to be decided later") still accepts an
//     // advance, exactly as before.
//     const linkedParty = await Party.findOne({
//       where: { bookingId: booking.id, tenantId: creator.tenantId },
//       attributes: ["id", "settledAt", "status"],
//     });
//     if (linkedParty?.settledAt) {
//       throw new BadRequestError(
//         "This party is settled and its bill is locked - no more payments can be recorded",
//       );
//     }
//     await sequelize.transaction(async (transaction: Transaction) => {
//       // NEW - lock the booking row, then check the balance INSIDE the same
//       // transaction, so two people taking an advance at the same moment can't
//       // together collect more than is due.
//       const locked = await Booking.findOne({
//         where: { id: booking.id, tenantId: creator.tenantId },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });
//       const bookingPrice = Number(locked?.price || 0);
//       if (bookingPrice > 0) {
//         const existing = await BookingPayment.findAll({
//           where: { tenantId: creator.tenantId, bookingId: booking.id },
//           attributes: ["amount"],
//           transaction,
//         });
//         const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
//         const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
//         if (Number(data.amount) > due + 0.005) {
//           throw new BadRequestError(
//             due > 0
//               ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
//               : "This booking is already fully paid - nothing more is due",
//           );
//         }
//       }
//       await BookingPayment.create(
//         {
//           tenantId: creator.tenantId,
//           bookingId: booking.id,
//           amount: String(data.amount),
//           tender: data.tender,
//           notes: data.notes || null,
//           recordedBy: creator.userId,
//           clientRequestId: data.clientRequestId ?? null,
//         } as any,
//         { transaction },
//       );
//     });

//     return this.getBookingById(creator, booking.id);
//   }

//   // NEW (Phase 1) - undo (part of) a payment taken by mistake (wrong amount,
//   // wrong booking, customer changed their mind). Manager / owner only (router).
//   // Adds a negative "refund" row - nothing is deleted - and, for cash, takes the
//   // money back out of the cash drawer in the SAME transaction.
//   // ══════════════════════════════════════════════════════════════
//   // Phase 3 - what is connected to this booking: its party (if any) and the
//   // same customer's other bookings that are still open or still owe money.
//   // The same customer = same customerId, or (for a guest) the same phone.
//   // ══════════════════════════════════════════════════════════════
//   async getRelated(creator: CreatorContext, bookingId: string) {
//     const booking = await this.findAccessible(creator, bookingId);
//     const r2 = (n: number) => Math.round(n * 100) / 100;

//     const party = await Party.findOne({
//       where: { bookingId: booking.id, tenantId: creator.tenantId },
//       attributes: ["id", "label", "status", "settledAt", "cardCount"],
//       order: [["createdAt", "DESC"]],
//     });
//     const paidThis = await netPaidOnBooking(creator.tenantId, booking.id);

//     const sameWho: any[] = [];
//     if (booking.customerId) sameWho.push({ customerId: booking.customerId });
//     if (booking.guestPhone && /^\d{10}$/.test(booking.guestPhone))
//       sameWho.push({ guestPhone: booking.guestPhone });

//     let others: any[] = [];
//     if (sameWho.length > 0) {
//       const where: any = {
//         tenantId: creator.tenantId,
//         id: { [Op.ne]: booking.id },
//         status: { [Op.ne]: "cancelled" },
//         [Op.or]: sameWho,
//       };
//       if (creator.role !== "tenant_super_admin") {
//         where.locationId = { [Op.in]: creator.locationIds };
//       }
//       const rows = await Booking.findAll({
//         where,
//         order: [
//           ["eventDate", "ASC"],
//           ["startTime", "ASC"],
//         ],
//         limit: 60,
//       });
//       const ids = rows.map((b) => b.id);
//       const pays = ids.length
//         ? await BookingPayment.findAll({
//             where: { tenantId: creator.tenantId, bookingId: { [Op.in]: ids } },
//             attributes: ["bookingId", "amount"],
//           })
//         : [];
//       const paidBy = new Map<string, number>();
//       for (const p of pays)
//         paidBy.set(
//           p.bookingId,
//           (paidBy.get(p.bookingId) ?? 0) + Number(p.amount),
//         );
//       const parties = ids.length
//         ? await Party.findAll({
//             where: { tenantId: creator.tenantId, bookingId: { [Op.in]: ids } },
//             attributes: ["id", "bookingId", "status", "settledAt"],
//           })
//         : [];
//       const partyBy = new Map(parties.map((p) => [p.bookingId as string, p]));
//       const today = istTodayISO();
//       others = rows
//         .map((b) => {
//           const price = Number(b.price);
//           const paid = r2(paidBy.get(b.id) ?? 0);
//           const due = r2(Math.max(0, price - paid));
//           const pt = partyBy.get(b.id);
//           return {
//             id: b.id,
//             eventDate: b.eventDate,
//             startTime: b.startTime,
//             category: b.category,
//             status: b.status,
//             price,
//             paid,
//             due,
//             partyId: pt?.id ?? null,
//             partyOpen: !!pt && pt.status !== "voided" && !pt.settledAt,
//             upcoming: String(b.eventDate).slice(0, 10) >= today,
//           };
//         })
//         // keep: still owes money, or still ahead / not completed
//         .filter(
//           (b) => b.due > 0.005 || (b.upcoming && b.status !== "completed"),
//         )
//         .slice(0, 20);
//     }

//     return {
//       bookingId: booking.id,
//       party: party
//         ? {
//             id: party.id,
//             label: party.label,
//             billingStatus:
//               party.status === "voided"
//                 ? "voided"
//                 : party.settledAt
//                   ? "settled"
//                   : "open",
//             cardCount: party.cardCount,
//             grandTotal: Number(booking.price),
//             paid: r2(paidThis),
//             due: r2(Math.max(0, Number(booking.price) - paidThis)),
//           }
//         : null,
//       others,
//       othersDueTotal: r2(others.reduce((s, b) => s + b.due, 0)),
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Phase 3 - GROUP PAYMENT. One amount, taken once, split over the picked
//   // bookings oldest event first, each capped at what it still owes. All or
//   // nothing: it is one transaction, and the same key never charges twice.
//   // Only bookings of the SAME customer can be grouped.
//   // ══════════════════════════════════════════════════════════════
//   async recordGroupPayment(
//     creator: CreatorContext,
//     data: RecordGroupPaymentDTO,
//   ) {
//     const r2 = (n: number) => Math.round(n * 100) / 100;
//     const ids = [...new Set(data.bookingIds)];
//     if (ids.length < 2) {
//       throw new BadRequestError("Pick at least two different bookings");
//     }

//     // a retry of the same attempt - already recorded, nothing more to do
//     const seen = await BookingPayment.findOne({
//       where: {
//         tenantId: creator.tenantId,
//         clientRequestId: `${data.clientRequestId}:0`,
//       },
//     });
//     if (seen) {
//       return { alreadyRecorded: true, payments: [], totalPaid: 0 };
//     }

//     const rows = await Booking.findAll({
//       where: { tenantId: creator.tenantId, id: { [Op.in]: ids } },
//     });
//     if (rows.length !== ids.length) {
//       throw new BadRequestError("One of the bookings was not found");
//     }
//     for (const b of rows)
//       await this.assertLocationAllowed(creator, b.locationId);
//     for (const b of rows) {
//       if (b.status === "cancelled") {
//         throw new BadRequestError(
//           "A cancelled booking can't be part of a group payment",
//         );
//       }
//     }
//     const who = (b: Booking) =>
//       b.customerId
//         ? `c:${b.customerId}`
//         : b.guestPhone && /^\d{10}$/.test(b.guestPhone)
//           ? `p:${b.guestPhone}`
//           : `x:${b.id}`;
//     if (new Set(rows.map(who)).size !== 1 || who(rows[0]).startsWith("x:")) {
//       throw new BadRequestError(
//         "Only bookings of the same customer can be paid together",
//       );
//     }
//     const parties = await Party.findAll({
//       where: { tenantId: creator.tenantId, bookingId: { [Op.in]: ids } },
//       attributes: ["bookingId", "settledAt", "status"],
//     });
//     if (parties.some((p) => p.settledAt && p.status !== "voided")) {
//       throw new BadRequestError(
//         "A settled party is locked - remove that booking from the group",
//       );
//     }

//     const result = await sequelize.transaction(
//       async (transaction: Transaction) => {
//         // lock in a fixed order so two cashiers can't deadlock each other
//         const locked = await Booking.findAll({
//           where: { tenantId: creator.tenantId, id: { [Op.in]: ids } },
//           order: [["id", "ASC"]],
//           transaction,
//           lock: transaction.LOCK.UPDATE,
//         });
//         const pays = await BookingPayment.findAll({
//           where: { tenantId: creator.tenantId, bookingId: { [Op.in]: ids } },
//           attributes: ["bookingId", "amount"],
//           transaction,
//         });
//         const paidBy = new Map<string, number>();
//         for (const p of pays)
//           paidBy.set(
//             p.bookingId,
//             (paidBy.get(p.bookingId) ?? 0) + Number(p.amount),
//           );
//         const ordered = [...locked].sort((a, b) =>
//           `${String(a.eventDate).slice(0, 10)} ${a.startTime}`.localeCompare(
//             `${String(b.eventDate).slice(0, 10)} ${b.startTime}`,
//           ),
//         );
//         const dues = ordered.map((b) => ({
//           b,
//           due: r2(Math.max(0, Number(b.price) - (paidBy.get(b.id) ?? 0))),
//         }));
//         const totalDue = r2(dues.reduce((s, d) => s + d.due, 0));
//         if (data.amount > totalDue + 0.005) {
//           throw new BadRequestError(
//             totalDue > 0
//               ? `Only ₹${totalDue} is due on these bookings together - you can't collect ₹${data.amount}.`
//               : "These bookings are already fully paid",
//           );
//         }
//         let left = r2(data.amount);
//         const made: { bookingId: string; amount: number }[] = [];
//         let idx = 0;
//         for (const d of dues) {
//           if (left <= 0.004) break;
//           if (d.due <= 0.004) continue;
//           const part = r2(Math.min(left, d.due));
//           await BookingPayment.create(
//             {
//               tenantId: creator.tenantId,
//               bookingId: d.b.id,
//               amount: String(part),
//               tender: data.tender,
//               notes: (
//                 data.notes || `Group payment (${ids.length} bookings)`
//               ).slice(0, 255),
//               recordedBy: creator.userId,
//               clientRequestId: `${data.clientRequestId}:${idx}`,
//             } as any,
//             { transaction },
//           );
//           made.push({ bookingId: d.b.id, amount: part });
//           left = r2(left - part);
//           idx += 1;
//         }
//         return made;
//       },
//     );
//     return {
//       alreadyRecorded: false,
//       payments: result,
//       totalPaid: r2(result.reduce((s, p) => s + p.amount, 0)),
//     };
//   }

//   async refundPayment(
//     creator: CreatorContext,
//     bookingId: string,
//     paymentId: string,
//     data: RefundBookingPaymentDTO,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);

//     if (data.clientRequestId) {
//       const seen = await BookingPayment.findOne({
//         where: {
//           tenantId: creator.tenantId,
//           clientRequestId: data.clientRequestId,
//         },
//       });
//       if (seen) return this.getBookingById(creator, booking.id);
//     }

//     const linkedParty = await Party.findOne({
//       where: { bookingId: booking.id, tenantId: creator.tenantId },
//       attributes: ["id", "settledAt"],
//     });
//     if (linkedParty?.settledAt) {
//       throw new BadRequestError(
//         "This party is settled and its bill is locked - a payment can't be refunded here",
//       );
//     }

//     await sequelize.transaction(async (transaction: Transaction) => {
//       // one refund at a time per booking, so two managers can't refund the
//       // same rupee together
//       await Booking.findOne({
//         where: { id: booking.id, tenantId: creator.tenantId },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });
//       const payment = await BookingPayment.findOne({
//         where: {
//           id: paymentId,
//           bookingId: booking.id,
//           tenantId: creator.tenantId,
//         },
//         transaction,
//       });
//       if (!payment)
//         throw new NotFoundError("Payment not found on this booking");
//       await refundPaymentInTx(
//         {
//           tenantId: creator.tenantId,
//           booking,
//           payment,
//           amount: data.amount,
//           reason: data.reason.trim(),
//           actorId: creator.userId,
//           clientRequestId: data.clientRequestId ?? null,
//         },
//         transaction,
//       );
//     });

//     return this.getBookingById(creator, booking.id);
//   }

//   // Corrects a mistaken tender after the fact - advance genuinely
//   // taken via UPI, recorded as cash in the rush of a busy counter.
//   // The payment itself (amount, which booking it belongs to) is
//   // untouched - only the tender is corrected, with a reason on file
//   // and the original value preserved for audit. originalTender is
//   // only ever set on the FIRST edit, so a payment corrected twice
//   // still shows what it truly started as.
//   async editPaymentTender(
//     creator: CreatorContext,
//     bookingId: string,
//     paymentId: string,
//     data: EditBookingPaymentTenderDTO,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);

//     const payment = await BookingPayment.findOne({
//       where: {
//         id: paymentId,
//         bookingId: booking.id,
//         tenantId: creator.tenantId,
//       },
//     });
//     if (!payment) {
//       throw new NotFoundError("Payment not found on this booking");
//     }
//     if (payment.kind === "refund") {
//       throw new BadRequestError("A refund entry can't be edited");
//     }
//     const alreadyRefunded = await BookingPayment.count({
//       where: { tenantId: creator.tenantId, refundOfPaymentId: payment.id },
//     });
//     if (alreadyRefunded > 0) {
//       throw new BadRequestError(
//         "Part of this payment has been refunded, so its mode can't be changed",
//       );
//     }
//     if (payment.tender === data.newTender) {
//       throw new BadRequestError(
//         `This payment is already recorded as ${data.newTender}`,
//       );
//     }

//     await payment.update({
//       originalTender: payment.originalTender ?? payment.tender,
//       tender: data.newTender,
//       tenderEditedBy: creator.userId,
//       tenderEditedAt: new Date(),
//       tenderEditReason: data.reason,
//     } as any);

//     return this.getBookingById(creator, booking.id);
//   }

//   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
//     const where: any = { tenantId: creator.tenantId };

//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }

//     // NEW - auto-expiry for stale "requested" bookings. A booking that
//     // was only ever "requested" (never confirmed) and whose eventDate
//     // has already passed has no reason to keep showing as "Pending"
//     // forever - the event date it was requested for is gone, there's
//     // nothing left to accept. There's no cron/scheduled job anywhere
//     // in this app, so rather than add one, this runs as a side effect
//     // of every listBookings call: any "requested" row in the same
//     // tenant/location scope this caller can already see, with
//     // eventDate before today (IST), is flipped to "cancelled" right
//     // here, before the SELECT below runs - so the caller always gets
//     // fresh, already-corrected statuses, same call, no separate step.
//     // This is the ONLY automatic status transition in the whole
//     // booking flow - "confirmed" bookings never auto-change; completing
//     // or cancelling those is still always an explicit admin action via
//     // PATCH /:id/complete or /:id/cancel.
//     await Booking.update(
//       { status: "cancelled" },
//       {
//         where: {
//           ...where,
//           status: "requested",
//           eventDate: { [Op.lt]: istTodayISO() },
//           // NEW (Phase 1) - never silently cancel a request that has money on
//           // it: reports would call that money "reversed" while the cash is
//           // still in the drawer. Those stay visible for staff to decide.
//           [Op.and]: [
//             sequelize.literal(
//               "NOT EXISTS (SELECT 1 FROM booking_payments bp WHERE bp.booking_id = bookings.id)",
//             ),
//           ],
//         },
//       },
//     );

//     if (filters.status) where.status = filters.status;
//     if (filters.customerId) where.customerId = filters.customerId;

//     if (filters.startDate && filters.endDate) {
//       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
//     } else if (filters.startDate) {
//       where.eventDate = { [Op.gte]: filters.startDate };
//     } else if (filters.endDate) {
//       where.eventDate = { [Op.lte]: filters.endDate };
//     }

//     const bookings = await Booking.findAll({
//       where,
//       include: BOOKING_INCLUDES,
//       // NEW - when a caller caps the result with `limit`, order by
//       // most-recently-submitted first instead of by event date. The
//       // one caller that uses `limit` (the dashboard's "New Party
//       // Requests" widget) wants the latest requests, not whichever
//       // ones happen to have the earliest event date - ordering by
//       // eventDate could otherwise push a just-submitted request out
//       // of the capped result behind older requests for closer dates.
//       order: filters.limit
//         ? [["createdAt", "DESC"]]
//         : [
//             ["eventDate", "ASC"],
//             ["startTime", "ASC"],
//           ],
//       ...(filters.limit ? { limit: filters.limit } : {}),
//     });

//     // N+1 on payment sums is fine here - a calendar month's worth of
//     // bookings is a small, bounded list, not an unbounded table scan,
//     // and when a limit is used it's bounded by that instead.
//     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
//   }

//   async getBookingById(creator: CreatorContext, bookingId: string) {
//     const booking = await this.findAccessible(creator, bookingId, true);
//     return this.attachPaymentSummary(booking);
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     bookingId: string,
//     withIncludes = false,
//   ) {
//     const booking = await Booking.findOne({
//       where: { id: bookingId, tenantId: creator.tenantId },
//       include: withIncludes ? BOOKING_INCLUDES : undefined,
//     });
//     if (!booking) throw new NotFoundError("Booking not found");
//     await this.assertLocationAllowed(creator, booking.locationId);

//     // NEW - the same auto-expiry listBookings does for a whole list,
//     // applied here too for a SINGLE booking fetched directly by id
//     // (BookingDetailModal, or any of confirmBooking/updateBooking/
//     // completeBooking/cancelBooking/recordPayment below, which all
//     // start by calling this). Without this, a booking opened straight
//     // by id (a deep link, or clicking it before any list ever
//     // reloaded it) could still show stale as "requested" even past
//     // its event date - and worse, confirmBooking would have let staff
//     // "confirm" a request for a date that's already gone. Flipping it
//     // here first means every path into a single booking sees the
//     // same corrected status as the list does, and confirmBooking's
//     // own `status !== "requested"` check now correctly rejects it
//     // with "already cancelled" instead of allowing a stale confirm.
//     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
//       await booking.update({ status: "cancelled" });
//     }

//     return booking;
//   }

//   private async assertRoomAvailable(
//     tenantId: string,
//     locationId: string,
//     roomId: string,
//   ) {
//     const room = await PartyRoom.findOne({
//       where: { id: roomId, tenantId, locationId, status: "active" },
//     });
//     if (!room) {
//       throw new BadRequestError("That room isn't available at this branch");
//     }
//   }

//   private async assertHostValid(
//     tenantId: string,
//     locationId: string,
//     hostId: string,
//   ) {
//     const host = await Employee.findOne({
//       where: { id: hostId, tenantId, locationId, status: "active" },
//     });
//     if (!host) {
//       throw new BadRequestError("That employee isn't available at this branch");
//     }
//   }

//   private timeToMinutes(t: string): number {
//     const [h, m] = t.split(":").map(Number);
//     return h * 60 + m;
//   }

//   // The actual fix for "how can two bookings exist at the same time
//   // in the same store" - checked on both create and update, since
//   // changing a time or room on an existing booking can create a new
//   // conflict just as easily as making a fresh one can. Two bookings
//   // whose times overlap are only allowed to coexist when BOTH have a
//   // different, explicitly assigned room - proof they're genuinely in
//   // separate physical spaces. Anything else (same room, or either one
//   // missing a room) is treated as a conflict, since there's no way to
//   // be sure they're not competing for the same space.
//   // CHANGED - the store can run any number of parties at the same time, so a
//   // time overlap alone is NOT a conflict. The only thing worth warning about
//   // is two bookings in the SAME explicitly-assigned room at overlapping times,
//   // and even that can be overridden (`force`) after the manager has seen the
//   // warning. Walk-in parties (auto bookings) never take part in this check.
//   private async assertNoConflict(
//     tenantId: string,
//     locationId: string,
//     eventDate: string,
//     startTime: string,
//     durationHours: number,
//     roomId: string | null | undefined,
//     excludeBookingId?: string,
//     force?: boolean,
//   ) {
//     if (!roomId || force) return;
//     const newStart = this.timeToMinutes(startTime);
//     const newEnd = newStart + Math.round(durationHours * 60);

//     const where: any = {
//       tenantId,
//       locationId,
//       eventDate,
//       roomId,
//       status: { [Op.notIn]: ["cancelled", "completed"] },
//     };
//     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

//     const sameRoom = await Booking.findAll({ where });

//     for (const existing of sameRoom) {
//       if (isAutoWalkIn(existing.notes)) continue;
//       const existingStart = this.timeToMinutes(existing.startTime);
//       const existingEnd =
//         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
//       const overlaps = newStart < existingEnd && existingStart < newEnd;
//       if (!overlaps) continue;

//       throw new ConflictError(
//         `This room already has a ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h). Pick another room, or continue anyway.`,
//       );
//     }
//   }

//   // --- Party rooms ---

//   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
//     const locationId =
//       creator.role === "tenant_super_admin"
//         ? data.locationId
//         : creator.locationIds[0];
//     if (!locationId) throw new BadRequestError("locationId is required");
//     await this.assertLocationAllowed(creator, locationId);

//     return PartyRoom.create({
//       tenantId: creator.tenantId,
//       locationId,
//       name: data.name,
//       capacity: data.capacity,
//     } as any);
//   }

//   async updateRoom(
//     creator: CreatorContext,
//     roomId: string,
//     data: UpdateRoomDTO,
//   ) {
//     const room = await PartyRoom.findOne({
//       where: { id: roomId, tenantId: creator.tenantId },
//     });
//     if (!room) throw new NotFoundError("Room not found");
//     await this.assertLocationAllowed(creator, room.locationId);

//     await room.update({
//       name: data.name ?? room.name,
//       capacity: data.capacity ?? room.capacity,
//       status: data.status ?? room.status,
//     });
//     return room;
//   }

//   async listRooms(creator: CreatorContext, locationId?: string) {
//     const where: any = { tenantId: creator.tenantId, status: "active" };
//     if (creator.role === "tenant_super_admin") {
//       if (locationId) where.locationId = locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
//   }
// }

// export default new BookingService();

// import { Op, Transaction } from "sequelize";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import Party from "../db/models/party";
// import PartyRoom from "../db/models/partyRoom";
// import Customer from "../db/models/customer";
// import Package from "../db/models/package";
// import Employee from "../db/models/employee";
// import Location from "../db/models/location";
// import sequelize from "../db/models/sequelize";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CreateBookingDTO,
//   UpdateBookingDTO,
//   RecordBookingPaymentDTO,
//   EditBookingPaymentTenderDTO,
//   ListBookingsDTO,
//   RequestBookingDTO,
//   CreateRoomDTO,
//   UpdateRoomDTO,
// } from "../dto/booking.dto";
// import expoPushService from "./expoPush.service";
// // NEW - for listBookings' auto-expiry of stale "requested" bookings
// // (see the comment inside listBookings).
// import { istTodayISO } from "../utils/date.util";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // A customer's own auth context, distinct from staff CreatorContext -
// // used only by requestBooking, the app-side entry point.
// interface CustomerContext {
//   tenantId: string;
//   customerId: string;
// }

// const BOOKING_INCLUDES = [
//   {
//     model: Customer,
//     attributes: ["id", "name", "phone", "email"],
//   },
//   { model: Package, attributes: ["id", "name", "type"] },
//   { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
//   { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
//   { model: Location, attributes: ["id", "name", "address"] },
// ];

// class BookingService {
//   // Same pattern as every other service in this codebase.
//   private async assertLocationAllowed(
//     creator: CreatorContext,
//     locationId: string,
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage bookings at your own branch",
//       );
//     }
//   }

//   // Sums the payment trail rather than trusting a stored total - the
//   // same reasoning as every other money figure in this system:
//   // reconstructable from source records, never a number that can
//   // silently drift from what actually happened.
//   private async computePaymentSummary(
//     bookingId: string,
//     price: string,
//     transaction?: Transaction,
//   ) {
//     const payments = await BookingPayment.findAll({
//       where: { bookingId },
//       order: [["createdAt", "ASC"]],
//       transaction,
//     });
//     const amountPaid = payments.reduce(
//       (sum, p) => sum + parseFloat(p.amount),
//       0,
//     );
//     const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
//     return {
//       payments,
//       amountPaid: amountPaid.toFixed(2),
//       balanceDue: balanceDue.toFixed(2),
//     };
//   }

//   private async attachPaymentSummary(booking: Booking) {
//     const { payments, amountPaid, balanceDue } =
//       await this.computePaymentSummary(booking.id, booking.price);
//     const plain = booking.toJSON() as any;
//     plain.payments = payments;
//     plain.amountPaid = amountPaid;
//     plain.balanceDue = balanceDue;
//     return plain;
//   }

//   // Point-in-time copy of what this package promises, captured the
//   // moment it's attached to a booking. See the migration's comment on
//   // package_snapshot for why this isn't just a live join - an old
//   // booking's confirmation must keep showing what was actually
//   // promised, even if the package is later renamed, repriced, or
//   // deactivated.
//   // private buildPackageSnapshot(pkg: Package) {
//   //   return {
//   //     id: pkg.id,
//   //     name: pkg.name,
//   //     type: pkg.type,
//   //     basePrice: pkg.basePrice,
//   //     bonusValue: pkg.bonusValue,
//   //     guestCount: pkg.guestCount,
//   //     durationHours: pkg.durationHours,
//   //   };
//   // }
//   private buildPackageSnapshot(pkg: Package) {
//     return {
//       id: pkg.id,
//       name: pkg.name,
//       type: pkg.type,
//       pricingType: pkg.pricingType,
//       basePrice: pkg.basePrice,
//       bonusValue: pkg.bonusValue,
//       guestCount: pkg.guestCount,
//       durationHours: pkg.durationHours,
//     };
//   }

//   async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
//     const locationId =
//       creator.role === "tenant_super_admin"
//         ? data.locationId
//         : creator.locationIds[0];
//     if (!locationId) {
//       throw new BadRequestError("locationId is required");
//     }
//     await this.assertLocationAllowed(creator, locationId);

//     // Exactly one of these is set - the schema's refine() already
//     // guarantees that, this just resolves which path applies. A guest
//     // booking never touches the Customer table at all - no card, no
//     // profile, nothing searchable later, exactly as asked.
//     if (data.customerId) {
//       const customer = await Customer.findOne({
//         where: {
//           id: data.customerId,
//           tenantId: creator.tenantId,
//           deletedAt: null,
//         },
//       });
//       if (!customer) throw new NotFoundError("Customer not found");
//     }

//     if (data.category === "other" && !data.customCategory?.trim()) {
//       throw new BadRequestError('Enter a category name when using "Other"');
//     }

//     let packageSnapshot: Record<string, any> | null = null;
//     if (data.packageId) {
//       const pkg = await Package.findOne({
//         where: {
//           id: data.packageId,
//           tenantId: creator.tenantId,
//           deletedAt: null,
//         },
//       });
//       if (!pkg) throw new NotFoundError("Package not found");
//       packageSnapshot = this.buildPackageSnapshot(pkg);
//     }

//     if (data.roomId) {
//       await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
//     }

//     if (data.hostId) {
//       await this.assertHostValid(creator.tenantId, locationId, data.hostId);
//     }

//     await this.assertNoConflict(
//       creator.tenantId,
//       locationId,
//       data.eventDate,
//       data.startTime,
//       data.durationHours,
//       data.roomId,
//     );

//     // Staff typing this in directly IS the confirmation - there's no
//     // "pending review" step for a booking the store manager themselves
//     // created, unlike an online request nobody at the store has seen
//     // yet. Saves an unnecessary extra click for the common case.
//     const booking = await Booking.create({
//       tenantId: creator.tenantId,
//       locationId,
//       customerId: data.customerId || null,
//       guestName: data.guestName?.trim() || null,
//       guestPhone: data.guestPhone?.trim() || null,
//       category: data.category,
//       customCategory: data.category === "other" ? data.customCategory! : null,
//       eventDate: data.eventDate,
//       startTime: data.startTime,
//       durationHours: String(data.durationHours),
//       guestsAdults: data.guestsAdults ?? 0,
//       guestsChildren: data.guestsChildren ?? 0,
//       packageId: data.packageId || null,
//       packageSnapshot,
//       price: String(data.price),
//       roomId: data.roomId || null,
//       hostId: data.hostId || null,
//       status: "confirmed",
//       source: "in_store",
//       notes: data.notes || null,
//       createdByUserId: creator.userId,
//       confirmedBy: creator.userId,
//       confirmedAt: new Date(),
//     } as any);

//     return this.getBookingById(creator, booking.id);
//   }

//   // The app-side entry point. Distinct from createBooking: a customer
//   // never sets price/room/host, and lands as "requested" so a store
//   // manager reviews and confirms it (createBooking's staff-typed-it-in
//   // shortcut doesn't apply here - nobody at the store has seen this
//   // yet). Not wired to a route yet - ready the moment the customer-app
//   // auth middleware exists, no schema or logic changes needed.
//   // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
//   //   const location = await Location.findOne({
//   //     where: { id: data.locationId, tenantId: customer.tenantId },
//   //   });
//   //   if (!location) throw new NotFoundError("Branch not found");

//   //   if (data.category === "other" && !data.customCategory?.trim()) {
//   //     throw new BadRequestError('Enter a category name when using "Other"');
//   //   }

//   //   // let price = "0";
//   //   // let packageSnapshot: Record<string, any> | null = null;
//   //   // if (data.packageId) {
//   //   //   const pkg = await Package.findOne({
//   //   //     where: {
//   //   //       id: data.packageId,
//   //   //       tenantId: customer.tenantId,
//   //   //       deletedAt: null,
//   //   //     },
//   //   //   });
//   //   //   if (!pkg) throw new NotFoundError("Package not found");
//   //   //   price = pkg.basePrice;
//   //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
//   //   // }
//   //   let price = "0";
//   //   let packageSnapshot: Record<string, any> | null = null;
//   //   if (data.packageId) {
//   //     const pkg = await Package.findOne({
//   //       where: {
//   //         id: data.packageId,
//   //         tenantId: customer.tenantId,
//   //         deletedAt: null,
//   //       },
//   //     });
//   //     if (!pkg) throw new NotFoundError("Package not found");
//   //     // FIXED - this used to just take pkg.basePrice as-is, so every
//   //     // online request stored the flat per-child rate (e.g. "700")
//   //     // as if it were the whole booking's price, regardless of how
//   //     // many children were entered. Only children are billed - see
//   //     // the same rule enforced client-side in party-request.tsx.
//   //     const childCount = data.guestsChildren ?? 0;
//   //     price =
//   //       pkg.pricingType === "per_head"
//   //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
//   //         : pkg.basePrice;
//   //     packageSnapshot = this.buildPackageSnapshot(pkg);
//   //   }

//   //   const booking = await Booking.create({
//   //     tenantId: customer.tenantId,
//   //     locationId: data.locationId,
//   //     customerId: customer.customerId,
//   //     category: data.category,
//   //     customCategory: data.category === "other" ? data.customCategory! : null,
//   //     eventDate: data.eventDate,
//   //     startTime: data.startTime,
//   //     durationHours: String(data.durationHours),
//   //     guestsAdults: data.guestsAdults ?? 0,
//   //     guestsChildren: data.guestsChildren ?? 0,
//   //     packageId: data.packageId || null,
//   //     packageSnapshot,
//   //     price,
//   //     status: "requested",
//   //     source: "online",
//   //     notes: data.notes || null,
//   //   } as any);

//   //   return booking;
//   // }
//   async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
//     const location = await Location.findOne({
//       where: { id: data.locationId, tenantId: customer.tenantId },
//     });
//     if (!location) throw new NotFoundError("Branch not found");

//     if (data.category === "other" && !data.customCategory?.trim()) {
//       throw new BadRequestError('Enter a category name when using "Other"');
//     }

//     // let price = "0";
//     // let packageSnapshot: Record<string, any> | null = null;
//     // if (data.packageId) {
//     //   const pkg = await Package.findOne({
//     //     where: {
//     //       id: data.packageId,
//     //       tenantId: customer.tenantId,
//     //       deletedAt: null,
//     //     },
//     //   });
//     //   if (!pkg) throw new NotFoundError("Package not found");
//     //   price = pkg.basePrice;
//     //   packageSnapshot = this.buildPackageSnapshot(pkg);
//     // }
//     let price = "0";
//     let packageSnapshot: Record<string, any> | null = null;
//     if (data.packageId) {
//       const pkg = await Package.findOne({
//         where: {
//           id: data.packageId,
//           tenantId: customer.tenantId,
//           deletedAt: null,
//         },
//       });
//       if (!pkg) throw new NotFoundError("Package not found");
//       // FIXED - this used to just take pkg.basePrice as-is, so every
//       // online request stored the flat per-child rate (e.g. "700")
//       // as if it were the whole booking's price, regardless of how
//       // many children were entered. Only children are billed - see
//       // the same rule enforced client-side in party-request.tsx.
//       const childCount = data.guestsChildren ?? 0;
//       price =
//         pkg.pricingType === "per_head"
//           ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
//           : pkg.basePrice;
//       packageSnapshot = this.buildPackageSnapshot(pkg);
//     }

//     // NEW - stops a customer from raising a second request for the
//     // same event date while an earlier one is still live. "Live"
//     // means anything except cancelled - a confirmed booking and a
//     // still-pending request for that date both count, since either
//     // way there's already a real request on file for that day.
//     const existingForDate = await Booking.findOne({
//       where: {
//         tenantId: customer.tenantId,
//         customerId: customer.customerId,
//         eventDate: data.eventDate,
//         status: { [Op.notIn]: ["cancelled"] },
//       },
//     });
//     if (existingForDate) {
//       throw new ConflictError(
//         "You've already submitted a request for this date - check My Bookings for its status.",
//       );
//     }

//     const booking = await Booking.create({
//       tenantId: customer.tenantId,
//       locationId: data.locationId,
//       customerId: customer.customerId,
//       category: data.category,
//       customCategory: data.category === "other" ? data.customCategory! : null,
//       eventDate: data.eventDate,
//       startTime: data.startTime,
//       durationHours: String(data.durationHours),
//       guestsAdults: data.guestsAdults ?? 0,
//       guestsChildren: data.guestsChildren ?? 0,
//       packageId: data.packageId || null,
//       packageSnapshot,
//       price,
//       status: "requested",
//       source: "online",
//       notes: data.notes || null,
//     } as any);

//     return booking;
//   }
//   // Customer-facing: every booking they've ever requested, any status -
//   // so they can track a request from "requested" through to "confirmed",
//   // or see past parties. Same BOOKING_INCLUDES as the staff view.
//   async getMyBookings(customer: CustomerContext) {
//     const bookings = await Booking.findAll({
//       where: { tenantId: customer.tenantId, customerId: customer.customerId },
//       include: BOOKING_INCLUDES,
//       order: [
//         ["eventDate", "DESC"],
//         ["startTime", "DESC"],
//       ],
//     });
//     return bookings;
//   }

//   async updateBooking(
//     creator: CreatorContext,
//     bookingId: string,
//     data: UpdateBookingDTO,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);

//     if (booking.status === "cancelled" || booking.status === "completed") {
//       throw new BadRequestError(
//         `Can't edit a booking that's already ${booking.status}`,
//       );
//     }

//     const nextCategory = data.category ?? booking.category;
//     const nextCustomCategory =
//       data.customCategory !== undefined
//         ? data.customCategory
//         : booking.customCategory;
//     if (nextCategory === "other" && !nextCustomCategory?.trim()) {
//       throw new BadRequestError('Enter a category name when using "Other"');
//     }

//     if (data.roomId) {
//       await this.assertRoomAvailable(
//         creator.tenantId,
//         booking.locationId,
//         data.roomId,
//       );
//     }
//     if (data.hostId) {
//       await this.assertHostValid(
//         creator.tenantId,
//         booking.locationId,
//         data.hostId,
//       );
//     }

//     // Only worth re-checking when the actual scheduling inputs
//     // change - editing notes or guest counts can't create a new
//     // conflict, and re-running this on every edit would be wasted
//     // work for the common case.
//     const nextEventDate = data.eventDate ?? booking.eventDate;
//     const nextStartTime = data.startTime ?? booking.startTime;
//     const nextDurationHours =
//       data.durationHours ?? Number(booking.durationHours);
//     const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
//     const schedulingChanged =
//       data.eventDate !== undefined ||
//       data.startTime !== undefined ||
//       data.durationHours !== undefined ||
//       data.roomId !== undefined;
//     if (schedulingChanged) {
//       await this.assertNoConflict(
//         creator.tenantId,
//         booking.locationId,
//         nextEventDate,
//         nextStartTime,
//         nextDurationHours,
//         nextRoomId,
//         booking.id,
//       );
//     }

//     // Changing which package is attached means the snapshot has to
//     // change with it - otherwise the confirmation would keep showing
//     // whatever the OLD package promised. Explicitly clearing the
//     // package (packageId: null) clears the snapshot too, rather than
//     // leaving a snapshot with nothing to point at.
//     let packageSnapshot = booking.packageSnapshot;
//     if (data.packageId !== undefined) {
//       if (data.packageId === null) {
//         packageSnapshot = null;
//       } else {
//         const pkg = await Package.findOne({
//           where: {
//             id: data.packageId,
//             tenantId: creator.tenantId,
//             deletedAt: null,
//           },
//         });
//         if (!pkg) throw new NotFoundError("Package not found");
//         packageSnapshot = this.buildPackageSnapshot(pkg);
//       }
//     }

//     await booking.update({
//       category: nextCategory,
//       customCategory: nextCategory === "other" ? nextCustomCategory : null,
//       guestName:
//         data.guestName !== undefined
//           ? data.guestName.trim()
//           : booking.guestName,
//       guestPhone:
//         data.guestPhone !== undefined
//           ? data.guestPhone.trim()
//           : booking.guestPhone,
//       eventDate: nextEventDate,
//       startTime: nextStartTime,
//       durationHours: String(nextDurationHours),
//       guestsAdults: data.guestsAdults ?? booking.guestsAdults,
//       guestsChildren: data.guestsChildren ?? booking.guestsChildren,
//       packageId:
//         data.packageId !== undefined ? data.packageId : booking.packageId,
//       packageSnapshot,
//       price: data.price != null ? String(data.price) : booking.price,
//       roomId: nextRoomId,
//       hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
//       notes: data.notes !== undefined ? data.notes : booking.notes,
//     });

//     return this.getBookingById(creator, booking.id);
//   }

//   // Specifically for reviewing an online request - staff-created
//   // bookings are already confirmed at creation, so this mainly
//   // matters for the app-side flow once it exists.
//   // async confirmBooking(creator: CreatorContext, bookingId: string) {
//   //   const booking = await this.findAccessible(creator, bookingId);
//   //   if (booking.status !== "requested") {
//   //     throw new BadRequestError(
//   //       `Can't confirm a booking that's already ${booking.status}`,
//   //     );
//   //   }
//   //   // A requested booking (from the future app-side flow, or one left
//   //   // pending) might now conflict with something confirmed since it
//   //   // was made - worth catching at the moment it becomes a real
//   //   // commitment, same as createBooking's auto-confirm already does.
//   //   await this.assertNoConflict(
//   //     creator.tenantId,
//   //     booking.locationId,
//   //     booking.eventDate,
//   //     booking.startTime,
//   //     Number(booking.durationHours),
//   //     booking.roomId,
//   //     booking.id,
//   //   );
//   //   await booking.update({
//   //     status: "confirmed",
//   //     confirmedBy: creator.userId,
//   //     confirmedAt: new Date(),
//   //   });
//   //   return this.getBookingById(creator, booking.id);
//   // }

//   async confirmBooking(creator: CreatorContext, bookingId: string) {
//     const booking = await this.findAccessible(creator, bookingId);
//     if (booking.status !== "requested") {
//       throw new BadRequestError(
//         `Can't confirm a booking that's already ${booking.status}`,
//       );
//     }
//     // A requested booking (from the future app-side flow, or one left
//     // pending) might now conflict with something confirmed since it
//     // was made - worth catching at the moment it becomes a real
//     // commitment, same as createBooking's auto-confirm already does.
//     await this.assertNoConflict(
//       creator.tenantId,
//       booking.locationId,
//       booking.eventDate,
//       booking.startTime,
//       Number(booking.durationHours),
//       booking.roomId,
//       booking.id,
//     );
//     await booking.update({
//       status: "confirmed",
//       confirmedBy: creator.userId,
//       confirmedAt: new Date(),
//     });

//     // NEW - push notification the moment staff confirms it, not just
//     // whenever the customer next happens to open the app. Silently
//     // does nothing if the customer never granted push permission.
//     if (booking.customerId) {
//       const customer = await Customer.findOne({
//         where: { id: booking.customerId },
//       });
//       if (customer?.pushToken) {
//         await expoPushService.send({
//           to: customer.pushToken,
//           title: "Your booking is confirmed! 🎉",
//           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
//           data: { type: "booking_confirmed", bookingId: booking.id },
//         });
//       }
//     }

//     return this.getBookingById(creator, booking.id);
//   }
//   async completeBooking(creator: CreatorContext, bookingId: string) {
//     const booking = await this.findAccessible(creator, bookingId);
//     if (booking.status === "cancelled" || booking.status === "completed") {
//       throw new BadRequestError(`This booking is already ${booking.status}`);
//     }
//     await booking.update({ status: "completed" });
//     return this.getBookingById(creator, booking.id);
//   }

//   // async cancelBooking(
//   //   creator: CreatorContext,
//   //   bookingId: string,
//   //   reason: string,
//   // ) {
//   //   if (!reason?.trim()) {
//   //     throw new BadRequestError(
//   //       "A reason is required before cancelling a booking",
//   //     );
//   //   }
//   //   const booking = await this.findAccessible(creator, bookingId);
//   //   if (booking.status === "cancelled") {
//   //     throw new BadRequestError("This booking is already cancelled");
//   //   }
//   //   await booking.update({
//   //     status: "cancelled",
//   //     cancelledBy: creator.userId,
//   //     cancelledAt: new Date(),
//   //     cancelledReason: reason.trim(),
//   //   });
//   //   return this.getBookingById(creator, booking.id);
//   // }
//   async cancelBooking(
//     creator: CreatorContext,
//     bookingId: string,
//     reason: string,
//   ) {
//     if (!reason?.trim()) {
//       throw new BadRequestError(
//         "A reason is required before cancelling a booking",
//       );
//     }
//     const booking = await this.findAccessible(creator, bookingId);
//     if (booking.status === "cancelled") {
//       throw new BadRequestError("This booking is already cancelled");
//     }
//     await booking.update({
//       status: "cancelled",
//       cancelledBy: creator.userId,
//       cancelledAt: new Date(),
//       cancelledReason: reason.trim(),
//     });

//     // NEW - lets the customer know their booking was cancelled and
//     // why, rather than only finding out if they happen to open the
//     // app and check later.
//     if (booking.customerId) {
//       const customer = await Customer.findOne({
//         where: { id: booking.customerId },
//       });
//       if (customer?.pushToken) {
//         await expoPushService.send({
//           to: customer.pushToken,
//           title: "Your booking was cancelled",
//           body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
//           data: { type: "booking_cancelled", bookingId: booking.id },
//         });
//       }
//     }

//     return this.getBookingById(creator, booking.id);
//   }
//   async recordPayment(
//     creator: CreatorContext,
//     bookingId: string,
//     data: RecordBookingPaymentDTO,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);
//     if (booking.status === "cancelled") {
//       throw new BadRequestError(
//         "Can't record a payment against a cancelled booking",
//       );
//     }

//     // NEW - over-payment guard. Before this, nothing stopped a payment bigger
//     // than what was actually due (and there are no refunds to fix it later).
//     //  * a settled party's bill is locked - nothing more can be collected;
//     //  * when the booking has a price, a payment can't exceed the balance.
//     // A booking with price 0 ("amount to be decided later") still accepts an
//     // advance, exactly as before.
//     const linkedParty = await Party.findOne({
//       where: { bookingId: booking.id, tenantId: creator.tenantId },
//       attributes: ["id", "settledAt", "status"],
//     });
//     if (linkedParty?.settledAt) {
//       throw new BadRequestError(
//         "This party is settled and its bill is locked - no more payments can be recorded",
//       );
//     }
//     const bookingPrice = Number(booking.price || 0);
//     if (bookingPrice > 0) {
//       const existing = await BookingPayment.findAll({
//         where: { tenantId: creator.tenantId, bookingId: booking.id },
//         attributes: ["amount"],
//       });
//       const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
//       const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
//       if (Number(data.amount) > due + 0.005) {
//         throw new BadRequestError(
//           due > 0
//             ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
//             : "This booking is already fully paid - nothing more is due",
//         );
//       }
//     }

//     await sequelize.transaction(async (transaction: Transaction) => {
//       await BookingPayment.create(
//         {
//           tenantId: creator.tenantId,
//           bookingId: booking.id,
//           amount: String(data.amount),
//           tender: data.tender,
//           notes: data.notes || null,
//           recordedBy: creator.userId,
//         } as any,
//         { transaction },
//       );
//     });

//     return this.getBookingById(creator, booking.id);
//   }

//   // Corrects a mistaken tender after the fact - advance genuinely
//   // taken via UPI, recorded as cash in the rush of a busy counter.
//   // The payment itself (amount, which booking it belongs to) is
//   // untouched - only the tender is corrected, with a reason on file
//   // and the original value preserved for audit. originalTender is
//   // only ever set on the FIRST edit, so a payment corrected twice
//   // still shows what it truly started as.
//   async editPaymentTender(
//     creator: CreatorContext,
//     bookingId: string,
//     paymentId: string,
//     data: EditBookingPaymentTenderDTO,
//   ) {
//     const booking = await this.findAccessible(creator, bookingId);

//     const payment = await BookingPayment.findOne({
//       where: {
//         id: paymentId,
//         bookingId: booking.id,
//         tenantId: creator.tenantId,
//       },
//     });
//     if (!payment) {
//       throw new NotFoundError("Payment not found on this booking");
//     }
//     if (payment.tender === data.newTender) {
//       throw new BadRequestError(
//         `This payment is already recorded as ${data.newTender}`,
//       );
//     }

//     await payment.update({
//       originalTender: payment.originalTender ?? payment.tender,
//       tender: data.newTender,
//       tenderEditedBy: creator.userId,
//       tenderEditedAt: new Date(),
//       tenderEditReason: data.reason,
//     } as any);

//     return this.getBookingById(creator, booking.id);
//   }

//   async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
//     const where: any = { tenantId: creator.tenantId };

//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }

//     // NEW - auto-expiry for stale "requested" bookings. A booking that
//     // was only ever "requested" (never confirmed) and whose eventDate
//     // has already passed has no reason to keep showing as "Pending"
//     // forever - the event date it was requested for is gone, there's
//     // nothing left to accept. There's no cron/scheduled job anywhere
//     // in this app, so rather than add one, this runs as a side effect
//     // of every listBookings call: any "requested" row in the same
//     // tenant/location scope this caller can already see, with
//     // eventDate before today (IST), is flipped to "cancelled" right
//     // here, before the SELECT below runs - so the caller always gets
//     // fresh, already-corrected statuses, same call, no separate step.
//     // This is the ONLY automatic status transition in the whole
//     // booking flow - "confirmed" bookings never auto-change; completing
//     // or cancelling those is still always an explicit admin action via
//     // PATCH /:id/complete or /:id/cancel.
//     await Booking.update(
//       { status: "cancelled" },
//       {
//         where: {
//           ...where,
//           status: "requested",
//           eventDate: { [Op.lt]: istTodayISO() },
//         },
//       },
//     );

//     if (filters.status) where.status = filters.status;
//     if (filters.customerId) where.customerId = filters.customerId;

//     if (filters.startDate && filters.endDate) {
//       where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
//     } else if (filters.startDate) {
//       where.eventDate = { [Op.gte]: filters.startDate };
//     } else if (filters.endDate) {
//       where.eventDate = { [Op.lte]: filters.endDate };
//     }

//     const bookings = await Booking.findAll({
//       where,
//       include: BOOKING_INCLUDES,
//       // NEW - when a caller caps the result with `limit`, order by
//       // most-recently-submitted first instead of by event date. The
//       // one caller that uses `limit` (the dashboard's "New Party
//       // Requests" widget) wants the latest requests, not whichever
//       // ones happen to have the earliest event date - ordering by
//       // eventDate could otherwise push a just-submitted request out
//       // of the capped result behind older requests for closer dates.
//       order: filters.limit
//         ? [["createdAt", "DESC"]]
//         : [
//             ["eventDate", "ASC"],
//             ["startTime", "ASC"],
//           ],
//       ...(filters.limit ? { limit: filters.limit } : {}),
//     });

//     // N+1 on payment sums is fine here - a calendar month's worth of
//     // bookings is a small, bounded list, not an unbounded table scan,
//     // and when a limit is used it's bounded by that instead.
//     return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
//   }

//   async getBookingById(creator: CreatorContext, bookingId: string) {
//     const booking = await this.findAccessible(creator, bookingId, true);
//     return this.attachPaymentSummary(booking);
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     bookingId: string,
//     withIncludes = false,
//   ) {
//     const booking = await Booking.findOne({
//       where: { id: bookingId, tenantId: creator.tenantId },
//       include: withIncludes ? BOOKING_INCLUDES : undefined,
//     });
//     if (!booking) throw new NotFoundError("Booking not found");
//     await this.assertLocationAllowed(creator, booking.locationId);

//     // NEW - the same auto-expiry listBookings does for a whole list,
//     // applied here too for a SINGLE booking fetched directly by id
//     // (BookingDetailModal, or any of confirmBooking/updateBooking/
//     // completeBooking/cancelBooking/recordPayment below, which all
//     // start by calling this). Without this, a booking opened straight
//     // by id (a deep link, or clicking it before any list ever
//     // reloaded it) could still show stale as "requested" even past
//     // its event date - and worse, confirmBooking would have let staff
//     // "confirm" a request for a date that's already gone. Flipping it
//     // here first means every path into a single booking sees the
//     // same corrected status as the list does, and confirmBooking's
//     // own `status !== "requested"` check now correctly rejects it
//     // with "already cancelled" instead of allowing a stale confirm.
//     if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
//       await booking.update({ status: "cancelled" });
//     }

//     return booking;
//   }

//   private async assertRoomAvailable(
//     tenantId: string,
//     locationId: string,
//     roomId: string,
//   ) {
//     const room = await PartyRoom.findOne({
//       where: { id: roomId, tenantId, locationId, status: "active" },
//     });
//     if (!room) {
//       throw new BadRequestError("That room isn't available at this branch");
//     }
//   }

//   private async assertHostValid(
//     tenantId: string,
//     locationId: string,
//     hostId: string,
//   ) {
//     const host = await Employee.findOne({
//       where: { id: hostId, tenantId, locationId, status: "active" },
//     });
//     if (!host) {
//       throw new BadRequestError("That employee isn't available at this branch");
//     }
//   }

//   private timeToMinutes(t: string): number {
//     const [h, m] = t.split(":").map(Number);
//     return h * 60 + m;
//   }

//   // The actual fix for "how can two bookings exist at the same time
//   // in the same store" - checked on both create and update, since
//   // changing a time or room on an existing booking can create a new
//   // conflict just as easily as making a fresh one can. Two bookings
//   // whose times overlap are only allowed to coexist when BOTH have a
//   // different, explicitly assigned room - proof they're genuinely in
//   // separate physical spaces. Anything else (same room, or either one
//   // missing a room) is treated as a conflict, since there's no way to
//   // be sure they're not competing for the same space.
//   private async assertNoConflict(
//     tenantId: string,
//     locationId: string,
//     eventDate: string,
//     startTime: string,
//     durationHours: number,
//     roomId: string | null | undefined,
//     excludeBookingId?: string,
//   ) {
//     const newStart = this.timeToMinutes(startTime);
//     const newEnd = newStart + Math.round(durationHours * 60);

//     const where: any = {
//       tenantId,
//       locationId,
//       eventDate,
//       status: { [Op.notIn]: ["cancelled", "completed"] },
//     };
//     if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

//     const sameDayBookings = await Booking.findAll({ where });

//     for (const existing of sameDayBookings) {
//       const existingStart = this.timeToMinutes(existing.startTime);
//       const existingEnd =
//         existingStart + Math.round(parseFloat(existing.durationHours) * 60);
//       const overlaps = newStart < existingEnd && existingStart < newEnd;
//       if (!overlaps) continue;

//       const differentAssignedRooms =
//         roomId && existing.roomId && roomId !== existing.roomId;
//       if (differentAssignedRooms) continue;

//       throw new ConflictError(
//         `This overlaps with an existing ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h)` +
//           (existing.roomId
//             ? ""
//             : " - assign different rooms to both bookings to allow them to run at the same time"),
//       );
//     }
//   }

//   // --- Party rooms ---

//   async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
//     const locationId =
//       creator.role === "tenant_super_admin"
//         ? data.locationId
//         : creator.locationIds[0];
//     if (!locationId) throw new BadRequestError("locationId is required");
//     await this.assertLocationAllowed(creator, locationId);

//     return PartyRoom.create({
//       tenantId: creator.tenantId,
//       locationId,
//       name: data.name,
//       capacity: data.capacity,
//     } as any);
//   }

//   async updateRoom(
//     creator: CreatorContext,
//     roomId: string,
//     data: UpdateRoomDTO,
//   ) {
//     const room = await PartyRoom.findOne({
//       where: { id: roomId, tenantId: creator.tenantId },
//     });
//     if (!room) throw new NotFoundError("Room not found");
//     await this.assertLocationAllowed(creator, room.locationId);

//     await room.update({
//       name: data.name ?? room.name,
//       capacity: data.capacity ?? room.capacity,
//       status: data.status ?? room.status,
//     });
//     return room;
//   }

//   async listRooms(creator: CreatorContext, locationId?: string) {
//     const where: any = { tenantId: creator.tenantId, status: "active" };
//     if (creator.role === "tenant_super_admin") {
//       if (locationId) where.locationId = locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
//   }
// }

// export default new BookingService();

import { Op, Transaction } from "sequelize";
import Booking from "../db/models/booking";
import BookingPayment from "../db/models/bookingPayment";
import Party from "../db/models/party";
import PartyRoom from "../db/models/partyRoom";
import Customer from "../db/models/customer";
import Package from "../db/models/package";
import Employee from "../db/models/employee";
import Location from "../db/models/location";
import sequelize from "../db/models/sequelize";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  CreateBookingDTO,
  UpdateBookingDTO,
  RecordBookingPaymentDTO,
  RecordGroupPaymentDTO,
  EditBookingPaymentTenderDTO,
  RefundBookingPaymentDTO,
  ListBookingsDTO,
  RequestBookingDTO,
  CreateRoomDTO,
  UpdateRoomDTO,
  UpdateGuestsDTO,
} from "../dto/booking.dto";
import expoPushService from "./expoPush.service";
import cashDrawerService from "./cashDrawer.service";
import {
  refundPaymentInTx,
  refundAmountInTx,
  netPaidOnBooking,
} from "./bookingRefund.service";
// NEW - for listBookings' auto-expiry of stale "requested" bookings
// (see the comment inside listBookings).
import { istTodayISO } from "../utils/date.util";

// MUST stay identical to the prefix CreatePartyModal.jsx / party.service.ts use
// for a walk-in party's behind-the-scenes booking. A walk-in is happening NOW
// in the shop, so it can never "clash" with a calendar booking or another
// walk-in - the store can run any number of parties at the same time.
export const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";
const isAutoWalkIn = (notes?: string | null) =>
  typeof notes === "string" && notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

// A customer's own auth context, distinct from staff CreatorContext -
// used only by requestBooking, the app-side entry point.
interface CustomerContext {
  tenantId: string;
  customerId: string;
}

const BOOKING_INCLUDES = [
  {
    model: Customer,
    attributes: ["id", "name", "phone", "email"],
  },
  { model: Package, attributes: ["id", "name", "type"] },
  { model: PartyRoom, as: "Room", attributes: ["id", "name", "capacity"] },
  { model: Employee, as: "Host", attributes: ["id", "name", "category"] },
  { model: Location, attributes: ["id", "name", "address"] },
];

class BookingService {
  // Same pattern as every other service in this codebase.
  private async assertLocationAllowed(
    creator: CreatorContext,
    locationId: string,
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only manage bookings at your own branch",
      );
    }
  }

  // Sums the payment trail rather than trusting a stored total - the
  // same reasoning as every other money figure in this system:
  // reconstructable from source records, never a number that can
  // silently drift from what actually happened.
  private async computePaymentSummary(
    bookingId: string,
    price: string,
    transaction?: Transaction,
  ) {
    const payments = await BookingPayment.findAll({
      where: { bookingId },
      order: [["createdAt", "ASC"]],
      transaction,
    });
    const amountPaid = payments.reduce(
      (sum, p) => sum + parseFloat(p.amount),
      0,
    );
    const balanceDue = Math.max(0, parseFloat(price) - amountPaid);
    return {
      payments,
      amountPaid: amountPaid.toFixed(2),
      balanceDue: balanceDue.toFixed(2),
    };
  }

  private async attachPaymentSummary(booking: Booking) {
    const { payments, amountPaid, balanceDue } =
      await this.computePaymentSummary(booking.id, booking.price);
    const plain = booking.toJSON() as any;
    plain.payments = payments;
    plain.amountPaid = amountPaid;
    plain.balanceDue = balanceDue;
    return plain;
  }

  // Point-in-time copy of what this package promises, captured the
  // moment it's attached to a booking. See the migration's comment on
  // package_snapshot for why this isn't just a live join - an old
  // booking's confirmation must keep showing what was actually
  // promised, even if the package is later renamed, repriced, or
  // deactivated.
  // private buildPackageSnapshot(pkg: Package) {
  //   return {
  //     id: pkg.id,
  //     name: pkg.name,
  //     type: pkg.type,
  //     basePrice: pkg.basePrice,
  //     bonusValue: pkg.bonusValue,
  //     guestCount: pkg.guestCount,
  //     durationHours: pkg.durationHours,
  //   };
  // }
  private buildPackageSnapshot(pkg: Package) {
    return {
      id: pkg.id,
      name: pkg.name,
      type: pkg.type,
      pricingType: pkg.pricingType,
      basePrice: pkg.basePrice,
      bonusValue: pkg.bonusValue,
      guestCount: pkg.guestCount,
      durationHours: pkg.durationHours,
    };
  }

  async createBooking(creator: CreatorContext, data: CreateBookingDTO) {
    const locationId =
      creator.role === "tenant_super_admin"
        ? data.locationId
        : creator.locationIds[0];
    if (!locationId) {
      throw new BadRequestError("locationId is required");
    }
    await this.assertLocationAllowed(creator, locationId);

    // Exactly one of these is set - the schema's refine() already
    // guarantees that, this just resolves which path applies. A guest
    // booking never touches the Customer table at all - no card, no
    // profile, nothing searchable later, exactly as asked.
    if (data.customerId) {
      const customer = await Customer.findOne({
        where: {
          id: data.customerId,
          tenantId: creator.tenantId,
          deletedAt: null,
        },
      });
      if (!customer) throw new NotFoundError("Customer not found");
    }

    if (data.category === "other" && !data.customCategory?.trim()) {
      throw new BadRequestError('Enter a category name when using "Other"');
    }

    let packageSnapshot: Record<string, any> | null = null;
    if (data.packageId) {
      const pkg = await Package.findOne({
        where: {
          id: data.packageId,
          tenantId: creator.tenantId,
          deletedAt: null,
        },
      });
      if (!pkg) throw new NotFoundError("Package not found");
      packageSnapshot = this.buildPackageSnapshot(pkg);
    }

    if (data.roomId) {
      await this.assertRoomAvailable(creator.tenantId, locationId, data.roomId);
    }

    if (data.hostId) {
      await this.assertHostValid(creator.tenantId, locationId, data.hostId);
    }

    if (!isAutoWalkIn(data.notes)) {
      await this.assertNoConflict(
        creator.tenantId,
        locationId,
        data.eventDate,
        data.startTime,
        data.durationHours,
        data.roomId,
        undefined,
        data.force,
      );
    }

    // Staff typing this in directly IS the confirmation - there's no
    // "pending review" step for a booking the store manager themselves
    // created, unlike an online request nobody at the store has seen
    // yet. Saves an unnecessary extra click for the common case.
    const booking = await Booking.create({
      tenantId: creator.tenantId,
      locationId,
      customerId: data.customerId || null,
      guestName: data.guestName?.trim() || null,
      guestPhone: data.guestPhone?.trim() || null,
      category: data.category,
      customCategory: data.category === "other" ? data.customCategory! : null,
      eventDate: data.eventDate,
      startTime: data.startTime,
      durationHours: String(data.durationHours),
      guestsAdults: data.guestsAdults ?? 0,
      guestsChildren: data.guestsChildren ?? 0,
      packageId: data.packageId || null,
      packageSnapshot,
      price: String(data.price),
      roomId: data.roomId || null,
      hostId: data.hostId || null,
      status: "confirmed",
      source: "in_store",
      notes: data.notes || null,
      createdByUserId: creator.userId,
      confirmedBy: creator.userId,
      confirmedAt: new Date(),
    } as any);

    return this.getBookingById(creator, booking.id);
  }

  // The app-side entry point. Distinct from createBooking: a customer
  // never sets price/room/host, and lands as "requested" so a store
  // manager reviews and confirms it (createBooking's staff-typed-it-in
  // shortcut doesn't apply here - nobody at the store has seen this
  // yet). Not wired to a route yet - ready the moment the customer-app
  // auth middleware exists, no schema or logic changes needed.
  // async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
  //   const location = await Location.findOne({
  //     where: { id: data.locationId, tenantId: customer.tenantId },
  //   });
  //   if (!location) throw new NotFoundError("Branch not found");

  //   if (data.category === "other" && !data.customCategory?.trim()) {
  //     throw new BadRequestError('Enter a category name when using "Other"');
  //   }

  //   // let price = "0";
  //   // let packageSnapshot: Record<string, any> | null = null;
  //   // if (data.packageId) {
  //   //   const pkg = await Package.findOne({
  //   //     where: {
  //   //       id: data.packageId,
  //   //       tenantId: customer.tenantId,
  //   //       deletedAt: null,
  //   //     },
  //   //   });
  //   //   if (!pkg) throw new NotFoundError("Package not found");
  //   //   price = pkg.basePrice;
  //   //   packageSnapshot = this.buildPackageSnapshot(pkg);
  //   // }
  //   let price = "0";
  //   let packageSnapshot: Record<string, any> | null = null;
  //   if (data.packageId) {
  //     const pkg = await Package.findOne({
  //       where: {
  //         id: data.packageId,
  //         tenantId: customer.tenantId,
  //         deletedAt: null,
  //       },
  //     });
  //     if (!pkg) throw new NotFoundError("Package not found");
  //     // FIXED - this used to just take pkg.basePrice as-is, so every
  //     // online request stored the flat per-child rate (e.g. "700")
  //     // as if it were the whole booking's price, regardless of how
  //     // many children were entered. Only children are billed - see
  //     // the same rule enforced client-side in party-request.tsx.
  //     const childCount = data.guestsChildren ?? 0;
  //     price =
  //       pkg.pricingType === "per_head"
  //         ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
  //         : pkg.basePrice;
  //     packageSnapshot = this.buildPackageSnapshot(pkg);
  //   }

  //   const booking = await Booking.create({
  //     tenantId: customer.tenantId,
  //     locationId: data.locationId,
  //     customerId: customer.customerId,
  //     category: data.category,
  //     customCategory: data.category === "other" ? data.customCategory! : null,
  //     eventDate: data.eventDate,
  //     startTime: data.startTime,
  //     durationHours: String(data.durationHours),
  //     guestsAdults: data.guestsAdults ?? 0,
  //     guestsChildren: data.guestsChildren ?? 0,
  //     packageId: data.packageId || null,
  //     packageSnapshot,
  //     price,
  //     status: "requested",
  //     source: "online",
  //     notes: data.notes || null,
  //   } as any);

  //   return booking;
  // }
  async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
    const location = await Location.findOne({
      where: { id: data.locationId, tenantId: customer.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");

    if (data.category === "other" && !data.customCategory?.trim()) {
      throw new BadRequestError('Enter a category name when using "Other"');
    }

    // let price = "0";
    // let packageSnapshot: Record<string, any> | null = null;
    // if (data.packageId) {
    //   const pkg = await Package.findOne({
    //     where: {
    //       id: data.packageId,
    //       tenantId: customer.tenantId,
    //       deletedAt: null,
    //     },
    //   });
    //   if (!pkg) throw new NotFoundError("Package not found");
    //   price = pkg.basePrice;
    //   packageSnapshot = this.buildPackageSnapshot(pkg);
    // }
    let price = "0";
    let packageSnapshot: Record<string, any> | null = null;
    if (data.packageId) {
      const pkg = await Package.findOne({
        where: {
          id: data.packageId,
          tenantId: customer.tenantId,
          deletedAt: null,
        },
      });
      if (!pkg) throw new NotFoundError("Package not found");
      // FIXED - this used to just take pkg.basePrice as-is, so every
      // online request stored the flat per-child rate (e.g. "700")
      // as if it were the whole booking's price, regardless of how
      // many children were entered. Only children are billed - see
      // the same rule enforced client-side in party-request.tsx.
      const childCount = data.guestsChildren ?? 0;
      price =
        pkg.pricingType === "per_head"
          ? (parseFloat(pkg.basePrice) * childCount).toFixed(2)
          : pkg.basePrice;
      packageSnapshot = this.buildPackageSnapshot(pkg);
    }

    // NEW - stops a customer from raising a second request for the
    // same event date while an earlier one is still live. "Live"
    // means anything except cancelled - a confirmed booking and a
    // still-pending request for that date both count, since either
    // way there's already a real request on file for that day.
    const existingForDate = await Booking.findOne({
      where: {
        tenantId: customer.tenantId,
        customerId: customer.customerId,
        eventDate: data.eventDate,
        status: { [Op.notIn]: ["cancelled"] },
      },
    });
    if (existingForDate) {
      throw new ConflictError(
        "You've already submitted a request for this date - check My Bookings for its status.",
      );
    }

    const booking = await Booking.create({
      tenantId: customer.tenantId,
      locationId: data.locationId,
      customerId: customer.customerId,
      category: data.category,
      customCategory: data.category === "other" ? data.customCategory! : null,
      eventDate: data.eventDate,
      startTime: data.startTime,
      durationHours: String(data.durationHours),
      guestsAdults: data.guestsAdults ?? 0,
      guestsChildren: data.guestsChildren ?? 0,
      packageId: data.packageId || null,
      packageSnapshot,
      price,
      status: "requested",
      source: "online",
      notes: data.notes || null,
    } as any);

    return booking;
  }
  // Customer-facing: every booking they've ever requested, any status -
  // so they can track a request from "requested" through to "confirmed",
  // or see past parties. Same BOOKING_INCLUDES as the staff view.
  async getMyBookings(customer: CustomerContext) {
    const bookings = await Booking.findAll({
      where: { tenantId: customer.tenantId, customerId: customer.customerId },
      include: BOOKING_INCLUDES,
      order: [
        ["eventDate", "DESC"],
        ["startTime", "DESC"],
      ],
    });
    return bookings;
  }

  async updateBooking(
    creator: CreatorContext,
    bookingId: string,
    data: UpdateBookingDTO,
  ) {
    const booking = await this.findAccessible(creator, bookingId);

    if (booking.status === "cancelled" || booking.status === "completed") {
      throw new BadRequestError(
        `Can't edit a booking that's already ${booking.status}`,
      );
    }

    const nextCategory = data.category ?? booking.category;
    const nextCustomCategory =
      data.customCategory !== undefined
        ? data.customCategory
        : booking.customCategory;
    if (nextCategory === "other" && !nextCustomCategory?.trim()) {
      throw new BadRequestError('Enter a category name when using "Other"');
    }

    if (data.roomId) {
      await this.assertRoomAvailable(
        creator.tenantId,
        booking.locationId,
        data.roomId,
      );
    }
    if (data.hostId) {
      await this.assertHostValid(
        creator.tenantId,
        booking.locationId,
        data.hostId,
      );
    }

    // Only worth re-checking when the actual scheduling inputs
    // change - editing notes or guest counts can't create a new
    // conflict, and re-running this on every edit would be wasted
    // work for the common case.
    const nextEventDate = data.eventDate ?? booking.eventDate;
    const nextStartTime = data.startTime ?? booking.startTime;
    const nextDurationHours =
      data.durationHours ?? Number(booking.durationHours);
    const nextRoomId = data.roomId !== undefined ? data.roomId : booking.roomId;
    const schedulingChanged =
      data.eventDate !== undefined ||
      data.startTime !== undefined ||
      data.durationHours !== undefined ||
      data.roomId !== undefined;
    if (schedulingChanged && !isAutoWalkIn(booking.notes)) {
      await this.assertNoConflict(
        creator.tenantId,
        booking.locationId,
        nextEventDate,
        nextStartTime,
        nextDurationHours,
        nextRoomId,
        booking.id,
        data.force,
      );
    }

    // Changing which package is attached means the snapshot has to
    // change with it - otherwise the confirmation would keep showing
    // whatever the OLD package promised. Explicitly clearing the
    // package (packageId: null) clears the snapshot too, rather than
    // leaving a snapshot with nothing to point at.
    let packageSnapshot = booking.packageSnapshot;
    if (data.packageId !== undefined) {
      if (data.packageId === null) {
        packageSnapshot = null;
      } else {
        const pkg = await Package.findOne({
          where: {
            id: data.packageId,
            tenantId: creator.tenantId,
            deletedAt: null,
          },
        });
        if (!pkg) throw new NotFoundError("Package not found");
        packageSnapshot = this.buildPackageSnapshot(pkg);
      }
    }

    await booking.update({
      category: nextCategory,
      customCategory: nextCategory === "other" ? nextCustomCategory : null,
      guestName:
        data.guestName !== undefined
          ? data.guestName.trim()
          : booking.guestName,
      guestPhone:
        data.guestPhone !== undefined
          ? data.guestPhone.trim()
          : booking.guestPhone,
      eventDate: nextEventDate,
      startTime: nextStartTime,
      durationHours: String(nextDurationHours),
      guestsAdults: data.guestsAdults ?? booking.guestsAdults,
      guestsChildren: data.guestsChildren ?? booking.guestsChildren,
      packageId:
        data.packageId !== undefined ? data.packageId : booking.packageId,
      packageSnapshot,
      price: data.price != null ? String(data.price) : booking.price,
      roomId: nextRoomId,
      hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
      notes: data.notes !== undefined ? data.notes : booking.notes,
    });

    return this.getBookingById(creator, booking.id);
  }

  // Specifically for reviewing an online request - staff-created
  // bookings are already confirmed at creation, so this mainly
  // matters for the app-side flow once it exists.
  // async confirmBooking(creator: CreatorContext, bookingId: string) {
  //   const booking = await this.findAccessible(creator, bookingId);
  //   if (booking.status !== "requested") {
  //     throw new BadRequestError(
  //       `Can't confirm a booking that's already ${booking.status}`,
  //     );
  //   }
  //   // A requested booking (from the future app-side flow, or one left
  //   // pending) might now conflict with something confirmed since it
  //   // was made - worth catching at the moment it becomes a real
  //   // commitment, same as createBooking's auto-confirm already does.
  //   await this.assertNoConflict(
  //     creator.tenantId,
  //     booking.locationId,
  //     booking.eventDate,
  //     booking.startTime,
  //     Number(booking.durationHours),
  //     booking.roomId,
  //     booking.id,
  //   );
  //   await booking.update({
  //     status: "confirmed",
  //     confirmedBy: creator.userId,
  //     confirmedAt: new Date(),
  //   });
  //   return this.getBookingById(creator, booking.id);
  // }

  async confirmBooking(
    creator: CreatorContext,
    bookingId: string,
    force?: boolean,
  ) {
    const booking = await this.findAccessible(creator, bookingId);
    if (booking.status !== "requested") {
      throw new BadRequestError(
        `Can't confirm a booking that's already ${booking.status}`,
      );
    }
    // A requested booking (from the future app-side flow, or one left
    // pending) might now conflict with something confirmed since it
    // was made - worth catching at the moment it becomes a real
    // commitment, same as createBooking's auto-confirm already does.
    if (!isAutoWalkIn(booking.notes)) {
      await this.assertNoConflict(
        creator.tenantId,
        booking.locationId,
        booking.eventDate,
        booking.startTime,
        Number(booking.durationHours),
        booking.roomId,
        booking.id,
        force,
      );
    }
    await booking.update({
      status: "confirmed",
      confirmedBy: creator.userId,
      confirmedAt: new Date(),
    });

    // NEW - push notification the moment staff confirms it, not just
    // whenever the customer next happens to open the app. Silently
    // does nothing if the customer never granted push permission.
    if (booking.customerId) {
      const customer = await Customer.findOne({
        where: { id: booking.customerId },
      });
      if (customer?.pushToken) {
        await expoPushService.send({
          to: customer.pushToken,
          title: "Your booking is confirmed! 🎉",
          body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} is all set.`,
          data: { type: "booking_confirmed", bookingId: booking.id },
        });
      }
    }

    return this.getBookingById(creator, booking.id);
  }
  async completeBooking(creator: CreatorContext, bookingId: string) {
    const booking = await this.findAccessible(creator, bookingId);
    if (booking.status === "cancelled" || booking.status === "completed") {
      throw new BadRequestError(`This booking is already ${booking.status}`);
    }
    // NEW (Phase 2) - a party that is still open on this booking is settled
    // from its bill (settling completes the booking), and a booking can't be
    // completed while money is still due.
    const openParty = await Party.findOne({
      where: { bookingId: booking.id, tenantId: creator.tenantId },
      attributes: ["id", "status", "settledAt", "label"],
    });
    if (openParty && openParty.status !== "voided" && !openParty.settledAt) {
      throw new BadRequestError(
        `The party "${openParty.label}" is still open. Settle it from its bill - that completes this booking.`,
      );
    }
    const paidNet = await netPaidOnBooking(creator.tenantId, booking.id);
    const owed = Math.round((Number(booking.price) - paidNet) * 100) / 100;
    if (owed > 0.005) {
      throw new BadRequestError(
        `₹${owed.toFixed(2)} is still due on this booking. Collect it first, then complete.`,
      );
    }
    await booking.update({ status: "completed" });
    return this.getBookingById(creator, booking.id);
  }

  // async cancelBooking(
  //   creator: CreatorContext,
  //   bookingId: string,
  //   reason: string,
  // ) {
  //   if (!reason?.trim()) {
  //     throw new BadRequestError(
  //       "A reason is required before cancelling a booking",
  //     );
  //   }
  //   const booking = await this.findAccessible(creator, bookingId);
  //   if (booking.status === "cancelled") {
  //     throw new BadRequestError("This booking is already cancelled");
  //   }
  //   await booking.update({
  //     status: "cancelled",
  //     cancelledBy: creator.userId,
  //     cancelledAt: new Date(),
  //     cancelledReason: reason.trim(),
  //   });
  //   return this.getBookingById(creator, booking.id);
  // }
  async cancelBooking(
    creator: CreatorContext,
    bookingId: string,
    reason: string,
    advanceAction?: "refund" | "keep",
    cancelFee?: number,
  ) {
    if (!reason?.trim()) {
      throw new BadRequestError(
        "A reason is required before cancelling a booking",
      );
    }
    const booking = await this.findAccessible(creator, bookingId);
    if (booking.status === "cancelled") {
      throw new BadRequestError("This booking is already cancelled");
    }

    // NEW - a party that is already open on this booking must be voided
    // first (that also switches its cards off); cancelling only the booking
    // would leave live party cards behind.
    const linkedParty = await Party.findOne({
      where: { bookingId: booking.id, tenantId: creator.tenantId },
      attributes: ["id", "status", "settledAt", "label"],
    });
    if (linkedParty && linkedParty.status !== "voided") {
      throw new BadRequestError(
        `A party ("${linkedParty.label}") is already open on this booking. Void the party first, then cancel the booking.`,
      );
    }

    // NEW - money already taken must be dealt with explicitly, otherwise the
    // reports call it "reversed" while the cash is still in the drawer.
    const payments = await BookingPayment.findAll({
      where: { bookingId: booking.id, tenantId: creator.tenantId },
    });
    const paidTotal = payments.reduce((s, p) => s + Number(p.amount), 0);
    if (paidTotal > 0 && !advanceAction) {
      throw new BadRequestError(
        `₹${paidTotal.toFixed(2)} advance was taken on this booking. Choose whether it is refunded or kept.`,
      );
    }

    // NEW (Phase 2) - cancel but keep a fee. The manager sets the fee; the rest
    // of the advance goes back as proper refund lines (cash leaves the drawer),
    // and the fee stays as the booking's revenue.
    const fee = Math.round(Number(cancelFee ?? 0) * 100) / 100;
    if (fee > 0) {
      if (advanceAction !== "refund") {
        throw new BadRequestError(
          "A cancellation fee can only be kept when the rest of the advance is refunded",
        );
      }
      if (fee > paidTotal + 0.005) {
        throw new BadRequestError(
          `The fee (₹${fee}) can't be more than the advance taken (₹${paidTotal.toFixed(2)})`,
        );
      }
    }
    const keepFee = fee > 0.004 && fee < paidTotal - 0.005;

    // CHANGED (Phase 1) - the drawer reversal and the cancel are ONE
    // transaction now. If the cash-drawer day is closed the whole cancel rolls
    // back, so books and drawer can never disagree (before, a failure half way
    // through the payments could leave some reversed and the booking open).
    await sequelize.transaction(async (transaction: Transaction) => {
      if (keepFee) {
        await refundAmountInTx(
          {
            tenantId: creator.tenantId,
            booking,
            amount: Math.round((paidTotal - fee) * 100) / 100,
            reason:
              `Booking cancelled - Rs ${fee} cancellation fee kept (${reason.trim()})`.slice(
                0,
                200,
              ),
            actorId: creator.userId,
          },
          transaction,
        );
      } else if (paidTotal > 0 && advanceAction === "refund") {
        for (const p of payments) {
          if (p.kind === "refund") continue;
          await cashDrawerService.reverseMovementsForSourceInTx(
            "booking_payment",
            p.id,
            creator.userId,
            `Booking cancelled - advance refunded (${reason.trim()})`.slice(
              0,
              250,
            ),
            transaction,
          );
        }
      }

      await booking.update(
        {
          status: "cancelled",
          cancelledBy: creator.userId,
          cancelledAt: new Date(),
          cancelledReason: keepFee
            ? `${reason.trim()} (cancellation fee ₹${fee} kept)`.slice(0, 500)
            : reason.trim(),
          // the fee that is kept stays in revenue, so it counts as forfeited
          advanceForfeited:
            keepFee || (paidTotal > 0 && advanceAction === "keep"),
        } as any,
        { transaction },
      );
    });

    // NEW - lets the customer know their booking was cancelled and
    // why, rather than only finding out if they happen to open the
    // app and check later.
    if (booking.customerId) {
      const customer = await Customer.findOne({
        where: { id: booking.customerId },
      });
      if (customer?.pushToken) {
        await expoPushService.send({
          to: customer.pushToken,
          title: "Your booking was cancelled",
          body: `Your ${booking.category.replace(/_/g, " ")} on ${booking.eventDate} was cancelled: ${reason.trim()}`,
          data: { type: "booking_cancelled", bookingId: booking.id },
        });
      }
    }

    return this.getBookingById(creator, booking.id);
  }

  // NEW - the guest count is a plan, not a contract: it can be corrected until
  // the event is over / the bill is settled. Cashier-safe (no price override).
  // If the attached package is priced per head the price follows the new
  // child count - but never below what was already paid.
  async updateGuests(
    creator: CreatorContext,
    bookingId: string,
    data: UpdateGuestsDTO,
  ) {
    const booking = await this.findAccessible(creator, bookingId);
    if (booking.status === "cancelled" || booking.status === "completed") {
      throw new BadRequestError(
        `Can't change guests on a ${booking.status} booking`,
      );
    }
    const linkedParty = await Party.findOne({
      where: { bookingId: booking.id, tenantId: creator.tenantId },
      attributes: ["id", "settledAt", "status"],
    });
    if (linkedParty?.settledAt) {
      throw new BadRequestError(
        "This party is settled - guest numbers are locked",
      );
    }

    let nextPrice = booking.price;
    const snap: any = booking.packageSnapshot;
    if (snap?.pricingType === "per_head" && !linkedParty) {
      nextPrice = (parseFloat(snap.basePrice) * data.guestsChildren).toFixed(2);
      const { amountPaid } = await this.computePaymentSummary(
        booking.id,
        nextPrice,
      );
      if (parseFloat(amountPaid) > parseFloat(nextPrice) + 0.005) {
        throw new BadRequestError(
          `With ${data.guestsChildren} children the total would be ₹${nextPrice}, but ₹${amountPaid} is already paid. Ask a manager to adjust.`,
        );
      }
    }

    await booking.update({
      guestsAdults: data.guestsAdults,
      guestsChildren: data.guestsChildren,
      price: nextPrice,
    });
    return this.getBookingById(creator, booking.id);
  }
  async recordPayment(
    creator: CreatorContext,
    bookingId: string,
    data: RecordBookingPaymentDTO,
  ) {
    const booking = await this.findAccessible(creator, bookingId);

    // NEW (Phase 1) - same key again (double tap / retry) = answer the first
    // attempt, never record a second payment.
    if (data.clientRequestId) {
      const seen = await BookingPayment.findOne({
        where: {
          tenantId: creator.tenantId,
          clientRequestId: data.clientRequestId,
        },
      });
      if (seen) {
        if (seen.bookingId !== booking.id) {
          throw new ConflictError(
            "This request was already used for a different booking",
          );
        }
        return this.getBookingById(creator, booking.id);
      }
    }

    if (booking.status === "cancelled") {
      throw new BadRequestError(
        "Can't record a payment against a cancelled booking",
      );
    }

    // NEW - over-payment guard. Before this, nothing stopped a payment bigger
    // than what was actually due (and there are no refunds to fix it later).
    //  * a settled party's bill is locked - nothing more can be collected;
    //  * when the booking has a price, a payment can't exceed the balance.
    // A booking with price 0 ("amount to be decided later") still accepts an
    // advance, exactly as before.
    const linkedParty = await Party.findOne({
      where: { bookingId: booking.id, tenantId: creator.tenantId },
      attributes: ["id", "settledAt", "status"],
    });
    if (linkedParty?.settledAt) {
      throw new BadRequestError(
        "This party is settled and its bill is locked - no more payments can be recorded",
      );
    }
    await sequelize.transaction(async (transaction: Transaction) => {
      // NEW - lock the booking row, then check the balance INSIDE the same
      // transaction, so two people taking an advance at the same moment can't
      // together collect more than is due.
      const locked = await Booking.findOne({
        where: { id: booking.id, tenantId: creator.tenantId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const bookingPrice = Number(locked?.price || 0);
      if (bookingPrice > 0) {
        const existing = await BookingPayment.findAll({
          where: { tenantId: creator.tenantId, bookingId: booking.id },
          attributes: ["amount"],
          transaction,
        });
        const alreadyPaid = existing.reduce((s, p) => s + Number(p.amount), 0);
        const due = Math.round((bookingPrice - alreadyPaid) * 100) / 100;
        if (Number(data.amount) > due + 0.005) {
          throw new BadRequestError(
            due > 0
              ? `Only ₹${due} is due on this booking - you can't collect ₹${data.amount}. Raise the price first if more is genuinely owed.`
              : "This booking is already fully paid - nothing more is due",
          );
        }
      }
      await BookingPayment.create(
        {
          tenantId: creator.tenantId,
          bookingId: booking.id,
          amount: String(data.amount),
          tender: data.tender,
          notes: data.notes || null,
          recordedBy: creator.userId,
          clientRequestId: data.clientRequestId ?? null,
        } as any,
        { transaction },
      );
    });

    return this.getBookingById(creator, booking.id);
  }

  // NEW (Phase 1) - undo (part of) a payment taken by mistake (wrong amount,
  // wrong booking, customer changed their mind). Manager / owner only (router).
  // Adds a negative "refund" row - nothing is deleted - and, for cash, takes the
  // money back out of the cash drawer in the SAME transaction.
  // ══════════════════════════════════════════════════════════════
  // Phase 3 - what is connected to this booking: its party (if any) and the
  // same customer's other bookings that are still open or still owe money.
  // The same customer = same customerId, or (for a guest) the same phone.
  // ══════════════════════════════════════════════════════════════
  async getRelated(creator: CreatorContext, bookingId: string) {
    const booking = await this.findAccessible(creator, bookingId);
    const r2 = (n: number) => Math.round(n * 100) / 100;

    const party = await Party.findOne({
      where: { bookingId: booking.id, tenantId: creator.tenantId },
      attributes: ["id", "label", "status", "settledAt", "cardCount"],
      order: [["createdAt", "DESC"]],
    });
    const paidThis = await netPaidOnBooking(creator.tenantId, booking.id);

    const sameWho: any[] = [];
    if (booking.customerId) sameWho.push({ customerId: booking.customerId });
    if (booking.guestPhone && /^\d{10}$/.test(booking.guestPhone))
      sameWho.push({ guestPhone: booking.guestPhone });

    let others: any[] = [];
    if (sameWho.length > 0) {
      const where: any = {
        tenantId: creator.tenantId,
        id: { [Op.ne]: booking.id },
        status: { [Op.ne]: "cancelled" },
        [Op.or]: sameWho,
      };
      if (creator.role !== "tenant_super_admin") {
        where.locationId = { [Op.in]: creator.locationIds };
      }
      const rows = await Booking.findAll({
        where,
        order: [
          ["eventDate", "ASC"],
          ["startTime", "ASC"],
        ],
        limit: 60,
      });
      const ids = rows.map((b) => b.id);
      const pays = ids.length
        ? await BookingPayment.findAll({
            where: { tenantId: creator.tenantId, bookingId: { [Op.in]: ids } },
            attributes: ["bookingId", "amount"],
          })
        : [];
      const paidBy = new Map<string, number>();
      for (const p of pays)
        paidBy.set(
          p.bookingId,
          (paidBy.get(p.bookingId) ?? 0) + Number(p.amount),
        );
      const parties = ids.length
        ? await Party.findAll({
            where: { tenantId: creator.tenantId, bookingId: { [Op.in]: ids } },
            attributes: ["id", "bookingId", "status", "settledAt"],
          })
        : [];
      const partyBy = new Map(parties.map((p) => [p.bookingId as string, p]));
      const today = istTodayISO();
      others = rows
        .map((b) => {
          const price = Number(b.price);
          const paid = r2(paidBy.get(b.id) ?? 0);
          const due = r2(Math.max(0, price - paid));
          const pt = partyBy.get(b.id);
          return {
            id: b.id,
            eventDate: b.eventDate,
            startTime: b.startTime,
            category: b.category,
            status: b.status,
            price,
            paid,
            due,
            partyId: pt?.id ?? null,
            partyOpen: !!pt && pt.status !== "voided" && !pt.settledAt,
            upcoming: String(b.eventDate).slice(0, 10) >= today,
          };
        })
        // keep: still owes money, or still ahead / not completed
        .filter(
          (b) => b.due > 0.005 || (b.upcoming && b.status !== "completed"),
        )
        .slice(0, 20);
    }

    return {
      bookingId: booking.id,
      party: party
        ? {
            id: party.id,
            label: party.label,
            billingStatus:
              party.status === "voided"
                ? "voided"
                : party.settledAt
                  ? "settled"
                  : "open",
            cardCount: party.cardCount,
            grandTotal: Number(booking.price),
            paid: r2(paidThis),
            due: r2(Math.max(0, Number(booking.price) - paidThis)),
          }
        : null,
      others,
      othersDueTotal: r2(others.reduce((s, b) => s + b.due, 0)),
    };
  }

  // ══════════════════════════════════════════════════════════════
  // Phase 3 - GROUP PAYMENT. One amount, taken once, split over the picked
  // bookings oldest event first, each capped at what it still owes. All or
  // nothing: it is one transaction, and the same key never charges twice.
  // Only bookings of the SAME customer can be grouped.
  // ══════════════════════════════════════════════════════════════
  async recordGroupPayment(
    creator: CreatorContext,
    data: RecordGroupPaymentDTO,
  ) {
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const ids = [...new Set(data.bookingIds)];
    if (ids.length < 2) {
      throw new BadRequestError("Pick at least two different bookings");
    }

    // a retry of the same attempt - already recorded, nothing more to do
    const seen = await BookingPayment.findOne({
      where: {
        tenantId: creator.tenantId,
        clientRequestId: `${data.clientRequestId}:0`,
      },
    });
    if (seen) {
      return { alreadyRecorded: true, payments: [], totalPaid: 0 };
    }

    const rows = await Booking.findAll({
      where: { tenantId: creator.tenantId, id: { [Op.in]: ids } },
    });
    if (rows.length !== ids.length) {
      throw new BadRequestError("One of the bookings was not found");
    }
    for (const b of rows)
      await this.assertLocationAllowed(creator, b.locationId);
    for (const b of rows) {
      if (b.status === "cancelled") {
        throw new BadRequestError(
          "A cancelled booking can't be part of a group payment",
        );
      }
    }
    const who = (b: Booking) =>
      b.customerId
        ? `c:${b.customerId}`
        : b.guestPhone && /^\d{10}$/.test(b.guestPhone)
          ? `p:${b.guestPhone}`
          : `x:${b.id}`;
    if (new Set(rows.map(who)).size !== 1 || who(rows[0]).startsWith("x:")) {
      throw new BadRequestError(
        "Only bookings of the same customer can be paid together",
      );
    }
    const parties = await Party.findAll({
      where: { tenantId: creator.tenantId, bookingId: { [Op.in]: ids } },
      attributes: ["bookingId", "settledAt", "status"],
    });
    if (parties.some((p) => p.settledAt && p.status !== "voided")) {
      throw new BadRequestError(
        "A settled party is locked - remove that booking from the group",
      );
    }

    const result = await sequelize.transaction(
      async (transaction: Transaction) => {
        // lock in a fixed order so two cashiers can't deadlock each other
        const locked = await Booking.findAll({
          where: { tenantId: creator.tenantId, id: { [Op.in]: ids } },
          order: [["id", "ASC"]],
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        const pays = await BookingPayment.findAll({
          where: { tenantId: creator.tenantId, bookingId: { [Op.in]: ids } },
          attributes: ["bookingId", "amount"],
          transaction,
        });
        const paidBy = new Map<string, number>();
        for (const p of pays)
          paidBy.set(
            p.bookingId,
            (paidBy.get(p.bookingId) ?? 0) + Number(p.amount),
          );
        const ordered = [...locked].sort((a, b) =>
          `${String(a.eventDate).slice(0, 10)} ${a.startTime}`.localeCompare(
            `${String(b.eventDate).slice(0, 10)} ${b.startTime}`,
          ),
        );
        const dues = ordered.map((b) => ({
          b,
          due: r2(Math.max(0, Number(b.price) - (paidBy.get(b.id) ?? 0))),
        }));
        const totalDue = r2(dues.reduce((s, d) => s + d.due, 0));
        if (data.amount > totalDue + 0.005) {
          throw new BadRequestError(
            totalDue > 0
              ? `Only ₹${totalDue} is due on these bookings together - you can't collect ₹${data.amount}.`
              : "These bookings are already fully paid",
          );
        }
        let left = r2(data.amount);
        const made: { bookingId: string; amount: number }[] = [];
        let idx = 0;
        for (const d of dues) {
          if (left <= 0.004) break;
          if (d.due <= 0.004) continue;
          const part = r2(Math.min(left, d.due));
          await BookingPayment.create(
            {
              tenantId: creator.tenantId,
              bookingId: d.b.id,
              amount: String(part),
              tender: data.tender,
              notes: (
                data.notes || `Group payment (${ids.length} bookings)`
              ).slice(0, 255),
              recordedBy: creator.userId,
              clientRequestId: `${data.clientRequestId}:${idx}`,
            } as any,
            { transaction },
          );
          made.push({ bookingId: d.b.id, amount: part });
          left = r2(left - part);
          idx += 1;
        }
        return made;
      },
    );
    return {
      alreadyRecorded: false,
      payments: result,
      totalPaid: r2(result.reduce((s, p) => s + p.amount, 0)),
    };
  }

  async refundPayment(
    creator: CreatorContext,
    bookingId: string,
    paymentId: string,
    data: RefundBookingPaymentDTO,
  ) {
    const booking = await this.findAccessible(creator, bookingId);

    if (data.clientRequestId) {
      const seen = await BookingPayment.findOne({
        where: {
          tenantId: creator.tenantId,
          clientRequestId: data.clientRequestId,
        },
      });
      if (seen) return this.getBookingById(creator, booking.id);
    }

    const linkedParty = await Party.findOne({
      where: { bookingId: booking.id, tenantId: creator.tenantId },
      attributes: ["id", "settledAt"],
    });
    if (linkedParty?.settledAt) {
      throw new BadRequestError(
        "This party is settled and its bill is locked - a payment can't be refunded here",
      );
    }

    await sequelize.transaction(async (transaction: Transaction) => {
      // one refund at a time per booking, so two managers can't refund the
      // same rupee together
      await Booking.findOne({
        where: { id: booking.id, tenantId: creator.tenantId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const payment = await BookingPayment.findOne({
        where: {
          id: paymentId,
          bookingId: booking.id,
          tenantId: creator.tenantId,
        },
        transaction,
      });
      if (!payment)
        throw new NotFoundError("Payment not found on this booking");
      await refundPaymentInTx(
        {
          tenantId: creator.tenantId,
          booking,
          payment,
          amount: data.amount,
          reason: data.reason.trim(),
          actorId: creator.userId,
          clientRequestId: data.clientRequestId ?? null,
        },
        transaction,
      );
    });

    return this.getBookingById(creator, booking.id);
  }

  // Corrects a mistaken tender after the fact - advance genuinely
  // taken via UPI, recorded as cash in the rush of a busy counter.
  // The payment itself (amount, which booking it belongs to) is
  // untouched - only the tender is corrected, with a reason on file
  // and the original value preserved for audit. originalTender is
  // only ever set on the FIRST edit, so a payment corrected twice
  // still shows what it truly started as.
  async editPaymentTender(
    creator: CreatorContext,
    bookingId: string,
    paymentId: string,
    data: EditBookingPaymentTenderDTO,
  ) {
    const booking = await this.findAccessible(creator, bookingId);

    const payment = await BookingPayment.findOne({
      where: {
        id: paymentId,
        bookingId: booking.id,
        tenantId: creator.tenantId,
      },
    });
    if (!payment) {
      throw new NotFoundError("Payment not found on this booking");
    }
    if (payment.kind === "refund") {
      throw new BadRequestError("A refund entry can't be edited");
    }
    const alreadyRefunded = await BookingPayment.count({
      where: { tenantId: creator.tenantId, refundOfPaymentId: payment.id },
    });
    if (alreadyRefunded > 0) {
      throw new BadRequestError(
        "Part of this payment has been refunded, so its mode can't be changed",
      );
    }
    // Mode can only be corrected on the same (IST) day it was taken - once the
    // day is closed in EOD the cash/UPI/card split must not change.
    const paidDay = new Date(payment.createdAt as any).toLocaleDateString(
      "en-CA",
      { timeZone: "Asia/Kolkata" },
    );
    if (paidDay !== istTodayISO()) {
      throw new BadRequestError(
        "Payment mode can only be changed on the same day it was taken",
      );
    }
    if (payment.tender === data.newTender) {
      throw new BadRequestError(
        `This payment is already recorded as ${data.newTender}`,
      );
    }

    await payment.update({
      originalTender: payment.originalTender ?? payment.tender,
      tender: data.newTender,
      tenderEditedBy: creator.userId,
      tenderEditedAt: new Date(),
      tenderEditReason: data.reason,
    } as any);

    return this.getBookingById(creator, booking.id);
  }

  async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
    const where: any = { tenantId: creator.tenantId };

    if (creator.role === "tenant_super_admin") {
      if (filters.locationId) where.locationId = filters.locationId;
    } else {
      where.locationId = { [Op.in]: creator.locationIds };
    }

    // NEW - auto-expiry for stale "requested" bookings. A booking that
    // was only ever "requested" (never confirmed) and whose eventDate
    // has already passed has no reason to keep showing as "Pending"
    // forever - the event date it was requested for is gone, there's
    // nothing left to accept. There's no cron/scheduled job anywhere
    // in this app, so rather than add one, this runs as a side effect
    // of every listBookings call: any "requested" row in the same
    // tenant/location scope this caller can already see, with
    // eventDate before today (IST), is flipped to "cancelled" right
    // here, before the SELECT below runs - so the caller always gets
    // fresh, already-corrected statuses, same call, no separate step.
    // This is the ONLY automatic status transition in the whole
    // booking flow - "confirmed" bookings never auto-change; completing
    // or cancelling those is still always an explicit admin action via
    // PATCH /:id/complete or /:id/cancel.
    await Booking.update(
      { status: "cancelled" },
      {
        where: {
          ...where,
          status: "requested",
          eventDate: { [Op.lt]: istTodayISO() },
          // NEW (Phase 1) - never silently cancel a request that has money on
          // it: reports would call that money "reversed" while the cash is
          // still in the drawer. Those stay visible for staff to decide.
          [Op.and]: [
            sequelize.literal(
              "NOT EXISTS (SELECT 1 FROM booking_payments bp WHERE bp.booking_id = bookings.id)",
            ),
          ],
        },
      },
    );

    if (filters.status) where.status = filters.status;
    if (filters.customerId) where.customerId = filters.customerId;

    if (filters.startDate && filters.endDate) {
      where.eventDate = { [Op.between]: [filters.startDate, filters.endDate] };
    } else if (filters.startDate) {
      where.eventDate = { [Op.gte]: filters.startDate };
    } else if (filters.endDate) {
      where.eventDate = { [Op.lte]: filters.endDate };
    }

    const bookings = await Booking.findAll({
      where,
      include: BOOKING_INCLUDES,
      // NEW - when a caller caps the result with `limit`, order by
      // most-recently-submitted first instead of by event date. The
      // one caller that uses `limit` (the dashboard's "New Party
      // Requests" widget) wants the latest requests, not whichever
      // ones happen to have the earliest event date - ordering by
      // eventDate could otherwise push a just-submitted request out
      // of the capped result behind older requests for closer dates.
      order: filters.limit
        ? [["createdAt", "DESC"]]
        : [
            ["eventDate", "ASC"],
            ["startTime", "ASC"],
          ],
      ...(filters.limit ? { limit: filters.limit } : {}),
    });

    // N+1 on payment sums is fine here - a calendar month's worth of
    // bookings is a small, bounded list, not an unbounded table scan,
    // and when a limit is used it's bounded by that instead.
    return Promise.all(bookings.map((b) => this.attachPaymentSummary(b)));
  }

  async getBookingById(creator: CreatorContext, bookingId: string) {
    const booking = await this.findAccessible(creator, bookingId, true);
    return this.attachPaymentSummary(booking);
  }

  private async findAccessible(
    creator: CreatorContext,
    bookingId: string,
    withIncludes = false,
  ) {
    const booking = await Booking.findOne({
      where: { id: bookingId, tenantId: creator.tenantId },
      include: withIncludes ? BOOKING_INCLUDES : undefined,
    });
    if (!booking) throw new NotFoundError("Booking not found");
    await this.assertLocationAllowed(creator, booking.locationId);

    // NEW - the same auto-expiry listBookings does for a whole list,
    // applied here too for a SINGLE booking fetched directly by id
    // (BookingDetailModal, or any of confirmBooking/updateBooking/
    // completeBooking/cancelBooking/recordPayment below, which all
    // start by calling this). Without this, a booking opened straight
    // by id (a deep link, or clicking it before any list ever
    // reloaded it) could still show stale as "requested" even past
    // its event date - and worse, confirmBooking would have let staff
    // "confirm" a request for a date that's already gone. Flipping it
    // here first means every path into a single booking sees the
    // same corrected status as the list does, and confirmBooking's
    // own `status !== "requested"` check now correctly rejects it
    // with "already cancelled" instead of allowing a stale confirm.
    if (booking.status === "requested" && booking.eventDate < istTodayISO()) {
      await booking.update({ status: "cancelled" });
    }

    return booking;
  }

  private async assertRoomAvailable(
    tenantId: string,
    locationId: string,
    roomId: string,
  ) {
    const room = await PartyRoom.findOne({
      where: { id: roomId, tenantId, locationId, status: "active" },
    });
    if (!room) {
      throw new BadRequestError("That room isn't available at this branch");
    }
  }

  private async assertHostValid(
    tenantId: string,
    locationId: string,
    hostId: string,
  ) {
    const host = await Employee.findOne({
      where: { id: hostId, tenantId, locationId, status: "active" },
    });
    if (!host) {
      throw new BadRequestError("That employee isn't available at this branch");
    }
  }

  private timeToMinutes(t: string): number {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  }

  // The actual fix for "how can two bookings exist at the same time
  // in the same store" - checked on both create and update, since
  // changing a time or room on an existing booking can create a new
  // conflict just as easily as making a fresh one can. Two bookings
  // whose times overlap are only allowed to coexist when BOTH have a
  // different, explicitly assigned room - proof they're genuinely in
  // separate physical spaces. Anything else (same room, or either one
  // missing a room) is treated as a conflict, since there's no way to
  // be sure they're not competing for the same space.
  // CHANGED - the store can run any number of parties at the same time, so a
  // time overlap alone is NOT a conflict. The only thing worth warning about
  // is two bookings in the SAME explicitly-assigned room at overlapping times,
  // and even that can be overridden (`force`) after the manager has seen the
  // warning. Walk-in parties (auto bookings) never take part in this check.
  private async assertNoConflict(
    tenantId: string,
    locationId: string,
    eventDate: string,
    startTime: string,
    durationHours: number,
    roomId: string | null | undefined,
    excludeBookingId?: string,
    force?: boolean,
  ) {
    if (!roomId || force) return;
    const newStart = this.timeToMinutes(startTime);
    const newEnd = newStart + Math.round(durationHours * 60);

    const where: any = {
      tenantId,
      locationId,
      eventDate,
      roomId,
      status: { [Op.notIn]: ["cancelled", "completed"] },
    };
    if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

    const sameRoom = await Booking.findAll({ where });

    for (const existing of sameRoom) {
      if (isAutoWalkIn(existing.notes)) continue;
      const existingStart = this.timeToMinutes(existing.startTime);
      const existingEnd =
        existingStart + Math.round(parseFloat(existing.durationHours) * 60);
      const overlaps = newStart < existingEnd && existingStart < newEnd;
      if (!overlaps) continue;

      throw new ConflictError(
        `This room already has a ${existing.status} booking at ${existing.startTime.slice(0, 5)} (${Number(existing.durationHours)}h). Pick another room, or continue anyway.`,
      );
    }
  }

  // --- Party rooms ---

  async createRoom(creator: CreatorContext, data: CreateRoomDTO) {
    const locationId =
      creator.role === "tenant_super_admin"
        ? data.locationId
        : creator.locationIds[0];
    if (!locationId) throw new BadRequestError("locationId is required");
    await this.assertLocationAllowed(creator, locationId);

    return PartyRoom.create({
      tenantId: creator.tenantId,
      locationId,
      name: data.name,
      capacity: data.capacity,
    } as any);
  }

  async updateRoom(
    creator: CreatorContext,
    roomId: string,
    data: UpdateRoomDTO,
  ) {
    const room = await PartyRoom.findOne({
      where: { id: roomId, tenantId: creator.tenantId },
    });
    if (!room) throw new NotFoundError("Room not found");
    await this.assertLocationAllowed(creator, room.locationId);

    await room.update({
      name: data.name ?? room.name,
      capacity: data.capacity ?? room.capacity,
      status: data.status ?? room.status,
    });
    return room;
  }

  async listRooms(creator: CreatorContext, locationId?: string) {
    const where: any = { tenantId: creator.tenantId, status: "active" };
    if (creator.role === "tenant_super_admin") {
      if (locationId) where.locationId = locationId;
    } else {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    return PartyRoom.findAll({ where, order: [["name", "ASC"]] });
  }
}

export default new BookingService();
