// // middlewares/requireFeature.middleware.ts
// //
// // Blocks a route unless the requesting tenant's plan includes a
// // specific feature. Internal tenants (your own company) always pass,
// // regardless of what plan they're nominally on - isInternal means
// // "exempt from every plan restriction", not just billing.
// //
// // Reads the SAME cached tenant row authenticate.middleware.ts already
// // populated (status/isInternal/plan) - costs nothing extra on most
// // requests. Only the plan's feature list needs its own lookup, cached
// // separately since plans (not tenants) are the cache key there.
// import { Request, Response, NextFunction } from "express";
// import Plan from "../db/models/plan";
// import {
//   getCachedTenant,
//   getCachedPlanFeatures,
//   setCachedPlanFeatures,
// } from "../utils/tenantCache";
// import { ForbiddenError, UnauthorizedError } from "../utils/errors/app.error";

// export function requireFeature(featureKey: string) {
//   return async (req: Request, res: Response, next: NextFunction) => {
//     // platform_admin (tenantId: null) never hits tenant-scoped
//     // feature-gated routes at all - if this somehow got applied to a
//     // platform route by mistake, fail loudly rather than silently
//     // allowing or blocking.
//     if (!req.user?.tenantId) {
//       throw new UnauthorizedError("No tenant context on this request");
//     }

//     // authenticate.middleware.ts already ran before this (it's always
//     // mounted first) and populated this cache - a cache miss here
//     // would be unusual, but fall back to treating it as
//     // feature-less rather than crashing if it somehow happens.
//     const tenantInfo = getCachedTenant(req.user.tenantId);
//     if (tenantInfo?.isInternal) {
//       next();
//       return;
//     }

//     const planId = tenantInfo?.plan;
//     if (!planId) {
//       throw new ForbiddenError(
//         `This feature requires a plan that includes "${featureKey}".`,
//       );
//     }

//     let features = getCachedPlanFeatures(planId);
//     if (features === null) {
//       const plan = await Plan.findByPk(planId);
//       features = plan?.features ?? [];
//       setCachedPlanFeatures(planId, features);
//     }

//     if (!features.includes(featureKey)) {
//       throw new ForbiddenError(
//         `Your current plan doesn't include this feature. Upgrade your plan to unlock it.`,
//       );
//     }

//     next();
//   };
// }

// middlewares/requireFeature.middleware.ts
//
// Blocks a route unless the requesting tenant's plan includes a
// specific feature. Internal tenants (your own company) always pass,
// regardless of what plan they're nominally on - isInternal means
// "exempt from every plan restriction", not just billing.
//
// FIXED - this used to ONLY read from the cache populated by
// authenticate.middleware.ts, with no fallback if that cache was
// empty or out of sync. That's a fragile assumption: if the two
// middleware files ever drift even slightly (very possible across
// many rounds of edits), this middleware would silently treat every
// tenant as having no plan at all, and reject every feature check
// with a 403 - regardless of what's actually in the database. A
// middleware should never assume a different middleware definitely
// ran correctly before it; it should be self-sufficient. This now
// falls back to a direct database lookup on a cache miss, exactly
// like authenticate.middleware.ts does for itself, rather than
// failing closed.
import { Request, Response, NextFunction } from "express";
import Tenant from "../db/models/tenant";
import Plan from "../db/models/plan";
import {
  getCachedTenant,
  setCachedTenant,
  getCachedPlanFeatures,
  setCachedPlanFeatures,
} from "../utils/tenantCache";
import {
  ForbiddenError,
  UnauthorizedError,
  NotFoundError,
} from "../utils/errors/app.error";

export function requireFeature(featureKey: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // platform_admin (tenantId: null) never hits tenant-scoped
    // feature-gated routes at all - if this somehow got applied to a
    // platform route by mistake, fail loudly rather than silently
    // allowing or blocking.
    if (!req.user?.tenantId) {
      throw new UnauthorizedError("No tenant context on this request");
    }

    let tenantInfo = getCachedTenant(req.user.tenantId);
    if (tenantInfo === null) {
      // Cache miss - don't assume this means "no plan", go check the
      // database directly, same as authenticate.middleware.ts does.
      const tenant = await Tenant.findByPk(req.user.tenantId);
      if (!tenant) throw new NotFoundError("Tenant not found");
      tenantInfo = {
        status: tenant.status,
        isInternal: tenant.isInternal,
        plan: tenant.plan,
      };
      setCachedTenant(req.user.tenantId, tenantInfo);
    }

    if (tenantInfo.isInternal) {
      next();
      return;
    }

    const planId = tenantInfo.plan;
    if (!planId) {
      throw new ForbiddenError(
        `This feature requires a plan that includes "${featureKey}".`,
      );
    }

    let features = getCachedPlanFeatures(planId);
    if (features === null) {
      const plan = await Plan.findByPk(planId);
      features = plan?.features ?? [];
      setCachedPlanFeatures(planId, features);
    }

    if (!features.includes(featureKey)) {
      throw new ForbiddenError(
        `Your current plan doesn't include this feature. Upgrade your plan to unlock it.`,
      );
    }

    next();
  };
}
