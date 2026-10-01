import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import Location from "../db/models/location";
import cashDrawerEmailService from "../services/cashDrawerEmail.service";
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

export async function getCashDrawerWhatsappSettingsHandler(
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
    message: "Cash Drawer WhatsApp settings retrieved",
    data: {
      cashDrawerWhatsappEnabled: location.cashDrawerWhatsappEnabled,
      cashDrawerWhatsappNumbers: location.cashDrawerWhatsappNumbers ?? [],
      cashDrawerEmailSendTime: location.cashDrawerEmailSendTime,
      cashDrawerEmailLastSentDate: location.cashDrawerEmailLastSentDate,
    },
    success: true,
  });
}

export async function updateCashDrawerWhatsappSettingsHandler(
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

  const { cashDrawerWhatsappEnabled, cashDrawerWhatsappNumbers } = req.body;

  await location.update({
    cashDrawerWhatsappEnabled: cashDrawerWhatsappEnabled ?? false,
    cashDrawerWhatsappNumbers: cashDrawerWhatsappNumbers ?? [],
  } as any);

  res.status(StatusCodes.OK).json({
    message: "Cash Drawer WhatsApp settings updated",
    data: {
      cashDrawerWhatsappEnabled: location.cashDrawerWhatsappEnabled,
      cashDrawerWhatsappNumbers: location.cashDrawerWhatsappNumbers,
    },
    success: true,
  });
}

export async function sendTestCashDrawerWhatsappHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId } = req.params;
  assertAccess(creator, locationId);

  const result = await cashDrawerEmailService.sendWhatsappTest(
    creator.tenantId,
    locationId,
  );

  res.status(StatusCodes.OK).json({
    message: `Test WhatsApp message sent to ${result.sentTo} number(s)`,
    data: result,
    success: true,
  });
}
