// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import { z } from "zod";
// // import birthdayWishService from "../services/birthdayWish.service";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function ctx(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId)
// //     throw new UnauthorizedError("No tenant context on this request");
// //   return {
// //     tenantId,
// //     userId: req.user!.id,
// //     role: req.user!.role,
// //     locationIds: req.user!.locationIds as string[],
// //   };
// // }

// // // Parsed here (not only in the router's validator) because the project's
// // // validateRequestBody middleware discards its parsed output - parsing in
// // // the handler is what actually enforces these limits.
// // const settingsSchema = z.object({
// //   enabled: z.boolean(),
// //   daysBefore: z.number().int().min(1).max(14),
// //   activeMonths: z.number().int().min(0).max(60),
// // });

// // const optOutSchema = z.object({ optOut: z.boolean() });

// // const testSendSchema = z.object({
// //   phone: z
// //     .string()
// //     .regex(/^(\+?91)?[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number"),
// // });

// // export async function getSettingsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = ctx(req);
// //   const data = await birthdayWishService.getSettings(tenantId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Birthday wish settings", data, success: true });
// // }

// // export async function saveSettingsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId, userId } = ctx(req);
// //   const body = settingsSchema.parse(req.body);
// //   const data = await birthdayWishService.saveSettings(tenantId, userId, body);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Birthday wish settings saved", data, success: true });
// // }

// // export async function previewHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = ctx(req);
// //   const data = await birthdayWishService.preview(tenantId);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Birthday wish preview", data, success: true });
// // }

// // export async function sendNowHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = ctx(req);
// //   const data = await birthdayWishService.runForTenant(tenantId, "manual");
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Birthday wishes processed", data, success: true });
// // }

// // export async function listLogHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = ctx(req);
// //   const limit = Number(req.query.limit) || 50;
// //   const data = await birthdayWishService.listLog(tenantId, limit);
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Birthday wish log", data, success: true });
// // }

// // export async function setOptOutHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId, role, locationIds } = ctx(req);
// //   const { optOut } = optOutSchema.parse(req.body);
// //   // A branch admin may only change customers of their own branches.
// //   const allowed = role === "location_admin" ? locationIds : null;
// //   const data = await birthdayWishService.setOptOut(
// //     tenantId,
// //     String(req.params.customerId),
// //     optOut,
// //     allowed,
// //   );
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Marketing preference updated", data, success: true });
// // }

// // export async function testSendHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { tenantId } = ctx(req);
// //   const { phone } = testSendSchema.parse(req.body);
// //   const data = await birthdayWishService.sendTest(
// //     tenantId,
// //     phone.replace(/^\+?91/, ""),
// //   );
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Test message sent", data, success: true });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import { z } from "zod";
// import birthdayWishService from "../services/birthdayWish.service";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function ctx(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds as string[],
//   };
// }

// // Parsed here (not only in the router's validator) because the project's
// // validateRequestBody middleware discards its parsed output - parsing in
// // the handler is what actually enforces these limits.
// const settingsSchema = z.object({
//   enabled: z.boolean(),
//   daysBefore: z.number().int().min(1).max(14),
//   activeMonths: z.number().int().min(0).max(60),
// });

// const optOutSchema = z.object({ optOut: z.boolean() });

// const testSendSchema = z.object({
//   phone: z
//     .string()
//     .regex(/^(\+?91)?[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number"),
// });

// export async function getSettingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const data = await birthdayWishService.getSettings(tenantId);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wish settings", data, success: true });
// }

// export async function saveSettingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, userId } = ctx(req);
//   const body = settingsSchema.parse(req.body);
//   const data = await birthdayWishService.saveSettings(tenantId, userId, body);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wish settings saved", data, success: true });
// }

// export async function previewHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const data = await birthdayWishService.preview(tenantId);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wish preview", data, success: true });
// }

// export async function sendNowHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const data = await birthdayWishService.runForTenant(tenantId, "manual");
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wishes processed", data, success: true });
// }

// export async function listLogHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, role, locationIds } = ctx(req);
//   // Owner sees every branch; a branch admin only sees messages that went to
//   // customers of their own branch(es).
//   const allowed = role === "location_admin" ? locationIds : null;
//   const data = await birthdayWishService.listLog(tenantId, {
//     page: Number(req.query.page) || 1,
//     pageSize: Number(req.query.pageSize) || 10,
//     status: typeof req.query.status === "string" ? req.query.status : null,
//     allowedLocationIds: allowed,
//   });
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wish log", data, success: true });
// }

// export async function setOptOutHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, role, locationIds } = ctx(req);
//   const { optOut } = optOutSchema.parse(req.body);
//   // A branch admin may only change customers of their own branches.
//   const allowed = role === "location_admin" ? locationIds : null;
//   const data = await birthdayWishService.setOptOut(
//     tenantId,
//     String(req.params.customerId),
//     optOut,
//     allowed,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Marketing preference updated", data, success: true });
// }

// export async function testSendHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const { phone } = testSendSchema.parse(req.body);
//   const data = await birthdayWishService.sendTest(
//     tenantId,
//     phone.replace(/^\+?91/, ""),
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Test message sent", data, success: true });
// }

// export async function listOptOutsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, role, locationIds } = ctx(req);
//   const allowed = role === "location_admin" ? locationIds : null;
//   const data = await birthdayWishService.listOptOutIds(tenantId, allowed);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Opted-out customers", data, success: true });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import { z } from "zod";
// import birthdayWishService from "../services/birthdayWish.service";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function ctx(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds as string[],
//   };
// }

// // Parsed here (not only in the router's validator) because the project's
// // validateRequestBody middleware discards its parsed output - parsing in
// // the handler is what actually enforces these limits.
// const settingsSchema = z.object({
//   enabled: z.boolean(),
//   daysBefore: z.number().int().min(1).max(14),
//   activeMonths: z.number().int().min(0).max(60),
// });

// const optOutSchema = z.object({ optOut: z.boolean() });

// const testSendSchema = z.object({
//   phone: z
//     .string()
//     .regex(/^(\+?91)?[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number"),
// });

// export async function getSettingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const data = await birthdayWishService.getSettings(tenantId);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wish settings", data, success: true });
// }

// export async function saveSettingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, userId } = ctx(req);
//   const body = settingsSchema.parse(req.body);
//   const data = await birthdayWishService.saveSettings(tenantId, userId, body);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wish settings saved", data, success: true });
// }

// export async function previewHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const data = await birthdayWishService.preview(tenantId);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wish preview", data, success: true });
// }

// export async function sendNowHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const data = await birthdayWishService.runForTenant(tenantId, "manual");
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wishes processed", data, success: true });
// }

// export async function listLogHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const limit = Number(req.query.limit) || 50;
//   const data = await birthdayWishService.listLog(tenantId, limit);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Birthday wish log", data, success: true });
// }

// export async function setOptOutHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId, role, locationIds } = ctx(req);
//   const { optOut } = optOutSchema.parse(req.body);
//   // A branch admin may only change customers of their own branches.
//   const allowed = role === "location_admin" ? locationIds : null;
//   const data = await birthdayWishService.setOptOut(
//     tenantId,
//     String(req.params.customerId),
//     optOut,
//     allowed,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Marketing preference updated", data, success: true });
// }

// export async function testSendHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { tenantId } = ctx(req);
//   const { phone } = testSendSchema.parse(req.body);
//   const data = await birthdayWishService.sendTest(
//     tenantId,
//     phone.replace(/^\+?91/, ""),
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Test message sent", data, success: true });
// }

import { isBranchScopedAdmin } from "../constants/roles.registry";
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import birthdayWishService from "../services/birthdayWish.service";
import { UnauthorizedError } from "../utils/errors/app.error";

function ctx(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds as string[],
  };
}

// Parsed here (not only in the router's validator) because the project's
// validateRequestBody middleware discards its parsed output - parsing in
// the handler is what actually enforces these limits.
const settingsSchema = z.object({
  enabled: z.boolean(),
  daysBefore: z.number().int().min(1).max(14),
  activeMonths: z.number().int().min(0).max(60),
});

const optOutSchema = z.object({ optOut: z.boolean() });

const testSendSchema = z.object({
  phone: z
    .string()
    .regex(/^(\+?91)?[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number"),
});

export async function getSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = ctx(req);
  const data = await birthdayWishService.getSettings(tenantId);
  res
    .status(StatusCodes.OK)
    .json({ message: "Birthday wish settings", data, success: true });
}

export async function saveSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId, userId } = ctx(req);
  const body = settingsSchema.parse(req.body);
  const data = await birthdayWishService.saveSettings(tenantId, userId, body);
  res
    .status(StatusCodes.OK)
    .json({ message: "Birthday wish settings saved", data, success: true });
}

export async function previewHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = ctx(req);
  const data = await birthdayWishService.preview(tenantId);
  res
    .status(StatusCodes.OK)
    .json({ message: "Birthday wish preview", data, success: true });
}

export async function sendNowHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = ctx(req);
  const data = await birthdayWishService.runForTenant(tenantId, "manual");
  res
    .status(StatusCodes.OK)
    .json({ message: "Birthday wishes processed", data, success: true });
}

export async function listLogHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId, role, locationIds } = ctx(req);
  // Owner sees every branch; a branch admin only sees messages that went to
  // customers of their own branch(es).
  const allowed = isBranchScopedAdmin(role) ? locationIds : null;
  const data = await birthdayWishService.listLog(tenantId, {
    page: Number(req.query.page) || 1,
    pageSize: Number(req.query.pageSize) || 10,
    status: typeof req.query.status === "string" ? req.query.status : null,
    allowedLocationIds: allowed,
  });
  res
    .status(StatusCodes.OK)
    .json({ message: "Birthday wish log", data, success: true });
}

export async function setOptOutHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId, role, locationIds } = ctx(req);
  const { optOut } = optOutSchema.parse(req.body);
  // A branch admin may only change customers of their own branches.
  const allowed = isBranchScopedAdmin(role) ? locationIds : null;
  const data = await birthdayWishService.setOptOut(
    tenantId,
    String(req.params.customerId),
    optOut,
    allowed,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Marketing preference updated", data, success: true });
}

export async function testSendHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId } = ctx(req);
  const { phone } = testSendSchema.parse(req.body);
  const data = await birthdayWishService.sendTest(
    tenantId,
    phone.replace(/^\+?91/, ""),
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Test message sent", data, success: true });
}

export async function listOptOutsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { tenantId, role, locationIds } = ctx(req);
  const allowed = isBranchScopedAdmin(role) ? locationIds : null;
  const data = await birthdayWishService.listOptOutIds(tenantId, allowed);
  res
    .status(StatusCodes.OK)
    .json({ message: "Opted-out customers", data, success: true });
}
