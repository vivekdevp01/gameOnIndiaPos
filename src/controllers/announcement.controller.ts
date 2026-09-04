import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import announcementService from "../services/announcement.service";
import {
  CreateAnnouncementDTO,
  UpdateAnnouncementDTO,
} from "../dto/announcement.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

// Same pattern as automationRule.controller.ts's
// requireCreatorContext - req.user.tenantId is typed string | null
// (a platform_admin role isn't scoped to one tenant), so this has to
// actually check and narrow it before use, not just pull it straight
// off req.user like a guaranteed string.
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

export async function createAnnouncementHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const announcement = await announcementService.create(
    requireCreatorContext(req),
    req.body as CreateAnnouncementDTO,
  );
  res.status(StatusCodes.CREATED).json({
    message: "Announcement created",
    data: announcement,
    success: true,
  });
}

export async function listAnnouncementsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const announcements = await announcementService.list(
    requireCreatorContext(req),
  );
  res.status(StatusCodes.OK).json({
    message: "Announcements retrieved",
    data: announcements,
    success: true,
  });
}

export async function updateAnnouncementHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const announcement = await announcementService.update(
    requireCreatorContext(req),
    req.params.id,
    req.body as UpdateAnnouncementDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Announcement updated",
    data: announcement,
    success: true,
  });
}

export async function deleteAnnouncementHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  await announcementService.remove(requireCreatorContext(req), req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Announcement deleted",
    data: null,
    success: true,
  });
}
