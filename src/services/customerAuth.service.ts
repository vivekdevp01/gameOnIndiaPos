// // // // // // // // // import jwt from "jsonwebtoken";
// // // // // // // // // import bcrypt from "bcryptjs";
// // // // // // // // // import otpStore from "./otpStore.service";
// // // // // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // // // // import Customer from "../db/models/customer";
// // // // // // // // // import Card from "../db/models/card";
// // // // // // // // // import {
// // // // // // // // //   BadRequestError,
// // // // // // // // //   ForbiddenError,
// // // // // // // // //   NotFoundError,
// // // // // // // // //   UnauthorizedError,
// // // // // // // // // } from "../utils/errors/app.error";

// // // // // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10; // window to set a password after verifying

// // // // // // // // // // Separate secret from staff JWTs on purpose - a leaked customer token
// // // // // // // // // // should never be usable against staff-only routes, and vice versa.
// // // // // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // // // // const CUSTOMER_SESSION_DAYS = 30;

// // // // // // // // // // NO SMS PROVIDER WIRED YET - this is the one thing bypassed on
// // // // // // // // // // purpose. OTP storage/expiry/attempt-limiting is now the real,
// // // // // // // // // // production design (Redis primary via otpStore.service.ts, MySQL
// // // // // // // // // // fallback) - only the "text it to the phone" step is missing. To go
// // // // // // // // // // live with real SMS later: add a real send() call inside
// // // // // // // // // // requestOtp() below and delete the `devCode` field from its return
// // // // // // // // // // value - nothing else in this file, the controller, or the frontend
// // // // // // // // // // needs to change.
// // // // // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // // // // class CustomerAuthService {
// // // // // // // // //   // Step 1 - generate and store an OTP exactly like the real thing
// // // // // // // // //   // will (Redis-backed, 5-minute TTL, 5-attempt lockout). With
// // // // // // // // //   // OTP_DELIVERY_BYPASSED true, the plain code is handed back in the
// // // // // // // // //   // return value instead of being texted.
// // // // // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // // // // //     const { code } = await otpStore.create(tenantId, phone);

// // // // // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // // // // //       // eslint-disable-next-line no-console
// // // // // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // // // // //       return { devCode: code };
// // // // // // // // //     }

// // // // // // // // //     // await smsService.send(phone, `Your GameOn verification code is ${code}...`);
// // // // // // // // //     return { devCode: null };
// // // // // // // // //   }

// // // // // // // // //   // Step 2 - verify the code, then report back everything the
// // // // // // // // //   // frontend's profile-picker / password-setup steps need in one call.
// // // // // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // // // // //     if (result.lockedOut) {
// // // // // // // // //       throw new ForbiddenError(
// // // // // // // // //         "Too many incorrect attempts - request a new code",
// // // // // // // // //       );
// // // // // // // // //     }
// // // // // // // // //     if (!result.valid) {
// // // // // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // // // // //     }

// // // // // // // // //     const profiles = await Customer.findAll({
// // // // // // // // //       where: { tenantId, phone },
// // // // // // // // //       include: [Card],
// // // // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // // // //     });

// // // // // // // // //     if (profiles.length === 0) {
// // // // // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // // // // //     }

// // // // // // // // //     // Short-lived proof-of-verification token, NOT a session token -
// // // // // // // // //     // it can only ever be used for setInitialPassword below, never to
// // // // // // // // //     // access /customer/me or any other authenticated route. Stateless
// // // // // // // // //     // JWT on purpose, so this step doesn't need its own Redis/MySQL
// // // // // // // // //     // record at all - the OTP itself was already consumed by
// // // // // // // // //     // otpStore.verify() above.
// // // // // // // // //     const token = jwt.sign(
// // // // // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // // // // //     );

// // // // // // // // //     return {
// // // // // // // // //       exists: true,
// // // // // // // // //       token,
// // // // // // // // //       profiles: profiles.map((c) => ({
// // // // // // // // //         id: c.id,
// // // // // // // // //         name: c.name,
// // // // // // // // //         cardNumber: (c as any).Cards?.[0]?.rfidUid ?? null,
// // // // // // // // //         balance: (c as any).Cards?.[0]
// // // // // // // // //           ? Number((c as any).Cards[0].mainBalance) +
// // // // // // // // //             Number((c as any).Cards[0].bonusBalance)
// // // // // // // // //           : 0,
// // // // // // // // //         isVip: c.isVip,
// // // // // // // // //         hasPassword: !!c.passwordHash,
// // // // // // // // //       })),
// // // // // // // // //     };
// // // // // // // // //   }

// // // // // // // // //   // Step 3 (first-time only) - set a password using the OTP-verified
// // // // // // // // //   // token as proof of ownership, since there's no session yet.
// // // // // // // // //   async setInitialPassword(
// // // // // // // // //     tenantId: string,
// // // // // // // // //     customerId: string,
// // // // // // // // //     token: string,
// // // // // // // // //     newPassword: string,
// // // // // // // // //   ) {
// // // // // // // // //     if (newPassword.length < 8) {
// // // // // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // // // // //     }

// // // // // // // // //     let payload: any;
// // // // // // // // //     try {
// // // // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // // // //     } catch {
// // // // // // // // //       throw new UnauthorizedError(
// // // // // // // // //         "Verification expired - verify your number again",
// // // // // // // // //       );
// // // // // // // // //     }
// // // // // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // // // //     }

// // // // // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // // // // //       tenantId,
// // // // // // // // //       customerId,
// // // // // // // // //     );
// // // // // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // // // // //     if (customer.phone !== payload.phone) {
// // // // // // // // //       throw new ForbiddenError(
// // // // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // // // //       );
// // // // // // // // //     }

// // // // // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // // // // //     await customer.update({ passwordHash });

// // // // // // // // //     return { success: true };
// // // // // // // // //   }

// // // // // // // // //   // Step 4 - the normal returning-user path.
// // // // // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // // // // //     const customer = await customerRepository.findByPhoneForTenant(
// // // // // // // // //       tenantId,
// // // // // // // // //       phone,
// // // // // // // // //     );
// // // // // // // // //     if (!customer || !customer.passwordHash) {
// // // // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // // // //     }
// // // // // // // // //     const valid = await bcrypt.compare(password, customer.passwordHash);
// // // // // // // // //     if (!valid) {
// // // // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // // // //     }

// // // // // // // // //     const sessionToken = jwt.sign(
// // // // // // // // //       { tenantId, customerId: customer.id, purpose: "customer_session" },
// // // // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // // // //     );

// // // // // // // // //     return {
// // // // // // // // //       token: sessionToken,
// // // // // // // // //       customer: { id: customer.id, name: customer.name, phone: customer.phone },
// // // // // // // // //     };
// // // // // // // // //   }
// // // // // // // // // }

// // // // // // // // // export default new CustomerAuthService();

// // // // // // // // import jwt from "jsonwebtoken";
// // // // // // // // import bcrypt from "bcryptjs";
// // // // // // // // import otpStore from "./otpStore.service";
// // // // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // // // import Customer from "../db/models/customer";
// // // // // // // // import Card from "../db/models/card";
// // // // // // // // import Location from "../db/models/location";
// // // // // // // // import {
// // // // // // // //   BadRequestError,
// // // // // // // //   ForbiddenError,
// // // // // // // //   NotFoundError,
// // // // // // // //   UnauthorizedError,
// // // // // // // // } from "../utils/errors/app.error";

// // // // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // // // class CustomerAuthService {
// // // // // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // // // // //   // add a field here once, every caller gets it, instead of four
// // // // // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // // // // //     const card = customer.Cards?.[0];
// // // // // // // //     return {
// // // // // // // //       id: customer.id,
// // // // // // // //       name: customer.name,
// // // // // // // //       phone: customer.phone,
// // // // // // // //       email: customer.email,
// // // // // // // //       dob: customer.dob,
// // // // // // // //       isVip: customer.isVip,
// // // // // // // //       hasPassword: !!customer.passwordHash,
// // // // // // // //       homeBranchId: customer.locationId,
// // // // // // // //       homeBranchName: location?.name ?? null,
// // // // // // // //       cardId: card?.id ?? null,
// // // // // // // //       cardNumber: card?.rfidUid ?? null,
// // // // // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // // // // //       cardStatus: card?.status ?? null,
// // // // // // // //     };
// // // // // // // //   }

// // // // // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // // // // //     const locations = await Location.findAll({
// // // // // // // //       where: { id: locationIds, tenantId },
// // // // // // // //     });
// // // // // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // // // // //   }

// // // // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // // // // //     // never reveal whether a number is registered" design. That
// // // // // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // // // // //     // every account is created by staff in person - so "does this
// // // // // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // // // // //     // check should be removed - it becomes a real enumeration risk
// // // // // // // //     // the moment strangers can register accounts of their own.
// // // // // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // // // // //     if (exists === 0) {
// // // // // // // //       throw new NotFoundError(
// // // // // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // // // // //       );
// // // // // // // //     }

// // // // // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // // // //       // eslint-disable-next-line no-console
// // // // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // // // //       return { devCode: code };
// // // // // // // //     }
// // // // // // // //     return { devCode: null };
// // // // // // // //   }

// // // // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // // // //     if (result.lockedOut) {
// // // // // // // //       throw new ForbiddenError(
// // // // // // // //         "Too many incorrect attempts - request a new code",
// // // // // // // //       );
// // // // // // // //     }
// // // // // // // //     if (!result.valid) {
// // // // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // // // //     }

// // // // // // // //     const profiles = await Customer.findAll({
// // // // // // // //       where: { tenantId, phone },
// // // // // // // //       include: [Card],
// // // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // // //     });

// // // // // // // //     if (profiles.length === 0) {
// // // // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // // // //     }

// // // // // // // //     const token = jwt.sign(
// // // // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // // // //     );

// // // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // // //     return {
// // // // // // // //       exists: true,
// // // // // // // //       token,
// // // // // // // //       profiles: profiles.map((c) =>
// // // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // // //       ),
// // // // // // // //     };
// // // // // // // //   }

// // // // // // // //   async setInitialPassword(
// // // // // // // //     tenantId: string,
// // // // // // // //     customerId: string,
// // // // // // // //     token: string,
// // // // // // // //     newPassword: string,
// // // // // // // //   ) {
// // // // // // // //     if (newPassword.length < 8) {
// // // // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // // // //     }

// // // // // // // //     let payload: any;
// // // // // // // //     try {
// // // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // // //     } catch {
// // // // // // // //       throw new UnauthorizedError(
// // // // // // // //         "Verification expired - verify your number again",
// // // // // // // //       );
// // // // // // // //     }
// // // // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // // //     }

// // // // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // // // //       tenantId,
// // // // // // // //       customerId,
// // // // // // // //     );
// // // // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // // // //     if (customer.phone !== payload.phone) {
// // // // // // // //       throw new ForbiddenError(
// // // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // // //       );
// // // // // // // //     }

// // // // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // // // //     await customer.update({ passwordHash });

// // // // // // // //     return { success: true };
// // // // // // // //   }

// // // // // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // // // // //   // phone and checked the password against only that one, which is
// // // // // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // // // // //   // this whole system is built around). Now checks the password
// // // // // // // //   // against every profile on the phone; ANY match proves phone
// // // // // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // // // // //   // not just the one whose password matched, so the app can show the
// // // // // // // //   // same picker used after OTP.
// // // // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // // // //     const profiles = await Customer.findAll({
// // // // // // // //       where: { tenantId, phone },
// // // // // // // //       include: [Card],
// // // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // // //     });

// // // // // // // //     if (profiles.length === 0) {
// // // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // // //     }

// // // // // // // //     let matched = false;
// // // // // // // //     for (const c of profiles) {
// // // // // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // // // // //         matched = true;
// // // // // // // //         break;
// // // // // // // //       }
// // // // // // // //     }
// // // // // // // //     if (!matched) {
// // // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // // //     }

// // // // // // // //     const sessionToken = jwt.sign(
// // // // // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // // //     );

// // // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // // //     return {
// // // // // // // //       token: sessionToken,
// // // // // // // //       profiles: profiles.map((c) =>
// // // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // // //       ),
// // // // // // // //     };
// // // // // // // //   }

// // // // // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // // // // //     let payload: any;
// // // // // // // //     try {
// // // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // // //     } catch {
// // // // // // // //       throw new UnauthorizedError(
// // // // // // // //         "Verification expired - verify your number again",
// // // // // // // //       );
// // // // // // // //     }
// // // // // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // // //     }
// // // // // // // //     return payload as { tenantId: string; phone: string };
// // // // // // // //   }

// // // // // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // // // // //   // same reason. customerId is still accepted (the caller already
// // // // // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // // // // //   // what the session is scoped to - it's only used here to confirm
// // // // // // // //   // the click was valid before issuing a session for the whole phone.
// // // // // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // // // // //       tenantId,
// // // // // // // //       customerId,
// // // // // // // //     );
// // // // // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // // // // //     if (clicked.phone !== payload.phone) {
// // // // // // // //       throw new ForbiddenError(
// // // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // // //       );
// // // // // // // //     }

// // // // // // // //     const profiles = await Customer.findAll({
// // // // // // // //       where: { tenantId, phone: payload.phone },
// // // // // // // //       include: [Card],
// // // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // // //     });

// // // // // // // //     const sessionToken = jwt.sign(
// // // // // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // // //     );

// // // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // // //     return {
// // // // // // // //       token: sessionToken,
// // // // // // // //       profiles: profiles.map((c) =>
// // // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // // //       ),
// // // // // // // //     };
// // // // // // // //   }

// // // // // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // // // // //   // re-running OTP or re-entering the password. This is what
// // // // // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // // // // //     const profiles = await Customer.findAll({
// // // // // // // //       where: { tenantId, phone },
// // // // // // // //       include: [Card],
// // // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // // //     });
// // // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // // // // //     return profiles.map((c) =>
// // // // // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // // //     );
// // // // // // // //   }

// // // // // // // //   // NEW - customer-safe branch list. Deliberately exposes only
// // // // // // // //   // display fields (no GSTIN, receipt settings, VIP threshold, or
// // // // // // // //   // anything staff-only) and only ACTIVE branches - a customer has no
// // // // // // // //   // reason to see an inactive/closed one.
// // // // // // // //   async getBranches(tenantId: string) {
// // // // // // // //     const locations = await Location.findAll({
// // // // // // // //       where: { tenantId, status: "active" },
// // // // // // // //       order: [["name", "ASC"]],
// // // // // // // //     });
// // // // // // // //     return locations.map((l) => ({
// // // // // // // //       id: l.id,
// // // // // // // //       name: l.name,
// // // // // // // //       city: l.city,
// // // // // // // //       address: l.address,
// // // // // // // //       phone: l.phone,
// // // // // // // //     }));
// // // // // // // //   }
// // // // // // // // }

// // // // // // // // export default new CustomerAuthService();

// // // // // // // import jwt from "jsonwebtoken";
// // // // // // // import bcrypt from "bcryptjs";
// // // // // // // import otpStore from "./otpStore.service";
// // // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // // import Customer from "../db/models/customer";
// // // // // // // import Card from "../db/models/card";
// // // // // // // import Location from "../db/models/location";
// // // // // // // import {
// // // // // // //   BadRequestError,
// // // // // // //   ForbiddenError,
// // // // // // //   NotFoundError,
// // // // // // //   UnauthorizedError,
// // // // // // // } from "../utils/errors/app.error";

// // // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // // class CustomerAuthService {
// // // // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // // // //   // add a field here once, every caller gets it, instead of four
// // // // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // // // //     const card = customer.Cards?.[0];
// // // // // // //     return {
// // // // // // //       id: customer.id,
// // // // // // //       name: customer.name,
// // // // // // //       phone: customer.phone,
// // // // // // //       email: customer.email,
// // // // // // //       dob: customer.dob,
// // // // // // //       isVip: customer.isVip,
// // // // // // //       hasPassword: !!customer.passwordHash,
// // // // // // //       homeBranchId: customer.locationId,
// // // // // // //       homeBranchName: location?.name ?? null,
// // // // // // //       cardId: card?.id ?? null,
// // // // // // //       cardNumber: card?.rfidUid ?? null,
// // // // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // // // //       cardStatus: card?.status ?? null,
// // // // // // //     };
// // // // // // //   }

// // // // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // // // //     const locations = await Location.findAll({
// // // // // // //       where: { id: locationIds, tenantId },
// // // // // // //     });
// // // // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // // // //   }

// // // // // // //   // NEW - powers the smart login flow: check what to show the
// // // // // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // // // // //   // "at least one profile on this phone has a password set" - since
// // // // // // //   // login() already succeeds if ANY one profile's password matches
// // // // // // //   // (phone-scoped session), that's the correct definition of "can
// // // // // // //   // this phone log in with a password right now."
// // // // // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone },
// // // // // // //       attributes: ["id", "passwordHash"],
// // // // // // //     });
// // // // // // //     if (profiles.length === 0) {
// // // // // // //       return { exists: false, hasPassword: false };
// // // // // // //     }
// // // // // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // // // // //     return { exists: true, hasPassword };
// // // // // // //   }

// // // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // // // //     // never reveal whether a number is registered" design. That
// // // // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // // // //     // every account is created by staff in person - so "does this
// // // // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // // // //     // check should be removed - it becomes a real enumeration risk
// // // // // // //     // the moment strangers can register accounts of their own.
// // // // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // // // //     if (exists === 0) {
// // // // // // //       throw new NotFoundError(
// // // // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // // // //       );
// // // // // // //     }

// // // // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // // //       // eslint-disable-next-line no-console
// // // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // // //       return { devCode: code };
// // // // // // //     }
// // // // // // //     return { devCode: null };
// // // // // // //   }

// // // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // // //     if (result.lockedOut) {
// // // // // // //       throw new ForbiddenError(
// // // // // // //         "Too many incorrect attempts - request a new code",
// // // // // // //       );
// // // // // // //     }
// // // // // // //     if (!result.valid) {
// // // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // // //     }

// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });

// // // // // // //     if (profiles.length === 0) {
// // // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // // //     }

// // // // // // //     const token = jwt.sign(
// // // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // // //     );

// // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // //     return {
// // // // // // //       exists: true,
// // // // // // //       token,
// // // // // // //       profiles: profiles.map((c) =>
// // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // //       ),
// // // // // // //     };
// // // // // // //   }

// // // // // // //   async setInitialPassword(
// // // // // // //     tenantId: string,
// // // // // // //     customerId: string,
// // // // // // //     token: string,
// // // // // // //     newPassword: string,
// // // // // // //   ) {
// // // // // // //     if (newPassword.length < 8) {
// // // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // // //     }

// // // // // // //     let payload: any;
// // // // // // //     try {
// // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // //     } catch {
// // // // // // //       throw new UnauthorizedError(
// // // // // // //         "Verification expired - verify your number again",
// // // // // // //       );
// // // // // // //     }
// // // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // //     }

// // // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // // //       tenantId,
// // // // // // //       customerId,
// // // // // // //     );
// // // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // // //     if (customer.phone !== payload.phone) {
// // // // // // //       throw new ForbiddenError(
// // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // //       );
// // // // // // //     }

// // // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // // //     await customer.update({ passwordHash });

// // // // // // //     return { success: true };
// // // // // // //   }

// // // // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // // // //   // phone and checked the password against only that one, which is
// // // // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // // // //   // this whole system is built around). Now checks the password
// // // // // // //   // against every profile on the phone; ANY match proves phone
// // // // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // // // //   // not just the one whose password matched, so the app can show the
// // // // // // //   // same picker used after OTP.
// // // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });

// // // // // // //     if (profiles.length === 0) {
// // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // //     }

// // // // // // //     let matched = false;
// // // // // // //     for (const c of profiles) {
// // // // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // // // //         matched = true;
// // // // // // //         break;
// // // // // // //       }
// // // // // // //     }
// // // // // // //     if (!matched) {
// // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // //     }

// // // // // // //     const sessionToken = jwt.sign(
// // // // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // //     );

// // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // //     return {
// // // // // // //       token: sessionToken,
// // // // // // //       profiles: profiles.map((c) =>
// // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // //       ),
// // // // // // //     };
// // // // // // //   }

// // // // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // // // //     let payload: any;
// // // // // // //     try {
// // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // //     } catch {
// // // // // // //       throw new UnauthorizedError(
// // // // // // //         "Verification expired - verify your number again",
// // // // // // //       );
// // // // // // //     }
// // // // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // //     }
// // // // // // //     return payload as { tenantId: string; phone: string };
// // // // // // //   }

// // // // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // // // //   // same reason. customerId is still accepted (the caller already
// // // // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // // // //   // what the session is scoped to - it's only used here to confirm
// // // // // // //   // the click was valid before issuing a session for the whole phone.
// // // // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // // // //       tenantId,
// // // // // // //       customerId,
// // // // // // //     );
// // // // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // // // //     if (clicked.phone !== payload.phone) {
// // // // // // //       throw new ForbiddenError(
// // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // //       );
// // // // // // //     }

// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone: payload.phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });

// // // // // // //     const sessionToken = jwt.sign(
// // // // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // //     );

// // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // //     return {
// // // // // // //       token: sessionToken,
// // // // // // //       profiles: profiles.map((c) =>
// // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // //       ),
// // // // // // //     };
// // // // // // //   }

// // // // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // // // //   // re-running OTP or re-entering the password. This is what
// // // // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });
// // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // // // //     return profiles.map((c) =>
// // // // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // //     );
// // // // // // //   }

// // // // // // //   // NEW - customer-safe branch list. Deliberately exposes only
// // // // // // //   // display fields (no GSTIN, receipt settings, VIP threshold, or
// // // // // // //   // anything staff-only) and only ACTIVE branches - a customer has no
// // // // // // //   // reason to see an inactive/closed one.
// // // // // // //   async getBranches(tenantId: string) {
// // // // // // //     const locations = await Location.findAll({
// // // // // // //       where: { tenantId, status: "active" },
// // // // // // //       order: [["name", "ASC"]],
// // // // // // //     });
// // // // // // //     return locations.map((l) => ({
// // // // // // //       id: l.id,
// // // // // // //       name: l.name,
// // // // // // //       city: l.city,
// // // // // // //       address: l.address,
// // // // // // //       phone: l.phone,
// // // // // // //     }));
// // // // // // //   }
// // // // // // // }

// // // // // // // export default new CustomerAuthService();

// // // // // // import jwt from "jsonwebtoken";
// // // // // // import bcrypt from "bcryptjs";
// // // // // // import { Op } from "sequelize";
// // // // // // import otpStore from "./otpStore.service";
// // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // import Customer from "../db/models/customer";
// // // // // // import Card from "../db/models/card";
// // // // // // import Location from "../db/models/location";
// // // // // // import {
// // // // // //   BadRequestError,
// // // // // //   ForbiddenError,
// // // // // //   NotFoundError,
// // // // // //   UnauthorizedError,
// // // // // // } from "../utils/errors/app.error";

// // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // class CustomerAuthService {
// // // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // // //   // add a field here once, every caller gets it, instead of four
// // // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // // //     const card = customer.Cards?.[0];
// // // // // //     return {
// // // // // //       id: customer.id,
// // // // // //       name: customer.name,
// // // // // //       phone: customer.phone,
// // // // // //       email: customer.email,
// // // // // //       dob: customer.dob,
// // // // // //       isVip: customer.isVip,
// // // // // //       hasPassword: !!customer.passwordHash,
// // // // // //       homeBranchId: customer.locationId,
// // // // // //       homeBranchName: location?.name ?? null,
// // // // // //       cardId: card?.id ?? null,
// // // // // //       cardNumber: card?.rfidUid ?? null,
// // // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // // //       cardStatus: card?.status ?? null,
// // // // // //     };
// // // // // //   }

// // // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // // //     const locations = await Location.findAll({
// // // // // //       where: { id: locationIds, tenantId },
// // // // // //     });
// // // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // // //   }

// // // // // //   // NEW - powers the smart login flow: check what to show the
// // // // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // // // //   // "at least one profile on this phone has a password set" - since
// // // // // //   // login() already succeeds if ANY one profile's password matches
// // // // // //   // (phone-scoped session), that's the correct definition of "can
// // // // // //   // this phone log in with a password right now."
// // // // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       attributes: ["id", "passwordHash"],
// // // // // //     });
// // // // // //     if (profiles.length === 0) {
// // // // // //       return { exists: false, hasPassword: false };
// // // // // //     }
// // // // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // // // //     return { exists: true, hasPassword };
// // // // // //   }

// // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // // //     // never reveal whether a number is registered" design. That
// // // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // // //     // every account is created by staff in person - so "does this
// // // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // // //     // check should be removed - it becomes a real enumeration risk
// // // // // //     // the moment strangers can register accounts of their own.
// // // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // // //     if (exists === 0) {
// // // // // //       throw new NotFoundError(
// // // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // // //       );
// // // // // //     }

// // // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // //       // eslint-disable-next-line no-console
// // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // //       return { devCode: code };
// // // // // //     }
// // // // // //     return { devCode: null };
// // // // // //   }

// // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // //     if (result.lockedOut) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "Too many incorrect attempts - request a new code",
// // // // // //       );
// // // // // //     }
// // // // // //     if (!result.valid) {
// // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // //     }

// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     if (profiles.length === 0) {
// // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // //     }

// // // // // //     const token = jwt.sign(
// // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       exists: true,
// // // // // //       token,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   async setInitialPassword(
// // // // // //     tenantId: string,
// // // // // //     customerId: string,
// // // // // //     token: string,
// // // // // //     newPassword: string,
// // // // // //   ) {
// // // // // //     if (newPassword.length < 8) {
// // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // //     }

// // // // // //     let payload: any;
// // // // // //     try {
// // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // //     } catch {
// // // // // //       throw new UnauthorizedError(
// // // // // //         "Verification expired - verify your number again",
// // // // // //       );
// // // // // //     }
// // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // //     }

// // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // //       tenantId,
// // // // // //       customerId,
// // // // // //     );
// // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // //     if (customer.phone !== payload.phone) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "This token doesn't match this profile's phone number",
// // // // // //       );
// // // // // //     }

// // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // //     await customer.update({ passwordHash });

// // // // // //     return { success: true };
// // // // // //   }

// // // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // // //   // phone and checked the password against only that one, which is
// // // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // // //   // this whole system is built around). Now checks the password
// // // // // //   // against every profile on the phone; ANY match proves phone
// // // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // // //   // not just the one whose password matched, so the app can show the
// // // // // //   // same picker used after OTP.
// // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     if (profiles.length === 0) {
// // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // //     }

// // // // // //     let matched = false;
// // // // // //     for (const c of profiles) {
// // // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // // //         matched = true;
// // // // // //         break;
// // // // // //       }
// // // // // //     }
// // // // // //     if (!matched) {
// // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // //     }

// // // // // //     const sessionToken = jwt.sign(
// // // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       token: sessionToken,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // // //     let payload: any;
// // // // // //     try {
// // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // //     } catch {
// // // // // //       throw new UnauthorizedError(
// // // // // //         "Verification expired - verify your number again",
// // // // // //       );
// // // // // //     }
// // // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // //     }
// // // // // //     return payload as { tenantId: string; phone: string };
// // // // // //   }

// // // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // // //   // same reason. customerId is still accepted (the caller already
// // // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // // //   // what the session is scoped to - it's only used here to confirm
// // // // // //   // the click was valid before issuing a session for the whole phone.
// // // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // // //       tenantId,
// // // // // //       customerId,
// // // // // //     );
// // // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // // //     if (clicked.phone !== payload.phone) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "This token doesn't match this profile's phone number",
// // // // // //       );
// // // // // //     }

// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone: payload.phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     const sessionToken = jwt.sign(
// // // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       token: sessionToken,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // // //   // re-running OTP or re-entering the password. This is what
// // // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });
// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // // //     return profiles.map((c) =>
// // // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //     );
// // // // // //   }

// // // // // //   // customer-safe branch list. Deliberately exposes only display
// // // // // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // // // // //   // staff-only). Shows operationally active branches AND branches
// // // // // //   // marked "coming_soon" even if they aren't active yet - a new
// // // // // //   // store being set up is exactly the case that should still be
// // // // // //   // visible to customers as an announcement, not hidden until it
// // // // // //   // flips to active.
// // // // // //   async getBranches(tenantId: string) {
// // // // // //     const locations = await Location.findAll({
// // // // // //       where: {
// // // // // //         tenantId,
// // // // // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // // // // //       },
// // // // // //       order: [["name", "ASC"]],
// // // // // //     });
// // // // // //     return locations.map((l) => ({
// // // // // //       id: l.id,
// // // // // //       name: l.name,
// // // // // //       city: l.city,
// // // // // //       address: l.address,
// // // // // //       phone: l.phone,
// // // // // //       imageUrl: l.imageUrl,
// // // // // //       lat: l.latitude ? Number(l.latitude) : null,
// // // // // //       lng: l.longitude ? Number(l.longitude) : null,
// // // // // //       status: l.marketingStatus,
// // // // // //       openingDate: l.openingDate,
// // // // // //     }));
// // // // // //   }
// // // // // // }

// // // // // // export default new CustomerAuthService();

// // // // // import jwt from "jsonwebtoken";
// // // // // import bcrypt from "bcryptjs";
// // // // // import { Op } from "sequelize";
// // // // // import otpStore from "./otpStore.service";
// // // // // import customerRepository from "../repositories/customer.repository";
// // // // // import Customer from "../db/models/customer";
// // // // // import Card from "../db/models/card";
// // // // // import Location from "../db/models/location";
// // // // // import Package from "../db/models/package";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // //   NotFoundError,
// // // // //   UnauthorizedError,
// // // // // } from "../utils/errors/app.error";

// // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // class CustomerAuthService {
// // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // //   // add a field here once, every caller gets it, instead of four
// // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // //     const card = customer.Cards?.[0];
// // // // //     return {
// // // // //       id: customer.id,
// // // // //       name: customer.name,
// // // // //       phone: customer.phone,
// // // // //       email: customer.email,
// // // // //       dob: customer.dob,
// // // // //       isVip: customer.isVip,
// // // // //       hasPassword: !!customer.passwordHash,
// // // // //       homeBranchId: customer.locationId,
// // // // //       homeBranchName: location?.name ?? null,
// // // // //       cardId: card?.id ?? null,
// // // // //       cardNumber: card?.rfidUid ?? null,
// // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // //       cardStatus: card?.status ?? null,
// // // // //     };
// // // // //   }

// // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // //     const locations = await Location.findAll({
// // // // //       where: { id: locationIds, tenantId },
// // // // //     });
// // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // //   }

// // // // //   // NEW - powers the smart login flow: check what to show the
// // // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // // //   // "at least one profile on this phone has a password set" - since
// // // // //   // login() already succeeds if ANY one profile's password matches
// // // // //   // (phone-scoped session), that's the correct definition of "can
// // // // //   // this phone log in with a password right now."
// // // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       attributes: ["id", "passwordHash"],
// // // // //     });
// // // // //     if (profiles.length === 0) {
// // // // //       return { exists: false, hasPassword: false };
// // // // //     }
// // // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // // //     return { exists: true, hasPassword };
// // // // //   }

// // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // //     // never reveal whether a number is registered" design. That
// // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // //     // every account is created by staff in person - so "does this
// // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // //     // check should be removed - it becomes a real enumeration risk
// // // // //     // the moment strangers can register accounts of their own.
// // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // //     if (exists === 0) {
// // // // //       throw new NotFoundError(
// // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // //       );
// // // // //     }

// // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // //       // eslint-disable-next-line no-console
// // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // //       return { devCode: code };
// // // // //     }
// // // // //     return { devCode: null };
// // // // //   }

// // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // //     if (result.lockedOut) {
// // // // //       throw new ForbiddenError(
// // // // //         "Too many incorrect attempts - request a new code",
// // // // //       );
// // // // //     }
// // // // //     if (!result.valid) {
// // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // //     }

// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     if (profiles.length === 0) {
// // // // //       return { exists: false, token: null, profiles: [] };
// // // // //     }

// // // // //     const token = jwt.sign(
// // // // //       { tenantId, phone, purpose: "set_password" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       exists: true,
// // // // //       token,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   async setInitialPassword(
// // // // //     tenantId: string,
// // // // //     customerId: string,
// // // // //     token: string,
// // // // //     newPassword: string,
// // // // //   ) {
// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // //     }

// // // // //     let payload: any;
// // // // //     try {
// // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError(
// // // // //         "Verification expired - verify your number again",
// // // // //       );
// // // // //     }
// // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // //     }

// // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // //       tenantId,
// // // // //       customerId,
// // // // //     );
// // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // //     if (customer.phone !== payload.phone) {
// // // // //       throw new ForbiddenError(
// // // // //         "This token doesn't match this profile's phone number",
// // // // //       );
// // // // //     }

// // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // //     await customer.update({ passwordHash });

// // // // //     return { success: true };
// // // // //   }

// // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // //   // phone and checked the password against only that one, which is
// // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // //   // this whole system is built around). Now checks the password
// // // // //   // against every profile on the phone; ANY match proves phone
// // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // //   // not just the one whose password matched, so the app can show the
// // // // //   // same picker used after OTP.
// // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     if (profiles.length === 0) {
// // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // //     }

// // // // //     let matched = false;
// // // // //     for (const c of profiles) {
// // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // //         matched = true;
// // // // //         break;
// // // // //       }
// // // // //     }
// // // // //     if (!matched) {
// // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // //     }

// // // // //     const sessionToken = jwt.sign(
// // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       token: sessionToken,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // //     let payload: any;
// // // // //     try {
// // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError(
// // // // //         "Verification expired - verify your number again",
// // // // //       );
// // // // //     }
// // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // //     }
// // // // //     return payload as { tenantId: string; phone: string };
// // // // //   }

// // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // //   // same reason. customerId is still accepted (the caller already
// // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // //   // what the session is scoped to - it's only used here to confirm
// // // // //   // the click was valid before issuing a session for the whole phone.
// // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // //       tenantId,
// // // // //       customerId,
// // // // //     );
// // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // //     if (clicked.phone !== payload.phone) {
// // // // //       throw new ForbiddenError(
// // // // //         "This token doesn't match this profile's phone number",
// // // // //       );
// // // // //     }

// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone: payload.phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     const sessionToken = jwt.sign(
// // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       token: sessionToken,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // //   // re-running OTP or re-entering the password. This is what
// // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });
// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // //     return profiles.map((c) =>
// // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //     );
// // // // //   }

// // // // //   // customer-safe branch list. Deliberately exposes only display
// // // // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // // // //   // staff-only). Shows operationally active branches AND branches
// // // // //   // marked "coming_soon" even if they aren't active yet - a new
// // // // //   // store being set up is exactly the case that should still be
// // // // //   // visible to customers as an announcement, not hidden until it
// // // // //   // flips to active.
// // // // //   async getBranches(tenantId: string) {
// // // // //     const locations = await Location.findAll({
// // // // //       where: {
// // // // //         tenantId,
// // // // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // // // //       },
// // // // //       order: [["name", "ASC"]],
// // // // //     });
// // // // //     return locations.map((l) => ({
// // // // //       id: l.id,
// // // // //       name: l.name,
// // // // //       city: l.city,
// // // // //       address: l.address,
// // // // //       phone: l.phone,
// // // // //       imageUrl: l.imageUrl,
// // // // //       lat: l.latitude ? Number(l.latitude) : null,
// // // // //       lng: l.longitude ? Number(l.longitude) : null,
// // // // //       status: l.marketingStatus,
// // // // //       openingDate: l.openingDate,
// // // // //     }));
// // // // //   }

// // // // //   // NEW - customer-safe package list for one branch. Built against
// // // // //   // the real package.service.ts/Package model, not guessed. Exposes
// // // // //   // only what a customer deciding whether to buy needs (name, type,
// // // // //   // price, what they get) - deliberately drops createdBy/creatorName
// // // // //   // (staff-internal) that the admin-facing toSummary() in
// // // // //   // package.service.ts includes. Only active packages, since an
// // // // //   // inactive one isn't purchasable and shouldn't be advertised.
// // // // //   async getBranchPackages(tenantId: string, locationId: string) {
// // // // //     const packages = await Package.findAll({
// // // // //       where: { tenantId, locationId, status: "active" },
// // // // //       order: [["basePrice", "ASC"]],
// // // // //     });
// // // // //     return packages.map((p) => ({
// // // // //       id: p.id,
// // // // //       name: p.name,
// // // // //       type: p.type,
// // // // //       basePrice: Number(p.basePrice),
// // // // //       bonusValue: Number(p.bonusValue),
// // // // //       guestCount: p.guestCount,
// // // // //       validityDays: p.validityDays,
// // // // //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// // // // //       validityHours: p.validityHours,
// // // // //     }));
// // // // //   }
// // // // // }

// // // // // export default new CustomerAuthService();

// // // // import jwt from "jsonwebtoken";
// // // // import bcrypt from "bcryptjs";
// // // // import { Op } from "sequelize";
// // // // import otpStore from "./otpStore.service";
// // // // import customerRepository from "../repositories/customer.repository";
// // // // import Customer from "../db/models/customer";
// // // // import Card from "../db/models/card";
// // // // import Location from "../db/models/location";
// // // // import Package from "../db/models/package";
// // // // import WalletTransaction from "../db/models/walletTransaction";
// // // // import {
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // //   UnauthorizedError,
// // // // } from "../utils/errors/app.error";

// // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // const OTP_DELIVERY_BYPASSED = true;

// // // // class CustomerAuthService {
// // // //   // NEW - the single source of truth for "everything a profile screen
// // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // //   // add a field here once, every caller gets it, instead of four
// // // //   // near-duplicate shaping functions drifting apart over time.
// // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // //     const card = customer.Cards?.[0];
// // // //     return {
// // // //       id: customer.id,
// // // //       name: customer.name,
// // // //       phone: customer.phone,
// // // //       email: customer.email,
// // // //       dob: customer.dob,
// // // //       isVip: customer.isVip,
// // // //       hasPassword: !!customer.passwordHash,
// // // //       homeBranchId: customer.locationId,
// // // //       homeBranchName: location?.name ?? null,
// // // //       cardId: card?.id ?? null,
// // // //       cardNumber: card?.rfidUid ?? null,
// // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // //       cardStatus: card?.status ?? null,
// // // //     };
// // // //   }

// // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // //     const locations = await Location.findAll({
// // // //       where: { id: locationIds, tenantId },
// // // //     });
// // // //     return new Map(locations.map((l) => [l.id, l]));
// // // //   }

// // // //   // NEW - powers the smart login flow: check what to show the
// // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // //   // "at least one profile on this phone has a password set" - since
// // // //   // login() already succeeds if ANY one profile's password matches
// // // //   // (phone-scoped session), that's the correct definition of "can
// // // //   // this phone log in with a password right now."
// // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       attributes: ["id", "passwordHash"],
// // // //     });
// // // //     if (profiles.length === 0) {
// // // //       return { exists: false, hasPassword: false };
// // // //     }
// // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // //     return { exists: true, hasPassword };
// // // //   }

// // // //   async requestOtp(tenantId: string, phone: string) {
// // // //     // NEW - deliberate reversal of the original "always succeed,
// // // //     // never reveal whether a number is registered" design. That
// // // //     // design exists to prevent enumeration attacks on normal consumer
// // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // //     // every account is created by staff in person - so "does this
// // // //     // number have a GameOn account" isn't sensitive here the way it
// // // //     // would be elsewhere. If self-signup is ever added later, this
// // // //     // check should be removed - it becomes a real enumeration risk
// // // //     // the moment strangers can register accounts of their own.
// // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // //     if (exists === 0) {
// // // //       throw new NotFoundError(
// // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // //       );
// // // //     }

// // // //     const { code } = await otpStore.create(tenantId, phone);
// // // //     if (OTP_DELIVERY_BYPASSED) {
// // // //       // eslint-disable-next-line no-console
// // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // //       return { devCode: code };
// // // //     }
// // // //     return { devCode: null };
// // // //   }

// // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // //     if (result.lockedOut) {
// // // //       throw new ForbiddenError(
// // // //         "Too many incorrect attempts - request a new code",
// // // //       );
// // // //     }
// // // //     if (!result.valid) {
// // // //       throw new BadRequestError("Incorrect or expired code");
// // // //     }

// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     if (profiles.length === 0) {
// // // //       return { exists: false, token: null, profiles: [] };
// // // //     }

// // // //     const token = jwt.sign(
// // // //       { tenantId, phone, purpose: "set_password" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       exists: true,
// // // //       token,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   async setInitialPassword(
// // // //     tenantId: string,
// // // //     customerId: string,
// // // //     token: string,
// // // //     newPassword: string,
// // // //   ) {
// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // //     }

// // // //     let payload: any;
// // // //     try {
// // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // //     } catch {
// // // //       throw new UnauthorizedError(
// // // //         "Verification expired - verify your number again",
// // // //       );
// // // //     }
// // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // //       throw new UnauthorizedError("Invalid verification token");
// // // //     }

// // // //     const customer = await customerRepository.findByIdForTenant(
// // // //       tenantId,
// // // //       customerId,
// // // //     );
// // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // //     if (customer.phone !== payload.phone) {
// // // //       throw new ForbiddenError(
// // // //         "This token doesn't match this profile's phone number",
// // // //       );
// // // //     }

// // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // //     await customer.update({ passwordHash });

// // // //     return { success: true };
// // // //   }

// // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // //   // phone and checked the password against only that one, which is
// // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // //   // this whole system is built around). Now checks the password
// // // //   // against every profile on the phone; ANY match proves phone
// // // //   // ownership and issues one PHONE-scoped session covering all of
// // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // //   // not just the one whose password matched, so the app can show the
// // // //   // same picker used after OTP.
// // // //   async login(tenantId: string, phone: string, password: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     if (profiles.length === 0) {
// // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // //     }

// // // //     let matched = false;
// // // //     for (const c of profiles) {
// // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // //         matched = true;
// // // //         break;
// // // //       }
// // // //     }
// // // //     if (!matched) {
// // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // //     }

// // // //     const sessionToken = jwt.sign(
// // // //       { tenantId, phone, purpose: "customer_session" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       token: sessionToken,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // //     let payload: any;
// // // //     try {
// // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // //     } catch {
// // // //       throw new UnauthorizedError(
// // // //         "Verification expired - verify your number again",
// // // //       );
// // // //     }
// // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // //       throw new UnauthorizedError("Invalid verification token");
// // // //     }
// // // //     return payload as { tenantId: string; phone: string };
// // // //   }

// // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // //   // same reason. customerId is still accepted (the caller already
// // // //   // proved which profile they clicked in the picker) but is no longer
// // // //   // what the session is scoped to - it's only used here to confirm
// // // //   // the click was valid before issuing a session for the whole phone.
// // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // //     const clicked = await customerRepository.findByIdForTenant(
// // // //       tenantId,
// // // //       customerId,
// // // //     );
// // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // //     if (clicked.phone !== payload.phone) {
// // // //       throw new ForbiddenError(
// // // //         "This token doesn't match this profile's phone number",
// // // //       );
// // // //     }

// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone: payload.phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     const sessionToken = jwt.sign(
// // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       token: sessionToken,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // //   // re-running OTP or re-entering the password. This is what
// // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });
// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // //     return profiles.map((c) =>
// // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //     );
// // // //   }

// // // //   // customer-safe branch list. Deliberately exposes only display
// // // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // // //   // staff-only). Shows operationally active branches AND branches
// // // //   // marked "coming_soon" even if they aren't active yet - a new
// // // //   // store being set up is exactly the case that should still be
// // // //   // visible to customers as an announcement, not hidden until it
// // // //   // flips to active.
// // // //   async getBranches(tenantId: string) {
// // // //     const locations = await Location.findAll({
// // // //       where: {
// // // //         tenantId,
// // // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // // //       },
// // // //       order: [["name", "ASC"]],
// // // //     });
// // // //     return locations.map((l) => ({
// // // //       id: l.id,
// // // //       name: l.name,
// // // //       city: l.city,
// // // //       address: l.address,
// // // //       phone: l.phone,
// // // //       imageUrl: l.imageUrl,
// // // //       lat: l.latitude ? Number(l.latitude) : null,
// // // //       lng: l.longitude ? Number(l.longitude) : null,
// // // //       status: l.marketingStatus,
// // // //       openingDate: l.openingDate,
// // // //     }));
// // // //   }

// // // //   // NEW - customer-safe package list for one branch. Built against
// // // //   // the real package.service.ts/Package model, not guessed. Exposes
// // // //   // only what a customer deciding whether to buy needs (name, type,
// // // //   // price, what they get) - deliberately drops createdBy/creatorName
// // // //   // (staff-internal) that the admin-facing toSummary() in
// // // //   // package.service.ts includes. Only active packages, since an
// // // //   // inactive one isn't purchasable and shouldn't be advertised.
// // // //   async getBranchPackages(tenantId: string, locationId: string) {
// // // //     const packages = await Package.findAll({
// // // //       where: { tenantId, locationId, status: "active" },
// // // //       order: [["basePrice", "ASC"]],
// // // //     });
// // // //     return packages.map((p) => ({
// // // //       id: p.id,
// // // //       name: p.name,
// // // //       type: p.type,
// // // //       basePrice: Number(p.basePrice),
// // // //       bonusValue: Number(p.bonusValue),
// // // //       guestCount: p.guestCount,
// // // //       validityDays: p.validityDays,
// // // //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// // // //       validityHours: p.validityHours,
// // // //     }));
// // // //   }

// // // //   // NEW - real transaction history for one profile, built against
// // // //   // the actual WalletTransaction model (not guessed). Deliberately
// // // //   // takes phone from the SESSION, not the request body, and verifies
// // // //   // the requested customerId genuinely belongs to that phone before
// // // //   // touching anything - otherwise one sibling on a shared number
// // // //   // could read another sibling's transaction history by guessing
// // // //   // their customerId. Reversed transactions are excluded: a reversal
// // // //   // means it didn't actually happen, so it shouldn't appear in a
// // // //   // customer-facing history that's meant to explain their current
// // // //   // balance.
// // // //   async getMyTransactions(
// // // //     tenantId: string,
// // // //     phone: string,
// // // //     customerId: string,
// // // //     limit = 30,
// // // //   ) {
// // // //     const customer = await Customer.findOne({
// // // //       where: { id: customerId, tenantId, phone },
// // // //       include: [Card],
// // // //     });
// // // //     if (!customer) {
// // // //       throw new NotFoundError("Profile not found");
// // // //     }

// // // //     const card = (customer as any).Cards?.[0];
// // // //     if (!card) return [];

// // // //     const transactions = await WalletTransaction.findAll({
// // // //       where: { tenantId, cardId: card.id, isReversed: false },
// // // //       order: [["createdAt", "DESC"]],
// // // //       limit,
// // // //     });

// // // //     return transactions.map((t) => ({
// // // //       id: t.id,
// // // //       type: t.type,
// // // //       amountMain: Number(t.amountMain),
// // // //       amountBonus: Number(t.amountBonus),
// // // //       amountTickets: t.amountTickets,
// // // //       finalAmount: Number(t.finalAmount),
// // // //       paymentMode: t.paymentMode,
// // // //       receiptNumber: t.receiptNumber,
// // // //       createdAt: t.createdAt,
// // // //     }));
// // // //   }
// // // // }

// // // // export default new CustomerAuthService();

// // // import jwt from "jsonwebtoken";
// // // import bcrypt from "bcryptjs";
// // // import { Op } from "sequelize";
// // // import otpStore from "./otpStore.service";
// // // import customerRepository from "../repositories/customer.repository";
// // // import Customer from "../db/models/customer";
// // // import Card from "../db/models/card";
// // // import Location from "../db/models/location";
// // // import Package from "../db/models/package";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // //   UnauthorizedError,
// // // } from "../utils/errors/app.error";

// // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // const CUSTOMER_SESSION_DAYS = 30;
// // // const OTP_DELIVERY_BYPASSED = true;

// // // class CustomerAuthService {
// // //   // NEW - the single source of truth for "everything a profile screen
// // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // //   // add a field here once, every caller gets it, instead of four
// // //   // near-duplicate shaping functions drifting apart over time.
// // //   private toProfileSummary(customer: any, location?: Location | null) {
// // //     const card = customer.Cards?.[0];
// // //     return {
// // //       id: customer.id,
// // //       name: customer.name,
// // //       phone: customer.phone,
// // //       email: customer.email,
// // //       dob: customer.dob,
// // //       isVip: customer.isVip,
// // //       hasPassword: !!customer.passwordHash,
// // //       homeBranchId: customer.locationId,
// // //       homeBranchName: location?.name ?? null,
// // //       cardId: card?.id ?? null,
// // //       cardNumber: card?.rfidUid ?? null,
// // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // //       tickets: card ? Number(card.ticketBalance) : 0,
// // //       cardStatus: card?.status ?? null,
// // //     };
// // //   }

// // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // //     if (locationIds.length === 0) return new Map<string, Location>();
// // //     const locations = await Location.findAll({
// // //       where: { id: locationIds, tenantId },
// // //     });
// // //     return new Map(locations.map((l) => [l.id, l]));
// // //   }

// // //   // NEW - powers the smart login flow: check what to show the
// // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // //   // "at least one profile on this phone has a password set" - since
// // //   // login() already succeeds if ANY one profile's password matches
// // //   // (phone-scoped session), that's the correct definition of "can
// // //   // this phone log in with a password right now."
// // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       attributes: ["id", "passwordHash"],
// // //     });
// // //     if (profiles.length === 0) {
// // //       return { exists: false, hasPassword: false };
// // //     }
// // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // //     return { exists: true, hasPassword };
// // //   }

// // //   async requestOtp(tenantId: string, phone: string) {
// // //     // NEW - deliberate reversal of the original "always succeed,
// // //     // never reveal whether a number is registered" design. That
// // //     // design exists to prevent enumeration attacks on normal consumer
// // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // //     // every account is created by staff in person - so "does this
// // //     // number have a GameOn account" isn't sensitive here the way it
// // //     // would be elsewhere. If self-signup is ever added later, this
// // //     // check should be removed - it becomes a real enumeration risk
// // //     // the moment strangers can register accounts of their own.
// // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // //     if (exists === 0) {
// // //       throw new NotFoundError(
// // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // //       );
// // //     }

// // //     const { code } = await otpStore.create(tenantId, phone);
// // //     if (OTP_DELIVERY_BYPASSED) {
// // //       // eslint-disable-next-line no-console
// // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // //       return { devCode: code };
// // //     }
// // //     return { devCode: null };
// // //   }

// // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // //     const result = await otpStore.verify(tenantId, phone, code);

// // //     if (result.lockedOut) {
// // //       throw new ForbiddenError(
// // //         "Too many incorrect attempts - request a new code",
// // //       );
// // //     }
// // //     if (!result.valid) {
// // //       throw new BadRequestError("Incorrect or expired code");
// // //     }

// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     if (profiles.length === 0) {
// // //       return { exists: false, token: null, profiles: [] };
// // //     }

// // //     const token = jwt.sign(
// // //       { tenantId, phone, purpose: "set_password" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       exists: true,
// // //       token,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   async setInitialPassword(
// // //     tenantId: string,
// // //     customerId: string,
// // //     token: string,
// // //     newPassword: string,
// // //   ) {
// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("Password must be at least 8 characters");
// // //     }

// // //     let payload: any;
// // //     try {
// // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // //     } catch {
// // //       throw new UnauthorizedError(
// // //         "Verification expired - verify your number again",
// // //       );
// // //     }
// // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // //       throw new UnauthorizedError("Invalid verification token");
// // //     }

// // //     const customer = await customerRepository.findByIdForTenant(
// // //       tenantId,
// // //       customerId,
// // //     );
// // //     if (!customer) throw new NotFoundError("Customer not found");
// // //     if (customer.phone !== payload.phone) {
// // //       throw new ForbiddenError(
// // //         "This token doesn't match this profile's phone number",
// // //       );
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await customer.update({ passwordHash });

// // //     return { success: true };
// // //   }

// // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // //   // phone and checked the password against only that one, which is
// // //   // wrong the moment a phone has multiple profiles (the exact case
// // //   // this whole system is built around). Now checks the password
// // //   // against every profile on the phone; ANY match proves phone
// // //   // ownership and issues one PHONE-scoped session covering all of
// // //   // them, matching the OTP flow's trust model. Returns every profile,
// // //   // not just the one whose password matched, so the app can show the
// // //   // same picker used after OTP.
// // //   async login(tenantId: string, phone: string, password: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     if (profiles.length === 0) {
// // //       throw new UnauthorizedError("Incorrect phone number or password");
// // //     }

// // //     let matched = false;
// // //     for (const c of profiles) {
// // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // //         matched = true;
// // //         break;
// // //       }
// // //     }
// // //     if (!matched) {
// // //       throw new UnauthorizedError("Incorrect phone number or password");
// // //     }

// // //     const sessionToken = jwt.sign(
// // //       { tenantId, phone, purpose: "customer_session" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       token: sessionToken,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   private verifyOtpToken(tenantId: string, token: string) {
// // //     let payload: any;
// // //     try {
// // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // //     } catch {
// // //       throw new UnauthorizedError(
// // //         "Verification expired - verify your number again",
// // //       );
// // //     }
// // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // //       throw new UnauthorizedError("Invalid verification token");
// // //     }
// // //     return payload as { tenantId: string; phone: string };
// // //   }

// // //   // CHANGED - same phone-scoped session as login() above, for the
// // //   // same reason. customerId is still accepted (the caller already
// // //   // proved which profile they clicked in the picker) but is no longer
// // //   // what the session is scoped to - it's only used here to confirm
// // //   // the click was valid before issuing a session for the whole phone.
// // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // //     const payload = this.verifyOtpToken(tenantId, token);

// // //     const clicked = await customerRepository.findByIdForTenant(
// // //       tenantId,
// // //       customerId,
// // //     );
// // //     if (!clicked) throw new NotFoundError("Customer not found");
// // //     if (clicked.phone !== payload.phone) {
// // //       throw new ForbiddenError(
// // //         "This token doesn't match this profile's phone number",
// // //       );
// // //     }

// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone: payload.phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     const sessionToken = jwt.sign(
// // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       token: sessionToken,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   // NEW - lets the app re-fetch the profile list any time (app
// // //   // relaunch, pull-to-refresh) using only the session token, without
// // //   // re-running OTP or re-entering the password. This is what
// // //   // useAuth()'s `profiles` state should refresh from on app start.
// // //   async getMyProfiles(tenantId: string, phone: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });
// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // //     return profiles.map((c) =>
// // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //     );
// // //   }

// // //   // customer-safe branch list. Deliberately exposes only display
// // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // //   // staff-only). Shows operationally active branches AND branches
// // //   // marked "coming_soon" even if they aren't active yet - a new
// // //   // store being set up is exactly the case that should still be
// // //   // visible to customers as an announcement, not hidden until it
// // //   // flips to active.
// // //   async getBranches(tenantId: string) {
// // //     const locations = await Location.findAll({
// // //       where: {
// // //         tenantId,
// // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // //       },
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return locations.map((l) => ({
// // //       id: l.id,
// // //       name: l.name,
// // //       city: l.city,
// // //       address: l.address,
// // //       phone: l.phone,
// // //       imageUrl: l.imageUrl,
// // //       lat: l.latitude ? Number(l.latitude) : null,
// // //       lng: l.longitude ? Number(l.longitude) : null,
// // //       status: l.marketingStatus,
// // //       openingDate: l.openingDate,
// // //     }));
// // //   }

// // //   // NEW - customer-safe package list for one branch. Built against
// // //   // the real package.service.ts/Package model, not guessed. Exposes
// // //   // only what a customer deciding whether to buy needs (name, type,
// // //   // price, what they get) - deliberately drops createdBy/creatorName
// // //   // (staff-internal) that the admin-facing toSummary() in
// // //   // package.service.ts includes. Only active packages, since an
// // //   // inactive one isn't purchasable and shouldn't be advertised.
// // //   async getBranchPackages(tenantId: string, locationId: string) {
// // //     const packages = await Package.findAll({
// // //       where: { tenantId, locationId, status: "active" },
// // //       order: [["basePrice", "ASC"]],
// // //     });
// // //     return packages.map((p) => ({
// // //       id: p.id,
// // //       name: p.name,
// // //       type: p.type,
// // //       basePrice: Number(p.basePrice),
// // //       bonusValue: Number(p.bonusValue),
// // //       guestCount: p.guestCount,
// // //       validityDays: p.validityDays,
// // //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// // //       validityHours: p.validityHours,
// // //     }));
// // //   }

// // //   // NEW - real transaction history for one profile, built against
// // //   // the actual WalletTransaction model (not guessed). Deliberately
// // //   // takes phone from the SESSION, not the request body, and verifies
// // //   // the requested customerId genuinely belongs to that phone before
// // //   // touching anything - otherwise one sibling on a shared number
// // //   // could read another sibling's transaction history by guessing
// // //   // their customerId. Reversed transactions are excluded: a reversal
// // //   // means it didn't actually happen, so it shouldn't appear in a
// // //   // customer-facing history that's meant to explain their current
// // //   // balance.
// // //   async getMyTransactions(
// // //     tenantId: string,
// // //     phone: string,
// // //     customerId: string,
// // //     limit = 30,
// // //   ) {
// // //     const customer = await Customer.findOne({
// // //       where: { id: customerId, tenantId, phone },
// // //       include: [Card],
// // //     });
// // //     if (!customer) {
// // //       throw new NotFoundError("Profile not found");
// // //     }

// // //     const card = (customer as any).Cards?.[0];
// // //     if (!card) return [];

// // //     const transactions = await WalletTransaction.findAll({
// // //       where: { tenantId, cardId: card.id, isReversed: false },
// // //       order: [["createdAt", "DESC"]],
// // //       limit,
// // //     });

// // //     // NEW - branch name for the receipt screen. locationId already
// // //     // exists on every transaction; just resolving it to a display
// // //     // name here rather than making the mobile app do a second lookup
// // //     // against the branches list for every receipt.
// // //     const locationIds = [...new Set(transactions.map((t) => t.locationId))];
// // //     const locations =
// // //       locationIds.length > 0
// // //         ? await Location.findAll({ where: { id: locationIds, tenantId } })
// // //         : [];
// // //     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

// // //     return transactions.map((t) => ({
// // //       id: t.id,
// // //       type: t.type,
// // //       amountMain: Number(t.amountMain),
// // //       amountBonus: Number(t.amountBonus),
// // //       amountTickets: t.amountTickets,
// // //       finalAmount: Number(t.finalAmount),
// // //       paymentMode: t.paymentMode,
// // //       receiptNumber: t.receiptNumber,
// // //       branchName: locationMap.get(t.locationId) ?? null,
// // //       createdAt: t.createdAt,
// // //     }));
// // //   }

// // //   // NEW - one specific transaction, for the receipt/detail screen.
// // //   // Ownership check deliberately avoids assuming Card has a
// // //   // customerId field I haven't actually confirmed - instead it
// // //   // reuses the same Customer->Card include pattern already
// // //   // established elsewhere in this file (verifyOtp, login) to fetch
// // //   // every card this phone legitimately owns, then checks the
// // //   // transaction's cardId against that set. A transaction id can't be
// // //   // used to read someone else's receipt this way.
// // //   async getMyTransactionById(
// // //     tenantId: string,
// // //     phone: string,
// // //     transactionId: string,
// // //   ) {
// // //     const transaction = await WalletTransaction.findOne({
// // //       where: { id: transactionId, tenantId, isReversed: false },
// // //     });
// // //     if (!transaction) {
// // //       throw new NotFoundError("Transaction not found");
// // //     }

// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //     });
// // //     const ownedCardIds = new Set(
// // //       profiles.flatMap((c) =>
// // //         ((c as any).Cards ?? []).map((card: any) => card.id),
// // //       ),
// // //     );
// // //     if (!ownedCardIds.has(transaction.cardId)) {
// // //       throw new NotFoundError("Transaction not found");
// // //     }

// // //     const [card, location] = await Promise.all([
// // //       Card.findOne({ where: { id: transaction.cardId, tenantId } }),
// // //       Location.findOne({ where: { id: transaction.locationId, tenantId } }),
// // //     ]);

// // //     return {
// // //       id: transaction.id,
// // //       type: transaction.type,
// // //       amountMain: Number(transaction.amountMain),
// // //       amountBonus: Number(transaction.amountBonus),
// // //       amountTickets: transaction.amountTickets,
// // //       finalAmount: Number(transaction.finalAmount),
// // //       paymentMode: transaction.paymentMode,
// // //       receiptNumber: transaction.receiptNumber,
// // //       branchName: location?.name ?? null,
// // //       cardNumber: card?.rfidUid ?? null,
// // //       balanceAfterMain: Number(transaction.balanceAfterMain),
// // //       balanceAfterBonus: Number(transaction.balanceAfterBonus),
// // //       createdAt: transaction.createdAt,
// // //     };
// // //   }
// // // }

// // // export default new CustomerAuthService();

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
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// //   UnauthorizedError,
// // } from "../utils/errors/app.error";

// // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // const CUSTOMER_SESSION_DAYS = 30;
// // const OTP_DELIVERY_BYPASSED = true;

// // class CustomerAuthService {
// //   // NEW - the single source of truth for "everything a profile screen
// //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// //   // AND getMyProfiles below, so all four stay in sync automatically -
// //   // add a field here once, every caller gets it, instead of four
// //   // near-duplicate shaping functions drifting apart over time.
// //   private toProfileSummary(customer: any, location?: Location | null) {
// //     const card = customer.Cards?.[0];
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
// //       // NEW - the real breakdown, not just the sum. balance stays as
// //       // the total for anything that only needs "how much money" at a
// //       // glance; mainBalance/bonusBalance are the actual confirmed
// //       // Card columns for anywhere that needs to show them separately.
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

// //   // NEW - powers the smart login flow: check what to show the
// //   // customer BEFORE committing to sending an OTP. hasPassword means
// //   // "at least one profile on this phone has a password set" - since
// //   // login() already succeeds if ANY one profile's password matches
// //   // (phone-scoped session), that's the correct definition of "can
// //   // this phone log in with a password right now."
// //   async checkPhoneStatus(tenantId: string, phone: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
// //       attributes: ["id", "passwordHash"],
// //     });
// //     if (profiles.length === 0) {
// //       return { exists: false, hasPassword: false };
// //     }
// //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// //     return { exists: true, hasPassword };
// //   }

// //   async requestOtp(tenantId: string, phone: string) {
// //     // NEW - deliberate reversal of the original "always succeed,
// //     // never reveal whether a number is registered" design. That
// //     // design exists to prevent enumeration attacks on normal consumer
// //     // apps with self-signup. GameOn has NO self-signup path at all -
// //     // every account is created by staff in person - so "does this
// //     // number have a GameOn account" isn't sensitive here the way it
// //     // would be elsewhere. If self-signup is ever added later, this
// //     // check should be removed - it becomes a real enumeration risk
// //     // the moment strangers can register accounts of their own.
// //     const exists = await Customer.count({ where: { tenantId, phone } });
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
// //       where: { tenantId, phone },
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

// //   // CHANGED - was single-profile: found ONE arbitrary match on this
// //   // phone and checked the password against only that one, which is
// //   // wrong the moment a phone has multiple profiles (the exact case
// //   // this whole system is built around). Now checks the password
// //   // against every profile on the phone; ANY match proves phone
// //   // ownership and issues one PHONE-scoped session covering all of
// //   // them, matching the OTP flow's trust model. Returns every profile,
// //   // not just the one whose password matched, so the app can show the
// //   // same picker used after OTP.
// //   async login(tenantId: string, phone: string, password: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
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

// //   // CHANGED - same phone-scoped session as login() above, for the
// //   // same reason. customerId is still accepted (the caller already
// //   // proved which profile they clicked in the picker) but is no longer
// //   // what the session is scoped to - it's only used here to confirm
// //   // the click was valid before issuing a session for the whole phone.
// //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// //     const payload = this.verifyOtpToken(tenantId, token);

// //     const clicked = await customerRepository.findByIdForTenant(
// //       tenantId,
// //       customerId,
// //     );
// //     if (!clicked) throw new NotFoundError("Customer not found");
// //     if (clicked.phone !== payload.phone) {
// //       throw new ForbiddenError(
// //         "This token doesn't match this profile's phone number",
// //       );
// //     }

// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone: payload.phone },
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

// //   // NEW - lets the app re-fetch the profile list any time (app
// //   // relaunch, pull-to-refresh) using only the session token, without
// //   // re-running OTP or re-entering the password. This is what
// //   // useAuth()'s `profiles` state should refresh from on app start.
// //   async getMyProfiles(tenantId: string, phone: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
// //       include: [Card],
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// //     return profiles.map((c) =>
// //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// //     );
// //   }

// //   // customer-safe branch list. Deliberately exposes only display
// //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// //   // staff-only). Shows operationally active branches AND branches
// //   // marked "coming_soon" even if they aren't active yet - a new
// //   // store being set up is exactly the case that should still be
// //   // visible to customers as an announcement, not hidden until it
// //   // flips to active.
// //   async getBranches(tenantId: string) {
// //     const locations = await Location.findAll({
// //       where: {
// //         tenantId,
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
// //     }));
// //   }

// //   // NEW - customer-safe package list for one branch. Built against
// //   // the real package.service.ts/Package model, not guessed. Exposes
// //   // only what a customer deciding whether to buy needs (name, type,
// //   // price, what they get) - deliberately drops createdBy/creatorName
// //   // (staff-internal) that the admin-facing toSummary() in
// //   // package.service.ts includes. Only active packages, since an
// //   // inactive one isn't purchasable and shouldn't be advertised.
// //   async getBranchPackages(tenantId: string, locationId: string) {
// //     const packages = await Package.findAll({
// //       where: { tenantId, locationId, status: "active" },
// //       order: [["basePrice", "ASC"]],
// //     });
// //     return packages.map((p) => ({
// //       id: p.id,
// //       name: p.name,
// //       type: p.type,
// //       basePrice: Number(p.basePrice),
// //       bonusValue: Number(p.bonusValue),
// //       guestCount: p.guestCount,
// //       validityDays: p.validityDays,
// //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// //       validityHours: p.validityHours,
// //     }));
// //   }

// //   // NEW - real transaction history for one profile, built against
// //   // the actual WalletTransaction model (not guessed). Deliberately
// //   // takes phone from the SESSION, not the request body, and verifies
// //   // the requested customerId genuinely belongs to that phone before
// //   // touching anything - otherwise one sibling on a shared number
// //   // could read another sibling's transaction history by guessing
// //   // their customerId. Reversed transactions are excluded: a reversal
// //   // means it didn't actually happen, so it shouldn't appear in a
// //   // customer-facing history that's meant to explain their current
// //   // balance.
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

// //     const card = (customer as any).Cards?.[0];
// //     if (!card) return [];

// //     const transactions = await WalletTransaction.findAll({
// //       where: { tenantId, cardId: card.id, isReversed: false },
// //       order: [["createdAt", "DESC"]],
// //       limit,
// //     });

// //     // NEW - branch name for the receipt screen. locationId already
// //     // exists on every transaction; just resolving it to a display
// //     // name here rather than making the mobile app do a second lookup
// //     // against the branches list for every receipt.
// //     const locationIds = [...new Set(transactions.map((t) => t.locationId))];
// //     const locations =
// //       locationIds.length > 0
// //         ? await Location.findAll({ where: { id: locationIds, tenantId } })
// //         : [];
// //     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

// //     return transactions.map((t) => ({
// //       id: t.id,
// //       type: t.type,
// //       amountMain: Number(t.amountMain),
// //       amountBonus: Number(t.amountBonus),
// //       amountTickets: t.amountTickets,
// //       finalAmount: Number(t.finalAmount),
// //       paymentMode: t.paymentMode,
// //       receiptNumber: t.receiptNumber,
// //       branchName: locationMap.get(t.locationId) ?? null,
// //       createdAt: t.createdAt,
// //     }));
// //   }

// //   // NEW - one specific transaction, for the receipt/detail screen.
// //   // Ownership check deliberately avoids assuming Card has a
// //   // customerId field I haven't actually confirmed - instead it
// //   // reuses the same Customer->Card include pattern already
// //   // established elsewhere in this file (verifyOtp, login) to fetch
// //   // every card this phone legitimately owns, then checks the
// //   // transaction's cardId against that set. A transaction id can't be
// //   // used to read someone else's receipt this way.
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

// //     return {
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
// //       balanceAfterMain: Number(transaction.balanceAfterMain),
// //       balanceAfterBonus: Number(transaction.balanceAfterBonus),
// //       createdAt: transaction.createdAt,
// //     };
// //   }
// // }

// // export default new CustomerAuthService();

// // // // // // // // import jwt from "jsonwebtoken";
// // // // // // // // import bcrypt from "bcryptjs";
// // // // // // // // import otpStore from "./otpStore.service";
// // // // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // // // import Customer from "../db/models/customer";
// // // // // // // // import Card from "../db/models/card";
// // // // // // // // import {
// // // // // // // //   BadRequestError,
// // // // // // // //   ForbiddenError,
// // // // // // // //   NotFoundError,
// // // // // // // //   UnauthorizedError,
// // // // // // // // } from "../utils/errors/app.error";

// // // // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10; // window to set a password after verifying

// // // // // // // // // Separate secret from staff JWTs on purpose - a leaked customer token
// // // // // // // // // should never be usable against staff-only routes, and vice versa.
// // // // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // // // const CUSTOMER_SESSION_DAYS = 30;

// // // // // // // // // NO SMS PROVIDER WIRED YET - this is the one thing bypassed on
// // // // // // // // // purpose. OTP storage/expiry/attempt-limiting is now the real,
// // // // // // // // // production design (Redis primary via otpStore.service.ts, MySQL
// // // // // // // // // fallback) - only the "text it to the phone" step is missing. To go
// // // // // // // // // live with real SMS later: add a real send() call inside
// // // // // // // // // requestOtp() below and delete the `devCode` field from its return
// // // // // // // // // value - nothing else in this file, the controller, or the frontend
// // // // // // // // // needs to change.
// // // // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // // // class CustomerAuthService {
// // // // // // // //   // Step 1 - generate and store an OTP exactly like the real thing
// // // // // // // //   // will (Redis-backed, 5-minute TTL, 5-attempt lockout). With
// // // // // // // //   // OTP_DELIVERY_BYPASSED true, the plain code is handed back in the
// // // // // // // //   // return value instead of being texted.
// // // // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // // // //     const { code } = await otpStore.create(tenantId, phone);

// // // // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // // // //       // eslint-disable-next-line no-console
// // // // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // // // //       return { devCode: code };
// // // // // // // //     }

// // // // // // // //     // await smsService.send(phone, `Your GameOn verification code is ${code}...`);
// // // // // // // //     return { devCode: null };
// // // // // // // //   }

// // // // // // // //   // Step 2 - verify the code, then report back everything the
// // // // // // // //   // frontend's profile-picker / password-setup steps need in one call.
// // // // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // // // //     if (result.lockedOut) {
// // // // // // // //       throw new ForbiddenError(
// // // // // // // //         "Too many incorrect attempts - request a new code",
// // // // // // // //       );
// // // // // // // //     }
// // // // // // // //     if (!result.valid) {
// // // // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // // // //     }

// // // // // // // //     const profiles = await Customer.findAll({
// // // // // // // //       where: { tenantId, phone },
// // // // // // // //       include: [Card],
// // // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // // //     });

// // // // // // // //     if (profiles.length === 0) {
// // // // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // // // //     }

// // // // // // // //     // Short-lived proof-of-verification token, NOT a session token -
// // // // // // // //     // it can only ever be used for setInitialPassword below, never to
// // // // // // // //     // access /customer/me or any other authenticated route. Stateless
// // // // // // // //     // JWT on purpose, so this step doesn't need its own Redis/MySQL
// // // // // // // //     // record at all - the OTP itself was already consumed by
// // // // // // // //     // otpStore.verify() above.
// // // // // // // //     const token = jwt.sign(
// // // // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // // // //     );

// // // // // // // //     return {
// // // // // // // //       exists: true,
// // // // // // // //       token,
// // // // // // // //       profiles: profiles.map((c) => ({
// // // // // // // //         id: c.id,
// // // // // // // //         name: c.name,
// // // // // // // //         cardNumber: (c as any).Cards?.[0]?.rfidUid ?? null,
// // // // // // // //         balance: (c as any).Cards?.[0]
// // // // // // // //           ? Number((c as any).Cards[0].mainBalance) +
// // // // // // // //             Number((c as any).Cards[0].bonusBalance)
// // // // // // // //           : 0,
// // // // // // // //         isVip: c.isVip,
// // // // // // // //         hasPassword: !!c.passwordHash,
// // // // // // // //       })),
// // // // // // // //     };
// // // // // // // //   }

// // // // // // // //   // Step 3 (first-time only) - set a password using the OTP-verified
// // // // // // // //   // token as proof of ownership, since there's no session yet.
// // // // // // // //   async setInitialPassword(
// // // // // // // //     tenantId: string,
// // // // // // // //     customerId: string,
// // // // // // // //     token: string,
// // // // // // // //     newPassword: string,
// // // // // // // //   ) {
// // // // // // // //     if (newPassword.length < 8) {
// // // // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // // // //     }

// // // // // // // //     let payload: any;
// // // // // // // //     try {
// // // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // // //     } catch {
// // // // // // // //       throw new UnauthorizedError(
// // // // // // // //         "Verification expired - verify your number again",
// // // // // // // //       );
// // // // // // // //     }
// // // // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // // //     }

// // // // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // // // //       tenantId,
// // // // // // // //       customerId,
// // // // // // // //     );
// // // // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // // // //     if (customer.phone !== payload.phone) {
// // // // // // // //       throw new ForbiddenError(
// // // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // // //       );
// // // // // // // //     }

// // // // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // // // //     await customer.update({ passwordHash });

// // // // // // // //     return { success: true };
// // // // // // // //   }

// // // // // // // //   // Step 4 - the normal returning-user path.
// // // // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // // // //     const customer = await customerRepository.findByPhoneForTenant(
// // // // // // // //       tenantId,
// // // // // // // //       phone,
// // // // // // // //     );
// // // // // // // //     if (!customer || !customer.passwordHash) {
// // // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // // //     }
// // // // // // // //     const valid = await bcrypt.compare(password, customer.passwordHash);
// // // // // // // //     if (!valid) {
// // // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // // //     }

// // // // // // // //     const sessionToken = jwt.sign(
// // // // // // // //       { tenantId, customerId: customer.id, purpose: "customer_session" },
// // // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // // //     );

// // // // // // // //     return {
// // // // // // // //       token: sessionToken,
// // // // // // // //       customer: { id: customer.id, name: customer.name, phone: customer.phone },
// // // // // // // //     };
// // // // // // // //   }
// // // // // // // // }

// // // // // // // // export default new CustomerAuthService();

// // // // // // // import jwt from "jsonwebtoken";
// // // // // // // import bcrypt from "bcryptjs";
// // // // // // // import otpStore from "./otpStore.service";
// // // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // // import Customer from "../db/models/customer";
// // // // // // // import Card from "../db/models/card";
// // // // // // // import Location from "../db/models/location";
// // // // // // // import {
// // // // // // //   BadRequestError,
// // // // // // //   ForbiddenError,
// // // // // // //   NotFoundError,
// // // // // // //   UnauthorizedError,
// // // // // // // } from "../utils/errors/app.error";

// // // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // // class CustomerAuthService {
// // // // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // // // //   // add a field here once, every caller gets it, instead of four
// // // // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // // // //     const card = customer.Cards?.[0];
// // // // // // //     return {
// // // // // // //       id: customer.id,
// // // // // // //       name: customer.name,
// // // // // // //       phone: customer.phone,
// // // // // // //       email: customer.email,
// // // // // // //       dob: customer.dob,
// // // // // // //       isVip: customer.isVip,
// // // // // // //       hasPassword: !!customer.passwordHash,
// // // // // // //       homeBranchId: customer.locationId,
// // // // // // //       homeBranchName: location?.name ?? null,
// // // // // // //       cardId: card?.id ?? null,
// // // // // // //       cardNumber: card?.rfidUid ?? null,
// // // // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // // // //       cardStatus: card?.status ?? null,
// // // // // // //     };
// // // // // // //   }

// // // // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // // // //     const locations = await Location.findAll({
// // // // // // //       where: { id: locationIds, tenantId },
// // // // // // //     });
// // // // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // // // //   }

// // // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // // // //     // never reveal whether a number is registered" design. That
// // // // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // // // //     // every account is created by staff in person - so "does this
// // // // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // // // //     // check should be removed - it becomes a real enumeration risk
// // // // // // //     // the moment strangers can register accounts of their own.
// // // // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // // // //     if (exists === 0) {
// // // // // // //       throw new NotFoundError(
// // // // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // // // //       );
// // // // // // //     }

// // // // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // // //       // eslint-disable-next-line no-console
// // // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // // //       return { devCode: code };
// // // // // // //     }
// // // // // // //     return { devCode: null };
// // // // // // //   }

// // // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // // //     if (result.lockedOut) {
// // // // // // //       throw new ForbiddenError(
// // // // // // //         "Too many incorrect attempts - request a new code",
// // // // // // //       );
// // // // // // //     }
// // // // // // //     if (!result.valid) {
// // // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // // //     }

// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });

// // // // // // //     if (profiles.length === 0) {
// // // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // // //     }

// // // // // // //     const token = jwt.sign(
// // // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // // //     );

// // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // //     return {
// // // // // // //       exists: true,
// // // // // // //       token,
// // // // // // //       profiles: profiles.map((c) =>
// // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // //       ),
// // // // // // //     };
// // // // // // //   }

// // // // // // //   async setInitialPassword(
// // // // // // //     tenantId: string,
// // // // // // //     customerId: string,
// // // // // // //     token: string,
// // // // // // //     newPassword: string,
// // // // // // //   ) {
// // // // // // //     if (newPassword.length < 8) {
// // // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // // //     }

// // // // // // //     let payload: any;
// // // // // // //     try {
// // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // //     } catch {
// // // // // // //       throw new UnauthorizedError(
// // // // // // //         "Verification expired - verify your number again",
// // // // // // //       );
// // // // // // //     }
// // // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // //     }

// // // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // // //       tenantId,
// // // // // // //       customerId,
// // // // // // //     );
// // // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // // //     if (customer.phone !== payload.phone) {
// // // // // // //       throw new ForbiddenError(
// // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // //       );
// // // // // // //     }

// // // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // // //     await customer.update({ passwordHash });

// // // // // // //     return { success: true };
// // // // // // //   }

// // // // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // // // //   // phone and checked the password against only that one, which is
// // // // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // // // //   // this whole system is built around). Now checks the password
// // // // // // //   // against every profile on the phone; ANY match proves phone
// // // // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // // // //   // not just the one whose password matched, so the app can show the
// // // // // // //   // same picker used after OTP.
// // // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });

// // // // // // //     if (profiles.length === 0) {
// // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // //     }

// // // // // // //     let matched = false;
// // // // // // //     for (const c of profiles) {
// // // // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // // // //         matched = true;
// // // // // // //         break;
// // // // // // //       }
// // // // // // //     }
// // // // // // //     if (!matched) {
// // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // //     }

// // // // // // //     const sessionToken = jwt.sign(
// // // // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // //     );

// // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // //     return {
// // // // // // //       token: sessionToken,
// // // // // // //       profiles: profiles.map((c) =>
// // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // //       ),
// // // // // // //     };
// // // // // // //   }

// // // // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // // // //     let payload: any;
// // // // // // //     try {
// // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // //     } catch {
// // // // // // //       throw new UnauthorizedError(
// // // // // // //         "Verification expired - verify your number again",
// // // // // // //       );
// // // // // // //     }
// // // // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // //     }
// // // // // // //     return payload as { tenantId: string; phone: string };
// // // // // // //   }

// // // // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // // // //   // same reason. customerId is still accepted (the caller already
// // // // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // // // //   // what the session is scoped to - it's only used here to confirm
// // // // // // //   // the click was valid before issuing a session for the whole phone.
// // // // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // // // //       tenantId,
// // // // // // //       customerId,
// // // // // // //     );
// // // // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // // // //     if (clicked.phone !== payload.phone) {
// // // // // // //       throw new ForbiddenError(
// // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // //       );
// // // // // // //     }

// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone: payload.phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });

// // // // // // //     const sessionToken = jwt.sign(
// // // // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // //     );

// // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // // //     return {
// // // // // // //       token: sessionToken,
// // // // // // //       profiles: profiles.map((c) =>
// // // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // //       ),
// // // // // // //     };
// // // // // // //   }

// // // // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // // // //   // re-running OTP or re-entering the password. This is what
// // // // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });
// // // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // // // //     return profiles.map((c) =>
// // // // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // // //     );
// // // // // // //   }

// // // // // // //   // NEW - customer-safe branch list. Deliberately exposes only
// // // // // // //   // display fields (no GSTIN, receipt settings, VIP threshold, or
// // // // // // //   // anything staff-only) and only ACTIVE branches - a customer has no
// // // // // // //   // reason to see an inactive/closed one.
// // // // // // //   async getBranches(tenantId: string) {
// // // // // // //     const locations = await Location.findAll({
// // // // // // //       where: { tenantId, status: "active" },
// // // // // // //       order: [["name", "ASC"]],
// // // // // // //     });
// // // // // // //     return locations.map((l) => ({
// // // // // // //       id: l.id,
// // // // // // //       name: l.name,
// // // // // // //       city: l.city,
// // // // // // //       address: l.address,
// // // // // // //       phone: l.phone,
// // // // // // //     }));
// // // // // // //   }
// // // // // // // }

// // // // // // // export default new CustomerAuthService();

// // // // // // import jwt from "jsonwebtoken";
// // // // // // import bcrypt from "bcryptjs";
// // // // // // import otpStore from "./otpStore.service";
// // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // import Customer from "../db/models/customer";
// // // // // // import Card from "../db/models/card";
// // // // // // import Location from "../db/models/location";
// // // // // // import {
// // // // // //   BadRequestError,
// // // // // //   ForbiddenError,
// // // // // //   NotFoundError,
// // // // // //   UnauthorizedError,
// // // // // // } from "../utils/errors/app.error";

// // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // class CustomerAuthService {
// // // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // // //   // add a field here once, every caller gets it, instead of four
// // // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // // //     const card = customer.Cards?.[0];
// // // // // //     return {
// // // // // //       id: customer.id,
// // // // // //       name: customer.name,
// // // // // //       phone: customer.phone,
// // // // // //       email: customer.email,
// // // // // //       dob: customer.dob,
// // // // // //       isVip: customer.isVip,
// // // // // //       hasPassword: !!customer.passwordHash,
// // // // // //       homeBranchId: customer.locationId,
// // // // // //       homeBranchName: location?.name ?? null,
// // // // // //       cardId: card?.id ?? null,
// // // // // //       cardNumber: card?.rfidUid ?? null,
// // // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // // //       cardStatus: card?.status ?? null,
// // // // // //     };
// // // // // //   }

// // // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // // //     const locations = await Location.findAll({
// // // // // //       where: { id: locationIds, tenantId },
// // // // // //     });
// // // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // // //   }

// // // // // //   // NEW - powers the smart login flow: check what to show the
// // // // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // // // //   // "at least one profile on this phone has a password set" - since
// // // // // //   // login() already succeeds if ANY one profile's password matches
// // // // // //   // (phone-scoped session), that's the correct definition of "can
// // // // // //   // this phone log in with a password right now."
// // // // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       attributes: ["id", "passwordHash"],
// // // // // //     });
// // // // // //     if (profiles.length === 0) {
// // // // // //       return { exists: false, hasPassword: false };
// // // // // //     }
// // // // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // // // //     return { exists: true, hasPassword };
// // // // // //   }

// // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // // //     // never reveal whether a number is registered" design. That
// // // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // // //     // every account is created by staff in person - so "does this
// // // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // // //     // check should be removed - it becomes a real enumeration risk
// // // // // //     // the moment strangers can register accounts of their own.
// // // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // // //     if (exists === 0) {
// // // // // //       throw new NotFoundError(
// // // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // // //       );
// // // // // //     }

// // // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // //       // eslint-disable-next-line no-console
// // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // //       return { devCode: code };
// // // // // //     }
// // // // // //     return { devCode: null };
// // // // // //   }

// // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // //     if (result.lockedOut) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "Too many incorrect attempts - request a new code",
// // // // // //       );
// // // // // //     }
// // // // // //     if (!result.valid) {
// // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // //     }

// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     if (profiles.length === 0) {
// // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // //     }

// // // // // //     const token = jwt.sign(
// // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       exists: true,
// // // // // //       token,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   async setInitialPassword(
// // // // // //     tenantId: string,
// // // // // //     customerId: string,
// // // // // //     token: string,
// // // // // //     newPassword: string,
// // // // // //   ) {
// // // // // //     if (newPassword.length < 8) {
// // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // //     }

// // // // // //     let payload: any;
// // // // // //     try {
// // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // //     } catch {
// // // // // //       throw new UnauthorizedError(
// // // // // //         "Verification expired - verify your number again",
// // // // // //       );
// // // // // //     }
// // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // //     }

// // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // //       tenantId,
// // // // // //       customerId,
// // // // // //     );
// // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // //     if (customer.phone !== payload.phone) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "This token doesn't match this profile's phone number",
// // // // // //       );
// // // // // //     }

// // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // //     await customer.update({ passwordHash });

// // // // // //     return { success: true };
// // // // // //   }

// // // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // // //   // phone and checked the password against only that one, which is
// // // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // // //   // this whole system is built around). Now checks the password
// // // // // //   // against every profile on the phone; ANY match proves phone
// // // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // // //   // not just the one whose password matched, so the app can show the
// // // // // //   // same picker used after OTP.
// // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     if (profiles.length === 0) {
// // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // //     }

// // // // // //     let matched = false;
// // // // // //     for (const c of profiles) {
// // // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // // //         matched = true;
// // // // // //         break;
// // // // // //       }
// // // // // //     }
// // // // // //     if (!matched) {
// // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // //     }

// // // // // //     const sessionToken = jwt.sign(
// // // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       token: sessionToken,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // // //     let payload: any;
// // // // // //     try {
// // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // //     } catch {
// // // // // //       throw new UnauthorizedError(
// // // // // //         "Verification expired - verify your number again",
// // // // // //       );
// // // // // //     }
// // // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // //     }
// // // // // //     return payload as { tenantId: string; phone: string };
// // // // // //   }

// // // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // // //   // same reason. customerId is still accepted (the caller already
// // // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // // //   // what the session is scoped to - it's only used here to confirm
// // // // // //   // the click was valid before issuing a session for the whole phone.
// // // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // // //       tenantId,
// // // // // //       customerId,
// // // // // //     );
// // // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // // //     if (clicked.phone !== payload.phone) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "This token doesn't match this profile's phone number",
// // // // // //       );
// // // // // //     }

// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone: payload.phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     const sessionToken = jwt.sign(
// // // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       token: sessionToken,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // // //   // re-running OTP or re-entering the password. This is what
// // // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });
// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // // //     return profiles.map((c) =>
// // // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //     );
// // // // // //   }

// // // // // //   // NEW - customer-safe branch list. Deliberately exposes only
// // // // // //   // display fields (no GSTIN, receipt settings, VIP threshold, or
// // // // // //   // anything staff-only) and only ACTIVE branches - a customer has no
// // // // // //   // reason to see an inactive/closed one.
// // // // // //   async getBranches(tenantId: string) {
// // // // // //     const locations = await Location.findAll({
// // // // // //       where: { tenantId, status: "active" },
// // // // // //       order: [["name", "ASC"]],
// // // // // //     });
// // // // // //     return locations.map((l) => ({
// // // // // //       id: l.id,
// // // // // //       name: l.name,
// // // // // //       city: l.city,
// // // // // //       address: l.address,
// // // // // //       phone: l.phone,
// // // // // //     }));
// // // // // //   }
// // // // // // }

// // // // // // export default new CustomerAuthService();

// // // // // import jwt from "jsonwebtoken";
// // // // // import bcrypt from "bcryptjs";
// // // // // import { Op } from "sequelize";
// // // // // import otpStore from "./otpStore.service";
// // // // // import customerRepository from "../repositories/customer.repository";
// // // // // import Customer from "../db/models/customer";
// // // // // import Card from "../db/models/card";
// // // // // import Location from "../db/models/location";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // //   NotFoundError,
// // // // //   UnauthorizedError,
// // // // // } from "../utils/errors/app.error";

// // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // class CustomerAuthService {
// // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // //   // add a field here once, every caller gets it, instead of four
// // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // //     const card = customer.Cards?.[0];
// // // // //     return {
// // // // //       id: customer.id,
// // // // //       name: customer.name,
// // // // //       phone: customer.phone,
// // // // //       email: customer.email,
// // // // //       dob: customer.dob,
// // // // //       isVip: customer.isVip,
// // // // //       hasPassword: !!customer.passwordHash,
// // // // //       homeBranchId: customer.locationId,
// // // // //       homeBranchName: location?.name ?? null,
// // // // //       cardId: card?.id ?? null,
// // // // //       cardNumber: card?.rfidUid ?? null,
// // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // //       cardStatus: card?.status ?? null,
// // // // //     };
// // // // //   }

// // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // //     const locations = await Location.findAll({
// // // // //       where: { id: locationIds, tenantId },
// // // // //     });
// // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // //   }

// // // // //   // NEW - powers the smart login flow: check what to show the
// // // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // // //   // "at least one profile on this phone has a password set" - since
// // // // //   // login() already succeeds if ANY one profile's password matches
// // // // //   // (phone-scoped session), that's the correct definition of "can
// // // // //   // this phone log in with a password right now."
// // // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       attributes: ["id", "passwordHash"],
// // // // //     });
// // // // //     if (profiles.length === 0) {
// // // // //       return { exists: false, hasPassword: false };
// // // // //     }
// // // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // // //     return { exists: true, hasPassword };
// // // // //   }

// // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // //     // never reveal whether a number is registered" design. That
// // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // //     // every account is created by staff in person - so "does this
// // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // //     // check should be removed - it becomes a real enumeration risk
// // // // //     // the moment strangers can register accounts of their own.
// // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // //     if (exists === 0) {
// // // // //       throw new NotFoundError(
// // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // //       );
// // // // //     }

// // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // //       // eslint-disable-next-line no-console
// // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // //       return { devCode: code };
// // // // //     }
// // // // //     return { devCode: null };
// // // // //   }

// // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // //     if (result.lockedOut) {
// // // // //       throw new ForbiddenError(
// // // // //         "Too many incorrect attempts - request a new code",
// // // // //       );
// // // // //     }
// // // // //     if (!result.valid) {
// // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // //     }

// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     if (profiles.length === 0) {
// // // // //       return { exists: false, token: null, profiles: [] };
// // // // //     }

// // // // //     const token = jwt.sign(
// // // // //       { tenantId, phone, purpose: "set_password" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       exists: true,
// // // // //       token,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   async setInitialPassword(
// // // // //     tenantId: string,
// // // // //     customerId: string,
// // // // //     token: string,
// // // // //     newPassword: string,
// // // // //   ) {
// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // //     }

// // // // //     let payload: any;
// // // // //     try {
// // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError(
// // // // //         "Verification expired - verify your number again",
// // // // //       );
// // // // //     }
// // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // //     }

// // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // //       tenantId,
// // // // //       customerId,
// // // // //     );
// // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // //     if (customer.phone !== payload.phone) {
// // // // //       throw new ForbiddenError(
// // // // //         "This token doesn't match this profile's phone number",
// // // // //       );
// // // // //     }

// // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // //     await customer.update({ passwordHash });

// // // // //     return { success: true };
// // // // //   }

// // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // //   // phone and checked the password against only that one, which is
// // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // //   // this whole system is built around). Now checks the password
// // // // //   // against every profile on the phone; ANY match proves phone
// // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // //   // not just the one whose password matched, so the app can show the
// // // // //   // same picker used after OTP.
// // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     if (profiles.length === 0) {
// // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // //     }

// // // // //     let matched = false;
// // // // //     for (const c of profiles) {
// // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // //         matched = true;
// // // // //         break;
// // // // //       }
// // // // //     }
// // // // //     if (!matched) {
// // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // //     }

// // // // //     const sessionToken = jwt.sign(
// // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       token: sessionToken,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // //     let payload: any;
// // // // //     try {
// // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError(
// // // // //         "Verification expired - verify your number again",
// // // // //       );
// // // // //     }
// // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // //     }
// // // // //     return payload as { tenantId: string; phone: string };
// // // // //   }

// // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // //   // same reason. customerId is still accepted (the caller already
// // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // //   // what the session is scoped to - it's only used here to confirm
// // // // //   // the click was valid before issuing a session for the whole phone.
// // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // //       tenantId,
// // // // //       customerId,
// // // // //     );
// // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // //     if (clicked.phone !== payload.phone) {
// // // // //       throw new ForbiddenError(
// // // // //         "This token doesn't match this profile's phone number",
// // // // //       );
// // // // //     }

// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone: payload.phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     const sessionToken = jwt.sign(
// // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       token: sessionToken,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // //   // re-running OTP or re-entering the password. This is what
// // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });
// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // //     return profiles.map((c) =>
// // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //     );
// // // // //   }

// // // // //   // customer-safe branch list. Deliberately exposes only display
// // // // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // // // //   // staff-only). Shows operationally active branches AND branches
// // // // //   // marked "coming_soon" even if they aren't active yet - a new
// // // // //   // store being set up is exactly the case that should still be
// // // // //   // visible to customers as an announcement, not hidden until it
// // // // //   // flips to active.
// // // // //   async getBranches(tenantId: string) {
// // // // //     const locations = await Location.findAll({
// // // // //       where: {
// // // // //         tenantId,
// // // // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // // // //       },
// // // // //       order: [["name", "ASC"]],
// // // // //     });
// // // // //     return locations.map((l) => ({
// // // // //       id: l.id,
// // // // //       name: l.name,
// // // // //       city: l.city,
// // // // //       address: l.address,
// // // // //       phone: l.phone,
// // // // //       imageUrl: l.imageUrl,
// // // // //       lat: l.latitude ? Number(l.latitude) : null,
// // // // //       lng: l.longitude ? Number(l.longitude) : null,
// // // // //       status: l.marketingStatus,
// // // // //       openingDate: l.openingDate,
// // // // //     }));
// // // // //   }
// // // // // }

// // // // // export default new CustomerAuthService();

// // // // import jwt from "jsonwebtoken";
// // // // import bcrypt from "bcryptjs";
// // // // import { Op } from "sequelize";
// // // // import otpStore from "./otpStore.service";
// // // // import customerRepository from "../repositories/customer.repository";
// // // // import Customer from "../db/models/customer";
// // // // import Card from "../db/models/card";
// // // // import Location from "../db/models/location";
// // // // import Package from "../db/models/package";
// // // // import {
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // //   UnauthorizedError,
// // // // } from "../utils/errors/app.error";

// // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // const OTP_DELIVERY_BYPASSED = true;

// // // // class CustomerAuthService {
// // // //   // NEW - the single source of truth for "everything a profile screen
// // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // //   // add a field here once, every caller gets it, instead of four
// // // //   // near-duplicate shaping functions drifting apart over time.
// // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // //     const card = customer.Cards?.[0];
// // // //     return {
// // // //       id: customer.id,
// // // //       name: customer.name,
// // // //       phone: customer.phone,
// // // //       email: customer.email,
// // // //       dob: customer.dob,
// // // //       isVip: customer.isVip,
// // // //       hasPassword: !!customer.passwordHash,
// // // //       homeBranchId: customer.locationId,
// // // //       homeBranchName: location?.name ?? null,
// // // //       cardId: card?.id ?? null,
// // // //       cardNumber: card?.rfidUid ?? null,
// // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // //       cardStatus: card?.status ?? null,
// // // //     };
// // // //   }

// // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // //     const locations = await Location.findAll({
// // // //       where: { id: locationIds, tenantId },
// // // //     });
// // // //     return new Map(locations.map((l) => [l.id, l]));
// // // //   }

// // // //   // NEW - powers the smart login flow: check what to show the
// // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // //   // "at least one profile on this phone has a password set" - since
// // // //   // login() already succeeds if ANY one profile's password matches
// // // //   // (phone-scoped session), that's the correct definition of "can
// // // //   // this phone log in with a password right now."
// // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       attributes: ["id", "passwordHash"],
// // // //     });
// // // //     if (profiles.length === 0) {
// // // //       return { exists: false, hasPassword: false };
// // // //     }
// // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // //     return { exists: true, hasPassword };
// // // //   }

// // // //   async requestOtp(tenantId: string, phone: string) {
// // // //     // NEW - deliberate reversal of the original "always succeed,
// // // //     // never reveal whether a number is registered" design. That
// // // //     // design exists to prevent enumeration attacks on normal consumer
// // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // //     // every account is created by staff in person - so "does this
// // // //     // number have a GameOn account" isn't sensitive here the way it
// // // //     // would be elsewhere. If self-signup is ever added later, this
// // // //     // check should be removed - it becomes a real enumeration risk
// // // //     // the moment strangers can register accounts of their own.
// // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // //     if (exists === 0) {
// // // //       throw new NotFoundError(
// // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // //       );
// // // //     }

// // // //     const { code } = await otpStore.create(tenantId, phone);
// // // //     if (OTP_DELIVERY_BYPASSED) {
// // // //       // eslint-disable-next-line no-console
// // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // //       return { devCode: code };
// // // //     }
// // // //     return { devCode: null };
// // // //   }

// // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // //     if (result.lockedOut) {
// // // //       throw new ForbiddenError(
// // // //         "Too many incorrect attempts - request a new code",
// // // //       );
// // // //     }
// // // //     if (!result.valid) {
// // // //       throw new BadRequestError("Incorrect or expired code");
// // // //     }

// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     if (profiles.length === 0) {
// // // //       return { exists: false, token: null, profiles: [] };
// // // //     }

// // // //     const token = jwt.sign(
// // // //       { tenantId, phone, purpose: "set_password" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       exists: true,
// // // //       token,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   async setInitialPassword(
// // // //     tenantId: string,
// // // //     customerId: string,
// // // //     token: string,
// // // //     newPassword: string,
// // // //   ) {
// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // //     }

// // // //     let payload: any;
// // // //     try {
// // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // //     } catch {
// // // //       throw new UnauthorizedError(
// // // //         "Verification expired - verify your number again",
// // // //       );
// // // //     }
// // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // //       throw new UnauthorizedError("Invalid verification token");
// // // //     }

// // // //     const customer = await customerRepository.findByIdForTenant(
// // // //       tenantId,
// // // //       customerId,
// // // //     );
// // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // //     if (customer.phone !== payload.phone) {
// // // //       throw new ForbiddenError(
// // // //         "This token doesn't match this profile's phone number",
// // // //       );
// // // //     }

// // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // //     await customer.update({ passwordHash });

// // // //     return { success: true };
// // // //   }

// // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // //   // phone and checked the password against only that one, which is
// // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // //   // this whole system is built around). Now checks the password
// // // //   // against every profile on the phone; ANY match proves phone
// // // //   // ownership and issues one PHONE-scoped session covering all of
// // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // //   // not just the one whose password matched, so the app can show the
// // // //   // same picker used after OTP.
// // // //   async login(tenantId: string, phone: string, password: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     if (profiles.length === 0) {
// // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // //     }

// // // //     let matched = false;
// // // //     for (const c of profiles) {
// // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // //         matched = true;
// // // //         break;
// // // //       }
// // // //     }
// // // //     if (!matched) {
// // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // //     }

// // // //     const sessionToken = jwt.sign(
// // // //       { tenantId, phone, purpose: "customer_session" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       token: sessionToken,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // //     let payload: any;
// // // //     try {
// // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // //     } catch {
// // // //       throw new UnauthorizedError(
// // // //         "Verification expired - verify your number again",
// // // //       );
// // // //     }
// // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // //       throw new UnauthorizedError("Invalid verification token");
// // // //     }
// // // //     return payload as { tenantId: string; phone: string };
// // // //   }

// // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // //   // same reason. customerId is still accepted (the caller already
// // // //   // proved which profile they clicked in the picker) but is no longer
// // // //   // what the session is scoped to - it's only used here to confirm
// // // //   // the click was valid before issuing a session for the whole phone.
// // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // //     const clicked = await customerRepository.findByIdForTenant(
// // // //       tenantId,
// // // //       customerId,
// // // //     );
// // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // //     if (clicked.phone !== payload.phone) {
// // // //       throw new ForbiddenError(
// // // //         "This token doesn't match this profile's phone number",
// // // //       );
// // // //     }

// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone: payload.phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     const sessionToken = jwt.sign(
// // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       token: sessionToken,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // //   // re-running OTP or re-entering the password. This is what
// // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });
// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // //     return profiles.map((c) =>
// // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //     );
// // // //   }

// // // //   // customer-safe branch list. Deliberately exposes only display
// // // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // // //   // staff-only). Shows operationally active branches AND branches
// // // //   // marked "coming_soon" even if they aren't active yet - a new
// // // //   // store being set up is exactly the case that should still be
// // // //   // visible to customers as an announcement, not hidden until it
// // // //   // flips to active.
// // // //   async getBranches(tenantId: string) {
// // // //     const locations = await Location.findAll({
// // // //       where: {
// // // //         tenantId,
// // // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // // //       },
// // // //       order: [["name", "ASC"]],
// // // //     });
// // // //     return locations.map((l) => ({
// // // //       id: l.id,
// // // //       name: l.name,
// // // //       city: l.city,
// // // //       address: l.address,
// // // //       phone: l.phone,
// // // //       imageUrl: l.imageUrl,
// // // //       lat: l.latitude ? Number(l.latitude) : null,
// // // //       lng: l.longitude ? Number(l.longitude) : null,
// // // //       status: l.marketingStatus,
// // // //       openingDate: l.openingDate,
// // // //     }));
// // // //   }

// // // //   // NEW - customer-safe package list for one branch. Built against
// // // //   // the real package.service.ts/Package model, not guessed. Exposes
// // // //   // only what a customer deciding whether to buy needs (name, type,
// // // //   // price, what they get) - deliberately drops createdBy/creatorName
// // // //   // (staff-internal) that the admin-facing toSummary() in
// // // //   // package.service.ts includes. Only active packages, since an
// // // //   // inactive one isn't purchasable and shouldn't be advertised.
// // // //   async getBranchPackages(tenantId: string, locationId: string) {
// // // //     const packages = await Package.findAll({
// // // //       where: { tenantId, locationId, status: "active" },
// // // //       order: [["basePrice", "ASC"]],
// // // //     });
// // // //     return packages.map((p) => ({
// // // //       id: p.id,
// // // //       name: p.name,
// // // //       type: p.type,
// // // //       basePrice: Number(p.basePrice),
// // // //       bonusValue: Number(p.bonusValue),
// // // //       guestCount: p.guestCount,
// // // //       validityDays: p.validityDays,
// // // //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// // // //       validityHours: p.validityHours,
// // // //     }));
// // // //   }
// // // // }

// // // // export default new CustomerAuthService();

// // // import jwt from "jsonwebtoken";
// // // import bcrypt from "bcryptjs";
// // // import { Op } from "sequelize";
// // // import otpStore from "./otpStore.service";
// // // import customerRepository from "../repositories/customer.repository";
// // // import Customer from "../db/models/customer";
// // // import Card from "../db/models/card";
// // // import Location from "../db/models/location";
// // // import Package from "../db/models/package";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // //   UnauthorizedError,
// // // } from "../utils/errors/app.error";

// // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // const CUSTOMER_SESSION_DAYS = 30;
// // // const OTP_DELIVERY_BYPASSED = true;

// // // class CustomerAuthService {
// // //   // NEW - the single source of truth for "everything a profile screen
// // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // //   // add a field here once, every caller gets it, instead of four
// // //   // near-duplicate shaping functions drifting apart over time.
// // //   private toProfileSummary(customer: any, location?: Location | null) {
// // //     const card = customer.Cards?.[0];
// // //     return {
// // //       id: customer.id,
// // //       name: customer.name,
// // //       phone: customer.phone,
// // //       email: customer.email,
// // //       dob: customer.dob,
// // //       isVip: customer.isVip,
// // //       hasPassword: !!customer.passwordHash,
// // //       homeBranchId: customer.locationId,
// // //       homeBranchName: location?.name ?? null,
// // //       cardId: card?.id ?? null,
// // //       cardNumber: card?.rfidUid ?? null,
// // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // //       tickets: card ? Number(card.ticketBalance) : 0,
// // //       cardStatus: card?.status ?? null,
// // //     };
// // //   }

// // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // //     if (locationIds.length === 0) return new Map<string, Location>();
// // //     const locations = await Location.findAll({
// // //       where: { id: locationIds, tenantId },
// // //     });
// // //     return new Map(locations.map((l) => [l.id, l]));
// // //   }

// // //   // NEW - powers the smart login flow: check what to show the
// // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // //   // "at least one profile on this phone has a password set" - since
// // //   // login() already succeeds if ANY one profile's password matches
// // //   // (phone-scoped session), that's the correct definition of "can
// // //   // this phone log in with a password right now."
// // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       attributes: ["id", "passwordHash"],
// // //     });
// // //     if (profiles.length === 0) {
// // //       return { exists: false, hasPassword: false };
// // //     }
// // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // //     return { exists: true, hasPassword };
// // //   }

// // //   async requestOtp(tenantId: string, phone: string) {
// // //     // NEW - deliberate reversal of the original "always succeed,
// // //     // never reveal whether a number is registered" design. That
// // //     // design exists to prevent enumeration attacks on normal consumer
// // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // //     // every account is created by staff in person - so "does this
// // //     // number have a GameOn account" isn't sensitive here the way it
// // //     // would be elsewhere. If self-signup is ever added later, this
// // //     // check should be removed - it becomes a real enumeration risk
// // //     // the moment strangers can register accounts of their own.
// // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // //     if (exists === 0) {
// // //       throw new NotFoundError(
// // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // //       );
// // //     }

// // //     const { code } = await otpStore.create(tenantId, phone);
// // //     if (OTP_DELIVERY_BYPASSED) {
// // //       // eslint-disable-next-line no-console
// // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // //       return { devCode: code };
// // //     }
// // //     return { devCode: null };
// // //   }

// // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // //     const result = await otpStore.verify(tenantId, phone, code);

// // //     if (result.lockedOut) {
// // //       throw new ForbiddenError(
// // //         "Too many incorrect attempts - request a new code",
// // //       );
// // //     }
// // //     if (!result.valid) {
// // //       throw new BadRequestError("Incorrect or expired code");
// // //     }

// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     if (profiles.length === 0) {
// // //       return { exists: false, token: null, profiles: [] };
// // //     }

// // //     const token = jwt.sign(
// // //       { tenantId, phone, purpose: "set_password" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       exists: true,
// // //       token,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   async setInitialPassword(
// // //     tenantId: string,
// // //     customerId: string,
// // //     token: string,
// // //     newPassword: string,
// // //   ) {
// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("Password must be at least 8 characters");
// // //     }

// // //     let payload: any;
// // //     try {
// // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // //     } catch {
// // //       throw new UnauthorizedError(
// // //         "Verification expired - verify your number again",
// // //       );
// // //     }
// // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // //       throw new UnauthorizedError("Invalid verification token");
// // //     }

// // //     const customer = await customerRepository.findByIdForTenant(
// // //       tenantId,
// // //       customerId,
// // //     );
// // //     if (!customer) throw new NotFoundError("Customer not found");
// // //     if (customer.phone !== payload.phone) {
// // //       throw new ForbiddenError(
// // //         "This token doesn't match this profile's phone number",
// // //       );
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await customer.update({ passwordHash });

// // //     return { success: true };
// // //   }

// // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // //   // phone and checked the password against only that one, which is
// // //   // wrong the moment a phone has multiple profiles (the exact case
// // //   // this whole system is built around). Now checks the password
// // //   // against every profile on the phone; ANY match proves phone
// // //   // ownership and issues one PHONE-scoped session covering all of
// // //   // them, matching the OTP flow's trust model. Returns every profile,
// // //   // not just the one whose password matched, so the app can show the
// // //   // same picker used after OTP.
// // //   async login(tenantId: string, phone: string, password: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     if (profiles.length === 0) {
// // //       throw new UnauthorizedError("Incorrect phone number or password");
// // //     }

// // //     let matched = false;
// // //     for (const c of profiles) {
// // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // //         matched = true;
// // //         break;
// // //       }
// // //     }
// // //     if (!matched) {
// // //       throw new UnauthorizedError("Incorrect phone number or password");
// // //     }

// // //     const sessionToken = jwt.sign(
// // //       { tenantId, phone, purpose: "customer_session" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       token: sessionToken,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   private verifyOtpToken(tenantId: string, token: string) {
// // //     let payload: any;
// // //     try {
// // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // //     } catch {
// // //       throw new UnauthorizedError(
// // //         "Verification expired - verify your number again",
// // //       );
// // //     }
// // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // //       throw new UnauthorizedError("Invalid verification token");
// // //     }
// // //     return payload as { tenantId: string; phone: string };
// // //   }

// // //   // CHANGED - same phone-scoped session as login() above, for the
// // //   // same reason. customerId is still accepted (the caller already
// // //   // proved which profile they clicked in the picker) but is no longer
// // //   // what the session is scoped to - it's only used here to confirm
// // //   // the click was valid before issuing a session for the whole phone.
// // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // //     const payload = this.verifyOtpToken(tenantId, token);

// // //     const clicked = await customerRepository.findByIdForTenant(
// // //       tenantId,
// // //       customerId,
// // //     );
// // //     if (!clicked) throw new NotFoundError("Customer not found");
// // //     if (clicked.phone !== payload.phone) {
// // //       throw new ForbiddenError(
// // //         "This token doesn't match this profile's phone number",
// // //       );
// // //     }

// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone: payload.phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     const sessionToken = jwt.sign(
// // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       token: sessionToken,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   // NEW - lets the app re-fetch the profile list any time (app
// // //   // relaunch, pull-to-refresh) using only the session token, without
// // //   // re-running OTP or re-entering the password. This is what
// // //   // useAuth()'s `profiles` state should refresh from on app start.
// // //   async getMyProfiles(tenantId: string, phone: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });
// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // //     return profiles.map((c) =>
// // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //     );
// // //   }

// // //   // customer-safe branch list. Deliberately exposes only display
// // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // //   // staff-only). Shows operationally active branches AND branches
// // //   // marked "coming_soon" even if they aren't active yet - a new
// // //   // store being set up is exactly the case that should still be
// // //   // visible to customers as an announcement, not hidden until it
// // //   // flips to active.
// // //   async getBranches(tenantId: string) {
// // //     const locations = await Location.findAll({
// // //       where: {
// // //         tenantId,
// // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // //       },
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return locations.map((l) => ({
// // //       id: l.id,
// // //       name: l.name,
// // //       city: l.city,
// // //       address: l.address,
// // //       phone: l.phone,
// // //       imageUrl: l.imageUrl,
// // //       lat: l.latitude ? Number(l.latitude) : null,
// // //       lng: l.longitude ? Number(l.longitude) : null,
// // //       status: l.marketingStatus,
// // //       openingDate: l.openingDate,
// // //     }));
// // //   }

// // //   // NEW - customer-safe package list for one branch. Built against
// // //   // the real package.service.ts/Package model, not guessed. Exposes
// // //   // only what a customer deciding whether to buy needs (name, type,
// // //   // price, what they get) - deliberately drops createdBy/creatorName
// // //   // (staff-internal) that the admin-facing toSummary() in
// // //   // package.service.ts includes. Only active packages, since an
// // //   // inactive one isn't purchasable and shouldn't be advertised.
// // //   async getBranchPackages(tenantId: string, locationId: string) {
// // //     const packages = await Package.findAll({
// // //       where: { tenantId, locationId, status: "active" },
// // //       order: [["basePrice", "ASC"]],
// // //     });
// // //     return packages.map((p) => ({
// // //       id: p.id,
// // //       name: p.name,
// // //       type: p.type,
// // //       basePrice: Number(p.basePrice),
// // //       bonusValue: Number(p.bonusValue),
// // //       guestCount: p.guestCount,
// // //       validityDays: p.validityDays,
// // //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// // //       validityHours: p.validityHours,
// // //     }));
// // //   }

// // //   // NEW - real transaction history for one profile, built against
// // //   // the actual WalletTransaction model (not guessed). Deliberately
// // //   // takes phone from the SESSION, not the request body, and verifies
// // //   // the requested customerId genuinely belongs to that phone before
// // //   // touching anything - otherwise one sibling on a shared number
// // //   // could read another sibling's transaction history by guessing
// // //   // their customerId. Reversed transactions are excluded: a reversal
// // //   // means it didn't actually happen, so it shouldn't appear in a
// // //   // customer-facing history that's meant to explain their current
// // //   // balance.
// // //   async getMyTransactions(
// // //     tenantId: string,
// // //     phone: string,
// // //     customerId: string,
// // //     limit = 30,
// // //   ) {
// // //     const customer = await Customer.findOne({
// // //       where: { id: customerId, tenantId, phone },
// // //       include: [Card],
// // //     });
// // //     if (!customer) {
// // //       throw new NotFoundError("Profile not found");
// // //     }

// // //     const card = (customer as any).Cards?.[0];
// // //     if (!card) return [];

// // //     const transactions = await WalletTransaction.findAll({
// // //       where: { tenantId, cardId: card.id, isReversed: false },
// // //       order: [["createdAt", "DESC"]],
// // //       limit,
// // //     });

// // //     return transactions.map((t) => ({
// // //       id: t.id,
// // //       type: t.type,
// // //       amountMain: Number(t.amountMain),
// // //       amountBonus: Number(t.amountBonus),
// // //       amountTickets: t.amountTickets,
// // //       finalAmount: Number(t.finalAmount),
// // //       paymentMode: t.paymentMode,
// // //       receiptNumber: t.receiptNumber,
// // //       createdAt: t.createdAt,
// // //     }));
// // //   }
// // // }

// // // export default new CustomerAuthService();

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
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// //   UnauthorizedError,
// // } from "../utils/errors/app.error";

// // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // const CUSTOMER_SESSION_DAYS = 30;
// // const OTP_DELIVERY_BYPASSED = true;

// // class CustomerAuthService {
// //   // NEW - the single source of truth for "everything a profile screen
// //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// //   // AND getMyProfiles below, so all four stay in sync automatically -
// //   // add a field here once, every caller gets it, instead of four
// //   // near-duplicate shaping functions drifting apart over time.
// //   private toProfileSummary(customer: any, location?: Location | null) {
// //     const card = customer.Cards?.[0];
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
// //       tickets: card ? Number(card.ticketBalance) : 0,
// //       cardStatus: card?.status ?? null,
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

// //   // NEW - powers the smart login flow: check what to show the
// //   // customer BEFORE committing to sending an OTP. hasPassword means
// //   // "at least one profile on this phone has a password set" - since
// //   // login() already succeeds if ANY one profile's password matches
// //   // (phone-scoped session), that's the correct definition of "can
// //   // this phone log in with a password right now."
// //   async checkPhoneStatus(tenantId: string, phone: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
// //       attributes: ["id", "passwordHash"],
// //     });
// //     if (profiles.length === 0) {
// //       return { exists: false, hasPassword: false };
// //     }
// //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// //     return { exists: true, hasPassword };
// //   }

// //   async requestOtp(tenantId: string, phone: string) {
// //     // NEW - deliberate reversal of the original "always succeed,
// //     // never reveal whether a number is registered" design. That
// //     // design exists to prevent enumeration attacks on normal consumer
// //     // apps with self-signup. GameOn has NO self-signup path at all -
// //     // every account is created by staff in person - so "does this
// //     // number have a GameOn account" isn't sensitive here the way it
// //     // would be elsewhere. If self-signup is ever added later, this
// //     // check should be removed - it becomes a real enumeration risk
// //     // the moment strangers can register accounts of their own.
// //     const exists = await Customer.count({ where: { tenantId, phone } });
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
// //       where: { tenantId, phone },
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

// //   // CHANGED - was single-profile: found ONE arbitrary match on this
// //   // phone and checked the password against only that one, which is
// //   // wrong the moment a phone has multiple profiles (the exact case
// //   // this whole system is built around). Now checks the password
// //   // against every profile on the phone; ANY match proves phone
// //   // ownership and issues one PHONE-scoped session covering all of
// //   // them, matching the OTP flow's trust model. Returns every profile,
// //   // not just the one whose password matched, so the app can show the
// //   // same picker used after OTP.
// //   async login(tenantId: string, phone: string, password: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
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

// //   // CHANGED - same phone-scoped session as login() above, for the
// //   // same reason. customerId is still accepted (the caller already
// //   // proved which profile they clicked in the picker) but is no longer
// //   // what the session is scoped to - it's only used here to confirm
// //   // the click was valid before issuing a session for the whole phone.
// //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// //     const payload = this.verifyOtpToken(tenantId, token);

// //     const clicked = await customerRepository.findByIdForTenant(
// //       tenantId,
// //       customerId,
// //     );
// //     if (!clicked) throw new NotFoundError("Customer not found");
// //     if (clicked.phone !== payload.phone) {
// //       throw new ForbiddenError(
// //         "This token doesn't match this profile's phone number",
// //       );
// //     }

// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone: payload.phone },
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

// //   // NEW - lets the app re-fetch the profile list any time (app
// //   // relaunch, pull-to-refresh) using only the session token, without
// //   // re-running OTP or re-entering the password. This is what
// //   // useAuth()'s `profiles` state should refresh from on app start.
// //   async getMyProfiles(tenantId: string, phone: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
// //       include: [Card],
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// //     return profiles.map((c) =>
// //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// //     );
// //   }

// //   // customer-safe branch list. Deliberately exposes only display
// //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// //   // staff-only). Shows operationally active branches AND branches
// //   // marked "coming_soon" even if they aren't active yet - a new
// //   // store being set up is exactly the case that should still be
// //   // visible to customers as an announcement, not hidden until it
// //   // flips to active.
// //   async getBranches(tenantId: string) {
// //     const locations = await Location.findAll({
// //       where: {
// //         tenantId,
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
// //     }));
// //   }

// //   // NEW - customer-safe package list for one branch. Built against
// //   // the real package.service.ts/Package model, not guessed. Exposes
// //   // only what a customer deciding whether to buy needs (name, type,
// //   // price, what they get) - deliberately drops createdBy/creatorName
// //   // (staff-internal) that the admin-facing toSummary() in
// //   // package.service.ts includes. Only active packages, since an
// //   // inactive one isn't purchasable and shouldn't be advertised.
// //   async getBranchPackages(tenantId: string, locationId: string) {
// //     const packages = await Package.findAll({
// //       where: { tenantId, locationId, status: "active" },
// //       order: [["basePrice", "ASC"]],
// //     });
// //     return packages.map((p) => ({
// //       id: p.id,
// //       name: p.name,
// //       type: p.type,
// //       basePrice: Number(p.basePrice),
// //       bonusValue: Number(p.bonusValue),
// //       guestCount: p.guestCount,
// //       validityDays: p.validityDays,
// //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// //       validityHours: p.validityHours,
// //     }));
// //   }

// //   // NEW - real transaction history for one profile, built against
// //   // the actual WalletTransaction model (not guessed). Deliberately
// //   // takes phone from the SESSION, not the request body, and verifies
// //   // the requested customerId genuinely belongs to that phone before
// //   // touching anything - otherwise one sibling on a shared number
// //   // could read another sibling's transaction history by guessing
// //   // their customerId. Reversed transactions are excluded: a reversal
// //   // means it didn't actually happen, so it shouldn't appear in a
// //   // customer-facing history that's meant to explain their current
// //   // balance.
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

// //     const card = (customer as any).Cards?.[0];
// //     if (!card) return [];

// //     const transactions = await WalletTransaction.findAll({
// //       where: { tenantId, cardId: card.id, isReversed: false },
// //       order: [["createdAt", "DESC"]],
// //       limit,
// //     });

// //     // NEW - branch name for the receipt screen. locationId already
// //     // exists on every transaction; just resolving it to a display
// //     // name here rather than making the mobile app do a second lookup
// //     // against the branches list for every receipt.
// //     const locationIds = [...new Set(transactions.map((t) => t.locationId))];
// //     const locations =
// //       locationIds.length > 0
// //         ? await Location.findAll({ where: { id: locationIds, tenantId } })
// //         : [];
// //     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

// //     return transactions.map((t) => ({
// //       id: t.id,
// //       type: t.type,
// //       amountMain: Number(t.amountMain),
// //       amountBonus: Number(t.amountBonus),
// //       amountTickets: t.amountTickets,
// //       finalAmount: Number(t.finalAmount),
// //       paymentMode: t.paymentMode,
// //       receiptNumber: t.receiptNumber,
// //       branchName: locationMap.get(t.locationId) ?? null,
// //       createdAt: t.createdAt,
// //     }));
// //   }

// //   // NEW - one specific transaction, for the receipt/detail screen.
// //   // Ownership check deliberately avoids assuming Card has a
// //   // customerId field I haven't actually confirmed - instead it
// //   // reuses the same Customer->Card include pattern already
// //   // established elsewhere in this file (verifyOtp, login) to fetch
// //   // every card this phone legitimately owns, then checks the
// //   // transaction's cardId against that set. A transaction id can't be
// //   // used to read someone else's receipt this way.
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

// //     return {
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
// //       balanceAfterMain: Number(transaction.balanceAfterMain),
// //       balanceAfterBonus: Number(transaction.balanceAfterBonus),
// //       createdAt: transaction.createdAt,
// //     };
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
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";

// const OTP_VERIFIED_TOKEN_MINUTES = 10;
// const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// const CUSTOMER_SESSION_DAYS = 30;
// const OTP_DELIVERY_BYPASSED = true;

// class CustomerAuthService {
//   // NEW - the single source of truth for "everything a profile screen
//   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
//   // AND getMyProfiles below, so all four stay in sync automatically -
//   // add a field here once, every caller gets it, instead of four
//   // near-duplicate shaping functions drifting apart over time.
//   private toProfileSummary(customer: any, location?: Location | null) {
//     // FIXED - was `customer.Cards?.[0]`, which just takes whichever
//     // card the database happens to return first. After a reissue, a
//     // customer has TWO Card rows: the new active one, and the old
//     // one left behind with status "lost" and everything zeroed. With
//     // no explicit ordering, there was a real chance the old, dead
//     // card would be picked instead of the real one - showing the
//     // customer a blank card as if it were theirs. This explicitly
//     // prefers the active card, falling back to the first one only if
//     // somehow none are active (shouldn't normally happen, but fails
//     // gracefully rather than crashing).
//     const card =
//       customer.Cards?.find((c: any) => c.status === "active") ??
//       customer.Cards?.[0];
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

//   // NEW - powers the smart login flow: check what to show the
//   // customer BEFORE committing to sending an OTP. hasPassword means
//   // "at least one profile on this phone has a password set" - since
//   // login() already succeeds if ANY one profile's password matches
//   // (phone-scoped session), that's the correct definition of "can
//   // this phone log in with a password right now."
//   async checkPhoneStatus(tenantId: string, phone: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone },
//       attributes: ["id", "passwordHash"],
//     });
//     if (profiles.length === 0) {
//       return { exists: false, hasPassword: false };
//     }
//     const hasPassword = profiles.some((c) => !!c.passwordHash);
//     return { exists: true, hasPassword };
//   }

//   async requestOtp(tenantId: string, phone: string) {
//     // NEW - deliberate reversal of the original "always succeed,
//     // never reveal whether a number is registered" design. That
//     // design exists to prevent enumeration attacks on normal consumer
//     // apps with self-signup. GameOn has NO self-signup path at all -
//     // every account is created by staff in person - so "does this
//     // number have a GameOn account" isn't sensitive here the way it
//     // would be elsewhere. If self-signup is ever added later, this
//     // check should be removed - it becomes a real enumeration risk
//     // the moment strangers can register accounts of their own.
//     const exists = await Customer.count({ where: { tenantId, phone } });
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
//       where: { tenantId, phone },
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

//   // CHANGED - was single-profile: found ONE arbitrary match on this
//   // phone and checked the password against only that one, which is
//   // wrong the moment a phone has multiple profiles (the exact case
//   // this whole system is built around). Now checks the password
//   // against every profile on the phone; ANY match proves phone
//   // ownership and issues one PHONE-scoped session covering all of
//   // them, matching the OTP flow's trust model. Returns every profile,
//   // not just the one whose password matched, so the app can show the
//   // same picker used after OTP.
//   async login(tenantId: string, phone: string, password: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone },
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

//   // CHANGED - same phone-scoped session as login() above, for the
//   // same reason. customerId is still accepted (the caller already
//   // proved which profile they clicked in the picker) but is no longer
//   // what the session is scoped to - it's only used here to confirm
//   // the click was valid before issuing a session for the whole phone.
//   async loginWithOtp(tenantId: string, customerId: string, token: string) {
//     const payload = this.verifyOtpToken(tenantId, token);

//     const clicked = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!clicked) throw new NotFoundError("Customer not found");
//     if (clicked.phone !== payload.phone) {
//       throw new ForbiddenError(
//         "This token doesn't match this profile's phone number",
//       );
//     }

//     const profiles = await Customer.findAll({
//       where: { tenantId, phone: payload.phone },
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

//   // NEW - lets the app re-fetch the profile list any time (app
//   // relaunch, pull-to-refresh) using only the session token, without
//   // re-running OTP or re-entering the password. This is what
//   // useAuth()'s `profiles` state should refresh from on app start.
//   async getMyProfiles(tenantId: string, phone: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });
//     const locationMap = await this.hydrateLocations(tenantId, profiles);
//     return profiles.map((c) =>
//       this.toProfileSummary(c, locationMap.get(c.locationId)),
//     );
//   }

//   // customer-safe branch list. Deliberately exposes only display
//   // fields (no GSTIN, receipt settings, VIP threshold, or anything
//   // staff-only). Shows operationally active branches AND branches
//   // marked "coming_soon" even if they aren't active yet - a new
//   // store being set up is exactly the case that should still be
//   // visible to customers as an announcement, not hidden until it
//   // flips to active.
//   async getBranches(tenantId: string) {
//     const locations = await Location.findAll({
//       where: {
//         tenantId,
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
//     }));
//   }

//   // NEW - customer-safe package list for one branch. Built against
//   // the real package.service.ts/Package model, not guessed. Exposes
//   // only what a customer deciding whether to buy needs (name, type,
//   // price, what they get) - deliberately drops createdBy/creatorName
//   // (staff-internal) that the admin-facing toSummary() in
//   // package.service.ts includes. Only active packages, since an
//   // inactive one isn't purchasable and shouldn't be advertised.
//   async getBranchPackages(tenantId: string, locationId: string) {
//     const packages = await Package.findAll({
//       where: { tenantId, locationId, status: "active" },
//       order: [["basePrice", "ASC"]],
//     });
//     return packages.map((p) => ({
//       id: p.id,
//       name: p.name,
//       type: p.type,
//       basePrice: Number(p.basePrice),
//       bonusValue: Number(p.bonusValue),
//       guestCount: p.guestCount,
//       validityDays: p.validityDays,
//       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
//       validityHours: p.validityHours,
//     }));
//   }

//   // NEW - real transaction history for one profile, built against
//   // the actual WalletTransaction model (not guessed). Deliberately
//   // takes phone from the SESSION, not the request body, and verifies
//   // the requested customerId genuinely belongs to that phone before
//   // touching anything - otherwise one sibling on a shared number
//   // could read another sibling's transaction history by guessing
//   // their customerId. Reversed transactions are excluded: a reversal
//   // means it didn't actually happen, so it shouldn't appear in a
//   // customer-facing history that's meant to explain their current
//   // balance.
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

//     // FIXED - same bug as toProfileSummary: was blindly taking
//     // Cards?.[0] instead of the actual active card. After a reissue,
//     // a customer has two Card rows, and with no explicit ordering
//     // the dead "lost" one could be picked instead of the real one.
//     const card =
//       (customer as any).Cards?.find((c: any) => c.status === "active") ??
//       (customer as any).Cards?.[0];
//     if (!card) return [];

//     // NEW - walk the reissue chain backwards (mirrors
//     // card.service.ts's getTransactionHistory exactly), so a
//     // customer's history stays continuous across a reissue instead
//     // of appearing to start over on the new card. Each card in the
//     // chain still respects its own assignedAt boundary, which is
//     // what keeps this from ever pulling in a stranger's history from
//     // a card that was reset and reassigned to someone else at some
//     // point in its past.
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

//     // NEW - branch name for the receipt screen. locationId already
//     // exists on every transaction; just resolving it to a display
//     // name here rather than making the mobile app do a second lookup
//     // against the branches list for every receipt.
//     const locationIds = [...new Set(transactions.map((t) => t.locationId))];
//     const locations =
//       locationIds.length > 0
//         ? await Location.findAll({ where: { id: locationIds, tenantId } })
//         : [];
//     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

//     return transactions.map((t) => ({
//       id: t.id,
//       type: t.type,
//       amountMain: Number(t.amountMain),
//       amountBonus: Number(t.amountBonus),
//       amountTickets: t.amountTickets,
//       finalAmount: Number(t.finalAmount),
//       paymentMode: t.paymentMode,
//       receiptNumber: t.receiptNumber,
//       branchName: locationMap.get(t.locationId) ?? null,
//       createdAt: t.createdAt,
//     }));
//   }

//   // NEW - one specific transaction, for the receipt/detail screen.
//   // Ownership check deliberately avoids assuming Card has a
//   // customerId field I haven't actually confirmed - instead it
//   // reuses the same Customer->Card include pattern already
//   // established elsewhere in this file (verifyOtp, login) to fetch
//   // every card this phone legitimately owns, then checks the
//   // transaction's cardId against that set. A transaction id can't be
//   // used to read someone else's receipt this way.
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

//     // FIXED - ownedCardIds above already includes BOTH a customer's
//     // old and new card after a reissue (customerId is deliberately
//     // never cleared on reissue, unlike reset), so reissue history
//     // already flows through correctly with no extra work here. This
//     // check is for the OTHER direction: if this specific card was
//     // ever reset and handed to someone else at some point in its
//     // past, a transaction from before that reset shouldn't be
//     // viewable just because the card is currently linked to this
//     // phone. assignedAt being null (a reissued card, or one that's
//     // never been reset) means no boundary applies - falls through
//     // and allows it, which is what keeps reissue continuity working.
//     if (card?.assignedAt && new Date(transaction.createdAt) < card.assignedAt) {
//       throw new NotFoundError("Transaction not found");
//     }

//     return {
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
//       balanceAfterMain: Number(transaction.balanceAfterMain),
//       balanceAfterBonus: Number(transaction.balanceAfterBonus),
//       createdAt: transaction.createdAt,
//     };
//   }
// }

// export default new CustomerAuthService();
// // // // // // // import jwt from "jsonwebtoken";
// // // // // // // import bcrypt from "bcryptjs";
// // // // // // // import otpStore from "./otpStore.service";
// // // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // // import Customer from "../db/models/customer";
// // // // // // // import Card from "../db/models/card";
// // // // // // // import {
// // // // // // //   BadRequestError,
// // // // // // //   ForbiddenError,
// // // // // // //   NotFoundError,
// // // // // // //   UnauthorizedError,
// // // // // // // } from "../utils/errors/app.error";

// // // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10; // window to set a password after verifying

// // // // // // // // Separate secret from staff JWTs on purpose - a leaked customer token
// // // // // // // // should never be usable against staff-only routes, and vice versa.
// // // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // // const CUSTOMER_SESSION_DAYS = 30;

// // // // // // // // NO SMS PROVIDER WIRED YET - this is the one thing bypassed on
// // // // // // // // purpose. OTP storage/expiry/attempt-limiting is now the real,
// // // // // // // // production design (Redis primary via otpStore.service.ts, MySQL
// // // // // // // // fallback) - only the "text it to the phone" step is missing. To go
// // // // // // // // live with real SMS later: add a real send() call inside
// // // // // // // // requestOtp() below and delete the `devCode` field from its return
// // // // // // // // value - nothing else in this file, the controller, or the frontend
// // // // // // // // needs to change.
// // // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // // class CustomerAuthService {
// // // // // // //   // Step 1 - generate and store an OTP exactly like the real thing
// // // // // // //   // will (Redis-backed, 5-minute TTL, 5-attempt lockout). With
// // // // // // //   // OTP_DELIVERY_BYPASSED true, the plain code is handed back in the
// // // // // // //   // return value instead of being texted.
// // // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // // //     const { code } = await otpStore.create(tenantId, phone);

// // // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // // //       // eslint-disable-next-line no-console
// // // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // // //       return { devCode: code };
// // // // // // //     }

// // // // // // //     // await smsService.send(phone, `Your GameOn verification code is ${code}...`);
// // // // // // //     return { devCode: null };
// // // // // // //   }

// // // // // // //   // Step 2 - verify the code, then report back everything the
// // // // // // //   // frontend's profile-picker / password-setup steps need in one call.
// // // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // // //     if (result.lockedOut) {
// // // // // // //       throw new ForbiddenError(
// // // // // // //         "Too many incorrect attempts - request a new code",
// // // // // // //       );
// // // // // // //     }
// // // // // // //     if (!result.valid) {
// // // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // // //     }

// // // // // // //     const profiles = await Customer.findAll({
// // // // // // //       where: { tenantId, phone },
// // // // // // //       include: [Card],
// // // // // // //       order: [["createdAt", "ASC"]],
// // // // // // //     });

// // // // // // //     if (profiles.length === 0) {
// // // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // // //     }

// // // // // // //     // Short-lived proof-of-verification token, NOT a session token -
// // // // // // //     // it can only ever be used for setInitialPassword below, never to
// // // // // // //     // access /customer/me or any other authenticated route. Stateless
// // // // // // //     // JWT on purpose, so this step doesn't need its own Redis/MySQL
// // // // // // //     // record at all - the OTP itself was already consumed by
// // // // // // //     // otpStore.verify() above.
// // // // // // //     const token = jwt.sign(
// // // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // // //     );

// // // // // // //     return {
// // // // // // //       exists: true,
// // // // // // //       token,
// // // // // // //       profiles: profiles.map((c) => ({
// // // // // // //         id: c.id,
// // // // // // //         name: c.name,
// // // // // // //         cardNumber: (c as any).Cards?.[0]?.rfidUid ?? null,
// // // // // // //         balance: (c as any).Cards?.[0]
// // // // // // //           ? Number((c as any).Cards[0].mainBalance) +
// // // // // // //             Number((c as any).Cards[0].bonusBalance)
// // // // // // //           : 0,
// // // // // // //         isVip: c.isVip,
// // // // // // //         hasPassword: !!c.passwordHash,
// // // // // // //       })),
// // // // // // //     };
// // // // // // //   }

// // // // // // //   // Step 3 (first-time only) - set a password using the OTP-verified
// // // // // // //   // token as proof of ownership, since there's no session yet.
// // // // // // //   async setInitialPassword(
// // // // // // //     tenantId: string,
// // // // // // //     customerId: string,
// // // // // // //     token: string,
// // // // // // //     newPassword: string,
// // // // // // //   ) {
// // // // // // //     if (newPassword.length < 8) {
// // // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // // //     }

// // // // // // //     let payload: any;
// // // // // // //     try {
// // // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // // //     } catch {
// // // // // // //       throw new UnauthorizedError(
// // // // // // //         "Verification expired - verify your number again",
// // // // // // //       );
// // // // // // //     }
// // // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // // //     }

// // // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // // //       tenantId,
// // // // // // //       customerId,
// // // // // // //     );
// // // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // // //     if (customer.phone !== payload.phone) {
// // // // // // //       throw new ForbiddenError(
// // // // // // //         "This token doesn't match this profile's phone number",
// // // // // // //       );
// // // // // // //     }

// // // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // // //     await customer.update({ passwordHash });

// // // // // // //     return { success: true };
// // // // // // //   }

// // // // // // //   // Step 4 - the normal returning-user path.
// // // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // // //     const customer = await customerRepository.findByPhoneForTenant(
// // // // // // //       tenantId,
// // // // // // //       phone,
// // // // // // //     );
// // // // // // //     if (!customer || !customer.passwordHash) {
// // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // //     }
// // // // // // //     const valid = await bcrypt.compare(password, customer.passwordHash);
// // // // // // //     if (!valid) {
// // // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // // //     }

// // // // // // //     const sessionToken = jwt.sign(
// // // // // // //       { tenantId, customerId: customer.id, purpose: "customer_session" },
// // // // // // //       CUSTOMER_JWT_SECRET,
// // // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // // //     );

// // // // // // //     return {
// // // // // // //       token: sessionToken,
// // // // // // //       customer: { id: customer.id, name: customer.name, phone: customer.phone },
// // // // // // //     };
// // // // // // //   }
// // // // // // // }

// // // // // // // export default new CustomerAuthService();

// // // // // // import jwt from "jsonwebtoken";
// // // // // // import bcrypt from "bcryptjs";
// // // // // // import otpStore from "./otpStore.service";
// // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // import Customer from "../db/models/customer";
// // // // // // import Card from "../db/models/card";
// // // // // // import Location from "../db/models/location";
// // // // // // import {
// // // // // //   BadRequestError,
// // // // // //   ForbiddenError,
// // // // // //   NotFoundError,
// // // // // //   UnauthorizedError,
// // // // // // } from "../utils/errors/app.error";

// // // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // // class CustomerAuthService {
// // // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // // //   // add a field here once, every caller gets it, instead of four
// // // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // // //     const card = customer.Cards?.[0];
// // // // // //     return {
// // // // // //       id: customer.id,
// // // // // //       name: customer.name,
// // // // // //       phone: customer.phone,
// // // // // //       email: customer.email,
// // // // // //       dob: customer.dob,
// // // // // //       isVip: customer.isVip,
// // // // // //       hasPassword: !!customer.passwordHash,
// // // // // //       homeBranchId: customer.locationId,
// // // // // //       homeBranchName: location?.name ?? null,
// // // // // //       cardId: card?.id ?? null,
// // // // // //       cardNumber: card?.rfidUid ?? null,
// // // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // // //       cardStatus: card?.status ?? null,
// // // // // //     };
// // // // // //   }

// // // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // // //     const locations = await Location.findAll({
// // // // // //       where: { id: locationIds, tenantId },
// // // // // //     });
// // // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // // //   }

// // // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // // //     // never reveal whether a number is registered" design. That
// // // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // // //     // every account is created by staff in person - so "does this
// // // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // // //     // check should be removed - it becomes a real enumeration risk
// // // // // //     // the moment strangers can register accounts of their own.
// // // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // // //     if (exists === 0) {
// // // // // //       throw new NotFoundError(
// // // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // // //       );
// // // // // //     }

// // // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // // //       // eslint-disable-next-line no-console
// // // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // // //       return { devCode: code };
// // // // // //     }
// // // // // //     return { devCode: null };
// // // // // //   }

// // // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // // //     if (result.lockedOut) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "Too many incorrect attempts - request a new code",
// // // // // //       );
// // // // // //     }
// // // // // //     if (!result.valid) {
// // // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // // //     }

// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     if (profiles.length === 0) {
// // // // // //       return { exists: false, token: null, profiles: [] };
// // // // // //     }

// // // // // //     const token = jwt.sign(
// // // // // //       { tenantId, phone, purpose: "set_password" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       exists: true,
// // // // // //       token,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   async setInitialPassword(
// // // // // //     tenantId: string,
// // // // // //     customerId: string,
// // // // // //     token: string,
// // // // // //     newPassword: string,
// // // // // //   ) {
// // // // // //     if (newPassword.length < 8) {
// // // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // // //     }

// // // // // //     let payload: any;
// // // // // //     try {
// // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // //     } catch {
// // // // // //       throw new UnauthorizedError(
// // // // // //         "Verification expired - verify your number again",
// // // // // //       );
// // // // // //     }
// // // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // //     }

// // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // //       tenantId,
// // // // // //       customerId,
// // // // // //     );
// // // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // // //     if (customer.phone !== payload.phone) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "This token doesn't match this profile's phone number",
// // // // // //       );
// // // // // //     }

// // // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // // //     await customer.update({ passwordHash });

// // // // // //     return { success: true };
// // // // // //   }

// // // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // // //   // phone and checked the password against only that one, which is
// // // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // // //   // this whole system is built around). Now checks the password
// // // // // //   // against every profile on the phone; ANY match proves phone
// // // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // // //   // not just the one whose password matched, so the app can show the
// // // // // //   // same picker used after OTP.
// // // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     if (profiles.length === 0) {
// // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // //     }

// // // // // //     let matched = false;
// // // // // //     for (const c of profiles) {
// // // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // // //         matched = true;
// // // // // //         break;
// // // // // //       }
// // // // // //     }
// // // // // //     if (!matched) {
// // // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // // //     }

// // // // // //     const sessionToken = jwt.sign(
// // // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       token: sessionToken,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // // //     let payload: any;
// // // // // //     try {
// // // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // // //     } catch {
// // // // // //       throw new UnauthorizedError(
// // // // // //         "Verification expired - verify your number again",
// // // // // //       );
// // // // // //     }
// // // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // // //     }
// // // // // //     return payload as { tenantId: string; phone: string };
// // // // // //   }

// // // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // // //   // same reason. customerId is still accepted (the caller already
// // // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // // //   // what the session is scoped to - it's only used here to confirm
// // // // // //   // the click was valid before issuing a session for the whole phone.
// // // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // // //       tenantId,
// // // // // //       customerId,
// // // // // //     );
// // // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // // //     if (clicked.phone !== payload.phone) {
// // // // // //       throw new ForbiddenError(
// // // // // //         "This token doesn't match this profile's phone number",
// // // // // //       );
// // // // // //     }

// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone: payload.phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });

// // // // // //     const sessionToken = jwt.sign(
// // // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // // //       CUSTOMER_JWT_SECRET,
// // // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // // //     );

// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // // //     return {
// // // // // //       token: sessionToken,
// // // // // //       profiles: profiles.map((c) =>
// // // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //       ),
// // // // // //     };
// // // // // //   }

// // // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // // //   // re-running OTP or re-entering the password. This is what
// // // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // // //     const profiles = await Customer.findAll({
// // // // // //       where: { tenantId, phone },
// // // // // //       include: [Card],
// // // // // //       order: [["createdAt", "ASC"]],
// // // // // //     });
// // // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // // //     return profiles.map((c) =>
// // // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // // //     );
// // // // // //   }

// // // // // //   // NEW - customer-safe branch list. Deliberately exposes only
// // // // // //   // display fields (no GSTIN, receipt settings, VIP threshold, or
// // // // // //   // anything staff-only) and only ACTIVE branches - a customer has no
// // // // // //   // reason to see an inactive/closed one.
// // // // // //   async getBranches(tenantId: string) {
// // // // // //     const locations = await Location.findAll({
// // // // // //       where: { tenantId, status: "active" },
// // // // // //       order: [["name", "ASC"]],
// // // // // //     });
// // // // // //     return locations.map((l) => ({
// // // // // //       id: l.id,
// // // // // //       name: l.name,
// // // // // //       city: l.city,
// // // // // //       address: l.address,
// // // // // //       phone: l.phone,
// // // // // //     }));
// // // // // //   }
// // // // // // }

// // // // // // export default new CustomerAuthService();

// // // // // import jwt from "jsonwebtoken";
// // // // // import bcrypt from "bcryptjs";
// // // // // import otpStore from "./otpStore.service";
// // // // // import customerRepository from "../repositories/customer.repository";
// // // // // import Customer from "../db/models/customer";
// // // // // import Card from "../db/models/card";
// // // // // import Location from "../db/models/location";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   ForbiddenError,
// // // // //   NotFoundError,
// // // // //   UnauthorizedError,
// // // // // } from "../utils/errors/app.error";

// // // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // // const OTP_DELIVERY_BYPASSED = true;

// // // // // class CustomerAuthService {
// // // // //   // NEW - the single source of truth for "everything a profile screen
// // // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // // //   // add a field here once, every caller gets it, instead of four
// // // // //   // near-duplicate shaping functions drifting apart over time.
// // // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // // //     const card = customer.Cards?.[0];
// // // // //     return {
// // // // //       id: customer.id,
// // // // //       name: customer.name,
// // // // //       phone: customer.phone,
// // // // //       email: customer.email,
// // // // //       dob: customer.dob,
// // // // //       isVip: customer.isVip,
// // // // //       hasPassword: !!customer.passwordHash,
// // // // //       homeBranchId: customer.locationId,
// // // // //       homeBranchName: location?.name ?? null,
// // // // //       cardId: card?.id ?? null,
// // // // //       cardNumber: card?.rfidUid ?? null,
// // // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // // //       cardStatus: card?.status ?? null,
// // // // //     };
// // // // //   }

// // // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // // //     const locations = await Location.findAll({
// // // // //       where: { id: locationIds, tenantId },
// // // // //     });
// // // // //     return new Map(locations.map((l) => [l.id, l]));
// // // // //   }

// // // // //   // NEW - powers the smart login flow: check what to show the
// // // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // // //   // "at least one profile on this phone has a password set" - since
// // // // //   // login() already succeeds if ANY one profile's password matches
// // // // //   // (phone-scoped session), that's the correct definition of "can
// // // // //   // this phone log in with a password right now."
// // // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       attributes: ["id", "passwordHash"],
// // // // //     });
// // // // //     if (profiles.length === 0) {
// // // // //       return { exists: false, hasPassword: false };
// // // // //     }
// // // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // // //     return { exists: true, hasPassword };
// // // // //   }

// // // // //   async requestOtp(tenantId: string, phone: string) {
// // // // //     // NEW - deliberate reversal of the original "always succeed,
// // // // //     // never reveal whether a number is registered" design. That
// // // // //     // design exists to prevent enumeration attacks on normal consumer
// // // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // // //     // every account is created by staff in person - so "does this
// // // // //     // number have a GameOn account" isn't sensitive here the way it
// // // // //     // would be elsewhere. If self-signup is ever added later, this
// // // // //     // check should be removed - it becomes a real enumeration risk
// // // // //     // the moment strangers can register accounts of their own.
// // // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // // //     if (exists === 0) {
// // // // //       throw new NotFoundError(
// // // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // // //       );
// // // // //     }

// // // // //     const { code } = await otpStore.create(tenantId, phone);
// // // // //     if (OTP_DELIVERY_BYPASSED) {
// // // // //       // eslint-disable-next-line no-console
// // // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // // //       return { devCode: code };
// // // // //     }
// // // // //     return { devCode: null };
// // // // //   }

// // // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // // //     if (result.lockedOut) {
// // // // //       throw new ForbiddenError(
// // // // //         "Too many incorrect attempts - request a new code",
// // // // //       );
// // // // //     }
// // // // //     if (!result.valid) {
// // // // //       throw new BadRequestError("Incorrect or expired code");
// // // // //     }

// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     if (profiles.length === 0) {
// // // // //       return { exists: false, token: null, profiles: [] };
// // // // //     }

// // // // //     const token = jwt.sign(
// // // // //       { tenantId, phone, purpose: "set_password" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       exists: true,
// // // // //       token,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   async setInitialPassword(
// // // // //     tenantId: string,
// // // // //     customerId: string,
// // // // //     token: string,
// // // // //     newPassword: string,
// // // // //   ) {
// // // // //     if (newPassword.length < 8) {
// // // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // // //     }

// // // // //     let payload: any;
// // // // //     try {
// // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError(
// // // // //         "Verification expired - verify your number again",
// // // // //       );
// // // // //     }
// // // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // //     }

// // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // //       tenantId,
// // // // //       customerId,
// // // // //     );
// // // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // // //     if (customer.phone !== payload.phone) {
// // // // //       throw new ForbiddenError(
// // // // //         "This token doesn't match this profile's phone number",
// // // // //       );
// // // // //     }

// // // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // // //     await customer.update({ passwordHash });

// // // // //     return { success: true };
// // // // //   }

// // // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // // //   // phone and checked the password against only that one, which is
// // // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // // //   // this whole system is built around). Now checks the password
// // // // //   // against every profile on the phone; ANY match proves phone
// // // // //   // ownership and issues one PHONE-scoped session covering all of
// // // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // // //   // not just the one whose password matched, so the app can show the
// // // // //   // same picker used after OTP.
// // // // //   async login(tenantId: string, phone: string, password: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     if (profiles.length === 0) {
// // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // //     }

// // // // //     let matched = false;
// // // // //     for (const c of profiles) {
// // // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // // //         matched = true;
// // // // //         break;
// // // // //       }
// // // // //     }
// // // // //     if (!matched) {
// // // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // // //     }

// // // // //     const sessionToken = jwt.sign(
// // // // //       { tenantId, phone, purpose: "customer_session" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       token: sessionToken,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // // //     let payload: any;
// // // // //     try {
// // // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // // //     } catch {
// // // // //       throw new UnauthorizedError(
// // // // //         "Verification expired - verify your number again",
// // // // //       );
// // // // //     }
// // // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // // //       throw new UnauthorizedError("Invalid verification token");
// // // // //     }
// // // // //     return payload as { tenantId: string; phone: string };
// // // // //   }

// // // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // // //   // same reason. customerId is still accepted (the caller already
// // // // //   // proved which profile they clicked in the picker) but is no longer
// // // // //   // what the session is scoped to - it's only used here to confirm
// // // // //   // the click was valid before issuing a session for the whole phone.
// // // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // // //     const clicked = await customerRepository.findByIdForTenant(
// // // // //       tenantId,
// // // // //       customerId,
// // // // //     );
// // // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // // //     if (clicked.phone !== payload.phone) {
// // // // //       throw new ForbiddenError(
// // // // //         "This token doesn't match this profile's phone number",
// // // // //       );
// // // // //     }

// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone: payload.phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });

// // // // //     const sessionToken = jwt.sign(
// // // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // // //       CUSTOMER_JWT_SECRET,
// // // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // // //     );

// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // // //     return {
// // // // //       token: sessionToken,
// // // // //       profiles: profiles.map((c) =>
// // // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //       ),
// // // // //     };
// // // // //   }

// // // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // // //   // re-running OTP or re-entering the password. This is what
// // // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // // //     const profiles = await Customer.findAll({
// // // // //       where: { tenantId, phone },
// // // // //       include: [Card],
// // // // //       order: [["createdAt", "ASC"]],
// // // // //     });
// // // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // // //     return profiles.map((c) =>
// // // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // // //     );
// // // // //   }

// // // // //   // NEW - customer-safe branch list. Deliberately exposes only
// // // // //   // display fields (no GSTIN, receipt settings, VIP threshold, or
// // // // //   // anything staff-only) and only ACTIVE branches - a customer has no
// // // // //   // reason to see an inactive/closed one.
// // // // //   async getBranches(tenantId: string) {
// // // // //     const locations = await Location.findAll({
// // // // //       where: { tenantId, status: "active" },
// // // // //       order: [["name", "ASC"]],
// // // // //     });
// // // // //     return locations.map((l) => ({
// // // // //       id: l.id,
// // // // //       name: l.name,
// // // // //       city: l.city,
// // // // //       address: l.address,
// // // // //       phone: l.phone,
// // // // //     }));
// // // // //   }
// // // // // }

// // // // // export default new CustomerAuthService();

// // // // import jwt from "jsonwebtoken";
// // // // import bcrypt from "bcryptjs";
// // // // import { Op } from "sequelize";
// // // // import otpStore from "./otpStore.service";
// // // // import customerRepository from "../repositories/customer.repository";
// // // // import Customer from "../db/models/customer";
// // // // import Card from "../db/models/card";
// // // // import Location from "../db/models/location";
// // // // import {
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // //   UnauthorizedError,
// // // // } from "../utils/errors/app.error";

// // // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // // const CUSTOMER_SESSION_DAYS = 30;
// // // // const OTP_DELIVERY_BYPASSED = true;

// // // // class CustomerAuthService {
// // // //   // NEW - the single source of truth for "everything a profile screen
// // // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // // //   // add a field here once, every caller gets it, instead of four
// // // //   // near-duplicate shaping functions drifting apart over time.
// // // //   private toProfileSummary(customer: any, location?: Location | null) {
// // // //     const card = customer.Cards?.[0];
// // // //     return {
// // // //       id: customer.id,
// // // //       name: customer.name,
// // // //       phone: customer.phone,
// // // //       email: customer.email,
// // // //       dob: customer.dob,
// // // //       isVip: customer.isVip,
// // // //       hasPassword: !!customer.passwordHash,
// // // //       homeBranchId: customer.locationId,
// // // //       homeBranchName: location?.name ?? null,
// // // //       cardId: card?.id ?? null,
// // // //       cardNumber: card?.rfidUid ?? null,
// // // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // // //       tickets: card ? Number(card.ticketBalance) : 0,
// // // //       cardStatus: card?.status ?? null,
// // // //     };
// // // //   }

// // // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // // //     if (locationIds.length === 0) return new Map<string, Location>();
// // // //     const locations = await Location.findAll({
// // // //       where: { id: locationIds, tenantId },
// // // //     });
// // // //     return new Map(locations.map((l) => [l.id, l]));
// // // //   }

// // // //   // NEW - powers the smart login flow: check what to show the
// // // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // // //   // "at least one profile on this phone has a password set" - since
// // // //   // login() already succeeds if ANY one profile's password matches
// // // //   // (phone-scoped session), that's the correct definition of "can
// // // //   // this phone log in with a password right now."
// // // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       attributes: ["id", "passwordHash"],
// // // //     });
// // // //     if (profiles.length === 0) {
// // // //       return { exists: false, hasPassword: false };
// // // //     }
// // // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // // //     return { exists: true, hasPassword };
// // // //   }

// // // //   async requestOtp(tenantId: string, phone: string) {
// // // //     // NEW - deliberate reversal of the original "always succeed,
// // // //     // never reveal whether a number is registered" design. That
// // // //     // design exists to prevent enumeration attacks on normal consumer
// // // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // // //     // every account is created by staff in person - so "does this
// // // //     // number have a GameOn account" isn't sensitive here the way it
// // // //     // would be elsewhere. If self-signup is ever added later, this
// // // //     // check should be removed - it becomes a real enumeration risk
// // // //     // the moment strangers can register accounts of their own.
// // // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // // //     if (exists === 0) {
// // // //       throw new NotFoundError(
// // // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // // //       );
// // // //     }

// // // //     const { code } = await otpStore.create(tenantId, phone);
// // // //     if (OTP_DELIVERY_BYPASSED) {
// // // //       // eslint-disable-next-line no-console
// // // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // // //       return { devCode: code };
// // // //     }
// // // //     return { devCode: null };
// // // //   }

// // // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // // //     const result = await otpStore.verify(tenantId, phone, code);

// // // //     if (result.lockedOut) {
// // // //       throw new ForbiddenError(
// // // //         "Too many incorrect attempts - request a new code",
// // // //       );
// // // //     }
// // // //     if (!result.valid) {
// // // //       throw new BadRequestError("Incorrect or expired code");
// // // //     }

// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     if (profiles.length === 0) {
// // // //       return { exists: false, token: null, profiles: [] };
// // // //     }

// // // //     const token = jwt.sign(
// // // //       { tenantId, phone, purpose: "set_password" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       exists: true,
// // // //       token,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   async setInitialPassword(
// // // //     tenantId: string,
// // // //     customerId: string,
// // // //     token: string,
// // // //     newPassword: string,
// // // //   ) {
// // // //     if (newPassword.length < 8) {
// // // //       throw new BadRequestError("Password must be at least 8 characters");
// // // //     }

// // // //     let payload: any;
// // // //     try {
// // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // //     } catch {
// // // //       throw new UnauthorizedError(
// // // //         "Verification expired - verify your number again",
// // // //       );
// // // //     }
// // // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // // //       throw new UnauthorizedError("Invalid verification token");
// // // //     }

// // // //     const customer = await customerRepository.findByIdForTenant(
// // // //       tenantId,
// // // //       customerId,
// // // //     );
// // // //     if (!customer) throw new NotFoundError("Customer not found");
// // // //     if (customer.phone !== payload.phone) {
// // // //       throw new ForbiddenError(
// // // //         "This token doesn't match this profile's phone number",
// // // //       );
// // // //     }

// // // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // // //     await customer.update({ passwordHash });

// // // //     return { success: true };
// // // //   }

// // // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // // //   // phone and checked the password against only that one, which is
// // // //   // wrong the moment a phone has multiple profiles (the exact case
// // // //   // this whole system is built around). Now checks the password
// // // //   // against every profile on the phone; ANY match proves phone
// // // //   // ownership and issues one PHONE-scoped session covering all of
// // // //   // them, matching the OTP flow's trust model. Returns every profile,
// // // //   // not just the one whose password matched, so the app can show the
// // // //   // same picker used after OTP.
// // // //   async login(tenantId: string, phone: string, password: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     if (profiles.length === 0) {
// // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // //     }

// // // //     let matched = false;
// // // //     for (const c of profiles) {
// // // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // // //         matched = true;
// // // //         break;
// // // //       }
// // // //     }
// // // //     if (!matched) {
// // // //       throw new UnauthorizedError("Incorrect phone number or password");
// // // //     }

// // // //     const sessionToken = jwt.sign(
// // // //       { tenantId, phone, purpose: "customer_session" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       token: sessionToken,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   private verifyOtpToken(tenantId: string, token: string) {
// // // //     let payload: any;
// // // //     try {
// // // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // // //     } catch {
// // // //       throw new UnauthorizedError(
// // // //         "Verification expired - verify your number again",
// // // //       );
// // // //     }
// // // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // // //       throw new UnauthorizedError("Invalid verification token");
// // // //     }
// // // //     return payload as { tenantId: string; phone: string };
// // // //   }

// // // //   // CHANGED - same phone-scoped session as login() above, for the
// // // //   // same reason. customerId is still accepted (the caller already
// // // //   // proved which profile they clicked in the picker) but is no longer
// // // //   // what the session is scoped to - it's only used here to confirm
// // // //   // the click was valid before issuing a session for the whole phone.
// // // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // // //     const payload = this.verifyOtpToken(tenantId, token);

// // // //     const clicked = await customerRepository.findByIdForTenant(
// // // //       tenantId,
// // // //       customerId,
// // // //     );
// // // //     if (!clicked) throw new NotFoundError("Customer not found");
// // // //     if (clicked.phone !== payload.phone) {
// // // //       throw new ForbiddenError(
// // // //         "This token doesn't match this profile's phone number",
// // // //       );
// // // //     }

// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone: payload.phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });

// // // //     const sessionToken = jwt.sign(
// // // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // // //       CUSTOMER_JWT_SECRET,
// // // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // // //     );

// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // // //     return {
// // // //       token: sessionToken,
// // // //       profiles: profiles.map((c) =>
// // // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //       ),
// // // //     };
// // // //   }

// // // //   // NEW - lets the app re-fetch the profile list any time (app
// // // //   // relaunch, pull-to-refresh) using only the session token, without
// // // //   // re-running OTP or re-entering the password. This is what
// // // //   // useAuth()'s `profiles` state should refresh from on app start.
// // // //   async getMyProfiles(tenantId: string, phone: string) {
// // // //     const profiles = await Customer.findAll({
// // // //       where: { tenantId, phone },
// // // //       include: [Card],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });
// // // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // // //     return profiles.map((c) =>
// // // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // // //     );
// // // //   }

// // // //   // customer-safe branch list. Deliberately exposes only display
// // // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // // //   // staff-only). Shows operationally active branches AND branches
// // // //   // marked "coming_soon" even if they aren't active yet - a new
// // // //   // store being set up is exactly the case that should still be
// // // //   // visible to customers as an announcement, not hidden until it
// // // //   // flips to active.
// // // //   async getBranches(tenantId: string) {
// // // //     const locations = await Location.findAll({
// // // //       where: {
// // // //         tenantId,
// // // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // // //       },
// // // //       order: [["name", "ASC"]],
// // // //     });
// // // //     return locations.map((l) => ({
// // // //       id: l.id,
// // // //       name: l.name,
// // // //       city: l.city,
// // // //       address: l.address,
// // // //       phone: l.phone,
// // // //       imageUrl: l.imageUrl,
// // // //       lat: l.latitude ? Number(l.latitude) : null,
// // // //       lng: l.longitude ? Number(l.longitude) : null,
// // // //       status: l.marketingStatus,
// // // //       openingDate: l.openingDate,
// // // //     }));
// // // //   }
// // // // }

// // // // export default new CustomerAuthService();

// // // import jwt from "jsonwebtoken";
// // // import bcrypt from "bcryptjs";
// // // import { Op } from "sequelize";
// // // import otpStore from "./otpStore.service";
// // // import customerRepository from "../repositories/customer.repository";
// // // import Customer from "../db/models/customer";
// // // import Card from "../db/models/card";
// // // import Location from "../db/models/location";
// // // import Package from "../db/models/package";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // //   UnauthorizedError,
// // // } from "../utils/errors/app.error";

// // // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // // const CUSTOMER_SESSION_DAYS = 30;
// // // const OTP_DELIVERY_BYPASSED = true;

// // // class CustomerAuthService {
// // //   // NEW - the single source of truth for "everything a profile screen
// // //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// // //   // AND getMyProfiles below, so all four stay in sync automatically -
// // //   // add a field here once, every caller gets it, instead of four
// // //   // near-duplicate shaping functions drifting apart over time.
// // //   private toProfileSummary(customer: any, location?: Location | null) {
// // //     const card = customer.Cards?.[0];
// // //     return {
// // //       id: customer.id,
// // //       name: customer.name,
// // //       phone: customer.phone,
// // //       email: customer.email,
// // //       dob: customer.dob,
// // //       isVip: customer.isVip,
// // //       hasPassword: !!customer.passwordHash,
// // //       homeBranchId: customer.locationId,
// // //       homeBranchName: location?.name ?? null,
// // //       cardId: card?.id ?? null,
// // //       cardNumber: card?.rfidUid ?? null,
// // //       balance: card ? Number(card.mainBalance) + Number(card.bonusBalance) : 0,
// // //       tickets: card ? Number(card.ticketBalance) : 0,
// // //       cardStatus: card?.status ?? null,
// // //     };
// // //   }

// // //   private async hydrateLocations(tenantId: string, customers: Customer[]) {
// // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // //     if (locationIds.length === 0) return new Map<string, Location>();
// // //     const locations = await Location.findAll({
// // //       where: { id: locationIds, tenantId },
// // //     });
// // //     return new Map(locations.map((l) => [l.id, l]));
// // //   }

// // //   // NEW - powers the smart login flow: check what to show the
// // //   // customer BEFORE committing to sending an OTP. hasPassword means
// // //   // "at least one profile on this phone has a password set" - since
// // //   // login() already succeeds if ANY one profile's password matches
// // //   // (phone-scoped session), that's the correct definition of "can
// // //   // this phone log in with a password right now."
// // //   async checkPhoneStatus(tenantId: string, phone: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       attributes: ["id", "passwordHash"],
// // //     });
// // //     if (profiles.length === 0) {
// // //       return { exists: false, hasPassword: false };
// // //     }
// // //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// // //     return { exists: true, hasPassword };
// // //   }

// // //   async requestOtp(tenantId: string, phone: string) {
// // //     // NEW - deliberate reversal of the original "always succeed,
// // //     // never reveal whether a number is registered" design. That
// // //     // design exists to prevent enumeration attacks on normal consumer
// // //     // apps with self-signup. GameOn has NO self-signup path at all -
// // //     // every account is created by staff in person - so "does this
// // //     // number have a GameOn account" isn't sensitive here the way it
// // //     // would be elsewhere. If self-signup is ever added later, this
// // //     // check should be removed - it becomes a real enumeration risk
// // //     // the moment strangers can register accounts of their own.
// // //     const exists = await Customer.count({ where: { tenantId, phone } });
// // //     if (exists === 0) {
// // //       throw new NotFoundError(
// // //         "No account found for this number. Please visit a GameOn store to get a card.",
// // //       );
// // //     }

// // //     const { code } = await otpStore.create(tenantId, phone);
// // //     if (OTP_DELIVERY_BYPASSED) {
// // //       // eslint-disable-next-line no-console
// // //       console.log(`[customer-otp] ${phone} → ${code}`);
// // //       return { devCode: code };
// // //     }
// // //     return { devCode: null };
// // //   }

// // //   async verifyOtp(tenantId: string, phone: string, code: string) {
// // //     const result = await otpStore.verify(tenantId, phone, code);

// // //     if (result.lockedOut) {
// // //       throw new ForbiddenError(
// // //         "Too many incorrect attempts - request a new code",
// // //       );
// // //     }
// // //     if (!result.valid) {
// // //       throw new BadRequestError("Incorrect or expired code");
// // //     }

// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     if (profiles.length === 0) {
// // //       return { exists: false, token: null, profiles: [] };
// // //     }

// // //     const token = jwt.sign(
// // //       { tenantId, phone, purpose: "set_password" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       exists: true,
// // //       token,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   async setInitialPassword(
// // //     tenantId: string,
// // //     customerId: string,
// // //     token: string,
// // //     newPassword: string,
// // //   ) {
// // //     if (newPassword.length < 8) {
// // //       throw new BadRequestError("Password must be at least 8 characters");
// // //     }

// // //     let payload: any;
// // //     try {
// // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // //     } catch {
// // //       throw new UnauthorizedError(
// // //         "Verification expired - verify your number again",
// // //       );
// // //     }
// // //     if (payload.purpose !== "set_password" || payload.tenantId !== tenantId) {
// // //       throw new UnauthorizedError("Invalid verification token");
// // //     }

// // //     const customer = await customerRepository.findByIdForTenant(
// // //       tenantId,
// // //       customerId,
// // //     );
// // //     if (!customer) throw new NotFoundError("Customer not found");
// // //     if (customer.phone !== payload.phone) {
// // //       throw new ForbiddenError(
// // //         "This token doesn't match this profile's phone number",
// // //       );
// // //     }

// // //     const passwordHash = await bcrypt.hash(newPassword, 10);
// // //     await customer.update({ passwordHash });

// // //     return { success: true };
// // //   }

// // //   // CHANGED - was single-profile: found ONE arbitrary match on this
// // //   // phone and checked the password against only that one, which is
// // //   // wrong the moment a phone has multiple profiles (the exact case
// // //   // this whole system is built around). Now checks the password
// // //   // against every profile on the phone; ANY match proves phone
// // //   // ownership and issues one PHONE-scoped session covering all of
// // //   // them, matching the OTP flow's trust model. Returns every profile,
// // //   // not just the one whose password matched, so the app can show the
// // //   // same picker used after OTP.
// // //   async login(tenantId: string, phone: string, password: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     if (profiles.length === 0) {
// // //       throw new UnauthorizedError("Incorrect phone number or password");
// // //     }

// // //     let matched = false;
// // //     for (const c of profiles) {
// // //       if (c.passwordHash && (await bcrypt.compare(password, c.passwordHash))) {
// // //         matched = true;
// // //         break;
// // //       }
// // //     }
// // //     if (!matched) {
// // //       throw new UnauthorizedError("Incorrect phone number or password");
// // //     }

// // //     const sessionToken = jwt.sign(
// // //       { tenantId, phone, purpose: "customer_session" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       token: sessionToken,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   private verifyOtpToken(tenantId: string, token: string) {
// // //     let payload: any;
// // //     try {
// // //       payload = jwt.verify(token, CUSTOMER_JWT_SECRET);
// // //     } catch {
// // //       throw new UnauthorizedError(
// // //         "Verification expired - verify your number again",
// // //       );
// // //     }
// // //     if (payload.purpose !== "otp_verified" || payload.tenantId !== tenantId) {
// // //       throw new UnauthorizedError("Invalid verification token");
// // //     }
// // //     return payload as { tenantId: string; phone: string };
// // //   }

// // //   // CHANGED - same phone-scoped session as login() above, for the
// // //   // same reason. customerId is still accepted (the caller already
// // //   // proved which profile they clicked in the picker) but is no longer
// // //   // what the session is scoped to - it's only used here to confirm
// // //   // the click was valid before issuing a session for the whole phone.
// // //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// // //     const payload = this.verifyOtpToken(tenantId, token);

// // //     const clicked = await customerRepository.findByIdForTenant(
// // //       tenantId,
// // //       customerId,
// // //     );
// // //     if (!clicked) throw new NotFoundError("Customer not found");
// // //     if (clicked.phone !== payload.phone) {
// // //       throw new ForbiddenError(
// // //         "This token doesn't match this profile's phone number",
// // //       );
// // //     }

// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone: payload.phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     const sessionToken = jwt.sign(
// // //       { tenantId, phone: payload.phone, purpose: "customer_session" },
// // //       CUSTOMER_JWT_SECRET,
// // //       { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
// // //     );

// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);

// // //     return {
// // //       token: sessionToken,
// // //       profiles: profiles.map((c) =>
// // //         this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //       ),
// // //     };
// // //   }

// // //   // NEW - lets the app re-fetch the profile list any time (app
// // //   // relaunch, pull-to-refresh) using only the session token, without
// // //   // re-running OTP or re-entering the password. This is what
// // //   // useAuth()'s `profiles` state should refresh from on app start.
// // //   async getMyProfiles(tenantId: string, phone: string) {
// // //     const profiles = await Customer.findAll({
// // //       where: { tenantId, phone },
// // //       include: [Card],
// // //       order: [["createdAt", "ASC"]],
// // //     });
// // //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// // //     return profiles.map((c) =>
// // //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// // //     );
// // //   }

// // //   // customer-safe branch list. Deliberately exposes only display
// // //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// // //   // staff-only). Shows operationally active branches AND branches
// // //   // marked "coming_soon" even if they aren't active yet - a new
// // //   // store being set up is exactly the case that should still be
// // //   // visible to customers as an announcement, not hidden until it
// // //   // flips to active.
// // //   async getBranches(tenantId: string) {
// // //     const locations = await Location.findAll({
// // //       where: {
// // //         tenantId,
// // //         [Op.or]: [{ status: "active" }, { marketingStatus: "coming_soon" }],
// // //       },
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return locations.map((l) => ({
// // //       id: l.id,
// // //       name: l.name,
// // //       city: l.city,
// // //       address: l.address,
// // //       phone: l.phone,
// // //       imageUrl: l.imageUrl,
// // //       lat: l.latitude ? Number(l.latitude) : null,
// // //       lng: l.longitude ? Number(l.longitude) : null,
// // //       status: l.marketingStatus,
// // //       openingDate: l.openingDate,
// // //     }));
// // //   }

// // //   // NEW - customer-safe package list for one branch. Built against
// // //   // the real package.service.ts/Package model, not guessed. Exposes
// // //   // only what a customer deciding whether to buy needs (name, type,
// // //   // price, what they get) - deliberately drops createdBy/creatorName
// // //   // (staff-internal) that the admin-facing toSummary() in
// // //   // package.service.ts includes. Only active packages, since an
// // //   // inactive one isn't purchasable and shouldn't be advertised.
// // //   async getBranchPackages(tenantId: string, locationId: string) {
// // //     const packages = await Package.findAll({
// // //       where: { tenantId, locationId, status: "active" },
// // //       order: [["basePrice", "ASC"]],
// // //     });
// // //     return packages.map((p) => ({
// // //       id: p.id,
// // //       name: p.name,
// // //       type: p.type,
// // //       basePrice: Number(p.basePrice),
// // //       bonusValue: Number(p.bonusValue),
// // //       guestCount: p.guestCount,
// // //       validityDays: p.validityDays,
// // //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// // //       validityHours: p.validityHours,
// // //     }));
// // //   }
// // // }

// // // export default new CustomerAuthService();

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
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// //   UnauthorizedError,
// // } from "../utils/errors/app.error";

// // const OTP_VERIFIED_TOKEN_MINUTES = 10;
// // const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// // const CUSTOMER_SESSION_DAYS = 30;
// // const OTP_DELIVERY_BYPASSED = true;

// // class CustomerAuthService {
// //   // NEW - the single source of truth for "everything a profile screen
// //   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
// //   // AND getMyProfiles below, so all four stay in sync automatically -
// //   // add a field here once, every caller gets it, instead of four
// //   // near-duplicate shaping functions drifting apart over time.
// //   private toProfileSummary(customer: any, location?: Location | null) {
// //     const card = customer.Cards?.[0];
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
// //       tickets: card ? Number(card.ticketBalance) : 0,
// //       cardStatus: card?.status ?? null,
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

// //   // NEW - powers the smart login flow: check what to show the
// //   // customer BEFORE committing to sending an OTP. hasPassword means
// //   // "at least one profile on this phone has a password set" - since
// //   // login() already succeeds if ANY one profile's password matches
// //   // (phone-scoped session), that's the correct definition of "can
// //   // this phone log in with a password right now."
// //   async checkPhoneStatus(tenantId: string, phone: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
// //       attributes: ["id", "passwordHash"],
// //     });
// //     if (profiles.length === 0) {
// //       return { exists: false, hasPassword: false };
// //     }
// //     const hasPassword = profiles.some((c) => !!c.passwordHash);
// //     return { exists: true, hasPassword };
// //   }

// //   async requestOtp(tenantId: string, phone: string) {
// //     // NEW - deliberate reversal of the original "always succeed,
// //     // never reveal whether a number is registered" design. That
// //     // design exists to prevent enumeration attacks on normal consumer
// //     // apps with self-signup. GameOn has NO self-signup path at all -
// //     // every account is created by staff in person - so "does this
// //     // number have a GameOn account" isn't sensitive here the way it
// //     // would be elsewhere. If self-signup is ever added later, this
// //     // check should be removed - it becomes a real enumeration risk
// //     // the moment strangers can register accounts of their own.
// //     const exists = await Customer.count({ where: { tenantId, phone } });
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
// //       where: { tenantId, phone },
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

// //   // CHANGED - was single-profile: found ONE arbitrary match on this
// //   // phone and checked the password against only that one, which is
// //   // wrong the moment a phone has multiple profiles (the exact case
// //   // this whole system is built around). Now checks the password
// //   // against every profile on the phone; ANY match proves phone
// //   // ownership and issues one PHONE-scoped session covering all of
// //   // them, matching the OTP flow's trust model. Returns every profile,
// //   // not just the one whose password matched, so the app can show the
// //   // same picker used after OTP.
// //   async login(tenantId: string, phone: string, password: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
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

// //   // CHANGED - same phone-scoped session as login() above, for the
// //   // same reason. customerId is still accepted (the caller already
// //   // proved which profile they clicked in the picker) but is no longer
// //   // what the session is scoped to - it's only used here to confirm
// //   // the click was valid before issuing a session for the whole phone.
// //   async loginWithOtp(tenantId: string, customerId: string, token: string) {
// //     const payload = this.verifyOtpToken(tenantId, token);

// //     const clicked = await customerRepository.findByIdForTenant(
// //       tenantId,
// //       customerId,
// //     );
// //     if (!clicked) throw new NotFoundError("Customer not found");
// //     if (clicked.phone !== payload.phone) {
// //       throw new ForbiddenError(
// //         "This token doesn't match this profile's phone number",
// //       );
// //     }

// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone: payload.phone },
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

// //   // NEW - lets the app re-fetch the profile list any time (app
// //   // relaunch, pull-to-refresh) using only the session token, without
// //   // re-running OTP or re-entering the password. This is what
// //   // useAuth()'s `profiles` state should refresh from on app start.
// //   async getMyProfiles(tenantId: string, phone: string) {
// //     const profiles = await Customer.findAll({
// //       where: { tenantId, phone },
// //       include: [Card],
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const locationMap = await this.hydrateLocations(tenantId, profiles);
// //     return profiles.map((c) =>
// //       this.toProfileSummary(c, locationMap.get(c.locationId)),
// //     );
// //   }

// //   // customer-safe branch list. Deliberately exposes only display
// //   // fields (no GSTIN, receipt settings, VIP threshold, or anything
// //   // staff-only). Shows operationally active branches AND branches
// //   // marked "coming_soon" even if they aren't active yet - a new
// //   // store being set up is exactly the case that should still be
// //   // visible to customers as an announcement, not hidden until it
// //   // flips to active.
// //   async getBranches(tenantId: string) {
// //     const locations = await Location.findAll({
// //       where: {
// //         tenantId,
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
// //     }));
// //   }

// //   // NEW - customer-safe package list for one branch. Built against
// //   // the real package.service.ts/Package model, not guessed. Exposes
// //   // only what a customer deciding whether to buy needs (name, type,
// //   // price, what they get) - deliberately drops createdBy/creatorName
// //   // (staff-internal) that the admin-facing toSummary() in
// //   // package.service.ts includes. Only active packages, since an
// //   // inactive one isn't purchasable and shouldn't be advertised.
// //   async getBranchPackages(tenantId: string, locationId: string) {
// //     const packages = await Package.findAll({
// //       where: { tenantId, locationId, status: "active" },
// //       order: [["basePrice", "ASC"]],
// //     });
// //     return packages.map((p) => ({
// //       id: p.id,
// //       name: p.name,
// //       type: p.type,
// //       basePrice: Number(p.basePrice),
// //       bonusValue: Number(p.bonusValue),
// //       guestCount: p.guestCount,
// //       validityDays: p.validityDays,
// //       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
// //       validityHours: p.validityHours,
// //     }));
// //   }

// //   // NEW - real transaction history for one profile, built against
// //   // the actual WalletTransaction model (not guessed). Deliberately
// //   // takes phone from the SESSION, not the request body, and verifies
// //   // the requested customerId genuinely belongs to that phone before
// //   // touching anything - otherwise one sibling on a shared number
// //   // could read another sibling's transaction history by guessing
// //   // their customerId. Reversed transactions are excluded: a reversal
// //   // means it didn't actually happen, so it shouldn't appear in a
// //   // customer-facing history that's meant to explain their current
// //   // balance.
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

// //     const card = (customer as any).Cards?.[0];
// //     if (!card) return [];

// //     const transactions = await WalletTransaction.findAll({
// //       where: { tenantId, cardId: card.id, isReversed: false },
// //       order: [["createdAt", "DESC"]],
// //       limit,
// //     });

// //     return transactions.map((t) => ({
// //       id: t.id,
// //       type: t.type,
// //       amountMain: Number(t.amountMain),
// //       amountBonus: Number(t.amountBonus),
// //       amountTickets: t.amountTickets,
// //       finalAmount: Number(t.finalAmount),
// //       paymentMode: t.paymentMode,
// //       receiptNumber: t.receiptNumber,
// //       createdAt: t.createdAt,
// //     }));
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
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
//   UnauthorizedError,
// } from "../utils/errors/app.error";

// const OTP_VERIFIED_TOKEN_MINUTES = 10;
// const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
// const CUSTOMER_SESSION_DAYS = 30;
// const OTP_DELIVERY_BYPASSED = true;

// class CustomerAuthService {
//   // NEW - the single source of truth for "everything a profile screen
//   // needs about one customer." Used by verifyOtp, login, loginWithOtp,
//   // AND getMyProfiles below, so all four stay in sync automatically -
//   // add a field here once, every caller gets it, instead of four
//   // near-duplicate shaping functions drifting apart over time.
//   private toProfileSummary(customer: any, location?: Location | null) {
//     const card = customer.Cards?.[0];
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
//       tickets: card ? Number(card.ticketBalance) : 0,
//       cardStatus: card?.status ?? null,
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

//   // NEW - powers the smart login flow: check what to show the
//   // customer BEFORE committing to sending an OTP. hasPassword means
//   // "at least one profile on this phone has a password set" - since
//   // login() already succeeds if ANY one profile's password matches
//   // (phone-scoped session), that's the correct definition of "can
//   // this phone log in with a password right now."
//   async checkPhoneStatus(tenantId: string, phone: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone },
//       attributes: ["id", "passwordHash"],
//     });
//     if (profiles.length === 0) {
//       return { exists: false, hasPassword: false };
//     }
//     const hasPassword = profiles.some((c) => !!c.passwordHash);
//     return { exists: true, hasPassword };
//   }

//   async requestOtp(tenantId: string, phone: string) {
//     // NEW - deliberate reversal of the original "always succeed,
//     // never reveal whether a number is registered" design. That
//     // design exists to prevent enumeration attacks on normal consumer
//     // apps with self-signup. GameOn has NO self-signup path at all -
//     // every account is created by staff in person - so "does this
//     // number have a GameOn account" isn't sensitive here the way it
//     // would be elsewhere. If self-signup is ever added later, this
//     // check should be removed - it becomes a real enumeration risk
//     // the moment strangers can register accounts of their own.
//     const exists = await Customer.count({ where: { tenantId, phone } });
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
//       where: { tenantId, phone },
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

//   // CHANGED - was single-profile: found ONE arbitrary match on this
//   // phone and checked the password against only that one, which is
//   // wrong the moment a phone has multiple profiles (the exact case
//   // this whole system is built around). Now checks the password
//   // against every profile on the phone; ANY match proves phone
//   // ownership and issues one PHONE-scoped session covering all of
//   // them, matching the OTP flow's trust model. Returns every profile,
//   // not just the one whose password matched, so the app can show the
//   // same picker used after OTP.
//   async login(tenantId: string, phone: string, password: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone },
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

//   // CHANGED - same phone-scoped session as login() above, for the
//   // same reason. customerId is still accepted (the caller already
//   // proved which profile they clicked in the picker) but is no longer
//   // what the session is scoped to - it's only used here to confirm
//   // the click was valid before issuing a session for the whole phone.
//   async loginWithOtp(tenantId: string, customerId: string, token: string) {
//     const payload = this.verifyOtpToken(tenantId, token);

//     const clicked = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!clicked) throw new NotFoundError("Customer not found");
//     if (clicked.phone !== payload.phone) {
//       throw new ForbiddenError(
//         "This token doesn't match this profile's phone number",
//       );
//     }

//     const profiles = await Customer.findAll({
//       where: { tenantId, phone: payload.phone },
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

//   // NEW - lets the app re-fetch the profile list any time (app
//   // relaunch, pull-to-refresh) using only the session token, without
//   // re-running OTP or re-entering the password. This is what
//   // useAuth()'s `profiles` state should refresh from on app start.
//   async getMyProfiles(tenantId: string, phone: string) {
//     const profiles = await Customer.findAll({
//       where: { tenantId, phone },
//       include: [Card],
//       order: [["createdAt", "ASC"]],
//     });
//     const locationMap = await this.hydrateLocations(tenantId, profiles);
//     return profiles.map((c) =>
//       this.toProfileSummary(c, locationMap.get(c.locationId)),
//     );
//   }

//   // customer-safe branch list. Deliberately exposes only display
//   // fields (no GSTIN, receipt settings, VIP threshold, or anything
//   // staff-only). Shows operationally active branches AND branches
//   // marked "coming_soon" even if they aren't active yet - a new
//   // store being set up is exactly the case that should still be
//   // visible to customers as an announcement, not hidden until it
//   // flips to active.
//   async getBranches(tenantId: string) {
//     const locations = await Location.findAll({
//       where: {
//         tenantId,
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
//     }));
//   }

//   // NEW - customer-safe package list for one branch. Built against
//   // the real package.service.ts/Package model, not guessed. Exposes
//   // only what a customer deciding whether to buy needs (name, type,
//   // price, what they get) - deliberately drops createdBy/creatorName
//   // (staff-internal) that the admin-facing toSummary() in
//   // package.service.ts includes. Only active packages, since an
//   // inactive one isn't purchasable and shouldn't be advertised.
//   async getBranchPackages(tenantId: string, locationId: string) {
//     const packages = await Package.findAll({
//       where: { tenantId, locationId, status: "active" },
//       order: [["basePrice", "ASC"]],
//     });
//     return packages.map((p) => ({
//       id: p.id,
//       name: p.name,
//       type: p.type,
//       basePrice: Number(p.basePrice),
//       bonusValue: Number(p.bonusValue),
//       guestCount: p.guestCount,
//       validityDays: p.validityDays,
//       durationHours: p.durationHours != null ? Number(p.durationHours) : null,
//       validityHours: p.validityHours,
//     }));
//   }

//   // NEW - real transaction history for one profile, built against
//   // the actual WalletTransaction model (not guessed). Deliberately
//   // takes phone from the SESSION, not the request body, and verifies
//   // the requested customerId genuinely belongs to that phone before
//   // touching anything - otherwise one sibling on a shared number
//   // could read another sibling's transaction history by guessing
//   // their customerId. Reversed transactions are excluded: a reversal
//   // means it didn't actually happen, so it shouldn't appear in a
//   // customer-facing history that's meant to explain their current
//   // balance.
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

//     const card = (customer as any).Cards?.[0];
//     if (!card) return [];

//     const transactions = await WalletTransaction.findAll({
//       where: { tenantId, cardId: card.id, isReversed: false },
//       order: [["createdAt", "DESC"]],
//       limit,
//     });

//     // NEW - branch name for the receipt screen. locationId already
//     // exists on every transaction; just resolving it to a display
//     // name here rather than making the mobile app do a second lookup
//     // against the branches list for every receipt.
//     const locationIds = [...new Set(transactions.map((t) => t.locationId))];
//     const locations =
//       locationIds.length > 0
//         ? await Location.findAll({ where: { id: locationIds, tenantId } })
//         : [];
//     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

//     return transactions.map((t) => ({
//       id: t.id,
//       type: t.type,
//       amountMain: Number(t.amountMain),
//       amountBonus: Number(t.amountBonus),
//       amountTickets: t.amountTickets,
//       finalAmount: Number(t.finalAmount),
//       paymentMode: t.paymentMode,
//       receiptNumber: t.receiptNumber,
//       branchName: locationMap.get(t.locationId) ?? null,
//       createdAt: t.createdAt,
//     }));
//   }

//   // NEW - one specific transaction, for the receipt/detail screen.
//   // Ownership check deliberately avoids assuming Card has a
//   // customerId field I haven't actually confirmed - instead it
//   // reuses the same Customer->Card include pattern already
//   // established elsewhere in this file (verifyOtp, login) to fetch
//   // every card this phone legitimately owns, then checks the
//   // transaction's cardId against that set. A transaction id can't be
//   // used to read someone else's receipt this way.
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

//     return {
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
//       balanceAfterMain: Number(transaction.balanceAfterMain),
//       balanceAfterBonus: Number(transaction.balanceAfterBonus),
//       createdAt: transaction.createdAt,
//     };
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
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors/app.error";

const OTP_VERIFIED_TOKEN_MINUTES = 10;
const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
const CUSTOMER_SESSION_DAYS = 30;
const OTP_DELIVERY_BYPASSED = true;

class CustomerAuthService {
  // NEW - the single source of truth for "everything a profile screen
  // needs about one customer." Used by verifyOtp, login, loginWithOtp,
  // AND getMyProfiles below, so all four stay in sync automatically -
  // add a field here once, every caller gets it, instead of four
  // near-duplicate shaping functions drifting apart over time.
  private toProfileSummary(customer: any, location?: Location | null) {
    // FIXED - was `customer.Cards?.[0]`, which just takes whichever
    // card the database happens to return first. After a reissue, a
    // customer has TWO Card rows: the new active one, and the old
    // one left behind with status "lost" and everything zeroed. With
    // no explicit ordering, there was a real chance the old, dead
    // card would be picked instead of the real one - showing the
    // customer a blank card as if it were theirs. This explicitly
    // prefers the active card, falling back to the first one only if
    // somehow none are active (shouldn't normally happen, but fails
    // gracefully rather than crashing).
    const card =
      customer.Cards?.find((c: any) => c.status === "active") ??
      customer.Cards?.[0];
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

  // NEW - powers the smart login flow: check what to show the
  // customer BEFORE committing to sending an OTP. hasPassword means
  // "at least one profile on this phone has a password set" - since
  // login() already succeeds if ANY one profile's password matches
  // (phone-scoped session), that's the correct definition of "can
  // this phone log in with a password right now."
  async checkPhoneStatus(tenantId: string, phone: string) {
    const profiles = await Customer.findAll({
      where: { tenantId, phone },
      attributes: ["id", "passwordHash"],
    });
    if (profiles.length === 0) {
      return { exists: false, hasPassword: false };
    }
    const hasPassword = profiles.some((c) => !!c.passwordHash);
    return { exists: true, hasPassword };
  }

  async requestOtp(tenantId: string, phone: string) {
    // NEW - deliberate reversal of the original "always succeed,
    // never reveal whether a number is registered" design. That
    // design exists to prevent enumeration attacks on normal consumer
    // apps with self-signup. GameOn has NO self-signup path at all -
    // every account is created by staff in person - so "does this
    // number have a GameOn account" isn't sensitive here the way it
    // would be elsewhere. If self-signup is ever added later, this
    // check should be removed - it becomes a real enumeration risk
    // the moment strangers can register accounts of their own.
    const exists = await Customer.count({ where: { tenantId, phone } });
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

    // FIXED - was matching ANY customer with this phone, including
    // ones resetCard has soft-deleted. Customer has no `paranoid`
    // mode set, so deletedAt is just a plain column - nothing
    // filters it out unless every query checks it explicitly. A
    // reset profile was showing up in the picker as if it were
    // still a real, selectable account.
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

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await customer.update({ passwordHash });

    return { success: true };
  }

  // CHANGED - was single-profile: found ONE arbitrary match on this
  // phone and checked the password against only that one, which is
  // wrong the moment a phone has multiple profiles (the exact case
  // this whole system is built around). Now checks the password
  // against every profile on the phone; ANY match proves phone
  // ownership and issues one PHONE-scoped session covering all of
  // them, matching the OTP flow's trust model. Returns every profile,
  // not just the one whose password matched, so the app can show the
  // same picker used after OTP.
  async login(tenantId: string, phone: string, password: string) {
    // FIXED - was matching any customer with this phone regardless
    // of deletedAt, meaning a customer resetCard soft-deleted could
    // still successfully log in with their old password (resetCard
    // never clears passwordHash), and would still show up as a
    // selectable profile even though "reset" is meant to mean this
    // account is done.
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

  // CHANGED - same phone-scoped session as login() above, for the
  // same reason. customerId is still accepted (the caller already
  // proved which profile they clicked in the picker) but is no longer
  // what the session is scoped to - it's only used here to confirm
  // the click was valid before issuing a session for the whole phone.
  async loginWithOtp(tenantId: string, customerId: string, token: string) {
    const payload = this.verifyOtpToken(tenantId, token);

    const clicked = await customerRepository.findByIdForTenant(
      tenantId,
      customerId,
    );
    if (!clicked) throw new NotFoundError("Customer not found");
    // FIXED - same gap as the other three auth methods. Explicit
    // check here rather than trusting customerRepository.findByIdForTenant
    // to filter this itself, since that repository's internals aren't
    // visible from this file - safer to check the value directly than
    // assume.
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

  // NEW - lets the app re-fetch the profile list any time (app
  // relaunch, pull-to-refresh) using only the session token, without
  // re-running OTP or re-entering the password. This is what
  // useAuth()'s `profiles` state should refresh from on app start.
  async getMyProfiles(tenantId: string, phone: string) {
    // FIXED - this is the exact function behind the reported bug: a
    // reset customer still showing up in the app's profile picker.
    // Called every time the app refreshes its profile list (relaunch,
    // pull-to-refresh), so this alone would keep resurfacing a dead
    // profile even after the initial login queries were fixed.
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

  // customer-safe branch list. Deliberately exposes only display
  // fields (no GSTIN, receipt settings, VIP threshold, or anything
  // staff-only). Shows operationally active branches AND branches
  // marked "coming_soon" even if they aren't active yet - a new
  // store being set up is exactly the case that should still be
  // visible to customers as an announcement, not hidden until it
  // flips to active.
  async getBranches(tenantId: string) {
    const locations = await Location.findAll({
      where: {
        tenantId,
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
    }));
  }

  // NEW - customer-safe package list for one branch. Built against
  // the real package.service.ts/Package model, not guessed. Exposes
  // only what a customer deciding whether to buy needs (name, type,
  // price, what they get) - deliberately drops createdBy/creatorName
  // (staff-internal) that the admin-facing toSummary() in
  // package.service.ts includes. Only active packages, since an
  // inactive one isn't purchasable and shouldn't be advertised.
  async getBranchPackages(tenantId: string, locationId: string) {
    const packages = await Package.findAll({
      where: { tenantId, locationId, status: "active" },
      order: [["basePrice", "ASC"]],
    });
    return packages.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      basePrice: Number(p.basePrice),
      bonusValue: Number(p.bonusValue),
      guestCount: p.guestCount,
      validityDays: p.validityDays,
      durationHours: p.durationHours != null ? Number(p.durationHours) : null,
      validityHours: p.validityHours,
    }));
  }

  // NEW - real transaction history for one profile, built against
  // the actual WalletTransaction model (not guessed). Deliberately
  // takes phone from the SESSION, not the request body, and verifies
  // the requested customerId genuinely belongs to that phone before
  // touching anything - otherwise one sibling on a shared number
  // could read another sibling's transaction history by guessing
  // their customerId. Reversed transactions are excluded: a reversal
  // means it didn't actually happen, so it shouldn't appear in a
  // customer-facing history that's meant to explain their current
  // balance.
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

    // FIXED - same bug as toProfileSummary: was blindly taking
    // Cards?.[0] instead of the actual active card. After a reissue,
    // a customer has two Card rows, and with no explicit ordering
    // the dead "lost" one could be picked instead of the real one.
    const card =
      (customer as any).Cards?.find((c: any) => c.status === "active") ??
      (customer as any).Cards?.[0];
    if (!card) return [];

    // NEW - walk the reissue chain backwards (mirrors
    // card.service.ts's getTransactionHistory exactly), so a
    // customer's history stays continuous across a reissue instead
    // of appearing to start over on the new card. Each card in the
    // chain still respects its own assignedAt boundary, which is
    // what keeps this from ever pulling in a stranger's history from
    // a card that was reset and reassigned to someone else at some
    // point in its past.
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

    // NEW - branch name for the receipt screen. locationId already
    // exists on every transaction; just resolving it to a display
    // name here rather than making the mobile app do a second lookup
    // against the branches list for every receipt.
    const locationIds = [...new Set(transactions.map((t) => t.locationId))];
    const locations =
      locationIds.length > 0
        ? await Location.findAll({ where: { id: locationIds, tenantId } })
        : [];
    const locationMap = new Map(locations.map((l) => [l.id, l.name]));

    return transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amountMain: Number(t.amountMain),
      amountBonus: Number(t.amountBonus),
      amountTickets: t.amountTickets,
      finalAmount: Number(t.finalAmount),
      paymentMode: t.paymentMode,
      receiptNumber: t.receiptNumber,
      branchName: locationMap.get(t.locationId) ?? null,
      createdAt: t.createdAt,
    }));
  }

  // NEW - one specific transaction, for the receipt/detail screen.
  // Ownership check deliberately avoids assuming Card has a
  // customerId field I haven't actually confirmed - instead it
  // reuses the same Customer->Card include pattern already
  // established elsewhere in this file (verifyOtp, login) to fetch
  // every card this phone legitimately owns, then checks the
  // transaction's cardId against that set. A transaction id can't be
  // used to read someone else's receipt this way.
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

    // FIXED - ownedCardIds above already includes BOTH a customer's
    // old and new card after a reissue (customerId is deliberately
    // never cleared on reissue, unlike reset), so reissue history
    // already flows through correctly with no extra work here. This
    // check is for the OTHER direction: if this specific card was
    // ever reset and handed to someone else at some point in its
    // past, a transaction from before that reset shouldn't be
    // viewable just because the card is currently linked to this
    // phone. assignedAt being null (a reissued card, or one that's
    // never been reset) means no boundary applies - falls through
    // and allows it, which is what keeps reissue continuity working.
    if (card?.assignedAt && new Date(transaction.createdAt) < card.assignedAt) {
      throw new NotFoundError("Transaction not found");
    }

    return {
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
      balanceAfterMain: Number(transaction.balanceAfterMain),
      balanceAfterBonus: Number(transaction.balanceAfterBonus),
      createdAt: transaction.createdAt,
    };
  }
}

export default new CustomerAuthService();