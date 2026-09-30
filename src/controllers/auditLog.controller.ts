import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import auditLogService from "../services/auditLog.service";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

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

export async function listAuditLogsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await auditLogService.listLogs(creator, {
    locationId: req.query.locationId as string | undefined,
    action: req.query.action as any,
    entityType: req.query.entityType as string | undefined,
    actorId: req.query.actorId as string | undefined,
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
    page,
    pageSize,
  });
  res.status(StatusCodes.OK).json({
    message: "Audit log retrieved",
    data: result.entries,
    pagination: result.pagination,
    success: true,
  });
}

// NEW - the actual gap. Exports genuinely happen entirely client-side
// (jsPDF/xlsx run in the browser) - the backend has no way to know a
// download just happened unless the frontend explicitly tells it.
// This is that endpoint: the frontend's logExport() helper (in
// hooks/auditLog.js) calls this right after a PDF/Excel download
// completes. Deliberately open to any authenticated staff member
// (not just super_admin/location_admin like the read-side is) -
// anyone who can VIEW a report should be able to have their own
// export of it logged; restricting the write side more tightly than
// the read side here would make no sense.
export async function createExportLogHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { entityType, summary, meta, entityId } = req.body;

  if (!entityType || !summary) {
    throw new BadRequestError("entityType and summary are required");
  }

  await auditLogService.log({
    tenantId: creator.tenantId,
    actorId: creator.userId,
    actorRole: creator.role,
    action: "export",
    entityType,
    entityId: entityId ?? null,
    summary,
    meta: meta ?? null,
    ipAddress: req.ip,
  });

  res.status(StatusCodes.CREATED).json({
    message: "Export logged",
    data: null,
    success: true,
  });
}
