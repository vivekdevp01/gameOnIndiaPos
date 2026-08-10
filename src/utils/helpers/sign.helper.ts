// src/utils/sign.util.ts
import crypto from "crypto";

// Doc §1.2: sort package+timestamp (or result+timestamp) fields
// alphabetically, join as key=value&key=value, append &key=APIKEY, SHA1, lowercase.
function buildSignSource(fields: Record<string, unknown>, apiKey: string): string {
  const sorted = Object.keys(fields)
    .filter((k) => fields[k] !== undefined && fields[k] !== null)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("&");
  return `${sorted}&key=${apiKey}`;
}

function sha1Lower(input: string): string {
  return crypto.createHash("sha1").update(input).digest("hex").toLowerCase();
}

export function verifyRequestSign(
  pkg: Record<string, unknown>,
  timestamp: number | string,
  apiKey: string,
  signToVerify: string,
): boolean {
  return sha1Lower(buildSignSource({ ...pkg, timestamp }, apiKey)) === signToVerify.toLowerCase();
}

export function signResponseResult(
  result: Record<string, unknown>,
  timestamp: number | string,
  apiKey: string,
): string {
  return sha1Lower(buildSignSource({ ...result, timestamp }, apiKey));
}