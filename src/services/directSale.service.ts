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
// // import { istStart, istEnd } from "../utils/date.util";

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
// //         // FIXED (Phase B) - this call used to crash with a foreign
// //         // key error the instant any direct sale actually used split
// //         // payments: sale.id is a direct_sales id, but PaymentSplit's
// //         // transaction_id was hard-FK'd to wallet_transactions only.
// //         // Confirmed live against a real database before fixing it.
// //         // Passing "direct_sale" here is what makes this row valid
// //         // now (see paymentSplit.ts / the Phase B migration), and it's
// //         // also what lets the cash drawer later find just this sale's
// //         // own splits without ever confusing them for a wallet
// //         // transaction's.
// //         await paymentSplitRepository.createManyWithinTransaction(
// //           creator.tenantId,
// //           sale.id,
// //           data.splits,
// //           transaction,
// //           "direct_sale",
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
// //       if (query.startDate) where.createdAt[Op.gte] = istStart(query.startDate);
// //       if (query.endDate) where.createdAt[Op.lte] = istEnd(query.endDate);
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
// import { istStart, istEnd } from "../utils/date.util";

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
//       if (query.startDate) where.createdAt[Op.gte] = istStart(query.startDate);
//       if (query.endDate) where.createdAt[Op.lte] = istEnd(query.endDate);
//     }

//     // Edge case: list used to 500 ("Undeclared variable: NaN") when page/pageSize
//     // were not sent. Default them and keep them sane.
//     query.page = Math.max(1, Math.floor(Number(query.page)) || 1);
//     query.pageSize = Math.min(
//       200,
//       Math.max(1, Math.floor(Number(query.pageSize)) || 20),
//     );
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
// import { istStart, istEnd } from "../utils/date.util";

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
//       if (query.startDate) where.createdAt[Op.gte] = istStart(query.startDate);
//       if (query.endDate) where.createdAt[Op.lte] = istEnd(query.endDate);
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
import CashDrawerDay from "../db/models/cashDrawerDay";
import {
  CreateDirectSaleDTO,
  EditDirectSalePaymentModeDTO,
  ListDirectSalesDTO,
} from "../dto/directSale.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  istStart,
  istEnd,
  istTodayISO,
  istDateLabel,
} from "../utils/date.util";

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

    // All money maths is done in whole paise, so a line such as 3 x 33.33
    // can never drift by a paisa between the line totals, the sale total
    // and the split-payment check.
    const unitPaiseOf = (item: { unitPrice: number }) =>
      Math.round(item.unitPrice * 100);
    const declaredPaise = data.items.reduce(
      (sum, item) => sum + unitPaiseOf(item) * item.qty,
      0,
    );
    const declaredTotal = declaredPaise / 100;
    if (data.splits) {
      const splitPaise = data.splits.reduce(
        (sum, s) => sum + Math.round(s.amount * 100),
        0,
      );
      if (splitPaise !== declaredPaise) {
        throw new BadRequestError(
          `Split amounts total ${(splitPaise / 100).toFixed(2)}, but ${declaredTotal.toFixed(2)} is the sale total - they must match exactly`,
        );
      }
    }

    // A customer link must be a real customer of THIS tenant (the column
    // only has a foreign key, which would happily accept another tenant's).
    if (data.customerId) {
      const customer = await Customer.findOne({
        where: { id: data.customerId, tenantId: creator.tenantId },
      });
      if (!customer) {
        throw new BadRequestError("Customer not found");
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

      // FIXED - the same item could appear on more than one line (the
      // cashier adds "Water" twice, or a prize AND the inventory item it is
      // linked to). Every line used to load and check its own copy of the
      // row against the FULL stock, then write back "stock minus this
      // line" - so two lines of 4 against a stock of 5 both passed, and the
      // second write silently overwrote the first (stock ended at 1 while 8
      // were sold). Now each row is locked and loaded ONCE per sale, every
      // line is checked against what is still left after the earlier lines,
      // and each row is written once with the final figure.
      const prizeRows = new Map<string, Prize>();
      const prizeLeft = new Map<string, number>();
      const itemRows = new Map<string, InventoryItem>();
      const itemLeft = new Map<string, number>();

      const lockInventoryItem = async (id: string) => {
        let row = itemRows.get(id);
        if (!row) {
          row =
            (await InventoryItem.findOne({
              where: { id, tenantId: creator.tenantId },
              transaction,
              lock: Transaction.LOCK.UPDATE,
            })) ?? undefined;
          if (!row) return null;
          itemRows.set(id, row);
          itemLeft.set(id, row.stockQty);
        }
        return row;
      };

      const assertSellableInventory = (row: InventoryItem) => {
        if (row.isCardStock) {
          throw new BadRequestError(
            `"${row.name}" is card stock - it is handed out with new cards and cannot be sold here`,
          );
        }
      };

      const resolvedItems: {
        input: (typeof data.items)[number];
        itemName: string;
        prize: Prize | null;
        inventoryItem: InventoryItem | null;
        // Stock level of the inventory row right after THIS line - what the
        // stock-movement history records for it.
        resultingQty: number | null;
      }[] = [];

      for (const item of sortedItems) {
        if (item.itemType === "prize") {
          let prize = prizeRows.get(item.prizeId!);
          if (!prize) {
            prize =
              (await Prize.findOne({
                where: { id: item.prizeId, tenantId: creator.tenantId },
                transaction,
                lock: Transaction.LOCK.UPDATE,
              })) ?? undefined;
            if (!prize) {
              throw new NotFoundError(`Prize ${item.prizeId} not found`);
            }
            prizeRows.set(prize.id, prize);
            prizeLeft.set(prize.id, prize.stock);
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
          if (prize.isActive === false) {
            throw new BadRequestError(
              `"${prize.name}" is switched off - turn it back on before selling it`,
            );
          }
          const prizeStockLeft = prizeLeft.get(prize.id)!;
          if (prizeStockLeft < item.qty) {
            throw new BadRequestError(
              `Not enough stock for "${prize.name}" - only ${prizeStockLeft} left`,
            );
          }
          prizeLeft.set(prize.id, prizeStockLeft - item.qty);

          let inventoryItem: InventoryItem | null = null;
          let resultingQty: number | null = null;
          if (prize.inventoryItemId) {
            inventoryItem = await lockInventoryItem(prize.inventoryItemId);
            if (!inventoryItem) {
              throw new NotFoundError(
                `Linked inventory item for "${prize.name}" no longer exists`,
              );
            }
            assertSellableInventory(inventoryItem);
            const invStockLeft = itemLeft.get(inventoryItem.id)!;
            if (invStockLeft < item.qty) {
              throw new BadRequestError(
                `Not enough physical stock for "${prize.name}" - only ${invStockLeft} left in inventory`,
              );
            }
            resultingQty = invStockLeft - item.qty;
            itemLeft.set(inventoryItem.id, resultingQty);
          }

          resolvedItems.push({
            input: item,
            itemName: prize.name,
            prize,
            inventoryItem,
            resultingQty,
          });
        } else {
          const inventoryItem = await lockInventoryItem(item.inventoryItemId!);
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
          assertSellableInventory(inventoryItem);
          const invStockLeft = itemLeft.get(inventoryItem.id)!;
          if (invStockLeft < item.qty) {
            throw new BadRequestError(
              `Not enough stock for "${inventoryItem.name}" - only ${invStockLeft} left`,
            );
          }
          const resultingQty = invStockLeft - item.qty;
          itemLeft.set(inventoryItem.id, resultingQty);

          resolvedItems.push({
            input: item,
            itemName: inventoryItem.name,
            prize: null,
            inventoryItem,
            resultingQty,
          });
        }
      }

      // Every row is written ONCE with its final figure...
      for (const [id, row] of prizeRows) {
        await row.update({ stock: prizeLeft.get(id)! }, { transaction });
      }
      for (const [id, row] of itemRows) {
        await row.update({ stockQty: itemLeft.get(id)! }, { transaction });
      }
      // ...and every line still leaves its own movement-history entry.
      for (const {
        input,
        prize,
        inventoryItem,
        resultingQty,
      } of resolvedItems) {
        if (inventoryItem && resultingQty != null) {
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

      const totalAmount = declaredTotal;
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
            unitPrice: (unitPaiseOf(input) / 100).toFixed(2),
            lineTotal: ((unitPaiseOf(input) * input.qty) / 100).toFixed(2),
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

  // Corrects a mistakenly recorded payment mode on a direct sale.
  // Super Admin and Store Manager only (enforced on the route).
  //
  // Rules, all checked here so no caller can skip them:
  //  - a reason is mandatory (DTO) and is stored with who/when/old mode;
  //  - split ("MIXED") sales cannot be edited here;
  //  - a Store Manager can only fix a sale taken TODAY (IST) at their own
  //    branch; the Super Admin can fix older ones...
  //  - ...but never once that day's cash drawer has been closed, because
  //    the closing figures were already counted and emailed;
  //  - the cash drawer follows automatically (afterUpdate hook in
  //    cashDrawerHooks.service.ts): CASH -> other reverses the cash entry,
  //    other -> CASH adds one. EOD / reports read paymentMode live, so
  //    they follow too.
  async editPaymentMode(
    creator: CreatorContext,
    saleId: string,
    data: EditDirectSalePaymentModeDTO,
  ) {
    return sequelize.transaction(async (transaction: Transaction) => {
      const sale = await DirectSale.findOne({
        where: { id: saleId, tenantId: creator.tenantId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });
      if (!sale) throw new NotFoundError("Direct sale not found");

      if (
        creator.role !== "tenant_super_admin" &&
        !creator.locationIds.includes(sale.locationId)
      ) {
        throw new ForbiddenError("You can only edit sales of your own branch");
      }

      if (sale.paymentMode === "MIXED") {
        throw new BadRequestError(
          "Split payments can't be corrected here. Ask the Super Admin to handle it.",
        );
      }
      if (sale.paymentMode === data.newPaymentMode) {
        throw new BadRequestError(
          `This sale is already recorded as ${data.newPaymentMode}`,
        );
      }

      const saleDate = istDateLabel(new Date(sale.createdAt));
      if (creator.role !== "tenant_super_admin" && saleDate !== istTodayISO()) {
        throw new BadRequestError(
          "A payment mode can only be corrected on the same day the sale was taken. Ask the Super Admin for older sales.",
        );
      }

      const day = await CashDrawerDay.findOne({
        where: {
          tenantId: creator.tenantId,
          locationId: sale.locationId,
          drawerDate: saleDate,
        },
        transaction,
      });
      if (day?.status === "closed") {
        throw new BadRequestError(
          `The cash drawer for ${saleDate} is already closed, so this sale's payment mode can't be changed. Use a manual cash adjustment instead.`,
        );
      }

      await sale.update(
        {
          originalPaymentMode: sale.originalPaymentMode ?? sale.paymentMode,
          paymentMode: data.newPaymentMode,
          paymentModeEditedBy: creator.userId,
          paymentModeEditedAt: new Date(),
          paymentModeEditReason: data.reason,
        } as any,
        { transaction },
      );

      return {
        id: sale.id,
        paymentMode: sale.paymentMode,
        originalPaymentMode: sale.originalPaymentMode,
        paymentModeEditedAt: sale.paymentModeEditedAt,
        paymentModeEditReason: sale.paymentModeEditReason,
        totalAmount: sale.totalAmount,
        receiptNumber: sale.receiptNumber,
      };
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

    // Edge case: list used to 500 ("Undeclared variable: NaN") when page/pageSize
    // were not sent. Default them and keep them sane.
    query.page = Math.max(1, Math.floor(Number(query.page)) || 1);
    query.pageSize = Math.min(
      200,
      Math.max(1, Math.floor(Number(query.pageSize)) || 20),
    );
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
      originalPaymentMode: sale.originalPaymentMode ?? null,
      paymentModeEditReason: sale.paymentModeEditReason ?? null,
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
        unitPrice: Math.round(input.unitPrice * 100) / 100,
        lineTotal: (Math.round(input.unitPrice * 100) * input.qty) / 100,
      })),
    };
  }
}

export default new DirectSaleService();
