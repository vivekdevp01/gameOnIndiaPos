// // import { UniqueConstraintError, ForeignKeyConstraintError } from "sequelize";
// // import Device from "../db/models/device";
// // import UnlistedDevice from "../db/models/unlistedDevice";
// // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // import redis from "../config/redis";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // NEW (gate/turnstile) - validates the per-reader coin-output settings
// // // the vendor's DEV_INFO response carries (inputPolarity / inputPulseWidth
// // // / inputSpeed) and returns only the keys actually supplied, so they merge
// // // into device.config without wiping anything else. getDeviceInfo() in
// // // readerGateway.service.ts already spreads device.config OVER its
// // // defaults (1 / 50 / 4), so no change was needed there - these values
// // // simply never had a way in before. inputPulseWidth is NOT clamped to the
// // // vendor doc's printed 30~100 range on purpose: the vendor's own support
// // // instruction for the turnstile is 200, so the real firmware evidently
// // // accepts it - bounded loosely (1..1000) only to catch typos.
// // function buildGateConfig(data: {
// //   rfidTapDelay?: number;
// //   inputPolarity?: number;
// //   inputPulseWidth?: number;
// //   inputSpeed?: number;
// // }): Record<string, number> | undefined {
// //   const out: Record<string, number> = {};
// //   if (data.rfidTapDelay != null) out.rfidTapDelay = data.rfidTapDelay;
// //   if (data.inputPolarity != null) {
// //     const v = Number(data.inputPolarity);
// //     if (v !== 0 && v !== 1) {
// //       throw new BadRequestError("inputPolarity must be 1 (NO) or 0 (NC)");
// //     }
// //     out.inputPolarity = v;
// //   }
// //   if (data.inputPulseWidth != null) {
// //     const v = Number(data.inputPulseWidth);
// //     if (!Number.isInteger(v) || v < 1 || v > 1000) {
// //       throw new BadRequestError(
// //         "inputPulseWidth must be a whole number between 1 and 1000",
// //       );
// //     }
// //     out.inputPulseWidth = v;
// //   }
// //   if (data.inputSpeed != null) {
// //     const v = Number(data.inputSpeed);
// //     if (!Number.isInteger(v) || v < 0 || v > 6) {
// //       throw new BadRequestError("inputSpeed must be a whole number 0-6");
// //     }
// //     out.inputSpeed = v;
// //   }
// //   return Object.keys(out).length > 0 ? out : undefined;
// // }

// // class DeviceService {
// //   async listDevices(creator: CreatorContext) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? { tenantId: creator.tenantId }
// //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// //     const devices = await Device.findAll({
// //       where: where as any,
// //       order: [["name", "ASC"]],
// //     });
// //     return devices.map((d) => this.toSummary(d));
// //   }

// //   async listUnlisted() {
// //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// //   }

// //   async createDevice(
// //     creator: CreatorContext,
// //     data: {
// //       name: string;
// //       macAddress: string;
// //       locationId: string;
// //       price: number;
// //       vipPrice?: number;
// //       deviceId: string;
// //       machineNo?: string;
// //       secretKey?: string;
// //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// //       rfidTapDelay?: number;
// //       // NEW (gate/turnstile) - per-reader coin-output settings.
// //       inputPolarity?: 0 | 1;
// //       inputPulseWidth?: number;
// //       inputSpeed?: number;
// //       // NEW (Ver23 vendor doc) - widened from "0 | 1" to admit 2
// //       // ("Gift"). TINYINT column, no DB-level enum, so purely a
// //       // TypeScript change.
// //       ticketType?: 0 | 1 | 2;
// //       dbpInterval?: number;
// //       numberOfPulses?: number;
// //     },
// //   ) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new BadRequestError("You can only add devices to your own branch");
// //     }

// //     try {
// //       const device = await Device.create({
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         name: data.name,
// //         macAddress: data.macAddress.toUpperCase(),
// //         price: data.price.toFixed(2),
// //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// //         deviceId: data.deviceId,
// //         machineNo: data.machineNo,
// //         secretKey: data.secretKey,
// //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// //         ticketType: data.ticketType ?? 1,
// //         dbpInterval: data.dbpInterval ?? 60,
// //         numberOfPulses: data.numberOfPulses ?? 1,
// //         config: buildGateConfig(data),
// //       } as any);

// //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// //       return this.toSummary(device);
// //     } catch (err) {
// //       if (err instanceof UniqueConstraintError) {
// //         throw new BadRequestError(
// //           `deviceId "${data.deviceId}" is already registered to another device`,
// //         );
// //       }
// //       throw err;
// //     }
// //   }

// //   async updateDevice(
// //     creator: CreatorContext,
// //     id: string,
// //     data: Partial<{
// //       name: string;
// //       price: number;
// //       vipPrice: number | null;
// //       status: "active" | "inactive";
// //       machineNo: string;
// //       secretKey: string;
// //       balanceCheckDevice: 0 | 1 | 2 | 3;
// //       deviceType: "game" | "soft_play";
// //       softPlayDurationMinutes: number;
// //       rfidTapDelay: number;
// //       // NEW (gate/turnstile) - per-reader coin-output settings.
// //       inputPolarity: 0 | 1;
// //       inputPulseWidth: number;
// //       inputSpeed: number;
// //       // NEW (Ver23 vendor doc) - same widening as addDevice() above.
// //       ticketType: 0 | 1 | 2;
// //       dbpInterval: number;
// //       numberOfPulses: number;
// //     }>,
// //   ) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? { id, tenantId: creator.tenantId }
// //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// //     const device = await Device.findOne({ where: where as any });
// //     if (!device) throw new NotFoundError("Device not found");

// //     const {
// //       softPlayDurationMinutes,
// //       rfidTapDelay,
// //       inputPolarity,
// //       inputPulseWidth,
// //       inputSpeed,
// //       ...rest
// //     } = data;
// //     const configChanges: Record<string, unknown> = {
// //       ...buildGateConfig({ inputPolarity, inputPulseWidth, inputSpeed }),
// //     };
// //     if (softPlayDurationMinutes !== undefined) {
// //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// //     }
// //     if (rfidTapDelay !== undefined) {
// //       configChanges.rfidTapDelay = rfidTapDelay;
// //     }
// //     const nextConfig =
// //       Object.keys(configChanges).length > 0
// //         ? {
// //             ...((device.config as Record<string, unknown>) ?? {}),
// //             ...configChanges,
// //           }
// //         : undefined;

// //     await device.update({
// //       ...rest,
// //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// //       vipPrice:
// //         rest.vipPrice !== undefined
// //           ? rest.vipPrice != null
// //             ? rest.vipPrice.toFixed(2)
// //             : null
// //           : undefined,
// //       config: nextConfig,
// //     } as any);

// //     // NEW - invalidate the reader-gateway's cached copy of this
// //     // device (verifyDeviceSign.middleware.ts). Without this, a
// //     // price/mode/cooldown/dbpInterval change made here could take up
// //     // to 2 minutes (the cache TTL) to actually reach the physical
// //     // reader, instead of its very next poll.
// //     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

// //     return this.toSummary(device);
// //   }

// //   // NEW - there was no way to remove a device at all before this,
// //   // only add/edit. Deleting for real (not just hiding it) frees up
// //   // its deviceId - the one unique identifier the physical reader
// //   // itself sends on every request (see verifyDeviceSign.middleware.ts).
// //   // Once the row is gone, that reader's NEXT poll finds no matching
// //   // Device, so the SAME middleware that already runs today
// //   // automatically upserts it into unlisted_devices - it reappears on
// //   // the "Unlisted Devices" screen on its own, exactly like a reader
// //   // that was never registered. No extra code needed for that part -
// //   // it's the same path a brand-new reader already goes through.
// //   //
// //   // A real hard delete can't always happen, though: device_ticket_events,
// //   // card_game_entitlements, and soft_play_sessions all RESTRICT
// //   // deleting a device they reference (on purpose - losing which
// //   // machine a historical ticket/entitlement/session belonged to would
// //   // silently corrupt the Game Report and entitlement history). So a
// //   // device with ANY play/ticket history can't be hard-deleted - this
// //   // throws a clear, actionable error instead of a raw DB error, and
// //   // points at Disable (status: "inactive" via updateDevice above) as
// //   // the right tool for "stop this device from working" once it's
// //   // ever been used. A brand-new device added by mistake (wrong
// //   // deviceId, duplicate, never actually used) has none of those rows
// //   // yet and deletes cleanly.
// //   async deleteDevice(creator: CreatorContext, id: string) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? { id, tenantId: creator.tenantId }
// //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// //     const device = await Device.findOne({ where: where as any });
// //     if (!device) throw new NotFoundError("Device not found");

// //     const deviceId = device.deviceId;
// //     try {
// //       await device.destroy();
// //     } catch (err) {
// //       if (err instanceof ForeignKeyConstraintError) {
// //         throw new BadRequestError(
// //           "This device has play/ticket history and can't be deleted - " +
// //             "use Disable instead to stop it from working while keeping " +
// //             "its reports and history intact.",
// //         );
// //       }
// //       throw err;
// //     }

// //     // Same cache-invalidation reasoning as updateDevice above - a
// //     // deleted device shouldn't keep answering from a stale cached
// //     // copy for up to 2 minutes after it's gone.
// //     await redis.del(`reader:device:${deviceId}`).catch(() => {});

// //     return { id, deviceId };
// //   }

// //   async updateDeviceTheme(
// //     creator: CreatorContext,
// //     id: string,
// //     data: {
// //       shopLogoUrl?: string;
// //       backImgUrl?: string;
// //       frontColor?: string;
// //       idleAdState?: 0 | 1;
// //       idleAdInterval?: number;
// //       soundCoin?: 0 | 1;
// //       soundTicket?: 0 | 1;
// //       adImageUrls?: string[];
// //       removeLogo?: boolean;
// //       removeBackground?: boolean;
// //       removeAdImagePaths?: string[];
// //     },
// //   ) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? { id, tenantId: creator.tenantId }
// //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// //     const device = await Device.findOne({ where: where as any });
// //     if (!device) throw new NotFoundError("Device not found");

// //     const existing = (device.theme as Record<string, any>) ?? {};
// //     const nextTheme: Record<string, any> = { ...existing };
// //     const assetRows: {
// //       filename: string;
// //       assetType: "logo" | "background" | "ad";
// //       cloudinaryUrl: string;
// //     }[] = [];

// //     if (data.removeLogo) {
// //       nextTheme.shopLogo = null;
// //       nextTheme.shopLogoUrl = null;
// //     }
// //     if (data.shopLogoUrl) {
// //       const filename = data.shopLogoUrl.split("/").pop()!;
// //       nextTheme.shopLogo = filename;
// //       nextTheme.shopLogoUrl = data.shopLogoUrl;
// //       assetRows.push({
// //         filename,
// //         assetType: "logo",
// //         cloudinaryUrl: data.shopLogoUrl,
// //       });
// //     }

// //     if (data.removeBackground) {
// //       nextTheme.backImg = null;
// //       nextTheme.backImgUrl = null;
// //     }
// //     if (data.backImgUrl) {
// //       const filename = data.backImgUrl.split("/").pop()!;
// //       nextTheme.backImg = filename;
// //       nextTheme.backImgUrl = data.backImgUrl;
// //       assetRows.push({
// //         filename,
// //         assetType: "background",
// //         cloudinaryUrl: data.backImgUrl,
// //       });
// //     }

// //     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
// //     if (data.idleAdState !== undefined)
// //       nextTheme.idleAdState = data.idleAdState;
// //     if (data.idleAdInterval !== undefined)
// //       nextTheme.idleAdInterval = data.idleAdInterval;
// //     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
// //     if (data.soundTicket !== undefined)
// //       nextTheme.soundTicket = data.soundTicket;

// //     if (data.removeAdImagePaths?.length || data.adImageUrls?.length) {
// //       let currentList: { path: string; url?: string }[] = Array.isArray(
// //         existing.imageList,
// //       )
// //         ? existing.imageList
// //         : [];

// //       if (data.removeAdImagePaths?.length) {
// //         const toRemove = new Set(data.removeAdImagePaths);
// //         currentList = currentList.filter((img) => !toRemove.has(img.path));
// //       }

// //       if (data.adImageUrls?.length) {
// //         const newEntries = data.adImageUrls.map((url) => {
// //           const filename = url.split("/").pop()!;
// //           assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
// //           return { path: filename, url };
// //         });
// //         currentList = [...currentList, ...newEntries];
// //       }

// //       nextTheme.imageList = currentList.slice(0, 3);
// //     }

// //     await device.update({ theme: nextTheme } as any);

// //     if (assetRows.length > 0) {
// //       await DeviceThemeAsset.bulkCreate(
// //         assetRows.map((row) => ({ ...row, deviceId: device.id })),
// //       );
// //     }

// //     // NEW - same reasoning as updateDevice above. A logo/background
// //     // change should be visible to the reader on its NEXT poll, not
// //     // held back by a stale cached device row for up to 2 minutes.
// //     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

// //     return this.toSummary(device);
// //   }

// //   private toSummary(device: Device) {
// //     const theme = (device.theme as Record<string, any>) ?? null;
// //     return {
// //       id: device.id,
// //       name: device.name,
// //       macAddress: device.macAddress,
// //       locationId: device.locationId,
// //       price: device.price,
// //       vipPrice: device.vipPrice,
// //       status: device.status,
// //       deviceId: device.deviceId,
// //       balanceCheckDevice: device.balanceCheckDevice,
// //       rfidTapDelay:
// //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// //       inputPolarity:
// //         (device.config as Record<string, unknown> | null)?.inputPolarity ??
// //         null,
// //       inputPulseWidth:
// //         (device.config as Record<string, unknown> | null)?.inputPulseWidth ??
// //         null,
// //       inputSpeed:
// //         (device.config as Record<string, unknown> | null)?.inputSpeed ?? null,
// //       deviceType: device.deviceType,
// //       ticketType: device.ticketType,
// //       dbpInterval: device.dbpInterval,
// //       numberOfPulses: device.numberOfPulses,
// //       reportedFirmwareVersion: device.reportedFirmwareVersion,
// //       reportedFirmwareAt: device.reportedFirmwareAt,
// //       theme: theme
// //         ? {
// //             hasLogo: !!theme.shopLogo,
// //             logoUrl: theme.shopLogoUrl ?? null,
// //             hasBackground: !!theme.backImg,
// //             backgroundUrl: theme.backImgUrl ?? null,
// //             frontColor: theme.frontColor ?? null,
// //             idleAdState: theme.idleAdState ?? 0,
// //             idleAdInterval: theme.idleAdInterval ?? 3,
// //             soundCoin: theme.soundCoin ?? 1,
// //             soundTicket: theme.soundTicket ?? 1,
// //             adImageCount: Array.isArray(theme.imageList)
// //               ? theme.imageList.length
// //               : 0,
// //             adImages: Array.isArray(theme.imageList)
// //               ? theme.imageList.map((img: any) => ({
// //                   path: img.path,
// //                   url: img.url ?? null,
// //                 }))
// //               : [],
// //           }
// //         : null,
// //     };
// //   }
// // }

// // export default new DeviceService();

// // import { UniqueConstraintError, ForeignKeyConstraintError } from "sequelize";
// // import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// // import UnlistedDevice from "../db/models/unlistedDevice";
// // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // import redis from "../config/redis";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class DeviceService {
// //   async listDevices(creator: CreatorContext) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? { tenantId: creator.tenantId }
// //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// //     const devices = await Device.findAll({
// //       where: where as any,
// //       order: [["name", "ASC"]],
// //     });
// //     return devices.map((d) => this.toSummary(d));
// //   }

// //   async listUnlisted() {
// //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// //   }

// //   async createDevice(
// //     creator: CreatorContext,
// //     data: {
// //       name: string;
// //       macAddress: string;
// //       locationId: string;
// //       price: number;
// //       vipPrice?: number;
// //       deviceId: string;
// //       machineNo?: string;
// //       secretKey?: string;
// //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// //       rfidTapDelay?: number;
// //       // NEW (Ver23 vendor doc) - widened from "0 | 1" to admit 2
// //       // ("Gift"). TINYINT column, no DB-level enum, so purely a
// //       // TypeScript change.
// //       ticketType?: 0 | 1 | 2;
// //       dbpInterval?: number;
// //       numberOfPulses?: number;
// //     },
// //   ) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new BadRequestError("You can only add devices to your own branch");
// //     }

// //     try {
// //       const device = await Device.create({
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         name: data.name,
// //         macAddress: data.macAddress.toUpperCase(),
// //         price: data.price.toFixed(2),
// //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// //         deviceId: data.deviceId,
// //         machineNo: data.machineNo,
// //         secretKey: data.secretKey,
// //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// //         ticketType: data.ticketType ?? 1,
// //         dbpInterval: data.dbpInterval ?? 60,
// //         numberOfPulses: data.numberOfPulses ?? 1,
// //         config:
// //           data.rfidTapDelay != null
// //             ? { rfidTapDelay: data.rfidTapDelay }
// //             : undefined,
// //       } as any);

// //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// //       return this.toSummary(device);
// //     } catch (err) {
// //       if (err instanceof UniqueConstraintError) {
// //         throw new BadRequestError(
// //           `deviceId "${data.deviceId}" is already registered to another device`,
// //         );
// //       }
// //       throw err;
// //     }
// //   }

// //   async updateDevice(
// //     creator: CreatorContext,
// //     id: string,
// //     data: Partial<{
// //       name: string;
// //       price: number;
// //       vipPrice: number | null;
// //       status: "active" | "inactive";
// //       machineNo: string;
// //       secretKey: string;
// //       balanceCheckDevice: 0 | 1 | 2 | 3;
// //       deviceType: "game" | "soft_play";
// //       softPlayDurationMinutes: number;
// //       rfidTapDelay: number;
// //       // NEW (Ver23 vendor doc) - same widening as addDevice() above.
// //       ticketType: 0 | 1 | 2;
// //       dbpInterval: number;
// //       numberOfPulses: number;
// //     }>,
// //   ) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? { id, tenantId: creator.tenantId }
// //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// //     const device = await Device.findOne({ where: where as any });
// //     if (!device) throw new NotFoundError("Device not found");

// //     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
// //     const configChanges: Record<string, unknown> = {};
// //     if (softPlayDurationMinutes !== undefined) {
// //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// //     }
// //     if (rfidTapDelay !== undefined) {
// //       configChanges.rfidTapDelay = rfidTapDelay;
// //     }
// //     const nextConfig =
// //       Object.keys(configChanges).length > 0
// //         ? {
// //             ...((device.config as Record<string, unknown>) ?? {}),
// //             ...configChanges,
// //           }
// //         : undefined;

// //     await device.update({
// //       ...rest,
// //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// //       vipPrice:
// //         rest.vipPrice !== undefined
// //           ? rest.vipPrice != null
// //             ? rest.vipPrice.toFixed(2)
// //             : null
// //           : undefined,
// //       config: nextConfig,
// //     } as any);

// //     // NEW - invalidate the reader-gateway's cached copy of this
// //     // device (verifyDeviceSign.middleware.ts). Without this, a
// //     // price/mode/cooldown/dbpInterval change made here could take up
// //     // to 2 minutes (the cache TTL) to actually reach the physical
// //     // reader, instead of its very next poll.
// //     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

// //     return this.toSummary(device);
// //   }

// //   // NEW - there was no way to remove a device at all before this,
// //   // only add/edit. Deleting for real (not just hiding it) frees up
// //   // its deviceId - the one unique identifier the physical reader
// //   // itself sends on every request (see verifyDeviceSign.middleware.ts).
// //   // Once the row is gone, that reader's NEXT poll finds no matching
// //   // Device, so the SAME middleware that already runs today
// //   // automatically upserts it into unlisted_devices - it reappears on
// //   // the "Unlisted Devices" screen on its own, exactly like a reader
// //   // that was never registered. No extra code needed for that part -
// //   // it's the same path a brand-new reader already goes through.
// //   //
// //   // A real hard delete can't always happen, though: device_ticket_events,
// //   // card_game_entitlements, and soft_play_sessions all RESTRICT
// //   // deleting a device they reference (on purpose - losing which
// //   // machine a historical ticket/entitlement/session belonged to would
// //   // silently corrupt the Game Report and entitlement history). So a
// //   // device with ANY play/ticket history can't be hard-deleted - this
// //   // throws a clear, actionable error instead of a raw DB error, and
// //   // points at Disable (status: "inactive" via updateDevice above) as
// //   // the right tool for "stop this device from working" once it's
// //   // ever been used. A brand-new device added by mistake (wrong
// //   // deviceId, duplicate, never actually used) has none of those rows
// //   // yet and deletes cleanly.
// //   async deleteDevice(creator: CreatorContext, id: string) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? { id, tenantId: creator.tenantId }
// //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// //     const device = await Device.findOne({ where: where as any });
// //     if (!device) throw new NotFoundError("Device not found");

// //     const deviceId = device.deviceId;
// //     try {
// //       await device.destroy();
// //     } catch (err) {
// //       if (err instanceof ForeignKeyConstraintError) {
// //         throw new BadRequestError(
// //           "This device has play/ticket history and can't be deleted - " +
// //             "use Disable instead to stop it from working while keeping " +
// //             "its reports and history intact.",
// //         );
// //       }
// //       throw err;
// //     }

// //     // Same cache-invalidation reasoning as updateDevice above - a
// //     // deleted device shouldn't keep answering from a stale cached
// //     // copy for up to 2 minutes after it's gone.
// //     await redis.del(`reader:device:${deviceId}`).catch(() => {});

// //     return { id, deviceId };
// //   }

// //   async updateDeviceTheme(
// //     creator: CreatorContext,
// //     id: string,
// //     data: {
// //       shopLogoUrl?: string;
// //       backImgUrl?: string;
// //       frontColor?: string;
// //       idleAdState?: 0 | 1;
// //       idleAdInterval?: number;
// //       soundCoin?: 0 | 1;
// //       soundTicket?: 0 | 1;
// //       adImageUrls?: string[];
// //       removeLogo?: boolean;
// //       removeBackground?: boolean;
// //       removeAdImagePaths?: string[];
// //     },
// //   ) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? { id, tenantId: creator.tenantId }
// //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// //     const device = await Device.findOne({ where: where as any });
// //     if (!device) throw new NotFoundError("Device not found");

// //     const existing = (device.theme as Record<string, any>) ?? {};
// //     const nextTheme: Record<string, any> = { ...existing };
// //     const assetRows: {
// //       filename: string;
// //       assetType: "logo" | "background" | "ad";
// //       cloudinaryUrl: string;
// //     }[] = [];

// //     if (data.removeLogo) {
// //       nextTheme.shopLogo = null;
// //       nextTheme.shopLogoUrl = null;
// //     }
// //     if (data.shopLogoUrl) {
// //       const filename = data.shopLogoUrl.split("/").pop()!;
// //       nextTheme.shopLogo = filename;
// //       nextTheme.shopLogoUrl = data.shopLogoUrl;
// //       assetRows.push({
// //         filename,
// //         assetType: "logo",
// //         cloudinaryUrl: data.shopLogoUrl,
// //       });
// //     }

// //     if (data.removeBackground) {
// //       nextTheme.backImg = null;
// //       nextTheme.backImgUrl = null;
// //     }
// //     if (data.backImgUrl) {
// //       const filename = data.backImgUrl.split("/").pop()!;
// //       nextTheme.backImg = filename;
// //       nextTheme.backImgUrl = data.backImgUrl;
// //       assetRows.push({
// //         filename,
// //         assetType: "background",
// //         cloudinaryUrl: data.backImgUrl,
// //       });
// //     }

// //     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
// //     if (data.idleAdState !== undefined)
// //       nextTheme.idleAdState = data.idleAdState;
// //     if (data.idleAdInterval !== undefined)
// //       nextTheme.idleAdInterval = data.idleAdInterval;
// //     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
// //     if (data.soundTicket !== undefined)
// //       nextTheme.soundTicket = data.soundTicket;

// //     if (data.removeAdImagePaths?.length || data.adImageUrls?.length) {
// //       let currentList: { path: string; url?: string }[] = Array.isArray(
// //         existing.imageList,
// //       )
// //         ? existing.imageList
// //         : [];

// //       if (data.removeAdImagePaths?.length) {
// //         const toRemove = new Set(data.removeAdImagePaths);
// //         currentList = currentList.filter((img) => !toRemove.has(img.path));
// //       }

// //       if (data.adImageUrls?.length) {
// //         const newEntries = data.adImageUrls.map((url) => {
// //           const filename = url.split("/").pop()!;
// //           assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
// //           return { path: filename, url };
// //         });
// //         currentList = [...currentList, ...newEntries];
// //       }

// //       nextTheme.imageList = currentList.slice(0, 3);
// //     }

// //     await device.update({ theme: nextTheme } as any);

// //     if (assetRows.length > 0) {
// //       await DeviceThemeAsset.bulkCreate(
// //         assetRows.map((row) => ({ ...row, deviceId: device.id })),
// //       );
// //     }

// //     // NEW - same reasoning as updateDevice above. A logo/background
// //     // change should be visible to the reader on its NEXT poll, not
// //     // held back by a stale cached device row for up to 2 minutes.
// //     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

// //     return this.toSummary(device);
// //   }

// //   private toSummary(device: Device) {
// //     const theme = (device.theme as Record<string, any>) ?? null;
// //     return {
// //       id: device.id,
// //       name: device.name,
// //       macAddress: device.macAddress,
// //       locationId: device.locationId,
// //       price: device.price,
// //       vipPrice: device.vipPrice,
// //       status: device.status,
// //       deviceId: device.deviceId,
// //       balanceCheckDevice: device.balanceCheckDevice,
// //       rfidTapDelay:
// //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// //       ticketType: device.ticketType,
// //       dbpInterval: device.dbpInterval,
// //       numberOfPulses: device.numberOfPulses,
// //       reportedFirmwareVersion: device.reportedFirmwareVersion,
// //       reportedFirmwareAt: device.reportedFirmwareAt,
// //       theme: theme
// //         ? {
// //             hasLogo: !!theme.shopLogo,
// //             logoUrl: theme.shopLogoUrl ?? null,
// //             hasBackground: !!theme.backImg,
// //             backgroundUrl: theme.backImgUrl ?? null,
// //             frontColor: theme.frontColor ?? null,
// //             idleAdState: theme.idleAdState ?? 0,
// //             idleAdInterval: theme.idleAdInterval ?? 3,
// //             soundCoin: theme.soundCoin ?? 1,
// //             soundTicket: theme.soundTicket ?? 1,
// //             adImageCount: Array.isArray(theme.imageList)
// //               ? theme.imageList.length
// //               : 0,
// //             adImages: Array.isArray(theme.imageList)
// //               ? theme.imageList.map((img: any) => ({
// //                   path: img.path,
// //                   url: img.url ?? null,
// //                 }))
// //               : [],
// //           }
// //         : null,
// //     };
// //   }
// // }

// // export default new DeviceService();

// import { UniqueConstraintError, ForeignKeyConstraintError } from "sequelize";
// import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// import UnlistedDevice from "../db/models/unlistedDevice";
// import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// import redis from "../config/redis";
// import auditLogService from "./auditLog.service";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }

// // NEW (gate/turnstile) - validates the per-reader coin-output settings
// // the vendor's DEV_INFO response carries (inputPolarity / inputPulseWidth
// // / inputSpeed) and returns only the keys actually supplied, so they merge
// // into device.config without wiping anything else. getDeviceInfo() in
// // readerGateway.service.ts already spreads device.config OVER its
// // defaults (1 / 50 / 4), so no change was needed there - these values
// // simply never had a way in before. inputPulseWidth is NOT clamped to the
// // vendor doc's printed 30~100 range on purpose: the vendor's own support
// // instruction for the turnstile is 200, so the real firmware evidently
// // accepts it - bounded loosely (1..1000) only to catch typos.
// function buildGateConfig(data: {
//   rfidTapDelay?: number;
//   inputPolarity?: number;
//   inputPulseWidth?: number;
//   inputSpeed?: number;
// }): Record<string, number> | undefined {
//   const out: Record<string, number> = {};
//   if (data.rfidTapDelay != null) out.rfidTapDelay = data.rfidTapDelay;
//   if (data.inputPolarity != null) {
//     const v = Number(data.inputPolarity);
//     if (v !== 0 && v !== 1) {
//       throw new BadRequestError("inputPolarity must be 1 (NO) or 0 (NC)");
//     }
//     out.inputPolarity = v;
//   }
//   if (data.inputPulseWidth != null) {
//     const v = Number(data.inputPulseWidth);
//     if (!Number.isInteger(v) || v < 1 || v > 1000) {
//       throw new BadRequestError(
//         "inputPulseWidth must be a whole number between 1 and 1000",
//       );
//     }
//     out.inputPulseWidth = v;
//   }
//   if (data.inputSpeed != null) {
//     const v = Number(data.inputSpeed);
//     if (!Number.isInteger(v) || v < 0 || v > 6) {
//       throw new BadRequestError("inputSpeed must be a whole number 0-6");
//     }
//     out.inputSpeed = v;
//   }
//   return Object.keys(out).length > 0 ? out : undefined;
// }

// class DeviceService {
//   async listDevices(creator: CreatorContext) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { tenantId: creator.tenantId }
//         : { tenantId: creator.tenantId, locationId: creator.locationIds };
//     const devices = await Device.findAll({
//       where: where as any,
//       order: [["name", "ASC"]],
//     });
//     return devices.map((d) => this.toSummary(d));
//   }

//   async listUnlisted() {
//     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
//   }

//   async createDevice(
//     creator: CreatorContext,
//     data: {
//       name: string;
//       macAddress: string;
//       locationId: string;
//       price: number;
//       vipPrice?: number;
//       deviceId: string;
//       machineNo?: string;
//       secretKey?: string;
//       balanceCheckDevice?: 0 | 1 | 2 | 3;
//       rfidTapDelay?: number;
//       // NEW (gate/turnstile) - per-reader coin-output settings.
//       inputPolarity?: 0 | 1;
//       inputPulseWidth?: number;
//       inputSpeed?: number;
//       // NEW (Ver23 vendor doc) - widened from "0 | 1" to admit 2
//       // ("Gift"). TINYINT column, no DB-level enum, so purely a
//       // TypeScript change.
//       ticketType?: 0 | 1 | 2;
//       dbpInterval?: number;
//       numberOfPulses?: number;
//     },
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new BadRequestError("You can only add devices to your own branch");
//     }

//     try {
//       const device = await Device.create({
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         name: data.name,
//         macAddress: data.macAddress.toUpperCase(),
//         price: data.price.toFixed(2),
//         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
//         deviceId: data.deviceId,
//         machineNo: data.machineNo,
//         secretKey: data.secretKey,
//         balanceCheckDevice: data.balanceCheckDevice ?? 0,
//         ticketType: data.ticketType ?? 1,
//         dbpInterval: data.dbpInterval ?? 60,
//         numberOfPulses: data.numberOfPulses ?? 1,
//         config: buildGateConfig(data),
//       } as any);

//       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
//       return this.toSummary(device);
//     } catch (err) {
//       if (err instanceof UniqueConstraintError) {
//         throw new BadRequestError(
//           `deviceId "${data.deviceId}" is already registered to another device`,
//         );
//       }
//       throw err;
//     }
//   }

//   async updateDevice(
//     creator: CreatorContext,
//     id: string,
//     data: Partial<{
//       name: string;
//       price: number;
//       vipPrice: number | null;
//       status: "active" | "inactive";
//       machineNo: string;
//       secretKey: string;
//       balanceCheckDevice: 0 | 1 | 2 | 3;
//       deviceType: "game" | "soft_play";
//       softPlayDurationMinutes: number;
//       rfidTapDelay: number;
//       // NEW (gate/turnstile) - per-reader coin-output settings.
//       inputPolarity: 0 | 1;
//       inputPulseWidth: number;
//       inputSpeed: number;
//       // NEW (Ver23 vendor doc) - same widening as addDevice() above.
//       ticketType: 0 | 1 | 2;
//       dbpInterval: number;
//       numberOfPulses: number;
//     }>,
//   ) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { id, tenantId: creator.tenantId }
//         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

//     const device = await Device.findOne({ where: where as any });
//     if (!device) throw new NotFoundError("Device not found");

//     const {
//       softPlayDurationMinutes,
//       rfidTapDelay,
//       inputPolarity,
//       inputPulseWidth,
//       inputSpeed,
//       ...rest
//     } = data;
//     const configChanges: Record<string, unknown> = {
//       ...buildGateConfig({ inputPolarity, inputPulseWidth, inputSpeed }),
//     };
//     if (softPlayDurationMinutes !== undefined) {
//       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
//     }
//     if (rfidTapDelay !== undefined) {
//       configChanges.rfidTapDelay = rfidTapDelay;
//     }
//     const nextConfig =
//       Object.keys(configChanges).length > 0
//         ? {
//             ...((device.config as Record<string, unknown>) ?? {}),
//             ...configChanges,
//           }
//         : undefined;

//     await device.update({
//       ...rest,
//       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
//       vipPrice:
//         rest.vipPrice !== undefined
//           ? rest.vipPrice != null
//             ? rest.vipPrice.toFixed(2)
//             : null
//           : undefined,
//       config: nextConfig,
//     } as any);

//     // NEW - invalidate the reader-gateway's cached copy of this
//     // device (verifyDeviceSign.middleware.ts). Without this, a
//     // price/mode/cooldown/dbpInterval change made here could take up
//     // to 2 minutes (the cache TTL) to actually reach the physical
//     // reader, instead of its very next poll.
//     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

//     return this.toSummary(device);
//   }

//   // NEW (Ver24 vendor doc) - ask the physical reader to restart itself.
//   // The reader is pull-based: this only sets a flag; the reader gets
//   // reboot:1 on its next GET_BPARAM poll (<= its DBPInterval, default 60s)
//   // and the flag clears itself when the reader's start-up DEV_INFO arrives.
//   async requestReboot(actor: CreatorContext & { userId: string }, id: string) {
//     const device = await this.findScoped(actor, id);
//     await device.update({
//       rebootRequestedAt: new Date(),
//       rebootSentAt: null,
//     } as any);
//     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId: device.locationId,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: "update",
//       entityType: "device",
//       entityId: device.id,
//       summary: `Reboot requested for reader ${device.name}`.slice(0, 300),
//       meta: { event: "device_reboot_requested", deviceId: device.deviceId },
//     });
//     return this.toSummary(device);
//   }

//   async cancelReboot(actor: CreatorContext & { userId: string }, id: string) {
//     const device = await this.findScoped(actor, id);
//     await device.update({ rebootRequestedAt: null, rebootSentAt: null } as any);
//     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId: device.locationId,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: "update",
//       entityType: "device",
//       entityId: device.id,
//       summary: `Reboot cancelled for reader ${device.name}`.slice(0, 300),
//       meta: { event: "device_reboot_cancelled", deviceId: device.deviceId },
//     });
//     return this.toSummary(device);
//   }

//   // Same tenant / branch scoping updateDevice() uses.
//   private async findScoped(creator: CreatorContext, id: string) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { id, tenantId: creator.tenantId }
//         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };
//     const device = await Device.findOne({ where: where as any });
//     if (!device) throw new NotFoundError("Device not found");
//     return device;
//   }

//   // NEW - there was no way to remove a device at all before this,
//   // only add/edit. Deleting for real (not just hiding it) frees up
//   // its deviceId - the one unique identifier the physical reader
//   // itself sends on every request (see verifyDeviceSign.middleware.ts).
//   // Once the row is gone, that reader's NEXT poll finds no matching
//   // Device, so the SAME middleware that already runs today
//   // automatically upserts it into unlisted_devices - it reappears on
//   // the "Unlisted Devices" screen on its own, exactly like a reader
//   // that was never registered. No extra code needed for that part -
//   // it's the same path a brand-new reader already goes through.
//   //
//   // A real hard delete can't always happen, though: device_ticket_events,
//   // card_game_entitlements, and soft_play_sessions all RESTRICT
//   // deleting a device they reference (on purpose - losing which
//   // machine a historical ticket/entitlement/session belonged to would
//   // silently corrupt the Game Report and entitlement history). So a
//   // device with ANY play/ticket history can't be hard-deleted - this
//   // throws a clear, actionable error instead of a raw DB error, and
//   // points at Disable (status: "inactive" via updateDevice above) as
//   // the right tool for "stop this device from working" once it's
//   // ever been used. A brand-new device added by mistake (wrong
//   // deviceId, duplicate, never actually used) has none of those rows
//   // yet and deletes cleanly.
//   async deleteDevice(creator: CreatorContext, id: string) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { id, tenantId: creator.tenantId }
//         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

//     const device = await Device.findOne({ where: where as any });
//     if (!device) throw new NotFoundError("Device not found");

//     const deviceId = device.deviceId;
//     try {
//       await device.destroy();
//     } catch (err) {
//       if (err instanceof ForeignKeyConstraintError) {
//         throw new BadRequestError(
//           "This device has play/ticket history and can't be deleted - " +
//             "use Disable instead to stop it from working while keeping " +
//             "its reports and history intact.",
//         );
//       }
//       throw err;
//     }

//     // Same cache-invalidation reasoning as updateDevice above - a
//     // deleted device shouldn't keep answering from a stale cached
//     // copy for up to 2 minutes after it's gone.
//     await redis.del(`reader:device:${deviceId}`).catch(() => {});

//     return { id, deviceId };
//   }

//   async updateDeviceTheme(
//     creator: CreatorContext,
//     id: string,
//     data: {
//       shopLogoUrl?: string;
//       backImgUrl?: string;
//       frontColor?: string;
//       idleAdState?: 0 | 1;
//       idleAdInterval?: number;
//       soundCoin?: 0 | 1;
//       soundTicket?: 0 | 1;
//       adImageUrls?: string[];
//       removeLogo?: boolean;
//       removeBackground?: boolean;
//       removeAdImagePaths?: string[];
//     },
//   ) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { id, tenantId: creator.tenantId }
//         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

//     const device = await Device.findOne({ where: where as any });
//     if (!device) throw new NotFoundError("Device not found");

//     const existing = (device.theme as Record<string, any>) ?? {};
//     const nextTheme: Record<string, any> = { ...existing };
//     const assetRows: {
//       filename: string;
//       assetType: "logo" | "background" | "ad";
//       cloudinaryUrl: string;
//     }[] = [];

//     if (data.removeLogo) {
//       nextTheme.shopLogo = null;
//       nextTheme.shopLogoUrl = null;
//     }
//     if (data.shopLogoUrl) {
//       const filename = data.shopLogoUrl.split("/").pop()!;
//       nextTheme.shopLogo = filename;
//       nextTheme.shopLogoUrl = data.shopLogoUrl;
//       assetRows.push({
//         filename,
//         assetType: "logo",
//         cloudinaryUrl: data.shopLogoUrl,
//       });
//     }

//     if (data.removeBackground) {
//       nextTheme.backImg = null;
//       nextTheme.backImgUrl = null;
//     }
//     if (data.backImgUrl) {
//       const filename = data.backImgUrl.split("/").pop()!;
//       nextTheme.backImg = filename;
//       nextTheme.backImgUrl = data.backImgUrl;
//       assetRows.push({
//         filename,
//         assetType: "background",
//         cloudinaryUrl: data.backImgUrl,
//       });
//     }

//     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
//     if (data.idleAdState !== undefined)
//       nextTheme.idleAdState = data.idleAdState;
//     if (data.idleAdInterval !== undefined)
//       nextTheme.idleAdInterval = data.idleAdInterval;
//     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
//     if (data.soundTicket !== undefined)
//       nextTheme.soundTicket = data.soundTicket;

//     if (data.removeAdImagePaths?.length || data.adImageUrls?.length) {
//       let currentList: { path: string; url?: string }[] = Array.isArray(
//         existing.imageList,
//       )
//         ? existing.imageList
//         : [];

//       if (data.removeAdImagePaths?.length) {
//         const toRemove = new Set(data.removeAdImagePaths);
//         currentList = currentList.filter((img) => !toRemove.has(img.path));
//       }

//       if (data.adImageUrls?.length) {
//         const newEntries = data.adImageUrls.map((url) => {
//           const filename = url.split("/").pop()!;
//           assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
//           return { path: filename, url };
//         });
//         currentList = [...currentList, ...newEntries];
//       }

//       nextTheme.imageList = currentList.slice(0, 3);
//     }

//     await device.update({ theme: nextTheme } as any);

//     if (assetRows.length > 0) {
//       await DeviceThemeAsset.bulkCreate(
//         assetRows.map((row) => ({ ...row, deviceId: device.id })),
//       );
//     }

//     // NEW - same reasoning as updateDevice above. A logo/background
//     // change should be visible to the reader on its NEXT poll, not
//     // held back by a stale cached device row for up to 2 minutes.
//     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

//     return this.toSummary(device);
//   }

//   private toSummary(device: Device) {
//     const theme = (device.theme as Record<string, any>) ?? null;
//     return {
//       id: device.id,
//       name: device.name,
//       macAddress: device.macAddress,
//       locationId: device.locationId,
//       price: device.price,
//       vipPrice: device.vipPrice,
//       status: device.status,
//       deviceId: device.deviceId,
//       balanceCheckDevice: device.balanceCheckDevice,
//       rfidTapDelay:
//         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
//       inputPolarity:
//         (device.config as Record<string, unknown> | null)?.inputPolarity ??
//         null,
//       inputPulseWidth:
//         (device.config as Record<string, unknown> | null)?.inputPulseWidth ??
//         null,
//       inputSpeed:
//         (device.config as Record<string, unknown> | null)?.inputSpeed ?? null,
//       deviceType: device.deviceType,
//       ticketType: device.ticketType,
//       dbpInterval: device.dbpInterval,
//       numberOfPulses: device.numberOfPulses,
//       reportedFirmwareVersion: device.reportedFirmwareVersion,
//       reportedFirmwareAt: device.reportedFirmwareAt,
//       rebootRequestedAt: device.rebootRequestedAt ?? null,
//       rebootPending:
//         !!device.rebootRequestedAt &&
//         Date.now() - new Date(device.rebootRequestedAt).getTime() <=
//           REBOOT_REQUEST_TTL_MS,
//       theme: theme
//         ? {
//             hasLogo: !!theme.shopLogo,
//             logoUrl: theme.shopLogoUrl ?? null,
//             hasBackground: !!theme.backImg,
//             backgroundUrl: theme.backImgUrl ?? null,
//             frontColor: theme.frontColor ?? null,
//             idleAdState: theme.idleAdState ?? 0,
//             idleAdInterval: theme.idleAdInterval ?? 3,
//             soundCoin: theme.soundCoin ?? 1,
//             soundTicket: theme.soundTicket ?? 1,
//             adImageCount: Array.isArray(theme.imageList)
//               ? theme.imageList.length
//               : 0,
//             adImages: Array.isArray(theme.imageList)
//               ? theme.imageList.map((img: any) => ({
//                   path: img.path,
//                   url: img.url ?? null,
//                 }))
//               : [],
//           }
//         : null,
//     };
//   }
// }

// export default new DeviceService();

// import { UniqueConstraintError, ForeignKeyConstraintError } from "sequelize";
// import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
// import UnlistedDevice from "../db/models/unlistedDevice";
// import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// import redis from "../config/redis";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }

// class DeviceService {
//   async listDevices(creator: CreatorContext) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { tenantId: creator.tenantId }
//         : { tenantId: creator.tenantId, locationId: creator.locationIds };
//     const devices = await Device.findAll({
//       where: where as any,
//       order: [["name", "ASC"]],
//     });
//     return devices.map((d) => this.toSummary(d));
//   }

//   async listUnlisted() {
//     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
//   }

//   async createDevice(
//     creator: CreatorContext,
//     data: {
//       name: string;
//       macAddress: string;
//       locationId: string;
//       price: number;
//       vipPrice?: number;
//       deviceId: string;
//       machineNo?: string;
//       secretKey?: string;
//       balanceCheckDevice?: 0 | 1 | 2 | 3;
//       rfidTapDelay?: number;
//       // NEW (Ver23 vendor doc) - widened from "0 | 1" to admit 2
//       // ("Gift"). TINYINT column, no DB-level enum, so purely a
//       // TypeScript change.
//       ticketType?: 0 | 1 | 2;
//       dbpInterval?: number;
//       numberOfPulses?: number;
//     },
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new BadRequestError("You can only add devices to your own branch");
//     }

//     try {
//       const device = await Device.create({
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         name: data.name,
//         macAddress: data.macAddress.toUpperCase(),
//         price: data.price.toFixed(2),
//         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
//         deviceId: data.deviceId,
//         machineNo: data.machineNo,
//         secretKey: data.secretKey,
//         balanceCheckDevice: data.balanceCheckDevice ?? 0,
//         ticketType: data.ticketType ?? 1,
//         dbpInterval: data.dbpInterval ?? 60,
//         numberOfPulses: data.numberOfPulses ?? 1,
//         config:
//           data.rfidTapDelay != null
//             ? { rfidTapDelay: data.rfidTapDelay }
//             : undefined,
//       } as any);

//       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
//       return this.toSummary(device);
//     } catch (err) {
//       if (err instanceof UniqueConstraintError) {
//         throw new BadRequestError(
//           `deviceId "${data.deviceId}" is already registered to another device`,
//         );
//       }
//       throw err;
//     }
//   }

//   async updateDevice(
//     creator: CreatorContext,
//     id: string,
//     data: Partial<{
//       name: string;
//       price: number;
//       vipPrice: number | null;
//       status: "active" | "inactive";
//       machineNo: string;
//       secretKey: string;
//       balanceCheckDevice: 0 | 1 | 2 | 3;
//       deviceType: "game" | "soft_play";
//       softPlayDurationMinutes: number;
//       rfidTapDelay: number;
//       // NEW (Ver23 vendor doc) - same widening as addDevice() above.
//       ticketType: 0 | 1 | 2;
//       dbpInterval: number;
//       numberOfPulses: number;
//     }>,
//   ) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { id, tenantId: creator.tenantId }
//         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

//     const device = await Device.findOne({ where: where as any });
//     if (!device) throw new NotFoundError("Device not found");

//     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
//     const configChanges: Record<string, unknown> = {};
//     if (softPlayDurationMinutes !== undefined) {
//       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
//     }
//     if (rfidTapDelay !== undefined) {
//       configChanges.rfidTapDelay = rfidTapDelay;
//     }
//     const nextConfig =
//       Object.keys(configChanges).length > 0
//         ? {
//             ...((device.config as Record<string, unknown>) ?? {}),
//             ...configChanges,
//           }
//         : undefined;

//     await device.update({
//       ...rest,
//       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
//       vipPrice:
//         rest.vipPrice !== undefined
//           ? rest.vipPrice != null
//             ? rest.vipPrice.toFixed(2)
//             : null
//           : undefined,
//       config: nextConfig,
//     } as any);

//     // NEW - invalidate the reader-gateway's cached copy of this
//     // device (verifyDeviceSign.middleware.ts). Without this, a
//     // price/mode/cooldown/dbpInterval change made here could take up
//     // to 2 minutes (the cache TTL) to actually reach the physical
//     // reader, instead of its very next poll.
//     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

//     return this.toSummary(device);
//   }

//   // NEW - there was no way to remove a device at all before this,
//   // only add/edit. Deleting for real (not just hiding it) frees up
//   // its deviceId - the one unique identifier the physical reader
//   // itself sends on every request (see verifyDeviceSign.middleware.ts).
//   // Once the row is gone, that reader's NEXT poll finds no matching
//   // Device, so the SAME middleware that already runs today
//   // automatically upserts it into unlisted_devices - it reappears on
//   // the "Unlisted Devices" screen on its own, exactly like a reader
//   // that was never registered. No extra code needed for that part -
//   // it's the same path a brand-new reader already goes through.
//   //
//   // A real hard delete can't always happen, though: device_ticket_events,
//   // card_game_entitlements, and soft_play_sessions all RESTRICT
//   // deleting a device they reference (on purpose - losing which
//   // machine a historical ticket/entitlement/session belonged to would
//   // silently corrupt the Game Report and entitlement history). So a
//   // device with ANY play/ticket history can't be hard-deleted - this
//   // throws a clear, actionable error instead of a raw DB error, and
//   // points at Disable (status: "inactive" via updateDevice above) as
//   // the right tool for "stop this device from working" once it's
//   // ever been used. A brand-new device added by mistake (wrong
//   // deviceId, duplicate, never actually used) has none of those rows
//   // yet and deletes cleanly.
//   async deleteDevice(creator: CreatorContext, id: string) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { id, tenantId: creator.tenantId }
//         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

//     const device = await Device.findOne({ where: where as any });
//     if (!device) throw new NotFoundError("Device not found");

//     const deviceId = device.deviceId;
//     try {
//       await device.destroy();
//     } catch (err) {
//       if (err instanceof ForeignKeyConstraintError) {
//         throw new BadRequestError(
//           "This device has play/ticket history and can't be deleted - " +
//             "use Disable instead to stop it from working while keeping " +
//             "its reports and history intact.",
//         );
//       }
//       throw err;
//     }

//     // Same cache-invalidation reasoning as updateDevice above - a
//     // deleted device shouldn't keep answering from a stale cached
//     // copy for up to 2 minutes after it's gone.
//     await redis.del(`reader:device:${deviceId}`).catch(() => {});

//     return { id, deviceId };
//   }

//   async updateDeviceTheme(
//     creator: CreatorContext,
//     id: string,
//     data: {
//       shopLogoUrl?: string;
//       backImgUrl?: string;
//       frontColor?: string;
//       idleAdState?: 0 | 1;
//       idleAdInterval?: number;
//       soundCoin?: 0 | 1;
//       soundTicket?: 0 | 1;
//       adImageUrls?: string[];
//       removeLogo?: boolean;
//       removeBackground?: boolean;
//       removeAdImagePaths?: string[];
//     },
//   ) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { id, tenantId: creator.tenantId }
//         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

//     const device = await Device.findOne({ where: where as any });
//     if (!device) throw new NotFoundError("Device not found");

//     const existing = (device.theme as Record<string, any>) ?? {};
//     const nextTheme: Record<string, any> = { ...existing };
//     const assetRows: {
//       filename: string;
//       assetType: "logo" | "background" | "ad";
//       cloudinaryUrl: string;
//     }[] = [];

//     if (data.removeLogo) {
//       nextTheme.shopLogo = null;
//       nextTheme.shopLogoUrl = null;
//     }
//     if (data.shopLogoUrl) {
//       const filename = data.shopLogoUrl.split("/").pop()!;
//       nextTheme.shopLogo = filename;
//       nextTheme.shopLogoUrl = data.shopLogoUrl;
//       assetRows.push({
//         filename,
//         assetType: "logo",
//         cloudinaryUrl: data.shopLogoUrl,
//       });
//     }

//     if (data.removeBackground) {
//       nextTheme.backImg = null;
//       nextTheme.backImgUrl = null;
//     }
//     if (data.backImgUrl) {
//       const filename = data.backImgUrl.split("/").pop()!;
//       nextTheme.backImg = filename;
//       nextTheme.backImgUrl = data.backImgUrl;
//       assetRows.push({
//         filename,
//         assetType: "background",
//         cloudinaryUrl: data.backImgUrl,
//       });
//     }

//     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
//     if (data.idleAdState !== undefined)
//       nextTheme.idleAdState = data.idleAdState;
//     if (data.idleAdInterval !== undefined)
//       nextTheme.idleAdInterval = data.idleAdInterval;
//     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
//     if (data.soundTicket !== undefined)
//       nextTheme.soundTicket = data.soundTicket;

//     if (data.removeAdImagePaths?.length || data.adImageUrls?.length) {
//       let currentList: { path: string; url?: string }[] = Array.isArray(
//         existing.imageList,
//       )
//         ? existing.imageList
//         : [];

//       if (data.removeAdImagePaths?.length) {
//         const toRemove = new Set(data.removeAdImagePaths);
//         currentList = currentList.filter((img) => !toRemove.has(img.path));
//       }

//       if (data.adImageUrls?.length) {
//         const newEntries = data.adImageUrls.map((url) => {
//           const filename = url.split("/").pop()!;
//           assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
//           return { path: filename, url };
//         });
//         currentList = [...currentList, ...newEntries];
//       }

//       nextTheme.imageList = currentList.slice(0, 3);
//     }

//     await device.update({ theme: nextTheme } as any);

//     if (assetRows.length > 0) {
//       await DeviceThemeAsset.bulkCreate(
//         assetRows.map((row) => ({ ...row, deviceId: device.id })),
//       );
//     }

//     // NEW - same reasoning as updateDevice above. A logo/background
//     // change should be visible to the reader on its NEXT poll, not
//     // held back by a stale cached device row for up to 2 minutes.
//     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

//     return this.toSummary(device);
//   }

//   private toSummary(device: Device) {
//     const theme = (device.theme as Record<string, any>) ?? null;
//     return {
//       id: device.id,
//       name: device.name,
//       macAddress: device.macAddress,
//       locationId: device.locationId,
//       price: device.price,
//       vipPrice: device.vipPrice,
//       status: device.status,
//       deviceId: device.deviceId,
//       balanceCheckDevice: device.balanceCheckDevice,
//       rfidTapDelay:
//         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
//       ticketType: device.ticketType,
//       dbpInterval: device.dbpInterval,
//       numberOfPulses: device.numberOfPulses,
//       reportedFirmwareVersion: device.reportedFirmwareVersion,
//       reportedFirmwareAt: device.reportedFirmwareAt,
//       theme: theme
//         ? {
//             hasLogo: !!theme.shopLogo,
//             logoUrl: theme.shopLogoUrl ?? null,
//             hasBackground: !!theme.backImg,
//             backgroundUrl: theme.backImgUrl ?? null,
//             frontColor: theme.frontColor ?? null,
//             idleAdState: theme.idleAdState ?? 0,
//             idleAdInterval: theme.idleAdInterval ?? 3,
//             soundCoin: theme.soundCoin ?? 1,
//             soundTicket: theme.soundTicket ?? 1,
//             adImageCount: Array.isArray(theme.imageList)
//               ? theme.imageList.length
//               : 0,
//             adImages: Array.isArray(theme.imageList)
//               ? theme.imageList.map((img: any) => ({
//                   path: img.path,
//                   url: img.url ?? null,
//                 }))
//               : [],
//           }
//         : null,
//     };
//   }
// }

// export default new DeviceService();

import { UniqueConstraintError, ForeignKeyConstraintError } from "sequelize";
import Device, { REBOOT_REQUEST_TTL_MS } from "../db/models/device";
import UnlistedDevice from "../db/models/unlistedDevice";
import DeviceThemeAsset from "../db/models/deviceThemeAsset";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
import redis from "../config/redis";
import {
  getReaderPresence,
  emptyPresence,
  onlineWithinSeconds,
} from "../utils/readerPresence.util";
import auditLogService from "./auditLog.service";

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
}

// NEW (gate/turnstile) - validates the per-reader coin-output settings
// the vendor's DEV_INFO response carries (inputPolarity / inputPulseWidth
// / inputSpeed) and returns only the keys actually supplied, so they merge
// into device.config without wiping anything else. getDeviceInfo() in
// readerGateway.service.ts already spreads device.config OVER its
// defaults (1 / 50 / 4), so no change was needed there - these values
// simply never had a way in before. inputPulseWidth is NOT clamped to the
// vendor doc's printed 30~100 range on purpose: the vendor's own support
// instruction for the turnstile is 200, so the real firmware evidently
// accepts it - bounded loosely (1..1000) only to catch typos.
function buildGateConfig(data: {
  rfidTapDelay?: number;
  inputPolarity?: number;
  inputPulseWidth?: number;
  inputSpeed?: number;
}): Record<string, number> | undefined {
  const out: Record<string, number> = {};
  if (data.rfidTapDelay != null) out.rfidTapDelay = data.rfidTapDelay;
  if (data.inputPolarity != null) {
    const v = Number(data.inputPolarity);
    if (v !== 0 && v !== 1) {
      throw new BadRequestError("inputPolarity must be 1 (NO) or 0 (NC)");
    }
    out.inputPolarity = v;
  }
  if (data.inputPulseWidth != null) {
    const v = Number(data.inputPulseWidth);
    if (!Number.isInteger(v) || v < 1 || v > 1000) {
      throw new BadRequestError(
        "inputPulseWidth must be a whole number between 1 and 1000",
      );
    }
    out.inputPulseWidth = v;
  }
  if (data.inputSpeed != null) {
    const v = Number(data.inputSpeed);
    if (!Number.isInteger(v) || v < 0 || v > 6) {
      throw new BadRequestError("inputSpeed must be a whole number 0-6");
    }
    out.inputSpeed = v;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

class DeviceService {
  async listDevices(creator: CreatorContext) {
    const where =
      creator.role === "tenant_super_admin"
        ? { tenantId: creator.tenantId }
        : { tenantId: creator.tenantId, locationId: creator.locationIds };
    const devices = await Device.findAll({
      where: where as any,
      order: [["name", "ASC"]],
    });
    // Live reader status (Redis): last check-in + last restart, so the
    // Devices screen can show Online / Offline / Rebooting per reader.
    const presence = await getReaderPresence(devices.map((d) => d.deviceId));
    return devices.map((d) => ({
      ...this.toSummary(d),
      ...((d.deviceId && presence.get(d.deviceId)) || emptyPresence()),
      onlineWithinSeconds: onlineWithinSeconds(d.dbpInterval),
    }));
  }

  async listUnlisted() {
    return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
  }

  async createDevice(
    creator: CreatorContext,
    data: {
      name: string;
      macAddress: string;
      locationId: string;
      price: number;
      vipPrice?: number;
      deviceId: string;
      machineNo?: string;
      secretKey?: string;
      balanceCheckDevice?: 0 | 1 | 2 | 3;
      rfidTapDelay?: number;
      // NEW (gate/turnstile) - per-reader coin-output settings.
      inputPolarity?: 0 | 1;
      inputPulseWidth?: number;
      inputSpeed?: number;
      // NEW (Ver23 vendor doc) - widened from "0 | 1" to admit 2
      // ("Gift"). TINYINT column, no DB-level enum, so purely a
      // TypeScript change.
      ticketType?: 0 | 1 | 2;
      dbpInterval?: number;
      numberOfPulses?: number;
    },
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new BadRequestError("You can only add devices to your own branch");
    }

    try {
      const device = await Device.create({
        tenantId: creator.tenantId,
        locationId: data.locationId,
        name: data.name,
        macAddress: data.macAddress.toUpperCase(),
        price: data.price.toFixed(2),
        vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
        deviceId: data.deviceId,
        machineNo: data.machineNo,
        secretKey: data.secretKey,
        balanceCheckDevice: data.balanceCheckDevice ?? 0,
        ticketType: data.ticketType ?? 1,
        dbpInterval: data.dbpInterval ?? 60,
        numberOfPulses: data.numberOfPulses ?? 1,
        config: buildGateConfig(data),
      } as any);

      await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
      return this.toSummary(device);
    } catch (err) {
      if (err instanceof UniqueConstraintError) {
        throw new BadRequestError(
          `deviceId "${data.deviceId}" is already registered to another device`,
        );
      }
      throw err;
    }
  }

  async updateDevice(
    creator: CreatorContext,
    id: string,
    data: Partial<{
      name: string;
      price: number;
      vipPrice: number | null;
      status: "active" | "inactive";
      machineNo: string;
      secretKey: string;
      balanceCheckDevice: 0 | 1 | 2 | 3;
      deviceType: "game" | "soft_play";
      softPlayDurationMinutes: number;
      rfidTapDelay: number;
      // NEW (gate/turnstile) - per-reader coin-output settings.
      inputPolarity: 0 | 1;
      inputPulseWidth: number;
      inputSpeed: number;
      // NEW (Ver23 vendor doc) - same widening as addDevice() above.
      ticketType: 0 | 1 | 2;
      dbpInterval: number;
      numberOfPulses: number;
    }>,
  ) {
    const where =
      creator.role === "tenant_super_admin"
        ? { id, tenantId: creator.tenantId }
        : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

    const device = await Device.findOne({ where: where as any });
    if (!device) throw new NotFoundError("Device not found");

    const {
      softPlayDurationMinutes,
      rfidTapDelay,
      inputPolarity,
      inputPulseWidth,
      inputSpeed,
      ...rest
    } = data;
    const configChanges: Record<string, unknown> = {
      ...buildGateConfig({ inputPolarity, inputPulseWidth, inputSpeed }),
    };
    if (softPlayDurationMinutes !== undefined) {
      configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
    }
    if (rfidTapDelay !== undefined) {
      configChanges.rfidTapDelay = rfidTapDelay;
    }
    const nextConfig =
      Object.keys(configChanges).length > 0
        ? {
            ...((device.config as Record<string, unknown>) ?? {}),
            ...configChanges,
          }
        : undefined;

    await device.update({
      ...rest,
      price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
      vipPrice:
        rest.vipPrice !== undefined
          ? rest.vipPrice != null
            ? rest.vipPrice.toFixed(2)
            : null
          : undefined,
      config: nextConfig,
    } as any);

    // NEW - invalidate the reader-gateway's cached copy of this
    // device (verifyDeviceSign.middleware.ts). Without this, a
    // price/mode/cooldown/dbpInterval change made here could take up
    // to 2 minutes (the cache TTL) to actually reach the physical
    // reader, instead of its very next poll.
    await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

    return this.toSummary(device);
  }

  // NEW (Ver24 vendor doc) - ask the physical reader to restart itself.
  // The reader is pull-based: this only sets a flag; the reader gets
  // reboot:1 on its next GET_BPARAM poll (<= its DBPInterval, default 60s)
  // and the flag clears itself when the reader's start-up DEV_INFO arrives.
  async requestReboot(actor: CreatorContext & { userId: string }, id: string) {
    const device = await this.findScoped(actor, id);
    await device.update({
      rebootRequestedAt: new Date(),
      rebootSentAt: null,
    } as any);
    await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: device.locationId,
      actorId: actor.userId,
      actorRole: actor.role,
      action: "update",
      entityType: "device",
      entityId: device.id,
      summary: `Reboot requested for reader ${device.name}`.slice(0, 300),
      meta: { event: "device_reboot_requested", deviceId: device.deviceId },
    });
    return this.toSummary(device);
  }

  async cancelReboot(actor: CreatorContext & { userId: string }, id: string) {
    const device = await this.findScoped(actor, id);
    await device.update({ rebootRequestedAt: null, rebootSentAt: null } as any);
    await redis.del(`reader:device:${device.deviceId}`).catch(() => {});
    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: device.locationId,
      actorId: actor.userId,
      actorRole: actor.role,
      action: "update",
      entityType: "device",
      entityId: device.id,
      summary: `Reboot cancelled for reader ${device.name}`.slice(0, 300),
      meta: { event: "device_reboot_cancelled", deviceId: device.deviceId },
    });
    return this.toSummary(device);
  }

  // Same tenant / branch scoping updateDevice() uses.
  private async findScoped(creator: CreatorContext, id: string) {
    const where =
      creator.role === "tenant_super_admin"
        ? { id, tenantId: creator.tenantId }
        : { id, tenantId: creator.tenantId, locationId: creator.locationIds };
    const device = await Device.findOne({ where: where as any });
    if (!device) throw new NotFoundError("Device not found");
    return device;
  }

  // NEW - there was no way to remove a device at all before this,
  // only add/edit. Deleting for real (not just hiding it) frees up
  // its deviceId - the one unique identifier the physical reader
  // itself sends on every request (see verifyDeviceSign.middleware.ts).
  // Once the row is gone, that reader's NEXT poll finds no matching
  // Device, so the SAME middleware that already runs today
  // automatically upserts it into unlisted_devices - it reappears on
  // the "Unlisted Devices" screen on its own, exactly like a reader
  // that was never registered. No extra code needed for that part -
  // it's the same path a brand-new reader already goes through.
  //
  // A real hard delete can't always happen, though: device_ticket_events,
  // card_game_entitlements, and soft_play_sessions all RESTRICT
  // deleting a device they reference (on purpose - losing which
  // machine a historical ticket/entitlement/session belonged to would
  // silently corrupt the Game Report and entitlement history). So a
  // device with ANY play/ticket history can't be hard-deleted - this
  // throws a clear, actionable error instead of a raw DB error, and
  // points at Disable (status: "inactive" via updateDevice above) as
  // the right tool for "stop this device from working" once it's
  // ever been used. A brand-new device added by mistake (wrong
  // deviceId, duplicate, never actually used) has none of those rows
  // yet and deletes cleanly.
  async deleteDevice(creator: CreatorContext, id: string) {
    const where =
      creator.role === "tenant_super_admin"
        ? { id, tenantId: creator.tenantId }
        : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

    const device = await Device.findOne({ where: where as any });
    if (!device) throw new NotFoundError("Device not found");

    const deviceId = device.deviceId;
    try {
      await device.destroy();
    } catch (err) {
      if (err instanceof ForeignKeyConstraintError) {
        throw new BadRequestError(
          "This device has play/ticket history and can't be deleted - " +
            "use Disable instead to stop it from working while keeping " +
            "its reports and history intact.",
        );
      }
      throw err;
    }

    // Same cache-invalidation reasoning as updateDevice above - a
    // deleted device shouldn't keep answering from a stale cached
    // copy for up to 2 minutes after it's gone.
    await redis.del(`reader:device:${deviceId}`).catch(() => {});

    return { id, deviceId };
  }

  async updateDeviceTheme(
    creator: CreatorContext,
    id: string,
    data: {
      shopLogoUrl?: string;
      backImgUrl?: string;
      frontColor?: string;
      idleAdState?: 0 | 1;
      idleAdInterval?: number;
      soundCoin?: 0 | 1;
      soundTicket?: 0 | 1;
      adImageUrls?: string[];
      removeLogo?: boolean;
      removeBackground?: boolean;
      removeAdImagePaths?: string[];
    },
  ) {
    const where =
      creator.role === "tenant_super_admin"
        ? { id, tenantId: creator.tenantId }
        : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

    const device = await Device.findOne({ where: where as any });
    if (!device) throw new NotFoundError("Device not found");

    const existing = (device.theme as Record<string, any>) ?? {};
    const nextTheme: Record<string, any> = { ...existing };
    const assetRows: {
      filename: string;
      assetType: "logo" | "background" | "ad";
      cloudinaryUrl: string;
    }[] = [];

    if (data.removeLogo) {
      nextTheme.shopLogo = null;
      nextTheme.shopLogoUrl = null;
    }
    if (data.shopLogoUrl) {
      const filename = data.shopLogoUrl.split("/").pop()!;
      nextTheme.shopLogo = filename;
      nextTheme.shopLogoUrl = data.shopLogoUrl;
      assetRows.push({
        filename,
        assetType: "logo",
        cloudinaryUrl: data.shopLogoUrl,
      });
    }

    if (data.removeBackground) {
      nextTheme.backImg = null;
      nextTheme.backImgUrl = null;
    }
    if (data.backImgUrl) {
      const filename = data.backImgUrl.split("/").pop()!;
      nextTheme.backImg = filename;
      nextTheme.backImgUrl = data.backImgUrl;
      assetRows.push({
        filename,
        assetType: "background",
        cloudinaryUrl: data.backImgUrl,
      });
    }

    if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
    if (data.idleAdState !== undefined)
      nextTheme.idleAdState = data.idleAdState;
    if (data.idleAdInterval !== undefined)
      nextTheme.idleAdInterval = data.idleAdInterval;
    if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
    if (data.soundTicket !== undefined)
      nextTheme.soundTicket = data.soundTicket;

    if (data.removeAdImagePaths?.length || data.adImageUrls?.length) {
      let currentList: { path: string; url?: string }[] = Array.isArray(
        existing.imageList,
      )
        ? existing.imageList
        : [];

      if (data.removeAdImagePaths?.length) {
        const toRemove = new Set(data.removeAdImagePaths);
        currentList = currentList.filter((img) => !toRemove.has(img.path));
      }

      if (data.adImageUrls?.length) {
        const newEntries = data.adImageUrls.map((url) => {
          const filename = url.split("/").pop()!;
          assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
          return { path: filename, url };
        });
        currentList = [...currentList, ...newEntries];
      }

      nextTheme.imageList = currentList.slice(0, 3);
    }

    await device.update({ theme: nextTheme } as any);

    if (assetRows.length > 0) {
      await DeviceThemeAsset.bulkCreate(
        assetRows.map((row) => ({ ...row, deviceId: device.id })),
      );
    }

    // NEW - same reasoning as updateDevice above. A logo/background
    // change should be visible to the reader on its NEXT poll, not
    // held back by a stale cached device row for up to 2 minutes.
    await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

    return this.toSummary(device);
  }

  private toSummary(device: Device) {
    const theme = (device.theme as Record<string, any>) ?? null;
    return {
      id: device.id,
      name: device.name,
      macAddress: device.macAddress,
      locationId: device.locationId,
      price: device.price,
      vipPrice: device.vipPrice,
      status: device.status,
      deviceId: device.deviceId,
      balanceCheckDevice: device.balanceCheckDevice,
      rfidTapDelay:
        (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
      inputPolarity:
        (device.config as Record<string, unknown> | null)?.inputPolarity ??
        null,
      inputPulseWidth:
        (device.config as Record<string, unknown> | null)?.inputPulseWidth ??
        null,
      inputSpeed:
        (device.config as Record<string, unknown> | null)?.inputSpeed ?? null,
      deviceType: device.deviceType,
      ticketType: device.ticketType,
      dbpInterval: device.dbpInterval,
      numberOfPulses: device.numberOfPulses,
      reportedFirmwareVersion: device.reportedFirmwareVersion,
      reportedFirmwareAt: device.reportedFirmwareAt,
      rebootRequestedAt: device.rebootRequestedAt ?? null,
      rebootPending:
        !!device.rebootRequestedAt &&
        Date.now() - new Date(device.rebootRequestedAt).getTime() <=
          REBOOT_REQUEST_TTL_MS,
      theme: theme
        ? {
            hasLogo: !!theme.shopLogo,
            logoUrl: theme.shopLogoUrl ?? null,
            hasBackground: !!theme.backImg,
            backgroundUrl: theme.backImgUrl ?? null,
            frontColor: theme.frontColor ?? null,
            idleAdState: theme.idleAdState ?? 0,
            idleAdInterval: theme.idleAdInterval ?? 3,
            soundCoin: theme.soundCoin ?? 1,
            soundTicket: theme.soundTicket ?? 1,
            adImageCount: Array.isArray(theme.imageList)
              ? theme.imageList.length
              : 0,
            adImages: Array.isArray(theme.imageList)
              ? theme.imageList.map((img: any) => ({
                  path: img.path,
                  url: img.url ?? null,
                }))
              : [],
          }
        : null,
    };
  }
}

export default new DeviceService();
