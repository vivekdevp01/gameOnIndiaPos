// src/services/booking.service.ts
import { Op, Transaction } from "sequelize";
import Booking from "../db/models/booking";
import BookingPayment from "../db/models/bookingPayment";
import PartyRoom from "../db/models/partyRoom";
import Customer from "../db/models/customer";
import Package from "../db/models/package";
import Employee from "../db/models/employee";
import Location from "../db/models/location";
import sequelize from "../db/models/sequelize";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  CreateBookingDTO,
  UpdateBookingDTO,
  RecordBookingPaymentDTO,
  ListBookingsDTO,
  RequestBookingDTO,
  CreateRoomDTO,
  UpdateRoomDTO,
} from "../dto/booking.dto";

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
  private buildPackageSnapshot(pkg: Package) {
    return {
      id: pkg.id,
      name: pkg.name,
      type: pkg.type,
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

    const customer = await Customer.findOne({
      where: {
        id: data.customerId,
        tenantId: creator.tenantId,
        deletedAt: null,
      },
    });
    if (!customer) throw new NotFoundError("Customer not found");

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

    // Staff typing this in directly IS the confirmation - there's no
    // "pending review" step for a booking the store manager themselves
    // created, unlike an online request nobody at the store has seen
    // yet. Saves an unnecessary extra click for the common case.
    const booking = await Booking.create({
      tenantId: creator.tenantId,
      locationId,
      customerId: data.customerId,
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
  async requestBooking(customer: CustomerContext, data: RequestBookingDTO) {
    const location = await Location.findOne({
      where: { id: data.locationId, tenantId: customer.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");

    if (data.category === "other" && !data.customCategory?.trim()) {
      throw new BadRequestError('Enter a category name when using "Other"');
    }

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
      price = pkg.basePrice;
      packageSnapshot = this.buildPackageSnapshot(pkg);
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
      eventDate: data.eventDate ?? booking.eventDate,
      startTime: data.startTime ?? booking.startTime,
      durationHours:
        data.durationHours != null
          ? String(data.durationHours)
          : booking.durationHours,
      guestsAdults: data.guestsAdults ?? booking.guestsAdults,
      guestsChildren: data.guestsChildren ?? booking.guestsChildren,
      packageId:
        data.packageId !== undefined ? data.packageId : booking.packageId,
      packageSnapshot,
      price: data.price != null ? String(data.price) : booking.price,
      roomId: data.roomId !== undefined ? data.roomId : booking.roomId,
      hostId: data.hostId !== undefined ? data.hostId : booking.hostId,
      notes: data.notes !== undefined ? data.notes : booking.notes,
    });

    return this.getBookingById(creator, booking.id);
  }

  // Specifically for reviewing an online request - staff-created
  // bookings are already confirmed at creation, so this mainly
  // matters for the app-side flow once it exists.
  async confirmBooking(creator: CreatorContext, bookingId: string) {
    const booking = await this.findAccessible(creator, bookingId);
    if (booking.status !== "requested") {
      throw new BadRequestError(
        `Can't confirm a booking that's already ${booking.status}`,
      );
    }
    await booking.update({
      status: "confirmed",
      confirmedBy: creator.userId,
      confirmedAt: new Date(),
    });
    return this.getBookingById(creator, booking.id);
  }

  async completeBooking(creator: CreatorContext, bookingId: string) {
    const booking = await this.findAccessible(creator, bookingId);
    if (booking.status === "cancelled" || booking.status === "completed") {
      throw new BadRequestError(`This booking is already ${booking.status}`);
    }
    await booking.update({ status: "completed" });
    return this.getBookingById(creator, booking.id);
  }

  async cancelBooking(
    creator: CreatorContext,
    bookingId: string,
    reason: string,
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
    await booking.update({
      status: "cancelled",
      cancelledBy: creator.userId,
      cancelledAt: new Date(),
      cancelledReason: reason.trim(),
    });
    return this.getBookingById(creator, booking.id);
  }

  async recordPayment(
    creator: CreatorContext,
    bookingId: string,
    data: RecordBookingPaymentDTO,
  ) {
    const booking = await this.findAccessible(creator, bookingId);
    if (booking.status === "cancelled") {
      throw new BadRequestError(
        "Can't record a payment against a cancelled booking",
      );
    }

    await sequelize.transaction(async (transaction: Transaction) => {
      await BookingPayment.create(
        {
          tenantId: creator.tenantId,
          bookingId: booking.id,
          amount: String(data.amount),
          tender: data.tender,
          notes: data.notes || null,
          recordedBy: creator.userId,
        } as any,
        { transaction },
      );
    });

    return this.getBookingById(creator, booking.id);
  }

  async listBookings(creator: CreatorContext, filters: ListBookingsDTO) {
    const where: any = { tenantId: creator.tenantId };

    if (creator.role === "tenant_super_admin") {
      if (filters.locationId) where.locationId = filters.locationId;
    } else {
      where.locationId = { [Op.in]: creator.locationIds };
    }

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
      order: [
        ["eventDate", "ASC"],
        ["startTime", "ASC"],
      ],
    });

    // N+1 on payment sums is fine here - a calendar month's worth of
    // bookings is a small, bounded list, not an unbounded table scan.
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
