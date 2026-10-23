// controllers/testDataPurge.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import testDataPurgeService from "../services/testDataPurge.service";
import { UnauthorizedError } from "../utils/errors/app.error";
import { PurgeCustomerDTO } from "../dto/testDataPurge.dto";

function requireCtx(req: Request) {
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

const ok = (res: Response, message: string, data: unknown) =>
  res.status(StatusCodes.OK).json({ message, data, success: true });

export async function previewPurgeCustomerHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Test data preview",
    await testDataPurgeService.previewCustomer(
      requireCtx(req),
      String(req.params.customerId),
    ),
  );
}

export async function purgeCustomerHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Test data removed",
    await testDataPurgeService.purgeCustomer(
      requireCtx(req),
      String(req.params.customerId),
      req.body as PurgeCustomerDTO,
    ),
  );
}
