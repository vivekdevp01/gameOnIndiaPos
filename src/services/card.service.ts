// // // // // // import sequelize from "../db/models/sequelize";
// // // // // // import { v4 as uuidv4 } from "uuid";
// // // // // // import cardRepository from "../repositories/card.repository";
// // // // // // import customerRepository from "../repositories/customer.repository";
// // // // // // import cardResetLogRepository from "../repositories/cardResetLog.repository";
// // // // // // import cardReissueRepository from "../repositories/cardReissue.repository";
// // // // // // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // // // // // import { LocationRepository } from "../repositories/location.repository";
// // // // // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // // // // import packageRepository from "../repositories/package.repository";
// // // // // // import Tenant from "../db/models/tenant";
// // // // // // import {
// // // // // //   IssueCardDTO,
// // // // // //   RegisterCustomerWithCardDTO,
// // // // // //   ReissueCardDTO,
// // // // // // } from "../dto/card.dto";
// // // // // // import { RechargeCardDTO } from "../dto/wallet.dto";
// // // // // // import { ResetCardDTO, ReverseTransactionDTO } from "../dto/cardReset.dto";
// // // // // // import {
// // // // // //   BadRequestError,
// // // // // //   ConflictError,
// // // // // //   ForbiddenError,
// // // // // //   NotFoundError,
// // // // // // } from "../utils/errors/app.error";
// // // // // // import Card from "../db/models/card";

// // // // // // const locationRepository = new LocationRepository();
// // // // // // interface CreatorContext {
// // // // // //   tenantId: string;
// // // // // //   userId: string;
// // // // // //   role: string;
// // // // // //   locationIds: string[];
// // // // // // }

// // // // // // class CardService {
// // // // // //   async lookupByRfid(tenantId: string, rfidUid: string) {
// // // // // //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// // // // // //     if (!card) {
// // // // // //       throw new NotFoundError("No card registered for this RFID yet");
// // // // // //     }
// // // // // //     return this.enrichWithCustomerAndLocation(tenantId, card);
// // // // // //   }

// // // // // //   async issueCard(creator: CreatorContext, data: IssueCardDTO) {
// // // // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // // //       creator.tenantId,
// // // // // //       data.customerId,
// // // // // //     );
// // // // // //     if (!customer) {
// // // // // //       throw new NotFoundError("Customer not found");
// // // // // //     }

// // // // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // // // //       creator.tenantId,
// // // // // //       data.rfidUid,
// // // // // //     );
// // // // // //     if (rfidTaken) {
// // // // // //       throw new ConflictError(
// // // // // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // // // // //       );
// // // // // //     }

// // // // // //     const card = await cardRepository.createForTenant(creator.tenantId, {
// // // // // //       customerId: data.customerId,
// // // // // //       issuedLocationId: data.locationId,
// // // // // //       rfidUid: data.rfidUid,
// // // // // //       expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // // // //       mainBalance: String(data.initialMainAmount ?? 0),
// // // // // //       bonusBalance: String(data.initialBonusAmount ?? 0),
// // // // // //       legacyGuid: null,
// // // // // //     } as any);

// // // // // //     return this.toSummary(card);
// // // // // //   }

// // // // // //   // UPDATED - reason/remarks give a permanent accountability trail via
// // // // // //   // card_reissues; the reissue fee defaults to the tenant's own
// // // // // //   // configured minimum when feeAmount is omitted, must be either 0
// // // // // //   // (waived) or at least that minimum, and gets its own real
// // // // // //   // wallet_transactions row (type: "reissue_fee") so it shows up
// // // // // //   // properly in the Lost Card Report.
// // // // // //   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
// // // // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // // // //       creator.tenantId,
// // // // // //       data.newRfidUid,
// // // // // //     );
// // // // // //     if (rfidTaken) {
// // // // // //       throw new ConflictError(
// // // // // //         `RFID "${data.newRfidUid}" is already registered to a card`,
// // // // // //       );
// // // // // //     }

// // // // // //     const tenant = await Tenant.findByPk(creator.tenantId);
// // // // // //     const tenantMinimum = tenant ? parseFloat(tenant.cardReissueFee) : 50;
// // // // // //     const feeAmount = data.feeAmount ?? tenantMinimum;

// // // // // //     if (feeAmount > 0 && feeAmount < tenantMinimum) {
// // // // // //       throw new BadRequestError(
// // // // // //         `Reissue fee cannot be less than ₹${tenantMinimum} - waive it entirely (₹0) or charge at least the minimum.`,
// // // // // //       );
// // // // // //     }
// // // // // //     if (feeAmount > 0 && !data.paymentMode && !data.splits) {
// // // // // //       throw new BadRequestError(
// // // // // //         "paymentMode or splits is required when a reissue fee is being collected",
// // // // // //       );
// // // // // //     }
// // // // // //     if (data.splits) {
// // // // // //       const splitTotal = Number(
// // // // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // // // //       );
// // // // // //       if (splitTotal !== feeAmount) {
// // // // // //         throw new BadRequestError(
// // // // // //           `Split amounts total ${splitTotal}, but ${feeAmount} is the reissue fee - they must match exactly`,
// // // // // //         );
// // // // // //       }
// // // // // //     }

// // // // // //     const result = await sequelize.transaction(async (transaction) => {
// // // // // //       const oldCard = await cardRepository.findByIdForUpdate(
// // // // // //         creator.tenantId,
// // // // // //         data.oldCardId,
// // // // // //         transaction,
// // // // // //       );
// // // // // //       if (!oldCard) {
// // // // // //         throw new NotFoundError("Card not found");
// // // // // //       }
// // // // // //       if (oldCard.status === "lost") {
// // // // // //         throw new BadRequestError("This card has already been reported lost");
// // // // // //       }
// // // // // //       if (!oldCard.customerId) {
// // // // // //         throw new BadRequestError("This card has no customer to reissue for");
// // // // // //       }

// // // // // //       const carryOverMain = oldCard.mainBalance;
// // // // // //       const carryOverBonus = oldCard.bonusBalance;
// // // // // //       const carryOverTickets = oldCard.ticketBalance;

// // // // // //       await cardRepository.updateForTenant(
// // // // // //         creator.tenantId,
// // // // // //         oldCard.id,
// // // // // //         {
// // // // // //           status: "lost",
// // // // // //           mainBalance: "0.00",
// // // // // //           bonusBalance: "0.00",
// // // // // //           ticketBalance: 0,
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       const newCard = await cardRepository.createForTenant(
// // // // // //         creator.tenantId,
// // // // // //         {
// // // // // //           customerId: oldCard.customerId,
// // // // // //           issuedLocationId: data.locationId,
// // // // // //           rfidUid: data.newRfidUid,
// // // // // //           mainBalance: carryOverMain,
// // // // // //           bonusBalance: carryOverBonus,
// // // // // //           ticketBalance: carryOverTickets,
// // // // // //           expireDate: oldCard.expireDate,
// // // // // //           legacyGuid: null,
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       let feeTransactionId: string | null = null;
// // // // // //       if (feeAmount > 0) {
// // // // // //         const tx = await walletTransactionRepository.createWithinTransaction(
// // // // // //           creator.tenantId,
// // // // // //           {
// // // // // //             cardId: newCard.id,
// // // // // //             locationId: data.locationId,
// // // // // //             cashierId: creator.userId,
// // // // // //             type: "reissue_fee",
// // // // // //             amountMain: "0.00",
// // // // // //             amountBonus: "0.00",
// // // // // //             amountTickets: 0,
// // // // // //             discountPct: "0.00",
// // // // // //             finalAmount: feeAmount.toFixed(2),
// // // // // //             paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
// // // // // //             packageId: null,
// // // // // //             referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
// // // // // //             balanceAfterMain: newCard.mainBalance,
// // // // // //             balanceAfterBonus: newCard.bonusBalance,
// // // // // //             balanceAfterTickets: newCard.ticketBalance,
// // // // // //           },
// // // // // //           transaction,
// // // // // //         );
// // // // // //         feeTransactionId = tx.id;

// // // // // //         if (data.splits) {
// // // // // //           await paymentSplitRepository.createManyWithinTransaction(
// // // // // //             creator.tenantId,
// // // // // //             tx.id,
// // // // // //             data.splits,
// // // // // //             transaction,
// // // // // //           );
// // // // // //         }
// // // // // //       }

// // // // // //       await cardReissueRepository.createForTenant(
// // // // // //         creator.tenantId,
// // // // // //         {
// // // // // //           oldCardId: oldCard.id,
// // // // // //           newCardId: newCard.id,
// // // // // //           customerId: oldCard.customerId,
// // // // // //           locationId: data.locationId,
// // // // // //           reissuedBy: creator.userId,
// // // // // //           reason: data.reason,
// // // // // //           remarks: data.remarks ?? null,
// // // // // //           feeTransactionId,
// // // // // //           mainBalanceCarried: carryOverMain,
// // // // // //           bonusBalanceCarried: carryOverBonus,
// // // // // //           ticketBalanceCarried: carryOverTickets,
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       return newCard;
// // // // // //     });

// // // // // //     return this.enrichWithCustomerAndLocation(creator.tenantId, result);
// // // // // //   }

// // // // // //   async recharge(
// // // // // //     creator: CreatorContext,
// // // // // //     cardId: string,
// // // // // //     data: RechargeCardDTO,
// // // // // //   ) {
// // // // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // // // //     const referenceId = data.referenceId ?? uuidv4();
// // // // // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // // // // //       creator.tenantId,
// // // // // //       referenceId,
// // // // // //     );
// // // // // //     if (alreadyProcessed) {
// // // // // //       throw new ConflictError(
// // // // // //         `Transaction "${referenceId}" was already processed - not applying it twice`,
// // // // // //       );
// // // // // //     }

// // // // // //     if (data.packageId) {
// // // // // //       const pkg = await packageRepository.findByIdForTenant(
// // // // // //         creator.tenantId,
// // // // // //         data.packageId,
// // // // // //       );
// // // // // //       if (!pkg) {
// // // // // //         throw new BadRequestError(
// // // // // //           `Package ${data.packageId} not found for this tenant`,
// // // // // //         );
// // // // // //       }
// // // // // //     }

// // // // // //     const amountMain = data.amountMain;
// // // // // //     const amountBonus = data.amountBonus ?? 0;
// // // // // //     const discountPct = data.discountPct ?? 0;
// // // // // //     const finalAmount = Number(
// // // // // //       (amountMain * (1 - discountPct / 100)).toFixed(2),
// // // // // //     );

// // // // // //     if (data.splits) {
// // // // // //       const splitTotal = Number(
// // // // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // // // //       );
// // // // // //       if (splitTotal !== finalAmount) {
// // // // // //         throw new BadRequestError(
// // // // // //           `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// // // // // //         );
// // // // // //       }
// // // // // //     }

// // // // // //     const result = await sequelize.transaction(async (transaction) => {
// // // // // //       const card = await cardRepository.findByIdForUpdate(
// // // // // //         creator.tenantId,
// // // // // //         cardId,
// // // // // //         transaction,
// // // // // //       );
// // // // // //       if (!card) {
// // // // // //         throw new NotFoundError("Card not found");
// // // // // //       }
// // // // // //       if (card.status !== "active") {
// // // // // //         throw new BadRequestError(`Card is ${card.status}, cannot recharge`);
// // // // // //       }

// // // // // //       const newMainBalance = Number(
// // // // // //         (parseFloat(card.mainBalance) + amountMain).toFixed(2),
// // // // // //       );
// // // // // //       const newBonusBalance = Number(
// // // // // //         (parseFloat(card.bonusBalance) + amountBonus).toFixed(2),
// // // // // //       );

// // // // // //       await cardRepository.updateForTenant(
// // // // // //         creator.tenantId,
// // // // // //         cardId,
// // // // // //         {
// // // // // //           mainBalance: newMainBalance.toFixed(2),
// // // // // //           bonusBalance: newBonusBalance.toFixed(2),
// // // // // //           lastPunchAt: new Date(),
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       const tx = await walletTransactionRepository.createWithinTransaction(
// // // // // //         creator.tenantId,
// // // // // //         {
// // // // // //           cardId,
// // // // // //           locationId: data.locationId,
// // // // // //           cashierId: creator.userId,
// // // // // //           type: "recharge",
// // // // // //           amountMain: amountMain.toFixed(2),
// // // // // //           amountBonus: amountBonus.toFixed(2),
// // // // // //           amountTickets: 0,
// // // // // //           discountPct: discountPct.toFixed(2),
// // // // // //           finalAmount: finalAmount.toFixed(2),
// // // // // //           paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // // // //           packageId: data.packageId ?? null,
// // // // // //           referenceId,
// // // // // //           balanceAfterMain: newMainBalance.toFixed(2),
// // // // // //           balanceAfterBonus: newBonusBalance.toFixed(2),
// // // // // //           balanceAfterTickets: card.ticketBalance,
// // // // // //         },
// // // // // //         transaction,
// // // // // //       );

// // // // // //       if (data.splits) {
// // // // // //         await paymentSplitRepository.createManyWithinTransaction(
// // // // // //           creator.tenantId,
// // // // // //           tx.id,
// // // // // //           data.splits,
// // // // // //           transaction,
// // // // // //         );
// // // // // //       }

// // // // // //       return { card, tx };
// // // // // //     });

// // // // // //     return {
// // // // // //       transactionId: result.tx.id,
// // // // // //       finalAmount: result.tx.finalAmount,
// // // // // //       newMainBalance: result.tx.balanceAfterMain,
// // // // // //       newBonusBalance: result.tx.balanceAfterBonus,
// // // // // //     };
// // // // // //   }

// // // // // //   async getTransactionHistory(tenantId: string, cardId: string) {
// // // // // //     const txs = await walletTransactionRepository.findByCardForTenant(
// // // // // //       tenantId,
// // // // // //       cardId,
// // // // // //     );
// // // // // //     const results = await Promise.all(
// // // // // //       txs.map(async (t) => {
// // // // // //         const splits =
// // // // // //           t.paymentMode === "MIXED"
// // // // // //             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// // // // // //             : [];
// // // // // //         return {
// // // // // //           ...(t.toJSON ? t.toJSON() : t),
// // // // // //           splits: splits.map((s) => ({
// // // // // //             paymentMode: s.paymentMode,
// // // // // //             amount: s.amount,
// // // // // //           })),
// // // // // //         };
// // // // // //       }),
// // // // // //     );
// // // // // //     return results;
// // // // // //   }

// // // // // //   async registerCustomerWithCard(
// // // // // //     creator: CreatorContext,
// // // // // //     data: RegisterCustomerWithCardDTO,
// // // // // //   ) {
// // // // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // // // //     const location = await locationRepository.findByIdForTenant(
// // // // // //       creator.tenantId,
// // // // // //       data.locationId,
// // // // // //     );
// // // // // //     if (!location) {
// // // // // //       throw new BadRequestError(
// // // // // //         `Location ${data.locationId} not found for this tenant`,
// // // // // //       );
// // // // // //     }

// // // // // //     const initialMain = data.initialMainAmount ?? 0;
// // // // // //     const initialBonus = data.initialBonusAmount ?? 0;
// // // // // //     const hasInitialBalance = initialMain > 0 || initialBonus > 0;

// // // // // //     if (hasInitialBalance && !data.paymentMode && !data.splits) {
// // // // // //       throw new BadRequestError(
// // // // // //         "paymentMode or splits is required when issuing a card with an initial balance",
// // // // // //       );
// // // // // //     }
// // // // // //     if (data.splits) {
// // // // // //       const splitTotal = Number(
// // // // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // // // //       );
// // // // // //       if (splitTotal !== initialMain) {
// // // // // //         throw new BadRequestError(
// // // // // //           `Split amounts total ${splitTotal}, but ${initialMain} is the main balance being collected - they must match exactly`,
// // // // // //         );
// // // // // //       }
// // // // // //     }

// // // // // //     const existingCard = await cardRepository.findByRfidForTenant(
// // // // // //       creator.tenantId,
// // // // // //       data.rfidUid,
// // // // // //     );

// // // // // //     const referenceId = uuidv4();

// // // // // //     if (existingCard) {
// // // // // //       if (existingCard.status !== "unassigned" || existingCard.customerId) {
// // // // // //         throw new ConflictError(
// // // // // //           `RFID "${data.rfidUid}" is already registered to a card`,
// // // // // //         );
// // // // // //       }

// // // // // //       const result = await sequelize.transaction(async (transaction) => {
// // // // // //         const customer = await customerRepository.createForTenant(
// // // // // //           creator.tenantId,
// // // // // //           {
// // // // // //             locationId: data.locationId,
// // // // // //             name: data.name,
// // // // // //             phone: data.phone,
// // // // // //             email: data.email ?? null,
// // // // // //             dob: data.dob ?? null,
// // // // // //             createdBy: creator.userId,
// // // // // //             legacyGuid: null,
// // // // // //           } as any,
// // // // // //           { transaction },
// // // // // //         );

// // // // // //         await cardRepository.updateForTenant(
// // // // // //           creator.tenantId,
// // // // // //           existingCard.id,
// // // // // //           {
// // // // // //             customerId: customer.id,
// // // // // //             issuedLocationId: data.locationId,
// // // // // //             mainBalance: initialMain.toFixed(2),
// // // // // //             bonusBalance: initialBonus.toFixed(2),
// // // // // //             expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // // // //             status: "active",
// // // // // //           } as any,
// // // // // //           { transaction },
// // // // // //         );

// // // // // //         if (hasInitialBalance) {
// // // // // //           const tx = await walletTransactionRepository.createWithinTransaction(
// // // // // //             creator.tenantId,
// // // // // //             {
// // // // // //               cardId: existingCard.id,
// // // // // //               locationId: data.locationId,
// // // // // //               cashierId: creator.userId,
// // // // // //               type: "recharge",
// // // // // //               amountMain: initialMain.toFixed(2),
// // // // // //               amountBonus: initialBonus.toFixed(2),
// // // // // //               amountTickets: 0,
// // // // // //               discountPct: "0.00",
// // // // // //               finalAmount: initialMain.toFixed(2),
// // // // // //               paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // // // //               packageId: null,
// // // // // //               referenceId,
// // // // // //               balanceAfterMain: initialMain.toFixed(2),
// // // // // //               balanceAfterBonus: initialBonus.toFixed(2),
// // // // // //               balanceAfterTickets: 0,
// // // // // //             },
// // // // // //             transaction,
// // // // // //           );
// // // // // //           if (data.splits) {
// // // // // //             await paymentSplitRepository.createManyWithinTransaction(
// // // // // //               creator.tenantId,
// // // // // //               tx.id,
// // // // // //               data.splits,
// // // // // //               transaction,
// // // // // //             );
// // // // // //           }
// // // // // //         }

// // // // // //         return { customer };
// // // // // //       });

// // // // // //       const refreshedCard = await cardRepository.findByIdForTenant(
// // // // // //         creator.tenantId,
// // // // // //         existingCard.id,
// // // // // //       );
// // // // // //       return {
// // // // // //         customer: {
// // // // // //           id: result.customer.id,
// // // // // //           name: result.customer.name,
// // // // // //           phone: result.customer.phone,
// // // // // //         },
// // // // // //         card: this.toSummary(refreshedCard!),
// // // // // //       };
// // // // // //     }

// // // // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // // // //       creator.tenantId,
// // // // // //       data.rfidUid,
// // // // // //     );
// // // // // //     if (rfidTaken) {
// // // // // //       throw new ConflictError(
// // // // // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // // // // //       );
// // // // // //     }

// // // // // //     const result = await sequelize.transaction(async (transaction) => {
// // // // // //       const customer = await customerRepository.createForTenant(
// // // // // //         creator.tenantId,
// // // // // //         {
// // // // // //           locationId: data.locationId,
// // // // // //           name: data.name,
// // // // // //           phone: data.phone,
// // // // // //           email: data.email ?? null,
// // // // // //           dob: data.dob ?? null,
// // // // // //           createdBy: creator.userId,
// // // // // //           legacyGuid: null,
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       const card = await cardRepository.createForTenant(
// // // // // //         creator.tenantId,
// // // // // //         {
// // // // // //           customerId: customer.id,
// // // // // //           issuedLocationId: data.locationId,
// // // // // //           rfidUid: data.rfidUid,
// // // // // //           expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // // // //           mainBalance: initialMain.toFixed(2),
// // // // // //           bonusBalance: initialBonus.toFixed(2),
// // // // // //           legacyGuid: null,
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       if (hasInitialBalance) {
// // // // // //         const tx = await walletTransactionRepository.createWithinTransaction(
// // // // // //           creator.tenantId,
// // // // // //           {
// // // // // //             cardId: card.id,
// // // // // //             locationId: data.locationId,
// // // // // //             cashierId: creator.userId,
// // // // // //             type: "recharge",
// // // // // //             amountMain: initialMain.toFixed(2),
// // // // // //             amountBonus: initialBonus.toFixed(2),
// // // // // //             amountTickets: 0,
// // // // // //             discountPct: "0.00",
// // // // // //             finalAmount: initialMain.toFixed(2),
// // // // // //             paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // // // //             packageId: null,
// // // // // //             referenceId,
// // // // // //             balanceAfterMain: initialMain.toFixed(2),
// // // // // //             balanceAfterBonus: initialBonus.toFixed(2),
// // // // // //             balanceAfterTickets: 0,
// // // // // //           },
// // // // // //           transaction,
// // // // // //         );
// // // // // //         if (data.splits) {
// // // // // //           await paymentSplitRepository.createManyWithinTransaction(
// // // // // //             creator.tenantId,
// // // // // //             tx.id,
// // // // // //             data.splits,
// // // // // //             transaction,
// // // // // //           );
// // // // // //         }
// // // // // //       }

// // // // // //       return { customer, card };
// // // // // //     });

// // // // // //     return {
// // // // // //       customer: {
// // // // // //         id: result.customer.id,
// // // // // //         name: result.customer.name,
// // // // // //         phone: result.customer.phone,
// // // // // //       },
// // // // // //       card: this.toSummary(result.card),
// // // // // //     };
// // // // // //   }

// // // // // //   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
// // // // // //     return sequelize.transaction(async (transaction) => {
// // // // // //       const card = await cardRepository.findByIdForUpdate(
// // // // // //         creator.tenantId,
// // // // // //         cardId,
// // // // // //         transaction,
// // // // // //       );
// // // // // //       if (!card) throw new NotFoundError("Card not found");
// // // // // //       if (!card.customerId)
// // // // // //         throw new BadRequestError("This card isn't linked to a customer");

// // // // // //       const mainBalance = parseFloat(card.mainBalance);
// // // // // //       const bonusBalance = parseFloat(card.bonusBalance);

// // // // // //       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
// // // // // //         throw new BadRequestError(
// // // // // //           `This card still has ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before resetting.`,
// // // // // //         );
// // // // // //       }

// // // // // //       await cardResetLogRepository.createForTenant(
// // // // // //         creator.tenantId,
// // // // // //         {
// // // // // //           cardId: card.id,
// // // // // //           previousCustomerId: card.customerId,
// // // // // //           resetBy: creator.userId,
// // // // // //           reason: data.reason,
// // // // // //           remarks: data.remarks ?? null,
// // // // // //           mainBalanceAtReset: mainBalance.toFixed(2),
// // // // // //           bonusBalanceAtReset: bonusBalance.toFixed(2),
// // // // // //           ticketBalanceAtReset: card.ticketBalance,
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       await customerRepository.updateForTenant(
// // // // // //         creator.tenantId,
// // // // // //         card.customerId,
// // // // // //         { deletedAt: new Date() } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       await card.update(
// // // // // //         {
// // // // // //           customerId: null,
// // // // // //           mainBalance: "0.00",
// // // // // //           bonusBalance: "0.00",
// // // // // //           ticketBalance: 0,
// // // // // //           timePlayBalance: "0.00",
// // // // // //           status: "unassigned",
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// // // // // //     });
// // // // // //   }

// // // // // //   async reverseLastTransaction(
// // // // // //     creator: CreatorContext,
// // // // // //     transactionId: string,
// // // // // //     data: ReverseTransactionDTO,
// // // // // //   ) {
// // // // // //     return sequelize.transaction(async (transaction) => {
// // // // // //       const txn = await walletTransactionRepository.findByIdForTenant(
// // // // // //         creator.tenantId,
// // // // // //         transactionId,
// // // // // //       );
// // // // // //       if (!txn) throw new NotFoundError("Transaction not found");
// // // // // //       if ((txn as any).isReversed)
// // // // // //         throw new BadRequestError("This transaction has already been reversed");

// // // // // //       const latest = await walletTransactionRepository.findLatestForCard(
// // // // // //         creator.tenantId,
// // // // // //         txn.cardId,
// // // // // //       );
// // // // // //       if (!latest || latest.id !== txn.id) {
// // // // // //         throw new BadRequestError(
// // // // // //           "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
// // // // // //         );
// // // // // //       }

// // // // // //       const card = await cardRepository.findByIdForUpdate(
// // // // // //         creator.tenantId,
// // // // // //         txn.cardId,
// // // // // //         transaction,
// // // // // //       );
// // // // // //       if (!card) throw new NotFoundError("Card not found");

// // // // // //       const amountMain = parseFloat(txn.amountMain);
// // // // // //       const amountBonus = parseFloat(txn.amountBonus);
// // // // // //       const newMainBalance = (
// // // // // //         parseFloat(card.mainBalance) - amountMain
// // // // // //       ).toFixed(2);
// // // // // //       const newBonusBalance = (
// // // // // //         parseFloat(card.bonusBalance) - amountBonus
// // // // // //       ).toFixed(2);

// // // // // //       await card.update(
// // // // // //         { mainBalance: newMainBalance, bonusBalance: newBonusBalance },
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       await walletTransactionRepository.updateForTenant(
// // // // // //         creator.tenantId,
// // // // // //         txn.id,
// // // // // //         {
// // // // // //           isReversed: true,
// // // // // //           reversedAt: new Date(),
// // // // // //           reversedBy: creator.userId,
// // // // // //           reversalReason: data.reason,
// // // // // //           reversalRemarks: data.remarks ?? null,
// // // // // //         } as any,
// // // // // //         { transaction },
// // // // // //       );

// // // // // //       await walletTransactionRepository.createWithinTransaction(
// // // // // //         creator.tenantId,
// // // // // //         {
// // // // // //           cardId: txn.cardId,
// // // // // //           locationId: txn.locationId,
// // // // // //           cashierId: creator.userId,
// // // // // //           type: "reversal",
// // // // // //           amountMain: (-amountMain).toFixed(2),
// // // // // //           amountBonus: (-amountBonus).toFixed(2),
// // // // // //           amountTickets: 0,
// // // // // //           discountPct: "0.00",
// // // // // //           finalAmount: (amountMain + amountBonus).toFixed(2),
// // // // // //           paymentMode: null,
// // // // // //           packageId: txn.packageId ?? null,
// // // // // //           referenceId: `reversal-${txn.id}-${Date.now()}`,
// // // // // //           balanceAfterMain: newMainBalance,
// // // // // //           balanceAfterBonus: newBonusBalance,
// // // // // //           balanceAfterTickets: card.ticketBalance,
// // // // // //         },
// // // // // //         transaction,
// // // // // //       );

// // // // // //       return {
// // // // // //         transactionId: txn.id,
// // // // // //         reversed: true,
// // // // // //         newMainBalance,
// // // // // //         newBonusBalance,
// // // // // //       };
// // // // // //     });
// // // // // //   }

// // // // // //   private async assertLocationAllowed(
// // // // // //     creator: CreatorContext,
// // // // // //     locationId: string,
// // // // // //   ) {
// // // // // //     if (
// // // // // //       creator.role !== "tenant_super_admin" &&
// // // // // //       !creator.locationIds.includes(locationId)
// // // // // //     ) {
// // // // // //       throw new ForbiddenError("You can only issue cards at your own branch");
// // // // // //     }
// // // // // //   }

// // // // // //   private defaultExpireDate(): string {
// // // // // //     const date = new Date();
// // // // // //     date.setFullYear(date.getFullYear() + 1);
// // // // // //     return date.toISOString().slice(0, 10);
// // // // // //   }

// // // // // //   private toSummary(card: Card) {
// // // // // //     return {
// // // // // //       id: card.id,
// // // // // //       customerId: card.customerId,
// // // // // //       rfidUid: card.rfidUid,
// // // // // //       mainBalance: card.mainBalance,
// // // // // //       bonusBalance: card.bonusBalance,
// // // // // //       ticketBalance: card.ticketBalance,
// // // // // //       status: card.status,
// // // // // //       expireDate: card.expireDate,
// // // // // //       lastPunchAt: card.lastPunchAt,
// // // // // //     };
// // // // // //   }

// // // // // //   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
// // // // // //     const [customer, location] = await Promise.all([
// // // // // //       card.customerId
// // // // // //         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
// // // // // //         : Promise.resolve(null),
// // // // // //       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
// // // // // //     ]);

// // // // // //     return {
// // // // // //       ...this.toSummary(card),
// // // // // //       customerName: customer?.name ?? null,
// // // // // //       customerPhone: customer?.phone ?? null,
// // // // // //       locationId: card.issuedLocationId,
// // // // // //       locationName: location?.name ?? null,
// // // // // //     };
// // // // // //   }
// // // // // // }

// // // // // // export default new CardService();

// // // // // import sequelize from "../db/models/sequelize";
// // // // // import { v4 as uuidv4 } from "uuid";
// // // // // import cardRepository from "../repositories/card.repository";
// // // // // import customerRepository from "../repositories/customer.repository";
// // // // // import cardResetLogRepository from "../repositories/cardResetLog.repository";
// // // // // import cardReissueRepository from "../repositories/cardReissue.repository";
// // // // // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // // // // import { LocationRepository } from "../repositories/location.repository";
// // // // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // // // import packageRepository from "../repositories/package.repository";
// // // // // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // // // // import Tenant from "../db/models/tenant";
// // // // // import {
// // // // //   IssueCardDTO,
// // // // //   RegisterCustomerWithCardDTO,
// // // // //   ReissueCardDTO,
// // // // // } from "../dto/card.dto";
// // // // // import { RechargeCardDTO } from "../dto/wallet.dto";
// // // // // import { ResetCardDTO, ReverseTransactionDTO } from "../dto/cardReset.dto";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   ConflictError,
// // // // //   ForbiddenError,
// // // // //   NotFoundError,
// // // // // } from "../utils/errors/app.error";
// // // // // import Card from "../db/models/card";

// // // // // const locationRepository = new LocationRepository();
// // // // // interface CreatorContext {
// // // // //   tenantId: string;
// // // // //   userId: string;
// // // // //   role: string;
// // // // //   locationIds: string[];
// // // // // }

// // // // // class CardService {
// // // // //   async lookupByRfid(tenantId: string, rfidUid: string) {
// // // // //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// // // // //     if (!card) {
// // // // //       throw new NotFoundError("No card registered for this RFID yet");
// // // // //     }
// // // // //     return this.enrichWithCustomerAndLocation(tenantId, card);
// // // // //   }

// // // // //   async issueCard(creator: CreatorContext, data: IssueCardDTO) {
// // // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // // //     const customer = await customerRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       data.customerId,
// // // // //     );
// // // // //     if (!customer) {
// // // // //       throw new NotFoundError("Customer not found");
// // // // //     }

// // // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // // //       creator.tenantId,
// // // // //       data.rfidUid,
// // // // //     );
// // // // //     if (rfidTaken) {
// // // // //       throw new ConflictError(
// // // // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // // // //       );
// // // // //     }

// // // // //     const card = await cardRepository.createForTenant(creator.tenantId, {
// // // // //       customerId: data.customerId,
// // // // //       issuedLocationId: data.locationId,
// // // // //       rfidUid: data.rfidUid,
// // // // //       expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // // //       mainBalance: String(data.initialMainAmount ?? 0),
// // // // //       bonusBalance: String(data.initialBonusAmount ?? 0),
// // // // //       legacyGuid: null,
// // // // //     } as any);

// // // // //     return this.toSummary(card);
// // // // //   }

// // // // //   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
// // // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // // //       creator.tenantId,
// // // // //       data.newRfidUid,
// // // // //     );
// // // // //     if (rfidTaken) {
// // // // //       throw new ConflictError(
// // // // //         `RFID "${data.newRfidUid}" is already registered to a card`,
// // // // //       );
// // // // //     }

// // // // //     const tenant = await Tenant.findByPk(creator.tenantId);
// // // // //     const tenantMinimum = tenant ? parseFloat(tenant.cardReissueFee) : 50;
// // // // //     const feeAmount = data.feeAmount ?? tenantMinimum;

// // // // //     if (feeAmount > 0 && feeAmount < tenantMinimum) {
// // // // //       throw new BadRequestError(
// // // // //         `Reissue fee cannot be less than ₹${tenantMinimum} - waive it entirely (₹0) or charge at least the minimum.`,
// // // // //       );
// // // // //     }
// // // // //     if (feeAmount > 0 && !data.paymentMode && !data.splits) {
// // // // //       throw new BadRequestError(
// // // // //         "paymentMode or splits is required when a reissue fee is being collected",
// // // // //       );
// // // // //     }
// // // // //     if (data.splits) {
// // // // //       const splitTotal = Number(
// // // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // // //       );
// // // // //       if (splitTotal !== feeAmount) {
// // // // //         throw new BadRequestError(
// // // // //           `Split amounts total ${splitTotal}, but ${feeAmount} is the reissue fee - they must match exactly`,
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const result = await sequelize.transaction(async (transaction) => {
// // // // //       const oldCard = await cardRepository.findByIdForUpdate(
// // // // //         creator.tenantId,
// // // // //         data.oldCardId,
// // // // //         transaction,
// // // // //       );
// // // // //       if (!oldCard) {
// // // // //         throw new NotFoundError("Card not found");
// // // // //       }
// // // // //       if (oldCard.status === "lost") {
// // // // //         throw new BadRequestError("This card has already been reported lost");
// // // // //       }
// // // // //       if (!oldCard.customerId) {
// // // // //         throw new BadRequestError("This card has no customer to reissue for");
// // // // //       }

// // // // //       const carryOverMain = oldCard.mainBalance;
// // // // //       const carryOverBonus = oldCard.bonusBalance;
// // // // //       const carryOverTickets = oldCard.ticketBalance;

// // // // //       await cardRepository.updateForTenant(
// // // // //         creator.tenantId,
// // // // //         oldCard.id,
// // // // //         {
// // // // //           status: "lost",
// // // // //           mainBalance: "0.00",
// // // // //           bonusBalance: "0.00",
// // // // //           ticketBalance: 0,
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       const newCard = await cardRepository.createForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           customerId: oldCard.customerId,
// // // // //           issuedLocationId: data.locationId,
// // // // //           rfidUid: data.newRfidUid,
// // // // //           mainBalance: carryOverMain,
// // // // //           bonusBalance: carryOverBonus,
// // // // //           ticketBalance: carryOverTickets,
// // // // //           expireDate: oldCard.expireDate,
// // // // //           legacyGuid: null,
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       let feeTransactionId: string | null = null;
// // // // //       if (feeAmount > 0) {
// // // // //         const tx = await walletTransactionRepository.createWithinTransaction(
// // // // //           creator.tenantId,
// // // // //           {
// // // // //             cardId: newCard.id,
// // // // //             locationId: data.locationId,
// // // // //             cashierId: creator.userId,
// // // // //             type: "reissue_fee",
// // // // //             amountMain: "0.00",
// // // // //             amountBonus: "0.00",
// // // // //             amountTickets: 0,
// // // // //             discountPct: "0.00",
// // // // //             finalAmount: feeAmount.toFixed(2),
// // // // //             paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
// // // // //             packageId: null,
// // // // //             referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
// // // // //             balanceAfterMain: newCard.mainBalance,
// // // // //             balanceAfterBonus: newCard.bonusBalance,
// // // // //             balanceAfterTickets: newCard.ticketBalance,
// // // // //           },
// // // // //           transaction,
// // // // //         );
// // // // //         feeTransactionId = tx.id;

// // // // //         if (data.splits) {
// // // // //           await paymentSplitRepository.createManyWithinTransaction(
// // // // //             creator.tenantId,
// // // // //             tx.id,
// // // // //             data.splits,
// // // // //             transaction,
// // // // //           );
// // // // //         }
// // // // //       }

// // // // //       await cardReissueRepository.createForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           oldCardId: oldCard.id,
// // // // //           newCardId: newCard.id,
// // // // //           customerId: oldCard.customerId,
// // // // //           locationId: data.locationId,
// // // // //           reissuedBy: creator.userId,
// // // // //           reason: data.reason,
// // // // //           remarks: data.remarks ?? null,
// // // // //           feeTransactionId,
// // // // //           mainBalanceCarried: carryOverMain,
// // // // //           bonusBalanceCarried: carryOverBonus,
// // // // //           ticketBalanceCarried: carryOverTickets,
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       return newCard;
// // // // //     });

// // // // //     return this.enrichWithCustomerAndLocation(creator.tenantId, result);
// // // // //   }

// // // // //   // UPDATED - now generates the branch's next sequential bill number
// // // // //   // INSIDE the same transaction as the money movement itself, so the
// // // // //   // two are genuinely atomic (a failed recharge can never orphan a
// // // // //   // bill number). Included in the return value so the caller can pass
// // // // //   // it straight through to printReceipt().
// // // // //   async recharge(
// // // // //     creator: CreatorContext,
// // // // //     cardId: string,
// // // // //     data: RechargeCardDTO,
// // // // //   ) {
// // // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // // //     const referenceId = data.referenceId ?? uuidv4();
// // // // //     const alreadyProcessed = await walletTransactionRepository.referenceExists(
// // // // //       creator.tenantId,
// // // // //       referenceId,
// // // // //     );
// // // // //     if (alreadyProcessed) {
// // // // //       throw new ConflictError(
// // // // //         `Transaction "${referenceId}" was already processed - not applying it twice`,
// // // // //       );
// // // // //     }

// // // // //     if (data.packageId) {
// // // // //       const pkg = await packageRepository.findByIdForTenant(
// // // // //         creator.tenantId,
// // // // //         data.packageId,
// // // // //       );
// // // // //       if (!pkg) {
// // // // //         throw new BadRequestError(
// // // // //           `Package ${data.packageId} not found for this tenant`,
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const amountMain = data.amountMain;
// // // // //     const amountBonus = data.amountBonus ?? 0;
// // // // //     const discountPct = data.discountPct ?? 0;
// // // // //     const finalAmount = Number(
// // // // //       (amountMain * (1 - discountPct / 100)).toFixed(2),
// // // // //     );

// // // // //     if (data.splits) {
// // // // //       const splitTotal = Number(
// // // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // // //       );
// // // // //       if (splitTotal !== finalAmount) {
// // // // //         throw new BadRequestError(
// // // // //           `Split amounts total ${splitTotal}, but ${finalAmount} is actually owed - they must match exactly`,
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const result = await sequelize.transaction(async (transaction) => {
// // // // //       const card = await cardRepository.findByIdForUpdate(
// // // // //         creator.tenantId,
// // // // //         cardId,
// // // // //         transaction,
// // // // //       );
// // // // //       if (!card) {
// // // // //         throw new NotFoundError("Card not found");
// // // // //       }
// // // // //       if (card.status !== "active") {
// // // // //         throw new BadRequestError(`Card is ${card.status}, cannot recharge`);
// // // // //       }

// // // // //       const newMainBalance = Number(
// // // // //         (parseFloat(card.mainBalance) + amountMain).toFixed(2),
// // // // //       );
// // // // //       const newBonusBalance = Number(
// // // // //         (parseFloat(card.bonusBalance) + amountBonus).toFixed(2),
// // // // //       );

// // // // //       await cardRepository.updateForTenant(
// // // // //         creator.tenantId,
// // // // //         cardId,
// // // // //         {
// // // // //           mainBalance: newMainBalance.toFixed(2),
// // // // //           bonusBalance: newBonusBalance.toFixed(2),
// // // // //           lastPunchAt: new Date(),
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       const tx = await walletTransactionRepository.createWithinTransaction(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           cardId,
// // // // //           locationId: data.locationId,
// // // // //           cashierId: creator.userId,
// // // // //           type: "recharge",
// // // // //           amountMain: amountMain.toFixed(2),
// // // // //           amountBonus: amountBonus.toFixed(2),
// // // // //           amountTickets: 0,
// // // // //           discountPct: discountPct.toFixed(2),
// // // // //           finalAmount: finalAmount.toFixed(2),
// // // // //           paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // // //           packageId: data.packageId ?? null,
// // // // //           referenceId,
// // // // //           balanceAfterMain: newMainBalance.toFixed(2),
// // // // //           balanceAfterBonus: newBonusBalance.toFixed(2),
// // // // //           balanceAfterTickets: card.ticketBalance,
// // // // //         },
// // // // //         transaction,
// // // // //       );

// // // // //       if (data.splits) {
// // // // //         await paymentSplitRepository.createManyWithinTransaction(
// // // // //           creator.tenantId,
// // // // //           tx.id,
// // // // //           data.splits,
// // // // //           transaction,
// // // // //         );
// // // // //       }

// // // // //       // NEW - same transaction, so this is atomic with everything above.
// // // // //       const receiptNumber =
// // // // //         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // // // //           creator.tenantId,
// // // // //           data.locationId,
// // // // //           transaction,
// // // // //         );

// // // // //       return { card, tx, receiptNumber };
// // // // //     });

// // // // //     return {
// // // // //       transactionId: result.tx.id,
// // // // //       finalAmount: result.tx.finalAmount,
// // // // //       newMainBalance: result.tx.balanceAfterMain,
// // // // //       newBonusBalance: result.tx.balanceAfterBonus,
// // // // //       receiptNumber: result.receiptNumber,
// // // // //     };
// // // // //   }

// // // // //   async getTransactionHistory(tenantId: string, cardId: string) {
// // // // //     const txs = await walletTransactionRepository.findByCardForTenant(
// // // // //       tenantId,
// // // // //       cardId,
// // // // //     );
// // // // //     const results = await Promise.all(
// // // // //       txs.map(async (t) => {
// // // // //         const splits =
// // // // //           t.paymentMode === "MIXED"
// // // // //             ? await paymentSplitRepository.findByTransaction(tenantId, t.id)
// // // // //             : [];
// // // // //         return {
// // // // //           ...(t.toJSON ? t.toJSON() : t),
// // // // //           splits: splits.map((s) => ({
// // // // //             paymentMode: s.paymentMode,
// // // // //             amount: s.amount,
// // // // //           })),
// // // // //         };
// // // // //       }),
// // // // //     );
// // // // //     return results;
// // // // //   }

// // // // //   async registerCustomerWithCard(
// // // // //     creator: CreatorContext,
// // // // //     data: RegisterCustomerWithCardDTO,
// // // // //   ) {
// // // // //     await this.assertLocationAllowed(creator, data.locationId);

// // // // //     const location = await locationRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       data.locationId,
// // // // //     );
// // // // //     if (!location) {
// // // // //       throw new BadRequestError(
// // // // //         `Location ${data.locationId} not found for this tenant`,
// // // // //       );
// // // // //     }

// // // // //     const initialMain = data.initialMainAmount ?? 0;
// // // // //     const initialBonus = data.initialBonusAmount ?? 0;
// // // // //     const hasInitialBalance = initialMain > 0 || initialBonus > 0;

// // // // //     if (hasInitialBalance && !data.paymentMode && !data.splits) {
// // // // //       throw new BadRequestError(
// // // // //         "paymentMode or splits is required when issuing a card with an initial balance",
// // // // //       );
// // // // //     }
// // // // //     if (data.splits) {
// // // // //       const splitTotal = Number(
// // // // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // // // //       );
// // // // //       if (splitTotal !== initialMain) {
// // // // //         throw new BadRequestError(
// // // // //           `Split amounts total ${splitTotal}, but ${initialMain} is the main balance being collected - they must match exactly`,
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const existingCard = await cardRepository.findByRfidForTenant(
// // // // //       creator.tenantId,
// // // // //       data.rfidUid,
// // // // //     );

// // // // //     const referenceId = uuidv4();

// // // // //     if (existingCard) {
// // // // //       if (existingCard.status !== "unassigned" || existingCard.customerId) {
// // // // //         throw new ConflictError(
// // // // //           `RFID "${data.rfidUid}" is already registered to a card`,
// // // // //         );
// // // // //       }

// // // // //       const result = await sequelize.transaction(async (transaction) => {
// // // // //         const customer = await customerRepository.createForTenant(
// // // // //           creator.tenantId,
// // // // //           {
// // // // //             locationId: data.locationId,
// // // // //             name: data.name,
// // // // //             phone: data.phone,
// // // // //             email: data.email ?? null,
// // // // //             dob: data.dob ?? null,
// // // // //             createdBy: creator.userId,
// // // // //             legacyGuid: null,
// // // // //           } as any,
// // // // //           { transaction },
// // // // //         );

// // // // //         await cardRepository.updateForTenant(
// // // // //           creator.tenantId,
// // // // //           existingCard.id,
// // // // //           {
// // // // //             customerId: customer.id,
// // // // //             issuedLocationId: data.locationId,
// // // // //             mainBalance: initialMain.toFixed(2),
// // // // //             bonusBalance: initialBonus.toFixed(2),
// // // // //             expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // // //             status: "active",
// // // // //           } as any,
// // // // //           { transaction },
// // // // //         );

// // // // //         if (hasInitialBalance) {
// // // // //           const tx = await walletTransactionRepository.createWithinTransaction(
// // // // //             creator.tenantId,
// // // // //             {
// // // // //               cardId: existingCard.id,
// // // // //               locationId: data.locationId,
// // // // //               cashierId: creator.userId,
// // // // //               type: "recharge",
// // // // //               amountMain: initialMain.toFixed(2),
// // // // //               amountBonus: initialBonus.toFixed(2),
// // // // //               amountTickets: 0,
// // // // //               discountPct: "0.00",
// // // // //               finalAmount: initialMain.toFixed(2),
// // // // //               paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // // //               packageId: null,
// // // // //               referenceId,
// // // // //               balanceAfterMain: initialMain.toFixed(2),
// // // // //               balanceAfterBonus: initialBonus.toFixed(2),
// // // // //               balanceAfterTickets: 0,
// // // // //             },
// // // // //             transaction,
// // // // //           );
// // // // //           if (data.splits) {
// // // // //             await paymentSplitRepository.createManyWithinTransaction(
// // // // //               creator.tenantId,
// // // // //               tx.id,
// // // // //               data.splits,
// // // // //               transaction,
// // // // //             );
// // // // //           }
// // // // //         }

// // // // //         return { customer };
// // // // //       });

// // // // //       const refreshedCard = await cardRepository.findByIdForTenant(
// // // // //         creator.tenantId,
// // // // //         existingCard.id,
// // // // //       );
// // // // //       return {
// // // // //         customer: {
// // // // //           id: result.customer.id,
// // // // //           name: result.customer.name,
// // // // //           phone: result.customer.phone,
// // // // //         },
// // // // //         card: this.toSummary(refreshedCard!),
// // // // //       };
// // // // //     }

// // // // //     const rfidTaken = await cardRepository.isRfidTaken(
// // // // //       creator.tenantId,
// // // // //       data.rfidUid,
// // // // //     );
// // // // //     if (rfidTaken) {
// // // // //       throw new ConflictError(
// // // // //         `RFID "${data.rfidUid}" is already registered to a card`,
// // // // //       );
// // // // //     }

// // // // //     const result = await sequelize.transaction(async (transaction) => {
// // // // //       const customer = await customerRepository.createForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           locationId: data.locationId,
// // // // //           name: data.name,
// // // // //           phone: data.phone,
// // // // //           email: data.email ?? null,
// // // // //           dob: data.dob ?? null,
// // // // //           createdBy: creator.userId,
// // // // //           legacyGuid: null,
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       const card = await cardRepository.createForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           customerId: customer.id,
// // // // //           issuedLocationId: data.locationId,
// // // // //           rfidUid: data.rfidUid,
// // // // //           expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // // //           mainBalance: initialMain.toFixed(2),
// // // // //           bonusBalance: initialBonus.toFixed(2),
// // // // //           legacyGuid: null,
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       if (hasInitialBalance) {
// // // // //         const tx = await walletTransactionRepository.createWithinTransaction(
// // // // //           creator.tenantId,
// // // // //           {
// // // // //             cardId: card.id,
// // // // //             locationId: data.locationId,
// // // // //             cashierId: creator.userId,
// // // // //             type: "recharge",
// // // // //             amountMain: initialMain.toFixed(2),
// // // // //             amountBonus: initialBonus.toFixed(2),
// // // // //             amountTickets: 0,
// // // // //             discountPct: "0.00",
// // // // //             finalAmount: initialMain.toFixed(2),
// // // // //             paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // // //             packageId: null,
// // // // //             referenceId,
// // // // //             balanceAfterMain: initialMain.toFixed(2),
// // // // //             balanceAfterBonus: initialBonus.toFixed(2),
// // // // //             balanceAfterTickets: 0,
// // // // //           },
// // // // //           transaction,
// // // // //         );
// // // // //         if (data.splits) {
// // // // //           await paymentSplitRepository.createManyWithinTransaction(
// // // // //             creator.tenantId,
// // // // //             tx.id,
// // // // //             data.splits,
// // // // //             transaction,
// // // // //           );
// // // // //         }
// // // // //       }

// // // // //       return { customer, card };
// // // // //     });

// // // // //     return {
// // // // //       customer: {
// // // // //         id: result.customer.id,
// // // // //         name: result.customer.name,
// // // // //         phone: result.customer.phone,
// // // // //       },
// // // // //       card: this.toSummary(result.card),
// // // // //     };
// // // // //   }

// // // // //   async resetCard(creator: CreatorContext, cardId: string, data: ResetCardDTO) {
// // // // //     return sequelize.transaction(async (transaction) => {
// // // // //       const card = await cardRepository.findByIdForUpdate(
// // // // //         creator.tenantId,
// // // // //         cardId,
// // // // //         transaction,
// // // // //       );
// // // // //       if (!card) throw new NotFoundError("Card not found");
// // // // //       if (!card.customerId)
// // // // //         throw new BadRequestError("This card isn't linked to a customer");

// // // // //       const mainBalance = parseFloat(card.mainBalance);
// // // // //       const bonusBalance = parseFloat(card.bonusBalance);

// // // // //       if ((mainBalance > 0 || bonusBalance > 0) && !data.forceZeroBalance) {
// // // // //         throw new BadRequestError(
// // // // //           `This card still has ${mainBalance} main + ${bonusBalance} bonus balance. Confirm you want to zero it out before resetting.`,
// // // // //         );
// // // // //       }

// // // // //       await cardResetLogRepository.createForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           cardId: card.id,
// // // // //           previousCustomerId: card.customerId,
// // // // //           resetBy: creator.userId,
// // // // //           reason: data.reason,
// // // // //           remarks: data.remarks ?? null,
// // // // //           mainBalanceAtReset: mainBalance.toFixed(2),
// // // // //           bonusBalanceAtReset: bonusBalance.toFixed(2),
// // // // //           ticketBalanceAtReset: card.ticketBalance,
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       await customerRepository.updateForTenant(
// // // // //         creator.tenantId,
// // // // //         card.customerId,
// // // // //         { deletedAt: new Date() } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       await card.update(
// // // // //         {
// // // // //           customerId: null,
// // // // //           mainBalance: "0.00",
// // // // //           bonusBalance: "0.00",
// // // // //           ticketBalance: 0,
// // // // //           timePlayBalance: "0.00",
// // // // //           status: "unassigned",
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// // // // //     });
// // // // //   }

// // // // //   async reverseLastTransaction(
// // // // //     creator: CreatorContext,
// // // // //     transactionId: string,
// // // // //     data: ReverseTransactionDTO,
// // // // //   ) {
// // // // //     return sequelize.transaction(async (transaction) => {
// // // // //       const txn = await walletTransactionRepository.findByIdForTenant(
// // // // //         creator.tenantId,
// // // // //         transactionId,
// // // // //       );
// // // // //       if (!txn) throw new NotFoundError("Transaction not found");
// // // // //       if ((txn as any).isReversed)
// // // // //         throw new BadRequestError("This transaction has already been reversed");

// // // // //       const latest = await walletTransactionRepository.findLatestForCard(
// // // // //         creator.tenantId,
// // // // //         txn.cardId,
// // // // //       );
// // // // //       if (!latest || latest.id !== txn.id) {
// // // // //         throw new BadRequestError(
// // // // //           "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
// // // // //         );
// // // // //       }

// // // // //       const card = await cardRepository.findByIdForUpdate(
// // // // //         creator.tenantId,
// // // // //         txn.cardId,
// // // // //         transaction,
// // // // //       );
// // // // //       if (!card) throw new NotFoundError("Card not found");

// // // // //       const amountMain = parseFloat(txn.amountMain);
// // // // //       const amountBonus = parseFloat(txn.amountBonus);
// // // // //       const newMainBalance = (
// // // // //         parseFloat(card.mainBalance) - amountMain
// // // // //       ).toFixed(2);
// // // // //       const newBonusBalance = (
// // // // //         parseFloat(card.bonusBalance) - amountBonus
// // // // //       ).toFixed(2);

// // // // //       await card.update(
// // // // //         { mainBalance: newMainBalance, bonusBalance: newBonusBalance },
// // // // //         { transaction },
// // // // //       );

// // // // //       await walletTransactionRepository.updateForTenant(
// // // // //         creator.tenantId,
// // // // //         txn.id,
// // // // //         {
// // // // //           isReversed: true,
// // // // //           reversedAt: new Date(),
// // // // //           reversedBy: creator.userId,
// // // // //           reversalReason: data.reason,
// // // // //           reversalRemarks: data.remarks ?? null,
// // // // //         } as any,
// // // // //         { transaction },
// // // // //       );

// // // // //       await walletTransactionRepository.createWithinTransaction(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           cardId: txn.cardId,
// // // // //           locationId: txn.locationId,
// // // // //           cashierId: creator.userId,
// // // // //           type: "reversal",
// // // // //           amountMain: (-amountMain).toFixed(2),
// // // // //           amountBonus: (-amountBonus).toFixed(2),
// // // // //           amountTickets: 0,
// // // // //           discountPct: "0.00",
// // // // //           finalAmount: (amountMain + amountBonus).toFixed(2),
// // // // //           paymentMode: null,
// // // // //           packageId: txn.packageId ?? null,
// // // // //           referenceId: `reversal-${txn.id}-${Date.now()}`,
// // // // //           balanceAfterMain: newMainBalance,
// // // // //           balanceAfterBonus: newBonusBalance,
// // // // //           balanceAfterTickets: card.ticketBalance,
// // // // //         },
// // // // //         transaction,
// // // // //       );

// // // // //       return {
// // // // //         transactionId: txn.id,
// // // // //         reversed: true,
// // // // //         newMainBalance,
// // // // //         newBonusBalance,
// // // // //       };
// // // // //     });
// // // // //   }

// // // // //   private async assertLocationAllowed(
// // // // //     creator: CreatorContext,
// // // // //     locationId: string,
// // // // //   ) {
// // // // //     if (
// // // // //       creator.role !== "tenant_super_admin" &&
// // // // //       !creator.locationIds.includes(locationId)
// // // // //     ) {
// // // // //       throw new ForbiddenError("You can only issue cards at your own branch");
// // // // //     }
// // // // //   }

// // // // //   private defaultExpireDate(): string {
// // // // //     const date = new Date();
// // // // //     date.setFullYear(date.getFullYear() + 1);
// // // // //     return date.toISOString().slice(0, 10);
// // // // //   }

// // // // //   private toSummary(card: Card) {
// // // // //     return {
// // // // //       id: card.id,
// // // // //       customerId: card.customerId,
// // // // //       rfidUid: card.rfidUid,
// // // // //       mainBalance: card.mainBalance,
// // // // //       bonusBalance: card.bonusBalance,
// // // // //       ticketBalance: card.ticketBalance,
// // // // //       status: card.status,
// // // // //       expireDate: card.expireDate,
// // // // //       lastPunchAt: card.lastPunchAt,
// // // // //     };
// // // // //   }

// // // // //   private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
// // // // //     const [customer, location] = await Promise.all([
// // // // //       card.customerId
// // // // //         ? customerRepository.findByIdForTenant(tenantId, card.customerId)
// // // // //         : Promise.resolve(null),
// // // // //       locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
// // // // //     ]);

// // // // //     return {
// // // // //       ...this.toSummary(card),
// // // // //       customerName: customer?.name ?? null,
// // // // //       customerPhone: customer?.phone ?? null,
// // // // //       locationId: card.issuedLocationId,
// // // // //       locationName: location?.name ?? null,
// // // // //     };
// // // // //   }
// // // // // }

// // // // // export default new CardService();

// // // // import sequelize from "../db/models/sequelize";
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
// // // // import {
// // // //   BadRequestError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // // } from "../utils/errors/app.error";
// // // // import Card from "../db/models/card";

// // // // const locationRepository = new LocationRepository();
// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // class CardService {
// // // //   async lookupByRfid(tenantId: string, rfidUid: string) {
// // // //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// // // //     if (!card) {
// // // //       throw new NotFoundError("No card registered for this RFID yet");
// // // //     }
// // // //     return this.enrichWithCustomerAndLocation(tenantId, card);
// // // //   }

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
// // // //           legacyGuid: null,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       let feeTransactionId: string | null = null;
// // // //       if (feeAmount > 0) {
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

// // // //       return newCard;
// // // //     });

// // // //     return this.enrichWithCustomerAndLocation(creator.tenantId, result);
// // // //   }

// // // //   // UPDATED - the bill number is now generated BEFORE the wallet
// // // //   // transaction row is created, so it can be saved directly INTO that
// // // //   // row (receiptNumber field) instead of only ever being returned once
// // // //   // in the API response and then lost. This is what makes reprinting a
// // // //   // past transaction show its real, original bill number rather than
// // // //   // nothing at all.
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

// // // //       const result = await sequelize.transaction(async (transaction) => {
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

// // // //         await cardRepository.updateForTenant(
// // // //           creator.tenantId,
// // // //           existingCard.id,
// // // //           {
// // // //             customerId: customer.id,
// // // //             issuedLocationId: data.locationId,
// // // //             mainBalance: initialMain.toFixed(2),
// // // //             bonusBalance: initialBonus.toFixed(2),
// // // //             expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // //             status: "active",
// // // //           } as any,
// // // //           { transaction },
// // // //         );

// // // //         if (hasInitialBalance) {
// // // //           const tx = await walletTransactionRepository.createWithinTransaction(
// // // //             creator.tenantId,
// // // //             {
// // // //               cardId: existingCard.id,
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

// // // //         return { customer };
// // // //       });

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

// // // //     const result = await sequelize.transaction(async (transaction) => {
// // // //       const customer = await customerRepository.createForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           locationId: data.locationId,
// // // //           name: data.name,
// // // //           phone: data.phone,
// // // //           email: data.email ?? null,
// // // //           dob: data.dob ?? null,
// // // //           createdBy: creator.userId,
// // // //           legacyGuid: null,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       const card = await cardRepository.createForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           customerId: customer.id,
// // // //           issuedLocationId: data.locationId,
// // // //           rfidUid: data.rfidUid,
// // // //           expireDate: data.expireDate ?? this.defaultExpireDate(),
// // // //           mainBalance: initialMain.toFixed(2),
// // // //           bonusBalance: initialBonus.toFixed(2),
// // // //           legacyGuid: null,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       if (hasInitialBalance) {
// // // //         const tx = await walletTransactionRepository.createWithinTransaction(
// // // //           creator.tenantId,
// // // //           {
// // // //             cardId: card.id,
// // // //             locationId: data.locationId,
// // // //             cashierId: creator.userId,
// // // //             type: "recharge",
// // // //             amountMain: initialMain.toFixed(2),
// // // //             amountBonus: initialBonus.toFixed(2),
// // // //             amountTickets: 0,
// // // //             discountPct: "0.00",
// // // //             finalAmount: initialMain.toFixed(2),
// // // //             paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // // //             packageId: null,
// // // //             referenceId,
// // // //             balanceAfterMain: initialMain.toFixed(2),
// // // //             balanceAfterBonus: initialBonus.toFixed(2),
// // // //             balanceAfterTickets: 0,
// // // //           },
// // // //           transaction,
// // // //         );
// // // //         if (data.splits) {
// // // //           await paymentSplitRepository.createManyWithinTransaction(
// // // //             creator.tenantId,
// // // //             tx.id,
// // // //             data.splits,
// // // //             transaction,
// // // //           );
// // // //         }
// // // //       }

// // // //       return { customer, card };
// // // //     });

// // // //     return {
// // // //       customer: {
// // // //         id: result.customer.id,
// // // //         name: result.customer.name,
// // // //         phone: result.customer.phone,
// // // //       },
// // // //       card: this.toSummary(result.card),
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
// // // //       );
// // // //       if (!txn) throw new NotFoundError("Transaction not found");
// // // //       if ((txn as any).isReversed)
// // // //         throw new BadRequestError("This transaction has already been reversed");

// // // //       const latest = await walletTransactionRepository.findLatestForCard(
// // // //         creator.tenantId,
// // // //         txn.cardId,
// // // //       );
// // // //       if (!latest || latest.id !== txn.id) {
// // // //         throw new BadRequestError(
// // // //           "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
// // // //         );
// // // //       }

// // // //       const card = await cardRepository.findByIdForUpdate(
// // // //         creator.tenantId,
// // // //         txn.cardId,
// // // //         transaction,
// // // //       );
// // // //       if (!card) throw new NotFoundError("Card not found");

// // // //       const amountMain = parseFloat(txn.amountMain);
// // // //       const amountBonus = parseFloat(txn.amountBonus);
// // // //       const newMainBalance = (
// // // //         parseFloat(card.mainBalance) - amountMain
// // // //       ).toFixed(2);
// // // //       const newBonusBalance = (
// // // //         parseFloat(card.bonusBalance) - amountBonus
// // // //       ).toFixed(2);

// // // //       await card.update(
// // // //         { mainBalance: newMainBalance, bonusBalance: newBonusBalance },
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
// // // //           amountMain: (-amountMain).toFixed(2),
// // // //           amountBonus: (-amountBonus).toFixed(2),
// // // //           amountTickets: 0,
// // // //           discountPct: "0.00",
// // // //           finalAmount: (amountMain + amountBonus).toFixed(2),
// // // //           paymentMode: null,
// // // //           packageId: txn.packageId ?? null,
// // // //           referenceId: `reversal-${txn.id}-${Date.now()}`,
// // // //           balanceAfterMain: newMainBalance,
// // // //           balanceAfterBonus: newBonusBalance,
// // // //           balanceAfterTickets: card.ticketBalance,
// // // //         },
// // // //         transaction,
// // // //       );

// // // //       return {
// // // //         transactionId: txn.id,
// // // //         reversed: true,
// // // //         newMainBalance,
// // // //         newBonusBalance,
// // // //       };
// // // //     });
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
// // // //       locationId: card.issuedLocationId,
// // // //       locationName: location?.name ?? null,
// // // //     };
// // // //   }
// // // // }

// // // // export default new CardService();

// // // import sequelize from "../db/models/sequelize";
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
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Card from "../db/models/card";

// // // const locationRepository = new LocationRepository();
// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // class CardService {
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

// // //     const card = await cardRepository.createForTenant(creator.tenantId, {
// // //       customerId: data.customerId,
// // //       issuedLocationId: data.locationId,
// // //       rfidUid: data.rfidUid,
// // //       expireDate: data.expireDate ?? this.defaultExpireDate(),
// // //       mainBalance: String(data.initialMainAmount ?? 0),
// // //       bonusBalance: String(data.initialBonusAmount ?? 0),
// // //       legacyGuid: null,
// // //     } as any);

// // //     return this.toSummary(card);
// // //   }

// // //   // UPDATED - now generates a bill number whenever a real fee is
// // //   // actually being collected, saved directly onto that wallet_transactions
// // //   // row. A waived (₹0) fee creates no transaction row at all, so there's
// // //   // deliberately no number generated - nothing real to print or reprint.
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

// // //       await cardRepository.updateForTenant(
// // //         creator.tenantId,
// // //         oldCard.id,
// // //         {
// // //           status: "lost",
// // //           mainBalance: "0.00",
// // //           bonusBalance: "0.00",
// // //           ticketBalance: 0,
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
// // //           expireDate: oldCard.expireDate,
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
// // //     // NEW - surfaced so the frontend can immediately print a receipt
// // //     // right after a successful reissue, same pattern as recharge().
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

// // //   async getTransactionHistory(tenantId: string, cardId: string) {
// // //     const txs = await walletTransactionRepository.findByCardForTenant(
// // //       tenantId,
// // //       cardId,
// // //     );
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
// // //     return results;
// // //   }

// // //   // UPDATED - both branches (an unassigned card already in the system,
// // //   // or a brand-new card) now generate a bill number whenever an opening
// // //   // balance is actually being collected. No balance = no transaction
// // //   // row = no number, same principle as everywhere else.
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

// // //       const result = await sequelize.transaction(async (transaction) => {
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

// // //         await cardRepository.updateForTenant(
// // //           creator.tenantId,
// // //           existingCard.id,
// // //           {
// // //             customerId: customer.id,
// // //             issuedLocationId: data.locationId,
// // //             mainBalance: initialMain.toFixed(2),
// // //             bonusBalance: initialBonus.toFixed(2),
// // //             expireDate: data.expireDate ?? this.defaultExpireDate(),
// // //             status: "active",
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
// // //               cardId: existingCard.id,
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

// // //         return { customer, receiptNumber };
// // //       });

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

// // //     const result = await sequelize.transaction(async (transaction) => {
// // //       const customer = await customerRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           locationId: data.locationId,
// // //           name: data.name,
// // //           phone: data.phone,
// // //           email: data.email ?? null,
// // //           dob: data.dob ?? null,
// // //           createdBy: creator.userId,
// // //           legacyGuid: null,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       const card = await cardRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           customerId: customer.id,
// // //           issuedLocationId: data.locationId,
// // //           rfidUid: data.rfidUid,
// // //           expireDate: data.expireDate ?? this.defaultExpireDate(),
// // //           mainBalance: initialMain.toFixed(2),
// // //           bonusBalance: initialBonus.toFixed(2),
// // //           legacyGuid: null,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       let receiptNumber: string | null = null;
// // //       if (hasInitialBalance) {
// // //         receiptNumber =
// // //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// // //             creator.tenantId,
// // //             data.locationId,
// // //             transaction,
// // //           );

// // //         const tx = await walletTransactionRepository.createWithinTransaction(
// // //           creator.tenantId,
// // //           {
// // //             cardId: card.id,
// // //             locationId: data.locationId,
// // //             cashierId: creator.userId,
// // //             type: "recharge",
// // //             amountMain: initialMain.toFixed(2),
// // //             amountBonus: initialBonus.toFixed(2),
// // //             amountTickets: 0,
// // //             discountPct: "0.00",
// // //             finalAmount: initialMain.toFixed(2),
// // //             paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// // //             packageId: null,
// // //             referenceId,
// // //             receiptNumber,
// // //             balanceAfterMain: initialMain.toFixed(2),
// // //             balanceAfterBonus: initialBonus.toFixed(2),
// // //             balanceAfterTickets: 0,
// // //           },
// // //           transaction,
// // //         );
// // //         if (data.splits) {
// // //           await paymentSplitRepository.createManyWithinTransaction(
// // //             creator.tenantId,
// // //             tx.id,
// // //             data.splits,
// // //             transaction,
// // //           );
// // //         }
// // //       }

// // //       return { customer, card, receiptNumber };
// // //     });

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
// // //       );
// // //       if (!txn) throw new NotFoundError("Transaction not found");
// // //       if ((txn as any).isReversed)
// // //         throw new BadRequestError("This transaction has already been reversed");

// // //       const latest = await walletTransactionRepository.findLatestForCard(
// // //         creator.tenantId,
// // //         txn.cardId,
// // //       );
// // //       if (!latest || latest.id !== txn.id) {
// // //         throw new BadRequestError(
// // //           "This isn't the card's most recent transaction anymore - it can't be safely reversed without affecting activity that happened after it.",
// // //         );
// // //       }

// // //       const card = await cardRepository.findByIdForUpdate(
// // //         creator.tenantId,
// // //         txn.cardId,
// // //         transaction,
// // //       );
// // //       if (!card) throw new NotFoundError("Card not found");

// // //       const amountMain = parseFloat(txn.amountMain);
// // //       const amountBonus = parseFloat(txn.amountBonus);
// // //       const newMainBalance = (
// // //         parseFloat(card.mainBalance) - amountMain
// // //       ).toFixed(2);
// // //       const newBonusBalance = (
// // //         parseFloat(card.bonusBalance) - amountBonus
// // //       ).toFixed(2);

// // //       await card.update(
// // //         { mainBalance: newMainBalance, bonusBalance: newBonusBalance },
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
// // //           amountMain: (-amountMain).toFixed(2),
// // //           amountBonus: (-amountBonus).toFixed(2),
// // //           amountTickets: 0,
// // //           discountPct: "0.00",
// // //           finalAmount: (amountMain + amountBonus).toFixed(2),
// // //           paymentMode: null,
// // //           packageId: txn.packageId ?? null,
// // //           referenceId: `reversal-${txn.id}-${Date.now()}`,
// // //           balanceAfterMain: newMainBalance,
// // //           balanceAfterBonus: newBonusBalance,
// // //           balanceAfterTickets: card.ticketBalance,
// // //         },
// // //         transaction,
// // //       );

// // //       return {
// // //         transactionId: txn.id,
// // //         reversed: true,
// // //         newMainBalance,
// // //         newBonusBalance,
// // //       };
// // //     });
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
// // //       locationId: card.issuedLocationId,
// // //       locationName: location?.name ?? null,
// // //     };
// // //   }
// // // }

// // // export default new CardService();

// // import sequelize from "../db/models/sequelize";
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

// // const locationRepository = new LocationRepository();
// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class CardService {
// //   // Transaction types that ADDED value to the card. Reversing one of these
// //   // subtracts; reversing anything else (a deduct, a ticket_redeem) hands
// //   // the value back. ticket_redeem is deliberately excluded, so reversing a
// //   // redemption gives the tickets back to the customer. reissue_fee sits in
// //   // neither bucket in practice, since its amountMain/amountBonus are
// //   // always "0.00" - the fee is collected externally, not from card
// //   // balance, so a reversal correctly leaves balances untouched either way.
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

// //     const card = await cardRepository.createForTenant(creator.tenantId, {
// //       customerId: data.customerId,
// //       issuedLocationId: data.locationId,
// //       rfidUid: data.rfidUid,
// //       expireDate: data.expireDate ?? this.defaultExpireDate(),
// //       mainBalance: String(data.initialMainAmount ?? 0),
// //       bonusBalance: String(data.initialBonusAmount ?? 0),
// //       legacyGuid: null,
// //     } as any);

// //     return this.toSummary(card);
// //   }

// //   // Generates a bill number whenever a real fee is actually being
// //   // collected, saved directly onto that wallet_transactions row. A waived
// //   // (₹0) fee creates no transaction row at all, so there's deliberately no
// //   // number generated - nothing real to print or reprint.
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

// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         oldCard.id,
// //         {
// //           status: "lost",
// //           mainBalance: "0.00",
// //           bonusBalance: "0.00",
// //           ticketBalance: 0,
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
// //           expireDate: oldCard.expireDate,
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

// //   async getTransactionHistory(tenantId: string, cardId: string) {
// //     const txs = await walletTransactionRepository.findByCardForTenant(
// //       tenantId,
// //       cardId,
// //     );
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
// //     return results;
// //   }

// //   // Both branches (an unassigned card already in the system, or a
// //   // brand-new card) generate a bill number whenever an opening balance is
// //   // actually being collected. No balance = no transaction row = no
// //   // number, same principle as everywhere else.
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

// //       const result = await sequelize.transaction(async (transaction) => {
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

// //         await cardRepository.updateForTenant(
// //           creator.tenantId,
// //           existingCard.id,
// //           {
// //             customerId: customer.id,
// //             issuedLocationId: data.locationId,
// //             mainBalance: initialMain.toFixed(2),
// //             bonusBalance: initialBonus.toFixed(2),
// //             expireDate: data.expireDate ?? this.defaultExpireDate(),
// //             status: "active",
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
// //               cardId: existingCard.id,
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

// //         return { customer, receiptNumber };
// //       });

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

// //     const result = await sequelize.transaction(async (transaction) => {
// //       const customer = await customerRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           locationId: data.locationId,
// //           name: data.name,
// //           phone: data.phone,
// //           email: data.email ?? null,
// //           dob: data.dob ?? null,
// //           createdBy: creator.userId,
// //           legacyGuid: null,
// //         } as any,
// //         { transaction },
// //       );

// //       const card = await cardRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           customerId: customer.id,
// //           issuedLocationId: data.locationId,
// //           rfidUid: data.rfidUid,
// //           expireDate: data.expireDate ?? this.defaultExpireDate(),
// //           mainBalance: initialMain.toFixed(2),
// //           bonusBalance: initialBonus.toFixed(2),
// //           legacyGuid: null,
// //         } as any,
// //         { transaction },
// //       );

// //       let receiptNumber: string | null = null;
// //       if (hasInitialBalance) {
// //         receiptNumber =
// //           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //             creator.tenantId,
// //             data.locationId,
// //             transaction,
// //           );

// //         const tx = await walletTransactionRepository.createWithinTransaction(
// //           creator.tenantId,
// //           {
// //             cardId: card.id,
// //             locationId: data.locationId,
// //             cashierId: creator.userId,
// //             type: "recharge",
// //             amountMain: initialMain.toFixed(2),
// //             amountBonus: initialBonus.toFixed(2),
// //             amountTickets: 0,
// //             discountPct: "0.00",
// //             finalAmount: initialMain.toFixed(2),
// //             paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// //             packageId: null,
// //             referenceId,
// //             receiptNumber,
// //             balanceAfterMain: initialMain.toFixed(2),
// //             balanceAfterBonus: initialBonus.toFixed(2),
// //             balanceAfterTickets: 0,
// //           },
// //           transaction,
// //         );
// //         if (data.splits) {
// //           await paymentSplitRepository.createManyWithinTransaction(
// //             creator.tenantId,
// //             tx.id,
// //             data.splits,
// //             transaction,
// //           );
// //         }
// //       }

// //       return { customer, card, receiptNumber };
// //     });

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
// //         } as any,
// //         { transaction },
// //       );

// //       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
// //     });
// //   }

// //   // FIXED - two bugs from the previous version:
// //   //   1. Balance change always SUBTRACTED regardless of transaction type,
// //   //      which double-charged a customer whenever a 'deduct' (or, now,
// //   //      a 'ticket_redeem') was reversed. CREDIT_TYPES now decides the
// //   //      sign correctly per type.
// //   //   2. ticketBalance was never touched at all, so reversing a
// //   //      ticket_credit or ticket_redeem silently did nothing to tickets.
// //   // Also locks the card BEFORE the "still the latest?" check, so two
// //   // reversal requests on the same card can't both pass it, and blocks a
// //   // reversal chain (a 'reversal' row can't itself be reversed).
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

// //       // Row lock here, before the "latest?" check - if this repository's
// //       // findLatestForCard is later updated to accept the transaction too,
// //       // pass it there as well for full protection; the card lock alone
// //       // already serializes concurrent reversals on the same card, since
// //       // both requests contend for this same row before either proceeds.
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
// //           // The original event's actual value (post-discount for a
// //           // recharge, or 0 for a pure ticket movement) - not just
// //           // amountMain + amountBonus, which would misrepresent a
// //           // discounted recharge and would always read 0 for tickets.
// //           finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
// //           paymentMode: null,
// //           packageId: txn.packageId ?? null,
// //           // Deterministic, not time-suffixed - a transaction can only ever
// //           // be reversed once (isReversed guards that), so this stays a
// //           // stable, inspectable reference rather than a random one.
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

// //   // ============================================================
// //   // Add Tickets - staff crediting tickets a customer won on the machines.
// //   // Not a monetary transaction (amountMain/amountBonus stay "0.00"), so no
// //   // receipt number is generated - same principle as everywhere else in
// //   // this file: no money/paperwork involved, no bill number needed.
// //   // ============================================================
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
// //           balanceAfterMain: card.mainBalance,
// //           balanceAfterBonus: card.bonusBalance,
// //           balanceAfterTickets: newTicketBalance,
// //         },
// //         transaction,
// //       );

// //       return { card, tx, newTicketBalance };
// //     });

// //     return {
// //       transactionId: result.tx.id,
// //       cardId: result.card.id,
// //       rfidUid: result.card.rfidUid,
// //       ticketsAdded: data.amountTickets,
// //       newTicketBalance: result.newTicketBalance,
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
// //       locationId: card.issuedLocationId,
// //       locationName: location?.name ?? null,
// //     };
// //   }
// // }

// // export default new CardService();

// import sequelize from "../db/models/sequelize";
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

// const locationRepository = new LocationRepository();
// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class CardService {
//   // Transaction types that ADD value to the card. Reversing one of these
//   // subtracts; reversing anything else (a deduct, a ticket_redeem) hands
//   // the value back. ticket_redeem is deliberately excluded, so reversing a
//   // redemption gives the tickets back. reissue_fee always has
//   // amountMain/amountBonus/amountTickets = 0, so it's a safe no-op either
//   // way it's classified.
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

//     const card = await cardRepository.createForTenant(creator.tenantId, {
//       customerId: data.customerId,
//       issuedLocationId: data.locationId,
//       rfidUid: data.rfidUid,
//       expireDate: data.expireDate ?? this.defaultExpireDate(),
//       mainBalance: String(data.initialMainAmount ?? 0),
//       bonusBalance: String(data.initialBonusAmount ?? 0),
//       legacyGuid: null,
//     } as any);

//     return this.toSummary(card);
//   }

//   async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
//     await this.assertLocationAllowed(creator, data.locationId);

//     const rfidTaken = await cardRepository.isRfidTaken(
//       creator.tenantId,
//       data.newRfidUid,
//     );
//     if (rfidTaken) {
//       throw new ConflictError(
//         `RFID "${data.newRfidUid}" is already registered to a card`,
//       );
//     }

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

//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         oldCard.id,
//         {
//           status: "lost",
//           mainBalance: "0.00",
//           bonusBalance: "0.00",
//           ticketBalance: 0,
//         } as any,
//         { transaction },
//       );

//       const newCard = await cardRepository.createForTenant(
//         creator.tenantId,
//         {
//           customerId: oldCard.customerId,
//           issuedLocationId: data.locationId,
//           rfidUid: data.newRfidUid,
//           mainBalance: carryOverMain,
//           bonusBalance: carryOverBonus,
//           ticketBalance: carryOverTickets,
//           expireDate: oldCard.expireDate,
//           legacyGuid: null,
//         } as any,
//         { transaction },
//       );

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

//   async getTransactionHistory(tenantId: string, cardId: string) {
//     const txs = await walletTransactionRepository.findByCardForTenant(
//       tenantId,
//       cardId,
//     );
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
//     return results;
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

//       const result = await sequelize.transaction(async (transaction) => {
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

//         await cardRepository.updateForTenant(
//           creator.tenantId,
//           existingCard.id,
//           {
//             customerId: customer.id,
//             issuedLocationId: data.locationId,
//             mainBalance: initialMain.toFixed(2),
//             bonusBalance: initialBonus.toFixed(2),
//             expireDate: data.expireDate ?? this.defaultExpireDate(),
//             status: "active",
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
//               cardId: existingCard.id,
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

//         return { customer, receiptNumber };
//       });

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

//     const result = await sequelize.transaction(async (transaction) => {
//       const customer = await customerRepository.createForTenant(
//         creator.tenantId,
//         {
//           locationId: data.locationId,
//           name: data.name,
//           phone: data.phone,
//           email: data.email ?? null,
//           dob: data.dob ?? null,
//           createdBy: creator.userId,
//           legacyGuid: null,
//         } as any,
//         { transaction },
//       );

//       const card = await cardRepository.createForTenant(
//         creator.tenantId,
//         {
//           customerId: customer.id,
//           issuedLocationId: data.locationId,
//           rfidUid: data.rfidUid,
//           expireDate: data.expireDate ?? this.defaultExpireDate(),
//           mainBalance: initialMain.toFixed(2),
//           bonusBalance: initialBonus.toFixed(2),
//           legacyGuid: null,
//         } as any,
//         { transaction },
//       );

//       let receiptNumber: string | null = null;
//       if (hasInitialBalance) {
//         receiptNumber =
//           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//             creator.tenantId,
//             data.locationId,
//             transaction,
//           );

//         const tx = await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           {
//             cardId: card.id,
//             locationId: data.locationId,
//             cashierId: creator.userId,
//             type: "recharge",
//             amountMain: initialMain.toFixed(2),
//             amountBonus: initialBonus.toFixed(2),
//             amountTickets: 0,
//             discountPct: "0.00",
//             finalAmount: initialMain.toFixed(2),
//             paymentMode: data.splits ? "MIXED" : data.paymentMode!,
//             packageId: null,
//             referenceId,
//             receiptNumber,
//             balanceAfterMain: initialMain.toFixed(2),
//             balanceAfterBonus: initialBonus.toFixed(2),
//             balanceAfterTickets: 0,
//           },
//           transaction,
//         );
//         if (data.splits) {
//           await paymentSplitRepository.createManyWithinTransaction(
//             creator.tenantId,
//             tx.id,
//             data.splits,
//             transaction,
//           );
//         }
//       }

//       return { customer, card, receiptNumber };
//     });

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
//         } as any,
//         { transaction },
//       );

//       return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
//     });
//   }

//   // FIXED - the deployed version had three bugs:
//   //   1. Always SUBTRACTED regardless of transaction type, which
//   //      double-charged a customer whenever a 'deduct' (or a
//   //      'ticket_redeem') was reversed. CREDIT_TYPES now decides sign.
//   //   2. card.ticketBalance was never touched at all, and the reversal
//   //      row always wrote amountTickets: 0 - so reversing a ticket_credit
//   //      or ticket_redeem visibly did nothing and showed "0" tickets.
//   //   3. finalAmount was computed as amountMain + amountBonus, which is
//   //      always 0.00 for a pure ticket movement - now uses the ORIGINAL
//   //      transaction's own finalAmount instead.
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

//   // ============================================================
//   // Add Tickets - staff crediting tickets a customer won on the machines.
//   // Generates a receiptNumber even though no money moves, so the counter
//   // can hand the customer a printed slip and the row is reprintable later.
//   // ============================================================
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
//       locationId: card.issuedLocationId,
//       locationName: location?.name ?? null,
//     };
//   }
// }

// export default new CardService();
import sequelize from "../db/models/sequelize";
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
import { ResetCardDTO, ReverseTransactionDTO } from "../dto/cardReset.dto";
import { AddTicketsDTO } from "../dto/ticket.dto";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Card from "../db/models/card";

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
      legacyGuid: null,
    } as any);

    return this.toSummary(card);
  }

  async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
    await this.assertLocationAllowed(creator, data.locationId);

    const rfidTaken = await cardRepository.isRfidTaken(
      creator.tenantId,
      data.newRfidUid,
    );
    if (rfidTaken) {
      throw new ConflictError(
        `RFID "${data.newRfidUid}" is already registered to a card`,
      );
    }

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

      await cardRepository.updateForTenant(
        creator.tenantId,
        oldCard.id,
        {
          status: "lost",
          mainBalance: "0.00",
          bonusBalance: "0.00",
          ticketBalance: 0,
        } as any,
        { transaction },
      );

      // FIXED - same gap: this new card carries customerId:
      // oldCard.customerId from the moment it's created - it was
      // silently landing as "unassigned" because status was never set
      // explicitly, which is exactly the bug you hit.
      const newCard = await cardRepository.createForTenant(
        creator.tenantId,
        {
          customerId: oldCard.customerId,
          issuedLocationId: data.locationId,
          rfidUid: data.newRfidUid,
          mainBalance: carryOverMain,
          bonusBalance: carryOverBonus,
          ticketBalance: carryOverTickets,
          expireDate: oldCard.expireDate,
          status: "active",
          legacyGuid: null,
        } as any,
        { transaction },
      );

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

  async getTransactionHistory(tenantId: string, cardId: string) {
    const txs = await walletTransactionRepository.findByCardForTenant(
      tenantId,
      cardId,
    );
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
    return results;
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

      const result = await sequelize.transaction(async (transaction) => {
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
      });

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

    const result = await sequelize.transaction(async (transaction) => {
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
    });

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
        } as any,
        { transaction },
      );

      return { cardId: card.id, rfidUid: card.rfidUid, status: "unassigned" };
    });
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
      locationId: card.issuedLocationId,
      locationName: location?.name ?? null,
    };
  }
}

export default new CardService();
