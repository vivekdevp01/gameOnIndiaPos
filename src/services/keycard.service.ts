// // src/services/keycard.service.ts
// //
// // NEW (Reader Key Card) - everything the backend does for T12A-VT Key Cards
// // (design doc V1.02):
// //   * per-branch settings (WiFi, init password, server, port, window, Sign Key)
// //   * "write plan": the exact blocks + keys the card-writer must apply
// //   * read-back verification (decrypts on the SERVER - the AES key never leaves it)
// //   * confirm / fail / lost / erase, with a status history per card
// //
// // SUPER ADMIN ONLY. The card-writing itself (talking to the USB reader) is done
// // by the desktop writer; this service never touches hardware.
// //
// // Secrets: Key A, AES key and the Key B master come from env vars, never the DB.
// // Settings secrets (WiFi password, init password, Sign Key) are stored encrypted.
// // No secret is ever written to a log, an audit entry or an error message.

// import crypto from "crypto";
// import { Op } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Location from "../db/models/location";
// import User from "../db/models/user";
// import KeycardSettings from "../db/models/keycardSettings";
// import KeycardIssue, { KeycardIssueStatus } from "../db/models/keycardIssue";
// import auditLogService from "./auditLog.service";
// import { encryptSecret, decryptSecret } from "../utils/crypto.util";
// import {
//   BadRequestError,
//   ForbiddenError,
//   InternalServerError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   KC,
//   KeyCardConfig,
//   blocksToPayload,
//   buildBaseUrl,
//   buildFlagBlock,
//   buildPlaintext,
//   buildTransportTrailer,
//   buildTrailer,
//   decryptPayload,
//   deriveKeyB,
//   encryptPayload,
//   fromHex,
//   normalizeUid,
//   parsePlaintext,
//   payloadToBlocks,
//   toHex,
//   validateConfig,
// } from "../utils/keycard.util";
// import {
//   ConfirmEraseKeycardDTO,
//   ConfirmKeycardDTO,
//   ErasePlanKeycardDTO,
//   FailKeycardDTO,
//   LostKeycardDTO,
//   PlanKeycardDTO,
//   UpsertKeycardSettingsDTO,
//   VerifyKeycardDTO,
// } from "../dto/keycard.dto";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface KeyMaterial {
//   keyA: Buffer;
//   aesKey: Buffer;
//   keyBMaster: Buffer;
//   /** "test" = the public keys printed in the vendor document */
//   keySet: "production" | "test";
// }

// // The keys printed in the vendor's design document. Public, so never "secret".
// const DOC_TEST_KEY_A = Buffer.from("A0A1A2A3A4A5", "hex");
// const DOC_TEST_AES = Buffer.from("000102030405060708090A0B0C0D0E0F", "hex");

// const ACTIVE: KeycardIssueStatus[] = ["planned", "data_verified", "written"];
// const ZERO16 = Buffer.alloc(16, 0);
// // no look-alike characters (0/O, 1/l/I) - the password is typed by hand sometimes
// const PASSWORD_ALPHABET =
//   "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

// function sha256Hex(b: Buffer): string {
//   return crypto.createHash("sha256").update(b).digest("hex");
// }

// function randomPassword(len: number): string {
//   let out = "";
//   for (let i = 0; i < len; i++)
//     out += PASSWORD_ALPHABET[crypto.randomInt(PASSWORD_ALPHABET.length)];
//   return out;
// }

// class KeycardService {
//   // ───────────────────────── guards & helpers ─────────────────────────────

//   // Super admin = every branch of the tenant. Branch manager (location_admin)
//   // = ONLY the branches in his own scope. Everyone else (cashier etc.) = no access.
//   private assertAccess(creator: CreatorContext) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       creator.role !== "location_admin"
//     ) {
//       throw new ForbiddenError(
//         "Only a super admin or a branch manager can manage reader Key Cards",
//       );
//     }
//   }

//   private canSeeLocation(creator: CreatorContext, locationId: string) {
//     return (
//       creator.role === "tenant_super_admin" ||
//       (creator.locationIds ?? []).includes(locationId)
//     );
//   }

//   private async assertLocation(creator: CreatorContext, locationId: string) {
//     const loc = await Location.findOne({
//       where: { id: locationId, tenantId: creator.tenantId },
//     });
//     // A manager asking for another branch gets the same 404 as a branch that does not exist.
//     if (!loc || !this.canSeeLocation(creator, locationId))
//       throw new NotFoundError("Branch not found");
//     return loc;
//   }

//   private async actorName(userId: string): Promise<string | null> {
//     const u = await User.findByPk(userId);
//     return u ? u.name : null;
//   }

//   /** Reads the keys from env on every call (so a redeploy with new keys needs no code change). */
//   loadKeyMaterial(): KeyMaterial {
//     const a = process.env.KEYCARD_KEY_A;
//     const aes = process.env.KEYCARD_AES_KEY;
//     const master = process.env.KEYCARD_KEYB_MASTER;
//     const anySet = !!(a || aes || master);

//     if (a && aes && master) {
//       let keyA: Buffer, aesKey: Buffer, keyBMaster: Buffer;
//       try {
//         keyA = fromHex(a, 6, "KEYCARD_KEY_A");
//         aesKey = fromHex(aes, 16, "KEYCARD_AES_KEY");
//         keyBMaster = fromHex(master, 32, "KEYCARD_KEYB_MASTER");
//       } catch (e: any) {
//         throw new InternalServerError(
//           `Key Card key configuration is invalid: ${e.message}`,
//         );
//       }
//       const isTest = keyA.equals(DOC_TEST_KEY_A) || aesKey.equals(DOC_TEST_AES);
//       return {
//         keyA,
//         aesKey,
//         keyBMaster,
//         keySet: isTest ? "test" : "production",
//       };
//     }
//     if (anySet) {
//       throw new InternalServerError(
//         "Key Card keys are only partly configured - KEYCARD_KEY_A, KEYCARD_AES_KEY and KEYCARD_KEYB_MASTER are all required",
//       );
//     }
//     if (
//       process.env.KEYCARD_USE_TEST_KEYS === "1" &&
//       process.env.NODE_ENV !== "production"
//     ) {
//       return {
//         keyA: DOC_TEST_KEY_A,
//         aesKey: DOC_TEST_AES,
//         keyBMaster: crypto
//           .createHash("sha256")
//           .update("gameon-keycard-TEST-master")
//           .digest(),
//         keySet: "test",
//       };
//     }
//     throw new InternalServerError(
//       "Key Card keys are not configured on the server",
//     );
//   }

//   private async loadConfig(
//     creator: CreatorContext,
//     locationId: string,
//   ): Promise<KeyCardConfig> {
//     const s = await KeycardSettings.findOne({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     if (!s) {
//       throw new BadRequestError(
//         "Set up the Key Card settings for this branch first",
//       );
//     }
//     return {
//       configWindowMin: s.configWindowMin,
//       wifiSsid: s.wifiSsid,
//       wifiPassword: s.wifiPasswordEnc ? decryptSecret(s.wifiPasswordEnc) : "",
//       initPassword: decryptSecret(s.initPasswordEnc),
//       serverAddress: s.serverAddress,
//       port: s.port,
//       signKey: s.signKeyEnc ? decryptSecret(s.signKeyEnc) : null,
//     };
//   }

//   private maskedSettings(s: KeycardSettings) {
//     return {
//       configured: true,
//       locationId: s.locationId,
//       wifiSsid: s.wifiSsid,
//       hasWifiPassword: !!s.wifiPasswordEnc,
//       initPasswordSet: true,
//       serverAddress: s.serverAddress,
//       port: s.port,
//       resultingBaseUrl: buildBaseUrl(s.serverAddress, s.port),
//       configWindowMin: s.configWindowMin,
//       hasSignKey: !!s.signKeyEnc,
//       updatedAt: s.updatedAt,
//     };
//   }

//   private publicIssue(i: KeycardIssue) {
//     return {
//       id: i.id,
//       locationId: i.locationId,
//       cardUid: i.cardUid,
//       status: i.status,
//       cardState: i.cardState,
//       keySet: i.keySet,
//       issuedBy: i.issuedBy,
//       issuedByName: i.issuedByName,
//       note: i.note,
//       failureReason: i.failureReason,
//       verifiedAt: i.verifiedAt,
//       writtenAt: i.writtenAt,
//       erasedAt: i.erasedAt,
//       lostAt: i.lostAt,
//       createdAt: i.createdAt,
//     };
//   }

//   private async getIssue(
//     creator: CreatorContext,
//     id: string,
//   ): Promise<KeycardIssue> {
//     const issue = await KeycardIssue.findOne({
//       where: { id, tenantId: creator.tenantId },
//     });
//     if (!issue || !this.canSeeLocation(creator, issue.locationId))
//       throw new NotFoundError("Key Card record not found");
//     return issue;
//   }

//   private audit(
//     creator: CreatorContext,
//     locationId: string,
//     action: "create" | "update" | "delete" | "settings_change",
//     entityType: "keycard_settings" | "keycard",
//     entityId: string,
//     summary: string,
//     meta: Record<string, unknown> = {},
//     actorName: string | null = null,
//   ) {
//     return auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId,
//       actorId: creator.userId,
//       actorName,
//       actorRole: creator.role,
//       action,
//       entityType,
//       entityId,
//       summary,
//       meta, // never contains keys, passwords or card data
//     });
//   }

//   // ───────────────────────── key status ───────────────────────────────────

//   getKeyStatus(creator: CreatorContext) {
//     this.assertAccess(creator);
//     try {
//       const k = this.loadKeyMaterial();
//       return {
//         configured: true,
//         keySet: k.keySet,
//         usingTestKeys: k.keySet === "test",
//         message:
//           k.keySet === "test"
//             ? "TEST keys are in use - these are public (printed in the vendor document). Cards made now only suit readers that still have the vendor's test keys."
//             : "Production keys are configured.",
//       };
//     } catch (e: any) {
//       return {
//         configured: false,
//         keySet: null,
//         usingTestKeys: false,
//         message: e.message as string,
//       };
//     }
//   }

//   // ───────────────────────── settings ─────────────────────────────────────

//   async getSettings(creator: CreatorContext, locationId: string) {
//     this.assertAccess(creator);
//     await this.assertLocation(creator, locationId);
//     const s = await KeycardSettings.findOne({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     if (!s) return { configured: false, locationId };
//     return this.maskedSettings(s);
//   }

//   async upsertSettings(
//     creator: CreatorContext,
//     locationId: string,
//     dto: UpsertKeycardSettingsDTO,
//   ) {
//     this.assertAccess(creator);
//     await this.assertLocation(creator, locationId);

//     const existing = await KeycardSettings.findOne({
//       where: { tenantId: creator.tenantId, locationId },
//     });

//     // init password: generate | given | keep | (first time and none => error)
//     let initPassword: string;
//     let generated: string | null = null;
//     if (dto.generateInitPassword) {
//       generated = randomPassword(KC.LEN.INIT_PASSWORD);
//       initPassword = generated;
//     } else if (dto.initPassword) {
//       initPassword = dto.initPassword;
//     } else if (existing) {
//       initPassword = decryptSecret(existing.initPasswordEnc);
//     } else {
//       throw new BadRequestError(
//         "Init password is required the first time - type one or choose 'generate'",
//       );
//     }

//     const wifiPassword =
//       dto.wifiPassword !== undefined
//         ? dto.wifiPassword
//         : existing?.wifiPasswordEnc
//           ? decryptSecret(existing.wifiPasswordEnc)
//           : "";

//     let signKey: string | null;
//     if (dto.clearSignKey) signKey = null;
//     else if (dto.signKey) signKey = dto.signKey;
//     else
//       signKey = existing?.signKeyEnc
//         ? decryptSecret(existing.signKeyEnc)
//         : null;

//     const candidate: KeyCardConfig = {
//       configWindowMin: dto.configWindowMin,
//       wifiSsid: dto.wifiSsid,
//       wifiPassword,
//       initPassword,
//       serverAddress: dto.serverAddress,
//       port: dto.port,
//       signKey,
//     };
//     const errs = validateConfig(candidate);
//     if (errs.length) throw new BadRequestError(errs.join("; "));

//     const values = {
//       wifiSsid: candidate.wifiSsid,
//       wifiPasswordEnc: wifiPassword ? encryptSecret(wifiPassword) : null,
//       initPasswordEnc: encryptSecret(initPassword),
//       serverAddress: candidate.serverAddress,
//       port: candidate.port,
//       configWindowMin: candidate.configWindowMin,
//       signKeyEnc: signKey ? encryptSecret(signKey) : null,
//       updatedBy: creator.userId,
//     };

//     let row: KeycardSettings;
//     if (existing) {
//       await existing.update(values);
//       row = existing;
//     } else {
//       row = await KeycardSettings.create({
//         tenantId: creator.tenantId,
//         locationId,
//         ...values,
//       });
//     }

//     const warnings: string[] = [];
//     if (existing && (dto.initPassword || dto.generateInitPassword)) {
//       warnings.push(
//         "Readers that are already set up keep their old init password and will refuse cards with the new one until the reader is formatted and set up again.",
//       );
//     }
//     await this.audit(
//       creator,
//       locationId,
//       "settings_change",
//       "keycard_settings",
//       row.id,
//       existing ? "Key Card settings updated" : "Key Card settings created",
//       {
//         serverAddress: row.serverAddress,
//         port: row.port,
//         configWindowMin: row.configWindowMin,
//         initPasswordChanged: !!(dto.initPassword || dto.generateInitPassword),
//         wifiPasswordChanged: dto.wifiPassword !== undefined,
//         signKeySet: !!signKey,
//       },
//       await this.actorName(creator.userId),
//     );

//     return {
//       settings: this.maskedSettings(row),
//       // shown ONCE, only when the server generated it - write it down
//       generatedInitPassword: generated,
//       warnings,
//     };
//   }

//   // ───────────────────────── write plan ───────────────────────────────────

//   async createPlan(creator: CreatorContext, dto: PlanKeycardDTO) {
//     this.assertAccess(creator);
//     await this.assertLocation(creator, dto.locationId);

//     let uid: string;
//     try {
//       uid = normalizeUid(dto.cardUid);
//     } catch (e: any) {
//       throw new BadRequestError(e.message);
//     }

//     const config = await this.loadConfig(creator, dto.locationId);
//     const errs = validateConfig(config);
//     if (errs.length)
//       throw new BadRequestError(
//         `Key Card settings are not valid: ${errs.join("; ")}`,
//       );

//     const keys = this.loadKeyMaterial();
//     const payload = buildPlaintext(config);
//     const cipher = encryptPayload(payload, keys.aesKey);
//     const fingerprint = sha256Hex(cipher);
//     const keyB = deriveKeyB(keys.keyBMaster, uid);
//     const name = await this.actorName(creator.userId);

//     const issue = await sequelize.transaction(async (t) => {
//       // a newer plan for the same card replaces any older live one
//       await KeycardIssue.update(
//         { status: "replaced" },
//         {
//           where: {
//             tenantId: creator.tenantId,
//             cardUid: uid,
//             status: { [Op.in]: ACTIVE },
//           },
//           transaction: t,
//         },
//       );
//       return KeycardIssue.create(
//         {
//           tenantId: creator.tenantId,
//           locationId: dto.locationId,
//           cardUid: uid,
//           cardState: dto.cardState,
//           configFingerprint: fingerprint,
//           keySet: keys.keySet,
//           issuedBy: creator.userId,
//           issuedByName: name,
//           note: dto.note ?? null,
//           failureReason: null,
//           verifiedAt: null,
//           writtenAt: null,
//           erasedAt: null,
//           lostAt: null,
//         },
//         { transaction: t },
//       );
//     });

//     await this.audit(
//       creator,
//       dto.locationId,
//       "create",
//       "keycard",
//       issue.id,
//       `Key Card write planned for card ${uid}`,
//       {
//         cardUid: uid,
//         cardState: dto.cardState,
//         keySet: keys.keySet,
//       },
//       name,
//     );

//     const keyAHex = toHex(keys.keyA);
//     const keyBHex = toHex(keyB);
//     const trailerHex = toHex(buildTrailer(keys.keyA, keyB));
//     const trailerAuth =
//       dto.cardState === "blank"
//         ? {
//             keyType: "A",
//             key: toHex(KC.TRANSPORT_KEY),
//             fallback: { keyType: "B", key: toHex(KC.TRANSPORT_KEY) },
//           }
//         : { keyType: "B", key: keyBHex };

//     const warnings: string[] = [];
//     if (keys.keySet === "test") {
//       warnings.push(
//         "TEST keys: this card only suits readers that still have the vendor's public test keys.",
//       );
//     }

//     return {
//       issueId: issue.id,
//       cardUid: uid,
//       cardState: dto.cardState,
//       keySet: keys.keySet,
//       warnings,
//       steps: [
//         {
//           order: 1,
//           phase: "trailers",
//           title: "Set sector keys and access bits (sectors 1, 2, 3)",
//           ops: KC.TRAILER_BLOCKS.map((block) => ({
//             block,
//             auth: trailerAuth,
//             write: trailerHex,
//           })),
//         },
//         {
//           order: 2,
//           phase: "data",
//           title: "Write the 8 data blocks (Key B)",
//           ops: payloadToBlocks(cipher).map((b) => ({
//             block: b.block,
//             auth: { keyType: "B", key: keyBHex },
//             write: toHex(b.data),
//           })),
//         },
//         {
//           order: 3,
//           phase: "readback",
//           title: "Read the 8 data blocks back (Key A) and send them to verify",
//           submitTo: `/keycards/${issue.id}/verify`,
//           ops: KC.DATA_BLOCKS.map((block) => ({
//             block,
//             auth: { keyType: "A", key: keyAHex },
//             read: true,
//           })),
//         },
//         {
//           order: 4,
//           phase: "flag",
//           title:
//             "Write the card-type flag LAST (Key B), then read it back and confirm",
//           requires: "verify must have returned ok",
//           submitTo: `/keycards/${issue.id}/confirm`,
//           ops: [
//             {
//               block: KC.FLAG_BLOCK,
//               auth: { keyType: "B", key: keyBHex },
//               write: toHex(buildFlagBlock()),
//             },
//           ],
//         },
//       ],
//     };
//   }

//   // ───────────────────────── verify / confirm / fail / lost ───────────────

//   async verify(creator: CreatorContext, id: string, dto: VerifyKeycardDTO) {
//     this.assertAccess(creator);
//     const issue = await this.getIssue(creator, id);
//     if (issue.status !== "planned" && issue.status !== "data_verified") {
//       throw new BadRequestError(
//         `This card record is '${issue.status}' - start a new write plan`,
//       );
//     }

//     let cipher: Buffer;
//     try {
//       cipher = blocksToPayload(
//         dto.blocks.map((b) => ({
//           block: b.block,
//           data: Buffer.from(b.data, "hex"),
//         })),
//       );
//     } catch (e: any) {
//       throw new BadRequestError(e.message);
//     }

//     const keys = this.loadKeyMaterial();
//     const parsed = parsePlaintext(decryptPayload(cipher, keys.aesKey));
//     const sameAsPlan = sha256Hex(cipher) === issue.configFingerprint;
//     const ok = parsed.ok && sameAsPlan;

//     if (ok) {
//       await issue.update({
//         status: "data_verified",
//         verifiedAt: new Date(),
//         failureReason: null,
//       });
//       return {
//         ok: true,
//         next: "Write the flag block (Block 14) last, then call confirm",
//       };
//     }
//     const errors = [...parsed.errors];
//     if (parsed.ok && !sameAsPlan)
//       errors.push("Card data is valid but does not match this write plan");
//     await issue.update({ failureReason: errors.join("; ").slice(0, 255) });
//     return { ok: false, errors };
//   }

//   async confirm(creator: CreatorContext, id: string, dto: ConfirmKeycardDTO) {
//     this.assertAccess(creator);
//     const issue = await this.getIssue(creator, id);
//     if (issue.status !== "data_verified") {
//       throw new BadRequestError(
//         issue.status === "written"
//           ? "This card is already confirmed"
//           : "Verify the data blocks first - the flag block is only written after a successful verify",
//       );
//     }
//     if (!Buffer.from(dto.flagBlock, "hex").equals(buildFlagBlock())) {
//       throw new BadRequestError(
//         "Block 14 read-back does not match the Key Card flag",
//       );
//     }
//     await issue.update({
//       status: "written",
//       writtenAt: new Date(),
//       failureReason: null,
//     });
//     await this.audit(
//       creator,
//       issue.locationId,
//       "update",
//       "keycard",
//       issue.id,
//       `Key Card ${issue.cardUid} written and verified`,
//       {
//         cardUid: issue.cardUid,
//         keySet: issue.keySet,
//       },
//       await this.actorName(creator.userId),
//     );
//     return this.publicIssue(issue);
//   }

//   async fail(creator: CreatorContext, id: string, dto: FailKeycardDTO) {
//     this.assertAccess(creator);
//     const issue = await this.getIssue(creator, id);
//     if (issue.status !== "planned" && issue.status !== "data_verified") {
//       throw new BadRequestError(
//         `This card record is '${issue.status}' and cannot be marked failed`,
//       );
//     }
//     await issue.update({ status: "failed", failureReason: dto.reason });
//     await this.audit(
//       creator,
//       issue.locationId,
//       "update",
//       "keycard",
//       issue.id,
//       `Key Card ${issue.cardUid} marked failed`,
//       {
//         cardUid: issue.cardUid,
//       },
//       await this.actorName(creator.userId),
//     );
//     return this.publicIssue(issue);
//   }

//   async markLost(creator: CreatorContext, id: string, dto: LostKeycardDTO) {
//     this.assertAccess(creator);
//     const issue = await this.getIssue(creator, id);
//     if (
//       !(
//         [
//           "planned",
//           "data_verified",
//           "written",
//           "failed",
//         ] as KeycardIssueStatus[]
//       ).includes(issue.status)
//     ) {
//       throw new BadRequestError(
//         `This card record is '${issue.status}' and cannot be marked lost`,
//       );
//     }
//     await issue.update({
//       status: "lost",
//       lostAt: new Date(),
//       note: dto.note ?? issue.note,
//     });
//     await this.audit(
//       creator,
//       issue.locationId,
//       "update",
//       "keycard",
//       issue.id,
//       `Key Card ${issue.cardUid} marked LOST`,
//       {
//         cardUid: issue.cardUid,
//       },
//       await this.actorName(creator.userId),
//     );
//     return {
//       ...this.publicIssue(issue),
//       advice:
//         "A lost Key Card still works on readers that accept its init password. If it can be misused, format those readers and set them up again with a new init password.",
//     };
//   }

//   // ───────────────────────── erase / reuse ────────────────────────────────

//   async createErasePlan(
//     creator: CreatorContext,
//     id: string,
//     dto: ErasePlanKeycardDTO,
//   ) {
//     this.assertAccess(creator);
//     const issue = await this.getIssue(creator, id);
//     if (issue.status === "erased" || issue.status === "replaced") {
//       throw new BadRequestError(
//         issue.status === "erased"
//           ? "This card is already erased"
//           : "A newer record exists for this card - erase from that one",
//       );
//     }
//     const keys = this.loadKeyMaterial();
//     const keyB = deriveKeyB(keys.keyBMaster, issue.cardUid);
//     const keyBHex = toHex(keyB);
//     const authB = { keyType: "B", key: keyBHex };
//     const zero = toHex(ZERO16);

//     return {
//       issueId: issue.id,
//       cardUid: issue.cardUid,
//       resetTrailers: dto.resetTrailers,
//       steps: [
//         // flag first: the moment it is zero the reader treats the card as an ordinary card
//         {
//           order: 1,
//           phase: "flag",
//           title: "Clear the card-type flag first (Key B)",
//           ops: [{ block: KC.FLAG_BLOCK, auth: authB, write: zero }],
//         },
//         {
//           order: 2,
//           phase: "data",
//           title: "Clear the 8 data blocks (Key B)",
//           ops: KC.DATA_BLOCKS.map((block) => ({
//             block,
//             auth: authB,
//             write: zero,
//           })),
//         },
//         ...(dto.resetTrailers
//           ? [
//               {
//                 order: 3,
//                 phase: "trailers",
//                 title:
//                   "Put the sector trailers back to the factory state (Key B)",
//                 ops: KC.TRAILER_BLOCKS.map((block) => ({
//                   block,
//                   auth: authB,
//                   write: toHex(buildTransportTrailer()),
//                 })),
//               },
//             ]
//           : []),
//         {
//           order: 4,
//           phase: "readback",
//           title: "Read Block 14 back and confirm it is empty",
//           submitTo: `/keycards/${issue.id}/erase-confirm`,
//           ops: [
//             {
//               block: KC.FLAG_BLOCK,
//               auth: dto.resetTrailers
//                 ? { keyType: "A", key: toHex(KC.TRANSPORT_KEY) }
//                 : { keyType: "A", key: toHex(keys.keyA) },
//               read: true,
//             },
//           ],
//         },
//       ],
//     };
//   }

//   async confirmErase(
//     creator: CreatorContext,
//     id: string,
//     dto: ConfirmEraseKeycardDTO,
//   ) {
//     this.assertAccess(creator);
//     const issue = await this.getIssue(creator, id);
//     if (issue.status === "erased" || issue.status === "replaced") {
//       throw new BadRequestError(
//         `This card record is already '${issue.status}'`,
//       );
//     }
//     if (!Buffer.from(dto.flagBlock, "hex").equals(ZERO16)) {
//       throw new BadRequestError(
//         "Block 14 is not empty - the erase did not finish",
//       );
//     }
//     await issue.update({
//       status: "erased",
//       erasedAt: new Date(),
//       failureReason: null,
//     });
//     await this.audit(
//       creator,
//       issue.locationId,
//       "delete",
//       "keycard",
//       issue.id,
//       `Key Card ${issue.cardUid} erased`,
//       {
//         cardUid: issue.cardUid,
//       },
//       await this.actorName(creator.userId),
//     );
//     return this.publicIssue(issue);
//   }

//   // ───────────────────────── list ─────────────────────────────────────────

//   async list(
//     creator: CreatorContext,
//     filters: { locationId?: string; status?: string; limit?: number },
//   ) {
//     this.assertAccess(creator);
//     const where: Record<string, unknown> = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin")
//       where.locationId = { [Op.in]: creator.locationIds ?? [] };
//     if (filters.locationId) {
//       await this.assertLocation(creator, filters.locationId);
//       where.locationId = filters.locationId;
//     }
//     if (filters.status) {
//       const allowed = [
//         "planned",
//         "data_verified",
//         "written",
//         "failed",
//         "erased",
//         "lost",
//         "replaced",
//       ];
//       if (!allowed.includes(filters.status))
//         throw new BadRequestError("Unknown status");
//       where.status = filters.status;
//     }
//     const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);
//     const rows = await KeycardIssue.findAll({
//       where,
//       order: [["createdAt", "DESC"]],
//       limit,
//     });
//     return rows.map((r) => this.publicIssue(r));
//   }
// }

// export default new KeycardService();

// src/services/keycard.service.ts
//
// NEW (Reader Key Card) - everything the backend does for T12A-VT Key Cards
// (design doc V1.02):
//   * per-branch settings (WiFi, init password, server, port, window, Sign Key)
//   * "write plan": the exact blocks + keys the card-writer must apply
//   * read-back verification (decrypts on the SERVER - the AES key never leaves it)
//   * confirm / fail / lost / erase, with a status history per card
//
// SUPER ADMIN ONLY. The card-writing itself (talking to the USB reader) is done
// by the desktop writer; this service never touches hardware.
//
// Secrets: Key A, AES key and the Key B master come from env vars, never the DB.
// Settings secrets (WiFi password, init password, Sign Key) are stored encrypted.
// No secret is ever written to a log, an audit entry or an error message.

import { isBranchScopedAdmin } from "../constants/roles.registry";
import crypto from "crypto";
import { Op } from "sequelize";
import sequelize from "../db/models/sequelize";
import Location from "../db/models/location";
import User from "../db/models/user";
import KeycardSettings from "../db/models/keycardSettings";
import KeycardIssue, { KeycardIssueStatus } from "../db/models/keycardIssue";
import auditLogService from "./auditLog.service";
import { encryptSecret, decryptSecret } from "../utils/crypto.util";
import {
  BadRequestError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  KC,
  KeyCardConfig,
  blocksToPayload,
  buildBaseUrl,
  buildFlagBlock,
  buildPlaintext,
  buildTransportTrailer,
  buildTrailer,
  decryptPayload,
  deriveKeyB,
  encryptPayload,
  fromHex,
  normalizeUid,
  parsePlaintext,
  payloadToBlocks,
  toHex,
  validateConfig,
} from "../utils/keycard.util";
import {
  ConfirmEraseKeycardDTO,
  ConfirmKeycardDTO,
  ErasePlanKeycardDTO,
  FailKeycardDTO,
  LostKeycardDTO,
  PlanKeycardDTO,
  UpsertKeycardSettingsDTO,
  VerifyKeycardDTO,
} from "../dto/keycard.dto";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface KeyMaterial {
  keyA: Buffer;
  aesKey: Buffer;
  keyBMaster: Buffer;
  /** "test" = the public keys printed in the vendor document */
  keySet: "production" | "test";
}

// The keys printed in the vendor's design document. Public, so never "secret".
const DOC_TEST_KEY_A = Buffer.from("A0A1A2A3A4A5", "hex");
const DOC_TEST_AES = Buffer.from("000102030405060708090A0B0C0D0E0F", "hex");

const ACTIVE: KeycardIssueStatus[] = ["planned", "data_verified", "written"];
const ZERO16 = Buffer.alloc(16, 0);
// no look-alike characters (0/O, 1/l/I) - the password is typed by hand sometimes
const PASSWORD_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function sha256Hex(b: Buffer): string {
  return crypto.createHash("sha256").update(b).digest("hex");
}

function randomPassword(len: number): string {
  let out = "";
  for (let i = 0; i < len; i++)
    out += PASSWORD_ALPHABET[crypto.randomInt(PASSWORD_ALPHABET.length)];
  return out;
}

class KeycardService {
  // ───────────────────────── guards & helpers ─────────────────────────────

  // Super admin = every branch of the tenant. Branch manager (location_admin)
  // = ONLY the branches in his own scope. Everyone else (cashier etc.) = no access.
  private assertAccess(creator: CreatorContext) {
    if (
      creator.role !== "tenant_super_admin" &&
      !isBranchScopedAdmin(creator.role)
    ) {
      throw new ForbiddenError(
        "Only a super admin or a branch manager can manage reader Key Cards",
      );
    }
  }

  private canSeeLocation(creator: CreatorContext, locationId: string) {
    return (
      creator.role === "tenant_super_admin" ||
      (creator.locationIds ?? []).includes(locationId)
    );
  }

  private async assertLocation(creator: CreatorContext, locationId: string) {
    const loc = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
    });
    // A manager asking for another branch gets the same 404 as a branch that does not exist.
    if (!loc || !this.canSeeLocation(creator, locationId))
      throw new NotFoundError("Branch not found");
    return loc;
  }

  private async actorName(userId: string): Promise<string | null> {
    const u = await User.findByPk(userId);
    return u ? u.name : null;
  }

  /** Reads the keys from env on every call (so a redeploy with new keys needs no code change). */
  loadKeyMaterial(): KeyMaterial {
    const a = process.env.KEYCARD_KEY_A;
    const aes = process.env.KEYCARD_AES_KEY;
    const master = process.env.KEYCARD_KEYB_MASTER;
    const anySet = !!(a || aes || master);

    if (a && aes && master) {
      let keyA: Buffer, aesKey: Buffer, keyBMaster: Buffer;
      try {
        keyA = fromHex(a, 6, "KEYCARD_KEY_A");
        aesKey = fromHex(aes, 16, "KEYCARD_AES_KEY");
        keyBMaster = fromHex(master, 32, "KEYCARD_KEYB_MASTER");
      } catch (e: any) {
        throw new InternalServerError(
          `Key Card key configuration is invalid: ${e.message}`,
        );
      }
      const isTest = keyA.equals(DOC_TEST_KEY_A) || aesKey.equals(DOC_TEST_AES);
      return {
        keyA,
        aesKey,
        keyBMaster,
        keySet: isTest ? "test" : "production",
      };
    }
    if (anySet) {
      throw new InternalServerError(
        "Key Card keys are only partly configured - KEYCARD_KEY_A, KEYCARD_AES_KEY and KEYCARD_KEYB_MASTER are all required",
      );
    }
    if (
      process.env.KEYCARD_USE_TEST_KEYS === "1" &&
      process.env.NODE_ENV !== "production"
    ) {
      return {
        keyA: DOC_TEST_KEY_A,
        aesKey: DOC_TEST_AES,
        keyBMaster: crypto
          .createHash("sha256")
          .update("gameon-keycard-TEST-master")
          .digest(),
        keySet: "test",
      };
    }
    throw new InternalServerError(
      "Key Card keys are not configured on the server",
    );
  }

  private async loadConfig(
    creator: CreatorContext,
    locationId: string,
  ): Promise<KeyCardConfig> {
    const s = await KeycardSettings.findOne({
      where: { tenantId: creator.tenantId, locationId },
    });
    if (!s) {
      throw new BadRequestError(
        "Set up the Key Card settings for this branch first",
      );
    }
    return {
      configWindowMin: s.configWindowMin,
      wifiSsid: s.wifiSsid,
      wifiPassword: s.wifiPasswordEnc ? decryptSecret(s.wifiPasswordEnc) : "",
      initPassword: decryptSecret(s.initPasswordEnc),
      serverAddress: s.serverAddress,
      port: s.port,
      signKey: s.signKeyEnc ? decryptSecret(s.signKeyEnc) : null,
    };
  }

  private maskedSettings(s: KeycardSettings) {
    return {
      configured: true,
      locationId: s.locationId,
      wifiSsid: s.wifiSsid,
      hasWifiPassword: !!s.wifiPasswordEnc,
      initPasswordSet: true,
      serverAddress: s.serverAddress,
      port: s.port,
      resultingBaseUrl: buildBaseUrl(s.serverAddress, s.port),
      configWindowMin: s.configWindowMin,
      hasSignKey: !!s.signKeyEnc,
      updatedAt: s.updatedAt,
    };
  }

  private publicIssue(i: KeycardIssue) {
    return {
      id: i.id,
      locationId: i.locationId,
      cardUid: i.cardUid,
      status: i.status,
      cardState: i.cardState,
      keySet: i.keySet,
      issuedBy: i.issuedBy,
      issuedByName: i.issuedByName,
      note: i.note,
      failureReason: i.failureReason,
      verifiedAt: i.verifiedAt,
      writtenAt: i.writtenAt,
      erasedAt: i.erasedAt,
      lostAt: i.lostAt,
      createdAt: i.createdAt,
    };
  }

  private async getIssue(
    creator: CreatorContext,
    id: string,
  ): Promise<KeycardIssue> {
    const issue = await KeycardIssue.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!issue || !this.canSeeLocation(creator, issue.locationId))
      throw new NotFoundError("Key Card record not found");
    return issue;
  }

  private audit(
    creator: CreatorContext,
    locationId: string,
    action: "create" | "update" | "delete" | "settings_change",
    entityType: "keycard_settings" | "keycard",
    entityId: string,
    summary: string,
    meta: Record<string, unknown> = {},
    actorName: string | null = null,
  ) {
    return auditLogService.log({
      tenantId: creator.tenantId,
      locationId,
      actorId: creator.userId,
      actorName,
      actorRole: creator.role,
      action,
      entityType,
      entityId,
      summary,
      meta, // never contains keys, passwords or card data
    });
  }

  // ───────────────────────── key status ───────────────────────────────────

  getKeyStatus(creator: CreatorContext) {
    this.assertAccess(creator);
    try {
      const k = this.loadKeyMaterial();
      return {
        configured: true,
        keySet: k.keySet,
        usingTestKeys: k.keySet === "test",
        message:
          k.keySet === "test"
            ? "TEST keys are in use - these are public (printed in the vendor document). Cards made now only suit readers that still have the vendor's test keys."
            : "Production keys are configured.",
      };
    } catch (e: any) {
      return {
        configured: false,
        keySet: null,
        usingTestKeys: false,
        message: e.message as string,
      };
    }
  }

  // ───────────────────────── settings ─────────────────────────────────────

  async getSettings(creator: CreatorContext, locationId: string) {
    this.assertAccess(creator);
    await this.assertLocation(creator, locationId);
    const s = await KeycardSettings.findOne({
      where: { tenantId: creator.tenantId, locationId },
    });
    if (!s) return { configured: false, locationId };
    return this.maskedSettings(s);
  }

  async upsertSettings(
    creator: CreatorContext,
    locationId: string,
    dto: UpsertKeycardSettingsDTO,
  ) {
    this.assertAccess(creator);
    await this.assertLocation(creator, locationId);

    const existing = await KeycardSettings.findOne({
      where: { tenantId: creator.tenantId, locationId },
    });

    // init password: generate | given | keep | (first time and none => error)
    let initPassword: string;
    let generated: string | null = null;
    if (dto.generateInitPassword) {
      generated = randomPassword(KC.LEN.INIT_PASSWORD);
      initPassword = generated;
    } else if (dto.initPassword) {
      initPassword = dto.initPassword;
    } else if (existing) {
      initPassword = decryptSecret(existing.initPasswordEnc);
    } else {
      throw new BadRequestError(
        "Init password is required the first time - type one or choose 'generate'",
      );
    }

    const wifiPassword =
      dto.wifiPassword !== undefined
        ? dto.wifiPassword
        : existing?.wifiPasswordEnc
          ? decryptSecret(existing.wifiPasswordEnc)
          : "";

    let signKey: string | null;
    if (dto.clearSignKey) signKey = null;
    else if (dto.signKey) signKey = dto.signKey;
    else
      signKey = existing?.signKeyEnc
        ? decryptSecret(existing.signKeyEnc)
        : null;

    const candidate: KeyCardConfig = {
      configWindowMin: dto.configWindowMin,
      wifiSsid: dto.wifiSsid,
      wifiPassword,
      initPassword,
      serverAddress: dto.serverAddress,
      port: dto.port,
      signKey,
    };
    const errs = validateConfig(candidate);
    if (errs.length) throw new BadRequestError(errs.join("; "));

    const values = {
      wifiSsid: candidate.wifiSsid,
      wifiPasswordEnc: wifiPassword ? encryptSecret(wifiPassword) : null,
      initPasswordEnc: encryptSecret(initPassword),
      serverAddress: candidate.serverAddress,
      port: candidate.port,
      configWindowMin: candidate.configWindowMin,
      signKeyEnc: signKey ? encryptSecret(signKey) : null,
      updatedBy: creator.userId,
    };

    let row: KeycardSettings;
    if (existing) {
      await existing.update(values);
      row = existing;
    } else {
      row = await KeycardSettings.create({
        tenantId: creator.tenantId,
        locationId,
        ...values,
      });
    }

    const warnings: string[] = [];
    if (existing && (dto.initPassword || dto.generateInitPassword)) {
      warnings.push(
        "Readers that are already set up keep their old init password and will refuse cards with the new one until the reader is formatted and set up again.",
      );
    }
    await this.audit(
      creator,
      locationId,
      "settings_change",
      "keycard_settings",
      row.id,
      existing ? "Key Card settings updated" : "Key Card settings created",
      {
        serverAddress: row.serverAddress,
        port: row.port,
        configWindowMin: row.configWindowMin,
        initPasswordChanged: !!(dto.initPassword || dto.generateInitPassword),
        wifiPasswordChanged: dto.wifiPassword !== undefined,
        signKeySet: !!signKey,
      },
      await this.actorName(creator.userId),
    );

    return {
      settings: this.maskedSettings(row),
      // shown ONCE, only when the server generated it - write it down
      generatedInitPassword: generated,
      warnings,
    };
  }

  // ───────────────────────── write plan ───────────────────────────────────

  async createPlan(creator: CreatorContext, dto: PlanKeycardDTO) {
    this.assertAccess(creator);
    await this.assertLocation(creator, dto.locationId);

    let uid: string;
    try {
      uid = normalizeUid(dto.cardUid);
    } catch (e: any) {
      throw new BadRequestError(e.message);
    }

    const config = await this.loadConfig(creator, dto.locationId);
    const errs = validateConfig(config);
    if (errs.length)
      throw new BadRequestError(
        `Key Card settings are not valid: ${errs.join("; ")}`,
      );

    const keys = this.loadKeyMaterial();
    const payload = buildPlaintext(config);
    const cipher = encryptPayload(payload, keys.aesKey);
    const fingerprint = sha256Hex(cipher);
    const keyB = deriveKeyB(keys.keyBMaster, uid);
    const name = await this.actorName(creator.userId);

    const issue = await sequelize.transaction(async (t) => {
      // a newer plan for the same card replaces any older live one
      await KeycardIssue.update(
        { status: "replaced" },
        {
          where: {
            tenantId: creator.tenantId,
            cardUid: uid,
            status: { [Op.in]: ACTIVE },
          },
          transaction: t,
        },
      );
      return KeycardIssue.create(
        {
          tenantId: creator.tenantId,
          locationId: dto.locationId,
          cardUid: uid,
          cardState: dto.cardState,
          configFingerprint: fingerprint,
          keySet: keys.keySet,
          issuedBy: creator.userId,
          issuedByName: name,
          note: dto.note ?? null,
          failureReason: null,
          verifiedAt: null,
          writtenAt: null,
          erasedAt: null,
          lostAt: null,
        },
        { transaction: t },
      );
    });

    await this.audit(
      creator,
      dto.locationId,
      "create",
      "keycard",
      issue.id,
      `Key Card write planned for card ${uid}`,
      {
        cardUid: uid,
        cardState: dto.cardState,
        keySet: keys.keySet,
      },
      name,
    );

    const keyAHex = toHex(keys.keyA);
    const keyBHex = toHex(keyB);
    const trailerHex = toHex(buildTrailer(keys.keyA, keyB));
    const trailerAuth =
      dto.cardState === "blank"
        ? {
            keyType: "A",
            key: toHex(KC.TRANSPORT_KEY),
            fallback: { keyType: "B", key: toHex(KC.TRANSPORT_KEY) },
          }
        : { keyType: "B", key: keyBHex };

    const warnings: string[] = [];
    if (keys.keySet === "test") {
      warnings.push(
        "TEST keys: this card only suits readers that still have the vendor's public test keys.",
      );
    }

    return {
      issueId: issue.id,
      cardUid: uid,
      cardState: dto.cardState,
      keySet: keys.keySet,
      warnings,
      steps: [
        {
          order: 1,
          phase: "trailers",
          title: "Set sector keys and access bits (sectors 1, 2, 3)",
          ops: KC.TRAILER_BLOCKS.map((block) => ({
            block,
            auth: trailerAuth,
            write: trailerHex,
          })),
        },
        {
          order: 2,
          phase: "data",
          title: "Write the 8 data blocks (Key B)",
          ops: payloadToBlocks(cipher).map((b) => ({
            block: b.block,
            auth: { keyType: "B", key: keyBHex },
            write: toHex(b.data),
          })),
        },
        {
          order: 3,
          phase: "readback",
          title: "Read the 8 data blocks back (Key A) and send them to verify",
          submitTo: `/keycards/${issue.id}/verify`,
          ops: KC.DATA_BLOCKS.map((block) => ({
            block,
            auth: { keyType: "A", key: keyAHex },
            read: true,
          })),
        },
        {
          order: 4,
          phase: "flag",
          title:
            "Write the card-type flag LAST (Key B), then read it back and confirm",
          requires: "verify must have returned ok",
          submitTo: `/keycards/${issue.id}/confirm`,
          ops: [
            {
              block: KC.FLAG_BLOCK,
              auth: { keyType: "B", key: keyBHex },
              write: toHex(buildFlagBlock()),
            },
          ],
        },
      ],
    };
  }

  // ───────────────────────── verify / confirm / fail / lost ───────────────

  async verify(creator: CreatorContext, id: string, dto: VerifyKeycardDTO) {
    this.assertAccess(creator);
    const issue = await this.getIssue(creator, id);
    if (issue.status !== "planned" && issue.status !== "data_verified") {
      throw new BadRequestError(
        `This card record is '${issue.status}' - start a new write plan`,
      );
    }

    let cipher: Buffer;
    try {
      cipher = blocksToPayload(
        dto.blocks.map((b) => ({
          block: b.block,
          data: Buffer.from(b.data, "hex"),
        })),
      );
    } catch (e: any) {
      throw new BadRequestError(e.message);
    }

    const keys = this.loadKeyMaterial();
    const parsed = parsePlaintext(decryptPayload(cipher, keys.aesKey));
    const sameAsPlan = sha256Hex(cipher) === issue.configFingerprint;
    const ok = parsed.ok && sameAsPlan;

    if (ok) {
      await issue.update({
        status: "data_verified",
        verifiedAt: new Date(),
        failureReason: null,
      });
      return {
        ok: true,
        next: "Write the flag block (Block 14) last, then call confirm",
      };
    }
    const errors = [...parsed.errors];
    if (parsed.ok && !sameAsPlan)
      errors.push("Card data is valid but does not match this write plan");
    await issue.update({ failureReason: errors.join("; ").slice(0, 255) });
    return { ok: false, errors };
  }

  async confirm(creator: CreatorContext, id: string, dto: ConfirmKeycardDTO) {
    this.assertAccess(creator);
    const issue = await this.getIssue(creator, id);
    if (issue.status !== "data_verified") {
      throw new BadRequestError(
        issue.status === "written"
          ? "This card is already confirmed"
          : "Verify the data blocks first - the flag block is only written after a successful verify",
      );
    }
    if (!Buffer.from(dto.flagBlock, "hex").equals(buildFlagBlock())) {
      throw new BadRequestError(
        "Block 14 read-back does not match the Key Card flag",
      );
    }
    await issue.update({
      status: "written",
      writtenAt: new Date(),
      failureReason: null,
    });
    await this.audit(
      creator,
      issue.locationId,
      "update",
      "keycard",
      issue.id,
      `Key Card ${issue.cardUid} written and verified`,
      {
        cardUid: issue.cardUid,
        keySet: issue.keySet,
      },
      await this.actorName(creator.userId),
    );
    return this.publicIssue(issue);
  }

  async fail(creator: CreatorContext, id: string, dto: FailKeycardDTO) {
    this.assertAccess(creator);
    const issue = await this.getIssue(creator, id);
    if (issue.status !== "planned" && issue.status !== "data_verified") {
      throw new BadRequestError(
        `This card record is '${issue.status}' and cannot be marked failed`,
      );
    }
    await issue.update({ status: "failed", failureReason: dto.reason });
    await this.audit(
      creator,
      issue.locationId,
      "update",
      "keycard",
      issue.id,
      `Key Card ${issue.cardUid} marked failed`,
      {
        cardUid: issue.cardUid,
      },
      await this.actorName(creator.userId),
    );
    return this.publicIssue(issue);
  }

  async markLost(creator: CreatorContext, id: string, dto: LostKeycardDTO) {
    this.assertAccess(creator);
    const issue = await this.getIssue(creator, id);
    if (
      !(
        [
          "planned",
          "data_verified",
          "written",
          "failed",
        ] as KeycardIssueStatus[]
      ).includes(issue.status)
    ) {
      throw new BadRequestError(
        `This card record is '${issue.status}' and cannot be marked lost`,
      );
    }
    await issue.update({
      status: "lost",
      lostAt: new Date(),
      note: dto.note ?? issue.note,
    });
    await this.audit(
      creator,
      issue.locationId,
      "update",
      "keycard",
      issue.id,
      `Key Card ${issue.cardUid} marked LOST`,
      {
        cardUid: issue.cardUid,
      },
      await this.actorName(creator.userId),
    );
    return {
      ...this.publicIssue(issue),
      advice:
        "A lost Key Card still works on readers that accept its init password. If it can be misused, format those readers and set them up again with a new init password.",
    };
  }

  // ───────────────────────── erase / reuse ────────────────────────────────

  async createErasePlan(
    creator: CreatorContext,
    id: string,
    dto: ErasePlanKeycardDTO,
  ) {
    this.assertAccess(creator);
    const issue = await this.getIssue(creator, id);
    if (issue.status === "erased" || issue.status === "replaced") {
      throw new BadRequestError(
        issue.status === "erased"
          ? "This card is already erased"
          : "A newer record exists for this card - erase from that one",
      );
    }
    const keys = this.loadKeyMaterial();
    const keyB = deriveKeyB(keys.keyBMaster, issue.cardUid);
    const keyBHex = toHex(keyB);
    const authB = { keyType: "B", key: keyBHex };
    const zero = toHex(ZERO16);

    return {
      issueId: issue.id,
      cardUid: issue.cardUid,
      resetTrailers: dto.resetTrailers,
      steps: [
        // flag first: the moment it is zero the reader treats the card as an ordinary card
        {
          order: 1,
          phase: "flag",
          title: "Clear the card-type flag first (Key B)",
          ops: [{ block: KC.FLAG_BLOCK, auth: authB, write: zero }],
        },
        {
          order: 2,
          phase: "data",
          title: "Clear the 8 data blocks (Key B)",
          ops: KC.DATA_BLOCKS.map((block) => ({
            block,
            auth: authB,
            write: zero,
          })),
        },
        ...(dto.resetTrailers
          ? [
              {
                order: 3,
                phase: "trailers",
                title:
                  "Put the sector trailers back to the factory state (Key B)",
                ops: KC.TRAILER_BLOCKS.map((block) => ({
                  block,
                  auth: authB,
                  write: toHex(buildTransportTrailer()),
                })),
              },
            ]
          : []),
        {
          order: 4,
          phase: "readback",
          title: "Read Block 14 back and confirm it is empty",
          submitTo: `/keycards/${issue.id}/erase-confirm`,
          ops: [
            {
              block: KC.FLAG_BLOCK,
              auth: dto.resetTrailers
                ? { keyType: "A", key: toHex(KC.TRANSPORT_KEY) }
                : { keyType: "A", key: toHex(keys.keyA) },
              read: true,
            },
          ],
        },
      ],
    };
  }

  async confirmErase(
    creator: CreatorContext,
    id: string,
    dto: ConfirmEraseKeycardDTO,
  ) {
    this.assertAccess(creator);
    const issue = await this.getIssue(creator, id);
    if (issue.status === "erased" || issue.status === "replaced") {
      throw new BadRequestError(
        `This card record is already '${issue.status}'`,
      );
    }
    if (!Buffer.from(dto.flagBlock, "hex").equals(ZERO16)) {
      throw new BadRequestError(
        "Block 14 is not empty - the erase did not finish",
      );
    }
    await issue.update({
      status: "erased",
      erasedAt: new Date(),
      failureReason: null,
    });
    await this.audit(
      creator,
      issue.locationId,
      "delete",
      "keycard",
      issue.id,
      `Key Card ${issue.cardUid} erased`,
      {
        cardUid: issue.cardUid,
      },
      await this.actorName(creator.userId),
    );
    return this.publicIssue(issue);
  }

  // ───────────────────────── list ─────────────────────────────────────────

  async list(
    creator: CreatorContext,
    filters: { locationId?: string; status?: string; limit?: number },
  ) {
    this.assertAccess(creator);
    const where: Record<string, unknown> = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin")
      where.locationId = { [Op.in]: creator.locationIds ?? [] };
    if (filters.locationId) {
      await this.assertLocation(creator, filters.locationId);
      where.locationId = filters.locationId;
    }
    if (filters.status) {
      const allowed = [
        "planned",
        "data_verified",
        "written",
        "failed",
        "erased",
        "lost",
        "replaced",
      ];
      if (!allowed.includes(filters.status))
        throw new BadRequestError("Unknown status");
      where.status = filters.status;
    }
    const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);
    const rows = await KeycardIssue.findAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
    });
    return rows.map((r) => this.publicIssue(r));
  }
}

export default new KeycardService();
