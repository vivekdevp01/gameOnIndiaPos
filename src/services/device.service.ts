// // // // // // import { UniqueConstraintError } from "sequelize";
// // // // // // import Device from "../db/models/device";
// // // // // // import UnlistedDevice from "../db/models/unlistedDevice";
// // // // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // // // // // interface CreatorContext {
// // // // // //   tenantId: string;
// // // // // //   role: string;
// // // // // //   locationIds: string[];
// // // // // // }

// // // // // // class DeviceService {
// // // // // //   async listDevices(creator: CreatorContext) {
// // // // // //     const where =
// // // // // //       creator.role === "tenant_super_admin"
// // // // // //         ? { tenantId: creator.tenantId }
// // // // // //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// // // // // //     const devices = await Device.findAll({
// // // // // //       where: where as any,
// // // // // //       order: [["name", "ASC"]],
// // // // // //     });
// // // // // //     return devices.map((d) => this.toSummary(d));
// // // // // //   }

// // // // // //   async listUnlisted() {
// // // // // //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// // // // // //   }

// // // // // //   // async createDevice(
// // // // // //   //   creator: CreatorContext,
// // // // // //   //   data: {
// // // // // //   //     name: string;
// // // // // //   //     macAddress: string;
// // // // // //   //     locationId: string;
// // // // // //   //     price: number;
// // // // // //   //     vipPrice?: number; // NEW - optional VIP rate for this device
// // // // // //   //     deviceId: string;
// // // // // //   //     machineNo?: string;
// // // // // //   //     secretKey?: string;
// // // // // //   //     balanceCheckDevice?: 0 | 1 | 2 | 3;
// // // // // //   //   },
// // // // // //   // ) {
// // // // // //   //   if (
// // // // // //   //     creator.role !== "tenant_super_admin" &&
// // // // // //   //     !creator.locationIds.includes(data.locationId)
// // // // // //   //   ) {
// // // // // //   //     throw new BadRequestError("You can only add devices to your own branch");
// // // // // //   //   }

// // // // // //   //   try {
// // // // // //   //     const device = await Device.create({
// // // // // //   //       tenantId: creator.tenantId,
// // // // // //   //       locationId: data.locationId,
// // // // // //   //       name: data.name,
// // // // // //   //       macAddress: data.macAddress.toUpperCase(),
// // // // // //   //       price: data.price.toFixed(2),
// // // // // //   //       // vipPrice: data.vipPrice ? data.vipPrice.toFixed(2) : null,
// // // // // //   //       vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null, // NEW
// // // // // //   //       deviceId: data.deviceId,
// // // // // //   //       machineNo: data.machineNo,
// // // // // //   //       secretKey: data.secretKey,
// // // // // //   //       balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // // // // //   //     } as any);

// // // // // //   //     await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // // // // //   //     return this.toSummary(device);
// // // // // //   //   } catch (err) {
// // // // // //   //     if (err instanceof UniqueConstraintError) {
// // // // // //   //       throw new BadRequestError(
// // // // // //   //         `deviceId "${data.deviceId}" is already registered to another device`,
// // // // // //   //       );
// // // // // //   //     }
// // // // // //   //     throw err;
// // // // // //   //   }
// // // // // //   // }

// // // // // //   // NEW - this is the piece that was missing. The reader-gateway's
// // // // // //   // GET_BPARAM/DEV_INFO responses read straight from this row, so
// // // // // //   // editing here is how price/mode/VIP-price/cooldown changes
// // // // // //   // actually reach the hardware - there is no separate "push" step,
// // // // // //   // the reader picks it up on its next poll.
// // // // // //   //
// // // // // //   // FIXED - vipPrice restored here (it was accidentally dropped when
// // // // // //   // rfidTapDelay support was added in an earlier pass - this function
// // // // // //   // now carries BOTH).
// // // // // //   async createDevice(
// // // // // //     creator: CreatorContext,
// // // // // //     data: {
// // // // // //       name: string;
// // // // // //       macAddress: string;
// // // // // //       locationId: string;
// // // // // //       price: number;
// // // // // //       vipPrice?: number;
// // // // // //       deviceId: string;
// // // // // //       machineNo?: string;
// // // // // //       secretKey?: string;
// // // // // //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// // // // // //       // Per-device tap cooldown, in milliseconds. Optional - a
// // // // // //       // device with none set falls back to the DEV_INFO default
// // // // // //       // (5000ms) in readerGateway.service.ts's DEFAULT_DEVICE_CONFIG.
// // // // // //       rfidTapDelay?: number;
// // // // // //     },
// // // // // //   ) {
// // // // // //     if (
// // // // // //       creator.role !== "tenant_super_admin" &&
// // // // // //       !creator.locationIds.includes(data.locationId)
// // // // // //     ) {
// // // // // //       throw new BadRequestError("You can only add devices to your own branch");
// // // // // //     }

// // // // // //     try {
// // // // // //       const device = await Device.create({
// // // // // //         tenantId: creator.tenantId,
// // // // // //         locationId: data.locationId,
// // // // // //         name: data.name,
// // // // // //         macAddress: data.macAddress.toUpperCase(),
// // // // // //         price: data.price.toFixed(2),
// // // // // //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// // // // // //         deviceId: data.deviceId,
// // // // // //         machineNo: data.machineNo,
// // // // // //         secretKey: data.secretKey,
// // // // // //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // // // // //         // Stored in the same config JSON column getDeviceInfo already
// // // // // //         // reads device-specific overrides from.
// // // // // //         config:
// // // // // //           data.rfidTapDelay != null
// // // // // //             ? { rfidTapDelay: data.rfidTapDelay }
// // // // // //             : undefined,
// // // // // //       } as any);

// // // // // //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // // // // //       return this.toSummary(device);
// // // // // //     } catch (err) {
// // // // // //       if (err instanceof UniqueConstraintError) {
// // // // // //         throw new BadRequestError(
// // // // // //           `deviceId "${data.deviceId}" is already registered to another device`,
// // // // // //         );
// // // // // //       }
// // // // // //       throw err;
// // // // // //     }
// // // // // //   }

// // // // // //   // async updateDevice(
// // // // // //   //   creator: CreatorContext,
// // // // // //   //   id: string,
// // // // // //   //   data: Partial<{
// // // // // //   //     name: string;
// // // // // //   //     price: number;
// // // // // //   //     vipPrice: number | null; // NEW - null clears it back to "no VIP rate"
// // // // // //   //     status: "active" | "inactive";
// // // // // //   //     machineNo: string;
// // // // // //   //     secretKey: string;
// // // // // //   //     balanceCheckDevice: 0 | 1 | 2 | 3;
// // // // // //   //     // NEW - mark this exact device row as the soft-play entrance
// // // // // //   //     // reader. Every other device defaults to 'game' and needs no
// // // // // //   //     // change at all.
// // // // // //   //     deviceType: "game" | "soft_play";
// // // // // //   //     // NEW - only meaningful when deviceType is 'soft_play'. Merged
// // // // // //   //     // into the existing config JSON column (same column
// // // // // //   //     // getDeviceInfo already reads device-specific overrides from)
// // // // // //   //     // rather than a new dedicated column - one place for "extra
// // // // // //   //     // settings a device might have."
// // // // // //   //     softPlayDurationMinutes: number;
// // // // // //   //   }>,
// // // // // //   // ) {
// // // // // //   //   const where =
// // // // // //   //     creator.role === "tenant_super_admin"
// // // // // //   //       ? { id, tenantId: creator.tenantId }
// // // // // //   //       : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // // // //   //   const device = await Device.findOne({ where: where as any });
// // // // // //   //   if (!device) throw new NotFoundError("Device not found");

// // // // // //   //   const { softPlayDurationMinutes, ...rest } = data;
// // // // // //   //   const nextConfig =
// // // // // //   //     softPlayDurationMinutes !== undefined
// // // // // //   //       ? {
// // // // // //   //           ...((device.config as Record<string, unknown>) ?? {}),
// // // // // //   //           softPlayDurationMinutes,
// // // // // //   //         }
// // // // // //   //       : undefined;

// // // // // //   //   await device.update({
// // // // // //   //     ...rest,
// // // // // //   //     price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // // // // //   //     // NEW
// // // // // //   //     vipPrice:
// // // // // //   //       rest.vipPrice !== undefined
// // // // // //   //         ? rest.vipPrice != null
// // // // // //   //           ? rest.vipPrice.toFixed(2)
// // // // // //   //           : null
// // // // // //   //         : undefined,
// // // // // //   //     config: nextConfig,
// // // // // //   //   } as any);

// // // // // //   //   return this.toSummary(device);
// // // // // //   // }

// // // // // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // // // // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // // // // //   // changes actually reach the hardware - there is no separate "push"
// // // // // //   // step, the reader picks it up on its next poll.
// // // // // //   //
// // // // // //   // FIXED - vipPrice restored here too (same accidental drop as
// // // // // //   // createDevice above) - this function now carries BOTH vipPrice
// // // // // //   // and rfidTapDelay alongside everything that was already here.
// // // // // //   async updateDevice(
// // // // // //     creator: CreatorContext,
// // // // // //     id: string,
// // // // // //     data: Partial<{
// // // // // //       name: string;
// // // // // //       price: number;
// // // // // //       vipPrice: number | null;
// // // // // //       status: "active" | "inactive";
// // // // // //       machineNo: string;
// // // // // //       secretKey: string;
// // // // // //       balanceCheckDevice: 0 | 1 | 2 | 3;
// // // // // //       deviceType: "game" | "soft_play";
// // // // // //       softPlayDurationMinutes: number;
// // // // // //       // Per-device tap cooldown, in milliseconds. A bowling machine
// // // // // //       // (long play, fine to re-tap almost immediately) needs a very
// // // // // //       // different value from a quick game (needs more of a gap so
// // // // // //       // the same tap doesn't fire twice).
// // // // // //       rfidTapDelay: number;
// // // // // //     }>,
// // // // // //   ) {
// // // // // //     const where =
// // // // // //       creator.role === "tenant_super_admin"
// // // // // //         ? { id, tenantId: creator.tenantId }
// // // // // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // // // //     const device = await Device.findOne({ where: where as any });
// // // // // //     if (!device) throw new NotFoundError("Device not found");

// // // // // //     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
// // // // // //     const configChanges: Record<string, unknown> = {};
// // // // // //     if (softPlayDurationMinutes !== undefined) {
// // // // // //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// // // // // //     }
// // // // // //     if (rfidTapDelay !== undefined) {
// // // // // //       configChanges.rfidTapDelay = rfidTapDelay;
// // // // // //     }
// // // // // //     const nextConfig =
// // // // // //       Object.keys(configChanges).length > 0
// // // // // //         ? {
// // // // // //             ...((device.config as Record<string, unknown>) ?? {}),
// // // // // //             ...configChanges,
// // // // // //           }
// // // // // //         : undefined;

// // // // // //     await device.update({
// // // // // //       ...rest,
// // // // // //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // // // // //       vipPrice:
// // // // // //         rest.vipPrice !== undefined
// // // // // //           ? rest.vipPrice != null
// // // // // //             ? rest.vipPrice.toFixed(2)
// // // // // //             : null
// // // // // //           : undefined,
// // // // // //       config: nextConfig,
// // // // // //     } as any);

// // // // // //     return this.toSummary(device);
// // // // // //   }

// // // // // //   private toSummary(device: Device) {
// // // // // //     return {
// // // // // //       id: device.id,
// // // // // //       name: device.name,
// // // // // //       macAddress: device.macAddress,
// // // // // //       locationId: device.locationId,
// // // // // //       price: device.price,
// // // // // //       vipPrice: device.vipPrice,
// // // // // //       status: device.status,
// // // // // //       deviceId: device.deviceId,
// // // // // //       balanceCheckDevice: device.balanceCheckDevice,
// // // // // //       rfidTapDelay:
// // // // // //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// // // // // //     };
// // // // // //   }
// // // // // // }

// // // // // // export default new DeviceService();

// // // // // import { UniqueConstraintError } from "sequelize";
// // // // // import { v4 as uuidv4 } from "uuid";
// // // // // import Device from "../db/models/device";
// // // // // import UnlistedDevice from "../db/models/unlistedDevice";
// // // // // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // // // // interface CreatorContext {
// // // // //   tenantId: string;
// // // // //   role: string;
// // // // //   locationIds: string[];
// // // // // }

// // // // // class DeviceService {
// // // // //   async listDevices(creator: CreatorContext) {
// // // // //     const where =
// // // // //       creator.role === "tenant_super_admin"
// // // // //         ? { tenantId: creator.tenantId }
// // // // //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// // // // //     const devices = await Device.findAll({
// // // // //       where: where as any,
// // // // //       order: [["name", "ASC"]],
// // // // //     });
// // // // //     return devices.map((d) => this.toSummary(d));
// // // // //   }

// // // // //   async listUnlisted() {
// // // // //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// // // // //   }

// // // // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // // // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // // // //   // changes actually reach the hardware - there is no separate "push"
// // // // //   // step, the reader picks it up on its next poll.
// // // // //   async createDevice(
// // // // //     creator: CreatorContext,
// // // // //     data: {
// // // // //       name: string;
// // // // //       macAddress: string;
// // // // //       locationId: string;
// // // // //       price: number;
// // // // //       vipPrice?: number;
// // // // //       deviceId: string;
// // // // //       machineNo?: string;
// // // // //       secretKey?: string;
// // // // //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// // // // //       rfidTapDelay?: number;
// // // // //       // NEW - V22 doc additions, exposed at creation time too (a
// // // // //       // physical machine setup often knows these upfront, no need to
// // // // //       // force a second edit).
// // // // //       ticketType?: 0 | 1;
// // // // //       dbpInterval?: number;
// // // // //       numberOfPulses?: number;
// // // // //     },
// // // // //   ) {
// // // // //     if (
// // // // //       creator.role !== "tenant_super_admin" &&
// // // // //       !creator.locationIds.includes(data.locationId)
// // // // //     ) {
// // // // //       throw new BadRequestError("You can only add devices to your own branch");
// // // // //     }

// // // // //     try {
// // // // //       const device = await Device.create({
// // // // //         tenantId: creator.tenantId,
// // // // //         locationId: data.locationId,
// // // // //         name: data.name,
// // // // //         macAddress: data.macAddress.toUpperCase(),
// // // // //         price: data.price.toFixed(2),
// // // // //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// // // // //         deviceId: data.deviceId,
// // // // //         machineNo: data.machineNo,
// // // // //         secretKey: data.secretKey,
// // // // //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // // // //         ticketType: data.ticketType ?? 1, // Physical - matches this tenant's real hardware
// // // // //         dbpInterval: data.dbpInterval ?? 60,
// // // // //         numberOfPulses: data.numberOfPulses ?? 1,
// // // // //         config:
// // // // //           data.rfidTapDelay != null
// // // // //             ? { rfidTapDelay: data.rfidTapDelay }
// // // // //             : undefined,
// // // // //       } as any);

// // // // //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // // // //       return this.toSummary(device);
// // // // //     } catch (err) {
// // // // //       if (err instanceof UniqueConstraintError) {
// // // // //         throw new BadRequestError(
// // // // //           `deviceId "${data.deviceId}" is already registered to another device`,
// // // // //         );
// // // // //       }
// // // // //       throw err;
// // // // //     }
// // // // //   }

// // // // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // // // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // // // //   // changes actually reach the hardware - there is no separate "push"
// // // // //   // step, the reader picks it up on its next poll.
// // // // //   async updateDevice(
// // // // //     creator: CreatorContext,
// // // // //     id: string,
// // // // //     data: Partial<{
// // // // //       name: string;
// // // // //       price: number;
// // // // //       vipPrice: number | null;
// // // // //       status: "active" | "inactive";
// // // // //       machineNo: string;
// // // // //       secretKey: string;
// // // // //       balanceCheckDevice: 0 | 1 | 2 | 3;
// // // // //       deviceType: "game" | "soft_play";
// // // // //       softPlayDurationMinutes: number;
// // // // //       rfidTapDelay: number;
// // // // //       // NEW - V22 doc additions
// // // // //       ticketType: 0 | 1;
// // // // //       dbpInterval: number;
// // // // //       numberOfPulses: number;
// // // // //     }>,
// // // // //   ) {
// // // // //     const where =
// // // // //       creator.role === "tenant_super_admin"
// // // // //         ? { id, tenantId: creator.tenantId }
// // // // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // // //     const device = await Device.findOne({ where: where as any });
// // // // //     if (!device) throw new NotFoundError("Device not found");

// // // // //     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
// // // // //     const configChanges: Record<string, unknown> = {};
// // // // //     if (softPlayDurationMinutes !== undefined) {
// // // // //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// // // // //     }
// // // // //     if (rfidTapDelay !== undefined) {
// // // // //       configChanges.rfidTapDelay = rfidTapDelay;
// // // // //     }
// // // // //     const nextConfig =
// // // // //       Object.keys(configChanges).length > 0
// // // // //         ? {
// // // // //             ...((device.config as Record<string, unknown>) ?? {}),
// // // // //             ...configChanges,
// // // // //           }
// // // // //         : undefined;

// // // // //     await device.update({
// // // // //       ...rest,
// // // // //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // // // //       vipPrice:
// // // // //         rest.vipPrice !== undefined
// // // // //           ? rest.vipPrice != null
// // // // //             ? rest.vipPrice.toFixed(2)
// // // // //             : null
// // // // //           : undefined,
// // // // //       config: nextConfig,
// // // // //     } as any);

// // // // //     return this.toSummary(device);
// // // // //   }

// // // // //   // NEW - per-device theme upload (logo, background, idle-ad
// // // // //   // images). The Cloudinary URLs come in already-uploaded (the
// // // // //   // controller handles the multer/upload.service.ts step) - this
// // // // //   // just does the bookkeeping: writes a server-generated UUID
// // // // //   // filename into device.theme (what getDeviceTheme/DownloadImg
// // // // //   // actually use), and inserts a matching row into
// // // // //   // device_theme_assets so downloadImg() can look it up fast, by
// // // // //   // filename alone, with no deviceId needed in that request.
// // // // //   //
// // // // //   // A re-upload of the SAME asset type replaces the old filename/URL
// // // // //   // in device.theme but does NOT delete the old device_theme_assets
// // // // //   // row - harmless leftover (Cloudinary storage, not a security
// // // // //   // issue), simpler than chasing down and cleaning up an old
// // // // //   // filename mid-update.
// // // // //   async updateDeviceTheme(
// // // // //     creator: CreatorContext,
// // // // //     id: string,
// // // // //     data: {
// // // // //       shopLogoUrl?: string;
// // // // //       backImgUrl?: string;
// // // // //       frontColor?: string;
// // // // //       idleAdState?: 0 | 1;
// // // // //       idleAdInterval?: number;
// // // // //       soundCoin?: 0 | 1;
// // // // //       soundTicket?: 0 | 1;
// // // // //       adImageUrls?: string[]; // max 3
// // // // //     },
// // // // //   ) {
// // // // //     const where =
// // // // //       creator.role === "tenant_super_admin"
// // // // //         ? { id, tenantId: creator.tenantId }
// // // // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // // //     const device = await Device.findOne({ where: where as any });
// // // // //     if (!device) throw new NotFoundError("Device not found");

// // // // //     const existing = (device.theme as Record<string, any>) ?? {};
// // // // //     const nextTheme: Record<string, any> = { ...existing };
// // // // //     const assetRows: {
// // // // //       filename: string;
// // // // //       assetType: "logo" | "background" | "ad";
// // // // //       cloudinaryUrl: string;
// // // // //     }[] = [];

// // // // //     if (data.shopLogoUrl) {
// // // // //       const filename = `${uuidv4()}.png`;
// // // // //       nextTheme.shopLogo = filename;
// // // // //       assetRows.push({
// // // // //         filename,
// // // // //         assetType: "logo",
// // // // //         cloudinaryUrl: data.shopLogoUrl,
// // // // //       });
// // // // //     }
// // // // //     if (data.backImgUrl) {
// // // // //       const filename = `${uuidv4()}.png`;
// // // // //       nextTheme.backImg = filename;
// // // // //       assetRows.push({
// // // // //         filename,
// // // // //         assetType: "background",
// // // // //         cloudinaryUrl: data.backImgUrl,
// // // // //       });
// // // // //     }
// // // // //     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
// // // // //     if (data.idleAdState !== undefined)
// // // // //       nextTheme.idleAdState = data.idleAdState;
// // // // //     if (data.idleAdInterval !== undefined)
// // // // //       nextTheme.idleAdInterval = data.idleAdInterval;
// // // // //     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
// // // // //     if (data.soundTicket !== undefined)
// // // // //       nextTheme.soundTicket = data.soundTicket;
// // // // //     if (data.adImageUrls) {
// // // // //       const imageList = data.adImageUrls.slice(0, 3).map((url) => {
// // // // //         const filename = `${uuidv4()}.png`;
// // // // //         assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
// // // // //         return { path: filename };
// // // // //       });
// // // // //       nextTheme.imageList = imageList;
// // // // //     }

// // // // //     await device.update({ theme: nextTheme } as any);

// // // // //     if (assetRows.length > 0) {
// // // // //       await DeviceThemeAsset.bulkCreate(
// // // // //         assetRows.map((row) => ({ ...row, deviceId: device.id })),
// // // // //       );
// // // // //     }

// // // // //     return this.toSummary(device);
// // // // //   }

// // // // //   private toSummary(device: Device) {
// // // // //     const theme = (device.theme as Record<string, any>) ?? null;
// // // // //     return {
// // // // //       id: device.id,
// // // // //       name: device.name,
// // // // //       macAddress: device.macAddress,
// // // // //       locationId: device.locationId,
// // // // //       price: device.price,
// // // // //       vipPrice: device.vipPrice,
// // // // //       status: device.status,
// // // // //       deviceId: device.deviceId,
// // // // //       balanceCheckDevice: device.balanceCheckDevice,
// // // // //       rfidTapDelay:
// // // // //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// // // // //       // NEW - V22 doc fields
// // // // //       ticketType: device.ticketType,
// // // // //       dbpInterval: device.dbpInterval,
// // // // //       numberOfPulses: device.numberOfPulses,
// // // // //       // NEW - theme summary (not full raw JSON) so the frontend can
// // // // //       // show "logo set / not set" etc. without guessing the shape.
// // // // //       theme: theme
// // // // //         ? {
// // // // //             hasLogo: !!theme.shopLogo,
// // // // //             hasBackground: !!theme.backImg,
// // // // //             frontColor: theme.frontColor ?? null,
// // // // //             idleAdState: theme.idleAdState ?? 0,
// // // // //             idleAdInterval: theme.idleAdInterval ?? 3,
// // // // //             soundCoin: theme.soundCoin ?? 1,
// // // // //             soundTicket: theme.soundTicket ?? 1,
// // // // //             adImageCount: Array.isArray(theme.imageList)
// // // // //               ? theme.imageList.length
// // // // //               : 0,
// // // // //           }
// // // // //         : null,
// // // // //     };
// // // // //   }
// // // // // }

// // // // // export default new DeviceService();

// // // // import { UniqueConstraintError } from "sequelize";
// // // // import { v4 as uuidv4 } from "uuid";
// // // // import Device from "../db/models/device";
// // // // import UnlistedDevice from "../db/models/unlistedDevice";
// // // // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // class DeviceService {
// // // //   async listDevices(creator: CreatorContext) {
// // // //     const where =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? { tenantId: creator.tenantId }
// // // //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// // // //     const devices = await Device.findAll({
// // // //       where: where as any,
// // // //       order: [["name", "ASC"]],
// // // //     });
// // // //     return devices.map((d) => this.toSummary(d));
// // // //   }

// // // //   async listUnlisted() {
// // // //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// // // //   }

// // // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // // //   // changes actually reach the hardware - there is no separate "push"
// // // //   // step, the reader picks it up on its next poll.
// // // //   async createDevice(
// // // //     creator: CreatorContext,
// // // //     data: {
// // // //       name: string;
// // // //       macAddress: string;
// // // //       locationId: string;
// // // //       price: number;
// // // //       vipPrice?: number;
// // // //       deviceId: string;
// // // //       machineNo?: string;
// // // //       secretKey?: string;
// // // //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// // // //       rfidTapDelay?: number;
// // // //       ticketType?: 0 | 1;
// // // //       dbpInterval?: number;
// // // //       numberOfPulses?: number;
// // // //     },
// // // //   ) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(data.locationId)
// // // //     ) {
// // // //       throw new BadRequestError("You can only add devices to your own branch");
// // // //     }

// // // //     try {
// // // //       const device = await Device.create({
// // // //         tenantId: creator.tenantId,
// // // //         locationId: data.locationId,
// // // //         name: data.name,
// // // //         macAddress: data.macAddress.toUpperCase(),
// // // //         price: data.price.toFixed(2),
// // // //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// // // //         deviceId: data.deviceId,
// // // //         machineNo: data.machineNo,
// // // //         secretKey: data.secretKey,
// // // //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // // //         ticketType: data.ticketType ?? 1, // Physical - matches this tenant's real hardware
// // // //         dbpInterval: data.dbpInterval ?? 60,
// // // //         numberOfPulses: data.numberOfPulses ?? 1,
// // // //         config:
// // // //           data.rfidTapDelay != null
// // // //             ? { rfidTapDelay: data.rfidTapDelay }
// // // //             : undefined,
// // // //       } as any);

// // // //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // // //       return this.toSummary(device);
// // // //     } catch (err) {
// // // //       if (err instanceof UniqueConstraintError) {
// // // //         throw new BadRequestError(
// // // //           `deviceId "${data.deviceId}" is already registered to another device`,
// // // //         );
// // // //       }
// // // //       throw err;
// // // //     }
// // // //   }

// // // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // // //   // changes actually reach the hardware - there is no separate "push"
// // // //   // step, the reader picks it up on its next poll.
// // // //   async updateDevice(
// // // //     creator: CreatorContext,
// // // //     id: string,
// // // //     data: Partial<{
// // // //       name: string;
// // // //       price: number;
// // // //       vipPrice: number | null;
// // // //       status: "active" | "inactive";
// // // //       machineNo: string;
// // // //       secretKey: string;
// // // //       balanceCheckDevice: 0 | 1 | 2 | 3;
// // // //       deviceType: "game" | "soft_play";
// // // //       softPlayDurationMinutes: number;
// // // //       rfidTapDelay: number;
// // // //       ticketType: 0 | 1;
// // // //       dbpInterval: number;
// // // //       numberOfPulses: number;
// // // //     }>,
// // // //   ) {
// // // //     const where =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? { id, tenantId: creator.tenantId }
// // // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // //     const device = await Device.findOne({ where: where as any });
// // // //     if (!device) throw new NotFoundError("Device not found");

// // // //     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
// // // //     const configChanges: Record<string, unknown> = {};
// // // //     if (softPlayDurationMinutes !== undefined) {
// // // //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// // // //     }
// // // //     if (rfidTapDelay !== undefined) {
// // // //       configChanges.rfidTapDelay = rfidTapDelay;
// // // //     }
// // // //     const nextConfig =
// // // //       Object.keys(configChanges).length > 0
// // // //         ? {
// // // //             ...((device.config as Record<string, unknown>) ?? {}),
// // // //             ...configChanges,
// // // //           }
// // // //         : undefined;

// // // //     await device.update({
// // // //       ...rest,
// // // //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // // //       vipPrice:
// // // //         rest.vipPrice !== undefined
// // // //           ? rest.vipPrice != null
// // // //             ? rest.vipPrice.toFixed(2)
// // // //             : null
// // // //           : undefined,
// // // //       config: nextConfig,
// // // //     } as any);

// // // //     return this.toSummary(device);
// // // //   }

// // // //   // Per-device theme upload (logo, background, idle-ad images). The
// // // //   // Cloudinary URLs come in already-uploaded (the controller handles
// // // //   // the multer/upload.service.ts step) - this just does the
// // // //   // bookkeeping: writes a server-generated UUID filename into
// // // //   // device.theme (what getDeviceTheme/DownloadImg actually use), and
// // // //   // inserts a matching row into device_theme_assets so downloadImg()
// // // //   // can look it up fast, by filename alone, with no deviceId needed
// // // //   // in that request.
// // // //   //
// // // //   // A re-upload of the SAME asset type replaces the old filename/URL
// // // //   // in device.theme but does NOT delete the old device_theme_assets
// // // //   // row - harmless leftover (Cloudinary storage, not a security
// // // //   // issue), simpler than chasing down and cleaning up an old
// // // //   // filename mid-update.
// // // //   async updateDeviceTheme(
// // // //     creator: CreatorContext,
// // // //     id: string,
// // // //     data: {
// // // //       shopLogoUrl?: string;
// // // //       backImgUrl?: string;
// // // //       frontColor?: string;
// // // //       idleAdState?: 0 | 1;
// // // //       idleAdInterval?: number;
// // // //       soundCoin?: 0 | 1;
// // // //       soundTicket?: 0 | 1;
// // // //       adImageUrls?: string[]; // max 3
// // // //     },
// // // //   ) {
// // // //     const where =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? { id, tenantId: creator.tenantId }
// // // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // //     const device = await Device.findOne({ where: where as any });
// // // //     if (!device) throw new NotFoundError("Device not found");

// // // //     const existing = (device.theme as Record<string, any>) ?? {};
// // // //     const nextTheme: Record<string, any> = { ...existing };
// // // //     const assetRows: {
// // // //       filename: string;
// // // //       assetType: "logo" | "background" | "ad";
// // // //       cloudinaryUrl: string;
// // // //     }[] = [];

// // // //     if (data.shopLogoUrl) {
// // // //       const filename = `${uuidv4()}.png`;
// // // //       nextTheme.shopLogo = filename;
// // // //       assetRows.push({
// // // //         filename,
// // // //         assetType: "logo",
// // // //         cloudinaryUrl: data.shopLogoUrl,
// // // //       });
// // // //     }
// // // //     if (data.backImgUrl) {
// // // //       const filename = `${uuidv4()}.png`;
// // // //       nextTheme.backImg = filename;
// // // //       assetRows.push({
// // // //         filename,
// // // //         assetType: "background",
// // // //         cloudinaryUrl: data.backImgUrl,
// // // //       });
// // // //     }
// // // //     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
// // // //     if (data.idleAdState !== undefined)
// // // //       nextTheme.idleAdState = data.idleAdState;
// // // //     if (data.idleAdInterval !== undefined)
// // // //       nextTheme.idleAdInterval = data.idleAdInterval;
// // // //     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
// // // //     if (data.soundTicket !== undefined)
// // // //       nextTheme.soundTicket = data.soundTicket;
// // // //     if (data.adImageUrls) {
// // // //       const imageList = data.adImageUrls.slice(0, 3).map((url) => {
// // // //         const filename = `${uuidv4()}.png`;
// // // //         assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
// // // //         return { path: filename };
// // // //       });
// // // //       nextTheme.imageList = imageList;
// // // //     }

// // // //     await device.update({ theme: nextTheme } as any);

// // // //     if (assetRows.length > 0) {
// // // //       await DeviceThemeAsset.bulkCreate(
// // // //         assetRows.map((row) => ({ ...row, deviceId: device.id })),
// // // //       );
// // // //     }

// // // //     return this.toSummary(device);
// // // //   }

// // // //   private toSummary(device: Device) {
// // // //     const theme = (device.theme as Record<string, any>) ?? null;
// // // //     return {
// // // //       id: device.id,
// // // //       name: device.name,
// // // //       macAddress: device.macAddress,
// // // //       locationId: device.locationId,
// // // //       price: device.price,
// // // //       vipPrice: device.vipPrice,
// // // //       status: device.status,
// // // //       deviceId: device.deviceId,
// // // //       balanceCheckDevice: device.balanceCheckDevice,
// // // //       rfidTapDelay:
// // // //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// // // //       // V22 doc fields
// // // //       ticketType: device.ticketType,
// // // //       dbpInterval: device.dbpInterval,
// // // //       numberOfPulses: device.numberOfPulses,
// // // //       // What the physical device itself last reported, vs the
// // // //       // firmware we've uploaded as the target - lets the frontend
// // // //       // show "Device: 1006, Target: 1007 - update pending" instead
// // // //       // of only ever showing our own uploaded version.
// // // //       reportedFirmwareVersion: device.reportedFirmwareVersion,
// // // //       reportedFirmwareAt: device.reportedFirmwareAt,
// // // //       // Theme summary (not full raw JSON) so the frontend can show
// // // //       // "logo set / not set" etc. without guessing the shape.
// // // //       theme: theme
// // // //         ? {
// // // //             hasLogo: !!theme.shopLogo,
// // // //             hasBackground: !!theme.backImg,
// // // //             frontColor: theme.frontColor ?? null,
// // // //             idleAdState: theme.idleAdState ?? 0,
// // // //             idleAdInterval: theme.idleAdInterval ?? 3,
// // // //             soundCoin: theme.soundCoin ?? 1,
// // // //             soundTicket: theme.soundTicket ?? 1,
// // // //             adImageCount: Array.isArray(theme.imageList)
// // // //               ? theme.imageList.length
// // // //               : 0,
// // // //           }
// // // //         : null,
// // // //     };
// // // //   }
// // // // }

// // // // export default new DeviceService();

// // // import { UniqueConstraintError } from "sequelize";
// // // import { shortId } from "../utils/helpers/shortId.helper";
// // // import Device from "../db/models/device";
// // // import UnlistedDevice from "../db/models/unlistedDevice";
// // // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // class DeviceService {
// // //   async listDevices(creator: CreatorContext) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? { tenantId: creator.tenantId }
// // //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// // //     const devices = await Device.findAll({
// // //       where: where as any,
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return devices.map((d) => this.toSummary(d));
// // //   }

// // //   async listUnlisted() {
// // //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// // //   }

// // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // //   // changes actually reach the hardware - there is no separate "push"
// // //   // step, the reader picks it up on its next poll.
// // //   async createDevice(
// // //     creator: CreatorContext,
// // //     data: {
// // //       name: string;
// // //       macAddress: string;
// // //       locationId: string;
// // //       price: number;
// // //       vipPrice?: number;
// // //       deviceId: string;
// // //       machineNo?: string;
// // //       secretKey?: string;
// // //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// // //       rfidTapDelay?: number;
// // //       ticketType?: 0 | 1;
// // //       dbpInterval?: number;
// // //       numberOfPulses?: number;
// // //     },
// // //   ) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new BadRequestError("You can only add devices to your own branch");
// // //     }

// // //     try {
// // //       const device = await Device.create({
// // //         tenantId: creator.tenantId,
// // //         locationId: data.locationId,
// // //         name: data.name,
// // //         macAddress: data.macAddress.toUpperCase(),
// // //         price: data.price.toFixed(2),
// // //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// // //         deviceId: data.deviceId,
// // //         machineNo: data.machineNo,
// // //         secretKey: data.secretKey,
// // //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // //         ticketType: data.ticketType ?? 1, // Physical - matches this tenant's real hardware
// // //         dbpInterval: data.dbpInterval ?? 60,
// // //         numberOfPulses: data.numberOfPulses ?? 1,
// // //         config:
// // //           data.rfidTapDelay != null
// // //             ? { rfidTapDelay: data.rfidTapDelay }
// // //             : undefined,
// // //       } as any);

// // //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // //       return this.toSummary(device);
// // //     } catch (err) {
// // //       if (err instanceof UniqueConstraintError) {
// // //         throw new BadRequestError(
// // //           `deviceId "${data.deviceId}" is already registered to another device`,
// // //         );
// // //       }
// // //       throw err;
// // //     }
// // //   }

// // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // //   // changes actually reach the hardware - there is no separate "push"
// // //   // step, the reader picks it up on its next poll.
// // //   async updateDevice(
// // //     creator: CreatorContext,
// // //     id: string,
// // //     data: Partial<{
// // //       name: string;
// // //       price: number;
// // //       vipPrice: number | null;
// // //       status: "active" | "inactive";
// // //       machineNo: string;
// // //       secretKey: string;
// // //       balanceCheckDevice: 0 | 1 | 2 | 3;
// // //       deviceType: "game" | "soft_play";
// // //       softPlayDurationMinutes: number;
// // //       rfidTapDelay: number;
// // //       ticketType: 0 | 1;
// // //       dbpInterval: number;
// // //       numberOfPulses: number;
// // //     }>,
// // //   ) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? { id, tenantId: creator.tenantId }
// // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // //     const device = await Device.findOne({ where: where as any });
// // //     if (!device) throw new NotFoundError("Device not found");

// // //     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
// // //     const configChanges: Record<string, unknown> = {};
// // //     if (softPlayDurationMinutes !== undefined) {
// // //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// // //     }
// // //     if (rfidTapDelay !== undefined) {
// // //       configChanges.rfidTapDelay = rfidTapDelay;
// // //     }
// // //     const nextConfig =
// // //       Object.keys(configChanges).length > 0
// // //         ? {
// // //             ...((device.config as Record<string, unknown>) ?? {}),
// // //             ...configChanges,
// // //           }
// // //         : undefined;

// // //     await device.update({
// // //       ...rest,
// // //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // //       vipPrice:
// // //         rest.vipPrice !== undefined
// // //           ? rest.vipPrice != null
// // //             ? rest.vipPrice.toFixed(2)
// // //             : null
// // //           : undefined,
// // //       config: nextConfig,
// // //     } as any);

// // //     return this.toSummary(device);
// // //   }

// // //   // Per-device theme upload (logo, background, idle-ad images). The
// // //   // Cloudinary URLs come in already-uploaded (the controller handles
// // //   // the multer/upload.service.ts step) - this just does the
// // //   // bookkeeping: writes a server-generated SHORT filename into
// // //   // device.theme (what getDeviceTheme/DownloadImg actually use), and
// // //   // inserts a matching row into device_theme_assets so downloadImg()
// // //   // can look it up fast, by filename alone, with no deviceId needed
// // //   // in that request.
// // //   //
// // //   // FIXED - was uuidv4() (36 chars, e.g. "f47ac10b-58cc-4372-a567-
// // //   // 0e02b2c3d479.png"). The vendor's reader hardware apparently
// // //   // rejects filenames past a certain length, which is what was
// // //   // causing a logo to silently fail to load on the physical device -
// // //   // shortId() (8 chars) is well under whatever that limit is.
// // //   // Extension also switched to .webp, matching what upload.service.ts
// // //   // actually produces now (sharp converts every upload to WebP) -
// // //   // ".png" was never accurate here even before this fix.
// // //   //
// // //   // A re-upload of the SAME asset type replaces the old filename/URL
// // //   // in device.theme but does NOT delete the old device_theme_assets
// // //   // row - harmless leftover (S3 storage, not a security issue),
// // //   // simpler than chasing down and cleaning up an old filename
// // //   // mid-update.
// // //   async updateDeviceTheme(
// // //     creator: CreatorContext,
// // //     id: string,
// // //     data: {
// // //       shopLogoUrl?: string;
// // //       backImgUrl?: string;
// // //       frontColor?: string;
// // //       idleAdState?: 0 | 1;
// // //       idleAdInterval?: number;
// // //       soundCoin?: 0 | 1;
// // //       soundTicket?: 0 | 1;
// // //       adImageUrls?: string[]; // max 3
// // //     },
// // //   ) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? { id, tenantId: creator.tenantId }
// // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // //     const device = await Device.findOne({ where: where as any });
// // //     if (!device) throw new NotFoundError("Device not found");

// // //     const existing = (device.theme as Record<string, any>) ?? {};
// // //     const nextTheme: Record<string, any> = { ...existing };
// // //     const assetRows: {
// // //       filename: string;
// // //       assetType: "logo" | "background" | "ad";
// // //       cloudinaryUrl: string;
// // //     }[] = [];

// // //     if (data.shopLogoUrl) {
// // //       const filename = `${shortId()}.webp`;
// // //       nextTheme.shopLogo = filename;
// // //       assetRows.push({
// // //         filename,
// // //         assetType: "logo",
// // //         cloudinaryUrl: data.shopLogoUrl,
// // //       });
// // //     }
// // //     if (data.backImgUrl) {
// // //       const filename = `${shortId()}.webp`;
// // //       nextTheme.backImg = filename;
// // //       assetRows.push({
// // //         filename,
// // //         assetType: "background",
// // //         cloudinaryUrl: data.backImgUrl,
// // //       });
// // //     }
// // //     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
// // //     if (data.idleAdState !== undefined)
// // //       nextTheme.idleAdState = data.idleAdState;
// // //     if (data.idleAdInterval !== undefined)
// // //       nextTheme.idleAdInterval = data.idleAdInterval;
// // //     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
// // //     if (data.soundTicket !== undefined)
// // //       nextTheme.soundTicket = data.soundTicket;
// // //     if (data.adImageUrls) {
// // //       const imageList = data.adImageUrls.slice(0, 3).map((url) => {
// // //         const filename = `${shortId()}.webp`;
// // //         assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
// // //         return { path: filename };
// // //       });
// // //       nextTheme.imageList = imageList;
// // //     }

// // //     await device.update({ theme: nextTheme } as any);

// // //     if (assetRows.length > 0) {
// // //       await DeviceThemeAsset.bulkCreate(
// // //         assetRows.map((row) => ({ ...row, deviceId: device.id })),
// // //       );
// // //     }

// // //     return this.toSummary(device);
// // //   }

// // //   private toSummary(device: Device) {
// // //     const theme = (device.theme as Record<string, any>) ?? null;
// // //     return {
// // //       id: device.id,
// // //       name: device.name,
// // //       macAddress: device.macAddress,
// // //       locationId: device.locationId,
// // //       price: device.price,
// // //       vipPrice: device.vipPrice,
// // //       status: device.status,
// // //       deviceId: device.deviceId,
// // //       balanceCheckDevice: device.balanceCheckDevice,
// // //       rfidTapDelay:
// // //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// // //       // V22 doc fields
// // //       ticketType: device.ticketType,
// // //       dbpInterval: device.dbpInterval,
// // //       numberOfPulses: device.numberOfPulses,
// // //       // What the physical device itself last reported, vs the
// // //       // firmware we've uploaded as the target - lets the frontend
// // //       // show "Device: 1006, Target: 1007 - update pending" instead
// // //       // of only ever showing our own uploaded version.
// // //       reportedFirmwareVersion: device.reportedFirmwareVersion,
// // //       reportedFirmwareAt: device.reportedFirmwareAt,
// // //       // Theme summary (not full raw JSON) so the frontend can show
// // //       // "logo set / not set" etc. without guessing the shape.
// // //       theme: theme
// // //         ? {
// // //             hasLogo: !!theme.shopLogo,
// // //             hasBackground: !!theme.backImg,
// // //             frontColor: theme.frontColor ?? null,
// // //             idleAdState: theme.idleAdState ?? 0,
// // //             idleAdInterval: theme.idleAdInterval ?? 3,
// // //             soundCoin: theme.soundCoin ?? 1,
// // //             soundTicket: theme.soundTicket ?? 1,
// // //             adImageCount: Array.isArray(theme.imageList)
// // //               ? theme.imageList.length
// // //               : 0,
// // //           }
// // //         : null,
// // //     };
// // //   }
// // // }

// // // export default new DeviceService();

// // // // // import { UniqueConstraintError } from "sequelize";
// // // // // import Device from "../db/models/device";
// // // // // import UnlistedDevice from "../db/models/unlistedDevice";
// // // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // // // // interface CreatorContext {
// // // // //   tenantId: string;
// // // // //   role: string;
// // // // //   locationIds: string[];
// // // // // }

// // // // // class DeviceService {
// // // // //   async listDevices(creator: CreatorContext) {
// // // // //     const where =
// // // // //       creator.role === "tenant_super_admin"
// // // // //         ? { tenantId: creator.tenantId }
// // // // //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// // // // //     const devices = await Device.findAll({
// // // // //       where: where as any,
// // // // //       order: [["name", "ASC"]],
// // // // //     });
// // // // //     return devices.map((d) => this.toSummary(d));
// // // // //   }

// // // // //   async listUnlisted() {
// // // // //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// // // // //   }

// // // // //   // async createDevice(
// // // // //   //   creator: CreatorContext,
// // // // //   //   data: {
// // // // //   //     name: string;
// // // // //   //     macAddress: string;
// // // // //   //     locationId: string;
// // // // //   //     price: number;
// // // // //   //     vipPrice?: number; // NEW - optional VIP rate for this device
// // // // //   //     deviceId: string;
// // // // //   //     machineNo?: string;
// // // // //   //     secretKey?: string;
// // // // //   //     balanceCheckDevice?: 0 | 1 | 2 | 3;
// // // // //   //   },
// // // // //   // ) {
// // // // //   //   if (
// // // // //   //     creator.role !== "tenant_super_admin" &&
// // // // //   //     !creator.locationIds.includes(data.locationId)
// // // // //   //   ) {
// // // // //   //     throw new BadRequestError("You can only add devices to your own branch");
// // // // //   //   }

// // // // //   //   try {
// // // // //   //     const device = await Device.create({
// // // // //   //       tenantId: creator.tenantId,
// // // // //   //       locationId: data.locationId,
// // // // //   //       name: data.name,
// // // // //   //       macAddress: data.macAddress.toUpperCase(),
// // // // //   //       price: data.price.toFixed(2),
// // // // //   //       // vipPrice: data.vipPrice ? data.vipPrice.toFixed(2) : null,
// // // // //   //       vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null, // NEW
// // // // //   //       deviceId: data.deviceId,
// // // // //   //       machineNo: data.machineNo,
// // // // //   //       secretKey: data.secretKey,
// // // // //   //       balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // // // //   //     } as any);

// // // // //   //     await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // // // //   //     return this.toSummary(device);
// // // // //   //   } catch (err) {
// // // // //   //     if (err instanceof UniqueConstraintError) {
// // // // //   //       throw new BadRequestError(
// // // // //   //         `deviceId "${data.deviceId}" is already registered to another device`,
// // // // //   //       );
// // // // //   //     }
// // // // //   //     throw err;
// // // // //   //   }
// // // // //   // }

// // // // //   // NEW - this is the piece that was missing. The reader-gateway's
// // // // //   // GET_BPARAM/DEV_INFO responses read straight from this row, so
// // // // //   // editing here is how price/mode/VIP-price/cooldown changes
// // // // //   // actually reach the hardware - there is no separate "push" step,
// // // // //   // the reader picks it up on its next poll.
// // // // //   //
// // // // //   // FIXED - vipPrice restored here (it was accidentally dropped when
// // // // //   // rfidTapDelay support was added in an earlier pass - this function
// // // // //   // now carries BOTH).
// // // // //   async createDevice(
// // // // //     creator: CreatorContext,
// // // // //     data: {
// // // // //       name: string;
// // // // //       macAddress: string;
// // // // //       locationId: string;
// // // // //       price: number;
// // // // //       vipPrice?: number;
// // // // //       deviceId: string;
// // // // //       machineNo?: string;
// // // // //       secretKey?: string;
// // // // //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// // // // //       // Per-device tap cooldown, in milliseconds. Optional - a
// // // // //       // device with none set falls back to the DEV_INFO default
// // // // //       // (5000ms) in readerGateway.service.ts's DEFAULT_DEVICE_CONFIG.
// // // // //       rfidTapDelay?: number;
// // // // //     },
// // // // //   ) {
// // // // //     if (
// // // // //       creator.role !== "tenant_super_admin" &&
// // // // //       !creator.locationIds.includes(data.locationId)
// // // // //     ) {
// // // // //       throw new BadRequestError("You can only add devices to your own branch");
// // // // //     }

// // // // //     try {
// // // // //       const device = await Device.create({
// // // // //         tenantId: creator.tenantId,
// // // // //         locationId: data.locationId,
// // // // //         name: data.name,
// // // // //         macAddress: data.macAddress.toUpperCase(),
// // // // //         price: data.price.toFixed(2),
// // // // //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// // // // //         deviceId: data.deviceId,
// // // // //         machineNo: data.machineNo,
// // // // //         secretKey: data.secretKey,
// // // // //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // // // //         // Stored in the same config JSON column getDeviceInfo already
// // // // //         // reads device-specific overrides from.
// // // // //         config:
// // // // //           data.rfidTapDelay != null
// // // // //             ? { rfidTapDelay: data.rfidTapDelay }
// // // // //             : undefined,
// // // // //       } as any);

// // // // //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // // // //       return this.toSummary(device);
// // // // //     } catch (err) {
// // // // //       if (err instanceof UniqueConstraintError) {
// // // // //         throw new BadRequestError(
// // // // //           `deviceId "${data.deviceId}" is already registered to another device`,
// // // // //         );
// // // // //       }
// // // // //       throw err;
// // // // //     }
// // // // //   }

// // // // //   // async updateDevice(
// // // // //   //   creator: CreatorContext,
// // // // //   //   id: string,
// // // // //   //   data: Partial<{
// // // // //   //     name: string;
// // // // //   //     price: number;
// // // // //   //     vipPrice: number | null; // NEW - null clears it back to "no VIP rate"
// // // // //   //     status: "active" | "inactive";
// // // // //   //     machineNo: string;
// // // // //   //     secretKey: string;
// // // // //   //     balanceCheckDevice: 0 | 1 | 2 | 3;
// // // // //   //     // NEW - mark this exact device row as the soft-play entrance
// // // // //   //     // reader. Every other device defaults to 'game' and needs no
// // // // //   //     // change at all.
// // // // //   //     deviceType: "game" | "soft_play";
// // // // //   //     // NEW - only meaningful when deviceType is 'soft_play'. Merged
// // // // //   //     // into the existing config JSON column (same column
// // // // //   //     // getDeviceInfo already reads device-specific overrides from)
// // // // //   //     // rather than a new dedicated column - one place for "extra
// // // // //   //     // settings a device might have."
// // // // //   //     softPlayDurationMinutes: number;
// // // // //   //   }>,
// // // // //   // ) {
// // // // //   //   const where =
// // // // //   //     creator.role === "tenant_super_admin"
// // // // //   //       ? { id, tenantId: creator.tenantId }
// // // // //   //       : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // // //   //   const device = await Device.findOne({ where: where as any });
// // // // //   //   if (!device) throw new NotFoundError("Device not found");

// // // // //   //   const { softPlayDurationMinutes, ...rest } = data;
// // // // //   //   const nextConfig =
// // // // //   //     softPlayDurationMinutes !== undefined
// // // // //   //       ? {
// // // // //   //           ...((device.config as Record<string, unknown>) ?? {}),
// // // // //   //           softPlayDurationMinutes,
// // // // //   //         }
// // // // //   //       : undefined;

// // // // //   //   await device.update({
// // // // //   //     ...rest,
// // // // //   //     price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // // // //   //     // NEW
// // // // //   //     vipPrice:
// // // // //   //       rest.vipPrice !== undefined
// // // // //   //         ? rest.vipPrice != null
// // // // //   //           ? rest.vipPrice.toFixed(2)
// // // // //   //           : null
// // // // //   //         : undefined,
// // // // //   //     config: nextConfig,
// // // // //   //   } as any);

// // // // //   //   return this.toSummary(device);
// // // // //   // }

// // // // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // // // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // // // //   // changes actually reach the hardware - there is no separate "push"
// // // // //   // step, the reader picks it up on its next poll.
// // // // //   //
// // // // //   // FIXED - vipPrice restored here too (same accidental drop as
// // // // //   // createDevice above) - this function now carries BOTH vipPrice
// // // // //   // and rfidTapDelay alongside everything that was already here.
// // // // //   async updateDevice(
// // // // //     creator: CreatorContext,
// // // // //     id: string,
// // // // //     data: Partial<{
// // // // //       name: string;
// // // // //       price: number;
// // // // //       vipPrice: number | null;
// // // // //       status: "active" | "inactive";
// // // // //       machineNo: string;
// // // // //       secretKey: string;
// // // // //       balanceCheckDevice: 0 | 1 | 2 | 3;
// // // // //       deviceType: "game" | "soft_play";
// // // // //       softPlayDurationMinutes: number;
// // // // //       // Per-device tap cooldown, in milliseconds. A bowling machine
// // // // //       // (long play, fine to re-tap almost immediately) needs a very
// // // // //       // different value from a quick game (needs more of a gap so
// // // // //       // the same tap doesn't fire twice).
// // // // //       rfidTapDelay: number;
// // // // //     }>,
// // // // //   ) {
// // // // //     const where =
// // // // //       creator.role === "tenant_super_admin"
// // // // //         ? { id, tenantId: creator.tenantId }
// // // // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // // //     const device = await Device.findOne({ where: where as any });
// // // // //     if (!device) throw new NotFoundError("Device not found");

// // // // //     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
// // // // //     const configChanges: Record<string, unknown> = {};
// // // // //     if (softPlayDurationMinutes !== undefined) {
// // // // //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// // // // //     }
// // // // //     if (rfidTapDelay !== undefined) {
// // // // //       configChanges.rfidTapDelay = rfidTapDelay;
// // // // //     }
// // // // //     const nextConfig =
// // // // //       Object.keys(configChanges).length > 0
// // // // //         ? {
// // // // //             ...((device.config as Record<string, unknown>) ?? {}),
// // // // //             ...configChanges,
// // // // //           }
// // // // //         : undefined;

// // // // //     await device.update({
// // // // //       ...rest,
// // // // //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // // // //       vipPrice:
// // // // //         rest.vipPrice !== undefined
// // // // //           ? rest.vipPrice != null
// // // // //             ? rest.vipPrice.toFixed(2)
// // // // //             : null
// // // // //           : undefined,
// // // // //       config: nextConfig,
// // // // //     } as any);

// // // // //     return this.toSummary(device);
// // // // //   }

// // // // //   private toSummary(device: Device) {
// // // // //     return {
// // // // //       id: device.id,
// // // // //       name: device.name,
// // // // //       macAddress: device.macAddress,
// // // // //       locationId: device.locationId,
// // // // //       price: device.price,
// // // // //       vipPrice: device.vipPrice,
// // // // //       status: device.status,
// // // // //       deviceId: device.deviceId,
// // // // //       balanceCheckDevice: device.balanceCheckDevice,
// // // // //       rfidTapDelay:
// // // // //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// // // // //     };
// // // // //   }
// // // // // }

// // // // // export default new DeviceService();

// // // // import { UniqueConstraintError } from "sequelize";
// // // // import { v4 as uuidv4 } from "uuid";
// // // // import Device from "../db/models/device";
// // // // import UnlistedDevice from "../db/models/unlistedDevice";
// // // // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // class DeviceService {
// // // //   async listDevices(creator: CreatorContext) {
// // // //     const where =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? { tenantId: creator.tenantId }
// // // //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// // // //     const devices = await Device.findAll({
// // // //       where: where as any,
// // // //       order: [["name", "ASC"]],
// // // //     });
// // // //     return devices.map((d) => this.toSummary(d));
// // // //   }

// // // //   async listUnlisted() {
// // // //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// // // //   }

// // // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // // //   // changes actually reach the hardware - there is no separate "push"
// // // //   // step, the reader picks it up on its next poll.
// // // //   async createDevice(
// // // //     creator: CreatorContext,
// // // //     data: {
// // // //       name: string;
// // // //       macAddress: string;
// // // //       locationId: string;
// // // //       price: number;
// // // //       vipPrice?: number;
// // // //       deviceId: string;
// // // //       machineNo?: string;
// // // //       secretKey?: string;
// // // //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// // // //       rfidTapDelay?: number;
// // // //       // NEW - V22 doc additions, exposed at creation time too (a
// // // //       // physical machine setup often knows these upfront, no need to
// // // //       // force a second edit).
// // // //       ticketType?: 0 | 1;
// // // //       dbpInterval?: number;
// // // //       numberOfPulses?: number;
// // // //     },
// // // //   ) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(data.locationId)
// // // //     ) {
// // // //       throw new BadRequestError("You can only add devices to your own branch");
// // // //     }

// // // //     try {
// // // //       const device = await Device.create({
// // // //         tenantId: creator.tenantId,
// // // //         locationId: data.locationId,
// // // //         name: data.name,
// // // //         macAddress: data.macAddress.toUpperCase(),
// // // //         price: data.price.toFixed(2),
// // // //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// // // //         deviceId: data.deviceId,
// // // //         machineNo: data.machineNo,
// // // //         secretKey: data.secretKey,
// // // //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // // //         ticketType: data.ticketType ?? 1, // Physical - matches this tenant's real hardware
// // // //         dbpInterval: data.dbpInterval ?? 60,
// // // //         numberOfPulses: data.numberOfPulses ?? 1,
// // // //         config:
// // // //           data.rfidTapDelay != null
// // // //             ? { rfidTapDelay: data.rfidTapDelay }
// // // //             : undefined,
// // // //       } as any);

// // // //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // // //       return this.toSummary(device);
// // // //     } catch (err) {
// // // //       if (err instanceof UniqueConstraintError) {
// // // //         throw new BadRequestError(
// // // //           `deviceId "${data.deviceId}" is already registered to another device`,
// // // //         );
// // // //       }
// // // //       throw err;
// // // //     }
// // // //   }

// // // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // // //   // changes actually reach the hardware - there is no separate "push"
// // // //   // step, the reader picks it up on its next poll.
// // // //   async updateDevice(
// // // //     creator: CreatorContext,
// // // //     id: string,
// // // //     data: Partial<{
// // // //       name: string;
// // // //       price: number;
// // // //       vipPrice: number | null;
// // // //       status: "active" | "inactive";
// // // //       machineNo: string;
// // // //       secretKey: string;
// // // //       balanceCheckDevice: 0 | 1 | 2 | 3;
// // // //       deviceType: "game" | "soft_play";
// // // //       softPlayDurationMinutes: number;
// // // //       rfidTapDelay: number;
// // // //       // NEW - V22 doc additions
// // // //       ticketType: 0 | 1;
// // // //       dbpInterval: number;
// // // //       numberOfPulses: number;
// // // //     }>,
// // // //   ) {
// // // //     const where =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? { id, tenantId: creator.tenantId }
// // // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // //     const device = await Device.findOne({ where: where as any });
// // // //     if (!device) throw new NotFoundError("Device not found");

// // // //     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
// // // //     const configChanges: Record<string, unknown> = {};
// // // //     if (softPlayDurationMinutes !== undefined) {
// // // //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// // // //     }
// // // //     if (rfidTapDelay !== undefined) {
// // // //       configChanges.rfidTapDelay = rfidTapDelay;
// // // //     }
// // // //     const nextConfig =
// // // //       Object.keys(configChanges).length > 0
// // // //         ? {
// // // //             ...((device.config as Record<string, unknown>) ?? {}),
// // // //             ...configChanges,
// // // //           }
// // // //         : undefined;

// // // //     await device.update({
// // // //       ...rest,
// // // //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // // //       vipPrice:
// // // //         rest.vipPrice !== undefined
// // // //           ? rest.vipPrice != null
// // // //             ? rest.vipPrice.toFixed(2)
// // // //             : null
// // // //           : undefined,
// // // //       config: nextConfig,
// // // //     } as any);

// // // //     return this.toSummary(device);
// // // //   }

// // // //   // NEW - per-device theme upload (logo, background, idle-ad
// // // //   // images). The Cloudinary URLs come in already-uploaded (the
// // // //   // controller handles the multer/upload.service.ts step) - this
// // // //   // just does the bookkeeping: writes a server-generated UUID
// // // //   // filename into device.theme (what getDeviceTheme/DownloadImg
// // // //   // actually use), and inserts a matching row into
// // // //   // device_theme_assets so downloadImg() can look it up fast, by
// // // //   // filename alone, with no deviceId needed in that request.
// // // //   //
// // // //   // A re-upload of the SAME asset type replaces the old filename/URL
// // // //   // in device.theme but does NOT delete the old device_theme_assets
// // // //   // row - harmless leftover (Cloudinary storage, not a security
// // // //   // issue), simpler than chasing down and cleaning up an old
// // // //   // filename mid-update.
// // // //   async updateDeviceTheme(
// // // //     creator: CreatorContext,
// // // //     id: string,
// // // //     data: {
// // // //       shopLogoUrl?: string;
// // // //       backImgUrl?: string;
// // // //       frontColor?: string;
// // // //       idleAdState?: 0 | 1;
// // // //       idleAdInterval?: number;
// // // //       soundCoin?: 0 | 1;
// // // //       soundTicket?: 0 | 1;
// // // //       adImageUrls?: string[]; // max 3
// // // //     },
// // // //   ) {
// // // //     const where =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? { id, tenantId: creator.tenantId }
// // // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // // //     const device = await Device.findOne({ where: where as any });
// // // //     if (!device) throw new NotFoundError("Device not found");

// // // //     const existing = (device.theme as Record<string, any>) ?? {};
// // // //     const nextTheme: Record<string, any> = { ...existing };
// // // //     const assetRows: {
// // // //       filename: string;
// // // //       assetType: "logo" | "background" | "ad";
// // // //       cloudinaryUrl: string;
// // // //     }[] = [];

// // // //     if (data.shopLogoUrl) {
// // // //       const filename = `${uuidv4()}.png`;
// // // //       nextTheme.shopLogo = filename;
// // // //       assetRows.push({
// // // //         filename,
// // // //         assetType: "logo",
// // // //         cloudinaryUrl: data.shopLogoUrl,
// // // //       });
// // // //     }
// // // //     if (data.backImgUrl) {
// // // //       const filename = `${uuidv4()}.png`;
// // // //       nextTheme.backImg = filename;
// // // //       assetRows.push({
// // // //         filename,
// // // //         assetType: "background",
// // // //         cloudinaryUrl: data.backImgUrl,
// // // //       });
// // // //     }
// // // //     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
// // // //     if (data.idleAdState !== undefined)
// // // //       nextTheme.idleAdState = data.idleAdState;
// // // //     if (data.idleAdInterval !== undefined)
// // // //       nextTheme.idleAdInterval = data.idleAdInterval;
// // // //     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
// // // //     if (data.soundTicket !== undefined)
// // // //       nextTheme.soundTicket = data.soundTicket;
// // // //     if (data.adImageUrls) {
// // // //       const imageList = data.adImageUrls.slice(0, 3).map((url) => {
// // // //         const filename = `${uuidv4()}.png`;
// // // //         assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
// // // //         return { path: filename };
// // // //       });
// // // //       nextTheme.imageList = imageList;
// // // //     }

// // // //     await device.update({ theme: nextTheme } as any);

// // // //     if (assetRows.length > 0) {
// // // //       await DeviceThemeAsset.bulkCreate(
// // // //         assetRows.map((row) => ({ ...row, deviceId: device.id })),
// // // //       );
// // // //     }

// // // //     return this.toSummary(device);
// // // //   }

// // // //   private toSummary(device: Device) {
// // // //     const theme = (device.theme as Record<string, any>) ?? null;
// // // //     return {
// // // //       id: device.id,
// // // //       name: device.name,
// // // //       macAddress: device.macAddress,
// // // //       locationId: device.locationId,
// // // //       price: device.price,
// // // //       vipPrice: device.vipPrice,
// // // //       status: device.status,
// // // //       deviceId: device.deviceId,
// // // //       balanceCheckDevice: device.balanceCheckDevice,
// // // //       rfidTapDelay:
// // // //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// // // //       // NEW - V22 doc fields
// // // //       ticketType: device.ticketType,
// // // //       dbpInterval: device.dbpInterval,
// // // //       numberOfPulses: device.numberOfPulses,
// // // //       // NEW - theme summary (not full raw JSON) so the frontend can
// // // //       // show "logo set / not set" etc. without guessing the shape.
// // // //       theme: theme
// // // //         ? {
// // // //             hasLogo: !!theme.shopLogo,
// // // //             hasBackground: !!theme.backImg,
// // // //             frontColor: theme.frontColor ?? null,
// // // //             idleAdState: theme.idleAdState ?? 0,
// // // //             idleAdInterval: theme.idleAdInterval ?? 3,
// // // //             soundCoin: theme.soundCoin ?? 1,
// // // //             soundTicket: theme.soundTicket ?? 1,
// // // //             adImageCount: Array.isArray(theme.imageList)
// // // //               ? theme.imageList.length
// // // //               : 0,
// // // //           }
// // // //         : null,
// // // //     };
// // // //   }
// // // // }

// // // // export default new DeviceService();

// // // import { UniqueConstraintError } from "sequelize";
// // // import { v4 as uuidv4 } from "uuid";
// // // import Device from "../db/models/device";
// // // import UnlistedDevice from "../db/models/unlistedDevice";
// // // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // class DeviceService {
// // //   async listDevices(creator: CreatorContext) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? { tenantId: creator.tenantId }
// // //         : { tenantId: creator.tenantId, locationId: creator.locationIds };
// // //     const devices = await Device.findAll({
// // //       where: where as any,
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return devices.map((d) => this.toSummary(d));
// // //   }

// // //   async listUnlisted() {
// // //     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
// // //   }

// // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // //   // changes actually reach the hardware - there is no separate "push"
// // //   // step, the reader picks it up on its next poll.
// // //   async createDevice(
// // //     creator: CreatorContext,
// // //     data: {
// // //       name: string;
// // //       macAddress: string;
// // //       locationId: string;
// // //       price: number;
// // //       vipPrice?: number;
// // //       deviceId: string;
// // //       machineNo?: string;
// // //       secretKey?: string;
// // //       balanceCheckDevice?: 0 | 1 | 2 | 3;
// // //       rfidTapDelay?: number;
// // //       ticketType?: 0 | 1;
// // //       dbpInterval?: number;
// // //       numberOfPulses?: number;
// // //     },
// // //   ) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new BadRequestError("You can only add devices to your own branch");
// // //     }

// // //     try {
// // //       const device = await Device.create({
// // //         tenantId: creator.tenantId,
// // //         locationId: data.locationId,
// // //         name: data.name,
// // //         macAddress: data.macAddress.toUpperCase(),
// // //         price: data.price.toFixed(2),
// // //         vipPrice: data.vipPrice != null ? data.vipPrice.toFixed(2) : null,
// // //         deviceId: data.deviceId,
// // //         machineNo: data.machineNo,
// // //         secretKey: data.secretKey,
// // //         balanceCheckDevice: data.balanceCheckDevice ?? 0,
// // //         ticketType: data.ticketType ?? 1, // Physical - matches this tenant's real hardware
// // //         dbpInterval: data.dbpInterval ?? 60,
// // //         numberOfPulses: data.numberOfPulses ?? 1,
// // //         config:
// // //           data.rfidTapDelay != null
// // //             ? { rfidTapDelay: data.rfidTapDelay }
// // //             : undefined,
// // //       } as any);

// // //       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
// // //       return this.toSummary(device);
// // //     } catch (err) {
// // //       if (err instanceof UniqueConstraintError) {
// // //         throw new BadRequestError(
// // //           `deviceId "${data.deviceId}" is already registered to another device`,
// // //         );
// // //       }
// // //       throw err;
// // //     }
// // //   }

// // //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// // //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// // //   // changes actually reach the hardware - there is no separate "push"
// // //   // step, the reader picks it up on its next poll.
// // //   async updateDevice(
// // //     creator: CreatorContext,
// // //     id: string,
// // //     data: Partial<{
// // //       name: string;
// // //       price: number;
// // //       vipPrice: number | null;
// // //       status: "active" | "inactive";
// // //       machineNo: string;
// // //       secretKey: string;
// // //       balanceCheckDevice: 0 | 1 | 2 | 3;
// // //       deviceType: "game" | "soft_play";
// // //       softPlayDurationMinutes: number;
// // //       rfidTapDelay: number;
// // //       ticketType: 0 | 1;
// // //       dbpInterval: number;
// // //       numberOfPulses: number;
// // //     }>,
// // //   ) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? { id, tenantId: creator.tenantId }
// // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // //     const device = await Device.findOne({ where: where as any });
// // //     if (!device) throw new NotFoundError("Device not found");

// // //     const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
// // //     const configChanges: Record<string, unknown> = {};
// // //     if (softPlayDurationMinutes !== undefined) {
// // //       configChanges.softPlayDurationMinutes = softPlayDurationMinutes;
// // //     }
// // //     if (rfidTapDelay !== undefined) {
// // //       configChanges.rfidTapDelay = rfidTapDelay;
// // //     }
// // //     const nextConfig =
// // //       Object.keys(configChanges).length > 0
// // //         ? {
// // //             ...((device.config as Record<string, unknown>) ?? {}),
// // //             ...configChanges,
// // //           }
// // //         : undefined;

// // //     await device.update({
// // //       ...rest,
// // //       price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
// // //       vipPrice:
// // //         rest.vipPrice !== undefined
// // //           ? rest.vipPrice != null
// // //             ? rest.vipPrice.toFixed(2)
// // //             : null
// // //           : undefined,
// // //       config: nextConfig,
// // //     } as any);

// // //     return this.toSummary(device);
// // //   }

// // //   // Per-device theme upload (logo, background, idle-ad images). The
// // //   // Cloudinary URLs come in already-uploaded (the controller handles
// // //   // the multer/upload.service.ts step) - this just does the
// // //   // bookkeeping: writes a server-generated UUID filename into
// // //   // device.theme (what getDeviceTheme/DownloadImg actually use), and
// // //   // inserts a matching row into device_theme_assets so downloadImg()
// // //   // can look it up fast, by filename alone, with no deviceId needed
// // //   // in that request.
// // //   //
// // //   // A re-upload of the SAME asset type replaces the old filename/URL
// // //   // in device.theme but does NOT delete the old device_theme_assets
// // //   // row - harmless leftover (Cloudinary storage, not a security
// // //   // issue), simpler than chasing down and cleaning up an old
// // //   // filename mid-update.
// // //   async updateDeviceTheme(
// // //     creator: CreatorContext,
// // //     id: string,
// // //     data: {
// // //       shopLogoUrl?: string;
// // //       backImgUrl?: string;
// // //       frontColor?: string;
// // //       idleAdState?: 0 | 1;
// // //       idleAdInterval?: number;
// // //       soundCoin?: 0 | 1;
// // //       soundTicket?: 0 | 1;
// // //       adImageUrls?: string[]; // max 3
// // //     },
// // //   ) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? { id, tenantId: creator.tenantId }
// // //         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

// // //     const device = await Device.findOne({ where: where as any });
// // //     if (!device) throw new NotFoundError("Device not found");

// // //     const existing = (device.theme as Record<string, any>) ?? {};
// // //     const nextTheme: Record<string, any> = { ...existing };
// // //     const assetRows: {
// // //       filename: string;
// // //       assetType: "logo" | "background" | "ad";
// // //       cloudinaryUrl: string;
// // //     }[] = [];

// // //     if (data.shopLogoUrl) {
// // //       const filename = `${uuidv4()}.png`;
// // //       nextTheme.shopLogo = filename;
// // //       assetRows.push({
// // //         filename,
// // //         assetType: "logo",
// // //         cloudinaryUrl: data.shopLogoUrl,
// // //       });
// // //     }
// // //     if (data.backImgUrl) {
// // //       const filename = `${uuidv4()}.png`;
// // //       nextTheme.backImg = filename;
// // //       assetRows.push({
// // //         filename,
// // //         assetType: "background",
// // //         cloudinaryUrl: data.backImgUrl,
// // //       });
// // //     }
// // //     if (data.frontColor !== undefined) nextTheme.frontColor = data.frontColor;
// // //     if (data.idleAdState !== undefined)
// // //       nextTheme.idleAdState = data.idleAdState;
// // //     if (data.idleAdInterval !== undefined)
// // //       nextTheme.idleAdInterval = data.idleAdInterval;
// // //     if (data.soundCoin !== undefined) nextTheme.soundCoin = data.soundCoin;
// // //     if (data.soundTicket !== undefined)
// // //       nextTheme.soundTicket = data.soundTicket;
// // //     if (data.adImageUrls) {
// // //       const imageList = data.adImageUrls.slice(0, 3).map((url) => {
// // //         const filename = `${uuidv4()}.png`;
// // //         assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
// // //         return { path: filename };
// // //       });
// // //       nextTheme.imageList = imageList;
// // //     }

// // //     await device.update({ theme: nextTheme } as any);

// // //     if (assetRows.length > 0) {
// // //       await DeviceThemeAsset.bulkCreate(
// // //         assetRows.map((row) => ({ ...row, deviceId: device.id })),
// // //       );
// // //     }

// // //     return this.toSummary(device);
// // //   }

// // //   private toSummary(device: Device) {
// // //     const theme = (device.theme as Record<string, any>) ?? null;
// // //     return {
// // //       id: device.id,
// // //       name: device.name,
// // //       macAddress: device.macAddress,
// // //       locationId: device.locationId,
// // //       price: device.price,
// // //       vipPrice: device.vipPrice,
// // //       status: device.status,
// // //       deviceId: device.deviceId,
// // //       balanceCheckDevice: device.balanceCheckDevice,
// // //       rfidTapDelay:
// // //         (device.config as Record<string, unknown> | null)?.rfidTapDelay ?? null,
// // //       // V22 doc fields
// // //       ticketType: device.ticketType,
// // //       dbpInterval: device.dbpInterval,
// // //       numberOfPulses: device.numberOfPulses,
// // //       // What the physical device itself last reported, vs the
// // //       // firmware we've uploaded as the target - lets the frontend
// // //       // show "Device: 1006, Target: 1007 - update pending" instead
// // //       // of only ever showing our own uploaded version.
// // //       reportedFirmwareVersion: device.reportedFirmwareVersion,
// // //       reportedFirmwareAt: device.reportedFirmwareAt,
// // //       // Theme summary (not full raw JSON) so the frontend can show
// // //       // "logo set / not set" etc. without guessing the shape.
// // //       theme: theme
// // //         ? {
// // //             hasLogo: !!theme.shopLogo,
// // //             hasBackground: !!theme.backImg,
// // //             frontColor: theme.frontColor ?? null,
// // //             idleAdState: theme.idleAdState ?? 0,
// // //             idleAdInterval: theme.idleAdInterval ?? 3,
// // //             soundCoin: theme.soundCoin ?? 1,
// // //             soundTicket: theme.soundTicket ?? 1,
// // //             adImageCount: Array.isArray(theme.imageList)
// // //               ? theme.imageList.length
// // //               : 0,
// // //           }
// // //         : null,
// // //     };
// // //   }
// // // }

// // // export default new DeviceService();

// // import { UniqueConstraintError } from "sequelize";
// // import Device from "../db/models/device";
// // import UnlistedDevice from "../db/models/unlistedDevice";
// // import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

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

// //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// //   // changes actually reach the hardware - there is no separate "push"
// //   // step, the reader picks it up on its next poll.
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
// //       ticketType?: 0 | 1;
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
// //         ticketType: data.ticketType ?? 1, // Physical - matches this tenant's real hardware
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

// //   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
// //   // from this row, so editing here is how price/mode/VIP-price/cooldown
// //   // changes actually reach the hardware - there is no separate "push"
// //   // step, the reader picks it up on its next poll.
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
// //       ticketType: 0 | 1;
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

// //     return this.toSummary(device);
// //   }

// //   // Per-device theme upload (logo, background, idle-ad images). The
// //   // S3 URLs come in already-uploaded (the controller handles the
// //   // multer/upload.service.ts step, which itself now generates the
// //   // short shortId().png filename and enforces PNG output) - this just
// //   // does the bookkeeping: writes that SAME filename into device.theme
// //   // (what getDeviceTheme/DownloadImg actually use), and inserts a
// //   // matching row into device_theme_assets so downloadImg() can look
// //   // it up fast, by filename alone, with no deviceId needed in that
// //   // request.
// //   //
// //   // FIXED - this used to mint a second, independent
// //   // `${shortId()}.webp` filename here instead of reusing the one
// //   // upload.service.ts actually wrote to S3. That desync meant
// //   // theme.shopLogo/backImg/imageList (and device_theme_assets.filename)
// //   // pointed at a filename that didn't exist in the bucket, breaking
// //   // downloadImg() lookups and the physical reader's logo/background
// //   // display - the DB had to be hand-edited to the real filename as a
// //   // workaround. Deriving the filename from the URL upload.service.ts
// //   // returned keeps the two always in sync, and it's already PNG since
// //   // that's what upload.service.ts now produces.
// //   //
// //   // A re-upload of the SAME asset type replaces the old filename/URL
// //   // in device.theme but does NOT delete the old device_theme_assets
// //   // row - harmless leftover (S3 storage, not a security issue),
// //   // simpler than chasing down and cleaning up an old filename
// //   // mid-update.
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
// //       adImageUrls?: string[]; // max 3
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

// //     if (data.shopLogoUrl) {
// //       // Use the REAL filename of the object upload.service.ts already
// //       // wrote to S3 - do not invent a new one here. Generating a
// //       // second, different filename desyncs theme.shopLogo /
// //       // device_theme_assets.filename from the actual S3 key, which
// //       // silently breaks image lookup for anything that fetches by
// //       // filename (readerGateway.downloadImg).
// //       const filename = data.shopLogoUrl.split("/").pop()!;
// //       nextTheme.shopLogo = filename;
// //       assetRows.push({
// //         filename,
// //         assetType: "logo",
// //         cloudinaryUrl: data.shopLogoUrl,
// //       });
// //     }
// //     if (data.backImgUrl) {
// //       const filename = data.backImgUrl.split("/").pop()!;
// //       nextTheme.backImg = filename;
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
// //     if (data.adImageUrls) {
// //       const imageList = data.adImageUrls.slice(0, 3).map((url) => {
// //         const filename = url.split("/").pop()!;
// //         assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
// //         return { path: filename };
// //       });
// //       nextTheme.imageList = imageList;
// //     }

// //     await device.update({ theme: nextTheme } as any);

// //     if (assetRows.length > 0) {
// //       await DeviceThemeAsset.bulkCreate(
// //         assetRows.map((row) => ({ ...row, deviceId: device.id })),
// //       );
// //     }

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
// //       // V22 doc fields
// //       ticketType: device.ticketType,
// //       dbpInterval: device.dbpInterval,
// //       numberOfPulses: device.numberOfPulses,
// //       // What the physical device itself last reported, vs the
// //       // firmware we've uploaded as the target - lets the frontend
// //       // show "Device: 1006, Target: 1007 - update pending" instead
// //       // of only ever showing our own uploaded version.
// //       reportedFirmwareVersion: device.reportedFirmwareVersion,
// //       reportedFirmwareAt: device.reportedFirmwareAt,
// //       // Theme summary (not full raw JSON) so the frontend can show
// //       // "logo set / not set" etc. without guessing the shape.
// //       theme: theme
// //         ? {
// //             hasLogo: !!theme.shopLogo,
// //             hasBackground: !!theme.backImg,
// //             frontColor: theme.frontColor ?? null,
// //             idleAdState: theme.idleAdState ?? 0,
// //             idleAdInterval: theme.idleAdInterval ?? 3,
// //             soundCoin: theme.soundCoin ?? 1,
// //             soundTicket: theme.soundTicket ?? 1,
// //             adImageCount: Array.isArray(theme.imageList)
// //               ? theme.imageList.length
// //               : 0,
// //           }
// //         : null,
// //     };
// //   }
// // }

// // export default new DeviceService();

// import { UniqueConstraintError } from "sequelize";
// import Device from "../db/models/device";
// import UnlistedDevice from "../db/models/unlistedDevice";
// import DeviceThemeAsset from "../db/models/deviceThemeAsset";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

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

//   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
//   // from this row, so editing here is how price/mode/VIP-price/cooldown
//   // changes actually reach the hardware - there is no separate "push"
//   // step, the reader picks it up on its next poll.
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
//       ticketType?: 0 | 1;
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
//         ticketType: data.ticketType ?? 1, // Physical - matches this tenant's real hardware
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

//   // The reader-gateway's GET_BPARAM/DEV_INFO responses read straight
//   // from this row, so editing here is how price/mode/VIP-price/cooldown
//   // changes actually reach the hardware - there is no separate "push"
//   // step, the reader picks it up on its next poll.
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
//       ticketType: 0 | 1;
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

//     return this.toSummary(device);
//   }

//   // Per-device theme upload (logo, background, idle-ad images). The
//   // S3 URLs come in already-uploaded (the controller handles the
//   // multer/upload.service.ts step, which itself now generates the
//   // short shortId().png filename and enforces PNG output) - this just
//   // does the bookkeeping: writes that SAME filename into device.theme
//   // (what getDeviceTheme/DownloadImg actually use), and inserts a
//   // matching row into device_theme_assets so downloadImg() can look
//   // it up fast, by filename alone, with no deviceId needed in that
//   // request.
//   //
//   // FIXED - this used to mint a second, independent
//   // `${shortId()}.webp` filename here instead of reusing the one
//   // upload.service.ts actually wrote to S3. That desync meant
//   // theme.shopLogo/backImg/imageList (and device_theme_assets.filename)
//   // pointed at a filename that didn't exist in the bucket, breaking
//   // downloadImg() lookups and the physical reader's logo/background
//   // display. Deriving the filename from the URL upload.service.ts
//   // returned keeps the two ALWAYS in sync - there is no longer any
//   // way for this filename to diverge from the actual S3 key, even if
//   // upload.service.ts's own output format ever changes again in the
//   // future.
//   //
//   // A re-upload of the SAME asset type replaces the old filename/URL
//   // in device.theme but does NOT delete the old device_theme_assets
//   // row - harmless leftover (S3 storage, not a security issue),
//   // simpler than chasing down and cleaning up an old filename
//   // mid-update.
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
//       adImageUrls?: string[]; // max 3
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

//     if (data.shopLogoUrl) {
//       // Use the REAL filename of the object upload.service.ts already
//       // wrote to S3 - do not invent a new one here. Generating a
//       // second, different filename desyncs theme.shopLogo /
//       // device_theme_assets.filename from the actual S3 key, which
//       // silently breaks image lookup for anything that fetches by
//       // filename (readerGateway.downloadImg).
//       const filename = data.shopLogoUrl.split("/").pop()!;
//       nextTheme.shopLogo = filename;
//       assetRows.push({
//         filename,
//         assetType: "logo",
//         cloudinaryUrl: data.shopLogoUrl,
//       });
//     }
//     if (data.backImgUrl) {
//       const filename = data.backImgUrl.split("/").pop()!;
//       nextTheme.backImg = filename;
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
//     if (data.adImageUrls) {
//       const imageList = data.adImageUrls.slice(0, 3).map((url) => {
//         const filename = url.split("/").pop()!;
//         assetRows.push({ filename, assetType: "ad", cloudinaryUrl: url });
//         return { path: filename };
//       });
//       nextTheme.imageList = imageList;
//     }

//     await device.update({ theme: nextTheme } as any);

//     if (assetRows.length > 0) {
//       await DeviceThemeAsset.bulkCreate(
//         assetRows.map((row) => ({ ...row, deviceId: device.id })),
//       );
//     }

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
//       // V22 doc fields
//       ticketType: device.ticketType,
//       dbpInterval: device.dbpInterval,
//       numberOfPulses: device.numberOfPulses,
//       // What the physical device itself last reported, vs the
//       // firmware we've uploaded as the target - lets the frontend
//       // show "Device: 1006, Target: 1007 - update pending" instead
//       // of only ever showing our own uploaded version.
//       reportedFirmwareVersion: device.reportedFirmwareVersion,
//       reportedFirmwareAt: device.reportedFirmwareAt,
//       // Theme summary (not full raw JSON) so the frontend can show
//       // "logo set / not set" etc. without guessing the shape.
//       theme: theme
//         ? {
//             hasLogo: !!theme.shopLogo,
//             hasBackground: !!theme.backImg,
//             frontColor: theme.frontColor ?? null,
//             idleAdState: theme.idleAdState ?? 0,
//             idleAdInterval: theme.idleAdInterval ?? 3,
//             soundCoin: theme.soundCoin ?? 1,
//             soundTicket: theme.soundTicket ?? 1,
//             adImageCount: Array.isArray(theme.imageList)
//               ? theme.imageList.length
//               : 0,
//           }
//         : null,
//     };
//   }
// }

// export default new DeviceService();

import { UniqueConstraintError } from "sequelize";
import Device from "../db/models/device";
import UnlistedDevice from "../db/models/unlistedDevice";
import DeviceThemeAsset from "../db/models/deviceThemeAsset";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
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
    return devices.map((d) => this.toSummary(d));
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
      ticketType?: 0 | 1;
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
        config:
          data.rfidTapDelay != null
            ? { rfidTapDelay: data.rfidTapDelay }
            : undefined,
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
      ticketType: 0 | 1;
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

    const { softPlayDurationMinutes, rfidTapDelay, ...rest } = data;
    const configChanges: Record<string, unknown> = {};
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

    return this.toSummary(device);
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
      ticketType: device.ticketType,
      dbpInterval: device.dbpInterval,
      numberOfPulses: device.numberOfPulses,
      reportedFirmwareVersion: device.reportedFirmwareVersion,
      reportedFirmwareAt: device.reportedFirmwareAt,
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
