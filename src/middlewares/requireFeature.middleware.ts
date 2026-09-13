// middlewares/requireFeature.middleware.ts
//
// Blocks a route unless the requesting tenant's plan includes a
// specific feature. Internal tenants (your own company) always pass,
// regardless of what plan they're nominally on - isInternal means
// "exempt from every plan restriction", not just billing.
//
// Reads the SAME cached tenant row authenticate.middleware.ts already
// populated (status/isInternal/plan) - costs nothing extra on most
// requests. Only the plan's feature list needs its own lookup, cached
// separately since plans (not tenants) are the cache key there.
import { Request, Response, NextFunction } from "express";
import Plan from "../db/models/plan";
import {
  getCachedTenant,
  getCachedPlanFeatures,
  setCachedPlanFeatures,
} from "../utils/tenantCache";
import { ForbiddenError, UnauthorizedError } from "../utils/errors/app.error";

export function requireFeature(featureKey: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // platform_admin (tenantId: null) never hits tenant-scoped
    // feature-gated routes at all - if this somehow got applied to a
    // platform route by mistake, fail loudly rather than silently
    // allowing or blocking.
    if (!req.user?.tenantId) {
      throw new UnauthorizedError("No tenant context on this request");
    }

    // authenticate.middleware.ts already ran before this (it's always
    // mounted first) and populated this cache - a cache miss here
    // would be unusual, but fall back to treating it as
    // feature-less rather than crashing if it somehow happens.
    const tenantInfo = getCachedTenant(req.user.tenantId);
    if (tenantInfo?.isInternal) {
      next();
      return;
    }

    const planId = tenantInfo?.plan;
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
