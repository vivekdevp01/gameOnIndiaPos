import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import authService from "../services/auth.service";
import { LoginDTO } from "../dto/auth.dto";

export async function loginHandler(req: Request, res: Response, next: NextFunction) {
  const { username, password } = req.body as LoginDTO;
  const result = await authService.login(username, password);

  res.status(StatusCodes.OK).json({
    message: "Login successful",
    data: result,
    success: true,
  });
}
import { UnauthorizedError } from "../utils/errors/app.error";

export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError("Not authenticated");
  const user = await authService.getCurrentUser(userId);
  res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
}

export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError("Not authenticated");
  const { oldPassword, newPassword } = req.body;
  await authService.changePassword(userId, oldPassword, newPassword);
  res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
}

export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
  const { token } = req.body;
  const result = await authService.refreshToken(token);
  res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
}