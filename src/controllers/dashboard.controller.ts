// src/controllers/dashboard.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import dashboardService from "../services/dashboard.service";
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

export async function getSuperAdminDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await dashboardService.getSuperAdminDashboard(creator);

  res.status(StatusCodes.OK).json({
    message: "Dashboard retrieved successfully",
    data: result,
    success: true,
  });
}

export async function getStoreManagerDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await dashboardService.getStoreManagerDashboard(creator);

  res.status(StatusCodes.OK).json({
    message: "Dashboard retrieved successfully",
    data: result,
    success: true,
  });
}

export async function getAiInsightsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await dashboardService.getAiInsights(creator);

  res.status(StatusCodes.OK).json({
    message: "Insights retrieved successfully",
    data: result,
    success: true,
  });
}
