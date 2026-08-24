// // // // // export default new CardService();

// // // // import { Transaction } from "sequelize";
// // // // import { v4 as uuidv4 } from "uuid";
// // // // import cardRepository from "../repositories/card.repository";
// // // // import customerRepository from "../repositories/customer.repository";
// // // // import cardResetLogRepository from "../repositories/cardResetLog.repository";
// // // // import cardReissueRepository from "../repositories/cardReissue.repository";
// // // // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // // import packageRepository from "../repositories/package.repository";
// // // // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // // // import Tenant from "../db/models/tenant";
// // // // import {
// // // //   IssueCardDTO,
// // // //   RegisterCustomerWithCardDTO,
// // // //   ReissueCardDTO,
// // // // } from "../dto/card.dto";
// // // // import { RechargeCardDTO } from "../dto/wallet.dto";
// // // // import { ResetCardDTO, ReverseTransactionDTO } from "../dto/cardReset.dto";
// // // // import { AddTicketsDTO } from "../dto/ticket.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // // } from "../utils/errors/app.error";
// // // // import Card from "../db/models/card";
// // // // import InventoryItem from "../db/models/inventoryItem";
// // // // import InventoryMovement from "../db/models/inventoryMovement";
// // // // import Customer from "../db/models/customer";
// // // // import Location from "../db/models/location";
// // // // import sequelize from "../db/models/sequelize";

// // // // const locationRepository = new LocationRepository();
// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // class CardService {
// // // //   private static readonly CREDIT_TYPES = new Set([
// // // //     "recharge",
// // // //     "refund",
// // // //     "adjustment",
// // // //     "ticket_credit",
// // // //   ]);

// // // //   async lookupByRfid(tenantId: string, rfidUid: string) {
// // // //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// // // //     if (!card) {
// // // //       throw new NotFoundError("No card registered for this RFID yet");
// // // //     }
// // // //     return this.enrichWithCustomerAndLocation(tenantId, card);
// // // //   }

// // // //   // FIXED - status now explicit. A customerId is attached in this exact
// // // //   // same call, so this card must never fall back to whatever the "status"
// // // //   // column's implicit DB default is (which, per your schema, appears to
// // // //   // be "unassigned" - correct for a card sitting un-issued in a drawer,
// // // //   // but wrong here since it's being handed to a real customer right now).
// // // //   async issueCard(creator: CreatorContext, data: IssueCardDTO) {
// // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // //     const customer = await customerRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       data.customerId,
// // // //     );
// // // //     if (!customer) {
// // // //       throw new NotFoundError("Customer not found");
// // // //     }

// // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // //       creator.tenantId,
// // // //       data.rfidUid,
// // // //     );
// // // //     if (rfidTaken) {
// // // //       throw new ConflictError(
// // // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // // //       );
// // // //     }

// // // //     const card = await cardRepository.createForTenant(creator.tenantId, {
// // // //       customerId: data.customerId,
// // // //       issuedLocationId: data.locationId,
// // // //       rfidUid: data.rfidUid,
// // // //       expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // //       mainBalance: String(data.initialMainAmount ?? 0),
// // // //       bonusBalance: String(data.initialBonusAmount ?? 0),
// // // //       status: "active",
// // // //       legacyGuid: null,
// // // //     } as any);

// // // //     return this.toSummary(card);
// // // //   }

// // // //   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
// // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // //       creator.tenantId,
// // // //       data.newRfidUid,
// // // //     );
// // // //     if (rfidTaken) {
// // // //       throw new ConflictError(
// // // //         `RFID "${data.newRfidUid}" is already registered to a card`,
// // // //       );
// // // //     }

// // // //     const tenant = await Tenant.findByPk(creator.tenantId);
// // // //     const tenantMinimum = tenant ? parseFloat(tenant.cardReissueFee) : 50;
// // // //     const feeAmount = data.feeAmount ?? tenantMinimum;

// // // //     if (feeAmount > 0 && feeAmount < tenantMinimum) {
// // // //       throw new BadRequestError(
// // // //         `Reissue fee cannot be less than ₹${tenantMinimum} - waive it entirely (₹0) or charge at least the minimum.`,
// // // //       );
// // // //     }
// // // //     if (feeAmount > 0 && !data.paymentMode && !data.splits) {
// // // //       throw new BadRequestError(
// // // //         "paymentMode or splits is required when a reissue fee is being collected",
// // // //       );
// // // //     }
// // // //     if (data.splits) {
// // // //       const splitTotal = Number(
// // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // //       );
// // // //       if (splitTotal !== feeAmount) {
// // // //         throw new BadRequestError(
// // // //           `Split amounts total ${splitTotal}, but ${feeAmount} is the reissue fee - they must match exactly`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const result = await sequelize.transaction(async (transaction) => {
// // // //       const oldCard = await cardRepository.findByIdForUpdate(
// // // //         creator.tenantId,
// // // //         data.oldCardId,
// // // //         transaction,
// // // //       );
// // // //       if (!oldCard) {
// // // //         throw new NotFoundError("Card not found");
// // // //       }
// // // //       if (oldCard.status === "lost") {
// // // //         throw new BadRequestError("This card has already been reported lost");
// // // //       }
// // // //       if (!oldCard.customerId) {
// // // //         throw new BadRequestError("This card has no customer to reissue for");
// // // //       }

// // // //       const carryOverMain = oldCard.mainBalance;
// // // //       const carryOverBonus = oldCard.bonusBalance;
// // // //       const carryOverTickets = oldCard.ticketBalance;

// // // //       await cardRepository.updateForTenant(
// // // //         creator.tenantId,
// // // //         oldCard.id,
// // // //         {
// // // //           status: "lost",
// // // //           mainBalance: "0.00",
// // // //           bonusBalance: "0.00",
// // // //           ticketBalance: 0,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       // FIXED - same gap: this new card carries customerId:
// // // //       // oldCard.customerId from the moment it's created - it was
// // // //       // silently landing as "unassigned" because status was never set
// // // //       // explicitly, which is exactly the bug you hit.
// // // //       const newCard = await cardRepository.createForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           customerId: oldCard.customerId,
// // // //           issuedLocationId: data.locationId,
// // // //           rfidUid: data.newRfidUid,
// // // //           mainBalance: carryOverMain,
// // // //           bonusBalance: carryOverBonus,
// // // //           ticketBalance: carryOverTickets,
// // // //           expireDate: oldCard.expireDate,
// // // //           status: "active",
// // // //           legacyGuid: null,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       let feeTransactionId: string | null = null;
// // // //       let receiptNumber: string | null = null;
// // // //       if (feeAmount > 0) {
// // // //         receiptNumber =
// // // //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // // //             creator.tenantId,
// // // //             data.locationId,
// // // //             transaction,
// // // //           );

// // // //         const tx = await walletTransactionRepository.createWithinTransaction(
// // // //           creator.tenantId,
// // // //           {
// // // //             cardId: newCard.id,
// // // //             locationId: data.locationId,
// // // //             cashierId: creator.userId,
// // // //             type: "reissue_fee",
// // // //             amountMain: "0.00",
// // // //             amountBonus: "0.00",
// // // //             amountTickets: 0,
// // // //             discountPct: "0.00",
// // // //             finalAmount: feeAmount.toFixed(2),
// // // //             paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
// // // //             packageId: null,
// // // //             referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
// // // //             receiptNumber,
// // // //             balanceAfterMain: newCard.mainBalance,
// // // //             balanceAfterBonus: newCard.bonusBalance,
// // // //             balanceAfterTickets: newCard.ticketBalance,
// // // //           },
// // // //           transaction,
// // // //         );
// // // //         feeTransactionId = tx.id;

// // // //         if (data.splits) {
// // // //           await paymentSplitRepository.createManyWithinTransaction(
// // // //             creator.tenantId,
// // // //             tx.id,
// // // //             data.splits,
// // // //             transaction,
// // // //           );
// // // //         }
// // // //       }

// // // //       await cardReissueRepository.createForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           oldCardId: oldCard.id,
// // // //           newCardId: newCard.id,
// // // //           customerId: oldCard.customerId,
// // // //           locationId: data.locationId,
// // // //           reissuedBy: creator.userId,
// // // //           reason: data.reason,
// // // //           remarks: data.remarks ?? null,
// // // //           feeTransactionId,
// // // //           mainBalanceCarried: carryOverMain,
// // // //           bonusBalanceCarried: carryOverBonus,
// // // //           ticketBalanceCarried: carryOverTickets,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       return { newCard, receiptNumber };
// // // //     });

// // // //     const enriched = await this.enrichWithCustomerAndLocation(
// // // //       creator.tenantId,
// // // //       result.newCard,
// // // //     );
// // // //     return {
// // // //       ...enriched,
// // // //       receiptNumber: result.receiptNumber,
// // // //       feeCharged: feeAmount,
// // // //     };
// // // //   }

// // // //   async recharge(
// // // //     creator: CreatorContext,
// // // //     cardId: string,
// // // //     data: RechargeCardDTO,
// // // //   ) {
// // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // //     const referenceId = data.referenceId ?? uuidv4();
// // // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // // //       creator.tenantId,
// // // //       referenceId,
// // // //     );
// // // //     if (alreadyProcessed) {
// // // //       throw new ConflictError(
// // // //         `Transaction "${referenceId}" was already processed - not applying it twice`,
// // // //       );
// // // //     }

// // // //     if (data.packageId) {
// // // //       const pkg = await packageRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         data.packageId,
// // // //       );
// // // //       if (!pkg) {
// // // //         throw new BadRequestError(
// // // //           `Package ${data.packageId} not found for this tenant`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const amountMain = data.amountMain;
// // // //     const amountBonus = data.amountBonus ?? 0;
// // // //     const discountPct = data.discountPct ?? 0;
// // // //     const finalAmount = Number(
// // // //       (amountMain * (1 - discountPct / 100)).toFixed(2),
// // // //     );

// // // //     if (data.splits) {
// // // //       const splitTotal = Number(
// // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // //       );
// // // //       if (splitTotal !== finalAmount) {
// // // //         throw new BadRequestError(
// // // //           `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const result = await sequelize.transaction(async (transaction) => {
// // // //       const card = await cardRepository.findByIdForUpdate(
// // // //         creator.tenantId,
// // // //         cardId,
// // // //         transaction,
// // // //       );
// // // //       if (!card) {
// // // //         throw new NotFoundError("Card not found");
// // // //       }
// // // //       if (card.status !== "active") {
// // // //         throw new BadRequestError(`Card is ${card.status}, cannot recharge`);
// // // //       }

// // // //       const newMainBalance = Number(
// // // //         (parseFloat(card.mainBalance) + amountMain).toFixed(2),
// // // //       );
// // // //       const newBonusBalance = Number(
// // // //         (parseFloat(card.bonusBalance) + amountBonus).toFixed(2),
// // // //       );

// // // //       await cardRepository.updateForTenant(
// // // //         creator.tenantId,
// // // //         cardId,
// // // //         {
// // // //           mainBalance: newMainBalance.toFixed(2),
// // // //           bonusBalance: newBonusBalance.toFixed(2),
// // // //           lastPunchAt: new Date(),
// // // //           // NEW - every recharge resets validity to one year from
// // // //           // TODAY, using the exact same defaultExpireDate() helper
// // // //           // already used at card creation - not a new formula, the
// // // //           // same one. This was never wired into recharge() before;
// // // //           // confirmed by grep before touching anything, so this is a
// // // //           // real gap being closed, not a guess.
// // // //           expireDate: this.defaultExpireDate(),
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       const receiptNumber =
// // // //         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // // //           creator.tenantId,
// // // //           data.locationId,
// // // //           transaction,
// // // //         );

// // // //       const tx = await walletTransactionRepository.createWithinTransaction(
// // // //         creator.tenantId,
// // // //         {
// // // //           cardId,
// // // //           locationId: data.locationId,
// // // //           cashierId: creator.userId,
// // // //           type: "recharge",
// // // //           amountMain: amountMain.toFixed(2),
// // // //           amountBonus: amountBonus.toFixed(2),
// // // //           amountTickets: 0,
// // // //           discountPct: discountPct.toFixed(2),
// // // //           finalAmount: finalAmount.toFixed(2),
// // // //           paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // //           packageId: data.packageId ?? null,
// // // //           referenceId,
// // // //           receiptNumber,
// // // //           balanceAfterMain: newMainBalance.toFixed(2),
// // // //           balanceAfterBonus: newBonusBalance.toFixed(2),
// // // //           balanceAfterTickets: card.ticketBalance,
// // // //         },
// // // //         transaction,
// // // //       );

// // // //       if (data.splits) {
// // // //         await paymentSplitRepository.createManyWithinTransaction(
// // // //           creator.tenantId,
// // // //           tx.id,
// // // //           data.splits,
// // // //           transaction,
// // // //         );
// // // //       }

// // // //       // NEW - VIP is re-evaluated fresh on THIS transaction's main
// // // //       // amount, not accumulated lifetime spend. A ₹10,000+ recharge
// // // //       // grants VIP immediately; the next recharge under threshold
// // // //       // drops it right back to normal, on purpose - this is a "how
// // // //       // big was your last top-up" tier, not a loyalty ladder. Uses
// // // //       // amountMain (what was actually paid), not finalAmount, so a
// // // //       // discount doesn't accidentally push someone below the bar.
// // // //       // Runs inside the same transaction as the balance update, so a
// // // //       // VIP flip can never happen without the recharge that caused it
// // // //       // actually landing (or vice versa).
// // // //       if (card.customerId) {
// // // //         await this.evaluateVipStatusWithinTransaction(
// // // //           creator.tenantId,
// // // //           card.customerId,
// // // //           data.locationId,
// // // //           amountMain,
// // // //           transaction,
// // // //         );
// // // //       }

// // // //       return { card, tx, receiptNumber };
// // // //     });

// // // //     return {
// // // //       transactionId: result.tx.id,
// // // //       finalAmount: result.tx.finalAmount,
// // // //       newMainBalance: result.tx.balanceAfterMain,
// // // //       newBonusBalance: result.tx.balanceAfterBonus,
// // // //       receiptNumber: result.receiptNumber,
// // // //     };
// // // //   }

// // // //   async getTransactionHistory(tenantId: string, cardId: string) {
// // // //     const txs = await walletTransactionRepository.findByCardForTenant(
// // // //       tenantId,
// // // //       cardId,
// // // //     );
// // // //     const results = await Promise.all(
// // // //       txs.map(async (t) => {
// // // //         const splits =
// // // //           t.paymentMode === "MIXED"
// // // //             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// // // //             : [];
// // // //         return {
// // // //           ...(t.toJSON ? t.toJSON() : t),
// // // //           splits: splits.map((s) => ({
// // // //             paymentMode: s.paymentMode,
// // // //             amount: s.amount,
// // // //           })),
// // // //         };
// // // //       }),
// // // //     );
// // // //     return results;
// // // //   }

// // // //   // NEW - runs first inside registerCustomerWithCard's transaction.
// // // //   // Fails CLOSED when card-stock tracking is configured and the branch
// // // //   // is genuinely out: throws, which rolls back the whole transaction,
// // // //   // so no customer or card row is ever created. Fails OPEN when no
// // // //   // item is flagged isCardStock for this location at all - a tenant
// // // //   // that hasn't set up tracking yet is completely unaffected.
// // // //   // Row-locked (LOCK.UPDATE) so two cashiers registering at the same
// // // //   // moment with exactly one card left can't both pass the check.
// // // //   private async reserveCardStockWithinTransaction(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     operatorId: string,
// // // //     transaction: Transaction,
// // // //   ) {
// // // //     const cardStockItem = await InventoryItem.findOne({
// // // //       where: { tenantId, locationId, isCardStock: true },
// // // //       transaction,
// // // //       lock: Transaction.LOCK.UPDATE,
// // // //     });
// // // //     if (!cardStockItem) return;

// // // //     if (cardStockItem.stockQty <= 0) {
// // // //       throw new ConflictError(
// // // //         `No physical cards left in stock at this branch (${cardStockItem.name}). Restock inventory before registering a new customer.`,
// // // //       );
// // // //     }

// // // //     const resultingQty = cardStockItem.stockQty - 1;
// // // //     await cardStockItem.update({ stockQty: resultingQty }, { transaction });
// // // //     await InventoryMovement.create(
// // // //       {
// // // //         tenantId,
// // // //         itemId: cardStockItem.id,
// // // //         changeQty: -1,
// // // //         reason: "card_issued",
// // // //         resultingQty,
// // // //         operatorId,
// // // //       },
// // // //       { transaction },
// // // //     );
// // // //   }

// // // //   // NEW - the single source of truth for VIP status. Reads the
// // // //   // location's configurable vipThreshold (store manager / super admin
// // // //   // editable via PATCH /locations/:id/vip-threshold) and flips
// // // //   // customer.isVip based purely on whether THIS transaction's amount
// // // //   // clears it - not a lifetime total. A ₹10,000 recharge grants VIP
// // // //   // immediately; the next recharge under threshold drops it right back
// // // //   // to normal. Idempotent: skips the write entirely if status wouldn't
// // // //   // change. Called from recharge() and packageService.assignPackage()
// // // //   // inside the same transaction as the balance update, so a VIP flip
// // // //   // can never happen without the transaction that caused it actually
// // // //   // landing, or vice versa.
// // // //   private async evaluateVipStatusWithinTransaction(
// // // //     tenantId: string,
// // // //     customerId: string,
// // // //     locationId: string,
// // // //     transactionAmount: number,
// // // //     transaction: Transaction,
// // // //   ) {
// // // //     const location = await Location.findOne({
// // // //       where: { id: locationId, tenantId },
// // // //       transaction,
// // // //     });
// // // //     const threshold = Number(location?.vipThreshold ?? 10000);
// // // //     const shouldBeVip = transactionAmount >= threshold;

// // // //     const customer = await Customer.findOne({
// // // //       where: { id: customerId, tenantId },
// // // //       transaction,
// // // //     });
// // // //     if (!customer || customer.isVip === shouldBeVip) return;

// // // //     await customer.update({ isVip: shouldBeVip }, { transaction });
// // // //   }

// // // //   async registerCustomerWithCard(
// // // //     creator: CreatorContext,
// // // //     data: RegisterCustomerWithCardDTO,
// // // //   ) {
// // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // //     const location = await locationRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       data.locationId,
// // // //     );
// // // //     if (!location) {
// // // //       throw new BadRequestError(
// // // //         `Location ${data.locationId} not found for this tenant`,
// // // //       );
// // // //     }

// // // //     const initialMain = data.initialMainAmount ?? 0;
// // // //     const initialBonus = data.initialBonusAmount ?? 0;
// // // //     const hasInitialBalance = initialMain > 0 || initialBonus > 0;

// // // //     if (hasInitialBalance && !data.paymentMode && !data.splits) {
// // // //       throw new BadRequestError(
// // // //         "paymentMode or splits is required when issuing a card with an initial balance",
// // // //       );
// // // //     }
// // // //     if (data.splits) {
// // // //       const splitTotal = Number(
// // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // //       );
// // // //       if (splitTotal !== initialMain) {
// // // //         throw new BadRequestError(
// // // //           `Split amounts total ${splitTotal}, but ${initialMain} is the main balance being collected - they must match exactly`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const existingCard = await cardRepository.findByRfidForTenant(
// // // //       creator.tenantId,
// // // //       data.rfidUid,
// // // //     );

// // // //     const referenceId = uuidv4();

// // // //     if (existingCard) {
// // // //       if (existingCard.status !== "unassigned" || existingCard.customerId) {
// // // //         throw new ConflictError(
// // // //           `RFID "${data.rfidUid}" is already registered to a card`,
// // // //         );
// // // //       }

// // // //       const result = await sequelize.transaction(
// // // //         async (transaction: Transaction) => {
// // // //           // NEW - checked and reserved FIRST, before any customer/card
// // // //           // rows are written. Throws (rolling back the whole transaction)
// // // //           // if card-stock tracking is configured for this location and
// // // //           // it's genuinely at zero.
// // // //           await this.reserveCardStockWithinTransaction(
// // // //             creator.tenantId,
// // // //             data.locationId,
// // // //             creator.userId,
// // // //             transaction,
// // // //           );

// // // //           const customer = await customerRepository.createForTenant(
// // // //             creator.tenantId,
// // // //             {
// // // //               locationId: data.locationId,
// // // //               name: data.name,
// // // //               phone: data.phone,
// // // //               email: data.email ?? null,
// // // //               dob: data.dob ?? null,
// // // //               createdBy: creator.userId,
// // // //               legacyGuid: null,
// // // //             } as any,
// // // //             { transaction },
// // // //           );

// // // //           await cardRepository.updateForTenant(
// // // //             creator.tenantId,
// // // //             existingCard.id,
// // // //             {
// // // //               customerId: customer.id,
// // // //               issuedLocationId: data.locationId,
// // // //               mainBalance: initialMain.toFixed(2),
// // // //               bonusBalance: initialBonus.toFixed(2),
// // // //               expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // //               status: "active",
// // // //             } as any,
// // // //             { transaction },
// // // //           );

// // // //           let receiptNumber: string | null = null;
// // // //           if (hasInitialBalance) {
// // // //             receiptNumber =
// // // //               await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // // //                 creator.tenantId,
// // // //                 data.locationId,
// // // //                 transaction,
// // // //               );

// // // //             const tx =
// // // //               await walletTransactionRepository.createWithinTransaction(
// // // //                 creator.tenantId,
// // // //                 {
// // // //                   cardId: existingCard.id,
// // // //                   locationId: data.locationId,
// // // //                   cashierId: creator.userId,
// // // //                   type: "recharge",
// // // //                   amountMain: initialMain.toFixed(2),
// // // //                   amountBonus: initialBonus.toFixed(2),
// // // //                   amountTickets: 0,
// // // //                   discountPct: "0.00",
// // // //                   finalAmount: initialMain.toFixed(2),
// // // //                   paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // //                   packageId: null,
// // // //                   referenceId,
// // // //                   receiptNumber,
// // // //                   balanceAfterMain: initialMain.toFixed(2),
// // // //                   balanceAfterBonus: initialBonus.toFixed(2),
// // // //                   balanceAfterTickets: 0,
// // // //                 },
// // // //                 transaction,
// // // //               );
// // // //             if (data.splits) {
// // // //               await paymentSplitRepository.createManyWithinTransaction(
// // // //                 creator.tenantId,
// // // //                 tx.id,
// // // //                 data.splits,
// // // //                 transaction,
// // // //               );
// // // //             }
// // // //           }

// // // //           return { customer, receiptNumber };
// // // //         },
// // // //       );

// // // //       const refreshedCard = await cardRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         existingCard.id,
// // // //       );
// // // //       return {
// // // //         customer: {
// // // //           id: result.customer.id,
// // // //           name: result.customer.name,
// // // //           phone: result.customer.phone,
// // // //         },
// // // //         card: this.toSummary(refreshedCard!),
// // // //         receiptNumber: result.receiptNumber,
// // // //       };
// // // //     }

// // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // //       creator.tenantId,
// // // //       data.rfidUid,
// // // //     );
// // // //     if (rfidTaken) {
// // // //       throw new ConflictError(
// // // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // // //       );
// // // //     }

// // // //     const result = await sequelize.transaction(
// // // //       async (transaction: Transaction) => {
// // // //         // NEW - same reservation, same fail-closed-only-when-configured
// // // //         // behavior, for the brand-new-card path.
// // // //         await this.reserveCardStockWithinTransaction(
// // // //           creator.tenantId,
// // // //           data.locationId,
// // // //           creator.userId,
// // // //           transaction,
// // // //         );

// // // //         const customer = await customerRepository.createForTenant(
// // // //           creator.tenantId,
// // // //           {
// // // //             locationId: data.locationId,
// // // //             name: data.name,
// // // //             phone: data.phone,
// // // //             email: data.email ?? null,
// // // //             dob: data.dob ?? null,
// // // //             createdBy: creator.userId,
// // // //             legacyGuid: null,
// // // //           } as any,
// // // //           { transaction },
// // // //         );

// // // //         // FIXED - same gap: brand-new card, brand-new customer, created
// // // //         // together in one call. status must be explicit here too.
// // // //         const card = await cardRepository.createForTenant(
// // // //           creator.tenantId,
// // // //           {
// // // //             customerId: customer.id,
// // // //             issuedLocationId: data.locationId,
// // // //             rfidUid: data.rfidUid,
// // // //             expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // //             mainBalance: initialMain.toFixed(2),
// // // //             bonusBalance: initialBonus.toFixed(2),
// // // //             status: "active",
// // // //             legacyGuid: null,
// // // //           } as any,
// // // //           { transaction },
// // // //         );

// // // //         let receiptNumber: string | null = null;
// // // //         if (hasInitialBalance) {
// // // //           receiptNumber =
// // // //             await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // // //               creator.tenantId,
// // // //               data.locationId,
// // // //               transaction,
// // // //             );

// // // //           const tx = await walletTransactionRepository.createWithinTransaction(
// // // //             creator.tenantId,
// // // //             {
// // // //               cardId: card.id,
// // // //               locationId: data.locationId,
// // // //               cashierId: creator.userId,
// // // //               type: "recharge",
// // // //               amountMain: initialMain.toFixed(2),
// // // //               amountBonus: initialBonus.toFixed(2),
// // // //               amountTickets: 0,
// // // //               discountPct: "0.00",
// // // //               finalAmount: initialMain.toFixed(2),
// // // //               paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // //               packageId: null,
// // // //               referenceId,
// // // //               receiptNumber,
// // // //               balanceAfterMain: initialMain.toFixed(2),
// // // //               balanceAfterBonus: initialBonus.toFixed(2),
// // // //               balanceAfterTickets: 0,
// // // //             },
// // // //             transaction,
// // // //           );
// // // //           if (data.splits) {
// // // //             await paymentSplitRepository.createManyWithinTransaction(
// // // //               creator.tenantId,
// // // //               tx.id,
// // // //               data.splits,
// // // //               transaction,
// // // //             );
// // // //           }
// // // //         }

// // // //         return { customer, card, receiptNumber };
// // // //       },
// // // //     );

// // // //     return {
// // // //       customer: {
// // // //         id: result.customer.id,
// // // //         name: result.customer.name,
// // // //         phone: result.customer.phone,
// // // //       },
// // // //       card: this.toSummary(result.card),
// // // //       receiptNumber: result.receiptNumber,
// // // //     };
// // // //   }

// // // //   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
// // // //     return sequelize.transaction(async (transaction) => {
// // // //       const card = await cardRepository.findByIdForUpdate(
// // // //         creator.tenantId,
// // // //         cardId,
// // // //         transaction,
// // // //       );
// // // //       if (!card) throw new NotFoundError("Card not found");
// // // //       if (!card.customerId)
// // // //         throw new BadRequestError("This card isn't linked to a customer");

// // // //       const mainBalance = parseFloat(card.mainBalance);
// // // //       const bonusBalance = parseFloat(card.bonusBalance);

// // // //       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
// // // //         throw new BadRequestError(
// // // //           `This card still has ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before resetting.`,
// // // //         );
// // // //       }

// // // //       await cardResetLogRepository.createForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           cardId: card.id,
// // // //           previousCustomerId: card.customerId,
// // // //           resetBy: creator.userId,
// // // //           reason: data.reason,
// // // //           remarks: data.remarks ?? null,
// // // //           mainBalanceAtReset: mainBalance.toFixed(2),
// // // //           bonusBalanceAtReset: bonusBalance.toFixed(2),
// // // //           ticketBalanceAtReset: card.ticketBalance,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       await customerRepository.updateForTenant(
// // // //         creator.tenantId,
// // // //         card.customerId,
// // // //         { deletedAt: new Date() } as any,
// // // //         { transaction },
// // // //       );

// // // //       await card.update(
// // // //         {
// // // //           customerId: null,
// // // //           mainBalance: "0.00",
// // // //           bonusBalance: "0.00",
// // // //           ticketBalance: 0,
// // // //           timePlayBalance: "0.00",
// // // //           status: "unassigned",
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// // // //     });
// // // //   }

// // // //   async reverseLastTransaction(
// // // //     creator: CreatorContext,
// // // //     transactionId: string,
// // // //     data: ReverseTransactionDTO,
// // // //   ) {
// // // //     return sequelize.transaction(async (transaction) => {
// // // //       const txn = await walletTransactionRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         transactionId,
// // // //         { transaction },
// // // //       );
// // // //       if (!txn) throw new NotFoundError("Transaction not found");
// // // //       if (txn.isReversed) {
// // // //         throw new BadRequestError("This transaction has already been reversed");
// // // //       }
// // // //       if (txn.type === "reversal") {
// // // //         throw new BadRequestError("A reversal entry can't itself be reversed");
// // // //       }

// // // //       const card = await cardRepository.findByIdForUpdate(
// // // //         creator.tenantId,
// // // //         txn.cardId,
// // // //         transaction,
// // // //       );
// // // //       if (!card) throw new NotFoundError("Card not found");

// // // //       const latest = await walletTransactionRepository.findLatestForCard(
// // // //         creator.tenantId,
// // // //         txn.cardId,
// // // //       );
// // // //       if (!latest || latest.id !== txn.id) {
// // // //         throw new BadRequestError(
// // // //           "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
// // // //         );
// // // //       }

// // // //       const sign = CardService.CREDIT_TYPES.has(txn.type) ? -1 : 1;
// // // //       const deltaMain = sign * parseFloat(txn.amountMain);
// // // //       const deltaBonus = sign * parseFloat(txn.amountBonus);
// // // //       const deltaTickets = sign * (txn.amountTickets ?? 0);

// // // //       const newMainBalance = (parseFloat(card.mainBalance) + deltaMain).toFixed(
// // // //         2,
// // // //       );
// // // //       const newBonusBalance = (
// // // //         parseFloat(card.bonusBalance) + deltaBonus
// // // //       ).toFixed(2);
// // // //       const newTicketBalance = card.ticketBalance + deltaTickets;

// // // //       if (
// // // //         Number(newMainBalance) < 0 ||
// // // //         Number(newBonusBalance) < 0 ||
// // // //         newTicketBalance < 0
// // // //       ) {
// // // //         throw new BadRequestError(
// // // //           "Reversing this would push the card below zero - some of that balance has already been spent.",
// // // //         );
// // // //       }

// // // //       await card.update(
// // // //         {
// // // //           mainBalance: newMainBalance,
// // // //           bonusBalance: newBonusBalance,
// // // //           ticketBalance: newTicketBalance,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       await walletTransactionRepository.updateForTenant(
// // // //         creator.tenantId,
// // // //         txn.id,
// // // //         {
// // // //           isReversed: true,
// // // //           reversedAt: new Date(),
// // // //           reversedBy: creator.userId,
// // // //           reversalReason: data.reason,
// // // //           reversalRemarks: data.remarks ?? null,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       await walletTransactionRepository.createWithinTransaction(
// // // //         creator.tenantId,
// // // //         {
// // // //           cardId: txn.cardId,
// // // //           locationId: txn.locationId,
// // // //           cashierId: creator.userId,
// // // //           type: "reversal",
// // // //           amountMain: deltaMain.toFixed(2),
// // // //           amountBonus: deltaBonus.toFixed(2),
// // // //           amountTickets: deltaTickets,
// // // //           discountPct: "0.00",
// // // //           finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
// // // //           paymentMode: null,
// // // //           packageId: txn.packageId ?? null,
// // // //           referenceId: `reversal-${txn.id}`,
// // // //           balanceAfterMain: newMainBalance,
// // // //           balanceAfterBonus: newBonusBalance,
// // // //           balanceAfterTickets: newTicketBalance,
// // // //         },
// // // //         transaction,
// // // //       );

// // // //       return {
// // // //         transactionId: txn.id,
// // // //         reversed: true,
// // // //         newMainBalance,
// // // //         newBonusBalance,
// // // //         newTicketBalance,
// // // //       };
// // // //     });
// // // //   }

// // // //   async addTickets(
// // // //     creator: CreatorContext,
// // // //     cardId: string,
// // // //     data: AddTicketsDTO,
// // // //   ) {
// // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // //     const referenceId = data.referenceId ?? uuidv4();
// // // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // // //       creator.tenantId,
// // // //       referenceId,
// // // //     );
// // // //     if (alreadyProcessed) {
// // // //       throw new ConflictError(
// // // //         `Transaction "${referenceId}" was already processed - not applying it twice`,
// // // //       );
// // // //     }

// // // //     const result = await sequelize.transaction(async (transaction) => {
// // // //       const card = await cardRepository.findByIdForUpdate(
// // // //         creator.tenantId,
// // // //         cardId,
// // // //         transaction,
// // // //       );
// // // //       if (!card) throw new NotFoundError("Card not found");
// // // //       if (card.status !== "active") {
// // // //         throw new BadRequestError(`Card is ${card.status}, cannot add tickets`);
// // // //       }
// // // //       if (!card.customerId) {
// // // //         throw new BadRequestError("This card isn't linked to a customer");
// // // //       }

// // // //       const newTicketBalance = card.ticketBalance + data.amountTickets;

// // // //       await cardRepository.updateForTenant(
// // // //         creator.tenantId,
// // // //         cardId,
// // // //         { ticketBalance: newTicketBalance, lastPunchAt: new Date() } as any,
// // // //         { transaction },
// // // //       );

// // // //       const receiptNumber =
// // // //         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // // //           creator.tenantId,
// // // //           data.locationId,
// // // //           transaction,
// // // //         );

// // // //       const tx = await walletTransactionRepository.createWithinTransaction(
// // // //         creator.tenantId,
// // // //         {
// // // //           cardId,
// // // //           locationId: data.locationId,
// // // //           cashierId: creator.userId,
// // // //           type: "ticket_credit",
// // // //           amountMain: "0.00",
// // // //           amountBonus: "0.00",
// // // //           amountTickets: data.amountTickets,
// // // //           discountPct: "0.00",
// // // //           finalAmount: "0.00",
// // // //           paymentMode: null,
// // // //           packageId: null,
// // // //           referenceId,
// // // //           receiptNumber,
// // // //           balanceAfterMain: card.mainBalance,
// // // //           balanceAfterBonus: card.bonusBalance,
// // // //           balanceAfterTickets: newTicketBalance,
// // // //         },
// // // //         transaction,
// // // //       );

// // // //       return { card, tx, newTicketBalance, receiptNumber };
// // // //     });

// // // //     return {
// // // //       transactionId: result.tx.id,
// // // //       cardId: result.card.id,
// // // //       rfidUid: result.card.rfidUid,
// // // //       ticketsAdded: data.amountTickets,
// // // //       newTicketBalance: result.newTicketBalance,
// // // //       receiptNumber: result.receiptNumber,
// // // //     };
// // // //   }

// // // //   private async assertLocationAllowed(
// // // //     creator: CreatorContext,
// // // //     locationId: string,
// // // //   ) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(locationId)
// // // //     ) {
// // // //       throw new ForbiddenError("You can only issue cards at your own branch");
// // // //     }
// // // //   }

// // // //   private defaultExpireDate(): string {
// // // //     const date = new Date();
// // // //     date.setFullYear(date.getFullYear() + 1);
// // // //     return date.toISOString().slice(0, 10);
// // // //   }

// // // //   private toSummary(card: Card) {
// // // //     return {
// // // //       id: card.id,
// // // //       customerId: card.customerId,
// // // //       rfidUid: card.rfidUid,
// // // //       mainBalance: card.mainBalance,
// // // //       bonusBalance: card.bonusBalance,
// // // //       ticketBalance: card.ticketBalance,
// // // //       status: card.status,
// // // //       expireDate: card.expireDate,
// // // //       lastPunchAt: card.lastPunchAt,
// // // //     };
// // // //   }

// // // //   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
// // // //     const [customer, location] = await Promise.all([
// // // //       card.customerId
// // // //         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
// // // //         : Promise.resolve(null),
// // // //       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
// // // //     ]);

// // // //     return {
// // // //       ...this.toSummary(card),
// // // //       customerName: customer?.name ?? null,
// // // //       customerPhone: customer?.phone ?? null,
// // // //       // NEW - without this, a tapped card's VIP status is invisible to
// // // //       // the till entirely: CashierPOS's normaliseCustomer() reads
// // // //       // straight off this response, and getCardByRfid is exactly what
// // // //       // fires on every physical tap.
// // // //       isVip: customer?.isVip ?? false,
// // // //       locationId: card.issuedLocationId,
// // // //       locationName: location?.name ?? null,
// // // //     };
// // // //   }
// // // //   async getCardStockStatus(creator: CreatorContext, locationId: string) {
// // // //     const item = await InventoryItem.findOne({
// // // //       where: { tenantId: creator.tenantId, locationId, isCardStock: true },
// // // //     });
// // // //     if (!item) {
// // // //       return {
// // // //         configured: false,
// // // //         remaining: null,
// // // //         itemName: null,
// // // //         lowStock: false,
// // // //         outOfStock: false,
// // // //       };
// // // //     }
// // // //     return {
// // // //       configured: true,
// // // //       remaining: item.stockQty,
// // // //       itemName: item.name,
// // // //       // FIXED - was `item.stockQty > 0 && ...`, which meant the flag
// // // //       // went back to FALSE the moment stock actually hit zero - the
// // // //       // one moment it mattered most. This now fires for the whole
// // // //       // range from "getting low" through "completely out", matching
// // // //       // how prizes' low-stock check already works (no >0 exclusion).
// // // //       lowStock: item.stockQty <= item.reorderLevel,
// // // //       outOfStock: item.stockQty <= 0,
// // // //     };
// // // //   }
// // // // }

// // // // export default new CardService();

// // // // export default new CardService();

// // // import { Transaction } from "sequelize";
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
// // // import { ResetCardDTO, ReverseTransactionDTO } from "../dto/cardReset.dto";
// // // import { AddTicketsDTO } from "../dto/ticket.dto";
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Card from "../db/models/card";
// // // import InventoryItem from "../db/models/inventoryItem";
// // // import InventoryMovement from "../db/models/inventoryMovement";
// // // import Customer from "../db/models/customer";
// // // import Location from "../db/models/location";
// // // import CardResetLog from "../db/models/cardResetingLog";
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

// // //   // FIXED - status now explicit. A customerId is attached in this exact
// // //   // same call, so this card must never fall back to whatever the "status"
// // //   // column's implicit DB default is (which, per your schema, appears to
// // //   // be "unassigned" - correct for a card sitting un-issued in a drawer,
// // //   // but wrong here since it's being handed to a real customer right now).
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

// // //     const card = await cardRepository.createForTenant(creator.tenantId, {
// // //       customerId: data.customerId,
// // //       issuedLocationId: data.locationId,
// // //       rfidUid: data.rfidUid,
// // //       expireDate: data.expireDate ?? this.defaultExpireDate(),
// // //       mainBalance: String(data.initialMainAmount ?? 0),
// // //       bonusBalance: String(data.initialBonusAmount ?? 0),
// // //       status: "active",
// // //       assignedAt: new Date(),
// // //       legacyGuid: null,
// // //     } as any);

// // //     return this.toSummary(card);
// // //   }

// // //   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
// // //     await this.assertLocationAllowed(creator, data.locationId);

// // //     const rfidTaken = await cardRepository.isRfidTaken(
// // //       creator.tenantId,
// // //       data.newRfidUid,
// // //     );
// // //     if (rfidTaken) {
// // //       throw new ConflictError(
// // //         `RFID "${data.newRfidUid}" is already registered to a card`,
// // //       );
// // //     }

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
// // //       // FIXED - was never read or carried anywhere. A paid time-play
// // //       // package's value would silently vanish on reissue: not moved
// // //       // to the new card, not even zeroed with a record of it on the
// // //       // old one - just orphaned.
// // //       const carryOverTimePlay = oldCard.timePlayBalance;

// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         oldCard.id,
// // //         {
// // //           status: "lost",
// // //           mainBalance: "0.00",
// // //           bonusBalance: "0.00",
// // //           ticketBalance: 0,
// // //           timePlayBalance: "0.00", // FIXED - now actually zeroed, matching every other balance field
// // //           // FIXED - the old card no longer has any "current"
// // //           // assignment once it's replaced. This, combined with
// // //           // toProfileSummary now explicitly filtering for
// // //           // status==="active" instead of blindly taking Cards[0], is
// // //           // what stops the app from ever showing this dead card to
// // //           // the customer.
// // //           assignedAt: null,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       const newCard = await cardRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           customerId: oldCard.customerId,
// // //           issuedLocationId: data.locationId,
// // //           rfidUid: data.newRfidUid,
// // //           mainBalance: carryOverMain,
// // //           bonusBalance: carryOverBonus,
// // //           ticketBalance: carryOverTickets,
// // //           timePlayBalance: carryOverTimePlay, // FIXED - now actually carried over
// // //           expireDate: oldCard.expireDate,
// // //           status: "active",
// // //           assignedAt: new Date(),
// // //           // NEW - this is the actual link that makes transaction
// // //           // history continuous across a reissue. getTransactionHistory
// // //           // and the customer app's equivalent both follow this chain.
// // //           previousCardId: oldCard.id,
// // //           legacyGuid: null,
// // //         } as any,
// // //         { transaction },
// // //       );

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
// // //           // NEW - every recharge resets validity to one year from
// // //           // TODAY, using the exact same defaultExpireDate() helper
// // //           // already used at card creation - not a new formula, the
// // //           // same one. This was never wired into recharge() before;
// // //           // confirmed by grep before touching anything, so this is a
// // //           // real gap being closed, not a guess.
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

// // //       // NEW - VIP is re-evaluated fresh on THIS transaction's main
// // //       // amount, not accumulated lifetime spend. A ₹10,000+ recharge
// // //       // grants VIP immediately; the next recharge under threshold
// // //       // drops it right back to normal, on purpose - this is a "how
// // //       // big was your last top-up" tier, not a loyalty ladder. Uses
// // //       // amountMain (what was actually paid), not finalAmount, so a
// // //       // discount doesn't accidentally push someone below the bar.
// // //       // Runs inside the same transaction as the balance update, so a
// // //       // VIP flip can never happen without the recharge that caused it
// // //       // actually landing (or vice versa).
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

// // //   // REBUILT - was querying only the single given cardId, so a
// // //   // customer's history appeared to "start over" every time their
// // //   // card was reissued. This now walks the previousCardId chain
// // //   // backwards (new card -> the card it replaced -> the one before
// // //   // that, if reissued more than once), gathering transactions from
// // //   // every card in the lineage. Each card in the chain still respects
// // //   // its OWN assignedAt boundary - this is what keeps the two
// // //   // protections working together correctly: reissue chains stay
// // //   // continuous (same customer, same lineage), while a card that was
// // //   // reset and handed to a DIFFERENT customer at some point still
// // //   // can't leak that stranger's history into this chain, since that
// // //   // reset moment cleared assignedAt to null and a later reassignment
// // //   // set it fresh - the boundary a reused card's OWN history query
// // //   // already respects.
// // //   async getTransactionHistory(tenantId: string, cardId: string) {
// // //     const chain: { cardId: string; assignedAt: Date | null }[] = [];
// // //     let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// // //     if (!current) {
// // //       throw new NotFoundError("Card not found");
// // //     }

// // //     // Walk backwards through the reissue chain. Capped at 20 hops as
// // //     // a sane safety limit - no realistic reissue history should ever
// // //     // be anywhere near that deep, this just guards against an
// // //     // accidental circular reference looping forever.
// // //     let hops = 0;
// // //     while (current && hops < 20) {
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

// // //     const results = await Promise.all(
// // //       txs.map(async (t) => {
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

// // //     // NEW - each card's transactions came back individually ordered,
// // //     // but flattening multiple cards' arrays together loses that -
// // //     // without this, results from a reissue chain could show newer
// // //     // and older transactions interleaved out of order.
// // //     results.sort(
// // //       (a: any, b: any) =>
// // //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// // //     );

// // //     return results;
// // //   }

// // //   // NEW - runs first inside registerCustomerWithCard's transaction.
// // //   // Fails CLOSED when card-stock tracking is configured and the branch
// // //   // is genuinely out: throws, which rolls back the whole transaction,
// // //   // so no customer or card row is ever created. Fails OPEN when no
// // //   // item is flagged isCardStock for this location at all - a tenant
// // //   // that hasn't set up tracking yet is completely unaffected.
// // //   // Row-locked (LOCK.UPDATE) so two cashiers registering at the same
// // //   // moment with exactly one card left can't both pass the check.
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

// // //   // NEW - the single source of truth for VIP status. Reads the
// // //   // location's configurable vipThreshold (store manager / super admin
// // //   // editable via PATCH /locations/:id/vip-threshold) and flips
// // //   // customer.isVip based purely on whether THIS transaction's amount
// // //   // clears it - not a lifetime total. A ₹10,000 recharge grants VIP
// // //   // immediately; the next recharge under threshold drops it right back
// // //   // to normal. Idempotent: skips the write entirely if status wouldn't
// // //   // change. Called from recharge() and packageService.assignPackage()
// // //   // inside the same transaction as the balance update, so a VIP flip
// // //   // can never happen without the transaction that caused it actually
// // //   // landing, or vice versa.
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
// // //           // NEW - checked and reserved FIRST, before any customer/card
// // //           // rows are written. Throws (rolling back the whole transaction)
// // //           // if card-stock tracking is configured for this location and
// // //           // it's genuinely at zero.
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
// // //         // NEW - same reservation, same fail-closed-only-when-configured
// // //         // behavior, for the brand-new-card path.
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

// // //         // FIXED - same gap: brand-new card, brand-new customer, created
// // //         // together in one call. status must be explicit here too.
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
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// // //     });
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
// // //       // NEW - without this, a tapped card's VIP status is invisible to
// // //       // the till entirely: CashierPOS's normaliseCustomer() reads
// // //       // straight off this response, and getCardByRfid is exactly what
// // //       // fires on every physical tap.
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
// // //       // FIXED - was `item.stockQty > 0 && ...`, which meant the flag
// // //       // went back to FALSE the moment stock actually hit zero - the
// // //       // one moment it mattered most. This now fires for the whole
// // //       // range from "getting low" through "completely out", matching
// // //       // how prizes' low-stock check already works (no >0 exclusion).
// // //       lowStock: item.stockQty <= item.reorderLevel,
// // //       outOfStock: item.stockQty <= 0,
// // //     };
// // //   }

// // //   // NEW - the actual visibility layer for card resets. Location_admin
// // //   // sees only resets for cards issued at their own branch(es)
// // //   // (CardResetLog has no locationId column of its own, so scoping is
// // //   // done by joining through Card.issuedLocationId instead);
// // //   // tenant_super_admin sees everything tenant-wide. Deliberately
// // //   // still shows the previous customer's name/phone even though that
// // //   // Customer row is soft-deleted by resetCard - a soft delete hides
// // //   // them from customer-facing lookups and login, it should NOT erase
// // //   // them from a staff audit trail, which is the whole point of
// // //   // keeping this log at all.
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
// // // }

// // // export default new CardService();

// // // export default new CardService();

// // import { Transaction } from "sequelize";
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
// // import { ResetCardDTO, ReverseTransactionDTO } from "../dto/cardReset.dto";
// // import { AddTicketsDTO } from "../dto/ticket.dto";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Card from "../db/models/card";
// // import InventoryItem from "../db/models/inventoryItem";
// // import InventoryMovement from "../db/models/inventoryMovement";
// // import Customer from "../db/models/customer";
// // import Location from "../db/models/location";
// // import CardResetLog from "../db/models/cardResetingLog";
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

// //   // FIXED - status now explicit. A customerId is attached in this exact
// //   // same call, so this card must never fall back to whatever the "status"
// //   // column's implicit DB default is (which, per your schema, appears to
// //   // be "unassigned" - correct for a card sitting un-issued in a drawer,
// //   // but wrong here since it's being handed to a real customer right now).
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

// //     const card = await cardRepository.createForTenant(creator.tenantId, {
// //       customerId: data.customerId,
// //       issuedLocationId: data.locationId,
// //       rfidUid: data.rfidUid,
// //       expireDate: data.expireDate ?? this.defaultExpireDate(),
// //       mainBalance: String(data.initialMainAmount ?? 0),
// //       bonusBalance: String(data.initialBonusAmount ?? 0),
// //       status: "active",
// //       assignedAt: new Date(),
// //       legacyGuid: null,
// //     } as any);

// //     return this.toSummary(card);
// //   }

// //   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
// //     await this.assertLocationAllowed(creator, data.locationId);

// //     const rfidTaken = await cardRepository.isRfidTaken(
// //       creator.tenantId,
// //       data.newRfidUid,
// //     );
// //     if (rfidTaken) {
// //       throw new ConflictError(
// //         `RFID "${data.newRfidUid}" is already registered to a card`,
// //       );
// //     }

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
// //       // FIXED - was never read or carried anywhere. A paid time-play
// //       // package's value would silently vanish on reissue: not moved
// //       // to the new card, not even zeroed with a record of it on the
// //       // old one - just orphaned.
// //       const carryOverTimePlay = oldCard.timePlayBalance;

// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         oldCard.id,
// //         {
// //           status: "lost",
// //           mainBalance: "0.00",
// //           bonusBalance: "0.00",
// //           ticketBalance: 0,
// //           timePlayBalance: "0.00", // FIXED - now actually zeroed, matching every other balance field
// //           // FIXED - the old card no longer has any "current"
// //           // assignment once it's replaced. This, combined with
// //           // toProfileSummary now explicitly filtering for
// //           // status==="active" instead of blindly taking Cards[0], is
// //           // what stops the app from ever showing this dead card to
// //           // the customer.
// //           assignedAt: null,
// //         } as any,
// //         { transaction },
// //       );

// //       const newCard = await cardRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           customerId: oldCard.customerId,
// //           issuedLocationId: data.locationId,
// //           rfidUid: data.newRfidUid,
// //           mainBalance: carryOverMain,
// //           bonusBalance: carryOverBonus,
// //           ticketBalance: carryOverTickets,
// //           timePlayBalance: carryOverTimePlay, // FIXED - now actually carried over
// //           expireDate: oldCard.expireDate,
// //           status: "active",
// //           assignedAt: new Date(),
// //           // NEW - this is the actual link that makes transaction
// //           // history continuous across a reissue. getTransactionHistory
// //           // and the customer app's equivalent both follow this chain.
// //           previousCardId: oldCard.id,
// //           legacyGuid: null,
// //         } as any,
// //         { transaction },
// //       );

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
// //           // NEW - every recharge resets validity to one year from
// //           // TODAY, using the exact same defaultExpireDate() helper
// //           // already used at card creation - not a new formula, the
// //           // same one. This was never wired into recharge() before;
// //           // confirmed by grep before touching anything, so this is a
// //           // real gap being closed, not a guess.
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

// //       // NEW - VIP is re-evaluated fresh on THIS transaction's main
// //       // amount, not accumulated lifetime spend. A ₹10,000+ recharge
// //       // grants VIP immediately; the next recharge under threshold
// //       // drops it right back to normal, on purpose - this is a "how
// //       // big was your last top-up" tier, not a loyalty ladder. Uses
// //       // amountMain (what was actually paid), not finalAmount, so a
// //       // discount doesn't accidentally push someone below the bar.
// //       // Runs inside the same transaction as the balance update, so a
// //       // VIP flip can never happen without the recharge that caused it
// //       // actually landing (or vice versa).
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

// //   // REBUILT - was querying only the single given cardId, so a
// //   // customer's history appeared to "start over" every time their
// //   // card was reissued. This now walks the previousCardId chain
// //   // backwards (new card -> the card it replaced -> the one before
// //   // that, if reissued more than once), gathering transactions from
// //   // every card in the lineage. Each card in the chain still respects
// //   // its OWN assignedAt boundary - this is what keeps the two
// //   // protections working together correctly: reissue chains stay
// //   // continuous (same customer, same lineage), while a card that was
// //   // reset and handed to a DIFFERENT customer at some point still
// //   // can't leak that stranger's history into this chain, since that
// //   // reset moment cleared assignedAt to null and a later reassignment
// //   // set it fresh - the boundary a reused card's OWN history query
// //   // already respects.
// //   async getTransactionHistory(tenantId: string, cardId: string) {
// //     const chain: { cardId: string; assignedAt: Date | null }[] = [];
// //     let current = await cardRepository.findByIdForTenant(tenantId, cardId);
// //     if (!current) {
// //       throw new NotFoundError("Card not found");
// //     }

// //     // Walk backwards through the reissue chain. Capped at 20 hops as
// //     // a sane safety limit - no realistic reissue history should ever
// //     // be anywhere near that deep, this just guards against an
// //     // accidental circular reference looping forever.
// //     let hops = 0;
// //     while (current && hops < 20) {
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

// //     const results = await Promise.all(
// //       txs.map(async (t) => {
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

// //     // NEW - each card's transactions came back individually ordered,
// //     // but flattening multiple cards' arrays together loses that -
// //     // without this, results from a reissue chain could show newer
// //     // and older transactions interleaved out of order.
// //     results.sort(
// //       (a: any, b: any) =>
// //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //     );

// //     return results;
// //   }

// //   // NEW - runs first inside registerCustomerWithCard's transaction.
// //   // Fails CLOSED when card-stock tracking is configured and the branch
// //   // is genuinely out: throws, which rolls back the whole transaction,
// //   // so no customer or card row is ever created. Fails OPEN when no
// //   // item is flagged isCardStock for this location at all - a tenant
// //   // that hasn't set up tracking yet is completely unaffected.
// //   // Row-locked (LOCK.UPDATE) so two cashiers registering at the same
// //   // moment with exactly one card left can't both pass the check.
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

// //   // NEW - the single source of truth for VIP status. Reads the
// //   // location's configurable vipThreshold (store manager / super admin
// //   // editable via PATCH /locations/:id/vip-threshold) and flips
// //   // customer.isVip based purely on whether THIS transaction's amount
// //   // clears it - not a lifetime total. A ₹10,000 recharge grants VIP
// //   // immediately; the next recharge under threshold drops it right back
// //   // to normal. Idempotent: skips the write entirely if status wouldn't
// //   // change. Called from recharge() and packageService.assignPackage()
// //   // inside the same transaction as the balance update, so a VIP flip
// //   // can never happen without the transaction that caused it actually
// //   // landing, or vice versa.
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
// //           // NEW - checked and reserved FIRST, before any customer/card
// //           // rows are written. Throws (rolling back the whole transaction)
// //           // if card-stock tracking is configured for this location and
// //           // it's genuinely at zero.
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
// //         // NEW - same reservation, same fail-closed-only-when-configured
// //         // behavior, for the brand-new-card path.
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

// //         // FIXED - same gap: brand-new card, brand-new customer, created
// //         // together in one call. status must be explicit here too.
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
// //         } as any,
// //         { transaction },
// //       );

// //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// //     });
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
// //       // FIXED - was never included, despite being a real value that
// //       // reset/reissue both act on. Without this, any frontend check
// //       // against it would always see undefined regardless of the
// //       // card's actual time-play balance.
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
// //       // NEW - without this, a tapped card's VIP status is invisible to
// //       // the till entirely: CashierPOS's normaliseCustomer() reads
// //       // straight off this response, and getCardByRfid is exactly what
// //       // fires on every physical tap.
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
// //       // FIXED - was `item.stockQty > 0 && ...`, which meant the flag
// //       // went back to FALSE the moment stock actually hit zero - the
// //       // one moment it mattered most. This now fires for the whole
// //       // range from "getting low" through "completely out", matching
// //       // how prizes' low-stock check already works (no >0 exclusion).
// //       lowStock: item.stockQty <= item.reorderLevel,
// //       outOfStock: item.stockQty <= 0,
// //     };
// //   }

// //   // NEW - the actual visibility layer for card resets. Location_admin
// //   // sees only resets for cards issued at their own branch(es)
// //   // (CardResetLog has no locationId column of its own, so scoping is
// //   // done by joining through Card.issuedLocationId instead);
// //   // tenant_super_admin sees everything tenant-wide. Deliberately
// //   // still shows the previous customer's name/phone even though that
// //   // Customer row is soft-deleted by resetCard - a soft delete hides
// //   // them from customer-facing lookups and login, it should NOT erase
// //   // them from a staff audit trail, which is the whole point of
// //   // keeping this log at all.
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
// // }

// // export default new CardService();

// // export default new CardService();

// import { Transaction } from "sequelize";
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
// import { ResetCardDTO, ReverseTransactionDTO } from "../dto/cardReset.dto";
// import { AddTicketsDTO } from "../dto/ticket.dto";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Card from "../db/models/card";
// import InventoryItem from "../db/models/inventoryItem";
// import InventoryMovement from "../db/models/inventoryMovement";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import CardResetLog from "../db/models/cardResetingLog";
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

//   // FIXED - status now explicit. A customerId is attached in this exact
//   // same call, so this card must never fall back to whatever the "status"
//   // column's implicit DB default is (which, per your schema, appears to
//   // be "unassigned" - correct for a card sitting un-issued in a drawer,
//   // but wrong here since it's being handed to a real customer right now).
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

//     const card = await cardRepository.createForTenant(creator.tenantId, {
//       customerId: data.customerId,
//       issuedLocationId: data.locationId,
//       rfidUid: data.rfidUid,
//       expireDate: data.expireDate ?? this.defaultExpireDate(),
//       mainBalance: String(data.initialMainAmount ?? 0),
//       bonusBalance: String(data.initialBonusAmount ?? 0),
//       status: "active",
//       assignedAt: new Date(),
//       legacyGuid: null,
//     } as any);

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
//       // FIXED - was never read or carried anywhere. A paid time-play
//       // package's value would silently vanish on reissue: not moved
//       // to the new card, not even zeroed with a record of it on the
//       // old one - just orphaned.
//       const carryOverTimePlay = oldCard.timePlayBalance;

//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         oldCard.id,
//         {
//           status: "lost",
//           mainBalance: "0.00",
//           bonusBalance: "0.00",
//           ticketBalance: 0,
//           timePlayBalance: "0.00", // FIXED - now actually zeroed, matching every other balance field
//           // FIXED - the old card no longer has any "current"
//           // assignment once it's replaced. This, combined with
//           // toProfileSummary now explicitly filtering for
//           // status==="active" instead of blindly taking Cards[0], is
//           // what stops the app from ever showing this dead card to
//           // the customer.
//           assignedAt: null,
//         } as any,
//         { transaction },
//       );

//       // FIXED - was an upfront isRfidTaken() check that blocked ANY
//       // existing row regardless of status, including a card that's
//       // sitting unassigned after a reset. That's a real physical
//       // card ready to be reused, not a conflict. This now looks up
//       // what's actually at this RFID and branches three ways.
//       // HONEST GAP: findByRfidForTenant isn't confirmed to support a
//       // row lock, so two reissues targeting the exact same unassigned
//       // RFID at the exact same instant could theoretically race. This
//       // is the same class of protection findByIdForUpdate already
//       // gives cardId lookups elsewhere in this file - worth adding a
//       // locked variant here too if that scenario ever becomes a real
//       // concern, not just a theoretical one.
//       const existingAtRfid = await cardRepository.findByRfidForTenant(
//         creator.tenantId,
//         data.newRfidUid,
//       );

//       let newCard: Card;

//       if (existingAtRfid && existingAtRfid.status !== "unassigned") {
//         // Genuinely in use by something else right now - the only
//         // case that should actually be rejected.
//         throw new ConflictError(
//           `RFID "${data.newRfidUid}" is already registered to a card`,
//         );
//       } else if (existingAtRfid) {
//         // Reusing a previously-reset card - update the existing row
//         // rather than creating a new one, same pattern
//         // registerCustomerWithCard already uses for this exact case.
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
//         // Genuinely brand new RFID, never seen before - original path.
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
//           // NEW - every recharge resets validity to one year from
//           // TODAY, using the exact same defaultExpireDate() helper
//           // already used at card creation - not a new formula, the
//           // same one. This was never wired into recharge() before;
//           // confirmed by grep before touching anything, so this is a
//           // real gap being closed, not a guess.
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

//       // NEW - VIP is re-evaluated fresh on THIS transaction's main
//       // amount, not accumulated lifetime spend. A ₹10,000+ recharge
//       // grants VIP immediately; the next recharge under threshold
//       // drops it right back to normal, on purpose - this is a "how
//       // big was your last top-up" tier, not a loyalty ladder. Uses
//       // amountMain (what was actually paid), not finalAmount, so a
//       // discount doesn't accidentally push someone below the bar.
//       // Runs inside the same transaction as the balance update, so a
//       // VIP flip can never happen without the recharge that caused it
//       // actually landing (or vice versa).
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

//   // REBUILT - was querying only the single given cardId, so a
//   // customer's history appeared to "start over" every time their
//   // card was reissued. This now walks the previousCardId chain
//   // backwards (new card -> the card it replaced -> the one before
//   // that, if reissued more than once), gathering transactions from
//   // every card in the lineage. Each card in the chain still respects
//   // its OWN assignedAt boundary - this is what keeps the two
//   // protections working together correctly: reissue chains stay
//   // continuous (same customer, same lineage), while a card that was
//   // reset and handed to a DIFFERENT customer at some point still
//   // can't leak that stranger's history into this chain, since that
//   // reset moment cleared assignedAt to null and a later reassignment
//   // set it fresh - the boundary a reused card's OWN history query
//   // already respects.
//   async getTransactionHistory(tenantId: string, cardId: string) {
//     const chain: { cardId: string; assignedAt: Date | null }[] = [];
//     let current = await cardRepository.findByIdForTenant(tenantId, cardId);
//     if (!current) {
//       throw new NotFoundError("Card not found");
//     }

//     // Walk backwards through the reissue chain. Capped at 20 hops as
//     // a sane safety limit - no realistic reissue history should ever
//     // be anywhere near that deep, this just guards against an
//     // accidental circular reference looping forever.
//     let hops = 0;
//     while (current && hops < 20) {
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

//     const results = await Promise.all(
//       txs.map(async (t) => {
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

//     // NEW - each card's transactions came back individually ordered,
//     // but flattening multiple cards' arrays together loses that -
//     // without this, results from a reissue chain could show newer
//     // and older transactions interleaved out of order.
//     results.sort(
//       (a: any, b: any) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );

//     return results;
//   }

//   // NEW - runs first inside registerCustomerWithCard's transaction.
//   // Fails CLOSED when card-stock tracking is configured and the branch
//   // is genuinely out: throws, which rolls back the whole transaction,
//   // so no customer or card row is ever created. Fails OPEN when no
//   // item is flagged isCardStock for this location at all - a tenant
//   // that hasn't set up tracking yet is completely unaffected.
//   // Row-locked (LOCK.UPDATE) so two cashiers registering at the same
//   // moment with exactly one card left can't both pass the check.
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

//   // NEW - the single source of truth for VIP status. Reads the
//   // location's configurable vipThreshold (store manager / super admin
//   // editable via PATCH /locations/:id/vip-threshold) and flips
//   // customer.isVip based purely on whether THIS transaction's amount
//   // clears it - not a lifetime total. A ₹10,000 recharge grants VIP
//   // immediately; the next recharge under threshold drops it right back
//   // to normal. Idempotent: skips the write entirely if status wouldn't
//   // change. Called from recharge() and packageService.assignPackage()
//   // inside the same transaction as the balance update, so a VIP flip
//   // can never happen without the transaction that caused it actually
//   // landing, or vice versa.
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
//           // NEW - checked and reserved FIRST, before any customer/card
//           // rows are written. Throws (rolling back the whole transaction)
//           // if card-stock tracking is configured for this location and
//           // it's genuinely at zero.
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
//         // NEW - same reservation, same fail-closed-only-when-configured
//         // behavior, for the brand-new-card path.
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

//         // FIXED - same gap: brand-new card, brand-new customer, created
//         // together in one call. status must be explicit here too.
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
//         } as any,
//         { transaction },
//       );

//       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
//     });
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
//       // FIXED - was never included, despite being a real value that
//       // reset/reissue both act on. Without this, any frontend check
//       // against it would always see undefined regardless of the
//       // card's actual time-play balance.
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
//       // NEW - without this, a tapped card's VIP status is invisible to
//       // the till entirely: CashierPOS's normaliseCustomer() reads
//       // straight off this response, and getCardByRfid is exactly what
//       // fires on every physical tap.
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
//       // FIXED - was `item.stockQty > 0 && ...`, which meant the flag
//       // went back to FALSE the moment stock actually hit zero - the
//       // one moment it mattered most. This now fires for the whole
//       // range from "getting low" through "completely out", matching
//       // how prizes' low-stock check already works (no >0 exclusion).
//       lowStock: item.stockQty <= item.reorderLevel,
//       outOfStock: item.stockQty <= 0,
//     };
//   }

//   // NEW - the actual visibility layer for card resets. Location_admin
//   // sees only resets for cards issued at their own branch(es)
//   // (CardResetLog has no locationId column of its own, so scoping is
//   // done by joining through Card.issuedLocationId instead);
//   // tenant_super_admin sees everything tenant-wide. Deliberately
//   // still shows the previous customer's name/phone even though that
//   // Customer row is soft-deleted by resetCard - a soft delete hides
//   // them from customer-facing lookups and login, it should NOT erase
//   // them from a staff audit trail, which is the whole point of
//   // keeping this log at all.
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
import locationReceiptSettingsService from "./locationReceiptSettings.service";
import Tenant from "../db/models/tenant";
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
} from "../dto/cardReset.dto";
import { AddTicketsDTO } from "../dto/ticket.dto";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Card from "../db/models/card";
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

  // FIXED - status now explicit. A customerId is attached in this exact
  // same call, so this card must never fall back to whatever the "status"
  // column's implicit DB default is (which, per your schema, appears to
  // be "unassigned" - correct for a card sitting un-issued in a drawer,
  // but wrong here since it's being handed to a real customer right now).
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

    const card = await cardRepository.createForTenant(creator.tenantId, {
      customerId: data.customerId,
      issuedLocationId: data.locationId,
      rfidUid: data.rfidUid,
      expireDate: data.expireDate ?? this.defaultExpireDate(),
      mainBalance: String(data.initialMainAmount ?? 0),
      bonusBalance: String(data.initialBonusAmount ?? 0),
      status: "active",
      assignedAt: new Date(),
      legacyGuid: null,
    } as any);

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
      // FIXED - was never read or carried anywhere. A paid time-play
      // package's value would silently vanish on reissue: not moved
      // to the new card, not even zeroed with a record of it on the
      // old one - just orphaned.
      const carryOverTimePlay = oldCard.timePlayBalance;

      await cardRepository.updateForTenant(
        creator.tenantId,
        oldCard.id,
        {
          status: "lost",
          mainBalance: "0.00",
          bonusBalance: "0.00",
          ticketBalance: 0,
          timePlayBalance: "0.00", // FIXED - now actually zeroed, matching every other balance field
          // FIXED - the old card no longer has any "current"
          // assignment once it's replaced. This, combined with
          // toProfileSummary now explicitly filtering for
          // status==="active" instead of blindly taking Cards[0], is
          // what stops the app from ever showing this dead card to
          // the customer.
          assignedAt: null,
        } as any,
        { transaction },
      );

      // FIXED - was an upfront isRfidTaken() check that blocked ANY
      // existing row regardless of status, including a card that's
      // sitting unassigned after a reset. That's a real physical
      // card ready to be reused, not a conflict. This now looks up
      // what's actually at this RFID and branches three ways.
      // HONEST GAP: findByRfidForTenant isn't confirmed to support a
      // row lock, so two reissues targeting the exact same unassigned
      // RFID at the exact same instant could theoretically race. This
      // is the same class of protection findByIdForUpdate already
      // gives cardId lookups elsewhere in this file - worth adding a
      // locked variant here too if that scenario ever becomes a real
      // concern, not just a theoretical one.
      const existingAtRfid = await cardRepository.findByRfidForTenant(
        creator.tenantId,
        data.newRfidUid,
      );

      let newCard: Card;

      if (existingAtRfid && existingAtRfid.status !== "unassigned") {
        // Genuinely in use by something else right now - the only
        // case that should actually be rejected.
        throw new ConflictError(
          `RFID "${data.newRfidUid}" is already registered to a card`,
        );
      } else if (existingAtRfid) {
        // Reusing a previously-reset card - update the existing row
        // rather than creating a new one, same pattern
        // registerCustomerWithCard already uses for this exact case.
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
        // Genuinely brand new RFID, never seen before - original path.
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
          // NEW - every recharge resets validity to one year from
          // TODAY, using the exact same defaultExpireDate() helper
          // already used at card creation - not a new formula, the
          // same one. This was never wired into recharge() before;
          // confirmed by grep before touching anything, so this is a
          // real gap being closed, not a guess.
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

      // NEW - VIP is re-evaluated fresh on THIS transaction's main
      // amount, not accumulated lifetime spend. A ₹10,000+ recharge
      // grants VIP immediately; the next recharge under threshold
      // drops it right back to normal, on purpose - this is a "how
      // big was your last top-up" tier, not a loyalty ladder. Uses
      // amountMain (what was actually paid), not finalAmount, so a
      // discount doesn't accidentally push someone below the bar.
      // Runs inside the same transaction as the balance update, so a
      // VIP flip can never happen without the recharge that caused it
      // actually landing (or vice versa).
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

  // REBUILT - was querying only the single given cardId, so a
  // customer's history appeared to "start over" every time their
  // card was reissued. This now walks the previousCardId chain
  // backwards (new card -> the card it replaced -> the one before
  // that, if reissued more than once), gathering transactions from
  // every card in the lineage. Each card in the chain still respects
  // its OWN assignedAt boundary - this is what keeps the two
  // protections working together correctly: reissue chains stay
  // continuous (same customer, same lineage), while a card that was
  // reset and handed to a DIFFERENT customer at some point still
  // can't leak that stranger's history into this chain, since that
  // reset moment cleared assignedAt to null and a later reassignment
  // set it fresh - the boundary a reused card's OWN history query
  // already respects.
  async getTransactionHistory(tenantId: string, cardId: string) {
    const chain: { cardId: string; assignedAt: Date | null }[] = [];
    let current = await cardRepository.findByIdForTenant(tenantId, cardId);
    if (!current) {
      throw new NotFoundError("Card not found");
    }

    // Walk backwards through the reissue chain. Capped at 20 hops as
    // a sane safety limit - no realistic reissue history should ever
    // be anywhere near that deep, this just guards against an
    // accidental circular reference looping forever.
    let hops = 0;
    while (current && hops < 20) {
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

    const results = await Promise.all(
      txs.map(async (t) => {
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

    // NEW - each card's transactions came back individually ordered,
    // but flattening multiple cards' arrays together loses that -
    // without this, results from a reissue chain could show newer
    // and older transactions interleaved out of order.
    results.sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return results;
  }

  // NEW - runs first inside registerCustomerWithCard's transaction.
  // Fails CLOSED when card-stock tracking is configured and the branch
  // is genuinely out: throws, which rolls back the whole transaction,
  // so no customer or card row is ever created. Fails OPEN when no
  // item is flagged isCardStock for this location at all - a tenant
  // that hasn't set up tracking yet is completely unaffected.
  // Row-locked (LOCK.UPDATE) so two cashiers registering at the same
  // moment with exactly one card left can't both pass the check.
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

  // NEW - the single source of truth for VIP status. Reads the
  // location's configurable vipThreshold (store manager / super admin
  // editable via PATCH /locations/:id/vip-threshold) and flips
  // customer.isVip based purely on whether THIS transaction's amount
  // clears it - not a lifetime total. A ₹10,000 recharge grants VIP
  // immediately; the next recharge under threshold drops it right back
  // to normal. Idempotent: skips the write entirely if status wouldn't
  // change. Called from recharge() and packageService.assignPackage()
  // inside the same transaction as the balance update, so a VIP flip
  // can never happen without the transaction that caused it actually
  // landing, or vice versa.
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
          // NEW - checked and reserved FIRST, before any customer/card
          // rows are written. Throws (rolling back the whole transaction)
          // if card-stock tracking is configured for this location and
          // it's genuinely at zero.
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
        // NEW - same reservation, same fail-closed-only-when-configured
        // behavior, for the brand-new-card path.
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

        // FIXED - same gap: brand-new card, brand-new customer, created
        // together in one call. status must be explicit here too.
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
        } as any,
        { transaction },
      );

      return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
    });
  }

  // Separate from resetCard on purpose. resetCard's three existing
  // reasons all mean "this customer relationship is over," which is
  // why it also soft-deletes the customer alongside the card -
  // correct for those cases. This method is for the opposite
  // situation: the customer already has a working replacement card
  // from reissueCard and stays completely untouched - only the old,
  // now-dead physical card gets wiped clean so it can be handed to
  // someone new later.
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

      // Should already be zero - reissueCard zeros the old card's
      // balance the moment a replacement is issued. This check stays
      // as a safety net for any edge case where that didn't happen,
      // rather than assuming it's always true.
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

      // The customer is deliberately left alone here - that's the
      // entire reason this method exists separately from resetCard.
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
        } as any,
        { transaction },
      );

      return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
    });
  }

  // Every card currently sitting lost, with what's known about it:
  // who it belonged to, and - if it's since been reissued - the full
  // reissue record for what replaced it (not just the bare card, but
  // who processed it, why, and when), pulled from card_reissues
  // rather than just following previousCardId to a bare card row.
  async listLostCards(creator: CreatorContext, locationId?: string) {
    const where: any = { tenantId: creator.tenantId, status: "lost" };
    if (creator.role === "tenant_super_admin") {
      if (locationId) where.issuedLocationId = locationId;
    } else {
      where.issuedLocationId = { [Op.in]: creator.locationIds };
    }

    const cards = await Card.findAll({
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
    });

    // A lost card doesn't carry a link to its own replacement - that
    // record lives in card_reissues, keyed by oldCardId. One extra
    // query per lost card is fine here: this list is bounded by how
    // many cards are actually sitting lost right now, never an
    // unbounded table scan.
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

    return results;
  }

  // Soft-delete only. A true SQL delete would be blocked outright by
  // the RESTRICT foreign keys on card_reset_logs and card_reissues
  // the moment any history exists for this card - and destroying that
  // history was never actually the goal. deletedAt already exists on
  // this model for exactly this: hide it from active views, keep
  // every record that points to it fully intact.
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
      // FIXED - was never included, despite being a real value that
      // reset/reissue both act on. Without this, any frontend check
      // against it would always see undefined regardless of the
      // card's actual time-play balance.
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
      // NEW - without this, a tapped card's VIP status is invisible to
      // the till entirely: CashierPOS's normaliseCustomer() reads
      // straight off this response, and getCardByRfid is exactly what
      // fires on every physical tap.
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
      // FIXED - was `item.stockQty > 0 && ...`, which meant the flag
      // went back to FALSE the moment stock actually hit zero - the
      // one moment it mattered most. This now fires for the whole
      // range from "getting low" through "completely out", matching
      // how prizes' low-stock check already works (no >0 exclusion).
      lowStock: item.stockQty <= item.reorderLevel,
      outOfStock: item.stockQty <= 0,
    };
  }

  // NEW - the actual visibility layer for card resets. Location_admin
  // sees only resets for cards issued at their own branch(es)
  // (CardResetLog has no locationId column of its own, so scoping is
  // done by joining through Card.issuedLocationId instead);
  // tenant_super_admin sees everything tenant-wide. Deliberately
  // still shows the previous customer's name/phone even though that
  // Customer row is soft-deleted by resetCard - a soft delete hides
  // them from customer-facing lookups and login, it should NOT erase
  // them from a staff audit trail, which is the whole point of
  // keeping this log at all.
  async getCardResetHistory(
    creator: CreatorContext,
    filters: { cardId?: string } = {},
  ) {
    const cardWhere: any = {};
    if (creator.role !== "tenant_super_admin") {
      cardWhere.issuedLocationId = creator.locationIds;
    }
    if (filters.cardId) {
      cardWhere.id = filters.cardId;
    }

    const logs = await CardResetLog.findAll({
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
    });

    return logs.map((log: any) => ({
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
  }
}

export default new CardService();
