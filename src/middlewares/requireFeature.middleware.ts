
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

    // Trimmed comparison - defends against any hidden whitespace that
    // might creep into stored plan data (e.g. copy-pasted through
    // several tools), rather than relying on an exact string match.
    const normalizedFeatureKey = featureKey.trim();
    const hasFeature = features.some(
      (f) => String(f).trim() === normalizedFeatureKey,
    );

    if (!hasFeature) {
      throw new ForbiddenError(
        `Your current plan doesn't include this feature. Upgrade your plan to unlock it.`,
      );
    }

    next();
  };
}
