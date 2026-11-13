// src/config/r2.config.ts
//
// Cloudflare R2 client for the POS auto-update system ONLY.
//
// Deliberately separate from config/s3.config.ts (S3_* variables, used by
// other features): nothing here can affect them, and the update bucket gets
// its own scoped API token.
//
// Railway variables:
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
//   R2_ENDPOINT   (optional - overrides https://<account>.r2.cloudflarestorage.com)
//
// The code that uses this client only ever LISTS, READS (get/head/presign)
// and DELETES objects. It never writes: installers are uploaded from the
// owner's own computer with a separate token.
import { S3Client } from "@aws-sdk/client-s3";
import { AppError } from "../utils/errors/app.error";

export class StorageUnavailableError implements AppError {
  statusCode = 503;
  name = "StorageUnavailableError";
  message: string;
  constructor(message: string) {
    this.message = message;
  }
}

let client: S3Client | null = null;

export function r2Bucket(): string {
  return (process.env.R2_BUCKET || "").trim();
}

export function isR2Configured(): boolean {
  const hasEndpoint = !!(
    (process.env.R2_ENDPOINT || "").trim() ||
    (process.env.R2_ACCOUNT_ID || "").trim()
  );
  return (
    hasEndpoint &&
    !!(process.env.R2_ACCESS_KEY_ID || "").trim() &&
    !!(process.env.R2_SECRET_ACCESS_KEY || "").trim() &&
    !!r2Bucket()
  );
}

export function getR2Client(): S3Client {
  if (!isR2Configured()) {
    throw new StorageUnavailableError(
      "Release storage (R2) is not configured on the server. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET.",
    );
  }
  if (!client) {
    const endpoint =
      (process.env.R2_ENDPOINT || "").trim() ||
      `https://${(process.env.R2_ACCOUNT_ID || "").trim()}.r2.cloudflarestorage.com`;
    client = new S3Client({
      endpoint,
      region: "auto",
      credentials: {
        accessKeyId: (process.env.R2_ACCESS_KEY_ID || "").trim(),
        secretAccessKey: (process.env.R2_SECRET_ACCESS_KEY || "").trim(),
      },
      forcePathStyle: true,
      // R2 does not implement the SDK's newer automatic checksum headers.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      maxAttempts: 3,
    });
  }
  return client;
}
