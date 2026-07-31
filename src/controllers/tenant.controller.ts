import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import tenantService from "../services/tenant.service";
import { CreateTenantDTO, UpdateTenantDTO } from "../dto/tenant.dto";

// No .parse() here - validateRequestBody(schema) middleware already
// validated req.body before this handler runs. Calling .parse() again
// would be redundant, and would throw a second, uncaught ZodError path
// that bypasses your validator's 400 response entirely.

export async function createTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await tenantService.createTenant(req.body as CreateTenantDTO);

  res.status(StatusCodes.CREATED).json({
    message: "Tenant created successfully",
    data: tenant,
    success: true,
  });
}

export async function getTenantByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await tenantService.getTenantById(req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Tenant found successfully",
    data: tenant,
    success: true,
  });
}

export async function getTenantBySlugHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await tenantService.getTenantBySlug(req.params.slug);

  res.status(StatusCodes.OK).json({
    message: "Tenant found successfully",
    data: tenant,
    success: true,
  });
}

export async function listActiveTenantsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenants = await tenantService.listActiveTenants();

  res.status(StatusCodes.OK).json({
    message: "Tenants found successfully",
    data: tenants,
    success: true,
  });
}

export async function updateTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await tenantService.updateTenant(
    req.params.id,
    req.body as UpdateTenantDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Tenant updated successfully",
    data: tenant,
    success: true,
  });
}

export async function suspendTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await tenantService.suspendTenant(req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Tenant suspended successfully",
    data: tenant,
    success: true,
  });
}

export async function reactivateTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await tenantService.reactivateTenant(req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Tenant reactivated successfully",
    data: tenant,
    success: true,
  });
}

export async function deleteTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  await tenantService.deleteTenant(req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Tenant deleted successfully",
    data: null,
    success: true,
  });
}
