import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import redemptionService from "../services/redemption.service";
import { TapLookupDTO, CreateRedemptionDTO } from "../dto/prize.dto";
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

export async function tapLookupHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireCreatorContext(req);
  const result = await redemptionService.tapLookup(
    tenantId,
    req.body as TapLookupDTO,
  );

  // Wrapped to match every other controller's response shape - the
  // frontend's api client unwraps this envelope (data.data → data), so
  // an unwrapped res.json(result) leaves `data` as undefined on the
  // client and silently breaks the tap lookup.
  res.status(StatusCodes.OK).json({
    message: "Customer found successfully",
    data: result,
    success: true,
  });
}

export async function confirmRedemptionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await redemptionService.confirmRedemption(
    creator,
    req.body as CreateRedemptionDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Redemption completed successfully",
    data: result,
    success: true,
  });
}
