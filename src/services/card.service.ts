// // import sequelize from "../db/models/sequelize";
// // import { v4 as uuidv4 } from "uuid";
// // import cardRepository from "../repositories/card.repository";
// // import customerRepository from "../repositories/customer.repository";
// // import {LocationRepository} from "../repositories/location.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import packageRepository from "../repositories/package.repository";
// // import {
// //   IssueCardDTO,
// //   RegisterCustomerWithCardDTO,
// //   ReissueCardDTO,
// // } from "../dto/card.dto";
// // import { RechargeCardDTO } from "../dto/wallet.dto";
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
// //   // The lookup the frontend calls right after a tap auto-fills the RFID
// //   // field - answers "does this card already exist" so the UI knows
// //   // whether to show the customer's balance or the registration form.
// //   async lookupByRfid(tenantId: string, rfidUid: string) {
// //     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
// //     if (!card) {
// //       throw new NotFoundError("No card registered for this RFID yet");
// //     }
// //     return this.toSummary(card);
// //   }

// //   // Issue an additional/replacement card to a customer who already exists.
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

// //   // Replaces a lost card - locks the old card row, moves its balance and
// //   // points to a brand new card, and marks the old one "lost", all inside
// //   // one transaction. The customer never loses money to a misplaced card.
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

// //     const result = await sequelize.transaction(async (transaction) => {
// //       // Row-locked read - stops a recharge or deduction from landing on
// //       // this card between the read here and the update below.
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

// //       const carryOverMain = oldCard.mainBalance;
// //       const carryOverBonus = oldCard.bonusBalance;
// //       const carryOverPoints = oldCard.points;

// //       await cardRepository.updateForTenant(
// //         creator.tenantId,
// //         oldCard.id,
// //         {
// //           status: "lost",
// //           mainBalance: "0.00",
// //           bonusBalance: "0.00",
// //           points: 0,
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
// //           points: carryOverPoints,
// //           expireDate: oldCard.expireDate,
// //           legacyGuid: null,
// //         } as any,
// //         { transaction },
// //       );

// //       return newCard;
// //     });

// //     return this.toSummary(result);
// //   }

// //   // THE core money-safety method. Row-locks the card, computes the
// //   // discounted final amount, updates both balances, and writes an
// //   // immutable ledger row - all in one transaction. Idempotent via
// //   // referenceId: replaying the exact same request never double-charges.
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

// //     const result = await sequelize.transaction(async (transaction) => {
// //       // Row lock - if two recharges hit this same card at once (two
// //       // terminals, unlikely but possible), the second one WAITS for the
// //       // first to fully commit before reading the balance, instead of
// //       // both reading the same stale number and one silently overwriting.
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

// //       const amountMain = data.amountMain;
// //       const amountBonus = data.amountBonus ?? 0;
// //       const discountPct = data.discountPct ?? 0;
// //       // Discount applies only to the cash amount, never to bonus credit -
// //       // matches the confirmed behavior in the screenshots (bonus wasn't
// //       // affected when Discount % was 0, and bonus is "free" credit anyway).
// //       const finalAmount = Number(
// //         (amountMain * (1 - discountPct / 100)).toFixed(2),
// //       );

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

// //       const tx = await walletTransactionRepository.createWithinTransaction(
// //         creator.tenantId,
// //         {
// //           cardId,
// //           locationId: data.locationId,
// //           cashierId: creator.userId,
// //           type: "recharge",
// //           amountMain: amountMain.toFixed(2),
// //           amountBonus: amountBonus.toFixed(2),
// //           discountPct: discountPct.toFixed(2),
// //           finalAmount: finalAmount.toFixed(2),
// //           paymentMode: data.paymentMode,
// //           packageId: data.packageId ?? null,
// //           referenceId,
// //           balanceAfterMain: newMainBalance.toFixed(2),
// //           balanceAfterBonus: newBonusBalance.toFixed(2),
// //         },
// //         transaction,
// //       );

// //       return { card, tx };
// //     });

// //     return {
// //       transactionId: result.tx.id,
// //       finalAmount: result.tx.finalAmount,
// //       newMainBalance: result.tx.balanceAfterMain,
// //       newBonusBalance: result.tx.balanceAfterBonus,
// //     };
// //   }

// //   async getTransactionHistory(tenantId: string, cardId: string) {
// //     return walletTransactionRepository.findByCardForTenant(tenantId, cardId);
// //   }

// //   // The everyday flow - customer AND card are created together, inside a
// //   // single database transaction. If anything fails (duplicate RFID,
// //   // invalid location), NEITHER row is left behind - there's no such
// //   // thing as a customer with no card or a card with no owner as a
// //   // result of this method. Also accepts an optional first recharge
// //   // (initialMainAmount / initialBonusAmount) and expiry, matching the
// //   // old software's "fill details, pick a quick-payment tile, submit" flow.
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
// //           mainBalance: String(data.initialMainAmount ?? 0),
// //           bonusBalance: String(data.initialBonusAmount ?? 0),
// //           legacyGuid: null,
// //         } as any,
// //         { transaction },
// //       );

// //       return { customer, card };
// //     });

// //     return {
// //       customer: {
// //         id: result.customer.id,
// //         name: result.customer.name,
// //         phone: result.customer.phone,
// //       },
// //       card: this.toSummary(result.card),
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

// //   // Matches the "05-Jul-2026 created -> 05-Jul-2027 expires" pattern from
// //   // the old software's screenshots - defaults to 1 year from today when
// //   // the caller doesn't specify an expiry explicitly.
// //   private defaultExpireDate(): string {
// //     const date = new Date();
// //     date.setFullYear(date.getFullYear() + 1);
// //     return date.toISOString().slice(0, 10); // YYYY-MM-DD
// //   }

// //   private toSummary(card: Card) {
// //     return {
// //       id: card.id,
// //       customerId: card.customerId,
// //       rfidUid: card.rfidUid,
// //       mainBalance: card.mainBalance,
// //       bonusBalance: card.bonusBalance,
// //       points: card.points,
// //       status: card.status,
// //       expireDate: card.expireDate,
// //       lastPunchAt: card.lastPunchAt,
// //     };
// //   }
// // }

// // export default new CardService();

// import sequelize from "../db/models/sequelize";
// import { v4 as uuidv4 } from "uuid";
// import cardRepository from "../repositories/card.repository";
// import customerRepository from "../repositories/customer.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import packageRepository from "../repositories/package.repository";
// import {
//   IssueCardDTO,
//   RegisterCustomerWithCardDTO,
//   ReissueCardDTO,
// } from "../dto/card.dto";
// import { RechargeCardDTO } from "../dto/wallet.dto";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Card from "../db/models/card";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }
// const locationRepository = new LocationRepository();

// class CardService {
//   // The lookup the frontend calls right after a tap auto-fills the RFID
//   // field - answers "does this card already exist" so the UI knows
//   // whether to show the customer's balance or the registration form.
//   // Enriched with the customer's name/phone and the branch that issued
//   // the card - a cashier looking at a tap needs to know WHO this is and
//   // WHERE they're from, not just a balance number attached to a UID.
//   async lookupByRfid(tenantId: string, rfidUid: string) {
//     const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
//     if (!card) {
//       throw new NotFoundError("No card registered for this RFID yet");
//     }

//     const [customer, location] = await Promise.all([
//       customerRepository.findByIdForTenant(tenantId, card.customerId),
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

//   // Issue an additional/replacement card to a customer who already exists.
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

//   // Replaces a lost card - locks the old card row, moves its balance and
//   // points to a brand new card, and marks the old one "lost", all inside
//   // one transaction. The customer never loses money to a misplaced card.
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

//     const result = await sequelize.transaction(async (transaction) => {
//       // Row-locked read - stops a recharge or deduction from landing on
//       // this card between the read here and the update below.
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

//       const carryOverMain = oldCard.mainBalance;
//       const carryOverBonus = oldCard.bonusBalance;
//       const carryOverPoints = oldCard.points;

//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         oldCard.id,
//         {
//           status: "lost",
//           mainBalance: "0.00",
//           bonusBalance: "0.00",
//           points: 0,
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
//           points: carryOverPoints,
//           expireDate: oldCard.expireDate,
//           legacyGuid: null,
//         } as any,
//         { transaction },
//       );

//       return newCard;
//     });

//     return this.toSummary(result);
//   }

//   // THE core money-safety method. Row-locks the card, computes the
//   // discounted final amount, updates both balances, and writes an
//   // immutable ledger row - all in one transaction. Idempotent via
//   // referenceId: replaying the exact same request never double-charges.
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

//     const result = await sequelize.transaction(async (transaction) => {
//       // Row lock - if two recharges hit this same card at once (two
//       // terminals, unlikely but possible), the second one WAITS for the
//       // first to fully commit before reading the balance, instead of
//       // both reading the same stale number and one silently overwriting.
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

//       const amountMain = data.amountMain;
//       const amountBonus = data.amountBonus ?? 0;
//       const discountPct = data.discountPct ?? 0;
//       // Discount applies only to the cash amount, never to bonus credit -
//       // matches the confirmed behavior in the screenshots (bonus wasn't
//       // affected when Discount % was 0, and bonus is "free" credit anyway).
//       const finalAmount = Number(
//         (amountMain * (1 - discountPct / 100)).toFixed(2),
//       );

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

//       const tx = await walletTransactionRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           cardId,
//           locationId: data.locationId,
//           cashierId: creator.userId,
//           type: "recharge",
//           amountMain: amountMain.toFixed(2),
//           amountBonus: amountBonus.toFixed(2),
//           discountPct: discountPct.toFixed(2),
//           finalAmount: finalAmount.toFixed(2),
//           paymentMode: data.paymentMode,
//           packageId: data.packageId ?? null,
//           referenceId,
//           balanceAfterMain: newMainBalance.toFixed(2),
//           balanceAfterBonus: newBonusBalance.toFixed(2),
//         },
//         transaction,
//       );

//       return { card, tx };
//     });

//     return {
//       transactionId: result.tx.id,
//       finalAmount: result.tx.finalAmount,
//       newMainBalance: result.tx.balanceAfterMain,
//       newBonusBalance: result.tx.balanceAfterBonus,
//     };
//   }

//   async getTransactionHistory(tenantId: string, cardId: string) {
//     return walletTransactionRepository.findByCardForTenant(tenantId, cardId);
//   }

//   // The everyday flow - customer AND card are created together, inside a
//   // single database transaction. If anything fails (duplicate RFID,
//   // invalid location), NEITHER row is left behind - there's no such
//   // thing as a customer with no card or a card with no owner as a
//   // result of this method. Also accepts an optional first recharge
//   // (initialMainAmount / initialBonusAmount) and expiry, matching the
//   // old software's "fill details, pick a quick-payment tile, submit" flow.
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
//           mainBalance: String(data.initialMainAmount ?? 0),
//           bonusBalance: String(data.initialBonusAmount ?? 0),
//           legacyGuid: null,
//         } as any,
//         { transaction },
//       );

//       return { customer, card };
//     });

//     return {
//       customer: {
//         id: result.customer.id,
//         name: result.customer.name,
//         phone: result.customer.phone,
//       },
//       card: this.toSummary(result.card),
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

//   // Matches the "05-Jul-2026 created -> 05-Jul-2027 expires" pattern from
//   // the old software's screenshots - defaults to 1 year from today when
//   // the caller doesn't specify an expiry explicitly.
//   private defaultExpireDate(): string {
//     const date = new Date();
//     date.setFullYear(date.getFullYear() + 1);
//     return date.toISOString().slice(0, 10); // YYYY-MM-DD
//   }

//   private toSummary(card: Card) {
//     return {
//       id: card.id,
//       customerId: card.customerId,
//       rfidUid: card.rfidUid,
//       mainBalance: card.mainBalance,
//       bonusBalance: card.bonusBalance,
//       points: card.points,
//       status: card.status,
//       expireDate: card.expireDate,
//       lastPunchAt: card.lastPunchAt,
//     };
//   }
// }

// export default new CardService();
import sequelize from "../db/models/sequelize";
import { v4 as uuidv4 } from "uuid";
import cardRepository from "../repositories/card.repository";
import customerRepository from "../repositories/customer.repository";
import { LocationRepository } from "../repositories/location.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import packageRepository from "../repositories/package.repository";
import {
  IssueCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
} from "../dto/card.dto";
import { RechargeCardDTO } from "../dto/wallet.dto";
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
  // The lookup the frontend calls right after a tap auto-fills the RFID
  // field - answers "does this card already exist" so the UI knows
  // whether to show the customer's balance or the registration form.
  // Enriched with the customer's name/phone and the branch that issued
  // the card - a cashier looking at a tap needs to know WHO this is and
  // WHERE they're from, not just a balance number attached to a UID.
  async lookupByRfid(tenantId: string, rfidUid: string) {
    const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
    if (!card) {
      throw new NotFoundError("No card registered for this RFID yet");
    }
    return this.enrichWithCustomerAndLocation(tenantId, card);
  }

  // Issue an additional/replacement card to a customer who already exists.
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
      legacyGuid: null,
    } as any);

    return this.toSummary(card);
  }

  // Replaces a lost card - locks the old card row, moves its balance and
  // points to a brand new card, and marks the old one "lost", all inside
  // one transaction. The customer never loses money to a misplaced card.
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

    const result = await sequelize.transaction(async (transaction) => {
      // Row-locked read - stops a recharge or deduction from landing on
      // this card between the read here and the update below.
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

      const carryOverMain = oldCard.mainBalance;
      const carryOverBonus = oldCard.bonusBalance;
      const carryOverPoints = oldCard.points;

      await cardRepository.updateForTenant(
        creator.tenantId,
        oldCard.id,
        {
          status: "lost",
          mainBalance: "0.00",
          bonusBalance: "0.00",
          points: 0,
        } as any,
        { transaction },
      );

      const newCard = await cardRepository.createForTenant(
        creator.tenantId,
        {
          customerId: oldCard.customerId,
          issuedLocationId: data.locationId,
          rfidUid: data.newRfidUid,
          mainBalance: carryOverMain,
          bonusBalance: carryOverBonus,
          points: carryOverPoints,
          expireDate: oldCard.expireDate,
          legacyGuid: null,
        } as any,
        { transaction },
      );

      return newCard;
    });

    return this.enrichWithCustomerAndLocation(creator.tenantId, result);
  }

  // THE core money-safety method. Row-locks the card, computes the
  // discounted final amount, updates both balances, and writes an
  // immutable ledger row - all in one transaction. Idempotent via
  // referenceId: replaying the exact same request never double-charges.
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

    const result = await sequelize.transaction(async (transaction) => {
      // Row lock - if two recharges hit this same card at once (two
      // terminals, unlikely but possible), the second one WAITS for the
      // first to fully commit before reading the balance, instead of
      // both reading the same stale number and one silently overwriting.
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

      const amountMain = data.amountMain;
      const amountBonus = data.amountBonus ?? 0;
      const discountPct = data.discountPct ?? 0;
      // Discount applies only to the cash amount, never to bonus credit -
      // matches the confirmed behavior in the screenshots (bonus wasn't
      // affected when Discount % was 0, and bonus is "free" credit anyway).
      const finalAmount = Number(
        (amountMain * (1 - discountPct / 100)).toFixed(2),
      );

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

      const tx = await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId,
          locationId: data.locationId,
          cashierId: creator.userId,
          type: "recharge",
          amountMain: amountMain.toFixed(2),
          amountBonus: amountBonus.toFixed(2),
          discountPct: discountPct.toFixed(2),
          finalAmount: finalAmount.toFixed(2),
          paymentMode: data.paymentMode,
          packageId: data.packageId ?? null,
          referenceId,
          balanceAfterMain: newMainBalance.toFixed(2),
          balanceAfterBonus: newBonusBalance.toFixed(2),
        },
        transaction,
      );

      return { card, tx };
    });

    return {
      transactionId: result.tx.id,
      finalAmount: result.tx.finalAmount,
      newMainBalance: result.tx.balanceAfterMain,
      newBonusBalance: result.tx.balanceAfterBonus,
    };
  }

  async getTransactionHistory(tenantId: string, cardId: string) {
    return walletTransactionRepository.findByCardForTenant(tenantId, cardId);
  }

  // The everyday flow - customer AND card are created together, inside a
  // single database transaction. If anything fails (duplicate RFID,
  // invalid location), NEITHER row is left behind - there's no such
  // thing as a customer with no card or a card with no owner as a
  // result of this method. Also accepts an optional first recharge
  // (initialMainAmount / initialBonusAmount) and expiry, matching the
  // old software's "fill details, pick a quick-payment tile, submit" flow.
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

      const card = await cardRepository.createForTenant(
        creator.tenantId,
        {
          customerId: customer.id,
          issuedLocationId: data.locationId,
          rfidUid: data.rfidUid,
          expireDate: data.expireDate ?? this.defaultExpireDate(),
          mainBalance: String(data.initialMainAmount ?? 0),
          bonusBalance: String(data.initialBonusAmount ?? 0),
          legacyGuid: null,
        } as any,
        { transaction },
      );

      return { customer, card };
    });

    return {
      customer: {
        id: result.customer.id,
        name: result.customer.name,
        phone: result.customer.phone,
      },
      card: this.toSummary(result.card),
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

  // Matches the "05-Jul-2026 created -> 05-Jul-2027 expires" pattern from
  // the old software's screenshots - defaults to 1 year from today when
  // the caller doesn't specify an expiry explicitly.
  private defaultExpireDate(): string {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 1);
    return date.toISOString().slice(0, 10); // YYYY-MM-DD
  }

  private toSummary(card: Card) {
    return {
      id: card.id,
      customerId: card.customerId,
      rfidUid: card.rfidUid,
      mainBalance: card.mainBalance,
      bonusBalance: card.bonusBalance,
      points: card.points,
      status: card.status,
      expireDate: card.expireDate,
      lastPunchAt: card.lastPunchAt,
    };
  }

  // Shared by lookupByRfid and reissueCard - both return a card that's
  // about to be shown on screen, and the screen needs to know WHO it
  // belongs to and WHERE they're from, not just balance numbers.
  private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
    const [customer, location] = await Promise.all([
      customerRepository.findByIdForTenant(tenantId, card.customerId),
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
