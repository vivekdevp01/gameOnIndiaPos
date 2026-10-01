// import crypto from "crypto";
// import redis from "../config/redis";
// import customerOtpRepository from "../repositories/customerOtpVerification.repository";

// const OTP_LENGTH = 6;
// const OTP_EXPIRY_SECONDS = 5 * 60;
// const MAX_ATTEMPTS = 5;

// function generateCode(): string {
//   return crypto
//     .randomInt(0, 10 ** OTP_LENGTH)
//     .toString()
//     .padStart(OTP_LENGTH, "0");
// }

// function hashCode(code: string): string {
//   return crypto.createHash("sha256").update(code).digest("hex");
// }

// function redisKey(tenantId: string, phone: string) {
//   return `otp:${tenantId}:${phone}`;
// }
// function attemptsKey(tenantId: string, phone: string) {
//   return `otp-attempts:${tenantId}:${phone}`;
// }

// interface CreateResult {
//   code: string;
//   fallbackId: string | null; // set only when Redis was unavailable and MySQL was used
// }

// interface VerifyResult {
//   valid: boolean;
//   lockedOut: boolean;
//   fallbackId: string | null; // the MySQL row id, if that's what was used - callers
//   // that need to mark "verified" for the set-password token window use this.
// }

// // Redis primary, MySQL fallback - same pattern your staff-side OTP
// // already uses. Redis's own TTL handles expiry automatically (the key
// // just vanishes), which is the main reason this is nicer than the
// // pure-SQL version: no manual expiresAt comparisons, no cleanup job.
// // If Redis is unreachable for any reason, every method here falls
// // straight through to the MySQL-backed repository instead of failing
// // the request - a customer trying to log in should never be blocked
// // by a Redis blip.
// class OtpStoreService {
//   async create(tenantId: string, phone: string): Promise<CreateResult> {
//     const code = generateCode();
//     const hash = hashCode(code);

//     try {
//       const key = redisKey(tenantId, phone);
//       await redis.set(key, hash, "EX", OTP_EXPIRY_SECONDS);
//       await redis.del(attemptsKey(tenantId, phone));
//       return { code, fallbackId: null };
//     } catch (err) {
//       // eslint-disable-next-line no-console
//       console.warn(
//         "[otpStore] Redis unavailable, falling back to MySQL:",
//         (err as Error).message,
//       );
//       const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);
//       const row = await customerOtpRepository.createForPhone(
//         tenantId,
//         phone,
//         hash,
//         expiresAt,
//       );
//       return { code, fallbackId: row.id };
//     }
//   }

//   async verify(
//     tenantId: string,
//     phone: string,
//     code: string,
//   ): Promise<VerifyResult> {
//     try {
//       const key = redisKey(tenantId, phone);
//       const storedHash = await redis.get(key);
//       if (!storedHash) {
//         return { valid: false, lockedOut: false, fallbackId: null };
//       }

//       const attempts = Number(
//         (await redis.get(attemptsKey(tenantId, phone))) || "0",
//       );
//       if (attempts >= MAX_ATTEMPTS) {
//         return { valid: false, lockedOut: true, fallbackId: null };
//       }

//       if (storedHash !== hashCode(code)) {
//         await redis.set(
//           attemptsKey(tenantId, phone),
//           attempts + 1,
//           "EX",
//           OTP_EXPIRY_SECONDS,
//         );
//         return { valid: false, lockedOut: false, fallbackId: null };
//       }

//       // Consumed on success - a code can't be verified twice, matching
//       // the MySQL path's "one verification per generated code" intent.
//       await redis.del(key);
//       await redis.del(attemptsKey(tenantId, phone));
//       return { valid: true, lockedOut: false, fallbackId: null };
//     } catch (err) {
//       // eslint-disable-next-line no-console
//       console.warn(
//         "[otpStore] Redis unavailable during verify, falling back to MySQL:",
//         (err as Error).message,
//       );
//       const row = await customerOtpRepository.findActiveForPhone(
//         tenantId,
//         phone,
//       );
//       if (!row) return { valid: false, lockedOut: false, fallbackId: null };
//       if (row.attempts >= MAX_ATTEMPTS) {
//         return { valid: false, lockedOut: true, fallbackId: row.id };
//       }
//       if (row.codeHash !== hashCode(code)) {
//         await customerOtpRepository.incrementAttempts(row.id);
//         return { valid: false, lockedOut: false, fallbackId: row.id };
//       }
//       return { valid: true, lockedOut: false, fallbackId: row.id };
//     }
//   }
// }

// export default new OtpStoreService();

import crypto from "crypto";
import redis from "../config/redis";
import customerOtpRepository from "../repositories/customerOtpVerification.repository";

const OTP_LENGTH = 6;
// FIXED - genuinely synced to 10 minutes to match the WhatsApp
// "customer_login_otp" template's own validity-period setting (set
// in WhatsApp Manager). Was 5 minutes when OTP went out via Twilio
// SMS - keeping both in sync matters because a mismatch would mean
// the WhatsApp message tells the customer one expiry time while the
// backend genuinely enforces a different one.
const OTP_EXPIRY_SECONDS = 10 * 60;
const MAX_ATTEMPTS = 5;

function generateCode(): string {
  return crypto
    .randomInt(0, 10 ** OTP_LENGTH)
    .toString()
    .padStart(OTP_LENGTH, "0");
}

function hashCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function redisKey(tenantId: string, phone: string) {
  return `otp:${tenantId}:${phone}`;
}
function attemptsKey(tenantId: string, phone: string) {
  return `otp-attempts:${tenantId}:${phone}`;
}

interface CreateResult {
  code: string;
  fallbackId: string | null;
}

interface VerifyResult {
  valid: boolean;
  lockedOut: boolean;
  fallbackId: string | null;
}

class OtpStoreService {
  async create(tenantId: string, phone: string): Promise<CreateResult> {
    const code = generateCode();
    const hash = hashCode(code);

    try {
      const key = redisKey(tenantId, phone);
      await redis.set(key, hash, "EX", OTP_EXPIRY_SECONDS);
      await redis.del(attemptsKey(tenantId, phone));
      return { code, fallbackId: null };
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(
        "[otpStore] Redis unavailable, falling back to MySQL:",
        (err as Error).message,
      );
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);
      const row = await customerOtpRepository.createForPhone(
        tenantId,
        phone,
        hash,
        expiresAt,
      );
      return { code, fallbackId: row.id };
    }
  }

  async verify(
    tenantId: string,
    phone: string,
    code: string,
  ): Promise<VerifyResult> {
    try {
      const key = redisKey(tenantId, phone);
      const storedHash = await redis.get(key);
      if (!storedHash) {
        return { valid: false, lockedOut: false, fallbackId: null };
      }

      const attempts = Number(
        (await redis.get(attemptsKey(tenantId, phone))) || "0",
      );
      if (attempts >= MAX_ATTEMPTS) {
        return { valid: false, lockedOut: true, fallbackId: null };
      }

      if (storedHash !== hashCode(code)) {
        await redis.set(
          attemptsKey(tenantId, phone),
          attempts + 1,
          "EX",
          OTP_EXPIRY_SECONDS,
        );
        return { valid: false, lockedOut: false, fallbackId: null };
      }

      await redis.del(key);
      await redis.del(attemptsKey(tenantId, phone));
      return { valid: true, lockedOut: false, fallbackId: null };
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(
        "[otpStore] Redis unavailable during verify, falling back to MySQL:",
        (err as Error).message,
      );
      const row = await customerOtpRepository.findActiveForPhone(
        tenantId,
        phone,
      );
      if (!row) return { valid: false, lockedOut: false, fallbackId: null };
      if (row.attempts >= MAX_ATTEMPTS) {
        return { valid: false, lockedOut: true, fallbackId: row.id };
      }
      if (row.codeHash !== hashCode(code)) {
        await customerOtpRepository.incrementAttempts(row.id);
        return { valid: false, lockedOut: false, fallbackId: row.id };
      }
      return { valid: true, lockedOut: false, fallbackId: row.id };
    }
  }
}

export default new OtpStoreService();
