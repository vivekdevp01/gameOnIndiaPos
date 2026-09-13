// // import { Request, Response, NextFunction } from "express";
// // import { verifyAuthToken } from "../utils/jwt";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export function authenticate(req: Request, res: Response, next: NextFunction) {
// //   const header = req.header("authorization");
// //   if (!header || !header.startsWith("Bearer ")) {
// //     throw new UnauthorizedError("Missing or invalid Authorization header");
// //   }

// //   const token = header.slice("Bearer ".length);

// //   try {
// //     const payload = verifyAuthToken(token);
// //     req.user = {
// //       id: payload.sub,
// //       tenantId: payload.tenantId,
// //       role: payload.role as any,
// //       scopeLevel: payload.scopeLevel,
// //       locationIds: payload.locationIds,
// //     };
// //     next();
// //   } catch (err) {
// //     throw new UnauthorizedError("Invalid or expired token");
// //   }
// // }

// import { Request, Response, NextFunction } from "express";
// import { verifyAuthToken } from "../utils/jwt";
// import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
// import Tenant from "../db/models/tenant";

// // FIXED - the actual gap: suspending a tenant only ever changed a
// // database row, nothing enforced it. A staff member already logged
// // in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// // suspension, and login() alone wasn't enough to close that window -
// // only a fresh login attempt would have been blocked. Checking here,
// // on every authenticated request, means suspension takes effect
// // immediately regardless of how long ago the token was issued.
// export async function authenticate(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const header = req.header("authorization");
//   if (!header || !header.startsWith("Bearer ")) {
//     throw new UnauthorizedError("Missing or invalid Authorization header");
//   }

//   const token = header.slice("Bearer ".length);

//   let payload;
//   try {
//     payload = verifyAuthToken(token);
//   } catch (err) {
//     throw new UnauthorizedError("Invalid or expired token");
//   }

//   // platform_admin has tenantId: null by design - nothing to check.
//   if (payload.tenantId) {
//     const tenant = await Tenant.findByPk(payload.tenantId);
//     if (!tenant || tenant.status !== "active") {
//       throw new ForbiddenError(
//         "Your company's account is currently suspended. Contact support to restore access.",
//       );
//     }
//   }

//   req.user = {
//     id: payload.sub,
//     tenantId: payload.tenantId,
//     role: payload.role as any,
//     scopeLevel: payload.scopeLevel,
//     locationIds: payload.locationIds,
//   };
//   next();
// }

import { Request, Response, NextFunction } from "express";
import { verifyAuthToken } from "../utils/jwt";
import { UnauthorizedError, ForbiddenError } from "../utils/errors/app.error";
import Tenant from "../db/models/tenant";
import { getCachedTenant, setCachedTenant } from "../utils/tenantCache";

// FIXED - the actual gap: suspending a tenant only ever changed a
// database row, nothing enforced it. A staff member already logged
// in kept full access for up to 12 hours (JWT_EXPIRES_IN) after
// suspension, and login() alone wasn't enough to close that window -
// only a fresh login attempt would have been blocked. Checking here,
// on every authenticated request, means suspension takes effect
// immediately regardless of how long ago the token was issued.
//
// PERFORMANCE FIX - this originally queried MySQL on every single
// authenticated request, which noticeably slowed the whole app down.
// A tenant's status/plan changes rarely, so this checks a short-lived
// in-memory cache first, only hitting the database on a miss.
// Suspending/reactivating/changing a tenant's plan explicitly
// invalidates their cache entry immediately, so the deliberate case
// stays instant; the 30s TTL is purely a backstop.
//
// EXTENDED - the cache now also carries isInternal and plan, not just
// status. requireFeature.middleware.ts (plan-based feature gating)
// reads the same cached tenant row this middleware already
// populates, rather than doing its own separate DB lookup.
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
    let tenantInfo = getCachedTenant(payload.tenantId);
    if (tenantInfo === null) {
      const tenant = await Tenant.findByPk(payload.tenantId);
      tenantInfo = {
        status: tenant?.status ?? "suspended",
        isInternal: tenant?.isInternal ?? false,
        plan: tenant?.plan ?? "starter",
      };
      setCachedTenant(payload.tenantId, tenantInfo);
    }
    if (tenantInfo.status !== "active") {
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
