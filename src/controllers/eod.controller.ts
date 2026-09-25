// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import eodService from "../services/eod.service";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   if (!req.user?.tenantId) throw new UnauthorizedError("No tenant context");
// //   return {
// //     tenantId: req.user.tenantId,
// //     role: req.user.role,
// //     locationIds: req.user.locationIds,
// //   };
// // }

// // export async function getEODSummaryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const startDate = req.query.startDate as string;
// //   if (!startDate) {
// //     return res
// //       .status(StatusCodes.BAD_REQUEST)
// //       .json({ message: "startDate is required", success: false });
// //   }

// //   const summary = await eodService.getEODSummary(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     startDate,
// //     endDate: req.query.endDate as string | undefined,
// //     compareToPrevious: req.query.compareToPrevious === "true",
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "EOD summary retrieved",
// //     data: summary,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import eodService from "../services/eod.service";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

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
//   const startDate = req.query.startDate as string | undefined;
//   // FIXED - was `return res.status(...).json(...)` here, which made
//   // this function's return type Promise<Response | void> instead of
//   // the Promise<void> Express's RequestHandler type expects - that's
//   // exactly the overload-mismatch TypeScript was rejecting. Every
//   // other handler in card.controller.ts throws instead of manually
//   // building an error response, so this now matches that same
//   // pattern - no early return, no res call until the very end.
//   if (!startDate) {
//     throw new BadRequestError("startDate is required");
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
import redis from "../config/redis";

function requireCreatorContext(req: Request) {
  if (!req.user?.tenantId) throw new UnauthorizedError("No tenant context");
  return {
    tenantId: req.user.tenantId,
    role: req.user.role,
    locationIds: req.user.locationIds,
  };
}

// NEW - short-TTL cache-aside for the EOD summary, which runs several
// heavy aggregation queries over wallet_transactions. Deliberately
// the OPPOSITE tradeoff from the reader-gateway's device cache (long
// TTL + explicit invalidation): a recharge, a deduct, a reversal, a
// coupon redemption, and a dozen other write paths all touch
// wallet_transactions, so wiring an invalidation call into every one
// of them isn't practical here. Instead this relies purely on a
// short 15-second TTL - if multiple staff open/refresh the EOD
// dashboard within the same window, it collapses into ONE real query
// instead of one each, and after 15s the numbers are always fresh
// again regardless of what changed in between.
const EOD_CACHE_TTL_SECONDS = 15;

export async function getEODSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const startDate = req.query.startDate as string | undefined;
  if (!startDate) {
    throw new BadRequestError("startDate is required");
  }

  const locationId = req.query.locationId as string | undefined;
  const endDate = req.query.endDate as string | undefined;
  const compareToPrevious = req.query.compareToPrevious === "true";

  const cacheKey = `eod:${creator.tenantId}:${locationId ?? "all"}:${startDate}:${endDate ?? startDate}:${compareToPrevious}`;

  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      res.status(StatusCodes.OK).json({
        message: "EOD summary retrieved",
        data: JSON.parse(cached),
        success: true,
      });
      return;
    }
  } catch {
    // Redis unreachable - fall through to a normal DB computation below.
  }

  const summary = await eodService.getEODSummary(creator, {
    locationId,
    startDate,
    endDate,
    compareToPrevious,
  });

  try {
    await redis.set(
      cacheKey,
      JSON.stringify(summary),
      "EX",
      EOD_CACHE_TTL_SECONDS,
    );
  } catch {
    // Cache write failed - not fatal, response already computed correctly.
  }

  res.status(StatusCodes.OK).json({
    message: "EOD summary retrieved",
    data: summary,
    success: true,
  });
}
