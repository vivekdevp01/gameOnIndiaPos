// controllers/legacyMigration.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import legacyMigrationService from "../services/legacyMigration.service";
import legacyMigrationReportService from "../services/legacyMigrationReport.service";
import cardService from "../services/card.service";
import { UnauthorizedError } from "../utils/errors/app.error";
import {
  LegacyAdditionalDTO,
  LegacyApprovalDTO,
  LegacyManualDTO,
  LegacyPreviewDTO,
  LegacySendOtpDTO,
  LegacySettingsDTO,
  LegacyVerifyOtpDTO,
} from "../dto/legacyMigration.dto";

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

const ok = (
  res: Response,
  message: string,
  data: unknown,
  code = StatusCodes.OK,
) => res.status(code).json({ message, data, success: true });

export async function getLegacySettingsHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  ok(
    res,
    "Legacy migration settings",
    await legacyMigrationService.getSettingsPublic(c.tenantId),
  );
}

export async function updateLegacySettingsHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  ok(
    res,
    "Legacy migration settings saved",
    await legacyMigrationService.updateSettings(
      c,
      req.body as LegacySettingsDTO,
    ),
  );
}

// Tiny status the POS reads to decide which migration screen to show.
export async function getLegacyStatusHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  const eff = await legacyMigrationService.getEffective(c.tenantId);
  ok(res, "Legacy migration status", {
    mode: eff.mode,
    maxCards: eff.maxCards,
    manualAllowed:
      eff.manualRoles.includes(c.role) &&
      ["tenant_super_admin", "location_admin"].includes(c.role),
  });
}

export async function previewLegacyHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  ok(
    res,
    "Migration code checked",
    await legacyMigrationService.preview(c, req.body as LegacyPreviewDTO),
  );
}

export async function sendLegacyOtpHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  ok(
    res,
    "OTP sent",
    await legacyMigrationService.sendOtp(c, req.body as LegacySendOtpDTO),
  );
}

export async function verifyLegacyOtpHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  ok(
    res,
    "OTP verified",
    await legacyMigrationService.verifyOtp(c, req.body as LegacyVerifyOtpDTO),
  );
}

export async function createLegacyApprovalHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  ok(
    res,
    "Approval recorded",
    await legacyMigrationService.createApproval(
      c,
      req.body as LegacyApprovalDTO,
    ),
  );
}

export async function migrateManualHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  ok(
    res,
    "Manual migration completed",
    await cardService.migrateLegacyManual(c, req.body as LegacyManualDTO),
    StatusCodes.CREATED,
  );
}

export async function migrateAdditionalHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  ok(
    res,
    "Old card added to the customer",
    await cardService.migrateAdditionalLegacy(
      c,
      req.params.cardId,
      req.body as LegacyAdditionalDTO,
    ),
    StatusCodes.CREATED,
  );
}

export async function legacyClaimsReportHandler(
  req: Request,
  res: Response,
  _n: NextFunction,
) {
  const c = requireCreatorContext(req);
  const q = req.query;
  const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  ok(
    res,
    "Legacy migration report",
    await legacyMigrationReportService.getClaimsReport(c, {
      locationId: str(q.locationId),
      startDate: str(q.startDate),
      endDate: str(q.endDate),
      page: q.page ? Number(q.page) : undefined,
      pageSize: q.pageSize ? Number(q.pageSize) : undefined,
      status: ["active", "voided", "all"].includes(String(q.status))
        ? (q.status as any)
        : undefined,
      kind: ["verified", "manual"].includes(String(q.kind))
        ? (q.kind as any)
        : undefined,
      needsReview: q.needsReview === "1" || q.needsReview === "true",
      search: str(q.search),
    }),
  );
}
