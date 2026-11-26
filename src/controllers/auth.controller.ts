// // // // // import { Request, Response, NextFunction } from "express";
// // // // // import { StatusCodes } from "http-status-codes";
// // // // // import authService from "../services/auth.service";
// // // // // import { LoginDTO } from "../dto/auth.dto";
// // // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // // export async function loginHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const { username, password } = req.body as LoginDTO;
// // // // //   // NEW - captured here so the login log can record where a login
// // // // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // // // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // // // //   // back to the raw socket address if that's ever misconfigured, so
// // // // //   // this never throws even if the IP can't be determined.
// // // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // // //   const userAgent = req.get("user-agent") || null;

// // // // //   const result = await authService.login(
// // // // //     username,
// // // // //     password,
// // // // //     ipAddress,
// // // // //     userAgent,
// // // // //   );

// // // // //   res.status(StatusCodes.OK).json({
// // // // //     message: "Login successful",
// // // // //     data: result,
// // // // //     success: true,
// // // // //   });
// // // // // }

// // // // // export async function getMeHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const userId = req.user?.id;
// // // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // // //   const user = await authService.getCurrentUser(userId);
// // // // //   res
// // // // //     .status(StatusCodes.OK)
// // // // //     .json({ message: "Current user", data: user, success: true });
// // // // // }

// // // // // export async function changePasswordHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const userId = req.user?.id;
// // // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // // //   const { oldPassword, newPassword } = req.body;
// // // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // // //   res
// // // // //     .status(StatusCodes.OK)
// // // // //     .json({
// // // // //       message: "Password changed successfully",
// // // // //       data: null,
// // // // //       success: true,
// // // // //     });
// // // // // }

// // // // // export async function refreshTokenHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const { token } = req.body;
// // // // //   const result = await authService.refreshToken(token);
// // // // //   res
// // // // //     .status(StatusCodes.OK)
// // // // //     .json({ message: "Token refreshed", data: result, success: true });
// // // // // }

// // // // // // NEW - genuinely didn't exist before, even though
// // // // // // authenticate.middleware.ts already referenced this exact path in
// // // // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // // // trail; the frontend still discards its own token client-side
// // // // // // regardless (tokens are stateless - there's nothing server-side to
// // // // // // invalidate here).
// // // // // export async function logoutHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const user = req.user;
// // // // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // // //   const userAgent = req.get("user-agent") || null;

// // // // //   await authService.logout(
// // // // //     user.id,
// // // // //     user.tenantId,
// // // // //     user.role,
// // // // //     ipAddress,
// // // // //     userAgent,
// // // // //   );

// // // // //   res
// // // // //     .status(StatusCodes.OK)
// // // // //     .json({ message: "Logged out", data: null, success: true });
// // // // // }

// // // // // import { Request, Response, NextFunction } from "express";
// // // // // import { StatusCodes } from "http-status-codes";
// // // // // import authService from "../services/auth.service";
// // // // // import { LoginDTO } from "../dto/auth.dto";

// // // // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // // // //   const { username, password } = req.body as LoginDTO;
// // // // //   const result = await authService.login(username, password);

// // // // //   res.status(StatusCodes.OK).json({
// // // // //     message: "Login successful",
// // // // //     data: result,
// // // // //     success: true,
// // // // //   });
// // // // // }
// // // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // // // //   const userId = req.user?.id;
// // // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // // //   const user = await authService.getCurrentUser(userId);
// // // // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // // // }

// // // // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // // // //   const userId = req.user?.id;
// // // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // // //   const { oldPassword, newPassword } = req.body;
// // // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // // // }

// // // // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // // // //   const { token } = req.body;
// // // // //   const result = await authService.refreshToken(token);
// // // // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // // // }
// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function loginHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   // NEW - captured here so the login log can record where a login
// // // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // // //   // back to the raw socket address if that's ever misconfigured, so
// // // //   // this never throws even if the IP can't be determined.
// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   const result = await authService.login(
// // // //     username,
// // // //     password,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function getMeHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   // Phase 1A - changing the password ends every older session of this user
// // // //   // (token_version is bumped). The response carries a fresh token so the
// // // //   // screen the person is on can keep working; an older client that ignores it
// // // //   // simply asks them to sign in again on its next request.
// // // //   const result = await authService.changePassword(
// // // //     userId,
// // // //     oldPassword,
// // // //     newPassword,
// // // //   );
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Password changed successfully",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function refreshTokenHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Token refreshed", data: result, success: true });
// // // // }

// // // // // NEW - genuinely didn't exist before, even though
// // // // // authenticate.middleware.ts already referenced this exact path in
// // // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // // trail; the frontend still discards its own token client-side
// // // // // regardless (tokens are stateless - there's nothing server-side to
// // // // // invalidate here).
// // // // export async function logoutHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const user = req.user;
// // // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   await authService.logout(
// // // //     user.id,
// // // //     user.tenantId,
// // // //     user.role,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Logged out", data: null, success: true });
// // // // }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function loginHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   // NEW - captured here so the login log can record where a login
// // // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // // //   // back to the raw socket address if that's ever misconfigured, so
// // // //   // this never throws even if the IP can't be determined.
// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   const result = await authService.login(
// // // //     username,
// // // //     password,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function getMeHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({
// // // //       message: "Password changed successfully",
// // // //       data: null,
// // // //       success: true,
// // // //     });
// // // // }

// // // // export async function refreshTokenHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Token refreshed", data: result, success: true });
// // // // }

// // // // // NEW - genuinely didn't exist before, even though
// // // // // authenticate.middleware.ts already referenced this exact path in
// // // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // // trail; the frontend still discards its own token client-side
// // // // // regardless (tokens are stateless - there's nothing server-side to
// // // // // invalidate here).
// // // // export async function logoutHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const user = req.user;
// // // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   await authService.logout(
// // // //     user.id,
// // // //     user.tenantId,
// // // //     user.role,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Logged out", data: null, success: true });
// // // // }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";

// // // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   const result = await authService.login(username, password);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // // }

// // // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // // }
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password, tenant, scope } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //     { tenant, scope },
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   // Phase 1A - changing the password ends every older session of this user
// // //   // (token_version is bumped). The response carries a fresh token so the
// // //   // screen the person is on can keep working; an older client that ignores it
// // //   // simply asks them to sign in again on its next request.
// // //   const result = await authService.changePassword(
// // //     userId,
// // //     oldPassword,
// // //     newPassword,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Password changed successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function loginHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   // NEW - captured here so the login log can record where a login
// // // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // // //   // back to the raw socket address if that's ever misconfigured, so
// // // //   // this never throws even if the IP can't be determined.
// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   const result = await authService.login(
// // // //     username,
// // // //     password,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function getMeHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({
// // // //       message: "Password changed successfully",
// // // //       data: null,
// // // //       success: true,
// // // //     });
// // // // }

// // // // export async function refreshTokenHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Token refreshed", data: result, success: true });
// // // // }

// // // // // NEW - genuinely didn't exist before, even though
// // // // // authenticate.middleware.ts already referenced this exact path in
// // // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // // trail; the frontend still discards its own token client-side
// // // // // regardless (tokens are stateless - there's nothing server-side to
// // // // // invalidate here).
// // // // export async function logoutHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const user = req.user;
// // // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   await authService.logout(
// // // //     user.id,
// // // //     user.tenantId,
// // // //     user.role,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Logged out", data: null, success: true });
// // // // }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";

// // // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   const result = await authService.login(username, password);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // // }

// // // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // // }
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   // Phase 1A - changing the password ends every older session of this user
// // //   // (token_version is bumped). The response carries a fresh token so the
// // //   // screen the person is on can keep working; an older client that ignores it
// // //   // simply asks them to sign in again on its next request.
// // //   const result = await authService.changePassword(
// // //     userId,
// // //     oldPassword,
// // //     newPassword,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Password changed successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({
// // //       message: "Password changed successfully",
// // //       data: null,
// // //       success: true,
// // //     });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";

// // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   const result = await authService.login(username, password);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // }

// // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // }
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password, tenant, scope, hint } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //     { tenant, scope, hint },
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   // Phase 1A - changing the password ends every older session of this user
// //   // (token_version is bumped). The response carries a fresh token so the
// //   // screen the person is on can keep working; an older client that ignores it
// //   // simply asks them to sign in again on its next request.
// //   const result = await authService.changePassword(
// //     userId,
// //     oldPassword,
// //     newPassword,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Password changed successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function loginHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   // NEW - captured here so the login log can record where a login
// // // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // // //   // back to the raw socket address if that's ever misconfigured, so
// // // //   // this never throws even if the IP can't be determined.
// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   const result = await authService.login(
// // // //     username,
// // // //     password,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function getMeHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({
// // // //       message: "Password changed successfully",
// // // //       data: null,
// // // //       success: true,
// // // //     });
// // // // }

// // // // export async function refreshTokenHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Token refreshed", data: result, success: true });
// // // // }

// // // // // NEW - genuinely didn't exist before, even though
// // // // // authenticate.middleware.ts already referenced this exact path in
// // // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // // trail; the frontend still discards its own token client-side
// // // // // regardless (tokens are stateless - there's nothing server-side to
// // // // // invalidate here).
// // // // export async function logoutHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const user = req.user;
// // // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   await authService.logout(
// // // //     user.id,
// // // //     user.tenantId,
// // // //     user.role,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Logged out", data: null, success: true });
// // // // }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";

// // // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   const result = await authService.login(username, password);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // // }

// // // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // // }
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   // Phase 1A - changing the password ends every older session of this user
// // //   // (token_version is bumped). The response carries a fresh token so the
// // //   // screen the person is on can keep working; an older client that ignores it
// // //   // simply asks them to sign in again on its next request.
// // //   const result = await authService.changePassword(
// // //     userId,
// // //     oldPassword,
// // //     newPassword,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Password changed successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({
// // //       message: "Password changed successfully",
// // //       data: null,
// // //       success: true,
// // //     });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";

// // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   const result = await authService.login(username, password);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // }

// // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // }
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password, tenant, scope } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //     { tenant, scope },
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   // Phase 1A - changing the password ends every older session of this user
// //   // (token_version is bumped). The response carries a fresh token so the
// //   // screen the person is on can keep working; an older client that ignores it
// //   // simply asks them to sign in again on its next request.
// //   const result = await authService.changePassword(
// //     userId,
// //     oldPassword,
// //     newPassword,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Password changed successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({
// // //       message: "Password changed successfully",
// // //       data: null,
// // //       success: true,
// // //     });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";

// // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   const result = await authService.login(username, password);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // }

// // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // }
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   // Phase 1A - changing the password ends every older session of this user
// //   // (token_version is bumped). The response carries a fresh token so the
// //   // screen the person is on can keep working; an older client that ignores it
// //   // simply asks them to sign in again on its next request.
// //   const result = await authService.changePassword(
// //     userId,
// //     oldPassword,
// //     newPassword,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Password changed successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   await authService.changePassword(userId, oldPassword, newPassword);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Password changed successfully",
// //       data: null,
// //       success: true,
// //     });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";

// // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// //   const { username, password } = req.body as LoginDTO;
// //   const result = await authService.login(username, password);

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   await authService.changePassword(userId, oldPassword, newPassword);
// //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // }

// // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // }
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import { describeDevice, idleMinutesFor } from "../utils/sessionPolicy";
// import authService from "../services/auth.service";
// import { LoginDTO } from "../dto/auth.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// export async function loginHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { username, password, tenant, scope, hint } = req.body as LoginDTO;
//   // NEW - captured here so the login log can record where a login
//   // came from. req.ip requires "trust proxy" to be set correctly for
//   // the real client IP behind a reverse proxy (e.g. Railway) - falls
//   // back to the raw socket address if that's ever misconfigured, so
//   // this never throws even if the IP can't be determined.
//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   const result = await authService.login(
//     username,
//     password,
//     ipAddress,
//     userAgent,
//     { tenant, scope, hint },
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Login successful",
//     data: result,
//     success: true,
//   });
// }

// export async function getMeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const user = await authService.getCurrentUser(userId);
//   // NEW (sessions) - lets the app know when to sign itself out for being idle
//   // (0 = never), the same number the login response carries.
//   const idleMinutes = idleMinutesFor(req.user!.role, {
//     kioskLocked: req.user!.kioskLocked,
//     client: describeDevice(req.get("user-agent") || null).client,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Current user",
//     data: { ...(user as any), idleMinutes },
//     success: true,
//   });
// }

// export async function changePasswordHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const { oldPassword, newPassword } = req.body;
//   // Phase 1A - changing the password ends every older session of this user
//   // (token_version is bumped). The response carries a fresh token so the
//   // screen the person is on can keep working; an older client that ignores it
//   // simply asks them to sign in again on its next request.
//   const result = await authService.changePassword(
//     userId,
//     oldPassword,
//     newPassword,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Password changed successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function refreshTokenHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { token } = req.body;
//   const result = await authService.refreshToken(token);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Token refreshed", data: result, success: true });
// }

// // NEW - genuinely didn't exist before, even though
// // authenticate.middleware.ts already referenced this exact path in
// // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // trail; the frontend still discards its own token client-side
// // regardless (tokens are stateless - there's nothing server-side to
// // invalidate here).
// export async function logoutHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const user = req.user;
//   if (!user) throw new UnauthorizedError("Not authenticated");

//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   await authService.logout(
//     user.id,
//     user.tenantId,
//     user.role,
//     ipAddress,
//     userAgent,
//     user.sessionId,
//   );

//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Logged out", data: null, success: true });
// }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function loginHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   // NEW - captured here so the login log can record where a login
// // // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // // //   // back to the raw socket address if that's ever misconfigured, so
// // // //   // this never throws even if the IP can't be determined.
// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   const result = await authService.login(
// // // //     username,
// // // //     password,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function getMeHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({
// // // //       message: "Password changed successfully",
// // // //       data: null,
// // // //       success: true,
// // // //     });
// // // // }

// // // // export async function refreshTokenHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Token refreshed", data: result, success: true });
// // // // }

// // // // // NEW - genuinely didn't exist before, even though
// // // // // authenticate.middleware.ts already referenced this exact path in
// // // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // // trail; the frontend still discards its own token client-side
// // // // // regardless (tokens are stateless - there's nothing server-side to
// // // // // invalidate here).
// // // // export async function logoutHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const user = req.user;
// // // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // // //   const userAgent = req.get("user-agent") || null;

// // // //   await authService.logout(
// // // //     user.id,
// // // //     user.tenantId,
// // // //     user.role,
// // // //     ipAddress,
// // // //     userAgent,
// // // //   );

// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Logged out", data: null, success: true });
// // // // }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import authService from "../services/auth.service";
// // // // import { LoginDTO } from "../dto/auth.dto";

// // // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const { username, password } = req.body as LoginDTO;
// // // //   const result = await authService.login(username, password);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Login successful",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const user = await authService.getCurrentUser(userId);
// // // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // // }

// // // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const userId = req.user?.id;
// // // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // // //   const { oldPassword, newPassword } = req.body;
// // // //   await authService.changePassword(userId, oldPassword, newPassword);
// // // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // // }

// // // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // // //   const { token } = req.body;
// // // //   const result = await authService.refreshToken(token);
// // // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // // }
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   // Phase 1A - changing the password ends every older session of this user
// // //   // (token_version is bumped). The response carries a fresh token so the
// // //   // screen the person is on can keep working; an older client that ignores it
// // //   // simply asks them to sign in again on its next request.
// // //   const result = await authService.changePassword(
// // //     userId,
// // //     oldPassword,
// // //     newPassword,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Password changed successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({
// // //       message: "Password changed successfully",
// // //       data: null,
// // //       success: true,
// // //     });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";

// // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   const result = await authService.login(username, password);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // }

// // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // }
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password, tenant, scope } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //     { tenant, scope },
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   // Phase 1A - changing the password ends every older session of this user
// //   // (token_version is bumped). The response carries a fresh token so the
// //   // screen the person is on can keep working; an older client that ignores it
// //   // simply asks them to sign in again on its next request.
// //   const result = await authService.changePassword(
// //     userId,
// //     oldPassword,
// //     newPassword,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Password changed successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({
// // //       message: "Password changed successfully",
// // //       data: null,
// // //       success: true,
// // //     });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";

// // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   const result = await authService.login(username, password);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // }

// // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // }
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   // Phase 1A - changing the password ends every older session of this user
// //   // (token_version is bumped). The response carries a fresh token so the
// //   // screen the person is on can keep working; an older client that ignores it
// //   // simply asks them to sign in again on its next request.
// //   const result = await authService.changePassword(
// //     userId,
// //     oldPassword,
// //     newPassword,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Password changed successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   await authService.changePassword(userId, oldPassword, newPassword);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Password changed successfully",
// //       data: null,
// //       success: true,
// //     });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";

// // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// //   const { username, password } = req.body as LoginDTO;
// //   const result = await authService.login(username, password);

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   await authService.changePassword(userId, oldPassword, newPassword);
// //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // }

// // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // }
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import authService from "../services/auth.service";
// import { LoginDTO } from "../dto/auth.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// export async function loginHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { username, password, tenant, scope, hint } = req.body as LoginDTO;
//   // NEW - captured here so the login log can record where a login
//   // came from. req.ip requires "trust proxy" to be set correctly for
//   // the real client IP behind a reverse proxy (e.g. Railway) - falls
//   // back to the raw socket address if that's ever misconfigured, so
//   // this never throws even if the IP can't be determined.
//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   const result = await authService.login(
//     username,
//     password,
//     ipAddress,
//     userAgent,
//     { tenant, scope, hint },
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Login successful",
//     data: result,
//     success: true,
//   });
// }

// export async function getMeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const user = await authService.getCurrentUser(userId);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Current user", data: user, success: true });
// }

// export async function changePasswordHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const { oldPassword, newPassword } = req.body;
//   // Phase 1A - changing the password ends every older session of this user
//   // (token_version is bumped). The response carries a fresh token so the
//   // screen the person is on can keep working; an older client that ignores it
//   // simply asks them to sign in again on its next request.
//   const result = await authService.changePassword(
//     userId,
//     oldPassword,
//     newPassword,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Password changed successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function refreshTokenHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { token } = req.body;
//   const result = await authService.refreshToken(token);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Token refreshed", data: result, success: true });
// }

// // NEW - genuinely didn't exist before, even though
// // authenticate.middleware.ts already referenced this exact path in
// // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // trail; the frontend still discards its own token client-side
// // regardless (tokens are stateless - there's nothing server-side to
// // invalidate here).
// export async function logoutHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const user = req.user;
//   if (!user) throw new UnauthorizedError("Not authenticated");

//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   await authService.logout(
//     user.id,
//     user.tenantId,
//     user.role,
//     ipAddress,
//     userAgent,
//   );

//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Logged out", data: null, success: true });
// }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function loginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   // NEW - captured here so the login log can record where a login
// // //   // came from. req.ip requires "trust proxy" to be set correctly for
// // //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// // //   // back to the raw socket address if that's ever misconfigured, so
// // //   // this never throws even if the IP can't be determined.
// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   const result = await authService.login(
// // //     username,
// // //     password,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getMeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({
// // //       message: "Password changed successfully",
// // //       data: null,
// // //       success: true,
// // //     });
// // // }

// // // export async function refreshTokenHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Token refreshed", data: result, success: true });
// // // }

// // // // NEW - genuinely didn't exist before, even though
// // // // authenticate.middleware.ts already referenced this exact path in
// // // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // // trail; the frontend still discards its own token client-side
// // // // regardless (tokens are stateless - there's nothing server-side to
// // // // invalidate here).
// // // export async function logoutHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const user = req.user;
// // //   if (!user) throw new UnauthorizedError("Not authenticated");

// // //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// // //   const userAgent = req.get("user-agent") || null;

// // //   await authService.logout(
// // //     user.id,
// // //     user.tenantId,
// // //     user.role,
// // //     ipAddress,
// // //     userAgent,
// // //   );

// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Logged out", data: null, success: true });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import authService from "../services/auth.service";
// // // import { LoginDTO } from "../dto/auth.dto";

// // // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { username, password } = req.body as LoginDTO;
// // //   const result = await authService.login(username, password);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Login successful",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const user = await authService.getCurrentUser(userId);
// // //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // // }

// // // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// // //   const userId = req.user?.id;
// // //   if (!userId) throw new UnauthorizedError("Not authenticated");
// // //   const { oldPassword, newPassword } = req.body;
// // //   await authService.changePassword(userId, oldPassword, newPassword);
// // //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // // }

// // // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// // //   const { token } = req.body;
// // //   const result = await authService.refreshToken(token);
// // //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // // }
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   // Phase 1A - changing the password ends every older session of this user
// //   // (token_version is bumped). The response carries a fresh token so the
// //   // screen the person is on can keep working; an older client that ignores it
// //   // simply asks them to sign in again on its next request.
// //   const result = await authService.changePassword(
// //     userId,
// //     oldPassword,
// //     newPassword,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Password changed successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   await authService.changePassword(userId, oldPassword, newPassword);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Password changed successfully",
// //       data: null,
// //       success: true,
// //     });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";

// // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// //   const { username, password } = req.body as LoginDTO;
// //   const result = await authService.login(username, password);

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   await authService.changePassword(userId, oldPassword, newPassword);
// //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // }

// // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // }
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import authService from "../services/auth.service";
// import { LoginDTO } from "../dto/auth.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// export async function loginHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { username, password, tenant, scope } = req.body as LoginDTO;
//   // NEW - captured here so the login log can record where a login
//   // came from. req.ip requires "trust proxy" to be set correctly for
//   // the real client IP behind a reverse proxy (e.g. Railway) - falls
//   // back to the raw socket address if that's ever misconfigured, so
//   // this never throws even if the IP can't be determined.
//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   const result = await authService.login(
//     username,
//     password,
//     ipAddress,
//     userAgent,
//     { tenant, scope },
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Login successful",
//     data: result,
//     success: true,
//   });
// }

// export async function getMeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const user = await authService.getCurrentUser(userId);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Current user", data: user, success: true });
// }

// export async function changePasswordHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const { oldPassword, newPassword } = req.body;
//   // Phase 1A - changing the password ends every older session of this user
//   // (token_version is bumped). The response carries a fresh token so the
//   // screen the person is on can keep working; an older client that ignores it
//   // simply asks them to sign in again on its next request.
//   const result = await authService.changePassword(
//     userId,
//     oldPassword,
//     newPassword,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Password changed successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function refreshTokenHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { token } = req.body;
//   const result = await authService.refreshToken(token);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Token refreshed", data: result, success: true });
// }

// // NEW - genuinely didn't exist before, even though
// // authenticate.middleware.ts already referenced this exact path in
// // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // trail; the frontend still discards its own token client-side
// // regardless (tokens are stateless - there's nothing server-side to
// // invalidate here).
// export async function logoutHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const user = req.user;
//   if (!user) throw new UnauthorizedError("Not authenticated");

//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   await authService.logout(
//     user.id,
//     user.tenantId,
//     user.role,
//     ipAddress,
//     userAgent,
//   );

//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Logged out", data: null, success: true });
// }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function loginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { username, password } = req.body as LoginDTO;
// //   // NEW - captured here so the login log can record where a login
// //   // came from. req.ip requires "trust proxy" to be set correctly for
// //   // the real client IP behind a reverse proxy (e.g. Railway) - falls
// //   // back to the raw socket address if that's ever misconfigured, so
// //   // this never throws even if the IP can't be determined.
// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   const result = await authService.login(
// //     username,
// //     password,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getMeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   await authService.changePassword(userId, oldPassword, newPassword);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({
// //       message: "Password changed successfully",
// //       data: null,
// //       success: true,
// //     });
// // }

// // export async function refreshTokenHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Token refreshed", data: result, success: true });
// // }

// // // NEW - genuinely didn't exist before, even though
// // // authenticate.middleware.ts already referenced this exact path in
// // // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // // trail; the frontend still discards its own token client-side
// // // regardless (tokens are stateless - there's nothing server-side to
// // // invalidate here).
// // export async function logoutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const user = req.user;
// //   if (!user) throw new UnauthorizedError("Not authenticated");

// //   const ipAddress = req.ip || req.socket.remoteAddress || null;
// //   const userAgent = req.get("user-agent") || null;

// //   await authService.logout(
// //     user.id,
// //     user.tenantId,
// //     user.role,
// //     ipAddress,
// //     userAgent,
// //   );

// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Logged out", data: null, success: true });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import authService from "../services/auth.service";
// // import { LoginDTO } from "../dto/auth.dto";

// // export async function loginHandler(req: Request, res: Response, next: NextFunction) {
// //   const { username, password } = req.body as LoginDTO;
// //   const result = await authService.login(username, password);

// //   res.status(StatusCodes.OK).json({
// //     message: "Login successful",
// //     data: result,
// //     success: true,
// //   });
// // }
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const user = await authService.getCurrentUser(userId);
// //   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// // }

// // export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
// //   const userId = req.user?.id;
// //   if (!userId) throw new UnauthorizedError("Not authenticated");
// //   const { oldPassword, newPassword } = req.body;
// //   await authService.changePassword(userId, oldPassword, newPassword);
// //   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// // }

// // export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
// //   const { token } = req.body;
// //   const result = await authService.refreshToken(token);
// //   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// // }
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import authService from "../services/auth.service";
// import { LoginDTO } from "../dto/auth.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// export async function loginHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { username, password } = req.body as LoginDTO;
//   // NEW - captured here so the login log can record where a login
//   // came from. req.ip requires "trust proxy" to be set correctly for
//   // the real client IP behind a reverse proxy (e.g. Railway) - falls
//   // back to the raw socket address if that's ever misconfigured, so
//   // this never throws even if the IP can't be determined.
//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   const result = await authService.login(
//     username,
//     password,
//     ipAddress,
//     userAgent,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Login successful",
//     data: result,
//     success: true,
//   });
// }

// export async function getMeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const user = await authService.getCurrentUser(userId);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Current user", data: user, success: true });
// }

// export async function changePasswordHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const { oldPassword, newPassword } = req.body;
//   // Phase 1A - changing the password ends every older session of this user
//   // (token_version is bumped). The response carries a fresh token so the
//   // screen the person is on can keep working; an older client that ignores it
//   // simply asks them to sign in again on its next request.
//   const result = await authService.changePassword(
//     userId,
//     oldPassword,
//     newPassword,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Password changed successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function refreshTokenHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { token } = req.body;
//   const result = await authService.refreshToken(token);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Token refreshed", data: result, success: true });
// }

// // NEW - genuinely didn't exist before, even though
// // authenticate.middleware.ts already referenced this exact path in
// // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // trail; the frontend still discards its own token client-side
// // regardless (tokens are stateless - there's nothing server-side to
// // invalidate here).
// export async function logoutHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const user = req.user;
//   if (!user) throw new UnauthorizedError("Not authenticated");

//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   await authService.logout(
//     user.id,
//     user.tenantId,
//     user.role,
//     ipAddress,
//     userAgent,
//   );

//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Logged out", data: null, success: true });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import authService from "../services/auth.service";
// import { LoginDTO } from "../dto/auth.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// export async function loginHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { username, password } = req.body as LoginDTO;
//   // NEW - captured here so the login log can record where a login
//   // came from. req.ip requires "trust proxy" to be set correctly for
//   // the real client IP behind a reverse proxy (e.g. Railway) - falls
//   // back to the raw socket address if that's ever misconfigured, so
//   // this never throws even if the IP can't be determined.
//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   const result = await authService.login(
//     username,
//     password,
//     ipAddress,
//     userAgent,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Login successful",
//     data: result,
//     success: true,
//   });
// }

// export async function getMeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const user = await authService.getCurrentUser(userId);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Current user", data: user, success: true });
// }

// export async function changePasswordHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const { oldPassword, newPassword } = req.body;
//   await authService.changePassword(userId, oldPassword, newPassword);
//   res
//     .status(StatusCodes.OK)
//     .json({
//       message: "Password changed successfully",
//       data: null,
//       success: true,
//     });
// }

// export async function refreshTokenHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { token } = req.body;
//   const result = await authService.refreshToken(token);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Token refreshed", data: result, success: true });
// }

// // NEW - genuinely didn't exist before, even though
// // authenticate.middleware.ts already referenced this exact path in
// // its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// // trail; the frontend still discards its own token client-side
// // regardless (tokens are stateless - there's nothing server-side to
// // invalidate here).
// export async function logoutHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const user = req.user;
//   if (!user) throw new UnauthorizedError("Not authenticated");

//   const ipAddress = req.ip || req.socket.remoteAddress || null;
//   const userAgent = req.get("user-agent") || null;

//   await authService.logout(
//     user.id,
//     user.tenantId,
//     user.role,
//     ipAddress,
//     userAgent,
//   );

//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Logged out", data: null, success: true });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import authService from "../services/auth.service";
// import { LoginDTO } from "../dto/auth.dto";

// export async function loginHandler(req: Request, res: Response, next: NextFunction) {
//   const { username, password } = req.body as LoginDTO;
//   const result = await authService.login(username, password);

//   res.status(StatusCodes.OK).json({
//     message: "Login successful",
//     data: result,
//     success: true,
//   });
// }
// import { UnauthorizedError } from "../utils/errors/app.error";

// export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const user = await authService.getCurrentUser(userId);
//   res.status(StatusCodes.OK).json({ message: "Current user", data: user, success: true });
// }

// export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
//   const userId = req.user?.id;
//   if (!userId) throw new UnauthorizedError("Not authenticated");
//   const { oldPassword, newPassword } = req.body;
//   await authService.changePassword(userId, oldPassword, newPassword);
//   res.status(StatusCodes.OK).json({ message: "Password changed successfully", data: null, success: true });
// }

// export async function refreshTokenHandler(req: Request, res: Response, next: NextFunction) {
//   const { token } = req.body;
//   const result = await authService.refreshToken(token);
//   res.status(StatusCodes.OK).json({ message: "Token refreshed", data: result, success: true });
// }
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { describeDevice, idleMinutesFor } from "../utils/sessionPolicy";
import authService from "../services/auth.service";
import { LoginDTO } from "../dto/auth.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { username, password, tenant, scope, hint, trustedDevice, mfa } =
    req.body as LoginDTO;
  // NEW - captured here so the login log can record where a login
  // came from. req.ip requires "trust proxy" to be set correctly for
  // the real client IP behind a reverse proxy (e.g. Railway) - falls
  // back to the raw socket address if that's ever misconfigured, so
  // this never throws even if the IP can't be determined.
  const ipAddress = req.ip || req.socket.remoteAddress || null;
  const userAgent = req.get("user-agent") || null;

  const result = await authService.login(
    username,
    password,
    ipAddress,
    userAgent,
    { tenant, scope, hint, trustedDevice, twoFactorCapable: mfa === true },
  );

  // NEW (2-step) - no token yet: the app must ask for a code / link an app.
  const pending = !("token" in result);
  res.status(StatusCodes.OK).json({
    message: pending ? "Verification needed" : "Login successful",
    data: result,
    success: true,
  });
}

export async function getMeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError("Not authenticated");
  const user = await authService.getCurrentUser(userId);
  // NEW (sessions) - lets the app know when to sign itself out for being idle
  // (0 = never), the same number the login response carries.
  const idleMinutes = idleMinutesFor(req.user!.role, {
    kioskLocked: req.user!.kioskLocked,
    client: describeDevice(req.get("user-agent") || null).client,
  });
  res.status(StatusCodes.OK).json({
    message: "Current user",
    data: { ...(user as any), idleMinutes },
    success: true,
  });
}

export async function changePasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError("Not authenticated");
  const { oldPassword, newPassword } = req.body;
  // Phase 1A - changing the password ends every older session of this user
  // (token_version is bumped). The response carries a fresh token so the
  // screen the person is on can keep working; an older client that ignores it
  // simply asks them to sign in again on its next request.
  const result = await authService.changePassword(
    userId,
    oldPassword,
    newPassword,
  );
  res.status(StatusCodes.OK).json({
    message: "Password changed successfully",
    data: result,
    success: true,
  });
}

export async function refreshTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { token } = req.body;
  const result = await authService.refreshToken(token);
  res
    .status(StatusCodes.OK)
    .json({ message: "Token refreshed", data: result, success: true });
}

// NEW - genuinely didn't exist before, even though
// authenticate.middleware.ts already referenced this exact path in
// its KIOSK_ALLOWED_PATHS list. Records a logout event for the audit
// trail; the frontend still discards its own token client-side
// regardless (tokens are stateless - there's nothing server-side to
// invalidate here).
export async function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const user = req.user;
  if (!user) throw new UnauthorizedError("Not authenticated");

  const ipAddress = req.ip || req.socket.remoteAddress || null;
  const userAgent = req.get("user-agent") || null;

  await authService.logout(
    user.id,
    user.tenantId,
    user.role,
    ipAddress,
    userAgent,
    user.sessionId,
  );

  res
    .status(StatusCodes.OK)
    .json({ message: "Logged out", data: null, success: true });
}
