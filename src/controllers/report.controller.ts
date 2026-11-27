// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import reportService from "../services/report.service";
// import {
//   paymentReportQuerySchema,
//   lostCardReportQuerySchema,
//   customerActivityReportQuerySchema,
//   customerPackageReportQuerySchema,
//   directSaleReportQuerySchema,
//   tokenRedeemReportQuerySchema,
//   vipCustomerReportQuerySchema,
//   cardReversalReportQuerySchema,
//   peakHoursReportQuerySchema,
//   newVsReturningReportQuerySchema,
//   branchComparisonReportQuerySchema,
//   staffPerformanceReportQuerySchema,
// } from "../dto/report.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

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

// export async function getPaymentReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = paymentReportQuerySchema.parse(req.query);
//   const result = await reportService.getPaymentReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Payment report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getLostCardReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = lostCardReportQuerySchema.parse(req.query);
//   const result = await reportService.getLostCardReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Lost card report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getCustomerActivityReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = customerActivityReportQuerySchema.parse(req.query);
//   const result = await reportService.getCustomerActivityReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Customer activity report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getCustomerPackageReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = customerPackageReportQuerySchema.parse(req.query);
//   const result = await reportService.getCustomerPackageReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Customer package report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getTokenRedeemReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = tokenRedeemReportQuerySchema.parse(req.query);
//   const result = await reportService.getTokenRedeemReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Token redeem report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getDirectSaleReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = directSaleReportQuerySchema.parse(req.query);
//   const result = await reportService.getDirectSaleReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Direct sale report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getVipCustomerReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = vipCustomerReportQuerySchema.parse(req.query);
//   const result = await reportService.getVipCustomerReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "VIP customer report generated successfully",
//     data: result,
//     success: true,
//   });
// }
// export async function getCardReversalReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = cardReversalReportQuerySchema.parse(req.query);
//   const result = await reportService.getCardReversalReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Card reversal report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getPeakHoursReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = peakHoursReportQuerySchema.parse(req.query);
//   const result = await reportService.getPeakHoursReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Peak hours report generated successfully",
//     data: result,
//     success: true,
//   });
// }
// export async function getStaffPerformanceReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = staffPerformanceReportQuerySchema.parse(req.query);
//   const result = await reportService.getStaffPerformanceReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Staff performance report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getBranchComparisonReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = branchComparisonReportQuerySchema.parse(req.query);
//   const result = await reportService.getBranchComparisonReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "Branch comparison report generated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getNewVsReturningReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = newVsReturningReportQuerySchema.parse(req.query);
//   const result = await reportService.getNewVsReturningReport(creator, query);
//   res.status(StatusCodes.OK).json({
//     message: "New vs returning customer report generated successfully",
//     data: result,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import reportService from "../services/report.service";
import {
  paymentReportQuerySchema,
  cashierPaymentReportQuerySchema,
  lostCardReportQuerySchema,
  customerActivityReportQuerySchema,
  customerPackageReportQuerySchema,
  directSaleReportQuerySchema,
  tokenRedeemReportQuerySchema,
  vipCustomerReportQuerySchema,
  cardReversalReportQuerySchema,
  peakHoursReportQuerySchema,
  newVsReturningReportQuerySchema,
  branchComparisonReportQuerySchema,
  staffPerformanceReportQuerySchema,
} from "../dto/report.dto";
import { UnauthorizedError } from "../utils/errors/app.error";
import { istTodayISO } from "../utils/date.util";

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

export async function getPaymentReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);

  // Cashier: today only, own branch only. Whatever date / branch / cashier
  // the client sends is ignored - the server builds the query itself, so
  // calling the API directly cannot reach older days or other cashiers.
  if (creator.role === "cashier") {
    const cq = cashierPaymentReportQuerySchema.parse(req.query);
    const today = istTodayISO();
    const result = await reportService.getPaymentReport(creator, {
      startDate: today,
      endDate: today,
      cashierId: cq.scope === "mine" ? creator.userId : undefined,
      paymentMode: cq.paymentMode,
      includeReversed: cq.includeReversed,
      page: cq.page,
      pageSize: cq.pageSize,
    });
    res.status(StatusCodes.OK).json({
      message: "Payment report generated successfully",
      data: { ...result, restriction: { date: today, scope: cq.scope } },
      success: true,
    });
    return;
  }

  const query = paymentReportQuerySchema.parse(req.query);
  const result = await reportService.getPaymentReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Payment report generated successfully",
    data: result,
    success: true,
  });
}

export async function getLostCardReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = lostCardReportQuerySchema.parse(req.query);
  const result = await reportService.getLostCardReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Lost card report generated successfully",
    data: result,
    success: true,
  });
}

export async function getCustomerActivityReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = customerActivityReportQuerySchema.parse(req.query);
  const result = await reportService.getCustomerActivityReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Customer activity report generated successfully",
    data: result,
    success: true,
  });
}

export async function getCustomerPackageReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = customerPackageReportQuerySchema.parse(req.query);
  const result = await reportService.getCustomerPackageReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Customer package report generated successfully",
    data: result,
    success: true,
  });
}

export async function getTokenRedeemReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = tokenRedeemReportQuerySchema.parse(req.query);
  const result = await reportService.getTokenRedeemReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Token redeem report generated successfully",
    data: result,
    success: true,
  });
}

export async function getDirectSaleReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = directSaleReportQuerySchema.parse(req.query);
  const result = await reportService.getDirectSaleReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Direct sale report generated successfully",
    data: result,
    success: true,
  });
}

export async function getVipCustomerReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = vipCustomerReportQuerySchema.parse(req.query);
  const result = await reportService.getVipCustomerReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "VIP customer report generated successfully",
    data: result,
    success: true,
  });
}
export async function getCardReversalReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = cardReversalReportQuerySchema.parse(req.query);
  const result = await reportService.getCardReversalReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Card reversal report generated successfully",
    data: result,
    success: true,
  });
}

export async function getPeakHoursReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = peakHoursReportQuerySchema.parse(req.query);
  const result = await reportService.getPeakHoursReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Peak hours report generated successfully",
    data: result,
    success: true,
  });
}
export async function getStaffPerformanceReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = staffPerformanceReportQuerySchema.parse(req.query);
  const result = await reportService.getStaffPerformanceReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Staff performance report generated successfully",
    data: result,
    success: true,
  });
}

export async function getBranchComparisonReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = branchComparisonReportQuerySchema.parse(req.query);
  const result = await reportService.getBranchComparisonReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "Branch comparison report generated successfully",
    data: result,
    success: true,
  });
}

export async function getNewVsReturningReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const query = newVsReturningReportQuerySchema.parse(req.query);
  const result = await reportService.getNewVsReturningReport(creator, query);
  res.status(StatusCodes.OK).json({
    message: "New vs returning customer report generated successfully",
    data: result,
    success: true,
  });
}
