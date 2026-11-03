// src/controllers/keycard.controller.ts
// NEW (Reader Key Card). Thin HTTP layer - all rules live in keycard.service.ts.
// Super admin only (enforced again inside the service).
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import keycardService from "../services/keycard.service";
import {
  upsertKeycardSettingsSchema,
  planKeycardSchema,
  verifyKeycardSchema,
  confirmKeycardSchema,
  failKeycardSchema,
  lostKeycardSchema,
  erasePlanKeycardSchema,
  confirmEraseKeycardSchema,
} from "../dto/keycard.dto";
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

// Plans carry the sector keys - make sure nothing caches them.
function noStore(res: Response) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Pragma", "no-cache");
}

export async function getKeyStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = keycardService.getKeyStatus(requireCreatorContext(req));
  res.status(StatusCodes.OK).json({ data, success: true });
}

export async function getSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = await keycardService.getSettings(
    requireCreatorContext(req),
    req.params.locationId,
  );
  res.status(StatusCodes.OK).json({ data, success: true });
}

export async function upsertSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dto = upsertKeycardSettingsSchema.parse(req.body);
  noStore(res); // may contain a freshly generated init password
  const data = await keycardService.upsertSettings(
    requireCreatorContext(req),
    req.params.locationId,
    dto,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Key Card settings saved", data, success: true });
}

export async function planKeycardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dto = planKeycardSchema.parse(req.body);
  noStore(res);
  const data = await keycardService.createPlan(requireCreatorContext(req), dto);
  res
    .status(StatusCodes.CREATED)
    .json({ message: "Write plan ready", data, success: true });
}

export async function verifyKeycardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dto = verifyKeycardSchema.parse(req.body);
  const data = await keycardService.verify(
    requireCreatorContext(req),
    req.params.id,
    dto,
  );
  res.status(StatusCodes.OK).json({ data, success: true });
}

export async function confirmKeycardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dto = confirmKeycardSchema.parse(req.body);
  const data = await keycardService.confirm(
    requireCreatorContext(req),
    req.params.id,
    dto,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Key Card confirmed", data, success: true });
}

export async function failKeycardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dto = failKeycardSchema.parse(req.body);
  const data = await keycardService.fail(
    requireCreatorContext(req),
    req.params.id,
    dto,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Key Card marked failed", data, success: true });
}

export async function lostKeycardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dto = lostKeycardSchema.parse(req.body ?? {});
  const data = await keycardService.markLost(
    requireCreatorContext(req),
    req.params.id,
    dto,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Key Card marked lost", data, success: true });
}

export async function erasePlanKeycardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dto = erasePlanKeycardSchema.parse(req.body ?? {});
  noStore(res);
  const data = await keycardService.createErasePlan(
    requireCreatorContext(req),
    req.params.id,
    dto,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Erase plan ready", data, success: true });
}

export async function confirmEraseKeycardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dto = confirmEraseKeycardSchema.parse(req.body);
  const data = await keycardService.confirmErase(
    requireCreatorContext(req),
    req.params.id,
    dto,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Key Card erased", data, success: true });
}

export async function listKeycardsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const q = req.query;
  const data = await keycardService.list(requireCreatorContext(req), {
    locationId: typeof q.locationId === "string" ? q.locationId : undefined,
    status: typeof q.status === "string" ? q.status : undefined,
    limit:
      typeof q.limit === "string" ? Number(q.limit) || undefined : undefined,
  });
  res.status(StatusCodes.OK).json({ data, success: true });
}
