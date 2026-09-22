// src/controllers/deviceFirmware.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import deviceFirmwareService from "../services/deviceFirmware.service";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, userId: req.user!.id, role: req.user!.role };
}

export async function uploadFirmwareHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const file = req.file;
  if (!file) throw new BadRequestError("A firmware file is required");
  if (!req.body.version)
    throw new BadRequestError("A version string is required");

  const firmware = await deviceFirmwareService.uploadNewVersion(
    creator,
    req.body.version,
    file,
  );
  res.status(StatusCodes.CREATED).json({
    message: "Firmware version uploaded and set as current",
    data: firmware,
    success: true,
  });
}

export async function listFirmwareHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  requireCreatorContext(req);
  const versions = await deviceFirmwareService.listVersions();
  res.status(StatusCodes.OK).json({
    message: "Firmware versions found successfully",
    data: versions,
    success: true,
  });
}

export async function getCurrentFirmwareHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  requireCreatorContext(req);
  const current = await deviceFirmwareService.getCurrent();
  res.status(StatusCodes.OK).json({
    message: "Current firmware version retrieved",
    data: current,
    success: true,
  });
}

// NEW - manual rollback/re-activation of an already-uploaded version.
export async function setCurrentFirmwareHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const firmware = await deviceFirmwareService.setCurrentVersion(
    creator,
    req.params.id,
  );
  res.status(StatusCodes.OK).json({
    message: "Current firmware version updated",
    data: firmware,
    success: true,
  });
}

export async function deleteFirmwareVersionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await deviceFirmwareService.deleteVersion(
    creator,
    req.params.id,
  );
  res.status(StatusCodes.OK).json({
    message: `Firmware version "${result.version}" deleted`,
    data: result,
    success: true,
  });
}
