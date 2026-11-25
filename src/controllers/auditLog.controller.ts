// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import auditLogService from "../services/auditLog.service";
// // import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return {
// //     tenantId,
// //     userId: req.user!.id,
// //     role: req.user!.role,
// //     locationIds: req.user!.locationIds,
// //   };
// // }

// // export async function listAuditLogsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   const result = await auditLogService.listLogs(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     action: req.query.action as any,
// //     entityType: req.query.entityType as string | undefined,
// //     actorId: req.query.actorId as string | undefined,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     page,
// //     pageSize,
// //   });
// //   res.status(StatusCodes.OK).json({
// //     message: "Audit log retrieved",
// //     data: result.entries,
// //     pagination: result.pagination,
// //     success: true,
// //   });
// // }

// // // NEW - the actual gap. Exports genuinely happen entirely client-side
// // // (jsPDF/xlsx run in the browser) - the backend has no way to know a
// // // download just happened unless the frontend explicitly tells it.
// // // This is that endpoint: the frontend's logExport() helper (in
// // // hooks/auditLog.js) calls this right after a PDF/Excel download
// // // completes. Deliberately open to any authenticated staff member
// // // (not just super_admin/location_admin like the read-side is) -
// // // anyone who can VIEW a report should be able to have their own
// // // export of it logged; restricting the write side more tightly than
// // // the read side here would make no sense.
// // export async function createExportLogHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { entityType, summary, meta, entityId } = req.body;

// //   if (!entityType || !summary) {
// //     throw new BadRequestError("entityType and summary are required");
// //   }

// //   await auditLogService.log({
// //     tenantId: creator.tenantId,
// //     actorId: creator.userId,
// //     actorRole: creator.role,
// //     action: "export",
// //     entityType,
// //     entityId: entityId ?? null,
// //     summary,
// //     meta: meta ?? null,
// //     ipAddress: req.ip,
// //   });

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Export logged",
// //     data: null,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import auditLogService from "../services/auditLog.service";
// import moneyAuditService from "../services/moneyAudit.service";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function listAuditLogsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await auditLogService.listLogs(creator, {
//     locationId: req.query.locationId as string | undefined,
//     action: req.query.action as any,
//     entityType: req.query.entityType as string | undefined,
//     actorId: req.query.actorId as string | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     page,
//     pageSize,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Audit log retrieved",
//     data: result.entries,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// // NEW - the actual gap. Exports genuinely happen entirely client-side
// // (jsPDF/xlsx run in the browser) - the backend has no way to know a
// // download just happened unless the frontend explicitly tells it.
// // This is that endpoint: the frontend's logExport() helper (in
// // hooks/auditLog.js) calls this right after a PDF/Excel download
// // completes. Deliberately open to any authenticated staff member
// // (not just super_admin/location_admin like the read-side is) -
// // anyone who can VIEW a report should be able to have their own
// // export of it logged; restricting the write side more tightly than
// // the read side here would make no sense.
// export async function createExportLogHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { entityType, summary, meta, entityId } = req.body;

//   if (!entityType || !summary) {
//     throw new BadRequestError("entityType and summary are required");
//   }

//   await auditLogService.log({
//     tenantId: creator.tenantId,
//     actorId: creator.userId,
//     actorRole: creator.role,
//     action: "export",
//     entityType,
//     entityId: entityId ?? null,
//     summary,
//     meta: meta ?? null,
//     ipAddress: req.ip,
//   });

//   res.status(StatusCodes.CREATED).json({
//     message: "Export logged",
//     data: null,
//     success: true,
//   });
// }

// // Money Audit feed (Super Admin only - enforced in the route AND the service).
// export async function listMoneyAuditHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const q = req.query;
//   const result = await moneyAuditService.list(
//     { tenantId: creator.tenantId, role: creator.role },
//     {
//       locationId: q.locationId as string | undefined,
//       actorId: q.actorId as string | undefined,
//       kind: q.kind as string | undefined,
//       q: q.q as string | undefined,
//       startDate: q.startDate as string | undefined,
//       endDate: q.endDate as string | undefined,
//       page: q.page ? Number(q.page) : undefined,
//       pageSize: q.pageSize ? Number(q.pageSize) : undefined,
//     },
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Money audit retrieved",
//     // entries + stats travel together in "data": the frontend api client
//     // keeps only data + pagination from the envelope.
//     data: { entries: result.entries, stats: result.stats },
//     pagination: result.pagination,
//     success: true,
//   });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import auditLogService from "../services/auditLog.service";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function listAuditLogsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await auditLogService.listLogs(creator, {
//     locationId: req.query.locationId as string | undefined,
//     action: req.query.action as any,
//     entityType: req.query.entityType as string | undefined,
//     actorId: req.query.actorId as string | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     page,
//     pageSize,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Audit log retrieved",
//     data: result.entries,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// // NEW - the actual gap. Exports genuinely happen entirely client-side
// // (jsPDF/xlsx run in the browser) - the backend has no way to know a
// // download just happened unless the frontend explicitly tells it.
// // This is that endpoint: the frontend's logExport() helper (in
// // hooks/auditLog.js) calls this right after a PDF/Excel download
// // completes. Deliberately open to any authenticated staff member
// // (not just super_admin/location_admin like the read-side is) -
// // anyone who can VIEW a report should be able to have their own
// // export of it logged; restricting the write side more tightly than
// // the read side here would make no sense.
// export async function createExportLogHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { entityType, summary, meta, entityId } = req.body;

//   if (!entityType || !summary) {
//     throw new BadRequestError("entityType and summary are required");
//   }

//   await auditLogService.log({
//     tenantId: creator.tenantId,
//     actorId: creator.userId,
//     actorRole: creator.role,
//     action: "export",
//     entityType,
//     entityId: entityId ?? null,
//     summary,
//     meta: meta ?? null,
//     ipAddress: req.ip,
//   });

//   res.status(StatusCodes.CREATED).json({
//     message: "Export logged",
//     data: null,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import auditLogService from "../services/auditLog.service";
import moneyAuditService from "../services/moneyAudit.service";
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
    purges: req.query.purges === "only" ? "only" : undefined,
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

// Money Audit feed (Super Admin only - enforced in the route AND the service).
export async function listMoneyAuditHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const q = req.query;
  const result = await moneyAuditService.list(
    { tenantId: creator.tenantId, role: creator.role },
    {
      locationId: q.locationId as string | undefined,
      actorId: q.actorId as string | undefined,
      kind: q.kind as string | undefined,
      q: q.q as string | undefined,
      startDate: q.startDate as string | undefined,
      endDate: q.endDate as string | undefined,
      page: q.page ? Number(q.page) : undefined,
      pageSize: q.pageSize ? Number(q.pageSize) : undefined,
    },
  );
  res.status(StatusCodes.OK).json({
    message: "Money audit retrieved",
    // entries + stats travel together in "data": the frontend api client
    // keeps only data + pagination from the envelope.
    data: { entries: result.entries, stats: result.stats },
    pagination: result.pagination,
    success: true,
  });
}
