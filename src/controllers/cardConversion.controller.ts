import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import cardConversionService, {
  ConvCreator,
} from "../services/cardConversion.service";
import permissionsService from "../services/permissions.service";
import {
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
} from "../utils/errors/app.error";
import type { ConversionInputBody } from "../dto/cardMoney.dto";

function creatorOf(req: Request): ConvCreator {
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

async function hasPermission(c: ConvCreator, key: string) {
  if (c.role === "tenant_super_admin") return true;
  const { permissions } = await permissionsService.getMyPermissions(
    c.tenantId,
    c.role,
    c.userId,
  );
  return permissions.includes(key);
}

export async function getConversionContextHandler(req: Request, res: Response) {
  const c = creatorOf(req);
  const cardId = qs(req.query.cardId);
  const locationId = qs(req.query.locationId);
  if (!cardId || !locationId)
    throw new BadRequestError("cardId and locationId are required");
  const data = await cardConversionService.getContext(c, cardId, locationId);
  res
    .status(StatusCodes.OK)
    .json({ message: "Conversion context", data, success: true });
}

export async function previewConversionHandler(req: Request, res: Response) {
  const c = creatorOf(req);
  const data = await cardConversionService.preview(
    c,
    req.params.cardId,
    req.body as ConversionInputBody,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Conversion preview", data, success: true });
}

export async function convertHandler(req: Request, res: Response) {
  const c = creatorOf(req);
  const data = await cardConversionService.convert(
    c,
    req.params.cardId,
    req.body as ConversionInputBody,
  );
  res.status(data.duplicate ? StatusCodes.OK : StatusCodes.CREATED).json({
    message: data.duplicate ? "Conversion was already recorded" : "Converted",
    data,
    success: true,
  });
}

export async function reverseConversionHandler(req: Request, res: Response) {
  const c = creatorOf(req);
  const data = await cardConversionService.reverse(
    c,
    req.params.id,
    req.body.reason,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Conversion reversed", data, success: true });
}

export async function listConversionsHandler(req: Request, res: Response) {
  const c = creatorOf(req);
  const data = await cardConversionService.list(c, req.query as any);
  res
    .status(StatusCodes.OK)
    .json({ message: "Conversions", data, success: true });
}

/** Anyone who can convert or configure may read the rates (the screen needs them). */
export async function getConversionRatesHandler(req: Request, res: Response) {
  const c = creatorOf(req);
  if (
    !(await hasPermission(c, "conversion.execute")) &&
    !(await hasPermission(c, "conversion.configure"))
  ) {
    throw new ForbiddenError(
      "You don't have permission to view conversion rates",
    );
  }
  const locationId = qs(req.query.locationId) ?? null;
  if (
    locationId &&
    c.role !== "tenant_super_admin" &&
    !c.locationIds.includes(locationId)
  ) {
    throw new ForbiddenError("You can only view your own branch");
  }
  const data = await cardConversionService.getRatesForSettings(
    c.tenantId,
    locationId,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Conversion rates", data, success: true });
}

/**
 * Owner: any scope (TENANT default or any branch). Manager: only their own
 * branch's override, and only with "conversion.configure".
 */
async function assertCanConfigure(c: ConvCreator, scope: string) {
  if (c.role === "tenant_super_admin") return;
  if (scope === "TENANT") {
    throw new ForbiddenError(
      "Only the owner can change the default rates for all branches",
    );
  }
  if (!c.locationIds.includes(scope)) {
    throw new ForbiddenError("You can only change rates for your own branch");
  }
  if (!(await hasPermission(c, "conversion.configure"))) {
    throw new ForbiddenError(
      "You don't have permission to change conversion rates",
    );
  }
}

export async function setConversionRateHandler(req: Request, res: Response) {
  const c = creatorOf(req);
  const { scope, ...rest } = req.body;
  await assertCanConfigure(c, scope);
  const data = await cardConversionService.setRate(c, scope, rest);
  res
    .status(StatusCodes.OK)
    .json({ message: "Conversion rate saved", data, success: true });
}

export async function removeConversionBranchRateHandler(
  req: Request,
  res: Response,
) {
  const c = creatorOf(req);
  await assertCanConfigure(c, req.params.locationId);
  const from = qs(req.query.from);
  const to = qs(req.query.to);
  if (
    !["ticket", "bonus", "main"].includes(from ?? "") ||
    !["ticket", "bonus", "main"].includes(to ?? "")
  ) {
    throw new BadRequestError("from and to are required");
  }
  const data = await cardConversionService.removeBranchRate(
    c,
    req.params.locationId,
    from as any,
    to as any,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Branch rate removed", data, success: true });
}
