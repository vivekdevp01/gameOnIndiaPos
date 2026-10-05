// src/controllers/party.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import partyService from "../services/party.service";
import { CreatePartyDTO, ListPartiesDTO, VoidPartyDTO } from "../dto/party.dto";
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

export async function createPartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const party = await partyService.createParty(
    creator,
    req.body as CreatePartyDTO,
  );
  res.status(StatusCodes.CREATED).json({
    message: `Party created - ${party.cardCount} card(s) issued`,
    data: party,
    success: true,
  });
}

export async function getPartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const party = await partyService.getParty(creator, req.params.id);
  res.status(StatusCodes.OK).json({ data: party, success: true });
}

export async function listPartiesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await partyService.listParties(
    creator,
    req.query as unknown as ListPartiesDTO,
  );
  res.status(StatusCodes.OK).json({ data: result, success: true });
}

export async function voidPartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await partyService.voidParty(
    creator,
    req.params.id,
    (req.body as VoidPartyDTO).reason,
  );
  res.status(StatusCodes.OK).json({
    message: "Party voided",
    data: result,
    success: true,
  });
}
