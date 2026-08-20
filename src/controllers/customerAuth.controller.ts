// // // // // import { Request, Response, NextFunction } from "express";
// // // // // import { StatusCodes } from "http-status-codes";
// // // // // import customerAuthService from "../services/customerAuth.service";
// // // // // import { BadRequestError } from "../utils/errors/app.error";

// // // // // function requireTenantId(req: Request): string {
// // // // //   const tenantId = (req as any).tenantId;
// // // // //   if (!tenantId) {
// // // // //     throw new BadRequestError(
// // // // //       "Could not determine which branch/tenant this request is for",
// // // // //     );
// // // // //   }
// // // // //   return tenantId;
// // // // // }

// // // // // export async function requestOtpHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const tenantId = requireTenantId(req);
// // // // //   const { phone } = req.body;
// // // // //   if (!phone || String(phone).length !== 10) {
// // // // //     throw new BadRequestError("A valid 10-digit phone number is required");
// // // // //   }
// // // // //   const result = await customerAuthService.requestOtp(tenantId, phone);

// // // // //   res.status(StatusCodes.OK).json({
// // // // //     message: result.devCode
// // // // //       ? "OTP generated (SMS not wired yet - see devCode)"
// // // // //       : "OTP sent",
// // // // //     data: { devCode: result.devCode },
// // // // //     success: true,
// // // // //   });
// // // // // }

// // // // // export async function verifyOtpHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const tenantId = requireTenantId(req);
// // // // //   const { phone, code } = req.body;
// // // // //   if (!phone || !code) {
// // // // //     throw new BadRequestError("phone and code are required");
// // // // //   }
// // // // //   const result = await customerAuthService.verifyOtp(tenantId, phone, code);

// // // // //   res.status(StatusCodes.OK).json({
// // // // //     message: "OTP verified",
// // // // //     data: result,
// // // // //     success: true,
// // // // //   });
// // // // // }

// // // // // export async function setInitialPasswordHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const tenantId = requireTenantId(req);
// // // // //   const { customerId, token, newPassword } = req.body;
// // // // //   if (!customerId || !token || !newPassword) {
// // // // //     throw new BadRequestError(
// // // // //       "customerId, token, and newPassword are required",
// // // // //     );
// // // // //   }
// // // // //   const result = await customerAuthService.setInitialPassword(
// // // // //     tenantId,
// // // // //     customerId,
// // // // //     token,
// // // // //     newPassword,
// // // // //   );

// // // // //   res.status(StatusCodes.OK).json({
// // // // //     message: "Password set successfully",
// // // // //     data: result,
// // // // //     success: true,
// // // // //   });
// // // // // }

// // // // // export async function customerLoginHandler(
// // // // //   req: Request,
// // // // //   res: Response,
// // // // //   next: NextFunction,
// // // // // ) {
// // // // //   const tenantId = requireTenantId(req);
// // // // //   const { phone, password } = req.body;
// // // // //   if (!phone || !password) {
// // // // //     throw new BadRequestError("phone and password are required");
// // // // //   }
// // // // //   const result = await customerAuthService.login(tenantId, phone, password);

// // // // //   res.status(StatusCodes.OK).json({
// // // // //     message: "Signed in successfully",
// // // // //     data: result,
// // // // //     success: true,
// // // // //   });
// // // // // }

// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import customerAuthService from "../services/customerAuth.service";
// // // // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // // // function requireTenantId(req: Request): string {
// // // //   const tenantId = (req as any).tenantId;
// // // //   if (!tenantId) {
// // // //     throw new BadRequestError(
// // // //       "Could not determine which branch/tenant this request is for",
// // // //     );
// // // //   }
// // // //   return tenantId;
// // // // }

// // // // function requireCustomerSession(req: Request) {
// // // //   const session = req.customerSession;
// // // //   if (!session) {
// // // //     throw new UnauthorizedError("Not signed in");
// // // //   }
// // // //   return session;
// // // // }

// // // // export async function requestOtpHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const tenantId = requireTenantId(req);
// // // //   const { phone } = req.body;
// // // //   if (!phone || String(phone).length !== 10) {
// // // //     throw new BadRequestError("A valid 10-digit phone number is required");
// // // //   }
// // // //   const result = await customerAuthService.requestOtp(tenantId, phone);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: result.devCode
// // // //       ? "OTP generated (SMS not wired yet - see devCode)"
// // // //       : "OTP sent",
// // // //     data: { devCode: result.devCode },
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function verifyOtpHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const tenantId = requireTenantId(req);
// // // //   const { phone, code } = req.body;
// // // //   if (!phone || !code) {
// // // //     throw new BadRequestError("phone and code are required");
// // // //   }
// // // //   const result = await customerAuthService.verifyOtp(tenantId, phone, code);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "OTP verified",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function loginWithOtpHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const tenantId = requireTenantId(req);
// // // //   const { customerId, token } = req.body;
// // // //   if (!customerId || !token) {
// // // //     throw new BadRequestError("customerId and token are required");
// // // //   }
// // // //   const result = await customerAuthService.loginWithOtp(
// // // //     tenantId,
// // // //     customerId,
// // // //     token,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Signed in successfully",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function setInitialPasswordHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const tenantId = requireTenantId(req);
// // // //   const { customerId, token, newPassword } = req.body;
// // // //   if (!customerId || !token || !newPassword) {
// // // //     throw new BadRequestError(
// // // //       "customerId, token, and newPassword are required",
// // // //     );
// // // //   }
// // // //   const result = await customerAuthService.setInitialPassword(
// // // //     tenantId,
// // // //     customerId,
// // // //     token,
// // // //     newPassword,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Password set successfully",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function customerLoginHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const tenantId = requireTenantId(req);
// // // //   const { phone, password } = req.body;
// // // //   if (!phone || !password) {
// // // //     throw new BadRequestError("phone and password are required");
// // // //   }
// // // //   const result = await customerAuthService.login(tenantId, phone, password);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Signed in successfully",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // // NEW - refresh the profile list for an already-signed-in session,
// // // // // no phone/OTP/password re-entry needed. Reads tenantId + phone from
// // // // // the verified session token, never from the request body - a signed-
// // // // // in customer can only ever refresh THEIR OWN phone's profiles.
// // // // export async function getMyProfilesHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const session = requireCustomerSession(req);
// // // //   const data = await customerAuthService.getMyProfiles(
// // // //     session.tenantId,
// // // //     session.phone,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Profiles retrieved",
// // // //     data,
// // // //     success: true,
// // // //   });
// // // // }

// // // // // NEW - customer-safe branch list for the app's store picker/locator.
// // // // export async function getCustomerBranchesHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const session = requireCustomerSession(req);
// // // //   const data = await customerAuthService.getBranches(session.tenantId);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Branches retrieved",
// // // //     data,
// // // //     success: true,
// // // //   });
// // // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import customerAuthService from "../services/customerAuth.service";
// // // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // // function requireTenantId(req: Request): string {
// // //   const tenantId = (req as any).tenantId;
// // //   if (!tenantId) {
// // //     throw new BadRequestError(
// // //       "Could not determine which branch/tenant this request is for",
// // //     );
// // //   }
// // //   return tenantId;
// // // }

// // // function requireCustomerSession(req: Request) {
// // //   const session = req.customerSession;
// // //   if (!session) {
// // //     throw new UnauthorizedError("Not signed in");
// // //   }
// // //   return session;
// // // }

// // // // NEW - the smart-login pre-check. GET with a query param (not POST)
// // // // since this is a pure read, no OTP is generated or sent here.
// // // export async function checkPhoneHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const phone = req.query.phone as string | undefined;
// // //   if (!phone || String(phone).length !== 10) {
// // //     throw new BadRequestError("A valid 10-digit phone number is required");
// // //   }
// // //   const data = await customerAuthService.checkPhoneStatus(tenantId, phone);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Phone status checked",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // export async function requestOtpHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const { phone } = req.body;
// // //   if (!phone || String(phone).length !== 10) {
// // //     throw new BadRequestError("A valid 10-digit phone number is required");
// // //   }
// // //   const result = await customerAuthService.requestOtp(tenantId, phone);

// // //   res.status(StatusCodes.OK).json({
// // //     message: result.devCode
// // //       ? "OTP generated (SMS not wired yet - see devCode)"
// // //       : "OTP sent",
// // //     data: { devCode: result.devCode },
// // //     success: true,
// // //   });
// // // }

// // // export async function verifyOtpHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const { phone, code } = req.body;
// // //   if (!phone || !code) {
// // //     throw new BadRequestError("phone and code are required");
// // //   }
// // //   const result = await customerAuthService.verifyOtp(tenantId, phone, code);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "OTP verified",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function loginWithOtpHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const { customerId, token } = req.body;
// // //   if (!customerId || !token) {
// // //     throw new BadRequestError("customerId and token are required");
// // //   }
// // //   const result = await customerAuthService.loginWithOtp(
// // //     tenantId,
// // //     customerId,
// // //     token,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Signed in successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function setInitialPasswordHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const { customerId, token, newPassword } = req.body;
// // //   if (!customerId || !token || !newPassword) {
// // //     throw new BadRequestError(
// // //       "customerId, token, and newPassword are required",
// // //     );
// // //   }
// // //   const result = await customerAuthService.setInitialPassword(
// // //     tenantId,
// // //     customerId,
// // //     token,
// // //     newPassword,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Password set successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function customerLoginHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireTenantId(req);
// // //   const { phone, password } = req.body;
// // //   if (!phone || !password) {
// // //     throw new BadRequestError("phone and password are required");
// // //   }
// // //   const result = await customerAuthService.login(tenantId, phone, password);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Signed in successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - refresh the profile list for an already-signed-in session,
// // // // no phone/OTP/password re-entry needed. Reads tenantId + phone from
// // // // the verified session token, never from the request body - a signed-
// // // // in customer can only ever refresh THEIR OWN phone's profiles.
// // // export async function getMyProfilesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const session = requireCustomerSession(req);
// // //   const data = await customerAuthService.getMyProfiles(
// // //     session.tenantId,
// // //     session.phone,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Profiles retrieved",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - customer-safe branch list for the app's store picker/locator.
// // // export async function getCustomerBranchesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const session = requireCustomerSession(req);
// // //   const data = await customerAuthService.getBranches(session.tenantId);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Branches retrieved",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import customerAuthService from "../services/customerAuth.service";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // function requireTenantId(req: Request): string {
// //   const tenantId = (req as any).tenantId;
// //   if (!tenantId) {
// //     throw new BadRequestError(
// //       "Could not determine which branch/tenant this request is for",
// //     );
// //   }
// //   return tenantId;
// // }

// // function requireCustomerSession(req: Request) {
// //   const session = req.customerSession;
// //   if (!session) {
// //     throw new UnauthorizedError("Not signed in");
// //   }
// //   return session;
// // }

// // // NEW - the smart-login pre-check. GET with a query param (not POST)
// // // since this is a pure read, no OTP is generated or sent here.
// // export async function checkPhoneHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const phone = req.query.phone as string | undefined;
// //   if (!phone || String(phone).length !== 10) {
// //     throw new BadRequestError("A valid 10-digit phone number is required");
// //   }
// //   const data = await customerAuthService.checkPhoneStatus(tenantId, phone);

// //   res.status(StatusCodes.OK).json({
// //     message: "Phone status checked",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function requestOtpHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const { phone } = req.body;
// //   if (!phone || String(phone).length !== 10) {
// //     throw new BadRequestError("A valid 10-digit phone number is required");
// //   }
// //   const result = await customerAuthService.requestOtp(tenantId, phone);

// //   res.status(StatusCodes.OK).json({
// //     message: result.devCode
// //       ? "OTP generated (SMS not wired yet - see devCode)"
// //       : "OTP sent",
// //     data: { devCode: result.devCode },
// //     success: true,
// //   });
// // }

// // export async function verifyOtpHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const { phone, code } = req.body;
// //   if (!phone || !code) {
// //     throw new BadRequestError("phone and code are required");
// //   }
// //   const result = await customerAuthService.verifyOtp(tenantId, phone, code);

// //   res.status(StatusCodes.OK).json({
// //     message: "OTP verified",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function loginWithOtpHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const { customerId, token } = req.body;
// //   if (!customerId || !token) {
// //     throw new BadRequestError("customerId and token are required");
// //   }
// //   const result = await customerAuthService.loginWithOtp(
// //     tenantId,
// //     customerId,
// //     token,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Signed in successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function setInitialPasswordHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const { customerId, token, newPassword } = req.body;
// //   if (!customerId || !token || !newPassword) {
// //     throw new BadRequestError(
// //       "customerId, token, and newPassword are required",
// //     );
// //   }
// //   const result = await customerAuthService.setInitialPassword(
// //     tenantId,
// //     customerId,
// //     token,
// //     newPassword,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Password set successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function customerLoginHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireTenantId(req);
// //   const { phone, password } = req.body;
// //   if (!phone || !password) {
// //     throw new BadRequestError("phone and password are required");
// //   }
// //   const result = await customerAuthService.login(tenantId, phone, password);

// //   res.status(StatusCodes.OK).json({
// //     message: "Signed in successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // NEW - refresh the profile list for an already-signed-in session,
// // // no phone/OTP/password re-entry needed. Reads tenantId + phone from
// // // the verified session token, never from the request body - a signed-
// // // in customer can only ever refresh THEIR OWN phone's profiles.
// // export async function getMyProfilesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const session = requireCustomerSession(req);
// //   const data = await customerAuthService.getMyProfiles(
// //     session.tenantId,
// //     session.phone,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Profiles retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // // NEW - customer-safe branch list for the app's store picker/locator.
// // export async function getCustomerBranchesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const session = requireCustomerSession(req);
// //   const data = await customerAuthService.getBranches(session.tenantId);

// //   res.status(StatusCodes.OK).json({
// //     message: "Branches retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // // NEW - packages available at one specific branch, for the branch
// // // detail screen.
// // export async function getBranchPackagesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const session = requireCustomerSession(req);
// //   const data = await customerAuthService.getBranchPackages(
// //     session.tenantId,
// //     req.params.locationId,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Packages retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import customerAuthService from "../services/customerAuth.service";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function requireTenantId(req: Request): string {
//   const tenantId = (req as any).tenantId;
//   if (!tenantId) {
//     throw new BadRequestError(
//       "Could not determine which branch/tenant this request is for",
//     );
//   }
//   return tenantId;
// }

// function requireCustomerSession(req: Request) {
//   const session = req.customerSession;
//   if (!session) {
//     throw new UnauthorizedError("Not signed in");
//   }
//   return session;
// }

// // NEW - the smart-login pre-check. GET with a query param (not POST)
// // since this is a pure read, no OTP is generated or sent here.
// export async function checkPhoneHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const phone = req.query.phone as string | undefined;
//   if (!phone || String(phone).length !== 10) {
//     throw new BadRequestError("A valid 10-digit phone number is required");
//   }
//   const data = await customerAuthService.checkPhoneStatus(tenantId, phone);

//   res.status(StatusCodes.OK).json({
//     message: "Phone status checked",
//     data,
//     success: true,
//   });
// }

// export async function requestOtpHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const { phone } = req.body;
//   if (!phone || String(phone).length !== 10) {
//     throw new BadRequestError("A valid 10-digit phone number is required");
//   }
//   const result = await customerAuthService.requestOtp(tenantId, phone);

//   res.status(StatusCodes.OK).json({
//     message: result.devCode
//       ? "OTP generated (SMS not wired yet - see devCode)"
//       : "OTP sent",
//     data: { devCode: result.devCode },
//     success: true,
//   });
// }

// export async function verifyOtpHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const { phone, code } = req.body;
//   if (!phone || !code) {
//     throw new BadRequestError("phone and code are required");
//   }
//   const result = await customerAuthService.verifyOtp(tenantId, phone, code);

//   res.status(StatusCodes.OK).json({
//     message: "OTP verified",
//     data: result,
//     success: true,
//   });
// }

// export async function loginWithOtpHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const { customerId, token } = req.body;
//   if (!customerId || !token) {
//     throw new BadRequestError("customerId and token are required");
//   }
//   const result = await customerAuthService.loginWithOtp(
//     tenantId,
//     customerId,
//     token,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Signed in successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function setInitialPasswordHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const { customerId, token, newPassword } = req.body;
//   if (!customerId || !token || !newPassword) {
//     throw new BadRequestError(
//       "customerId, token, and newPassword are required",
//     );
//   }
//   const result = await customerAuthService.setInitialPassword(
//     tenantId,
//     customerId,
//     token,
//     newPassword,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Password set successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function customerLoginHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireTenantId(req);
//   const { phone, password } = req.body;
//   if (!phone || !password) {
//     throw new BadRequestError("phone and password are required");
//   }
//   const result = await customerAuthService.login(tenantId, phone, password);

//   res.status(StatusCodes.OK).json({
//     message: "Signed in successfully",
//     data: result,
//     success: true,
//   });
// }

// // NEW - refresh the profile list for an already-signed-in session,
// // no phone/OTP/password re-entry needed. Reads tenantId + phone from
// // the verified session token, never from the request body - a signed-
// // in customer can only ever refresh THEIR OWN phone's profiles.
// export async function getMyProfilesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const session = requireCustomerSession(req);
//   const data = await customerAuthService.getMyProfiles(
//     session.tenantId,
//     session.phone,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Profiles retrieved",
//     data,
//     success: true,
//   });
// }

// // NEW - customer-safe branch list for the app's store picker/locator.
// export async function getCustomerBranchesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const session = requireCustomerSession(req);
//   const data = await customerAuthService.getBranches(session.tenantId);

//   res.status(StatusCodes.OK).json({
//     message: "Branches retrieved",
//     data,
//     success: true,
//   });
// }

// // NEW - packages available at one specific branch, for the branch
// // detail screen.
// export async function getBranchPackagesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const session = requireCustomerSession(req);
//   const data = await customerAuthService.getBranchPackages(
//     session.tenantId,
//     req.params.locationId,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Packages retrieved",
//     data,
//     success: true,
//   });
// }

// // NEW - one profile's transaction history. customerId comes from the
// // URL, phone comes from the verified session - getMyTransactions()
// // itself checks the two actually match before returning anything.
// export async function getMyTransactionsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const session = requireCustomerSession(req);
//   const data = await customerAuthService.getMyTransactions(
//     session.tenantId,
//     session.phone,
//     req.params.customerId,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Transactions retrieved",
//     data,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import customerAuthService from "../services/customerAuth.service";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

function requireTenantId(req: Request): string {
  const tenantId = (req as any).tenantId;
  if (!tenantId) {
    throw new BadRequestError(
      "Could not determine which branch/tenant this request is for",
    );
  }
  return tenantId;
}

function requireCustomerSession(req: Request) {
  const session = req.customerSession;
  if (!session) {
    throw new UnauthorizedError("Not signed in");
  }
  return session;
}

// NEW - the smart-login pre-check. GET with a query param (not POST)
// since this is a pure read, no OTP is generated or sent here.
export async function checkPhoneHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const phone = req.query.phone as string | undefined;
  if (!phone || String(phone).length !== 10) {
    throw new BadRequestError("A valid 10-digit phone number is required");
  }
  const data = await customerAuthService.checkPhoneStatus(tenantId, phone);

  res.status(StatusCodes.OK).json({
    message: "Phone status checked",
    data,
    success: true,
  });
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

export async function loginWithOtpHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireTenantId(req);
  const { customerId, token } = req.body;
  if (!customerId || !token) {
    throw new BadRequestError("customerId and token are required");
  }
  const result = await customerAuthService.loginWithOtp(
    tenantId,
    customerId,
    token,
  );

  res.status(StatusCodes.OK).json({
    message: "Signed in successfully",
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

// NEW - refresh the profile list for an already-signed-in session,
// no phone/OTP/password re-entry needed. Reads tenantId + phone from
// the verified session token, never from the request body - a signed-
// in customer can only ever refresh THEIR OWN phone's profiles.
export async function getMyProfilesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = requireCustomerSession(req);
  const data = await customerAuthService.getMyProfiles(
    session.tenantId,
    session.phone,
  );

  res.status(StatusCodes.OK).json({
    message: "Profiles retrieved",
    data,
    success: true,
  });
}

// NEW - customer-safe branch list for the app's store picker/locator.
export async function getCustomerBranchesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = requireCustomerSession(req);
  const data = await customerAuthService.getBranches(session.tenantId);

  res.status(StatusCodes.OK).json({
    message: "Branches retrieved",
    data,
    success: true,
  });
}

// NEW - packages available at one specific branch, for the branch
// detail screen.
export async function getBranchPackagesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = requireCustomerSession(req);
  const data = await customerAuthService.getBranchPackages(
    session.tenantId,
    req.params.locationId,
  );

  res.status(StatusCodes.OK).json({
    message: "Packages retrieved",
    data,
    success: true,
  });
}

// NEW - one profile's transaction history. customerId comes from the
// URL, phone comes from the verified session - getMyTransactions()
// itself checks the two actually match before returning anything.
export async function getMyTransactionsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = requireCustomerSession(req);
  const data = await customerAuthService.getMyTransactions(
    session.tenantId,
    session.phone,
    req.params.customerId,
  );

  res.status(StatusCodes.OK).json({
    message: "Transactions retrieved",
    data,
    success: true,
  });
}

// NEW - one transaction's full detail, for the receipt screen.
export async function getMyTransactionByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = requireCustomerSession(req);
  const data = await customerAuthService.getMyTransactionById(
    session.tenantId,
    session.phone,
    req.params.transactionId,
  );

  res.status(StatusCodes.OK).json({
    message: "Transaction retrieved",
    data,
    success: true,
  });
}
