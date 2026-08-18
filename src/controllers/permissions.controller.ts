// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import permissionsService from "../services/permissions.service";
// import { UpdatePermissionsMatrixDTO } from "../dto/permission.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireTenantId(req: Request): string {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return tenantId;
// }

// export async function getPermissionsCatalogHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = permissionsService.getCatalog();
//   res.status(StatusCodes.OK).json({
//     message: "Permissions catalog retrieved",
//     data,
//     success: true,
//   });
// }

// export async function getPermissionsMatrixHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const data = await permissionsService.getMatrix(tenantId);
//   res.status(StatusCodes.OK).json({
//     message: "Permissions matrix retrieved",
//     data,
//     success: true,
//   });
// }

// export async function updatePermissionsMatrixHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const { role, permissions } = req.body as UpdatePermissionsMatrixDTO;
//   const data = await permissionsService.updateMatrix(
//     tenantId,
//     role,
//     permissions,
//   );
//   res.status(StatusCodes.OK).json({
//     message: `Permissions updated for ${role}`,
//     data,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import permissionsService from "../services/permissions.service";
import { UpdatePermissionsMatrixDTO } from "../dto/permission.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  const role = req.user?.role;
  if (!tenantId || !role) {
    throw new UnauthorizedError("No tenant/role context on this request");
  }
  return { tenantId, role };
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
  const { tenantId } = requireCreatorContext(req);
  const data = await permissionsService.getMatrix(tenantId);
  res.status(StatusCodes.OK).json({
    message: "Permissions matrix retrieved",
    data,
    success: true,
  });
}

// NEW - self-service, any authenticated role. This is what the app's
// nav/UI (Layout.jsx) and requirePermission() middleware actually
// consult - getPermissionsMatrixHandler above stays admin-only and is
// only for the editing screen itself.
export async function getMyPermissionsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId, role } = requireCreatorContext(req);
  const data = await permissionsService.getMyPermissions(tenantId, role);
  res.status(StatusCodes.OK).json({
    message: "Your permissions retrieved",
    data,
    success: true,
  });
}

export async function updatePermissionsMatrixHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = requireCreatorContext(req);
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
