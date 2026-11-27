// src/utils/counterCrypto.ts
//
// All the small cryptographic helpers of the counter (device mapping) feature
// in ONE place, so they can be tested on their own:
//   * activation codes (the typed / QR code) and the secret device code
//   * the "match number" shown on both screens
//   * the computer's public key + the signed-request check
//   * the cashier PIN rules and its hashing
import crypto from "crypto";
import bcrypt from "bcryptjs";

// ---------- activation codes -------------------------------------------------

// 20 consonants: no vowels (no accidental words), no digits and no L (so no
// 0/O/1/I/l look-alikes).
// 8 characters from 20 symbols = ~34.5 bits, as recommended by RFC 8628 for
// a typed code that is protected by rate limits and a short life.
export const USER_CODE_ALPHABET = "BCDFGHJKMNPQRSTVWXYZ";
export const USER_CODE_LENGTH = 8;

export function genUserCode(): string {
  let s = "";
  for (let i = 0; i < USER_CODE_LENGTH; i++) {
    s += USER_CODE_ALPHABET[crypto.randomInt(USER_CODE_ALPHABET.length)];
  }
  return s;
}

// "KQTBMZHR" -> "KQTB-MZHR"
export function formatUserCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

// What a person types or a QR carries -> the stored form, or null if it cannot
// be a code at all.
export function normalizeUserCode(input: unknown): string | null {
  const s = String(input ?? "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  if (s.length !== USER_CODE_LENGTH) return null;
  for (const ch of s) if (!USER_CODE_ALPHABET.includes(ch)) return null;
  return s;
}

// The secret only the computer holds (the typed code is NOT enough to collect
// the activation). 256 bits; only its hash is stored.
export function genDeviceCode(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function sha256Hex(input: string | Buffer): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function hashDeviceCode(code: string): string {
  return sha256Hex(`counter-device-code:${code}`);
}

// ---------- match number -----------------------------------------------------

// The approver sees three numbers and must pick the one shown on the
// computer's own screen. An attacker who talks a manager into approving a
// code over WhatsApp cannot know which number is on the real screen.
export function genMatchNumber(): number {
  return 10 + crypto.randomInt(90);
}

export function matchChoices(real: number): number[] {
  const set = new Set<number>([real]);
  while (set.size < 3) set.add(10 + crypto.randomInt(90));
  const arr = Array.from(set);
  // shuffle (Fisher-Yates with a CSPRNG)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------- the computer's key -----------------------------------------------

export interface ParsedKey {
  pem: string;
  thumb: string;
}

// Accepts only an ECDSA P-256 public key (what the desktop app generates).
// Returns it in one canonical PEM form plus its fingerprint.
export function parsePublicKey(input: unknown): ParsedKey | null {
  try {
    const raw = String(input ?? "").trim();
    if (!raw || raw.length > 2000) return null;
    // createPublicKey() would quietly derive a public key from a PRIVATE key;
    // a private key must never be sent to the server, so refuse it outright.
    if (/PRIVATE/i.test(raw)) return null;
    const key = crypto.createPublicKey(raw);
    if (key.type !== "public" || key.asymmetricKeyType !== "ec") return null;
    const curve = (key.asymmetricKeyDetails as any)?.namedCurve;
    if (curve !== "prime256v1") return null;
    const der = key.export({ type: "spki", format: "der" }) as Buffer;
    const pem = key.export({ type: "spki", format: "pem" }) as string;
    return { pem, thumb: sha256Hex(der) };
  } catch {
    return null;
  }
}

// ---------- signed requests --------------------------------------------------

export function tokenHash(bearerToken: string | null | undefined): string {
  return bearerToken ? sha256Hex(bearerToken) : "";
}

// The exact text the computer signs for every request. Binding the method,
// the path+query, a timestamp, a one-time nonce, the sign-in token and the
// counter's own id means a copied request cannot be replayed, re-aimed at
// another URL, or used with another token.
export function canonicalRequest(p: {
  method: string;
  path: string;
  ts: string;
  nonce: string;
  tokenHash: string;
  counterId: string;
}): string {
  return [
    "v1",
    p.method.toUpperCase(),
    p.path,
    p.ts,
    p.nonce,
    p.tokenHash,
    p.counterId,
  ].join("\n");
}

export function verifySignature(
  publicKeyPem: string,
  canonical: string,
  signatureB64: string,
): boolean {
  try {
    const sig = Buffer.from(signatureB64, "base64");
    if (sig.length < 8 || sig.length > 200) return false;
    return crypto.verify(
      "sha256",
      Buffer.from(canonical, "utf8"),
      publicKeyPem,
      sig,
    );
  } catch {
    return false;
  }
}

// ---------- cashier PIN ------------------------------------------------------

export const PIN_LENGTH = 6;

// A PIN has only a million possibilities, so a leaked database must not let
// anyone try them all offline. Hence: the PIN is first run through an HMAC
// with a server-side secret (the "pepper") and only then bcrypt-hashed. The
// pepper is never in the database. Set PIN_PEPPER in the environment; if it
// is missing the pepper is derived from JWT_SECRET (still server-side only).
function pepper(): Buffer {
  const explicit = process.env.PIN_PEPPER;
  if (explicit && explicit.length >= 16) return Buffer.from(explicit, "utf8");
  const base = process.env.JWT_SECRET || "dev-only-pin-pepper";
  return crypto
    .createHmac("sha256", base)
    .update("counter-pin-pepper-v1")
    .digest();
}

function digest(userId: string, pin: string): string {
  return crypto
    .createHmac("sha256", pepper())
    .update(`pin:v1:${userId}:${pin}`)
    .digest("hex");
}

const COMMON_PINS = new Set([
  "000000",
  "111111",
  "222222",
  "333333",
  "444444",
  "555555",
  "666666",
  "777777",
  "888888",
  "999999",
  "123456",
  "654321",
  "123123",
  "112233",
  "121212",
  "696969",
  "159753",
  "147258",
  "258369",
  "111222",
  "123321",
  "100000",
  "101010",
  "202020",
  "123654",
  "000001",
  "520520",
  "789456",
]);

// Returns a short reason when the PIN is too easy to guess, else null.
export function weakPinReason(pin: string): string | null {
  if (!/^\d{6}$/.test(pin)) return "The PIN must be exactly 6 digits.";
  if (COMMON_PINS.has(pin)) return "That PIN is too common. Choose another.";
  const d = pin.split("").map(Number);
  if (d.every((x) => x === d[0])) return "Do not use the same digit six times.";
  const diffs = d.slice(1).map((x, i) => (x - d[i] + 10) % 10);
  if (diffs.every((x) => x === 1) || diffs.every((x) => x === 9)) {
    return "Do not use a run of numbers like 123456 or 654321.";
  }
  if (pin.slice(0, 2) === pin.slice(2, 4) && pin.slice(2, 4) === pin.slice(4)) {
    return "Do not repeat the same two digits.";
  }
  if (pin.slice(0, 3) === pin.slice(3)) {
    return "Do not repeat the same three digits.";
  }
  if (d[0] === d[1] && d[2] === d[3] && d[4] === d[5]) {
    return "Do not use pairs like 112233.";
  }
  return null;
}

export async function hashPin(userId: string, pin: string): Promise<string> {
  return bcrypt.hash(digest(userId, pin), 10);
}

export async function verifyPin(
  userId: string,
  pin: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(digest(userId, pin), hash);
}

// A hash to compare against when the user has no PIN, so the time taken does
// not reveal who has one.
export const DUMMY_PIN_HASH = bcrypt.hashSync("counter-not-a-real-pin", 10);
