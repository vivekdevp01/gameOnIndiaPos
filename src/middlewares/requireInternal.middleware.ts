// middlewares/requireInternal.middleware.ts
//
// Stricter than requireFeature.middleware.ts - this doesn't check any
// plan at all. It blocks a route for every tenant except your own
// internal company (isInternal: true). No plan, not even Enterprise,
// unlocks this - it's not "upgrade to access", it's "not offered to
// any customer, period". Use this for tools genuinely built only for
// your own business (e.g. announcement.router.ts, promoSlide.router.ts),
// not for anything you'd ever sell as a premium tier - that's what
// requireFeature.middleware.ts is for.
import { Request, Response, NextFunction } from "express";
import { getCachedTenant } from "../utils/tenantCache";
import { ForbiddenError, UnauthorizedError } from "../utils/errors/app.error";

export async function requireInternal(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.user?.tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }

  // authenticate.middleware.ts already ran before this and populated
  // this cache - reused here rather than a separate DB lookup.
  const tenantInfo = getCachedTenant(req.user.tenantId);
  if (!tenantInfo?.isInternal) {
    throw new ForbiddenError("This feature is not available.");
  }

  next();
}
