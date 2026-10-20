// NEW FILE - src/controllers/orphanSaleReversal.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import orphanSaleReversalService from "../services/orphanSaleReversal.service";
import { UnauthorizedError } from "../utils/errors/app.error";

export async function reverseSaleAfterResetHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  const result = await orphanSaleReversalService.reverseSaleAfterReset(
    {
      tenantId,
      userId: req.user!.id,
      role: req.user!.role,
      locationIds: req.user!.locationIds,
    },
    req.params.transactionId,
    req.body,
  );
  res.status(StatusCodes.OK).json({
    message: "Sale reversed (card balance untouched)",
    data: result,
    success: true,
  });
}

export async function listReversibleSalesForResetHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  const result = await orphanSaleReversalService.listReversibleSalesForReset(
    {
      tenantId,
      userId: req.user!.id,
      role: req.user!.role,
      locationIds: req.user!.locationIds,
    },
    req.params.resetLogId,
  );
  res.status(StatusCodes.OK).json({
    message: "Reversible sales retrieved successfully",
    data: result,
    success: true,
  });
}
