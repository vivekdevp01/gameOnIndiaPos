// // // // src/services/readerGateway.service.ts
// // // import { Op, Transaction } from "sequelize";
// // // import redis from "../config/redis";
// // // import sequelize from "../db/models/sequelize";
// // // import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// // // import { markReaderRebooted } from "../utils/readerPresence.util";
// // // import SoftPlaySession from "../db/models/softPlaySession";
// // // import Customer from "../db/models/customer";
// // // import Party from "../db/models/party";
// // // import {
// // //   loadBranchSoftPlayDefault,
// // //   resolveSoftPlayMinutes,
// // // } from "../utils/softPlayDuration.util";
// // // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // // import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// // // import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// // // import logger from "../config/logger.config";
// // // import cardRepository from "../repositories/card.repository";
// // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // import { signResponseResult } from "../utils/helpers/sign.helper";
// // // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // // import { GetObjectCommand } from "@aws-sdk/client-s3";
// // // import s3Client, { S3_BUCKET } from "../config/s3.config";
// // // // NEW (Phase 3, per-device ticket/gift stock) - winTickets() below
// // // // calls this to auto-deduct the device's own loaded stock whenever a
// // // // customer wins tickets/a gift from it.
// // // import deviceStockService from "./devicestock.service";

// // // const DEFAULT_DEVICE_CONFIG = {
// // //   scErrorTxtId0: "OUT OF",
// // //   scErrorTxtId1: "ORDER",
// // //   disableState: 0,
// // //   inputPolarity: 1,
// // //   inputPulseWidth: 50,
// // //   inputSpeed: 4,
// // //   outputPolarity: 1,
// // //   ouputPulseWidth: 40,
// // //   outputSpeed: 4,
// // //   toLastUser: 1,
// // //   hopperTimeout: 40,
// // //   rfidTapDelay: 5000,
// // //   maximumPoints: 10000,
// // // };

// // // const GAME_CARD_DISPLAY: Record<
// // //   "master" | "technician" | "soft_play_exit" | "party",
// // //   { label: string; sub: string; color: string }
// // // > = {
// // //   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
// // //   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
// // //   soft_play_exit: {
// // //     label: "GATE ACCESS",
// // //     sub: "Have a great time",
// // //     color: "0,255,255",
// // //   },
// // //   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// // // };

// // // // NEW - true when MySQL rejected an insert because the same row already exists
// // // // (here: wallet_transactions UNIQUE(tenant_id, reference_id)). Used only by the
// // // // confirmPlay / winTickets retry wrappers below.
// // // function isDuplicateKeyError(err: any): boolean {
// // //   return (
// // //     err?.name === "SequelizeUniqueConstraintError" ||
// // //     err?.parent?.code === "ER_DUP_ENTRY" ||
// // //     err?.original?.code === "ER_DUP_ENTRY" ||
// // //     err?.parent?.errno === 1062
// // //   );
// // // }

// // // function wrap(result: Record<string, unknown>, device: Device) {
// // //   const timestamp = Date.now();
// // //   return {
// // //     return_code: 0,
// // //     return_msg: "",
// // //     result,
// // //     timestamp,
// // //     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
// // //   };
// // // }

// // // // FIXED (Phase C7) - a party card has no Customer at all
// // // // (customerId is always null for a non-"customer" cardType), so this
// // // // always returned undefined for one, and the device's own screen
// // // // showed nothing but a generic "PARTY CARD" label - the same text
// // // // for every single party, with no way to tell whose. Falls back to
// // // // the card's own partyLabel now - the short name the manager typed
// // // // in when the party was created (party.service.ts / issueGameCard).
// // // function resolveCardName(card: any): string | undefined {
// // //   return card?.Customer?.name ?? card?.partyLabel ?? undefined;
// // // }

// // // // Device screens appear to have a tight character budget per line
// // // // (unconfirmed on real hardware - truncating defensively here rather
// // // // than risking a cut-off, garbled label). Verify the actual limit on
// // // // a real reader and adjust this if there's more room than assumed.
// // // const DEVICE_LABEL_MAX_CHARS = 16;
// // // function truncateForDevice(label: string): string {
// // //   return label.length > DEVICE_LABEL_MAX_CHARS
// // //     ? label.slice(0, DEVICE_LABEL_MAX_CHARS)
// // //     : label;
// // // }

// // // function effectivePrice(device: Device, isVip: boolean): number {
// // //   if (isVip && device.vipPrice != null) {
// // //     return parseFloat(device.vipPrice);
// // //   }
// // //   return parseFloat(device.price);
// // // }

// // // // NEW - this hardware's own version string, confirmed directly from
// // // // a real device log, looks like "Ver1.005a" - a "Ver" prefix, a dot,
// // // // and a trailing revision letter - while a version uploaded through
// // // // the admin panel (deviceFirmware.service.ts's uploadNewVersion) is
// // // // just typed in as a plain number like "1008". These can never match
// // // // with a literal string comparison even when they genuinely mean the
// // // // same firmware. Strips everything but digits and dots, then removes
// // // // the dots too, so "Ver1.005a" -> "1005" - matching the plain
// // // // 4-digit convention confirmed directly from this tenant's own
// // // // upload ("1008" for the version they're trying to push, and this
// // // // exact device's "Ver1.005a" matching the "1005" they said it's
// // // // currently on). Left as a best-effort normalization, not a strict
// // // // parser, since no vendor spec for every possible format was
// // // // available - safe either way, because a version string that fails
// // // // to normalize usefully just won't match the stored one, which only
// // // // means "no update flagged" rather than anything worse.
// // // function normalizeVersion(raw: string): string {
// // //   return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
// // // }

// // // // NEW (Ver23, 2026-09-29 vendor doc) - DEV_INFO's response now also
// // // // reports the device's own configured name back to the reader as
// // // // "DeviceName" (the vendor doc's own example: "DeviceName":"Bowling
// // // // Alley"). device.name already exists and is always set
// // // // (allowNull: false on the model), so this is a pure addition - no
// // // // migration, no new column, just one more field in the response.
// // // function buildDeviceInfoExtras(device: Device) {
// // //   return {
// // //     ticketType: device.ticketType ?? 1,
// // //     DBPInterval: device.dbpInterval ?? 60,
// // //     numberOfPulses: device.numberOfPulses ?? 1,
// // //     DeviceName: device.name,
// // //   };
// // // }

// // // class ReaderGatewayService {
// // //   getTime() {
// // //     return {
// // //       return_code: 0,
// // //       return_msg: "",
// // //       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
// // //       timestamp: Date.now(),
// // //     };
// // //   }

// // //   // FIXED - this device's actual hardware (confirmed directly from a
// // //   // real log: DEV_INFO's own REQUEST body carries
// // //   // `softVersion: "Ver1.005a"") reports its firmware version HERE,
// // //   // not in getDeviceTheme's ModuleVer/ReaderVer the way some other
// // //   // models apparently do. This value was being read off the request
// // //   // and then completely discarded - never written to
// // //   // device.reportedFirmwareVersion (which already existed as a
// // //   // column, confirmed empty/null for every device that only ever
// // //   // calls DEV_INFO) or to device.softVersion (a separate, older
// // //   // column with the same intent). Both are populated now, mirroring
// // //   // the exact same "only write + invalidate cache if it actually
// // //   // changed" pattern getDeviceTheme already used for ModuleVer.
// // //   async getDeviceInfo(device: Device, body?: { softVersion?: string }) {
// // //     // Ver24: DEV_INFO is the reader's start-up call, so if we had told it to
// // //     // reboot (GET_BPARAM reboot:1) this is the proof it actually restarted.
// // //     await this.clearDeliveredReboot(device);

// // //     const reportedVersion = body?.softVersion;
// // //     if (reportedVersion && reportedVersion !== device.reportedFirmwareVersion) {
// // //       await device.update({
// // //         reportedFirmwareVersion: reportedVersion,
// // //         reportedFirmwareAt: new Date(),
// // //         softVersion: reportedVersion,
// // //       } as any);
// // //       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// // //     }

// // //     return wrap(
// // //       {
// // //         ...DEFAULT_DEVICE_CONFIG,
// // //         ...((device.config as Record<string, unknown>) ?? {}),
// // //         ...buildDeviceInfoExtras(device),
// // //         disableState: device.status === "active" ? 0 : 1,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   // Ver24 (GET_BPARAM adds "reboot"): every response now carries reboot 0/1.
// // //   // The flag is read FRESH from MySQL (not from the 2-minute cached device
// // //   // row) so an admin's click reaches the reader on its very next poll.
// // //   async getBusinessParams(device: Device) {
// // //     const reboot = await this.pendingRebootFlag(device);
// // //     return this.buildBusinessParams(device, { reboot });
// // //   }

// // //   private async pendingRebootFlag(device: Device): Promise<0 | 1> {
// // //     try {
// // //       const row = await Device.findOne({
// // //         where: { id: device.id },
// // //         attributes: ["id", "rebootRequestedAt"],
// // //       });
// // //       const at = row?.rebootRequestedAt
// // //         ? new Date(row.rebootRequestedAt).getTime()
// // //         : null;
// // //       if (!at || Date.now() - at > REBOOT_REQUEST_TTL_MS) return 0;

// // //       // Stamp "delivered" only the first time; keep answering reboot:1 on
// // //       // later polls until DEV_INFO proves the restart (a lost response must
// // //       // not lose the reboot).
// // //       await Device.update({ rebootSentAt: new Date() } as any, {
// // //         where: { id: device.id, rebootSentAt: null } as any,
// // //       });
// // //       logger.warn(
// // //         `[reader] telling device ${device.deviceId} to reboot (GET_BPARAM reboot:1)`,
// // //       );
// // //       return 1;
// // //     } catch (err) {
// // //       // Never let a reboot-flag problem break the reader's home screen.
// // //       logger.error(
// // //         `[reader] reboot flag lookup failed for ${device.deviceId}: ${(err as Error).message}`,
// // //       );
// // //       return 0;
// // //     }
// // //   }

// // //   private async clearDeliveredReboot(device: Device) {
// // //     try {
// // //       const [n] = await Device.update(
// // //         { rebootRequestedAt: null, rebootSentAt: null } as any,
// // //         { where: { id: device.id, rebootSentAt: { [Op.ne]: null } } as any },
// // //       );
// // //       if (n > 0) {
// // //         // The reader just restarted (its start-up DEV_INFO arrived): remember
// // //         // when, so the Devices screen can say "Restarted 2m ago".
// // //         markReaderRebooted(device.deviceId);
// // //         await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// // //       }
// // //     } catch (err) {
// // //       logger.error(
// // //         `[reader] clearing reboot flag failed for ${device.deviceId}: ${(err as Error).message}`,
// // //       );
// // //     }
// // //   }

// // //   private buildBusinessParams(device: Device, extra: { reboot: 0 | 1 }) {
// // //     if (device.balanceCheckDevice === 1) {
// // //       return wrap(
// // //         {
// // //           balanceCheckDevice: 1,
// // //           scTmpId: "5",
// // //           scTmpTxtId50: "Check your",
// // //           scTmpTxtId51: "balance here",
// // //           ledLightColor: "0,0,0",
// // //           ...extra,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (device.balanceCheckDevice === 2) {
// // //       return wrap(
// // //         {
// // //           balanceCheckDevice: 2,
// // //           scTmpId: "0",
// // //           scTmpTxtId00: "Insert Tickets",
// // //           scTmpTxtId01: "to Save",
// // //           scTmpTxtId02: "",
// // //           ledLightColor: "0,0,0",
// // //           ...extra,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (device.balanceCheckDevice === 3) {
// // //       return wrap(
// // //         {
// // //           balanceCheckDevice: 3,
// // //           scTmpId: "0",
// // //           scTmpTxtId00: "Tap Your",
// // //           scTmpTxtId01: "Card to Play",
// // //           ledLightColor: "0,0,0",
// // //           ...extra,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (device.vipPrice != null) {
// // //       return wrap(
// // //         {
// // //           balanceCheckDevice: 0,
// // //           scTmpId: "0",
// // //           scTmpTxtId00: "Tap Your",
// // //           scTmpTxtId01: "Card to Play",
// // //           scTmpTxtId02: `Price:${device.price}`,
// // //           scTmpTxtId03: `VIP:${device.vipPrice}`,
// // //           ledLightColor: "0,0,0",
// // //           ...extra,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     return wrap(
// // //       {
// // //         balanceCheckDevice: 0,
// // //         scTmpId: "0",
// // //         scTmpTxtId00: "Tap Your",
// // //         scTmpTxtId01: "Card to Play",
// // //         scTmpTxtId02: `Price: ${device.price}`,
// // //         scTmpTxtId03: "",
// // //         ledLightColor: "0,0,0",
// // //         ...extra,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
// // //     const card = await cardRepository.findByRfidForTenantWithCustomer(
// // //       device.tenantId,
// // //       body.cardNo,
// // //     );

// // //     if (!card) {
// // //       return wrap(
// // //         {
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           authorisedToPlay: 0,
// // //           scTmpId: "3",
// // //           scTmpTxtId30: "CARD NOT",
// // //           scTmpTxtId31: "FOUND",
// // //           scTmpTxtId32: "",
// // //           ledLightColor: "255,0,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (card.status === "blocked") {
// // //       return wrap(
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           name: resolveCardName(card),
// // //           authorisedToPlay: 0,
// // //           scTmpId: "3",
// // //           scTmpTxtId30: "CARD",
// // //           scTmpTxtId31: "BLOCKED",
// // //           scTmpTxtId32: "",
// // //           ledLightColor: "255,0,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (card.status !== "active") {
// // //       return wrap(
// // //         {
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           authorisedToPlay: 0,
// // //           scTmpId: "3",
// // //           scTmpTxtId30: "CARD NOT",
// // //           scTmpTxtId31: "FOUND",
// // //           scTmpTxtId32: "",
// // //           ledLightColor: "255,0,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     const name = resolveCardName(card);

// // //     if (card.cardType !== "customer") {
// // //       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
// // //         return wrap(
// // //           {
// // //             deviceId: device.deviceId,
// // //             requestId: body.requestId,
// // //             cardNo: body.cardNo,
// // //             name,
// // //             authorisedToPlay: 0,
// // //             scTmpId: "3",
// // //             scTmpTxtId30: "CARD",
// // //             scTmpTxtId31: "EXPIRED",
// // //             scTmpTxtId32: "",
// // //             ledLightColor: "255,0,0",
// // //             displayTime: 5,
// // //           },
// // //           device,
// // //         );
// // //       }

// // //       const entitlement =
// // //         await cardGameEntitlementRepository.findActiveForCardAndDevice(
// // //           device.tenantId,
// // //           card.id,
// // //           device.id,
// // //         );

// // //       if (!entitlement) {
// // //         return wrap(
// // //           {
// // //             deviceId: device.deviceId,
// // //             requestId: body.requestId,
// // //             cardNo: body.cardNo,
// // //             name,
// // //             authorisedToPlay: 0,
// // //             scTmpId: "3",
// // //             scTmpTxtId30: "NOT",
// // //             scTmpTxtId31: "AUTHORISED",
// // //             scTmpTxtId32: "",
// // //             ledLightColor: "255,0,0",
// // //             displayTime: 5,
// // //           },
// // //           device,
// // //         );
// // //       }

// // //       if (
// // //         entitlement.maxPlays != null &&
// // //         entitlement.playsUsed >= entitlement.maxPlays
// // //       ) {
// // //         return wrap(
// // //           {
// // //             deviceId: device.deviceId,
// // //             requestId: body.requestId,
// // //             cardNo: body.cardNo,
// // //             name,
// // //             authorisedToPlay: 0,
// // //             scTmpId: "3",
// // //             scTmpTxtId30: "LIMIT",
// // //             scTmpTxtId31: "REACHED",
// // //             scTmpTxtId32: "",
// // //             ledLightColor: "255,0,0",
// // //             displayTime: 5,
// // //           },
// // //           device,
// // //         );
// // //       }

// // //       const display =
// // //         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
// // //       const playsRemaining =
// // //         entitlement.maxPlays != null
// // //           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
// // //           : "Unlimited plays";

// // //       // FIXED (Phase C7) - scTmpTxtId21 used to always be
// // //       // display.sub ("Have fun Playing"), identical for every party
// // //       // regardless of whose it was. A party card with a label now
// // //       // shows that label here instead - "PARTY CARD" (scTmpTxtId20)
// // //       // stays as the type indicator, this line becomes "whose".
// // //       // Every other cardType (master/technician/soft_play_exit) is
// // //       // completely unaffected - partyLabel is only ever set on a
// // //       // "party" card in the first place.
// // //       const subLine =
// // //         card.cardType === "party" && card.partyLabel
// // //           ? truncateForDevice(card.partyLabel)
// // //           : display.sub;

// // //       return wrap(
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           name,
// // //           authorisedToPlay: 1,
// // //           scTmpId: "2",
// // //           scTmpTxtId20: display.label,
// // //           scTmpTxtId21: subLine,
// // //           scTmpTxtId22: playsRemaining,
// // //           ledLightColor: display.color,
// // //           displayTime: 3,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     if (device.balanceCheckDevice === 1) {
// // //       // Template 6 only has 4 label/value slots, so TimePlay Balance
// // //       // isn't shown on this one screen - it's still tracked and
// // //       // visible everywhere else. "Points" wording used here (not
// // //       // "Balance") since these are points, not currency.
// // //       const totalPoints = (
// // //         parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
// // //       ).toFixed(2);
// // //       return wrap(
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           cardNo: card.rfidUid,
// // //           name,
// // //           scTmpId: "6",
// // //           scTmpTxtId60: "Main Points",
// // //           scTmpTxtId61: `${card.mainBalance}`,
// // //           scTmpTxtId62: "Bonus Points",
// // //           scTmpTxtId63: `${card.bonusBalance}`,
// // //           scTmpTxtId64: "Total Points",
// // //           scTmpTxtId65: totalPoints,
// // //           scTmpTxtId66: "Total Tickets",
// // //           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
// // //           ledLightColor: "0,255,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     const isVip = (card as any).Customer?.isVip === true;
// // //     const price = effectivePrice(device, isVip);
// // //     const available = parseFloat(card.totalBalance);
// // //     const authorised = available >= price;
// // //     const balanceAfterThisPlay = (available - price).toFixed(2);

// // //     if (!authorised) {
// // //       return wrap(
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           cardNo: body.cardNo,
// // //           name,
// // //           authorisedToPlay: 0,
// // //           scTmpId: "3",
// // //           scTmpTxtId30: "INSUFFICIENT",
// // //           scTmpTxtId31: "POINTS",
// // //           scTmpTxtId32: `Points: ${available}`,
// // //           ledLightColor: "255,0,0",
// // //           displayTime: 5,
// // //         },
// // //         device,
// // //       );
// // //     }

// // //     return wrap(
// // //       {
// // //         deviceId: device.deviceId,
// // //         requestId: body.requestId,
// // //         cardNo: body.cardNo,
// // //         name,
// // //         authorisedToPlay: 1,
// // //         scTmpId: "2",
// // //         scTmpTxtId20: "Have fun",
// // //         scTmpTxtId21: "Playing",
// // //         scTmpTxtId22: isVip
// // //           ? `VIP Card Points: ${balanceAfterThisPlay}`
// // //           : `Card Points: ${balanceAfterThisPlay}`,
// // //         ledLightColor: "0,255,0",
// // //         displayTime: 3,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   // NEW - wrapper. If the reader's request is sent twice at nearly the same time
// // //   // (e.g. it timed out and retried while the first one was still running), both
// // //   // pass the referenceExists() check below, and the second one's INSERT is
// // //   // rejected by the database's UNIQUE(tenant_id, reference_id) - its whole
// // //   // transaction rolls back, so the money is still taken only ONCE, but the
// // //   // reader used to get a 500 error. Now that one case is retried once: the
// // //   // retry sees the first call's row, skips the deduction, and answers success.
// // //   // Any other error is thrown exactly as before.
// // //   async confirmPlay(
// // //     device: Device,
// // //     body: { cardNo: string; requestId: number; gameStatus: string },
// // //   ) {
// // //     try {
// // //       return await this.confirmPlayOnce(device, body);
// // //     } catch (err) {
// // //       if (!isDuplicateKeyError(err)) throw err;
// // //       return await this.confirmPlayOnce(device, body);
// // //     }
// // //   }

// // //   // The original confirmPlay body - UNCHANGED, only renamed.
// // //   private async confirmPlayOnce(
// // //     device: Device,
// // //     body: { cardNo: string; requestId: number; gameStatus: string },
// // //   ) {
// // //     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
// // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // //       device.tenantId,
// // //       referenceId,
// // //     );

// // //     if (!alreadyProcessed && body.gameStatus === "0") {
// // //       const cardRef = await cardRepository.findByRfidForTenant(
// // //         device.tenantId,
// // //         body.cardNo,
// // //       );
// // //       if (cardRef) {
// // //         await sequelize.transaction(async (transaction: Transaction) => {
// // //           const card = await cardRepository.findByIdForUpdate(
// // //             device.tenantId,
// // //             cardRef.id,
// // //             transaction,
// // //           );
// // //           if (!card) return;

// // //           if (card.cardType !== "customer") {
// // //             const entitlement =
// // //               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
// // //                 device.tenantId,
// // //                 card.id,
// // //                 device.id,
// // //                 transaction,
// // //               );
// // //             if (!entitlement) return;
// // //             if (
// // //               entitlement.maxPlays != null &&
// // //               entitlement.playsUsed >= entitlement.maxPlays
// // //             ) {
// // //               return;
// // //             }
// // //             await cardGameEntitlementRepository.incrementPlaysUsed(
// // //               entitlement.id,
// // //               transaction,
// // //             );

// // //             await cardRepository.updateForTenant(
// // //               device.tenantId,
// // //               card.id,
// // //               { lastPunchAt: new Date() } as any,
// // //               { transaction },
// // //             );

// // //             await walletTransactionRepository.createWithinTransaction(
// // //               device.tenantId,
// // //               {
// // //                 cardId: card.id,
// // //                 locationId: device.locationId,
// // //                 cashierId: null,
// // //                 type: "deduct",
// // //                 amountMain: "0.00",
// // //                 amountBonus: "0.00",
// // //                 amountTickets: 0,
// // //                 discountPct: "0.00",
// // //                 finalAmount: "0.00",
// // //                 paymentMode: null,
// // //                 packageId: null,
// // //                 referenceId,
// // //                 balanceAfterMain: card.mainBalance,
// // //                 balanceAfterBonus: card.bonusBalance,
// // //                 balanceAfterTickets: card.ticketBalance,
// // //                 cardType: card.cardType,
// // //                 deviceId: device.id,
// // //               },
// // //               transaction,
// // //             );

// // //             // FIXED (Phase C8) - a non-customer card (master,
// // //             // technician, soft_play_exit, party) tapping a soft-play
// // //             // device used to get NO timed session at all: this whole
// // //             // branch returned before ever reaching the
// // //             // SoftPlaySession.create() call further down, which only
// // //             // the "customer" path below ever ran. Confirmed directly
// // //             // by reading the control flow before this fix - a party
// // //             // card's "2 hour soft play" was never actually timed.
// // //             //
// // //             // Duration genuinely comes from the PARTY now when this
// // //             // card was issued for one (card.partyId set) and that
// // //             // party specified a soft-play window - exactly what
// // //             // "banate time hi bol sakte hain is party ka 2 ghante"
// // //             // was asking for. Falls back to the device's own default
// // //             // (same `softPlayDurationMinutes ?? 60` every customer
// // //             // card already uses) for a master/technician card, or a
// // //             // party card whose party didn't set an override.
// // //             if (device.deviceType === "soft_play") {
// // //               let durationMinutes: number | undefined;
// // //               if (card.partyId) {
// // //                 const party = await Party.findOne({
// // //                   where: { id: card.partyId, tenantId: device.tenantId },
// // //                   attributes: ["softPlayMinutes"],
// // //                   transaction,
// // //                 });
// // //                 durationMinutes = party?.softPlayMinutes ?? undefined;
// // //               }
// // //               // Party time > reader's own setting > BRANCH default > 60.
// // //               durationMinutes = resolveSoftPlayMinutes({
// // //                 partyMinutes: durationMinutes,
// // //                 deviceMinutes: (device.config as Record<string, unknown> | null)
// // //                   ?.softPlayDurationMinutes,
// // //                 branchMinutes: await loadBranchSoftPlayDefault(
// // //                   device.tenantId,
// // //                   device.locationId,
// // //                   transaction,
// // //                 ),
// // //               });
// // //               await SoftPlaySession.create(
// // //                 {
// // //                   tenantId: device.tenantId,
// // //                   locationId: device.locationId,
// // //                   deviceId: device.id,
// // //                   cardId: card.id,
// // //                   checkedInAt: new Date(),
// // //                   durationMinutes: Number(durationMinutes),
// // //                 } as any,
// // //                 { transaction },
// // //               );
// // //             }
// // //             return;
// // //           }

// // //           const customerRecord = card.customerId
// // //             ? await Customer.findOne({
// // //                 where: { id: card.customerId, tenantId: device.tenantId },
// // //                 transaction,
// // //               })
// // //             : null;
// // //           const isVip = customerRecord?.isVip === true;
// // //           const price = effectivePrice(device, isVip);
// // //           const currentMain = parseFloat(card.mainBalance);
// // //           const currentBonus = parseFloat(card.bonusBalance);
// // //           const mainUsed = Math.min(currentMain, price);
// // //           const bonusUsed = price - mainUsed;
// // //           const newMain = (currentMain - mainUsed).toFixed(2);
// // //           const newBonus = (currentBonus - bonusUsed).toFixed(2);

// // //           await cardRepository.updateForTenant(
// // //             device.tenantId,
// // //             card.id,
// // //             {
// // //               mainBalance: newMain,
// // //               bonusBalance: newBonus,
// // //               lastPunchAt: new Date(),
// // //             } as any,
// // //             { transaction },
// // //           );

// // //           await walletTransactionRepository.createWithinTransaction(
// // //             device.tenantId,
// // //             {
// // //               cardId: card.id,
// // //               locationId: device.locationId,
// // //               cashierId: null,
// // //               type: "deduct",
// // //               amountMain: mainUsed.toFixed(2),
// // //               amountBonus: bonusUsed.toFixed(2),
// // //               amountTickets: 0,
// // //               discountPct: "0.00",
// // //               finalAmount: price.toFixed(2),
// // //               paymentMode: null,
// // //               packageId: null,
// // //               referenceId,
// // //               balanceAfterMain: newMain,
// // //               balanceAfterBonus: newBonus,
// // //               balanceAfterTickets: card.ticketBalance,
// // //               cardType: card.cardType,
// // //               deviceId: device.id,
// // //             },
// // //             transaction,
// // //           );

// // //           if (device.deviceType === "soft_play") {
// // //             const durationMinutes = resolveSoftPlayMinutes({
// // //               deviceMinutes: (device.config as Record<string, unknown> | null)
// // //                 ?.softPlayDurationMinutes,
// // //               branchMinutes: await loadBranchSoftPlayDefault(
// // //                 device.tenantId,
// // //                 device.locationId,
// // //                 transaction,
// // //               ),
// // //             });
// // //             await SoftPlaySession.create(
// // //               {
// // //                 tenantId: device.tenantId,
// // //                 locationId: device.locationId,
// // //                 deviceId: device.id,
// // //                 cardId: card.id,
// // //                 checkedInAt: new Date(),
// // //                 durationMinutes: Number(durationMinutes),
// // //               } as any,
// // //               { transaction },
// // //             );
// // //           }
// // //         });
// // //       }
// // //     }

// // //     return wrap(
// // //       {
// // //         deviceId: device.deviceId,
// // //         requestId: body.requestId,
// // //         confirmedSucces: 1,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   // NEW - wrapper, same idea as confirmPlay above. Re-running the whole function
// // //   // once is safe: the DeviceTicketEvent insert already tolerates duplicates,
// // //   // deviceStockService.deductForWin() skips a reference it already applied
// // //   // ("already_applied"), and the wallet credit is guarded by referenceExists().
// // //   async winTickets(
// // //     device: Device,
// // //     body: {
// // //       cardNo: string;
// // //       requestId: number;
// // //       ticketsWon: number;
// // //       ticketType?: number;
// // //     },
// // //   ) {
// // //     try {
// // //       return await this.winTicketsOnce(device, body);
// // //     } catch (err) {
// // //       if (!isDuplicateKeyError(err)) throw err;
// // //       return await this.winTicketsOnce(device, body);
// // //     }
// // //   }

// // //   // The original winTickets body - UNCHANGED, only renamed.
// // //   private async winTicketsOnce(
// // //     device: Device,
// // //     body: {
// // //       cardNo: string;
// // //       requestId: number;
// // //       ticketsWon: number;
// // //       ticketType?: number;
// // //     },
// // //   ) {
// // //     // NEW - ALWAYS logged first, regardless of whether a card was
// // //     // involved at all. See deviceTicketEvent.ts's own comment for the
// // //     // full reasoning: per the vendor's own T12A/P08A HTTP API doc
// // //     // (section 3.6, "Win Tickets"), a PHYSICAL ticket machine
// // //     // (ticketType=1) sends cardNo as empty BY DESIGN - the reward is
// // //     // the paper ticket itself, nothing to credit to a wallet at this
// // //     // step. Before this table existed, that meant every physical-
// // //     // ticket win vanished the instant it arrived: cardRef below would
// // //     // be null, the whole crediting block was skipped, and NOTHING was
// // //     // ever written anywhere to say it happened - the Game Report's
// // //     // per-device ticket columns were silently missing every physical-
// // //     // ticket machine's data, every single time. This is now the one
// // //     // place that always remembers "this machine dispensed N tickets
// // //     // just now", independent of the separate (and unaffected, see
// // //     // below) question of whether to also credit a card's wallet.
// // //     // Deduplicated by the table's own UNIQUE(device_id, request_id)
// // //     // constraint - a retried/duplicate call is a harmless no-op, not
// // //     // an error, exactly the same protection
// // //     // wallet_transactions.reference_id already gives the E-ticket
// // //     // path just below.
// // //     try {
// // //       await DeviceTicketEvent.create({
// // //         tenantId: device.tenantId,
// // //         deviceId: device.id,
// // //         locationId: device.locationId,
// // //         requestId: String(body.requestId),
// // //         ticketsWon: body.ticketsWon,
// // //         // FIXED (Ver23 vendor doc) - ticketType=2 now means "Gift",
// // //         // a real, documented value, not an unexpected one - widened
// // //         // from "0 | 1" so this isn't silently mistyped the moment a
// // //         // Gift event comes in (the DB column itself is a plain
// // //         // TINYINT with no enum constraint, so 2 was always storable;
// // //         // this was purely a TypeScript-level undercount of what's
// // //         // valid).
// // //         ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
// // //       });
// // //     } catch (err: any) {
// // //       if (err?.name !== "SequelizeUniqueConstraintError") {
// // //         logger.error(
// // //           "[ReaderGateway] WIN_TICKETS: failed to log device ticket event",
// // //           {
// // //             deviceId: device.deviceId,
// // //             requestId: body.requestId,
// // //             errorName: err?.name,
// // //             errorMessage: err?.message,
// // //           },
// // //         );
// // //       }
// // //       // A unique-constraint hit means this exact event was already
// // //       // logged (a genuine retry) - silently fine, nothing more to do
// // //       // here. Any OTHER error is logged above but deliberately does
// // //       // NOT stop the rest of this function - the device still needs
// // //       // its normal response below regardless.
// // //     }

// // //     // NEW (Phase 3) - auto-deduct this device's own loaded ticket/
// // //     // gift stock, if any is being tracked for it. Deliberately its
// // //     // OWN try/catch, completely separate from the DeviceTicketEvent
// // //     // one above - a problem here (a bad DB connection, an unexpected
// // //     // data shape, anything) must NEVER stop or alter the response
// // //     // sent back to the physical reader. The reader doesn't know or
// // //     // care that this feature exists; it should behave identically
// // //     // whether this call succeeds, no-ops ("not_tracked" - the normal
// // //     // case for most devices), or fails outright.
// // //     try {
// // //       const deductionResult = await deviceStockService.deductForWin(
// // //         device.tenantId,
// // //         device.id,
// // //         (body.ticketType as 0 | 1 | 2) ?? 1,
// // //         body.ticketsWon,
// // //         String(body.requestId),
// // //       );
// // //       if (deductionResult.reason === "ambiguous_multiple_items") {
// // //         // Genuinely ambiguous, not a bug - see deviceStock.service.ts's
// // //         // own comment on deductForWin. Logged so a manager can
// // //         // reconcile this device's stock manually rather than it
// // //         // silently drifting out of sync.
// // //         logger.warn(
// // //           "[ReaderGateway] WIN_TICKETS: device has more than one matching stock item loaded - could not auto-deduct, needs manual reconciliation",
// // //           { deviceId: device.deviceId, requestId: body.requestId },
// // //         );
// // //       } else if (deductionResult.clamped) {
// // //         // The device reported winning more than its tracked stock
// // //         // actually had - deduction was floored at 0 rather than going
// // //         // negative. Logged as a discrepancy to reconcile, not hidden.
// // //         logger.warn(
// // //           "[ReaderGateway] WIN_TICKETS: device stock ran out mid-deduction (clamped at 0) - reported win exceeded tracked stock",
// // //           { deviceId: device.deviceId, requestId: body.requestId },
// // //         );
// // //       }
// // //     } catch (err: any) {
// // //       logger.error(
// // //         "[ReaderGateway] WIN_TICKETS: device stock auto-deduct failed",
// // //         {
// // //           deviceId: device.deviceId,
// // //           requestId: body.requestId,
// // //           errorName: err?.name,
// // //           errorMessage: err?.message,
// // //         },
// // //       );
// // //       // Deliberately swallowed - see comment above. The reader's
// // //       // response below must go out regardless of this failing.
// // //     }

// // //     // UNCHANGED below this point - the E-ticket (cardNo present)
// // //     // wallet-crediting path, exactly as it worked before. A physical-
// // //     // ticket win (cardRef null) still correctly skips this entirely -
// // //     // that was never wrong on its own, the only real bug was that
// // //     // NOTHING ELSE recorded the event when it did.
// // //     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
// // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // //       device.tenantId,
// // //       referenceId,
// // //     );

// // //     const cardRef = body.cardNo
// // //       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
// // //       : null;

// // //     if (!alreadyProcessed && cardRef) {
// // //       await sequelize.transaction(async (transaction: Transaction) => {
// // //         const card = await cardRepository.findByIdForUpdate(
// // //           device.tenantId,
// // //           cardRef.id,
// // //           transaction,
// // //         );
// // //         if (!card) return;

// // //         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

// // //         await cardRepository.updateForTenant(
// // //           device.tenantId,
// // //           card.id,
// // //           { ticketBalance: newTicketBalance } as any,
// // //           { transaction },
// // //         );

// // //         await walletTransactionRepository.createWithinTransaction(
// // //           device.tenantId,
// // //           {
// // //             cardId: card.id,
// // //             locationId: device.locationId,
// // //             cashierId: null,
// // //             type: "ticket_credit",
// // //             amountMain: "0.00",
// // //             amountBonus: "0.00",
// // //             amountTickets: body.ticketsWon,
// // //             discountPct: "0.00",
// // //             finalAmount: "0.00",
// // //             paymentMode: null,
// // //             packageId: null,
// // //             referenceId,
// // //             balanceAfterMain: card.mainBalance,
// // //             balanceAfterBonus: card.bonusBalance,
// // //             balanceAfterTickets: newTicketBalance,
// // //             deviceId: device.id,
// // //             // FIXED (Ver23 vendor doc) - same widening as the
// // //             // DeviceTicketEvent write above. In practice this branch
// // //             // only ever runs for an E-ticket win (ticketType=0) since
// // //             // ticketType=1/2 means cardNo arrives empty and cardRef
// // //             // is null above, so this WalletTransaction never gets
// // //             // created for those - but the type itself should still
// // //             // reflect every value the device can legitimately send.
// // //             ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
// // //           },
// // //           transaction,
// // //         );
// // //       });
// // //     }

// // //     const cardForResponse = body.cardNo
// // //       ? await cardRepository.findByRfidForTenantWithCustomer(
// // //           device.tenantId,
// // //           body.cardNo,
// // //         )
// // //       : null;

// // //     return wrap(
// // //       {
// // //         deviceId: device.deviceId,
// // //         requestId: body.requestId,
// // //         cardNo: body.cardNo,
// // //         name: resolveCardName(cardForResponse),
// // //         scTmpId: "4",
// // //         scTmpTxtId40: "You Won",
// // //         scTmpTxtId41: `${body.ticketsWon} Tickets`,
// // //         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
// // //         displayTime: 5,
// // //       },
// // //       device,
// // //     );
// // //   }

// // //   async saveTicket(
// // //     device: Device,
// // //     body: { comment?: string; value: number; cardNo: string },
// // //   ) {
// // //     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
// // //     const cardRef = await cardRepository.findByRfidForTenant(
// // //       device.tenantId,
// // //       body.cardNo,
// // //     );
// // //     let newTicketBalance = cardRef?.ticketBalance ?? 0;

// // //     if (cardRef) {
// // //       await sequelize.transaction(async (transaction: Transaction) => {
// // //         const card = await cardRepository.findByIdForUpdate(
// // //           device.tenantId,
// // //           cardRef.id,
// // //           transaction,
// // //         );
// // //         if (!card) return;

// // //         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

// // //         await cardRepository.updateForTenant(
// // //           device.tenantId,
// // //           card.id,
// // //           { ticketBalance: newTicketBalance } as any,
// // //           { transaction },
// // //         );

// // //         await walletTransactionRepository.createWithinTransaction(
// // //           device.tenantId,
// // //           {
// // //             cardId: card.id,
// // //             locationId: device.locationId,
// // //             cashierId: null,
// // //             type: "ticket_deposit",
// // //             amountMain: "0.00",
// // //             amountBonus: "0.00",
// // //             amountTickets: body.value,
// // //             discountPct: "0.00",
// // //             finalAmount: "0.00",
// // //             paymentMode: null,
// // //             packageId: null,
// // //             referenceId,
// // //             balanceAfterMain: card.mainBalance,
// // //             balanceAfterBonus: card.bonusBalance,
// // //             balanceAfterTickets: newTicketBalance,
// // //             deviceId: device.id,
// // //           },
// // //           transaction,
// // //         );
// // //       });
// // //     }

// // //     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
// // //   }

// // //   // §3.7 getDeviceTheme. Reads device.theme (populated by the
// // //   // admin-side theme upload, not by this call) and reformats it into
// // //   // the vendor's exact response shape. Also tells the reader whether
// // //   // a firmware update is pending by comparing the version it reports
// // //   // (ModuleVer) to whichever firmware row is currently marked
// // //   // isCurrent.
// // //   async getDeviceTheme(
// // //     device: Device,
// // //     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
// // //   ) {
// // //     const theme = (device.theme as Record<string, any>) ?? {};

// // //     const currentFirmware = await DeviceFirmwareVersion.findOne({
// // //       where: { isCurrent: true },
// // //     });
// // //     // FIXED - confirmed directly from a real device log that THIS
// // //     // hardware never sends ModuleVer/ReaderVer here at all - it
// // //     // reports its version in DEV_INFO's request instead (as
// // //     // `softVersion`), which getDeviceInfo() now saves onto
// // //     // device.reportedFirmwareVersion. Falling back to that saved
// // //     // value means the update-check below still works for this
// // //     // device's protocol variant, using whatever DEV_INFO most
// // //     // recently recorded, instead of requiring every single
// // //     // getDeviceTheme call to carry its own fresh copy.
// // //     const deviceVersion =
// // //       body.ModuleVer ?? body.ReaderVer ?? device.reportedFirmwareVersion;

// // //     // Persists exactly what THIS physical device reports every time
// // //     // it calls in - the only place in the system that learns the
// // //     // reader's own live version (for hardware models that DO send it
// // //     // here - see the DEV_INFO path above for the other kind).
// // //     if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
// // //       await device.update({
// // //         reportedFirmwareVersion: deviceVersion,
// // //         reportedFirmwareAt: new Date(),
// // //       } as any);
// // //       // NEW - this write happens INSIDE the reader-gateway's own hot
// // //       // path (the device reporting its own firmware version), not
// // //       // from the admin dashboard - so verifyDeviceSign.middleware.ts's
// // //       // cached copy is now one write out of date too. Invalidate it
// // //       // so the very next request for this device re-reads the fresh
// // //       // row instead of waiting up to 2 minutes.
// // //       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// // //     }

// // //     // FIXED - compared the raw strings directly before ("Ver1.005a"
// // //     // vs "1008"), which can NEVER match even for the exact same
// // //     // firmware, let alone a genuinely different one - so this would
// // //     // have flagged an update on literally every single call,
// // //     // regardless of whether one was actually needed. Normalized on
// // //     // both sides now (see normalizeVersion above) - "Ver1.005a" and
// // //     // an uploaded "1005" correctly compare as the SAME version, and
// // //     // only a genuine difference (e.g. against an uploaded "1008")
// // //     // flags the update.
// // //     const updateFirmware =
// // //       currentFirmware &&
// // //       deviceVersion &&
// // //       normalizeVersion(deviceVersion) !==
// // //         normalizeVersion(currentFirmware.version)
// // //         ? 1
// // //         : 0;

// // //     const result: Record<string, unknown> = {
// // //       soundTicket: theme.soundTicket ?? 1,
// // //       soundCoin: theme.soundCoin ?? 1,
// // //       idleAdState: theme.idleAdState ?? 0,
// // //       idleAdInterval: theme.idleAdInterval ?? 3,
// // //     };
// // //     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
// // //     if (theme.backImg || theme.frontColor) {
// // //       result.back = {
// // //         ...(theme.backImg ? { backImg: theme.backImg } : {}),
// // //         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
// // //       };
// // //     }
// // //     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
// // //       result.imageList = theme.imageList
// // //         .slice(0, 3)
// // //         .map((img: any) => ({ path: img.path }));
// // //     }
// // //     if (updateFirmware) result.updateFirmware = 1;

// // //     return wrap(result, device);
// // //   }

// // //   // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
// // //   // stored value in device_theme_assets.cloudinaryUrl is now our own
// // //   // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
// // //   // that, not a raw S3 key), so this fetch() still works exactly as
// // //   // before, just pointed at our own proxy instead of Cloudinary's
// // //   // CDN. Not switched to a direct S3 SDK call - images are tiny
// // //   // (under 100KB) so the extra proxy-hop costs nothing meaningful.
// // //   // async downloadImg(params: {
// // //   //   name: string;
// // //   //   type: number;
// // //   // }): Promise<{ buffer: Buffer; contentType: string } | null> {
// // //   //   const asset = await DeviceThemeAsset.findOne({
// // //   //     where: { filename: params.name },
// // //   //   });
// // //   //   if (!asset) return null;

// // //   //   const res = await fetch(asset.cloudinaryUrl);
// // //   //   if (!res.ok) return null;
// // //   //   const arrayBuffer = await res.arrayBuffer();
// // //   //   return {
// // //   //     buffer: Buffer.from(arrayBuffer),
// // //   //     contentType: res.headers.get("content-type") ?? "image/png",
// // //   //   };
// // //   // }
// // //   // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
// // //   // sends (it was previously ignored, so the full file was always
// // //   // returned regardless of what chunk the device asked for). Still
// // //   // fetches the whole asset once (images are tiny, <100KB, so this
// // //   // costs nothing), then slices the buffer to the requested range and
// // //   // reports totalSize separately so the controller can build a
// // //   // correct Content-Range / X-File-Size for just that chunk.
// // //   // async downloadImg(params: {
// // //   //   name: string;
// // //   //   type: number;
// // //   //   offset: number;
// // //   //   len: number;
// // //   // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
// // //   //   const asset = await DeviceThemeAsset.findOne({
// // //   //     where: { filename: params.name },
// // //   //   });
// // //   //   if (!asset) return null;

// // //   //   const res = await fetch(asset.cloudinaryUrl);
// // //   //   if (!res.ok) return null;

// // //   //   const fullBuffer = Buffer.from(await res.arrayBuffer());
// // //   //   const totalSize = fullBuffer.length;

// // //   //   const offset = params.offset > 0 ? params.offset : 0;
// // //   //   const len = params.len > 0 ? params.len : totalSize - offset;
// // //   //   const end = Math.min(offset + len, totalSize);

// // //   //   return {
// // //   //     buffer: fullBuffer.subarray(offset, end),
// // //   //     contentType: res.headers.get("content-type") ?? "image/png",
// // //   //     totalSize,
// // //   //   };
// // //   // }
// // //   async downloadImg(params: {
// // //     name: string;
// // //     type: number;
// // //     offset: number;
// // //     len: number;
// // //   }): Promise<{
// // //     buffer: Buffer;
// // //     contentType: string;
// // //     totalSize: number;
// // //   } | null> {
// // //     const asset = await DeviceThemeAsset.findOne({
// // //       where: { filename: params.name },
// // //     });

// // //     if (!asset) {
// // //       return null;
// // //     }

// // //     // Reader sends offset + len for segmented image download.
// // //     const offset = Number(params.offset);
// // //     const len = Number(params.len);

// // //     // Validate request values.
// // //     if (
// // //       !Number.isFinite(offset) ||
// // //       !Number.isFinite(len) ||
// // //       offset < 0 ||
// // //       len <= 0
// // //     ) {
// // //       return null;
// // //     }

// // //     // Fetch the stored image.
// // //     const response = await fetch(asset.cloudinaryUrl);

// // //     if (!response.ok) {
// // //       return null;
// // //     }

// // //     const fullBuffer = Buffer.from(await response.arrayBuffer());

// // //     const totalSize = fullBuffer.length;

// // //     // Requested offset is outside the file.
// // //     if (offset >= totalSize) {
// // //       return null;
// // //     }

// // //     const end = Math.min(offset + len, totalSize);

// // //     const chunk = fullBuffer.subarray(offset, end);

// // //     return {
// // //       buffer: chunk,
// // //       contentType: response.headers.get("content-type") ?? "image/png",
// // //       totalSize,
// // //     };
// // //   }
// // //   // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
// // //   // SDK's GetObjectCommand, with Range passed straight through for
// // //   // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
// // //   // deviceFirmware.service.ts), not a fetchable URL like it did under
// // //   // Cloudinary, so a plain fetch() would no longer work here.
// // //   async getUpdateFile(params: {
// // //     deviceId: string;
// // //     currver: string;
// // //     offset: number;
// // //     len: number;
// // //   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
// // //     const firmware = await DeviceFirmwareVersion.findOne({
// // //       where: { isCurrent: true },
// // //     });
// // //     if (!firmware) {
// // //       logger.warn(`[ReaderGateway] getUpdateFile: no firmware marked current`, {
// // //         deviceId: params.deviceId,
// // //       });
// // //       return null;
// // //     }

// // //     // FIXED - downloadImg (just above this function) already falls
// // //     // back to "the rest of the file" when len isn't given
// // //     // (`len > 0 ? len : totalSize - offset`) - getUpdateFile never
// // //     // had that same fallback. A reader's FIRST call in a chunked
// // //     // download is a plausible place for it to send len:0 while it
// // //     // discovers the real file size - with the old code that produced
// // //     // rangeEnd = offset + 0 - 1 = -1, i.e. a literally malformed
// // //     // Range header (`bytes=0--1`). S3-compatible storage rejects a
// // //     // header like that outright, which the catch block below used to
// // //     // swallow completely silently - turning a real, diagnosable S3
// // //     // error into an unexplained 404 the reader's firmware could only
// // //     // ever report as a generic "download failed", with nothing in
// // //     // this server's own logs to say why.
// // //     const len =
// // //       params.len > 0 ? params.len : firmware.fileSizeBytes - params.offset;
// // //     const rangeEnd = params.offset + len - 1;

// // //     if (len <= 0 || params.offset < 0 || rangeEnd >= firmware.fileSizeBytes) {
// // //       logger.warn(`[ReaderGateway] getUpdateFile: invalid range requested`, {
// // //         deviceId: params.deviceId,
// // //         offset: params.offset,
// // //         requestedLen: params.len,
// // //         resolvedLen: len,
// // //         fileSizeBytes: firmware.fileSizeBytes,
// // //       });
// // //       return null;
// // //     }

// // //     try {
// // //       const result = await s3Client.send(
// // //         new GetObjectCommand({
// // //           Bucket: S3_BUCKET,
// // //           Key: firmware.fileUrl, // holds the S3 key, not a URL
// // //           Range: `bytes=${params.offset}-${rangeEnd}`,
// // //         }),
// // //       );
// // //       const stream = result.Body as any;
// // //       const chunks: Buffer[] = [];
// // //       for await (const chunk of stream) chunks.push(chunk);
// // //       return {
// // //         buffer: Buffer.concat(chunks),
// // //         totalSize: firmware.fileSizeBytes,
// // //       };
// // //     } catch (err: any) {
// // //       // FIXED - this used to be `catch { return null; }`, discarding
// // //       // the actual S3 error entirely. Whatever the real cause is
// // //       // (wrong bucket, object genuinely missing at this key, expired/
// // //       // wrong credentials, a permissions issue) is now visible in the
// // //       // server's own logs on the very next failed attempt, instead of
// // //       // the only evidence being a vague "download failed" on the
// // //       // physical device with nothing to go on here.
// // //       logger.error(`[ReaderGateway] getUpdateFile: S3 fetch failed`, {
// // //         deviceId: params.deviceId,
// // //         bucket: S3_BUCKET,
// // //         key: firmware.fileUrl,
// // //         range: `bytes=${params.offset}-${rangeEnd}`,
// // //         errorName: err?.name,
// // //         errorMessage: err?.message,
// // //       });
// // //       return null;
// // //     }
// // //   }
// // // }

// // // export default new ReaderGatewayService();

// // // src/services/readerGateway.service.ts
// // import { Op, Transaction } from "sequelize";
// // import redis from "../config/redis";
// // import sequelize from "../db/models/sequelize";
// // import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// // import { markReaderRebooted } from "../utils/readerPresence.util";
// // import SoftPlaySession from "../db/models/softPlaySession";
// // import Customer from "../db/models/customer";
// // import Party from "../db/models/party";
// // import {
// //   loadBranchSoftPlayDefault,
// //   resolveSoftPlayMinutes,
// // } from "../utils/softPlayDuration.util";
// // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// // import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// // import logger from "../config/logger.config";
// // import cardRepository from "../repositories/card.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import { signResponseResult } from "../utils/helpers/sign.helper";
// // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // import { GetObjectCommand } from "@aws-sdk/client-s3";
// // import s3Client, { S3_BUCKET } from "../config/s3.config";
// // // NEW (Phase 3, per-device ticket/gift stock) - winTickets() below
// // // calls this to auto-deduct the device's own loaded stock whenever a
// // // customer wins tickets/a gift from it.
// // import deviceStockService from "./devicestock.service";
// // import {
// //   releaseHold,
// //   reserveHold,
// //   splitDeduction,
// //   toPaise,
// // } from "./readerBalanceGuard";

// // const DEFAULT_DEVICE_CONFIG = {
// //   scErrorTxtId0: "OUT OF",
// //   scErrorTxtId1: "ORDER",
// //   disableState: 0,
// //   inputPolarity: 1,
// //   inputPulseWidth: 50,
// //   inputSpeed: 4,
// //   outputPolarity: 1,
// //   ouputPulseWidth: 40,
// //   outputSpeed: 4,
// //   toLastUser: 1,
// //   hopperTimeout: 40,
// //   rfidTapDelay: 5000,
// //   maximumPoints: 10000,
// // };

// // const GAME_CARD_DISPLAY: Record<
// //   "master" | "technician" | "soft_play_exit" | "party",
// //   { label: string; sub: string; color: string }
// // > = {
// //   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
// //   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
// //   soft_play_exit: {
// //     label: "GATE ACCESS",
// //     sub: "Have a great time",
// //     color: "0,255,255",
// //   },
// //   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// // };

// // // NEW - true when MySQL rejected an insert because the same row already exists
// // // (here: wallet_transactions UNIQUE(tenant_id, reference_id)). Used only by the
// // // confirmPlay / winTickets retry wrappers below.
// // function isDuplicateKeyError(err: any): boolean {
// //   return (
// //     err?.name === "SequelizeUniqueConstraintError" ||
// //     err?.parent?.code === "ER_DUP_ENTRY" ||
// //     err?.original?.code === "ER_DUP_ENTRY" ||
// //     err?.parent?.errno === 1062
// //   );
// // }

// // function wrap(result: Record<string, unknown>, device: Device) {
// //   const timestamp = Date.now();
// //   return {
// //     return_code: 0,
// //     return_msg: "",
// //     result,
// //     timestamp,
// //     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
// //   };
// // }

// // // FIXED (Phase C7) - a party card has no Customer at all
// // // (customerId is always null for a non-"customer" cardType), so this
// // // always returned undefined for one, and the device's own screen
// // // showed nothing but a generic "PARTY CARD" label - the same text
// // // for every single party, with no way to tell whose. Falls back to
// // // the card's own partyLabel now - the short name the manager typed
// // // in when the party was created (party.service.ts / issueGameCard).
// // function resolveCardName(card: any): string | undefined {
// //   return card?.Customer?.name ?? card?.partyLabel ?? undefined;
// // }

// // // Device screens appear to have a tight character budget per line
// // // (unconfirmed on real hardware - truncating defensively here rather
// // // than risking a cut-off, garbled label). Verify the actual limit on
// // // a real reader and adjust this if there's more room than assumed.
// // const DEVICE_LABEL_MAX_CHARS = 16;
// // function truncateForDevice(label: string): string {
// //   return label.length > DEVICE_LABEL_MAX_CHARS
// //     ? label.slice(0, DEVICE_LABEL_MAX_CHARS)
// //     : label;
// // }

// // function effectivePrice(device: Device, isVip: boolean): number {
// //   if (isVip && device.vipPrice != null) {
// //     return parseFloat(device.vipPrice);
// //   }
// //   return parseFloat(device.price);
// // }

// // // NEW - this hardware's own version string, confirmed directly from
// // // a real device log, looks like "Ver1.005a" - a "Ver" prefix, a dot,
// // // and a trailing revision letter - while a version uploaded through
// // // the admin panel (deviceFirmware.service.ts's uploadNewVersion) is
// // // just typed in as a plain number like "1008". These can never match
// // // with a literal string comparison even when they genuinely mean the
// // // same firmware. Strips everything but digits and dots, then removes
// // // the dots too, so "Ver1.005a" -> "1005" - matching the plain
// // // 4-digit convention confirmed directly from this tenant's own
// // // upload ("1008" for the version they're trying to push, and this
// // // exact device's "Ver1.005a" matching the "1005" they said it's
// // // currently on). Left as a best-effort normalization, not a strict
// // // parser, since no vendor spec for every possible format was
// // // available - safe either way, because a version string that fails
// // // to normalize usefully just won't match the stored one, which only
// // // means "no update flagged" rather than anything worse.
// // function normalizeVersion(raw: string): string {
// //   return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
// // }

// // // NEW (Ver23, 2026-09-29 vendor doc) - DEV_INFO's response now also
// // // reports the device's own configured name back to the reader as
// // // "DeviceName" (the vendor doc's own example: "DeviceName":"Bowling
// // // Alley"). device.name already exists and is always set
// // // (allowNull: false on the model), so this is a pure addition - no
// // // migration, no new column, just one more field in the response.
// // function buildDeviceInfoExtras(device: Device) {
// //   return {
// //     ticketType: device.ticketType ?? 1,
// //     DBPInterval: device.dbpInterval ?? 60,
// //     numberOfPulses: device.numberOfPulses ?? 1,
// //     DeviceName: device.name,
// //   };
// // }

// // class ReaderGatewayService {
// //   getTime() {
// //     return {
// //       return_code: 0,
// //       return_msg: "",
// //       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
// //       timestamp: Date.now(),
// //     };
// //   }

// //   // FIXED - this device's actual hardware (confirmed directly from a
// //   // real log: DEV_INFO's own REQUEST body carries
// //   // `softVersion: "Ver1.005a"") reports its firmware version HERE,
// //   // not in getDeviceTheme's ModuleVer/ReaderVer the way some other
// //   // models apparently do. This value was being read off the request
// //   // and then completely discarded - never written to
// //   // device.reportedFirmwareVersion (which already existed as a
// //   // column, confirmed empty/null for every device that only ever
// //   // calls DEV_INFO) or to device.softVersion (a separate, older
// //   // column with the same intent). Both are populated now, mirroring
// //   // the exact same "only write + invalidate cache if it actually
// //   // changed" pattern getDeviceTheme already used for ModuleVer.
// //   async getDeviceInfo(device: Device, body?: { softVersion?: string }) {
// //     // Ver24: DEV_INFO is the reader's start-up call, so if we had told it to
// //     // reboot (GET_BPARAM reboot:1) this is the proof it actually restarted.
// //     await this.clearDeliveredReboot(device);

// //     const reportedVersion = body?.softVersion;
// //     if (reportedVersion && reportedVersion !== device.reportedFirmwareVersion) {
// //       await device.update({
// //         reportedFirmwareVersion: reportedVersion,
// //         reportedFirmwareAt: new Date(),
// //         softVersion: reportedVersion,
// //       } as any);
// //       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //     }

// //     return wrap(
// //       {
// //         ...DEFAULT_DEVICE_CONFIG,
// //         ...((device.config as Record<string, unknown>) ?? {}),
// //         ...buildDeviceInfoExtras(device),
// //         disableState: device.status === "active" ? 0 : 1,
// //       },
// //       device,
// //     );
// //   }

// //   // Ver24 (GET_BPARAM adds "reboot"): every response now carries reboot 0/1.
// //   // The flag is read FRESH from MySQL (not from the 2-minute cached device
// //   // row) so an admin's click reaches the reader on its very next poll.
// //   async getBusinessParams(device: Device) {
// //     const reboot = await this.pendingRebootFlag(device);
// //     return this.buildBusinessParams(device, { reboot });
// //   }

// //   private async pendingRebootFlag(device: Device): Promise<0 | 1> {
// //     try {
// //       const row = await Device.findOne({
// //         where: { id: device.id },
// //         attributes: ["id", "rebootRequestedAt"],
// //       });
// //       const at = row?.rebootRequestedAt
// //         ? new Date(row.rebootRequestedAt).getTime()
// //         : null;
// //       if (!at || Date.now() - at > REBOOT_REQUEST_TTL_MS) return 0;

// //       // Stamp "delivered" only the first time; keep answering reboot:1 on
// //       // later polls until DEV_INFO proves the restart (a lost response must
// //       // not lose the reboot).
// //       await Device.update({ rebootSentAt: new Date() } as any, {
// //         where: { id: device.id, rebootSentAt: null } as any,
// //       });
// //       logger.warn(
// //         `[reader] telling device ${device.deviceId} to reboot (GET_BPARAM reboot:1)`,
// //       );
// //       return 1;
// //     } catch (err) {
// //       // Never let a reboot-flag problem break the reader's home screen.
// //       logger.error(
// //         `[reader] reboot flag lookup failed for ${device.deviceId}: ${(err as Error).message}`,
// //       );
// //       return 0;
// //     }
// //   }

// //   private async clearDeliveredReboot(device: Device) {
// //     try {
// //       const [n] = await Device.update(
// //         { rebootRequestedAt: null, rebootSentAt: null } as any,
// //         { where: { id: device.id, rebootSentAt: { [Op.ne]: null } } as any },
// //       );
// //       if (n > 0) {
// //         // The reader just restarted (its start-up DEV_INFO arrived): remember
// //         // when, so the Devices screen can say "Restarted 2m ago".
// //         markReaderRebooted(device.deviceId);
// //         await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //       }
// //     } catch (err) {
// //       logger.error(
// //         `[reader] clearing reboot flag failed for ${device.deviceId}: ${(err as Error).message}`,
// //       );
// //     }
// //   }

// //   private buildBusinessParams(device: Device, extra: { reboot: 0 | 1 }) {
// //     if (device.balanceCheckDevice === 1) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 1,
// //           scTmpId: "5",
// //           scTmpTxtId50: "Check your",
// //           scTmpTxtId51: "balance here",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 2) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 2,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Insert Tickets",
// //           scTmpTxtId01: "to Save",
// //           scTmpTxtId02: "",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 3) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 3,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Tap Your",
// //           scTmpTxtId01: "Card to Play",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.vipPrice != null) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 0,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Tap Your",
// //           scTmpTxtId01: "Card to Play",
// //           scTmpTxtId02: `Price:${device.price}`,
// //           scTmpTxtId03: `VIP:${device.vipPrice}`,
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     return wrap(
// //       {
// //         balanceCheckDevice: 0,
// //         scTmpId: "0",
// //         scTmpTxtId00: "Tap Your",
// //         scTmpTxtId01: "Card to Play",
// //         scTmpTxtId02: `Price: ${device.price}`,
// //         scTmpTxtId03: "",
// //         ledLightColor: "0,0,0",
// //         ...extra,
// //       },
// //       device,
// //     );
// //   }

// //   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
// //     const card = await cardRepository.findByRfidForTenantWithCustomer(
// //       device.tenantId,
// //       body.cardNo,
// //     );

// //     if (!card) {
// //       return wrap(
// //         {
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD NOT",
// //           scTmpTxtId31: "FOUND",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     if (card.status === "blocked") {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name: resolveCardName(card),
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD",
// //           scTmpTxtId31: "BLOCKED",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     if (card.status !== "active") {
// //       return wrap(
// //         {
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD NOT",
// //           scTmpTxtId31: "FOUND",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     const name = resolveCardName(card);

// //     if (card.cardType !== "customer") {
// //       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "CARD",
// //             scTmpTxtId31: "EXPIRED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       const entitlement =
// //         await cardGameEntitlementRepository.findActiveForCardAndDevice(
// //           device.tenantId,
// //           card.id,
// //           device.id,
// //         );

// //       if (!entitlement) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "NOT",
// //             scTmpTxtId31: "AUTHORISED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       if (
// //         entitlement.maxPlays != null &&
// //         entitlement.playsUsed >= entitlement.maxPlays
// //       ) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "LIMIT",
// //             scTmpTxtId31: "REACHED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       const display =
// //         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
// //       const playsRemaining =
// //         entitlement.maxPlays != null
// //           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
// //           : "Unlimited plays";

// //       // FIXED (Phase C7) - scTmpTxtId21 used to always be
// //       // display.sub ("Have fun Playing"), identical for every party
// //       // regardless of whose it was. A party card with a label now
// //       // shows that label here instead - "PARTY CARD" (scTmpTxtId20)
// //       // stays as the type indicator, this line becomes "whose".
// //       // Every other cardType (master/technician/soft_play_exit) is
// //       // completely unaffected - partyLabel is only ever set on a
// //       // "party" card in the first place.
// //       const subLine =
// //         card.cardType === "party" && card.partyLabel
// //           ? truncateForDevice(card.partyLabel)
// //           : display.sub;

// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name,
// //           authorisedToPlay: 1,
// //           scTmpId: "2",
// //           scTmpTxtId20: display.label,
// //           scTmpTxtId21: subLine,
// //           scTmpTxtId22: playsRemaining,
// //           ledLightColor: display.color,
// //           displayTime: 3,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 1) {
// //       // Template 6 only has 4 label/value slots, so TimePlay Balance
// //       // isn't shown on this one screen - it's still tracked and
// //       // visible everywhere else. "Points" wording used here (not
// //       // "Balance") since these are points, not currency.
// //       const totalPoints = (
// //         parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
// //       ).toFixed(2);
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: card.rfidUid,
// //           name,
// //           scTmpId: "6",
// //           scTmpTxtId60: "Main Points",
// //           scTmpTxtId61: `${card.mainBalance}`,
// //           scTmpTxtId62: "Bonus Points",
// //           scTmpTxtId63: `${card.bonusBalance}`,
// //           scTmpTxtId64: "Total Points",
// //           scTmpTxtId65: totalPoints,
// //           scTmpTxtId66: "Total Tickets",
// //           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
// //           ledLightColor: "0,255,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     const isVip = (card as any).Customer?.isVip === true;
// //     const price = effectivePrice(device, isVip);
// //     const available = parseFloat(card.totalBalance);
// //     let authorised = available >= price;
// //     // NEW - hold the price while this play is in flight (swipe -> confirm),
// //     // so a second reader can't authorise against the same money.
// //     let heldByOthers = 0;
// //     if (authorised && price > 0) {
// //       const hold = await reserveHold(
// //         device.tenantId,
// //         body.cardNo,
// //         `${device.deviceId}-${body.requestId}`,
// //         toPaise(price),
// //         toPaise(available),
// //       );
// //       if (!hold.ok) {
// //         authorised = false;
// //         heldByOthers = hold.heldPaise / 100;
// //       }
// //     }
// //     const balanceAfterThisPlay = (available - price).toFixed(2);

// //     if (!authorised) {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "INSUFFICIENT",
// //           scTmpTxtId31: "POINTS",
// //           scTmpTxtId32: `Points: ${(available - heldByOthers).toFixed(2)}`,
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         cardNo: body.cardNo,
// //         name,
// //         authorisedToPlay: 1,
// //         scTmpId: "2",
// //         scTmpTxtId20: "Have fun",
// //         scTmpTxtId21: "Playing",
// //         scTmpTxtId22: isVip
// //           ? `VIP Card Points: ${balanceAfterThisPlay}`
// //           : `Card Points: ${balanceAfterThisPlay}`,
// //         ledLightColor: "0,255,0",
// //         displayTime: 3,
// //       },
// //       device,
// //     );
// //   }

// //   // NEW - wrapper. If the reader's request is sent twice at nearly the same time
// //   // (e.g. it timed out and retried while the first one was still running), both
// //   // pass the referenceExists() check below, and the second one's INSERT is
// //   // rejected by the database's UNIQUE(tenant_id, reference_id) - its whole
// //   // transaction rolls back, so the money is still taken only ONCE, but the
// //   // reader used to get a 500 error. Now that one case is retried once: the
// //   // retry sees the first call's row, skips the deduction, and answers success.
// //   // Any other error is thrown exactly as before.
// //   async confirmPlay(
// //     device: Device,
// //     body: { cardNo: string; requestId: number; gameStatus: string },
// //   ) {
// //     try {
// //       try {
// //         return await this.confirmPlayOnce(device, body);
// //       } catch (err) {
// //         if (!isDuplicateKeyError(err)) throw err;
// //         return await this.confirmPlayOnce(device, body);
// //       }
// //     } finally {
// //       // NEW - the money is deducted (or the play failed): drop the hold.
// //       await releaseHold(
// //         device.tenantId,
// //         body.cardNo,
// //         `${device.deviceId}-${body.requestId}`,
// //       );
// //     }
// //   }

// //   // The original confirmPlay body - UNCHANGED, only renamed.
// //   private async confirmPlayOnce(
// //     device: Device,
// //     body: { cardNo: string; requestId: number; gameStatus: string },
// //   ) {
// //     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       device.tenantId,
// //       referenceId,
// //     );

// //     if (!alreadyProcessed && body.gameStatus === "0") {
// //       const cardRef = await cardRepository.findByRfidForTenant(
// //         device.tenantId,
// //         body.cardNo,
// //       );
// //       if (cardRef) {
// //         await sequelize.transaction(async (transaction: Transaction) => {
// //           const card = await cardRepository.findByIdForUpdate(
// //             device.tenantId,
// //             cardRef.id,
// //             transaction,
// //           );
// //           if (!card) return;

// //           if (card.cardType !== "customer") {
// //             const entitlement =
// //               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
// //                 device.tenantId,
// //                 card.id,
// //                 device.id,
// //                 transaction,
// //               );
// //             if (!entitlement) return;
// //             if (
// //               entitlement.maxPlays != null &&
// //               entitlement.playsUsed >= entitlement.maxPlays
// //             ) {
// //               return;
// //             }
// //             await cardGameEntitlementRepository.incrementPlaysUsed(
// //               entitlement.id,
// //               transaction,
// //             );

// //             await cardRepository.updateForTenant(
// //               device.tenantId,
// //               card.id,
// //               { lastPunchAt: new Date() } as any,
// //               { transaction },
// //             );

// //             await walletTransactionRepository.createWithinTransaction(
// //               device.tenantId,
// //               {
// //                 cardId: card.id,
// //                 locationId: device.locationId,
// //                 cashierId: null,
// //                 type: "deduct",
// //                 amountMain: "0.00",
// //                 amountBonus: "0.00",
// //                 amountTickets: 0,
// //                 discountPct: "0.00",
// //                 finalAmount: "0.00",
// //                 paymentMode: null,
// //                 packageId: null,
// //                 referenceId,
// //                 balanceAfterMain: card.mainBalance,
// //                 balanceAfterBonus: card.bonusBalance,
// //                 balanceAfterTickets: card.ticketBalance,
// //                 cardType: card.cardType,
// //                 deviceId: device.id,
// //               },
// //               transaction,
// //             );

// //             // FIXED (Phase C8) - a non-customer card (master,
// //             // technician, soft_play_exit, party) tapping a soft-play
// //             // device used to get NO timed session at all: this whole
// //             // branch returned before ever reaching the
// //             // SoftPlaySession.create() call further down, which only
// //             // the "customer" path below ever ran. Confirmed directly
// //             // by reading the control flow before this fix - a party
// //             // card's "2 hour soft play" was never actually timed.
// //             //
// //             // Duration genuinely comes from the PARTY now when this
// //             // card was issued for one (card.partyId set) and that
// //             // party specified a soft-play window - exactly what
// //             // "banate time hi bol sakte hain is party ka 2 ghante"
// //             // was asking for. Falls back to the device's own default
// //             // (same `softPlayDurationMinutes ?? 60` every customer
// //             // card already uses) for a master/technician card, or a
// //             // party card whose party didn't set an override.
// //             if (device.deviceType === "soft_play") {
// //               let durationMinutes: number | undefined;
// //               if (card.partyId) {
// //                 const party = await Party.findOne({
// //                   where: { id: card.partyId, tenantId: device.tenantId },
// //                   attributes: ["softPlayMinutes"],
// //                   transaction,
// //                 });
// //                 durationMinutes = party?.softPlayMinutes ?? undefined;
// //               }
// //               // Party time > reader's own setting > BRANCH default > 60.
// //               durationMinutes = resolveSoftPlayMinutes({
// //                 partyMinutes: durationMinutes,
// //                 deviceMinutes: (device.config as Record<string, unknown> | null)
// //                   ?.softPlayDurationMinutes,
// //                 branchMinutes: await loadBranchSoftPlayDefault(
// //                   device.tenantId,
// //                   device.locationId,
// //                   transaction,
// //                 ),
// //               });
// //               await SoftPlaySession.create(
// //                 {
// //                   tenantId: device.tenantId,
// //                   locationId: device.locationId,
// //                   deviceId: device.id,
// //                   cardId: card.id,
// //                   checkedInAt: new Date(),
// //                   durationMinutes: Number(durationMinutes),
// //                 } as any,
// //                 { transaction },
// //               );
// //             }
// //             return;
// //           }

// //           const customerRecord = card.customerId
// //             ? await Customer.findOne({
// //                 where: { id: card.customerId, tenantId: device.tenantId },
// //                 transaction,
// //               })
// //             : null;
// //           const isVip = customerRecord?.isVip === true;
// //           const price = effectivePrice(device, isVip);
// //           // FIXED - never take more than the card holds (balance stops at 0,
// //           // it used to go negative when two plays were authorised together).
// //           const split = splitDeduction(card.mainBalance, card.bonusBalance, price);
// //           const { mainUsed, bonusUsed, newMain, newBonus } = split;
// //           if (split.shortfall > 0) {
// //             logger.warn(
// //               `[reader-shortfall] card ${card.rfidUid} device ${device.deviceId} price ${price} paid ${split.paid} shortfall ${split.shortfall} ref ${referenceId}`,
// //             );
// //           }

// //           await cardRepository.updateForTenant(
// //             device.tenantId,
// //             card.id,
// //             {
// //               mainBalance: newMain,
// //               bonusBalance: newBonus,
// //               lastPunchAt: new Date(),
// //             } as any,
// //             { transaction },
// //           );

// //           await walletTransactionRepository.createWithinTransaction(
// //             device.tenantId,
// //             {
// //               cardId: card.id,
// //               locationId: device.locationId,
// //               cashierId: null,
// //               type: "deduct",
// //               amountMain: mainUsed.toFixed(2),
// //               amountBonus: bonusUsed.toFixed(2),
// //               amountTickets: 0,
// //               discountPct: "0.00",
// //               finalAmount: split.paid.toFixed(2),
// //               paymentMode: null,
// //               packageId: null,
// //               referenceId,
// //               balanceAfterMain: newMain,
// //               balanceAfterBonus: newBonus,
// //               balanceAfterTickets: card.ticketBalance,
// //               cardType: card.cardType,
// //               deviceId: device.id,
// //             },
// //             transaction,
// //           );

// //           if (device.deviceType === "soft_play") {
// //             const durationMinutes = resolveSoftPlayMinutes({
// //               deviceMinutes: (device.config as Record<string, unknown> | null)
// //                 ?.softPlayDurationMinutes,
// //               branchMinutes: await loadBranchSoftPlayDefault(
// //                 device.tenantId,
// //                 device.locationId,
// //                 transaction,
// //               ),
// //             });
// //             await SoftPlaySession.create(
// //               {
// //                 tenantId: device.tenantId,
// //                 locationId: device.locationId,
// //                 deviceId: device.id,
// //                 cardId: card.id,
// //                 checkedInAt: new Date(),
// //                 durationMinutes: Number(durationMinutes),
// //               } as any,
// //               { transaction },
// //             );
// //           }
// //         });
// //       }
// //     }

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         confirmedSucces: 1,
// //       },
// //       device,
// //     );
// //   }

// //   // NEW - wrapper, same idea as confirmPlay above. Re-running the whole function
// //   // once is safe: the DeviceTicketEvent insert already tolerates duplicates,
// //   // deviceStockService.deductForWin() skips a reference it already applied
// //   // ("already_applied"), and the wallet credit is guarded by referenceExists().
// //   async winTickets(
// //     device: Device,
// //     body: {
// //       cardNo: string;
// //       requestId: number;
// //       ticketsWon: number;
// //       ticketType?: number;
// //     },
// //   ) {
// //     try {
// //       return await this.winTicketsOnce(device, body);
// //     } catch (err) {
// //       if (!isDuplicateKeyError(err)) throw err;
// //       return await this.winTicketsOnce(device, body);
// //     }
// //   }

// //   // The original winTickets body - UNCHANGED, only renamed.
// //   private async winTicketsOnce(
// //     device: Device,
// //     body: {
// //       cardNo: string;
// //       requestId: number;
// //       ticketsWon: number;
// //       ticketType?: number;
// //     },
// //   ) {
// //     // NEW - ALWAYS logged first, regardless of whether a card was
// //     // involved at all. See deviceTicketEvent.ts's own comment for the
// //     // full reasoning: per the vendor's own T12A/P08A HTTP API doc
// //     // (section 3.6, "Win Tickets"), a PHYSICAL ticket machine
// //     // (ticketType=1) sends cardNo as empty BY DESIGN - the reward is
// //     // the paper ticket itself, nothing to credit to a wallet at this
// //     // step. Before this table existed, that meant every physical-
// //     // ticket win vanished the instant it arrived: cardRef below would
// //     // be null, the whole crediting block was skipped, and NOTHING was
// //     // ever written anywhere to say it happened - the Game Report's
// //     // per-device ticket columns were silently missing every physical-
// //     // ticket machine's data, every single time. This is now the one
// //     // place that always remembers "this machine dispensed N tickets
// //     // just now", independent of the separate (and unaffected, see
// //     // below) question of whether to also credit a card's wallet.
// //     // Deduplicated by the table's own UNIQUE(device_id, request_id)
// //     // constraint - a retried/duplicate call is a harmless no-op, not
// //     // an error, exactly the same protection
// //     // wallet_transactions.reference_id already gives the E-ticket
// //     // path just below.
// //     try {
// //       await DeviceTicketEvent.create({
// //         tenantId: device.tenantId,
// //         deviceId: device.id,
// //         locationId: device.locationId,
// //         requestId: String(body.requestId),
// //         ticketsWon: body.ticketsWon,
// //         // FIXED (Ver23 vendor doc) - ticketType=2 now means "Gift",
// //         // a real, documented value, not an unexpected one - widened
// //         // from "0 | 1" so this isn't silently mistyped the moment a
// //         // Gift event comes in (the DB column itself is a plain
// //         // TINYINT with no enum constraint, so 2 was always storable;
// //         // this was purely a TypeScript-level undercount of what's
// //         // valid).
// //         ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
// //       });
// //     } catch (err: any) {
// //       if (err?.name !== "SequelizeUniqueConstraintError") {
// //         logger.error(
// //           "[ReaderGateway] WIN_TICKETS: failed to log device ticket event",
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             errorName: err?.name,
// //             errorMessage: err?.message,
// //           },
// //         );
// //       }
// //       // A unique-constraint hit means this exact event was already
// //       // logged (a genuine retry) - silently fine, nothing more to do
// //       // here. Any OTHER error is logged above but deliberately does
// //       // NOT stop the rest of this function - the device still needs
// //       // its normal response below regardless.
// //     }

// //     // NEW (Phase 3) - auto-deduct this device's own loaded ticket/
// //     // gift stock, if any is being tracked for it. Deliberately its
// //     // OWN try/catch, completely separate from the DeviceTicketEvent
// //     // one above - a problem here (a bad DB connection, an unexpected
// //     // data shape, anything) must NEVER stop or alter the response
// //     // sent back to the physical reader. The reader doesn't know or
// //     // care that this feature exists; it should behave identically
// //     // whether this call succeeds, no-ops ("not_tracked" - the normal
// //     // case for most devices), or fails outright.
// //     try {
// //       const deductionResult = await deviceStockService.deductForWin(
// //         device.tenantId,
// //         device.id,
// //         (body.ticketType as 0 | 1 | 2) ?? 1,
// //         body.ticketsWon,
// //         String(body.requestId),
// //       );
// //       if (deductionResult.reason === "ambiguous_multiple_items") {
// //         // Genuinely ambiguous, not a bug - see deviceStock.service.ts's
// //         // own comment on deductForWin. Logged so a manager can
// //         // reconcile this device's stock manually rather than it
// //         // silently drifting out of sync.
// //         logger.warn(
// //           "[ReaderGateway] WIN_TICKETS: device has more than one matching stock item loaded - could not auto-deduct, needs manual reconciliation",
// //           { deviceId: device.deviceId, requestId: body.requestId },
// //         );
// //       } else if (deductionResult.clamped) {
// //         // The device reported winning more than its tracked stock
// //         // actually had - deduction was floored at 0 rather than going
// //         // negative. Logged as a discrepancy to reconcile, not hidden.
// //         logger.warn(
// //           "[ReaderGateway] WIN_TICKETS: device stock ran out mid-deduction (clamped at 0) - reported win exceeded tracked stock",
// //           { deviceId: device.deviceId, requestId: body.requestId },
// //         );
// //       }
// //     } catch (err: any) {
// //       logger.error(
// //         "[ReaderGateway] WIN_TICKETS: device stock auto-deduct failed",
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           errorName: err?.name,
// //           errorMessage: err?.message,
// //         },
// //       );
// //       // Deliberately swallowed - see comment above. The reader's
// //       // response below must go out regardless of this failing.
// //     }

// //     // UNCHANGED below this point - the E-ticket (cardNo present)
// //     // wallet-crediting path, exactly as it worked before. A physical-
// //     // ticket win (cardRef null) still correctly skips this entirely -
// //     // that was never wrong on its own, the only real bug was that
// //     // NOTHING ELSE recorded the event when it did.
// //     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       device.tenantId,
// //       referenceId,
// //     );

// //     const cardRef = body.cardNo
// //       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
// //       : null;

// //     if (!alreadyProcessed && cardRef) {
// //       await sequelize.transaction(async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           device.tenantId,
// //           cardRef.id,
// //           transaction,
// //         );
// //         if (!card) return;

// //         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

// //         await cardRepository.updateForTenant(
// //           device.tenantId,
// //           card.id,
// //           { ticketBalance: newTicketBalance } as any,
// //           { transaction },
// //         );

// //         await walletTransactionRepository.createWithinTransaction(
// //           device.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: device.locationId,
// //             cashierId: null,
// //             type: "ticket_credit",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: body.ticketsWon,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId,
// //             balanceAfterMain: card.mainBalance,
// //             balanceAfterBonus: card.bonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //             deviceId: device.id,
// //             // FIXED (Ver23 vendor doc) - same widening as the
// //             // DeviceTicketEvent write above. In practice this branch
// //             // only ever runs for an E-ticket win (ticketType=0) since
// //             // ticketType=1/2 means cardNo arrives empty and cardRef
// //             // is null above, so this WalletTransaction never gets
// //             // created for those - but the type itself should still
// //             // reflect every value the device can legitimately send.
// //             ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
// //           },
// //           transaction,
// //         );
// //       });
// //     }

// //     const cardForResponse = body.cardNo
// //       ? await cardRepository.findByRfidForTenantWithCustomer(
// //           device.tenantId,
// //           body.cardNo,
// //         )
// //       : null;

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         cardNo: body.cardNo,
// //         name: resolveCardName(cardForResponse),
// //         scTmpId: "4",
// //         scTmpTxtId40: "You Won",
// //         scTmpTxtId41: `${body.ticketsWon} Tickets`,
// //         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
// //         displayTime: 5,
// //       },
// //       device,
// //     );
// //   }

// //   async saveTicket(
// //     device: Device,
// //     body: { comment?: string; value: number; cardNo: string },
// //   ) {
// //     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
// //     const cardRef = await cardRepository.findByRfidForTenant(
// //       device.tenantId,
// //       body.cardNo,
// //     );
// //     let newTicketBalance = cardRef?.ticketBalance ?? 0;

// //     if (cardRef) {
// //       await sequelize.transaction(async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           device.tenantId,
// //           cardRef.id,
// //           transaction,
// //         );
// //         if (!card) return;

// //         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

// //         await cardRepository.updateForTenant(
// //           device.tenantId,
// //           card.id,
// //           { ticketBalance: newTicketBalance } as any,
// //           { transaction },
// //         );

// //         await walletTransactionRepository.createWithinTransaction(
// //           device.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: device.locationId,
// //             cashierId: null,
// //             type: "ticket_deposit",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: body.value,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId,
// //             balanceAfterMain: card.mainBalance,
// //             balanceAfterBonus: card.bonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //             deviceId: device.id,
// //           },
// //           transaction,
// //         );
// //       });
// //     }

// //     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
// //   }

// //   // §3.7 getDeviceTheme. Reads device.theme (populated by the
// //   // admin-side theme upload, not by this call) and reformats it into
// //   // the vendor's exact response shape. Also tells the reader whether
// //   // a firmware update is pending by comparing the version it reports
// //   // (ModuleVer) to whichever firmware row is currently marked
// //   // isCurrent.
// //   async getDeviceTheme(
// //     device: Device,
// //     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
// //   ) {
// //     const theme = (device.theme as Record<string, any>) ?? {};

// //     const currentFirmware = await DeviceFirmwareVersion.findOne({
// //       where: { isCurrent: true },
// //     });
// //     // FIXED - confirmed directly from a real device log that THIS
// //     // hardware never sends ModuleVer/ReaderVer here at all - it
// //     // reports its version in DEV_INFO's request instead (as
// //     // `softVersion`), which getDeviceInfo() now saves onto
// //     // device.reportedFirmwareVersion. Falling back to that saved
// //     // value means the update-check below still works for this
// //     // device's protocol variant, using whatever DEV_INFO most
// //     // recently recorded, instead of requiring every single
// //     // getDeviceTheme call to carry its own fresh copy.
// //     const deviceVersion =
// //       body.ModuleVer ?? body.ReaderVer ?? device.reportedFirmwareVersion;

// //     // Persists exactly what THIS physical device reports every time
// //     // it calls in - the only place in the system that learns the
// //     // reader's own live version (for hardware models that DO send it
// //     // here - see the DEV_INFO path above for the other kind).
// //     if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
// //       await device.update({
// //         reportedFirmwareVersion: deviceVersion,
// //         reportedFirmwareAt: new Date(),
// //       } as any);
// //       // NEW - this write happens INSIDE the reader-gateway's own hot
// //       // path (the device reporting its own firmware version), not
// //       // from the admin dashboard - so verifyDeviceSign.middleware.ts's
// //       // cached copy is now one write out of date too. Invalidate it
// //       // so the very next request for this device re-reads the fresh
// //       // row instead of waiting up to 2 minutes.
// //       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //     }

// //     // FIXED - compared the raw strings directly before ("Ver1.005a"
// //     // vs "1008"), which can NEVER match even for the exact same
// //     // firmware, let alone a genuinely different one - so this would
// //     // have flagged an update on literally every single call,
// //     // regardless of whether one was actually needed. Normalized on
// //     // both sides now (see normalizeVersion above) - "Ver1.005a" and
// //     // an uploaded "1005" correctly compare as the SAME version, and
// //     // only a genuine difference (e.g. against an uploaded "1008")
// //     // flags the update.
// //     const updateFirmware =
// //       currentFirmware &&
// //       deviceVersion &&
// //       normalizeVersion(deviceVersion) !==
// //         normalizeVersion(currentFirmware.version)
// //         ? 1
// //         : 0;

// //     const result: Record<string, unknown> = {
// //       soundTicket: theme.soundTicket ?? 1,
// //       soundCoin: theme.soundCoin ?? 1,
// //       idleAdState: theme.idleAdState ?? 0,
// //       idleAdInterval: theme.idleAdInterval ?? 3,
// //     };
// //     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
// //     if (theme.backImg || theme.frontColor) {
// //       result.back = {
// //         ...(theme.backImg ? { backImg: theme.backImg } : {}),
// //         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
// //       };
// //     }
// //     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
// //       result.imageList = theme.imageList
// //         .slice(0, 3)
// //         .map((img: any) => ({ path: img.path }));
// //     }
// //     if (updateFirmware) result.updateFirmware = 1;

// //     return wrap(result, device);
// //   }

// //   // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
// //   // stored value in device_theme_assets.cloudinaryUrl is now our own
// //   // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
// //   // that, not a raw S3 key), so this fetch() still works exactly as
// //   // before, just pointed at our own proxy instead of Cloudinary's
// //   // CDN. Not switched to a direct S3 SDK call - images are tiny
// //   // (under 100KB) so the extra proxy-hop costs nothing meaningful.
// //   // async downloadImg(params: {
// //   //   name: string;
// //   //   type: number;
// //   // }): Promise<{ buffer: Buffer; contentType: string } | null> {
// //   //   const asset = await DeviceThemeAsset.findOne({
// //   //     where: { filename: params.name },
// //   //   });
// //   //   if (!asset) return null;

// //   //   const res = await fetch(asset.cloudinaryUrl);
// //   //   if (!res.ok) return null;
// //   //   const arrayBuffer = await res.arrayBuffer();
// //   //   return {
// //   //     buffer: Buffer.from(arrayBuffer),
// //   //     contentType: res.headers.get("content-type") ?? "image/png",
// //   //   };
// //   // }
// //   // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
// //   // sends (it was previously ignored, so the full file was always
// //   // returned regardless of what chunk the device asked for). Still
// //   // fetches the whole asset once (images are tiny, <100KB, so this
// //   // costs nothing), then slices the buffer to the requested range and
// //   // reports totalSize separately so the controller can build a
// //   // correct Content-Range / X-File-Size for just that chunk.
// //   // async downloadImg(params: {
// //   //   name: string;
// //   //   type: number;
// //   //   offset: number;
// //   //   len: number;
// //   // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
// //   //   const asset = await DeviceThemeAsset.findOne({
// //   //     where: { filename: params.name },
// //   //   });
// //   //   if (!asset) return null;

// //   //   const res = await fetch(asset.cloudinaryUrl);
// //   //   if (!res.ok) return null;

// //   //   const fullBuffer = Buffer.from(await res.arrayBuffer());
// //   //   const totalSize = fullBuffer.length;

// //   //   const offset = params.offset > 0 ? params.offset : 0;
// //   //   const len = params.len > 0 ? params.len : totalSize - offset;
// //   //   const end = Math.min(offset + len, totalSize);

// //   //   return {
// //   //     buffer: fullBuffer.subarray(offset, end),
// //   //     contentType: res.headers.get("content-type") ?? "image/png",
// //   //     totalSize,
// //   //   };
// //   // }
// //   async downloadImg(params: {
// //     name: string;
// //     type: number;
// //     offset: number;
// //     len: number;
// //   }): Promise<{
// //     buffer: Buffer;
// //     contentType: string;
// //     totalSize: number;
// //   } | null> {
// //     const asset = await DeviceThemeAsset.findOne({
// //       where: { filename: params.name },
// //     });

// //     if (!asset) {
// //       return null;
// //     }

// //     // Reader sends offset + len for segmented image download.
// //     const offset = Number(params.offset);
// //     const len = Number(params.len);

// //     // Validate request values.
// //     if (
// //       !Number.isFinite(offset) ||
// //       !Number.isFinite(len) ||
// //       offset < 0 ||
// //       len <= 0
// //     ) {
// //       return null;
// //     }

// //     // Fetch the stored image.
// //     const response = await fetch(asset.cloudinaryUrl);

// //     if (!response.ok) {
// //       return null;
// //     }

// //     const fullBuffer = Buffer.from(await response.arrayBuffer());

// //     const totalSize = fullBuffer.length;

// //     // Requested offset is outside the file.
// //     if (offset >= totalSize) {
// //       return null;
// //     }

// //     const end = Math.min(offset + len, totalSize);

// //     const chunk = fullBuffer.subarray(offset, end);

// //     return {
// //       buffer: chunk,
// //       contentType: response.headers.get("content-type") ?? "image/png",
// //       totalSize,
// //     };
// //   }
// //   // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
// //   // SDK's GetObjectCommand, with Range passed straight through for
// //   // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
// //   // deviceFirmware.service.ts), not a fetchable URL like it did under
// //   // Cloudinary, so a plain fetch() would no longer work here.
// //   async getUpdateFile(params: {
// //     deviceId: string;
// //     currver: string;
// //     offset: number;
// //     len: number;
// //   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
// //     const firmware = await DeviceFirmwareVersion.findOne({
// //       where: { isCurrent: true },
// //     });
// //     if (!firmware) {
// //       logger.warn(`[ReaderGateway] getUpdateFile: no firmware marked current`, {
// //         deviceId: params.deviceId,
// //       });
// //       return null;
// //     }

// //     // FIXED - downloadImg (just above this function) already falls
// //     // back to "the rest of the file" when len isn't given
// //     // (`len > 0 ? len : totalSize - offset`) - getUpdateFile never
// //     // had that same fallback. A reader's FIRST call in a chunked
// //     // download is a plausible place for it to send len:0 while it
// //     // discovers the real file size - with the old code that produced
// //     // rangeEnd = offset + 0 - 1 = -1, i.e. a literally malformed
// //     // Range header (`bytes=0--1`). S3-compatible storage rejects a
// //     // header like that outright, which the catch block below used to
// //     // swallow completely silently - turning a real, diagnosable S3
// //     // error into an unexplained 404 the reader's firmware could only
// //     // ever report as a generic "download failed", with nothing in
// //     // this server's own logs to say why.
// //     const len =
// //       params.len > 0 ? params.len : firmware.fileSizeBytes - params.offset;
// //     const rangeEnd = params.offset + len - 1;

// //     if (len <= 0 || params.offset < 0 || rangeEnd >= firmware.fileSizeBytes) {
// //       logger.warn(`[ReaderGateway] getUpdateFile: invalid range requested`, {
// //         deviceId: params.deviceId,
// //         offset: params.offset,
// //         requestedLen: params.len,
// //         resolvedLen: len,
// //         fileSizeBytes: firmware.fileSizeBytes,
// //       });
// //       return null;
// //     }

// //     try {
// //       const result = await s3Client.send(
// //         new GetObjectCommand({
// //           Bucket: S3_BUCKET,
// //           Key: firmware.fileUrl, // holds the S3 key, not a URL
// //           Range: `bytes=${params.offset}-${rangeEnd}`,
// //         }),
// //       );
// //       const stream = result.Body as any;
// //       const chunks: Buffer[] = [];
// //       for await (const chunk of stream) chunks.push(chunk);
// //       return {
// //         buffer: Buffer.concat(chunks),
// //         totalSize: firmware.fileSizeBytes,
// //       };
// //     } catch (err: any) {
// //       // FIXED - this used to be `catch { return null; }`, discarding
// //       // the actual S3 error entirely. Whatever the real cause is
// //       // (wrong bucket, object genuinely missing at this key, expired/
// //       // wrong credentials, a permissions issue) is now visible in the
// //       // server's own logs on the very next failed attempt, instead of
// //       // the only evidence being a vague "download failed" on the
// //       // physical device with nothing to go on here.
// //       logger.error(`[ReaderGateway] getUpdateFile: S3 fetch failed`, {
// //         deviceId: params.deviceId,
// //         bucket: S3_BUCKET,
// //         key: firmware.fileUrl,
// //         range: `bytes=${params.offset}-${rangeEnd}`,
// //         errorName: err?.name,
// //         errorMessage: err?.message,
// //       });
// //       return null;
// //     }
// //   }
// // }

// // export default new ReaderGatewayService();

// // // src/services/readerGateway.service.ts
// // import { Op, Transaction } from "sequelize";
// // import redis from "../config/redis";
// // import sequelize from "../db/models/sequelize";
// // import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// // import { markReaderRebooted } from "../utils/readerPresence.util";
// // import SoftPlaySession from "../db/models/softPlaySession";
// // import Customer from "../db/models/customer";
// // import Party from "../db/models/party";
// // import {
// //   loadBranchSoftPlayDefault,
// //   resolveSoftPlayMinutes,
// // } from "../utils/softPlayDuration.util";
// // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// // import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// // import logger from "../config/logger.config";
// // import cardRepository from "../repositories/card.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import { signResponseResult } from "../utils/helpers/sign.helper";
// // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // import { GetObjectCommand } from "@aws-sdk/client-s3";
// // import s3Client, { S3_BUCKET } from "../config/s3.config";
// // // NEW (Phase 3, per-device ticket/gift stock) - winTickets() below
// // // calls this to auto-deduct the device's own loaded stock whenever a
// // // customer wins tickets/a gift from it.
// // import deviceStockService from "./devicestock.service";

// // const DEFAULT_DEVICE_CONFIG = {
// //   scErrorTxtId0: "OUT OF",
// //   scErrorTxtId1: "ORDER",
// //   disableState: 0,
// //   inputPolarity: 1,
// //   inputPulseWidth: 50,
// //   inputSpeed: 4,
// //   outputPolarity: 1,
// //   ouputPulseWidth: 40,
// //   outputSpeed: 4,
// //   toLastUser: 1,
// //   hopperTimeout: 40,
// //   rfidTapDelay: 5000,
// //   maximumPoints: 10000,
// // };

// // const GAME_CARD_DISPLAY: Record<
// //   "master" | "technician" | "soft_play_exit" | "party",
// //   { label: string; sub: string; color: string }
// // > = {
// //   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
// //   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
// //   soft_play_exit: {
// //     label: "GATE ACCESS",
// //     sub: "Have a great time",
// //     color: "0,255,255",
// //   },
// //   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// // };

// // // NEW - true when MySQL rejected an insert because the same row already exists
// // // (here: wallet_transactions UNIQUE(tenant_id, reference_id)). Used only by the
// // // confirmPlay / winTickets retry wrappers below.
// // function isDuplicateKeyError(err: any): boolean {
// //   return (
// //     err?.name === "SequelizeUniqueConstraintError" ||
// //     err?.parent?.code === "ER_DUP_ENTRY" ||
// //     err?.original?.code === "ER_DUP_ENTRY" ||
// //     err?.parent?.errno === 1062
// //   );
// // }

// // function wrap(result: Record<string, unknown>, device: Device) {
// //   const timestamp = Date.now();
// //   return {
// //     return_code: 0,
// //     return_msg: "",
// //     result,
// //     timestamp,
// //     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
// //   };
// // }

// // // FIXED (Phase C7) - a party card has no Customer at all
// // // (customerId is always null for a non-"customer" cardType), so this
// // // always returned undefined for one, and the device's own screen
// // // showed nothing but a generic "PARTY CARD" label - the same text
// // // for every single party, with no way to tell whose. Falls back to
// // // the card's own partyLabel now - the short name the manager typed
// // // in when the party was created (party.service.ts / issueGameCard).
// // function resolveCardName(card: any): string | undefined {
// //   return card?.Customer?.name ?? card?.partyLabel ?? undefined;
// // }

// // // Device screens appear to have a tight character budget per line
// // // (unconfirmed on real hardware - truncating defensively here rather
// // // than risking a cut-off, garbled label). Verify the actual limit on
// // // a real reader and adjust this if there's more room than assumed.
// // const DEVICE_LABEL_MAX_CHARS = 16;
// // function truncateForDevice(label: string): string {
// //   return label.length > DEVICE_LABEL_MAX_CHARS
// //     ? label.slice(0, DEVICE_LABEL_MAX_CHARS)
// //     : label;
// // }

// // function effectivePrice(device: Device, isVip: boolean): number {
// //   if (isVip && device.vipPrice != null) {
// //     return parseFloat(device.vipPrice);
// //   }
// //   return parseFloat(device.price);
// // }

// // // NEW - this hardware's own version string, confirmed directly from
// // // a real device log, looks like "Ver1.005a" - a "Ver" prefix, a dot,
// // // and a trailing revision letter - while a version uploaded through
// // // the admin panel (deviceFirmware.service.ts's uploadNewVersion) is
// // // just typed in as a plain number like "1008". These can never match
// // // with a literal string comparison even when they genuinely mean the
// // // same firmware. Strips everything but digits and dots, then removes
// // // the dots too, so "Ver1.005a" -> "1005" - matching the plain
// // // 4-digit convention confirmed directly from this tenant's own
// // // upload ("1008" for the version they're trying to push, and this
// // // exact device's "Ver1.005a" matching the "1005" they said it's
// // // currently on). Left as a best-effort normalization, not a strict
// // // parser, since no vendor spec for every possible format was
// // // available - safe either way, because a version string that fails
// // // to normalize usefully just won't match the stored one, which only
// // // means "no update flagged" rather than anything worse.
// // function normalizeVersion(raw: string): string {
// //   return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
// // }

// // // NEW (Ver23, 2026-09-29 vendor doc) - DEV_INFO's response now also
// // // reports the device's own configured name back to the reader as
// // // "DeviceName" (the vendor doc's own example: "DeviceName":"Bowling
// // // Alley"). device.name already exists and is always set
// // // (allowNull: false on the model), so this is a pure addition - no
// // // migration, no new column, just one more field in the response.
// // function buildDeviceInfoExtras(device: Device) {
// //   return {
// //     ticketType: device.ticketType ?? 1,
// //     DBPInterval: device.dbpInterval ?? 60,
// //     numberOfPulses: device.numberOfPulses ?? 1,
// //     DeviceName: device.name,
// //   };
// // }

// // class ReaderGatewayService {
// //   getTime() {
// //     return {
// //       return_code: 0,
// //       return_msg: "",
// //       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
// //       timestamp: Date.now(),
// //     };
// //   }

// //   // FIXED - this device's actual hardware (confirmed directly from a
// //   // real log: DEV_INFO's own REQUEST body carries
// //   // `softVersion: "Ver1.005a"") reports its firmware version HERE,
// //   // not in getDeviceTheme's ModuleVer/ReaderVer the way some other
// //   // models apparently do. This value was being read off the request
// //   // and then completely discarded - never written to
// //   // device.reportedFirmwareVersion (which already existed as a
// //   // column, confirmed empty/null for every device that only ever
// //   // calls DEV_INFO) or to device.softVersion (a separate, older
// //   // column with the same intent). Both are populated now, mirroring
// //   // the exact same "only write + invalidate cache if it actually
// //   // changed" pattern getDeviceTheme already used for ModuleVer.
// //   async getDeviceInfo(device: Device, body?: { softVersion?: string }) {
// //     // Ver24: DEV_INFO is the reader's start-up call, so if we had told it to
// //     // reboot (GET_BPARAM reboot:1) this is the proof it actually restarted.
// //     await this.clearDeliveredReboot(device);

// //     const reportedVersion = body?.softVersion;
// //     if (reportedVersion && reportedVersion !== device.reportedFirmwareVersion) {
// //       await device.update({
// //         reportedFirmwareVersion: reportedVersion,
// //         reportedFirmwareAt: new Date(),
// //         softVersion: reportedVersion,
// //       } as any);
// //       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //     }

// //     return wrap(
// //       {
// //         ...DEFAULT_DEVICE_CONFIG,
// //         ...((device.config as Record<string, unknown>) ?? {}),
// //         ...buildDeviceInfoExtras(device),
// //         disableState: device.status === "active" ? 0 : 1,
// //       },
// //       device,
// //     );
// //   }

// //   // Ver24 (GET_BPARAM adds "reboot"): every response now carries reboot 0/1.
// //   // The flag is read FRESH from MySQL (not from the 2-minute cached device
// //   // row) so an admin's click reaches the reader on its very next poll.
// //   async getBusinessParams(device: Device) {
// //     const reboot = await this.pendingRebootFlag(device);
// //     return this.buildBusinessParams(device, { reboot });
// //   }

// //   private async pendingRebootFlag(device: Device): Promise<0 | 1> {
// //     try {
// //       const row = await Device.findOne({
// //         where: { id: device.id },
// //         attributes: ["id", "rebootRequestedAt"],
// //       });
// //       const at = row?.rebootRequestedAt
// //         ? new Date(row.rebootRequestedAt).getTime()
// //         : null;
// //       if (!at || Date.now() - at > REBOOT_REQUEST_TTL_MS) return 0;

// //       // Stamp "delivered" only the first time; keep answering reboot:1 on
// //       // later polls until DEV_INFO proves the restart (a lost response must
// //       // not lose the reboot).
// //       await Device.update({ rebootSentAt: new Date() } as any, {
// //         where: { id: device.id, rebootSentAt: null } as any,
// //       });
// //       logger.warn(
// //         `[reader] telling device ${device.deviceId} to reboot (GET_BPARAM reboot:1)`,
// //       );
// //       return 1;
// //     } catch (err) {
// //       // Never let a reboot-flag problem break the reader's home screen.
// //       logger.error(
// //         `[reader] reboot flag lookup failed for ${device.deviceId}: ${(err as Error).message}`,
// //       );
// //       return 0;
// //     }
// //   }

// //   private async clearDeliveredReboot(device: Device) {
// //     try {
// //       const [n] = await Device.update(
// //         { rebootRequestedAt: null, rebootSentAt: null } as any,
// //         { where: { id: device.id, rebootSentAt: { [Op.ne]: null } } as any },
// //       );
// //       if (n > 0) {
// //         // The reader just restarted (its start-up DEV_INFO arrived): remember
// //         // when, so the Devices screen can say "Restarted 2m ago".
// //         markReaderRebooted(device.deviceId);
// //         await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //       }
// //     } catch (err) {
// //       logger.error(
// //         `[reader] clearing reboot flag failed for ${device.deviceId}: ${(err as Error).message}`,
// //       );
// //     }
// //   }

// //   private buildBusinessParams(device: Device, extra: { reboot: 0 | 1 }) {
// //     if (device.balanceCheckDevice === 1) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 1,
// //           scTmpId: "5",
// //           scTmpTxtId50: "Check your",
// //           scTmpTxtId51: "balance here",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 2) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 2,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Insert Tickets",
// //           scTmpTxtId01: "to Save",
// //           scTmpTxtId02: "",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 3) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 3,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Tap Your",
// //           scTmpTxtId01: "Card to Play",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.vipPrice != null) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 0,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Tap Your",
// //           scTmpTxtId01: "Card to Play",
// //           scTmpTxtId02: `Price:${device.price}`,
// //           scTmpTxtId03: `VIP:${device.vipPrice}`,
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     return wrap(
// //       {
// //         balanceCheckDevice: 0,
// //         scTmpId: "0",
// //         scTmpTxtId00: "Tap Your",
// //         scTmpTxtId01: "Card to Play",
// //         scTmpTxtId02: `Price: ${device.price}`,
// //         scTmpTxtId03: "",
// //         ledLightColor: "0,0,0",
// //         ...extra,
// //       },
// //       device,
// //     );
// //   }

// //   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
// //     const card = await cardRepository.findByRfidForTenantWithCustomer(
// //       device.tenantId,
// //       body.cardNo,
// //     );

// //     if (!card) {
// //       return wrap(
// //         {
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD NOT",
// //           scTmpTxtId31: "FOUND",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     if (card.status === "blocked") {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name: resolveCardName(card),
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD",
// //           scTmpTxtId31: "BLOCKED",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     if (card.status !== "active") {
// //       return wrap(
// //         {
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD NOT",
// //           scTmpTxtId31: "FOUND",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     const name = resolveCardName(card);

// //     if (card.cardType !== "customer") {
// //       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "CARD",
// //             scTmpTxtId31: "EXPIRED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       const entitlement =
// //         await cardGameEntitlementRepository.findActiveForCardAndDevice(
// //           device.tenantId,
// //           card.id,
// //           device.id,
// //         );

// //       if (!entitlement) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "NOT",
// //             scTmpTxtId31: "AUTHORISED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       if (
// //         entitlement.maxPlays != null &&
// //         entitlement.playsUsed >= entitlement.maxPlays
// //       ) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "LIMIT",
// //             scTmpTxtId31: "REACHED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       const display =
// //         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
// //       const playsRemaining =
// //         entitlement.maxPlays != null
// //           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
// //           : "Unlimited plays";

// //       // FIXED (Phase C7) - scTmpTxtId21 used to always be
// //       // display.sub ("Have fun Playing"), identical for every party
// //       // regardless of whose it was. A party card with a label now
// //       // shows that label here instead - "PARTY CARD" (scTmpTxtId20)
// //       // stays as the type indicator, this line becomes "whose".
// //       // Every other cardType (master/technician/soft_play_exit) is
// //       // completely unaffected - partyLabel is only ever set on a
// //       // "party" card in the first place.
// //       const subLine =
// //         card.cardType === "party" && card.partyLabel
// //           ? truncateForDevice(card.partyLabel)
// //           : display.sub;

// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name,
// //           authorisedToPlay: 1,
// //           scTmpId: "2",
// //           scTmpTxtId20: display.label,
// //           scTmpTxtId21: subLine,
// //           scTmpTxtId22: playsRemaining,
// //           ledLightColor: display.color,
// //           displayTime: 3,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 1) {
// //       // Template 6 only has 4 label/value slots, so TimePlay Balance
// //       // isn't shown on this one screen - it's still tracked and
// //       // visible everywhere else. "Points" wording used here (not
// //       // "Balance") since these are points, not currency.
// //       const totalPoints = (
// //         parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
// //       ).toFixed(2);
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: card.rfidUid,
// //           name,
// //           scTmpId: "6",
// //           scTmpTxtId60: "Main Points",
// //           scTmpTxtId61: `${card.mainBalance}`,
// //           scTmpTxtId62: "Bonus Points",
// //           scTmpTxtId63: `${card.bonusBalance}`,
// //           scTmpTxtId64: "Total Points",
// //           scTmpTxtId65: totalPoints,
// //           scTmpTxtId66: "Total Tickets",
// //           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
// //           ledLightColor: "0,255,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     const isVip = (card as any).Customer?.isVip === true;
// //     const price = effectivePrice(device, isVip);
// //     const available = parseFloat(card.totalBalance);
// //     const authorised = available >= price;
// //     const balanceAfterThisPlay = (available - price).toFixed(2);

// //     if (!authorised) {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "INSUFFICIENT",
// //           scTmpTxtId31: "POINTS",
// //           scTmpTxtId32: `Points: ${available}`,
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         cardNo: body.cardNo,
// //         name,
// //         authorisedToPlay: 1,
// //         scTmpId: "2",
// //         scTmpTxtId20: "Have fun",
// //         scTmpTxtId21: "Playing",
// //         scTmpTxtId22: isVip
// //           ? `VIP Card Points: ${balanceAfterThisPlay}`
// //           : `Card Points: ${balanceAfterThisPlay}`,
// //         ledLightColor: "0,255,0",
// //         displayTime: 3,
// //       },
// //       device,
// //     );
// //   }

// //   // NEW - wrapper. If the reader's request is sent twice at nearly the same time
// //   // (e.g. it timed out and retried while the first one was still running), both
// //   // pass the referenceExists() check below, and the second one's INSERT is
// //   // rejected by the database's UNIQUE(tenant_id, reference_id) - its whole
// //   // transaction rolls back, so the money is still taken only ONCE, but the
// //   // reader used to get a 500 error. Now that one case is retried once: the
// //   // retry sees the first call's row, skips the deduction, and answers success.
// //   // Any other error is thrown exactly as before.
// //   async confirmPlay(
// //     device: Device,
// //     body: { cardNo: string; requestId: number; gameStatus: string },
// //   ) {
// //     try {
// //       return await this.confirmPlayOnce(device, body);
// //     } catch (err) {
// //       if (!isDuplicateKeyError(err)) throw err;
// //       return await this.confirmPlayOnce(device, body);
// //     }
// //   }

// //   // The original confirmPlay body - UNCHANGED, only renamed.
// //   private async confirmPlayOnce(
// //     device: Device,
// //     body: { cardNo: string; requestId: number; gameStatus: string },
// //   ) {
// //     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       device.tenantId,
// //       referenceId,
// //     );

// //     if (!alreadyProcessed && body.gameStatus === "0") {
// //       const cardRef = await cardRepository.findByRfidForTenant(
// //         device.tenantId,
// //         body.cardNo,
// //       );
// //       if (cardRef) {
// //         await sequelize.transaction(async (transaction: Transaction) => {
// //           const card = await cardRepository.findByIdForUpdate(
// //             device.tenantId,
// //             cardRef.id,
// //             transaction,
// //           );
// //           if (!card) return;

// //           if (card.cardType !== "customer") {
// //             const entitlement =
// //               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
// //                 device.tenantId,
// //                 card.id,
// //                 device.id,
// //                 transaction,
// //               );
// //             if (!entitlement) return;
// //             if (
// //               entitlement.maxPlays != null &&
// //               entitlement.playsUsed >= entitlement.maxPlays
// //             ) {
// //               return;
// //             }
// //             await cardGameEntitlementRepository.incrementPlaysUsed(
// //               entitlement.id,
// //               transaction,
// //             );

// //             await cardRepository.updateForTenant(
// //               device.tenantId,
// //               card.id,
// //               { lastPunchAt: new Date() } as any,
// //               { transaction },
// //             );

// //             await walletTransactionRepository.createWithinTransaction(
// //               device.tenantId,
// //               {
// //                 cardId: card.id,
// //                 locationId: device.locationId,
// //                 cashierId: null,
// //                 type: "deduct",
// //                 amountMain: "0.00",
// //                 amountBonus: "0.00",
// //                 amountTickets: 0,
// //                 discountPct: "0.00",
// //                 finalAmount: "0.00",
// //                 paymentMode: null,
// //                 packageId: null,
// //                 referenceId,
// //                 balanceAfterMain: card.mainBalance,
// //                 balanceAfterBonus: card.bonusBalance,
// //                 balanceAfterTickets: card.ticketBalance,
// //                 cardType: card.cardType,
// //                 deviceId: device.id,
// //               },
// //               transaction,
// //             );

// //             // FIXED (Phase C8) - a non-customer card (master,
// //             // technician, soft_play_exit, party) tapping a soft-play
// //             // device used to get NO timed session at all: this whole
// //             // branch returned before ever reaching the
// //             // SoftPlaySession.create() call further down, which only
// //             // the "customer" path below ever ran. Confirmed directly
// //             // by reading the control flow before this fix - a party
// //             // card's "2 hour soft play" was never actually timed.
// //             //
// //             // Duration genuinely comes from the PARTY now when this
// //             // card was issued for one (card.partyId set) and that
// //             // party specified a soft-play window - exactly what
// //             // "banate time hi bol sakte hain is party ka 2 ghante"
// //             // was asking for. Falls back to the device's own default
// //             // (same `softPlayDurationMinutes ?? 60` every customer
// //             // card already uses) for a master/technician card, or a
// //             // party card whose party didn't set an override.
// //             if (device.deviceType === "soft_play") {
// //               let durationMinutes: number | undefined;
// //               if (card.partyId) {
// //                 const party = await Party.findOne({
// //                   where: { id: card.partyId, tenantId: device.tenantId },
// //                   attributes: ["softPlayMinutes"],
// //                   transaction,
// //                 });
// //                 durationMinutes = party?.softPlayMinutes ?? undefined;
// //               }
// //               // Party time > reader's own setting > BRANCH default > 60.
// //               durationMinutes = resolveSoftPlayMinutes({
// //                 partyMinutes: durationMinutes,
// //                 deviceMinutes: (device.config as Record<string, unknown> | null)
// //                   ?.softPlayDurationMinutes,
// //                 branchMinutes: await loadBranchSoftPlayDefault(
// //                   device.tenantId,
// //                   device.locationId,
// //                   transaction,
// //                 ),
// //               });
// //               await SoftPlaySession.create(
// //                 {
// //                   tenantId: device.tenantId,
// //                   locationId: device.locationId,
// //                   deviceId: device.id,
// //                   cardId: card.id,
// //                   checkedInAt: new Date(),
// //                   durationMinutes: Number(durationMinutes),
// //                 } as any,
// //                 { transaction },
// //               );
// //             }
// //             return;
// //           }

// //           const customerRecord = card.customerId
// //             ? await Customer.findOne({
// //                 where: { id: card.customerId, tenantId: device.tenantId },
// //                 transaction,
// //               })
// //             : null;
// //           const isVip = customerRecord?.isVip === true;
// //           const price = effectivePrice(device, isVip);
// //           const currentMain = parseFloat(card.mainBalance);
// //           const currentBonus = parseFloat(card.bonusBalance);
// //           const mainUsed = Math.min(currentMain, price);
// //           const bonusUsed = price - mainUsed;
// //           const newMain = (currentMain - mainUsed).toFixed(2);
// //           const newBonus = (currentBonus - bonusUsed).toFixed(2);

// //           await cardRepository.updateForTenant(
// //             device.tenantId,
// //             card.id,
// //             {
// //               mainBalance: newMain,
// //               bonusBalance: newBonus,
// //               lastPunchAt: new Date(),
// //             } as any,
// //             { transaction },
// //           );

// //           await walletTransactionRepository.createWithinTransaction(
// //             device.tenantId,
// //             {
// //               cardId: card.id,
// //               locationId: device.locationId,
// //               cashierId: null,
// //               type: "deduct",
// //               amountMain: mainUsed.toFixed(2),
// //               amountBonus: bonusUsed.toFixed(2),
// //               amountTickets: 0,
// //               discountPct: "0.00",
// //               finalAmount: price.toFixed(2),
// //               paymentMode: null,
// //               packageId: null,
// //               referenceId,
// //               balanceAfterMain: newMain,
// //               balanceAfterBonus: newBonus,
// //               balanceAfterTickets: card.ticketBalance,
// //               cardType: card.cardType,
// //               deviceId: device.id,
// //             },
// //             transaction,
// //           );

// //           if (device.deviceType === "soft_play") {
// //             const durationMinutes = resolveSoftPlayMinutes({
// //               deviceMinutes: (device.config as Record<string, unknown> | null)
// //                 ?.softPlayDurationMinutes,
// //               branchMinutes: await loadBranchSoftPlayDefault(
// //                 device.tenantId,
// //                 device.locationId,
// //                 transaction,
// //               ),
// //             });
// //             await SoftPlaySession.create(
// //               {
// //                 tenantId: device.tenantId,
// //                 locationId: device.locationId,
// //                 deviceId: device.id,
// //                 cardId: card.id,
// //                 checkedInAt: new Date(),
// //                 durationMinutes: Number(durationMinutes),
// //               } as any,
// //               { transaction },
// //             );
// //           }
// //         });
// //       }
// //     }

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         confirmedSucces: 1,
// //       },
// //       device,
// //     );
// //   }

// //   // NEW - wrapper, same idea as confirmPlay above. Re-running the whole function
// //   // once is safe: the DeviceTicketEvent insert already tolerates duplicates,
// //   // deviceStockService.deductForWin() skips a reference it already applied
// //   // ("already_applied"), and the wallet credit is guarded by referenceExists().
// //   async winTickets(
// //     device: Device,
// //     body: {
// //       cardNo: string;
// //       requestId: number;
// //       ticketsWon: number;
// //       ticketType?: number;
// //     },
// //   ) {
// //     try {
// //       return await this.winTicketsOnce(device, body);
// //     } catch (err) {
// //       if (!isDuplicateKeyError(err)) throw err;
// //       return await this.winTicketsOnce(device, body);
// //     }
// //   }

// //   // The original winTickets body - UNCHANGED, only renamed.
// //   private async winTicketsOnce(
// //     device: Device,
// //     body: {
// //       cardNo: string;
// //       requestId: number;
// //       ticketsWon: number;
// //       ticketType?: number;
// //     },
// //   ) {
// //     // NEW - ALWAYS logged first, regardless of whether a card was
// //     // involved at all. See deviceTicketEvent.ts's own comment for the
// //     // full reasoning: per the vendor's own T12A/P08A HTTP API doc
// //     // (section 3.6, "Win Tickets"), a PHYSICAL ticket machine
// //     // (ticketType=1) sends cardNo as empty BY DESIGN - the reward is
// //     // the paper ticket itself, nothing to credit to a wallet at this
// //     // step. Before this table existed, that meant every physical-
// //     // ticket win vanished the instant it arrived: cardRef below would
// //     // be null, the whole crediting block was skipped, and NOTHING was
// //     // ever written anywhere to say it happened - the Game Report's
// //     // per-device ticket columns were silently missing every physical-
// //     // ticket machine's data, every single time. This is now the one
// //     // place that always remembers "this machine dispensed N tickets
// //     // just now", independent of the separate (and unaffected, see
// //     // below) question of whether to also credit a card's wallet.
// //     // Deduplicated by the table's own UNIQUE(device_id, request_id)
// //     // constraint - a retried/duplicate call is a harmless no-op, not
// //     // an error, exactly the same protection
// //     // wallet_transactions.reference_id already gives the E-ticket
// //     // path just below.
// //     try {
// //       await DeviceTicketEvent.create({
// //         tenantId: device.tenantId,
// //         deviceId: device.id,
// //         locationId: device.locationId,
// //         requestId: String(body.requestId),
// //         ticketsWon: body.ticketsWon,
// //         // FIXED (Ver23 vendor doc) - ticketType=2 now means "Gift",
// //         // a real, documented value, not an unexpected one - widened
// //         // from "0 | 1" so this isn't silently mistyped the moment a
// //         // Gift event comes in (the DB column itself is a plain
// //         // TINYINT with no enum constraint, so 2 was always storable;
// //         // this was purely a TypeScript-level undercount of what's
// //         // valid).
// //         ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
// //       });
// //     } catch (err: any) {
// //       if (err?.name !== "SequelizeUniqueConstraintError") {
// //         logger.error(
// //           "[ReaderGateway] WIN_TICKETS: failed to log device ticket event",
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             errorName: err?.name,
// //             errorMessage: err?.message,
// //           },
// //         );
// //       }
// //       // A unique-constraint hit means this exact event was already
// //       // logged (a genuine retry) - silently fine, nothing more to do
// //       // here. Any OTHER error is logged above but deliberately does
// //       // NOT stop the rest of this function - the device still needs
// //       // its normal response below regardless.
// //     }

// //     // NEW (Phase 3) - auto-deduct this device's own loaded ticket/
// //     // gift stock, if any is being tracked for it. Deliberately its
// //     // OWN try/catch, completely separate from the DeviceTicketEvent
// //     // one above - a problem here (a bad DB connection, an unexpected
// //     // data shape, anything) must NEVER stop or alter the response
// //     // sent back to the physical reader. The reader doesn't know or
// //     // care that this feature exists; it should behave identically
// //     // whether this call succeeds, no-ops ("not_tracked" - the normal
// //     // case for most devices), or fails outright.
// //     try {
// //       const deductionResult = await deviceStockService.deductForWin(
// //         device.tenantId,
// //         device.id,
// //         (body.ticketType as 0 | 1 | 2) ?? 1,
// //         body.ticketsWon,
// //         String(body.requestId),
// //       );
// //       if (deductionResult.reason === "ambiguous_multiple_items") {
// //         // Genuinely ambiguous, not a bug - see deviceStock.service.ts's
// //         // own comment on deductForWin. Logged so a manager can
// //         // reconcile this device's stock manually rather than it
// //         // silently drifting out of sync.
// //         logger.warn(
// //           "[ReaderGateway] WIN_TICKETS: device has more than one matching stock item loaded - could not auto-deduct, needs manual reconciliation",
// //           { deviceId: device.deviceId, requestId: body.requestId },
// //         );
// //       } else if (deductionResult.clamped) {
// //         // The device reported winning more than its tracked stock
// //         // actually had - deduction was floored at 0 rather than going
// //         // negative. Logged as a discrepancy to reconcile, not hidden.
// //         logger.warn(
// //           "[ReaderGateway] WIN_TICKETS: device stock ran out mid-deduction (clamped at 0) - reported win exceeded tracked stock",
// //           { deviceId: device.deviceId, requestId: body.requestId },
// //         );
// //       }
// //     } catch (err: any) {
// //       logger.error(
// //         "[ReaderGateway] WIN_TICKETS: device stock auto-deduct failed",
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           errorName: err?.name,
// //           errorMessage: err?.message,
// //         },
// //       );
// //       // Deliberately swallowed - see comment above. The reader's
// //       // response below must go out regardless of this failing.
// //     }

// //     // UNCHANGED below this point - the E-ticket (cardNo present)
// //     // wallet-crediting path, exactly as it worked before. A physical-
// //     // ticket win (cardRef null) still correctly skips this entirely -
// //     // that was never wrong on its own, the only real bug was that
// //     // NOTHING ELSE recorded the event when it did.
// //     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       device.tenantId,
// //       referenceId,
// //     );

// //     const cardRef = body.cardNo
// //       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
// //       : null;

// //     if (!alreadyProcessed && cardRef) {
// //       await sequelize.transaction(async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           device.tenantId,
// //           cardRef.id,
// //           transaction,
// //         );
// //         if (!card) return;

// //         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

// //         await cardRepository.updateForTenant(
// //           device.tenantId,
// //           card.id,
// //           { ticketBalance: newTicketBalance } as any,
// //           { transaction },
// //         );

// //         await walletTransactionRepository.createWithinTransaction(
// //           device.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: device.locationId,
// //             cashierId: null,
// //             type: "ticket_credit",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: body.ticketsWon,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId,
// //             balanceAfterMain: card.mainBalance,
// //             balanceAfterBonus: card.bonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //             deviceId: device.id,
// //             // FIXED (Ver23 vendor doc) - same widening as the
// //             // DeviceTicketEvent write above. In practice this branch
// //             // only ever runs for an E-ticket win (ticketType=0) since
// //             // ticketType=1/2 means cardNo arrives empty and cardRef
// //             // is null above, so this WalletTransaction never gets
// //             // created for those - but the type itself should still
// //             // reflect every value the device can legitimately send.
// //             ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
// //           },
// //           transaction,
// //         );
// //       });
// //     }

// //     const cardForResponse = body.cardNo
// //       ? await cardRepository.findByRfidForTenantWithCustomer(
// //           device.tenantId,
// //           body.cardNo,
// //         )
// //       : null;

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         cardNo: body.cardNo,
// //         name: resolveCardName(cardForResponse),
// //         scTmpId: "4",
// //         scTmpTxtId40: "You Won",
// //         scTmpTxtId41: `${body.ticketsWon} Tickets`,
// //         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
// //         displayTime: 5,
// //       },
// //       device,
// //     );
// //   }

// //   async saveTicket(
// //     device: Device,
// //     body: { comment?: string; value: number; cardNo: string },
// //   ) {
// //     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
// //     const cardRef = await cardRepository.findByRfidForTenant(
// //       device.tenantId,
// //       body.cardNo,
// //     );
// //     let newTicketBalance = cardRef?.ticketBalance ?? 0;

// //     if (cardRef) {
// //       await sequelize.transaction(async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           device.tenantId,
// //           cardRef.id,
// //           transaction,
// //         );
// //         if (!card) return;

// //         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

// //         await cardRepository.updateForTenant(
// //           device.tenantId,
// //           card.id,
// //           { ticketBalance: newTicketBalance } as any,
// //           { transaction },
// //         );

// //         await walletTransactionRepository.createWithinTransaction(
// //           device.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: device.locationId,
// //             cashierId: null,
// //             type: "ticket_deposit",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: body.value,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId,
// //             balanceAfterMain: card.mainBalance,
// //             balanceAfterBonus: card.bonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //             deviceId: device.id,
// //           },
// //           transaction,
// //         );
// //       });
// //     }

// //     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
// //   }

// //   // §3.7 getDeviceTheme. Reads device.theme (populated by the
// //   // admin-side theme upload, not by this call) and reformats it into
// //   // the vendor's exact response shape. Also tells the reader whether
// //   // a firmware update is pending by comparing the version it reports
// //   // (ModuleVer) to whichever firmware row is currently marked
// //   // isCurrent.
// //   async getDeviceTheme(
// //     device: Device,
// //     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
// //   ) {
// //     const theme = (device.theme as Record<string, any>) ?? {};

// //     const currentFirmware = await DeviceFirmwareVersion.findOne({
// //       where: { isCurrent: true },
// //     });
// //     // FIXED - confirmed directly from a real device log that THIS
// //     // hardware never sends ModuleVer/ReaderVer here at all - it
// //     // reports its version in DEV_INFO's request instead (as
// //     // `softVersion`), which getDeviceInfo() now saves onto
// //     // device.reportedFirmwareVersion. Falling back to that saved
// //     // value means the update-check below still works for this
// //     // device's protocol variant, using whatever DEV_INFO most
// //     // recently recorded, instead of requiring every single
// //     // getDeviceTheme call to carry its own fresh copy.
// //     const deviceVersion =
// //       body.ModuleVer ?? body.ReaderVer ?? device.reportedFirmwareVersion;

// //     // Persists exactly what THIS physical device reports every time
// //     // it calls in - the only place in the system that learns the
// //     // reader's own live version (for hardware models that DO send it
// //     // here - see the DEV_INFO path above for the other kind).
// //     if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
// //       await device.update({
// //         reportedFirmwareVersion: deviceVersion,
// //         reportedFirmwareAt: new Date(),
// //       } as any);
// //       // NEW - this write happens INSIDE the reader-gateway's own hot
// //       // path (the device reporting its own firmware version), not
// //       // from the admin dashboard - so verifyDeviceSign.middleware.ts's
// //       // cached copy is now one write out of date too. Invalidate it
// //       // so the very next request for this device re-reads the fresh
// //       // row instead of waiting up to 2 minutes.
// //       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //     }

// //     // FIXED - compared the raw strings directly before ("Ver1.005a"
// //     // vs "1008"), which can NEVER match even for the exact same
// //     // firmware, let alone a genuinely different one - so this would
// //     // have flagged an update on literally every single call,
// //     // regardless of whether one was actually needed. Normalized on
// //     // both sides now (see normalizeVersion above) - "Ver1.005a" and
// //     // an uploaded "1005" correctly compare as the SAME version, and
// //     // only a genuine difference (e.g. against an uploaded "1008")
// //     // flags the update.
// //     const updateFirmware =
// //       currentFirmware &&
// //       deviceVersion &&
// //       normalizeVersion(deviceVersion) !==
// //         normalizeVersion(currentFirmware.version)
// //         ? 1
// //         : 0;

// //     const result: Record<string, unknown> = {
// //       soundTicket: theme.soundTicket ?? 1,
// //       soundCoin: theme.soundCoin ?? 1,
// //       idleAdState: theme.idleAdState ?? 0,
// //       idleAdInterval: theme.idleAdInterval ?? 3,
// //     };
// //     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
// //     if (theme.backImg || theme.frontColor) {
// //       result.back = {
// //         ...(theme.backImg ? { backImg: theme.backImg } : {}),
// //         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
// //       };
// //     }
// //     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
// //       result.imageList = theme.imageList
// //         .slice(0, 3)
// //         .map((img: any) => ({ path: img.path }));
// //     }
// //     if (updateFirmware) result.updateFirmware = 1;

// //     return wrap(result, device);
// //   }

// //   // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
// //   // stored value in device_theme_assets.cloudinaryUrl is now our own
// //   // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
// //   // that, not a raw S3 key), so this fetch() still works exactly as
// //   // before, just pointed at our own proxy instead of Cloudinary's
// //   // CDN. Not switched to a direct S3 SDK call - images are tiny
// //   // (under 100KB) so the extra proxy-hop costs nothing meaningful.
// //   // async downloadImg(params: {
// //   //   name: string;
// //   //   type: number;
// //   // }): Promise<{ buffer: Buffer; contentType: string } | null> {
// //   //   const asset = await DeviceThemeAsset.findOne({
// //   //     where: { filename: params.name },
// //   //   });
// //   //   if (!asset) return null;

// //   //   const res = await fetch(asset.cloudinaryUrl);
// //   //   if (!res.ok) return null;
// //   //   const arrayBuffer = await res.arrayBuffer();
// //   //   return {
// //   //     buffer: Buffer.from(arrayBuffer),
// //   //     contentType: res.headers.get("content-type") ?? "image/png",
// //   //   };
// //   // }
// //   // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
// //   // sends (it was previously ignored, so the full file was always
// //   // returned regardless of what chunk the device asked for). Still
// //   // fetches the whole asset once (images are tiny, <100KB, so this
// //   // costs nothing), then slices the buffer to the requested range and
// //   // reports totalSize separately so the controller can build a
// //   // correct Content-Range / X-File-Size for just that chunk.
// //   // async downloadImg(params: {
// //   //   name: string;
// //   //   type: number;
// //   //   offset: number;
// //   //   len: number;
// //   // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
// //   //   const asset = await DeviceThemeAsset.findOne({
// //   //     where: { filename: params.name },
// //   //   });
// //   //   if (!asset) return null;

// //   //   const res = await fetch(asset.cloudinaryUrl);
// //   //   if (!res.ok) return null;

// //   //   const fullBuffer = Buffer.from(await res.arrayBuffer());
// //   //   const totalSize = fullBuffer.length;

// //   //   const offset = params.offset > 0 ? params.offset : 0;
// //   //   const len = params.len > 0 ? params.len : totalSize - offset;
// //   //   const end = Math.min(offset + len, totalSize);

// //   //   return {
// //   //     buffer: fullBuffer.subarray(offset, end),
// //   //     contentType: res.headers.get("content-type") ?? "image/png",
// //   //     totalSize,
// //   //   };
// //   // }
// //   async downloadImg(params: {
// //     name: string;
// //     type: number;
// //     offset: number;
// //     len: number;
// //   }): Promise<{
// //     buffer: Buffer;
// //     contentType: string;
// //     totalSize: number;
// //   } | null> {
// //     const asset = await DeviceThemeAsset.findOne({
// //       where: { filename: params.name },
// //     });

// //     if (!asset) {
// //       return null;
// //     }

// //     // Reader sends offset + len for segmented image download.
// //     const offset = Number(params.offset);
// //     const len = Number(params.len);

// //     // Validate request values.
// //     if (
// //       !Number.isFinite(offset) ||
// //       !Number.isFinite(len) ||
// //       offset < 0 ||
// //       len <= 0
// //     ) {
// //       return null;
// //     }

// //     // Fetch the stored image.
// //     const response = await fetch(asset.cloudinaryUrl);

// //     if (!response.ok) {
// //       return null;
// //     }

// //     const fullBuffer = Buffer.from(await response.arrayBuffer());

// //     const totalSize = fullBuffer.length;

// //     // Requested offset is outside the file.
// //     if (offset >= totalSize) {
// //       return null;
// //     }

// //     const end = Math.min(offset + len, totalSize);

// //     const chunk = fullBuffer.subarray(offset, end);

// //     return {
// //       buffer: chunk,
// //       contentType: response.headers.get("content-type") ?? "image/png",
// //       totalSize,
// //     };
// //   }
// //   // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
// //   // SDK's GetObjectCommand, with Range passed straight through for
// //   // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
// //   // deviceFirmware.service.ts), not a fetchable URL like it did under
// //   // Cloudinary, so a plain fetch() would no longer work here.
// //   async getUpdateFile(params: {
// //     deviceId: string;
// //     currver: string;
// //     offset: number;
// //     len: number;
// //   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
// //     const firmware = await DeviceFirmwareVersion.findOne({
// //       where: { isCurrent: true },
// //     });
// //     if (!firmware) {
// //       logger.warn(`[ReaderGateway] getUpdateFile: no firmware marked current`, {
// //         deviceId: params.deviceId,
// //       });
// //       return null;
// //     }

// //     // FIXED - downloadImg (just above this function) already falls
// //     // back to "the rest of the file" when len isn't given
// //     // (`len > 0 ? len : totalSize - offset`) - getUpdateFile never
// //     // had that same fallback. A reader's FIRST call in a chunked
// //     // download is a plausible place for it to send len:0 while it
// //     // discovers the real file size - with the old code that produced
// //     // rangeEnd = offset + 0 - 1 = -1, i.e. a literally malformed
// //     // Range header (`bytes=0--1`). S3-compatible storage rejects a
// //     // header like that outright, which the catch block below used to
// //     // swallow completely silently - turning a real, diagnosable S3
// //     // error into an unexplained 404 the reader's firmware could only
// //     // ever report as a generic "download failed", with nothing in
// //     // this server's own logs to say why.
// //     const len =
// //       params.len > 0 ? params.len : firmware.fileSizeBytes - params.offset;
// //     const rangeEnd = params.offset + len - 1;

// //     if (len <= 0 || params.offset < 0 || rangeEnd >= firmware.fileSizeBytes) {
// //       logger.warn(`[ReaderGateway] getUpdateFile: invalid range requested`, {
// //         deviceId: params.deviceId,
// //         offset: params.offset,
// //         requestedLen: params.len,
// //         resolvedLen: len,
// //         fileSizeBytes: firmware.fileSizeBytes,
// //       });
// //       return null;
// //     }

// //     try {
// //       const result = await s3Client.send(
// //         new GetObjectCommand({
// //           Bucket: S3_BUCKET,
// //           Key: firmware.fileUrl, // holds the S3 key, not a URL
// //           Range: `bytes=${params.offset}-${rangeEnd}`,
// //         }),
// //       );
// //       const stream = result.Body as any;
// //       const chunks: Buffer[] = [];
// //       for await (const chunk of stream) chunks.push(chunk);
// //       return {
// //         buffer: Buffer.concat(chunks),
// //         totalSize: firmware.fileSizeBytes,
// //       };
// //     } catch (err: any) {
// //       // FIXED - this used to be `catch { return null; }`, discarding
// //       // the actual S3 error entirely. Whatever the real cause is
// //       // (wrong bucket, object genuinely missing at this key, expired/
// //       // wrong credentials, a permissions issue) is now visible in the
// //       // server's own logs on the very next failed attempt, instead of
// //       // the only evidence being a vague "download failed" on the
// //       // physical device with nothing to go on here.
// //       logger.error(`[ReaderGateway] getUpdateFile: S3 fetch failed`, {
// //         deviceId: params.deviceId,
// //         bucket: S3_BUCKET,
// //         key: firmware.fileUrl,
// //         range: `bytes=${params.offset}-${rangeEnd}`,
// //         errorName: err?.name,
// //         errorMessage: err?.message,
// //       });
// //       return null;
// //     }
// //   }
// // }

// // export default new ReaderGatewayService();

// // src/services/readerGateway.service.ts
// import { Op, Transaction } from "sequelize";
// import redis from "../config/redis";
// import sequelize from "../db/models/sequelize";
// import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// import { markReaderRebooted } from "../utils/readerPresence.util";
// import SoftPlaySession from "../db/models/softPlaySession";
// import Customer from "../db/models/customer";
// import Party from "../db/models/party";
// import {
//   loadBranchSoftPlayDefault,
//   resolveSoftPlayMinutes,
// } from "../utils/softPlayDuration.util";
// import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// import logger from "../config/logger.config";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import { signResponseResult } from "../utils/helpers/sign.helper";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// import { GetObjectCommand } from "@aws-sdk/client-s3";
// import s3Client, { S3_BUCKET } from "../config/s3.config";
// // NEW (Phase 3, per-device ticket/gift stock) - winTickets() below
// // calls this to auto-deduct the device's own loaded stock whenever a
// // customer wins tickets/a gift from it.
// import deviceStockService from "./devicestock.service";
// import {
//   releaseHold,
//   reserveHold,
//   splitDeduction,
//   toPaise,
// } from "./readerBalanceGuard";

// const DEFAULT_DEVICE_CONFIG = {
//   scErrorTxtId0: "OUT OF",
//   scErrorTxtId1: "ORDER",
//   disableState: 0,
//   inputPolarity: 1,
//   inputPulseWidth: 50,
//   inputSpeed: 4,
//   outputPolarity: 1,
//   ouputPulseWidth: 40,
//   outputSpeed: 4,
//   toLastUser: 1,
//   hopperTimeout: 40,
//   rfidTapDelay: 5000,
//   maximumPoints: 10000,
// };

// const GAME_CARD_DISPLAY: Record<
//   "master" | "technician" | "soft_play_exit" | "party",
//   { label: string; sub: string; color: string }
// > = {
//   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
//   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
//   soft_play_exit: {
//     label: "GATE ACCESS",
//     sub: "Have a great time",
//     color: "0,255,255",
//   },
//   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// };

// // NEW - true when MySQL rejected an insert because the same row already exists
// // (here: wallet_transactions UNIQUE(tenant_id, reference_id)). Used only by the
// // confirmPlay / winTickets retry wrappers below.
// function isDuplicateKeyError(err: any): boolean {
//   return (
//     err?.name === "SequelizeUniqueConstraintError" ||
//     err?.parent?.code === "ER_DUP_ENTRY" ||
//     err?.original?.code === "ER_DUP_ENTRY" ||
//     err?.parent?.errno === 1062
//   );
// }

// function wrap(result: Record<string, unknown>, device: Device) {
//   const timestamp = Date.now();
//   return {
//     return_code: 0,
//     return_msg: "",
//     result,
//     timestamp,
//     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
//   };
// }

// // FIXED (Phase C7) - a party card has no Customer at all
// // (customerId is always null for a non-"customer" cardType), so this
// // always returned undefined for one, and the device's own screen
// // showed nothing but a generic "PARTY CARD" label - the same text
// // for every single party, with no way to tell whose. Falls back to
// // the card's own partyLabel now - the short name the manager typed
// // in when the party was created (party.service.ts / issueGameCard).
// function resolveCardName(card: any): string | undefined {
//   return card?.Customer?.name ?? card?.partyLabel ?? undefined;
// }

// // Device screens appear to have a tight character budget per line
// // (unconfirmed on real hardware - truncating defensively here rather
// // than risking a cut-off, garbled label). Verify the actual limit on
// // a real reader and adjust this if there's more room than assumed.
// const DEVICE_LABEL_MAX_CHARS = 16;
// function truncateForDevice(label: string): string {
//   return label.length > DEVICE_LABEL_MAX_CHARS
//     ? label.slice(0, DEVICE_LABEL_MAX_CHARS)
//     : label;
// }

// function effectivePrice(device: Device, isVip: boolean): number {
//   if (isVip && device.vipPrice != null) {
//     return parseFloat(device.vipPrice);
//   }
//   return parseFloat(device.price);
// }

// // NEW - this hardware's own version string, confirmed directly from
// // a real device log, looks like "Ver1.005a" - a "Ver" prefix, a dot,
// // and a trailing revision letter - while a version uploaded through
// // the admin panel (deviceFirmware.service.ts's uploadNewVersion) is
// // just typed in as a plain number like "1008". These can never match
// // with a literal string comparison even when they genuinely mean the
// // same firmware. Strips everything but digits and dots, then removes
// // the dots too, so "Ver1.005a" -> "1005" - matching the plain
// // 4-digit convention confirmed directly from this tenant's own
// // upload ("1008" for the version they're trying to push, and this
// // exact device's "Ver1.005a" matching the "1005" they said it's
// // currently on). Left as a best-effort normalization, not a strict
// // parser, since no vendor spec for every possible format was
// // available - safe either way, because a version string that fails
// // to normalize usefully just won't match the stored one, which only
// // means "no update flagged" rather than anything worse.
// function normalizeVersion(raw: string): string {
//   return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
// }

// // NEW (Ver23, 2026-09-29 vendor doc) - DEV_INFO's response now also
// // reports the device's own configured name back to the reader as
// // "DeviceName" (the vendor doc's own example: "DeviceName":"Bowling
// // Alley"). device.name already exists and is always set
// // (allowNull: false on the model), so this is a pure addition - no
// // migration, no new column, just one more field in the response.
// function buildDeviceInfoExtras(device: Device) {
//   return {
//     ticketType: device.ticketType ?? 1,
//     DBPInterval: device.dbpInterval ?? 60,
//     numberOfPulses: device.numberOfPulses ?? 1,
//     DeviceName: device.name,
//   };
// }

// class ReaderGatewayService {
//   getTime() {
//     return {
//       return_code: 0,
//       return_msg: "",
//       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
//       timestamp: Date.now(),
//     };
//   }

//   // FIXED - this device's actual hardware (confirmed directly from a
//   // real log: DEV_INFO's own REQUEST body carries
//   // `softVersion: "Ver1.005a"") reports its firmware version HERE,
//   // not in getDeviceTheme's ModuleVer/ReaderVer the way some other
//   // models apparently do. This value was being read off the request
//   // and then completely discarded - never written to
//   // device.reportedFirmwareVersion (which already existed as a
//   // column, confirmed empty/null for every device that only ever
//   // calls DEV_INFO) or to device.softVersion (a separate, older
//   // column with the same intent). Both are populated now, mirroring
//   // the exact same "only write + invalidate cache if it actually
//   // changed" pattern getDeviceTheme already used for ModuleVer.
//   async getDeviceInfo(device: Device, body?: { softVersion?: string }) {
//     // Ver24: DEV_INFO is the reader's start-up call, so if we had told it to
//     // reboot (GET_BPARAM reboot:1) this is the proof it actually restarted.
//     await this.clearDeliveredReboot(device);

//     const reportedVersion = body?.softVersion;
//     if (reportedVersion && reportedVersion !== device.reportedFirmwareVersion) {
//       await device.update({
//         reportedFirmwareVersion: reportedVersion,
//         reportedFirmwareAt: new Date(),
//         softVersion: reportedVersion,
//       } as any);
//       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//     }

//     return wrap(
//       {
//         ...DEFAULT_DEVICE_CONFIG,
//         ...((device.config as Record<string, unknown>) ?? {}),
//         ...buildDeviceInfoExtras(device),
//         disableState: device.status === "active" ? 0 : 1,
//       },
//       device,
//     );
//   }

//   // Ver24 (GET_BPARAM adds "reboot"): every response now carries reboot 0/1.
//   // The flag is read FRESH from MySQL (not from the 2-minute cached device
//   // row) so an admin's click reaches the reader on its very next poll.
//   async getBusinessParams(device: Device) {
//     const reboot = await this.pendingRebootFlag(device);
//     return this.buildBusinessParams(device, { reboot });
//   }

//   private async pendingRebootFlag(device: Device): Promise<0 | 1> {
//     try {
//       const row = await Device.findOne({
//         where: { id: device.id },
//         attributes: ["id", "rebootRequestedAt"],
//       });
//       const at = row?.rebootRequestedAt
//         ? new Date(row.rebootRequestedAt).getTime()
//         : null;
//       if (!at || Date.now() - at > REBOOT_REQUEST_TTL_MS) return 0;

//       // Stamp "delivered" only the first time; keep answering reboot:1 on
//       // later polls until DEV_INFO proves the restart (a lost response must
//       // not lose the reboot).
//       await Device.update({ rebootSentAt: new Date() } as any, {
//         where: { id: device.id, rebootSentAt: null } as any,
//       });
//       logger.warn(
//         `[reader] telling device ${device.deviceId} to reboot (GET_BPARAM reboot:1)`,
//       );
//       return 1;
//     } catch (err) {
//       // Never let a reboot-flag problem break the reader's home screen.
//       logger.error(
//         `[reader] reboot flag lookup failed for ${device.deviceId}: ${(err as Error).message}`,
//       );
//       return 0;
//     }
//   }

//   private async clearDeliveredReboot(device: Device) {
//     try {
//       const [n] = await Device.update(
//         { rebootRequestedAt: null, rebootSentAt: null } as any,
//         { where: { id: device.id, rebootSentAt: { [Op.ne]: null } } as any },
//       );
//       if (n > 0) {
//         // The reader just restarted (its start-up DEV_INFO arrived): remember
//         // when, so the Devices screen can say "Restarted 2m ago".
//         markReaderRebooted(device.deviceId);
//         await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//       }
//     } catch (err) {
//       logger.error(
//         `[reader] clearing reboot flag failed for ${device.deviceId}: ${(err as Error).message}`,
//       );
//     }
//   }

//   private buildBusinessParams(device: Device, extra: { reboot: 0 | 1 }) {
//     if (device.balanceCheckDevice === 1) {
//       return wrap(
//         {
//           balanceCheckDevice: 1,
//           scTmpId: "5",
//           scTmpTxtId50: "Check your",
//           scTmpTxtId51: "balance here",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 2) {
//       return wrap(
//         {
//           balanceCheckDevice: 2,
//           scTmpId: "0",
//           scTmpTxtId00: "Insert Tickets",
//           scTmpTxtId01: "to Save",
//           scTmpTxtId02: "",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 3) {
//       return wrap(
//         {
//           balanceCheckDevice: 3,
//           scTmpId: "0",
//           scTmpTxtId00: "Tap Your",
//           scTmpTxtId01: "Card to Play",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.vipPrice != null) {
//       return wrap(
//         {
//           balanceCheckDevice: 0,
//           scTmpId: "0",
//           scTmpTxtId00: "Tap Your",
//           scTmpTxtId01: "Card to Play",
//           scTmpTxtId02: `Price:${device.price}`,
//           scTmpTxtId03: `VIP:${device.vipPrice}`,
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     return wrap(
//       {
//         balanceCheckDevice: 0,
//         scTmpId: "0",
//         scTmpTxtId00: "Tap Your",
//         scTmpTxtId01: "Card to Play",
//         scTmpTxtId02: `Price: ${device.price}`,
//         scTmpTxtId03: "",
//         ledLightColor: "0,0,0",
//         ...extra,
//       },
//       device,
//     );
//   }

//   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
//     // NEW - a DISABLED reader must not start a play, even in the short gap
//     // before it has restarted and learned it is disabled (its restart is
//     // requested automatically when the admin clicks Disable).
//     if (device.status === "inactive") {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "OUT OF",
//           scTmpTxtId31: "ORDER",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const card = await cardRepository.findByRfidForTenantWithCustomer(
//       device.tenantId,
//       body.cardNo,
//     );

//     if (!card) {
//       return wrap(
//         {
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD NOT",
//           scTmpTxtId31: "FOUND",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     if (card.status === "blocked") {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name: resolveCardName(card),
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD",
//           scTmpTxtId31: "BLOCKED",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     if (card.status !== "active") {
//       return wrap(
//         {
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD NOT",
//           scTmpTxtId31: "FOUND",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const name = resolveCardName(card);

//     if (card.cardType !== "customer") {
//       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "CARD",
//             scTmpTxtId31: "EXPIRED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       const entitlement =
//         await cardGameEntitlementRepository.findActiveForCardAndDevice(
//           device.tenantId,
//           card.id,
//           device.id,
//         );

//       if (!entitlement) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "NOT",
//             scTmpTxtId31: "AUTHORISED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       if (
//         entitlement.maxPlays != null &&
//         entitlement.playsUsed >= entitlement.maxPlays
//       ) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "LIMIT",
//             scTmpTxtId31: "REACHED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       const display =
//         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
//       const playsRemaining =
//         entitlement.maxPlays != null
//           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
//           : "Unlimited plays";

//       // FIXED (Phase C7) - scTmpTxtId21 used to always be
//       // display.sub ("Have fun Playing"), identical for every party
//       // regardless of whose it was. A party card with a label now
//       // shows that label here instead - "PARTY CARD" (scTmpTxtId20)
//       // stays as the type indicator, this line becomes "whose".
//       // Every other cardType (master/technician/soft_play_exit) is
//       // completely unaffected - partyLabel is only ever set on a
//       // "party" card in the first place.
//       const subLine =
//         card.cardType === "party" && card.partyLabel
//           ? truncateForDevice(card.partyLabel)
//           : display.sub;

//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 1,
//           scTmpId: "2",
//           scTmpTxtId20: display.label,
//           scTmpTxtId21: subLine,
//           scTmpTxtId22: playsRemaining,
//           ledLightColor: display.color,
//           displayTime: 3,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 1) {
//       // Template 6 only has 4 label/value slots, so TimePlay Balance
//       // isn't shown on this one screen - it's still tracked and
//       // visible everywhere else. "Points" wording used here (not
//       // "Balance") since these are points, not currency.
//       const totalPoints = (
//         parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
//       ).toFixed(2);
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: card.rfidUid,
//           name,
//           scTmpId: "6",
//           scTmpTxtId60: "Main Points",
//           scTmpTxtId61: `${card.mainBalance}`,
//           scTmpTxtId62: "Bonus Points",
//           scTmpTxtId63: `${card.bonusBalance}`,
//           scTmpTxtId64: "Total Points",
//           scTmpTxtId65: totalPoints,
//           scTmpTxtId66: "Total Tickets",
//           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
//           ledLightColor: "0,255,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const isVip = (card as any).Customer?.isVip === true;
//     const price = effectivePrice(device, isVip);
//     const available = parseFloat(card.totalBalance);
//     let authorised = available >= price;
//     // NEW - hold the price while this play is in flight (swipe -> confirm),
//     // so a second reader can't authorise against the same money.
//     let heldByOthers = 0;
//     if (authorised && price > 0) {
//       const hold = await reserveHold(
//         device.tenantId,
//         body.cardNo,
//         `${device.deviceId}-${body.requestId}`,
//         toPaise(price),
//         toPaise(available),
//       );
//       if (!hold.ok) {
//         authorised = false;
//         heldByOthers = hold.heldPaise / 100;
//       }
//     }
//     const balanceAfterThisPlay = (available - price).toFixed(2);

//     if (!authorised) {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "INSUFFICIENT",
//           scTmpTxtId31: "POINTS",
//           scTmpTxtId32: `Points: ${(available - heldByOthers).toFixed(2)}`,
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name,
//         authorisedToPlay: 1,
//         scTmpId: "2",
//         scTmpTxtId20: "Have fun",
//         scTmpTxtId21: "Playing",
//         scTmpTxtId22: isVip
//           ? `VIP Card Points: ${balanceAfterThisPlay}`
//           : `Card Points: ${balanceAfterThisPlay}`,
//         ledLightColor: "0,255,0",
//         displayTime: 3,
//       },
//       device,
//     );
//   }

//   // NEW - wrapper. If the reader's request is sent twice at nearly the same time
//   // (e.g. it timed out and retried while the first one was still running), both
//   // pass the referenceExists() check below, and the second one's INSERT is
//   // rejected by the database's UNIQUE(tenant_id, reference_id) - its whole
//   // transaction rolls back, so the money is still taken only ONCE, but the
//   // reader used to get a 500 error. Now that one case is retried once: the
//   // retry sees the first call's row, skips the deduction, and answers success.
//   // Any other error is thrown exactly as before.
//   async confirmPlay(
//     device: Device,
//     body: { cardNo: string; requestId: number; gameStatus: string },
//   ) {
//     try {
//       try {
//         return await this.confirmPlayOnce(device, body);
//       } catch (err) {
//         if (!isDuplicateKeyError(err)) throw err;
//         return await this.confirmPlayOnce(device, body);
//       }
//     } finally {
//       // NEW - the money is deducted (or the play failed): drop the hold.
//       await releaseHold(
//         device.tenantId,
//         body.cardNo,
//         `${device.deviceId}-${body.requestId}`,
//       );
//     }
//   }

//   // The original confirmPlay body - UNCHANGED, only renamed.
//   private async confirmPlayOnce(
//     device: Device,
//     body: { cardNo: string; requestId: number; gameStatus: string },
//   ) {
//     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

//     if (!alreadyProcessed && body.gameStatus === "0") {
//       const cardRef = await cardRepository.findByRfidForTenant(
//         device.tenantId,
//         body.cardNo,
//       );
//       if (cardRef) {
//         await sequelize.transaction(async (transaction: Transaction) => {
//           const card = await cardRepository.findByIdForUpdate(
//             device.tenantId,
//             cardRef.id,
//             transaction,
//           );
//           if (!card) return;

//           if (card.cardType !== "customer") {
//             const entitlement =
//               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
//                 device.tenantId,
//                 card.id,
//                 device.id,
//                 transaction,
//               );
//             if (!entitlement) return;
//             if (
//               entitlement.maxPlays != null &&
//               entitlement.playsUsed >= entitlement.maxPlays
//             ) {
//               return;
//             }
//             await cardGameEntitlementRepository.incrementPlaysUsed(
//               entitlement.id,
//               transaction,
//             );

//             await cardRepository.updateForTenant(
//               device.tenantId,
//               card.id,
//               { lastPunchAt: new Date() } as any,
//               { transaction },
//             );

//             await walletTransactionRepository.createWithinTransaction(
//               device.tenantId,
//               {
//                 cardId: card.id,
//                 locationId: device.locationId,
//                 cashierId: null,
//                 type: "deduct",
//                 amountMain: "0.00",
//                 amountBonus: "0.00",
//                 amountTickets: 0,
//                 discountPct: "0.00",
//                 finalAmount: "0.00",
//                 paymentMode: null,
//                 packageId: null,
//                 referenceId,
//                 balanceAfterMain: card.mainBalance,
//                 balanceAfterBonus: card.bonusBalance,
//                 balanceAfterTickets: card.ticketBalance,
//                 cardType: card.cardType,
//                 deviceId: device.id,
//               },
//               transaction,
//             );

//             // FIXED (Phase C8) - a non-customer card (master,
//             // technician, soft_play_exit, party) tapping a soft-play
//             // device used to get NO timed session at all: this whole
//             // branch returned before ever reaching the
//             // SoftPlaySession.create() call further down, which only
//             // the "customer" path below ever ran. Confirmed directly
//             // by reading the control flow before this fix - a party
//             // card's "2 hour soft play" was never actually timed.
//             //
//             // Duration genuinely comes from the PARTY now when this
//             // card was issued for one (card.partyId set) and that
//             // party specified a soft-play window - exactly what
//             // "banate time hi bol sakte hain is party ka 2 ghante"
//             // was asking for. Falls back to the device's own default
//             // (same `softPlayDurationMinutes ?? 60` every customer
//             // card already uses) for a master/technician card, or a
//             // party card whose party didn't set an override.
//             if (device.deviceType === "soft_play") {
//               let durationMinutes: number | undefined;
//               if (card.partyId) {
//                 const party = await Party.findOne({
//                   where: { id: card.partyId, tenantId: device.tenantId },
//                   attributes: ["softPlayMinutes"],
//                   transaction,
//                 });
//                 durationMinutes = party?.softPlayMinutes ?? undefined;
//               }
//               // Party time > reader's own setting > BRANCH default > 60.
//               durationMinutes = resolveSoftPlayMinutes({
//                 partyMinutes: durationMinutes,
//                 deviceMinutes: (device.config as Record<string, unknown> | null)
//                   ?.softPlayDurationMinutes,
//                 branchMinutes: await loadBranchSoftPlayDefault(
//                   device.tenantId,
//                   device.locationId,
//                   transaction,
//                 ),
//               });
//               await SoftPlaySession.create(
//                 {
//                   tenantId: device.tenantId,
//                   locationId: device.locationId,
//                   deviceId: device.id,
//                   cardId: card.id,
//                   checkedInAt: new Date(),
//                   durationMinutes: Number(durationMinutes),
//                 } as any,
//                 { transaction },
//               );
//             }
//             return;
//           }

//           const customerRecord = card.customerId
//             ? await Customer.findOne({
//                 where: { id: card.customerId, tenantId: device.tenantId },
//                 transaction,
//               })
//             : null;
//           const isVip = customerRecord?.isVip === true;
//           const price = effectivePrice(device, isVip);
//           // FIXED - never take more than the card holds (balance stops at 0,
//           // it used to go negative when two plays were authorised together).
//           const split = splitDeduction(
//             card.mainBalance,
//             card.bonusBalance,
//             price,
//           );
//           const { mainUsed, bonusUsed, newMain, newBonus } = split;
//           if (split.shortfall > 0) {
//             logger.warn(
//               `[reader-shortfall] card ${card.rfidUid} device ${device.deviceId} price ${price} paid ${split.paid} shortfall ${split.shortfall} ref ${referenceId}`,
//             );
//           }

//           await cardRepository.updateForTenant(
//             device.tenantId,
//             card.id,
//             {
//               mainBalance: newMain,
//               bonusBalance: newBonus,
//               lastPunchAt: new Date(),
//             } as any,
//             { transaction },
//           );

//           await walletTransactionRepository.createWithinTransaction(
//             device.tenantId,
//             {
//               cardId: card.id,
//               locationId: device.locationId,
//               cashierId: null,
//               type: "deduct",
//               amountMain: mainUsed.toFixed(2),
//               amountBonus: bonusUsed.toFixed(2),
//               amountTickets: 0,
//               discountPct: "0.00",
//               finalAmount: split.paid.toFixed(2),
//               paymentMode: null,
//               packageId: null,
//               referenceId,
//               balanceAfterMain: newMain,
//               balanceAfterBonus: newBonus,
//               balanceAfterTickets: card.ticketBalance,
//               cardType: card.cardType,
//               deviceId: device.id,
//             },
//             transaction,
//           );

//           if (device.deviceType === "soft_play") {
//             const durationMinutes = resolveSoftPlayMinutes({
//               deviceMinutes: (device.config as Record<string, unknown> | null)
//                 ?.softPlayDurationMinutes,
//               branchMinutes: await loadBranchSoftPlayDefault(
//                 device.tenantId,
//                 device.locationId,
//                 transaction,
//               ),
//             });
//             await SoftPlaySession.create(
//               {
//                 tenantId: device.tenantId,
//                 locationId: device.locationId,
//                 deviceId: device.id,
//                 cardId: card.id,
//                 checkedInAt: new Date(),
//                 durationMinutes: Number(durationMinutes),
//               } as any,
//               { transaction },
//             );
//           }
//         });
//       }
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         confirmedSucces: 1,
//       },
//       device,
//     );
//   }

//   // NEW - wrapper, same idea as confirmPlay above. Re-running the whole function
//   // once is safe: the DeviceTicketEvent insert already tolerates duplicates,
//   // deviceStockService.deductForWin() skips a reference it already applied
//   // ("already_applied"), and the wallet credit is guarded by referenceExists().
//   async winTickets(
//     device: Device,
//     body: {
//       cardNo: string;
//       requestId: number;
//       ticketsWon: number;
//       ticketType?: number;
//     },
//   ) {
//     try {
//       return await this.winTicketsOnce(device, body);
//     } catch (err) {
//       if (!isDuplicateKeyError(err)) throw err;
//       return await this.winTicketsOnce(device, body);
//     }
//   }

//   // The original winTickets body - UNCHANGED, only renamed.
//   private async winTicketsOnce(
//     device: Device,
//     body: {
//       cardNo: string;
//       requestId: number;
//       ticketsWon: number;
//       ticketType?: number;
//     },
//   ) {
//     // NEW - ALWAYS logged first, regardless of whether a card was
//     // involved at all. See deviceTicketEvent.ts's own comment for the
//     // full reasoning: per the vendor's own T12A/P08A HTTP API doc
//     // (section 3.6, "Win Tickets"), a PHYSICAL ticket machine
//     // (ticketType=1) sends cardNo as empty BY DESIGN - the reward is
//     // the paper ticket itself, nothing to credit to a wallet at this
//     // step. Before this table existed, that meant every physical-
//     // ticket win vanished the instant it arrived: cardRef below would
//     // be null, the whole crediting block was skipped, and NOTHING was
//     // ever written anywhere to say it happened - the Game Report's
//     // per-device ticket columns were silently missing every physical-
//     // ticket machine's data, every single time. This is now the one
//     // place that always remembers "this machine dispensed N tickets
//     // just now", independent of the separate (and unaffected, see
//     // below) question of whether to also credit a card's wallet.
//     // Deduplicated by the table's own UNIQUE(device_id, request_id)
//     // constraint - a retried/duplicate call is a harmless no-op, not
//     // an error, exactly the same protection
//     // wallet_transactions.reference_id already gives the E-ticket
//     // path just below.
//     try {
//       await DeviceTicketEvent.create({
//         tenantId: device.tenantId,
//         deviceId: device.id,
//         locationId: device.locationId,
//         requestId: String(body.requestId),
//         ticketsWon: body.ticketsWon,
//         // FIXED (Ver23 vendor doc) - ticketType=2 now means "Gift",
//         // a real, documented value, not an unexpected one - widened
//         // from "0 | 1" so this isn't silently mistyped the moment a
//         // Gift event comes in (the DB column itself is a plain
//         // TINYINT with no enum constraint, so 2 was always storable;
//         // this was purely a TypeScript-level undercount of what's
//         // valid).
//         ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
//       });
//     } catch (err: any) {
//       if (err?.name !== "SequelizeUniqueConstraintError") {
//         logger.error(
//           "[ReaderGateway] WIN_TICKETS: failed to log device ticket event",
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             errorName: err?.name,
//             errorMessage: err?.message,
//           },
//         );
//       }
//       // A unique-constraint hit means this exact event was already
//       // logged (a genuine retry) - silently fine, nothing more to do
//       // here. Any OTHER error is logged above but deliberately does
//       // NOT stop the rest of this function - the device still needs
//       // its normal response below regardless.
//     }

//     // NEW (Phase 3) - auto-deduct this device's own loaded ticket/
//     // gift stock, if any is being tracked for it. Deliberately its
//     // OWN try/catch, completely separate from the DeviceTicketEvent
//     // one above - a problem here (a bad DB connection, an unexpected
//     // data shape, anything) must NEVER stop or alter the response
//     // sent back to the physical reader. The reader doesn't know or
//     // care that this feature exists; it should behave identically
//     // whether this call succeeds, no-ops ("not_tracked" - the normal
//     // case for most devices), or fails outright.
//     try {
//       const deductionResult = await deviceStockService.deductForWin(
//         device.tenantId,
//         device.id,
//         (body.ticketType as 0 | 1 | 2) ?? 1,
//         body.ticketsWon,
//         String(body.requestId),
//       );
//       if (deductionResult.reason === "ambiguous_multiple_items") {
//         // Genuinely ambiguous, not a bug - see deviceStock.service.ts's
//         // own comment on deductForWin. Logged so a manager can
//         // reconcile this device's stock manually rather than it
//         // silently drifting out of sync.
//         logger.warn(
//           "[ReaderGateway] WIN_TICKETS: device has more than one matching stock item loaded - could not auto-deduct, needs manual reconciliation",
//           { deviceId: device.deviceId, requestId: body.requestId },
//         );
//       } else if (deductionResult.clamped) {
//         // The device reported winning more than its tracked stock
//         // actually had - deduction was floored at 0 rather than going
//         // negative. Logged as a discrepancy to reconcile, not hidden.
//         logger.warn(
//           "[ReaderGateway] WIN_TICKETS: device stock ran out mid-deduction (clamped at 0) - reported win exceeded tracked stock",
//           { deviceId: device.deviceId, requestId: body.requestId },
//         );
//       }
//     } catch (err: any) {
//       logger.error(
//         "[ReaderGateway] WIN_TICKETS: device stock auto-deduct failed",
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           errorName: err?.name,
//           errorMessage: err?.message,
//         },
//       );
//       // Deliberately swallowed - see comment above. The reader's
//       // response below must go out regardless of this failing.
//     }

//     // UNCHANGED below this point - the E-ticket (cardNo present)
//     // wallet-crediting path, exactly as it worked before. A physical-
//     // ticket win (cardRef null) still correctly skips this entirely -
//     // that was never wrong on its own, the only real bug was that
//     // NOTHING ELSE recorded the event when it did.
//     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

//     const cardRef = body.cardNo
//       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
//       : null;

//     if (!alreadyProcessed && cardRef) {
//       await sequelize.transaction(async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           device.tenantId,
//           cardRef.id,
//           transaction,
//         );
//         if (!card) return;

//         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

//         await cardRepository.updateForTenant(
//           device.tenantId,
//           card.id,
//           { ticketBalance: newTicketBalance } as any,
//           { transaction },
//         );

//         await walletTransactionRepository.createWithinTransaction(
//           device.tenantId,
//           {
//             cardId: card.id,
//             locationId: device.locationId,
//             cashierId: null,
//             type: "ticket_credit",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: body.ticketsWon,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId,
//             balanceAfterMain: card.mainBalance,
//             balanceAfterBonus: card.bonusBalance,
//             balanceAfterTickets: newTicketBalance,
//             deviceId: device.id,
//             // FIXED (Ver23 vendor doc) - same widening as the
//             // DeviceTicketEvent write above. In practice this branch
//             // only ever runs for an E-ticket win (ticketType=0) since
//             // ticketType=1/2 means cardNo arrives empty and cardRef
//             // is null above, so this WalletTransaction never gets
//             // created for those - but the type itself should still
//             // reflect every value the device can legitimately send.
//             ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
//           },
//           transaction,
//         );
//       });
//     }

//     const cardForResponse = body.cardNo
//       ? await cardRepository.findByRfidForTenantWithCustomer(
//           device.tenantId,
//           body.cardNo,
//         )
//       : null;

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name: resolveCardName(cardForResponse),
//         scTmpId: "4",
//         scTmpTxtId40: "You Won",
//         scTmpTxtId41: `${body.ticketsWon} Tickets`,
//         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
//         displayTime: 5,
//       },
//       device,
//     );
//   }

//   async saveTicket(
//     device: Device,
//     body: { comment?: string; value: number; cardNo: string },
//   ) {
//     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
//     const cardRef = await cardRepository.findByRfidForTenant(
//       device.tenantId,
//       body.cardNo,
//     );
//     let newTicketBalance = cardRef?.ticketBalance ?? 0;

//     if (cardRef) {
//       await sequelize.transaction(async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           device.tenantId,
//           cardRef.id,
//           transaction,
//         );
//         if (!card) return;

//         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

//         await cardRepository.updateForTenant(
//           device.tenantId,
//           card.id,
//           { ticketBalance: newTicketBalance } as any,
//           { transaction },
//         );

//         await walletTransactionRepository.createWithinTransaction(
//           device.tenantId,
//           {
//             cardId: card.id,
//             locationId: device.locationId,
//             cashierId: null,
//             type: "ticket_deposit",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: body.value,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId,
//             balanceAfterMain: card.mainBalance,
//             balanceAfterBonus: card.bonusBalance,
//             balanceAfterTickets: newTicketBalance,
//             deviceId: device.id,
//           },
//           transaction,
//         );
//       });
//     }

//     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
//   }

//   // §3.7 getDeviceTheme. Reads device.theme (populated by the
//   // admin-side theme upload, not by this call) and reformats it into
//   // the vendor's exact response shape. Also tells the reader whether
//   // a firmware update is pending by comparing the version it reports
//   // (ModuleVer) to whichever firmware row is currently marked
//   // isCurrent.
//   async getDeviceTheme(
//     device: Device,
//     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
//   ) {
//     const theme = (device.theme as Record<string, any>) ?? {};

//     const currentFirmware = await DeviceFirmwareVersion.findOne({
//       where: { isCurrent: true },
//     });
//     // FIXED - confirmed directly from a real device log that THIS
//     // hardware never sends ModuleVer/ReaderVer here at all - it
//     // reports its version in DEV_INFO's request instead (as
//     // `softVersion`), which getDeviceInfo() now saves onto
//     // device.reportedFirmwareVersion. Falling back to that saved
//     // value means the update-check below still works for this
//     // device's protocol variant, using whatever DEV_INFO most
//     // recently recorded, instead of requiring every single
//     // getDeviceTheme call to carry its own fresh copy.
//     const deviceVersion =
//       body.ModuleVer ?? body.ReaderVer ?? device.reportedFirmwareVersion;

//     // Persists exactly what THIS physical device reports every time
//     // it calls in - the only place in the system that learns the
//     // reader's own live version (for hardware models that DO send it
//     // here - see the DEV_INFO path above for the other kind).
//     if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
//       await device.update({
//         reportedFirmwareVersion: deviceVersion,
//         reportedFirmwareAt: new Date(),
//       } as any);
//       // NEW - this write happens INSIDE the reader-gateway's own hot
//       // path (the device reporting its own firmware version), not
//       // from the admin dashboard - so verifyDeviceSign.middleware.ts's
//       // cached copy is now one write out of date too. Invalidate it
//       // so the very next request for this device re-reads the fresh
//       // row instead of waiting up to 2 minutes.
//       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//     }

//     // FIXED - compared the raw strings directly before ("Ver1.005a"
//     // vs "1008"), which can NEVER match even for the exact same
//     // firmware, let alone a genuinely different one - so this would
//     // have flagged an update on literally every single call,
//     // regardless of whether one was actually needed. Normalized on
//     // both sides now (see normalizeVersion above) - "Ver1.005a" and
//     // an uploaded "1005" correctly compare as the SAME version, and
//     // only a genuine difference (e.g. against an uploaded "1008")
//     // flags the update.
//     const updateFirmware =
//       currentFirmware &&
//       deviceVersion &&
//       normalizeVersion(deviceVersion) !==
//         normalizeVersion(currentFirmware.version)
//         ? 1
//         : 0;

//     const result: Record<string, unknown> = {
//       soundTicket: theme.soundTicket ?? 1,
//       soundCoin: theme.soundCoin ?? 1,
//       idleAdState: theme.idleAdState ?? 0,
//       idleAdInterval: theme.idleAdInterval ?? 3,
//     };
//     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
//     if (theme.backImg || theme.frontColor) {
//       result.back = {
//         ...(theme.backImg ? { backImg: theme.backImg } : {}),
//         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
//       };
//     }
//     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
//       result.imageList = theme.imageList
//         .slice(0, 3)
//         .map((img: any) => ({ path: img.path }));
//     }
//     if (updateFirmware) result.updateFirmware = 1;

//     return wrap(result, device);
//   }

//   // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
//   // stored value in device_theme_assets.cloudinaryUrl is now our own
//   // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
//   // that, not a raw S3 key), so this fetch() still works exactly as
//   // before, just pointed at our own proxy instead of Cloudinary's
//   // CDN. Not switched to a direct S3 SDK call - images are tiny
//   // (under 100KB) so the extra proxy-hop costs nothing meaningful.
//   // async downloadImg(params: {
//   //   name: string;
//   //   type: number;
//   // }): Promise<{ buffer: Buffer; contentType: string } | null> {
//   //   const asset = await DeviceThemeAsset.findOne({
//   //     where: { filename: params.name },
//   //   });
//   //   if (!asset) return null;

//   //   const res = await fetch(asset.cloudinaryUrl);
//   //   if (!res.ok) return null;
//   //   const arrayBuffer = await res.arrayBuffer();
//   //   return {
//   //     buffer: Buffer.from(arrayBuffer),
//   //     contentType: res.headers.get("content-type") ?? "image/png",
//   //   };
//   // }
//   // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
//   // sends (it was previously ignored, so the full file was always
//   // returned regardless of what chunk the device asked for). Still
//   // fetches the whole asset once (images are tiny, <100KB, so this
//   // costs nothing), then slices the buffer to the requested range and
//   // reports totalSize separately so the controller can build a
//   // correct Content-Range / X-File-Size for just that chunk.
//   // async downloadImg(params: {
//   //   name: string;
//   //   type: number;
//   //   offset: number;
//   //   len: number;
//   // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
//   //   const asset = await DeviceThemeAsset.findOne({
//   //     where: { filename: params.name },
//   //   });
//   //   if (!asset) return null;

//   //   const res = await fetch(asset.cloudinaryUrl);
//   //   if (!res.ok) return null;

//   //   const fullBuffer = Buffer.from(await res.arrayBuffer());
//   //   const totalSize = fullBuffer.length;

//   //   const offset = params.offset > 0 ? params.offset : 0;
//   //   const len = params.len > 0 ? params.len : totalSize - offset;
//   //   const end = Math.min(offset + len, totalSize);

//   //   return {
//   //     buffer: fullBuffer.subarray(offset, end),
//   //     contentType: res.headers.get("content-type") ?? "image/png",
//   //     totalSize,
//   //   };
//   // }
//   async downloadImg(params: {
//     name: string;
//     type: number;
//     offset: number;
//     len: number;
//   }): Promise<{
//     buffer: Buffer;
//     contentType: string;
//     totalSize: number;
//   } | null> {
//     const asset = await DeviceThemeAsset.findOne({
//       where: { filename: params.name },
//     });

//     if (!asset) {
//       return null;
//     }

//     // Reader sends offset + len for segmented image download.
//     const offset = Number(params.offset);
//     const len = Number(params.len);

//     // Validate request values.
//     if (
//       !Number.isFinite(offset) ||
//       !Number.isFinite(len) ||
//       offset < 0 ||
//       len <= 0
//     ) {
//       return null;
//     }

//     // Fetch the stored image.
//     const response = await fetch(asset.cloudinaryUrl);

//     if (!response.ok) {
//       return null;
//     }

//     const fullBuffer = Buffer.from(await response.arrayBuffer());

//     const totalSize = fullBuffer.length;

//     // Requested offset is outside the file.
//     if (offset >= totalSize) {
//       return null;
//     }

//     const end = Math.min(offset + len, totalSize);

//     const chunk = fullBuffer.subarray(offset, end);

//     return {
//       buffer: chunk,
//       contentType: response.headers.get("content-type") ?? "image/png",
//       totalSize,
//     };
//   }
//   // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
//   // SDK's GetObjectCommand, with Range passed straight through for
//   // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
//   // deviceFirmware.service.ts), not a fetchable URL like it did under
//   // Cloudinary, so a plain fetch() would no longer work here.
//   async getUpdateFile(params: {
//     deviceId: string;
//     currver: string;
//     offset: number;
//     len: number;
//   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
//     const firmware = await DeviceFirmwareVersion.findOne({
//       where: { isCurrent: true },
//     });
//     if (!firmware) {
//       logger.warn(`[ReaderGateway] getUpdateFile: no firmware marked current`, {
//         deviceId: params.deviceId,
//       });
//       return null;
//     }

//     // FIXED - downloadImg (just above this function) already falls
//     // back to "the rest of the file" when len isn't given
//     // (`len > 0 ? len : totalSize - offset`) - getUpdateFile never
//     // had that same fallback. A reader's FIRST call in a chunked
//     // download is a plausible place for it to send len:0 while it
//     // discovers the real file size - with the old code that produced
//     // rangeEnd = offset + 0 - 1 = -1, i.e. a literally malformed
//     // Range header (`bytes=0--1`). S3-compatible storage rejects a
//     // header like that outright, which the catch block below used to
//     // swallow completely silently - turning a real, diagnosable S3
//     // error into an unexplained 404 the reader's firmware could only
//     // ever report as a generic "download failed", with nothing in
//     // this server's own logs to say why.
//     const len =
//       params.len > 0 ? params.len : firmware.fileSizeBytes - params.offset;
//     const rangeEnd = params.offset + len - 1;

//     if (len <= 0 || params.offset < 0 || rangeEnd >= firmware.fileSizeBytes) {
//       logger.warn(`[ReaderGateway] getUpdateFile: invalid range requested`, {
//         deviceId: params.deviceId,
//         offset: params.offset,
//         requestedLen: params.len,
//         resolvedLen: len,
//         fileSizeBytes: firmware.fileSizeBytes,
//       });
//       return null;
//     }

//     try {
//       const result = await s3Client.send(
//         new GetObjectCommand({
//           Bucket: S3_BUCKET,
//           Key: firmware.fileUrl, // holds the S3 key, not a URL
//           Range: `bytes=${params.offset}-${rangeEnd}`,
//         }),
//       );
//       const stream = result.Body as any;
//       const chunks: Buffer[] = [];
//       for await (const chunk of stream) chunks.push(chunk);
//       return {
//         buffer: Buffer.concat(chunks),
//         totalSize: firmware.fileSizeBytes,
//       };
//     } catch (err: any) {
//       // FIXED - this used to be `catch { return null; }`, discarding
//       // the actual S3 error entirely. Whatever the real cause is
//       // (wrong bucket, object genuinely missing at this key, expired/
//       // wrong credentials, a permissions issue) is now visible in the
//       // server's own logs on the very next failed attempt, instead of
//       // the only evidence being a vague "download failed" on the
//       // physical device with nothing to go on here.
//       logger.error(`[ReaderGateway] getUpdateFile: S3 fetch failed`, {
//         deviceId: params.deviceId,
//         bucket: S3_BUCKET,
//         key: firmware.fileUrl,
//         range: `bytes=${params.offset}-${rangeEnd}`,
//         errorName: err?.name,
//         errorMessage: err?.message,
//       });
//       return null;
//     }
//   }
// }

// export default new ReaderGatewayService();

// // // src/services/readerGateway.service.ts
// // import { Op, Transaction } from "sequelize";
// // import redis from "../config/redis";
// // import sequelize from "../db/models/sequelize";
// // import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// // import { markReaderRebooted } from "../utils/readerPresence.util";
// // import SoftPlaySession from "../db/models/softPlaySession";
// // import Customer from "../db/models/customer";
// // import Party from "../db/models/party";
// // import {
// //   loadBranchSoftPlayDefault,
// //   resolveSoftPlayMinutes,
// // } from "../utils/softPlayDuration.util";
// // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// // import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// // import logger from "../config/logger.config";
// // import cardRepository from "../repositories/card.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import { signResponseResult } from "../utils/helpers/sign.helper";
// // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // import { GetObjectCommand } from "@aws-sdk/client-s3";
// // import s3Client, { S3_BUCKET } from "../config/s3.config";
// // // NEW (Phase 3, per-device ticket/gift stock) - winTickets() below
// // // calls this to auto-deduct the device's own loaded stock whenever a
// // // customer wins tickets/a gift from it.
// // import deviceStockService from "./devicestock.service";

// // const DEFAULT_DEVICE_CONFIG = {
// //   scErrorTxtId0: "OUT OF",
// //   scErrorTxtId1: "ORDER",
// //   disableState: 0,
// //   inputPolarity: 1,
// //   inputPulseWidth: 50,
// //   inputSpeed: 4,
// //   outputPolarity: 1,
// //   ouputPulseWidth: 40,
// //   outputSpeed: 4,
// //   toLastUser: 1,
// //   hopperTimeout: 40,
// //   rfidTapDelay: 5000,
// //   maximumPoints: 10000,
// // };

// // const GAME_CARD_DISPLAY: Record<
// //   "master" | "technician" | "soft_play_exit" | "party",
// //   { label: string; sub: string; color: string }
// // > = {
// //   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
// //   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
// //   soft_play_exit: {
// //     label: "GATE ACCESS",
// //     sub: "Have a great time",
// //     color: "0,255,255",
// //   },
// //   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// // };

// // // NEW - true when MySQL rejected an insert because the same row already exists
// // // (here: wallet_transactions UNIQUE(tenant_id, reference_id)). Used only by the
// // // confirmPlay / winTickets retry wrappers below.
// // function isDuplicateKeyError(err: any): boolean {
// //   return (
// //     err?.name === "SequelizeUniqueConstraintError" ||
// //     err?.parent?.code === "ER_DUP_ENTRY" ||
// //     err?.original?.code === "ER_DUP_ENTRY" ||
// //     err?.parent?.errno === 1062
// //   );
// // }

// // function wrap(result: Record<string, unknown>, device: Device) {
// //   const timestamp = Date.now();
// //   return {
// //     return_code: 0,
// //     return_msg: "",
// //     result,
// //     timestamp,
// //     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
// //   };
// // }

// // // FIXED (Phase C7) - a party card has no Customer at all
// // // (customerId is always null for a non-"customer" cardType), so this
// // // always returned undefined for one, and the device's own screen
// // // showed nothing but a generic "PARTY CARD" label - the same text
// // // for every single party, with no way to tell whose. Falls back to
// // // the card's own partyLabel now - the short name the manager typed
// // // in when the party was created (party.service.ts / issueGameCard).
// // function resolveCardName(card: any): string | undefined {
// //   return card?.Customer?.name ?? card?.partyLabel ?? undefined;
// // }

// // // Device screens appear to have a tight character budget per line
// // // (unconfirmed on real hardware - truncating defensively here rather
// // // than risking a cut-off, garbled label). Verify the actual limit on
// // // a real reader and adjust this if there's more room than assumed.
// // const DEVICE_LABEL_MAX_CHARS = 16;
// // function truncateForDevice(label: string): string {
// //   return label.length > DEVICE_LABEL_MAX_CHARS
// //     ? label.slice(0, DEVICE_LABEL_MAX_CHARS)
// //     : label;
// // }

// // function effectivePrice(device: Device, isVip: boolean): number {
// //   if (isVip && device.vipPrice != null) {
// //     return parseFloat(device.vipPrice);
// //   }
// //   return parseFloat(device.price);
// // }

// // // NEW - this hardware's own version string, confirmed directly from
// // // a real device log, looks like "Ver1.005a" - a "Ver" prefix, a dot,
// // // and a trailing revision letter - while a version uploaded through
// // // the admin panel (deviceFirmware.service.ts's uploadNewVersion) is
// // // just typed in as a plain number like "1008". These can never match
// // // with a literal string comparison even when they genuinely mean the
// // // same firmware. Strips everything but digits and dots, then removes
// // // the dots too, so "Ver1.005a" -> "1005" - matching the plain
// // // 4-digit convention confirmed directly from this tenant's own
// // // upload ("1008" for the version they're trying to push, and this
// // // exact device's "Ver1.005a" matching the "1005" they said it's
// // // currently on). Left as a best-effort normalization, not a strict
// // // parser, since no vendor spec for every possible format was
// // // available - safe either way, because a version string that fails
// // // to normalize usefully just won't match the stored one, which only
// // // means "no update flagged" rather than anything worse.
// // function normalizeVersion(raw: string): string {
// //   return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
// // }

// // // NEW (Ver23, 2026-09-29 vendor doc) - DEV_INFO's response now also
// // // reports the device's own configured name back to the reader as
// // // "DeviceName" (the vendor doc's own example: "DeviceName":"Bowling
// // // Alley"). device.name already exists and is always set
// // // (allowNull: false on the model), so this is a pure addition - no
// // // migration, no new column, just one more field in the response.
// // function buildDeviceInfoExtras(device: Device) {
// //   return {
// //     ticketType: device.ticketType ?? 1,
// //     DBPInterval: device.dbpInterval ?? 60,
// //     numberOfPulses: device.numberOfPulses ?? 1,
// //     DeviceName: device.name,
// //   };
// // }

// // class ReaderGatewayService {
// //   getTime() {
// //     return {
// //       return_code: 0,
// //       return_msg: "",
// //       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
// //       timestamp: Date.now(),
// //     };
// //   }

// //   // FIXED - this device's actual hardware (confirmed directly from a
// //   // real log: DEV_INFO's own REQUEST body carries
// //   // `softVersion: "Ver1.005a"") reports its firmware version HERE,
// //   // not in getDeviceTheme's ModuleVer/ReaderVer the way some other
// //   // models apparently do. This value was being read off the request
// //   // and then completely discarded - never written to
// //   // device.reportedFirmwareVersion (which already existed as a
// //   // column, confirmed empty/null for every device that only ever
// //   // calls DEV_INFO) or to device.softVersion (a separate, older
// //   // column with the same intent). Both are populated now, mirroring
// //   // the exact same "only write + invalidate cache if it actually
// //   // changed" pattern getDeviceTheme already used for ModuleVer.
// //   async getDeviceInfo(device: Device, body?: { softVersion?: string }) {
// //     // Ver24: DEV_INFO is the reader's start-up call, so if we had told it to
// //     // reboot (GET_BPARAM reboot:1) this is the proof it actually restarted.
// //     await this.clearDeliveredReboot(device);

// //     const reportedVersion = body?.softVersion;
// //     if (reportedVersion && reportedVersion !== device.reportedFirmwareVersion) {
// //       await device.update({
// //         reportedFirmwareVersion: reportedVersion,
// //         reportedFirmwareAt: new Date(),
// //         softVersion: reportedVersion,
// //       } as any);
// //       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //     }

// //     return wrap(
// //       {
// //         ...DEFAULT_DEVICE_CONFIG,
// //         ...((device.config as Record<string, unknown>) ?? {}),
// //         ...buildDeviceInfoExtras(device),
// //         disableState: device.status === "active" ? 0 : 1,
// //       },
// //       device,
// //     );
// //   }

// //   // Ver24 (GET_BPARAM adds "reboot"): every response now carries reboot 0/1.
// //   // The flag is read FRESH from MySQL (not from the 2-minute cached device
// //   // row) so an admin's click reaches the reader on its very next poll.
// //   async getBusinessParams(device: Device) {
// //     const reboot = await this.pendingRebootFlag(device);
// //     return this.buildBusinessParams(device, { reboot });
// //   }

// //   private async pendingRebootFlag(device: Device): Promise<0 | 1> {
// //     try {
// //       const row = await Device.findOne({
// //         where: { id: device.id },
// //         attributes: ["id", "rebootRequestedAt"],
// //       });
// //       const at = row?.rebootRequestedAt
// //         ? new Date(row.rebootRequestedAt).getTime()
// //         : null;
// //       if (!at || Date.now() - at > REBOOT_REQUEST_TTL_MS) return 0;

// //       // Stamp "delivered" only the first time; keep answering reboot:1 on
// //       // later polls until DEV_INFO proves the restart (a lost response must
// //       // not lose the reboot).
// //       await Device.update({ rebootSentAt: new Date() } as any, {
// //         where: { id: device.id, rebootSentAt: null } as any,
// //       });
// //       logger.warn(
// //         `[reader] telling device ${device.deviceId} to reboot (GET_BPARAM reboot:1)`,
// //       );
// //       return 1;
// //     } catch (err) {
// //       // Never let a reboot-flag problem break the reader's home screen.
// //       logger.error(
// //         `[reader] reboot flag lookup failed for ${device.deviceId}: ${(err as Error).message}`,
// //       );
// //       return 0;
// //     }
// //   }

// //   private async clearDeliveredReboot(device: Device) {
// //     try {
// //       const [n] = await Device.update(
// //         { rebootRequestedAt: null, rebootSentAt: null } as any,
// //         { where: { id: device.id, rebootSentAt: { [Op.ne]: null } } as any },
// //       );
// //       if (n > 0) {
// //         // The reader just restarted (its start-up DEV_INFO arrived): remember
// //         // when, so the Devices screen can say "Restarted 2m ago".
// //         markReaderRebooted(device.deviceId);
// //         await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //       }
// //     } catch (err) {
// //       logger.error(
// //         `[reader] clearing reboot flag failed for ${device.deviceId}: ${(err as Error).message}`,
// //       );
// //     }
// //   }

// //   private buildBusinessParams(device: Device, extra: { reboot: 0 | 1 }) {
// //     if (device.balanceCheckDevice === 1) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 1,
// //           scTmpId: "5",
// //           scTmpTxtId50: "Check your",
// //           scTmpTxtId51: "balance here",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 2) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 2,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Insert Tickets",
// //           scTmpTxtId01: "to Save",
// //           scTmpTxtId02: "",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 3) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 3,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Tap Your",
// //           scTmpTxtId01: "Card to Play",
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.vipPrice != null) {
// //       return wrap(
// //         {
// //           balanceCheckDevice: 0,
// //           scTmpId: "0",
// //           scTmpTxtId00: "Tap Your",
// //           scTmpTxtId01: "Card to Play",
// //           scTmpTxtId02: `Price:${device.price}`,
// //           scTmpTxtId03: `VIP:${device.vipPrice}`,
// //           ledLightColor: "0,0,0",
// //           ...extra,
// //         },
// //         device,
// //       );
// //     }

// //     return wrap(
// //       {
// //         balanceCheckDevice: 0,
// //         scTmpId: "0",
// //         scTmpTxtId00: "Tap Your",
// //         scTmpTxtId01: "Card to Play",
// //         scTmpTxtId02: `Price: ${device.price}`,
// //         scTmpTxtId03: "",
// //         ledLightColor: "0,0,0",
// //         ...extra,
// //       },
// //       device,
// //     );
// //   }

// //   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
// //     const card = await cardRepository.findByRfidForTenantWithCustomer(
// //       device.tenantId,
// //       body.cardNo,
// //     );

// //     if (!card) {
// //       return wrap(
// //         {
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD NOT",
// //           scTmpTxtId31: "FOUND",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     if (card.status === "blocked") {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name: resolveCardName(card),
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD",
// //           scTmpTxtId31: "BLOCKED",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     if (card.status !== "active") {
// //       return wrap(
// //         {
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "CARD NOT",
// //           scTmpTxtId31: "FOUND",
// //           scTmpTxtId32: "",
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     const name = resolveCardName(card);

// //     if (card.cardType !== "customer") {
// //       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "CARD",
// //             scTmpTxtId31: "EXPIRED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       const entitlement =
// //         await cardGameEntitlementRepository.findActiveForCardAndDevice(
// //           device.tenantId,
// //           card.id,
// //           device.id,
// //         );

// //       if (!entitlement) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "NOT",
// //             scTmpTxtId31: "AUTHORISED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       if (
// //         entitlement.maxPlays != null &&
// //         entitlement.playsUsed >= entitlement.maxPlays
// //       ) {
// //         return wrap(
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             cardNo: body.cardNo,
// //             name,
// //             authorisedToPlay: 0,
// //             scTmpId: "3",
// //             scTmpTxtId30: "LIMIT",
// //             scTmpTxtId31: "REACHED",
// //             scTmpTxtId32: "",
// //             ledLightColor: "255,0,0",
// //             displayTime: 5,
// //           },
// //           device,
// //         );
// //       }

// //       const display =
// //         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
// //       const playsRemaining =
// //         entitlement.maxPlays != null
// //           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
// //           : "Unlimited plays";

// //       // FIXED (Phase C7) - scTmpTxtId21 used to always be
// //       // display.sub ("Have fun Playing"), identical for every party
// //       // regardless of whose it was. A party card with a label now
// //       // shows that label here instead - "PARTY CARD" (scTmpTxtId20)
// //       // stays as the type indicator, this line becomes "whose".
// //       // Every other cardType (master/technician/soft_play_exit) is
// //       // completely unaffected - partyLabel is only ever set on a
// //       // "party" card in the first place.
// //       const subLine =
// //         card.cardType === "party" && card.partyLabel
// //           ? truncateForDevice(card.partyLabel)
// //           : display.sub;

// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name,
// //           authorisedToPlay: 1,
// //           scTmpId: "2",
// //           scTmpTxtId20: display.label,
// //           scTmpTxtId21: subLine,
// //           scTmpTxtId22: playsRemaining,
// //           ledLightColor: display.color,
// //           displayTime: 3,
// //         },
// //         device,
// //       );
// //     }

// //     if (device.balanceCheckDevice === 1) {
// //       // Template 6 only has 4 label/value slots, so TimePlay Balance
// //       // isn't shown on this one screen - it's still tracked and
// //       // visible everywhere else. "Points" wording used here (not
// //       // "Balance") since these are points, not currency.
// //       const totalPoints = (
// //         parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
// //       ).toFixed(2);
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: card.rfidUid,
// //           name,
// //           scTmpId: "6",
// //           scTmpTxtId60: "Main Points",
// //           scTmpTxtId61: `${card.mainBalance}`,
// //           scTmpTxtId62: "Bonus Points",
// //           scTmpTxtId63: `${card.bonusBalance}`,
// //           scTmpTxtId64: "Total Points",
// //           scTmpTxtId65: totalPoints,
// //           scTmpTxtId66: "Total Tickets",
// //           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
// //           ledLightColor: "0,255,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     const isVip = (card as any).Customer?.isVip === true;
// //     const price = effectivePrice(device, isVip);
// //     const available = parseFloat(card.totalBalance);
// //     const authorised = available >= price;
// //     const balanceAfterThisPlay = (available - price).toFixed(2);

// //     if (!authorised) {
// //       return wrap(
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           cardNo: body.cardNo,
// //           name,
// //           authorisedToPlay: 0,
// //           scTmpId: "3",
// //           scTmpTxtId30: "INSUFFICIENT",
// //           scTmpTxtId31: "POINTS",
// //           scTmpTxtId32: `Points: ${available}`,
// //           ledLightColor: "255,0,0",
// //           displayTime: 5,
// //         },
// //         device,
// //       );
// //     }

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         cardNo: body.cardNo,
// //         name,
// //         authorisedToPlay: 1,
// //         scTmpId: "2",
// //         scTmpTxtId20: "Have fun",
// //         scTmpTxtId21: "Playing",
// //         scTmpTxtId22: isVip
// //           ? `VIP Card Points: ${balanceAfterThisPlay}`
// //           : `Card Points: ${balanceAfterThisPlay}`,
// //         ledLightColor: "0,255,0",
// //         displayTime: 3,
// //       },
// //       device,
// //     );
// //   }

// //   // NEW - wrapper. If the reader's request is sent twice at nearly the same time
// //   // (e.g. it timed out and retried while the first one was still running), both
// //   // pass the referenceExists() check below, and the second one's INSERT is
// //   // rejected by the database's UNIQUE(tenant_id, reference_id) - its whole
// //   // transaction rolls back, so the money is still taken only ONCE, but the
// //   // reader used to get a 500 error. Now that one case is retried once: the
// //   // retry sees the first call's row, skips the deduction, and answers success.
// //   // Any other error is thrown exactly as before.
// //   async confirmPlay(
// //     device: Device,
// //     body: { cardNo: string; requestId: number; gameStatus: string },
// //   ) {
// //     try {
// //       return await this.confirmPlayOnce(device, body);
// //     } catch (err) {
// //       if (!isDuplicateKeyError(err)) throw err;
// //       return await this.confirmPlayOnce(device, body);
// //     }
// //   }

// //   // The original confirmPlay body - UNCHANGED, only renamed.
// //   private async confirmPlayOnce(
// //     device: Device,
// //     body: { cardNo: string; requestId: number; gameStatus: string },
// //   ) {
// //     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       device.tenantId,
// //       referenceId,
// //     );

// //     if (!alreadyProcessed && body.gameStatus === "0") {
// //       const cardRef = await cardRepository.findByRfidForTenant(
// //         device.tenantId,
// //         body.cardNo,
// //       );
// //       if (cardRef) {
// //         await sequelize.transaction(async (transaction: Transaction) => {
// //           const card = await cardRepository.findByIdForUpdate(
// //             device.tenantId,
// //             cardRef.id,
// //             transaction,
// //           );
// //           if (!card) return;

// //           if (card.cardType !== "customer") {
// //             const entitlement =
// //               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
// //                 device.tenantId,
// //                 card.id,
// //                 device.id,
// //                 transaction,
// //               );
// //             if (!entitlement) return;
// //             if (
// //               entitlement.maxPlays != null &&
// //               entitlement.playsUsed >= entitlement.maxPlays
// //             ) {
// //               return;
// //             }
// //             await cardGameEntitlementRepository.incrementPlaysUsed(
// //               entitlement.id,
// //               transaction,
// //             );

// //             await cardRepository.updateForTenant(
// //               device.tenantId,
// //               card.id,
// //               { lastPunchAt: new Date() } as any,
// //               { transaction },
// //             );

// //             await walletTransactionRepository.createWithinTransaction(
// //               device.tenantId,
// //               {
// //                 cardId: card.id,
// //                 locationId: device.locationId,
// //                 cashierId: null,
// //                 type: "deduct",
// //                 amountMain: "0.00",
// //                 amountBonus: "0.00",
// //                 amountTickets: 0,
// //                 discountPct: "0.00",
// //                 finalAmount: "0.00",
// //                 paymentMode: null,
// //                 packageId: null,
// //                 referenceId,
// //                 balanceAfterMain: card.mainBalance,
// //                 balanceAfterBonus: card.bonusBalance,
// //                 balanceAfterTickets: card.ticketBalance,
// //                 cardType: card.cardType,
// //                 deviceId: device.id,
// //               },
// //               transaction,
// //             );

// //             // FIXED (Phase C8) - a non-customer card (master,
// //             // technician, soft_play_exit, party) tapping a soft-play
// //             // device used to get NO timed session at all: this whole
// //             // branch returned before ever reaching the
// //             // SoftPlaySession.create() call further down, which only
// //             // the "customer" path below ever ran. Confirmed directly
// //             // by reading the control flow before this fix - a party
// //             // card's "2 hour soft play" was never actually timed.
// //             //
// //             // Duration genuinely comes from the PARTY now when this
// //             // card was issued for one (card.partyId set) and that
// //             // party specified a soft-play window - exactly what
// //             // "banate time hi bol sakte hain is party ka 2 ghante"
// //             // was asking for. Falls back to the device's own default
// //             // (same `softPlayDurationMinutes ?? 60` every customer
// //             // card already uses) for a master/technician card, or a
// //             // party card whose party didn't set an override.
// //             if (device.deviceType === "soft_play") {
// //               let durationMinutes: number | undefined;
// //               if (card.partyId) {
// //                 const party = await Party.findOne({
// //                   where: { id: card.partyId, tenantId: device.tenantId },
// //                   attributes: ["softPlayMinutes"],
// //                   transaction,
// //                 });
// //                 durationMinutes = party?.softPlayMinutes ?? undefined;
// //               }
// //               // Party time > reader's own setting > BRANCH default > 60.
// //               durationMinutes = resolveSoftPlayMinutes({
// //                 partyMinutes: durationMinutes,
// //                 deviceMinutes: (device.config as Record<string, unknown> | null)
// //                   ?.softPlayDurationMinutes,
// //                 branchMinutes: await loadBranchSoftPlayDefault(
// //                   device.tenantId,
// //                   device.locationId,
// //                   transaction,
// //                 ),
// //               });
// //               await SoftPlaySession.create(
// //                 {
// //                   tenantId: device.tenantId,
// //                   locationId: device.locationId,
// //                   deviceId: device.id,
// //                   cardId: card.id,
// //                   checkedInAt: new Date(),
// //                   durationMinutes: Number(durationMinutes),
// //                 } as any,
// //                 { transaction },
// //               );
// //             }
// //             return;
// //           }

// //           const customerRecord = card.customerId
// //             ? await Customer.findOne({
// //                 where: { id: card.customerId, tenantId: device.tenantId },
// //                 transaction,
// //               })
// //             : null;
// //           const isVip = customerRecord?.isVip === true;
// //           const price = effectivePrice(device, isVip);
// //           const currentMain = parseFloat(card.mainBalance);
// //           const currentBonus = parseFloat(card.bonusBalance);
// //           const mainUsed = Math.min(currentMain, price);
// //           const bonusUsed = price - mainUsed;
// //           const newMain = (currentMain - mainUsed).toFixed(2);
// //           const newBonus = (currentBonus - bonusUsed).toFixed(2);

// //           await cardRepository.updateForTenant(
// //             device.tenantId,
// //             card.id,
// //             {
// //               mainBalance: newMain,
// //               bonusBalance: newBonus,
// //               lastPunchAt: new Date(),
// //             } as any,
// //             { transaction },
// //           );

// //           await walletTransactionRepository.createWithinTransaction(
// //             device.tenantId,
// //             {
// //               cardId: card.id,
// //               locationId: device.locationId,
// //               cashierId: null,
// //               type: "deduct",
// //               amountMain: mainUsed.toFixed(2),
// //               amountBonus: bonusUsed.toFixed(2),
// //               amountTickets: 0,
// //               discountPct: "0.00",
// //               finalAmount: price.toFixed(2),
// //               paymentMode: null,
// //               packageId: null,
// //               referenceId,
// //               balanceAfterMain: newMain,
// //               balanceAfterBonus: newBonus,
// //               balanceAfterTickets: card.ticketBalance,
// //               cardType: card.cardType,
// //               deviceId: device.id,
// //             },
// //             transaction,
// //           );

// //           if (device.deviceType === "soft_play") {
// //             const durationMinutes = resolveSoftPlayMinutes({
// //               deviceMinutes: (device.config as Record<string, unknown> | null)
// //                 ?.softPlayDurationMinutes,
// //               branchMinutes: await loadBranchSoftPlayDefault(
// //                 device.tenantId,
// //                 device.locationId,
// //                 transaction,
// //               ),
// //             });
// //             await SoftPlaySession.create(
// //               {
// //                 tenantId: device.tenantId,
// //                 locationId: device.locationId,
// //                 deviceId: device.id,
// //                 cardId: card.id,
// //                 checkedInAt: new Date(),
// //                 durationMinutes: Number(durationMinutes),
// //               } as any,
// //               { transaction },
// //             );
// //           }
// //         });
// //       }
// //     }

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         confirmedSucces: 1,
// //       },
// //       device,
// //     );
// //   }

// //   // NEW - wrapper, same idea as confirmPlay above. Re-running the whole function
// //   // once is safe: the DeviceTicketEvent insert already tolerates duplicates,
// //   // deviceStockService.deductForWin() skips a reference it already applied
// //   // ("already_applied"), and the wallet credit is guarded by referenceExists().
// //   async winTickets(
// //     device: Device,
// //     body: {
// //       cardNo: string;
// //       requestId: number;
// //       ticketsWon: number;
// //       ticketType?: number;
// //     },
// //   ) {
// //     try {
// //       return await this.winTicketsOnce(device, body);
// //     } catch (err) {
// //       if (!isDuplicateKeyError(err)) throw err;
// //       return await this.winTicketsOnce(device, body);
// //     }
// //   }

// //   // The original winTickets body - UNCHANGED, only renamed.
// //   private async winTicketsOnce(
// //     device: Device,
// //     body: {
// //       cardNo: string;
// //       requestId: number;
// //       ticketsWon: number;
// //       ticketType?: number;
// //     },
// //   ) {
// //     // NEW - ALWAYS logged first, regardless of whether a card was
// //     // involved at all. See deviceTicketEvent.ts's own comment for the
// //     // full reasoning: per the vendor's own T12A/P08A HTTP API doc
// //     // (section 3.6, "Win Tickets"), a PHYSICAL ticket machine
// //     // (ticketType=1) sends cardNo as empty BY DESIGN - the reward is
// //     // the paper ticket itself, nothing to credit to a wallet at this
// //     // step. Before this table existed, that meant every physical-
// //     // ticket win vanished the instant it arrived: cardRef below would
// //     // be null, the whole crediting block was skipped, and NOTHING was
// //     // ever written anywhere to say it happened - the Game Report's
// //     // per-device ticket columns were silently missing every physical-
// //     // ticket machine's data, every single time. This is now the one
// //     // place that always remembers "this machine dispensed N tickets
// //     // just now", independent of the separate (and unaffected, see
// //     // below) question of whether to also credit a card's wallet.
// //     // Deduplicated by the table's own UNIQUE(device_id, request_id)
// //     // constraint - a retried/duplicate call is a harmless no-op, not
// //     // an error, exactly the same protection
// //     // wallet_transactions.reference_id already gives the E-ticket
// //     // path just below.
// //     try {
// //       await DeviceTicketEvent.create({
// //         tenantId: device.tenantId,
// //         deviceId: device.id,
// //         locationId: device.locationId,
// //         requestId: String(body.requestId),
// //         ticketsWon: body.ticketsWon,
// //         // FIXED (Ver23 vendor doc) - ticketType=2 now means "Gift",
// //         // a real, documented value, not an unexpected one - widened
// //         // from "0 | 1" so this isn't silently mistyped the moment a
// //         // Gift event comes in (the DB column itself is a plain
// //         // TINYINT with no enum constraint, so 2 was always storable;
// //         // this was purely a TypeScript-level undercount of what's
// //         // valid).
// //         ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
// //       });
// //     } catch (err: any) {
// //       if (err?.name !== "SequelizeUniqueConstraintError") {
// //         logger.error(
// //           "[ReaderGateway] WIN_TICKETS: failed to log device ticket event",
// //           {
// //             deviceId: device.deviceId,
// //             requestId: body.requestId,
// //             errorName: err?.name,
// //             errorMessage: err?.message,
// //           },
// //         );
// //       }
// //       // A unique-constraint hit means this exact event was already
// //       // logged (a genuine retry) - silently fine, nothing more to do
// //       // here. Any OTHER error is logged above but deliberately does
// //       // NOT stop the rest of this function - the device still needs
// //       // its normal response below regardless.
// //     }

// //     // NEW (Phase 3) - auto-deduct this device's own loaded ticket/
// //     // gift stock, if any is being tracked for it. Deliberately its
// //     // OWN try/catch, completely separate from the DeviceTicketEvent
// //     // one above - a problem here (a bad DB connection, an unexpected
// //     // data shape, anything) must NEVER stop or alter the response
// //     // sent back to the physical reader. The reader doesn't know or
// //     // care that this feature exists; it should behave identically
// //     // whether this call succeeds, no-ops ("not_tracked" - the normal
// //     // case for most devices), or fails outright.
// //     try {
// //       const deductionResult = await deviceStockService.deductForWin(
// //         device.tenantId,
// //         device.id,
// //         (body.ticketType as 0 | 1 | 2) ?? 1,
// //         body.ticketsWon,
// //         String(body.requestId),
// //       );
// //       if (deductionResult.reason === "ambiguous_multiple_items") {
// //         // Genuinely ambiguous, not a bug - see deviceStock.service.ts's
// //         // own comment on deductForWin. Logged so a manager can
// //         // reconcile this device's stock manually rather than it
// //         // silently drifting out of sync.
// //         logger.warn(
// //           "[ReaderGateway] WIN_TICKETS: device has more than one matching stock item loaded - could not auto-deduct, needs manual reconciliation",
// //           { deviceId: device.deviceId, requestId: body.requestId },
// //         );
// //       } else if (deductionResult.clamped) {
// //         // The device reported winning more than its tracked stock
// //         // actually had - deduction was floored at 0 rather than going
// //         // negative. Logged as a discrepancy to reconcile, not hidden.
// //         logger.warn(
// //           "[ReaderGateway] WIN_TICKETS: device stock ran out mid-deduction (clamped at 0) - reported win exceeded tracked stock",
// //           { deviceId: device.deviceId, requestId: body.requestId },
// //         );
// //       }
// //     } catch (err: any) {
// //       logger.error(
// //         "[ReaderGateway] WIN_TICKETS: device stock auto-deduct failed",
// //         {
// //           deviceId: device.deviceId,
// //           requestId: body.requestId,
// //           errorName: err?.name,
// //           errorMessage: err?.message,
// //         },
// //       );
// //       // Deliberately swallowed - see comment above. The reader's
// //       // response below must go out regardless of this failing.
// //     }

// //     // UNCHANGED below this point - the E-ticket (cardNo present)
// //     // wallet-crediting path, exactly as it worked before. A physical-
// //     // ticket win (cardRef null) still correctly skips this entirely -
// //     // that was never wrong on its own, the only real bug was that
// //     // NOTHING ELSE recorded the event when it did.
// //     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       device.tenantId,
// //       referenceId,
// //     );

// //     const cardRef = body.cardNo
// //       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
// //       : null;

// //     if (!alreadyProcessed && cardRef) {
// //       await sequelize.transaction(async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           device.tenantId,
// //           cardRef.id,
// //           transaction,
// //         );
// //         if (!card) return;

// //         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

// //         await cardRepository.updateForTenant(
// //           device.tenantId,
// //           card.id,
// //           { ticketBalance: newTicketBalance } as any,
// //           { transaction },
// //         );

// //         await walletTransactionRepository.createWithinTransaction(
// //           device.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: device.locationId,
// //             cashierId: null,
// //             type: "ticket_credit",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: body.ticketsWon,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId,
// //             balanceAfterMain: card.mainBalance,
// //             balanceAfterBonus: card.bonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //             deviceId: device.id,
// //             // FIXED (Ver23 vendor doc) - same widening as the
// //             // DeviceTicketEvent write above. In practice this branch
// //             // only ever runs for an E-ticket win (ticketType=0) since
// //             // ticketType=1/2 means cardNo arrives empty and cardRef
// //             // is null above, so this WalletTransaction never gets
// //             // created for those - but the type itself should still
// //             // reflect every value the device can legitimately send.
// //             ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
// //           },
// //           transaction,
// //         );
// //       });
// //     }

// //     const cardForResponse = body.cardNo
// //       ? await cardRepository.findByRfidForTenantWithCustomer(
// //           device.tenantId,
// //           body.cardNo,
// //         )
// //       : null;

// //     return wrap(
// //       {
// //         deviceId: device.deviceId,
// //         requestId: body.requestId,
// //         cardNo: body.cardNo,
// //         name: resolveCardName(cardForResponse),
// //         scTmpId: "4",
// //         scTmpTxtId40: "You Won",
// //         scTmpTxtId41: `${body.ticketsWon} Tickets`,
// //         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
// //         displayTime: 5,
// //       },
// //       device,
// //     );
// //   }

// //   async saveTicket(
// //     device: Device,
// //     body: { comment?: string; value: number; cardNo: string },
// //   ) {
// //     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
// //     const cardRef = await cardRepository.findByRfidForTenant(
// //       device.tenantId,
// //       body.cardNo,
// //     );
// //     let newTicketBalance = cardRef?.ticketBalance ?? 0;

// //     if (cardRef) {
// //       await sequelize.transaction(async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           device.tenantId,
// //           cardRef.id,
// //           transaction,
// //         );
// //         if (!card) return;

// //         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

// //         await cardRepository.updateForTenant(
// //           device.tenantId,
// //           card.id,
// //           { ticketBalance: newTicketBalance } as any,
// //           { transaction },
// //         );

// //         await walletTransactionRepository.createWithinTransaction(
// //           device.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: device.locationId,
// //             cashierId: null,
// //             type: "ticket_deposit",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: body.value,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId,
// //             balanceAfterMain: card.mainBalance,
// //             balanceAfterBonus: card.bonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //             deviceId: device.id,
// //           },
// //           transaction,
// //         );
// //       });
// //     }

// //     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
// //   }

// //   // §3.7 getDeviceTheme. Reads device.theme (populated by the
// //   // admin-side theme upload, not by this call) and reformats it into
// //   // the vendor's exact response shape. Also tells the reader whether
// //   // a firmware update is pending by comparing the version it reports
// //   // (ModuleVer) to whichever firmware row is currently marked
// //   // isCurrent.
// //   async getDeviceTheme(
// //     device: Device,
// //     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
// //   ) {
// //     const theme = (device.theme as Record<string, any>) ?? {};

// //     const currentFirmware = await DeviceFirmwareVersion.findOne({
// //       where: { isCurrent: true },
// //     });
// //     // FIXED - confirmed directly from a real device log that THIS
// //     // hardware never sends ModuleVer/ReaderVer here at all - it
// //     // reports its version in DEV_INFO's request instead (as
// //     // `softVersion`), which getDeviceInfo() now saves onto
// //     // device.reportedFirmwareVersion. Falling back to that saved
// //     // value means the update-check below still works for this
// //     // device's protocol variant, using whatever DEV_INFO most
// //     // recently recorded, instead of requiring every single
// //     // getDeviceTheme call to carry its own fresh copy.
// //     const deviceVersion =
// //       body.ModuleVer ?? body.ReaderVer ?? device.reportedFirmwareVersion;

// //     // Persists exactly what THIS physical device reports every time
// //     // it calls in - the only place in the system that learns the
// //     // reader's own live version (for hardware models that DO send it
// //     // here - see the DEV_INFO path above for the other kind).
// //     if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
// //       await device.update({
// //         reportedFirmwareVersion: deviceVersion,
// //         reportedFirmwareAt: new Date(),
// //       } as any);
// //       // NEW - this write happens INSIDE the reader-gateway's own hot
// //       // path (the device reporting its own firmware version), not
// //       // from the admin dashboard - so verifyDeviceSign.middleware.ts's
// //       // cached copy is now one write out of date too. Invalidate it
// //       // so the very next request for this device re-reads the fresh
// //       // row instead of waiting up to 2 minutes.
// //       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
// //     }

// //     // FIXED - compared the raw strings directly before ("Ver1.005a"
// //     // vs "1008"), which can NEVER match even for the exact same
// //     // firmware, let alone a genuinely different one - so this would
// //     // have flagged an update on literally every single call,
// //     // regardless of whether one was actually needed. Normalized on
// //     // both sides now (see normalizeVersion above) - "Ver1.005a" and
// //     // an uploaded "1005" correctly compare as the SAME version, and
// //     // only a genuine difference (e.g. against an uploaded "1008")
// //     // flags the update.
// //     const updateFirmware =
// //       currentFirmware &&
// //       deviceVersion &&
// //       normalizeVersion(deviceVersion) !==
// //         normalizeVersion(currentFirmware.version)
// //         ? 1
// //         : 0;

// //     const result: Record<string, unknown> = {
// //       soundTicket: theme.soundTicket ?? 1,
// //       soundCoin: theme.soundCoin ?? 1,
// //       idleAdState: theme.idleAdState ?? 0,
// //       idleAdInterval: theme.idleAdInterval ?? 3,
// //     };
// //     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
// //     if (theme.backImg || theme.frontColor) {
// //       result.back = {
// //         ...(theme.backImg ? { backImg: theme.backImg } : {}),
// //         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
// //       };
// //     }
// //     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
// //       result.imageList = theme.imageList
// //         .slice(0, 3)
// //         .map((img: any) => ({ path: img.path }));
// //     }
// //     if (updateFirmware) result.updateFirmware = 1;

// //     return wrap(result, device);
// //   }

// //   // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
// //   // stored value in device_theme_assets.cloudinaryUrl is now our own
// //   // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
// //   // that, not a raw S3 key), so this fetch() still works exactly as
// //   // before, just pointed at our own proxy instead of Cloudinary's
// //   // CDN. Not switched to a direct S3 SDK call - images are tiny
// //   // (under 100KB) so the extra proxy-hop costs nothing meaningful.
// //   // async downloadImg(params: {
// //   //   name: string;
// //   //   type: number;
// //   // }): Promise<{ buffer: Buffer; contentType: string } | null> {
// //   //   const asset = await DeviceThemeAsset.findOne({
// //   //     where: { filename: params.name },
// //   //   });
// //   //   if (!asset) return null;

// //   //   const res = await fetch(asset.cloudinaryUrl);
// //   //   if (!res.ok) return null;
// //   //   const arrayBuffer = await res.arrayBuffer();
// //   //   return {
// //   //     buffer: Buffer.from(arrayBuffer),
// //   //     contentType: res.headers.get("content-type") ?? "image/png",
// //   //   };
// //   // }
// //   // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
// //   // sends (it was previously ignored, so the full file was always
// //   // returned regardless of what chunk the device asked for). Still
// //   // fetches the whole asset once (images are tiny, <100KB, so this
// //   // costs nothing), then slices the buffer to the requested range and
// //   // reports totalSize separately so the controller can build a
// //   // correct Content-Range / X-File-Size for just that chunk.
// //   // async downloadImg(params: {
// //   //   name: string;
// //   //   type: number;
// //   //   offset: number;
// //   //   len: number;
// //   // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
// //   //   const asset = await DeviceThemeAsset.findOne({
// //   //     where: { filename: params.name },
// //   //   });
// //   //   if (!asset) return null;

// //   //   const res = await fetch(asset.cloudinaryUrl);
// //   //   if (!res.ok) return null;

// //   //   const fullBuffer = Buffer.from(await res.arrayBuffer());
// //   //   const totalSize = fullBuffer.length;

// //   //   const offset = params.offset > 0 ? params.offset : 0;
// //   //   const len = params.len > 0 ? params.len : totalSize - offset;
// //   //   const end = Math.min(offset + len, totalSize);

// //   //   return {
// //   //     buffer: fullBuffer.subarray(offset, end),
// //   //     contentType: res.headers.get("content-type") ?? "image/png",
// //   //     totalSize,
// //   //   };
// //   // }
// //   async downloadImg(params: {
// //     name: string;
// //     type: number;
// //     offset: number;
// //     len: number;
// //   }): Promise<{
// //     buffer: Buffer;
// //     contentType: string;
// //     totalSize: number;
// //   } | null> {
// //     const asset = await DeviceThemeAsset.findOne({
// //       where: { filename: params.name },
// //     });

// //     if (!asset) {
// //       return null;
// //     }

// //     // Reader sends offset + len for segmented image download.
// //     const offset = Number(params.offset);
// //     const len = Number(params.len);

// //     // Validate request values.
// //     if (
// //       !Number.isFinite(offset) ||
// //       !Number.isFinite(len) ||
// //       offset < 0 ||
// //       len <= 0
// //     ) {
// //       return null;
// //     }

// //     // Fetch the stored image.
// //     const response = await fetch(asset.cloudinaryUrl);

// //     if (!response.ok) {
// //       return null;
// //     }

// //     const fullBuffer = Buffer.from(await response.arrayBuffer());

// //     const totalSize = fullBuffer.length;

// //     // Requested offset is outside the file.
// //     if (offset >= totalSize) {
// //       return null;
// //     }

// //     const end = Math.min(offset + len, totalSize);

// //     const chunk = fullBuffer.subarray(offset, end);

// //     return {
// //       buffer: chunk,
// //       contentType: response.headers.get("content-type") ?? "image/png",
// //       totalSize,
// //     };
// //   }
// //   // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
// //   // SDK's GetObjectCommand, with Range passed straight through for
// //   // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
// //   // deviceFirmware.service.ts), not a fetchable URL like it did under
// //   // Cloudinary, so a plain fetch() would no longer work here.
// //   async getUpdateFile(params: {
// //     deviceId: string;
// //     currver: string;
// //     offset: number;
// //     len: number;
// //   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
// //     const firmware = await DeviceFirmwareVersion.findOne({
// //       where: { isCurrent: true },
// //     });
// //     if (!firmware) {
// //       logger.warn(`[ReaderGateway] getUpdateFile: no firmware marked current`, {
// //         deviceId: params.deviceId,
// //       });
// //       return null;
// //     }

// //     // FIXED - downloadImg (just above this function) already falls
// //     // back to "the rest of the file" when len isn't given
// //     // (`len > 0 ? len : totalSize - offset`) - getUpdateFile never
// //     // had that same fallback. A reader's FIRST call in a chunked
// //     // download is a plausible place for it to send len:0 while it
// //     // discovers the real file size - with the old code that produced
// //     // rangeEnd = offset + 0 - 1 = -1, i.e. a literally malformed
// //     // Range header (`bytes=0--1`). S3-compatible storage rejects a
// //     // header like that outright, which the catch block below used to
// //     // swallow completely silently - turning a real, diagnosable S3
// //     // error into an unexplained 404 the reader's firmware could only
// //     // ever report as a generic "download failed", with nothing in
// //     // this server's own logs to say why.
// //     const len =
// //       params.len > 0 ? params.len : firmware.fileSizeBytes - params.offset;
// //     const rangeEnd = params.offset + len - 1;

// //     if (len <= 0 || params.offset < 0 || rangeEnd >= firmware.fileSizeBytes) {
// //       logger.warn(`[ReaderGateway] getUpdateFile: invalid range requested`, {
// //         deviceId: params.deviceId,
// //         offset: params.offset,
// //         requestedLen: params.len,
// //         resolvedLen: len,
// //         fileSizeBytes: firmware.fileSizeBytes,
// //       });
// //       return null;
// //     }

// //     try {
// //       const result = await s3Client.send(
// //         new GetObjectCommand({
// //           Bucket: S3_BUCKET,
// //           Key: firmware.fileUrl, // holds the S3 key, not a URL
// //           Range: `bytes=${params.offset}-${rangeEnd}`,
// //         }),
// //       );
// //       const stream = result.Body as any;
// //       const chunks: Buffer[] = [];
// //       for await (const chunk of stream) chunks.push(chunk);
// //       return {
// //         buffer: Buffer.concat(chunks),
// //         totalSize: firmware.fileSizeBytes,
// //       };
// //     } catch (err: any) {
// //       // FIXED - this used to be `catch { return null; }`, discarding
// //       // the actual S3 error entirely. Whatever the real cause is
// //       // (wrong bucket, object genuinely missing at this key, expired/
// //       // wrong credentials, a permissions issue) is now visible in the
// //       // server's own logs on the very next failed attempt, instead of
// //       // the only evidence being a vague "download failed" on the
// //       // physical device with nothing to go on here.
// //       logger.error(`[ReaderGateway] getUpdateFile: S3 fetch failed`, {
// //         deviceId: params.deviceId,
// //         bucket: S3_BUCKET,
// //         key: firmware.fileUrl,
// //         range: `bytes=${params.offset}-${rangeEnd}`,
// //         errorName: err?.name,
// //         errorMessage: err?.message,
// //       });
// //       return null;
// //     }
// //   }
// // }

// // export default new ReaderGatewayService();

// // src/services/readerGateway.service.ts
// import { Op, Transaction } from "sequelize";
// import redis from "../config/redis";
// import sequelize from "../db/models/sequelize";
// import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// import { markReaderRebooted } from "../utils/readerPresence.util";
// import SoftPlaySession from "../db/models/softPlaySession";
// import Customer from "../db/models/customer";
// import Party from "../db/models/party";
// import {
//   loadBranchSoftPlayDefault,
//   resolveSoftPlayMinutes,
// } from "../utils/softPlayDuration.util";
// import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// import logger from "../config/logger.config";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import { signResponseResult } from "../utils/helpers/sign.helper";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// import { GetObjectCommand } from "@aws-sdk/client-s3";
// import s3Client, { S3_BUCKET } from "../config/s3.config";
// // NEW (Phase 3, per-device ticket/gift stock) - winTickets() below
// // calls this to auto-deduct the device's own loaded stock whenever a
// // customer wins tickets/a gift from it.
// import deviceStockService from "./devicestock.service";
// import {
//   releaseHold,
//   reserveHold,
//   splitDeduction,
//   toPaise,
// } from "./readerBalanceGuard";

// const DEFAULT_DEVICE_CONFIG = {
//   scErrorTxtId0: "OUT OF",
//   scErrorTxtId1: "ORDER",
//   disableState: 0,
//   inputPolarity: 1,
//   inputPulseWidth: 50,
//   inputSpeed: 4,
//   outputPolarity: 1,
//   ouputPulseWidth: 40,
//   outputSpeed: 4,
//   toLastUser: 1,
//   hopperTimeout: 40,
//   rfidTapDelay: 5000,
//   maximumPoints: 10000,
// };

// const GAME_CARD_DISPLAY: Record<
//   "master" | "technician" | "soft_play_exit" | "party",
//   { label: string; sub: string; color: string }
// > = {
//   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
//   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
//   soft_play_exit: {
//     label: "GATE ACCESS",
//     sub: "Have a great time",
//     color: "0,255,255",
//   },
//   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// };

// // NEW - true when MySQL rejected an insert because the same row already exists
// // (here: wallet_transactions UNIQUE(tenant_id, reference_id)). Used only by the
// // confirmPlay / winTickets retry wrappers below.
// function isDuplicateKeyError(err: any): boolean {
//   return (
//     err?.name === "SequelizeUniqueConstraintError" ||
//     err?.parent?.code === "ER_DUP_ENTRY" ||
//     err?.original?.code === "ER_DUP_ENTRY" ||
//     err?.parent?.errno === 1062
//   );
// }

// function wrap(result: Record<string, unknown>, device: Device) {
//   const timestamp = Date.now();
//   return {
//     return_code: 0,
//     return_msg: "",
//     result,
//     timestamp,
//     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
//   };
// }

// // FIXED (Phase C7) - a party card has no Customer at all
// // (customerId is always null for a non-"customer" cardType), so this
// // always returned undefined for one, and the device's own screen
// // showed nothing but a generic "PARTY CARD" label - the same text
// // for every single party, with no way to tell whose. Falls back to
// // the card's own partyLabel now - the short name the manager typed
// // in when the party was created (party.service.ts / issueGameCard).
// function resolveCardName(card: any): string | undefined {
//   return card?.Customer?.name ?? card?.partyLabel ?? undefined;
// }

// // Device screens appear to have a tight character budget per line
// // (unconfirmed on real hardware - truncating defensively here rather
// // than risking a cut-off, garbled label). Verify the actual limit on
// // a real reader and adjust this if there's more room than assumed.
// const DEVICE_LABEL_MAX_CHARS = 16;
// function truncateForDevice(label: string): string {
//   return label.length > DEVICE_LABEL_MAX_CHARS
//     ? label.slice(0, DEVICE_LABEL_MAX_CHARS)
//     : label;
// }

// function effectivePrice(device: Device, isVip: boolean): number {
//   if (isVip && device.vipPrice != null) {
//     return parseFloat(device.vipPrice);
//   }
//   return parseFloat(device.price);
// }

// // NEW - this hardware's own version string, confirmed directly from
// // a real device log, looks like "Ver1.005a" - a "Ver" prefix, a dot,
// // and a trailing revision letter - while a version uploaded through
// // the admin panel (deviceFirmware.service.ts's uploadNewVersion) is
// // just typed in as a plain number like "1008". These can never match
// // with a literal string comparison even when they genuinely mean the
// // same firmware. Strips everything but digits and dots, then removes
// // the dots too, so "Ver1.005a" -> "1005" - matching the plain
// // 4-digit convention confirmed directly from this tenant's own
// // upload ("1008" for the version they're trying to push, and this
// // exact device's "Ver1.005a" matching the "1005" they said it's
// // currently on). Left as a best-effort normalization, not a strict
// // parser, since no vendor spec for every possible format was
// // available - safe either way, because a version string that fails
// // to normalize usefully just won't match the stored one, which only
// // means "no update flagged" rather than anything worse.
// function normalizeVersion(raw: string): string {
//   return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
// }

// // NEW (Ver23, 2026-09-29 vendor doc) - DEV_INFO's response now also
// // reports the device's own configured name back to the reader as
// // "DeviceName" (the vendor doc's own example: "DeviceName":"Bowling
// // Alley"). device.name already exists and is always set
// // (allowNull: false on the model), so this is a pure addition - no
// // migration, no new column, just one more field in the response.
// function buildDeviceInfoExtras(device: Device) {
//   return {
//     ticketType: device.ticketType ?? 1,
//     DBPInterval: device.dbpInterval ?? 60,
//     numberOfPulses: device.numberOfPulses ?? 1,
//     DeviceName: device.name,
//   };
// }

// class ReaderGatewayService {
//   getTime() {
//     return {
//       return_code: 0,
//       return_msg: "",
//       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
//       timestamp: Date.now(),
//     };
//   }

//   // FIXED - this device's actual hardware (confirmed directly from a
//   // real log: DEV_INFO's own REQUEST body carries
//   // `softVersion: "Ver1.005a"") reports its firmware version HERE,
//   // not in getDeviceTheme's ModuleVer/ReaderVer the way some other
//   // models apparently do. This value was being read off the request
//   // and then completely discarded - never written to
//   // device.reportedFirmwareVersion (which already existed as a
//   // column, confirmed empty/null for every device that only ever
//   // calls DEV_INFO) or to device.softVersion (a separate, older
//   // column with the same intent). Both are populated now, mirroring
//   // the exact same "only write + invalidate cache if it actually
//   // changed" pattern getDeviceTheme already used for ModuleVer.
//   async getDeviceInfo(device: Device, body?: { softVersion?: string }) {
//     // Ver24: DEV_INFO is the reader's start-up call, so if we had told it to
//     // reboot (GET_BPARAM reboot:1) this is the proof it actually restarted.
//     await this.clearDeliveredReboot(device);

//     const reportedVersion = body?.softVersion;
//     if (reportedVersion && reportedVersion !== device.reportedFirmwareVersion) {
//       await device.update({
//         reportedFirmwareVersion: reportedVersion,
//         reportedFirmwareAt: new Date(),
//         softVersion: reportedVersion,
//       } as any);
//       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//     }

//     return wrap(
//       {
//         ...DEFAULT_DEVICE_CONFIG,
//         ...((device.config as Record<string, unknown>) ?? {}),
//         ...buildDeviceInfoExtras(device),
//         disableState: device.status === "active" ? 0 : 1,
//       },
//       device,
//     );
//   }

//   // Ver24 (GET_BPARAM adds "reboot"): every response now carries reboot 0/1.
//   // The flag is read FRESH from MySQL (not from the 2-minute cached device
//   // row) so an admin's click reaches the reader on its very next poll.
//   async getBusinessParams(device: Device) {
//     const reboot = await this.pendingRebootFlag(device);
//     return this.buildBusinessParams(device, { reboot });
//   }

//   private async pendingRebootFlag(device: Device): Promise<0 | 1> {
//     try {
//       const row = await Device.findOne({
//         where: { id: device.id },
//         attributes: ["id", "rebootRequestedAt"],
//       });
//       const at = row?.rebootRequestedAt
//         ? new Date(row.rebootRequestedAt).getTime()
//         : null;
//       if (!at || Date.now() - at > REBOOT_REQUEST_TTL_MS) return 0;

//       // Stamp "delivered" only the first time; keep answering reboot:1 on
//       // later polls until DEV_INFO proves the restart (a lost response must
//       // not lose the reboot).
//       await Device.update({ rebootSentAt: new Date() } as any, {
//         where: { id: device.id, rebootSentAt: null } as any,
//       });
//       logger.warn(
//         `[reader] telling device ${device.deviceId} to reboot (GET_BPARAM reboot:1)`,
//       );
//       return 1;
//     } catch (err) {
//       // Never let a reboot-flag problem break the reader's home screen.
//       logger.error(
//         `[reader] reboot flag lookup failed for ${device.deviceId}: ${(err as Error).message}`,
//       );
//       return 0;
//     }
//   }

//   private async clearDeliveredReboot(device: Device) {
//     try {
//       const [n] = await Device.update(
//         { rebootRequestedAt: null, rebootSentAt: null } as any,
//         { where: { id: device.id, rebootSentAt: { [Op.ne]: null } } as any },
//       );
//       if (n > 0) {
//         // The reader just restarted (its start-up DEV_INFO arrived): remember
//         // when, so the Devices screen can say "Restarted 2m ago".
//         markReaderRebooted(device.deviceId);
//         await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//       }
//     } catch (err) {
//       logger.error(
//         `[reader] clearing reboot flag failed for ${device.deviceId}: ${(err as Error).message}`,
//       );
//     }
//   }

//   private buildBusinessParams(device: Device, extra: { reboot: 0 | 1 }) {
//     if (device.balanceCheckDevice === 1) {
//       return wrap(
//         {
//           balanceCheckDevice: 1,
//           scTmpId: "5",
//           scTmpTxtId50: "Check your",
//           scTmpTxtId51: "balance here",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 2) {
//       return wrap(
//         {
//           balanceCheckDevice: 2,
//           scTmpId: "0",
//           scTmpTxtId00: "Insert Tickets",
//           scTmpTxtId01: "to Save",
//           scTmpTxtId02: "",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 3) {
//       return wrap(
//         {
//           balanceCheckDevice: 3,
//           scTmpId: "0",
//           scTmpTxtId00: "Tap Your",
//           scTmpTxtId01: "Card to Play",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.vipPrice != null) {
//       return wrap(
//         {
//           balanceCheckDevice: 0,
//           scTmpId: "0",
//           scTmpTxtId00: "Tap Your",
//           scTmpTxtId01: "Card to Play",
//           scTmpTxtId02: `Price:${device.price}`,
//           scTmpTxtId03: `VIP:${device.vipPrice}`,
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     return wrap(
//       {
//         balanceCheckDevice: 0,
//         scTmpId: "0",
//         scTmpTxtId00: "Tap Your",
//         scTmpTxtId01: "Card to Play",
//         scTmpTxtId02: `Price: ${device.price}`,
//         scTmpTxtId03: "",
//         ledLightColor: "0,0,0",
//         ...extra,
//       },
//       device,
//     );
//   }

//   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
//     const card = await cardRepository.findByRfidForTenantWithCustomer(
//       device.tenantId,
//       body.cardNo,
//     );

//     if (!card) {
//       return wrap(
//         {
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD NOT",
//           scTmpTxtId31: "FOUND",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     if (card.status === "blocked") {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name: resolveCardName(card),
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD",
//           scTmpTxtId31: "BLOCKED",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     if (card.status !== "active") {
//       return wrap(
//         {
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD NOT",
//           scTmpTxtId31: "FOUND",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const name = resolveCardName(card);

//     if (card.cardType !== "customer") {
//       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "CARD",
//             scTmpTxtId31: "EXPIRED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       const entitlement =
//         await cardGameEntitlementRepository.findActiveForCardAndDevice(
//           device.tenantId,
//           card.id,
//           device.id,
//         );

//       if (!entitlement) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "NOT",
//             scTmpTxtId31: "AUTHORISED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       if (
//         entitlement.maxPlays != null &&
//         entitlement.playsUsed >= entitlement.maxPlays
//       ) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "LIMIT",
//             scTmpTxtId31: "REACHED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       const display =
//         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
//       const playsRemaining =
//         entitlement.maxPlays != null
//           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
//           : "Unlimited plays";

//       // FIXED (Phase C7) - scTmpTxtId21 used to always be
//       // display.sub ("Have fun Playing"), identical for every party
//       // regardless of whose it was. A party card with a label now
//       // shows that label here instead - "PARTY CARD" (scTmpTxtId20)
//       // stays as the type indicator, this line becomes "whose".
//       // Every other cardType (master/technician/soft_play_exit) is
//       // completely unaffected - partyLabel is only ever set on a
//       // "party" card in the first place.
//       const subLine =
//         card.cardType === "party" && card.partyLabel
//           ? truncateForDevice(card.partyLabel)
//           : display.sub;

//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 1,
//           scTmpId: "2",
//           scTmpTxtId20: display.label,
//           scTmpTxtId21: subLine,
//           scTmpTxtId22: playsRemaining,
//           ledLightColor: display.color,
//           displayTime: 3,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 1) {
//       // Template 6 only has 4 label/value slots, so TimePlay Balance
//       // isn't shown on this one screen - it's still tracked and
//       // visible everywhere else. "Points" wording used here (not
//       // "Balance") since these are points, not currency.
//       const totalPoints = (
//         parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
//       ).toFixed(2);
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: card.rfidUid,
//           name,
//           scTmpId: "6",
//           scTmpTxtId60: "Main Points",
//           scTmpTxtId61: `${card.mainBalance}`,
//           scTmpTxtId62: "Bonus Points",
//           scTmpTxtId63: `${card.bonusBalance}`,
//           scTmpTxtId64: "Total Points",
//           scTmpTxtId65: totalPoints,
//           scTmpTxtId66: "Total Tickets",
//           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
//           ledLightColor: "0,255,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const isVip = (card as any).Customer?.isVip === true;
//     const price = effectivePrice(device, isVip);
//     const available = parseFloat(card.totalBalance);
//     let authorised = available >= price;
//     // NEW - hold the price while this play is in flight (swipe -> confirm),
//     // so a second reader can't authorise against the same money.
//     let heldByOthers = 0;
//     if (authorised && price > 0) {
//       const hold = await reserveHold(
//         device.tenantId,
//         body.cardNo,
//         `${device.deviceId}-${body.requestId}`,
//         toPaise(price),
//         toPaise(available),
//       );
//       if (!hold.ok) {
//         authorised = false;
//         heldByOthers = hold.heldPaise / 100;
//       }
//     }
//     const balanceAfterThisPlay = (available - price).toFixed(2);

//     if (!authorised) {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "INSUFFICIENT",
//           scTmpTxtId31: "POINTS",
//           scTmpTxtId32: `Points: ${(available - heldByOthers).toFixed(2)}`,
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name,
//         authorisedToPlay: 1,
//         scTmpId: "2",
//         scTmpTxtId20: "Have fun",
//         scTmpTxtId21: "Playing",
//         scTmpTxtId22: isVip
//           ? `VIP Card Points: ${balanceAfterThisPlay}`
//           : `Card Points: ${balanceAfterThisPlay}`,
//         ledLightColor: "0,255,0",
//         displayTime: 3,
//       },
//       device,
//     );
//   }

//   // NEW - wrapper. If the reader's request is sent twice at nearly the same time
//   // (e.g. it timed out and retried while the first one was still running), both
//   // pass the referenceExists() check below, and the second one's INSERT is
//   // rejected by the database's UNIQUE(tenant_id, reference_id) - its whole
//   // transaction rolls back, so the money is still taken only ONCE, but the
//   // reader used to get a 500 error. Now that one case is retried once: the
//   // retry sees the first call's row, skips the deduction, and answers success.
//   // Any other error is thrown exactly as before.
//   async confirmPlay(
//     device: Device,
//     body: { cardNo: string; requestId: number; gameStatus: string },
//   ) {
//     try {
//       try {
//         return await this.confirmPlayOnce(device, body);
//       } catch (err) {
//         if (!isDuplicateKeyError(err)) throw err;
//         return await this.confirmPlayOnce(device, body);
//       }
//     } finally {
//       // NEW - the money is deducted (or the play failed): drop the hold.
//       await releaseHold(
//         device.tenantId,
//         body.cardNo,
//         `${device.deviceId}-${body.requestId}`,
//       );
//     }
//   }

//   // The original confirmPlay body - UNCHANGED, only renamed.
//   private async confirmPlayOnce(
//     device: Device,
//     body: { cardNo: string; requestId: number; gameStatus: string },
//   ) {
//     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

//     if (!alreadyProcessed && body.gameStatus === "0") {
//       const cardRef = await cardRepository.findByRfidForTenant(
//         device.tenantId,
//         body.cardNo,
//       );
//       if (cardRef) {
//         await sequelize.transaction(async (transaction: Transaction) => {
//           const card = await cardRepository.findByIdForUpdate(
//             device.tenantId,
//             cardRef.id,
//             transaction,
//           );
//           if (!card) return;

//           if (card.cardType !== "customer") {
//             const entitlement =
//               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
//                 device.tenantId,
//                 card.id,
//                 device.id,
//                 transaction,
//               );
//             if (!entitlement) return;
//             if (
//               entitlement.maxPlays != null &&
//               entitlement.playsUsed >= entitlement.maxPlays
//             ) {
//               return;
//             }
//             await cardGameEntitlementRepository.incrementPlaysUsed(
//               entitlement.id,
//               transaction,
//             );

//             await cardRepository.updateForTenant(
//               device.tenantId,
//               card.id,
//               { lastPunchAt: new Date() } as any,
//               { transaction },
//             );

//             await walletTransactionRepository.createWithinTransaction(
//               device.tenantId,
//               {
//                 cardId: card.id,
//                 locationId: device.locationId,
//                 cashierId: null,
//                 type: "deduct",
//                 amountMain: "0.00",
//                 amountBonus: "0.00",
//                 amountTickets: 0,
//                 discountPct: "0.00",
//                 finalAmount: "0.00",
//                 paymentMode: null,
//                 packageId: null,
//                 referenceId,
//                 balanceAfterMain: card.mainBalance,
//                 balanceAfterBonus: card.bonusBalance,
//                 balanceAfterTickets: card.ticketBalance,
//                 cardType: card.cardType,
//                 deviceId: device.id,
//               },
//               transaction,
//             );

//             // FIXED (Phase C8) - a non-customer card (master,
//             // technician, soft_play_exit, party) tapping a soft-play
//             // device used to get NO timed session at all: this whole
//             // branch returned before ever reaching the
//             // SoftPlaySession.create() call further down, which only
//             // the "customer" path below ever ran. Confirmed directly
//             // by reading the control flow before this fix - a party
//             // card's "2 hour soft play" was never actually timed.
//             //
//             // Duration genuinely comes from the PARTY now when this
//             // card was issued for one (card.partyId set) and that
//             // party specified a soft-play window - exactly what
//             // "banate time hi bol sakte hain is party ka 2 ghante"
//             // was asking for. Falls back to the device's own default
//             // (same `softPlayDurationMinutes ?? 60` every customer
//             // card already uses) for a master/technician card, or a
//             // party card whose party didn't set an override.
//             if (device.deviceType === "soft_play") {
//               let durationMinutes: number | undefined;
//               if (card.partyId) {
//                 const party = await Party.findOne({
//                   where: { id: card.partyId, tenantId: device.tenantId },
//                   attributes: ["softPlayMinutes"],
//                   transaction,
//                 });
//                 durationMinutes = party?.softPlayMinutes ?? undefined;
//               }
//               // Party time > reader's own setting > BRANCH default > 60.
//               durationMinutes = resolveSoftPlayMinutes({
//                 partyMinutes: durationMinutes,
//                 deviceMinutes: (device.config as Record<string, unknown> | null)
//                   ?.softPlayDurationMinutes,
//                 branchMinutes: await loadBranchSoftPlayDefault(
//                   device.tenantId,
//                   device.locationId,
//                   transaction,
//                 ),
//               });
//               await SoftPlaySession.create(
//                 {
//                   tenantId: device.tenantId,
//                   locationId: device.locationId,
//                   deviceId: device.id,
//                   cardId: card.id,
//                   checkedInAt: new Date(),
//                   durationMinutes: Number(durationMinutes),
//                 } as any,
//                 { transaction },
//               );
//             }
//             return;
//           }

//           const customerRecord = card.customerId
//             ? await Customer.findOne({
//                 where: { id: card.customerId, tenantId: device.tenantId },
//                 transaction,
//               })
//             : null;
//           const isVip = customerRecord?.isVip === true;
//           const price = effectivePrice(device, isVip);
//           // FIXED - never take more than the card holds (balance stops at 0,
//           // it used to go negative when two plays were authorised together).
//           const split = splitDeduction(card.mainBalance, card.bonusBalance, price);
//           const { mainUsed, bonusUsed, newMain, newBonus } = split;
//           if (split.shortfall > 0) {
//             logger.warn(
//               `[reader-shortfall] card ${card.rfidUid} device ${device.deviceId} price ${price} paid ${split.paid} shortfall ${split.shortfall} ref ${referenceId}`,
//             );
//           }

//           await cardRepository.updateForTenant(
//             device.tenantId,
//             card.id,
//             {
//               mainBalance: newMain,
//               bonusBalance: newBonus,
//               lastPunchAt: new Date(),
//             } as any,
//             { transaction },
//           );

//           await walletTransactionRepository.createWithinTransaction(
//             device.tenantId,
//             {
//               cardId: card.id,
//               locationId: device.locationId,
//               cashierId: null,
//               type: "deduct",
//               amountMain: mainUsed.toFixed(2),
//               amountBonus: bonusUsed.toFixed(2),
//               amountTickets: 0,
//               discountPct: "0.00",
//               finalAmount: split.paid.toFixed(2),
//               paymentMode: null,
//               packageId: null,
//               referenceId,
//               balanceAfterMain: newMain,
//               balanceAfterBonus: newBonus,
//               balanceAfterTickets: card.ticketBalance,
//               cardType: card.cardType,
//               deviceId: device.id,
//             },
//             transaction,
//           );

//           if (device.deviceType === "soft_play") {
//             const durationMinutes = resolveSoftPlayMinutes({
//               deviceMinutes: (device.config as Record<string, unknown> | null)
//                 ?.softPlayDurationMinutes,
//               branchMinutes: await loadBranchSoftPlayDefault(
//                 device.tenantId,
//                 device.locationId,
//                 transaction,
//               ),
//             });
//             await SoftPlaySession.create(
//               {
//                 tenantId: device.tenantId,
//                 locationId: device.locationId,
//                 deviceId: device.id,
//                 cardId: card.id,
//                 checkedInAt: new Date(),
//                 durationMinutes: Number(durationMinutes),
//               } as any,
//               { transaction },
//             );
//           }
//         });
//       }
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         confirmedSucces: 1,
//       },
//       device,
//     );
//   }

//   // NEW - wrapper, same idea as confirmPlay above. Re-running the whole function
//   // once is safe: the DeviceTicketEvent insert already tolerates duplicates,
//   // deviceStockService.deductForWin() skips a reference it already applied
//   // ("already_applied"), and the wallet credit is guarded by referenceExists().
//   async winTickets(
//     device: Device,
//     body: {
//       cardNo: string;
//       requestId: number;
//       ticketsWon: number;
//       ticketType?: number;
//     },
//   ) {
//     try {
//       return await this.winTicketsOnce(device, body);
//     } catch (err) {
//       if (!isDuplicateKeyError(err)) throw err;
//       return await this.winTicketsOnce(device, body);
//     }
//   }

//   // The original winTickets body - UNCHANGED, only renamed.
//   private async winTicketsOnce(
//     device: Device,
//     body: {
//       cardNo: string;
//       requestId: number;
//       ticketsWon: number;
//       ticketType?: number;
//     },
//   ) {
//     // NEW - ALWAYS logged first, regardless of whether a card was
//     // involved at all. See deviceTicketEvent.ts's own comment for the
//     // full reasoning: per the vendor's own T12A/P08A HTTP API doc
//     // (section 3.6, "Win Tickets"), a PHYSICAL ticket machine
//     // (ticketType=1) sends cardNo as empty BY DESIGN - the reward is
//     // the paper ticket itself, nothing to credit to a wallet at this
//     // step. Before this table existed, that meant every physical-
//     // ticket win vanished the instant it arrived: cardRef below would
//     // be null, the whole crediting block was skipped, and NOTHING was
//     // ever written anywhere to say it happened - the Game Report's
//     // per-device ticket columns were silently missing every physical-
//     // ticket machine's data, every single time. This is now the one
//     // place that always remembers "this machine dispensed N tickets
//     // just now", independent of the separate (and unaffected, see
//     // below) question of whether to also credit a card's wallet.
//     // Deduplicated by the table's own UNIQUE(device_id, request_id)
//     // constraint - a retried/duplicate call is a harmless no-op, not
//     // an error, exactly the same protection
//     // wallet_transactions.reference_id already gives the E-ticket
//     // path just below.
//     try {
//       await DeviceTicketEvent.create({
//         tenantId: device.tenantId,
//         deviceId: device.id,
//         locationId: device.locationId,
//         requestId: String(body.requestId),
//         ticketsWon: body.ticketsWon,
//         // FIXED (Ver23 vendor doc) - ticketType=2 now means "Gift",
//         // a real, documented value, not an unexpected one - widened
//         // from "0 | 1" so this isn't silently mistyped the moment a
//         // Gift event comes in (the DB column itself is a plain
//         // TINYINT with no enum constraint, so 2 was always storable;
//         // this was purely a TypeScript-level undercount of what's
//         // valid).
//         ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
//       });
//     } catch (err: any) {
//       if (err?.name !== "SequelizeUniqueConstraintError") {
//         logger.error(
//           "[ReaderGateway] WIN_TICKETS: failed to log device ticket event",
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             errorName: err?.name,
//             errorMessage: err?.message,
//           },
//         );
//       }
//       // A unique-constraint hit means this exact event was already
//       // logged (a genuine retry) - silently fine, nothing more to do
//       // here. Any OTHER error is logged above but deliberately does
//       // NOT stop the rest of this function - the device still needs
//       // its normal response below regardless.
//     }

//     // NEW (Phase 3) - auto-deduct this device's own loaded ticket/
//     // gift stock, if any is being tracked for it. Deliberately its
//     // OWN try/catch, completely separate from the DeviceTicketEvent
//     // one above - a problem here (a bad DB connection, an unexpected
//     // data shape, anything) must NEVER stop or alter the response
//     // sent back to the physical reader. The reader doesn't know or
//     // care that this feature exists; it should behave identically
//     // whether this call succeeds, no-ops ("not_tracked" - the normal
//     // case for most devices), or fails outright.
//     try {
//       const deductionResult = await deviceStockService.deductForWin(
//         device.tenantId,
//         device.id,
//         (body.ticketType as 0 | 1 | 2) ?? 1,
//         body.ticketsWon,
//         String(body.requestId),
//       );
//       if (deductionResult.reason === "ambiguous_multiple_items") {
//         // Genuinely ambiguous, not a bug - see deviceStock.service.ts's
//         // own comment on deductForWin. Logged so a manager can
//         // reconcile this device's stock manually rather than it
//         // silently drifting out of sync.
//         logger.warn(
//           "[ReaderGateway] WIN_TICKETS: device has more than one matching stock item loaded - could not auto-deduct, needs manual reconciliation",
//           { deviceId: device.deviceId, requestId: body.requestId },
//         );
//       } else if (deductionResult.clamped) {
//         // The device reported winning more than its tracked stock
//         // actually had - deduction was floored at 0 rather than going
//         // negative. Logged as a discrepancy to reconcile, not hidden.
//         logger.warn(
//           "[ReaderGateway] WIN_TICKETS: device stock ran out mid-deduction (clamped at 0) - reported win exceeded tracked stock",
//           { deviceId: device.deviceId, requestId: body.requestId },
//         );
//       }
//     } catch (err: any) {
//       logger.error(
//         "[ReaderGateway] WIN_TICKETS: device stock auto-deduct failed",
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           errorName: err?.name,
//           errorMessage: err?.message,
//         },
//       );
//       // Deliberately swallowed - see comment above. The reader's
//       // response below must go out regardless of this failing.
//     }

//     // UNCHANGED below this point - the E-ticket (cardNo present)
//     // wallet-crediting path, exactly as it worked before. A physical-
//     // ticket win (cardRef null) still correctly skips this entirely -
//     // that was never wrong on its own, the only real bug was that
//     // NOTHING ELSE recorded the event when it did.
//     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

//     const cardRef = body.cardNo
//       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
//       : null;

//     if (!alreadyProcessed && cardRef) {
//       await sequelize.transaction(async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           device.tenantId,
//           cardRef.id,
//           transaction,
//         );
//         if (!card) return;

//         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

//         await cardRepository.updateForTenant(
//           device.tenantId,
//           card.id,
//           { ticketBalance: newTicketBalance } as any,
//           { transaction },
//         );

//         await walletTransactionRepository.createWithinTransaction(
//           device.tenantId,
//           {
//             cardId: card.id,
//             locationId: device.locationId,
//             cashierId: null,
//             type: "ticket_credit",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: body.ticketsWon,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId,
//             balanceAfterMain: card.mainBalance,
//             balanceAfterBonus: card.bonusBalance,
//             balanceAfterTickets: newTicketBalance,
//             deviceId: device.id,
//             // FIXED (Ver23 vendor doc) - same widening as the
//             // DeviceTicketEvent write above. In practice this branch
//             // only ever runs for an E-ticket win (ticketType=0) since
//             // ticketType=1/2 means cardNo arrives empty and cardRef
//             // is null above, so this WalletTransaction never gets
//             // created for those - but the type itself should still
//             // reflect every value the device can legitimately send.
//             ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
//           },
//           transaction,
//         );
//       });
//     }

//     const cardForResponse = body.cardNo
//       ? await cardRepository.findByRfidForTenantWithCustomer(
//           device.tenantId,
//           body.cardNo,
//         )
//       : null;

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name: resolveCardName(cardForResponse),
//         scTmpId: "4",
//         scTmpTxtId40: "You Won",
//         scTmpTxtId41: `${body.ticketsWon} Tickets`,
//         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
//         displayTime: 5,
//       },
//       device,
//     );
//   }

//   async saveTicket(
//     device: Device,
//     body: { comment?: string; value: number; cardNo: string },
//   ) {
//     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
//     const cardRef = await cardRepository.findByRfidForTenant(
//       device.tenantId,
//       body.cardNo,
//     );
//     let newTicketBalance = cardRef?.ticketBalance ?? 0;

//     if (cardRef) {
//       await sequelize.transaction(async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           device.tenantId,
//           cardRef.id,
//           transaction,
//         );
//         if (!card) return;

//         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

//         await cardRepository.updateForTenant(
//           device.tenantId,
//           card.id,
//           { ticketBalance: newTicketBalance } as any,
//           { transaction },
//         );

//         await walletTransactionRepository.createWithinTransaction(
//           device.tenantId,
//           {
//             cardId: card.id,
//             locationId: device.locationId,
//             cashierId: null,
//             type: "ticket_deposit",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: body.value,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId,
//             balanceAfterMain: card.mainBalance,
//             balanceAfterBonus: card.bonusBalance,
//             balanceAfterTickets: newTicketBalance,
//             deviceId: device.id,
//           },
//           transaction,
//         );
//       });
//     }

//     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
//   }

//   // §3.7 getDeviceTheme. Reads device.theme (populated by the
//   // admin-side theme upload, not by this call) and reformats it into
//   // the vendor's exact response shape. Also tells the reader whether
//   // a firmware update is pending by comparing the version it reports
//   // (ModuleVer) to whichever firmware row is currently marked
//   // isCurrent.
//   async getDeviceTheme(
//     device: Device,
//     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
//   ) {
//     const theme = (device.theme as Record<string, any>) ?? {};

//     const currentFirmware = await DeviceFirmwareVersion.findOne({
//       where: { isCurrent: true },
//     });
//     // FIXED - confirmed directly from a real device log that THIS
//     // hardware never sends ModuleVer/ReaderVer here at all - it
//     // reports its version in DEV_INFO's request instead (as
//     // `softVersion`), which getDeviceInfo() now saves onto
//     // device.reportedFirmwareVersion. Falling back to that saved
//     // value means the update-check below still works for this
//     // device's protocol variant, using whatever DEV_INFO most
//     // recently recorded, instead of requiring every single
//     // getDeviceTheme call to carry its own fresh copy.
//     const deviceVersion =
//       body.ModuleVer ?? body.ReaderVer ?? device.reportedFirmwareVersion;

//     // Persists exactly what THIS physical device reports every time
//     // it calls in - the only place in the system that learns the
//     // reader's own live version (for hardware models that DO send it
//     // here - see the DEV_INFO path above for the other kind).
//     if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
//       await device.update({
//         reportedFirmwareVersion: deviceVersion,
//         reportedFirmwareAt: new Date(),
//       } as any);
//       // NEW - this write happens INSIDE the reader-gateway's own hot
//       // path (the device reporting its own firmware version), not
//       // from the admin dashboard - so verifyDeviceSign.middleware.ts's
//       // cached copy is now one write out of date too. Invalidate it
//       // so the very next request for this device re-reads the fresh
//       // row instead of waiting up to 2 minutes.
//       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//     }

//     // FIXED - compared the raw strings directly before ("Ver1.005a"
//     // vs "1008"), which can NEVER match even for the exact same
//     // firmware, let alone a genuinely different one - so this would
//     // have flagged an update on literally every single call,
//     // regardless of whether one was actually needed. Normalized on
//     // both sides now (see normalizeVersion above) - "Ver1.005a" and
//     // an uploaded "1005" correctly compare as the SAME version, and
//     // only a genuine difference (e.g. against an uploaded "1008")
//     // flags the update.
//     const updateFirmware =
//       currentFirmware &&
//       deviceVersion &&
//       normalizeVersion(deviceVersion) !==
//         normalizeVersion(currentFirmware.version)
//         ? 1
//         : 0;

//     const result: Record<string, unknown> = {
//       soundTicket: theme.soundTicket ?? 1,
//       soundCoin: theme.soundCoin ?? 1,
//       idleAdState: theme.idleAdState ?? 0,
//       idleAdInterval: theme.idleAdInterval ?? 3,
//     };
//     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
//     if (theme.backImg || theme.frontColor) {
//       result.back = {
//         ...(theme.backImg ? { backImg: theme.backImg } : {}),
//         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
//       };
//     }
//     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
//       result.imageList = theme.imageList
//         .slice(0, 3)
//         .map((img: any) => ({ path: img.path }));
//     }
//     if (updateFirmware) result.updateFirmware = 1;

//     return wrap(result, device);
//   }

//   // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
//   // stored value in device_theme_assets.cloudinaryUrl is now our own
//   // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
//   // that, not a raw S3 key), so this fetch() still works exactly as
//   // before, just pointed at our own proxy instead of Cloudinary's
//   // CDN. Not switched to a direct S3 SDK call - images are tiny
//   // (under 100KB) so the extra proxy-hop costs nothing meaningful.
//   // async downloadImg(params: {
//   //   name: string;
//   //   type: number;
//   // }): Promise<{ buffer: Buffer; contentType: string } | null> {
//   //   const asset = await DeviceThemeAsset.findOne({
//   //     where: { filename: params.name },
//   //   });
//   //   if (!asset) return null;

//   //   const res = await fetch(asset.cloudinaryUrl);
//   //   if (!res.ok) return null;
//   //   const arrayBuffer = await res.arrayBuffer();
//   //   return {
//   //     buffer: Buffer.from(arrayBuffer),
//   //     contentType: res.headers.get("content-type") ?? "image/png",
//   //   };
//   // }
//   // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
//   // sends (it was previously ignored, so the full file was always
//   // returned regardless of what chunk the device asked for). Still
//   // fetches the whole asset once (images are tiny, <100KB, so this
//   // costs nothing), then slices the buffer to the requested range and
//   // reports totalSize separately so the controller can build a
//   // correct Content-Range / X-File-Size for just that chunk.
//   // async downloadImg(params: {
//   //   name: string;
//   //   type: number;
//   //   offset: number;
//   //   len: number;
//   // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
//   //   const asset = await DeviceThemeAsset.findOne({
//   //     where: { filename: params.name },
//   //   });
//   //   if (!asset) return null;

//   //   const res = await fetch(asset.cloudinaryUrl);
//   //   if (!res.ok) return null;

//   //   const fullBuffer = Buffer.from(await res.arrayBuffer());
//   //   const totalSize = fullBuffer.length;

//   //   const offset = params.offset > 0 ? params.offset : 0;
//   //   const len = params.len > 0 ? params.len : totalSize - offset;
//   //   const end = Math.min(offset + len, totalSize);

//   //   return {
//   //     buffer: fullBuffer.subarray(offset, end),
//   //     contentType: res.headers.get("content-type") ?? "image/png",
//   //     totalSize,
//   //   };
//   // }
//   async downloadImg(params: {
//     name: string;
//     type: number;
//     offset: number;
//     len: number;
//   }): Promise<{
//     buffer: Buffer;
//     contentType: string;
//     totalSize: number;
//   } | null> {
//     const asset = await DeviceThemeAsset.findOne({
//       where: { filename: params.name },
//     });

//     if (!asset) {
//       return null;
//     }

//     // Reader sends offset + len for segmented image download.
//     const offset = Number(params.offset);
//     const len = Number(params.len);

//     // Validate request values.
//     if (
//       !Number.isFinite(offset) ||
//       !Number.isFinite(len) ||
//       offset < 0 ||
//       len <= 0
//     ) {
//       return null;
//     }

//     // Fetch the stored image.
//     const response = await fetch(asset.cloudinaryUrl);

//     if (!response.ok) {
//       return null;
//     }

//     const fullBuffer = Buffer.from(await response.arrayBuffer());

//     const totalSize = fullBuffer.length;

//     // Requested offset is outside the file.
//     if (offset >= totalSize) {
//       return null;
//     }

//     const end = Math.min(offset + len, totalSize);

//     const chunk = fullBuffer.subarray(offset, end);

//     return {
//       buffer: chunk,
//       contentType: response.headers.get("content-type") ?? "image/png",
//       totalSize,
//     };
//   }
//   // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
//   // SDK's GetObjectCommand, with Range passed straight through for
//   // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
//   // deviceFirmware.service.ts), not a fetchable URL like it did under
//   // Cloudinary, so a plain fetch() would no longer work here.
//   async getUpdateFile(params: {
//     deviceId: string;
//     currver: string;
//     offset: number;
//     len: number;
//   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
//     const firmware = await DeviceFirmwareVersion.findOne({
//       where: { isCurrent: true },
//     });
//     if (!firmware) {
//       logger.warn(`[ReaderGateway] getUpdateFile: no firmware marked current`, {
//         deviceId: params.deviceId,
//       });
//       return null;
//     }

//     // FIXED - downloadImg (just above this function) already falls
//     // back to "the rest of the file" when len isn't given
//     // (`len > 0 ? len : totalSize - offset`) - getUpdateFile never
//     // had that same fallback. A reader's FIRST call in a chunked
//     // download is a plausible place for it to send len:0 while it
//     // discovers the real file size - with the old code that produced
//     // rangeEnd = offset + 0 - 1 = -1, i.e. a literally malformed
//     // Range header (`bytes=0--1`). S3-compatible storage rejects a
//     // header like that outright, which the catch block below used to
//     // swallow completely silently - turning a real, diagnosable S3
//     // error into an unexplained 404 the reader's firmware could only
//     // ever report as a generic "download failed", with nothing in
//     // this server's own logs to say why.
//     const len =
//       params.len > 0 ? params.len : firmware.fileSizeBytes - params.offset;
//     const rangeEnd = params.offset + len - 1;

//     if (len <= 0 || params.offset < 0 || rangeEnd >= firmware.fileSizeBytes) {
//       logger.warn(`[ReaderGateway] getUpdateFile: invalid range requested`, {
//         deviceId: params.deviceId,
//         offset: params.offset,
//         requestedLen: params.len,
//         resolvedLen: len,
//         fileSizeBytes: firmware.fileSizeBytes,
//       });
//       return null;
//     }

//     try {
//       const result = await s3Client.send(
//         new GetObjectCommand({
//           Bucket: S3_BUCKET,
//           Key: firmware.fileUrl, // holds the S3 key, not a URL
//           Range: `bytes=${params.offset}-${rangeEnd}`,
//         }),
//       );
//       const stream = result.Body as any;
//       const chunks: Buffer[] = [];
//       for await (const chunk of stream) chunks.push(chunk);
//       return {
//         buffer: Buffer.concat(chunks),
//         totalSize: firmware.fileSizeBytes,
//       };
//     } catch (err: any) {
//       // FIXED - this used to be `catch { return null; }`, discarding
//       // the actual S3 error entirely. Whatever the real cause is
//       // (wrong bucket, object genuinely missing at this key, expired/
//       // wrong credentials, a permissions issue) is now visible in the
//       // server's own logs on the very next failed attempt, instead of
//       // the only evidence being a vague "download failed" on the
//       // physical device with nothing to go on here.
//       logger.error(`[ReaderGateway] getUpdateFile: S3 fetch failed`, {
//         deviceId: params.deviceId,
//         bucket: S3_BUCKET,
//         key: firmware.fileUrl,
//         range: `bytes=${params.offset}-${rangeEnd}`,
//         errorName: err?.name,
//         errorMessage: err?.message,
//       });
//       return null;
//     }
//   }
// }

// export default new ReaderGatewayService();

// // src/services/readerGateway.service.ts
// import { Op, Transaction } from "sequelize";
// import redis from "../config/redis";
// import sequelize from "../db/models/sequelize";
// import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// import { markReaderRebooted } from "../utils/readerPresence.util";
// import SoftPlaySession from "../db/models/softPlaySession";
// import Customer from "../db/models/customer";
// import Party from "../db/models/party";
// import {
//   loadBranchSoftPlayDefault,
//   resolveSoftPlayMinutes,
// } from "../utils/softPlayDuration.util";
// import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// import logger from "../config/logger.config";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import { signResponseResult } from "../utils/helpers/sign.helper";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// import { GetObjectCommand } from "@aws-sdk/client-s3";
// import s3Client, { S3_BUCKET } from "../config/s3.config";
// // NEW (Phase 3, per-device ticket/gift stock) - winTickets() below
// // calls this to auto-deduct the device's own loaded stock whenever a
// // customer wins tickets/a gift from it.
// import deviceStockService from "./devicestock.service";

// const DEFAULT_DEVICE_CONFIG = {
//   scErrorTxtId0: "OUT OF",
//   scErrorTxtId1: "ORDER",
//   disableState: 0,
//   inputPolarity: 1,
//   inputPulseWidth: 50,
//   inputSpeed: 4,
//   outputPolarity: 1,
//   ouputPulseWidth: 40,
//   outputSpeed: 4,
//   toLastUser: 1,
//   hopperTimeout: 40,
//   rfidTapDelay: 5000,
//   maximumPoints: 10000,
// };

// const GAME_CARD_DISPLAY: Record<
//   "master" | "technician" | "soft_play_exit" | "party",
//   { label: string; sub: string; color: string }
// > = {
//   master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
//   technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
//   soft_play_exit: {
//     label: "GATE ACCESS",
//     sub: "Have a great time",
//     color: "0,255,255",
//   },
//   party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
// };

// // NEW - true when MySQL rejected an insert because the same row already exists
// // (here: wallet_transactions UNIQUE(tenant_id, reference_id)). Used only by the
// // confirmPlay / winTickets retry wrappers below.
// function isDuplicateKeyError(err: any): boolean {
//   return (
//     err?.name === "SequelizeUniqueConstraintError" ||
//     err?.parent?.code === "ER_DUP_ENTRY" ||
//     err?.original?.code === "ER_DUP_ENTRY" ||
//     err?.parent?.errno === 1062
//   );
// }

// function wrap(result: Record<string, unknown>, device: Device) {
//   const timestamp = Date.now();
//   return {
//     return_code: 0,
//     return_msg: "",
//     result,
//     timestamp,
//     sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
//   };
// }

// // FIXED (Phase C7) - a party card has no Customer at all
// // (customerId is always null for a non-"customer" cardType), so this
// // always returned undefined for one, and the device's own screen
// // showed nothing but a generic "PARTY CARD" label - the same text
// // for every single party, with no way to tell whose. Falls back to
// // the card's own partyLabel now - the short name the manager typed
// // in when the party was created (party.service.ts / issueGameCard).
// function resolveCardName(card: any): string | undefined {
//   return card?.Customer?.name ?? card?.partyLabel ?? undefined;
// }

// // Device screens appear to have a tight character budget per line
// // (unconfirmed on real hardware - truncating defensively here rather
// // than risking a cut-off, garbled label). Verify the actual limit on
// // a real reader and adjust this if there's more room than assumed.
// const DEVICE_LABEL_MAX_CHARS = 16;
// function truncateForDevice(label: string): string {
//   return label.length > DEVICE_LABEL_MAX_CHARS
//     ? label.slice(0, DEVICE_LABEL_MAX_CHARS)
//     : label;
// }

// function effectivePrice(device: Device, isVip: boolean): number {
//   if (isVip && device.vipPrice != null) {
//     return parseFloat(device.vipPrice);
//   }
//   return parseFloat(device.price);
// }

// // NEW - this hardware's own version string, confirmed directly from
// // a real device log, looks like "Ver1.005a" - a "Ver" prefix, a dot,
// // and a trailing revision letter - while a version uploaded through
// // the admin panel (deviceFirmware.service.ts's uploadNewVersion) is
// // just typed in as a plain number like "1008". These can never match
// // with a literal string comparison even when they genuinely mean the
// // same firmware. Strips everything but digits and dots, then removes
// // the dots too, so "Ver1.005a" -> "1005" - matching the plain
// // 4-digit convention confirmed directly from this tenant's own
// // upload ("1008" for the version they're trying to push, and this
// // exact device's "Ver1.005a" matching the "1005" they said it's
// // currently on). Left as a best-effort normalization, not a strict
// // parser, since no vendor spec for every possible format was
// // available - safe either way, because a version string that fails
// // to normalize usefully just won't match the stored one, which only
// // means "no update flagged" rather than anything worse.
// function normalizeVersion(raw: string): string {
//   return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
// }

// // NEW (Ver23, 2026-09-29 vendor doc) - DEV_INFO's response now also
// // reports the device's own configured name back to the reader as
// // "DeviceName" (the vendor doc's own example: "DeviceName":"Bowling
// // Alley"). device.name already exists and is always set
// // (allowNull: false on the model), so this is a pure addition - no
// // migration, no new column, just one more field in the response.
// function buildDeviceInfoExtras(device: Device) {
//   return {
//     ticketType: device.ticketType ?? 1,
//     DBPInterval: device.dbpInterval ?? 60,
//     numberOfPulses: device.numberOfPulses ?? 1,
//     DeviceName: device.name,
//   };
// }

// class ReaderGatewayService {
//   getTime() {
//     return {
//       return_code: 0,
//       return_msg: "",
//       result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
//       timestamp: Date.now(),
//     };
//   }

//   // FIXED - this device's actual hardware (confirmed directly from a
//   // real log: DEV_INFO's own REQUEST body carries
//   // `softVersion: "Ver1.005a"") reports its firmware version HERE,
//   // not in getDeviceTheme's ModuleVer/ReaderVer the way some other
//   // models apparently do. This value was being read off the request
//   // and then completely discarded - never written to
//   // device.reportedFirmwareVersion (which already existed as a
//   // column, confirmed empty/null for every device that only ever
//   // calls DEV_INFO) or to device.softVersion (a separate, older
//   // column with the same intent). Both are populated now, mirroring
//   // the exact same "only write + invalidate cache if it actually
//   // changed" pattern getDeviceTheme already used for ModuleVer.
//   async getDeviceInfo(device: Device, body?: { softVersion?: string }) {
//     // Ver24: DEV_INFO is the reader's start-up call, so if we had told it to
//     // reboot (GET_BPARAM reboot:1) this is the proof it actually restarted.
//     await this.clearDeliveredReboot(device);

//     const reportedVersion = body?.softVersion;
//     if (reportedVersion && reportedVersion !== device.reportedFirmwareVersion) {
//       await device.update({
//         reportedFirmwareVersion: reportedVersion,
//         reportedFirmwareAt: new Date(),
//         softVersion: reportedVersion,
//       } as any);
//       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//     }

//     return wrap(
//       {
//         ...DEFAULT_DEVICE_CONFIG,
//         ...((device.config as Record<string, unknown>) ?? {}),
//         ...buildDeviceInfoExtras(device),
//         disableState: device.status === "active" ? 0 : 1,
//       },
//       device,
//     );
//   }

//   // Ver24 (GET_BPARAM adds "reboot"): every response now carries reboot 0/1.
//   // The flag is read FRESH from MySQL (not from the 2-minute cached device
//   // row) so an admin's click reaches the reader on its very next poll.
//   async getBusinessParams(device: Device) {
//     const reboot = await this.pendingRebootFlag(device);
//     return this.buildBusinessParams(device, { reboot });
//   }

//   private async pendingRebootFlag(device: Device): Promise<0 | 1> {
//     try {
//       const row = await Device.findOne({
//         where: { id: device.id },
//         attributes: ["id", "rebootRequestedAt"],
//       });
//       const at = row?.rebootRequestedAt
//         ? new Date(row.rebootRequestedAt).getTime()
//         : null;
//       if (!at || Date.now() - at > REBOOT_REQUEST_TTL_MS) return 0;

//       // Stamp "delivered" only the first time; keep answering reboot:1 on
//       // later polls until DEV_INFO proves the restart (a lost response must
//       // not lose the reboot).
//       await Device.update({ rebootSentAt: new Date() } as any, {
//         where: { id: device.id, rebootSentAt: null } as any,
//       });
//       logger.warn(
//         `[reader] telling device ${device.deviceId} to reboot (GET_BPARAM reboot:1)`,
//       );
//       return 1;
//     } catch (err) {
//       // Never let a reboot-flag problem break the reader's home screen.
//       logger.error(
//         `[reader] reboot flag lookup failed for ${device.deviceId}: ${(err as Error).message}`,
//       );
//       return 0;
//     }
//   }

//   private async clearDeliveredReboot(device: Device) {
//     try {
//       const [n] = await Device.update(
//         { rebootRequestedAt: null, rebootSentAt: null } as any,
//         { where: { id: device.id, rebootSentAt: { [Op.ne]: null } } as any },
//       );
//       if (n > 0) {
//         // The reader just restarted (its start-up DEV_INFO arrived): remember
//         // when, so the Devices screen can say "Restarted 2m ago".
//         markReaderRebooted(device.deviceId);
//         await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//       }
//     } catch (err) {
//       logger.error(
//         `[reader] clearing reboot flag failed for ${device.deviceId}: ${(err as Error).message}`,
//       );
//     }
//   }

//   private buildBusinessParams(device: Device, extra: { reboot: 0 | 1 }) {
//     if (device.balanceCheckDevice === 1) {
//       return wrap(
//         {
//           balanceCheckDevice: 1,
//           scTmpId: "5",
//           scTmpTxtId50: "Check your",
//           scTmpTxtId51: "balance here",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 2) {
//       return wrap(
//         {
//           balanceCheckDevice: 2,
//           scTmpId: "0",
//           scTmpTxtId00: "Insert Tickets",
//           scTmpTxtId01: "to Save",
//           scTmpTxtId02: "",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 3) {
//       return wrap(
//         {
//           balanceCheckDevice: 3,
//           scTmpId: "0",
//           scTmpTxtId00: "Tap Your",
//           scTmpTxtId01: "Card to Play",
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     if (device.vipPrice != null) {
//       return wrap(
//         {
//           balanceCheckDevice: 0,
//           scTmpId: "0",
//           scTmpTxtId00: "Tap Your",
//           scTmpTxtId01: "Card to Play",
//           scTmpTxtId02: `Price:${device.price}`,
//           scTmpTxtId03: `VIP:${device.vipPrice}`,
//           ledLightColor: "0,0,0",
//           ...extra,
//         },
//         device,
//       );
//     }

//     return wrap(
//       {
//         balanceCheckDevice: 0,
//         scTmpId: "0",
//         scTmpTxtId00: "Tap Your",
//         scTmpTxtId01: "Card to Play",
//         scTmpTxtId02: `Price: ${device.price}`,
//         scTmpTxtId03: "",
//         ledLightColor: "0,0,0",
//         ...extra,
//       },
//       device,
//     );
//   }

//   async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
//     const card = await cardRepository.findByRfidForTenantWithCustomer(
//       device.tenantId,
//       body.cardNo,
//     );

//     if (!card) {
//       return wrap(
//         {
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD NOT",
//           scTmpTxtId31: "FOUND",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     if (card.status === "blocked") {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name: resolveCardName(card),
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD",
//           scTmpTxtId31: "BLOCKED",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     if (card.status !== "active") {
//       return wrap(
//         {
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "CARD NOT",
//           scTmpTxtId31: "FOUND",
//           scTmpTxtId32: "",
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const name = resolveCardName(card);

//     if (card.cardType !== "customer") {
//       if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "CARD",
//             scTmpTxtId31: "EXPIRED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       const entitlement =
//         await cardGameEntitlementRepository.findActiveForCardAndDevice(
//           device.tenantId,
//           card.id,
//           device.id,
//         );

//       if (!entitlement) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "NOT",
//             scTmpTxtId31: "AUTHORISED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       if (
//         entitlement.maxPlays != null &&
//         entitlement.playsUsed >= entitlement.maxPlays
//       ) {
//         return wrap(
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             cardNo: body.cardNo,
//             name,
//             authorisedToPlay: 0,
//             scTmpId: "3",
//             scTmpTxtId30: "LIMIT",
//             scTmpTxtId31: "REACHED",
//             scTmpTxtId32: "",
//             ledLightColor: "255,0,0",
//             displayTime: 5,
//           },
//           device,
//         );
//       }

//       const display =
//         GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
//       const playsRemaining =
//         entitlement.maxPlays != null
//           ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
//           : "Unlimited plays";

//       // FIXED (Phase C7) - scTmpTxtId21 used to always be
//       // display.sub ("Have fun Playing"), identical for every party
//       // regardless of whose it was. A party card with a label now
//       // shows that label here instead - "PARTY CARD" (scTmpTxtId20)
//       // stays as the type indicator, this line becomes "whose".
//       // Every other cardType (master/technician/soft_play_exit) is
//       // completely unaffected - partyLabel is only ever set on a
//       // "party" card in the first place.
//       const subLine =
//         card.cardType === "party" && card.partyLabel
//           ? truncateForDevice(card.partyLabel)
//           : display.sub;

//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 1,
//           scTmpId: "2",
//           scTmpTxtId20: display.label,
//           scTmpTxtId21: subLine,
//           scTmpTxtId22: playsRemaining,
//           ledLightColor: display.color,
//           displayTime: 3,
//         },
//         device,
//       );
//     }

//     if (device.balanceCheckDevice === 1) {
//       // Template 6 only has 4 label/value slots, so TimePlay Balance
//       // isn't shown on this one screen - it's still tracked and
//       // visible everywhere else. "Points" wording used here (not
//       // "Balance") since these are points, not currency.
//       const totalPoints = (
//         parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
//       ).toFixed(2);
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: card.rfidUid,
//           name,
//           scTmpId: "6",
//           scTmpTxtId60: "Main Points",
//           scTmpTxtId61: `${card.mainBalance}`,
//           scTmpTxtId62: "Bonus Points",
//           scTmpTxtId63: `${card.bonusBalance}`,
//           scTmpTxtId64: "Total Points",
//           scTmpTxtId65: totalPoints,
//           scTmpTxtId66: "Total Tickets",
//           scTmpTxtId67: `${card.ticketBalance ?? 0}`,
//           ledLightColor: "0,255,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     const isVip = (card as any).Customer?.isVip === true;
//     const price = effectivePrice(device, isVip);
//     const available = parseFloat(card.totalBalance);
//     const authorised = available >= price;
//     const balanceAfterThisPlay = (available - price).toFixed(2);

//     if (!authorised) {
//       return wrap(
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           cardNo: body.cardNo,
//           name,
//           authorisedToPlay: 0,
//           scTmpId: "3",
//           scTmpTxtId30: "INSUFFICIENT",
//           scTmpTxtId31: "POINTS",
//           scTmpTxtId32: `Points: ${available}`,
//           ledLightColor: "255,0,0",
//           displayTime: 5,
//         },
//         device,
//       );
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name,
//         authorisedToPlay: 1,
//         scTmpId: "2",
//         scTmpTxtId20: "Have fun",
//         scTmpTxtId21: "Playing",
//         scTmpTxtId22: isVip
//           ? `VIP Card Points: ${balanceAfterThisPlay}`
//           : `Card Points: ${balanceAfterThisPlay}`,
//         ledLightColor: "0,255,0",
//         displayTime: 3,
//       },
//       device,
//     );
//   }

//   // NEW - wrapper. If the reader's request is sent twice at nearly the same time
//   // (e.g. it timed out and retried while the first one was still running), both
//   // pass the referenceExists() check below, and the second one's INSERT is
//   // rejected by the database's UNIQUE(tenant_id, reference_id) - its whole
//   // transaction rolls back, so the money is still taken only ONCE, but the
//   // reader used to get a 500 error. Now that one case is retried once: the
//   // retry sees the first call's row, skips the deduction, and answers success.
//   // Any other error is thrown exactly as before.
//   async confirmPlay(
//     device: Device,
//     body: { cardNo: string; requestId: number; gameStatus: string },
//   ) {
//     try {
//       return await this.confirmPlayOnce(device, body);
//     } catch (err) {
//       if (!isDuplicateKeyError(err)) throw err;
//       return await this.confirmPlayOnce(device, body);
//     }
//   }

//   // The original confirmPlay body - UNCHANGED, only renamed.
//   private async confirmPlayOnce(
//     device: Device,
//     body: { cardNo: string; requestId: number; gameStatus: string },
//   ) {
//     const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

//     if (!alreadyProcessed && body.gameStatus === "0") {
//       const cardRef = await cardRepository.findByRfidForTenant(
//         device.tenantId,
//         body.cardNo,
//       );
//       if (cardRef) {
//         await sequelize.transaction(async (transaction: Transaction) => {
//           const card = await cardRepository.findByIdForUpdate(
//             device.tenantId,
//             cardRef.id,
//             transaction,
//           );
//           if (!card) return;

//           if (card.cardType !== "customer") {
//             const entitlement =
//               await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
//                 device.tenantId,
//                 card.id,
//                 device.id,
//                 transaction,
//               );
//             if (!entitlement) return;
//             if (
//               entitlement.maxPlays != null &&
//               entitlement.playsUsed >= entitlement.maxPlays
//             ) {
//               return;
//             }
//             await cardGameEntitlementRepository.incrementPlaysUsed(
//               entitlement.id,
//               transaction,
//             );

//             await cardRepository.updateForTenant(
//               device.tenantId,
//               card.id,
//               { lastPunchAt: new Date() } as any,
//               { transaction },
//             );

//             await walletTransactionRepository.createWithinTransaction(
//               device.tenantId,
//               {
//                 cardId: card.id,
//                 locationId: device.locationId,
//                 cashierId: null,
//                 type: "deduct",
//                 amountMain: "0.00",
//                 amountBonus: "0.00",
//                 amountTickets: 0,
//                 discountPct: "0.00",
//                 finalAmount: "0.00",
//                 paymentMode: null,
//                 packageId: null,
//                 referenceId,
//                 balanceAfterMain: card.mainBalance,
//                 balanceAfterBonus: card.bonusBalance,
//                 balanceAfterTickets: card.ticketBalance,
//                 cardType: card.cardType,
//                 deviceId: device.id,
//               },
//               transaction,
//             );

//             // FIXED (Phase C8) - a non-customer card (master,
//             // technician, soft_play_exit, party) tapping a soft-play
//             // device used to get NO timed session at all: this whole
//             // branch returned before ever reaching the
//             // SoftPlaySession.create() call further down, which only
//             // the "customer" path below ever ran. Confirmed directly
//             // by reading the control flow before this fix - a party
//             // card's "2 hour soft play" was never actually timed.
//             //
//             // Duration genuinely comes from the PARTY now when this
//             // card was issued for one (card.partyId set) and that
//             // party specified a soft-play window - exactly what
//             // "banate time hi bol sakte hain is party ka 2 ghante"
//             // was asking for. Falls back to the device's own default
//             // (same `softPlayDurationMinutes ?? 60` every customer
//             // card already uses) for a master/technician card, or a
//             // party card whose party didn't set an override.
//             if (device.deviceType === "soft_play") {
//               let durationMinutes: number | undefined;
//               if (card.partyId) {
//                 const party = await Party.findOne({
//                   where: { id: card.partyId, tenantId: device.tenantId },
//                   attributes: ["softPlayMinutes"],
//                   transaction,
//                 });
//                 durationMinutes = party?.softPlayMinutes ?? undefined;
//               }
//               // Party time > reader's own setting > BRANCH default > 60.
//               durationMinutes = resolveSoftPlayMinutes({
//                 partyMinutes: durationMinutes,
//                 deviceMinutes: (device.config as Record<string, unknown> | null)
//                   ?.softPlayDurationMinutes,
//                 branchMinutes: await loadBranchSoftPlayDefault(
//                   device.tenantId,
//                   device.locationId,
//                   transaction,
//                 ),
//               });
//               await SoftPlaySession.create(
//                 {
//                   tenantId: device.tenantId,
//                   locationId: device.locationId,
//                   deviceId: device.id,
//                   cardId: card.id,
//                   checkedInAt: new Date(),
//                   durationMinutes: Number(durationMinutes),
//                 } as any,
//                 { transaction },
//               );
//             }
//             return;
//           }

//           const customerRecord = card.customerId
//             ? await Customer.findOne({
//                 where: { id: card.customerId, tenantId: device.tenantId },
//                 transaction,
//               })
//             : null;
//           const isVip = customerRecord?.isVip === true;
//           const price = effectivePrice(device, isVip);
//           const currentMain = parseFloat(card.mainBalance);
//           const currentBonus = parseFloat(card.bonusBalance);
//           const mainUsed = Math.min(currentMain, price);
//           const bonusUsed = price - mainUsed;
//           const newMain = (currentMain - mainUsed).toFixed(2);
//           const newBonus = (currentBonus - bonusUsed).toFixed(2);

//           await cardRepository.updateForTenant(
//             device.tenantId,
//             card.id,
//             {
//               mainBalance: newMain,
//               bonusBalance: newBonus,
//               lastPunchAt: new Date(),
//             } as any,
//             { transaction },
//           );

//           await walletTransactionRepository.createWithinTransaction(
//             device.tenantId,
//             {
//               cardId: card.id,
//               locationId: device.locationId,
//               cashierId: null,
//               type: "deduct",
//               amountMain: mainUsed.toFixed(2),
//               amountBonus: bonusUsed.toFixed(2),
//               amountTickets: 0,
//               discountPct: "0.00",
//               finalAmount: price.toFixed(2),
//               paymentMode: null,
//               packageId: null,
//               referenceId,
//               balanceAfterMain: newMain,
//               balanceAfterBonus: newBonus,
//               balanceAfterTickets: card.ticketBalance,
//               cardType: card.cardType,
//               deviceId: device.id,
//             },
//             transaction,
//           );

//           if (device.deviceType === "soft_play") {
//             const durationMinutes = resolveSoftPlayMinutes({
//               deviceMinutes: (device.config as Record<string, unknown> | null)
//                 ?.softPlayDurationMinutes,
//               branchMinutes: await loadBranchSoftPlayDefault(
//                 device.tenantId,
//                 device.locationId,
//                 transaction,
//               ),
//             });
//             await SoftPlaySession.create(
//               {
//                 tenantId: device.tenantId,
//                 locationId: device.locationId,
//                 deviceId: device.id,
//                 cardId: card.id,
//                 checkedInAt: new Date(),
//                 durationMinutes: Number(durationMinutes),
//               } as any,
//               { transaction },
//             );
//           }
//         });
//       }
//     }

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         confirmedSucces: 1,
//       },
//       device,
//     );
//   }

//   // NEW - wrapper, same idea as confirmPlay above. Re-running the whole function
//   // once is safe: the DeviceTicketEvent insert already tolerates duplicates,
//   // deviceStockService.deductForWin() skips a reference it already applied
//   // ("already_applied"), and the wallet credit is guarded by referenceExists().
//   async winTickets(
//     device: Device,
//     body: {
//       cardNo: string;
//       requestId: number;
//       ticketsWon: number;
//       ticketType?: number;
//     },
//   ) {
//     try {
//       return await this.winTicketsOnce(device, body);
//     } catch (err) {
//       if (!isDuplicateKeyError(err)) throw err;
//       return await this.winTicketsOnce(device, body);
//     }
//   }

//   // The original winTickets body - UNCHANGED, only renamed.
//   private async winTicketsOnce(
//     device: Device,
//     body: {
//       cardNo: string;
//       requestId: number;
//       ticketsWon: number;
//       ticketType?: number;
//     },
//   ) {
//     // NEW - ALWAYS logged first, regardless of whether a card was
//     // involved at all. See deviceTicketEvent.ts's own comment for the
//     // full reasoning: per the vendor's own T12A/P08A HTTP API doc
//     // (section 3.6, "Win Tickets"), a PHYSICAL ticket machine
//     // (ticketType=1) sends cardNo as empty BY DESIGN - the reward is
//     // the paper ticket itself, nothing to credit to a wallet at this
//     // step. Before this table existed, that meant every physical-
//     // ticket win vanished the instant it arrived: cardRef below would
//     // be null, the whole crediting block was skipped, and NOTHING was
//     // ever written anywhere to say it happened - the Game Report's
//     // per-device ticket columns were silently missing every physical-
//     // ticket machine's data, every single time. This is now the one
//     // place that always remembers "this machine dispensed N tickets
//     // just now", independent of the separate (and unaffected, see
//     // below) question of whether to also credit a card's wallet.
//     // Deduplicated by the table's own UNIQUE(device_id, request_id)
//     // constraint - a retried/duplicate call is a harmless no-op, not
//     // an error, exactly the same protection
//     // wallet_transactions.reference_id already gives the E-ticket
//     // path just below.
//     try {
//       await DeviceTicketEvent.create({
//         tenantId: device.tenantId,
//         deviceId: device.id,
//         locationId: device.locationId,
//         requestId: String(body.requestId),
//         ticketsWon: body.ticketsWon,
//         // FIXED (Ver23 vendor doc) - ticketType=2 now means "Gift",
//         // a real, documented value, not an unexpected one - widened
//         // from "0 | 1" so this isn't silently mistyped the moment a
//         // Gift event comes in (the DB column itself is a plain
//         // TINYINT with no enum constraint, so 2 was always storable;
//         // this was purely a TypeScript-level undercount of what's
//         // valid).
//         ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
//       });
//     } catch (err: any) {
//       if (err?.name !== "SequelizeUniqueConstraintError") {
//         logger.error(
//           "[ReaderGateway] WIN_TICKETS: failed to log device ticket event",
//           {
//             deviceId: device.deviceId,
//             requestId: body.requestId,
//             errorName: err?.name,
//             errorMessage: err?.message,
//           },
//         );
//       }
//       // A unique-constraint hit means this exact event was already
//       // logged (a genuine retry) - silently fine, nothing more to do
//       // here. Any OTHER error is logged above but deliberately does
//       // NOT stop the rest of this function - the device still needs
//       // its normal response below regardless.
//     }

//     // NEW (Phase 3) - auto-deduct this device's own loaded ticket/
//     // gift stock, if any is being tracked for it. Deliberately its
//     // OWN try/catch, completely separate from the DeviceTicketEvent
//     // one above - a problem here (a bad DB connection, an unexpected
//     // data shape, anything) must NEVER stop or alter the response
//     // sent back to the physical reader. The reader doesn't know or
//     // care that this feature exists; it should behave identically
//     // whether this call succeeds, no-ops ("not_tracked" - the normal
//     // case for most devices), or fails outright.
//     try {
//       const deductionResult = await deviceStockService.deductForWin(
//         device.tenantId,
//         device.id,
//         (body.ticketType as 0 | 1 | 2) ?? 1,
//         body.ticketsWon,
//         String(body.requestId),
//       );
//       if (deductionResult.reason === "ambiguous_multiple_items") {
//         // Genuinely ambiguous, not a bug - see deviceStock.service.ts's
//         // own comment on deductForWin. Logged so a manager can
//         // reconcile this device's stock manually rather than it
//         // silently drifting out of sync.
//         logger.warn(
//           "[ReaderGateway] WIN_TICKETS: device has more than one matching stock item loaded - could not auto-deduct, needs manual reconciliation",
//           { deviceId: device.deviceId, requestId: body.requestId },
//         );
//       } else if (deductionResult.clamped) {
//         // The device reported winning more than its tracked stock
//         // actually had - deduction was floored at 0 rather than going
//         // negative. Logged as a discrepancy to reconcile, not hidden.
//         logger.warn(
//           "[ReaderGateway] WIN_TICKETS: device stock ran out mid-deduction (clamped at 0) - reported win exceeded tracked stock",
//           { deviceId: device.deviceId, requestId: body.requestId },
//         );
//       }
//     } catch (err: any) {
//       logger.error(
//         "[ReaderGateway] WIN_TICKETS: device stock auto-deduct failed",
//         {
//           deviceId: device.deviceId,
//           requestId: body.requestId,
//           errorName: err?.name,
//           errorMessage: err?.message,
//         },
//       );
//       // Deliberately swallowed - see comment above. The reader's
//       // response below must go out regardless of this failing.
//     }

//     // UNCHANGED below this point - the E-ticket (cardNo present)
//     // wallet-crediting path, exactly as it worked before. A physical-
//     // ticket win (cardRef null) still correctly skips this entirely -
//     // that was never wrong on its own, the only real bug was that
//     // NOTHING ELSE recorded the event when it did.
//     const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       device.tenantId,
//       referenceId,
//     );

//     const cardRef = body.cardNo
//       ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
//       : null;

//     if (!alreadyProcessed && cardRef) {
//       await sequelize.transaction(async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           device.tenantId,
//           cardRef.id,
//           transaction,
//         );
//         if (!card) return;

//         const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

//         await cardRepository.updateForTenant(
//           device.tenantId,
//           card.id,
//           { ticketBalance: newTicketBalance } as any,
//           { transaction },
//         );

//         await walletTransactionRepository.createWithinTransaction(
//           device.tenantId,
//           {
//             cardId: card.id,
//             locationId: device.locationId,
//             cashierId: null,
//             type: "ticket_credit",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: body.ticketsWon,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId,
//             balanceAfterMain: card.mainBalance,
//             balanceAfterBonus: card.bonusBalance,
//             balanceAfterTickets: newTicketBalance,
//             deviceId: device.id,
//             // FIXED (Ver23 vendor doc) - same widening as the
//             // DeviceTicketEvent write above. In practice this branch
//             // only ever runs for an E-ticket win (ticketType=0) since
//             // ticketType=1/2 means cardNo arrives empty and cardRef
//             // is null above, so this WalletTransaction never gets
//             // created for those - but the type itself should still
//             // reflect every value the device can legitimately send.
//             ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
//           },
//           transaction,
//         );
//       });
//     }

//     const cardForResponse = body.cardNo
//       ? await cardRepository.findByRfidForTenantWithCustomer(
//           device.tenantId,
//           body.cardNo,
//         )
//       : null;

//     return wrap(
//       {
//         deviceId: device.deviceId,
//         requestId: body.requestId,
//         cardNo: body.cardNo,
//         name: resolveCardName(cardForResponse),
//         scTmpId: "4",
//         scTmpTxtId40: "You Won",
//         scTmpTxtId41: `${body.ticketsWon} Tickets`,
//         scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
//         displayTime: 5,
//       },
//       device,
//     );
//   }

//   async saveTicket(
//     device: Device,
//     body: { comment?: string; value: number; cardNo: string },
//   ) {
//     const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
//     const cardRef = await cardRepository.findByRfidForTenant(
//       device.tenantId,
//       body.cardNo,
//     );
//     let newTicketBalance = cardRef?.ticketBalance ?? 0;

//     if (cardRef) {
//       await sequelize.transaction(async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           device.tenantId,
//           cardRef.id,
//           transaction,
//         );
//         if (!card) return;

//         newTicketBalance = (card.ticketBalance ?? 0) + body.value;

//         await cardRepository.updateForTenant(
//           device.tenantId,
//           card.id,
//           { ticketBalance: newTicketBalance } as any,
//           { transaction },
//         );

//         await walletTransactionRepository.createWithinTransaction(
//           device.tenantId,
//           {
//             cardId: card.id,
//             locationId: device.locationId,
//             cashierId: null,
//             type: "ticket_deposit",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: body.value,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId,
//             balanceAfterMain: card.mainBalance,
//             balanceAfterBonus: card.bonusBalance,
//             balanceAfterTickets: newTicketBalance,
//             deviceId: device.id,
//           },
//           transaction,
//         );
//       });
//     }

//     return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
//   }

//   // §3.7 getDeviceTheme. Reads device.theme (populated by the
//   // admin-side theme upload, not by this call) and reformats it into
//   // the vendor's exact response shape. Also tells the reader whether
//   // a firmware update is pending by comparing the version it reports
//   // (ModuleVer) to whichever firmware row is currently marked
//   // isCurrent.
//   async getDeviceTheme(
//     device: Device,
//     body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
//   ) {
//     const theme = (device.theme as Record<string, any>) ?? {};

//     const currentFirmware = await DeviceFirmwareVersion.findOne({
//       where: { isCurrent: true },
//     });
//     // FIXED - confirmed directly from a real device log that THIS
//     // hardware never sends ModuleVer/ReaderVer here at all - it
//     // reports its version in DEV_INFO's request instead (as
//     // `softVersion`), which getDeviceInfo() now saves onto
//     // device.reportedFirmwareVersion. Falling back to that saved
//     // value means the update-check below still works for this
//     // device's protocol variant, using whatever DEV_INFO most
//     // recently recorded, instead of requiring every single
//     // getDeviceTheme call to carry its own fresh copy.
//     const deviceVersion =
//       body.ModuleVer ?? body.ReaderVer ?? device.reportedFirmwareVersion;

//     // Persists exactly what THIS physical device reports every time
//     // it calls in - the only place in the system that learns the
//     // reader's own live version (for hardware models that DO send it
//     // here - see the DEV_INFO path above for the other kind).
//     if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
//       await device.update({
//         reportedFirmwareVersion: deviceVersion,
//         reportedFirmwareAt: new Date(),
//       } as any);
//       // NEW - this write happens INSIDE the reader-gateway's own hot
//       // path (the device reporting its own firmware version), not
//       // from the admin dashboard - so verifyDeviceSign.middleware.ts's
//       // cached copy is now one write out of date too. Invalidate it
//       // so the very next request for this device re-reads the fresh
//       // row instead of waiting up to 2 minutes.
//       await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//     }

//     // FIXED - compared the raw strings directly before ("Ver1.005a"
//     // vs "1008"), which can NEVER match even for the exact same
//     // firmware, let alone a genuinely different one - so this would
//     // have flagged an update on literally every single call,
//     // regardless of whether one was actually needed. Normalized on
//     // both sides now (see normalizeVersion above) - "Ver1.005a" and
//     // an uploaded "1005" correctly compare as the SAME version, and
//     // only a genuine difference (e.g. against an uploaded "1008")
//     // flags the update.
//     const updateFirmware =
//       currentFirmware &&
//       deviceVersion &&
//       normalizeVersion(deviceVersion) !==
//         normalizeVersion(currentFirmware.version)
//         ? 1
//         : 0;

//     const result: Record<string, unknown> = {
//       soundTicket: theme.soundTicket ?? 1,
//       soundCoin: theme.soundCoin ?? 1,
//       idleAdState: theme.idleAdState ?? 0,
//       idleAdInterval: theme.idleAdInterval ?? 3,
//     };
//     if (theme.shopLogo) result.shopLogo = theme.shopLogo;
//     if (theme.backImg || theme.frontColor) {
//       result.back = {
//         ...(theme.backImg ? { backImg: theme.backImg } : {}),
//         ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
//       };
//     }
//     if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
//       result.imageList = theme.imageList
//         .slice(0, 3)
//         .map((img: any) => ({ path: img.path }));
//     }
//     if (updateFirmware) result.updateFirmware = 1;

//     return wrap(result, device);
//   }

//   // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
//   // stored value in device_theme_assets.cloudinaryUrl is now our own
//   // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
//   // that, not a raw S3 key), so this fetch() still works exactly as
//   // before, just pointed at our own proxy instead of Cloudinary's
//   // CDN. Not switched to a direct S3 SDK call - images are tiny
//   // (under 100KB) so the extra proxy-hop costs nothing meaningful.
//   // async downloadImg(params: {
//   //   name: string;
//   //   type: number;
//   // }): Promise<{ buffer: Buffer; contentType: string } | null> {
//   //   const asset = await DeviceThemeAsset.findOne({
//   //     where: { filename: params.name },
//   //   });
//   //   if (!asset) return null;

//   //   const res = await fetch(asset.cloudinaryUrl);
//   //   if (!res.ok) return null;
//   //   const arrayBuffer = await res.arrayBuffer();
//   //   return {
//   //     buffer: Buffer.from(arrayBuffer),
//   //     contentType: res.headers.get("content-type") ?? "image/png",
//   //   };
//   // }
//   // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
//   // sends (it was previously ignored, so the full file was always
//   // returned regardless of what chunk the device asked for). Still
//   // fetches the whole asset once (images are tiny, <100KB, so this
//   // costs nothing), then slices the buffer to the requested range and
//   // reports totalSize separately so the controller can build a
//   // correct Content-Range / X-File-Size for just that chunk.
//   // async downloadImg(params: {
//   //   name: string;
//   //   type: number;
//   //   offset: number;
//   //   len: number;
//   // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
//   //   const asset = await DeviceThemeAsset.findOne({
//   //     where: { filename: params.name },
//   //   });
//   //   if (!asset) return null;

//   //   const res = await fetch(asset.cloudinaryUrl);
//   //   if (!res.ok) return null;

//   //   const fullBuffer = Buffer.from(await res.arrayBuffer());
//   //   const totalSize = fullBuffer.length;

//   //   const offset = params.offset > 0 ? params.offset : 0;
//   //   const len = params.len > 0 ? params.len : totalSize - offset;
//   //   const end = Math.min(offset + len, totalSize);

//   //   return {
//   //     buffer: fullBuffer.subarray(offset, end),
//   //     contentType: res.headers.get("content-type") ?? "image/png",
//   //     totalSize,
//   //   };
//   // }
//   async downloadImg(params: {
//     name: string;
//     type: number;
//     offset: number;
//     len: number;
//   }): Promise<{
//     buffer: Buffer;
//     contentType: string;
//     totalSize: number;
//   } | null> {
//     const asset = await DeviceThemeAsset.findOne({
//       where: { filename: params.name },
//     });

//     if (!asset) {
//       return null;
//     }

//     // Reader sends offset + len for segmented image download.
//     const offset = Number(params.offset);
//     const len = Number(params.len);

//     // Validate request values.
//     if (
//       !Number.isFinite(offset) ||
//       !Number.isFinite(len) ||
//       offset < 0 ||
//       len <= 0
//     ) {
//       return null;
//     }

//     // Fetch the stored image.
//     const response = await fetch(asset.cloudinaryUrl);

//     if (!response.ok) {
//       return null;
//     }

//     const fullBuffer = Buffer.from(await response.arrayBuffer());

//     const totalSize = fullBuffer.length;

//     // Requested offset is outside the file.
//     if (offset >= totalSize) {
//       return null;
//     }

//     const end = Math.min(offset + len, totalSize);

//     const chunk = fullBuffer.subarray(offset, end);

//     return {
//       buffer: chunk,
//       contentType: response.headers.get("content-type") ?? "image/png",
//       totalSize,
//     };
//   }
//   // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
//   // SDK's GetObjectCommand, with Range passed straight through for
//   // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
//   // deviceFirmware.service.ts), not a fetchable URL like it did under
//   // Cloudinary, so a plain fetch() would no longer work here.
//   async getUpdateFile(params: {
//     deviceId: string;
//     currver: string;
//     offset: number;
//     len: number;
//   }): Promise<{ buffer: Buffer; totalSize: number } | null> {
//     const firmware = await DeviceFirmwareVersion.findOne({
//       where: { isCurrent: true },
//     });
//     if (!firmware) {
//       logger.warn(`[ReaderGateway] getUpdateFile: no firmware marked current`, {
//         deviceId: params.deviceId,
//       });
//       return null;
//     }

//     // FIXED - downloadImg (just above this function) already falls
//     // back to "the rest of the file" when len isn't given
//     // (`len > 0 ? len : totalSize - offset`) - getUpdateFile never
//     // had that same fallback. A reader's FIRST call in a chunked
//     // download is a plausible place for it to send len:0 while it
//     // discovers the real file size - with the old code that produced
//     // rangeEnd = offset + 0 - 1 = -1, i.e. a literally malformed
//     // Range header (`bytes=0--1`). S3-compatible storage rejects a
//     // header like that outright, which the catch block below used to
//     // swallow completely silently - turning a real, diagnosable S3
//     // error into an unexplained 404 the reader's firmware could only
//     // ever report as a generic "download failed", with nothing in
//     // this server's own logs to say why.
//     const len =
//       params.len > 0 ? params.len : firmware.fileSizeBytes - params.offset;
//     const rangeEnd = params.offset + len - 1;

//     if (len <= 0 || params.offset < 0 || rangeEnd >= firmware.fileSizeBytes) {
//       logger.warn(`[ReaderGateway] getUpdateFile: invalid range requested`, {
//         deviceId: params.deviceId,
//         offset: params.offset,
//         requestedLen: params.len,
//         resolvedLen: len,
//         fileSizeBytes: firmware.fileSizeBytes,
//       });
//       return null;
//     }

//     try {
//       const result = await s3Client.send(
//         new GetObjectCommand({
//           Bucket: S3_BUCKET,
//           Key: firmware.fileUrl, // holds the S3 key, not a URL
//           Range: `bytes=${params.offset}-${rangeEnd}`,
//         }),
//       );
//       const stream = result.Body as any;
//       const chunks: Buffer[] = [];
//       for await (const chunk of stream) chunks.push(chunk);
//       return {
//         buffer: Buffer.concat(chunks),
//         totalSize: firmware.fileSizeBytes,
//       };
//     } catch (err: any) {
//       // FIXED - this used to be `catch { return null; }`, discarding
//       // the actual S3 error entirely. Whatever the real cause is
//       // (wrong bucket, object genuinely missing at this key, expired/
//       // wrong credentials, a permissions issue) is now visible in the
//       // server's own logs on the very next failed attempt, instead of
//       // the only evidence being a vague "download failed" on the
//       // physical device with nothing to go on here.
//       logger.error(`[ReaderGateway] getUpdateFile: S3 fetch failed`, {
//         deviceId: params.deviceId,
//         bucket: S3_BUCKET,
//         key: firmware.fileUrl,
//         range: `bytes=${params.offset}-${rangeEnd}`,
//         errorName: err?.name,
//         errorMessage: err?.message,
//       });
//       return null;
//     }
//   }
// }

// export default new ReaderGatewayService();

// src/services/readerGateway.service.ts
import { Op, Transaction } from "sequelize";
import redis from "../config/redis";
import sequelize from "../db/models/sequelize";
import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
import {
  markReaderRebooted,
  markReaderWifi,
  parseWifiRssi,
} from "../utils/readerPresence.util";
import SoftPlaySession from "../db/models/softPlaySession";
import Customer from "../db/models/customer";
import Party from "../db/models/party";
import {
  loadBranchSoftPlayDefault,
  resolveSoftPlayMinutes,
} from "../utils/softPlayDuration.util";
import DeviceThemeAsset from "../db/models/deviceThemeAsset";
import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
import DeviceTicketEvent from "../db/models/deviceTicketEvent";
import logger from "../config/logger.config";
import cardRepository from "../repositories/card.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import { signResponseResult } from "../utils/helpers/sign.helper";
import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import s3Client, { S3_BUCKET } from "../config/s3.config";
// NEW (Phase 3, per-device ticket/gift stock) - winTickets() below
// calls this to auto-deduct the device's own loaded stock whenever a
// customer wins tickets/a gift from it.
import deviceStockService from "./devicestock.service";
import {
  releaseHold,
  reserveHold,
  splitDeduction,
  toPaise,
} from "./readerBalanceGuard";

const DEFAULT_DEVICE_CONFIG = {
  scErrorTxtId0: "OUT OF",
  scErrorTxtId1: "ORDER",
  disableState: 0,
  inputPolarity: 1,
  inputPulseWidth: 50,
  inputSpeed: 4,
  outputPolarity: 1,
  ouputPulseWidth: 40,
  outputSpeed: 4,
  toLastUser: 1,
  hopperTimeout: 40,
  rfidTapDelay: 5000,
  maximumPoints: 10000,
};

const GAME_CARD_DISPLAY: Record<
  "master" | "technician" | "soft_play_exit" | "party",
  { label: string; sub: string; color: string }
> = {
  master: { label: "MASTER CARD", sub: "Unlimited Access", color: "255,215,0" },
  technician: { label: "TECHNICIAN", sub: "Test Mode", color: "0,150,255" },
  soft_play_exit: {
    label: "GATE ACCESS",
    sub: "Have a great time",
    color: "0,255,255",
  },
  party: { label: "PARTY CARD", sub: "Have fun Playing", color: "255,0,255" },
};

// NEW - true when MySQL rejected an insert because the same row already exists
// (here: wallet_transactions UNIQUE(tenant_id, reference_id)). Used only by the
// confirmPlay / winTickets retry wrappers below.
function isDuplicateKeyError(err: any): boolean {
  return (
    err?.name === "SequelizeUniqueConstraintError" ||
    err?.parent?.code === "ER_DUP_ENTRY" ||
    err?.original?.code === "ER_DUP_ENTRY" ||
    err?.parent?.errno === 1062
  );
}

function wrap(result: Record<string, unknown>, device: Device) {
  const timestamp = Date.now();
  return {
    return_code: 0,
    return_msg: "",
    result,
    timestamp,
    sign: signResponseResult(result, timestamp, device.secretKey ?? ""),
  };
}

// FIXED (Phase C7) - a party card has no Customer at all
// (customerId is always null for a non-"customer" cardType), so this
// always returned undefined for one, and the device's own screen
// showed nothing but a generic "PARTY CARD" label - the same text
// for every single party, with no way to tell whose. Falls back to
// the card's own partyLabel now - the short name the manager typed
// in when the party was created (party.service.ts / issueGameCard).
function resolveCardName(card: any): string | undefined {
  return card?.Customer?.name ?? card?.partyLabel ?? undefined;
}

// Device screens appear to have a tight character budget per line
// (unconfirmed on real hardware - truncating defensively here rather
// than risking a cut-off, garbled label). Verify the actual limit on
// a real reader and adjust this if there's more room than assumed.
const DEVICE_LABEL_MAX_CHARS = 16;
function truncateForDevice(label: string): string {
  return label.length > DEVICE_LABEL_MAX_CHARS
    ? label.slice(0, DEVICE_LABEL_MAX_CHARS)
    : label;
}

function effectivePrice(device: Device, isVip: boolean): number {
  if (isVip && device.vipPrice != null) {
    return parseFloat(device.vipPrice);
  }
  return parseFloat(device.price);
}

// NEW - this hardware's own version string, confirmed directly from
// a real device log, looks like "Ver1.005a" - a "Ver" prefix, a dot,
// and a trailing revision letter - while a version uploaded through
// the admin panel (deviceFirmware.service.ts's uploadNewVersion) is
// just typed in as a plain number like "1008". These can never match
// with a literal string comparison even when they genuinely mean the
// same firmware. Strips everything but digits and dots, then removes
// the dots too, so "Ver1.005a" -> "1005" - matching the plain
// 4-digit convention confirmed directly from this tenant's own
// upload ("1008" for the version they're trying to push, and this
// exact device's "Ver1.005a" matching the "1005" they said it's
// currently on). Left as a best-effort normalization, not a strict
// parser, since no vendor spec for every possible format was
// available - safe either way, because a version string that fails
// to normalize usefully just won't match the stored one, which only
// means "no update flagged" rather than anything worse.
function normalizeVersion(raw: string): string {
  return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
}

// NEW (Ver23, 2026-09-29 vendor doc) - DEV_INFO's response now also
// reports the device's own configured name back to the reader as
// "DeviceName" (the vendor doc's own example: "DeviceName":"Bowling
// Alley"). device.name already exists and is always set
// (allowNull: false on the model), so this is a pure addition - no
// migration, no new column, just one more field in the response.
function buildDeviceInfoExtras(device: Device) {
  return {
    ticketType: device.ticketType ?? 1,
    DBPInterval: device.dbpInterval ?? 60,
    numberOfPulses: device.numberOfPulses ?? 1,
    DeviceName: device.name,
  };
}

class ReaderGatewayService {
  getTime() {
    return {
      return_code: 0,
      return_msg: "",
      result: { time: new Date().toISOString().replace("T", " ").slice(0, 19) },
      timestamp: Date.now(),
    };
  }

  // FIXED - this device's actual hardware (confirmed directly from a
  // real log: DEV_INFO's own REQUEST body carries
  // `softVersion: "Ver1.005a"") reports its firmware version HERE,
  // not in getDeviceTheme's ModuleVer/ReaderVer the way some other
  // models apparently do. This value was being read off the request
  // and then completely discarded - never written to
  // device.reportedFirmwareVersion (which already existed as a
  // column, confirmed empty/null for every device that only ever
  // calls DEV_INFO) or to device.softVersion (a separate, older
  // column with the same intent). Both are populated now, mirroring
  // the exact same "only write + invalidate cache if it actually
  // changed" pattern getDeviceTheme already used for ModuleVer.
  async getDeviceInfo(device: Device, body?: { softVersion?: string }) {
    // Ver24: DEV_INFO is the reader's start-up call, so if we had told it to
    // reboot (GET_BPARAM reboot:1) this is the proof it actually restarted.
    await this.clearDeliveredReboot(device);

    const reportedVersion = body?.softVersion;
    if (reportedVersion && reportedVersion !== device.reportedFirmwareVersion) {
      await device.update({
        reportedFirmwareVersion: reportedVersion,
        reportedFirmwareAt: new Date(),
        softVersion: reportedVersion,
      } as any);
      await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
    }

    return wrap(
      {
        ...DEFAULT_DEVICE_CONFIG,
        ...((device.config as Record<string, unknown>) ?? {}),
        ...buildDeviceInfoExtras(device),
        disableState: device.status === "active" ? 0 : 1,
      },
      device,
    );
  }

  // Ver24 (GET_BPARAM adds "reboot"): every response now carries reboot 0/1.
  // The flag is read FRESH from MySQL (not from the 2-minute cached device
  // row) so an admin's click reaches the reader on its very next poll.
  async getBusinessParams(device: Device, body?: { wifiRssi?: unknown }) {
    // V26: remember the reader's WiFi signal for the Devices screen. Wrapped so
    // that nothing about it can ever change or delay the reader's answer.
    try {
      markReaderWifi(device.deviceId, parseWifiRssi(body?.wifiRssi));
    } catch {
      /* ignore */
    }
    const reboot = await this.pendingRebootFlag(device);
    return this.buildBusinessParams(device, { reboot });
  }

  private async pendingRebootFlag(device: Device): Promise<0 | 1> {
    try {
      const row = await Device.findOne({
        where: { id: device.id },
        attributes: ["id", "rebootRequestedAt"],
      });
      const at = row?.rebootRequestedAt
        ? new Date(row.rebootRequestedAt).getTime()
        : null;
      if (!at || Date.now() - at > REBOOT_REQUEST_TTL_MS) return 0;

      // Stamp "delivered" only the first time; keep answering reboot:1 on
      // later polls until DEV_INFO proves the restart (a lost response must
      // not lose the reboot).
      await Device.update({ rebootSentAt: new Date() } as any, {
        where: { id: device.id, rebootSentAt: null } as any,
      });
      logger.warn(
        `[reader] telling device ${device.deviceId} to reboot (GET_BPARAM reboot:1)`,
      );
      return 1;
    } catch (err) {
      // Never let a reboot-flag problem break the reader's home screen.
      logger.error(
        `[reader] reboot flag lookup failed for ${device.deviceId}: ${(err as Error).message}`,
      );
      return 0;
    }
  }

  private async clearDeliveredReboot(device: Device) {
    try {
      const [n] = await Device.update(
        { rebootRequestedAt: null, rebootSentAt: null } as any,
        { where: { id: device.id, rebootSentAt: { [Op.ne]: null } } as any },
      );
      if (n > 0) {
        // The reader just restarted (its start-up DEV_INFO arrived): remember
        // when, so the Devices screen can say "Restarted 2m ago".
        markReaderRebooted(device.deviceId);
        await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
      }
    } catch (err) {
      logger.error(
        `[reader] clearing reboot flag failed for ${device.deviceId}: ${(err as Error).message}`,
      );
    }
  }

  private buildBusinessParams(device: Device, extra: { reboot: 0 | 1 }) {
    if (device.balanceCheckDevice === 1) {
      return wrap(
        {
          balanceCheckDevice: 1,
          scTmpId: "5",
          scTmpTxtId50: "Check your",
          scTmpTxtId51: "balance here",
          ledLightColor: "0,0,0",
          ...extra,
        },
        device,
      );
    }

    if (device.balanceCheckDevice === 2) {
      return wrap(
        {
          balanceCheckDevice: 2,
          scTmpId: "0",
          scTmpTxtId00: "Insert Tickets",
          scTmpTxtId01: "to Save",
          scTmpTxtId02: "",
          ledLightColor: "0,0,0",
          ...extra,
        },
        device,
      );
    }

    if (device.balanceCheckDevice === 3) {
      return wrap(
        {
          balanceCheckDevice: 3,
          scTmpId: "0",
          scTmpTxtId00: "Tap Your",
          scTmpTxtId01: "Card to Play",
          ledLightColor: "0,0,0",
          ...extra,
        },
        device,
      );
    }

    if (device.vipPrice != null) {
      return wrap(
        {
          balanceCheckDevice: 0,
          scTmpId: "0",
          scTmpTxtId00: "Tap Your",
          scTmpTxtId01: "Card to Play",
          scTmpTxtId02: `Price:${device.price}`,
          scTmpTxtId03: `VIP:${device.vipPrice}`,
          ledLightColor: "0,0,0",
          ...extra,
        },
        device,
      );
    }

    return wrap(
      {
        balanceCheckDevice: 0,
        scTmpId: "0",
        scTmpTxtId00: "Tap Your",
        scTmpTxtId01: "Card to Play",
        scTmpTxtId02: `Price: ${device.price}`,
        scTmpTxtId03: "",
        ledLightColor: "0,0,0",
        ...extra,
      },
      device,
    );
  }

  async cardSwipe(device: Device, body: { cardNo: string; requestId: number }) {
    // NEW - a DISABLED reader must not start a play, even in the short gap
    // before it has restarted and learned it is disabled (its restart is
    // requested automatically when the admin clicks Disable).
    if (device.status === "inactive") {
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: body.cardNo,
          authorisedToPlay: 0,
          scTmpId: "3",
          scTmpTxtId30: "OUT OF",
          scTmpTxtId31: "ORDER",
          scTmpTxtId32: "",
          ledLightColor: "255,0,0",
          displayTime: 5,
        },
        device,
      );
    }

    const card = await cardRepository.findByRfidForTenantWithCustomer(
      device.tenantId,
      body.cardNo,
    );

    if (!card) {
      return wrap(
        {
          requestId: body.requestId,
          cardNo: body.cardNo,
          authorisedToPlay: 0,
          scTmpId: "3",
          scTmpTxtId30: "CARD NOT",
          scTmpTxtId31: "FOUND",
          scTmpTxtId32: "",
          ledLightColor: "255,0,0",
          displayTime: 5,
        },
        device,
      );
    }

    if (card.status === "blocked") {
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: body.cardNo,
          name: resolveCardName(card),
          authorisedToPlay: 0,
          scTmpId: "3",
          scTmpTxtId30: "CARD",
          scTmpTxtId31: "BLOCKED",
          scTmpTxtId32: "",
          ledLightColor: "255,0,0",
          displayTime: 5,
        },
        device,
      );
    }

    if (card.status !== "active") {
      return wrap(
        {
          requestId: body.requestId,
          cardNo: body.cardNo,
          authorisedToPlay: 0,
          scTmpId: "3",
          scTmpTxtId30: "CARD NOT",
          scTmpTxtId31: "FOUND",
          scTmpTxtId32: "",
          ledLightColor: "255,0,0",
          displayTime: 5,
        },
        device,
      );
    }

    const name = resolveCardName(card);

    if (card.cardType !== "customer") {
      if (card.expiresAt && new Date() > new Date(card.expiresAt)) {
        return wrap(
          {
            deviceId: device.deviceId,
            requestId: body.requestId,
            cardNo: body.cardNo,
            name,
            authorisedToPlay: 0,
            scTmpId: "3",
            scTmpTxtId30: "CARD",
            scTmpTxtId31: "EXPIRED",
            scTmpTxtId32: "",
            ledLightColor: "255,0,0",
            displayTime: 5,
          },
          device,
        );
      }

      const entitlement =
        await cardGameEntitlementRepository.findActiveForCardAndDevice(
          device.tenantId,
          card.id,
          device.id,
        );

      if (!entitlement) {
        return wrap(
          {
            deviceId: device.deviceId,
            requestId: body.requestId,
            cardNo: body.cardNo,
            name,
            authorisedToPlay: 0,
            scTmpId: "3",
            scTmpTxtId30: "NOT",
            scTmpTxtId31: "AUTHORISED",
            scTmpTxtId32: "",
            ledLightColor: "255,0,0",
            displayTime: 5,
          },
          device,
        );
      }

      if (
        entitlement.maxPlays != null &&
        entitlement.playsUsed >= entitlement.maxPlays
      ) {
        return wrap(
          {
            deviceId: device.deviceId,
            requestId: body.requestId,
            cardNo: body.cardNo,
            name,
            authorisedToPlay: 0,
            scTmpId: "3",
            scTmpTxtId30: "LIMIT",
            scTmpTxtId31: "REACHED",
            scTmpTxtId32: "",
            ledLightColor: "255,0,0",
            displayTime: 5,
          },
          device,
        );
      }

      const display =
        GAME_CARD_DISPLAY[card.cardType as keyof typeof GAME_CARD_DISPLAY];
      const playsRemaining =
        entitlement.maxPlays != null
          ? `${entitlement.maxPlays - entitlement.playsUsed - 1} plays left`
          : "Unlimited plays";

      // FIXED (Phase C7) - scTmpTxtId21 used to always be
      // display.sub ("Have fun Playing"), identical for every party
      // regardless of whose it was. A party card with a label now
      // shows that label here instead - "PARTY CARD" (scTmpTxtId20)
      // stays as the type indicator, this line becomes "whose".
      // Every other cardType (master/technician/soft_play_exit) is
      // completely unaffected - partyLabel is only ever set on a
      // "party" card in the first place.
      const subLine =
        card.cardType === "party" && card.partyLabel
          ? truncateForDevice(card.partyLabel)
          : display.sub;

      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: body.cardNo,
          name,
          authorisedToPlay: 1,
          scTmpId: "2",
          scTmpTxtId20: display.label,
          scTmpTxtId21: subLine,
          scTmpTxtId22: playsRemaining,
          ledLightColor: display.color,
          displayTime: 3,
        },
        device,
      );
    }

    if (device.balanceCheckDevice === 1) {
      // Template 6 only has 4 label/value slots, so TimePlay Balance
      // isn't shown on this one screen - it's still tracked and
      // visible everywhere else. "Points" wording used here (not
      // "Balance") since these are points, not currency.
      const totalPoints = (
        parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
      ).toFixed(2);
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: card.rfidUid,
          name,
          scTmpId: "6",
          scTmpTxtId60: "Main Points",
          scTmpTxtId61: `${card.mainBalance}`,
          scTmpTxtId62: "Bonus Points",
          scTmpTxtId63: `${card.bonusBalance}`,
          scTmpTxtId64: "Total Points",
          scTmpTxtId65: totalPoints,
          scTmpTxtId66: "Total Tickets",
          scTmpTxtId67: `${card.ticketBalance ?? 0}`,
          ledLightColor: "0,255,0",
          displayTime: 5,
        },
        device,
      );
    }

    const isVip = (card as any).Customer?.isVip === true;
    const price = effectivePrice(device, isVip);
    const available = parseFloat(card.totalBalance);
    let authorised = available >= price;
    // NEW - hold the price while this play is in flight (swipe -> confirm),
    // so a second reader can't authorise against the same money.
    let heldByOthers = 0;
    if (authorised && price > 0) {
      const hold = await reserveHold(
        device.tenantId,
        body.cardNo,
        `${device.deviceId}-${body.requestId}`,
        toPaise(price),
        toPaise(available),
      );
      if (!hold.ok) {
        authorised = false;
        heldByOthers = hold.heldPaise / 100;
      }
    }
    const balanceAfterThisPlay = (available - price).toFixed(2);

    if (!authorised) {
      return wrap(
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          cardNo: body.cardNo,
          name,
          authorisedToPlay: 0,
          scTmpId: "3",
          scTmpTxtId30: "INSUFFICIENT",
          scTmpTxtId31: "POINTS",
          scTmpTxtId32: `Points: ${(available - heldByOthers).toFixed(2)}`,
          ledLightColor: "255,0,0",
          displayTime: 5,
        },
        device,
      );
    }

    return wrap(
      {
        deviceId: device.deviceId,
        requestId: body.requestId,
        cardNo: body.cardNo,
        name,
        authorisedToPlay: 1,
        scTmpId: "2",
        scTmpTxtId20: "Have fun",
        scTmpTxtId21: "Playing",
        scTmpTxtId22: isVip
          ? `VIP Card Points: ${balanceAfterThisPlay}`
          : `Card Points: ${balanceAfterThisPlay}`,
        ledLightColor: "0,255,0",
        displayTime: 3,
      },
      device,
    );
  }

  // NEW - wrapper. If the reader's request is sent twice at nearly the same time
  // (e.g. it timed out and retried while the first one was still running), both
  // pass the referenceExists() check below, and the second one's INSERT is
  // rejected by the database's UNIQUE(tenant_id, reference_id) - its whole
  // transaction rolls back, so the money is still taken only ONCE, but the
  // reader used to get a 500 error. Now that one case is retried once: the
  // retry sees the first call's row, skips the deduction, and answers success.
  // Any other error is thrown exactly as before.
  async confirmPlay(
    device: Device,
    body: { cardNo: string; requestId: number; gameStatus: string },
  ) {
    try {
      try {
        return await this.confirmPlayOnce(device, body);
      } catch (err) {
        if (!isDuplicateKeyError(err)) throw err;
        return await this.confirmPlayOnce(device, body);
      }
    } finally {
      // NEW - the money is deducted (or the play failed): drop the hold.
      await releaseHold(
        device.tenantId,
        body.cardNo,
        `${device.deviceId}-${body.requestId}`,
      );
    }
  }

  // The original confirmPlay body - UNCHANGED, only renamed.
  private async confirmPlayOnce(
    device: Device,
    body: { cardNo: string; requestId: number; gameStatus: string },
  ) {
    const referenceId = `${device.deviceId}-${body.requestId}-confirm_play`;
    const alreadyProcessed = await walletTransactionRepository.referenceExists(
      device.tenantId,
      referenceId,
    );

    if (!alreadyProcessed && body.gameStatus === "0") {
      const cardRef = await cardRepository.findByRfidForTenant(
        device.tenantId,
        body.cardNo,
      );
      if (cardRef) {
        await sequelize.transaction(async (transaction: Transaction) => {
          const card = await cardRepository.findByIdForUpdate(
            device.tenantId,
            cardRef.id,
            transaction,
          );
          if (!card) return;

          if (card.cardType !== "customer") {
            const entitlement =
              await cardGameEntitlementRepository.findActiveForCardAndDeviceForUpdate(
                device.tenantId,
                card.id,
                device.id,
                transaction,
              );
            if (!entitlement) return;
            if (
              entitlement.maxPlays != null &&
              entitlement.playsUsed >= entitlement.maxPlays
            ) {
              return;
            }
            await cardGameEntitlementRepository.incrementPlaysUsed(
              entitlement.id,
              transaction,
            );

            await cardRepository.updateForTenant(
              device.tenantId,
              card.id,
              { lastPunchAt: new Date() } as any,
              { transaction },
            );

            await walletTransactionRepository.createWithinTransaction(
              device.tenantId,
              {
                cardId: card.id,
                locationId: device.locationId,
                cashierId: null,
                type: "deduct",
                amountMain: "0.00",
                amountBonus: "0.00",
                amountTickets: 0,
                discountPct: "0.00",
                finalAmount: "0.00",
                paymentMode: null,
                packageId: null,
                referenceId,
                balanceAfterMain: card.mainBalance,
                balanceAfterBonus: card.bonusBalance,
                balanceAfterTickets: card.ticketBalance,
                cardType: card.cardType,
                deviceId: device.id,
              },
              transaction,
            );

            // FIXED (Phase C8) - a non-customer card (master,
            // technician, soft_play_exit, party) tapping a soft-play
            // device used to get NO timed session at all: this whole
            // branch returned before ever reaching the
            // SoftPlaySession.create() call further down, which only
            // the "customer" path below ever ran. Confirmed directly
            // by reading the control flow before this fix - a party
            // card's "2 hour soft play" was never actually timed.
            //
            // Duration genuinely comes from the PARTY now when this
            // card was issued for one (card.partyId set) and that
            // party specified a soft-play window - exactly what
            // "banate time hi bol sakte hain is party ka 2 ghante"
            // was asking for. Falls back to the device's own default
            // (same `softPlayDurationMinutes ?? 60` every customer
            // card already uses) for a master/technician card, or a
            // party card whose party didn't set an override.
            if (device.deviceType === "soft_play") {
              let durationMinutes: number | undefined;
              if (card.partyId) {
                const party = await Party.findOne({
                  where: { id: card.partyId, tenantId: device.tenantId },
                  attributes: ["softPlayMinutes"],
                  transaction,
                });
                durationMinutes = party?.softPlayMinutes ?? undefined;
              }
              // Party time > reader's own setting > BRANCH default > 60.
              durationMinutes = resolveSoftPlayMinutes({
                partyMinutes: durationMinutes,
                deviceMinutes: (device.config as Record<string, unknown> | null)
                  ?.softPlayDurationMinutes,
                branchMinutes: await loadBranchSoftPlayDefault(
                  device.tenantId,
                  device.locationId,
                  transaction,
                ),
              });
              await SoftPlaySession.create(
                {
                  tenantId: device.tenantId,
                  locationId: device.locationId,
                  deviceId: device.id,
                  cardId: card.id,
                  checkedInAt: new Date(),
                  durationMinutes: Number(durationMinutes),
                } as any,
                { transaction },
              );
            }
            return;
          }

          const customerRecord = card.customerId
            ? await Customer.findOne({
                where: { id: card.customerId, tenantId: device.tenantId },
                transaction,
              })
            : null;
          const isVip = customerRecord?.isVip === true;
          const price = effectivePrice(device, isVip);
          // FIXED - never take more than the card holds (balance stops at 0,
          // it used to go negative when two plays were authorised together).
          const split = splitDeduction(
            card.mainBalance,
            card.bonusBalance,
            price,
          );
          const { mainUsed, bonusUsed, newMain, newBonus } = split;
          if (split.shortfall > 0) {
            logger.warn(
              `[reader-shortfall] card ${card.rfidUid} device ${device.deviceId} price ${price} paid ${split.paid} shortfall ${split.shortfall} ref ${referenceId}`,
            );
          }

          await cardRepository.updateForTenant(
            device.tenantId,
            card.id,
            {
              mainBalance: newMain,
              bonusBalance: newBonus,
              lastPunchAt: new Date(),
            } as any,
            { transaction },
          );

          await walletTransactionRepository.createWithinTransaction(
            device.tenantId,
            {
              cardId: card.id,
              locationId: device.locationId,
              cashierId: null,
              type: "deduct",
              amountMain: mainUsed.toFixed(2),
              amountBonus: bonusUsed.toFixed(2),
              amountTickets: 0,
              discountPct: "0.00",
              finalAmount: split.paid.toFixed(2),
              paymentMode: null,
              packageId: null,
              referenceId,
              balanceAfterMain: newMain,
              balanceAfterBonus: newBonus,
              balanceAfterTickets: card.ticketBalance,
              cardType: card.cardType,
              deviceId: device.id,
            },
            transaction,
          );

          if (device.deviceType === "soft_play") {
            const durationMinutes = resolveSoftPlayMinutes({
              deviceMinutes: (device.config as Record<string, unknown> | null)
                ?.softPlayDurationMinutes,
              branchMinutes: await loadBranchSoftPlayDefault(
                device.tenantId,
                device.locationId,
                transaction,
              ),
            });
            await SoftPlaySession.create(
              {
                tenantId: device.tenantId,
                locationId: device.locationId,
                deviceId: device.id,
                cardId: card.id,
                checkedInAt: new Date(),
                durationMinutes: Number(durationMinutes),
              } as any,
              { transaction },
            );
          }
        });
      }
    }

    return wrap(
      {
        deviceId: device.deviceId,
        requestId: body.requestId,
        confirmedSucces: 1,
      },
      device,
    );
  }

  // NEW - wrapper, same idea as confirmPlay above. Re-running the whole function
  // once is safe: the DeviceTicketEvent insert already tolerates duplicates,
  // deviceStockService.deductForWin() skips a reference it already applied
  // ("already_applied"), and the wallet credit is guarded by referenceExists().
  async winTickets(
    device: Device,
    body: {
      cardNo: string;
      requestId: number;
      ticketsWon: number;
      ticketType?: number;
    },
  ) {
    try {
      return await this.winTicketsOnce(device, body);
    } catch (err) {
      if (!isDuplicateKeyError(err)) throw err;
      return await this.winTicketsOnce(device, body);
    }
  }

  // The original winTickets body - UNCHANGED, only renamed.
  private async winTicketsOnce(
    device: Device,
    body: {
      cardNo: string;
      requestId: number;
      ticketsWon: number;
      ticketType?: number;
    },
  ) {
    // NEW - ALWAYS logged first, regardless of whether a card was
    // involved at all. See deviceTicketEvent.ts's own comment for the
    // full reasoning: per the vendor's own T12A/P08A HTTP API doc
    // (section 3.6, "Win Tickets"), a PHYSICAL ticket machine
    // (ticketType=1) sends cardNo as empty BY DESIGN - the reward is
    // the paper ticket itself, nothing to credit to a wallet at this
    // step. Before this table existed, that meant every physical-
    // ticket win vanished the instant it arrived: cardRef below would
    // be null, the whole crediting block was skipped, and NOTHING was
    // ever written anywhere to say it happened - the Game Report's
    // per-device ticket columns were silently missing every physical-
    // ticket machine's data, every single time. This is now the one
    // place that always remembers "this machine dispensed N tickets
    // just now", independent of the separate (and unaffected, see
    // below) question of whether to also credit a card's wallet.
    // Deduplicated by the table's own UNIQUE(device_id, request_id)
    // constraint - a retried/duplicate call is a harmless no-op, not
    // an error, exactly the same protection
    // wallet_transactions.reference_id already gives the E-ticket
    // path just below.
    try {
      await DeviceTicketEvent.create({
        tenantId: device.tenantId,
        deviceId: device.id,
        locationId: device.locationId,
        requestId: String(body.requestId),
        ticketsWon: body.ticketsWon,
        // FIXED (Ver23 vendor doc) - ticketType=2 now means "Gift",
        // a real, documented value, not an unexpected one - widened
        // from "0 | 1" so this isn't silently mistyped the moment a
        // Gift event comes in (the DB column itself is a plain
        // TINYINT with no enum constraint, so 2 was always storable;
        // this was purely a TypeScript-level undercount of what's
        // valid).
        ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
      });
    } catch (err: any) {
      if (err?.name !== "SequelizeUniqueConstraintError") {
        logger.error(
          "[ReaderGateway] WIN_TICKETS: failed to log device ticket event",
          {
            deviceId: device.deviceId,
            requestId: body.requestId,
            errorName: err?.name,
            errorMessage: err?.message,
          },
        );
      }
      // A unique-constraint hit means this exact event was already
      // logged (a genuine retry) - silently fine, nothing more to do
      // here. Any OTHER error is logged above but deliberately does
      // NOT stop the rest of this function - the device still needs
      // its normal response below regardless.
    }

    // NEW (Phase 3) - auto-deduct this device's own loaded ticket/
    // gift stock, if any is being tracked for it. Deliberately its
    // OWN try/catch, completely separate from the DeviceTicketEvent
    // one above - a problem here (a bad DB connection, an unexpected
    // data shape, anything) must NEVER stop or alter the response
    // sent back to the physical reader. The reader doesn't know or
    // care that this feature exists; it should behave identically
    // whether this call succeeds, no-ops ("not_tracked" - the normal
    // case for most devices), or fails outright.
    try {
      const deductionResult = await deviceStockService.deductForWin(
        device.tenantId,
        device.id,
        (body.ticketType as 0 | 1 | 2) ?? 1,
        body.ticketsWon,
        String(body.requestId),
      );
      if (deductionResult.reason === "ambiguous_multiple_items") {
        // Genuinely ambiguous, not a bug - see deviceStock.service.ts's
        // own comment on deductForWin. Logged so a manager can
        // reconcile this device's stock manually rather than it
        // silently drifting out of sync.
        logger.warn(
          "[ReaderGateway] WIN_TICKETS: device has more than one matching stock item loaded - could not auto-deduct, needs manual reconciliation",
          { deviceId: device.deviceId, requestId: body.requestId },
        );
      } else if (deductionResult.clamped) {
        // The device reported winning more than its tracked stock
        // actually had - deduction was floored at 0 rather than going
        // negative. Logged as a discrepancy to reconcile, not hidden.
        logger.warn(
          "[ReaderGateway] WIN_TICKETS: device stock ran out mid-deduction (clamped at 0) - reported win exceeded tracked stock",
          { deviceId: device.deviceId, requestId: body.requestId },
        );
      }
    } catch (err: any) {
      logger.error(
        "[ReaderGateway] WIN_TICKETS: device stock auto-deduct failed",
        {
          deviceId: device.deviceId,
          requestId: body.requestId,
          errorName: err?.name,
          errorMessage: err?.message,
        },
      );
      // Deliberately swallowed - see comment above. The reader's
      // response below must go out regardless of this failing.
    }

    // UNCHANGED below this point - the E-ticket (cardNo present)
    // wallet-crediting path, exactly as it worked before. A physical-
    // ticket win (cardRef null) still correctly skips this entirely -
    // that was never wrong on its own, the only real bug was that
    // NOTHING ELSE recorded the event when it did.
    const referenceId = `${device.deviceId}-${body.requestId}-win_tickets`;
    const alreadyProcessed = await walletTransactionRepository.referenceExists(
      device.tenantId,
      referenceId,
    );

    const cardRef = body.cardNo
      ? await cardRepository.findByRfidForTenant(device.tenantId, body.cardNo)
      : null;

    if (!alreadyProcessed && cardRef) {
      await sequelize.transaction(async (transaction: Transaction) => {
        const card = await cardRepository.findByIdForUpdate(
          device.tenantId,
          cardRef.id,
          transaction,
        );
        if (!card) return;

        const newTicketBalance = (card.ticketBalance ?? 0) + body.ticketsWon;

        await cardRepository.updateForTenant(
          device.tenantId,
          card.id,
          { ticketBalance: newTicketBalance } as any,
          { transaction },
        );

        await walletTransactionRepository.createWithinTransaction(
          device.tenantId,
          {
            cardId: card.id,
            locationId: device.locationId,
            cashierId: null,
            type: "ticket_credit",
            amountMain: "0.00",
            amountBonus: "0.00",
            amountTickets: body.ticketsWon,
            discountPct: "0.00",
            finalAmount: "0.00",
            paymentMode: null,
            packageId: null,
            referenceId,
            balanceAfterMain: card.mainBalance,
            balanceAfterBonus: card.bonusBalance,
            balanceAfterTickets: newTicketBalance,
            deviceId: device.id,
            // FIXED (Ver23 vendor doc) - same widening as the
            // DeviceTicketEvent write above. In practice this branch
            // only ever runs for an E-ticket win (ticketType=0) since
            // ticketType=1/2 means cardNo arrives empty and cardRef
            // is null above, so this WalletTransaction never gets
            // created for those - but the type itself should still
            // reflect every value the device can legitimately send.
            ticketType: (body.ticketType as 0 | 1 | 2) ?? 1,
          },
          transaction,
        );
      });
    }

    const cardForResponse = body.cardNo
      ? await cardRepository.findByRfidForTenantWithCustomer(
          device.tenantId,
          body.cardNo,
        )
      : null;

    return wrap(
      {
        deviceId: device.deviceId,
        requestId: body.requestId,
        cardNo: body.cardNo,
        name: resolveCardName(cardForResponse),
        scTmpId: "4",
        scTmpTxtId40: "You Won",
        scTmpTxtId41: `${body.ticketsWon} Tickets`,
        scTmpTxtId42: `Ticket Balance: ${cardForResponse?.ticketBalance ?? 0}`,
        displayTime: 5,
      },
      device,
    );
  }

  async saveTicket(
    device: Device,
    body: { comment?: string; value: number; cardNo: string },
  ) {
    const referenceId = `${device.deviceId}-save-${body.cardNo}-${Date.now()}`;
    const cardRef = await cardRepository.findByRfidForTenant(
      device.tenantId,
      body.cardNo,
    );
    let newTicketBalance = cardRef?.ticketBalance ?? 0;

    if (cardRef) {
      await sequelize.transaction(async (transaction: Transaction) => {
        const card = await cardRepository.findByIdForUpdate(
          device.tenantId,
          cardRef.id,
          transaction,
        );
        if (!card) return;

        newTicketBalance = (card.ticketBalance ?? 0) + body.value;

        await cardRepository.updateForTenant(
          device.tenantId,
          card.id,
          { ticketBalance: newTicketBalance } as any,
          { transaction },
        );

        await walletTransactionRepository.createWithinTransaction(
          device.tenantId,
          {
            cardId: card.id,
            locationId: device.locationId,
            cashierId: null,
            type: "ticket_deposit",
            amountMain: "0.00",
            amountBonus: "0.00",
            amountTickets: body.value,
            discountPct: "0.00",
            finalAmount: "0.00",
            paymentMode: null,
            packageId: null,
            referenceId,
            balanceAfterMain: card.mainBalance,
            balanceAfterBonus: card.bonusBalance,
            balanceAfterTickets: newTicketBalance,
            deviceId: device.id,
          },
          transaction,
        );
      });
    }

    return wrap({ ticket: newTicketBalance, displayTime: 5 }, device);
  }

  // §3.7 getDeviceTheme. Reads device.theme (populated by the
  // admin-side theme upload, not by this call) and reformats it into
  // the vendor's exact response shape. Also tells the reader whether
  // a firmware update is pending by comparing the version it reports
  // (ModuleVer) to whichever firmware row is currently marked
  // isCurrent.
  async getDeviceTheme(
    device: Device,
    body: { deviceId: string; ModuleVer?: string; ReaderVer?: string },
  ) {
    const theme = (device.theme as Record<string, any>) ?? {};

    const currentFirmware = await DeviceFirmwareVersion.findOne({
      where: { isCurrent: true },
    });
    // FIXED - confirmed directly from a real device log that THIS
    // hardware never sends ModuleVer/ReaderVer here at all - it
    // reports its version in DEV_INFO's request instead (as
    // `softVersion`), which getDeviceInfo() now saves onto
    // device.reportedFirmwareVersion. Falling back to that saved
    // value means the update-check below still works for this
    // device's protocol variant, using whatever DEV_INFO most
    // recently recorded, instead of requiring every single
    // getDeviceTheme call to carry its own fresh copy.
    const deviceVersion =
      body.ModuleVer ?? body.ReaderVer ?? device.reportedFirmwareVersion;

    // Persists exactly what THIS physical device reports every time
    // it calls in - the only place in the system that learns the
    // reader's own live version (for hardware models that DO send it
    // here - see the DEV_INFO path above for the other kind).
    if (deviceVersion && deviceVersion !== device.reportedFirmwareVersion) {
      await device.update({
        reportedFirmwareVersion: deviceVersion,
        reportedFirmwareAt: new Date(),
      } as any);
      // NEW - this write happens INSIDE the reader-gateway's own hot
      // path (the device reporting its own firmware version), not
      // from the admin dashboard - so verifyDeviceSign.middleware.ts's
      // cached copy is now one write out of date too. Invalidate it
      // so the very next request for this device re-reads the fresh
      // row instead of waiting up to 2 minutes.
      await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
    }

    // FIXED - compared the raw strings directly before ("Ver1.005a"
    // vs "1008"), which can NEVER match even for the exact same
    // firmware, let alone a genuinely different one - so this would
    // have flagged an update on literally every single call,
    // regardless of whether one was actually needed. Normalized on
    // both sides now (see normalizeVersion above) - "Ver1.005a" and
    // an uploaded "1005" correctly compare as the SAME version, and
    // only a genuine difference (e.g. against an uploaded "1008")
    // flags the update.
    const updateFirmware =
      currentFirmware &&
      deviceVersion &&
      normalizeVersion(deviceVersion) !==
        normalizeVersion(currentFirmware.version)
        ? 1
        : 0;

    const result: Record<string, unknown> = {
      soundTicket: theme.soundTicket ?? 1,
      soundCoin: theme.soundCoin ?? 1,
      idleAdState: theme.idleAdState ?? 0,
      idleAdInterval: theme.idleAdInterval ?? 3,
    };
    if (theme.shopLogo) result.shopLogo = theme.shopLogo;
    if (theme.backImg || theme.frontColor) {
      result.back = {
        ...(theme.backImg ? { backImg: theme.backImg } : {}),
        ...(theme.frontColor ? { frontColor: theme.frontColor } : {}),
      };
    }
    if (Array.isArray(theme.imageList) && theme.imageList.length > 0) {
      result.imageList = theme.imageList
        .slice(0, 3)
        .map((img: any) => ({ path: img.path }));
    }
    if (updateFirmware) result.updateFirmware = 1;

    return wrap(result, device);
  }

  // §3.8 DownloadImg. UNCHANGED from the Cloudinary-era version - the
  // stored value in device_theme_assets.cloudinaryUrl is now our own
  // "/files/:key" proxy URL (upload.service.ts's uploadImage returns
  // that, not a raw S3 key), so this fetch() still works exactly as
  // before, just pointed at our own proxy instead of Cloudinary's
  // CDN. Not switched to a direct S3 SDK call - images are tiny
  // (under 100KB) so the extra proxy-hop costs nothing meaningful.
  // async downloadImg(params: {
  //   name: string;
  //   type: number;
  // }): Promise<{ buffer: Buffer; contentType: string } | null> {
  //   const asset = await DeviceThemeAsset.findOne({
  //     where: { filename: params.name },
  //   });
  //   if (!asset) return null;

  //   const res = await fetch(asset.cloudinaryUrl);
  //   if (!res.ok) return null;
  //   const arrayBuffer = await res.arrayBuffer();
  //   return {
  //     buffer: Buffer.from(arrayBuffer),
  //     contentType: res.headers.get("content-type") ?? "image/png",
  //   };
  // }
  // §3.8 DownloadImg. UPDATED - now honours the offset/len the reader
  // sends (it was previously ignored, so the full file was always
  // returned regardless of what chunk the device asked for). Still
  // fetches the whole asset once (images are tiny, <100KB, so this
  // costs nothing), then slices the buffer to the requested range and
  // reports totalSize separately so the controller can build a
  // correct Content-Range / X-File-Size for just that chunk.
  // async downloadImg(params: {
  //   name: string;
  //   type: number;
  //   offset: number;
  //   len: number;
  // }): Promise<{ buffer: Buffer; contentType: string; totalSize: number } | null> {
  //   const asset = await DeviceThemeAsset.findOne({
  //     where: { filename: params.name },
  //   });
  //   if (!asset) return null;

  //   const res = await fetch(asset.cloudinaryUrl);
  //   if (!res.ok) return null;

  //   const fullBuffer = Buffer.from(await res.arrayBuffer());
  //   const totalSize = fullBuffer.length;

  //   const offset = params.offset > 0 ? params.offset : 0;
  //   const len = params.len > 0 ? params.len : totalSize - offset;
  //   const end = Math.min(offset + len, totalSize);

  //   return {
  //     buffer: fullBuffer.subarray(offset, end),
  //     contentType: res.headers.get("content-type") ?? "image/png",
  //     totalSize,
  //   };
  // }
  async downloadImg(params: {
    name: string;
    type: number;
    offset: number;
    len: number;
  }): Promise<{
    buffer: Buffer;
    contentType: string;
    totalSize: number;
  } | null> {
    const asset = await DeviceThemeAsset.findOne({
      where: { filename: params.name },
    });

    if (!asset) {
      return null;
    }

    // Reader sends offset + len for segmented image download.
    const offset = Number(params.offset);
    const len = Number(params.len);

    // Validate request values.
    if (
      !Number.isFinite(offset) ||
      !Number.isFinite(len) ||
      offset < 0 ||
      len <= 0
    ) {
      return null;
    }

    // Fetch the stored image.
    const response = await fetch(asset.cloudinaryUrl);

    if (!response.ok) {
      return null;
    }

    const fullBuffer = Buffer.from(await response.arrayBuffer());

    const totalSize = fullBuffer.length;

    // Requested offset is outside the file.
    if (offset >= totalSize) {
      return null;
    }

    const end = Math.min(offset + len, totalSize);

    const chunk = fullBuffer.subarray(offset, end);

    return {
      buffer: chunk,
      contentType: response.headers.get("content-type") ?? "image/png",
      totalSize,
    };
  }
  // §3.9 getUpdateFile. FIXED - now fetches directly from S3 via the
  // SDK's GetObjectCommand, with Range passed straight through for
  // chunked reads - firmware.fileUrl now holds the raw S3 KEY (see
  // deviceFirmware.service.ts), not a fetchable URL like it did under
  // Cloudinary, so a plain fetch() would no longer work here.
  async getUpdateFile(params: {
    deviceId: string;
    currver: string;
    offset: number;
    len: number;
  }): Promise<{ buffer: Buffer; totalSize: number } | null> {
    const firmware = await DeviceFirmwareVersion.findOne({
      where: { isCurrent: true },
    });
    if (!firmware) {
      logger.warn(`[ReaderGateway] getUpdateFile: no firmware marked current`, {
        deviceId: params.deviceId,
      });
      return null;
    }

    // FIXED - downloadImg (just above this function) already falls
    // back to "the rest of the file" when len isn't given
    // (`len > 0 ? len : totalSize - offset`) - getUpdateFile never
    // had that same fallback. A reader's FIRST call in a chunked
    // download is a plausible place for it to send len:0 while it
    // discovers the real file size - with the old code that produced
    // rangeEnd = offset + 0 - 1 = -1, i.e. a literally malformed
    // Range header (`bytes=0--1`). S3-compatible storage rejects a
    // header like that outright, which the catch block below used to
    // swallow completely silently - turning a real, diagnosable S3
    // error into an unexplained 404 the reader's firmware could only
    // ever report as a generic "download failed", with nothing in
    // this server's own logs to say why.
    const len =
      params.len > 0 ? params.len : firmware.fileSizeBytes - params.offset;
    const rangeEnd = params.offset + len - 1;

    if (len <= 0 || params.offset < 0 || rangeEnd >= firmware.fileSizeBytes) {
      logger.warn(`[ReaderGateway] getUpdateFile: invalid range requested`, {
        deviceId: params.deviceId,
        offset: params.offset,
        requestedLen: params.len,
        resolvedLen: len,
        fileSizeBytes: firmware.fileSizeBytes,
      });
      return null;
    }

    try {
      const result = await s3Client.send(
        new GetObjectCommand({
          Bucket: S3_BUCKET,
          Key: firmware.fileUrl, // holds the S3 key, not a URL
          Range: `bytes=${params.offset}-${rangeEnd}`,
        }),
      );
      const stream = result.Body as any;
      const chunks: Buffer[] = [];
      for await (const chunk of stream) chunks.push(chunk);
      return {
        buffer: Buffer.concat(chunks),
        totalSize: firmware.fileSizeBytes,
      };
    } catch (err: any) {
      // FIXED - this used to be `catch { return null; }`, discarding
      // the actual S3 error entirely. Whatever the real cause is
      // (wrong bucket, object genuinely missing at this key, expired/
      // wrong credentials, a permissions issue) is now visible in the
      // server's own logs on the very next failed attempt, instead of
      // the only evidence being a vague "download failed" on the
      // physical device with nothing to go on here.
      logger.error(`[ReaderGateway] getUpdateFile: S3 fetch failed`, {
        deviceId: params.deviceId,
        bucket: S3_BUCKET,
        key: firmware.fileUrl,
        range: `bytes=${params.offset}-${rangeEnd}`,
        errorName: err?.name,
        errorMessage: err?.message,
      });
      return null;
    }
  }
}

export default new ReaderGatewayService();
