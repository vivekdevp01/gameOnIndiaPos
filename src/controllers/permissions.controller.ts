// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import permissionsService from "../services/permissions.service";
// // // import { UpdatePermissionsMatrixDTO } from "../dto/permission.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   const role = req.user?.role;
// // //   if (!tenantId || !role) {
// // //     throw new UnauthorizedError("No tenant/role context on this request");
// // //   }
// // //   return { tenantId, role };
// // // }

// // // export async function getPermissionsCatalogHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const data = permissionsService.getCatalog();
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Permissions catalog retrieved",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // export async function getPermissionsMatrixHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { tenantId } = requireCreatorContext(req);
// // //   const data = await permissionsService.getMatrix(tenantId);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Permissions matrix retrieved",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - self-service, any authenticated role. This is what the app's
// // // // nav/UI (Layout.jsx) and requirePermission() middleware actually
// // // // consult - getPermissionsMatrixHandler above stays admin-only and is
// // // // only for the editing screen itself.
// // // export async function getMyPermissionsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { tenantId, role } = requireCreatorContext(req);
// // //   const data = await permissionsService.getMyPermissions(tenantId, role);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Your permissions retrieved",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // export async function updatePermissionsMatrixHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { tenantId } = requireCreatorContext(req);
// // //   const { role, permissions } = req.body as UpdatePermissionsMatrixDTO;
// // //   const data = await permissionsService.updateMatrix(
// // //     tenantId,
// // //     role,
// // //     permissions,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: `Permissions updated for ${role}`,
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import permissionsService from "../services/permissions.service";
// // import {
// //   UpdatePermissionsMatrixDTO,
// //   UpdateUserPermissionsDTO,
// // } from "../dto/permission.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   const role = req.user?.role;
// //   if (!tenantId || !role) {
// //     throw new UnauthorizedError("No tenant/role context on this request");
// //   }
// //   return { tenantId, role };
// // }

// // export async function getPermissionsCatalogHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = permissionsService.getCatalog();
// //   res.status(StatusCodes.OK).json({
// //     message: "Permissions catalog retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function getPermissionsMatrixHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireCreatorContext(req);
// //   const data = await permissionsService.getMatrix(tenantId);
// //   res.status(StatusCodes.OK).json({
// //     message: "Permissions matrix retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // // NEW - self-service, any authenticated role. This is what the app's
// // // nav/UI (Layout.jsx) and requirePermission() middleware actually
// // // consult - getPermissionsMatrixHandler above stays admin-only and is
// // // only for the editing screen itself.
// // export async function getMyPermissionsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId, role } = requireCreatorContext(req);
// //   const data = await permissionsService.getMyPermissions(
// //     tenantId,
// //     role,
// //     req.user?.id,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Your permissions retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function updatePermissionsMatrixHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId, role: actorRole } = requireCreatorContext(req);
// //   const { role, permissions } = req.body as UpdatePermissionsMatrixDTO;
// //   const data = await permissionsService.updateMatrix(
// //     tenantId,
// //     role,
// //     permissions,
// //     actorRole,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: `Permissions updated for ${role}`,
// //     data,
// //     success: true,
// //   });
// // }

// // // Phase 1C - the actor in the form the permission rules need.
// // function requireActor(req: Request) {
// //   const u = req.user;
// //   if (!u?.tenantId || !u.role) {
// //     throw new UnauthorizedError("No tenant/role context on this request");
// //   }
// //   return {
// //     tenantId: u.tenantId,
// //     userId: u.id,
// //     role: u.role as string,
// //     locationIds: u.locationIds ?? [],
// //   };
// // }

// // export async function getUserPermissionsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = await permissionsService.getUserPermissions(
// //     requireActor(req),
// //     req.params.id,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "User permissions retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function updateUserPermissionsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const body = req.body as UpdateUserPermissionsDTO;
// //   const data = await permissionsService.setUserPermissions(
// //     requireActor(req),
// //     req.params.id,
// //     { grants: body.grants ?? [], denies: body.denies ?? [] },
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "User permissions updated",
// //     data,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import permissionsService from "../services/permissions.service";
// import {
//   UpdatePermissionsMatrixDTO,
//   UpdateUserPermissionsDTO,
// } from "../dto/permission.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   const role = req.user?.role;
//   if (!tenantId || !role) {
//     throw new UnauthorizedError("No tenant/role context on this request");
//   }
//   return { tenantId, role, userId: req.user?.id ?? null };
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
//   const { tenantId } = requireCreatorContext(req);
//   const data = await permissionsService.getMatrix(tenantId);
//   res.status(StatusCodes.OK).json({
//     message: "Permissions matrix retrieved",
//     data,
//     success: true,
//   });
// }

// // NEW - self-service, any authenticated role. This is what the app's
// // nav/UI (Layout.jsx) and requirePermission() middleware actually
// // consult - getPermissionsMatrixHandler above stays admin-only and is
// // only for the editing screen itself.
// export async function getMyPermissionsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, role } = requireCreatorContext(req);
//   const data = await permissionsService.getMyPermissions(
//     tenantId,
//     role,
//     req.user?.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Your permissions retrieved",
//     data,
//     success: true,
//   });
// }

// export async function updatePermissionsMatrixHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, role: actorRole, userId } = requireCreatorContext(req);
//   const { role, permissions } = req.body as UpdatePermissionsMatrixDTO;
//   const data = await permissionsService.updateMatrix(
//     tenantId,
//     role,
//     permissions,
//     actorRole,
//     userId,
//   );
//   res.status(StatusCodes.OK).json({
//     message: `Permissions updated for ${role}`,
//     data,
//     success: true,
//   });
// }

// // Phase 1C - the actor in the form the permission rules need.
// function requireActor(req: Request) {
//   const u = req.user;
//   if (!u?.tenantId || !u.role) {
//     throw new UnauthorizedError("No tenant/role context on this request");
//   }
//   return {
//     tenantId: u.tenantId,
//     userId: u.id,
//     role: u.role as string,
//     locationIds: u.locationIds ?? [],
//   };
// }

// export async function getUserPermissionsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = await permissionsService.getUserPermissions(
//     requireActor(req),
//     req.params.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "User permissions retrieved",
//     data,
//     success: true,
//   });
// }

// export async function updateUserPermissionsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const body = req.body as UpdateUserPermissionsDTO;
//   const data = await permissionsService.setUserPermissions(
//     requireActor(req),
//     req.params.id,
//     { grants: body.grants ?? [], denies: body.denies ?? [] },
//   );
//   res.status(StatusCodes.OK).json({
//     message: "User permissions updated",
//     data,
//     success: true,
//   });
// }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import permissionsService from "../services/permissions.service";
// // import { UpdatePermissionsMatrixDTO } from "../dto/permission.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   const role = req.user?.role;
// //   if (!tenantId || !role) {
// //     throw new UnauthorizedError("No tenant/role context on this request");
// //   }
// //   return { tenantId, role };
// // }

// // export async function getPermissionsCatalogHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = permissionsService.getCatalog();
// //   res.status(StatusCodes.OK).json({
// //     message: "Permissions catalog retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function getPermissionsMatrixHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireCreatorContext(req);
// //   const data = await permissionsService.getMatrix(tenantId);
// //   res.status(StatusCodes.OK).json({
// //     message: "Permissions matrix retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // // NEW - self-service, any authenticated role. This is what the app's
// // // nav/UI (Layout.jsx) and requirePermission() middleware actually
// // // consult - getPermissionsMatrixHandler above stays admin-only and is
// // // only for the editing screen itself.
// // export async function getMyPermissionsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId, role } = requireCreatorContext(req);
// //   const data = await permissionsService.getMyPermissions(tenantId, role);
// //   res.status(StatusCodes.OK).json({
// //     message: "Your permissions retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function updatePermissionsMatrixHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = requireCreatorContext(req);
// //   const { role, permissions } = req.body as UpdatePermissionsMatrixDTO;
// //   const data = await permissionsService.updateMatrix(
// //     tenantId,
// //     role,
// //     permissions,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: `Permissions updated for ${role}`,
// //     data,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import permissionsService from "../services/permissions.service";
// import {
//   UpdatePermissionsMatrixDTO,
//   UpdateUserPermissionsDTO,
// } from "../dto/permission.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   const role = req.user?.role;
//   if (!tenantId || !role) {
//     throw new UnauthorizedError("No tenant/role context on this request");
//   }
//   return { tenantId, role };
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
//   const { tenantId } = requireCreatorContext(req);
//   const data = await permissionsService.getMatrix(tenantId);
//   res.status(StatusCodes.OK).json({
//     message: "Permissions matrix retrieved",
//     data,
//     success: true,
//   });
// }

// // NEW - self-service, any authenticated role. This is what the app's
// // nav/UI (Layout.jsx) and requirePermission() middleware actually
// // consult - getPermissionsMatrixHandler above stays admin-only and is
// // only for the editing screen itself.
// export async function getMyPermissionsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, role } = requireCreatorContext(req);
//   const data = await permissionsService.getMyPermissions(
//     tenantId,
//     role,
//     req.user?.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Your permissions retrieved",
//     data,
//     success: true,
//   });
// }

// export async function updatePermissionsMatrixHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, role: actorRole } = requireCreatorContext(req);
//   const { role, permissions } = req.body as UpdatePermissionsMatrixDTO;
//   const data = await permissionsService.updateMatrix(
//     tenantId,
//     role,
//     permissions,
//     actorRole,
//   );
//   res.status(StatusCodes.OK).json({
//     message: `Permissions updated for ${role}`,
//     data,
//     success: true,
//   });
// }

// // Phase 1C - the actor in the form the permission rules need.
// function requireActor(req: Request) {
//   const u = req.user;
//   if (!u?.tenantId || !u.role) {
//     throw new UnauthorizedError("No tenant/role context on this request");
//   }
//   return {
//     tenantId: u.tenantId,
//     userId: u.id,
//     role: u.role as string,
//     locationIds: u.locationIds ?? [],
//   };
// }

// export async function getUserPermissionsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = await permissionsService.getUserPermissions(
//     requireActor(req),
//     req.params.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "User permissions retrieved",
//     data,
//     success: true,
//   });
// }

// export async function updateUserPermissionsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const body = req.body as UpdateUserPermissionsDTO;
//   const data = await permissionsService.setUserPermissions(
//     requireActor(req),
//     req.params.id,
//     { grants: body.grants ?? [], denies: body.denies ?? [] },
//   );
//   res.status(StatusCodes.OK).json({
//     message: "User permissions updated",
//     data,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import permissionsService from "../services/permissions.service";
import {
  UpdatePermissionsMatrixDTO,
  UpdateUserPermissionsDTO,
} from "../dto/permission.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  const role = req.user?.role;
  if (!tenantId || !role) {
    throw new UnauthorizedError("No tenant/role context on this request");
  }
  return { tenantId, role, userId: req.user?.id ?? null };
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
  const data = await permissionsService.getMyPermissions(
    tenantId,
    role,
    req.user?.id,
  );
  res.status(StatusCodes.OK).json({
    message: "Your permissions retrieved",
    // locationIds added (additive): the branches this signed-in user belongs
    // to. /auth/me does not carry them, so after a page reload the app had no
    // reliable way to know a multi-branch manager's branches.
    data: { ...data, locationIds: req.user?.locationIds ?? [] },
    success: true,
  });
}

export async function updatePermissionsMatrixHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId, role: actorRole, userId } = requireCreatorContext(req);
  const { role, permissions } = req.body as UpdatePermissionsMatrixDTO;
  const data = await permissionsService.updateMatrix(
    tenantId,
    role,
    permissions,
    actorRole,
    userId,
  );
  res.status(StatusCodes.OK).json({
    message: `Permissions updated for ${role}`,
    data,
    success: true,
  });
}

// Phase 1C - the actor in the form the permission rules need.
function requireActor(req: Request) {
  const u = req.user;
  if (!u?.tenantId || !u.role) {
    throw new UnauthorizedError("No tenant/role context on this request");
  }
  return {
    tenantId: u.tenantId,
    userId: u.id,
    role: u.role as string,
    locationIds: u.locationIds ?? [],
  };
}

export async function getUserPermissionsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = await permissionsService.getUserPermissions(
    requireActor(req),
    req.params.id,
  );
  res.status(StatusCodes.OK).json({
    message: "User permissions retrieved",
    data,
    success: true,
  });
}

export async function updateUserPermissionsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const body = req.body as UpdateUserPermissionsDTO;
  const data = await permissionsService.setUserPermissions(
    requireActor(req),
    req.params.id,
    { grants: body.grants ?? [], denies: body.denies ?? [] },
  );
  res.status(StatusCodes.OK).json({
    message: "User permissions updated",
    data,
    success: true,
  });
}
