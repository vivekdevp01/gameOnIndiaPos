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

// import { UniqueConstraintError } from "sequelize";
// import Device from "../db/models/device";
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

//     // NEW - invalidate the reader-gateway's cached copy of this
//     // device (verifyDeviceSign.middleware.ts). Without this, a
//     // price/mode/cooldown/dbpInterval change made here could take up
//     // to 2 minutes (the cache TTL) to actually reach the physical
//     // reader, instead of its very next poll.
//     await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

//     return this.toSummary(device);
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

import { UniqueConstraintError } from "sequelize";
import Device from "../db/models/device";
import UnlistedDevice from "../db/models/unlistedDevice";
import DeviceThemeAsset from "../db/models/deviceThemeAsset";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
import redis from "../config/redis";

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

    // NEW - invalidate the reader-gateway's cached copy of this
    // device (verifyDeviceSign.middleware.ts). Without this, a
    // price/mode/cooldown/dbpInterval change made here could take up
    // to 2 minutes (the cache TTL) to actually reach the physical
    // reader, instead of its very next poll.
    await redis.del(`reader:device:${device.deviceId}`).catch(() => {});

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
