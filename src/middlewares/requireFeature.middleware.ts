// // // // // middlewares/requireFeature.middleware.ts
// // // // //
// // // // // Blocks a route unless the requesting tenant's plan includes a
// // // // // specific feature. Internal tenants (your own company) always pass,
// // // // // regardless of what plan they're nominally on - isInternal means
// // // // // "exempt from every plan restriction", not just billing.
// // // // //
// // // // // Reads the SAME cached tenant row authenticate.middleware.ts already
// // // // // populated (status/isInternal/plan) - costs nothing extra on most
// // // // // requests. Only the plan's feature list needs its own lookup, cached
// // // // // separately since plans (not tenants) are the cache key there.
// // // // import { Request, Response, NextFunction } from "express";
// // // // import Plan from "../db/models/plan";
// // // // import {
// // // //   getCachedTenant,
// // // //   getCachedPlanFeatures,
// // // //   setCachedPlanFeatures,
// // // // } from "../utils/tenantCache";
// // // // import { ForbiddenError, UnauthorizedError } from "../utils/errors/app.error";

// // // // export function requireFeature(featureKey: string) {
// // // //   return async (req: Request, res: Response, next: NextFunction) => {
// // // //     // platform_admin (tenantId: null) never hits tenant-scoped
// // // //     // feature-gated routes at all - if this somehow got applied to a
// // // //     // platform route by mistake, fail loudly rather than silently
// // // //     // allowing or blocking.
// // // //     if (!req.user?.tenantId) {
// // // //       throw new UnauthorizedError("No tenant context on this request");
// // // //     }

// // // //     // authenticate.middleware.ts already ran before this (it's always
// // // //     // mounted first) and populated this cache - a cache miss here
// // // //     // would be unusual, but fall back to treating it as
// // // //     // feature-less rather than crashing if it somehow happens.
// // // //     const tenantInfo = getCachedTenant(req.user.tenantId);
// // // //     if (tenantInfo?.isInternal) {
// // // //       next();
// // // //       return;
// // // //     }

// // // //     const planId = tenantInfo?.plan;
// // // //     if (!planId) {
// // // //       throw new ForbiddenError(
// // // //         `This feature requires a plan that includes "${featureKey}".`,
// // // //       );
// // // //     }

// // // //     let features = getCachedPlanFeatures(planId);
// // // //     if (features === null) {
// // // //       const plan = await Plan.findByPk(planId);
// // // //       features = plan?.features ?? [];
// // // //       setCachedPlanFeatures(planId, features);
// // // //     }

// // // //     if (!features.includes(featureKey)) {
// // // //       throw new ForbiddenError(
// // // //         `Your current plan doesn't include this feature. Upgrade your plan to unlock it.`,
// // // //       );
// // // //     }

// // // //     next();
// // // //   };
// // // // }

// // // // middlewares/requireFeature.middleware.ts
// // // //
// // // // Blocks a route unless the requesting tenant's plan includes a
// // // // specific feature. Internal tenants (your own company) always pass,
// // // // regardless of what plan they're nominally on - isInternal means
// // // // "exempt from every plan restriction", not just billing.
// // // //
// // // // FIXED - this used to ONLY read from the cache populated by
// // // // authenticate.middleware.ts, with no fallback if that cache was
// // // // empty or out of sync. That's a fragile assumption: if the two
// // // // middleware files ever drift even slightly (very possible across
// // // // many rounds of edits), this middleware would silently treat every
// // // // tenant as having no plan at all, and reject every feature check
// // // // with a 403 - regardless of what's actually in the database. A
// // // // middleware should never assume a different middleware definitely
// // // // ran correctly before it; it should be self-sufficient. This now
// // // // falls back to a direct database lookup on a cache miss, exactly
// // // // like authenticate.middleware.ts does for itself, rather than
// // // // failing closed.
// // // import { Request, Response, NextFunction } from "express";
// // // import Tenant from "../db/models/tenant";
// // // import Plan from "../db/models/plan";
// // // import {
// // //   getCachedTenant,
// // //   setCachedTenant,
// // //   getCachedPlanFeatures,
// // //   setCachedPlanFeatures,
// // // } from "../utils/tenantCache";
// // // import {
// // //   ForbiddenError,
// // //   UnauthorizedError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";

// // // export function requireFeature(featureKey: string) {
// // //   return async (req: Request, res: Response, next: NextFunction) => {
// // //     // platform_admin (tenantId: null) never hits tenant-scoped
// // //     // feature-gated routes at all - if this somehow got applied to a
// // //     // platform route by mistake, fail loudly rather than silently
// // //     // allowing or blocking.
// // //     if (!req.user?.tenantId) {
// // //       throw new UnauthorizedError("No tenant context on this request");
// // //     }

// // //     let tenantInfo = getCachedTenant(req.user.tenantId);
// // //     if (tenantInfo === null) {
// // //       // Cache miss - don't assume this means "no plan", go check the
// // //       // database directly, same as authenticate.middleware.ts does.
// // //       const tenant = await Tenant.findByPk(req.user.tenantId);
// // //       if (!tenant) throw new NotFoundError("Tenant not found");
// // //       tenantInfo = {
// // //         status: tenant.status,
// // //         isInternal: tenant.isInternal,
// // //         plan: tenant.plan,
// // //       };
// // //       setCachedTenant(req.user.tenantId, tenantInfo);
// // //     }

// // //     if (tenantInfo.isInternal) {
// // //       next();
// // //       return;
// // //     }

// // //     const planId = tenantInfo.plan;
// // //     if (!planId) {
// // //       throw new ForbiddenError(
// // //         `This feature requires a plan that includes "${featureKey}".`,
// // //       );
// // //     }

// // //     let features = getCachedPlanFeatures(planId);
// // //     if (features === null) {
// // //       const plan = await Plan.findByPk(planId);
// // //       features = plan?.features ?? [];
// // //       setCachedPlanFeatures(planId, features);
// // //     }

// // //     if (!features.includes(featureKey)) {
// // //       throw new ForbiddenError(
// // //         `Your current plan doesn't include this feature. Upgrade your plan to unlock it.`,
// // //       );
// // //     }

// // //     next();
// // //   };
// // // }

// // // middlewares/requireFeature.middleware.ts
// // //
// // // TEMPORARY DEBUG VERSION - has extra console.log lines added,
// // // clearly marked below. Deploy this, try opening Expenses again, then
// // // check your Railway logs (Railway dashboard -> your service ->
// // // Deployments -> View Logs, or `railway logs` in the CLI) right after
// // // the 403 happens. Copy the "[requireFeature DEBUG]" lines back and
// // // I'll tell you exactly what's wrong. Once fixed, swap back to the
// // // clean version (just remove the 4 console.log lines marked below).
// // import { Request, Response, NextFunction } from "express";
// // import Tenant from "../db/models/tenant";
// // import Plan from "../db/models/plan";
// // import {
// //   getCachedTenant,
// //   setCachedTenant,
// //   getCachedPlanFeatures,
// //   setCachedPlanFeatures,
// // } from "../utils/tenantCache";
// // import {
// //   ForbiddenError,
// //   UnauthorizedError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";

// // export function requireFeature(featureKey: string) {
// //   return async (req: Request, res: Response, next: NextFunction) => {
// //     if (!req.user?.tenantId) {
// //       throw new UnauthorizedError("No tenant context on this request");
// //     }

// //     let tenantInfo = getCachedTenant(req.user.tenantId);
// //     // DEBUG LINE 1
// //     console.log(
// //       `[requireFeature DEBUG] feature="${featureKey}" tenantId=${req.user.tenantId} cacheHit=${tenantInfo !== null}`,
// //     );

// //     if (tenantInfo === null) {
// //       const tenant = await Tenant.findByPk(req.user.tenantId);
// //       if (!tenant) throw new NotFoundError("Tenant not found");
// //       tenantInfo = {
// //         status: tenant.status,
// //         isInternal: tenant.isInternal,
// //         plan: tenant.plan,
// //       };
// //       setCachedTenant(req.user.tenantId, tenantInfo);
// //     }

// //     // DEBUG LINE 2
// //     console.log(
// //       `[requireFeature DEBUG] tenantInfo=${JSON.stringify(tenantInfo)}`,
// //     );

// //     if (tenantInfo.isInternal) {
// //       next();
// //       return;
// //     }

// //     const planId = tenantInfo.plan;
// //     if (!planId) {
// //       throw new ForbiddenError(
// //         `This feature requires a plan that includes "${featureKey}".`,
// //       );
// //     }

// //     let features = getCachedPlanFeatures(planId);
// //     // DEBUG LINE 3
// //     console.log(
// //       `[requireFeature DEBUG] planId="${planId}" cachedFeatures=${features === null ? "MISS" : JSON.stringify(features)}`,
// //     );

// //     if (features === null) {
// //       const plan = await Plan.findByPk(planId);
// //       features = plan?.features ?? [];
// //       setCachedPlanFeatures(planId, features);
// //     }

// //     // DEBUG LINE 4
// //     console.log(
// //       `[requireFeature DEBUG] finalFeatures=${JSON.stringify(features)} includesKey=${features.includes(featureKey)}`,
// //     );

// //     if (!features.includes(featureKey)) {
// //       throw new ForbiddenError(
// //         `Your current plan doesn't include this feature. Upgrade your plan to unlock it.`,
// //       );
// //     }

// //     next();
// //   };
// // }

// // middlewares/requireFeature.middleware.ts
// //
// // TEMPORARY DEBUG VERSION - still has the console.log lines from
// // before, clearly marked below, PLUS the actual fix applied. Deploy
// // this, try Expenses again, check your logs to confirm
// // includesKey=true now. Once confirmed working, tell me and I'll give
// // you the final clean version with the debug logs removed.
// import { Request, Response, NextFunction } from "express";
// import Tenant from "../db/models/tenant";
// import Plan from "../db/models/plan";
// import {
//   getCachedTenant,
//   setCachedTenant,
//   getCachedPlanFeatures,
//   setCachedPlanFeatures,
// } from "../utils/tenantCache";
// import {
//   ForbiddenError,
//   UnauthorizedError,
//   NotFoundError,
// } from "../utils/errors/app.error";

// export function requireFeature(featureKey: string) {
//   return async (req: Request, res: Response, next: NextFunction) => {
//     if (!req.user?.tenantId) {
//       throw new UnauthorizedError("No tenant context on this request");
//     }

//     let tenantInfo = getCachedTenant(req.user.tenantId);
//     // DEBUG LINE 1
//     console.log(
//       `[requireFeature DEBUG] feature="${featureKey}" tenantId=${req.user.tenantId} cacheHit=${tenantInfo !== null}`,
//     );

//     if (tenantInfo === null) {
//       const tenant = await Tenant.findByPk(req.user.tenantId);
//       if (!tenant) throw new NotFoundError("Tenant not found");
//       tenantInfo = {
//         status: tenant.status,
//         isInternal: tenant.isInternal,
//         plan: tenant.plan,
//       };
//       setCachedTenant(req.user.tenantId, tenantInfo);
//     }

//     // DEBUG LINE 2
//     console.log(
//       `[requireFeature DEBUG] tenantInfo=${JSON.stringify(tenantInfo)}`,
//     );

//     if (tenantInfo.isInternal) {
//       next();
//       return;
//     }

//     const planId = tenantInfo.plan;
//     if (!planId) {
//       throw new ForbiddenError(
//         `This feature requires a plan that includes "${featureKey}".`,
//       );
//     }

//     let features = getCachedPlanFeatures(planId);
//     // DEBUG LINE 3
//     console.log(
//       `[requireFeature DEBUG] planId="${planId}" cachedFeatures=${features === null ? "MISS" : JSON.stringify(features)}`,
//     );

//     if (features === null) {
//       const plan = await Plan.findByPk(planId);
//       features = plan?.features ?? [];
//       setCachedPlanFeatures(planId, features);
//     }

//     // FIXED - a visibly-identical feature key was failing this check
//     // despite clearly being present in the array, per the debug logs.
//     // The most likely cause is a hidden character (invisible
//     // whitespace, a non-standard space) that crept into either the
//     // stored plan data or the key passed to requireFeature() somewhere
//     // along the way - trimming both sides before comparing closes
//     // this regardless of exactly where it came from.
//     const normalizedFeatureKey = featureKey.trim();
//     const hasFeature = features.some(
//       (f) => String(f).trim() === normalizedFeatureKey,
//     );

//     // DEBUG LINE 4 - now shows both the old (exact) and new (trimmed)
//     // comparison results, so we can confirm this was really the fix
//     console.log(
//       `[requireFeature DEBUG] finalFeatures=${JSON.stringify(features)} oldIncludesKey=${features.includes(featureKey)} newTrimmedMatch=${hasFeature}`,
//     );

//     if (!hasFeature) {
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
// IMPORTANT - always apply this directly on the specific route it
// protects (e.g. router.get("/path", requireFeature("key"), handler)),
// never as a router-wide router.use(requireFeature("key")) on a
// router that might share its mount path with another router in
// index.router.ts. A router-wide .use() runs for every request
// entering that router instance, regardless of which router actually
// owns the matching route - this caused a real production bug where
// a request meant for a different, sibling router (sharing the same
// "/reports" base path) was being rejected for the wrong feature
// entirely, before ever reaching its real destination.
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
