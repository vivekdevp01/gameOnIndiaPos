// // // // src/controllers/device.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import deviceService from "../services/device.service";
// // // import uploadService from "../services/upload.service";
// // // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId)
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // // }

// // // export async function listDevicesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const devices = await deviceService.listDevices(creator);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Devices found successfully",
// // //     data: devices,
// // //     success: true,
// // //   });
// // // }

// // // export async function listUnlistedDevicesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   requireCreatorContext(req);
// // //   const devices = await deviceService.listUnlisted();
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Unlisted devices found successfully",
// // //     data: devices,
// // //     success: true,
// // //   });
// // // }

// // // export async function createDeviceHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const device = await deviceService.createDevice(creator, req.body);
// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Device added successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateDeviceHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const device = await deviceService.updateDevice(
// // //     creator,
// // //     req.params.id,
// // //     req.body,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Device updated successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateDeviceThemeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const files = req.files as
// // //     | {
// // //         logo?: Express.Multer.File[];
// // //         background?: Express.Multer.File[];
// // //         ads?: Express.Multer.File[];
// // //       }
// // //     | undefined;

// // //   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
// // //     files?.logo?.[0]
// // //       ? uploadService.uploadImage(
// // //           files.logo[0],
// // //           "device-themes",
// // //           200,
// // //           200,
// // //           "fit",
// // //         )
// // //       : Promise.resolve(undefined),
// // //     files?.background?.[0]
// // //       ? uploadService.uploadImage(
// // //           files.background[0],
// // //           "device-themes",
// // //           480,
// // //           800,
// // //           "crop",
// // //         )
// // //       : Promise.resolve(undefined),
// // //     files?.ads?.length
// // //       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
// // //       : Promise.resolve(undefined),
// // //   ]);

// // //   const idleAdState =
// // //     req.body.idleAdState !== undefined
// // //       ? (Number(req.body.idleAdState) as 0 | 1)
// // //       : undefined;
// // //   const idleAdInterval =
// // //     req.body.idleAdInterval !== undefined
// // //       ? Number(req.body.idleAdInterval)
// // //       : undefined;
// // //   const soundCoin =
// // //     req.body.soundCoin !== undefined
// // //       ? (Number(req.body.soundCoin) as 0 | 1)
// // //       : undefined;
// // //   const soundTicket =
// // //     req.body.soundTicket !== undefined
// // //       ? (Number(req.body.soundTicket) as 0 | 1)
// // //       : undefined;

// // //   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
// // //     throw new BadRequestError("idleAdState must be 0 or 1");
// // //   }
// // //   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
// // //     throw new BadRequestError("soundCoin must be 0 or 1");
// // //   }
// // //   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
// // //     throw new BadRequestError("soundTicket must be 0 or 1");
// // //   }

// // //   const removeLogo = req.body.removeLogo === "true";
// // //   const removeBackground = req.body.removeBackground === "true";
// // //   let removeAdImagePaths: string[] | undefined;
// // //   if (req.body.removeAdImagePaths) {
// // //     try {
// // //       const parsed = JSON.parse(req.body.removeAdImagePaths);
// // //       if (!Array.isArray(parsed)) throw new Error();
// // //       removeAdImagePaths = parsed;
// // //     } catch {
// // //       throw new BadRequestError(
// // //         "removeAdImagePaths must be a JSON array of filenames",
// // //       );
// // //     }
// // //   }

// // //   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
// // //     shopLogoUrl,
// // //     backImgUrl,
// // //     adImageUrls,
// // //     frontColor: req.body.frontColor,
// // //     idleAdState,
// // //     idleAdInterval,
// // //     soundCoin,
// // //     soundTicket,
// // //     removeLogo,
// // //     removeBackground,
// // //     removeAdImagePaths,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Device theme updated successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // // // src/controllers/device.controller.ts
// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import deviceService from "../services/device.service";
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // function requireCreatorContext(req: Request) {
// // // //   const tenantId = req.user?.tenantId;
// // // //   if (!tenantId)
// // // //     throw new UnauthorizedError("No tenant context on this request");
// // // //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // // // }

// // // // export async function listDevicesHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const devices = await deviceService.listDevices(creator);
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Devices found successfully",
// // // //     data: devices,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function listUnlistedDevicesHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   // Unlisted devices aren't scoped to a tenant yet - that's the whole
// // // //   // point, we don't know who they belong to until someone claims them.
// // // //   // Still require an authenticated request (via requireCreatorContext)
// // // //   // so this endpoint isn't wide open, but we don't filter by tenantId.
// // // //   requireCreatorContext(req);
// // // //   const devices = await deviceService.listUnlisted();
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Unlisted devices found successfully",
// // // //     data: devices,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function createDeviceHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const device = await deviceService.createDevice(creator, req.body);
// // // //   res.status(StatusCodes.CREATED).json({
// // // //     message: "Device added successfully",
// // // //     data: device,
// // // //     success: true,
// // // //   });
// // // // }

// // // // // NEW - matches deviceService.updateDevice added earlier. This is the
// // // // // path that actually makes the pull-based reader protocol work day to
// // // // // day: change price/balanceCheckDevice/status here, and the device
// // // // // picks it up on its next GET_BPARAM/DEV_INFO poll - no push step needed.
// // // // export async function updateDeviceHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const device = await deviceService.updateDevice(
// // // //     creator,
// // // //     req.params.id,
// // // //     req.body,
// // // //   );
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Device updated successfully",
// // // //     data: device,
// // // //     success: true,
// // // //   });
// // // // }

// // // // // syncDeviceHandler removed - deviceService.syncDevice no longer exists.
// // // // // That was the MQTT "push config to hardware" action; the HTTP/JSON
// // // // // reader protocol is pull-based (device polls GET_BPARAM/DEV_INFO on its
// // // // // own), so there's nothing left to push. See updateDeviceHandler above -
// // // // // that's the new equivalent of "change something and have it take effect."

// // // // src/controllers/device.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import deviceService from "../services/device.service";
// // // import uploadService from "../services/upload.service";
// // // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId)
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // // }

// // // export async function listDevicesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const devices = await deviceService.listDevices(creator);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Devices found successfully",
// // //     data: devices,
// // //     success: true,
// // //   });
// // // }

// // // export async function listUnlistedDevicesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   requireCreatorContext(req);
// // //   const devices = await deviceService.listUnlisted();
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Unlisted devices found successfully",
// // //     data: devices,
// // //     success: true,
// // //   });
// // // }

// // // export async function createDeviceHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const device = await deviceService.createDevice(creator, req.body);
// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Device added successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateDeviceHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const device = await deviceService.updateDevice(
// // //     creator,
// // //     req.params.id,
// // //     req.body,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Device updated successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - multipart upload (multer) for a device's logo/background/
// // // // idle-ad images. Images are pushed to Cloudinary here (via
// // // // upload.service.ts's uploadImage/uploadImages, the same helper
// // // // Branding.jsx's own upload flow uses) BEFORE deviceService is ever
// // // // called - deviceService.updateDeviceTheme only deals in already-
// // // // uploaded URLs, it never touches Cloudinary itself.
// // // export async function updateDeviceThemeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const files = req.files as
// // //     | {
// // //         logo?: Express.Multer.File[];
// // //         background?: Express.Multer.File[];
// // //         ads?: Express.Multer.File[];
// // //       }
// // //     | undefined;

// // //   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
// // //     files?.logo?.[0]
// // //       ? uploadService.uploadImage(
// // //           files.logo[0],
// // //           "device-themes",
// // //           200,
// // //           200,
// // //           "fit",
// // //         )
// // //       : Promise.resolve(undefined),
// // //     files?.background?.[0]
// // //       ? uploadService.uploadImage(
// // //           files.background[0],
// // //           "device-themes",
// // //           480,
// // //           800,
// // //           "crop",
// // //         )
// // //       : Promise.resolve(undefined),
// // //     files?.ads?.length
// // //       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
// // //       : Promise.resolve(undefined),
// // //   ]);

// // //   const idleAdState =
// // //     req.body.idleAdState !== undefined
// // //       ? (Number(req.body.idleAdState) as 0 | 1)
// // //       : undefined;
// // //   const idleAdInterval =
// // //     req.body.idleAdInterval !== undefined
// // //       ? Number(req.body.idleAdInterval)
// // //       : undefined;
// // //   const soundCoin =
// // //     req.body.soundCoin !== undefined
// // //       ? (Number(req.body.soundCoin) as 0 | 1)
// // //       : undefined;
// // //   const soundTicket =
// // //     req.body.soundTicket !== undefined
// // //       ? (Number(req.body.soundTicket) as 0 | 1)
// // //       : undefined;

// // //   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
// // //     throw new BadRequestError("idleAdState must be 0 or 1");
// // //   }
// // //   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
// // //     throw new BadRequestError("soundCoin must be 0 or 1");
// // //   }
// // //   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
// // //     throw new BadRequestError("soundTicket must be 0 or 1");
// // //   }

// // //   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
// // //     shopLogoUrl,
// // //     backImgUrl,
// // //     adImageUrls,
// // //     frontColor: req.body.frontColor,
// // //     idleAdState,
// // //     idleAdInterval,
// // //     soundCoin,
// // //     soundTicket,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Device theme updated successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // src/controllers/device.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import deviceService from "../services/device.service";
// // import uploadService from "../services/upload.service";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // }

// // export async function listDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const devices = await deviceService.listDevices(creator);
// //   res.status(StatusCodes.OK).json({
// //     message: "Devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function listUnlistedDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   requireCreatorContext(req);
// //   const devices = await deviceService.listUnlisted();
// //   res.status(StatusCodes.OK).json({
// //     message: "Unlisted devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function createDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.createDevice(creator, req.body);
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Device added successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // export async function updateDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.updateDevice(
// //     creator,
// //     req.params.id,
// //     req.body,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Device updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // // NEW - see deleteDevice's own comment in device.service.ts for why
// // // this can fail with a BadRequestError for a device that has any
// // // play/ticket history (use Disable - PATCH status: "inactive" -
// // // instead for those).
// // export async function deleteDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await deviceService.deleteDevice(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Device deleted successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function updateDeviceThemeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const files = req.files as
// //     | {
// //         logo?: Express.Multer.File[];
// //         background?: Express.Multer.File[];
// //         ads?: Express.Multer.File[];
// //       }
// //     | undefined;

// //   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
// //     files?.logo?.[0]
// //       ? uploadService.uploadImage(
// //           files.logo[0],
// //           "device-themes",
// //           200,
// //           200,
// //           "fit",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.background?.[0]
// //       ? uploadService.uploadImage(
// //           files.background[0],
// //           "device-themes",
// //           480,
// //           800,
// //           "crop",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.ads?.length
// //       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
// //       : Promise.resolve(undefined),
// //   ]);

// //   const idleAdState =
// //     req.body.idleAdState !== undefined
// //       ? (Number(req.body.idleAdState) as 0 | 1)
// //       : undefined;
// //   const idleAdInterval =
// //     req.body.idleAdInterval !== undefined
// //       ? Number(req.body.idleAdInterval)
// //       : undefined;
// //   const soundCoin =
// //     req.body.soundCoin !== undefined
// //       ? (Number(req.body.soundCoin) as 0 | 1)
// //       : undefined;
// //   const soundTicket =
// //     req.body.soundTicket !== undefined
// //       ? (Number(req.body.soundTicket) as 0 | 1)
// //       : undefined;

// //   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
// //     throw new BadRequestError("idleAdState must be 0 or 1");
// //   }
// //   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
// //     throw new BadRequestError("soundCoin must be 0 or 1");
// //   }
// //   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
// //     throw new BadRequestError("soundTicket must be 0 or 1");
// //   }

// //   const removeLogo = req.body.removeLogo === "true";
// //   const removeBackground = req.body.removeBackground === "true";
// //   let removeAdImagePaths: string[] | undefined;
// //   if (req.body.removeAdImagePaths) {
// //     try {
// //       const parsed = JSON.parse(req.body.removeAdImagePaths);
// //       if (!Array.isArray(parsed)) throw new Error();
// //       removeAdImagePaths = parsed;
// //     } catch {
// //       throw new BadRequestError(
// //         "removeAdImagePaths must be a JSON array of filenames",
// //       );
// //     }
// //   }

// //   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
// //     shopLogoUrl,
// //     backImgUrl,
// //     adImageUrls,
// //     frontColor: req.body.frontColor,
// //     idleAdState,
// //     idleAdInterval,
// //     soundCoin,
// //     soundTicket,
// //     removeLogo,
// //     removeBackground,
// //     removeAdImagePaths,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Device theme updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // // src/controllers/device.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import deviceService from "../services/device.service";
// // import uploadService from "../services/upload.service";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // }

// // export async function listDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const devices = await deviceService.listDevices(creator);
// //   res.status(StatusCodes.OK).json({
// //     message: "Devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function listUnlistedDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   requireCreatorContext(req);
// //   const devices = await deviceService.listUnlisted();
// //   res.status(StatusCodes.OK).json({
// //     message: "Unlisted devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function createDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.createDevice(creator, req.body);
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Device added successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // export async function updateDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.updateDevice(
// //     creator,
// //     req.params.id,
// //     req.body,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Device updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // export async function updateDeviceThemeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const files = req.files as
// //     | {
// //         logo?: Express.Multer.File[];
// //         background?: Express.Multer.File[];
// //         ads?: Express.Multer.File[];
// //       }
// //     | undefined;

// //   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
// //     files?.logo?.[0]
// //       ? uploadService.uploadImage(
// //           files.logo[0],
// //           "device-themes",
// //           200,
// //           200,
// //           "fit",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.background?.[0]
// //       ? uploadService.uploadImage(
// //           files.background[0],
// //           "device-themes",
// //           480,
// //           800,
// //           "crop",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.ads?.length
// //       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
// //       : Promise.resolve(undefined),
// //   ]);

// //   const idleAdState =
// //     req.body.idleAdState !== undefined
// //       ? (Number(req.body.idleAdState) as 0 | 1)
// //       : undefined;
// //   const idleAdInterval =
// //     req.body.idleAdInterval !== undefined
// //       ? Number(req.body.idleAdInterval)
// //       : undefined;
// //   const soundCoin =
// //     req.body.soundCoin !== undefined
// //       ? (Number(req.body.soundCoin) as 0 | 1)
// //       : undefined;
// //   const soundTicket =
// //     req.body.soundTicket !== undefined
// //       ? (Number(req.body.soundTicket) as 0 | 1)
// //       : undefined;

// //   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
// //     throw new BadRequestError("idleAdState must be 0 or 1");
// //   }
// //   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
// //     throw new BadRequestError("soundCoin must be 0 or 1");
// //   }
// //   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
// //     throw new BadRequestError("soundTicket must be 0 or 1");
// //   }

// //   const removeLogo = req.body.removeLogo === "true";
// //   const removeBackground = req.body.removeBackground === "true";
// //   let removeAdImagePaths: string[] | undefined;
// //   if (req.body.removeAdImagePaths) {
// //     try {
// //       const parsed = JSON.parse(req.body.removeAdImagePaths);
// //       if (!Array.isArray(parsed)) throw new Error();
// //       removeAdImagePaths = parsed;
// //     } catch {
// //       throw new BadRequestError(
// //         "removeAdImagePaths must be a JSON array of filenames",
// //       );
// //     }
// //   }

// //   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
// //     shopLogoUrl,
// //     backImgUrl,
// //     adImageUrls,
// //     frontColor: req.body.frontColor,
// //     idleAdState,
// //     idleAdInterval,
// //     soundCoin,
// //     soundTicket,
// //     removeLogo,
// //     removeBackground,
// //     removeAdImagePaths,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Device theme updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // // // src/controllers/device.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import deviceService from "../services/device.service";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId)
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // // }

// // // export async function listDevicesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const devices = await deviceService.listDevices(creator);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Devices found successfully",
// // //     data: devices,
// // //     success: true,
// // //   });
// // // }

// // // export async function listUnlistedDevicesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   // Unlisted devices aren't scoped to a tenant yet - that's the whole
// // //   // point, we don't know who they belong to until someone claims them.
// // //   // Still require an authenticated request (via requireCreatorContext)
// // //   // so this endpoint isn't wide open, but we don't filter by tenantId.
// // //   requireCreatorContext(req);
// // //   const devices = await deviceService.listUnlisted();
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Unlisted devices found successfully",
// // //     data: devices,
// // //     success: true,
// // //   });
// // // }

// // // export async function createDeviceHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const device = await deviceService.createDevice(creator, req.body);
// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Device added successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - matches deviceService.updateDevice added earlier. This is the
// // // // path that actually makes the pull-based reader protocol work day to
// // // // day: change price/balanceCheckDevice/status here, and the device
// // // // picks it up on its next GET_BPARAM/DEV_INFO poll - no push step needed.
// // // export async function updateDeviceHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const device = await deviceService.updateDevice(
// // //     creator,
// // //     req.params.id,
// // //     req.body,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Device updated successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // // syncDeviceHandler removed - deviceService.syncDevice no longer exists.
// // // // That was the MQTT "push config to hardware" action; the HTTP/JSON
// // // // reader protocol is pull-based (device polls GET_BPARAM/DEV_INFO on its
// // // // own), so there's nothing left to push. See updateDeviceHandler above -
// // // // that's the new equivalent of "change something and have it take effect."

// // // src/controllers/device.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import deviceService from "../services/device.service";
// // import uploadService from "../services/upload.service";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // }

// // export async function listDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const devices = await deviceService.listDevices(creator);
// //   res.status(StatusCodes.OK).json({
// //     message: "Devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function listUnlistedDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   requireCreatorContext(req);
// //   const devices = await deviceService.listUnlisted();
// //   res.status(StatusCodes.OK).json({
// //     message: "Unlisted devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function createDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.createDevice(creator, req.body);
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Device added successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // export async function updateDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.updateDevice(
// //     creator,
// //     req.params.id,
// //     req.body,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Device updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // // NEW - multipart upload (multer) for a device's logo/background/
// // // idle-ad images. Images are pushed to Cloudinary here (via
// // // upload.service.ts's uploadImage/uploadImages, the same helper
// // // Branding.jsx's own upload flow uses) BEFORE deviceService is ever
// // // called - deviceService.updateDeviceTheme only deals in already-
// // // uploaded URLs, it never touches Cloudinary itself.
// // export async function updateDeviceThemeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const files = req.files as
// //     | {
// //         logo?: Express.Multer.File[];
// //         background?: Express.Multer.File[];
// //         ads?: Express.Multer.File[];
// //       }
// //     | undefined;

// //   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
// //     files?.logo?.[0]
// //       ? uploadService.uploadImage(
// //           files.logo[0],
// //           "device-themes",
// //           200,
// //           200,
// //           "fit",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.background?.[0]
// //       ? uploadService.uploadImage(
// //           files.background[0],
// //           "device-themes",
// //           480,
// //           800,
// //           "crop",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.ads?.length
// //       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
// //       : Promise.resolve(undefined),
// //   ]);

// //   const idleAdState =
// //     req.body.idleAdState !== undefined
// //       ? (Number(req.body.idleAdState) as 0 | 1)
// //       : undefined;
// //   const idleAdInterval =
// //     req.body.idleAdInterval !== undefined
// //       ? Number(req.body.idleAdInterval)
// //       : undefined;
// //   const soundCoin =
// //     req.body.soundCoin !== undefined
// //       ? (Number(req.body.soundCoin) as 0 | 1)
// //       : undefined;
// //   const soundTicket =
// //     req.body.soundTicket !== undefined
// //       ? (Number(req.body.soundTicket) as 0 | 1)
// //       : undefined;

// //   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
// //     throw new BadRequestError("idleAdState must be 0 or 1");
// //   }
// //   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
// //     throw new BadRequestError("soundCoin must be 0 or 1");
// //   }
// //   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
// //     throw new BadRequestError("soundTicket must be 0 or 1");
// //   }

// //   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
// //     shopLogoUrl,
// //     backImgUrl,
// //     adImageUrls,
// //     frontColor: req.body.frontColor,
// //     idleAdState,
// //     idleAdInterval,
// //     soundCoin,
// //     soundTicket,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Device theme updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // src/controllers/device.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import deviceService from "../services/device.service";
// import uploadService from "../services/upload.service";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// }

// export async function listDevicesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const devices = await deviceService.listDevices(creator);
//   res.status(StatusCodes.OK).json({
//     message: "Devices found successfully",
//     data: devices,
//     success: true,
//   });
// }

// export async function listUnlistedDevicesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   requireCreatorContext(req);
//   const devices = await deviceService.listUnlisted();
//   res.status(StatusCodes.OK).json({
//     message: "Unlisted devices found successfully",
//     data: devices,
//     success: true,
//   });
// }

// export async function createDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.createDevice(creator, req.body);
//   res.status(StatusCodes.CREATED).json({
//     message: "Device added successfully",
//     data: device,
//     success: true,
//   });
// }

// export async function updateDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.updateDevice(
//     creator,
//     req.params.id,
//     req.body,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Device updated successfully",
//     data: device,
//     success: true,
//   });
// }

// // NEW - see deleteDevice's own comment in device.service.ts for why
// // this can fail with a BadRequestError for a device that has any
// // play/ticket history (use Disable - PATCH status: "inactive" -
// // instead for those).
// export async function deleteDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await deviceService.deleteDevice(creator, req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Device deleted successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function updateDeviceThemeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const files = req.files as
//     | {
//         logo?: Express.Multer.File[];
//         background?: Express.Multer.File[];
//         ads?: Express.Multer.File[];
//       }
//     | undefined;

//   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
//     files?.logo?.[0]
//       ? uploadService.uploadImage(
//           files.logo[0],
//           "device-themes",
//           200,
//           200,
//           "fit",
//         )
//       : Promise.resolve(undefined),
//     files?.background?.[0]
//       ? uploadService.uploadImage(
//           files.background[0],
//           "device-themes",
//           480,
//           800,
//           "crop",
//         )
//       : Promise.resolve(undefined),
//     files?.ads?.length
//       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
//       : Promise.resolve(undefined),
//   ]);

//   const idleAdState =
//     req.body.idleAdState !== undefined
//       ? (Number(req.body.idleAdState) as 0 | 1)
//       : undefined;
//   const idleAdInterval =
//     req.body.idleAdInterval !== undefined
//       ? Number(req.body.idleAdInterval)
//       : undefined;
//   const soundCoin =
//     req.body.soundCoin !== undefined
//       ? (Number(req.body.soundCoin) as 0 | 1)
//       : undefined;
//   const soundTicket =
//     req.body.soundTicket !== undefined
//       ? (Number(req.body.soundTicket) as 0 | 1)
//       : undefined;

//   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
//     throw new BadRequestError("idleAdState must be 0 or 1");
//   }
//   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
//     throw new BadRequestError("soundCoin must be 0 or 1");
//   }
//   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
//     throw new BadRequestError("soundTicket must be 0 or 1");
//   }

//   const removeLogo = req.body.removeLogo === "true";
//   const removeBackground = req.body.removeBackground === "true";
//   let removeAdImagePaths: string[] | undefined;
//   if (req.body.removeAdImagePaths) {
//     try {
//       const parsed = JSON.parse(req.body.removeAdImagePaths);
//       if (!Array.isArray(parsed)) throw new Error();
//       removeAdImagePaths = parsed;
//     } catch {
//       throw new BadRequestError(
//         "removeAdImagePaths must be a JSON array of filenames",
//       );
//     }
//   }

//   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
//     shopLogoUrl,
//     backImgUrl,
//     adImageUrls,
//     frontColor: req.body.frontColor,
//     idleAdState,
//     idleAdInterval,
//     soundCoin,
//     soundTicket,
//     removeLogo,
//     removeBackground,
//     removeAdImagePaths,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Device theme updated successfully",
//     data: device,
//     success: true,
//   });
// }

// // NEW (Ver24) - ask the physical reader to restart. Pull-based: sets a flag,
// // the reader receives reboot:1 on its next GET_BPARAM poll.
// export async function rebootDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.requestReboot(
//     { ...creator, userId: req.user!.id },
//     req.params.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message:
//       "Reboot requested - the reader will restart on its next check-in (within about a minute)",
//     data: device,
//     success: true,
//   });
// }

// export async function cancelDeviceRebootHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.cancelReboot(
//     { ...creator, userId: req.user!.id },
//     req.params.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Reboot request cancelled",
//     data: device,
//     success: true,
//   });
// }

// // // src/controllers/device.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import deviceService from "../services/device.service";
// // import uploadService from "../services/upload.service";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // }

// // export async function listDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const devices = await deviceService.listDevices(creator);
// //   res.status(StatusCodes.OK).json({
// //     message: "Devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function listUnlistedDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   requireCreatorContext(req);
// //   const devices = await deviceService.listUnlisted();
// //   res.status(StatusCodes.OK).json({
// //     message: "Unlisted devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function createDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.createDevice(creator, req.body);
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Device added successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // export async function updateDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.updateDevice(
// //     creator,
// //     req.params.id,
// //     req.body,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Device updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // export async function updateDeviceThemeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const files = req.files as
// //     | {
// //         logo?: Express.Multer.File[];
// //         background?: Express.Multer.File[];
// //         ads?: Express.Multer.File[];
// //       }
// //     | undefined;

// //   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
// //     files?.logo?.[0]
// //       ? uploadService.uploadImage(
// //           files.logo[0],
// //           "device-themes",
// //           200,
// //           200,
// //           "fit",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.background?.[0]
// //       ? uploadService.uploadImage(
// //           files.background[0],
// //           "device-themes",
// //           480,
// //           800,
// //           "crop",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.ads?.length
// //       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
// //       : Promise.resolve(undefined),
// //   ]);

// //   const idleAdState =
// //     req.body.idleAdState !== undefined
// //       ? (Number(req.body.idleAdState) as 0 | 1)
// //       : undefined;
// //   const idleAdInterval =
// //     req.body.idleAdInterval !== undefined
// //       ? Number(req.body.idleAdInterval)
// //       : undefined;
// //   const soundCoin =
// //     req.body.soundCoin !== undefined
// //       ? (Number(req.body.soundCoin) as 0 | 1)
// //       : undefined;
// //   const soundTicket =
// //     req.body.soundTicket !== undefined
// //       ? (Number(req.body.soundTicket) as 0 | 1)
// //       : undefined;

// //   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
// //     throw new BadRequestError("idleAdState must be 0 or 1");
// //   }
// //   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
// //     throw new BadRequestError("soundCoin must be 0 or 1");
// //   }
// //   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
// //     throw new BadRequestError("soundTicket must be 0 or 1");
// //   }

// //   const removeLogo = req.body.removeLogo === "true";
// //   const removeBackground = req.body.removeBackground === "true";
// //   let removeAdImagePaths: string[] | undefined;
// //   if (req.body.removeAdImagePaths) {
// //     try {
// //       const parsed = JSON.parse(req.body.removeAdImagePaths);
// //       if (!Array.isArray(parsed)) throw new Error();
// //       removeAdImagePaths = parsed;
// //     } catch {
// //       throw new BadRequestError(
// //         "removeAdImagePaths must be a JSON array of filenames",
// //       );
// //     }
// //   }

// //   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
// //     shopLogoUrl,
// //     backImgUrl,
// //     adImageUrls,
// //     frontColor: req.body.frontColor,
// //     idleAdState,
// //     idleAdInterval,
// //     soundCoin,
// //     soundTicket,
// //     removeLogo,
// //     removeBackground,
// //     removeAdImagePaths,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Device theme updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // // // src/controllers/device.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import deviceService from "../services/device.service";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId)
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // // }

// // // export async function listDevicesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const devices = await deviceService.listDevices(creator);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Devices found successfully",
// // //     data: devices,
// // //     success: true,
// // //   });
// // // }

// // // export async function listUnlistedDevicesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   // Unlisted devices aren't scoped to a tenant yet - that's the whole
// // //   // point, we don't know who they belong to until someone claims them.
// // //   // Still require an authenticated request (via requireCreatorContext)
// // //   // so this endpoint isn't wide open, but we don't filter by tenantId.
// // //   requireCreatorContext(req);
// // //   const devices = await deviceService.listUnlisted();
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Unlisted devices found successfully",
// // //     data: devices,
// // //     success: true,
// // //   });
// // // }

// // // export async function createDeviceHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const device = await deviceService.createDevice(creator, req.body);
// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Device added successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - matches deviceService.updateDevice added earlier. This is the
// // // // path that actually makes the pull-based reader protocol work day to
// // // // day: change price/balanceCheckDevice/status here, and the device
// // // // picks it up on its next GET_BPARAM/DEV_INFO poll - no push step needed.
// // // export async function updateDeviceHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const device = await deviceService.updateDevice(
// // //     creator,
// // //     req.params.id,
// // //     req.body,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Device updated successfully",
// // //     data: device,
// // //     success: true,
// // //   });
// // // }

// // // // syncDeviceHandler removed - deviceService.syncDevice no longer exists.
// // // // That was the MQTT "push config to hardware" action; the HTTP/JSON
// // // // reader protocol is pull-based (device polls GET_BPARAM/DEV_INFO on its
// // // // own), so there's nothing left to push. See updateDeviceHandler above -
// // // // that's the new equivalent of "change something and have it take effect."

// // // src/controllers/device.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import deviceService from "../services/device.service";
// // import uploadService from "../services/upload.service";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // }

// // export async function listDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const devices = await deviceService.listDevices(creator);
// //   res.status(StatusCodes.OK).json({
// //     message: "Devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function listUnlistedDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   requireCreatorContext(req);
// //   const devices = await deviceService.listUnlisted();
// //   res.status(StatusCodes.OK).json({
// //     message: "Unlisted devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function createDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.createDevice(creator, req.body);
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Device added successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // export async function updateDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.updateDevice(
// //     creator,
// //     req.params.id,
// //     req.body,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Device updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // // NEW - multipart upload (multer) for a device's logo/background/
// // // idle-ad images. Images are pushed to Cloudinary here (via
// // // upload.service.ts's uploadImage/uploadImages, the same helper
// // // Branding.jsx's own upload flow uses) BEFORE deviceService is ever
// // // called - deviceService.updateDeviceTheme only deals in already-
// // // uploaded URLs, it never touches Cloudinary itself.
// // export async function updateDeviceThemeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const files = req.files as
// //     | {
// //         logo?: Express.Multer.File[];
// //         background?: Express.Multer.File[];
// //         ads?: Express.Multer.File[];
// //       }
// //     | undefined;

// //   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
// //     files?.logo?.[0]
// //       ? uploadService.uploadImage(
// //           files.logo[0],
// //           "device-themes",
// //           200,
// //           200,
// //           "fit",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.background?.[0]
// //       ? uploadService.uploadImage(
// //           files.background[0],
// //           "device-themes",
// //           480,
// //           800,
// //           "crop",
// //         )
// //       : Promise.resolve(undefined),
// //     files?.ads?.length
// //       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
// //       : Promise.resolve(undefined),
// //   ]);

// //   const idleAdState =
// //     req.body.idleAdState !== undefined
// //       ? (Number(req.body.idleAdState) as 0 | 1)
// //       : undefined;
// //   const idleAdInterval =
// //     req.body.idleAdInterval !== undefined
// //       ? Number(req.body.idleAdInterval)
// //       : undefined;
// //   const soundCoin =
// //     req.body.soundCoin !== undefined
// //       ? (Number(req.body.soundCoin) as 0 | 1)
// //       : undefined;
// //   const soundTicket =
// //     req.body.soundTicket !== undefined
// //       ? (Number(req.body.soundTicket) as 0 | 1)
// //       : undefined;

// //   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
// //     throw new BadRequestError("idleAdState must be 0 or 1");
// //   }
// //   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
// //     throw new BadRequestError("soundCoin must be 0 or 1");
// //   }
// //   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
// //     throw new BadRequestError("soundTicket must be 0 or 1");
// //   }

// //   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
// //     shopLogoUrl,
// //     backImgUrl,
// //     adImageUrls,
// //     frontColor: req.body.frontColor,
// //     idleAdState,
// //     idleAdInterval,
// //     soundCoin,
// //     soundTicket,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Device theme updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // src/controllers/device.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import deviceService from "../services/device.service";
// import uploadService from "../services/upload.service";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// }

// export async function listDevicesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const devices = await deviceService.listDevices(creator);
//   res.status(StatusCodes.OK).json({
//     message: "Devices found successfully",
//     data: devices,
//     success: true,
//   });
// }

// export async function listUnlistedDevicesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   requireCreatorContext(req);
//   const devices = await deviceService.listUnlisted();
//   res.status(StatusCodes.OK).json({
//     message: "Unlisted devices found successfully",
//     data: devices,
//     success: true,
//   });
// }

// export async function createDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.createDevice(creator, req.body);
//   res.status(StatusCodes.CREATED).json({
//     message: "Device added successfully",
//     data: device,
//     success: true,
//   });
// }

// export async function updateDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.updateDevice(
//     creator,
//     req.params.id,
//     req.body,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Device updated successfully",
//     data: device,
//     success: true,
//   });
// }

// // NEW - see deleteDevice's own comment in device.service.ts for why
// // this can fail with a BadRequestError for a device that has any
// // play/ticket history (use Disable - PATCH status: "inactive" -
// // instead for those).
// export async function deleteDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await deviceService.deleteDevice(creator, req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Device deleted successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function updateDeviceThemeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const files = req.files as
//     | {
//         logo?: Express.Multer.File[];
//         background?: Express.Multer.File[];
//         ads?: Express.Multer.File[];
//       }
//     | undefined;

//   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
//     files?.logo?.[0]
//       ? uploadService.uploadImage(
//           files.logo[0],
//           "device-themes",
//           200,
//           200,
//           "fit",
//         )
//       : Promise.resolve(undefined),
//     files?.background?.[0]
//       ? uploadService.uploadImage(
//           files.background[0],
//           "device-themes",
//           480,
//           800,
//           "crop",
//         )
//       : Promise.resolve(undefined),
//     files?.ads?.length
//       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
//       : Promise.resolve(undefined),
//   ]);

//   const idleAdState =
//     req.body.idleAdState !== undefined
//       ? (Number(req.body.idleAdState) as 0 | 1)
//       : undefined;
//   const idleAdInterval =
//     req.body.idleAdInterval !== undefined
//       ? Number(req.body.idleAdInterval)
//       : undefined;
//   const soundCoin =
//     req.body.soundCoin !== undefined
//       ? (Number(req.body.soundCoin) as 0 | 1)
//       : undefined;
//   const soundTicket =
//     req.body.soundTicket !== undefined
//       ? (Number(req.body.soundTicket) as 0 | 1)
//       : undefined;

//   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
//     throw new BadRequestError("idleAdState must be 0 or 1");
//   }
//   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
//     throw new BadRequestError("soundCoin must be 0 or 1");
//   }
//   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
//     throw new BadRequestError("soundTicket must be 0 or 1");
//   }

//   const removeLogo = req.body.removeLogo === "true";
//   const removeBackground = req.body.removeBackground === "true";
//   let removeAdImagePaths: string[] | undefined;
//   if (req.body.removeAdImagePaths) {
//     try {
//       const parsed = JSON.parse(req.body.removeAdImagePaths);
//       if (!Array.isArray(parsed)) throw new Error();
//       removeAdImagePaths = parsed;
//     } catch {
//       throw new BadRequestError(
//         "removeAdImagePaths must be a JSON array of filenames",
//       );
//     }
//   }

//   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
//     shopLogoUrl,
//     backImgUrl,
//     adImageUrls,
//     frontColor: req.body.frontColor,
//     idleAdState,
//     idleAdInterval,
//     soundCoin,
//     soundTicket,
//     removeLogo,
//     removeBackground,
//     removeAdImagePaths,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Device theme updated successfully",
//     data: device,
//     success: true,
//   });
// }

// // src/controllers/device.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import deviceService from "../services/device.service";
// import uploadService from "../services/upload.service";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// }

// export async function listDevicesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const devices = await deviceService.listDevices(creator);
//   res.status(StatusCodes.OK).json({
//     message: "Devices found successfully",
//     data: devices,
//     success: true,
//   });
// }

// export async function listUnlistedDevicesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   requireCreatorContext(req);
//   const devices = await deviceService.listUnlisted();
//   res.status(StatusCodes.OK).json({
//     message: "Unlisted devices found successfully",
//     data: devices,
//     success: true,
//   });
// }

// export async function createDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.createDevice(creator, req.body);
//   res.status(StatusCodes.CREATED).json({
//     message: "Device added successfully",
//     data: device,
//     success: true,
//   });
// }

// export async function updateDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.updateDevice(
//     creator,
//     req.params.id,
//     req.body,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Device updated successfully",
//     data: device,
//     success: true,
//   });
// }

// export async function updateDeviceThemeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const files = req.files as
//     | {
//         logo?: Express.Multer.File[];
//         background?: Express.Multer.File[];
//         ads?: Express.Multer.File[];
//       }
//     | undefined;

//   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
//     files?.logo?.[0]
//       ? uploadService.uploadImage(
//           files.logo[0],
//           "device-themes",
//           200,
//           200,
//           "fit",
//         )
//       : Promise.resolve(undefined),
//     files?.background?.[0]
//       ? uploadService.uploadImage(
//           files.background[0],
//           "device-themes",
//           480,
//           800,
//           "crop",
//         )
//       : Promise.resolve(undefined),
//     files?.ads?.length
//       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
//       : Promise.resolve(undefined),
//   ]);

//   const idleAdState =
//     req.body.idleAdState !== undefined
//       ? (Number(req.body.idleAdState) as 0 | 1)
//       : undefined;
//   const idleAdInterval =
//     req.body.idleAdInterval !== undefined
//       ? Number(req.body.idleAdInterval)
//       : undefined;
//   const soundCoin =
//     req.body.soundCoin !== undefined
//       ? (Number(req.body.soundCoin) as 0 | 1)
//       : undefined;
//   const soundTicket =
//     req.body.soundTicket !== undefined
//       ? (Number(req.body.soundTicket) as 0 | 1)
//       : undefined;

//   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
//     throw new BadRequestError("idleAdState must be 0 or 1");
//   }
//   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
//     throw new BadRequestError("soundCoin must be 0 or 1");
//   }
//   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
//     throw new BadRequestError("soundTicket must be 0 or 1");
//   }

//   const removeLogo = req.body.removeLogo === "true";
//   const removeBackground = req.body.removeBackground === "true";
//   let removeAdImagePaths: string[] | undefined;
//   if (req.body.removeAdImagePaths) {
//     try {
//       const parsed = JSON.parse(req.body.removeAdImagePaths);
//       if (!Array.isArray(parsed)) throw new Error();
//       removeAdImagePaths = parsed;
//     } catch {
//       throw new BadRequestError(
//         "removeAdImagePaths must be a JSON array of filenames",
//       );
//     }
//   }

//   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
//     shopLogoUrl,
//     backImgUrl,
//     adImageUrls,
//     frontColor: req.body.frontColor,
//     idleAdState,
//     idleAdInterval,
//     soundCoin,
//     soundTicket,
//     removeLogo,
//     removeBackground,
//     removeAdImagePaths,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Device theme updated successfully",
//     data: device,
//     success: true,
//   });
// }

// // // src/controllers/device.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import deviceService from "../services/device.service";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// // }

// // export async function listDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const devices = await deviceService.listDevices(creator);
// //   res.status(StatusCodes.OK).json({
// //     message: "Devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function listUnlistedDevicesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   // Unlisted devices aren't scoped to a tenant yet - that's the whole
// //   // point, we don't know who they belong to until someone claims them.
// //   // Still require an authenticated request (via requireCreatorContext)
// //   // so this endpoint isn't wide open, but we don't filter by tenantId.
// //   requireCreatorContext(req);
// //   const devices = await deviceService.listUnlisted();
// //   res.status(StatusCodes.OK).json({
// //     message: "Unlisted devices found successfully",
// //     data: devices,
// //     success: true,
// //   });
// // }

// // export async function createDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.createDevice(creator, req.body);
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Device added successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // // NEW - matches deviceService.updateDevice added earlier. This is the
// // // path that actually makes the pull-based reader protocol work day to
// // // day: change price/balanceCheckDevice/status here, and the device
// // // picks it up on its next GET_BPARAM/DEV_INFO poll - no push step needed.
// // export async function updateDeviceHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const device = await deviceService.updateDevice(
// //     creator,
// //     req.params.id,
// //     req.body,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Device updated successfully",
// //     data: device,
// //     success: true,
// //   });
// // }

// // // syncDeviceHandler removed - deviceService.syncDevice no longer exists.
// // // That was the MQTT "push config to hardware" action; the HTTP/JSON
// // // reader protocol is pull-based (device polls GET_BPARAM/DEV_INFO on its
// // // own), so there's nothing left to push. See updateDeviceHandler above -
// // // that's the new equivalent of "change something and have it take effect."

// // src/controllers/device.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import deviceService from "../services/device.service";
// import uploadService from "../services/upload.service";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
// }

// export async function listDevicesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const devices = await deviceService.listDevices(creator);
//   res.status(StatusCodes.OK).json({
//     message: "Devices found successfully",
//     data: devices,
//     success: true,
//   });
// }

// export async function listUnlistedDevicesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   requireCreatorContext(req);
//   const devices = await deviceService.listUnlisted();
//   res.status(StatusCodes.OK).json({
//     message: "Unlisted devices found successfully",
//     data: devices,
//     success: true,
//   });
// }

// export async function createDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.createDevice(creator, req.body);
//   res.status(StatusCodes.CREATED).json({
//     message: "Device added successfully",
//     data: device,
//     success: true,
//   });
// }

// export async function updateDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const device = await deviceService.updateDevice(
//     creator,
//     req.params.id,
//     req.body,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Device updated successfully",
//     data: device,
//     success: true,
//   });
// }

// // NEW - multipart upload (multer) for a device's logo/background/
// // idle-ad images. Images are pushed to Cloudinary here (via
// // upload.service.ts's uploadImage/uploadImages, the same helper
// // Branding.jsx's own upload flow uses) BEFORE deviceService is ever
// // called - deviceService.updateDeviceTheme only deals in already-
// // uploaded URLs, it never touches Cloudinary itself.
// export async function updateDeviceThemeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const files = req.files as
//     | {
//         logo?: Express.Multer.File[];
//         background?: Express.Multer.File[];
//         ads?: Express.Multer.File[];
//       }
//     | undefined;

//   const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
//     files?.logo?.[0]
//       ? uploadService.uploadImage(
//           files.logo[0],
//           "device-themes",
//           200,
//           200,
//           "fit",
//         )
//       : Promise.resolve(undefined),
//     files?.background?.[0]
//       ? uploadService.uploadImage(
//           files.background[0],
//           "device-themes",
//           480,
//           800,
//           "crop",
//         )
//       : Promise.resolve(undefined),
//     files?.ads?.length
//       ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
//       : Promise.resolve(undefined),
//   ]);

//   const idleAdState =
//     req.body.idleAdState !== undefined
//       ? (Number(req.body.idleAdState) as 0 | 1)
//       : undefined;
//   const idleAdInterval =
//     req.body.idleAdInterval !== undefined
//       ? Number(req.body.idleAdInterval)
//       : undefined;
//   const soundCoin =
//     req.body.soundCoin !== undefined
//       ? (Number(req.body.soundCoin) as 0 | 1)
//       : undefined;
//   const soundTicket =
//     req.body.soundTicket !== undefined
//       ? (Number(req.body.soundTicket) as 0 | 1)
//       : undefined;

//   if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
//     throw new BadRequestError("idleAdState must be 0 or 1");
//   }
//   if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
//     throw new BadRequestError("soundCoin must be 0 or 1");
//   }
//   if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
//     throw new BadRequestError("soundTicket must be 0 or 1");
//   }

//   const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
//     shopLogoUrl,
//     backImgUrl,
//     adImageUrls,
//     frontColor: req.body.frontColor,
//     idleAdState,
//     idleAdInterval,
//     soundCoin,
//     soundTicket,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Device theme updated successfully",
//     data: device,
//     success: true,
//   });
// }

// src/controllers/device.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import deviceService from "../services/device.service";
import uploadService from "../services/upload.service";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
}

export async function listDevicesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const devices = await deviceService.listDevices(creator);
  res.status(StatusCodes.OK).json({
    message: "Devices found successfully",
    data: devices,
    success: true,
  });
}

export async function listUnlistedDevicesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  requireCreatorContext(req);
  const devices = await deviceService.listUnlisted();
  res.status(StatusCodes.OK).json({
    message: "Unlisted devices found successfully",
    data: devices,
    success: true,
  });
}

export async function createDeviceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const device = await deviceService.createDevice(creator, req.body);
  res.status(StatusCodes.CREATED).json({
    message: "Device added successfully",
    data: device,
    success: true,
  });
}

export async function updateDeviceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const device = await deviceService.updateDevice(
    creator,
    req.params.id,
    req.body,
  );
  res.status(StatusCodes.OK).json({
    message: "Device updated successfully",
    data: device,
    success: true,
  });
}

// NEW - see deleteDevice's own comment in device.service.ts for why
// this can fail with a BadRequestError for a device that has any
// play/ticket history (use Disable - PATCH status: "inactive" -
// instead for those).
export async function deleteDeviceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await deviceService.deleteDevice(creator, req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Device deleted successfully",
    data: result,
    success: true,
  });
}

export async function updateDeviceThemeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const files = req.files as
    | {
        logo?: Express.Multer.File[];
        background?: Express.Multer.File[];
        ads?: Express.Multer.File[];
      }
    | undefined;

  const [shopLogoUrl, backImgUrl, adImageUrls] = await Promise.all([
    files?.logo?.[0]
      ? uploadService.uploadImage(
          files.logo[0],
          "device-themes",
          200,
          200,
          "fit",
        )
      : Promise.resolve(undefined),
    files?.background?.[0]
      ? uploadService.uploadImage(
          files.background[0],
          "device-themes",
          480,
          800,
          "crop",
        )
      : Promise.resolve(undefined),
    files?.ads?.length
      ? uploadService.uploadImages(files.ads, "device-themes", 480, 800, "crop")
      : Promise.resolve(undefined),
  ]);

  const idleAdState =
    req.body.idleAdState !== undefined
      ? (Number(req.body.idleAdState) as 0 | 1)
      : undefined;
  const idleAdInterval =
    req.body.idleAdInterval !== undefined
      ? Number(req.body.idleAdInterval)
      : undefined;
  const soundCoin =
    req.body.soundCoin !== undefined
      ? (Number(req.body.soundCoin) as 0 | 1)
      : undefined;
  const soundTicket =
    req.body.soundTicket !== undefined
      ? (Number(req.body.soundTicket) as 0 | 1)
      : undefined;

  if (idleAdState !== undefined && ![0, 1].includes(idleAdState)) {
    throw new BadRequestError("idleAdState must be 0 or 1");
  }
  if (soundCoin !== undefined && ![0, 1].includes(soundCoin)) {
    throw new BadRequestError("soundCoin must be 0 or 1");
  }
  if (soundTicket !== undefined && ![0, 1].includes(soundTicket)) {
    throw new BadRequestError("soundTicket must be 0 or 1");
  }

  const removeLogo = req.body.removeLogo === "true";
  const removeBackground = req.body.removeBackground === "true";
  let removeAdImagePaths: string[] | undefined;
  if (req.body.removeAdImagePaths) {
    try {
      const parsed = JSON.parse(req.body.removeAdImagePaths);
      if (!Array.isArray(parsed)) throw new Error();
      removeAdImagePaths = parsed;
    } catch {
      throw new BadRequestError(
        "removeAdImagePaths must be a JSON array of filenames",
      );
    }
  }

  const device = await deviceService.updateDeviceTheme(creator, req.params.id, {
    shopLogoUrl,
    backImgUrl,
    adImageUrls,
    frontColor: req.body.frontColor,
    idleAdState,
    idleAdInterval,
    soundCoin,
    soundTicket,
    removeLogo,
    removeBackground,
    removeAdImagePaths,
  });

  res.status(StatusCodes.OK).json({
    message: "Device theme updated successfully",
    data: device,
    success: true,
  });
}

// NEW (Ver24) - ask the physical reader to restart. Pull-based: sets a flag,
// the reader receives reboot:1 on its next GET_BPARAM poll.
export async function rebootDeviceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const device = await deviceService.requestReboot(
    { ...creator, userId: req.user!.id },
    req.params.id,
  );
  res.status(StatusCodes.OK).json({
    message:
      "Reboot requested - the reader will restart on its next check-in (within about a minute)",
    data: device,
    success: true,
  });
}

export async function cancelDeviceRebootHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const device = await deviceService.cancelReboot(
    { ...creator, userId: req.user!.id },
    req.params.id,
  );
  res.status(StatusCodes.OK).json({
    message: "Reboot request cancelled",
    data: device,
    success: true,
  });
}

// NEW - branch VIP discount % (Floor & Devices)
export async function setVipDiscountHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await deviceService.setVipDiscount(
    { ...creator, userId: req.user!.id },
    req.body,
  );
  res.status(StatusCodes.OK).json({
    message:
      result.percent != null
        ? `VIP discount saved: ${result.percent}%`
        : "VIP discount switched off",
    data: result,
    success: true,
  });
}

export async function applyVipDiscountHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await deviceService.applyVipDiscount(
    { ...creator, userId: req.user!.id },
    req.body,
  );
  res.status(StatusCodes.OK).json({
    message: result.dryRun
      ? "VIP price preview"
      : `VIP prices updated on ${result.applied} device(s)`,
    data: result,
    success: true,
  });
}
