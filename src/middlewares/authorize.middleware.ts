import { Request, Response, NextFunction } from "express";
import { ForbiddenError } from "../utils/errors/app.error";

/**
 * Route-level gate: blocks a request before it even reaches the
 * controller if the authenticated user's role isn't in the allowed list.
 * Must run AFTER authenticate (needs req.user to already be populated).
 *
 * Usage: router.post("/", authenticate, authorize("tenant_super_admin"), handler)
 */
export function authorize(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.user?.role;
    if (!role || !allowedRoles.includes(role)) {
      throw new ForbiddenError(
        `This action requires one of the following roles: ${allowedRoles.join(", ")}`
      );
    }
    next();
  };
}