// // utils/legacyMigrationCode.util.ts
// //
// // Signed "migration code" shared between the legacy lookup app (which ISSUES
// // it after an old card is tapped) and GameOn (which VERIFIES it). The cashier
// // only ever carries the code from one screen to the other - the balances
// // inside it are covered by the signature, so editing any of them (or forging
// // a code without the shared secret) makes verification fail.
// //
// // Format:   GOL1.<base64url(JSON payload)>.<base64url(HMAC-SHA256)>
// // The Python twin of this file lives in the legacy app (backend/migration_code.py).
// // Keep the two in lock-step (normalisation + hash input especially).
// import crypto from "crypto";

// export const CODE_PREFIX = "GOL1";
// export const MAX_CODE_LENGTH = 2000;
// export const CLOCK_SKEW_SECONDS = 60;
// export const MAX_CODE_LIFETIME_SECONDS = 24 * 60 * 60;

// export interface LegacyCodeFlags {
//   junkPhone?: boolean;
//   ambiguous?: boolean;
//   typedInput?: boolean;
//   noCard?: boolean;
// }

// export interface LegacyCodePayload {
//   v: 1;
//   source: string;
//   recordKey: string;
//   oldRfid: string;
//   name: string;
//   phoneHash: string | null;
//   phoneLast3: string | null;
//   main: number;
//   bonus: number;
//   tickets: number;
//   lastActivity: string | null;
//   iat: number; // seconds
//   exp: number; // seconds
//   jti: string;
//   flags: LegacyCodeFlags;
//   inputSource?: "serial" | "wedge" | "typed" | "unknown" | "phone_search";
//   issuedBy?: string;
// }

// export type CodeFailure =
//   | "malformed"
//   | "bad_version"
//   | "bad_signature"
//   | "bad_payload"
//   | "expired"
//   | "not_yet_valid";

// export type VerifyResult =
//   | { ok: true; payload: LegacyCodePayload }
//   | { ok: false; reason: CodeFailure };

// function b64urlEncode(buf: Buffer): string {
//   return buf
//     .toString("base64")
//     .replace(/\+/g, "-")
//     .replace(/\//g, "_")
//     .replace(/=+$/, "");
// }

// function b64urlDecode(s: string): Buffer {
//   const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
//   return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
// }

// function sign(secret: string, body: string): Buffer {
//   return crypto.createHmac("sha256", secret).update(body).digest();
// }

// export function signLegacyCode(
//   secret: string,
//   payload: LegacyCodePayload,
// ): string {
//   const body = b64urlEncode(Buffer.from(JSON.stringify(payload), "utf8"));
//   const sig = b64urlEncode(sign(secret, `${CODE_PREFIX}.${body}`));
//   return `${CODE_PREFIX}.${body}.${sig}`;
// }

// // Strips whitespace/newlines a cashier's copy-paste can add.
// export function cleanCodeInput(raw: string): string {
//   return String(raw ?? "").replace(/\s+/g, "");
// }

// function isInt(n: unknown): n is number {
//   return typeof n === "number" && Number.isFinite(n) && Number.isInteger(n);
// }

// export function verifyLegacyCode(
//   rawCode: string,
//   secret: string,
//   nowMs: number = Date.now(),
// ): VerifyResult {
//   const code = cleanCodeInput(rawCode);
//   if (!code || code.length > MAX_CODE_LENGTH) {
//     return { ok: false, reason: "malformed" };
//   }
//   const parts = code.split(".");
//   if (parts.length !== 3) return { ok: false, reason: "malformed" };
//   const [prefix, body, sig] = parts;
//   if (prefix !== CODE_PREFIX) return { ok: false, reason: "bad_version" };
//   if (!body || !sig) return { ok: false, reason: "malformed" };

//   const expected = sign(secret, `${prefix}.${body}`);
//   let given: Buffer;
//   try {
//     given = b64urlDecode(sig);
//   } catch {
//     return { ok: false, reason: "malformed" };
//   }
//   // timingSafeEqual throws on different lengths, so compare lengths first.
//   if (
//     given.length !== expected.length ||
//     !crypto.timingSafeEqual(given, expected)
//   ) {
//     return { ok: false, reason: "bad_signature" };
//   }

//   let payload: LegacyCodePayload;
//   try {
//     payload = JSON.parse(b64urlDecode(body).toString("utf8"));
//   } catch {
//     return { ok: false, reason: "bad_payload" };
//   }

//   if (
//     !payload ||
//     payload.v !== 1 ||
//     typeof payload.source !== "string" ||
//     typeof payload.recordKey !== "string" ||
//     payload.recordKey.length === 0 ||
//     payload.recordKey.length > 100 ||
//     typeof payload.oldRfid !== "string" ||
//     typeof payload.name !== "string" ||
//     typeof payload.jti !== "string" ||
//     payload.jti.length === 0 ||
//     payload.jti.length > 64 ||
//     !isInt(payload.main) ||
//     !isInt(payload.bonus) ||
//     !isInt(payload.tickets) ||
//     payload.main < 0 ||
//     payload.bonus < 0 ||
//     payload.tickets < 0 ||
//     !isInt(payload.iat) ||
//     !isInt(payload.exp) ||
//     payload.exp <= payload.iat ||
//     payload.exp - payload.iat > MAX_CODE_LIFETIME_SECONDS
//   ) {
//     return { ok: false, reason: "bad_payload" };
//   }
//   payload.flags =
//     payload.flags && typeof payload.flags === "object" ? payload.flags : {};

//   const nowSec = Math.floor(nowMs / 1000);
//   if (payload.iat - CLOCK_SKEW_SECONDS > nowSec) {
//     return { ok: false, reason: "not_yet_valid" };
//   }
//   if (nowSec > payload.exp + CLOCK_SKEW_SECONDS) {
//     return { ok: false, reason: "expired" };
//   }
//   return { ok: true, payload };
// }

// export function codeFailureMessage(reason: CodeFailure): string {
//   switch (reason) {
//     case "expired":
//       return "This migration code has expired. Tap the old card again in the lookup app to get a fresh one.";
//     case "not_yet_valid":
//       return "This migration code is not valid yet. Check that this computer's clock is correct.";
//     case "bad_signature":
//       return "This migration code is not genuine (signature check failed). Get a new one from the lookup app.";
//     case "bad_version":
//       return "This is not a migration code (or it is from a different version of the lookup app).";
//     default:
//       return "This migration code could not be read. Copy it again from the lookup app.";
//   }
// }

// // ---------------------------------------------------------------------------
// // Phone helpers. MUST match the legacy app's migration_code.py exactly.
// // ---------------------------------------------------------------------------

// // Returns the 10-digit Indian mobile number, or null if the input is not one
// // ("123", "12345", 11 digits that are not 0+10, all the same digit, ...).
// export function normalizePhone(raw: unknown): string | null {
//   let d = String(raw ?? "").replace(/\D/g, "");
//   if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
//   else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
//   if (!/^[6-9]\d{9}$/.test(d)) return null;
//   if (/^(\d)\1{9}$/.test(d)) return null;
//   return d;
// }

// export function phoneHash(secret: string, normalizedPhone: string): string {
//   return crypto
//     .createHmac("sha256", secret)
//     .update(`phone:${normalizedPhone}`)
//     .digest("hex");
// }

// export function safeEqualHex(a: string, b: string): boolean {
//   const ba = Buffer.from(a, "utf8");
//   const bb = Buffer.from(b, "utf8");
//   if (ba.length !== bb.length) return false;
//   return crypto.timingSafeEqual(ba, bb);
// }

// export function maskPhone(last3: string | null): string {
//   return last3 ? `XXXXXXX${last3}` : "—";
// }

// export function maskRfid(rfid: string): string {
//   const core = String(rfid ?? "").replace(/[{}]/g, "");
//   if (core.length <= 4) return core;
//   return `${"•".repeat(Math.max(0, core.length - 4))}${core.slice(-4)}`;
// }

// // Short, non-reversible fingerprint for logs (never log a full code).
// export function logFingerprint(value: string): string {
//   return crypto.createHash("sha256").update(value).digest("hex").slice(0, 12);
// }

// export function sha256Hex(value: string): string {
//   return crypto.createHash("sha256").update(value).digest("hex");
// }

// // Uid pattern helpers: patterns come from tenant settings, so a bad/malicious
// // regex must never be able to crash or hang a request.
// export function safeRegex(pattern: string | null | undefined): RegExp | null {
//   if (!pattern) return null;
//   if (pattern.length > 120) return null;
//   try {
//     return new RegExp(pattern);
//   } catch {
//     return null;
//   }
// }

// // "{47FCC963}" / "47fcc963" -> "47FCC963"
// export function normalizeUid(uid: string): string {
//   return String(uid ?? "")
//     .replace(/[{}\s]/g, "")
//     .toUpperCase();
// }

// utils/legacyMigrationCode.util.ts
//
// Signed "migration code" shared between the legacy lookup app (which ISSUES
// it after an old card is tapped) and GameOn (which VERIFIES it). The cashier
// only ever carries the code from one screen to the other - the balances
// inside it are covered by the signature, so editing any of them (or forging
// a code without the shared secret) makes verification fail.
//
// Format:   GOL1.<base64url(JSON payload)>.<base64url(HMAC-SHA256)>
// The Python twin of this file lives in the legacy app (backend/migration_code.py).
// Keep the two in lock-step (normalisation + hash input especially).
import crypto from "crypto";

export const CODE_PREFIX = "GOL1";
export const MAX_CODE_LENGTH = 2000;
export const CLOCK_SKEW_SECONDS = 60;
export const MAX_CODE_LIFETIME_SECONDS = 24 * 60 * 60;

export interface LegacyCodeFlags {
  junkPhone?: boolean;
  ambiguous?: boolean;
  typedInput?: boolean;
  noCard?: boolean;
  // Set by the legacy app ONLY when the old record is a verified VIP
  // (is_vip + a big enough recharge in payment history). Signed => unforgeable.
  legacyVip?: boolean;
}

export interface LegacyCodePayload {
  v: 1;
  source: string;
  recordKey: string;
  oldRfid: string;
  name: string;
  phoneHash: string | null;
  phoneLast3: string | null;
  main: number;
  bonus: number;
  tickets: number;
  lastActivity: string | null;
  iat: number; // seconds
  exp: number; // seconds
  jti: string;
  flags: LegacyCodeFlags;
  inputSource?: "serial" | "wedge" | "typed" | "unknown" | "phone_search";
  issuedBy?: string;
}

export type CodeFailure =
  | "malformed"
  | "bad_version"
  | "bad_signature"
  | "bad_payload"
  | "expired"
  | "not_yet_valid";

export type VerifyResult =
  | { ok: true; payload: LegacyCodePayload }
  | { ok: false; reason: CodeFailure };

function b64urlEncode(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64urlDecode(s: string): Buffer {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

function sign(secret: string, body: string): Buffer {
  return crypto.createHmac("sha256", secret).update(body).digest();
}

export function signLegacyCode(
  secret: string,
  payload: LegacyCodePayload,
): string {
  const body = b64urlEncode(Buffer.from(JSON.stringify(payload), "utf8"));
  const sig = b64urlEncode(sign(secret, `${CODE_PREFIX}.${body}`));
  return `${CODE_PREFIX}.${body}.${sig}`;
}

// Strips whitespace/newlines a cashier's copy-paste can add.
export function cleanCodeInput(raw: string): string {
  return String(raw ?? "").replace(/\s+/g, "");
}

function isInt(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n) && Number.isInteger(n);
}

export function verifyLegacyCode(
  rawCode: string,
  secret: string,
  nowMs: number = Date.now(),
): VerifyResult {
  const code = cleanCodeInput(rawCode);
  if (!code || code.length > MAX_CODE_LENGTH) {
    return { ok: false, reason: "malformed" };
  }
  const parts = code.split(".");
  if (parts.length !== 3) return { ok: false, reason: "malformed" };
  const [prefix, body, sig] = parts;
  if (prefix !== CODE_PREFIX) return { ok: false, reason: "bad_version" };
  if (!body || !sig) return { ok: false, reason: "malformed" };

  const expected = sign(secret, `${prefix}.${body}`);
  let given: Buffer;
  try {
    given = b64urlDecode(sig);
  } catch {
    return { ok: false, reason: "malformed" };
  }
  // timingSafeEqual throws on different lengths, so compare lengths first.
  if (
    given.length !== expected.length ||
    !crypto.timingSafeEqual(given, expected)
  ) {
    return { ok: false, reason: "bad_signature" };
  }

  let payload: LegacyCodePayload;
  try {
    payload = JSON.parse(b64urlDecode(body).toString("utf8"));
  } catch {
    return { ok: false, reason: "bad_payload" };
  }

  if (
    !payload ||
    payload.v !== 1 ||
    typeof payload.source !== "string" ||
    typeof payload.recordKey !== "string" ||
    payload.recordKey.length === 0 ||
    payload.recordKey.length > 100 ||
    typeof payload.oldRfid !== "string" ||
    typeof payload.name !== "string" ||
    typeof payload.jti !== "string" ||
    payload.jti.length === 0 ||
    payload.jti.length > 64 ||
    !isInt(payload.main) ||
    !isInt(payload.bonus) ||
    !isInt(payload.tickets) ||
    payload.main < 0 ||
    payload.bonus < 0 ||
    payload.tickets < 0 ||
    !isInt(payload.iat) ||
    !isInt(payload.exp) ||
    payload.exp <= payload.iat ||
    payload.exp - payload.iat > MAX_CODE_LIFETIME_SECONDS
  ) {
    return { ok: false, reason: "bad_payload" };
  }
  payload.flags =
    payload.flags && typeof payload.flags === "object" ? payload.flags : {};

  const nowSec = Math.floor(nowMs / 1000);
  if (payload.iat - CLOCK_SKEW_SECONDS > nowSec) {
    return { ok: false, reason: "not_yet_valid" };
  }
  if (nowSec > payload.exp + CLOCK_SKEW_SECONDS) {
    return { ok: false, reason: "expired" };
  }
  return { ok: true, payload };
}

export function codeFailureMessage(reason: CodeFailure): string {
  switch (reason) {
    case "expired":
      return "This migration code has expired. Tap the old card again in the lookup app to get a fresh one.";
    case "not_yet_valid":
      return "This migration code is not valid yet. Check that this computer's clock is correct.";
    case "bad_signature":
      return "This migration code is not genuine (signature check failed). Get a new one from the lookup app.";
    case "bad_version":
      return "This is not a migration code (or it is from a different version of the lookup app).";
    default:
      return "This migration code could not be read. Copy it again from the lookup app.";
  }
}

// ---------------------------------------------------------------------------
// Phone helpers. MUST match the legacy app's migration_code.py exactly.
// ---------------------------------------------------------------------------

// Returns the 10-digit Indian mobile number, or null if the input is not one
// ("123", "12345", 11 digits that are not 0+10, all the same digit, ...).
export function normalizePhone(raw: unknown): string | null {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (!/^[6-9]\d{9}$/.test(d)) return null;
  if (/^(\d)\1{9}$/.test(d)) return null;
  return d;
}

export function phoneHash(secret: string, normalizedPhone: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`phone:${normalizedPhone}`)
    .digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function maskPhone(last3: string | null): string {
  return last3 ? `XXXXXXX${last3}` : "—";
}

export function maskRfid(rfid: string): string {
  const core = String(rfid ?? "").replace(/[{}]/g, "");
  if (core.length <= 4) return core;
  return `${"•".repeat(Math.max(0, core.length - 4))}${core.slice(-4)}`;
}

// Short, non-reversible fingerprint for logs (never log a full code).
export function logFingerprint(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex").slice(0, 12);
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

// Uid pattern helpers: patterns come from tenant settings, so a bad/malicious
// regex must never be able to crash or hang a request.
export function safeRegex(pattern: string | null | undefined): RegExp | null {
  if (!pattern) return null;
  if (pattern.length > 120) return null;
  try {
    return new RegExp(pattern);
  } catch {
    return null;
  }
}

// "{47FCC963}" / "47fcc963" -> "47FCC963"
export function normalizeUid(uid: string): string {
  return String(uid ?? "")
    .replace(/[{}\s]/g, "")
    .toUpperCase();
}
