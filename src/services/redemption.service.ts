// // src/services/redemption.service.ts
// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Card from "../db/models/card";
// import Prize from "../db/models/prize";
// import RedemptionItem from "../db/models/redemptionItem";
// import InventoryItem from "../db/models/inventoryItem";
// import cardRepository from "../repositories/card.repository";
// import customerRepository from "../repositories/customer.repository";
// import redemptionRepository from "../repositories/redemption.repository";
// import inventoryMovementRepository from "../repositories/inventorymovement.repository";
// import { TapLookupDTO, CreateRedemptionDTO } from "../dto/prize.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class RedemptionService {
//   // The "scan a card" step - card_uid maps onto the same rfidUid field
//   // used everywhere else (recharge, lookup). Returns the customer's
//   // ticket balance from cards.ticket_balance - renamed from the
//   // original "points" column once the arcade-ticket vs. loyalty-points
//   // distinction was confirmed.
//   // async tapLookup(tenantId: string, data: TapLookupDTO) {
//   //   const card = await cardRepository.findByRfidForTenant(
//   //     tenantId,
//   //     data.card_uid,
//   //   );
//   //   if (!card) {
//   //     throw new NotFoundError("No card registered for this ID");
//   //   }
//   //   if (card.status !== "active") {
//   //     throw new BadRequestError(`Card is ${card.status}, cannot redeem`);
//   //   }
//   //   const customer = await customerRepository.findByIdForTenant(
//   //     tenantId,
//   //     card.customerId,
//   //   );
//   //   if (!customer) {
//   //     throw new NotFoundError("Customer not found");
//   //   }
//   //   return {
//   //     id: customer.id,
//   //     name: customer.name,
//   //     tickets: card.ticketBalance,
//   //   };
//   // }

//   async tapLookup(tenantId: string, data: TapLookupDTO) {
//     const card = await cardRepository.findByRfidForTenant(
//       tenantId,
//       data.card_uid,
//     );
//     if (!card) {
//       throw new NotFoundError("No card registered for this ID");
//     }
//     if (card.status !== "active" || !card.customerId) {
//       throw new BadRequestError(`Card is ${card.status}, cannot redeem`);
//     }
//     const customer = await customerRepository.findByIdForTenant(
//       tenantId,
//       card.customerId,
//     );
//     if (!customer) {
//       throw new NotFoundError("Customer not found");
//     }
//     return {
//       id: customer.id,
//       name: customer.name,
//       tickets: card.ticketBalance,
//     };
//   }
//   // The actual transaction - locks the customer's card AND every prize
//   // in the cart (plus any LINKED inventory item), in a consistent order
//   // to avoid deadlocking against a second redemption happening at the
//   // same moment. Verifies ticket balance, prize stock, AND linked
//   // inventory stock BEFORE changing anything, so a half-completed
//   // redemption can never happen.
//   async confirmRedemption(creator: CreatorContext, data: CreateRedemptionDTO) {
//     return sequelize.transaction(async (transaction: Transaction) => {
//       const card = await Card.findOne({
//         where: {
//           tenantId: creator.tenantId,
//           customerId: data.customer_id,
//           status: "active",
//         },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!card) {
//         throw new NotFoundError("No active card found for this customer");
//       }

//       const sortedItems = [...data.items].sort((a, b) =>
//         a.prize_id.localeCompare(b.prize_id),
//       );
//       const prizes: {
//         prize: Prize;
//         qty: number;
//         inventoryItem: InventoryItem | null;
//       }[] = [];

//       for (const item of sortedItems) {
//         const prize = await Prize.findOne({
//           where: { id: item.prize_id, tenantId: creator.tenantId },
//           transaction,
//           lock: Transaction.LOCK.UPDATE,
//         });
//         if (!prize) {
//           throw new NotFoundError(`Prize ${item.prize_id} not found`);
//         }
//         if (prize.stock < item.qty) {
//           throw new BadRequestError(
//             `Not enough stock for "${prize.name}" - only ${prize.stock} left`,
//           );
//         }

//         // If this prize is linked to a real Inventory item, lock and
//         // check THAT stock too - the redemption can't proceed if the
//         // shared physical shelf doesn't actually have enough units,
//         // even if the prize-counter's own count says it does.
//         let inventoryItem: InventoryItem | null = null;
//         if (prize.inventoryItemId) {
//           inventoryItem = await InventoryItem.findOne({
//             where: { id: prize.inventoryItemId, tenantId: creator.tenantId },
//             transaction,
//             lock: Transaction.LOCK.UPDATE,
//           });
//           if (!inventoryItem) {
//             throw new NotFoundError(
//               `Linked inventory item for "${prize.name}" no longer exists`,
//             );
//           }
//           if (inventoryItem.stockQty < item.qty) {
//             throw new BadRequestError(
//               `Not enough physical stock for "${prize.name}" - only ${inventoryItem.stockQty} left in inventory`,
//             );
//           }
//         }

//         prizes.push({ prize, qty: item.qty, inventoryItem });
//       }

//       const totalTickets = prizes.reduce(
//         (sum, p) => sum + p.prize.ticketCost * p.qty,
//         0,
//       );
//       if (card.ticketBalance < totalTickets) {
//         throw new BadRequestError(
//           `Not enough tickets - customer has ${card.ticketBalance}, this redemption needs ${totalTickets}`,
//         );
//       }

//       // A redemption happens at ONE physical counter - every prize in
//       // the cart must be stocked at that same branch. Mixing prizes
//       // from two different branches into one cart would mean deducting
//       // stock that isn't physically at the counter this is happening at.
//       const distinctLocations = new Set(prizes.map((p) => p.prize.locationId));
//       if (distinctLocations.size > 1) {
//         throw new BadRequestError(
//           "All prizes in one redemption must be from the same branch",
//         );
//       }
//       const redemptionLocationId = prizes[0].prize.locationId;
//       if (
//         creator.role !== "tenant_super_admin" &&
//         !creator.locationIds.includes(redemptionLocationId)
//       ) {
//         throw new ForbiddenError(
//           "You don't have access to this branch's prizes",
//         );
//       }

//       for (const { prize, qty, inventoryItem } of prizes) {
//         await prize.update({ stock: prize.stock - qty }, { transaction });

//         if (inventoryItem) {
//           const resultingQty = inventoryItem.stockQty - qty;
//           await inventoryItem.update(
//             { stockQty: resultingQty },
//             { transaction },
//           );
//           await inventoryMovementRepository.createWithinTransaction(
//             creator.tenantId,
//             {
//               itemId: inventoryItem.id,
//               changeQty: -qty,
//               reason: `Redeemed via prize counter (${qty} x "${prize.name}")`,
//               resultingQty,
//               operatorId: creator.userId,
//             },
//             transaction,
//           );
//         }
//       }

//       const remainingTickets = card.ticketBalance - totalTickets;
//       await card.update({ ticketBalance: remainingTickets }, { transaction });

//       const redemption = await redemptionRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           cardId: card.id,
//           locationId: redemptionLocationId,
//           totalTickets,
//           operatorId: creator.userId,
//         },
//         transaction,
//       );

//       for (const { prize, qty } of prizes) {
//         await RedemptionItem.create(
//           {
//             redemptionId: redemption.id,
//             prizeId: prize.id,
//             prizeName: prize.name,
//             qty,
//             ticketCost: prize.ticketCost,
//           },
//           { transaction },
//         );
//       }

//       return {
//         redemption_id: redemption.id,
//         total_tickets: totalTickets,
//         remaining_tickets: remainingTickets,
//       };
//     });
//   }
// }

// export default new RedemptionService();

// src/services/redemption.service.ts
import { Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Card from "../db/models/card";
import Prize from "../db/models/prize";
import RedemptionItem from "../db/models/redemptionItem";
import InventoryItem from "../db/models/inventoryItem";
import cardRepository from "../repositories/card.repository";
import customerRepository from "../repositories/customer.repository";
import redemptionRepository from "../repositories/redemption.repository";
import inventoryMovementRepository from "../repositories/inventorymovement.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import { TapLookupDTO, CreateRedemptionDTO } from "../dto/prize.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class RedemptionService {
  // The "scan a card" step - card_uid maps onto the same rfidUid field
  // used everywhere else (recharge, lookup). Returns the customer's
  // ticket balance from cards.ticket_balance.
  //
  // card_id and location_id are now included so the Redemption counter's
  // "Add Tickets Won" button can call POST /cards/:id/tickets directly
  // off this lookup, without a second fetch just to learn which card and
  // branch it's already holding.
  async tapLookup(tenantId: string, data: TapLookupDTO) {
    const card = await cardRepository.findByRfidForTenant(
      tenantId,
      data.card_uid,
    );
    if (!card) {
      throw new NotFoundError("No card registered for this ID");
    }
    if (card.status !== "active" || !card.customerId) {
      throw new BadRequestError(`Card is ${card.status}, cannot redeem`);
    }
    const customer = await customerRepository.findByIdForTenant(
      tenantId,
      card.customerId,
    );
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }
    return {
      id: customer.id,
      name: customer.name,
      tickets: card.ticketBalance,
      card_id: card.id,
      card_uid: card.rfidUid,
      location_id: card.issuedLocationId,
    };
  }

  // The actual transaction - locks the customer's card AND every prize
  // in the cart (plus any LINKED inventory item), in a consistent order
  // to avoid deadlocking against a second redemption happening at the
  // same moment. Verifies ticket balance, prize stock, AND linked
  // inventory stock BEFORE changing anything, so a half-completed
  // redemption can never happen.
  async confirmRedemption(creator: CreatorContext, data: CreateRedemptionDTO) {
    return sequelize.transaction(async (transaction: Transaction) => {
      const card = await Card.findOne({
        where: {
          tenantId: creator.tenantId,
          customerId: data.customer_id,
          status: "active",
        },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });
      if (!card) {
        throw new NotFoundError("No active card found for this customer");
      }

      const sortedItems = [...data.items].sort((a, b) =>
        a.prize_id.localeCompare(b.prize_id),
      );
      const prizes: {
        prize: Prize;
        qty: number;
        inventoryItem: InventoryItem | null;
      }[] = [];

      for (const item of sortedItems) {
        const prize = await Prize.findOne({
          where: { id: item.prize_id, tenantId: creator.tenantId },
          transaction,
          lock: Transaction.LOCK.UPDATE,
        });
        if (!prize) {
          throw new NotFoundError(`Prize ${item.prize_id} not found`);
        }
        if (prize.stock < item.qty) {
          throw new BadRequestError(
            `Not enough stock for "${prize.name}" - only ${prize.stock} left`,
          );
        }

        // If this prize is linked to a real Inventory item, lock and
        // check THAT stock too - the redemption can't proceed if the
        // shared physical shelf doesn't actually have enough units,
        // even if the prize-counter's own count says it does.
        let inventoryItem: InventoryItem | null = null;
        if (prize.inventoryItemId) {
          inventoryItem = await InventoryItem.findOne({
            where: { id: prize.inventoryItemId, tenantId: creator.tenantId },
            transaction,
            lock: Transaction.LOCK.UPDATE,
          });
          if (!inventoryItem) {
            throw new NotFoundError(
              `Linked inventory item for "${prize.name}" no longer exists`,
            );
          }
          if (inventoryItem.stockQty < item.qty) {
            throw new BadRequestError(
              `Not enough physical stock for "${prize.name}" - only ${inventoryItem.stockQty} left in inventory`,
            );
          }
        }

        prizes.push({ prize, qty: item.qty, inventoryItem });
      }

      const totalTickets = prizes.reduce(
        (sum, p) => sum + p.prize.ticketCost * p.qty,
        0,
      );
      if (card.ticketBalance < totalTickets) {
        throw new BadRequestError(
          `Not enough tickets - customer has ${card.ticketBalance}, this redemption needs ${totalTickets}`,
        );
      }

      // A redemption happens at ONE physical counter - every prize in
      // the cart must be stocked at that same branch. Mixing prizes
      // from two different branches into one cart would mean deducting
      // stock that isn't physically at the counter this is happening at.
      const distinctLocations = new Set(prizes.map((p) => p.prize.locationId));
      if (distinctLocations.size > 1) {
        throw new BadRequestError(
          "All prizes in one redemption must be from the same branch",
        );
      }
      const redemptionLocationId = prizes[0].prize.locationId;
      if (
        creator.role !== "tenant_super_admin" &&
        !creator.locationIds.includes(redemptionLocationId)
      ) {
        throw new ForbiddenError(
          "You don't have access to this branch's prizes",
        );
      }

      for (const { prize, qty, inventoryItem } of prizes) {
        await prize.update({ stock: prize.stock - qty }, { transaction });

        if (inventoryItem) {
          const resultingQty = inventoryItem.stockQty - qty;
          await inventoryItem.update(
            { stockQty: resultingQty },
            { transaction },
          );
          await inventoryMovementRepository.createWithinTransaction(
            creator.tenantId,
            {
              itemId: inventoryItem.id,
              changeQty: -qty,
              reason: `Redeemed via prize counter (${qty} x "${prize.name}")`,
              resultingQty,
              operatorId: creator.userId,
            },
            transaction,
          );
        }
      }

      const remainingTickets = card.ticketBalance - totalTickets;
      await card.update({ ticketBalance: remainingTickets }, { transaction });

      const redemption = await redemptionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId: card.id,
          locationId: redemptionLocationId,
          totalTickets,
          operatorId: creator.userId,
        },
        transaction,
      );

      for (const { prize, qty } of prizes) {
        await RedemptionItem.create(
          {
            redemptionId: redemption.id,
            prizeId: prize.id,
            prizeName: prize.name,
            qty,
            ticketCost: prize.ticketCost,
          },
          { transaction },
        );
      }

      // card.ticket_balance was reduced above, but until now nothing was
      // written to wallet_transactions - so a customer's Wallet Activity
      // showed tickets going IN and never coming OUT, and a mis-scanned
      // redemption had no way to be reversed via reverseLastTransaction.
      // amountTickets stays POSITIVE; direction is carried by the type,
      // same pattern as 'deduct'.
      //
      // referenceId is deterministic, not random - a redemption can only
      // ever happen once, so a retried request trips the idempotency
      // check instead of writing a duplicate ledger row.
      await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId: card.id,
          locationId: redemptionLocationId,
          cashierId: creator.userId,
          type: "ticket_redeem",
          amountMain: "0.00",
          amountBonus: "0.00",
          amountTickets: totalTickets,
          discountPct: "0.00",
          finalAmount: "0.00",
          paymentMode: null,
          packageId: null,
          referenceId: `redemption-${redemption.id}`,
          balanceAfterMain: card.mainBalance,
          balanceAfterBonus: card.bonusBalance,
          balanceAfterTickets: remainingTickets,
        },
        transaction,
      );

      return {
        redemption_id: redemption.id,
        total_tickets: totalTickets,
        remaining_tickets: remainingTickets,
      };
    });
  }
}

export default new RedemptionService();
