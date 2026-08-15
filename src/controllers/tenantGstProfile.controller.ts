import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import tenantGstProfileService from "../services/tenantGstProfile.service";
import {
  CreateGstProfileDTO,
  UpdateGstProfileDTO,
} from "../dto/tenantGstProfile.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, role: req.user!.role };
}

export async function listGstProfilesHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const data = await tenantGstProfileService.list(creator);
  res
    .status(StatusCodes.OK)
    .json({ message: "GST profiles found", data, success: true });
}

export async function listActiveGstProfilesHandler(
  req: Request,
  res: Response,
) {
  const creator = requireCreatorContext(req);
  const data = await tenantGstProfileService.listActive(creator);
  res
    .status(StatusCodes.OK)
    .json({ message: "Active GST profiles found", data, success: true });
}

export async function createGstProfileHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const data = await tenantGstProfileService.create(
    creator,
    req.body as CreateGstProfileDTO,
  );
  res
    .status(StatusCodes.CREATED)
    .json({ message: "GST profile created", data, success: true });
}

export async function updateGstProfileHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const data = await tenantGstProfileService.update(
    creator,
    req.params.id,
    req.body as UpdateGstProfileDTO,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "GST profile updated", data, success: true });
}

export async function deleteGstProfileHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  await tenantGstProfileService.remove(creator, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({ message: "GST profile deleted", success: true });
}

export async function activateGstProfileHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const data = await tenantGstProfileService.setActive(
    creator,
    req.params.id,
    true,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "GST profile activated", data, success: true });
}

export async function deactivateGstProfileHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const data = await tenantGstProfileService.setActive(
    creator,
    req.params.id,
    false,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "GST profile deactivated", data, success: true });
}
