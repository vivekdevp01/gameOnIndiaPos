import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import promoSlideService from "../services/promoSlide.service";
import {
  CreatePromoSlideDTO,
  UpdatePromoSlideDTO,
} from "../dto/promoSlide.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

// Same pattern as announcement.controller.ts's requireCreatorContext
// - tenantId is typed string | null on req.user, so this narrows it
// before use rather than asserting it's always a string.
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

export async function createPromoSlideHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const slide = await promoSlideService.create(
    requireCreatorContext(req),
    req.body as CreatePromoSlideDTO,
  );
  res.status(StatusCodes.CREATED).json({
    message: "Carousel slide created",
    data: slide,
    success: true,
  });
}

export async function listPromoSlidesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const slides = await promoSlideService.list(requireCreatorContext(req));
  res.status(StatusCodes.OK).json({
    message: "Carousel slides retrieved",
    data: slides,
    success: true,
  });
}

export async function updatePromoSlideHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const slide = await promoSlideService.update(
    requireCreatorContext(req),
    req.params.id,
    req.body as UpdatePromoSlideDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Carousel slide updated",
    data: slide,
    success: true,
  });
}

export async function deletePromoSlideHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  await promoSlideService.remove(requireCreatorContext(req), req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Carousel slide deleted",
    data: null,
    success: true,
  });
}
