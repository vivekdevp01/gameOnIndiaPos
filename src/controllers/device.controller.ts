// src/controllers/device.controller.ts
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

// NEW - matches deviceService.updateDevice added earlier. This is the
// path that actually makes the pull-based reader protocol work day to
// day: change price/balanceCheckDevice/status here, and the device
// picks it up on its next GET_BPARAM/DEV_INFO poll - no push step needed.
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

// syncDeviceHandler removed - deviceService.syncDevice no longer exists.
// That was the MQTT "push config to hardware" action; the HTTP/JSON
// reader protocol is pull-based (device polls GET_BPARAM/DEV_INFO on its
// own), so there's nothing left to push. See updateDeviceHandler above -
// that's the new equivalent of "change something and have it take effect."
