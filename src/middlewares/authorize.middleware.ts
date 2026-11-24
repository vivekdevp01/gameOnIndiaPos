// import { Request, Response, NextFunction } from "express";
// import { ForbiddenError } from "../utils/errors/app.error";

// /**
//  * Route-level gate: blocks a request before it even reaches the
//  * controller if the authenticated user's role isn't in the allowed list.
//  * Must run AFTER authenticate (needs req.user to already be populated).
//  *
//  * Usage: router.post("/", authenticate, authorize("tenant_super_admin"), handler)
//  */
// export function authorize(...allowedRoles: string[]) {
//   return (req: Request, res: Response, next: NextFunction) => {
//     const role = req.user?.role;
//     if (!role || !allowedRoles.includes(role)) {
//       throw new ForbiddenError(
//         `This action requires one of the following roles: ${allowedRoles.join(", ")}`
//       );
//     }
//     next();
//   };
// }
import { Request, Response, NextFunction } from "express";
import { ForbiddenError } from "../utils/errors/app.error";
import { roleCanUseRoute } from "../constants/roles.registry";

/**
 * Route-level gate: blocks a request before it even reaches the
 * controller if the authenticated user's role isn't allowed.
 * Must run AFTER authenticate (needs req.user to already be populated).
 *
 * Usage: router.post("/", authenticate, authorize("tenant_super_admin"), handler)
 *
 * Phase 1B - the decision now goes through the role registry
 * (constants/roles.registry.ts):
 *   - a role that INHERITS an allowed role passes too (Controller inherits
 *     location_admin, so it reaches every route Store Manager reaches);
 *   - a READ-ONLY role (Auditor) passes only on GET/HEAD/OPTIONS.
 * For the four original roles nothing changes: allowed exactly when the role
 * is in the list.
 */
export function authorize(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.user?.role;
    if (!role || !roleCanUseRoute(role, allowedRoles, req.method)) {
      throw new ForbiddenError(
        `This action requires one of the following roles: ${allowedRoles.join(", ")}`,
      );
    }
    next();
  };
}
