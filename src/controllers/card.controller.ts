import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import cardService from "../services/card.service";
import {
  IssueCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
} from "../dto/card.dto";
import { RechargeCardDTO } from "../dto/wallet.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function lookupCardByRfidHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireCreatorContext(req).tenantId;
  const card = await cardService.lookupByRfid(tenantId, req.params.rfidUid);

  res.status(StatusCodes.OK).json({
    message: "Card found successfully",
    data: card,
    success: true,
  });
}

export async function issueCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const card = await cardService.issueCard(creator, req.body as IssueCardDTO);

  res.status(StatusCodes.CREATED).json({
    message: "Card issued successfully",
    data: card,
    success: true,
  });
}

export async function reissueCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const card = await cardService.reissueCard(
    creator,
    req.body as ReissueCardDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message:
      "Card reissued successfully - balance carried over from the old card",
    data: card,
    success: true,
  });
}

export async function rechargeCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.recharge(
    creator,
    req.params.id,
    req.body as RechargeCardDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Card recharged successfully",
    data: result,
    success: true,
  });
}

export async function getTransactionHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireCreatorContext(req).tenantId;
  const history = await cardService.getTransactionHistory(
    tenantId,
    req.params.id,
  );

  res.status(StatusCodes.OK).json({
    message: "Transaction history found successfully",
    data: history,
    success: true,
  });
}

export async function registerCustomerWithCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.registerCustomerWithCard(
    creator,
    req.body as RegisterCustomerWithCardDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Customer and card registered successfully",
    data: result,
    success: true,
  });
}
