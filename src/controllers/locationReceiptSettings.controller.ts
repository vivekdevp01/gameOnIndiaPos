import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import locationReceiptSettingsService from "../services/locationReceiptSettings.service";
import { UpdateLocationReceiptSettingsDTO } from "../dto/locationReceiptSettings.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, role: req.user!.role, locationIds: req.user!.locationIds };
}

export async function getLocationReceiptSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await locationReceiptSettingsService.get(
    creator,
    req.params.locationId,
  );
  res
    .status(StatusCodes.OK)
    .json({
      message: "Branch receipt settings found",
      data: result,
      success: true,
    });
}

export async function updateLocationReceiptSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await locationReceiptSettingsService.update(
    creator,
    req.params.locationId,
    req.body as UpdateLocationReceiptSettingsDTO,
  );
  res
    .status(StatusCodes.OK)
    .json({
      message: "Branch receipt settings updated",
      data: result,
      success: true,
    });
}

export async function generateReceiptNumberHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const receiptNumber =
    await locationReceiptSettingsService.generateReceiptNumber(
      creator,
      req.params.locationId,
    );
  res
    .status(StatusCodes.OK)
    .json({
      message: "Receipt number generated",
      data: { receiptNumber },
      success: true,
    });
}
