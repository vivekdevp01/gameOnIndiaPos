// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import deviceService from "../services/device.service";
// import { UnauthorizedError } from "../utils/errors/app.error";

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

// export async function syncDeviceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await deviceService.syncDevice(creator, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Device sync sent", data: result, success: true });
// }
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import deviceService from "../services/device.service";
import { UnauthorizedError } from "../utils/errors/app.error";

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
  // Unlisted devices aren't scoped to a tenant yet - that's the whole
  // point, we don't know who they belong to until someone claims them.
  // Still require an authenticated request (via requireCreatorContext)
  // so this endpoint isn't wide open, but we don't filter by tenantId.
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

export async function syncDeviceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await deviceService.syncDevice(creator, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({ message: "Device sync sent", data: result, success: true });
}
