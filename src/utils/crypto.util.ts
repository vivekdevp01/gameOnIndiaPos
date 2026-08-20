// utils/crypto.util.ts
import crypto from "crypto";

// PAYMENT_ENCRYPTION_KEY must be a 32-byte value, base64-encoded, set
// as a Railway env var - generate one with:
//   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
// Never reuse JWT_SECRET or CUSTOMER_JWT_SECRET for this - a
// compromise of one secret shouldn't compromise the other.
const RAW_KEY = process.env.PAYMENT_ENCRYPTION_KEY;
if (!RAW_KEY) {
  throw new Error("PAYMENT_ENCRYPTION_KEY env var is not set");
}
const KEY = Buffer.from(RAW_KEY, "base64");

export function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  // Store iv + authTag + ciphertext together, single column, so
  // there's nothing else to keep in sync elsewhere.
  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

export function decryptSecret(stored: string): string {
  const buf = Buffer.from(stored, "base64");
  const iv = buf.subarray(0, 12);
  const authTag = buf.subarray(12, 28);
  const encrypted = buf.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", KEY, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    "utf8",
  );
}
