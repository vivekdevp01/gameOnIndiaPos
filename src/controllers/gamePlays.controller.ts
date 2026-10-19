// NEW FILE (replaces the earlier version) - src/controllers/gamePlays.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import gamePlayDetailService from "../services/gamePlayDetail.service";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function getGamePlaysHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  const creator = {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };

  const page = req.query.page ? Number(req.query.page) : undefined;
  if (page !== undefined && (!Number.isFinite(page) || page < 1)) {
    throw new BadRequestError("page must be a positive number");
  }
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  if (pageSize !== undefined && (!Number.isFinite(pageSize) || pageSize < 1)) {
    throw new BadRequestError("pageSize must be a positive number");
  }
  const startDate = req.query.startDate as string | undefined;
  const endDate = req.query.endDate as string | undefined;
  for (const d of [startDate, endDate]) {
    if (d !== undefined && !DATE_RE.test(d)) {
      throw new BadRequestError("Dates must look like 2026-10-19");
    }
  }

  const result = await gamePlayDetailService.getGamePlays(
    creator,
    req.params.deviceId,
    {
      startDate,
      endDate,
      page,
      pageSize,
      includeStaffCards: req.query.includeStaffCards === "true",
    },
  );

  res.status(StatusCodes.OK).json({
    message: "Game plays retrieved successfully",
    data: result,
    success: true,
  });
}
