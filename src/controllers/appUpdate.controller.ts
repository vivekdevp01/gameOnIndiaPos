// src/controllers/appUpdate.controller.ts  (POS-facing endpoints)
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import appUpdateService from "../services/appUpdate.service";
import { updateCheckSchema, updateReportSchema } from "../dto/appUpdate.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requester(req: Request) {
  if (!req.user) throw new UnauthorizedError("Not authenticated");
  return {
    id: req.user.id,
    tenantId: req.user.tenantId,
    role: req.user.role,
    scopeLevel: req.user.scopeLevel,
    locationIds: req.user.locationIds ?? [],
  };
}

// The public address the POS should use to reach the feed. Prefer the
// explicit variable; fall back to what the proxy told us about this request.
function publicBase(req: Request): string {
  const env = (process.env.
    BLIC_URL || "").trim().replace(/\/+$/, "");
  if (env) return env;
  const proto = String(req.get("x-forwarded-proto") || req.protocol)
    .split(",")[0]
    .trim();
  return `${proto}://${req.get("host")}`;
}

export async function checkUpdateHandler(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const body = updateCheckSchema.parse(req.body);
  const data = await appUpdateService.check(
    requester(req),
    body,
    publicBase(req),
  );
  res.setHeader("Cache-Control", "no-store");
  res
    .status(StatusCodes.OK)
    .json({ message: "Update check complete", data, success: true });
}

export async function reportUpdateHandler(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const body = updateReportSchema.parse(req.body);
  const data = await appUpdateService.report(requester(req), body);
  res.status(StatusCodes.OK).json({ message: "Recorded", data, success: true });
}

export async function updateFeedHandler(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const yml = await appUpdateService.feedYaml(String(req.params.ticket));
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "text/yaml; charset=utf-8");
  res.status(StatusCodes.OK).send(yml);
}
