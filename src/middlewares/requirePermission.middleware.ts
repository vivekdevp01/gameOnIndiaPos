// import { Request, Response, NextFunction } from "express";
// import permissionsService from "../services/permissions.service";
// import { ForbiddenError, UnauthorizedError } from "../utils/errors/app.error";

// // Drop this into any router to gate a route by the tenant's permission
// // matrix, not just a static role list. tenant_super_admin always
// // passes (their permission set is always "everything" - see
// // permissions.service.ts's getMyPermissions). Everyone else gets a
// // real DB check against their role's current grant set for THIS
// // tenant, which is exactly what makes toggling something off in the
// // Permissions page actually block the route, not just hide a nav
// // link. Works alongside authorize() (role check) rather than
// // replacing it - use both together on a route when the role list
// // itself should stay hard-coded (e.g. cashier should NEVER reach a
// // route at all) but the finer-grained ability within an allowed role
// // should be tenant-customizable.
// export function requirePermission(permissionKey: string) {
//   return async (req: Request, res: Response, next: NextFunction) => {
//     const tenantId = req.user?.tenantId;
//     const role = req.user?.role;
//     if (!tenantId || !role) {
//       throw new UnauthorizedError("No tenant/role context on this request");
//     }

//     if (role === "tenant_super_admin") return next();

//     const { permissions } = await permissionsService.getMyPermissions(
//       tenantId,
//       role,
//     );
//     if (!permissions.includes(permissionKey)) {
//       throw new ForbiddenError(
//         `Your role doesn't have the "${permissionKey}" permission`,
//       );
//     }
//     next();
//   };
// }
import { Request, Response, NextFunction } from "express";
import permissionsService from "../services/permissions.service";
import { ForbiddenError, UnauthorizedError } from "../utils/errors/app.error";

// Drop this into any router to gate a route by the tenant's permission
// matrix, not just a static role list. tenant_super_admin always
// passes (their permission set is always "everything" - see
// permissions.service.ts's getMyPermissions). Everyone else gets a
// real DB check against their role's current grant set for THIS
// tenant, which is exactly what makes toggling something off in the
// Permissions page actually block the route, not just hide a nav
// link. Works alongside authorize() (role check) rather than
// replacing it - use both together on a route when the role list
// itself should stay hard-coded (e.g. cashier should NEVER reach a
// route at all) but the finer-grained ability within an allowed role
// should be tenant-customizable.
export function requirePermission(permissionKey: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const tenantId = req.user?.tenantId;
    const role = req.user?.role;
    if (!tenantId || !role) {
      throw new UnauthorizedError("No tenant/role context on this request");
    }

    if (role === "tenant_super_admin") return next();

    const { permissions } = await permissionsService.getMyPermissions(
      tenantId,
      role,
      req.user?.id,
    );
    if (!permissions.includes(permissionKey)) {
      throw new ForbiddenError(
        `Your role doesn't have the "${permissionKey}" permission`,
      );
    }
    next();
  };
}
