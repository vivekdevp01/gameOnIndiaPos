import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import locationService from "../services/location.service";
import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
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

export async function createLocationHandler(req: Request, res: Response, next: NextFunction) {
  const tenantId = requireTenantId(req);
  const location = await locationService.createLocation(tenantId, req.body as CreateLocationDTO);

  res.status(StatusCodes.CREATED).json({
    message: "Location created successfully",
    data: location,
    success: true,
  });
}

export async function getLocationByIdHandler(req: Request, res: Response, next: NextFunction) {
  const tenantId = requireTenantId(req);
  const location = await locationService.getLocationById(tenantId, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Location found successfully",
    data: location,
    success: true,
  });
}

export async function listLocationsHandler(req: Request, res: Response, next: NextFunction) {
  const tenantId = requireTenantId(req);
  const locations = await locationService.listLocations(tenantId);

  res.status(StatusCodes.OK).json({
    message: "Locations found successfully",
    data: locations,
    success: true,
  });
}

export async function updateLocationHandler(req: Request, res: Response, next: NextFunction) {
  const tenantId = requireTenantId(req);
  const location = await locationService.updateLocation(tenantId, req.params.id, req.body as UpdateLocationDTO);

  res.status(StatusCodes.OK).json({
    message: "Location updated successfully",
    data: location,
    success: true,
  });
}

export async function deactivateLocationHandler(req: Request, res: Response, next: NextFunction) {
  const tenantId = requireTenantId(req);
  const location = await locationService.deactivateLocation(tenantId, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Location deactivated successfully",
    data: location,
    success: true,
  });
}

export async function activateLocationHandler(req: Request, res: Response, next: NextFunction) {
  const tenantId = requireTenantId(req);
  const location = await locationService.activateLocation(tenantId, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Location activated successfully",
    data: location,
    success: true,
  });
}

export async function deleteLocationHandler(req: Request, res: Response, next: NextFunction) {
  const tenantId = requireTenantId(req);
  await locationService.deleteLocation(tenantId, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Location deleted successfully",
    data: null,
    success: true,
  });
}