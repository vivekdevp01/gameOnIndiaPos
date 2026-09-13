// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import tenantSettingsService from "../services/tenantSettings.service";
// // import { UpdateReissueFeeDTO } from "../dto/tenantSettings.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireTenantId(req: Request): string {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return tenantId;
// // }

// // export async function getReissueFeeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const result = await tenantSettingsService.getReissueFee(tenantId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Reissue fee found successfully",
// //       data: result,
// //       success: true,
// //     });
// // }

// // export async function updateReissueFeeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const result = await tenantSettingsService.updateReissueFee(
// //     tenantId,
// //     req.body as UpdateReissueFeeDTO,
// //   );
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Reissue fee updated successfully",
// //       data: result,
// //       success: true,
// //     });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import tenantSettingsService from "../services/tenantSettings.service";
// import {
//   UpdateReissueFeeDTO,
//   UpdateTenantProfileDTO,
// } from "../dto/tenantSettings.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireTenantId(req: Request): string {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return tenantId;
// }

// export async function getReissueFeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.getReissueFee(tenantId);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Reissue fee found successfully",
//       data: result,
//       success: true,
//     });
// }

// export async function updateReissueFeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.updateReissueFee(
//     tenantId,
//     req.body as UpdateReissueFeeDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Reissue fee updated successfully",
//       data: result,
//       success: true,
//     });
// }

// export async function getProfileHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.getProfile(tenantId);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Profile found successfully",
//       data: result,
//       success: true,
//     });
// }

// export async function updateProfileHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.updateProfile(
//     tenantId,
//     req.body as UpdateTenantProfileDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Profile updated successfully",
//       data: result,
//       success: true,
//     });
// }
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import tenantSettingsService from "../services/tenantSettings.service";
// import { UpdateReissueFeeDTO } from "../dto/tenantSettings.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireTenantId(req: Request): string {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return tenantId;
// }

// export async function getReissueFeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.getReissueFee(tenantId);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Reissue fee found successfully",
//       data: result,
//       success: true,
//     });
// }

// export async function updateReissueFeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.updateReissueFee(
//     tenantId,
//     req.body as UpdateReissueFeeDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Reissue fee updated successfully",
//       data: result,
//       success: true,
//     });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import tenantSettingsService from "../services/tenantSettings.service";
import {
  UpdateReissueFeeDTO,
  UpdateTenantProfileDTO,
} from "../dto/tenantSettings.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireTenantId(req: Request): string {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return tenantId;
}

export async function getReissueFeeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const result = await tenantSettingsService.getReissueFee(tenantId);
  res.status(StatusCodes.OK).json({
    message: "Reissue fee found successfully",
    data: result,
    success: true,
  });
}

export async function updateReissueFeeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const result = await tenantSettingsService.updateReissueFee(
    tenantId,
    req.body as UpdateReissueFeeDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Reissue fee updated successfully",
    data: result,
    success: true,
  });
}

export async function getProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const result = await tenantSettingsService.getProfile(tenantId);
  res.status(StatusCodes.OK).json({
    message: "Profile found successfully",
    data: result,
    success: true,
  });
}

// NEW - powers the tenant-facing "subscription expiring soon" banner
export async function getSubscriptionStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const result = await tenantSettingsService.getSubscriptionStatus(tenantId);
  res.status(StatusCodes.OK).json({
    message: "Subscription status retrieved successfully",
    data: result,
    success: true,
  });
}

export async function updateProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const result = await tenantSettingsService.updateProfile(
    tenantId,
    req.body as UpdateTenantProfileDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Profile updated successfully",
    data: result,
    success: true,
  });
}
