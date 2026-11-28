// // // // // src/controllers/party.controller.ts
// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import partyService from "../services/party.service";
// // // // import partyPurgeService from "../services/partyPurge.service";
// // // // import {
// // // //   CreatePartyDTO,
// // // //   ListPartiesDTO,
// // // //   VoidPartyDTO,
// // // //   AddCardsToPartyDTO,
// // // //   SetPartyPricingDTO,
// // // //   RemovePartyCardsDTO,
// // // //   PurgePartyDTO,
// // // // } from "../dto/party.dto";
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // function requireCreatorContext(req: Request) {
// // // //   const tenantId = req.user?.tenantId;
// // // //   if (!tenantId) {
// // // //     throw new UnauthorizedError("No tenant context on this request");
// // // //   }
// // // //   return {
// // // //     tenantId,
// // // //     userId: req.user!.id,
// // // //     role: req.user!.role,
// // // //     locationIds: req.user!.locationIds,
// // // //   };
// // // // }

// // // // export async function createPartyHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const party = await partyService.createParty(
// // // //     creator,
// // // //     req.body as CreatePartyDTO,
// // // //   );
// // // //   res.status(StatusCodes.CREATED).json({
// // // //     message: `Party created - ${party.cardCount} card(s) issued`,
// // // //     data: party,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function getPartyHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const party = await partyService.getParty(creator, req.params.id);
// // // //   res.status(StatusCodes.OK).json({ data: party, success: true });
// // // // }

// // // // export async function listPartiesHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const result = await partyService.listParties(
// // // //     creator,
// // // //     req.query as unknown as ListPartiesDTO,
// // // //   );
// // // //   res.status(StatusCodes.OK).json({ data: result, success: true });
// // // // }

// // // // export async function addCardsToPartyHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const body = req.body as AddCardsToPartyDTO;
// // // //   const party = await partyService.addCardsToParty(
// // // //     creator,
// // // //     req.params.id,
// // // //     body,
// // // //   );
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: `${body.cards.length} more card(s) added to this party - now ${party.cardCount} total`,
// // // //     data: party,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function voidPartyHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const result = await partyService.voidParty(
// // // //     creator,
// // // //     req.params.id,
// // // //     (req.body as VoidPartyDTO).reason,
// // // //   );
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: result.bookingCancelled
// // // //       ? `Party voided - its auto-created booking was cancelled too${
// // // //           result.moneyReversed > 0
// // // //             ? ` (₹${result.moneyReversed} collected on it was reversed in the cash drawer and EOD - hand back any physical cash separately)`
// // // //             : ""
// // // //         }`
// // // //       : "Party voided",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function decommissionAllPartyCardsHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const result = await partyService.decommissionAllCards(
// // // //     creator,
// // // //     req.params.id,
// // // //   );
// // // //   res.status(StatusCodes.OK).json({
// // // //     message:
// // // //       result.failed.length > 0
// // // //         ? `${result.decommissioned} card(s) decommissioned, ${result.failed.length} failed - see details`
// // // //         : result.decommissioned > 0
// // // //           ? `${result.decommissioned} card(s) decommissioned`
// // // //           : "No cards left to decommission for this party",
// // // //     data: result,
// // // //     success: true,
// // // //   });
// // // // }

// // // // // ---------------------------------------------------------------------
// // // // // NEW - open bill: view / change / settle, and super-admin test removal
// // // // // ---------------------------------------------------------------------

// // // // export async function getPartyBillHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const data = await partyService.getBill(creator, req.params.id);
// // // //   res.status(StatusCodes.OK).json({ data, success: true });
// // // // }

// // // // export async function setPartyPricingHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const data = await partyService.setPricing(
// // // //     creator,
// // // //     req.params.id,
// // // //     req.body as SetPartyPricingDTO,
// // // //   );
// // // //   res
// // // //     .status(StatusCodes.OK)
// // // //     .json({ message: "Party bill updated", data, success: true });
// // // // }

// // // // export async function removePartyCardsHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const body = req.body as RemovePartyCardsDTO;
// // // //   const data = await partyService.removeCards(creator, req.params.id, body);
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: `${body.cardIds.length} unused card(s) removed from this party`,
// // // //     data,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function settlePartyHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const data = await partyService.settleParty(creator, req.params.id);
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Party settled - the bill is now locked",
// // // //     data,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function previewPurgePartyHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const data = await partyPurgeService.preview(creator, req.params.id);
// // // //   res.status(StatusCodes.OK).json({ data, success: true });
// // // // }

// // // // export async function purgePartyHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const data = await partyPurgeService.purge(
// // // //     creator,
// // // //     req.params.id,
// // // //     req.body as PurgePartyDTO,
// // // //   );
// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Test party removed from sales, EOD and the cash drawer",
// // // //     data,
// // // //     success: true,
// // // //   });
// // // // }

// // // // src/controllers/party.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import partyService from "../services/party.service";
// // // import partyPurgeService from "../services/partyPurge.service";
// // // import {
// // //   CreatePartyDTO,
// // //   ListPartiesDTO,
// // //   VoidPartyDTO,
// // //   AddCardsToPartyDTO,
// // //   SetPartyPricingDTO,
// // //   RemovePartyCardsDTO,
// // //   PurgePartyDTO,
// // // } from "../dto/party.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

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

// // // export async function createPartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const party = await partyService.createParty(
// // //     creator,
// // //     req.body as CreatePartyDTO,
// // //   );
// // //   res.status(StatusCodes.CREATED).json({
// // //     message: `Party created - ${party.cardCount} card(s) issued`,
// // //     data: party,
// // //     success: true,
// // //   });
// // // }

// // // export async function getPartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const party = await partyService.getParty(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({ data: party, success: true });
// // // }

// // // export async function listPartiesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await partyService.listParties(
// // //     creator,
// // //     req.query as unknown as ListPartiesDTO,
// // //   );
// // //   res.status(StatusCodes.OK).json({ data: result, success: true });
// // // }

// // // export async function addCardsToPartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const body = req.body as AddCardsToPartyDTO;
// // //   const party = await partyService.addCardsToParty(
// // //     creator,
// // //     req.params.id,
// // //     body,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: `${body.cards.length} more card(s) added to this party - now ${party.cardCount} total`,
// // //     data: party,
// // //     success: true,
// // //   });
// // // }

// // // export async function voidPartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await partyService.voidParty(
// // //     creator,
// // //     req.params.id,
// // //     (req.body as VoidPartyDTO).reason,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: result.bookingCancelled
// // //       ? `Party voided - its auto-created booking was cancelled too${
// // //           result.moneyReversed > 0
// // //             ? ` (₹${result.moneyReversed} collected on it was reversed in the cash drawer and EOD - hand back any physical cash separately)`
// // //             : ""
// // //         }`
// // //       : "Party voided",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function decommissionAllPartyCardsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await partyService.decommissionAllCards(
// // //     creator,
// // //     req.params.id,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message:
// // //       result.failed.length > 0
// // //         ? `${result.decommissioned} card(s) decommissioned, ${result.failed.length} failed - see details`
// // //         : result.decommissioned > 0
// // //           ? `${result.decommissioned} card(s) decommissioned`
// // //           : "No cards left to decommission for this party",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // // ---------------------------------------------------------------------
// // // // NEW - open bill: view / change / settle, and super-admin test removal
// // // // ---------------------------------------------------------------------

// // // export async function getPartyBillHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyService.getBill(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({ data, success: true });
// // // }

// // // // NEW - writes the audit-trail entry for a printed bill / test print.
// // // export async function logPartyBillPrintHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const body = (req.body ?? {}) as Record<string, any>;
// // //   const data = await partyService.logBillPrint(creator, req.params.id, {
// // //     mode: body.mode,
// // //     maskedCards: body.maskedCards,
// // //     detail: body.detail,
// // //     combinedWith: body.combinedWith,
// // //   });
// // //   res.status(StatusCodes.OK).json({ data, success: true });
// // // }

// // // export async function setPartyPricingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyService.setPricing(
// // //     creator,
// // //     req.params.id,
// // //     req.body as SetPartyPricingDTO,
// // //   );
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Party bill updated", data, success: true });
// // // }

// // // export async function removePartyCardsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const body = req.body as RemovePartyCardsDTO;
// // //   const data = await partyService.removeCards(creator, req.params.id, body);
// // //   res.status(StatusCodes.OK).json({
// // //     message: `${body.cardIds.length} unused card(s) removed from this party`,
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // export async function settlePartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyService.settleParty(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Party settled - the bill is now locked",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // export async function previewPurgePartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyPurgeService.preview(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({ data, success: true });
// // // }

// // // export async function purgePartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyPurgeService.purge(
// // //     creator,
// // //     req.params.id,
// // //     req.body as PurgePartyDTO,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Test party removed from sales, EOD and the cash drawer",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // // src/controllers/party.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import partyService from "../services/party.service";
// // // import partyPurgeService from "../services/partyPurge.service";
// // // import {
// // //   CreatePartyDTO,
// // //   ListPartiesDTO,
// // //   VoidPartyDTO,
// // //   AddCardsToPartyDTO,
// // //   SetPartyPricingDTO,
// // //   RemovePartyCardsDTO,
// // //   PurgePartyDTO,
// // // } from "../dto/party.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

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

// // // export async function createPartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const party = await partyService.createParty(
// // //     creator,
// // //     req.body as CreatePartyDTO,
// // //   );
// // //   res.status(StatusCodes.CREATED).json({
// // //     message: `Party created - ${party.cardCount} card(s) issued`,
// // //     data: party,
// // //     success: true,
// // //   });
// // // }

// // // export async function getPartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const party = await partyService.getParty(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({ data: party, success: true });
// // // }

// // // export async function listPartiesHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await partyService.listParties(
// // //     creator,
// // //     req.query as unknown as ListPartiesDTO,
// // //   );
// // //   res.status(StatusCodes.OK).json({ data: result, success: true });
// // // }

// // // export async function addCardsToPartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const body = req.body as AddCardsToPartyDTO;
// // //   const party = await partyService.addCardsToParty(
// // //     creator,
// // //     req.params.id,
// // //     body,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: `${body.cards.length} more card(s) added to this party - now ${party.cardCount} total`,
// // //     data: party,
// // //     success: true,
// // //   });
// // // }

// // // export async function voidPartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await partyService.voidParty(
// // //     creator,
// // //     req.params.id,
// // //     (req.body as VoidPartyDTO).reason,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: result.bookingCancelled
// // //       ? `Party voided - its auto-created booking was cancelled too${
// // //           result.moneyReversed > 0
// // //             ? ` (₹${result.moneyReversed} collected on it was reversed in the cash drawer and EOD - hand back any physical cash separately)`
// // //             : ""
// // //         }`
// // //       : "Party voided",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // export async function decommissionAllPartyCardsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const result = await partyService.decommissionAllCards(
// // //     creator,
// // //     req.params.id,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message:
// // //       result.failed.length > 0
// // //         ? `${result.decommissioned} card(s) decommissioned, ${result.failed.length} failed - see details`
// // //         : result.decommissioned > 0
// // //           ? `${result.decommissioned} card(s) decommissioned`
// // //           : "No cards left to decommission for this party",
// // //     data: result,
// // //     success: true,
// // //   });
// // // }

// // // // ---------------------------------------------------------------------
// // // // NEW - open bill: view / change / settle, and super-admin test removal
// // // // ---------------------------------------------------------------------

// // // export async function getPartyBillHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyService.getBill(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({ data, success: true });
// // // }

// // // export async function setPartyPricingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyService.setPricing(
// // //     creator,
// // //     req.params.id,
// // //     req.body as SetPartyPricingDTO,
// // //   );
// // //   res
// // //     .status(StatusCodes.OK)
// // //     .json({ message: "Party bill updated", data, success: true });
// // // }

// // // export async function removePartyCardsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const body = req.body as RemovePartyCardsDTO;
// // //   const data = await partyService.removeCards(creator, req.params.id, body);
// // //   res.status(StatusCodes.OK).json({
// // //     message: `${body.cardIds.length} unused card(s) removed from this party`,
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // export async function settlePartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyService.settleParty(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Party settled - the bill is now locked",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // export async function previewPurgePartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyPurgeService.preview(creator, req.params.id);
// // //   res.status(StatusCodes.OK).json({ data, success: true });
// // // }

// // // export async function purgePartyHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const data = await partyPurgeService.purge(
// // //     creator,
// // //     req.params.id,
// // //     req.body as PurgePartyDTO,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Test party removed from sales, EOD and the cash drawer",
// // //     data,
// // //     success: true,
// // //   });
// // // }

// // // src/controllers/party.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import partyService from "../services/party.service";
// // import partyPurgeService from "../services/partyPurge.service";
// // import {
// //   CreatePartyDTO,
// //   ListPartiesDTO,
// //   VoidPartyDTO,
// //   AddCardsToPartyDTO,
// //   SetPartyPricingDTO,
// //   RemovePartyCardsDTO,
// //   PurgePartyDTO,
// // } from "../dto/party.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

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

// // export async function createPartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const party = await partyService.createParty(
// //     creator,
// //     req.body as CreatePartyDTO,
// //   );
// //   res.status(StatusCodes.CREATED).json({
// //     message: `Party created - ${party.cardCount} card(s) issued`,
// //     data: party,
// //     success: true,
// //   });
// // }

// // export async function getPartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const party = await partyService.getParty(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({ data: party, success: true });
// // }

// // export async function listPartiesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await partyService.listParties(
// //     creator,
// //     req.query as unknown as ListPartiesDTO,
// //   );
// //   res.status(StatusCodes.OK).json({ data: result, success: true });
// // }

// // export async function addCardsToPartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const body = req.body as AddCardsToPartyDTO;
// //   const party = await partyService.addCardsToParty(
// //     creator,
// //     req.params.id,
// //     body,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: `${body.cards.length} more card(s) added to this party - now ${party.cardCount} total`,
// //     data: party,
// //     success: true,
// //   });
// // }

// // export async function voidPartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await partyService.voidParty(
// //     creator,
// //     req.params.id,
// //     (req.body as VoidPartyDTO).reason,
// //     (req.body as VoidPartyDTO).advanceAction,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: result.bookingCancelled
// //       ? `Party voided - its auto-created booking was cancelled too${
// //           result.moneyReversed > 0
// //             ? ` (₹${result.moneyReversed} collected on it was reversed in the cash drawer and EOD - hand back any physical cash separately)`
// //             : ""
// //         }`
// //       : "Party voided",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function decommissionAllPartyCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await partyService.decommissionAllCards(
// //     creator,
// //     req.params.id,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message:
// //       result.failed.length > 0
// //         ? `${result.decommissioned} card(s) decommissioned, ${result.failed.length} failed - see details`
// //         : result.decommissioned > 0
// //           ? `${result.decommissioned} card(s) decommissioned`
// //           : "No cards left to decommission for this party",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // ---------------------------------------------------------------------
// // // NEW - open bill: view / change / settle, and super-admin test removal
// // // ---------------------------------------------------------------------

// // export async function getPartyBillHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyService.getBill(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({ data, success: true });
// // }

// // // NEW - writes the audit-trail entry for a printed bill / test print.
// // export async function logPartyBillPrintHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const body = (req.body ?? {}) as Record<string, any>;
// //   const data = await partyService.logBillPrint(creator, req.params.id, {
// //     mode: body.mode,
// //     maskedCards: body.maskedCards,
// //     detail: body.detail,
// //     combinedWith: body.combinedWith,
// //   });
// //   res.status(StatusCodes.OK).json({ data, success: true });
// // }

// // export async function setPartyPricingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyService.setPricing(
// //     creator,
// //     req.params.id,
// //     req.body as SetPartyPricingDTO,
// //   );
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Party bill updated", data, success: true });
// // }

// // export async function removePartyCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const body = req.body as RemovePartyCardsDTO;
// //   const data = await partyService.removeCards(creator, req.params.id, body);
// //   res.status(StatusCodes.OK).json({
// //     message: `${body.cardIds.length} unused card(s) removed from this party`,
// //     data,
// //     success: true,
// //   });
// // }

// // export async function settlePartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyService.settleParty(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Party settled - the bill is now locked",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function previewPurgePartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyPurgeService.preview(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({ data, success: true });
// // }

// // export async function purgePartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyPurgeService.purge(
// //     creator,
// //     req.params.id,
// //     req.body as PurgePartyDTO,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Test party removed from sales, EOD and the cash drawer",
// //     data,
// //     success: true,
// //   });
// // }
// // // src/controllers/party.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import partyService from "../services/party.service";
// // import partyPurgeService from "../services/partyPurge.service";
// // import {
// //   CreatePartyDTO,
// //   ListPartiesDTO,
// //   VoidPartyDTO,
// //   AddCardsToPartyDTO,
// //   SetPartyPricingDTO,
// //   RemovePartyCardsDTO,
// //   PurgePartyDTO,
// // } from "../dto/party.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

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

// // export async function createPartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const party = await partyService.createParty(
// //     creator,
// //     req.body as CreatePartyDTO,
// //   );
// //   res.status(StatusCodes.CREATED).json({
// //     message: `Party created - ${party.cardCount} card(s) issued`,
// //     data: party,
// //     success: true,
// //   });
// // }

// // export async function getPartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const party = await partyService.getParty(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({ data: party, success: true });
// // }

// // export async function listPartiesHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await partyService.listParties(
// //     creator,
// //     req.query as unknown as ListPartiesDTO,
// //   );
// //   res.status(StatusCodes.OK).json({ data: result, success: true });
// // }

// // export async function addCardsToPartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const body = req.body as AddCardsToPartyDTO;
// //   const party = await partyService.addCardsToParty(
// //     creator,
// //     req.params.id,
// //     body,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: `${body.cards.length} more card(s) added to this party - now ${party.cardCount} total`,
// //     data: party,
// //     success: true,
// //   });
// // }

// // export async function voidPartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await partyService.voidParty(
// //     creator,
// //     req.params.id,
// //     (req.body as VoidPartyDTO).reason,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: result.bookingCancelled
// //       ? `Party voided - its auto-created booking was cancelled too${
// //           result.moneyReversed > 0
// //             ? ` (₹${result.moneyReversed} collected on it was reversed in the cash drawer and EOD - hand back any physical cash separately)`
// //             : ""
// //         }`
// //       : "Party voided",
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function decommissionAllPartyCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const result = await partyService.decommissionAllCards(
// //     creator,
// //     req.params.id,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message:
// //       result.failed.length > 0
// //         ? `${result.decommissioned} card(s) decommissioned, ${result.failed.length} failed - see details`
// //         : result.decommissioned > 0
// //           ? `${result.decommissioned} card(s) decommissioned`
// //           : "No cards left to decommission for this party",
// //     data: result,
// //     success: true,
// //   });
// // }

// // // ---------------------------------------------------------------------
// // // NEW - open bill: view / change / settle, and super-admin test removal
// // // ---------------------------------------------------------------------

// // export async function getPartyBillHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyService.getBill(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({ data, success: true });
// // }

// // export async function setPartyPricingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyService.setPricing(
// //     creator,
// //     req.params.id,
// //     req.body as SetPartyPricingDTO,
// //   );
// //   res
// //     .status(StatusCodes.OK)
// //     .json({ message: "Party bill updated", data, success: true });
// // }

// // export async function removePartyCardsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const body = req.body as RemovePartyCardsDTO;
// //   const data = await partyService.removeCards(creator, req.params.id, body);
// //   res.status(StatusCodes.OK).json({
// //     message: `${body.cardIds.length} unused card(s) removed from this party`,
// //     data,
// //     success: true,
// //   });
// // }

// // export async function settlePartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyService.settleParty(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Party settled - the bill is now locked",
// //     data,
// //     success: true,
// //   });
// // }

// // export async function previewPurgePartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyPurgeService.preview(creator, req.params.id);
// //   res.status(StatusCodes.OK).json({ data, success: true });
// // }

// // export async function purgePartyHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const data = await partyPurgeService.purge(
// //     creator,
// //     req.params.id,
// //     req.body as PurgePartyDTO,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Test party removed from sales, EOD and the cash drawer",
// //     data,
// //     success: true,
// //   });
// // }

// // src/controllers/party.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import partyService from "../services/party.service";
// import partyPurgeService from "../services/partyPurge.service";
// import {
//   CreatePartyDTO,
//   ListPartiesDTO,
//   VoidPartyDTO,
//   AddCardsToPartyDTO,
//   SetPartyPricingDTO,
//   RemovePartyCardsDTO,
//   PurgePartyDTO,
//   SettlePartyDTO,
//   SetLostCardsDTO,
//   AddPartyChargeDTO,
//   WaivePartyChargeDTO,
// } from "../dto/party.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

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

// export async function createPartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const party = await partyService.createParty(
//     creator,
//     req.body as CreatePartyDTO,
//   );
//   res.status(StatusCodes.CREATED).json({
//     message: `Party created - ${party.cardCount} card(s) issued`,
//     data: party,
//     success: true,
//   });
// }

// export async function getPartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const party = await partyService.getParty(creator, req.params.id);
//   res.status(StatusCodes.OK).json({ data: party, success: true });
// }

// export async function listPartiesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await partyService.listParties(
//     creator,
//     req.query as unknown as ListPartiesDTO,
//   );
//   res.status(StatusCodes.OK).json({ data: result, success: true });
// }

// export async function addCardsToPartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = req.body as AddCardsToPartyDTO;
//   const party = await partyService.addCardsToParty(
//     creator,
//     req.params.id,
//     body,
//   );
//   res.status(StatusCodes.OK).json({
//     message: `${body.cards.length} more card(s) added to this party - now ${party.cardCount} total`,
//     data: party,
//     success: true,
//   });
// }

// export async function voidPartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await partyService.voidParty(
//     creator,
//     req.params.id,
//     (req.body as VoidPartyDTO).reason,
//     (req.body as VoidPartyDTO).advanceAction,
//   );
//   res.status(StatusCodes.OK).json({
//     message: result.bookingCancelled
//       ? `Party voided - its auto-created booking was cancelled too${
//           result.moneyReversed > 0
//             ? ` (₹${result.moneyReversed} collected on it was reversed in the cash drawer and EOD - hand back any physical cash separately)`
//             : ""
//         }`
//       : "Party voided",
//     data: result,
//     success: true,
//   });
// }

// export async function decommissionAllPartyCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await partyService.decommissionAllCards(
//     creator,
//     req.params.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message:
//       result.failed.length > 0
//         ? `${result.decommissioned} card(s) decommissioned, ${result.failed.length} failed - see details`
//         : result.decommissioned > 0
//           ? `${result.decommissioned} card(s) decommissioned`
//           : "No cards left to decommission for this party",
//     data: result,
//     success: true,
//   });
// }

// // ---------------------------------------------------------------------
// // NEW - open bill: view / change / settle, and super-admin test removal
// // ---------------------------------------------------------------------

// export async function getPartyBillHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.getBill(creator, req.params.id);
//   res.status(StatusCodes.OK).json({ data, success: true });
// }

// // NEW - writes the audit-trail entry for a printed bill / test print.
// export async function logPartyBillPrintHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = (req.body ?? {}) as Record<string, any>;
//   const data = await partyService.logBillPrint(creator, req.params.id, {
//     mode: body.mode,
//     maskedCards: body.maskedCards,
//     detail: body.detail,
//     combinedWith: body.combinedWith,
//   });
//   res.status(StatusCodes.OK).json({ data, success: true });
// }

// export async function setPartyPricingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.setPricing(
//     creator,
//     req.params.id,
//     req.body as SetPartyPricingDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Party bill updated", data, success: true });
// }

// export async function removePartyCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = req.body as RemovePartyCardsDTO;
//   const data = await partyService.removeCards(creator, req.params.id, body);
//   res.status(StatusCodes.OK).json({
//     message: `${body.cardIds.length} unused card(s) removed from this party`,
//     data,
//     success: true,
//   });
// }

// export async function settlePartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = (req.body || {}) as SettlePartyDTO;
//   const data = await partyService.settleParty(creator, req.params.id, {
//     excessAction: body.excessAction,
//     extraLabel: body.extraLabel,
//   });
//   res.status(StatusCodes.OK).json({
//     message: "Party settled - the bill is now locked",
//     data,
//     success: true,
//   });
// }

// export async function setLostCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.setLostCards(
//     creator,
//     req.params.id,
//     req.body as SetLostCardsDTO,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Cards tally saved",
//     data,
//     success: true,
//   });
// }

// export async function addPartyChargeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.addCharge(
//     creator,
//     req.params.id,
//     req.body as AddPartyChargeDTO,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Charge added",
//     data,
//     success: true,
//   });
// }

// export async function removePartyChargeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.removeCharge(
//     creator,
//     req.params.id,
//     req.params.chargeId,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Charge removed",
//     data,
//     success: true,
//   });
// }

// export async function waivePartyChargeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.waiveCharge(
//     creator,
//     req.params.id,
//     req.params.chargeId,
//     req.body as WaivePartyChargeDTO,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Waive saved",
//     data,
//     success: true,
//   });
// }

// export async function previewPurgePartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyPurgeService.preview(creator, req.params.id);
//   res.status(StatusCodes.OK).json({ data, success: true });
// }

// export async function purgePartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyPurgeService.purge(
//     creator,
//     req.params.id,
//     req.body as PurgePartyDTO,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Test party removed from sales, EOD and the cash drawer",
//     data,
//     success: true,
//   });
// }

// // src/controllers/party.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import partyService from "../services/party.service";
// import partyPurgeService from "../services/partyPurge.service";
// import {
//   CreatePartyDTO,
//   ListPartiesDTO,
//   VoidPartyDTO,
//   AddCardsToPartyDTO,
//   SetPartyPricingDTO,
//   RemovePartyCardsDTO,
//   PurgePartyDTO,
// } from "../dto/party.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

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

// export async function createPartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const party = await partyService.createParty(
//     creator,
//     req.body as CreatePartyDTO,
//   );
//   res.status(StatusCodes.CREATED).json({
//     message: `Party created - ${party.cardCount} card(s) issued`,
//     data: party,
//     success: true,
//   });
// }

// export async function getPartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const party = await partyService.getParty(creator, req.params.id);
//   res.status(StatusCodes.OK).json({ data: party, success: true });
// }

// export async function listPartiesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await partyService.listParties(
//     creator,
//     req.query as unknown as ListPartiesDTO,
//   );
//   res.status(StatusCodes.OK).json({ data: result, success: true });
// }

// export async function addCardsToPartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = req.body as AddCardsToPartyDTO;
//   const party = await partyService.addCardsToParty(
//     creator,
//     req.params.id,
//     body,
//   );
//   res.status(StatusCodes.OK).json({
//     message: `${body.cards.length} more card(s) added to this party - now ${party.cardCount} total`,
//     data: party,
//     success: true,
//   });
// }

// export async function voidPartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await partyService.voidParty(
//     creator,
//     req.params.id,
//     (req.body as VoidPartyDTO).reason,
//   );
//   res.status(StatusCodes.OK).json({
//     message: result.bookingCancelled
//       ? `Party voided - its auto-created booking was cancelled too${
//           result.moneyReversed > 0
//             ? ` (₹${result.moneyReversed} collected on it was reversed in the cash drawer and EOD - hand back any physical cash separately)`
//             : ""
//         }`
//       : "Party voided",
//     data: result,
//     success: true,
//   });
// }

// export async function decommissionAllPartyCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await partyService.decommissionAllCards(
//     creator,
//     req.params.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message:
//       result.failed.length > 0
//         ? `${result.decommissioned} card(s) decommissioned, ${result.failed.length} failed - see details`
//         : result.decommissioned > 0
//           ? `${result.decommissioned} card(s) decommissioned`
//           : "No cards left to decommission for this party",
//     data: result,
//     success: true,
//   });
// }

// // ---------------------------------------------------------------------
// // NEW - open bill: view / change / settle, and super-admin test removal
// // ---------------------------------------------------------------------

// export async function getPartyBillHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.getBill(creator, req.params.id);
//   res.status(StatusCodes.OK).json({ data, success: true });
// }

// export async function setPartyPricingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.setPricing(
//     creator,
//     req.params.id,
//     req.body as SetPartyPricingDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Party bill updated", data, success: true });
// }

// export async function removePartyCardsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = req.body as RemovePartyCardsDTO;
//   const data = await partyService.removeCards(creator, req.params.id, body);
//   res.status(StatusCodes.OK).json({
//     message: `${body.cardIds.length} unused card(s) removed from this party`,
//     data,
//     success: true,
//   });
// }

// export async function settlePartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyService.settleParty(creator, req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Party settled - the bill is now locked",
//     data,
//     success: true,
//   });
// }

// export async function previewPurgePartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyPurgeService.preview(creator, req.params.id);
//   res.status(StatusCodes.OK).json({ data, success: true });
// }

// export async function purgePartyHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const data = await partyPurgeService.purge(
//     creator,
//     req.params.id,
//     req.body as PurgePartyDTO,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Test party removed from sales, EOD and the cash drawer",
//     data,
//     success: true,
//   });
// }

// src/controllers/party.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import partyService from "../services/party.service";
import partyPurgeService from "../services/partyPurge.service";
import {
  CreatePartyDTO,
  ListPartiesDTO,
  VoidPartyDTO,
  AddCardsToPartyDTO,
  ExtendPartyDTO,
  SetPartyPricingDTO,
  RemovePartyCardsDTO,
  PurgePartyDTO,
  SettlePartyDTO,
  SetLostCardsDTO,
  AddPartyChargeDTO,
  WaivePartyChargeDTO,
} from "../dto/party.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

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

export async function createPartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const party = await partyService.createParty(
    creator,
    req.body as CreatePartyDTO,
  );
  res.status(StatusCodes.CREATED).json({
    message: `Party created - ${party.cardCount} card(s) issued`,
    data: party,
    success: true,
  });
}

export async function getPartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const party = await partyService.getParty(creator, req.params.id);
  res.status(StatusCodes.OK).json({ data: party, success: true });
}

export async function listPartiesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await partyService.listParties(
    creator,
    req.query as unknown as ListPartiesDTO,
  );
  res.status(StatusCodes.OK).json({ data: result, success: true });
}

export async function addCardsToPartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const body = req.body as AddCardsToPartyDTO;
  const party = await partyService.addCardsToParty(
    creator,
    req.params.id,
    body,
  );
  res.status(StatusCodes.OK).json({
    message: `${body.cards.length} more card(s) added to this party - now ${party.cardCount} total`,
    data: party,
    success: true,
  });
}

export async function extendPartyCardsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const body = req.body as ExtendPartyDTO;
  const party = await partyService.extendPartyCards(
    creator,
    req.params.id,
    body,
  );
  res.status(StatusCodes.OK).json({
    message: `Cards extended by ${body.minutes} minutes`,
    data: party,
    success: true,
  });
}

export async function voidPartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await partyService.voidParty(
    creator,
    req.params.id,
    (req.body as VoidPartyDTO).reason,
    (req.body as VoidPartyDTO).advanceAction,
  );
  res.status(StatusCodes.OK).json({
    message: result.bookingCancelled
      ? `Party voided - its auto-created booking was cancelled too${
          result.moneyReversed > 0
            ? ` (₹${result.moneyReversed} collected on it was reversed in the cash drawer and EOD - hand back any physical cash separately)`
            : ""
        }`
      : "Party voided",
    data: result,
    success: true,
  });
}

export async function decommissionAllPartyCardsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await partyService.decommissionAllCards(
    creator,
    req.params.id,
  );
  res.status(StatusCodes.OK).json({
    message:
      result.failed.length > 0
        ? `${result.decommissioned} card(s) decommissioned, ${result.failed.length} failed - see details`
        : result.decommissioned > 0
          ? `${result.decommissioned} card(s) decommissioned`
          : "No cards left to decommission for this party",
    data: result,
    success: true,
  });
}

// ---------------------------------------------------------------------
// NEW - open bill: view / change / settle, and super-admin test removal
// ---------------------------------------------------------------------

export async function getPartyBillHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await partyService.getBill(creator, req.params.id);
  res.status(StatusCodes.OK).json({ data, success: true });
}

// NEW - writes the audit-trail entry for a printed bill / test print.
export async function logPartyBillPrintHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const body = (req.body ?? {}) as Record<string, any>;
  const data = await partyService.logBillPrint(creator, req.params.id, {
    mode: body.mode,
    maskedCards: body.maskedCards,
    detail: body.detail,
    combinedWith: body.combinedWith,
  });
  res.status(StatusCodes.OK).json({ data, success: true });
}

export async function setPartyPricingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await partyService.setPricing(
    creator,
    req.params.id,
    req.body as SetPartyPricingDTO,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Party bill updated", data, success: true });
}

export async function removePartyCardsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const body = req.body as RemovePartyCardsDTO;
  const data = await partyService.removeCards(creator, req.params.id, body);
  res.status(StatusCodes.OK).json({
    message: `${body.cardIds.length} unused card(s) removed from this party`,
    data,
    success: true,
  });
}

export async function settlePartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const body = (req.body || {}) as SettlePartyDTO;
  const data = await partyService.settleParty(creator, req.params.id, {
    excessAction: body.excessAction,
    extraLabel: body.extraLabel,
  });
  res.status(StatusCodes.OK).json({
    message: "Party settled - the bill is now locked",
    data,
    success: true,
  });
}

export async function setLostCardsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await partyService.setLostCards(
    creator,
    req.params.id,
    req.body as SetLostCardsDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Cards tally saved",
    data,
    success: true,
  });
}

export async function addPartyChargeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await partyService.addCharge(
    creator,
    req.params.id,
    req.body as AddPartyChargeDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Charge added",
    data,
    success: true,
  });
}

export async function removePartyChargeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await partyService.removeCharge(
    creator,
    req.params.id,
    req.params.chargeId,
  );
  res.status(StatusCodes.OK).json({
    message: "Charge removed",
    data,
    success: true,
  });
}

export async function waivePartyChargeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await partyService.waiveCharge(
    creator,
    req.params.id,
    req.params.chargeId,
    req.body as WaivePartyChargeDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Waive saved",
    data,
    success: true,
  });
}

export async function previewPurgePartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await partyPurgeService.preview(creator, req.params.id);
  res.status(StatusCodes.OK).json({ data, success: true });
}

export async function purgePartyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await partyPurgeService.purge(
    creator,
    req.params.id,
    req.body as PurgePartyDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Test party removed from sales, EOD and the cash drawer",
    data,
    success: true,
  });
}
