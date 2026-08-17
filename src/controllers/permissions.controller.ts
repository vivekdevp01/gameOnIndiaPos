import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import permissionsService from "../services/permissions.service";
import { UpdatePermissionsMatrixDTO } from "../dto/permission.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireTenantId(req: Request): string {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return tenantId;
}

export async function getPermissionsCatalogHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = permissionsService.getCatalog();
  res.status(StatusCodes.OK).json({
    message: "Permissions catalog retrieved",
    data,
    success: true,
  });
}

export async function getPermissionsMatrixHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const data = await permissionsService.getMatrix(tenantId);
  res.status(StatusCodes.OK).json({
    message: "Permissions matrix retrieved",
    data,
    success: true,
  });
}

export async function updatePermissionsMatrixHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const { role, permissions } = req.body as UpdatePermissionsMatrixDTO;
  const data = await permissionsService.updateMatrix(
    tenantId,
    role,
    permissions,
  );
  res.status(StatusCodes.OK).json({
    message: `Permissions updated for ${role}`,
    data,
    success: true,
  });
}
