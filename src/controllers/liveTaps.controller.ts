// NEW FILE - src/controllers/liveTaps.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import liveTapFeedService from "../services/liveTapFeed.service";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readIsoDate(value: unknown, name: string): Date | undefined {
  if (value === undefined || value === "") return undefined;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) {
    throw new BadRequestError(`${name} must be a valid date-time`);
  }
  return d;
}

export async function getLiveTapsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  const creator = {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };

  const startDate = req.query.startDate as string | undefined;
  const endDate = req.query.endDate as string | undefined;
  for (const d of [startDate, endDate]) {
    if (d !== undefined && !DATE_RE.test(d)) {
      throw new BadRequestError("Dates must look like 2026-10-19");
    }
  }

  const locationId = req.query.locationId as string | undefined;
  const deviceId = req.query.deviceId as string | undefined;
  for (const [name, v] of [
    ["locationId", locationId],
    ["deviceId", deviceId],
  ] as const) {
    if (v !== undefined && v !== "" && !UUID_RE.test(v)) {
      throw new BadRequestError(`${name} is not valid`);
    }
  }

  const limit = req.query.limit ? Number(req.query.limit) : undefined;
  if (limit !== undefined && (!Number.isFinite(limit) || limit < 1)) {
    throw new BadRequestError("limit must be a positive number");
  }

  const q =
    typeof req.query.q === "string" ? req.query.q.slice(0, 60) : undefined;

  const viewRaw = req.query.view as string | undefined;
  if (viewRaw && !["all", "customers", "party"].includes(viewRaw)) {
    throw new BadRequestError("view must be all, customers or party");
  }

  const result = await liveTapFeedService.getLiveTaps(creator, {
    startDate,
    endDate,
    locationId: locationId || undefined,
    deviceId: deviceId || undefined,
    q,
    includeStaffCards: req.query.includeStaffCards === "true",
    view: (viewRaw as "all" | "customers" | "party" | undefined) || undefined,
    limit,
    since: readIsoDate(req.query.since, "since"),
    before: readIsoDate(req.query.before, "before"),
  });

  // Live data - never let a browser or proxy hand back an old copy.
  res.setHeader("Cache-Control", "no-store");
  res.status(StatusCodes.OK).json({
    message: "Live taps retrieved successfully",
    data: result,
    success: true,
  });
}
