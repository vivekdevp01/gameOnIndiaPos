// controllers/platform.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import platformService from "../services/platform.service";
import {
  createPlanSchema,
  updatePlanSchema,
  createTenantSchema,
  updateTenantSchema,
} from "../dto/platform.dto";

// ---- Plans -------------------------------------------------------

export async function listPlansHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // Only the platform admin's own management screen should see
  // deactivated plans - anyone else calling this (e.g. a tenant-facing
  // pricing page, if one gets built later) should only see what's
  // actually for sale right now.
  const includeInactive = req.user?.role === "platform_admin";
  const plans = await platformService.listPlans(includeInactive);
  res.status(StatusCodes.OK).json({
    message: "Plans retrieved successfully",
    data: plans,
    success: true,
  });
}

export async function createPlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = createPlanSchema.parse(req.body);
  const plan = await platformService.createPlan(data);
  res.status(StatusCodes.CREATED).json({
    message: "Plan created successfully",
    data: plan,
    success: true,
  });
}

export async function updatePlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = updatePlanSchema.parse(req.body);
  const plan = await platformService.updatePlan(req.params.id, data);
  res.status(StatusCodes.OK).json({
    message: "Plan updated successfully",
    data: plan,
    success: true,
  });
}

export async function deactivatePlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const plan = await platformService.deactivatePlan(req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Plan deactivated - existing tenants on it are unaffected",
    data: plan,
    success: true,
  });
}

export async function reactivatePlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const plan = await platformService.reactivatePlan(req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Plan reactivated",
    data: plan,
    success: true,
  });
}

// ---- Tenants -------------------------------------------------------

export async function listTenantsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenants = await platformService.listTenants();
  res.status(StatusCodes.OK).json({
    message: "Tenants retrieved successfully",
    data: tenants,
    success: true,
  });
}

export async function getPlatformSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const summary = await platformService.getPlatformSummary();
  res.status(StatusCodes.OK).json({
    message: "Platform summary retrieved successfully",
    data: summary,
    success: true,
  });
}

export async function createTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = createTenantSchema.parse(req.body);
  const tenant = await platformService.createTenant(data);
  res.status(StatusCodes.CREATED).json({
    message: "Tenant created and admin provisioned successfully",
    data: tenant,
    success: true,
  });
}

export async function updateTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = updateTenantSchema.parse(req.body);
  const tenant = await platformService.updateTenant(req.params.id, data);
  res.status(StatusCodes.OK).json({
    message: "Tenant updated successfully",
    data: tenant,
    success: true,
  });
}

// FIXED - the actual bug the frontend's api/platform.js already
// expected: DELETE /platform/tenants/:id with a plain call suspends,
// the SAME route with ?hard=true permanently deletes. This single
// handler branches on that query param rather than needing two
// separate routes, matching exactly what suspendTenant()/
// hardDeleteTenant() in the frontend already call.
export async function suspendOrDeleteTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const isHardDelete = req.query.hard === "true";
  if (isHardDelete) {
    await platformService.hardDeleteTenant(req.params.id);
    res.status(StatusCodes.OK).json({
      message: "Tenant permanently deleted",
      data: null,
      success: true,
    });
    return;
  }
  const tenant = await platformService.suspendTenant(req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Tenant suspended",
    data: tenant,
    success: true,
  });
}

export async function reactivateTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await platformService.reactivateTenant(req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Tenant reactivated",
    data: tenant,
    success: true,
  });
}
