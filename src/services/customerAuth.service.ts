// // import jwt from "jsonwebtoken";
// // import bcrypt from "bcryptjs";
// // import { Op } from "sequelize";
// // import otpStore from "./otpStore.service";
// // import customerRepository from "../repositories/customer.repository";
// // import Customer from "../db/models/customer";
// // import Card from "../db/models/card";
// // import Location from "../db/models/location";
// // import Package from "../db/models/package";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import PaymentOrder from "../db/models/paymentOrder";
// // import Device from "../db/models/device";
// // import bookingService from "./booking.service";
// // import { RequestBookingDTO } from "../dto/booking.dto";
// // import announcementService from "./announcement.service";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// //   UnauthorizedError,
// // } from "../utils/errors/app.error";
// // import promoSlideService from "./promoSlide.service";
// // // Direct Meta WhatsApp Cloud API - replaces Twilio SMS for customer
// // // OTP delivery.
// // import whatsappService from "./whatsapp.service";
// // import { pickDisplayCard } from "../utils/customerCard.util";

// // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // const CUSTOMER_SESSION_DAYS = 30;
// // const OTP_DELIVERY_BYPASSED = process.env.OTP_DELIVERY_BYPASSED === "true";

// // class CustomerAuthService {
// //   private toProfileSummary(customer: any, location?: Location | null) {
// //     // Same rule payment.service uses to pick the card a recharge is credited
// //     // to, so the card/balance shown here is always the one that gets topped up.
// //     const card = pickDisplayCard<Card>(customer.Cards);
// //     return {
// //       id: customer.id,
// //       name: customer.name,
// //       phone: customer.phone,
// //       email: customer.email,
// //       dob: customer.dob,
// //       isVip: customer.isVip,
// //       hasPassword: !!customer.passwordHash,
// //       homeBranchId: customer.locationId,
// //       homeBranchName: location?.name ?? null,
// //       cardId: card?.id ?? null,
// //       cardNumber: card?.rfidUid ?? null,
// //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// //       mainBalance: card ? Number(card.mainBalance) : 0,
// //       bonusBalance: card ? Number(card.bonusBalance) : 0,
// //       tickets: card ? Number(card.ticketBalance) : 0,
// //       cardStatus: card?.status ?? null,
// //       cardExpiryDate: card?.expireDate ?? null,
// //     };
// //   }

// //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// //     if (locationIds.length === 0) return new Map<string, Location>();
// //     const locations = await Location.findAll({
// //       where: { id: locationIds, tenantId },
// //     });
// //     return new Map(locations.map((l) => [l.id, l]));
// //   }

// //   // FIXED - was missing deletedAt: null, unlike every other lookup
// //   // in this file. A soft-deleted customer (resetCard() sets deletedAt
// //   // when a card is reset) still matched here and reported
// //   // "exists: true", making the app show the password screen instead
// //   // of "number not registered". Genuinely works correctly for the
// //   // multi-card-per-number case too: this filters per CUSTOMER
// //   // record, not per phone number - so if a phone has 3 profiles and
// //   // only 1 gets reset, the other 2 (still deletedAt: null) are
// //   // genuinely found here and login proceeds normally. Only when
// //   // EVERY profile under a phone is reset does this correctly report
// //   // "doesn't exist".
// //   async checkPhoneStatus(tenantId: string, phone: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone, deletedAt: null },
// //       attributes: ["id", "passwordHash"],
// //     });
// //     if (profiles.length === 0) {
// //       return { exists: false, hasPassword: false };
// //     }
// //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// //     return { exists: true, hasPassword };
// //   }

// //   // Sends the OTP via WhatsApp. appHash is kept in the signature (so
// //   // the controller/frontend contract doesn't need to change) but is
// //   // genuinely unused now - it was only ever for Android's SMS
// //   // Retriever autofill, which has no WhatsApp equivalent under the
// //   // "Copy code" delivery method approved for the customer_login_otp
// //   // template. The customer copies the code from the WhatsApp message
// //   // manually.
// //   async requestOtp(tenantId: string, phone: string, appHash?: string) {
// //     // FIXED - same deletedAt bug as checkPhoneStatus(), same fix,
// //     // same multi-card reasoning: counts only NON-deleted profiles, so
// //     // a phone with any remaining active profile can still request an
// //     // OTP even if one of its other cards was reset.
// //     const exists = await Customer.count({
// //       where: { tenantId, phone, deletedAt: null },
// //     });
// //     if (exists === 0) {
// //       throw new NotFoundError(
// //         "No account found for this number. Please visit a GameOn store to get a card.",
// //       );
// //     }

// //     const { code } = await otpStore.create(tenantId, phone);
// //     if (OTP_DELIVERY_BYPASSED) {
// //       // eslint-disable-next-line no-console
// //       console.log(`[customer-otp] ${phone} → ${code}`);
// //       return { devCode: code };
// //     }
// //     await whatsappService.sendOtp(phone, code);
// //     return { devCode: null };
// //   }

// //   async verifyOtp(tenantId: string, phone: string, code: string) {
// //     const result = await otpStore.verify(tenantId, phone, code);

// //     if (result.lockedOut) {
// //       throw new ForbiddenError(
// //         "Too many incorrect attempts - request a new code",
// //       );
// //     }
// //     if (!result.valid) {
// //       throw new BadRequestError("Incorrect or expired code");
// //     }

// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone, deletedAt: null },
// //       include: [Card],
// //       order: [["createdAt", "ASC"]],
// //     });

// //     if (profiles.length === 0) {
// //       return { exists: false, token: null, profiles: [] };
// //     }

// //     const token = jwt.sign(
// //       { tenantId, phone, purpose: "set_password" },
// //       CUSTOMER_JWT_SECRET,
// //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// //     );

// //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// //     return {
// //       exists: true,
// //       token,
// //       profiles: profiles.map((c) =>
// //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// //       ),
// //     };
// //   }

// //   async setInitialPassword(
// //     tenantId: string,
// //     customerId: string,
// //     token: string,
// //     newPassword: string,
// //   ) {
// //     if (newPassword.length < 8) {
// //       throw new BadRequestError("Password must be at least 8 characters");
// //     }

// //     let payload: any;
// //     try {
// //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// //     } catch {
// //       throw new UnauthorizedError(
// //         "Verification expired - verify your number again",
// //       );
// //     }
// //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// //       throw new UnauthorizedError("Invalid verification token");
// //     }

// //     const customer = await customerRepository.findByIdForTenant(
// //       tenantId,
// //       customerId,
// //     );
// //     if (!customer) throw new NotFoundError("Customer not found");
// //     if (customer.phone !== payload.phone) {
// //       throw new ForbiddenError(
// //         "This token doesn't match this profile's phone number",
// //       );
// //     }

// //     const passwordHash = await bcrypt.hash(newPassword, 10);
// //     await customer.update({ passwordHash });

// //     return { success: true };
// //   }

// //   async login(tenantId: string, phone: string, password: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone, deletedAt: null },
// //       include: [Card],
// //       order: [["createdAt", "ASC"]],
// //     });

// //     if (profiles.length === 0) {
// //       throw new UnauthorizedError("Incorrect phone number or password");
// //     }

// //     let matched = false;
// //     for (const c of profiles) {
// //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// //         matched = true;
// //         break;
// //       }
// //     }
// //     if (!matched) {
// //       throw new UnauthorizedError("Incorrect phone number or password");
// //     }

// //     const sessionToken = jwt.sign(
// //       { tenantId, phone, purpose: "customer_session" },
// //       CUSTOMER_JWT_SECRET,
// //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// //     );

// //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// //     return {
// //       token: sessionToken,
// //       profiles: profiles.map((c) =>
// //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// //       ),
// //     };
// //   }

// //   private verifyOtpToken(tenantId: string, token: string) {
// //     let payload: any;
// //     try {
// //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// //     } catch {
// //       throw new UnauthorizedError(
// //         "Verification expired - verify your number again",
// //       );
// //     }
// //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// //       throw new UnauthorizedError("Invalid verification token");
// //     }
// //     return payload as { tenantId: string; phone: string };
// //   }

// //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// //     const payload = this.verifyOtpToken(tenantId, token);

// //     const clicked = await customerRepository.findByIdForTenant(
// //       tenantId,
// //       customerId,
// //     );
// //     if (!clicked) throw new NotFoundError("Customer not found");
// //     if (clicked.deletedAt) throw new NotFoundError("Customer not found");
// //     if (clicked.phone !== payload.phone) {
// //       throw new ForbiddenError(
// //         "This token doesn't match this profile's phone number",
// //       );
// //     }

// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone: payload.phone, deletedAt: null },
// //       include: [Card],
// //       order: [["createdAt", "ASC"]],
// //     });

// //     const sessionToken = jwt.sign(
// //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// //       CUSTOMER_JWT_SECRET,
// //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// //     );

// //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// //     return {
// //       token: sessionToken,
// //       profiles: profiles.map((c) =>
// //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// //       ),
// //     };
// //   }

// //   async getMyProfiles(tenantId: string, phone: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone, deletedAt: null },
// //       include: [Card],
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// //     return profiles.map((c) =>
// //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// //     );
// //   }

// //   // async getBranches(tenantId: string) {
// //   //   const locations = await Location.findAll({
// //   //     where: {
// //   //       tenantId,
// //   //       [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// //   //     },
// //   //     order: [["name", "ASC"]],
// //   //   });
// //   //   return locations.map((l) => ({
// //   //     id: l.id,
// //   //     name: l.name,
// //   //     city: l.city,
// //   //     address: l.address,
// //   //     phone: l.phone,
// //   //     imageUrl: l.imageUrl,
// //   //     lat: l.latitude ? Number(l.latitude) : null,
// //   //     lng: l.longitude ? Number(l.longitude) : null,
// //   //     status: l.marketingStatus,
// //   //     openingDate: l.openingDate,
// //   //   }));
// //   // }

// //   async getBranches(tenantId: string) {
// //     const locations = await Location.findAll({
// //       where: {
// //         tenantId,
// //         // NEW - super admin can hide a branch from the customer app.
// //         showInCustomerApp: true,
// //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// //       },
// //       order: [["name", "ASC"]],
// //     });
// //     return locations.map((l) => ({
// //       id: l.id,
// //       name: l.name,
// //       city: l.city,
// //       address: l.address,
// //       phone: l.phone,
// //       imageUrl: l.imageUrl,
// //       lat: l.latitude ? Number(l.latitude) : null,
// //       lng: l.longitude ? Number(l.longitude) : null,
// //       status: l.marketingStatus,
// //       openingDate: l.openingDate,
// //       // FIXED - the actual bug behind "OPEN NOW" never updating. This
// //       // customer-facing serializer was built before openingTime/
// //       // closingTime existed on Location, so it genuinely never
// //       // included them - no matter what gets set in the POS admin
// //       // panel, the customer app's useBranches() was always receiving
// //       // undefined for both fields, which the live-status hook
// //       // correctly treats as "no hours configured" and falls back to
// //       // always-open.
// //       openingTime: l.openingTime,
// //       closingTime: l.closingTime,
// //     }));
// //   }
// //   async getBranchPackages(
// //     tenantId: string,
// //     locationId: string,
// //     phone?: string,
// //   ) {
// //     // NEW - a branch hidden from the customer app is not browsable: other
// //     // customers get an empty list. Customers who BELONG to that branch (a
// //     // profile homed there, or a card issued there) still get its packages so
// //     // their own recharge screen keeps working.
// //     const branch = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //       attributes: ["id", "showInCustomerApp"],
// //     });
// //     if (!branch) return [];
// //     if (branch.showInCustomerApp === false) {
// //       if (!phone) return [];
// //       const mine = await Customer.findAll({
// //         where: { tenantId, phone, deletedAt: null },
// //         attributes: ["id", "locationId"],
// //       });
// //       let belongs = mine.some((c) => c.locationId === locationId);
// //       if (!belongs && mine.length > 0) {
// //         const issuedHere = await Card.count({
// //           where: {
// //             tenantId,
// //             customerId: mine.map((c) => c.id),
// //             issuedLocationId: locationId,
// //           },
// //         });
// //         belongs = issuedHere > 0;
// //       }
// //       if (!belongs) return [];
// //     }
// //     const packages = await Package.findAll({
// //       // NEW - showInCustomerApp: super admin can hide a package from the app.
// //       where: {
// //         tenantId,
// //         locationId,
// //         status: "active",
// //         showInCustomerApp: true,
// //       },
// //       order: [
// //         ["displayOrder", "ASC"],
// //         ["basePrice", "ASC"],
// //       ],
// //     });
// //     return packages.map((p) => ({
// //       id: p.id,
// //       name: p.name,
// //       type: p.type,
// //       description: p.description,
// //       imageUrl: p.imageUrl,
// //       pricingType: p.pricingType,
// //       basePrice: Number(p.basePrice),
// //       bonusValue: Number(p.bonusValue),
// //       guestCount: p.guestCount,
// //       minGuests: p.minGuests,
// //       maxGuests: p.maxGuests,
// //       validityDays: p.validityDays,
// //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// //       validityHours: p.validityHours,
// //       inclusions: p.inclusions ?? [],
// //       terms: p.terms ?? [],
// //       highlightTag: p.highlightTag,
// //     }));
// //   }

// //   async requestBooking(
// //     tenantId: string,
// //     phone: string,
// //     customerId: string,
// //     data: RequestBookingDTO,
// //   ) {
// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId, phone, deletedAt: null },
// //     });
// //     if (!customer) {
// //       throw new NotFoundError("Profile not found");
// //     }
// //     // NEW - a branch / package hidden from the customer app cannot be
// //     // booked from it (staff-created bookings are untouched).
// //     const bookedBranch = await Location.findOne({
// //       where: { id: data.locationId, tenantId },
// //       attributes: ["id", "showInCustomerApp"],
// //     });
// //     if (bookedBranch && bookedBranch.showInCustomerApp === false) {
// //       throw new NotFoundError("Branch not found");
// //     }
// //     if (data.packageId) {
// //       const bookedPkg = await Package.findOne({
// //         where: { id: data.packageId, tenantId },
// //         attributes: ["id", "showInCustomerApp"],
// //       });
// //       if (bookedPkg && bookedPkg.showInCustomerApp === false) {
// //         throw new NotFoundError("Package not found");
// //       }
// //     }
// //     return bookingService.requestBooking({ tenantId, customerId }, data);
// //   }

// //   async getMyBookings(tenantId: string, phone: string, customerId: string) {
// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId, phone },
// //     });
// //     if (!customer) {
// //       throw new NotFoundError("Profile not found");
// //     }
// //     return bookingService.getMyBookings({ tenantId, customerId: customer.id });
// //   }

// //   async getMyTransactions(
// //     tenantId: string,
// //     phone: string,
// //     customerId: string,
// //     limit = 30,
// //   ) {
// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId, phone },
// //       include: [Card],
// //     });
// //     if (!customer) {
// //       throw new NotFoundError("Profile not found");
// //     }

// //     const card = pickDisplayCard<Card>((customer as any).Cards);
// //     if (!card) return [];

// //     const chain: { cardId: string; assignedAt: Date | null }[] = [];
// //     let current: any = card;
// //     let hops = 0;
// //     while (current && hops < 20) {
// //       chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// //       if (!current.previousCardId) break;
// //       current = await Card.findOne({
// //         where: { id: current.previousCardId, tenantId },
// //       });
// //       hops++;
// //     }

// //     const txsPerCard = await Promise.all(
// //       chain.map(async ({ cardId, assignedAt }) => {
// //         const cardTxs = await WalletTransaction.findAll({
// //           where: {
// //             tenantId,
// //             cardId,
// //             isReversed: false,
// //             ...(assignedAt ? { createdAt: { [Op.gte]: assignedAt } } : {}),
// //           },
// //         });
// //         return cardTxs;
// //       }),
// //     );
// //     const transactions = txsPerCard
// //       .flat()
// //       .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
// //       .slice(0, limit);

// //     const locationIds = [...new Set(transactions.map((t) => t.locationId))];
// //     const locations =
// //       locationIds.length > 0
// //         ? await Location.findAll({ where: { id: locationIds, tenantId } })
// //         : [];
// //     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

// //     const deviceIds = [
// //       ...new Set(transactions.map((t) => t.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices =
// //       deviceIds.length > 0
// //         ? await Device.findAll({
// //             where: { id: deviceIds, tenantId },
// //             attributes: ["id", "name", "machineNo"],
// //           })
// //         : [];
// //     const deviceById = new Map(devices.map((d) => [d.id, d]));

// //     return transactions.map((t) => {
// //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
// //       return {
// //         id: t.id,
// //         type: t.type,
// //         amountMain: Number(t.amountMain),
// //         amountBonus: Number(t.amountBonus),
// //         amountTickets: t.amountTickets,
// //         finalAmount: Number(t.finalAmount),
// //         paymentMode: t.paymentMode,
// //         receiptNumber: t.receiptNumber,
// //         branchName: locationMap.get(t.locationId) ?? null,
// //         deviceName: device?.name ?? null,
// //         machineNo: device?.machineNo ?? null,
// //         source: t.cashierId === null ? "online" : "store",
// //         createdAt: t.createdAt,
// //       };
// //     });
// //   }

// //   async getMyTransactionById(
// //     tenantId: string,
// //     phone: string,
// //     transactionId: string,
// //   ) {
// //     const transaction = await WalletTransaction.findOne({
// //       where: { id: transactionId, tenantId, isReversed: false },
// //     });
// //     if (!transaction) {
// //       throw new NotFoundError("Transaction not found");
// //     }

// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
// //       include: [Card],
// //     });
// //     const ownedCardIds = new Set(
// //       profiles.flatMap((c) =>
// //         ((c as any).Cards ?? []).map((card: any) => card.id),
// //       ),
// //     );
// //     if (!ownedCardIds.has(transaction.cardId)) {
// //       throw new NotFoundError("Transaction not found");
// //     }

// //     const [card, location] = await Promise.all([
// //       Card.findOne({ where: { id: transaction.cardId, tenantId } }),
// //       Location.findOne({ where: { id: transaction.locationId, tenantId } }),
// //     ]);

// //     if (card?.assignedAt && new Date(transaction.createdAt) < card.assignedAt) {
// //       throw new NotFoundError("Transaction not found");
// //     }

// //     const paymentOrder = await PaymentOrder.findOne({
// //       where: { tenantId, walletTransactionId: transaction.id },
// //     });

// //     const device = transaction.deviceId
// //       ? await Device.findOne({
// //           where: { id: transaction.deviceId, tenantId },
// //           attributes: ["id", "name", "machineNo"],
// //         })
// //       : null;

// //     return {
// //       source: transaction.cashierId === null ? "online" : "store",
// //       gatewayReference: paymentOrder?.gatewayTransactionId ?? null,
// //       id: transaction.id,
// //       type: transaction.type,
// //       amountMain: Number(transaction.amountMain),
// //       amountBonus: Number(transaction.amountBonus),
// //       amountTickets: transaction.amountTickets,
// //       finalAmount: Number(transaction.finalAmount),
// //       paymentMode: transaction.paymentMode,
// //       receiptNumber: transaction.receiptNumber,
// //       branchName: location?.name ?? null,
// //       cardNumber: card?.rfidUid ?? null,
// //       deviceName: device?.name ?? null,
// //       machineNo: device?.machineNo ?? null,
// //       balanceAfterMain: Number(transaction.balanceAfterMain),
// //       balanceAfterBonus: Number(transaction.balanceAfterBonus),
// //       createdAt: transaction.createdAt,
// //     };
// //   }

// //   async updatePushToken(
// //     tenantId: string,
// //     phone: string,
// //     customerId: string,
// //     pushToken: string,
// //   ) {
// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId, phone },
// //     });
// //     if (!customer) {
// //       throw new NotFoundError("Profile not found");
// //     }
// //     await customer.update({ pushToken });
// //     return { success: true };
// //   }
// //   async clearPushToken(tenantId: string, phone: string, customerId: string) {
// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId, phone },
// //     });
// //     if (!customer) {
// //       throw new NotFoundError("Profile not found");
// //     }
// //     await customer.update({ pushToken: null });
// //     return { success: true };
// //   }
// //   async getAnnouncements(tenantId: string, locationId: string) {
// //     return announcementService.getActiveForCustomer(tenantId, locationId);
// //   }

// //   async getPromoSlides(tenantId: string, locationId: string) {
// //     return promoSlideService.getActiveForCustomer(tenantId, locationId);
// //   }
// // }

// // export default new CustomerAuthService();

// import jwt from "jsonwebtoken";
// import bcrypt from "bcryptjs";
// import { Op } from "sequelize";
// import otpStore from "./otpStore.service";
// import customerRepository from "../repositories/customer.repository";
// import Customer from "../db/models/customer";
// import Card from "../db/models/card";
// import Location from "../db/models/location";
// import Package from "../db/models/package";
// import WalletTransaction from "../db/models/walletTransaction";
// import PaymentOrder from "../db/models/paymentOrder";
// import Device from "../db/models/device";
// import bookingService from "./booking.service";
// import { RequestBookingDTO } from "../dto/booking.dto";
// import announcementService from "./announcement.service";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";
// import promoSlideService from "./promoSlide.service";
// // Direct Meta WhatsApp Cloud API - replaces Twilio SMS for customer
// // OTP delivery.
// import whatsappService from "./whatsapp.service";
// import { pickDisplayCard } from "../utils/customerCard.util";

// const OTP_VERIFIED_TOKEN_MINUTES = 10;
// const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// const CUSTOMER_SESSION_DAYS = 30;
// const OTP_DELIVERY_BYPASSED = process.env.OTP_DELIVERY_BYPASSED === "true";

// class CustomerAuthService {
//   private toProfileSummary(customer: any, location?: Location | null) {
//     // Same rule payment.service uses to pick the card a recharge is credited
//     // to, so the card/balance shown here is always the one that gets topped up.
//     const card = pickDisplayCard<Card>(customer.Cards);
//     return {
//       id: customer.id,
//       name: customer.name,
//       phone: customer.phone,
//       email: customer.email,
//       dob: customer.dob,
//       isVip: customer.isVip,
//       hasPassword: !!customer.passwordHash,
//       homeBranchId: customer.locationId,
//       homeBranchName: location?.name ?? null,
//       cardId: card?.id ?? null,
//       cardNumber: card?.rfidUid ?? null,
//       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
//       mainBalance: card ? Number(card.mainBalance) : 0,
//       bonusBalance: card ? Number(card.bonusBalance) : 0,
//       tickets: card ? Number(card.ticketBalance) : 0,
//       cardStatus: card?.status ?? null,
//       cardExpiryDate: card?.expireDate ?? null,
//     };
//   }

//   private async hydrateLocations(tenantId: string, customers: Customer[]) {
//     const locationIds = [...new Set(customers.map((c) => c.locationId))];
//     if (locationIds.length === 0) return new Map<string, Location>();
//     const locations = await Location.findAll({
//       where: { id: locationIds, tenantId },
//     });
//     return new Map(locations.map((l) => [l.id, l]));
//   }

//   // FIXED - was missing deletedAt: null, unlike every other lookup
//   // in this file. A soft-deleted customer (resetCard() sets deletedAt
//   // when a card is reset) still matched here and reported
//   // "exists: true", making the app show the password screen instead
//   // of "number not registered". Genuinely works correctly for the
//   // multi-card-per-number case too: this filters per CUSTOMER
//   // record, not per phone number - so if a phone has 3 profiles and
//   // only 1 gets reset, the other 2 (still deletedAt: null) are
//   // genuinely found here and login proceeds normally. Only when
//   // EVERY profile under a phone is reset does this correctly report
//   // "doesn't exist".
//   async checkPhoneStatus(tenantId: string, phone: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone, deletedAt: null },
//       attributes: ["id", "passwordHash"],
//     });
//     if (profiles.length === 0) {
//       return { exists: false, hasPassword: false };
//     }
//     const hasPassword = profiles.some((c) => !!c.passwordHash);
//     return { exists: true, hasPassword };
//   }

//   // Sends the OTP via WhatsApp. appHash is kept in the signature (so
//   // the controller/frontend contract doesn't need to change) but is
//   // genuinely unused now - it was only ever for Android's SMS
//   // Retriever autofill, which has no WhatsApp equivalent under the
//   // "Copy code" delivery method approved for the customer_login_otp
//   // template. The customer copies the code from the WhatsApp message
//   // manually.
//   async requestOtp(tenantId: string, phone: string, appHash?: string) {
//     // FIXED - same deletedAt bug as checkPhoneStatus(), same fix,
//     // same multi-card reasoning: counts only NON-deleted profiles, so
//     // a phone with any remaining active profile can still request an
//     // OTP even if one of its other cards was reset.
//     const exists = await Customer.count({
//       where: { tenantId, phone, deletedAt: null },
//     });
//     if (exists === 0) {
//       throw new NotFoundError(
//         "No account found for this number. Please visit a GameOn store to get a card.",
//       );
//     }

//     const { code } = await otpStore.create(tenantId, phone);
//     if (OTP_DELIVERY_BYPASSED) {
//       // eslint-disable-next-line no-console
//       console.log(`[customer-otp] ${phone} → ${code}`);
//       return { devCode: code };
//     }
//     await whatsappService.sendOtp(phone, code);
//     return { devCode: null };
//   }

//   async verifyOtp(tenantId: string, phone: string, code: string) {
//     const result = await otpStore.verify(tenantId, phone, code);

//     if (result.lockedOut) {
//       throw new ForbiddenError(
//         "Too many incorrect attempts - request a new code",
//       );
//     }
//     if (!result.valid) {
//       throw new BadRequestError("Incorrect or expired code");
//     }

//     const profiles = await Customer.findAll({
//       where: { tenantId, phone, deletedAt: null },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });

//     if (profiles.length === 0) {
//       return { exists: false, token: null, profiles: [] };
//     }

//     const token = jwt.sign(
//       { tenantId, phone, purpose: "set_password" },
//       CUSTOMER_JWT_SECRET,
//       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
//     );

//     const locationMap = await this.hydrateLocations(tenantId, profiles);

//     return {
//       exists: true,
//       token,
//       profiles: profiles.map((c) =>
//         this.toProfileSummary(c, locationMap.get(c.locationId)),
//       ),
//     };
//   }

//   async setInitialPassword(
//     tenantId: string,
//     customerId: string,
//     token: string,
//     newPassword: string,
//   ) {
//     if (newPassword.length < 8) {
//       throw new BadRequestError("Password must be at least 8 characters");
//     }

//     let payload: any;
//     try {
//       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
//     } catch {
//       throw new UnauthorizedError(
//         "Verification expired - verify your number again",
//       );
//     }
//     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
//       throw new UnauthorizedError("Invalid verification token");
//     }

//     const customer = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!customer) throw new NotFoundError("Customer not found");
//     if (customer.phone !== payload.phone) {
//       throw new ForbiddenError(
//         "This token doesn't match this profile's phone number",
//       );
//     }

//     const passwordHash = await bcrypt.hash(newPassword, 10);
//     await customer.update({ passwordHash });

//     return { success: true };
//   }

//   async login(tenantId: string, phone: string, password: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone, deletedAt: null },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });

//     if (profiles.length === 0) {
//       throw new UnauthorizedError("Incorrect phone number or password");
//     }

//     let matched = false;
//     for (const c of profiles) {
//       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
//         matched = true;
//         break;
//       }
//     }
//     if (!matched) {
//       throw new UnauthorizedError("Incorrect phone number or password");
//     }

//     const sessionToken = jwt.sign(
//       { tenantId, phone, purpose: "customer_session" },
//       CUSTOMER_JWT_SECRET,
//       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
//     );

//     const locationMap = await this.hydrateLocations(tenantId, profiles);

//     return {
//       token: sessionToken,
//       profiles: profiles.map((c) =>
//         this.toProfileSummary(c, locationMap.get(c.locationId)),
//       ),
//     };
//   }

//   private verifyOtpToken(tenantId: string, token: string) {
//     let payload: any;
//     try {
//       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
//     } catch {
//       throw new UnauthorizedError(
//         "Verification expired - verify your number again",
//       );
//     }
//     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
//       throw new UnauthorizedError("Invalid verification token");
//     }
//     return payload as { tenantId: string; phone: string };
//   }

//   async loginWithOtp(tenantId: string, customerId: string, token: string) {
//     const payload = this.verifyOtpToken(tenantId, token);

//     const clicked = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!clicked) throw new NotFoundError("Customer not found");
//     if (clicked.deletedAt) throw new NotFoundError("Customer not found");
//     if (clicked.phone !== payload.phone) {
//       throw new ForbiddenError(
//         "This token doesn't match this profile's phone number",
//       );
//     }

//     const profiles = await Customer.findAll({
//       where: { tenantId, phone: payload.phone, deletedAt: null },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });

//     const sessionToken = jwt.sign(
//       { tenantId, phone: payload.phone, purpose: "customer_session" },
//       CUSTOMER_JWT_SECRET,
//       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
//     );

//     const locationMap = await this.hydrateLocations(tenantId, profiles);

//     return {
//       token: sessionToken,
//       profiles: profiles.map((c) =>
//         this.toProfileSummary(c, locationMap.get(c.locationId)),
//       ),
//     };
//   }

//   async getMyProfiles(tenantId: string, phone: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone, deletedAt: null },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });
//     const locationMap = await this.hydrateLocations(tenantId, profiles);
//     return profiles.map((c) =>
//       this.toProfileSummary(c, locationMap.get(c.locationId)),
//     );
//   }

//   // async getBranches(tenantId: string) {
//   //   const locations = await Location.findAll({
//   //     where: {
//   //       tenantId,
//   //       [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
//   //     },
//   //     order: [["name", "ASC"]],
//   //   });
//   //   return locations.map((l) => ({
//   //     id: l.id,
//   //     name: l.name,
//   //     city: l.city,
//   //     address: l.address,
//   //     phone: l.phone,
//   //     imageUrl: l.imageUrl,
//   //     lat: l.latitude ? Number(l.latitude) : null,
//   //     lng: l.longitude ? Number(l.longitude) : null,
//   //     status: l.marketingStatus,
//   //     openingDate: l.openingDate,
//   //   }));
//   // }

//   async getBranches(tenantId: string) {
//     const locations = await Location.findAll({
//       where: {
//         tenantId,
//         // NEW - super admin can hide a branch from the customer app.
//         showInCustomerApp: true,
//         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
//       },
//       order: [["name", "ASC"]],
//     });
//     return locations.map((l) => ({
//       id: l.id,
//       name: l.name,
//       city: l.city,
//       address: l.address,
//       phone: l.phone,
//       imageUrl: l.imageUrl,
//       lat: l.latitude ? Number(l.latitude) : null,
//       lng: l.longitude ? Number(l.longitude) : null,
//       status: l.marketingStatus,
//       openingDate: l.openingDate,
//       // FIXED - the actual bug behind "OPEN NOW" never updating. This
//       // customer-facing serializer was built before openingTime/
//       // closingTime existed on Location, so it genuinely never
//       // included them - no matter what gets set in the POS admin
//       // panel, the customer app's useBranches() was always receiving
//       // undefined for both fields, which the live-status hook
//       // correctly treats as "no hours configured" and falls back to
//       // always-open.
//       openingTime: l.openingTime,
//       closingTime: l.closingTime,
//       // NEW - the single-recharge amount that makes a customer VIP at this
//       // branch, so the app can show "Recharge Rs X to become VIP".
//       vipThreshold: Number(l.vipThreshold ?? 10000),
//     }));
//   }
//   async getBranchPackages(
//     tenantId: string,
//     locationId: string,
//     phone?: string,
//   ) {
//     // NEW - a branch hidden from the customer app is not browsable: other
//     // customers get an empty list. Customers who BELONG to that branch (a
//     // profile homed there, or a card issued there) still get its packages so
//     // their own recharge screen keeps working.
//     const branch = await Location.findOne({
//       where: { id: locationId, tenantId },
//       attributes: ["id", "showInCustomerApp", "vipThreshold"],
//     });
//     if (!branch) return [];
//     if (branch.showInCustomerApp === false) {
//       if (!phone) return [];
//       const mine = await Customer.findAll({
//         where: { tenantId, phone, deletedAt: null },
//         attributes: ["id", "locationId"],
//       });
//       let belongs = mine.some((c) => c.locationId === locationId);
//       if (!belongs && mine.length > 0) {
//         const issuedHere = await Card.count({
//           where: {
//             tenantId,
//             customerId: mine.map((c) => c.id),
//             issuedLocationId: locationId,
//           },
//         });
//         belongs = issuedHere > 0;
//       }
//       if (!belongs) return [];
//     }
//     const packages = await Package.findAll({
//       // NEW - showInCustomerApp: super admin can hide a package from the app.
//       where: {
//         tenantId,
//         locationId,
//         status: "active",
//         showInCustomerApp: true,
//       },
//       order: [
//         ["displayOrder", "ASC"],
//         ["basePrice", "ASC"],
//       ],
//     });
//     // NEW - same rule the server uses to make someone VIP: a single recharge
//     // of at least the branch's VIP threshold. Computed here (one source of
//     // truth) so the app can colour those packages as VIP.
//     const vipThreshold = Number(branch.vipThreshold ?? 10000);
//     return packages.map((p) => ({
//       id: p.id,
//       name: p.name,
//       type: p.type,
//       description: p.description,
//       imageUrl: p.imageUrl,
//       pricingType: p.pricingType,
//       basePrice: Number(p.basePrice),
//       bonusValue: Number(p.bonusValue),
//       guestCount: p.guestCount,
//       minGuests: p.minGuests,
//       maxGuests: p.maxGuests,
//       validityDays: p.validityDays,
//       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
//       validityHours: p.validityHours,
//       inclusions: p.inclusions ?? [],
//       terms: p.terms ?? [],
//       highlightTag: p.highlightTag,
//       grantsVip:
//         (p.type === "recharge_bonus" || p.type === "vip") &&
//         Number(p.basePrice) >= vipThreshold,
//     }));
//   }

//   async requestBooking(
//     tenantId: string,
//     phone: string,
//     customerId: string,
//     data: RequestBookingDTO,
//   ) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone, deletedAt: null },
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }
//     // NEW - a branch / package hidden from the customer app cannot be
//     // booked from it (staff-created bookings are untouched).
//     const bookedBranch = await Location.findOne({
//       where: { id: data.locationId, tenantId },
//       attributes: ["id", "showInCustomerApp"],
//     });
//     if (bookedBranch && bookedBranch.showInCustomerApp === false) {
//       throw new NotFoundError("Branch not found");
//     }
//     if (data.packageId) {
//       const bookedPkg = await Package.findOne({
//         where: { id: data.packageId, tenantId },
//         attributes: ["id", "showInCustomerApp"],
//       });
//       if (bookedPkg && bookedPkg.showInCustomerApp === false) {
//         throw new NotFoundError("Package not found");
//       }
//     }
//     return bookingService.requestBooking({ tenantId, customerId }, data);
//   }

//   async getMyBookings(tenantId: string, phone: string, customerId: string) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone },
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }
//     return bookingService.getMyBookings({ tenantId, customerId: customer.id });
//   }

//   async getMyTransactions(
//     tenantId: string,
//     phone: string,
//     customerId: string,
//     limit = 30,
//   ) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone },
//       include: [Card],
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }

//     const card = pickDisplayCard<Card>((customer as any).Cards);
//     if (!card) return [];

//     const chain: { cardId: string; assignedAt: Date | null }[] = [];
//     let current: any = card;
//     let hops = 0;
//     while (current && hops < 20) {
//       chain.push({ cardId: current.id, assignedAt: current.assignedAt });
//       if (!current.previousCardId) break;
//       current = await Card.findOne({
//         where: { id: current.previousCardId, tenantId },
//       });
//       hops++;
//     }

//     const txsPerCard = await Promise.all(
//       chain.map(async ({ cardId, assignedAt }) => {
//         const cardTxs = await WalletTransaction.findAll({
//           where: {
//             tenantId,
//             cardId,
//             isReversed: false,
//             ...(assignedAt ? { createdAt: { [Op.gte]: assignedAt } } : {}),
//           },
//         });
//         return cardTxs;
//       }),
//     );
//     const transactions = txsPerCard
//       .flat()
//       .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
//       .slice(0, limit);

//     const locationIds = [...new Set(transactions.map((t) => t.locationId))];
//     const locations =
//       locationIds.length > 0
//         ? await Location.findAll({ where: { id: locationIds, tenantId } })
//         : [];
//     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

//     const deviceIds = [
//       ...new Set(transactions.map((t) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices =
//       deviceIds.length > 0
//         ? await Device.findAll({
//             where: { id: deviceIds, tenantId },
//             attributes: ["id", "name", "machineNo"],
//           })
//         : [];
//     const deviceById = new Map(devices.map((d) => [d.id, d]));

//     return transactions.map((t) => {
//       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
//       return {
//         id: t.id,
//         type: t.type,
//         amountMain: Number(t.amountMain),
//         amountBonus: Number(t.amountBonus),
//         amountTickets: t.amountTickets,
//         finalAmount: Number(t.finalAmount),
//         paymentMode: t.paymentMode,
//         receiptNumber: t.receiptNumber,
//         branchName: locationMap.get(t.locationId) ?? null,
//         deviceName: device?.name ?? null,
//         machineNo: device?.machineNo ?? null,
//         source: t.cashierId === null ? "online" : "store",
//         createdAt: t.createdAt,
//       };
//     });
//   }

//   async getMyTransactionById(
//     tenantId: string,
//     phone: string,
//     transactionId: string,
//   ) {
//     const transaction = await WalletTransaction.findOne({
//       where: { id: transactionId, tenantId, isReversed: false },
//     });
//     if (!transaction) {
//       throw new NotFoundError("Transaction not found");
//     }

//     const profiles = await Customer.findAll({
//       where: { tenantId, phone },
//       include: [Card],
//     });
//     const ownedCardIds = new Set(
//       profiles.flatMap((c) =>
//         ((c as any).Cards ?? []).map((card: any) => card.id),
//       ),
//     );
//     if (!ownedCardIds.has(transaction.cardId)) {
//       throw new NotFoundError("Transaction not found");
//     }

//     const [card, location] = await Promise.all([
//       Card.findOne({ where: { id: transaction.cardId, tenantId } }),
//       Location.findOne({ where: { id: transaction.locationId, tenantId } }),
//     ]);

//     if (card?.assignedAt && new Date(transaction.createdAt) < card.assignedAt) {
//       throw new NotFoundError("Transaction not found");
//     }

//     const paymentOrder = await PaymentOrder.findOne({
//       where: { tenantId, walletTransactionId: transaction.id },
//     });

//     const device = transaction.deviceId
//       ? await Device.findOne({
//           where: { id: transaction.deviceId, tenantId },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : null;

//     return {
//       source: transaction.cashierId === null ? "online" : "store",
//       gatewayReference: paymentOrder?.gatewayTransactionId ?? null,
//       id: transaction.id,
//       type: transaction.type,
//       amountMain: Number(transaction.amountMain),
//       amountBonus: Number(transaction.amountBonus),
//       amountTickets: transaction.amountTickets,
//       finalAmount: Number(transaction.finalAmount),
//       paymentMode: transaction.paymentMode,
//       receiptNumber: transaction.receiptNumber,
//       branchName: location?.name ?? null,
//       cardNumber: card?.rfidUid ?? null,
//       deviceName: device?.name ?? null,
//       machineNo: device?.machineNo ?? null,
//       balanceAfterMain: Number(transaction.balanceAfterMain),
//       balanceAfterBonus: Number(transaction.balanceAfterBonus),
//       createdAt: transaction.createdAt,
//     };
//   }

//   async updatePushToken(
//     tenantId: string,
//     phone: string,
//     customerId: string,
//     pushToken: string,
//   ) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone },
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }
//     await customer.update({ pushToken });
//     return { success: true };
//   }
//   async clearPushToken(tenantId: string, phone: string, customerId: string) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone },
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }
//     await customer.update({ pushToken: null });
//     return { success: true };
//   }
//   async getAnnouncements(tenantId: string, locationId: string) {
//     return announcementService.getActiveForCustomer(tenantId, locationId);
//   }

//   async getPromoSlides(tenantId: string, locationId: string) {
//     return promoSlideService.getActiveForCustomer(tenantId, locationId);
//   }
// }

// export default new CustomerAuthService();

// import jwt from "jsonwebtoken";
// import bcrypt from "bcryptjs";
// import { Op } from "sequelize";
// import otpStore from "./otpStore.service";
// import customerRepository from "../repositories/customer.repository";
// import Customer from "../db/models/customer";
// import Card from "../db/models/card";
// import Location from "../db/models/location";
// import Package from "../db/models/package";
// import WalletTransaction from "../db/models/walletTransaction";
// import PaymentOrder from "../db/models/paymentOrder";
// import Device from "../db/models/device";
// import bookingService from "./booking.service";
// import { RequestBookingDTO } from "../dto/booking.dto";
// import announcementService from "./announcement.service";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";
// import promoSlideService from "./promoSlide.service";
// // Direct Meta WhatsApp Cloud API - replaces Twilio SMS for customer
// // OTP delivery.
// import whatsappService from "./whatsapp.service";
// import { pickDisplayCard } from "../utils/customerCard.util";

// const OTP_VERIFIED_TOKEN_MINUTES = 10;
// const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// const CUSTOMER_SESSION_DAYS = 30;
// const OTP_DELIVERY_BYPASSED = process.env.OTP_DELIVERY_BYPASSED === "true";

// class CustomerAuthService {
//   private toProfileSummary(customer: any, location?: Location | null) {
//     // Same rule payment.service uses to pick the card a recharge is credited
//     // to, so the card/balance shown here is always the one that gets topped up.
//     const card = pickDisplayCard<Card>(customer.Cards);
//     return {
//       id: customer.id,
//       name: customer.name,
//       phone: customer.phone,
//       email: customer.email,
//       dob: customer.dob,
//       isVip: customer.isVip,
//       hasPassword: !!customer.passwordHash,
//       homeBranchId: customer.locationId,
//       homeBranchName: location?.name ?? null,
//       cardId: card?.id ?? null,
//       cardNumber: card?.rfidUid ?? null,
//       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
//       mainBalance: card ? Number(card.mainBalance) : 0,
//       bonusBalance: card ? Number(card.bonusBalance) : 0,
//       tickets: card ? Number(card.ticketBalance) : 0,
//       cardStatus: card?.status ?? null,
//       cardExpiryDate: card?.expireDate ?? null,
//     };
//   }

//   private async hydrateLocations(tenantId: string, customers: Customer[]) {
//     const locationIds = [...new Set(customers.map((c) => c.locationId))];
//     if (locationIds.length === 0) return new Map<string, Location>();
//     const locations = await Location.findAll({
//       where: { id: locationIds, tenantId },
//     });
//     return new Map(locations.map((l) => [l.id, l]));
//   }

//   // FIXED - was missing deletedAt: null, unlike every other lookup
//   // in this file. A soft-deleted customer (resetCard() sets deletedAt
//   // when a card is reset) still matched here and reported
//   // "exists: true", making the app show the password screen instead
//   // of "number not registered". Genuinely works correctly for the
//   // multi-card-per-number case too: this filters per CUSTOMER
//   // record, not per phone number - so if a phone has 3 profiles and
//   // only 1 gets reset, the other 2 (still deletedAt: null) are
//   // genuinely found here and login proceeds normally. Only when
//   // EVERY profile under a phone is reset does this correctly report
//   // "doesn't exist".
//   async checkPhoneStatus(tenantId: string, phone: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone, deletedAt: null },
//       attributes: ["id", "passwordHash"],
//     });
//     if (profiles.length === 0) {
//       return { exists: false, hasPassword: false };
//     }
//     const hasPassword = profiles.some((c) => !!c.passwordHash);
//     return { exists: true, hasPassword };
//   }

//   // Sends the OTP via WhatsApp. appHash is kept in the signature (so
//   // the controller/frontend contract doesn't need to change) but is
//   // genuinely unused now - it was only ever for Android's SMS
//   // Retriever autofill, which has no WhatsApp equivalent under the
//   // "Copy code" delivery method approved for the customer_login_otp
//   // template. The customer copies the code from the WhatsApp message
//   // manually.
//   async requestOtp(tenantId: string, phone: string, appHash?: string) {
//     // FIXED - same deletedAt bug as checkPhoneStatus(), same fix,
//     // same multi-card reasoning: counts only NON-deleted profiles, so
//     // a phone with any remaining active profile can still request an
//     // OTP even if one of its other cards was reset.
//     const exists = await Customer.count({
//       where: { tenantId, phone, deletedAt: null },
//     });
//     if (exists === 0) {
//       throw new NotFoundError(
//         "No account found for this number. Please visit a GameOn store to get a card.",
//       );
//     }

//     const { code } = await otpStore.create(tenantId, phone);
//     if (OTP_DELIVERY_BYPASSED) {
//       // eslint-disable-next-line no-console
//       console.log(`[customer-otp] ${phone} → ${code}`);
//       return { devCode: code };
//     }
//     await whatsappService.sendOtp(phone, code);
//     return { devCode: null };
//   }

//   async verifyOtp(tenantId: string, phone: string, code: string) {
//     const result = await otpStore.verify(tenantId, phone, code);

//     if (result.lockedOut) {
//       throw new ForbiddenError(
//         "Too many incorrect attempts - request a new code",
//       );
//     }
//     if (!result.valid) {
//       throw new BadRequestError("Incorrect or expired code");
//     }

//     const profiles = await Customer.findAll({
//       where: { tenantId, phone, deletedAt: null },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });

//     if (profiles.length === 0) {
//       return { exists: false, token: null, profiles: [] };
//     }

//     const token = jwt.sign(
//       { tenantId, phone, purpose: "set_password" },
//       CUSTOMER_JWT_SECRET,
//       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
//     );

//     const locationMap = await this.hydrateLocations(tenantId, profiles);

//     return {
//       exists: true,
//       token,
//       profiles: profiles.map((c) =>
//         this.toProfileSummary(c, locationMap.get(c.locationId)),
//       ),
//     };
//   }

//   async setInitialPassword(
//     tenantId: string,
//     customerId: string,
//     token: string,
//     newPassword: string,
//   ) {
//     if (newPassword.length < 8) {
//       throw new BadRequestError("Password must be at least 8 characters");
//     }

//     let payload: any;
//     try {
//       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
//     } catch {
//       throw new UnauthorizedError(
//         "Verification expired - verify your number again",
//       );
//     }
//     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
//       throw new UnauthorizedError("Invalid verification token");
//     }

//     const customer = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!customer) throw new NotFoundError("Customer not found");
//     if (customer.phone !== payload.phone) {
//       throw new ForbiddenError(
//         "This token doesn't match this profile's phone number",
//       );
//     }

//     const passwordHash = await bcrypt.hash(newPassword, 10);
//     await customer.update({ passwordHash });

//     return { success: true };
//   }

//   async login(tenantId: string, phone: string, password: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone, deletedAt: null },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });

//     if (profiles.length === 0) {
//       throw new UnauthorizedError("Incorrect phone number or password");
//     }

//     let matched = false;
//     for (const c of profiles) {
//       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
//         matched = true;
//         break;
//       }
//     }
//     if (!matched) {
//       throw new UnauthorizedError("Incorrect phone number or password");
//     }

//     const sessionToken = jwt.sign(
//       { tenantId, phone, purpose: "customer_session" },
//       CUSTOMER_JWT_SECRET,
//       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
//     );

//     const locationMap = await this.hydrateLocations(tenantId, profiles);

//     return {
//       token: sessionToken,
//       profiles: profiles.map((c) =>
//         this.toProfileSummary(c, locationMap.get(c.locationId)),
//       ),
//     };
//   }

//   private verifyOtpToken(tenantId: string, token: string) {
//     let payload: any;
//     try {
//       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
//     } catch {
//       throw new UnauthorizedError(
//         "Verification expired - verify your number again",
//       );
//     }
//     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
//       throw new UnauthorizedError("Invalid verification token");
//     }
//     return payload as { tenantId: string; phone: string };
//   }

//   async loginWithOtp(tenantId: string, customerId: string, token: string) {
//     const payload = this.verifyOtpToken(tenantId, token);

//     const clicked = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!clicked) throw new NotFoundError("Customer not found");
//     if (clicked.deletedAt) throw new NotFoundError("Customer not found");
//     if (clicked.phone !== payload.phone) {
//       throw new ForbiddenError(
//         "This token doesn't match this profile's phone number",
//       );
//     }

//     const profiles = await Customer.findAll({
//       where: { tenantId, phone: payload.phone, deletedAt: null },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });

//     const sessionToken = jwt.sign(
//       { tenantId, phone: payload.phone, purpose: "customer_session" },
//       CUSTOMER_JWT_SECRET,
//       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
//     );

//     const locationMap = await this.hydrateLocations(tenantId, profiles);

//     return {
//       token: sessionToken,
//       profiles: profiles.map((c) =>
//         this.toProfileSummary(c, locationMap.get(c.locationId)),
//       ),
//     };
//   }

//   async getMyProfiles(tenantId: string, phone: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone, deletedAt: null },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });
//     const locationMap = await this.hydrateLocations(tenantId, profiles);
//     return profiles.map((c) =>
//       this.toProfileSummary(c, locationMap.get(c.locationId)),
//     );
//   }

//   // async getBranches(tenantId: string) {
//   //   const locations = await Location.findAll({
//   //     where: {
//   //       tenantId,
//   //       [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
//   //     },
//   //     order: [["name", "ASC"]],
//   //   });
//   //   return locations.map((l) => ({
//   //     id: l.id,
//   //     name: l.name,
//   //     city: l.city,
//   //     address: l.address,
//   //     phone: l.phone,
//   //     imageUrl: l.imageUrl,
//   //     lat: l.latitude ? Number(l.latitude) : null,
//   //     lng: l.longitude ? Number(l.longitude) : null,
//   //     status: l.marketingStatus,
//   //     openingDate: l.openingDate,
//   //   }));
//   // }

//   async getBranches(tenantId: string) {
//     const locations = await Location.findAll({
//       where: {
//         tenantId,
//         // NEW - super admin can hide a branch from the customer app.
//         showInCustomerApp: true,
//         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
//       },
//       order: [["name", "ASC"]],
//     });
//     return locations.map((l) => ({
//       id: l.id,
//       name: l.name,
//       city: l.city,
//       address: l.address,
//       phone: l.phone,
//       imageUrl: l.imageUrl,
//       lat: l.latitude ? Number(l.latitude) : null,
//       lng: l.longitude ? Number(l.longitude) : null,
//       status: l.marketingStatus,
//       openingDate: l.openingDate,
//       // FIXED - the actual bug behind "OPEN NOW" never updating. This
//       // customer-facing serializer was built before openingTime/
//       // closingTime existed on Location, so it genuinely never
//       // included them - no matter what gets set in the POS admin
//       // panel, the customer app's useBranches() was always receiving
//       // undefined for both fields, which the live-status hook
//       // correctly treats as "no hours configured" and falls back to
//       // always-open.
//       openingTime: l.openingTime,
//       closingTime: l.closingTime,
//     }));
//   }
//   async getBranchPackages(
//     tenantId: string,
//     locationId: string,
//     phone?: string,
//   ) {
//     // NEW - a branch hidden from the customer app is not browsable: other
//     // customers get an empty list. Customers who BELONG to that branch (a
//     // profile homed there, or a card issued there) still get its packages so
//     // their own recharge screen keeps working.
//     const branch = await Location.findOne({
//       where: { id: locationId, tenantId },
//       attributes: ["id", "showInCustomerApp"],
//     });
//     if (!branch) return [];
//     if (branch.showInCustomerApp === false) {
//       if (!phone) return [];
//       const mine = await Customer.findAll({
//         where: { tenantId, phone, deletedAt: null },
//         attributes: ["id", "locationId"],
//       });
//       let belongs = mine.some((c) => c.locationId === locationId);
//       if (!belongs && mine.length > 0) {
//         const issuedHere = await Card.count({
//           where: {
//             tenantId,
//             customerId: mine.map((c) => c.id),
//             issuedLocationId: locationId,
//           },
//         });
//         belongs = issuedHere > 0;
//       }
//       if (!belongs) return [];
//     }
//     const packages = await Package.findAll({
//       // NEW - showInCustomerApp: super admin can hide a package from the app.
//       where: {
//         tenantId,
//         locationId,
//         status: "active",
//         showInCustomerApp: true,
//       },
//       order: [
//         ["displayOrder", "ASC"],
//         ["basePrice", "ASC"],
//       ],
//     });
//     return packages.map((p) => ({
//       id: p.id,
//       name: p.name,
//       type: p.type,
//       description: p.description,
//       imageUrl: p.imageUrl,
//       pricingType: p.pricingType,
//       basePrice: Number(p.basePrice),
//       bonusValue: Number(p.bonusValue),
//       guestCount: p.guestCount,
//       minGuests: p.minGuests,
//       maxGuests: p.maxGuests,
//       validityDays: p.validityDays,
//       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
//       validityHours: p.validityHours,
//       inclusions: p.inclusions ?? [],
//       terms: p.terms ?? [],
//       highlightTag: p.highlightTag,
//     }));
//   }

//   async requestBooking(
//     tenantId: string,
//     phone: string,
//     customerId: string,
//     data: RequestBookingDTO,
//   ) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone, deletedAt: null },
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }
//     // NEW - a branch / package hidden from the customer app cannot be
//     // booked from it (staff-created bookings are untouched).
//     const bookedBranch = await Location.findOne({
//       where: { id: data.locationId, tenantId },
//       attributes: ["id", "showInCustomerApp"],
//     });
//     if (bookedBranch && bookedBranch.showInCustomerApp === false) {
//       throw new NotFoundError("Branch not found");
//     }
//     if (data.packageId) {
//       const bookedPkg = await Package.findOne({
//         where: { id: data.packageId, tenantId },
//         attributes: ["id", "showInCustomerApp"],
//       });
//       if (bookedPkg && bookedPkg.showInCustomerApp === false) {
//         throw new NotFoundError("Package not found");
//       }
//     }
//     return bookingService.requestBooking({ tenantId, customerId }, data);
//   }

//   async getMyBookings(tenantId: string, phone: string, customerId: string) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone },
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }
//     return bookingService.getMyBookings({ tenantId, customerId: customer.id });
//   }

//   async getMyTransactions(
//     tenantId: string,
//     phone: string,
//     customerId: string,
//     limit = 30,
//   ) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone },
//       include: [Card],
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }

//     const card = pickDisplayCard<Card>((customer as any).Cards);
//     if (!card) return [];

//     const chain: { cardId: string; assignedAt: Date | null }[] = [];
//     let current: any = card;
//     let hops = 0;
//     while (current && hops < 20) {
//       chain.push({ cardId: current.id, assignedAt: current.assignedAt });
//       if (!current.previousCardId) break;
//       current = await Card.findOne({
//         where: { id: current.previousCardId, tenantId },
//       });
//       hops++;
//     }

//     const txsPerCard = await Promise.all(
//       chain.map(async ({ cardId, assignedAt }) => {
//         const cardTxs = await WalletTransaction.findAll({
//           where: {
//             tenantId,
//             cardId,
//             isReversed: false,
//             ...(assignedAt ? { createdAt: { [Op.gte]: assignedAt } } : {}),
//           },
//         });
//         return cardTxs;
//       }),
//     );
//     const transactions = txsPerCard
//       .flat()
//       .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
//       .slice(0, limit);

//     const locationIds = [...new Set(transactions.map((t) => t.locationId))];
//     const locations =
//       locationIds.length > 0
//         ? await Location.findAll({ where: { id: locationIds, tenantId } })
//         : [];
//     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

//     const deviceIds = [
//       ...new Set(transactions.map((t) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices =
//       deviceIds.length > 0
//         ? await Device.findAll({
//             where: { id: deviceIds, tenantId },
//             attributes: ["id", "name", "machineNo"],
//           })
//         : [];
//     const deviceById = new Map(devices.map((d) => [d.id, d]));

//     return transactions.map((t) => {
//       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
//       return {
//         id: t.id,
//         type: t.type,
//         amountMain: Number(t.amountMain),
//         amountBonus: Number(t.amountBonus),
//         amountTickets: t.amountTickets,
//         finalAmount: Number(t.finalAmount),
//         paymentMode: t.paymentMode,
//         receiptNumber: t.receiptNumber,
//         branchName: locationMap.get(t.locationId) ?? null,
//         deviceName: device?.name ?? null,
//         machineNo: device?.machineNo ?? null,
//         source: t.cashierId === null ? "online" : "store",
//         createdAt: t.createdAt,
//       };
//     });
//   }

//   async getMyTransactionById(
//     tenantId: string,
//     phone: string,
//     transactionId: string,
//   ) {
//     const transaction = await WalletTransaction.findOne({
//       where: { id: transactionId, tenantId, isReversed: false },
//     });
//     if (!transaction) {
//       throw new NotFoundError("Transaction not found");
//     }

//     const profiles = await Customer.findAll({
//       where: { tenantId, phone },
//       include: [Card],
//     });
//     const ownedCardIds = new Set(
//       profiles.flatMap((c) =>
//         ((c as any).Cards ?? []).map((card: any) => card.id),
//       ),
//     );
//     if (!ownedCardIds.has(transaction.cardId)) {
//       throw new NotFoundError("Transaction not found");
//     }

//     const [card, location] = await Promise.all([
//       Card.findOne({ where: { id: transaction.cardId, tenantId } }),
//       Location.findOne({ where: { id: transaction.locationId, tenantId } }),
//     ]);

//     if (card?.assignedAt && new Date(transaction.createdAt) < card.assignedAt) {
//       throw new NotFoundError("Transaction not found");
//     }

//     const paymentOrder = await PaymentOrder.findOne({
//       where: { tenantId, walletTransactionId: transaction.id },
//     });

//     const device = transaction.deviceId
//       ? await Device.findOne({
//           where: { id: transaction.deviceId, tenantId },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : null;

//     return {
//       source: transaction.cashierId === null ? "online" : "store",
//       gatewayReference: paymentOrder?.gatewayTransactionId ?? null,
//       id: transaction.id,
//       type: transaction.type,
//       amountMain: Number(transaction.amountMain),
//       amountBonus: Number(transaction.amountBonus),
//       amountTickets: transaction.amountTickets,
//       finalAmount: Number(transaction.finalAmount),
//       paymentMode: transaction.paymentMode,
//       receiptNumber: transaction.receiptNumber,
//       branchName: location?.name ?? null,
//       cardNumber: card?.rfidUid ?? null,
//       deviceName: device?.name ?? null,
//       machineNo: device?.machineNo ?? null,
//       balanceAfterMain: Number(transaction.balanceAfterMain),
//       balanceAfterBonus: Number(transaction.balanceAfterBonus),
//       createdAt: transaction.createdAt,
//     };
//   }

//   async updatePushToken(
//     tenantId: string,
//     phone: string,
//     customerId: string,
//     pushToken: string,
//   ) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone },
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }
//     await customer.update({ pushToken });
//     return { success: true };
//   }
//   async clearPushToken(tenantId: string, phone: string, customerId: string) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId, phone },
//     });
//     if (!customer) {
//       throw new NotFoundError("Profile not found");
//     }
//     await customer.update({ pushToken: null });
//     return { success: true };
//   }
//   async getAnnouncements(tenantId: string, locationId: string) {
//     return announcementService.getActiveForCustomer(tenantId, locationId);
//   }

//   async getPromoSlides(tenantId: string, locationId: string) {
//     return promoSlideService.getActiveForCustomer(tenantId, locationId);
//   }
// }

// export default new CustomerAuthService();

import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import otpStore from "./otpStore.service";
import customerRepository from "../repositories/customer.repository";
import Customer from "../db/models/customer";
import Card from "../db/models/card";
import Location from "../db/models/location";
import Package from "../db/models/package";
import WalletTransaction from "../db/models/walletTransaction";
import PaymentOrder from "../db/models/paymentOrder";
import Device from "../db/models/device";
import bookingService from "./booking.service";
import { RequestBookingDTO } from "../dto/booking.dto";
import announcementService from "./announcement.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors/app.error";
import promoSlideService from "./promoSlide.service";
// Direct Meta WhatsApp Cloud API - replaces Twilio SMS for customer
// OTP delivery.
import whatsappService from "./whatsapp.service";
import { pickDisplayCard } from "../utils/customerCard.util";
import { passwordProblem } from "../utils/passwordRules";

const OTP_VERIFIED_TOKEN_MINUTES = 10;
const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
const CUSTOMER_SESSION_DAYS = 30;
const OTP_DELIVERY_BYPASSED = process.env.OTP_DELIVERY_BYPASSED === "true";

class CustomerAuthService {
  private toProfileSummary(customer: any, location?: Location | null) {
    // Same rule payment.service uses to pick the card a recharge is credited
    // to, so the card/balance shown here is always the one that gets topped up.
    const card = pickDisplayCard<Card>(customer.Cards);
    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      dob: customer.dob,
      isVip: customer.isVip,
      hasPassword: !!customer.passwordHash,
      homeBranchId: customer.locationId,
      homeBranchName: location?.name ?? null,
      cardId: card?.id ?? null,
      cardNumber: card?.rfidUid ?? null,
      balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
      mainBalance: card ? Number(card.mainBalance) : 0,
      bonusBalance: card ? Number(card.bonusBalance) : 0,
      tickets: card ? Number(card.ticketBalance) : 0,
      cardStatus: card?.status ?? null,
      cardExpiryDate: card?.expireDate ?? null,
    };
  }

  private async hydrateLocations(tenantId: string, customers: Customer[]) {
    const locationIds = [...new Set(customers.map((c) => c.locationId))];
    if (locationIds.length === 0) return new Map<string, Location>();
    const locations = await Location.findAll({
      where: { id: locationIds, tenantId },
    });
    return new Map(locations.map((l) => [l.id, l]));
  }

  // FIXED - was missing deletedAt: null, unlike every other lookup
  // in this file. A soft-deleted customer (resetCard() sets deletedAt
  // when a card is reset) still matched here and reported
  // "exists: true", making the app show the password screen instead
  // of "number not registered". Genuinely works correctly for the
  // multi-card-per-number case too: this filters per CUSTOMER
  // record, not per phone number - so if a phone has 3 profiles and
  // only 1 gets reset, the other 2 (still deletedAt: null) are
  // genuinely found here and login proceeds normally. Only when
  // EVERY profile under a phone is reset does this correctly report
  // "doesn't exist".
  async checkPhoneStatus(tenantId: string, phone: string) {
    const profiles = await Customer.findAll({
      where: { tenantId, phone, deletedAt: null },
      attributes: ["id", "passwordHash"],
    });
    if (profiles.length === 0) {
      return { exists: false, hasPassword: false };
    }
    const hasPassword = profiles.some((c) => !!c.passwordHash);
    return { exists: true, hasPassword };
  }

  // Sends the OTP via WhatsApp. appHash is kept in the signature (so
  // the controller/frontend contract doesn't need to change) but is
  // genuinely unused now - it was only ever for Android's SMS
  // Retriever autofill, which has no WhatsApp equivalent under the
  // "Copy code" delivery method approved for the customer_login_otp
  // template. The customer copies the code from the WhatsApp message
  // manually.
  async requestOtp(tenantId: string, phone: string, appHash?: string) {
    // FIXED - same deletedAt bug as checkPhoneStatus(), same fix,
    // same multi-card reasoning: counts only NON-deleted profiles, so
    // a phone with any remaining active profile can still request an
    // OTP even if one of its other cards was reset.
    const exists = await Customer.count({
      where: { tenantId, phone, deletedAt: null },
    });
    if (exists === 0) {
      throw new NotFoundError(
        "No account found for this number. Please visit a GameOn store to get a card.",
      );
    }

    const { code } = await otpStore.create(tenantId, phone);
    if (OTP_DELIVERY_BYPASSED) {
      // eslint-disable-next-line no-console
      console.log(`[customer-otp] ${phone} → ${code}`);
      return { devCode: code };
    }
    await whatsappService.sendOtp(phone, code);
    return { devCode: null };
  }

  async verifyOtp(tenantId: string, phone: string, code: string) {
    const result = await otpStore.verify(tenantId, phone, code);

    if (result.lockedOut) {
      throw new ForbiddenError(
        "Too many incorrect attempts - request a new code",
      );
    }
    if (!result.valid) {
      throw new BadRequestError("Incorrect or expired code");
    }

    const profiles = await Customer.findAll({
      where: { tenantId, phone, deletedAt: null },
      include: [Card],
      order: [["createdAt", "ASC"]],
    });

    if (profiles.length === 0) {
      return { exists: false, token: null, profiles: [] };
    }

    const token = jwt.sign(
      { tenantId, phone, purpose: "set_password" },
      CUSTOMER_JWT_SECRET,
      { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
    );

    const locationMap = await this.hydrateLocations(tenantId, profiles);

    return {
      exists: true,
      token,
      profiles: profiles.map((c) =>
        this.toProfileSummary(c, locationMap.get(c.locationId)),
      ),
    };
  }

  async setInitialPassword(
    tenantId: string,
    customerId: string,
    token: string,
    newPassword: string,
  ) {
    if (newPassword.length < 8) {
      throw new BadRequestError("Password must be at least 8 characters");
    }

    let payload: any;
    try {
      payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
    } catch {
      throw new UnauthorizedError(
        "Verification expired - verify your number again",
      );
    }
    if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
      throw new UnauthorizedError("Invalid verification token");
    }

    const customer = await customerRepository.findByIdForTenant(
      tenantId,
      customerId,
    );
    if (!customer) throw new NotFoundError("Customer not found");
    if (customer.phone !== payload.phone) {
      throw new ForbiddenError(
        "This token doesn't match this profile's phone number",
      );
    }

    // Same plain rules as staff: not a common password, not in a row, and
    // not the phone number or the customer's own name. Wallet money sits
    // behind this password.
    const problem = passwordProblem(newPassword, {
      loginId: customer.phone,
      name: customer.name,
      email: customer.email,
    });
    if (problem) throw new BadRequestError(problem);

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await customer.update({ passwordHash });

    return { success: true };
  }

  async login(tenantId: string, phone: string, password: string) {
    const profiles = await Customer.findAll({
      where: { tenantId, phone, deletedAt: null },
      include: [Card],
      order: [["createdAt", "ASC"]],
    });

    if (profiles.length === 0) {
      throw new UnauthorizedError("Incorrect phone number or password");
    }

    let matched = false;
    for (const c of profiles) {
      if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
        matched = true;
        break;
      }
    }
    if (!matched) {
      throw new UnauthorizedError("Incorrect phone number or password");
    }

    const sessionToken = jwt.sign(
      { tenantId, phone, purpose: "customer_session" },
      CUSTOMER_JWT_SECRET,
      { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
    );

    const locationMap = await this.hydrateLocations(tenantId, profiles);

    return {
      token: sessionToken,
      profiles: profiles.map((c) =>
        this.toProfileSummary(c, locationMap.get(c.locationId)),
      ),
    };
  }

  private verifyOtpToken(tenantId: string, token: string) {
    let payload: any;
    try {
      payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
    } catch {
      throw new UnauthorizedError(
        "Verification expired - verify your number again",
      );
    }
    if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
      throw new UnauthorizedError("Invalid verification token");
    }
    return payload as { tenantId: string; phone: string };
  }

  async loginWithOtp(tenantId: string, customerId: string, token: string) {
    const payload = this.verifyOtpToken(tenantId, token);

    const clicked = await customerRepository.findByIdForTenant(
      tenantId,
      customerId,
    );
    if (!clicked) throw new NotFoundError("Customer not found");
    if (clicked.deletedAt) throw new NotFoundError("Customer not found");
    if (clicked.phone !== payload.phone) {
      throw new ForbiddenError(
        "This token doesn't match this profile's phone number",
      );
    }

    const profiles = await Customer.findAll({
      where: { tenantId, phone: payload.phone, deletedAt: null },
      include: [Card],
      order: [["createdAt", "ASC"]],
    });

    const sessionToken = jwt.sign(
      { tenantId, phone: payload.phone, purpose: "customer_session" },
      CUSTOMER_JWT_SECRET,
      { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
    );

    const locationMap = await this.hydrateLocations(tenantId, profiles);

    return {
      token: sessionToken,
      profiles: profiles.map((c) =>
        this.toProfileSummary(c, locationMap.get(c.locationId)),
      ),
    };
  }

  async getMyProfiles(tenantId: string, phone: string) {
    const profiles = await Customer.findAll({
      where: { tenantId, phone, deletedAt: null },
      include: [Card],
      order: [["createdAt", "ASC"]],
    });
    const locationMap = await this.hydrateLocations(tenantId, profiles);
    return profiles.map((c) =>
      this.toProfileSummary(c, locationMap.get(c.locationId)),
    );
  }

  // async getBranches(tenantId: string) {
  //   const locations = await Location.findAll({
  //     where: {
  //       tenantId,
  //       [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
  //     },
  //     order: [["name", "ASC"]],
  //   });
  //   return locations.map((l) => ({
  //     id: l.id,
  //     name: l.name,
  //     city: l.city,
  //     address: l.address,
  //     phone: l.phone,
  //     imageUrl: l.imageUrl,
  //     lat: l.latitude ? Number(l.latitude) : null,
  //     lng: l.longitude ? Number(l.longitude) : null,
  //     status: l.marketingStatus,
  //     openingDate: l.openingDate,
  //   }));
  // }

  async getBranches(tenantId: string) {
    const locations = await Location.findAll({
      where: {
        tenantId,
        // NEW - super admin can hide a branch from the customer app.
        showInCustomerApp: true,
        [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
      },
      order: [["name", "ASC"]],
    });
    return locations.map((l) => ({
      id: l.id,
      name: l.name,
      city: l.city,
      address: l.address,
      phone: l.phone,
      imageUrl: l.imageUrl,
      lat: l.latitude ? Number(l.latitude) : null,
      lng: l.longitude ? Number(l.longitude) : null,
      status: l.marketingStatus,
      openingDate: l.openingDate,
      // FIXED - the actual bug behind "OPEN NOW" never updating. This
      // customer-facing serializer was built before openingTime/
      // closingTime existed on Location, so it genuinely never
      // included them - no matter what gets set in the POS admin
      // panel, the customer app's useBranches() was always receiving
      // undefined for both fields, which the live-status hook
      // correctly treats as "no hours configured" and falls back to
      // always-open.
      openingTime: l.openingTime,
      closingTime: l.closingTime,
      // NEW - the single-recharge amount that makes a customer VIP at this
      // branch, so the app can show "Recharge Rs X to become VIP".
      vipThreshold: Number(l.vipThreshold ?? 10000),
    }));
  }
  async getBranchPackages(
    tenantId: string,
    locationId: string,
    phone?: string,
  ) {
    // NEW - a branch hidden from the customer app is not browsable: other
    // customers get an empty list. Customers who BELONG to that branch (a
    // profile homed there, or a card issued there) still get its packages so
    // their own recharge screen keeps working.
    const branch = await Location.findOne({
      where: { id: locationId, tenantId },
      attributes: ["id", "showInCustomerApp", "vipThreshold"],
    });
    if (!branch) return [];
    if (branch.showInCustomerApp === false) {
      if (!phone) return [];
      const mine = await Customer.findAll({
        where: { tenantId, phone, deletedAt: null },
        attributes: ["id", "locationId"],
      });
      let belongs = mine.some((c) => c.locationId === locationId);
      if (!belongs && mine.length > 0) {
        const issuedHere = await Card.count({
          where: {
            tenantId,
            customerId: mine.map((c) => c.id),
            issuedLocationId: locationId,
          },
        });
        belongs = issuedHere > 0;
      }
      if (!belongs) return [];
    }
    const packages = await Package.findAll({
      // NEW - showInCustomerApp: super admin can hide a package from the app.
      where: {
        tenantId,
        locationId,
        status: "active",
        showInCustomerApp: true,
      },
      order: [
        ["displayOrder", "ASC"],
        ["basePrice", "ASC"],
      ],
    });
    // NEW - same rule the server uses to make someone VIP: a single recharge
    // of at least the branch's VIP threshold. Computed here (one source of
    // truth) so the app can colour those packages as VIP.
    const vipThreshold = Number(branch.vipThreshold ?? 10000);
    return packages.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      description: p.description,
      imageUrl: p.imageUrl,
      pricingType: p.pricingType,
      basePrice: Number(p.basePrice),
      bonusValue: Number(p.bonusValue),
      guestCount: p.guestCount,
      minGuests: p.minGuests,
      maxGuests: p.maxGuests,
      validityDays: p.validityDays,
      durationHours: p.durationHours != null ? Number(p.durationHours) : null,
      validityHours: p.validityHours,
      inclusions: p.inclusions ?? [],
      terms: p.terms ?? [],
      highlightTag: p.highlightTag,
      grantsVip:
        (p.type === "recharge_bonus" || p.type === "vip") &&
        Number(p.basePrice) >= vipThreshold,
    }));
  }

  async requestBooking(
    tenantId: string,
    phone: string,
    customerId: string,
    data: RequestBookingDTO,
  ) {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId, phone, deletedAt: null },
    });
    if (!customer) {
      throw new NotFoundError("Profile not found");
    }
    // NEW - a branch / package hidden from the customer app cannot be
    // booked from it (staff-created bookings are untouched).
    const bookedBranch = await Location.findOne({
      where: { id: data.locationId, tenantId },
      attributes: ["id", "showInCustomerApp"],
    });
    if (bookedBranch && bookedBranch.showInCustomerApp === false) {
      throw new NotFoundError("Branch not found");
    }
    if (data.packageId) {
      const bookedPkg = await Package.findOne({
        where: { id: data.packageId, tenantId },
        attributes: ["id", "showInCustomerApp"],
      });
      if (bookedPkg && bookedPkg.showInCustomerApp === false) {
        throw new NotFoundError("Package not found");
      }
    }
    return bookingService.requestBooking({ tenantId, customerId }, data);
  }

  async getMyBookings(tenantId: string, phone: string, customerId: string) {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId, phone },
    });
    if (!customer) {
      throw new NotFoundError("Profile not found");
    }
    return bookingService.getMyBookings({ tenantId, customerId: customer.id });
  }

  async getMyTransactions(
    tenantId: string,
    phone: string,
    customerId: string,
    limit = 30,
  ) {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId, phone },
      include: [Card],
    });
    if (!customer) {
      throw new NotFoundError("Profile not found");
    }

    const card = pickDisplayCard<Card>((customer as any).Cards);
    if (!card) return [];

    const chain: { cardId: string; assignedAt: Date | null }[] = [];
    let current: any = card;
    let hops = 0;
    while (current && hops < 20) {
      chain.push({ cardId: current.id, assignedAt: current.assignedAt });
      if (!current.previousCardId) break;
      current = await Card.findOne({
        where: { id: current.previousCardId, tenantId },
      });
      hops++;
    }

    const txsPerCard = await Promise.all(
      chain.map(async ({ cardId, assignedAt }) => {
        const cardTxs = await WalletTransaction.findAll({
          where: {
            tenantId,
            cardId,
            isReversed: false,
            ...(assignedAt ? { createdAt: { [Op.gte]: assignedAt } } : {}),
          },
        });
        return cardTxs;
      }),
    );
    const transactions = txsPerCard
      .flat()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);

    const locationIds = [...new Set(transactions.map((t) => t.locationId))];
    const locations =
      locationIds.length > 0
        ? await Location.findAll({ where: { id: locationIds, tenantId } })
        : [];
    const locationMap = new Map(locations.map((l) => [l.id, l.name]));

    const deviceIds = [
      ...new Set(transactions.map((t) => t.deviceId).filter(Boolean)),
    ] as string[];
    const devices =
      deviceIds.length > 0
        ? await Device.findAll({
            where: { id: deviceIds, tenantId },
            attributes: ["id", "name", "machineNo"],
          })
        : [];
    const deviceById = new Map(devices.map((d) => [d.id, d]));

    return transactions.map((t) => {
      const device = t.deviceId ? deviceById.get(t.deviceId) : null;
      return {
        id: t.id,
        type: t.type,
        amountMain: Number(t.amountMain),
        amountBonus: Number(t.amountBonus),
        amountTickets: t.amountTickets,
        finalAmount: Number(t.finalAmount),
        paymentMode: t.paymentMode,
        receiptNumber: t.receiptNumber,
        branchName: locationMap.get(t.locationId) ?? null,
        deviceName: device?.name ?? null,
        machineNo: device?.machineNo ?? null,
        source: t.cashierId === null ? "online" : "store",
        createdAt: t.createdAt,
      };
    });
  }

  async getMyTransactionById(
    tenantId: string,
    phone: string,
    transactionId: string,
  ) {
    const transaction = await WalletTransaction.findOne({
      where: { id: transactionId, tenantId, isReversed: false },
    });
    if (!transaction) {
      throw new NotFoundError("Transaction not found");
    }

    const profiles = await Customer.findAll({
      where: { tenantId, phone },
      include: [Card],
    });
    const ownedCardIds = new Set(
      profiles.flatMap((c) =>
        ((c as any).Cards ?? []).map((card: any) => card.id),
      ),
    );
    if (!ownedCardIds.has(transaction.cardId)) {
      throw new NotFoundError("Transaction not found");
    }

    const [card, location] = await Promise.all([
      Card.findOne({ where: { id: transaction.cardId, tenantId } }),
      Location.findOne({ where: { id: transaction.locationId, tenantId } }),
    ]);

    if (card?.assignedAt && new Date(transaction.createdAt) < card.assignedAt) {
      throw new NotFoundError("Transaction not found");
    }

    const paymentOrder = await PaymentOrder.findOne({
      where: { tenantId, walletTransactionId: transaction.id },
    });

    const device = transaction.deviceId
      ? await Device.findOne({
          where: { id: transaction.deviceId, tenantId },
          attributes: ["id", "name", "machineNo"],
        })
      : null;

    return {
      source: transaction.cashierId === null ? "online" : "store",
      gatewayReference: paymentOrder?.gatewayTransactionId ?? null,
      id: transaction.id,
      type: transaction.type,
      amountMain: Number(transaction.amountMain),
      amountBonus: Number(transaction.amountBonus),
      amountTickets: transaction.amountTickets,
      finalAmount: Number(transaction.finalAmount),
      paymentMode: transaction.paymentMode,
      receiptNumber: transaction.receiptNumber,
      branchName: location?.name ?? null,
      cardNumber: card?.rfidUid ?? null,
      deviceName: device?.name ?? null,
      machineNo: device?.machineNo ?? null,
      balanceAfterMain: Number(transaction.balanceAfterMain),
      balanceAfterBonus: Number(transaction.balanceAfterBonus),
      createdAt: transaction.createdAt,
    };
  }

  async updatePushToken(
    tenantId: string,
    phone: string,
    customerId: string,
    pushToken: string,
  ) {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId, phone },
    });
    if (!customer) {
      throw new NotFoundError("Profile not found");
    }
    await customer.update({ pushToken });
    return { success: true };
  }
  async clearPushToken(tenantId: string, phone: string, customerId: string) {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId, phone },
    });
    if (!customer) {
      throw new NotFoundError("Profile not found");
    }
    await customer.update({ pushToken: null });
    return { success: true };
  }
  async getAnnouncements(tenantId: string, locationId: string) {
    return announcementService.getActiveForCustomer(tenantId, locationId);
  }

  async getPromoSlides(tenantId: string, locationId: string) {
    return promoSlideService.getActiveForCustomer(tenantId, locationId);
  }
}

export default new CustomerAuthService();
