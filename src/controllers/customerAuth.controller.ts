import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import customerAuthService from "../services/customerAuth.service";
import { BadRequestError } from "../utils/errors/app.error";

function requireTenantId(req: Request): string {
  const tenantId = (req as any).tenantId;
  if (!tenantId) {
    throw new BadRequestError(
      "Could not determine which branch/tenant this request is for",
    );
  }
  return tenantId;
}

export async function requestOtpHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const { phone } = req.body;
  if (!phone || String(phone).length !== 10) {
    throw new BadRequestError("A valid 10-digit phone number is required");
  }
  const result = await customerAuthService.requestOtp(tenantId, phone);

  res.status(StatusCodes.OK).json({
    message: result.devCode
      ? "OTP generated (SMS not wired yet - see devCode)"
      : "OTP sent",
    data: { devCode: result.devCode },
    success: true,
  });
}

export async function verifyOtpHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const { phone, code } = req.body;
  if (!phone || !code) {
    throw new BadRequestError("phone and code are required");
  }
  const result = await customerAuthService.verifyOtp(tenantId, phone, code);

  res.status(StatusCodes.OK).json({
    message: "OTP verified",
    data: result,
    success: true,
  });
}

export async function setInitialPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const { customerId, token, newPassword } = req.body;
  if (!customerId || !token || !newPassword) {
    throw new BadRequestError(
      "customerId, token, and newPassword are required",
    );
  }
  const result = await customerAuthService.setInitialPassword(
    tenantId,
    customerId,
    token,
    newPassword,
  );

  res.status(StatusCodes.OK).json({
    message: "Password set successfully",
    data: result,
    success: true,
  });
}

export async function customerLoginHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const { phone, password } = req.body;
  if (!phone || !password) {
    throw new BadRequestError("phone and password are required");
  }
  const result = await customerAuthService.login(tenantId, phone, password);

  res.status(StatusCodes.OK).json({
    message: "Signed in successfully",
    data: result,
    success: true,
  });
}
