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
//   res.status(StatusCodes.OK).json({
//     message: "Reissue fee found successfully",
//     data: result,
//     success: true,
//   });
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
//   res.status(StatusCodes.OK).json({
//     message: "Reissue fee updated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getProfileHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.getProfile(tenantId);
//   res.status(StatusCodes.OK).json({
//     message: "Profile found successfully",
//     data: result,
//     success: true,
//   });
// }

// // NEW - powers the tenant-facing "subscription expiring soon" banner
// export async function getSubscriptionStatusHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.getSubscriptionStatus(tenantId);
//   res.status(StatusCodes.OK).json({
//     message: "Subscription status retrieved successfully",
//     data: result,
//     success: true,
//   });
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
//   res.status(StatusCodes.OK).json({
//     message: "Profile updated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getLoginLogRetentionHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const result = await tenantSettingsService.getLoginLogRetention(tenantId);
//   res.status(StatusCodes.OK).json({
//     message: "Login log retention retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function updateLoginLogRetentionHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const { loginLogRetentionDays } = req.body;
//   const result = await tenantSettingsService.updateLoginLogRetention(
//     tenantId,
//     Number(loginLogRetentionDays),
//   );
//   res.status(StatusCodes.OK).json({
//     message: `Login log retention set to ${result.loginLogRetentionDays} days`,
//     data: result,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import tenantSettingsService from "../services/tenantSettings.service";
import {
  UpdateReissueFeeDTO,
  UpdateTenantProfileDTO,
  SetPaymentGatewayConfigDTO,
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

export async function getLoginLogRetentionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const result = await tenantSettingsService.getLoginLogRetention(tenantId);
  res.status(StatusCodes.OK).json({
    message: "Login log retention retrieved successfully",
    data: result,
    success: true,
  });
}

// NEW - tenant_super_admin reads which gateway is currently active.
// Never returns a secret, see the comment on the service method.
export async function getPaymentGatewayConfigHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const result = await tenantSettingsService.getPaymentGatewayConfig(tenantId);
  res.status(StatusCodes.OK).json({
    message: result
      ? "Payment gateway config found"
      : "No payment gateway configured yet",
    data: result,
    success: true,
  });
}

// NEW - sets/replaces the active gateway config. Body carries
// plaintext key_id/key_secret/webhook_secret ONLY over this one
// HTTPS request - encrypted the instant it reaches the service layer,
// never logged, never echoed back in the response.
export async function setPaymentGatewayConfigHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const result = await tenantSettingsService.setPaymentGatewayConfig(
    tenantId,
    req.body as SetPaymentGatewayConfigDTO,
  );
  res.status(StatusCodes.OK).json({
    message: `${result.gateway} (${result.environment}) is now the active payment gateway`,
    data: result,
    success: true,
  });
}

export async function updateLoginLogRetentionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const { loginLogRetentionDays } = req.body;
  const result = await tenantSettingsService.updateLoginLogRetention(
    tenantId,
    Number(loginLogRetentionDays),
  );
  res.status(StatusCodes.OK).json({
    message: `Login log retention set to ${result.loginLogRetentionDays} days`,
    data: result,
    success: true,
  });
}
