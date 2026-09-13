// import { Request, Response, NextFunction } from "express";
// import { verifyAuthToken } from "../utils/jwt";
// import { UnauthorizedError } from "../utils/errors/app.error";

// export function authenticate(req: Request, res: Response, next: NextFunction) {
//   const header = req.header("authorization");
//   if (!header || !header.startsWith("Bearer ")) {
//     throw new UnauthorizedError("Missing or invalid Authorization header");
//   }

//   const token = header.slice("Bearer ".length);

//   try {
//     const payload = verifyAuthToken(token);
//     req.user = {
//       id: payload.sub,
//       tenantId: payload.tenantId,
//       role: payload.role as any,
//       scopeLevel: payload.scopeLevel,
//       locationIds: payload.locationIds,
//     };
//     next();
//   } catch (err) {
//     throw new UnauthorizedError("Invalid or expired token");
//   }
// }

import { Request, Response, NextFunction } from "express";
import { verifyAuthToken } from "../utils/jwt";
import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
import Tenant from "../db/models/tenant";

// FIXED - the actual gap: suspending a tenant only ever changed a
// database row, nothing enforced it. A staff member already logged
// in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// suspension, and login() alone wasn't enough to close that window -
// only a fresh login attempt would have been blocked. Checking here,
// on every authenticated request, means suspension takes effect
// immediately regardless of how long ago the token was issued.
export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const header = req.header("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or invalid Authorization header");
  }

  const token = header.slice("Bearer ".length);

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch (err) {
    throw new UnauthorizedError("Invalid or expired token");
  }

  // platform_admin has tenantId: null by design - nothing to check.
  if (payload.tenantId) {
    const tenant = await Tenant.findByPk(payload.tenantId);
    if (!tenant || tenant.status !== "active") {
      throw new ForbiddenError(
        "Your company's account is currently suspended. Contact support to restore access.",
      );
    }
  }

  req.user = {
    id: payload.sub,
    tenantId: payload.tenantId,
    role: payload.role as any,
    scopeLevel: payload.scopeLevel,
    locationIds: payload.locationIds,
  };
  next();
}
