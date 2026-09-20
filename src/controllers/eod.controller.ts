// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import eodService from "../services/eod.service";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   if (!req.user?.tenantId) throw new UnauthorizedError("No tenant context");
//   return {
//     tenantId: req.user.tenantId,
//     role: req.user.role,
//     locationIds: req.user.locationIds,
//   };
// }

// export async function getEODSummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const startDate = req.query.startDate as string;
//   if (!startDate) {
//     return res
//       .status(StatusCodes.BAD_REQUEST)
//       .json({ message: "startDate is required", success: false });
//   }

//   const summary = await eodService.getEODSummary(creator, {
//     locationId: req.query.locationId as string | undefined,
//     startDate,
//     endDate: req.query.endDate as string | undefined,
//     compareToPrevious: req.query.compareToPrevious === "true",
//   });

//   res.status(StatusCodes.OK).json({
//     message: "EOD summary retrieved",
//     data: summary,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import eodService from "../services/eod.service";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  if (!req.user?.tenantId) throw new UnauthorizedError("No tenant context");
  return {
    tenantId: req.user.tenantId,
    role: req.user.role,
    locationIds: req.user.locationIds,
  };
}

export async function getEODSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const startDate = req.query.startDate as string | undefined;
  // FIXED - was `return res.status(...).json(...)` here, which made
  // this function's return type Promise<Response | void> instead of
  // the Promise<void> Express's RequestHandler type expects - that's
  // exactly the overload-mismatch TypeScript was rejecting. Every
  // other handler in card.controller.ts throws instead of manually
  // building an error response, so this now matches that same
  // pattern - no early return, no res call until the very end.
  if (!startDate) {
    throw new BadRequestError("startDate is required");
  }

  const summary = await eodService.getEODSummary(creator, {
    locationId: req.query.locationId as string | undefined,
    startDate,
    endDate: req.query.endDate as string | undefined,
    compareToPrevious: req.query.compareToPrevious === "true",
  });

  res.status(StatusCodes.OK).json({
    message: "EOD summary retrieved",
    data: summary,
    success: true,
  });
}
