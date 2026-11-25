// // src/controllers/loginLog.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import loginLogService from "../services/loginLog.service";
// import { UnauthorizedError } from "../utils/errors/app.error";

// export async function listLoginLogsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const user = req.user;
//   if (!user) throw new UnauthorizedError("Not authenticated");

//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;

//   const result = await loginLogService.list(
//     {
//       id: user.id,
//       tenantId: user.tenantId,
//       role: user.role,
//       scopeLevel: user.scopeLevel,
//       locationIds: user.locationIds,
//     },
//     {
//       page,
//       pageSize,
//       tenantId: req.query.tenantId as string | undefined,
//       locationId: req.query.locationId as string | undefined,
//     },
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Login activity retrieved",
//     data: result.logs,
//     pagination: result.pagination,
//     // NEW - was computed by the service but never actually forwarded
//     // to the client - the subtitle text ("kept for X days") on the
//     // frontend was silently always blank because of this.
//     retentionDays: result.retentionDays,
//     success: true,
//   });
// }

// src/controllers/loginLog.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import loginLogService from "../services/loginLog.service";
import { UnauthorizedError } from "../utils/errors/app.error";

export async function listLoginLogsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const user = req.user;
  if (!user) throw new UnauthorizedError("Not authenticated");

  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;

  const result = await loginLogService.list(
    {
      id: user.id,
      tenantId: user.tenantId,
      role: user.role,
      scopeLevel: user.scopeLevel,
      locationIds: user.locationIds,
    },
    {
      page,
      pageSize,
      tenantId: req.query.tenantId as string | undefined,
      locationId: req.query.locationId as string | undefined,
      view: req.query.view === "security" ? "security" : "activity",
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
    },
  );

  res.status(StatusCodes.OK).json({
    message: "Login activity retrieved",
    data: result.logs,
    pagination: result.pagination,
    // NEW - was computed by the service but never actually forwarded
    // to the client - the subtitle text ("kept for X days") on the
    // frontend was silently always blank because of this.
    retentionDays: result.retentionDays,
    success: true,
  });
}
