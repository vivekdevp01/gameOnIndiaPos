// src/controllers/platformRelease.controller.ts  (platform-admin endpoints)
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import appReleaseService from "../services/appRelease.service";
import {
  deleteReleaseSchema,
  importReleaseSchema,
  pauseSchema,
  policySchema,
  updateReleaseSchema,
} from "../dto/appUpdate.dto";

const uuid = z.string().uuid({ message: "Invalid id" });
const actor = (req: Request) => req.user!.id;
const ok = (
  res: Response,
  message: string,
  data: unknown,
  status = StatusCodes.OK,
) => res.status(status).json({ message, data, success: true });

const num = (v: unknown) =>
  v !== undefined && v !== "" && !isNaN(Number(v)) ? Number(v) : undefined;
const paged = (r: {
  entries: unknown[];
  page: number;
  pageSize: number;
  total: number;
}) => ({
  data: { entries: r.entries },
  pagination: {
    page: r.page,
    pageSize: r.pageSize,
    total: r.total,
    totalPages: Math.max(1, Math.ceil(r.total / r.pageSize)),
  },
});

export async function storageHandler(
  _req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(res, "Storage usage", await appReleaseService.storage());
}
export async function scanHandler(
  _req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(res, "Storage scanned", await appReleaseService.scan());
}
export async function importHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const b = importReleaseSchema.parse(req.body);
  ok(
    res,
    "Release imported as draft",
    await appReleaseService.importRelease(
      actor(req),
      b.version,
      b.verifyHash !== false,
    ),
    StatusCodes.CREATED,
  );
}
export async function listHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Releases",
    await appReleaseService.list(req.query.includeDeleted === "true"),
  );
}
export async function updateMetaHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const id = uuid.parse(req.params.id);
  ok(
    res,
    "Release updated",
    await appReleaseService.updateMeta(
      actor(req),
      id,
      updateReleaseSchema.parse(req.body),
    ),
  );
}
export async function publishHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Release published",
    await appReleaseService.publish(actor(req), uuid.parse(req.params.id)),
  );
}
export async function unpublishHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Release moved back to draft",
    await appReleaseService.unpublish(actor(req), uuid.parse(req.params.id)),
  );
}
export async function downloadLinkHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  res.setHeader("Cache-Control", "no-store");
  ok(
    res,
    "Download link created",
    await appReleaseService.downloadLink(actor(req), uuid.parse(req.params.id)),
  );
}
export async function deleteHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const b = deleteReleaseSchema.parse(req.body);
  const r = await appReleaseService.remove(
    actor(req),
    uuid.parse(req.params.id),
    b,
  );
  ok(
    res,
    r.r2Deleted
      ? "Release deleted and storage cleaned"
      : "Release deleted, but storage cleanup failed - run delete again to retry",
    r,
  );
}
export async function setTenantPolicyHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const tenantId = uuid.parse(req.params.tenantId);
  const r = await appReleaseService.setPolicy(
    actor(req),
    { tenantId },
    policySchema.parse(req.body),
  );
  ok(res, "Update policy saved", r);
}
export async function setBranchPolicyHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const tenantId = uuid.parse(req.params.tenantId);
  const locationId = uuid.parse(req.params.locationId);
  const r = await appReleaseService.setPolicy(
    actor(req),
    { tenantId, locationId },
    policySchema.parse(req.body),
  );
  ok(res, "Branch update policy saved", r);
}
export async function clearBranchPolicyHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const r = await appReleaseService.clearBranchOverride(
    actor(req),
    uuid.parse(req.params.tenantId),
    uuid.parse(req.params.locationId),
  );
  ok(
    res,
    r.removed
      ? "Branch override removed - it follows the tenant again"
      : "No override existed",
    r,
  );
}
export async function getSettingsHandler(
  _req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(res, "Update settings", await appReleaseService.getSettings());
}
export async function setPausedHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const b = pauseSchema.parse(req.body);
  ok(
    res,
    b.paused ? "All updates paused" : "Updates resumed",
    await appReleaseService.setPaused(actor(req), b.paused, b.pausedReason),
  );
}
export async function overviewHandler(
  _req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(res, "Update overview", await appReleaseService.overview());
}
export async function devicesHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const r = await appReleaseService.listDevices({
    tenantId: req.query.tenantId as string | undefined,
    locationId: req.query.locationId as string | undefined,
    version: req.query.version as string | undefined,
    status: req.query.status as string | undefined,
    stale: req.query.stale === "true",
    page: num(req.query.page),
    pageSize: num(req.query.pageSize),
  });
  res
    .status(StatusCodes.OK)
    .json({ message: "Devices", ...paged(r), success: true });
}
export async function eventsHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const r = await appReleaseService.listEvents({
    tenantId: req.query.tenantId as string | undefined,
    deviceId: req.query.deviceId as string | undefined,
    event: req.query.event as string | undefined,
    page: num(req.query.page),
    pageSize: num(req.query.pageSize),
  });
  res
    .status(StatusCodes.OK)
    .json({ message: "Update events", ...paged(r), success: true });
}
export async function auditHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const r = await appReleaseService.listAudit({
    page: num(req.query.page),
    pageSize: num(req.query.pageSize),
  });
  res
    .status(StatusCodes.OK)
    .json({ message: "Release audit", ...paged(r), success: true });
}
