// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import inventoryItemRepository from "../repositories/inventoryitem.repository";
// import inventoryMovementRepository from "../repositories/inventorymovement.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import {
//   CreateInventoryItemDTO,
//   UpdateInventoryItemDTO,
//   AdjustStockDTO,
// } from "../dto/inventory.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import InventoryItem from "../db/models/inventoryItem";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();
// const CATEGORIES = [
//   "prize",
//   "fnb",
//   "consumable",
//   "merchandise",
//   "other",
// ] as const;

// class InventoryService {
//   async createItem(creator: CreatorContext, data: CreateInventoryItemDTO) {
//     // Same rule as Expenses and Customers - a Store Manager can only
//     // stock their own branch, tenant_super_admin isn't tied to any one.
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only add inventory for your own branch",
//       );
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

//     return sequelize.transaction(async (transaction: Transaction) => {
//       // NEW - at most one item per location can be the card-stock
//       // tracker. If this create is flagged as the card-stock item,
//       // unset that flag on whatever item currently holds it first, so
//       // cardService's deduction never has to guess which row to use.
//       if (data.is_card_stock) {
//         await InventoryItem.update(
//           { isCardStock: false },
//           {
//             where: {
//               tenantId: creator.tenantId,
//               locationId: data.locationId,
//               isCardStock: true,
//             },
//             transaction,
//           },
//         );
//       }

//       const item = await inventoryItemRepository.createForTenant(
//         creator.tenantId,
//         {
//           locationId: data.locationId,
//           name: data.name,
//           category: data.category ?? "consumable",
//           sku: data.sku ?? null,
//           unit: data.unit ?? "pcs",
//           stockQty: data.stock_qty ?? 0,
//           reorderLevel: data.reorder_level ?? 5,
//           costPrice: (data.cost_price ?? 0).toFixed(2),
//           salePrice: (data.sale_price ?? 0).toFixed(2),
//           description: data.description ?? null,
//           isCardStock: data.is_card_stock ?? false,
//           createdBy: creator.userId,
//         } as any,
//         { transaction },
//       );

//       return this.toSummary(item);
//     });
//   }

//   // tenant_super_admin sees every branch's stock; location_admin (Store
//   // Manager) sees only their own - identical visibility rule to Staff,
//   // Customers, and Expenses.
//   async listItems(creator: CreatorContext, category?: string) {
//     const where: any =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };
//     if (category) where.category = category;

//     const items = await inventoryItemRepository.findAllForTenant(
//       creator.tenantId,
//       { where },
//     );
//     return items
//       .sort((a, b) => a.name.localeCompare(b.name))
//       .map((i) => this.toSummary(i));
//   }

//   // Same branch scoping applied to the KPI summary - a Store Manager's
//   // dashboard should only ever total up numbers from stock they're
//   // actually responsible for.
//   async getSummary(creator: CreatorContext) {
//     const where: any =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };
//     const items = await inventoryItemRepository.findAllForTenant(
//       creator.tenantId,
//       { where },
//     );

//     let lowStock = 0;
//     let outOfStock = 0;
//     let totalValue = 0;
//     const byCategory: Record<string, number> = {};

//     for (const item of items) {
//       const qty = item.stockQty;
//       const cost = parseFloat(item.costPrice);
//       totalValue += qty * cost;
//       if (qty <= 0) outOfStock++;
//       else if (qty <= item.reorderLevel) lowStock++;
//       byCategory[item.category] = (byCategory[item.category] ?? 0) + 1;
//     }

//     for (const cat of CATEGORIES) {
//       if (!(cat in byCategory)) byCategory[cat] = 0;
//     }

//     return {
//       total_items: items.length,
//       low_stock: lowStock,
//       out_of_stock: outOfStock,
//       total_value: totalValue.toFixed(2),
//       by_category: byCategory,
//     };
//   }

//   // Reused by update/delete/adjust/logs so all four enforce the exact
//   // same branch boundary, not four separately-written checks.
//   private async findAccessible(
//     creator: CreatorContext,
//     itemId: string,
//   ): Promise<InventoryItem> {
//     const item = await inventoryItemRepository.findByIdForTenant(
//       creator.tenantId,
//       itemId,
//     );
//     if (!item) {
//       throw new NotFoundError("Inventory item not found");
//     }
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(item.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's inventory",
//       );
//     }
//     return item;
//   }

//   async updateItem(
//     creator: CreatorContext,
//     itemId: string,
//     data: UpdateInventoryItemDTO,
//   ) {
//     const existing = await this.findAccessible(creator, itemId);

//     return sequelize.transaction(async (transaction: Transaction) => {
//       // NEW - same one-per-location guard as createItem, for the case
//       // where an existing item is being flagged as the card tracker
//       // after the fact.
//       if (data.is_card_stock) {
//         await InventoryItem.update(
//           { isCardStock: false },
//           {
//             where: {
//               tenantId: creator.tenantId,
//               locationId: existing.locationId,
//               isCardStock: true,
//             },
//             transaction,
//           },
//         );
//       }

//       const updatePayload: any = {};
//       if (data.name !== undefined) updatePayload.name = data.name;
//       if (data.category !== undefined) updatePayload.category = data.category;
//       if (data.sku !== undefined) updatePayload.sku = data.sku;
//       if (data.unit !== undefined) updatePayload.unit = data.unit;
//       if (data.reorder_level !== undefined)
//         updatePayload.reorderLevel = data.reorder_level;
//       if (data.cost_price !== undefined)
//         updatePayload.costPrice = data.cost_price.toFixed(2);
//       if (data.sale_price !== undefined)
//         updatePayload.salePrice = data.sale_price.toFixed(2);
//       if (data.description !== undefined)
//         updatePayload.description = data.description;
//       if (data.is_card_stock !== undefined)
//         updatePayload.isCardStock = data.is_card_stock;

//       const updated = await inventoryItemRepository.updateForTenant(
//         creator.tenantId,
//         itemId,
//         updatePayload,
//         { transaction },
//       );
//       return this.toSummary(updated!);
//     });
//   }

//   async deleteItem(creator: CreatorContext, itemId: string) {
//     await this.findAccessible(creator, itemId);

//     try {
//       await inventoryItemRepository.deleteForTenant(creator.tenantId, itemId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This item has stock movement history - it can't be deleted. Adjust its stock to 0 instead, or archive it, to keep that history intact.",
//         );
//       }
//       throw err;
//     }
//   }

//   async adjustStock(
//     creator: CreatorContext,
//     itemId: string,
//     data: AdjustStockDTO,
//   ) {
//     await this.findAccessible(creator, itemId);

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const item = await InventoryItem.findOne({
//         where: { id: itemId, tenantId: creator.tenantId },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!item) {
//         throw new NotFoundError("Inventory item not found");
//       }

//       const resultingQty = Math.max(0, item.stockQty + data.change);
//       await item.update({ stockQty: resultingQty }, { transaction });

//       const movement =
//         await inventoryMovementRepository.createWithinTransaction(
//           creator.tenantId,
//           {
//             itemId,
//             changeQty: data.change,
//             reason: data.reason ?? null,
//             resultingQty,
//             operatorId: creator.userId,
//           },
//           transaction,
//         );

//       return { item: this.toSummary(item), movement };
//     });
//   }

//   async getLogs(creator: CreatorContext, itemId: string) {
//     await this.findAccessible(creator, itemId);

//     const movements = await inventoryMovementRepository.findByItemForTenant(
//       creator.tenantId,
//       itemId,
//     );
//     const operatorIds = [...new Set(movements.map((m) => m.operatorId))].filter(
//       (id): id is string => id !== null,
//     );

//     const User = (await import("../db/models/user")).default;
//     const users = operatorIds.length
//       ? await User.findAll({ where: { id: operatorIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     return movements.map((m) => ({
//       id: m.id,
//       change: m.changeQty,
//       reason: m.reason,
//       resulting_qty: m.resultingQty,
//       operator_name: m.operatorId
//         ? (userMap.get(m.operatorId) ?? "Unknown")
//         : "System",
//       created_at: m.createdAt,
//     }));
//   }

//   private toSummary(item: InventoryItem) {
//     const qty = item.stockQty;
//     const cost = parseFloat(item.costPrice);
//     return {
//       id: item.id,
//       locationId: item.locationId,
//       name: item.name,
//       category: item.category,
//       sku: item.sku,
//       unit: item.unit,
//       stock_qty: qty,
//       reorder_level: item.reorderLevel,
//       cost_price: item.costPrice,
//       sale_price: item.salePrice,
//       description: item.description,
//       is_card_stock: item.isCardStock,
//       low_stock: qty > 0 && qty <= item.reorderLevel,
//       stock_value: (qty * cost).toFixed(2),
//     };
//   }
// }

// export default new InventoryService();

import { Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import inventoryItemRepository from "../repositories/inventoryitem.repository";
import inventoryMovementRepository from "../repositories/inventorymovement.repository";
import { LocationRepository } from "../repositories/location.repository";
import {
  CreateInventoryItemDTO,
  UpdateInventoryItemDTO,
  AdjustStockDTO,
} from "../dto/inventory.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import InventoryItem from "../db/models/inventoryItem";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const locationRepository = new LocationRepository();
const CATEGORIES = [
  "prize",
  "fnb",
  "consumable",
  "merchandise",
  "other",
] as const;

class InventoryService {
  async createItem(creator: CreatorContext, data: CreateInventoryItemDTO) {
    // Same rule as Expenses and Customers - a Store Manager can only
    // stock their own branch, tenant_super_admin isn't tied to any one.
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new ForbiddenError(
        "You can only add inventory for your own branch",
      );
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

    return sequelize.transaction(async (transaction: Transaction) => {
      // NEW - at most one item per location can be the card-stock
      // tracker. If this create is flagged as the card-stock item,
      // unset that flag on whatever item currently holds it first, so
      // cardService's deduction never has to guess which row to use.
      if (data.is_card_stock) {
        await InventoryItem.update(
          { isCardStock: false },
          {
            where: {
              tenantId: creator.tenantId,
              locationId: data.locationId,
              isCardStock: true,
            },
            transaction,
          },
        );
      }

      // NEW (Phase 3) - same one-per-location rule as is_card_stock
      // above, now for the item that represents physical tickets.
      if (data.is_ticket_stock) {
        await InventoryItem.update(
          { isTicketStock: false },
          {
            where: {
              tenantId: creator.tenantId,
              locationId: data.locationId,
              isTicketStock: true,
            },
            transaction,
          },
        );
      }

      const item = await inventoryItemRepository.createForTenant(
        creator.tenantId,
        {
          locationId: data.locationId,
          name: data.name,
          category: data.category ?? "consumable",
          sku: data.sku ?? null,
          unit: data.unit ?? "pcs",
          stockQty: data.stock_qty ?? 0,
          reorderLevel: data.reorder_level ?? 5,
          costPrice: (data.cost_price ?? 0).toFixed(2),
          salePrice: (data.sale_price ?? 0).toFixed(2),
          description: data.description ?? null,
          isCardStock: data.is_card_stock ?? false,
          isTicketStock: data.is_ticket_stock ?? false,
          createdBy: creator.userId,
        } as any,
        { transaction },
      );

      return this.toSummary(item);
    });
  }

  // tenant_super_admin sees every branch's stock; location_admin (Store
  // Manager) sees only their own - identical visibility rule to Staff,
  // Customers, and Expenses.
  async listItems(creator: CreatorContext, category?: string) {
    const where: any =
      creator.role === "tenant_super_admin"
        ? {}
        : { locationId: creator.locationIds };
    if (category) where.category = category;

    const items = await inventoryItemRepository.findAllForTenant(
      creator.tenantId,
      { where },
    );
    return items
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((i) => this.toSummary(i));
  }

  // Same branch scoping applied to the KPI summary - a Store Manager's
  // dashboard should only ever total up numbers from stock they're
  // actually responsible for.
  async getSummary(creator: CreatorContext) {
    const where: any =
      creator.role === "tenant_super_admin"
        ? {}
        : { locationId: creator.locationIds };
    const items = await inventoryItemRepository.findAllForTenant(
      creator.tenantId,
      { where },
    );

    let lowStock = 0;
    let outOfStock = 0;
    let totalValue = 0;
    const byCategory: Record<string, number> = {};

    for (const item of items) {
      const qty = item.stockQty;
      const cost = parseFloat(item.costPrice);
      totalValue += qty * cost;
      if (qty <= 0) outOfStock++;
      else if (qty <= item.reorderLevel) lowStock++;
      byCategory[item.category] = (byCategory[item.category] ?? 0) + 1;
    }

    for (const cat of CATEGORIES) {
      if (!(cat in byCategory)) byCategory[cat] = 0;
    }

    return {
      total_items: items.length,
      low_stock: lowStock,
      out_of_stock: outOfStock,
      total_value: totalValue.toFixed(2),
      by_category: byCategory,
    };
  }

  // Reused by update/delete/adjust/logs so all four enforce the exact
  // same branch boundary, not four separately-written checks.
  private async findAccessible(
    creator: CreatorContext,
    itemId: string,
  ): Promise<InventoryItem> {
    const item = await inventoryItemRepository.findByIdForTenant(
      creator.tenantId,
      itemId,
    );
    if (!item) {
      throw new NotFoundError("Inventory item not found");
    }
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(item.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's inventory",
      );
    }
    return item;
  }

  async updateItem(
    creator: CreatorContext,
    itemId: string,
    data: UpdateInventoryItemDTO,
  ) {
    const existing = await this.findAccessible(creator, itemId);

    return sequelize.transaction(async (transaction: Transaction) => {
      // NEW - same one-per-location guard as createItem, for the case
      // where an existing item is being flagged as the card tracker
      // after the fact.
      if (data.is_card_stock) {
        await InventoryItem.update(
          { isCardStock: false },
          {
            where: {
              tenantId: creator.tenantId,
              locationId: existing.locationId,
              isCardStock: true,
            },
            transaction,
          },
        );
      }

      // NEW (Phase 3) - same one-per-location guard, editable after
      // creation too, just like is_card_stock.
      if (data.is_ticket_stock) {
        await InventoryItem.update(
          { isTicketStock: false },
          {
            where: {
              tenantId: creator.tenantId,
              locationId: existing.locationId,
              isTicketStock: true,
            },
            transaction,
          },
        );
      }

      const updatePayload: any = {};
      if (data.name !== undefined) updatePayload.name = data.name;
      if (data.category !== undefined) updatePayload.category = data.category;
      if (data.sku !== undefined) updatePayload.sku = data.sku;
      if (data.unit !== undefined) updatePayload.unit = data.unit;
      if (data.reorder_level !== undefined)
        updatePayload.reorderLevel = data.reorder_level;
      if (data.cost_price !== undefined)
        updatePayload.costPrice = data.cost_price.toFixed(2);
      if (data.sale_price !== undefined)
        updatePayload.salePrice = data.sale_price.toFixed(2);
      if (data.description !== undefined)
        updatePayload.description = data.description;
      if (data.is_card_stock !== undefined)
        updatePayload.isCardStock = data.is_card_stock;
      if (data.is_ticket_stock !== undefined)
        updatePayload.isTicketStock = data.is_ticket_stock;

      const updated = await inventoryItemRepository.updateForTenant(
        creator.tenantId,
        itemId,
        updatePayload,
        { transaction },
      );
      return this.toSummary(updated!);
    });
  }

  async deleteItem(creator: CreatorContext, itemId: string) {
    await this.findAccessible(creator, itemId);

    try {
      await inventoryItemRepository.deleteForTenant(creator.tenantId, itemId);
    } catch (err: any) {
      if (err?.name === "SequelizeForeignKeyConstraintError") {
        throw new BadRequestError(
          "This item has stock movement history - it can't be deleted. Adjust its stock to 0 instead, or archive it, to keep that history intact.",
        );
      }
      throw err;
    }
  }

  async adjustStock(
    creator: CreatorContext,
    itemId: string,
    data: AdjustStockDTO,
  ) {
    await this.findAccessible(creator, itemId);

    return sequelize.transaction(async (transaction: Transaction) => {
      const item = await InventoryItem.findOne({
        where: { id: itemId, tenantId: creator.tenantId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });
      if (!item) {
        throw new NotFoundError("Inventory item not found");
      }

      const resultingQty = Math.max(0, item.stockQty + data.change);
      await item.update({ stockQty: resultingQty }, { transaction });

      const movement =
        await inventoryMovementRepository.createWithinTransaction(
          creator.tenantId,
          {
            itemId,
            changeQty: data.change,
            reason: data.reason ?? null,
            resultingQty,
            operatorId: creator.userId,
          },
          transaction,
        );

      return { item: this.toSummary(item), movement };
    });
  }

  async getLogs(creator: CreatorContext, itemId: string) {
    await this.findAccessible(creator, itemId);

    const movements = await inventoryMovementRepository.findByItemForTenant(
      creator.tenantId,
      itemId,
    );
    const operatorIds = [...new Set(movements.map((m) => m.operatorId))].filter(
      (id): id is string => id !== null,
    );

    const User = (await import("../db/models/user")).default;
    const users = operatorIds.length
      ? await User.findAll({ where: { id: operatorIds } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    return movements.map((m) => ({
      id: m.id,
      change: m.changeQty,
      reason: m.reason,
      resulting_qty: m.resultingQty,
      operator_name: m.operatorId
        ? (userMap.get(m.operatorId) ?? "Unknown")
        : "System",
      created_at: m.createdAt,
    }));
  }

  private toSummary(item: InventoryItem) {
    const qty = item.stockQty;
    const cost = parseFloat(item.costPrice);
    return {
      id: item.id,
      locationId: item.locationId,
      name: item.name,
      category: item.category,
      sku: item.sku,
      unit: item.unit,
      stock_qty: qty,
      reorder_level: item.reorderLevel,
      cost_price: item.costPrice,
      sale_price: item.salePrice,
      description: item.description,
      is_card_stock: item.isCardStock,
      is_ticket_stock: item.isTicketStock,
      low_stock: qty > 0 && qty <= item.reorderLevel,
      stock_value: (qty * cost).toFixed(2),
    };
  }
}

export default new InventoryService();
