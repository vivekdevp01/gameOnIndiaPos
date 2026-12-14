// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import locationService from "../services/location.service";
// // // import {
// // //   CreateLocationDTO,
// // //   UpdateLocationDTO,
// // //   UpdateVipThresholdDTO,
// // // } from "../dto/location.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // tenantId always comes from the authenticated request context, never
// // // // from req.body/req.params/req.query - otherwise a client could pass a
// // // // different tenantId and read or write another tenant's data.
// // // // This throws until the JWT auth middleware is wired in and populates
// // // // req.user on every request.
// // // function requireTenantId(req: Request): string {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId) {
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   }
// // //   return tenantId;
// // // }

// // // // NEW - only updateVipThresholdHandler needs role/locationIds (to
// // // // enforce "your own branch only" for a store manager); everything else
// // // // on this controller only ever needed tenantId.
// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   const userId = req.user?.id;
// // //   const role = req.user?.role;
// // //   if (!tenantId || !userId || !role) {
// // //     throw new UnauthorizedError("No user context on this request");
// // //   }
// // //   return {
// // //     tenantId,
// // //     userId,
// // //     role,
// // //     locationIds: req.user?.locationIds ?? [],
// // //   };
// // // }

// // // export async function createLocationHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const location = await locationService.createLocation(
// // //     tenantId,
// // //     req.body as CreateLocationDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Location created successfully",
// // //     data: location,
// // //     success: true,
// // //   });
// // // }

// // // export async function getLocationByIdHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const location = await locationService.getLocationById(
// // //     tenantId,
// // //     req.params.id,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Location found successfully",
// // //     data: location,
// // //     success: true,
// // //   });
// // // }

// // // export async function listLocationsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const locations = await locationService.listLocations(tenantId);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Locations found successfully",
// // //     data: locations,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateLocationHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const location = await locationService.updateLocation(
// // //     tenantId,
// // //     req.params.id,
// // //     req.body as UpdateLocationDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Location updated successfully",
// // //     data: location,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - the narrow, store-manager-reachable counterpart to
// // // // updateLocationHandler above (which stays tenant_super_admin-only).
// // // export async function updateVipThresholdHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const { vipThreshold } = req.body as UpdateVipThresholdDTO;
// // //   const location = await locationService.updateVipThreshold(
// // //     creator.tenantId,
// // //     req.params.id,
// // //     creator.role,
// // //     creator.locationIds,
// // //     vipThreshold,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "VIP threshold updated successfully",
// // //     data: location,
// // //     success: true,
// // //   });
// // // }

// // // export async function deactivateLocationHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const location = await locationService.deactivateLocation(
// // //     tenantId,
// // //     req.params.id,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Location deactivated successfully",
// // //     data: location,
// // //     success: true,
// // //   });
// // // }

// // // export async function activateLocationHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const location = await locationService.activateLocation(
// // //     tenantId,
// // //     req.params.id,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Location activated successfully",
// // //     data: location,
// // //     success: true,
// // //   });
// // // }

// // // export async function deleteLocationHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   await locationService.deleteLocation(tenantId, req.params.id);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Location deleted successfully",
// // //     data: null,
// // //     success: true,
// // //   });
// // // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import locationService from "../services/location.service";
// // import {
// //   CreateLocationDTO,
// //   UpdateLocationDTO,
// //   UpdateVipThresholdDTO,
// // } from "../dto/location.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // // tenantId always comes from the authenticated request context, never
// // // from req.body/req.params/req.query - otherwise a client could pass a
// // // different tenantId and read or write another tenant's data.
// // // This throws until the JWT auth middleware is wired in and populates
// // // req.user on every request.
// // function requireTenantId(req: Request): string {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return tenantId;
// // }

// // // NEW - only updateVipThresholdHandler needs role/locationIds (to
// // // enforce "your own branch only" for a store manager); everything else
// // // on this controller only ever needed tenantId.
// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   const userId = req.user?.id;
// //   const role = req.user?.role;
// //   if (!tenantId || !userId || !role) {
// //     throw new UnauthorizedError("No user context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId,
// //     role,
// //     locationIds: req.user?.locationIds ?? [],
// //   };
// // }

// // export async function createLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.createLocation(
// //     tenantId,
// //     req.body as CreateLocationDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Location created successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function getLocationByIdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.getLocationById(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location found successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function listLocationsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const locations = await locationService.listLocations(tenantId);

// //   res.status(StatusCodes.OK).json({
// //     message: "Locations found successfully",
// //     data: locations,
// //     success: true,
// //   });
// // }

// // export async function updateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.updateLocation(
// //     tenantId,
// //     req.params.id,
// //     req.body as UpdateLocationDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location updated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // // NEW - the narrow, store-manager-reachable counterpart to
// // // updateLocationHandler above (which stays tenant_super_admin-only).
// // export async function updateVipThresholdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { vipThreshold } = req.body as UpdateVipThresholdDTO;
// //   const location = await locationService.updateVipThreshold(
// //     creator.tenantId,
// //     req.params.id,
// //     creator.role,
// //     creator.locationIds,
// //     vipThreshold,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "VIP threshold updated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // // NEW - superadmin only (route + service). Body: { showInCustomerApp: boolean }
// // export async function setLocationCustomerVisibilityHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { showInCustomerApp } = req.body as { showInCustomerApp: boolean };
// //   const location = await locationService.setCustomerVisibility(
// //     { tenantId: creator.tenantId, userId: creator.userId, role: creator.role },
// //     req.params.id,
// //     showInCustomerApp,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: showInCustomerApp
// //       ? "Branch is now visible in the customer app"
// //       : "Branch is now hidden from the customer app",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function deactivateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.deactivateLocation(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location deactivated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function activateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.activateLocation(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location activated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function deleteLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   await locationService.deleteLocation(tenantId, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "Location deleted successfully",
// //     data: null,
// //     success: true,
// //   });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import locationService from "../services/location.service";
// // import {
// //   CreateLocationDTO,
// //   UpdateLocationDTO,
// //   UpdateVipThresholdDTO,
// // } from "../dto/location.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // // tenantId always comes from the authenticated request context, never
// // // from req.body/req.params/req.query - otherwise a client could pass a
// // // different tenantId and read or write another tenant's data.
// // // This throws until the JWT auth middleware is wired in and populates
// // // req.user on every request.
// // function requireTenantId(req: Request): string {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return tenantId;
// // }

// // // NEW - only updateVipThresholdHandler needs role/locationIds (to
// // // enforce "your own branch only" for a store manager); everything else
// // // on this controller only ever needed tenantId.
// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   const userId = req.user?.id;
// //   const role = req.user?.role;
// //   if (!tenantId || !userId || !role) {
// //     throw new UnauthorizedError("No user context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId,
// //     role,
// //     locationIds: req.user?.locationIds ?? [],
// //   };
// // }

// // export async function createLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.createLocation(
// //     tenantId,
// //     req.body as CreateLocationDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Location created successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function getLocationByIdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.getLocationById(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location found successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function listLocationsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const locations = await locationService.listLocations(tenantId);

// //   res.status(StatusCodes.OK).json({
// //     message: "Locations found successfully",
// //     data: locations,
// //     success: true,
// //   });
// // }

// // export async function updateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.updateLocation(
// //     tenantId,
// //     req.params.id,
// //     req.body as UpdateLocationDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location updated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // // NEW - the narrow, store-manager-reachable counterpart to
// // // updateLocationHandler above (which stays tenant_super_admin-only).
// // export async function updateVipThresholdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { vipThreshold } = req.body as UpdateVipThresholdDTO;
// //   const location = await locationService.updateVipThreshold(
// //     creator.tenantId,
// //     req.params.id,
// //     creator.role,
// //     creator.locationIds,
// //     vipThreshold,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "VIP threshold updated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function deactivateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.deactivateLocation(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location deactivated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function activateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.activateLocation(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location activated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function deleteLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   await locationService.deleteLocation(tenantId, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "Location deleted successfully",
// //     data: null,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import locationService from "../services/location.service";
// import {
//   CreateLocationDTO,
//   UpdateLocationDTO,
//   UpdateVipThresholdDTO,
//   UpdateThemeColorDTO,
// } from "../dto/location.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// // tenantId always comes from the authenticated request context, never
// // from req.body/req.params/req.query - otherwise a client could pass a
// // different tenantId and read or write another tenant's data.
// // This throws until the JWT auth middleware is wired in and populates
// // req.user on every request.
// function requireTenantId(req: Request): string {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return tenantId;
// }

// // NEW - only updateVipThresholdHandler needs role/locationIds (to
// // enforce "your own branch only" for a store manager); everything else
// // on this controller only ever needed tenantId.
// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   const userId = req.user?.id;
//   const role = req.user?.role;
//   if (!tenantId || !userId || !role) {
//     throw new UnauthorizedError("No user context on this request");
//   }
//   return {
//     tenantId,
//     userId,
//     role,
//     locationIds: req.user?.locationIds ?? [],
//   };
// }

// export async function createLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.createLocation(
//     tenantId,
//     req.body as CreateLocationDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Location created successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function getLocationByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.getLocationById(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location found successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function listLocationsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const locations = await locationService.listLocations(tenantId);

//   res.status(StatusCodes.OK).json({
//     message: "Locations found successfully",
//     data: locations,
//     success: true,
//   });
// }

// export async function updateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.updateLocation(
//     tenantId,
//     req.params.id,
//     req.body as UpdateLocationDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location updated successfully",
//     data: location,
//     success: true,
//   });
// }

// // NEW - the narrow, store-manager-reachable counterpart to
// // updateLocationHandler above (which stays tenant_super_admin-only).
// export async function updateVipThresholdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { vipThreshold } = req.body as UpdateVipThresholdDTO;
//   const location = await locationService.updateVipThreshold(
//     creator.tenantId,
//     req.params.id,
//     creator.role,
//     creator.locationIds,
//     vipThreshold,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "VIP threshold updated successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function updateThemeColorHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { themeColor } = req.body as UpdateThemeColorDTO;
//   const location = await locationService.updateThemeColor(
//     {
//       tenantId: creator.tenantId,
//       userId: creator.userId,
//       role: creator.role,
//       locationIds: creator.locationIds,
//     },
//     req.params.id,
//     themeColor,
//   );

//   res.status(StatusCodes.OK).json({
//     message: themeColor
//       ? "Branch colour updated successfully"
//       : "Branch colour reset to the business colour",
//     data: location,
//     success: true,
//   });
// }

// // NEW - superadmin only (route + service). Body: { showInCustomerApp: boolean }
// export async function setLocationCustomerVisibilityHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { showInCustomerApp } = req.body as { showInCustomerApp: boolean };
//   const location = await locationService.setCustomerVisibility(
//     { tenantId: creator.tenantId, userId: creator.userId, role: creator.role },
//     req.params.id,
//     showInCustomerApp,
//   );
//   res.status(StatusCodes.OK).json({
//     message: showInCustomerApp
//       ? "Branch is now visible in the customer app"
//       : "Branch is now hidden from the customer app",
//     data: location,
//     success: true,
//   });
// }

// export async function deactivateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.deactivateLocation(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location deactivated successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function activateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.activateLocation(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location activated successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function deleteLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   await locationService.deleteLocation(tenantId, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Location deleted successfully",
//     data: null,
//     success: true,
//   });
// }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import locationService from "../services/location.service";
// // import {
// //   CreateLocationDTO,
// //   UpdateLocationDTO,
// //   UpdateVipThresholdDTO,
// // } from "../dto/location.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // // tenantId always comes from the authenticated request context, never
// // // from req.body/req.params/req.query - otherwise a client could pass a
// // // different tenantId and read or write another tenant's data.
// // // This throws until the JWT auth middleware is wired in and populates
// // // req.user on every request.
// // function requireTenantId(req: Request): string {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return tenantId;
// // }

// // // NEW - only updateVipThresholdHandler needs role/locationIds (to
// // // enforce "your own branch only" for a store manager); everything else
// // // on this controller only ever needed tenantId.
// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   const userId = req.user?.id;
// //   const role = req.user?.role;
// //   if (!tenantId || !userId || !role) {
// //     throw new UnauthorizedError("No user context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId,
// //     role,
// //     locationIds: req.user?.locationIds ?? [],
// //   };
// // }

// // export async function createLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.createLocation(
// //     tenantId,
// //     req.body as CreateLocationDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Location created successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function getLocationByIdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.getLocationById(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location found successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function listLocationsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const locations = await locationService.listLocations(tenantId);

// //   res.status(StatusCodes.OK).json({
// //     message: "Locations found successfully",
// //     data: locations,
// //     success: true,
// //   });
// // }

// // export async function updateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.updateLocation(
// //     tenantId,
// //     req.params.id,
// //     req.body as UpdateLocationDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location updated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // // NEW - the narrow, store-manager-reachable counterpart to
// // // updateLocationHandler above (which stays tenant_super_admin-only).
// // export async function updateVipThresholdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { vipThreshold } = req.body as UpdateVipThresholdDTO;
// //   const location = await locationService.updateVipThreshold(
// //     creator.tenantId,
// //     req.params.id,
// //     creator.role,
// //     creator.locationIds,
// //     vipThreshold,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "VIP threshold updated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function deactivateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.deactivateLocation(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location deactivated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function activateLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const location = await locationService.activateLocation(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Location activated successfully",
// //     data: location,
// //     success: true,
// //   });
// // }

// // export async function deleteLocationHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   await locationService.deleteLocation(tenantId, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "Location deleted successfully",
// //     data: null,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import locationService from "../services/location.service";
// import {
//   CreateLocationDTO,
//   UpdateLocationDTO,
//   UpdateVipThresholdDTO,
// } from "../dto/location.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// // tenantId always comes from the authenticated request context, never
// // from req.body/req.params/req.query - otherwise a client could pass a
// // different tenantId and read or write another tenant's data.
// // This throws until the JWT auth middleware is wired in and populates
// // req.user on every request.
// function requireTenantId(req: Request): string {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return tenantId;
// }

// // NEW - only updateVipThresholdHandler needs role/locationIds (to
// // enforce "your own branch only" for a store manager); everything else
// // on this controller only ever needed tenantId.
// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   const userId = req.user?.id;
//   const role = req.user?.role;
//   if (!tenantId || !userId || !role) {
//     throw new UnauthorizedError("No user context on this request");
//   }
//   return {
//     tenantId,
//     userId,
//     role,
//     locationIds: req.user?.locationIds ?? [],
//   };
// }

// export async function createLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.createLocation(
//     tenantId,
//     req.body as CreateLocationDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Location created successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function getLocationByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.getLocationById(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location found successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function listLocationsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const locations = await locationService.listLocations(tenantId);

//   res.status(StatusCodes.OK).json({
//     message: "Locations found successfully",
//     data: locations,
//     success: true,
//   });
// }

// export async function updateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.updateLocation(
//     tenantId,
//     req.params.id,
//     req.body as UpdateLocationDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location updated successfully",
//     data: location,
//     success: true,
//   });
// }

// // NEW - the narrow, store-manager-reachable counterpart to
// // updateLocationHandler above (which stays tenant_super_admin-only).
// export async function updateVipThresholdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { vipThreshold } = req.body as UpdateVipThresholdDTO;
//   const location = await locationService.updateVipThreshold(
//     creator.tenantId,
//     req.params.id,
//     creator.role,
//     creator.locationIds,
//     vipThreshold,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "VIP threshold updated successfully",
//     data: location,
//     success: true,
//   });
// }

// // NEW - superadmin only (route + service). Body: { showInCustomerApp: boolean }
// export async function setLocationCustomerVisibilityHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { showInCustomerApp } = req.body as { showInCustomerApp: boolean };
//   const location = await locationService.setCustomerVisibility(
//     { tenantId: creator.tenantId, userId: creator.userId, role: creator.role },
//     req.params.id,
//     showInCustomerApp,
//   );
//   res.status(StatusCodes.OK).json({
//     message: showInCustomerApp
//       ? "Branch is now visible in the customer app"
//       : "Branch is now hidden from the customer app",
//     data: location,
//     success: true,
//   });
// }

// export async function deactivateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.deactivateLocation(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location deactivated successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function activateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.activateLocation(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location activated successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function deleteLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   await locationService.deleteLocation(tenantId, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Location deleted successfully",
//     data: null,
//     success: true,
//   });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import locationService from "../services/location.service";
// import {
//   CreateLocationDTO,
//   UpdateLocationDTO,
//   UpdateVipThresholdDTO,
// } from "../dto/location.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// // tenantId always comes from the authenticated request context, never
// // from req.body/req.params/req.query - otherwise a client could pass a
// // different tenantId and read or write another tenant's data.
// // This throws until the JWT auth middleware is wired in and populates
// // req.user on every request.
// function requireTenantId(req: Request): string {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return tenantId;
// }

// // NEW - only updateVipThresholdHandler needs role/locationIds (to
// // enforce "your own branch only" for a store manager); everything else
// // on this controller only ever needed tenantId.
// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   const userId = req.user?.id;
//   const role = req.user?.role;
//   if (!tenantId || !userId || !role) {
//     throw new UnauthorizedError("No user context on this request");
//   }
//   return {
//     tenantId,
//     userId,
//     role,
//     locationIds: req.user?.locationIds ?? [],
//   };
// }

// export async function createLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.createLocation(
//     tenantId,
//     req.body as CreateLocationDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Location created successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function getLocationByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.getLocationById(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location found successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function listLocationsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const locations = await locationService.listLocations(tenantId);

//   res.status(StatusCodes.OK).json({
//     message: "Locations found successfully",
//     data: locations,
//     success: true,
//   });
// }

// export async function updateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.updateLocation(
//     tenantId,
//     req.params.id,
//     req.body as UpdateLocationDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location updated successfully",
//     data: location,
//     success: true,
//   });
// }

// // NEW - the narrow, store-manager-reachable counterpart to
// // updateLocationHandler above (which stays tenant_super_admin-only).
// export async function updateVipThresholdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { vipThreshold } = req.body as UpdateVipThresholdDTO;
//   const location = await locationService.updateVipThreshold(
//     creator.tenantId,
//     req.params.id,
//     creator.role,
//     creator.locationIds,
//     vipThreshold,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "VIP threshold updated successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function deactivateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.deactivateLocation(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location deactivated successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function activateLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const location = await locationService.activateLocation(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Location activated successfully",
//     data: location,
//     success: true,
//   });
// }

// export async function deleteLocationHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   await locationService.deleteLocation(tenantId, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Location deleted successfully",
//     data: null,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import locationService from "../services/location.service";
import {
  CreateLocationDTO,
  UpdateLocationDTO,
  UpdateVipThresholdDTO,
  UpdateThemeColorDTO,
} from "../dto/location.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

// tenantId always comes from the authenticated request context, never
// from req.body/req.params/req.query - otherwise a client could pass a
// different tenantId and read or write another tenant's data.
// This throws until the JWT auth middleware is wired in and populates
// req.user on every request.
function requireTenantId(req: Request): string {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return tenantId;
}

// NEW - only updateVipThresholdHandler needs role/locationIds (to
// enforce "your own branch only" for a store manager); everything else
// on this controller only ever needed tenantId.
function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  const userId = req.user?.id;
  const role = req.user?.role;
  if (!tenantId || !userId || !role) {
    throw new UnauthorizedError("No user context on this request");
  }
  return {
    tenantId,
    userId,
    role,
    locationIds: req.user?.locationIds ?? [],
  };
}

export async function createLocationHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const location = await locationService.createLocation(
    tenantId,
    req.body as CreateLocationDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Location created successfully",
    data: location,
    success: true,
  });
}

export async function getLocationByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const location = await locationService.getLocationById(
    tenantId,
    req.params.id,
  );

  res.status(StatusCodes.OK).json({
    message: "Location found successfully",
    data: location,
    success: true,
  });
}

export async function listLocationsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const locations = await locationService.listLocations(tenantId);

  res.status(StatusCodes.OK).json({
    message: "Locations found successfully",
    data: locations,
    success: true,
  });
}

export async function updateLocationHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const location = await locationService.updateLocation(
    tenantId,
    req.params.id,
    req.body as UpdateLocationDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Location updated successfully",
    data: location,
    success: true,
  });
}

// NEW - the narrow, store-manager-reachable counterpart to
// updateLocationHandler above (which stays tenant_super_admin-only).
export async function updateVipThresholdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { vipThreshold } = req.body as UpdateVipThresholdDTO;
  const location = await locationService.updateVipThreshold(
    creator.tenantId,
    req.params.id,
    creator.role,
    creator.locationIds,
    vipThreshold,
  );

  res.status(StatusCodes.OK).json({
    message: "VIP threshold updated successfully",
    data: location,
    success: true,
  });
}

export async function updateThemeColorHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { themeColor } = req.body as UpdateThemeColorDTO;
  const location = await locationService.updateThemeColor(
    {
      tenantId: creator.tenantId,
      userId: creator.userId,
      role: creator.role,
      locationIds: creator.locationIds,
    },
    req.params.id,
    themeColor,
  );

  res.status(StatusCodes.OK).json({
    message: themeColor
      ? "Branch colour updated successfully"
      : "Branch colour reset to the business colour",
    data: location,
    success: true,
  });
}

// NEW - superadmin only (route + service). Body: { showInCustomerApp: boolean }
export async function setLocationCustomerVisibilityHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { showInCustomerApp } = req.body as { showInCustomerApp: boolean };
  const location = await locationService.setCustomerVisibility(
    { tenantId: creator.tenantId, userId: creator.userId, role: creator.role },
    req.params.id,
    showInCustomerApp,
  );
  res.status(StatusCodes.OK).json({
    message: showInCustomerApp
      ? "Branch is now visible in the customer app"
      : "Branch is now hidden from the customer app",
    data: location,
    success: true,
  });
}

// NEW - superadmin only (route + service). Body: { customersPrivate: boolean }
import quickSaleService from "../services/quickSale.service";

export async function setLocationCustomersPrivateHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { customersPrivate } = req.body as { customersPrivate: boolean };
  const location = await locationService.setCustomersPrivate(
    { tenantId: creator.tenantId, userId: creator.userId, role: creator.role },
    req.params.id,
    customersPrivate,
  );
  // Tell the super admin exactly which customer was created for this branch.
  let walkIn: {
    customerId: string;
    name: string;
    rfidUid: string;
    created: boolean;
  } | null = null;
  if (customersPrivate) {
    try {
      const acc = await quickSaleService.ensureAccountInternal(
        {
          tenantId: creator.tenantId,
          userId: creator.userId,
          role: creator.role,
        },
        req.params.id,
      );
      walkIn = {
        customerId: acc.customerId,
        name: `${location.name} - Walk-in Sales`,
        rfidUid: acc.rfidUid,
        created: acc.created,
      };
    } catch (e) {
      console.error("[private-branch] could not read walk-in account", e);
    }
  }
  res.status(StatusCodes.OK).json({
    message: customersPrivate
      ? "This branch's customers are now private to the branch"
      : "This branch's customers are shared again",
    // walkIn rides INSIDE data (the web app only keeps body.data) - the branch
    // fields stay exactly as before, with one extra key.
    data: {
      ...(typeof (location as any)?.toJSON === "function"
        ? (location as any).toJSON()
        : location),
      walkIn,
    },
    success: true,
  });
}

export async function deactivateLocationHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const location = await locationService.deactivateLocation(
    tenantId,
    req.params.id,
  );

  res.status(StatusCodes.OK).json({
    message: "Location deactivated successfully",
    data: location,
    success: true,
  });
}

export async function activateLocationHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const location = await locationService.activateLocation(
    tenantId,
    req.params.id,
  );

  res.status(StatusCodes.OK).json({
    message: "Location activated successfully",
    data: location,
    success: true,
  });
}

export async function deleteLocationHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  await locationService.deleteLocation(tenantId, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Location deleted successfully",
    data: null,
    success: true,
  });
}
