// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import cashDrawerService from "../services/cashDrawer.service";
// // import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";
// // import { istTodayISO } from "../utils/date.util";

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

// // export async function getBalancesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.params.locationId;
// //   const result = await cashDrawerService.getBalances(creator, locationId);
// //   res.status(StatusCodes.OK).json({
// //     message: "Cash drawer balances retrieved",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function initializeDrawerHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, openingMain, openingPetty } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (openingMain === undefined || openingPetty === undefined) {
// //     throw new BadRequestError("openingMain and openingPetty are required");
// //   }
// //   const result = await cashDrawerService.initializeDrawer(
// //     creator,
// //     locationId,
// //     Number(openingMain),
// //     Number(openingPetty),
// //   );
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Cash drawer initialized",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function transferToPettyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, amount, note } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (amount === undefined) throw new BadRequestError("amount is required");
// //   const result = await cashDrawerService.transferToPetty(
// //     creator,
// //     locationId,
// //     Number(amount),
// //     note,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Transfer completed",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function manualAdjustmentHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, account, amount, reason } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (account !== "main" && account !== "petty") {
// //     throw new BadRequestError('account must be "main" or "petty"');
// //   }
// //   if (amount === undefined) throw new BadRequestError("amount is required");
// //   const result = await cashDrawerService.manualAdjustment(
// //     creator,
// //     locationId,
// //     account,
// //     Number(amount),
// //     reason,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Adjustment recorded",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getOrOpenTodayHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.params.locationId;
// //   const day = await cashDrawerService.getOrOpenToday(creator, locationId);
// //   res.status(StatusCodes.OK).json({
// //     message: "Today's drawer status",
// //     data: day,
// //     success: true,
// //   });
// // }

// // export async function closeDayHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, countedMain, countedPetty, varianceNote } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (countedMain === undefined || countedPetty === undefined) {
// //     throw new BadRequestError("countedMain and countedPetty are required");
// //   }
// //   const day = await cashDrawerService.closeDay(
// //     creator,
// //     locationId,
// //     Number(countedMain),
// //     Number(countedPetty),
// //     varianceNote,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Day closed and reconciled",
// //     data: day,
// //     success: true,
// //   });
// // }

// // export async function reopenDayHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, reason } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (!reason)
// //     throw new BadRequestError("reason is required to reopen a closed day");
// //   const day = await cashDrawerService.reopenDay(creator, locationId, reason);
// //   res.status(StatusCodes.OK).json({
// //     message: "Drawer reopened for today",
// //     data: day,
// //     success: true,
// //   });
// // }

// // // NEW - super-admin-only correction endpoint for a day's opening
// // // balance, genuinely for fixing CashDrawerDay records created before
// // // the getOrOpenToday() fix shipped.
// // // export async function recalculateDayOpeningHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const { locationId, date } = req.body;
// // //   if (!locationId) throw new BadRequestError("locationId is required");
// // //   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
// // //   const result = await cashDrawerService.recalculateDayOpening(
// // //     creator,
// // //     locationId,
// // //     date,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Opening balance recalculated from the ledger",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // export async function recalculateDayOpeningHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, date, manualOpeningMain, manualOpeningPetty } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
// //   // NEW - both-or-neither: a half-filled manual override is almost
// //   // certainly a mistake (e.g. Main typed but Petty forgotten), so
// //   // this rejects it outright rather than silently falling back to
// //   // auto-calculating the one that's missing.
// //   const hasMain = manualOpeningMain !== undefined;
// //   const hasPetty = manualOpeningPetty !== undefined;
// //   if (hasMain !== hasPetty) {
// //     throw new BadRequestError(
// //       "Provide both manualOpeningMain and manualOpeningPetty together, or neither",
// //     );
// //   }
// //   const result = await cashDrawerService.recalculateDayOpening(
// //     creator,
// //     locationId,
// //     date,
// //     hasMain ? Number(manualOpeningMain) : undefined,
// //     hasPetty ? Number(manualOpeningPetty) : undefined,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: result.isManual
// //       ? "Opening balance set manually"
// //       : "Opening balance recalculated from the ledger",
// //     data: result,
// //     success: true,
// //   });
// // }
// // export async function listLedgerHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   // NEW - "gst" | "non_gst" | "no_bill". Any other/missing value is
// //   // just ignored (same pattern as expenseReport.controller.ts), so an
// //   // older frontend that never sends this still gets today's behavior.
// //   const billTypeRaw = req.query.billType;
// //   const billType =
// //     billTypeRaw === "gst" ||
// //     billTypeRaw === "non_gst" ||
// //     billTypeRaw === "no_bill"
// //       ? billTypeRaw
// //       : undefined;
// //   const result = await cashDrawerService.listLedger(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     account: req.query.account as any,
// //     movementType: req.query.movementType as any,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     page,
// //     pageSize,
// //     billType,
// //   });
// //   res.status(StatusCodes.OK).json({
// //     message: "Cash drawer ledger retrieved",
// //     data: result.entries,
// //     pagination: result.pagination,
// //     success: true,
// //   });
// // }

// // export async function getDailySummaryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.params.locationId;
// //   const date = (req.query.date as string) || istTodayISO();
// //   const result = await cashDrawerService.getDailySummary(
// //     creator.tenantId,
// //     locationId,
// //     date,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Daily summary retrieved",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getRangeReportHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cashDrawerService.getRangeReport(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //   });
// //   res.status(StatusCodes.OK).json({
// //     message: "Cash drawer report retrieved",
// //     data: result,
// //     success: true,
// //   });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import cashDrawerService from "../services/cashDrawer.service";
// // import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";
// // import { istTodayISO } from "../utils/date.util";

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

// // export async function getBalancesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.params.locationId;
// //   const result = await cashDrawerService.getBalances(creator, locationId);
// //   res.status(StatusCodes.OK).json({
// //     message: "Cash drawer balances retrieved",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function initializeDrawerHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, openingMain, openingPetty } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (openingMain === undefined || openingPetty === undefined) {
// //     throw new BadRequestError("openingMain and openingPetty are required");
// //   }
// //   const result = await cashDrawerService.initializeDrawer(
// //     creator,
// //     locationId,
// //     Number(openingMain),
// //     Number(openingPetty),
// //   );
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Cash drawer initialized",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function transferToPettyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, amount, note } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (amount === undefined) throw new BadRequestError("amount is required");
// //   const result = await cashDrawerService.transferToPetty(
// //     creator,
// //     locationId,
// //     Number(amount),
// //     note,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Transfer completed",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function manualAdjustmentHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, account, amount, reason } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (account !== "main" && account !== "petty") {
// //     throw new BadRequestError('account must be "main" or "petty"');
// //   }
// //   if (amount === undefined) throw new BadRequestError("amount is required");
// //   const result = await cashDrawerService.manualAdjustment(
// //     creator,
// //     locationId,
// //     account,
// //     Number(amount),
// //     reason,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Adjustment recorded",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getOrOpenTodayHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.params.locationId;
// //   const day = await cashDrawerService.getOrOpenToday(creator, locationId);
// //   res.status(StatusCodes.OK).json({
// //     message: "Today's drawer status",
// //     data: day,
// //     success: true,
// //   });
// // }

// // export async function closeDayHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, countedMain, countedPetty, varianceNote } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (countedMain === undefined || countedPetty === undefined) {
// //     throw new BadRequestError("countedMain and countedPetty are required");
// //   }
// //   const day = await cashDrawerService.closeDay(
// //     creator,
// //     locationId,
// //     Number(countedMain),
// //     Number(countedPetty),
// //     varianceNote,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Day closed and reconciled",
// //     data: day,
// //     success: true,
// //   });
// // }

// // export async function reopenDayHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, reason } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (!reason)
// //     throw new BadRequestError("reason is required to reopen a closed day");
// //   const day = await cashDrawerService.reopenDay(creator, locationId, reason);
// //   res.status(StatusCodes.OK).json({
// //     message: "Drawer reopened for today",
// //     data: day,
// //     success: true,
// //   });
// // }

// // // NEW - super-admin-only correction endpoint for a day's opening
// // // balance, genuinely for fixing CashDrawerDay records created before
// // // the getOrOpenToday() fix shipped.
// // // export async function recalculateDayOpeningHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const { locationId, date } = req.body;
// // //   if (!locationId) throw new BadRequestError("locationId is required");
// // //   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
// // //   const result = await cashDrawerService.recalculateDayOpening(
// // //     creator,
// // //     locationId,
// // //     date,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Opening balance recalculated from the ledger",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // export async function recalculateDayOpeningHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, date, manualOpeningMain, manualOpeningPetty } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
// //   // NEW - both-or-neither: a half-filled manual override is almost
// //   // certainly a mistake (e.g. Main typed but Petty forgotten), so
// //   // this rejects it outright rather than silently falling back to
// //   // auto-calculating the one that's missing.
// //   const hasMain = manualOpeningMain !== undefined;
// //   const hasPetty = manualOpeningPetty !== undefined;
// //   if (hasMain !== hasPetty) {
// //     throw new BadRequestError(
// //       "Provide both manualOpeningMain and manualOpeningPetty together, or neither",
// //     );
// //   }
// //   const result = await cashDrawerService.recalculateDayOpening(
// //     creator,
// //     locationId,
// //     date,
// //     hasMain ? Number(manualOpeningMain) : undefined,
// //     hasPetty ? Number(manualOpeningPetty) : undefined,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: result.isManual
// //       ? "Opening balance set manually"
// //       : "Opening balance recalculated from the ledger",
// //     data: result,
// //     success: true,
// //   });
// // }
// // export async function listLedgerHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   const result = await cashDrawerService.listLedger(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     account: req.query.account as any,
// //     movementType: req.query.movementType as any,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     page,
// //     pageSize,
// //   });
// //   res.status(StatusCodes.OK).json({
// //     message: "Cash drawer ledger retrieved",
// //     data: result.entries,
// //     pagination: result.pagination,
// //     success: true,
// //   });
// // }

// // export async function getDailySummaryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.params.locationId;
// //   const date = (req.query.date as string) || istTodayISO();
// //   const result = await cashDrawerService.getDailySummary(
// //     creator.tenantId,
// //     locationId,
// //     date,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Daily summary retrieved",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getRangeReportHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cashDrawerService.getRangeReport(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //   });
// //   res.status(StatusCodes.OK).json({
// //     message: "Cash drawer report retrieved",
// //     data: result,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import cashDrawerService from "../services/cashDrawer.service";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";
// import { istTodayISO } from "../utils/date.util";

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

// export async function getBalancesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const result = await cashDrawerService.getBalances(creator, locationId);
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer balances retrieved",
//     data: result,
//     success: true,
//   });
// }

// export async function initializeDrawerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, openingMain, openingPetty } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (openingMain === undefined || openingPetty === undefined) {
//     throw new BadRequestError("openingMain and openingPetty are required");
//   }
//   const result = await cashDrawerService.initializeDrawer(
//     creator,
//     locationId,
//     Number(openingMain),
//     Number(openingPetty),
//   );
//   res.status(StatusCodes.CREATED).json({
//     message: "Cash drawer initialized",
//     data: result,
//     success: true,
//   });
// }

// export async function transferToPettyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, amount, note } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (amount === undefined) throw new BadRequestError("amount is required");
//   const result = await cashDrawerService.transferToPetty(
//     creator,
//     locationId,
//     Number(amount),
//     note,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Transfer completed",
//     data: result,
//     success: true,
//   });
// }

// export async function manualAdjustmentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, account, amount, reason } = req.body;
//   if (!locationId || typeof locationId !== "string") {
//     throw new BadRequestError("locationId is required");
//   }
//   if (account !== "main" && account !== "petty") {
//     throw new BadRequestError('account must be "main" or "petty"');
//   }
//   if (amount === undefined) throw new BadRequestError("amount is required");
//   // NEW - reject junk before it reaches the ledger. Only a real number (or a
//   // numeric string) is accepted - not true/false/objects/arrays.
//   if (
//     (typeof amount !== "number" && typeof amount !== "string") ||
//     (typeof amount === "string" && amount.trim() === "")
//   ) {
//     throw new BadRequestError("amount must be a number");
//   }
//   const numericAmount = Number(amount);
//   if (!Number.isFinite(numericAmount) || numericAmount === 0) {
//     throw new BadRequestError("amount must be a non-zero number");
//   }
//   if (Number(numericAmount.toFixed(2)) !== numericAmount) {
//     throw new BadRequestError("amount can have at most 2 decimal places");
//   }
//   if (Math.abs(numericAmount) > 10000000) {
//     throw new BadRequestError(
//       "amount is too large (max Rs 1,00,00,000 per entry)",
//     );
//   }
//   if (typeof reason !== "string") {
//     throw new BadRequestError(
//       "A genuine reason (5+ characters) is required for a manual adjustment",
//     );
//   }
//   if (reason.trim().length > 300) {
//     throw new BadRequestError("reason is too long (max 300 characters)");
//   }
//   const result = await cashDrawerService.manualAdjustment(
//     creator,
//     locationId,
//     account,
//     numericAmount,
//     reason.trim(),
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Adjustment recorded",
//     data: result,
//     success: true,
//   });
// }

// export async function getOrOpenTodayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const day = await cashDrawerService.getOrOpenToday(creator, locationId);
//   res.status(StatusCodes.OK).json({
//     message: "Today's drawer status",
//     data: day,
//     success: true,
//   });
// }

// export async function closeDayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, countedMain, countedPetty, varianceNote } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (countedMain === undefined || countedPetty === undefined) {
//     throw new BadRequestError("countedMain and countedPetty are required");
//   }
//   const day = await cashDrawerService.closeDay(
//     creator,
//     locationId,
//     Number(countedMain),
//     Number(countedPetty),
//     varianceNote,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Day closed and reconciled",
//     data: day,
//     success: true,
//   });
// }

// export async function reopenDayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, reason } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (!reason)
//     throw new BadRequestError("reason is required to reopen a closed day");
//   const day = await cashDrawerService.reopenDay(creator, locationId, reason);
//   res.status(StatusCodes.OK).json({
//     message: "Drawer reopened for today",
//     data: day,
//     success: true,
//   });
// }

// // NEW - super-admin-only correction endpoint for a day's opening
// // balance, genuinely for fixing CashDrawerDay records created before
// // the getOrOpenToday() fix shipped.
// // export async function recalculateDayOpeningHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, date } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
// //   const result = await cashDrawerService.recalculateDayOpening(
// //     creator,
// //     locationId,
// //     date,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Opening balance recalculated from the ledger",
// //     data: result,
// //     success: true,
// //   });
// // }
// export async function recalculateDayOpeningHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, date, manualOpeningMain, manualOpeningPetty } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
//   // NEW - both-or-neither: a half-filled manual override is almost
//   // certainly a mistake (e.g. Main typed but Petty forgotten), so
//   // this rejects it outright rather than silently falling back to
//   // auto-calculating the one that's missing.
//   const hasMain = manualOpeningMain !== undefined;
//   const hasPetty = manualOpeningPetty !== undefined;
//   if (hasMain !== hasPetty) {
//     throw new BadRequestError(
//       "Provide both manualOpeningMain and manualOpeningPetty together, or neither",
//     );
//   }
//   const result = await cashDrawerService.recalculateDayOpening(
//     creator,
//     locationId,
//     date,
//     hasMain ? Number(manualOpeningMain) : undefined,
//     hasPetty ? Number(manualOpeningPetty) : undefined,
//   );
//   res.status(StatusCodes.OK).json({
//     message: result.isManual
//       ? "Opening balance set manually"
//       : "Opening balance recalculated from the ledger",
//     data: result,
//     success: true,
//   });
// }
// export async function listLedgerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   // NEW - "gst" | "non_gst" | "no_bill". Any other/missing value is
//   // just ignored (same pattern as expenseReport.controller.ts), so an
//   // older frontend that never sends this still gets today's behavior.
//   const billTypeRaw = req.query.billType;
//   const billType =
//     billTypeRaw === "gst" ||
//     billTypeRaw === "non_gst" ||
//     billTypeRaw === "no_bill"
//       ? billTypeRaw
//       : undefined;
//   const result = await cashDrawerService.listLedger(creator, {
//     locationId: req.query.locationId as string | undefined,
//     account: req.query.account as any,
//     movementType: req.query.movementType as any,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     page,
//     pageSize,
//     billType,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer ledger retrieved",
//     data: result.entries,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function getDailySummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const date = (req.query.date as string) || istTodayISO();
//   const result = await cashDrawerService.getDailySummary(
//     creator.tenantId,
//     locationId,
//     date,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Daily summary retrieved",
//     data: result,
//     success: true,
//   });
// }

// export async function getRangeReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cashDrawerService.getRangeReport(creator, {
//     locationId: req.query.locationId as string | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer report retrieved",
//     data: result,
//     success: true,
//   });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import cashDrawerService from "../services/cashDrawer.service";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";
// import { istTodayISO } from "../utils/date.util";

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

// export async function getBalancesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const result = await cashDrawerService.getBalances(creator, locationId);
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer balances retrieved",
//     data: result,
//     success: true,
//   });
// }

// export async function initializeDrawerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, openingMain, openingPetty } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (openingMain === undefined || openingPetty === undefined) {
//     throw new BadRequestError("openingMain and openingPetty are required");
//   }
//   const result = await cashDrawerService.initializeDrawer(
//     creator,
//     locationId,
//     Number(openingMain),
//     Number(openingPetty),
//   );
//   res.status(StatusCodes.CREATED).json({
//     message: "Cash drawer initialized",
//     data: result,
//     success: true,
//   });
// }

// export async function transferToPettyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, amount, note } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (amount === undefined) throw new BadRequestError("amount is required");
//   const result = await cashDrawerService.transferToPetty(
//     creator,
//     locationId,
//     Number(amount),
//     note,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Transfer completed",
//     data: result,
//     success: true,
//   });
// }

// export async function manualAdjustmentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, account, amount, reason } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (account !== "main" && account !== "petty") {
//     throw new BadRequestError('account must be "main" or "petty"');
//   }
//   if (amount === undefined) throw new BadRequestError("amount is required");
//   const result = await cashDrawerService.manualAdjustment(
//     creator,
//     locationId,
//     account,
//     Number(amount),
//     reason,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Adjustment recorded",
//     data: result,
//     success: true,
//   });
// }

// export async function getOrOpenTodayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const day = await cashDrawerService.getOrOpenToday(creator, locationId);
//   res.status(StatusCodes.OK).json({
//     message: "Today's drawer status",
//     data: day,
//     success: true,
//   });
// }

// export async function closeDayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, countedMain, countedPetty, varianceNote } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (countedMain === undefined || countedPetty === undefined) {
//     throw new BadRequestError("countedMain and countedPetty are required");
//   }
//   const day = await cashDrawerService.closeDay(
//     creator,
//     locationId,
//     Number(countedMain),
//     Number(countedPetty),
//     varianceNote,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Day closed and reconciled",
//     data: day,
//     success: true,
//   });
// }

// export async function reopenDayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, reason } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (!reason)
//     throw new BadRequestError("reason is required to reopen a closed day");
//   const day = await cashDrawerService.reopenDay(creator, locationId, reason);
//   res.status(StatusCodes.OK).json({
//     message: "Drawer reopened for today",
//     data: day,
//     success: true,
//   });
// }

// // NEW - super-admin-only correction endpoint for a day's opening
// // balance, genuinely for fixing CashDrawerDay records created before
// // the getOrOpenToday() fix shipped.
// // export async function recalculateDayOpeningHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, date } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
// //   const result = await cashDrawerService.recalculateDayOpening(
// //     creator,
// //     locationId,
// //     date,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Opening balance recalculated from the ledger",
// //     data: result,
// //     success: true,
// //   });
// // }
// export async function recalculateDayOpeningHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, date, manualOpeningMain, manualOpeningPetty } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
//   // NEW - both-or-neither: a half-filled manual override is almost
//   // certainly a mistake (e.g. Main typed but Petty forgotten), so
//   // this rejects it outright rather than silently falling back to
//   // auto-calculating the one that's missing.
//   const hasMain = manualOpeningMain !== undefined;
//   const hasPetty = manualOpeningPetty !== undefined;
//   if (hasMain !== hasPetty) {
//     throw new BadRequestError(
//       "Provide both manualOpeningMain and manualOpeningPetty together, or neither",
//     );
//   }
//   const result = await cashDrawerService.recalculateDayOpening(
//     creator,
//     locationId,
//     date,
//     hasMain ? Number(manualOpeningMain) : undefined,
//     hasPetty ? Number(manualOpeningPetty) : undefined,
//   );
//   res.status(StatusCodes.OK).json({
//     message: result.isManual
//       ? "Opening balance set manually"
//       : "Opening balance recalculated from the ledger",
//     data: result,
//     success: true,
//   });
// }
// export async function listLedgerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   // NEW - "gst" | "non_gst" | "no_bill". Any other/missing value is
//   // just ignored (same pattern as expenseReport.controller.ts), so an
//   // older frontend that never sends this still gets today's behavior.
//   const billTypeRaw = req.query.billType;
//   const billType =
//     billTypeRaw === "gst" ||
//     billTypeRaw === "non_gst" ||
//     billTypeRaw === "no_bill"
//       ? billTypeRaw
//       : undefined;
//   const result = await cashDrawerService.listLedger(creator, {
//     locationId: req.query.locationId as string | undefined,
//     account: req.query.account as any,
//     movementType: req.query.movementType as any,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     page,
//     pageSize,
//     billType,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer ledger retrieved",
//     data: result.entries,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function getDailySummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const date = (req.query.date as string) || istTodayISO();
//   const result = await cashDrawerService.getDailySummary(
//     creator.tenantId,
//     locationId,
//     date,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Daily summary retrieved",
//     data: result,
//     success: true,
//   });
// }

// export async function getRangeReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cashDrawerService.getRangeReport(creator, {
//     locationId: req.query.locationId as string | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer report retrieved",
//     data: result,
//     success: true,
//   });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import cashDrawerService from "../services/cashDrawer.service";
// import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";
// import { istTodayISO } from "../utils/date.util";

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

// export async function getBalancesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const result = await cashDrawerService.getBalances(creator, locationId);
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer balances retrieved",
//     data: result,
//     success: true,
//   });
// }

// export async function initializeDrawerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, openingMain, openingPetty } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (openingMain === undefined || openingPetty === undefined) {
//     throw new BadRequestError("openingMain and openingPetty are required");
//   }
//   const result = await cashDrawerService.initializeDrawer(
//     creator,
//     locationId,
//     Number(openingMain),
//     Number(openingPetty),
//   );
//   res.status(StatusCodes.CREATED).json({
//     message: "Cash drawer initialized",
//     data: result,
//     success: true,
//   });
// }

// export async function transferToPettyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, amount, note } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (amount === undefined) throw new BadRequestError("amount is required");
//   const result = await cashDrawerService.transferToPetty(
//     creator,
//     locationId,
//     Number(amount),
//     note,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Transfer completed",
//     data: result,
//     success: true,
//   });
// }

// export async function manualAdjustmentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, account, amount, reason } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (account !== "main" && account !== "petty") {
//     throw new BadRequestError('account must be "main" or "petty"');
//   }
//   if (amount === undefined) throw new BadRequestError("amount is required");
//   const result = await cashDrawerService.manualAdjustment(
//     creator,
//     locationId,
//     account,
//     Number(amount),
//     reason,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Adjustment recorded",
//     data: result,
//     success: true,
//   });
// }

// export async function getOrOpenTodayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const day = await cashDrawerService.getOrOpenToday(creator, locationId);
//   res.status(StatusCodes.OK).json({
//     message: "Today's drawer status",
//     data: day,
//     success: true,
//   });
// }

// export async function closeDayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, countedMain, countedPetty, varianceNote } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (countedMain === undefined || countedPetty === undefined) {
//     throw new BadRequestError("countedMain and countedPetty are required");
//   }
//   const day = await cashDrawerService.closeDay(
//     creator,
//     locationId,
//     Number(countedMain),
//     Number(countedPetty),
//     varianceNote,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Day closed and reconciled",
//     data: day,
//     success: true,
//   });
// }

// export async function reopenDayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, reason } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (!reason)
//     throw new BadRequestError("reason is required to reopen a closed day");
//   const day = await cashDrawerService.reopenDay(creator, locationId, reason);
//   res.status(StatusCodes.OK).json({
//     message: "Drawer reopened for today",
//     data: day,
//     success: true,
//   });
// }

// // NEW - super-admin-only correction endpoint for a day's opening
// // balance, genuinely for fixing CashDrawerDay records created before
// // the getOrOpenToday() fix shipped.
// // export async function recalculateDayOpeningHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { locationId, date } = req.body;
// //   if (!locationId) throw new BadRequestError("locationId is required");
// //   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
// //   const result = await cashDrawerService.recalculateDayOpening(
// //     creator,
// //     locationId,
// //     date,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Opening balance recalculated from the ledger",
// //     data: result,
// //     success: true,
// //   });
// // }
// export async function recalculateDayOpeningHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, date, manualOpeningMain, manualOpeningPetty } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
//   // NEW - both-or-neither: a half-filled manual override is almost
//   // certainly a mistake (e.g. Main typed but Petty forgotten), so
//   // this rejects it outright rather than silently falling back to
//   // auto-calculating the one that's missing.
//   const hasMain = manualOpeningMain !== undefined;
//   const hasPetty = manualOpeningPetty !== undefined;
//   if (hasMain !== hasPetty) {
//     throw new BadRequestError(
//       "Provide both manualOpeningMain and manualOpeningPetty together, or neither",
//     );
//   }
//   const result = await cashDrawerService.recalculateDayOpening(
//     creator,
//     locationId,
//     date,
//     hasMain ? Number(manualOpeningMain) : undefined,
//     hasPetty ? Number(manualOpeningPetty) : undefined,
//   );
//   res.status(StatusCodes.OK).json({
//     message: result.isManual
//       ? "Opening balance set manually"
//       : "Opening balance recalculated from the ledger",
//     data: result,
//     success: true,
//   });
// }
// export async function listLedgerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await cashDrawerService.listLedger(creator, {
//     locationId: req.query.locationId as string | undefined,
//     account: req.query.account as any,
//     movementType: req.query.movementType as any,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     page,
//     pageSize,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer ledger retrieved",
//     data: result.entries,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function getDailySummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.params.locationId;
//   const date = (req.query.date as string) || istTodayISO();
//   const result = await cashDrawerService.getDailySummary(
//     creator.tenantId,
//     locationId,
//     date,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Daily summary retrieved",
//     data: result,
//     success: true,
//   });
// }

// export async function getRangeReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cashDrawerService.getRangeReport(creator, {
//     locationId: req.query.locationId as string | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Cash drawer report retrieved",
//     data: result,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import cashDrawerService from "../services/cashDrawer.service";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";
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

export async function getOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cashDrawerService.getOverview(creator, {
    date: req.query.date as string | undefined,
  });
  res.status(StatusCodes.OK).json({
    message: "Cash drawer overview retrieved",
    data: result,
    success: true,
  });
}

export async function getBalancesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId = req.params.locationId;
  const result = await cashDrawerService.getBalances(creator, locationId);
  res.status(StatusCodes.OK).json({
    message: "Cash drawer balances retrieved",
    data: result,
    success: true,
  });
}

export async function initializeDrawerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId, openingMain, openingPetty } = req.body;
  if (!locationId) throw new BadRequestError("locationId is required");
  if (openingMain === undefined || openingPetty === undefined) {
    throw new BadRequestError("openingMain and openingPetty are required");
  }
  const result = await cashDrawerService.initializeDrawer(
    creator,
    locationId,
    Number(openingMain),
    Number(openingPetty),
  );
  res.status(StatusCodes.CREATED).json({
    message: "Cash drawer initialized",
    data: result,
    success: true,
  });
}

export async function transferToPettyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId, amount, note } = req.body;
  if (!locationId) throw new BadRequestError("locationId is required");
  if (amount === undefined) throw new BadRequestError("amount is required");
  const result = await cashDrawerService.transferToPetty(
    creator,
    locationId,
    Number(amount),
    note,
  );
  res.status(StatusCodes.OK).json({
    message: "Transfer completed",
    data: result,
    success: true,
  });
}

export async function manualAdjustmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId, account, amount, reason } = req.body;
  if (!locationId || typeof locationId !== "string") {
    throw new BadRequestError("locationId is required");
  }
  if (account !== "main" && account !== "petty") {
    throw new BadRequestError('account must be "main" or "petty"');
  }
  if (amount === undefined) throw new BadRequestError("amount is required");
  // NEW - reject junk before it reaches the ledger. Only a real number (or a
  // numeric string) is accepted - not true/false/objects/arrays.
  if (
    (typeof amount !== "number" && typeof amount !== "string") ||
    (typeof amount === "string" && amount.trim() === "")
  ) {
    throw new BadRequestError("amount must be a number");
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount === 0) {
    throw new BadRequestError("amount must be a non-zero number");
  }
  if (Number(numericAmount.toFixed(2)) !== numericAmount) {
    throw new BadRequestError("amount can have at most 2 decimal places");
  }
  if (Math.abs(numericAmount) > 10000000) {
    throw new BadRequestError(
      "amount is too large (max Rs 1,00,00,000 per entry)",
    );
  }
  if (typeof reason !== "string") {
    throw new BadRequestError(
      "A genuine reason (5+ characters) is required for a manual adjustment",
    );
  }
  if (reason.trim().length > 300) {
    throw new BadRequestError("reason is too long (max 300 characters)");
  }
  const result = await cashDrawerService.manualAdjustment(
    creator,
    locationId,
    account,
    numericAmount,
    reason.trim(),
  );
  res.status(StatusCodes.OK).json({
    message: "Adjustment recorded",
    data: result,
    success: true,
  });
}

export async function getOrOpenTodayHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId = req.params.locationId;
  const day = await cashDrawerService.getOrOpenToday(creator, locationId);
  res.status(StatusCodes.OK).json({
    message: "Today's drawer status",
    data: day,
    success: true,
  });
}

export async function closeDayHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId, countedMain, countedPetty, varianceNote } = req.body;
  if (!locationId) throw new BadRequestError("locationId is required");
  if (countedMain === undefined || countedPetty === undefined) {
    throw new BadRequestError("countedMain and countedPetty are required");
  }
  const day = await cashDrawerService.closeDay(
    creator,
    locationId,
    Number(countedMain),
    Number(countedPetty),
    varianceNote,
  );
  res.status(StatusCodes.OK).json({
    message: "Day closed and reconciled",
    data: day,
    success: true,
  });
}

export async function reopenDayHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId, reason } = req.body;
  if (!locationId) throw new BadRequestError("locationId is required");
  if (!reason)
    throw new BadRequestError("reason is required to reopen a closed day");
  const day = await cashDrawerService.reopenDay(creator, locationId, reason);
  res.status(StatusCodes.OK).json({
    message: "Drawer reopened for today",
    data: day,
    success: true,
  });
}

// NEW - super-admin-only correction endpoint for a day's opening
// balance, genuinely for fixing CashDrawerDay records created before
// the getOrOpenToday() fix shipped.
// export async function recalculateDayOpeningHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { locationId, date } = req.body;
//   if (!locationId) throw new BadRequestError("locationId is required");
//   if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
//   const result = await cashDrawerService.recalculateDayOpening(
//     creator,
//     locationId,
//     date,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Opening balance recalculated from the ledger",
//     data: result,
//     success: true,
//   });
// }
export async function recalculateDayOpeningHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { locationId, date, manualOpeningMain, manualOpeningPetty } = req.body;
  if (!locationId) throw new BadRequestError("locationId is required");
  if (!date) throw new BadRequestError("date is required (YYYY-MM-DD)");
  // NEW - both-or-neither: a half-filled manual override is almost
  // certainly a mistake (e.g. Main typed but Petty forgotten), so
  // this rejects it outright rather than silently falling back to
  // auto-calculating the one that's missing.
  const hasMain = manualOpeningMain !== undefined;
  const hasPetty = manualOpeningPetty !== undefined;
  if (hasMain !== hasPetty) {
    throw new BadRequestError(
      "Provide both manualOpeningMain and manualOpeningPetty together, or neither",
    );
  }
  const result = await cashDrawerService.recalculateDayOpening(
    creator,
    locationId,
    date,
    hasMain ? Number(manualOpeningMain) : undefined,
    hasPetty ? Number(manualOpeningPetty) : undefined,
  );
  res.status(StatusCodes.OK).json({
    message: result.isManual
      ? "Opening balance set manually"
      : "Opening balance recalculated from the ledger",
    data: result,
    success: true,
  });
}
export async function listLedgerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  // NEW - "gst" | "non_gst" | "no_bill". Any other/missing value is
  // just ignored (same pattern as expenseReport.controller.ts), so an
  // older frontend that never sends this still gets today's behavior.
  const billTypeRaw = req.query.billType;
  const billType =
    billTypeRaw === "gst" ||
    billTypeRaw === "non_gst" ||
    billTypeRaw === "no_bill"
      ? billTypeRaw
      : undefined;
  const result = await cashDrawerService.listLedger(creator, {
    locationId: req.query.locationId as string | undefined,
    account: req.query.account as any,
    movementType: req.query.movementType as any,
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
    page,
    pageSize,
    billType,
  });
  res.status(StatusCodes.OK).json({
    message: "Cash drawer ledger retrieved",
    data: result.entries,
    pagination: result.pagination,
    success: true,
  });
}

export async function getDailySummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId = req.params.locationId;
  const date = (req.query.date as string) || istTodayISO();
  const result = await cashDrawerService.getDailySummary(
    creator.tenantId,
    locationId,
    date,
  );
  res.status(StatusCodes.OK).json({
    message: "Daily summary retrieved",
    data: result,
    success: true,
  });
}

export async function getRangeReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cashDrawerService.getRangeReport(creator, {
    locationId: req.query.locationId as string | undefined,
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
  });
  res.status(StatusCodes.OK).json({
    message: "Cash drawer report retrieved",
    data: result,
    success: true,
  });
}
