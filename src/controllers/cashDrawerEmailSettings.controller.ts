import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import cashDrawerEmailSettingsService from "../services/cashDrawerEmailSettings.service";
import { UnauthorizedError } from "../utils/errors/app.error";
import { UpdateCashDrawerEmailSettingsDTO } from "../dto/cashDrawerEmailSettings.dto";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function getCashDrawerEmailSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cashDrawerEmailSettingsService.getSettings(
    creator,
    req.params.locationId,
  );
  res.status(StatusCodes.OK).json({
    message: "Cash drawer email settings retrieved",
    data: result,
    success: true,
  });
}

export async function updateCashDrawerEmailSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cashDrawerEmailSettingsService.updateSettings(
    creator,
    req.params.locationId,
    req.body as UpdateCashDrawerEmailSettingsDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Cash drawer email settings updated",
    data: result,
    success: true,
  });
}

export async function sendCashDrawerTestEmailHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  await cashDrawerEmailSettingsService.sendTestNow(
    creator,
    req.params.locationId,
  );
  res.status(StatusCodes.OK).json({
    message: "Test email sent",
    data: null,
    success: true,
  });
}
