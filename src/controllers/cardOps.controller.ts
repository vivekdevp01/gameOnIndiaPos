import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import cardOpsService from "../services/cardOps.service";
import deviceBulkRebootService from "../services/deviceBulkReboot.service";
import { UnauthorizedError } from "../utils/errors/app.error";

function ctx(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds ?? [],
  };
}
const ok = (res: Response, message: string, data: unknown) =>
  res.status(StatusCodes.OK).json({ message, data, success: true });

export async function searchAnyCardHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const { q, type, status, limit } = req.query as Record<
    string,
    string | undefined
  >;
  const data = await cardOpsService.searchAnyCard(ctx(req), q ?? "", {
    type,
    status,
    limit: limit ? Number(limit) : undefined,
  });
  ok(res, "Cards found", data);
}

export async function previewMergeHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Merge preview",
    await cardOpsService.previewMerge(ctx(req), req.body),
  );
}
export async function mergeByRfidHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Cards merged successfully",
    await cardOpsService.mergeByRfid(ctx(req), req.body),
  );
}
export async function previewMergeIntoNewHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Merge preview",
    await cardOpsService.previewMergeIntoNew(ctx(req), req.body),
  );
}
export async function mergeIntoNewHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Cards merged into the new card",
    await cardOpsService.mergeIntoNewCard(ctx(req), req.body),
  );
}
export async function replaceFaultyCardHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  ok(
    res,
    "Card replaced - the party bill is unchanged",
    await cardOpsService.replaceFaultyCard(ctx(req), req.body),
  );
}
export async function bulkRebootHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const data = await deviceBulkRebootService.requestBulkReboot(
    ctx(req),
    req.body,
  );
  ok(res, `Reboot requested for ${data.requested} reader(s)`, data);
}
export async function bulkCancelRebootHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const data = await deviceBulkRebootService.cancelBulkReboot(
    ctx(req),
    req.body.deviceIds,
  );
  ok(res, `Reboot cancelled for ${data.cancelled} reader(s)`, data);
}
