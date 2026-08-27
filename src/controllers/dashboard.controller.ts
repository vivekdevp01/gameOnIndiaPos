// // src/controllers/dashboard.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import dashboardService from "../services/dashboard.service";
// import { cashierDashboardQuerySchema } from "../dto/report.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function getSuperAdminDashboardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   // Optional - a YYYY-MM-DD string. Omitted entirely means "today,"
//   // live-updating through the day. No schema validation needed here
//   // beyond the type cast - an invalid date string just falls through
//   // to new Date() producing Invalid Date, which naturally returns an
//   // empty range rather than crashing.
//   const date = typeof req.query.date === "string" ? req.query.date : undefined;
//   const result = await dashboardService.getSuperAdminDashboard(creator, date);

//   res.status(StatusCodes.OK).json({
//     message: "Dashboard retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getStoreManagerDashboardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const date = typeof req.query.date === "string" ? req.query.date : undefined;
//   const result = await dashboardService.getStoreManagerDashboard(creator, date);

//   res.status(StatusCodes.OK).json({
//     message: "Dashboard retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getAiInsightsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await dashboardService.getAiInsights(creator);

//   res.status(StatusCodes.OK).json({
//     message: "Insights retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// // Powers CashierPOS.jsx's own till-screen dashboard (useCashierDashboard) -
// // open to cashiers too, unlike the two admin-level dashboards above.
// // Deliberately NOT date-parameterized - a cashier is always working
// // the current live shift, never reviewing a past day from this screen.
// export async function getCashierDashboardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = cashierDashboardQuerySchema.parse(req.query);
//   const result = await dashboardService.getCashierDashboard(
//     creator,
//     query.locationId,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Cashier dashboard retrieved successfully",
//     data: result,
//     success: true,
//   });
// }
// src/controllers/dashboard.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import dashboardService from "../services/dashboard.service";
import { cashierDashboardQuerySchema } from "../dto/report.dto";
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

export async function getSuperAdminDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  // Optional - a YYYY-MM-DD string. Omitted entirely means "today,"
  // live-updating through the day. No schema validation needed here
  // beyond the type cast - an invalid date string just falls through
  // to new Date() producing Invalid Date, which naturally returns an
  // empty range rather than crashing.
  const date = typeof req.query.date === "string" ? req.query.date : undefined;
  // Optional - the branch currently selected in the dashboard's
  // branch filter. Scopes VIP list, Top Spenders, Upcoming Bookings,
  // and Top Packages to that one branch instead of the whole tenant.
  const locationId =
    typeof req.query.locationId === "string" ? req.query.locationId : undefined;
  const result = await dashboardService.getSuperAdminDashboard(
    creator,
    date,
    locationId,
  );

  res.status(StatusCodes.OK).json({
    message: "Dashboard retrieved successfully",
    data: result,
    success: true,
  });
}

export async function getStoreManagerDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const date = typeof req.query.date === "string" ? req.query.date : undefined;
  const result = await dashboardService.getStoreManagerDashboard(creator, date);

  res.status(StatusCodes.OK).json({
    message: "Dashboard retrieved successfully",
    data: result,
    success: true,
  });
}

export async function getAiInsightsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await dashboardService.getAiInsights(creator);

  res.status(StatusCodes.OK).json({
    message: "Insights retrieved successfully",
    data: result,
    success: true,
  });
}

// Powers CashierPOS.jsx's own till-screen dashboard (useCashierDashboard) -
// open to cashiers too, unlike the two admin-level dashboards above.
// Deliberately NOT date-parameterized - a cashier is always working
// the current live shift, never reviewing a past day from this screen.
export async function getCashierDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = cashierDashboardQuerySchema.parse(req.query);
  const result = await dashboardService.getCashierDashboard(
    creator,
    query.locationId,
  );

  res.status(StatusCodes.OK).json({
    message: "Cashier dashboard retrieved successfully",
    data: result,
    success: true,
  });
}
