// controllers/migrationReport.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import migrationReportService from "../services/migrationReport.service";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function getMigrationReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId =
    typeof req.query.locationId === "string" ? req.query.locationId : undefined;
  const fromDate =
    typeof req.query.fromDate === "string" ? req.query.fromDate : undefined;
  const toDate =
    typeof req.query.toDate === "string" ? req.query.toDate : undefined;

  const result = await migrationReportService.getMigrationReport(creator, {
    locationId,
    fromDate,
    toDate,
  });

  res.status(StatusCodes.OK).json({
    message: "Migration report retrieved successfully",
    data: result,
    success: true,
  });
}