// // // src/services/directSale.service.ts
// // import { Transaction, Op } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Prize from "../db/models/prize";
// // import InventoryItem from "../db/models/inventoryItem";
// // import DirectSale from "../db/models/directSale";
// // import DirectSaleItem from "../db/models/directSaleItem";
// // import User from "../db/models/user";
// // import Customer from "../db/models/customer";
// // import { LocationRepository } from "../repositories/location.repository";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import inventoryMovementRepository from "../repositories/inventorymovement.repository";
// // import locationReceiptSettingsService from "./locationReceiptSettings.service";
// // import { CreateDirectSaleDTO, ListDirectSalesDTO } from "../dto/directSale.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class DirectSaleService {
// //   // Sells something for real money instead of the usual path - a
// //   // prize handed over for cash instead of tickets, or a plain
// //   // inventory item (water bottle, snack) that was never part of the
// //   // prize counter at all. Both ultimately deduct real physical
// //   // stock; this is the one place that logic lives for both cases,
// //   // rather than duplicating it.
// //   async createDirectSale(creator: CreatorContext, data: CreateDirectSaleDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only sell for your own branch");
// //     }
// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     const declaredTotal = data.items.reduce(
// //       (sum, item) => sum + item.qty * item.unitPrice,
// //       0,
// //     );
// //     if (data.splits) {
// //       const splitTotal = Number(
// //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //       );
// //       if (splitTotal !== Number(declaredTotal.toFixed(2))) {
// //         throw new BadRequestError(
// //           `Split amounts total ${splitTotal}, but ${declaredTotal.toFixed(2)} is the sale total - they must match exactly`,
// //         );
// //       }
// //     }

// //     return sequelize.transaction(async (transaction: Transaction) => {
// //       // Sorted lock order across BOTH prize and inventory items
// //       // together, by whichever id each line actually references -
// //       // same deadlock-avoidance reasoning as confirmRedemption:
// //       // without a consistent order, two concurrent direct sales
// //       // touching overlapping items could lock each other out.
// //       const sortedItems = [...data.items].sort((a, b) => {
// //         const idA = a.itemType === "prize" ? a.prizeId! : a.inventoryItemId!;
// //         const idB = b.itemType === "prize" ? b.prizeId! : b.inventoryItemId!;
// //         return idA.localeCompare(idB);
// //       });

// //       const resolvedItems: {
// //         input: (typeof data.items)[number];
// //         itemName: string;
// //         prize: Prize | null;
// //         inventoryItem: InventoryItem | null;
// //       }[] = [];

// //       for (const item of sortedItems) {
// //         if (item.itemType === "prize") {
// //           const prize = await Prize.findOne({
// //             where: { id: item.prizeId, tenantId: creator.tenantId },
// //             transaction,
// //             lock: Transaction.LOCK.UPDATE,
// //           });
// //           if (!prize) {
// //             throw new NotFoundError(`Prize ${item.prizeId} not found`);
// //           }
// //           if (
// //             creator.role !== "tenant_super_admin" &&
// //             !creator.locationIds.includes(prize.locationId)
// //           ) {
// //             throw new ForbiddenError(
// //               "You don't have access to this branch's prizes",
// //             );
// //           }
// //           if (prize.locationId !== data.locationId) {
// //             throw new BadRequestError(
// //               `"${prize.name}" belongs to a different branch than this sale`,
// //             );
// //           }
// //           if (prize.stock < item.qty) {
// //             throw new BadRequestError(
// //               `Not enough stock for "${prize.name}" - only ${prize.stock} left`,
// //             );
// //           }

// //           let inventoryItem: InventoryItem | null = null;
// //           if (prize.inventoryItemId) {
// //             inventoryItem = await InventoryItem.findOne({
// //               where: { id: prize.inventoryItemId, tenantId: creator.tenantId },
// //               transaction,
// //               lock: Transaction.LOCK.UPDATE,
// //             });
// //             if (!inventoryItem) {
// //               throw new NotFoundError(
// //                 `Linked inventory item for "${prize.name}" no longer exists`,
// //               );
// //             }
// //             if (inventoryItem.stockQty < item.qty) {
// //               throw new BadRequestError(
// //                 `Not enough physical stock for "${prize.name}" - only ${inventoryItem.stockQty} left in inventory`,
// //               );
// //             }
// //           }

// //           resolvedItems.push({
// //             input: item,
// //             itemName: prize.name,
// //             prize,
// //             inventoryItem,
// //           });
// //         } else {
// //           const inventoryItem = await InventoryItem.findOne({
// //             where: { id: item.inventoryItemId, tenantId: creator.tenantId },
// //             transaction,
// //             lock: Transaction.LOCK.UPDATE,
// //           });
// //           if (!inventoryItem) {
// //             throw new NotFoundError(
// //               `Inventory item ${item.inventoryItemId} not found`,
// //             );
// //           }
// //           if (
// //             creator.role !== "tenant_super_admin" &&
// //             !creator.locationIds.includes(inventoryItem.locationId)
// //           ) {
// //             throw new ForbiddenError(
// //               "You don't have access to this branch's inventory",
// //             );
// //           }
// //           if (inventoryItem.locationId !== data.locationId) {
// //             throw new BadRequestError(
// //               `"${inventoryItem.name}" belongs to a different branch than this sale`,
// //             );
// //           }
// //           if (inventoryItem.stockQty < item.qty) {
// //             throw new BadRequestError(
// //               `Not enough stock for "${inventoryItem.name}" - only ${inventoryItem.stockQty} left`,
// //             );
// //           }

// //           resolvedItems.push({
// //             input: item,
// //             itemName: inventoryItem.name,
// //             prize: null,
// //             inventoryItem,
// //           });
// //         }
// //       }

// //       // Everything verified - now actually deduct. A prize sold
// //       // directly still reduces the prize counter's own stock (the
// //       // physical item at the counter is gone either way, ticket-paid
// //       // or cash-paid), AND its linked inventory if any. A plain
// //       // inventory item only ever touches its own stockQty.
// //       for (const { input, prize, inventoryItem } of resolvedItems) {
// //         if (prize) {
// //           await prize.update(
// //             { stock: prize.stock - input.qty },
// //             { transaction },
// //           );
// //         }
// //         if (inventoryItem) {
// //           const resultingQty = inventoryItem.stockQty - input.qty;
// //           await inventoryItem.update(
// //             { stockQty: resultingQty },
// //             { transaction },
// //           );
// //           await inventoryMovementRepository.createWithinTransaction(
// //             creator.tenantId,
// //             {
// //               itemId: inventoryItem.id,
// //               changeQty: -input.qty,
// //               reason: prize
// //                 ? `Direct sale (${input.qty} x "${prize.name}", sold for cash instead of tickets)`
// //                 : `Direct sale (${input.qty} x "${inventoryItem.name}")`,
// //               resultingQty,
// //               operatorId: creator.userId,
// //             },
// //             transaction,
// //           );
// //         }
// //       }

// //       const totalAmount = Number(declaredTotal.toFixed(2));
// //       const receiptNumber =
// //         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
// //           creator.tenantId,
// //           data.locationId,
// //           transaction,
// //         );

// //       const sale = await DirectSale.create(
// //         {
// //           tenantId: creator.tenantId,
// //           locationId: data.locationId,
// //           customerId: data.customerId ?? null,
// //           totalAmount: totalAmount.toFixed(2),
// //           paymentMode: data.splits ? "MIXED" : data.paymentMode!,
// //           cashierId: creator.userId,
// //           receiptNumber,
// //           notes: data.notes ?? null,
// //         } as any,
// //         { transaction },
// //       );

// //       for (const { input, itemName } of resolvedItems) {
// //         await DirectSaleItem.create(
// //           {
// //             directSaleId: sale.id,
// //             prizeId: input.itemType === "prize" ? input.prizeId! : null,
// //             inventoryItemId:
// //               input.itemType === "inventory" ? input.inventoryItemId! : null,
// //             itemName,
// //             qty: input.qty,
// //             unitPrice: input.unitPrice.toFixed(2),
// //             lineTotal: (input.qty * input.unitPrice).toFixed(2),
// //           } as any,
// //           { transaction },
// //         );
// //       }

// //       if (data.splits) {
// //         await paymentSplitRepository.createManyWithinTransaction(
// //           creator.tenantId,
// //           sale.id,
// //           data.splits,
// //           transaction,
// //         );
// //       }

// //       return this.toDetail(sale, resolvedItems);
// //     });
// //   }

// //   async listDirectSales(creator: CreatorContext, query: ListDirectSalesDTO) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role === "tenant_super_admin") {
// //       if (query.locationId) where.locationId = query.locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (query.customerId) where.customerId = query.customerId;
// //     if (query.startDate || query.endDate) {
// //       where.createdAt = {};
// //       if (query.startDate)
// //         where.createdAt[Op.gte] = new Date(`${query.startDate}T00:00:00`);
// //       if (query.endDate)
// //         where.createdAt[Op.lte] = new Date(`${query.endDate}T23:59:59`);
// //     }

// //     const offset = (query.page - 1) * query.pageSize;
// //     const { rows, count } = await DirectSale.findAndCountAll({
// //       where,
// //       include: [
// //         { model: DirectSaleItem },
// //         { model: User, as: "cashier", attributes: ["id", "name"] },
// //         // FIXED - customerId was always being stored correctly, but
// //         // never actually surfaced anywhere - there was no way to see
// //         // which customer (if any) a sale was linked to, even though
// //         // the data was sitting right there in the database.
// //         { model: Customer, attributes: ["id", "name", "phone"] },
// //       ],
// //       order: [["createdAt", "DESC"]],
// //       limit: query.pageSize,
// //       offset,
// //     });

// //     const totalRevenue = rows.reduce(
// //       (sum, r) => sum + Number(r.totalAmount),
// //       0,
// //     );

// //     return {
// //       data: rows.map((r) => this.toSummary(r)),
// //       page: query.page,
// //       pageSize: query.pageSize,
// //       total: count,
// //       totalPages: Math.ceil(count / query.pageSize),
// //       summary: {
// //         saleCount: count,
// //         totalRevenue: Number(totalRevenue.toFixed(2)),
// //       },
// //     };
// //   }

// //   private toSummary(sale: any) {
// //     return {
// //       id: sale.id,
// //       createdAt: sale.createdAt,
// //       totalAmount: sale.totalAmount,
// //       paymentMode: sale.paymentMode,
// //       receiptNumber: sale.receiptNumber,
// //       cashierName: sale.cashier?.name ?? "—",
// //       // customerId stays null for a genuine walk-up sale - that's
// //       // correct, not a bug. When it IS set, this now actually shows
// //       // who it was.
// //       customerId: sale.customerId,
// //       customerName: sale.Customer?.name ?? null,
// //       customerPhone: sale.Customer?.phone ?? null,
// //       items: (sale.DirectSaleItems ?? []).map((i: any) => ({
// //         itemName: i.itemName,
// //         qty: i.qty,
// //         unitPrice: i.unitPrice,
// //         lineTotal: i.lineTotal,
// //       })),
// //     };
// //   }

// //   private toDetail(sale: DirectSale, resolvedItems: any[]) {
// //     return {
// //       id: sale.id,
// //       totalAmount: sale.totalAmount,
// //       paymentMode: sale.paymentMode,
// //       receiptNumber: sale.receiptNumber,
// //       items: resolvedItems.map(({ input, itemName }) => ({
// //         itemName,
// //         qty: input.qty,
// //         unitPrice: input.unitPrice,
// //         lineTotal: input.qty * input.unitPrice,
// //       })),
// //     };
// //   }
// // }

// // export default new DirectSaleService();

// // src/services/directSale.service.ts
// import { Transaction, Op } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Prize from "../db/models/prize";
// import InventoryItem from "../db/models/inventoryItem";
// import DirectSale from "../db/models/directSale";
// import DirectSaleItem from "../db/models/directSaleItem";
// import User from "../db/models/user";
// import Customer from "../db/models/customer";
// import { LocationRepository } from "../repositories/location.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import inventoryMovementRepository from "../repositories/inventorymovement.repository";
// import locationReceiptSettingsService from "./locationReceiptSettings.service";
// import { CreateDirectSaleDTO, ListDirectSalesDTO } from "../dto/directSale.dto";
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

// const locationRepository = new LocationRepository();

// class DirectSaleService {
//   // Sells something for real money instead of the usual path - a
//   // prize handed over for cash instead of tickets, or a plain
//   // inventory item (water bottle, snack) that was never part of the
//   // prize counter at all. Both ultimately deduct real physical
//   // stock; this is the one place that logic lives for both cases,
//   // rather than duplicating it.
//   async createDirectSale(creator: CreatorContext, data: CreateDirectSaleDTO) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError("You can only sell for your own branch");
//     }
//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     const declaredTotal = data.items.reduce(
//       (sum, item) => sum + item.qty * item.unitPrice,
//       0,
//     );
//     if (data.splits) {
//       const splitTotal = Number(
//         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//       );
//       if (splitTotal !== Number(declaredTotal.toFixed(2))) {
//         throw new BadRequestError(
//           `Split amounts total ${splitTotal}, but ${declaredTotal.toFixed(2)} is the sale total - they must match exactly`,
//         );
//       }
//     }

//     return sequelize.transaction(async (transaction: Transaction) => {
//       // Sorted lock order across BOTH prize and inventory items
//       // together, by whichever id each line actually references -
//       // same deadlock-avoidance reasoning as confirmRedemption:
//       // without a consistent order, two concurrent direct sales
//       // touching overlapping items could lock each other out.
//       const sortedItems = [...data.items].sort((a, b) => {
//         const idA = a.itemType === "prize" ? a.prizeId! : a.inventoryItemId!;
//         const idB = b.itemType === "prize" ? b.prizeId! : b.inventoryItemId!;
//         return idA.localeCompare(idB);
//       });

//       const resolvedItems: {
//         input: (typeof data.items)[number];
//         itemName: string;
//         prize: Prize | null;
//         inventoryItem: InventoryItem | null;
//       }[] = [];

//       for (const item of sortedItems) {
//         if (item.itemType === "prize") {
//           const prize = await Prize.findOne({
//             where: { id: item.prizeId, tenantId: creator.tenantId },
//             transaction,
//             lock: Transaction.LOCK.UPDATE,
//           });
//           if (!prize) {
//             throw new NotFoundError(`Prize ${item.prizeId} not found`);
//           }
//           if (
//             creator.role !== "tenant_super_admin" &&
//             !creator.locationIds.includes(prize.locationId)
//           ) {
//             throw new ForbiddenError(
//               "You don't have access to this branch's prizes",
//             );
//           }
//           if (prize.locationId !== data.locationId) {
//             throw new BadRequestError(
//               `"${prize.name}" belongs to a different branch than this sale`,
//             );
//           }
//           if (prize.stock < item.qty) {
//             throw new BadRequestError(
//               `Not enough stock for "${prize.name}" - only ${prize.stock} left`,
//             );
//           }

//           let inventoryItem: InventoryItem | null = null;
//           if (prize.inventoryItemId) {
//             inventoryItem = await InventoryItem.findOne({
//               where: { id: prize.inventoryItemId, tenantId: creator.tenantId },
//               transaction,
//               lock: Transaction.LOCK.UPDATE,
//             });
//             if (!inventoryItem) {
//               throw new NotFoundError(
//                 `Linked inventory item for "${prize.name}" no longer exists`,
//               );
//             }
//             if (inventoryItem.stockQty < item.qty) {
//               throw new BadRequestError(
//                 `Not enough physical stock for "${prize.name}" - only ${inventoryItem.stockQty} left in inventory`,
//               );
//             }
//           }

//           resolvedItems.push({
//             input: item,
//             itemName: prize.name,
//             prize,
//             inventoryItem,
//           });
//         } else {
//           const inventoryItem = await InventoryItem.findOne({
//             where: { id: item.inventoryItemId, tenantId: creator.tenantId },
//             transaction,
//             lock: Transaction.LOCK.UPDATE,
//           });
//           if (!inventoryItem) {
//             throw new NotFoundError(
//               `Inventory item ${item.inventoryItemId} not found`,
//             );
//           }
//           if (
//             creator.role !== "tenant_super_admin" &&
//             !creator.locationIds.includes(inventoryItem.locationId)
//           ) {
//             throw new ForbiddenError(
//               "You don't have access to this branch's inventory",
//             );
//           }
//           if (inventoryItem.locationId !== data.locationId) {
//             throw new BadRequestError(
//               `"${inventoryItem.name}" belongs to a different branch than this sale`,
//             );
//           }
//           if (inventoryItem.stockQty < item.qty) {
//             throw new BadRequestError(
//               `Not enough stock for "${inventoryItem.name}" - only ${inventoryItem.stockQty} left`,
//             );
//           }

//           resolvedItems.push({
//             input: item,
//             itemName: inventoryItem.name,
//             prize: null,
//             inventoryItem,
//           });
//         }
//       }

//       // Everything verified - now actually deduct. A prize sold
//       // directly still reduces the prize counter's own stock (the
//       // physical item at the counter is gone either way, ticket-paid
//       // or cash-paid), AND its linked inventory if any. A plain
//       // inventory item only ever touches its own stockQty.
//       for (const { input, prize, inventoryItem } of resolvedItems) {
//         if (prize) {
//           await prize.update(
//             { stock: prize.stock - input.qty },
//             { transaction },
//           );
//         }
//         if (inventoryItem) {
//           const resultingQty = inventoryItem.stockQty - input.qty;
//           await inventoryItem.update(
//             { stockQty: resultingQty },
//             { transaction },
//           );
//           await inventoryMovementRepository.createWithinTransaction(
//             creator.tenantId,
//             {
//               itemId: inventoryItem.id,
//               changeQty: -input.qty,
//               reason: prize
//                 ? `Direct sale (${input.qty} x "${prize.name}", sold for cash instead of tickets)`
//                 : `Direct sale (${input.qty} x "${inventoryItem.name}")`,
//               resultingQty,
//               operatorId: creator.userId,
//             },
//             transaction,
//           );
//         }
//       }

//       const totalAmount = Number(declaredTotal.toFixed(2));
//       const receiptNumber =
//         await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//           creator.tenantId,
//           data.locationId,
//           transaction,
//         );

//       const sale = await DirectSale.create(
//         {
//           tenantId: creator.tenantId,
//           locationId: data.locationId,
//           customerId: data.customerId ?? null,
//           totalAmount: totalAmount.toFixed(2),
//           paymentMode: data.splits ? "MIXED" : data.paymentMode!,
//           cashierId: creator.userId,
//           receiptNumber,
//           notes: data.notes ?? null,
//         } as any,
//         { transaction },
//       );

//       for (const { input, itemName } of resolvedItems) {
//         await DirectSaleItem.create(
//           {
//             directSaleId: sale.id,
//             prizeId: input.itemType === "prize" ? input.prizeId! : null,
//             inventoryItemId:
//               input.itemType === "inventory" ? input.inventoryItemId! : null,
//             itemName,
//             qty: input.qty,
//             unitPrice: input.unitPrice.toFixed(2),
//             lineTotal: (input.qty * input.unitPrice).toFixed(2),
//           } as any,
//           { transaction },
//         );
//       }

//       if (data.splits) {
//         // FIXED (Phase B) - this call used to crash with a foreign
//         // key error the instant any direct sale actually used split
//         // payments: sale.id is a direct_sales id, but PaymentSplit's
//         // transaction_id was hard-FK'd to wallet_transactions only.
//         // Confirmed live against a real database before fixing it.
//         // Passing "direct_sale" here is what makes this row valid
//         // now (see paymentSplit.ts / the Phase B migration), and it's
//         // also what lets the cash drawer later find just this sale's
//         // own splits without ever confusing them for a wallet
//         // transaction's.
//         await paymentSplitRepository.createManyWithinTransaction(
//           creator.tenantId,
//           sale.id,
//           data.splits,
//           transaction,
//           "direct_sale",
//         );
//       }

//       return this.toDetail(sale, resolvedItems);
//     });
//   }

//   async listDirectSales(creator: CreatorContext, query: ListDirectSalesDTO) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role === "tenant_super_admin") {
//       if (query.locationId) where.locationId = query.locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (query.customerId) where.customerId = query.customerId;
//     if (query.startDate || query.endDate) {
//       where.createdAt = {};
//       if (query.startDate)
//         where.createdAt[Op.gte] = new Date(`${query.startDate}T00:00:00`);
//       if (query.endDate)
//         where.createdAt[Op.lte] = new Date(`${query.endDate}T23:59:59`);
//     }

//     const offset = (query.page - 1) * query.pageSize;
//     const { rows, count } = await DirectSale.findAndCountAll({
//       where,
//       include: [
//         { model: DirectSaleItem },
//         { model: User, as: "cashier", attributes: ["id", "name"] },
//         // FIXED - customerId was always being stored correctly, but
//         // never actually surfaced anywhere - there was no way to see
//         // which customer (if any) a sale was linked to, even though
//         // the data was sitting right there in the database.
//         { model: Customer, attributes: ["id", "name", "phone"] },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: query.pageSize,
//       offset,
//     });

//     const totalRevenue = rows.reduce(
//       (sum, r) => sum + Number(r.totalAmount),
//       0,
//     );

//     return {
//       data: rows.map((r) => this.toSummary(r)),
//       page: query.page,
//       pageSize: query.pageSize,
//       total: count,
//       totalPages: Math.ceil(count / query.pageSize),
//       summary: {
//         saleCount: count,
//         totalRevenue: Number(totalRevenue.toFixed(2)),
//       },
//     };
//   }

//   private toSummary(sale: any) {
//     return {
//       id: sale.id,
//       createdAt: sale.createdAt,
//       totalAmount: sale.totalAmount,
//       paymentMode: sale.paymentMode,
//       receiptNumber: sale.receiptNumber,
//       cashierName: sale.cashier?.name ?? "—",
//       // customerId stays null for a genuine walk-up sale - that's
//       // correct, not a bug. When it IS set, this now actually shows
//       // who it was.
//       customerId: sale.customerId,
//       customerName: sale.Customer?.name ?? null,
//       customerPhone: sale.Customer?.phone ?? null,
//       items: (sale.DirectSaleItems ?? []).map((i: any) => ({
//         itemName: i.itemName,
//         qty: i.qty,
//         unitPrice: i.unitPrice,
//         lineTotal: i.lineTotal,
//       })),
//     };
//   }

//   private toDetail(sale: DirectSale, resolvedItems: any[]) {
//     return {
//       id: sale.id,
//       totalAmount: sale.totalAmount,
//       paymentMode: sale.paymentMode,
//       receiptNumber: sale.receiptNumber,
//       items: resolvedItems.map(({ input, itemName }) => ({
//         itemName,
//         qty: input.qty,
//         unitPrice: input.unitPrice,
//         lineTotal: input.qty * input.unitPrice,
//       })),
//     };
//   }
// }

// export default new DirectSaleService();

// src/services/directSale.service.ts
import { Transaction, Op } from "sequelize";
import sequelize from "../db/models/sequelize";
import Prize from "../db/models/prize";
import InventoryItem from "../db/models/inventoryItem";
import DirectSale from "../db/models/directSale";
import DirectSaleItem from "../db/models/directSaleItem";
import User from "../db/models/user";
import Customer from "../db/models/customer";
import { LocationRepository } from "../repositories/location.repository";
import paymentSplitRepository from "../repositories/paymentSplit.repository";
import inventoryMovementRepository from "../repositories/inventorymovement.repository";
import locationReceiptSettingsService from "./locationReceiptSettings.service";
import { CreateDirectSaleDTO, ListDirectSalesDTO } from "../dto/directSale.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import { istStart, istEnd } from "../utils/date.util";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const locationRepository = new LocationRepository();

class DirectSaleService {
  // Sells something for real money instead of the usual path - a
  // prize handed over for cash instead of tickets, or a plain
  // inventory item (water bottle, snack) that was never part of the
  // prize counter at all. Both ultimately deduct real physical
  // stock; this is the one place that logic lives for both cases,
  // rather than duplicating it.
  async createDirectSale(creator: CreatorContext, data: CreateDirectSaleDTO) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new ForbiddenError("You can only sell for your own branch");
    }
    const location = await locationRepository.findByIdForTenant(
      creator.tenantId,
      data.locationId,
    );
    if (!location) {
      throw new BadRequestError(
        `Location ${data.locationId} not found for this tenant`,
      );
    }

    const declaredTotal = data.items.reduce(
      (sum, item) => sum + item.qty * item.unitPrice,
      0,
    );
    if (data.splits) {
      const splitTotal = Number(
        data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
      );
      if (splitTotal !== Number(declaredTotal.toFixed(2))) {
        throw new BadRequestError(
          `Split amounts total ${splitTotal}, but ${declaredTotal.toFixed(2)} is the sale total - they must match exactly`,
        );
      }
    }

    return sequelize.transaction(async (transaction: Transaction) => {
      // Sorted lock order across BOTH prize and inventory items
      // together, by whichever id each line actually references -
      // same deadlock-avoidance reasoning as confirmRedemption:
      // without a consistent order, two concurrent direct sales
      // touching overlapping items could lock each other out.
      const sortedItems = [...data.items].sort((a, b) => {
        const idA = a.itemType === "prize" ? a.prizeId! : a.inventoryItemId!;
        const idB = b.itemType === "prize" ? b.prizeId! : b.inventoryItemId!;
        return idA.localeCompare(idB);
      });

      const resolvedItems: {
        input: (typeof data.items)[number];
        itemName: string;
        prize: Prize | null;
        inventoryItem: InventoryItem | null;
      }[] = [];

      for (const item of sortedItems) {
        if (item.itemType === "prize") {
          const prize = await Prize.findOne({
            where: { id: item.prizeId, tenantId: creator.tenantId },
            transaction,
            lock: Transaction.LOCK.UPDATE,
          });
          if (!prize) {
            throw new NotFoundError(`Prize ${item.prizeId} not found`);
          }
          if (
            creator.role !== "tenant_super_admin" &&
            !creator.locationIds.includes(prize.locationId)
          ) {
            throw new ForbiddenError(
              "You don't have access to this branch's prizes",
            );
          }
          if (prize.locationId !== data.locationId) {
            throw new BadRequestError(
              `"${prize.name}" belongs to a different branch than this sale`,
            );
          }
          if (prize.stock < item.qty) {
            throw new BadRequestError(
              `Not enough stock for "${prize.name}" - only ${prize.stock} left`,
            );
          }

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

          resolvedItems.push({
            input: item,
            itemName: prize.name,
            prize,
            inventoryItem,
          });
        } else {
          const inventoryItem = await InventoryItem.findOne({
            where: { id: item.inventoryItemId, tenantId: creator.tenantId },
            transaction,
            lock: Transaction.LOCK.UPDATE,
          });
          if (!inventoryItem) {
            throw new NotFoundError(
              `Inventory item ${item.inventoryItemId} not found`,
            );
          }
          if (
            creator.role !== "tenant_super_admin" &&
            !creator.locationIds.includes(inventoryItem.locationId)
          ) {
            throw new ForbiddenError(
              "You don't have access to this branch's inventory",
            );
          }
          if (inventoryItem.locationId !== data.locationId) {
            throw new BadRequestError(
              `"${inventoryItem.name}" belongs to a different branch than this sale`,
            );
          }
          if (inventoryItem.stockQty < item.qty) {
            throw new BadRequestError(
              `Not enough stock for "${inventoryItem.name}" - only ${inventoryItem.stockQty} left`,
            );
          }

          resolvedItems.push({
            input: item,
            itemName: inventoryItem.name,
            prize: null,
            inventoryItem,
          });
        }
      }

      // Everything verified - now actually deduct. A prize sold
      // directly still reduces the prize counter's own stock (the
      // physical item at the counter is gone either way, ticket-paid
      // or cash-paid), AND its linked inventory if any. A plain
      // inventory item only ever touches its own stockQty.
      for (const { input, prize, inventoryItem } of resolvedItems) {
        if (prize) {
          await prize.update(
            { stock: prize.stock - input.qty },
            { transaction },
          );
        }
        if (inventoryItem) {
          const resultingQty = inventoryItem.stockQty - input.qty;
          await inventoryItem.update(
            { stockQty: resultingQty },
            { transaction },
          );
          await inventoryMovementRepository.createWithinTransaction(
            creator.tenantId,
            {
              itemId: inventoryItem.id,
              changeQty: -input.qty,
              reason: prize
                ? `Direct sale (${input.qty} x "${prize.name}", sold for cash instead of tickets)`
                : `Direct sale (${input.qty} x "${inventoryItem.name}")`,
              resultingQty,
              operatorId: creator.userId,
            },
            transaction,
          );
        }
      }

      const totalAmount = Number(declaredTotal.toFixed(2));
      const receiptNumber =
        await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
          creator.tenantId,
          data.locationId,
          transaction,
        );

      const sale = await DirectSale.create(
        {
          tenantId: creator.tenantId,
          locationId: data.locationId,
          customerId: data.customerId ?? null,
          totalAmount: totalAmount.toFixed(2),
          paymentMode: data.splits ? "MIXED" : data.paymentMode!,
          cashierId: creator.userId,
          receiptNumber,
          notes: data.notes ?? null,
        } as any,
        { transaction },
      );

      for (const { input, itemName } of resolvedItems) {
        await DirectSaleItem.create(
          {
            directSaleId: sale.id,
            prizeId: input.itemType === "prize" ? input.prizeId! : null,
            inventoryItemId:
              input.itemType === "inventory" ? input.inventoryItemId! : null,
            itemName,
            qty: input.qty,
            unitPrice: input.unitPrice.toFixed(2),
            lineTotal: (input.qty * input.unitPrice).toFixed(2),
          } as any,
          { transaction },
        );
      }

      if (data.splits) {
        // FIXED (Phase B) - this call used to crash with a foreign
        // key error the instant any direct sale actually used split
        // payments: sale.id is a direct_sales id, but PaymentSplit's
        // transaction_id was hard-FK'd to wallet_transactions only.
        // Confirmed live against a real database before fixing it.
        // Passing "direct_sale" here is what makes this row valid
        // now (see paymentSplit.ts / the Phase B migration), and it's
        // also what lets the cash drawer later find just this sale's
        // own splits without ever confusing them for a wallet
        // transaction's.
        await paymentSplitRepository.createManyWithinTransaction(
          creator.tenantId,
          sale.id,
          data.splits,
          transaction,
          "direct_sale",
        );
      }

      return this.toDetail(sale, resolvedItems);
    });
  }

  async listDirectSales(creator: CreatorContext, query: ListDirectSalesDTO) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role === "tenant_super_admin") {
      if (query.locationId) where.locationId = query.locationId;
    } else {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (query.customerId) where.customerId = query.customerId;
    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt[Op.gte] = istStart(query.startDate);
      if (query.endDate) where.createdAt[Op.lte] = istEnd(query.endDate);
    }

    const offset = (query.page - 1) * query.pageSize;
    const { rows, count } = await DirectSale.findAndCountAll({
      where,
      include: [
        { model: DirectSaleItem },
        { model: User, as: "cashier", attributes: ["id", "name"] },
        // FIXED - customerId was always being stored correctly, but
        // never actually surfaced anywhere - there was no way to see
        // which customer (if any) a sale was linked to, even though
        // the data was sitting right there in the database.
        { model: Customer, attributes: ["id", "name", "phone"] },
      ],
      order: [["createdAt", "DESC"]],
      limit: query.pageSize,
      offset,
    });

    const totalRevenue = rows.reduce(
      (sum, r) => sum + Number(r.totalAmount),
      0,
    );

    return {
      data: rows.map((r) => this.toSummary(r)),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.ceil(count / query.pageSize),
      summary: {
        saleCount: count,
        totalRevenue: Number(totalRevenue.toFixed(2)),
      },
    };
  }

  private toSummary(sale: any) {
    return {
      id: sale.id,
      createdAt: sale.createdAt,
      totalAmount: sale.totalAmount,
      paymentMode: sale.paymentMode,
      receiptNumber: sale.receiptNumber,
      cashierName: sale.cashier?.name ?? "—",
      // customerId stays null for a genuine walk-up sale - that's
      // correct, not a bug. When it IS set, this now actually shows
      // who it was.
      customerId: sale.customerId,
      customerName: sale.Customer?.name ?? null,
      customerPhone: sale.Customer?.phone ?? null,
      items: (sale.DirectSaleItems ?? []).map((i: any) => ({
        itemName: i.itemName,
        qty: i.qty,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
      })),
    };
  }

  private toDetail(sale: DirectSale, resolvedItems: any[]) {
    return {
      id: sale.id,
      totalAmount: sale.totalAmount,
      paymentMode: sale.paymentMode,
      receiptNumber: sale.receiptNumber,
      items: resolvedItems.map(({ input, itemName }) => ({
        itemName,
        qty: input.qty,
        unitPrice: input.unitPrice,
        lineTotal: input.qty * input.unitPrice,
      })),
    };
  }
}

export default new DirectSaleService();