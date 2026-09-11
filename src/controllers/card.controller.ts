// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import cardService from "../services/card.service";
// // // import {
// // //   IssueCardDTO,
// // //   RegisterCustomerWithCardDTO,
// // //   ReissueCardDTO,
// // // } from "../dto/card.dto";
// // // import { RechargeCardDTO } from "../dto/wallet.dto";
// // // import {
// // //   ResetCardDTO,
// // //   ReverseTransactionDTO,
// // //   RecycleLostCardDTO,
// // //   ArchiveCardDTO,
// // //   EditPaymentModeDTO,
// // // } from "../dto/cardReset.dto";
// // // import { AddTicketsDTO } from "../dto/ticket.dto";
// // // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId) {
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   }
// // //   return {
// // //     tenantId,
// // //     userId: req.user!.id,
// // //     role: req.user!.role,
// // //     locationIds: req.user!.locationIds,
// // //   };
// // // }

// // // export async function lookupCardByRfidHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireCreatorContext(req).tenantId;
// // //   const card = await cardService.lookupByRfid(tenantId, req.params.rfidUid);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card found successfully",
// // //     data: card,
// // //     success: true,
// // //   });
// // // }

// // // export async function issueCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const card = await cardService.issueCard(creator, req.body as IssueCardDTO);

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Card issued successfully",
// // //     data: card,
// // //     success: true,
// // //   });
// // // }

// // // export async function reissueCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const card = await cardService.reissueCard(
// // //     creator,
// // //     req.body as ReissueCardDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message:
// // //       "Card reissued successfully - balance carried over from the old card",
// // //     data: card,
// // //     success: true,
// // //   });
// // // }

// // // export async function rechargeCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.recharge(
// // //     creator,
// // //     req.params.id,
// // //     req.body as RechargeCardDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card recharged successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getTransactionHistoryHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireCreatorContext(req).tenantId;
// // //   const history = await cardService.getTransactionHistory(
// // //     tenantId,
// // //     req.params.id,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Transaction history found successfully",
// // //     data: history,
// // //     success: true,
// // //   });
// // // }

// // // export async function registerCustomerWithCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.registerCustomerWithCard(
// // //     creator,
// // //     req.body as RegisterCustomerWithCardDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Customer and card registered successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function resetCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.resetCard(
// // //     creator,
// // //     req.params.id,
// // //     req.body as ResetCardDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card reset successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - separate from resetCardHandler on purpose, matching the
// // // // service split: this is for a lost card that's already been
// // // // reissued (the customer is fine, still active on their new card) -
// // // // resetCardHandler above stays for when the customer relationship
// // // // itself is over.
// // // export async function recycleLostCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.recycleLostCard(
// // //     creator,
// // //     req.params.id,
// // //     req.body as RecycleLostCardDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card recycled and ready for reuse",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - powers the lost-card frontend page: every card currently
// // // // sitting lost, with who it belonged to and what replaced it if it's
// // // // already been reissued.
// // // export async function listLostCardsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const locationId = req.query.locationId as string | undefined;
// // //   const cards = await cardService.listLostCards(creator, locationId);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Lost cards retrieved successfully",
// // //     data: cards,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - soft-delete for a card that's already been recycled and is
// // // // sitting unassigned with no further use.
// // // export async function archiveCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.archiveCard(
// // //     creator,
// // //     req.params.id,
// // //     req.body as ArchiveCardDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card archived",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function reverseTransactionHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.reverseLastTransaction(
// // //     creator,
// // //     req.params.transactionId,
// // //     req.body as ReverseTransactionDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Transaction reversed successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - credits tickets won on the machines to a card.
// // // export async function addTicketsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.addTickets(
// // //     creator,
// // //     req.params.id,
// // //     req.body as AddTicketsDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Tickets added successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getCardStockStatusHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const locationId = req.query.locationId as string;
// // //   if (!locationId)
// // //     throw new BadRequestError("locationId query parameter is required");
// // //   const status = await cardService.getCardStockStatus(creator, locationId);
// // //   res.status(StatusCodes.OK).json({ data: status, success: true });
// // // }

// // // // NEW - the actual visibility layer for card resets. Role-based
// // // // scoping happens inside getCardResetHistory itself (location_admin
// // // // sees only their own branch, tenant_super_admin sees everything) -
// // // // this handler just passes the full creator context through and
// // // // forwards an optional cardId filter for "show me this one card's
// // // // reset history" lookups.
// // // export async function getCardResetHistoryHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const cardId = req.query.cardId as string | undefined;
// // //   const data = await cardService.getCardResetHistory(creator, { cardId });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Reset history retrieved",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // export async function getBranchCardCacheHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const locationId = req.query.locationId as string;
// // //   if (!locationId) {
// // //     res.status(StatusCodes.BAD_REQUEST).json({
// // //       message: "locationId is required",
// // //       success: false,
// // //     });
// // //     return;
// // //   }
// // //   const cards = await cardService.listActiveCardsForBranchCache(
// // //     creator,
// // //     locationId,
// // //     req.query.updatedSince as string | undefined,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Branch card cache retrieved",
// // //     data: cards,
// // //     success: true,
// // //   });
// // // }

// // // export async function editPaymentModeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.editPaymentMode(
// // //     creator,
// // //     req.params.transactionId,
// // //     req.body as EditPaymentModeDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Payment mode corrected",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import cardService from "../services/card.service";
// // import {
// //   IssueCardDTO,
// //   RegisterCustomerWithCardDTO,
// //   ReissueCardDTO,
// // } from "../dto/card.dto";
// // import { RechargeCardDTO } from "../dto/wallet.dto";
// // import {
// //   ResetCardDTO,
// //   ReverseTransactionDTO,
// //   RecycleLostCardDTO,
// //   ArchiveCardDTO,
// //   EditPaymentModeDTO,
// // } from "../dto/cardReset.dto";
// // import { AddTicketsDTO } from "../dto/ticket.dto";
// // import { MigrateLegacyCustomerDTO } from "../dto/migrateCustomer.dto";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId: req.user!.id,
// //     role: req.user!.role,
// //     locationIds: req.user!.locationIds,
// //   };
// // }

// // export async function lookupCardByRfidHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireCreatorContext(req).tenantId;
// //   const card = await cardService.lookupByRfid(tenantId, req.params.rfidUid);

// //   res.status(StatusCodes.OK).json({
// //     message: "Card found successfully",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function issueCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.issueCard(creator, req.body as IssueCardDTO);

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Card issued successfully",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function reissueCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.reissueCard(
// //     creator,
// //     req.body as ReissueCardDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message:
// //       "Card reissued successfully - balance carried over from the old card",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function rechargeCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.recharge(
// //     creator,
// //     req.params.id,
// //     req.body as RechargeCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card recharged successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getTransactionHistoryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireCreatorContext(req).tenantId;
// //   const history = await cardService.getTransactionHistory(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Transaction history found successfully",
// //     data: history,
// //     success: true,
// //   });
// // }

// // export async function registerCustomerWithCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.registerCustomerWithCard(
// //     creator,
// //     req.body as RegisterCustomerWithCardDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Customer and card registered successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // NEW - onboards a customer from the old, separate software system.
// // // No payment is validated here on purpose - see the service method's
// // // own comment for why. This is a manual, cashier-entered balance
// // // carry-over, not a sale.
// // export async function migrateLegacyCustomerHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.migrateLegacyCustomer(
// //     creator,
// //     req.body as MigrateLegacyCustomerDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Legacy customer migrated successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function resetCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.resetCard(
// //     creator,
// //     req.params.id,
// //     req.body as ResetCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card reset successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // NEW - separate from resetCardHandler on purpose, matching the
// // // service split: this is for a lost card that's already been
// // // reissued (the customer is fine, still active on their new card) -
// // // resetCardHandler above stays for when the customer relationship
// // // itself is over.
// // export async function recycleLostCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.recycleLostCard(
// //     creator,
// //     req.params.id,
// //     req.body as RecycleLostCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card recycled and ready for reuse",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // NEW - powers the lost-card frontend page: every card currently
// // // sitting lost, with who it belonged to and what replaced it if it's
// // // already been reissued.
// // export async function listLostCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.query.locationId as string | undefined;
// //   const cards = await cardService.listLostCards(creator, locationId);

// //   res.status(StatusCodes.OK).json({
// //     message: "Lost cards retrieved successfully",
// //     data: cards,
// //     success: true,
// //   });
// // }

// // // NEW - soft-delete for a card that's already been recycled and is
// // // sitting unassigned with no further use.
// // export async function archiveCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.archiveCard(
// //     creator,
// //     req.params.id,
// //     req.body as ArchiveCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card archived",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function reverseTransactionHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.reverseLastTransaction(
// //     creator,
// //     req.params.transactionId,
// //     req.body as ReverseTransactionDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Transaction reversed successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // NEW - credits tickets won on the machines to a card.
// // export async function addTicketsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.addTickets(
// //     creator,
// //     req.params.id,
// //     req.body as AddTicketsDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Tickets added successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getCardStockStatusHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.query.locationId as string;
// //   if (!locationId)
// //     throw new BadRequestError("locationId query parameter is required");
// //   const status = await cardService.getCardStockStatus(creator, locationId);
// //   res.status(StatusCodes.OK).json({ data: status, success: true });
// // }

// // // NEW - the actual visibility layer for card resets. Role-based
// // // scoping happens inside getCardResetHistory itself (location_admin
// // // sees only their own branch, tenant_super_admin sees everything) -
// // // this handler just passes the full creator context through and
// // // forwards an optional cardId filter for "show me this one card's
// // // reset history" lookups.
// // export async function getCardResetHistoryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const cardId = req.query.cardId as string | undefined;
// //   const data = await cardService.getCardResetHistory(creator, { cardId });

// //   res.status(StatusCodes.OK).json({
// //     message: "Reset history retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function getBranchCardCacheHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.query.locationId as string;
// //   if (!locationId) {
// //     res.status(StatusCodes.BAD_REQUEST).json({
// //       message: "locationId is required",
// //       success: false,
// //     });
// //     return;
// //   }
// //   const cards = await cardService.listActiveCardsForBranchCache(
// //     creator,
// //     locationId,
// //     req.query.updatedSince as string | undefined,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Branch card cache retrieved",
// //     data: cards,
// //     success: true,
// //   });
// // }

// // export async function editPaymentModeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.editPaymentMode(
// //     creator,
// //     req.params.transactionId,
// //     req.body as EditPaymentModeDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Payment mode corrected",
// //     data: result,
// //     success: true,
// //   });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import cardService from "../services/card.service";
// // import {
// //   IssueCardDTO,
// //   RegisterCustomerWithCardDTO,
// //   ReissueCardDTO,
// // } from "../dto/card.dto";
// // import { RechargeCardDTO } from "../dto/wallet.dto";
// // import {
// //   ResetCardDTO,
// //   ReverseTransactionDTO,
// //   RecycleLostCardDTO,
// //   ArchiveCardDTO,
// //   EditPaymentModeDTO,
// // } from "../dto/cardReset.dto";
// // import { AddTicketsDTO } from "../dto/ticket.dto";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId: req.user!.id,
// //     role: req.user!.role,
// //     locationIds: req.user!.locationIds,
// //   };
// // }

// // export async function lookupCardByRfidHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireCreatorContext(req).tenantId;
// //   const card = await cardService.lookupByRfid(tenantId, req.params.rfidUid);

// //   res.status(StatusCodes.OK).json({
// //     message: "Card found successfully",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function issueCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.issueCard(creator, req.body as IssueCardDTO);

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Card issued successfully",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function reissueCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.reissueCard(
// //     creator,
// //     req.body as ReissueCardDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message:
// //       "Card reissued successfully - balance carried over from the old card",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function rechargeCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.recharge(
// //     creator,
// //     req.params.id,
// //     req.body as RechargeCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card recharged successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getTransactionHistoryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireCreatorContext(req).tenantId;
// //   const history = await cardService.getTransactionHistory(
// //     tenantId,
// //     req.params.id,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Transaction history found successfully",
// //     data: history,
// //     success: true,
// //   });
// // }

// // export async function registerCustomerWithCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.registerCustomerWithCard(
// //     creator,
// //     req.body as RegisterCustomerWithCardDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Customer and card registered successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function resetCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.resetCard(
// //     creator,
// //     req.params.id,
// //     req.body as ResetCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card reset successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // NEW - separate from resetCardHandler on purpose, matching the
// // // service split: this is for a lost card that's already been
// // // reissued (the customer is fine, still active on their new card) -
// // // resetCardHandler above stays for when the customer relationship
// // // itself is over.
// // export async function recycleLostCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.recycleLostCard(
// //     creator,
// //     req.params.id,
// //     req.body as RecycleLostCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card recycled and ready for reuse",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // NEW - powers the lost-card frontend page: every card currently
// // // sitting lost, with who it belonged to and what replaced it if it's
// // // already been reissued.
// // export async function listLostCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.query.locationId as string | undefined;
// //   const cards = await cardService.listLostCards(creator, locationId);

// //   res.status(StatusCodes.OK).json({
// //     message: "Lost cards retrieved successfully",
// //     data: cards,
// //     success: true,
// //   });
// // }

// // // NEW - soft-delete for a card that's already been recycled and is
// // // sitting unassigned with no further use.
// // export async function archiveCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.archiveCard(
// //     creator,
// //     req.params.id,
// //     req.body as ArchiveCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card archived",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function reverseTransactionHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.reverseLastTransaction(
// //     creator,
// //     req.params.transactionId,
// //     req.body as ReverseTransactionDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Transaction reversed successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // NEW - credits tickets won on the machines to a card.
// // export async function addTicketsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.addTickets(
// //     creator,
// //     req.params.id,
// //     req.body as AddTicketsDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Tickets added successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getCardStockStatusHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.query.locationId as string;
// //   if (!locationId)
// //     throw new BadRequestError("locationId query parameter is required");
// //   const status = await cardService.getCardStockStatus(creator, locationId);
// //   res.status(StatusCodes.OK).json({ data: status, success: true });
// // }

// // // NEW - the actual visibility layer for card resets. Role-based
// // // scoping happens inside getCardResetHistory itself (location_admin
// // // sees only their own branch, tenant_super_admin sees everything) -
// // // this handler just passes the full creator context through and
// // // forwards an optional cardId filter for "show me this one card's
// // // reset history" lookups.
// // export async function getCardResetHistoryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const cardId = req.query.cardId as string | undefined;
// //   const data = await cardService.getCardResetHistory(creator, { cardId });

// //   res.status(StatusCodes.OK).json({
// //     message: "Reset history retrieved",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function getBranchCardCacheHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const locationId = req.query.locationId as string;
// //   if (!locationId) {
// //     res.status(StatusCodes.BAD_REQUEST).json({
// //       message: "locationId is required",
// //       success: false,
// //     });
// //     return;
// //   }
// //   const cards = await cardService.listActiveCardsForBranchCache(
// //     creator,
// //     locationId,
// //     req.query.updatedSince as string | undefined,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Branch card cache retrieved",
// //     data: cards,
// //     success: true,
// //   });
// // }

// // export async function editPaymentModeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.editPaymentMode(
// //     creator,
// //     req.params.transactionId,
// //     req.body as EditPaymentModeDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Payment mode corrected",
// //     data: result,
// //     success: true,
// //   });
// // }
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import cardService from "../services/card.service";
// import {
//   IssueCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
// } from "../dto/card.dto";
// import { RechargeCardDTO } from "../dto/wallet.dto";
// import {
//   ResetCardDTO,
//   ReverseTransactionDTO,
//   RecycleLostCardDTO,
//   ArchiveCardDTO,
//   EditPaymentModeDTO,
// } from "../dto/cardReset.dto";
// import { AddTicketsDTO } from "../dto/ticket.dto";
// import { MigrateLegacyCustomerDTO } from "../dto/migrateCustomer.dto";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function lookupCardByRfidHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireCreatorContext(req).tenantId;
//   const card = await cardService.lookupByRfid(tenantId, req.params.rfidUid);

//   res.status(StatusCodes.OK).json({
//     message: "Card found successfully",
//     data: card,
//     success: true,
//   });
// }

// export async function issueCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.issueCard(creator, req.body as IssueCardDTO);

//   res.status(StatusCodes.CREATED).json({
//     message: "Card issued successfully",
//     data: card,
//     success: true,
//   });
// }

// export async function reissueCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.reissueCard(
//     creator,
//     req.body as ReissueCardDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message:
//       "Card reissued successfully - balance carried over from the old card",
//     data: card,
//     success: true,
//   });
// }

// export async function rechargeCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.recharge(
//     creator,
//     req.params.id,
//     req.body as RechargeCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card recharged successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getTransactionHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireCreatorContext(req).tenantId;
//   const history = await cardService.getTransactionHistory(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Transaction history found successfully",
//     data: history,
//     success: true,
//   });
// }

// export async function registerCustomerWithCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.registerCustomerWithCard(
//     creator,
//     req.body as RegisterCustomerWithCardDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Customer and card registered successfully",
//     data: result,
//     success: true,
//   });
// }

// // NEW - onboards a customer from the old, separate software system.
// // No payment is validated here on purpose - see the service method's
// // own comment for why. This is a manual, cashier-entered balance
// // carry-over, not a sale.
// export async function migrateLegacyCustomerHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.migrateLegacyCustomer(
//     creator,
//     req.body as MigrateLegacyCustomerDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Legacy customer migrated successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function resetCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.resetCard(
//     creator,
//     req.params.id,
//     req.body as ResetCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card reset successfully",
//     data: result,
//     success: true,
//   });
// }

// // NEW - separate from resetCardHandler on purpose, matching the
// // service split: this is for a lost card that's already been
// // reissued (the customer is fine, still active on their new card) -
// // resetCardHandler above stays for when the customer relationship
// // itself is over.
// export async function recycleLostCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.recycleLostCard(
//     creator,
//     req.params.id,
//     req.body as RecycleLostCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card recycled and ready for reuse",
//     data: result,
//     success: true,
//   });
// }

// // NEW - powers the lost-card frontend page: every card currently
// // sitting lost, with who it belonged to and what replaced it if it's
// // already been reissued.
// export async function listLostCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.query.locationId as string | undefined;
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await cardService.listLostCards(
//     creator,
//     locationId,
//     page,
//     pageSize,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Lost cards retrieved successfully",
//     data: result.cards,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// // NEW - soft-delete for a card that's already been recycled and is
// // sitting unassigned with no further use.
// export async function archiveCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.archiveCard(
//     creator,
//     req.params.id,
//     req.body as ArchiveCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card archived",
//     data: result,
//     success: true,
//   });
// }

// export async function reverseTransactionHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.reverseLastTransaction(
//     creator,
//     req.params.transactionId,
//     req.body as ReverseTransactionDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Transaction reversed successfully",
//     data: result,
//     success: true,
//   });
// }

// // NEW - credits tickets won on the machines to a card.
// export async function addTicketsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.addTickets(
//     creator,
//     req.params.id,
//     req.body as AddTicketsDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Tickets added successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getCardStockStatusHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.query.locationId as string;
//   if (!locationId)
//     throw new BadRequestError("locationId query parameter is required");
//   const status = await cardService.getCardStockStatus(creator, locationId);
//   res.status(StatusCodes.OK).json({ data: status, success: true });
// }

// // NEW - the actual visibility layer for card resets. Role-based
// // scoping happens inside getCardResetHistory itself (location_admin
// // sees only their own branch, tenant_super_admin sees everything) -
// // this handler just passes the full creator context through and
// // forwards an optional cardId filter for "show me this one card's
// // reset history" lookups.
// export async function getCardResetHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const cardId = req.query.cardId as string | undefined;
//   const data = await cardService.getCardResetHistory(creator, { cardId });

//   res.status(StatusCodes.OK).json({
//     message: "Reset history retrieved",
//     data,
//     success: true,
//   });
// }

// export async function getBranchCardCacheHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.query.locationId as string;
//   if (!locationId) {
//     res.status(StatusCodes.BAD_REQUEST).json({
//       message: "locationId is required",
//       success: false,
//     });
//     return;
//   }
//   const cards = await cardService.listActiveCardsForBranchCache(
//     creator,
//     locationId,
//     req.query.updatedSince as string | undefined,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Branch card cache retrieved",
//     data: cards,
//     success: true,
//   });
// }

// export async function editPaymentModeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.editPaymentMode(
//     creator,
//     req.params.transactionId,
//     req.body as EditPaymentModeDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Payment mode corrected",
//     data: result,
//     success: true,
//   });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import cardService from "../services/card.service";
// import {
//   IssueCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
// } from "../dto/card.dto";
// import { RechargeCardDTO } from "../dto/wallet.dto";
// import {
//   ResetCardDTO,
//   ReverseTransactionDTO,
//   RecycleLostCardDTO,
//   ArchiveCardDTO,
//   EditPaymentModeDTO,
// } from "../dto/cardReset.dto";
// import { AddTicketsDTO } from "../dto/ticket.dto";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function lookupCardByRfidHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireCreatorContext(req).tenantId;
//   const card = await cardService.lookupByRfid(tenantId, req.params.rfidUid);

//   res.status(StatusCodes.OK).json({
//     message: "Card found successfully",
//     data: card,
//     success: true,
//   });
// }

// export async function issueCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.issueCard(creator, req.body as IssueCardDTO);

//   res.status(StatusCodes.CREATED).json({
//     message: "Card issued successfully",
//     data: card,
//     success: true,
//   });
// }

// export async function reissueCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.reissueCard(
//     creator,
//     req.body as ReissueCardDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message:
//       "Card reissued successfully - balance carried over from the old card",
//     data: card,
//     success: true,
//   });
// }

// export async function rechargeCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.recharge(
//     creator,
//     req.params.id,
//     req.body as RechargeCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card recharged successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getTransactionHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireCreatorContext(req).tenantId;
//   const history = await cardService.getTransactionHistory(
//     tenantId,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Transaction history found successfully",
//     data: history,
//     success: true,
//   });
// }

// export async function registerCustomerWithCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.registerCustomerWithCard(
//     creator,
//     req.body as RegisterCustomerWithCardDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Customer and card registered successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function resetCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.resetCard(
//     creator,
//     req.params.id,
//     req.body as ResetCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card reset successfully",
//     data: result,
//     success: true,
//   });
// }

// // NEW - separate from resetCardHandler on purpose, matching the
// // service split: this is for a lost card that's already been
// // reissued (the customer is fine, still active on their new card) -
// // resetCardHandler above stays for when the customer relationship
// // itself is over.
// export async function recycleLostCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.recycleLostCard(
//     creator,
//     req.params.id,
//     req.body as RecycleLostCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card recycled and ready for reuse",
//     data: result,
//     success: true,
//   });
// }

// // NEW - powers the lost-card frontend page: every card currently
// // sitting lost, with who it belonged to and what replaced it if it's
// // already been reissued.
// export async function listLostCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.query.locationId as string | undefined;
//   const cards = await cardService.listLostCards(creator, locationId);

//   res.status(StatusCodes.OK).json({
//     message: "Lost cards retrieved successfully",
//     data: cards,
//     success: true,
//   });
// }

// // NEW - soft-delete for a card that's already been recycled and is
// // sitting unassigned with no further use.
// export async function archiveCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.archiveCard(
//     creator,
//     req.params.id,
//     req.body as ArchiveCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card archived",
//     data: result,
//     success: true,
//   });
// }

// export async function reverseTransactionHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.reverseLastTransaction(
//     creator,
//     req.params.transactionId,
//     req.body as ReverseTransactionDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Transaction reversed successfully",
//     data: result,
//     success: true,
//   });
// }

// // NEW - credits tickets won on the machines to a card.
// export async function addTicketsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.addTickets(
//     creator,
//     req.params.id,
//     req.body as AddTicketsDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Tickets added successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getCardStockStatusHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.query.locationId as string;
//   if (!locationId)
//     throw new BadRequestError("locationId query parameter is required");
//   const status = await cardService.getCardStockStatus(creator, locationId);
//   res.status(StatusCodes.OK).json({ data: status, success: true });
// }

// // NEW - the actual visibility layer for card resets. Role-based
// // scoping happens inside getCardResetHistory itself (location_admin
// // sees only their own branch, tenant_super_admin sees everything) -
// // this handler just passes the full creator context through and
// // forwards an optional cardId filter for "show me this one card's
// // reset history" lookups.
// export async function getCardResetHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const cardId = req.query.cardId as string | undefined;
//   const data = await cardService.getCardResetHistory(creator, { cardId });

//   res.status(StatusCodes.OK).json({
//     message: "Reset history retrieved",
//     data,
//     success: true,
//   });
// }

// export async function getBranchCardCacheHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.query.locationId as string;
//   if (!locationId) {
//     res.status(StatusCodes.BAD_REQUEST).json({
//       message: "locationId is required",
//       success: false,
//     });
//     return;
//   }
//   const cards = await cardService.listActiveCardsForBranchCache(
//     creator,
//     locationId,
//     req.query.updatedSince as string | undefined,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Branch card cache retrieved",
//     data: cards,
//     success: true,
//   });
// }

// export async function editPaymentModeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.editPaymentMode(
//     creator,
//     req.params.transactionId,
//     req.body as EditPaymentModeDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Payment mode corrected",
//     data: result,
//     success: true,
//   });
// }
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import cardService from "../services/card.service";
import {
  IssueCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
} from "../dto/card.dto";
import { RechargeCardDTO } from "../dto/wallet.dto";
import {
  ResetCardDTO,
  ReverseTransactionDTO,
  RecycleLostCardDTO,
  ArchiveCardDTO,
  EditPaymentModeDTO,
} from "../dto/cardReset.dto";
import { AddTicketsDTO } from "../dto/ticket.dto";
import { MigrateLegacyCustomerDTO } from "../dto/migrateCustomer.dto";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function lookupCardByRfidHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireCreatorContext(req).tenantId;
  const card = await cardService.lookupByRfid(tenantId, req.params.rfidUid);

  res.status(StatusCodes.OK).json({
    message: "Card found successfully",
    data: card,
    success: true,
  });
}

export async function issueCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const card = await cardService.issueCard(creator, req.body as IssueCardDTO);

  res.status(StatusCodes.CREATED).json({
    message: "Card issued successfully",
    data: card,
    success: true,
  });
}

export async function reissueCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const card = await cardService.reissueCard(
    creator,
    req.body as ReissueCardDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message:
      "Card reissued successfully - balance carried over from the old card",
    data: card,
    success: true,
  });
}

export async function rechargeCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.recharge(
    creator,
    req.params.id,
    req.body as RechargeCardDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Card recharged successfully",
    data: result,
    success: true,
  });
}

export async function getTransactionHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireCreatorContext(req).tenantId;
  const history = await cardService.getTransactionHistory(
    tenantId,
    req.params.id,
  );

  res.status(StatusCodes.OK).json({
    message: "Transaction history found successfully",
    data: history,
    success: true,
  });
}

export async function registerCustomerWithCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.registerCustomerWithCard(
    creator,
    req.body as RegisterCustomerWithCardDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Customer and card registered successfully",
    data: result,
    success: true,
  });
}

// NEW - onboards a customer from the old, separate software system.
// No payment is validated here on purpose - see the service method's
// own comment for why. This is a manual, cashier-entered balance
// carry-over, not a sale.
export async function migrateLegacyCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.migrateLegacyCustomer(
    creator,
    req.body as MigrateLegacyCustomerDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Legacy customer migrated successfully",
    data: result,
    success: true,
  });
}

export async function resetCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.resetCard(
    creator,
    req.params.id,
    req.body as ResetCardDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Card reset successfully",
    data: result,
    success: true,
  });
}

// NEW - separate from resetCardHandler on purpose, matching the
// service split: this is for a lost card that's already been
// reissued (the customer is fine, still active on their new card) -
// resetCardHandler above stays for when the customer relationship
// itself is over.
export async function recycleLostCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.recycleLostCard(
    creator,
    req.params.id,
    req.body as RecycleLostCardDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Card recycled and ready for reuse",
    data: result,
    success: true,
  });
}

// NEW - powers the lost-card frontend page: every card currently
// sitting lost, with who it belonged to and what replaced it if it's
// already been reissued.
export async function listLostCardsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId = req.query.locationId as string | undefined;
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await cardService.listLostCards(
    creator,
    locationId,
    page,
    pageSize,
  );

  res.status(StatusCodes.OK).json({
    message: "Lost cards retrieved successfully",
    data: result.cards,
    pagination: result.pagination,
    success: true,
  });
}

// NEW - soft-delete for a card that's already been recycled and is
// sitting unassigned with no further use.
export async function archiveCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.archiveCard(
    creator,
    req.params.id,
    req.body as ArchiveCardDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Card archived",
    data: result,
    success: true,
  });
}

export async function reverseTransactionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.reverseLastTransaction(
    creator,
    req.params.transactionId,
    req.body as ReverseTransactionDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Transaction reversed successfully",
    data: result,
    success: true,
  });
}

// NEW - credits tickets won on the machines to a card.
export async function addTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.addTickets(
    creator,
    req.params.id,
    req.body as AddTicketsDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Tickets added successfully",
    data: result,
    success: true,
  });
}

export async function getCardStockStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId = req.query.locationId as string;
  if (!locationId)
    throw new BadRequestError("locationId query parameter is required");
  const status = await cardService.getCardStockStatus(creator, locationId);
  res.status(StatusCodes.OK).json({ data: status, success: true });
}

// NEW - the actual visibility layer for card resets. Role-based
// scoping happens inside getCardResetHistory itself (location_admin
// sees only their own branch, tenant_super_admin sees everything) -
// this handler just passes the full creator context through and
// forwards an optional cardId filter for "show me this one card's
// reset history" lookups.
export async function getCardResetHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const cardId = req.query.cardId as string | undefined;
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await cardService.getCardResetHistory(creator, {
    cardId,
    page,
    pageSize,
  });

  res.status(StatusCodes.OK).json({
    message: "Reset history retrieved",
    data: result.logs,
    pagination: result.pagination,
    success: true,
  });
}

export async function getBranchCardCacheHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId = req.query.locationId as string;
  if (!locationId) {
    res.status(StatusCodes.BAD_REQUEST).json({
      message: "locationId is required",
      success: false,
    });
    return;
  }
  const cards = await cardService.listActiveCardsForBranchCache(
    creator,
    locationId,
    req.query.updatedSince as string | undefined,
  );

  res.status(StatusCodes.OK).json({
    message: "Branch card cache retrieved",
    data: cards,
    success: true,
  });
}

export async function editPaymentModeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.editPaymentMode(
    creator,
    req.params.transactionId,
    req.body as EditPaymentModeDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Payment mode corrected",
    data: result,
    success: true,
  });
}
