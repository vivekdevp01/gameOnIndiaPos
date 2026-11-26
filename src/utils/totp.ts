// src/utils/totp.ts
//
// Two-step verification building blocks, no third-party crypto:
//   * TOTP (RFC 6238 / HOTP RFC 4226) - the 6-digit code from Google
//     Authenticator, Microsoft Authenticator, Authy, 1Password, etc.
//   * AES-256-GCM "seal" for the stored secret
//   * HMAC for recovery codes
//   * a separate signing key for the short-lived challenge / setup tokens, so
//     they can NEVER be used as a normal login token.
//
// Keys: TWOFA_ENC_KEY (recommended; set once, never change it) - falls back
// to JWT_SECRET. If the key changes, stored secrets cannot be read and those
// people need a 2-step reset.
import crypto from "crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[\s=-]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) throw new Error("Invalid base32 character");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateSecret(bytes = 20): string {
  return base32Encode(crypto.randomBytes(bytes));
}

export function hotp(secret: Buffer, counter: number, digits = 6): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", secret).update(buf).digest();
  const off = h[h.length - 1] & 0xf;
  const bin =
    ((h[off] & 0x7f) << 24) |
    (h[off + 1] << 16) |
    (h[off + 2] << 8) |
    h[off + 3];
  return String(bin % 10 ** digits).padStart(digits, "0");
}

export const STEP_SECONDS = 30;

export function stepAt(nowMs: number): number {
  return Math.floor(nowMs / 1000 / STEP_SECONDS);
}

export function totpAt(secretB32: string, nowMs = Date.now()): string {
  return hotp(base32Decode(secretB32), stepAt(nowMs));
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Returns the matching 30-second step, or null. `window` = how many steps
// either side are accepted (1 = +/- 30 s, covers a slightly wrong phone
// clock). A step <= lastStep is refused so a code cannot be used twice.
export function verifyTotp(
  secretB32: string,
  code: string,
  opts: { nowMs?: number; window?: number; lastStep?: number | null } = {},
): number | null {
  const clean = String(code || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(clean)) return null;
  const secret = base32Decode(secretB32);
  const now = stepAt(opts.nowMs ?? Date.now());
  const window = opts.window ?? 1;
  const last = opts.lastStep ?? -1;
  let hit: number | null = null;
  // Check every step (no early exit) so timing does not reveal which matched.
  for (let s = now - window; s <= now + window; s++) {
    if (s < 0) continue;
    if (safeEqual(hotp(secret, s), clean) && s > last) {
      if (hit === null || s > hit) hit = s;
    }
  }
  return hit;
}

export function otpauthUrl(params: {
  secret: string;
  account: string;
  issuer: string;
}): string {
  const label = `${encodeURIComponent(params.issuer)}:${encodeURIComponent(
    params.account,
  )}`;
  return (
    `otpauth://totp/${label}?secret=${params.secret}` +
    `&issuer=${encodeURIComponent(params.issuer)}&algorithm=SHA1&digits=6&period=${STEP_SECONDS}`
  );
}

// ---- keys -----------------------------------------------------------------

function rawKey(): string {
  const k = process.env.TWOFA_ENC_KEY || process.env.JWT_SECRET;
  if (!k) throw new Error("TWOFA_ENC_KEY or JWT_SECRET must be set");
  return k;
}

function derive(label: string): Buffer {
  return crypto.createHash("sha256").update(`${label}:${rawKey()}`).digest();
}

// ---- stored secret --------------------------------------------------------

export function sealSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", derive("twofa-enc"), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  const tag = c.getAuthTag();
  return ["v1", iv, tag, ct]
    .map((p) => (typeof p === "string" ? p : p.toString("base64")))
    .join(".");
}

export function openSecret(sealed: string | null | undefined): string | null {
  if (!sealed) return null;
  try {
    const [v, iv, tag, ct] = sealed.split(".");
    if (v !== "v1") return null;
    const d = crypto.createDecipheriv(
      "aes-256-gcm",
      derive("twofa-enc"),
      Buffer.from(iv, "base64"),
    );
    d.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([
      d.update(Buffer.from(ct, "base64")),
      d.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

// ---- recovery codes -------------------------------------------------------

const RC_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function newRecoveryCode(): string {
  const bytes = crypto.randomBytes(10);
  let s = "";
  for (let i = 0; i < 10; i++) s += RC_ALPHABET[bytes[i] % RC_ALPHABET.length];
  return `${s.slice(0, 5)}-${s.slice(5)}`;
}

export function normalizeRecoveryCode(input: string): string {
  return String(input || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function looksLikeRecoveryCode(input: string): boolean {
  return /^[A-Z2-9]{10}$/.test(normalizeRecoveryCode(input));
}

export function hashRecoveryCode(input: string): string {
  return crypto
    .createHmac("sha256", derive("twofa-rc"))
    .update(normalizeRecoveryCode(input))
    .digest("hex");
}

// ---- trusted device token -------------------------------------------------

export function newTrustToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashTrustToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// ---- challenge / setup tokens ----------------------------------------------

export function challengeSigningKey(): string {
  return derive("twofa-jwt").toString("hex");
}
