// src/dto/appUpdate.dto.ts
import { z } from "zod";
import { isValidVersion } from "../utils/semver.util";

const version = z
  .string()
  .refine(isValidVersion, { message: "must look like 1.5.1 (no leading v)" });

// ---------------------------------------------------------------- POS side
export const updateCheckSchema = z.object({
  deviceId: z
    .string()
    .regex(/^[A-Za-z0-9_-]{8,64}$/, {
      message: "deviceId must be 8-64 letters/digits",
    }),
  currentVersion: version,
  platform: z.string().max(16).optional(),
  arch: z.string().max(16).optional(),
  osVersion: z.string().max(80).optional(),
  locationId: z.string().uuid().nullish(),
  updateStatus: z
    .enum(["idle", "downloading", "ready", "failed", "installing"])
    .optional(),
  lastError: z.string().max(300).nullish(),
});
export type UpdateCheckDTO = z.infer<typeof updateCheckSchema>;

export const updateReportSchema = z.object({
  deviceId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  event: z.enum([
    "download_started",
    "downloaded",
    "install_started",
    "installed",
    "failed",
    "discarded",
  ]),
  fromVersion: version.nullish(),
  toVersion: version.nullish(),
  message: z.string().max(400).nullish(),
  locationId: z.string().uuid().nullish(),
});
export type UpdateReportDTO = z.infer<typeof updateReportSchema>;

// ------------------------------------------------------------- admin side
export const importReleaseSchema = z.object({
  version,
  // true = the server streams the installer from R2 and re-computes SHA-512
  // before accepting it (slower, but proves the file is intact).
  verifyHash: z.boolean().optional(),
});

export const updateReleaseSchema = z
  .object({
    releaseNotes: z.string().max(4000).nullable().optional(),
    isDbChange: z.boolean().optional(),
    channel: z.enum(["stable", "beta"]).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: "Nothing to update" });

export const deleteReleaseSchema = z.object({
  confirmVersion: version,
  acknowledgeDevices: z.boolean().optional(),
});

export const policySchema = z
  .object({
    allowedReleaseId: z.string().uuid().nullable().optional(),
    hold: z.boolean().optional(),
    minRequiredVersion: version.nullable().optional(),
    // must be true when the new allowed version is LOWER than the current one
    rollback: z.boolean().optional(),
    note: z.string().max(300).nullable().optional(),
  })
  .refine(
    (o) =>
      o.allowedReleaseId !== undefined ||
      o.hold !== undefined ||
      o.minRequiredVersion !== undefined ||
      o.note !== undefined,
    { message: "Nothing to update" },
  );
export type PolicyDTO = z.infer<typeof policySchema>;

export const pauseSchema = z.object({
  paused: z.boolean(),
  pausedReason: z.string().max(300).nullable().optional(),
});
