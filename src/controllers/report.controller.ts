// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import reportService from "../services/report.service";
// // // import { PaymentReportQuery } from "../dto/report.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId)
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   return {
// // //     tenantId,
// // //     userId: req.user!.id,
// // //     role: req.user!.role,
// // //     locationIds: req.user!.locationIds,
// // //   };
// // // }

// // // export async function getPaymentReportHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await reportService.getPaymentReport(
// // //     creator,
// // //     req.query as unknown as PaymentReportQuery,
// // //   );
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({
// // //       message: "Payment report generated successfully",
// // //       data: result,
// // //       success: true,
// // //     });
// // // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import reportService from "../services/report.service";
// // import { paymentReportQuerySchema } from "../dto/report.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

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

// // export async function getPaymentReportHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   // FIXED - this was the actual bug. req.query values are always
// //   // strings ("25", not 25) since that's how URL query strings work.
// //   // .parse() runs the schema's z.coerce.number() on page/pageSize,
// //   // turning them into real numbers before they ever reach Sequelize -
// //   // without this, "25" was being interpolated as a quoted string
// //   // literal into the raw LIMIT clause, which MySQL rejects outright.
// //   const query = paymentReportQuerySchema.parse(req.query);
// //   const result = await reportService.getPaymentReport(creator, query);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Payment report generated successfully",
// //       data: result,
// //       success: true,
// //     });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import reportService from "../services/report.service";
// import {
//   paymentReportQuerySchema,
//   lostCardReportQuerySchema,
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
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Payment report generated successfully",
//       data: result,
//       success: true,
//     });
// }

// export async function getLostCardReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const query = lostCardReportQuerySchema.parse(req.query);
//   const result = await reportService.getLostCardReport(creator, query);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Lost card report generated successfully",
//       data: result,
//       success: true,
//     });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import reportService from "../services/report.service";
import {
  paymentReportQuerySchema,
  lostCardReportQuerySchema,
  customerActivityReportQuerySchema,
  customerPackageReportQuerySchema,
  directSaleReportQuerySchema,
  tokenRedeemReportQuerySchema,
} from "../dto/report.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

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
