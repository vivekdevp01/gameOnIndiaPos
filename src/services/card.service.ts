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
// // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // import Tenant from "../db/models/tenant";
// // import {
// //   IssueCardDTO,
// //   RegisterCustomerWithCardDTO,
// //   ReissueCardDTO,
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
// // import InventoryMovement from "../db/models/inventoryMovement";
// // import Customer from "../db/models/customer";
// // import Location from "../db/models/location";
// // import CardResetLog from "../db/models/cardResetingLog";
// // import CardReissue from "../db/models/cardReissue";
// // import User from "../db/models/user";
// // import sequelize from "../db/models/sequelize";
// // import CardGameEntitlement from "../db/models/cardEntitlement";
// // import Device from "../db/models/device";
// // import logger from "../config/logger.config";
// // import PartyCardAssignment from "../db/models/partyCardAssignment";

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
// //   ]);

// //   async lookupByRfid(tenantId: string, rfidUid: string) {
// //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// //     if (!card) {
// //       throw new NotFoundError("No card registered for this RFID yet");
// //     }
// //     return this.enrichWithCustomerAndLocation(tenantId, card);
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

// //     const card = await sequelize.transaction(async (transaction) => {
// //       const created = await cardRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           customerId: data.customerId,
// //           issuedLocationId: data.locationId,
// //           rfidUid: data.rfidUid,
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

// //       return created;
// //     });

// //     return this.toSummary(card);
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

// //       return { newCard, receiptNumber };
// //     });

// //     const enriched = await this.enrichWithCustomerAndLocation(
// //       creator.tenantId,
// //       result.newCard,
// //     );
// //     return {
// //       ...enriched,
// //       receiptNumber: result.receiptNumber,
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
// //     const discountPct = data.discountPct ?? 0;
// //     const finalAmount = Number(
// //       (amountMain * (1 - discountPct / 100)).toFixed(2),
// //     );

// //     if (data.splits) {
// //       const splitTotal = Number(
// //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //       );
// //       if (splitTotal !== finalAmount) {
// //         throw new BadRequestError(
// //           `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// //         );
// //       }
// //     }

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

// //     const txsPerCard = await Promise.all(
// //       chain.map(async ({ cardId: id, assignedAt }) => {
// //         const cardTxs = await walletTransactionRepository.findByCardForTenant(
// //           tenantId,
// //           id,
// //         );
// //         return assignedAt
// //           ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
// //           : cardTxs;
// //       }),
// //     );
// //     const txs = txsPerCard.flat();

// //     const seenTxIds = new Set<string>();
// //     let dedupedTxs = txs.filter((t) => {
// //       if (seenTxIds.has(t.id)) return false;
// //       seenTxIds.add(t.id);
// //       return true;
// //     });

// //     // NEW - "Wallet" = pure money-in-the-wallet events (recharge,
// //     // card-creation credit, refund, reissue fee, migration credit,
// //     // manual adjustment). "Activity" = what the card was USED for
// //     // (a play, a ticket credited/deposited/redeemed). A reversal
// //     // CANNOT be a static type in either bucket - reversing a play
// //     // hands money back (an Activity-side correction, shown right
// //     // next to the deduct it undid); reversing a recharge/refund
// //     // takes money away (a Wallet-side correction). The sign already
// //     // encodes this: reverseLastTransaction flips the sign for
// //     // CREDIT_TYPES (recharge/refund/adjustment/ticket_credit) vs
// //     // everything else, so a positive money delta always means "money
// //     // came back" (undid a deduct -> Activity) and a negative delta
// //     // always means "money left" (undid a wallet credit -> Wallet). A
// //     // reversed ticket_credit/ticket_deposit/ticket_redeem stays with
// //     // Activity too, since tickets are a gameplay concept, not wallet
// //     // cash.
// //     const WALLET_TYPES = new Set([
// //       "recharge",
// //       "refund",
// //       "reissue_fee",
// //       "migration_credit",
// //       "adjustment",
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

// //     if (filters.kind) {
// //       dedupedTxs = dedupedTxs.filter((t) => classify(t) === filters.kind);
// //     }

// //     dedupedTxs.sort(
// //       (a, b) =>
// //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //     );

// //     const total = dedupedTxs.length;
// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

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
// //   private async reserveCardStockWithinTransaction(
// //     tenantId: string,
// //     locationId: string,
// //     operatorId: string,
// //     transaction: Transaction,
// //   ) {
// //     const cardStockItem = await InventoryItem.findOne({
// //       where: { tenantId, locationId, isCardStock: true },
// //       transaction,
// //       lock: Transaction.LOCK.UPDATE,
// //     });
// //     if (!cardStockItem) return;

// //     if (cardStockItem.stockQty <= 0) {
// //       throw new ConflictError(
// //         `No physical cards left in stock at this branch (${cardStockItem.name}). Restock inventory before registering a new customer.`,
// //       );
// //     }

// //     const resultingQty = cardStockItem.stockQty - 1;
// //     await cardStockItem.update({ stockQty: resultingQty }, { transaction });
// //     await InventoryMovement.create(
// //       {
// //         tenantId,
// //         itemId: cardStockItem.id,
// //         changeQty: -1,
// //         reason: "card_issued",
// //         resultingQty,
// //         operatorId,
// //       },
// //       { transaction },
// //     );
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
// //     });
// //     if (!customer || customer.isVip === shouldBeVip) return;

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
// //     if (data.splits) {
// //       const splitTotal = Number(
// //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //       );
// //       if (splitTotal !== initialMain) {
// //         throw new BadRequestError(
// //           `Split amounts total ${splitTotal}, but ${initialMain} is the main balance being collected - they must match exactly`,
// //         );
// //       }
// //     }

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
// //           await this.reserveCardStockWithinTransaction(
// //             creator.tenantId,
// //             data.locationId,
// //             creator.userId,
// //             transaction,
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
// //               expireDate: data.expireDate ?? this.defaultExpireDate(),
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
// //                   discountPct: "0.00",
// //                   finalAmount: initialMain.toFixed(2),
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
// //             if (data.splits) {
// //               await paymentSplitRepository.createManyWithinTransaction(
// //                 creator.tenantId,
// //                 tx.id,
// //                 data.splits,
// //                 transaction,
// //               );
// //             }
// //           }

// //           return { customer, receiptNumber };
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
// //         await this.reserveCardStockWithinTransaction(
// //           creator.tenantId,
// //           data.locationId,
// //           creator.userId,
// //           transaction,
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
// //               discountPct: "0.00",
// //               finalAmount: initialMain.toFixed(2),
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
// //           if (data.splits) {
// //             await paymentSplitRepository.createManyWithinTransaction(
// //               creator.tenantId,
// //               tx.id,
// //               data.splits,
// //               transaction,
// //             );
// //           }
// //         }

// //         return { customer, card, receiptNumber };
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
// //   async migrateLegacyCustomer(
// //     creator: CreatorContext,
// //     data: MigrateLegacyCustomerDTO,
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

// //     const mainBalance = data.legacyMainBalance ?? 0;
// //     const bonusBalance = data.legacyBonusBalance ?? 0;
// //     const ticketBalance = data.legacyTicketBalance ?? 0;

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
// //           await this.reserveCardStockWithinTransaction(
// //             creator.tenantId,
// //             data.locationId,
// //             creator.userId,
// //             transaction,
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
// //               legacyGuid: data.legacyReference ?? null,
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

// //           await walletTransactionRepository.createWithinTransaction(
// //             creator.tenantId,
// //             buildMigrationTxPayload(existingCard.id, receiptNumber),
// //             transaction,
// //           );

// //           return { customer, receiptNumber };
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
// //         await this.reserveCardStockWithinTransaction(
// //           creator.tenantId,
// //           data.locationId,
// //           creator.userId,
// //           transaction,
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
// //             legacyGuid: data.legacyReference ?? null,
// //           } as any,
// //           { transaction },
// //         );

// //         const card = await cardRepository.createForTenant(
// //           creator.tenantId,
// //           {
// //             customerId: customer.id,
// //             issuedLocationId: data.locationId,
// //             rfidUid: data.rfidUid,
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

// //         await walletTransactionRepository.createWithinTransaction(
// //           creator.tenantId,
// //           buildMigrationTxPayload(card.id, receiptNumber),
// //           transaction,
// //         );

// //         return { customer, card, receiptNumber };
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
// //     };
// //   }

// //   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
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
// //         } as any,
// //         { transaction },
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
// //       where.issuedLocationId = { [Op.in]: creator.locationIds };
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
// //           ],
// //           order: [["createdAt", "DESC"]],
// //         });
// //         return {
// //           ...card.toJSON(),
// //           reissuedAs: reissue ? reissue.toJSON() : null,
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
// //     return sequelize.transaction(async (transaction) => {
// //       const txn = await walletTransactionRepository.findByIdForTenant(
// //         creator.tenantId,
// //         transactionId,
// //         { transaction },
// //       );
// //       if (!txn) throw new NotFoundError("Transaction not found");
// //       if (txn.isReversed) {
// //         throw new BadRequestError("This transaction has already been reversed");
// //       }
// //       if (txn.type === "reversal") {
// //         throw new BadRequestError("A reversal entry can't itself be reversed");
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

// //       await walletTransactionRepository.createWithinTransaction(
// //         creator.tenantId,
// //         {
// //           cardId: txn.cardId,
// //           locationId: txn.locationId,
// //           cashierId: creator.userId,
// //           type: "reversal",
// //           amountMain: deltaMain.toFixed(2),
// //           amountBonus: deltaBonus.toFixed(2),
// //           amountTickets: deltaTickets,
// //           discountPct: "0.00",
// //           finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
// //           paymentMode: null,
// //           packageId: txn.packageId ?? null,
// //           referenceId: `reversal-${txn.id}`,
// //           balanceAfterMain: newMainBalance,
// //           balanceAfterBonus: newBonusBalance,
// //           balanceAfterTickets: newTicketBalance,
// //         },
// //         transaction,
// //       );

// //       return {
// //         transactionId: txn.id,
// //         reversed: true,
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
// //     };
// //   }

// //   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
// //     const [customer, location] = await Promise.all([
// //       card.customerId
// //         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
// //         : Promise.resolve(null),
// //       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
// //     ]);

// //     return {
// //       ...this.toSummary(card),
// //       customerName: customer?.name ?? null,
// //       customerPhone: customer?.phone ?? null,
// //       isVip: customer?.isVip ?? false,
// //       locationId: card.issuedLocationId,
// //       locationName: location?.name ?? null,
// //     };
// //   }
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
// //     if (creator.role !== "tenant_super_admin") {
// //       cardWhere.issuedLocationId = creator.locationIds;
// //     }
// //     if (filters.cardId) {
// //       cardWhere.id = filters.cardId;
// //     }

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows: logs, count } = await CardResetLog.findAndCountAll({
// //       where: { tenantId: creator.tenantId },
// //       include: [
// //         {
// //           model: Card,
// //           where: Object.keys(cardWhere).length ? cardWhere : undefined,
// //           required: true,
// //           include: [{ model: Location }],
// //         },
// //         { model: Customer },
// //         { model: User, as: "resetter" },
// //       ],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //       distinct: true,
// //     });

// //     const results = logs.map((log: any) => ({
// //       id: log.id,
// //       cardId: log.cardId,
// //       rfidUid: log.Card?.rfidUid ?? null,
// //       branchId: log.Card?.issuedLocationId ?? null,
// //       branchName: log.Card?.Location?.name ?? null,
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

// //     if (tx.isReversed) {
// //       throw new BadRequestError(
// //         "This transaction has already been reversed - there's nothing left to correct",
// //       );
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

// //   async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
// //     await this.assertLocationAllowed(creator, data.locationId);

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

// //     const card = await sequelize.transaction(async (transaction) => {
// //       let cardRow: Card;

// //       if (existing) {
// //         await cardRepository.updateForTenant(
// //           creator.tenantId,
// //           existing.id,
// //           {
// //             customerId: null,
// //             issuedLocationId: data.locationId,
// //             cardType: data.cardType,
// //             expiresAt,
// //             partyLabel: data.partyLabel ?? null,
// //             status: "active",
// //             assignedAt: new Date(),
// //           } as any,
// //           { transaction },
// //         );
// //         // Defensive - clears any leftover entitlements from a
// //         // previous life as a different Game Card, so it starts clean.
// //         await cardGameEntitlementRepository.deactivateAllForCard(
// //           creator.tenantId,
// //           existing.id,
// //           transaction,
// //         );
// //         cardRow = existing;
// //       } else {
// //         cardRow = await cardRepository.createForTenant(
// //           creator.tenantId,
// //           {
// //             customerId: null,
// //             issuedLocationId: data.locationId,
// //             rfidUid: data.rfidUid,
// //             cardType: data.cardType,
// //             expiresAt,
// //             partyLabel: data.partyLabel ?? null,
// //             mainBalance: "0.00",
// //             bonusBalance: "0.00",
// //             status: "active",
// //             assignedAt: new Date(),
// //             legacyGuid: null,
// //           } as any,
// //           { transaction },
// //         );
// //       }

// //       const entitlements =
// //         data.cardType === "master"
// //           ? [{ deviceId: null, maxPlays: undefined }]
// //           : (data.devices ?? []).map((d) => ({
// //               deviceId: d.deviceId,
// //               maxPlays: d.maxPlays,
// //             }));

// //       await cardGameEntitlementRepository.createManyForCard(
// //         creator.tenantId,
// //         cardRow.id,
// //         entitlements,
// //         transaction,
// //       );
// //       if (data.cardType === "party") {
// //         await PartyCardAssignment.create(
// //           {
// //             tenantId: creator.tenantId,
// //             cardId: cardRow.id,
// //             rfidUid: cardRow.rfidUid,
// //             partyLabel: data.partyLabel ?? null,
// //             locationId: data.locationId,
// //             assignedBy: creator.userId,
// //             expiresAt,
// //           },
// //           { transaction },
// //         );
// //       }

// //       return cardRow;
// //     });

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
// //     if (filters.startDate || filters.endDate) {
// //       where.createdAt = {};
// //       if (filters.startDate)
// //         where.createdAt[Op.gte] = new Date(filters.startDate);
// //       if (filters.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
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
// //       const dateStr = filters.date ?? new Date().toISOString().slice(0, 10);
// //       const start = new Date(`${dateStr}T00:00:00.000`);
// //       const end = new Date(`${dateStr}T23:59:59.999`);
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
// //           assignedAt: null,
// //         } as any,
// //         { transaction },
// //       );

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

// //     const dateStr = filters.date ?? new Date().toISOString().slice(0, 10);
// //     const start = new Date(`${dateStr}T00:00:00.000`);
// //     const end = new Date(`${dateStr}T23:59:59.999`);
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

// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       type: "deduct",
// //       cardType: "customer",
// //       deviceId: { [Op.ne]: null },
// //     };

// //     if (filters.startDate || filters.endDate) {
// //       where.createdAt = {};
// //       if (filters.startDate) {
// //         where.createdAt[Op.gte] = new Date(`${filters.startDate}T00:00:00.000`);
// //       }
// //       if (filters.endDate) {
// //         where.createdAt[Op.lte] = new Date(`${filters.endDate}T23:59:59.999`);
// //       }
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const txs = await WalletTransaction.findAll({ where });

// //     if (txs.length === 0) {
// //       return {
// //         summary: { totalPlays: 0, totalRevenue: 0, totalDevices: 0 },
// //         games: [],
// //         pagination: { total: 0, page: 1, pageSize: filters.pageSize ?? 25, totalPages: 1 },
// //       };
// //     }

// //     const deviceIds = [...new Set(txs.map((t) => t.deviceId))] as string[];
// //     const devices = await Device.findAll({
// //       where: { id: { [Op.in]: deviceIds } },
// //       attributes: ["id", "name", "machineNo"],
// //     });
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const groups = new Map<
// //       string,
// //       { totalPlays: number; totalRevenue: number; cardIds: Set<string> }
// //     >();
// //     for (const t of txs) {
// //       const deviceId = t.deviceId as string;
// //       if (!groups.has(deviceId)) {
// //         groups.set(deviceId, {
// //           totalPlays: 0,
// //           totalRevenue: 0,
// //           cardIds: new Set(),
// //         });
// //       }
// //       const g = groups.get(deviceId)!;
// //       g.totalPlays += 1;
// //       g.totalRevenue += parseFloat(t.finalAmount || "0");
// //       g.cardIds.add(t.cardId);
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
// //         };
// //       })
// //       .sort((a, b) => b.totalPlays - a.totalPlays);

// //     const page = filters.page && filters.page > 0 ? Math.floor(filters.page) : 1;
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
// //     filters: { startDate?: string; endDate?: string } = {},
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
// //         where.createdAt[Op.gte] = new Date(`${filters.startDate}T00:00:00.000`);
// //       }
// //       if (filters.endDate) {
// //         where.createdAt[Op.lte] = new Date(`${filters.endDate}T23:59:59.999`);
// //       }
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }

// //     const txs = await WalletTransaction.findAll({ where });

// //     if (txs.length === 0) {
// //       return { cardId, rfidUid: card.rfidUid, totalPlays: 0, uniqueGames: 0, games: [] };
// //     }

// //     const deviceIds = [...new Set(txs.map((t) => t.deviceId))] as string[];
// //     const devices = await Device.findAll({
// //       where: { id: { [Op.in]: deviceIds } },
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

// //     return {
// //       cardId,
// //       rfidUid: card.rfidUid,
// //       totalPlays: games.reduce((sum, g) => sum + g.playCount, 0),
// //       uniqueGames: games.length,
// //       games,
// //     };
// //   }
// // }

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
// import Tenant from "../db/models/tenant";
// import {
//   IssueCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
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
// import InventoryMovement from "../db/models/inventoryMovement";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import CardResetLog from "../db/models/cardResetingLog";
// import CardReissue from "../db/models/cardReissue";
// import User from "../db/models/user";
// import sequelize from "../db/models/sequelize";
// import CardGameEntitlement from "../db/models/cardEntitlement";
// import Device from "../db/models/device";
// import logger from "../config/logger.config";
// import { istTodayISO, istStart, istEnd } from "../utils/date.util";
// import PartyCardAssignment from "../db/models/partyCardAssignment";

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
//   ]);

//   async lookupByRfid(tenantId: string, rfidUid: string) {
//     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
//     if (!card) {
//       throw new NotFoundError("No card registered for this RFID yet");
//     }
//     return this.enrichWithCustomerAndLocation(tenantId, card);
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

//     const card = await sequelize.transaction(async (transaction) => {
//       const created = await cardRepository.createForTenant(
//         creator.tenantId,
//         {
//           customerId: data.customerId,
//           issuedLocationId: data.locationId,
//           rfidUid: data.rfidUid,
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

//       return created;
//     });

//     return this.toSummary(card);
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

//       return { newCard, receiptNumber };
//     });

//     const enriched = await this.enrichWithCustomerAndLocation(
//       creator.tenantId,
//       result.newCard,
//     );
//     return {
//       ...enriched,
//       receiptNumber: result.receiptNumber,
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

//     const txsPerCard = await Promise.all(
//       chain.map(async ({ cardId: id, assignedAt }) => {
//         const cardTxs = await walletTransactionRepository.findByCardForTenant(
//           tenantId,
//           id,
//         );
//         return assignedAt
//           ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
//           : cardTxs;
//       }),
//     );
//     const txs = txsPerCard.flat();

//     const seenTxIds = new Set<string>();
//     let dedupedTxs = txs.filter((t) => {
//       if (seenTxIds.has(t.id)) return false;
//       seenTxIds.add(t.id);
//       return true;
//     });

//     // NEW - "Wallet" = pure money-in-the-wallet events (recharge,
//     // card-creation credit, refund, reissue fee, migration credit,
//     // manual adjustment). "Activity" = what the card was USED for
//     // (a play, a ticket credited/deposited/redeemed). A reversal
//     // CANNOT be a static type in either bucket - reversing a play
//     // hands money back (an Activity-side correction, shown right
//     // next to the deduct it undid); reversing a recharge/refund
//     // takes money away (a Wallet-side correction). The sign already
//     // encodes this: reverseLastTransaction flips the sign for
//     // CREDIT_TYPES (recharge/refund/adjustment/ticket_credit) vs
//     // everything else, so a positive money delta always means "money
//     // came back" (undid a deduct -> Activity) and a negative delta
//     // always means "money left" (undid a wallet credit -> Wallet). A
//     // reversed ticket_credit/ticket_deposit/ticket_redeem stays with
//     // Activity too, since tickets are a gameplay concept, not wallet
//     // cash.
//     const WALLET_TYPES = new Set([
//       "recharge",
//       "refund",
//       "reissue_fee",
//       "migration_credit",
//       "adjustment",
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

//     if (filters.kind) {
//       dedupedTxs = dedupedTxs.filter((t) => classify(t) === filters.kind);
//     }

//     dedupedTxs.sort(
//       (a, b) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );

//     const total = dedupedTxs.length;
//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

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
//   private async reserveCardStockWithinTransaction(
//     tenantId: string,
//     locationId: string,
//     operatorId: string,
//     transaction: Transaction,
//   ) {
//     const cardStockItem = await InventoryItem.findOne({
//       where: { tenantId, locationId, isCardStock: true },
//       transaction,
//       lock: Transaction.LOCK.UPDATE,
//     });
//     if (!cardStockItem) return;

//     if (cardStockItem.stockQty <= 0) {
//       throw new ConflictError(
//         `No physical cards left in stock at this branch (${cardStockItem.name}). Restock inventory before registering a new customer.`,
//       );
//     }

//     const resultingQty = cardStockItem.stockQty - 1;
//     await cardStockItem.update({ stockQty: resultingQty }, { transaction });
//     await InventoryMovement.create(
//       {
//         tenantId,
//         itemId: cardStockItem.id,
//         changeQty: -1,
//         reason: "card_issued",
//         resultingQty,
//         operatorId,
//       },
//       { transaction },
//     );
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
//     });
//     if (!customer || customer.isVip === shouldBeVip) return;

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
//           await this.reserveCardStockWithinTransaction(
//             creator.tenantId,
//             data.locationId,
//             creator.userId,
//             transaction,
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
//               expireDate: data.expireDate ?? this.defaultExpireDate(),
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

//           return { customer, receiptNumber };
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
//         await this.reserveCardStockWithinTransaction(
//           creator.tenantId,
//           data.locationId,
//           creator.userId,
//           transaction,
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

//         return { customer, card, receiptNumber };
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
//   async migrateLegacyCustomer(
//     creator: CreatorContext,
//     data: MigrateLegacyCustomerDTO,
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

//     const mainBalance = data.legacyMainBalance ?? 0;
//     const bonusBalance = data.legacyBonusBalance ?? 0;
//     const ticketBalance = data.legacyTicketBalance ?? 0;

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
//           await this.reserveCardStockWithinTransaction(
//             creator.tenantId,
//             data.locationId,
//             creator.userId,
//             transaction,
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
//               legacyGuid: data.legacyReference ?? null,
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

//           await walletTransactionRepository.createWithinTransaction(
//             creator.tenantId,
//             buildMigrationTxPayload(existingCard.id, receiptNumber),
//             transaction,
//           );

//           return { customer, receiptNumber };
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
//         await this.reserveCardStockWithinTransaction(
//           creator.tenantId,
//           data.locationId,
//           creator.userId,
//           transaction,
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
//             legacyGuid: data.legacyReference ?? null,
//           } as any,
//           { transaction },
//         );

//         const card = await cardRepository.createForTenant(
//           creator.tenantId,
//           {
//             customerId: customer.id,
//             issuedLocationId: data.locationId,
//             rfidUid: data.rfidUid,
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

//         await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           buildMigrationTxPayload(card.id, receiptNumber),
//           transaction,
//         );

//         return { customer, card, receiptNumber };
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
//     };
//   }

//   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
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
//         } as any,
//         { transaction },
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
//       where.issuedLocationId = { [Op.in]: creator.locationIds };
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
//           ],
//           order: [["createdAt", "DESC"]],
//         });
//         return {
//           ...card.toJSON(),
//           reissuedAs: reissue ? reissue.toJSON() : null,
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
//     return sequelize.transaction(async (transaction) => {
//       const txn = await walletTransactionRepository.findByIdForTenant(
//         creator.tenantId,
//         transactionId,
//         { transaction },
//       );
//       if (!txn) throw new NotFoundError("Transaction not found");
//       if (txn.isReversed) {
//         throw new BadRequestError("This transaction has already been reversed");
//       }
//       if (txn.type === "reversal") {
//         throw new BadRequestError("A reversal entry can't itself be reversed");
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

//       await walletTransactionRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           cardId: txn.cardId,
//           locationId: txn.locationId,
//           cashierId: creator.userId,
//           type: "reversal",
//           amountMain: deltaMain.toFixed(2),
//           amountBonus: deltaBonus.toFixed(2),
//           amountTickets: deltaTickets,
//           discountPct: "0.00",
//           finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
//           paymentMode: null,
//           packageId: txn.packageId ?? null,
//           referenceId: `reversal-${txn.id}`,
//           balanceAfterMain: newMainBalance,
//           balanceAfterBonus: newBonusBalance,
//           balanceAfterTickets: newTicketBalance,
//         },
//         transaction,
//       );

//       return {
//         transactionId: txn.id,
//         reversed: true,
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
//     };
//   }

//   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
//     const [customer, location] = await Promise.all([
//       card.customerId
//         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
//         : Promise.resolve(null),
//       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
//     ]);

//     return {
//       ...this.toSummary(card),
//       customerName: customer?.name ?? null,
//       customerPhone: customer?.phone ?? null,
//       isVip: customer?.isVip ?? false,
//       locationId: card.issuedLocationId,
//       locationName: location?.name ?? null,
//     };
//   }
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
//     if (creator.role !== "tenant_super_admin") {
//       cardWhere.issuedLocationId = creator.locationIds;
//     }
//     if (filters.cardId) {
//       cardWhere.id = filters.cardId;
//     }

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows: logs, count } = await CardResetLog.findAndCountAll({
//       where: { tenantId: creator.tenantId },
//       include: [
//         {
//           model: Card,
//           where: Object.keys(cardWhere).length ? cardWhere : undefined,
//           required: true,
//           include: [{ model: Location }],
//         },
//         { model: Customer },
//         { model: User, as: "resetter" },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//       distinct: true,
//     });

//     const results = logs.map((log: any) => ({
//       id: log.id,
//       cardId: log.cardId,
//       rfidUid: log.Card?.rfidUid ?? null,
//       branchId: log.Card?.issuedLocationId ?? null,
//       branchName: log.Card?.Location?.name ?? null,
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

//     if (tx.isReversed) {
//       throw new BadRequestError(
//         "This transaction has already been reversed - there's nothing left to correct",
//       );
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
//     if (filters.startDate || filters.endDate) {
//       where.createdAt = {};
//       if (filters.startDate)
//         where.createdAt[Op.gte] = new Date(filters.startDate);
//       if (filters.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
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
//         } as any,
//         { transaction },
//       );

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

//     if (txs.length === 0) {
//       return {
//         summary: { totalPlays: 0, totalRevenue: 0, totalDevices: 0 },
//         games: [],
//         pagination: {
//           total: 0,
//           page: 1,
//           pageSize: filters.pageSize ?? 25,
//           totalPages: 1,
//         },
//       };
//     }

//     const deviceIds = [...new Set(txs.map((t) => t.deviceId))] as string[];
//     const devices = await Device.findAll({
//       where: { id: { [Op.in]: deviceIds } },
//       attributes: ["id", "name", "machineNo"],
//     });
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const groups = new Map<
//       string,
//       { totalPlays: number; totalRevenue: number; cardIds: Set<string> }
//     >();
//     for (const t of txs) {
//       const deviceId = t.deviceId as string;
//       if (!groups.has(deviceId)) {
//         groups.set(deviceId, {
//           totalPlays: 0,
//           totalRevenue: 0,
//           cardIds: new Set(),
//         });
//       }
//       const g = groups.get(deviceId)!;
//       g.totalPlays += 1;
//       g.totalRevenue += parseFloat(t.finalAmount || "0");
//       g.cardIds.add(t.cardId);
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
//     filters: { startDate?: string; endDate?: string } = {},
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

//     if (txs.length === 0) {
//       return {
//         cardId,
//         rfidUid: card.rfidUid,
//         totalPlays: 0,
//         uniqueGames: 0,
//         games: [],
//       };
//     }

//     const deviceIds = [...new Set(txs.map((t) => t.deviceId))] as string[];
//     const devices = await Device.findAll({
//       where: { id: { [Op.in]: deviceIds } },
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

//     return {
//       cardId,
//       rfidUid: card.rfidUid,
//       totalPlays: games.reduce((sum, g) => sum + g.playCount, 0),
//       uniqueGames: games.length,
//       games,
//     };
//   }
// }

// export default new CardService();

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
// import locationReceiptSettingsService from "./locationReceiptSettings.service";
// import Tenant from "../db/models/tenant";
// import {
//   IssueCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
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
// import InventoryMovement from "../db/models/inventoryMovement";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import CardResetLog from "../db/models/cardResetingLog";
// import CardReissue from "../db/models/cardReissue";
// import User from "../db/models/user";
// import sequelize from "../db/models/sequelize";
// import CardGameEntitlement from "../db/models/cardEntitlement";
// import Device from "../db/models/device";
// import logger from "../config/logger.config";
// import PartyCardAssignment from "../db/models/partyCardAssignment";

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
//   ]);

//   async lookupByRfid(tenantId: string, rfidUid: string) {
//     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
//     if (!card) {
//       throw new NotFoundError("No card registered for this RFID yet");
//     }
//     return this.enrichWithCustomerAndLocation(tenantId, card);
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

//     const card = await sequelize.transaction(async (transaction) => {
//       const created = await cardRepository.createForTenant(
//         creator.tenantId,
//         {
//           customerId: data.customerId,
//           issuedLocationId: data.locationId,
//           rfidUid: data.rfidUid,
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

//       return created;
//     });

//     return this.toSummary(card);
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

//       return { newCard, receiptNumber };
//     });

//     const enriched = await this.enrichWithCustomerAndLocation(
//       creator.tenantId,
//       result.newCard,
//     );
//     return {
//       ...enriched,
//       receiptNumber: result.receiptNumber,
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
//     const discountPct = data.discountPct ?? 0;
//     const finalAmount = Number(
//       (amountMain * (1 - discountPct / 100)).toFixed(2),
//     );

//     if (data.splits) {
//       const splitTotal = Number(
//         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//       );
//       if (splitTotal !== finalAmount) {
//         throw new BadRequestError(
//           `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
//         );
//       }
//     }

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

//     const txsPerCard = await Promise.all(
//       chain.map(async ({ cardId: id, assignedAt }) => {
//         const cardTxs = await walletTransactionRepository.findByCardForTenant(
//           tenantId,
//           id,
//         );
//         return assignedAt
//           ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
//           : cardTxs;
//       }),
//     );
//     const txs = txsPerCard.flat();

//     const seenTxIds = new Set<string>();
//     let dedupedTxs = txs.filter((t) => {
//       if (seenTxIds.has(t.id)) return false;
//       seenTxIds.add(t.id);
//       return true;
//     });

//     // NEW - "Wallet" = pure money-in-the-wallet events (recharge,
//     // card-creation credit, refund, reissue fee, migration credit,
//     // manual adjustment). "Activity" = what the card was USED for
//     // (a play, a ticket credited/deposited/redeemed). A reversal
//     // CANNOT be a static type in either bucket - reversing a play
//     // hands money back (an Activity-side correction, shown right
//     // next to the deduct it undid); reversing a recharge/refund
//     // takes money away (a Wallet-side correction). The sign already
//     // encodes this: reverseLastTransaction flips the sign for
//     // CREDIT_TYPES (recharge/refund/adjustment/ticket_credit) vs
//     // everything else, so a positive money delta always means "money
//     // came back" (undid a deduct -> Activity) and a negative delta
//     // always means "money left" (undid a wallet credit -> Wallet). A
//     // reversed ticket_credit/ticket_deposit/ticket_redeem stays with
//     // Activity too, since tickets are a gameplay concept, not wallet
//     // cash.
//     const WALLET_TYPES = new Set([
//       "recharge",
//       "refund",
//       "reissue_fee",
//       "migration_credit",
//       "adjustment",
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

//     if (filters.kind) {
//       dedupedTxs = dedupedTxs.filter((t) => classify(t) === filters.kind);
//     }

//     dedupedTxs.sort(
//       (a, b) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );

//     const total = dedupedTxs.length;
//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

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
//   private async reserveCardStockWithinTransaction(
//     tenantId: string,
//     locationId: string,
//     operatorId: string,
//     transaction: Transaction,
//   ) {
//     const cardStockItem = await InventoryItem.findOne({
//       where: { tenantId, locationId, isCardStock: true },
//       transaction,
//       lock: Transaction.LOCK.UPDATE,
//     });
//     if (!cardStockItem) return;

//     if (cardStockItem.stockQty <= 0) {
//       throw new ConflictError(
//         `No physical cards left in stock at this branch (${cardStockItem.name}). Restock inventory before registering a new customer.`,
//       );
//     }

//     const resultingQty = cardStockItem.stockQty - 1;
//     await cardStockItem.update({ stockQty: resultingQty }, { transaction });
//     await InventoryMovement.create(
//       {
//         tenantId,
//         itemId: cardStockItem.id,
//         changeQty: -1,
//         reason: "card_issued",
//         resultingQty,
//         operatorId,
//       },
//       { transaction },
//     );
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
//     });
//     if (!customer || customer.isVip === shouldBeVip) return;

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
//     if (data.splits) {
//       const splitTotal = Number(
//         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//       );
//       if (splitTotal !== initialMain) {
//         throw new BadRequestError(
//           `Split amounts total ${splitTotal}, but ${initialMain} is the main balance being collected - they must match exactly`,
//         );
//       }
//     }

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
//           await this.reserveCardStockWithinTransaction(
//             creator.tenantId,
//             data.locationId,
//             creator.userId,
//             transaction,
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
//               expireDate: data.expireDate ?? this.defaultExpireDate(),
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
//                   discountPct: "0.00",
//                   finalAmount: initialMain.toFixed(2),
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
//             if (data.splits) {
//               await paymentSplitRepository.createManyWithinTransaction(
//                 creator.tenantId,
//                 tx.id,
//                 data.splits,
//                 transaction,
//               );
//             }
//           }

//           return { customer, receiptNumber };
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
//         await this.reserveCardStockWithinTransaction(
//           creator.tenantId,
//           data.locationId,
//           creator.userId,
//           transaction,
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
//               discountPct: "0.00",
//               finalAmount: initialMain.toFixed(2),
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
//           if (data.splits) {
//             await paymentSplitRepository.createManyWithinTransaction(
//               creator.tenantId,
//               tx.id,
//               data.splits,
//               transaction,
//             );
//           }
//         }

//         return { customer, card, receiptNumber };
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
//   async migrateLegacyCustomer(
//     creator: CreatorContext,
//     data: MigrateLegacyCustomerDTO,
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

//     const mainBalance = data.legacyMainBalance ?? 0;
//     const bonusBalance = data.legacyBonusBalance ?? 0;
//     const ticketBalance = data.legacyTicketBalance ?? 0;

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
//           await this.reserveCardStockWithinTransaction(
//             creator.tenantId,
//             data.locationId,
//             creator.userId,
//             transaction,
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
//               legacyGuid: data.legacyReference ?? null,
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

//           await walletTransactionRepository.createWithinTransaction(
//             creator.tenantId,
//             buildMigrationTxPayload(existingCard.id, receiptNumber),
//             transaction,
//           );

//           return { customer, receiptNumber };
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
//         await this.reserveCardStockWithinTransaction(
//           creator.tenantId,
//           data.locationId,
//           creator.userId,
//           transaction,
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
//             legacyGuid: data.legacyReference ?? null,
//           } as any,
//           { transaction },
//         );

//         const card = await cardRepository.createForTenant(
//           creator.tenantId,
//           {
//             customerId: customer.id,
//             issuedLocationId: data.locationId,
//             rfidUid: data.rfidUid,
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

//         await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           buildMigrationTxPayload(card.id, receiptNumber),
//           transaction,
//         );

//         return { customer, card, receiptNumber };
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
//     };
//   }

//   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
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
//         } as any,
//         { transaction },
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
//       where.issuedLocationId = { [Op.in]: creator.locationIds };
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
//           ],
//           order: [["createdAt", "DESC"]],
//         });
//         return {
//           ...card.toJSON(),
//           reissuedAs: reissue ? reissue.toJSON() : null,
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
//     return sequelize.transaction(async (transaction) => {
//       const txn = await walletTransactionRepository.findByIdForTenant(
//         creator.tenantId,
//         transactionId,
//         { transaction },
//       );
//       if (!txn) throw new NotFoundError("Transaction not found");
//       if (txn.isReversed) {
//         throw new BadRequestError("This transaction has already been reversed");
//       }
//       if (txn.type === "reversal") {
//         throw new BadRequestError("A reversal entry can't itself be reversed");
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

//       await walletTransactionRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           cardId: txn.cardId,
//           locationId: txn.locationId,
//           cashierId: creator.userId,
//           type: "reversal",
//           amountMain: deltaMain.toFixed(2),
//           amountBonus: deltaBonus.toFixed(2),
//           amountTickets: deltaTickets,
//           discountPct: "0.00",
//           finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
//           paymentMode: null,
//           packageId: txn.packageId ?? null,
//           referenceId: `reversal-${txn.id}`,
//           balanceAfterMain: newMainBalance,
//           balanceAfterBonus: newBonusBalance,
//           balanceAfterTickets: newTicketBalance,
//         },
//         transaction,
//       );

//       return {
//         transactionId: txn.id,
//         reversed: true,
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
//     };
//   }

//   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
//     const [customer, location] = await Promise.all([
//       card.customerId
//         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
//         : Promise.resolve(null),
//       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
//     ]);

//     return {
//       ...this.toSummary(card),
//       customerName: customer?.name ?? null,
//       customerPhone: customer?.phone ?? null,
//       isVip: customer?.isVip ?? false,
//       locationId: card.issuedLocationId,
//       locationName: location?.name ?? null,
//     };
//   }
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
//     if (creator.role !== "tenant_super_admin") {
//       cardWhere.issuedLocationId = creator.locationIds;
//     }
//     if (filters.cardId) {
//       cardWhere.id = filters.cardId;
//     }

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows: logs, count } = await CardResetLog.findAndCountAll({
//       where: { tenantId: creator.tenantId },
//       include: [
//         {
//           model: Card,
//           where: Object.keys(cardWhere).length ? cardWhere : undefined,
//           required: true,
//           include: [{ model: Location }],
//         },
//         { model: Customer },
//         { model: User, as: "resetter" },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//       distinct: true,
//     });

//     const results = logs.map((log: any) => ({
//       id: log.id,
//       cardId: log.cardId,
//       rfidUid: log.Card?.rfidUid ?? null,
//       branchId: log.Card?.issuedLocationId ?? null,
//       branchName: log.Card?.Location?.name ?? null,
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

//     if (tx.isReversed) {
//       throw new BadRequestError(
//         "This transaction has already been reversed - there's nothing left to correct",
//       );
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

//   async issueGameCard(creator: CreatorContext, data: IssueGameCardDTO) {
//     await this.assertLocationAllowed(creator, data.locationId);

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

//     const card = await sequelize.transaction(async (transaction) => {
//       let cardRow: Card;

//       if (existing) {
//         await cardRepository.updateForTenant(
//           creator.tenantId,
//           existing.id,
//           {
//             customerId: null,
//             issuedLocationId: data.locationId,
//             cardType: data.cardType,
//             expiresAt,
//             partyLabel: data.partyLabel ?? null,
//             status: "active",
//             assignedAt: new Date(),
//           } as any,
//           { transaction },
//         );
//         // Defensive - clears any leftover entitlements from a
//         // previous life as a different Game Card, so it starts clean.
//         await cardGameEntitlementRepository.deactivateAllForCard(
//           creator.tenantId,
//           existing.id,
//           transaction,
//         );
//         cardRow = existing;
//       } else {
//         cardRow = await cardRepository.createForTenant(
//           creator.tenantId,
//           {
//             customerId: null,
//             issuedLocationId: data.locationId,
//             rfidUid: data.rfidUid,
//             cardType: data.cardType,
//             expiresAt,
//             partyLabel: data.partyLabel ?? null,
//             mainBalance: "0.00",
//             bonusBalance: "0.00",
//             status: "active",
//             assignedAt: new Date(),
//             legacyGuid: null,
//           } as any,
//           { transaction },
//         );
//       }

//       const entitlements =
//         data.cardType === "master"
//           ? [{ deviceId: null, maxPlays: undefined }]
//           : (data.devices ?? []).map((d) => ({
//               deviceId: d.deviceId,
//               maxPlays: d.maxPlays,
//             }));

//       await cardGameEntitlementRepository.createManyForCard(
//         creator.tenantId,
//         cardRow.id,
//         entitlements,
//         transaction,
//       );
//       if (data.cardType === "party") {
//         await PartyCardAssignment.create(
//           {
//             tenantId: creator.tenantId,
//             cardId: cardRow.id,
//             rfidUid: cardRow.rfidUid,
//             partyLabel: data.partyLabel ?? null,
//             locationId: data.locationId,
//             assignedBy: creator.userId,
//             expiresAt,
//           },
//           { transaction },
//         );
//       }

//       return cardRow;
//     });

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
//     if (filters.startDate || filters.endDate) {
//       where.createdAt = {};
//       if (filters.startDate)
//         where.createdAt[Op.gte] = new Date(filters.startDate);
//       if (filters.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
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
//       const dateStr = filters.date ?? new Date().toISOString().slice(0, 10);
//       const start = new Date(`${dateStr}T00:00:00.000`);
//       const end = new Date(`${dateStr}T23:59:59.999`);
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
//           assignedAt: null,
//         } as any,
//         { transaction },
//       );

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

//     const dateStr = filters.date ?? new Date().toISOString().slice(0, 10);
//     const start = new Date(`${dateStr}T00:00:00.000`);
//     const end = new Date(`${dateStr}T23:59:59.999`);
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

//     const where: any = {
//       tenantId: creator.tenantId,
//       type: "deduct",
//       cardType: "customer",
//       deviceId: { [Op.ne]: null },
//     };

//     if (filters.startDate || filters.endDate) {
//       where.createdAt = {};
//       if (filters.startDate) {
//         where.createdAt[Op.gte] = new Date(`${filters.startDate}T00:00:00.000`);
//       }
//       if (filters.endDate) {
//         where.createdAt[Op.lte] = new Date(`${filters.endDate}T23:59:59.999`);
//       }
//     }

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const txs = await WalletTransaction.findAll({ where });

//     if (txs.length === 0) {
//       return {
//         summary: { totalPlays: 0, totalRevenue: 0, totalDevices: 0 },
//         games: [],
//         pagination: { total: 0, page: 1, pageSize: filters.pageSize ?? 25, totalPages: 1 },
//       };
//     }

//     const deviceIds = [...new Set(txs.map((t) => t.deviceId))] as string[];
//     const devices = await Device.findAll({
//       where: { id: { [Op.in]: deviceIds } },
//       attributes: ["id", "name", "machineNo"],
//     });
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const groups = new Map<
//       string,
//       { totalPlays: number; totalRevenue: number; cardIds: Set<string> }
//     >();
//     for (const t of txs) {
//       const deviceId = t.deviceId as string;
//       if (!groups.has(deviceId)) {
//         groups.set(deviceId, {
//           totalPlays: 0,
//           totalRevenue: 0,
//           cardIds: new Set(),
//         });
//       }
//       const g = groups.get(deviceId)!;
//       g.totalPlays += 1;
//       g.totalRevenue += parseFloat(t.finalAmount || "0");
//       g.cardIds.add(t.cardId);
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
//         };
//       })
//       .sort((a, b) => b.totalPlays - a.totalPlays);

//     const page = filters.page && filters.page > 0 ? Math.floor(filters.page) : 1;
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
//     filters: { startDate?: string; endDate?: string } = {},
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
//         where.createdAt[Op.gte] = new Date(`${filters.startDate}T00:00:00.000`);
//       }
//       if (filters.endDate) {
//         where.createdAt[Op.lte] = new Date(`${filters.endDate}T23:59:59.999`);
//       }
//     }

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }

//     const txs = await WalletTransaction.findAll({ where });

//     if (txs.length === 0) {
//       return { cardId, rfidUid: card.rfidUid, totalPlays: 0, uniqueGames: 0, games: [] };
//     }

//     const deviceIds = [...new Set(txs.map((t) => t.deviceId))] as string[];
//     const devices = await Device.findAll({
//       where: { id: { [Op.in]: deviceIds } },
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

//     return {
//       cardId,
//       rfidUid: card.rfidUid,
//       totalPlays: games.reduce((sum, g) => sum + g.playCount, 0),
//       uniqueGames: games.length,
//       games,
//     };
//   }
// }

// export default new CardService();
import { Transaction, Op } from "sequelize";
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
import Tenant from "../db/models/tenant";
import {
  IssueCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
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
import InventoryMovement from "../db/models/inventoryMovement";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import CardResetLog from "../db/models/cardResetingLog";
import CardReissue from "../db/models/cardReissue";
import User from "../db/models/user";
import sequelize from "../db/models/sequelize";
import CardGameEntitlement from "../db/models/cardEntitlement";
import Device from "../db/models/device";
import DeviceTicketEvent from "../db/models/deviceTicketEvent";
import logger from "../config/logger.config";
import { istTodayISO, istStart, istEnd } from "../utils/date.util";
import PartyCardAssignment from "../db/models/partyCardAssignment";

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
  ]);

  async lookupByRfid(tenantId: string, rfidUid: string) {
    const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
    if (!card) {
      throw new NotFoundError("No card registered for this RFID yet");
    }
    return this.enrichWithCustomerAndLocation(tenantId, card);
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

    const card = await sequelize.transaction(async (transaction) => {
      const created = await cardRepository.createForTenant(
        creator.tenantId,
        {
          customerId: data.customerId,
          issuedLocationId: data.locationId,
          rfidUid: data.rfidUid,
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

      return created;
    });

    return this.toSummary(card);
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

      return { newCard, receiptNumber };
    });

    const enriched = await this.enrichWithCustomerAndLocation(
      creator.tenantId,
      result.newCard,
    );
    return {
      ...enriched,
      receiptNumber: result.receiptNumber,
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

    const txsPerCard = await Promise.all(
      chain.map(async ({ cardId: id, assignedAt }) => {
        const cardTxs = await walletTransactionRepository.findByCardForTenant(
          tenantId,
          id,
        );
        return assignedAt
          ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
          : cardTxs;
      }),
    );
    const txs = txsPerCard.flat();

    const seenTxIds = new Set<string>();
    let dedupedTxs = txs.filter((t) => {
      if (seenTxIds.has(t.id)) return false;
      seenTxIds.add(t.id);
      return true;
    });

    // NEW - "Wallet" = pure money-in-the-wallet events (recharge,
    // card-creation credit, refund, reissue fee, migration credit,
    // manual adjustment). "Activity" = what the card was USED for
    // (a play, a ticket credited/deposited/redeemed). A reversal
    // CANNOT be a static type in either bucket - reversing a play
    // hands money back (an Activity-side correction, shown right
    // next to the deduct it undid); reversing a recharge/refund
    // takes money away (a Wallet-side correction). The sign already
    // encodes this: reverseLastTransaction flips the sign for
    // CREDIT_TYPES (recharge/refund/adjustment/ticket_credit) vs
    // everything else, so a positive money delta always means "money
    // came back" (undid a deduct -> Activity) and a negative delta
    // always means "money left" (undid a wallet credit -> Wallet). A
    // reversed ticket_credit/ticket_deposit/ticket_redeem stays with
    // Activity too, since tickets are a gameplay concept, not wallet
    // cash.
    const WALLET_TYPES = new Set([
      "recharge",
      "refund",
      "reissue_fee",
      "migration_credit",
      "adjustment",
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

    if (filters.kind) {
      dedupedTxs = dedupedTxs.filter((t) => classify(t) === filters.kind);
    }

    dedupedTxs.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const total = dedupedTxs.length;
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const pageTxs = dedupedTxs.slice((page - 1) * pageSize, page * pageSize);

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

    return {
      transactions: results,
      pagination: { total, page, pageSize, totalPages },
    };
  }
  private async reserveCardStockWithinTransaction(
    tenantId: string,
    locationId: string,
    operatorId: string,
    transaction: Transaction,
  ) {
    const cardStockItem = await InventoryItem.findOne({
      where: { tenantId, locationId, isCardStock: true },
      transaction,
      lock: Transaction.LOCK.UPDATE,
    });
    if (!cardStockItem) return;

    if (cardStockItem.stockQty <= 0) {
      throw new ConflictError(
        `No physical cards left in stock at this branch (${cardStockItem.name}). Restock inventory before registering a new customer.`,
      );
    }

    const resultingQty = cardStockItem.stockQty - 1;
    await cardStockItem.update({ stockQty: resultingQty }, { transaction });
    await InventoryMovement.create(
      {
        tenantId,
        itemId: cardStockItem.id,
        changeQty: -1,
        reason: "card_issued",
        resultingQty,
        operatorId,
      },
      { transaction },
    );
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
    });
    if (!customer || customer.isVip === shouldBeVip) return;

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
          await this.reserveCardStockWithinTransaction(
            creator.tenantId,
            data.locationId,
            creator.userId,
            transaction,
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
              expireDate: data.expireDate ?? this.defaultExpireDate(),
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

          return { customer, receiptNumber };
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
        await this.reserveCardStockWithinTransaction(
          creator.tenantId,
          data.locationId,
          creator.userId,
          transaction,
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

        return { customer, card, receiptNumber };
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
  async migrateLegacyCustomer(
    creator: CreatorContext,
    data: MigrateLegacyCustomerDTO,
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

    const mainBalance = data.legacyMainBalance ?? 0;
    const bonusBalance = data.legacyBonusBalance ?? 0;
    const ticketBalance = data.legacyTicketBalance ?? 0;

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
          await this.reserveCardStockWithinTransaction(
            creator.tenantId,
            data.locationId,
            creator.userId,
            transaction,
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
              legacyGuid: data.legacyReference ?? null,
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

          await walletTransactionRepository.createWithinTransaction(
            creator.tenantId,
            buildMigrationTxPayload(existingCard.id, receiptNumber),
            transaction,
          );

          return { customer, receiptNumber };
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
        await this.reserveCardStockWithinTransaction(
          creator.tenantId,
          data.locationId,
          creator.userId,
          transaction,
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
            legacyGuid: data.legacyReference ?? null,
          } as any,
          { transaction },
        );

        const card = await cardRepository.createForTenant(
          creator.tenantId,
          {
            customerId: customer.id,
            issuedLocationId: data.locationId,
            rfidUid: data.rfidUid,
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

        await walletTransactionRepository.createWithinTransaction(
          creator.tenantId,
          buildMigrationTxPayload(card.id, receiptNumber),
          transaction,
        );

        return { customer, card, receiptNumber };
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
    };
  }

  async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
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
        } as any,
        { transaction },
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
      where.issuedLocationId = { [Op.in]: creator.locationIds };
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
          ],
          order: [["createdAt", "DESC"]],
        });
        return {
          ...card.toJSON(),
          reissuedAs: reissue ? reissue.toJSON() : null,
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
    return sequelize.transaction(async (transaction) => {
      const txn = await walletTransactionRepository.findByIdForTenant(
        creator.tenantId,
        transactionId,
        { transaction },
      );
      if (!txn) throw new NotFoundError("Transaction not found");
      if (txn.isReversed) {
        throw new BadRequestError("This transaction has already been reversed");
      }
      if (txn.type === "reversal") {
        throw new BadRequestError("A reversal entry can't itself be reversed");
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

      return {
        transactionId: txn.id,
        reversed: true,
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
    };
  }

  private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
    const [customer, location] = await Promise.all([
      card.customerId
        ? customerRepository.findByIdForTenant(tenantId, card.customerId)
        : Promise.resolve(null),
      locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
    ]);

    return {
      ...this.toSummary(card),
      customerName: customer?.name ?? null,
      customerPhone: customer?.phone ?? null,
      isVip: customer?.isVip ?? false,
      locationId: card.issuedLocationId,
      locationName: location?.name ?? null,
    };
  }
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
    if (creator.role !== "tenant_super_admin") {
      cardWhere.issuedLocationId = creator.locationIds;
    }
    if (filters.cardId) {
      cardWhere.id = filters.cardId;
    }

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const { rows: logs, count } = await CardResetLog.findAndCountAll({
      where: { tenantId: creator.tenantId },
      include: [
        {
          model: Card,
          where: Object.keys(cardWhere).length ? cardWhere : undefined,
          required: true,
          include: [{ model: Location }],
        },
        { model: Customer },
        { model: User, as: "resetter" },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      distinct: true,
    });

    const results = logs.map((log: any) => ({
      id: log.id,
      cardId: log.cardId,
      rfidUid: log.Card?.rfidUid ?? null,
      branchId: log.Card?.issuedLocationId ?? null,
      branchName: log.Card?.Location?.name ?? null,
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

    if (tx.isReversed) {
      throw new BadRequestError(
        "This transaction has already been reversed - there's nothing left to correct",
      );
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
    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate)
        where.createdAt[Op.gte] = new Date(filters.startDate);
      if (filters.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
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
        } as any,
        { transaction },
      );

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
    const devices = await Device.findAll({
      where: { id: { [Op.in]: deviceIds } },
      attributes: ["id", "name", "machineNo"],
    });
    const deviceMap = new Map(devices.map((d) => [d.id, d]));

    const groups = new Map<
      string,
      {
        totalPlays: number;
        totalRevenue: number;
        cardIds: Set<string>;
        totalTicketsWon: number;
        ticketWinEvents: number;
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
      g.totalTicketsWon += t.ticketsWon ?? 0;
      g.ticketWinEvents += 1;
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
          totalTicketsWon: g.totalTicketsWon,
          ticketWinEvents: g.ticketWinEvents,
          // NEW - "on average, how many tickets does this specific
          // machine give per win" - the number that actually answers
          // "is this machine behaving normally compared to the
          // others", which neither totalTicketsWon nor ticketWinEvents
          // alone can show (a busy machine naturally has a bigger
          // total without being more generous per win). 0 events is
          // 0, not a divide-by-zero NaN.
          avgTicketsPerEvent:
            g.ticketWinEvents > 0
              ? Number((g.totalTicketsWon / g.ticketWinEvents).toFixed(2))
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
        totalTicketsWon: allGames.reduce(
          (sum, g) => sum + g.totalTicketsWon,
          0,
        ),
        // NEW - tenant-wide "ticket win events" count, so the
        // frontend can show an overall average (total ÷ events)
        // alongside each individual device's own average, for
        // comparing "is THIS machine's average higher/lower than
        // the branch's typical machine."
        totalTicketWinEvents: allGames.reduce(
          (sum, g) => sum + g.ticketWinEvents,
          0,
        ),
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
    filters: { startDate?: string; endDate?: string } = {},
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

    if (txs.length === 0) {
      return {
        cardId,
        rfidUid: card.rfidUid,
        totalPlays: 0,
        uniqueGames: 0,
        games: [],
      };
    }

    const deviceIds = [...new Set(txs.map((t) => t.deviceId))] as string[];
    const devices = await Device.findAll({
      where: { id: { [Op.in]: deviceIds } },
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

    return {
      cardId,
      rfidUid: card.rfidUid,
      totalPlays: games.reduce((sum, g) => sum + g.playCount, 0),
      uniqueGames: games.length,
      games,
    };
  }
}

export default new CardService();
