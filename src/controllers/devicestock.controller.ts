import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import deviceStockService from "../services/devicestock.service";
import { LoadDeviceStockDTO } from "../dto/deviceStock.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function loadDeviceStockHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await deviceStockService.loadStock(
    creator,
    req.params.id,
    req.body as LoadDeviceStockDTO,
  );
  res.status(StatusCodes.CREATED).json({
    message: "Stock loaded into device successfully",
    data: result,
    success: true,
  });
}

// Phase 4 - every device, across every item, that's currently low on
// or out of loaded stock. Tenant/branch-scoped inside the service, not
// here.
export async function getLowStockDevicesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const alerts = await deviceStockService.getLowStockDevices(creator);
  res.status(StatusCodes.OK).json({
    message: "Low-stock devices fetched successfully",
    data: alerts,
    success: true,
  });
}

export async function getDeviceStockHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const stock = await deviceStockService.getDeviceStock(creator, req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Device stock fetched successfully",
    data: stock,
    success: true,
  });
}
