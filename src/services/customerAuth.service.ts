import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import otpStore from "./otpStore.service";
import customerRepository from "../repositories/customer.repository";
import Customer from "../db/models/customer";
import Card from "../db/models/card";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors/app.error";

const OTP_VERIFIED_TOKEN_MINUTES = 10; // window to set a password after verifying

// Separate secret from staff JWTs on purpose - a leaked customer token
// should never be usable against staff-only routes, and vice versa.
const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET!;
const CUSTOMER_SESSION_DAYS = 30;

// NO SMS PROVIDER WIRED YET - this is the one thing bypassed on
// purpose. OTP storage/expiry/attempt-limiting is now the real,
// production design (Redis primary via otpStore.service.ts, MySQL
// fallback) - only the "text it to the phone" step is missing. To go
// live with real SMS later: add a real send() call inside
// requestOtp() below and delete the `devCode` field from its return
// value - nothing else in this file, the controller, or the frontend
// needs to change.
const OTP_DELIVERY_BYPASSED = true;

class CustomerAuthService {
  // Step 1 - generate and store an OTP exactly like the real thing
  // will (Redis-backed, 5-minute TTL, 5-attempt lockout). With
  // OTP_DELIVERY_BYPASSED true, the plain code is handed back in the
  // return value instead of being texted.
  async requestOtp(tenantId: string, phone: string) {
    const { code } = await otpStore.create(tenantId, phone);

    if (OTP_DELIVERY_BYPASSED) {
      // eslint-disable-next-line no-console
      console.log(`[customer-otp] ${phone} → ${code}`);
      return { devCode: code };
    }

    // await smsService.send(phone, `Your GameOn verification code is ${code}...`);
    return { devCode: null };
  }

  // Step 2 - verify the code, then report back everything the
  // frontend's profile-picker / password-setup steps need in one call.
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
      where: { tenantId, phone },
      include: [Card],
      order: [["createdAt", "ASC"]],
    });

    if (profiles.length === 0) {
      return { exists: false, token: null, profiles: [] };
    }

    // Short-lived proof-of-verification token, NOT a session token -
    // it can only ever be used for setInitialPassword below, never to
    // access /customer/me or any other authenticated route. Stateless
    // JWT on purpose, so this step doesn't need its own Redis/MySQL
    // record at all - the OTP itself was already consumed by
    // otpStore.verify() above.
    const token = jwt.sign(
      { tenantId, phone, purpose: "set_password" },
      CUSTOMER_JWT_SECRET,
      { expiresIn: `${OTP_VERIFIED_TOKEN_MINUTES}m` },
    );

    return {
      exists: true,
      token,
      profiles: profiles.map((c) => ({
        id: c.id,
        name: c.name,
        cardNumber: (c as any).Cards?.[0]?.rfidUid ?? null,
        balance: (c as any).Cards?.[0]
          ? Number((c as any).Cards[0].mainBalance) +
            Number((c as any).Cards[0].bonusBalance)
          : 0,
        isVip: c.isVip,
        hasPassword: !!c.passwordHash,
      })),
    };
  }

  // Step 3 (first-time only) - set a password using the OTP-verified
  // token as proof of ownership, since there's no session yet.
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

  // Step 4 - the normal returning-user path.
  async login(tenantId: string, phone: string, password: string) {
    const customer = await customerRepository.findByPhoneForTenant(
      tenantId,
      phone,
    );
    if (!customer || !customer.passwordHash) {
      throw new UnauthorizedError("Incorrect phone number or password");
    }
    const valid = await bcrypt.compare(password, customer.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Incorrect phone number or password");
    }

    const sessionToken = jwt.sign(
      { tenantId, customerId: customer.id, purpose: "customer_session" },
      CUSTOMER_JWT_SECRET,
      { expiresIn: `${CUSTOMER_SESSION_DAYS}d` },
    );

    return {
      token: sessionToken,
      customer: { id: customer.id, name: customer.name, phone: customer.phone },
    };
  }
}

export default new CustomerAuthService();
