// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import cardService from "../services/card.service";
// // // import {
// // //   IssueCardDTO,
// // //   IssueGameCardDTO,
// // //   RegisterCustomerWithCardDTO,
// // //   ReissueCardDTO,
// // //   ResetPartyCardDTO,
// // //   UpdateGameCardEntitlementsDTO,
// // //   MergeCardsDTO,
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
// // // import { MigrateLegacyCustomerDTO } from "../dto/migrateCustomer.dto";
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

// // // // NEW - "Find a customer" (F2) search-by-name/phone/RFID, for when
// // // // the customer doesn't have a card to tap (lost card -> reissue is
// // // // the exact case this exists for). See cardService.searchCardsForPos
// // // // for why this is prefix-matched rather than the substring search
// // // // customer.controller.ts's own /customers/search uses.
// // // export async function searchCardsForPosHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const cards = await cardService.searchCardsForPos(
// // //     creator,
// // //     (req.query.q as string) ?? "",
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Search complete",
// // //     data: cards,
// // //     success: true,
// // //   });
// // // }

// // // // NEW - Card Merge: combine several of a customer's cards onto one
// // // // surviving card. Admin-only at the router level (see card.router.ts)
// // // // - this moves real balance between cards and permanently retires
// // // // the merged-away ones, so it's a manager-level action the same way
// // // // Reset/Reverse-last-sale are, not a cashier-level one.
// // // export async function mergeCardsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.mergeCards(
// // //     creator,
// // //     req.body as MergeCardsDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Cards merged successfully",
// // //     data: result,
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

// // // // export async function getTransactionHistoryHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const tenantId = requireCreatorContext(req).tenantId;
// // // //   const history = await cardService.getTransactionHistory(
// // // //     tenantId,
// // // //     req.params.id,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Transaction history found successfully",
// // // //     data: history,
// // // //     success: true,
// // // //   });
// // // // }
// // // // export async function getTransactionHistoryHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const tenantId = requireCreatorContext(req).tenantId;
// // // //   const history = await cardService.getTransactionHistory(
// // // //     tenantId,
// // // //     req.params.id,
// // // //     {
// // // //       // NEW - "types=recharge,refund,reissue_fee" style comma-separated
// // // //       // query param, from the Wallet/Activity tab toggle on the
// // // //       // frontend.
// // // //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// // // //       page: req.query.page ? Number(req.query.page) : undefined,
// // // //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // // //     },
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Transaction history found successfully",
// // // //     data: history,
// // // //     success: true,
// // // //   });
// // // // }
// // // // export async function getTransactionHistoryHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const tenantId = requireCreatorContext(req).tenantId;
// // // //   const history = await cardService.getTransactionHistory(
// // // //     tenantId,
// // // //     req.params.id,
// // // //     {
// // // //       // "types=recharge,refund,reissue_fee" comma-separated, from the
// // // //       // Wallet/Activity toggle.
// // // //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// // // //       page: req.query.page ? Number(req.query.page) : undefined,
// // // //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // // //     },
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Transaction history found successfully",
// // // //     data: history,
// // // //     success: true,
// // // //   });
// // // // }
// // // export async function getTransactionHistoryHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireCreatorContext(req).tenantId;
// // //   const history = await cardService.getTransactionHistory(
// // //     tenantId,
// // //     req.params.id,
// // //     {
// // //       // NEW - "kind=wallet" or "kind=activity", decided by the
// // //       // frontend tab. The classification itself (including the
// // //       // reversal sign-check) all happens backend-side now.
// // //       kind: req.query.kind as "wallet" | "activity" | undefined,
// // //       page: req.query.page ? Number(req.query.page) : undefined,
// // //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // //     },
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

// // // // NEW - onboards a customer from the old, separate software system.
// // // // No payment is validated here on purpose - see the service method's
// // // // own comment for why. This is a manual, cashier-entered balance
// // // // carry-over, not a sale.
// // // export async function migrateLegacyCustomerHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.migrateLegacyCustomer(
// // //     creator,
// // //     req.body as MigrateLegacyCustomerDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Legacy customer migrated successfully",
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
// // //   const page = req.query.page ? Number(req.query.page) : undefined;
// // //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// // //   const result = await cardService.listLostCards(
// // //     creator,
// // //     locationId,
// // //     page,
// // //     pageSize,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Lost cards retrieved successfully",
// // //     data: result.cards,
// // //     pagination: result.pagination,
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

// // // // NEW - reverse ANY of a card's transactions from today, not just its
// // // // single most-recent one (reverseTransactionHandler above stays for
// // // // that exact case). Everything on the card that happened AFTER the
// // // // target, today, gets cascaded-reversed too (newest first), so the
// // // // running balance always stays correct - see cardService's own
// // // // reverseTransactionCascade for the full reasoning.
// // // export async function reverseTransactionCascadeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.reverseTransactionCascade(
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
// // //   const page = req.query.page ? Number(req.query.page) : undefined;
// // //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// // //   const result = await cardService.getCardResetHistory(creator, {
// // //     cardId,
// // //     page,
// // //     pageSize,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Reset history retrieved",
// // //     data: result.logs,
// // //     pagination: result.pagination,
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

// // // export async function issueGameCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const card = await cardService.issueGameCard(
// // //     creator,
// // //     req.body as IssueGameCardDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Game card issued successfully",
// // //     data: card,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateGameCardEntitlementsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const card = await cardService.updateGameCardEntitlements(
// // //     creator,
// // //     req.params.id,
// // //     req.body as UpdateGameCardEntitlementsDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card's device list updated successfully",
// // //     data: card,
// // //     success: true,
// // //   });
// // // }

// // // export async function resetPartyCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.resetPartyCard(
// // //     creator,
// // //     req.params.id,
// // //     req.body as ResetPartyCardDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Party card reset successfully for a new party",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // // export async function getGameCardUsageReportHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.getGameCardUsageReport(creator, {
// // //     cardType: req.query.cardType as any,
// // //     cardId: req.query.cardId as string | undefined,
// // //     locationId: req.query.locationId as string | undefined,
// // //     startDate: req.query.startDate as string | undefined,
// // //     endDate: req.query.endDate as string | undefined,
// // //     page: req.query.page ? Number(req.query.page) : undefined,
// // //     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Game card usage report retrieved successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }
// // // export async function getCardsForPackageHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.getCardsForPackage(
// // //     creator,
// // //     req.params.packageId,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Cards for this package retrieved successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function listGameCardsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.listGameCards(creator, {
// // //     cardType: req.query.cardType as any,
// // //     locationId: req.query.locationId as string | undefined,
// // //     page: req.query.page ? Number(req.query.page) : undefined,
// // //     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Game cards retrieved successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function blockCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const card = await cardService.blockCard(
// // //     creator,
// // //     req.params.id,
// // //     (req.body as { reason: string }).reason,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card blocked",
// // //     data: card,
// // //     success: true,
// // //   });
// // // }

// // // export async function unblockCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const card = await cardService.unblockCard(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card unblocked",
// // //     data: card,
// // //     success: true,
// // //   });
// // // }

// // // export async function decommissionGameCardHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.decommissionGameCard(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Game card decommissioned - free to reuse",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getCardsByPartyLabelHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const label = req.query.label as string | undefined;
// // //   if (!label) {
// // //     throw new BadRequestError("Query param 'label' is required");
// // //   }

// // //   const result = await cardService.getCardsByPartyLabel(creator, {
// // //     label,
// // //     locationId: req.query.locationId as string | undefined,
// // //     date: req.query.date as string | undefined,
// // //     includeAllDates: req.query.includeAllDates === "true",
// // //     includeVoided: req.query.includeVoided === "true",
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Cards found for this label",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function voidPartyCardAssignmentHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const { assignmentId } = req.params;
// // //   const reason = req.body?.reason as string | undefined;
// // //   if (!reason) {
// // //     throw new BadRequestError("A reason is required to void an assignment");
// // //   }

// // //   const result = await cardService.voidPartyCardAssignment(
// // //     creator,
// // //     assignmentId,
// // //     reason,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Assignment voided",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getRecentPartyLabelsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await cardService.getRecentPartyLabels(creator, {
// // //     locationId: req.query.locationId as string | undefined,
// // //     date: req.query.date as string | undefined,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Recent party labels retrieved",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getGameReportHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);

// // //   const page = req.query.page ? Number(req.query.page) : undefined;
// // //   if (page !== undefined && (!Number.isFinite(page) || page < 1)) {
// // //     throw new BadRequestError("page must be a positive number");
// // //   }
// // //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// // //   if (pageSize !== undefined && (!Number.isFinite(pageSize) || pageSize < 1)) {
// // //     throw new BadRequestError("pageSize must be a positive number");
// // //   }
// // //   // NEW - optional single-type report filter: ?ticketType=0|1|2
// // //   // (0=E-ticket, 1=Physical ticket, 2=Gift). Omit it to keep getting
// // //   // the combined breakdown as before - this is purely additive.
// // //   const ticketType =
// // //     req.query.ticketType !== undefined
// // //       ? Number(req.query.ticketType)
// // //       : undefined;
// // //   if (
// // //     ticketType !== undefined &&
// // //     (!Number.isFinite(ticketType) || ![0, 1, 2].includes(ticketType))
// // //   ) {
// // //     throw new BadRequestError(
// // //       "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
// // //     );
// // //   }

// // //   const result = await cardService.getGameReport(creator, {
// // //     startDate: req.query.startDate as string | undefined,
// // //     endDate: req.query.endDate as string | undefined,
// // //     locationId: req.query.locationId as string | undefined,
// // //     page,
// // //     pageSize,
// // //     ticketType: ticketType as 0 | 1 | 2 | undefined,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Game report retrieved successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function getCardGameSummaryHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   // NEW - optional ?limit= caps how many playHistory rows come back
// // //   // (service itself still clamps to 500 even if a caller asks for
// // //   // more) - see card.service.ts's getCardGameSummary for why this
// // //   // exists (an "All Time" lookup with no limit could return every
// // //   // play a long-time customer has ever made).
// // //   const limitParam = req.query.limit
// // //     ? parseInt(req.query.limit as string, 10)
// // //     : undefined;
// // //   const result = await cardService.getCardGameSummary(creator, req.params.id, {
// // //     startDate: req.query.startDate as string | undefined,
// // //     endDate: req.query.endDate as string | undefined,
// // //     playHistoryLimit:
// // //       limitParam && Number.isFinite(limitParam) ? limitParam : undefined,
// // //   });
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Card game summary retrieved successfully",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import cardService from "../services/card.service";
// // import {
// //   IssueCardDTO,
// //   IssueGameCardDTO,
// //   RegisterCustomerWithCardDTO,
// //   ReissueCardDTO,
// //   ResetPartyCardDTO,
// //   UpdateGameCardEntitlementsDTO,
// //   MergeCardsDTO,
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

// // // NEW - "Find a customer" (F2) search-by-name/phone/RFID, for when
// // // the customer doesn't have a card to tap (lost card -> reissue is
// // // the exact case this exists for). See cardService.searchCardsForPos
// // // for why this is prefix-matched rather than the substring search
// // // customer.controller.ts's own /customers/search uses.
// // export async function searchCardsForPosHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const cards = await cardService.searchCardsForPos(
// //     creator,
// //     (req.query.q as string) ?? "",
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Search complete",
// //     data: cards,
// //     success: true,
// //   });
// // }

// // // NEW - Card Merge: combine several of a customer's cards onto one
// // // surviving card. Admin-only at the router level (see card.router.ts)
// // // - this moves real balance between cards and permanently retires
// // // the merged-away ones, so it's a manager-level action the same way
// // // Reset/Reverse-last-sale are, not a cashier-level one.
// // export async function mergeCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.mergeCards(
// //     creator,
// //     req.body as MergeCardsDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Cards merged successfully",
// //     data: result,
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
// // // export async function getTransactionHistoryHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireCreatorContext(req).tenantId;
// // //   const history = await cardService.getTransactionHistory(
// // //     tenantId,
// // //     req.params.id,
// // //     {
// // //       // NEW - "types=recharge,refund,reissue_fee" style comma-separated
// // //       // query param, from the Wallet/Activity tab toggle on the
// // //       // frontend.
// // //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// // //       page: req.query.page ? Number(req.query.page) : undefined,
// // //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // //     },
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Transaction history found successfully",
// // //     data: history,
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
// // //     {
// // //       // "types=recharge,refund,reissue_fee" comma-separated, from the
// // //       // Wallet/Activity toggle.
// // //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// // //       page: req.query.page ? Number(req.query.page) : undefined,
// // //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // //     },
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Transaction history found successfully",
// // //     data: history,
// // //     success: true,
// // //   });
// // // }
// // export async function getTransactionHistoryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireCreatorContext(req).tenantId;
// //   const history = await cardService.getTransactionHistory(
// //     tenantId,
// //     req.params.id,
// //     {
// //       // NEW - "kind=wallet" or "kind=activity", decided by the
// //       // frontend tab. The classification itself (including the
// //       // reversal sign-check) all happens backend-side now.
// //       kind: req.query.kind as "wallet" | "activity" | undefined,
// //       page: req.query.page ? Number(req.query.page) : undefined,
// //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //     },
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
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   const result = await cardService.listLostCards(
// //     creator,
// //     locationId,
// //     page,
// //     pageSize,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Lost cards retrieved successfully",
// //     data: result.cards,
// //     pagination: result.pagination,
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

// // // NEW - reverse ANY of a card's transactions from today, not just its
// // // single most-recent one (reverseTransactionHandler above stays for
// // // that exact case). Everything on the card that happened AFTER the
// // // target, today, gets cascaded-reversed too (newest first), so the
// // // running balance always stays correct - see cardService's own
// // // reverseTransactionCascade for the full reasoning.
// // export async function reverseTransactionCascadeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.reverseTransactionCascade(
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
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   const result = await cardService.getCardResetHistory(creator, {
// //     cardId,
// //     page,
// //     pageSize,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Reset history retrieved",
// //     data: result.logs,
// //     pagination: result.pagination,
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

// // export async function issueGameCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.issueGameCard(
// //     creator,
// //     req.body as IssueGameCardDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Game card issued successfully",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function updateGameCardEntitlementsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.updateGameCardEntitlements(
// //     creator,
// //     req.params.id,
// //     req.body as UpdateGameCardEntitlementsDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card's device list updated successfully",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function resetPartyCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.resetPartyCard(
// //     creator,
// //     req.params.id,
// //     req.body as ResetPartyCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Party card reset successfully for a new party",
// //     data: result,
// //     success: true,
// //   });
// // }
// // export async function getGameCardUsageReportHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.getGameCardUsageReport(creator, {
// //     cardType: req.query.cardType as any,
// //     cardId: req.query.cardId as string | undefined,
// //     locationId: req.query.locationId as string | undefined,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     page: req.query.page ? Number(req.query.page) : undefined,
// //     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Game card usage report retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }
// // export async function getCardsForPackageHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.getCardsForPackage(
// //     creator,
// //     req.params.packageId,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Cards for this package retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function listGameCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.listGameCards(creator, {
// //     cardType: req.query.cardType as any,
// //     locationId: req.query.locationId as string | undefined,
// //     page: req.query.page ? Number(req.query.page) : undefined,
// //     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //     q: typeof req.query.q === "string" ? req.query.q : undefined,
// //     createdFrom:
// //       typeof req.query.createdFrom === "string"
// //         ? new Date(req.query.createdFrom)
// //         : undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Game cards retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function blockCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.blockCard(
// //     creator,
// //     req.params.id,
// //     (req.body as { reason: string }).reason,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Card blocked",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function unblockCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.unblockCard(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Card unblocked",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function decommissionGameCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.decommissionGameCard(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Game card decommissioned - free to reuse",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getCardsByPartyLabelHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const label = req.query.label as string | undefined;
// //   if (!label) {
// //     throw new BadRequestError("Query param 'label' is required");
// //   }

// //   const result = await cardService.getCardsByPartyLabel(creator, {
// //     label,
// //     locationId: req.query.locationId as string | undefined,
// //     date: req.query.date as string | undefined,
// //     includeAllDates: req.query.includeAllDates === "true",
// //     includeVoided: req.query.includeVoided === "true",
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Cards found for this label",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function voidPartyCardAssignmentHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { assignmentId } = req.params;
// //   const reason = req.body?.reason as string | undefined;
// //   if (!reason) {
// //     throw new BadRequestError("A reason is required to void an assignment");
// //   }

// //   const result = await cardService.voidPartyCardAssignment(
// //     creator,
// //     assignmentId,
// //     reason,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Assignment voided",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getRecentPartyLabelsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.getRecentPartyLabels(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     date: req.query.date as string | undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Recent party labels retrieved",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getGameReportHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);

// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   if (page !== undefined && (!Number.isFinite(page) || page < 1)) {
// //     throw new BadRequestError("page must be a positive number");
// //   }
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   if (pageSize !== undefined && (!Number.isFinite(pageSize) || pageSize < 1)) {
// //     throw new BadRequestError("pageSize must be a positive number");
// //   }
// //   // NEW - optional single-type report filter: ?ticketType=0|1|2
// //   // (0=E-ticket, 1=Physical ticket, 2=Gift). Omit it to keep getting
// //   // the combined breakdown as before - this is purely additive.
// //   const ticketType =
// //     req.query.ticketType !== undefined
// //       ? Number(req.query.ticketType)
// //       : undefined;
// //   if (
// //     ticketType !== undefined &&
// //     (!Number.isFinite(ticketType) || ![0, 1, 2].includes(ticketType))
// //   ) {
// //     throw new BadRequestError(
// //       "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
// //     );
// //   }

// //   const result = await cardService.getGameReport(creator, {
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     locationId: req.query.locationId as string | undefined,
// //     page,
// //     pageSize,
// //     ticketType: ticketType as 0 | 1 | 2 | undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Game report retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getCardGameSummaryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   // NEW - optional ?limit= caps how many playHistory rows come back
// //   // (service itself still clamps to 500 even if a caller asks for
// //   // more) - see card.service.ts's getCardGameSummary for why this
// //   // exists (an "All Time" lookup with no limit could return every
// //   // play a long-time customer has ever made).
// //   const limitParam = req.query.limit
// //     ? parseInt(req.query.limit as string, 10)
// //     : undefined;
// //   const result = await cardService.getCardGameSummary(creator, req.params.id, {
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     playHistoryLimit:
// //       limitParam && Number.isFinite(limitParam) ? limitParam : undefined,
// //   });
// //   res.status(StatusCodes.OK).json({
// //     message: "Card game summary retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import cardService from "../services/card.service";
// import {
//   IssueCardDTO,
//   IssueGameCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
//   ResetPartyCardDTO,
//   UpdateGameCardEntitlementsDTO,
//   MergeCardsDTO,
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
//   const creator = requireCreatorContext(req);
//   const card = await cardService.lookupByRfid(
//     creator.tenantId,
//     req.params.rfidUid,
//     creator,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card found successfully",
//     data: card,
//     success: true,
//   });
// }

// // NEW - "Find a customer" (F2) search-by-name/phone/RFID, for when
// // the customer doesn't have a card to tap (lost card -> reissue is
// // the exact case this exists for). See cardService.searchCardsForPos
// // for why this is prefix-matched rather than the substring search
// // customer.controller.ts's own /customers/search uses.
// export async function searchCardsForPosHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const cards = await cardService.searchCardsForPos(
//     creator,
//     (req.query.q as string) ?? "",
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Search complete",
//     data: cards,
//     success: true,
//   });
// }

// // NEW - Card Merge: combine several of a customer's cards onto one
// // surviving card. Admin-only at the router level (see card.router.ts)
// // - this moves real balance between cards and permanently retires
// // the merged-away ones, so it's a manager-level action the same way
// // Reset/Reverse-last-sale are, not a cashier-level one.
// export async function mergeCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.mergeCards(
//     creator,
//     req.body as MergeCardsDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Cards merged successfully",
//     data: result,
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
// // export async function getTransactionHistoryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireCreatorContext(req).tenantId;
// //   const history = await cardService.getTransactionHistory(
// //     tenantId,
// //     req.params.id,
// //     {
// //       // NEW - "types=recharge,refund,reissue_fee" style comma-separated
// //       // query param, from the Wallet/Activity tab toggle on the
// //       // frontend.
// //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// //       page: req.query.page ? Number(req.query.page) : undefined,
// //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //     },
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Transaction history found successfully",
// //     data: history,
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
// //     {
// //       // "types=recharge,refund,reissue_fee" comma-separated, from the
// //       // Wallet/Activity toggle.
// //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// //       page: req.query.page ? Number(req.query.page) : undefined,
// //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //     },
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Transaction history found successfully",
// //     data: history,
// //     success: true,
// //   });
// // }
// export async function getTransactionHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireCreatorContext(req).tenantId;
//   const history = await cardService.getTransactionHistory(
//     tenantId,
//     req.params.id,
//     {
//       // NEW - "kind=wallet" or "kind=activity", decided by the
//       // frontend tab. The classification itself (including the
//       // reversal sign-check) all happens backend-side now.
//       kind: req.query.kind as "wallet" | "activity" | undefined,
//       page: req.query.page ? Number(req.query.page) : undefined,
//       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
//     },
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

// // NEW - reverse ANY of a card's transactions from today, not just its
// // single most-recent one (reverseTransactionHandler above stays for
// // that exact case). Everything on the card that happened AFTER the
// // target, today, gets cascaded-reversed too (newest first), so the
// // running balance always stays correct - see cardService's own
// // reverseTransactionCascade for the full reasoning.
// export async function reverseTransactionCascadeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.reverseTransactionCascade(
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
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await cardService.getCardResetHistory(creator, {
//     cardId,
//     page,
//     pageSize,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Reset history retrieved",
//     data: result.logs,
//     pagination: result.pagination,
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

// export async function issueGameCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.issueGameCard(
//     creator,
//     req.body as IssueGameCardDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Game card issued successfully",
//     data: card,
//     success: true,
//   });
// }

// export async function updateGameCardEntitlementsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.updateGameCardEntitlements(
//     creator,
//     req.params.id,
//     req.body as UpdateGameCardEntitlementsDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card's device list updated successfully",
//     data: card,
//     success: true,
//   });
// }

// export async function resetPartyCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.resetPartyCard(
//     creator,
//     req.params.id,
//     req.body as ResetPartyCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Party card reset successfully for a new party",
//     data: result,
//     success: true,
//   });
// }
// export async function getGameCardUsageReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.getGameCardUsageReport(creator, {
//     cardType: req.query.cardType as any,
//     cardId: req.query.cardId as string | undefined,
//     locationId: req.query.locationId as string | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     page: req.query.page ? Number(req.query.page) : undefined,
//     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Game card usage report retrieved successfully",
//     data: result,
//     success: true,
//   });
// }
// export async function getCardsForPackageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.getCardsForPackage(
//     creator,
//     req.params.packageId,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Cards for this package retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function listGameCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.listGameCards(creator, {
//     cardType: req.query.cardType as any,
//     locationId: req.query.locationId as string | undefined,
//     page: req.query.page ? Number(req.query.page) : undefined,
//     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
//     q: typeof req.query.q === "string" ? req.query.q : undefined,
//     createdFrom:
//       typeof req.query.createdFrom === "string"
//         ? new Date(req.query.createdFrom)
//         : undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Game cards retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function blockCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.blockCard(
//     creator,
//     req.params.id,
//     (req.body as { reason: string }).reason,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Card blocked",
//     data: card,
//     success: true,
//   });
// }

// export async function unblockCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.unblockCard(creator, req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Card unblocked",
//     data: card,
//     success: true,
//   });
// }

// export async function decommissionGameCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.decommissionGameCard(creator, req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Game card decommissioned - free to reuse",
//     data: result,
//     success: true,
//   });
// }

// export async function getCardsByPartyLabelHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const label = req.query.label as string | undefined;
//   if (!label) {
//     throw new BadRequestError("Query param 'label' is required");
//   }

//   const result = await cardService.getCardsByPartyLabel(creator, {
//     label,
//     locationId: req.query.locationId as string | undefined,
//     date: req.query.date as string | undefined,
//     includeAllDates: req.query.includeAllDates === "true",
//     includeVoided: req.query.includeVoided === "true",
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Cards found for this label",
//     data: result,
//     success: true,
//   });
// }

// export async function voidPartyCardAssignmentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { assignmentId } = req.params;
//   const reason = req.body?.reason as string | undefined;
//   if (!reason) {
//     throw new BadRequestError("A reason is required to void an assignment");
//   }

//   const result = await cardService.voidPartyCardAssignment(
//     creator,
//     assignmentId,
//     reason,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Assignment voided",
//     data: result,
//     success: true,
//   });
// }

// export async function getRecentPartyLabelsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.getRecentPartyLabels(creator, {
//     locationId: req.query.locationId as string | undefined,
//     date: req.query.date as string | undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Recent party labels retrieved",
//     data: result,
//     success: true,
//   });
// }

// export async function getGameReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);

//   const page = req.query.page ? Number(req.query.page) : undefined;
//   if (page !== undefined && (!Number.isFinite(page) || page < 1)) {
//     throw new BadRequestError("page must be a positive number");
//   }
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   if (pageSize !== undefined && (!Number.isFinite(pageSize) || pageSize < 1)) {
//     throw new BadRequestError("pageSize must be a positive number");
//   }
//   // NEW - optional single-type report filter: ?ticketType=0|1|2
//   // (0=E-ticket, 1=Physical ticket, 2=Gift). Omit it to keep getting
//   // the combined breakdown as before - this is purely additive.
//   const ticketType =
//     req.query.ticketType !== undefined
//       ? Number(req.query.ticketType)
//       : undefined;
//   if (
//     ticketType !== undefined &&
//     (!Number.isFinite(ticketType) || ![0, 1, 2].includes(ticketType))
//   ) {
//     throw new BadRequestError(
//       "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
//     );
//   }

//   const result = await cardService.getGameReport(creator, {
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     locationId: req.query.locationId as string | undefined,
//     page,
//     pageSize,
//     ticketType: ticketType as 0 | 1 | 2 | undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Game report retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getCardGameSummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   // NEW - optional ?limit= caps how many playHistory rows come back
//   // (service itself still clamps to 500 even if a caller asks for
//   // more) - see card.service.ts's getCardGameSummary for why this
//   // exists (an "All Time" lookup with no limit could return every
//   // play a long-time customer has ever made).
//   const limitParam = req.query.limit
//     ? parseInt(req.query.limit as string, 10)
//     : undefined;
//   const result = await cardService.getCardGameSummary(creator, req.params.id, {
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     playHistoryLimit:
//       limitParam && Number.isFinite(limitParam) ? limitParam : undefined,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Card game summary retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import cardService from "../services/card.service";
// // import {
// //   IssueCardDTO,
// //   IssueGameCardDTO,
// //   RegisterCustomerWithCardDTO,
// //   ReissueCardDTO,
// //   ResetPartyCardDTO,
// //   UpdateGameCardEntitlementsDTO,
// //   MergeCardsDTO,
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

// // // NEW - "Find a customer" (F2) search-by-name/phone/RFID, for when
// // // the customer doesn't have a card to tap (lost card -> reissue is
// // // the exact case this exists for). See cardService.searchCardsForPos
// // // for why this is prefix-matched rather than the substring search
// // // customer.controller.ts's own /customers/search uses.
// // export async function searchCardsForPosHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const cards = await cardService.searchCardsForPos(
// //     creator,
// //     (req.query.q as string) ?? "",
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Search complete",
// //     data: cards,
// //     success: true,
// //   });
// // }

// // // NEW - Card Merge: combine several of a customer's cards onto one
// // // surviving card. Admin-only at the router level (see card.router.ts)
// // // - this moves real balance between cards and permanently retires
// // // the merged-away ones, so it's a manager-level action the same way
// // // Reset/Reverse-last-sale are, not a cashier-level one.
// // export async function mergeCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.mergeCards(
// //     creator,
// //     req.body as MergeCardsDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Cards merged successfully",
// //     data: result,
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
// // // export async function getTransactionHistoryHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenantId = requireCreatorContext(req).tenantId;
// // //   const history = await cardService.getTransactionHistory(
// // //     tenantId,
// // //     req.params.id,
// // //     {
// // //       // NEW - "types=recharge,refund,reissue_fee" style comma-separated
// // //       // query param, from the Wallet/Activity tab toggle on the
// // //       // frontend.
// // //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// // //       page: req.query.page ? Number(req.query.page) : undefined,
// // //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // //     },
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Transaction history found successfully",
// // //     data: history,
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
// // //     {
// // //       // "types=recharge,refund,reissue_fee" comma-separated, from the
// // //       // Wallet/Activity toggle.
// // //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// // //       page: req.query.page ? Number(req.query.page) : undefined,
// // //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// // //     },
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Transaction history found successfully",
// // //     data: history,
// // //     success: true,
// // //   });
// // // }
// // export async function getTransactionHistoryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireCreatorContext(req).tenantId;
// //   const history = await cardService.getTransactionHistory(
// //     tenantId,
// //     req.params.id,
// //     {
// //       // NEW - "kind=wallet" or "kind=activity", decided by the
// //       // frontend tab. The classification itself (including the
// //       // reversal sign-check) all happens backend-side now.
// //       kind: req.query.kind as "wallet" | "activity" | undefined,
// //       page: req.query.page ? Number(req.query.page) : undefined,
// //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //     },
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
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   const result = await cardService.listLostCards(
// //     creator,
// //     locationId,
// //     page,
// //     pageSize,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Lost cards retrieved successfully",
// //     data: result.cards,
// //     pagination: result.pagination,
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

// // // NEW - reverse ANY of a card's transactions from today, not just its
// // // single most-recent one (reverseTransactionHandler above stays for
// // // that exact case). Everything on the card that happened AFTER the
// // // target, today, gets cascaded-reversed too (newest first), so the
// // // running balance always stays correct - see cardService's own
// // // reverseTransactionCascade for the full reasoning.
// // export async function reverseTransactionCascadeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.reverseTransactionCascade(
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
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   const result = await cardService.getCardResetHistory(creator, {
// //     cardId,
// //     page,
// //     pageSize,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Reset history retrieved",
// //     data: result.logs,
// //     pagination: result.pagination,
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

// // export async function issueGameCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.issueGameCard(
// //     creator,
// //     req.body as IssueGameCardDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Game card issued successfully",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function updateGameCardEntitlementsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.updateGameCardEntitlements(
// //     creator,
// //     req.params.id,
// //     req.body as UpdateGameCardEntitlementsDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Card's device list updated successfully",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function resetPartyCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.resetPartyCard(
// //     creator,
// //     req.params.id,
// //     req.body as ResetPartyCardDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Party card reset successfully for a new party",
// //     data: result,
// //     success: true,
// //   });
// // }
// // export async function getGameCardUsageReportHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.getGameCardUsageReport(creator, {
// //     cardType: req.query.cardType as any,
// //     cardId: req.query.cardId as string | undefined,
// //     locationId: req.query.locationId as string | undefined,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     page: req.query.page ? Number(req.query.page) : undefined,
// //     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Game card usage report retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }
// // export async function getCardsForPackageHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.getCardsForPackage(
// //     creator,
// //     req.params.packageId,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Cards for this package retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function listGameCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.listGameCards(creator, {
// //     cardType: req.query.cardType as any,
// //     locationId: req.query.locationId as string | undefined,
// //     page: req.query.page ? Number(req.query.page) : undefined,
// //     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Game cards retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function blockCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.blockCard(
// //     creator,
// //     req.params.id,
// //     (req.body as { reason: string }).reason,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Card blocked",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function unblockCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const card = await cardService.unblockCard(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Card unblocked",
// //     data: card,
// //     success: true,
// //   });
// // }

// // export async function decommissionGameCardHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.decommissionGameCard(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Game card decommissioned - free to reuse",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getCardsByPartyLabelHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const label = req.query.label as string | undefined;
// //   if (!label) {
// //     throw new BadRequestError("Query param 'label' is required");
// //   }

// //   const result = await cardService.getCardsByPartyLabel(creator, {
// //     label,
// //     locationId: req.query.locationId as string | undefined,
// //     date: req.query.date as string | undefined,
// //     includeAllDates: req.query.includeAllDates === "true",
// //     includeVoided: req.query.includeVoided === "true",
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Cards found for this label",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function voidPartyCardAssignmentHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const { assignmentId } = req.params;
// //   const reason = req.body?.reason as string | undefined;
// //   if (!reason) {
// //     throw new BadRequestError("A reason is required to void an assignment");
// //   }

// //   const result = await cardService.voidPartyCardAssignment(
// //     creator,
// //     assignmentId,
// //     reason,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Assignment voided",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getRecentPartyLabelsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await cardService.getRecentPartyLabels(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     date: req.query.date as string | undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Recent party labels retrieved",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getGameReportHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);

// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   if (page !== undefined && (!Number.isFinite(page) || page < 1)) {
// //     throw new BadRequestError("page must be a positive number");
// //   }
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   if (pageSize !== undefined && (!Number.isFinite(pageSize) || pageSize < 1)) {
// //     throw new BadRequestError("pageSize must be a positive number");
// //   }
// //   // NEW - optional single-type report filter: ?ticketType=0|1|2
// //   // (0=E-ticket, 1=Physical ticket, 2=Gift). Omit it to keep getting
// //   // the combined breakdown as before - this is purely additive.
// //   const ticketType =
// //     req.query.ticketType !== undefined
// //       ? Number(req.query.ticketType)
// //       : undefined;
// //   if (
// //     ticketType !== undefined &&
// //     (!Number.isFinite(ticketType) || ![0, 1, 2].includes(ticketType))
// //   ) {
// //     throw new BadRequestError(
// //       "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
// //     );
// //   }

// //   const result = await cardService.getGameReport(creator, {
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     locationId: req.query.locationId as string | undefined,
// //     page,
// //     pageSize,
// //     ticketType: ticketType as 0 | 1 | 2 | undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Game report retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getCardGameSummaryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   // NEW - optional ?limit= caps how many playHistory rows come back
// //   // (service itself still clamps to 500 even if a caller asks for
// //   // more) - see card.service.ts's getCardGameSummary for why this
// //   // exists (an "All Time" lookup with no limit could return every
// //   // play a long-time customer has ever made).
// //   const limitParam = req.query.limit
// //     ? parseInt(req.query.limit as string, 10)
// //     : undefined;
// //   const result = await cardService.getCardGameSummary(creator, req.params.id, {
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     playHistoryLimit:
// //       limitParam && Number.isFinite(limitParam) ? limitParam : undefined,
// //   });
// //   res.status(StatusCodes.OK).json({
// //     message: "Card game summary retrieved successfully",
// //     data: result,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import cardService from "../services/card.service";
// import {
//   IssueCardDTO,
//   IssueGameCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
//   ResetPartyCardDTO,
//   UpdateGameCardEntitlementsDTO,
//   MergeCardsDTO,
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

// // NEW - "Find a customer" (F2) search-by-name/phone/RFID, for when
// // the customer doesn't have a card to tap (lost card -> reissue is
// // the exact case this exists for). See cardService.searchCardsForPos
// // for why this is prefix-matched rather than the substring search
// // customer.controller.ts's own /customers/search uses.
// export async function searchCardsForPosHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const cards = await cardService.searchCardsForPos(
//     creator,
//     (req.query.q as string) ?? "",
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Search complete",
//     data: cards,
//     success: true,
//   });
// }

// // NEW - Card Merge: combine several of a customer's cards onto one
// // surviving card. Admin-only at the router level (see card.router.ts)
// // - this moves real balance between cards and permanently retires
// // the merged-away ones, so it's a manager-level action the same way
// // Reset/Reverse-last-sale are, not a cashier-level one.
// export async function mergeCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.mergeCards(
//     creator,
//     req.body as MergeCardsDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Cards merged successfully",
//     data: result,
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
// // export async function getTransactionHistoryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenantId = requireCreatorContext(req).tenantId;
// //   const history = await cardService.getTransactionHistory(
// //     tenantId,
// //     req.params.id,
// //     {
// //       // NEW - "types=recharge,refund,reissue_fee" style comma-separated
// //       // query param, from the Wallet/Activity tab toggle on the
// //       // frontend.
// //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// //       page: req.query.page ? Number(req.query.page) : undefined,
// //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //     },
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Transaction history found successfully",
// //     data: history,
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
// //     {
// //       // "types=recharge,refund,reissue_fee" comma-separated, from the
// //       // Wallet/Activity toggle.
// //       types: req.query.types ? String(req.query.types).split(",") : undefined,
// //       page: req.query.page ? Number(req.query.page) : undefined,
// //       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
// //     },
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Transaction history found successfully",
// //     data: history,
// //     success: true,
// //   });
// // }
// export async function getTransactionHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireCreatorContext(req).tenantId;
//   const history = await cardService.getTransactionHistory(
//     tenantId,
//     req.params.id,
//     {
//       // NEW - "kind=wallet" or "kind=activity", decided by the
//       // frontend tab. The classification itself (including the
//       // reversal sign-check) all happens backend-side now.
//       kind: req.query.kind as "wallet" | "activity" | undefined,
//       page: req.query.page ? Number(req.query.page) : undefined,
//       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
//     },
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

// // NEW - reverse ANY of a card's transactions from today, not just its
// // single most-recent one (reverseTransactionHandler above stays for
// // that exact case). Everything on the card that happened AFTER the
// // target, today, gets cascaded-reversed too (newest first), so the
// // running balance always stays correct - see cardService's own
// // reverseTransactionCascade for the full reasoning.
// export async function reverseTransactionCascadeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.reverseTransactionCascade(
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
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await cardService.getCardResetHistory(creator, {
//     cardId,
//     page,
//     pageSize,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Reset history retrieved",
//     data: result.logs,
//     pagination: result.pagination,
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

// export async function issueGameCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.issueGameCard(
//     creator,
//     req.body as IssueGameCardDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Game card issued successfully",
//     data: card,
//     success: true,
//   });
// }

// export async function updateGameCardEntitlementsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.updateGameCardEntitlements(
//     creator,
//     req.params.id,
//     req.body as UpdateGameCardEntitlementsDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Card's device list updated successfully",
//     data: card,
//     success: true,
//   });
// }

// export async function resetPartyCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.resetPartyCard(
//     creator,
//     req.params.id,
//     req.body as ResetPartyCardDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Party card reset successfully for a new party",
//     data: result,
//     success: true,
//   });
// }
// export async function getGameCardUsageReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.getGameCardUsageReport(creator, {
//     cardType: req.query.cardType as any,
//     cardId: req.query.cardId as string | undefined,
//     locationId: req.query.locationId as string | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     page: req.query.page ? Number(req.query.page) : undefined,
//     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Game card usage report retrieved successfully",
//     data: result,
//     success: true,
//   });
// }
// export async function getCardsForPackageHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.getCardsForPackage(
//     creator,
//     req.params.packageId,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Cards for this package retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function listGameCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.listGameCards(creator, {
//     cardType: req.query.cardType as any,
//     locationId: req.query.locationId as string | undefined,
//     page: req.query.page ? Number(req.query.page) : undefined,
//     pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
//     q: typeof req.query.q === "string" ? req.query.q : undefined,
//     createdFrom:
//       typeof req.query.createdFrom === "string"
//         ? new Date(req.query.createdFrom)
//         : undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Game cards retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function blockCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.blockCard(
//     creator,
//     req.params.id,
//     (req.body as { reason: string }).reason,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Card blocked",
//     data: card,
//     success: true,
//   });
// }

// export async function unblockCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const card = await cardService.unblockCard(creator, req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Card unblocked",
//     data: card,
//     success: true,
//   });
// }

// export async function decommissionGameCardHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.decommissionGameCard(creator, req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Game card decommissioned - free to reuse",
//     data: result,
//     success: true,
//   });
// }

// export async function getCardsByPartyLabelHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const label = req.query.label as string | undefined;
//   if (!label) {
//     throw new BadRequestError("Query param 'label' is required");
//   }

//   const result = await cardService.getCardsByPartyLabel(creator, {
//     label,
//     locationId: req.query.locationId as string | undefined,
//     date: req.query.date as string | undefined,
//     includeAllDates: req.query.includeAllDates === "true",
//     includeVoided: req.query.includeVoided === "true",
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Cards found for this label",
//     data: result,
//     success: true,
//   });
// }

// export async function voidPartyCardAssignmentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const { assignmentId } = req.params;
//   const reason = req.body?.reason as string | undefined;
//   if (!reason) {
//     throw new BadRequestError("A reason is required to void an assignment");
//   }

//   const result = await cardService.voidPartyCardAssignment(
//     creator,
//     assignmentId,
//     reason,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Assignment voided",
//     data: result,
//     success: true,
//   });
// }

// export async function getRecentPartyLabelsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await cardService.getRecentPartyLabels(creator, {
//     locationId: req.query.locationId as string | undefined,
//     date: req.query.date as string | undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Recent party labels retrieved",
//     data: result,
//     success: true,
//   });
// }

// export async function getGameReportHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);

//   const page = req.query.page ? Number(req.query.page) : undefined;
//   if (page !== undefined && (!Number.isFinite(page) || page < 1)) {
//     throw new BadRequestError("page must be a positive number");
//   }
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   if (pageSize !== undefined && (!Number.isFinite(pageSize) || pageSize < 1)) {
//     throw new BadRequestError("pageSize must be a positive number");
//   }
//   // NEW - optional single-type report filter: ?ticketType=0|1|2
//   // (0=E-ticket, 1=Physical ticket, 2=Gift). Omit it to keep getting
//   // the combined breakdown as before - this is purely additive.
//   const ticketType =
//     req.query.ticketType !== undefined
//       ? Number(req.query.ticketType)
//       : undefined;
//   if (
//     ticketType !== undefined &&
//     (!Number.isFinite(ticketType) || ![0, 1, 2].includes(ticketType))
//   ) {
//     throw new BadRequestError(
//       "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
//     );
//   }

//   const result = await cardService.getGameReport(creator, {
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     locationId: req.query.locationId as string | undefined,
//     page,
//     pageSize,
//     ticketType: ticketType as 0 | 1 | 2 | undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Game report retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

// export async function getCardGameSummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   // NEW - optional ?limit= caps how many playHistory rows come back
//   // (service itself still clamps to 500 even if a caller asks for
//   // more) - see card.service.ts's getCardGameSummary for why this
//   // exists (an "All Time" lookup with no limit could return every
//   // play a long-time customer has ever made).
//   const limitParam = req.query.limit
//     ? parseInt(req.query.limit as string, 10)
//     : undefined;
//   const result = await cardService.getCardGameSummary(creator, req.params.id, {
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     playHistoryLimit:
//       limitParam && Number.isFinite(limitParam) ? limitParam : undefined,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Card game summary retrieved successfully",
//     data: result,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import cardService from "../services/card.service";
import rechargeGuardService from "../services/rechargeGuard.service";
import {
  IssueCardDTO,
  IssueGameCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
  ResetPartyCardDTO,
  UpdateGameCardEntitlementsDTO,
  MergeCardsDTO,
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
  const creator = requireCreatorContext(req);
  const card = await cardService.lookupByRfid(
    creator.tenantId,
    req.params.rfidUid,
    creator,
  );

  res.status(StatusCodes.OK).json({
    message: "Card found successfully",
    data: card,
    success: true,
  });
}

// NEW - "Find a customer" (F2) search-by-name/phone/RFID, for when
// the customer doesn't have a card to tap (lost card -> reissue is
// the exact case this exists for). See cardService.searchCardsForPos
// for why this is prefix-matched rather than the substring search
// customer.controller.ts's own /customers/search uses.
export async function searchCardsForPosHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const cards = await cardService.searchCardsForPos(
    creator,
    (req.query.q as string) ?? "",
  );

  res.status(StatusCodes.OK).json({
    message: "Search complete",
    data: cards,
    success: true,
  });
}

// NEW - Card Merge: combine several of a customer's cards onto one
// surviving card. Admin-only at the router level (see card.router.ts)
// - this moves real balance between cards and permanently retires
// the merged-away ones, so it's a manager-level action the same way
// Reset/Reverse-last-sale are, not a cashier-level one.
export async function mergeCardsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.mergeCards(
    creator,
    req.body as MergeCardsDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Cards merged successfully",
    data: result,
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
  const body = req.body as RechargeCardDTO;
  // A custom amount / bonus (not a package or preset tile) needs the owner's
  // "recharge.custom_amount" / "recharge.custom_bonus" permission.
  const amountCheck = await rechargeGuardService.assertAllowed(creator, {
    amountMain: body.amountMain,
    amountBonus: body.amountBonus,
    packageId: body.packageId,
    locationId: body.locationId,
  });
  const result = await cardService.recharge(creator, req.params.id, body);
  if (amountCheck.kind === "custom") {
    void rechargeGuardService.auditCustom(creator, {
      locationId: body.locationId,
      entityId: (result as any)?.transactionId ?? null,
      amountMain: body.amountMain,
      amountBonus: body.amountBonus,
      source: "recharge",
    });
  }

  res.status(StatusCodes.OK).json({
    message: "Card recharged successfully",
    data: result,
    success: true,
  });
}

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
// export async function getTransactionHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenantId = requireCreatorContext(req).tenantId;
//   const history = await cardService.getTransactionHistory(
//     tenantId,
//     req.params.id,
//     {
//       // NEW - "types=recharge,refund,reissue_fee" style comma-separated
//       // query param, from the Wallet/Activity tab toggle on the
//       // frontend.
//       types: req.query.types ? String(req.query.types).split(",") : undefined,
//       page: req.query.page ? Number(req.query.page) : undefined,
//       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
//     },
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Transaction history found successfully",
//     data: history,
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
//     {
//       // "types=recharge,refund,reissue_fee" comma-separated, from the
//       // Wallet/Activity toggle.
//       types: req.query.types ? String(req.query.types).split(",") : undefined,
//       page: req.query.page ? Number(req.query.page) : undefined,
//       pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
//     },
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Transaction history found successfully",
//     data: history,
//     success: true,
//   });
// }
export async function getTransactionHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenantId = requireCreatorContext(req).tenantId;
  const history = await cardService.getTransactionHistory(
    tenantId,
    req.params.id,
    {
      // NEW - "kind=wallet" or "kind=activity", decided by the
      // frontend tab. The classification itself (including the
      // reversal sign-check) all happens backend-side now.
      kind: req.query.kind as "wallet" | "activity" | undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
    },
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
  const body = req.body as RegisterCustomerWithCardDTO;
  // Same rule as a recharge: a custom opening amount / bonus needs the owner's
  // permission. A card opened with 0 or with a package is never affected.
  const amountCheck = await rechargeGuardService.assertAllowed(creator, {
    amountMain: body.initialMainAmount ?? 0,
    amountBonus: body.initialBonusAmount,
    packageId: body.packageId,
    locationId: body.locationId,
  });
  const result = await cardService.registerCustomerWithCard(creator, body);
  if (amountCheck.kind === "custom") {
    void rechargeGuardService.auditCustom(creator, {
      locationId: body.locationId,
      entityId: (result as any)?.card?.id ?? null,
      amountMain: body.initialMainAmount ?? 0,
      amountBonus: body.initialBonusAmount,
      source: "new_card",
    });
  }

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

// NEW - reverse ANY of a card's transactions from today, not just its
// single most-recent one (reverseTransactionHandler above stays for
// that exact case). Everything on the card that happened AFTER the
// target, today, gets cascaded-reversed too (newest first), so the
// running balance always stays correct - see cardService's own
// reverseTransactionCascade for the full reasoning.
export async function reverseTransactionCascadeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.reverseTransactionCascade(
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

export async function issueGameCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const card = await cardService.issueGameCard(
    creator,
    req.body as IssueGameCardDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Game card issued successfully",
    data: card,
    success: true,
  });
}

export async function updateGameCardEntitlementsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const card = await cardService.updateGameCardEntitlements(
    creator,
    req.params.id,
    req.body as UpdateGameCardEntitlementsDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Card's device list updated successfully",
    data: card,
    success: true,
  });
}

export async function resetPartyCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.resetPartyCard(
    creator,
    req.params.id,
    req.body as ResetPartyCardDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Party card reset successfully for a new party",
    data: result,
    success: true,
  });
}
export async function getGameCardUsageReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.getGameCardUsageReport(creator, {
    cardType: req.query.cardType as any,
    cardId: req.query.cardId as string | undefined,
    locationId: req.query.locationId as string | undefined,
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
  });

  res.status(StatusCodes.OK).json({
    message: "Game card usage report retrieved successfully",
    data: result,
    success: true,
  });
}
export async function getCardsForPackageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.getCardsForPackage(
    creator,
    req.params.packageId,
  );

  res.status(StatusCodes.OK).json({
    message: "Cards for this package retrieved successfully",
    data: result,
    success: true,
  });
}

export async function listGameCardsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.listGameCards(creator, {
    cardType: req.query.cardType as any,
    locationId: req.query.locationId as string | undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
    q: typeof req.query.q === "string" ? req.query.q : undefined,
    createdFrom:
      typeof req.query.createdFrom === "string"
        ? new Date(req.query.createdFrom)
        : undefined,
  });

  res.status(StatusCodes.OK).json({
    message: "Game cards retrieved successfully",
    data: result,
    success: true,
  });
}

export async function blockCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const card = await cardService.blockCard(
    creator,
    req.params.id,
    (req.body as { reason: string }).reason,
  );
  res.status(StatusCodes.OK).json({
    message: "Card blocked",
    data: card,
    success: true,
  });
}

export async function unblockCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const card = await cardService.unblockCard(creator, req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Card unblocked",
    data: card,
    success: true,
  });
}

export async function decommissionGameCardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.decommissionGameCard(creator, req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Game card decommissioned - free to reuse",
    data: result,
    success: true,
  });
}

export async function getCardsByPartyLabelHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const label = req.query.label as string | undefined;
  if (!label) {
    throw new BadRequestError("Query param 'label' is required");
  }

  const result = await cardService.getCardsByPartyLabel(creator, {
    label,
    locationId: req.query.locationId as string | undefined,
    date: req.query.date as string | undefined,
    includeAllDates: req.query.includeAllDates === "true",
    includeVoided: req.query.includeVoided === "true",
  });

  res.status(StatusCodes.OK).json({
    message: "Cards found for this label",
    data: result,
    success: true,
  });
}

export async function voidPartyCardAssignmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const { assignmentId } = req.params;
  const reason = req.body?.reason as string | undefined;
  if (!reason) {
    throw new BadRequestError("A reason is required to void an assignment");
  }

  const result = await cardService.voidPartyCardAssignment(
    creator,
    assignmentId,
    reason,
  );

  res.status(StatusCodes.OK).json({
    message: "Assignment voided",
    data: result,
    success: true,
  });
}

export async function getRecentPartyLabelsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await cardService.getRecentPartyLabels(creator, {
    locationId: req.query.locationId as string | undefined,
    date: req.query.date as string | undefined,
  });

  res.status(StatusCodes.OK).json({
    message: "Recent party labels retrieved",
    data: result,
    success: true,
  });
}

export async function getGameReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);

  const page = req.query.page ? Number(req.query.page) : undefined;
  if (page !== undefined && (!Number.isFinite(page) || page < 1)) {
    throw new BadRequestError("page must be a positive number");
  }
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  if (pageSize !== undefined && (!Number.isFinite(pageSize) || pageSize < 1)) {
    throw new BadRequestError("pageSize must be a positive number");
  }
  // NEW - optional single-type report filter: ?ticketType=0|1|2
  // (0=E-ticket, 1=Physical ticket, 2=Gift). Omit it to keep getting
  // the combined breakdown as before - this is purely additive.
  const ticketType =
    req.query.ticketType !== undefined
      ? Number(req.query.ticketType)
      : undefined;
  if (
    ticketType !== undefined &&
    (!Number.isFinite(ticketType) || ![0, 1, 2].includes(ticketType))
  ) {
    throw new BadRequestError(
      "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
    );
  }

  const result = await cardService.getGameReport(creator, {
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
    locationId: req.query.locationId as string | undefined,
    page,
    pageSize,
    ticketType: ticketType as 0 | 1 | 2 | undefined,
  });

  res.status(StatusCodes.OK).json({
    message: "Game report retrieved successfully",
    data: result,
    success: true,
  });
}

export async function getCardGameSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  // NEW - optional ?limit= caps how many playHistory rows come back
  // (service itself still clamps to 500 even if a caller asks for
  // more) - see card.service.ts's getCardGameSummary for why this
  // exists (an "All Time" lookup with no limit could return every
  // play a long-time customer has ever made).
  const limitParam = req.query.limit
    ? parseInt(req.query.limit as string, 10)
    : undefined;
  const result = await cardService.getCardGameSummary(creator, req.params.id, {
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
    playHistoryLimit:
      limitParam && Number.isFinite(limitParam) ? limitParam : undefined,
  });
  res.status(StatusCodes.OK).json({
    message: "Card game summary retrieved successfully",
    data: result,
    success: true,
  });
}
