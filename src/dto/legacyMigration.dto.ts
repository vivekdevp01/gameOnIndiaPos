// // // dto/legacyMigration.dto.ts
// // //
// // // Request shapes for the secure legacy-migration feature. A spoken or typed
// // // phone number is NEVER proof of anything by itself - it is only compared with
// // // the phone hash inside the signed code, and (when required) confirmed by an
// // // OTP sent to that number.
// // import { z } from "zod";

// // const codeString = z.string().min(20).max(2000);
// // const codesArray = z.array(codeString).min(1).max(10);
// // const phone10 = z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits");

// // export const idProofSchema = z.object({
// //   type: z.enum([
// //     "aadhaar",
// //     "pan",
// //     "driving_licence",
// //     "voter_id",
// //     "passport",
// //     "other",
// //   ]),
// //   // Only the LAST 4 characters - a full ID number is never accepted or stored.
// //   last4: z
// //     .string()
// //     .regex(/^[A-Za-z0-9]{4}$/, "Enter exactly the last 4 characters"),
// // });

// // export const legacyPreviewSchema = z.object({
// //   codes: codesArray,
// //   locationId: z.string().uuid(),
// //   phone: phone10.optional(),
// //   rfidUid: z.string().min(1).max(50).optional(),
// //   otpChallengeId: z.string().uuid().optional(),
// // });
// // export type LegacyPreviewDTO = z.infer<typeof legacyPreviewSchema>;

// // export const legacySendOtpSchema = z.object({
// //   locationId: z.string().uuid(),
// //   phone: phone10,
// // });
// // export type LegacySendOtpDTO = z.infer<typeof legacySendOtpSchema>;

// // export const legacyVerifyOtpSchema = z.object({
// //   challengeId: z.string().uuid(),
// //   code: z.string().regex(/^\d{6}$/, "OTP is 6 digits"),
// // });
// // export type LegacyVerifyOtpDTO = z.infer<typeof legacyVerifyOtpSchema>;

// // export const legacyApprovalSchema = z.object({
// //   codes: codesArray,
// //   locationId: z.string().uuid(),
// //   phone: phone10,
// //   approverUsername: z.string().min(1).max(100),
// //   approverPassword: z.string().min(1).max(200),
// //   reason: z
// //     .string()
// //     .min(10, "Reason must be at least 10 characters")
// //     .max(500)
// //     .optional(),
// // });
// // export type LegacyApprovalDTO = z.infer<typeof legacyApprovalSchema>;

// // export const legacyManualSchema = z.object({
// //   name: z.string().min(2),
// //   phone: phone10,
// //   email: z.string().email().optional(),
// //   dob: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
// //   locationId: z.string().uuid(),
// //   rfidUid: z.string().min(1),
// //   categoryId: z.string().uuid().optional(),
// //   mainBalance: z.number().min(0),
// //   bonusBalance: z.number().min(0).default(0),
// //   ticketBalance: z.number().int().min(0).default(0),
// //   reason: z.string().min(10, "Reason must be at least 10 characters").max(500),
// //   oldReference: z.string().max(100).optional(),
// //   idProof: idProofSchema.optional(),
// // });
// // export type LegacyManualDTO = z.infer<typeof legacyManualSchema>;

// // export const legacyAdditionalSchema = z.object({
// //   codes: codesArray,
// //   phone: phone10,
// //   otpChallengeId: z.string().uuid().optional(),
// //   approvalChallengeId: z.string().uuid().optional(),
// //   idProof: idProofSchema.optional(),
// //   reason: z.string().min(10).max(500).optional(),
// // });
// // export type LegacyAdditionalDTO = z.infer<typeof legacyAdditionalSchema>;

// // const tier = z.number().min(0).max(10_000_000).nullable();
// // export const legacySettingsSchema = z.object({
// //   mode: z.enum(["off", "shadow", "enforce"]).optional(),
// //   // Write-only. Never returned by any API. 24+ chars.
// //   secret: z.string().min(24).max(200).optional(),
// //   sourceLabel: z
// //     .string()
// //     .min(1)
// //     .max(60)
// //     .regex(/^[A-Za-z0-9_.-]+$/)
// //     .optional(),
// //   codeTtlMin: z.number().int().min(1).max(60).optional(),
// //   maxCardsPerMigration: z.number().int().min(1).max(10).optional(),
// //   requirePhoneMatch: z.boolean().optional(),
// //   oldUidPattern: z.string().max(120).nullable().optional(),
// //   newUidPattern: z.string().max(120).nullable().optional(),
// //   otpAboveValue: tier.optional(),
// //   approvalAboveValue: tier.optional(),
// //   idCheckAboveValue: tier.optional(),
// //   noCardApprovalAbove: tier.optional(),
// //   noCardIdCheckAbove: tier.optional(),
// //   dormantDays: z.number().int().min(30).max(3650).optional(),
// //   dormantAboveValue: tier.optional(),
// //   manualOverrideMax: tier.optional(),
// //   manualOverrideRoles: z
// //     .array(z.enum(["tenant_super_admin", "location_admin"]))
// //     .max(2)
// //     .optional(),
// //   otpTemplateName: z.string().max(100).nullable().optional(),
// //   velocityPerHour: z.number().int().min(1).max(1000).optional(),
// //   velocityPerDay: z.number().int().min(1).max(10000).optional(),
// // });
// // export type LegacySettingsDTO = z.infer<typeof legacySettingsSchema>;

// // dto/legacyMigration.dto.ts
// //
// // Request shapes for the secure legacy-migration feature. A spoken or typed
// // phone number is NEVER proof of anything by itself - it is only compared with
// // the phone hash inside the signed code, and (when required) confirmed by an
// // OTP sent to that number.
// import { z } from "zod";

// const codeString = z.string().min(20).max(2000);
// const codesArray = z.array(codeString).min(1).max(10);
// const phone10 = z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits");

// export const idProofSchema = z.object({
//   type: z.enum([
//     "aadhaar",
//     "pan",
//     "driving_licence",
//     "voter_id",
//     "passport",
//     "other",
//   ]),
//   // Only the LAST 4 characters - a full ID number is never accepted or stored.
//   last4: z
//     .string()
//     .regex(/^[A-Za-z0-9]{4}$/, "Enter exactly the last 4 characters"),
// });

// export const legacyPreviewSchema = z.object({
//   codes: codesArray,
//   locationId: z.string().uuid(),
//   phone: phone10.optional(),
//   rfidUid: z.string().min(1).max(50).optional(),
//   otpChallengeId: z.string().uuid().optional(),
//   // The cashier's choice: include the VIP goodwill bonus (only if eligible).
//   applyVipBonus: z.boolean().optional(),
// });
// export type LegacyPreviewDTO = z.infer<typeof legacyPreviewSchema>;

// export const legacySendOtpSchema = z.object({
//   locationId: z.string().uuid(),
//   phone: phone10,
// });
// export type LegacySendOtpDTO = z.infer<typeof legacySendOtpSchema>;

// export const legacyVerifyOtpSchema = z.object({
//   challengeId: z.string().uuid(),
//   code: z.string().regex(/^\d{6}$/, "OTP is 6 digits"),
// });
// export type LegacyVerifyOtpDTO = z.infer<typeof legacyVerifyOtpSchema>;

// export const legacyApprovalSchema = z.object({
//   codes: codesArray,
//   locationId: z.string().uuid(),
//   phone: phone10,
//   approverUsername: z.string().min(1).max(100),
//   approverPassword: z.string().min(1).max(200),
//   reason: z
//     .string()
//     .min(10, "Reason must be at least 10 characters")
//     .max(500)
//     .optional(),
// });
// export type LegacyApprovalDTO = z.infer<typeof legacyApprovalSchema>;

// export const legacyManualSchema = z.object({
//   name: z.string().min(2),
//   phone: phone10,
//   email: z.string().email().optional(),
//   dob: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
//   locationId: z.string().uuid(),
//   rfidUid: z.string().min(1),
//   categoryId: z.string().uuid().optional(),
//   mainBalance: z.number().min(0),
//   bonusBalance: z.number().min(0).default(0),
//   ticketBalance: z.number().int().min(0).default(0),
//   reason: z.string().min(10, "Reason must be at least 10 characters").max(500),
//   oldReference: z.string().max(100).optional(),
//   idProof: idProofSchema.optional(),
// });
// export type LegacyManualDTO = z.infer<typeof legacyManualSchema>;

// export const legacyAdditionalSchema = z.object({
//   codes: codesArray,
//   phone: phone10,
//   otpChallengeId: z.string().uuid().optional(),
//   approvalChallengeId: z.string().uuid().optional(),
//   idProof: idProofSchema.optional(),
//   reason: z.string().min(10).max(500).optional(),
//   applyVipBonus: z.boolean().optional(),
// });
// export type LegacyAdditionalDTO = z.infer<typeof legacyAdditionalSchema>;

// const tier = z.number().min(0).max(10_000_000).nullable();
// export const legacySettingsSchema = z.object({
//   mode: z.enum(["off", "shadow", "enforce"]).optional(),
//   // Write-only. Never returned by any API. 24+ chars.
//   secret: z.string().min(24).max(200).optional(),
//   sourceLabel: z
//     .string()
//     .min(1)
//     .max(60)
//     .regex(/^[A-Za-z0-9_.-]+$/)
//     .optional(),
//   codeTtlMin: z.number().int().min(1).max(60).optional(),
//   maxCardsPerMigration: z.number().int().min(1).max(10).optional(),
//   requirePhoneMatch: z.boolean().optional(),
//   oldUidPattern: z.string().max(120).nullable().optional(),
//   newUidPattern: z.string().max(120).nullable().optional(),
//   otpAboveValue: tier.optional(),
//   approvalAboveValue: tier.optional(),
//   idCheckAboveValue: tier.optional(),
//   noCardApprovalAbove: tier.optional(),
//   noCardIdCheckAbove: tier.optional(),
//   dormantDays: z.number().int().min(30).max(3650).optional(),
//   dormantAboveValue: tier.optional(),
//   manualOverrideMax: tier.optional(),
//   manualOverrideRoles: z
//     .array(z.enum(["tenant_super_admin", "location_admin"]))
//     .max(2)
//     .optional(),
//   otpTemplateName: z.string().max(100).nullable().optional(),
//   velocityPerHour: z.number().int().min(1).max(1000).optional(),
//   velocityPerDay: z.number().int().min(1).max(10000).optional(),
//   // Super-admin goodwill bonus for verified legacy VIPs (OFF by default).
//   legacyVipBonusEnabled: z.boolean().optional(),
//   legacyVipBonusPct: z.number().int().min(1).max(25).optional(),
//   // null = every branch; otherwise only migrations done at these branches.
//   legacyVipBonusLocationIds: z
//     .array(z.string().uuid())
//     .max(200)
//     .nullable()
//     .optional(),
// });
// export type LegacySettingsDTO = z.infer<typeof legacySettingsSchema>;

// // dto/legacyMigration.dto.ts
// //
// // Request shapes for the secure legacy-migration feature. A spoken or typed
// // phone number is NEVER proof of anything by itself - it is only compared with
// // the phone hash inside the signed code, and (when required) confirmed by an
// // OTP sent to that number.
// import { z } from "zod";

// const codeString = z.string().min(20).max(2000);
// const codesArray = z.array(codeString).min(1).max(10);
// const phone10 = z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits");

// export const idProofSchema = z.object({
//   type: z.enum([
//     "aadhaar",
//     "pan",
//     "driving_licence",
//     "voter_id",
//     "passport",
//     "other",
//   ]),
//   // Only the LAST 4 characters - a full ID number is never accepted or stored.
//   last4: z
//     .string()
//     .regex(/^[A-Za-z0-9]{4}$/, "Enter exactly the last 4 characters"),
// });

// export const legacyPreviewSchema = z.object({
//   codes: codesArray,
//   locationId: z.string().uuid(),
//   phone: phone10.optional(),
//   rfidUid: z.string().min(1).max(50).optional(),
//   otpChallengeId: z.string().uuid().optional(),
// });
// export type LegacyPreviewDTO = z.infer<typeof legacyPreviewSchema>;

// export const legacySendOtpSchema = z.object({
//   locationId: z.string().uuid(),
//   phone: phone10,
// });
// export type LegacySendOtpDTO = z.infer<typeof legacySendOtpSchema>;

// export const legacyVerifyOtpSchema = z.object({
//   challengeId: z.string().uuid(),
//   code: z.string().regex(/^\d{6}$/, "OTP is 6 digits"),
// });
// export type LegacyVerifyOtpDTO = z.infer<typeof legacyVerifyOtpSchema>;

// export const legacyApprovalSchema = z.object({
//   codes: codesArray,
//   locationId: z.string().uuid(),
//   phone: phone10,
//   approverUsername: z.string().min(1).max(100),
//   approverPassword: z.string().min(1).max(200),
//   reason: z
//     .string()
//     .min(10, "Reason must be at least 10 characters")
//     .max(500)
//     .optional(),
// });
// export type LegacyApprovalDTO = z.infer<typeof legacyApprovalSchema>;

// export const legacyManualSchema = z.object({
//   name: z.string().min(2),
//   phone: phone10,
//   email: z.string().email().optional(),
//   dob: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
//   locationId: z.string().uuid(),
//   rfidUid: z.string().min(1),
//   categoryId: z.string().uuid().optional(),
//   mainBalance: z.number().min(0),
//   bonusBalance: z.number().min(0).default(0),
//   ticketBalance: z.number().int().min(0).default(0),
//   reason: z.string().min(10, "Reason must be at least 10 characters").max(500),
//   oldReference: z.string().max(100).optional(),
//   idProof: idProofSchema.optional(),
// });
// export type LegacyManualDTO = z.infer<typeof legacyManualSchema>;

// export const legacyAdditionalSchema = z.object({
//   codes: codesArray,
//   phone: phone10,
//   otpChallengeId: z.string().uuid().optional(),
//   approvalChallengeId: z.string().uuid().optional(),
//   idProof: idProofSchema.optional(),
//   reason: z.string().min(10).max(500).optional(),
// });
// export type LegacyAdditionalDTO = z.infer<typeof legacyAdditionalSchema>;

// const tier = z.number().min(0).max(10_000_000).nullable();
// export const legacySettingsSchema = z.object({
//   mode: z.enum(["off", "shadow", "enforce"]).optional(),
//   // Write-only. Never returned by any API. 24+ chars.
//   secret: z.string().min(24).max(200).optional(),
//   sourceLabel: z
//     .string()
//     .min(1)
//     .max(60)
//     .regex(/^[A-Za-z0-9_.-]+$/)
//     .optional(),
//   codeTtlMin: z.number().int().min(1).max(60).optional(),
//   maxCardsPerMigration: z.number().int().min(1).max(10).optional(),
//   requirePhoneMatch: z.boolean().optional(),
//   oldUidPattern: z.string().max(120).nullable().optional(),
//   newUidPattern: z.string().max(120).nullable().optional(),
//   otpAboveValue: tier.optional(),
//   approvalAboveValue: tier.optional(),
//   idCheckAboveValue: tier.optional(),
//   noCardApprovalAbove: tier.optional(),
//   noCardIdCheckAbove: tier.optional(),
//   dormantDays: z.number().int().min(30).max(3650).optional(),
//   dormantAboveValue: tier.optional(),
//   manualOverrideMax: tier.optional(),
//   manualOverrideRoles: z
//     .array(z.enum(["tenant_super_admin", "location_admin"]))
//     .max(2)
//     .optional(),
//   otpTemplateName: z.string().max(100).nullable().optional(),
//   velocityPerHour: z.number().int().min(1).max(1000).optional(),
//   velocityPerDay: z.number().int().min(1).max(10000).optional(),
// });
// export type LegacySettingsDTO = z.infer<typeof legacySettingsSchema>;

// dto/legacyMigration.dto.ts
//
// Request shapes for the secure legacy-migration feature. A spoken or typed
// phone number is NEVER proof of anything by itself - it is only compared with
// the phone hash inside the signed code, and (when required) confirmed by an
// OTP sent to that number.
import { z } from "zod";

const codeString = z.string().min(20).max(2000);
const codesArray = z.array(codeString).min(1).max(10);
const phone10 = z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits");

export const idProofSchema = z.object({
  type: z.enum([
    "aadhaar",
    "pan",
    "driving_licence",
    "voter_id",
    "passport",
    "other",
  ]),
  // Only the LAST 4 characters - a full ID number is never accepted or stored.
  last4: z
    .string()
    .regex(/^[A-Za-z0-9]{4}$/, "Enter exactly the last 4 characters"),
});

export const legacyPreviewSchema = z.object({
  codes: codesArray,
  locationId: z.string().uuid(),
  phone: phone10.optional(),
  rfidUid: z.string().min(1).max(50).optional(),
  otpChallengeId: z.string().uuid().optional(),
  // The cashier's choice: include the VIP goodwill bonus (only if eligible).
  applyVipBonus: z.boolean().optional(),
});
export type LegacyPreviewDTO = z.infer<typeof legacyPreviewSchema>;

export const legacySendOtpSchema = z.object({
  locationId: z.string().uuid(),
  phone: phone10,
});
export type LegacySendOtpDTO = z.infer<typeof legacySendOtpSchema>;

export const legacyVerifyOtpSchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/, "OTP is 6 digits"),
});
export type LegacyVerifyOtpDTO = z.infer<typeof legacyVerifyOtpSchema>;

export const legacyApprovalSchema = z.object({
  codes: codesArray,
  locationId: z.string().uuid(),
  phone: phone10,
  approverUsername: z.string().min(1).max(100),
  approverPassword: z.string().min(1).max(200),
  reason: z
    .string()
    .min(10, "Reason must be at least 10 characters")
    .max(500)
    .optional(),
});
export type LegacyApprovalDTO = z.infer<typeof legacyApprovalSchema>;

export const legacyManualSchema = z.object({
  name: z.string().min(2),
  phone: phone10,
  email: z.string().email().optional(),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
  locationId: z.string().uuid(),
  rfidUid: z.string().min(1),
  categoryId: z.string().uuid().optional(),
  mainBalance: z.number().min(0),
  bonusBalance: z.number().min(0).default(0),
  ticketBalance: z.number().int().min(0).default(0),
  reason: z.string().min(10, "Reason must be at least 10 characters").max(500),
  oldReference: z.string().max(100).optional(),
  idProof: idProofSchema.optional(),
});
export type LegacyManualDTO = z.infer<typeof legacyManualSchema>;

export const legacyAdditionalSchema = z.object({
  codes: codesArray,
  phone: phone10,
  otpChallengeId: z.string().uuid().optional(),
  approvalChallengeId: z.string().uuid().optional(),
  idProof: idProofSchema.optional(),
  reason: z.string().min(10).max(500).optional(),
  applyVipBonus: z.boolean().optional(),
});
export type LegacyAdditionalDTO = z.infer<typeof legacyAdditionalSchema>;

const tier = z.number().min(0).max(10_000_000).nullable();
export const legacySettingsSchema = z.object({
  mode: z.enum(["off", "shadow", "enforce"]).optional(),
  // Write-only. Never returned by any API. 24+ chars.
  secret: z.string().min(24).max(200).optional(),
  sourceLabel: z
    .string()
    .min(1)
    .max(60)
    .regex(/^[A-Za-z0-9_.-]+$/)
    .optional(),
  codeTtlMin: z.number().int().min(1).max(60).optional(),
  maxCardsPerMigration: z.number().int().min(1).max(10).optional(),
  requirePhoneMatch: z.boolean().optional(),
  oldUidPattern: z.string().max(120).nullable().optional(),
  newUidPattern: z.string().max(120).nullable().optional(),
  otpAboveValue: tier.optional(),
  approvalAboveValue: tier.optional(),
  idCheckAboveValue: tier.optional(),
  noCardApprovalAbove: tier.optional(),
  noCardIdCheckAbove: tier.optional(),
  dormantDays: z.number().int().min(30).max(3650).optional(),
  dormantAboveValue: tier.optional(),
  manualOverrideMax: tier.optional(),
  manualOverrideRoles: z
    .array(z.enum(["tenant_super_admin", "location_admin"]))
    .max(2)
    .optional(),
  otpTemplateName: z.string().max(100).nullable().optional(),
  velocityPerHour: z.number().int().min(1).max(1000).optional(),
  velocityPerDay: z.number().int().min(1).max(10000).optional(),
  // NEW - false = never ask for a second person's approval (OTP still applies).
  requireSecondApproval: z.boolean().optional(),
  // Super-admin goodwill bonus for verified legacy VIPs (OFF by default).
  legacyVipBonusEnabled: z.boolean().optional(),
  legacyVipBonusPct: z.number().int().min(1).max(25).optional(),
  // null = every branch; otherwise only migrations done at these branches.
  legacyVipBonusLocationIds: z
    .array(z.string().uuid())
    .max(200)
    .nullable()
    .optional(),
});
export type LegacySettingsDTO = z.infer<typeof legacySettingsSchema>;
