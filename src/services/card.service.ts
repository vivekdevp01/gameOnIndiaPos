// // // // export default new CardService();
// // // import { Transaction, Op } from "sequelize";
// // // import { v4 as uuidv4 } from "uuid";
// // // import cardRepository from "../repositories/card.repository";
// // // import customerRepository from "../repositories/customer.repository";
// // // import cardResetLogRepository from "../repositories/cardResetLog.repository";
// // // import cardReissueRepository from "../repositories/cardReissue.repository";
// // // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // import packageRepository from "../repositories/package.repository";
// // // // NEW (Phase A)
// // // import couponService from "./coupon.service";
// // // import couponRedemptionRepository from "../repositories/couponRedemption.repository";
// // // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // // // NEW (Card Categories, final phase) - every place a physical card
// // // // actually leaves or returns to the pool (issueCard, registerCustomer-
// // // // WithCard, migrateLegacyCustomer, reissueCard crediting out; resetCard,
// // // // recycleLostCard, mergeCards crediting back in) now goes through this
// // // // instead of reserveCardStockWithinTransaction's old generic
// // // // inventory_items.is_card_stock pool - see that method's own comment
// // // // below for why it's kept but no longer called.
// // // import cardCategoryService from "./cardCategory.service";
// // // import Tenant from "../db/models/tenant";
// // // import {
// // //   IssueCardDTO,
// // //   RegisterCustomerWithCardDTO,
// // //   ReissueCardDTO,
// // //   MergeCardsDTO,
// // // } from "../dto/card.dto";
// // // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // // import {
// // //   IssueGameCardDTO,
// // //   UpdateGameCardEntitlementsDTO,
// // //   ResetPartyCardDTO,
// // // } from "../dto/card.dto";
// // // // import { MigrateLegacyCustomerDTO } from "../dto/migrateCustomer.dto";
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
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Card from "../db/models/card";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import InventoryItem from "../db/models/inventoryItem";
// // // import Customer from "../db/models/customer";
// // // import Location from "../db/models/location";
// // // import vipService from "./vip.service";
// // // import CardResetLog from "../db/models/cardResetingLog";
// // // import CardReissue from "../db/models/cardReissue";
// // // import User from "../db/models/user";
// // // import sequelize from "../db/models/sequelize";
// // // import CardGameEntitlement from "../db/models/cardEntitlement";
// // // import Device from "../db/models/device";
// // // import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// // // import CustomerPackage from "../db/models/customerPackage";
// // // import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// // // import logger from "../config/logger.config";
// // // import { istTodayISO, istStart, istEnd } from "../utils/date.util";
// // // import cardRefundService from "./cardRefund.service";
// // // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // // import legacyMigrationService, {
// // //   PreparedMigration,
// // // } from "./legacyMigration.service";
// // // import {
// // //   LegacyManualDTO,
// // //   LegacyAdditionalDTO,
// // // } from "../dto/legacyMigration.dto";

// // // const locationRepository = new LocationRepository();
// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // class CardService {
// // //   private static readonly CREDIT_TYPES = new Set([
// // //     "recharge",
// // //     "refund",
// // //     "adjustment",
// // //     "ticket_credit",
// // //     // NEW - a legacy migration / card merge CREDITS the card, so reversing
// // //     // it must DEDUCT. Without these two the reversal added the amount again.
// // //     "migration_credit",
// // //     "merge_credit",
// // //   ]);

// // //   async lookupByRfid(tenantId: string, rfidUid: string) {
// // //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// // //     if (!card) {
// // //       throw new NotFoundError("No card registered for this RFID yet");
// // //     }
// // //     return this.enrichWithCustomerAndLocation(tenantId, card);
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW - "Find a customer" (F2 / TapLookupModal) was tap-only: the
// // //   // only way in was the RFID of the card physically in hand. That's
// // //   // fine for a recharge, but makes no sense for the one case where a
// // //   // customer genuinely CAN'T tap - a LOST card, which is exactly when
// // //   // a reissue is needed. This is the search path behind that: name,
// // //   // phone, or a partial RFID, same shape as lookupByRfid's single
// // //   // result (toSummary + customerName/customerPhone/isVip/
// // //   // locationId/locationName), just returned as a short LIST so the
// // //   // frontend can show every matching card as its own row - which also
// // //   // naturally covers "this customer has 4 cards, which one?" without
// // //   // any extra logic: each card is its own row, so the cashier picks
// // //   // the right one directly rather than being asked to disambiguate
// // //   // first.
// // //   //
// // //   // Deliberately prefix-matched (LIKE 'query%'), not substring
// // //   // (LIKE '%query%'): customers' own /customers/search endpoint uses
// // //   // a leading wildcard, which can't use an index at all - a full
// // //   // table scan on every keystroke. This is meant to be hit live,
// // //   // search-as-you-type, from the POS till, so it's built to actually
// // //   // use the composite (tenant_id, name) / (tenant_id, phone) indexes
// // //   // already on the customers table (see the create-customers
// // //   // migration) - a plain prefix match is also just how a cashier
// // //   // naturally searches anyway (first few letters of a name, first
// // //   // few digits of a phone number).
// // //   // CHANGED (multi-branch) - this is the cashier's F2 "find a
// // //   // customer/card" POS search, not an admin report, so it is now
// // //   // tenant-wide for every role: a card issued at any branch can be
// // //   // found and served from any other branch. locationId/locationName
// // //   // are still returned below so the frontend can show "Home: <branch>"
// // //   // on a cross-branch result - this is a display concern, not an
// // //   // access restriction.
// // //   async searchCardsForPos(creator: CreatorContext, rawQuery: string) {
// // //     const q = (rawQuery ?? "").trim();
// // //     if (q.length < 2) return [];

// // //     const cardWhere: any = {
// // //       tenantId: creator.tenantId,
// // //       cardType: "customer",
// // //     };
// // //     cardWhere[Op.or as any] = [
// // //       { rfidUid: { [Op.like]: `${q}%` } },
// // //       { "$Customer.name$": { [Op.like]: `${q}%` } },
// // //       { "$Customer.phone$": { [Op.like]: `${q}%` } },
// // //     ];

// // //     const cards = await Card.findAll({
// // //       where: cardWhere,
// // //       include: [
// // //         { model: Customer, required: false },
// // //         { model: Location, required: false },
// // //       ],
// // //       order: [["lastPunchAt", "DESC"]],
// // //       limit: 8,
// // //       subQuery: false,
// // //     });

// // //     return cards.map((card: any) => ({
// // //       ...this.toSummary(card),
// // //       customerName: card.Customer?.name ?? null,
// // //       customerPhone: card.Customer?.phone ?? null,
// // //       isVip: card.Customer?.isVip ?? false,
// // //       locationId: card.issuedLocationId,
// // //       locationName: card.Location?.name ?? null,
// // //     }));
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW - Card Merge. One customer ends up with several cards over
// // //   // time (a reissue that didn't clean up the old one, a duplicate
// // //   // registration, a legacy migration alongside a newer card) and the
// // //   // business wants them combined into ONE card: every balance
// // //   // (main/bonus/tickets/play-time) added onto a single surviving
// // //   // card, and every other card reset so it disappears from the app
// // //   // as an active card - same "detach + zero + unassigned" meaning
// // //   // resetCard() above already uses, just applied to several cards at
// // //   // once and WITHOUT resetCard's "customer relocated" side effect of
// // //   // soft-deleting the customer record (the customer isn't going
// // //   // anywhere here - only their duplicate cards are).
// // //   //
// // //   // Deliberately its own method rather than looping resetCard() +
// // //   // rechargeCard(): it needs all source cards locked and zeroed AND
// // //   // the target credited as ONE atomic transaction (a crash halfway
// // //   // through must not leave balance sitting on neither card), and it
// // //   // needs a single merge_credit WalletTransaction recording the
// // //   // combined total, not one recharge-shaped entry per source card
// // //   // (which would also wrongly count as revenue).
// // //   async mergeCards(creator: CreatorContext, data: MergeCardsDTO) {
// // //     const { targetCardId, sourceCardIds } = data;

// // //     if (sourceCardIds.includes(targetCardId)) {
// // //       throw new BadRequestError(
// // //         "The surviving card can't also be one of the cards being merged away",
// // //       );
// // //     }
// // //     // De-dupe defensively - the frontend shouldn't send the same card
// // //     // twice, but this must still behave correctly (not double-count
// // //     // a balance) if it somehow does.
// // //     const uniqueSourceIds = [...new Set(sourceCardIds)];

// // //     return sequelize.transaction(async (transaction) => {
// // //       const target = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         targetCardId,
// // //         transaction,
// // //       );
// // //       if (!target) throw new NotFoundError("Surviving card not found");
// // //       if (target.cardType !== "customer") {
// // //         throw new BadRequestError("Only customer cards can be merged");
// // //       }
// // //       if (target.status !== "active") {
// // //         throw new BadRequestError(
// // //           "The surviving card must be active to receive the merged balance",
// // //         );
// // //       }
// // //       if (!target.customerId) {
// // //         throw new BadRequestError("The surviving card has no customer on it");
// // //       }
// // //       await this.assertLocationAllowed(creator, target.issuedLocationId);

// // //       let addMain = 0;
// // //       let addBonus = 0;
// // //       let addTickets = 0;
// // //       let addTimePlay = 0;
// // //       const mergedCardIds: string[] = [];
// // //       const mergedRfids: string[] = [];

// // //       for (const sourceId of uniqueSourceIds) {
// // //         const source = await cardRepository.findByIdForUpdate(
// // //           creator.tenantId,
// // //           sourceId,
// // //           transaction,
// // //         );
// // //         if (!source) throw new NotFoundError(`Card ${sourceId} not found`);
// // //         if (source.cardType !== "customer") {
// // //           throw new BadRequestError("Only customer cards can be merged");
// // //         }
// // //         if (source.customerId !== target.customerId) {
// // //           throw new BadRequestError(
// // //             "All cards being merged away must belong to the same customer as the surviving card",
// // //           );
// // //         }
// // //         if (source.status === "unassigned") {
// // //           throw new BadRequestError(
// // //             `Card ${source.rfidUid} is already unassigned - nothing to merge`,
// // //           );
// // //         }

// // //         addMain += parseFloat(source.mainBalance);
// // //         addBonus += parseFloat(source.bonusBalance);
// // //         addTickets += source.ticketBalance;
// // //         addTimePlay += parseFloat(source.timePlayBalance);
// // //         mergedCardIds.push(source.id);
// // //         mergedRfids.push(source.rfidUid);

// // //         // Same shape resetCard() already uses to retire a card -
// // //         // detach from the customer, zero every balance, mark
// // //         // unassigned - just without resetCard's extra step of
// // //         // soft-deleting the customer record, since the customer here
// // //         // is staying, not leaving.
// // //         await source.update(
// // //           {
// // //             customerId: null,
// // //             mainBalance: "0.00",
// // //             bonusBalance: "0.00",
// // //             ticketBalance: 0,
// // //             timePlayBalance: "0.00",
// // //             status: "unassigned",
// // //             assignedAt: null,
// // //             previousCardId: null,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         // NEW (Card Categories, final phase) - this source card is now
// // //         // sitting unassigned, physically back in hand and unused (its
// // //         // balance moved to target, not spent) - exactly the same
// // //         // "returning to the pool" case resetCard/recycleLostCard credit
// // //         // back, so its own category's stock goes back up by 1 too.
// // //         await cardCategoryService.releaseStockWithinTransaction(
// // //           creator.tenantId,
// // //           source.issuedLocationId,
// // //           source.categoryId,
// // //           transaction,
// // //         );
// // //       }

// // //       const newMain = (parseFloat(target.mainBalance) + addMain).toFixed(2);
// // //       const newBonus = (parseFloat(target.bonusBalance) + addBonus).toFixed(2);
// // //       const newTickets = target.ticketBalance + addTickets;
// // //       const newTimePlay = (
// // //         parseFloat(target.timePlayBalance) + addTimePlay
// // //       ).toFixed(2);

// // //       await target.update(
// // //         {
// // //           mainBalance: newMain,
// // //           bonusBalance: newBonus,
// // //           ticketBalance: newTickets,
// // //           timePlayBalance: newTimePlay,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       // Only write the audit transaction if something actually moved -
// // //       // merging in an already-zero-balance card still retires it, but
// // //       // doesn't need an empty "credited ₹0" row cluttering the card's
// // //       // history.
// // //       if (addMain > 0 || addBonus > 0 || addTickets > 0) {
// // //         await walletTransactionRepository.createWithinTransaction(
// // //           creator.tenantId,
// // //           {
// // //             cardId: target.id,
// // //             locationId: target.issuedLocationId,
// // //             cashierId: creator.userId,
// // //             type: "merge_credit" as const,
// // //             amountMain: addMain.toFixed(2),
// // //             amountBonus: addBonus.toFixed(2),
// // //             amountTickets: addTickets,
// // //             discountPct: "0.00",
// // //             finalAmount: "0.00",
// // //             paymentMode: null,
// // //             packageId: null,
// // //             referenceId: uuidv4(),
// // //             receiptNumber: null,
// // //             balanceAfterMain: newMain,
// // //             balanceAfterBonus: newBonus,
// // //             balanceAfterTickets: newTickets,
// // //             // NOTE - WalletTransaction has no generic free-text
// // //             // "remarks" column (only reversalRemarks/
// // //             // paymentModeEditReason, both specific to those actions),
// // //             // so data.remarks isn't persisted here. If per-merge notes
// // //             // ever matter for audit, that needs its own migration -
// // //             // flagging rather than silently writing to a field that
// // //             // doesn't exist and would just be dropped.
// // //           } as any,
// // //           transaction,
// // //         );
// // //       }

// // //       return {
// // //         targetCardId: target.id,
// // //         mergedCardIds,
// // //         newBalances: {
// // //           mainBalance: newMain,
// // //           bonusBalance: newBonus,
// // //           ticketBalance: newTickets,
// // //           timePlayBalance: newTimePlay,
// // //         },
// // //       };
// // //     });
// // //   }

// // //   async issueCard(creator: CreatorContext, data: IssueCardDTO) {
// // //     await this.assertLocationAllowed(creator, data.locationId);

// // //     const customer = await customerRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.customerId,
// // //     );
// // //     if (!customer) {
// // //       throw new NotFoundError("Customer not found");
// // //     }

// // //     const rfidTaken = await cardRepository.isRfidTaken(
// // //       creator.tenantId,
// // //       data.rfidUid,
// // //     );
// // //     if (rfidTaken) {
// // //       throw new ConflictError(
// // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // //       );
// // //     }

// // //     const result = await sequelize.transaction(async (transaction) => {
// // //       // NEW (Card Categories, final phase) - this is still a REAL
// // //       // physical card leaving the pool (an extra/replacement card for
// // //       // an existing customer), so it draws from card_category_stock
// // //       // exactly like registerCustomerWithCard/migrateLegacyCustomer do
// // //       // below. No packageId on this DTO, so resolution is explicit pick
// // //       // -> single-active-category auto-pick -> amount-range match.
// // //       const stock = await cardCategoryService.resolveAndReserveStock(
// // //         creator.tenantId,
// // //         data.locationId,
// // //         transaction,
// // //         {
// // //           explicitCategoryId: await this.resolveExplicitCategoryId(
// // //             creator.tenantId,
// // //             data.locationId,
// // //             data.categoryId,
// // //           ),
// // //           amount: data.initialMainAmount ?? null,
// // //         },
// // //       );

// // //       const created = await cardRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           customerId: data.customerId,
// // //           issuedLocationId: data.locationId,
// // //           rfidUid: data.rfidUid,
// // //           categoryId: stock.categoryId, // NEW
// // //           expireDate: data.expireDate ?? this.defaultExpireDate(),
// // //           mainBalance: String(data.initialMainAmount ?? 0),
// // //           bonusBalance: String(data.initialBonusAmount ?? 0),
// // //           status: "active",
// // //           assignedAt: new Date(),
// // //           legacyGuid: null,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       await this.evaluateVipStatusWithinTransaction(
// // //         creator.tenantId,
// // //         data.customerId,
// // //         data.locationId,
// // //         data.initialMainAmount ?? 0,
// // //         transaction,
// // //       );

// // //       return { card: created, stock };
// // //     });

// // //     return {
// // //       ...this.toSummary(result.card),
// // //       // NEW - lets the frontend show "Bronze issued instead of Gold"
// // //       // when the requested/auto-picked category was out of stock and a
// // //       // configured fallback covered it instead.
// // //       categorySubstituted: result.stock.substituted,
// // //       requestedCategoryId: result.stock.requestedCategoryId,
// // //     };
// // //   }

// // //   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
// // //     await this.assertLocationAllowed(creator, data.locationId);

// // //     const tenant = await Tenant.findByPk(creator.tenantId);
// // //     const tenantMinimum = tenant ? parseFloat(tenant.cardReissueFee) : 50;
// // //     const feeAmount = data.feeAmount ?? tenantMinimum;

// // //     if (feeAmount > 0 && feeAmount < tenantMinimum) {
// // //       throw new BadRequestError(
// // //         `Reissue fee cannot be less than ₹${tenantMinimum} - waive it entirely (₹0) or charge at least the minimum.`,
// // //       );
// // //     }
// // //     if (feeAmount > 0 && !data.paymentMode && !data.splits) {
// // //       throw new BadRequestError(
// // //         "paymentMode or splits is required when a reissue fee is being collected",
// // //       );
// // //     }
// // //     if (data.splits) {
// // //       const splitTotal = Number(
// // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // //       );
// // //       if (splitTotal !== feeAmount) {
// // //         throw new BadRequestError(
// // //           `Split amounts total ${splitTotal}, but ${feeAmount} is the reissue fee - they must match exactly`,
// // //         );
// // //       }
// // //     }

// // //     const result = await sequelize.transaction(async (transaction) => {
// // //       const oldCard = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         data.oldCardId,
// // //         transaction,
// // //       );
// // //       if (!oldCard) {
// // //         throw new NotFoundError("Card not found");
// // //       }
// // //       if (oldCard.status === "lost") {
// // //         throw new BadRequestError("This card has already been reported lost");
// // //       }
// // //       if (!oldCard.customerId) {
// // //         throw new BadRequestError("This card has no customer to reissue for");
// // //       }

// // //       const carryOverMain = oldCard.mainBalance;
// // //       const carryOverBonus = oldCard.bonusBalance;
// // //       const carryOverTickets = oldCard.ticketBalance;
// // //       const carryOverTimePlay = oldCard.timePlayBalance;

// // //       // NEW (Card Categories, final phase) - a reissue hands out a
// // //       // brand-new physical card too, so it draws from
// // //       // card_category_stock exactly like a fresh issue does. UNLIKE a
// // //       // fresh issue, the category itself is never re-resolved from an
// // //       // amount here - a card's category is fixed once at creation and
// // //       // a reissue is the SAME card continuing under new plastic, not a
// // //       // new sale (see cardCategory.service.ts's own comment on this).
// // //       // So the old card's categoryId is carried over as an explicit
// // //       // pick; resolveAndReserveStock still walks its fallbackPriority
// // //       // if that exact category is out of stock. A pre-migration card
// // //       // with no categoryId at all has nothing to carry over and isn't
// // //       // forced into one now - newCategoryId just stays null and no
// // //       // stock is touched, same as releaseStockWithinTransaction's own
// // //       // null-categoryId no-op.
// // //       //
// // //       // CHANGED (multi-branch / Card Categories) - data.categoryId
// // //       // lets the cashier manually override this after a
// // //       // CardStockExhaustedError (the old card's category AND every
// // //       // configured fallback are at 0 stock at THIS branch - stock is
// // //       // per-location, so a reissue at a different branch than usual,
// // //       // or simply before that branch has been stocked, hits this
// // //       // easily). Previously there was no way to pick a different
// // //       // category here at all - reissue was simply stuck until that
// // //       // exact category got restocked, even when other categories had
// // //       // plenty of stock sitting right there.
// // //       // FIXED (multi-branch Card Categories) - oldCard.categoryId was
// // //       // assigned at wherever the card was LAST issued, which may not be
// // //       // THIS branch (data.locationId). Categories are per-location now,
// // //       // so that id's stock (and its whole fallback chain) may only
// // //       // exist at the card's old branch - resolving it through the
// // //       // current branch here, via name match, is what actually lets a
// // //       // same-named category with real local stock be found instead of
// // //       // a guaranteed CardStockExhaustedError. See
// // //       // resolveCrossBranchCategoryId's own comment for the full story.
// // //       // A cashier's manual override (data.categoryId, from the
// // //       // shortage picker) is always already correct for THIS branch and
// // //       // is never passed through this translation. If there's no
// // //       // same-named equivalent at this branch either, this falls back to
// // //       // resolveExplicitCategoryId's own single-active-category auto-pick
// // //       // (the common case for a store that hasn't split into Bronze/
// // //       // Silver/Gold etc. yet) before finally giving up on tracking a
// // //       // category at all - same graceful no-op resetCard/releaseStock
// // //       // already treat a null categoryId as.
// // //       const pickedCategoryId =
// // //         data.categoryId ??
// // //         (await cardCategoryService.resolveCrossBranchCategoryId(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           oldCard.categoryId,
// // //         )) ??
// // //         (await this.resolveExplicitCategoryId(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           null,
// // //         ));
// // //       let newCardCategoryId: string | null = pickedCategoryId;
// // //       let categorySubstituted = false;
// // //       const requestedCategoryId: string | null = pickedCategoryId;
// // //       if (pickedCategoryId) {
// // //         const stock = await cardCategoryService.resolveAndReserveStock(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           transaction,
// // //           { explicitCategoryId: pickedCategoryId },
// // //         );
// // //         newCardCategoryId = stock.categoryId;
// // //         categorySubstituted = stock.substituted;
// // //       }

// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         oldCard.id,
// // //         {
// // //           status: "lost",
// // //           mainBalance: "0.00",
// // //           bonusBalance: "0.00",
// // //           ticketBalance: 0,
// // //           timePlayBalance: "0.00",
// // //           assignedAt: null,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       const existingAtRfid = await cardRepository.findByRfidForTenant(
// // //         creator.tenantId,
// // //         data.newRfidUid,
// // //       );

// // //       let newCard: Card;

// // //       if (existingAtRfid && existingAtRfid.status !== "unassigned") {
// // //         throw new ConflictError(
// // //           `RFID "${data.newRfidUid}" is already registered to a card`,
// // //         );
// // //       } else if (existingAtRfid) {
// // //         await cardRepository.updateForTenant(
// // //           creator.tenantId,
// // //           existingAtRfid.id,
// // //           {
// // //             customerId: oldCard.customerId,
// // //             issuedLocationId: data.locationId,
// // //             mainBalance: carryOverMain,
// // //             bonusBalance: carryOverBonus,
// // //             ticketBalance: carryOverTickets,
// // //             timePlayBalance: carryOverTimePlay,
// // //             expireDate: oldCard.expireDate,
// // //             categoryId: newCardCategoryId, // NEW
// // //             status: "active",
// // //             assignedAt: new Date(),
// // //             previousCardId: oldCard.id,
// // //           } as any,
// // //           { transaction },
// // //         );
// // //         newCard = (await cardRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           existingAtRfid.id,
// // //           { transaction },
// // //         )) as Card;
// // //       } else {
// // //         newCard = await cardRepository.createForTenant(
// // //           creator.tenantId,
// // //           {
// // //             customerId: oldCard.customerId,
// // //             issuedLocationId: data.locationId,
// // //             rfidUid: data.newRfidUid,
// // //             mainBalance: carryOverMain,
// // //             bonusBalance: carryOverBonus,
// // //             ticketBalance: carryOverTickets,
// // //             timePlayBalance: carryOverTimePlay,
// // //             expireDate: oldCard.expireDate,
// // //             categoryId: newCardCategoryId, // NEW
// // //             status: "active",
// // //             assignedAt: new Date(),
// // //             previousCardId: oldCard.id,
// // //             legacyGuid: null,
// // //           } as any,
// // //           { transaction },
// // //         );
// // //       }

// // //       let feeTransactionId: string | null = null;
// // //       let receiptNumber: string | null = null;
// // //       if (feeAmount > 0) {
// // //         receiptNumber =
// // //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //             creator.tenantId,
// // //             data.locationId,
// // //             transaction,
// // //           );

// // //         const tx = await walletTransactionRepository.createWithinTransaction(
// // //           creator.tenantId,
// // //           {
// // //             cardId: newCard.id,
// // //             locationId: data.locationId,
// // //             cashierId: creator.userId,
// // //             type: "reissue_fee",
// // //             amountMain: "0.00",
// // //             amountBonus: "0.00",
// // //             amountTickets: 0,
// // //             discountPct: "0.00",
// // //             finalAmount: feeAmount.toFixed(2),
// // //             paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
// // //             packageId: null,
// // //             referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
// // //             receiptNumber,
// // //             balanceAfterMain: newCard.mainBalance,
// // //             balanceAfterBonus: newCard.bonusBalance,
// // //             balanceAfterTickets: newCard.ticketBalance,
// // //           },
// // //           transaction,
// // //         );
// // //         feeTransactionId = tx.id;

// // //         if (data.splits) {
// // //           await paymentSplitRepository.createManyWithinTransaction(
// // //             creator.tenantId,
// // //             tx.id,
// // //             data.splits,
// // //             transaction,
// // //           );
// // //         }
// // //       }

// // //       // NEW - the customer now belongs to the branch that reissued their
// // //       // card. customers.location_id is the customer's "home branch": it is
// // //       // what the customer app builds its package list, announcements and
// // //       // promo slides from, and what the customer list's branch filter and
// // //       // branch reports group by. It used to stay on the ORIGINAL branch
// // //       // forever, so a customer reissued at another branch had a card
// // //       // living at branch B while the app kept showing (and trying to sell)
// // //       // branch A's packages - and online sales were split across two
// // //       // branches for one customer. Done inside this same transaction, so
// // //       // the card swap and the branch move succeed or fail together. Past
// // //       // transactions keep the branch they were made at - only the
// // //       // customer's own "home" moves.
// // //       await Customer.update(
// // //         { locationId: data.locationId },
// // //         {
// // //           where: { id: oldCard.customerId, tenantId: creator.tenantId },
// // //           transaction,
// // //         },
// // //       );

// // //       await cardReissueRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           oldCardId: oldCard.id,
// // //           newCardId: newCard.id,
// // //           customerId: oldCard.customerId,
// // //           locationId: data.locationId,
// // //           reissuedBy: creator.userId,
// // //           reason: data.reason,
// // //           remarks: data.remarks ?? null,
// // //           feeTransactionId,
// // //           mainBalanceCarried: carryOverMain,
// // //           bonusBalanceCarried: carryOverBonus,
// // //           ticketBalanceCarried: carryOverTickets,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       return {
// // //         newCard,
// // //         receiptNumber,
// // //         categorySubstituted,
// // //         requestedCategoryId,
// // //       };
// // //     });

// // //     const enriched = await this.enrichWithCustomerAndLocation(
// // //       creator.tenantId,
// // //       result.newCard,
// // //     );
// // //     return {
// // //       ...enriched,
// // //       receiptNumber: result.receiptNumber,
// // //       // NEW - same "Bronze issued instead of Gold" banner support as
// // //       // issueCard/registerCustomerWithCard.
// // //       categorySubstituted: result.categorySubstituted,
// // //       requestedCategoryId: result.requestedCategoryId,
// // //       feeCharged: feeAmount,
// // //     };
// // //   }

// // //   async recharge(
// // //     creator: CreatorContext,
// // //     cardId: string,
// // //     data: RechargeCardDTO,
// // //   ) {
// // //     await this.assertLocationAllowed(creator, data.locationId);

// // //     const referenceId = data.referenceId ?? uuidv4();
// // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // //       creator.tenantId,
// // //       referenceId,
// // //     );
// // //     if (alreadyProcessed) {
// // //       throw new ConflictError(
// // //         `Transaction "${referenceId}" was already processed - not applying it twice`,
// // //       );
// // //     }

// // //     if (data.packageId) {
// // //       const pkg = await packageRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         data.packageId,
// // //       );
// // //       if (!pkg) {
// // //         throw new BadRequestError(
// // //           `Package ${data.packageId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const amountMain = data.amountMain;
// // //     const amountBonus = data.amountBonus ?? 0;

// // //     // FIXED (Phase A) - discountPct used to come straight from the
// // //     // client (data.discountPct), with no server-side check at all.
// // //     // The only sanctioned discount now comes from a real coupon,
// // //     // looked up and validated by the server itself, genuinely inside
// // //     // this transaction (see below) so it's atomic with the sale and
// // //     // race-free against another sale using the same coupon at the
// // //     // same moment.

// // //     const result = await sequelize.transaction(async (transaction) => {
// // //       const card = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         cardId,
// // //         transaction,
// // //       );
// // //       if (!card) {
// // //         throw new NotFoundError("Card not found");
// // //       }
// // //       if (card.status !== "active") {
// // //         throw new BadRequestError(`Card is ${card.status}, cannot recharge`);
// // //       }

// // //       // NEW (Phase A) - server-computed discount. couponCode is
// // //       // genuinely optional; most recharges have none, and the whole
// // //       // block is skipped when it's absent (couponId stays null,
// // //       // discountAmount stays 0 - a plain, undiscounted sale, exactly
// // //       // as before).
// // //       let couponId: string | null = null;
// // //       let discountAmount = 0;
// // //       if (data.couponCode) {
// // //         if (!card.customerId) {
// // //           throw new BadRequestError(
// // //             "A coupon can only be applied to a card linked to a customer",
// // //           );
// // //         }
// // //         const applied = await couponService.applyCouponWithinTransaction(
// // //           creator.tenantId,
// // //           {
// // //             code: data.couponCode,
// // //             customerId: card.customerId,
// // //             amount: amountMain,
// // //             appliesTo: "recharge",
// // //             // NEW (branch-scope) - lets the service reject a coupon
// // //             // that's scoped to a different branch than this sale.
// // //             locationId: data.locationId,
// // //           },
// // //           transaction,
// // //         );
// // //         couponId = applied.couponId;
// // //         discountAmount = applied.discountAmount;
// // //       }
// // //       const finalAmount = Number((amountMain - discountAmount).toFixed(2));
// // //       // Backward-compat only - discountPct itself is no longer the
// // //       // source of truth (couponId/discountAmount on the row are), but
// // //       // existing code that still reads discountPct (older reports,
// // //       // for instance) keeps seeing a sensible equivalent percentage
// // //       // instead of a silent 0.
// // //       const discountPct =
// // //         amountMain > 0
// // //           ? Number(((discountAmount / amountMain) * 100).toFixed(2))
// // //           : 0;

// // //       // FIXED (Phase A) - this check now runs AFTER the discount is
// // //       // known, against finalAmount (what's actually owed post-
// // //       // discount) - not before it, against the undiscounted amount.
// // //       // A coupon + split payment genuinely couldn't both be used
// // //       // together before this: the split had to add up to the full
// // //       // amountMain, which was never correct once a discount applied.
// // //       if (data.splits) {
// // //         const splitTotal = Number(
// // //           data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // //         );
// // //         if (splitTotal !== finalAmount) {
// // //           throw new BadRequestError(
// // //             `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// // //           );
// // //         }
// // //       }

// // //       const newMainBalance = Number(
// // //         (parseFloat(card.mainBalance) + amountMain).toFixed(2),
// // //       );
// // //       const newBonusBalance = Number(
// // //         (parseFloat(card.bonusBalance) + amountBonus).toFixed(2),
// // //       );

// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         cardId,
// // //         {
// // //           mainBalance: newMainBalance.toFixed(2),
// // //           bonusBalance: newBonusBalance.toFixed(2),
// // //           lastPunchAt: new Date(),
// // //           expireDate: this.defaultExpireDate(),
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       const receiptNumber =
// // //         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           transaction,
// // //         );

// // //       const tx = await walletTransactionRepository.createWithinTransaction(
// // //         creator.tenantId,
// // //         {
// // //           cardId,
// // //           locationId: data.locationId,
// // //           cashierId: creator.userId,
// // //           type: "recharge",
// // //           amountMain: amountMain.toFixed(2),
// // //           amountBonus: amountBonus.toFixed(2),
// // //           amountTickets: 0,
// // //           discountPct: discountPct.toFixed(2),
// // //           couponId,
// // //           discountAmount: couponId ? discountAmount.toFixed(2) : null,
// // //           finalAmount: finalAmount.toFixed(2),
// // //           paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // //           packageId: data.packageId ?? null,
// // //           referenceId,
// // //           receiptNumber,
// // //           balanceAfterMain: newMainBalance.toFixed(2),
// // //           balanceAfterBonus: newBonusBalance.toFixed(2),
// // //           balanceAfterTickets: card.ticketBalance,
// // //         },
// // //         transaction,
// // //       );

// // //       // NEW (Phase A) - the redemption row, now linked to the exact
// // //       // sale it belongs to via walletTransactionId - no more guessing
// // //       // this link later from timestamps.
// // //       if (couponId) {
// // //         await couponRedemptionRepository.createForTenant(
// // //           creator.tenantId,
// // //           {
// // //             couponId,
// // //             customerId: card.customerId!,
// // //             cardId,
// // //             referenceId: `coupon-${couponId}-${card.customerId}-${Date.now()}`,
// // //             walletTransactionId: tx.id,
// // //           } as any,
// // //           { transaction },
// // //         );
// // //       }

// // //       if (data.splits) {
// // //         await paymentSplitRepository.createManyWithinTransaction(
// // //           creator.tenantId,
// // //           tx.id,
// // //           data.splits,
// // //           transaction,
// // //         );
// // //       }

// // //       if (card.customerId) {
// // //         await this.evaluateVipStatusWithinTransaction(
// // //           creator.tenantId,
// // //           card.customerId,
// // //           data.locationId,
// // //           amountMain,
// // //           transaction,
// // //         );
// // //       }

// // //       return { card, tx, receiptNumber };
// // //     });

// // //     return {
// // //       transactionId: result.tx.id,
// // //       finalAmount: result.tx.finalAmount,
// // //       newMainBalance: result.tx.balanceAfterMain,
// // //       newBonusBalance: result.tx.balanceAfterBonus,
// // //       receiptNumber: result.receiptNumber,
// // //     };
// // //   }

// // //   // FIXED - the actual bug. A seenCardIds guard now stops the walk
// // //   // the instant it would revisit a card already in the chain. The
// // //   // old 20-hop cap only limited how FAR a cycle could run before
// // //   // giving up - it didn't stop a cycle from happening, so a card
// // //   // whose previousCardId chain looped back on itself (or any data
// // //   // state where the same card got visited twice) had its
// // //   // transactions fetched and flattened into the results more than
// // //   // once. That's what produced many different transaction ids each
// // //   // appearing duplicated in Wallet Activity. A final dedupe by
// // //   // transaction id is also added as a defensive backstop, so the
// // //   // frontend can never receive the same transaction row twice
// // //   // regardless of what produced a duplicate.
// // //   // async getTransactionHistory(tenantId: string, cardId: string) {
// // //   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
// // //   //   const seenCardIds = new Set<string>();
// // //   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// // //   //   if (!current) {
// // //   //     throw new NotFoundError("Card not found");
// // //   //   }

// // //   //   let hops = 0;
// // //   //   while (current && hops < 20) {
// // //   //     if (seenCardIds.has(current.id)) break;
// // //   //     seenCardIds.add(current.id);
// // //   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// // //   //     if (!current.previousCardId) break;
// // //   //     current = await cardRepository.findByIdForTenant(
// // //   //       tenantId,
// // //   //       current.previousCardId,
// // //   //     );
// // //   //     hops++;
// // //   //   }

// // //   //   const txsPerCard = await Promise.all(
// // //   //     chain.map(async ({ cardId: id, assignedAt }) => {
// // //   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
// // //   //         tenantId,
// // //   //         id,
// // //   //       );
// // //   //       return assignedAt
// // //   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
// // //   //         : cardTxs;
// // //   //     }),
// // //   //   );
// // //   //   const txs = txsPerCard.flat();

// // //   //   const seenTxIds = new Set<string>();
// // //   //   const dedupedTxs = txs.filter((t) => {
// // //   //     if (seenTxIds.has(t.id)) return false;
// // //   //     seenTxIds.add(t.id);
// // //   //     return true;
// // //   //   });

// // //   //   const results = await Promise.all(
// // //   //     dedupedTxs.map(async (t) => {
// // //   //       const splits =
// // //   //         t.paymentMode === "MIXED"
// // //   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// // //   //           : [];
// // //   //       return {
// // //   //         ...(t.toJSON ? t.toJSON() : t),
// // //   //         splits: splits.map((s) => ({
// // //   //           paymentMode: s.paymentMode,
// // //   //           amount: s.amount,
// // //   //         })),
// // //   //       };
// // //   //     }),
// // //   //   );

// // //   //   results.sort(
// // //   //     (a: any, b: any) =>
// // //   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// // //   //   );

// // //   //   return results;
// // //   // }
// // //   // FIXED - this used to return the ENTIRE unpaginated transaction
// // //   // chain every single time (across every reissued card too), which
// // //   // is exactly why the customer detail page kept growing forever for
// // //   // an active account. Now: optional type-filtering (so "Wallet" vs
// // //   // "Activity" can be two genuinely separate, correctly-paginated
// // //   // views) and real pagination, plus device name/machine number
// // //   // attached to each row so a play shows WHICH machine it happened
// // //   // on instead of a generic "Play / Deduction".
// // //   // async getTransactionHistory(
// // //   //   tenantId: string,
// // //   //   cardId: string,
// // //   //   filters: { types?: string[]; page?: number; pageSize?: number } = {},
// // //   // ) {
// // //   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
// // //   //   const seenCardIds = new Set<string>();
// // //   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// // //   //   if (!current) {
// // //   //     throw new NotFoundError("Card not found");
// // //   //   }

// // //   //   let hops = 0;
// // //   //   while (current && hops < 20) {
// // //   //     if (seenCardIds.has(current.id)) break;
// // //   //     seenCardIds.add(current.id);
// // //   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// // //   //     if (!current.previousCardId) break;
// // //   //     current = await cardRepository.findByIdForTenant(
// // //   //       tenantId,
// // //   //       current.previousCardId,
// // //   //     );
// // //   //     hops++;
// // //   //   }

// // //   //   const txsPerCard = await Promise.all(
// // //   //     chain.map(async ({ cardId: id, assignedAt }) => {
// // //   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
// // //   //         tenantId,
// // //   //         id,
// // //   //       );
// // //   //       return assignedAt
// // //   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
// // //   //         : cardTxs;
// // //   //     }),
// // //   //   );
// // //   //   const txs = txsPerCard.flat();

// // //   //   const seenTxIds = new Set<string>();
// // //   //   let dedupedTxs = txs.filter((t) => {
// // //   //     if (seenTxIds.has(t.id)) return false;
// // //   //     seenTxIds.add(t.id);
// // //   //     return true;
// // //   //   });

// // //   //   // NEW - "Wallet" tab vs "Activity" tab filtering, applied before
// // //   //   // pagination so each tab's page count is correct for what it's
// // //   //   // actually showing.
// // //   //   if (filters.types && filters.types.length > 0) {
// // //   //     dedupedTxs = dedupedTxs.filter((t) => filters.types!.includes(t.type));
// // //   //   }

// // //   //   dedupedTxs.sort(
// // //   //     (a, b) =>
// // //   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// // //   //   );

// // //   //   const total = dedupedTxs.length;
// // //   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //   //   const pageSize =
// // //   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
// // //   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));
// // //   //   const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

// // //   //   // NEW - one batch lookup for every device referenced on this
// // //   //   // page, instead of a query per row.
// // //   //   const deviceIds = [
// // //   //     ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
// // //   //   ] as string[];
// // //   //   const devices =
// // //   //     deviceIds.length > 0
// // //   //       ? await Device.findAll({
// // //   //           where: { id: { [Op.in]: deviceIds }, tenantId },
// // //   //           attributes: ["id", "name", "machineNo"],
// // //   //         })
// // //   //       : [];
// // //   //   const deviceById = new Map(devices.map((d) => [d.id, d]));

// // //   //   const results = await Promise.all(
// // //   //     pageTxs.map(async (t) => {
// // //   //       const splits =
// // //   //         t.paymentMode === "MIXED"
// // //   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// // //   //           : [];
// // //   //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
// // //   //       return {
// // //   //         ...(t.toJSON ? t.toJSON() : t),
// // //   //         splits: splits.map((s) => ({
// // //   //           paymentMode: s.paymentMode,
// // //   //           amount: s.amount,
// // //   //         })),
// // //   //         deviceName: device?.name ?? null, // NEW
// // //   //         machineNo: device?.machineNo ?? null, // NEW
// // //   //       };
// // //   //     }),
// // //   //   );

// // //   //   return {
// // //   //     transactions: results,
// // //   //     pagination: { total, page, pageSize, totalPages },
// // //   //   };
// // //   // }
// // //   // Pagination + type-filtering + device name/machine number per row.
// // //   // Previously returned the ENTIRE unpaginated chain every time -
// // //   // that's why the customer detail page kept growing forever for an
// // //   // active account.
// // //   // async getTransactionHistory(
// // //   //   tenantId: string,
// // //   //   cardId: string,
// // //   //   filters: { types?: string[]; page?: number; pageSize?: number } = {},
// // //   // ) {
// // //   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
// // //   //   const seenCardIds = new Set<string>();
// // //   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// // //   //   if (!current) {
// // //   //     throw new NotFoundError("Card not found");
// // //   //   }

// // //   //   let hops = 0;
// // //   //   while (current && hops < 20) {
// // //   //     if (seenCardIds.has(current.id)) break;
// // //   //     seenCardIds.add(current.id);
// // //   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// // //   //     if (!current.previousCardId) break;
// // //   //     current = await cardRepository.findByIdForTenant(
// // //   //       tenantId,
// // //   //       current.previousCardId,
// // //   //     );
// // //   //     hops++;
// // //   //   }

// // //   //   const txsPerCard = await Promise.all(
// // //   //     chain.map(async ({ cardId: id, assignedAt }) => {
// // //   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
// // //   //         tenantId,
// // //   //         id,
// // //   //       );
// // //   //       return assignedAt
// // //   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
// // //   //         : cardTxs;
// // //   //     }),
// // //   //   );
// // //   //   const txs = txsPerCard.flat();

// // //   //   const seenTxIds = new Set<string>();
// // //   //   let dedupedTxs = txs.filter((t) => {
// // //   //     if (seenTxIds.has(t.id)) return false;
// // //   //     seenTxIds.add(t.id);
// // //   //     return true;
// // //   //   });

// // //   //   // Wallet-tab vs Activity-tab filtering, applied BEFORE pagination
// // //   //   // so each tab's page count is correct for what it's showing.
// // //   //   if (filters.types && filters.types.length > 0) {
// // //   //     dedupedTxs = dedupedTxs.filter((t) => filters.types!.includes(t.type));
// // //   //   }

// // //   //   dedupedTxs.sort(
// // //   //     (a, b) =>
// // //   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// // //   //   );

// // //   //   const total = dedupedTxs.length;
// // //   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //   //   const pageSize =
// // //   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
// // //   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));
// // //   //   const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

// // //   //   // One batch device lookup for the whole page, not a query per row.
// // //   //   const deviceIds = [
// // //   //     ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
// // //   //   ] as string[];
// // //   //   const devices =
// // //   //     deviceIds.length > 0
// // //   //       ? await Device.findAll({
// // //   //           where: { id: { [Op.in]: deviceIds }, tenantId },
// // //   //           attributes: ["id", "name", "machineNo"],
// // //   //         })
// // //   //       : [];
// // //   //   const deviceById = new Map(devices.map((d) => [d.id, d]));

// // //   //   const results = await Promise.all(
// // //   //     pageTxs.map(async (t) => {
// // //   //       const splits =
// // //   //         t.paymentMode === "MIXED"
// // //   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// // //   //           : [];
// // //   //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
// // //   //       return {
// // //   //         ...(t.toJSON ? t.toJSON() : t),
// // //   //         splits: splits.map((s) => ({
// // //   //           paymentMode: s.paymentMode,
// // //   //           amount: s.amount,
// // //   //         })),
// // //   //         deviceName: device?.name ?? null,
// // //   //         machineNo: device?.machineNo ?? null,
// // //   //       };
// // //   //     }),
// // //   //   );

// // //   //   return {
// // //   //     transactions: results,
// // //   //     pagination: { total, page, pageSize, totalPages },
// // //   //   };
// // //   // }
// // //   async getTransactionHistory(
// // //     tenantId: string,
// // //     cardId: string,
// // //     filters: {
// // //       kind?: "wallet" | "activity";
// // //       page?: number;
// // //       pageSize?: number;
// // //     } = {},
// // //   ) {
// // //     const chain: { cardId: string; assignedAt: Date | null }[] = [];
// // //     const seenCardIds = new Set<string>();
// // //     let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// // //     if (!current) {
// // //       throw new NotFoundError("Card not found");
// // //     }

// // //     let hops = 0;
// // //     while (current && hops < 20) {
// // //       if (seenCardIds.has(current.id)) break;
// // //       seenCardIds.add(current.id);
// // //       chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// // //       if (!current.previousCardId) break;
// // //       current = await cardRepository.findByIdForTenant(
// // //         tenantId,
// // //         current.previousCardId,
// // //       );
// // //       hops++;
// // //     }

// // //     // FIXED - history is now filtered, counted and paged in the database
// // //     // (see findHistoryPageForTenant). It used to load only the newest 50
// // //     // rows per card, so on a busy card the older recharge disappeared
// // //     // from the Wallet tab and the totals topped out at 50.
// // //     const WALLET_TYPES = new Set([
// // //       "recharge",
// // //       "refund",
// // //       "reissue_fee",
// // //       "migration_credit",
// // //       "merge_credit", // NEW - card-merge balance credit, same bucket as migration_credit
// // //       "adjustment",
// // //       "balance_refund", // NEW - card balance refund
// // //       "conversion", // NEW - ticket / bonus / main conversion
// // //     ]);

// // //     const classify = (t: any): "wallet" | "activity" => {
// // //       if (t.type === "reversal") {
// // //         const ticketDelta = Number(t.amountTickets || 0);
// // //         if (ticketDelta !== 0) return "activity";
// // //         const moneyDelta =
// // //           Number(t.amountMain || 0) + Number(t.amountBonus || 0);
// // //         return moneyDelta > 0 ? "activity" : "wallet";
// // //       }
// // //       return WALLET_TYPES.has(t.type) ? "wallet" : "activity";
// // //     };

// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
// // //     const { rows: pageTxs, count: total } =
// // //       await walletTransactionRepository.findHistoryPageForTenant(
// // //         tenantId,
// // //         chain,
// // //         filters.kind,
// // //         page,
// // //         pageSize,
// // //       );
// // //     const totalPages = Math.max(1, Math.ceil(total / pageSize));

// // //     const deviceIds = [
// // //       ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
// // //     ] as string[];
// // //     const devices =
// // //       deviceIds.length > 0
// // //         ? await Device.findAll({
// // //             where: { id: { [Op.in]: deviceIds }, tenantId },
// // //             attributes: ["id", "name", "machineNo"],
// // //           })
// // //         : [];
// // //     const deviceById = new Map(devices.map((d) => [d.id, d]));

// // //     const results = await Promise.all(
// // //       pageTxs.map(async (t) => {
// // //         const splits =
// // //           t.paymentMode === "MIXED"
// // //             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// // //             : [];
// // //         const device = t.deviceId ? deviceById.get(t.deviceId) : null;
// // //         return {
// // //           ...(t.toJSON ? t.toJSON() : t),
// // //           splits: splits.map((s) => ({
// // //             paymentMode: s.paymentMode,
// // //             amount: s.amount,
// // //           })),
// // //           deviceName: device?.name ?? null,
// // //           machineNo: device?.machineNo ?? null,
// // //           kind: classify(t), // NEW - so the frontend can badge a reversal correctly without re-deriving the logic
// // //         };
// // //       }),
// // //     );

// // //     return {
// // //       transactions: results,
// // //       pagination: { total, page, pageSize, totalPages },
// // //     };
// // //   }
// // //   // REMOVED (Card Categories, final phase) - the old
// // //   // reserveCardStockWithinTransaction() private method used to live
// // //   // here. It drew from the OLD single generic pool
// // //   // (inventory_items.is_card_stock) every card creation used to use,
// // //   // regardless of card type. As of this phase, card creation/reissue
// // //   // no longer calls it at all - see resolveExplicitCategoryId +
// // //   // cardCategoryService.resolveAndReserveStock below, used instead at
// // //   // every call site this used to guard (registerCustomerWithCard x2,
// // //   // migrateLegacyCustomer x2) plus two it never covered (issueCard,
// // //   // reissueCard).
// // //   //
// // //   // It was first left in place (commented as "kept for rollback"), but
// // //   // with nothing calling it anymore, TypeScript's noUnusedLocals
// // //   // correctly flags an unused private method as a compile error
// // //   // (TS6133) - which is exactly what crashed the server on start. So
// // //   // it's now actually deleted, along with the now-unused
// // //   // InventoryMovement import (it was only ever used inside this one
// // //   // method). The is_card_stock COLUMN itself is still untouched in the
// // //   // database (nothing drops it) - only this dead code path is gone.
// // //   // getCardStockStatus() below still reads that same column directly
// // //   // via InventoryItem (kept, still imported, still used there) for any
// // //   // old dashboard that points at it.

// // //   // NEW (Card Categories, final phase) - decides what explicitCategoryId
// // //   // to hand cardCategoryService.resolveAndReserveStock at every card-
// // //   // creation site in this file. An explicit pick (the cashier's manual
// // //   // dropdown, or the shortage fallback picker) always wins. Failing
// // //   // that, a single-card-type store - just the auto-created "Standard"
// // //   // category, no Bronze/Silver/Gold split, no recharge range configured
// // //   // on it - must see ZERO extra steps, so when exactly one active
// // //   // category exists at this branch it's picked automatically. Anything
// // //   // else (0, or 2+ categories with no single obvious pick) falls
// // //   // through as null, and resolveAndReserveStock's own Package ->
// // //   // amount-range resolution takes over - if THAT genuinely can't
// // //   // determine one either, it throws and the cashier has to pick
// // //   // manually. That's the one case this helper deliberately does not
// // //   // paper over.
// // //   private async resolveExplicitCategoryId(
// // //     tenantId: string,
// // //     locationId: string,
// // //     explicitCategoryId?: string | null,
// // //   ): Promise<string | null> {
// // //     if (explicitCategoryId) return explicitCategoryId;
// // //     const available = await cardCategoryService.listAvailableForLocation(
// // //       tenantId,
// // //       locationId,
// // //     );
// // //     return available.length === 1 ? available[0].categoryId : null;
// // //   }

// // //   private async evaluateVipStatusWithinTransaction(
// // //     tenantId: string,
// // //     customerId: string,
// // //     locationId: string,
// // //     transactionAmount: number,
// // //     transaction: Transaction,
// // //   ) {
// // //     const location = await Location.findOne({
// // //       where: { id: locationId, tenantId },
// // //       transaction,
// // //     });
// // //     const threshold = Number(location?.vipThreshold ?? 10000);
// // //     const shouldBeVip = transactionAmount >= threshold;

// // //     const customer = await Customer.findOne({
// // //       where: { id: customerId, tenantId },
// // //       transaction,
// // //       // NEW - lock the row: a superadmin VIP change made at the same moment
// // //       // must not be overwritten by this automatic update.
// // //       lock: transaction.LOCK.UPDATE,
// // //     });
// // //     // NEW - a superadmin override ('on' / 'off') is never touched by the automatic rule.
// // //     if (
// // //       !customer ||
// // //       (customer.vipMode ?? "auto") !== "auto" ||
// // //       customer.isVip === shouldBeVip
// // //     )
// // //       return;

// // //     await customer.update({ isVip: shouldBeVip }, { transaction });
// // //   }

// // //   async registerCustomerWithCard(
// // //     creator: CreatorContext,
// // //     data: RegisterCustomerWithCardDTO,
// // //   ) {
// // //     await this.assertLocationAllowed(creator, data.locationId);

// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     const initialMain = data.initialMainAmount ?? 0;
// // //     const initialBonus = data.initialBonusAmount ?? 0;
// // //     const hasInitialBalance = initialMain > 0 || initialBonus > 0;

// // //     if (hasInitialBalance && !data.paymentMode && !data.splits) {
// // //       throw new BadRequestError(
// // //         "paymentMode or splits is required when issuing a card with an initial balance",
// // //       );
// // //     }
// // //     // FIXED (Phase A) - the splits-vs-amount check used to run here,
// // //     // before the coupon (if any) is even looked up, comparing against
// // //     // the UNDISCOUNTED initialMain. Moved into each transaction branch
// // //     // below, after the discount is computed, comparing against the
// // //     // actual finalAmount owed - the same fix applied to recharge().

// // //     const existingCard = await cardRepository.findByRfidForTenant(
// // //       creator.tenantId,
// // //       data.rfidUid,
// // //     );

// // //     const referenceId = uuidv4();

// // //     if (existingCard) {
// // //       if (existingCard.status !== "unassigned" || existingCard.customerId) {
// // //         throw new ConflictError(
// // //           `RFID "${data.rfidUid}" is already registered to a card`,
// // //         );
// // //       }

// // //       const result = await sequelize.transaction(
// // //         async (transaction: Transaction) => {
// // //           // NEW (Card Categories, final phase) - replaces the old
// // //           // generic reserveCardStockWithinTransaction pool. This
// // //           // existingCard was already assigned a category the last time
// // //           // it was issued (or is a fresh "Standard" row if it's never
// // //           // been through this phase's migration) - that known category
// // //           // is carried over as the explicit pick rather than being
// // //           // re-resolved from today's amount, UNLESS the cashier (or a
// // //           // shortage picker) explicitly overrides it via data.categoryId.
// // //           // Only when the card has no categoryId at all does this fall
// // //           // back to the normal resolution chain.
// // //           //
// // //           // FIXED (multi-branch Card Categories) - "carried over as-is"
// // //           // used to mean literally the old categoryId, which may belong
// // //           // to a DIFFERENT branch than data.locationId (this card could
// // //           // have last been issued/returned at another branch entirely).
// // //           // resolveCrossBranchCategoryId translates it to the
// // //           // same-named category at THIS branch when one exists, instead
// // //           // of handing resolveAndReserveStock a foreign id that's
// // //           // guaranteed to have no stock here - see that method's own
// // //           // comment for the full "40 VIP, 6 Standard, still says out of
// // //           // stock" story this was causing.
// // //           const stock = await cardCategoryService.resolveAndReserveStock(
// // //             creator.tenantId,
// // //             data.locationId,
// // //             transaction,
// // //             {
// // //               explicitCategoryId:
// // //                 data.categoryId ??
// // //                 (await cardCategoryService.resolveCrossBranchCategoryId(
// // //                   creator.tenantId,
// // //                   data.locationId,
// // //                   existingCard.categoryId,
// // //                 )) ??
// // //                 (await this.resolveExplicitCategoryId(
// // //                   creator.tenantId,
// // //                   data.locationId,
// // //                   null,
// // //                 )),
// // //               packageId: data.packageId ?? null,
// // //               amount: initialMain,
// // //             },
// // //           );

// // //           const customer = await customerRepository.createForTenant(
// // //             creator.tenantId,
// // //             {
// // //               locationId: data.locationId,
// // //               name: data.name,
// // //               phone: data.phone,
// // //               email: data.email ?? null,
// // //               dob: data.dob ?? null,
// // //               createdBy: creator.userId,
// // //               legacyGuid: null,
// // //             } as any,
// // //             { transaction },
// // //           );

// // //           await cardRepository.updateForTenant(
// // //             creator.tenantId,
// // //             existingCard.id,
// // //             {
// // //               customerId: customer.id,
// // //               issuedLocationId: data.locationId,
// // //               mainBalance: initialMain.toFixed(2),
// // //               bonusBalance: initialBonus.toFixed(2),
// // //               // FIXED - a recycled / decommissioned card must start as a
// // //               // truly blank card. Money was already overwritten here, but
// // //               // e-tickets and time-play minutes were left as they were, so
// // //               // a new customer silently got the previous owner's tickets.
// // //               ticketBalance: 0,
// // //               timePlayBalance: "0.00",
// // //               expireDate: data.expireDate ?? this.defaultExpireDate(),
// // //               categoryId: stock.categoryId, // NEW
// // //               status: "active",
// // //               assignedAt: new Date(),
// // //             } as any,
// // //             { transaction },
// // //           );

// // //           await this.evaluateVipStatusWithinTransaction(
// // //             creator.tenantId,
// // //             customer.id,
// // //             data.locationId,
// // //             initialMain,
// // //             transaction,
// // //           );

// // //           // NEW (Phase A) - server-computed discount, genuinely
// // //           // locked and validated inside this same transaction. See
// // //           // recharge() for the full reasoning - identical pattern.
// // //           let couponId: string | null = null;
// // //           let discountAmount = 0;
// // //           if (data.couponCode && hasInitialBalance) {
// // //             const applied = await couponService.applyCouponWithinTransaction(
// // //               creator.tenantId,
// // //               {
// // //                 code: data.couponCode,
// // //                 customerId: customer.id,
// // //                 amount: initialMain,
// // //                 appliesTo: "recharge",
// // //                 // NEW (branch-scope) - same reasoning as recharge() above.
// // //                 locationId: data.locationId,
// // //               },
// // //               transaction,
// // //             );
// // //             couponId = applied.couponId;
// // //             discountAmount = applied.discountAmount;
// // //           }
// // //           const finalAmount = Number((initialMain - discountAmount).toFixed(2));
// // //           const discountPct =
// // //             initialMain > 0
// // //               ? Number(((discountAmount / initialMain) * 100).toFixed(2))
// // //               : 0;

// // //           if (data.splits) {
// // //             const splitTotal = Number(
// // //               data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // //             );
// // //             if (splitTotal !== finalAmount) {
// // //               throw new BadRequestError(
// // //                 `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// // //               );
// // //             }
// // //           }

// // //           let receiptNumber: string | null = null;
// // //           if (hasInitialBalance) {
// // //             receiptNumber =
// // //               await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //                 creator.tenantId,
// // //                 data.locationId,
// // //                 transaction,
// // //               );

// // //             const tx =
// // //               await walletTransactionRepository.createWithinTransaction(
// // //                 creator.tenantId,
// // //                 {
// // //                   cardId: existingCard.id,
// // //                   locationId: data.locationId,
// // //                   cashierId: creator.userId,
// // //                   type: "recharge",
// // //                   amountMain: initialMain.toFixed(2),
// // //                   amountBonus: initialBonus.toFixed(2),
// // //                   amountTickets: 0,
// // //                   discountPct: discountPct.toFixed(2),
// // //                   couponId,
// // //                   discountAmount: couponId ? discountAmount.toFixed(2) : null,
// // //                   finalAmount: finalAmount.toFixed(2),
// // //                   paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // //                   packageId: null,
// // //                   referenceId,
// // //                   receiptNumber,
// // //                   balanceAfterMain: initialMain.toFixed(2),
// // //                   balanceAfterBonus: initialBonus.toFixed(2),
// // //                   balanceAfterTickets: 0,
// // //                 },
// // //                 transaction,
// // //               );
// // //             // NEW (Phase A)
// // //             if (couponId) {
// // //               await couponRedemptionRepository.createForTenant(
// // //                 creator.tenantId,
// // //                 {
// // //                   couponId,
// // //                   customerId: customer.id,
// // //                   cardId: existingCard.id,
// // //                   referenceId: `coupon-${couponId}-${customer.id}-${Date.now()}`,
// // //                   walletTransactionId: tx.id,
// // //                 } as any,
// // //                 { transaction },
// // //               );
// // //             }
// // //             if (data.splits) {
// // //               await paymentSplitRepository.createManyWithinTransaction(
// // //                 creator.tenantId,
// // //                 tx.id,
// // //                 data.splits,
// // //                 transaction,
// // //               );
// // //             }
// // //           }

// // //           return { customer, receiptNumber, stock };
// // //         },
// // //       );

// // //       const refreshedCard = await cardRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         existingCard.id,
// // //       );
// // //       return {
// // //         customer: {
// // //           id: result.customer.id,
// // //           name: result.customer.name,
// // //           phone: result.customer.phone,
// // //         },
// // //         card: this.toSummary(refreshedCard!),
// // //         receiptNumber: result.receiptNumber,
// // //         // NEW - same "Bronze issued instead of Gold" banner support as
// // //         // issueCard/reissueCard.
// // //         categorySubstituted: result.stock.substituted,
// // //         requestedCategoryId: result.stock.requestedCategoryId,
// // //       };
// // //     }

// // //     const rfidTaken = await cardRepository.isRfidTaken(
// // //       creator.tenantId,
// // //       data.rfidUid,
// // //     );
// // //     if (rfidTaken) {
// // //       throw new ConflictError(
// // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // //       );
// // //     }

// // //     const result = await sequelize.transaction(
// // //       async (transaction: Transaction) => {
// // //         // NEW (Card Categories, final phase) - a brand-new card, so
// // //         // the full resolution chain applies: explicit pick ->
// // //         // single-active-category auto-pick -> Package.defaultCategoryId
// // //         // -> amount-range match -> manual pick required.
// // //         const stock = await cardCategoryService.resolveAndReserveStock(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           transaction,
// // //           {
// // //             explicitCategoryId: await this.resolveExplicitCategoryId(
// // //               creator.tenantId,
// // //               data.locationId,
// // //               data.categoryId,
// // //             ),
// // //             packageId: data.packageId ?? null,
// // //             amount: initialMain,
// // //           },
// // //         );

// // //         const customer = await customerRepository.createForTenant(
// // //           creator.tenantId,
// // //           {
// // //             locationId: data.locationId,
// // //             name: data.name,
// // //             phone: data.phone,
// // //             email: data.email ?? null,
// // //             dob: data.dob ?? null,
// // //             createdBy: creator.userId,
// // //             legacyGuid: null,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         const card = await cardRepository.createForTenant(
// // //           creator.tenantId,
// // //           {
// // //             customerId: customer.id,
// // //             issuedLocationId: data.locationId,
// // //             rfidUid: data.rfidUid,
// // //             categoryId: stock.categoryId, // NEW
// // //             expireDate: data.expireDate ?? this.defaultExpireDate(),
// // //             mainBalance: initialMain.toFixed(2),
// // //             bonusBalance: initialBonus.toFixed(2),
// // //             status: "active",
// // //             assignedAt: new Date(),
// // //             legacyGuid: null,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         await this.evaluateVipStatusWithinTransaction(
// // //           creator.tenantId,
// // //           customer.id,
// // //           data.locationId,
// // //           initialMain,
// // //           transaction,
// // //         );

// // //         // NEW (Phase A) - same pattern as the branch above.
// // //         let couponId: string | null = null;
// // //         let discountAmount = 0;
// // //         if (data.couponCode && hasInitialBalance) {
// // //           const applied = await couponService.applyCouponWithinTransaction(
// // //             creator.tenantId,
// // //             {
// // //               code: data.couponCode,
// // //               customerId: customer.id,
// // //               amount: initialMain,
// // //               appliesTo: "recharge",
// // //               // NEW (branch-scope) - same reasoning as recharge() above.
// // //               locationId: data.locationId,
// // //             },
// // //             transaction,
// // //           );
// // //           couponId = applied.couponId;
// // //           discountAmount = applied.discountAmount;
// // //         }
// // //         const finalAmount = Number((initialMain - discountAmount).toFixed(2));
// // //         const discountPct =
// // //           initialMain > 0
// // //             ? Number(((discountAmount / initialMain) * 100).toFixed(2))
// // //             : 0;

// // //         if (data.splits) {
// // //           const splitTotal = Number(
// // //             data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // //           );
// // //           if (splitTotal !== finalAmount) {
// // //             throw new BadRequestError(
// // //               `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// // //             );
// // //           }
// // //         }

// // //         let receiptNumber: string | null = null;
// // //         if (hasInitialBalance) {
// // //           receiptNumber =
// // //             await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //               creator.tenantId,
// // //               data.locationId,
// // //               transaction,
// // //             );

// // //           const tx = await walletTransactionRepository.createWithinTransaction(
// // //             creator.tenantId,
// // //             {
// // //               cardId: card.id,
// // //               locationId: data.locationId,
// // //               cashierId: creator.userId,
// // //               type: "recharge",
// // //               amountMain: initialMain.toFixed(2),
// // //               amountBonus: initialBonus.toFixed(2),
// // //               amountTickets: 0,
// // //               discountPct: discountPct.toFixed(2),
// // //               couponId,
// // //               discountAmount: couponId ? discountAmount.toFixed(2) : null,
// // //               finalAmount: finalAmount.toFixed(2),
// // //               paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // //               packageId: null,
// // //               referenceId,
// // //               receiptNumber,
// // //               balanceAfterMain: initialMain.toFixed(2),
// // //               balanceAfterBonus: initialBonus.toFixed(2),
// // //               balanceAfterTickets: 0,
// // //             },
// // //             transaction,
// // //           );
// // //           // NEW (Phase A)
// // //           if (couponId) {
// // //             await couponRedemptionRepository.createForTenant(
// // //               creator.tenantId,
// // //               {
// // //                 couponId,
// // //                 customerId: customer.id,
// // //                 cardId: card.id,
// // //                 referenceId: `coupon-${couponId}-${customer.id}-${Date.now()}`,
// // //                 walletTransactionId: tx.id,
// // //               } as any,
// // //               { transaction },
// // //             );
// // //           }
// // //           if (data.splits) {
// // //             await paymentSplitRepository.createManyWithinTransaction(
// // //               creator.tenantId,
// // //               tx.id,
// // //               data.splits,
// // //               transaction,
// // //             );
// // //           }
// // //         }

// // //         return { customer, card, receiptNumber, stock };
// // //       },
// // //     );

// // //     return {
// // //       customer: {
// // //         id: result.customer.id,
// // //         name: result.customer.name,
// // //         phone: result.customer.phone,
// // //       },
// // //       card: this.toSummary(result.card),
// // //       receiptNumber: result.receiptNumber,
// // //       // NEW - same "Bronze issued instead of Gold" banner support as
// // //       // issueCard/reissueCard.
// // //       categorySubstituted: result.stock.substituted,
// // //       requestedCategoryId: result.stock.requestedCategoryId,
// // //     };
// // //   }

// // //   // NEW - onboards a customer from the OLD, separate software system
// // //   // that isn't integrated with this one at all. The cashier reads
// // //   // that customer's balance/bonus/tickets off the old system's own
// // //   // screen and types them in here manually - there is no data import,
// // //   // no shared database, no API between the two systems. This method
// // //   // exists specifically so that manual entry produces a real,
// // //   // auditable wallet transaction (type: "migration_credit") instead
// // //   // of a raw balance edit with no trail.
// // //   //
// // //   // Deliberately mirrors registerCustomerWithCard()'s two branches
// // //   // (brand-new RFID vs. reusing a previously-reset card) and its
// // //   // card-stock reservation - a migrated customer still needs a real
// // //   // physical card handed to them today, so the same stock check
// // //   // applies. The one thing this method does NOT do is validate any
// // //   // payment - there's no paymentMode, no splits, because no money is
// // //   // being collected. The whole point of migration_credit as its own
// // //   // type is that it must never be counted as revenue anywhere
// // //   // getRevenue() or the reports sum "recharge" transactions.
// // //   // Public entry. With legacy_migration mode "off" (default) this behaves
// // //   // exactly as before. Otherwise the secure gate verifies the signed code,
// // //   // OTP and approvals, and supplies the amounts.
// // //   async migrateLegacyCustomer(
// // //     creator: CreatorContext,
// // //     data: MigrateLegacyCustomerDTO,
// // //   ) {
// // //     const gate = await legacyMigrationService.gate(creator, data);

// // //     if (gate.kind === "replay") {
// // //       // Same request sent twice (double click / retry): return the original.
// // //       const card = await cardRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         gate.cardId,
// // //       );
// // //       const customer = await customerRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         gate.customerId,
// // //       );
// // //       if (card && customer) {
// // //         return {
// // //           customer: {
// // //             id: customer.id,
// // //             name: customer.name,
// // //             phone: customer.phone,
// // //           },
// // //           card: this.toSummary(card),
// // //           receiptNumber: null,
// // //           migrated: true,
// // //           replayed: true,
// // //           categorySubstituted: false,
// // //           requestedCategoryId: null,
// // //         };
// // //       }
// // //       throw new ConflictError("This old card was already migrated.");
// // //     }

// // //     const prepared = gate.kind === "prepared" ? gate.prepared : null;
// // //     const result = await this.executeLegacyMigration(creator, data, prepared);
// // //     if (prepared) {
// // //       await prepared.afterCommit({
// // //         customerId: result.customer.id,
// // //         cardId: result.card.id,
// // //         locationId: data.locationId,
// // //       });
// // //     }
// // //     return result;
// // //   }

// // //   // Customer already migrated once and later finds another old card.
// // //   // Adds the signed balance to their CURRENT card (same rules as the first
// // //   // migration, plus a phone check against the number on file).
// // //   async migrateAdditionalLegacy(
// // //     creator: CreatorContext,
// // //     cardId: string,
// // //     dto: LegacyAdditionalDTO,
// // //   ) {
// // //     const cardInfo = await cardRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       cardId,
// // //     );
// // //     if (!cardInfo || !cardInfo.customerId) {
// // //       throw new NotFoundError("Card not found or not linked to a customer");
// // //     }
// // //     const customer = await customerRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       cardInfo.customerId,
// // //     );
// // //     if (!customer) throw new NotFoundError("Customer not found");

// // //     const prepared = await legacyMigrationService.prepareAdditional(
// // //       creator,
// // //       {
// // //         id: cardInfo.id,
// // //         customerId: cardInfo.customerId,
// // //         issuedLocationId: cardInfo.issuedLocationId ?? null,
// // //       },
// // //       customer.phone,
// // //       dto,
// // //     );
// // //     const locationId = prepared.locationId;
// // //     const referenceId = uuidv4();

// // //     const out = await sequelize.transaction(
// // //       async (transaction: Transaction) => {
// // //         const card = await cardRepository.findByIdForUpdate(
// // //           creator.tenantId,
// // //           cardId,
// // //           transaction,
// // //         );
// // //         if (!card || card.status !== "active") {
// // //           throw new BadRequestError("This card is not active");
// // //         }
// // //         const newMain = parseFloat(card.mainBalance) + prepared.main;
// // //         const newBonus = parseFloat(card.bonusBalance) + prepared.bonus;
// // //         const newTickets = card.ticketBalance + prepared.tickets;

// // //         await cardRepository.updateForTenant(
// // //           creator.tenantId,
// // //           card.id,
// // //           {
// // //             mainBalance: newMain.toFixed(2),
// // //             bonusBalance: newBonus.toFixed(2),
// // //             ticketBalance: newTickets,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         const receiptNumber =
// // //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //             creator.tenantId,
// // //             locationId,
// // //             transaction,
// // //           );

// // //         const walletTx =
// // //           await walletTransactionRepository.createWithinTransaction(
// // //             creator.tenantId,
// // //             {
// // //               cardId: card.id,
// // //               locationId,
// // //               cashierId: creator.userId,
// // //               type: "migration_credit" as const,
// // //               amountMain: prepared.main.toFixed(2),
// // //               amountBonus: prepared.bonus.toFixed(2),
// // //               amountTickets: prepared.tickets,
// // //               discountPct: "0.00",
// // //               finalAmount: "0.00",
// // //               paymentMode: null,
// // //               packageId: null,
// // //               referenceId,
// // //               receiptNumber,
// // //               balanceAfterMain: newMain.toFixed(2),
// // //               balanceAfterBonus: newBonus.toFixed(2),
// // //               balanceAfterTickets: newTickets,
// // //             },
// // //             transaction,
// // //           );

// // //         await this.evaluateVipStatusWithinTransaction(
// // //           creator.tenantId,
// // //           customer.id,
// // //           locationId,
// // //           newMain,
// // //           transaction,
// // //         );

// // //         await prepared.persist(transaction, {
// // //           customerId: customer.id,
// // //           cardId: card.id,
// // //           walletTransactionId: walletTx.id,
// // //         });
// // //         return { receiptNumber, newMain, newBonus, newTickets };
// // //       },
// // //     );

// // //     await prepared.afterCommit({
// // //       customerId: customer.id,
// // //       cardId,
// // //       locationId,
// // //     });
// // //     return {
// // //       added: {
// // //         main: prepared.main,
// // //         bonus: prepared.bonus,
// // //         tickets: prepared.tickets,
// // //       },
// // //       newBalance: {
// // //         main: out.newMain,
// // //         bonus: out.newBonus,
// // //         tickets: out.newTickets,
// // //       },
// // //       receiptNumber: out.receiptNumber,
// // //     };
// // //   }

// // //   // Store Manager / super admin only: customer has no old card AND no record.
// // //   async migrateLegacyManual(creator: CreatorContext, dto: LegacyManualDTO) {
// // //     const prepared = await legacyMigrationService.prepareManual(creator, dto);
// // //     const result = await this.executeLegacyMigration(
// // //       creator,
// // //       {
// // //         name: dto.name,
// // //         phone: dto.phone,
// // //         email: dto.email,
// // //         dob: dto.dob,
// // //         locationId: dto.locationId,
// // //         rfidUid: dto.rfidUid,
// // //         categoryId: dto.categoryId,
// // //       } as MigrateLegacyCustomerDTO,
// // //       prepared,
// // //     );
// // //     await prepared.afterCommit({
// // //       customerId: result.customer.id,
// // //       cardId: result.card.id,
// // //       locationId: dto.locationId,
// // //     });
// // //     return result;
// // //   }

// // //   private async executeLegacyMigration(
// // //     creator: CreatorContext,
// // //     data: MigrateLegacyCustomerDTO,
// // //     prepared: PreparedMigration | null,
// // //   ) {
// // //     await this.assertLocationAllowed(creator, data.locationId);

// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     // When the secure migration check is ON, the amounts come from the
// // //     // SIGNED code (prepared), never from the request body.
// // //     const mainBalance = prepared
// // //       ? prepared.main
// // //       : (data.legacyMainBalance ?? 0);
// // //     const bonusBalance = prepared
// // //       ? prepared.bonus
// // //       : (data.legacyBonusBalance ?? 0);
// // //     const ticketBalance = prepared
// // //       ? prepared.tickets
// // //       : (data.legacyTicketBalance ?? 0);
// // //     const legacyKey = prepared
// // //       ? prepared.primaryKey
// // //       : (data.legacyReference ?? null);

// // //     const existingCard = await cardRepository.findByRfidForTenant(
// // //       creator.tenantId,
// // //       data.rfidUid,
// // //     );

// // //     const referenceId = uuidv4();

// // //     // Shared by both branches below - the actual migration audit
// // //     // trail. amountMain/amountBonus carry the migrated cash-value
// // //     // balance; amountTickets carries the migrated token count on the
// // //     // exact same row, since this is one migration event, not three
// // //     // separate actions. finalAmount is 0.00 deliberately - nothing
// // //     // was actually collected today.
// // //     const buildMigrationTxPayload = (
// // //       cardId: string,
// // //       receiptNumber: string | null,
// // //     ) => ({
// // //       cardId,
// // //       locationId: data.locationId,
// // //       cashierId: creator.userId,
// // //       type: "migration_credit" as const,
// // //       amountMain: mainBalance.toFixed(2),
// // //       amountBonus: bonusBalance.toFixed(2),
// // //       amountTickets: ticketBalance,
// // //       discountPct: "0.00",
// // //       finalAmount: "0.00",
// // //       paymentMode: null,
// // //       packageId: null,
// // //       referenceId,
// // //       receiptNumber,
// // //       balanceAfterMain: mainBalance.toFixed(2),
// // //       balanceAfterBonus: bonusBalance.toFixed(2),
// // //       balanceAfterTickets: ticketBalance,
// // //     });

// // //     if (existingCard) {
// // //       if (existingCard.status !== "unassigned" || existingCard.customerId) {
// // //         throw new ConflictError(
// // //           `RFID "${data.rfidUid}" is already registered to a card`,
// // //         );
// // //       }

// // //       const result = await sequelize.transaction(
// // //         async (transaction: Transaction) => {
// // //           // NEW (Card Categories, final phase) - same treatment as
// // //           // registerCustomerWithCard's existingCard branch: a migrated
// // //           // customer still gets handed a REAL physical card today, so
// // //           // it draws from card_category_stock. The card's own
// // //           // previously-assigned category (if any) carries over as the
// // //           // explicit pick.
// // //           //
// // //           // FIXED (multi-branch Card Categories) - same cross-branch
// // //           // translation as registerCustomerWithCard above - see
// // //           // resolveCrossBranchCategoryId's comment for why a raw
// // //           // existingCard.categoryId carryover could never find stock at
// // //           // a branch other than the one the card was last issued at.
// // //           const stock = await cardCategoryService.resolveAndReserveStock(
// // //             creator.tenantId,
// // //             data.locationId,
// // //             transaction,
// // //             {
// // //               explicitCategoryId:
// // //                 data.categoryId ??
// // //                 (await cardCategoryService.resolveCrossBranchCategoryId(
// // //                   creator.tenantId,
// // //                   data.locationId,
// // //                   existingCard.categoryId,
// // //                 )) ??
// // //                 (await this.resolveExplicitCategoryId(
// // //                   creator.tenantId,
// // //                   data.locationId,
// // //                   null,
// // //                 )),
// // //               // CHANGED - the migrated card's category follows the card's
// // //               // WHOLE old value (main + bonus), the same way the cashier
// // //               // hands the physical card out. It used to look at main only.
// // //               amount: mainBalance + bonusBalance,
// // //             },
// // //           );

// // //           const customer = await customerRepository.createForTenant(
// // //             creator.tenantId,
// // //             {
// // //               locationId: data.locationId,
// // //               name: data.name,
// // //               phone: data.phone,
// // //               email: data.email ?? null,
// // //               dob: data.dob ?? null,
// // //               createdBy: creator.userId,
// // //               legacyGuid: legacyKey,
// // //             } as any,
// // //             { transaction },
// // //           );

// // //           await cardRepository.updateForTenant(
// // //             creator.tenantId,
// // //             existingCard.id,
// // //             {
// // //               customerId: customer.id,
// // //               issuedLocationId: data.locationId,
// // //               mainBalance: mainBalance.toFixed(2),
// // //               bonusBalance: bonusBalance.toFixed(2),
// // //               ticketBalance,
// // //               expireDate: this.defaultExpireDate(),
// // //               categoryId: stock.categoryId, // NEW
// // //               status: "active",
// // //               assignedAt: new Date(),
// // //             } as any,
// // //             { transaction },
// // //           );

// // //           await this.evaluateVipStatusWithinTransaction(
// // //             creator.tenantId,
// // //             customer.id,
// // //             data.locationId,
// // //             mainBalance,
// // //             transaction,
// // //           );

// // //           const receiptNumber =
// // //             await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //               creator.tenantId,
// // //               data.locationId,
// // //               transaction,
// // //             );

// // //           const walletTx =
// // //             await walletTransactionRepository.createWithinTransaction(
// // //               creator.tenantId,
// // //               buildMigrationTxPayload(existingCard.id, receiptNumber),
// // //               transaction,
// // //             );

// // //           if (prepared) {
// // //             await prepared.persist(transaction, {
// // //               customerId: customer.id,
// // //               cardId: existingCard.id,
// // //               walletTransactionId: walletTx.id,
// // //             });
// // //           }

// // //           return { customer, receiptNumber, stock };
// // //         },
// // //       );

// // //       const refreshedCard = await cardRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         existingCard.id,
// // //       );
// // //       return {
// // //         customer: {
// // //           id: result.customer.id,
// // //           name: result.customer.name,
// // //           phone: result.customer.phone,
// // //         },
// // //         card: this.toSummary(refreshedCard!),
// // //         receiptNumber: result.receiptNumber,
// // //         migrated: true,
// // //         categorySubstituted: result.stock.substituted,
// // //         requestedCategoryId: result.stock.requestedCategoryId,
// // //       };
// // //     }

// // //     const rfidTaken = await cardRepository.isRfidTaken(
// // //       creator.tenantId,
// // //       data.rfidUid,
// // //     );
// // //     if (rfidTaken) {
// // //       throw new ConflictError(
// // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // //       );
// // //     }

// // //     const result = await sequelize.transaction(
// // //       async (transaction: Transaction) => {
// // //         // NEW (Card Categories, final phase) - a brand-new card, same
// // //         // full resolution chain as registerCustomerWithCard's own
// // //         // brand-new branch. No packageId on this DTO (a legacy
// // //         // migration isn't tied to a package sale), so it's explicit
// // //         // pick -> single-active-category auto-pick -> amount-range
// // //         // match against the migrated balance.
// // //         const stock = await cardCategoryService.resolveAndReserveStock(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           transaction,
// // //           {
// // //             explicitCategoryId: await this.resolveExplicitCategoryId(
// // //               creator.tenantId,
// // //               data.locationId,
// // //               data.categoryId,
// // //             ),
// // //             // CHANGED - main + bonus (see the same change above).
// // //             amount: mainBalance + bonusBalance,
// // //           },
// // //         );

// // //         const customer = await customerRepository.createForTenant(
// // //           creator.tenantId,
// // //           {
// // //             locationId: data.locationId,
// // //             name: data.name,
// // //             phone: data.phone,
// // //             email: data.email ?? null,
// // //             dob: data.dob ?? null,
// // //             createdBy: creator.userId,
// // //             legacyGuid: legacyKey,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         const card = await cardRepository.createForTenant(
// // //           creator.tenantId,
// // //           {
// // //             customerId: customer.id,
// // //             issuedLocationId: data.locationId,
// // //             rfidUid: data.rfidUid,
// // //             categoryId: stock.categoryId, // NEW
// // //             expireDate: this.defaultExpireDate(),
// // //             mainBalance: mainBalance.toFixed(2),
// // //             bonusBalance: bonusBalance.toFixed(2),
// // //             ticketBalance,
// // //             status: "active",
// // //             assignedAt: new Date(),
// // //             legacyGuid: null,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         await this.evaluateVipStatusWithinTransaction(
// // //           creator.tenantId,
// // //           customer.id,
// // //           data.locationId,
// // //           mainBalance,
// // //           transaction,
// // //         );

// // //         const receiptNumber =
// // //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //             creator.tenantId,
// // //             data.locationId,
// // //             transaction,
// // //           );

// // //         const walletTx =
// // //           await walletTransactionRepository.createWithinTransaction(
// // //             creator.tenantId,
// // //             buildMigrationTxPayload(card.id, receiptNumber),
// // //             transaction,
// // //           );

// // //         if (prepared) {
// // //           await prepared.persist(transaction, {
// // //             customerId: customer.id,
// // //             cardId: card.id,
// // //             walletTransactionId: walletTx.id,
// // //           });
// // //         }

// // //         return { customer, card, receiptNumber, stock };
// // //       },
// // //     );

// // //     return {
// // //       customer: {
// // //         id: result.customer.id,
// // //         name: result.customer.name,
// // //         phone: result.customer.phone,
// // //       },
// // //       card: this.toSummary(result.card),
// // //       receiptNumber: result.receiptNumber,
// // //       migrated: true,
// // //       categorySubstituted: result.stock.substituted,
// // //       requestedCategoryId: result.stock.requestedCategoryId,
// // //     };
// // //   }

// // //   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
// // //     // NEW (multi-branch) - the actor must be allowed to act at the
// // //     // branch they say they're resetting from (super_admin exempt),
// // //     // same check reissueCard/issueCard already use. This is what lets
// // //     // getCardResetHistory show the reset to the RIGHT branch's
// // //     // manager below, not just the card's home branch.
// // //     await this.assertLocationAllowed(creator, data.locationId);

// // //     return sequelize.transaction(async (transaction) => {
// // //       const card = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         cardId,
// // //         transaction,
// // //       );
// // //       if (!card) throw new NotFoundError("Card not found");
// // //       if (!card.customerId)
// // //         throw new BadRequestError("This card isn't linked to a customer");

// // //       const mainBalance = parseFloat(card.mainBalance);
// // //       const bonusBalance = parseFloat(card.bonusBalance);

// // //       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
// // //         throw new BadRequestError(
// // //           `This card still has ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before resetting.`,
// // //         );
// // //       }

// // //       await cardResetLogRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           cardId: card.id,
// // //           previousCustomerId: card.customerId,
// // //           resetBy: creator.userId,
// // //           locationId: data.locationId,
// // //           reason: data.reason,
// // //           remarks: data.remarks ?? null,
// // //           mainBalanceAtReset: mainBalance.toFixed(2),
// // //           bonusBalanceAtReset: bonusBalance.toFixed(2),
// // //           ticketBalanceAtReset: card.ticketBalance,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       await customerRepository.updateForTenant(
// // //         creator.tenantId,
// // //         card.customerId,
// // //         { deletedAt: new Date() } as any,
// // //         { transaction },
// // //       );

// // //       // FIXED (multi-branch Card Categories) - the physical card is
// // //       // back in hand RIGHT NOW at data.locationId (wherever this reset
// // //       // is actually happening), which is very often NOT card.issued
// // //       // LocationId (wherever it was first issued or last reissued -
// // //       // see Amritsar/Jalandhar in the bug report this was written for).
// // //       // Crediting the stock back to the card's old, distant home branch
// // //       // is wrong twice over: the branch that actually has the physical
// // //       // card sitting at its counter sees no increase at all, while a
// // //       // phantom +1 appears at a branch that has no such card anywhere
// // //       // near it. resolveCrossBranchCategoryId translates the card's
// // //       // category to THIS branch's own same-named equivalent (same
// // //       // helper reissueCard uses on the reservation side) before the
// // //       // release, and the card record itself is updated to match - its
// // //       // home branch and category now genuinely follow wherever it
// // //       // physically sits, exactly like reissueCard already does for a
// // //       // brand-new card.
// // //       const releaseCategoryId =
// // //         await cardCategoryService.resolveCrossBranchCategoryId(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           card.categoryId,
// // //         );

// // //       await card.update(
// // //         {
// // //           customerId: null,
// // //           mainBalance: "0.00",
// // //           bonusBalance: "0.00",
// // //           ticketBalance: 0,
// // //           timePlayBalance: "0.00",
// // //           status: "unassigned",
// // //           assignedAt: null,
// // //           previousCardId: null,
// // //           issuedLocationId: data.locationId,
// // //           categoryId: releaseCategoryId,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       // A pre-migration card with no categoryId at all (or one with no
// // //       // name-equivalent at this branch) resolves to null here, same
// // //       // graceful no-op releaseStockWithinTransaction already treats a
// // //       // null categoryId as - nothing to credit back, nothing crashes.
// // //       await cardCategoryService.releaseStockWithinTransaction(
// // //         creator.tenantId,
// // //         data.locationId,
// // //         releaseCategoryId,
// // //         transaction,
// // //       );

// // //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// // //     });
// // //   }

// // //   async recycleLostCard(
// // //     creator: CreatorContext,
// // //     cardId: string,
// // //     data: RecycleLostCardDTO,
// // //   ) {
// // //     return sequelize.transaction(async (transaction) => {
// // //       const card = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         cardId,
// // //         transaction,
// // //       );
// // //       if (!card) throw new NotFoundError("Card not found");
// // //       if (card.status !== "lost") {
// // //         throw new BadRequestError(
// // //           "Only a card marked lost can be recycled this way",
// // //         );
// // //       }

// // //       const mainBalance = parseFloat(card.mainBalance);
// // //       const bonusBalance = parseFloat(card.bonusBalance);

// // //       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
// // //         throw new BadRequestError(
// // //           `This card still shows ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before recycling.`,
// // //         );
// // //       }

// // //       const previousCustomerId = card.customerId;
// // //       if (!previousCustomerId) {
// // //         throw new BadRequestError(
// // //           "This card has no previous customer on record",
// // //         );
// // //       }

// // //       await cardResetLogRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           cardId: card.id,
// // //           previousCustomerId,
// // //           resetBy: creator.userId,
// // //           reason: "card_recycled_after_reissue",
// // //           remarks: data.remarks ?? null,
// // //           mainBalanceAtReset: mainBalance.toFixed(2),
// // //           bonusBalanceAtReset: bonusBalance.toFixed(2),
// // //           ticketBalanceAtReset: card.ticketBalance,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         card.id,
// // //         {
// // //           customerId: null,
// // //           mainBalance: "0.00",
// // //           bonusBalance: "0.00",
// // //           ticketBalance: 0,
// // //           timePlayBalance: "0.00",
// // //           status: "unassigned",
// // //           assignedAt: null,
// // //           previousCardId: null,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       // NEW (Card Categories, final phase) - same reasoning as
// // //       // resetCard above: a lost card being recycled is a physical card
// // //       // genuinely coming BACK into hand (it was never actually lost,
// // //       // or was found after a reissue already replaced it), so its
// // //       // category's stock count is credited back by 1 here too.
// // //       await cardCategoryService.releaseStockWithinTransaction(
// // //         creator.tenantId,
// // //         card.issuedLocationId,
// // //         card.categoryId,
// // //         transaction,
// // //       );

// // //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// // //     });
// // //   }

// // //   // FIXED - the actual bug from the pagination audit. This was a bare
// // //   // findAll() with no limit/offset - every lost card at a branch,
// // //   // every time, no matter how many. findAndCountAll now does the real
// // //   // limiting, and the N+1 reissue lookup below only runs on this
// // //   // page's cards, not every lost card the tenant has ever had.
// // //   async listLostCards(
// // //     creator: CreatorContext,
// // //     locationId?: string,
// // //     page = 1,
// // //     pageSize = 25,
// // //   ) {
// // //     const where: any = { tenantId: creator.tenantId, status: "lost" };
// // //     if (creator.role === "tenant_super_admin") {
// // //       if (locationId) where.issuedLocationId = locationId;
// // //     } else {
// // //       // CHANGED (multi-branch) - a card only ever becomes "lost" as a
// // //       // side effect of reissueCard(), and that reissue can happen at a
// // //       // DIFFERENT branch than the card's own home (issuedLocationId),
// // //       // which never gets touched on the old card. So a branch must see
// // //       // a lost card both when it's their own card's home branch (as
// // //       // before) AND when the loss/reissue actually happened at their
// // //       // branch - otherwise the branch where the customer physically
// // //       // reported it lost would never see it in this list.
// // //       const reissuesAtOwnBranch = await CardReissue.findAll({
// // //         where: {
// // //           tenantId: creator.tenantId,
// // //           locationId: { [Op.in]: creator.locationIds },
// // //         },
// // //         attributes: ["oldCardId"],
// // //       });
// // //       const lostAtOwnBranchIds = reissuesAtOwnBranch.map((r) => r.oldCardId);

// // //       where[Op.or as any] = [
// // //         { issuedLocationId: { [Op.in]: creator.locationIds } },
// // //         {
// // //           id: {
// // //             [Op.in]: lostAtOwnBranchIds.length ? lostAtOwnBranchIds : [null],
// // //           },
// // //         },
// // //       ];
// // //     }

// // //     const { rows: cards, count } = await Card.findAndCountAll({
// // //       where,
// // //       include: [
// // //         {
// // //           model: Customer,
// // //           paranoid: false,
// // //           attributes: ["id", "name", "phone"],
// // //         },
// // //         { model: Location, attributes: ["id", "name"] },
// // //       ],
// // //       order: [["updatedAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //       distinct: true,
// // //     });

// // //     const results = await Promise.all(
// // //       cards.map(async (card) => {
// // //         const reissue = await CardReissue.findOne({
// // //           where: { tenantId: creator.tenantId, oldCardId: card.id },
// // //           include: [
// // //             {
// // //               model: Card,
// // //               as: "newCard",
// // //               attributes: ["id", "rfidUid", "status"],
// // //             },
// // //             { model: User, as: "processor", attributes: ["id", "name"] },
// // //             // NEW (multi-branch) - the branch where this card was
// // //             // actually reported lost/reissued, which can differ from
// // //             // the card's own home branch above.
// // //             { model: Location, attributes: ["id", "name"] },
// // //           ],
// // //           order: [["createdAt", "DESC"]],
// // //         });
// // //         return {
// // //           ...card.toJSON(),
// // //           reissuedAs: reissue ? reissue.toJSON() : null,
// // //           lostAtLocationId: reissue ? reissue.locationId : null,
// // //           lostAtLocationName: (reissue as any)?.Location?.name ?? null,
// // //         };
// // //       }),
// // //     );

// // //     return {
// // //       cards: results,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   async archiveCard(
// // //     creator: CreatorContext,
// // //     cardId: string,
// // //     data: ArchiveCardDTO,
// // //   ) {
// // //     const card = await cardRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       cardId,
// // //     );
// // //     if (!card) throw new NotFoundError("Card not found");
// // //     if (card.status !== "unassigned") {
// // //       throw new BadRequestError(
// // //         "Only an unassigned (already recycled) card can be archived",
// // //       );
// // //     }
// // //     await cardRepository.updateForTenant(creator.tenantId, card.id, {
// // //       deletedAt: new Date(),
// // //     } as any);
// // //     return { cardId: card.id, archived: true };
// // //   }

// // //   async reverseLastTransaction(
// // //     creator: CreatorContext,
// // //     transactionId: string,
// // //     data: ReverseTransactionDTO,
// // //   ) {
// // //     // NEW - recording how the money was handed back needs the
// // //     // "cards.refund" permission. A plain reversal (no payout) is untouched.
// // //     if ((data as any).payout) {
// // //       await cardRefundService.assertCanRecordPayout(creator);
// // //     }
// // //     return sequelize.transaction(async (transaction) => {
// // //       const txn = await walletTransactionRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         transactionId,
// // //         { transaction },
// // //       );
// // //       if (!txn) throw new NotFoundError("Transaction not found");
// // //       // NEW (multi-branch) - a transaction is reversible only from the
// // //       // branch where it actually happened (txn.locationId), not by
// // //       // whichever branch the card's customer happens to be a "home"
// // //       // member of. A tenant_super_admin can still reverse from
// // //       // anywhere. This stops Branch B from reversing a sale that
// // //       // happened at Branch A just because the card is one Branch B
// // //       // also served the same customer on.
// // //       if (
// // //         creator.role !== "tenant_super_admin" &&
// // //         !creator.locationIds.includes(txn.locationId)
// // //       ) {
// // //         throw new ForbiddenError(
// // //           "You can only reverse a transaction that happened at your own branch",
// // //         );
// // //       }
// // //       if (txn.isReversed) {
// // //         throw new BadRequestError("This transaction has already been reversed");
// // //       }
// // //       if (txn.type === "reversal") {
// // //         throw new BadRequestError("A reversal entry can't itself be reversed");
// // //       }
// // //       // NEW - refunds and conversions have their own proof records and their
// // //       // own (same-day, checked) undo path - they can't be undone with the
// // //       // generic reverse, which would add the wrong balances back.
// // //       if (txn.type === "balance_refund" || txn.type === "conversion") {
// // //         throw new BadRequestError(
// // //           txn.type === "balance_refund"
// // //             ? "A card refund can't be reversed here. If it was a mistake, add the amount back with a manager adjustment."
// // //             : "Undo a conversion from the card's conversion history, not from here.",
// // //         );
// // //       }

// // //       const card = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         txn.cardId,
// // //         transaction,
// // //       );
// // //       if (!card) throw new NotFoundError("Card not found");

// // //       const latest = await walletTransactionRepository.findLatestForCard(
// // //         creator.tenantId,
// // //         txn.cardId,
// // //       );
// // //       if (!latest || latest.id !== txn.id) {
// // //         throw new BadRequestError(
// // //           "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
// // //         );
// // //       }

// // //       const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
// // //       const deltaMain = sign * parseFloat(txn.amountMain);
// // //       const deltaBonus = sign * parseFloat(txn.amountBonus);
// // //       const deltaTickets = sign * (txn.amountTickets ?? 0);

// // //       const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
// // //         2,
// // //       );
// // //       const newBonusBalance = (
// // //         parseFloat(card.bonusBalance) + deltaBonus
// // //       ).toFixed(2);
// // //       const newTicketBalance = card.ticketBalance + deltaTickets;

// // //       if (
// // //         Number(newMainBalance) < 0 ||
// // //         Number(newBonusBalance) < 0 ||
// // //         newTicketBalance < 0
// // //       ) {
// // //         throw new BadRequestError(
// // //           "Reversing this would push the card below zero - some of that balance has already been spent.",
// // //         );
// // //       }

// // //       await card.update(
// // //         {
// // //           mainBalance: newMainBalance,
// // //           bonusBalance: newBonusBalance,
// // //           ticketBalance: newTicketBalance,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       await walletTransactionRepository.updateForTenant(
// // //         creator.tenantId,
// // //         txn.id,
// // //         {
// // //           isReversed: true,
// // //           reversedAt: new Date(),
// // //           reversedBy: creator.userId,
// // //           reversalReason: data.reason,
// // //           reversalRemarks: data.remarks ?? null,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       // NEW - reversing a legacy migration / card merge must also RELEASE its
// // //       // claim(s). Otherwise the old card stays "already migrated" for ever and
// // //       // cannot be migrated again to the right customer. The claim is kept as
// // //       // "voided" (never deleted) so the audit trail survives. Runs in the same
// // //       // DB transaction as the reversal. Does nothing for any other txn type.
// // //       if (txn.type === "migration_credit") {
// // //         await LegacyMigrationClaim.update(
// // //           { status: "voided" },
// // //           {
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               walletTransactionId: txn.id,
// // //               status: "active",
// // //             },
// // //             transaction,
// // //           },
// // //         );
// // //       }

// // //       const reversalRow =
// // //         await walletTransactionRepository.createWithinTransaction(
// // //           creator.tenantId,
// // //           {
// // //             cardId: txn.cardId,
// // //             locationId: txn.locationId,
// // //             cashierId: creator.userId,
// // //             type: "reversal",
// // //             amountMain: deltaMain.toFixed(2),
// // //             amountBonus: deltaBonus.toFixed(2),
// // //             amountTickets: deltaTickets,
// // //             discountPct: "0.00",
// // //             finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
// // //             paymentMode: null,
// // //             packageId: txn.packageId ?? null,
// // //             referenceId: `reversal-${txn.id}`,
// // //             balanceAfterMain: newMainBalance,
// // //             balanceAfterBonus: newBonusBalance,
// // //             balanceAfterTickets: newTicketBalance,
// // //           },
// // //           transaction,
// // //         );

// // //       // NEW - OPTIONAL: how the money was handed back to the customer (cash /
// // //       // UPI / card / bank / "never paid"). Not sent => nothing changes, the
// // //       // reversal behaves exactly as it always did.
// // //       let payoutRecord: any = null;
// // //       if ((data as any).payout) {
// // //         payoutRecord = await cardRefundService.recordReversalPayout(
// // //           creator as any,
// // //           txn,
// // //           reversalRow.id,
// // //           (data as any).payout,
// // //           transaction,
// // //         );
// // //       }

// // //       // NEW - a reversed recharge must also take back the VIP it earned (e.g. a
// // //       // mistaken Rs 30,000 recharge). Recomputed from the customer's latest recharge
// // //       // that is STILL valid; a superadmin override ('on'/'off') is left alone.
// // //       if (txn.type === "recharge" && card.customerId) {
// // //         await vipService.recomputeAutoWithinTransaction(
// // //           creator.tenantId,
// // //           card.customerId,
// // //           transaction,
// // //         );
// // //       }

// // //       return {
// // //         transactionId: txn.id,
// // //         reversed: true,
// // //         payout: payoutRecord
// // //           ? {
// // //               id: payoutRecord.id,
// // //               refundNumber: payoutRecord.refundNumber,
// // //               refundMode: payoutRecord.refundMode,
// // //               amount: Number(payoutRecord.amount),
// // //             }
// // //           : null,
// // //         newMainBalance,
// // //         newBonusBalance,
// // //         newTicketBalance,
// // //       };
// // //     });
// // //   }

// // //   // NEW - reverse ANY of a card's transactions from today, not just
// // //   // the single most-recent one reverseLastTransaction above is
// // //   // limited to. Real case this exists for: a customer tapped the
// // //   // card 3-4 times by mistake and only wants the 2nd tap undone -
// // //   // reverseLastTransaction can only ever touch the newest entry, so
// // //   // it can't do that at all.
// // //   //
// // //   // CHANGED - this used to also cascade-reverse every other
// // //   // transaction that happened on the card AFTER the target, today,
// // //   // automatically. That's deliberately gone now: this reverses ONLY
// // //   // the one transaction it's asked to, full stop. Every one of
// // //   // today's transactions shows its own independent "reverse" option
// // //   // on the frontend, and the manager picks each one by hand - never
// // //   // an automatic chain of reversals the manager didn't explicitly
// // //   // ask for. Reversing out of order is still safe math-wise (the
// // //   // balance delta is just added back, same as reverseLastTransaction
// // //   // does for the newest entry) - only the stored balanceAfter* on
// // //   // later rows becomes a historical snapshot rather than "still the
// // //   // live balance", which is fine, it's audit trail, not the balance
// // //   // itself.
// // //   //
// // //   // Deliberately TODAY-only (IST) - once a day has passed this must
// // //   // stay exactly as locked as reverseLastTransaction already is; a
// // //   // closed day is never easier to undo than an open one.
// // //   async reverseTransactionCascade(
// // //     creator: CreatorContext,
// // //     transactionId: string,
// // //     data: ReverseTransactionDTO,
// // //   ) {
// // //     // NEW - recording how the money was handed back needs the
// // //     // "cards.refund" permission. A plain reversal (no payout) is untouched.
// // //     if ((data as any).payout) {
// // //       await cardRefundService.assertCanRecordPayout(creator);
// // //     }
// // //     return sequelize.transaction(async (transaction) => {
// // //       const txn = await walletTransactionRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         transactionId,
// // //         { transaction },
// // //       );
// // //       if (!txn) throw new NotFoundError("Transaction not found");
// // //       // NEW (multi-branch) - same own-branch-only rule as
// // //       // reverseLastTransaction above: reversal is scoped to the
// // //       // branch where the transaction happened, not the card's home
// // //       // branch. tenant_super_admin is exempt.
// // //       if (
// // //         creator.role !== "tenant_super_admin" &&
// // //         !creator.locationIds.includes(txn.locationId)
// // //       ) {
// // //         throw new ForbiddenError(
// // //           "You can only reverse a transaction that happened at your own branch",
// // //         );
// // //       }
// // //       if (txn.isReversed) {
// // //         throw new BadRequestError("This transaction has already been reversed");
// // //       }
// // //       if (txn.type === "reversal") {
// // //         throw new BadRequestError("A reversal entry can't itself be reversed");
// // //       }
// // //       // NEW - refunds and conversions have their own proof records and their
// // //       // own (same-day, checked) undo path - they can't be undone with the
// // //       // generic reverse, which would add the wrong balances back.
// // //       if (txn.type === "balance_refund" || txn.type === "conversion") {
// // //         throw new BadRequestError(
// // //           txn.type === "balance_refund"
// // //             ? "A card refund can't be reversed here. If it was a mistake, add the amount back with a manager adjustment."
// // //             : "Undo a conversion from the card's conversion history, not from here.",
// // //         );
// // //       }

// // //       const todayStart = istStart(istTodayISO());
// // //       if (new Date(txn.createdAt) < todayStart) {
// // //         throw new BadRequestError(
// // //           "Only today's transactions can be reversed this way - once a day has passed, it's locked.",
// // //         );
// // //       }

// // //       const card = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         txn.cardId,
// // //         transaction,
// // //       );
// // //       if (!card) throw new NotFoundError("Card not found");

// // //       const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
// // //       const deltaMain = sign * parseFloat(txn.amountMain);
// // //       const deltaBonus = sign * parseFloat(txn.amountBonus);
// // //       const deltaTickets = sign * (txn.amountTickets ?? 0);

// // //       const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
// // //         2,
// // //       );
// // //       const newBonusBalance = (
// // //         parseFloat(card.bonusBalance) + deltaBonus
// // //       ).toFixed(2);
// // //       const newTicketBalance = card.ticketBalance + deltaTickets;

// // //       if (
// // //         Number(newMainBalance) < 0 ||
// // //         Number(newBonusBalance) < 0 ||
// // //         newTicketBalance < 0
// // //       ) {
// // //         throw new BadRequestError(
// // //           "Reversing this would push the card below zero - some of that balance has already been spent.",
// // //         );
// // //       }

// // //       // NEW - a package sale also gave the card PLAY TIME (and a
// // //       // customer_packages record). Reversing only the money used to leave
// // //       // that time on the card, so a wrongly sold package could still be
// // //       // played. Take the time back and cancel the package record in the same
// // //       // DB transaction. Never touches anything but a package sale's own row.
// // //       let newTimePlayBalance = card.timePlayBalance;
// // //       if (txn.type === "recharge" && txn.packageId) {
// // //         const around = 60_000;
// // //         const sold = await CustomerPackage.findOne({
// // //           where: {
// // //             tenantId: creator.tenantId,
// // //             cardId: txn.cardId,
// // //             packageId: txn.packageId,
// // //             status: "active",
// // //             createdAt: {
// // //               [Op.between]: [
// // //                 new Date(new Date(txn.createdAt).getTime() - around),
// // //                 new Date(new Date(txn.createdAt).getTime() + around),
// // //               ],
// // //             },
// // //           },
// // //           order: [["createdAt", "DESC"]],
// // //           transaction,
// // //         });
// // //         if (sold) {
// // //           const giveBack = parseFloat(sold.durationHours ?? "0");
// // //           if (giveBack > 0) {
// // //             newTimePlayBalance = Math.max(
// // //               0,
// // //               parseFloat(card.timePlayBalance ?? "0") - giveBack,
// // //             ).toFixed(2);
// // //           }
// // //           await sold.update({ status: "cancelled" } as any, { transaction });
// // //         }
// // //       }

// // //       await card.update(
// // //         {
// // //           mainBalance: newMainBalance,
// // //           bonusBalance: newBonusBalance,
// // //           ticketBalance: newTicketBalance,
// // //           timePlayBalance: newTimePlayBalance,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       await walletTransactionRepository.updateForTenant(
// // //         creator.tenantId,
// // //         txn.id,
// // //         {
// // //           isReversed: true,
// // //           reversedAt: new Date(),
// // //           reversedBy: creator.userId,
// // //           reversalReason: data.reason,
// // //           reversalRemarks: data.remarks ?? null,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       // NEW - reversing a legacy migration / card merge must also RELEASE its
// // //       // claim(s). Otherwise the old card stays "already migrated" for ever and
// // //       // cannot be migrated again to the right customer. The claim is kept as
// // //       // "voided" (never deleted) so the audit trail survives. Runs in the same
// // //       // DB transaction as the reversal. Does nothing for any other txn type.
// // //       if (txn.type === "migration_credit") {
// // //         await LegacyMigrationClaim.update(
// // //           { status: "voided" },
// // //           {
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               walletTransactionId: txn.id,
// // //               status: "active",
// // //             },
// // //             transaction,
// // //           },
// // //         );
// // //       }

// // //       const reversalRow =
// // //         await walletTransactionRepository.createWithinTransaction(
// // //           creator.tenantId,
// // //           {
// // //             cardId: txn.cardId,
// // //             locationId: txn.locationId,
// // //             cashierId: creator.userId,
// // //             type: "reversal",
// // //             amountMain: deltaMain.toFixed(2),
// // //             amountBonus: deltaBonus.toFixed(2),
// // //             amountTickets: deltaTickets,
// // //             discountPct: "0.00",
// // //             finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
// // //             paymentMode: null,
// // //             packageId: txn.packageId ?? null,
// // //             referenceId: `reversal-${txn.id}`,
// // //             balanceAfterMain: newMainBalance,
// // //             balanceAfterBonus: newBonusBalance,
// // //             balanceAfterTickets: newTicketBalance,
// // //           },
// // //           transaction,
// // //         );

// // //       // NEW - OPTIONAL: how the money was handed back to the customer (cash /
// // //       // UPI / card / bank / "never paid"). Not sent => nothing changes, the
// // //       // reversal behaves exactly as it always did.
// // //       let payoutRecord: any = null;
// // //       if ((data as any).payout) {
// // //         payoutRecord = await cardRefundService.recordReversalPayout(
// // //           creator as any,
// // //           txn,
// // //           reversalRow.id,
// // //           (data as any).payout,
// // //           transaction,
// // //         );
// // //       }

// // //       // NEW - a reversed recharge must also take back the VIP it earned (e.g. a
// // //       // mistaken Rs 30,000 recharge). Recomputed from the customer's latest recharge
// // //       // that is STILL valid; a superadmin override ('on'/'off') is left alone.
// // //       if (txn.type === "recharge" && card.customerId) {
// // //         await vipService.recomputeAutoWithinTransaction(
// // //           creator.tenantId,
// // //           card.customerId,
// // //           transaction,
// // //         );
// // //       }

// // //       return {
// // //         transactionId: txn.id,
// // //         reversed: true,
// // //         payout: payoutRecord
// // //           ? {
// // //               id: payoutRecord.id,
// // //               refundNumber: payoutRecord.refundNumber,
// // //               refundMode: payoutRecord.refundMode,
// // //               amount: Number(payoutRecord.amount),
// // //             }
// // //           : null,
// // //         // Kept for frontend compatibility (CashierPOS reads
// // //         // alsoReversed) - always empty now since this no longer
// // //         // cascades. Every other today transaction on this card is
// // //         // untouched and still shows its own independent reverse option.
// // //         alsoReversed: [] as string[],
// // //         newMainBalance,
// // //         newBonusBalance,
// // //         newTicketBalance,
// // //       };
// // //     });
// // //   }

// // //   async addTickets(
// // //     creator: CreatorContext,
// // //     cardId: string,
// // //     data: AddTicketsDTO,
// // //   ) {
// // //     await this.assertLocationAllowed(creator, data.locationId);

// // //     const referenceId = data.referenceId ?? uuidv4();
// // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // //       creator.tenantId,
// // //       referenceId,
// // //     );
// // //     if (alreadyProcessed) {
// // //       throw new ConflictError(
// // //         `Transaction "${referenceId}" was already processed - not applying it twice`,
// // //       );
// // //     }

// // //     const result = await sequelize.transaction(async (transaction) => {
// // //       const card = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         cardId,
// // //         transaction,
// // //       );
// // //       if (!card) throw new NotFoundError("Card not found");
// // //       if (card.status !== "active") {
// // //         throw new BadRequestError(`Card is ${card.status}, cannot add tickets`);
// // //       }
// // //       if (!card.customerId) {
// // //         throw new BadRequestError("This card isn't linked to a customer");
// // //       }

// // //       const newTicketBalance = card.ticketBalance + data.amountTickets;

// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         cardId,
// // //         { ticketBalance: newTicketBalance, lastPunchAt: new Date() } as any,
// // //         { transaction },
// // //       );

// // //       const receiptNumber =
// // //         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           transaction,
// // //         );

// // //       const tx = await walletTransactionRepository.createWithinTransaction(
// // //         creator.tenantId,
// // //         {
// // //           cardId,
// // //           locationId: data.locationId,
// // //           cashierId: creator.userId,
// // //           type: "ticket_credit",
// // //           amountMain: "0.00",
// // //           amountBonus: "0.00",
// // //           amountTickets: data.amountTickets,
// // //           discountPct: "0.00",
// // //           finalAmount: "0.00",
// // //           paymentMode: null,
// // //           packageId: null,
// // //           referenceId,
// // //           receiptNumber,
// // //           balanceAfterMain: card.mainBalance,
// // //           balanceAfterBonus: card.bonusBalance,
// // //           balanceAfterTickets: newTicketBalance,
// // //         },
// // //         transaction,
// // //       );

// // //       return { card, tx, newTicketBalance, receiptNumber };
// // //     });

// // //     return {
// // //       transactionId: result.tx.id,
// // //       cardId: result.card.id,
// // //       rfidUid: result.card.rfidUid,
// // //       ticketsAdded: data.amountTickets,
// // //       newTicketBalance: result.newTicketBalance,
// // //       receiptNumber: result.receiptNumber,
// // //     };
// // //   }

// // //   private async assertLocationAllowed(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //   ) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only issue cards at your own branch");
// // //     }
// // //   }

// // //   private defaultExpireDate(): string {
// // //     const date = new Date();
// // //     date.setFullYear(date.getFullYear() + 1);
// // //     return date.toISOString().slice(0, 10);
// // //   }

// // //   private toSummary(card: Card) {
// // //     return {
// // //       id: card.id,
// // //       customerId: card.customerId,
// // //       rfidUid: card.rfidUid,
// // //       mainBalance: card.mainBalance,
// // //       bonusBalance: card.bonusBalance,
// // //       ticketBalance: card.ticketBalance,
// // //       timePlayBalance: card.timePlayBalance,
// // //       status: card.status,
// // //       expireDate: card.expireDate,
// // //       lastPunchAt: card.lastPunchAt,
// // //       cardType: card.cardType, // NEW
// // //       expiresAt: card.expiresAt, // NEW
// // //       partyLabel: card.partyLabel, // NEW
// // //       customerPackageId: card.customerPackageId, // NEW
// // //       categoryId: card.categoryId, // NEW (Card Categories, final phase)
// // //     };
// // //   }

// // //   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
// // //     // NEW - a cashier tapping a Game Card (master/technician/
// // //     // soft_play_exit/party) used to see only its label, type and
// // //     // expiry - no way to tell "kitne games/counts bache hain" without
// // //     // leaving the till and opening the separate Game Cards admin
// // //     // page. For any non-"customer" card, this now also loads its
// // //     // active CardGameEntitlement rows (same query shape
// // //     // listGameCards already uses), so the exact same tap that shows
// // //     // balance for a money card now shows remaining plays per device
// // //     // for a Game Card - no second lookup needed at the counter.
// // //     const [customer, location, entitlements] = await Promise.all([
// // //       card.customerId
// // //         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
// // //         : Promise.resolve(null),
// // //       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
// // //       card.cardType !== "customer"
// // //         ? CardGameEntitlement.findAll({
// // //             where: { tenantId, cardId: card.id, isActive: true },
// // //             include: [
// // //               { model: Device, as: "Device", attributes: ["id", "name"] },
// // //             ],
// // //           })
// // //         : Promise.resolve([]),
// // //     ]);

// // //     return {
// // //       ...this.toSummary(card),
// // //       customerName: customer?.name ?? null,
// // //       customerPhone: customer?.phone ?? null,
// // //       // NEW - the till's "Edit customer" modal only ever showed
// // //       // name/phone to edit because DOB never made it into this
// // //       // response at all (updateCustomer has always accepted it -
// // //       // updateCustomerSchema is createCustomerSchema.partial() - this
// // //       // was purely a missing field on the READ side). customer?.dob
// // //       // is a DATEONLY string already shaped "YYYY-MM-DD", exactly
// // //       // what an <input type="date"> wants.
// // //       customerDob: customer?.dob ?? null,
// // //       isVip: customer?.isVip ?? false,
// // //       locationId: card.issuedLocationId,
// // //       locationName: location?.name ?? null,
// // //       // NEW - [] for a "customer" card (no entitlements exist for
// // //       // those at all) so the frontend never has to distinguish
// // //       // "not fetched" from "genuinely none". deviceId: null means
// // //       // "every device" (master cards) - remaining is null there too,
// // //       // since maxPlays itself is null/unlimited for that row.
// // //       gameEntitlements: (entitlements as any[]).map((e) => ({
// // //         deviceId: e.deviceId,
// // //         deviceName: e.deviceId
// // //           ? (e.Device?.name ?? "Unknown device")
// // //           : "All games",
// // //         maxPlays: e.maxPlays,
// // //         playsUsed: e.playsUsed,
// // //         remaining:
// // //           e.maxPlays === null || e.maxPlays === undefined
// // //             ? null
// // //             : Math.max(0, e.maxPlays - e.playsUsed),
// // //       })),
// // //     };
// // //   }
// // //   // SUPERSEDED (Card Categories, final phase) - reads the OLD generic
// // //   // pool, which card creation/reissue no longer draws from (see
// // //   // reserveCardStockWithinTransaction's comment above). Left as-is -
// // //   // not deleted, not rewired - since it's a read-only status check
// // //   // some existing dashboard may still call; the real per-category
// // //   // numbers now live behind GET /card-categories and
// // //   // GET /card-categories/available (cardCategoryService.listCategories
// // //   // / listAvailableForLocation).
// // //   async getCardStockStatus(creator: CreatorContext, locationId: string) {
// // //     const item = await InventoryItem.findOne({
// // //       where: { tenantId: creator.tenantId, locationId, isCardStock: true },
// // //     });
// // //     if (!item) {
// // //       return {
// // //         configured: false,
// // //         remaining: null,
// // //         itemName: null,
// // //         lowStock: false,
// // //         outOfStock: false,
// // //       };
// // //     }
// // //     return {
// // //       configured: true,
// // //       remaining: item.stockQty,
// // //       itemName: item.name,
// // //       lowStock: item.stockQty <= item.reorderLevel,
// // //       outOfStock: item.stockQty <= 0,
// // //     };
// // //   }

// // //   // FIXED - the actual bug from the pagination audit. This was a bare
// // //   // findAll() with no limit/offset - every reset log the tenant has
// // //   // ever had, every time. findAndCountAll now does the real limiting.
// // //   async getCardResetHistory(
// // //     creator: CreatorContext,
// // //     filters: { cardId?: string; page?: number; pageSize?: number } = {},
// // //   ) {
// // //     const cardWhere: any = {};
// // //     if (filters.cardId) {
// // //       cardWhere.id = filters.cardId;
// // //     }

// // //     // CHANGED (multi-branch) - a reset log now records WHERE it
// // //     // actually happened (CardResetLog.locationId, filled in by
// // //     // resetCard() above). For non-super-admin, a row is visible if
// // //     // EITHER that's the branch it was reset at, OR (for rows from
// // //     // before this column existed, where locationId is null) it's the
// // //     // card's own home branch - the same fallback getCardResetHistory
// // //     // always used. So a branch sees every reset it actually performed,
// // //     // plus its own cards' pre-migration history that has no other way
// // //     // to be attributed.
// // //     const logWhere: any = { tenantId: creator.tenantId };
// // //     if (creator.role !== "tenant_super_admin") {
// // //       logWhere[Op.or as any] = [
// // //         { locationId: { [Op.in]: creator.locationIds } },
// // //         {
// // //           locationId: null,
// // //           "$Card.issued_location_id$": { [Op.in]: creator.locationIds },
// // //         },
// // //       ];
// // //     }

// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     const { rows: logs, count } = await CardResetLog.findAndCountAll({
// // //       where: logWhere,
// // //       include: [
// // //         {
// // //           model: Card,
// // //           where: Object.keys(cardWhere).length ? cardWhere : undefined,
// // //           required: true,
// // //           include: [{ model: Location }],
// // //         },
// // //         { model: Customer },
// // //         { model: User, as: "resetter" },
// // //         // NEW (multi-branch) - the branch this specific reset was
// // //         // performed at, separate from the card's own home branch
// // //         // (Card.Location above).
// // //         { model: Location },
// // //       ],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //       distinct: true,
// // //       subQuery: false,
// // //     });

// // //     const results = logs.map((log: any) => ({
// // //       id: log.id,
// // //       cardId: log.cardId,
// // //       rfidUid: log.Card?.rfidUid ?? null,
// // //       branchId: log.Card?.issuedLocationId ?? null,
// // //       branchName: log.Card?.Location?.name ?? null,
// // //       resetAtLocationId: log.locationId ?? null,
// // //       resetAtLocationName: log.Location?.name ?? null,
// // //       previousCustomerId: log.previousCustomerId,
// // //       previousCustomerName: log.Customer?.name ?? "Deleted customer",
// // //       previousCustomerPhone: log.Customer?.phone ?? null,
// // //       resetByUserId: log.resetBy,
// // //       resetByName: log.resetter?.name ?? null,
// // //       reason: log.reason,
// // //       remarks: log.remarks,
// // //       mainBalanceAtReset: Number(log.mainBalanceAtReset),
// // //       bonusBalanceAtReset: Number(log.bonusBalanceAtReset),
// // //       ticketBalanceAtReset: log.ticketBalanceAtReset,
// // //       resetAt: log.createdAt,
// // //     }));

// // //     return {
// // //       logs: results,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   async listActiveCardsForBranchCache(
// // //     creator: CreatorContext,
// // //     locationId: string,
// // //     updatedSince?: string,
// // //   ) {
// // //     await this.assertLocationAllowed(creator, locationId);

// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       issuedLocationId: locationId,
// // //     };

// // //     if (updatedSince) {
// // //       where.updatedAt = { [Op.gt]: new Date(updatedSince) };
// // //     } else {
// // //       where.status = "active";
// // //     }

// // //     const cards = await Card.findAll({
// // //       where,
// // //       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
// // //       attributes: [
// // //         "id",
// // //         "rfidUid",
// // //         "customerId",
// // //         "mainBalance",
// // //         "bonusBalance",
// // //         "ticketBalance",
// // //         "timePlayBalance",
// // //         "status",
// // //         "issuedLocationId",
// // //         "updatedAt",
// // //       ],
// // //     });

// // //     return cards.map((card: any) => ({
// // //       rfidUid: card.rfidUid,
// // //       cardId: card.id,
// // //       customerId: card.customerId,
// // //       customerName: card.Customer?.name ?? null,
// // //       customerPhone: card.Customer?.phone ?? null,
// // //       mainBalance: card.mainBalance,
// // //       bonusBalance: card.bonusBalance,
// // //       ticketBalance: card.ticketBalance,
// // //       timePlayBalance: card.timePlayBalance,
// // //       status: card.status,
// // //       locationId: card.issuedLocationId,
// // //     }));
// // //   }

// // //   async editPaymentMode(
// // //     creator: CreatorContext,
// // //     transactionId: string,
// // //     data: EditPaymentModeDTO,
// // //   ) {
// // //     const tx = await WalletTransaction.findOne({
// // //       where: { id: transactionId, tenantId: creator.tenantId },
// // //     });
// // //     if (!tx) throw new NotFoundError("Transaction not found");

// // //     await this.assertLocationAllowed(creator, tx.locationId);

// // //     // NEW - a card refund / conversion has its own proof record (refund or
// // //     // conversion number, drawer entry). Changing its payment mode here would
// // //     // leave that record and the drawer disagreeing, so it is never editable.
// // //     if (tx.type === "balance_refund" || tx.type === "conversion") {
// // //       throw new BadRequestError(
// // //         "Refunds and conversions can't be edited - they have their own record",
// // //       );
// // //     }
// // //     if (tx.isReversed) {
// // //       throw new BadRequestError(
// // //         "This transaction has already been reversed - there's nothing left to correct",
// // //       );
// // //     }
// // //     // NEW - cashier / store manager can only fix TODAY's payments (IST).
// // //     // A past day's cash drawer / EOD numbers are already closed and
// // //     // reported, so flipping Cash <-> UPI on it would silently break
// // //     // those totals. Same "today only" rule reverseTransactionCascade
// // //     // uses. The super admin is not limited, exactly as before.
// // //     if (creator.role !== "tenant_super_admin") {
// // //       const todayStart = istStart(istTodayISO());
// // //       if (new Date(tx.createdAt) < todayStart) {
// // //         throw new BadRequestError(
// // //           "A payment mode can only be corrected on the same day it was taken. Ask the super admin for older entries.",
// // //         );
// // //       }
// // //     }
// // //     if (tx.paymentMode === "MIXED") {
// // //       throw new BadRequestError(
// // //         "Split payments can't be corrected here - reverse this transaction and record it again instead",
// // //       );
// // //     }
// // //     if (!tx.paymentMode) {
// // //       throw new BadRequestError(
// // //         "This transaction has no payment mode to correct",
// // //       );
// // //     }
// // //     if (tx.paymentMode === data.newPaymentMode) {
// // //       throw new BadRequestError(
// // //         `This transaction is already recorded as ${data.newPaymentMode}`,
// // //       );
// // //     }

// // //     await tx.update({
// // //       originalPaymentMode: tx.originalPaymentMode ?? tx.paymentMode,
// // //       paymentMode: data.newPaymentMode,
// // //       paymentModeEditedBy: creator.userId,
// // //       paymentModeEditedAt: new Date(),
// // //       paymentModeEditReason: data.reason,
// // //     } as any);

// // //     return tx;
// // //   }
// // //   // NEW - creates a master/technician/soft_play_exit/party card. No
// // //   // customer, no money - deliberately mirrors issueCard()'s shape
// // //   // (locationId + rfidUid checks) but skips reserveCardStockWithinTransaction
// // //   // and everything money-related, since none of that applies here.
// // //   // async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
// // //   //   await this.assertLocationAllowed(creator, data.locationId);

// // //   //   const rfidTaken = await cardRepository.isRfidTaken(
// // //   //     creator.tenantId,
// // //   //     data.rfidUid,
// // //   //   );
// // //   //   if (rfidTaken) {
// // //   //     throw new ConflictError(
// // //   //       `RFID "${data.rfidUid}" is already registered to a card`,
// // //   //     );
// // //   //   }

// // //   //   const expiresAt =
// // //   //     data.cardType === "party" && data.validForMinutes
// // //   //       ? new Date(Date.now() + data.validForMinutes * 60_000)
// // //   //       : null;

// // //   //   const card = await sequelize.transaction(async (transaction) => {
// // //   //     const created = await cardRepository.createForTenant(
// // //   //       creator.tenantId,
// // //   //       {
// // //   //         customerId: null,
// // //   //         issuedLocationId: data.locationId,
// // //   //         rfidUid: data.rfidUid,
// // //   //         cardType: data.cardType,
// // //   //         expiresAt,
// // //   //         partyLabel: data.partyLabel ?? null,
// // //   //         customerPackageId: data.customerPackageId ?? null, // NEW
// // //   //         mainBalance: "0.00",
// // //   //         bonusBalance: "0.00",
// // //   //         status: "active",
// // //   //         assignedAt: new Date(),
// // //   //         legacyGuid: null,
// // //   //       } as any,
// // //   //       { transaction },
// // //   //     );

// // //   //     // "master" always gets a single "every device" row. Everyone
// // //   //     // else gets exactly what was selected.
// // //   //     const entitlements =
// // //   //       data.cardType === "master"
// // //   //         ? [{ deviceId: null, maxPlays: undefined }]
// // //   //         : (data.devices ?? []).map((d) => ({
// // //   //             deviceId: d.deviceId,
// // //   //             maxPlays: d.maxPlays,
// // //   //           }));

// // //   //     await cardGameEntitlementRepository.createManyForCard(
// // //   //       creator.tenantId,
// // //   //       created.id,
// // //   //       entitlements,
// // //   //       transaction,
// // //   //     );

// // //   //     return created;
// // //   //   });

// // //   //   return this.toSummary(card);
// // //   // }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // FIXED (Phase C) - the actual per-card issuance logic, now its own
// // //   // method so party.service.ts can call it N times inside ONE shared
// // //   // transaction (issuing every card of a party atomically - if card
// // //   // #7 of 10 fails, none of the 10 are left half-created) instead of
// // //   // duplicating this logic. Takes an existing transaction rather than
// // //   // starting its own - issueGameCard() below wraps it in one for the
// // //   // single-card case, exactly as before.
// // //   //
// // //   // Also fixes a real, confirmed bug while refactoring:
// // //   // customerPackageId was accepted by issueGameCardSchema and
// // //   // documented as "links this card back to the CustomerPackage it
// // //   // belongs to" - but the actual create/update payload never included
// // //   // it, so every card's customerPackageId silently stayed NULL
// // //   // regardless of what was passed. Now genuinely saved, alongside the
// // //   // new partyId (Phase C).
// // //   // ══════════════════════════════════════════════════════════════
// // //   async issueGameCardWithinTransaction(
// // //     creator: CreatorContext,
// // //     data: IssueGameCardDTO & { partyId?: string | null },
// // //     transaction: Transaction,
// // //   ): Promise<Card> {
// // //     // NEW - if this RFID already exists but is "unassigned" (a card
// // //     // that went through resetCard/recycleLostCard, or was itself a
// // //     // decommissioned Game Card), it's a blank slate - reuse the same
// // //     // physical card instead of rejecting the tap. Only a genuinely
// // //     // in-use RFID (any status other than unassigned) is a real
// // //     // conflict.
// // //     const existing = await cardRepository.findByRfidForTenant(
// // //       creator.tenantId,
// // //       data.rfidUid,
// // //     );
// // //     if (existing && existing.status !== "unassigned") {
// // //       throw new ConflictError(
// // //         `RFID "${data.rfidUid}" is already in use (status: ${existing.status})`,
// // //       );
// // //     }

// // //     const expiresAt =
// // //       data.cardType === "party" && data.validForMinutes
// // //         ? new Date(Date.now() + data.validForMinutes * 60_000)
// // //         : null;

// // //     let cardRow: Card;

// // //     if (existing) {
// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         existing.id,
// // //         {
// // //           customerId: null,
// // //           issuedLocationId: data.locationId,
// // //           cardType: data.cardType,
// // //           expiresAt,
// // //           partyLabel: data.partyLabel ?? null,
// // //           customerPackageId: data.customerPackageId ?? null,
// // //           partyId: data.partyId ?? null,
// // //           status: "active",
// // //           assignedAt: new Date(),
// // //           // FIXED - a reused card must start clean: nothing left over
// // //           // from its previous life (tickets, time-play, last tap ...)
// // //           ticketBalance: 0,
// // //           timePlayBalance: "0.00",
// // //           lastPunchAt: null,
// // //           expireDate: null,
// // //           previousCardId: null,
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       // Defensive - clears any leftover entitlements from a
// // //       // previous life as a different Game Card, so it starts clean.
// // //       await cardGameEntitlementRepository.deactivateAllForCard(
// // //         creator.tenantId,
// // //         existing.id,
// // //         transaction,
// // //       );
// // //       cardRow = existing;
// // //     } else {
// // //       cardRow = await cardRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           customerId: null,
// // //           issuedLocationId: data.locationId,
// // //           rfidUid: data.rfidUid,
// // //           cardType: data.cardType,
// // //           expiresAt,
// // //           partyLabel: data.partyLabel ?? null,
// // //           customerPackageId: data.customerPackageId ?? null,
// // //           partyId: data.partyId ?? null,
// // //           mainBalance: "0.00",
// // //           bonusBalance: "0.00",
// // //           status: "active",
// // //           assignedAt: new Date(),
// // //           legacyGuid: null,
// // //         } as any,
// // //         { transaction },
// // //       );
// // //     }

// // //     const entitlements =
// // //       data.cardType === "master"
// // //         ? [{ deviceId: null, maxPlays: undefined }]
// // //         : (data.devices ?? []).map((d) => ({
// // //             deviceId: d.deviceId,
// // //             maxPlays: d.maxPlays,
// // //           }));

// // //     await cardGameEntitlementRepository.createManyForCard(
// // //       creator.tenantId,
// // //       cardRow.id,
// // //       entitlements,
// // //       transaction,
// // //     );
// // //     if (data.cardType === "party") {
// // //       await PartyCardAssignment.create(
// // //         {
// // //           tenantId: creator.tenantId,
// // //           cardId: cardRow.id,
// // //           partyId: data.partyId ?? null,
// // //           rfidUid: cardRow.rfidUid,
// // //           partyLabel: data.partyLabel ?? null,
// // //           locationId: data.locationId,
// // //           assignedBy: creator.userId,
// // //           expiresAt,
// // //         },
// // //         { transaction },
// // //       );
// // //     }

// // //     return cardRow;
// // //   }

// // //   async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
// // //     await this.assertLocationAllowed(creator, data.locationId);
// // //     const card = await sequelize.transaction((transaction) =>
// // //       this.issueGameCardWithinTransaction(creator, data, transaction),
// // //     );
// // //     return this.toSummary(card);
// // //   }
// // //   // NEW - replaces a technician or party card's device list in place.
// // //   // Does NOT touch expiresAt/partyLabel - a technician card never had
// // //   // either, and a party card mid-party keeps its existing time window
// // //   // unless resetPartyCard() below is used instead.
// // //   // NEW - replaces a technician or party card's device list in place.
// // //   // Does NOT touch expiresAt/partyLabel - a technician card never had
// // //   // either, and a party card mid-party keeps its existing time window
// // //   // unless resetPartyCard() below is used instead.
// // //   async updateGameCardEntitlements(
// // //     creator: CreatorContext,
// // //     cardId: string,
// // //     data: UpdateGameCardEntitlementsDTO,
// // //   ) {
// // //     const card = await cardRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       cardId,
// // //     );
// // //     if (!card) throw new NotFoundError("Card not found");
// // //     if (card.cardType !== "technician" && card.cardType !== "party") {
// // //       throw new BadRequestError(
// // //         "Only a technician or party card's devices can be edited this way",
// // //       );
// // //     }
// // //     // NEW - a blocked card was blocked on purpose. Editing its device
// // //     // list should never happen silently while it's blocked - unblock
// // //     // it first, a deliberate decision rather than something that
// // //     // slips through an edit.
// // //     if (card.status === "blocked") {
// // //       throw new BadRequestError(
// // //         "This card is blocked - unblock it first before editing its devices",
// // //       );
// // //     }
// // //     await this.assertLocationAllowed(creator, card.issuedLocationId);

// // //     await sequelize.transaction(async (transaction) => {
// // //       await cardGameEntitlementRepository.deactivateAllForCard(
// // //         creator.tenantId,
// // //         cardId,
// // //         transaction,
// // //       );
// // //       await cardGameEntitlementRepository.createManyForCard(
// // //         creator.tenantId,
// // //         cardId,
// // //         data.devices.map((d) => ({
// // //           deviceId: d.deviceId,
// // //           maxPlays: d.maxPlays,
// // //         })),
// // //         transaction,
// // //       );
// // //     });

// // //     return this.toSummary(card);
// // //   }

// // //   // NEW - resets a party card for a brand-new party. Same physical
// // //   // card, everything else fresh: old entitlement rows are deactivated
// // //   // (kept for history, never deleted), new ones inserted, and a new
// // //   // expiresAt window starts counting from right now.
// // //   // NEW - resets a party card for a brand-new party. Same physical
// // //   // card, everything else fresh: old entitlement rows are deactivated
// // //   // (kept for history, never deleted), new ones inserted, and a new
// // //   // expiresAt window starts counting from right now.
// // //   async resetPartyCard(
// // //     creator: CreatorContext,
// // //     cardId: string,
// // //     data: ResetPartyCardDTO,
// // //   ) {
// // //     const card = await cardRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       cardId,
// // //     );
// // //     if (!card) throw new NotFoundError("Card not found");
// // //     if (card.cardType !== "party") {
// // //       throw new BadRequestError("Only a party card can be reset this way");
// // //     }
// // //     // NEW - same reasoning as updateGameCardEntitlements: a blocked
// // //     // card was blocked on purpose. Resetting it for a new party
// // //     // should never silently un-block it - staff must explicitly
// // //     // unblock the card first, a deliberate decision rather than a
// // //     // side-effect of resetting.
// // //     if (card.status === "blocked") {
// // //       throw new BadRequestError(
// // //         "This card is blocked - unblock it first before resetting it for a new party",
// // //       );
// // //     }
// // //     await this.assertLocationAllowed(creator, card.issuedLocationId);

// // //     const expiresAt = new Date(Date.now() + data.validForMinutes * 60_000);

// // //     await sequelize.transaction(async (transaction) => {
// // //       await cardGameEntitlementRepository.deactivateAllForCard(
// // //         creator.tenantId,
// // //         cardId,
// // //         transaction,
// // //       );
// // //       await cardGameEntitlementRepository.createManyForCard(
// // //         creator.tenantId,
// // //         cardId,
// // //         data.devices.map((d) => ({
// // //           deviceId: d.deviceId,
// // //           maxPlays: d.maxPlays,
// // //         })),
// // //         transaction,
// // //       );
// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         cardId,
// // //         {
// // //           expiresAt,
// // //           partyLabel: data.partyLabel ?? card.partyLabel,
// // //           status: "active", // safe now - blocked cards rejected above
// // //           // FIXED - "reset for a new party" must give a fresh card, not
// // //           // the previous party's leftover tickets / time-play
// // //           ticketBalance: 0,
// // //           timePlayBalance: "0.00",
// // //           lastPunchAt: null,
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       await PartyCardAssignment.create(
// // //         {
// // //           tenantId: creator.tenantId,
// // //           cardId,
// // //           rfidUid: card.rfidUid,
// // //           partyLabel: data.partyLabel ?? card.partyLabel,
// // //           locationId: card.issuedLocationId,
// // //           assignedBy: creator.userId,
// // //           expiresAt,
// // //         },
// // //         { transaction },
// // //       );
// // //     });

// // //     return { cardId, expiresAt, status: "reset" };
// // //   }
// // //   // NEW - the Game Card usage report. Every play/tap on a master,
// // //   // technician, soft_play_exit, or party card - potentially a LOT of
// // //   // rows for a busy master card, so this is properly paginated (same
// // //   // pattern as getCardResetHistory above), with the full detail
// // //   // needed to actually make sense of a row: which card, what type,
// // //   // which device it was used on, which branch, and when.
// // //   // async getGameCardUsageReport(
// // //   //   creator: CreatorContext,
// // //   //   filters: {
// // //   //     cardType?: "master" | "technician" | "soft_play_exit" | "party";
// // //   //     cardId?: string;
// // //   //     locationId?: string;
// // //   //     startDate?: string;
// // //   //     endDate?: string;
// // //   //     page?: number;
// // //   //     pageSize?: number;
// // //   //   } = {},
// // //   // ) {
// // //   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //   //   const pageSize =
// // //   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //   //   const where: any = {
// // //   //     tenantId: creator.tenantId,
// // //   //     // Everything except "customer" - every row this report is
// // //   //     // actually about.
// // //   //     cardType: {
// // //   //       [Op.in]: ["master", "technician", "soft_play_exit", "party"],
// // //   //     },
// // //   //   };
// // //   //   if (filters.cardType) where.cardType = filters.cardType;
// // //   //   if (filters.cardId) where.cardId = filters.cardId;
// // //   //   if (filters.startDate || filters.endDate) {
// // //   //     where.createdAt = {};
// // //   //     if (filters.startDate)
// // //   //       where.createdAt[Op.gte] = new Date(filters.startDate);
// // //   //     if (filters.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
// // //   //   }

// // //   //   if (creator.role !== "tenant_super_admin") {
// // //   //     where.locationId = { [Op.in]: creator.locationIds };
// // //   //   }
// // //   //   if (
// // //   //     filters.locationId &&
// // //   //     (creator.role === "tenant_super_admin" ||
// // //   //       creator.locationIds.includes(filters.locationId))
// // //   //   ) {
// // //   //     where.locationId = filters.locationId;
// // //   //   }

// // //   //   // Summary always reflects the FULL filtered range, not just the
// // //   //   // current page - same pattern every other report in this
// // //   //   // codebase already follows.
// // //   //   const allMatching = await WalletTransaction.findAll({ where });
// // //   //   const byType = { master: 0, technician: 0, soft_play_exit: 0, party: 0 };
// // //   //   for (const t of allMatching) {
// // //   //     byType[t.cardType as keyof typeof byType] += 1;
// // //   //   }
// // //   //   const summary = { totalUses: allMatching.length, byType };

// // //   //   const total = allMatching.length;
// // //   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));

// // //   //   if (total === 0) {
// // //   //     return {
// // //   //       summary,
// // //   //       rows: [],
// // //   //       pagination: { total: 0, page, pageSize, totalPages: 1 },
// // //   //     };
// // //   //   }

// // //   //   const { rows: txs } = await WalletTransaction.findAndCountAll({
// // //   //     where,
// // //   //     include: [
// // //   //       {
// // //   //         model: Card,
// // //   //         attributes: ["id", "rfidUid", "cardType", "partyLabel", "expiresAt"],
// // //   //       },
// // //   //       { model: Location, attributes: ["id", "name"] },
// // //   //       { model: User, as: "cashier", attributes: ["id", "name"] },
// // //   //     ],
// // //   //     order: [["createdAt", "DESC"]],
// // //   //     limit: pageSize,
// // //   //     offset: (page - 1) * pageSize,
// // //   //     distinct: true,
// // //   //   });

// // //   //   const results = txs.map((t: any) => ({
// // //   //     id: t.id,
// // //   //     cardType: t.cardType,
// // //   //     rfidUid: t.Card?.rfidUid ?? null,
// // //   //     partyLabel: t.Card?.partyLabel ?? null,
// // //   //     branchId: t.locationId,
// // //   //     branchName: t.Location?.name ?? null,
// // //   //     usedAt: t.createdAt,
// // //   //     referenceId: t.referenceId,
// // //   //   }));

// // //   //   return {
// // //   //     summary,
// // //   //     rows: results,
// // //   //     pagination: { total, page, pageSize, totalPages },
// // //   //   };
// // //   // }
// // //   // The Game Card usage report. Every play/tap on a master,
// // //   // technician, soft_play_exit, or party card - potentially a LOT of
// // //   // rows for a busy master card, so this is properly paginated, with
// // //   // the full detail needed to actually make sense of a row: which
// // //   // card, what type, which device/machine it was used on, which
// // //   // branch, and when.
// // //   async getGameCardUsageReport(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       cardType?: "master" | "technician" | "soft_play_exit" | "party";
// // //       cardId?: string;
// // //       locationId?: string;
// // //       startDate?: string;
// // //       endDate?: string;
// // //       page?: number;
// // //       pageSize?: number;
// // //     } = {},
// // //   ) {
// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       cardType: {
// // //         [Op.in]: ["master", "technician", "soft_play_exit", "party"],
// // //       },
// // //     };
// // //     if (filters.cardType) where.cardType = filters.cardType;
// // //     if (filters.cardId) where.cardId = filters.cardId;
// // //     // FIXED - was new Date(filters.startDate)/new Date(filters.endDate),
// // //     // parsed in UTC, not IST. For "today" as endDate specifically, this
// // //     // meant where.createdAt[Op.lte] landed at UTC midnight = 5:30 AM
// // //     // IST THAT SAME DAY - so every tap recorded after 5:30 AM IST today
// // //     // (i.e. almost the entire day, for anyone testing in the evening)
// // //     // was silently excluded from both the summary counts and the row
// // //     // list. This is the exact bug behind "card tap counts not showing" -
// // //     // the data was being written fine, just filtered OUT of the report
// // //     // by a too-early cutoff. Same istStart/istEnd helpers this file
// // //     // already uses elsewhere (getCardsByPartyLabel, etc.), now applied
// // //     // here too.
// // //     if (filters.startDate || filters.endDate) {
// // //       where.createdAt = {};
// // //       if (filters.startDate)
// // //         where.createdAt[Op.gte] = istStart(filters.startDate);
// // //       if (filters.endDate) where.createdAt[Op.lte] = istEnd(filters.endDate);
// // //     }

// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     if (
// // //       filters.locationId &&
// // //       (creator.role === "tenant_super_admin" ||
// // //         creator.locationIds.includes(filters.locationId))
// // //     ) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     // Summary always reflects the FULL filtered range, not just the
// // //     // current page - same pattern every other report in this
// // //     // codebase already follows.
// // //     const allMatching = await WalletTransaction.findAll({ where });
// // //     const byType = { master: 0, technician: 0, soft_play_exit: 0, party: 0 };
// // //     for (const t of allMatching) {
// // //       byType[t.cardType as keyof typeof byType] += 1;
// // //     }
// // //     const summary = { totalUses: allMatching.length, byType };

// // //     const total = allMatching.length;
// // //     const totalPages = Math.max(1, Math.ceil(total / pageSize));

// // //     if (total === 0) {
// // //       return {
// // //         summary,
// // //         rows: [],
// // //         pagination: { total: 0, page, pageSize, totalPages: 1 },
// // //       };
// // //     }

// // //     const { rows: txs } = await WalletTransaction.findAndCountAll({
// // //       where,
// // //       include: [
// // //         {
// // //           model: Card,
// // //           attributes: ["id", "rfidUid", "cardType", "partyLabel", "expiresAt"],
// // //         },
// // //         { model: Location, attributes: ["id", "name"] },
// // //         { model: User, as: "cashier", attributes: ["id", "name"] },
// // //         // NEW - which physical machine this play happened on, so the
// // //         // report can show a device name + machine number per row.
// // //         { model: Device, attributes: ["id", "name", "machineNo"] },
// // //       ],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //       distinct: true,
// // //     });

// // //     const results = txs.map((t: any) => ({
// // //       id: t.id,
// // //       cardType: t.cardType,
// // //       rfidUid: t.Card?.rfidUid ?? null,
// // //       partyLabel: t.Card?.partyLabel ?? null,
// // //       branchId: t.locationId,
// // //       branchName: t.Location?.name ?? null,
// // //       deviceName: t.Device?.name ?? null, // NEW
// // //       machineNo: t.Device?.machineNo ?? null, // NEW
// // //       usedAt: t.createdAt,
// // //       referenceId: t.referenceId,
// // //     }));

// // //     return {
// // //       summary,
// // //       rows: results,
// // //       pagination: { total, page, pageSize, totalPages },
// // //     };
// // //   }
// // //   // NEW - "how many Party Cards were given out for this package sale."
// // //   // A simple count + list - lets a manager confirm "10 kids booked,
// // //   // 10 cards issued" matches, and reprint/reissue a missing one.
// // //   async getCardsForPackage(creator: CreatorContext, customerPackageId: string) {
// // //     const cards = await Card.findAll({
// // //       where: { tenantId: creator.tenantId, customerPackageId },
// // //       order: [["createdAt", "ASC"]],
// // //     });
// // //     return {
// // //       customerPackageId,
// // //       totalCards: cards.length,
// // //       cards: cards.map((c) => this.toSummary(c)),
// // //     };
// // //   }
// // //   // NEW - "kitni cards is party ke liye bani" - queries the
// // //   // permanent assignment log, NOT the live cards table, so it stays
// // //   // accurate even after the physical card has since been reused for
// // //   // a different party or fully decommissioned. Voided rows (a
// // //   // mistake, corrected via voidPartyCardAssignment below) are
// // //   // excluded from the count by default, same as isReversed
// // //   // transactions are already excluded from revenue everywhere else.
// // //   async getCardsByPartyLabel(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       label: string;
// // //       locationId?: string;
// // //       date?: string;
// // //       includeAllDates?: boolean;
// // //       includeVoided?: boolean;
// // //     },
// // //   ) {
// // //     const trimmedLabel = filters.label.trim();
// // //     if (!trimmedLabel) {
// // //       throw new BadRequestError("A label is required to look up cards");
// // //     }

// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       partyLabel: trimmedLabel,
// // //     };
// // //     if (!filters.includeVoided) {
// // //       where.isVoided = false;
// // //     }

// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     if (
// // //       filters.locationId &&
// // //       (creator.role === "tenant_super_admin" ||
// // //         creator.locationIds.includes(filters.locationId))
// // //     ) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     if (!filters.includeAllDates) {
// // //       const dateStr = filters.date ?? istTodayISO();
// // //       const start = istStart(dateStr);
// // //       const end = istEnd(dateStr);
// // //       where.createdAt = { [Op.between]: [start, end] };
// // //     }

// // //     //   const assignments = await PartyCardAssignment.findAll({
// // //     //     where,
// // //     //     order: [["createdAt", "ASC"]],
// // //     //   });

// // //     //   return {
// // //     //     label: trimmedLabel,
// // //     //     totalCards: assignments.length,
// // //     //     cards: assignments.map((a) => ({
// // //     //       id: a.id,
// // //     //       cardId: a.cardId,
// // //     //       rfidUid: a.rfidUid,
// // //     //       partyLabel: a.partyLabel,
// // //     //       expiresAt: a.expiresAt,
// // //     //       assignedAt: a.createdAt,
// // //     //       isVoided: a.isVoided,
// // //     //       voidReason: a.voidReason,
// // //     //     })),
// // //     //   };
// // //     // }
// // //     const assignments = await PartyCardAssignment.findAll({
// // //       where,
// // //       order: [["createdAt", "ASC"]],
// // //     });

// // //     // NEW - the actual fix for "decommissioned status disappears on
// // //     // reopen". This used to only carry the assignment's OWN history
// // //     // (label, voided-or-not) - never the physical card's CURRENT
// // //     // live status. So "is this card decommissioned" had nowhere real
// // //     // to come from, and the frontend had to track it in throwaway
// // //     // local state that reset every time the modal was reopened. One
// // //     // batch lookup of the actual Card rows fixes that permanently.
// // //     const cardIds = [...new Set(assignments.map((a) => a.cardId))];
// // //     const liveCards = cardIds.length
// // //       ? await Card.findAll({
// // //           where: { id: cardIds, tenantId: creator.tenantId },
// // //           attributes: ["id", "cardType", "status"],
// // //         })
// // //       : [];
// // //     const liveCardById = new Map(liveCards.map((c) => [c.id, c]));

// // //     return {
// // //       label: trimmedLabel,
// // //       totalCards: assignments.length,
// // //       cards: assignments.map((a) => {
// // //         const liveCard = liveCardById.get(a.cardId);
// // //         return {
// // //           id: a.id,
// // //           cardId: a.cardId,
// // //           rfidUid: a.rfidUid,
// // //           partyLabel: a.partyLabel,
// // //           expiresAt: a.expiresAt,
// // //           assignedAt: a.createdAt,
// // //           isVoided: a.isVoided,
// // //           voidReason: a.voidReason,
// // //           // NEW - the card's REAL current state, straight from the
// // //           // cards table, not inferred or remembered client-side.
// // //           isDecommissioned: liveCard ? liveCard.cardType === "customer" : true,
// // //           liveCardStatus: liveCard?.status ?? null,
// // //         };
// // //       }),
// // //     };
// // //   }

// // //   // NEW - marks one assignment as a mistake (an accidental
// // //   // double-tap, a wrong count) without deleting the row - exactly
// // //   // the isReversed pattern already used on wallet_transactions. The
// // //   // physical card itself is untouched here (still active, still
// // //   // usable) - this only corrects the PARTY BOOKING COUNT. If the
// // //   // card itself also needs freeing up, decommissionGameCard handles
// // //   // that separately.
// // //   async voidPartyCardAssignment(
// // //     creator: CreatorContext,
// // //     assignmentId: string,
// // //     reason: string,
// // //   ) {
// // //     const assignment = await PartyCardAssignment.findOne({
// // //       where: { id: assignmentId, tenantId: creator.tenantId },
// // //     });
// // //     if (!assignment) {
// // //       throw new NotFoundError("Assignment record not found");
// // //     }
// // //     await this.assertLocationAllowed(creator, assignment.locationId);

// // //     if (assignment.isVoided) {
// // //       throw new BadRequestError("This assignment is already voided");
// // //     }

// // //     await assignment.update({
// // //       isVoided: true,
// // //       voidedAt: new Date(),
// // //       voidedBy: creator.userId,
// // //       voidReason: reason,
// // //     } as any);

// // //     return {
// // //       id: assignment.id,
// // //       cardId: assignment.cardId,
// // //       voided: true,
// // //     };
// // //   }
// // //   // NEW - the Game Cards management list. Every master/technician/
// // //   // soft_play_exit/party card, with its current active entitlements
// // //   // (which devices, what limit, how many plays used) - this is what
// // //   // the frontend's "Game Cards" page and its Edit/Reset actions need
// // //   // to know what to show and pre-fill.
// // //   async listGameCards(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       cardType?: "master" | "technician" | "soft_play_exit" | "party";
// // //       locationId?: string;
// // //       page?: number;
// // //       pageSize?: number;
// // //     } = {},
// // //   ) {
// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       cardType: {
// // //         [Op.in]: ["master", "technician", "soft_play_exit", "party"],
// // //       },
// // //     };
// // //     if (filters.cardType) where.cardType = filters.cardType;

// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.issuedLocationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     if (
// // //       filters.locationId &&
// // //       (creator.role === "tenant_super_admin" ||
// // //         creator.locationIds.includes(filters.locationId))
// // //     ) {
// // //       where.issuedLocationId = filters.locationId;
// // //     }

// // //     const { rows, count } = await Card.findAndCountAll({
// // //       where,
// // //       include: [
// // //         { model: Location, attributes: ["id", "name"] },
// // //         {
// // //           model: CardGameEntitlement,
// // //           as: "GameEntitlements",
// // //           where: { isActive: true },
// // //           required: false,
// // //           include: [
// // //             // FIXED - explicit alias required here, matching
// // //             // cardGameEntitlement.ts's
// // //             // CardGameEntitlement.belongsTo(Device, { as: "Device" }).
// // //             // Without it, Sequelize throws "Device is not associated
// // //             // to CardGameEntitlement!" - a 500 on every call, which
// // //             // is exactly what showed up as the failing "game-cards"
// // //             // requests in the network tab.
// // //             { model: Device, as: "Device", attributes: ["id", "name"] },
// // //           ],
// // //         },
// // //       ],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //       distinct: true,
// // //     });

// // //     const results = rows.map((c: any) => ({
// // //       id: c.id,
// // //       rfidUid: c.rfidUid,
// // //       cardType: c.cardType,
// // //       status: c.status,
// // //       partyLabel: c.partyLabel,
// // //       expiresAt: c.expiresAt,
// // //       branchId: c.issuedLocationId,
// // //       branchName: c.Location?.name ?? null,
// // //       createdAt: c.createdAt,
// // //       entitlements: (c.GameEntitlements || []).map((e: any) => ({
// // //         id: e.id,
// // //         deviceId: e.deviceId,
// // //         deviceName: e.deviceId
// // //           ? (e.Device?.name ?? "Unknown device")
// // //           : "All games",
// // //         maxPlays: e.maxPlays,
// // //         playsUsed: e.playsUsed,
// // //       })),
// // //     }));

// // //     return {
// // //       cards: results,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }
// // //   // NEW - blocks ANY card (customer or Game Card) so it stops
// // //   // working immediately, anywhere - critical for a lost/stolen card,
// // //   // since a Master card in the wrong hands works on every machine.
// // //   // reason isn't persisted to a DB column (no migration needed) but
// // //   // is logged via Winston for an audit trail, same as
// // //   // readerGateway.service.ts's request logging.
// // //   async blockCard(creator: CreatorContext, cardId: string, reason: string) {
// // //     const card = await cardRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       cardId,
// // //     );
// // //     if (!card) throw new NotFoundError("Card not found");
// // //     await this.assertLocationAllowed(creator, card.issuedLocationId);
// // //     if (card.status === "blocked") {
// // //       throw new BadRequestError("This card is already blocked");
// // //     }

// // //     logger.info(`[Card] Blocked`, {
// // //       cardId,
// // //       rfidUid: card.rfidUid,
// // //       cardType: card.cardType,
// // //       blockedBy: creator.userId,
// // //       reason,
// // //     });

// // //     await cardRepository.updateForTenant(creator.tenantId, cardId, {
// // //       status: "blocked",
// // //     } as any);
// // //     return this.toSummary(card);
// // //   }

// // //   // NEW - the undo. Any editing action on a blocked Game Card
// // //   // (updateGameCardEntitlements, resetPartyCard) already refuses to
// // //   // run until this is called first.
// // //   async unblockCard(creator: CreatorContext, cardId: string) {
// // //     const card = await cardRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       cardId,
// // //     );
// // //     if (!card) throw new NotFoundError("Card not found");
// // //     await this.assertLocationAllowed(creator, card.issuedLocationId);
// // //     if (card.status !== "blocked") {
// // //       throw new BadRequestError("This card isn't blocked");
// // //     }
// // //     await cardRepository.updateForTenant(creator.tenantId, cardId, {
// // //       status: "active",
// // //     } as any);
// // //     return this.toSummary(card);
// // //   }

// // //   // NEW - fully decommissions a Game Card back to a blank,
// // //   // unassigned card - same RFID, but now reusable for ANYTHING next
// // //   // (a new customer registration, or a different Game Card type
// // //   // entirely via issueGameCard's reuse path above). This is the
// // //   // "delete" a Game Card actually needs - the physical card is real
// // //   // plastic, so we free it up rather than pretending to erase it.
// // //   async decommissionGameCard(creator: CreatorContext, cardId: string) {
// // //     return sequelize.transaction(async (transaction) => {
// // //       const card = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         cardId,
// // //         transaction,
// // //       );
// // //       if (!card) throw new NotFoundError("Card not found");
// // //       if (card.cardType === "customer") {
// // //         throw new BadRequestError(
// // //           "This is already a normal customer card, not a Game Card",
// // //         );
// // //       }
// // //       await this.assertLocationAllowed(creator, card.issuedLocationId);

// // //       await cardGameEntitlementRepository.deactivateAllForCard(
// // //         creator.tenantId,
// // //         cardId,
// // //         transaction,
// // //       );

// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         cardId,
// // //         {
// // //           cardType: "customer",
// // //           status: "unassigned",
// // //           partyLabel: null,
// // //           expiresAt: null,
// // //           customerPackageId: null,
// // //           // FIXED (Phase C) - partyId was never cleared here, same
// // //           // gap as customerPackageId was before (both link a card
// // //           // back to "what it was last issued for"). A decommissioned
// // //           // card still showed up under its OLD party's card list
// // //           // (getParty()/listParties() query by card.partyId) right up
// // //           // until it happened to be reissued to a NEW party - at
// // //           // which point issueGameCardWithinTransaction correctly
// // //           // overwrites it anyway. In the gap between those two
// // //           // moments, it was silently still "this party's card" when
// // //           // it plainly wasn't anymore.
// // //           partyId: null,
// // //           assignedAt: null,
// // //           // FIXED - "decommission" must wipe EVERYTHING the card still
// // //           // carried: e-tickets and time-play minutes stayed on the card
// // //           // and were handed to the next customer who got this card.
// // //           ticketBalance: 0,
// // //           timePlayBalance: "0.00",
// // //           // a fresh card has no last tap, no owner, no old expiry and no
// // //           // link to a previous card
// // //           customerId: null,
// // //           lastPunchAt: null,
// // //           expireDate: null,
// // //           previousCardId: null,
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       // a soft-play session left open on this card must not follow it
// // //       // into its next life
// // //       try {
// // //         await sequelize.query(
// // //           `UPDATE soft_play_sessions SET status = 'checked_out', checked_out_at = NOW()
// // //             WHERE card_id = :cardId AND tenant_id = :tenantId AND status = 'active'`,
// // //           {
// // //             replacements: { cardId, tenantId: creator.tenantId },
// // //             transaction,
// // //           },
// // //         );
// // //       } catch (e: any) {
// // //         // table missing in this deployment -> nothing to close
// // //         if (!/doesn't exist|ER_NO_SUCH_TABLE/i.test(String(e?.message ?? e)))
// // //           throw e;
// // //       }

// // //       return { cardId, rfidUid: card.rfidUid, status: "decommissioned" };
// // //     });
// // //   }
// // //   // NEW - "existing party select karo, ya naya type karo" - distinct
// // //   // party labels from TODAY (same-day scope, matching
// // //   // getCardsByPartyLabel's own default), so a manager issuing a
// // //   // second/third card for an already-running party sees it as a
// // //   // one-click suggestion instead of having to retype the exact same
// // //   // label (and risk a typo that would split one party into two
// // //   // separate counts). Voided assignments are excluded - a voided
// // //   // label was a mistake, shouldn't be suggested back.
// // //   async getRecentPartyLabels(
// // //     creator: CreatorContext,
// // //     filters: { locationId?: string; date?: string } = {},
// // //   ) {
// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       isVoided: false,
// // //       partyLabel: { [Op.ne]: null },
// // //     };

// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     if (
// // //       filters.locationId &&
// // //       (creator.role === "tenant_super_admin" ||
// // //         creator.locationIds.includes(filters.locationId))
// // //     ) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     const dateStr = filters.date ?? istTodayISO();
// // //     const start = istStart(dateStr);
// // //     const end = istEnd(dateStr);
// // //     where.createdAt = { [Op.between]: [start, end] };

// // //     const assignments = await PartyCardAssignment.findAll({
// // //       where,
// // //       order: [["createdAt", "DESC"]],
// // //       attributes: ["partyLabel", "createdAt"],
// // //     });

// // //     // Dedupe by label, most-recently-assigned first (assignments are
// // //     // already DESC-ordered, so the first occurrence of each label is
// // //     // its most recent one).
// // //     const seen = new Set<string>();
// // //     const labels: string[] = [];
// // //     for (const a of assignments) {
// // //       if (a.partyLabel && !seen.has(a.partyLabel)) {
// // //         seen.add(a.partyLabel);
// // //         labels.push(a.partyLabel);
// // //       }
// // //     }

// // //     return { labels };
// // //   }
// // //   // NEW - Game Report: aggregates every paid customer play by device,
// // //   // answering "which game was played how many times, for how much
// // //   // revenue." Only cardType: "customer" plays (a Game Card's free
// // //   // plays go through Game Card Usage Report instead - two genuinely
// // //   // different questions: "what did we earn" vs "how much wear on
// // //   // master/party cards").
// // //   // Game Report: aggregates every paid customer play by device,
// // //   // answering "which game was played how many times, for how much
// // //   // revenue." Scoped to cardType: "customer" only - a Game Card's
// // //   // free plays (master/technician/party) go through
// // //   // getGameCardUsageReport() instead, since "what did we earn" and
// // //   // "how much wear on comp cards" are genuinely different questions.
// // //   //
// // //   // Pagination is applied over the AGGREGATED device list, not raw
// // //   // transactions - GROUP BY deviceId bounds this array by device
// // //   // count (tens, not thousands), so slicing in memory after one
// // //   // query is both correct and cheap. Still paginated so a tenant
// // //   // with a large multi-branch floor gets real pages on the frontend
// // //   // table rather than one unbounded list.
// // //   // Game Report: aggregates every paid customer play by device,
// // //   // answering "which game was played how many times, for how much
// // //   // revenue." Follows the same fetch-then-aggregate-in-JS pattern
// // //   // report.service.ts already uses throughout (getCustomerActivityReport,
// // //   // getPaymentReport's byTender) rather than a SQL GROUP BY - simpler,
// // //   // consistent with the rest of this codebase, and avoids Sequelize's
// // //   // GROUP BY/fn() quirks entirely.
// // //   async getGameReport(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       startDate?: string;
// // //       endDate?: string;
// // //       locationId?: string;
// // //       page?: number;
// // //       pageSize?: number;
// // //       // NEW - lets a caller ask for ONLY one ticket type's own report
// // //       // (e.g. "just physical tickets for the inventory count" or
// // //       // "just gifts for this month") instead of always getting the
// // //       // combined breakdown. 0=E-ticket, 1=Physical ticket, 2=Gift.
// // //       // Deliberately does NOT filter totalPlays/totalRevenue below -
// // //       // those are per-device GAMEPLAY stats (every play, ticket or
// // //       // no ticket) and stay the same regardless of this filter; only
// // //       // the ticket counts (eTicketsWon/physicalTicketsWon/giftsWon,
// // //       // totalTicketsWon, ticketWinEvents and their summary totals)
// // //       // are restricted to the requested type.
// // //       ticketType?: 0 | 1 | 2;
// // //     } = {},
// // //   ) {
// // //     if (
// // //       filters.locationId &&
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(filters.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only view the game report for your own branch",
// // //       );
// // //     }

// // //     if (
// // //       filters.ticketType !== undefined &&
// // //       ![0, 1, 2].includes(filters.ticketType)
// // //     ) {
// // //       throw new BadRequestError(
// // //         "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
// // //       );
// // //     }

// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       type: "deduct",
// // //       cardType: "customer",
// // //       deviceId: { [Op.ne]: null },
// // //     };

// // //     if (filters.startDate || filters.endDate) {
// // //       where.createdAt = {};
// // //       if (filters.startDate) {
// // //         where.createdAt[Op.gte] = istStart(filters.startDate);
// // //       }
// // //       if (filters.endDate) {
// // //         where.createdAt[Op.lte] = istEnd(filters.endDate);
// // //       }
// // //     }

// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     if (filters.locationId) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     const txs = await WalletTransaction.findAll({ where });

// // //     // NEW - ticket data now comes from device_ticket_events, NOT
// // //     // wallet_transactions. That table's cardId column is NOT NULL,
// // //     // so it could only ever hold a WIN_TICKETS event that had a card
// // //     // attached - per the vendor's own T12A/P08A HTTP API doc (section
// // //     // 3.6), a PHYSICAL ticket machine (ticketType=1) sends NO cardNo
// // //     // at all BY DESIGN (the paper ticket itself is the reward - nothing
// // //     // to credit to a wallet at that step), so every physical-ticket
// // //     // win was previously invisible to this report entirely - not
// // //     // wrong data, MISSING data. device_ticket_events (see its own
// // //     // model comment) logs EVERY WIN_TICKETS call unconditionally,
// // //     // card or no card, and is now the single source of truth for "how
// // //     // many tickets has this machine dispensed."
// // //     const ticketWhere: any = { tenantId: creator.tenantId };
// // //     if (where.createdAt) ticketWhere.createdAt = where.createdAt;
// // //     if (where.locationId) ticketWhere.locationId = where.locationId;
// // //     // NEW - the dedicated single-type report filter (see the
// // //     // ticketType param's own comment above). Restricts which
// // //     // device_ticket_events rows are fetched at all, so every count
// // //     // derived from ticketEvents below (per-device and summary) ends
// // //     // up being that one type's own report.
// // //     if (filters.ticketType !== undefined) {
// // //       ticketWhere.ticketType = filters.ticketType;
// // //     }
// // //     const ticketEvents = await DeviceTicketEvent.findAll({
// // //       where: ticketWhere,
// // //     });

// // //     if (txs.length === 0 && ticketEvents.length === 0) {
// // //       return {
// // //         summary: {
// // //           totalPlays: 0,
// // //           totalRevenue: 0,
// // //           totalDevices: 0,
// // //           totalTicketsWon: 0,
// // //           // NEW - keep this empty-case shape consistent with the main
// // //           // return path below, which now also reports per-type
// // //           // (e-ticket/physical/gift) totals.
// // //           totalETicketsWon: 0,
// // //           totalPhysicalTicketsWon: 0,
// // //           totalGiftsWon: 0,
// // //           // NEW - keep the empty-case shape consistent with the
// // //           // ticket/gift-event-count and average fields added to the
// // //           // main return path below.
// // //           totalTicketWinEvents: 0,
// // //           totalGiftWinEvents: 0,
// // //           avgTicketsPerWin: 0,
// // //           avgGiftsPerWin: 0,
// // //         },
// // //         games: [],
// // //         pagination: {
// // //           total: 0,
// // //           page: 1,
// // //           pageSize: filters.pageSize ?? 25,
// // //           totalPages: 1,
// // //         },
// // //       };
// // //     }

// // //     const deviceIds = [
// // //       ...new Set([
// // //         ...txs.map((t) => t.deviceId),
// // //         ...ticketEvents.map((t) => t.deviceId),
// // //       ]),
// // //     ] as string[];
// // //     // FIXED - every other device lookup in this file scopes by
// // //     // tenantId; this one didn't. Not exploitable today (deviceIds
// // //     // comes from already tenant-filtered rows above), but it's the
// // //     // one inconsistency in an otherwise tenant-scoped file.
// // //     const devices = await Device.findAll({
// // //       where: { id: { [Op.in]: deviceIds }, tenantId: creator.tenantId },
// // //       attributes: ["id", "name", "machineNo"],
// // //     });
// // //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// // //     const groups = new Map<
// // //       string,
// // //       {
// // //         totalPlays: number;
// // //         totalRevenue: number;
// // //         cardIds: Set<string>;
// // //         // FIXED - this used to be the SUM of e-tickets + physical
// // //         // tickets + gifts, which silently blended two different kinds
// // //         // of reward into one "tickets won" number (a gift is not a
// // //         // ticket). It is now ONLY e-tickets + physical tickets.
// // //         // Gifts are reported purely through giftsWon below and are
// // //         // never added in here.
// // //         totalTicketsWon: number;
// // //         // FIXED - this used to count every ticket_event row
// // //         // regardless of type (ticket OR gift), which made
// // //         // avgTicketsPerEvent (totalTicketsWon / ticketWinEvents) an
// // //         // average across mixed event types. Now counts ONLY
// // //         // ticketType 0/1 events, so it pairs correctly with
// // //         // totalTicketsWon above.
// // //         ticketWinEvents: number;
// // //         // NEW - the gift-only counterpart to ticketWinEvents, so
// // //         // gifts get their own average instead of being folded into
// // //         // the ticket average.
// // //         giftWinEvents: number;
// // //         // NEW - per-device, per-ticketType breakdown (Ver23 vendor
// // //         // doc adds ticketType=2 "Gift" alongside the existing 0=
// // //         // E-ticket/1=Physical). Tracked separately so this report can
// // //         // answer "how many PHYSICAL tickets did THIS machine
// // //         // dispense" and "how many GIFTS did THIS machine give out" on
// // //         // their own - the actual numbers needed to restock ticket
// // //         // paper / prize inventory per machine, which a single mixed
// // //         // total could never show.
// // //         eTicketsWon: number;
// // //         physicalTicketsWon: number;
// // //         giftsWon: number;
// // //       }
// // //     >();
// // //     const getOrCreate = (deviceId: string) => {
// // //       if (!groups.has(deviceId)) {
// // //         groups.set(deviceId, {
// // //           totalPlays: 0,
// // //           totalRevenue: 0,
// // //           cardIds: new Set(),
// // //           totalTicketsWon: 0,
// // //           ticketWinEvents: 0,
// // //           giftWinEvents: 0,
// // //           eTicketsWon: 0,
// // //           physicalTicketsWon: 0,
// // //           giftsWon: 0,
// // //         });
// // //       }
// // //       return groups.get(deviceId)!;
// // //     };
// // //     for (const t of txs) {
// // //       const g = getOrCreate(t.deviceId as string);
// // //       g.totalPlays += 1;
// // //       g.totalRevenue += parseFloat(t.finalAmount || "0");
// // //       g.cardIds.add(t.cardId);
// // //     }
// // //     for (const t of ticketEvents) {
// // //       const g = getOrCreate(t.deviceId);
// // //       // ticketsWon is whatever THAT ONE WIN_TICKETS call reported -
// // //       // per the vendor's own API doc, one call = one complete payout
// // //       // event (requestId "auto-increments by 1 after each ticket
// // //       // payout"), carrying the FULL count for that payout (e.g. 25),
// // //       // not one call per individual physical ticket. So
// // //       // ticketWinEvents and totalTicketsWon are NOT expected to be
// // //       // equal in normal operation - avgTicketsPerEvent below (total ÷
// // //       // events) is the actual useful number, and it can legitimately
// // //       // be anything (5, 25, 100...) depending on how that machine's
// // //       // games pay out.
// // //       // FIXED - gifts (ticketType 2) are tracked ONLY in giftsWon /
// // //       // giftWinEvents below, never added into totalTicketsWon /
// // //       // ticketWinEvents. Some games pay no gifts at all, some pay no
// // //       // tickets at all - keeping the two totals separate lets both
// // //       // cases show correctly instead of one masking the other.
// // //       if (t.ticketType === 0 || t.ticketType === 1) {
// // //         g.totalTicketsWon += t.ticketsWon ?? 0;
// // //         g.ticketWinEvents += 1;
// // //       } else if (t.ticketType === 2) {
// // //         g.giftWinEvents += 1;
// // //       }
// // //       // NEW - the same count, split out by ticketType. An event's
// // //       // ticketType is always exactly one of 0/1/2 (DeviceTicketEvent's
// // //       // own TINYINT column, defaultValue 1), so exactly one of these
// // //       // three increments per event - eTicketsWon +
// // //       // physicalTicketsWon always equals totalTicketsWon, and
// // //       // giftsWon is tracked fully separately.
// // //       if (t.ticketType === 0) g.eTicketsWon += t.ticketsWon ?? 0;
// // //       else if (t.ticketType === 1) g.physicalTicketsWon += t.ticketsWon ?? 0;
// // //       else if (t.ticketType === 2) g.giftsWon += t.ticketsWon ?? 0;
// // //     }

// // //     const allGames = [...groups.entries()]
// // //       .map(([deviceId, g]) => {
// // //         const device = deviceMap.get(deviceId);
// // //         return {
// // //           deviceId,
// // //           deviceName: device?.name ?? "Unknown device",
// // //           machineNo: device?.machineNo ?? null,
// // //           totalPlays: g.totalPlays,
// // //           totalRevenue: Number(g.totalRevenue.toFixed(2)),
// // //           uniqueCards: g.cardIds.size,
// // //           // FIXED - totalTicketsWon is now ticket-only (e+physical);
// // //           // gifts never get folded in here. ticketWinEvents is now
// // //           // the matching ticket-only event count.
// // //           totalTicketsWon: g.totalTicketsWon,
// // //           ticketWinEvents: g.ticketWinEvents,
// // //           // NEW - the gift-only event count, so the frontend can show
// // //           // a gift average without mixing it with the ticket average.
// // //           giftWinEvents: g.giftWinEvents,
// // //           // NEW - per-device breakdown by ticketType, for inventory:
// // //           // exactly how many physical tickets and how many gifts THIS
// // //           // machine has dispensed, separate from e-tickets (which
// // //           // never leave the digital wallet at all).
// // //           eTicketsWon: g.eTicketsWon,
// // //           physicalTicketsWon: g.physicalTicketsWon,
// // //           giftsWon: g.giftsWon,
// // //           // NEW - "on average, how many tickets does this specific
// // //           // machine give per win" - the number that actually answers
// // //           // "is this machine behaving normally compared to the
// // //           // others", which neither totalTicketsWon nor ticketWinEvents
// // //           // alone can show (a busy machine naturally has a bigger
// // //           // total without being more generous per win). 0 events is
// // //           // 0, not a divide-by-zero NaN. FIXED - this is now a pure
// // //           // ticket-only average (gifts no longer blend into it).
// // //           avgTicketsPerEvent:
// // //             g.ticketWinEvents > 0
// // //               ? Number((g.totalTicketsWon / g.ticketWinEvents).toFixed(2))
// // //               : 0,
// // //           // NEW - the gift-only counterpart. Some games pay no gifts
// // //           // at all, which correctly shows as 0 here rather than being
// // //           // invisible inside a blended average.
// // //           avgGiftsPerEvent:
// // //             g.giftWinEvents > 0
// // //               ? Number((g.giftsWon / g.giftWinEvents).toFixed(2))
// // //               : 0,
// // //         };
// // //       })
// // //       .sort((a, b) => b.totalPlays - a.totalPlays);

// // //     const page =
// // //       filters.page && filters.page > 0 ? Math.floor(filters.page) : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0
// // //         ? Math.min(Math.floor(filters.pageSize), 200)
// // //         : 25;
// // //     const total = allGames.length;
// // //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// // //     const games = allGames.slice((page - 1) * pageSize, page * pageSize);

// // //     return {
// // //       summary: {
// // //         totalPlays: allGames.reduce((sum, g) => sum + g.totalPlays, 0),
// // //         totalRevenue: Number(
// // //           allGames.reduce((sum, g) => sum + g.totalRevenue, 0).toFixed(2),
// // //         ),
// // //         totalDevices: allGames.length,
// // //         // FIXED - tenant-wide totalTicketsWon is now ticket-only
// // //         // (e+physical). Gifts are reported purely via totalGiftsWon
// // //         // below and are never summed in here anymore.
// // //         totalTicketsWon: allGames.reduce(
// // //           (sum, g) => sum + g.totalTicketsWon,
// // //           0,
// // //         ),
// // //         // NEW - tenant-wide totals by ticketType, for inventory at a
// // //         // glance across every machine (not just per-device). Always
// // //         // sums to totalTicketsWon above.
// // //         totalETicketsWon: allGames.reduce((sum, g) => sum + g.eTicketsWon, 0),
// // //         totalPhysicalTicketsWon: allGames.reduce(
// // //           (sum, g) => sum + g.physicalTicketsWon,
// // //           0,
// // //         ),
// // //         totalGiftsWon: allGames.reduce((sum, g) => sum + g.giftsWon, 0),
// // //         // FIXED - tenant-wide "ticket win events" count is now
// // //         // ticket-only (type 0/1), matching totalTicketsWon above.
// // //         totalTicketWinEvents: allGames.reduce(
// // //           (sum, g) => sum + g.ticketWinEvents,
// // //           0,
// // //         ),
// // //         // NEW - the gift-only counterpart, so the frontend can show
// // //         // an overall gift average without mixing it with the ticket
// // //         // average.
// // //         totalGiftWinEvents: allGames.reduce(
// // //           (sum, g) => sum + g.giftWinEvents,
// // //           0,
// // //         ),
// // //         // NEW - tenant-wide ticket-only average (total tickets ÷
// // //         // ticket events), computed from the ticket-only figures above
// // //         // rather than any blended total.
// // //         avgTicketsPerWin: (() => {
// // //           const events = allGames.reduce(
// // //             (sum, g) => sum + g.ticketWinEvents,
// // //             0,
// // //           );
// // //           const tickets = allGames.reduce(
// // //             (sum, g) => sum + g.totalTicketsWon,
// // //             0,
// // //           );
// // //           return events > 0 ? Number((tickets / events).toFixed(2)) : 0;
// // //         })(),
// // //         // NEW - the gift-only counterpart average, kept fully
// // //         // separate from avgTicketsPerWin above.
// // //         avgGiftsPerWin: (() => {
// // //           const events = allGames.reduce((sum, g) => sum + g.giftWinEvents, 0);
// // //           const gifts = allGames.reduce((sum, g) => sum + g.giftsWon, 0);
// // //           return events > 0 ? Number((gifts / events).toFixed(2)) : 0;
// // //         })(),
// // //       },
// // //       games,
// // //       pagination: { total, page, pageSize, totalPages },
// // //     };
// // //   }

// // //   // Customer Game Summary: per-device play breakdown for ONE card.
// // //   // Same fetch-then-aggregate-in-JS pattern as getGameReport above.
// // //   async getCardGameSummary(
// // //     creator: CreatorContext,
// // //     cardId: string,
// // //     filters: {
// // //       startDate?: string;
// // //       endDate?: string;
// // //       // NEW - playHistory below has no date-range scoping of its own
// // //       // when startDate/endDate are both omitted ("All Time") - a card
// // //       // that's been played thousands of times would otherwise return
// // //       // every single play in one response. This caps how many of the
// // //       // newest rows are actually returned; playHistoryTotal (added to
// // //       // the response below) tells the frontend the real total so it
// // //       // can offer "load more" instead of silently truncating with no
// // //       // indication anything was cut.
// // //       playHistoryLimit?: number;
// // //     } = {},
// // //   ) {
// // //     const card = await cardRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       cardId,
// // //     );
// // //     if (!card) {
// // //       throw new NotFoundError("Card not found");
// // //     }

// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       cardId,
// // //       type: "deduct",
// // //       deviceId: { [Op.ne]: null },
// // //     };

// // //     if (filters.startDate || filters.endDate) {
// // //       where.createdAt = {};
// // //       if (filters.startDate) {
// // //         where.createdAt[Op.gte] = istStart(filters.startDate);
// // //       }
// // //       if (filters.endDate) {
// // //         where.createdAt[Op.lte] = istEnd(filters.endDate);
// // //       }
// // //     }

// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }

// // //     const txs = await WalletTransaction.findAll({ where });

// // //     // NEW - the per-device aggregate above (playCount/totalSpent/
// // //     // lastPlayedAt) stays exactly as it was - the user explicitly
// // //     // wants to KEEP it. This is an ADDITIONAL query, for the new
// // //     // detailed play-by-play history: every individual e-ticket win
// // //     // credited to THIS card (type "ticket_credit", which always
// // //     // carries a deviceId per the readerGateway crediting path - see
// // //     // that file's WIN_TICKETS handler), so each play row below can
// // //     // show "this specific play won N e-tickets" when one happened.
// // //     // Physical tickets/gifts are NEVER attributable to a card - the
// // //     // device only sends a cardNo for E-ticket wins (ticketType=0);
// // //     // physical/gift wins (ticketType=1/2) arrive with no cardNo at
// // //     // all per the vendor's own protocol doc, so they can only ever
// // //     // show up in the tenant/branch-wide Game Report, never here.
// // //     const creditWhere: any = {
// // //       tenantId: creator.tenantId,
// // //       cardId,
// // //       type: "ticket_credit",
// // //       deviceId: { [Op.ne]: null },
// // //     };
// // //     if (where.createdAt) creditWhere.createdAt = where.createdAt;
// // //     if (where.locationId) creditWhere.locationId = where.locationId;
// // //     const ticketCredits = await WalletTransaction.findAll({
// // //       where: creditWhere,
// // //     });

// // //     if (txs.length === 0 && ticketCredits.length === 0) {
// // //       return {
// // //         cardId,
// // //         rfidUid: card.rfidUid,
// // //         totalPlays: 0,
// // //         uniqueGames: 0,
// // //         games: [],
// // //         // NEW - empty-case shape for the new detailed history, kept
// // //         // consistent with the populated path below.
// // //         playHistory: [],
// // //         playHistoryTotal: 0,
// // //       };
// // //     }

// // //     const deviceIds = [
// // //       ...new Set([
// // //         ...txs.map((t) => t.deviceId),
// // //         ...ticketCredits.map((t) => t.deviceId),
// // //       ]),
// // //     ] as string[];
// // //     // FIXED - every other device lookup in this file scopes by
// // //     // tenantId; this one didn't. Not exploitable today (deviceIds
// // //     // comes from already tenant-filtered rows above), but it's the
// // //     // one inconsistency in an otherwise tenant-scoped file.
// // //     const devices = await Device.findAll({
// // //       where: { id: { [Op.in]: deviceIds }, tenantId: creator.tenantId },
// // //       attributes: ["id", "name", "machineNo"],
// // //     });
// // //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// // //     const groups = new Map<
// // //       string,
// // //       { playCount: number; totalSpent: number; lastPlayedAt: Date }
// // //     >();
// // //     for (const t of txs) {
// // //       const deviceId = t.deviceId as string;
// // //       if (!groups.has(deviceId)) {
// // //         groups.set(deviceId, {
// // //           playCount: 0,
// // //           totalSpent: 0,
// // //           lastPlayedAt: t.createdAt,
// // //         });
// // //       }
// // //       const g = groups.get(deviceId)!;
// // //       g.playCount += 1;
// // //       g.totalSpent += parseFloat(t.finalAmount || "0");
// // //       if (new Date(t.createdAt) > new Date(g.lastPlayedAt)) {
// // //         g.lastPlayedAt = t.createdAt;
// // //       }
// // //     }

// // //     const games = [...groups.entries()]
// // //       .map(([deviceId, g]) => {
// // //         const device = deviceMap.get(deviceId);
// // //         return {
// // //           deviceId,
// // //           deviceName: device?.name ?? "Unknown device",
// // //           machineNo: device?.machineNo ?? null,
// // //           playCount: g.playCount,
// // //           totalSpent: Number(g.totalSpent.toFixed(2)),
// // //           lastPlayedAt: g.lastPlayedAt,
// // //         };
// // //       })
// // //       .sort((a, b) => b.playCount - a.playCount);

// // //     // NEW - detailed, timestamped history of every individual play by
// // //     // this card: "5 tap kiye to kaunsa tap kitne baje hua" - every
// // //     // single play, with its own exact time, device and amount, plus
// // //     // the e-ticket win on that specific play if one happened. Each
// // //     // "deduct" transaction is one play; if an e-ticket win was
// // //     // credited on the SAME device within a few seconds (the win is
// // //     // logged as a separate WalletTransaction row right after the
// // //     // deduct, by the same WIN_TICKETS call), that win's ticket count
// // //     // is attached to the play row it belongs to instead of appearing
// // //     // as a disconnected second line. Any ticket_credit rows that can't
// // //     // be matched to a play this way (e.g. the matching deduct fell
// // //     // outside the requested date range) are still included as their
// // //     // own rows, so no e-ticket win is ever silently dropped from the
// // //     // history.
// // //     const creditsByDevice = new Map<string, typeof ticketCredits>();
// // //     for (const c of ticketCredits) {
// // //       const list = creditsByDevice.get(c.deviceId as string) ?? [];
// // //       list.push(c);
// // //       creditsByDevice.set(c.deviceId as string, list);
// // //     }
// // //     const usedCreditIds = new Set<string>();
// // //     const playHistory: Array<{
// // //       playedAt: Date;
// // //       deviceId: string;
// // //       deviceName: string;
// // //       machineNo: string | null;
// // //       amountSpent: number;
// // //       eTicketsWon: number;
// // //     }> = [];
// // //     for (const t of txs) {
// // //       const deviceId = t.deviceId as string;
// // //       const device = deviceMap.get(deviceId);
// // //       // A win is credited by the SAME WIN_TICKETS call that follows
// // //       // this play's deduction, so it lands within a few seconds of
// // //       // it - matching the closest not-yet-used credit on the same
// // //       // device within a short window is far more reliable than
// // //       // assuming array order, since the two queries are independent.
// // //       const candidates = (creditsByDevice.get(deviceId) ?? []).filter(
// // //         (c) => !usedCreditIds.has(c.id),
// // //       );
// // //       let eTicketsWon = 0;
// // //       if (candidates.length > 0) {
// // //         const playTime = new Date(t.createdAt).getTime();
// // //         let best: (typeof candidates)[number] | null = null;
// // //         let bestDiff = Infinity;
// // //         for (const c of candidates) {
// // //           const diff = Math.abs(new Date(c.createdAt).getTime() - playTime);
// // //           // 30s is comfortably wider than a single WIN_TICKETS call's
// // //           // round trip after the deduct, while still being far too
// // //           // narrow to accidentally match a different play.
// // //           if (diff <= 30000 && diff < bestDiff) {
// // //             best = c;
// // //             bestDiff = diff;
// // //           }
// // //         }
// // //         if (best) {
// // //           eTicketsWon = best.amountTickets ?? 0;
// // //           usedCreditIds.add(best.id);
// // //         }
// // //       }
// // //       playHistory.push({
// // //         playedAt: t.createdAt,
// // //         deviceId,
// // //         deviceName: device?.name ?? "Unknown device",
// // //         machineNo: device?.machineNo ?? null,
// // //         amountSpent: Number(parseFloat(t.finalAmount || "0").toFixed(2)),
// // //         eTicketsWon,
// // //       });
// // //     }
// // //     // Any ticket_credit rows that didn't match a play (deduct fell
// // //     // outside the filtered date range, etc.) still get their own row
// // //     // rather than being dropped.
// // //     for (const c of ticketCredits) {
// // //       if (usedCreditIds.has(c.id)) continue;
// // //       const deviceId = c.deviceId as string;
// // //       const device = deviceMap.get(deviceId);
// // //       playHistory.push({
// // //         playedAt: c.createdAt,
// // //         deviceId,
// // //         deviceName: device?.name ?? "Unknown device",
// // //         machineNo: device?.machineNo ?? null,
// // //         amountSpent: 0,
// // //         eTicketsWon: c.amountTickets ?? 0,
// // //       });
// // //     }
// // //     playHistory.sort(
// // //       (a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime(),
// // //     );

// // //     // NEW - cap the response to the most recent N plays (default 100,
// // //     // capped at 500 even if a caller asks for more, same ceiling
// // //     // pattern as getGameReport's own pageSize clamp above). The full
// // //     // (pre-cap) count is returned separately as playHistoryTotal, so
// // //     // the frontend can show "showing latest 100 of 1,452 plays" and a
// // //     // "load more" control instead of either dumping everything at
// // //     // once or silently hiding how much was cut.
// // //     const playHistoryTotal = playHistory.length;
// // //     const playHistoryLimit = Math.min(
// // //       filters.playHistoryLimit && filters.playHistoryLimit > 0
// // //         ? Math.floor(filters.playHistoryLimit)
// // //         : 100,
// // //       500,
// // //     );
// // //     const limitedPlayHistory = playHistory.slice(0, playHistoryLimit);

// // //     return {
// // //       cardId,
// // //       rfidUid: card.rfidUid,
// // //       totalPlays: games.reduce((sum, g) => sum + g.playCount, 0),
// // //       uniqueGames: games.length,
// // //       games,
// // //       // NEW - the detailed play-by-play history, newest first, capped
// // //       // at playHistoryLimit (see above). Physical ticket/gift wins
// // //       // are never included here - the hardware never sends a cardNo
// // //       // for those (ticketType=1/2), so there is no way to ever know
// // //       // which customer won them. Only E-ticket wins (ticketType=0)
// // //       // can be tied to a card, which is exactly what eTicketsWon on
// // //       // each row reflects.
// // //       playHistory: limitedPlayHistory,
// // //       // NEW - the real total before capping, so the frontend knows
// // //       // whether there's more to load.
// // //       playHistoryTotal,
// // //     };
// // //   }
// // // }

// // // export default new CardService();

// // // export default new CardService();
// // import { Transaction, Op } from "sequelize";
// // import { v4 as uuidv4 } from "uuid";
// // import cardRepository from "../repositories/card.repository";
// // import customerRepository from "../repositories/customer.repository";
// // import cardResetLogRepository from "../repositories/cardResetLog.repository";
// // import cardReissueRepository from "../repositories/cardReissue.repository";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import packageRepository from "../repositories/package.repository";
// // // NEW (Phase A)
// // import couponService from "./coupon.service";
// // import couponRedemptionRepository from "../repositories/couponRedemption.repository";
// // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // // NEW (Card Categories, final phase) - every place a physical card
// // // actually leaves or returns to the pool (issueCard, registerCustomer-
// // // WithCard, migrateLegacyCustomer, reissueCard crediting out; resetCard,
// // // recycleLostCard, mergeCards crediting back in) now goes through this
// // // instead of reserveCardStockWithinTransaction's old generic
// // // inventory_items.is_card_stock pool - see that method's own comment
// // // below for why it's kept but no longer called.
// // import cardCategoryService from "./cardCategory.service";
// // import Tenant from "../db/models/tenant";
// // import {
// //   IssueCardDTO,
// //   RegisterCustomerWithCardDTO,
// //   ReissueCardDTO,
// //   MergeCardsDTO,
// // } from "../dto/card.dto";
// // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // import {
// //   IssueGameCardDTO,
// //   UpdateGameCardEntitlementsDTO,
// //   ResetPartyCardDTO,
// // } from "../dto/card.dto";
// // // import { MigrateLegacyCustomerDTO } from "../dto/migrateCustomer.dto";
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
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Card from "../db/models/card";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import InventoryItem from "../db/models/inventoryItem";
// // import Customer from "../db/models/customer";
// // import Location from "../db/models/location";
// // import vipService from "./vip.service";
// // import CardResetLog from "../db/models/cardResetingLog";
// // import CardReissue from "../db/models/cardReissue";
// // import User from "../db/models/user";
// // import sequelize from "../db/models/sequelize";
// // import CardGameEntitlement from "../db/models/cardEntitlement";
// // import Device from "../db/models/device";
// // import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// // import CustomerPackage from "../db/models/customerPackage";
// // import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// // import logger from "../config/logger.config";
// // import { istTodayISO, istStart, istEnd } from "../utils/date.util";
// // import cardRefundService from "./cardRefund.service";
// // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // import legacyMigrationService, {
// //   PreparedMigration,
// // } from "./legacyMigration.service";
// // import {
// //   LegacyManualDTO,
// //   LegacyAdditionalDTO,
// // } from "../dto/legacyMigration.dto";

// // const locationRepository = new LocationRepository();
// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class CardService {
// //   private static readonly CREDIT_TYPES = new Set([
// //     "recharge",
// //     "refund",
// //     "adjustment",
// //     "ticket_credit",
// //     // NEW - a legacy migration / card merge CREDITS the card, so reversing
// //     // it must DEDUCT. Without these two the reversal added the amount again.
// //     "migration_credit",
// //     "merge_credit",
// //   ]);

// //   async lookupByRfid(tenantId: string, rfidUid: string) {
// //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// //     if (!card) {
// //       throw new NotFoundError("No card registered for this RFID yet");
// //     }
// //     return this.enrichWithCustomerAndLocation(tenantId, card);
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - "Find a customer" (F2 / TapLookupModal) was tap-only: the
// //   // only way in was the RFID of the card physically in hand. That's
// //   // fine for a recharge, but makes no sense for the one case where a
// //   // customer genuinely CAN'T tap - a LOST card, which is exactly when
// //   // a reissue is needed. This is the search path behind that: name,
// //   // phone, or a partial RFID, same shape as lookupByRfid's single
// //   // result (toSummary + customerName/customerPhone/isVip/
// //   // locationId/locationName), just returned as a short LIST so the
// //   // frontend can show every matching card as its own row - which also
// //   // naturally covers "this customer has 4 cards, which one?" without
// //   // any extra logic: each card is its own row, so the cashier picks
// //   // the right one directly rather than being asked to disambiguate
// //   // first.
// //   //
// //   // Deliberately prefix-matched (LIKE 'query%'), not substring
// //   // (LIKE '%query%'): customers' own /customers/search endpoint uses
// //   // a leading wildcard, which can't use an index at all - a full
// //   // table scan on every keystroke. This is meant to be hit live,
// //   // search-as-you-type, from the POS till, so it's built to actually
// //   // use the composite (tenant_id, name) / (tenant_id, phone) indexes
// //   // already on the customers table (see the create-customers
// //   // migration) - a plain prefix match is also just how a cashier
// //   // naturally searches anyway (first few letters of a name, first
// //   // few digits of a phone number).
// //   // CHANGED (multi-branch) - this is the cashier's F2 "find a
// //   // customer/card" POS search, not an admin report, so it is now
// //   // tenant-wide for every role: a card issued at any branch can be
// //   // found and served from any other branch. locationId/locationName
// //   // are still returned below so the frontend can show "Home: <branch>"
// //   // on a cross-branch result - this is a display concern, not an
// //   // access restriction.
// //   async searchCardsForPos(creator: CreatorContext, rawQuery: string) {
// //     const q = (rawQuery ?? "").trim();
// //     if (q.length < 2) return [];

// //     const cardWhere: any = {
// //       tenantId: creator.tenantId,
// //       cardType: "customer",
// //     };
// //     cardWhere[Op.or as any] = [
// //       { rfidUid: { [Op.like]: `${q}%` } },
// //       { "$Customer.name$": { [Op.like]: `${q}%` } },
// //       { "$Customer.phone$": { [Op.like]: `${q}%` } },
// //     ];

// //     const cards = await Card.findAll({
// //       where: cardWhere,
// //       include: [
// //         { model: Customer, required: false },
// //         { model: Location, required: false },
// //       ],
// //       order: [["lastPunchAt", "DESC"]],
// //       limit: 8,
// //       subQuery: false,
// //     });

// //     return cards.map((card: any) => ({
// //       ...this.toSummary(card),
// //       customerName: card.Customer?.name ?? null,
// //       customerPhone: card.Customer?.phone ?? null,
// //       isVip: card.Customer?.isVip ?? false,
// //       locationId: card.issuedLocationId,
// //       locationName: card.Location?.name ?? null,
// //     }));
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - Card Merge. One customer ends up with several cards over
// //   // time (a reissue that didn't clean up the old one, a duplicate
// //   // registration, a legacy migration alongside a newer card) and the
// //   // business wants them combined into ONE card: every balance
// //   // (main/bonus/tickets/play-time) added onto a single surviving
// //   // card, and every other card reset so it disappears from the app
// //   // as an active card - same "detach + zero + unassigned" meaning
// //   // resetCard() above already uses, just applied to several cards at
// //   // once and WITHOUT resetCard's "customer relocated" side effect of
// //   // soft-deleting the customer record (the customer isn't going
// //   // anywhere here - only their duplicate cards are).
// //   //
// //   // Deliberately its own method rather than looping resetCard() +
// //   // rechargeCard(): it needs all source cards locked and zeroed AND
// //   // the target credited as ONE atomic transaction (a crash halfway
// //   // through must not leave balance sitting on neither card), and it
// //   // needs a single merge_credit WalletTransaction recording the
// //   // combined total, not one recharge-shaped entry per source card
// //   // (which would also wrongly count as revenue).
// //   async mergeCards(creator: CreatorContext, data: MergeCardsDTO) {
// //     const { targetCardId, sourceCardIds } = data;

// //     if (sourceCardIds.includes(targetCardId)) {
// //       throw new BadRequestError(
// //         "The surviving card can't also be one of the cards being merged away",
// //       );
// //     }
// //     // De-dupe defensively - the frontend shouldn't send the same card
// //     // twice, but this must still behave correctly (not double-count
// //     // a balance) if it somehow does.
// //     const uniqueSourceIds = [...new Set(sourceCardIds)];

// //     return sequelize.transaction(async (transaction) => {
// //       const target = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         targetCardId,
// //         transaction,
// //       );
// //       if (!target) throw new NotFoundError("Surviving card not found");
// //       if (target.cardType !== "customer") {
// //         throw new BadRequestError("Only customer cards can be merged");
// //       }
// //       if (target.status !== "active") {
// //         throw new BadRequestError(
// //           "The surviving card must be active to receive the merged balance",
// //         );
// //       }
// //       if (!target.customerId) {
// //         throw new BadRequestError("The surviving card has no customer on it");
// //       }
// //       await this.assertLocationAllowed(creator, target.issuedLocationId);

// //       let addMain = 0;
// //       let addBonus = 0;
// //       let addTickets = 0;
// //       let addTimePlay = 0;
// //       const mergedCardIds: string[] = [];
// //       const mergedRfids: string[] = [];

// //       for (const sourceId of uniqueSourceIds) {
// //         const source = await cardRepository.findByIdForUpdate(
// //           creator.tenantId,
// //           sourceId,
// //           transaction,
// //         );
// //         if (!source) throw new NotFoundError(`Card ${sourceId} not found`);
// //         if (source.cardType !== "customer") {
// //           throw new BadRequestError("Only customer cards can be merged");
// //         }
// //         if (source.customerId !== target.customerId) {
// //           throw new BadRequestError(
// //             "All cards being merged away must belong to the same customer as the surviving card",
// //           );
// //         }
// //         if (source.status === "unassigned") {
// //           throw new BadRequestError(
// //             `Card ${source.rfidUid} is already unassigned - nothing to merge`,
// //           );
// //         }

// //         addMain += parseFloat(source.mainBalance);
// //         addBonus += parseFloat(source.bonusBalance);
// //         addTickets += source.ticketBalance;
// //         addTimePlay += parseFloat(source.timePlayBalance);
// //         mergedCardIds.push(source.id);
// //         mergedRfids.push(source.rfidUid);

// //         // Same shape resetCard() already uses to retire a card -
// //         // detach from the customer, zero every balance, mark
// //         // unassigned - just without resetCard's extra step of
// //         // soft-deleting the customer record, since the customer here
// //         // is staying, not leaving.
// //         await source.update(
// //           {
// //             customerId: null,
// //             mainBalance: "0.00",
// //             bonusBalance: "0.00",
// //             ticketBalance: 0,
// //             timePlayBalance: "0.00",
// //             status: "unassigned",
// //             assignedAt: null,
// //             previousCardId: null,
// //           } as any,
// //           { transaction },
// //         );

// //         // NEW (Card Categories, final phase) - this source card is now
// //         // sitting unassigned, physically back in hand and unused (its
// //         // balance moved to target, not spent) - exactly the same
// //         // "returning to the pool" case resetCard/recycleLostCard credit
// //         // back, so its own category's stock goes back up by 1 too.
// //         await cardCategoryService.releaseStockWithinTransaction(
// //           creator.tenantId,
// //           source.issuedLocationId,
// //           source.categoryId,
// //           transaction,
// //         );
// //       }

// //       const newMain = (parseFloat(target.mainBalance) + addMain).toFixed(2);
// //       const newBonus = (parseFloat(target.bonusBalance) + addBonus).toFixed(2);
// //       const newTickets = target.ticketBalance + addTickets;
// //       const newTimePlay = (
// //         parseFloat(target.timePlayBalance) + addTimePlay
// //       ).toFixed(2);

// //       await target.update(
// //         {
// //           mainBalance: newMain,
// //           bonusBalance: newBonus,
// //           ticketBalance: newTickets,
// //           timePlayBalance: newTimePlay,
// //         } as any,
// //         { transaction },
// //       );

// //       // Only write the audit transaction if something actually moved -
// //       // merging in an already-zero-balance card still retires it, but
// //       // doesn't need an empty "credited ₹0" row cluttering the card's
// //       // history.
// //       if (addMain > 0 || addBonus > 0 || addTickets > 0) {
// //         await walletTransactionRepository.createWithinTransaction(
// //           creator.tenantId,
// //           {
// //             cardId: target.id,
// //             locationId: target.issuedLocationId,
// //             cashierId: creator.userId,
// //             type: "merge_credit" as const,
// //             amountMain: addMain.toFixed(2),
// //             amountBonus: addBonus.toFixed(2),
// //             amountTickets: addTickets,
// //             discountPct: "0.00",
// //             finalAmount: "0.00",
// //             paymentMode: null,
// //             packageId: null,
// //             referenceId: uuidv4(),
// //             receiptNumber: null,
// //             balanceAfterMain: newMain,
// //             balanceAfterBonus: newBonus,
// //             balanceAfterTickets: newTickets,
// //             // NOTE - WalletTransaction has no generic free-text
// //             // "remarks" column (only reversalRemarks/
// //             // paymentModeEditReason, both specific to those actions),
// //             // so data.remarks isn't persisted here. If per-merge notes
// //             // ever matter for audit, that needs its own migration -
// //             // flagging rather than silently writing to a field that
// //             // doesn't exist and would just be dropped.
// //           } as any,
// //           transaction,
// //         );
// //       }

// //       return {
// //         targetCardId: target.id,
// //         mergedCardIds,
// //         newBalances: {
// //           mainBalance: newMain,
// //           bonusBalance: newBonus,
// //           ticketBalance: newTickets,
// //           timePlayBalance: newTimePlay,
// //         },
// //       };
// //     });
// //   }

// //   async issueCard(creator: CreatorContext, data: IssueCardDTO) {
// //     await this.assertLocationAllowed(creator, data.locationId);

// //     const customer = await customerRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.customerId,
// //     );
// //     if (!customer) {
// //       throw new NotFoundError("Customer not found");
// //     }

// //     const rfidTaken = await cardRepository.isRfidTaken(
// //       creator.tenantId,
// //       data.rfidUid,
// //     );
// //     if (rfidTaken) {
// //       throw new ConflictError(
// //         `RFID "${data.rfidUid}" is already registered to a card`,
// //       );
// //     }

// //     const result = await sequelize.transaction(async (transaction) => {
// //       // NEW (Card Categories, final phase) - this is still a REAL
// //       // physical card leaving the pool (an extra/replacement card for
// //       // an existing customer), so it draws from card_category_stock
// //       // exactly like registerCustomerWithCard/migrateLegacyCustomer do
// //       // below. No packageId on this DTO, so resolution is explicit pick
// //       // -> single-active-category auto-pick -> amount-range match.
// //       const stock = await cardCategoryService.resolveAndReserveStock(
// //         creator.tenantId,
// //         data.locationId,
// //         transaction,
// //         {
// //           explicitCategoryId: await this.resolveExplicitCategoryId(
// //             creator.tenantId,
// //             data.locationId,
// //             data.categoryId,
// //           ),
// //           amount: data.initialMainAmount ?? null,
// //         },
// //       );

// //       const created = await cardRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           customerId: data.customerId,
// //           issuedLocationId: data.locationId,
// //           rfidUid: data.rfidUid,
// //           categoryId: stock.categoryId, // NEW
// //           expireDate: data.expireDate ?? this.defaultExpireDate(),
// //           mainBalance: String(data.initialMainAmount ?? 0),
// //           bonusBalance: String(data.initialBonusAmount ?? 0),
// //           status: "active",
// //           assignedAt: new Date(),
// //           legacyGuid: null,
// //         } as any,
// //         { transaction },
// //       );

// //       await this.evaluateVipStatusWithinTransaction(
// //         creator.tenantId,
// //         data.customerId,
// //         data.locationId,
// //         data.initialMainAmount ?? 0,
// //         transaction,
// //       );

// //       return { card: created, stock };
// //     });

// //     return {
// //       ...this.toSummary(result.card),
// //       // NEW - lets the frontend show "Bronze issued instead of Gold"
// //       // when the requested/auto-picked category was out of stock and a
// //       // configured fallback covered it instead.
// //       categorySubstituted: result.stock.substituted,
// //       requestedCategoryId: result.stock.requestedCategoryId,
// //     };
// //   }

// //   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
// //     await this.assertLocationAllowed(creator, data.locationId);

// //     const tenant = await Tenant.findByPk(creator.tenantId);
// //     const tenantMinimum = tenant ? parseFloat(tenant.cardReissueFee) : 50;
// //     const feeAmount = data.feeAmount ?? tenantMinimum;

// //     if (feeAmount > 0 && feeAmount < tenantMinimum) {
// //       throw new BadRequestError(
// //         `Reissue fee cannot be less than ₹${tenantMinimum} - waive it entirely (₹0) or charge at least the minimum.`,
// //       );
// //     }
// //     if (feeAmount > 0 && !data.paymentMode && !data.splits) {
// //       throw new BadRequestError(
// //         "paymentMode or splits is required when a reissue fee is being collected",
// //       );
// //     }
// //     if (data.splits) {
// //       const splitTotal = Number(
// //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //       );
// //       if (splitTotal !== feeAmount) {
// //         throw new BadRequestError(
// //           `Split amounts total ${splitTotal}, but ${feeAmount} is the reissue fee - they must match exactly`,
// //         );
// //       }
// //     }

// //     const result = await sequelize.transaction(async (transaction) => {
// //       const oldCard = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         data.oldCardId,
// //         transaction,
// //       );
// //       if (!oldCard) {
// //         throw new NotFoundError("Card not found");
// //       }
// //       if (oldCard.status === "lost") {
// //         throw new BadRequestError("This card has already been reported lost");
// //       }
// //       if (!oldCard.customerId) {
// //         throw new BadRequestError("This card has no customer to reissue for");
// //       }

// //       const carryOverMain = oldCard.mainBalance;
// //       const carryOverBonus = oldCard.bonusBalance;
// //       const carryOverTickets = oldCard.ticketBalance;
// //       const carryOverTimePlay = oldCard.timePlayBalance;

// //       // NEW (Card Categories, final phase) - a reissue hands out a
// //       // brand-new physical card too, so it draws from
// //       // card_category_stock exactly like a fresh issue does. UNLIKE a
// //       // fresh issue, the category itself is never re-resolved from an
// //       // amount here - a card's category is fixed once at creation and
// //       // a reissue is the SAME card continuing under new plastic, not a
// //       // new sale (see cardCategory.service.ts's own comment on this).
// //       // So the old card's categoryId is carried over as an explicit
// //       // pick; resolveAndReserveStock still walks its fallbackPriority
// //       // if that exact category is out of stock. A pre-migration card
// //       // with no categoryId at all has nothing to carry over and isn't
// //       // forced into one now - newCategoryId just stays null and no
// //       // stock is touched, same as releaseStockWithinTransaction's own
// //       // null-categoryId no-op.
// //       //
// //       // CHANGED (multi-branch / Card Categories) - data.categoryId
// //       // lets the cashier manually override this after a
// //       // CardStockExhaustedError (the old card's category AND every
// //       // configured fallback are at 0 stock at THIS branch - stock is
// //       // per-location, so a reissue at a different branch than usual,
// //       // or simply before that branch has been stocked, hits this
// //       // easily). Previously there was no way to pick a different
// //       // category here at all - reissue was simply stuck until that
// //       // exact category got restocked, even when other categories had
// //       // plenty of stock sitting right there.
// //       // FIXED (multi-branch Card Categories) - oldCard.categoryId was
// //       // assigned at wherever the card was LAST issued, which may not be
// //       // THIS branch (data.locationId). Categories are per-location now,
// //       // so that id's stock (and its whole fallback chain) may only
// //       // exist at the card's old branch - resolving it through the
// //       // current branch here, via name match, is what actually lets a
// //       // same-named category with real local stock be found instead of
// //       // a guaranteed CardStockExhaustedError. See
// //       // resolveCrossBranchCategoryId's own comment for the full story.
// //       // A cashier's manual override (data.categoryId, from the
// //       // shortage picker) is always already correct for THIS branch and
// //       // is never passed through this translation. If there's no
// //       // same-named equivalent at this branch either, this falls back to
// //       // resolveExplicitCategoryId's own single-active-category auto-pick
// //       // (the common case for a store that hasn't split into Bronze/
// //       // Silver/Gold etc. yet) before finally giving up on tracking a
// //       // category at all - same graceful no-op resetCard/releaseStock
// //       // already treat a null categoryId as.
// //       const pickedCategoryId =
// //         data.categoryId ??
// //         (await cardCategoryService.resolveCrossBranchCategoryId(
// //           creator.tenantId,
// //           data.locationId,
// //           oldCard.categoryId,
// //         )) ??
// //         (await this.resolveExplicitCategoryId(
// //           creator.tenantId,
// //           data.locationId,
// //           null,
// //         ));
// //       let newCardCategoryId: string | null = pickedCategoryId;
// //       let categorySubstituted = false;
// //       const requestedCategoryId: string | null = pickedCategoryId;
// //       if (pickedCategoryId) {
// //         const stock = await cardCategoryService.resolveAndReserveStock(
// //           creator.tenantId,
// //           data.locationId,
// //           transaction,
// //           { explicitCategoryId: pickedCategoryId },
// //         );
// //         newCardCategoryId = stock.categoryId;
// //         categorySubstituted = stock.substituted;
// //       }

// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         oldCard.id,
// //         {
// //           status: "lost",
// //           mainBalance: "0.00",
// //           bonusBalance: "0.00",
// //           ticketBalance: 0,
// //           timePlayBalance: "0.00",
// //           assignedAt: null,
// //         } as any,
// //         { transaction },
// //       );

// //       const existingAtRfid = await cardRepository.findByRfidForTenant(
// //         creator.tenantId,
// //         data.newRfidUid,
// //       );

// //       let newCard: Card;

// //       if (existingAtRfid && existingAtRfid.status !== "unassigned") {
// //         throw new ConflictError(
// //           `RFID "${data.newRfidUid}" is already registered to a card`,
// //         );
// //       } else if (existingAtRfid) {
// //         await cardRepository.updateForTenant(
// //           creator.tenantId,
// //           existingAtRfid.id,
// //           {
// //             customerId: oldCard.customerId,
// //             issuedLocationId: data.locationId,
// //             mainBalance: carryOverMain,
// //             bonusBalance: carryOverBonus,
// //             ticketBalance: carryOverTickets,
// //             timePlayBalance: carryOverTimePlay,
// //             expireDate: oldCard.expireDate,
// //             categoryId: newCardCategoryId, // NEW
// //             status: "active",
// //             assignedAt: new Date(),
// //             previousCardId: oldCard.id,
// //           } as any,
// //           { transaction },
// //         );
// //         newCard = (await cardRepository.findByIdForTenant(
// //           creator.tenantId,
// //           existingAtRfid.id,
// //           { transaction },
// //         )) as Card;
// //       } else {
// //         newCard = await cardRepository.createForTenant(
// //           creator.tenantId,
// //           {
// //             customerId: oldCard.customerId,
// //             issuedLocationId: data.locationId,
// //             rfidUid: data.newRfidUid,
// //             mainBalance: carryOverMain,
// //             bonusBalance: carryOverBonus,
// //             ticketBalance: carryOverTickets,
// //             timePlayBalance: carryOverTimePlay,
// //             expireDate: oldCard.expireDate,
// //             categoryId: newCardCategoryId, // NEW
// //             status: "active",
// //             assignedAt: new Date(),
// //             previousCardId: oldCard.id,
// //             legacyGuid: null,
// //           } as any,
// //           { transaction },
// //         );
// //       }

// //       let feeTransactionId: string | null = null;
// //       let receiptNumber: string | null = null;
// //       if (feeAmount > 0) {
// //         receiptNumber =
// //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //             creator.tenantId,
// //             data.locationId,
// //             transaction,
// //           );

// //         const tx = await walletTransactionRepository.createWithinTransaction(
// //           creator.tenantId,
// //           {
// //             cardId: newCard.id,
// //             locationId: data.locationId,
// //             cashierId: creator.userId,
// //             type: "reissue_fee",
// //             amountMain: "0.00",
// //             amountBonus: "0.00",
// //             amountTickets: 0,
// //             discountPct: "0.00",
// //             finalAmount: feeAmount.toFixed(2),
// //             paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
// //             packageId: null,
// //             referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
// //             receiptNumber,
// //             balanceAfterMain: newCard.mainBalance,
// //             balanceAfterBonus: newCard.bonusBalance,
// //             balanceAfterTickets: newCard.ticketBalance,
// //           },
// //           transaction,
// //         );
// //         feeTransactionId = tx.id;

// //         if (data.splits) {
// //           await paymentSplitRepository.createManyWithinTransaction(
// //             creator.tenantId,
// //             tx.id,
// //             data.splits,
// //             transaction,
// //           );
// //         }
// //       }

// //       // NEW - the customer now belongs to the branch that reissued their
// //       // card. customers.location_id is the customer's "home branch": it is
// //       // what the customer app builds its package list, announcements and
// //       // promo slides from, and what the customer list's branch filter and
// //       // branch reports group by. It used to stay on the ORIGINAL branch
// //       // forever, so a customer reissued at another branch had a card
// //       // living at branch B while the app kept showing (and trying to sell)
// //       // branch A's packages - and online sales were split across two
// //       // branches for one customer. Done inside this same transaction, so
// //       // the card swap and the branch move succeed or fail together. Past
// //       // transactions keep the branch they were made at - only the
// //       // customer's own "home" moves.
// //       await Customer.update(
// //         { locationId: data.locationId },
// //         {
// //           where: { id: oldCard.customerId, tenantId: creator.tenantId },
// //           transaction,
// //         },
// //       );

// //       await cardReissueRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           oldCardId: oldCard.id,
// //           newCardId: newCard.id,
// //           customerId: oldCard.customerId,
// //           locationId: data.locationId,
// //           reissuedBy: creator.userId,
// //           reason: data.reason,
// //           remarks: data.remarks ?? null,
// //           feeTransactionId,
// //           mainBalanceCarried: carryOverMain,
// //           bonusBalanceCarried: carryOverBonus,
// //           ticketBalanceCarried: carryOverTickets,
// //         } as any,
// //         { transaction },
// //       );

// //       return {
// //         newCard,
// //         receiptNumber,
// //         categorySubstituted,
// //         requestedCategoryId,
// //       };
// //     });

// //     const enriched = await this.enrichWithCustomerAndLocation(
// //       creator.tenantId,
// //       result.newCard,
// //     );
// //     return {
// //       ...enriched,
// //       receiptNumber: result.receiptNumber,
// //       // NEW - same "Bronze issued instead of Gold" banner support as
// //       // issueCard/registerCustomerWithCard.
// //       categorySubstituted: result.categorySubstituted,
// //       requestedCategoryId: result.requestedCategoryId,
// //       feeCharged: feeAmount,
// //     };
// //   }

// //   async recharge(
// //     creator: CreatorContext,
// //     cardId: string,
// //     data: RechargeCardDTO,
// //   ) {
// //     await this.assertLocationAllowed(creator, data.locationId);

// //     const referenceId = data.referenceId ?? uuidv4();
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       creator.tenantId,
// //       referenceId,
// //     );
// //     if (alreadyProcessed) {
// //       throw new ConflictError(
// //         `Transaction "${referenceId}" was already processed - not applying it twice`,
// //       );
// //     }

// //     if (data.packageId) {
// //       const pkg = await packageRepository.findByIdForTenant(
// //         creator.tenantId,
// //         data.packageId,
// //       );
// //       if (!pkg) {
// //         throw new BadRequestError(
// //           `Package ${data.packageId} not found for this tenant`,
// //         );
// //       }
// //     }

// //     const amountMain = data.amountMain;
// //     const amountBonus = data.amountBonus ?? 0;

// //     // FIXED (Phase A) - discountPct used to come straight from the
// //     // client (data.discountPct), with no server-side check at all.
// //     // The only sanctioned discount now comes from a real coupon,
// //     // looked up and validated by the server itself, genuinely inside
// //     // this transaction (see below) so it's atomic with the sale and
// //     // race-free against another sale using the same coupon at the
// //     // same moment.

// //     const result = await sequelize.transaction(async (transaction) => {
// //       const card = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         cardId,
// //         transaction,
// //       );
// //       if (!card) {
// //         throw new NotFoundError("Card not found");
// //       }
// //       if (card.status !== "active") {
// //         throw new BadRequestError(`Card is ${card.status}, cannot recharge`);
// //       }

// //       // NEW (Phase A) - server-computed discount. couponCode is
// //       // genuinely optional; most recharges have none, and the whole
// //       // block is skipped when it's absent (couponId stays null,
// //       // discountAmount stays 0 - a plain, undiscounted sale, exactly
// //       // as before).
// //       let couponId: string | null = null;
// //       let discountAmount = 0;
// //       if (data.couponCode) {
// //         if (!card.customerId) {
// //           throw new BadRequestError(
// //             "A coupon can only be applied to a card linked to a customer",
// //           );
// //         }
// //         const applied = await couponService.applyCouponWithinTransaction(
// //           creator.tenantId,
// //           {
// //             code: data.couponCode,
// //             customerId: card.customerId,
// //             amount: amountMain,
// //             appliesTo: "recharge",
// //             // NEW (branch-scope) - lets the service reject a coupon
// //             // that's scoped to a different branch than this sale.
// //             locationId: data.locationId,
// //           },
// //           transaction,
// //         );
// //         couponId = applied.couponId;
// //         discountAmount = applied.discountAmount;
// //       }
// //       const finalAmount = Number((amountMain - discountAmount).toFixed(2));
// //       // Backward-compat only - discountPct itself is no longer the
// //       // source of truth (couponId/discountAmount on the row are), but
// //       // existing code that still reads discountPct (older reports,
// //       // for instance) keeps seeing a sensible equivalent percentage
// //       // instead of a silent 0.
// //       const discountPct =
// //         amountMain > 0
// //           ? Number(((discountAmount / amountMain) * 100).toFixed(2))
// //           : 0;

// //       // FIXED (Phase A) - this check now runs AFTER the discount is
// //       // known, against finalAmount (what's actually owed post-
// //       // discount) - not before it, against the undiscounted amount.
// //       // A coupon + split payment genuinely couldn't both be used
// //       // together before this: the split had to add up to the full
// //       // amountMain, which was never correct once a discount applied.
// //       if (data.splits) {
// //         const splitTotal = Number(
// //           data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //         );
// //         if (splitTotal !== finalAmount) {
// //           throw new BadRequestError(
// //             `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// //           );
// //         }
// //       }

// //       const newMainBalance = Number(
// //         (parseFloat(card.mainBalance) + amountMain).toFixed(2),
// //       );
// //       const newBonusBalance = Number(
// //         (parseFloat(card.bonusBalance) + amountBonus).toFixed(2),
// //       );

// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         cardId,
// //         {
// //           mainBalance: newMainBalance.toFixed(2),
// //           bonusBalance: newBonusBalance.toFixed(2),
// //           lastPunchAt: new Date(),
// //           expireDate: this.defaultExpireDate(),
// //         } as any,
// //         { transaction },
// //       );

// //       const receiptNumber =
// //         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //           creator.tenantId,
// //           data.locationId,
// //           transaction,
// //         );

// //       const tx = await walletTransactionRepository.createWithinTransaction(
// //         creator.tenantId,
// //         {
// //           cardId,
// //           locationId: data.locationId,
// //           cashierId: creator.userId,
// //           type: "recharge",
// //           amountMain: amountMain.toFixed(2),
// //           amountBonus: amountBonus.toFixed(2),
// //           amountTickets: 0,
// //           discountPct: discountPct.toFixed(2),
// //           couponId,
// //           discountAmount: couponId ? discountAmount.toFixed(2) : null,
// //           finalAmount: finalAmount.toFixed(2),
// //           paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// //           packageId: data.packageId ?? null,
// //           referenceId,
// //           receiptNumber,
// //           balanceAfterMain: newMainBalance.toFixed(2),
// //           balanceAfterBonus: newBonusBalance.toFixed(2),
// //           balanceAfterTickets: card.ticketBalance,
// //         },
// //         transaction,
// //       );

// //       // NEW (Phase A) - the redemption row, now linked to the exact
// //       // sale it belongs to via walletTransactionId - no more guessing
// //       // this link later from timestamps.
// //       if (couponId) {
// //         await couponRedemptionRepository.createForTenant(
// //           creator.tenantId,
// //           {
// //             couponId,
// //             customerId: card.customerId!,
// //             cardId,
// //             referenceId: `coupon-${couponId}-${card.customerId}-${Date.now()}`,
// //             walletTransactionId: tx.id,
// //           } as any,
// //           { transaction },
// //         );
// //       }

// //       if (data.splits) {
// //         await paymentSplitRepository.createManyWithinTransaction(
// //           creator.tenantId,
// //           tx.id,
// //           data.splits,
// //           transaction,
// //         );
// //       }

// //       if (card.customerId) {
// //         await this.evaluateVipStatusWithinTransaction(
// //           creator.tenantId,
// //           card.customerId,
// //           data.locationId,
// //           amountMain,
// //           transaction,
// //         );
// //       }

// //       return { card, tx, receiptNumber };
// //     });

// //     return {
// //       transactionId: result.tx.id,
// //       finalAmount: result.tx.finalAmount,
// //       newMainBalance: result.tx.balanceAfterMain,
// //       newBonusBalance: result.tx.balanceAfterBonus,
// //       receiptNumber: result.receiptNumber,
// //     };
// //   }

// //   // FIXED - the actual bug. A seenCardIds guard now stops the walk
// //   // the instant it would revisit a card already in the chain. The
// //   // old 20-hop cap only limited how FAR a cycle could run before
// //   // giving up - it didn't stop a cycle from happening, so a card
// //   // whose previousCardId chain looped back on itself (or any data
// //   // state where the same card got visited twice) had its
// //   // transactions fetched and flattened into the results more than
// //   // once. That's what produced many different transaction ids each
// //   // appearing duplicated in Wallet Activity. A final dedupe by
// //   // transaction id is also added as a defensive backstop, so the
// //   // frontend can never receive the same transaction row twice
// //   // regardless of what produced a duplicate.
// //   // async getTransactionHistory(tenantId: string, cardId: string) {
// //   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
// //   //   const seenCardIds = new Set<string>();
// //   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// //   //   if (!current) {
// //   //     throw new NotFoundError("Card not found");
// //   //   }

// //   //   let hops = 0;
// //   //   while (current && hops < 20) {
// //   //     if (seenCardIds.has(current.id)) break;
// //   //     seenCardIds.add(current.id);
// //   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// //   //     if (!current.previousCardId) break;
// //   //     current = await cardRepository.findByIdForTenant(
// //   //       tenantId,
// //   //       current.previousCardId,
// //   //     );
// //   //     hops++;
// //   //   }

// //   //   const txsPerCard = await Promise.all(
// //   //     chain.map(async ({ cardId: id, assignedAt }) => {
// //   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
// //   //         tenantId,
// //   //         id,
// //   //       );
// //   //       return assignedAt
// //   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
// //   //         : cardTxs;
// //   //     }),
// //   //   );
// //   //   const txs = txsPerCard.flat();

// //   //   const seenTxIds = new Set<string>();
// //   //   const dedupedTxs = txs.filter((t) => {
// //   //     if (seenTxIds.has(t.id)) return false;
// //   //     seenTxIds.add(t.id);
// //   //     return true;
// //   //   });

// //   //   const results = await Promise.all(
// //   //     dedupedTxs.map(async (t) => {
// //   //       const splits =
// //   //         t.paymentMode === "MIXED"
// //   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// //   //           : [];
// //   //       return {
// //   //         ...(t.toJSON ? t.toJSON() : t),
// //   //         splits: splits.map((s) => ({
// //   //           paymentMode: s.paymentMode,
// //   //           amount: s.amount,
// //   //         })),
// //   //       };
// //   //     }),
// //   //   );

// //   //   results.sort(
// //   //     (a: any, b: any) =>
// //   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //   //   );

// //   //   return results;
// //   // }
// //   // FIXED - this used to return the ENTIRE unpaginated transaction
// //   // chain every single time (across every reissued card too), which
// //   // is exactly why the customer detail page kept growing forever for
// //   // an active account. Now: optional type-filtering (so "Wallet" vs
// //   // "Activity" can be two genuinely separate, correctly-paginated
// //   // views) and real pagination, plus device name/machine number
// //   // attached to each row so a play shows WHICH machine it happened
// //   // on instead of a generic "Play / Deduction".
// //   // async getTransactionHistory(
// //   //   tenantId: string,
// //   //   cardId: string,
// //   //   filters: { types?: string[]; page?: number; pageSize?: number } = {},
// //   // ) {
// //   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
// //   //   const seenCardIds = new Set<string>();
// //   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// //   //   if (!current) {
// //   //     throw new NotFoundError("Card not found");
// //   //   }

// //   //   let hops = 0;
// //   //   while (current && hops < 20) {
// //   //     if (seenCardIds.has(current.id)) break;
// //   //     seenCardIds.add(current.id);
// //   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// //   //     if (!current.previousCardId) break;
// //   //     current = await cardRepository.findByIdForTenant(
// //   //       tenantId,
// //   //       current.previousCardId,
// //   //     );
// //   //     hops++;
// //   //   }

// //   //   const txsPerCard = await Promise.all(
// //   //     chain.map(async ({ cardId: id, assignedAt }) => {
// //   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
// //   //         tenantId,
// //   //         id,
// //   //       );
// //   //       return assignedAt
// //   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
// //   //         : cardTxs;
// //   //     }),
// //   //   );
// //   //   const txs = txsPerCard.flat();

// //   //   const seenTxIds = new Set<string>();
// //   //   let dedupedTxs = txs.filter((t) => {
// //   //     if (seenTxIds.has(t.id)) return false;
// //   //     seenTxIds.add(t.id);
// //   //     return true;
// //   //   });

// //   //   // NEW - "Wallet" tab vs "Activity" tab filtering, applied before
// //   //   // pagination so each tab's page count is correct for what it's
// //   //   // actually showing.
// //   //   if (filters.types && filters.types.length > 0) {
// //   //     dedupedTxs = dedupedTxs.filter((t) => filters.types!.includes(t.type));
// //   //   }

// //   //   dedupedTxs.sort(
// //   //     (a, b) =>
// //   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //   //   );

// //   //   const total = dedupedTxs.length;
// //   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
// //   //   const pageSize =
// //   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
// //   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //   //   const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

// //   //   // NEW - one batch lookup for every device referenced on this
// //   //   // page, instead of a query per row.
// //   //   const deviceIds = [
// //   //     ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
// //   //   ] as string[];
// //   //   const devices =
// //   //     deviceIds.length > 0
// //   //       ? await Device.findAll({
// //   //           where: { id: { [Op.in]: deviceIds }, tenantId },
// //   //           attributes: ["id", "name", "machineNo"],
// //   //         })
// //   //       : [];
// //   //   const deviceById = new Map(devices.map((d) => [d.id, d]));

// //   //   const results = await Promise.all(
// //   //     pageTxs.map(async (t) => {
// //   //       const splits =
// //   //         t.paymentMode === "MIXED"
// //   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// //   //           : [];
// //   //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
// //   //       return {
// //   //         ...(t.toJSON ? t.toJSON() : t),
// //   //         splits: splits.map((s) => ({
// //   //           paymentMode: s.paymentMode,
// //   //           amount: s.amount,
// //   //         })),
// //   //         deviceName: device?.name ?? null, // NEW
// //   //         machineNo: device?.machineNo ?? null, // NEW
// //   //       };
// //   //     }),
// //   //   );

// //   //   return {
// //   //     transactions: results,
// //   //     pagination: { total, page, pageSize, totalPages },
// //   //   };
// //   // }
// //   // Pagination + type-filtering + device name/machine number per row.
// //   // Previously returned the ENTIRE unpaginated chain every time -
// //   // that's why the customer detail page kept growing forever for an
// //   // active account.
// //   // async getTransactionHistory(
// //   //   tenantId: string,
// //   //   cardId: string,
// //   //   filters: { types?: string[]; page?: number; pageSize?: number } = {},
// //   // ) {
// //   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
// //   //   const seenCardIds = new Set<string>();
// //   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// //   //   if (!current) {
// //   //     throw new NotFoundError("Card not found");
// //   //   }

// //   //   let hops = 0;
// //   //   while (current && hops < 20) {
// //   //     if (seenCardIds.has(current.id)) break;
// //   //     seenCardIds.add(current.id);
// //   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// //   //     if (!current.previousCardId) break;
// //   //     current = await cardRepository.findByIdForTenant(
// //   //       tenantId,
// //   //       current.previousCardId,
// //   //     );
// //   //     hops++;
// //   //   }

// //   //   const txsPerCard = await Promise.all(
// //   //     chain.map(async ({ cardId: id, assignedAt }) => {
// //   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
// //   //         tenantId,
// //   //         id,
// //   //       );
// //   //       return assignedAt
// //   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
// //   //         : cardTxs;
// //   //     }),
// //   //   );
// //   //   const txs = txsPerCard.flat();

// //   //   const seenTxIds = new Set<string>();
// //   //   let dedupedTxs = txs.filter((t) => {
// //   //     if (seenTxIds.has(t.id)) return false;
// //   //     seenTxIds.add(t.id);
// //   //     return true;
// //   //   });

// //   //   // Wallet-tab vs Activity-tab filtering, applied BEFORE pagination
// //   //   // so each tab's page count is correct for what it's showing.
// //   //   if (filters.types && filters.types.length > 0) {
// //   //     dedupedTxs = dedupedTxs.filter((t) => filters.types!.includes(t.type));
// //   //   }

// //   //   dedupedTxs.sort(
// //   //     (a, b) =>
// //   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //   //   );

// //   //   const total = dedupedTxs.length;
// //   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
// //   //   const pageSize =
// //   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
// //   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //   //   const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

// //   //   // One batch device lookup for the whole page, not a query per row.
// //   //   const deviceIds = [
// //   //     ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
// //   //   ] as string[];
// //   //   const devices =
// //   //     deviceIds.length > 0
// //   //       ? await Device.findAll({
// //   //           where: { id: { [Op.in]: deviceIds }, tenantId },
// //   //           attributes: ["id", "name", "machineNo"],
// //   //         })
// //   //       : [];
// //   //   const deviceById = new Map(devices.map((d) => [d.id, d]));

// //   //   const results = await Promise.all(
// //   //     pageTxs.map(async (t) => {
// //   //       const splits =
// //   //         t.paymentMode === "MIXED"
// //   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// //   //           : [];
// //   //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
// //   //       return {
// //   //         ...(t.toJSON ? t.toJSON() : t),
// //   //         splits: splits.map((s) => ({
// //   //           paymentMode: s.paymentMode,
// //   //           amount: s.amount,
// //   //         })),
// //   //         deviceName: device?.name ?? null,
// //   //         machineNo: device?.machineNo ?? null,
// //   //       };
// //   //     }),
// //   //   );

// //   //   return {
// //   //     transactions: results,
// //   //     pagination: { total, page, pageSize, totalPages },
// //   //   };
// //   // }
// //   async getTransactionHistory(
// //     tenantId: string,
// //     cardId: string,
// //     filters: {
// //       kind?: "wallet" | "activity";
// //       page?: number;
// //       pageSize?: number;
// //     } = {},
// //   ) {
// //     const chain: { cardId: string; assignedAt: Date | null }[] = [];
// //     const seenCardIds = new Set<string>();
// //     let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// //     if (!current) {
// //       throw new NotFoundError("Card not found");
// //     }

// //     let hops = 0;
// //     while (current && hops < 20) {
// //       if (seenCardIds.has(current.id)) break;
// //       seenCardIds.add(current.id);
// //       chain.push({ cardId: current.id, assignedAt: current.assignedAt });
// //       if (!current.previousCardId) break;
// //       current = await cardRepository.findByIdForTenant(
// //         tenantId,
// //         current.previousCardId,
// //       );
// //       hops++;
// //     }

// //     // FIXED - history is now filtered, counted and paged in the database
// //     // (see findHistoryPageForTenant). It used to load only the newest 50
// //     // rows per card, so on a busy card the older recharge disappeared
// //     // from the Wallet tab and the totals topped out at 50.
// //     const WALLET_TYPES = new Set([
// //       "recharge",
// //       "refund",
// //       "reissue_fee",
// //       "migration_credit",
// //       "merge_credit", // NEW - card-merge balance credit, same bucket as migration_credit
// //       "adjustment",
// //       "balance_refund", // NEW - card balance refund
// //       "conversion", // NEW - ticket / bonus / main conversion
// //     ]);

// //     const classify = (t: any): "wallet" | "activity" => {
// //       if (t.type === "reversal") {
// //         const ticketDelta = Number(t.amountTickets || 0);
// //         if (ticketDelta !== 0) return "activity";
// //         const moneyDelta =
// //           Number(t.amountMain || 0) + Number(t.amountBonus || 0);
// //         return moneyDelta > 0 ? "activity" : "wallet";
// //       }
// //       return WALLET_TYPES.has(t.type) ? "wallet" : "activity";
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
// //     const { rows: pageTxs, count: total } =
// //       await walletTransactionRepository.findHistoryPageForTenant(
// //         tenantId,
// //         chain,
// //         filters.kind,
// //         page,
// //         pageSize,
// //       );
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));

// //     const deviceIds = [
// //       ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices =
// //       deviceIds.length > 0
// //         ? await Device.findAll({
// //             where: { id: { [Op.in]: deviceIds }, tenantId },
// //             attributes: ["id", "name", "machineNo"],
// //           })
// //         : [];
// //     const deviceById = new Map(devices.map((d) => [d.id, d]));

// //     const results = await Promise.all(
// //       pageTxs.map(async (t) => {
// //         const splits =
// //           t.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// //             : [];
// //         const device = t.deviceId ? deviceById.get(t.deviceId) : null;
// //         return {
// //           ...(t.toJSON ? t.toJSON() : t),
// //           splits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //           deviceName: device?.name ?? null,
// //           machineNo: device?.machineNo ?? null,
// //           kind: classify(t), // NEW - so the frontend can badge a reversal correctly without re-deriving the logic
// //         };
// //       }),
// //     );

// //     return {
// //       transactions: results,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }
// //   // REMOVED (Card Categories, final phase) - the old
// //   // reserveCardStockWithinTransaction() private method used to live
// //   // here. It drew from the OLD single generic pool
// //   // (inventory_items.is_card_stock) every card creation used to use,
// //   // regardless of card type. As of this phase, card creation/reissue
// //   // no longer calls it at all - see resolveExplicitCategoryId +
// //   // cardCategoryService.resolveAndReserveStock below, used instead at
// //   // every call site this used to guard (registerCustomerWithCard x2,
// //   // migrateLegacyCustomer x2) plus two it never covered (issueCard,
// //   // reissueCard).
// //   //
// //   // It was first left in place (commented as "kept for rollback"), but
// //   // with nothing calling it anymore, TypeScript's noUnusedLocals
// //   // correctly flags an unused private method as a compile error
// //   // (TS6133) - which is exactly what crashed the server on start. So
// //   // it's now actually deleted, along with the now-unused
// //   // InventoryMovement import (it was only ever used inside this one
// //   // method). The is_card_stock COLUMN itself is still untouched in the
// //   // database (nothing drops it) - only this dead code path is gone.
// //   // getCardStockStatus() below still reads that same column directly
// //   // via InventoryItem (kept, still imported, still used there) for any
// //   // old dashboard that points at it.

// //   // NEW (Card Categories, final phase) - decides what explicitCategoryId
// //   // to hand cardCategoryService.resolveAndReserveStock at every card-
// //   // creation site in this file. An explicit pick (the cashier's manual
// //   // dropdown, or the shortage fallback picker) always wins. Failing
// //   // that, a single-card-type store - just the auto-created "Standard"
// //   // category, no Bronze/Silver/Gold split, no recharge range configured
// //   // on it - must see ZERO extra steps, so when exactly one active
// //   // category exists at this branch it's picked automatically. Anything
// //   // else (0, or 2+ categories with no single obvious pick) falls
// //   // through as null, and resolveAndReserveStock's own Package ->
// //   // amount-range resolution takes over - if THAT genuinely can't
// //   // determine one either, it throws and the cashier has to pick
// //   // manually. That's the one case this helper deliberately does not
// //   // paper over.
// //   private async resolveExplicitCategoryId(
// //     tenantId: string,
// //     locationId: string,
// //     explicitCategoryId?: string | null,
// //   ): Promise<string | null> {
// //     if (explicitCategoryId) return explicitCategoryId;
// //     const available = await cardCategoryService.listAvailableForLocation(
// //       tenantId,
// //       locationId,
// //     );
// //     return available.length === 1 ? available[0].categoryId : null;
// //   }

// //   private async evaluateVipStatusWithinTransaction(
// //     tenantId: string,
// //     customerId: string,
// //     locationId: string,
// //     transactionAmount: number,
// //     transaction: Transaction,
// //   ) {
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //       transaction,
// //     });
// //     const threshold = Number(location?.vipThreshold ?? 10000);
// //     const shouldBeVip = transactionAmount >= threshold;

// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId },
// //       transaction,
// //       // NEW - lock the row: a superadmin VIP change made at the same moment
// //       // must not be overwritten by this automatic update.
// //       lock: transaction.LOCK.UPDATE,
// //     });
// //     // NEW - a superadmin override ('on' / 'off') is never touched by the automatic rule.
// //     if (
// //       !customer ||
// //       (customer.vipMode ?? "auto") !== "auto" ||
// //       customer.isVip === shouldBeVip
// //     )
// //       return;

// //     await customer.update({ isVip: shouldBeVip }, { transaction });
// //   }

// //   async registerCustomerWithCard(
// //     creator: CreatorContext,
// //     data: RegisterCustomerWithCardDTO,
// //   ) {
// //     await this.assertLocationAllowed(creator, data.locationId);

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     const initialMain = data.initialMainAmount ?? 0;
// //     const initialBonus = data.initialBonusAmount ?? 0;
// //     const hasInitialBalance = initialMain > 0 || initialBonus > 0;

// //     if (hasInitialBalance && !data.paymentMode && !data.splits) {
// //       throw new BadRequestError(
// //         "paymentMode or splits is required when issuing a card with an initial balance",
// //       );
// //     }
// //     // FIXED (Phase A) - the splits-vs-amount check used to run here,
// //     // before the coupon (if any) is even looked up, comparing against
// //     // the UNDISCOUNTED initialMain. Moved into each transaction branch
// //     // below, after the discount is computed, comparing against the
// //     // actual finalAmount owed - the same fix applied to recharge().

// //     const existingCard = await cardRepository.findByRfidForTenant(
// //       creator.tenantId,
// //       data.rfidUid,
// //     );

// //     const referenceId = uuidv4();

// //     if (existingCard) {
// //       if (existingCard.status !== "unassigned" || existingCard.customerId) {
// //         throw new ConflictError(
// //           `RFID "${data.rfidUid}" is already registered to a card`,
// //         );
// //       }

// //       const result = await sequelize.transaction(
// //         async (transaction: Transaction) => {
// //           // NEW (Card Categories, final phase) - replaces the old
// //           // generic reserveCardStockWithinTransaction pool. This
// //           // existingCard was already assigned a category the last time
// //           // it was issued (or is a fresh "Standard" row if it's never
// //           // been through this phase's migration) - that known category
// //           // is carried over as the explicit pick rather than being
// //           // re-resolved from today's amount, UNLESS the cashier (or a
// //           // shortage picker) explicitly overrides it via data.categoryId.
// //           // Only when the card has no categoryId at all does this fall
// //           // back to the normal resolution chain.
// //           //
// //           // FIXED (multi-branch Card Categories) - "carried over as-is"
// //           // used to mean literally the old categoryId, which may belong
// //           // to a DIFFERENT branch than data.locationId (this card could
// //           // have last been issued/returned at another branch entirely).
// //           // resolveCrossBranchCategoryId translates it to the
// //           // same-named category at THIS branch when one exists, instead
// //           // of handing resolveAndReserveStock a foreign id that's
// //           // guaranteed to have no stock here - see that method's own
// //           // comment for the full "40 VIP, 6 Standard, still says out of
// //           // stock" story this was causing.
// //           const stock = await cardCategoryService.resolveAndReserveStock(
// //             creator.tenantId,
// //             data.locationId,
// //             transaction,
// //             {
// //               explicitCategoryId:
// //                 data.categoryId ??
// //                 (await cardCategoryService.resolveCrossBranchCategoryId(
// //                   creator.tenantId,
// //                   data.locationId,
// //                   existingCard.categoryId,
// //                 )) ??
// //                 (await this.resolveExplicitCategoryId(
// //                   creator.tenantId,
// //                   data.locationId,
// //                   null,
// //                 )),
// //               packageId: data.packageId ?? null,
// //               amount: initialMain,
// //             },
// //           );

// //           const customer = await customerRepository.createForTenant(
// //             creator.tenantId,
// //             {
// //               locationId: data.locationId,
// //               name: data.name,
// //               phone: data.phone,
// //               email: data.email ?? null,
// //               dob: data.dob ?? null,
// //               createdBy: creator.userId,
// //               legacyGuid: null,
// //             } as any,
// //             { transaction },
// //           );

// //           await cardRepository.updateForTenant(
// //             creator.tenantId,
// //             existingCard.id,
// //             {
// //               customerId: customer.id,
// //               issuedLocationId: data.locationId,
// //               mainBalance: initialMain.toFixed(2),
// //               bonusBalance: initialBonus.toFixed(2),
// //               // FIXED - a recycled / decommissioned card must start as a
// //               // truly blank card. Money was already overwritten here, but
// //               // e-tickets and time-play minutes were left as they were, so
// //               // a new customer silently got the previous owner's tickets.
// //               ticketBalance: 0,
// //               timePlayBalance: "0.00",
// //               expireDate: data.expireDate ?? this.defaultExpireDate(),
// //               categoryId: stock.categoryId, // NEW
// //               status: "active",
// //               assignedAt: new Date(),
// //             } as any,
// //             { transaction },
// //           );

// //           await this.evaluateVipStatusWithinTransaction(
// //             creator.tenantId,
// //             customer.id,
// //             data.locationId,
// //             initialMain,
// //             transaction,
// //           );

// //           // NEW (Phase A) - server-computed discount, genuinely
// //           // locked and validated inside this same transaction. See
// //           // recharge() for the full reasoning - identical pattern.
// //           let couponId: string | null = null;
// //           let discountAmount = 0;
// //           if (data.couponCode && hasInitialBalance) {
// //             const applied = await couponService.applyCouponWithinTransaction(
// //               creator.tenantId,
// //               {
// //                 code: data.couponCode,
// //                 customerId: customer.id,
// //                 amount: initialMain,
// //                 appliesTo: "recharge",
// //                 // NEW (branch-scope) - same reasoning as recharge() above.
// //                 locationId: data.locationId,
// //               },
// //               transaction,
// //             );
// //             couponId = applied.couponId;
// //             discountAmount = applied.discountAmount;
// //           }
// //           const finalAmount = Number((initialMain - discountAmount).toFixed(2));
// //           const discountPct =
// //             initialMain > 0
// //               ? Number(((discountAmount / initialMain) * 100).toFixed(2))
// //               : 0;

// //           if (data.splits) {
// //             const splitTotal = Number(
// //               data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //             );
// //             if (splitTotal !== finalAmount) {
// //               throw new BadRequestError(
// //                 `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// //               );
// //             }
// //           }

// //           let receiptNumber: string | null = null;
// //           if (hasInitialBalance) {
// //             receiptNumber =
// //               await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //                 creator.tenantId,
// //                 data.locationId,
// //                 transaction,
// //               );

// //             const tx =
// //               await walletTransactionRepository.createWithinTransaction(
// //                 creator.tenantId,
// //                 {
// //                   cardId: existingCard.id,
// //                   locationId: data.locationId,
// //                   cashierId: creator.userId,
// //                   type: "recharge",
// //                   amountMain: initialMain.toFixed(2),
// //                   amountBonus: initialBonus.toFixed(2),
// //                   amountTickets: 0,
// //                   discountPct: discountPct.toFixed(2),
// //                   couponId,
// //                   discountAmount: couponId ? discountAmount.toFixed(2) : null,
// //                   finalAmount: finalAmount.toFixed(2),
// //                   paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// //                   packageId: null,
// //                   referenceId,
// //                   receiptNumber,
// //                   balanceAfterMain: initialMain.toFixed(2),
// //                   balanceAfterBonus: initialBonus.toFixed(2),
// //                   balanceAfterTickets: 0,
// //                 },
// //                 transaction,
// //               );
// //             // NEW (Phase A)
// //             if (couponId) {
// //               await couponRedemptionRepository.createForTenant(
// //                 creator.tenantId,
// //                 {
// //                   couponId,
// //                   customerId: customer.id,
// //                   cardId: existingCard.id,
// //                   referenceId: `coupon-${couponId}-${customer.id}-${Date.now()}`,
// //                   walletTransactionId: tx.id,
// //                 } as any,
// //                 { transaction },
// //               );
// //             }
// //             if (data.splits) {
// //               await paymentSplitRepository.createManyWithinTransaction(
// //                 creator.tenantId,
// //                 tx.id,
// //                 data.splits,
// //                 transaction,
// //               );
// //             }
// //           }

// //           return { customer, receiptNumber, stock };
// //         },
// //       );

// //       const refreshedCard = await cardRepository.findByIdForTenant(
// //         creator.tenantId,
// //         existingCard.id,
// //       );
// //       return {
// //         customer: {
// //           id: result.customer.id,
// //           name: result.customer.name,
// //           phone: result.customer.phone,
// //         },
// //         card: this.toSummary(refreshedCard!),
// //         receiptNumber: result.receiptNumber,
// //         // NEW - same "Bronze issued instead of Gold" banner support as
// //         // issueCard/reissueCard.
// //         categorySubstituted: result.stock.substituted,
// //         requestedCategoryId: result.stock.requestedCategoryId,
// //       };
// //     }

// //     const rfidTaken = await cardRepository.isRfidTaken(
// //       creator.tenantId,
// //       data.rfidUid,
// //     );
// //     if (rfidTaken) {
// //       throw new ConflictError(
// //         `RFID "${data.rfidUid}" is already registered to a card`,
// //       );
// //     }

// //     const result = await sequelize.transaction(
// //       async (transaction: Transaction) => {
// //         // NEW (Card Categories, final phase) - a brand-new card, so
// //         // the full resolution chain applies: explicit pick ->
// //         // single-active-category auto-pick -> Package.defaultCategoryId
// //         // -> amount-range match -> manual pick required.
// //         const stock = await cardCategoryService.resolveAndReserveStock(
// //           creator.tenantId,
// //           data.locationId,
// //           transaction,
// //           {
// //             explicitCategoryId: await this.resolveExplicitCategoryId(
// //               creator.tenantId,
// //               data.locationId,
// //               data.categoryId,
// //             ),
// //             packageId: data.packageId ?? null,
// //             amount: initialMain,
// //           },
// //         );

// //         const customer = await customerRepository.createForTenant(
// //           creator.tenantId,
// //           {
// //             locationId: data.locationId,
// //             name: data.name,
// //             phone: data.phone,
// //             email: data.email ?? null,
// //             dob: data.dob ?? null,
// //             createdBy: creator.userId,
// //             legacyGuid: null,
// //           } as any,
// //           { transaction },
// //         );

// //         const card = await cardRepository.createForTenant(
// //           creator.tenantId,
// //           {
// //             customerId: customer.id,
// //             issuedLocationId: data.locationId,
// //             rfidUid: data.rfidUid,
// //             categoryId: stock.categoryId, // NEW
// //             expireDate: data.expireDate ?? this.defaultExpireDate(),
// //             mainBalance: initialMain.toFixed(2),
// //             bonusBalance: initialBonus.toFixed(2),
// //             status: "active",
// //             assignedAt: new Date(),
// //             legacyGuid: null,
// //           } as any,
// //           { transaction },
// //         );

// //         await this.evaluateVipStatusWithinTransaction(
// //           creator.tenantId,
// //           customer.id,
// //           data.locationId,
// //           initialMain,
// //           transaction,
// //         );

// //         // NEW (Phase A) - same pattern as the branch above.
// //         let couponId: string | null = null;
// //         let discountAmount = 0;
// //         if (data.couponCode && hasInitialBalance) {
// //           const applied = await couponService.applyCouponWithinTransaction(
// //             creator.tenantId,
// //             {
// //               code: data.couponCode,
// //               customerId: customer.id,
// //               amount: initialMain,
// //               appliesTo: "recharge",
// //               // NEW (branch-scope) - same reasoning as recharge() above.
// //               locationId: data.locationId,
// //             },
// //             transaction,
// //           );
// //           couponId = applied.couponId;
// //           discountAmount = applied.discountAmount;
// //         }
// //         const finalAmount = Number((initialMain - discountAmount).toFixed(2));
// //         const discountPct =
// //           initialMain > 0
// //             ? Number(((discountAmount / initialMain) * 100).toFixed(2))
// //             : 0;

// //         if (data.splits) {
// //           const splitTotal = Number(
// //             data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //           );
// //           if (splitTotal !== finalAmount) {
// //             throw new BadRequestError(
// //               `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// //             );
// //           }
// //         }

// //         let receiptNumber: string | null = null;
// //         if (hasInitialBalance) {
// //           receiptNumber =
// //             await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //               creator.tenantId,
// //               data.locationId,
// //               transaction,
// //             );

// //           const tx = await walletTransactionRepository.createWithinTransaction(
// //             creator.tenantId,
// //             {
// //               cardId: card.id,
// //               locationId: data.locationId,
// //               cashierId: creator.userId,
// //               type: "recharge",
// //               amountMain: initialMain.toFixed(2),
// //               amountBonus: initialBonus.toFixed(2),
// //               amountTickets: 0,
// //               discountPct: discountPct.toFixed(2),
// //               couponId,
// //               discountAmount: couponId ? discountAmount.toFixed(2) : null,
// //               finalAmount: finalAmount.toFixed(2),
// //               paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// //               packageId: null,
// //               referenceId,
// //               receiptNumber,
// //               balanceAfterMain: initialMain.toFixed(2),
// //               balanceAfterBonus: initialBonus.toFixed(2),
// //               balanceAfterTickets: 0,
// //             },
// //             transaction,
// //           );
// //           // NEW (Phase A)
// //           if (couponId) {
// //             await couponRedemptionRepository.createForTenant(
// //               creator.tenantId,
// //               {
// //                 couponId,
// //                 customerId: customer.id,
// //                 cardId: card.id,
// //                 referenceId: `coupon-${couponId}-${customer.id}-${Date.now()}`,
// //                 walletTransactionId: tx.id,
// //               } as any,
// //               { transaction },
// //             );
// //           }
// //           if (data.splits) {
// //             await paymentSplitRepository.createManyWithinTransaction(
// //               creator.tenantId,
// //               tx.id,
// //               data.splits,
// //               transaction,
// //             );
// //           }
// //         }

// //         return { customer, card, receiptNumber, stock };
// //       },
// //     );

// //     return {
// //       customer: {
// //         id: result.customer.id,
// //         name: result.customer.name,
// //         phone: result.customer.phone,
// //       },
// //       card: this.toSummary(result.card),
// //       receiptNumber: result.receiptNumber,
// //       // NEW - same "Bronze issued instead of Gold" banner support as
// //       // issueCard/reissueCard.
// //       categorySubstituted: result.stock.substituted,
// //       requestedCategoryId: result.stock.requestedCategoryId,
// //     };
// //   }

// //   // NEW - onboards a customer from the OLD, separate software system
// //   // that isn't integrated with this one at all. The cashier reads
// //   // that customer's balance/bonus/tickets off the old system's own
// //   // screen and types them in here manually - there is no data import,
// //   // no shared database, no API between the two systems. This method
// //   // exists specifically so that manual entry produces a real,
// //   // auditable wallet transaction (type: "migration_credit") instead
// //   // of a raw balance edit with no trail.
// //   //
// //   // Deliberately mirrors registerCustomerWithCard()'s two branches
// //   // (brand-new RFID vs. reusing a previously-reset card) and its
// //   // card-stock reservation - a migrated customer still needs a real
// //   // physical card handed to them today, so the same stock check
// //   // applies. The one thing this method does NOT do is validate any
// //   // payment - there's no paymentMode, no splits, because no money is
// //   // being collected. The whole point of migration_credit as its own
// //   // type is that it must never be counted as revenue anywhere
// //   // getRevenue() or the reports sum "recharge" transactions.
// //   // Public entry. With legacy_migration mode "off" (default) this behaves
// //   // exactly as before. Otherwise the secure gate verifies the signed code,
// //   // OTP and approvals, and supplies the amounts.
// //   async migrateLegacyCustomer(
// //     creator: CreatorContext,
// //     data: MigrateLegacyCustomerDTO,
// //   ) {
// //     const gate = await legacyMigrationService.gate(creator, data);

// //     if (gate.kind === "replay") {
// //       // Same request sent twice (double click / retry): return the original.
// //       const card = await cardRepository.findByIdForTenant(
// //         creator.tenantId,
// //         gate.cardId,
// //       );
// //       const customer = await customerRepository.findByIdForTenant(
// //         creator.tenantId,
// //         gate.customerId,
// //       );
// //       if (card && customer) {
// //         return {
// //           customer: {
// //             id: customer.id,
// //             name: customer.name,
// //             phone: customer.phone,
// //           },
// //           card: this.toSummary(card),
// //           receiptNumber: null,
// //           migrated: true,
// //           replayed: true,
// //           categorySubstituted: false,
// //           requestedCategoryId: null,
// //         };
// //       }
// //       throw new ConflictError("This old card was already migrated.");
// //     }

// //     const prepared = gate.kind === "prepared" ? gate.prepared : null;
// //     const result = await this.executeLegacyMigration(creator, data, prepared);
// //     if (prepared) {
// //       await prepared.afterCommit({
// //         customerId: result.customer.id,
// //         cardId: result.card.id,
// //         locationId: data.locationId,
// //       });
// //     }
// //     return result;
// //   }

// //   // Customer already migrated once and later finds another old card.
// //   // Adds the signed balance to their CURRENT card (same rules as the first
// //   // migration, plus a phone check against the number on file).
// //   async migrateAdditionalLegacy(
// //     creator: CreatorContext,
// //     cardId: string,
// //     dto: LegacyAdditionalDTO,
// //   ) {
// //     const cardInfo = await cardRepository.findByIdForTenant(
// //       creator.tenantId,
// //       cardId,
// //     );
// //     if (!cardInfo || !cardInfo.customerId) {
// //       throw new NotFoundError("Card not found or not linked to a customer");
// //     }
// //     const customer = await customerRepository.findByIdForTenant(
// //       creator.tenantId,
// //       cardInfo.customerId,
// //     );
// //     if (!customer) throw new NotFoundError("Customer not found");

// //     const prepared = await legacyMigrationService.prepareAdditional(
// //       creator,
// //       {
// //         id: cardInfo.id,
// //         customerId: cardInfo.customerId,
// //         issuedLocationId: cardInfo.issuedLocationId ?? null,
// //       },
// //       customer.phone,
// //       dto,
// //     );
// //     const locationId = prepared.locationId;
// //     const referenceId = uuidv4();

// //     const out = await sequelize.transaction(
// //       async (transaction: Transaction) => {
// //         const card = await cardRepository.findByIdForUpdate(
// //           creator.tenantId,
// //           cardId,
// //           transaction,
// //         );
// //         if (!card || card.status !== "active") {
// //           throw new BadRequestError("This card is not active");
// //         }
// //         const newMain = parseFloat(card.mainBalance) + prepared.main;
// //         const newBonus = parseFloat(card.bonusBalance) + prepared.bonus;
// //         const newTickets = card.ticketBalance + prepared.tickets;

// //         await cardRepository.updateForTenant(
// //           creator.tenantId,
// //           card.id,
// //           {
// //             mainBalance: newMain.toFixed(2),
// //             bonusBalance: newBonus.toFixed(2),
// //             ticketBalance: newTickets,
// //           } as any,
// //           { transaction },
// //         );

// //         const receiptNumber =
// //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //             creator.tenantId,
// //             locationId,
// //             transaction,
// //           );

// //         const walletTx =
// //           await walletTransactionRepository.createWithinTransaction(
// //             creator.tenantId,
// //             {
// //               cardId: card.id,
// //               locationId,
// //               cashierId: creator.userId,
// //               type: "migration_credit" as const,
// //               amountMain: prepared.main.toFixed(2),
// //               amountBonus: prepared.bonus.toFixed(2),
// //               amountTickets: prepared.tickets,
// //               discountPct: "0.00",
// //               finalAmount: "0.00",
// //               paymentMode: null,
// //               packageId: null,
// //               referenceId,
// //               receiptNumber,
// //               balanceAfterMain: newMain.toFixed(2),
// //               balanceAfterBonus: newBonus.toFixed(2),
// //               balanceAfterTickets: newTickets,
// //             },
// //             transaction,
// //           );

// //         await this.evaluateVipStatusWithinTransaction(
// //           creator.tenantId,
// //           customer.id,
// //           locationId,
// //           newMain,
// //           transaction,
// //         );

// //         await prepared.persist(transaction, {
// //           customerId: customer.id,
// //           cardId: card.id,
// //           walletTransactionId: walletTx.id,
// //         });
// //         return { receiptNumber, newMain, newBonus, newTickets };
// //       },
// //     );

// //     await prepared.afterCommit({
// //       customerId: customer.id,
// //       cardId,
// //       locationId,
// //     });
// //     return {
// //       added: {
// //         main: prepared.main,
// //         bonus: prepared.bonus,
// //         tickets: prepared.tickets,
// //       },
// //       newBalance: {
// //         main: out.newMain,
// //         bonus: out.newBonus,
// //         tickets: out.newTickets,
// //       },
// //       receiptNumber: out.receiptNumber,
// //     };
// //   }

// //   // Store Manager / super admin only: customer has no old card AND no record.
// //   async migrateLegacyManual(creator: CreatorContext, dto: LegacyManualDTO) {
// //     const prepared = await legacyMigrationService.prepareManual(creator, dto);
// //     const result = await this.executeLegacyMigration(
// //       creator,
// //       {
// //         name: dto.name,
// //         phone: dto.phone,
// //         email: dto.email,
// //         dob: dto.dob,
// //         locationId: dto.locationId,
// //         rfidUid: dto.rfidUid,
// //         categoryId: dto.categoryId,
// //       } as MigrateLegacyCustomerDTO,
// //       prepared,
// //     );
// //     await prepared.afterCommit({
// //       customerId: result.customer.id,
// //       cardId: result.card.id,
// //       locationId: dto.locationId,
// //     });
// //     return result;
// //   }

// //   private async executeLegacyMigration(
// //     creator: CreatorContext,
// //     data: MigrateLegacyCustomerDTO,
// //     prepared: PreparedMigration | null,
// //   ) {
// //     await this.assertLocationAllowed(creator, data.locationId);

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     // When the secure migration check is ON, the amounts come from the
// //     // SIGNED code (prepared), never from the request body.
// //     const mainBalance = prepared
// //       ? prepared.main
// //       : (data.legacyMainBalance ?? 0);
// //     const bonusBalance = prepared
// //       ? prepared.bonus
// //       : (data.legacyBonusBalance ?? 0);
// //     const ticketBalance = prepared
// //       ? prepared.tickets
// //       : (data.legacyTicketBalance ?? 0);
// //     const legacyKey = prepared
// //       ? prepared.primaryKey
// //       : (data.legacyReference ?? null);

// //     const existingCard = await cardRepository.findByRfidForTenant(
// //       creator.tenantId,
// //       data.rfidUid,
// //     );

// //     const referenceId = uuidv4();

// //     // Shared by both branches below - the actual migration audit
// //     // trail. amountMain/amountBonus carry the migrated cash-value
// //     // balance; amountTickets carries the migrated token count on the
// //     // exact same row, since this is one migration event, not three
// //     // separate actions. finalAmount is 0.00 deliberately - nothing
// //     // was actually collected today.
// //     const buildMigrationTxPayload = (
// //       cardId: string,
// //       receiptNumber: string | null,
// //     ) => ({
// //       cardId,
// //       locationId: data.locationId,
// //       cashierId: creator.userId,
// //       type: "migration_credit" as const,
// //       amountMain: mainBalance.toFixed(2),
// //       amountBonus: bonusBalance.toFixed(2),
// //       amountTickets: ticketBalance,
// //       discountPct: "0.00",
// //       finalAmount: "0.00",
// //       paymentMode: null,
// //       packageId: null,
// //       referenceId,
// //       receiptNumber,
// //       balanceAfterMain: mainBalance.toFixed(2),
// //       balanceAfterBonus: bonusBalance.toFixed(2),
// //       balanceAfterTickets: ticketBalance,
// //     });

// //     if (existingCard) {
// //       if (existingCard.status !== "unassigned" || existingCard.customerId) {
// //         throw new ConflictError(
// //           `RFID "${data.rfidUid}" is already registered to a card`,
// //         );
// //       }

// //       const result = await sequelize.transaction(
// //         async (transaction: Transaction) => {
// //           // NEW (Card Categories, final phase) - same treatment as
// //           // registerCustomerWithCard's existingCard branch: a migrated
// //           // customer still gets handed a REAL physical card today, so
// //           // it draws from card_category_stock. The card's own
// //           // previously-assigned category (if any) carries over as the
// //           // explicit pick.
// //           //
// //           // FIXED (multi-branch Card Categories) - same cross-branch
// //           // translation as registerCustomerWithCard above - see
// //           // resolveCrossBranchCategoryId's comment for why a raw
// //           // existingCard.categoryId carryover could never find stock at
// //           // a branch other than the one the card was last issued at.
// //           const stock = await cardCategoryService.resolveAndReserveStock(
// //             creator.tenantId,
// //             data.locationId,
// //             transaction,
// //             {
// //               explicitCategoryId:
// //                 data.categoryId ??
// //                 (await cardCategoryService.resolveCrossBranchCategoryId(
// //                   creator.tenantId,
// //                   data.locationId,
// //                   existingCard.categoryId,
// //                 )) ??
// //                 (await this.resolveExplicitCategoryId(
// //                   creator.tenantId,
// //                   data.locationId,
// //                   null,
// //                 )),
// //               // CHANGED - the migrated card's category follows the card's
// //               // WHOLE old value (main + bonus), the same way the cashier
// //               // hands the physical card out. It used to look at main only.
// //               amount: mainBalance + bonusBalance,
// //             },
// //           );

// //           const customer = await customerRepository.createForTenant(
// //             creator.tenantId,
// //             {
// //               locationId: data.locationId,
// //               name: data.name,
// //               phone: data.phone,
// //               email: data.email ?? null,
// //               dob: data.dob ?? null,
// //               createdBy: creator.userId,
// //               legacyGuid: legacyKey,
// //             } as any,
// //             { transaction },
// //           );

// //           await cardRepository.updateForTenant(
// //             creator.tenantId,
// //             existingCard.id,
// //             {
// //               customerId: customer.id,
// //               issuedLocationId: data.locationId,
// //               mainBalance: mainBalance.toFixed(2),
// //               bonusBalance: bonusBalance.toFixed(2),
// //               ticketBalance,
// //               expireDate: this.defaultExpireDate(),
// //               categoryId: stock.categoryId, // NEW
// //               status: "active",
// //               assignedAt: new Date(),
// //             } as any,
// //             { transaction },
// //           );

// //           await this.evaluateVipStatusWithinTransaction(
// //             creator.tenantId,
// //             customer.id,
// //             data.locationId,
// //             mainBalance,
// //             transaction,
// //           );

// //           const receiptNumber =
// //             await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //               creator.tenantId,
// //               data.locationId,
// //               transaction,
// //             );

// //           const walletTx =
// //             await walletTransactionRepository.createWithinTransaction(
// //               creator.tenantId,
// //               buildMigrationTxPayload(existingCard.id, receiptNumber),
// //               transaction,
// //             );

// //           if (prepared) {
// //             await prepared.persist(transaction, {
// //               customerId: customer.id,
// //               cardId: existingCard.id,
// //               walletTransactionId: walletTx.id,
// //             });
// //           }

// //           return { customer, receiptNumber, stock };
// //         },
// //       );

// //       const refreshedCard = await cardRepository.findByIdForTenant(
// //         creator.tenantId,
// //         existingCard.id,
// //       );
// //       return {
// //         customer: {
// //           id: result.customer.id,
// //           name: result.customer.name,
// //           phone: result.customer.phone,
// //         },
// //         card: this.toSummary(refreshedCard!),
// //         receiptNumber: result.receiptNumber,
// //         migrated: true,
// //         categorySubstituted: result.stock.substituted,
// //         requestedCategoryId: result.stock.requestedCategoryId,
// //       };
// //     }

// //     const rfidTaken = await cardRepository.isRfidTaken(
// //       creator.tenantId,
// //       data.rfidUid,
// //     );
// //     if (rfidTaken) {
// //       throw new ConflictError(
// //         `RFID "${data.rfidUid}" is already registered to a card`,
// //       );
// //     }

// //     const result = await sequelize.transaction(
// //       async (transaction: Transaction) => {
// //         // NEW (Card Categories, final phase) - a brand-new card, same
// //         // full resolution chain as registerCustomerWithCard's own
// //         // brand-new branch. No packageId on this DTO (a legacy
// //         // migration isn't tied to a package sale), so it's explicit
// //         // pick -> single-active-category auto-pick -> amount-range
// //         // match against the migrated balance.
// //         const stock = await cardCategoryService.resolveAndReserveStock(
// //           creator.tenantId,
// //           data.locationId,
// //           transaction,
// //           {
// //             explicitCategoryId: await this.resolveExplicitCategoryId(
// //               creator.tenantId,
// //               data.locationId,
// //               data.categoryId,
// //             ),
// //             // CHANGED - main + bonus (see the same change above).
// //             amount: mainBalance + bonusBalance,
// //           },
// //         );

// //         const customer = await customerRepository.createForTenant(
// //           creator.tenantId,
// //           {
// //             locationId: data.locationId,
// //             name: data.name,
// //             phone: data.phone,
// //             email: data.email ?? null,
// //             dob: data.dob ?? null,
// //             createdBy: creator.userId,
// //             legacyGuid: legacyKey,
// //           } as any,
// //           { transaction },
// //         );

// //         const card = await cardRepository.createForTenant(
// //           creator.tenantId,
// //           {
// //             customerId: customer.id,
// //             issuedLocationId: data.locationId,
// //             rfidUid: data.rfidUid,
// //             categoryId: stock.categoryId, // NEW
// //             expireDate: this.defaultExpireDate(),
// //             mainBalance: mainBalance.toFixed(2),
// //             bonusBalance: bonusBalance.toFixed(2),
// //             ticketBalance,
// //             status: "active",
// //             assignedAt: new Date(),
// //             legacyGuid: null,
// //           } as any,
// //           { transaction },
// //         );

// //         await this.evaluateVipStatusWithinTransaction(
// //           creator.tenantId,
// //           customer.id,
// //           data.locationId,
// //           mainBalance,
// //           transaction,
// //         );

// //         const receiptNumber =
// //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //             creator.tenantId,
// //             data.locationId,
// //             transaction,
// //           );

// //         const walletTx =
// //           await walletTransactionRepository.createWithinTransaction(
// //             creator.tenantId,
// //             buildMigrationTxPayload(card.id, receiptNumber),
// //             transaction,
// //           );

// //         if (prepared) {
// //           await prepared.persist(transaction, {
// //             customerId: customer.id,
// //             cardId: card.id,
// //             walletTransactionId: walletTx.id,
// //           });
// //         }

// //         return { customer, card, receiptNumber, stock };
// //       },
// //     );

// //     return {
// //       customer: {
// //         id: result.customer.id,
// //         name: result.customer.name,
// //         phone: result.customer.phone,
// //       },
// //       card: this.toSummary(result.card),
// //       receiptNumber: result.receiptNumber,
// //       migrated: true,
// //       categorySubstituted: result.stock.substituted,
// //       requestedCategoryId: result.stock.requestedCategoryId,
// //     };
// //   }

// //   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
// //     // NEW (multi-branch) - the actor must be allowed to act at the
// //     // branch they say they're resetting from (super_admin exempt),
// //     // same check reissueCard/issueCard already use. This is what lets
// //     // getCardResetHistory show the reset to the RIGHT branch's
// //     // manager below, not just the card's home branch.
// //     await this.assertLocationAllowed(creator, data.locationId);

// //     return sequelize.transaction(async (transaction) => {
// //       const card = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         cardId,
// //         transaction,
// //       );
// //       if (!card) throw new NotFoundError("Card not found");
// //       if (!card.customerId)
// //         throw new BadRequestError("This card isn't linked to a customer");

// //       const mainBalance = parseFloat(card.mainBalance);
// //       const bonusBalance = parseFloat(card.bonusBalance);

// //       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
// //         throw new BadRequestError(
// //           `This card still has ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before resetting.`,
// //         );
// //       }

// //       await cardResetLogRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           cardId: card.id,
// //           previousCustomerId: card.customerId,
// //           resetBy: creator.userId,
// //           locationId: data.locationId,
// //           reason: data.reason,
// //           remarks: data.remarks ?? null,
// //           mainBalanceAtReset: mainBalance.toFixed(2),
// //           bonusBalanceAtReset: bonusBalance.toFixed(2),
// //           ticketBalanceAtReset: card.ticketBalance,
// //         } as any,
// //         { transaction },
// //       );

// //       await customerRepository.updateForTenant(
// //         creator.tenantId,
// //         card.customerId,
// //         { deletedAt: new Date() } as any,
// //         { transaction },
// //       );

// //       // FIXED (multi-branch Card Categories) - the physical card is
// //       // back in hand RIGHT NOW at data.locationId (wherever this reset
// //       // is actually happening), which is very often NOT card.issued
// //       // LocationId (wherever it was first issued or last reissued -
// //       // see Amritsar/Jalandhar in the bug report this was written for).
// //       // Crediting the stock back to the card's old, distant home branch
// //       // is wrong twice over: the branch that actually has the physical
// //       // card sitting at its counter sees no increase at all, while a
// //       // phantom +1 appears at a branch that has no such card anywhere
// //       // near it. resolveCrossBranchCategoryId translates the card's
// //       // category to THIS branch's own same-named equivalent (same
// //       // helper reissueCard uses on the reservation side) before the
// //       // release, and the card record itself is updated to match - its
// //       // home branch and category now genuinely follow wherever it
// //       // physically sits, exactly like reissueCard already does for a
// //       // brand-new card.
// //       const releaseCategoryId =
// //         await cardCategoryService.resolveCrossBranchCategoryId(
// //           creator.tenantId,
// //           data.locationId,
// //           card.categoryId,
// //         );

// //       await card.update(
// //         {
// //           customerId: null,
// //           mainBalance: "0.00",
// //           bonusBalance: "0.00",
// //           ticketBalance: 0,
// //           timePlayBalance: "0.00",
// //           status: "unassigned",
// //           assignedAt: null,
// //           previousCardId: null,
// //           issuedLocationId: data.locationId,
// //           categoryId: releaseCategoryId,
// //         } as any,
// //         { transaction },
// //       );

// //       // A pre-migration card with no categoryId at all (or one with no
// //       // name-equivalent at this branch) resolves to null here, same
// //       // graceful no-op releaseStockWithinTransaction already treats a
// //       // null categoryId as - nothing to credit back, nothing crashes.
// //       await cardCategoryService.releaseStockWithinTransaction(
// //         creator.tenantId,
// //         data.locationId,
// //         releaseCategoryId,
// //         transaction,
// //       );

// //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// //     });
// //   }

// //   async recycleLostCard(
// //     creator: CreatorContext,
// //     cardId: string,
// //     data: RecycleLostCardDTO,
// //   ) {
// //     return sequelize.transaction(async (transaction) => {
// //       const card = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         cardId,
// //         transaction,
// //       );
// //       if (!card) throw new NotFoundError("Card not found");
// //       if (card.status !== "lost") {
// //         throw new BadRequestError(
// //           "Only a card marked lost can be recycled this way",
// //         );
// //       }

// //       const mainBalance = parseFloat(card.mainBalance);
// //       const bonusBalance = parseFloat(card.bonusBalance);

// //       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
// //         throw new BadRequestError(
// //           `This card still shows ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before recycling.`,
// //         );
// //       }

// //       const previousCustomerId = card.customerId;
// //       if (!previousCustomerId) {
// //         throw new BadRequestError(
// //           "This card has no previous customer on record",
// //         );
// //       }

// //       await cardResetLogRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           cardId: card.id,
// //           previousCustomerId,
// //           resetBy: creator.userId,
// //           reason: "card_recycled_after_reissue",
// //           remarks: data.remarks ?? null,
// //           mainBalanceAtReset: mainBalance.toFixed(2),
// //           bonusBalanceAtReset: bonusBalance.toFixed(2),
// //           ticketBalanceAtReset: card.ticketBalance,
// //         } as any,
// //         { transaction },
// //       );

// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         card.id,
// //         {
// //           customerId: null,
// //           mainBalance: "0.00",
// //           bonusBalance: "0.00",
// //           ticketBalance: 0,
// //           timePlayBalance: "0.00",
// //           status: "unassigned",
// //           assignedAt: null,
// //           previousCardId: null,
// //         } as any,
// //         { transaction },
// //       );

// //       // NEW (Card Categories, final phase) - same reasoning as
// //       // resetCard above: a lost card being recycled is a physical card
// //       // genuinely coming BACK into hand (it was never actually lost,
// //       // or was found after a reissue already replaced it), so its
// //       // category's stock count is credited back by 1 here too.
// //       await cardCategoryService.releaseStockWithinTransaction(
// //         creator.tenantId,
// //         card.issuedLocationId,
// //         card.categoryId,
// //         transaction,
// //       );

// //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// //     });
// //   }

// //   // FIXED - the actual bug from the pagination audit. This was a bare
// //   // findAll() with no limit/offset - every lost card at a branch,
// //   // every time, no matter how many. findAndCountAll now does the real
// //   // limiting, and the N+1 reissue lookup below only runs on this
// //   // page's cards, not every lost card the tenant has ever had.
// //   async listLostCards(
// //     creator: CreatorContext,
// //     locationId?: string,
// //     page = 1,
// //     pageSize = 25,
// //   ) {
// //     const where: any = { tenantId: creator.tenantId, status: "lost" };
// //     if (creator.role === "tenant_super_admin") {
// //       if (locationId) where.issuedLocationId = locationId;
// //     } else {
// //       // CHANGED (multi-branch) - a card only ever becomes "lost" as a
// //       // side effect of reissueCard(), and that reissue can happen at a
// //       // DIFFERENT branch than the card's own home (issuedLocationId),
// //       // which never gets touched on the old card. So a branch must see
// //       // a lost card both when it's their own card's home branch (as
// //       // before) AND when the loss/reissue actually happened at their
// //       // branch - otherwise the branch where the customer physically
// //       // reported it lost would never see it in this list.
// //       const reissuesAtOwnBranch = await CardReissue.findAll({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: creator.locationIds },
// //         },
// //         attributes: ["oldCardId"],
// //       });
// //       const lostAtOwnBranchIds = reissuesAtOwnBranch.map((r) => r.oldCardId);

// //       where[Op.or as any] = [
// //         { issuedLocationId: { [Op.in]: creator.locationIds } },
// //         {
// //           id: {
// //             [Op.in]: lostAtOwnBranchIds.length ? lostAtOwnBranchIds : [null],
// //           },
// //         },
// //       ];
// //     }

// //     const { rows: cards, count } = await Card.findAndCountAll({
// //       where,
// //       include: [
// //         {
// //           model: Customer,
// //           paranoid: false,
// //           attributes: ["id", "name", "phone"],
// //         },
// //         { model: Location, attributes: ["id", "name"] },
// //       ],
// //       order: [["updatedAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //       distinct: true,
// //     });

// //     const results = await Promise.all(
// //       cards.map(async (card) => {
// //         const reissue = await CardReissue.findOne({
// //           where: { tenantId: creator.tenantId, oldCardId: card.id },
// //           include: [
// //             {
// //               model: Card,
// //               as: "newCard",
// //               attributes: ["id", "rfidUid", "status"],
// //             },
// //             { model: User, as: "processor", attributes: ["id", "name"] },
// //             // NEW (multi-branch) - the branch where this card was
// //             // actually reported lost/reissued, which can differ from
// //             // the card's own home branch above.
// //             { model: Location, attributes: ["id", "name"] },
// //           ],
// //           order: [["createdAt", "DESC"]],
// //         });
// //         return {
// //           ...card.toJSON(),
// //           reissuedAs: reissue ? reissue.toJSON() : null,
// //           lostAtLocationId: reissue ? reissue.locationId : null,
// //           lostAtLocationName: (reissue as any)?.Location?.name ?? null,
// //         };
// //       }),
// //     );

// //     return {
// //       cards: results,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   async archiveCard(
// //     creator: CreatorContext,
// //     cardId: string,
// //     data: ArchiveCardDTO,
// //   ) {
// //     const card = await cardRepository.findByIdForTenant(
// //       creator.tenantId,
// //       cardId,
// //     );
// //     if (!card) throw new NotFoundError("Card not found");
// //     if (card.status !== "unassigned") {
// //       throw new BadRequestError(
// //         "Only an unassigned (already recycled) card can be archived",
// //       );
// //     }
// //     await cardRepository.updateForTenant(creator.tenantId, card.id, {
// //       deletedAt: new Date(),
// //     } as any);
// //     return { cardId: card.id, archived: true };
// //   }

// //   async reverseLastTransaction(
// //     creator: CreatorContext,
// //     transactionId: string,
// //     data: ReverseTransactionDTO,
// //   ) {
// //     // NEW - recording how the money was handed back needs the
// //     // "cards.refund" permission. A plain reversal (no payout) is untouched.
// //     if ((data as any).payout) {
// //       await cardRefundService.assertCanRecordPayout(creator);
// //     }
// //     return sequelize.transaction(async (transaction) => {
// //       const txn = await walletTransactionRepository.findByIdForTenant(
// //         creator.tenantId,
// //         transactionId,
// //         { transaction },
// //       );
// //       if (!txn) throw new NotFoundError("Transaction not found");
// //       // NEW (multi-branch) - a transaction is reversible only from the
// //       // branch where it actually happened (txn.locationId), not by
// //       // whichever branch the card's customer happens to be a "home"
// //       // member of. A tenant_super_admin can still reverse from
// //       // anywhere. This stops Branch B from reversing a sale that
// //       // happened at Branch A just because the card is one Branch B
// //       // also served the same customer on.
// //       if (
// //         creator.role !== "tenant_super_admin" &&
// //         !creator.locationIds.includes(txn.locationId)
// //       ) {
// //         throw new ForbiddenError(
// //           "You can only reverse a transaction that happened at your own branch",
// //         );
// //       }
// //       if (txn.isReversed) {
// //         throw new BadRequestError("This transaction has already been reversed");
// //       }
// //       if (txn.type === "reversal") {
// //         throw new BadRequestError("A reversal entry can't itself be reversed");
// //       }
// //       // NEW - refunds and conversions have their own proof records and their
// //       // own (same-day, checked) undo path - they can't be undone with the
// //       // generic reverse, which would add the wrong balances back.
// //       if (txn.type === "balance_refund" || txn.type === "conversion") {
// //         throw new BadRequestError(
// //           txn.type === "balance_refund"
// //             ? "A card refund can't be reversed here. If it was a mistake, add the amount back with a manager adjustment."
// //             : "Undo a conversion from the card's conversion history, not from here.",
// //         );
// //       }

// //       const card = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         txn.cardId,
// //         transaction,
// //       );
// //       if (!card) throw new NotFoundError("Card not found");

// //       const latest = await walletTransactionRepository.findLatestForCard(
// //         creator.tenantId,
// //         txn.cardId,
// //       );
// //       if (!latest || latest.id !== txn.id) {
// //         throw new BadRequestError(
// //           "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
// //         );
// //       }

// //       const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
// //       const deltaMain = sign * parseFloat(txn.amountMain);
// //       const deltaBonus = sign * parseFloat(txn.amountBonus);
// //       const deltaTickets = sign * (txn.amountTickets ?? 0);

// //       const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
// //         2,
// //       );
// //       const newBonusBalance = (
// //         parseFloat(card.bonusBalance) + deltaBonus
// //       ).toFixed(2);
// //       const newTicketBalance = card.ticketBalance + deltaTickets;

// //       if (
// //         Number(newMainBalance) < 0 ||
// //         Number(newBonusBalance) < 0 ||
// //         newTicketBalance < 0
// //       ) {
// //         throw new BadRequestError(
// //           "Reversing this would push the card below zero - some of that balance has already been spent.",
// //         );
// //       }

// //       await card.update(
// //         {
// //           mainBalance: newMainBalance,
// //           bonusBalance: newBonusBalance,
// //           ticketBalance: newTicketBalance,
// //         } as any,
// //         { transaction },
// //       );

// //       await walletTransactionRepository.updateForTenant(
// //         creator.tenantId,
// //         txn.id,
// //         {
// //           isReversed: true,
// //           reversedAt: new Date(),
// //           reversedBy: creator.userId,
// //           reversalReason: data.reason,
// //           reversalRemarks: data.remarks ?? null,
// //         } as any,
// //         { transaction },
// //       );

// //       // NEW - reversing a legacy migration / card merge must also RELEASE its
// //       // claim(s). Otherwise the old card stays "already migrated" for ever and
// //       // cannot be migrated again to the right customer. The claim is kept as
// //       // "voided" (never deleted) so the audit trail survives. Runs in the same
// //       // DB transaction as the reversal. Does nothing for any other txn type.
// //       if (txn.type === "migration_credit") {
// //         await LegacyMigrationClaim.update(
// //           { status: "voided" },
// //           {
// //             where: {
// //               tenantId: creator.tenantId,
// //               walletTransactionId: txn.id,
// //               status: "active",
// //             },
// //             transaction,
// //           },
// //         );
// //       }

// //       const reversalRow =
// //         await walletTransactionRepository.createWithinTransaction(
// //           creator.tenantId,
// //           {
// //             cardId: txn.cardId,
// //             locationId: txn.locationId,
// //             cashierId: creator.userId,
// //             type: "reversal",
// //             amountMain: deltaMain.toFixed(2),
// //             amountBonus: deltaBonus.toFixed(2),
// //             amountTickets: deltaTickets,
// //             discountPct: "0.00",
// //             finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
// //             paymentMode: null,
// //             packageId: txn.packageId ?? null,
// //             referenceId: `reversal-${txn.id}`,
// //             balanceAfterMain: newMainBalance,
// //             balanceAfterBonus: newBonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //           },
// //           transaction,
// //         );

// //       // NEW - OPTIONAL: how the money was handed back to the customer (cash /
// //       // UPI / card / bank / "never paid"). Not sent => nothing changes, the
// //       // reversal behaves exactly as it always did.
// //       let payoutRecord: any = null;
// //       if ((data as any).payout) {
// //         payoutRecord = await cardRefundService.recordReversalPayout(
// //           creator as any,
// //           txn,
// //           reversalRow.id,
// //           (data as any).payout,
// //           transaction,
// //         );
// //       }

// //       // NEW - a reversed recharge must also take back the VIP it earned (e.g. a
// //       // mistaken Rs 30,000 recharge). Recomputed from the customer's latest recharge
// //       // that is STILL valid; a superadmin override ('on'/'off') is left alone.
// //       if (txn.type === "recharge" && card.customerId) {
// //         await vipService.recomputeAutoWithinTransaction(
// //           creator.tenantId,
// //           card.customerId,
// //           transaction,
// //         );
// //       }

// //       return {
// //         transactionId: txn.id,
// //         reversed: true,
// //         payout: payoutRecord
// //           ? {
// //               id: payoutRecord.id,
// //               refundNumber: payoutRecord.refundNumber,
// //               refundMode: payoutRecord.refundMode,
// //               amount: Number(payoutRecord.amount),
// //             }
// //           : null,
// //         newMainBalance,
// //         newBonusBalance,
// //         newTicketBalance,
// //       };
// //     });
// //   }

// //   // NEW - reverse ANY of a card's transactions from today, not just
// //   // the single most-recent one reverseLastTransaction above is
// //   // limited to. Real case this exists for: a customer tapped the
// //   // card 3-4 times by mistake and only wants the 2nd tap undone -
// //   // reverseLastTransaction can only ever touch the newest entry, so
// //   // it can't do that at all.
// //   //
// //   // CHANGED - this used to also cascade-reverse every other
// //   // transaction that happened on the card AFTER the target, today,
// //   // automatically. That's deliberately gone now: this reverses ONLY
// //   // the one transaction it's asked to, full stop. Every one of
// //   // today's transactions shows its own independent "reverse" option
// //   // on the frontend, and the manager picks each one by hand - never
// //   // an automatic chain of reversals the manager didn't explicitly
// //   // ask for. Reversing out of order is still safe math-wise (the
// //   // balance delta is just added back, same as reverseLastTransaction
// //   // does for the newest entry) - only the stored balanceAfter* on
// //   // later rows becomes a historical snapshot rather than "still the
// //   // live balance", which is fine, it's audit trail, not the balance
// //   // itself.
// //   //
// //   // Deliberately TODAY-only (IST) - once a day has passed this must
// //   // stay exactly as locked as reverseLastTransaction already is; a
// //   // closed day is never easier to undo than an open one.
// //   async reverseTransactionCascade(
// //     creator: CreatorContext,
// //     transactionId: string,
// //     data: ReverseTransactionDTO,
// //   ) {
// //     // NEW - recording how the money was handed back needs the
// //     // "cards.refund" permission. A plain reversal (no payout) is untouched.
// //     if ((data as any).payout) {
// //       await cardRefundService.assertCanRecordPayout(creator);
// //     }
// //     return sequelize.transaction(async (transaction) => {
// //       const txn = await walletTransactionRepository.findByIdForTenant(
// //         creator.tenantId,
// //         transactionId,
// //         { transaction },
// //       );
// //       if (!txn) throw new NotFoundError("Transaction not found");
// //       // NEW (multi-branch) - same own-branch-only rule as
// //       // reverseLastTransaction above: reversal is scoped to the
// //       // branch where the transaction happened, not the card's home
// //       // branch. tenant_super_admin is exempt.
// //       if (
// //         creator.role !== "tenant_super_admin" &&
// //         !creator.locationIds.includes(txn.locationId)
// //       ) {
// //         throw new ForbiddenError(
// //           "You can only reverse a transaction that happened at your own branch",
// //         );
// //       }
// //       if (txn.isReversed) {
// //         throw new BadRequestError("This transaction has already been reversed");
// //       }
// //       if (txn.type === "reversal") {
// //         throw new BadRequestError("A reversal entry can't itself be reversed");
// //       }
// //       // NEW - refunds and conversions have their own proof records and their
// //       // own (same-day, checked) undo path - they can't be undone with the
// //       // generic reverse, which would add the wrong balances back.
// //       if (txn.type === "balance_refund" || txn.type === "conversion") {
// //         throw new BadRequestError(
// //           txn.type === "balance_refund"
// //             ? "A card refund can't be reversed here. If it was a mistake, add the amount back with a manager adjustment."
// //             : "Undo a conversion from the card's conversion history, not from here.",
// //         );
// //       }

// //       const todayStart = istStart(istTodayISO());
// //       if (new Date(txn.createdAt) < todayStart) {
// //         throw new BadRequestError(
// //           "Only today's transactions can be reversed this way - once a day has passed, it's locked.",
// //         );
// //       }

// //       const card = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         txn.cardId,
// //         transaction,
// //       );
// //       if (!card) throw new NotFoundError("Card not found");

// //       const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
// //       const deltaMain = sign * parseFloat(txn.amountMain);
// //       const deltaBonus = sign * parseFloat(txn.amountBonus);
// //       const deltaTickets = sign * (txn.amountTickets ?? 0);

// //       const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
// //         2,
// //       );
// //       const newBonusBalance = (
// //         parseFloat(card.bonusBalance) + deltaBonus
// //       ).toFixed(2);
// //       const newTicketBalance = card.ticketBalance + deltaTickets;

// //       if (
// //         Number(newMainBalance) < 0 ||
// //         Number(newBonusBalance) < 0 ||
// //         newTicketBalance < 0
// //       ) {
// //         throw new BadRequestError(
// //           "Reversing this would push the card below zero - some of that balance has already been spent.",
// //         );
// //       }

// //       // NEW - a package sale also gave the card PLAY TIME (and a
// //       // customer_packages record). Reversing only the money used to leave
// //       // that time on the card, so a wrongly sold package could still be
// //       // played. Take the time back and cancel the package record in the same
// //       // DB transaction. Never touches anything but a package sale's own row.
// //       let newTimePlayBalance = card.timePlayBalance;
// //       if (txn.type === "recharge" && txn.packageId) {
// //         const around = 60_000;
// //         const sold = await CustomerPackage.findOne({
// //           where: {
// //             tenantId: creator.tenantId,
// //             cardId: txn.cardId,
// //             packageId: txn.packageId,
// //             status: "active",
// //             createdAt: {
// //               [Op.between]: [
// //                 new Date(new Date(txn.createdAt).getTime() - around),
// //                 new Date(new Date(txn.createdAt).getTime() + around),
// //               ],
// //             },
// //           },
// //           order: [["createdAt", "DESC"]],
// //           transaction,
// //         });
// //         if (sold) {
// //           const giveBack = parseFloat(sold.durationHours ?? "0");
// //           if (giveBack > 0) {
// //             newTimePlayBalance = Math.max(
// //               0,
// //               parseFloat(card.timePlayBalance ?? "0") - giveBack,
// //             ).toFixed(2);
// //           }
// //           await sold.update({ status: "cancelled" } as any, { transaction });
// //         }
// //       }

// //       await card.update(
// //         {
// //           mainBalance: newMainBalance,
// //           bonusBalance: newBonusBalance,
// //           ticketBalance: newTicketBalance,
// //           timePlayBalance: newTimePlayBalance,
// //         } as any,
// //         { transaction },
// //       );

// //       await walletTransactionRepository.updateForTenant(
// //         creator.tenantId,
// //         txn.id,
// //         {
// //           isReversed: true,
// //           reversedAt: new Date(),
// //           reversedBy: creator.userId,
// //           reversalReason: data.reason,
// //           reversalRemarks: data.remarks ?? null,
// //         } as any,
// //         { transaction },
// //       );

// //       // NEW - reversing a legacy migration / card merge must also RELEASE its
// //       // claim(s). Otherwise the old card stays "already migrated" for ever and
// //       // cannot be migrated again to the right customer. The claim is kept as
// //       // "voided" (never deleted) so the audit trail survives. Runs in the same
// //       // DB transaction as the reversal. Does nothing for any other txn type.
// //       if (txn.type === "migration_credit") {
// //         await LegacyMigrationClaim.update(
// //           { status: "voided" },
// //           {
// //             where: {
// //               tenantId: creator.tenantId,
// //               walletTransactionId: txn.id,
// //               status: "active",
// //             },
// //             transaction,
// //           },
// //         );
// //       }

// //       const reversalRow =
// //         await walletTransactionRepository.createWithinTransaction(
// //           creator.tenantId,
// //           {
// //             cardId: txn.cardId,
// //             locationId: txn.locationId,
// //             cashierId: creator.userId,
// //             type: "reversal",
// //             amountMain: deltaMain.toFixed(2),
// //             amountBonus: deltaBonus.toFixed(2),
// //             amountTickets: deltaTickets,
// //             discountPct: "0.00",
// //             finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
// //             paymentMode: null,
// //             packageId: txn.packageId ?? null,
// //             referenceId: `reversal-${txn.id}`,
// //             balanceAfterMain: newMainBalance,
// //             balanceAfterBonus: newBonusBalance,
// //             balanceAfterTickets: newTicketBalance,
// //           },
// //           transaction,
// //         );

// //       // NEW - OPTIONAL: how the money was handed back to the customer (cash /
// //       // UPI / card / bank / "never paid"). Not sent => nothing changes, the
// //       // reversal behaves exactly as it always did.
// //       let payoutRecord: any = null;
// //       if ((data as any).payout) {
// //         payoutRecord = await cardRefundService.recordReversalPayout(
// //           creator as any,
// //           txn,
// //           reversalRow.id,
// //           (data as any).payout,
// //           transaction,
// //         );
// //       }

// //       // NEW - a reversed recharge must also take back the VIP it earned (e.g. a
// //       // mistaken Rs 30,000 recharge). Recomputed from the customer's latest recharge
// //       // that is STILL valid; a superadmin override ('on'/'off') is left alone.
// //       if (txn.type === "recharge" && card.customerId) {
// //         await vipService.recomputeAutoWithinTransaction(
// //           creator.tenantId,
// //           card.customerId,
// //           transaction,
// //         );
// //       }

// //       return {
// //         transactionId: txn.id,
// //         reversed: true,
// //         payout: payoutRecord
// //           ? {
// //               id: payoutRecord.id,
// //               refundNumber: payoutRecord.refundNumber,
// //               refundMode: payoutRecord.refundMode,
// //               amount: Number(payoutRecord.amount),
// //             }
// //           : null,
// //         // Kept for frontend compatibility (CashierPOS reads
// //         // alsoReversed) - always empty now since this no longer
// //         // cascades. Every other today transaction on this card is
// //         // untouched and still shows its own independent reverse option.
// //         alsoReversed: [] as string[],
// //         newMainBalance,
// //         newBonusBalance,
// //         newTicketBalance,
// //       };
// //     });
// //   }

// //   async addTickets(
// //     creator: CreatorContext,
// //     cardId: string,
// //     data: AddTicketsDTO,
// //   ) {
// //     await this.assertLocationAllowed(creator, data.locationId);

// //     const referenceId = data.referenceId ?? uuidv4();
// //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// //       creator.tenantId,
// //       referenceId,
// //     );
// //     if (alreadyProcessed) {
// //       throw new ConflictError(
// //         `Transaction "${referenceId}" was already processed - not applying it twice`,
// //       );
// //     }

// //     const result = await sequelize.transaction(async (transaction) => {
// //       const card = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         cardId,
// //         transaction,
// //       );
// //       if (!card) throw new NotFoundError("Card not found");
// //       if (card.status !== "active") {
// //         throw new BadRequestError(`Card is ${card.status}, cannot add tickets`);
// //       }
// //       if (!card.customerId) {
// //         throw new BadRequestError("This card isn't linked to a customer");
// //       }

// //       const newTicketBalance = card.ticketBalance + data.amountTickets;

// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         cardId,
// //         { ticketBalance: newTicketBalance, lastPunchAt: new Date() } as any,
// //         { transaction },
// //       );

// //       const receiptNumber =
// //         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //           creator.tenantId,
// //           data.locationId,
// //           transaction,
// //         );

// //       const tx = await walletTransactionRepository.createWithinTransaction(
// //         creator.tenantId,
// //         {
// //           cardId,
// //           locationId: data.locationId,
// //           cashierId: creator.userId,
// //           type: "ticket_credit",
// //           amountMain: "0.00",
// //           amountBonus: "0.00",
// //           amountTickets: data.amountTickets,
// //           discountPct: "0.00",
// //           finalAmount: "0.00",
// //           paymentMode: null,
// //           packageId: null,
// //           referenceId,
// //           receiptNumber,
// //           balanceAfterMain: card.mainBalance,
// //           balanceAfterBonus: card.bonusBalance,
// //           balanceAfterTickets: newTicketBalance,
// //         },
// //         transaction,
// //       );

// //       return { card, tx, newTicketBalance, receiptNumber };
// //     });

// //     return {
// //       transactionId: result.tx.id,
// //       cardId: result.card.id,
// //       rfidUid: result.card.rfidUid,
// //       ticketsAdded: data.amountTickets,
// //       newTicketBalance: result.newTicketBalance,
// //       receiptNumber: result.receiptNumber,
// //     };
// //   }

// //   private async assertLocationAllowed(
// //     creator: CreatorContext,
// //     locationId: string,
// //   ) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError("You can only issue cards at your own branch");
// //     }
// //   }

// //   private defaultExpireDate(): string {
// //     const date = new Date();
// //     date.setFullYear(date.getFullYear() + 1);
// //     return date.toISOString().slice(0, 10);
// //   }

// //   private toSummary(card: Card) {
// //     return {
// //       id: card.id,
// //       customerId: card.customerId,
// //       rfidUid: card.rfidUid,
// //       mainBalance: card.mainBalance,
// //       bonusBalance: card.bonusBalance,
// //       ticketBalance: card.ticketBalance,
// //       timePlayBalance: card.timePlayBalance,
// //       status: card.status,
// //       expireDate: card.expireDate,
// //       lastPunchAt: card.lastPunchAt,
// //       cardType: card.cardType, // NEW
// //       expiresAt: card.expiresAt, // NEW
// //       partyLabel: card.partyLabel, // NEW
// //       customerPackageId: card.customerPackageId, // NEW
// //       categoryId: card.categoryId, // NEW (Card Categories, final phase)
// //     };
// //   }

// //   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
// //     // NEW - a cashier tapping a Game Card (master/technician/
// //     // soft_play_exit/party) used to see only its label, type and
// //     // expiry - no way to tell "kitne games/counts bache hain" without
// //     // leaving the till and opening the separate Game Cards admin
// //     // page. For any non-"customer" card, this now also loads its
// //     // active CardGameEntitlement rows (same query shape
// //     // listGameCards already uses), so the exact same tap that shows
// //     // balance for a money card now shows remaining plays per device
// //     // for a Game Card - no second lookup needed at the counter.
// //     const [customer, location, entitlements] = await Promise.all([
// //       card.customerId
// //         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
// //         : Promise.resolve(null),
// //       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
// //       card.cardType !== "customer"
// //         ? CardGameEntitlement.findAll({
// //             where: { tenantId, cardId: card.id, isActive: true },
// //             include: [
// //               { model: Device, as: "Device", attributes: ["id", "name"] },
// //             ],
// //           })
// //         : Promise.resolve([]),
// //     ]);

// //     return {
// //       ...this.toSummary(card),
// //       customerName: customer?.name ?? null,
// //       customerPhone: customer?.phone ?? null,
// //       // NEW - the till's "Edit customer" modal only ever showed
// //       // name/phone to edit because DOB never made it into this
// //       // response at all (updateCustomer has always accepted it -
// //       // updateCustomerSchema is createCustomerSchema.partial() - this
// //       // was purely a missing field on the READ side). customer?.dob
// //       // is a DATEONLY string already shaped "YYYY-MM-DD", exactly
// //       // what an <input type="date"> wants.
// //       customerDob: customer?.dob ?? null,
// //       isVip: customer?.isVip ?? false,
// //       locationId: card.issuedLocationId,
// //       locationName: location?.name ?? null,
// //       // NEW - [] for a "customer" card (no entitlements exist for
// //       // those at all) so the frontend never has to distinguish
// //       // "not fetched" from "genuinely none". deviceId: null means
// //       // "every device" (master cards) - remaining is null there too,
// //       // since maxPlays itself is null/unlimited for that row.
// //       gameEntitlements: (entitlements as any[]).map((e) => ({
// //         deviceId: e.deviceId,
// //         deviceName: e.deviceId
// //           ? (e.Device?.name ?? "Unknown device")
// //           : "All games",
// //         maxPlays: e.maxPlays,
// //         playsUsed: e.playsUsed,
// //         remaining:
// //           e.maxPlays === null || e.maxPlays === undefined
// //             ? null
// //             : Math.max(0, e.maxPlays - e.playsUsed),
// //       })),
// //     };
// //   }
// //   // SUPERSEDED (Card Categories, final phase) - reads the OLD generic
// //   // pool, which card creation/reissue no longer draws from (see
// //   // reserveCardStockWithinTransaction's comment above). Left as-is -
// //   // not deleted, not rewired - since it's a read-only status check
// //   // some existing dashboard may still call; the real per-category
// //   // numbers now live behind GET /card-categories and
// //   // GET /card-categories/available (cardCategoryService.listCategories
// //   // / listAvailableForLocation).
// //   async getCardStockStatus(creator: CreatorContext, locationId: string) {
// //     const item = await InventoryItem.findOne({
// //       where: { tenantId: creator.tenantId, locationId, isCardStock: true },
// //     });
// //     if (!item) {
// //       return {
// //         configured: false,
// //         remaining: null,
// //         itemName: null,
// //         lowStock: false,
// //         outOfStock: false,
// //       };
// //     }
// //     return {
// //       configured: true,
// //       remaining: item.stockQty,
// //       itemName: item.name,
// //       lowStock: item.stockQty <= item.reorderLevel,
// //       outOfStock: item.stockQty <= 0,
// //     };
// //   }

// //   // FIXED - the actual bug from the pagination audit. This was a bare
// //   // findAll() with no limit/offset - every reset log the tenant has
// //   // ever had, every time. findAndCountAll now does the real limiting.
// //   async getCardResetHistory(
// //     creator: CreatorContext,
// //     filters: { cardId?: string; page?: number; pageSize?: number } = {},
// //   ) {
// //     const cardWhere: any = {};
// //     if (filters.cardId) {
// //       cardWhere.id = filters.cardId;
// //     }

// //     // CHANGED (multi-branch) - a reset log now records WHERE it
// //     // actually happened (CardResetLog.locationId, filled in by
// //     // resetCard() above). For non-super-admin, a row is visible if
// //     // EITHER that's the branch it was reset at, OR (for rows from
// //     // before this column existed, where locationId is null) it's the
// //     // card's own home branch - the same fallback getCardResetHistory
// //     // always used. So a branch sees every reset it actually performed,
// //     // plus its own cards' pre-migration history that has no other way
// //     // to be attributed.
// //     const logWhere: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       logWhere[Op.or as any] = [
// //         { locationId: { [Op.in]: creator.locationIds } },
// //         {
// //           locationId: null,
// //           "$Card.issued_location_id$": { [Op.in]: creator.locationIds },
// //         },
// //       ];
// //     }

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows: logs, count } = await CardResetLog.findAndCountAll({
// //       where: logWhere,
// //       include: [
// //         {
// //           model: Card,
// //           where: Object.keys(cardWhere).length ? cardWhere : undefined,
// //           required: true,
// //           include: [{ model: Location }],
// //         },
// //         { model: Customer },
// //         { model: User, as: "resetter" },
// //         // NEW (multi-branch) - the branch this specific reset was
// //         // performed at, separate from the card's own home branch
// //         // (Card.Location above).
// //         { model: Location },
// //       ],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //       distinct: true,
// //       subQuery: false,
// //     });

// //     const results = logs.map((log: any) => ({
// //       id: log.id,
// //       cardId: log.cardId,
// //       rfidUid: log.Card?.rfidUid ?? null,
// //       branchId: log.Card?.issuedLocationId ?? null,
// //       branchName: log.Card?.Location?.name ?? null,
// //       resetAtLocationId: log.locationId ?? null,
// //       resetAtLocationName: log.Location?.name ?? null,
// //       previousCustomerId: log.previousCustomerId,
// //       previousCustomerName: log.Customer?.name ?? "Deleted customer",
// //       previousCustomerPhone: log.Customer?.phone ?? null,
// //       resetByUserId: log.resetBy,
// //       resetByName: log.resetter?.name ?? null,
// //       reason: log.reason,
// //       remarks: log.remarks,
// //       mainBalanceAtReset: Number(log.mainBalanceAtReset),
// //       bonusBalanceAtReset: Number(log.bonusBalanceAtReset),
// //       ticketBalanceAtReset: log.ticketBalanceAtReset,
// //       resetAt: log.createdAt,
// //     }));

// //     return {
// //       logs: results,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   async listActiveCardsForBranchCache(
// //     creator: CreatorContext,
// //     locationId: string,
// //     updatedSince?: string,
// //   ) {
// //     await this.assertLocationAllowed(creator, locationId);

// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       issuedLocationId: locationId,
// //     };

// //     if (updatedSince) {
// //       where.updatedAt = { [Op.gt]: new Date(updatedSince) };
// //     } else {
// //       where.status = "active";
// //     }

// //     const cards = await Card.findAll({
// //       where,
// //       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
// //       attributes: [
// //         "id",
// //         "rfidUid",
// //         "customerId",
// //         "mainBalance",
// //         "bonusBalance",
// //         "ticketBalance",
// //         "timePlayBalance",
// //         "status",
// //         "issuedLocationId",
// //         "updatedAt",
// //       ],
// //     });

// //     return cards.map((card: any) => ({
// //       rfidUid: card.rfidUid,
// //       cardId: card.id,
// //       customerId: card.customerId,
// //       customerName: card.Customer?.name ?? null,
// //       customerPhone: card.Customer?.phone ?? null,
// //       mainBalance: card.mainBalance,
// //       bonusBalance: card.bonusBalance,
// //       ticketBalance: card.ticketBalance,
// //       timePlayBalance: card.timePlayBalance,
// //       status: card.status,
// //       locationId: card.issuedLocationId,
// //     }));
// //   }

// //   async editPaymentMode(
// //     creator: CreatorContext,
// //     transactionId: string,
// //     data: EditPaymentModeDTO,
// //   ) {
// //     const tx = await WalletTransaction.findOne({
// //       where: { id: transactionId, tenantId: creator.tenantId },
// //     });
// //     if (!tx) throw new NotFoundError("Transaction not found");

// //     await this.assertLocationAllowed(creator, tx.locationId);

// //     // NEW - a card refund / conversion has its own proof record (refund or
// //     // conversion number, drawer entry). Changing its payment mode here would
// //     // leave that record and the drawer disagreeing, so it is never editable.
// //     if (tx.type === "balance_refund" || tx.type === "conversion") {
// //       throw new BadRequestError(
// //         "Refunds and conversions can't be edited - they have their own record",
// //       );
// //     }
// //     if (tx.isReversed) {
// //       throw new BadRequestError(
// //         "This transaction has already been reversed - there's nothing left to correct",
// //       );
// //     }
// //     // NEW - cashier / store manager can only fix TODAY's payments (IST).
// //     // A past day's cash drawer / EOD numbers are already closed and
// //     // reported, so flipping Cash <-> UPI on it would silently break
// //     // those totals. Same "today only" rule reverseTransactionCascade
// //     // uses. The super admin is not limited, exactly as before.
// //     if (creator.role !== "tenant_super_admin") {
// //       const todayStart = istStart(istTodayISO());
// //       if (new Date(tx.createdAt) < todayStart) {
// //         throw new BadRequestError(
// //           "A payment mode can only be corrected on the same day it was taken. Ask the super admin for older entries.",
// //         );
// //       }
// //     }
// //     if (tx.paymentMode === "MIXED") {
// //       throw new BadRequestError(
// //         "Split payments can't be corrected here - reverse this transaction and record it again instead",
// //       );
// //     }
// //     if (!tx.paymentMode) {
// //       throw new BadRequestError(
// //         "This transaction has no payment mode to correct",
// //       );
// //     }
// //     if (tx.paymentMode === data.newPaymentMode) {
// //       throw new BadRequestError(
// //         `This transaction is already recorded as ${data.newPaymentMode}`,
// //       );
// //     }

// //     await tx.update({
// //       originalPaymentMode: tx.originalPaymentMode ?? tx.paymentMode,
// //       paymentMode: data.newPaymentMode,
// //       paymentModeEditedBy: creator.userId,
// //       paymentModeEditedAt: new Date(),
// //       paymentModeEditReason: data.reason,
// //     } as any);

// //     return tx;
// //   }
// //   // NEW - creates a master/technician/soft_play_exit/party card. No
// //   // customer, no money - deliberately mirrors issueCard()'s shape
// //   // (locationId + rfidUid checks) but skips reserveCardStockWithinTransaction
// //   // and everything money-related, since none of that applies here.
// //   // async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
// //   //   await this.assertLocationAllowed(creator, data.locationId);

// //   //   const rfidTaken = await cardRepository.isRfidTaken(
// //   //     creator.tenantId,
// //   //     data.rfidUid,
// //   //   );
// //   //   if (rfidTaken) {
// //   //     throw new ConflictError(
// //   //       `RFID "${data.rfidUid}" is already registered to a card`,
// //   //     );
// //   //   }

// //   //   const expiresAt =
// //   //     data.cardType === "party" && data.validForMinutes
// //   //       ? new Date(Date.now() + data.validForMinutes * 60_000)
// //   //       : null;

// //   //   const card = await sequelize.transaction(async (transaction) => {
// //   //     const created = await cardRepository.createForTenant(
// //   //       creator.tenantId,
// //   //       {
// //   //         customerId: null,
// //   //         issuedLocationId: data.locationId,
// //   //         rfidUid: data.rfidUid,
// //   //         cardType: data.cardType,
// //   //         expiresAt,
// //   //         partyLabel: data.partyLabel ?? null,
// //   //         customerPackageId: data.customerPackageId ?? null, // NEW
// //   //         mainBalance: "0.00",
// //   //         bonusBalance: "0.00",
// //   //         status: "active",
// //   //         assignedAt: new Date(),
// //   //         legacyGuid: null,
// //   //       } as any,
// //   //       { transaction },
// //   //     );

// //   //     // "master" always gets a single "every device" row. Everyone
// //   //     // else gets exactly what was selected.
// //   //     const entitlements =
// //   //       data.cardType === "master"
// //   //         ? [{ deviceId: null, maxPlays: undefined }]
// //   //         : (data.devices ?? []).map((d) => ({
// //   //             deviceId: d.deviceId,
// //   //             maxPlays: d.maxPlays,
// //   //           }));

// //   //     await cardGameEntitlementRepository.createManyForCard(
// //   //       creator.tenantId,
// //   //       created.id,
// //   //       entitlements,
// //   //       transaction,
// //   //     );

// //   //     return created;
// //   //   });

// //   //   return this.toSummary(card);
// //   // }

// //   // ══════════════════════════════════════════════════════════════
// //   // FIXED (Phase C) - the actual per-card issuance logic, now its own
// //   // method so party.service.ts can call it N times inside ONE shared
// //   // transaction (issuing every card of a party atomically - if card
// //   // #7 of 10 fails, none of the 10 are left half-created) instead of
// //   // duplicating this logic. Takes an existing transaction rather than
// //   // starting its own - issueGameCard() below wraps it in one for the
// //   // single-card case, exactly as before.
// //   //
// //   // Also fixes a real, confirmed bug while refactoring:
// //   // customerPackageId was accepted by issueGameCardSchema and
// //   // documented as "links this card back to the CustomerPackage it
// //   // belongs to" - but the actual create/update payload never included
// //   // it, so every card's customerPackageId silently stayed NULL
// //   // regardless of what was passed. Now genuinely saved, alongside the
// //   // new partyId (Phase C).
// //   // ══════════════════════════════════════════════════════════════
// //   async issueGameCardWithinTransaction(
// //     creator: CreatorContext,
// //     data: IssueGameCardDTO & { partyId?: string | null },
// //     transaction: Transaction,
// //   ): Promise<Card> {
// //     // NEW - if this RFID already exists but is "unassigned" (a card
// //     // that went through resetCard/recycleLostCard, or was itself a
// //     // decommissioned Game Card), it's a blank slate - reuse the same
// //     // physical card instead of rejecting the tap. Only a genuinely
// //     // in-use RFID (any status other than unassigned) is a real
// //     // conflict.
// //     const existing = await cardRepository.findByRfidForTenant(
// //       creator.tenantId,
// //       data.rfidUid,
// //     );
// //     if (existing && existing.status !== "unassigned") {
// //       throw new ConflictError(
// //         `RFID "${data.rfidUid}" is already in use (status: ${existing.status})`,
// //       );
// //     }

// //     const expiresAt =
// //       data.cardType === "party" && data.validForMinutes
// //         ? new Date(Date.now() + data.validForMinutes * 60_000)
// //         : null;

// //     let cardRow: Card;

// //     if (existing) {
// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         existing.id,
// //         {
// //           customerId: null,
// //           issuedLocationId: data.locationId,
// //           cardType: data.cardType,
// //           expiresAt,
// //           partyLabel: data.partyLabel ?? null,
// //           customerPackageId: data.customerPackageId ?? null,
// //           partyId: data.partyId ?? null,
// //           status: "active",
// //           assignedAt: new Date(),
// //           // FIXED - a reused card must start clean: nothing left over
// //           // from its previous life (tickets, time-play, last tap ...)
// //           ticketBalance: 0,
// //           timePlayBalance: "0.00",
// //           lastPunchAt: null,
// //           expireDate: null,
// //           previousCardId: null,
// //         } as any,
// //         { transaction },
// //       );
// //       // Defensive - clears any leftover entitlements from a
// //       // previous life as a different Game Card, so it starts clean.
// //       await cardGameEntitlementRepository.deactivateAllForCard(
// //         creator.tenantId,
// //         existing.id,
// //         transaction,
// //       );
// //       cardRow = existing;
// //     } else {
// //       cardRow = await cardRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           customerId: null,
// //           issuedLocationId: data.locationId,
// //           rfidUid: data.rfidUid,
// //           cardType: data.cardType,
// //           expiresAt,
// //           partyLabel: data.partyLabel ?? null,
// //           customerPackageId: data.customerPackageId ?? null,
// //           partyId: data.partyId ?? null,
// //           mainBalance: "0.00",
// //           bonusBalance: "0.00",
// //           status: "active",
// //           assignedAt: new Date(),
// //           legacyGuid: null,
// //         } as any,
// //         { transaction },
// //       );
// //     }

// //     const entitlements =
// //       data.cardType === "master"
// //         ? [{ deviceId: null, maxPlays: undefined }]
// //         : (data.devices ?? []).map((d) => ({
// //             deviceId: d.deviceId,
// //             maxPlays: d.maxPlays,
// //           }));

// //     await cardGameEntitlementRepository.createManyForCard(
// //       creator.tenantId,
// //       cardRow.id,
// //       entitlements,
// //       transaction,
// //     );
// //     if (data.cardType === "party") {
// //       await PartyCardAssignment.create(
// //         {
// //           tenantId: creator.tenantId,
// //           cardId: cardRow.id,
// //           partyId: data.partyId ?? null,
// //           rfidUid: cardRow.rfidUid,
// //           partyLabel: data.partyLabel ?? null,
// //           locationId: data.locationId,
// //           assignedBy: creator.userId,
// //           expiresAt,
// //         },
// //         { transaction },
// //       );
// //     }

// //     return cardRow;
// //   }

// //   async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
// //     await this.assertLocationAllowed(creator, data.locationId);
// //     const card = await sequelize.transaction((transaction) =>
// //       this.issueGameCardWithinTransaction(creator, data, transaction),
// //     );
// //     return this.toSummary(card);
// //   }
// //   // NEW - replaces a technician or party card's device list in place.
// //   // Does NOT touch expiresAt/partyLabel - a technician card never had
// //   // either, and a party card mid-party keeps its existing time window
// //   // unless resetPartyCard() below is used instead.
// //   // NEW - replaces a technician or party card's device list in place.
// //   // Does NOT touch expiresAt/partyLabel - a technician card never had
// //   // either, and a party card mid-party keeps its existing time window
// //   // unless resetPartyCard() below is used instead.
// //   async updateGameCardEntitlements(
// //     creator: CreatorContext,
// //     cardId: string,
// //     data: UpdateGameCardEntitlementsDTO,
// //   ) {
// //     const card = await cardRepository.findByIdForTenant(
// //       creator.tenantId,
// //       cardId,
// //     );
// //     if (!card) throw new NotFoundError("Card not found");
// //     if (card.cardType !== "technician" && card.cardType !== "party") {
// //       throw new BadRequestError(
// //         "Only a technician or party card's devices can be edited this way",
// //       );
// //     }
// //     // NEW - a blocked card was blocked on purpose. Editing its device
// //     // list should never happen silently while it's blocked - unblock
// //     // it first, a deliberate decision rather than something that
// //     // slips through an edit.
// //     if (card.status === "blocked") {
// //       throw new BadRequestError(
// //         "This card is blocked - unblock it first before editing its devices",
// //       );
// //     }
// //     await this.assertLocationAllowed(creator, card.issuedLocationId);

// //     await sequelize.transaction(async (transaction) => {
// //       await cardGameEntitlementRepository.deactivateAllForCard(
// //         creator.tenantId,
// //         cardId,
// //         transaction,
// //       );
// //       await cardGameEntitlementRepository.createManyForCard(
// //         creator.tenantId,
// //         cardId,
// //         data.devices.map((d) => ({
// //           deviceId: d.deviceId,
// //           maxPlays: d.maxPlays,
// //         })),
// //         transaction,
// //       );
// //     });

// //     return this.toSummary(card);
// //   }

// //   // NEW - resets a party card for a brand-new party. Same physical
// //   // card, everything else fresh: old entitlement rows are deactivated
// //   // (kept for history, never deleted), new ones inserted, and a new
// //   // expiresAt window starts counting from right now.
// //   // NEW - resets a party card for a brand-new party. Same physical
// //   // card, everything else fresh: old entitlement rows are deactivated
// //   // (kept for history, never deleted), new ones inserted, and a new
// //   // expiresAt window starts counting from right now.
// //   async resetPartyCard(
// //     creator: CreatorContext,
// //     cardId: string,
// //     data: ResetPartyCardDTO,
// //   ) {
// //     const card = await cardRepository.findByIdForTenant(
// //       creator.tenantId,
// //       cardId,
// //     );
// //     if (!card) throw new NotFoundError("Card not found");
// //     if (card.cardType !== "party") {
// //       throw new BadRequestError("Only a party card can be reset this way");
// //     }
// //     // NEW - same reasoning as updateGameCardEntitlements: a blocked
// //     // card was blocked on purpose. Resetting it for a new party
// //     // should never silently un-block it - staff must explicitly
// //     // unblock the card first, a deliberate decision rather than a
// //     // side-effect of resetting.
// //     if (card.status === "blocked") {
// //       throw new BadRequestError(
// //         "This card is blocked - unblock it first before resetting it for a new party",
// //       );
// //     }
// //     await this.assertLocationAllowed(creator, card.issuedLocationId);

// //     const expiresAt = new Date(Date.now() + data.validForMinutes * 60_000);

// //     await sequelize.transaction(async (transaction) => {
// //       await cardGameEntitlementRepository.deactivateAllForCard(
// //         creator.tenantId,
// //         cardId,
// //         transaction,
// //       );
// //       await cardGameEntitlementRepository.createManyForCard(
// //         creator.tenantId,
// //         cardId,
// //         data.devices.map((d) => ({
// //           deviceId: d.deviceId,
// //           maxPlays: d.maxPlays,
// //         })),
// //         transaction,
// //       );
// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         cardId,
// //         {
// //           expiresAt,
// //           partyLabel: data.partyLabel ?? card.partyLabel,
// //           status: "active", // safe now - blocked cards rejected above
// //           // FIXED - "reset for a new party" must give a fresh card, not
// //           // the previous party's leftover tickets / time-play
// //           ticketBalance: 0,
// //           timePlayBalance: "0.00",
// //           lastPunchAt: null,
// //         } as any,
// //         { transaction },
// //       );
// //       await PartyCardAssignment.create(
// //         {
// //           tenantId: creator.tenantId,
// //           cardId,
// //           rfidUid: card.rfidUid,
// //           partyLabel: data.partyLabel ?? card.partyLabel,
// //           locationId: card.issuedLocationId,
// //           assignedBy: creator.userId,
// //           expiresAt,
// //         },
// //         { transaction },
// //       );
// //     });

// //     return { cardId, expiresAt, status: "reset" };
// //   }
// //   // NEW - the Game Card usage report. Every play/tap on a master,
// //   // technician, soft_play_exit, or party card - potentially a LOT of
// //   // rows for a busy master card, so this is properly paginated (same
// //   // pattern as getCardResetHistory above), with the full detail
// //   // needed to actually make sense of a row: which card, what type,
// //   // which device it was used on, which branch, and when.
// //   // async getGameCardUsageReport(
// //   //   creator: CreatorContext,
// //   //   filters: {
// //   //     cardType?: "master" | "technician" | "soft_play_exit" | "party";
// //   //     cardId?: string;
// //   //     locationId?: string;
// //   //     startDate?: string;
// //   //     endDate?: string;
// //   //     page?: number;
// //   //     pageSize?: number;
// //   //   } = {},
// //   // ) {
// //   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
// //   //   const pageSize =
// //   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //   //   const where: any = {
// //   //     tenantId: creator.tenantId,
// //   //     // Everything except "customer" - every row this report is
// //   //     // actually about.
// //   //     cardType: {
// //   //       [Op.in]: ["master", "technician", "soft_play_exit", "party"],
// //   //     },
// //   //   };
// //   //   if (filters.cardType) where.cardType = filters.cardType;
// //   //   if (filters.cardId) where.cardId = filters.cardId;
// //   //   if (filters.startDate || filters.endDate) {
// //   //     where.createdAt = {};
// //   //     if (filters.startDate)
// //   //       where.createdAt[Op.gte] = new Date(filters.startDate);
// //   //     if (filters.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
// //   //   }

// //   //   if (creator.role !== "tenant_super_admin") {
// //   //     where.locationId = { [Op.in]: creator.locationIds };
// //   //   }
// //   //   if (
// //   //     filters.locationId &&
// //   //     (creator.role === "tenant_super_admin" ||
// //   //       creator.locationIds.includes(filters.locationId))
// //   //   ) {
// //   //     where.locationId = filters.locationId;
// //   //   }

// //   //   // Summary always reflects the FULL filtered range, not just the
// //   //   // current page - same pattern every other report in this
// //   //   // codebase already follows.
// //   //   const allMatching = await WalletTransaction.findAll({ where });
// //   //   const byType = { master: 0, technician: 0, soft_play_exit: 0, party: 0 };
// //   //   for (const t of allMatching) {
// //   //     byType[t.cardType as keyof typeof byType] += 1;
// //   //   }
// //   //   const summary = { totalUses: allMatching.length, byType };

// //   //   const total = allMatching.length;
// //   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));

// //   //   if (total === 0) {
// //   //     return {
// //   //       summary,
// //   //       rows: [],
// //   //       pagination: { total: 0, page, pageSize, totalPages: 1 },
// //   //     };
// //   //   }

// //   //   const { rows: txs } = await WalletTransaction.findAndCountAll({
// //   //     where,
// //   //     include: [
// //   //       {
// //   //         model: Card,
// //   //         attributes: ["id", "rfidUid", "cardType", "partyLabel", "expiresAt"],
// //   //       },
// //   //       { model: Location, attributes: ["id", "name"] },
// //   //       { model: User, as: "cashier", attributes: ["id", "name"] },
// //   //     ],
// //   //     order: [["createdAt", "DESC"]],
// //   //     limit: pageSize,
// //   //     offset: (page - 1) * pageSize,
// //   //     distinct: true,
// //   //   });

// //   //   const results = txs.map((t: any) => ({
// //   //     id: t.id,
// //   //     cardType: t.cardType,
// //   //     rfidUid: t.Card?.rfidUid ?? null,
// //   //     partyLabel: t.Card?.partyLabel ?? null,
// //   //     branchId: t.locationId,
// //   //     branchName: t.Location?.name ?? null,
// //   //     usedAt: t.createdAt,
// //   //     referenceId: t.referenceId,
// //   //   }));

// //   //   return {
// //   //     summary,
// //   //     rows: results,
// //   //     pagination: { total, page, pageSize, totalPages },
// //   //   };
// //   // }
// //   // The Game Card usage report. Every play/tap on a master,
// //   // technician, soft_play_exit, or party card - potentially a LOT of
// //   // rows for a busy master card, so this is properly paginated, with
// //   // the full detail needed to actually make sense of a row: which
// //   // card, what type, which device/machine it was used on, which
// //   // branch, and when.
// //   async getGameCardUsageReport(
// //     creator: CreatorContext,
// //     filters: {
// //       cardType?: "master" | "technician" | "soft_play_exit" | "party";
// //       cardId?: string;
// //       locationId?: string;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //     } = {},
// //   ) {
// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       cardType: {
// //         [Op.in]: ["master", "technician", "soft_play_exit", "party"],
// //       },
// //     };
// //     if (filters.cardType) where.cardType = filters.cardType;
// //     if (filters.cardId) where.cardId = filters.cardId;
// //     // FIXED - was new Date(filters.startDate)/new Date(filters.endDate),
// //     // parsed in UTC, not IST. For "today" as endDate specifically, this
// //     // meant where.createdAt[Op.lte] landed at UTC midnight = 5:30 AM
// //     // IST THAT SAME DAY - so every tap recorded after 5:30 AM IST today
// //     // (i.e. almost the entire day, for anyone testing in the evening)
// //     // was silently excluded from both the summary counts and the row
// //     // list. This is the exact bug behind "card tap counts not showing" -
// //     // the data was being written fine, just filtered OUT of the report
// //     // by a too-early cutoff. Same istStart/istEnd helpers this file
// //     // already uses elsewhere (getCardsByPartyLabel, etc.), now applied
// //     // here too.
// //     if (filters.startDate || filters.endDate) {
// //       where.createdAt = {};
// //       if (filters.startDate)
// //         where.createdAt[Op.gte] = istStart(filters.startDate);
// //       if (filters.endDate) where.createdAt[Op.lte] = istEnd(filters.endDate);
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (
// //       filters.locationId &&
// //       (creator.role === "tenant_super_admin" ||
// //         creator.locationIds.includes(filters.locationId))
// //     ) {
// //       where.locationId = filters.locationId;
// //     }

// //     // Summary always reflects the FULL filtered range, not just the
// //     // current page - same pattern every other report in this
// //     // codebase already follows.
// //     const allMatching = await WalletTransaction.findAll({ where });
// //     const byType = { master: 0, technician: 0, soft_play_exit: 0, party: 0 };
// //     for (const t of allMatching) {
// //       byType[t.cardType as keyof typeof byType] += 1;
// //     }
// //     const summary = { totalUses: allMatching.length, byType };

// //     const total = allMatching.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));

// //     if (total === 0) {
// //       return {
// //         summary,
// //         rows: [],
// //         pagination: { total: 0, page, pageSize, totalPages: 1 },
// //       };
// //     }

// //     const { rows: txs } = await WalletTransaction.findAndCountAll({
// //       where,
// //       include: [
// //         {
// //           model: Card,
// //           attributes: ["id", "rfidUid", "cardType", "partyLabel", "expiresAt"],
// //         },
// //         { model: Location, attributes: ["id", "name"] },
// //         { model: User, as: "cashier", attributes: ["id", "name"] },
// //         // NEW - which physical machine this play happened on, so the
// //         // report can show a device name + machine number per row.
// //         { model: Device, attributes: ["id", "name", "machineNo"] },
// //       ],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //       distinct: true,
// //     });

// //     const results = txs.map((t: any) => ({
// //       id: t.id,
// //       cardType: t.cardType,
// //       rfidUid: t.Card?.rfidUid ?? null,
// //       partyLabel: t.Card?.partyLabel ?? null,
// //       branchId: t.locationId,
// //       branchName: t.Location?.name ?? null,
// //       deviceName: t.Device?.name ?? null, // NEW
// //       machineNo: t.Device?.machineNo ?? null, // NEW
// //       usedAt: t.createdAt,
// //       referenceId: t.referenceId,
// //     }));

// //     return {
// //       summary,
// //       rows: results,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }
// //   // NEW - "how many Party Cards were given out for this package sale."
// //   // A simple count + list - lets a manager confirm "10 kids booked,
// //   // 10 cards issued" matches, and reprint/reissue a missing one.
// //   async getCardsForPackage(creator: CreatorContext, customerPackageId: string) {
// //     const cards = await Card.findAll({
// //       where: { tenantId: creator.tenantId, customerPackageId },
// //       order: [["createdAt", "ASC"]],
// //     });
// //     return {
// //       customerPackageId,
// //       totalCards: cards.length,
// //       cards: cards.map((c) => this.toSummary(c)),
// //     };
// //   }
// //   // NEW - "kitni cards is party ke liye bani" - queries the
// //   // permanent assignment log, NOT the live cards table, so it stays
// //   // accurate even after the physical card has since been reused for
// //   // a different party or fully decommissioned. Voided rows (a
// //   // mistake, corrected via voidPartyCardAssignment below) are
// //   // excluded from the count by default, same as isReversed
// //   // transactions are already excluded from revenue everywhere else.
// //   async getCardsByPartyLabel(
// //     creator: CreatorContext,
// //     filters: {
// //       label: string;
// //       locationId?: string;
// //       date?: string;
// //       includeAllDates?: boolean;
// //       includeVoided?: boolean;
// //     },
// //   ) {
// //     const trimmedLabel = filters.label.trim();
// //     if (!trimmedLabel) {
// //       throw new BadRequestError("A label is required to look up cards");
// //     }

// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       partyLabel: trimmedLabel,
// //     };
// //     if (!filters.includeVoided) {
// //       where.isVoided = false;
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (
// //       filters.locationId &&
// //       (creator.role === "tenant_super_admin" ||
// //         creator.locationIds.includes(filters.locationId))
// //     ) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (!filters.includeAllDates) {
// //       const dateStr = filters.date ?? istTodayISO();
// //       const start = istStart(dateStr);
// //       const end = istEnd(dateStr);
// //       where.createdAt = { [Op.between]: [start, end] };
// //     }

// //     //   const assignments = await PartyCardAssignment.findAll({
// //     //     where,
// //     //     order: [["createdAt", "ASC"]],
// //     //   });

// //     //   return {
// //     //     label: trimmedLabel,
// //     //     totalCards: assignments.length,
// //     //     cards: assignments.map((a) => ({
// //     //       id: a.id,
// //     //       cardId: a.cardId,
// //     //       rfidUid: a.rfidUid,
// //     //       partyLabel: a.partyLabel,
// //     //       expiresAt: a.expiresAt,
// //     //       assignedAt: a.createdAt,
// //     //       isVoided: a.isVoided,
// //     //       voidReason: a.voidReason,
// //     //     })),
// //     //   };
// //     // }
// //     const assignments = await PartyCardAssignment.findAll({
// //       where,
// //       order: [["createdAt", "ASC"]],
// //     });

// //     // NEW - the actual fix for "decommissioned status disappears on
// //     // reopen". This used to only carry the assignment's OWN history
// //     // (label, voided-or-not) - never the physical card's CURRENT
// //     // live status. So "is this card decommissioned" had nowhere real
// //     // to come from, and the frontend had to track it in throwaway
// //     // local state that reset every time the modal was reopened. One
// //     // batch lookup of the actual Card rows fixes that permanently.
// //     const cardIds = [...new Set(assignments.map((a) => a.cardId))];
// //     const liveCards = cardIds.length
// //       ? await Card.findAll({
// //           where: { id: cardIds, tenantId: creator.tenantId },
// //           attributes: ["id", "cardType", "status"],
// //         })
// //       : [];
// //     const liveCardById = new Map(liveCards.map((c) => [c.id, c]));

// //     return {
// //       label: trimmedLabel,
// //       totalCards: assignments.length,
// //       cards: assignments.map((a) => {
// //         const liveCard = liveCardById.get(a.cardId);
// //         return {
// //           id: a.id,
// //           cardId: a.cardId,
// //           rfidUid: a.rfidUid,
// //           partyLabel: a.partyLabel,
// //           expiresAt: a.expiresAt,
// //           assignedAt: a.createdAt,
// //           isVoided: a.isVoided,
// //           voidReason: a.voidReason,
// //           // NEW - the card's REAL current state, straight from the
// //           // cards table, not inferred or remembered client-side.
// //           isDecommissioned: liveCard ? liveCard.cardType === "customer" : true,
// //           liveCardStatus: liveCard?.status ?? null,
// //         };
// //       }),
// //     };
// //   }

// //   // NEW - marks one assignment as a mistake (an accidental
// //   // double-tap, a wrong count) without deleting the row - exactly
// //   // the isReversed pattern already used on wallet_transactions. The
// //   // physical card itself is untouched here (still active, still
// //   // usable) - this only corrects the PARTY BOOKING COUNT. If the
// //   // card itself also needs freeing up, decommissionGameCard handles
// //   // that separately.
// //   async voidPartyCardAssignment(
// //     creator: CreatorContext,
// //     assignmentId: string,
// //     reason: string,
// //   ) {
// //     const assignment = await PartyCardAssignment.findOne({
// //       where: { id: assignmentId, tenantId: creator.tenantId },
// //     });
// //     if (!assignment) {
// //       throw new NotFoundError("Assignment record not found");
// //     }
// //     await this.assertLocationAllowed(creator, assignment.locationId);

// //     if (assignment.isVoided) {
// //       throw new BadRequestError("This assignment is already voided");
// //     }

// //     await assignment.update({
// //       isVoided: true,
// //       voidedAt: new Date(),
// //       voidedBy: creator.userId,
// //       voidReason: reason,
// //     } as any);

// //     return {
// //       id: assignment.id,
// //       cardId: assignment.cardId,
// //       voided: true,
// //     };
// //   }
// //   // NEW - the Game Cards management list. Every master/technician/
// //   // soft_play_exit/party card, with its current active entitlements
// //   // (which devices, what limit, how many plays used) - this is what
// //   // the frontend's "Game Cards" page and its Edit/Reset actions need
// //   // to know what to show and pre-fill.
// //   async listGameCards(
// //     creator: CreatorContext,
// //     filters: {
// //       cardType?: "master" | "technician" | "soft_play_exit" | "party";
// //       locationId?: string;
// //       page?: number;
// //       pageSize?: number;
// //       q?: string; // NEW - part of the card number or the party's name
// //       createdFrom?: Date; // NEW - only cards made on/after this moment ("today")
// //     } = {},
// //   ) {
// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       cardType: {
// //         [Op.in]: ["master", "technician", "soft_play_exit", "party"],
// //       },
// //     };
// //     if (filters.cardType) where.cardType = filters.cardType;

// //     // NEW - optional search / "made today". Both are additions: with neither
// //     // given the query is exactly what it was.
// //     const qText = (filters.q ?? "").trim();
// //     if (qText.length >= 2) {
// //       const like = `%${qText.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
// //       where[Op.or as any] = [
// //         { rfidUid: { [Op.like]: like } },
// //         { partyLabel: { [Op.like]: like } },
// //       ];
// //     }
// //     if (filters.createdFrom && !Number.isNaN(filters.createdFrom.getTime())) {
// //       where.createdAt = { [Op.gte]: filters.createdFrom };
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       where.issuedLocationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (
// //       filters.locationId &&
// //       (creator.role === "tenant_super_admin" ||
// //         creator.locationIds.includes(filters.locationId))
// //     ) {
// //       where.issuedLocationId = filters.locationId;
// //     }

// //     const { rows, count } = await Card.findAndCountAll({
// //       where,
// //       include: [
// //         { model: Location, attributes: ["id", "name"] },
// //         {
// //           model: CardGameEntitlement,
// //           as: "GameEntitlements",
// //           where: { isActive: true },
// //           required: false,
// //           include: [
// //             // FIXED - explicit alias required here, matching
// //             // cardGameEntitlement.ts's
// //             // CardGameEntitlement.belongsTo(Device, { as: "Device" }).
// //             // Without it, Sequelize throws "Device is not associated
// //             // to CardGameEntitlement!" - a 500 on every call, which
// //             // is exactly what showed up as the failing "game-cards"
// //             // requests in the network tab.
// //             { model: Device, as: "Device", attributes: ["id", "name"] },
// //           ],
// //         },
// //       ],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //       distinct: true,
// //     });

// //     const results = rows.map((c: any) => ({
// //       id: c.id,
// //       rfidUid: c.rfidUid,
// //       cardType: c.cardType,
// //       status: c.status,
// //       partyLabel: c.partyLabel,
// //       expiresAt: c.expiresAt,
// //       branchId: c.issuedLocationId,
// //       branchName: c.Location?.name ?? null,
// //       createdAt: c.createdAt,
// //       entitlements: (c.GameEntitlements || []).map((e: any) => ({
// //         id: e.id,
// //         deviceId: e.deviceId,
// //         deviceName: e.deviceId
// //           ? (e.Device?.name ?? "Unknown device")
// //           : "All games",
// //         maxPlays: e.maxPlays,
// //         playsUsed: e.playsUsed,
// //       })),
// //     }));

// //     return {
// //       cards: results,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }
// //   // NEW - blocks ANY card (customer or Game Card) so it stops
// //   // working immediately, anywhere - critical for a lost/stolen card,
// //   // since a Master card in the wrong hands works on every machine.
// //   // reason isn't persisted to a DB column (no migration needed) but
// //   // is logged via Winston for an audit trail, same as
// //   // readerGateway.service.ts's request logging.
// //   async blockCard(creator: CreatorContext, cardId: string, reason: string) {
// //     const card = await cardRepository.findByIdForTenant(
// //       creator.tenantId,
// //       cardId,
// //     );
// //     if (!card) throw new NotFoundError("Card not found");
// //     await this.assertLocationAllowed(creator, card.issuedLocationId);
// //     if (card.status === "blocked") {
// //       throw new BadRequestError("This card is already blocked");
// //     }

// //     logger.info(`[Card] Blocked`, {
// //       cardId,
// //       rfidUid: card.rfidUid,
// //       cardType: card.cardType,
// //       blockedBy: creator.userId,
// //       reason,
// //     });

// //     await cardRepository.updateForTenant(creator.tenantId, cardId, {
// //       status: "blocked",
// //     } as any);
// //     return this.toSummary(card);
// //   }

// //   // NEW - the undo. Any editing action on a blocked Game Card
// //   // (updateGameCardEntitlements, resetPartyCard) already refuses to
// //   // run until this is called first.
// //   async unblockCard(creator: CreatorContext, cardId: string) {
// //     const card = await cardRepository.findByIdForTenant(
// //       creator.tenantId,
// //       cardId,
// //     );
// //     if (!card) throw new NotFoundError("Card not found");
// //     await this.assertLocationAllowed(creator, card.issuedLocationId);
// //     if (card.status !== "blocked") {
// //       throw new BadRequestError("This card isn't blocked");
// //     }
// //     await cardRepository.updateForTenant(creator.tenantId, cardId, {
// //       status: "active",
// //     } as any);
// //     return this.toSummary(card);
// //   }

// //   // NEW - fully decommissions a Game Card back to a blank,
// //   // unassigned card - same RFID, but now reusable for ANYTHING next
// //   // (a new customer registration, or a different Game Card type
// //   // entirely via issueGameCard's reuse path above). This is the
// //   // "delete" a Game Card actually needs - the physical card is real
// //   // plastic, so we free it up rather than pretending to erase it.
// //   async decommissionGameCard(creator: CreatorContext, cardId: string) {
// //     return sequelize.transaction(async (transaction) => {
// //       const card = await cardRepository.findByIdForUpdate(
// //         creator.tenantId,
// //         cardId,
// //         transaction,
// //       );
// //       if (!card) throw new NotFoundError("Card not found");
// //       if (card.cardType === "customer") {
// //         throw new BadRequestError(
// //           "This is already a normal customer card, not a Game Card",
// //         );
// //       }
// //       await this.assertLocationAllowed(creator, card.issuedLocationId);

// //       await cardGameEntitlementRepository.deactivateAllForCard(
// //         creator.tenantId,
// //         cardId,
// //         transaction,
// //       );

// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         cardId,
// //         {
// //           cardType: "customer",
// //           status: "unassigned",
// //           partyLabel: null,
// //           expiresAt: null,
// //           customerPackageId: null,
// //           // FIXED (Phase C) - partyId was never cleared here, same
// //           // gap as customerPackageId was before (both link a card
// //           // back to "what it was last issued for"). A decommissioned
// //           // card still showed up under its OLD party's card list
// //           // (getParty()/listParties() query by card.partyId) right up
// //           // until it happened to be reissued to a NEW party - at
// //           // which point issueGameCardWithinTransaction correctly
// //           // overwrites it anyway. In the gap between those two
// //           // moments, it was silently still "this party's card" when
// //           // it plainly wasn't anymore.
// //           partyId: null,
// //           assignedAt: null,
// //           // FIXED - "decommission" must wipe EVERYTHING the card still
// //           // carried: e-tickets and time-play minutes stayed on the card
// //           // and were handed to the next customer who got this card.
// //           ticketBalance: 0,
// //           timePlayBalance: "0.00",
// //           // a fresh card has no last tap, no owner, no old expiry and no
// //           // link to a previous card
// //           customerId: null,
// //           lastPunchAt: null,
// //           expireDate: null,
// //           previousCardId: null,
// //         } as any,
// //         { transaction },
// //       );
// //       // a soft-play session left open on this card must not follow it
// //       // into its next life
// //       try {
// //         await sequelize.query(
// //           `UPDATE soft_play_sessions SET status = 'checked_out', checked_out_at = NOW()
// //             WHERE card_id = :cardId AND tenant_id = :tenantId AND status = 'active'`,
// //           {
// //             replacements: { cardId, tenantId: creator.tenantId },
// //             transaction,
// //           },
// //         );
// //       } catch (e: any) {
// //         // table missing in this deployment -> nothing to close
// //         if (!/doesn't exist|ER_NO_SUCH_TABLE/i.test(String(e?.message ?? e)))
// //           throw e;
// //       }

// //       return { cardId, rfidUid: card.rfidUid, status: "decommissioned" };
// //     });
// //   }
// //   // NEW - "existing party select karo, ya naya type karo" - distinct
// //   // party labels from TODAY (same-day scope, matching
// //   // getCardsByPartyLabel's own default), so a manager issuing a
// //   // second/third card for an already-running party sees it as a
// //   // one-click suggestion instead of having to retype the exact same
// //   // label (and risk a typo that would split one party into two
// //   // separate counts). Voided assignments are excluded - a voided
// //   // label was a mistake, shouldn't be suggested back.
// //   async getRecentPartyLabels(
// //     creator: CreatorContext,
// //     filters: { locationId?: string; date?: string } = {},
// //   ) {
// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       isVoided: false,
// //       partyLabel: { [Op.ne]: null },
// //     };

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (
// //       filters.locationId &&
// //       (creator.role === "tenant_super_admin" ||
// //         creator.locationIds.includes(filters.locationId))
// //     ) {
// //       where.locationId = filters.locationId;
// //     }

// //     const dateStr = filters.date ?? istTodayISO();
// //     const start = istStart(dateStr);
// //     const end = istEnd(dateStr);
// //     where.createdAt = { [Op.between]: [start, end] };

// //     const assignments = await PartyCardAssignment.findAll({
// //       where,
// //       order: [["createdAt", "DESC"]],
// //       attributes: ["partyLabel", "createdAt"],
// //     });

// //     // Dedupe by label, most-recently-assigned first (assignments are
// //     // already DESC-ordered, so the first occurrence of each label is
// //     // its most recent one).
// //     const seen = new Set<string>();
// //     const labels: string[] = [];
// //     for (const a of assignments) {
// //       if (a.partyLabel && !seen.has(a.partyLabel)) {
// //         seen.add(a.partyLabel);
// //         labels.push(a.partyLabel);
// //       }
// //     }

// //     return { labels };
// //   }
// //   // NEW - Game Report: aggregates every paid customer play by device,
// //   // answering "which game was played how many times, for how much
// //   // revenue." Only cardType: "customer" plays (a Game Card's free
// //   // plays go through Game Card Usage Report instead - two genuinely
// //   // different questions: "what did we earn" vs "how much wear on
// //   // master/party cards").
// //   // Game Report: aggregates every paid customer play by device,
// //   // answering "which game was played how many times, for how much
// //   // revenue." Scoped to cardType: "customer" only - a Game Card's
// //   // free plays (master/technician/party) go through
// //   // getGameCardUsageReport() instead, since "what did we earn" and
// //   // "how much wear on comp cards" are genuinely different questions.
// //   //
// //   // Pagination is applied over the AGGREGATED device list, not raw
// //   // transactions - GROUP BY deviceId bounds this array by device
// //   // count (tens, not thousands), so slicing in memory after one
// //   // query is both correct and cheap. Still paginated so a tenant
// //   // with a large multi-branch floor gets real pages on the frontend
// //   // table rather than one unbounded list.
// //   // Game Report: aggregates every paid customer play by device,
// //   // answering "which game was played how many times, for how much
// //   // revenue." Follows the same fetch-then-aggregate-in-JS pattern
// //   // report.service.ts already uses throughout (getCustomerActivityReport,
// //   // getPaymentReport's byTender) rather than a SQL GROUP BY - simpler,
// //   // consistent with the rest of this codebase, and avoids Sequelize's
// //   // GROUP BY/fn() quirks entirely.
// //   async getGameReport(
// //     creator: CreatorContext,
// //     filters: {
// //       startDate?: string;
// //       endDate?: string;
// //       locationId?: string;
// //       page?: number;
// //       pageSize?: number;
// //       // NEW - lets a caller ask for ONLY one ticket type's own report
// //       // (e.g. "just physical tickets for the inventory count" or
// //       // "just gifts for this month") instead of always getting the
// //       // combined breakdown. 0=E-ticket, 1=Physical ticket, 2=Gift.
// //       // Deliberately does NOT filter totalPlays/totalRevenue below -
// //       // those are per-device GAMEPLAY stats (every play, ticket or
// //       // no ticket) and stay the same regardless of this filter; only
// //       // the ticket counts (eTicketsWon/physicalTicketsWon/giftsWon,
// //       // totalTicketsWon, ticketWinEvents and their summary totals)
// //       // are restricted to the requested type.
// //       ticketType?: 0 | 1 | 2;
// //     } = {},
// //   ) {
// //     if (
// //       filters.locationId &&
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(filters.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only view the game report for your own branch",
// //       );
// //     }

// //     if (
// //       filters.ticketType !== undefined &&
// //       ![0, 1, 2].includes(filters.ticketType)
// //     ) {
// //       throw new BadRequestError(
// //         "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
// //       );
// //     }

// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       type: "deduct",
// //       cardType: "customer",
// //       deviceId: { [Op.ne]: null },
// //     };

// //     if (filters.startDate || filters.endDate) {
// //       where.createdAt = {};
// //       if (filters.startDate) {
// //         where.createdAt[Op.gte] = istStart(filters.startDate);
// //       }
// //       if (filters.endDate) {
// //         where.createdAt[Op.lte] = istEnd(filters.endDate);
// //       }
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const txs = await WalletTransaction.findAll({ where });

// //     // NEW - ticket data now comes from device_ticket_events, NOT
// //     // wallet_transactions. That table's cardId column is NOT NULL,
// //     // so it could only ever hold a WIN_TICKETS event that had a card
// //     // attached - per the vendor's own T12A/P08A HTTP API doc (section
// //     // 3.6), a PHYSICAL ticket machine (ticketType=1) sends NO cardNo
// //     // at all BY DESIGN (the paper ticket itself is the reward - nothing
// //     // to credit to a wallet at that step), so every physical-ticket
// //     // win was previously invisible to this report entirely - not
// //     // wrong data, MISSING data. device_ticket_events (see its own
// //     // model comment) logs EVERY WIN_TICKETS call unconditionally,
// //     // card or no card, and is now the single source of truth for "how
// //     // many tickets has this machine dispensed."
// //     const ticketWhere: any = { tenantId: creator.tenantId };
// //     if (where.createdAt) ticketWhere.createdAt = where.createdAt;
// //     if (where.locationId) ticketWhere.locationId = where.locationId;
// //     // NEW - the dedicated single-type report filter (see the
// //     // ticketType param's own comment above). Restricts which
// //     // device_ticket_events rows are fetched at all, so every count
// //     // derived from ticketEvents below (per-device and summary) ends
// //     // up being that one type's own report.
// //     if (filters.ticketType !== undefined) {
// //       ticketWhere.ticketType = filters.ticketType;
// //     }
// //     const ticketEvents = await DeviceTicketEvent.findAll({
// //       where: ticketWhere,
// //     });

// //     if (txs.length === 0 && ticketEvents.length === 0) {
// //       return {
// //         summary: {
// //           totalPlays: 0,
// //           totalRevenue: 0,
// //           totalDevices: 0,
// //           totalTicketsWon: 0,
// //           // NEW - keep this empty-case shape consistent with the main
// //           // return path below, which now also reports per-type
// //           // (e-ticket/physical/gift) totals.
// //           totalETicketsWon: 0,
// //           totalPhysicalTicketsWon: 0,
// //           totalGiftsWon: 0,
// //           // NEW - keep the empty-case shape consistent with the
// //           // ticket/gift-event-count and average fields added to the
// //           // main return path below.
// //           totalTicketWinEvents: 0,
// //           totalGiftWinEvents: 0,
// //           avgTicketsPerWin: 0,
// //           avgGiftsPerWin: 0,
// //         },
// //         games: [],
// //         pagination: {
// //           total: 0,
// //           page: 1,
// //           pageSize: filters.pageSize ?? 25,
// //           totalPages: 1,
// //         },
// //       };
// //     }

// //     const deviceIds = [
// //       ...new Set([
// //         ...txs.map((t) => t.deviceId),
// //         ...ticketEvents.map((t) => t.deviceId),
// //       ]),
// //     ] as string[];
// //     // FIXED - every other device lookup in this file scopes by
// //     // tenantId; this one didn't. Not exploitable today (deviceIds
// //     // comes from already tenant-filtered rows above), but it's the
// //     // one inconsistency in an otherwise tenant-scoped file.
// //     const devices = await Device.findAll({
// //       where: { id: { [Op.in]: deviceIds }, tenantId: creator.tenantId },
// //       attributes: ["id", "name", "machineNo"],
// //     });
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const groups = new Map<
// //       string,
// //       {
// //         totalPlays: number;
// //         totalRevenue: number;
// //         cardIds: Set<string>;
// //         // FIXED - this used to be the SUM of e-tickets + physical
// //         // tickets + gifts, which silently blended two different kinds
// //         // of reward into one "tickets won" number (a gift is not a
// //         // ticket). It is now ONLY e-tickets + physical tickets.
// //         // Gifts are reported purely through giftsWon below and are
// //         // never added in here.
// //         totalTicketsWon: number;
// //         // FIXED - this used to count every ticket_event row
// //         // regardless of type (ticket OR gift), which made
// //         // avgTicketsPerEvent (totalTicketsWon / ticketWinEvents) an
// //         // average across mixed event types. Now counts ONLY
// //         // ticketType 0/1 events, so it pairs correctly with
// //         // totalTicketsWon above.
// //         ticketWinEvents: number;
// //         // NEW - the gift-only counterpart to ticketWinEvents, so
// //         // gifts get their own average instead of being folded into
// //         // the ticket average.
// //         giftWinEvents: number;
// //         // NEW - per-device, per-ticketType breakdown (Ver23 vendor
// //         // doc adds ticketType=2 "Gift" alongside the existing 0=
// //         // E-ticket/1=Physical). Tracked separately so this report can
// //         // answer "how many PHYSICAL tickets did THIS machine
// //         // dispense" and "how many GIFTS did THIS machine give out" on
// //         // their own - the actual numbers needed to restock ticket
// //         // paper / prize inventory per machine, which a single mixed
// //         // total could never show.
// //         eTicketsWon: number;
// //         physicalTicketsWon: number;
// //         giftsWon: number;
// //       }
// //     >();
// //     const getOrCreate = (deviceId: string) => {
// //       if (!groups.has(deviceId)) {
// //         groups.set(deviceId, {
// //           totalPlays: 0,
// //           totalRevenue: 0,
// //           cardIds: new Set(),
// //           totalTicketsWon: 0,
// //           ticketWinEvents: 0,
// //           giftWinEvents: 0,
// //           eTicketsWon: 0,
// //           physicalTicketsWon: 0,
// //           giftsWon: 0,
// //         });
// //       }
// //       return groups.get(deviceId)!;
// //     };
// //     for (const t of txs) {
// //       const g = getOrCreate(t.deviceId as string);
// //       g.totalPlays += 1;
// //       g.totalRevenue += parseFloat(t.finalAmount || "0");
// //       g.cardIds.add(t.cardId);
// //     }
// //     for (const t of ticketEvents) {
// //       const g = getOrCreate(t.deviceId);
// //       // ticketsWon is whatever THAT ONE WIN_TICKETS call reported -
// //       // per the vendor's own API doc, one call = one complete payout
// //       // event (requestId "auto-increments by 1 after each ticket
// //       // payout"), carrying the FULL count for that payout (e.g. 25),
// //       // not one call per individual physical ticket. So
// //       // ticketWinEvents and totalTicketsWon are NOT expected to be
// //       // equal in normal operation - avgTicketsPerEvent below (total ÷
// //       // events) is the actual useful number, and it can legitimately
// //       // be anything (5, 25, 100...) depending on how that machine's
// //       // games pay out.
// //       // FIXED - gifts (ticketType 2) are tracked ONLY in giftsWon /
// //       // giftWinEvents below, never added into totalTicketsWon /
// //       // ticketWinEvents. Some games pay no gifts at all, some pay no
// //       // tickets at all - keeping the two totals separate lets both
// //       // cases show correctly instead of one masking the other.
// //       if (t.ticketType === 0 || t.ticketType === 1) {
// //         g.totalTicketsWon += t.ticketsWon ?? 0;
// //         g.ticketWinEvents += 1;
// //       } else if (t.ticketType === 2) {
// //         g.giftWinEvents += 1;
// //       }
// //       // NEW - the same count, split out by ticketType. An event's
// //       // ticketType is always exactly one of 0/1/2 (DeviceTicketEvent's
// //       // own TINYINT column, defaultValue 1), so exactly one of these
// //       // three increments per event - eTicketsWon +
// //       // physicalTicketsWon always equals totalTicketsWon, and
// //       // giftsWon is tracked fully separately.
// //       if (t.ticketType === 0) g.eTicketsWon += t.ticketsWon ?? 0;
// //       else if (t.ticketType === 1) g.physicalTicketsWon += t.ticketsWon ?? 0;
// //       else if (t.ticketType === 2) g.giftsWon += t.ticketsWon ?? 0;
// //     }

// //     const allGames = [...groups.entries()]
// //       .map(([deviceId, g]) => {
// //         const device = deviceMap.get(deviceId);
// //         return {
// //           deviceId,
// //           deviceName: device?.name ?? "Unknown device",
// //           machineNo: device?.machineNo ?? null,
// //           totalPlays: g.totalPlays,
// //           totalRevenue: Number(g.totalRevenue.toFixed(2)),
// //           uniqueCards: g.cardIds.size,
// //           // FIXED - totalTicketsWon is now ticket-only (e+physical);
// //           // gifts never get folded in here. ticketWinEvents is now
// //           // the matching ticket-only event count.
// //           totalTicketsWon: g.totalTicketsWon,
// //           ticketWinEvents: g.ticketWinEvents,
// //           // NEW - the gift-only event count, so the frontend can show
// //           // a gift average without mixing it with the ticket average.
// //           giftWinEvents: g.giftWinEvents,
// //           // NEW - per-device breakdown by ticketType, for inventory:
// //           // exactly how many physical tickets and how many gifts THIS
// //           // machine has dispensed, separate from e-tickets (which
// //           // never leave the digital wallet at all).
// //           eTicketsWon: g.eTicketsWon,
// //           physicalTicketsWon: g.physicalTicketsWon,
// //           giftsWon: g.giftsWon,
// //           // NEW - "on average, how many tickets does this specific
// //           // machine give per win" - the number that actually answers
// //           // "is this machine behaving normally compared to the
// //           // others", which neither totalTicketsWon nor ticketWinEvents
// //           // alone can show (a busy machine naturally has a bigger
// //           // total without being more generous per win). 0 events is
// //           // 0, not a divide-by-zero NaN. FIXED - this is now a pure
// //           // ticket-only average (gifts no longer blend into it).
// //           avgTicketsPerEvent:
// //             g.ticketWinEvents > 0
// //               ? Number((g.totalTicketsWon / g.ticketWinEvents).toFixed(2))
// //               : 0,
// //           // NEW - the gift-only counterpart. Some games pay no gifts
// //           // at all, which correctly shows as 0 here rather than being
// //           // invisible inside a blended average.
// //           avgGiftsPerEvent:
// //             g.giftWinEvents > 0
// //               ? Number((g.giftsWon / g.giftWinEvents).toFixed(2))
// //               : 0,
// //         };
// //       })
// //       .sort((a, b) => b.totalPlays - a.totalPlays);

// //     const page =
// //       filters.page && filters.page > 0 ? Math.floor(filters.page) : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0
// //         ? Math.min(Math.floor(filters.pageSize), 200)
// //         : 25;
// //     const total = allGames.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const games = allGames.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalPlays: allGames.reduce((sum, g) => sum + g.totalPlays, 0),
// //         totalRevenue: Number(
// //           allGames.reduce((sum, g) => sum + g.totalRevenue, 0).toFixed(2),
// //         ),
// //         totalDevices: allGames.length,
// //         // FIXED - tenant-wide totalTicketsWon is now ticket-only
// //         // (e+physical). Gifts are reported purely via totalGiftsWon
// //         // below and are never summed in here anymore.
// //         totalTicketsWon: allGames.reduce(
// //           (sum, g) => sum + g.totalTicketsWon,
// //           0,
// //         ),
// //         // NEW - tenant-wide totals by ticketType, for inventory at a
// //         // glance across every machine (not just per-device). Always
// //         // sums to totalTicketsWon above.
// //         totalETicketsWon: allGames.reduce((sum, g) => sum + g.eTicketsWon, 0),
// //         totalPhysicalTicketsWon: allGames.reduce(
// //           (sum, g) => sum + g.physicalTicketsWon,
// //           0,
// //         ),
// //         totalGiftsWon: allGames.reduce((sum, g) => sum + g.giftsWon, 0),
// //         // FIXED - tenant-wide "ticket win events" count is now
// //         // ticket-only (type 0/1), matching totalTicketsWon above.
// //         totalTicketWinEvents: allGames.reduce(
// //           (sum, g) => sum + g.ticketWinEvents,
// //           0,
// //         ),
// //         // NEW - the gift-only counterpart, so the frontend can show
// //         // an overall gift average without mixing it with the ticket
// //         // average.
// //         totalGiftWinEvents: allGames.reduce(
// //           (sum, g) => sum + g.giftWinEvents,
// //           0,
// //         ),
// //         // NEW - tenant-wide ticket-only average (total tickets ÷
// //         // ticket events), computed from the ticket-only figures above
// //         // rather than any blended total.
// //         avgTicketsPerWin: (() => {
// //           const events = allGames.reduce(
// //             (sum, g) => sum + g.ticketWinEvents,
// //             0,
// //           );
// //           const tickets = allGames.reduce(
// //             (sum, g) => sum + g.totalTicketsWon,
// //             0,
// //           );
// //           return events > 0 ? Number((tickets / events).toFixed(2)) : 0;
// //         })(),
// //         // NEW - the gift-only counterpart average, kept fully
// //         // separate from avgTicketsPerWin above.
// //         avgGiftsPerWin: (() => {
// //           const events = allGames.reduce((sum, g) => sum + g.giftWinEvents, 0);
// //           const gifts = allGames.reduce((sum, g) => sum + g.giftsWon, 0);
// //           return events > 0 ? Number((gifts / events).toFixed(2)) : 0;
// //         })(),
// //       },
// //       games,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }

// //   // Customer Game Summary: per-device play breakdown for ONE card.
// //   // Same fetch-then-aggregate-in-JS pattern as getGameReport above.
// //   async getCardGameSummary(
// //     creator: CreatorContext,
// //     cardId: string,
// //     filters: {
// //       startDate?: string;
// //       endDate?: string;
// //       // NEW - playHistory below has no date-range scoping of its own
// //       // when startDate/endDate are both omitted ("All Time") - a card
// //       // that's been played thousands of times would otherwise return
// //       // every single play in one response. This caps how many of the
// //       // newest rows are actually returned; playHistoryTotal (added to
// //       // the response below) tells the frontend the real total so it
// //       // can offer "load more" instead of silently truncating with no
// //       // indication anything was cut.
// //       playHistoryLimit?: number;
// //     } = {},
// //   ) {
// //     const card = await cardRepository.findByIdForTenant(
// //       creator.tenantId,
// //       cardId,
// //     );
// //     if (!card) {
// //       throw new NotFoundError("Card not found");
// //     }

// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       cardId,
// //       type: "deduct",
// //       deviceId: { [Op.ne]: null },
// //     };

// //     if (filters.startDate || filters.endDate) {
// //       where.createdAt = {};
// //       if (filters.startDate) {
// //         where.createdAt[Op.gte] = istStart(filters.startDate);
// //       }
// //       if (filters.endDate) {
// //         where.createdAt[Op.lte] = istEnd(filters.endDate);
// //       }
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }

// //     const txs = await WalletTransaction.findAll({ where });

// //     // NEW - the per-device aggregate above (playCount/totalSpent/
// //     // lastPlayedAt) stays exactly as it was - the user explicitly
// //     // wants to KEEP it. This is an ADDITIONAL query, for the new
// //     // detailed play-by-play history: every individual e-ticket win
// //     // credited to THIS card (type "ticket_credit", which always
// //     // carries a deviceId per the readerGateway crediting path - see
// //     // that file's WIN_TICKETS handler), so each play row below can
// //     // show "this specific play won N e-tickets" when one happened.
// //     // Physical tickets/gifts are NEVER attributable to a card - the
// //     // device only sends a cardNo for E-ticket wins (ticketType=0);
// //     // physical/gift wins (ticketType=1/2) arrive with no cardNo at
// //     // all per the vendor's own protocol doc, so they can only ever
// //     // show up in the tenant/branch-wide Game Report, never here.
// //     const creditWhere: any = {
// //       tenantId: creator.tenantId,
// //       cardId,
// //       type: "ticket_credit",
// //       deviceId: { [Op.ne]: null },
// //     };
// //     if (where.createdAt) creditWhere.createdAt = where.createdAt;
// //     if (where.locationId) creditWhere.locationId = where.locationId;
// //     const ticketCredits = await WalletTransaction.findAll({
// //       where: creditWhere,
// //     });

// //     if (txs.length === 0 && ticketCredits.length === 0) {
// //       return {
// //         cardId,
// //         rfidUid: card.rfidUid,
// //         totalPlays: 0,
// //         uniqueGames: 0,
// //         games: [],
// //         // NEW - empty-case shape for the new detailed history, kept
// //         // consistent with the populated path below.
// //         playHistory: [],
// //         playHistoryTotal: 0,
// //       };
// //     }

// //     const deviceIds = [
// //       ...new Set([
// //         ...txs.map((t) => t.deviceId),
// //         ...ticketCredits.map((t) => t.deviceId),
// //       ]),
// //     ] as string[];
// //     // FIXED - every other device lookup in this file scopes by
// //     // tenantId; this one didn't. Not exploitable today (deviceIds
// //     // comes from already tenant-filtered rows above), but it's the
// //     // one inconsistency in an otherwise tenant-scoped file.
// //     const devices = await Device.findAll({
// //       where: { id: { [Op.in]: deviceIds }, tenantId: creator.tenantId },
// //       attributes: ["id", "name", "machineNo"],
// //     });
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const groups = new Map<
// //       string,
// //       { playCount: number; totalSpent: number; lastPlayedAt: Date }
// //     >();
// //     for (const t of txs) {
// //       const deviceId = t.deviceId as string;
// //       if (!groups.has(deviceId)) {
// //         groups.set(deviceId, {
// //           playCount: 0,
// //           totalSpent: 0,
// //           lastPlayedAt: t.createdAt,
// //         });
// //       }
// //       const g = groups.get(deviceId)!;
// //       g.playCount += 1;
// //       g.totalSpent += parseFloat(t.finalAmount || "0");
// //       if (new Date(t.createdAt) > new Date(g.lastPlayedAt)) {
// //         g.lastPlayedAt = t.createdAt;
// //       }
// //     }

// //     const games = [...groups.entries()]
// //       .map(([deviceId, g]) => {
// //         const device = deviceMap.get(deviceId);
// //         return {
// //           deviceId,
// //           deviceName: device?.name ?? "Unknown device",
// //           machineNo: device?.machineNo ?? null,
// //           playCount: g.playCount,
// //           totalSpent: Number(g.totalSpent.toFixed(2)),
// //           lastPlayedAt: g.lastPlayedAt,
// //         };
// //       })
// //       .sort((a, b) => b.playCount - a.playCount);

// //     // NEW - detailed, timestamped history of every individual play by
// //     // this card: "5 tap kiye to kaunsa tap kitne baje hua" - every
// //     // single play, with its own exact time, device and amount, plus
// //     // the e-ticket win on that specific play if one happened. Each
// //     // "deduct" transaction is one play; if an e-ticket win was
// //     // credited on the SAME device within a few seconds (the win is
// //     // logged as a separate WalletTransaction row right after the
// //     // deduct, by the same WIN_TICKETS call), that win's ticket count
// //     // is attached to the play row it belongs to instead of appearing
// //     // as a disconnected second line. Any ticket_credit rows that can't
// //     // be matched to a play this way (e.g. the matching deduct fell
// //     // outside the requested date range) are still included as their
// //     // own rows, so no e-ticket win is ever silently dropped from the
// //     // history.
// //     const creditsByDevice = new Map<string, typeof ticketCredits>();
// //     for (const c of ticketCredits) {
// //       const list = creditsByDevice.get(c.deviceId as string) ?? [];
// //       list.push(c);
// //       creditsByDevice.set(c.deviceId as string, list);
// //     }
// //     const usedCreditIds = new Set<string>();
// //     const playHistory: Array<{
// //       playedAt: Date;
// //       deviceId: string;
// //       deviceName: string;
// //       machineNo: string | null;
// //       amountSpent: number;
// //       eTicketsWon: number;
// //     }> = [];
// //     for (const t of txs) {
// //       const deviceId = t.deviceId as string;
// //       const device = deviceMap.get(deviceId);
// //       // A win is credited by the SAME WIN_TICKETS call that follows
// //       // this play's deduction, so it lands within a few seconds of
// //       // it - matching the closest not-yet-used credit on the same
// //       // device within a short window is far more reliable than
// //       // assuming array order, since the two queries are independent.
// //       const candidates = (creditsByDevice.get(deviceId) ?? []).filter(
// //         (c) => !usedCreditIds.has(c.id),
// //       );
// //       let eTicketsWon = 0;
// //       if (candidates.length > 0) {
// //         const playTime = new Date(t.createdAt).getTime();
// //         let best: (typeof candidates)[number] | null = null;
// //         let bestDiff = Infinity;
// //         for (const c of candidates) {
// //           const diff = Math.abs(new Date(c.createdAt).getTime() - playTime);
// //           // 30s is comfortably wider than a single WIN_TICKETS call's
// //           // round trip after the deduct, while still being far too
// //           // narrow to accidentally match a different play.
// //           if (diff <= 30000 && diff < bestDiff) {
// //             best = c;
// //             bestDiff = diff;
// //           }
// //         }
// //         if (best) {
// //           eTicketsWon = best.amountTickets ?? 0;
// //           usedCreditIds.add(best.id);
// //         }
// //       }
// //       playHistory.push({
// //         playedAt: t.createdAt,
// //         deviceId,
// //         deviceName: device?.name ?? "Unknown device",
// //         machineNo: device?.machineNo ?? null,
// //         amountSpent: Number(parseFloat(t.finalAmount || "0").toFixed(2)),
// //         eTicketsWon,
// //       });
// //     }
// //     // Any ticket_credit rows that didn't match a play (deduct fell
// //     // outside the filtered date range, etc.) still get their own row
// //     // rather than being dropped.
// //     for (const c of ticketCredits) {
// //       if (usedCreditIds.has(c.id)) continue;
// //       const deviceId = c.deviceId as string;
// //       const device = deviceMap.get(deviceId);
// //       playHistory.push({
// //         playedAt: c.createdAt,
// //         deviceId,
// //         deviceName: device?.name ?? "Unknown device",
// //         machineNo: device?.machineNo ?? null,
// //         amountSpent: 0,
// //         eTicketsWon: c.amountTickets ?? 0,
// //       });
// //     }
// //     playHistory.sort(
// //       (a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime(),
// //     );

// //     // NEW - cap the response to the most recent N plays (default 100,
// //     // capped at 500 even if a caller asks for more, same ceiling
// //     // pattern as getGameReport's own pageSize clamp above). The full
// //     // (pre-cap) count is returned separately as playHistoryTotal, so
// //     // the frontend can show "showing latest 100 of 1,452 plays" and a
// //     // "load more" control instead of either dumping everything at
// //     // once or silently hiding how much was cut.
// //     const playHistoryTotal = playHistory.length;
// //     const playHistoryLimit = Math.min(
// //       filters.playHistoryLimit && filters.playHistoryLimit > 0
// //         ? Math.floor(filters.playHistoryLimit)
// //         : 100,
// //       500,
// //     );
// //     const limitedPlayHistory = playHistory.slice(0, playHistoryLimit);

// //     return {
// //       cardId,
// //       rfidUid: card.rfidUid,
// //       totalPlays: games.reduce((sum, g) => sum + g.playCount, 0),
// //       uniqueGames: games.length,
// //       games,
// //       // NEW - the detailed play-by-play history, newest first, capped
// //       // at playHistoryLimit (see above). Physical ticket/gift wins
// //       // are never included here - the hardware never sends a cardNo
// //       // for those (ticketType=1/2), so there is no way to ever know
// //       // which customer won them. Only E-ticket wins (ticketType=0)
// //       // can be tied to a card, which is exactly what eTicketsWon on
// //       // each row reflects.
// //       playHistory: limitedPlayHistory,
// //       // NEW - the real total before capping, so the frontend knows
// //       // whether there's more to load.
// //       playHistoryTotal,
// //     };
// //   }
// // }

// // export default new CardService();

// // export default new CardService();
// import { Transaction, Op } from "sequelize";
// import { v4 as uuidv4 } from "uuid";
// import cardRepository from "../repositories/card.repository";
// import customerRepository from "../repositories/customer.repository";
// import cardResetLogRepository from "../repositories/cardResetLog.repository";
// import cardReissueRepository from "../repositories/cardReissue.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import packageRepository from "../repositories/package.repository";
// // NEW (Phase A)
// import couponService from "./coupon.service";
// import couponRedemptionRepository from "../repositories/couponRedemption.repository";
// import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // NEW (Card Categories, final phase) - every place a physical card
// // actually leaves or returns to the pool (issueCard, registerCustomer-
// // WithCard, migrateLegacyCustomer, reissueCard crediting out; resetCard,
// // recycleLostCard, mergeCards crediting back in) now goes through this
// // instead of reserveCardStockWithinTransaction's old generic
// // inventory_items.is_card_stock pool - see that method's own comment
// // below for why it's kept but no longer called.
// import cardCategoryService from "./cardCategory.service";
// import Tenant from "../db/models/tenant";
// import {
//   IssueCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
//   MergeCardsDTO,
// } from "../dto/card.dto";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// import {
//   IssueGameCardDTO,
//   UpdateGameCardEntitlementsDTO,
//   ResetPartyCardDTO,
// } from "../dto/card.dto";
// // import { MigrateLegacyCustomerDTO } from "../dto/migrateCustomer.dto";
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
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Card from "../db/models/card";
// import WalletTransaction from "../db/models/walletTransaction";
// import InventoryItem from "../db/models/inventoryItem";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import vipService from "./vip.service";
// import CardResetLog from "../db/models/cardResetingLog";
// import CardReissue from "../db/models/cardReissue";
// import User from "../db/models/user";
// import sequelize from "../db/models/sequelize";
// import CardGameEntitlement from "../db/models/cardEntitlement";
// import Device from "../db/models/device";
// import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
// import CustomerPackage from "../db/models/customerPackage";
// import DeviceTicketEvent from "../db/models/deviceTicketEvent";
// import logger from "../config/logger.config";
// import { istTodayISO, istStart, istEnd } from "../utils/date.util";
// import cardRefundService from "./cardRefund.service";
// import PartyCardAssignment from "../db/models/partyCardAssignment";
// import legacyMigrationService, {
//   PreparedMigration,
// } from "./legacyMigration.service";
// import {
//   LegacyManualDTO,
//   LegacyAdditionalDTO,
// } from "../dto/legacyMigration.dto";

// import {
//   Viewer,
//   filterVisible,
//   assertRechargePairing,
// } from "./customerVisibility";

// const locationRepository = new LocationRepository();
// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class CardService {
//   private static readonly CREDIT_TYPES = new Set([
//     "recharge",
//     "refund",
//     "adjustment",
//     "ticket_credit",
//     // NEW - a legacy migration / card merge CREDITS the card, so reversing
//     // it must DEDUCT. Without these two the reversal added the amount again.
//     "migration_credit",
//     "merge_credit",
//   ]);

//   async lookupByRfid(tenantId: string, rfidUid: string, viewer?: Viewer) {
//     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
//     if (!card) {
//       throw new NotFoundError("No card registered for this RFID yet");
//     }
//     // Private-branch rule: a private branch's customer card is invisible to
//     // other branches (looks exactly like "not registered"). No-op otherwise.
//     if (viewer && card.customerId) {
//       const owner = await Customer.findOne({
//         where: { id: card.customerId, tenantId },
//         attributes: ["id", "locationId"],
//       });
//       if (owner) {
//         const visible = await filterVisible(
//           viewer,
//           [owner],
//           (c) => c.locationId,
//           (c) => c.id,
//         );
//         if (visible.length === 0) {
//           throw new NotFoundError("No card registered for this RFID yet");
//         }
//       }
//     }
//     return this.enrichWithCustomerAndLocation(tenantId, card);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW - "Find a customer" (F2 / TapLookupModal) was tap-only: the
//   // only way in was the RFID of the card physically in hand. That's
//   // fine for a recharge, but makes no sense for the one case where a
//   // customer genuinely CAN'T tap - a LOST card, which is exactly when
//   // a reissue is needed. This is the search path behind that: name,
//   // phone, or a partial RFID, same shape as lookupByRfid's single
//   // result (toSummary + customerName/customerPhone/isVip/
//   // locationId/locationName), just returned as a short LIST so the
//   // frontend can show every matching card as its own row - which also
//   // naturally covers "this customer has 4 cards, which one?" without
//   // any extra logic: each card is its own row, so the cashier picks
//   // the right one directly rather than being asked to disambiguate
//   // first.
//   //
//   // Deliberately prefix-matched (LIKE 'query%'), not substring
//   // (LIKE '%query%'): customers' own /customers/search endpoint uses
//   // a leading wildcard, which can't use an index at all - a full
//   // table scan on every keystroke. This is meant to be hit live,
//   // search-as-you-type, from the POS till, so it's built to actually
//   // use the composite (tenant_id, name) / (tenant_id, phone) indexes
//   // already on the customers table (see the create-customers
//   // migration) - a plain prefix match is also just how a cashier
//   // naturally searches anyway (first few letters of a name, first
//   // few digits of a phone number).
//   // CHANGED (multi-branch) - this is the cashier's F2 "find a
//   // customer/card" POS search, not an admin report, so it is now
//   // tenant-wide for every role: a card issued at any branch can be
//   // found and served from any other branch. locationId/locationName
//   // are still returned below so the frontend can show "Home: <branch>"
//   // on a cross-branch result - this is a display concern, not an
//   // access restriction.
//   async searchCardsForPos(creator: CreatorContext, rawQuery: string) {
//     const q = (rawQuery ?? "").trim();
//     if (q.length < 2) return [];

//     const cardWhere: any = {
//       tenantId: creator.tenantId,
//       cardType: "customer",
//     };
//     cardWhere[Op.or as any] = [
//       { rfidUid: { [Op.like]: `${q}%` } },
//       { "$Customer.name$": { [Op.like]: `${q}%` } },
//       { "$Customer.phone$": { [Op.like]: `${q}%` } },
//     ];

//     const cards = await Card.findAll({
//       where: cardWhere,
//       include: [
//         { model: Customer, required: false },
//         { model: Location, required: false },
//       ],
//       order: [["lastPunchAt", "DESC"]],
//       limit: 8,
//       subQuery: false,
//     });

//     const visibleCards = await filterVisible(
//       creator,
//       cards as any[],
//       (card: any) => card.Customer?.locationId,
//       (card: any) => card.customerId,
//     );

//     return visibleCards.map((card: any) => ({
//       ...this.toSummary(card),
//       customerName: card.Customer?.name ?? null,
//       customerPhone: card.Customer?.phone ?? null,
//       isVip: card.Customer?.isVip ?? false,
//       locationId: card.issuedLocationId,
//       locationName: card.Location?.name ?? null,
//     }));
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW - Card Merge. One customer ends up with several cards over
//   // time (a reissue that didn't clean up the old one, a duplicate
//   // registration, a legacy migration alongside a newer card) and the
//   // business wants them combined into ONE card: every balance
//   // (main/bonus/tickets/play-time) added onto a single surviving
//   // card, and every other card reset so it disappears from the app
//   // as an active card - same "detach + zero + unassigned" meaning
//   // resetCard() above already uses, just applied to several cards at
//   // once and WITHOUT resetCard's "customer relocated" side effect of
//   // soft-deleting the customer record (the customer isn't going
//   // anywhere here - only their duplicate cards are).
//   //
//   // Deliberately its own method rather than looping resetCard() +
//   // rechargeCard(): it needs all source cards locked and zeroed AND
//   // the target credited as ONE atomic transaction (a crash halfway
//   // through must not leave balance sitting on neither card), and it
//   // needs a single merge_credit WalletTransaction recording the
//   // combined total, not one recharge-shaped entry per source card
//   // (which would also wrongly count as revenue).
//   async mergeCards(creator: CreatorContext, data: MergeCardsDTO) {
//     const { targetCardId, sourceCardIds } = data;

//     if (sourceCardIds.includes(targetCardId)) {
//       throw new BadRequestError(
//         "The surviving card can't also be one of the cards being merged away",
//       );
//     }
//     // De-dupe defensively - the frontend shouldn't send the same card
//     // twice, but this must still behave correctly (not double-count
//     // a balance) if it somehow does.
//     const uniqueSourceIds = [...new Set(sourceCardIds)];

//     return sequelize.transaction(async (transaction) => {
//       const target = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         targetCardId,
//         transaction,
//       );
//       if (!target) throw new NotFoundError("Surviving card not found");
//       if (target.cardType !== "customer") {
//         throw new BadRequestError("Only customer cards can be merged");
//       }
//       if (target.status !== "active") {
//         throw new BadRequestError(
//           "The surviving card must be active to receive the merged balance",
//         );
//       }
//       if (!target.customerId) {
//         throw new BadRequestError("The surviving card has no customer on it");
//       }
//       await this.assertLocationAllowed(creator, target.issuedLocationId);

//       let addMain = 0;
//       let addBonus = 0;
//       let addTickets = 0;
//       let addTimePlay = 0;
//       const mergedCardIds: string[] = [];
//       const mergedRfids: string[] = [];

//       for (const sourceId of uniqueSourceIds) {
//         const source = await cardRepository.findByIdForUpdate(
//           creator.tenantId,
//           sourceId,
//           transaction,
//         );
//         if (!source) throw new NotFoundError(`Card ${sourceId} not found`);
//         if (source.cardType !== "customer") {
//           throw new BadRequestError("Only customer cards can be merged");
//         }
//         if (source.customerId !== target.customerId) {
//           throw new BadRequestError(
//             "All cards being merged away must belong to the same customer as the surviving card",
//           );
//         }
//         if (source.status === "unassigned") {
//           throw new BadRequestError(
//             `Card ${source.rfidUid} is already unassigned - nothing to merge`,
//           );
//         }

//         addMain += parseFloat(source.mainBalance);
//         addBonus += parseFloat(source.bonusBalance);
//         addTickets += source.ticketBalance;
//         addTimePlay += parseFloat(source.timePlayBalance);
//         mergedCardIds.push(source.id);
//         mergedRfids.push(source.rfidUid);

//         // Same shape resetCard() already uses to retire a card -
//         // detach from the customer, zero every balance, mark
//         // unassigned - just without resetCard's extra step of
//         // soft-deleting the customer record, since the customer here
//         // is staying, not leaving.
//         await source.update(
//           {
//             customerId: null,
//             mainBalance: "0.00",
//             bonusBalance: "0.00",
//             ticketBalance: 0,
//             timePlayBalance: "0.00",
//             status: "unassigned",
//             assignedAt: null,
//             previousCardId: null,
//           } as any,
//           { transaction },
//         );

//         // NEW (Card Categories, final phase) - this source card is now
//         // sitting unassigned, physically back in hand and unused (its
//         // balance moved to target, not spent) - exactly the same
//         // "returning to the pool" case resetCard/recycleLostCard credit
//         // back, so its own category's stock goes back up by 1 too.
//         await cardCategoryService.releaseStockWithinTransaction(
//           creator.tenantId,
//           source.issuedLocationId,
//           source.categoryId,
//           transaction,
//         );
//       }

//       const newMain = (parseFloat(target.mainBalance) + addMain).toFixed(2);
//       const newBonus = (parseFloat(target.bonusBalance) + addBonus).toFixed(2);
//       const newTickets = target.ticketBalance + addTickets;
//       const newTimePlay = (
//         parseFloat(target.timePlayBalance) + addTimePlay
//       ).toFixed(2);

//       await target.update(
//         {
//           mainBalance: newMain,
//           bonusBalance: newBonus,
//           ticketBalance: newTickets,
//           timePlayBalance: newTimePlay,
//         } as any,
//         { transaction },
//       );

//       // Only write the audit transaction if something actually moved -
//       // merging in an already-zero-balance card still retires it, but
//       // doesn't need an empty "credited ₹0" row cluttering the card's
//       // history.
//       if (addMain > 0 || addBonus > 0 || addTickets > 0) {
//         await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           {
//             cardId: target.id,
//             locationId: target.issuedLocationId,
//             cashierId: creator.userId,
//             type: "merge_credit" as const,
//             amountMain: addMain.toFixed(2),
//             amountBonus: addBonus.toFixed(2),
//             amountTickets: addTickets,
//             discountPct: "0.00",
//             finalAmount: "0.00",
//             paymentMode: null,
//             packageId: null,
//             referenceId: uuidv4(),
//             receiptNumber: null,
//             balanceAfterMain: newMain,
//             balanceAfterBonus: newBonus,
//             balanceAfterTickets: newTickets,
//             // NOTE - WalletTransaction has no generic free-text
//             // "remarks" column (only reversalRemarks/
//             // paymentModeEditReason, both specific to those actions),
//             // so data.remarks isn't persisted here. If per-merge notes
//             // ever matter for audit, that needs its own migration -
//             // flagging rather than silently writing to a field that
//             // doesn't exist and would just be dropped.
//           } as any,
//           transaction,
//         );
//       }

//       return {
//         targetCardId: target.id,
//         mergedCardIds,
//         newBalances: {
//           mainBalance: newMain,
//           bonusBalance: newBonus,
//           ticketBalance: newTickets,
//           timePlayBalance: newTimePlay,
//         },
//       };
//     });
//   }

//   async issueCard(creator: CreatorContext, data: IssueCardDTO) {
//     await this.assertLocationAllowed(creator, data.locationId);

//     const customer = await customerRepository.findByIdForTenant(
//       creator.tenantId,
//       data.customerId,
//     );
//     if (!customer) {
//       throw new NotFoundError("Customer not found");
//     }

//     const rfidTaken = await cardRepository.isRfidTaken(
//       creator.tenantId,
//       data.rfidUid,
//     );
//     if (rfidTaken) {
//       throw new ConflictError(
//         `RFID "${data.rfidUid}" is already registered to a card`,
//       );
//     }

//     const result = await sequelize.transaction(async (transaction) => {
//       // NEW (Card Categories, final phase) - this is still a REAL
//       // physical card leaving the pool (an extra/replacement card for
//       // an existing customer), so it draws from card_category_stock
//       // exactly like registerCustomerWithCard/migrateLegacyCustomer do
//       // below. No packageId on this DTO, so resolution is explicit pick
//       // -> single-active-category auto-pick -> amount-range match.
//       const stock = await cardCategoryService.resolveAndReserveStock(
//         creator.tenantId,
//         data.locationId,
//         transaction,
//         {
//           explicitCategoryId: await this.resolveExplicitCategoryId(
//             creator.tenantId,
//             data.locationId,
//             data.categoryId,
//           ),
//           amount: data.initialMainAmount ?? null,
//         },
//       );

//       const created = await cardRepository.createForTenant(
//         creator.tenantId,
//         {
//           customerId: data.customerId,
//           issuedLocationId: data.locationId,
//           rfidUid: data.rfidUid,
//           categoryId: stock.categoryId, // NEW
//           expireDate: data.expireDate ?? this.defaultExpireDate(),
//           mainBalance: String(data.initialMainAmount ?? 0),
//           bonusBalance: String(data.initialBonusAmount ?? 0),
//           status: "active",
//           assignedAt: new Date(),
//           legacyGuid: null,
//         } as any,
//         { transaction },
//       );

//       await this.evaluateVipStatusWithinTransaction(
//         creator.tenantId,
//         data.customerId,
//         data.locationId,
//         data.initialMainAmount ?? 0,
//         transaction,
//       );

//       return { card: created, stock };
//     });

//     return {
//       ...this.toSummary(result.card),
//       // NEW - lets the frontend show "Bronze issued instead of Gold"
//       // when the requested/auto-picked category was out of stock and a
//       // configured fallback covered it instead.
//       categorySubstituted: result.stock.substituted,
//       requestedCategoryId: result.stock.requestedCategoryId,
//     };
//   }

//   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
//     await this.assertLocationAllowed(creator, data.locationId);

//     const tenant = await Tenant.findByPk(creator.tenantId);
//     const tenantMinimum = tenant ? parseFloat(tenant.cardReissueFee) : 50;
//     const feeAmount = data.feeAmount ?? tenantMinimum;

//     if (feeAmount > 0 && feeAmount < tenantMinimum) {
//       throw new BadRequestError(
//         `Reissue fee cannot be less than ₹${tenantMinimum} - waive it entirely (₹0) or charge at least the minimum.`,
//       );
//     }
//     if (feeAmount > 0 && !data.paymentMode && !data.splits) {
//       throw new BadRequestError(
//         "paymentMode or splits is required when a reissue fee is being collected",
//       );
//     }
//     if (data.splits) {
//       const splitTotal = Number(
//         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//       );
//       if (splitTotal !== feeAmount) {
//         throw new BadRequestError(
//           `Split amounts total ${splitTotal}, but ${feeAmount} is the reissue fee - they must match exactly`,
//         );
//       }
//     }

//     const result = await sequelize.transaction(async (transaction) => {
//       const oldCard = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         data.oldCardId,
//         transaction,
//       );
//       if (!oldCard) {
//         throw new NotFoundError("Card not found");
//       }
//       if (oldCard.status === "lost") {
//         throw new BadRequestError("This card has already been reported lost");
//       }
//       if (!oldCard.customerId) {
//         throw new BadRequestError("This card has no customer to reissue for");
//       }

//       const carryOverMain = oldCard.mainBalance;
//       const carryOverBonus = oldCard.bonusBalance;
//       const carryOverTickets = oldCard.ticketBalance;
//       const carryOverTimePlay = oldCard.timePlayBalance;

//       // NEW (Card Categories, final phase) - a reissue hands out a
//       // brand-new physical card too, so it draws from
//       // card_category_stock exactly like a fresh issue does. UNLIKE a
//       // fresh issue, the category itself is never re-resolved from an
//       // amount here - a card's category is fixed once at creation and
//       // a reissue is the SAME card continuing under new plastic, not a
//       // new sale (see cardCategory.service.ts's own comment on this).
//       // So the old card's categoryId is carried over as an explicit
//       // pick; resolveAndReserveStock still walks its fallbackPriority
//       // if that exact category is out of stock. A pre-migration card
//       // with no categoryId at all has nothing to carry over and isn't
//       // forced into one now - newCategoryId just stays null and no
//       // stock is touched, same as releaseStockWithinTransaction's own
//       // null-categoryId no-op.
//       //
//       // CHANGED (multi-branch / Card Categories) - data.categoryId
//       // lets the cashier manually override this after a
//       // CardStockExhaustedError (the old card's category AND every
//       // configured fallback are at 0 stock at THIS branch - stock is
//       // per-location, so a reissue at a different branch than usual,
//       // or simply before that branch has been stocked, hits this
//       // easily). Previously there was no way to pick a different
//       // category here at all - reissue was simply stuck until that
//       // exact category got restocked, even when other categories had
//       // plenty of stock sitting right there.
//       // FIXED (multi-branch Card Categories) - oldCard.categoryId was
//       // assigned at wherever the card was LAST issued, which may not be
//       // THIS branch (data.locationId). Categories are per-location now,
//       // so that id's stock (and its whole fallback chain) may only
//       // exist at the card's old branch - resolving it through the
//       // current branch here, via name match, is what actually lets a
//       // same-named category with real local stock be found instead of
//       // a guaranteed CardStockExhaustedError. See
//       // resolveCrossBranchCategoryId's own comment for the full story.
//       // A cashier's manual override (data.categoryId, from the
//       // shortage picker) is always already correct for THIS branch and
//       // is never passed through this translation. If there's no
//       // same-named equivalent at this branch either, this falls back to
//       // resolveExplicitCategoryId's own single-active-category auto-pick
//       // (the common case for a store that hasn't split into Bronze/
//       // Silver/Gold etc. yet) before finally giving up on tracking a
//       // category at all - same graceful no-op resetCard/releaseStock
//       // already treat a null categoryId as.
//       const pickedCategoryId =
//         data.categoryId ??
//         (await cardCategoryService.resolveCrossBranchCategoryId(
//           creator.tenantId,
//           data.locationId,
//           oldCard.categoryId,
//         )) ??
//         (await this.resolveExplicitCategoryId(
//           creator.tenantId,
//           data.locationId,
//           null,
//         ));
//       let newCardCategoryId: string | null = pickedCategoryId;
//       let categorySubstituted = false;
//       const requestedCategoryId: string | null = pickedCategoryId;
//       if (pickedCategoryId) {
//         const stock = await cardCategoryService.resolveAndReserveStock(
//           creator.tenantId,
//           data.locationId,
//           transaction,
//           { explicitCategoryId: pickedCategoryId },
//         );
//         newCardCategoryId = stock.categoryId;
//         categorySubstituted = stock.substituted;
//       }

//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         oldCard.id,
//         {
//           status: "lost",
//           mainBalance: "0.00",
//           bonusBalance: "0.00",
//           ticketBalance: 0,
//           timePlayBalance: "0.00",
//           assignedAt: null,
//         } as any,
//         { transaction },
//       );

//       const existingAtRfid = await cardRepository.findByRfidForTenant(
//         creator.tenantId,
//         data.newRfidUid,
//       );

//       let newCard: Card;

//       if (existingAtRfid && existingAtRfid.status !== "unassigned") {
//         throw new ConflictError(
//           `RFID "${data.newRfidUid}" is already registered to a card`,
//         );
//       } else if (existingAtRfid) {
//         await cardRepository.updateForTenant(
//           creator.tenantId,
//           existingAtRfid.id,
//           {
//             customerId: oldCard.customerId,
//             issuedLocationId: data.locationId,
//             mainBalance: carryOverMain,
//             bonusBalance: carryOverBonus,
//             ticketBalance: carryOverTickets,
//             timePlayBalance: carryOverTimePlay,
//             expireDate: oldCard.expireDate,
//             categoryId: newCardCategoryId, // NEW
//             status: "active",
//             assignedAt: new Date(),
//             previousCardId: oldCard.id,
//           } as any,
//           { transaction },
//         );
//         newCard = (await cardRepository.findByIdForTenant(
//           creator.tenantId,
//           existingAtRfid.id,
//           { transaction },
//         )) as Card;
//       } else {
//         newCard = await cardRepository.createForTenant(
//           creator.tenantId,
//           {
//             customerId: oldCard.customerId,
//             issuedLocationId: data.locationId,
//             rfidUid: data.newRfidUid,
//             mainBalance: carryOverMain,
//             bonusBalance: carryOverBonus,
//             ticketBalance: carryOverTickets,
//             timePlayBalance: carryOverTimePlay,
//             expireDate: oldCard.expireDate,
//             categoryId: newCardCategoryId, // NEW
//             status: "active",
//             assignedAt: new Date(),
//             previousCardId: oldCard.id,
//             legacyGuid: null,
//           } as any,
//           { transaction },
//         );
//       }

//       let feeTransactionId: string | null = null;
//       let receiptNumber: string | null = null;
//       if (feeAmount > 0) {
//         receiptNumber =
//           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//             creator.tenantId,
//             data.locationId,
//             transaction,
//           );

//         const tx = await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           {
//             cardId: newCard.id,
//             locationId: data.locationId,
//             cashierId: creator.userId,
//             type: "reissue_fee",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: 0,
//             discountPct: "0.00",
//             finalAmount: feeAmount.toFixed(2),
//             paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
//             packageId: null,
//             referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
//             receiptNumber,
//             balanceAfterMain: newCard.mainBalance,
//             balanceAfterBonus: newCard.bonusBalance,
//             balanceAfterTickets: newCard.ticketBalance,
//           },
//           transaction,
//         );
//         feeTransactionId = tx.id;

//         if (data.splits) {
//           await paymentSplitRepository.createManyWithinTransaction(
//             creator.tenantId,
//             tx.id,
//             data.splits,
//             transaction,
//           );
//         }
//       }

//       // NEW - the customer now belongs to the branch that reissued their
//       // card. customers.location_id is the customer's "home branch": it is
//       // what the customer app builds its package list, announcements and
//       // promo slides from, and what the customer list's branch filter and
//       // branch reports group by. It used to stay on the ORIGINAL branch
//       // forever, so a customer reissued at another branch had a card
//       // living at branch B while the app kept showing (and trying to sell)
//       // branch A's packages - and online sales were split across two
//       // branches for one customer. Done inside this same transaction, so
//       // the card swap and the branch move succeed or fail together. Past
//       // transactions keep the branch they were made at - only the
//       // customer's own "home" moves.
//       await Customer.update(
//         { locationId: data.locationId },
//         {
//           where: { id: oldCard.customerId, tenantId: creator.tenantId },
//           transaction,
//         },
//       );

//       await cardReissueRepository.createForTenant(
//         creator.tenantId,
//         {
//           oldCardId: oldCard.id,
//           newCardId: newCard.id,
//           customerId: oldCard.customerId,
//           locationId: data.locationId,
//           reissuedBy: creator.userId,
//           reason: data.reason,
//           remarks: data.remarks ?? null,
//           feeTransactionId,
//           mainBalanceCarried: carryOverMain,
//           bonusBalanceCarried: carryOverBonus,
//           ticketBalanceCarried: carryOverTickets,
//         } as any,
//         { transaction },
//       );

//       return {
//         newCard,
//         receiptNumber,
//         categorySubstituted,
//         requestedCategoryId,
//       };
//     });

//     const enriched = await this.enrichWithCustomerAndLocation(
//       creator.tenantId,
//       result.newCard,
//     );
//     return {
//       ...enriched,
//       receiptNumber: result.receiptNumber,
//       // NEW - same "Bronze issued instead of Gold" banner support as
//       // issueCard/registerCustomerWithCard.
//       categorySubstituted: result.categorySubstituted,
//       requestedCategoryId: result.requestedCategoryId,
//       feeCharged: feeAmount,
//     };
//   }

//   async recharge(
//     creator: CreatorContext,
//     cardId: string,
//     data: RechargeCardDTO,
//   ) {
//     await this.assertLocationAllowed(creator, data.locationId);

//     const referenceId = data.referenceId ?? uuidv4();
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       creator.tenantId,
//       referenceId,
//     );
//     if (alreadyProcessed) {
//       throw new ConflictError(
//         `Transaction "${referenceId}" was already processed - not applying it twice`,
//       );
//     }

//     if (data.packageId) {
//       const pkg = await packageRepository.findByIdForTenant(
//         creator.tenantId,
//         data.packageId,
//       );
//       if (!pkg) {
//         throw new BadRequestError(
//           `Package ${data.packageId} not found for this tenant`,
//         );
//       }
//     }

//     const amountMain = data.amountMain;
//     const amountBonus = data.amountBonus ?? 0;

//     // FIXED (Phase A) - discountPct used to come straight from the
//     // client (data.discountPct), with no server-side check at all.
//     // The only sanctioned discount now comes from a real coupon,
//     // looked up and validated by the server itself, genuinely inside
//     // this transaction (see below) so it's atomic with the sale and
//     // race-free against another sale using the same coupon at the
//     // same moment.

//     const result = await sequelize.transaction(async (transaction) => {
//       const card = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         cardId,
//         transaction,
//       );
//       if (!card) {
//         throw new NotFoundError("Card not found");
//       }
//       if (card.status !== "active") {
//         throw new BadRequestError(`Card is ${card.status}, cannot recharge`);
//       }
//       // Money guard for private branches: a sale can only be rung up from the
//       // customer's own branch (and a private branch only sells to its own
//       // customers). No-op when no branch is private.
//       await assertRechargePairing(
//         creator.tenantId,
//         data.locationId,
//         card.customerId,
//         transaction,
//       );

//       // NEW (Phase A) - server-computed discount. couponCode is
//       // genuinely optional; most recharges have none, and the whole
//       // block is skipped when it's absent (couponId stays null,
//       // discountAmount stays 0 - a plain, undiscounted sale, exactly
//       // as before).
//       let couponId: string | null = null;
//       let discountAmount = 0;
//       if (data.couponCode) {
//         if (!card.customerId) {
//           throw new BadRequestError(
//             "A coupon can only be applied to a card linked to a customer",
//           );
//         }
//         const applied = await couponService.applyCouponWithinTransaction(
//           creator.tenantId,
//           {
//             code: data.couponCode,
//             customerId: card.customerId,
//             amount: amountMain,
//             appliesTo: "recharge",
//             // NEW (branch-scope) - lets the service reject a coupon
//             // that's scoped to a different branch than this sale.
//             locationId: data.locationId,
//           },
//           transaction,
//         );
//         couponId = applied.couponId;
//         discountAmount = applied.discountAmount;
//       }
//       const finalAmount = Number((amountMain - discountAmount).toFixed(2));
//       // Backward-compat only - discountPct itself is no longer the
//       // source of truth (couponId/discountAmount on the row are), but
//       // existing code that still reads discountPct (older reports,
//       // for instance) keeps seeing a sensible equivalent percentage
//       // instead of a silent 0.
//       const discountPct =
//         amountMain > 0
//           ? Number(((discountAmount / amountMain) * 100).toFixed(2))
//           : 0;

//       // FIXED (Phase A) - this check now runs AFTER the discount is
//       // known, against finalAmount (what's actually owed post-
//       // discount) - not before it, against the undiscounted amount.
//       // A coupon + split payment genuinely couldn't both be used
//       // together before this: the split had to add up to the full
//       // amountMain, which was never correct once a discount applied.
//       if (data.splits) {
//         const splitTotal = Number(
//           data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//         );
//         if (splitTotal !== finalAmount) {
//           throw new BadRequestError(
//             `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
//           );
//         }
//       }

//       const newMainBalance = Number(
//         (parseFloat(card.mainBalance) + amountMain).toFixed(2),
//       );
//       const newBonusBalance = Number(
//         (parseFloat(card.bonusBalance) + amountBonus).toFixed(2),
//       );

//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         cardId,
//         {
//           mainBalance: newMainBalance.toFixed(2),
//           bonusBalance: newBonusBalance.toFixed(2),
//           lastPunchAt: new Date(),
//           expireDate: this.defaultExpireDate(),
//         } as any,
//         { transaction },
//       );

//       const receiptNumber =
//         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//           creator.tenantId,
//           data.locationId,
//           transaction,
//         );

//       const tx = await walletTransactionRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           cardId,
//           locationId: data.locationId,
//           cashierId: creator.userId,
//           type: "recharge",
//           amountMain: amountMain.toFixed(2),
//           amountBonus: amountBonus.toFixed(2),
//           amountTickets: 0,
//           discountPct: discountPct.toFixed(2),
//           couponId,
//           discountAmount: couponId ? discountAmount.toFixed(2) : null,
//           finalAmount: finalAmount.toFixed(2),
//           paymentMode: data.splits ? "MIXED" : data.paymentMode!,
//           packageId: data.packageId ?? null,
//           referenceId,
//           receiptNumber,
//           balanceAfterMain: newMainBalance.toFixed(2),
//           balanceAfterBonus: newBonusBalance.toFixed(2),
//           balanceAfterTickets: card.ticketBalance,
//         },
//         transaction,
//       );

//       // NEW (Phase A) - the redemption row, now linked to the exact
//       // sale it belongs to via walletTransactionId - no more guessing
//       // this link later from timestamps.
//       if (couponId) {
//         await couponRedemptionRepository.createForTenant(
//           creator.tenantId,
//           {
//             couponId,
//             customerId: card.customerId!,
//             cardId,
//             referenceId: `coupon-${couponId}-${card.customerId}-${Date.now()}`,
//             walletTransactionId: tx.id,
//           } as any,
//           { transaction },
//         );
//       }

//       if (data.splits) {
//         await paymentSplitRepository.createManyWithinTransaction(
//           creator.tenantId,
//           tx.id,
//           data.splits,
//           transaction,
//         );
//       }

//       if (card.customerId) {
//         await this.evaluateVipStatusWithinTransaction(
//           creator.tenantId,
//           card.customerId,
//           data.locationId,
//           amountMain,
//           transaction,
//         );
//       }

//       return { card, tx, receiptNumber };
//     });

//     return {
//       transactionId: result.tx.id,
//       finalAmount: result.tx.finalAmount,
//       newMainBalance: result.tx.balanceAfterMain,
//       newBonusBalance: result.tx.balanceAfterBonus,
//       receiptNumber: result.receiptNumber,
//     };
//   }

//   // FIXED - the actual bug. A seenCardIds guard now stops the walk
//   // the instant it would revisit a card already in the chain. The
//   // old 20-hop cap only limited how FAR a cycle could run before
//   // giving up - it didn't stop a cycle from happening, so a card
//   // whose previousCardId chain looped back on itself (or any data
//   // state where the same card got visited twice) had its
//   // transactions fetched and flattened into the results more than
//   // once. That's what produced many different transaction ids each
//   // appearing duplicated in Wallet Activity. A final dedupe by
//   // transaction id is also added as a defensive backstop, so the
//   // frontend can never receive the same transaction row twice
//   // regardless of what produced a duplicate.
//   // async getTransactionHistory(tenantId: string, cardId: string) {
//   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
//   //   const seenCardIds = new Set<string>();
//   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
//   //   if (!current) {
//   //     throw new NotFoundError("Card not found");
//   //   }

//   //   let hops = 0;
//   //   while (current && hops < 20) {
//   //     if (seenCardIds.has(current.id)) break;
//   //     seenCardIds.add(current.id);
//   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
//   //     if (!current.previousCardId) break;
//   //     current = await cardRepository.findByIdForTenant(
//   //       tenantId,
//   //       current.previousCardId,
//   //     );
//   //     hops++;
//   //   }

//   //   const txsPerCard = await Promise.all(
//   //     chain.map(async ({ cardId: id, assignedAt }) => {
//   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
//   //         tenantId,
//   //         id,
//   //       );
//   //       return assignedAt
//   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
//   //         : cardTxs;
//   //     }),
//   //   );
//   //   const txs = txsPerCard.flat();

//   //   const seenTxIds = new Set<string>();
//   //   const dedupedTxs = txs.filter((t) => {
//   //     if (seenTxIds.has(t.id)) return false;
//   //     seenTxIds.add(t.id);
//   //     return true;
//   //   });

//   //   const results = await Promise.all(
//   //     dedupedTxs.map(async (t) => {
//   //       const splits =
//   //         t.paymentMode === "MIXED"
//   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
//   //           : [];
//   //       return {
//   //         ...(t.toJSON ? t.toJSON() : t),
//   //         splits: splits.map((s) => ({
//   //           paymentMode: s.paymentMode,
//   //           amount: s.amount,
//   //         })),
//   //       };
//   //     }),
//   //   );

//   //   results.sort(
//   //     (a: any, b: any) =>
//   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//   //   );

//   //   return results;
//   // }
//   // FIXED - this used to return the ENTIRE unpaginated transaction
//   // chain every single time (across every reissued card too), which
//   // is exactly why the customer detail page kept growing forever for
//   // an active account. Now: optional type-filtering (so "Wallet" vs
//   // "Activity" can be two genuinely separate, correctly-paginated
//   // views) and real pagination, plus device name/machine number
//   // attached to each row so a play shows WHICH machine it happened
//   // on instead of a generic "Play / Deduction".
//   // async getTransactionHistory(
//   //   tenantId: string,
//   //   cardId: string,
//   //   filters: { types?: string[]; page?: number; pageSize?: number } = {},
//   // ) {
//   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
//   //   const seenCardIds = new Set<string>();
//   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
//   //   if (!current) {
//   //     throw new NotFoundError("Card not found");
//   //   }

//   //   let hops = 0;
//   //   while (current && hops < 20) {
//   //     if (seenCardIds.has(current.id)) break;
//   //     seenCardIds.add(current.id);
//   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
//   //     if (!current.previousCardId) break;
//   //     current = await cardRepository.findByIdForTenant(
//   //       tenantId,
//   //       current.previousCardId,
//   //     );
//   //     hops++;
//   //   }

//   //   const txsPerCard = await Promise.all(
//   //     chain.map(async ({ cardId: id, assignedAt }) => {
//   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
//   //         tenantId,
//   //         id,
//   //       );
//   //       return assignedAt
//   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
//   //         : cardTxs;
//   //     }),
//   //   );
//   //   const txs = txsPerCard.flat();

//   //   const seenTxIds = new Set<string>();
//   //   let dedupedTxs = txs.filter((t) => {
//   //     if (seenTxIds.has(t.id)) return false;
//   //     seenTxIds.add(t.id);
//   //     return true;
//   //   });

//   //   // NEW - "Wallet" tab vs "Activity" tab filtering, applied before
//   //   // pagination so each tab's page count is correct for what it's
//   //   // actually showing.
//   //   if (filters.types && filters.types.length > 0) {
//   //     dedupedTxs = dedupedTxs.filter((t) => filters.types!.includes(t.type));
//   //   }

//   //   dedupedTxs.sort(
//   //     (a, b) =>
//   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//   //   );

//   //   const total = dedupedTxs.length;
//   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
//   //   const pageSize =
//   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
//   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));
//   //   const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

//   //   // NEW - one batch lookup for every device referenced on this
//   //   // page, instead of a query per row.
//   //   const deviceIds = [
//   //     ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
//   //   ] as string[];
//   //   const devices =
//   //     deviceIds.length > 0
//   //       ? await Device.findAll({
//   //           where: { id: { [Op.in]: deviceIds }, tenantId },
//   //           attributes: ["id", "name", "machineNo"],
//   //         })
//   //       : [];
//   //   const deviceById = new Map(devices.map((d) => [d.id, d]));

//   //   const results = await Promise.all(
//   //     pageTxs.map(async (t) => {
//   //       const splits =
//   //         t.paymentMode === "MIXED"
//   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
//   //           : [];
//   //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
//   //       return {
//   //         ...(t.toJSON ? t.toJSON() : t),
//   //         splits: splits.map((s) => ({
//   //           paymentMode: s.paymentMode,
//   //           amount: s.amount,
//   //         })),
//   //         deviceName: device?.name ?? null, // NEW
//   //         machineNo: device?.machineNo ?? null, // NEW
//   //       };
//   //     }),
//   //   );

//   //   return {
//   //     transactions: results,
//   //     pagination: { total, page, pageSize, totalPages },
//   //   };
//   // }
//   // Pagination + type-filtering + device name/machine number per row.
//   // Previously returned the ENTIRE unpaginated chain every time -
//   // that's why the customer detail page kept growing forever for an
//   // active account.
//   // async getTransactionHistory(
//   //   tenantId: string,
//   //   cardId: string,
//   //   filters: { types?: string[]; page?: number; pageSize?: number } = {},
//   // ) {
//   //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
//   //   const seenCardIds = new Set<string>();
//   //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
//   //   if (!current) {
//   //     throw new NotFoundError("Card not found");
//   //   }

//   //   let hops = 0;
//   //   while (current && hops < 20) {
//   //     if (seenCardIds.has(current.id)) break;
//   //     seenCardIds.add(current.id);
//   //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
//   //     if (!current.previousCardId) break;
//   //     current = await cardRepository.findByIdForTenant(
//   //       tenantId,
//   //       current.previousCardId,
//   //     );
//   //     hops++;
//   //   }

//   //   const txsPerCard = await Promise.all(
//   //     chain.map(async ({ cardId: id, assignedAt }) => {
//   //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
//   //         tenantId,
//   //         id,
//   //       );
//   //       return assignedAt
//   //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
//   //         : cardTxs;
//   //     }),
//   //   );
//   //   const txs = txsPerCard.flat();

//   //   const seenTxIds = new Set<string>();
//   //   let dedupedTxs = txs.filter((t) => {
//   //     if (seenTxIds.has(t.id)) return false;
//   //     seenTxIds.add(t.id);
//   //     return true;
//   //   });

//   //   // Wallet-tab vs Activity-tab filtering, applied BEFORE pagination
//   //   // so each tab's page count is correct for what it's showing.
//   //   if (filters.types && filters.types.length > 0) {
//   //     dedupedTxs = dedupedTxs.filter((t) => filters.types!.includes(t.type));
//   //   }

//   //   dedupedTxs.sort(
//   //     (a, b) =>
//   //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//   //   );

//   //   const total = dedupedTxs.length;
//   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
//   //   const pageSize =
//   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
//   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));
//   //   const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

//   //   // One batch device lookup for the whole page, not a query per row.
//   //   const deviceIds = [
//   //     ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
//   //   ] as string[];
//   //   const devices =
//   //     deviceIds.length > 0
//   //       ? await Device.findAll({
//   //           where: { id: { [Op.in]: deviceIds }, tenantId },
//   //           attributes: ["id", "name", "machineNo"],
//   //         })
//   //       : [];
//   //   const deviceById = new Map(devices.map((d) => [d.id, d]));

//   //   const results = await Promise.all(
//   //     pageTxs.map(async (t) => {
//   //       const splits =
//   //         t.paymentMode === "MIXED"
//   //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
//   //           : [];
//   //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
//   //       return {
//   //         ...(t.toJSON ? t.toJSON() : t),
//   //         splits: splits.map((s) => ({
//   //           paymentMode: s.paymentMode,
//   //           amount: s.amount,
//   //         })),
//   //         deviceName: device?.name ?? null,
//   //         machineNo: device?.machineNo ?? null,
//   //       };
//   //     }),
//   //   );

//   //   return {
//   //     transactions: results,
//   //     pagination: { total, page, pageSize, totalPages },
//   //   };
//   // }
//   async getTransactionHistory(
//     tenantId: string,
//     cardId: string,
//     filters: {
//       kind?: "wallet" | "activity";
//       page?: number;
//       pageSize?: number;
//     } = {},
//   ) {
//     const chain: { cardId: string; assignedAt: Date | null }[] = [];
//     const seenCardIds = new Set<string>();
//     let current = await cardRepository.findByIdForTenant(tenantId, cardId);
//     if (!current) {
//       throw new NotFoundError("Card not found");
//     }

//     let hops = 0;
//     while (current && hops < 20) {
//       if (seenCardIds.has(current.id)) break;
//       seenCardIds.add(current.id);
//       chain.push({ cardId: current.id, assignedAt: current.assignedAt });
//       if (!current.previousCardId) break;
//       current = await cardRepository.findByIdForTenant(
//         tenantId,
//         current.previousCardId,
//       );
//       hops++;
//     }

//     // FIXED - history is now filtered, counted and paged in the database
//     // (see findHistoryPageForTenant). It used to load only the newest 50
//     // rows per card, so on a busy card the older recharge disappeared
//     // from the Wallet tab and the totals topped out at 50.
//     const WALLET_TYPES = new Set([
//       "recharge",
//       "refund",
//       "reissue_fee",
//       "migration_credit",
//       "merge_credit", // NEW - card-merge balance credit, same bucket as migration_credit
//       "adjustment",
//       "balance_refund", // NEW - card balance refund
//       "conversion", // NEW - ticket / bonus / main conversion
//     ]);

//     const classify = (t: any): "wallet" | "activity" => {
//       if (t.type === "reversal") {
//         const ticketDelta = Number(t.amountTickets || 0);
//         if (ticketDelta !== 0) return "activity";
//         const moneyDelta =
//           Number(t.amountMain || 0) + Number(t.amountBonus || 0);
//         return moneyDelta > 0 ? "activity" : "wallet";
//       }
//       return WALLET_TYPES.has(t.type) ? "wallet" : "activity";
//     };

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
//     const { rows: pageTxs, count: total } =
//       await walletTransactionRepository.findHistoryPageForTenant(
//         tenantId,
//         chain,
//         filters.kind,
//         page,
//         pageSize,
//       );
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));

//     const deviceIds = [
//       ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices =
//       deviceIds.length > 0
//         ? await Device.findAll({
//             where: { id: { [Op.in]: deviceIds }, tenantId },
//             attributes: ["id", "name", "machineNo"],
//           })
//         : [];
//     const deviceById = new Map(devices.map((d) => [d.id, d]));

//     const results = await Promise.all(
//       pageTxs.map(async (t) => {
//         const splits =
//           t.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
//             : [];
//         const device = t.deviceId ? deviceById.get(t.deviceId) : null;
//         return {
//           ...(t.toJSON ? t.toJSON() : t),
//           splits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           deviceName: device?.name ?? null,
//           machineNo: device?.machineNo ?? null,
//           kind: classify(t), // NEW - so the frontend can badge a reversal correctly without re-deriving the logic
//         };
//       }),
//     );

//     return {
//       transactions: results,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
//   // REMOVED (Card Categories, final phase) - the old
//   // reserveCardStockWithinTransaction() private method used to live
//   // here. It drew from the OLD single generic pool
//   // (inventory_items.is_card_stock) every card creation used to use,
//   // regardless of card type. As of this phase, card creation/reissue
//   // no longer calls it at all - see resolveExplicitCategoryId +
//   // cardCategoryService.resolveAndReserveStock below, used instead at
//   // every call site this used to guard (registerCustomerWithCard x2,
//   // migrateLegacyCustomer x2) plus two it never covered (issueCard,
//   // reissueCard).
//   //
//   // It was first left in place (commented as "kept for rollback"), but
//   // with nothing calling it anymore, TypeScript's noUnusedLocals
//   // correctly flags an unused private method as a compile error
//   // (TS6133) - which is exactly what crashed the server on start. So
//   // it's now actually deleted, along with the now-unused
//   // InventoryMovement import (it was only ever used inside this one
//   // method). The is_card_stock COLUMN itself is still untouched in the
//   // database (nothing drops it) - only this dead code path is gone.
//   // getCardStockStatus() below still reads that same column directly
//   // via InventoryItem (kept, still imported, still used there) for any
//   // old dashboard that points at it.

//   // NEW (Card Categories, final phase) - decides what explicitCategoryId
//   // to hand cardCategoryService.resolveAndReserveStock at every card-
//   // creation site in this file. An explicit pick (the cashier's manual
//   // dropdown, or the shortage fallback picker) always wins. Failing
//   // that, a single-card-type store - just the auto-created "Standard"
//   // category, no Bronze/Silver/Gold split, no recharge range configured
//   // on it - must see ZERO extra steps, so when exactly one active
//   // category exists at this branch it's picked automatically. Anything
//   // else (0, or 2+ categories with no single obvious pick) falls
//   // through as null, and resolveAndReserveStock's own Package ->
//   // amount-range resolution takes over - if THAT genuinely can't
//   // determine one either, it throws and the cashier has to pick
//   // manually. That's the one case this helper deliberately does not
//   // paper over.
//   private async resolveExplicitCategoryId(
//     tenantId: string,
//     locationId: string,
//     explicitCategoryId?: string | null,
//   ): Promise<string | null> {
//     if (explicitCategoryId) return explicitCategoryId;
//     const available = await cardCategoryService.listAvailableForLocation(
//       tenantId,
//       locationId,
//     );
//     return available.length === 1 ? available[0].categoryId : null;
//   }

//   private async evaluateVipStatusWithinTransaction(
//     tenantId: string,
//     customerId: string,
//     locationId: string,
//     transactionAmount: number,
//     transaction: Transaction,
//   ) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//       transaction,
//     });
//     const threshold = Number(location?.vipThreshold ?? 10000);
//     const shouldBeVip = transactionAmount >= threshold;

//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId },
//       transaction,
//       // NEW - lock the row: a superadmin VIP change made at the same moment
//       // must not be overwritten by this automatic update.
//       lock: transaction.LOCK.UPDATE,
//     });
//     // NEW - a superadmin override ('on' / 'off') is never touched by the automatic rule.
//     if (
//       !customer ||
//       (customer.vipMode ?? "auto") !== "auto" ||
//       customer.isVip === shouldBeVip
//     )
//       return;

//     await customer.update({ isVip: shouldBeVip }, { transaction });
//   }

//   async registerCustomerWithCard(
//     creator: CreatorContext,
//     data: RegisterCustomerWithCardDTO,
//   ) {
//     await this.assertLocationAllowed(creator, data.locationId);

//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     const initialMain = data.initialMainAmount ?? 0;
//     const initialBonus = data.initialBonusAmount ?? 0;
//     const hasInitialBalance = initialMain > 0 || initialBonus > 0;

//     if (hasInitialBalance && !data.paymentMode && !data.splits) {
//       throw new BadRequestError(
//         "paymentMode or splits is required when issuing a card with an initial balance",
//       );
//     }
//     // FIXED (Phase A) - the splits-vs-amount check used to run here,
//     // before the coupon (if any) is even looked up, comparing against
//     // the UNDISCOUNTED initialMain. Moved into each transaction branch
//     // below, after the discount is computed, comparing against the
//     // actual finalAmount owed - the same fix applied to recharge().

//     const existingCard = await cardRepository.findByRfidForTenant(
//       creator.tenantId,
//       data.rfidUid,
//     );

//     const referenceId = uuidv4();

//     if (existingCard) {
//       if (existingCard.status !== "unassigned" || existingCard.customerId) {
//         throw new ConflictError(
//           `RFID "${data.rfidUid}" is already registered to a card`,
//         );
//       }

//       const result = await sequelize.transaction(
//         async (transaction: Transaction) => {
//           // NEW (Card Categories, final phase) - replaces the old
//           // generic reserveCardStockWithinTransaction pool. This
//           // existingCard was already assigned a category the last time
//           // it was issued (or is a fresh "Standard" row if it's never
//           // been through this phase's migration) - that known category
//           // is carried over as the explicit pick rather than being
//           // re-resolved from today's amount, UNLESS the cashier (or a
//           // shortage picker) explicitly overrides it via data.categoryId.
//           // Only when the card has no categoryId at all does this fall
//           // back to the normal resolution chain.
//           //
//           // FIXED (multi-branch Card Categories) - "carried over as-is"
//           // used to mean literally the old categoryId, which may belong
//           // to a DIFFERENT branch than data.locationId (this card could
//           // have last been issued/returned at another branch entirely).
//           // resolveCrossBranchCategoryId translates it to the
//           // same-named category at THIS branch when one exists, instead
//           // of handing resolveAndReserveStock a foreign id that's
//           // guaranteed to have no stock here - see that method's own
//           // comment for the full "40 VIP, 6 Standard, still says out of
//           // stock" story this was causing.
//           const stock = await cardCategoryService.resolveAndReserveStock(
//             creator.tenantId,
//             data.locationId,
//             transaction,
//             {
//               explicitCategoryId:
//                 data.categoryId ??
//                 (await cardCategoryService.resolveCrossBranchCategoryId(
//                   creator.tenantId,
//                   data.locationId,
//                   existingCard.categoryId,
//                 )) ??
//                 (await this.resolveExplicitCategoryId(
//                   creator.tenantId,
//                   data.locationId,
//                   null,
//                 )),
//               packageId: data.packageId ?? null,
//               amount: initialMain,
//             },
//           );

//           const customer = await customerRepository.createForTenant(
//             creator.tenantId,
//             {
//               locationId: data.locationId,
//               name: data.name,
//               phone: data.phone,
//               email: data.email ?? null,
//               dob: data.dob ?? null,
//               createdBy: creator.userId,
//               legacyGuid: null,
//             } as any,
//             { transaction },
//           );

//           await cardRepository.updateForTenant(
//             creator.tenantId,
//             existingCard.id,
//             {
//               customerId: customer.id,
//               issuedLocationId: data.locationId,
//               mainBalance: initialMain.toFixed(2),
//               bonusBalance: initialBonus.toFixed(2),
//               // FIXED - a recycled / decommissioned card must start as a
//               // truly blank card. Money was already overwritten here, but
//               // e-tickets and time-play minutes were left as they were, so
//               // a new customer silently got the previous owner's tickets.
//               ticketBalance: 0,
//               timePlayBalance: "0.00",
//               expireDate: data.expireDate ?? this.defaultExpireDate(),
//               categoryId: stock.categoryId, // NEW
//               status: "active",
//               assignedAt: new Date(),
//             } as any,
//             { transaction },
//           );

//           await this.evaluateVipStatusWithinTransaction(
//             creator.tenantId,
//             customer.id,
//             data.locationId,
//             initialMain,
//             transaction,
//           );

//           // NEW (Phase A) - server-computed discount, genuinely
//           // locked and validated inside this same transaction. See
//           // recharge() for the full reasoning - identical pattern.
//           let couponId: string | null = null;
//           let discountAmount = 0;
//           if (data.couponCode && hasInitialBalance) {
//             const applied = await couponService.applyCouponWithinTransaction(
//               creator.tenantId,
//               {
//                 code: data.couponCode,
//                 customerId: customer.id,
//                 amount: initialMain,
//                 appliesTo: "recharge",
//                 // NEW (branch-scope) - same reasoning as recharge() above.
//                 locationId: data.locationId,
//               },
//               transaction,
//             );
//             couponId = applied.couponId;
//             discountAmount = applied.discountAmount;
//           }
//           const finalAmount = Number((initialMain - discountAmount).toFixed(2));
//           const discountPct =
//             initialMain > 0
//               ? Number(((discountAmount / initialMain) * 100).toFixed(2))
//               : 0;

//           if (data.splits) {
//             const splitTotal = Number(
//               data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//             );
//             if (splitTotal !== finalAmount) {
//               throw new BadRequestError(
//                 `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
//               );
//             }
//           }

//           let receiptNumber: string | null = null;
//           if (hasInitialBalance) {
//             receiptNumber =
//               await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//                 creator.tenantId,
//                 data.locationId,
//                 transaction,
//               );

//             const tx =
//               await walletTransactionRepository.createWithinTransaction(
//                 creator.tenantId,
//                 {
//                   cardId: existingCard.id,
//                   locationId: data.locationId,
//                   cashierId: creator.userId,
//                   type: "recharge",
//                   amountMain: initialMain.toFixed(2),
//                   amountBonus: initialBonus.toFixed(2),
//                   amountTickets: 0,
//                   discountPct: discountPct.toFixed(2),
//                   couponId,
//                   discountAmount: couponId ? discountAmount.toFixed(2) : null,
//                   finalAmount: finalAmount.toFixed(2),
//                   paymentMode: data.splits ? "MIXED" : data.paymentMode!,
//                   packageId: null,
//                   referenceId,
//                   receiptNumber,
//                   balanceAfterMain: initialMain.toFixed(2),
//                   balanceAfterBonus: initialBonus.toFixed(2),
//                   balanceAfterTickets: 0,
//                 },
//                 transaction,
//               );
//             // NEW (Phase A)
//             if (couponId) {
//               await couponRedemptionRepository.createForTenant(
//                 creator.tenantId,
//                 {
//                   couponId,
//                   customerId: customer.id,
//                   cardId: existingCard.id,
//                   referenceId: `coupon-${couponId}-${customer.id}-${Date.now()}`,
//                   walletTransactionId: tx.id,
//                 } as any,
//                 { transaction },
//               );
//             }
//             if (data.splits) {
//               await paymentSplitRepository.createManyWithinTransaction(
//                 creator.tenantId,
//                 tx.id,
//                 data.splits,
//                 transaction,
//               );
//             }
//           }

//           return { customer, receiptNumber, stock };
//         },
//       );

//       const refreshedCard = await cardRepository.findByIdForTenant(
//         creator.tenantId,
//         existingCard.id,
//       );
//       return {
//         customer: {
//           id: result.customer.id,
//           name: result.customer.name,
//           phone: result.customer.phone,
//         },
//         card: this.toSummary(refreshedCard!),
//         receiptNumber: result.receiptNumber,
//         // NEW - same "Bronze issued instead of Gold" banner support as
//         // issueCard/reissueCard.
//         categorySubstituted: result.stock.substituted,
//         requestedCategoryId: result.stock.requestedCategoryId,
//       };
//     }

//     const rfidTaken = await cardRepository.isRfidTaken(
//       creator.tenantId,
//       data.rfidUid,
//     );
//     if (rfidTaken) {
//       throw new ConflictError(
//         `RFID "${data.rfidUid}" is already registered to a card`,
//       );
//     }

//     const result = await sequelize.transaction(
//       async (transaction: Transaction) => {
//         // NEW (Card Categories, final phase) - a brand-new card, so
//         // the full resolution chain applies: explicit pick ->
//         // single-active-category auto-pick -> Package.defaultCategoryId
//         // -> amount-range match -> manual pick required.
//         const stock = await cardCategoryService.resolveAndReserveStock(
//           creator.tenantId,
//           data.locationId,
//           transaction,
//           {
//             explicitCategoryId: await this.resolveExplicitCategoryId(
//               creator.tenantId,
//               data.locationId,
//               data.categoryId,
//             ),
//             packageId: data.packageId ?? null,
//             amount: initialMain,
//           },
//         );

//         const customer = await customerRepository.createForTenant(
//           creator.tenantId,
//           {
//             locationId: data.locationId,
//             name: data.name,
//             phone: data.phone,
//             email: data.email ?? null,
//             dob: data.dob ?? null,
//             createdBy: creator.userId,
//             legacyGuid: null,
//           } as any,
//           { transaction },
//         );

//         const card = await cardRepository.createForTenant(
//           creator.tenantId,
//           {
//             customerId: customer.id,
//             issuedLocationId: data.locationId,
//             rfidUid: data.rfidUid,
//             categoryId: stock.categoryId, // NEW
//             expireDate: data.expireDate ?? this.defaultExpireDate(),
//             mainBalance: initialMain.toFixed(2),
//             bonusBalance: initialBonus.toFixed(2),
//             status: "active",
//             assignedAt: new Date(),
//             legacyGuid: null,
//           } as any,
//           { transaction },
//         );

//         await this.evaluateVipStatusWithinTransaction(
//           creator.tenantId,
//           customer.id,
//           data.locationId,
//           initialMain,
//           transaction,
//         );

//         // NEW (Phase A) - same pattern as the branch above.
//         let couponId: string | null = null;
//         let discountAmount = 0;
//         if (data.couponCode && hasInitialBalance) {
//           const applied = await couponService.applyCouponWithinTransaction(
//             creator.tenantId,
//             {
//               code: data.couponCode,
//               customerId: customer.id,
//               amount: initialMain,
//               appliesTo: "recharge",
//               // NEW (branch-scope) - same reasoning as recharge() above.
//               locationId: data.locationId,
//             },
//             transaction,
//           );
//           couponId = applied.couponId;
//           discountAmount = applied.discountAmount;
//         }
//         const finalAmount = Number((initialMain - discountAmount).toFixed(2));
//         const discountPct =
//           initialMain > 0
//             ? Number(((discountAmount / initialMain) * 100).toFixed(2))
//             : 0;

//         if (data.splits) {
//           const splitTotal = Number(
//             data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//           );
//           if (splitTotal !== finalAmount) {
//             throw new BadRequestError(
//               `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
//             );
//           }
//         }

//         let receiptNumber: string | null = null;
//         if (hasInitialBalance) {
//           receiptNumber =
//             await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//               creator.tenantId,
//               data.locationId,
//               transaction,
//             );

//           const tx = await walletTransactionRepository.createWithinTransaction(
//             creator.tenantId,
//             {
//               cardId: card.id,
//               locationId: data.locationId,
//               cashierId: creator.userId,
//               type: "recharge",
//               amountMain: initialMain.toFixed(2),
//               amountBonus: initialBonus.toFixed(2),
//               amountTickets: 0,
//               discountPct: discountPct.toFixed(2),
//               couponId,
//               discountAmount: couponId ? discountAmount.toFixed(2) : null,
//               finalAmount: finalAmount.toFixed(2),
//               paymentMode: data.splits ? "MIXED" : data.paymentMode!,
//               packageId: null,
//               referenceId,
//               receiptNumber,
//               balanceAfterMain: initialMain.toFixed(2),
//               balanceAfterBonus: initialBonus.toFixed(2),
//               balanceAfterTickets: 0,
//             },
//             transaction,
//           );
//           // NEW (Phase A)
//           if (couponId) {
//             await couponRedemptionRepository.createForTenant(
//               creator.tenantId,
//               {
//                 couponId,
//                 customerId: customer.id,
//                 cardId: card.id,
//                 referenceId: `coupon-${couponId}-${customer.id}-${Date.now()}`,
//                 walletTransactionId: tx.id,
//               } as any,
//               { transaction },
//             );
//           }
//           if (data.splits) {
//             await paymentSplitRepository.createManyWithinTransaction(
//               creator.tenantId,
//               tx.id,
//               data.splits,
//               transaction,
//             );
//           }
//         }

//         return { customer, card, receiptNumber, stock };
//       },
//     );

//     return {
//       customer: {
//         id: result.customer.id,
//         name: result.customer.name,
//         phone: result.customer.phone,
//       },
//       card: this.toSummary(result.card),
//       receiptNumber: result.receiptNumber,
//       // NEW - same "Bronze issued instead of Gold" banner support as
//       // issueCard/reissueCard.
//       categorySubstituted: result.stock.substituted,
//       requestedCategoryId: result.stock.requestedCategoryId,
//     };
//   }

//   // NEW - onboards a customer from the OLD, separate software system
//   // that isn't integrated with this one at all. The cashier reads
//   // that customer's balance/bonus/tickets off the old system's own
//   // screen and types them in here manually - there is no data import,
//   // no shared database, no API between the two systems. This method
//   // exists specifically so that manual entry produces a real,
//   // auditable wallet transaction (type: "migration_credit") instead
//   // of a raw balance edit with no trail.
//   //
//   // Deliberately mirrors registerCustomerWithCard()'s two branches
//   // (brand-new RFID vs. reusing a previously-reset card) and its
//   // card-stock reservation - a migrated customer still needs a real
//   // physical card handed to them today, so the same stock check
//   // applies. The one thing this method does NOT do is validate any
//   // payment - there's no paymentMode, no splits, because no money is
//   // being collected. The whole point of migration_credit as its own
//   // type is that it must never be counted as revenue anywhere
//   // getRevenue() or the reports sum "recharge" transactions.
//   // Public entry. With legacy_migration mode "off" (default) this behaves
//   // exactly as before. Otherwise the secure gate verifies the signed code,
//   // OTP and approvals, and supplies the amounts.
//   async migrateLegacyCustomer(
//     creator: CreatorContext,
//     data: MigrateLegacyCustomerDTO,
//   ) {
//     const gate = await legacyMigrationService.gate(creator, data);

//     if (gate.kind === "replay") {
//       // Same request sent twice (double click / retry): return the original.
//       const card = await cardRepository.findByIdForTenant(
//         creator.tenantId,
//         gate.cardId,
//       );
//       const customer = await customerRepository.findByIdForTenant(
//         creator.tenantId,
//         gate.customerId,
//       );
//       if (card && customer) {
//         return {
//           customer: {
//             id: customer.id,
//             name: customer.name,
//             phone: customer.phone,
//           },
//           card: this.toSummary(card),
//           receiptNumber: null,
//           migrated: true,
//           replayed: true,
//           categorySubstituted: false,
//           requestedCategoryId: null,
//         };
//       }
//       throw new ConflictError("This old card was already migrated.");
//     }

//     const prepared = gate.kind === "prepared" ? gate.prepared : null;
//     const result = await this.executeLegacyMigration(creator, data, prepared);
//     if (prepared) {
//       await prepared.afterCommit({
//         customerId: result.customer.id,
//         cardId: result.card.id,
//         locationId: data.locationId,
//       });
//     }
//     return result;
//   }

//   // Customer already migrated once and later finds another old card.
//   // Adds the signed balance to their CURRENT card (same rules as the first
//   // migration, plus a phone check against the number on file).
//   async migrateAdditionalLegacy(
//     creator: CreatorContext,
//     cardId: string,
//     dto: LegacyAdditionalDTO,
//   ) {
//     const cardInfo = await cardRepository.findByIdForTenant(
//       creator.tenantId,
//       cardId,
//     );
//     if (!cardInfo || !cardInfo.customerId) {
//       throw new NotFoundError("Card not found or not linked to a customer");
//     }
//     const customer = await customerRepository.findByIdForTenant(
//       creator.tenantId,
//       cardInfo.customerId,
//     );
//     if (!customer) throw new NotFoundError("Customer not found");

//     const prepared = await legacyMigrationService.prepareAdditional(
//       creator,
//       {
//         id: cardInfo.id,
//         customerId: cardInfo.customerId,
//         issuedLocationId: cardInfo.issuedLocationId ?? null,
//       },
//       customer.phone,
//       dto,
//     );
//     const locationId = prepared.locationId;
//     const referenceId = uuidv4();

//     const out = await sequelize.transaction(
//       async (transaction: Transaction) => {
//         const card = await cardRepository.findByIdForUpdate(
//           creator.tenantId,
//           cardId,
//           transaction,
//         );
//         if (!card || card.status !== "active") {
//           throw new BadRequestError("This card is not active");
//         }
//         const newMain = parseFloat(card.mainBalance) + prepared.main;
//         const newBonus = parseFloat(card.bonusBalance) + prepared.bonus;
//         const newTickets = card.ticketBalance + prepared.tickets;

//         await cardRepository.updateForTenant(
//           creator.tenantId,
//           card.id,
//           {
//             mainBalance: newMain.toFixed(2),
//             bonusBalance: newBonus.toFixed(2),
//             ticketBalance: newTickets,
//           } as any,
//           { transaction },
//         );

//         const receiptNumber =
//           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//             creator.tenantId,
//             locationId,
//             transaction,
//           );

//         const walletTx =
//           await walletTransactionRepository.createWithinTransaction(
//             creator.tenantId,
//             {
//               cardId: card.id,
//               locationId,
//               cashierId: creator.userId,
//               type: "migration_credit" as const,
//               amountMain: prepared.main.toFixed(2),
//               amountBonus: prepared.bonus.toFixed(2),
//               amountTickets: prepared.tickets,
//               discountPct: "0.00",
//               finalAmount: "0.00",
//               paymentMode: null,
//               packageId: null,
//               referenceId,
//               receiptNumber,
//               balanceAfterMain: newMain.toFixed(2),
//               balanceAfterBonus: newBonus.toFixed(2),
//               balanceAfterTickets: newTickets,
//             },
//             transaction,
//           );

//         await this.evaluateVipStatusWithinTransaction(
//           creator.tenantId,
//           customer.id,
//           locationId,
//           newMain,
//           transaction,
//         );

//         await prepared.persist(transaction, {
//           customerId: customer.id,
//           cardId: card.id,
//           walletTransactionId: walletTx.id,
//         });
//         return { receiptNumber, newMain, newBonus, newTickets };
//       },
//     );

//     await prepared.afterCommit({
//       customerId: customer.id,
//       cardId,
//       locationId,
//     });
//     return {
//       added: {
//         main: prepared.main,
//         bonus: prepared.bonus,
//         tickets: prepared.tickets,
//       },
//       newBalance: {
//         main: out.newMain,
//         bonus: out.newBonus,
//         tickets: out.newTickets,
//       },
//       receiptNumber: out.receiptNumber,
//     };
//   }

//   // Store Manager / super admin only: customer has no old card AND no record.
//   async migrateLegacyManual(creator: CreatorContext, dto: LegacyManualDTO) {
//     const prepared = await legacyMigrationService.prepareManual(creator, dto);
//     const result = await this.executeLegacyMigration(
//       creator,
//       {
//         name: dto.name,
//         phone: dto.phone,
//         email: dto.email,
//         dob: dto.dob,
//         locationId: dto.locationId,
//         rfidUid: dto.rfidUid,
//         categoryId: dto.categoryId,
//       } as MigrateLegacyCustomerDTO,
//       prepared,
//     );
//     await prepared.afterCommit({
//       customerId: result.customer.id,
//       cardId: result.card.id,
//       locationId: dto.locationId,
//     });
//     return result;
//   }

//   private async executeLegacyMigration(
//     creator: CreatorContext,
//     data: MigrateLegacyCustomerDTO,
//     prepared: PreparedMigration | null,
//   ) {
//     await this.assertLocationAllowed(creator, data.locationId);

//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     // When the secure migration check is ON, the amounts come from the
//     // SIGNED code (prepared), never from the request body.
//     const mainBalance = prepared
//       ? prepared.main
//       : (data.legacyMainBalance ?? 0);
//     const bonusBalance = prepared
//       ? prepared.bonus
//       : (data.legacyBonusBalance ?? 0);
//     const ticketBalance = prepared
//       ? prepared.tickets
//       : (data.legacyTicketBalance ?? 0);
//     const legacyKey = prepared
//       ? prepared.primaryKey
//       : (data.legacyReference ?? null);

//     const existingCard = await cardRepository.findByRfidForTenant(
//       creator.tenantId,
//       data.rfidUid,
//     );

//     const referenceId = uuidv4();

//     // Shared by both branches below - the actual migration audit
//     // trail. amountMain/amountBonus carry the migrated cash-value
//     // balance; amountTickets carries the migrated token count on the
//     // exact same row, since this is one migration event, not three
//     // separate actions. finalAmount is 0.00 deliberately - nothing
//     // was actually collected today.
//     const buildMigrationTxPayload = (
//       cardId: string,
//       receiptNumber: string | null,
//     ) => ({
//       cardId,
//       locationId: data.locationId,
//       cashierId: creator.userId,
//       type: "migration_credit" as const,
//       amountMain: mainBalance.toFixed(2),
//       amountBonus: bonusBalance.toFixed(2),
//       amountTickets: ticketBalance,
//       discountPct: "0.00",
//       finalAmount: "0.00",
//       paymentMode: null,
//       packageId: null,
//       referenceId,
//       receiptNumber,
//       balanceAfterMain: mainBalance.toFixed(2),
//       balanceAfterBonus: bonusBalance.toFixed(2),
//       balanceAfterTickets: ticketBalance,
//     });

//     if (existingCard) {
//       if (existingCard.status !== "unassigned" || existingCard.customerId) {
//         throw new ConflictError(
//           `RFID "${data.rfidUid}" is already registered to a card`,
//         );
//       }

//       const result = await sequelize.transaction(
//         async (transaction: Transaction) => {
//           // NEW (Card Categories, final phase) - same treatment as
//           // registerCustomerWithCard's existingCard branch: a migrated
//           // customer still gets handed a REAL physical card today, so
//           // it draws from card_category_stock. The card's own
//           // previously-assigned category (if any) carries over as the
//           // explicit pick.
//           //
//           // FIXED (multi-branch Card Categories) - same cross-branch
//           // translation as registerCustomerWithCard above - see
//           // resolveCrossBranchCategoryId's comment for why a raw
//           // existingCard.categoryId carryover could never find stock at
//           // a branch other than the one the card was last issued at.
//           const stock = await cardCategoryService.resolveAndReserveStock(
//             creator.tenantId,
//             data.locationId,
//             transaction,
//             {
//               explicitCategoryId:
//                 data.categoryId ??
//                 (await cardCategoryService.resolveCrossBranchCategoryId(
//                   creator.tenantId,
//                   data.locationId,
//                   existingCard.categoryId,
//                 )) ??
//                 (await this.resolveExplicitCategoryId(
//                   creator.tenantId,
//                   data.locationId,
//                   null,
//                 )),
//               // CHANGED - the migrated card's category follows the card's
//               // WHOLE old value (main + bonus), the same way the cashier
//               // hands the physical card out. It used to look at main only.
//               amount: mainBalance + bonusBalance,
//             },
//           );

//           const customer = await customerRepository.createForTenant(
//             creator.tenantId,
//             {
//               locationId: data.locationId,
//               name: data.name,
//               phone: data.phone,
//               email: data.email ?? null,
//               dob: data.dob ?? null,
//               createdBy: creator.userId,
//               legacyGuid: legacyKey,
//             } as any,
//             { transaction },
//           );

//           await cardRepository.updateForTenant(
//             creator.tenantId,
//             existingCard.id,
//             {
//               customerId: customer.id,
//               issuedLocationId: data.locationId,
//               mainBalance: mainBalance.toFixed(2),
//               bonusBalance: bonusBalance.toFixed(2),
//               ticketBalance,
//               expireDate: this.defaultExpireDate(),
//               categoryId: stock.categoryId, // NEW
//               status: "active",
//               assignedAt: new Date(),
//             } as any,
//             { transaction },
//           );

//           await this.evaluateVipStatusWithinTransaction(
//             creator.tenantId,
//             customer.id,
//             data.locationId,
//             mainBalance,
//             transaction,
//           );

//           const receiptNumber =
//             await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//               creator.tenantId,
//               data.locationId,
//               transaction,
//             );

//           const walletTx =
//             await walletTransactionRepository.createWithinTransaction(
//               creator.tenantId,
//               buildMigrationTxPayload(existingCard.id, receiptNumber),
//               transaction,
//             );

//           if (prepared) {
//             await prepared.persist(transaction, {
//               customerId: customer.id,
//               cardId: existingCard.id,
//               walletTransactionId: walletTx.id,
//             });
//           }

//           return { customer, receiptNumber, stock };
//         },
//       );

//       const refreshedCard = await cardRepository.findByIdForTenant(
//         creator.tenantId,
//         existingCard.id,
//       );
//       return {
//         customer: {
//           id: result.customer.id,
//           name: result.customer.name,
//           phone: result.customer.phone,
//         },
//         card: this.toSummary(refreshedCard!),
//         receiptNumber: result.receiptNumber,
//         migrated: true,
//         categorySubstituted: result.stock.substituted,
//         requestedCategoryId: result.stock.requestedCategoryId,
//       };
//     }

//     const rfidTaken = await cardRepository.isRfidTaken(
//       creator.tenantId,
//       data.rfidUid,
//     );
//     if (rfidTaken) {
//       throw new ConflictError(
//         `RFID "${data.rfidUid}" is already registered to a card`,
//       );
//     }

//     const result = await sequelize.transaction(
//       async (transaction: Transaction) => {
//         // NEW (Card Categories, final phase) - a brand-new card, same
//         // full resolution chain as registerCustomerWithCard's own
//         // brand-new branch. No packageId on this DTO (a legacy
//         // migration isn't tied to a package sale), so it's explicit
//         // pick -> single-active-category auto-pick -> amount-range
//         // match against the migrated balance.
//         const stock = await cardCategoryService.resolveAndReserveStock(
//           creator.tenantId,
//           data.locationId,
//           transaction,
//           {
//             explicitCategoryId: await this.resolveExplicitCategoryId(
//               creator.tenantId,
//               data.locationId,
//               data.categoryId,
//             ),
//             // CHANGED - main + bonus (see the same change above).
//             amount: mainBalance + bonusBalance,
//           },
//         );

//         const customer = await customerRepository.createForTenant(
//           creator.tenantId,
//           {
//             locationId: data.locationId,
//             name: data.name,
//             phone: data.phone,
//             email: data.email ?? null,
//             dob: data.dob ?? null,
//             createdBy: creator.userId,
//             legacyGuid: legacyKey,
//           } as any,
//           { transaction },
//         );

//         const card = await cardRepository.createForTenant(
//           creator.tenantId,
//           {
//             customerId: customer.id,
//             issuedLocationId: data.locationId,
//             rfidUid: data.rfidUid,
//             categoryId: stock.categoryId, // NEW
//             expireDate: this.defaultExpireDate(),
//             mainBalance: mainBalance.toFixed(2),
//             bonusBalance: bonusBalance.toFixed(2),
//             ticketBalance,
//             status: "active",
//             assignedAt: new Date(),
//             legacyGuid: null,
//           } as any,
//           { transaction },
//         );

//         await this.evaluateVipStatusWithinTransaction(
//           creator.tenantId,
//           customer.id,
//           data.locationId,
//           mainBalance,
//           transaction,
//         );

//         const receiptNumber =
//           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//             creator.tenantId,
//             data.locationId,
//             transaction,
//           );

//         const walletTx =
//           await walletTransactionRepository.createWithinTransaction(
//             creator.tenantId,
//             buildMigrationTxPayload(card.id, receiptNumber),
//             transaction,
//           );

//         if (prepared) {
//           await prepared.persist(transaction, {
//             customerId: customer.id,
//             cardId: card.id,
//             walletTransactionId: walletTx.id,
//           });
//         }

//         return { customer, card, receiptNumber, stock };
//       },
//     );

//     return {
//       customer: {
//         id: result.customer.id,
//         name: result.customer.name,
//         phone: result.customer.phone,
//       },
//       card: this.toSummary(result.card),
//       receiptNumber: result.receiptNumber,
//       migrated: true,
//       categorySubstituted: result.stock.substituted,
//       requestedCategoryId: result.stock.requestedCategoryId,
//     };
//   }

//   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
//     // NEW (multi-branch) - the actor must be allowed to act at the
//     // branch they say they're resetting from (super_admin exempt),
//     // same check reissueCard/issueCard already use. This is what lets
//     // getCardResetHistory show the reset to the RIGHT branch's
//     // manager below, not just the card's home branch.
//     await this.assertLocationAllowed(creator, data.locationId);

//     return sequelize.transaction(async (transaction) => {
//       const card = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         cardId,
//         transaction,
//       );
//       if (!card) throw new NotFoundError("Card not found");
//       if (!card.customerId)
//         throw new BadRequestError("This card isn't linked to a customer");

//       const mainBalance = parseFloat(card.mainBalance);
//       const bonusBalance = parseFloat(card.bonusBalance);

//       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
//         throw new BadRequestError(
//           `This card still has ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before resetting.`,
//         );
//       }

//       await cardResetLogRepository.createForTenant(
//         creator.tenantId,
//         {
//           cardId: card.id,
//           previousCustomerId: card.customerId,
//           resetBy: creator.userId,
//           locationId: data.locationId,
//           reason: data.reason,
//           remarks: data.remarks ?? null,
//           mainBalanceAtReset: mainBalance.toFixed(2),
//           bonusBalanceAtReset: bonusBalance.toFixed(2),
//           ticketBalanceAtReset: card.ticketBalance,
//         } as any,
//         { transaction },
//       );

//       await customerRepository.updateForTenant(
//         creator.tenantId,
//         card.customerId,
//         { deletedAt: new Date() } as any,
//         { transaction },
//       );

//       // FIXED (multi-branch Card Categories) - the physical card is
//       // back in hand RIGHT NOW at data.locationId (wherever this reset
//       // is actually happening), which is very often NOT card.issued
//       // LocationId (wherever it was first issued or last reissued -
//       // see Amritsar/Jalandhar in the bug report this was written for).
//       // Crediting the stock back to the card's old, distant home branch
//       // is wrong twice over: the branch that actually has the physical
//       // card sitting at its counter sees no increase at all, while a
//       // phantom +1 appears at a branch that has no such card anywhere
//       // near it. resolveCrossBranchCategoryId translates the card's
//       // category to THIS branch's own same-named equivalent (same
//       // helper reissueCard uses on the reservation side) before the
//       // release, and the card record itself is updated to match - its
//       // home branch and category now genuinely follow wherever it
//       // physically sits, exactly like reissueCard already does for a
//       // brand-new card.
//       const releaseCategoryId =
//         await cardCategoryService.resolveCrossBranchCategoryId(
//           creator.tenantId,
//           data.locationId,
//           card.categoryId,
//         );

//       await card.update(
//         {
//           customerId: null,
//           mainBalance: "0.00",
//           bonusBalance: "0.00",
//           ticketBalance: 0,
//           timePlayBalance: "0.00",
//           status: "unassigned",
//           assignedAt: null,
//           previousCardId: null,
//           issuedLocationId: data.locationId,
//           categoryId: releaseCategoryId,
//         } as any,
//         { transaction },
//       );

//       // A pre-migration card with no categoryId at all (or one with no
//       // name-equivalent at this branch) resolves to null here, same
//       // graceful no-op releaseStockWithinTransaction already treats a
//       // null categoryId as - nothing to credit back, nothing crashes.
//       await cardCategoryService.releaseStockWithinTransaction(
//         creator.tenantId,
//         data.locationId,
//         releaseCategoryId,
//         transaction,
//       );

//       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
//     });
//   }

//   async recycleLostCard(
//     creator: CreatorContext,
//     cardId: string,
//     data: RecycleLostCardDTO,
//   ) {
//     return sequelize.transaction(async (transaction) => {
//       const card = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         cardId,
//         transaction,
//       );
//       if (!card) throw new NotFoundError("Card not found");
//       if (card.status !== "lost") {
//         throw new BadRequestError(
//           "Only a card marked lost can be recycled this way",
//         );
//       }

//       const mainBalance = parseFloat(card.mainBalance);
//       const bonusBalance = parseFloat(card.bonusBalance);

//       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
//         throw new BadRequestError(
//           `This card still shows ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before recycling.`,
//         );
//       }

//       const previousCustomerId = card.customerId;
//       if (!previousCustomerId) {
//         throw new BadRequestError(
//           "This card has no previous customer on record",
//         );
//       }

//       await cardResetLogRepository.createForTenant(
//         creator.tenantId,
//         {
//           cardId: card.id,
//           previousCustomerId,
//           resetBy: creator.userId,
//           reason: "card_recycled_after_reissue",
//           remarks: data.remarks ?? null,
//           mainBalanceAtReset: mainBalance.toFixed(2),
//           bonusBalanceAtReset: bonusBalance.toFixed(2),
//           ticketBalanceAtReset: card.ticketBalance,
//         } as any,
//         { transaction },
//       );

//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         card.id,
//         {
//           customerId: null,
//           mainBalance: "0.00",
//           bonusBalance: "0.00",
//           ticketBalance: 0,
//           timePlayBalance: "0.00",
//           status: "unassigned",
//           assignedAt: null,
//           previousCardId: null,
//         } as any,
//         { transaction },
//       );

//       // NEW (Card Categories, final phase) - same reasoning as
//       // resetCard above: a lost card being recycled is a physical card
//       // genuinely coming BACK into hand (it was never actually lost,
//       // or was found after a reissue already replaced it), so its
//       // category's stock count is credited back by 1 here too.
//       await cardCategoryService.releaseStockWithinTransaction(
//         creator.tenantId,
//         card.issuedLocationId,
//         card.categoryId,
//         transaction,
//       );

//       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
//     });
//   }

//   // FIXED - the actual bug from the pagination audit. This was a bare
//   // findAll() with no limit/offset - every lost card at a branch,
//   // every time, no matter how many. findAndCountAll now does the real
//   // limiting, and the N+1 reissue lookup below only runs on this
//   // page's cards, not every lost card the tenant has ever had.
//   async listLostCards(
//     creator: CreatorContext,
//     locationId?: string,
//     page = 1,
//     pageSize = 25,
//   ) {
//     const where: any = { tenantId: creator.tenantId, status: "lost" };
//     if (creator.role === "tenant_super_admin") {
//       if (locationId) where.issuedLocationId = locationId;
//     } else {
//       // CHANGED (multi-branch) - a card only ever becomes "lost" as a
//       // side effect of reissueCard(), and that reissue can happen at a
//       // DIFFERENT branch than the card's own home (issuedLocationId),
//       // which never gets touched on the old card. So a branch must see
//       // a lost card both when it's their own card's home branch (as
//       // before) AND when the loss/reissue actually happened at their
//       // branch - otherwise the branch where the customer physically
//       // reported it lost would never see it in this list.
//       const reissuesAtOwnBranch = await CardReissue.findAll({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: creator.locationIds },
//         },
//         attributes: ["oldCardId"],
//       });
//       const lostAtOwnBranchIds = reissuesAtOwnBranch.map((r) => r.oldCardId);

//       where[Op.or as any] = [
//         { issuedLocationId: { [Op.in]: creator.locationIds } },
//         {
//           id: {
//             [Op.in]: lostAtOwnBranchIds.length ? lostAtOwnBranchIds : [null],
//           },
//         },
//       ];
//     }

//     const { rows: cards, count } = await Card.findAndCountAll({
//       where,
//       include: [
//         {
//           model: Customer,
//           paranoid: false,
//           attributes: ["id", "name", "phone"],
//         },
//         { model: Location, attributes: ["id", "name"] },
//       ],
//       order: [["updatedAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//       distinct: true,
//     });

//     const results = await Promise.all(
//       cards.map(async (card) => {
//         const reissue = await CardReissue.findOne({
//           where: { tenantId: creator.tenantId, oldCardId: card.id },
//           include: [
//             {
//               model: Card,
//               as: "newCard",
//               attributes: ["id", "rfidUid", "status"],
//             },
//             { model: User, as: "processor", attributes: ["id", "name"] },
//             // NEW (multi-branch) - the branch where this card was
//             // actually reported lost/reissued, which can differ from
//             // the card's own home branch above.
//             { model: Location, attributes: ["id", "name"] },
//           ],
//           order: [["createdAt", "DESC"]],
//         });
//         return {
//           ...card.toJSON(),
//           reissuedAs: reissue ? reissue.toJSON() : null,
//           lostAtLocationId: reissue ? reissue.locationId : null,
//           lostAtLocationName: (reissue as any)?.Location?.name ?? null,
//         };
//       }),
//     );

//     return {
//       cards: results,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   async archiveCard(
//     creator: CreatorContext,
//     cardId: string,
//     data: ArchiveCardDTO,
//   ) {
//     const card = await cardRepository.findByIdForTenant(
//       creator.tenantId,
//       cardId,
//     );
//     if (!card) throw new NotFoundError("Card not found");
//     if (card.status !== "unassigned") {
//       throw new BadRequestError(
//         "Only an unassigned (already recycled) card can be archived",
//       );
//     }
//     await cardRepository.updateForTenant(creator.tenantId, card.id, {
//       deletedAt: new Date(),
//     } as any);
//     return { cardId: card.id, archived: true };
//   }

//   async reverseLastTransaction(
//     creator: CreatorContext,
//     transactionId: string,
//     data: ReverseTransactionDTO,
//   ) {
//     // NEW - recording how the money was handed back needs the
//     // "cards.refund" permission. A plain reversal (no payout) is untouched.
//     if ((data as any).payout) {
//       await cardRefundService.assertCanRecordPayout(creator);
//     }
//     return sequelize.transaction(async (transaction) => {
//       const txn = await walletTransactionRepository.findByIdForTenant(
//         creator.tenantId,
//         transactionId,
//         { transaction },
//       );
//       if (!txn) throw new NotFoundError("Transaction not found");
//       // NEW (multi-branch) - a transaction is reversible only from the
//       // branch where it actually happened (txn.locationId), not by
//       // whichever branch the card's customer happens to be a "home"
//       // member of. A tenant_super_admin can still reverse from
//       // anywhere. This stops Branch B from reversing a sale that
//       // happened at Branch A just because the card is one Branch B
//       // also served the same customer on.
//       if (
//         creator.role !== "tenant_super_admin" &&
//         !creator.locationIds.includes(txn.locationId)
//       ) {
//         throw new ForbiddenError(
//           "You can only reverse a transaction that happened at your own branch",
//         );
//       }
//       if (txn.isReversed) {
//         throw new BadRequestError("This transaction has already been reversed");
//       }
//       if (txn.type === "reversal") {
//         throw new BadRequestError("A reversal entry can't itself be reversed");
//       }
//       // NEW - refunds and conversions have their own proof records and their
//       // own (same-day, checked) undo path - they can't be undone with the
//       // generic reverse, which would add the wrong balances back.
//       if (txn.type === "balance_refund" || txn.type === "conversion") {
//         throw new BadRequestError(
//           txn.type === "balance_refund"
//             ? "A card refund can't be reversed here. If it was a mistake, add the amount back with a manager adjustment."
//             : "Undo a conversion from the card's conversion history, not from here.",
//         );
//       }

//       const card = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         txn.cardId,
//         transaction,
//       );
//       if (!card) throw new NotFoundError("Card not found");

//       const latest = await walletTransactionRepository.findLatestForCard(
//         creator.tenantId,
//         txn.cardId,
//       );
//       if (!latest || latest.id !== txn.id) {
//         throw new BadRequestError(
//           "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
//         );
//       }

//       const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
//       const deltaMain = sign * parseFloat(txn.amountMain);
//       const deltaBonus = sign * parseFloat(txn.amountBonus);
//       const deltaTickets = sign * (txn.amountTickets ?? 0);

//       const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
//         2,
//       );
//       const newBonusBalance = (
//         parseFloat(card.bonusBalance) + deltaBonus
//       ).toFixed(2);
//       const newTicketBalance = card.ticketBalance + deltaTickets;

//       if (
//         Number(newMainBalance) < 0 ||
//         Number(newBonusBalance) < 0 ||
//         newTicketBalance < 0
//       ) {
//         throw new BadRequestError(
//           "Reversing this would push the card below zero - some of that balance has already been spent.",
//         );
//       }

//       await card.update(
//         {
//           mainBalance: newMainBalance,
//           bonusBalance: newBonusBalance,
//           ticketBalance: newTicketBalance,
//         } as any,
//         { transaction },
//       );

//       await walletTransactionRepository.updateForTenant(
//         creator.tenantId,
//         txn.id,
//         {
//           isReversed: true,
//           reversedAt: new Date(),
//           reversedBy: creator.userId,
//           reversalReason: data.reason,
//           reversalRemarks: data.remarks ?? null,
//         } as any,
//         { transaction },
//       );

//       // NEW - reversing a legacy migration / card merge must also RELEASE its
//       // claim(s). Otherwise the old card stays "already migrated" for ever and
//       // cannot be migrated again to the right customer. The claim is kept as
//       // "voided" (never deleted) so the audit trail survives. Runs in the same
//       // DB transaction as the reversal. Does nothing for any other txn type.
//       if (txn.type === "migration_credit") {
//         await LegacyMigrationClaim.update(
//           { status: "voided" },
//           {
//             where: {
//               tenantId: creator.tenantId,
//               walletTransactionId: txn.id,
//               status: "active",
//             },
//             transaction,
//           },
//         );
//       }

//       const reversalRow =
//         await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           {
//             cardId: txn.cardId,
//             locationId: txn.locationId,
//             cashierId: creator.userId,
//             type: "reversal",
//             amountMain: deltaMain.toFixed(2),
//             amountBonus: deltaBonus.toFixed(2),
//             amountTickets: deltaTickets,
//             discountPct: "0.00",
//             finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
//             paymentMode: null,
//             packageId: txn.packageId ?? null,
//             referenceId: `reversal-${txn.id}`,
//             balanceAfterMain: newMainBalance,
//             balanceAfterBonus: newBonusBalance,
//             balanceAfterTickets: newTicketBalance,
//           },
//           transaction,
//         );

//       // NEW - OPTIONAL: how the money was handed back to the customer (cash /
//       // UPI / card / bank / "never paid"). Not sent => nothing changes, the
//       // reversal behaves exactly as it always did.
//       let payoutRecord: any = null;
//       if ((data as any).payout) {
//         payoutRecord = await cardRefundService.recordReversalPayout(
//           creator as any,
//           txn,
//           reversalRow.id,
//           (data as any).payout,
//           transaction,
//         );
//       }

//       // NEW - a reversed recharge must also take back the VIP it earned (e.g. a
//       // mistaken Rs 30,000 recharge). Recomputed from the customer's latest recharge
//       // that is STILL valid; a superadmin override ('on'/'off') is left alone.
//       if (txn.type === "recharge" && card.customerId) {
//         await vipService.recomputeAutoWithinTransaction(
//           creator.tenantId,
//           card.customerId,
//           transaction,
//         );
//       }

//       return {
//         transactionId: txn.id,
//         reversed: true,
//         payout: payoutRecord
//           ? {
//               id: payoutRecord.id,
//               refundNumber: payoutRecord.refundNumber,
//               refundMode: payoutRecord.refundMode,
//               amount: Number(payoutRecord.amount),
//             }
//           : null,
//         newMainBalance,
//         newBonusBalance,
//         newTicketBalance,
//       };
//     });
//   }

//   // NEW - reverse ANY of a card's transactions from today, not just
//   // the single most-recent one reverseLastTransaction above is
//   // limited to. Real case this exists for: a customer tapped the
//   // card 3-4 times by mistake and only wants the 2nd tap undone -
//   // reverseLastTransaction can only ever touch the newest entry, so
//   // it can't do that at all.
//   //
//   // CHANGED - this used to also cascade-reverse every other
//   // transaction that happened on the card AFTER the target, today,
//   // automatically. That's deliberately gone now: this reverses ONLY
//   // the one transaction it's asked to, full stop. Every one of
//   // today's transactions shows its own independent "reverse" option
//   // on the frontend, and the manager picks each one by hand - never
//   // an automatic chain of reversals the manager didn't explicitly
//   // ask for. Reversing out of order is still safe math-wise (the
//   // balance delta is just added back, same as reverseLastTransaction
//   // does for the newest entry) - only the stored balanceAfter* on
//   // later rows becomes a historical snapshot rather than "still the
//   // live balance", which is fine, it's audit trail, not the balance
//   // itself.
//   //
//   // Deliberately TODAY-only (IST) - once a day has passed this must
//   // stay exactly as locked as reverseLastTransaction already is; a
//   // closed day is never easier to undo than an open one.
//   async reverseTransactionCascade(
//     creator: CreatorContext,
//     transactionId: string,
//     data: ReverseTransactionDTO,
//   ) {
//     // NEW - recording how the money was handed back needs the
//     // "cards.refund" permission. A plain reversal (no payout) is untouched.
//     if ((data as any).payout) {
//       await cardRefundService.assertCanRecordPayout(creator);
//     }
//     return sequelize.transaction(async (transaction) => {
//       const txn = await walletTransactionRepository.findByIdForTenant(
//         creator.tenantId,
//         transactionId,
//         { transaction },
//       );
//       if (!txn) throw new NotFoundError("Transaction not found");
//       // NEW (multi-branch) - same own-branch-only rule as
//       // reverseLastTransaction above: reversal is scoped to the
//       // branch where the transaction happened, not the card's home
//       // branch. tenant_super_admin is exempt.
//       if (
//         creator.role !== "tenant_super_admin" &&
//         !creator.locationIds.includes(txn.locationId)
//       ) {
//         throw new ForbiddenError(
//           "You can only reverse a transaction that happened at your own branch",
//         );
//       }
//       if (txn.isReversed) {
//         throw new BadRequestError("This transaction has already been reversed");
//       }
//       if (txn.type === "reversal") {
//         throw new BadRequestError("A reversal entry can't itself be reversed");
//       }
//       // NEW - refunds and conversions have their own proof records and their
//       // own (same-day, checked) undo path - they can't be undone with the
//       // generic reverse, which would add the wrong balances back.
//       if (txn.type === "balance_refund" || txn.type === "conversion") {
//         throw new BadRequestError(
//           txn.type === "balance_refund"
//             ? "A card refund can't be reversed here. If it was a mistake, add the amount back with a manager adjustment."
//             : "Undo a conversion from the card's conversion history, not from here.",
//         );
//       }

//       const todayStart = istStart(istTodayISO());
//       if (new Date(txn.createdAt) < todayStart) {
//         throw new BadRequestError(
//           "Only today's transactions can be reversed this way - once a day has passed, it's locked.",
//         );
//       }

//       const card = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         txn.cardId,
//         transaction,
//       );
//       if (!card) throw new NotFoundError("Card not found");

//       const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
//       const deltaMain = sign * parseFloat(txn.amountMain);
//       const deltaBonus = sign * parseFloat(txn.amountBonus);
//       const deltaTickets = sign * (txn.amountTickets ?? 0);

//       const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
//         2,
//       );
//       const newBonusBalance = (
//         parseFloat(card.bonusBalance) + deltaBonus
//       ).toFixed(2);
//       const newTicketBalance = card.ticketBalance + deltaTickets;

//       if (
//         Number(newMainBalance) < 0 ||
//         Number(newBonusBalance) < 0 ||
//         newTicketBalance < 0
//       ) {
//         throw new BadRequestError(
//           "Reversing this would push the card below zero - some of that balance has already been spent.",
//         );
//       }

//       // NEW - a package sale also gave the card PLAY TIME (and a
//       // customer_packages record). Reversing only the money used to leave
//       // that time on the card, so a wrongly sold package could still be
//       // played. Take the time back and cancel the package record in the same
//       // DB transaction. Never touches anything but a package sale's own row.
//       let newTimePlayBalance = card.timePlayBalance;
//       if (txn.type === "recharge" && txn.packageId) {
//         const around = 60_000;
//         const sold = await CustomerPackage.findOne({
//           where: {
//             tenantId: creator.tenantId,
//             cardId: txn.cardId,
//             packageId: txn.packageId,
//             status: "active",
//             createdAt: {
//               [Op.between]: [
//                 new Date(new Date(txn.createdAt).getTime() - around),
//                 new Date(new Date(txn.createdAt).getTime() + around),
//               ],
//             },
//           },
//           order: [["createdAt", "DESC"]],
//           transaction,
//         });
//         if (sold) {
//           const giveBack = parseFloat(sold.durationHours ?? "0");
//           if (giveBack > 0) {
//             newTimePlayBalance = Math.max(
//               0,
//               parseFloat(card.timePlayBalance ?? "0") - giveBack,
//             ).toFixed(2);
//           }
//           await sold.update({ status: "cancelled" } as any, { transaction });
//         }
//       }

//       await card.update(
//         {
//           mainBalance: newMainBalance,
//           bonusBalance: newBonusBalance,
//           ticketBalance: newTicketBalance,
//           timePlayBalance: newTimePlayBalance,
//         } as any,
//         { transaction },
//       );

//       await walletTransactionRepository.updateForTenant(
//         creator.tenantId,
//         txn.id,
//         {
//           isReversed: true,
//           reversedAt: new Date(),
//           reversedBy: creator.userId,
//           reversalReason: data.reason,
//           reversalRemarks: data.remarks ?? null,
//         } as any,
//         { transaction },
//       );

//       // NEW - reversing a legacy migration / card merge must also RELEASE its
//       // claim(s). Otherwise the old card stays "already migrated" for ever and
//       // cannot be migrated again to the right customer. The claim is kept as
//       // "voided" (never deleted) so the audit trail survives. Runs in the same
//       // DB transaction as the reversal. Does nothing for any other txn type.
//       if (txn.type === "migration_credit") {
//         await LegacyMigrationClaim.update(
//           { status: "voided" },
//           {
//             where: {
//               tenantId: creator.tenantId,
//               walletTransactionId: txn.id,
//               status: "active",
//             },
//             transaction,
//           },
//         );
//       }

//       const reversalRow =
//         await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           {
//             cardId: txn.cardId,
//             locationId: txn.locationId,
//             cashierId: creator.userId,
//             type: "reversal",
//             amountMain: deltaMain.toFixed(2),
//             amountBonus: deltaBonus.toFixed(2),
//             amountTickets: deltaTickets,
//             discountPct: "0.00",
//             finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
//             paymentMode: null,
//             packageId: txn.packageId ?? null,
//             referenceId: `reversal-${txn.id}`,
//             balanceAfterMain: newMainBalance,
//             balanceAfterBonus: newBonusBalance,
//             balanceAfterTickets: newTicketBalance,
//           },
//           transaction,
//         );

//       // NEW - OPTIONAL: how the money was handed back to the customer (cash /
//       // UPI / card / bank / "never paid"). Not sent => nothing changes, the
//       // reversal behaves exactly as it always did.
//       let payoutRecord: any = null;
//       if ((data as any).payout) {
//         payoutRecord = await cardRefundService.recordReversalPayout(
//           creator as any,
//           txn,
//           reversalRow.id,
//           (data as any).payout,
//           transaction,
//         );
//       }

//       // NEW - a reversed recharge must also take back the VIP it earned (e.g. a
//       // mistaken Rs 30,000 recharge). Recomputed from the customer's latest recharge
//       // that is STILL valid; a superadmin override ('on'/'off') is left alone.
//       if (txn.type === "recharge" && card.customerId) {
//         await vipService.recomputeAutoWithinTransaction(
//           creator.tenantId,
//           card.customerId,
//           transaction,
//         );
//       }

//       return {
//         transactionId: txn.id,
//         reversed: true,
//         payout: payoutRecord
//           ? {
//               id: payoutRecord.id,
//               refundNumber: payoutRecord.refundNumber,
//               refundMode: payoutRecord.refundMode,
//               amount: Number(payoutRecord.amount),
//             }
//           : null,
//         // Kept for frontend compatibility (CashierPOS reads
//         // alsoReversed) - always empty now since this no longer
//         // cascades. Every other today transaction on this card is
//         // untouched and still shows its own independent reverse option.
//         alsoReversed: [] as string[],
//         newMainBalance,
//         newBonusBalance,
//         newTicketBalance,
//       };
//     });
//   }

//   async addTickets(
//     creator: CreatorContext,
//     cardId: string,
//     data: AddTicketsDTO,
//   ) {
//     await this.assertLocationAllowed(creator, data.locationId);

//     const referenceId = data.referenceId ?? uuidv4();
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       creator.tenantId,
//       referenceId,
//     );
//     if (alreadyProcessed) {
//       throw new ConflictError(
//         `Transaction "${referenceId}" was already processed - not applying it twice`,
//       );
//     }

//     const result = await sequelize.transaction(async (transaction) => {
//       const card = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         cardId,
//         transaction,
//       );
//       if (!card) throw new NotFoundError("Card not found");
//       if (card.status !== "active") {
//         throw new BadRequestError(`Card is ${card.status}, cannot add tickets`);
//       }
//       if (!card.customerId) {
//         throw new BadRequestError("This card isn't linked to a customer");
//       }

//       const newTicketBalance = card.ticketBalance + data.amountTickets;

//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         cardId,
//         { ticketBalance: newTicketBalance, lastPunchAt: new Date() } as any,
//         { transaction },
//       );

//       const receiptNumber =
//         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//           creator.tenantId,
//           data.locationId,
//           transaction,
//         );

//       const tx = await walletTransactionRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           cardId,
//           locationId: data.locationId,
//           cashierId: creator.userId,
//           type: "ticket_credit",
//           amountMain: "0.00",
//           amountBonus: "0.00",
//           amountTickets: data.amountTickets,
//           discountPct: "0.00",
//           finalAmount: "0.00",
//           paymentMode: null,
//           packageId: null,
//           referenceId,
//           receiptNumber,
//           balanceAfterMain: card.mainBalance,
//           balanceAfterBonus: card.bonusBalance,
//           balanceAfterTickets: newTicketBalance,
//         },
//         transaction,
//       );

//       return { card, tx, newTicketBalance, receiptNumber };
//     });

//     return {
//       transactionId: result.tx.id,
//       cardId: result.card.id,
//       rfidUid: result.card.rfidUid,
//       ticketsAdded: data.amountTickets,
//       newTicketBalance: result.newTicketBalance,
//       receiptNumber: result.receiptNumber,
//     };
//   }

//   private async assertLocationAllowed(
//     creator: CreatorContext,
//     locationId: string,
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError("You can only issue cards at your own branch");
//     }
//   }

//   private defaultExpireDate(): string {
//     const date = new Date();
//     date.setFullYear(date.getFullYear() + 1);
//     return date.toISOString().slice(0, 10);
//   }

//   private toSummary(card: Card) {
//     return {
//       id: card.id,
//       customerId: card.customerId,
//       rfidUid: card.rfidUid,
//       mainBalance: card.mainBalance,
//       bonusBalance: card.bonusBalance,
//       ticketBalance: card.ticketBalance,
//       timePlayBalance: card.timePlayBalance,
//       status: card.status,
//       expireDate: card.expireDate,
//       lastPunchAt: card.lastPunchAt,
//       cardType: card.cardType, // NEW
//       expiresAt: card.expiresAt, // NEW
//       partyLabel: card.partyLabel, // NEW
//       customerPackageId: card.customerPackageId, // NEW
//       categoryId: card.categoryId, // NEW (Card Categories, final phase)
//     };
//   }

//   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
//     // NEW - a cashier tapping a Game Card (master/technician/
//     // soft_play_exit/party) used to see only its label, type and
//     // expiry - no way to tell "kitne games/counts bache hain" without
//     // leaving the till and opening the separate Game Cards admin
//     // page. For any non-"customer" card, this now also loads its
//     // active CardGameEntitlement rows (same query shape
//     // listGameCards already uses), so the exact same tap that shows
//     // balance for a money card now shows remaining plays per device
//     // for a Game Card - no second lookup needed at the counter.
//     const [customer, location, entitlements] = await Promise.all([
//       card.customerId
//         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
//         : Promise.resolve(null),
//       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
//       card.cardType !== "customer"
//         ? CardGameEntitlement.findAll({
//             where: { tenantId, cardId: card.id, isActive: true },
//             include: [
//               { model: Device, as: "Device", attributes: ["id", "name"] },
//             ],
//           })
//         : Promise.resolve([]),
//     ]);

//     return {
//       ...this.toSummary(card),
//       customerName: customer?.name ?? null,
//       customerPhone: customer?.phone ?? null,
//       // NEW - the till's "Edit customer" modal only ever showed
//       // name/phone to edit because DOB never made it into this
//       // response at all (updateCustomer has always accepted it -
//       // updateCustomerSchema is createCustomerSchema.partial() - this
//       // was purely a missing field on the READ side). customer?.dob
//       // is a DATEONLY string already shaped "YYYY-MM-DD", exactly
//       // what an <input type="date"> wants.
//       customerDob: customer?.dob ?? null,
//       isVip: customer?.isVip ?? false,
//       locationId: card.issuedLocationId,
//       locationName: location?.name ?? null,
//       // NEW - [] for a "customer" card (no entitlements exist for
//       // those at all) so the frontend never has to distinguish
//       // "not fetched" from "genuinely none". deviceId: null means
//       // "every device" (master cards) - remaining is null there too,
//       // since maxPlays itself is null/unlimited for that row.
//       gameEntitlements: (entitlements as any[]).map((e) => ({
//         deviceId: e.deviceId,
//         deviceName: e.deviceId
//           ? (e.Device?.name ?? "Unknown device")
//           : "All games",
//         maxPlays: e.maxPlays,
//         playsUsed: e.playsUsed,
//         remaining:
//           e.maxPlays === null || e.maxPlays === undefined
//             ? null
//             : Math.max(0, e.maxPlays - e.playsUsed),
//       })),
//     };
//   }
//   // SUPERSEDED (Card Categories, final phase) - reads the OLD generic
//   // pool, which card creation/reissue no longer draws from (see
//   // reserveCardStockWithinTransaction's comment above). Left as-is -
//   // not deleted, not rewired - since it's a read-only status check
//   // some existing dashboard may still call; the real per-category
//   // numbers now live behind GET /card-categories and
//   // GET /card-categories/available (cardCategoryService.listCategories
//   // / listAvailableForLocation).
//   async getCardStockStatus(creator: CreatorContext, locationId: string) {
//     const item = await InventoryItem.findOne({
//       where: { tenantId: creator.tenantId, locationId, isCardStock: true },
//     });
//     if (!item) {
//       return {
//         configured: false,
//         remaining: null,
//         itemName: null,
//         lowStock: false,
//         outOfStock: false,
//       };
//     }
//     return {
//       configured: true,
//       remaining: item.stockQty,
//       itemName: item.name,
//       lowStock: item.stockQty <= item.reorderLevel,
//       outOfStock: item.stockQty <= 0,
//     };
//   }

//   // FIXED - the actual bug from the pagination audit. This was a bare
//   // findAll() with no limit/offset - every reset log the tenant has
//   // ever had, every time. findAndCountAll now does the real limiting.
//   async getCardResetHistory(
//     creator: CreatorContext,
//     filters: { cardId?: string; page?: number; pageSize?: number } = {},
//   ) {
//     const cardWhere: any = {};
//     if (filters.cardId) {
//       cardWhere.id = filters.cardId;
//     }

//     // CHANGED (multi-branch) - a reset log now records WHERE it
//     // actually happened (CardResetLog.locationId, filled in by
//     // resetCard() above). For non-super-admin, a row is visible if
//     // EITHER that's the branch it was reset at, OR (for rows from
//     // before this column existed, where locationId is null) it's the
//     // card's own home branch - the same fallback getCardResetHistory
//     // always used. So a branch sees every reset it actually performed,
//     // plus its own cards' pre-migration history that has no other way
//     // to be attributed.
//     const logWhere: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       logWhere[Op.or as any] = [
//         { locationId: { [Op.in]: creator.locationIds } },
//         {
//           locationId: null,
//           "$Card.issued_location_id$": { [Op.in]: creator.locationIds },
//         },
//       ];
//     }

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows: logs, count } = await CardResetLog.findAndCountAll({
//       where: logWhere,
//       include: [
//         {
//           model: Card,
//           where: Object.keys(cardWhere).length ? cardWhere : undefined,
//           required: true,
//           include: [{ model: Location }],
//         },
//         { model: Customer },
//         { model: User, as: "resetter" },
//         // NEW (multi-branch) - the branch this specific reset was
//         // performed at, separate from the card's own home branch
//         // (Card.Location above).
//         { model: Location },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//       distinct: true,
//       subQuery: false,
//     });

//     const results = logs.map((log: any) => ({
//       id: log.id,
//       cardId: log.cardId,
//       rfidUid: log.Card?.rfidUid ?? null,
//       branchId: log.Card?.issuedLocationId ?? null,
//       branchName: log.Card?.Location?.name ?? null,
//       resetAtLocationId: log.locationId ?? null,
//       resetAtLocationName: log.Location?.name ?? null,
//       previousCustomerId: log.previousCustomerId,
//       previousCustomerName: log.Customer?.name ?? "Deleted customer",
//       previousCustomerPhone: log.Customer?.phone ?? null,
//       resetByUserId: log.resetBy,
//       resetByName: log.resetter?.name ?? null,
//       reason: log.reason,
//       remarks: log.remarks,
//       mainBalanceAtReset: Number(log.mainBalanceAtReset),
//       bonusBalanceAtReset: Number(log.bonusBalanceAtReset),
//       ticketBalanceAtReset: log.ticketBalanceAtReset,
//       resetAt: log.createdAt,
//     }));

//     return {
//       logs: results,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   async listActiveCardsForBranchCache(
//     creator: CreatorContext,
//     locationId: string,
//     updatedSince?: string,
//   ) {
//     await this.assertLocationAllowed(creator, locationId);

//     const where: any = {
//       tenantId: creator.tenantId,
//       issuedLocationId: locationId,
//     };

//     if (updatedSince) {
//       where.updatedAt = { [Op.gt]: new Date(updatedSince) };
//     } else {
//       where.status = "active";
//     }

//     const cards = await Card.findAll({
//       where,
//       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
//       attributes: [
//         "id",
//         "rfidUid",
//         "customerId",
//         "mainBalance",
//         "bonusBalance",
//         "ticketBalance",
//         "timePlayBalance",
//         "status",
//         "issuedLocationId",
//         "updatedAt",
//       ],
//     });

//     return cards.map((card: any) => ({
//       rfidUid: card.rfidUid,
//       cardId: card.id,
//       customerId: card.customerId,
//       customerName: card.Customer?.name ?? null,
//       customerPhone: card.Customer?.phone ?? null,
//       mainBalance: card.mainBalance,
//       bonusBalance: card.bonusBalance,
//       ticketBalance: card.ticketBalance,
//       timePlayBalance: card.timePlayBalance,
//       status: card.status,
//       locationId: card.issuedLocationId,
//     }));
//   }

//   async editPaymentMode(
//     creator: CreatorContext,
//     transactionId: string,
//     data: EditPaymentModeDTO,
//   ) {
//     const tx = await WalletTransaction.findOne({
//       where: { id: transactionId, tenantId: creator.tenantId },
//     });
//     if (!tx) throw new NotFoundError("Transaction not found");

//     await this.assertLocationAllowed(creator, tx.locationId);

//     // NEW - a card refund / conversion has its own proof record (refund or
//     // conversion number, drawer entry). Changing its payment mode here would
//     // leave that record and the drawer disagreeing, so it is never editable.
//     if (tx.type === "balance_refund" || tx.type === "conversion") {
//       throw new BadRequestError(
//         "Refunds and conversions can't be edited - they have their own record",
//       );
//     }
//     if (tx.isReversed) {
//       throw new BadRequestError(
//         "This transaction has already been reversed - there's nothing left to correct",
//       );
//     }
//     // NEW - cashier / store manager can only fix TODAY's payments (IST).
//     // A past day's cash drawer / EOD numbers are already closed and
//     // reported, so flipping Cash <-> UPI on it would silently break
//     // those totals. Same "today only" rule reverseTransactionCascade
//     // uses. The super admin is not limited, exactly as before.
//     if (creator.role !== "tenant_super_admin") {
//       const todayStart = istStart(istTodayISO());
//       if (new Date(tx.createdAt) < todayStart) {
//         throw new BadRequestError(
//           "A payment mode can only be corrected on the same day it was taken. Ask the super admin for older entries.",
//         );
//       }
//     }
//     if (tx.paymentMode === "MIXED") {
//       throw new BadRequestError(
//         "Split payments can't be corrected here - reverse this transaction and record it again instead",
//       );
//     }
//     if (!tx.paymentMode) {
//       throw new BadRequestError(
//         "This transaction has no payment mode to correct",
//       );
//     }
//     if (tx.paymentMode === data.newPaymentMode) {
//       throw new BadRequestError(
//         `This transaction is already recorded as ${data.newPaymentMode}`,
//       );
//     }

//     await tx.update({
//       originalPaymentMode: tx.originalPaymentMode ?? tx.paymentMode,
//       paymentMode: data.newPaymentMode,
//       paymentModeEditedBy: creator.userId,
//       paymentModeEditedAt: new Date(),
//       paymentModeEditReason: data.reason,
//     } as any);

//     return tx;
//   }
//   // NEW - creates a master/technician/soft_play_exit/party card. No
//   // customer, no money - deliberately mirrors issueCard()'s shape
//   // (locationId + rfidUid checks) but skips reserveCardStockWithinTransaction
//   // and everything money-related, since none of that applies here.
//   // async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
//   //   await this.assertLocationAllowed(creator, data.locationId);

//   //   const rfidTaken = await cardRepository.isRfidTaken(
//   //     creator.tenantId,
//   //     data.rfidUid,
//   //   );
//   //   if (rfidTaken) {
//   //     throw new ConflictError(
//   //       `RFID "${data.rfidUid}" is already registered to a card`,
//   //     );
//   //   }

//   //   const expiresAt =
//   //     data.cardType === "party" && data.validForMinutes
//   //       ? new Date(Date.now() + data.validForMinutes * 60_000)
//   //       : null;

//   //   const card = await sequelize.transaction(async (transaction) => {
//   //     const created = await cardRepository.createForTenant(
//   //       creator.tenantId,
//   //       {
//   //         customerId: null,
//   //         issuedLocationId: data.locationId,
//   //         rfidUid: data.rfidUid,
//   //         cardType: data.cardType,
//   //         expiresAt,
//   //         partyLabel: data.partyLabel ?? null,
//   //         customerPackageId: data.customerPackageId ?? null, // NEW
//   //         mainBalance: "0.00",
//   //         bonusBalance: "0.00",
//   //         status: "active",
//   //         assignedAt: new Date(),
//   //         legacyGuid: null,
//   //       } as any,
//   //       { transaction },
//   //     );

//   //     // "master" always gets a single "every device" row. Everyone
//   //     // else gets exactly what was selected.
//   //     const entitlements =
//   //       data.cardType === "master"
//   //         ? [{ deviceId: null, maxPlays: undefined }]
//   //         : (data.devices ?? []).map((d) => ({
//   //             deviceId: d.deviceId,
//   //             maxPlays: d.maxPlays,
//   //           }));

//   //     await cardGameEntitlementRepository.createManyForCard(
//   //       creator.tenantId,
//   //       created.id,
//   //       entitlements,
//   //       transaction,
//   //     );

//   //     return created;
//   //   });

//   //   return this.toSummary(card);
//   // }

//   // ══════════════════════════════════════════════════════════════
//   // FIXED (Phase C) - the actual per-card issuance logic, now its own
//   // method so party.service.ts can call it N times inside ONE shared
//   // transaction (issuing every card of a party atomically - if card
//   // #7 of 10 fails, none of the 10 are left half-created) instead of
//   // duplicating this logic. Takes an existing transaction rather than
//   // starting its own - issueGameCard() below wraps it in one for the
//   // single-card case, exactly as before.
//   //
//   // Also fixes a real, confirmed bug while refactoring:
//   // customerPackageId was accepted by issueGameCardSchema and
//   // documented as "links this card back to the CustomerPackage it
//   // belongs to" - but the actual create/update payload never included
//   // it, so every card's customerPackageId silently stayed NULL
//   // regardless of what was passed. Now genuinely saved, alongside the
//   // new partyId (Phase C).
//   // ══════════════════════════════════════════════════════════════
//   async issueGameCardWithinTransaction(
//     creator: CreatorContext,
//     data: IssueGameCardDTO & { partyId?: string | null },
//     transaction: Transaction,
//   ): Promise<Card> {
//     // NEW - if this RFID already exists but is "unassigned" (a card
//     // that went through resetCard/recycleLostCard, or was itself a
//     // decommissioned Game Card), it's a blank slate - reuse the same
//     // physical card instead of rejecting the tap. Only a genuinely
//     // in-use RFID (any status other than unassigned) is a real
//     // conflict.
//     const existing = await cardRepository.findByRfidForTenant(
//       creator.tenantId,
//       data.rfidUid,
//     );
//     if (existing && existing.status !== "unassigned") {
//       throw new ConflictError(
//         `RFID "${data.rfidUid}" is already in use (status: ${existing.status})`,
//       );
//     }

//     const expiresAt =
//       data.cardType === "party" && data.validForMinutes
//         ? new Date(Date.now() + data.validForMinutes * 60_000)
//         : null;

//     let cardRow: Card;

//     if (existing) {
//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         existing.id,
//         {
//           customerId: null,
//           issuedLocationId: data.locationId,
//           cardType: data.cardType,
//           expiresAt,
//           partyLabel: data.partyLabel ?? null,
//           customerPackageId: data.customerPackageId ?? null,
//           partyId: data.partyId ?? null,
//           status: "active",
//           assignedAt: new Date(),
//           // FIXED - a reused card must start clean: nothing left over
//           // from its previous life (tickets, time-play, last tap ...)
//           ticketBalance: 0,
//           timePlayBalance: "0.00",
//           lastPunchAt: null,
//           expireDate: null,
//           previousCardId: null,
//         } as any,
//         { transaction },
//       );
//       // Defensive - clears any leftover entitlements from a
//       // previous life as a different Game Card, so it starts clean.
//       await cardGameEntitlementRepository.deactivateAllForCard(
//         creator.tenantId,
//         existing.id,
//         transaction,
//       );
//       cardRow = existing;
//     } else {
//       cardRow = await cardRepository.createForTenant(
//         creator.tenantId,
//         {
//           customerId: null,
//           issuedLocationId: data.locationId,
//           rfidUid: data.rfidUid,
//           cardType: data.cardType,
//           expiresAt,
//           partyLabel: data.partyLabel ?? null,
//           customerPackageId: data.customerPackageId ?? null,
//           partyId: data.partyId ?? null,
//           mainBalance: "0.00",
//           bonusBalance: "0.00",
//           status: "active",
//           assignedAt: new Date(),
//           legacyGuid: null,
//         } as any,
//         { transaction },
//       );
//     }

//     const entitlements =
//       data.cardType === "master"
//         ? [{ deviceId: null, maxPlays: undefined }]
//         : (data.devices ?? []).map((d) => ({
//             deviceId: d.deviceId,
//             maxPlays: d.maxPlays,
//           }));

//     await cardGameEntitlementRepository.createManyForCard(
//       creator.tenantId,
//       cardRow.id,
//       entitlements,
//       transaction,
//     );
//     if (data.cardType === "party") {
//       await PartyCardAssignment.create(
//         {
//           tenantId: creator.tenantId,
//           cardId: cardRow.id,
//           partyId: data.partyId ?? null,
//           rfidUid: cardRow.rfidUid,
//           partyLabel: data.partyLabel ?? null,
//           locationId: data.locationId,
//           assignedBy: creator.userId,
//           expiresAt,
//         },
//         { transaction },
//       );
//     }

//     return cardRow;
//   }

//   async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
//     await this.assertLocationAllowed(creator, data.locationId);
//     const card = await sequelize.transaction((transaction) =>
//       this.issueGameCardWithinTransaction(creator, data, transaction),
//     );
//     return this.toSummary(card);
//   }
//   // NEW - replaces a technician or party card's device list in place.
//   // Does NOT touch expiresAt/partyLabel - a technician card never had
//   // either, and a party card mid-party keeps its existing time window
//   // unless resetPartyCard() below is used instead.
//   // NEW - replaces a technician or party card's device list in place.
//   // Does NOT touch expiresAt/partyLabel - a technician card never had
//   // either, and a party card mid-party keeps its existing time window
//   // unless resetPartyCard() below is used instead.
//   async updateGameCardEntitlements(
//     creator: CreatorContext,
//     cardId: string,
//     data: UpdateGameCardEntitlementsDTO,
//   ) {
//     const card = await cardRepository.findByIdForTenant(
//       creator.tenantId,
//       cardId,
//     );
//     if (!card) throw new NotFoundError("Card not found");
//     if (card.cardType !== "technician" && card.cardType !== "party") {
//       throw new BadRequestError(
//         "Only a technician or party card's devices can be edited this way",
//       );
//     }
//     // NEW - a blocked card was blocked on purpose. Editing its device
//     // list should never happen silently while it's blocked - unblock
//     // it first, a deliberate decision rather than something that
//     // slips through an edit.
//     if (card.status === "blocked") {
//       throw new BadRequestError(
//         "This card is blocked - unblock it first before editing its devices",
//       );
//     }
//     await this.assertLocationAllowed(creator, card.issuedLocationId);

//     await sequelize.transaction(async (transaction) => {
//       await cardGameEntitlementRepository.deactivateAllForCard(
//         creator.tenantId,
//         cardId,
//         transaction,
//       );
//       await cardGameEntitlementRepository.createManyForCard(
//         creator.tenantId,
//         cardId,
//         data.devices.map((d) => ({
//           deviceId: d.deviceId,
//           maxPlays: d.maxPlays,
//         })),
//         transaction,
//       );
//     });

//     return this.toSummary(card);
//   }

//   // NEW - resets a party card for a brand-new party. Same physical
//   // card, everything else fresh: old entitlement rows are deactivated
//   // (kept for history, never deleted), new ones inserted, and a new
//   // expiresAt window starts counting from right now.
//   // NEW - resets a party card for a brand-new party. Same physical
//   // card, everything else fresh: old entitlement rows are deactivated
//   // (kept for history, never deleted), new ones inserted, and a new
//   // expiresAt window starts counting from right now.
//   async resetPartyCard(
//     creator: CreatorContext,
//     cardId: string,
//     data: ResetPartyCardDTO,
//   ) {
//     const card = await cardRepository.findByIdForTenant(
//       creator.tenantId,
//       cardId,
//     );
//     if (!card) throw new NotFoundError("Card not found");
//     if (card.cardType !== "party") {
//       throw new BadRequestError("Only a party card can be reset this way");
//     }
//     // NEW - same reasoning as updateGameCardEntitlements: a blocked
//     // card was blocked on purpose. Resetting it for a new party
//     // should never silently un-block it - staff must explicitly
//     // unblock the card first, a deliberate decision rather than a
//     // side-effect of resetting.
//     if (card.status === "blocked") {
//       throw new BadRequestError(
//         "This card is blocked - unblock it first before resetting it for a new party",
//       );
//     }
//     await this.assertLocationAllowed(creator, card.issuedLocationId);

//     const expiresAt = new Date(Date.now() + data.validForMinutes * 60_000);

//     await sequelize.transaction(async (transaction) => {
//       await cardGameEntitlementRepository.deactivateAllForCard(
//         creator.tenantId,
//         cardId,
//         transaction,
//       );
//       await cardGameEntitlementRepository.createManyForCard(
//         creator.tenantId,
//         cardId,
//         data.devices.map((d) => ({
//           deviceId: d.deviceId,
//           maxPlays: d.maxPlays,
//         })),
//         transaction,
//       );
//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         cardId,
//         {
//           expiresAt,
//           partyLabel: data.partyLabel ?? card.partyLabel,
//           status: "active", // safe now - blocked cards rejected above
//           // FIXED - "reset for a new party" must give a fresh card, not
//           // the previous party's leftover tickets / time-play
//           ticketBalance: 0,
//           timePlayBalance: "0.00",
//           lastPunchAt: null,
//         } as any,
//         { transaction },
//       );
//       await PartyCardAssignment.create(
//         {
//           tenantId: creator.tenantId,
//           cardId,
//           rfidUid: card.rfidUid,
//           partyLabel: data.partyLabel ?? card.partyLabel,
//           locationId: card.issuedLocationId,
//           assignedBy: creator.userId,
//           expiresAt,
//         },
//         { transaction },
//       );
//     });

//     return { cardId, expiresAt, status: "reset" };
//   }
//   // NEW - the Game Card usage report. Every play/tap on a master,
//   // technician, soft_play_exit, or party card - potentially a LOT of
//   // rows for a busy master card, so this is properly paginated (same
//   // pattern as getCardResetHistory above), with the full detail
//   // needed to actually make sense of a row: which card, what type,
//   // which device it was used on, which branch, and when.
//   // async getGameCardUsageReport(
//   //   creator: CreatorContext,
//   //   filters: {
//   //     cardType?: "master" | "technician" | "soft_play_exit" | "party";
//   //     cardId?: string;
//   //     locationId?: string;
//   //     startDate?: string;
//   //     endDate?: string;
//   //     page?: number;
//   //     pageSize?: number;
//   //   } = {},
//   // ) {
//   //   const page = filters.page && filters.page > 0 ? filters.page : 1;
//   //   const pageSize =
//   //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//   //   const where: any = {
//   //     tenantId: creator.tenantId,
//   //     // Everything except "customer" - every row this report is
//   //     // actually about.
//   //     cardType: {
//   //       [Op.in]: ["master", "technician", "soft_play_exit", "party"],
//   //     },
//   //   };
//   //   if (filters.cardType) where.cardType = filters.cardType;
//   //   if (filters.cardId) where.cardId = filters.cardId;
//   //   if (filters.startDate || filters.endDate) {
//   //     where.createdAt = {};
//   //     if (filters.startDate)
//   //       where.createdAt[Op.gte] = new Date(filters.startDate);
//   //     if (filters.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
//   //   }

//   //   if (creator.role !== "tenant_super_admin") {
//   //     where.locationId = { [Op.in]: creator.locationIds };
//   //   }
//   //   if (
//   //     filters.locationId &&
//   //     (creator.role === "tenant_super_admin" ||
//   //       creator.locationIds.includes(filters.locationId))
//   //   ) {
//   //     where.locationId = filters.locationId;
//   //   }

//   //   // Summary always reflects the FULL filtered range, not just the
//   //   // current page - same pattern every other report in this
//   //   // codebase already follows.
//   //   const allMatching = await WalletTransaction.findAll({ where });
//   //   const byType = { master: 0, technician: 0, soft_play_exit: 0, party: 0 };
//   //   for (const t of allMatching) {
//   //     byType[t.cardType as keyof typeof byType] += 1;
//   //   }
//   //   const summary = { totalUses: allMatching.length, byType };

//   //   const total = allMatching.length;
//   //   const totalPages = Math.max(1, Math.ceil(total / pageSize));

//   //   if (total === 0) {
//   //     return {
//   //       summary,
//   //       rows: [],
//   //       pagination: { total: 0, page, pageSize, totalPages: 1 },
//   //     };
//   //   }

//   //   const { rows: txs } = await WalletTransaction.findAndCountAll({
//   //     where,
//   //     include: [
//   //       {
//   //         model: Card,
//   //         attributes: ["id", "rfidUid", "cardType", "partyLabel", "expiresAt"],
//   //       },
//   //       { model: Location, attributes: ["id", "name"] },
//   //       { model: User, as: "cashier", attributes: ["id", "name"] },
//   //     ],
//   //     order: [["createdAt", "DESC"]],
//   //     limit: pageSize,
//   //     offset: (page - 1) * pageSize,
//   //     distinct: true,
//   //   });

//   //   const results = txs.map((t: any) => ({
//   //     id: t.id,
//   //     cardType: t.cardType,
//   //     rfidUid: t.Card?.rfidUid ?? null,
//   //     partyLabel: t.Card?.partyLabel ?? null,
//   //     branchId: t.locationId,
//   //     branchName: t.Location?.name ?? null,
//   //     usedAt: t.createdAt,
//   //     referenceId: t.referenceId,
//   //   }));

//   //   return {
//   //     summary,
//   //     rows: results,
//   //     pagination: { total, page, pageSize, totalPages },
//   //   };
//   // }
//   // The Game Card usage report. Every play/tap on a master,
//   // technician, soft_play_exit, or party card - potentially a LOT of
//   // rows for a busy master card, so this is properly paginated, with
//   // the full detail needed to actually make sense of a row: which
//   // card, what type, which device/machine it was used on, which
//   // branch, and when.
//   async getGameCardUsageReport(
//     creator: CreatorContext,
//     filters: {
//       cardType?: "master" | "technician" | "soft_play_exit" | "party";
//       cardId?: string;
//       locationId?: string;
//       startDate?: string;
//       endDate?: string;
//       page?: number;
//       pageSize?: number;
//     } = {},
//   ) {
//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const where: any = {
//       tenantId: creator.tenantId,
//       cardType: {
//         [Op.in]: ["master", "technician", "soft_play_exit", "party"],
//       },
//     };
//     if (filters.cardType) where.cardType = filters.cardType;
//     if (filters.cardId) where.cardId = filters.cardId;
//     // FIXED - was new Date(filters.startDate)/new Date(filters.endDate),
//     // parsed in UTC, not IST. For "today" as endDate specifically, this
//     // meant where.createdAt[Op.lte] landed at UTC midnight = 5:30 AM
//     // IST THAT SAME DAY - so every tap recorded after 5:30 AM IST today
//     // (i.e. almost the entire day, for anyone testing in the evening)
//     // was silently excluded from both the summary counts and the row
//     // list. This is the exact bug behind "card tap counts not showing" -
//     // the data was being written fine, just filtered OUT of the report
//     // by a too-early cutoff. Same istStart/istEnd helpers this file
//     // already uses elsewhere (getCardsByPartyLabel, etc.), now applied
//     // here too.
//     if (filters.startDate || filters.endDate) {
//       where.createdAt = {};
//       if (filters.startDate)
//         where.createdAt[Op.gte] = istStart(filters.startDate);
//       if (filters.endDate) where.createdAt[Op.lte] = istEnd(filters.endDate);
//     }

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (
//       filters.locationId &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(filters.locationId))
//     ) {
//       where.locationId = filters.locationId;
//     }

//     // Summary always reflects the FULL filtered range, not just the
//     // current page - same pattern every other report in this
//     // codebase already follows.
//     const allMatching = await WalletTransaction.findAll({ where });
//     const byType = { master: 0, technician: 0, soft_play_exit: 0, party: 0 };
//     for (const t of allMatching) {
//       byType[t.cardType as keyof typeof byType] += 1;
//     }
//     const summary = { totalUses: allMatching.length, byType };

//     const total = allMatching.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));

//     if (total === 0) {
//       return {
//         summary,
//         rows: [],
//         pagination: { total: 0, page, pageSize, totalPages: 1 },
//       };
//     }

//     const { rows: txs } = await WalletTransaction.findAndCountAll({
//       where,
//       include: [
//         {
//           model: Card,
//           attributes: ["id", "rfidUid", "cardType", "partyLabel", "expiresAt"],
//         },
//         { model: Location, attributes: ["id", "name"] },
//         { model: User, as: "cashier", attributes: ["id", "name"] },
//         // NEW - which physical machine this play happened on, so the
//         // report can show a device name + machine number per row.
//         { model: Device, attributes: ["id", "name", "machineNo"] },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//       distinct: true,
//     });

//     const results = txs.map((t: any) => ({
//       id: t.id,
//       cardType: t.cardType,
//       rfidUid: t.Card?.rfidUid ?? null,
//       partyLabel: t.Card?.partyLabel ?? null,
//       branchId: t.locationId,
//       branchName: t.Location?.name ?? null,
//       deviceName: t.Device?.name ?? null, // NEW
//       machineNo: t.Device?.machineNo ?? null, // NEW
//       usedAt: t.createdAt,
//       referenceId: t.referenceId,
//     }));

//     return {
//       summary,
//       rows: results,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
//   // NEW - "how many Party Cards were given out for this package sale."
//   // A simple count + list - lets a manager confirm "10 kids booked,
//   // 10 cards issued" matches, and reprint/reissue a missing one.
//   async getCardsForPackage(creator: CreatorContext, customerPackageId: string) {
//     const cards = await Card.findAll({
//       where: { tenantId: creator.tenantId, customerPackageId },
//       order: [["createdAt", "ASC"]],
//     });
//     return {
//       customerPackageId,
//       totalCards: cards.length,
//       cards: cards.map((c) => this.toSummary(c)),
//     };
//   }
//   // NEW - "kitni cards is party ke liye bani" - queries the
//   // permanent assignment log, NOT the live cards table, so it stays
//   // accurate even after the physical card has since been reused for
//   // a different party or fully decommissioned. Voided rows (a
//   // mistake, corrected via voidPartyCardAssignment below) are
//   // excluded from the count by default, same as isReversed
//   // transactions are already excluded from revenue everywhere else.
//   async getCardsByPartyLabel(
//     creator: CreatorContext,
//     filters: {
//       label: string;
//       locationId?: string;
//       date?: string;
//       includeAllDates?: boolean;
//       includeVoided?: boolean;
//     },
//   ) {
//     const trimmedLabel = filters.label.trim();
//     if (!trimmedLabel) {
//       throw new BadRequestError("A label is required to look up cards");
//     }

//     const where: any = {
//       tenantId: creator.tenantId,
//       partyLabel: trimmedLabel,
//     };
//     if (!filters.includeVoided) {
//       where.isVoided = false;
//     }

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (
//       filters.locationId &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(filters.locationId))
//     ) {
//       where.locationId = filters.locationId;
//     }

//     if (!filters.includeAllDates) {
//       const dateStr = filters.date ?? istTodayISO();
//       const start = istStart(dateStr);
//       const end = istEnd(dateStr);
//       where.createdAt = { [Op.between]: [start, end] };
//     }

//     //   const assignments = await PartyCardAssignment.findAll({
//     //     where,
//     //     order: [["createdAt", "ASC"]],
//     //   });

//     //   return {
//     //     label: trimmedLabel,
//     //     totalCards: assignments.length,
//     //     cards: assignments.map((a) => ({
//     //       id: a.id,
//     //       cardId: a.cardId,
//     //       rfidUid: a.rfidUid,
//     //       partyLabel: a.partyLabel,
//     //       expiresAt: a.expiresAt,
//     //       assignedAt: a.createdAt,
//     //       isVoided: a.isVoided,
//     //       voidReason: a.voidReason,
//     //     })),
//     //   };
//     // }
//     const assignments = await PartyCardAssignment.findAll({
//       where,
//       order: [["createdAt", "ASC"]],
//     });

//     // NEW - the actual fix for "decommissioned status disappears on
//     // reopen". This used to only carry the assignment's OWN history
//     // (label, voided-or-not) - never the physical card's CURRENT
//     // live status. So "is this card decommissioned" had nowhere real
//     // to come from, and the frontend had to track it in throwaway
//     // local state that reset every time the modal was reopened. One
//     // batch lookup of the actual Card rows fixes that permanently.
//     const cardIds = [...new Set(assignments.map((a) => a.cardId))];
//     const liveCards = cardIds.length
//       ? await Card.findAll({
//           where: { id: cardIds, tenantId: creator.tenantId },
//           attributes: ["id", "cardType", "status"],
//         })
//       : [];
//     const liveCardById = new Map(liveCards.map((c) => [c.id, c]));

//     return {
//       label: trimmedLabel,
//       totalCards: assignments.length,
//       cards: assignments.map((a) => {
//         const liveCard = liveCardById.get(a.cardId);
//         return {
//           id: a.id,
//           cardId: a.cardId,
//           rfidUid: a.rfidUid,
//           partyLabel: a.partyLabel,
//           expiresAt: a.expiresAt,
//           assignedAt: a.createdAt,
//           isVoided: a.isVoided,
//           voidReason: a.voidReason,
//           // NEW - the card's REAL current state, straight from the
//           // cards table, not inferred or remembered client-side.
//           isDecommissioned: liveCard ? liveCard.cardType === "customer" : true,
//           liveCardStatus: liveCard?.status ?? null,
//         };
//       }),
//     };
//   }

//   // NEW - marks one assignment as a mistake (an accidental
//   // double-tap, a wrong count) without deleting the row - exactly
//   // the isReversed pattern already used on wallet_transactions. The
//   // physical card itself is untouched here (still active, still
//   // usable) - this only corrects the PARTY BOOKING COUNT. If the
//   // card itself also needs freeing up, decommissionGameCard handles
//   // that separately.
//   async voidPartyCardAssignment(
//     creator: CreatorContext,
//     assignmentId: string,
//     reason: string,
//   ) {
//     const assignment = await PartyCardAssignment.findOne({
//       where: { id: assignmentId, tenantId: creator.tenantId },
//     });
//     if (!assignment) {
//       throw new NotFoundError("Assignment record not found");
//     }
//     await this.assertLocationAllowed(creator, assignment.locationId);

//     if (assignment.isVoided) {
//       throw new BadRequestError("This assignment is already voided");
//     }

//     await assignment.update({
//       isVoided: true,
//       voidedAt: new Date(),
//       voidedBy: creator.userId,
//       voidReason: reason,
//     } as any);

//     return {
//       id: assignment.id,
//       cardId: assignment.cardId,
//       voided: true,
//     };
//   }
//   // NEW - the Game Cards management list. Every master/technician/
//   // soft_play_exit/party card, with its current active entitlements
//   // (which devices, what limit, how many plays used) - this is what
//   // the frontend's "Game Cards" page and its Edit/Reset actions need
//   // to know what to show and pre-fill.
//   async listGameCards(
//     creator: CreatorContext,
//     filters: {
//       cardType?: "master" | "technician" | "soft_play_exit" | "party";
//       locationId?: string;
//       page?: number;
//       pageSize?: number;
//       q?: string; // NEW - part of the card number or the party's name
//       createdFrom?: Date; // NEW - only cards made on/after this moment ("today")
//     } = {},
//   ) {
//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const where: any = {
//       tenantId: creator.tenantId,
//       cardType: {
//         [Op.in]: ["master", "technician", "soft_play_exit", "party"],
//       },
//     };
//     if (filters.cardType) where.cardType = filters.cardType;

//     // NEW - optional search / "made today". Both are additions: with neither
//     // given the query is exactly what it was.
//     const qText = (filters.q ?? "").trim();
//     if (qText.length >= 2) {
//       const like = `%${qText.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
//       where[Op.or as any] = [
//         { rfidUid: { [Op.like]: like } },
//         { partyLabel: { [Op.like]: like } },
//       ];
//     }
//     if (filters.createdFrom && !Number.isNaN(filters.createdFrom.getTime())) {
//       where.createdAt = { [Op.gte]: filters.createdFrom };
//     }

//     if (creator.role !== "tenant_super_admin") {
//       where.issuedLocationId = { [Op.in]: creator.locationIds };
//     }
//     if (
//       filters.locationId &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(filters.locationId))
//     ) {
//       where.issuedLocationId = filters.locationId;
//     }

//     const { rows, count } = await Card.findAndCountAll({
//       where,
//       include: [
//         { model: Location, attributes: ["id", "name"] },
//         {
//           model: CardGameEntitlement,
//           as: "GameEntitlements",
//           where: { isActive: true },
//           required: false,
//           include: [
//             // FIXED - explicit alias required here, matching
//             // cardGameEntitlement.ts's
//             // CardGameEntitlement.belongsTo(Device, { as: "Device" }).
//             // Without it, Sequelize throws "Device is not associated
//             // to CardGameEntitlement!" - a 500 on every call, which
//             // is exactly what showed up as the failing "game-cards"
//             // requests in the network tab.
//             { model: Device, as: "Device", attributes: ["id", "name"] },
//           ],
//         },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//       distinct: true,
//     });

//     const results = rows.map((c: any) => ({
//       id: c.id,
//       rfidUid: c.rfidUid,
//       cardType: c.cardType,
//       status: c.status,
//       partyLabel: c.partyLabel,
//       expiresAt: c.expiresAt,
//       branchId: c.issuedLocationId,
//       branchName: c.Location?.name ?? null,
//       createdAt: c.createdAt,
//       entitlements: (c.GameEntitlements || []).map((e: any) => ({
//         id: e.id,
//         deviceId: e.deviceId,
//         deviceName: e.deviceId
//           ? (e.Device?.name ?? "Unknown device")
//           : "All games",
//         maxPlays: e.maxPlays,
//         playsUsed: e.playsUsed,
//       })),
//     }));

//     return {
//       cards: results,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }
//   // NEW - blocks ANY card (customer or Game Card) so it stops
//   // working immediately, anywhere - critical for a lost/stolen card,
//   // since a Master card in the wrong hands works on every machine.
//   // reason isn't persisted to a DB column (no migration needed) but
//   // is logged via Winston for an audit trail, same as
//   // readerGateway.service.ts's request logging.
//   async blockCard(creator: CreatorContext, cardId: string, reason: string) {
//     const card = await cardRepository.findByIdForTenant(
//       creator.tenantId,
//       cardId,
//     );
//     if (!card) throw new NotFoundError("Card not found");
//     await this.assertLocationAllowed(creator, card.issuedLocationId);
//     if (card.status === "blocked") {
//       throw new BadRequestError("This card is already blocked");
//     }

//     logger.info(`[Card] Blocked`, {
//       cardId,
//       rfidUid: card.rfidUid,
//       cardType: card.cardType,
//       blockedBy: creator.userId,
//       reason,
//     });

//     await cardRepository.updateForTenant(creator.tenantId, cardId, {
//       status: "blocked",
//     } as any);
//     return this.toSummary(card);
//   }

//   // NEW - the undo. Any editing action on a blocked Game Card
//   // (updateGameCardEntitlements, resetPartyCard) already refuses to
//   // run until this is called first.
//   async unblockCard(creator: CreatorContext, cardId: string) {
//     const card = await cardRepository.findByIdForTenant(
//       creator.tenantId,
//       cardId,
//     );
//     if (!card) throw new NotFoundError("Card not found");
//     await this.assertLocationAllowed(creator, card.issuedLocationId);
//     if (card.status !== "blocked") {
//       throw new BadRequestError("This card isn't blocked");
//     }
//     await cardRepository.updateForTenant(creator.tenantId, cardId, {
//       status: "active",
//     } as any);
//     return this.toSummary(card);
//   }

//   // NEW - fully decommissions a Game Card back to a blank,
//   // unassigned card - same RFID, but now reusable for ANYTHING next
//   // (a new customer registration, or a different Game Card type
//   // entirely via issueGameCard's reuse path above). This is the
//   // "delete" a Game Card actually needs - the physical card is real
//   // plastic, so we free it up rather than pretending to erase it.
//   async decommissionGameCard(creator: CreatorContext, cardId: string) {
//     return sequelize.transaction(async (transaction) => {
//       const card = await cardRepository.findByIdForUpdate(
//         creator.tenantId,
//         cardId,
//         transaction,
//       );
//       if (!card) throw new NotFoundError("Card not found");
//       if (card.cardType === "customer") {
//         throw new BadRequestError(
//           "This is already a normal customer card, not a Game Card",
//         );
//       }
//       await this.assertLocationAllowed(creator, card.issuedLocationId);

//       await cardGameEntitlementRepository.deactivateAllForCard(
//         creator.tenantId,
//         cardId,
//         transaction,
//       );

//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         cardId,
//         {
//           cardType: "customer",
//           status: "unassigned",
//           partyLabel: null,
//           expiresAt: null,
//           customerPackageId: null,
//           // FIXED (Phase C) - partyId was never cleared here, same
//           // gap as customerPackageId was before (both link a card
//           // back to "what it was last issued for"). A decommissioned
//           // card still showed up under its OLD party's card list
//           // (getParty()/listParties() query by card.partyId) right up
//           // until it happened to be reissued to a NEW party - at
//           // which point issueGameCardWithinTransaction correctly
//           // overwrites it anyway. In the gap between those two
//           // moments, it was silently still "this party's card" when
//           // it plainly wasn't anymore.
//           partyId: null,
//           assignedAt: null,
//           // FIXED - "decommission" must wipe EVERYTHING the card still
//           // carried: e-tickets and time-play minutes stayed on the card
//           // and were handed to the next customer who got this card.
//           ticketBalance: 0,
//           timePlayBalance: "0.00",
//           // a fresh card has no last tap, no owner, no old expiry and no
//           // link to a previous card
//           customerId: null,
//           lastPunchAt: null,
//           expireDate: null,
//           previousCardId: null,
//         } as any,
//         { transaction },
//       );
//       // a soft-play session left open on this card must not follow it
//       // into its next life
//       try {
//         await sequelize.query(
//           `UPDATE soft_play_sessions SET status = 'checked_out', checked_out_at = NOW()
//             WHERE card_id = :cardId AND tenant_id = :tenantId AND status = 'active'`,
//           {
//             replacements: { cardId, tenantId: creator.tenantId },
//             transaction,
//           },
//         );
//       } catch (e: any) {
//         // table missing in this deployment -> nothing to close
//         if (!/doesn't exist|ER_NO_SUCH_TABLE/i.test(String(e?.message ?? e)))
//           throw e;
//       }

//       return { cardId, rfidUid: card.rfidUid, status: "decommissioned" };
//     });
//   }
//   // NEW - "existing party select karo, ya naya type karo" - distinct
//   // party labels from TODAY (same-day scope, matching
//   // getCardsByPartyLabel's own default), so a manager issuing a
//   // second/third card for an already-running party sees it as a
//   // one-click suggestion instead of having to retype the exact same
//   // label (and risk a typo that would split one party into two
//   // separate counts). Voided assignments are excluded - a voided
//   // label was a mistake, shouldn't be suggested back.
//   async getRecentPartyLabels(
//     creator: CreatorContext,
//     filters: { locationId?: string; date?: string } = {},
//   ) {
//     const where: any = {
//       tenantId: creator.tenantId,
//       isVoided: false,
//       partyLabel: { [Op.ne]: null },
//     };

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (
//       filters.locationId &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(filters.locationId))
//     ) {
//       where.locationId = filters.locationId;
//     }

//     const dateStr = filters.date ?? istTodayISO();
//     const start = istStart(dateStr);
//     const end = istEnd(dateStr);
//     where.createdAt = { [Op.between]: [start, end] };

//     const assignments = await PartyCardAssignment.findAll({
//       where,
//       order: [["createdAt", "DESC"]],
//       attributes: ["partyLabel", "createdAt"],
//     });

//     // Dedupe by label, most-recently-assigned first (assignments are
//     // already DESC-ordered, so the first occurrence of each label is
//     // its most recent one).
//     const seen = new Set<string>();
//     const labels: string[] = [];
//     for (const a of assignments) {
//       if (a.partyLabel && !seen.has(a.partyLabel)) {
//         seen.add(a.partyLabel);
//         labels.push(a.partyLabel);
//       }
//     }

//     return { labels };
//   }
//   // NEW - Game Report: aggregates every paid customer play by device,
//   // answering "which game was played how many times, for how much
//   // revenue." Only cardType: "customer" plays (a Game Card's free
//   // plays go through Game Card Usage Report instead - two genuinely
//   // different questions: "what did we earn" vs "how much wear on
//   // master/party cards").
//   // Game Report: aggregates every paid customer play by device,
//   // answering "which game was played how many times, for how much
//   // revenue." Scoped to cardType: "customer" only - a Game Card's
//   // free plays (master/technician/party) go through
//   // getGameCardUsageReport() instead, since "what did we earn" and
//   // "how much wear on comp cards" are genuinely different questions.
//   //
//   // Pagination is applied over the AGGREGATED device list, not raw
//   // transactions - GROUP BY deviceId bounds this array by device
//   // count (tens, not thousands), so slicing in memory after one
//   // query is both correct and cheap. Still paginated so a tenant
//   // with a large multi-branch floor gets real pages on the frontend
//   // table rather than one unbounded list.
//   // Game Report: aggregates every paid customer play by device,
//   // answering "which game was played how many times, for how much
//   // revenue." Follows the same fetch-then-aggregate-in-JS pattern
//   // report.service.ts already uses throughout (getCustomerActivityReport,
//   // getPaymentReport's byTender) rather than a SQL GROUP BY - simpler,
//   // consistent with the rest of this codebase, and avoids Sequelize's
//   // GROUP BY/fn() quirks entirely.
//   async getGameReport(
//     creator: CreatorContext,
//     filters: {
//       startDate?: string;
//       endDate?: string;
//       locationId?: string;
//       page?: number;
//       pageSize?: number;
//       // NEW - lets a caller ask for ONLY one ticket type's own report
//       // (e.g. "just physical tickets for the inventory count" or
//       // "just gifts for this month") instead of always getting the
//       // combined breakdown. 0=E-ticket, 1=Physical ticket, 2=Gift.
//       // Deliberately does NOT filter totalPlays/totalRevenue below -
//       // those are per-device GAMEPLAY stats (every play, ticket or
//       // no ticket) and stay the same regardless of this filter; only
//       // the ticket counts (eTicketsWon/physicalTicketsWon/giftsWon,
//       // totalTicketsWon, ticketWinEvents and their summary totals)
//       // are restricted to the requested type.
//       ticketType?: 0 | 1 | 2;
//     } = {},
//   ) {
//     if (
//       filters.locationId &&
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(filters.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only view the game report for your own branch",
//       );
//     }

//     if (
//       filters.ticketType !== undefined &&
//       ![0, 1, 2].includes(filters.ticketType)
//     ) {
//       throw new BadRequestError(
//         "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
//       );
//     }

//     const where: any = {
//       tenantId: creator.tenantId,
//       type: "deduct",
//       cardType: "customer",
//       deviceId: { [Op.ne]: null },
//     };

//     if (filters.startDate || filters.endDate) {
//       where.createdAt = {};
//       if (filters.startDate) {
//         where.createdAt[Op.gte] = istStart(filters.startDate);
//       }
//       if (filters.endDate) {
//         where.createdAt[Op.lte] = istEnd(filters.endDate);
//       }
//     }

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const txs = await WalletTransaction.findAll({ where });

//     // NEW - ticket data now comes from device_ticket_events, NOT
//     // wallet_transactions. That table's cardId column is NOT NULL,
//     // so it could only ever hold a WIN_TICKETS event that had a card
//     // attached - per the vendor's own T12A/P08A HTTP API doc (section
//     // 3.6), a PHYSICAL ticket machine (ticketType=1) sends NO cardNo
//     // at all BY DESIGN (the paper ticket itself is the reward - nothing
//     // to credit to a wallet at that step), so every physical-ticket
//     // win was previously invisible to this report entirely - not
//     // wrong data, MISSING data. device_ticket_events (see its own
//     // model comment) logs EVERY WIN_TICKETS call unconditionally,
//     // card or no card, and is now the single source of truth for "how
//     // many tickets has this machine dispensed."
//     const ticketWhere: any = { tenantId: creator.tenantId };
//     if (where.createdAt) ticketWhere.createdAt = where.createdAt;
//     if (where.locationId) ticketWhere.locationId = where.locationId;
//     // NEW - the dedicated single-type report filter (see the
//     // ticketType param's own comment above). Restricts which
//     // device_ticket_events rows are fetched at all, so every count
//     // derived from ticketEvents below (per-device and summary) ends
//     // up being that one type's own report.
//     if (filters.ticketType !== undefined) {
//       ticketWhere.ticketType = filters.ticketType;
//     }
//     const ticketEvents = await DeviceTicketEvent.findAll({
//       where: ticketWhere,
//     });

//     if (txs.length === 0 && ticketEvents.length === 0) {
//       return {
//         summary: {
//           totalPlays: 0,
//           totalRevenue: 0,
//           totalDevices: 0,
//           totalTicketsWon: 0,
//           // NEW - keep this empty-case shape consistent with the main
//           // return path below, which now also reports per-type
//           // (e-ticket/physical/gift) totals.
//           totalETicketsWon: 0,
//           totalPhysicalTicketsWon: 0,
//           totalGiftsWon: 0,
//           // NEW - keep the empty-case shape consistent with the
//           // ticket/gift-event-count and average fields added to the
//           // main return path below.
//           totalTicketWinEvents: 0,
//           totalGiftWinEvents: 0,
//           avgTicketsPerWin: 0,
//           avgGiftsPerWin: 0,
//         },
//         games: [],
//         pagination: {
//           total: 0,
//           page: 1,
//           pageSize: filters.pageSize ?? 25,
//           totalPages: 1,
//         },
//       };
//     }

//     const deviceIds = [
//       ...new Set([
//         ...txs.map((t) => t.deviceId),
//         ...ticketEvents.map((t) => t.deviceId),
//       ]),
//     ] as string[];
//     // FIXED - every other device lookup in this file scopes by
//     // tenantId; this one didn't. Not exploitable today (deviceIds
//     // comes from already tenant-filtered rows above), but it's the
//     // one inconsistency in an otherwise tenant-scoped file.
//     const devices = await Device.findAll({
//       where: { id: { [Op.in]: deviceIds }, tenantId: creator.tenantId },
//       attributes: ["id", "name", "machineNo"],
//     });
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const groups = new Map<
//       string,
//       {
//         totalPlays: number;
//         totalRevenue: number;
//         cardIds: Set<string>;
//         // FIXED - this used to be the SUM of e-tickets + physical
//         // tickets + gifts, which silently blended two different kinds
//         // of reward into one "tickets won" number (a gift is not a
//         // ticket). It is now ONLY e-tickets + physical tickets.
//         // Gifts are reported purely through giftsWon below and are
//         // never added in here.
//         totalTicketsWon: number;
//         // FIXED - this used to count every ticket_event row
//         // regardless of type (ticket OR gift), which made
//         // avgTicketsPerEvent (totalTicketsWon / ticketWinEvents) an
//         // average across mixed event types. Now counts ONLY
//         // ticketType 0/1 events, so it pairs correctly with
//         // totalTicketsWon above.
//         ticketWinEvents: number;
//         // NEW - the gift-only counterpart to ticketWinEvents, so
//         // gifts get their own average instead of being folded into
//         // the ticket average.
//         giftWinEvents: number;
//         // NEW - per-device, per-ticketType breakdown (Ver23 vendor
//         // doc adds ticketType=2 "Gift" alongside the existing 0=
//         // E-ticket/1=Physical). Tracked separately so this report can
//         // answer "how many PHYSICAL tickets did THIS machine
//         // dispense" and "how many GIFTS did THIS machine give out" on
//         // their own - the actual numbers needed to restock ticket
//         // paper / prize inventory per machine, which a single mixed
//         // total could never show.
//         eTicketsWon: number;
//         physicalTicketsWon: number;
//         giftsWon: number;
//       }
//     >();
//     const getOrCreate = (deviceId: string) => {
//       if (!groups.has(deviceId)) {
//         groups.set(deviceId, {
//           totalPlays: 0,
//           totalRevenue: 0,
//           cardIds: new Set(),
//           totalTicketsWon: 0,
//           ticketWinEvents: 0,
//           giftWinEvents: 0,
//           eTicketsWon: 0,
//           physicalTicketsWon: 0,
//           giftsWon: 0,
//         });
//       }
//       return groups.get(deviceId)!;
//     };
//     for (const t of txs) {
//       const g = getOrCreate(t.deviceId as string);
//       g.totalPlays += 1;
//       g.totalRevenue += parseFloat(t.finalAmount || "0");
//       g.cardIds.add(t.cardId);
//     }
//     for (const t of ticketEvents) {
//       const g = getOrCreate(t.deviceId);
//       // ticketsWon is whatever THAT ONE WIN_TICKETS call reported -
//       // per the vendor's own API doc, one call = one complete payout
//       // event (requestId "auto-increments by 1 after each ticket
//       // payout"), carrying the FULL count for that payout (e.g. 25),
//       // not one call per individual physical ticket. So
//       // ticketWinEvents and totalTicketsWon are NOT expected to be
//       // equal in normal operation - avgTicketsPerEvent below (total ÷
//       // events) is the actual useful number, and it can legitimately
//       // be anything (5, 25, 100...) depending on how that machine's
//       // games pay out.
//       // FIXED - gifts (ticketType 2) are tracked ONLY in giftsWon /
//       // giftWinEvents below, never added into totalTicketsWon /
//       // ticketWinEvents. Some games pay no gifts at all, some pay no
//       // tickets at all - keeping the two totals separate lets both
//       // cases show correctly instead of one masking the other.
//       if (t.ticketType === 0 || t.ticketType === 1) {
//         g.totalTicketsWon += t.ticketsWon ?? 0;
//         g.ticketWinEvents += 1;
//       } else if (t.ticketType === 2) {
//         g.giftWinEvents += 1;
//       }
//       // NEW - the same count, split out by ticketType. An event's
//       // ticketType is always exactly one of 0/1/2 (DeviceTicketEvent's
//       // own TINYINT column, defaultValue 1), so exactly one of these
//       // three increments per event - eTicketsWon +
//       // physicalTicketsWon always equals totalTicketsWon, and
//       // giftsWon is tracked fully separately.
//       if (t.ticketType === 0) g.eTicketsWon += t.ticketsWon ?? 0;
//       else if (t.ticketType === 1) g.physicalTicketsWon += t.ticketsWon ?? 0;
//       else if (t.ticketType === 2) g.giftsWon += t.ticketsWon ?? 0;
//     }

//     const allGames = [...groups.entries()]
//       .map(([deviceId, g]) => {
//         const device = deviceMap.get(deviceId);
//         return {
//           deviceId,
//           deviceName: device?.name ?? "Unknown device",
//           machineNo: device?.machineNo ?? null,
//           totalPlays: g.totalPlays,
//           totalRevenue: Number(g.totalRevenue.toFixed(2)),
//           uniqueCards: g.cardIds.size,
//           // FIXED - totalTicketsWon is now ticket-only (e+physical);
//           // gifts never get folded in here. ticketWinEvents is now
//           // the matching ticket-only event count.
//           totalTicketsWon: g.totalTicketsWon,
//           ticketWinEvents: g.ticketWinEvents,
//           // NEW - the gift-only event count, so the frontend can show
//           // a gift average without mixing it with the ticket average.
//           giftWinEvents: g.giftWinEvents,
//           // NEW - per-device breakdown by ticketType, for inventory:
//           // exactly how many physical tickets and how many gifts THIS
//           // machine has dispensed, separate from e-tickets (which
//           // never leave the digital wallet at all).
//           eTicketsWon: g.eTicketsWon,
//           physicalTicketsWon: g.physicalTicketsWon,
//           giftsWon: g.giftsWon,
//           // NEW - "on average, how many tickets does this specific
//           // machine give per win" - the number that actually answers
//           // "is this machine behaving normally compared to the
//           // others", which neither totalTicketsWon nor ticketWinEvents
//           // alone can show (a busy machine naturally has a bigger
//           // total without being more generous per win). 0 events is
//           // 0, not a divide-by-zero NaN. FIXED - this is now a pure
//           // ticket-only average (gifts no longer blend into it).
//           avgTicketsPerEvent:
//             g.ticketWinEvents > 0
//               ? Number((g.totalTicketsWon / g.ticketWinEvents).toFixed(2))
//               : 0,
//           // NEW - the gift-only counterpart. Some games pay no gifts
//           // at all, which correctly shows as 0 here rather than being
//           // invisible inside a blended average.
//           avgGiftsPerEvent:
//             g.giftWinEvents > 0
//               ? Number((g.giftsWon / g.giftWinEvents).toFixed(2))
//               : 0,
//         };
//       })
//       .sort((a, b) => b.totalPlays - a.totalPlays);

//     const page =
//       filters.page && filters.page > 0 ? Math.floor(filters.page) : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0
//         ? Math.min(Math.floor(filters.pageSize), 200)
//         : 25;
//     const total = allGames.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const games = allGames.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalPlays: allGames.reduce((sum, g) => sum + g.totalPlays, 0),
//         totalRevenue: Number(
//           allGames.reduce((sum, g) => sum + g.totalRevenue, 0).toFixed(2),
//         ),
//         totalDevices: allGames.length,
//         // FIXED - tenant-wide totalTicketsWon is now ticket-only
//         // (e+physical). Gifts are reported purely via totalGiftsWon
//         // below and are never summed in here anymore.
//         totalTicketsWon: allGames.reduce(
//           (sum, g) => sum + g.totalTicketsWon,
//           0,
//         ),
//         // NEW - tenant-wide totals by ticketType, for inventory at a
//         // glance across every machine (not just per-device). Always
//         // sums to totalTicketsWon above.
//         totalETicketsWon: allGames.reduce((sum, g) => sum + g.eTicketsWon, 0),
//         totalPhysicalTicketsWon: allGames.reduce(
//           (sum, g) => sum + g.physicalTicketsWon,
//           0,
//         ),
//         totalGiftsWon: allGames.reduce((sum, g) => sum + g.giftsWon, 0),
//         // FIXED - tenant-wide "ticket win events" count is now
//         // ticket-only (type 0/1), matching totalTicketsWon above.
//         totalTicketWinEvents: allGames.reduce(
//           (sum, g) => sum + g.ticketWinEvents,
//           0,
//         ),
//         // NEW - the gift-only counterpart, so the frontend can show
//         // an overall gift average without mixing it with the ticket
//         // average.
//         totalGiftWinEvents: allGames.reduce(
//           (sum, g) => sum + g.giftWinEvents,
//           0,
//         ),
//         // NEW - tenant-wide ticket-only average (total tickets ÷
//         // ticket events), computed from the ticket-only figures above
//         // rather than any blended total.
//         avgTicketsPerWin: (() => {
//           const events = allGames.reduce(
//             (sum, g) => sum + g.ticketWinEvents,
//             0,
//           );
//           const tickets = allGames.reduce(
//             (sum, g) => sum + g.totalTicketsWon,
//             0,
//           );
//           return events > 0 ? Number((tickets / events).toFixed(2)) : 0;
//         })(),
//         // NEW - the gift-only counterpart average, kept fully
//         // separate from avgTicketsPerWin above.
//         avgGiftsPerWin: (() => {
//           const events = allGames.reduce((sum, g) => sum + g.giftWinEvents, 0);
//           const gifts = allGames.reduce((sum, g) => sum + g.giftsWon, 0);
//           return events > 0 ? Number((gifts / events).toFixed(2)) : 0;
//         })(),
//       },
//       games,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // Customer Game Summary: per-device play breakdown for ONE card.
//   // Same fetch-then-aggregate-in-JS pattern as getGameReport above.
//   async getCardGameSummary(
//     creator: CreatorContext,
//     cardId: string,
//     filters: {
//       startDate?: string;
//       endDate?: string;
//       // NEW - playHistory below has no date-range scoping of its own
//       // when startDate/endDate are both omitted ("All Time") - a card
//       // that's been played thousands of times would otherwise return
//       // every single play in one response. This caps how many of the
//       // newest rows are actually returned; playHistoryTotal (added to
//       // the response below) tells the frontend the real total so it
//       // can offer "load more" instead of silently truncating with no
//       // indication anything was cut.
//       playHistoryLimit?: number;
//     } = {},
//   ) {
//     const card = await cardRepository.findByIdForTenant(
//       creator.tenantId,
//       cardId,
//     );
//     if (!card) {
//       throw new NotFoundError("Card not found");
//     }

//     const where: any = {
//       tenantId: creator.tenantId,
//       cardId,
//       type: "deduct",
//       deviceId: { [Op.ne]: null },
//     };

//     if (filters.startDate || filters.endDate) {
//       where.createdAt = {};
//       if (filters.startDate) {
//         where.createdAt[Op.gte] = istStart(filters.startDate);
//       }
//       if (filters.endDate) {
//         where.createdAt[Op.lte] = istEnd(filters.endDate);
//       }
//     }

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }

//     const txs = await WalletTransaction.findAll({ where });

//     // NEW - the per-device aggregate above (playCount/totalSpent/
//     // lastPlayedAt) stays exactly as it was - the user explicitly
//     // wants to KEEP it. This is an ADDITIONAL query, for the new
//     // detailed play-by-play history: every individual e-ticket win
//     // credited to THIS card (type "ticket_credit", which always
//     // carries a deviceId per the readerGateway crediting path - see
//     // that file's WIN_TICKETS handler), so each play row below can
//     // show "this specific play won N e-tickets" when one happened.
//     // Physical tickets/gifts are NEVER attributable to a card - the
//     // device only sends a cardNo for E-ticket wins (ticketType=0);
//     // physical/gift wins (ticketType=1/2) arrive with no cardNo at
//     // all per the vendor's own protocol doc, so they can only ever
//     // show up in the tenant/branch-wide Game Report, never here.
//     const creditWhere: any = {
//       tenantId: creator.tenantId,
//       cardId,
//       type: "ticket_credit",
//       deviceId: { [Op.ne]: null },
//     };
//     if (where.createdAt) creditWhere.createdAt = where.createdAt;
//     if (where.locationId) creditWhere.locationId = where.locationId;
//     const ticketCredits = await WalletTransaction.findAll({
//       where: creditWhere,
//     });

//     if (txs.length === 0 && ticketCredits.length === 0) {
//       return {
//         cardId,
//         rfidUid: card.rfidUid,
//         totalPlays: 0,
//         uniqueGames: 0,
//         games: [],
//         // NEW - empty-case shape for the new detailed history, kept
//         // consistent with the populated path below.
//         playHistory: [],
//         playHistoryTotal: 0,
//       };
//     }

//     const deviceIds = [
//       ...new Set([
//         ...txs.map((t) => t.deviceId),
//         ...ticketCredits.map((t) => t.deviceId),
//       ]),
//     ] as string[];
//     // FIXED - every other device lookup in this file scopes by
//     // tenantId; this one didn't. Not exploitable today (deviceIds
//     // comes from already tenant-filtered rows above), but it's the
//     // one inconsistency in an otherwise tenant-scoped file.
//     const devices = await Device.findAll({
//       where: { id: { [Op.in]: deviceIds }, tenantId: creator.tenantId },
//       attributes: ["id", "name", "machineNo"],
//     });
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const groups = new Map<
//       string,
//       { playCount: number; totalSpent: number; lastPlayedAt: Date }
//     >();
//     for (const t of txs) {
//       const deviceId = t.deviceId as string;
//       if (!groups.has(deviceId)) {
//         groups.set(deviceId, {
//           playCount: 0,
//           totalSpent: 0,
//           lastPlayedAt: t.createdAt,
//         });
//       }
//       const g = groups.get(deviceId)!;
//       g.playCount += 1;
//       g.totalSpent += parseFloat(t.finalAmount || "0");
//       if (new Date(t.createdAt) > new Date(g.lastPlayedAt)) {
//         g.lastPlayedAt = t.createdAt;
//       }
//     }

//     const games = [...groups.entries()]
//       .map(([deviceId, g]) => {
//         const device = deviceMap.get(deviceId);
//         return {
//           deviceId,
//           deviceName: device?.name ?? "Unknown device",
//           machineNo: device?.machineNo ?? null,
//           playCount: g.playCount,
//           totalSpent: Number(g.totalSpent.toFixed(2)),
//           lastPlayedAt: g.lastPlayedAt,
//         };
//       })
//       .sort((a, b) => b.playCount - a.playCount);

//     // NEW - detailed, timestamped history of every individual play by
//     // this card: "5 tap kiye to kaunsa tap kitne baje hua" - every
//     // single play, with its own exact time, device and amount, plus
//     // the e-ticket win on that specific play if one happened. Each
//     // "deduct" transaction is one play; if an e-ticket win was
//     // credited on the SAME device within a few seconds (the win is
//     // logged as a separate WalletTransaction row right after the
//     // deduct, by the same WIN_TICKETS call), that win's ticket count
//     // is attached to the play row it belongs to instead of appearing
//     // as a disconnected second line. Any ticket_credit rows that can't
//     // be matched to a play this way (e.g. the matching deduct fell
//     // outside the requested date range) are still included as their
//     // own rows, so no e-ticket win is ever silently dropped from the
//     // history.
//     const creditsByDevice = new Map<string, typeof ticketCredits>();
//     for (const c of ticketCredits) {
//       const list = creditsByDevice.get(c.deviceId as string) ?? [];
//       list.push(c);
//       creditsByDevice.set(c.deviceId as string, list);
//     }
//     const usedCreditIds = new Set<string>();
//     const playHistory: Array<{
//       playedAt: Date;
//       deviceId: string;
//       deviceName: string;
//       machineNo: string | null;
//       amountSpent: number;
//       eTicketsWon: number;
//     }> = [];
//     for (const t of txs) {
//       const deviceId = t.deviceId as string;
//       const device = deviceMap.get(deviceId);
//       // A win is credited by the SAME WIN_TICKETS call that follows
//       // this play's deduction, so it lands within a few seconds of
//       // it - matching the closest not-yet-used credit on the same
//       // device within a short window is far more reliable than
//       // assuming array order, since the two queries are independent.
//       const candidates = (creditsByDevice.get(deviceId) ?? []).filter(
//         (c) => !usedCreditIds.has(c.id),
//       );
//       let eTicketsWon = 0;
//       if (candidates.length > 0) {
//         const playTime = new Date(t.createdAt).getTime();
//         let best: (typeof candidates)[number] | null = null;
//         let bestDiff = Infinity;
//         for (const c of candidates) {
//           const diff = Math.abs(new Date(c.createdAt).getTime() - playTime);
//           // 30s is comfortably wider than a single WIN_TICKETS call's
//           // round trip after the deduct, while still being far too
//           // narrow to accidentally match a different play.
//           if (diff <= 30000 && diff < bestDiff) {
//             best = c;
//             bestDiff = diff;
//           }
//         }
//         if (best) {
//           eTicketsWon = best.amountTickets ?? 0;
//           usedCreditIds.add(best.id);
//         }
//       }
//       playHistory.push({
//         playedAt: t.createdAt,
//         deviceId,
//         deviceName: device?.name ?? "Unknown device",
//         machineNo: device?.machineNo ?? null,
//         amountSpent: Number(parseFloat(t.finalAmount || "0").toFixed(2)),
//         eTicketsWon,
//       });
//     }
//     // Any ticket_credit rows that didn't match a play (deduct fell
//     // outside the filtered date range, etc.) still get their own row
//     // rather than being dropped.
//     for (const c of ticketCredits) {
//       if (usedCreditIds.has(c.id)) continue;
//       const deviceId = c.deviceId as string;
//       const device = deviceMap.get(deviceId);
//       playHistory.push({
//         playedAt: c.createdAt,
//         deviceId,
//         deviceName: device?.name ?? "Unknown device",
//         machineNo: device?.machineNo ?? null,
//         amountSpent: 0,
//         eTicketsWon: c.amountTickets ?? 0,
//       });
//     }
//     playHistory.sort(
//       (a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime(),
//     );

//     // NEW - cap the response to the most recent N plays (default 100,
//     // capped at 500 even if a caller asks for more, same ceiling
//     // pattern as getGameReport's own pageSize clamp above). The full
//     // (pre-cap) count is returned separately as playHistoryTotal, so
//     // the frontend can show "showing latest 100 of 1,452 plays" and a
//     // "load more" control instead of either dumping everything at
//     // once or silently hiding how much was cut.
//     const playHistoryTotal = playHistory.length;
//     const playHistoryLimit = Math.min(
//       filters.playHistoryLimit && filters.playHistoryLimit > 0
//         ? Math.floor(filters.playHistoryLimit)
//         : 100,
//       500,
//     );
//     const limitedPlayHistory = playHistory.slice(0, playHistoryLimit);

//     return {
//       cardId,
//       rfidUid: card.rfidUid,
//       totalPlays: games.reduce((sum, g) => sum + g.playCount, 0),
//       uniqueGames: games.length,
//       games,
//       // NEW - the detailed play-by-play history, newest first, capped
//       // at playHistoryLimit (see above). Physical ticket/gift wins
//       // are never included here - the hardware never sends a cardNo
//       // for those (ticketType=1/2), so there is no way to ever know
//       // which customer won them. Only E-ticket wins (ticketType=0)
//       // can be tied to a card, which is exactly what eTicketsWon on
//       // each row reflects.
//       playHistory: limitedPlayHistory,
//       // NEW - the real total before capping, so the frontend knows
//       // whether there's more to load.
//       playHistoryTotal,
//     };
//   }
// }

// export default new CardService();

// export default new CardService();
import { Transaction, Op, QueryTypes } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import cardRepository from "../repositories/card.repository";
import customerRepository from "../repositories/customer.repository";
import cardResetLogRepository from "../repositories/cardResetLog.repository";
import cardReissueRepository from "../repositories/cardReissue.repository";
import paymentSplitRepository from "../repositories/paymentSplit.repository";
import { LocationRepository } from "../repositories/location.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import packageRepository from "../repositories/package.repository";
// NEW (Phase A)
import couponService from "./coupon.service";
import couponRedemptionRepository from "../repositories/couponRedemption.repository";
import locationReceiptSettingsService from "./locationReceiptSettings.service";
// NEW (Card Categories, final phase) - every place a physical card
// actually leaves or returns to the pool (issueCard, registerCustomer-
// WithCard, migrateLegacyCustomer, reissueCard crediting out; resetCard,
// recycleLostCard, mergeCards crediting back in) now goes through this
// instead of reserveCardStockWithinTransaction's old generic
// inventory_items.is_card_stock pool - see that method's own comment
// below for why it's kept but no longer called.
import cardCategoryService from "./cardCategory.service";
import Tenant from "../db/models/tenant";
import {
  IssueCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
  MergeCardsDTO,
} from "../dto/card.dto";
import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
import {
  IssueGameCardDTO,
  UpdateGameCardEntitlementsDTO,
  ResetPartyCardDTO,
} from "../dto/card.dto";
// import { MigrateLegacyCustomerDTO } from "../dto/migrateCustomer.dto";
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
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Card from "../db/models/card";
import WalletTransaction from "../db/models/walletTransaction";
import InventoryItem from "../db/models/inventoryItem";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import vipService from "./vip.service";
import CardResetLog from "../db/models/cardResetingLog";
import CardReissue from "../db/models/cardReissue";
import User from "../db/models/user";
import sequelize from "../db/models/sequelize";
import CardGameEntitlement from "../db/models/cardEntitlement";
import Device from "../db/models/device";
import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
import CustomerPackage from "../db/models/customerPackage";
import DeviceTicketEvent from "../db/models/deviceTicketEvent";
import logger from "../config/logger.config";
import { istTodayISO, istStart, istEnd } from "../utils/date.util";
import cardRefundService from "./cardRefund.service";
import PartyCardAssignment from "../db/models/partyCardAssignment";
import legacyMigrationService, {
  PreparedMigration,
} from "./legacyMigration.service";
import {
  LegacyManualDTO,
  LegacyAdditionalDTO,
} from "../dto/legacyMigration.dto";

import {
  Viewer,
  filterVisible,
  assertRechargePairing,
} from "./customerVisibility";

const locationRepository = new LocationRepository();
interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class CardService {
  private static readonly CREDIT_TYPES = new Set([
    "recharge",
    "refund",
    "adjustment",
    "ticket_credit",
    // NEW - a legacy migration / card merge CREDITS the card, so reversing
    // it must DEDUCT. Without these two the reversal added the amount again.
    "migration_credit",
    "merge_credit",
  ]);

  async lookupByRfid(tenantId: string, rfidUid: string, viewer?: Viewer) {
    const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
    if (!card) {
      throw new NotFoundError("No card registered for this RFID yet");
    }
    // Private-branch rule: a private branch's customer card is invisible to
    // other branches (looks exactly like "not registered"). No-op otherwise.
    if (viewer && card.customerId) {
      const owner = await Customer.findOne({
        where: { id: card.customerId, tenantId },
        attributes: ["id", "locationId"],
      });
      if (owner) {
        const visible = await filterVisible(
          viewer,
          [owner],
          (c) => c.locationId,
          (c) => c.id,
        );
        if (visible.length === 0) {
          throw new NotFoundError("No card registered for this RFID yet");
        }
      }
    }
    return this.enrichWithCustomerAndLocation(tenantId, card);
  }

  // ══════════════════════════════════════════════════════════════
  // NEW - "Find a customer" (F2 / TapLookupModal) was tap-only: the
  // only way in was the RFID of the card physically in hand. That's
  // fine for a recharge, but makes no sense for the one case where a
  // customer genuinely CAN'T tap - a LOST card, which is exactly when
  // a reissue is needed. This is the search path behind that: name,
  // phone, or a partial RFID, same shape as lookupByRfid's single
  // result (toSummary + customerName/customerPhone/isVip/
  // locationId/locationName), just returned as a short LIST so the
  // frontend can show every matching card as its own row - which also
  // naturally covers "this customer has 4 cards, which one?" without
  // any extra logic: each card is its own row, so the cashier picks
  // the right one directly rather than being asked to disambiguate
  // first.
  //
  // Deliberately prefix-matched (LIKE 'query%'), not substring
  // (LIKE '%query%'): customers' own /customers/search endpoint uses
  // a leading wildcard, which can't use an index at all - a full
  // table scan on every keystroke. This is meant to be hit live,
  // search-as-you-type, from the POS till, so it's built to actually
  // use the composite (tenant_id, name) / (tenant_id, phone) indexes
  // already on the customers table (see the create-customers
  // migration) - a plain prefix match is also just how a cashier
  // naturally searches anyway (first few letters of a name, first
  // few digits of a phone number).
  // CHANGED (multi-branch) - this is the cashier's F2 "find a
  // customer/card" POS search, not an admin report, so it is now
  // tenant-wide for every role: a card issued at any branch can be
  // found and served from any other branch. locationId/locationName
  // are still returned below so the frontend can show "Home: <branch>"
  // on a cross-branch result - this is a display concern, not an
  // access restriction.
  async searchCardsForPos(creator: CreatorContext, rawQuery: string) {
    const q = (rawQuery ?? "").trim();
    if (q.length < 2) return [];

    const cardWhere: any = {
      tenantId: creator.tenantId,
      cardType: "customer",
    };
    cardWhere[Op.or as any] = [
      { rfidUid: { [Op.like]: `${q}%` } },
      { "$Customer.name$": { [Op.like]: `${q}%` } },
      { "$Customer.phone$": { [Op.like]: `${q}%` } },
    ];

    const cards = await Card.findAll({
      where: cardWhere,
      include: [
        { model: Customer, required: false },
        { model: Location, required: false },
      ],
      order: [["lastPunchAt", "DESC"]],
      limit: 8,
      subQuery: false,
    });

    const visibleCards = await filterVisible(
      creator,
      cards as any[],
      (card: any) => card.Customer?.locationId,
      (card: any) => card.customerId,
    );

    return visibleCards.map((card: any) => ({
      ...this.toSummary(card),
      customerName: card.Customer?.name ?? null,
      customerPhone: card.Customer?.phone ?? null,
      isVip: card.Customer?.isVip ?? false,
      locationId: card.issuedLocationId,
      locationName: card.Location?.name ?? null,
    }));
  }

  // ══════════════════════════════════════════════════════════════
  // NEW - Card Merge. One customer ends up with several cards over
  // time (a reissue that didn't clean up the old one, a duplicate
  // registration, a legacy migration alongside a newer card) and the
  // business wants them combined into ONE card: every balance
  // (main/bonus/tickets/play-time) added onto a single surviving
  // card, and every other card reset so it disappears from the app
  // as an active card - same "detach + zero + unassigned" meaning
  // resetCard() above already uses, just applied to several cards at
  // once and WITHOUT resetCard's "customer relocated" side effect of
  // soft-deleting the customer record (the customer isn't going
  // anywhere here - only their duplicate cards are).
  //
  // Deliberately its own method rather than looping resetCard() +
  // rechargeCard(): it needs all source cards locked and zeroed AND
  // the target credited as ONE atomic transaction (a crash halfway
  // through must not leave balance sitting on neither card), and it
  // needs a single merge_credit WalletTransaction recording the
  // combined total, not one recharge-shaped entry per source card
  // (which would also wrongly count as revenue).
  async mergeCards(creator: CreatorContext, data: MergeCardsDTO) {
    const { targetCardId, sourceCardIds } = data;

    if (sourceCardIds.includes(targetCardId)) {
      throw new BadRequestError(
        "The surviving card can't also be one of the cards being merged away",
      );
    }
    // De-dupe defensively - the frontend shouldn't send the same card
    // twice, but this must still behave correctly (not double-count
    // a balance) if it somehow does.
    const uniqueSourceIds = [...new Set(sourceCardIds)];

    return sequelize.transaction(async (transaction) => {
      const target = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        targetCardId,
        transaction,
      );
      if (!target) throw new NotFoundError("Surviving card not found");
      if (target.cardType !== "customer") {
        throw new BadRequestError("Only customer cards can be merged");
      }
      if (target.status !== "active") {
        throw new BadRequestError(
          "The surviving card must be active to receive the merged balance",
        );
      }
      if (!target.customerId) {
        throw new BadRequestError("The surviving card has no customer on it");
      }
      await this.assertLocationAllowed(creator, target.issuedLocationId);

      let addMain = 0;
      let addBonus = 0;
      let addTickets = 0;
      let addTimePlay = 0;
      const mergedCardIds: string[] = [];
      const mergedRfids: string[] = [];

      for (const sourceId of uniqueSourceIds) {
        const source = await cardRepository.findByIdForUpdate(
          creator.tenantId,
          sourceId,
          transaction,
        );
        if (!source) throw new NotFoundError(`Card ${sourceId} not found`);
        if (source.cardType !== "customer") {
          throw new BadRequestError("Only customer cards can be merged");
        }
        if (source.customerId !== target.customerId) {
          throw new BadRequestError(
            "All cards being merged away must belong to the same customer as the surviving card",
          );
        }
        if (source.status === "unassigned") {
          throw new BadRequestError(
            `Card ${source.rfidUid} is already unassigned - nothing to merge`,
          );
        }

        addMain += parseFloat(source.mainBalance);
        addBonus += parseFloat(source.bonusBalance);
        addTickets += source.ticketBalance;
        addTimePlay += parseFloat(source.timePlayBalance);
        mergedCardIds.push(source.id);
        mergedRfids.push(source.rfidUid);

        // Same shape resetCard() already uses to retire a card -
        // detach from the customer, zero every balance, mark
        // unassigned - just without resetCard's extra step of
        // soft-deleting the customer record, since the customer here
        // is staying, not leaving.
        await source.update(
          {
            customerId: null,
            mainBalance: "0.00",
            bonusBalance: "0.00",
            ticketBalance: 0,
            timePlayBalance: "0.00",
            status: "unassigned",
            assignedAt: null,
            previousCardId: null,
          } as any,
          { transaction },
        );

        // NEW (Card Categories, final phase) - this source card is now
        // sitting unassigned, physically back in hand and unused (its
        // balance moved to target, not spent) - exactly the same
        // "returning to the pool" case resetCard/recycleLostCard credit
        // back, so its own category's stock goes back up by 1 too.
        await cardCategoryService.releaseStockWithinTransaction(
          creator.tenantId,
          source.issuedLocationId,
          source.categoryId,
          transaction,
        );
      }

      const newMain = (parseFloat(target.mainBalance) + addMain).toFixed(2);
      const newBonus = (parseFloat(target.bonusBalance) + addBonus).toFixed(2);
      const newTickets = target.ticketBalance + addTickets;
      const newTimePlay = (
        parseFloat(target.timePlayBalance) + addTimePlay
      ).toFixed(2);

      await target.update(
        {
          mainBalance: newMain,
          bonusBalance: newBonus,
          ticketBalance: newTickets,
          timePlayBalance: newTimePlay,
        } as any,
        { transaction },
      );

      // Only write the audit transaction if something actually moved -
      // merging in an already-zero-balance card still retires it, but
      // doesn't need an empty "credited ₹0" row cluttering the card's
      // history.
      if (addMain > 0 || addBonus > 0 || addTickets > 0) {
        await walletTransactionRepository.createWithinTransaction(
          creator.tenantId,
          {
            cardId: target.id,
            locationId: target.issuedLocationId,
            cashierId: creator.userId,
            type: "merge_credit" as const,
            amountMain: addMain.toFixed(2),
            amountBonus: addBonus.toFixed(2),
            amountTickets: addTickets,
            discountPct: "0.00",
            finalAmount: "0.00",
            paymentMode: null,
            packageId: null,
            referenceId: uuidv4(),
            receiptNumber: null,
            balanceAfterMain: newMain,
            balanceAfterBonus: newBonus,
            balanceAfterTickets: newTickets,
            // NOTE - WalletTransaction has no generic free-text
            // "remarks" column (only reversalRemarks/
            // paymentModeEditReason, both specific to those actions),
            // so data.remarks isn't persisted here. If per-merge notes
            // ever matter for audit, that needs its own migration -
            // flagging rather than silently writing to a field that
            // doesn't exist and would just be dropped.
          } as any,
          transaction,
        );
      }

      return {
        targetCardId: target.id,
        mergedCardIds,
        newBalances: {
          mainBalance: newMain,
          bonusBalance: newBonus,
          ticketBalance: newTickets,
          timePlayBalance: newTimePlay,
        },
      };
    });
  }

  async issueCard(creator: CreatorContext, data: IssueCardDTO) {
    await this.assertLocationAllowed(creator, data.locationId);

    const customer = await customerRepository.findByIdForTenant(
      creator.tenantId,
      data.customerId,
    );
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }

    const rfidTaken = await cardRepository.isRfidTaken(
      creator.tenantId,
      data.rfidUid,
    );
    if (rfidTaken) {
      throw new ConflictError(
        `RFID "${data.rfidUid}" is already registered to a card`,
      );
    }

    const result = await sequelize.transaction(async (transaction) => {
      // NEW (Card Categories, final phase) - this is still a REAL
      // physical card leaving the pool (an extra/replacement card for
      // an existing customer), so it draws from card_category_stock
      // exactly like registerCustomerWithCard/migrateLegacyCustomer do
      // below. No packageId on this DTO, so resolution is explicit pick
      // -> single-active-category auto-pick -> amount-range match.
      const stock = await cardCategoryService.resolveAndReserveStock(
        creator.tenantId,
        data.locationId,
        transaction,
        {
          explicitCategoryId: await this.resolveExplicitCategoryId(
            creator.tenantId,
            data.locationId,
            data.categoryId,
          ),
          amount: data.initialMainAmount ?? null,
        },
      );

      const created = await cardRepository.createForTenant(
        creator.tenantId,
        {
          customerId: data.customerId,
          issuedLocationId: data.locationId,
          rfidUid: data.rfidUid,
          categoryId: stock.categoryId, // NEW
          expireDate: data.expireDate ?? this.defaultExpireDate(),
          mainBalance: String(data.initialMainAmount ?? 0),
          bonusBalance: String(data.initialBonusAmount ?? 0),
          status: "active",
          assignedAt: new Date(),
          legacyGuid: null,
        } as any,
        { transaction },
      );

      await this.evaluateVipStatusWithinTransaction(
        creator.tenantId,
        data.customerId,
        data.locationId,
        data.initialMainAmount ?? 0,
        transaction,
      );

      return { card: created, stock };
    });

    return {
      ...this.toSummary(result.card),
      // NEW - lets the frontend show "Bronze issued instead of Gold"
      // when the requested/auto-picked category was out of stock and a
      // configured fallback covered it instead.
      categorySubstituted: result.stock.substituted,
      requestedCategoryId: result.stock.requestedCategoryId,
    };
  }

  async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
    await this.assertLocationAllowed(creator, data.locationId);

    const tenant = await Tenant.findByPk(creator.tenantId);
    const tenantMinimum = tenant ? parseFloat(tenant.cardReissueFee) : 50;
    const feeAmount = data.feeAmount ?? tenantMinimum;

    if (feeAmount > 0 && feeAmount < tenantMinimum) {
      throw new BadRequestError(
        `Reissue fee cannot be less than ₹${tenantMinimum} - waive it entirely (₹0) or charge at least the minimum.`,
      );
    }
    if (feeAmount > 0 && !data.paymentMode && !data.splits) {
      throw new BadRequestError(
        "paymentMode or splits is required when a reissue fee is being collected",
      );
    }
    if (data.splits) {
      const splitTotal = Number(
        data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
      );
      if (splitTotal !== feeAmount) {
        throw new BadRequestError(
          `Split amounts total ${splitTotal}, but ${feeAmount} is the reissue fee - they must match exactly`,
        );
      }
    }

    const result = await sequelize.transaction(async (transaction) => {
      const oldCard = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        data.oldCardId,
        transaction,
      );
      if (!oldCard) {
        throw new NotFoundError("Card not found");
      }
      if (oldCard.status === "lost") {
        throw new BadRequestError("This card has already been reported lost");
      }
      if (!oldCard.customerId) {
        throw new BadRequestError("This card has no customer to reissue for");
      }

      const carryOverMain = oldCard.mainBalance;
      const carryOverBonus = oldCard.bonusBalance;
      const carryOverTickets = oldCard.ticketBalance;
      const carryOverTimePlay = oldCard.timePlayBalance;

      // NEW (Card Categories, final phase) - a reissue hands out a
      // brand-new physical card too, so it draws from
      // card_category_stock exactly like a fresh issue does. UNLIKE a
      // fresh issue, the category itself is never re-resolved from an
      // amount here - a card's category is fixed once at creation and
      // a reissue is the SAME card continuing under new plastic, not a
      // new sale (see cardCategory.service.ts's own comment on this).
      // So the old card's categoryId is carried over as an explicit
      // pick; resolveAndReserveStock still walks its fallbackPriority
      // if that exact category is out of stock. A pre-migration card
      // with no categoryId at all has nothing to carry over and isn't
      // forced into one now - newCategoryId just stays null and no
      // stock is touched, same as releaseStockWithinTransaction's own
      // null-categoryId no-op.
      //
      // CHANGED (multi-branch / Card Categories) - data.categoryId
      // lets the cashier manually override this after a
      // CardStockExhaustedError (the old card's category AND every
      // configured fallback are at 0 stock at THIS branch - stock is
      // per-location, so a reissue at a different branch than usual,
      // or simply before that branch has been stocked, hits this
      // easily). Previously there was no way to pick a different
      // category here at all - reissue was simply stuck until that
      // exact category got restocked, even when other categories had
      // plenty of stock sitting right there.
      // FIXED (multi-branch Card Categories) - oldCard.categoryId was
      // assigned at wherever the card was LAST issued, which may not be
      // THIS branch (data.locationId). Categories are per-location now,
      // so that id's stock (and its whole fallback chain) may only
      // exist at the card's old branch - resolving it through the
      // current branch here, via name match, is what actually lets a
      // same-named category with real local stock be found instead of
      // a guaranteed CardStockExhaustedError. See
      // resolveCrossBranchCategoryId's own comment for the full story.
      // A cashier's manual override (data.categoryId, from the
      // shortage picker) is always already correct for THIS branch and
      // is never passed through this translation. If there's no
      // same-named equivalent at this branch either, this falls back to
      // resolveExplicitCategoryId's own single-active-category auto-pick
      // (the common case for a store that hasn't split into Bronze/
      // Silver/Gold etc. yet) before finally giving up on tracking a
      // category at all - same graceful no-op resetCard/releaseStock
      // already treat a null categoryId as.
      const pickedCategoryId =
        data.categoryId ??
        (await cardCategoryService.resolveCrossBranchCategoryId(
          creator.tenantId,
          data.locationId,
          oldCard.categoryId,
        )) ??
        (await this.resolveExplicitCategoryId(
          creator.tenantId,
          data.locationId,
          null,
        ));
      let newCardCategoryId: string | null = pickedCategoryId;
      let categorySubstituted = false;
      const requestedCategoryId: string | null = pickedCategoryId;
      if (pickedCategoryId) {
        const stock = await cardCategoryService.resolveAndReserveStock(
          creator.tenantId,
          data.locationId,
          transaction,
          { explicitCategoryId: pickedCategoryId },
        );
        newCardCategoryId = stock.categoryId;
        categorySubstituted = stock.substituted;
      }

      await cardRepository.updateForTenant(
        creator.tenantId,
        oldCard.id,
        {
          status: "lost",
          mainBalance: "0.00",
          bonusBalance: "0.00",
          ticketBalance: 0,
          timePlayBalance: "0.00",
          assignedAt: null,
        } as any,
        { transaction },
      );

      const existingAtRfid = await cardRepository.findByRfidForTenant(
        creator.tenantId,
        data.newRfidUid,
      );

      let newCard: Card;

      if (existingAtRfid && existingAtRfid.status !== "unassigned") {
        throw new ConflictError(
          `RFID "${data.newRfidUid}" is already registered to a card`,
        );
      } else if (existingAtRfid) {
        await cardRepository.updateForTenant(
          creator.tenantId,
          existingAtRfid.id,
          {
            customerId: oldCard.customerId,
            issuedLocationId: data.locationId,
            mainBalance: carryOverMain,
            bonusBalance: carryOverBonus,
            ticketBalance: carryOverTickets,
            timePlayBalance: carryOverTimePlay,
            expireDate: oldCard.expireDate,
            categoryId: newCardCategoryId, // NEW
            status: "active",
            assignedAt: new Date(),
            previousCardId: oldCard.id,
          } as any,
          { transaction },
        );
        newCard = (await cardRepository.findByIdForTenant(
          creator.tenantId,
          existingAtRfid.id,
          { transaction },
        )) as Card;
      } else {
        newCard = await cardRepository.createForTenant(
          creator.tenantId,
          {
            customerId: oldCard.customerId,
            issuedLocationId: data.locationId,
            rfidUid: data.newRfidUid,
            mainBalance: carryOverMain,
            bonusBalance: carryOverBonus,
            ticketBalance: carryOverTickets,
            timePlayBalance: carryOverTimePlay,
            expireDate: oldCard.expireDate,
            categoryId: newCardCategoryId, // NEW
            status: "active",
            assignedAt: new Date(),
            previousCardId: oldCard.id,
            legacyGuid: null,
          } as any,
          { transaction },
        );
      }

      let feeTransactionId: string | null = null;
      let receiptNumber: string | null = null;
      if (feeAmount > 0) {
        receiptNumber =
          await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
            creator.tenantId,
            data.locationId,
            transaction,
          );

        const tx = await walletTransactionRepository.createWithinTransaction(
          creator.tenantId,
          {
            cardId: newCard.id,
            locationId: data.locationId,
            cashierId: creator.userId,
            type: "reissue_fee",
            amountMain: "0.00",
            amountBonus: "0.00",
            amountTickets: 0,
            discountPct: "0.00",
            finalAmount: feeAmount.toFixed(2),
            paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
            packageId: null,
            referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
            receiptNumber,
            balanceAfterMain: newCard.mainBalance,
            balanceAfterBonus: newCard.bonusBalance,
            balanceAfterTickets: newCard.ticketBalance,
          },
          transaction,
        );
        feeTransactionId = tx.id;

        if (data.splits) {
          await paymentSplitRepository.createManyWithinTransaction(
            creator.tenantId,
            tx.id,
            data.splits,
            transaction,
          );
        }
      }

      // NEW - the customer now belongs to the branch that reissued their
      // card. customers.location_id is the customer's "home branch": it is
      // what the customer app builds its package list, announcements and
      // promo slides from, and what the customer list's branch filter and
      // branch reports group by. It used to stay on the ORIGINAL branch
      // forever, so a customer reissued at another branch had a card
      // living at branch B while the app kept showing (and trying to sell)
      // branch A's packages - and online sales were split across two
      // branches for one customer. Done inside this same transaction, so
      // the card swap and the branch move succeed or fail together. Past
      // transactions keep the branch they were made at - only the
      // customer's own "home" moves.
      await Customer.update(
        { locationId: data.locationId },
        {
          where: { id: oldCard.customerId, tenantId: creator.tenantId },
          transaction,
        },
      );

      await cardReissueRepository.createForTenant(
        creator.tenantId,
        {
          oldCardId: oldCard.id,
          newCardId: newCard.id,
          customerId: oldCard.customerId,
          locationId: data.locationId,
          reissuedBy: creator.userId,
          reason: data.reason,
          remarks: data.remarks ?? null,
          feeTransactionId,
          mainBalanceCarried: carryOverMain,
          bonusBalanceCarried: carryOverBonus,
          ticketBalanceCarried: carryOverTickets,
        } as any,
        { transaction },
      );

      return {
        newCard,
        receiptNumber,
        categorySubstituted,
        requestedCategoryId,
      };
    });

    const enriched = await this.enrichWithCustomerAndLocation(
      creator.tenantId,
      result.newCard,
    );
    return {
      ...enriched,
      receiptNumber: result.receiptNumber,
      // NEW - same "Bronze issued instead of Gold" banner support as
      // issueCard/registerCustomerWithCard.
      categorySubstituted: result.categorySubstituted,
      requestedCategoryId: result.requestedCategoryId,
      feeCharged: feeAmount,
    };
  }

  async recharge(
    creator: CreatorContext,
    cardId: string,
    data: RechargeCardDTO,
  ) {
    await this.assertLocationAllowed(creator, data.locationId);

    const referenceId = data.referenceId ?? uuidv4();
    const alreadyProcessed = await walletTransactionRepository.referenceExists(
      creator.tenantId,
      referenceId,
    );
    if (alreadyProcessed) {
      throw new ConflictError(
        `Transaction "${referenceId}" was already processed - not applying it twice`,
      );
    }

    if (data.packageId) {
      const pkg = await packageRepository.findByIdForTenant(
        creator.tenantId,
        data.packageId,
      );
      if (!pkg) {
        throw new BadRequestError(
          `Package ${data.packageId} not found for this tenant`,
        );
      }
    }

    const amountMain = data.amountMain;
    const amountBonus = data.amountBonus ?? 0;

    // FIXED (Phase A) - discountPct used to come straight from the
    // client (data.discountPct), with no server-side check at all.
    // The only sanctioned discount now comes from a real coupon,
    // looked up and validated by the server itself, genuinely inside
    // this transaction (see below) so it's atomic with the sale and
    // race-free against another sale using the same coupon at the
    // same moment.

    const result = await sequelize.transaction(async (transaction) => {
      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        cardId,
        transaction,
      );
      if (!card) {
        throw new NotFoundError("Card not found");
      }
      if (card.status !== "active") {
        throw new BadRequestError(`Card is ${card.status}, cannot recharge`);
      }
      // Money guard for private branches: a sale can only be rung up from the
      // customer's own branch (and a private branch only sells to its own
      // customers). No-op when no branch is private.
      await assertRechargePairing(
        creator.tenantId,
        data.locationId,
        card.customerId,
        transaction,
      );

      // NEW (Phase A) - server-computed discount. couponCode is
      // genuinely optional; most recharges have none, and the whole
      // block is skipped when it's absent (couponId stays null,
      // discountAmount stays 0 - a plain, undiscounted sale, exactly
      // as before).
      let couponId: string | null = null;
      let discountAmount = 0;
      if (data.couponCode) {
        if (!card.customerId) {
          throw new BadRequestError(
            "A coupon can only be applied to a card linked to a customer",
          );
        }
        const applied = await couponService.applyCouponWithinTransaction(
          creator.tenantId,
          {
            code: data.couponCode,
            customerId: card.customerId,
            amount: amountMain,
            appliesTo: "recharge",
            // NEW (branch-scope) - lets the service reject a coupon
            // that's scoped to a different branch than this sale.
            locationId: data.locationId,
          },
          transaction,
        );
        couponId = applied.couponId;
        discountAmount = applied.discountAmount;
      }
      const finalAmount = Number((amountMain - discountAmount).toFixed(2));
      // Backward-compat only - discountPct itself is no longer the
      // source of truth (couponId/discountAmount on the row are), but
      // existing code that still reads discountPct (older reports,
      // for instance) keeps seeing a sensible equivalent percentage
      // instead of a silent 0.
      const discountPct =
        amountMain > 0
          ? Number(((discountAmount / amountMain) * 100).toFixed(2))
          : 0;

      // FIXED (Phase A) - this check now runs AFTER the discount is
      // known, against finalAmount (what's actually owed post-
      // discount) - not before it, against the undiscounted amount.
      // A coupon + split payment genuinely couldn't both be used
      // together before this: the split had to add up to the full
      // amountMain, which was never correct once a discount applied.
      if (data.splits) {
        const splitTotal = Number(
          data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
        );
        if (splitTotal !== finalAmount) {
          throw new BadRequestError(
            `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
          );
        }
      }

      const newMainBalance = Number(
        (parseFloat(card.mainBalance) + amountMain).toFixed(2),
      );
      const newBonusBalance = Number(
        (parseFloat(card.bonusBalance) + amountBonus).toFixed(2),
      );

      await cardRepository.updateForTenant(
        creator.tenantId,
        cardId,
        {
          mainBalance: newMainBalance.toFixed(2),
          bonusBalance: newBonusBalance.toFixed(2),
          lastPunchAt: new Date(),
          expireDate: this.defaultExpireDate(),
        } as any,
        { transaction },
      );

      const receiptNumber =
        await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
          creator.tenantId,
          data.locationId,
          transaction,
        );

      const tx = await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId,
          locationId: data.locationId,
          cashierId: creator.userId,
          type: "recharge",
          amountMain: amountMain.toFixed(2),
          amountBonus: amountBonus.toFixed(2),
          amountTickets: 0,
          discountPct: discountPct.toFixed(2),
          couponId,
          discountAmount: couponId ? discountAmount.toFixed(2) : null,
          finalAmount: finalAmount.toFixed(2),
          paymentMode: data.splits ? "MIXED" : data.paymentMode!,
          packageId: data.packageId ?? null,
          referenceId,
          receiptNumber,
          balanceAfterMain: newMainBalance.toFixed(2),
          balanceAfterBonus: newBonusBalance.toFixed(2),
          balanceAfterTickets: card.ticketBalance,
        },
        transaction,
      );

      // NEW (Phase A) - the redemption row, now linked to the exact
      // sale it belongs to via walletTransactionId - no more guessing
      // this link later from timestamps.
      if (couponId) {
        await couponRedemptionRepository.createForTenant(
          creator.tenantId,
          {
            couponId,
            customerId: card.customerId!,
            cardId,
            referenceId: `coupon-${couponId}-${card.customerId}-${Date.now()}`,
            walletTransactionId: tx.id,
          } as any,
          { transaction },
        );
      }

      if (data.splits) {
        await paymentSplitRepository.createManyWithinTransaction(
          creator.tenantId,
          tx.id,
          data.splits,
          transaction,
        );
      }

      if (card.customerId) {
        await this.evaluateVipStatusWithinTransaction(
          creator.tenantId,
          card.customerId,
          data.locationId,
          amountMain,
          transaction,
        );
      }

      return { card, tx, receiptNumber };
    });

    return {
      transactionId: result.tx.id,
      finalAmount: result.tx.finalAmount,
      newMainBalance: result.tx.balanceAfterMain,
      newBonusBalance: result.tx.balanceAfterBonus,
      receiptNumber: result.receiptNumber,
    };
  }

  // FIXED - the actual bug. A seenCardIds guard now stops the walk
  // the instant it would revisit a card already in the chain. The
  // old 20-hop cap only limited how FAR a cycle could run before
  // giving up - it didn't stop a cycle from happening, so a card
  // whose previousCardId chain looped back on itself (or any data
  // state where the same card got visited twice) had its
  // transactions fetched and flattened into the results more than
  // once. That's what produced many different transaction ids each
  // appearing duplicated in Wallet Activity. A final dedupe by
  // transaction id is also added as a defensive backstop, so the
  // frontend can never receive the same transaction row twice
  // regardless of what produced a duplicate.
  // async getTransactionHistory(tenantId: string, cardId: string) {
  //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
  //   const seenCardIds = new Set<string>();
  //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
  //   if (!current) {
  //     throw new NotFoundError("Card not found");
  //   }

  //   let hops = 0;
  //   while (current && hops < 20) {
  //     if (seenCardIds.has(current.id)) break;
  //     seenCardIds.add(current.id);
  //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
  //     if (!current.previousCardId) break;
  //     current = await cardRepository.findByIdForTenant(
  //       tenantId,
  //       current.previousCardId,
  //     );
  //     hops++;
  //   }

  //   const txsPerCard = await Promise.all(
  //     chain.map(async ({ cardId: id, assignedAt }) => {
  //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
  //         tenantId,
  //         id,
  //       );
  //       return assignedAt
  //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
  //         : cardTxs;
  //     }),
  //   );
  //   const txs = txsPerCard.flat();

  //   const seenTxIds = new Set<string>();
  //   const dedupedTxs = txs.filter((t) => {
  //     if (seenTxIds.has(t.id)) return false;
  //     seenTxIds.add(t.id);
  //     return true;
  //   });

  //   const results = await Promise.all(
  //     dedupedTxs.map(async (t) => {
  //       const splits =
  //         t.paymentMode === "MIXED"
  //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
  //           : [];
  //       return {
  //         ...(t.toJSON ? t.toJSON() : t),
  //         splits: splits.map((s) => ({
  //           paymentMode: s.paymentMode,
  //           amount: s.amount,
  //         })),
  //       };
  //     }),
  //   );

  //   results.sort(
  //     (a: any, b: any) =>
  //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  //   );

  //   return results;
  // }
  // FIXED - this used to return the ENTIRE unpaginated transaction
  // chain every single time (across every reissued card too), which
  // is exactly why the customer detail page kept growing forever for
  // an active account. Now: optional type-filtering (so "Wallet" vs
  // "Activity" can be two genuinely separate, correctly-paginated
  // views) and real pagination, plus device name/machine number
  // attached to each row so a play shows WHICH machine it happened
  // on instead of a generic "Play / Deduction".
  // async getTransactionHistory(
  //   tenantId: string,
  //   cardId: string,
  //   filters: { types?: string[]; page?: number; pageSize?: number } = {},
  // ) {
  //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
  //   const seenCardIds = new Set<string>();
  //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
  //   if (!current) {
  //     throw new NotFoundError("Card not found");
  //   }

  //   let hops = 0;
  //   while (current && hops < 20) {
  //     if (seenCardIds.has(current.id)) break;
  //     seenCardIds.add(current.id);
  //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
  //     if (!current.previousCardId) break;
  //     current = await cardRepository.findByIdForTenant(
  //       tenantId,
  //       current.previousCardId,
  //     );
  //     hops++;
  //   }

  //   const txsPerCard = await Promise.all(
  //     chain.map(async ({ cardId: id, assignedAt }) => {
  //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
  //         tenantId,
  //         id,
  //       );
  //       return assignedAt
  //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
  //         : cardTxs;
  //     }),
  //   );
  //   const txs = txsPerCard.flat();

  //   const seenTxIds = new Set<string>();
  //   let dedupedTxs = txs.filter((t) => {
  //     if (seenTxIds.has(t.id)) return false;
  //     seenTxIds.add(t.id);
  //     return true;
  //   });

  //   // NEW - "Wallet" tab vs "Activity" tab filtering, applied before
  //   // pagination so each tab's page count is correct for what it's
  //   // actually showing.
  //   if (filters.types && filters.types.length > 0) {
  //     dedupedTxs = dedupedTxs.filter((t) => filters.types!.includes(t.type));
  //   }

  //   dedupedTxs.sort(
  //     (a, b) =>
  //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  //   );

  //   const total = dedupedTxs.length;
  //   const page = filters.page && filters.page > 0 ? filters.page : 1;
  //   const pageSize =
  //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
  //   const totalPages = Math.max(1, Math.ceil(total / pageSize));
  //   const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

  //   // NEW - one batch lookup for every device referenced on this
  //   // page, instead of a query per row.
  //   const deviceIds = [
  //     ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
  //   ] as string[];
  //   const devices =
  //     deviceIds.length > 0
  //       ? await Device.findAll({
  //           where: { id: { [Op.in]: deviceIds }, tenantId },
  //           attributes: ["id", "name", "machineNo"],
  //         })
  //       : [];
  //   const deviceById = new Map(devices.map((d) => [d.id, d]));

  //   const results = await Promise.all(
  //     pageTxs.map(async (t) => {
  //       const splits =
  //         t.paymentMode === "MIXED"
  //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
  //           : [];
  //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
  //       return {
  //         ...(t.toJSON ? t.toJSON() : t),
  //         splits: splits.map((s) => ({
  //           paymentMode: s.paymentMode,
  //           amount: s.amount,
  //         })),
  //         deviceName: device?.name ?? null, // NEW
  //         machineNo: device?.machineNo ?? null, // NEW
  //       };
  //     }),
  //   );

  //   return {
  //     transactions: results,
  //     pagination: { total, page, pageSize, totalPages },
  //   };
  // }
  // Pagination + type-filtering + device name/machine number per row.
  // Previously returned the ENTIRE unpaginated chain every time -
  // that's why the customer detail page kept growing forever for an
  // active account.
  // async getTransactionHistory(
  //   tenantId: string,
  //   cardId: string,
  //   filters: { types?: string[]; page?: number; pageSize?: number } = {},
  // ) {
  //   const chain: { cardId: string; assignedAt: Date | null }[] = [];
  //   const seenCardIds = new Set<string>();
  //   let current = await cardRepository.findByIdForTenant(tenantId, cardId);
  //   if (!current) {
  //     throw new NotFoundError("Card not found");
  //   }

  //   let hops = 0;
  //   while (current && hops < 20) {
  //     if (seenCardIds.has(current.id)) break;
  //     seenCardIds.add(current.id);
  //     chain.push({ cardId: current.id, assignedAt: current.assignedAt });
  //     if (!current.previousCardId) break;
  //     current = await cardRepository.findByIdForTenant(
  //       tenantId,
  //       current.previousCardId,
  //     );
  //     hops++;
  //   }

  //   const txsPerCard = await Promise.all(
  //     chain.map(async ({ cardId: id, assignedAt }) => {
  //       const cardTxs = await walletTransactionRepository.findByCardForTenant(
  //         tenantId,
  //         id,
  //       );
  //       return assignedAt
  //         ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
  //         : cardTxs;
  //     }),
  //   );
  //   const txs = txsPerCard.flat();

  //   const seenTxIds = new Set<string>();
  //   let dedupedTxs = txs.filter((t) => {
  //     if (seenTxIds.has(t.id)) return false;
  //     seenTxIds.add(t.id);
  //     return true;
  //   });

  //   // Wallet-tab vs Activity-tab filtering, applied BEFORE pagination
  //   // so each tab's page count is correct for what it's showing.
  //   if (filters.types && filters.types.length > 0) {
  //     dedupedTxs = dedupedTxs.filter((t) => filters.types!.includes(t.type));
  //   }

  //   dedupedTxs.sort(
  //     (a, b) =>
  //       new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  //   );

  //   const total = dedupedTxs.length;
  //   const page = filters.page && filters.page > 0 ? filters.page : 1;
  //   const pageSize =
  //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
  //   const totalPages = Math.max(1, Math.ceil(total / pageSize));
  //   const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

  //   // One batch device lookup for the whole page, not a query per row.
  //   const deviceIds = [
  //     ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
  //   ] as string[];
  //   const devices =
  //     deviceIds.length > 0
  //       ? await Device.findAll({
  //           where: { id: { [Op.in]: deviceIds }, tenantId },
  //           attributes: ["id", "name", "machineNo"],
  //         })
  //       : [];
  //   const deviceById = new Map(devices.map((d) => [d.id, d]));

  //   const results = await Promise.all(
  //     pageTxs.map(async (t) => {
  //       const splits =
  //         t.paymentMode === "MIXED"
  //           ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
  //           : [];
  //       const device = t.deviceId ? deviceById.get(t.deviceId) : null;
  //       return {
  //         ...(t.toJSON ? t.toJSON() : t),
  //         splits: splits.map((s) => ({
  //           paymentMode: s.paymentMode,
  //           amount: s.amount,
  //         })),
  //         deviceName: device?.name ?? null,
  //         machineNo: device?.machineNo ?? null,
  //       };
  //     }),
  //   );

  //   return {
  //     transactions: results,
  //     pagination: { total, page, pageSize, totalPages },
  //   };
  // }
  async getTransactionHistory(
    tenantId: string,
    cardId: string,
    filters: {
      kind?: "wallet" | "activity";
      page?: number;
      pageSize?: number;
    } = {},
  ) {
    const chain: { cardId: string; assignedAt: Date | null }[] = [];
    const seenCardIds = new Set<string>();
    let current = await cardRepository.findByIdForTenant(tenantId, cardId);
    if (!current) {
      throw new NotFoundError("Card not found");
    }

    let hops = 0;
    while (current && hops < 20) {
      if (seenCardIds.has(current.id)) break;
      seenCardIds.add(current.id);
      chain.push({ cardId: current.id, assignedAt: current.assignedAt });
      if (!current.previousCardId) break;
      current = await cardRepository.findByIdForTenant(
        tenantId,
        current.previousCardId,
      );
      hops++;
    }

    // FIXED - history is now filtered, counted and paged in the database
    // (see findHistoryPageForTenant). It used to load only the newest 50
    // rows per card, so on a busy card the older recharge disappeared
    // from the Wallet tab and the totals topped out at 50.
    const WALLET_TYPES = new Set([
      "recharge",
      "refund",
      "reissue_fee",
      "migration_credit",
      "merge_credit", // NEW - card-merge balance credit, same bucket as migration_credit
      "adjustment",
      "balance_refund", // NEW - card balance refund
      "conversion", // NEW - ticket / bonus / main conversion
    ]);

    const classify = (t: any): "wallet" | "activity" => {
      if (t.type === "reversal") {
        const ticketDelta = Number(t.amountTickets || 0);
        if (ticketDelta !== 0) return "activity";
        const moneyDelta =
          Number(t.amountMain || 0) + Number(t.amountBonus || 0);
        return moneyDelta > 0 ? "activity" : "wallet";
      }
      return WALLET_TYPES.has(t.type) ? "wallet" : "activity";
    };

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
    const { rows: pageTxs, count: total } =
      await walletTransactionRepository.findHistoryPageForTenant(
        tenantId,
        chain,
        filters.kind,
        page,
        pageSize,
      );
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    const deviceIds = [
      ...new Set(pageTxs.map((t) => t.deviceId).filter(Boolean)),
    ] as string[];
    const devices =
      deviceIds.length > 0
        ? await Device.findAll({
            where: { id: { [Op.in]: deviceIds }, tenantId },
            attributes: ["id", "name", "machineNo"],
          })
        : [];
    const deviceById = new Map(devices.map((d) => [d.id, d]));

    const results = await Promise.all(
      pageTxs.map(async (t) => {
        const splits =
          t.paymentMode === "MIXED"
            ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
            : [];
        const device = t.deviceId ? deviceById.get(t.deviceId) : null;
        return {
          ...(t.toJSON ? t.toJSON() : t),
          splits: splits.map((s) => ({
            paymentMode: s.paymentMode,
            amount: s.amount,
          })),
          deviceName: device?.name ?? null,
          machineNo: device?.machineNo ?? null,
          kind: classify(t), // NEW - so the frontend can badge a reversal correctly without re-deriving the logic
        };
      }),
    );

    // NEW - make a merged card's history readable. (1) A row that belongs to an
    // EARLIER card of this chain says which card it came from, and (2) a
    // merge_credit row lists exactly which cards / customers were merged in and
    // how much each brought, so "Cards Merged +4,500" is never a mystery total.
    const otherCardIds = [
      ...new Set(
        results
          .map((r: any) => r.cardId)
          .filter((id: string) => id && id !== cardId),
      ),
    ] as string[];
    const otherCards =
      otherCardIds.length > 0
        ? await Card.findAll({
            where: { id: { [Op.in]: otherCardIds }, tenantId },
            attributes: ["id", "rfidUid"],
          })
        : [];
    const rfidByCardId = new Map(otherCards.map((c) => [c.id, c.rfidUid]));

    const groupIds = [
      ...new Set(
        results
          .filter(
            (r: any) =>
              r.type === "merge_credit" &&
              typeof r.referenceId === "string" &&
              r.referenceId.startsWith("merge-"),
          )
          .map((r: any) => String(r.referenceId).slice("merge-".length)),
      ),
    ];
    const sourcesByGroup = new Map<string, any[]>();
    if (groupIds.length > 0) {
      const logs = (await sequelize.query(
        `SELECT merge_group_id AS groupId, source_rfid AS rfidUid,
                source_customer_name AS customerName,
                moved_main AS main, moved_bonus AS bonus, moved_tickets AS tickets
           FROM card_merge_logs
          WHERE tenant_id = :t AND merge_group_id IN (:g)
          ORDER BY created_at ASC`,
        {
          replacements: { t: tenantId, g: groupIds },
          type: QueryTypes.SELECT,
        },
      )) as any[];
      for (const l of logs) {
        const arr = sourcesByGroup.get(l.groupId) ?? [];
        arr.push({
          rfidUid: l.rfidUid,
          customerName: l.customerName,
          main: Number(l.main),
          bonus: Number(l.bonus),
          tickets: Number(l.tickets),
        });
        sourcesByGroup.set(l.groupId, arr);
      }
    }
    for (const r of results as any[]) {
      if (r.cardId && r.cardId !== cardId) {
        r.earlierCardRfid = rfidByCardId.get(r.cardId) ?? null;
      }
      if (r.type === "merge_credit" && typeof r.referenceId === "string") {
        r.mergeSources =
          sourcesByGroup.get(String(r.referenceId).slice("merge-".length)) ??
          [];
      }
    }

    return {
      transactions: results,
      pagination: { total, page, pageSize, totalPages },
    };
  }
  // REMOVED (Card Categories, final phase) - the old
  // reserveCardStockWithinTransaction() private method used to live
  // here. It drew from the OLD single generic pool
  // (inventory_items.is_card_stock) every card creation used to use,
  // regardless of card type. As of this phase, card creation/reissue
  // no longer calls it at all - see resolveExplicitCategoryId +
  // cardCategoryService.resolveAndReserveStock below, used instead at
  // every call site this used to guard (registerCustomerWithCard x2,
  // migrateLegacyCustomer x2) plus two it never covered (issueCard,
  // reissueCard).
  //
  // It was first left in place (commented as "kept for rollback"), but
  // with nothing calling it anymore, TypeScript's noUnusedLocals
  // correctly flags an unused private method as a compile error
  // (TS6133) - which is exactly what crashed the server on start. So
  // it's now actually deleted, along with the now-unused
  // InventoryMovement import (it was only ever used inside this one
  // method). The is_card_stock COLUMN itself is still untouched in the
  // database (nothing drops it) - only this dead code path is gone.
  // getCardStockStatus() below still reads that same column directly
  // via InventoryItem (kept, still imported, still used there) for any
  // old dashboard that points at it.

  // NEW (Card Categories, final phase) - decides what explicitCategoryId
  // to hand cardCategoryService.resolveAndReserveStock at every card-
  // creation site in this file. An explicit pick (the cashier's manual
  // dropdown, or the shortage fallback picker) always wins. Failing
  // that, a single-card-type store - just the auto-created "Standard"
  // category, no Bronze/Silver/Gold split, no recharge range configured
  // on it - must see ZERO extra steps, so when exactly one active
  // category exists at this branch it's picked automatically. Anything
  // else (0, or 2+ categories with no single obvious pick) falls
  // through as null, and resolveAndReserveStock's own Package ->
  // amount-range resolution takes over - if THAT genuinely can't
  // determine one either, it throws and the cashier has to pick
  // manually. That's the one case this helper deliberately does not
  // paper over.
  private async resolveExplicitCategoryId(
    tenantId: string,
    locationId: string,
    explicitCategoryId?: string | null,
  ): Promise<string | null> {
    if (explicitCategoryId) return explicitCategoryId;
    const available = await cardCategoryService.listAvailableForLocation(
      tenantId,
      locationId,
    );
    return available.length === 1 ? available[0].categoryId : null;
  }

  private async evaluateVipStatusWithinTransaction(
    tenantId: string,
    customerId: string,
    locationId: string,
    transactionAmount: number,
    transaction: Transaction,
  ) {
    const location = await Location.findOne({
      where: { id: locationId, tenantId },
      transaction,
    });
    const threshold = Number(location?.vipThreshold ?? 10000);
    const shouldBeVip = transactionAmount >= threshold;

    const customer = await Customer.findOne({
      where: { id: customerId, tenantId },
      transaction,
      // NEW - lock the row: a superadmin VIP change made at the same moment
      // must not be overwritten by this automatic update.
      lock: transaction.LOCK.UPDATE,
    });
    // NEW - a superadmin override ('on' / 'off') is never touched by the automatic rule.
    if (
      !customer ||
      (customer.vipMode ?? "auto") !== "auto" ||
      customer.isVip === shouldBeVip
    )
      return;

    await customer.update({ isVip: shouldBeVip }, { transaction });
  }

  async registerCustomerWithCard(
    creator: CreatorContext,
    data: RegisterCustomerWithCardDTO,
  ) {
    await this.assertLocationAllowed(creator, data.locationId);

    const location = await locationRepository.findByIdForTenant(
      creator.tenantId,
      data.locationId,
    );
    if (!location) {
      throw new BadRequestError(
        `Location ${data.locationId} not found for this tenant`,
      );
    }

    const initialMain = data.initialMainAmount ?? 0;
    const initialBonus = data.initialBonusAmount ?? 0;
    const hasInitialBalance = initialMain > 0 || initialBonus > 0;

    if (hasInitialBalance && !data.paymentMode && !data.splits) {
      throw new BadRequestError(
        "paymentMode or splits is required when issuing a card with an initial balance",
      );
    }
    // FIXED (Phase A) - the splits-vs-amount check used to run here,
    // before the coupon (if any) is even looked up, comparing against
    // the UNDISCOUNTED initialMain. Moved into each transaction branch
    // below, after the discount is computed, comparing against the
    // actual finalAmount owed - the same fix applied to recharge().

    const existingCard = await cardRepository.findByRfidForTenant(
      creator.tenantId,
      data.rfidUid,
    );

    const referenceId = uuidv4();

    if (existingCard) {
      if (existingCard.status !== "unassigned" || existingCard.customerId) {
        throw new ConflictError(
          `RFID "${data.rfidUid}" is already registered to a card`,
        );
      }

      const result = await sequelize.transaction(
        async (transaction: Transaction) => {
          // NEW (Card Categories, final phase) - replaces the old
          // generic reserveCardStockWithinTransaction pool. This
          // existingCard was already assigned a category the last time
          // it was issued (or is a fresh "Standard" row if it's never
          // been through this phase's migration) - that known category
          // is carried over as the explicit pick rather than being
          // re-resolved from today's amount, UNLESS the cashier (or a
          // shortage picker) explicitly overrides it via data.categoryId.
          // Only when the card has no categoryId at all does this fall
          // back to the normal resolution chain.
          //
          // FIXED (multi-branch Card Categories) - "carried over as-is"
          // used to mean literally the old categoryId, which may belong
          // to a DIFFERENT branch than data.locationId (this card could
          // have last been issued/returned at another branch entirely).
          // resolveCrossBranchCategoryId translates it to the
          // same-named category at THIS branch when one exists, instead
          // of handing resolveAndReserveStock a foreign id that's
          // guaranteed to have no stock here - see that method's own
          // comment for the full "40 VIP, 6 Standard, still says out of
          // stock" story this was causing.
          const stock = await cardCategoryService.resolveAndReserveStock(
            creator.tenantId,
            data.locationId,
            transaction,
            {
              explicitCategoryId:
                data.categoryId ??
                (await cardCategoryService.resolveCrossBranchCategoryId(
                  creator.tenantId,
                  data.locationId,
                  existingCard.categoryId,
                )) ??
                (await this.resolveExplicitCategoryId(
                  creator.tenantId,
                  data.locationId,
                  null,
                )),
              packageId: data.packageId ?? null,
              amount: initialMain,
            },
          );

          const customer = await customerRepository.createForTenant(
            creator.tenantId,
            {
              locationId: data.locationId,
              name: data.name,
              phone: data.phone,
              email: data.email ?? null,
              dob: data.dob ?? null,
              createdBy: creator.userId,
              legacyGuid: null,
            } as any,
            { transaction },
          );

          await cardRepository.updateForTenant(
            creator.tenantId,
            existingCard.id,
            {
              customerId: customer.id,
              issuedLocationId: data.locationId,
              mainBalance: initialMain.toFixed(2),
              bonusBalance: initialBonus.toFixed(2),
              // FIXED - a recycled / decommissioned card must start as a
              // truly blank card. Money was already overwritten here, but
              // e-tickets and time-play minutes were left as they were, so
              // a new customer silently got the previous owner's tickets.
              ticketBalance: 0,
              timePlayBalance: "0.00",
              expireDate: data.expireDate ?? this.defaultExpireDate(),
              categoryId: stock.categoryId, // NEW
              status: "active",
              assignedAt: new Date(),
            } as any,
            { transaction },
          );

          await this.evaluateVipStatusWithinTransaction(
            creator.tenantId,
            customer.id,
            data.locationId,
            initialMain,
            transaction,
          );

          // NEW (Phase A) - server-computed discount, genuinely
          // locked and validated inside this same transaction. See
          // recharge() for the full reasoning - identical pattern.
          let couponId: string | null = null;
          let discountAmount = 0;
          if (data.couponCode && hasInitialBalance) {
            const applied = await couponService.applyCouponWithinTransaction(
              creator.tenantId,
              {
                code: data.couponCode,
                customerId: customer.id,
                amount: initialMain,
                appliesTo: "recharge",
                // NEW (branch-scope) - same reasoning as recharge() above.
                locationId: data.locationId,
              },
              transaction,
            );
            couponId = applied.couponId;
            discountAmount = applied.discountAmount;
          }
          const finalAmount = Number((initialMain - discountAmount).toFixed(2));
          const discountPct =
            initialMain > 0
              ? Number(((discountAmount / initialMain) * 100).toFixed(2))
              : 0;

          if (data.splits) {
            const splitTotal = Number(
              data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
            );
            if (splitTotal !== finalAmount) {
              throw new BadRequestError(
                `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
              );
            }
          }

          let receiptNumber: string | null = null;
          if (hasInitialBalance) {
            receiptNumber =
              await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
                creator.tenantId,
                data.locationId,
                transaction,
              );

            const tx =
              await walletTransactionRepository.createWithinTransaction(
                creator.tenantId,
                {
                  cardId: existingCard.id,
                  locationId: data.locationId,
                  cashierId: creator.userId,
                  type: "recharge",
                  amountMain: initialMain.toFixed(2),
                  amountBonus: initialBonus.toFixed(2),
                  amountTickets: 0,
                  discountPct: discountPct.toFixed(2),
                  couponId,
                  discountAmount: couponId ? discountAmount.toFixed(2) : null,
                  finalAmount: finalAmount.toFixed(2),
                  paymentMode: data.splits ? "MIXED" : data.paymentMode!,
                  packageId: null,
                  referenceId,
                  receiptNumber,
                  balanceAfterMain: initialMain.toFixed(2),
                  balanceAfterBonus: initialBonus.toFixed(2),
                  balanceAfterTickets: 0,
                },
                transaction,
              );
            // NEW (Phase A)
            if (couponId) {
              await couponRedemptionRepository.createForTenant(
                creator.tenantId,
                {
                  couponId,
                  customerId: customer.id,
                  cardId: existingCard.id,
                  referenceId: `coupon-${couponId}-${customer.id}-${Date.now()}`,
                  walletTransactionId: tx.id,
                } as any,
                { transaction },
              );
            }
            if (data.splits) {
              await paymentSplitRepository.createManyWithinTransaction(
                creator.tenantId,
                tx.id,
                data.splits,
                transaction,
              );
            }
          }

          return { customer, receiptNumber, stock };
        },
      );

      const refreshedCard = await cardRepository.findByIdForTenant(
        creator.tenantId,
        existingCard.id,
      );
      return {
        customer: {
          id: result.customer.id,
          name: result.customer.name,
          phone: result.customer.phone,
        },
        card: this.toSummary(refreshedCard!),
        receiptNumber: result.receiptNumber,
        // NEW - same "Bronze issued instead of Gold" banner support as
        // issueCard/reissueCard.
        categorySubstituted: result.stock.substituted,
        requestedCategoryId: result.stock.requestedCategoryId,
      };
    }

    const rfidTaken = await cardRepository.isRfidTaken(
      creator.tenantId,
      data.rfidUid,
    );
    if (rfidTaken) {
      throw new ConflictError(
        `RFID "${data.rfidUid}" is already registered to a card`,
      );
    }

    const result = await sequelize.transaction(
      async (transaction: Transaction) => {
        // NEW (Card Categories, final phase) - a brand-new card, so
        // the full resolution chain applies: explicit pick ->
        // single-active-category auto-pick -> Package.defaultCategoryId
        // -> amount-range match -> manual pick required.
        const stock = await cardCategoryService.resolveAndReserveStock(
          creator.tenantId,
          data.locationId,
          transaction,
          {
            explicitCategoryId: await this.resolveExplicitCategoryId(
              creator.tenantId,
              data.locationId,
              data.categoryId,
            ),
            packageId: data.packageId ?? null,
            amount: initialMain,
          },
        );

        const customer = await customerRepository.createForTenant(
          creator.tenantId,
          {
            locationId: data.locationId,
            name: data.name,
            phone: data.phone,
            email: data.email ?? null,
            dob: data.dob ?? null,
            createdBy: creator.userId,
            legacyGuid: null,
          } as any,
          { transaction },
        );

        const card = await cardRepository.createForTenant(
          creator.tenantId,
          {
            customerId: customer.id,
            issuedLocationId: data.locationId,
            rfidUid: data.rfidUid,
            categoryId: stock.categoryId, // NEW
            expireDate: data.expireDate ?? this.defaultExpireDate(),
            mainBalance: initialMain.toFixed(2),
            bonusBalance: initialBonus.toFixed(2),
            status: "active",
            assignedAt: new Date(),
            legacyGuid: null,
          } as any,
          { transaction },
        );

        await this.evaluateVipStatusWithinTransaction(
          creator.tenantId,
          customer.id,
          data.locationId,
          initialMain,
          transaction,
        );

        // NEW (Phase A) - same pattern as the branch above.
        let couponId: string | null = null;
        let discountAmount = 0;
        if (data.couponCode && hasInitialBalance) {
          const applied = await couponService.applyCouponWithinTransaction(
            creator.tenantId,
            {
              code: data.couponCode,
              customerId: customer.id,
              amount: initialMain,
              appliesTo: "recharge",
              // NEW (branch-scope) - same reasoning as recharge() above.
              locationId: data.locationId,
            },
            transaction,
          );
          couponId = applied.couponId;
          discountAmount = applied.discountAmount;
        }
        const finalAmount = Number((initialMain - discountAmount).toFixed(2));
        const discountPct =
          initialMain > 0
            ? Number(((discountAmount / initialMain) * 100).toFixed(2))
            : 0;

        if (data.splits) {
          const splitTotal = Number(
            data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
          );
          if (splitTotal !== finalAmount) {
            throw new BadRequestError(
              `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
            );
          }
        }

        let receiptNumber: string | null = null;
        if (hasInitialBalance) {
          receiptNumber =
            await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
              creator.tenantId,
              data.locationId,
              transaction,
            );

          const tx = await walletTransactionRepository.createWithinTransaction(
            creator.tenantId,
            {
              cardId: card.id,
              locationId: data.locationId,
              cashierId: creator.userId,
              type: "recharge",
              amountMain: initialMain.toFixed(2),
              amountBonus: initialBonus.toFixed(2),
              amountTickets: 0,
              discountPct: discountPct.toFixed(2),
              couponId,
              discountAmount: couponId ? discountAmount.toFixed(2) : null,
              finalAmount: finalAmount.toFixed(2),
              paymentMode: data.splits ? "MIXED" : data.paymentMode!,
              packageId: null,
              referenceId,
              receiptNumber,
              balanceAfterMain: initialMain.toFixed(2),
              balanceAfterBonus: initialBonus.toFixed(2),
              balanceAfterTickets: 0,
            },
            transaction,
          );
          // NEW (Phase A)
          if (couponId) {
            await couponRedemptionRepository.createForTenant(
              creator.tenantId,
              {
                couponId,
                customerId: customer.id,
                cardId: card.id,
                referenceId: `coupon-${couponId}-${customer.id}-${Date.now()}`,
                walletTransactionId: tx.id,
              } as any,
              { transaction },
            );
          }
          if (data.splits) {
            await paymentSplitRepository.createManyWithinTransaction(
              creator.tenantId,
              tx.id,
              data.splits,
              transaction,
            );
          }
        }

        return { customer, card, receiptNumber, stock };
      },
    );

    return {
      customer: {
        id: result.customer.id,
        name: result.customer.name,
        phone: result.customer.phone,
      },
      card: this.toSummary(result.card),
      receiptNumber: result.receiptNumber,
      // NEW - same "Bronze issued instead of Gold" banner support as
      // issueCard/reissueCard.
      categorySubstituted: result.stock.substituted,
      requestedCategoryId: result.stock.requestedCategoryId,
    };
  }

  // NEW - onboards a customer from the OLD, separate software system
  // that isn't integrated with this one at all. The cashier reads
  // that customer's balance/bonus/tickets off the old system's own
  // screen and types them in here manually - there is no data import,
  // no shared database, no API between the two systems. This method
  // exists specifically so that manual entry produces a real,
  // auditable wallet transaction (type: "migration_credit") instead
  // of a raw balance edit with no trail.
  //
  // Deliberately mirrors registerCustomerWithCard()'s two branches
  // (brand-new RFID vs. reusing a previously-reset card) and its
  // card-stock reservation - a migrated customer still needs a real
  // physical card handed to them today, so the same stock check
  // applies. The one thing this method does NOT do is validate any
  // payment - there's no paymentMode, no splits, because no money is
  // being collected. The whole point of migration_credit as its own
  // type is that it must never be counted as revenue anywhere
  // getRevenue() or the reports sum "recharge" transactions.
  // Public entry. With legacy_migration mode "off" (default) this behaves
  // exactly as before. Otherwise the secure gate verifies the signed code,
  // OTP and approvals, and supplies the amounts.
  async migrateLegacyCustomer(
    creator: CreatorContext,
    data: MigrateLegacyCustomerDTO,
  ) {
    const gate = await legacyMigrationService.gate(creator, data);

    if (gate.kind === "replay") {
      // Same request sent twice (double click / retry): return the original.
      const card = await cardRepository.findByIdForTenant(
        creator.tenantId,
        gate.cardId,
      );
      const customer = await customerRepository.findByIdForTenant(
        creator.tenantId,
        gate.customerId,
      );
      if (card && customer) {
        return {
          customer: {
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
          },
          card: this.toSummary(card),
          receiptNumber: null,
          migrated: true,
          replayed: true,
          categorySubstituted: false,
          requestedCategoryId: null,
        };
      }
      throw new ConflictError("This old card was already migrated.");
    }

    const prepared = gate.kind === "prepared" ? gate.prepared : null;
    const result = await this.executeLegacyMigration(creator, data, prepared);
    if (prepared) {
      await prepared.afterCommit({
        customerId: result.customer.id,
        cardId: result.card.id,
        locationId: data.locationId,
      });
    }
    return result;
  }

  // Customer already migrated once and later finds another old card.
  // Adds the signed balance to their CURRENT card (same rules as the first
  // migration, plus a phone check against the number on file).
  async migrateAdditionalLegacy(
    creator: CreatorContext,
    cardId: string,
    dto: LegacyAdditionalDTO,
  ) {
    const cardInfo = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!cardInfo || !cardInfo.customerId) {
      throw new NotFoundError("Card not found or not linked to a customer");
    }
    const customer = await customerRepository.findByIdForTenant(
      creator.tenantId,
      cardInfo.customerId,
    );
    if (!customer) throw new NotFoundError("Customer not found");

    const prepared = await legacyMigrationService.prepareAdditional(
      creator,
      {
        id: cardInfo.id,
        customerId: cardInfo.customerId,
        issuedLocationId: cardInfo.issuedLocationId ?? null,
      },
      customer.phone,
      dto,
    );
    const locationId = prepared.locationId;
    const referenceId = uuidv4();

    const out = await sequelize.transaction(
      async (transaction: Transaction) => {
        const card = await cardRepository.findByIdForUpdate(
          creator.tenantId,
          cardId,
          transaction,
        );
        if (!card || card.status !== "active") {
          throw new BadRequestError("This card is not active");
        }
        const newMain = parseFloat(card.mainBalance) + prepared.main;
        const newBonus = parseFloat(card.bonusBalance) + prepared.bonus;
        const newTickets = card.ticketBalance + prepared.tickets;

        await cardRepository.updateForTenant(
          creator.tenantId,
          card.id,
          {
            mainBalance: newMain.toFixed(2),
            bonusBalance: newBonus.toFixed(2),
            ticketBalance: newTickets,
          } as any,
          { transaction },
        );

        const receiptNumber =
          await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
            creator.tenantId,
            locationId,
            transaction,
          );

        const walletTx =
          await walletTransactionRepository.createWithinTransaction(
            creator.tenantId,
            {
              cardId: card.id,
              locationId,
              cashierId: creator.userId,
              type: "migration_credit" as const,
              amountMain: prepared.main.toFixed(2),
              amountBonus: prepared.bonus.toFixed(2),
              amountTickets: prepared.tickets,
              discountPct: "0.00",
              finalAmount: "0.00",
              paymentMode: null,
              packageId: null,
              referenceId,
              receiptNumber,
              balanceAfterMain: newMain.toFixed(2),
              balanceAfterBonus: newBonus.toFixed(2),
              balanceAfterTickets: newTickets,
            },
            transaction,
          );

        await this.evaluateVipStatusWithinTransaction(
          creator.tenantId,
          customer.id,
          locationId,
          newMain,
          transaction,
        );

        await prepared.persist(transaction, {
          customerId: customer.id,
          cardId: card.id,
          walletTransactionId: walletTx.id,
        });
        return { receiptNumber, newMain, newBonus, newTickets };
      },
    );

    await prepared.afterCommit({
      customerId: customer.id,
      cardId,
      locationId,
    });
    return {
      added: {
        main: prepared.main,
        bonus: prepared.bonus,
        tickets: prepared.tickets,
      },
      newBalance: {
        main: out.newMain,
        bonus: out.newBonus,
        tickets: out.newTickets,
      },
      receiptNumber: out.receiptNumber,
    };
  }

  // Store Manager / super admin only: customer has no old card AND no record.
  async migrateLegacyManual(creator: CreatorContext, dto: LegacyManualDTO) {
    const prepared = await legacyMigrationService.prepareManual(creator, dto);
    const result = await this.executeLegacyMigration(
      creator,
      {
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        dob: dto.dob,
        locationId: dto.locationId,
        rfidUid: dto.rfidUid,
        categoryId: dto.categoryId,
      } as MigrateLegacyCustomerDTO,
      prepared,
    );
    await prepared.afterCommit({
      customerId: result.customer.id,
      cardId: result.card.id,
      locationId: dto.locationId,
    });
    return result;
  }

  private async executeLegacyMigration(
    creator: CreatorContext,
    data: MigrateLegacyCustomerDTO,
    prepared: PreparedMigration | null,
  ) {
    await this.assertLocationAllowed(creator, data.locationId);

    const location = await locationRepository.findByIdForTenant(
      creator.tenantId,
      data.locationId,
    );
    if (!location) {
      throw new BadRequestError(
        `Location ${data.locationId} not found for this tenant`,
      );
    }

    // When the secure migration check is ON, the amounts come from the
    // SIGNED code (prepared), never from the request body.
    const mainBalance = prepared
      ? prepared.main
      : (data.legacyMainBalance ?? 0);
    const bonusBalance = prepared
      ? prepared.bonus
      : (data.legacyBonusBalance ?? 0);
    const ticketBalance = prepared
      ? prepared.tickets
      : (data.legacyTicketBalance ?? 0);
    const legacyKey = prepared
      ? prepared.primaryKey
      : (data.legacyReference ?? null);

    const existingCard = await cardRepository.findByRfidForTenant(
      creator.tenantId,
      data.rfidUid,
    );

    const referenceId = uuidv4();

    // Shared by both branches below - the actual migration audit
    // trail. amountMain/amountBonus carry the migrated cash-value
    // balance; amountTickets carries the migrated token count on the
    // exact same row, since this is one migration event, not three
    // separate actions. finalAmount is 0.00 deliberately - nothing
    // was actually collected today.
    const buildMigrationTxPayload = (
      cardId: string,
      receiptNumber: string | null,
    ) => ({
      cardId,
      locationId: data.locationId,
      cashierId: creator.userId,
      type: "migration_credit" as const,
      amountMain: mainBalance.toFixed(2),
      amountBonus: bonusBalance.toFixed(2),
      amountTickets: ticketBalance,
      discountPct: "0.00",
      finalAmount: "0.00",
      paymentMode: null,
      packageId: null,
      referenceId,
      receiptNumber,
      balanceAfterMain: mainBalance.toFixed(2),
      balanceAfterBonus: bonusBalance.toFixed(2),
      balanceAfterTickets: ticketBalance,
    });

    if (existingCard) {
      if (existingCard.status !== "unassigned" || existingCard.customerId) {
        throw new ConflictError(
          `RFID "${data.rfidUid}" is already registered to a card`,
        );
      }

      const result = await sequelize.transaction(
        async (transaction: Transaction) => {
          // NEW (Card Categories, final phase) - same treatment as
          // registerCustomerWithCard's existingCard branch: a migrated
          // customer still gets handed a REAL physical card today, so
          // it draws from card_category_stock. The card's own
          // previously-assigned category (if any) carries over as the
          // explicit pick.
          //
          // FIXED (multi-branch Card Categories) - same cross-branch
          // translation as registerCustomerWithCard above - see
          // resolveCrossBranchCategoryId's comment for why a raw
          // existingCard.categoryId carryover could never find stock at
          // a branch other than the one the card was last issued at.
          const stock = await cardCategoryService.resolveAndReserveStock(
            creator.tenantId,
            data.locationId,
            transaction,
            {
              explicitCategoryId:
                data.categoryId ??
                (await cardCategoryService.resolveCrossBranchCategoryId(
                  creator.tenantId,
                  data.locationId,
                  existingCard.categoryId,
                )) ??
                (await this.resolveExplicitCategoryId(
                  creator.tenantId,
                  data.locationId,
                  null,
                )),
              // CHANGED - the migrated card's category follows the card's
              // WHOLE old value (main + bonus), the same way the cashier
              // hands the physical card out. It used to look at main only.
              amount: mainBalance + bonusBalance,
            },
          );

          const customer = await customerRepository.createForTenant(
            creator.tenantId,
            {
              locationId: data.locationId,
              name: data.name,
              phone: data.phone,
              email: data.email ?? null,
              dob: data.dob ?? null,
              createdBy: creator.userId,
              legacyGuid: legacyKey,
            } as any,
            { transaction },
          );

          await cardRepository.updateForTenant(
            creator.tenantId,
            existingCard.id,
            {
              customerId: customer.id,
              issuedLocationId: data.locationId,
              mainBalance: mainBalance.toFixed(2),
              bonusBalance: bonusBalance.toFixed(2),
              ticketBalance,
              expireDate: this.defaultExpireDate(),
              categoryId: stock.categoryId, // NEW
              status: "active",
              assignedAt: new Date(),
            } as any,
            { transaction },
          );

          await this.evaluateVipStatusWithinTransaction(
            creator.tenantId,
            customer.id,
            data.locationId,
            mainBalance,
            transaction,
          );

          const receiptNumber =
            await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
              creator.tenantId,
              data.locationId,
              transaction,
            );

          const walletTx =
            await walletTransactionRepository.createWithinTransaction(
              creator.tenantId,
              buildMigrationTxPayload(existingCard.id, receiptNumber),
              transaction,
            );

          if (prepared) {
            await prepared.persist(transaction, {
              customerId: customer.id,
              cardId: existingCard.id,
              walletTransactionId: walletTx.id,
            });
          }

          return { customer, receiptNumber, stock };
        },
      );

      const refreshedCard = await cardRepository.findByIdForTenant(
        creator.tenantId,
        existingCard.id,
      );
      return {
        customer: {
          id: result.customer.id,
          name: result.customer.name,
          phone: result.customer.phone,
        },
        card: this.toSummary(refreshedCard!),
        receiptNumber: result.receiptNumber,
        migrated: true,
        categorySubstituted: result.stock.substituted,
        requestedCategoryId: result.stock.requestedCategoryId,
      };
    }

    const rfidTaken = await cardRepository.isRfidTaken(
      creator.tenantId,
      data.rfidUid,
    );
    if (rfidTaken) {
      throw new ConflictError(
        `RFID "${data.rfidUid}" is already registered to a card`,
      );
    }

    const result = await sequelize.transaction(
      async (transaction: Transaction) => {
        // NEW (Card Categories, final phase) - a brand-new card, same
        // full resolution chain as registerCustomerWithCard's own
        // brand-new branch. No packageId on this DTO (a legacy
        // migration isn't tied to a package sale), so it's explicit
        // pick -> single-active-category auto-pick -> amount-range
        // match against the migrated balance.
        const stock = await cardCategoryService.resolveAndReserveStock(
          creator.tenantId,
          data.locationId,
          transaction,
          {
            explicitCategoryId: await this.resolveExplicitCategoryId(
              creator.tenantId,
              data.locationId,
              data.categoryId,
            ),
            // CHANGED - main + bonus (see the same change above).
            amount: mainBalance + bonusBalance,
          },
        );

        const customer = await customerRepository.createForTenant(
          creator.tenantId,
          {
            locationId: data.locationId,
            name: data.name,
            phone: data.phone,
            email: data.email ?? null,
            dob: data.dob ?? null,
            createdBy: creator.userId,
            legacyGuid: legacyKey,
          } as any,
          { transaction },
        );

        const card = await cardRepository.createForTenant(
          creator.tenantId,
          {
            customerId: customer.id,
            issuedLocationId: data.locationId,
            rfidUid: data.rfidUid,
            categoryId: stock.categoryId, // NEW
            expireDate: this.defaultExpireDate(),
            mainBalance: mainBalance.toFixed(2),
            bonusBalance: bonusBalance.toFixed(2),
            ticketBalance,
            status: "active",
            assignedAt: new Date(),
            legacyGuid: null,
          } as any,
          { transaction },
        );

        await this.evaluateVipStatusWithinTransaction(
          creator.tenantId,
          customer.id,
          data.locationId,
          mainBalance,
          transaction,
        );

        const receiptNumber =
          await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
            creator.tenantId,
            data.locationId,
            transaction,
          );

        const walletTx =
          await walletTransactionRepository.createWithinTransaction(
            creator.tenantId,
            buildMigrationTxPayload(card.id, receiptNumber),
            transaction,
          );

        if (prepared) {
          await prepared.persist(transaction, {
            customerId: customer.id,
            cardId: card.id,
            walletTransactionId: walletTx.id,
          });
        }

        return { customer, card, receiptNumber, stock };
      },
    );

    return {
      customer: {
        id: result.customer.id,
        name: result.customer.name,
        phone: result.customer.phone,
      },
      card: this.toSummary(result.card),
      receiptNumber: result.receiptNumber,
      migrated: true,
      categorySubstituted: result.stock.substituted,
      requestedCategoryId: result.stock.requestedCategoryId,
    };
  }

  async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
    // NEW (multi-branch) - the actor must be allowed to act at the
    // branch they say they're resetting from (super_admin exempt),
    // same check reissueCard/issueCard already use. This is what lets
    // getCardResetHistory show the reset to the RIGHT branch's
    // manager below, not just the card's home branch.
    await this.assertLocationAllowed(creator, data.locationId);

    return sequelize.transaction(async (transaction) => {
      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        cardId,
        transaction,
      );
      if (!card) throw new NotFoundError("Card not found");
      if (!card.customerId)
        throw new BadRequestError("This card isn't linked to a customer");

      const mainBalance = parseFloat(card.mainBalance);
      const bonusBalance = parseFloat(card.bonusBalance);

      if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
        throw new BadRequestError(
          `This card still has ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before resetting.`,
        );
      }

      await cardResetLogRepository.createForTenant(
        creator.tenantId,
        {
          cardId: card.id,
          previousCustomerId: card.customerId,
          resetBy: creator.userId,
          locationId: data.locationId,
          reason: data.reason,
          remarks: data.remarks ?? null,
          mainBalanceAtReset: mainBalance.toFixed(2),
          bonusBalanceAtReset: bonusBalance.toFixed(2),
          ticketBalanceAtReset: card.ticketBalance,
        } as any,
        { transaction },
      );

      await customerRepository.updateForTenant(
        creator.tenantId,
        card.customerId,
        { deletedAt: new Date() } as any,
        { transaction },
      );

      // FIXED (multi-branch Card Categories) - the physical card is
      // back in hand RIGHT NOW at data.locationId (wherever this reset
      // is actually happening), which is very often NOT card.issued
      // LocationId (wherever it was first issued or last reissued -
      // see Amritsar/Jalandhar in the bug report this was written for).
      // Crediting the stock back to the card's old, distant home branch
      // is wrong twice over: the branch that actually has the physical
      // card sitting at its counter sees no increase at all, while a
      // phantom +1 appears at a branch that has no such card anywhere
      // near it. resolveCrossBranchCategoryId translates the card's
      // category to THIS branch's own same-named equivalent (same
      // helper reissueCard uses on the reservation side) before the
      // release, and the card record itself is updated to match - its
      // home branch and category now genuinely follow wherever it
      // physically sits, exactly like reissueCard already does for a
      // brand-new card.
      const releaseCategoryId =
        await cardCategoryService.resolveCrossBranchCategoryId(
          creator.tenantId,
          data.locationId,
          card.categoryId,
        );

      await card.update(
        {
          customerId: null,
          mainBalance: "0.00",
          bonusBalance: "0.00",
          ticketBalance: 0,
          timePlayBalance: "0.00",
          status: "unassigned",
          assignedAt: null,
          previousCardId: null,
          issuedLocationId: data.locationId,
          categoryId: releaseCategoryId,
        } as any,
        { transaction },
      );

      // A pre-migration card with no categoryId at all (or one with no
      // name-equivalent at this branch) resolves to null here, same
      // graceful no-op releaseStockWithinTransaction already treats a
      // null categoryId as - nothing to credit back, nothing crashes.
      await cardCategoryService.releaseStockWithinTransaction(
        creator.tenantId,
        data.locationId,
        releaseCategoryId,
        transaction,
      );

      return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
    });
  }

  async recycleLostCard(
    creator: CreatorContext,
    cardId: string,
    data: RecycleLostCardDTO,
  ) {
    return sequelize.transaction(async (transaction) => {
      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        cardId,
        transaction,
      );
      if (!card) throw new NotFoundError("Card not found");
      if (card.status !== "lost") {
        throw new BadRequestError(
          "Only a card marked lost can be recycled this way",
        );
      }

      const mainBalance = parseFloat(card.mainBalance);
      const bonusBalance = parseFloat(card.bonusBalance);

      if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
        throw new BadRequestError(
          `This card still shows ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before recycling.`,
        );
      }

      const previousCustomerId = card.customerId;
      if (!previousCustomerId) {
        throw new BadRequestError(
          "This card has no previous customer on record",
        );
      }

      await cardResetLogRepository.createForTenant(
        creator.tenantId,
        {
          cardId: card.id,
          previousCustomerId,
          resetBy: creator.userId,
          reason: "card_recycled_after_reissue",
          remarks: data.remarks ?? null,
          mainBalanceAtReset: mainBalance.toFixed(2),
          bonusBalanceAtReset: bonusBalance.toFixed(2),
          ticketBalanceAtReset: card.ticketBalance,
        } as any,
        { transaction },
      );

      await cardRepository.updateForTenant(
        creator.tenantId,
        card.id,
        {
          customerId: null,
          mainBalance: "0.00",
          bonusBalance: "0.00",
          ticketBalance: 0,
          timePlayBalance: "0.00",
          status: "unassigned",
          assignedAt: null,
          previousCardId: null,
        } as any,
        { transaction },
      );

      // NEW (Card Categories, final phase) - same reasoning as
      // resetCard above: a lost card being recycled is a physical card
      // genuinely coming BACK into hand (it was never actually lost,
      // or was found after a reissue already replaced it), so its
      // category's stock count is credited back by 1 here too.
      await cardCategoryService.releaseStockWithinTransaction(
        creator.tenantId,
        card.issuedLocationId,
        card.categoryId,
        transaction,
      );

      return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
    });
  }

  // FIXED - the actual bug from the pagination audit. This was a bare
  // findAll() with no limit/offset - every lost card at a branch,
  // every time, no matter how many. findAndCountAll now does the real
  // limiting, and the N+1 reissue lookup below only runs on this
  // page's cards, not every lost card the tenant has ever had.
  async listLostCards(
    creator: CreatorContext,
    locationId?: string,
    page = 1,
    pageSize = 25,
  ) {
    const where: any = { tenantId: creator.tenantId, status: "lost" };
    if (creator.role === "tenant_super_admin") {
      if (locationId) where.issuedLocationId = locationId;
    } else {
      // CHANGED (multi-branch) - a card only ever becomes "lost" as a
      // side effect of reissueCard(), and that reissue can happen at a
      // DIFFERENT branch than the card's own home (issuedLocationId),
      // which never gets touched on the old card. So a branch must see
      // a lost card both when it's their own card's home branch (as
      // before) AND when the loss/reissue actually happened at their
      // branch - otherwise the branch where the customer physically
      // reported it lost would never see it in this list.
      const reissuesAtOwnBranch = await CardReissue.findAll({
        where: {
          tenantId: creator.tenantId,
          locationId: { [Op.in]: creator.locationIds },
        },
        attributes: ["oldCardId"],
      });
      const lostAtOwnBranchIds = reissuesAtOwnBranch.map((r) => r.oldCardId);

      where[Op.or as any] = [
        { issuedLocationId: { [Op.in]: creator.locationIds } },
        {
          id: {
            [Op.in]: lostAtOwnBranchIds.length ? lostAtOwnBranchIds : [null],
          },
        },
      ];
    }

    const { rows: cards, count } = await Card.findAndCountAll({
      where,
      include: [
        {
          model: Customer,
          paranoid: false,
          attributes: ["id", "name", "phone"],
        },
        { model: Location, attributes: ["id", "name"] },
      ],
      order: [["updatedAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      distinct: true,
    });

    const results = await Promise.all(
      cards.map(async (card) => {
        const reissue = await CardReissue.findOne({
          where: { tenantId: creator.tenantId, oldCardId: card.id },
          include: [
            {
              model: Card,
              as: "newCard",
              attributes: ["id", "rfidUid", "status"],
            },
            { model: User, as: "processor", attributes: ["id", "name"] },
            // NEW (multi-branch) - the branch where this card was
            // actually reported lost/reissued, which can differ from
            // the card's own home branch above.
            { model: Location, attributes: ["id", "name"] },
          ],
          order: [["createdAt", "DESC"]],
        });
        return {
          ...card.toJSON(),
          reissuedAs: reissue ? reissue.toJSON() : null,
          lostAtLocationId: reissue ? reissue.locationId : null,
          lostAtLocationName: (reissue as any)?.Location?.name ?? null,
        };
      }),
    );

    return {
      cards: results,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  async archiveCard(
    creator: CreatorContext,
    cardId: string,
    data: ArchiveCardDTO,
  ) {
    const card = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!card) throw new NotFoundError("Card not found");
    if (card.status !== "unassigned") {
      throw new BadRequestError(
        "Only an unassigned (already recycled) card can be archived",
      );
    }
    await cardRepository.updateForTenant(creator.tenantId, card.id, {
      deletedAt: new Date(),
    } as any);
    return { cardId: card.id, archived: true };
  }

  async reverseLastTransaction(
    creator: CreatorContext,
    transactionId: string,
    data: ReverseTransactionDTO,
  ) {
    // NEW - recording how the money was handed back needs the
    // "cards.refund" permission. A plain reversal (no payout) is untouched.
    if ((data as any).payout) {
      await cardRefundService.assertCanRecordPayout(creator);
    }
    return sequelize.transaction(async (transaction) => {
      const txn = await walletTransactionRepository.findByIdForTenant(
        creator.tenantId,
        transactionId,
        { transaction },
      );
      if (!txn) throw new NotFoundError("Transaction not found");
      // NEW (multi-branch) - a transaction is reversible only from the
      // branch where it actually happened (txn.locationId), not by
      // whichever branch the card's customer happens to be a "home"
      // member of. A tenant_super_admin can still reverse from
      // anywhere. This stops Branch B from reversing a sale that
      // happened at Branch A just because the card is one Branch B
      // also served the same customer on.
      if (
        creator.role !== "tenant_super_admin" &&
        !creator.locationIds.includes(txn.locationId)
      ) {
        throw new ForbiddenError(
          "You can only reverse a transaction that happened at your own branch",
        );
      }
      if (txn.isReversed) {
        throw new BadRequestError("This transaction has already been reversed");
      }
      if (txn.type === "reversal") {
        throw new BadRequestError("A reversal entry can't itself be reversed");
      }
      // NEW - refunds and conversions have their own proof records and their
      // own (same-day, checked) undo path - they can't be undone with the
      // generic reverse, which would add the wrong balances back.
      if (txn.type === "merge_credit") {
        // The merged-from cards were already blanked and their balance moved
        // in. Deducting it again would make that money vanish, so a merge is
        // never reversed here.
        throw new BadRequestError(
          "A card merge can't be reversed here - the other card was already blanked and its balance moved in, so reversing would make that money disappear. If it was a mistake, ask the owner to fix it with a manager adjustment.",
        );
      }
      if (txn.type === "balance_refund" || txn.type === "conversion") {
        throw new BadRequestError(
          txn.type === "balance_refund"
            ? "A card refund can't be reversed here. If it was a mistake, add the amount back with a manager adjustment."
            : "Undo a conversion from the card's conversion history, not from here.",
        );
      }

      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        txn.cardId,
        transaction,
      );
      if (!card) throw new NotFoundError("Card not found");

      const latest = await walletTransactionRepository.findLatestForCard(
        creator.tenantId,
        txn.cardId,
      );
      if (!latest || latest.id !== txn.id) {
        throw new BadRequestError(
          "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
        );
      }

      const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
      const deltaMain = sign * parseFloat(txn.amountMain);
      const deltaBonus = sign * parseFloat(txn.amountBonus);
      const deltaTickets = sign * (txn.amountTickets ?? 0);

      const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
        2,
      );
      const newBonusBalance = (
        parseFloat(card.bonusBalance) + deltaBonus
      ).toFixed(2);
      const newTicketBalance = card.ticketBalance + deltaTickets;

      if (
        Number(newMainBalance) < 0 ||
        Number(newBonusBalance) < 0 ||
        newTicketBalance < 0
      ) {
        throw new BadRequestError(
          "Reversing this would push the card below zero - some of that balance has already been spent.",
        );
      }

      await card.update(
        {
          mainBalance: newMainBalance,
          bonusBalance: newBonusBalance,
          ticketBalance: newTicketBalance,
        } as any,
        { transaction },
      );

      await walletTransactionRepository.updateForTenant(
        creator.tenantId,
        txn.id,
        {
          isReversed: true,
          reversedAt: new Date(),
          reversedBy: creator.userId,
          reversalReason: data.reason,
          reversalRemarks: data.remarks ?? null,
        } as any,
        { transaction },
      );

      // NEW - reversing a legacy migration / card merge must also RELEASE its
      // claim(s). Otherwise the old card stays "already migrated" for ever and
      // cannot be migrated again to the right customer. The claim is kept as
      // "voided" (never deleted) so the audit trail survives. Runs in the same
      // DB transaction as the reversal. Does nothing for any other txn type.
      if (txn.type === "migration_credit") {
        await LegacyMigrationClaim.update(
          { status: "voided" },
          {
            where: {
              tenantId: creator.tenantId,
              walletTransactionId: txn.id,
              status: "active",
            },
            transaction,
          },
        );
      }

      const reversalRow =
        await walletTransactionRepository.createWithinTransaction(
          creator.tenantId,
          {
            cardId: txn.cardId,
            locationId: txn.locationId,
            cashierId: creator.userId,
            type: "reversal",
            amountMain: deltaMain.toFixed(2),
            amountBonus: deltaBonus.toFixed(2),
            amountTickets: deltaTickets,
            discountPct: "0.00",
            finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
            paymentMode: null,
            packageId: txn.packageId ?? null,
            referenceId: `reversal-${txn.id}`,
            balanceAfterMain: newMainBalance,
            balanceAfterBonus: newBonusBalance,
            balanceAfterTickets: newTicketBalance,
          },
          transaction,
        );

      // NEW - OPTIONAL: how the money was handed back to the customer (cash /
      // UPI / card / bank / "never paid"). Not sent => nothing changes, the
      // reversal behaves exactly as it always did.
      let payoutRecord: any = null;
      if ((data as any).payout) {
        payoutRecord = await cardRefundService.recordReversalPayout(
          creator as any,
          txn,
          reversalRow.id,
          (data as any).payout,
          transaction,
        );
      }

      // NEW - a reversed recharge must also take back the VIP it earned (e.g. a
      // mistaken Rs 30,000 recharge). Recomputed from the customer's latest recharge
      // that is STILL valid; a superadmin override ('on'/'off') is left alone.
      if (txn.type === "recharge" && card.customerId) {
        await vipService.recomputeAutoWithinTransaction(
          creator.tenantId,
          card.customerId,
          transaction,
        );
      }

      return {
        transactionId: txn.id,
        reversed: true,
        payout: payoutRecord
          ? {
              id: payoutRecord.id,
              refundNumber: payoutRecord.refundNumber,
              refundMode: payoutRecord.refundMode,
              amount: Number(payoutRecord.amount),
            }
          : null,
        newMainBalance,
        newBonusBalance,
        newTicketBalance,
      };
    });
  }

  // NEW - reverse ANY of a card's transactions from today, not just
  // the single most-recent one reverseLastTransaction above is
  // limited to. Real case this exists for: a customer tapped the
  // card 3-4 times by mistake and only wants the 2nd tap undone -
  // reverseLastTransaction can only ever touch the newest entry, so
  // it can't do that at all.
  //
  // CHANGED - this used to also cascade-reverse every other
  // transaction that happened on the card AFTER the target, today,
  // automatically. That's deliberately gone now: this reverses ONLY
  // the one transaction it's asked to, full stop. Every one of
  // today's transactions shows its own independent "reverse" option
  // on the frontend, and the manager picks each one by hand - never
  // an automatic chain of reversals the manager didn't explicitly
  // ask for. Reversing out of order is still safe math-wise (the
  // balance delta is just added back, same as reverseLastTransaction
  // does for the newest entry) - only the stored balanceAfter* on
  // later rows becomes a historical snapshot rather than "still the
  // live balance", which is fine, it's audit trail, not the balance
  // itself.
  //
  // Deliberately TODAY-only (IST) - once a day has passed this must
  // stay exactly as locked as reverseLastTransaction already is; a
  // closed day is never easier to undo than an open one.
  async reverseTransactionCascade(
    creator: CreatorContext,
    transactionId: string,
    data: ReverseTransactionDTO,
  ) {
    // NEW - recording how the money was handed back needs the
    // "cards.refund" permission. A plain reversal (no payout) is untouched.
    if ((data as any).payout) {
      await cardRefundService.assertCanRecordPayout(creator);
    }
    return sequelize.transaction(async (transaction) => {
      const txn = await walletTransactionRepository.findByIdForTenant(
        creator.tenantId,
        transactionId,
        { transaction },
      );
      if (!txn) throw new NotFoundError("Transaction not found");
      // NEW (multi-branch) - same own-branch-only rule as
      // reverseLastTransaction above: reversal is scoped to the
      // branch where the transaction happened, not the card's home
      // branch. tenant_super_admin is exempt.
      if (
        creator.role !== "tenant_super_admin" &&
        !creator.locationIds.includes(txn.locationId)
      ) {
        throw new ForbiddenError(
          "You can only reverse a transaction that happened at your own branch",
        );
      }
      if (txn.isReversed) {
        throw new BadRequestError("This transaction has already been reversed");
      }
      if (txn.type === "reversal") {
        throw new BadRequestError("A reversal entry can't itself be reversed");
      }
      // NEW - refunds and conversions have their own proof records and their
      // own (same-day, checked) undo path - they can't be undone with the
      // generic reverse, which would add the wrong balances back.
      if (txn.type === "merge_credit") {
        // The merged-from cards were already blanked and their balance moved
        // in. Deducting it again would make that money vanish, so a merge is
        // never reversed here.
        throw new BadRequestError(
          "A card merge can't be reversed here - the other card was already blanked and its balance moved in, so reversing would make that money disappear. If it was a mistake, ask the owner to fix it with a manager adjustment.",
        );
      }
      if (txn.type === "balance_refund" || txn.type === "conversion") {
        throw new BadRequestError(
          txn.type === "balance_refund"
            ? "A card refund can't be reversed here. If it was a mistake, add the amount back with a manager adjustment."
            : "Undo a conversion from the card's conversion history, not from here.",
        );
      }

      const todayStart = istStart(istTodayISO());
      if (new Date(txn.createdAt) < todayStart) {
        throw new BadRequestError(
          "Only today's transactions can be reversed this way - once a day has passed, it's locked.",
        );
      }

      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        txn.cardId,
        transaction,
      );
      if (!card) throw new NotFoundError("Card not found");

      const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
      const deltaMain = sign * parseFloat(txn.amountMain);
      const deltaBonus = sign * parseFloat(txn.amountBonus);
      const deltaTickets = sign * (txn.amountTickets ?? 0);

      const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
        2,
      );
      const newBonusBalance = (
        parseFloat(card.bonusBalance) + deltaBonus
      ).toFixed(2);
      const newTicketBalance = card.ticketBalance + deltaTickets;

      if (
        Number(newMainBalance) < 0 ||
        Number(newBonusBalance) < 0 ||
        newTicketBalance < 0
      ) {
        throw new BadRequestError(
          "Reversing this would push the card below zero - some of that balance has already been spent.",
        );
      }

      // NEW - a package sale also gave the card PLAY TIME (and a
      // customer_packages record). Reversing only the money used to leave
      // that time on the card, so a wrongly sold package could still be
      // played. Take the time back and cancel the package record in the same
      // DB transaction. Never touches anything but a package sale's own row.
      let newTimePlayBalance = card.timePlayBalance;
      if (txn.type === "recharge" && txn.packageId) {
        const around = 60_000;
        const sold = await CustomerPackage.findOne({
          where: {
            tenantId: creator.tenantId,
            cardId: txn.cardId,
            packageId: txn.packageId,
            status: "active",
            createdAt: {
              [Op.between]: [
                new Date(new Date(txn.createdAt).getTime() - around),
                new Date(new Date(txn.createdAt).getTime() + around),
              ],
            },
          },
          order: [["createdAt", "DESC"]],
          transaction,
        });
        if (sold) {
          const giveBack = parseFloat(sold.durationHours ?? "0");
          if (giveBack > 0) {
            newTimePlayBalance = Math.max(
              0,
              parseFloat(card.timePlayBalance ?? "0") - giveBack,
            ).toFixed(2);
          }
          await sold.update({ status: "cancelled" } as any, { transaction });
        }
      }

      await card.update(
        {
          mainBalance: newMainBalance,
          bonusBalance: newBonusBalance,
          ticketBalance: newTicketBalance,
          timePlayBalance: newTimePlayBalance,
        } as any,
        { transaction },
      );

      await walletTransactionRepository.updateForTenant(
        creator.tenantId,
        txn.id,
        {
          isReversed: true,
          reversedAt: new Date(),
          reversedBy: creator.userId,
          reversalReason: data.reason,
          reversalRemarks: data.remarks ?? null,
        } as any,
        { transaction },
      );

      // NEW - reversing a legacy migration / card merge must also RELEASE its
      // claim(s). Otherwise the old card stays "already migrated" for ever and
      // cannot be migrated again to the right customer. The claim is kept as
      // "voided" (never deleted) so the audit trail survives. Runs in the same
      // DB transaction as the reversal. Does nothing for any other txn type.
      if (txn.type === "migration_credit") {
        await LegacyMigrationClaim.update(
          { status: "voided" },
          {
            where: {
              tenantId: creator.tenantId,
              walletTransactionId: txn.id,
              status: "active",
            },
            transaction,
          },
        );
      }

      const reversalRow =
        await walletTransactionRepository.createWithinTransaction(
          creator.tenantId,
          {
            cardId: txn.cardId,
            locationId: txn.locationId,
            cashierId: creator.userId,
            type: "reversal",
            amountMain: deltaMain.toFixed(2),
            amountBonus: deltaBonus.toFixed(2),
            amountTickets: deltaTickets,
            discountPct: "0.00",
            finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
            paymentMode: null,
            packageId: txn.packageId ?? null,
            referenceId: `reversal-${txn.id}`,
            balanceAfterMain: newMainBalance,
            balanceAfterBonus: newBonusBalance,
            balanceAfterTickets: newTicketBalance,
          },
          transaction,
        );

      // NEW - OPTIONAL: how the money was handed back to the customer (cash /
      // UPI / card / bank / "never paid"). Not sent => nothing changes, the
      // reversal behaves exactly as it always did.
      let payoutRecord: any = null;
      if ((data as any).payout) {
        payoutRecord = await cardRefundService.recordReversalPayout(
          creator as any,
          txn,
          reversalRow.id,
          (data as any).payout,
          transaction,
        );
      }

      // NEW - a reversed recharge must also take back the VIP it earned (e.g. a
      // mistaken Rs 30,000 recharge). Recomputed from the customer's latest recharge
      // that is STILL valid; a superadmin override ('on'/'off') is left alone.
      if (txn.type === "recharge" && card.customerId) {
        await vipService.recomputeAutoWithinTransaction(
          creator.tenantId,
          card.customerId,
          transaction,
        );
      }

      return {
        transactionId: txn.id,
        reversed: true,
        payout: payoutRecord
          ? {
              id: payoutRecord.id,
              refundNumber: payoutRecord.refundNumber,
              refundMode: payoutRecord.refundMode,
              amount: Number(payoutRecord.amount),
            }
          : null,
        // Kept for frontend compatibility (CashierPOS reads
        // alsoReversed) - always empty now since this no longer
        // cascades. Every other today transaction on this card is
        // untouched and still shows its own independent reverse option.
        alsoReversed: [] as string[],
        newMainBalance,
        newBonusBalance,
        newTicketBalance,
      };
    });
  }

  async addTickets(
    creator: CreatorContext,
    cardId: string,
    data: AddTicketsDTO,
  ) {
    await this.assertLocationAllowed(creator, data.locationId);

    const referenceId = data.referenceId ?? uuidv4();
    const alreadyProcessed = await walletTransactionRepository.referenceExists(
      creator.tenantId,
      referenceId,
    );
    if (alreadyProcessed) {
      throw new ConflictError(
        `Transaction "${referenceId}" was already processed - not applying it twice`,
      );
    }

    const result = await sequelize.transaction(async (transaction) => {
      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        cardId,
        transaction,
      );
      if (!card) throw new NotFoundError("Card not found");
      if (card.status !== "active") {
        throw new BadRequestError(`Card is ${card.status}, cannot add tickets`);
      }
      if (!card.customerId) {
        throw new BadRequestError("This card isn't linked to a customer");
      }

      const newTicketBalance = card.ticketBalance + data.amountTickets;

      await cardRepository.updateForTenant(
        creator.tenantId,
        cardId,
        { ticketBalance: newTicketBalance, lastPunchAt: new Date() } as any,
        { transaction },
      );

      const receiptNumber =
        await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
          creator.tenantId,
          data.locationId,
          transaction,
        );

      const tx = await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId,
          locationId: data.locationId,
          cashierId: creator.userId,
          type: "ticket_credit",
          amountMain: "0.00",
          amountBonus: "0.00",
          amountTickets: data.amountTickets,
          discountPct: "0.00",
          finalAmount: "0.00",
          paymentMode: null,
          packageId: null,
          referenceId,
          receiptNumber,
          balanceAfterMain: card.mainBalance,
          balanceAfterBonus: card.bonusBalance,
          balanceAfterTickets: newTicketBalance,
        },
        transaction,
      );

      return { card, tx, newTicketBalance, receiptNumber };
    });

    return {
      transactionId: result.tx.id,
      cardId: result.card.id,
      rfidUid: result.card.rfidUid,
      ticketsAdded: data.amountTickets,
      newTicketBalance: result.newTicketBalance,
      receiptNumber: result.receiptNumber,
    };
  }

  private async assertLocationAllowed(
    creator: CreatorContext,
    locationId: string,
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError("You can only issue cards at your own branch");
    }
  }

  private defaultExpireDate(): string {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 1);
    return date.toISOString().slice(0, 10);
  }

  private toSummary(card: Card) {
    return {
      id: card.id,
      customerId: card.customerId,
      rfidUid: card.rfidUid,
      mainBalance: card.mainBalance,
      bonusBalance: card.bonusBalance,
      ticketBalance: card.ticketBalance,
      timePlayBalance: card.timePlayBalance,
      status: card.status,
      expireDate: card.expireDate,
      lastPunchAt: card.lastPunchAt,
      cardType: card.cardType, // NEW
      expiresAt: card.expiresAt, // NEW
      partyLabel: card.partyLabel, // NEW
      customerPackageId: card.customerPackageId, // NEW
      categoryId: card.categoryId, // NEW (Card Categories, final phase)
    };
  }

  private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
    // NEW - a cashier tapping a Game Card (master/technician/
    // soft_play_exit/party) used to see only its label, type and
    // expiry - no way to tell "kitne games/counts bache hain" without
    // leaving the till and opening the separate Game Cards admin
    // page. For any non-"customer" card, this now also loads its
    // active CardGameEntitlement rows (same query shape
    // listGameCards already uses), so the exact same tap that shows
    // balance for a money card now shows remaining plays per device
    // for a Game Card - no second lookup needed at the counter.
    const [customer, location, entitlements] = await Promise.all([
      card.customerId
        ? customerRepository.findByIdForTenant(tenantId, card.customerId)
        : Promise.resolve(null),
      locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
      card.cardType !== "customer"
        ? CardGameEntitlement.findAll({
            where: { tenantId, cardId: card.id, isActive: true },
            include: [
              { model: Device, as: "Device", attributes: ["id", "name"] },
            ],
          })
        : Promise.resolve([]),
    ]);

    return {
      ...this.toSummary(card),
      customerName: customer?.name ?? null,
      customerPhone: customer?.phone ?? null,
      // NEW - the till's "Edit customer" modal only ever showed
      // name/phone to edit because DOB never made it into this
      // response at all (updateCustomer has always accepted it -
      // updateCustomerSchema is createCustomerSchema.partial() - this
      // was purely a missing field on the READ side). customer?.dob
      // is a DATEONLY string already shaped "YYYY-MM-DD", exactly
      // what an <input type="date"> wants.
      customerDob: customer?.dob ?? null,
      isVip: customer?.isVip ?? false,
      locationId: card.issuedLocationId,
      locationName: location?.name ?? null,
      // NEW - [] for a "customer" card (no entitlements exist for
      // those at all) so the frontend never has to distinguish
      // "not fetched" from "genuinely none". deviceId: null means
      // "every device" (master cards) - remaining is null there too,
      // since maxPlays itself is null/unlimited for that row.
      gameEntitlements: (entitlements as any[]).map((e) => ({
        deviceId: e.deviceId,
        deviceName: e.deviceId
          ? (e.Device?.name ?? "Unknown device")
          : "All games",
        maxPlays: e.maxPlays,
        playsUsed: e.playsUsed,
        remaining:
          e.maxPlays === null || e.maxPlays === undefined
            ? null
            : Math.max(0, e.maxPlays - e.playsUsed),
      })),
    };
  }
  // SUPERSEDED (Card Categories, final phase) - reads the OLD generic
  // pool, which card creation/reissue no longer draws from (see
  // reserveCardStockWithinTransaction's comment above). Left as-is -
  // not deleted, not rewired - since it's a read-only status check
  // some existing dashboard may still call; the real per-category
  // numbers now live behind GET /card-categories and
  // GET /card-categories/available (cardCategoryService.listCategories
  // / listAvailableForLocation).
  async getCardStockStatus(creator: CreatorContext, locationId: string) {
    const item = await InventoryItem.findOne({
      where: { tenantId: creator.tenantId, locationId, isCardStock: true },
    });
    if (!item) {
      return {
        configured: false,
        remaining: null,
        itemName: null,
        lowStock: false,
        outOfStock: false,
      };
    }
    return {
      configured: true,
      remaining: item.stockQty,
      itemName: item.name,
      lowStock: item.stockQty <= item.reorderLevel,
      outOfStock: item.stockQty <= 0,
    };
  }

  // FIXED - the actual bug from the pagination audit. This was a bare
  // findAll() with no limit/offset - every reset log the tenant has
  // ever had, every time. findAndCountAll now does the real limiting.
  async getCardResetHistory(
    creator: CreatorContext,
    filters: { cardId?: string; page?: number; pageSize?: number } = {},
  ) {
    const cardWhere: any = {};
    if (filters.cardId) {
      cardWhere.id = filters.cardId;
    }

    // CHANGED (multi-branch) - a reset log now records WHERE it
    // actually happened (CardResetLog.locationId, filled in by
    // resetCard() above). For non-super-admin, a row is visible if
    // EITHER that's the branch it was reset at, OR (for rows from
    // before this column existed, where locationId is null) it's the
    // card's own home branch - the same fallback getCardResetHistory
    // always used. So a branch sees every reset it actually performed,
    // plus its own cards' pre-migration history that has no other way
    // to be attributed.
    const logWhere: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      logWhere[Op.or as any] = [
        { locationId: { [Op.in]: creator.locationIds } },
        {
          locationId: null,
          "$Card.issued_location_id$": { [Op.in]: creator.locationIds },
        },
      ];
    }

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const { rows: logs, count } = await CardResetLog.findAndCountAll({
      where: logWhere,
      include: [
        {
          model: Card,
          where: Object.keys(cardWhere).length ? cardWhere : undefined,
          required: true,
          include: [{ model: Location }],
        },
        { model: Customer },
        { model: User, as: "resetter" },
        // NEW (multi-branch) - the branch this specific reset was
        // performed at, separate from the card's own home branch
        // (Card.Location above).
        { model: Location },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      distinct: true,
      subQuery: false,
    });

    const results = logs.map((log: any) => ({
      id: log.id,
      cardId: log.cardId,
      rfidUid: log.Card?.rfidUid ?? null,
      branchId: log.Card?.issuedLocationId ?? null,
      branchName: log.Card?.Location?.name ?? null,
      resetAtLocationId: log.locationId ?? null,
      resetAtLocationName: log.Location?.name ?? null,
      previousCustomerId: log.previousCustomerId,
      previousCustomerName: log.Customer?.name ?? "Deleted customer",
      previousCustomerPhone: log.Customer?.phone ?? null,
      resetByUserId: log.resetBy,
      resetByName: log.resetter?.name ?? null,
      reason: log.reason,
      remarks: log.remarks,
      mainBalanceAtReset: Number(log.mainBalanceAtReset),
      bonusBalanceAtReset: Number(log.bonusBalanceAtReset),
      ticketBalanceAtReset: log.ticketBalanceAtReset,
      resetAt: log.createdAt,
    }));

    return {
      logs: results,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  async listActiveCardsForBranchCache(
    creator: CreatorContext,
    locationId: string,
    updatedSince?: string,
  ) {
    await this.assertLocationAllowed(creator, locationId);

    const where: any = {
      tenantId: creator.tenantId,
      issuedLocationId: locationId,
    };

    if (updatedSince) {
      where.updatedAt = { [Op.gt]: new Date(updatedSince) };
    } else {
      where.status = "active";
    }

    const cards = await Card.findAll({
      where,
      include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
      attributes: [
        "id",
        "rfidUid",
        "customerId",
        "mainBalance",
        "bonusBalance",
        "ticketBalance",
        "timePlayBalance",
        "status",
        "issuedLocationId",
        "updatedAt",
      ],
    });

    return cards.map((card: any) => ({
      rfidUid: card.rfidUid,
      cardId: card.id,
      customerId: card.customerId,
      customerName: card.Customer?.name ?? null,
      customerPhone: card.Customer?.phone ?? null,
      mainBalance: card.mainBalance,
      bonusBalance: card.bonusBalance,
      ticketBalance: card.ticketBalance,
      timePlayBalance: card.timePlayBalance,
      status: card.status,
      locationId: card.issuedLocationId,
    }));
  }

  async editPaymentMode(
    creator: CreatorContext,
    transactionId: string,
    data: EditPaymentModeDTO,
  ) {
    const tx = await WalletTransaction.findOne({
      where: { id: transactionId, tenantId: creator.tenantId },
    });
    if (!tx) throw new NotFoundError("Transaction not found");

    await this.assertLocationAllowed(creator, tx.locationId);

    // NEW - a card refund / conversion has its own proof record (refund or
    // conversion number, drawer entry). Changing its payment mode here would
    // leave that record and the drawer disagreeing, so it is never editable.
    if (tx.type === "balance_refund" || tx.type === "conversion") {
      throw new BadRequestError(
        "Refunds and conversions can't be edited - they have their own record",
      );
    }
    if (tx.isReversed) {
      throw new BadRequestError(
        "This transaction has already been reversed - there's nothing left to correct",
      );
    }
    // NEW - cashier / store manager can only fix TODAY's payments (IST).
    // A past day's cash drawer / EOD numbers are already closed and
    // reported, so flipping Cash <-> UPI on it would silently break
    // those totals. Same "today only" rule reverseTransactionCascade
    // uses. The super admin is not limited, exactly as before.
    if (creator.role !== "tenant_super_admin") {
      const todayStart = istStart(istTodayISO());
      if (new Date(tx.createdAt) < todayStart) {
        throw new BadRequestError(
          "A payment mode can only be corrected on the same day it was taken. Ask the super admin for older entries.",
        );
      }
    }
    if (tx.paymentMode === "MIXED") {
      throw new BadRequestError(
        "Split payments can't be corrected here - reverse this transaction and record it again instead",
      );
    }
    if (!tx.paymentMode) {
      throw new BadRequestError(
        "This transaction has no payment mode to correct",
      );
    }
    if (tx.paymentMode === data.newPaymentMode) {
      throw new BadRequestError(
        `This transaction is already recorded as ${data.newPaymentMode}`,
      );
    }

    await tx.update({
      originalPaymentMode: tx.originalPaymentMode ?? tx.paymentMode,
      paymentMode: data.newPaymentMode,
      paymentModeEditedBy: creator.userId,
      paymentModeEditedAt: new Date(),
      paymentModeEditReason: data.reason,
    } as any);

    return tx;
  }
  // NEW - creates a master/technician/soft_play_exit/party card. No
  // customer, no money - deliberately mirrors issueCard()'s shape
  // (locationId + rfidUid checks) but skips reserveCardStockWithinTransaction
  // and everything money-related, since none of that applies here.
  // async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
  //   await this.assertLocationAllowed(creator, data.locationId);

  //   const rfidTaken = await cardRepository.isRfidTaken(
  //     creator.tenantId,
  //     data.rfidUid,
  //   );
  //   if (rfidTaken) {
  //     throw new ConflictError(
  //       `RFID "${data.rfidUid}" is already registered to a card`,
  //     );
  //   }

  //   const expiresAt =
  //     data.cardType === "party" && data.validForMinutes
  //       ? new Date(Date.now() + data.validForMinutes * 60_000)
  //       : null;

  //   const card = await sequelize.transaction(async (transaction) => {
  //     const created = await cardRepository.createForTenant(
  //       creator.tenantId,
  //       {
  //         customerId: null,
  //         issuedLocationId: data.locationId,
  //         rfidUid: data.rfidUid,
  //         cardType: data.cardType,
  //         expiresAt,
  //         partyLabel: data.partyLabel ?? null,
  //         customerPackageId: data.customerPackageId ?? null, // NEW
  //         mainBalance: "0.00",
  //         bonusBalance: "0.00",
  //         status: "active",
  //         assignedAt: new Date(),
  //         legacyGuid: null,
  //       } as any,
  //       { transaction },
  //     );

  //     // "master" always gets a single "every device" row. Everyone
  //     // else gets exactly what was selected.
  //     const entitlements =
  //       data.cardType === "master"
  //         ? [{ deviceId: null, maxPlays: undefined }]
  //         : (data.devices ?? []).map((d) => ({
  //             deviceId: d.deviceId,
  //             maxPlays: d.maxPlays,
  //           }));

  //     await cardGameEntitlementRepository.createManyForCard(
  //       creator.tenantId,
  //       created.id,
  //       entitlements,
  //       transaction,
  //     );

  //     return created;
  //   });

  //   return this.toSummary(card);
  // }

  // ══════════════════════════════════════════════════════════════
  // FIXED (Phase C) - the actual per-card issuance logic, now its own
  // method so party.service.ts can call it N times inside ONE shared
  // transaction (issuing every card of a party atomically - if card
  // #7 of 10 fails, none of the 10 are left half-created) instead of
  // duplicating this logic. Takes an existing transaction rather than
  // starting its own - issueGameCard() below wraps it in one for the
  // single-card case, exactly as before.
  //
  // Also fixes a real, confirmed bug while refactoring:
  // customerPackageId was accepted by issueGameCardSchema and
  // documented as "links this card back to the CustomerPackage it
  // belongs to" - but the actual create/update payload never included
  // it, so every card's customerPackageId silently stayed NULL
  // regardless of what was passed. Now genuinely saved, alongside the
  // new partyId (Phase C).
  // ══════════════════════════════════════════════════════════════
  async issueGameCardWithinTransaction(
    creator: CreatorContext,
    data: IssueGameCardDTO & { partyId?: string | null },
    transaction: Transaction,
  ): Promise<Card> {
    // NEW - if this RFID already exists but is "unassigned" (a card
    // that went through resetCard/recycleLostCard, or was itself a
    // decommissioned Game Card), it's a blank slate - reuse the same
    // physical card instead of rejecting the tap. Only a genuinely
    // in-use RFID (any status other than unassigned) is a real
    // conflict.
    const existing = await cardRepository.findByRfidForTenant(
      creator.tenantId,
      data.rfidUid,
    );
    if (existing && existing.status !== "unassigned") {
      throw new ConflictError(
        `RFID "${data.rfidUid}" is already in use (status: ${existing.status})`,
      );
    }

    const expiresAt =
      data.cardType === "party" && data.validForMinutes
        ? new Date(Date.now() + data.validForMinutes * 60_000)
        : null;

    let cardRow: Card;

    if (existing) {
      await cardRepository.updateForTenant(
        creator.tenantId,
        existing.id,
        {
          customerId: null,
          issuedLocationId: data.locationId,
          cardType: data.cardType,
          expiresAt,
          partyLabel: data.partyLabel ?? null,
          customerPackageId: data.customerPackageId ?? null,
          partyId: data.partyId ?? null,
          status: "active",
          assignedAt: new Date(),
          // FIXED - a reused card must start clean: nothing left over
          // from its previous life (tickets, time-play, last tap ...)
          ticketBalance: 0,
          timePlayBalance: "0.00",
          lastPunchAt: null,
          expireDate: null,
          previousCardId: null,
        } as any,
        { transaction },
      );
      // Defensive - clears any leftover entitlements from a
      // previous life as a different Game Card, so it starts clean.
      await cardGameEntitlementRepository.deactivateAllForCard(
        creator.tenantId,
        existing.id,
        transaction,
      );
      cardRow = existing;
    } else {
      cardRow = await cardRepository.createForTenant(
        creator.tenantId,
        {
          customerId: null,
          issuedLocationId: data.locationId,
          rfidUid: data.rfidUid,
          cardType: data.cardType,
          expiresAt,
          partyLabel: data.partyLabel ?? null,
          customerPackageId: data.customerPackageId ?? null,
          partyId: data.partyId ?? null,
          mainBalance: "0.00",
          bonusBalance: "0.00",
          status: "active",
          assignedAt: new Date(),
          legacyGuid: null,
        } as any,
        { transaction },
      );
    }

    const entitlements =
      data.cardType === "master"
        ? [{ deviceId: null, maxPlays: undefined }]
        : (data.devices ?? []).map((d) => ({
            deviceId: d.deviceId,
            maxPlays: d.maxPlays,
          }));

    await cardGameEntitlementRepository.createManyForCard(
      creator.tenantId,
      cardRow.id,
      entitlements,
      transaction,
    );
    if (data.cardType === "party") {
      await PartyCardAssignment.create(
        {
          tenantId: creator.tenantId,
          cardId: cardRow.id,
          partyId: data.partyId ?? null,
          rfidUid: cardRow.rfidUid,
          partyLabel: data.partyLabel ?? null,
          locationId: data.locationId,
          assignedBy: creator.userId,
          expiresAt,
        },
        { transaction },
      );
    }

    return cardRow;
  }

  async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
    await this.assertLocationAllowed(creator, data.locationId);
    const card = await sequelize.transaction((transaction) =>
      this.issueGameCardWithinTransaction(creator, data, transaction),
    );
    return this.toSummary(card);
  }
  // NEW - replaces a technician or party card's device list in place.
  // Does NOT touch expiresAt/partyLabel - a technician card never had
  // either, and a party card mid-party keeps its existing time window
  // unless resetPartyCard() below is used instead.
  // NEW - replaces a technician or party card's device list in place.
  // Does NOT touch expiresAt/partyLabel - a technician card never had
  // either, and a party card mid-party keeps its existing time window
  // unless resetPartyCard() below is used instead.
  async updateGameCardEntitlements(
    creator: CreatorContext,
    cardId: string,
    data: UpdateGameCardEntitlementsDTO,
  ) {
    const card = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!card) throw new NotFoundError("Card not found");
    if (card.cardType !== "technician" && card.cardType !== "party") {
      throw new BadRequestError(
        "Only a technician or party card's devices can be edited this way",
      );
    }
    // NEW - a blocked card was blocked on purpose. Editing its device
    // list should never happen silently while it's blocked - unblock
    // it first, a deliberate decision rather than something that
    // slips through an edit.
    if (card.status === "blocked") {
      throw new BadRequestError(
        "This card is blocked - unblock it first before editing its devices",
      );
    }
    await this.assertLocationAllowed(creator, card.issuedLocationId);

    await sequelize.transaction(async (transaction) => {
      await cardGameEntitlementRepository.deactivateAllForCard(
        creator.tenantId,
        cardId,
        transaction,
      );
      await cardGameEntitlementRepository.createManyForCard(
        creator.tenantId,
        cardId,
        data.devices.map((d) => ({
          deviceId: d.deviceId,
          maxPlays: d.maxPlays,
        })),
        transaction,
      );
    });

    return this.toSummary(card);
  }

  // NEW - resets a party card for a brand-new party. Same physical
  // card, everything else fresh: old entitlement rows are deactivated
  // (kept for history, never deleted), new ones inserted, and a new
  // expiresAt window starts counting from right now.
  // NEW - resets a party card for a brand-new party. Same physical
  // card, everything else fresh: old entitlement rows are deactivated
  // (kept for history, never deleted), new ones inserted, and a new
  // expiresAt window starts counting from right now.
  async resetPartyCard(
    creator: CreatorContext,
    cardId: string,
    data: ResetPartyCardDTO,
  ) {
    const card = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!card) throw new NotFoundError("Card not found");
    if (card.cardType !== "party") {
      throw new BadRequestError("Only a party card can be reset this way");
    }
    // NEW - same reasoning as updateGameCardEntitlements: a blocked
    // card was blocked on purpose. Resetting it for a new party
    // should never silently un-block it - staff must explicitly
    // unblock the card first, a deliberate decision rather than a
    // side-effect of resetting.
    if (card.status === "blocked") {
      throw new BadRequestError(
        "This card is blocked - unblock it first before resetting it for a new party",
      );
    }
    await this.assertLocationAllowed(creator, card.issuedLocationId);

    const expiresAt = new Date(Date.now() + data.validForMinutes * 60_000);

    await sequelize.transaction(async (transaction) => {
      await cardGameEntitlementRepository.deactivateAllForCard(
        creator.tenantId,
        cardId,
        transaction,
      );
      await cardGameEntitlementRepository.createManyForCard(
        creator.tenantId,
        cardId,
        data.devices.map((d) => ({
          deviceId: d.deviceId,
          maxPlays: d.maxPlays,
        })),
        transaction,
      );
      await cardRepository.updateForTenant(
        creator.tenantId,
        cardId,
        {
          expiresAt,
          partyLabel: data.partyLabel ?? card.partyLabel,
          status: "active", // safe now - blocked cards rejected above
          // FIXED - "reset for a new party" must give a fresh card, not
          // the previous party's leftover tickets / time-play
          ticketBalance: 0,
          timePlayBalance: "0.00",
          lastPunchAt: null,
        } as any,
        { transaction },
      );
      await PartyCardAssignment.create(
        {
          tenantId: creator.tenantId,
          cardId,
          rfidUid: card.rfidUid,
          partyLabel: data.partyLabel ?? card.partyLabel,
          locationId: card.issuedLocationId,
          assignedBy: creator.userId,
          expiresAt,
        },
        { transaction },
      );
    });

    return { cardId, expiresAt, status: "reset" };
  }
  // NEW - the Game Card usage report. Every play/tap on a master,
  // technician, soft_play_exit, or party card - potentially a LOT of
  // rows for a busy master card, so this is properly paginated (same
  // pattern as getCardResetHistory above), with the full detail
  // needed to actually make sense of a row: which card, what type,
  // which device it was used on, which branch, and when.
  // async getGameCardUsageReport(
  //   creator: CreatorContext,
  //   filters: {
  //     cardType?: "master" | "technician" | "soft_play_exit" | "party";
  //     cardId?: string;
  //     locationId?: string;
  //     startDate?: string;
  //     endDate?: string;
  //     page?: number;
  //     pageSize?: number;
  //   } = {},
  // ) {
  //   const page = filters.page && filters.page > 0 ? filters.page : 1;
  //   const pageSize =
  //     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

  //   const where: any = {
  //     tenantId: creator.tenantId,
  //     // Everything except "customer" - every row this report is
  //     // actually about.
  //     cardType: {
  //       [Op.in]: ["master", "technician", "soft_play_exit", "party"],
  //     },
  //   };
  //   if (filters.cardType) where.cardType = filters.cardType;
  //   if (filters.cardId) where.cardId = filters.cardId;
  //   if (filters.startDate || filters.endDate) {
  //     where.createdAt = {};
  //     if (filters.startDate)
  //       where.createdAt[Op.gte] = new Date(filters.startDate);
  //     if (filters.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
  //   }

  //   if (creator.role !== "tenant_super_admin") {
  //     where.locationId = { [Op.in]: creator.locationIds };
  //   }
  //   if (
  //     filters.locationId &&
  //     (creator.role === "tenant_super_admin" ||
  //       creator.locationIds.includes(filters.locationId))
  //   ) {
  //     where.locationId = filters.locationId;
  //   }

  //   // Summary always reflects the FULL filtered range, not just the
  //   // current page - same pattern every other report in this
  //   // codebase already follows.
  //   const allMatching = await WalletTransaction.findAll({ where });
  //   const byType = { master: 0, technician: 0, soft_play_exit: 0, party: 0 };
  //   for (const t of allMatching) {
  //     byType[t.cardType as keyof typeof byType] += 1;
  //   }
  //   const summary = { totalUses: allMatching.length, byType };

  //   const total = allMatching.length;
  //   const totalPages = Math.max(1, Math.ceil(total / pageSize));

  //   if (total === 0) {
  //     return {
  //       summary,
  //       rows: [],
  //       pagination: { total: 0, page, pageSize, totalPages: 1 },
  //     };
  //   }

  //   const { rows: txs } = await WalletTransaction.findAndCountAll({
  //     where,
  //     include: [
  //       {
  //         model: Card,
  //         attributes: ["id", "rfidUid", "cardType", "partyLabel", "expiresAt"],
  //       },
  //       { model: Location, attributes: ["id", "name"] },
  //       { model: User, as: "cashier", attributes: ["id", "name"] },
  //     ],
  //     order: [["createdAt", "DESC"]],
  //     limit: pageSize,
  //     offset: (page - 1) * pageSize,
  //     distinct: true,
  //   });

  //   const results = txs.map((t: any) => ({
  //     id: t.id,
  //     cardType: t.cardType,
  //     rfidUid: t.Card?.rfidUid ?? null,
  //     partyLabel: t.Card?.partyLabel ?? null,
  //     branchId: t.locationId,
  //     branchName: t.Location?.name ?? null,
  //     usedAt: t.createdAt,
  //     referenceId: t.referenceId,
  //   }));

  //   return {
  //     summary,
  //     rows: results,
  //     pagination: { total, page, pageSize, totalPages },
  //   };
  // }
  // The Game Card usage report. Every play/tap on a master,
  // technician, soft_play_exit, or party card - potentially a LOT of
  // rows for a busy master card, so this is properly paginated, with
  // the full detail needed to actually make sense of a row: which
  // card, what type, which device/machine it was used on, which
  // branch, and when.
  async getGameCardUsageReport(
    creator: CreatorContext,
    filters: {
      cardType?: "master" | "technician" | "soft_play_exit" | "party";
      cardId?: string;
      locationId?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const where: any = {
      tenantId: creator.tenantId,
      cardType: {
        [Op.in]: ["master", "technician", "soft_play_exit", "party"],
      },
    };
    if (filters.cardType) where.cardType = filters.cardType;
    if (filters.cardId) where.cardId = filters.cardId;
    // FIXED - was new Date(filters.startDate)/new Date(filters.endDate),
    // parsed in UTC, not IST. For "today" as endDate specifically, this
    // meant where.createdAt[Op.lte] landed at UTC midnight = 5:30 AM
    // IST THAT SAME DAY - so every tap recorded after 5:30 AM IST today
    // (i.e. almost the entire day, for anyone testing in the evening)
    // was silently excluded from both the summary counts and the row
    // list. This is the exact bug behind "card tap counts not showing" -
    // the data was being written fine, just filtered OUT of the report
    // by a too-early cutoff. Same istStart/istEnd helpers this file
    // already uses elsewhere (getCardsByPartyLabel, etc.), now applied
    // here too.
    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate)
        where.createdAt[Op.gte] = istStart(filters.startDate);
      if (filters.endDate) where.createdAt[Op.lte] = istEnd(filters.endDate);
    }

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (
      filters.locationId &&
      (creator.role === "tenant_super_admin" ||
        creator.locationIds.includes(filters.locationId))
    ) {
      where.locationId = filters.locationId;
    }

    // Summary always reflects the FULL filtered range, not just the
    // current page - same pattern every other report in this
    // codebase already follows.
    const allMatching = await WalletTransaction.findAll({ where });
    const byType = { master: 0, technician: 0, soft_play_exit: 0, party: 0 };
    for (const t of allMatching) {
      byType[t.cardType as keyof typeof byType] += 1;
    }
    const summary = { totalUses: allMatching.length, byType };

    const total = allMatching.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    if (total === 0) {
      return {
        summary,
        rows: [],
        pagination: { total: 0, page, pageSize, totalPages: 1 },
      };
    }

    const { rows: txs } = await WalletTransaction.findAndCountAll({
      where,
      include: [
        {
          model: Card,
          attributes: ["id", "rfidUid", "cardType", "partyLabel", "expiresAt"],
        },
        { model: Location, attributes: ["id", "name"] },
        { model: User, as: "cashier", attributes: ["id", "name"] },
        // NEW - which physical machine this play happened on, so the
        // report can show a device name + machine number per row.
        { model: Device, attributes: ["id", "name", "machineNo"] },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      distinct: true,
    });

    const results = txs.map((t: any) => ({
      id: t.id,
      cardType: t.cardType,
      rfidUid: t.Card?.rfidUid ?? null,
      partyLabel: t.Card?.partyLabel ?? null,
      branchId: t.locationId,
      branchName: t.Location?.name ?? null,
      deviceName: t.Device?.name ?? null, // NEW
      machineNo: t.Device?.machineNo ?? null, // NEW
      usedAt: t.createdAt,
      referenceId: t.referenceId,
    }));

    return {
      summary,
      rows: results,
      pagination: { total, page, pageSize, totalPages },
    };
  }
  // NEW - "how many Party Cards were given out for this package sale."
  // A simple count + list - lets a manager confirm "10 kids booked,
  // 10 cards issued" matches, and reprint/reissue a missing one.
  async getCardsForPackage(creator: CreatorContext, customerPackageId: string) {
    const cards = await Card.findAll({
      where: { tenantId: creator.tenantId, customerPackageId },
      order: [["createdAt", "ASC"]],
    });
    return {
      customerPackageId,
      totalCards: cards.length,
      cards: cards.map((c) => this.toSummary(c)),
    };
  }
  // NEW - "kitni cards is party ke liye bani" - queries the
  // permanent assignment log, NOT the live cards table, so it stays
  // accurate even after the physical card has since been reused for
  // a different party or fully decommissioned. Voided rows (a
  // mistake, corrected via voidPartyCardAssignment below) are
  // excluded from the count by default, same as isReversed
  // transactions are already excluded from revenue everywhere else.
  async getCardsByPartyLabel(
    creator: CreatorContext,
    filters: {
      label: string;
      locationId?: string;
      date?: string;
      includeAllDates?: boolean;
      includeVoided?: boolean;
    },
  ) {
    const trimmedLabel = filters.label.trim();
    if (!trimmedLabel) {
      throw new BadRequestError("A label is required to look up cards");
    }

    const where: any = {
      tenantId: creator.tenantId,
      partyLabel: trimmedLabel,
    };
    if (!filters.includeVoided) {
      where.isVoided = false;
    }

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (
      filters.locationId &&
      (creator.role === "tenant_super_admin" ||
        creator.locationIds.includes(filters.locationId))
    ) {
      where.locationId = filters.locationId;
    }

    if (!filters.includeAllDates) {
      const dateStr = filters.date ?? istTodayISO();
      const start = istStart(dateStr);
      const end = istEnd(dateStr);
      where.createdAt = { [Op.between]: [start, end] };
    }

    //   const assignments = await PartyCardAssignment.findAll({
    //     where,
    //     order: [["createdAt", "ASC"]],
    //   });

    //   return {
    //     label: trimmedLabel,
    //     totalCards: assignments.length,
    //     cards: assignments.map((a) => ({
    //       id: a.id,
    //       cardId: a.cardId,
    //       rfidUid: a.rfidUid,
    //       partyLabel: a.partyLabel,
    //       expiresAt: a.expiresAt,
    //       assignedAt: a.createdAt,
    //       isVoided: a.isVoided,
    //       voidReason: a.voidReason,
    //     })),
    //   };
    // }
    const assignments = await PartyCardAssignment.findAll({
      where,
      order: [["createdAt", "ASC"]],
    });

    // NEW - the actual fix for "decommissioned status disappears on
    // reopen". This used to only carry the assignment's OWN history
    // (label, voided-or-not) - never the physical card's CURRENT
    // live status. So "is this card decommissioned" had nowhere real
    // to come from, and the frontend had to track it in throwaway
    // local state that reset every time the modal was reopened. One
    // batch lookup of the actual Card rows fixes that permanently.
    const cardIds = [...new Set(assignments.map((a) => a.cardId))];
    const liveCards = cardIds.length
      ? await Card.findAll({
          where: { id: cardIds, tenantId: creator.tenantId },
          attributes: ["id", "cardType", "status"],
        })
      : [];
    const liveCardById = new Map(liveCards.map((c) => [c.id, c]));

    return {
      label: trimmedLabel,
      totalCards: assignments.length,
      cards: assignments.map((a) => {
        const liveCard = liveCardById.get(a.cardId);
        return {
          id: a.id,
          cardId: a.cardId,
          rfidUid: a.rfidUid,
          partyLabel: a.partyLabel,
          expiresAt: a.expiresAt,
          assignedAt: a.createdAt,
          isVoided: a.isVoided,
          voidReason: a.voidReason,
          // NEW - the card's REAL current state, straight from the
          // cards table, not inferred or remembered client-side.
          isDecommissioned: liveCard ? liveCard.cardType === "customer" : true,
          liveCardStatus: liveCard?.status ?? null,
        };
      }),
    };
  }

  // NEW - marks one assignment as a mistake (an accidental
  // double-tap, a wrong count) without deleting the row - exactly
  // the isReversed pattern already used on wallet_transactions. The
  // physical card itself is untouched here (still active, still
  // usable) - this only corrects the PARTY BOOKING COUNT. If the
  // card itself also needs freeing up, decommissionGameCard handles
  // that separately.
  async voidPartyCardAssignment(
    creator: CreatorContext,
    assignmentId: string,
    reason: string,
  ) {
    const assignment = await PartyCardAssignment.findOne({
      where: { id: assignmentId, tenantId: creator.tenantId },
    });
    if (!assignment) {
      throw new NotFoundError("Assignment record not found");
    }
    await this.assertLocationAllowed(creator, assignment.locationId);

    if (assignment.isVoided) {
      throw new BadRequestError("This assignment is already voided");
    }

    await assignment.update({
      isVoided: true,
      voidedAt: new Date(),
      voidedBy: creator.userId,
      voidReason: reason,
    } as any);

    return {
      id: assignment.id,
      cardId: assignment.cardId,
      voided: true,
    };
  }
  // NEW - the Game Cards management list. Every master/technician/
  // soft_play_exit/party card, with its current active entitlements
  // (which devices, what limit, how many plays used) - this is what
  // the frontend's "Game Cards" page and its Edit/Reset actions need
  // to know what to show and pre-fill.
  async listGameCards(
    creator: CreatorContext,
    filters: {
      cardType?: "master" | "technician" | "soft_play_exit" | "party";
      locationId?: string;
      page?: number;
      pageSize?: number;
      q?: string; // NEW - part of the card number or the party's name
      createdFrom?: Date; // NEW - only cards made on/after this moment ("today")
    } = {},
  ) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const where: any = {
      tenantId: creator.tenantId,
      cardType: {
        [Op.in]: ["master", "technician", "soft_play_exit", "party"],
      },
    };
    if (filters.cardType) where.cardType = filters.cardType;

    // NEW - optional search / "made today". Both are additions: with neither
    // given the query is exactly what it was.
    const qText = (filters.q ?? "").trim();
    if (qText.length >= 2) {
      const like = `%${qText.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
      where[Op.or as any] = [
        { rfidUid: { [Op.like]: like } },
        { partyLabel: { [Op.like]: like } },
      ];
    }
    if (filters.createdFrom && !Number.isNaN(filters.createdFrom.getTime())) {
      where.createdAt = { [Op.gte]: filters.createdFrom };
    }

    if (creator.role !== "tenant_super_admin") {
      where.issuedLocationId = { [Op.in]: creator.locationIds };
    }
    if (
      filters.locationId &&
      (creator.role === "tenant_super_admin" ||
        creator.locationIds.includes(filters.locationId))
    ) {
      where.issuedLocationId = filters.locationId;
    }

    const { rows, count } = await Card.findAndCountAll({
      where,
      include: [
        { model: Location, attributes: ["id", "name"] },
        {
          model: CardGameEntitlement,
          as: "GameEntitlements",
          where: { isActive: true },
          required: false,
          include: [
            // FIXED - explicit alias required here, matching
            // cardGameEntitlement.ts's
            // CardGameEntitlement.belongsTo(Device, { as: "Device" }).
            // Without it, Sequelize throws "Device is not associated
            // to CardGameEntitlement!" - a 500 on every call, which
            // is exactly what showed up as the failing "game-cards"
            // requests in the network tab.
            { model: Device, as: "Device", attributes: ["id", "name"] },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      distinct: true,
    });

    const results = rows.map((c: any) => ({
      id: c.id,
      rfidUid: c.rfidUid,
      cardType: c.cardType,
      status: c.status,
      partyLabel: c.partyLabel,
      expiresAt: c.expiresAt,
      branchId: c.issuedLocationId,
      branchName: c.Location?.name ?? null,
      createdAt: c.createdAt,
      entitlements: (c.GameEntitlements || []).map((e: any) => ({
        id: e.id,
        deviceId: e.deviceId,
        deviceName: e.deviceId
          ? (e.Device?.name ?? "Unknown device")
          : "All games",
        maxPlays: e.maxPlays,
        playsUsed: e.playsUsed,
      })),
    }));

    return {
      cards: results,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }
  // NEW - blocks ANY card (customer or Game Card) so it stops
  // working immediately, anywhere - critical for a lost/stolen card,
  // since a Master card in the wrong hands works on every machine.
  // reason isn't persisted to a DB column (no migration needed) but
  // is logged via Winston for an audit trail, same as
  // readerGateway.service.ts's request logging.
  async blockCard(creator: CreatorContext, cardId: string, reason: string) {
    const card = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!card) throw new NotFoundError("Card not found");
    await this.assertLocationAllowed(creator, card.issuedLocationId);
    if (card.status === "blocked") {
      throw new BadRequestError("This card is already blocked");
    }

    logger.info(`[Card] Blocked`, {
      cardId,
      rfidUid: card.rfidUid,
      cardType: card.cardType,
      blockedBy: creator.userId,
      reason,
    });

    await cardRepository.updateForTenant(creator.tenantId, cardId, {
      status: "blocked",
    } as any);
    return this.toSummary(card);
  }

  // NEW - the undo. Any editing action on a blocked Game Card
  // (updateGameCardEntitlements, resetPartyCard) already refuses to
  // run until this is called first.
  async unblockCard(creator: CreatorContext, cardId: string) {
    const card = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!card) throw new NotFoundError("Card not found");
    await this.assertLocationAllowed(creator, card.issuedLocationId);
    if (card.status !== "blocked") {
      throw new BadRequestError("This card isn't blocked");
    }
    await cardRepository.updateForTenant(creator.tenantId, cardId, {
      status: "active",
    } as any);
    return this.toSummary(card);
  }

  // NEW - fully decommissions a Game Card back to a blank,
  // unassigned card - same RFID, but now reusable for ANYTHING next
  // (a new customer registration, or a different Game Card type
  // entirely via issueGameCard's reuse path above). This is the
  // "delete" a Game Card actually needs - the physical card is real
  // plastic, so we free it up rather than pretending to erase it.
  async decommissionGameCard(creator: CreatorContext, cardId: string) {
    return sequelize.transaction(async (transaction) => {
      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        cardId,
        transaction,
      );
      if (!card) throw new NotFoundError("Card not found");
      if (card.cardType === "customer") {
        throw new BadRequestError(
          "This is already a normal customer card, not a Game Card",
        );
      }
      await this.assertLocationAllowed(creator, card.issuedLocationId);

      await cardGameEntitlementRepository.deactivateAllForCard(
        creator.tenantId,
        cardId,
        transaction,
      );

      await cardRepository.updateForTenant(
        creator.tenantId,
        cardId,
        {
          cardType: "customer",
          status: "unassigned",
          partyLabel: null,
          expiresAt: null,
          customerPackageId: null,
          // FIXED (Phase C) - partyId was never cleared here, same
          // gap as customerPackageId was before (both link a card
          // back to "what it was last issued for"). A decommissioned
          // card still showed up under its OLD party's card list
          // (getParty()/listParties() query by card.partyId) right up
          // until it happened to be reissued to a NEW party - at
          // which point issueGameCardWithinTransaction correctly
          // overwrites it anyway. In the gap between those two
          // moments, it was silently still "this party's card" when
          // it plainly wasn't anymore.
          partyId: null,
          assignedAt: null,
          // FIXED - "decommission" must wipe EVERYTHING the card still
          // carried: e-tickets and time-play minutes stayed on the card
          // and were handed to the next customer who got this card.
          ticketBalance: 0,
          timePlayBalance: "0.00",
          // a fresh card has no last tap, no owner, no old expiry and no
          // link to a previous card
          customerId: null,
          lastPunchAt: null,
          expireDate: null,
          previousCardId: null,
        } as any,
        { transaction },
      );
      // a soft-play session left open on this card must not follow it
      // into its next life
      try {
        await sequelize.query(
          `UPDATE soft_play_sessions SET status = 'checked_out', checked_out_at = NOW()
            WHERE card_id = :cardId AND tenant_id = :tenantId AND status = 'active'`,
          {
            replacements: { cardId, tenantId: creator.tenantId },
            transaction,
          },
        );
      } catch (e: any) {
        // table missing in this deployment -> nothing to close
        if (!/doesn't exist|ER_NO_SUCH_TABLE/i.test(String(e?.message ?? e)))
          throw e;
      }

      return { cardId, rfidUid: card.rfidUid, status: "decommissioned" };
    });
  }
  // NEW - "existing party select karo, ya naya type karo" - distinct
  // party labels from TODAY (same-day scope, matching
  // getCardsByPartyLabel's own default), so a manager issuing a
  // second/third card for an already-running party sees it as a
  // one-click suggestion instead of having to retype the exact same
  // label (and risk a typo that would split one party into two
  // separate counts). Voided assignments are excluded - a voided
  // label was a mistake, shouldn't be suggested back.
  async getRecentPartyLabels(
    creator: CreatorContext,
    filters: { locationId?: string; date?: string } = {},
  ) {
    const where: any = {
      tenantId: creator.tenantId,
      isVoided: false,
      partyLabel: { [Op.ne]: null },
    };

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (
      filters.locationId &&
      (creator.role === "tenant_super_admin" ||
        creator.locationIds.includes(filters.locationId))
    ) {
      where.locationId = filters.locationId;
    }

    const dateStr = filters.date ?? istTodayISO();
    const start = istStart(dateStr);
    const end = istEnd(dateStr);
    where.createdAt = { [Op.between]: [start, end] };

    const assignments = await PartyCardAssignment.findAll({
      where,
      order: [["createdAt", "DESC"]],
      attributes: ["partyLabel", "createdAt"],
    });

    // Dedupe by label, most-recently-assigned first (assignments are
    // already DESC-ordered, so the first occurrence of each label is
    // its most recent one).
    const seen = new Set<string>();
    const labels: string[] = [];
    for (const a of assignments) {
      if (a.partyLabel && !seen.has(a.partyLabel)) {
        seen.add(a.partyLabel);
        labels.push(a.partyLabel);
      }
    }

    return { labels };
  }
  // NEW - Game Report: aggregates every paid customer play by device,
  // answering "which game was played how many times, for how much
  // revenue." Only cardType: "customer" plays (a Game Card's free
  // plays go through Game Card Usage Report instead - two genuinely
  // different questions: "what did we earn" vs "how much wear on
  // master/party cards").
  // Game Report: aggregates every paid customer play by device,
  // answering "which game was played how many times, for how much
  // revenue." Scoped to cardType: "customer" only - a Game Card's
  // free plays (master/technician/party) go through
  // getGameCardUsageReport() instead, since "what did we earn" and
  // "how much wear on comp cards" are genuinely different questions.
  //
  // Pagination is applied over the AGGREGATED device list, not raw
  // transactions - GROUP BY deviceId bounds this array by device
  // count (tens, not thousands), so slicing in memory after one
  // query is both correct and cheap. Still paginated so a tenant
  // with a large multi-branch floor gets real pages on the frontend
  // table rather than one unbounded list.
  // Game Report: aggregates every paid customer play by device,
  // answering "which game was played how many times, for how much
  // revenue." Follows the same fetch-then-aggregate-in-JS pattern
  // report.service.ts already uses throughout (getCustomerActivityReport,
  // getPaymentReport's byTender) rather than a SQL GROUP BY - simpler,
  // consistent with the rest of this codebase, and avoids Sequelize's
  // GROUP BY/fn() quirks entirely.
  async getGameReport(
    creator: CreatorContext,
    filters: {
      startDate?: string;
      endDate?: string;
      locationId?: string;
      page?: number;
      pageSize?: number;
      // NEW - lets a caller ask for ONLY one ticket type's own report
      // (e.g. "just physical tickets for the inventory count" or
      // "just gifts for this month") instead of always getting the
      // combined breakdown. 0=E-ticket, 1=Physical ticket, 2=Gift.
      // Deliberately does NOT filter totalPlays/totalRevenue below -
      // those are per-device GAMEPLAY stats (every play, ticket or
      // no ticket) and stay the same regardless of this filter; only
      // the ticket counts (eTicketsWon/physicalTicketsWon/giftsWon,
      // totalTicketsWon, ticketWinEvents and their summary totals)
      // are restricted to the requested type.
      ticketType?: 0 | 1 | 2;
    } = {},
  ) {
    if (
      filters.locationId &&
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(filters.locationId)
    ) {
      throw new ForbiddenError(
        "You can only view the game report for your own branch",
      );
    }

    if (
      filters.ticketType !== undefined &&
      ![0, 1, 2].includes(filters.ticketType)
    ) {
      throw new BadRequestError(
        "ticketType must be 0 (E-ticket), 1 (Physical ticket), or 2 (Gift)",
      );
    }

    const where: any = {
      tenantId: creator.tenantId,
      type: "deduct",
      cardType: "customer",
      deviceId: { [Op.ne]: null },
    };

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt[Op.gte] = istStart(filters.startDate);
      }
      if (filters.endDate) {
        where.createdAt[Op.lte] = istEnd(filters.endDate);
      }
    }

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    const txs = await WalletTransaction.findAll({ where });

    // NEW - ticket data now comes from device_ticket_events, NOT
    // wallet_transactions. That table's cardId column is NOT NULL,
    // so it could only ever hold a WIN_TICKETS event that had a card
    // attached - per the vendor's own T12A/P08A HTTP API doc (section
    // 3.6), a PHYSICAL ticket machine (ticketType=1) sends NO cardNo
    // at all BY DESIGN (the paper ticket itself is the reward - nothing
    // to credit to a wallet at that step), so every physical-ticket
    // win was previously invisible to this report entirely - not
    // wrong data, MISSING data. device_ticket_events (see its own
    // model comment) logs EVERY WIN_TICKETS call unconditionally,
    // card or no card, and is now the single source of truth for "how
    // many tickets has this machine dispensed."
    const ticketWhere: any = { tenantId: creator.tenantId };
    if (where.createdAt) ticketWhere.createdAt = where.createdAt;
    if (where.locationId) ticketWhere.locationId = where.locationId;
    // NEW - the dedicated single-type report filter (see the
    // ticketType param's own comment above). Restricts which
    // device_ticket_events rows are fetched at all, so every count
    // derived from ticketEvents below (per-device and summary) ends
    // up being that one type's own report.
    if (filters.ticketType !== undefined) {
      ticketWhere.ticketType = filters.ticketType;
    }
    const ticketEvents = await DeviceTicketEvent.findAll({
      where: ticketWhere,
    });

    if (txs.length === 0 && ticketEvents.length === 0) {
      return {
        summary: {
          totalPlays: 0,
          totalRevenue: 0,
          totalDevices: 0,
          totalTicketsWon: 0,
          // NEW - keep this empty-case shape consistent with the main
          // return path below, which now also reports per-type
          // (e-ticket/physical/gift) totals.
          totalETicketsWon: 0,
          totalPhysicalTicketsWon: 0,
          totalGiftsWon: 0,
          // NEW - keep the empty-case shape consistent with the
          // ticket/gift-event-count and average fields added to the
          // main return path below.
          totalTicketWinEvents: 0,
          totalGiftWinEvents: 0,
          avgTicketsPerWin: 0,
          avgGiftsPerWin: 0,
        },
        games: [],
        pagination: {
          total: 0,
          page: 1,
          pageSize: filters.pageSize ?? 25,
          totalPages: 1,
        },
      };
    }

    const deviceIds = [
      ...new Set([
        ...txs.map((t) => t.deviceId),
        ...ticketEvents.map((t) => t.deviceId),
      ]),
    ] as string[];
    // FIXED - every other device lookup in this file scopes by
    // tenantId; this one didn't. Not exploitable today (deviceIds
    // comes from already tenant-filtered rows above), but it's the
    // one inconsistency in an otherwise tenant-scoped file.
    const devices = await Device.findAll({
      where: { id: { [Op.in]: deviceIds }, tenantId: creator.tenantId },
      attributes: ["id", "name", "machineNo"],
    });
    const deviceMap = new Map(devices.map((d) => [d.id, d]));

    const groups = new Map<
      string,
      {
        totalPlays: number;
        totalRevenue: number;
        cardIds: Set<string>;
        // FIXED - this used to be the SUM of e-tickets + physical
        // tickets + gifts, which silently blended two different kinds
        // of reward into one "tickets won" number (a gift is not a
        // ticket). It is now ONLY e-tickets + physical tickets.
        // Gifts are reported purely through giftsWon below and are
        // never added in here.
        totalTicketsWon: number;
        // FIXED - this used to count every ticket_event row
        // regardless of type (ticket OR gift), which made
        // avgTicketsPerEvent (totalTicketsWon / ticketWinEvents) an
        // average across mixed event types. Now counts ONLY
        // ticketType 0/1 events, so it pairs correctly with
        // totalTicketsWon above.
        ticketWinEvents: number;
        // NEW - the gift-only counterpart to ticketWinEvents, so
        // gifts get their own average instead of being folded into
        // the ticket average.
        giftWinEvents: number;
        // NEW - per-device, per-ticketType breakdown (Ver23 vendor
        // doc adds ticketType=2 "Gift" alongside the existing 0=
        // E-ticket/1=Physical). Tracked separately so this report can
        // answer "how many PHYSICAL tickets did THIS machine
        // dispense" and "how many GIFTS did THIS machine give out" on
        // their own - the actual numbers needed to restock ticket
        // paper / prize inventory per machine, which a single mixed
        // total could never show.
        eTicketsWon: number;
        physicalTicketsWon: number;
        giftsWon: number;
      }
    >();
    const getOrCreate = (deviceId: string) => {
      if (!groups.has(deviceId)) {
        groups.set(deviceId, {
          totalPlays: 0,
          totalRevenue: 0,
          cardIds: new Set(),
          totalTicketsWon: 0,
          ticketWinEvents: 0,
          giftWinEvents: 0,
          eTicketsWon: 0,
          physicalTicketsWon: 0,
          giftsWon: 0,
        });
      }
      return groups.get(deviceId)!;
    };
    for (const t of txs) {
      const g = getOrCreate(t.deviceId as string);
      g.totalPlays += 1;
      g.totalRevenue += parseFloat(t.finalAmount || "0");
      g.cardIds.add(t.cardId);
    }
    for (const t of ticketEvents) {
      const g = getOrCreate(t.deviceId);
      // ticketsWon is whatever THAT ONE WIN_TICKETS call reported -
      // per the vendor's own API doc, one call = one complete payout
      // event (requestId "auto-increments by 1 after each ticket
      // payout"), carrying the FULL count for that payout (e.g. 25),
      // not one call per individual physical ticket. So
      // ticketWinEvents and totalTicketsWon are NOT expected to be
      // equal in normal operation - avgTicketsPerEvent below (total ÷
      // events) is the actual useful number, and it can legitimately
      // be anything (5, 25, 100...) depending on how that machine's
      // games pay out.
      // FIXED - gifts (ticketType 2) are tracked ONLY in giftsWon /
      // giftWinEvents below, never added into totalTicketsWon /
      // ticketWinEvents. Some games pay no gifts at all, some pay no
      // tickets at all - keeping the two totals separate lets both
      // cases show correctly instead of one masking the other.
      if (t.ticketType === 0 || t.ticketType === 1) {
        g.totalTicketsWon += t.ticketsWon ?? 0;
        g.ticketWinEvents += 1;
      } else if (t.ticketType === 2) {
        g.giftWinEvents += 1;
      }
      // NEW - the same count, split out by ticketType. An event's
      // ticketType is always exactly one of 0/1/2 (DeviceTicketEvent's
      // own TINYINT column, defaultValue 1), so exactly one of these
      // three increments per event - eTicketsWon +
      // physicalTicketsWon always equals totalTicketsWon, and
      // giftsWon is tracked fully separately.
      if (t.ticketType === 0) g.eTicketsWon += t.ticketsWon ?? 0;
      else if (t.ticketType === 1) g.physicalTicketsWon += t.ticketsWon ?? 0;
      else if (t.ticketType === 2) g.giftsWon += t.ticketsWon ?? 0;
    }

    const allGames = [...groups.entries()]
      .map(([deviceId, g]) => {
        const device = deviceMap.get(deviceId);
        return {
          deviceId,
          deviceName: device?.name ?? "Unknown device",
          machineNo: device?.machineNo ?? null,
          totalPlays: g.totalPlays,
          totalRevenue: Number(g.totalRevenue.toFixed(2)),
          uniqueCards: g.cardIds.size,
          // FIXED - totalTicketsWon is now ticket-only (e+physical);
          // gifts never get folded in here. ticketWinEvents is now
          // the matching ticket-only event count.
          totalTicketsWon: g.totalTicketsWon,
          ticketWinEvents: g.ticketWinEvents,
          // NEW - the gift-only event count, so the frontend can show
          // a gift average without mixing it with the ticket average.
          giftWinEvents: g.giftWinEvents,
          // NEW - per-device breakdown by ticketType, for inventory:
          // exactly how many physical tickets and how many gifts THIS
          // machine has dispensed, separate from e-tickets (which
          // never leave the digital wallet at all).
          eTicketsWon: g.eTicketsWon,
          physicalTicketsWon: g.physicalTicketsWon,
          giftsWon: g.giftsWon,
          // NEW - "on average, how many tickets does this specific
          // machine give per win" - the number that actually answers
          // "is this machine behaving normally compared to the
          // others", which neither totalTicketsWon nor ticketWinEvents
          // alone can show (a busy machine naturally has a bigger
          // total without being more generous per win). 0 events is
          // 0, not a divide-by-zero NaN. FIXED - this is now a pure
          // ticket-only average (gifts no longer blend into it).
          avgTicketsPerEvent:
            g.ticketWinEvents > 0
              ? Number((g.totalTicketsWon / g.ticketWinEvents).toFixed(2))
              : 0,
          // NEW - the gift-only counterpart. Some games pay no gifts
          // at all, which correctly shows as 0 here rather than being
          // invisible inside a blended average.
          avgGiftsPerEvent:
            g.giftWinEvents > 0
              ? Number((g.giftsWon / g.giftWinEvents).toFixed(2))
              : 0,
        };
      })
      .sort((a, b) => b.totalPlays - a.totalPlays);

    const page =
      filters.page && filters.page > 0 ? Math.floor(filters.page) : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0
        ? Math.min(Math.floor(filters.pageSize), 200)
        : 25;
    const total = allGames.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const games = allGames.slice((page - 1) * pageSize, page * pageSize);

    return {
      summary: {
        totalPlays: allGames.reduce((sum, g) => sum + g.totalPlays, 0),
        totalRevenue: Number(
          allGames.reduce((sum, g) => sum + g.totalRevenue, 0).toFixed(2),
        ),
        totalDevices: allGames.length,
        // FIXED - tenant-wide totalTicketsWon is now ticket-only
        // (e+physical). Gifts are reported purely via totalGiftsWon
        // below and are never summed in here anymore.
        totalTicketsWon: allGames.reduce(
          (sum, g) => sum + g.totalTicketsWon,
          0,
        ),
        // NEW - tenant-wide totals by ticketType, for inventory at a
        // glance across every machine (not just per-device). Always
        // sums to totalTicketsWon above.
        totalETicketsWon: allGames.reduce((sum, g) => sum + g.eTicketsWon, 0),
        totalPhysicalTicketsWon: allGames.reduce(
          (sum, g) => sum + g.physicalTicketsWon,
          0,
        ),
        totalGiftsWon: allGames.reduce((sum, g) => sum + g.giftsWon, 0),
        // FIXED - tenant-wide "ticket win events" count is now
        // ticket-only (type 0/1), matching totalTicketsWon above.
        totalTicketWinEvents: allGames.reduce(
          (sum, g) => sum + g.ticketWinEvents,
          0,
        ),
        // NEW - the gift-only counterpart, so the frontend can show
        // an overall gift average without mixing it with the ticket
        // average.
        totalGiftWinEvents: allGames.reduce(
          (sum, g) => sum + g.giftWinEvents,
          0,
        ),
        // NEW - tenant-wide ticket-only average (total tickets ÷
        // ticket events), computed from the ticket-only figures above
        // rather than any blended total.
        avgTicketsPerWin: (() => {
          const events = allGames.reduce(
            (sum, g) => sum + g.ticketWinEvents,
            0,
          );
          const tickets = allGames.reduce(
            (sum, g) => sum + g.totalTicketsWon,
            0,
          );
          return events > 0 ? Number((tickets / events).toFixed(2)) : 0;
        })(),
        // NEW - the gift-only counterpart average, kept fully
        // separate from avgTicketsPerWin above.
        avgGiftsPerWin: (() => {
          const events = allGames.reduce((sum, g) => sum + g.giftWinEvents, 0);
          const gifts = allGames.reduce((sum, g) => sum + g.giftsWon, 0);
          return events > 0 ? Number((gifts / events).toFixed(2)) : 0;
        })(),
      },
      games,
      pagination: { total, page, pageSize, totalPages },
    };
  }

  // Customer Game Summary: per-device play breakdown for ONE card.
  // Same fetch-then-aggregate-in-JS pattern as getGameReport above.
  async getCardGameSummary(
    creator: CreatorContext,
    cardId: string,
    filters: {
      startDate?: string;
      endDate?: string;
      // NEW - playHistory below has no date-range scoping of its own
      // when startDate/endDate are both omitted ("All Time") - a card
      // that's been played thousands of times would otherwise return
      // every single play in one response. This caps how many of the
      // newest rows are actually returned; playHistoryTotal (added to
      // the response below) tells the frontend the real total so it
      // can offer "load more" instead of silently truncating with no
      // indication anything was cut.
      playHistoryLimit?: number;
    } = {},
  ) {
    const card = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!card) {
      throw new NotFoundError("Card not found");
    }

    const where: any = {
      tenantId: creator.tenantId,
      cardId,
      type: "deduct",
      deviceId: { [Op.ne]: null },
    };

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt[Op.gte] = istStart(filters.startDate);
      }
      if (filters.endDate) {
        where.createdAt[Op.lte] = istEnd(filters.endDate);
      }
    }

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    }

    const txs = await WalletTransaction.findAll({ where });

    // NEW - the per-device aggregate above (playCount/totalSpent/
    // lastPlayedAt) stays exactly as it was - the user explicitly
    // wants to KEEP it. This is an ADDITIONAL query, for the new
    // detailed play-by-play history: every individual e-ticket win
    // credited to THIS card (type "ticket_credit", which always
    // carries a deviceId per the readerGateway crediting path - see
    // that file's WIN_TICKETS handler), so each play row below can
    // show "this specific play won N e-tickets" when one happened.
    // Physical tickets/gifts are NEVER attributable to a card - the
    // device only sends a cardNo for E-ticket wins (ticketType=0);
    // physical/gift wins (ticketType=1/2) arrive with no cardNo at
    // all per the vendor's own protocol doc, so they can only ever
    // show up in the tenant/branch-wide Game Report, never here.
    const creditWhere: any = {
      tenantId: creator.tenantId,
      cardId,
      type: "ticket_credit",
      deviceId: { [Op.ne]: null },
    };
    if (where.createdAt) creditWhere.createdAt = where.createdAt;
    if (where.locationId) creditWhere.locationId = where.locationId;
    const ticketCredits = await WalletTransaction.findAll({
      where: creditWhere,
    });

    if (txs.length === 0 && ticketCredits.length === 0) {
      return {
        cardId,
        rfidUid: card.rfidUid,
        totalPlays: 0,
        uniqueGames: 0,
        games: [],
        // NEW - empty-case shape for the new detailed history, kept
        // consistent with the populated path below.
        playHistory: [],
        playHistoryTotal: 0,
      };
    }

    const deviceIds = [
      ...new Set([
        ...txs.map((t) => t.deviceId),
        ...ticketCredits.map((t) => t.deviceId),
      ]),
    ] as string[];
    // FIXED - every other device lookup in this file scopes by
    // tenantId; this one didn't. Not exploitable today (deviceIds
    // comes from already tenant-filtered rows above), but it's the
    // one inconsistency in an otherwise tenant-scoped file.
    const devices = await Device.findAll({
      where: { id: { [Op.in]: deviceIds }, tenantId: creator.tenantId },
      attributes: ["id", "name", "machineNo"],
    });
    const deviceMap = new Map(devices.map((d) => [d.id, d]));

    const groups = new Map<
      string,
      { playCount: number; totalSpent: number; lastPlayedAt: Date }
    >();
    for (const t of txs) {
      const deviceId = t.deviceId as string;
      if (!groups.has(deviceId)) {
        groups.set(deviceId, {
          playCount: 0,
          totalSpent: 0,
          lastPlayedAt: t.createdAt,
        });
      }
      const g = groups.get(deviceId)!;
      g.playCount += 1;
      g.totalSpent += parseFloat(t.finalAmount || "0");
      if (new Date(t.createdAt) > new Date(g.lastPlayedAt)) {
        g.lastPlayedAt = t.createdAt;
      }
    }

    const games = [...groups.entries()]
      .map(([deviceId, g]) => {
        const device = deviceMap.get(deviceId);
        return {
          deviceId,
          deviceName: device?.name ?? "Unknown device",
          machineNo: device?.machineNo ?? null,
          playCount: g.playCount,
          totalSpent: Number(g.totalSpent.toFixed(2)),
          lastPlayedAt: g.lastPlayedAt,
        };
      })
      .sort((a, b) => b.playCount - a.playCount);

    // NEW - detailed, timestamped history of every individual play by
    // this card: "5 tap kiye to kaunsa tap kitne baje hua" - every
    // single play, with its own exact time, device and amount, plus
    // the e-ticket win on that specific play if one happened. Each
    // "deduct" transaction is one play; if an e-ticket win was
    // credited on the SAME device within a few seconds (the win is
    // logged as a separate WalletTransaction row right after the
    // deduct, by the same WIN_TICKETS call), that win's ticket count
    // is attached to the play row it belongs to instead of appearing
    // as a disconnected second line. Any ticket_credit rows that can't
    // be matched to a play this way (e.g. the matching deduct fell
    // outside the requested date range) are still included as their
    // own rows, so no e-ticket win is ever silently dropped from the
    // history.
    const creditsByDevice = new Map<string, typeof ticketCredits>();
    for (const c of ticketCredits) {
      const list = creditsByDevice.get(c.deviceId as string) ?? [];
      list.push(c);
      creditsByDevice.set(c.deviceId as string, list);
    }
    const usedCreditIds = new Set<string>();
    const playHistory: Array<{
      playedAt: Date;
      deviceId: string;
      deviceName: string;
      machineNo: string | null;
      amountSpent: number;
      eTicketsWon: number;
    }> = [];
    for (const t of txs) {
      const deviceId = t.deviceId as string;
      const device = deviceMap.get(deviceId);
      // A win is credited by the SAME WIN_TICKETS call that follows
      // this play's deduction, so it lands within a few seconds of
      // it - matching the closest not-yet-used credit on the same
      // device within a short window is far more reliable than
      // assuming array order, since the two queries are independent.
      const candidates = (creditsByDevice.get(deviceId) ?? []).filter(
        (c) => !usedCreditIds.has(c.id),
      );
      let eTicketsWon = 0;
      if (candidates.length > 0) {
        const playTime = new Date(t.createdAt).getTime();
        let best: (typeof candidates)[number] | null = null;
        let bestDiff = Infinity;
        for (const c of candidates) {
          const diff = Math.abs(new Date(c.createdAt).getTime() - playTime);
          // 30s is comfortably wider than a single WIN_TICKETS call's
          // round trip after the deduct, while still being far too
          // narrow to accidentally match a different play.
          if (diff <= 30000 && diff < bestDiff) {
            best = c;
            bestDiff = diff;
          }
        }
        if (best) {
          eTicketsWon = best.amountTickets ?? 0;
          usedCreditIds.add(best.id);
        }
      }
      playHistory.push({
        playedAt: t.createdAt,
        deviceId,
        deviceName: device?.name ?? "Unknown device",
        machineNo: device?.machineNo ?? null,
        amountSpent: Number(parseFloat(t.finalAmount || "0").toFixed(2)),
        eTicketsWon,
      });
    }
    // Any ticket_credit rows that didn't match a play (deduct fell
    // outside the filtered date range, etc.) still get their own row
    // rather than being dropped.
    for (const c of ticketCredits) {
      if (usedCreditIds.has(c.id)) continue;
      const deviceId = c.deviceId as string;
      const device = deviceMap.get(deviceId);
      playHistory.push({
        playedAt: c.createdAt,
        deviceId,
        deviceName: device?.name ?? "Unknown device",
        machineNo: device?.machineNo ?? null,
        amountSpent: 0,
        eTicketsWon: c.amountTickets ?? 0,
      });
    }
    playHistory.sort(
      (a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime(),
    );

    // NEW - cap the response to the most recent N plays (default 100,
    // capped at 500 even if a caller asks for more, same ceiling
    // pattern as getGameReport's own pageSize clamp above). The full
    // (pre-cap) count is returned separately as playHistoryTotal, so
    // the frontend can show "showing latest 100 of 1,452 plays" and a
    // "load more" control instead of either dumping everything at
    // once or silently hiding how much was cut.
    const playHistoryTotal = playHistory.length;
    const playHistoryLimit = Math.min(
      filters.playHistoryLimit && filters.playHistoryLimit > 0
        ? Math.floor(filters.playHistoryLimit)
        : 100,
      500,
    );
    const limitedPlayHistory = playHistory.slice(0, playHistoryLimit);

    return {
      cardId,
      rfidUid: card.rfidUid,
      totalPlays: games.reduce((sum, g) => sum + g.playCount, 0),
      uniqueGames: games.length,
      games,
      // NEW - the detailed play-by-play history, newest first, capped
      // at playHistoryLimit (see above). Physical ticket/gift wins
      // are never included here - the hardware never sends a cardNo
      // for those (ticketType=1/2), so there is no way to ever know
      // which customer won them. Only E-ticket wins (ticketType=0)
      // can be tied to a card, which is exactly what eTicketsWon on
      // each row reflects.
      playHistory: limitedPlayHistory,
      // NEW - the real total before capping, so the frontend knows
      // whether there's more to load.
      playHistoryTotal,
    };
  }
}

export default new CardService();
