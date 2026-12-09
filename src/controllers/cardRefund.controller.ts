import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import cardRefundService from "../services/cardRefund.service";
import permissionsService from "../services/permissions.service";
import {
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
} from "../utils/errors/app.error";
import type { RefundBalanceBody } from "../dto/cardMoney.dto";

export function refundCreator(req: Request) {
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

function qs(v: unknown): string | undefined {
  return typeof v === "string" && v ? v : undefined;
}

export async function getRefundContextHandler(req: Request, res: Response) {
  const creator = refundCreator(req);
  const cardId = qs(req.query.cardId);
  const locationId = qs(req.query.locationId);
  if (!cardId || !locationId) {
    throw new BadRequestError("cardId and locationId are required");
  }
  const data = await cardRefundService.getRefundContext(
    creator,
    cardId,
    locationId,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Refund context", data, success: true });
}

export async function refundBalanceHandler(req: Request, res: Response) {
  const creator = refundCreator(req);
  const body = req.body as RefundBalanceBody;

  // Closing the card wipes the customer link, so it also needs the existing
  // "reset card" permission - a refund permission alone isn't enough.
  if (body.closeCard && creator.role !== "tenant_super_admin") {
    const { permissions } = await permissionsService.getMyPermissions(
      creator.tenantId,
      creator.role,
      creator.userId,
    );
    if (!permissions.includes("cards.reset")) {
      throw new ForbiddenError(
        'Closing the card also needs the "cards.reset" permission',
      );
    }
  }

  const data = await cardRefundService.refundBalance(
    creator,
    req.params.cardId,
    body,
  );
  res.status(data.duplicate ? StatusCodes.OK : StatusCodes.CREATED).json({
    message: data.duplicate ? "Refund was already recorded" : "Refund recorded",
    data,
    success: true,
  });
}

export async function listRefundsHandler(req: Request, res: Response) {
  const creator = refundCreator(req);
  const data = await cardRefundService.list(creator, req.query as any);
  res.status(StatusCodes.OK).json({ message: "Refunds", data, success: true });
}

export async function getRefundHandler(req: Request, res: Response) {
  const creator = refundCreator(req);
  const data = await cardRefundService.get(creator, req.params.id);
  res.status(StatusCodes.OK).json({ message: "Refund", data, success: true });
}

export async function getRefundSettingsHandler(req: Request, res: Response) {
  const creator = refundCreator(req);
  const locationId = qs(req.query.locationId);
  if (!locationId) throw new BadRequestError("locationId is required");
  const data = await cardRefundService.getSettings(
    creator.tenantId,
    locationId,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Refund settings", data, success: true });
}

export async function setRefundSettingsHandler(req: Request, res: Response) {
  const creator = refundCreator(req);
  const { scope, maxRefundAmount } = req.body as {
    scope: string;
    maxRefundAmount: number | null;
  };
  const data = await cardRefundService.setSettings(
    creator,
    scope,
    maxRefundAmount,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Refund limit saved", data, success: true });
}

export async function removeRefundBranchOverrideHandler(
  req: Request,
  res: Response,
) {
  const creator = refundCreator(req);
  const data = await cardRefundService.removeBranchOverride(
    creator,
    req.params.locationId,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Branch limit removed", data, success: true });
}
