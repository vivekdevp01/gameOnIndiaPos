// src/controllers/offlineSync.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import offlineSyncService from "../services/offlineSync.service";
import { SyncOfflineQueueDTO } from "../dto/offlineSync.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function syncOfflineQueueHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await offlineSyncService.syncBatch(
    creator,
    req.body as SyncOfflineQueueDTO,
  );

  // Shape matches exactly what AppContext.jsx's existing sync()
  // already reads (data.synced) - no frontend change needed for
  // that part, it was just waiting for this endpoint to exist.
  res.status(StatusCodes.OK).json({
    message: `Synced ${result.synced} offline action(s)${result.flagged.length ? `, ${result.flagged.length} flagged for review` : ""}`,
    data: result,
    success: true,
  });
}

export async function listOfflineSyncLogsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const logs = await offlineSyncService.listLogs(creator, {
    locationId: req.query.locationId as string | undefined,
    status: req.query.status as "applied" | "flagged" | undefined,
  });

  res.status(StatusCodes.OK).json({
    message: "Offline sync logs retrieved successfully",
    data: logs,
    success: true,
  });
}
