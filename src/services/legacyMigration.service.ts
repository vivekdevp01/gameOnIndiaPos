// // // // services/legacyMigration.service.ts
// // // //
// // // // Secure legacy-card migration. The cashier never types a balance: it comes
// // // // from a SIGNED code issued by the legacy lookup app when the OLD card is
// // // // tapped (or, for a customer who did not bring the card, when a Store Manager
// // // // finds the record by the exact phone number). This service verifies those
// // // // codes and decides which extra checks the migration needs:
// // // //
// // // //   card in hand, phone matches  -> migrate instantly, any amount, no OTP
// // // //   card in hand, new/junk phone -> OTP to the phone being recorded
// // // //   NO card ("noCard" code)      -> OTP always, + approval / ID note by amount
// // // //   two cards, different phones  -> OTP + a Store Manager approval with reason
// // // //
// // // // IMPORTANT (also said in the UI): a phone number that someone merely SAYS is
// // // // not proof. It is only compared with the hash inside the signed code, and the
// // // // OTP proves the person holds that phone.
// // // //
// // // // With mode "off" (the default, and when no settings row exists) nothing in
// // // // this file changes the existing migration behaviour.
// // // import crypto from "crypto";
// // // import bcrypt from "bcryptjs";
// // // import { Op, Transaction, UniqueConstraintError } from "sequelize";
// // // import { v4 as uuidv4 } from "uuid";
// // // import LegacyMigrationSettings, {
// // //   LegacyMigrationMode,
// // // } from "../db/models/legacyMigrationSettings";
// // // import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// // // import LegacyMigrationChallenge from "../db/models/legacyMigrationChallenge";
// // // import Tenant from "../db/models/tenant";
// // // import { userRepository } from "../repositories/user.repository";
// // // import whatsappService from "./whatsapp.service";
// // // import smsService from "./sms.service";
// // // import auditLogService from "./auditLog.service";
// // // import logger from "../config/logger.config";
// // // import { encryptSecret, decryptSecret } from "../utils/crypto.util";
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   LegacyCodePayload,
// // //   verifyLegacyCode,
// // //   codeFailureMessage,
// // //   cleanCodeInput,
// // //   normalizePhone,
// // //   phoneHash,
// // //   safeEqualHex,
// // //   maskPhone,
// // //   maskRfid,
// // //   logFingerprint,
// // //   sha256Hex,
// // //   safeRegex,
// // //   normalizeUid,
// // // } from "../utils/legacyMigrationCode.util";
// // // import {
// // //   LegacyApprovalDTO,
// // //   LegacyManualDTO,
// // //   LegacyPreviewDTO,
// // //   LegacySendOtpDTO,
// // //   LegacySettingsDTO,
// // //   LegacyVerifyOtpDTO,
// // // } from "../dto/legacyMigration.dto";

// // // export interface MigrationActor {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // export interface EffectiveSettings {
// // //   mode: LegacyMigrationMode;
// // //   secret: string | null;
// // //   sourceLabel: string;
// // //   codeTtlMin: number;
// // //   maxCards: number;
// // //   requirePhoneMatch: boolean;
// // //   oldUidRe: RegExp | null;
// // //   newUidRe: RegExp | null;
// // //   otpAbove: number | null;
// // //   approvalAbove: number | null;
// // //   idCheckAbove: number | null;
// // //   noCardApprovalAbove: number | null;
// // //   noCardIdCheckAbove: number | null;
// // //   dormantDays: number;
// // //   dormantAbove: number | null;
// // //   manualMax: number | null;
// // //   manualRoles: string[];
// // //   otpTemplate: string | null;
// // //   velocityHour: number;
// // //   velocityDay: number;
// // // }

// // // export interface IdProof {
// // //   type: string;
// // //   last4: string;
// // // }

// // // export interface PreparedMigration {
// // //   kind: "verified" | "manual" | "additional";
// // //   main: number;
// // //   bonus: number;
// // //   tickets: number;
// // //   // Stored in Customer.legacyGuid (STRING(100)) - the primary record key.
// // //   primaryKey: string;
// // //   groupId: string;
// // //   // Runs INSIDE the migration transaction, after customer/card/wallet rows
// // //   // exist. Writes the claim rows and consumes the OTP / approval challenges.
// // //   persist: (
// // //     tx: Transaction,
// // //     ids: { customerId: string; cardId: string; walletTransactionId: string },
// // //   ) => Promise<void>;
// // //   // Runs after commit. Audit + velocity flags. Never throws.
// // //   afterCommit: (ids: {
// // //     customerId: string;
// // //     cardId: string;
// // //     locationId: string;
// // //   }) => Promise<void>;
// // // }

// // // export type GateResult =
// // //   | { kind: "typed" }
// // //   | {
// // //       kind: "replay";
// // //       customerId: string;
// // //       cardId: string;
// // //       walletTransactionId: string | null;
// // //     }
// // //   | { kind: "prepared"; prepared: PreparedMigration };

// // // interface Analysis {
// // //   payloads: LegacyCodePayload[];
// // //   recordKeys: string[];
// // //   main: number;
// // //   bonus: number;
// // //   tickets: number;
// // //   totalValue: number; // main + bonus (tickets are tokens, not money)
// // //   noCard: boolean;
// // //   ambiguous: boolean;
// // //   typedInput: boolean;
// // //   dormant: boolean;
// // //   phoneState: "match" | "mismatch" | "junk" | "mixed" | "unknown";
// // //   givenPhone: string | null;
// // //   needs: {
// // //     otp: boolean;
// // //     approval: boolean;
// // //     idProof: boolean;
// // //     reason: boolean;
// // //     approvalMustBeDifferentPerson: boolean;
// // //   };
// // //   reasons: string[];
// // //   warnings: string[];
// // //   waivedApproval: boolean;
// // //   subjectHash: string;
// // // }

// // // const OTP_TTL_MIN = 10;
// // // const OTP_VERIFIED_WINDOW_MIN = 15;
// // // const APPROVAL_TTL_MIN = 10;
// // // const OTP_MAX_ATTEMPTS = 5;
// // // const APPROVAL_MAX_FAILS = 5;
// // // const APPROVAL_FAIL_WINDOW_MIN = 15;

// // // const ADMIN_ROLES = ["tenant_super_admin", "location_admin"];

// // // const num = (v: unknown): number | null =>
// // //   v === null || v === undefined || v === "" ? null : Number(v);

// // // class LegacyMigrationService {
// // //   // ------------------------------------------------------------------
// // //   // Settings
// // //   // ------------------------------------------------------------------
// // //   async getEffective(tenantId: string): Promise<EffectiveSettings> {
// // //     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
// // //     let secret: string | null = null;
// // //     if (row?.secretEncrypted) {
// // //       try {
// // //         secret = decryptSecret(row.secretEncrypted);
// // //       } catch {
// // //         logger.error("[LegacyMigration] could not decrypt the signing secret");
// // //       }
// // //     }
// // //     return {
// // //       mode: row?.mode ?? "off",
// // //       secret,
// // //       sourceLabel: row?.sourceLabel ?? "legacy",
// // //       codeTtlMin: row?.codeTtlMin ?? 15,
// // //       maxCards: row?.maxCardsPerMigration ?? 5,
// // //       requirePhoneMatch: row?.requirePhoneMatch ?? true,
// // //       oldUidRe: safeRegex(row?.oldUidPattern),
// // //       newUidRe: safeRegex(row?.newUidPattern),
// // //       otpAbove: num(row?.otpAboveValue),
// // //       approvalAbove: num(row?.approvalAboveValue),
// // //       idCheckAbove: num(row?.idCheckAboveValue),
// // //       noCardApprovalAbove: row ? num(row.noCardApprovalAbove) : 5000,
// // //       noCardIdCheckAbove: row ? num(row.noCardIdCheckAbove) : 10000,
// // //       dormantDays: row?.dormantDays ?? 365,
// // //       dormantAbove: row ? num(row.dormantAboveValue) : 2000,
// // //       manualMax: row ? num(row.manualOverrideMax) : 20000,
// // //       manualRoles:
// // //         Array.isArray(row?.manualOverrideRoles) &&
// // //         row!.manualOverrideRoles!.length
// // //           ? row!.manualOverrideRoles!
// // //           : ["tenant_super_admin", "location_admin"],
// // //       otpTemplate: row?.otpTemplateName ?? null,
// // //       velocityHour: row?.velocityPerHour ?? 5,
// // //       velocityDay: row?.velocityPerDay ?? 25,
// // //     };
// // //   }

// // //   // Safe for the UI: the secret itself is never returned.
// // //   async getSettingsPublic(tenantId: string) {
// // //     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
// // //     const eff = await this.getEffective(tenantId);
// // //     return {
// // //       mode: eff.mode,
// // //       secretSet: !!row?.secretEncrypted,
// // //       sourceLabel: eff.sourceLabel,
// // //       codeTtlMin: eff.codeTtlMin,
// // //       maxCardsPerMigration: eff.maxCards,
// // //       requirePhoneMatch: eff.requirePhoneMatch,
// // //       oldUidPattern: row?.oldUidPattern ?? null,
// // //       newUidPattern: row?.newUidPattern ?? null,
// // //       otpAboveValue: eff.otpAbove,
// // //       approvalAboveValue: eff.approvalAbove,
// // //       idCheckAboveValue: eff.idCheckAbove,
// // //       noCardApprovalAbove: eff.noCardApprovalAbove,
// // //       noCardIdCheckAbove: eff.noCardIdCheckAbove,
// // //       dormantDays: eff.dormantDays,
// // //       dormantAboveValue: eff.dormantAbove,
// // //       manualOverrideMax: eff.manualMax,
// // //       manualOverrideRoles: eff.manualRoles,
// // //       otpTemplateName: eff.otpTemplate,
// // //       velocityPerHour: eff.velocityHour,
// // //       velocityPerDay: eff.velocityDay,
// // //     };
// // //   }

// // //   async updateSettings(actor: MigrationActor, dto: LegacySettingsDTO) {
// // //     if (actor.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only the super admin can change these settings",
// // //       );
// // //     }
// // //     for (const key of ["oldUidPattern", "newUidPattern"] as const) {
// // //       const v = dto[key];
// // //       if (v && !safeRegex(v)) {
// // //         throw new BadRequestError(`${key} is not a valid pattern`);
// // //       }
// // //     }
// // //     const patch: Record<string, unknown> = {};
// // //     const changed: string[] = [];
// // //     for (const [k, v] of Object.entries(dto)) {
// // //       if (v === undefined || k === "secret") continue;
// // //       patch[k] = v;
// // //       changed.push(k);
// // //     }
// // //     if (dto.secret) {
// // //       patch.secretEncrypted = encryptSecret(dto.secret);
// // //       changed.push("secret"); // the NAME only - never the value
// // //     }
// // //     if (dto.mode && dto.mode !== "off") {
// // //       const existing = await LegacyMigrationSettings.findOne({
// // //         where: { tenantId: actor.tenantId },
// // //       });
// // //       if (!dto.secret && !existing?.secretEncrypted) {
// // //         throw new BadRequestError(
// // //           "Set the signing secret before turning migration checks on",
// // //         );
// // //       }
// // //     }
// // //     patch.updatedBy = actor.userId;

// // //     const existing = await LegacyMigrationSettings.findOne({
// // //       where: { tenantId: actor.tenantId },
// // //     });
// // //     if (existing) {
// // //       await existing.update(patch as any);
// // //     } else {
// // //       await LegacyMigrationSettings.create({
// // //         tenantId: actor.tenantId,
// // //         ...(patch as any),
// // //       });
// // //     }
// // //     await this.audit(
// // //       actor,
// // //       "settings_changed",
// // //       "Legacy migration settings changed",
// // //       {
// // //         changed,
// // //         mode: dto.mode ?? undefined,
// // //       },
// // //       null,
// // //       "settings_change",
// // //     );
// // //     return this.getSettingsPublic(actor.tenantId);
// // //   }

// // //   // ------------------------------------------------------------------
// // //   // Code verification + analysis
// // //   // ------------------------------------------------------------------
// // //   private verifyAll(
// // //     eff: EffectiveSettings,
// // //     rawCodes: string[],
// // //   ): LegacyCodePayload[] {
// // //     if (!eff.secret) {
// // //       throw new BadRequestError(
// // //         "Legacy migration is not set up (signing secret missing). Ask the super admin.",
// // //       );
// // //     }
// // //     const cleaned = rawCodes.map(cleanCodeInput);
// // //     if (cleaned.length === 0)
// // //       throw new BadRequestError("Add at least one migration code");
// // //     if (cleaned.length > eff.maxCards) {
// // //       throw new BadRequestError(
// // //         `You can merge at most ${eff.maxCards} old cards in one migration`,
// // //       );
// // //     }
// // //     if (new Set(cleaned).size !== cleaned.length) {
// // //       throw new BadRequestError("The same migration code was added twice");
// // //     }
// // //     const payloads: LegacyCodePayload[] = [];
// // //     cleaned.forEach((code, i) => {
// // //       const res = verifyLegacyCode(code, eff.secret!);
// // //       if (!res.ok) {
// // //         logger.warn("[LegacyMigration] code rejected", {
// // //           reason: res.reason,
// // //           fp: logFingerprint(code),
// // //         });
// // //         throw new BadRequestError(
// // //           `${cleaned.length > 1 ? `Code ${i + 1}: ` : ""}${codeFailureMessage(res.reason)}`,
// // //         );
// // //       }
// // //       const p = res.payload;
// // //       if (p.source !== eff.sourceLabel) {
// // //         throw new BadRequestError(
// // //           "This code is from a different system, not this company's old software",
// // //         );
// // //       }
// // //       // Company-level freshness (can be shorter than the code's own expiry).
// // //       const ageSec = Math.floor(Date.now() / 1000) - p.iat;
// // //       if (ageSec > eff.codeTtlMin * 60 + 60) {
// // //         throw new BadRequestError(codeFailureMessage("expired"));
// // //       }
// // //       if (eff.oldUidRe && !eff.oldUidRe.test(normalizeUid(p.oldRfid))) {
// // //         throw new BadRequestError(
// // //           `Card ${maskRfid(p.oldRfid)} does not look like an OLD card id`,
// // //         );
// // //       }
// // //       payloads.push(p);
// // //     });
// // //     if (new Set(payloads.map((p) => p.jti)).size !== payloads.length) {
// // //       throw new BadRequestError("The same migration code was added twice");
// // //     }
// // //     if (new Set(payloads.map((p) => p.recordKey)).size !== payloads.length) {
// // //       throw new BadRequestError(
// // //         "Two of these codes are for the same old record",
// // //       );
// // //     }
// // //     return payloads;
// // //   }

// // //   private parseLegacyDate(s: string | null): Date | null {
// // //     if (!s) return null;
// // //     const d = new Date(String(s).replace(" ", "T") + "+05:30");
// // //     return Number.isNaN(d.getTime()) ? null : d;
// // //   }

// // //   private analyze(
// // //     eff: EffectiveSettings,
// // //     actor: MigrationActor,
// // //     locationId: string,
// // //     payloads: LegacyCodePayload[],
// // //     givenPhoneRaw: string | undefined | null,
// // //   ): Analysis {
// // //     const main = payloads.reduce((a, p) => a + p.main, 0);
// // //     const bonus = payloads.reduce((a, p) => a + p.bonus, 0);
// // //     const tickets = payloads.reduce((a, p) => a + p.tickets, 0);
// // //     const totalValue = main + bonus;
// // //     const noCard = payloads.some((p) => p.flags?.noCard === true);
// // //     const ambiguous = payloads.some((p) => p.flags?.ambiguous === true);
// // //     const typedInput = payloads.some((p) => p.flags?.typedInput === true);

// // //     const cutoff = Date.now() - eff.dormantDays * 86_400_000;
// // //     const dormant = payloads.some((p) => {
// // //       const d = this.parseLegacyDate(p.lastActivity);
// // //       return d ? d.getTime() < cutoff : false;
// // //     });

// // //     const hashes = payloads.map((p) => p.phoneHash);
// // //     const junk =
// // //       hashes.some((h) => !h) || payloads.some((p) => p.flags?.junkPhone);
// // //     const distinct = new Set(hashes.filter((h): h is string => !!h));
// // //     const mixed = !junk && distinct.size > 1;
// // //     const givenPhone = normalizePhone(givenPhoneRaw ?? "");

// // //     let phoneState: Analysis["phoneState"] = "unknown";
// // //     if (mixed) phoneState = "mixed";
// // //     else if (junk) phoneState = "junk";
// // //     else if (givenPhone && eff.secret) {
// // //       const only = [...distinct][0];
// // //       phoneState = safeEqualHex(phoneHash(eff.secret, givenPhone), only)
// // //         ? "match"
// // //         : "mismatch";
// // //     }

// // //     const reasons: string[] = [];
// // //     const warnings: string[] = [];

// // //     // ---- OTP ----
// // //     let otp = false;
// // //     if (noCard) {
// // //       otp = true;
// // //       reasons.push(
// // //         "The customer did not bring the old card, so an OTP to their phone is required.",
// // //       );
// // //     }
// // //     if (
// // //       eff.requirePhoneMatch &&
// // //       (phoneState === "mismatch" ||
// // //         phoneState === "junk" ||
// // //         phoneState === "mixed")
// // //     ) {
// // //       otp = true;
// // //       reasons.push(
// // //         phoneState === "junk"
// // //           ? "The old record has no valid phone number, so the new number must be confirmed with an OTP."
// // //           : phoneState === "mixed"
// // //             ? "The old cards have different phone numbers. Confirm the one number to keep with an OTP."
// // //             : "This number is different from the one on the old card. Confirm it with an OTP.",
// // //       );
// // //     }
// // //     if (eff.otpAbove !== null && totalValue >= eff.otpAbove) {
// // //       otp = true;
// // //       reasons.push(`Balances of ₹${eff.otpAbove} or more need an OTP.`);
// // //     }

// // //     // ---- approval ----
// // //     let approval = false;
// // //     let mustBeDifferent = false;
// // //     if (mixed) {
// // //       approval = true;
// // //       reasons.push(
// // //         "Old cards with different phone numbers need a Store Manager's approval with a reason.",
// // //       );
// // //     }
// // //     if (ambiguous) {
// // //       approval = true;
// // //       reasons.push(
// // //         "More than one old record shared this card. A Store Manager must approve.",
// // //       );
// // //     }
// // //     if (eff.approvalAbove !== null && totalValue >= eff.approvalAbove) {
// // //       approval = true;
// // //       reasons.push(
// // //         `Balances of ₹${eff.approvalAbove} or more need a Store Manager's approval.`,
// // //       );
// // //     }
// // //     if (noCard) {
// // //       mustBeDifferent = true;
// // //       if (
// // //         eff.noCardApprovalAbove !== null &&
// // //         totalValue >= eff.noCardApprovalAbove
// // //       ) {
// // //         approval = true;
// // //         reasons.push(
// // //           `Without the old card, balances of ₹${eff.noCardApprovalAbove} or more need a second person's approval.`,
// // //         );
// // //       }
// // //       if (
// // //         dormant &&
// // //         eff.dormantAbove !== null &&
// // //         totalValue >= eff.dormantAbove
// // //       ) {
// // //         approval = true;
// // //         reasons.push(
// // //           `This record has been unused for over ${eff.dormantDays} days, so a second person must approve.`,
// // //         );
// // //       }
// // //     }

// // //     // Option A: a Store Manager / super admin doing a normal (card in hand)
// // //     // migration IS the approver, so the extra approval step is waived - but a
// // //     // written reason is still needed when risk flags were present.
// // //     let waivedApproval = false;
// // //     let reasonNeeded = false;
// // //     if (approval && !noCard && ADMIN_ROLES.includes(actor.role)) {
// // //       waivedApproval = true;
// // //       approval = false;
// // //       reasonNeeded = mixed || ambiguous;
// // //     } else if (approval) {
// // //       reasonNeeded = mixed || ambiguous;
// // //     }

// // //     // ---- ID proof note ----
// // //     let idProof = false;
// // //     if (eff.idCheckAbove !== null && totalValue >= eff.idCheckAbove) {
// // //       idProof = true;
// // //       reasons.push(
// // //         `Balances of ₹${eff.idCheckAbove} or more need an ID-proof note (type + last 4 characters).`,
// // //       );
// // //     }
// // //     if (
// // //       noCard &&
// // //       eff.noCardIdCheckAbove !== null &&
// // //       totalValue >= eff.noCardIdCheckAbove
// // //     ) {
// // //       idProof = true;
// // //       reasons.push(
// // //         `Without the old card, balances of ₹${eff.noCardIdCheckAbove} or more need an ID-proof note.`,
// // //       );
// // //     }

// // //     if (typedInput) warnings.push("The old card id was typed, not tapped.");
// // //     if (dormant) warnings.push(`Unused for over ${eff.dormantDays} days.`);
// // //     if (phoneState === "mismatch")
// // //       warnings.push("Phone number differs from the old record.");

// // //     const subject = JSON.stringify({
// // //       keys: payloads.map((p) => p.recordKey).sort(),
// // //       v: [main, bonus, tickets],
// // //       phone: givenPhone,
// // //       actor: actor.userId,
// // //       loc: locationId,
// // //       noCard,
// // //     });

// // //     return {
// // //       payloads,
// // //       recordKeys: payloads.map((p) => p.recordKey),
// // //       main,
// // //       bonus,
// // //       tickets,
// // //       totalValue,
// // //       noCard,
// // //       ambiguous,
// // //       typedInput,
// // //       dormant,
// // //       phoneState,
// // //       givenPhone,
// // //       needs: {
// // //         otp,
// // //         approval,
// // //         idProof,
// // //         reason: reasonNeeded,
// // //         approvalMustBeDifferentPerson: mustBeDifferent,
// // //       },
// // //       reasons,
// // //       warnings,
// // //       waivedApproval,
// // //       subjectHash: sha256Hex(subject),
// // //     };
// // //   }

// // //   // Throws if any old record was already claimed. A claim by THIS actor with
// // //   // the same group is reported separately so a retry can return the original.
// // //   private async findActiveClaims(
// // //     tenantId: string,
// // //     sourceLabel: string,
// // //     keys: string[],
// // //   ) {
// // //     return LegacyMigrationClaim.findAll({
// // //       where: {
// // //         tenantId,
// // //         sourceLabel,
// // //         recordKey: { [Op.in]: keys },
// // //         status: "active",
// // //       },
// // //     });
// // //   }

// // //   private assertLocation(actor: MigrationActor, locationId: string) {
// // //     if (
// // //       actor.role !== "tenant_super_admin" &&
// // //       !actor.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only migrate customers at your own branch",
// // //       );
// // //     }
// // //   }

// // //   private assertNewUid(eff: EffectiveSettings, rfidUid: string | undefined) {
// // //     if (!rfidUid) return;
// // //     const uid = normalizeUid(rfidUid);
// // //     if (eff.oldUidRe && eff.oldUidRe.test(uid)) {
// // //       throw new BadRequestError(
// // //         "That is an OLD-system card id. Tap a new GameOn card instead.",
// // //       );
// // //     }
// // //     if (eff.newUidRe && !eff.newUidRe.test(uid)) {
// // //       throw new BadRequestError(
// // //         "That card id does not look like a GameOn card. Tap a new GameOn card.",
// // //       );
// // //     }
// // //   }

// // //   // ------------------------------------------------------------------
// // //   // Preview (never claims anything)
// // //   // ------------------------------------------------------------------
// // //   async preview(actor: MigrationActor, dto: LegacyPreviewDTO) {
// // //     const eff = await this.getEffective(actor.tenantId);
// // //     if (eff.mode === "off") {
// // //       throw new BadRequestError(
// // //         "Legacy migration checks are switched off for this company",
// // //       );
// // //     }
// // //     this.assertLocation(actor, dto.locationId);
// // //     this.assertNewUid(eff, dto.rfidUid);
// // //     const payloads = this.verifyAll(eff, dto.codes);
// // //     const analysis = this.analyze(
// // //       eff,
// // //       actor,
// // //       dto.locationId,
// // //       payloads,
// // //       dto.phone,
// // //     );

// // //     const claims = await this.findActiveClaims(
// // //       actor.tenantId,
// // //       eff.sourceLabel,
// // //       analysis.recordKeys,
// // //     );
// // //     if (claims.length) {
// // //       const first = claims[0];
// // //       throw new ConflictError(
// // //         `This old card was already migrated on ${first.claimedAt.toISOString().slice(0, 10)}. It cannot be migrated again.`,
// // //       );
// // //     }

// // //     let otpVerified = false;
// // //     if (dto.otpChallengeId && analysis.givenPhone) {
// // //       otpVerified = !!(await this.loadUsableOtp(
// // //         actor,
// // //         dto.otpChallengeId,
// // //         analysis.givenPhone,
// // //         dto.locationId,
// // //         false,
// // //       ));
// // //     }
// // //     // Amounts are shown at once when the customer brought the card. For a
// // //     // no-card migration they appear only AFTER the OTP proves the phone, so
// // //     // a manager cannot window-shop balances.
// // //     const reveal = !analysis.noCard || otpVerified;

// // //     await this.audit(
// // //       actor,
// // //       "code_verified",
// // //       `Verified ${payloads.length} legacy code(s)`,
// // //       {
// // //         jtis: payloads.map((p) => p.jti),
// // //         noCard: analysis.noCard,
// // //       },
// // //       dto.locationId,
// // //     );

// // //     return {
// // //       valid: true,
// // //       cardCount: payloads.length,
// // //       cards: payloads.map((p) => ({
// // //         name: p.name,
// // //         phoneMasked: maskPhone(p.phoneLast3),
// // //         oldCard: maskRfid(p.oldRfid),
// // //         lastActivity: p.lastActivity,
// // //         ...(reveal ? { main: p.main, bonus: p.bonus, tickets: p.tickets } : {}),
// // //       })),
// // //       totals: reveal
// // //         ? {
// // //             main: analysis.main,
// // //             bonus: analysis.bonus,
// // //             tickets: analysis.tickets,
// // //           }
// // //         : null,
// // //       amountsHidden: !reveal,
// // //       phoneState: analysis.phoneState,
// // //       noCard: analysis.noCard,
// // //       required: {
// // //         otp: analysis.needs.otp,
// // //         otpVerified,
// // //         approval: analysis.needs.approval,
// // //         approvalMustBeDifferentPerson:
// // //           analysis.needs.approvalMustBeDifferentPerson,
// // //         idProof: analysis.needs.idProof,
// // //         reason: analysis.needs.reason,
// // //       },
// // //       reasons: analysis.reasons,
// // //       warnings: analysis.warnings,
// // //       note: "A phone number someone says out loud is not proof. The OTP is.",
// // //     };
// // //   }

// // //   // ------------------------------------------------------------------
// // //   // OTP (own table - never the customer-portal OTP store)
// // //   // ------------------------------------------------------------------
// // //   async sendOtp(actor: MigrationActor, dto: LegacySendOtpDTO) {
// // //     const eff = await this.getEffective(actor.tenantId);
// // //     if (eff.mode === "off") {
// // //       throw new BadRequestError(
// // //         "Legacy migration checks are switched off for this company",
// // //       );
// // //     }
// // //     this.assertLocation(actor, dto.locationId);
// // //     const phone = normalizePhone(dto.phone);
// // //     if (!phone)
// // //       throw new BadRequestError("Enter a valid 10-digit mobile number");

// // //     const now = Date.now();
// // //     const since = (min: number) => new Date(now - min * 60_000);
// // //     const [perPhone10, perPhoneDay, perUserHour] = await Promise.all([
// // //       LegacyMigrationChallenge.count({
// // //         where: {
// // //           tenantId: actor.tenantId,
// // //           purpose: "otp",
// // //           phone,
// // //           createdAt: { [Op.gte]: since(10) },
// // //         },
// // //       }),
// // //       LegacyMigrationChallenge.count({
// // //         where: {
// // //           tenantId: actor.tenantId,
// // //           purpose: "otp",
// // //           phone,
// // //           createdAt: { [Op.gte]: since(1440) },
// // //         },
// // //       }),
// // //       LegacyMigrationChallenge.count({
// // //         where: {
// // //           tenantId: actor.tenantId,
// // //           purpose: "otp",
// // //           actingUserId: actor.userId,
// // //           createdAt: { [Op.gte]: since(60) },
// // //         },
// // //       }),
// // //     ]);
// // //     if (perPhone10 >= 3) {
// // //       throw new ForbiddenError(
// // //         "Too many OTPs were sent to this number. Wait 10 minutes.",
// // //       );
// // //     }
// // //     if (perPhoneDay >= 10 || perUserHour >= 15) {
// // //       throw new ForbiddenError(
// // //         "OTP limit reached. Ask a Store Manager for help.",
// // //       );
// // //     }

// // //     const code = String(crypto.randomInt(100000, 1000000));
// // //     const id = uuidv4();
// // //     await LegacyMigrationChallenge.create({
// // //       id,
// // //       tenantId: actor.tenantId,
// // //       purpose: "otp",
// // //       phone,
// // //       codeHash: sha256Hex(`${id}:${phone}:${code}`),
// // //       attempts: 0,
// // //       subjectHash: null,
// // //       actingUserId: actor.userId,
// // //       approverId: null,
// // //       locationId: dto.locationId,
// // //       ref: null,
// // //       reason: null,
// // //       expiresAt: new Date(now + OTP_TTL_MIN * 60_000),
// // //       verifiedAt: null,
// // //       consumedAt: null,
// // //     } as any);

// // //     let channel: "whatsapp" | "sms" | null = null;
// // //     try {
// // //       await whatsappService.sendOtp(phone, code, eff.otpTemplate);
// // //       channel = "whatsapp";
// // //     } catch (err) {
// // //       // Include the real reason (Meta error text / "not configured") so a failed
// // //       // OTP can be diagnosed from the server log. No secrets are in this message.
// // //       logger.warn("[LegacyMigration] WhatsApp OTP failed", {
// // //         phoneLast3: phone.slice(-3),
// // //         reason: (err as Error)?.message ?? String(err),
// // //       });
// // //       // SMS only if Twilio is actually configured for this deployment.
// // //       if (
// // //         process.env.TWILIO_ACCOUNT_SID &&
// // //         process.env.TWILIO_AUTH_TOKEN &&
// // //         process.env.TWILIO_FROM_NUMBER
// // //       ) {
// // //         try {
// // //           await smsService.sendOtp(phone, code);
// // //           channel = "sms";
// // //         } catch {
// // //           logger.warn("[LegacyMigration] SMS OTP failed", {
// // //             phoneLast3: phone.slice(-3),
// // //           });
// // //         }
// // //       }
// // //     }
// // //     await this.audit(
// // //       actor,
// // //       channel ? "otp_sent" : "otp_send_failed",
// // //       `OTP ${channel ? "sent" : "could not be sent"} to ***${phone.slice(-3)}`,
// // //       {
// // //         challengeId: id,
// // //         channel,
// // //         phoneLast3: phone.slice(-3),
// // //       },
// // //       dto.locationId,
// // //     );

// // //     if (!channel) {
// // //       throw new BadRequestError(
// // //         "The OTP could not be delivered (the number may not be on WhatsApp). Try again, or ask a Store Manager.",
// // //       );
// // //     }
// // //     return { challengeId: id, channel, expiresInSeconds: OTP_TTL_MIN * 60 };
// // //   }

// // //   async verifyOtp(actor: MigrationActor, dto: LegacyVerifyOtpDTO) {
// // //     const ch = await LegacyMigrationChallenge.findOne({
// // //       where: { id: dto.challengeId, tenantId: actor.tenantId, purpose: "otp" },
// // //     });
// // //     if (!ch || ch.actingUserId !== actor.userId) {
// // //       throw new NotFoundError("OTP request not found. Send a new OTP.");
// // //     }
// // //     if (ch.consumedAt)
// // //       throw new ConflictError("This OTP was already used. Send a new one.");
// // //     if (ch.expiresAt.getTime() < Date.now()) {
// // //       throw new BadRequestError("This OTP has expired. Send a new one.");
// // //     }
// // //     if (ch.verifiedAt) return { verified: true };
// // //     if (ch.attempts >= OTP_MAX_ATTEMPTS) {
// // //       throw new ForbiddenError("Too many wrong OTPs. Send a new one.");
// // //     }
// // //     await ch.increment("attempts");
// // //     const expected = sha256Hex(`${ch.id}:${ch.phone}:${dto.code}`);
// // //     if (!ch.codeHash || !safeEqualHex(expected, ch.codeHash)) {
// // //       const left = OTP_MAX_ATTEMPTS - (ch.attempts + 1);
// // //       await this.audit(
// // //         actor,
// // //         "otp_wrong",
// // //         "Wrong migration OTP entered",
// // //         { challengeId: ch.id },
// // //         ch.locationId,
// // //       );
// // //       throw new BadRequestError(
// // //         left > 0
// // //           ? `Wrong OTP. ${left} attempt(s) left.`
// // //           : "Wrong OTP. Send a new one.",
// // //       );
// // //     }
// // //     await ch.update({ verifiedAt: new Date() });
// // //     await this.audit(
// // //       actor,
// // //       "otp_verified",
// // //       "Migration OTP verified",
// // //       { challengeId: ch.id },
// // //       ch.locationId,
// // //     );
// // //     return { verified: true };
// // //   }

// // //   // Loads an OTP challenge that is verified, unused, and bound to this exact
// // //   // user + phone + branch. Returns null (preview) or throws (execute).
// // //   private async loadUsableOtp(
// // //     actor: MigrationActor,
// // //     challengeId: string,
// // //     phone: string,
// // //     locationId: string,
// // //     strict: boolean,
// // //   ) {
// // //     const fail = (msg: string) => {
// // //       if (strict) throw new ForbiddenError(msg);
// // //       return null;
// // //     };
// // //     const ch = await LegacyMigrationChallenge.findOne({
// // //       where: { id: challengeId, tenantId: actor.tenantId, purpose: "otp" },
// // //     });
// // //     if (!ch) return fail("OTP not found. Send and verify an OTP first.");
// // //     if (ch.actingUserId !== actor.userId)
// // //       return fail("This OTP was requested by someone else.");
// // //     if (ch.phone !== phone)
// // //       return fail("This OTP was sent to a different phone number.");
// // //     if (ch.locationId !== locationId)
// // //       return fail("This OTP was requested at a different branch.");
// // //     if (!ch.verifiedAt)
// // //       return fail("Enter the OTP the customer received first.");
// // //     if (ch.consumedAt)
// // //       return fail("This OTP was already used. Send a new one.");
// // //     if (
// // //       ch.verifiedAt.getTime() <
// // //       Date.now() - OTP_VERIFIED_WINDOW_MIN * 60_000
// // //     ) {
// // //       return fail("This OTP check has expired. Send a new OTP.");
// // //     }
// // //     return ch;
// // //   }

// // //   // ------------------------------------------------------------------
// // //   // Second-person approval (own username + password, checked here)
// // //   // ------------------------------------------------------------------
// // //   async createApproval(actor: MigrationActor, dto: LegacyApprovalDTO) {
// // //     const eff = await this.getEffective(actor.tenantId);
// // //     if (eff.mode === "off") {
// // //       throw new BadRequestError(
// // //         "Legacy migration checks are switched off for this company",
// // //       );
// // //     }
// // //     this.assertLocation(actor, dto.locationId);
// // //     const payloads = this.verifyAll(eff, dto.codes);
// // //     const analysis = this.analyze(
// // //       eff,
// // //       actor,
// // //       dto.locationId,
// // //       payloads,
// // //       dto.phone,
// // //     );
// // //     if (!analysis.needs.approval) {
// // //       throw new BadRequestError("No approval is needed for this migration");
// // //     }
// // //     if (analysis.needs.reason && !dto.reason) {
// // //       throw new BadRequestError(
// // //         "Write the reason for this approval (at least 10 characters)",
// // //       );
// // //     }

// // //     // Lock-out: too many wrong passwords from this cashier or for this name.
// // //     const since = new Date(Date.now() - APPROVAL_FAIL_WINDOW_MIN * 60_000);
// // //     const uname = dto.approverUsername.trim().toLowerCase().slice(0, 140);
// // //     const [byActor, byName] = await Promise.all([
// // //       LegacyMigrationChallenge.count({
// // //         where: {
// // //           tenantId: actor.tenantId,
// // //           purpose: "approval_fail",
// // //           actingUserId: actor.userId,
// // //           createdAt: { [Op.gte]: since },
// // //         },
// // //       }),
// // //       LegacyMigrationChallenge.count({
// // //         where: {
// // //           tenantId: actor.tenantId,
// // //           purpose: "approval_fail",
// // //           ref: uname,
// // //           createdAt: { [Op.gte]: since },
// // //         },
// // //       }),
// // //     ]);
// // //     if (byActor >= APPROVAL_MAX_FAILS || byName >= APPROVAL_MAX_FAILS) {
// // //       throw new ForbiddenError(
// // //         "Too many wrong approval attempts. Wait 15 minutes.",
// // //       );
// // //     }

// // //     const recordFail = async (why: string) => {
// // //       await LegacyMigrationChallenge.create({
// // //         id: uuidv4(),
// // //         tenantId: actor.tenantId,
// // //         purpose: "approval_fail",
// // //         phone: null,
// // //         codeHash: null,
// // //         attempts: 0,
// // //         subjectHash: null,
// // //         actingUserId: actor.userId,
// // //         approverId: null,
// // //         locationId: dto.locationId,
// // //         ref: uname,
// // //         reason: why.slice(0, 200),
// // //         expiresAt: new Date(Date.now() + APPROVAL_FAIL_WINDOW_MIN * 60_000),
// // //         verifiedAt: null,
// // //         consumedAt: null,
// // //       } as any);
// // //       await this.audit(
// // //         actor,
// // //         "approval_failed",
// // //         "Migration approval failed",
// // //         { why },
// // //         dto.locationId,
// // //       );
// // //     };

// // //     const approver = await userRepository.findByUsernameWithRole(
// // //       dto.approverUsername.trim(),
// // //     );
// // //     const generic =
// // //       "Approver username or password is wrong, or they are not allowed to approve here.";
// // //     if (
// // //       !approver ||
// // //       !approver.isActive ||
// // //       approver.tenantId !== actor.tenantId
// // //     ) {
// // //       await recordFail("unknown_or_inactive");
// // //       throw new ForbiddenError(generic);
// // //     }
// // //     if (!bcrypt.compareSync(dto.approverPassword, approver.passwordHash)) {
// // //       await recordFail("bad_password");
// // //       throw new ForbiddenError(generic);
// // //     }
// // //     const roleName: string | undefined = (approver as any).Role?.name;
// // //     if (!roleName || !ADMIN_ROLES.includes(roleName)) {
// // //       await recordFail("role_not_allowed");
// // //       throw new ForbiddenError(generic);
// // //     }
// // //     if (roleName === "location_admin") {
// // //       const locs = await userRepository.getLocationIds(approver.id);
// // //       if (!locs.includes(dto.locationId)) {
// // //         await recordFail("no_branch_access");
// // //         throw new ForbiddenError(generic);
// // //       }
// // //     }
// // //     if (approver.id === actor.userId) {
// // //       await recordFail("self_approval");
// // //       throw new ForbiddenError(
// // //         "You cannot approve your own migration. Ask a different Store Manager.",
// // //       );
// // //     }

// // //     const id = uuidv4();
// // //     await LegacyMigrationChallenge.create({
// // //       id,
// // //       tenantId: actor.tenantId,
// // //       purpose: "approval",
// // //       phone: analysis.givenPhone,
// // //       codeHash: null,
// // //       attempts: 0,
// // //       subjectHash: analysis.subjectHash,
// // //       actingUserId: actor.userId,
// // //       approverId: approver.id,
// // //       locationId: dto.locationId,
// // //       ref: null,
// // //       reason: dto.reason ?? null,
// // //       expiresAt: new Date(Date.now() + APPROVAL_TTL_MIN * 60_000),
// // //       verifiedAt: new Date(),
// // //       consumedAt: null,
// // //     } as any);
// // //     await this.audit(
// // //       actor,
// // //       "approval_granted",
// // //       "Migration approved by a second person",
// // //       {
// // //         challengeId: id,
// // //         approverId: approver.id,
// // //         jtis: payloads.map((p) => p.jti),
// // //       },
// // //       dto.locationId,
// // //     );
// // //     return {
// // //       approvalChallengeId: id,
// // //       approverName: approver.name,
// // //       expiresInSeconds: APPROVAL_TTL_MIN * 60,
// // //     };
// // //   }

// // //   private async loadUsableApproval(
// // //     actor: MigrationActor,
// // //     id: string,
// // //     subjectHash: string,
// // //     locationId: string,
// // //   ) {
// // //     const ch = await LegacyMigrationChallenge.findOne({
// // //       where: { id, tenantId: actor.tenantId, purpose: "approval" },
// // //     });
// // //     if (!ch || ch.actingUserId !== actor.userId)
// // //       throw new ForbiddenError(
// // //         "Approval not found. Ask the manager to approve again.",
// // //       );
// // //     if (ch.consumedAt)
// // //       throw new ForbiddenError("This approval was already used.");
// // //     if (ch.expiresAt.getTime() < Date.now())
// // //       throw new ForbiddenError(
// // //         "This approval expired. Ask the manager to approve again.",
// // //       );
// // //     if (ch.locationId !== locationId)
// // //       throw new ForbiddenError(
// // //         "This approval was given at a different branch.",
// // //       );
// // //     if (ch.subjectHash !== subjectHash) {
// // //       throw new ForbiddenError(
// // //         "The cards, amount or phone changed after approval. Ask the manager to approve again.",
// // //       );
// // //     }
// // //     return ch;
// // //   }

// // //   // ------------------------------------------------------------------
// // //   // The gate used by CardService.migrateLegacyCustomer
// // //   // ------------------------------------------------------------------
// // //   async gate(
// // //     actor: MigrationActor,
// // //     data: {
// // //       locationId: string;
// // //       phone: string;
// // //       rfidUid: string;
// // //       legacyMainBalance?: number;
// // //       legacyBonusBalance?: number;
// // //       legacyTicketBalance?: number;
// // //       migrationCodes?: string[];
// // //       otpChallengeId?: string;
// // //       approvalChallengeId?: string;
// // //       idProof?: IdProof;
// // //       reason?: string;
// // //     },
// // //   ): Promise<GateResult> {
// // //     const eff = await this.getEffective(actor.tenantId);
// // //     if (eff.mode === "off") return { kind: "typed" };

// // //     const codes = data.migrationCodes ?? [];

// // //     if (eff.mode === "shadow") {
// // //       // Accept the typed body exactly as today; only LOG what would differ.
// // //       try {
// // //         const typedTotal =
// // //           (data.legacyMainBalance ?? 0) + (data.legacyBonusBalance ?? 0);
// // //         if (codes.length === 0) {
// // //           await this.audit(
// // //             actor,
// // //             "shadow_no_code",
// // //             "Shadow: typed migration without a code",
// // //             {
// // //               typedMain: data.legacyMainBalance ?? 0,
// // //               typedBonus: data.legacyBonusBalance ?? 0,
// // //               typedTickets: data.legacyTicketBalance ?? 0,
// // //             },
// // //             data.locationId,
// // //           );
// // //         } else {
// // //           const payloads = this.verifyAll(eff, codes);
// // //           const a = this.analyze(
// // //             eff,
// // //             actor,
// // //             data.locationId,
// // //             payloads,
// // //             data.phone,
// // //           );
// // //           const claims = await this.findActiveClaims(
// // //             actor.tenantId,
// // //             eff.sourceLabel,
// // //             a.recordKeys,
// // //           );
// // //           await this.audit(
// // //             actor,
// // //             "shadow_compare",
// // //             "Shadow: typed vs signed amounts",
// // //             {
// // //               typedTotal,
// // //               signedTotal: a.totalValue,
// // //               mismatch:
// // //                 typedTotal !== a.totalValue ||
// // //                 (data.legacyTicketBalance ?? 0) !== a.tickets,
// // //               alreadyClaimed: claims.length > 0,
// // //               phoneState: a.phoneState,
// // //               wouldNeed: a.needs,
// // //             },
// // //             data.locationId,
// // //           );
// // //         }
// // //       } catch (err) {
// // //         await this.audit(
// // //           actor,
// // //           "shadow_error",
// // //           "Shadow: code could not be verified",
// // //           {
// // //             error: (err as Error).message?.slice(0, 200),
// // //           },
// // //           data.locationId,
// // //         );
// // //       }
// // //       return { kind: "typed" };
// // //     }

// // //     // ---------------------------- enforce ----------------------------
// // //     if (codes.length === 0) {
// // //       await this.audit(
// // //         actor,
// // //         "rejected_no_code",
// // //         "Rejected: migration without a code",
// // //         {},
// // //         data.locationId,
// // //       );
// // //       throw new BadRequestError(
// // //         "Balances now come from the old card. Tap the old card in the lookup app and press 'Send to GameOn'.",
// // //       );
// // //     }
// // //     if (
// // //       (data.legacyMainBalance ?? 0) > 0 ||
// // //       (data.legacyBonusBalance ?? 0) > 0 ||
// // //       (data.legacyTicketBalance ?? 0) > 0
// // //     ) {
// // //       await this.audit(
// // //         actor,
// // //         "rejected_typed_balance",
// // //         "Rejected: balances were typed",
// // //         {},
// // //         data.locationId,
// // //       );
// // //       throw new BadRequestError(
// // //         "Balances cannot be typed. They come from the signed old-card code.",
// // //       );
// // //     }
// // //     this.assertNewUid(eff, data.rfidUid);

// // //     const payloads = this.verifyAll(eff, codes);
// // //     const a = this.analyze(eff, actor, data.locationId, payloads, data.phone);
// // //     if (!a.givenPhone)
// // //       throw new BadRequestError("Enter a valid 10-digit phone number");

// // //     // Retry of the very same request? Return the original instead of failing.
// // //     const claims = await this.findActiveClaims(
// // //       actor.tenantId,
// // //       eff.sourceLabel,
// // //       a.recordKeys,
// // //     );
// // //     if (claims.length > 0) {
// // //       const sameGroup =
// // //         claims.length === a.recordKeys.length &&
// // //         new Set(claims.map((c) => c.groupId)).size === 1 &&
// // //         claims.every((c) => c.claimedBy === actor.userId);
// // //       if (sameGroup) {
// // //         const c = claims[0];
// // //         if (c.customerId && c.cardId) {
// // //           return {
// // //             kind: "replay",
// // //             customerId: c.customerId,
// // //             cardId: c.cardId,
// // //             walletTransactionId: c.walletTransactionId,
// // //           };
// // //         }
// // //       }
// // //       await this.audit(
// // //         actor,
// // //         "rejected_already_claimed",
// // //         "Rejected: old card already migrated",
// // //         {
// // //           jtis: payloads.map((p) => p.jti),
// // //         },
// // //         data.locationId,
// // //       );
// // //       throw new ConflictError(
// // //         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
// // //       );
// // //     }

// // //     // ---- required checks ----
// // //     let otpCh: LegacyMigrationChallenge | null = null;
// // //     if (a.needs.otp) {
// // //       if (!data.otpChallengeId) {
// // //         throw new ForbiddenError(
// // //           `An OTP to the customer's phone is required. ${a.reasons[0] ?? ""}`.trim(),
// // //         );
// // //       }
// // //       otpCh = await this.loadUsableOtp(
// // //         actor,
// // //         data.otpChallengeId,
// // //         a.givenPhone,
// // //         data.locationId,
// // //         true,
// // //       );
// // //     }
// // //     let apprCh: LegacyMigrationChallenge | null = null;
// // //     if (a.needs.approval) {
// // //       if (!data.approvalChallengeId) {
// // //         throw new ForbiddenError(
// // //           `A second person's approval is required. ${a.reasons.find((r) => /approv/i.test(r)) ?? ""}`.trim(),
// // //         );
// // //       }
// // //       apprCh = await this.loadUsableApproval(
// // //         actor,
// // //         data.approvalChallengeId,
// // //         a.subjectHash,
// // //         data.locationId,
// // //       );
// // //     }
// // //     if (a.needs.idProof && !data.idProof) {
// // //       throw new BadRequestError(
// // //         "Enter the ID-proof note (type and last 4 characters).",
// // //       );
// // //     }
// // //     const reason = data.reason ?? apprCh?.reason ?? null;
// // //     if (a.needs.reason && (!reason || reason.length < 10)) {
// // //       throw new BadRequestError("Write the reason (at least 10 characters).");
// // //     }

// // //     const groupId = uuidv4();
// // //     const primaryKey = payloads[0].recordKey;
// // //     const approvedBy =
// // //       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);

// // //     const prepared: PreparedMigration = {
// // //       kind: "verified",
// // //       main: a.main,
// // //       bonus: a.bonus,
// // //       tickets: a.tickets,
// // //       primaryKey,
// // //       groupId,
// // //       persist: async (tx, ids) => {
// // //         await this.persistClaims(tx, actor, {
// // //           kind: "verified",
// // //           payloads,
// // //           groupId,
// // //           locationId: data.locationId,
// // //           ids,
// // //           approvedBy,
// // //           reason,
// // //           a,
// // //           data,
// // //           otpCh,
// // //           apprCh,
// // //         });
// // //       },
// // //       afterCommit: async (ids) => {
// // //         await this.audit(
// // //           actor,
// // //           "claimed",
// // //           `Migrated ${payloads.length} old card(s) (₹${a.totalValue})`,
// // //           {
// // //             groupId,
// // //             jtis: payloads.map((p) => p.jti),
// // //             total: a.totalValue,
// // //             tickets: a.tickets,
// // //             customerId: ids.customerId,
// // //             cardId: ids.cardId,
// // //             noCard: a.noCard,
// // //             phoneState: a.phoneState,
// // //             otp: !!otpCh,
// // //             approvedBy,
// // //             selfWaived: a.waivedApproval,
// // //           },
// // //           ids.locationId,
// // //           ids.customerId,
// // //         );
// // //         await this.velocityFlag(actor, eff, ids.locationId);
// // //       },
// // //     };
// // //     return { kind: "prepared", prepared };
// // //   }

// // //   // ------------------------------------------------------------------
// // //   // Manual override (no record / stale data) - admin roles only
// // //   // ------------------------------------------------------------------
// // //   async prepareManual(
// // //     actor: MigrationActor,
// // //     dto: LegacyManualDTO,
// // //   ): Promise<PreparedMigration> {
// // //     const eff = await this.getEffective(actor.tenantId);
// // //     if (eff.mode === "off") {
// // //       throw new BadRequestError(
// // //         "Turn on legacy migration checks first. While they are off, use the normal migration screen.",
// // //       );
// // //     }
// // //     // A cashier can NEVER do this, whatever the settings say.
// // //     if (
// // //       !ADMIN_ROLES.includes(actor.role) ||
// // //       !eff.manualRoles.includes(actor.role)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "Only a Store Manager or the super admin can do a manual migration",
// // //       );
// // //     }
// // //     this.assertLocation(actor, dto.locationId);
// // //     this.assertNewUid(eff, dto.rfidUid);
// // //     const total = dto.mainBalance + dto.bonusBalance;
// // //     if (total <= 0 && dto.ticketBalance <= 0) {
// // //       throw new BadRequestError("Enter a balance to migrate");
// // //     }
// // //     if (
// // //       actor.role !== "tenant_super_admin" &&
// // //       eff.manualMax !== null &&
// // //       total > eff.manualMax
// // //     ) {
// // //       throw new ForbiddenError(
// // //         `A Store Manager can migrate at most ₹${eff.manualMax} manually. Ask the super admin.`,
// // //       );
// // //     }
// // //     if (
// // //       eff.noCardIdCheckAbove !== null &&
// // //       total >= eff.noCardIdCheckAbove &&
// // //       !dto.idProof
// // //     ) {
// // //       throw new BadRequestError(
// // //         "Enter the ID-proof note (type and last 4 characters).",
// // //       );
// // //     }
// // //     const groupId = uuidv4();
// // //     const key = `manual:${uuidv4()}`;
// // //     return {
// // //       kind: "manual",
// // //       main: dto.mainBalance,
// // //       bonus: dto.bonusBalance,
// // //       tickets: dto.ticketBalance,
// // //       primaryKey: dto.oldReference ? dto.oldReference.slice(0, 100) : key,
// // //       groupId,
// // //       persist: async (tx, ids) => {
// // //         try {
// // //           await LegacyMigrationClaim.create(
// // //             {
// // //               id: uuidv4(),
// // //               tenantId: actor.tenantId,
// // //               locationId: dto.locationId,
// // //               sourceLabel: eff.sourceLabel,
// // //               recordKey: key,
// // //               oldRfid: null,
// // //               jti: null,
// // //               kind: "manual",
// // //               amountMain: dto.mainBalance.toFixed(2),
// // //               amountBonus: dto.bonusBalance.toFixed(2),
// // //               amountTickets: dto.ticketBalance,
// // //               customerId: ids.customerId,
// // //               cardId: ids.cardId,
// // //               walletTransactionId: ids.walletTransactionId,
// // //               groupId,
// // //               claimedBy: actor.userId,
// // //               approvedBy: null,
// // //               reason: dto.reason,
// // //               status: "active",
// // //               meta: {
// // //                 idProof: dto.idProof ?? null,
// // //                 oldReference: dto.oldReference ?? null,
// // //               },
// // //             } as any,
// // //             { transaction: tx },
// // //           );
// // //         } catch (e) {
// // //           throw this.mapUnique(e);
// // //         }
// // //       },
// // //       afterCommit: async (ids) => {
// // //         await this.audit(
// // //           actor,
// // //           "manual_override",
// // //           `Manual migration ₹${total} - ${dto.reason}`.slice(0, 300),
// // //           {
// // //             groupId,
// // //             total,
// // //             tickets: dto.ticketBalance,
// // //             reason: dto.reason,
// // //             customerId: ids.customerId,
// // //             cardId: ids.cardId,
// // //           },
// // //           ids.locationId,
// // //           ids.customerId,
// // //         );
// // //         await this.velocityFlag(actor, eff, ids.locationId);
// // //       },
// // //     };
// // //   }

// // //   // ------------------------------------------------------------------
// // //   // Adding another old card later to an already-migrated customer
// // //   // ------------------------------------------------------------------
// // //   async prepareAdditional(
// // //     actor: MigrationActor,
// // //     card: {
// // //       id: string;
// // //       customerId: string | null;
// // //       issuedLocationId: string | null;
// // //     },
// // //     customerPhone: string,
// // //     dto: {
// // //       codes: string[];
// // //       phone: string;
// // //       otpChallengeId?: string;
// // //       approvalChallengeId?: string;
// // //       idProof?: IdProof;
// // //       reason?: string;
// // //     },
// // //   ): Promise<PreparedMigration & { locationId: string }> {
// // //     const eff = await this.getEffective(actor.tenantId);
// // //     if (eff.mode === "off") {
// // //       throw new BadRequestError(
// // //         "Legacy migration checks are switched off for this company",
// // //       );
// // //     }
// // //     if (!card.customerId || !card.issuedLocationId) {
// // //       throw new BadRequestError("This card has no customer yet");
// // //     }
// // //     const locationId = card.issuedLocationId;
// // //     this.assertLocation(actor, locationId);

// // //     const prior = await LegacyMigrationClaim.count({
// // //       where: {
// // //         tenantId: actor.tenantId,
// // //         customerId: card.customerId,
// // //         status: "active",
// // //       },
// // //     });
// // //     if (prior === 0) {
// // //       throw new BadRequestError(
// // //         "This customer has no migrated old card yet. Use the normal migration screen.",
// // //       );
// // //     }

// // //     const payloads = this.verifyAll(eff, dto.codes);
// // //     const a = this.analyze(eff, actor, locationId, payloads, dto.phone);
// // //     const storedPhone = normalizePhone(customerPhone);
// // //     const phoneDiffers = !storedPhone || storedPhone !== a.givenPhone;
// // //     if (phoneDiffers) {
// // //       a.needs.otp = true;
// // //       a.needs.approval = true;
// // //       a.reasons.push(
// // //         "This phone differs from the number saved on the customer. Confirm with an OTP and a second person's approval.",
// // //       );
// // //       if (ADMIN_ROLES.includes(actor.role) && !a.noCard) {
// // //         a.needs.approval = false;
// // //         a.waivedApproval = true;
// // //       }
// // //     }
// // //     const claims = await this.findActiveClaims(
// // //       actor.tenantId,
// // //       eff.sourceLabel,
// // //       a.recordKeys,
// // //     );
// // //     if (claims.length) {
// // //       throw new ConflictError(
// // //         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
// // //       );
// // //     }

// // //     let otpCh: LegacyMigrationChallenge | null = null;
// // //     if (a.needs.otp) {
// // //       if (!dto.otpChallengeId || !a.givenPhone)
// // //         throw new ForbiddenError("An OTP to the customer's phone is required.");
// // //       otpCh = await this.loadUsableOtp(
// // //         actor,
// // //         dto.otpChallengeId,
// // //         a.givenPhone,
// // //         locationId,
// // //         true,
// // //       );
// // //     }
// // //     let apprCh: LegacyMigrationChallenge | null = null;
// // //     if (a.needs.approval) {
// // //       if (!dto.approvalChallengeId)
// // //         throw new ForbiddenError("A second person's approval is required.");
// // //       apprCh = await this.loadUsableApproval(
// // //         actor,
// // //         dto.approvalChallengeId,
// // //         a.subjectHash,
// // //         locationId,
// // //       );
// // //     }
// // //     if (a.needs.idProof && !dto.idProof) {
// // //       throw new BadRequestError(
// // //         "Enter the ID-proof note (type and last 4 characters).",
// // //       );
// // //     }
// // //     const reason = dto.reason ?? apprCh?.reason ?? null;
// // //     if (a.needs.reason && (!reason || reason.length < 10)) {
// // //       throw new BadRequestError("Write the reason (at least 10 characters).");
// // //     }

// // //     const groupId = uuidv4();
// // //     const approvedBy =
// // //       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);
// // //     return {
// // //       kind: "additional",
// // //       locationId,
// // //       main: a.main,
// // //       bonus: a.bonus,
// // //       tickets: a.tickets,
// // //       primaryKey: payloads[0].recordKey,
// // //       groupId,
// // //       persist: async (tx, ids) => {
// // //         await this.persistClaims(tx, actor, {
// // //           kind: "verified",
// // //           payloads,
// // //           groupId,
// // //           locationId,
// // //           ids,
// // //           approvedBy,
// // //           reason,
// // //           a,
// // //           data: { idProof: dto.idProof },
// // //           otpCh,
// // //           apprCh,
// // //           additional: true,
// // //         });
// // //       },
// // //       afterCommit: async (ids) => {
// // //         await this.audit(
// // //           actor,
// // //           "claimed_additional",
// // //           `Added ${payloads.length} more old card(s) (₹${a.totalValue})`,
// // //           {
// // //             groupId,
// // //             jtis: payloads.map((p) => p.jti),
// // //             total: a.totalValue,
// // //             customerId: ids.customerId,
// // //             cardId: ids.cardId,
// // //             noCard: a.noCard,
// // //           },
// // //           ids.locationId,
// // //           ids.customerId,
// // //         );
// // //         await this.velocityFlag(actor, eff, ids.locationId);
// // //       },
// // //     };
// // //   }

// // //   // ------------------------------------------------------------------
// // //   // Shared persistence (inside the caller's DB transaction)
// // //   // ------------------------------------------------------------------
// // //   private mapUnique(e: unknown): Error {
// // //     if (e instanceof UniqueConstraintError) {
// // //       return new ConflictError(
// // //         "This old card was just migrated by someone else. It cannot be migrated twice.",
// // //       );
// // //     }
// // //     return e as Error;
// // //   }

// // //   private async persistClaims(
// // //     tx: Transaction,
// // //     actor: MigrationActor,
// // //     p: {
// // //       kind: "verified";
// // //       payloads: LegacyCodePayload[];
// // //       groupId: string;
// // //       locationId: string;
// // //       ids: { customerId: string; cardId: string; walletTransactionId: string };
// // //       approvedBy: string | null;
// // //       reason: string | null;
// // //       a: Analysis;
// // //       data: { idProof?: IdProof; rfidUid?: string };
// // //       otpCh: LegacyMigrationChallenge | null;
// // //       apprCh: LegacyMigrationChallenge | null;
// // //       additional?: boolean;
// // //     },
// // //   ) {
// // //     const eff = await this.getEffective(actor.tenantId);
// // //     for (const pl of p.payloads) {
// // //       try {
// // //         await LegacyMigrationClaim.create(
// // //           {
// // //             id: uuidv4(),
// // //             tenantId: actor.tenantId,
// // //             locationId: p.locationId,
// // //             sourceLabel: eff.sourceLabel,
// // //             recordKey: pl.recordKey,
// // //             oldRfid: normalizeUid(pl.oldRfid).slice(0, 50),
// // //             jti: pl.jti,
// // //             kind: "verified",
// // //             amountMain: pl.main.toFixed(2),
// // //             amountBonus: pl.bonus.toFixed(2),
// // //             amountTickets: pl.tickets,
// // //             customerId: p.ids.customerId,
// // //             cardId: p.ids.cardId,
// // //             walletTransactionId: p.ids.walletTransactionId,
// // //             groupId: p.groupId,
// // //             claimedBy: actor.userId,
// // //             approvedBy: p.approvedBy,
// // //             reason: p.reason,
// // //             status: "active",
// // //             meta: {
// // //               inputSource: pl.inputSource ?? null,
// // //               issuedBy: pl.issuedBy ?? null,
// // //               flags: pl.flags,
// // //               noCard: p.a.noCard,
// // //               phoneState: p.a.phoneState,
// // //               dormant: p.a.dormant,
// // //               otpChallengeId: p.otpCh?.id ?? null,
// // //               approvalChallengeId: p.apprCh?.id ?? null,
// // //               selfWaivedApproval: p.a.waivedApproval,
// // //               idProof: p.data.idProof ?? null,
// // //               additional: !!p.additional,
// // //               cardCount: p.payloads.length,
// // //             },
// // //           } as any,
// // //           { transaction: tx },
// // //         );
// // //       } catch (e) {
// // //         throw this.mapUnique(e);
// // //       }
// // //     }
// // //     // Each OTP / approval can be used exactly once. The conditional UPDATE
// // //     // inside the transaction also stops two requests racing on one challenge.
// // //     for (const ch of [p.otpCh, p.apprCh]) {
// // //       if (!ch) continue;
// // //       const [count] = await LegacyMigrationChallenge.update(
// // //         { consumedAt: new Date() },
// // //         { where: { id: ch.id, consumedAt: null } as any, transaction: tx },
// // //       );
// // //       if (count !== 1) {
// // //         throw new ConflictError(
// // //           "This OTP or approval was already used. Start again.",
// // //         );
// // //       }
// // //     }
// // //   }

// // //   // Flags, never blocks: many migrations by one person in a short time.
// // //   private async velocityFlag(
// // //     actor: MigrationActor,
// // //     eff: EffectiveSettings,
// // //     locationId: string,
// // //   ) {
// // //     try {
// // //       const hour = await LegacyMigrationClaim.count({
// // //         where: {
// // //           tenantId: actor.tenantId,
// // //           claimedBy: actor.userId,
// // //           claimedAt: { [Op.gte]: new Date(Date.now() - 3_600_000) },
// // //         },
// // //       });
// // //       const day = await LegacyMigrationClaim.count({
// // //         where: {
// // //           tenantId: actor.tenantId,
// // //           claimedBy: actor.userId,
// // //           claimedAt: { [Op.gte]: new Date(Date.now() - 86_400_000) },
// // //         },
// // //       });
// // //       if (hour > eff.velocityHour || day > eff.velocityDay) {
// // //         logger.warn("[LegacyMigration] velocity flag", {
// // //           userId: actor.userId,
// // //           hour,
// // //           day,
// // //         });
// // //         await this.audit(
// // //           actor,
// // //           "velocity_flag",
// // //           `Many migrations by one user (${hour}/hr, ${day}/day)`,
// // //           {
// // //             hour,
// // //             day,
// // //             limitHour: eff.velocityHour,
// // //             limitDay: eff.velocityDay,
// // //           },
// // //           locationId,
// // //         );
// // //       }
// // //     } catch {
// // //       /* flags are best-effort */
// // //     }
// // //   }

// // //   private async audit(
// // //     actor: MigrationActor,
// // //     event: string,
// // //     summary: string,
// // //     meta: Record<string, unknown>,
// // //     locationId?: string | null,
// // //     action: "create" | "settings_change" | string = "create",
// // //     entityId?: string | null,
// // //   ) {
// // //     // audit_logs.action is a DB ENUM we must not alter, so the real event name
// // //     // goes in meta.event with entityType "legacy_migration".
// // //     const enumAction =
// // //       action === "settings_change" ? "settings_change" : "create";
// // //     await auditLogService.log({
// // //       tenantId: actor.tenantId,
// // //       locationId: locationId ?? null,
// // //       actorId: actor.userId,
// // //       actorRole: actor.role,
// // //       action: enumAction,
// // //       entityType: "legacy_migration",
// // //       entityId: entityId ?? null,
// // //       summary: summary.slice(0, 300),
// // //       meta: { event, ...meta },
// // //     });
// // //   }

// // //   // Used by the card service for "tenant exists" style sanity checks.
// // //   async tenantExists(tenantId: string) {
// // //     return !!(await Tenant.findByPk(tenantId));
// // //   }
// // // }

// // // export default new LegacyMigrationService();

// // // services/legacyMigration.service.ts
// // //
// // // Secure legacy-card migration. The cashier never types a balance: it comes
// // // from a SIGNED code issued by the legacy lookup app when the OLD card is
// // // tapped (or, for a customer who did not bring the card, when a Store Manager
// // // finds the record by the exact phone number). This service verifies those
// // // codes and decides which extra checks the migration needs:
// // //
// // //   card in hand, phone matches  -> migrate instantly, any amount, no OTP
// // //   card in hand, new/junk phone -> OTP to the phone being recorded
// // //   NO card ("noCard" code)      -> OTP always, + approval / ID note by amount
// // //   two cards, different phones  -> OTP + a Store Manager approval with reason
// // //
// // // IMPORTANT (also said in the UI): a phone number that someone merely SAYS is
// // // not proof. It is only compared with the hash inside the signed code, and the
// // // OTP proves the person holds that phone.
// // //
// // // With mode "off" (the default, and when no settings row exists) nothing in
// // // this file changes the existing migration behaviour.
// // import { isBranchScopedAdmin } from "../constants/roles.registry";
// // import crypto from "crypto";
// // import bcrypt from "bcryptjs";
// // import { Op, Transaction, UniqueConstraintError } from "sequelize";
// // import { v4 as uuidv4 } from "uuid";
// // import LegacyMigrationSettings, {
// //   LegacyMigrationMode,
// // } from "../db/models/legacyMigrationSettings";
// // import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// // import LegacyMigrationChallenge from "../db/models/legacyMigrationChallenge";
// // import Tenant from "../db/models/tenant";
// // import { userRepository } from "../repositories/user.repository";
// // import whatsappService from "./whatsapp.service";
// // import smsService from "./sms.service";
// // import auditLogService from "./auditLog.service";
// // import logger from "../config/logger.config";
// // import { encryptSecret, decryptSecret } from "../utils/crypto.util";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   LegacyCodePayload,
// //   verifyLegacyCode,
// //   codeFailureMessage,
// //   cleanCodeInput,
// //   normalizePhone,
// //   phoneHash,
// //   safeEqualHex,
// //   maskPhone,
// //   maskRfid,
// //   logFingerprint,
// //   sha256Hex,
// //   safeRegex,
// //   normalizeUid,
// // } from "../utils/legacyMigrationCode.util";
// // import {
// //   LegacyApprovalDTO,
// //   LegacyManualDTO,
// //   LegacyPreviewDTO,
// //   LegacySendOtpDTO,
// //   LegacySettingsDTO,
// //   LegacyVerifyOtpDTO,
// // } from "../dto/legacyMigration.dto";

// // export interface MigrationActor {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // export interface EffectiveSettings {
// //   mode: LegacyMigrationMode;
// //   secret: string | null;
// //   sourceLabel: string;
// //   codeTtlMin: number;
// //   maxCards: number;
// //   requirePhoneMatch: boolean;
// //   oldUidRe: RegExp | null;
// //   newUidRe: RegExp | null;
// //   otpAbove: number | null;
// //   approvalAbove: number | null;
// //   idCheckAbove: number | null;
// //   noCardApprovalAbove: number | null;
// //   noCardIdCheckAbove: number | null;
// //   dormantDays: number;
// //   dormantAbove: number | null;
// //   manualMax: number | null;
// //   manualRoles: string[];
// //   otpTemplate: string | null;
// //   velocityHour: number;
// //   velocityDay: number;
// // }

// // export interface IdProof {
// //   type: string;
// //   last4: string;
// // }

// // export interface PreparedMigration {
// //   kind: "verified" | "manual" | "additional";
// //   main: number;
// //   bonus: number;
// //   tickets: number;
// //   // Stored in Customer.legacyGuid (STRING(100)) - the primary record key.
// //   primaryKey: string;
// //   groupId: string;
// //   // Runs INSIDE the migration transaction, after customer/card/wallet rows
// //   // exist. Writes the claim rows and consumes the OTP / approval challenges.
// //   persist: (
// //     tx: Transaction,
// //     ids: { customerId: string; cardId: string; walletTransactionId: string },
// //   ) => Promise<void>;
// //   // Runs after commit. Audit + velocity flags. Never throws.
// //   afterCommit: (ids: {
// //     customerId: string;
// //     cardId: string;
// //     locationId: string;
// //   }) => Promise<void>;
// // }

// // export type GateResult =
// //   | { kind: "typed" }
// //   | {
// //       kind: "replay";
// //       customerId: string;
// //       cardId: string;
// //       walletTransactionId: string | null;
// //     }
// //   | { kind: "prepared"; prepared: PreparedMigration };

// // interface Analysis {
// //   payloads: LegacyCodePayload[];
// //   recordKeys: string[];
// //   main: number;
// //   bonus: number;
// //   tickets: number;
// //   totalValue: number; // main + bonus (tickets are tokens, not money)
// //   noCard: boolean;
// //   ambiguous: boolean;
// //   typedInput: boolean;
// //   dormant: boolean;
// //   phoneState: "match" | "mismatch" | "junk" | "mixed" | "unknown";
// //   givenPhone: string | null;
// //   needs: {
// //     otp: boolean;
// //     approval: boolean;
// //     idProof: boolean;
// //     reason: boolean;
// //     approvalMustBeDifferentPerson: boolean;
// //   };
// //   reasons: string[];
// //   warnings: string[];
// //   waivedApproval: boolean;
// //   subjectHash: string;
// // }

// // const OTP_TTL_MIN = 10;
// // const OTP_VERIFIED_WINDOW_MIN = 15;
// // const APPROVAL_TTL_MIN = 10;
// // const OTP_MAX_ATTEMPTS = 5;
// // const APPROVAL_MAX_FAILS = 5;
// // const APPROVAL_FAIL_WINDOW_MIN = 15;

// // const ADMIN_ROLES = ["tenant_super_admin", "location_admin"];

// // const num = (v: unknown): number | null =>
// //   v === null || v === undefined || v === "" ? null : Number(v);

// // class LegacyMigrationService {
// //   // ------------------------------------------------------------------
// //   // Settings
// //   // ------------------------------------------------------------------
// //   async getEffective(tenantId: string): Promise<EffectiveSettings> {
// //     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
// //     let secret: string | null = null;
// //     if (row?.secretEncrypted) {
// //       try {
// //         secret = decryptSecret(row.secretEncrypted);
// //       } catch {
// //         logger.error("[LegacyMigration] could not decrypt the signing secret");
// //       }
// //     }
// //     return {
// //       mode: row?.mode ?? "off",
// //       secret,
// //       sourceLabel: row?.sourceLabel ?? "legacy",
// //       codeTtlMin: row?.codeTtlMin ?? 15,
// //       maxCards: row?.maxCardsPerMigration ?? 5,
// //       requirePhoneMatch: row?.requirePhoneMatch ?? true,
// //       oldUidRe: safeRegex(row?.oldUidPattern),
// //       newUidRe: safeRegex(row?.newUidPattern),
// //       otpAbove: num(row?.otpAboveValue),
// //       approvalAbove: num(row?.approvalAboveValue),
// //       idCheckAbove: num(row?.idCheckAboveValue),
// //       noCardApprovalAbove: row ? num(row.noCardApprovalAbove) : 5000,
// //       noCardIdCheckAbove: row ? num(row.noCardIdCheckAbove) : 10000,
// //       dormantDays: row?.dormantDays ?? 365,
// //       dormantAbove: row ? num(row.dormantAboveValue) : 2000,
// //       manualMax: row ? num(row.manualOverrideMax) : 20000,
// //       manualRoles:
// //         Array.isArray(row?.manualOverrideRoles) &&
// //         row!.manualOverrideRoles!.length
// //           ? row!.manualOverrideRoles!
// //           : ["tenant_super_admin", "location_admin"],
// //       otpTemplate: row?.otpTemplateName ?? null,
// //       velocityHour: row?.velocityPerHour ?? 5,
// //       velocityDay: row?.velocityPerDay ?? 25,
// //     };
// //   }

// //   // Safe for the UI: the secret itself is never returned.
// //   async getSettingsPublic(tenantId: string) {
// //     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
// //     const eff = await this.getEffective(tenantId);
// //     return {
// //       mode: eff.mode,
// //       secretSet: !!row?.secretEncrypted,
// //       sourceLabel: eff.sourceLabel,
// //       codeTtlMin: eff.codeTtlMin,
// //       maxCardsPerMigration: eff.maxCards,
// //       requirePhoneMatch: eff.requirePhoneMatch,
// //       oldUidPattern: row?.oldUidPattern ?? null,
// //       newUidPattern: row?.newUidPattern ?? null,
// //       otpAboveValue: eff.otpAbove,
// //       approvalAboveValue: eff.approvalAbove,
// //       idCheckAboveValue: eff.idCheckAbove,
// //       noCardApprovalAbove: eff.noCardApprovalAbove,
// //       noCardIdCheckAbove: eff.noCardIdCheckAbove,
// //       dormantDays: eff.dormantDays,
// //       dormantAboveValue: eff.dormantAbove,
// //       manualOverrideMax: eff.manualMax,
// //       manualOverrideRoles: eff.manualRoles,
// //       otpTemplateName: eff.otpTemplate,
// //       velocityPerHour: eff.velocityHour,
// //       velocityPerDay: eff.velocityDay,
// //     };
// //   }

// //   async updateSettings(actor: MigrationActor, dto: LegacySettingsDTO) {
// //     if (actor.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only the super admin can change these settings",
// //       );
// //     }
// //     for (const key of ["oldUidPattern", "newUidPattern"] as const) {
// //       const v = dto[key];
// //       if (v && !safeRegex(v)) {
// //         throw new BadRequestError(`${key} is not a valid pattern`);
// //       }
// //     }
// //     const patch: Record<string, unknown> = {};
// //     const changed: string[] = [];
// //     for (const [k, v] of Object.entries(dto)) {
// //       if (v === undefined || k === "secret") continue;
// //       patch[k] = v;
// //       changed.push(k);
// //     }
// //     if (dto.secret) {
// //       patch.secretEncrypted = encryptSecret(dto.secret);
// //       changed.push("secret"); // the NAME only - never the value
// //     }
// //     if (dto.mode && dto.mode !== "off") {
// //       const existing = await LegacyMigrationSettings.findOne({
// //         where: { tenantId: actor.tenantId },
// //       });
// //       if (!dto.secret && !existing?.secretEncrypted) {
// //         throw new BadRequestError(
// //           "Set the signing secret before turning migration checks on",
// //         );
// //       }
// //     }
// //     patch.updatedBy = actor.userId;

// //     const existing = await LegacyMigrationSettings.findOne({
// //       where: { tenantId: actor.tenantId },
// //     });
// //     if (existing) {
// //       await existing.update(patch as any);
// //     } else {
// //       await LegacyMigrationSettings.create({
// //         tenantId: actor.tenantId,
// //         ...(patch as any),
// //       });
// //     }
// //     await this.audit(
// //       actor,
// //       "settings_changed",
// //       "Legacy migration settings changed",
// //       {
// //         changed,
// //         mode: dto.mode ?? undefined,
// //       },
// //       null,
// //       "settings_change",
// //     );
// //     return this.getSettingsPublic(actor.tenantId);
// //   }

// //   // ------------------------------------------------------------------
// //   // Code verification + analysis
// //   // ------------------------------------------------------------------
// //   private verifyAll(
// //     eff: EffectiveSettings,
// //     rawCodes: string[],
// //   ): LegacyCodePayload[] {
// //     if (!eff.secret) {
// //       throw new BadRequestError(
// //         "Legacy migration is not set up (signing secret missing). Ask the super admin.",
// //       );
// //     }
// //     const cleaned = rawCodes.map(cleanCodeInput);
// //     if (cleaned.length === 0)
// //       throw new BadRequestError("Add at least one migration code");
// //     if (cleaned.length > eff.maxCards) {
// //       throw new BadRequestError(
// //         `You can merge at most ${eff.maxCards} old cards in one migration`,
// //       );
// //     }
// //     if (new Set(cleaned).size !== cleaned.length) {
// //       throw new BadRequestError("The same migration code was added twice");
// //     }
// //     const payloads: LegacyCodePayload[] = [];
// //     cleaned.forEach((code, i) => {
// //       const res = verifyLegacyCode(code, eff.secret!);
// //       if (!res.ok) {
// //         logger.warn("[LegacyMigration] code rejected", {
// //           reason: res.reason,
// //           fp: logFingerprint(code),
// //         });
// //         throw new BadRequestError(
// //           `${cleaned.length > 1 ? `Code ${i + 1}: ` : ""}${codeFailureMessage(res.reason)}`,
// //         );
// //       }
// //       const p = res.payload;
// //       if (p.source !== eff.sourceLabel) {
// //         throw new BadRequestError(
// //           "This code is from a different system, not this company's old software",
// //         );
// //       }
// //       // Company-level freshness (can be shorter than the code's own expiry).
// //       const ageSec = Math.floor(Date.now() / 1000) - p.iat;
// //       if (ageSec > eff.codeTtlMin * 60 + 60) {
// //         throw new BadRequestError(codeFailureMessage("expired"));
// //       }
// //       if (eff.oldUidRe && !eff.oldUidRe.test(normalizeUid(p.oldRfid))) {
// //         throw new BadRequestError(
// //           `Card ${maskRfid(p.oldRfid)} does not look like an OLD card id`,
// //         );
// //       }
// //       payloads.push(p);
// //     });
// //     if (new Set(payloads.map((p) => p.jti)).size !== payloads.length) {
// //       throw new BadRequestError("The same migration code was added twice");
// //     }
// //     if (new Set(payloads.map((p) => p.recordKey)).size !== payloads.length) {
// //       throw new BadRequestError(
// //         "Two of these codes are for the same old record",
// //       );
// //     }
// //     return payloads;
// //   }

// //   private parseLegacyDate(s: string | null): Date | null {
// //     if (!s) return null;
// //     const d = new Date(String(s).replace(" ", "T") + "+05:30");
// //     return Number.isNaN(d.getTime()) ? null : d;
// //   }

// //   private analyze(
// //     eff: EffectiveSettings,
// //     actor: MigrationActor,
// //     locationId: string,
// //     payloads: LegacyCodePayload[],
// //     givenPhoneRaw: string | undefined | null,
// //   ): Analysis {
// //     const main = payloads.reduce((a, p) => a + p.main, 0);
// //     const bonus = payloads.reduce((a, p) => a + p.bonus, 0);
// //     const tickets = payloads.reduce((a, p) => a + p.tickets, 0);
// //     const totalValue = main + bonus;
// //     const noCard = payloads.some((p) => p.flags?.noCard === true);
// //     const ambiguous = payloads.some((p) => p.flags?.ambiguous === true);
// //     const typedInput = payloads.some((p) => p.flags?.typedInput === true);

// //     const cutoff = Date.now() - eff.dormantDays * 86_400_000;
// //     const dormant = payloads.some((p) => {
// //       const d = this.parseLegacyDate(p.lastActivity);
// //       return d ? d.getTime() < cutoff : false;
// //     });

// //     const hashes = payloads.map((p) => p.phoneHash);
// //     const junk =
// //       hashes.some((h) => !h) || payloads.some((p) => p.flags?.junkPhone);
// //     const distinct = new Set(hashes.filter((h): h is string => !!h));
// //     const mixed = !junk && distinct.size > 1;
// //     const givenPhone = normalizePhone(givenPhoneRaw ?? "");

// //     let phoneState: Analysis["phoneState"] = "unknown";
// //     if (mixed) phoneState = "mixed";
// //     else if (junk) phoneState = "junk";
// //     else if (givenPhone && eff.secret) {
// //       const only = [...distinct][0];
// //       phoneState = safeEqualHex(phoneHash(eff.secret, givenPhone), only)
// //         ? "match"
// //         : "mismatch";
// //     }

// //     const reasons: string[] = [];
// //     const warnings: string[] = [];

// //     // ---- OTP ----
// //     let otp = false;
// //     if (noCard) {
// //       otp = true;
// //       reasons.push(
// //         "The customer did not bring the old card, so an OTP to their phone is required.",
// //       );
// //     }
// //     if (
// //       eff.requirePhoneMatch &&
// //       (phoneState === "mismatch" ||
// //         phoneState === "junk" ||
// //         phoneState === "mixed")
// //     ) {
// //       otp = true;
// //       reasons.push(
// //         phoneState === "junk"
// //           ? "The old record has no valid phone number, so the new number must be confirmed with an OTP."
// //           : phoneState === "mixed"
// //             ? "The old cards have different phone numbers. Confirm the one number to keep with an OTP."
// //             : "This number is different from the one on the old card. Confirm it with an OTP.",
// //       );
// //     }
// //     if (eff.otpAbove !== null && totalValue >= eff.otpAbove) {
// //       otp = true;
// //       reasons.push(`Balances of ₹${eff.otpAbove} or more need an OTP.`);
// //     }

// //     // ---- approval ----
// //     let approval = false;
// //     let mustBeDifferent = false;
// //     if (mixed) {
// //       approval = true;
// //       reasons.push(
// //         "Old cards with different phone numbers need a Store Manager's approval with a reason.",
// //       );
// //     }
// //     if (ambiguous) {
// //       approval = true;
// //       reasons.push(
// //         "More than one old record shared this card. A Store Manager must approve.",
// //       );
// //     }
// //     if (eff.approvalAbove !== null && totalValue >= eff.approvalAbove) {
// //       approval = true;
// //       reasons.push(
// //         `Balances of ₹${eff.approvalAbove} or more need a Store Manager's approval.`,
// //       );
// //     }
// //     if (noCard) {
// //       mustBeDifferent = true;
// //       if (
// //         eff.noCardApprovalAbove !== null &&
// //         totalValue >= eff.noCardApprovalAbove
// //       ) {
// //         approval = true;
// //         reasons.push(
// //           `Without the old card, balances of ₹${eff.noCardApprovalAbove} or more need a second person's approval.`,
// //         );
// //       }
// //       if (
// //         dormant &&
// //         eff.dormantAbove !== null &&
// //         totalValue >= eff.dormantAbove
// //       ) {
// //         approval = true;
// //         reasons.push(
// //           `This record has been unused for over ${eff.dormantDays} days, so a second person must approve.`,
// //         );
// //       }
// //     }

// //     // Option A: a Store Manager / super admin doing a normal (card in hand)
// //     // migration IS the approver, so the extra approval step is waived - but a
// //     // written reason is still needed when risk flags were present.
// //     let waivedApproval = false;
// //     let reasonNeeded = false;
// //     if (approval && !noCard && ADMIN_ROLES.includes(actor.role)) {
// //       waivedApproval = true;
// //       approval = false;
// //       reasonNeeded = mixed || ambiguous;
// //     } else if (approval) {
// //       reasonNeeded = mixed || ambiguous;
// //     }

// //     // ---- ID proof note ----
// //     let idProof = false;
// //     if (eff.idCheckAbove !== null && totalValue >= eff.idCheckAbove) {
// //       idProof = true;
// //       reasons.push(
// //         `Balances of ₹${eff.idCheckAbove} or more need an ID-proof note (type + last 4 characters).`,
// //       );
// //     }
// //     if (
// //       noCard &&
// //       eff.noCardIdCheckAbove !== null &&
// //       totalValue >= eff.noCardIdCheckAbove
// //     ) {
// //       idProof = true;
// //       reasons.push(
// //         `Without the old card, balances of ₹${eff.noCardIdCheckAbove} or more need an ID-proof note.`,
// //       );
// //     }

// //     if (typedInput) warnings.push("The old card id was typed, not tapped.");
// //     if (dormant) warnings.push(`Unused for over ${eff.dormantDays} days.`);
// //     if (phoneState === "mismatch")
// //       warnings.push("Phone number differs from the old record.");

// //     const subject = JSON.stringify({
// //       keys: payloads.map((p) => p.recordKey).sort(),
// //       v: [main, bonus, tickets],
// //       phone: givenPhone,
// //       actor: actor.userId,
// //       loc: locationId,
// //       noCard,
// //     });

// //     return {
// //       payloads,
// //       recordKeys: payloads.map((p) => p.recordKey),
// //       main,
// //       bonus,
// //       tickets,
// //       totalValue,
// //       noCard,
// //       ambiguous,
// //       typedInput,
// //       dormant,
// //       phoneState,
// //       givenPhone,
// //       needs: {
// //         otp,
// //         approval,
// //         idProof,
// //         reason: reasonNeeded,
// //         approvalMustBeDifferentPerson: mustBeDifferent,
// //       },
// //       reasons,
// //       warnings,
// //       waivedApproval,
// //       subjectHash: sha256Hex(subject),
// //     };
// //   }

// //   // Throws if any old record was already claimed. A claim by THIS actor with
// //   // the same group is reported separately so a retry can return the original.
// //   private async findActiveClaims(
// //     tenantId: string,
// //     sourceLabel: string,
// //     keys: string[],
// //   ) {
// //     return LegacyMigrationClaim.findAll({
// //       where: {
// //         tenantId,
// //         sourceLabel,
// //         recordKey: { [Op.in]: keys },
// //         status: "active",
// //       },
// //     });
// //   }

// //   private assertLocation(actor: MigrationActor, locationId: string) {
// //     if (
// //       actor.role !== "tenant_super_admin" &&
// //       !actor.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only migrate customers at your own branch",
// //       );
// //     }
// //   }

// //   private assertNewUid(eff: EffectiveSettings, rfidUid: string | undefined) {
// //     if (!rfidUid) return;
// //     const uid = normalizeUid(rfidUid);
// //     if (eff.oldUidRe && eff.oldUidRe.test(uid)) {
// //       throw new BadRequestError(
// //         "That is an OLD-system card id. Tap a new GameOn card instead.",
// //       );
// //     }
// //     if (eff.newUidRe && !eff.newUidRe.test(uid)) {
// //       throw new BadRequestError(
// //         "That card id does not look like a GameOn card. Tap a new GameOn card.",
// //       );
// //     }
// //   }

// //   // ------------------------------------------------------------------
// //   // Preview (never claims anything)
// //   // ------------------------------------------------------------------
// //   async preview(actor: MigrationActor, dto: LegacyPreviewDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     this.assertNewUid(eff, dto.rfidUid);
// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const analysis = this.analyze(
// //       eff,
// //       actor,
// //       dto.locationId,
// //       payloads,
// //       dto.phone,
// //     );

// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       analysis.recordKeys,
// //     );
// //     if (claims.length) {
// //       const first = claims[0];
// //       throw new ConflictError(
// //         `This old card was already migrated on ${first.claimedAt.toISOString().slice(0, 10)}. It cannot be migrated again.`,
// //       );
// //     }

// //     let otpVerified = false;
// //     if (dto.otpChallengeId && analysis.givenPhone) {
// //       otpVerified = !!(await this.loadUsableOtp(
// //         actor,
// //         dto.otpChallengeId,
// //         analysis.givenPhone,
// //         dto.locationId,
// //         false,
// //       ));
// //     }
// //     // Amounts are shown at once when the customer brought the card. For a
// //     // no-card migration they appear only AFTER the OTP proves the phone, so
// //     // a manager cannot window-shop balances.
// //     const reveal = !analysis.noCard || otpVerified;

// //     await this.audit(
// //       actor,
// //       "code_verified",
// //       `Verified ${payloads.length} legacy code(s)`,
// //       {
// //         jtis: payloads.map((p) => p.jti),
// //         noCard: analysis.noCard,
// //       },
// //       dto.locationId,
// //     );

// //     return {
// //       valid: true,
// //       cardCount: payloads.length,
// //       cards: payloads.map((p) => ({
// //         name: p.name,
// //         phoneMasked: maskPhone(p.phoneLast3),
// //         oldCard: maskRfid(p.oldRfid),
// //         lastActivity: p.lastActivity,
// //         ...(reveal ? { main: p.main, bonus: p.bonus, tickets: p.tickets } : {}),
// //       })),
// //       totals: reveal
// //         ? {
// //             main: analysis.main,
// //             bonus: analysis.bonus,
// //             tickets: analysis.tickets,
// //           }
// //         : null,
// //       amountsHidden: !reveal,
// //       phoneState: analysis.phoneState,
// //       noCard: analysis.noCard,
// //       required: {
// //         otp: analysis.needs.otp,
// //         otpVerified,
// //         approval: analysis.needs.approval,
// //         approvalMustBeDifferentPerson:
// //           analysis.needs.approvalMustBeDifferentPerson,
// //         idProof: analysis.needs.idProof,
// //         reason: analysis.needs.reason,
// //       },
// //       reasons: analysis.reasons,
// //       warnings: analysis.warnings,
// //       note: "A phone number someone says out loud is not proof. The OTP is.",
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // OTP (own table - never the customer-portal OTP store)
// //   // ------------------------------------------------------------------
// //   async sendOtp(actor: MigrationActor, dto: LegacySendOtpDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     const phone = normalizePhone(dto.phone);
// //     if (!phone)
// //       throw new BadRequestError("Enter a valid 10-digit mobile number");

// //     const now = Date.now();
// //     const since = (min: number) => new Date(now - min * 60_000);
// //     const [perPhone10, perPhoneDay, perUserHour] = await Promise.all([
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           phone,
// //           createdAt: { [Op.gte]: since(10) },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           phone,
// //           createdAt: { [Op.gte]: since(1440) },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           actingUserId: actor.userId,
// //           createdAt: { [Op.gte]: since(60) },
// //         },
// //       }),
// //     ]);
// //     if (perPhone10 >= 3) {
// //       throw new ForbiddenError(
// //         "Too many OTPs were sent to this number. Wait 10 minutes.",
// //       );
// //     }
// //     if (perPhoneDay >= 10 || perUserHour >= 15) {
// //       throw new ForbiddenError(
// //         "OTP limit reached. Ask a Store Manager for help.",
// //       );
// //     }

// //     const code = String(crypto.randomInt(100000, 1000000));
// //     const id = uuidv4();
// //     await LegacyMigrationChallenge.create({
// //       id,
// //       tenantId: actor.tenantId,
// //       purpose: "otp",
// //       phone,
// //       codeHash: sha256Hex(`${id}:${phone}:${code}`),
// //       attempts: 0,
// //       subjectHash: null,
// //       actingUserId: actor.userId,
// //       approverId: null,
// //       locationId: dto.locationId,
// //       ref: null,
// //       reason: null,
// //       expiresAt: new Date(now + OTP_TTL_MIN * 60_000),
// //       verifiedAt: null,
// //       consumedAt: null,
// //     } as any);

// //     let channel: "whatsapp" | "sms" | null = null;
// //     try {
// //       await whatsappService.sendOtp(phone, code, eff.otpTemplate);
// //       channel = "whatsapp";
// //     } catch (err) {
// //       // Include the real reason (Meta error text / "not configured") so a failed
// //       // OTP can be diagnosed from the server log. No secrets are in this message.
// //       logger.warn("[LegacyMigration] WhatsApp OTP failed", {
// //         phoneLast3: phone.slice(-3),
// //         reason: (err as Error)?.message ?? String(err),
// //       });
// //       // SMS only if Twilio is actually configured for this deployment.
// //       if (
// //         process.env.TWILIO_ACCOUNT_SID &&
// //         process.env.TWILIO_AUTH_TOKEN &&
// //         process.env.TWILIO_FROM_NUMBER
// //       ) {
// //         try {
// //           await smsService.sendOtp(phone, code);
// //           channel = "sms";
// //         } catch {
// //           logger.warn("[LegacyMigration] SMS OTP failed", {
// //             phoneLast3: phone.slice(-3),
// //           });
// //         }
// //       }
// //     }
// //     await this.audit(
// //       actor,
// //       channel ? "otp_sent" : "otp_send_failed",
// //       `OTP ${channel ? "sent" : "could not be sent"} to ***${phone.slice(-3)}`,
// //       {
// //         challengeId: id,
// //         channel,
// //         phoneLast3: phone.slice(-3),
// //       },
// //       dto.locationId,
// //     );

// //     if (!channel) {
// //       throw new BadRequestError(
// //         "The OTP could not be delivered (the number may not be on WhatsApp). Try again, or ask a Store Manager.",
// //       );
// //     }
// //     return { challengeId: id, channel, expiresInSeconds: OTP_TTL_MIN * 60 };
// //   }

// //   async verifyOtp(actor: MigrationActor, dto: LegacyVerifyOtpDTO) {
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id: dto.challengeId, tenantId: actor.tenantId, purpose: "otp" },
// //     });
// //     if (!ch || ch.actingUserId !== actor.userId) {
// //       throw new NotFoundError("OTP request not found. Send a new OTP.");
// //     }
// //     if (ch.consumedAt)
// //       throw new ConflictError("This OTP was already used. Send a new one.");
// //     if (ch.expiresAt.getTime() < Date.now()) {
// //       throw new BadRequestError("This OTP has expired. Send a new one.");
// //     }
// //     if (ch.verifiedAt) return { verified: true };
// //     if (ch.attempts >= OTP_MAX_ATTEMPTS) {
// //       throw new ForbiddenError("Too many wrong OTPs. Send a new one.");
// //     }
// //     await ch.increment("attempts");
// //     const expected = sha256Hex(`${ch.id}:${ch.phone}:${dto.code}`);
// //     if (!ch.codeHash || !safeEqualHex(expected, ch.codeHash)) {
// //       const left = OTP_MAX_ATTEMPTS - (ch.attempts + 1);
// //       await this.audit(
// //         actor,
// //         "otp_wrong",
// //         "Wrong migration OTP entered",
// //         { challengeId: ch.id },
// //         ch.locationId,
// //       );
// //       throw new BadRequestError(
// //         left > 0
// //           ? `Wrong OTP. ${left} attempt(s) left.`
// //           : "Wrong OTP. Send a new one.",
// //       );
// //     }
// //     await ch.update({ verifiedAt: new Date() });
// //     await this.audit(
// //       actor,
// //       "otp_verified",
// //       "Migration OTP verified",
// //       { challengeId: ch.id },
// //       ch.locationId,
// //     );
// //     return { verified: true };
// //   }

// //   // Loads an OTP challenge that is verified, unused, and bound to this exact
// //   // user + phone + branch. Returns null (preview) or throws (execute).
// //   private async loadUsableOtp(
// //     actor: MigrationActor,
// //     challengeId: string,
// //     phone: string,
// //     locationId: string,
// //     strict: boolean,
// //   ) {
// //     const fail = (msg: string) => {
// //       if (strict) throw new ForbiddenError(msg);
// //       return null;
// //     };
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id: challengeId, tenantId: actor.tenantId, purpose: "otp" },
// //     });
// //     if (!ch) return fail("OTP not found. Send and verify an OTP first.");
// //     if (ch.actingUserId !== actor.userId)
// //       return fail("This OTP was requested by someone else.");
// //     if (ch.phone !== phone)
// //       return fail("This OTP was sent to a different phone number.");
// //     if (ch.locationId !== locationId)
// //       return fail("This OTP was requested at a different branch.");
// //     if (!ch.verifiedAt)
// //       return fail("Enter the OTP the customer received first.");
// //     if (ch.consumedAt)
// //       return fail("This OTP was already used. Send a new one.");
// //     if (
// //       ch.verifiedAt.getTime() <
// //       Date.now() - OTP_VERIFIED_WINDOW_MIN * 60_000
// //     ) {
// //       return fail("This OTP check has expired. Send a new OTP.");
// //     }
// //     return ch;
// //   }

// //   // ------------------------------------------------------------------
// //   // Second-person approval (own username + password, checked here)
// //   // ------------------------------------------------------------------
// //   async createApproval(actor: MigrationActor, dto: LegacyApprovalDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const analysis = this.analyze(
// //       eff,
// //       actor,
// //       dto.locationId,
// //       payloads,
// //       dto.phone,
// //     );
// //     if (!analysis.needs.approval) {
// //       throw new BadRequestError("No approval is needed for this migration");
// //     }
// //     if (analysis.needs.reason && !dto.reason) {
// //       throw new BadRequestError(
// //         "Write the reason for this approval (at least 10 characters)",
// //       );
// //     }

// //     // Lock-out: too many wrong passwords from this cashier or for this name.
// //     const since = new Date(Date.now() - APPROVAL_FAIL_WINDOW_MIN * 60_000);
// //     const uname = dto.approverUsername.trim().toLowerCase().slice(0, 140);
// //     const [byActor, byName] = await Promise.all([
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "approval_fail",
// //           actingUserId: actor.userId,
// //           createdAt: { [Op.gte]: since },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "approval_fail",
// //           ref: uname,
// //           createdAt: { [Op.gte]: since },
// //         },
// //       }),
// //     ]);
// //     if (byActor >= APPROVAL_MAX_FAILS || byName >= APPROVAL_MAX_FAILS) {
// //       throw new ForbiddenError(
// //         "Too many wrong approval attempts. Wait 15 minutes.",
// //       );
// //     }

// //     const recordFail = async (why: string) => {
// //       await LegacyMigrationChallenge.create({
// //         id: uuidv4(),
// //         tenantId: actor.tenantId,
// //         purpose: "approval_fail",
// //         phone: null,
// //         codeHash: null,
// //         attempts: 0,
// //         subjectHash: null,
// //         actingUserId: actor.userId,
// //         approverId: null,
// //         locationId: dto.locationId,
// //         ref: uname,
// //         reason: why.slice(0, 200),
// //         expiresAt: new Date(Date.now() + APPROVAL_FAIL_WINDOW_MIN * 60_000),
// //         verifiedAt: null,
// //         consumedAt: null,
// //       } as any);
// //       await this.audit(
// //         actor,
// //         "approval_failed",
// //         "Migration approval failed",
// //         { why },
// //         dto.locationId,
// //       );
// //     };

// //     const approver = await userRepository.findByUsernameWithRole(
// //       dto.approverUsername.trim(),
// //     );
// //     const generic =
// //       "Approver username or password is wrong, or they are not allowed to approve here.";
// //     if (
// //       !approver ||
// //       !approver.isActive ||
// //       approver.tenantId !== actor.tenantId
// //     ) {
// //       await recordFail("unknown_or_inactive");
// //       throw new ForbiddenError(generic);
// //     }
// //     if (!bcrypt.compareSync(dto.approverPassword, approver.passwordHash)) {
// //       await recordFail("bad_password");
// //       throw new ForbiddenError(generic);
// //     }
// //     const roleName: string | undefined = (approver as any).Role?.name;
// //     if (!roleName || !ADMIN_ROLES.includes(roleName)) {
// //       await recordFail("role_not_allowed");
// //       throw new ForbiddenError(generic);
// //     }
// //     if (isBranchScopedAdmin(roleName)) {
// //       const locs = await userRepository.getLocationIds(approver.id);
// //       if (!locs.includes(dto.locationId)) {
// //         await recordFail("no_branch_access");
// //         throw new ForbiddenError(generic);
// //       }
// //     }
// //     if (approver.id === actor.userId) {
// //       await recordFail("self_approval");
// //       throw new ForbiddenError(
// //         "You cannot approve your own migration. Ask a different Store Manager.",
// //       );
// //     }

// //     const id = uuidv4();
// //     await LegacyMigrationChallenge.create({
// //       id,
// //       tenantId: actor.tenantId,
// //       purpose: "approval",
// //       phone: analysis.givenPhone,
// //       codeHash: null,
// //       attempts: 0,
// //       subjectHash: analysis.subjectHash,
// //       actingUserId: actor.userId,
// //       approverId: approver.id,
// //       locationId: dto.locationId,
// //       ref: null,
// //       reason: dto.reason ?? null,
// //       expiresAt: new Date(Date.now() + APPROVAL_TTL_MIN * 60_000),
// //       verifiedAt: new Date(),
// //       consumedAt: null,
// //     } as any);
// //     await this.audit(
// //       actor,
// //       "approval_granted",
// //       "Migration approved by a second person",
// //       {
// //         challengeId: id,
// //         approverId: approver.id,
// //         jtis: payloads.map((p) => p.jti),
// //       },
// //       dto.locationId,
// //     );
// //     return {
// //       approvalChallengeId: id,
// //       approverName: approver.name,
// //       expiresInSeconds: APPROVAL_TTL_MIN * 60,
// //     };
// //   }

// //   private async loadUsableApproval(
// //     actor: MigrationActor,
// //     id: string,
// //     subjectHash: string,
// //     locationId: string,
// //   ) {
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id, tenantId: actor.tenantId, purpose: "approval" },
// //     });
// //     if (!ch || ch.actingUserId !== actor.userId)
// //       throw new ForbiddenError(
// //         "Approval not found. Ask the manager to approve again.",
// //       );
// //     if (ch.consumedAt)
// //       throw new ForbiddenError("This approval was already used.");
// //     if (ch.expiresAt.getTime() < Date.now())
// //       throw new ForbiddenError(
// //         "This approval expired. Ask the manager to approve again.",
// //       );
// //     if (ch.locationId !== locationId)
// //       throw new ForbiddenError(
// //         "This approval was given at a different branch.",
// //       );
// //     if (ch.subjectHash !== subjectHash) {
// //       throw new ForbiddenError(
// //         "The cards, amount or phone changed after approval. Ask the manager to approve again.",
// //       );
// //     }
// //     return ch;
// //   }

// //   // ------------------------------------------------------------------
// //   // The gate used by CardService.migrateLegacyCustomer
// //   // ------------------------------------------------------------------
// //   async gate(
// //     actor: MigrationActor,
// //     data: {
// //       locationId: string;
// //       phone: string;
// //       rfidUid: string;
// //       legacyMainBalance?: number;
// //       legacyBonusBalance?: number;
// //       legacyTicketBalance?: number;
// //       migrationCodes?: string[];
// //       otpChallengeId?: string;
// //       approvalChallengeId?: string;
// //       idProof?: IdProof;
// //       reason?: string;
// //     },
// //   ): Promise<GateResult> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") return { kind: "typed" };

// //     const codes = data.migrationCodes ?? [];

// //     if (eff.mode === "shadow") {
// //       // Accept the typed body exactly as today; only LOG what would differ.
// //       try {
// //         const typedTotal =
// //           (data.legacyMainBalance ?? 0) + (data.legacyBonusBalance ?? 0);
// //         if (codes.length === 0) {
// //           await this.audit(
// //             actor,
// //             "shadow_no_code",
// //             "Shadow: typed migration without a code",
// //             {
// //               typedMain: data.legacyMainBalance ?? 0,
// //               typedBonus: data.legacyBonusBalance ?? 0,
// //               typedTickets: data.legacyTicketBalance ?? 0,
// //             },
// //             data.locationId,
// //           );
// //         } else {
// //           const payloads = this.verifyAll(eff, codes);
// //           const a = this.analyze(
// //             eff,
// //             actor,
// //             data.locationId,
// //             payloads,
// //             data.phone,
// //           );
// //           const claims = await this.findActiveClaims(
// //             actor.tenantId,
// //             eff.sourceLabel,
// //             a.recordKeys,
// //           );
// //           await this.audit(
// //             actor,
// //             "shadow_compare",
// //             "Shadow: typed vs signed amounts",
// //             {
// //               typedTotal,
// //               signedTotal: a.totalValue,
// //               mismatch:
// //                 typedTotal !== a.totalValue ||
// //                 (data.legacyTicketBalance ?? 0) !== a.tickets,
// //               alreadyClaimed: claims.length > 0,
// //               phoneState: a.phoneState,
// //               wouldNeed: a.needs,
// //             },
// //             data.locationId,
// //           );
// //         }
// //       } catch (err) {
// //         await this.audit(
// //           actor,
// //           "shadow_error",
// //           "Shadow: code could not be verified",
// //           {
// //             error: (err as Error).message?.slice(0, 200),
// //           },
// //           data.locationId,
// //         );
// //       }
// //       return { kind: "typed" };
// //     }

// //     // ---------------------------- enforce ----------------------------
// //     if (codes.length === 0) {
// //       await this.audit(
// //         actor,
// //         "rejected_no_code",
// //         "Rejected: migration without a code",
// //         {},
// //         data.locationId,
// //       );
// //       throw new BadRequestError(
// //         "Balances now come from the old card. Tap the old card in the lookup app and press 'Send to GameOn'.",
// //       );
// //     }
// //     if (
// //       (data.legacyMainBalance ?? 0) > 0 ||
// //       (data.legacyBonusBalance ?? 0) > 0 ||
// //       (data.legacyTicketBalance ?? 0) > 0
// //     ) {
// //       await this.audit(
// //         actor,
// //         "rejected_typed_balance",
// //         "Rejected: balances were typed",
// //         {},
// //         data.locationId,
// //       );
// //       throw new BadRequestError(
// //         "Balances cannot be typed. They come from the signed old-card code.",
// //       );
// //     }
// //     this.assertNewUid(eff, data.rfidUid);

// //     const payloads = this.verifyAll(eff, codes);
// //     const a = this.analyze(eff, actor, data.locationId, payloads, data.phone);
// //     if (!a.givenPhone)
// //       throw new BadRequestError("Enter a valid 10-digit phone number");

// //     // Retry of the very same request? Return the original instead of failing.
// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       a.recordKeys,
// //     );
// //     if (claims.length > 0) {
// //       const sameGroup =
// //         claims.length === a.recordKeys.length &&
// //         new Set(claims.map((c) => c.groupId)).size === 1 &&
// //         claims.every((c) => c.claimedBy === actor.userId);
// //       if (sameGroup) {
// //         const c = claims[0];
// //         if (c.customerId && c.cardId) {
// //           return {
// //             kind: "replay",
// //             customerId: c.customerId,
// //             cardId: c.cardId,
// //             walletTransactionId: c.walletTransactionId,
// //           };
// //         }
// //       }
// //       await this.audit(
// //         actor,
// //         "rejected_already_claimed",
// //         "Rejected: old card already migrated",
// //         {
// //           jtis: payloads.map((p) => p.jti),
// //         },
// //         data.locationId,
// //       );
// //       throw new ConflictError(
// //         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
// //       );
// //     }

// //     // ---- required checks ----
// //     let otpCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.otp) {
// //       if (!data.otpChallengeId) {
// //         throw new ForbiddenError(
// //           `An OTP to the customer's phone is required. ${a.reasons[0] ?? ""}`.trim(),
// //         );
// //       }
// //       otpCh = await this.loadUsableOtp(
// //         actor,
// //         data.otpChallengeId,
// //         a.givenPhone,
// //         data.locationId,
// //         true,
// //       );
// //     }
// //     let apprCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.approval) {
// //       if (!data.approvalChallengeId) {
// //         throw new ForbiddenError(
// //           `A second person's approval is required. ${a.reasons.find((r) => /approv/i.test(r)) ?? ""}`.trim(),
// //         );
// //       }
// //       apprCh = await this.loadUsableApproval(
// //         actor,
// //         data.approvalChallengeId,
// //         a.subjectHash,
// //         data.locationId,
// //       );
// //     }
// //     if (a.needs.idProof && !data.idProof) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const reason = data.reason ?? apprCh?.reason ?? null;
// //     if (a.needs.reason && (!reason || reason.length < 10)) {
// //       throw new BadRequestError("Write the reason (at least 10 characters).");
// //     }

// //     const groupId = uuidv4();
// //     const primaryKey = payloads[0].recordKey;
// //     const approvedBy =
// //       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);

// //     const prepared: PreparedMigration = {
// //       kind: "verified",
// //       main: a.main,
// //       bonus: a.bonus,
// //       tickets: a.tickets,
// //       primaryKey,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         await this.persistClaims(tx, actor, {
// //           kind: "verified",
// //           payloads,
// //           groupId,
// //           locationId: data.locationId,
// //           ids,
// //           approvedBy,
// //           reason,
// //           a,
// //           data,
// //           otpCh,
// //           apprCh,
// //         });
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "claimed",
// //           `Migrated ${payloads.length} old card(s) (₹${a.totalValue})`,
// //           {
// //             groupId,
// //             jtis: payloads.map((p) => p.jti),
// //             total: a.totalValue,
// //             tickets: a.tickets,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //             noCard: a.noCard,
// //             phoneState: a.phoneState,
// //             otp: !!otpCh,
// //             approvedBy,
// //             selfWaived: a.waivedApproval,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //     return { kind: "prepared", prepared };
// //   }

// //   // ------------------------------------------------------------------
// //   // Manual override (no record / stale data) - admin roles only
// //   // ------------------------------------------------------------------
// //   async prepareManual(
// //     actor: MigrationActor,
// //     dto: LegacyManualDTO,
// //   ): Promise<PreparedMigration> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Turn on legacy migration checks first. While they are off, use the normal migration screen.",
// //       );
// //     }
// //     // A cashier can NEVER do this, whatever the settings say.
// //     if (
// //       !ADMIN_ROLES.includes(actor.role) ||
// //       !eff.manualRoles.includes(actor.role)
// //     ) {
// //       throw new ForbiddenError(
// //         "Only a Store Manager or the super admin can do a manual migration",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     this.assertNewUid(eff, dto.rfidUid);
// //     const total = dto.mainBalance + dto.bonusBalance;
// //     if (total <= 0 && dto.ticketBalance <= 0) {
// //       throw new BadRequestError("Enter a balance to migrate");
// //     }
// //     if (
// //       actor.role !== "tenant_super_admin" &&
// //       eff.manualMax !== null &&
// //       total > eff.manualMax
// //     ) {
// //       throw new ForbiddenError(
// //         `A Store Manager can migrate at most ₹${eff.manualMax} manually. Ask the super admin.`,
// //       );
// //     }
// //     if (
// //       eff.noCardIdCheckAbove !== null &&
// //       total >= eff.noCardIdCheckAbove &&
// //       !dto.idProof
// //     ) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const groupId = uuidv4();
// //     const key = `manual:${uuidv4()}`;
// //     return {
// //       kind: "manual",
// //       main: dto.mainBalance,
// //       bonus: dto.bonusBalance,
// //       tickets: dto.ticketBalance,
// //       primaryKey: dto.oldReference ? dto.oldReference.slice(0, 100) : key,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         try {
// //           await LegacyMigrationClaim.create(
// //             {
// //               id: uuidv4(),
// //               tenantId: actor.tenantId,
// //               locationId: dto.locationId,
// //               sourceLabel: eff.sourceLabel,
// //               recordKey: key,
// //               oldRfid: null,
// //               jti: null,
// //               kind: "manual",
// //               amountMain: dto.mainBalance.toFixed(2),
// //               amountBonus: dto.bonusBalance.toFixed(2),
// //               amountTickets: dto.ticketBalance,
// //               customerId: ids.customerId,
// //               cardId: ids.cardId,
// //               walletTransactionId: ids.walletTransactionId,
// //               groupId,
// //               claimedBy: actor.userId,
// //               approvedBy: null,
// //               reason: dto.reason,
// //               status: "active",
// //               meta: {
// //                 idProof: dto.idProof ?? null,
// //                 oldReference: dto.oldReference ?? null,
// //               },
// //             } as any,
// //             { transaction: tx },
// //           );
// //         } catch (e) {
// //           throw this.mapUnique(e);
// //         }
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "manual_override",
// //           `Manual migration ₹${total} - ${dto.reason}`.slice(0, 300),
// //           {
// //             groupId,
// //             total,
// //             tickets: dto.ticketBalance,
// //             reason: dto.reason,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // Adding another old card later to an already-migrated customer
// //   // ------------------------------------------------------------------
// //   async prepareAdditional(
// //     actor: MigrationActor,
// //     card: {
// //       id: string;
// //       customerId: string | null;
// //       issuedLocationId: string | null;
// //     },
// //     customerPhone: string,
// //     dto: {
// //       codes: string[];
// //       phone: string;
// //       otpChallengeId?: string;
// //       approvalChallengeId?: string;
// //       idProof?: IdProof;
// //       reason?: string;
// //     },
// //   ): Promise<PreparedMigration & { locationId: string }> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     if (!card.customerId || !card.issuedLocationId) {
// //       throw new BadRequestError("This card has no customer yet");
// //     }
// //     const locationId = card.issuedLocationId;
// //     this.assertLocation(actor, locationId);

// //     const prior = await LegacyMigrationClaim.count({
// //       where: {
// //         tenantId: actor.tenantId,
// //         customerId: card.customerId,
// //         status: "active",
// //       },
// //     });
// //     if (prior === 0) {
// //       throw new BadRequestError(
// //         "This customer has no migrated old card yet. Use the normal migration screen.",
// //       );
// //     }

// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const a = this.analyze(eff, actor, locationId, payloads, dto.phone);
// //     const storedPhone = normalizePhone(customerPhone);
// //     const phoneDiffers = !storedPhone || storedPhone !== a.givenPhone;
// //     if (phoneDiffers) {
// //       a.needs.otp = true;
// //       a.needs.approval = true;
// //       a.reasons.push(
// //         "This phone differs from the number saved on the customer. Confirm with an OTP and a second person's approval.",
// //       );
// //       if (ADMIN_ROLES.includes(actor.role) && !a.noCard) {
// //         a.needs.approval = false;
// //         a.waivedApproval = true;
// //       }
// //     }
// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       a.recordKeys,
// //     );
// //     if (claims.length) {
// //       throw new ConflictError(
// //         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
// //       );
// //     }

// //     let otpCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.otp) {
// //       if (!dto.otpChallengeId || !a.givenPhone)
// //         throw new ForbiddenError("An OTP to the customer's phone is required.");
// //       otpCh = await this.loadUsableOtp(
// //         actor,
// //         dto.otpChallengeId,
// //         a.givenPhone,
// //         locationId,
// //         true,
// //       );
// //     }
// //     let apprCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.approval) {
// //       if (!dto.approvalChallengeId)
// //         throw new ForbiddenError("A second person's approval is required.");
// //       apprCh = await this.loadUsableApproval(
// //         actor,
// //         dto.approvalChallengeId,
// //         a.subjectHash,
// //         locationId,
// //       );
// //     }
// //     if (a.needs.idProof && !dto.idProof) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const reason = dto.reason ?? apprCh?.reason ?? null;
// //     if (a.needs.reason && (!reason || reason.length < 10)) {
// //       throw new BadRequestError("Write the reason (at least 10 characters).");
// //     }

// //     const groupId = uuidv4();
// //     const approvedBy =
// //       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);
// //     return {
// //       kind: "additional",
// //       locationId,
// //       main: a.main,
// //       bonus: a.bonus,
// //       tickets: a.tickets,
// //       primaryKey: payloads[0].recordKey,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         await this.persistClaims(tx, actor, {
// //           kind: "verified",
// //           payloads,
// //           groupId,
// //           locationId,
// //           ids,
// //           approvedBy,
// //           reason,
// //           a,
// //           data: { idProof: dto.idProof },
// //           otpCh,
// //           apprCh,
// //           additional: true,
// //         });
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "claimed_additional",
// //           `Added ${payloads.length} more old card(s) (₹${a.totalValue})`,
// //           {
// //             groupId,
// //             jtis: payloads.map((p) => p.jti),
// //             total: a.totalValue,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //             noCard: a.noCard,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // Shared persistence (inside the caller's DB transaction)
// //   // ------------------------------------------------------------------
// //   private mapUnique(e: unknown): Error {
// //     if (e instanceof UniqueConstraintError) {
// //       return new ConflictError(
// //         "This old card was just migrated by someone else. It cannot be migrated twice.",
// //       );
// //     }
// //     return e as Error;
// //   }

// //   private async persistClaims(
// //     tx: Transaction,
// //     actor: MigrationActor,
// //     p: {
// //       kind: "verified";
// //       payloads: LegacyCodePayload[];
// //       groupId: string;
// //       locationId: string;
// //       ids: { customerId: string; cardId: string; walletTransactionId: string };
// //       approvedBy: string | null;
// //       reason: string | null;
// //       a: Analysis;
// //       data: { idProof?: IdProof; rfidUid?: string };
// //       otpCh: LegacyMigrationChallenge | null;
// //       apprCh: LegacyMigrationChallenge | null;
// //       additional?: boolean;
// //     },
// //   ) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     for (const pl of p.payloads) {
// //       try {
// //         await LegacyMigrationClaim.create(
// //           {
// //             id: uuidv4(),
// //             tenantId: actor.tenantId,
// //             locationId: p.locationId,
// //             sourceLabel: eff.sourceLabel,
// //             recordKey: pl.recordKey,
// //             oldRfid: normalizeUid(pl.oldRfid).slice(0, 50),
// //             jti: pl.jti,
// //             kind: "verified",
// //             amountMain: pl.main.toFixed(2),
// //             amountBonus: pl.bonus.toFixed(2),
// //             amountTickets: pl.tickets,
// //             customerId: p.ids.customerId,
// //             cardId: p.ids.cardId,
// //             walletTransactionId: p.ids.walletTransactionId,
// //             groupId: p.groupId,
// //             claimedBy: actor.userId,
// //             approvedBy: p.approvedBy,
// //             reason: p.reason,
// //             status: "active",
// //             meta: {
// //               inputSource: pl.inputSource ?? null,
// //               issuedBy: pl.issuedBy ?? null,
// //               flags: pl.flags,
// //               noCard: p.a.noCard,
// //               phoneState: p.a.phoneState,
// //               dormant: p.a.dormant,
// //               otpChallengeId: p.otpCh?.id ?? null,
// //               approvalChallengeId: p.apprCh?.id ?? null,
// //               selfWaivedApproval: p.a.waivedApproval,
// //               idProof: p.data.idProof ?? null,
// //               additional: !!p.additional,
// //               cardCount: p.payloads.length,
// //             },
// //           } as any,
// //           { transaction: tx },
// //         );
// //       } catch (e) {
// //         throw this.mapUnique(e);
// //       }
// //     }
// //     // Each OTP / approval can be used exactly once. The conditional UPDATE
// //     // inside the transaction also stops two requests racing on one challenge.
// //     for (const ch of [p.otpCh, p.apprCh]) {
// //       if (!ch) continue;
// //       const [count] = await LegacyMigrationChallenge.update(
// //         { consumedAt: new Date() },
// //         { where: { id: ch.id, consumedAt: null } as any, transaction: tx },
// //       );
// //       if (count !== 1) {
// //         throw new ConflictError(
// //           "This OTP or approval was already used. Start again.",
// //         );
// //       }
// //     }
// //   }

// //   // Flags, never blocks: many migrations by one person in a short time.
// //   private async velocityFlag(
// //     actor: MigrationActor,
// //     eff: EffectiveSettings,
// //     locationId: string,
// //   ) {
// //     try {
// //       const hour = await LegacyMigrationClaim.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           claimedBy: actor.userId,
// //           claimedAt: { [Op.gte]: new Date(Date.now() - 3_600_000) },
// //         },
// //       });
// //       const day = await LegacyMigrationClaim.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           claimedBy: actor.userId,
// //           claimedAt: { [Op.gte]: new Date(Date.now() - 86_400_000) },
// //         },
// //       });
// //       if (hour > eff.velocityHour || day > eff.velocityDay) {
// //         logger.warn("[LegacyMigration] velocity flag", {
// //           userId: actor.userId,
// //           hour,
// //           day,
// //         });
// //         await this.audit(
// //           actor,
// //           "velocity_flag",
// //           `Many migrations by one user (${hour}/hr, ${day}/day)`,
// //           {
// //             hour,
// //             day,
// //             limitHour: eff.velocityHour,
// //             limitDay: eff.velocityDay,
// //           },
// //           locationId,
// //         );
// //       }
// //     } catch {
// //       /* flags are best-effort */
// //     }
// //   }

// //   private async audit(
// //     actor: MigrationActor,
// //     event: string,
// //     summary: string,
// //     meta: Record<string, unknown>,
// //     locationId?: string | null,
// //     action: "create" | "settings_change" | string = "create",
// //     entityId?: string | null,
// //   ) {
// //     // audit_logs.action is a DB ENUM we must not alter, so the real event name
// //     // goes in meta.event with entityType "legacy_migration".
// //     const enumAction =
// //       action === "settings_change" ? "settings_change" : "create";
// //     await auditLogService.log({
// //       tenantId: actor.tenantId,
// //       locationId: locationId ?? null,
// //       actorId: actor.userId,
// //       actorRole: actor.role,
// //       action: enumAction,
// //       entityType: "legacy_migration",
// //       entityId: entityId ?? null,
// //       summary: summary.slice(0, 300),
// //       meta: { event, ...meta },
// //     });
// //   }

// //   // Used by the card service for "tenant exists" style sanity checks.
// //   async tenantExists(tenantId: string) {
// //     return !!(await Tenant.findByPk(tenantId));
// //   }
// // }

// // export default new LegacyMigrationService();

// // // services/legacyMigration.service.ts
// // //
// // // Secure legacy-card migration. The cashier never types a balance: it comes
// // // from a SIGNED code issued by the legacy lookup app when the OLD card is
// // // tapped (or, for a customer who did not bring the card, when a Store Manager
// // // finds the record by the exact phone number). This service verifies those
// // // codes and decides which extra checks the migration needs:
// // //
// // //   card in hand, phone matches  -> migrate instantly, any amount, no OTP
// // //   card in hand, new/junk phone -> OTP to the phone being recorded
// // //   NO card ("noCard" code)      -> OTP always, + approval / ID note by amount
// // //   two cards, different phones  -> OTP + a Store Manager approval with reason
// // //
// // // IMPORTANT (also said in the UI): a phone number that someone merely SAYS is
// // // not proof. It is only compared with the hash inside the signed code, and the
// // // OTP proves the person holds that phone.
// // //
// // // With mode "off" (the default, and when no settings row exists) nothing in
// // // this file changes the existing migration behaviour.
// // import crypto from "crypto";
// // import bcrypt from "bcryptjs";
// // import { Op, Transaction, UniqueConstraintError } from "sequelize";
// // import { v4 as uuidv4 } from "uuid";
// // import LegacyMigrationSettings, {
// //   LegacyMigrationMode,
// // } from "../db/models/legacyMigrationSettings";
// // import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// // import LegacyMigrationChallenge from "../db/models/legacyMigrationChallenge";
// // import Tenant from "../db/models/tenant";
// // import { userRepository } from "../repositories/user.repository";
// // import whatsappService from "./whatsapp.service";
// // import smsService from "./sms.service";
// // import auditLogService from "./auditLog.service";
// // import logger from "../config/logger.config";
// // import { encryptSecret, decryptSecret } from "../utils/crypto.util";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   LegacyCodePayload,
// //   verifyLegacyCode,
// //   codeFailureMessage,
// //   cleanCodeInput,
// //   normalizePhone,
// //   phoneHash,
// //   safeEqualHex,
// //   maskPhone,
// //   maskRfid,
// //   logFingerprint,
// //   sha256Hex,
// //   safeRegex,
// //   normalizeUid,
// // } from "../utils/legacyMigrationCode.util";
// // import {
// //   LegacyApprovalDTO,
// //   LegacyManualDTO,
// //   LegacyPreviewDTO,
// //   LegacySendOtpDTO,
// //   LegacySettingsDTO,
// //   LegacyVerifyOtpDTO,
// // } from "../dto/legacyMigration.dto";

// // export interface MigrationActor {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // export interface EffectiveSettings {
// //   mode: LegacyMigrationMode;
// //   secret: string | null;
// //   sourceLabel: string;
// //   codeTtlMin: number;
// //   maxCards: number;
// //   requirePhoneMatch: boolean;
// //   oldUidRe: RegExp | null;
// //   newUidRe: RegExp | null;
// //   otpAbove: number | null;
// //   approvalAbove: number | null;
// //   idCheckAbove: number | null;
// //   noCardApprovalAbove: number | null;
// //   noCardIdCheckAbove: number | null;
// //   dormantDays: number;
// //   dormantAbove: number | null;
// //   manualMax: number | null;
// //   manualRoles: string[];
// //   otpTemplate: string | null;
// //   velocityHour: number;
// //   velocityDay: number;
// // }

// // export interface IdProof {
// //   type: string;
// //   last4: string;
// // }

// // export interface PreparedMigration {
// //   kind: "verified" | "manual" | "additional";
// //   main: number;
// //   bonus: number;
// //   tickets: number;
// //   // Stored in Customer.legacyGuid (STRING(100)) - the primary record key.
// //   primaryKey: string;
// //   groupId: string;
// //   // Runs INSIDE the migration transaction, after customer/card/wallet rows
// //   // exist. Writes the claim rows and consumes the OTP / approval challenges.
// //   persist: (
// //     tx: Transaction,
// //     ids: { customerId: string; cardId: string; walletTransactionId: string },
// //   ) => Promise<void>;
// //   // Runs after commit. Audit + velocity flags. Never throws.
// //   afterCommit: (ids: {
// //     customerId: string;
// //     cardId: string;
// //     locationId: string;
// //   }) => Promise<void>;
// // }

// // export type GateResult =
// //   | { kind: "typed" }
// //   | {
// //       kind: "replay";
// //       customerId: string;
// //       cardId: string;
// //       walletTransactionId: string | null;
// //     }
// //   | { kind: "prepared"; prepared: PreparedMigration };

// // interface Analysis {
// //   payloads: LegacyCodePayload[];
// //   recordKeys: string[];
// //   main: number;
// //   bonus: number;
// //   tickets: number;
// //   totalValue: number; // main + bonus (tickets are tokens, not money)
// //   noCard: boolean;
// //   ambiguous: boolean;
// //   typedInput: boolean;
// //   dormant: boolean;
// //   phoneState: "match" | "mismatch" | "junk" | "mixed" | "unknown";
// //   givenPhone: string | null;
// //   needs: {
// //     otp: boolean;
// //     approval: boolean;
// //     idProof: boolean;
// //     reason: boolean;
// //     approvalMustBeDifferentPerson: boolean;
// //   };
// //   reasons: string[];
// //   warnings: string[];
// //   waivedApproval: boolean;
// //   subjectHash: string;
// // }

// // const OTP_TTL_MIN = 10;
// // const OTP_VERIFIED_WINDOW_MIN = 15;
// // const APPROVAL_TTL_MIN = 10;
// // const OTP_MAX_ATTEMPTS = 5;
// // const APPROVAL_MAX_FAILS = 5;
// // const APPROVAL_FAIL_WINDOW_MIN = 15;

// // const ADMIN_ROLES = ["tenant_super_admin", "location_admin"];

// // const num = (v: unknown): number | null =>
// //   v === null || v === undefined || v === "" ? null : Number(v);

// // class LegacyMigrationService {
// //   // ------------------------------------------------------------------
// //   // Settings
// //   // ------------------------------------------------------------------
// //   async getEffective(tenantId: string): Promise<EffectiveSettings> {
// //     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
// //     let secret: string | null = null;
// //     if (row?.secretEncrypted) {
// //       try {
// //         secret = decryptSecret(row.secretEncrypted);
// //       } catch {
// //         logger.error("[LegacyMigration] could not decrypt the signing secret");
// //       }
// //     }
// //     return {
// //       mode: row?.mode ?? "off",
// //       secret,
// //       sourceLabel: row?.sourceLabel ?? "legacy",
// //       codeTtlMin: row?.codeTtlMin ?? 15,
// //       maxCards: row?.maxCardsPerMigration ?? 5,
// //       requirePhoneMatch: row?.requirePhoneMatch ?? true,
// //       oldUidRe: safeRegex(row?.oldUidPattern),
// //       newUidRe: safeRegex(row?.newUidPattern),
// //       otpAbove: num(row?.otpAboveValue),
// //       approvalAbove: num(row?.approvalAboveValue),
// //       idCheckAbove: num(row?.idCheckAboveValue),
// //       noCardApprovalAbove: row ? num(row.noCardApprovalAbove) : 5000,
// //       noCardIdCheckAbove: row ? num(row.noCardIdCheckAbove) : 10000,
// //       dormantDays: row?.dormantDays ?? 365,
// //       dormantAbove: row ? num(row.dormantAboveValue) : 2000,
// //       manualMax: row ? num(row.manualOverrideMax) : 20000,
// //       manualRoles:
// //         Array.isArray(row?.manualOverrideRoles) &&
// //         row!.manualOverrideRoles!.length
// //           ? row!.manualOverrideRoles!
// //           : ["tenant_super_admin", "location_admin"],
// //       otpTemplate: row?.otpTemplateName ?? null,
// //       velocityHour: row?.velocityPerHour ?? 5,
// //       velocityDay: row?.velocityPerDay ?? 25,
// //     };
// //   }

// //   // Safe for the UI: the secret itself is never returned.
// //   async getSettingsPublic(tenantId: string) {
// //     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
// //     const eff = await this.getEffective(tenantId);
// //     return {
// //       mode: eff.mode,
// //       secretSet: !!row?.secretEncrypted,
// //       sourceLabel: eff.sourceLabel,
// //       codeTtlMin: eff.codeTtlMin,
// //       maxCardsPerMigration: eff.maxCards,
// //       requirePhoneMatch: eff.requirePhoneMatch,
// //       oldUidPattern: row?.oldUidPattern ?? null,
// //       newUidPattern: row?.newUidPattern ?? null,
// //       otpAboveValue: eff.otpAbove,
// //       approvalAboveValue: eff.approvalAbove,
// //       idCheckAboveValue: eff.idCheckAbove,
// //       noCardApprovalAbove: eff.noCardApprovalAbove,
// //       noCardIdCheckAbove: eff.noCardIdCheckAbove,
// //       dormantDays: eff.dormantDays,
// //       dormantAboveValue: eff.dormantAbove,
// //       manualOverrideMax: eff.manualMax,
// //       manualOverrideRoles: eff.manualRoles,
// //       otpTemplateName: eff.otpTemplate,
// //       velocityPerHour: eff.velocityHour,
// //       velocityPerDay: eff.velocityDay,
// //     };
// //   }

// //   async updateSettings(actor: MigrationActor, dto: LegacySettingsDTO) {
// //     if (actor.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only the super admin can change these settings",
// //       );
// //     }
// //     for (const key of ["oldUidPattern", "newUidPattern"] as const) {
// //       const v = dto[key];
// //       if (v && !safeRegex(v)) {
// //         throw new BadRequestError(`${key} is not a valid pattern`);
// //       }
// //     }
// //     const patch: Record<string, unknown> = {};
// //     const changed: string[] = [];
// //     for (const [k, v] of Object.entries(dto)) {
// //       if (v === undefined || k === "secret") continue;
// //       patch[k] = v;
// //       changed.push(k);
// //     }
// //     if (dto.secret) {
// //       patch.secretEncrypted = encryptSecret(dto.secret);
// //       changed.push("secret"); // the NAME only - never the value
// //     }
// //     if (dto.mode && dto.mode !== "off") {
// //       const existing = await LegacyMigrationSettings.findOne({
// //         where: { tenantId: actor.tenantId },
// //       });
// //       if (!dto.secret && !existing?.secretEncrypted) {
// //         throw new BadRequestError(
// //           "Set the signing secret before turning migration checks on",
// //         );
// //       }
// //     }
// //     patch.updatedBy = actor.userId;

// //     const existing = await LegacyMigrationSettings.findOne({
// //       where: { tenantId: actor.tenantId },
// //     });
// //     if (existing) {
// //       await existing.update(patch as any);
// //     } else {
// //       await LegacyMigrationSettings.create({
// //         tenantId: actor.tenantId,
// //         ...(patch as any),
// //       });
// //     }
// //     await this.audit(
// //       actor,
// //       "settings_changed",
// //       "Legacy migration settings changed",
// //       {
// //         changed,
// //         mode: dto.mode ?? undefined,
// //       },
// //       null,
// //       "settings_change",
// //     );
// //     return this.getSettingsPublic(actor.tenantId);
// //   }

// //   // ------------------------------------------------------------------
// //   // Code verification + analysis
// //   // ------------------------------------------------------------------
// //   private verifyAll(
// //     eff: EffectiveSettings,
// //     rawCodes: string[],
// //   ): LegacyCodePayload[] {
// //     if (!eff.secret) {
// //       throw new BadRequestError(
// //         "Legacy migration is not set up (signing secret missing). Ask the super admin.",
// //       );
// //     }
// //     const cleaned = rawCodes.map(cleanCodeInput);
// //     if (cleaned.length === 0)
// //       throw new BadRequestError("Add at least one migration code");
// //     if (cleaned.length > eff.maxCards) {
// //       throw new BadRequestError(
// //         `You can merge at most ${eff.maxCards} old cards in one migration`,
// //       );
// //     }
// //     if (new Set(cleaned).size !== cleaned.length) {
// //       throw new BadRequestError("The same migration code was added twice");
// //     }
// //     const payloads: LegacyCodePayload[] = [];
// //     cleaned.forEach((code, i) => {
// //       const res = verifyLegacyCode(code, eff.secret!);
// //       if (!res.ok) {
// //         logger.warn("[LegacyMigration] code rejected", {
// //           reason: res.reason,
// //           fp: logFingerprint(code),
// //         });
// //         throw new BadRequestError(
// //           `${cleaned.length > 1 ? `Code ${i + 1}: ` : ""}${codeFailureMessage(res.reason)}`,
// //         );
// //       }
// //       const p = res.payload;
// //       if (p.source !== eff.sourceLabel) {
// //         throw new BadRequestError(
// //           "This code is from a different system, not this company's old software",
// //         );
// //       }
// //       // Company-level freshness (can be shorter than the code's own expiry).
// //       const ageSec = Math.floor(Date.now() / 1000) - p.iat;
// //       if (ageSec > eff.codeTtlMin * 60 + 60) {
// //         throw new BadRequestError(codeFailureMessage("expired"));
// //       }
// //       if (eff.oldUidRe && !eff.oldUidRe.test(normalizeUid(p.oldRfid))) {
// //         throw new BadRequestError(
// //           `Card ${maskRfid(p.oldRfid)} does not look like an OLD card id`,
// //         );
// //       }
// //       payloads.push(p);
// //     });
// //     if (new Set(payloads.map((p) => p.jti)).size !== payloads.length) {
// //       throw new BadRequestError("The same migration code was added twice");
// //     }
// //     if (new Set(payloads.map((p) => p.recordKey)).size !== payloads.length) {
// //       throw new BadRequestError(
// //         "Two of these codes are for the same old record",
// //       );
// //     }
// //     return payloads;
// //   }

// //   private parseLegacyDate(s: string | null): Date | null {
// //     if (!s) return null;
// //     const d = new Date(String(s).replace(" ", "T") + "+05:30");
// //     return Number.isNaN(d.getTime()) ? null : d;
// //   }

// //   private analyze(
// //     eff: EffectiveSettings,
// //     actor: MigrationActor,
// //     locationId: string,
// //     payloads: LegacyCodePayload[],
// //     givenPhoneRaw: string | undefined | null,
// //   ): Analysis {
// //     const main = payloads.reduce((a, p) => a + p.main, 0);
// //     const bonus = payloads.reduce((a, p) => a + p.bonus, 0);
// //     const tickets = payloads.reduce((a, p) => a + p.tickets, 0);
// //     const totalValue = main + bonus;
// //     const noCard = payloads.some((p) => p.flags?.noCard === true);
// //     const ambiguous = payloads.some((p) => p.flags?.ambiguous === true);
// //     const typedInput = payloads.some((p) => p.flags?.typedInput === true);

// //     const cutoff = Date.now() - eff.dormantDays * 86_400_000;
// //     const dormant = payloads.some((p) => {
// //       const d = this.parseLegacyDate(p.lastActivity);
// //       return d ? d.getTime() < cutoff : false;
// //     });

// //     const hashes = payloads.map((p) => p.phoneHash);
// //     const junk =
// //       hashes.some((h) => !h) || payloads.some((p) => p.flags?.junkPhone);
// //     const distinct = new Set(hashes.filter((h): h is string => !!h));
// //     const mixed = !junk && distinct.size > 1;
// //     const givenPhone = normalizePhone(givenPhoneRaw ?? "");

// //     let phoneState: Analysis["phoneState"] = "unknown";
// //     if (mixed) phoneState = "mixed";
// //     else if (junk) phoneState = "junk";
// //     else if (givenPhone && eff.secret) {
// //       const only = [...distinct][0];
// //       phoneState = safeEqualHex(phoneHash(eff.secret, givenPhone), only)
// //         ? "match"
// //         : "mismatch";
// //     }

// //     const reasons: string[] = [];
// //     const warnings: string[] = [];

// //     // ---- OTP ----
// //     let otp = false;
// //     if (noCard) {
// //       otp = true;
// //       reasons.push(
// //         "The customer did not bring the old card, so an OTP to their phone is required.",
// //       );
// //     }
// //     if (
// //       eff.requirePhoneMatch &&
// //       (phoneState === "mismatch" ||
// //         phoneState === "junk" ||
// //         phoneState === "mixed")
// //     ) {
// //       otp = true;
// //       reasons.push(
// //         phoneState === "junk"
// //           ? "The old record has no valid phone number, so the new number must be confirmed with an OTP."
// //           : phoneState === "mixed"
// //             ? "The old cards have different phone numbers. Confirm the one number to keep with an OTP."
// //             : "This number is different from the one on the old card. Confirm it with an OTP.",
// //       );
// //     }
// //     if (eff.otpAbove !== null && totalValue >= eff.otpAbove) {
// //       otp = true;
// //       reasons.push(`Balances of ₹${eff.otpAbove} or more need an OTP.`);
// //     }

// //     // ---- approval ----
// //     let approval = false;
// //     let mustBeDifferent = false;
// //     if (mixed) {
// //       approval = true;
// //       reasons.push(
// //         "Old cards with different phone numbers need a Store Manager's approval with a reason.",
// //       );
// //     }
// //     if (ambiguous) {
// //       approval = true;
// //       reasons.push(
// //         "More than one old record shared this card. A Store Manager must approve.",
// //       );
// //     }
// //     if (eff.approvalAbove !== null && totalValue >= eff.approvalAbove) {
// //       approval = true;
// //       reasons.push(
// //         `Balances of ₹${eff.approvalAbove} or more need a Store Manager's approval.`,
// //       );
// //     }
// //     if (noCard) {
// //       mustBeDifferent = true;
// //       if (
// //         eff.noCardApprovalAbove !== null &&
// //         totalValue >= eff.noCardApprovalAbove
// //       ) {
// //         approval = true;
// //         reasons.push(
// //           `Without the old card, balances of ₹${eff.noCardApprovalAbove} or more need a second person's approval.`,
// //         );
// //       }
// //       if (
// //         dormant &&
// //         eff.dormantAbove !== null &&
// //         totalValue >= eff.dormantAbove
// //       ) {
// //         approval = true;
// //         reasons.push(
// //           `This record has been unused for over ${eff.dormantDays} days, so a second person must approve.`,
// //         );
// //       }
// //     }

// //     // Option A: a Store Manager / super admin doing a normal (card in hand)
// //     // migration IS the approver, so the extra approval step is waived - but a
// //     // written reason is still needed when risk flags were present.
// //     let waivedApproval = false;
// //     let reasonNeeded = false;
// //     if (approval && !noCard && ADMIN_ROLES.includes(actor.role)) {
// //       waivedApproval = true;
// //       approval = false;
// //       reasonNeeded = mixed || ambiguous;
// //     } else if (approval) {
// //       reasonNeeded = mixed || ambiguous;
// //     }

// //     // ---- ID proof note ----
// //     let idProof = false;
// //     if (eff.idCheckAbove !== null && totalValue >= eff.idCheckAbove) {
// //       idProof = true;
// //       reasons.push(
// //         `Balances of ₹${eff.idCheckAbove} or more need an ID-proof note (type + last 4 characters).`,
// //       );
// //     }
// //     if (
// //       noCard &&
// //       eff.noCardIdCheckAbove !== null &&
// //       totalValue >= eff.noCardIdCheckAbove
// //     ) {
// //       idProof = true;
// //       reasons.push(
// //         `Without the old card, balances of ₹${eff.noCardIdCheckAbove} or more need an ID-proof note.`,
// //       );
// //     }

// //     if (typedInput) warnings.push("The old card id was typed, not tapped.");
// //     if (dormant) warnings.push(`Unused for over ${eff.dormantDays} days.`);
// //     if (phoneState === "mismatch")
// //       warnings.push("Phone number differs from the old record.");

// //     const subject = JSON.stringify({
// //       keys: payloads.map((p) => p.recordKey).sort(),
// //       v: [main, bonus, tickets],
// //       phone: givenPhone,
// //       actor: actor.userId,
// //       loc: locationId,
// //       noCard,
// //     });

// //     return {
// //       payloads,
// //       recordKeys: payloads.map((p) => p.recordKey),
// //       main,
// //       bonus,
// //       tickets,
// //       totalValue,
// //       noCard,
// //       ambiguous,
// //       typedInput,
// //       dormant,
// //       phoneState,
// //       givenPhone,
// //       needs: {
// //         otp,
// //         approval,
// //         idProof,
// //         reason: reasonNeeded,
// //         approvalMustBeDifferentPerson: mustBeDifferent,
// //       },
// //       reasons,
// //       warnings,
// //       waivedApproval,
// //       subjectHash: sha256Hex(subject),
// //     };
// //   }

// //   // Throws if any old record was already claimed. A claim by THIS actor with
// //   // the same group is reported separately so a retry can return the original.
// //   private async findActiveClaims(
// //     tenantId: string,
// //     sourceLabel: string,
// //     keys: string[],
// //   ) {
// //     return LegacyMigrationClaim.findAll({
// //       where: {
// //         tenantId,
// //         sourceLabel,
// //         recordKey: { [Op.in]: keys },
// //         status: "active",
// //       },
// //     });
// //   }

// //   private assertLocation(actor: MigrationActor, locationId: string) {
// //     if (
// //       actor.role !== "tenant_super_admin" &&
// //       !actor.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only migrate customers at your own branch",
// //       );
// //     }
// //   }

// //   private assertNewUid(eff: EffectiveSettings, rfidUid: string | undefined) {
// //     if (!rfidUid) return;
// //     const uid = normalizeUid(rfidUid);
// //     if (eff.oldUidRe && eff.oldUidRe.test(uid)) {
// //       throw new BadRequestError(
// //         "That is an OLD-system card id. Tap a new GameOn card instead.",
// //       );
// //     }
// //     if (eff.newUidRe && !eff.newUidRe.test(uid)) {
// //       throw new BadRequestError(
// //         "That card id does not look like a GameOn card. Tap a new GameOn card.",
// //       );
// //     }
// //   }

// //   // ------------------------------------------------------------------
// //   // Preview (never claims anything)
// //   // ------------------------------------------------------------------
// //   async preview(actor: MigrationActor, dto: LegacyPreviewDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     this.assertNewUid(eff, dto.rfidUid);
// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const analysis = this.analyze(
// //       eff,
// //       actor,
// //       dto.locationId,
// //       payloads,
// //       dto.phone,
// //     );

// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       analysis.recordKeys,
// //     );
// //     if (claims.length) {
// //       const first = claims[0];
// //       throw new ConflictError(
// //         `This old card was already migrated on ${first.claimedAt.toISOString().slice(0, 10)}. It cannot be migrated again.`,
// //       );
// //     }

// //     let otpVerified = false;
// //     if (dto.otpChallengeId && analysis.givenPhone) {
// //       otpVerified = !!(await this.loadUsableOtp(
// //         actor,
// //         dto.otpChallengeId,
// //         analysis.givenPhone,
// //         dto.locationId,
// //         false,
// //       ));
// //     }
// //     // Amounts are shown at once when the customer brought the card. For a
// //     // no-card migration they appear only AFTER the OTP proves the phone, so
// //     // a manager cannot window-shop balances.
// //     const reveal = !analysis.noCard || otpVerified;

// //     await this.audit(
// //       actor,
// //       "code_verified",
// //       `Verified ${payloads.length} legacy code(s)`,
// //       {
// //         jtis: payloads.map((p) => p.jti),
// //         noCard: analysis.noCard,
// //       },
// //       dto.locationId,
// //     );

// //     return {
// //       valid: true,
// //       cardCount: payloads.length,
// //       cards: payloads.map((p) => ({
// //         name: p.name,
// //         phoneMasked: maskPhone(p.phoneLast3),
// //         oldCard: maskRfid(p.oldRfid),
// //         lastActivity: p.lastActivity,
// //         ...(reveal ? { main: p.main, bonus: p.bonus, tickets: p.tickets } : {}),
// //       })),
// //       totals: reveal
// //         ? {
// //             main: analysis.main,
// //             bonus: analysis.bonus,
// //             tickets: analysis.tickets,
// //           }
// //         : null,
// //       amountsHidden: !reveal,
// //       phoneState: analysis.phoneState,
// //       noCard: analysis.noCard,
// //       required: {
// //         otp: analysis.needs.otp,
// //         otpVerified,
// //         approval: analysis.needs.approval,
// //         approvalMustBeDifferentPerson:
// //           analysis.needs.approvalMustBeDifferentPerson,
// //         idProof: analysis.needs.idProof,
// //         reason: analysis.needs.reason,
// //       },
// //       reasons: analysis.reasons,
// //       warnings: analysis.warnings,
// //       note: "A phone number someone says out loud is not proof. The OTP is.",
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // OTP (own table - never the customer-portal OTP store)
// //   // ------------------------------------------------------------------
// //   async sendOtp(actor: MigrationActor, dto: LegacySendOtpDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     const phone = normalizePhone(dto.phone);
// //     if (!phone)
// //       throw new BadRequestError("Enter a valid 10-digit mobile number");

// //     const now = Date.now();
// //     const since = (min: number) => new Date(now - min * 60_000);
// //     const [perPhone10, perPhoneDay, perUserHour] = await Promise.all([
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           phone,
// //           createdAt: { [Op.gte]: since(10) },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           phone,
// //           createdAt: { [Op.gte]: since(1440) },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           actingUserId: actor.userId,
// //           createdAt: { [Op.gte]: since(60) },
// //         },
// //       }),
// //     ]);
// //     if (perPhone10 >= 3) {
// //       throw new ForbiddenError(
// //         "Too many OTPs were sent to this number. Wait 10 minutes.",
// //       );
// //     }
// //     if (perPhoneDay >= 10 || perUserHour >= 15) {
// //       throw new ForbiddenError(
// //         "OTP limit reached. Ask a Store Manager for help.",
// //       );
// //     }

// //     const code = String(crypto.randomInt(100000, 1000000));
// //     const id = uuidv4();
// //     await LegacyMigrationChallenge.create({
// //       id,
// //       tenantId: actor.tenantId,
// //       purpose: "otp",
// //       phone,
// //       codeHash: sha256Hex(`${id}:${phone}:${code}`),
// //       attempts: 0,
// //       subjectHash: null,
// //       actingUserId: actor.userId,
// //       approverId: null,
// //       locationId: dto.locationId,
// //       ref: null,
// //       reason: null,
// //       expiresAt: new Date(now + OTP_TTL_MIN * 60_000),
// //       verifiedAt: null,
// //       consumedAt: null,
// //     } as any);

// //     let channel: "whatsapp" | "sms" | null = null;
// //     try {
// //       await whatsappService.sendOtp(phone, code, eff.otpTemplate);
// //       channel = "whatsapp";
// //     } catch (err) {
// //       // Include the real reason (Meta error text / "not configured") so a failed
// //       // OTP can be diagnosed from the server log. No secrets are in this message.
// //       logger.warn("[LegacyMigration] WhatsApp OTP failed", {
// //         phoneLast3: phone.slice(-3),
// //         reason: (err as Error)?.message ?? String(err),
// //       });
// //       // SMS only if Twilio is actually configured for this deployment.
// //       if (
// //         process.env.TWILIO_ACCOUNT_SID &&
// //         process.env.TWILIO_AUTH_TOKEN &&
// //         process.env.TWILIO_FROM_NUMBER
// //       ) {
// //         try {
// //           await smsService.sendOtp(phone, code);
// //           channel = "sms";
// //         } catch {
// //           logger.warn("[LegacyMigration] SMS OTP failed", {
// //             phoneLast3: phone.slice(-3),
// //           });
// //         }
// //       }
// //     }
// //     await this.audit(
// //       actor,
// //       channel ? "otp_sent" : "otp_send_failed",
// //       `OTP ${channel ? "sent" : "could not be sent"} to ***${phone.slice(-3)}`,
// //       {
// //         challengeId: id,
// //         channel,
// //         phoneLast3: phone.slice(-3),
// //       },
// //       dto.locationId,
// //     );

// //     if (!channel) {
// //       throw new BadRequestError(
// //         "The OTP could not be delivered (the number may not be on WhatsApp). Try again, or ask a Store Manager.",
// //       );
// //     }
// //     return { challengeId: id, channel, expiresInSeconds: OTP_TTL_MIN * 60 };
// //   }

// //   async verifyOtp(actor: MigrationActor, dto: LegacyVerifyOtpDTO) {
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id: dto.challengeId, tenantId: actor.tenantId, purpose: "otp" },
// //     });
// //     if (!ch || ch.actingUserId !== actor.userId) {
// //       throw new NotFoundError("OTP request not found. Send a new OTP.");
// //     }
// //     if (ch.consumedAt)
// //       throw new ConflictError("This OTP was already used. Send a new one.");
// //     if (ch.expiresAt.getTime() < Date.now()) {
// //       throw new BadRequestError("This OTP has expired. Send a new one.");
// //     }
// //     if (ch.verifiedAt) return { verified: true };
// //     if (ch.attempts >= OTP_MAX_ATTEMPTS) {
// //       throw new ForbiddenError("Too many wrong OTPs. Send a new one.");
// //     }
// //     await ch.increment("attempts");
// //     const expected = sha256Hex(`${ch.id}:${ch.phone}:${dto.code}`);
// //     if (!ch.codeHash || !safeEqualHex(expected, ch.codeHash)) {
// //       const left = OTP_MAX_ATTEMPTS - (ch.attempts + 1);
// //       await this.audit(
// //         actor,
// //         "otp_wrong",
// //         "Wrong migration OTP entered",
// //         { challengeId: ch.id },
// //         ch.locationId,
// //       );
// //       throw new BadRequestError(
// //         left > 0
// //           ? `Wrong OTP. ${left} attempt(s) left.`
// //           : "Wrong OTP. Send a new one.",
// //       );
// //     }
// //     await ch.update({ verifiedAt: new Date() });
// //     await this.audit(
// //       actor,
// //       "otp_verified",
// //       "Migration OTP verified",
// //       { challengeId: ch.id },
// //       ch.locationId,
// //     );
// //     return { verified: true };
// //   }

// //   // Loads an OTP challenge that is verified, unused, and bound to this exact
// //   // user + phone + branch. Returns null (preview) or throws (execute).
// //   private async loadUsableOtp(
// //     actor: MigrationActor,
// //     challengeId: string,
// //     phone: string,
// //     locationId: string,
// //     strict: boolean,
// //   ) {
// //     const fail = (msg: string) => {
// //       if (strict) throw new ForbiddenError(msg);
// //       return null;
// //     };
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id: challengeId, tenantId: actor.tenantId, purpose: "otp" },
// //     });
// //     if (!ch) return fail("OTP not found. Send and verify an OTP first.");
// //     if (ch.actingUserId !== actor.userId)
// //       return fail("This OTP was requested by someone else.");
// //     if (ch.phone !== phone)
// //       return fail("This OTP was sent to a different phone number.");
// //     if (ch.locationId !== locationId)
// //       return fail("This OTP was requested at a different branch.");
// //     if (!ch.verifiedAt)
// //       return fail("Enter the OTP the customer received first.");
// //     if (ch.consumedAt)
// //       return fail("This OTP was already used. Send a new one.");
// //     if (
// //       ch.verifiedAt.getTime() <
// //       Date.now() - OTP_VERIFIED_WINDOW_MIN * 60_000
// //     ) {
// //       return fail("This OTP check has expired. Send a new OTP.");
// //     }
// //     return ch;
// //   }

// //   // ------------------------------------------------------------------
// //   // Second-person approval (own username + password, checked here)
// //   // ------------------------------------------------------------------
// //   async createApproval(actor: MigrationActor, dto: LegacyApprovalDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const analysis = this.analyze(
// //       eff,
// //       actor,
// //       dto.locationId,
// //       payloads,
// //       dto.phone,
// //     );
// //     if (!analysis.needs.approval) {
// //       throw new BadRequestError("No approval is needed for this migration");
// //     }
// //     if (analysis.needs.reason && !dto.reason) {
// //       throw new BadRequestError(
// //         "Write the reason for this approval (at least 10 characters)",
// //       );
// //     }

// //     // Lock-out: too many wrong passwords from this cashier or for this name.
// //     const since = new Date(Date.now() - APPROVAL_FAIL_WINDOW_MIN * 60_000);
// //     const uname = dto.approverUsername.trim().toLowerCase().slice(0, 140);
// //     const [byActor, byName] = await Promise.all([
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "approval_fail",
// //           actingUserId: actor.userId,
// //           createdAt: { [Op.gte]: since },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "approval_fail",
// //           ref: uname,
// //           createdAt: { [Op.gte]: since },
// //         },
// //       }),
// //     ]);
// //     if (byActor >= APPROVAL_MAX_FAILS || byName >= APPROVAL_MAX_FAILS) {
// //       throw new ForbiddenError(
// //         "Too many wrong approval attempts. Wait 15 minutes.",
// //       );
// //     }

// //     const recordFail = async (why: string) => {
// //       await LegacyMigrationChallenge.create({
// //         id: uuidv4(),
// //         tenantId: actor.tenantId,
// //         purpose: "approval_fail",
// //         phone: null,
// //         codeHash: null,
// //         attempts: 0,
// //         subjectHash: null,
// //         actingUserId: actor.userId,
// //         approverId: null,
// //         locationId: dto.locationId,
// //         ref: uname,
// //         reason: why.slice(0, 200),
// //         expiresAt: new Date(Date.now() + APPROVAL_FAIL_WINDOW_MIN * 60_000),
// //         verifiedAt: null,
// //         consumedAt: null,
// //       } as any);
// //       await this.audit(
// //         actor,
// //         "approval_failed",
// //         "Migration approval failed",
// //         { why },
// //         dto.locationId,
// //       );
// //     };

// //     const approver = await userRepository.findByUsernameWithRole(
// //       dto.approverUsername.trim(),
// //     );
// //     const generic =
// //       "Approver username or password is wrong, or they are not allowed to approve here.";
// //     if (
// //       !approver ||
// //       !approver.isActive ||
// //       approver.tenantId !== actor.tenantId
// //     ) {
// //       await recordFail("unknown_or_inactive");
// //       throw new ForbiddenError(generic);
// //     }
// //     if (!bcrypt.compareSync(dto.approverPassword, approver.passwordHash)) {
// //       await recordFail("bad_password");
// //       throw new ForbiddenError(generic);
// //     }
// //     const roleName: string | undefined = (approver as any).Role?.name;
// //     if (!roleName || !ADMIN_ROLES.includes(roleName)) {
// //       await recordFail("role_not_allowed");
// //       throw new ForbiddenError(generic);
// //     }
// //     if (roleName === "location_admin") {
// //       const locs = await userRepository.getLocationIds(approver.id);
// //       if (!locs.includes(dto.locationId)) {
// //         await recordFail("no_branch_access");
// //         throw new ForbiddenError(generic);
// //       }
// //     }
// //     if (approver.id === actor.userId) {
// //       await recordFail("self_approval");
// //       throw new ForbiddenError(
// //         "You cannot approve your own migration. Ask a different Store Manager.",
// //       );
// //     }

// //     const id = uuidv4();
// //     await LegacyMigrationChallenge.create({
// //       id,
// //       tenantId: actor.tenantId,
// //       purpose: "approval",
// //       phone: analysis.givenPhone,
// //       codeHash: null,
// //       attempts: 0,
// //       subjectHash: analysis.subjectHash,
// //       actingUserId: actor.userId,
// //       approverId: approver.id,
// //       locationId: dto.locationId,
// //       ref: null,
// //       reason: dto.reason ?? null,
// //       expiresAt: new Date(Date.now() + APPROVAL_TTL_MIN * 60_000),
// //       verifiedAt: new Date(),
// //       consumedAt: null,
// //     } as any);
// //     await this.audit(
// //       actor,
// //       "approval_granted",
// //       "Migration approved by a second person",
// //       {
// //         challengeId: id,
// //         approverId: approver.id,
// //         jtis: payloads.map((p) => p.jti),
// //       },
// //       dto.locationId,
// //     );
// //     return {
// //       approvalChallengeId: id,
// //       approverName: approver.name,
// //       expiresInSeconds: APPROVAL_TTL_MIN * 60,
// //     };
// //   }

// //   private async loadUsableApproval(
// //     actor: MigrationActor,
// //     id: string,
// //     subjectHash: string,
// //     locationId: string,
// //   ) {
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id, tenantId: actor.tenantId, purpose: "approval" },
// //     });
// //     if (!ch || ch.actingUserId !== actor.userId)
// //       throw new ForbiddenError(
// //         "Approval not found. Ask the manager to approve again.",
// //       );
// //     if (ch.consumedAt)
// //       throw new ForbiddenError("This approval was already used.");
// //     if (ch.expiresAt.getTime() < Date.now())
// //       throw new ForbiddenError(
// //         "This approval expired. Ask the manager to approve again.",
// //       );
// //     if (ch.locationId !== locationId)
// //       throw new ForbiddenError(
// //         "This approval was given at a different branch.",
// //       );
// //     if (ch.subjectHash !== subjectHash) {
// //       throw new ForbiddenError(
// //         "The cards, amount or phone changed after approval. Ask the manager to approve again.",
// //       );
// //     }
// //     return ch;
// //   }

// //   // ------------------------------------------------------------------
// //   // The gate used by CardService.migrateLegacyCustomer
// //   // ------------------------------------------------------------------
// //   async gate(
// //     actor: MigrationActor,
// //     data: {
// //       locationId: string;
// //       phone: string;
// //       rfidUid: string;
// //       legacyMainBalance?: number;
// //       legacyBonusBalance?: number;
// //       legacyTicketBalance?: number;
// //       migrationCodes?: string[];
// //       otpChallengeId?: string;
// //       approvalChallengeId?: string;
// //       idProof?: IdProof;
// //       reason?: string;
// //     },
// //   ): Promise<GateResult> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") return { kind: "typed" };

// //     const codes = data.migrationCodes ?? [];

// //     if (eff.mode === "shadow") {
// //       // Accept the typed body exactly as today; only LOG what would differ.
// //       try {
// //         const typedTotal =
// //           (data.legacyMainBalance ?? 0) + (data.legacyBonusBalance ?? 0);
// //         if (codes.length === 0) {
// //           await this.audit(
// //             actor,
// //             "shadow_no_code",
// //             "Shadow: typed migration without a code",
// //             {
// //               typedMain: data.legacyMainBalance ?? 0,
// //               typedBonus: data.legacyBonusBalance ?? 0,
// //               typedTickets: data.legacyTicketBalance ?? 0,
// //             },
// //             data.locationId,
// //           );
// //         } else {
// //           const payloads = this.verifyAll(eff, codes);
// //           const a = this.analyze(
// //             eff,
// //             actor,
// //             data.locationId,
// //             payloads,
// //             data.phone,
// //           );
// //           const claims = await this.findActiveClaims(
// //             actor.tenantId,
// //             eff.sourceLabel,
// //             a.recordKeys,
// //           );
// //           await this.audit(
// //             actor,
// //             "shadow_compare",
// //             "Shadow: typed vs signed amounts",
// //             {
// //               typedTotal,
// //               signedTotal: a.totalValue,
// //               mismatch:
// //                 typedTotal !== a.totalValue ||
// //                 (data.legacyTicketBalance ?? 0) !== a.tickets,
// //               alreadyClaimed: claims.length > 0,
// //               phoneState: a.phoneState,
// //               wouldNeed: a.needs,
// //             },
// //             data.locationId,
// //           );
// //         }
// //       } catch (err) {
// //         await this.audit(
// //           actor,
// //           "shadow_error",
// //           "Shadow: code could not be verified",
// //           {
// //             error: (err as Error).message?.slice(0, 200),
// //           },
// //           data.locationId,
// //         );
// //       }
// //       return { kind: "typed" };
// //     }

// //     // ---------------------------- enforce ----------------------------
// //     if (codes.length === 0) {
// //       await this.audit(
// //         actor,
// //         "rejected_no_code",
// //         "Rejected: migration without a code",
// //         {},
// //         data.locationId,
// //       );
// //       throw new BadRequestError(
// //         "Balances now come from the old card. Tap the old card in the lookup app and press 'Send to GameOn'.",
// //       );
// //     }
// //     if (
// //       (data.legacyMainBalance ?? 0) > 0 ||
// //       (data.legacyBonusBalance ?? 0) > 0 ||
// //       (data.legacyTicketBalance ?? 0) > 0
// //     ) {
// //       await this.audit(
// //         actor,
// //         "rejected_typed_balance",
// //         "Rejected: balances were typed",
// //         {},
// //         data.locationId,
// //       );
// //       throw new BadRequestError(
// //         "Balances cannot be typed. They come from the signed old-card code.",
// //       );
// //     }
// //     this.assertNewUid(eff, data.rfidUid);

// //     const payloads = this.verifyAll(eff, codes);
// //     const a = this.analyze(eff, actor, data.locationId, payloads, data.phone);
// //     if (!a.givenPhone)
// //       throw new BadRequestError("Enter a valid 10-digit phone number");

// //     // Retry of the very same request? Return the original instead of failing.
// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       a.recordKeys,
// //     );
// //     if (claims.length > 0) {
// //       const sameGroup =
// //         claims.length === a.recordKeys.length &&
// //         new Set(claims.map((c) => c.groupId)).size === 1 &&
// //         claims.every((c) => c.claimedBy === actor.userId);
// //       if (sameGroup) {
// //         const c = claims[0];
// //         if (c.customerId && c.cardId) {
// //           return {
// //             kind: "replay",
// //             customerId: c.customerId,
// //             cardId: c.cardId,
// //             walletTransactionId: c.walletTransactionId,
// //           };
// //         }
// //       }
// //       await this.audit(
// //         actor,
// //         "rejected_already_claimed",
// //         "Rejected: old card already migrated",
// //         {
// //           jtis: payloads.map((p) => p.jti),
// //         },
// //         data.locationId,
// //       );
// //       throw new ConflictError(
// //         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
// //       );
// //     }

// //     // ---- required checks ----
// //     let otpCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.otp) {
// //       if (!data.otpChallengeId) {
// //         throw new ForbiddenError(
// //           `An OTP to the customer's phone is required. ${a.reasons[0] ?? ""}`.trim(),
// //         );
// //       }
// //       otpCh = await this.loadUsableOtp(
// //         actor,
// //         data.otpChallengeId,
// //         a.givenPhone,
// //         data.locationId,
// //         true,
// //       );
// //     }
// //     let apprCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.approval) {
// //       if (!data.approvalChallengeId) {
// //         throw new ForbiddenError(
// //           `A second person's approval is required. ${a.reasons.find((r) => /approv/i.test(r)) ?? ""}`.trim(),
// //         );
// //       }
// //       apprCh = await this.loadUsableApproval(
// //         actor,
// //         data.approvalChallengeId,
// //         a.subjectHash,
// //         data.locationId,
// //       );
// //     }
// //     if (a.needs.idProof && !data.idProof) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const reason = data.reason ?? apprCh?.reason ?? null;
// //     if (a.needs.reason && (!reason || reason.length < 10)) {
// //       throw new BadRequestError("Write the reason (at least 10 characters).");
// //     }

// //     const groupId = uuidv4();
// //     const primaryKey = payloads[0].recordKey;
// //     const approvedBy =
// //       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);

// //     const prepared: PreparedMigration = {
// //       kind: "verified",
// //       main: a.main,
// //       bonus: a.bonus,
// //       tickets: a.tickets,
// //       primaryKey,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         await this.persistClaims(tx, actor, {
// //           kind: "verified",
// //           payloads,
// //           groupId,
// //           locationId: data.locationId,
// //           ids,
// //           approvedBy,
// //           reason,
// //           a,
// //           data,
// //           otpCh,
// //           apprCh,
// //         });
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "claimed",
// //           `Migrated ${payloads.length} old card(s) (₹${a.totalValue})`,
// //           {
// //             groupId,
// //             jtis: payloads.map((p) => p.jti),
// //             total: a.totalValue,
// //             tickets: a.tickets,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //             noCard: a.noCard,
// //             phoneState: a.phoneState,
// //             otp: !!otpCh,
// //             approvedBy,
// //             selfWaived: a.waivedApproval,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //     return { kind: "prepared", prepared };
// //   }

// //   // ------------------------------------------------------------------
// //   // Manual override (no record / stale data) - admin roles only
// //   // ------------------------------------------------------------------
// //   async prepareManual(
// //     actor: MigrationActor,
// //     dto: LegacyManualDTO,
// //   ): Promise<PreparedMigration> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Turn on legacy migration checks first. While they are off, use the normal migration screen.",
// //       );
// //     }
// //     // A cashier can NEVER do this, whatever the settings say.
// //     if (
// //       !ADMIN_ROLES.includes(actor.role) ||
// //       !eff.manualRoles.includes(actor.role)
// //     ) {
// //       throw new ForbiddenError(
// //         "Only a Store Manager or the super admin can do a manual migration",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     this.assertNewUid(eff, dto.rfidUid);
// //     const total = dto.mainBalance + dto.bonusBalance;
// //     if (total <= 0 && dto.ticketBalance <= 0) {
// //       throw new BadRequestError("Enter a balance to migrate");
// //     }
// //     if (
// //       actor.role !== "tenant_super_admin" &&
// //       eff.manualMax !== null &&
// //       total > eff.manualMax
// //     ) {
// //       throw new ForbiddenError(
// //         `A Store Manager can migrate at most ₹${eff.manualMax} manually. Ask the super admin.`,
// //       );
// //     }
// //     if (
// //       eff.noCardIdCheckAbove !== null &&
// //       total >= eff.noCardIdCheckAbove &&
// //       !dto.idProof
// //     ) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const groupId = uuidv4();
// //     const key = `manual:${uuidv4()}`;
// //     return {
// //       kind: "manual",
// //       main: dto.mainBalance,
// //       bonus: dto.bonusBalance,
// //       tickets: dto.ticketBalance,
// //       primaryKey: dto.oldReference ? dto.oldReference.slice(0, 100) : key,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         try {
// //           await LegacyMigrationClaim.create(
// //             {
// //               id: uuidv4(),
// //               tenantId: actor.tenantId,
// //               locationId: dto.locationId,
// //               sourceLabel: eff.sourceLabel,
// //               recordKey: key,
// //               oldRfid: null,
// //               jti: null,
// //               kind: "manual",
// //               amountMain: dto.mainBalance.toFixed(2),
// //               amountBonus: dto.bonusBalance.toFixed(2),
// //               amountTickets: dto.ticketBalance,
// //               customerId: ids.customerId,
// //               cardId: ids.cardId,
// //               walletTransactionId: ids.walletTransactionId,
// //               groupId,
// //               claimedBy: actor.userId,
// //               approvedBy: null,
// //               reason: dto.reason,
// //               status: "active",
// //               meta: {
// //                 idProof: dto.idProof ?? null,
// //                 oldReference: dto.oldReference ?? null,
// //               },
// //             } as any,
// //             { transaction: tx },
// //           );
// //         } catch (e) {
// //           throw this.mapUnique(e);
// //         }
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "manual_override",
// //           `Manual migration ₹${total} - ${dto.reason}`.slice(0, 300),
// //           {
// //             groupId,
// //             total,
// //             tickets: dto.ticketBalance,
// //             reason: dto.reason,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // Adding another old card later to an already-migrated customer
// //   // ------------------------------------------------------------------
// //   async prepareAdditional(
// //     actor: MigrationActor,
// //     card: {
// //       id: string;
// //       customerId: string | null;
// //       issuedLocationId: string | null;
// //     },
// //     customerPhone: string,
// //     dto: {
// //       codes: string[];
// //       phone: string;
// //       otpChallengeId?: string;
// //       approvalChallengeId?: string;
// //       idProof?: IdProof;
// //       reason?: string;
// //     },
// //   ): Promise<PreparedMigration & { locationId: string }> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     if (!card.customerId || !card.issuedLocationId) {
// //       throw new BadRequestError("This card has no customer yet");
// //     }
// //     const locationId = card.issuedLocationId;
// //     this.assertLocation(actor, locationId);

// //     const prior = await LegacyMigrationClaim.count({
// //       where: {
// //         tenantId: actor.tenantId,
// //         customerId: card.customerId,
// //         status: "active",
// //       },
// //     });
// //     if (prior === 0) {
// //       throw new BadRequestError(
// //         "This customer has no migrated old card yet. Use the normal migration screen.",
// //       );
// //     }

// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const a = this.analyze(eff, actor, locationId, payloads, dto.phone);
// //     const storedPhone = normalizePhone(customerPhone);
// //     const phoneDiffers = !storedPhone || storedPhone !== a.givenPhone;
// //     if (phoneDiffers) {
// //       a.needs.otp = true;
// //       a.needs.approval = true;
// //       a.reasons.push(
// //         "This phone differs from the number saved on the customer. Confirm with an OTP and a second person's approval.",
// //       );
// //       if (ADMIN_ROLES.includes(actor.role) && !a.noCard) {
// //         a.needs.approval = false;
// //         a.waivedApproval = true;
// //       }
// //     }
// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       a.recordKeys,
// //     );
// //     if (claims.length) {
// //       throw new ConflictError(
// //         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
// //       );
// //     }

// //     let otpCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.otp) {
// //       if (!dto.otpChallengeId || !a.givenPhone)
// //         throw new ForbiddenError("An OTP to the customer's phone is required.");
// //       otpCh = await this.loadUsableOtp(
// //         actor,
// //         dto.otpChallengeId,
// //         a.givenPhone,
// //         locationId,
// //         true,
// //       );
// //     }
// //     let apprCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.approval) {
// //       if (!dto.approvalChallengeId)
// //         throw new ForbiddenError("A second person's approval is required.");
// //       apprCh = await this.loadUsableApproval(
// //         actor,
// //         dto.approvalChallengeId,
// //         a.subjectHash,
// //         locationId,
// //       );
// //     }
// //     if (a.needs.idProof && !dto.idProof) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const reason = dto.reason ?? apprCh?.reason ?? null;
// //     if (a.needs.reason && (!reason || reason.length < 10)) {
// //       throw new BadRequestError("Write the reason (at least 10 characters).");
// //     }

// //     const groupId = uuidv4();
// //     const approvedBy =
// //       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);
// //     return {
// //       kind: "additional",
// //       locationId,
// //       main: a.main,
// //       bonus: a.bonus,
// //       tickets: a.tickets,
// //       primaryKey: payloads[0].recordKey,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         await this.persistClaims(tx, actor, {
// //           kind: "verified",
// //           payloads,
// //           groupId,
// //           locationId,
// //           ids,
// //           approvedBy,
// //           reason,
// //           a,
// //           data: { idProof: dto.idProof },
// //           otpCh,
// //           apprCh,
// //           additional: true,
// //         });
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "claimed_additional",
// //           `Added ${payloads.length} more old card(s) (₹${a.totalValue})`,
// //           {
// //             groupId,
// //             jtis: payloads.map((p) => p.jti),
// //             total: a.totalValue,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //             noCard: a.noCard,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // Shared persistence (inside the caller's DB transaction)
// //   // ------------------------------------------------------------------
// //   private mapUnique(e: unknown): Error {
// //     if (e instanceof UniqueConstraintError) {
// //       return new ConflictError(
// //         "This old card was just migrated by someone else. It cannot be migrated twice.",
// //       );
// //     }
// //     return e as Error;
// //   }

// //   private async persistClaims(
// //     tx: Transaction,
// //     actor: MigrationActor,
// //     p: {
// //       kind: "verified";
// //       payloads: LegacyCodePayload[];
// //       groupId: string;
// //       locationId: string;
// //       ids: { customerId: string; cardId: string; walletTransactionId: string };
// //       approvedBy: string | null;
// //       reason: string | null;
// //       a: Analysis;
// //       data: { idProof?: IdProof; rfidUid?: string };
// //       otpCh: LegacyMigrationChallenge | null;
// //       apprCh: LegacyMigrationChallenge | null;
// //       additional?: boolean;
// //     },
// //   ) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     for (const pl of p.payloads) {
// //       try {
// //         await LegacyMigrationClaim.create(
// //           {
// //             id: uuidv4(),
// //             tenantId: actor.tenantId,
// //             locationId: p.locationId,
// //             sourceLabel: eff.sourceLabel,
// //             recordKey: pl.recordKey,
// //             oldRfid: normalizeUid(pl.oldRfid).slice(0, 50),
// //             jti: pl.jti,
// //             kind: "verified",
// //             amountMain: pl.main.toFixed(2),
// //             amountBonus: pl.bonus.toFixed(2),
// //             amountTickets: pl.tickets,
// //             customerId: p.ids.customerId,
// //             cardId: p.ids.cardId,
// //             walletTransactionId: p.ids.walletTransactionId,
// //             groupId: p.groupId,
// //             claimedBy: actor.userId,
// //             approvedBy: p.approvedBy,
// //             reason: p.reason,
// //             status: "active",
// //             meta: {
// //               inputSource: pl.inputSource ?? null,
// //               issuedBy: pl.issuedBy ?? null,
// //               flags: pl.flags,
// //               noCard: p.a.noCard,
// //               phoneState: p.a.phoneState,
// //               dormant: p.a.dormant,
// //               otpChallengeId: p.otpCh?.id ?? null,
// //               approvalChallengeId: p.apprCh?.id ?? null,
// //               selfWaivedApproval: p.a.waivedApproval,
// //               idProof: p.data.idProof ?? null,
// //               additional: !!p.additional,
// //               cardCount: p.payloads.length,
// //             },
// //           } as any,
// //           { transaction: tx },
// //         );
// //       } catch (e) {
// //         throw this.mapUnique(e);
// //       }
// //     }
// //     // Each OTP / approval can be used exactly once. The conditional UPDATE
// //     // inside the transaction also stops two requests racing on one challenge.
// //     for (const ch of [p.otpCh, p.apprCh]) {
// //       if (!ch) continue;
// //       const [count] = await LegacyMigrationChallenge.update(
// //         { consumedAt: new Date() },
// //         { where: { id: ch.id, consumedAt: null } as any, transaction: tx },
// //       );
// //       if (count !== 1) {
// //         throw new ConflictError(
// //           "This OTP or approval was already used. Start again.",
// //         );
// //       }
// //     }
// //   }

// //   // Flags, never blocks: many migrations by one person in a short time.
// //   private async velocityFlag(
// //     actor: MigrationActor,
// //     eff: EffectiveSettings,
// //     locationId: string,
// //   ) {
// //     try {
// //       const hour = await LegacyMigrationClaim.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           claimedBy: actor.userId,
// //           claimedAt: { [Op.gte]: new Date(Date.now() - 3_600_000) },
// //         },
// //       });
// //       const day = await LegacyMigrationClaim.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           claimedBy: actor.userId,
// //           claimedAt: { [Op.gte]: new Date(Date.now() - 86_400_000) },
// //         },
// //       });
// //       if (hour > eff.velocityHour || day > eff.velocityDay) {
// //         logger.warn("[LegacyMigration] velocity flag", {
// //           userId: actor.userId,
// //           hour,
// //           day,
// //         });
// //         await this.audit(
// //           actor,
// //           "velocity_flag",
// //           `Many migrations by one user (${hour}/hr, ${day}/day)`,
// //           {
// //             hour,
// //             day,
// //             limitHour: eff.velocityHour,
// //             limitDay: eff.velocityDay,
// //           },
// //           locationId,
// //         );
// //       }
// //     } catch {
// //       /* flags are best-effort */
// //     }
// //   }

// //   private async audit(
// //     actor: MigrationActor,
// //     event: string,
// //     summary: string,
// //     meta: Record<string, unknown>,
// //     locationId?: string | null,
// //     action: "create" | "settings_change" | string = "create",
// //     entityId?: string | null,
// //   ) {
// //     // audit_logs.action is a DB ENUM we must not alter, so the real event name
// //     // goes in meta.event with entityType "legacy_migration".
// //     const enumAction =
// //       action === "settings_change" ? "settings_change" : "create";
// //     await auditLogService.log({
// //       tenantId: actor.tenantId,
// //       locationId: locationId ?? null,
// //       actorId: actor.userId,
// //       actorRole: actor.role,
// //       action: enumAction,
// //       entityType: "legacy_migration",
// //       entityId: entityId ?? null,
// //       summary: summary.slice(0, 300),
// //       meta: { event, ...meta },
// //     });
// //   }

// //   // Used by the card service for "tenant exists" style sanity checks.
// //   async tenantExists(tenantId: string) {
// //     return !!(await Tenant.findByPk(tenantId));
// //   }
// // }

// // export default new LegacyMigrationService();

// // services/legacyMigration.service.ts
// //
// // Secure legacy-card migration. The cashier never types a balance: it comes
// // from a SIGNED code issued by the legacy lookup app when the OLD card is
// // tapped (or, for a customer who did not bring the card, when a Store Manager
// // finds the record by the exact phone number). This service verifies those
// // codes and decides which extra checks the migration needs:
// //
// //   card in hand, phone matches  -> migrate instantly, any amount, no OTP
// //   card in hand, new/junk phone -> OTP to the phone being recorded
// //   NO card ("noCard" code)      -> OTP always, + approval / ID note by amount
// //   two cards, different phones  -> OTP + a Store Manager approval with reason
// //
// // IMPORTANT (also said in the UI): a phone number that someone merely SAYS is
// // not proof. It is only compared with the hash inside the signed code, and the
// // OTP proves the person holds that phone.
// //
// // With mode "off" (the default, and when no settings row exists) nothing in
// // this file changes the existing migration behaviour.
// import { isBranchScopedAdmin } from "../constants/roles.registry";
// import crypto from "crypto";
// import bcrypt from "bcryptjs";
// import { Op, Transaction, UniqueConstraintError } from "sequelize";
// import { v4 as uuidv4 } from "uuid";
// import LegacyMigrationSettings, {
//   LegacyMigrationMode,
// } from "../db/models/legacyMigrationSettings";
// import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// import LegacyMigrationChallenge from "../db/models/legacyMigrationChallenge";
// import Tenant from "../db/models/tenant";
// import { userRepository } from "../repositories/user.repository";
// import whatsappService from "./whatsapp.service";
// import smsService from "./sms.service";
// import auditLogService from "./auditLog.service";
// import logger from "../config/logger.config";
// import { encryptSecret, decryptSecret } from "../utils/crypto.util";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   LegacyCodePayload,
//   verifyLegacyCode,
//   codeFailureMessage,
//   cleanCodeInput,
//   normalizePhone,
//   phoneHash,
//   safeEqualHex,
//   maskPhone,
//   maskRfid,
//   logFingerprint,
//   sha256Hex,
//   safeRegex,
//   normalizeUid,
// } from "../utils/legacyMigrationCode.util";
// import {
//   LegacyApprovalDTO,
//   LegacyManualDTO,
//   LegacyPreviewDTO,
//   LegacySendOtpDTO,
//   LegacySettingsDTO,
//   LegacyVerifyOtpDTO,
// } from "../dto/legacyMigration.dto";

// export interface MigrationActor {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// export interface EffectiveSettings {
//   mode: LegacyMigrationMode;
//   secret: string | null;
//   sourceLabel: string;
//   codeTtlMin: number;
//   maxCards: number;
//   requirePhoneMatch: boolean;
//   oldUidRe: RegExp | null;
//   newUidRe: RegExp | null;
//   otpAbove: number | null;
//   approvalAbove: number | null;
//   idCheckAbove: number | null;
//   noCardApprovalAbove: number | null;
//   noCardIdCheckAbove: number | null;
//   dormantDays: number;
//   dormantAbove: number | null;
//   manualMax: number | null;
//   manualRoles: string[];
//   otpTemplate: string | null;
//   velocityHour: number;
//   velocityDay: number;
// }

// export interface IdProof {
//   type: string;
//   last4: string;
// }

// export interface PreparedMigration {
//   kind: "verified" | "manual" | "additional";
//   main: number;
//   bonus: number;
//   tickets: number;
//   // Stored in Customer.legacyGuid (STRING(100)) - the primary record key.
//   primaryKey: string;
//   groupId: string;
//   // Runs INSIDE the migration transaction, after customer/card/wallet rows
//   // exist. Writes the claim rows and consumes the OTP / approval challenges.
//   persist: (
//     tx: Transaction,
//     ids: { customerId: string; cardId: string; walletTransactionId: string },
//   ) => Promise<void>;
//   // Runs after commit. Audit + velocity flags. Never throws.
//   afterCommit: (ids: {
//     customerId: string;
//     cardId: string;
//     locationId: string;
//   }) => Promise<void>;
// }

// export type GateResult =
//   | { kind: "typed" }
//   | {
//       kind: "replay";
//       customerId: string;
//       cardId: string;
//       walletTransactionId: string | null;
//     }
//   | { kind: "prepared"; prepared: PreparedMigration };

// interface Analysis {
//   payloads: LegacyCodePayload[];
//   recordKeys: string[];
//   main: number;
//   bonus: number;
//   tickets: number;
//   totalValue: number; // main + bonus (tickets are tokens, not money)
//   noCard: boolean;
//   ambiguous: boolean;
//   typedInput: boolean;
//   dormant: boolean;
//   phoneState: "match" | "mismatch" | "junk" | "mixed" | "unknown";
//   givenPhone: string | null;
//   needs: {
//     otp: boolean;
//     approval: boolean;
//     idProof: boolean;
//     reason: boolean;
//     approvalMustBeDifferentPerson: boolean;
//   };
//   reasons: string[];
//   warnings: string[];
//   waivedApproval: boolean;
//   subjectHash: string;
// }

// const OTP_TTL_MIN = 10;
// const OTP_VERIFIED_WINDOW_MIN = 15;
// const APPROVAL_TTL_MIN = 10;
// const OTP_MAX_ATTEMPTS = 5;
// const APPROVAL_MAX_FAILS = 5;
// const APPROVAL_FAIL_WINDOW_MIN = 15;

// const ADMIN_ROLES = ["tenant_super_admin", "location_admin"];

// const num = (v: unknown): number | null =>
//   v === null || v === undefined || v === "" ? null : Number(v);

// class LegacyMigrationService {
//   // ------------------------------------------------------------------
//   // Settings
//   // ------------------------------------------------------------------
//   async getEffective(tenantId: string): Promise<EffectiveSettings> {
//     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
//     let secret: string | null = null;
//     if (row?.secretEncrypted) {
//       try {
//         secret = decryptSecret(row.secretEncrypted);
//       } catch {
//         logger.error("[LegacyMigration] could not decrypt the signing secret");
//       }
//     }
//     return {
//       mode: row?.mode ?? "off",
//       secret,
//       sourceLabel: row?.sourceLabel ?? "legacy",
//       codeTtlMin: row?.codeTtlMin ?? 15,
//       maxCards: row?.maxCardsPerMigration ?? 5,
//       requirePhoneMatch: row?.requirePhoneMatch ?? true,
//       oldUidRe: safeRegex(row?.oldUidPattern),
//       newUidRe: safeRegex(row?.newUidPattern),
//       otpAbove: num(row?.otpAboveValue),
//       approvalAbove: num(row?.approvalAboveValue),
//       idCheckAbove: num(row?.idCheckAboveValue),
//       noCardApprovalAbove: row ? num(row.noCardApprovalAbove) : 5000,
//       noCardIdCheckAbove: row ? num(row.noCardIdCheckAbove) : 10000,
//       dormantDays: row?.dormantDays ?? 365,
//       dormantAbove: row ? num(row.dormantAboveValue) : 2000,
//       manualMax: row ? num(row.manualOverrideMax) : 20000,
//       manualRoles:
//         Array.isArray(row?.manualOverrideRoles) &&
//         row!.manualOverrideRoles!.length
//           ? row!.manualOverrideRoles!
//           : ["tenant_super_admin", "location_admin"],
//       otpTemplate: row?.otpTemplateName ?? null,
//       velocityHour: row?.velocityPerHour ?? 5,
//       velocityDay: row?.velocityPerDay ?? 25,
//     };
//   }

//   // Safe for the UI: the secret itself is never returned.
//   async getSettingsPublic(tenantId: string) {
//     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
//     const eff = await this.getEffective(tenantId);
//     return {
//       mode: eff.mode,
//       secretSet: !!row?.secretEncrypted,
//       sourceLabel: eff.sourceLabel,
//       codeTtlMin: eff.codeTtlMin,
//       maxCardsPerMigration: eff.maxCards,
//       requirePhoneMatch: eff.requirePhoneMatch,
//       oldUidPattern: row?.oldUidPattern ?? null,
//       newUidPattern: row?.newUidPattern ?? null,
//       otpAboveValue: eff.otpAbove,
//       approvalAboveValue: eff.approvalAbove,
//       idCheckAboveValue: eff.idCheckAbove,
//       noCardApprovalAbove: eff.noCardApprovalAbove,
//       noCardIdCheckAbove: eff.noCardIdCheckAbove,
//       dormantDays: eff.dormantDays,
//       dormantAboveValue: eff.dormantAbove,
//       manualOverrideMax: eff.manualMax,
//       manualOverrideRoles: eff.manualRoles,
//       otpTemplateName: eff.otpTemplate,
//       velocityPerHour: eff.velocityHour,
//       velocityPerDay: eff.velocityDay,
//     };
//   }

//   async updateSettings(actor: MigrationActor, dto: LegacySettingsDTO) {
//     if (actor.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only the super admin can change these settings",
//       );
//     }
//     for (const key of ["oldUidPattern", "newUidPattern"] as const) {
//       const v = dto[key];
//       if (v && !safeRegex(v)) {
//         throw new BadRequestError(`${key} is not a valid pattern`);
//       }
//     }
//     const patch: Record<string, unknown> = {};
//     const changed: string[] = [];
//     for (const [k, v] of Object.entries(dto)) {
//       if (v === undefined || k === "secret") continue;
//       patch[k] = v;
//       changed.push(k);
//     }
//     if (dto.secret) {
//       patch.secretEncrypted = encryptSecret(dto.secret);
//       changed.push("secret"); // the NAME only - never the value
//     }
//     if (dto.mode && dto.mode !== "off") {
//       const existing = await LegacyMigrationSettings.findOne({
//         where: { tenantId: actor.tenantId },
//       });
//       if (!dto.secret && !existing?.secretEncrypted) {
//         throw new BadRequestError(
//           "Set the signing secret before turning migration checks on",
//         );
//       }
//     }
//     patch.updatedBy = actor.userId;

//     const existing = await LegacyMigrationSettings.findOne({
//       where: { tenantId: actor.tenantId },
//     });
//     if (existing) {
//       await existing.update(patch as any);
//     } else {
//       await LegacyMigrationSettings.create({
//         tenantId: actor.tenantId,
//         ...(patch as any),
//       });
//     }
//     await this.audit(
//       actor,
//       "settings_changed",
//       "Legacy migration settings changed",
//       {
//         changed,
//         mode: dto.mode ?? undefined,
//       },
//       null,
//       "settings_change",
//     );
//     return this.getSettingsPublic(actor.tenantId);
//   }

//   // ------------------------------------------------------------------
//   // Code verification + analysis
//   // ------------------------------------------------------------------
//   private verifyAll(
//     eff: EffectiveSettings,
//     rawCodes: string[],
//   ): LegacyCodePayload[] {
//     if (!eff.secret) {
//       throw new BadRequestError(
//         "Legacy migration is not set up (signing secret missing). Ask the super admin.",
//       );
//     }
//     const cleaned = rawCodes.map(cleanCodeInput);
//     if (cleaned.length === 0)
//       throw new BadRequestError("Add at least one migration code");
//     if (cleaned.length > eff.maxCards) {
//       throw new BadRequestError(
//         `You can merge at most ${eff.maxCards} old cards in one migration`,
//       );
//     }
//     if (new Set(cleaned).size !== cleaned.length) {
//       throw new BadRequestError("The same migration code was added twice");
//     }
//     const payloads: LegacyCodePayload[] = [];
//     cleaned.forEach((code, i) => {
//       const res = verifyLegacyCode(code, eff.secret!);
//       if (!res.ok) {
//         logger.warn("[LegacyMigration] code rejected", {
//           reason: res.reason,
//           fp: logFingerprint(code),
//         });
//         throw new BadRequestError(
//           `${cleaned.length > 1 ? `Code ${i + 1}: ` : ""}${codeFailureMessage(res.reason)}`,
//         );
//       }
//       const p = res.payload;
//       if (p.source !== eff.sourceLabel) {
//         throw new BadRequestError(
//           "This code is from a different system, not this company's old software",
//         );
//       }
//       // Company-level freshness (can be shorter than the code's own expiry).
//       const ageSec = Math.floor(Date.now() / 1000) - p.iat;
//       if (ageSec > eff.codeTtlMin * 60 + 60) {
//         throw new BadRequestError(codeFailureMessage("expired"));
//       }
//       if (eff.oldUidRe && !eff.oldUidRe.test(normalizeUid(p.oldRfid))) {
//         throw new BadRequestError(
//           `Card ${maskRfid(p.oldRfid)} does not look like an OLD card id`,
//         );
//       }
//       payloads.push(p);
//     });
//     if (new Set(payloads.map((p) => p.jti)).size !== payloads.length) {
//       throw new BadRequestError("The same migration code was added twice");
//     }
//     if (new Set(payloads.map((p) => p.recordKey)).size !== payloads.length) {
//       throw new BadRequestError(
//         "Two of these codes are for the same old record",
//       );
//     }
//     return payloads;
//   }

//   private parseLegacyDate(s: string | null): Date | null {
//     if (!s) return null;
//     const d = new Date(String(s).replace(" ", "T") + "+05:30");
//     return Number.isNaN(d.getTime()) ? null : d;
//   }

//   private analyze(
//     eff: EffectiveSettings,
//     actor: MigrationActor,
//     locationId: string,
//     payloads: LegacyCodePayload[],
//     givenPhoneRaw: string | undefined | null,
//   ): Analysis {
//     const main = payloads.reduce((a, p) => a + p.main, 0);
//     const bonus = payloads.reduce((a, p) => a + p.bonus, 0);
//     const tickets = payloads.reduce((a, p) => a + p.tickets, 0);
//     const totalValue = main + bonus;
//     const noCard = payloads.some((p) => p.flags?.noCard === true);
//     const ambiguous = payloads.some((p) => p.flags?.ambiguous === true);
//     const typedInput = payloads.some((p) => p.flags?.typedInput === true);

//     const cutoff = Date.now() - eff.dormantDays * 86_400_000;
//     const dormant = payloads.some((p) => {
//       const d = this.parseLegacyDate(p.lastActivity);
//       return d ? d.getTime() < cutoff : false;
//     });

//     const hashes = payloads.map((p) => p.phoneHash);
//     const junk =
//       hashes.some((h) => !h) || payloads.some((p) => p.flags?.junkPhone);
//     const distinct = new Set(hashes.filter((h): h is string => !!h));
//     const mixed = !junk && distinct.size > 1;
//     const givenPhone = normalizePhone(givenPhoneRaw ?? "");

//     let phoneState: Analysis["phoneState"] = "unknown";
//     if (mixed) phoneState = "mixed";
//     else if (junk) phoneState = "junk";
//     else if (givenPhone && eff.secret) {
//       const only = [...distinct][0];
//       phoneState = safeEqualHex(phoneHash(eff.secret, givenPhone), only)
//         ? "match"
//         : "mismatch";
//     }

//     const reasons: string[] = [];
//     const warnings: string[] = [];

//     // ---- OTP ----
//     let otp = false;
//     if (noCard) {
//       otp = true;
//       reasons.push(
//         "The customer did not bring the old card, so an OTP to their phone is required.",
//       );
//     }
//     if (
//       eff.requirePhoneMatch &&
//       (phoneState === "mismatch" ||
//         phoneState === "junk" ||
//         phoneState === "mixed")
//     ) {
//       otp = true;
//       reasons.push(
//         phoneState === "junk"
//           ? "The old record has no valid phone number, so the new number must be confirmed with an OTP."
//           : phoneState === "mixed"
//             ? "The old cards have different phone numbers. Confirm the one number to keep with an OTP."
//             : "This number is different from the one on the old card. Confirm it with an OTP.",
//       );
//     }
//     if (eff.otpAbove !== null && totalValue >= eff.otpAbove) {
//       otp = true;
//       reasons.push(`Balances of ₹${eff.otpAbove} or more need an OTP.`);
//     }

//     // ---- approval ----
//     let approval = false;
//     let mustBeDifferent = false;
//     if (mixed) {
//       approval = true;
//       reasons.push(
//         "Old cards with different phone numbers need a Store Manager's approval with a reason.",
//       );
//     }
//     if (ambiguous) {
//       approval = true;
//       reasons.push(
//         "More than one old record shared this card. A Store Manager must approve.",
//       );
//     }
//     if (eff.approvalAbove !== null && totalValue >= eff.approvalAbove) {
//       approval = true;
//       reasons.push(
//         `Balances of ₹${eff.approvalAbove} or more need a Store Manager's approval.`,
//       );
//     }
//     if (noCard) {
//       mustBeDifferent = true;
//       if (
//         eff.noCardApprovalAbove !== null &&
//         totalValue >= eff.noCardApprovalAbove
//       ) {
//         approval = true;
//         reasons.push(
//           `Without the old card, balances of ₹${eff.noCardApprovalAbove} or more need a second person's approval.`,
//         );
//       }
//       if (
//         dormant &&
//         eff.dormantAbove !== null &&
//         totalValue >= eff.dormantAbove
//       ) {
//         approval = true;
//         reasons.push(
//           `This record has been unused for over ${eff.dormantDays} days, so a second person must approve.`,
//         );
//       }
//     }

//     // Option A: a Store Manager / super admin doing a normal (card in hand)
//     // migration IS the approver, so the extra approval step is waived - but a
//     // written reason is still needed when risk flags were present.
//     let waivedApproval = false;
//     let reasonNeeded = false;
//     if (approval && !noCard && ADMIN_ROLES.includes(actor.role)) {
//       waivedApproval = true;
//       approval = false;
//       reasonNeeded = mixed || ambiguous;
//     } else if (approval) {
//       reasonNeeded = mixed || ambiguous;
//     }

//     // ---- ID proof note ----
//     let idProof = false;
//     if (eff.idCheckAbove !== null && totalValue >= eff.idCheckAbove) {
//       idProof = true;
//       reasons.push(
//         `Balances of ₹${eff.idCheckAbove} or more need an ID-proof note (type + last 4 characters).`,
//       );
//     }
//     if (
//       noCard &&
//       eff.noCardIdCheckAbove !== null &&
//       totalValue >= eff.noCardIdCheckAbove
//     ) {
//       idProof = true;
//       reasons.push(
//         `Without the old card, balances of ₹${eff.noCardIdCheckAbove} or more need an ID-proof note.`,
//       );
//     }

//     if (typedInput) warnings.push("The old card id was typed, not tapped.");
//     if (dormant) warnings.push(`Unused for over ${eff.dormantDays} days.`);
//     if (phoneState === "mismatch")
//       warnings.push("Phone number differs from the old record.");

//     const subject = JSON.stringify({
//       keys: payloads.map((p) => p.recordKey).sort(),
//       v: [main, bonus, tickets],
//       phone: givenPhone,
//       actor: actor.userId,
//       loc: locationId,
//       noCard,
//     });

//     return {
//       payloads,
//       recordKeys: payloads.map((p) => p.recordKey),
//       main,
//       bonus,
//       tickets,
//       totalValue,
//       noCard,
//       ambiguous,
//       typedInput,
//       dormant,
//       phoneState,
//       givenPhone,
//       needs: {
//         otp,
//         approval,
//         idProof,
//         reason: reasonNeeded,
//         approvalMustBeDifferentPerson: mustBeDifferent,
//       },
//       reasons,
//       warnings,
//       waivedApproval,
//       subjectHash: sha256Hex(subject),
//     };
//   }

//   // Throws if any old record was already claimed. A claim by THIS actor with
//   // the same group is reported separately so a retry can return the original.
//   private async findActiveClaims(
//     tenantId: string,
//     sourceLabel: string,
//     keys: string[],
//   ) {
//     return LegacyMigrationClaim.findAll({
//       where: {
//         tenantId,
//         sourceLabel,
//         recordKey: { [Op.in]: keys },
//         status: "active",
//       },
//     });
//   }

//   private assertLocation(actor: MigrationActor, locationId: string) {
//     if (
//       actor.role !== "tenant_super_admin" &&
//       !actor.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only migrate customers at your own branch",
//       );
//     }
//   }

//   private assertNewUid(eff: EffectiveSettings, rfidUid: string | undefined) {
//     if (!rfidUid) return;
//     const uid = normalizeUid(rfidUid);
//     if (eff.oldUidRe && eff.oldUidRe.test(uid)) {
//       throw new BadRequestError(
//         "That is an OLD-system card id. Tap a new GameOn card instead.",
//       );
//     }
//     if (eff.newUidRe && !eff.newUidRe.test(uid)) {
//       throw new BadRequestError(
//         "That card id does not look like a GameOn card. Tap a new GameOn card.",
//       );
//     }
//   }

//   // ------------------------------------------------------------------
//   // Preview (never claims anything)
//   // ------------------------------------------------------------------
//   async preview(actor: MigrationActor, dto: LegacyPreviewDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     this.assertNewUid(eff, dto.rfidUid);
//     const payloads = this.verifyAll(eff, dto.codes);
//     const analysis = this.analyze(
//       eff,
//       actor,
//       dto.locationId,
//       payloads,
//       dto.phone,
//     );

//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       analysis.recordKeys,
//     );
//     if (claims.length) {
//       const first = claims[0];
//       throw new ConflictError(
//         `This old card was already migrated on ${first.claimedAt.toISOString().slice(0, 10)}. It cannot be migrated again.`,
//       );
//     }

//     let otpVerified = false;
//     if (dto.otpChallengeId && analysis.givenPhone) {
//       otpVerified = !!(await this.loadUsableOtp(
//         actor,
//         dto.otpChallengeId,
//         analysis.givenPhone,
//         dto.locationId,
//         false,
//       ));
//     }
//     // Amounts are shown at once when the customer brought the card. For a
//     // no-card migration they appear only AFTER the OTP proves the phone, so
//     // a manager cannot window-shop balances.
//     const reveal = !analysis.noCard || otpVerified;

//     await this.audit(
//       actor,
//       "code_verified",
//       `Verified ${payloads.length} legacy code(s)`,
//       {
//         jtis: payloads.map((p) => p.jti),
//         noCard: analysis.noCard,
//       },
//       dto.locationId,
//     );

//     return {
//       valid: true,
//       cardCount: payloads.length,
//       cards: payloads.map((p) => ({
//         name: p.name,
//         phoneMasked: maskPhone(p.phoneLast3),
//         oldCard: maskRfid(p.oldRfid),
//         lastActivity: p.lastActivity,
//         ...(reveal ? { main: p.main, bonus: p.bonus, tickets: p.tickets } : {}),
//       })),
//       totals: reveal
//         ? {
//             main: analysis.main,
//             bonus: analysis.bonus,
//             tickets: analysis.tickets,
//           }
//         : null,
//       amountsHidden: !reveal,
//       phoneState: analysis.phoneState,
//       noCard: analysis.noCard,
//       required: {
//         otp: analysis.needs.otp,
//         otpVerified,
//         approval: analysis.needs.approval,
//         approvalMustBeDifferentPerson:
//           analysis.needs.approvalMustBeDifferentPerson,
//         idProof: analysis.needs.idProof,
//         reason: analysis.needs.reason,
//       },
//       reasons: analysis.reasons,
//       warnings: analysis.warnings,
//       note: "A phone number someone says out loud is not proof. The OTP is.",
//     };
//   }

//   // ------------------------------------------------------------------
//   // OTP (own table - never the customer-portal OTP store)
//   // ------------------------------------------------------------------
//   async sendOtp(actor: MigrationActor, dto: LegacySendOtpDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     const phone = normalizePhone(dto.phone);
//     if (!phone)
//       throw new BadRequestError("Enter a valid 10-digit mobile number");

//     const now = Date.now();
//     const since = (min: number) => new Date(now - min * 60_000);
//     const [perPhone10, perPhoneDay, perUserHour] = await Promise.all([
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           phone,
//           createdAt: { [Op.gte]: since(10) },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           phone,
//           createdAt: { [Op.gte]: since(1440) },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           actingUserId: actor.userId,
//           createdAt: { [Op.gte]: since(60) },
//         },
//       }),
//     ]);
//     if (perPhone10 >= 3) {
//       throw new ForbiddenError(
//         "Too many OTPs were sent to this number. Wait 10 minutes.",
//       );
//     }
//     if (perPhoneDay >= 10 || perUserHour >= 15) {
//       throw new ForbiddenError(
//         "OTP limit reached. Ask a Store Manager for help.",
//       );
//     }

//     const code = String(crypto.randomInt(100000, 1000000));
//     const id = uuidv4();
//     await LegacyMigrationChallenge.create({
//       id,
//       tenantId: actor.tenantId,
//       purpose: "otp",
//       phone,
//       codeHash: sha256Hex(`${id}:${phone}:${code}`),
//       attempts: 0,
//       subjectHash: null,
//       actingUserId: actor.userId,
//       approverId: null,
//       locationId: dto.locationId,
//       ref: null,
//       reason: null,
//       expiresAt: new Date(now + OTP_TTL_MIN * 60_000),
//       verifiedAt: null,
//       consumedAt: null,
//     } as any);

//     let channel: "whatsapp" | "sms" | null = null;
//     try {
//       await whatsappService.sendOtp(phone, code, eff.otpTemplate);
//       channel = "whatsapp";
//     } catch (err) {
//       // Include the real reason (Meta error text / "not configured") so a failed
//       // OTP can be diagnosed from the server log. No secrets are in this message.
//       logger.warn("[LegacyMigration] WhatsApp OTP failed", {
//         phoneLast3: phone.slice(-3),
//         reason: (err as Error)?.message ?? String(err),
//       });
//       // SMS only if Twilio is actually configured for this deployment.
//       if (
//         process.env.TWILIO_ACCOUNT_SID &&
//         process.env.TWILIO_AUTH_TOKEN &&
//         process.env.TWILIO_FROM_NUMBER
//       ) {
//         try {
//           await smsService.sendOtp(phone, code);
//           channel = "sms";
//         } catch {
//           logger.warn("[LegacyMigration] SMS OTP failed", {
//             phoneLast3: phone.slice(-3),
//           });
//         }
//       }
//     }
//     await this.audit(
//       actor,
//       channel ? "otp_sent" : "otp_send_failed",
//       `OTP ${channel ? "sent" : "could not be sent"} to ***${phone.slice(-3)}`,
//       {
//         challengeId: id,
//         channel,
//         phoneLast3: phone.slice(-3),
//       },
//       dto.locationId,
//     );

//     if (!channel) {
//       throw new BadRequestError(
//         "The OTP could not be delivered (the number may not be on WhatsApp). Try again, or ask a Store Manager.",
//       );
//     }
//     return { challengeId: id, channel, expiresInSeconds: OTP_TTL_MIN * 60 };
//   }

//   async verifyOtp(actor: MigrationActor, dto: LegacyVerifyOtpDTO) {
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id: dto.challengeId, tenantId: actor.tenantId, purpose: "otp" },
//     });
//     if (!ch || ch.actingUserId !== actor.userId) {
//       throw new NotFoundError("OTP request not found. Send a new OTP.");
//     }
//     if (ch.consumedAt)
//       throw new ConflictError("This OTP was already used. Send a new one.");
//     if (ch.expiresAt.getTime() < Date.now()) {
//       throw new BadRequestError("This OTP has expired. Send a new one.");
//     }
//     if (ch.verifiedAt) return { verified: true };
//     if (ch.attempts >= OTP_MAX_ATTEMPTS) {
//       throw new ForbiddenError("Too many wrong OTPs. Send a new one.");
//     }
//     await ch.increment("attempts");
//     const expected = sha256Hex(`${ch.id}:${ch.phone}:${dto.code}`);
//     if (!ch.codeHash || !safeEqualHex(expected, ch.codeHash)) {
//       const left = OTP_MAX_ATTEMPTS - (ch.attempts + 1);
//       await this.audit(
//         actor,
//         "otp_wrong",
//         "Wrong migration OTP entered",
//         { challengeId: ch.id },
//         ch.locationId,
//       );
//       throw new BadRequestError(
//         left > 0
//           ? `Wrong OTP. ${left} attempt(s) left.`
//           : "Wrong OTP. Send a new one.",
//       );
//     }
//     await ch.update({ verifiedAt: new Date() });
//     await this.audit(
//       actor,
//       "otp_verified",
//       "Migration OTP verified",
//       { challengeId: ch.id },
//       ch.locationId,
//     );
//     return { verified: true };
//   }

//   // Loads an OTP challenge that is verified, unused, and bound to this exact
//   // user + phone + branch. Returns null (preview) or throws (execute).
//   private async loadUsableOtp(
//     actor: MigrationActor,
//     challengeId: string,
//     phone: string,
//     locationId: string,
//     strict: boolean,
//   ) {
//     const fail = (msg: string) => {
//       if (strict) throw new ForbiddenError(msg);
//       return null;
//     };
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id: challengeId, tenantId: actor.tenantId, purpose: "otp" },
//     });
//     if (!ch) return fail("OTP not found. Send and verify an OTP first.");
//     if (ch.actingUserId !== actor.userId)
//       return fail("This OTP was requested by someone else.");
//     if (ch.phone !== phone)
//       return fail("This OTP was sent to a different phone number.");
//     if (ch.locationId !== locationId)
//       return fail("This OTP was requested at a different branch.");
//     if (!ch.verifiedAt)
//       return fail("Enter the OTP the customer received first.");
//     if (ch.consumedAt)
//       return fail("This OTP was already used. Send a new one.");
//     if (
//       ch.verifiedAt.getTime() <
//       Date.now() - OTP_VERIFIED_WINDOW_MIN * 60_000
//     ) {
//       return fail("This OTP check has expired. Send a new OTP.");
//     }
//     return ch;
//   }

//   // ------------------------------------------------------------------
//   // Second-person approval (own username + password, checked here)
//   // ------------------------------------------------------------------
//   async createApproval(actor: MigrationActor, dto: LegacyApprovalDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     const payloads = this.verifyAll(eff, dto.codes);
//     const analysis = this.analyze(
//       eff,
//       actor,
//       dto.locationId,
//       payloads,
//       dto.phone,
//     );
//     if (!analysis.needs.approval) {
//       throw new BadRequestError("No approval is needed for this migration");
//     }
//     if (analysis.needs.reason && !dto.reason) {
//       throw new BadRequestError(
//         "Write the reason for this approval (at least 10 characters)",
//       );
//     }

//     // Lock-out: too many wrong passwords from this cashier or for this name.
//     const since = new Date(Date.now() - APPROVAL_FAIL_WINDOW_MIN * 60_000);
//     const uname = dto.approverUsername.trim().toLowerCase().slice(0, 140);
//     const [byActor, byName] = await Promise.all([
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "approval_fail",
//           actingUserId: actor.userId,
//           createdAt: { [Op.gte]: since },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "approval_fail",
//           ref: uname,
//           createdAt: { [Op.gte]: since },
//         },
//       }),
//     ]);
//     if (byActor >= APPROVAL_MAX_FAILS || byName >= APPROVAL_MAX_FAILS) {
//       throw new ForbiddenError(
//         "Too many wrong approval attempts. Wait 15 minutes.",
//       );
//     }

//     const recordFail = async (why: string) => {
//       await LegacyMigrationChallenge.create({
//         id: uuidv4(),
//         tenantId: actor.tenantId,
//         purpose: "approval_fail",
//         phone: null,
//         codeHash: null,
//         attempts: 0,
//         subjectHash: null,
//         actingUserId: actor.userId,
//         approverId: null,
//         locationId: dto.locationId,
//         ref: uname,
//         reason: why.slice(0, 200),
//         expiresAt: new Date(Date.now() + APPROVAL_FAIL_WINDOW_MIN * 60_000),
//         verifiedAt: null,
//         consumedAt: null,
//       } as any);
//       await this.audit(
//         actor,
//         "approval_failed",
//         "Migration approval failed",
//         { why },
//         dto.locationId,
//       );
//     };

//     // CHANGED - looked up inside the actor's own company, so it stays right
//     // once two companies can share a username.
//     const approver = await userRepository.findByUsernameInScope(
//       dto.approverUsername.trim(),
//       actor.tenantId,
//     );
//     const generic =
//       "Approver username or password is wrong, or they are not allowed to approve here.";
//     if (
//       !approver ||
//       !approver.isActive ||
//       approver.tenantId !== actor.tenantId
//     ) {
//       await recordFail("unknown_or_inactive");
//       throw new ForbiddenError(generic);
//     }
//     if (!bcrypt.compareSync(dto.approverPassword, approver.passwordHash)) {
//       await recordFail("bad_password");
//       throw new ForbiddenError(generic);
//     }
//     const roleName: string | undefined = (approver as any).Role?.name;
//     if (!roleName || !ADMIN_ROLES.includes(roleName)) {
//       await recordFail("role_not_allowed");
//       throw new ForbiddenError(generic);
//     }
//     if (isBranchScopedAdmin(roleName)) {
//       const locs = await userRepository.getLocationIds(approver.id);
//       if (!locs.includes(dto.locationId)) {
//         await recordFail("no_branch_access");
//         throw new ForbiddenError(generic);
//       }
//     }
//     if (approver.id === actor.userId) {
//       await recordFail("self_approval");
//       throw new ForbiddenError(
//         "You cannot approve your own migration. Ask a different Store Manager.",
//       );
//     }

//     const id = uuidv4();
//     await LegacyMigrationChallenge.create({
//       id,
//       tenantId: actor.tenantId,
//       purpose: "approval",
//       phone: analysis.givenPhone,
//       codeHash: null,
//       attempts: 0,
//       subjectHash: analysis.subjectHash,
//       actingUserId: actor.userId,
//       approverId: approver.id,
//       locationId: dto.locationId,
//       ref: null,
//       reason: dto.reason ?? null,
//       expiresAt: new Date(Date.now() + APPROVAL_TTL_MIN * 60_000),
//       verifiedAt: new Date(),
//       consumedAt: null,
//     } as any);
//     await this.audit(
//       actor,
//       "approval_granted",
//       "Migration approved by a second person",
//       {
//         challengeId: id,
//         approverId: approver.id,
//         jtis: payloads.map((p) => p.jti),
//       },
//       dto.locationId,
//     );
//     return {
//       approvalChallengeId: id,
//       approverName: approver.name,
//       expiresInSeconds: APPROVAL_TTL_MIN * 60,
//     };
//   }

//   private async loadUsableApproval(
//     actor: MigrationActor,
//     id: string,
//     subjectHash: string,
//     locationId: string,
//   ) {
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id, tenantId: actor.tenantId, purpose: "approval" },
//     });
//     if (!ch || ch.actingUserId !== actor.userId)
//       throw new ForbiddenError(
//         "Approval not found. Ask the manager to approve again.",
//       );
//     if (ch.consumedAt)
//       throw new ForbiddenError("This approval was already used.");
//     if (ch.expiresAt.getTime() < Date.now())
//       throw new ForbiddenError(
//         "This approval expired. Ask the manager to approve again.",
//       );
//     if (ch.locationId !== locationId)
//       throw new ForbiddenError(
//         "This approval was given at a different branch.",
//       );
//     if (ch.subjectHash !== subjectHash) {
//       throw new ForbiddenError(
//         "The cards, amount or phone changed after approval. Ask the manager to approve again.",
//       );
//     }
//     return ch;
//   }

//   // ------------------------------------------------------------------
//   // The gate used by CardService.migrateLegacyCustomer
//   // ------------------------------------------------------------------
//   async gate(
//     actor: MigrationActor,
//     data: {
//       locationId: string;
//       phone: string;
//       rfidUid: string;
//       legacyMainBalance?: number;
//       legacyBonusBalance?: number;
//       legacyTicketBalance?: number;
//       migrationCodes?: string[];
//       otpChallengeId?: string;
//       approvalChallengeId?: string;
//       idProof?: IdProof;
//       reason?: string;
//     },
//   ): Promise<GateResult> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") return { kind: "typed" };

//     const codes = data.migrationCodes ?? [];

//     if (eff.mode === "shadow") {
//       // Accept the typed body exactly as today; only LOG what would differ.
//       try {
//         const typedTotal =
//           (data.legacyMainBalance ?? 0) + (data.legacyBonusBalance ?? 0);
//         if (codes.length === 0) {
//           await this.audit(
//             actor,
//             "shadow_no_code",
//             "Shadow: typed migration without a code",
//             {
//               typedMain: data.legacyMainBalance ?? 0,
//               typedBonus: data.legacyBonusBalance ?? 0,
//               typedTickets: data.legacyTicketBalance ?? 0,
//             },
//             data.locationId,
//           );
//         } else {
//           const payloads = this.verifyAll(eff, codes);
//           const a = this.analyze(
//             eff,
//             actor,
//             data.locationId,
//             payloads,
//             data.phone,
//           );
//           const claims = await this.findActiveClaims(
//             actor.tenantId,
//             eff.sourceLabel,
//             a.recordKeys,
//           );
//           await this.audit(
//             actor,
//             "shadow_compare",
//             "Shadow: typed vs signed amounts",
//             {
//               typedTotal,
//               signedTotal: a.totalValue,
//               mismatch:
//                 typedTotal !== a.totalValue ||
//                 (data.legacyTicketBalance ?? 0) !== a.tickets,
//               alreadyClaimed: claims.length > 0,
//               phoneState: a.phoneState,
//               wouldNeed: a.needs,
//             },
//             data.locationId,
//           );
//         }
//       } catch (err) {
//         await this.audit(
//           actor,
//           "shadow_error",
//           "Shadow: code could not be verified",
//           {
//             error: (err as Error).message?.slice(0, 200),
//           },
//           data.locationId,
//         );
//       }
//       return { kind: "typed" };
//     }

//     // ---------------------------- enforce ----------------------------
//     if (codes.length === 0) {
//       await this.audit(
//         actor,
//         "rejected_no_code",
//         "Rejected: migration without a code",
//         {},
//         data.locationId,
//       );
//       throw new BadRequestError(
//         "Balances now come from the old card. Tap the old card in the lookup app and press 'Send to GameOn'.",
//       );
//     }
//     if (
//       (data.legacyMainBalance ?? 0) > 0 ||
//       (data.legacyBonusBalance ?? 0) > 0 ||
//       (data.legacyTicketBalance ?? 0) > 0
//     ) {
//       await this.audit(
//         actor,
//         "rejected_typed_balance",
//         "Rejected: balances were typed",
//         {},
//         data.locationId,
//       );
//       throw new BadRequestError(
//         "Balances cannot be typed. They come from the signed old-card code.",
//       );
//     }
//     this.assertNewUid(eff, data.rfidUid);

//     const payloads = this.verifyAll(eff, codes);
//     const a = this.analyze(eff, actor, data.locationId, payloads, data.phone);
//     if (!a.givenPhone)
//       throw new BadRequestError("Enter a valid 10-digit phone number");

//     // Retry of the very same request? Return the original instead of failing.
//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       a.recordKeys,
//     );
//     if (claims.length > 0) {
//       const sameGroup =
//         claims.length === a.recordKeys.length &&
//         new Set(claims.map((c) => c.groupId)).size === 1 &&
//         claims.every((c) => c.claimedBy === actor.userId);
//       if (sameGroup) {
//         const c = claims[0];
//         if (c.customerId && c.cardId) {
//           return {
//             kind: "replay",
//             customerId: c.customerId,
//             cardId: c.cardId,
//             walletTransactionId: c.walletTransactionId,
//           };
//         }
//       }
//       await this.audit(
//         actor,
//         "rejected_already_claimed",
//         "Rejected: old card already migrated",
//         {
//           jtis: payloads.map((p) => p.jti),
//         },
//         data.locationId,
//       );
//       throw new ConflictError(
//         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
//       );
//     }

//     // ---- required checks ----
//     let otpCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.otp) {
//       if (!data.otpChallengeId) {
//         throw new ForbiddenError(
//           `An OTP to the customer's phone is required. ${a.reasons[0] ?? ""}`.trim(),
//         );
//       }
//       otpCh = await this.loadUsableOtp(
//         actor,
//         data.otpChallengeId,
//         a.givenPhone,
//         data.locationId,
//         true,
//       );
//     }
//     let apprCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.approval) {
//       if (!data.approvalChallengeId) {
//         throw new ForbiddenError(
//           `A second person's approval is required. ${a.reasons.find((r) => /approv/i.test(r)) ?? ""}`.trim(),
//         );
//       }
//       apprCh = await this.loadUsableApproval(
//         actor,
//         data.approvalChallengeId,
//         a.subjectHash,
//         data.locationId,
//       );
//     }
//     if (a.needs.idProof && !data.idProof) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const reason = data.reason ?? apprCh?.reason ?? null;
//     if (a.needs.reason && (!reason || reason.length < 10)) {
//       throw new BadRequestError("Write the reason (at least 10 characters).");
//     }

//     const groupId = uuidv4();
//     const primaryKey = payloads[0].recordKey;
//     const approvedBy =
//       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);

//     const prepared: PreparedMigration = {
//       kind: "verified",
//       main: a.main,
//       bonus: a.bonus,
//       tickets: a.tickets,
//       primaryKey,
//       groupId,
//       persist: async (tx, ids) => {
//         await this.persistClaims(tx, actor, {
//           kind: "verified",
//           payloads,
//           groupId,
//           locationId: data.locationId,
//           ids,
//           approvedBy,
//           reason,
//           a,
//           data,
//           otpCh,
//           apprCh,
//         });
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "claimed",
//           `Migrated ${payloads.length} old card(s) (₹${a.totalValue})`,
//           {
//             groupId,
//             jtis: payloads.map((p) => p.jti),
//             total: a.totalValue,
//             tickets: a.tickets,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//             noCard: a.noCard,
//             phoneState: a.phoneState,
//             otp: !!otpCh,
//             approvedBy,
//             selfWaived: a.waivedApproval,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//     return { kind: "prepared", prepared };
//   }

//   // ------------------------------------------------------------------
//   // Manual override (no record / stale data) - admin roles only
//   // ------------------------------------------------------------------
//   async prepareManual(
//     actor: MigrationActor,
//     dto: LegacyManualDTO,
//   ): Promise<PreparedMigration> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Turn on legacy migration checks first. While they are off, use the normal migration screen.",
//       );
//     }
//     // A cashier can NEVER do this, whatever the settings say.
//     if (
//       !ADMIN_ROLES.includes(actor.role) ||
//       !eff.manualRoles.includes(actor.role)
//     ) {
//       throw new ForbiddenError(
//         "Only a Store Manager or the super admin can do a manual migration",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     this.assertNewUid(eff, dto.rfidUid);
//     const total = dto.mainBalance + dto.bonusBalance;
//     if (total <= 0 && dto.ticketBalance <= 0) {
//       throw new BadRequestError("Enter a balance to migrate");
//     }
//     if (
//       actor.role !== "tenant_super_admin" &&
//       eff.manualMax !== null &&
//       total > eff.manualMax
//     ) {
//       throw new ForbiddenError(
//         `A Store Manager can migrate at most ₹${eff.manualMax} manually. Ask the super admin.`,
//       );
//     }
//     if (
//       eff.noCardIdCheckAbove !== null &&
//       total >= eff.noCardIdCheckAbove &&
//       !dto.idProof
//     ) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const groupId = uuidv4();
//     const key = `manual:${uuidv4()}`;
//     return {
//       kind: "manual",
//       main: dto.mainBalance,
//       bonus: dto.bonusBalance,
//       tickets: dto.ticketBalance,
//       primaryKey: dto.oldReference ? dto.oldReference.slice(0, 100) : key,
//       groupId,
//       persist: async (tx, ids) => {
//         try {
//           await LegacyMigrationClaim.create(
//             {
//               id: uuidv4(),
//               tenantId: actor.tenantId,
//               locationId: dto.locationId,
//               sourceLabel: eff.sourceLabel,
//               recordKey: key,
//               oldRfid: null,
//               jti: null,
//               kind: "manual",
//               amountMain: dto.mainBalance.toFixed(2),
//               amountBonus: dto.bonusBalance.toFixed(2),
//               amountTickets: dto.ticketBalance,
//               customerId: ids.customerId,
//               cardId: ids.cardId,
//               walletTransactionId: ids.walletTransactionId,
//               groupId,
//               claimedBy: actor.userId,
//               approvedBy: null,
//               reason: dto.reason,
//               status: "active",
//               meta: {
//                 idProof: dto.idProof ?? null,
//                 oldReference: dto.oldReference ?? null,
//               },
//             } as any,
//             { transaction: tx },
//           );
//         } catch (e) {
//           throw this.mapUnique(e);
//         }
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "manual_override",
//           `Manual migration ₹${total} - ${dto.reason}`.slice(0, 300),
//           {
//             groupId,
//             total,
//             tickets: dto.ticketBalance,
//             reason: dto.reason,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//   }

//   // ------------------------------------------------------------------
//   // Adding another old card later to an already-migrated customer
//   // ------------------------------------------------------------------
//   async prepareAdditional(
//     actor: MigrationActor,
//     card: {
//       id: string;
//       customerId: string | null;
//       issuedLocationId: string | null;
//     },
//     customerPhone: string,
//     dto: {
//       codes: string[];
//       phone: string;
//       otpChallengeId?: string;
//       approvalChallengeId?: string;
//       idProof?: IdProof;
//       reason?: string;
//     },
//   ): Promise<PreparedMigration & { locationId: string }> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     if (!card.customerId || !card.issuedLocationId) {
//       throw new BadRequestError("This card has no customer yet");
//     }
//     const locationId = card.issuedLocationId;
//     this.assertLocation(actor, locationId);

//     const prior = await LegacyMigrationClaim.count({
//       where: {
//         tenantId: actor.tenantId,
//         customerId: card.customerId,
//         status: "active",
//       },
//     });
//     if (prior === 0) {
//       throw new BadRequestError(
//         "This customer has no migrated old card yet. Use the normal migration screen.",
//       );
//     }

//     const payloads = this.verifyAll(eff, dto.codes);
//     const a = this.analyze(eff, actor, locationId, payloads, dto.phone);
//     const storedPhone = normalizePhone(customerPhone);
//     const phoneDiffers = !storedPhone || storedPhone !== a.givenPhone;
//     if (phoneDiffers) {
//       a.needs.otp = true;
//       a.needs.approval = true;
//       a.reasons.push(
//         "This phone differs from the number saved on the customer. Confirm with an OTP and a second person's approval.",
//       );
//       if (ADMIN_ROLES.includes(actor.role) && !a.noCard) {
//         a.needs.approval = false;
//         a.waivedApproval = true;
//       }
//     }
//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       a.recordKeys,
//     );
//     if (claims.length) {
//       throw new ConflictError(
//         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
//       );
//     }

//     let otpCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.otp) {
//       if (!dto.otpChallengeId || !a.givenPhone)
//         throw new ForbiddenError("An OTP to the customer's phone is required.");
//       otpCh = await this.loadUsableOtp(
//         actor,
//         dto.otpChallengeId,
//         a.givenPhone,
//         locationId,
//         true,
//       );
//     }
//     let apprCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.approval) {
//       if (!dto.approvalChallengeId)
//         throw new ForbiddenError("A second person's approval is required.");
//       apprCh = await this.loadUsableApproval(
//         actor,
//         dto.approvalChallengeId,
//         a.subjectHash,
//         locationId,
//       );
//     }
//     if (a.needs.idProof && !dto.idProof) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const reason = dto.reason ?? apprCh?.reason ?? null;
//     if (a.needs.reason && (!reason || reason.length < 10)) {
//       throw new BadRequestError("Write the reason (at least 10 characters).");
//     }

//     const groupId = uuidv4();
//     const approvedBy =
//       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);
//     return {
//       kind: "additional",
//       locationId,
//       main: a.main,
//       bonus: a.bonus,
//       tickets: a.tickets,
//       primaryKey: payloads[0].recordKey,
//       groupId,
//       persist: async (tx, ids) => {
//         await this.persistClaims(tx, actor, {
//           kind: "verified",
//           payloads,
//           groupId,
//           locationId,
//           ids,
//           approvedBy,
//           reason,
//           a,
//           data: { idProof: dto.idProof },
//           otpCh,
//           apprCh,
//           additional: true,
//         });
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "claimed_additional",
//           `Added ${payloads.length} more old card(s) (₹${a.totalValue})`,
//           {
//             groupId,
//             jtis: payloads.map((p) => p.jti),
//             total: a.totalValue,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//             noCard: a.noCard,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//   }

//   // ------------------------------------------------------------------
//   // Shared persistence (inside the caller's DB transaction)
//   // ------------------------------------------------------------------
//   private mapUnique(e: unknown): Error {
//     if (e instanceof UniqueConstraintError) {
//       return new ConflictError(
//         "This old card was just migrated by someone else. It cannot be migrated twice.",
//       );
//     }
//     return e as Error;
//   }

//   private async persistClaims(
//     tx: Transaction,
//     actor: MigrationActor,
//     p: {
//       kind: "verified";
//       payloads: LegacyCodePayload[];
//       groupId: string;
//       locationId: string;
//       ids: { customerId: string; cardId: string; walletTransactionId: string };
//       approvedBy: string | null;
//       reason: string | null;
//       a: Analysis;
//       data: { idProof?: IdProof; rfidUid?: string };
//       otpCh: LegacyMigrationChallenge | null;
//       apprCh: LegacyMigrationChallenge | null;
//       additional?: boolean;
//     },
//   ) {
//     const eff = await this.getEffective(actor.tenantId);
//     for (const pl of p.payloads) {
//       try {
//         await LegacyMigrationClaim.create(
//           {
//             id: uuidv4(),
//             tenantId: actor.tenantId,
//             locationId: p.locationId,
//             sourceLabel: eff.sourceLabel,
//             recordKey: pl.recordKey,
//             oldRfid: normalizeUid(pl.oldRfid).slice(0, 50),
//             jti: pl.jti,
//             kind: "verified",
//             amountMain: pl.main.toFixed(2),
//             amountBonus: pl.bonus.toFixed(2),
//             amountTickets: pl.tickets,
//             customerId: p.ids.customerId,
//             cardId: p.ids.cardId,
//             walletTransactionId: p.ids.walletTransactionId,
//             groupId: p.groupId,
//             claimedBy: actor.userId,
//             approvedBy: p.approvedBy,
//             reason: p.reason,
//             status: "active",
//             meta: {
//               inputSource: pl.inputSource ?? null,
//               issuedBy: pl.issuedBy ?? null,
//               flags: pl.flags,
//               noCard: p.a.noCard,
//               phoneState: p.a.phoneState,
//               dormant: p.a.dormant,
//               otpChallengeId: p.otpCh?.id ?? null,
//               approvalChallengeId: p.apprCh?.id ?? null,
//               selfWaivedApproval: p.a.waivedApproval,
//               idProof: p.data.idProof ?? null,
//               additional: !!p.additional,
//               cardCount: p.payloads.length,
//             },
//           } as any,
//           { transaction: tx },
//         );
//       } catch (e) {
//         throw this.mapUnique(e);
//       }
//     }
//     // Each OTP / approval can be used exactly once. The conditional UPDATE
//     // inside the transaction also stops two requests racing on one challenge.
//     for (const ch of [p.otpCh, p.apprCh]) {
//       if (!ch) continue;
//       const [count] = await LegacyMigrationChallenge.update(
//         { consumedAt: new Date() },
//         { where: { id: ch.id, consumedAt: null } as any, transaction: tx },
//       );
//       if (count !== 1) {
//         throw new ConflictError(
//           "This OTP or approval was already used. Start again.",
//         );
//       }
//     }
//   }

//   // Flags, never blocks: many migrations by one person in a short time.
//   private async velocityFlag(
//     actor: MigrationActor,
//     eff: EffectiveSettings,
//     locationId: string,
//   ) {
//     try {
//       const hour = await LegacyMigrationClaim.count({
//         where: {
//           tenantId: actor.tenantId,
//           claimedBy: actor.userId,
//           claimedAt: { [Op.gte]: new Date(Date.now() - 3_600_000) },
//         },
//       });
//       const day = await LegacyMigrationClaim.count({
//         where: {
//           tenantId: actor.tenantId,
//           claimedBy: actor.userId,
//           claimedAt: { [Op.gte]: new Date(Date.now() - 86_400_000) },
//         },
//       });
//       if (hour > eff.velocityHour || day > eff.velocityDay) {
//         logger.warn("[LegacyMigration] velocity flag", {
//           userId: actor.userId,
//           hour,
//           day,
//         });
//         await this.audit(
//           actor,
//           "velocity_flag",
//           `Many migrations by one user (${hour}/hr, ${day}/day)`,
//           {
//             hour,
//             day,
//             limitHour: eff.velocityHour,
//             limitDay: eff.velocityDay,
//           },
//           locationId,
//         );
//       }
//     } catch {
//       /* flags are best-effort */
//     }
//   }

//   private async audit(
//     actor: MigrationActor,
//     event: string,
//     summary: string,
//     meta: Record<string, unknown>,
//     locationId?: string | null,
//     action: "create" | "settings_change" | string = "create",
//     entityId?: string | null,
//   ) {
//     // audit_logs.action is a DB ENUM we must not alter, so the real event name
//     // goes in meta.event with entityType "legacy_migration".
//     const enumAction =
//       action === "settings_change" ? "settings_change" : "create";
//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId: locationId ?? null,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: enumAction,
//       entityType: "legacy_migration",
//       entityId: entityId ?? null,
//       summary: summary.slice(0, 300),
//       meta: { event, ...meta },
//     });
//   }

//   // Used by the card service for "tenant exists" style sanity checks.
//   async tenantExists(tenantId: string) {
//     return !!(await Tenant.findByPk(tenantId));
//   }
// }

// export default new LegacyMigrationService();

// // // services/legacyMigration.service.ts
// // //
// // // Secure legacy-card migration. The cashier never types a balance: it comes
// // // from a SIGNED code issued by the legacy lookup app when the OLD card is
// // // tapped (or, for a customer who did not bring the card, when a Store Manager
// // // finds the record by the exact phone number). This service verifies those
// // // codes and decides which extra checks the migration needs:
// // //
// // //   card in hand, phone matches  -> migrate instantly, any amount, no OTP
// // //   card in hand, new/junk phone -> OTP to the phone being recorded
// // //   NO card ("noCard" code)      -> OTP always, + approval / ID note by amount
// // //   two cards, different phones  -> OTP + a Store Manager approval with reason
// // //
// // // IMPORTANT (also said in the UI): a phone number that someone merely SAYS is
// // // not proof. It is only compared with the hash inside the signed code, and the
// // // OTP proves the person holds that phone.
// // //
// // // With mode "off" (the default, and when no settings row exists) nothing in
// // // this file changes the existing migration behaviour.
// // import crypto from "crypto";
// // import bcrypt from "bcryptjs";
// // import { Op, Transaction, UniqueConstraintError } from "sequelize";
// // import { v4 as uuidv4 } from "uuid";
// // import LegacyMigrationSettings, {
// //   LegacyMigrationMode,
// // } from "../db/models/legacyMigrationSettings";
// // import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// // import LegacyMigrationChallenge from "../db/models/legacyMigrationChallenge";
// // import Tenant from "../db/models/tenant";
import Location from "../db/models/location";
import Customer from "../db/models/customer";
// // import { userRepository } from "../repositories/user.repository";
// // import whatsappService from "./whatsapp.service";
// // import smsService from "./sms.service";
// // import auditLogService from "./auditLog.service";
// // import logger from "../config/logger.config";
// // import { encryptSecret, decryptSecret } from "../utils/crypto.util";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   LegacyCodePayload,
// //   verifyLegacyCode,
// //   codeFailureMessage,
// //   cleanCodeInput,
// //   normalizePhone,
// //   phoneHash,
// //   safeEqualHex,
// //   maskPhone,
// //   maskRfid,
// //   logFingerprint,
// //   sha256Hex,
// //   safeRegex,
// //   normalizeUid,
// // } from "../utils/legacyMigrationCode.util";
// // import {
// //   LegacyApprovalDTO,
// //   LegacyManualDTO,
// //   LegacyPreviewDTO,
// //   LegacySendOtpDTO,
// //   LegacySettingsDTO,
// //   LegacyVerifyOtpDTO,
// // } from "../dto/legacyMigration.dto";

// // export interface MigrationActor {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // export interface EffectiveSettings {
// //   mode: LegacyMigrationMode;
// //   secret: string | null;
// //   sourceLabel: string;
// //   codeTtlMin: number;
// //   maxCards: number;
// //   requirePhoneMatch: boolean;
// //   oldUidRe: RegExp | null;
// //   newUidRe: RegExp | null;
// //   otpAbove: number | null;
// //   approvalAbove: number | null;
// //   idCheckAbove: number | null;
// //   noCardApprovalAbove: number | null;
// //   noCardIdCheckAbove: number | null;
// //   dormantDays: number;
// //   dormantAbove: number | null;
// //   manualMax: number | null;
// //   manualRoles: string[];
// //   otpTemplate: string | null;
// //   velocityHour: number;
// //   velocityDay: number;
// // }

// // export interface IdProof {
// //   type: string;
// //   last4: string;
// // }

// // export interface PreparedMigration {
// //   kind: "verified" | "manual" | "additional";
// //   main: number;
// //   bonus: number;
// //   tickets: number;
// //   // Stored in Customer.legacyGuid (STRING(100)) - the primary record key.
// //   primaryKey: string;
// //   groupId: string;
// //   // Runs INSIDE the migration transaction, after customer/card/wallet rows
// //   // exist. Writes the claim rows and consumes the OTP / approval challenges.
// //   persist: (
// //     tx: Transaction,
// //     ids: { customerId: string; cardId: string; walletTransactionId: string },
// //   ) => Promise<void>;
// //   // Runs after commit. Audit + velocity flags. Never throws.
// //   afterCommit: (ids: {
// //     customerId: string;
// //     cardId: string;
// //     locationId: string;
// //   }) => Promise<void>;
// // }

// // export type GateResult =
// //   | { kind: "typed" }
// //   | {
// //       kind: "replay";
// //       customerId: string;
// //       cardId: string;
// //       walletTransactionId: string | null;
// //     }
// //   | { kind: "prepared"; prepared: PreparedMigration };

// // interface Analysis {
// //   payloads: LegacyCodePayload[];
// //   recordKeys: string[];
// //   main: number;
// //   bonus: number;
// //   tickets: number;
// //   totalValue: number; // main + bonus (tickets are tokens, not money)
// //   noCard: boolean;
// //   ambiguous: boolean;
// //   typedInput: boolean;
// //   dormant: boolean;
// //   phoneState: "match" | "mismatch" | "junk" | "mixed" | "unknown";
// //   givenPhone: string | null;
// //   needs: {
// //     otp: boolean;
// //     approval: boolean;
// //     idProof: boolean;
// //     reason: boolean;
// //     approvalMustBeDifferentPerson: boolean;
// //   };
// //   reasons: string[];
// //   warnings: string[];
// //   waivedApproval: boolean;
// //   subjectHash: string;
// // }

// // const OTP_TTL_MIN = 10;
// // const OTP_VERIFIED_WINDOW_MIN = 15;
// // const APPROVAL_TTL_MIN = 10;
// // const OTP_MAX_ATTEMPTS = 5;
// // const APPROVAL_MAX_FAILS = 5;
// // const APPROVAL_FAIL_WINDOW_MIN = 15;

// // const ADMIN_ROLES = ["tenant_super_admin", "location_admin"];

// // const num = (v: unknown): number | null =>
// //   v === null || v === undefined || v === "" ? null : Number(v);

// // class LegacyMigrationService {
// //   // ------------------------------------------------------------------
// //   // Settings
// //   // ------------------------------------------------------------------
// //   async getEffective(tenantId: string): Promise<EffectiveSettings> {
// //     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
// //     let secret: string | null = null;
// //     if (row?.secretEncrypted) {
// //       try {
// //         secret = decryptSecret(row.secretEncrypted);
// //       } catch {
// //         logger.error("[LegacyMigration] could not decrypt the signing secret");
// //       }
// //     }
// //     return {
// //       mode: row?.mode ?? "off",
// //       secret,
// //       sourceLabel: row?.sourceLabel ?? "legacy",
// //       codeTtlMin: row?.codeTtlMin ?? 15,
// //       maxCards: row?.maxCardsPerMigration ?? 5,
// //       requirePhoneMatch: row?.requirePhoneMatch ?? true,
// //       oldUidRe: safeRegex(row?.oldUidPattern),
// //       newUidRe: safeRegex(row?.newUidPattern),
// //       otpAbove: num(row?.otpAboveValue),
// //       approvalAbove: num(row?.approvalAboveValue),
// //       idCheckAbove: num(row?.idCheckAboveValue),
// //       noCardApprovalAbove: row ? num(row.noCardApprovalAbove) : 5000,
// //       noCardIdCheckAbove: row ? num(row.noCardIdCheckAbove) : 10000,
// //       dormantDays: row?.dormantDays ?? 365,
// //       dormantAbove: row ? num(row.dormantAboveValue) : 2000,
// //       manualMax: row ? num(row.manualOverrideMax) : 20000,
// //       manualRoles:
// //         Array.isArray(row?.manualOverrideRoles) &&
// //         row!.manualOverrideRoles!.length
// //           ? row!.manualOverrideRoles!
// //           : ["tenant_super_admin", "location_admin"],
// //       otpTemplate: row?.otpTemplateName ?? null,
// //       velocityHour: row?.velocityPerHour ?? 5,
// //       velocityDay: row?.velocityPerDay ?? 25,
// //     };
// //   }

// //   // Safe for the UI: the secret itself is never returned.
// //   async getSettingsPublic(tenantId: string) {
// //     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
// //     const eff = await this.getEffective(tenantId);
// //     return {
// //       mode: eff.mode,
// //       secretSet: !!row?.secretEncrypted,
// //       sourceLabel: eff.sourceLabel,
// //       codeTtlMin: eff.codeTtlMin,
// //       maxCardsPerMigration: eff.maxCards,
// //       requirePhoneMatch: eff.requirePhoneMatch,
// //       oldUidPattern: row?.oldUidPattern ?? null,
// //       newUidPattern: row?.newUidPattern ?? null,
// //       otpAboveValue: eff.otpAbove,
// //       approvalAboveValue: eff.approvalAbove,
// //       idCheckAboveValue: eff.idCheckAbove,
// //       noCardApprovalAbove: eff.noCardApprovalAbove,
// //       noCardIdCheckAbove: eff.noCardIdCheckAbove,
// //       dormantDays: eff.dormantDays,
// //       dormantAboveValue: eff.dormantAbove,
// //       manualOverrideMax: eff.manualMax,
// //       manualOverrideRoles: eff.manualRoles,
// //       otpTemplateName: eff.otpTemplate,
// //       velocityPerHour: eff.velocityHour,
// //       velocityPerDay: eff.velocityDay,
// //     };
// //   }

// //   async updateSettings(actor: MigrationActor, dto: LegacySettingsDTO) {
// //     if (actor.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only the super admin can change these settings",
// //       );
// //     }
// //     for (const key of ["oldUidPattern", "newUidPattern"] as const) {
// //       const v = dto[key];
// //       if (v && !safeRegex(v)) {
// //         throw new BadRequestError(`${key} is not a valid pattern`);
// //       }
// //     }
// //     const patch: Record<string, unknown> = {};
// //     const changed: string[] = [];
// //     for (const [k, v] of Object.entries(dto)) {
// //       if (v === undefined || k === "secret") continue;
// //       patch[k] = v;
// //       changed.push(k);
// //     }
// //     if (dto.secret) {
// //       patch.secretEncrypted = encryptSecret(dto.secret);
// //       changed.push("secret"); // the NAME only - never the value
// //     }
// //     if (dto.mode && dto.mode !== "off") {
// //       const existing = await LegacyMigrationSettings.findOne({
// //         where: { tenantId: actor.tenantId },
// //       });
// //       if (!dto.secret && !existing?.secretEncrypted) {
// //         throw new BadRequestError(
// //           "Set the signing secret before turning migration checks on",
// //         );
// //       }
// //     }
// //     patch.updatedBy = actor.userId;

// //     const existing = await LegacyMigrationSettings.findOne({
// //       where: { tenantId: actor.tenantId },
// //     });
// //     if (existing) {
// //       await existing.update(patch as any);
// //     } else {
// //       await LegacyMigrationSettings.create({
// //         tenantId: actor.tenantId,
// //         ...(patch as any),
// //       });
// //     }
// //     await this.audit(
// //       actor,
// //       "settings_changed",
// //       "Legacy migration settings changed",
// //       {
// //         changed,
// //         mode: dto.mode ?? undefined,
// //       },
// //       null,
// //       "settings_change",
// //     );
// //     return this.getSettingsPublic(actor.tenantId);
// //   }

// //   // ------------------------------------------------------------------
// //   // Code verification + analysis
// //   // ------------------------------------------------------------------
// //   private verifyAll(
// //     eff: EffectiveSettings,
// //     rawCodes: string[],
// //   ): LegacyCodePayload[] {
// //     if (!eff.secret) {
// //       throw new BadRequestError(
// //         "Legacy migration is not set up (signing secret missing). Ask the super admin.",
// //       );
// //     }
// //     const cleaned = rawCodes.map(cleanCodeInput);
// //     if (cleaned.length === 0)
// //       throw new BadRequestError("Add at least one migration code");
// //     if (cleaned.length > eff.maxCards) {
// //       throw new BadRequestError(
// //         `You can merge at most ${eff.maxCards} old cards in one migration`,
// //       );
// //     }
// //     if (new Set(cleaned).size !== cleaned.length) {
// //       throw new BadRequestError("The same migration code was added twice");
// //     }
// //     const payloads: LegacyCodePayload[] = [];
// //     cleaned.forEach((code, i) => {
// //       const res = verifyLegacyCode(code, eff.secret!);
// //       if (!res.ok) {
// //         logger.warn("[LegacyMigration] code rejected", {
// //           reason: res.reason,
// //           fp: logFingerprint(code),
// //         });
// //         throw new BadRequestError(
// //           `${cleaned.length > 1 ? `Code ${i + 1}: ` : ""}${codeFailureMessage(res.reason)}`,
// //         );
// //       }
// //       const p = res.payload;
// //       if (p.source !== eff.sourceLabel) {
// //         throw new BadRequestError(
// //           "This code is from a different system, not this company's old software",
// //         );
// //       }
// //       // Company-level freshness (can be shorter than the code's own expiry).
// //       const ageSec = Math.floor(Date.now() / 1000) - p.iat;
// //       if (ageSec > eff.codeTtlMin * 60 + 60) {
// //         throw new BadRequestError(codeFailureMessage("expired"));
// //       }
// //       if (eff.oldUidRe && !eff.oldUidRe.test(normalizeUid(p.oldRfid))) {
// //         throw new BadRequestError(
// //           `Card ${maskRfid(p.oldRfid)} does not look like an OLD card id`,
// //         );
// //       }
// //       payloads.push(p);
// //     });
// //     if (new Set(payloads.map((p) => p.jti)).size !== payloads.length) {
// //       throw new BadRequestError("The same migration code was added twice");
// //     }
// //     if (new Set(payloads.map((p) => p.recordKey)).size !== payloads.length) {
// //       throw new BadRequestError(
// //         "Two of these codes are for the same old record",
// //       );
// //     }
// //     return payloads;
// //   }

// //   private parseLegacyDate(s: string | null): Date | null {
// //     if (!s) return null;
// //     const d = new Date(String(s).replace(" ", "T") + "+05:30");
// //     return Number.isNaN(d.getTime()) ? null : d;
// //   }

// //   private analyze(
// //     eff: EffectiveSettings,
// //     actor: MigrationActor,
// //     locationId: string,
// //     payloads: LegacyCodePayload[],
// //     givenPhoneRaw: string | undefined | null,
// //   ): Analysis {
// //     const main = payloads.reduce((a, p) => a + p.main, 0);
// //     const bonus = payloads.reduce((a, p) => a + p.bonus, 0);
// //     const tickets = payloads.reduce((a, p) => a + p.tickets, 0);
// //     const totalValue = main + bonus;
// //     const noCard = payloads.some((p) => p.flags?.noCard === true);
// //     const ambiguous = payloads.some((p) => p.flags?.ambiguous === true);
// //     const typedInput = payloads.some((p) => p.flags?.typedInput === true);

// //     const cutoff = Date.now() - eff.dormantDays * 86_400_000;
// //     const dormant = payloads.some((p) => {
// //       const d = this.parseLegacyDate(p.lastActivity);
// //       return d ? d.getTime() < cutoff : false;
// //     });

// //     const hashes = payloads.map((p) => p.phoneHash);
// //     const junk =
// //       hashes.some((h) => !h) || payloads.some((p) => p.flags?.junkPhone);
// //     const distinct = new Set(hashes.filter((h): h is string => !!h));
// //     const mixed = !junk && distinct.size > 1;
// //     const givenPhone = normalizePhone(givenPhoneRaw ?? "");

// //     let phoneState: Analysis["phoneState"] = "unknown";
// //     if (mixed) phoneState = "mixed";
// //     else if (junk) phoneState = "junk";
// //     else if (givenPhone && eff.secret) {
// //       const only = [...distinct][0];
// //       phoneState = safeEqualHex(phoneHash(eff.secret, givenPhone), only)
// //         ? "match"
// //         : "mismatch";
// //     }

// //     const reasons: string[] = [];
// //     const warnings: string[] = [];

// //     // ---- OTP ----
// //     let otp = false;
// //     if (noCard) {
// //       otp = true;
// //       reasons.push(
// //         "The customer did not bring the old card, so an OTP to their phone is required.",
// //       );
// //     }
// //     if (
// //       eff.requirePhoneMatch &&
// //       (phoneState === "mismatch" ||
// //         phoneState === "junk" ||
// //         phoneState === "mixed")
// //     ) {
// //       otp = true;
// //       reasons.push(
// //         phoneState === "junk"
// //           ? "The old record has no valid phone number, so the new number must be confirmed with an OTP."
// //           : phoneState === "mixed"
// //             ? "The old cards have different phone numbers. Confirm the one number to keep with an OTP."
// //             : "This number is different from the one on the old card. Confirm it with an OTP.",
// //       );
// //     }
// //     if (eff.otpAbove !== null && totalValue >= eff.otpAbove) {
// //       otp = true;
// //       reasons.push(`Balances of ₹${eff.otpAbove} or more need an OTP.`);
// //     }

// //     // ---- approval ----
// //     let approval = false;
// //     let mustBeDifferent = false;
// //     if (mixed) {
// //       approval = true;
// //       reasons.push(
// //         "Old cards with different phone numbers need a Store Manager's approval with a reason.",
// //       );
// //     }
// //     if (ambiguous) {
// //       approval = true;
// //       reasons.push(
// //         "More than one old record shared this card. A Store Manager must approve.",
// //       );
// //     }
// //     if (eff.approvalAbove !== null && totalValue >= eff.approvalAbove) {
// //       approval = true;
// //       reasons.push(
// //         `Balances of ₹${eff.approvalAbove} or more need a Store Manager's approval.`,
// //       );
// //     }
// //     if (noCard) {
// //       mustBeDifferent = true;
// //       if (
// //         eff.noCardApprovalAbove !== null &&
// //         totalValue >= eff.noCardApprovalAbove
// //       ) {
// //         approval = true;
// //         reasons.push(
// //           `Without the old card, balances of ₹${eff.noCardApprovalAbove} or more need a second person's approval.`,
// //         );
// //       }
// //       if (
// //         dormant &&
// //         eff.dormantAbove !== null &&
// //         totalValue >= eff.dormantAbove
// //       ) {
// //         approval = true;
// //         reasons.push(
// //           `This record has been unused for over ${eff.dormantDays} days, so a second person must approve.`,
// //         );
// //       }
// //     }

// //     // Option A: a Store Manager / super admin doing a normal (card in hand)
// //     // migration IS the approver, so the extra approval step is waived - but a
// //     // written reason is still needed when risk flags were present.
// //     let waivedApproval = false;
// //     let reasonNeeded = false;
// //     if (approval && !noCard && ADMIN_ROLES.includes(actor.role)) {
// //       waivedApproval = true;
// //       approval = false;
// //       reasonNeeded = mixed || ambiguous;
// //     } else if (approval) {
// //       reasonNeeded = mixed || ambiguous;
// //     }

// //     // ---- ID proof note ----
// //     let idProof = false;
// //     if (eff.idCheckAbove !== null && totalValue >= eff.idCheckAbove) {
// //       idProof = true;
// //       reasons.push(
// //         `Balances of ₹${eff.idCheckAbove} or more need an ID-proof note (type + last 4 characters).`,
// //       );
// //     }
// //     if (
// //       noCard &&
// //       eff.noCardIdCheckAbove !== null &&
// //       totalValue >= eff.noCardIdCheckAbove
// //     ) {
// //       idProof = true;
// //       reasons.push(
// //         `Without the old card, balances of ₹${eff.noCardIdCheckAbove} or more need an ID-proof note.`,
// //       );
// //     }

// //     if (typedInput) warnings.push("The old card id was typed, not tapped.");
// //     if (dormant) warnings.push(`Unused for over ${eff.dormantDays} days.`);
// //     if (phoneState === "mismatch")
// //       warnings.push("Phone number differs from the old record.");

// //     const subject = JSON.stringify({
// //       keys: payloads.map((p) => p.recordKey).sort(),
// //       v: [main, bonus, tickets],
// //       phone: givenPhone,
// //       actor: actor.userId,
// //       loc: locationId,
// //       noCard,
// //     });

// //     return {
// //       payloads,
// //       recordKeys: payloads.map((p) => p.recordKey),
// //       main,
// //       bonus,
// //       tickets,
// //       totalValue,
// //       noCard,
// //       ambiguous,
// //       typedInput,
// //       dormant,
// //       phoneState,
// //       givenPhone,
// //       needs: {
// //         otp,
// //         approval,
// //         idProof,
// //         reason: reasonNeeded,
// //         approvalMustBeDifferentPerson: mustBeDifferent,
// //       },
// //       reasons,
// //       warnings,
// //       waivedApproval,
// //       subjectHash: sha256Hex(subject),
// //     };
// //   }

// //   // Throws if any old record was already claimed. A claim by THIS actor with
// //   // the same group is reported separately so a retry can return the original.
// //   private async findActiveClaims(
// //     tenantId: string,
// //     sourceLabel: string,
// //     keys: string[],
// //   ) {
// //     return LegacyMigrationClaim.findAll({
// //       where: {
// //         tenantId,
// //         sourceLabel,
// //         recordKey: { [Op.in]: keys },
// //         status: "active",
// //       },
// //     });
// //   }

// //   private assertLocation(actor: MigrationActor, locationId: string) {
// //     if (
// //       actor.role !== "tenant_super_admin" &&
// //       !actor.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only migrate customers at your own branch",
// //       );
// //     }
// //   }

// //   private assertNewUid(eff: EffectiveSettings, rfidUid: string | undefined) {
// //     if (!rfidUid) return;
// //     const uid = normalizeUid(rfidUid);
// //     if (eff.oldUidRe && eff.oldUidRe.test(uid)) {
// //       throw new BadRequestError(
// //         "That is an OLD-system card id. Tap a new GameOn card instead.",
// //       );
// //     }
// //     if (eff.newUidRe && !eff.newUidRe.test(uid)) {
// //       throw new BadRequestError(
// //         "That card id does not look like a GameOn card. Tap a new GameOn card.",
// //       );
// //     }
// //   }

// //   // ------------------------------------------------------------------
// //   // Preview (never claims anything)
// //   // ------------------------------------------------------------------
// //   async preview(actor: MigrationActor, dto: LegacyPreviewDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     this.assertNewUid(eff, dto.rfidUid);
// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const analysis = this.analyze(
// //       eff,
// //       actor,
// //       dto.locationId,
// //       payloads,
// //       dto.phone,
// //     );

// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       analysis.recordKeys,
// //     );
// //     if (claims.length) {
// //       const first = claims[0];
// //       throw new ConflictError(
// //         `This old card was already migrated on ${first.claimedAt.toISOString().slice(0, 10)}. It cannot be migrated again.`,
// //       );
// //     }

// //     let otpVerified = false;
// //     if (dto.otpChallengeId && analysis.givenPhone) {
// //       otpVerified = !!(await this.loadUsableOtp(
// //         actor,
// //         dto.otpChallengeId,
// //         analysis.givenPhone,
// //         dto.locationId,
// //         false,
// //       ));
// //     }
// //     // Amounts are shown at once when the customer brought the card. For a
// //     // no-card migration they appear only AFTER the OTP proves the phone, so
// //     // a manager cannot window-shop balances.
// //     const reveal = !analysis.noCard || otpVerified;

// //     await this.audit(
// //       actor,
// //       "code_verified",
// //       `Verified ${payloads.length} legacy code(s)`,
// //       {
// //         jtis: payloads.map((p) => p.jti),
// //         noCard: analysis.noCard,
// //       },
// //       dto.locationId,
// //     );

// //     return {
// //       valid: true,
// //       cardCount: payloads.length,
// //       cards: payloads.map((p) => ({
// //         name: p.name,
// //         phoneMasked: maskPhone(p.phoneLast3),
// //         oldCard: maskRfid(p.oldRfid),
// //         lastActivity: p.lastActivity,
// //         ...(reveal ? { main: p.main, bonus: p.bonus, tickets: p.tickets } : {}),
// //       })),
// //       totals: reveal
// //         ? {
// //             main: analysis.main,
// //             bonus: analysis.bonus,
// //             tickets: analysis.tickets,
// //           }
// //         : null,
// //       amountsHidden: !reveal,
// //       phoneState: analysis.phoneState,
// //       noCard: analysis.noCard,
// //       required: {
// //         otp: analysis.needs.otp,
// //         otpVerified,
// //         approval: analysis.needs.approval,
// //         approvalMustBeDifferentPerson:
// //           analysis.needs.approvalMustBeDifferentPerson,
// //         idProof: analysis.needs.idProof,
// //         reason: analysis.needs.reason,
// //       },
// //       reasons: analysis.reasons,
// //       warnings: analysis.warnings,
// //       note: "A phone number someone says out loud is not proof. The OTP is.",
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // OTP (own table - never the customer-portal OTP store)
// //   // ------------------------------------------------------------------
// //   async sendOtp(actor: MigrationActor, dto: LegacySendOtpDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     const phone = normalizePhone(dto.phone);
// //     if (!phone)
// //       throw new BadRequestError("Enter a valid 10-digit mobile number");

// //     const now = Date.now();
// //     const since = (min: number) => new Date(now - min * 60_000);
// //     const [perPhone10, perPhoneDay, perUserHour] = await Promise.all([
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           phone,
// //           createdAt: { [Op.gte]: since(10) },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           phone,
// //           createdAt: { [Op.gte]: since(1440) },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "otp",
// //           actingUserId: actor.userId,
// //           createdAt: { [Op.gte]: since(60) },
// //         },
// //       }),
// //     ]);
// //     if (perPhone10 >= 3) {
// //       throw new ForbiddenError(
// //         "Too many OTPs were sent to this number. Wait 10 minutes.",
// //       );
// //     }
// //     if (perPhoneDay >= 10 || perUserHour >= 15) {
// //       throw new ForbiddenError(
// //         "OTP limit reached. Ask a Store Manager for help.",
// //       );
// //     }

// //     const code = String(crypto.randomInt(100000, 1000000));
// //     const id = uuidv4();
// //     await LegacyMigrationChallenge.create({
// //       id,
// //       tenantId: actor.tenantId,
// //       purpose: "otp",
// //       phone,
// //       codeHash: sha256Hex(`${id}:${phone}:${code}`),
// //       attempts: 0,
// //       subjectHash: null,
// //       actingUserId: actor.userId,
// //       approverId: null,
// //       locationId: dto.locationId,
// //       ref: null,
// //       reason: null,
// //       expiresAt: new Date(now + OTP_TTL_MIN * 60_000),
// //       verifiedAt: null,
// //       consumedAt: null,
// //     } as any);

// //     let channel: "whatsapp" | "sms" | null = null;
// //     try {
// //       await whatsappService.sendOtp(phone, code, eff.otpTemplate);
// //       channel = "whatsapp";
// //     } catch (err) {
// //       // Include the real reason (Meta error text / "not configured") so a failed
// //       // OTP can be diagnosed from the server log. No secrets are in this message.
// //       logger.warn("[LegacyMigration] WhatsApp OTP failed", {
// //         phoneLast3: phone.slice(-3),
// //         reason: (err as Error)?.message ?? String(err),
// //       });
// //       // SMS only if Twilio is actually configured for this deployment.
// //       if (
// //         process.env.TWILIO_ACCOUNT_SID &&
// //         process.env.TWILIO_AUTH_TOKEN &&
// //         process.env.TWILIO_FROM_NUMBER
// //       ) {
// //         try {
// //           await smsService.sendOtp(phone, code);
// //           channel = "sms";
// //         } catch {
// //           logger.warn("[LegacyMigration] SMS OTP failed", {
// //             phoneLast3: phone.slice(-3),
// //           });
// //         }
// //       }
// //     }
// //     await this.audit(
// //       actor,
// //       channel ? "otp_sent" : "otp_send_failed",
// //       `OTP ${channel ? "sent" : "could not be sent"} to ***${phone.slice(-3)}`,
// //       {
// //         challengeId: id,
// //         channel,
// //         phoneLast3: phone.slice(-3),
// //       },
// //       dto.locationId,
// //     );

// //     if (!channel) {
// //       throw new BadRequestError(
// //         "The OTP could not be delivered (the number may not be on WhatsApp). Try again, or ask a Store Manager.",
// //       );
// //     }
// //     return { challengeId: id, channel, expiresInSeconds: OTP_TTL_MIN * 60 };
// //   }

// //   async verifyOtp(actor: MigrationActor, dto: LegacyVerifyOtpDTO) {
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id: dto.challengeId, tenantId: actor.tenantId, purpose: "otp" },
// //     });
// //     if (!ch || ch.actingUserId !== actor.userId) {
// //       throw new NotFoundError("OTP request not found. Send a new OTP.");
// //     }
// //     if (ch.consumedAt)
// //       throw new ConflictError("This OTP was already used. Send a new one.");
// //     if (ch.expiresAt.getTime() < Date.now()) {
// //       throw new BadRequestError("This OTP has expired. Send a new one.");
// //     }
// //     if (ch.verifiedAt) return { verified: true };
// //     if (ch.attempts >= OTP_MAX_ATTEMPTS) {
// //       throw new ForbiddenError("Too many wrong OTPs. Send a new one.");
// //     }
// //     await ch.increment("attempts");
// //     const expected = sha256Hex(`${ch.id}:${ch.phone}:${dto.code}`);
// //     if (!ch.codeHash || !safeEqualHex(expected, ch.codeHash)) {
// //       const left = OTP_MAX_ATTEMPTS - (ch.attempts + 1);
// //       await this.audit(
// //         actor,
// //         "otp_wrong",
// //         "Wrong migration OTP entered",
// //         { challengeId: ch.id },
// //         ch.locationId,
// //       );
// //       throw new BadRequestError(
// //         left > 0
// //           ? `Wrong OTP. ${left} attempt(s) left.`
// //           : "Wrong OTP. Send a new one.",
// //       );
// //     }
// //     await ch.update({ verifiedAt: new Date() });
// //     await this.audit(
// //       actor,
// //       "otp_verified",
// //       "Migration OTP verified",
// //       { challengeId: ch.id },
// //       ch.locationId,
// //     );
// //     return { verified: true };
// //   }

// //   // Loads an OTP challenge that is verified, unused, and bound to this exact
// //   // user + phone + branch. Returns null (preview) or throws (execute).
// //   private async loadUsableOtp(
// //     actor: MigrationActor,
// //     challengeId: string,
// //     phone: string,
// //     locationId: string,
// //     strict: boolean,
// //   ) {
// //     const fail = (msg: string) => {
// //       if (strict) throw new ForbiddenError(msg);
// //       return null;
// //     };
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id: challengeId, tenantId: actor.tenantId, purpose: "otp" },
// //     });
// //     if (!ch) return fail("OTP not found. Send and verify an OTP first.");
// //     if (ch.actingUserId !== actor.userId)
// //       return fail("This OTP was requested by someone else.");
// //     if (ch.phone !== phone)
// //       return fail("This OTP was sent to a different phone number.");
// //     if (ch.locationId !== locationId)
// //       return fail("This OTP was requested at a different branch.");
// //     if (!ch.verifiedAt)
// //       return fail("Enter the OTP the customer received first.");
// //     if (ch.consumedAt)
// //       return fail("This OTP was already used. Send a new one.");
// //     if (
// //       ch.verifiedAt.getTime() <
// //       Date.now() - OTP_VERIFIED_WINDOW_MIN * 60_000
// //     ) {
// //       return fail("This OTP check has expired. Send a new OTP.");
// //     }
// //     return ch;
// //   }

// //   // ------------------------------------------------------------------
// //   // Second-person approval (own username + password, checked here)
// //   // ------------------------------------------------------------------
// //   async createApproval(actor: MigrationActor, dto: LegacyApprovalDTO) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const analysis = this.analyze(
// //       eff,
// //       actor,
// //       dto.locationId,
// //       payloads,
// //       dto.phone,
// //     );
// //     if (!analysis.needs.approval) {
// //       throw new BadRequestError("No approval is needed for this migration");
// //     }
// //     if (analysis.needs.reason && !dto.reason) {
// //       throw new BadRequestError(
// //         "Write the reason for this approval (at least 10 characters)",
// //       );
// //     }

// //     // Lock-out: too many wrong passwords from this cashier or for this name.
// //     const since = new Date(Date.now() - APPROVAL_FAIL_WINDOW_MIN * 60_000);
// //     const uname = dto.approverUsername.trim().toLowerCase().slice(0, 140);
// //     const [byActor, byName] = await Promise.all([
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "approval_fail",
// //           actingUserId: actor.userId,
// //           createdAt: { [Op.gte]: since },
// //         },
// //       }),
// //       LegacyMigrationChallenge.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           purpose: "approval_fail",
// //           ref: uname,
// //           createdAt: { [Op.gte]: since },
// //         },
// //       }),
// //     ]);
// //     if (byActor >= APPROVAL_MAX_FAILS || byName >= APPROVAL_MAX_FAILS) {
// //       throw new ForbiddenError(
// //         "Too many wrong approval attempts. Wait 15 minutes.",
// //       );
// //     }

// //     const recordFail = async (why: string) => {
// //       await LegacyMigrationChallenge.create({
// //         id: uuidv4(),
// //         tenantId: actor.tenantId,
// //         purpose: "approval_fail",
// //         phone: null,
// //         codeHash: null,
// //         attempts: 0,
// //         subjectHash: null,
// //         actingUserId: actor.userId,
// //         approverId: null,
// //         locationId: dto.locationId,
// //         ref: uname,
// //         reason: why.slice(0, 200),
// //         expiresAt: new Date(Date.now() + APPROVAL_FAIL_WINDOW_MIN * 60_000),
// //         verifiedAt: null,
// //         consumedAt: null,
// //       } as any);
// //       await this.audit(
// //         actor,
// //         "approval_failed",
// //         "Migration approval failed",
// //         { why },
// //         dto.locationId,
// //       );
// //     };

// //     const approver = await userRepository.findByUsernameWithRole(
// //       dto.approverUsername.trim(),
// //     );
// //     const generic =
// //       "Approver username or password is wrong, or they are not allowed to approve here.";
// //     if (
// //       !approver ||
// //       !approver.isActive ||
// //       approver.tenantId !== actor.tenantId
// //     ) {
// //       await recordFail("unknown_or_inactive");
// //       throw new ForbiddenError(generic);
// //     }
// //     if (!bcrypt.compareSync(dto.approverPassword, approver.passwordHash)) {
// //       await recordFail("bad_password");
// //       throw new ForbiddenError(generic);
// //     }
// //     const roleName: string | undefined = (approver as any).Role?.name;
// //     if (!roleName || !ADMIN_ROLES.includes(roleName)) {
// //       await recordFail("role_not_allowed");
// //       throw new ForbiddenError(generic);
// //     }
// //     if (roleName === "location_admin") {
// //       const locs = await userRepository.getLocationIds(approver.id);
// //       if (!locs.includes(dto.locationId)) {
// //         await recordFail("no_branch_access");
// //         throw new ForbiddenError(generic);
// //       }
// //     }
// //     if (approver.id === actor.userId) {
// //       await recordFail("self_approval");
// //       throw new ForbiddenError(
// //         "You cannot approve your own migration. Ask a different Store Manager.",
// //       );
// //     }

// //     const id = uuidv4();
// //     await LegacyMigrationChallenge.create({
// //       id,
// //       tenantId: actor.tenantId,
// //       purpose: "approval",
// //       phone: analysis.givenPhone,
// //       codeHash: null,
// //       attempts: 0,
// //       subjectHash: analysis.subjectHash,
// //       actingUserId: actor.userId,
// //       approverId: approver.id,
// //       locationId: dto.locationId,
// //       ref: null,
// //       reason: dto.reason ?? null,
// //       expiresAt: new Date(Date.now() + APPROVAL_TTL_MIN * 60_000),
// //       verifiedAt: new Date(),
// //       consumedAt: null,
// //     } as any);
// //     await this.audit(
// //       actor,
// //       "approval_granted",
// //       "Migration approved by a second person",
// //       {
// //         challengeId: id,
// //         approverId: approver.id,
// //         jtis: payloads.map((p) => p.jti),
// //       },
// //       dto.locationId,
// //     );
// //     return {
// //       approvalChallengeId: id,
// //       approverName: approver.name,
// //       expiresInSeconds: APPROVAL_TTL_MIN * 60,
// //     };
// //   }

// //   private async loadUsableApproval(
// //     actor: MigrationActor,
// //     id: string,
// //     subjectHash: string,
// //     locationId: string,
// //   ) {
// //     const ch = await LegacyMigrationChallenge.findOne({
// //       where: { id, tenantId: actor.tenantId, purpose: "approval" },
// //     });
// //     if (!ch || ch.actingUserId !== actor.userId)
// //       throw new ForbiddenError(
// //         "Approval not found. Ask the manager to approve again.",
// //       );
// //     if (ch.consumedAt)
// //       throw new ForbiddenError("This approval was already used.");
// //     if (ch.expiresAt.getTime() < Date.now())
// //       throw new ForbiddenError(
// //         "This approval expired. Ask the manager to approve again.",
// //       );
// //     if (ch.locationId !== locationId)
// //       throw new ForbiddenError(
// //         "This approval was given at a different branch.",
// //       );
// //     if (ch.subjectHash !== subjectHash) {
// //       throw new ForbiddenError(
// //         "The cards, amount or phone changed after approval. Ask the manager to approve again.",
// //       );
// //     }
// //     return ch;
// //   }

// //   // ------------------------------------------------------------------
// //   // The gate used by CardService.migrateLegacyCustomer
// //   // ------------------------------------------------------------------
// //   async gate(
// //     actor: MigrationActor,
// //     data: {
// //       locationId: string;
// //       phone: string;
// //       rfidUid: string;
// //       legacyMainBalance?: number;
// //       legacyBonusBalance?: number;
// //       legacyTicketBalance?: number;
// //       migrationCodes?: string[];
// //       otpChallengeId?: string;
// //       approvalChallengeId?: string;
// //       idProof?: IdProof;
// //       reason?: string;
// //     },
// //   ): Promise<GateResult> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") return { kind: "typed" };

// //     const codes = data.migrationCodes ?? [];

// //     if (eff.mode === "shadow") {
// //       // Accept the typed body exactly as today; only LOG what would differ.
// //       try {
// //         const typedTotal =
// //           (data.legacyMainBalance ?? 0) + (data.legacyBonusBalance ?? 0);
// //         if (codes.length === 0) {
// //           await this.audit(
// //             actor,
// //             "shadow_no_code",
// //             "Shadow: typed migration without a code",
// //             {
// //               typedMain: data.legacyMainBalance ?? 0,
// //               typedBonus: data.legacyBonusBalance ?? 0,
// //               typedTickets: data.legacyTicketBalance ?? 0,
// //             },
// //             data.locationId,
// //           );
// //         } else {
// //           const payloads = this.verifyAll(eff, codes);
// //           const a = this.analyze(
// //             eff,
// //             actor,
// //             data.locationId,
// //             payloads,
// //             data.phone,
// //           );
// //           const claims = await this.findActiveClaims(
// //             actor.tenantId,
// //             eff.sourceLabel,
// //             a.recordKeys,
// //           );
// //           await this.audit(
// //             actor,
// //             "shadow_compare",
// //             "Shadow: typed vs signed amounts",
// //             {
// //               typedTotal,
// //               signedTotal: a.totalValue,
// //               mismatch:
// //                 typedTotal !== a.totalValue ||
// //                 (data.legacyTicketBalance ?? 0) !== a.tickets,
// //               alreadyClaimed: claims.length > 0,
// //               phoneState: a.phoneState,
// //               wouldNeed: a.needs,
// //             },
// //             data.locationId,
// //           );
// //         }
// //       } catch (err) {
// //         await this.audit(
// //           actor,
// //           "shadow_error",
// //           "Shadow: code could not be verified",
// //           {
// //             error: (err as Error).message?.slice(0, 200),
// //           },
// //           data.locationId,
// //         );
// //       }
// //       return { kind: "typed" };
// //     }

// //     // ---------------------------- enforce ----------------------------
// //     if (codes.length === 0) {
// //       await this.audit(
// //         actor,
// //         "rejected_no_code",
// //         "Rejected: migration without a code",
// //         {},
// //         data.locationId,
// //       );
// //       throw new BadRequestError(
// //         "Balances now come from the old card. Tap the old card in the lookup app and press 'Send to GameOn'.",
// //       );
// //     }
// //     if (
// //       (data.legacyMainBalance ?? 0) > 0 ||
// //       (data.legacyBonusBalance ?? 0) > 0 ||
// //       (data.legacyTicketBalance ?? 0) > 0
// //     ) {
// //       await this.audit(
// //         actor,
// //         "rejected_typed_balance",
// //         "Rejected: balances were typed",
// //         {},
// //         data.locationId,
// //       );
// //       throw new BadRequestError(
// //         "Balances cannot be typed. They come from the signed old-card code.",
// //       );
// //     }
// //     this.assertNewUid(eff, data.rfidUid);

// //     const payloads = this.verifyAll(eff, codes);
// //     const a = this.analyze(eff, actor, data.locationId, payloads, data.phone);
// //     if (!a.givenPhone)
// //       throw new BadRequestError("Enter a valid 10-digit phone number");

// //     // Retry of the very same request? Return the original instead of failing.
// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       a.recordKeys,
// //     );
// //     if (claims.length > 0) {
// //       const sameGroup =
// //         claims.length === a.recordKeys.length &&
// //         new Set(claims.map((c) => c.groupId)).size === 1 &&
// //         claims.every((c) => c.claimedBy === actor.userId);
// //       if (sameGroup) {
// //         const c = claims[0];
// //         if (c.customerId && c.cardId) {
// //           return {
// //             kind: "replay",
// //             customerId: c.customerId,
// //             cardId: c.cardId,
// //             walletTransactionId: c.walletTransactionId,
// //           };
// //         }
// //       }
// //       await this.audit(
// //         actor,
// //         "rejected_already_claimed",
// //         "Rejected: old card already migrated",
// //         {
// //           jtis: payloads.map((p) => p.jti),
// //         },
// //         data.locationId,
// //       );
// //       throw new ConflictError(
// //         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
// //       );
// //     }

// //     // ---- required checks ----
// //     let otpCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.otp) {
// //       if (!data.otpChallengeId) {
// //         throw new ForbiddenError(
// //           `An OTP to the customer's phone is required. ${a.reasons[0] ?? ""}`.trim(),
// //         );
// //       }
// //       otpCh = await this.loadUsableOtp(
// //         actor,
// //         data.otpChallengeId,
// //         a.givenPhone,
// //         data.locationId,
// //         true,
// //       );
// //     }
// //     let apprCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.approval) {
// //       if (!data.approvalChallengeId) {
// //         throw new ForbiddenError(
// //           `A second person's approval is required. ${a.reasons.find((r) => /approv/i.test(r)) ?? ""}`.trim(),
// //         );
// //       }
// //       apprCh = await this.loadUsableApproval(
// //         actor,
// //         data.approvalChallengeId,
// //         a.subjectHash,
// //         data.locationId,
// //       );
// //     }
// //     if (a.needs.idProof && !data.idProof) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const reason = data.reason ?? apprCh?.reason ?? null;
// //     if (a.needs.reason && (!reason || reason.length < 10)) {
// //       throw new BadRequestError("Write the reason (at least 10 characters).");
// //     }

// //     const groupId = uuidv4();
// //     const primaryKey = payloads[0].recordKey;
// //     const approvedBy =
// //       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);

// //     const prepared: PreparedMigration = {
// //       kind: "verified",
// //       main: a.main,
// //       bonus: a.bonus,
// //       tickets: a.tickets,
// //       primaryKey,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         await this.persistClaims(tx, actor, {
// //           kind: "verified",
// //           payloads,
// //           groupId,
// //           locationId: data.locationId,
// //           ids,
// //           approvedBy,
// //           reason,
// //           a,
// //           data,
// //           otpCh,
// //           apprCh,
// //         });
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "claimed",
// //           `Migrated ${payloads.length} old card(s) (₹${a.totalValue})`,
// //           {
// //             groupId,
// //             jtis: payloads.map((p) => p.jti),
// //             total: a.totalValue,
// //             tickets: a.tickets,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //             noCard: a.noCard,
// //             phoneState: a.phoneState,
// //             otp: !!otpCh,
// //             approvedBy,
// //             selfWaived: a.waivedApproval,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //     return { kind: "prepared", prepared };
// //   }

// //   // ------------------------------------------------------------------
// //   // Manual override (no record / stale data) - admin roles only
// //   // ------------------------------------------------------------------
// //   async prepareManual(
// //     actor: MigrationActor,
// //     dto: LegacyManualDTO,
// //   ): Promise<PreparedMigration> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Turn on legacy migration checks first. While they are off, use the normal migration screen.",
// //       );
// //     }
// //     // A cashier can NEVER do this, whatever the settings say.
// //     if (
// //       !ADMIN_ROLES.includes(actor.role) ||
// //       !eff.manualRoles.includes(actor.role)
// //     ) {
// //       throw new ForbiddenError(
// //         "Only a Store Manager or the super admin can do a manual migration",
// //       );
// //     }
// //     this.assertLocation(actor, dto.locationId);
// //     this.assertNewUid(eff, dto.rfidUid);
// //     const total = dto.mainBalance + dto.bonusBalance;
// //     if (total <= 0 && dto.ticketBalance <= 0) {
// //       throw new BadRequestError("Enter a balance to migrate");
// //     }
// //     if (
// //       actor.role !== "tenant_super_admin" &&
// //       eff.manualMax !== null &&
// //       total > eff.manualMax
// //     ) {
// //       throw new ForbiddenError(
// //         `A Store Manager can migrate at most ₹${eff.manualMax} manually. Ask the super admin.`,
// //       );
// //     }
// //     if (
// //       eff.noCardIdCheckAbove !== null &&
// //       total >= eff.noCardIdCheckAbove &&
// //       !dto.idProof
// //     ) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const groupId = uuidv4();
// //     const key = `manual:${uuidv4()}`;
// //     return {
// //       kind: "manual",
// //       main: dto.mainBalance,
// //       bonus: dto.bonusBalance,
// //       tickets: dto.ticketBalance,
// //       primaryKey: dto.oldReference ? dto.oldReference.slice(0, 100) : key,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         try {
// //           await LegacyMigrationClaim.create(
// //             {
// //               id: uuidv4(),
// //               tenantId: actor.tenantId,
// //               locationId: dto.locationId,
// //               sourceLabel: eff.sourceLabel,
// //               recordKey: key,
// //               oldRfid: null,
// //               jti: null,
// //               kind: "manual",
// //               amountMain: dto.mainBalance.toFixed(2),
// //               amountBonus: dto.bonusBalance.toFixed(2),
// //               amountTickets: dto.ticketBalance,
// //               customerId: ids.customerId,
// //               cardId: ids.cardId,
// //               walletTransactionId: ids.walletTransactionId,
// //               groupId,
// //               claimedBy: actor.userId,
// //               approvedBy: null,
// //               reason: dto.reason,
// //               status: "active",
// //               meta: {
// //                 idProof: dto.idProof ?? null,
// //                 oldReference: dto.oldReference ?? null,
// //               },
// //             } as any,
// //             { transaction: tx },
// //           );
// //         } catch (e) {
// //           throw this.mapUnique(e);
// //         }
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "manual_override",
// //           `Manual migration ₹${total} - ${dto.reason}`.slice(0, 300),
// //           {
// //             groupId,
// //             total,
// //             tickets: dto.ticketBalance,
// //             reason: dto.reason,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // Adding another old card later to an already-migrated customer
// //   // ------------------------------------------------------------------
// //   async prepareAdditional(
// //     actor: MigrationActor,
// //     card: {
// //       id: string;
// //       customerId: string | null;
// //       issuedLocationId: string | null;
// //     },
// //     customerPhone: string,
// //     dto: {
// //       codes: string[];
// //       phone: string;
// //       otpChallengeId?: string;
// //       approvalChallengeId?: string;
// //       idProof?: IdProof;
// //       reason?: string;
// //     },
// //   ): Promise<PreparedMigration & { locationId: string }> {
// //     const eff = await this.getEffective(actor.tenantId);
// //     if (eff.mode === "off") {
// //       throw new BadRequestError(
// //         "Legacy migration checks are switched off for this company",
// //       );
// //     }
// //     if (!card.customerId || !card.issuedLocationId) {
// //       throw new BadRequestError("This card has no customer yet");
// //     }
// //     const locationId = card.issuedLocationId;
// //     this.assertLocation(actor, locationId);

// //     const prior = await LegacyMigrationClaim.count({
// //       where: {
// //         tenantId: actor.tenantId,
// //         customerId: card.customerId,
// //         status: "active",
// //       },
// //     });
// //     if (prior === 0) {
// //       throw new BadRequestError(
// //         "This customer has no migrated old card yet. Use the normal migration screen.",
// //       );
// //     }

// //     const payloads = this.verifyAll(eff, dto.codes);
// //     const a = this.analyze(eff, actor, locationId, payloads, dto.phone);
// //     const storedPhone = normalizePhone(customerPhone);
// //     const phoneDiffers = !storedPhone || storedPhone !== a.givenPhone;
// //     if (phoneDiffers) {
// //       a.needs.otp = true;
// //       a.needs.approval = true;
// //       a.reasons.push(
// //         "This phone differs from the number saved on the customer. Confirm with an OTP and a second person's approval.",
// //       );
// //       if (ADMIN_ROLES.includes(actor.role) && !a.noCard) {
// //         a.needs.approval = false;
// //         a.waivedApproval = true;
// //       }
// //     }
// //     const claims = await this.findActiveClaims(
// //       actor.tenantId,
// //       eff.sourceLabel,
// //       a.recordKeys,
// //     );
// //     if (claims.length) {
// //       throw new ConflictError(
// //         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
// //       );
// //     }

// //     let otpCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.otp) {
// //       if (!dto.otpChallengeId || !a.givenPhone)
// //         throw new ForbiddenError("An OTP to the customer's phone is required.");
// //       otpCh = await this.loadUsableOtp(
// //         actor,
// //         dto.otpChallengeId,
// //         a.givenPhone,
// //         locationId,
// //         true,
// //       );
// //     }
// //     let apprCh: LegacyMigrationChallenge | null = null;
// //     if (a.needs.approval) {
// //       if (!dto.approvalChallengeId)
// //         throw new ForbiddenError("A second person's approval is required.");
// //       apprCh = await this.loadUsableApproval(
// //         actor,
// //         dto.approvalChallengeId,
// //         a.subjectHash,
// //         locationId,
// //       );
// //     }
// //     if (a.needs.idProof && !dto.idProof) {
// //       throw new BadRequestError(
// //         "Enter the ID-proof note (type and last 4 characters).",
// //       );
// //     }
// //     const reason = dto.reason ?? apprCh?.reason ?? null;
// //     if (a.needs.reason && (!reason || reason.length < 10)) {
// //       throw new BadRequestError("Write the reason (at least 10 characters).");
// //     }

// //     const groupId = uuidv4();
// //     const approvedBy =
// //       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);
// //     return {
// //       kind: "additional",
// //       locationId,
// //       main: a.main,
// //       bonus: a.bonus,
// //       tickets: a.tickets,
// //       primaryKey: payloads[0].recordKey,
// //       groupId,
// //       persist: async (tx, ids) => {
// //         await this.persistClaims(tx, actor, {
// //           kind: "verified",
// //           payloads,
// //           groupId,
// //           locationId,
// //           ids,
// //           approvedBy,
// //           reason,
// //           a,
// //           data: { idProof: dto.idProof },
// //           otpCh,
// //           apprCh,
// //           additional: true,
// //         });
// //       },
// //       afterCommit: async (ids) => {
// //         await this.audit(
// //           actor,
// //           "claimed_additional",
// //           `Added ${payloads.length} more old card(s) (₹${a.totalValue})`,
// //           {
// //             groupId,
// //             jtis: payloads.map((p) => p.jti),
// //             total: a.totalValue,
// //             customerId: ids.customerId,
// //             cardId: ids.cardId,
// //             noCard: a.noCard,
// //           },
// //           ids.locationId,
// //           ids.customerId,
// //         );
// //         await this.velocityFlag(actor, eff, ids.locationId);
// //       },
// //     };
// //   }

// //   // ------------------------------------------------------------------
// //   // Shared persistence (inside the caller's DB transaction)
// //   // ------------------------------------------------------------------
// //   private mapUnique(e: unknown): Error {
// //     if (e instanceof UniqueConstraintError) {
// //       return new ConflictError(
// //         "This old card was just migrated by someone else. It cannot be migrated twice.",
// //       );
// //     }
// //     return e as Error;
// //   }

// //   private async persistClaims(
// //     tx: Transaction,
// //     actor: MigrationActor,
// //     p: {
// //       kind: "verified";
// //       payloads: LegacyCodePayload[];
// //       groupId: string;
// //       locationId: string;
// //       ids: { customerId: string; cardId: string; walletTransactionId: string };
// //       approvedBy: string | null;
// //       reason: string | null;
// //       a: Analysis;
// //       data: { idProof?: IdProof; rfidUid?: string };
// //       otpCh: LegacyMigrationChallenge | null;
// //       apprCh: LegacyMigrationChallenge | null;
// //       additional?: boolean;
// //     },
// //   ) {
// //     const eff = await this.getEffective(actor.tenantId);
// //     for (const pl of p.payloads) {
// //       try {
// //         await LegacyMigrationClaim.create(
// //           {
// //             id: uuidv4(),
// //             tenantId: actor.tenantId,
// //             locationId: p.locationId,
// //             sourceLabel: eff.sourceLabel,
// //             recordKey: pl.recordKey,
// //             oldRfid: normalizeUid(pl.oldRfid).slice(0, 50),
// //             jti: pl.jti,
// //             kind: "verified",
// //             amountMain: pl.main.toFixed(2),
// //             amountBonus: pl.bonus.toFixed(2),
// //             amountTickets: pl.tickets,
// //             customerId: p.ids.customerId,
// //             cardId: p.ids.cardId,
// //             walletTransactionId: p.ids.walletTransactionId,
// //             groupId: p.groupId,
// //             claimedBy: actor.userId,
// //             approvedBy: p.approvedBy,
// //             reason: p.reason,
// //             status: "active",
// //             meta: {
// //               inputSource: pl.inputSource ?? null,
// //               issuedBy: pl.issuedBy ?? null,
// //               flags: pl.flags,
// //               noCard: p.a.noCard,
// //               phoneState: p.a.phoneState,
// //               dormant: p.a.dormant,
// //               otpChallengeId: p.otpCh?.id ?? null,
// //               approvalChallengeId: p.apprCh?.id ?? null,
// //               selfWaivedApproval: p.a.waivedApproval,
// //               idProof: p.data.idProof ?? null,
// //               additional: !!p.additional,
// //               cardCount: p.payloads.length,
// //             },
// //           } as any,
// //           { transaction: tx },
// //         );
// //       } catch (e) {
// //         throw this.mapUnique(e);
// //       }
// //     }
// //     // Each OTP / approval can be used exactly once. The conditional UPDATE
// //     // inside the transaction also stops two requests racing on one challenge.
// //     for (const ch of [p.otpCh, p.apprCh]) {
// //       if (!ch) continue;
// //       const [count] = await LegacyMigrationChallenge.update(
// //         { consumedAt: new Date() },
// //         { where: { id: ch.id, consumedAt: null } as any, transaction: tx },
// //       );
// //       if (count !== 1) {
// //         throw new ConflictError(
// //           "This OTP or approval was already used. Start again.",
// //         );
// //       }
// //     }
// //   }

// //   // Flags, never blocks: many migrations by one person in a short time.
// //   private async velocityFlag(
// //     actor: MigrationActor,
// //     eff: EffectiveSettings,
// //     locationId: string,
// //   ) {
// //     try {
// //       const hour = await LegacyMigrationClaim.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           claimedBy: actor.userId,
// //           claimedAt: { [Op.gte]: new Date(Date.now() - 3_600_000) },
// //         },
// //       });
// //       const day = await LegacyMigrationClaim.count({
// //         where: {
// //           tenantId: actor.tenantId,
// //           claimedBy: actor.userId,
// //           claimedAt: { [Op.gte]: new Date(Date.now() - 86_400_000) },
// //         },
// //       });
// //       if (hour > eff.velocityHour || day > eff.velocityDay) {
// //         logger.warn("[LegacyMigration] velocity flag", {
// //           userId: actor.userId,
// //           hour,
// //           day,
// //         });
// //         await this.audit(
// //           actor,
// //           "velocity_flag",
// //           `Many migrations by one user (${hour}/hr, ${day}/day)`,
// //           {
// //             hour,
// //             day,
// //             limitHour: eff.velocityHour,
// //             limitDay: eff.velocityDay,
// //           },
// //           locationId,
// //         );
// //       }
// //     } catch {
// //       /* flags are best-effort */
// //     }
// //   }

// //   private async audit(
// //     actor: MigrationActor,
// //     event: string,
// //     summary: string,
// //     meta: Record<string, unknown>,
// //     locationId?: string | null,
// //     action: "create" | "settings_change" | string = "create",
// //     entityId?: string | null,
// //   ) {
// //     // audit_logs.action is a DB ENUM we must not alter, so the real event name
// //     // goes in meta.event with entityType "legacy_migration".
// //     const enumAction =
// //       action === "settings_change" ? "settings_change" : "create";
// //     await auditLogService.log({
// //       tenantId: actor.tenantId,
// //       locationId: locationId ?? null,
// //       actorId: actor.userId,
// //       actorRole: actor.role,
// //       action: enumAction,
// //       entityType: "legacy_migration",
// //       entityId: entityId ?? null,
// //       summary: summary.slice(0, 300),
// //       meta: { event, ...meta },
// //     });
// //   }

// //   // Used by the card service for "tenant exists" style sanity checks.
// //   async tenantExists(tenantId: string) {
// //     return !!(await Tenant.findByPk(tenantId));
// //   }
// // }

// // export default new LegacyMigrationService();

// // services/legacyMigration.service.ts
// //
// // Secure legacy-card migration. The cashier never types a balance: it comes
// // from a SIGNED code issued by the legacy lookup app when the OLD card is
// // tapped (or, for a customer who did not bring the card, when a Store Manager
// // finds the record by the exact phone number). This service verifies those
// // codes and decides which extra checks the migration needs:
// //
// //   card in hand, phone matches  -> migrate instantly, any amount, no OTP
// //   card in hand, new/junk phone -> OTP to the phone being recorded
// //   NO card ("noCard" code)      -> OTP always, + approval / ID note by amount
// //   two cards, different phones  -> OTP + a Store Manager approval with reason
// //
// // IMPORTANT (also said in the UI): a phone number that someone merely SAYS is
// // not proof. It is only compared with the hash inside the signed code, and the
// // OTP proves the person holds that phone.
// //
// // With mode "off" (the default, and when no settings row exists) nothing in
// // this file changes the existing migration behaviour.
// import { isBranchScopedAdmin } from "../constants/roles.registry";
// import crypto from "crypto";
// import bcrypt from "bcryptjs";
// import { Op, Transaction, UniqueConstraintError } from "sequelize";
// import { v4 as uuidv4 } from "uuid";
// import LegacyMigrationSettings, {
//   LegacyMigrationMode,
// } from "../db/models/legacyMigrationSettings";
// import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// import LegacyMigrationChallenge from "../db/models/legacyMigrationChallenge";
// import Tenant from "../db/models/tenant";
// import { userRepository } from "../repositories/user.repository";
// import whatsappService from "./whatsapp.service";
// import smsService from "./sms.service";
// import auditLogService from "./auditLog.service";
// import logger from "../config/logger.config";
// import { encryptSecret, decryptSecret } from "../utils/crypto.util";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   LegacyCodePayload,
//   verifyLegacyCode,
//   codeFailureMessage,
//   cleanCodeInput,
//   normalizePhone,
//   phoneHash,
//   safeEqualHex,
//   maskPhone,
//   maskRfid,
//   logFingerprint,
//   sha256Hex,
//   safeRegex,
//   normalizeUid,
// } from "../utils/legacyMigrationCode.util";
// import {
//   LegacyApprovalDTO,
//   LegacyManualDTO,
//   LegacyPreviewDTO,
//   LegacySendOtpDTO,
//   LegacySettingsDTO,
//   LegacyVerifyOtpDTO,
// } from "../dto/legacyMigration.dto";

// export interface MigrationActor {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// export interface EffectiveSettings {
//   mode: LegacyMigrationMode;
//   secret: string | null;
//   sourceLabel: string;
//   codeTtlMin: number;
//   maxCards: number;
//   requirePhoneMatch: boolean;
//   oldUidRe: RegExp | null;
//   newUidRe: RegExp | null;
//   otpAbove: number | null;
//   approvalAbove: number | null;
//   idCheckAbove: number | null;
//   noCardApprovalAbove: number | null;
//   noCardIdCheckAbove: number | null;
//   dormantDays: number;
//   dormantAbove: number | null;
//   manualMax: number | null;
//   manualRoles: string[];
//   otpTemplate: string | null;
//   velocityHour: number;
//   velocityDay: number;
// }

// export interface IdProof {
//   type: string;
//   last4: string;
// }

// export interface PreparedMigration {
//   kind: "verified" | "manual" | "additional";
//   main: number;
//   bonus: number;
//   tickets: number;
//   // Stored in Customer.legacyGuid (STRING(100)) - the primary record key.
//   primaryKey: string;
//   groupId: string;
//   // Runs INSIDE the migration transaction, after customer/card/wallet rows
//   // exist. Writes the claim rows and consumes the OTP / approval challenges.
//   persist: (
//     tx: Transaction,
//     ids: { customerId: string; cardId: string; walletTransactionId: string },
//   ) => Promise<void>;
//   // Runs after commit. Audit + velocity flags. Never throws.
//   afterCommit: (ids: {
//     customerId: string;
//     cardId: string;
//     locationId: string;
//   }) => Promise<void>;
// }

// export type GateResult =
//   | { kind: "typed" }
//   | {
//       kind: "replay";
//       customerId: string;
//       cardId: string;
//       walletTransactionId: string | null;
//     }
//   | { kind: "prepared"; prepared: PreparedMigration };

// interface Analysis {
//   payloads: LegacyCodePayload[];
//   recordKeys: string[];
//   main: number;
//   bonus: number;
//   tickets: number;
//   totalValue: number; // main + bonus (tickets are tokens, not money)
//   noCard: boolean;
//   ambiguous: boolean;
//   typedInput: boolean;
//   dormant: boolean;
//   phoneState: "match" | "mismatch" | "junk" | "mixed" | "unknown";
//   givenPhone: string | null;
//   needs: {
//     otp: boolean;
//     approval: boolean;
//     idProof: boolean;
//     reason: boolean;
//     approvalMustBeDifferentPerson: boolean;
//   };
//   reasons: string[];
//   warnings: string[];
//   waivedApproval: boolean;
//   subjectHash: string;
// }

// const OTP_TTL_MIN = 10;
// const OTP_VERIFIED_WINDOW_MIN = 15;
// const APPROVAL_TTL_MIN = 10;
// const OTP_MAX_ATTEMPTS = 5;
// const APPROVAL_MAX_FAILS = 5;
// const APPROVAL_FAIL_WINDOW_MIN = 15;

// const ADMIN_ROLES = ["tenant_super_admin", "location_admin"];

// const num = (v: unknown): number | null =>
//   v === null || v === undefined || v === "" ? null : Number(v);

// class LegacyMigrationService {
//   // ------------------------------------------------------------------
//   // Settings
//   // ------------------------------------------------------------------
//   async getEffective(tenantId: string): Promise<EffectiveSettings> {
//     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
//     let secret: string | null = null;
//     if (row?.secretEncrypted) {
//       try {
//         secret = decryptSecret(row.secretEncrypted);
//       } catch {
//         logger.error("[LegacyMigration] could not decrypt the signing secret");
//       }
//     }
//     return {
//       mode: row?.mode ?? "off",
//       secret,
//       sourceLabel: row?.sourceLabel ?? "legacy",
//       codeTtlMin: row?.codeTtlMin ?? 15,
//       maxCards: row?.maxCardsPerMigration ?? 5,
//       requirePhoneMatch: row?.requirePhoneMatch ?? true,
//       oldUidRe: safeRegex(row?.oldUidPattern),
//       newUidRe: safeRegex(row?.newUidPattern),
//       otpAbove: num(row?.otpAboveValue),
//       approvalAbove: num(row?.approvalAboveValue),
//       idCheckAbove: num(row?.idCheckAboveValue),
//       noCardApprovalAbove: row ? num(row.noCardApprovalAbove) : 5000,
//       noCardIdCheckAbove: row ? num(row.noCardIdCheckAbove) : 10000,
//       dormantDays: row?.dormantDays ?? 365,
//       dormantAbove: row ? num(row.dormantAboveValue) : 2000,
//       manualMax: row ? num(row.manualOverrideMax) : 20000,
//       manualRoles:
//         Array.isArray(row?.manualOverrideRoles) &&
//         row!.manualOverrideRoles!.length
//           ? row!.manualOverrideRoles!
//           : ["tenant_super_admin", "location_admin"],
//       otpTemplate: row?.otpTemplateName ?? null,
//       velocityHour: row?.velocityPerHour ?? 5,
//       velocityDay: row?.velocityPerDay ?? 25,
//     };
//   }

//   // Safe for the UI: the secret itself is never returned.
//   async getSettingsPublic(tenantId: string) {
//     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
//     const eff = await this.getEffective(tenantId);
//     return {
//       mode: eff.mode,
//       secretSet: !!row?.secretEncrypted,
//       sourceLabel: eff.sourceLabel,
//       codeTtlMin: eff.codeTtlMin,
//       maxCardsPerMigration: eff.maxCards,
//       requirePhoneMatch: eff.requirePhoneMatch,
//       oldUidPattern: row?.oldUidPattern ?? null,
//       newUidPattern: row?.newUidPattern ?? null,
//       otpAboveValue: eff.otpAbove,
//       approvalAboveValue: eff.approvalAbove,
//       idCheckAboveValue: eff.idCheckAbove,
//       noCardApprovalAbove: eff.noCardApprovalAbove,
//       noCardIdCheckAbove: eff.noCardIdCheckAbove,
//       dormantDays: eff.dormantDays,
//       dormantAboveValue: eff.dormantAbove,
//       manualOverrideMax: eff.manualMax,
//       manualOverrideRoles: eff.manualRoles,
//       otpTemplateName: eff.otpTemplate,
//       velocityPerHour: eff.velocityHour,
//       velocityPerDay: eff.velocityDay,
//     };
//   }

//   async updateSettings(actor: MigrationActor, dto: LegacySettingsDTO) {
//     if (actor.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only the super admin can change these settings",
//       );
//     }
//     for (const key of ["oldUidPattern", "newUidPattern"] as const) {
//       const v = dto[key];
//       if (v && !safeRegex(v)) {
//         throw new BadRequestError(`${key} is not a valid pattern`);
//       }
//     }
//     const patch: Record<string, unknown> = {};
//     const changed: string[] = [];
//     for (const [k, v] of Object.entries(dto)) {
//       if (v === undefined || k === "secret") continue;
//       patch[k] = v;
//       changed.push(k);
//     }
//     if (dto.secret) {
//       patch.secretEncrypted = encryptSecret(dto.secret);
//       changed.push("secret"); // the NAME only - never the value
//     }
//     if (dto.mode && dto.mode !== "off") {
//       const existing = await LegacyMigrationSettings.findOne({
//         where: { tenantId: actor.tenantId },
//       });
//       if (!dto.secret && !existing?.secretEncrypted) {
//         throw new BadRequestError(
//           "Set the signing secret before turning migration checks on",
//         );
//       }
//     }
//     patch.updatedBy = actor.userId;

//     const existing = await LegacyMigrationSettings.findOne({
//       where: { tenantId: actor.tenantId },
//     });
//     if (existing) {
//       await existing.update(patch as any);
//     } else {
//       await LegacyMigrationSettings.create({
//         tenantId: actor.tenantId,
//         ...(patch as any),
//       });
//     }
//     await this.audit(
//       actor,
//       "settings_changed",
//       "Legacy migration settings changed",
//       {
//         changed,
//         mode: dto.mode ?? undefined,
//       },
//       null,
//       "settings_change",
//     );
//     return this.getSettingsPublic(actor.tenantId);
//   }

//   // ------------------------------------------------------------------
//   // Code verification + analysis
//   // ------------------------------------------------------------------
//   private verifyAll(
//     eff: EffectiveSettings,
//     rawCodes: string[],
//   ): LegacyCodePayload[] {
//     if (!eff.secret) {
//       throw new BadRequestError(
//         "Legacy migration is not set up (signing secret missing). Ask the super admin.",
//       );
//     }
//     const cleaned = rawCodes.map(cleanCodeInput);
//     if (cleaned.length === 0)
//       throw new BadRequestError("Add at least one migration code");
//     if (cleaned.length > eff.maxCards) {
//       throw new BadRequestError(
//         `You can merge at most ${eff.maxCards} old cards in one migration`,
//       );
//     }
//     if (new Set(cleaned).size !== cleaned.length) {
//       throw new BadRequestError("The same migration code was added twice");
//     }
//     const payloads: LegacyCodePayload[] = [];
//     cleaned.forEach((code, i) => {
//       const res = verifyLegacyCode(code, eff.secret!);
//       if (!res.ok) {
//         logger.warn("[LegacyMigration] code rejected", {
//           reason: res.reason,
//           fp: logFingerprint(code),
//         });
//         throw new BadRequestError(
//           `${cleaned.length > 1 ? `Code ${i + 1}: ` : ""}${codeFailureMessage(res.reason)}`,
//         );
//       }
//       const p = res.payload;
//       if (p.source !== eff.sourceLabel) {
//         throw new BadRequestError(
//           "This code is from a different system, not this company's old software",
//         );
//       }
//       // Company-level freshness (can be shorter than the code's own expiry).
//       const ageSec = Math.floor(Date.now() / 1000) - p.iat;
//       if (ageSec > eff.codeTtlMin * 60 + 60) {
//         throw new BadRequestError(codeFailureMessage("expired"));
//       }
//       if (eff.oldUidRe && !eff.oldUidRe.test(normalizeUid(p.oldRfid))) {
//         throw new BadRequestError(
//           `Card ${maskRfid(p.oldRfid)} does not look like an OLD card id`,
//         );
//       }
//       payloads.push(p);
//     });
//     if (new Set(payloads.map((p) => p.jti)).size !== payloads.length) {
//       throw new BadRequestError("The same migration code was added twice");
//     }
//     if (new Set(payloads.map((p) => p.recordKey)).size !== payloads.length) {
//       throw new BadRequestError(
//         "Two of these codes are for the same old record",
//       );
//     }
//     return payloads;
//   }

//   private parseLegacyDate(s: string | null): Date | null {
//     if (!s) return null;
//     const d = new Date(String(s).replace(" ", "T") + "+05:30");
//     return Number.isNaN(d.getTime()) ? null : d;
//   }

//   private analyze(
//     eff: EffectiveSettings,
//     actor: MigrationActor,
//     locationId: string,
//     payloads: LegacyCodePayload[],
//     givenPhoneRaw: string | undefined | null,
//   ): Analysis {
//     const main = payloads.reduce((a, p) => a + p.main, 0);
//     const bonus = payloads.reduce((a, p) => a + p.bonus, 0);
//     const tickets = payloads.reduce((a, p) => a + p.tickets, 0);
//     const totalValue = main + bonus;
//     const noCard = payloads.some((p) => p.flags?.noCard === true);
//     const ambiguous = payloads.some((p) => p.flags?.ambiguous === true);
//     const typedInput = payloads.some((p) => p.flags?.typedInput === true);

//     const cutoff = Date.now() - eff.dormantDays * 86_400_000;
//     const dormant = payloads.some((p) => {
//       const d = this.parseLegacyDate(p.lastActivity);
//       return d ? d.getTime() < cutoff : false;
//     });

//     const hashes = payloads.map((p) => p.phoneHash);
//     const junk =
//       hashes.some((h) => !h) || payloads.some((p) => p.flags?.junkPhone);
//     const distinct = new Set(hashes.filter((h): h is string => !!h));
//     const mixed = !junk && distinct.size > 1;
//     const givenPhone = normalizePhone(givenPhoneRaw ?? "");

//     let phoneState: Analysis["phoneState"] = "unknown";
//     if (mixed) phoneState = "mixed";
//     else if (junk) phoneState = "junk";
//     else if (givenPhone && eff.secret) {
//       const only = [...distinct][0];
//       phoneState = safeEqualHex(phoneHash(eff.secret, givenPhone), only)
//         ? "match"
//         : "mismatch";
//     }

//     const reasons: string[] = [];
//     const warnings: string[] = [];

//     // ---- OTP ----
//     let otp = false;
//     if (noCard) {
//       otp = true;
//       reasons.push(
//         "The customer did not bring the old card, so an OTP to their phone is required.",
//       );
//     }
//     if (
//       eff.requirePhoneMatch &&
//       (phoneState === "mismatch" ||
//         phoneState === "junk" ||
//         phoneState === "mixed")
//     ) {
//       otp = true;
//       reasons.push(
//         phoneState === "junk"
//           ? "The old record has no valid phone number, so the new number must be confirmed with an OTP."
//           : phoneState === "mixed"
//             ? "The old cards have different phone numbers. Confirm the one number to keep with an OTP."
//             : "This number is different from the one on the old card. Confirm it with an OTP.",
//       );
//     }
//     if (eff.otpAbove !== null && totalValue >= eff.otpAbove) {
//       otp = true;
//       reasons.push(`Balances of ₹${eff.otpAbove} or more need an OTP.`);
//     }

//     // ---- approval ----
//     let approval = false;
//     let mustBeDifferent = false;
//     if (mixed) {
//       approval = true;
//       reasons.push(
//         "Old cards with different phone numbers need a Store Manager's approval with a reason.",
//       );
//     }
//     if (ambiguous) {
//       approval = true;
//       reasons.push(
//         "More than one old record shared this card. A Store Manager must approve.",
//       );
//     }
//     if (eff.approvalAbove !== null && totalValue >= eff.approvalAbove) {
//       approval = true;
//       reasons.push(
//         `Balances of ₹${eff.approvalAbove} or more need a Store Manager's approval.`,
//       );
//     }
//     if (noCard) {
//       mustBeDifferent = true;
//       if (
//         eff.noCardApprovalAbove !== null &&
//         totalValue >= eff.noCardApprovalAbove
//       ) {
//         approval = true;
//         reasons.push(
//           `Without the old card, balances of ₹${eff.noCardApprovalAbove} or more need a second person's approval.`,
//         );
//       }
//       if (
//         dormant &&
//         eff.dormantAbove !== null &&
//         totalValue >= eff.dormantAbove
//       ) {
//         approval = true;
//         reasons.push(
//           `This record has been unused for over ${eff.dormantDays} days, so a second person must approve.`,
//         );
//       }
//     }

//     // Option A: a Store Manager / super admin doing a normal (card in hand)
//     // migration IS the approver, so the extra approval step is waived - but a
//     // written reason is still needed when risk flags were present.
//     let waivedApproval = false;
//     let reasonNeeded = false;
//     if (approval && !noCard && ADMIN_ROLES.includes(actor.role)) {
//       waivedApproval = true;
//       approval = false;
//       reasonNeeded = mixed || ambiguous;
//     } else if (approval) {
//       reasonNeeded = mixed || ambiguous;
//     }

//     // ---- ID proof note ----
//     let idProof = false;
//     if (eff.idCheckAbove !== null && totalValue >= eff.idCheckAbove) {
//       idProof = true;
//       reasons.push(
//         `Balances of ₹${eff.idCheckAbove} or more need an ID-proof note (type + last 4 characters).`,
//       );
//     }
//     if (
//       noCard &&
//       eff.noCardIdCheckAbove !== null &&
//       totalValue >= eff.noCardIdCheckAbove
//     ) {
//       idProof = true;
//       reasons.push(
//         `Without the old card, balances of ₹${eff.noCardIdCheckAbove} or more need an ID-proof note.`,
//       );
//     }

//     if (typedInput) warnings.push("The old card id was typed, not tapped.");
//     if (dormant) warnings.push(`Unused for over ${eff.dormantDays} days.`);
//     if (phoneState === "mismatch")
//       warnings.push("Phone number differs from the old record.");

//     const subject = JSON.stringify({
//       keys: payloads.map((p) => p.recordKey).sort(),
//       v: [main, bonus, tickets],
//       phone: givenPhone,
//       actor: actor.userId,
//       loc: locationId,
//       noCard,
//     });

//     return {
//       payloads,
//       recordKeys: payloads.map((p) => p.recordKey),
//       main,
//       bonus,
//       tickets,
//       totalValue,
//       noCard,
//       ambiguous,
//       typedInput,
//       dormant,
//       phoneState,
//       givenPhone,
//       needs: {
//         otp,
//         approval,
//         idProof,
//         reason: reasonNeeded,
//         approvalMustBeDifferentPerson: mustBeDifferent,
//       },
//       reasons,
//       warnings,
//       waivedApproval,
//       subjectHash: sha256Hex(subject),
//     };
//   }

//   // Throws if any old record was already claimed. A claim by THIS actor with
//   // the same group is reported separately so a retry can return the original.
//   private async findActiveClaims(
//     tenantId: string,
//     sourceLabel: string,
//     keys: string[],
//   ) {
//     return LegacyMigrationClaim.findAll({
//       where: {
//         tenantId,
//         sourceLabel,
//         recordKey: { [Op.in]: keys },
//         status: "active",
//       },
//     });
//   }

//   private assertLocation(actor: MigrationActor, locationId: string) {
//     if (
//       actor.role !== "tenant_super_admin" &&
//       !actor.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only migrate customers at your own branch",
//       );
//     }
//   }

//   private assertNewUid(eff: EffectiveSettings, rfidUid: string | undefined) {
//     if (!rfidUid) return;
//     const uid = normalizeUid(rfidUid);
//     if (eff.oldUidRe && eff.oldUidRe.test(uid)) {
//       throw new BadRequestError(
//         "That is an OLD-system card id. Tap a new GameOn card instead.",
//       );
//     }
//     if (eff.newUidRe && !eff.newUidRe.test(uid)) {
//       throw new BadRequestError(
//         "That card id does not look like a GameOn card. Tap a new GameOn card.",
//       );
//     }
//   }

//   // ------------------------------------------------------------------
//   // Preview (never claims anything)
//   // ------------------------------------------------------------------
//   async preview(actor: MigrationActor, dto: LegacyPreviewDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     this.assertNewUid(eff, dto.rfidUid);
//     const payloads = this.verifyAll(eff, dto.codes);
//     const analysis = this.analyze(
//       eff,
//       actor,
//       dto.locationId,
//       payloads,
//       dto.phone,
//     );

//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       analysis.recordKeys,
//     );
//     if (claims.length) {
//       const first = claims[0];
//       throw new ConflictError(
//         `This old card was already migrated on ${first.claimedAt.toISOString().slice(0, 10)}. It cannot be migrated again.`,
//       );
//     }

//     let otpVerified = false;
//     if (dto.otpChallengeId && analysis.givenPhone) {
//       otpVerified = !!(await this.loadUsableOtp(
//         actor,
//         dto.otpChallengeId,
//         analysis.givenPhone,
//         dto.locationId,
//         false,
//       ));
//     }
//     // Amounts are shown at once when the customer brought the card. For a
//     // no-card migration they appear only AFTER the OTP proves the phone, so
//     // a manager cannot window-shop balances.
//     const reveal = !analysis.noCard || otpVerified;

//     await this.audit(
//       actor,
//       "code_verified",
//       `Verified ${payloads.length} legacy code(s)`,
//       {
//         jtis: payloads.map((p) => p.jti),
//         noCard: analysis.noCard,
//       },
//       dto.locationId,
//     );

//     return {
//       valid: true,
//       cardCount: payloads.length,
//       cards: payloads.map((p) => ({
//         name: p.name,
//         phoneMasked: maskPhone(p.phoneLast3),
//         oldCard: maskRfid(p.oldRfid),
//         lastActivity: p.lastActivity,
//         ...(reveal ? { main: p.main, bonus: p.bonus, tickets: p.tickets } : {}),
//       })),
//       totals: reveal
//         ? {
//             main: analysis.main,
//             bonus: analysis.bonus,
//             tickets: analysis.tickets,
//           }
//         : null,
//       amountsHidden: !reveal,
//       phoneState: analysis.phoneState,
//       noCard: analysis.noCard,
//       required: {
//         otp: analysis.needs.otp,
//         otpVerified,
//         approval: analysis.needs.approval,
//         approvalMustBeDifferentPerson:
//           analysis.needs.approvalMustBeDifferentPerson,
//         idProof: analysis.needs.idProof,
//         reason: analysis.needs.reason,
//       },
//       reasons: analysis.reasons,
//       warnings: analysis.warnings,
//       note: "A phone number someone says out loud is not proof. The OTP is.",
//     };
//   }

//   // ------------------------------------------------------------------
//   // OTP (own table - never the customer-portal OTP store)
//   // ------------------------------------------------------------------
//   async sendOtp(actor: MigrationActor, dto: LegacySendOtpDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     const phone = normalizePhone(dto.phone);
//     if (!phone)
//       throw new BadRequestError("Enter a valid 10-digit mobile number");

//     const now = Date.now();
//     const since = (min: number) => new Date(now - min * 60_000);
//     const [perPhone10, perPhoneDay, perUserHour] = await Promise.all([
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           phone,
//           createdAt: { [Op.gte]: since(10) },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           phone,
//           createdAt: { [Op.gte]: since(1440) },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           actingUserId: actor.userId,
//           createdAt: { [Op.gte]: since(60) },
//         },
//       }),
//     ]);
//     if (perPhone10 >= 3) {
//       throw new ForbiddenError(
//         "Too many OTPs were sent to this number. Wait 10 minutes.",
//       );
//     }
//     if (perPhoneDay >= 10 || perUserHour >= 15) {
//       throw new ForbiddenError(
//         "OTP limit reached. Ask a Store Manager for help.",
//       );
//     }

//     const code = String(crypto.randomInt(100000, 1000000));
//     const id = uuidv4();
//     await LegacyMigrationChallenge.create({
//       id,
//       tenantId: actor.tenantId,
//       purpose: "otp",
//       phone,
//       codeHash: sha256Hex(`${id}:${phone}:${code}`),
//       attempts: 0,
//       subjectHash: null,
//       actingUserId: actor.userId,
//       approverId: null,
//       locationId: dto.locationId,
//       ref: null,
//       reason: null,
//       expiresAt: new Date(now + OTP_TTL_MIN * 60_000),
//       verifiedAt: null,
//       consumedAt: null,
//     } as any);

//     let channel: "whatsapp" | "sms" | null = null;
//     try {
//       await whatsappService.sendOtp(phone, code, eff.otpTemplate);
//       channel = "whatsapp";
//     } catch (err) {
//       // Include the real reason (Meta error text / "not configured") so a failed
//       // OTP can be diagnosed from the server log. No secrets are in this message.
//       logger.warn("[LegacyMigration] WhatsApp OTP failed", {
//         phoneLast3: phone.slice(-3),
//         reason: (err as Error)?.message ?? String(err),
//       });
//       // SMS only if Twilio is actually configured for this deployment.
//       if (
//         process.env.TWILIO_ACCOUNT_SID &&
//         process.env.TWILIO_AUTH_TOKEN &&
//         process.env.TWILIO_FROM_NUMBER
//       ) {
//         try {
//           await smsService.sendOtp(phone, code);
//           channel = "sms";
//         } catch {
//           logger.warn("[LegacyMigration] SMS OTP failed", {
//             phoneLast3: phone.slice(-3),
//           });
//         }
//       }
//     }
//     await this.audit(
//       actor,
//       channel ? "otp_sent" : "otp_send_failed",
//       `OTP ${channel ? "sent" : "could not be sent"} to ***${phone.slice(-3)}`,
//       {
//         challengeId: id,
//         channel,
//         phoneLast3: phone.slice(-3),
//       },
//       dto.locationId,
//     );

//     if (!channel) {
//       throw new BadRequestError(
//         "The OTP could not be delivered (the number may not be on WhatsApp). Try again, or ask a Store Manager.",
//       );
//     }
//     return { challengeId: id, channel, expiresInSeconds: OTP_TTL_MIN * 60 };
//   }

//   async verifyOtp(actor: MigrationActor, dto: LegacyVerifyOtpDTO) {
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id: dto.challengeId, tenantId: actor.tenantId, purpose: "otp" },
//     });
//     if (!ch || ch.actingUserId !== actor.userId) {
//       throw new NotFoundError("OTP request not found. Send a new OTP.");
//     }
//     if (ch.consumedAt)
//       throw new ConflictError("This OTP was already used. Send a new one.");
//     if (ch.expiresAt.getTime() < Date.now()) {
//       throw new BadRequestError("This OTP has expired. Send a new one.");
//     }
//     if (ch.verifiedAt) return { verified: true };
//     if (ch.attempts >= OTP_MAX_ATTEMPTS) {
//       throw new ForbiddenError("Too many wrong OTPs. Send a new one.");
//     }
//     await ch.increment("attempts");
//     const expected = sha256Hex(`${ch.id}:${ch.phone}:${dto.code}`);
//     if (!ch.codeHash || !safeEqualHex(expected, ch.codeHash)) {
//       const left = OTP_MAX_ATTEMPTS - (ch.attempts + 1);
//       await this.audit(
//         actor,
//         "otp_wrong",
//         "Wrong migration OTP entered",
//         { challengeId: ch.id },
//         ch.locationId,
//       );
//       throw new BadRequestError(
//         left > 0
//           ? `Wrong OTP. ${left} attempt(s) left.`
//           : "Wrong OTP. Send a new one.",
//       );
//     }
//     await ch.update({ verifiedAt: new Date() });
//     await this.audit(
//       actor,
//       "otp_verified",
//       "Migration OTP verified",
//       { challengeId: ch.id },
//       ch.locationId,
//     );
//     return { verified: true };
//   }

//   // Loads an OTP challenge that is verified, unused, and bound to this exact
//   // user + phone + branch. Returns null (preview) or throws (execute).
//   private async loadUsableOtp(
//     actor: MigrationActor,
//     challengeId: string,
//     phone: string,
//     locationId: string,
//     strict: boolean,
//   ) {
//     const fail = (msg: string) => {
//       if (strict) throw new ForbiddenError(msg);
//       return null;
//     };
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id: challengeId, tenantId: actor.tenantId, purpose: "otp" },
//     });
//     if (!ch) return fail("OTP not found. Send and verify an OTP first.");
//     if (ch.actingUserId !== actor.userId)
//       return fail("This OTP was requested by someone else.");
//     if (ch.phone !== phone)
//       return fail("This OTP was sent to a different phone number.");
//     if (ch.locationId !== locationId)
//       return fail("This OTP was requested at a different branch.");
//     if (!ch.verifiedAt)
//       return fail("Enter the OTP the customer received first.");
//     if (ch.consumedAt)
//       return fail("This OTP was already used. Send a new one.");
//     if (
//       ch.verifiedAt.getTime() <
//       Date.now() - OTP_VERIFIED_WINDOW_MIN * 60_000
//     ) {
//       return fail("This OTP check has expired. Send a new OTP.");
//     }
//     return ch;
//   }

//   // ------------------------------------------------------------------
//   // Second-person approval (own username + password, checked here)
//   // ------------------------------------------------------------------
//   async createApproval(actor: MigrationActor, dto: LegacyApprovalDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     const payloads = this.verifyAll(eff, dto.codes);
//     const analysis = this.analyze(
//       eff,
//       actor,
//       dto.locationId,
//       payloads,
//       dto.phone,
//     );
//     if (!analysis.needs.approval) {
//       throw new BadRequestError("No approval is needed for this migration");
//     }
//     if (analysis.needs.reason && !dto.reason) {
//       throw new BadRequestError(
//         "Write the reason for this approval (at least 10 characters)",
//       );
//     }

//     // Lock-out: too many wrong passwords from this cashier or for this name.
//     const since = new Date(Date.now() - APPROVAL_FAIL_WINDOW_MIN * 60_000);
//     const uname = dto.approverUsername.trim().toLowerCase().slice(0, 140);
//     const [byActor, byName] = await Promise.all([
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "approval_fail",
//           actingUserId: actor.userId,
//           createdAt: { [Op.gte]: since },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "approval_fail",
//           ref: uname,
//           createdAt: { [Op.gte]: since },
//         },
//       }),
//     ]);
//     if (byActor >= APPROVAL_MAX_FAILS || byName >= APPROVAL_MAX_FAILS) {
//       throw new ForbiddenError(
//         "Too many wrong approval attempts. Wait 15 minutes.",
//       );
//     }

//     const recordFail = async (why: string) => {
//       await LegacyMigrationChallenge.create({
//         id: uuidv4(),
//         tenantId: actor.tenantId,
//         purpose: "approval_fail",
//         phone: null,
//         codeHash: null,
//         attempts: 0,
//         subjectHash: null,
//         actingUserId: actor.userId,
//         approverId: null,
//         locationId: dto.locationId,
//         ref: uname,
//         reason: why.slice(0, 200),
//         expiresAt: new Date(Date.now() + APPROVAL_FAIL_WINDOW_MIN * 60_000),
//         verifiedAt: null,
//         consumedAt: null,
//       } as any);
//       await this.audit(
//         actor,
//         "approval_failed",
//         "Migration approval failed",
//         { why },
//         dto.locationId,
//       );
//     };

//     const approver = await userRepository.findByUsernameWithRole(
//       dto.approverUsername.trim(),
//     );
//     const generic =
//       "Approver username or password is wrong, or they are not allowed to approve here.";
//     if (
//       !approver ||
//       !approver.isActive ||
//       approver.tenantId !== actor.tenantId
//     ) {
//       await recordFail("unknown_or_inactive");
//       throw new ForbiddenError(generic);
//     }
//     if (!bcrypt.compareSync(dto.approverPassword, approver.passwordHash)) {
//       await recordFail("bad_password");
//       throw new ForbiddenError(generic);
//     }
//     const roleName: string | undefined = (approver as any).Role?.name;
//     if (!roleName || !ADMIN_ROLES.includes(roleName)) {
//       await recordFail("role_not_allowed");
//       throw new ForbiddenError(generic);
//     }
//     if (isBranchScopedAdmin(roleName)) {
//       const locs = await userRepository.getLocationIds(approver.id);
//       if (!locs.includes(dto.locationId)) {
//         await recordFail("no_branch_access");
//         throw new ForbiddenError(generic);
//       }
//     }
//     if (approver.id === actor.userId) {
//       await recordFail("self_approval");
//       throw new ForbiddenError(
//         "You cannot approve your own migration. Ask a different Store Manager.",
//       );
//     }

//     const id = uuidv4();
//     await LegacyMigrationChallenge.create({
//       id,
//       tenantId: actor.tenantId,
//       purpose: "approval",
//       phone: analysis.givenPhone,
//       codeHash: null,
//       attempts: 0,
//       subjectHash: analysis.subjectHash,
//       actingUserId: actor.userId,
//       approverId: approver.id,
//       locationId: dto.locationId,
//       ref: null,
//       reason: dto.reason ?? null,
//       expiresAt: new Date(Date.now() + APPROVAL_TTL_MIN * 60_000),
//       verifiedAt: new Date(),
//       consumedAt: null,
//     } as any);
//     await this.audit(
//       actor,
//       "approval_granted",
//       "Migration approved by a second person",
//       {
//         challengeId: id,
//         approverId: approver.id,
//         jtis: payloads.map((p) => p.jti),
//       },
//       dto.locationId,
//     );
//     return {
//       approvalChallengeId: id,
//       approverName: approver.name,
//       expiresInSeconds: APPROVAL_TTL_MIN * 60,
//     };
//   }

//   private async loadUsableApproval(
//     actor: MigrationActor,
//     id: string,
//     subjectHash: string,
//     locationId: string,
//   ) {
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id, tenantId: actor.tenantId, purpose: "approval" },
//     });
//     if (!ch || ch.actingUserId !== actor.userId)
//       throw new ForbiddenError(
//         "Approval not found. Ask the manager to approve again.",
//       );
//     if (ch.consumedAt)
//       throw new ForbiddenError("This approval was already used.");
//     if (ch.expiresAt.getTime() < Date.now())
//       throw new ForbiddenError(
//         "This approval expired. Ask the manager to approve again.",
//       );
//     if (ch.locationId !== locationId)
//       throw new ForbiddenError(
//         "This approval was given at a different branch.",
//       );
//     if (ch.subjectHash !== subjectHash) {
//       throw new ForbiddenError(
//         "The cards, amount or phone changed after approval. Ask the manager to approve again.",
//       );
//     }
//     return ch;
//   }

//   // ------------------------------------------------------------------
//   // The gate used by CardService.migrateLegacyCustomer
//   // ------------------------------------------------------------------
//   async gate(
//     actor: MigrationActor,
//     data: {
//       locationId: string;
//       phone: string;
//       rfidUid: string;
//       legacyMainBalance?: number;
//       legacyBonusBalance?: number;
//       legacyTicketBalance?: number;
//       migrationCodes?: string[];
//       otpChallengeId?: string;
//       approvalChallengeId?: string;
//       idProof?: IdProof;
//       reason?: string;
//     },
//   ): Promise<GateResult> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") return { kind: "typed" };

//     const codes = data.migrationCodes ?? [];

//     if (eff.mode === "shadow") {
//       // Accept the typed body exactly as today; only LOG what would differ.
//       try {
//         const typedTotal =
//           (data.legacyMainBalance ?? 0) + (data.legacyBonusBalance ?? 0);
//         if (codes.length === 0) {
//           await this.audit(
//             actor,
//             "shadow_no_code",
//             "Shadow: typed migration without a code",
//             {
//               typedMain: data.legacyMainBalance ?? 0,
//               typedBonus: data.legacyBonusBalance ?? 0,
//               typedTickets: data.legacyTicketBalance ?? 0,
//             },
//             data.locationId,
//           );
//         } else {
//           const payloads = this.verifyAll(eff, codes);
//           const a = this.analyze(
//             eff,
//             actor,
//             data.locationId,
//             payloads,
//             data.phone,
//           );
//           const claims = await this.findActiveClaims(
//             actor.tenantId,
//             eff.sourceLabel,
//             a.recordKeys,
//           );
//           await this.audit(
//             actor,
//             "shadow_compare",
//             "Shadow: typed vs signed amounts",
//             {
//               typedTotal,
//               signedTotal: a.totalValue,
//               mismatch:
//                 typedTotal !== a.totalValue ||
//                 (data.legacyTicketBalance ?? 0) !== a.tickets,
//               alreadyClaimed: claims.length > 0,
//               phoneState: a.phoneState,
//               wouldNeed: a.needs,
//             },
//             data.locationId,
//           );
//         }
//       } catch (err) {
//         await this.audit(
//           actor,
//           "shadow_error",
//           "Shadow: code could not be verified",
//           {
//             error: (err as Error).message?.slice(0, 200),
//           },
//           data.locationId,
//         );
//       }
//       return { kind: "typed" };
//     }

//     // ---------------------------- enforce ----------------------------
//     if (codes.length === 0) {
//       await this.audit(
//         actor,
//         "rejected_no_code",
//         "Rejected: migration without a code",
//         {},
//         data.locationId,
//       );
//       throw new BadRequestError(
//         "Balances now come from the old card. Tap the old card in the lookup app and press 'Send to GameOn'.",
//       );
//     }
//     if (
//       (data.legacyMainBalance ?? 0) > 0 ||
//       (data.legacyBonusBalance ?? 0) > 0 ||
//       (data.legacyTicketBalance ?? 0) > 0
//     ) {
//       await this.audit(
//         actor,
//         "rejected_typed_balance",
//         "Rejected: balances were typed",
//         {},
//         data.locationId,
//       );
//       throw new BadRequestError(
//         "Balances cannot be typed. They come from the signed old-card code.",
//       );
//     }
//     this.assertNewUid(eff, data.rfidUid);

//     const payloads = this.verifyAll(eff, codes);
//     const a = this.analyze(eff, actor, data.locationId, payloads, data.phone);
//     if (!a.givenPhone)
//       throw new BadRequestError("Enter a valid 10-digit phone number");

//     // Retry of the very same request? Return the original instead of failing.
//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       a.recordKeys,
//     );
//     if (claims.length > 0) {
//       const sameGroup =
//         claims.length === a.recordKeys.length &&
//         new Set(claims.map((c) => c.groupId)).size === 1 &&
//         claims.every((c) => c.claimedBy === actor.userId);
//       if (sameGroup) {
//         const c = claims[0];
//         if (c.customerId && c.cardId) {
//           return {
//             kind: "replay",
//             customerId: c.customerId,
//             cardId: c.cardId,
//             walletTransactionId: c.walletTransactionId,
//           };
//         }
//       }
//       await this.audit(
//         actor,
//         "rejected_already_claimed",
//         "Rejected: old card already migrated",
//         {
//           jtis: payloads.map((p) => p.jti),
//         },
//         data.locationId,
//       );
//       throw new ConflictError(
//         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
//       );
//     }

//     // ---- required checks ----
//     let otpCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.otp) {
//       if (!data.otpChallengeId) {
//         throw new ForbiddenError(
//           `An OTP to the customer's phone is required. ${a.reasons[0] ?? ""}`.trim(),
//         );
//       }
//       otpCh = await this.loadUsableOtp(
//         actor,
//         data.otpChallengeId,
//         a.givenPhone,
//         data.locationId,
//         true,
//       );
//     }
//     let apprCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.approval) {
//       if (!data.approvalChallengeId) {
//         throw new ForbiddenError(
//           `A second person's approval is required. ${a.reasons.find((r) => /approv/i.test(r)) ?? ""}`.trim(),
//         );
//       }
//       apprCh = await this.loadUsableApproval(
//         actor,
//         data.approvalChallengeId,
//         a.subjectHash,
//         data.locationId,
//       );
//     }
//     if (a.needs.idProof && !data.idProof) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const reason = data.reason ?? apprCh?.reason ?? null;
//     if (a.needs.reason && (!reason || reason.length < 10)) {
//       throw new BadRequestError("Write the reason (at least 10 characters).");
//     }

//     const groupId = uuidv4();
//     const primaryKey = payloads[0].recordKey;
//     const approvedBy =
//       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);

//     const prepared: PreparedMigration = {
//       kind: "verified",
//       main: a.main,
//       bonus: a.bonus,
//       tickets: a.tickets,
//       primaryKey,
//       groupId,
//       persist: async (tx, ids) => {
//         await this.persistClaims(tx, actor, {
//           kind: "verified",
//           payloads,
//           groupId,
//           locationId: data.locationId,
//           ids,
//           approvedBy,
//           reason,
//           a,
//           data,
//           otpCh,
//           apprCh,
//         });
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "claimed",
//           `Migrated ${payloads.length} old card(s) (₹${a.totalValue})`,
//           {
//             groupId,
//             jtis: payloads.map((p) => p.jti),
//             total: a.totalValue,
//             tickets: a.tickets,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//             noCard: a.noCard,
//             phoneState: a.phoneState,
//             otp: !!otpCh,
//             approvedBy,
//             selfWaived: a.waivedApproval,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//     return { kind: "prepared", prepared };
//   }

//   // ------------------------------------------------------------------
//   // Manual override (no record / stale data) - admin roles only
//   // ------------------------------------------------------------------
//   async prepareManual(
//     actor: MigrationActor,
//     dto: LegacyManualDTO,
//   ): Promise<PreparedMigration> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Turn on legacy migration checks first. While they are off, use the normal migration screen.",
//       );
//     }
//     // A cashier can NEVER do this, whatever the settings say.
//     if (
//       !ADMIN_ROLES.includes(actor.role) ||
//       !eff.manualRoles.includes(actor.role)
//     ) {
//       throw new ForbiddenError(
//         "Only a Store Manager or the super admin can do a manual migration",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     this.assertNewUid(eff, dto.rfidUid);
//     const total = dto.mainBalance + dto.bonusBalance;
//     if (total <= 0 && dto.ticketBalance <= 0) {
//       throw new BadRequestError("Enter a balance to migrate");
//     }
//     if (
//       actor.role !== "tenant_super_admin" &&
//       eff.manualMax !== null &&
//       total > eff.manualMax
//     ) {
//       throw new ForbiddenError(
//         `A Store Manager can migrate at most ₹${eff.manualMax} manually. Ask the super admin.`,
//       );
//     }
//     if (
//       eff.noCardIdCheckAbove !== null &&
//       total >= eff.noCardIdCheckAbove &&
//       !dto.idProof
//     ) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const groupId = uuidv4();
//     const key = `manual:${uuidv4()}`;
//     return {
//       kind: "manual",
//       main: dto.mainBalance,
//       bonus: dto.bonusBalance,
//       tickets: dto.ticketBalance,
//       primaryKey: dto.oldReference ? dto.oldReference.slice(0, 100) : key,
//       groupId,
//       persist: async (tx, ids) => {
//         try {
//           await LegacyMigrationClaim.create(
//             {
//               id: uuidv4(),
//               tenantId: actor.tenantId,
//               locationId: dto.locationId,
//               sourceLabel: eff.sourceLabel,
//               recordKey: key,
//               oldRfid: null,
//               jti: null,
//               kind: "manual",
//               amountMain: dto.mainBalance.toFixed(2),
//               amountBonus: dto.bonusBalance.toFixed(2),
//               amountTickets: dto.ticketBalance,
//               customerId: ids.customerId,
//               cardId: ids.cardId,
//               walletTransactionId: ids.walletTransactionId,
//               groupId,
//               claimedBy: actor.userId,
//               approvedBy: null,
//               reason: dto.reason,
//               status: "active",
//               meta: {
//                 idProof: dto.idProof ?? null,
//                 oldReference: dto.oldReference ?? null,
//               },
//             } as any,
//             { transaction: tx },
//           );
//         } catch (e) {
//           throw this.mapUnique(e);
//         }
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "manual_override",
//           `Manual migration ₹${total} - ${dto.reason}`.slice(0, 300),
//           {
//             groupId,
//             total,
//             tickets: dto.ticketBalance,
//             reason: dto.reason,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//   }

//   // ------------------------------------------------------------------
//   // Adding another old card later to an already-migrated customer
//   // ------------------------------------------------------------------
//   async prepareAdditional(
//     actor: MigrationActor,
//     card: {
//       id: string;
//       customerId: string | null;
//       issuedLocationId: string | null;
//     },
//     customerPhone: string,
//     dto: {
//       codes: string[];
//       phone: string;
//       otpChallengeId?: string;
//       approvalChallengeId?: string;
//       idProof?: IdProof;
//       reason?: string;
//     },
//   ): Promise<PreparedMigration & { locationId: string }> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     if (!card.customerId || !card.issuedLocationId) {
//       throw new BadRequestError("This card has no customer yet");
//     }
//     const locationId = card.issuedLocationId;
//     this.assertLocation(actor, locationId);

//     const prior = await LegacyMigrationClaim.count({
//       where: {
//         tenantId: actor.tenantId,
//         customerId: card.customerId,
//         status: "active",
//       },
//     });
//     if (prior === 0) {
//       throw new BadRequestError(
//         "This customer has no migrated old card yet. Use the normal migration screen.",
//       );
//     }

//     const payloads = this.verifyAll(eff, dto.codes);
//     const a = this.analyze(eff, actor, locationId, payloads, dto.phone);
//     const storedPhone = normalizePhone(customerPhone);
//     const phoneDiffers = !storedPhone || storedPhone !== a.givenPhone;
//     if (phoneDiffers) {
//       a.needs.otp = true;
//       a.needs.approval = true;
//       a.reasons.push(
//         "This phone differs from the number saved on the customer. Confirm with an OTP and a second person's approval.",
//       );
//       if (ADMIN_ROLES.includes(actor.role) && !a.noCard) {
//         a.needs.approval = false;
//         a.waivedApproval = true;
//       }
//     }
//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       a.recordKeys,
//     );
//     if (claims.length) {
//       throw new ConflictError(
//         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
//       );
//     }

//     let otpCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.otp) {
//       if (!dto.otpChallengeId || !a.givenPhone)
//         throw new ForbiddenError("An OTP to the customer's phone is required.");
//       otpCh = await this.loadUsableOtp(
//         actor,
//         dto.otpChallengeId,
//         a.givenPhone,
//         locationId,
//         true,
//       );
//     }
//     let apprCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.approval) {
//       if (!dto.approvalChallengeId)
//         throw new ForbiddenError("A second person's approval is required.");
//       apprCh = await this.loadUsableApproval(
//         actor,
//         dto.approvalChallengeId,
//         a.subjectHash,
//         locationId,
//       );
//     }
//     if (a.needs.idProof && !dto.idProof) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const reason = dto.reason ?? apprCh?.reason ?? null;
//     if (a.needs.reason && (!reason || reason.length < 10)) {
//       throw new BadRequestError("Write the reason (at least 10 characters).");
//     }

//     const groupId = uuidv4();
//     const approvedBy =
//       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);
//     return {
//       kind: "additional",
//       locationId,
//       main: a.main,
//       bonus: a.bonus,
//       tickets: a.tickets,
//       primaryKey: payloads[0].recordKey,
//       groupId,
//       persist: async (tx, ids) => {
//         await this.persistClaims(tx, actor, {
//           kind: "verified",
//           payloads,
//           groupId,
//           locationId,
//           ids,
//           approvedBy,
//           reason,
//           a,
//           data: { idProof: dto.idProof },
//           otpCh,
//           apprCh,
//           additional: true,
//         });
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "claimed_additional",
//           `Added ${payloads.length} more old card(s) (₹${a.totalValue})`,
//           {
//             groupId,
//             jtis: payloads.map((p) => p.jti),
//             total: a.totalValue,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//             noCard: a.noCard,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//   }

//   // ------------------------------------------------------------------
//   // Shared persistence (inside the caller's DB transaction)
//   // ------------------------------------------------------------------
//   private mapUnique(e: unknown): Error {
//     if (e instanceof UniqueConstraintError) {
//       return new ConflictError(
//         "This old card was just migrated by someone else. It cannot be migrated twice.",
//       );
//     }
//     return e as Error;
//   }

//   private async persistClaims(
//     tx: Transaction,
//     actor: MigrationActor,
//     p: {
//       kind: "verified";
//       payloads: LegacyCodePayload[];
//       groupId: string;
//       locationId: string;
//       ids: { customerId: string; cardId: string; walletTransactionId: string };
//       approvedBy: string | null;
//       reason: string | null;
//       a: Analysis;
//       data: { idProof?: IdProof; rfidUid?: string };
//       otpCh: LegacyMigrationChallenge | null;
//       apprCh: LegacyMigrationChallenge | null;
//       additional?: boolean;
//     },
//   ) {
//     const eff = await this.getEffective(actor.tenantId);
//     for (const pl of p.payloads) {
//       try {
//         await LegacyMigrationClaim.create(
//           {
//             id: uuidv4(),
//             tenantId: actor.tenantId,
//             locationId: p.locationId,
//             sourceLabel: eff.sourceLabel,
//             recordKey: pl.recordKey,
//             oldRfid: normalizeUid(pl.oldRfid).slice(0, 50),
//             jti: pl.jti,
//             kind: "verified",
//             amountMain: pl.main.toFixed(2),
//             amountBonus: pl.bonus.toFixed(2),
//             amountTickets: pl.tickets,
//             customerId: p.ids.customerId,
//             cardId: p.ids.cardId,
//             walletTransactionId: p.ids.walletTransactionId,
//             groupId: p.groupId,
//             claimedBy: actor.userId,
//             approvedBy: p.approvedBy,
//             reason: p.reason,
//             status: "active",
//             meta: {
//               inputSource: pl.inputSource ?? null,
//               issuedBy: pl.issuedBy ?? null,
//               flags: pl.flags,
//               noCard: p.a.noCard,
//               phoneState: p.a.phoneState,
//               dormant: p.a.dormant,
//               otpChallengeId: p.otpCh?.id ?? null,
//               approvalChallengeId: p.apprCh?.id ?? null,
//               selfWaivedApproval: p.a.waivedApproval,
//               idProof: p.data.idProof ?? null,
//               additional: !!p.additional,
//               cardCount: p.payloads.length,
//             },
//           } as any,
//           { transaction: tx },
//         );
//       } catch (e) {
//         throw this.mapUnique(e);
//       }
//     }
//     // Each OTP / approval can be used exactly once. The conditional UPDATE
//     // inside the transaction also stops two requests racing on one challenge.
//     for (const ch of [p.otpCh, p.apprCh]) {
//       if (!ch) continue;
//       const [count] = await LegacyMigrationChallenge.update(
//         { consumedAt: new Date() },
//         { where: { id: ch.id, consumedAt: null } as any, transaction: tx },
//       );
//       if (count !== 1) {
//         throw new ConflictError(
//           "This OTP or approval was already used. Start again.",
//         );
//       }
//     }
//   }

//   // Flags, never blocks: many migrations by one person in a short time.
//   private async velocityFlag(
//     actor: MigrationActor,
//     eff: EffectiveSettings,
//     locationId: string,
//   ) {
//     try {
//       const hour = await LegacyMigrationClaim.count({
//         where: {
//           tenantId: actor.tenantId,
//           claimedBy: actor.userId,
//           claimedAt: { [Op.gte]: new Date(Date.now() - 3_600_000) },
//         },
//       });
//       const day = await LegacyMigrationClaim.count({
//         where: {
//           tenantId: actor.tenantId,
//           claimedBy: actor.userId,
//           claimedAt: { [Op.gte]: new Date(Date.now() - 86_400_000) },
//         },
//       });
//       if (hour > eff.velocityHour || day > eff.velocityDay) {
//         logger.warn("[LegacyMigration] velocity flag", {
//           userId: actor.userId,
//           hour,
//           day,
//         });
//         await this.audit(
//           actor,
//           "velocity_flag",
//           `Many migrations by one user (${hour}/hr, ${day}/day)`,
//           {
//             hour,
//             day,
//             limitHour: eff.velocityHour,
//             limitDay: eff.velocityDay,
//           },
//           locationId,
//         );
//       }
//     } catch {
//       /* flags are best-effort */
//     }
//   }

//   private async audit(
//     actor: MigrationActor,
//     event: string,
//     summary: string,
//     meta: Record<string, unknown>,
//     locationId?: string | null,
//     action: "create" | "settings_change" | string = "create",
//     entityId?: string | null,
//   ) {
//     // audit_logs.action is a DB ENUM we must not alter, so the real event name
//     // goes in meta.event with entityType "legacy_migration".
//     const enumAction =
//       action === "settings_change" ? "settings_change" : "create";
//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId: locationId ?? null,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: enumAction,
//       entityType: "legacy_migration",
//       entityId: entityId ?? null,
//       summary: summary.slice(0, 300),
//       meta: { event, ...meta },
//     });
//   }

//   // Used by the card service for "tenant exists" style sanity checks.
//   async tenantExists(tenantId: string) {
//     return !!(await Tenant.findByPk(tenantId));
//   }
// }

// export default new LegacyMigrationService();

// // services/legacyMigration.service.ts
// //
// // Secure legacy-card migration. The cashier never types a balance: it comes
// // from a SIGNED code issued by the legacy lookup app when the OLD card is
// // tapped (or, for a customer who did not bring the card, when a Store Manager
// // finds the record by the exact phone number). This service verifies those
// // codes and decides which extra checks the migration needs:
// //
// //   card in hand, phone matches  -> migrate instantly, any amount, no OTP
// //   card in hand, new/junk phone -> OTP to the phone being recorded
// //   NO card ("noCard" code)      -> OTP always, + approval / ID note by amount
// //   two cards, different phones  -> OTP + a Store Manager approval with reason
// //
// // IMPORTANT (also said in the UI): a phone number that someone merely SAYS is
// // not proof. It is only compared with the hash inside the signed code, and the
// // OTP proves the person holds that phone.
// //
// // With mode "off" (the default, and when no settings row exists) nothing in
// // this file changes the existing migration behaviour.
// import crypto from "crypto";
// import bcrypt from "bcryptjs";
// import { Op, Transaction, UniqueConstraintError } from "sequelize";
// import { v4 as uuidv4 } from "uuid";
// import LegacyMigrationSettings, {
//   LegacyMigrationMode,
// } from "../db/models/legacyMigrationSettings";
// import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// import LegacyMigrationChallenge from "../db/models/legacyMigrationChallenge";
// import Tenant from "../db/models/tenant";
// import { userRepository } from "../repositories/user.repository";
// import whatsappService from "./whatsapp.service";
// import smsService from "./sms.service";
// import auditLogService from "./auditLog.service";
// import logger from "../config/logger.config";
// import { encryptSecret, decryptSecret } from "../utils/crypto.util";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   LegacyCodePayload,
//   verifyLegacyCode,
//   codeFailureMessage,
//   cleanCodeInput,
//   normalizePhone,
//   phoneHash,
//   safeEqualHex,
//   maskPhone,
//   maskRfid,
//   logFingerprint,
//   sha256Hex,
//   safeRegex,
//   normalizeUid,
// } from "../utils/legacyMigrationCode.util";
// import {
//   LegacyApprovalDTO,
//   LegacyManualDTO,
//   LegacyPreviewDTO,
//   LegacySendOtpDTO,
//   LegacySettingsDTO,
//   LegacyVerifyOtpDTO,
// } from "../dto/legacyMigration.dto";

// export interface MigrationActor {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// export interface EffectiveSettings {
//   mode: LegacyMigrationMode;
//   secret: string | null;
//   sourceLabel: string;
//   codeTtlMin: number;
//   maxCards: number;
//   requirePhoneMatch: boolean;
//   oldUidRe: RegExp | null;
//   newUidRe: RegExp | null;
//   otpAbove: number | null;
//   approvalAbove: number | null;
//   idCheckAbove: number | null;
//   noCardApprovalAbove: number | null;
//   noCardIdCheckAbove: number | null;
//   dormantDays: number;
//   dormantAbove: number | null;
//   manualMax: number | null;
//   manualRoles: string[];
//   otpTemplate: string | null;
//   velocityHour: number;
//   velocityDay: number;
// }

// export interface IdProof {
//   type: string;
//   last4: string;
// }

// export interface PreparedMigration {
//   kind: "verified" | "manual" | "additional";
//   main: number;
//   bonus: number;
//   tickets: number;
//   // Stored in Customer.legacyGuid (STRING(100)) - the primary record key.
//   primaryKey: string;
//   groupId: string;
//   // Runs INSIDE the migration transaction, after customer/card/wallet rows
//   // exist. Writes the claim rows and consumes the OTP / approval challenges.
//   persist: (
//     tx: Transaction,
//     ids: { customerId: string; cardId: string; walletTransactionId: string },
//   ) => Promise<void>;
//   // Runs after commit. Audit + velocity flags. Never throws.
//   afterCommit: (ids: {
//     customerId: string;
//     cardId: string;
//     locationId: string;
//   }) => Promise<void>;
// }

// export type GateResult =
//   | { kind: "typed" }
//   | {
//       kind: "replay";
//       customerId: string;
//       cardId: string;
//       walletTransactionId: string | null;
//     }
//   | { kind: "prepared"; prepared: PreparedMigration };

// interface Analysis {
//   payloads: LegacyCodePayload[];
//   recordKeys: string[];
//   main: number;
//   bonus: number;
//   tickets: number;
//   totalValue: number; // main + bonus (tickets are tokens, not money)
//   noCard: boolean;
//   ambiguous: boolean;
//   typedInput: boolean;
//   dormant: boolean;
//   phoneState: "match" | "mismatch" | "junk" | "mixed" | "unknown";
//   givenPhone: string | null;
//   needs: {
//     otp: boolean;
//     approval: boolean;
//     idProof: boolean;
//     reason: boolean;
//     approvalMustBeDifferentPerson: boolean;
//   };
//   reasons: string[];
//   warnings: string[];
//   waivedApproval: boolean;
//   subjectHash: string;
// }

// const OTP_TTL_MIN = 10;
// const OTP_VERIFIED_WINDOW_MIN = 15;
// const APPROVAL_TTL_MIN = 10;
// const OTP_MAX_ATTEMPTS = 5;
// const APPROVAL_MAX_FAILS = 5;
// const APPROVAL_FAIL_WINDOW_MIN = 15;

// const ADMIN_ROLES = ["tenant_super_admin", "location_admin"];

// const num = (v: unknown): number | null =>
//   v === null || v === undefined || v === "" ? null : Number(v);

// class LegacyMigrationService {
//   // ------------------------------------------------------------------
//   // Settings
//   // ------------------------------------------------------------------
//   async getEffective(tenantId: string): Promise<EffectiveSettings> {
//     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
//     let secret: string | null = null;
//     if (row?.secretEncrypted) {
//       try {
//         secret = decryptSecret(row.secretEncrypted);
//       } catch {
//         logger.error("[LegacyMigration] could not decrypt the signing secret");
//       }
//     }
//     return {
//       mode: row?.mode ?? "off",
//       secret,
//       sourceLabel: row?.sourceLabel ?? "legacy",
//       codeTtlMin: row?.codeTtlMin ?? 15,
//       maxCards: row?.maxCardsPerMigration ?? 5,
//       requirePhoneMatch: row?.requirePhoneMatch ?? true,
//       oldUidRe: safeRegex(row?.oldUidPattern),
//       newUidRe: safeRegex(row?.newUidPattern),
//       otpAbove: num(row?.otpAboveValue),
//       approvalAbove: num(row?.approvalAboveValue),
//       idCheckAbove: num(row?.idCheckAboveValue),
//       noCardApprovalAbove: row ? num(row.noCardApprovalAbove) : 5000,
//       noCardIdCheckAbove: row ? num(row.noCardIdCheckAbove) : 10000,
//       dormantDays: row?.dormantDays ?? 365,
//       dormantAbove: row ? num(row.dormantAboveValue) : 2000,
//       manualMax: row ? num(row.manualOverrideMax) : 20000,
//       manualRoles:
//         Array.isArray(row?.manualOverrideRoles) &&
//         row!.manualOverrideRoles!.length
//           ? row!.manualOverrideRoles!
//           : ["tenant_super_admin", "location_admin"],
//       otpTemplate: row?.otpTemplateName ?? null,
//       velocityHour: row?.velocityPerHour ?? 5,
//       velocityDay: row?.velocityPerDay ?? 25,
//     };
//   }

//   // Safe for the UI: the secret itself is never returned.
//   async getSettingsPublic(tenantId: string) {
//     const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
//     const eff = await this.getEffective(tenantId);
//     return {
//       mode: eff.mode,
//       secretSet: !!row?.secretEncrypted,
//       sourceLabel: eff.sourceLabel,
//       codeTtlMin: eff.codeTtlMin,
//       maxCardsPerMigration: eff.maxCards,
//       requirePhoneMatch: eff.requirePhoneMatch,
//       oldUidPattern: row?.oldUidPattern ?? null,
//       newUidPattern: row?.newUidPattern ?? null,
//       otpAboveValue: eff.otpAbove,
//       approvalAboveValue: eff.approvalAbove,
//       idCheckAboveValue: eff.idCheckAbove,
//       noCardApprovalAbove: eff.noCardApprovalAbove,
//       noCardIdCheckAbove: eff.noCardIdCheckAbove,
//       dormantDays: eff.dormantDays,
//       dormantAboveValue: eff.dormantAbove,
//       manualOverrideMax: eff.manualMax,
//       manualOverrideRoles: eff.manualRoles,
//       otpTemplateName: eff.otpTemplate,
//       velocityPerHour: eff.velocityHour,
//       velocityPerDay: eff.velocityDay,
//     };
//   }

//   async updateSettings(actor: MigrationActor, dto: LegacySettingsDTO) {
//     if (actor.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only the super admin can change these settings",
//       );
//     }
//     for (const key of ["oldUidPattern", "newUidPattern"] as const) {
//       const v = dto[key];
//       if (v && !safeRegex(v)) {
//         throw new BadRequestError(`${key} is not a valid pattern`);
//       }
//     }
//     const patch: Record<string, unknown> = {};
//     const changed: string[] = [];
//     for (const [k, v] of Object.entries(dto)) {
//       if (v === undefined || k === "secret") continue;
//       patch[k] = v;
//       changed.push(k);
//     }
//     if (dto.secret) {
//       patch.secretEncrypted = encryptSecret(dto.secret);
//       changed.push("secret"); // the NAME only - never the value
//     }
//     if (dto.mode && dto.mode !== "off") {
//       const existing = await LegacyMigrationSettings.findOne({
//         where: { tenantId: actor.tenantId },
//       });
//       if (!dto.secret && !existing?.secretEncrypted) {
//         throw new BadRequestError(
//           "Set the signing secret before turning migration checks on",
//         );
//       }
//     }
//     patch.updatedBy = actor.userId;

//     const existing = await LegacyMigrationSettings.findOne({
//       where: { tenantId: actor.tenantId },
//     });
//     if (existing) {
//       await existing.update(patch as any);
//     } else {
//       await LegacyMigrationSettings.create({
//         tenantId: actor.tenantId,
//         ...(patch as any),
//       });
//     }
//     await this.audit(
//       actor,
//       "settings_changed",
//       "Legacy migration settings changed",
//       {
//         changed,
//         mode: dto.mode ?? undefined,
//       },
//       null,
//       "settings_change",
//     );
//     return this.getSettingsPublic(actor.tenantId);
//   }

//   // ------------------------------------------------------------------
//   // Code verification + analysis
//   // ------------------------------------------------------------------
//   private verifyAll(
//     eff: EffectiveSettings,
//     rawCodes: string[],
//   ): LegacyCodePayload[] {
//     if (!eff.secret) {
//       throw new BadRequestError(
//         "Legacy migration is not set up (signing secret missing). Ask the super admin.",
//       );
//     }
//     const cleaned = rawCodes.map(cleanCodeInput);
//     if (cleaned.length === 0)
//       throw new BadRequestError("Add at least one migration code");
//     if (cleaned.length > eff.maxCards) {
//       throw new BadRequestError(
//         `You can merge at most ${eff.maxCards} old cards in one migration`,
//       );
//     }
//     if (new Set(cleaned).size !== cleaned.length) {
//       throw new BadRequestError("The same migration code was added twice");
//     }
//     const payloads: LegacyCodePayload[] = [];
//     cleaned.forEach((code, i) => {
//       const res = verifyLegacyCode(code, eff.secret!);
//       if (!res.ok) {
//         logger.warn("[LegacyMigration] code rejected", {
//           reason: res.reason,
//           fp: logFingerprint(code),
//         });
//         throw new BadRequestError(
//           `${cleaned.length > 1 ? `Code ${i + 1}: ` : ""}${codeFailureMessage(res.reason)}`,
//         );
//       }
//       const p = res.payload;
//       if (p.source !== eff.sourceLabel) {
//         throw new BadRequestError(
//           "This code is from a different system, not this company's old software",
//         );
//       }
//       // Company-level freshness (can be shorter than the code's own expiry).
//       const ageSec = Math.floor(Date.now() / 1000) - p.iat;
//       if (ageSec > eff.codeTtlMin * 60 + 60) {
//         throw new BadRequestError(codeFailureMessage("expired"));
//       }
//       if (eff.oldUidRe && !eff.oldUidRe.test(normalizeUid(p.oldRfid))) {
//         throw new BadRequestError(
//           `Card ${maskRfid(p.oldRfid)} does not look like an OLD card id`,
//         );
//       }
//       payloads.push(p);
//     });
//     if (new Set(payloads.map((p) => p.jti)).size !== payloads.length) {
//       throw new BadRequestError("The same migration code was added twice");
//     }
//     if (new Set(payloads.map((p) => p.recordKey)).size !== payloads.length) {
//       throw new BadRequestError(
//         "Two of these codes are for the same old record",
//       );
//     }
//     return payloads;
//   }

//   private parseLegacyDate(s: string | null): Date | null {
//     if (!s) return null;
//     const d = new Date(String(s).replace(" ", "T") + "+05:30");
//     return Number.isNaN(d.getTime()) ? null : d;
//   }

//   private analyze(
//     eff: EffectiveSettings,
//     actor: MigrationActor,
//     locationId: string,
//     payloads: LegacyCodePayload[],
//     givenPhoneRaw: string | undefined | null,
//   ): Analysis {
//     const main = payloads.reduce((a, p) => a + p.main, 0);
//     const bonus = payloads.reduce((a, p) => a + p.bonus, 0);
//     const tickets = payloads.reduce((a, p) => a + p.tickets, 0);
//     const totalValue = main + bonus;
//     const noCard = payloads.some((p) => p.flags?.noCard === true);
//     const ambiguous = payloads.some((p) => p.flags?.ambiguous === true);
//     const typedInput = payloads.some((p) => p.flags?.typedInput === true);

//     const cutoff = Date.now() - eff.dormantDays * 86_400_000;
//     const dormant = payloads.some((p) => {
//       const d = this.parseLegacyDate(p.lastActivity);
//       return d ? d.getTime() < cutoff : false;
//     });

//     const hashes = payloads.map((p) => p.phoneHash);
//     const junk =
//       hashes.some((h) => !h) || payloads.some((p) => p.flags?.junkPhone);
//     const distinct = new Set(hashes.filter((h): h is string => !!h));
//     const mixed = !junk && distinct.size > 1;
//     const givenPhone = normalizePhone(givenPhoneRaw ?? "");

//     let phoneState: Analysis["phoneState"] = "unknown";
//     if (mixed) phoneState = "mixed";
//     else if (junk) phoneState = "junk";
//     else if (givenPhone && eff.secret) {
//       const only = [...distinct][0];
//       phoneState = safeEqualHex(phoneHash(eff.secret, givenPhone), only)
//         ? "match"
//         : "mismatch";
//     }

//     const reasons: string[] = [];
//     const warnings: string[] = [];

//     // ---- OTP ----
//     let otp = false;
//     if (noCard) {
//       otp = true;
//       reasons.push(
//         "The customer did not bring the old card, so an OTP to their phone is required.",
//       );
//     }
//     if (
//       eff.requirePhoneMatch &&
//       (phoneState === "mismatch" ||
//         phoneState === "junk" ||
//         phoneState === "mixed")
//     ) {
//       otp = true;
//       reasons.push(
//         phoneState === "junk"
//           ? "The old record has no valid phone number, so the new number must be confirmed with an OTP."
//           : phoneState === "mixed"
//             ? "The old cards have different phone numbers. Confirm the one number to keep with an OTP."
//             : "This number is different from the one on the old card. Confirm it with an OTP.",
//       );
//     }
//     if (eff.otpAbove !== null && totalValue >= eff.otpAbove) {
//       otp = true;
//       reasons.push(`Balances of ₹${eff.otpAbove} or more need an OTP.`);
//     }

//     // ---- approval ----
//     let approval = false;
//     let mustBeDifferent = false;
//     if (mixed) {
//       approval = true;
//       reasons.push(
//         "Old cards with different phone numbers need a Store Manager's approval with a reason.",
//       );
//     }
//     if (ambiguous) {
//       approval = true;
//       reasons.push(
//         "More than one old record shared this card. A Store Manager must approve.",
//       );
//     }
//     if (eff.approvalAbove !== null && totalValue >= eff.approvalAbove) {
//       approval = true;
//       reasons.push(
//         `Balances of ₹${eff.approvalAbove} or more need a Store Manager's approval.`,
//       );
//     }
//     if (noCard) {
//       mustBeDifferent = true;
//       if (
//         eff.noCardApprovalAbove !== null &&
//         totalValue >= eff.noCardApprovalAbove
//       ) {
//         approval = true;
//         reasons.push(
//           `Without the old card, balances of ₹${eff.noCardApprovalAbove} or more need a second person's approval.`,
//         );
//       }
//       if (
//         dormant &&
//         eff.dormantAbove !== null &&
//         totalValue >= eff.dormantAbove
//       ) {
//         approval = true;
//         reasons.push(
//           `This record has been unused for over ${eff.dormantDays} days, so a second person must approve.`,
//         );
//       }
//     }

//     // Option A: a Store Manager / super admin doing a normal (card in hand)
//     // migration IS the approver, so the extra approval step is waived - but a
//     // written reason is still needed when risk flags were present.
//     let waivedApproval = false;
//     let reasonNeeded = false;
//     if (approval && !noCard && ADMIN_ROLES.includes(actor.role)) {
//       waivedApproval = true;
//       approval = false;
//       reasonNeeded = mixed || ambiguous;
//     } else if (approval) {
//       reasonNeeded = mixed || ambiguous;
//     }

//     // ---- ID proof note ----
//     let idProof = false;
//     if (eff.idCheckAbove !== null && totalValue >= eff.idCheckAbove) {
//       idProof = true;
//       reasons.push(
//         `Balances of ₹${eff.idCheckAbove} or more need an ID-proof note (type + last 4 characters).`,
//       );
//     }
//     if (
//       noCard &&
//       eff.noCardIdCheckAbove !== null &&
//       totalValue >= eff.noCardIdCheckAbove
//     ) {
//       idProof = true;
//       reasons.push(
//         `Without the old card, balances of ₹${eff.noCardIdCheckAbove} or more need an ID-proof note.`,
//       );
//     }

//     if (typedInput) warnings.push("The old card id was typed, not tapped.");
//     if (dormant) warnings.push(`Unused for over ${eff.dormantDays} days.`);
//     if (phoneState === "mismatch")
//       warnings.push("Phone number differs from the old record.");

//     const subject = JSON.stringify({
//       keys: payloads.map((p) => p.recordKey).sort(),
//       v: [main, bonus, tickets],
//       phone: givenPhone,
//       actor: actor.userId,
//       loc: locationId,
//       noCard,
//     });

//     return {
//       payloads,
//       recordKeys: payloads.map((p) => p.recordKey),
//       main,
//       bonus,
//       tickets,
//       totalValue,
//       noCard,
//       ambiguous,
//       typedInput,
//       dormant,
//       phoneState,
//       givenPhone,
//       needs: {
//         otp,
//         approval,
//         idProof,
//         reason: reasonNeeded,
//         approvalMustBeDifferentPerson: mustBeDifferent,
//       },
//       reasons,
//       warnings,
//       waivedApproval,
//       subjectHash: sha256Hex(subject),
//     };
//   }

//   // Throws if any old record was already claimed. A claim by THIS actor with
//   // the same group is reported separately so a retry can return the original.
//   private async findActiveClaims(
//     tenantId: string,
//     sourceLabel: string,
//     keys: string[],
//   ) {
//     return LegacyMigrationClaim.findAll({
//       where: {
//         tenantId,
//         sourceLabel,
//         recordKey: { [Op.in]: keys },
//         status: "active",
//       },
//     });
//   }

//   private assertLocation(actor: MigrationActor, locationId: string) {
//     if (
//       actor.role !== "tenant_super_admin" &&
//       !actor.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only migrate customers at your own branch",
//       );
//     }
//   }

//   private assertNewUid(eff: EffectiveSettings, rfidUid: string | undefined) {
//     if (!rfidUid) return;
//     const uid = normalizeUid(rfidUid);
//     if (eff.oldUidRe && eff.oldUidRe.test(uid)) {
//       throw new BadRequestError(
//         "That is an OLD-system card id. Tap a new GameOn card instead.",
//       );
//     }
//     if (eff.newUidRe && !eff.newUidRe.test(uid)) {
//       throw new BadRequestError(
//         "That card id does not look like a GameOn card. Tap a new GameOn card.",
//       );
//     }
//   }

//   // ------------------------------------------------------------------
//   // Preview (never claims anything)
//   // ------------------------------------------------------------------
//   async preview(actor: MigrationActor, dto: LegacyPreviewDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     this.assertNewUid(eff, dto.rfidUid);
//     const payloads = this.verifyAll(eff, dto.codes);
//     const analysis = this.analyze(
//       eff,
//       actor,
//       dto.locationId,
//       payloads,
//       dto.phone,
//     );

//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       analysis.recordKeys,
//     );
//     if (claims.length) {
//       const first = claims[0];
//       throw new ConflictError(
//         `This old card was already migrated on ${first.claimedAt.toISOString().slice(0, 10)}. It cannot be migrated again.`,
//       );
//     }

//     let otpVerified = false;
//     if (dto.otpChallengeId && analysis.givenPhone) {
//       otpVerified = !!(await this.loadUsableOtp(
//         actor,
//         dto.otpChallengeId,
//         analysis.givenPhone,
//         dto.locationId,
//         false,
//       ));
//     }
//     // Amounts are shown at once when the customer brought the card. For a
//     // no-card migration they appear only AFTER the OTP proves the phone, so
//     // a manager cannot window-shop balances.
//     const reveal = !analysis.noCard || otpVerified;

//     await this.audit(
//       actor,
//       "code_verified",
//       `Verified ${payloads.length} legacy code(s)`,
//       {
//         jtis: payloads.map((p) => p.jti),
//         noCard: analysis.noCard,
//       },
//       dto.locationId,
//     );

//     return {
//       valid: true,
//       cardCount: payloads.length,
//       cards: payloads.map((p) => ({
//         name: p.name,
//         phoneMasked: maskPhone(p.phoneLast3),
//         oldCard: maskRfid(p.oldRfid),
//         lastActivity: p.lastActivity,
//         ...(reveal ? { main: p.main, bonus: p.bonus, tickets: p.tickets } : {}),
//       })),
//       totals: reveal
//         ? {
//             main: analysis.main,
//             bonus: analysis.bonus,
//             tickets: analysis.tickets,
//           }
//         : null,
//       amountsHidden: !reveal,
//       phoneState: analysis.phoneState,
//       noCard: analysis.noCard,
//       required: {
//         otp: analysis.needs.otp,
//         otpVerified,
//         approval: analysis.needs.approval,
//         approvalMustBeDifferentPerson:
//           analysis.needs.approvalMustBeDifferentPerson,
//         idProof: analysis.needs.idProof,
//         reason: analysis.needs.reason,
//       },
//       reasons: analysis.reasons,
//       warnings: analysis.warnings,
//       note: "A phone number someone says out loud is not proof. The OTP is.",
//     };
//   }

//   // ------------------------------------------------------------------
//   // OTP (own table - never the customer-portal OTP store)
//   // ------------------------------------------------------------------
//   async sendOtp(actor: MigrationActor, dto: LegacySendOtpDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     const phone = normalizePhone(dto.phone);
//     if (!phone)
//       throw new BadRequestError("Enter a valid 10-digit mobile number");

//     const now = Date.now();
//     const since = (min: number) => new Date(now - min * 60_000);
//     const [perPhone10, perPhoneDay, perUserHour] = await Promise.all([
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           phone,
//           createdAt: { [Op.gte]: since(10) },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           phone,
//           createdAt: { [Op.gte]: since(1440) },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "otp",
//           actingUserId: actor.userId,
//           createdAt: { [Op.gte]: since(60) },
//         },
//       }),
//     ]);
//     if (perPhone10 >= 3) {
//       throw new ForbiddenError(
//         "Too many OTPs were sent to this number. Wait 10 minutes.",
//       );
//     }
//     if (perPhoneDay >= 10 || perUserHour >= 15) {
//       throw new ForbiddenError(
//         "OTP limit reached. Ask a Store Manager for help.",
//       );
//     }

//     const code = String(crypto.randomInt(100000, 1000000));
//     const id = uuidv4();
//     await LegacyMigrationChallenge.create({
//       id,
//       tenantId: actor.tenantId,
//       purpose: "otp",
//       phone,
//       codeHash: sha256Hex(`${id}:${phone}:${code}`),
//       attempts: 0,
//       subjectHash: null,
//       actingUserId: actor.userId,
//       approverId: null,
//       locationId: dto.locationId,
//       ref: null,
//       reason: null,
//       expiresAt: new Date(now + OTP_TTL_MIN * 60_000),
//       verifiedAt: null,
//       consumedAt: null,
//     } as any);

//     let channel: "whatsapp" | "sms" | null = null;
//     try {
//       await whatsappService.sendOtp(phone, code, eff.otpTemplate);
//       channel = "whatsapp";
//     } catch (err) {
//       // Include the real reason (Meta error text / "not configured") so a failed
//       // OTP can be diagnosed from the server log. No secrets are in this message.
//       logger.warn("[LegacyMigration] WhatsApp OTP failed", {
//         phoneLast3: phone.slice(-3),
//         reason: (err as Error)?.message ?? String(err),
//       });
//       // SMS only if Twilio is actually configured for this deployment.
//       if (
//         process.env.TWILIO_ACCOUNT_SID &&
//         process.env.TWILIO_AUTH_TOKEN &&
//         process.env.TWILIO_FROM_NUMBER
//       ) {
//         try {
//           await smsService.sendOtp(phone, code);
//           channel = "sms";
//         } catch {
//           logger.warn("[LegacyMigration] SMS OTP failed", {
//             phoneLast3: phone.slice(-3),
//           });
//         }
//       }
//     }
//     await this.audit(
//       actor,
//       channel ? "otp_sent" : "otp_send_failed",
//       `OTP ${channel ? "sent" : "could not be sent"} to ***${phone.slice(-3)}`,
//       {
//         challengeId: id,
//         channel,
//         phoneLast3: phone.slice(-3),
//       },
//       dto.locationId,
//     );

//     if (!channel) {
//       throw new BadRequestError(
//         "The OTP could not be delivered (the number may not be on WhatsApp). Try again, or ask a Store Manager.",
//       );
//     }
//     return { challengeId: id, channel, expiresInSeconds: OTP_TTL_MIN * 60 };
//   }

//   async verifyOtp(actor: MigrationActor, dto: LegacyVerifyOtpDTO) {
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id: dto.challengeId, tenantId: actor.tenantId, purpose: "otp" },
//     });
//     if (!ch || ch.actingUserId !== actor.userId) {
//       throw new NotFoundError("OTP request not found. Send a new OTP.");
//     }
//     if (ch.consumedAt)
//       throw new ConflictError("This OTP was already used. Send a new one.");
//     if (ch.expiresAt.getTime() < Date.now()) {
//       throw new BadRequestError("This OTP has expired. Send a new one.");
//     }
//     if (ch.verifiedAt) return { verified: true };
//     if (ch.attempts >= OTP_MAX_ATTEMPTS) {
//       throw new ForbiddenError("Too many wrong OTPs. Send a new one.");
//     }
//     await ch.increment("attempts");
//     const expected = sha256Hex(`${ch.id}:${ch.phone}:${dto.code}`);
//     if (!ch.codeHash || !safeEqualHex(expected, ch.codeHash)) {
//       const left = OTP_MAX_ATTEMPTS - (ch.attempts + 1);
//       await this.audit(
//         actor,
//         "otp_wrong",
//         "Wrong migration OTP entered",
//         { challengeId: ch.id },
//         ch.locationId,
//       );
//       throw new BadRequestError(
//         left > 0
//           ? `Wrong OTP. ${left} attempt(s) left.`
//           : "Wrong OTP. Send a new one.",
//       );
//     }
//     await ch.update({ verifiedAt: new Date() });
//     await this.audit(
//       actor,
//       "otp_verified",
//       "Migration OTP verified",
//       { challengeId: ch.id },
//       ch.locationId,
//     );
//     return { verified: true };
//   }

//   // Loads an OTP challenge that is verified, unused, and bound to this exact
//   // user + phone + branch. Returns null (preview) or throws (execute).
//   private async loadUsableOtp(
//     actor: MigrationActor,
//     challengeId: string,
//     phone: string,
//     locationId: string,
//     strict: boolean,
//   ) {
//     const fail = (msg: string) => {
//       if (strict) throw new ForbiddenError(msg);
//       return null;
//     };
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id: challengeId, tenantId: actor.tenantId, purpose: "otp" },
//     });
//     if (!ch) return fail("OTP not found. Send and verify an OTP first.");
//     if (ch.actingUserId !== actor.userId)
//       return fail("This OTP was requested by someone else.");
//     if (ch.phone !== phone)
//       return fail("This OTP was sent to a different phone number.");
//     if (ch.locationId !== locationId)
//       return fail("This OTP was requested at a different branch.");
//     if (!ch.verifiedAt)
//       return fail("Enter the OTP the customer received first.");
//     if (ch.consumedAt)
//       return fail("This OTP was already used. Send a new one.");
//     if (
//       ch.verifiedAt.getTime() <
//       Date.now() - OTP_VERIFIED_WINDOW_MIN * 60_000
//     ) {
//       return fail("This OTP check has expired. Send a new OTP.");
//     }
//     return ch;
//   }

//   // ------------------------------------------------------------------
//   // Second-person approval (own username + password, checked here)
//   // ------------------------------------------------------------------
//   async createApproval(actor: MigrationActor, dto: LegacyApprovalDTO) {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     const payloads = this.verifyAll(eff, dto.codes);
//     const analysis = this.analyze(
//       eff,
//       actor,
//       dto.locationId,
//       payloads,
//       dto.phone,
//     );
//     if (!analysis.needs.approval) {
//       throw new BadRequestError("No approval is needed for this migration");
//     }
//     if (analysis.needs.reason && !dto.reason) {
//       throw new BadRequestError(
//         "Write the reason for this approval (at least 10 characters)",
//       );
//     }

//     // Lock-out: too many wrong passwords from this cashier or for this name.
//     const since = new Date(Date.now() - APPROVAL_FAIL_WINDOW_MIN * 60_000);
//     const uname = dto.approverUsername.trim().toLowerCase().slice(0, 140);
//     const [byActor, byName] = await Promise.all([
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "approval_fail",
//           actingUserId: actor.userId,
//           createdAt: { [Op.gte]: since },
//         },
//       }),
//       LegacyMigrationChallenge.count({
//         where: {
//           tenantId: actor.tenantId,
//           purpose: "approval_fail",
//           ref: uname,
//           createdAt: { [Op.gte]: since },
//         },
//       }),
//     ]);
//     if (byActor >= APPROVAL_MAX_FAILS || byName >= APPROVAL_MAX_FAILS) {
//       throw new ForbiddenError(
//         "Too many wrong approval attempts. Wait 15 minutes.",
//       );
//     }

//     const recordFail = async (why: string) => {
//       await LegacyMigrationChallenge.create({
//         id: uuidv4(),
//         tenantId: actor.tenantId,
//         purpose: "approval_fail",
//         phone: null,
//         codeHash: null,
//         attempts: 0,
//         subjectHash: null,
//         actingUserId: actor.userId,
//         approverId: null,
//         locationId: dto.locationId,
//         ref: uname,
//         reason: why.slice(0, 200),
//         expiresAt: new Date(Date.now() + APPROVAL_FAIL_WINDOW_MIN * 60_000),
//         verifiedAt: null,
//         consumedAt: null,
//       } as any);
//       await this.audit(
//         actor,
//         "approval_failed",
//         "Migration approval failed",
//         { why },
//         dto.locationId,
//       );
//     };

//     const approver = await userRepository.findByUsernameWithRole(
//       dto.approverUsername.trim(),
//     );
//     const generic =
//       "Approver username or password is wrong, or they are not allowed to approve here.";
//     if (
//       !approver ||
//       !approver.isActive ||
//       approver.tenantId !== actor.tenantId
//     ) {
//       await recordFail("unknown_or_inactive");
//       throw new ForbiddenError(generic);
//     }
//     if (!bcrypt.compareSync(dto.approverPassword, approver.passwordHash)) {
//       await recordFail("bad_password");
//       throw new ForbiddenError(generic);
//     }
//     const roleName: string | undefined = (approver as any).Role?.name;
//     if (!roleName || !ADMIN_ROLES.includes(roleName)) {
//       await recordFail("role_not_allowed");
//       throw new ForbiddenError(generic);
//     }
//     if (roleName === "location_admin") {
//       const locs = await userRepository.getLocationIds(approver.id);
//       if (!locs.includes(dto.locationId)) {
//         await recordFail("no_branch_access");
//         throw new ForbiddenError(generic);
//       }
//     }
//     if (approver.id === actor.userId) {
//       await recordFail("self_approval");
//       throw new ForbiddenError(
//         "You cannot approve your own migration. Ask a different Store Manager.",
//       );
//     }

//     const id = uuidv4();
//     await LegacyMigrationChallenge.create({
//       id,
//       tenantId: actor.tenantId,
//       purpose: "approval",
//       phone: analysis.givenPhone,
//       codeHash: null,
//       attempts: 0,
//       subjectHash: analysis.subjectHash,
//       actingUserId: actor.userId,
//       approverId: approver.id,
//       locationId: dto.locationId,
//       ref: null,
//       reason: dto.reason ?? null,
//       expiresAt: new Date(Date.now() + APPROVAL_TTL_MIN * 60_000),
//       verifiedAt: new Date(),
//       consumedAt: null,
//     } as any);
//     await this.audit(
//       actor,
//       "approval_granted",
//       "Migration approved by a second person",
//       {
//         challengeId: id,
//         approverId: approver.id,
//         jtis: payloads.map((p) => p.jti),
//       },
//       dto.locationId,
//     );
//     return {
//       approvalChallengeId: id,
//       approverName: approver.name,
//       expiresInSeconds: APPROVAL_TTL_MIN * 60,
//     };
//   }

//   private async loadUsableApproval(
//     actor: MigrationActor,
//     id: string,
//     subjectHash: string,
//     locationId: string,
//   ) {
//     const ch = await LegacyMigrationChallenge.findOne({
//       where: { id, tenantId: actor.tenantId, purpose: "approval" },
//     });
//     if (!ch || ch.actingUserId !== actor.userId)
//       throw new ForbiddenError(
//         "Approval not found. Ask the manager to approve again.",
//       );
//     if (ch.consumedAt)
//       throw new ForbiddenError("This approval was already used.");
//     if (ch.expiresAt.getTime() < Date.now())
//       throw new ForbiddenError(
//         "This approval expired. Ask the manager to approve again.",
//       );
//     if (ch.locationId !== locationId)
//       throw new ForbiddenError(
//         "This approval was given at a different branch.",
//       );
//     if (ch.subjectHash !== subjectHash) {
//       throw new ForbiddenError(
//         "The cards, amount or phone changed after approval. Ask the manager to approve again.",
//       );
//     }
//     return ch;
//   }

//   // ------------------------------------------------------------------
//   // The gate used by CardService.migrateLegacyCustomer
//   // ------------------------------------------------------------------
//   async gate(
//     actor: MigrationActor,
//     data: {
//       locationId: string;
//       phone: string;
//       rfidUid: string;
//       legacyMainBalance?: number;
//       legacyBonusBalance?: number;
//       legacyTicketBalance?: number;
//       migrationCodes?: string[];
//       otpChallengeId?: string;
//       approvalChallengeId?: string;
//       idProof?: IdProof;
//       reason?: string;
//     },
//   ): Promise<GateResult> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") return { kind: "typed" };

//     const codes = data.migrationCodes ?? [];

//     if (eff.mode === "shadow") {
//       // Accept the typed body exactly as today; only LOG what would differ.
//       try {
//         const typedTotal =
//           (data.legacyMainBalance ?? 0) + (data.legacyBonusBalance ?? 0);
//         if (codes.length === 0) {
//           await this.audit(
//             actor,
//             "shadow_no_code",
//             "Shadow: typed migration without a code",
//             {
//               typedMain: data.legacyMainBalance ?? 0,
//               typedBonus: data.legacyBonusBalance ?? 0,
//               typedTickets: data.legacyTicketBalance ?? 0,
//             },
//             data.locationId,
//           );
//         } else {
//           const payloads = this.verifyAll(eff, codes);
//           const a = this.analyze(
//             eff,
//             actor,
//             data.locationId,
//             payloads,
//             data.phone,
//           );
//           const claims = await this.findActiveClaims(
//             actor.tenantId,
//             eff.sourceLabel,
//             a.recordKeys,
//           );
//           await this.audit(
//             actor,
//             "shadow_compare",
//             "Shadow: typed vs signed amounts",
//             {
//               typedTotal,
//               signedTotal: a.totalValue,
//               mismatch:
//                 typedTotal !== a.totalValue ||
//                 (data.legacyTicketBalance ?? 0) !== a.tickets,
//               alreadyClaimed: claims.length > 0,
//               phoneState: a.phoneState,
//               wouldNeed: a.needs,
//             },
//             data.locationId,
//           );
//         }
//       } catch (err) {
//         await this.audit(
//           actor,
//           "shadow_error",
//           "Shadow: code could not be verified",
//           {
//             error: (err as Error).message?.slice(0, 200),
//           },
//           data.locationId,
//         );
//       }
//       return { kind: "typed" };
//     }

//     // ---------------------------- enforce ----------------------------
//     if (codes.length === 0) {
//       await this.audit(
//         actor,
//         "rejected_no_code",
//         "Rejected: migration without a code",
//         {},
//         data.locationId,
//       );
//       throw new BadRequestError(
//         "Balances now come from the old card. Tap the old card in the lookup app and press 'Send to GameOn'.",
//       );
//     }
//     if (
//       (data.legacyMainBalance ?? 0) > 0 ||
//       (data.legacyBonusBalance ?? 0) > 0 ||
//       (data.legacyTicketBalance ?? 0) > 0
//     ) {
//       await this.audit(
//         actor,
//         "rejected_typed_balance",
//         "Rejected: balances were typed",
//         {},
//         data.locationId,
//       );
//       throw new BadRequestError(
//         "Balances cannot be typed. They come from the signed old-card code.",
//       );
//     }
//     this.assertNewUid(eff, data.rfidUid);

//     const payloads = this.verifyAll(eff, codes);
//     const a = this.analyze(eff, actor, data.locationId, payloads, data.phone);
//     if (!a.givenPhone)
//       throw new BadRequestError("Enter a valid 10-digit phone number");

//     // Retry of the very same request? Return the original instead of failing.
//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       a.recordKeys,
//     );
//     if (claims.length > 0) {
//       const sameGroup =
//         claims.length === a.recordKeys.length &&
//         new Set(claims.map((c) => c.groupId)).size === 1 &&
//         claims.every((c) => c.claimedBy === actor.userId);
//       if (sameGroup) {
//         const c = claims[0];
//         if (c.customerId && c.cardId) {
//           return {
//             kind: "replay",
//             customerId: c.customerId,
//             cardId: c.cardId,
//             walletTransactionId: c.walletTransactionId,
//           };
//         }
//       }
//       await this.audit(
//         actor,
//         "rejected_already_claimed",
//         "Rejected: old card already migrated",
//         {
//           jtis: payloads.map((p) => p.jti),
//         },
//         data.locationId,
//       );
//       throw new ConflictError(
//         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
//       );
//     }

//     // ---- required checks ----
//     let otpCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.otp) {
//       if (!data.otpChallengeId) {
//         throw new ForbiddenError(
//           `An OTP to the customer's phone is required. ${a.reasons[0] ?? ""}`.trim(),
//         );
//       }
//       otpCh = await this.loadUsableOtp(
//         actor,
//         data.otpChallengeId,
//         a.givenPhone,
//         data.locationId,
//         true,
//       );
//     }
//     let apprCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.approval) {
//       if (!data.approvalChallengeId) {
//         throw new ForbiddenError(
//           `A second person's approval is required. ${a.reasons.find((r) => /approv/i.test(r)) ?? ""}`.trim(),
//         );
//       }
//       apprCh = await this.loadUsableApproval(
//         actor,
//         data.approvalChallengeId,
//         a.subjectHash,
//         data.locationId,
//       );
//     }
//     if (a.needs.idProof && !data.idProof) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const reason = data.reason ?? apprCh?.reason ?? null;
//     if (a.needs.reason && (!reason || reason.length < 10)) {
//       throw new BadRequestError("Write the reason (at least 10 characters).");
//     }

//     const groupId = uuidv4();
//     const primaryKey = payloads[0].recordKey;
//     const approvedBy =
//       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);

//     const prepared: PreparedMigration = {
//       kind: "verified",
//       main: a.main,
//       bonus: a.bonus,
//       tickets: a.tickets,
//       primaryKey,
//       groupId,
//       persist: async (tx, ids) => {
//         await this.persistClaims(tx, actor, {
//           kind: "verified",
//           payloads,
//           groupId,
//           locationId: data.locationId,
//           ids,
//           approvedBy,
//           reason,
//           a,
//           data,
//           otpCh,
//           apprCh,
//         });
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "claimed",
//           `Migrated ${payloads.length} old card(s) (₹${a.totalValue})`,
//           {
//             groupId,
//             jtis: payloads.map((p) => p.jti),
//             total: a.totalValue,
//             tickets: a.tickets,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//             noCard: a.noCard,
//             phoneState: a.phoneState,
//             otp: !!otpCh,
//             approvedBy,
//             selfWaived: a.waivedApproval,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//     return { kind: "prepared", prepared };
//   }

//   // ------------------------------------------------------------------
//   // Manual override (no record / stale data) - admin roles only
//   // ------------------------------------------------------------------
//   async prepareManual(
//     actor: MigrationActor,
//     dto: LegacyManualDTO,
//   ): Promise<PreparedMigration> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Turn on legacy migration checks first. While they are off, use the normal migration screen.",
//       );
//     }
//     // A cashier can NEVER do this, whatever the settings say.
//     if (
//       !ADMIN_ROLES.includes(actor.role) ||
//       !eff.manualRoles.includes(actor.role)
//     ) {
//       throw new ForbiddenError(
//         "Only a Store Manager or the super admin can do a manual migration",
//       );
//     }
//     this.assertLocation(actor, dto.locationId);
//     this.assertNewUid(eff, dto.rfidUid);
//     const total = dto.mainBalance + dto.bonusBalance;
//     if (total <= 0 && dto.ticketBalance <= 0) {
//       throw new BadRequestError("Enter a balance to migrate");
//     }
//     if (
//       actor.role !== "tenant_super_admin" &&
//       eff.manualMax !== null &&
//       total > eff.manualMax
//     ) {
//       throw new ForbiddenError(
//         `A Store Manager can migrate at most ₹${eff.manualMax} manually. Ask the super admin.`,
//       );
//     }
//     if (
//       eff.noCardIdCheckAbove !== null &&
//       total >= eff.noCardIdCheckAbove &&
//       !dto.idProof
//     ) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const groupId = uuidv4();
//     const key = `manual:${uuidv4()}`;
//     return {
//       kind: "manual",
//       main: dto.mainBalance,
//       bonus: dto.bonusBalance,
//       tickets: dto.ticketBalance,
//       primaryKey: dto.oldReference ? dto.oldReference.slice(0, 100) : key,
//       groupId,
//       persist: async (tx, ids) => {
//         try {
//           await LegacyMigrationClaim.create(
//             {
//               id: uuidv4(),
//               tenantId: actor.tenantId,
//               locationId: dto.locationId,
//               sourceLabel: eff.sourceLabel,
//               recordKey: key,
//               oldRfid: null,
//               jti: null,
//               kind: "manual",
//               amountMain: dto.mainBalance.toFixed(2),
//               amountBonus: dto.bonusBalance.toFixed(2),
//               amountTickets: dto.ticketBalance,
//               customerId: ids.customerId,
//               cardId: ids.cardId,
//               walletTransactionId: ids.walletTransactionId,
//               groupId,
//               claimedBy: actor.userId,
//               approvedBy: null,
//               reason: dto.reason,
//               status: "active",
//               meta: {
//                 idProof: dto.idProof ?? null,
//                 oldReference: dto.oldReference ?? null,
//               },
//             } as any,
//             { transaction: tx },
//           );
//         } catch (e) {
//           throw this.mapUnique(e);
//         }
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "manual_override",
//           `Manual migration ₹${total} - ${dto.reason}`.slice(0, 300),
//           {
//             groupId,
//             total,
//             tickets: dto.ticketBalance,
//             reason: dto.reason,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//   }

//   // ------------------------------------------------------------------
//   // Adding another old card later to an already-migrated customer
//   // ------------------------------------------------------------------
//   async prepareAdditional(
//     actor: MigrationActor,
//     card: {
//       id: string;
//       customerId: string | null;
//       issuedLocationId: string | null;
//     },
//     customerPhone: string,
//     dto: {
//       codes: string[];
//       phone: string;
//       otpChallengeId?: string;
//       approvalChallengeId?: string;
//       idProof?: IdProof;
//       reason?: string;
//     },
//   ): Promise<PreparedMigration & { locationId: string }> {
//     const eff = await this.getEffective(actor.tenantId);
//     if (eff.mode === "off") {
//       throw new BadRequestError(
//         "Legacy migration checks are switched off for this company",
//       );
//     }
//     if (!card.customerId || !card.issuedLocationId) {
//       throw new BadRequestError("This card has no customer yet");
//     }
//     const locationId = card.issuedLocationId;
//     this.assertLocation(actor, locationId);

//     const prior = await LegacyMigrationClaim.count({
//       where: {
//         tenantId: actor.tenantId,
//         customerId: card.customerId,
//         status: "active",
//       },
//     });
//     if (prior === 0) {
//       throw new BadRequestError(
//         "This customer has no migrated old card yet. Use the normal migration screen.",
//       );
//     }

//     const payloads = this.verifyAll(eff, dto.codes);
//     const a = this.analyze(eff, actor, locationId, payloads, dto.phone);
//     const storedPhone = normalizePhone(customerPhone);
//     const phoneDiffers = !storedPhone || storedPhone !== a.givenPhone;
//     if (phoneDiffers) {
//       a.needs.otp = true;
//       a.needs.approval = true;
//       a.reasons.push(
//         "This phone differs from the number saved on the customer. Confirm with an OTP and a second person's approval.",
//       );
//       if (ADMIN_ROLES.includes(actor.role) && !a.noCard) {
//         a.needs.approval = false;
//         a.waivedApproval = true;
//       }
//     }
//     const claims = await this.findActiveClaims(
//       actor.tenantId,
//       eff.sourceLabel,
//       a.recordKeys,
//     );
//     if (claims.length) {
//       throw new ConflictError(
//         `This old card was already migrated on ${claims[0].claimedAt.toISOString().slice(0, 10)}.`,
//       );
//     }

//     let otpCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.otp) {
//       if (!dto.otpChallengeId || !a.givenPhone)
//         throw new ForbiddenError("An OTP to the customer's phone is required.");
//       otpCh = await this.loadUsableOtp(
//         actor,
//         dto.otpChallengeId,
//         a.givenPhone,
//         locationId,
//         true,
//       );
//     }
//     let apprCh: LegacyMigrationChallenge | null = null;
//     if (a.needs.approval) {
//       if (!dto.approvalChallengeId)
//         throw new ForbiddenError("A second person's approval is required.");
//       apprCh = await this.loadUsableApproval(
//         actor,
//         dto.approvalChallengeId,
//         a.subjectHash,
//         locationId,
//       );
//     }
//     if (a.needs.idProof && !dto.idProof) {
//       throw new BadRequestError(
//         "Enter the ID-proof note (type and last 4 characters).",
//       );
//     }
//     const reason = dto.reason ?? apprCh?.reason ?? null;
//     if (a.needs.reason && (!reason || reason.length < 10)) {
//       throw new BadRequestError("Write the reason (at least 10 characters).");
//     }

//     const groupId = uuidv4();
//     const approvedBy =
//       apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);
//     return {
//       kind: "additional",
//       locationId,
//       main: a.main,
//       bonus: a.bonus,
//       tickets: a.tickets,
//       primaryKey: payloads[0].recordKey,
//       groupId,
//       persist: async (tx, ids) => {
//         await this.persistClaims(tx, actor, {
//           kind: "verified",
//           payloads,
//           groupId,
//           locationId,
//           ids,
//           approvedBy,
//           reason,
//           a,
//           data: { idProof: dto.idProof },
//           otpCh,
//           apprCh,
//           additional: true,
//         });
//       },
//       afterCommit: async (ids) => {
//         await this.audit(
//           actor,
//           "claimed_additional",
//           `Added ${payloads.length} more old card(s) (₹${a.totalValue})`,
//           {
//             groupId,
//             jtis: payloads.map((p) => p.jti),
//             total: a.totalValue,
//             customerId: ids.customerId,
//             cardId: ids.cardId,
//             noCard: a.noCard,
//           },
//           ids.locationId,
//           ids.customerId,
//         );
//         await this.velocityFlag(actor, eff, ids.locationId);
//       },
//     };
//   }

//   // ------------------------------------------------------------------
//   // Shared persistence (inside the caller's DB transaction)
//   // ------------------------------------------------------------------
//   private mapUnique(e: unknown): Error {
//     if (e instanceof UniqueConstraintError) {
//       return new ConflictError(
//         "This old card was just migrated by someone else. It cannot be migrated twice.",
//       );
//     }
//     return e as Error;
//   }

//   private async persistClaims(
//     tx: Transaction,
//     actor: MigrationActor,
//     p: {
//       kind: "verified";
//       payloads: LegacyCodePayload[];
//       groupId: string;
//       locationId: string;
//       ids: { customerId: string; cardId: string; walletTransactionId: string };
//       approvedBy: string | null;
//       reason: string | null;
//       a: Analysis;
//       data: { idProof?: IdProof; rfidUid?: string };
//       otpCh: LegacyMigrationChallenge | null;
//       apprCh: LegacyMigrationChallenge | null;
//       additional?: boolean;
//     },
//   ) {
//     const eff = await this.getEffective(actor.tenantId);
//     for (const pl of p.payloads) {
//       try {
//         await LegacyMigrationClaim.create(
//           {
//             id: uuidv4(),
//             tenantId: actor.tenantId,
//             locationId: p.locationId,
//             sourceLabel: eff.sourceLabel,
//             recordKey: pl.recordKey,
//             oldRfid: normalizeUid(pl.oldRfid).slice(0, 50),
//             jti: pl.jti,
//             kind: "verified",
//             amountMain: pl.main.toFixed(2),
//             amountBonus: pl.bonus.toFixed(2),
//             amountTickets: pl.tickets,
//             customerId: p.ids.customerId,
//             cardId: p.ids.cardId,
//             walletTransactionId: p.ids.walletTransactionId,
//             groupId: p.groupId,
//             claimedBy: actor.userId,
//             approvedBy: p.approvedBy,
//             reason: p.reason,
//             status: "active",
//             meta: {
//               inputSource: pl.inputSource ?? null,
//               issuedBy: pl.issuedBy ?? null,
//               flags: pl.flags,
//               noCard: p.a.noCard,
//               phoneState: p.a.phoneState,
//               dormant: p.a.dormant,
//               otpChallengeId: p.otpCh?.id ?? null,
//               approvalChallengeId: p.apprCh?.id ?? null,
//               selfWaivedApproval: p.a.waivedApproval,
//               idProof: p.data.idProof ?? null,
//               additional: !!p.additional,
//               cardCount: p.payloads.length,
//             },
//           } as any,
//           { transaction: tx },
//         );
//       } catch (e) {
//         throw this.mapUnique(e);
//       }
//     }
//     // Each OTP / approval can be used exactly once. The conditional UPDATE
//     // inside the transaction also stops two requests racing on one challenge.
//     for (const ch of [p.otpCh, p.apprCh]) {
//       if (!ch) continue;
//       const [count] = await LegacyMigrationChallenge.update(
//         { consumedAt: new Date() },
//         { where: { id: ch.id, consumedAt: null } as any, transaction: tx },
//       );
//       if (count !== 1) {
//         throw new ConflictError(
//           "This OTP or approval was already used. Start again.",
//         );
//       }
//     }
//   }

//   // Flags, never blocks: many migrations by one person in a short time.
//   private async velocityFlag(
//     actor: MigrationActor,
//     eff: EffectiveSettings,
//     locationId: string,
//   ) {
//     try {
//       const hour = await LegacyMigrationClaim.count({
//         where: {
//           tenantId: actor.tenantId,
//           claimedBy: actor.userId,
//           claimedAt: { [Op.gte]: new Date(Date.now() - 3_600_000) },
//         },
//       });
//       const day = await LegacyMigrationClaim.count({
//         where: {
//           tenantId: actor.tenantId,
//           claimedBy: actor.userId,
//           claimedAt: { [Op.gte]: new Date(Date.now() - 86_400_000) },
//         },
//       });
//       if (hour > eff.velocityHour || day > eff.velocityDay) {
//         logger.warn("[LegacyMigration] velocity flag", {
//           userId: actor.userId,
//           hour,
//           day,
//         });
//         await this.audit(
//           actor,
//           "velocity_flag",
//           `Many migrations by one user (${hour}/hr, ${day}/day)`,
//           {
//             hour,
//             day,
//             limitHour: eff.velocityHour,
//             limitDay: eff.velocityDay,
//           },
//           locationId,
//         );
//       }
//     } catch {
//       /* flags are best-effort */
//     }
//   }

//   private async audit(
//     actor: MigrationActor,
//     event: string,
//     summary: string,
//     meta: Record<string, unknown>,
//     locationId?: string | null,
//     action: "create" | "settings_change" | string = "create",
//     entityId?: string | null,
//   ) {
//     // audit_logs.action is a DB ENUM we must not alter, so the real event name
//     // goes in meta.event with entityType "legacy_migration".
//     const enumAction =
//       action === "settings_change" ? "settings_change" : "create";
//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId: locationId ?? null,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: enumAction,
//       entityType: "legacy_migration",
//       entityId: entityId ?? null,
//       summary: summary.slice(0, 300),
//       meta: { event, ...meta },
//     });
//   }

//   // Used by the card service for "tenant exists" style sanity checks.
//   async tenantExists(tenantId: string) {
//     return !!(await Tenant.findByPk(tenantId));
//   }
// }

// export default new LegacyMigrationService();

// services/legacyMigration.service.ts
//
// Secure legacy-card migration. The cashier never types a balance: it comes
// from a SIGNED code issued by the legacy lookup app when the OLD card is
// tapped (or, for a customer who did not bring the card, when a Store Manager
// finds the record by the exact phone number). This service verifies those
// codes and decides which extra checks the migration needs:
//
//   card in hand, phone matches  -> migrate instantly, any amount, no OTP
//   card in hand, new/junk phone -> OTP to the phone being recorded
//   NO card ("noCard" code)      -> OTP always, + approval / ID note by amount
//   two cards, different phones  -> OTP + a Store Manager approval with reason
//
// IMPORTANT (also said in the UI): a phone number that someone merely SAYS is
// not proof. It is only compared with the hash inside the signed code, and the
// OTP proves the person holds that phone.
//
// With mode "off" (the default, and when no settings row exists) nothing in
// this file changes the existing migration behaviour.
import { isBranchScopedAdmin } from "../constants/roles.registry";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Op, Transaction, UniqueConstraintError } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import LegacyMigrationSettings, {
  LegacyMigrationMode,
} from "../db/models/legacyMigrationSettings";
import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
import LegacyMigrationChallenge from "../db/models/legacyMigrationChallenge";
import Tenant from "../db/models/tenant";
import { userRepository } from "../repositories/user.repository";
import whatsappService from "./whatsapp.service";
import smsService from "./sms.service";
import auditLogService from "./auditLog.service";
import logger from "../config/logger.config";
import { encryptSecret, decryptSecret } from "../utils/crypto.util";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  LegacyCodePayload,
  verifyLegacyCode,
  codeFailureMessage,
  cleanCodeInput,
  normalizePhone,
  phoneHash,
  safeEqualHex,
  maskPhone,
  maskRfid,
  logFingerprint,
  sha256Hex,
  safeRegex,
  normalizeUid,
} from "../utils/legacyMigrationCode.util";
import {
  LegacyApprovalDTO,
  LegacyManualDTO,
  LegacyPreviewDTO,
  LegacySendOtpDTO,
  LegacySettingsDTO,
  LegacyVerifyOtpDTO,
} from "../dto/legacyMigration.dto";

export interface MigrationActor {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface EffectiveSettings {
  mode: LegacyMigrationMode;
  secret: string | null;
  sourceLabel: string;
  codeTtlMin: number;
  maxCards: number;
  requirePhoneMatch: boolean;
  oldUidRe: RegExp | null;
  newUidRe: RegExp | null;
  otpAbove: number | null;
  approvalAbove: number | null;
  idCheckAbove: number | null;
  noCardApprovalAbove: number | null;
  noCardIdCheckAbove: number | null;
  dormantDays: number;
  dormantAbove: number | null;
  manualMax: number | null;
  manualRoles: string[];
  otpTemplate: string | null;
  velocityHour: number;
  velocityDay: number;
  vipBonusEnabled: boolean;
  vipBonusPct: number;
  vipBonusLocationIds: string[] | null; // null = every branch
}

export interface IdProof {
  type: string;
  last4: string;
}

export interface PreparedMigration {
  kind: "verified" | "manual" | "additional";
  main: number;
  bonus: number;
  tickets: number;
  // Legacy VIP goodwill (already INCLUDED in `bonus`). legacyVip also tells the
  // card service to switch the customer's VIP status to 'on'.
  legacyVip?: boolean;
  vipBonus?: number;
  // Stored in Customer.legacyGuid (STRING(100)) - the primary record key.
  primaryKey: string;
  groupId: string;
  // Runs INSIDE the migration transaction, after customer/card/wallet rows
  // exist. Writes the claim rows and consumes the OTP / approval challenges.
  persist: (
    tx: Transaction,
    ids: { customerId: string; cardId: string; walletTransactionId: string },
  ) => Promise<void>;
  // Runs after commit. Audit + velocity flags. Never throws.
  afterCommit: (ids: {
    customerId: string;
    cardId: string;
    locationId: string;
  }) => Promise<void>;
}

export type GateResult =
  | { kind: "typed" }
  | {
      kind: "replay";
      customerId: string;
      cardId: string;
      walletTransactionId: string | null;
    }
  | { kind: "prepared"; prepared: PreparedMigration };

interface Analysis {
  payloads: LegacyCodePayload[];
  recordKeys: string[];
  main: number;
  bonus: number;
  tickets: number;
  totalValue: number; // main + bonus (tickets are tokens, not money)
  vipEligible: boolean; // switch ON + branch selected + verified VIP code
  vipBonusAvailable: number; // what the bonus WOULD be if the cashier ticks it
  legacyVip: boolean; // eligible AND the cashier chose to apply it
  vipBonus: number; // bonus actually applied (0 unless ticked)
  noCard: boolean;
  ambiguous: boolean;
  typedInput: boolean;
  dormant: boolean;
  phoneState: "match" | "mismatch" | "junk" | "mixed" | "unknown";
  givenPhone: string | null;
  needs: {
    otp: boolean;
    approval: boolean;
    idProof: boolean;
    reason: boolean;
    approvalMustBeDifferentPerson: boolean;
  };
  reasons: string[];
  warnings: string[];
  waivedApproval: boolean;
  subjectHash: string;
}

const OTP_TTL_MIN = 10;
const OTP_VERIFIED_WINDOW_MIN = 15;
const APPROVAL_TTL_MIN = 10;
const OTP_MAX_ATTEMPTS = 5;
const APPROVAL_MAX_FAILS = 5;
const APPROVAL_FAIL_WINDOW_MIN = 15;

const ADMIN_ROLES = ["tenant_super_admin", "location_admin"];

const num = (v: unknown): number | null =>
  v === null || v === undefined || v === "" ? null : Number(v);

class LegacyMigrationService {
  // ------------------------------------------------------------------
  // Settings
  // ------------------------------------------------------------------
  async getEffective(tenantId: string): Promise<EffectiveSettings> {
    const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
    let secret: string | null = null;
    if (row?.secretEncrypted) {
      try {
        secret = decryptSecret(row.secretEncrypted);
      } catch {
        logger.error("[LegacyMigration] could not decrypt the signing secret");
      }
    }
    return {
      mode: row?.mode ?? "off",
      secret,
      sourceLabel: row?.sourceLabel ?? "legacy",
      codeTtlMin: row?.codeTtlMin ?? 15,
      maxCards: row?.maxCardsPerMigration ?? 5,
      requirePhoneMatch: row?.requirePhoneMatch ?? true,
      oldUidRe: safeRegex(row?.oldUidPattern),
      newUidRe: safeRegex(row?.newUidPattern),
      otpAbove: num(row?.otpAboveValue),
      approvalAbove: num(row?.approvalAboveValue),
      idCheckAbove: num(row?.idCheckAboveValue),
      noCardApprovalAbove: row ? num(row.noCardApprovalAbove) : 5000,
      noCardIdCheckAbove: row ? num(row.noCardIdCheckAbove) : 10000,
      dormantDays: row?.dormantDays ?? 365,
      dormantAbove: row ? num(row.dormantAboveValue) : 2000,
      manualMax: row ? num(row.manualOverrideMax) : 20000,
      manualRoles:
        Array.isArray(row?.manualOverrideRoles) &&
        row!.manualOverrideRoles!.length
          ? row!.manualOverrideRoles!
          : ["tenant_super_admin", "location_admin"],
      otpTemplate: row?.otpTemplateName ?? null,
      velocityHour: row?.velocityPerHour ?? 5,
      velocityDay: row?.velocityPerDay ?? 25,
      vipBonusEnabled: row?.legacyVipBonusEnabled === true,
      vipBonusPct: row?.legacyVipBonusPct ?? 10,
      vipBonusLocationIds: Array.isArray(row?.legacyVipBonusLocationIds)
        ? row!.legacyVipBonusLocationIds!
        : null,
    };
  }

  // Safe for the UI: the secret itself is never returned.
  async getSettingsPublic(tenantId: string) {
    const row = await LegacyMigrationSettings.findOne({ where: { tenantId } });
    const eff = await this.getEffective(tenantId);
    return {
      mode: eff.mode,
      secretSet: !!row?.secretEncrypted,
      sourceLabel: eff.sourceLabel,
      codeTtlMin: eff.codeTtlMin,
      maxCardsPerMigration: eff.maxCards,
      requirePhoneMatch: eff.requirePhoneMatch,
      oldUidPattern: row?.oldUidPattern ?? null,
      newUidPattern: row?.newUidPattern ?? null,
      otpAboveValue: eff.otpAbove,
      approvalAboveValue: eff.approvalAbove,
      idCheckAboveValue: eff.idCheckAbove,
      noCardApprovalAbove: eff.noCardApprovalAbove,
      noCardIdCheckAbove: eff.noCardIdCheckAbove,
      dormantDays: eff.dormantDays,
      dormantAboveValue: eff.dormantAbove,
      manualOverrideMax: eff.manualMax,
      manualOverrideRoles: eff.manualRoles,
      otpTemplateName: eff.otpTemplate,
      velocityPerHour: eff.velocityHour,
      velocityPerDay: eff.velocityDay,
      legacyVipBonusEnabled: eff.vipBonusEnabled,
      legacyVipBonusPct: eff.vipBonusPct,
      legacyVipBonusLocationIds: eff.vipBonusLocationIds,
    };
  }

  async updateSettings(actor: MigrationActor, dto: LegacySettingsDTO) {
    if (actor.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only the super admin can change these settings",
      );
    }
    for (const key of ["oldUidPattern", "newUidPattern"] as const) {
      const v = dto[key];
      if (v && !safeRegex(v)) {
        throw new BadRequestError(`${key} is not a valid pattern`);
      }
    }
    if (Array.isArray(dto.legacyVipBonusLocationIds)) {
      const ids = Array.from(new Set(dto.legacyVipBonusLocationIds));
      if (ids.length) {
        const found = await Location.count({
          where: { tenantId: actor.tenantId, id: { [Op.in]: ids } },
        });
        if (found !== ids.length) {
          throw new BadRequestError(
            "One of the selected branches does not belong to this company",
          );
        }
      }
      dto.legacyVipBonusLocationIds = ids;
    }
    const patch: Record<string, unknown> = {};
    const changed: string[] = [];
    for (const [k, v] of Object.entries(dto)) {
      if (v === undefined || k === "secret") continue;
      patch[k] = v;
      changed.push(k);
    }
    if (dto.secret) {
      patch.secretEncrypted = encryptSecret(dto.secret);
      changed.push("secret"); // the NAME only - never the value
    }
    if (dto.mode && dto.mode !== "off") {
      const existing = await LegacyMigrationSettings.findOne({
        where: { tenantId: actor.tenantId },
      });
      if (!dto.secret && !existing?.secretEncrypted) {
        throw new BadRequestError(
          "Set the signing secret before turning migration checks on",
        );
      }
    }
    patch.updatedBy = actor.userId;

    const existing = await LegacyMigrationSettings.findOne({
      where: { tenantId: actor.tenantId },
    });
    if (existing) {
      await existing.update(patch as any);
    } else {
      await LegacyMigrationSettings.create({
        tenantId: actor.tenantId,
        ...(patch as any),
      });
    }
    await this.audit(
      actor,
      "settings_changed",
      "Legacy migration settings changed",
      {
        changed,
        mode: dto.mode ?? undefined,
      },
      null,
      "settings_change",
    );
    return this.getSettingsPublic(actor.tenantId);
  }

  // ------------------------------------------------------------------
  // Code verification + analysis
  // ------------------------------------------------------------------
  private verifyAll(
    eff: EffectiveSettings,
    rawCodes: string[],
  ): LegacyCodePayload[] {
    if (!eff.secret) {
      throw new BadRequestError(
        "Legacy migration is not set up (signing secret missing). Ask the super admin.",
      );
    }
    const cleaned = rawCodes.map(cleanCodeInput);
    if (cleaned.length === 0)
      throw new BadRequestError("Add at least one migration code");
    if (cleaned.length > eff.maxCards) {
      throw new BadRequestError(
        `You can merge at most ${eff.maxCards} old cards in one migration`,
      );
    }
    if (new Set(cleaned).size !== cleaned.length) {
      throw new BadRequestError("The same migration code was added twice");
    }
    const payloads: LegacyCodePayload[] = [];
    cleaned.forEach((code, i) => {
      const res = verifyLegacyCode(code, eff.secret!);
      if (!res.ok) {
        logger.warn("[LegacyMigration] code rejected", {
          reason: res.reason,
          fp: logFingerprint(code),
        });
        throw new BadRequestError(
          `${cleaned.length > 1 ? `Code ${i + 1}: ` : ""}${codeFailureMessage(res.reason)}`,
        );
      }
      const p = res.payload;
      if (p.source !== eff.sourceLabel) {
        throw new BadRequestError(
          "This code is from a different system, not this company's old software",
        );
      }
      // Company-level freshness (can be shorter than the code's own expiry).
      const ageSec = Math.floor(Date.now() / 1000) - p.iat;
      if (ageSec > eff.codeTtlMin * 60 + 60) {
        throw new BadRequestError(codeFailureMessage("expired"));
      }
      if (eff.oldUidRe && !eff.oldUidRe.test(normalizeUid(p.oldRfid))) {
        throw new BadRequestError(
          `Card ${maskRfid(p.oldRfid)} does not look like an OLD card id`,
        );
      }
      payloads.push(p);
    });
    if (new Set(payloads.map((p) => p.jti)).size !== payloads.length) {
      throw new BadRequestError("The same migration code was added twice");
    }
    if (new Set(payloads.map((p) => p.recordKey)).size !== payloads.length) {
      throw new BadRequestError(
        "Two of these codes are for the same old record",
      );
    }
    return payloads;
  }

  private parseLegacyDate(s: string | null): Date | null {
    if (!s) return null;
    const d = new Date(String(s).replace(" ", "T") + "+05:30");
    return Number.isNaN(d.getTime()) ? null : d;
  }

  private analyze(
    eff: EffectiveSettings,
    actor: MigrationActor,
    locationId: string,
    payloads: LegacyCodePayload[],
    givenPhoneRaw: string | undefined | null,
    applyVip = false,
  ): Analysis {
    const main = payloads.reduce((a, p) => a + p.main, 0);
    const bonus = payloads.reduce((a, p) => a + p.bonus, 0);
    const tickets = payloads.reduce((a, p) => a + p.tickets, 0);
    const totalValue = main + bonus;
    // Goodwill bonus: only for codes carrying the SIGNED legacyVip flag, only
    // while the super admin has the switch ON. % of that code's main + bonus
    // (tickets are tokens, not money).
    const vipPayloads = payloads.filter((p) => p.flags?.legacyVip === true);
    const branchOk =
      eff.vipBonusLocationIds === null ||
      eff.vipBonusLocationIds.includes(locationId);
    const vipEligible =
      eff.vipBonusEnabled && branchOk && vipPayloads.length > 0;
    const vipBonusAvailable = vipEligible
      ? Math.round(
          (vipPayloads.reduce((x, p) => x + p.main + p.bonus, 0) *
            eff.vipBonusPct) /
            100,
        )
      : 0;
    // The cashier decides per customer: nothing is applied unless ticked.
    const legacyVip = vipEligible && applyVip === true;
    const vipBonus = legacyVip ? vipBonusAvailable : 0;
    const noCard = payloads.some((p) => p.flags?.noCard === true);
    const ambiguous = payloads.some((p) => p.flags?.ambiguous === true);
    const typedInput = payloads.some((p) => p.flags?.typedInput === true);

    const cutoff = Date.now() - eff.dormantDays * 86_400_000;
    const dormant = payloads.some((p) => {
      const d = this.parseLegacyDate(p.lastActivity);
      return d ? d.getTime() < cutoff : false;
    });

    const hashes = payloads.map((p) => p.phoneHash);
    const junk =
      hashes.some((h) => !h) || payloads.some((p) => p.flags?.junkPhone);
    const distinct = new Set(hashes.filter((h): h is string => !!h));
    const mixed = !junk && distinct.size > 1;
    const givenPhone = normalizePhone(givenPhoneRaw ?? "");

    let phoneState: Analysis["phoneState"] = "unknown";
    if (mixed) phoneState = "mixed";
    else if (junk) phoneState = "junk";
    else if (givenPhone && eff.secret) {
      const only = [...distinct][0];
      phoneState = safeEqualHex(phoneHash(eff.secret, givenPhone), only)
        ? "match"
        : "mismatch";
    }

    const reasons: string[] = [];
    const warnings: string[] = [];

    // ---- OTP ----
    let otp = false;
    if (noCard) {
      otp = true;
      reasons.push(
        "The customer did not bring the old card, so an OTP to their phone is required.",
      );
    }
    if (
      eff.requirePhoneMatch &&
      (phoneState === "mismatch" ||
        phoneState === "junk" ||
        phoneState === "mixed")
    ) {
      otp = true;
      reasons.push(
        phoneState === "junk"
          ? "The old record has no valid phone number, so the new number must be confirmed with an OTP."
          : phoneState === "mixed"
            ? "The old cards have different phone numbers. Confirm the one number to keep with an OTP."
            : "This number is different from the one on the old card. Confirm it with an OTP.",
      );
    }
    if (eff.otpAbove !== null && totalValue >= eff.otpAbove) {
      otp = true;
      reasons.push(`Balances of ₹${eff.otpAbove} or more need an OTP.`);
    }

    // ---- approval ----
    let approval = false;
    let mustBeDifferent = false;
    if (mixed) {
      approval = true;
      reasons.push(
        "Old cards with different phone numbers need a Store Manager's approval with a reason.",
      );
    }
    if (ambiguous) {
      approval = true;
      reasons.push(
        "More than one old record shared this card. A Store Manager must approve.",
      );
    }
    if (eff.approvalAbove !== null && totalValue >= eff.approvalAbove) {
      approval = true;
      reasons.push(
        `Balances of ₹${eff.approvalAbove} or more need a Store Manager's approval.`,
      );
    }
    if (noCard) {
      mustBeDifferent = true;
      if (
        eff.noCardApprovalAbove !== null &&
        totalValue >= eff.noCardApprovalAbove
      ) {
        approval = true;
        reasons.push(
          `Without the old card, balances of ₹${eff.noCardApprovalAbove} or more need a second person's approval.`,
        );
      }
      if (
        dormant &&
        eff.dormantAbove !== null &&
        totalValue >= eff.dormantAbove
      ) {
        approval = true;
        reasons.push(
          `This record has been unused for over ${eff.dormantDays} days, so a second person must approve.`,
        );
      }
    }

    // Option A: a Store Manager / super admin doing a normal (card in hand)
    // migration IS the approver, so the extra approval step is waived - but a
    // written reason is still needed when risk flags were present.
    let waivedApproval = false;
    let reasonNeeded = false;
    if (approval && !noCard && ADMIN_ROLES.includes(actor.role)) {
      waivedApproval = true;
      approval = false;
      reasonNeeded = mixed || ambiguous;
    } else if (approval) {
      reasonNeeded = mixed || ambiguous;
    }

    // ---- ID proof note ----
    let idProof = false;
    if (eff.idCheckAbove !== null && totalValue >= eff.idCheckAbove) {
      idProof = true;
      reasons.push(
        `Balances of ₹${eff.idCheckAbove} or more need an ID-proof note (type + last 4 characters).`,
      );
    }
    if (
      noCard &&
      eff.noCardIdCheckAbove !== null &&
      totalValue >= eff.noCardIdCheckAbove
    ) {
      idProof = true;
      reasons.push(
        `Without the old card, balances of ₹${eff.noCardIdCheckAbove} or more need an ID-proof note.`,
      );
    }

    if (typedInput) warnings.push("The old card id was typed, not tapped.");
    if (dormant) warnings.push(`Unused for over ${eff.dormantDays} days.`);
    if (phoneState === "mismatch")
      warnings.push("Phone number differs from the old record.");

    const subject = JSON.stringify({
      keys: payloads.map((p) => p.recordKey).sort(),
      v: [main, bonus, tickets],
      phone: givenPhone,
      actor: actor.userId,
      loc: locationId,
      noCard,
    });

    return {
      payloads,
      recordKeys: payloads.map((p) => p.recordKey),
      main,
      bonus,
      tickets,
      totalValue,
      vipEligible,
      vipBonusAvailable,
      legacyVip,
      vipBonus,
      noCard,
      ambiguous,
      typedInput,
      dormant,
      phoneState,
      givenPhone,
      needs: {
        otp,
        approval,
        idProof,
        reason: reasonNeeded,
        approvalMustBeDifferentPerson: mustBeDifferent,
      },
      reasons,
      warnings,
      waivedApproval,
      subjectHash: sha256Hex(subject),
    };
  }

  // Throws if any old record was already claimed. A claim by THIS actor with
  // the same group is reported separately so a retry can return the original.
  private async findActiveClaims(
    tenantId: string,
    sourceLabel: string,
    keys: string[],
  ) {
    return LegacyMigrationClaim.findAll({
      where: {
        tenantId,
        sourceLabel,
        recordKey: { [Op.in]: keys },
        status: "active",
      },
    });
  }

  // "This old card was already migrated on 12 Nov 2026 at Jalandhar for
  // customer Rahul Sharma. ..." so staff at another branch know exactly where
  // the balance went. Never throws: falls back to the date-only wording.
  private async alreadyMigratedMessage(claim: LegacyMigrationClaim) {
    let when = claim.claimedAt.toISOString().slice(0, 10);
    try {
      when = claim.claimedAt.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      /* keep ISO date */
    }
    let where = "";
    let who = "";
    try {
      if (claim.locationId) {
        const loc = await Location.findOne({
          where: { id: claim.locationId, tenantId: claim.tenantId },
          attributes: ["name"],
        });
        if (loc?.name) where = ` at ${loc.name}`;
      }
      if (claim.customerId) {
        const cust = await Customer.findOne({
          where: { id: claim.customerId, tenantId: claim.tenantId },
          attributes: ["name"],
        });
        if (cust?.name) who = ` for customer ${cust.name}`;
      }
    } catch {
      /* date-only wording is fine */
    }
    return (
      `This old card was already migrated on ${when}${where}${who}. ` +
      `It cannot be migrated again. Please look the customer up by phone number in GameOn.`
    );
  }

  private assertLocation(actor: MigrationActor, locationId: string) {
    if (
      actor.role !== "tenant_super_admin" &&
      !actor.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only migrate customers at your own branch",
      );
    }
  }

  private assertNewUid(eff: EffectiveSettings, rfidUid: string | undefined) {
    if (!rfidUid) return;
    const uid = normalizeUid(rfidUid);
    if (eff.oldUidRe && eff.oldUidRe.test(uid)) {
      throw new BadRequestError(
        "That is an OLD-system card id. Tap a new GameOn card instead.",
      );
    }
    if (eff.newUidRe && !eff.newUidRe.test(uid)) {
      throw new BadRequestError(
        "That card id does not look like a GameOn card. Tap a new GameOn card.",
      );
    }
  }

  // ------------------------------------------------------------------
  // Preview (never claims anything)
  // ------------------------------------------------------------------
  async preview(actor: MigrationActor, dto: LegacyPreviewDTO) {
    const eff = await this.getEffective(actor.tenantId);
    if (eff.mode === "off") {
      throw new BadRequestError(
        "Legacy migration checks are switched off for this company",
      );
    }
    this.assertLocation(actor, dto.locationId);
    this.assertNewUid(eff, dto.rfidUid);
    const payloads = this.verifyAll(eff, dto.codes);
    const analysis = this.analyze(
      eff,
      actor,
      dto.locationId,
      payloads,
      dto.phone,
      dto.applyVipBonus === true,
    );

    const claims = await this.findActiveClaims(
      actor.tenantId,
      eff.sourceLabel,
      analysis.recordKeys,
    );
    if (claims.length) {
      throw new ConflictError(await this.alreadyMigratedMessage(claims[0]));
    }

    let otpVerified = false;
    if (dto.otpChallengeId && analysis.givenPhone) {
      otpVerified = !!(await this.loadUsableOtp(
        actor,
        dto.otpChallengeId,
        analysis.givenPhone,
        dto.locationId,
        false,
      ));
    }
    // Amounts are shown at once when the customer brought the card. For a
    // no-card migration they appear only AFTER the OTP proves the phone, so
    // a manager cannot window-shop balances.
    const reveal = !analysis.noCard || otpVerified;

    await this.audit(
      actor,
      "code_verified",
      `Verified ${payloads.length} legacy code(s)`,
      {
        jtis: payloads.map((p) => p.jti),
        noCard: analysis.noCard,
      },
      dto.locationId,
    );

    return {
      valid: true,
      cardCount: payloads.length,
      cards: payloads.map((p) => ({
        name: p.name,
        phoneMasked: maskPhone(p.phoneLast3),
        oldCard: maskRfid(p.oldRfid),
        lastActivity: p.lastActivity,
        ...(reveal ? { main: p.main, bonus: p.bonus, tickets: p.tickets } : {}),
      })),
      totals: reveal
        ? {
            main: analysis.main,
            bonus: analysis.bonus,
            tickets: analysis.tickets,
            vipBonus: analysis.vipBonus,
          }
        : null,
      legacyVip: reveal ? analysis.legacyVip : false,
      vipBonus: reveal ? analysis.vipBonus : 0,
      // For the cashier's tick-box: shown only once amounts are revealed.
      vipEligible: reveal ? analysis.vipEligible : false,
      vipBonusAvailable: reveal ? analysis.vipBonusAvailable : 0,
      vipBonusPct: reveal && analysis.vipEligible ? eff.vipBonusPct : null,
      amountsHidden: !reveal,
      phoneState: analysis.phoneState,
      noCard: analysis.noCard,
      required: {
        otp: analysis.needs.otp,
        otpVerified,
        approval: analysis.needs.approval,
        approvalMustBeDifferentPerson:
          analysis.needs.approvalMustBeDifferentPerson,
        idProof: analysis.needs.idProof,
        reason: analysis.needs.reason,
      },
      reasons: analysis.reasons,
      warnings: analysis.warnings,
      note: "A phone number someone says out loud is not proof. The OTP is.",
    };
  }

  // ------------------------------------------------------------------
  // OTP (own table - never the customer-portal OTP store)
  // ------------------------------------------------------------------
  async sendOtp(actor: MigrationActor, dto: LegacySendOtpDTO) {
    const eff = await this.getEffective(actor.tenantId);
    if (eff.mode === "off") {
      throw new BadRequestError(
        "Legacy migration checks are switched off for this company",
      );
    }
    this.assertLocation(actor, dto.locationId);
    const phone = normalizePhone(dto.phone);
    if (!phone)
      throw new BadRequestError("Enter a valid 10-digit mobile number");

    const now = Date.now();
    const since = (min: number) => new Date(now - min * 60_000);
    const [perPhone10, perPhoneDay, perUserHour] = await Promise.all([
      LegacyMigrationChallenge.count({
        where: {
          tenantId: actor.tenantId,
          purpose: "otp",
          phone,
          createdAt: { [Op.gte]: since(10) },
        },
      }),
      LegacyMigrationChallenge.count({
        where: {
          tenantId: actor.tenantId,
          purpose: "otp",
          phone,
          createdAt: { [Op.gte]: since(1440) },
        },
      }),
      LegacyMigrationChallenge.count({
        where: {
          tenantId: actor.tenantId,
          purpose: "otp",
          actingUserId: actor.userId,
          createdAt: { [Op.gte]: since(60) },
        },
      }),
    ]);
    if (perPhone10 >= 3) {
      throw new ForbiddenError(
        "Too many OTPs were sent to this number. Wait 10 minutes.",
      );
    }
    if (perPhoneDay >= 10 || perUserHour >= 15) {
      throw new ForbiddenError(
        "OTP limit reached. Ask a Store Manager for help.",
      );
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const id = uuidv4();
    await LegacyMigrationChallenge.create({
      id,
      tenantId: actor.tenantId,
      purpose: "otp",
      phone,
      codeHash: sha256Hex(`${id}:${phone}:${code}`),
      attempts: 0,
      subjectHash: null,
      actingUserId: actor.userId,
      approverId: null,
      locationId: dto.locationId,
      ref: null,
      reason: null,
      expiresAt: new Date(now + OTP_TTL_MIN * 60_000),
      verifiedAt: null,
      consumedAt: null,
    } as any);

    let channel: "whatsapp" | "sms" | null = null;
    try {
      await whatsappService.sendOtp(phone, code, eff.otpTemplate);
      channel = "whatsapp";
    } catch (err) {
      // Include the real reason (Meta error text / "not configured") so a failed
      // OTP can be diagnosed from the server log. No secrets are in this message.
      logger.warn("[LegacyMigration] WhatsApp OTP failed", {
        phoneLast3: phone.slice(-3),
        reason: (err as Error)?.message ?? String(err),
      });
      // SMS only if Twilio is actually configured for this deployment.
      if (
        process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_FROM_NUMBER
      ) {
        try {
          await smsService.sendOtp(phone, code);
          channel = "sms";
        } catch {
          logger.warn("[LegacyMigration] SMS OTP failed", {
            phoneLast3: phone.slice(-3),
          });
        }
      }
    }
    await this.audit(
      actor,
      channel ? "otp_sent" : "otp_send_failed",
      `OTP ${channel ? "sent" : "could not be sent"} to ***${phone.slice(-3)}`,
      {
        challengeId: id,
        channel,
        phoneLast3: phone.slice(-3),
      },
      dto.locationId,
    );

    if (!channel) {
      throw new BadRequestError(
        "The OTP could not be delivered (the number may not be on WhatsApp). Try again, or ask a Store Manager.",
      );
    }
    return { challengeId: id, channel, expiresInSeconds: OTP_TTL_MIN * 60 };
  }

  async verifyOtp(actor: MigrationActor, dto: LegacyVerifyOtpDTO) {
    const ch = await LegacyMigrationChallenge.findOne({
      where: { id: dto.challengeId, tenantId: actor.tenantId, purpose: "otp" },
    });
    if (!ch || ch.actingUserId !== actor.userId) {
      throw new NotFoundError("OTP request not found. Send a new OTP.");
    }
    if (ch.consumedAt)
      throw new ConflictError("This OTP was already used. Send a new one.");
    if (ch.expiresAt.getTime() < Date.now()) {
      throw new BadRequestError("This OTP has expired. Send a new one.");
    }
    if (ch.verifiedAt) return { verified: true };
    if (ch.attempts >= OTP_MAX_ATTEMPTS) {
      throw new ForbiddenError("Too many wrong OTPs. Send a new one.");
    }
    await ch.increment("attempts");
    const expected = sha256Hex(`${ch.id}:${ch.phone}:${dto.code}`);
    if (!ch.codeHash || !safeEqualHex(expected, ch.codeHash)) {
      const left = OTP_MAX_ATTEMPTS - (ch.attempts + 1);
      await this.audit(
        actor,
        "otp_wrong",
        "Wrong migration OTP entered",
        { challengeId: ch.id },
        ch.locationId,
      );
      throw new BadRequestError(
        left > 0
          ? `Wrong OTP. ${left} attempt(s) left.`
          : "Wrong OTP. Send a new one.",
      );
    }
    await ch.update({ verifiedAt: new Date() });
    await this.audit(
      actor,
      "otp_verified",
      "Migration OTP verified",
      { challengeId: ch.id },
      ch.locationId,
    );
    return { verified: true };
  }

  // Loads an OTP challenge that is verified, unused, and bound to this exact
  // user + phone + branch. Returns null (preview) or throws (execute).
  private async loadUsableOtp(
    actor: MigrationActor,
    challengeId: string,
    phone: string,
    locationId: string,
    strict: boolean,
  ) {
    const fail = (msg: string) => {
      if (strict) throw new ForbiddenError(msg);
      return null;
    };
    const ch = await LegacyMigrationChallenge.findOne({
      where: { id: challengeId, tenantId: actor.tenantId, purpose: "otp" },
    });
    if (!ch) return fail("OTP not found. Send and verify an OTP first.");
    if (ch.actingUserId !== actor.userId)
      return fail("This OTP was requested by someone else.");
    if (ch.phone !== phone)
      return fail("This OTP was sent to a different phone number.");
    if (ch.locationId !== locationId)
      return fail("This OTP was requested at a different branch.");
    if (!ch.verifiedAt)
      return fail("Enter the OTP the customer received first.");
    if (ch.consumedAt)
      return fail("This OTP was already used. Send a new one.");
    if (
      ch.verifiedAt.getTime() <
      Date.now() - OTP_VERIFIED_WINDOW_MIN * 60_000
    ) {
      return fail("This OTP check has expired. Send a new OTP.");
    }
    return ch;
  }

  // ------------------------------------------------------------------
  // Second-person approval (own username + password, checked here)
  // ------------------------------------------------------------------
  async createApproval(actor: MigrationActor, dto: LegacyApprovalDTO) {
    const eff = await this.getEffective(actor.tenantId);
    if (eff.mode === "off") {
      throw new BadRequestError(
        "Legacy migration checks are switched off for this company",
      );
    }
    this.assertLocation(actor, dto.locationId);
    const payloads = this.verifyAll(eff, dto.codes);
    const analysis = this.analyze(
      eff,
      actor,
      dto.locationId,
      payloads,
      dto.phone,
    );
    if (!analysis.needs.approval) {
      throw new BadRequestError("No approval is needed for this migration");
    }
    if (analysis.needs.reason && !dto.reason) {
      throw new BadRequestError(
        "Write the reason for this approval (at least 10 characters)",
      );
    }

    // Lock-out: too many wrong passwords from this cashier or for this name.
    const since = new Date(Date.now() - APPROVAL_FAIL_WINDOW_MIN * 60_000);
    const uname = dto.approverUsername.trim().toLowerCase().slice(0, 140);
    const [byActor, byName] = await Promise.all([
      LegacyMigrationChallenge.count({
        where: {
          tenantId: actor.tenantId,
          purpose: "approval_fail",
          actingUserId: actor.userId,
          createdAt: { [Op.gte]: since },
        },
      }),
      LegacyMigrationChallenge.count({
        where: {
          tenantId: actor.tenantId,
          purpose: "approval_fail",
          ref: uname,
          createdAt: { [Op.gte]: since },
        },
      }),
    ]);
    if (byActor >= APPROVAL_MAX_FAILS || byName >= APPROVAL_MAX_FAILS) {
      throw new ForbiddenError(
        "Too many wrong approval attempts. Wait 15 minutes.",
      );
    }

    const recordFail = async (why: string) => {
      await LegacyMigrationChallenge.create({
        id: uuidv4(),
        tenantId: actor.tenantId,
        purpose: "approval_fail",
        phone: null,
        codeHash: null,
        attempts: 0,
        subjectHash: null,
        actingUserId: actor.userId,
        approverId: null,
        locationId: dto.locationId,
        ref: uname,
        reason: why.slice(0, 200),
        expiresAt: new Date(Date.now() + APPROVAL_FAIL_WINDOW_MIN * 60_000),
        verifiedAt: null,
        consumedAt: null,
      } as any);
      await this.audit(
        actor,
        "approval_failed",
        "Migration approval failed",
        { why },
        dto.locationId,
      );
    };

    // CHANGED - looked up inside the actor's own company, so it stays right
    // once two companies can share a username.
    const approver = await userRepository.findByUsernameInScope(
      dto.approverUsername.trim(),
      actor.tenantId,
    );
    const generic =
      "Approver username or password is wrong, or they are not allowed to approve here.";
    if (
      !approver ||
      !approver.isActive ||
      approver.tenantId !== actor.tenantId
    ) {
      await recordFail("unknown_or_inactive");
      throw new ForbiddenError(generic);
    }
    if (!bcrypt.compareSync(dto.approverPassword, approver.passwordHash)) {
      await recordFail("bad_password");
      throw new ForbiddenError(generic);
    }
    const roleName: string | undefined = (approver as any).Role?.name;
    if (!roleName || !ADMIN_ROLES.includes(roleName)) {
      await recordFail("role_not_allowed");
      throw new ForbiddenError(generic);
    }
    if (isBranchScopedAdmin(roleName)) {
      const locs = await userRepository.getLocationIds(approver.id);
      if (!locs.includes(dto.locationId)) {
        await recordFail("no_branch_access");
        throw new ForbiddenError(generic);
      }
    }
    if (approver.id === actor.userId) {
      await recordFail("self_approval");
      throw new ForbiddenError(
        "You cannot approve your own migration. Ask a different Store Manager.",
      );
    }

    const id = uuidv4();
    await LegacyMigrationChallenge.create({
      id,
      tenantId: actor.tenantId,
      purpose: "approval",
      phone: analysis.givenPhone,
      codeHash: null,
      attempts: 0,
      subjectHash: analysis.subjectHash,
      actingUserId: actor.userId,
      approverId: approver.id,
      locationId: dto.locationId,
      ref: null,
      reason: dto.reason ?? null,
      expiresAt: new Date(Date.now() + APPROVAL_TTL_MIN * 60_000),
      verifiedAt: new Date(),
      consumedAt: null,
    } as any);
    await this.audit(
      actor,
      "approval_granted",
      "Migration approved by a second person",
      {
        challengeId: id,
        approverId: approver.id,
        jtis: payloads.map((p) => p.jti),
      },
      dto.locationId,
    );
    return {
      approvalChallengeId: id,
      approverName: approver.name,
      expiresInSeconds: APPROVAL_TTL_MIN * 60,
    };
  }

  private async loadUsableApproval(
    actor: MigrationActor,
    id: string,
    subjectHash: string,
    locationId: string,
  ) {
    const ch = await LegacyMigrationChallenge.findOne({
      where: { id, tenantId: actor.tenantId, purpose: "approval" },
    });
    if (!ch || ch.actingUserId !== actor.userId)
      throw new ForbiddenError(
        "Approval not found. Ask the manager to approve again.",
      );
    if (ch.consumedAt)
      throw new ForbiddenError("This approval was already used.");
    if (ch.expiresAt.getTime() < Date.now())
      throw new ForbiddenError(
        "This approval expired. Ask the manager to approve again.",
      );
    if (ch.locationId !== locationId)
      throw new ForbiddenError(
        "This approval was given at a different branch.",
      );
    if (ch.subjectHash !== subjectHash) {
      throw new ForbiddenError(
        "The cards, amount or phone changed after approval. Ask the manager to approve again.",
      );
    }
    return ch;
  }

  // ------------------------------------------------------------------
  // The gate used by CardService.migrateLegacyCustomer
  // ------------------------------------------------------------------
  async gate(
    actor: MigrationActor,
    data: {
      locationId: string;
      phone: string;
      rfidUid: string;
      legacyMainBalance?: number;
      legacyBonusBalance?: number;
      legacyTicketBalance?: number;
      migrationCodes?: string[];
      otpChallengeId?: string;
      approvalChallengeId?: string;
      idProof?: IdProof;
      reason?: string;
      applyVipBonus?: boolean;
    },
  ): Promise<GateResult> {
    const eff = await this.getEffective(actor.tenantId);
    if (eff.mode === "off") return { kind: "typed" };

    const codes = data.migrationCodes ?? [];

    if (eff.mode === "shadow") {
      // Accept the typed body exactly as today; only LOG what would differ.
      try {
        const typedTotal =
          (data.legacyMainBalance ?? 0) + (data.legacyBonusBalance ?? 0);
        if (codes.length === 0) {
          await this.audit(
            actor,
            "shadow_no_code",
            "Shadow: typed migration without a code",
            {
              typedMain: data.legacyMainBalance ?? 0,
              typedBonus: data.legacyBonusBalance ?? 0,
              typedTickets: data.legacyTicketBalance ?? 0,
            },
            data.locationId,
          );
        } else {
          const payloads = this.verifyAll(eff, codes);
          const a = this.analyze(
            eff,
            actor,
            data.locationId,
            payloads,
            data.phone,
          );
          const claims = await this.findActiveClaims(
            actor.tenantId,
            eff.sourceLabel,
            a.recordKeys,
          );
          await this.audit(
            actor,
            "shadow_compare",
            "Shadow: typed vs signed amounts",
            {
              typedTotal,
              signedTotal: a.totalValue,
              mismatch:
                typedTotal !== a.totalValue ||
                (data.legacyTicketBalance ?? 0) !== a.tickets,
              alreadyClaimed: claims.length > 0,
              phoneState: a.phoneState,
              wouldNeed: a.needs,
            },
            data.locationId,
          );
        }
      } catch (err) {
        await this.audit(
          actor,
          "shadow_error",
          "Shadow: code could not be verified",
          {
            error: (err as Error).message?.slice(0, 200),
          },
          data.locationId,
        );
      }
      return { kind: "typed" };
    }

    // ---------------------------- enforce ----------------------------
    if (codes.length === 0) {
      await this.audit(
        actor,
        "rejected_no_code",
        "Rejected: migration without a code",
        {},
        data.locationId,
      );
      throw new BadRequestError(
        "Balances now come from the old card. Tap the old card in the lookup app and press 'Send to GameOn'.",
      );
    }
    if (
      (data.legacyMainBalance ?? 0) > 0 ||
      (data.legacyBonusBalance ?? 0) > 0 ||
      (data.legacyTicketBalance ?? 0) > 0
    ) {
      await this.audit(
        actor,
        "rejected_typed_balance",
        "Rejected: balances were typed",
        {},
        data.locationId,
      );
      throw new BadRequestError(
        "Balances cannot be typed. They come from the signed old-card code.",
      );
    }
    this.assertNewUid(eff, data.rfidUid);

    const payloads = this.verifyAll(eff, codes);
    const a = this.analyze(
      eff,
      actor,
      data.locationId,
      payloads,
      data.phone,
      data.applyVipBonus === true,
    );
    if (!a.givenPhone)
      throw new BadRequestError("Enter a valid 10-digit phone number");

    // Retry of the very same request? Return the original instead of failing.
    const claims = await this.findActiveClaims(
      actor.tenantId,
      eff.sourceLabel,
      a.recordKeys,
    );
    if (claims.length > 0) {
      const sameGroup =
        claims.length === a.recordKeys.length &&
        new Set(claims.map((c) => c.groupId)).size === 1 &&
        claims.every((c) => c.claimedBy === actor.userId);
      if (sameGroup) {
        const c = claims[0];
        if (c.customerId && c.cardId) {
          return {
            kind: "replay",
            customerId: c.customerId,
            cardId: c.cardId,
            walletTransactionId: c.walletTransactionId,
          };
        }
      }
      await this.audit(
        actor,
        "rejected_already_claimed",
        "Rejected: old card already migrated",
        {
          jtis: payloads.map((p) => p.jti),
        },
        data.locationId,
      );
      throw new ConflictError(await this.alreadyMigratedMessage(claims[0]));
    }

    // ---- required checks ----
    let otpCh: LegacyMigrationChallenge | null = null;
    if (a.needs.otp) {
      if (!data.otpChallengeId) {
        throw new ForbiddenError(
          `An OTP to the customer's phone is required. ${a.reasons[0] ?? ""}`.trim(),
        );
      }
      otpCh = await this.loadUsableOtp(
        actor,
        data.otpChallengeId,
        a.givenPhone,
        data.locationId,
        true,
      );
    }
    let apprCh: LegacyMigrationChallenge | null = null;
    if (a.needs.approval) {
      if (!data.approvalChallengeId) {
        throw new ForbiddenError(
          `A second person's approval is required. ${a.reasons.find((r) => /approv/i.test(r)) ?? ""}`.trim(),
        );
      }
      apprCh = await this.loadUsableApproval(
        actor,
        data.approvalChallengeId,
        a.subjectHash,
        data.locationId,
      );
    }
    if (a.needs.idProof && !data.idProof) {
      throw new BadRequestError(
        "Enter the ID-proof note (type and last 4 characters).",
      );
    }
    const reason = data.reason ?? apprCh?.reason ?? null;
    if (a.needs.reason && (!reason || reason.length < 10)) {
      throw new BadRequestError("Write the reason (at least 10 characters).");
    }

    const groupId = uuidv4();
    const primaryKey = payloads[0].recordKey;
    const approvedBy =
      apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);

    const prepared: PreparedMigration = {
      kind: "verified",
      main: a.main,
      bonus: a.bonus + a.vipBonus,
      tickets: a.tickets,
      legacyVip: a.legacyVip,
      vipBonus: a.vipBonus,
      primaryKey,
      groupId,
      persist: async (tx, ids) => {
        await this.persistClaims(tx, actor, {
          kind: "verified",
          payloads,
          groupId,
          locationId: data.locationId,
          ids,
          approvedBy,
          reason,
          a,
          data,
          otpCh,
          apprCh,
        });
      },
      afterCommit: async (ids) => {
        await this.audit(
          actor,
          "claimed",
          `Migrated ${payloads.length} old card(s) (₹${a.totalValue})`,
          {
            groupId,
            jtis: payloads.map((p) => p.jti),
            total: a.totalValue,
            tickets: a.tickets,
            customerId: ids.customerId,
            cardId: ids.cardId,
            noCard: a.noCard,
            phoneState: a.phoneState,
            otp: !!otpCh,
            approvedBy,
            selfWaived: a.waivedApproval,
            legacyVip: a.legacyVip,
            vipBonus: a.vipBonus,
            vipBonusPct: a.legacyVip ? eff.vipBonusPct : null,
            vipEligibleNotApplied: a.vipEligible && !a.legacyVip,
          },
          ids.locationId,
          ids.customerId,
        );
        await this.velocityFlag(actor, eff, ids.locationId);
      },
    };
    return { kind: "prepared", prepared };
  }

  // ------------------------------------------------------------------
  // Manual override (no record / stale data) - admin roles only
  // ------------------------------------------------------------------
  async prepareManual(
    actor: MigrationActor,
    dto: LegacyManualDTO,
  ): Promise<PreparedMigration> {
    const eff = await this.getEffective(actor.tenantId);
    if (eff.mode === "off") {
      throw new BadRequestError(
        "Turn on legacy migration checks first. While they are off, use the normal migration screen.",
      );
    }
    // A cashier can NEVER do this, whatever the settings say.
    if (
      !ADMIN_ROLES.includes(actor.role) ||
      !eff.manualRoles.includes(actor.role)
    ) {
      throw new ForbiddenError(
        "Only a Store Manager or the super admin can do a manual migration",
      );
    }
    this.assertLocation(actor, dto.locationId);
    this.assertNewUid(eff, dto.rfidUid);
    const total = dto.mainBalance + dto.bonusBalance;
    if (total <= 0 && dto.ticketBalance <= 0) {
      throw new BadRequestError("Enter a balance to migrate");
    }
    if (
      actor.role !== "tenant_super_admin" &&
      eff.manualMax !== null &&
      total > eff.manualMax
    ) {
      throw new ForbiddenError(
        `A Store Manager can migrate at most ₹${eff.manualMax} manually. Ask the super admin.`,
      );
    }
    if (
      eff.noCardIdCheckAbove !== null &&
      total >= eff.noCardIdCheckAbove &&
      !dto.idProof
    ) {
      throw new BadRequestError(
        "Enter the ID-proof note (type and last 4 characters).",
      );
    }
    const groupId = uuidv4();
    const key = `manual:${uuidv4()}`;
    return {
      kind: "manual",
      main: dto.mainBalance,
      bonus: dto.bonusBalance,
      tickets: dto.ticketBalance,
      primaryKey: dto.oldReference ? dto.oldReference.slice(0, 100) : key,
      groupId,
      persist: async (tx, ids) => {
        try {
          await LegacyMigrationClaim.create(
            {
              id: uuidv4(),
              tenantId: actor.tenantId,
              locationId: dto.locationId,
              sourceLabel: eff.sourceLabel,
              recordKey: key,
              oldRfid: null,
              jti: null,
              kind: "manual",
              amountMain: dto.mainBalance.toFixed(2),
              amountBonus: dto.bonusBalance.toFixed(2),
              amountTickets: dto.ticketBalance,
              customerId: ids.customerId,
              cardId: ids.cardId,
              walletTransactionId: ids.walletTransactionId,
              groupId,
              claimedBy: actor.userId,
              approvedBy: null,
              reason: dto.reason,
              status: "active",
              meta: {
                idProof: dto.idProof ?? null,
                oldReference: dto.oldReference ?? null,
              },
            } as any,
            { transaction: tx },
          );
        } catch (e) {
          throw this.mapUnique(e);
        }
      },
      afterCommit: async (ids) => {
        await this.audit(
          actor,
          "manual_override",
          `Manual migration ₹${total} - ${dto.reason}`.slice(0, 300),
          {
            groupId,
            total,
            tickets: dto.ticketBalance,
            reason: dto.reason,
            customerId: ids.customerId,
            cardId: ids.cardId,
          },
          ids.locationId,
          ids.customerId,
        );
        await this.velocityFlag(actor, eff, ids.locationId);
      },
    };
  }

  // ------------------------------------------------------------------
  // Adding another old card later to an already-migrated customer
  // ------------------------------------------------------------------
  async prepareAdditional(
    actor: MigrationActor,
    card: {
      id: string;
      customerId: string | null;
      issuedLocationId: string | null;
    },
    customerPhone: string,
    dto: {
      codes: string[];
      phone: string;
      otpChallengeId?: string;
      approvalChallengeId?: string;
      idProof?: IdProof;
      reason?: string;
      applyVipBonus?: boolean;
    },
  ): Promise<PreparedMigration & { locationId: string }> {
    const eff = await this.getEffective(actor.tenantId);
    if (eff.mode === "off") {
      throw new BadRequestError(
        "Legacy migration checks are switched off for this company",
      );
    }
    if (!card.customerId || !card.issuedLocationId) {
      throw new BadRequestError("This card has no customer yet");
    }
    const locationId = card.issuedLocationId;
    this.assertLocation(actor, locationId);

    const prior = await LegacyMigrationClaim.count({
      where: {
        tenantId: actor.tenantId,
        customerId: card.customerId,
        status: "active",
      },
    });
    if (prior === 0) {
      throw new BadRequestError(
        "This customer has no migrated old card yet. Use the normal migration screen.",
      );
    }

    const payloads = this.verifyAll(eff, dto.codes);
    const a = this.analyze(
      eff,
      actor,
      locationId,
      payloads,
      dto.phone,
      dto.applyVipBonus === true,
    );
    const storedPhone = normalizePhone(customerPhone);
    const phoneDiffers = !storedPhone || storedPhone !== a.givenPhone;
    if (phoneDiffers) {
      a.needs.otp = true;
      a.needs.approval = true;
      a.reasons.push(
        "This phone differs from the number saved on the customer. Confirm with an OTP and a second person's approval.",
      );
      if (ADMIN_ROLES.includes(actor.role) && !a.noCard) {
        a.needs.approval = false;
        a.waivedApproval = true;
      }
    }
    const claims = await this.findActiveClaims(
      actor.tenantId,
      eff.sourceLabel,
      a.recordKeys,
    );
    if (claims.length) {
      throw new ConflictError(await this.alreadyMigratedMessage(claims[0]));
    }

    let otpCh: LegacyMigrationChallenge | null = null;
    if (a.needs.otp) {
      if (!dto.otpChallengeId || !a.givenPhone)
        throw new ForbiddenError("An OTP to the customer's phone is required.");
      otpCh = await this.loadUsableOtp(
        actor,
        dto.otpChallengeId,
        a.givenPhone,
        locationId,
        true,
      );
    }
    let apprCh: LegacyMigrationChallenge | null = null;
    if (a.needs.approval) {
      if (!dto.approvalChallengeId)
        throw new ForbiddenError("A second person's approval is required.");
      apprCh = await this.loadUsableApproval(
        actor,
        dto.approvalChallengeId,
        a.subjectHash,
        locationId,
      );
    }
    if (a.needs.idProof && !dto.idProof) {
      throw new BadRequestError(
        "Enter the ID-proof note (type and last 4 characters).",
      );
    }
    const reason = dto.reason ?? apprCh?.reason ?? null;
    if (a.needs.reason && (!reason || reason.length < 10)) {
      throw new BadRequestError("Write the reason (at least 10 characters).");
    }

    const groupId = uuidv4();
    const approvedBy =
      apprCh?.approverId ?? (a.waivedApproval ? actor.userId : null);
    return {
      kind: "additional",
      locationId,
      main: a.main,
      bonus: a.bonus + a.vipBonus,
      tickets: a.tickets,
      legacyVip: a.legacyVip,
      vipBonus: a.vipBonus,
      primaryKey: payloads[0].recordKey,
      groupId,
      persist: async (tx, ids) => {
        await this.persistClaims(tx, actor, {
          kind: "verified",
          payloads,
          groupId,
          locationId,
          ids,
          approvedBy,
          reason,
          a,
          data: { idProof: dto.idProof },
          otpCh,
          apprCh,
          additional: true,
        });
      },
      afterCommit: async (ids) => {
        await this.audit(
          actor,
          "claimed_additional",
          `Added ${payloads.length} more old card(s) (₹${a.totalValue})`,
          {
            groupId,
            jtis: payloads.map((p) => p.jti),
            total: a.totalValue,
            customerId: ids.customerId,
            cardId: ids.cardId,
            noCard: a.noCard,
          },
          ids.locationId,
          ids.customerId,
        );
        await this.velocityFlag(actor, eff, ids.locationId);
      },
    };
  }

  // ------------------------------------------------------------------
  // Shared persistence (inside the caller's DB transaction)
  // ------------------------------------------------------------------
  private mapUnique(e: unknown): Error {
    if (e instanceof UniqueConstraintError) {
      return new ConflictError(
        "This old card was just migrated by someone else. It cannot be migrated twice.",
      );
    }
    return e as Error;
  }

  private async persistClaims(
    tx: Transaction,
    actor: MigrationActor,
    p: {
      kind: "verified";
      payloads: LegacyCodePayload[];
      groupId: string;
      locationId: string;
      ids: { customerId: string; cardId: string; walletTransactionId: string };
      approvedBy: string | null;
      reason: string | null;
      a: Analysis;
      data: { idProof?: IdProof; rfidUid?: string };
      otpCh: LegacyMigrationChallenge | null;
      apprCh: LegacyMigrationChallenge | null;
      additional?: boolean;
    },
  ) {
    const eff = await this.getEffective(actor.tenantId);
    for (const pl of p.payloads) {
      try {
        await LegacyMigrationClaim.create(
          {
            id: uuidv4(),
            tenantId: actor.tenantId,
            locationId: p.locationId,
            sourceLabel: eff.sourceLabel,
            recordKey: pl.recordKey,
            oldRfid: normalizeUid(pl.oldRfid).slice(0, 50),
            jti: pl.jti,
            kind: "verified",
            amountMain: pl.main.toFixed(2),
            amountBonus: pl.bonus.toFixed(2),
            amountTickets: pl.tickets,
            customerId: p.ids.customerId,
            cardId: p.ids.cardId,
            walletTransactionId: p.ids.walletTransactionId,
            groupId: p.groupId,
            claimedBy: actor.userId,
            approvedBy: p.approvedBy,
            reason: p.reason,
            status: "active",
            meta: {
              inputSource: pl.inputSource ?? null,
              issuedBy: pl.issuedBy ?? null,
              flags: pl.flags,
              noCard: p.a.noCard,
              phoneState: p.a.phoneState,
              dormant: p.a.dormant,
              otpChallengeId: p.otpCh?.id ?? null,
              approvalChallengeId: p.apprCh?.id ?? null,
              selfWaivedApproval: p.a.waivedApproval,
              idProof: p.data.idProof ?? null,
              additional: !!p.additional,
              cardCount: p.payloads.length,
              legacyVip: pl.flags?.legacyVip === true,
              vipBonusGroup: p.a.vipBonus, // goodwill credited for the whole group
            },
          } as any,
          { transaction: tx },
        );
      } catch (e) {
        throw this.mapUnique(e);
      }
    }
    // Each OTP / approval can be used exactly once. The conditional UPDATE
    // inside the transaction also stops two requests racing on one challenge.
    for (const ch of [p.otpCh, p.apprCh]) {
      if (!ch) continue;
      const [count] = await LegacyMigrationChallenge.update(
        { consumedAt: new Date() },
        { where: { id: ch.id, consumedAt: null } as any, transaction: tx },
      );
      if (count !== 1) {
        throw new ConflictError(
          "This OTP or approval was already used. Start again.",
        );
      }
    }
  }

  // Flags, never blocks: many migrations by one person in a short time.
  private async velocityFlag(
    actor: MigrationActor,
    eff: EffectiveSettings,
    locationId: string,
  ) {
    try {
      const hour = await LegacyMigrationClaim.count({
        where: {
          tenantId: actor.tenantId,
          claimedBy: actor.userId,
          claimedAt: { [Op.gte]: new Date(Date.now() - 3_600_000) },
        },
      });
      const day = await LegacyMigrationClaim.count({
        where: {
          tenantId: actor.tenantId,
          claimedBy: actor.userId,
          claimedAt: { [Op.gte]: new Date(Date.now() - 86_400_000) },
        },
      });
      if (hour > eff.velocityHour || day > eff.velocityDay) {
        logger.warn("[LegacyMigration] velocity flag", {
          userId: actor.userId,
          hour,
          day,
        });
        await this.audit(
          actor,
          "velocity_flag",
          `Many migrations by one user (${hour}/hr, ${day}/day)`,
          {
            hour,
            day,
            limitHour: eff.velocityHour,
            limitDay: eff.velocityDay,
          },
          locationId,
        );
      }
    } catch {
      /* flags are best-effort */
    }
  }

  private async audit(
    actor: MigrationActor,
    event: string,
    summary: string,
    meta: Record<string, unknown>,
    locationId?: string | null,
    action: "create" | "settings_change" | string = "create",
    entityId?: string | null,
  ) {
    // audit_logs.action is a DB ENUM we must not alter, so the real event name
    // goes in meta.event with entityType "legacy_migration".
    const enumAction =
      action === "settings_change" ? "settings_change" : "create";
    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: locationId ?? null,
      actorId: actor.userId,
      actorRole: actor.role,
      action: enumAction,
      entityType: "legacy_migration",
      entityId: entityId ?? null,
      summary: summary.slice(0, 300),
      meta: { event, ...meta },
    });
  }

  // Used by the card service for "tenant exists" style sanity checks.
  async tenantExists(tenantId: string) {
    return !!(await Tenant.findByPk(tenantId));
  }
}

export default new LegacyMigrationService();
