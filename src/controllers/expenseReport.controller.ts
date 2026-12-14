// // // controllers/expenseReport.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import expenseReportService from "../services/expenseReport.service";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId: req.user!.id,
// //     role: req.user!.role,
// //     locationIds: req.user!.locationIds,
// //   };
// // }

// // export async function getExpenseReportHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId =
// //     typeof req.query.locationId === "string" ? req.query.locationId : undefined;
// //   const category =
// //     typeof req.query.category === "string" ? req.query.category : undefined;
// //   const startDate =
// //     typeof req.query.startDate === "string" ? req.query.startDate : undefined;
// //   const endDate =
// //     typeof req.query.endDate === "string" ? req.query.endDate : undefined;
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;

// //   const result = await expenseReportService.getExpenseReport(creator, {
// //     locationId,
// //     category,
// //     startDate,
// //     endDate,
// //     page,
// //     pageSize,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Expense report retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // controllers/expenseReport.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import expenseReportService from "../services/expenseReport.service";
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

// export async function getExpenseReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId =
//     typeof req.query.locationId === "string" ? req.query.locationId : undefined;
//   const category =
//     typeof req.query.category === "string" ? req.query.category : undefined;
//   const startDate =
//     typeof req.query.startDate === "string" ? req.query.startDate : undefined;
//   const endDate =
//     typeof req.query.endDate === "string" ? req.query.endDate : undefined;
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   // NEW - "gst" | "non_gst" | "no_bill". Any other/missing value is
//   // just ignored by the service (same "undefined = no filter" pattern
//   // every other query param here already follows), so an older
//   // frontend that never sends this still gets today's behavior.
//   const billTypeRaw = req.query.billType;
//   const billType =
//     billTypeRaw === "gst" ||
//     billTypeRaw === "non_gst" ||
//     billTypeRaw === "no_bill"
//       ? billTypeRaw
//       : undefined;

//   const result = await expenseReportService.getExpenseReport(creator, {
//     locationId,
//     category,
//     startDate,
//     endDate,
//     page,
//     pageSize,
//     billType,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Expense report retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// // controllers/expenseReport.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import expenseReportService from "../services/expenseReport.service";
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

// export async function getExpenseReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId =
//     typeof req.query.locationId === "string" ? req.query.locationId : undefined;
//   const category =
//     typeof req.query.category === "string" ? req.query.category : undefined;
//   const startDate =
//     typeof req.query.startDate === "string" ? req.query.startDate : undefined;
//   const endDate =
//     typeof req.query.endDate === "string" ? req.query.endDate : undefined;
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;

//   const result = await expenseReportService.getExpenseReport(creator, {
//     locationId,
//     category,
//     startDate,
//     endDate,
//     page,
//     pageSize,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Expense report retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// controllers/expenseReport.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import expenseReportService from "../services/expenseReport.service";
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

export async function getExpenseReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId =
    typeof req.query.locationId === "string" ? req.query.locationId : undefined;
  const category =
    typeof req.query.category === "string" ? req.query.category : undefined;
  const startDate =
    typeof req.query.startDate === "string" ? req.query.startDate : undefined;
  const endDate =
    typeof req.query.endDate === "string" ? req.query.endDate : undefined;
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  // NEW - "gst" | "non_gst" | "no_bill". Any other/missing value is
  // just ignored by the service (same "undefined = no filter" pattern
  // every other query param here already follows), so an older
  // frontend that never sends this still gets today's behavior.
  const billTypeRaw = req.query.billType;
  const billType =
    billTypeRaw === "gst" ||
    billTypeRaw === "non_gst" ||
    billTypeRaw === "no_bill"
      ? billTypeRaw
      : undefined;

  // NEW - "main" | "petty"; anything else is ignored (no filter).
  const fundSourceRaw = req.query.fundSource;
  const fundSource =
    fundSourceRaw === "main" || fundSourceRaw === "petty"
      ? fundSourceRaw
      : undefined;

  const result = await expenseReportService.getExpenseReport(creator, {
    locationId,
    category,
    startDate,
    endDate,
    page,
    pageSize,
    billType,
    fundSource,
  });

  res.status(StatusCodes.OK).json({
    message: "Expense report retrieved successfully",
    data: result,
    success: true,
  });
}