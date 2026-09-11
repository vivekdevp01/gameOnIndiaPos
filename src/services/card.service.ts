// // // // export default new CardService();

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
// // // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // // import Tenant from "../db/models/tenant";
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
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Card from "../db/models/card";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import InventoryItem from "../db/models/inventoryItem";
// // // import InventoryMovement from "../db/models/inventoryMovement";
// // // import Customer from "../db/models/customer";
// // // import Location from "../db/models/location";
// // // import CardResetLog from "../db/models/cardResetingLog";
// // // import CardReissue from "../db/models/cardReissue";
// // // import User from "../db/models/user";
// // // import sequelize from "../db/models/sequelize";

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
// // //   ]);

// // //   async lookupByRfid(tenantId: string, rfidUid: string) {
// // //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// // //     if (!card) {
// // //       throw new NotFoundError("No card registered for this RFID yet");
// // //     }
// // //     return this.enrichWithCustomerAndLocation(tenantId, card);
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

// // //     const card = await sequelize.transaction(async (transaction) => {
// // //       const created = await cardRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           customerId: data.customerId,
// // //           issuedLocationId: data.locationId,
// // //           rfidUid: data.rfidUid,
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

// // //       return created;
// // //     });

// // //     return this.toSummary(card);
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

// // //       return { newCard, receiptNumber };
// // //     });

// // //     const enriched = await this.enrichWithCustomerAndLocation(
// // //       creator.tenantId,
// // //       result.newCard,
// // //     );
// // //     return {
// // //       ...enriched,
// // //       receiptNumber: result.receiptNumber,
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
// // //     const discountPct = data.discountPct ?? 0;
// // //     const finalAmount = Number(
// // //       (amountMain * (1 - discountPct / 100)).toFixed(2),
// // //     );

// // //     if (data.splits) {
// // //       const splitTotal = Number(
// // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // //       );
// // //       if (splitTotal !== finalAmount) {
// // //         throw new BadRequestError(
// // //           `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// // //         );
// // //       }
// // //     }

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
// // //   async getTransactionHistory(tenantId: string, cardId: string) {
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

// // //     const txsPerCard = await Promise.all(
// // //       chain.map(async ({ cardId: id, assignedAt }) => {
// // //         const cardTxs = await walletTransactionRepository.findByCardForTenant(
// // //           tenantId,
// // //           id,
// // //         );
// // //         return assignedAt
// // //           ? cardTxs.filter((t) => new Date(t.createdAt) >= assignedAt)
// // //           : cardTxs;
// // //       }),
// // //     );
// // //     const txs = txsPerCard.flat();

// // //     const seenTxIds = new Set<string>();
// // //     const dedupedTxs = txs.filter((t) => {
// // //       if (seenTxIds.has(t.id)) return false;
// // //       seenTxIds.add(t.id);
// // //       return true;
// // //     });

// // //     const results = await Promise.all(
// // //       dedupedTxs.map(async (t) => {
// // //         const splits =
// // //           t.paymentMode === "MIXED"
// // //             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// // //             : [];
// // //         return {
// // //           ...(t.toJSON ? t.toJSON() : t),
// // //           splits: splits.map((s) => ({
// // //             paymentMode: s.paymentMode,
// // //             amount: s.amount,
// // //           })),
// // //         };
// // //       }),
// // //     );

// // //     results.sort(
// // //       (a: any, b: any) =>
// // //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// // //     );

// // //     return results;
// // //   }

// // //   private async reserveCardStockWithinTransaction(
// // //     tenantId: string,
// // //     locationId: string,
// // //     operatorId: string,
// // //     transaction: Transaction,
// // //   ) {
// // //     const cardStockItem = await InventoryItem.findOne({
// // //       where: { tenantId, locationId, isCardStock: true },
// // //       transaction,
// // //       lock: Transaction.LOCK.UPDATE,
// // //     });
// // //     if (!cardStockItem) return;

// // //     if (cardStockItem.stockQty <= 0) {
// // //       throw new ConflictError(
// // //         `No physical cards left in stock at this branch (${cardStockItem.name}). Restock inventory before registering a new customer.`,
// // //       );
// // //     }

// // //     const resultingQty = cardStockItem.stockQty - 1;
// // //     await cardStockItem.update({ stockQty: resultingQty }, { transaction });
// // //     await InventoryMovement.create(
// // //       {
// // //         tenantId,
// // //         itemId: cardStockItem.id,
// // //         changeQty: -1,
// // //         reason: "card_issued",
// // //         resultingQty,
// // //         operatorId,
// // //       },
// // //       { transaction },
// // //     );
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
// // //     });
// // //     if (!customer || customer.isVip === shouldBeVip) return;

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
// // //     if (data.splits) {
// // //       const splitTotal = Number(
// // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // //       );
// // //       if (splitTotal !== initialMain) {
// // //         throw new BadRequestError(
// // //           `Split amounts total ${splitTotal}, but ${initialMain} is the main balance being collected - they must match exactly`,
// // //         );
// // //       }
// // //     }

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
// // //           await this.reserveCardStockWithinTransaction(
// // //             creator.tenantId,
// // //             data.locationId,
// // //             creator.userId,
// // //             transaction,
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
// // //               expireDate: data.expireDate ?? this.defaultExpireDate(),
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
// // //                   discountPct: "0.00",
// // //                   finalAmount: initialMain.toFixed(2),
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
// // //             if (data.splits) {
// // //               await paymentSplitRepository.createManyWithinTransaction(
// // //                 creator.tenantId,
// // //                 tx.id,
// // //                 data.splits,
// // //                 transaction,
// // //               );
// // //             }
// // //           }

// // //           return { customer, receiptNumber };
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
// // //         await this.reserveCardStockWithinTransaction(
// // //           creator.tenantId,
// // //           data.locationId,
// // //           creator.userId,
// // //           transaction,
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
// // //               discountPct: "0.00",
// // //               finalAmount: initialMain.toFixed(2),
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
// // //           if (data.splits) {
// // //             await paymentSplitRepository.createManyWithinTransaction(
// // //               creator.tenantId,
// // //               tx.id,
// // //               data.splits,
// // //               transaction,
// // //             );
// // //           }
// // //         }

// // //         return { customer, card, receiptNumber };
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
// // //     };
// // //   }

// // //   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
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
// // //         } as any,
// // //         { transaction },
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

// // //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// // //     });
// // //   }

// // //   async listLostCards(creator: CreatorContext, locationId?: string) {
// // //     const where: any = { tenantId: creator.tenantId, status: "lost" };
// // //     if (creator.role === "tenant_super_admin") {
// // //       if (locationId) where.issuedLocationId = locationId;
// // //     } else {
// // //       where.issuedLocationId = { [Op.in]: creator.locationIds };
// // //     }

// // //     const cards = await Card.findAll({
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
// // //           ],
// // //           order: [["createdAt", "DESC"]],
// // //         });
// // //         return {
// // //           ...card.toJSON(),
// // //           reissuedAs: reissue ? reissue.toJSON() : null,
// // //         };
// // //       }),
// // //     );

// // //     return results;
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
// // //     return sequelize.transaction(async (transaction) => {
// // //       const txn = await walletTransactionRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         transactionId,
// // //         { transaction },
// // //       );
// // //       if (!txn) throw new NotFoundError("Transaction not found");
// // //       if (txn.isReversed) {
// // //         throw new BadRequestError("This transaction has already been reversed");
// // //       }
// // //       if (txn.type === "reversal") {
// // //         throw new BadRequestError("A reversal entry can't itself be reversed");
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

// // //       await walletTransactionRepository.createWithinTransaction(
// // //         creator.tenantId,
// // //         {
// // //           cardId: txn.cardId,
// // //           locationId: txn.locationId,
// // //           cashierId: creator.userId,
// // //           type: "reversal",
// // //           amountMain: deltaMain.toFixed(2),
// // //           amountBonus: deltaBonus.toFixed(2),
// // //           amountTickets: deltaTickets,
// // //           discountPct: "0.00",
// // //           finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
// // //           paymentMode: null,
// // //           packageId: txn.packageId ?? null,
// // //           referenceId: `reversal-${txn.id}`,
// // //           balanceAfterMain: newMainBalance,
// // //           balanceAfterBonus: newBonusBalance,
// // //           balanceAfterTickets: newTicketBalance,
// // //         },
// // //         transaction,
// // //       );

// // //       return {
// // //         transactionId: txn.id,
// // //         reversed: true,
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
// // //     };
// // //   }

// // //   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
// // //     const [customer, location] = await Promise.all([
// // //       card.customerId
// // //         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
// // //         : Promise.resolve(null),
// // //       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
// // //     ]);

// // //     return {
// // //       ...this.toSummary(card),
// // //       customerName: customer?.name ?? null,
// // //       customerPhone: customer?.phone ?? null,
// // //       isVip: customer?.isVip ?? false,
// // //       locationId: card.issuedLocationId,
// // //       locationName: location?.name ?? null,
// // //     };
// // //   }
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

// // //   async getCardResetHistory(
// // //     creator: CreatorContext,
// // //     filters: { cardId?: string } = {},
// // //   ) {
// // //     const cardWhere: any = {};
// // //     if (creator.role !== "tenant_super_admin") {
// // //       cardWhere.issuedLocationId = creator.locationIds;
// // //     }
// // //     if (filters.cardId) {
// // //       cardWhere.id = filters.cardId;
// // //     }

// // //     const logs = await CardResetLog.findAll({
// // //       where: { tenantId: creator.tenantId },
// // //       include: [
// // //         {
// // //           model: Card,
// // //           where: Object.keys(cardWhere).length ? cardWhere : undefined,
// // //           required: true,
// // //           include: [{ model: Location }],
// // //         },
// // //         { model: Customer },
// // //         { model: User, as: "resetter" },
// // //       ],
// // //       order: [["createdAt", "DESC"]],
// // //     });

// // //     return logs.map((log: any) => ({
// // //       id: log.id,
// // //       cardId: log.cardId,
// // //       rfidUid: log.Card?.rfidUid ?? null,
// // //       branchId: log.Card?.issuedLocationId ?? null,
// // //       branchName: log.Card?.Location?.name ?? null,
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

// // //     if (tx.isReversed) {
// // //       throw new BadRequestError(
// // //         "This transaction has already been reversed - there's nothing left to correct",
// // //       );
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
// // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // import Tenant from "../db/models/tenant";
// // import {
// //   IssueCardDTO,
// //   RegisterCustomerWithCardDTO,
// //   ReissueCardDTO,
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
// //   async getTransactionHistory(tenantId: string, cardId: string) {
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
// //     const dedupedTxs = txs.filter((t) => {
// //       if (seenTxIds.has(t.id)) return false;
// //       seenTxIds.add(t.id);
// //       return true;
// //     });

// //     const results = await Promise.all(
// //       dedupedTxs.map(async (t) => {
// //         const splits =
// //           t.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// //             : [];
// //         return {
// //           ...(t.toJSON ? t.toJSON() : t),
// //           splits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //         };
// //       }),
// //     );

// //     results.sort(
// //       (a: any, b: any) =>
// //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //     );

// //     return results;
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

// //   async listLostCards(creator: CreatorContext, locationId?: string) {
// //     const where: any = { tenantId: creator.tenantId, status: "lost" };
// //     if (creator.role === "tenant_super_admin") {
// //       if (locationId) where.issuedLocationId = locationId;
// //     } else {
// //       where.issuedLocationId = { [Op.in]: creator.locationIds };
// //     }

// //     const cards = await Card.findAll({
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

// //     return results;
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

// //   async getCardResetHistory(
// //     creator: CreatorContext,
// //     filters: { cardId?: string } = {},
// //   ) {
// //     const cardWhere: any = {};
// //     if (creator.role !== "tenant_super_admin") {
// //       cardWhere.issuedLocationId = creator.locationIds;
// //     }
// //     if (filters.cardId) {
// //       cardWhere.id = filters.cardId;
// //     }

// //     const logs = await CardResetLog.findAll({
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
// //     });

// //     return logs.map((log: any) => ({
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
// // }

// // export default new CardService();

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
// // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // import Tenant from "../db/models/tenant";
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
// //   async getTransactionHistory(tenantId: string, cardId: string) {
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
// //     const dedupedTxs = txs.filter((t) => {
// //       if (seenTxIds.has(t.id)) return false;
// //       seenTxIds.add(t.id);
// //       return true;
// //     });

// //     const results = await Promise.all(
// //       dedupedTxs.map(async (t) => {
// //         const splits =
// //           t.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// //             : [];
// //         return {
// //           ...(t.toJSON ? t.toJSON() : t),
// //           splits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //         };
// //       }),
// //     );

// //     results.sort(
// //       (a: any, b: any) =>
// //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //     );

// //     return results;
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

// //   async listLostCards(creator: CreatorContext, locationId?: string) {
// //     const where: any = { tenantId: creator.tenantId, status: "lost" };
// //     if (creator.role === "tenant_super_admin") {
// //       if (locationId) where.issuedLocationId = locationId;
// //     } else {
// //       where.issuedLocationId = { [Op.in]: creator.locationIds };
// //     }

// //     const cards = await Card.findAll({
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

// //     return results;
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

// //   async getCardResetHistory(
// //     creator: CreatorContext,
// //     filters: { cardId?: string } = {},
// //   ) {
// //     const cardWhere: any = {};
// //     if (creator.role !== "tenant_super_admin") {
// //       cardWhere.issuedLocationId = creator.locationIds;
// //     }
// //     if (filters.cardId) {
// //       cardWhere.id = filters.cardId;
// //     }

// //     const logs = await CardResetLog.findAll({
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
// //     });

// //     return logs.map((log: any) => ({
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
// import locationReceiptSettingsService from "./locationReceiptSettings.service";
// import Tenant from "../db/models/tenant";
// import {
//   IssueCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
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
//   async getTransactionHistory(tenantId: string, cardId: string) {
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
//     const dedupedTxs = txs.filter((t) => {
//       if (seenTxIds.has(t.id)) return false;
//       seenTxIds.add(t.id);
//       return true;
//     });

//     const results = await Promise.all(
//       dedupedTxs.map(async (t) => {
//         const splits =
//           t.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
//             : [];
//         return {
//           ...(t.toJSON ? t.toJSON() : t),
//           splits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//         };
//       }),
//     );

//     results.sort(
//       (a: any, b: any) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );

//     return results;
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

//   async getCardResetHistory(
//     creator: CreatorContext,
//     filters: { cardId?: string } = {},
//   ) {
//     const cardWhere: any = {};
//     if (creator.role !== "tenant_super_admin") {
//       cardWhere.issuedLocationId = creator.locationIds;
//     }
//     if (filters.cardId) {
//       cardWhere.id = filters.cardId;
//     }

//     const logs = await CardResetLog.findAll({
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
//     });

//     return logs.map((log: any) => ({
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
// }

// export default new CardService();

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
// import locationReceiptSettingsService from "./locationReceiptSettings.service";
// import Tenant from "../db/models/tenant";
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
//   async getTransactionHistory(tenantId: string, cardId: string) {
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
//     const dedupedTxs = txs.filter((t) => {
//       if (seenTxIds.has(t.id)) return false;
//       seenTxIds.add(t.id);
//       return true;
//     });

//     const results = await Promise.all(
//       dedupedTxs.map(async (t) => {
//         const splits =
//           t.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
//             : [];
//         return {
//           ...(t.toJSON ? t.toJSON() : t),
//           splits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//         };
//       }),
//     );

//     results.sort(
//       (a: any, b: any) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );

//     return results;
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

//   async listLostCards(creator: CreatorContext, locationId?: string) {
//     const where: any = { tenantId: creator.tenantId, status: "lost" };
//     if (creator.role === "tenant_super_admin") {
//       if (locationId) where.issuedLocationId = locationId;
//     } else {
//       where.issuedLocationId = { [Op.in]: creator.locationIds };
//     }

//     const cards = await Card.findAll({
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

//     return results;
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

//   async getCardResetHistory(
//     creator: CreatorContext,
//     filters: { cardId?: string } = {},
//   ) {
//     const cardWhere: any = {};
//     if (creator.role !== "tenant_super_admin") {
//       cardWhere.issuedLocationId = creator.locationIds;
//     }
//     if (filters.cardId) {
//       cardWhere.id = filters.cardId;
//     }

//     const logs = await CardResetLog.findAll({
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
//     });

//     return logs.map((log: any) => ({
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
// }

// export default new CardService();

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
import locationReceiptSettingsService from "./locationReceiptSettings.service";
import Tenant from "../db/models/tenant";
import {
  IssueCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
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
    const discountPct = data.discountPct ?? 0;
    const finalAmount = Number(
      (amountMain * (1 - discountPct / 100)).toFixed(2),
    );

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
  async getTransactionHistory(tenantId: string, cardId: string) {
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
    const dedupedTxs = txs.filter((t) => {
      if (seenTxIds.has(t.id)) return false;
      seenTxIds.add(t.id);
      return true;
    });

    const results = await Promise.all(
      dedupedTxs.map(async (t) => {
        const splits =
          t.paymentMode === "MIXED"
            ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
            : [];
        return {
          ...(t.toJSON ? t.toJSON() : t),
          splits: splits.map((s) => ({
            paymentMode: s.paymentMode,
            amount: s.amount,
          })),
        };
      }),
    );

    results.sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return results;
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
    if (data.splits) {
      const splitTotal = Number(
        data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
      );
      if (splitTotal !== initialMain) {
        throw new BadRequestError(
          `Split amounts total ${splitTotal}, but ${initialMain} is the main balance being collected - they must match exactly`,
        );
      }
    }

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
                  discountPct: "0.00",
                  finalAmount: initialMain.toFixed(2),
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
              discountPct: "0.00",
              finalAmount: initialMain.toFixed(2),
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
}

export default new CardService();
