// src/dto/keycard.dto.ts
// NEW (Reader Key Card). Shape checks only - the byte-level rules (ASCII,
// lengths, 56-byte server address ...) live in ONE place: utils/keycard.util.ts
// validateConfig(), which the service calls.
import { z } from "zod";

const hex16 = z
  .string({ message: "must be a hex string" })
  .regex(/^[0-9a-fA-F]{32}$/, {
    message: "must be exactly 16 bytes of hex (32 hex characters)",
  });

export const upsertKeycardSettingsSchema = z
  .object({
    wifiSsid: z.string({ message: "wifiSsid is required" }).min(1).max(16),
    // undefined = keep the saved one, "" = open network (no password)
    wifiPassword: z.string().max(12).optional(),
    // exactly one of these on first setup; both omitted = keep the saved one
    initPassword: z.string().length(8).optional(),
    generateInitPassword: z.boolean().optional(),
    serverAddress: z
      .string({ message: "serverAddress is required" })
      .min(1)
      .max(56),
    port: z.number().int().min(0).max(65535).default(0),
    configWindowMin: z.number().int().min(0).max(255).default(5),
    signKey: z.string().min(1).max(16).optional(),
    clearSignKey: z.boolean().optional(),
  })
  .refine((d) => !(d.initPassword && d.generateInitPassword), {
    message: "Send either initPassword or generateInitPassword, not both",
    path: ["initPassword"],
  })
  .refine((d) => !(d.signKey && d.clearSignKey), {
    message: "Send either signKey or clearSignKey, not both",
    path: ["signKey"],
  });
export type UpsertKeycardSettingsDTO = z.infer<
  typeof upsertKeycardSettingsSchema
>;

export const planKeycardSchema = z.object({
  locationId: z.string({ message: "locationId is required" }).uuid(),
  cardUid: z.string({ message: "cardUid is required" }).min(8).max(32),
  // blank = factory card (transport keys); issued = already one of our Key Cards
  cardState: z.enum(["blank", "issued"]).default("blank"),
  note: z.string().max(255).optional(),
});
export type PlanKeycardDTO = z.infer<typeof planKeycardSchema>;

export const verifyKeycardSchema = z.object({
  blocks: z
    .array(z.object({ block: z.number().int().min(0).max(63), data: hex16 }))
    .length(8, { message: "Send all 8 data blocks (4,5,6,8,9,10,12,13)" }),
});
export type VerifyKeycardDTO = z.infer<typeof verifyKeycardSchema>;

export const confirmKeycardSchema = z.object({ flagBlock: hex16 });
export type ConfirmKeycardDTO = z.infer<typeof confirmKeycardSchema>;

export const failKeycardSchema = z.object({
  reason: z.string().min(1).max(255),
});
export type FailKeycardDTO = z.infer<typeof failKeycardSchema>;

export const lostKeycardSchema = z.object({
  note: z.string().max(255).optional(),
});
export type LostKeycardDTO = z.infer<typeof lostKeycardSchema>;

export const erasePlanKeycardSchema = z.object({
  // true = also put the sector trailers back to the factory state (card fully blank again)
  resetTrailers: z.boolean().default(true),
});
export type ErasePlanKeycardDTO = z.infer<typeof erasePlanKeycardSchema>;

export const confirmEraseKeycardSchema = z.object({ flagBlock: hex16 });
export type ConfirmEraseKeycardDTO = z.infer<typeof confirmEraseKeycardSchema>;
