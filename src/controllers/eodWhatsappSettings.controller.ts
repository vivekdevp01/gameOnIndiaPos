import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import Location from "../db/models/location";
import eodEmailService from "../services/eodEmail.service";
import {
  UnauthorizedError,
  NotFoundError,
  ForbiddenError,
} from "../utils/errors/app.error";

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

function assertAccess(
  creator: ReturnType<typeof requireCreatorContext>,
  locationId: string,
) {
  if (
    creator.role !== "tenant_super_admin" &&
    !creator.locationIds.includes(locationId)
  ) {
    throw new ForbiddenError("You can only manage your own branch's settings");
  }
}

export async function getEodWhatsappSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId } = req.params;
  assertAccess(creator, locationId);

  const location = await Location.findOne({
    where: { id: locationId, tenantId: creator.tenantId },
  });
  if (!location) throw new NotFoundError("Location not found");

  res.status(StatusCodes.OK).json({
    message: "EOD WhatsApp settings retrieved",
    data: {
      eodWhatsappEnabled: location.eodWhatsappEnabled,
      eodWhatsappNumbers: location.eodWhatsappNumbers ?? [],
      eodEmailSendTime: location.eodEmailSendTime,
      eodEmailLastSentDate: location.eodEmailLastSentDate,
    },
    success: true,
  });
}

export async function updateEodWhatsappSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId } = req.params;
  assertAccess(creator, locationId);

  const location = await Location.findOne({
    where: { id: locationId, tenantId: creator.tenantId },
  });
  if (!location) throw new NotFoundError("Location not found");

  const { eodWhatsappEnabled, eodWhatsappNumbers } = req.body;

  await location.update({
    eodWhatsappEnabled: eodWhatsappEnabled ?? false,
    eodWhatsappNumbers: eodWhatsappNumbers ?? [],
  } as any);

  res.status(StatusCodes.OK).json({
    message: "EOD WhatsApp settings updated",
    data: {
      eodWhatsappEnabled: location.eodWhatsappEnabled,
      eodWhatsappNumbers: location.eodWhatsappNumbers,
    },
    success: true,
  });
}

export async function sendTestEodWhatsappHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId } = req.params;
  assertAccess(creator, locationId);

  const result = await eodEmailService.sendWhatsappTest(
    creator.tenantId,
    locationId,
  );

  res.status(StatusCodes.OK).json({
    message: `Test WhatsApp message sent to ${result.sentTo} number(s)`,
    data: result,
    success: true,
  });
}
