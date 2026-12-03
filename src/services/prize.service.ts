// // // // import prizeRepository from "../repositories/prize.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import { CreatePrizeDTO, ReceiveStockDTO } from "../dto/prize.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // // } from "../utils/errors/app.error";
// // // // import { Transaction } from "sequelize";
// // // // import sequelize from "../db/models/sequelize";
// // // // import Prize from "../db/models/prize";
// // // // import InventoryItem from "../db/models/inventoryItem";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // const locationRepository = new LocationRepository();

// // // // class PrizeService {
// // // //   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(data.locationId)
// // // //     ) {
// // // //       throw new ForbiddenError("You can only add prizes for your own branch");
// // // //     }
// // // //     const location = await locationRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       data.locationId,
// // // //     );
// // // //     if (!location) {
// // // //       throw new BadRequestError(
// // // //         `Location ${data.locationId} not found for this tenant`,
// // // //       );
// // // //     }

// // // //     // If this prize is linked to a real Inventory item, that item must
// // // //     // exist and belong to the SAME branch - linking a prize at Branch A
// // // //     // to stock physically sitting at Branch B would let a redemption
// // // //     // there deplete inventory it has no real access to.
// // // //     if (data.inventory_item_id) {
// // // //       const item = await InventoryItem.findOne({
// // // //         where: {
// // // //           id: data.inventory_item_id,
// // // //           tenantId: creator.tenantId,
// // // //           locationId: data.locationId,
// // // //         },
// // // //       });
// // // //       if (!item) {
// // // //         throw new BadRequestError(
// // // //           "inventory_item_id must reference an item at the same branch",
// // // //         );
// // // //       }
// // // //     }

// // // //     const prize = await prizeRepository.createForTenant(creator.tenantId, {
// // // //       locationId: data.locationId,
// // // //       inventoryItemId: data.inventory_item_id ?? null,
// // // //       name: data.name,
// // // //       category: data.category ?? "Toys",
// // // //       ticketCost: data.ticket_cost,
// // // //       stock: data.stock ?? 0,
// // // //       minStock: data.min_stock ?? 10,
// // // //       createdBy: creator.userId,
// // // //     } as any);
// // // //     return this.toSummary(prize);
// // // //   }

// // // //   async listPrizes(creator: CreatorContext) {
// // // //     const where =
// // // //       creator.role === "tenant_super_admin"
// // // //         ? {}
// // // //         : { locationId: creator.locationIds };
// // // //     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
// // // //       where: where as any,
// // // //       order: [["name", "ASC"]],
// // // //     });
// // // //     return prizes.map((p) => this.toSummary(p));
// // // //   }

// // // //   private async findAccessible(
// // // //     creator: CreatorContext,
// // // //     prizeId: string,
// // // //   ): Promise<Prize> {
// // // //     const prize = await prizeRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       prizeId,
// // // //     );
// // // //     if (!prize) throw new NotFoundError("Prize not found");
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(prize.locationId)
// // // //     ) {
// // // //       throw new ForbiddenError("You don't have access to this branch's prizes");
// // // //     }
// // // //     return prize;
// // // //   }

// // // //   // Receiving stock updates the prize count directly - it does NOT
// // // //   // touch a linked inventory item, since "receiving new prize stock"
// // // //   // and "receiving new sellable inventory" are different real-world
// // // //   // events even for the same physical product (a vendor delivery might
// // // //   // be earmarked entirely for redemption, not for sale). Only the
// // // //   // DEPLETION side (a redemption happening) is kept in sync - see
// // // //   // redemptionService.
// // // //   async receiveStock(
// // // //     creator: CreatorContext,
// // // //     prizeId: string,
// // // //     data: ReceiveStockDTO,
// // // //   ) {
// // // //     await this.findAccessible(creator, prizeId);

// // // //     return sequelize.transaction(async (transaction: Transaction) => {
// // // //       const prize = await Prize.findOne({
// // // //         where: { id: prizeId, tenantId: creator.tenantId },
// // // //         transaction,
// // // //         lock: Transaction.LOCK.UPDATE,
// // // //       });
// // // //       if (!prize) throw new NotFoundError("Prize not found");

// // // //       await prize.update({ stock: prize.stock + data.qty }, { transaction });
// // // //       return this.toSummary(prize);
// // // //     });
// // // //   }

// // // //   async deletePrize(creator: CreatorContext, prizeId: string) {
// // // //     await this.findAccessible(creator, prizeId);

// // // //     try {
// // // //       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
// // // //     } catch (err: any) {
// // // //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// // // //         throw new BadRequestError(
// // // //           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
// // // //         );
// // // //       }
// // // //       throw err;
// // // //     }
// // // //   }

// // // //   private toSummary(prize: Prize) {
// // // //     return {
// // // //       id: prize.id,
// // // //       locationId: prize.locationId,
// // // //       inventory_item_id: prize.inventoryItemId,
// // // //       name: prize.name,
// // // //       category: prize.category,
// // // //       ticket_cost: prize.ticketCost,
// // // //       stock: prize.stock,
// // // //       min_stock: prize.minStock,
// // // //     };
// // // //   }
// // // // }

// // // // export default new PrizeService();

// // // import prizeRepository from "../repositories/prize.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import {
// // //   CreatePrizeDTO,
// // //   ReceiveStockDTO,
// // //   UpdatePrizeDTO,
// // // } from "../dto/prize.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import { Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import Prize from "../db/models/prize";
// // // import InventoryItem from "../db/models/inventoryItem";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // const locationRepository = new LocationRepository();

// // // class PrizeService {
// // //   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only add prizes for your own branch");
// // //     }
// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     // If this prize is linked to a real Inventory item, that item must
// // //     // exist and belong to the SAME branch - linking a prize at Branch A
// // //     // to stock physically sitting at Branch B would let a redemption
// // //     // there deplete inventory it has no real access to.
// // //     if (data.inventory_item_id) {
// // //       const item = await InventoryItem.findOne({
// // //         where: {
// // //           id: data.inventory_item_id,
// // //           tenantId: creator.tenantId,
// // //           locationId: data.locationId,
// // //         },
// // //       });
// // //       if (!item) {
// // //         throw new BadRequestError(
// // //           "inventory_item_id must reference an item at the same branch",
// // //         );
// // //       }
// // //     }

// // //     const prize = await prizeRepository.createForTenant(creator.tenantId, {
// // //       locationId: data.locationId,
// // //       inventoryItemId: data.inventory_item_id ?? null,
// // //       name: data.name,
// // //       category: data.category ?? "Toys",
// // //       ticketCost: data.ticket_cost,
// // //       stock: data.stock ?? 0,
// // //       minStock: data.min_stock ?? 10,
// // //       createdBy: creator.userId,
// // //     } as any);
// // //     return this.toSummary(prize);
// // //   }

// // //   async listPrizes(creator: CreatorContext) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? {}
// // //         : { locationId: creator.locationIds };
// // //     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
// // //       where: where as any,
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return prizes.map((p) => this.toSummary(p));
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     prizeId: string,
// // //   ): Promise<Prize> {
// // //     const prize = await prizeRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       prizeId,
// // //     );
// // //     if (!prize) throw new NotFoundError("Prize not found");
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(prize.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You don't have access to this branch's prizes");
// // //     }
// // //     return prize;
// // //   }

// // //   // Receiving stock updates the prize count directly - it does NOT
// // //   // touch a linked inventory item, since "receiving new prize stock"
// // //   // and "receiving new sellable inventory" are different real-world
// // //   // events even for the same physical product (a vendor delivery might
// // //   // be earmarked entirely for redemption, not for sale). Only the
// // //   // DEPLETION side (a redemption happening) is kept in sync - see
// // //   // redemptionService.
// // //   async receiveStock(
// // //     creator: CreatorContext,
// // //     prizeId: string,
// // //     data: ReceiveStockDTO,
// // //   ) {
// // //     await this.findAccessible(creator, prizeId);

// // //     return sequelize.transaction(async (transaction: Transaction) => {
// // //       const prize = await Prize.findOne({
// // //         where: { id: prizeId, tenantId: creator.tenantId },
// // //         transaction,
// // //         lock: Transaction.LOCK.UPDATE,
// // //       });
// // //       if (!prize) throw new NotFoundError("Prize not found");

// // //       await prize.update({ stock: prize.stock + data.qty }, { transaction });
// // //       return this.toSummary(prize);
// // //     });
// // //   }

// // //   // NEW (Prize catalog disable/enable + direct stock set) - the
// // //   // router restricts this to tenant_super_admin/location_admin
// // //   // already (see prize.router.ts), findAccessible below additionally
// // //   // confirms a location_admin only touches their OWN branch's prizes,
// // //   // same branch-scoping every other prize action already has.
// // //   async updatePrize(
// // //     creator: CreatorContext,
// // //     prizeId: string,
// // //     data: UpdatePrizeDTO,
// // //   ) {
// // //     await this.findAccessible(creator, prizeId);

// // //     return sequelize.transaction(async (transaction: Transaction) => {
// // //       const prize = await Prize.findOne({
// // //         where: { id: prizeId, tenantId: creator.tenantId },
// // //         transaction,
// // //         lock: Transaction.LOCK.UPDATE,
// // //       });
// // //       if (!prize) throw new NotFoundError("Prize not found");

// // //       const updates: Partial<{ isActive: boolean; stock: number }> = {};
// // //       if (data.is_active !== undefined) updates.isActive = data.is_active;
// // //       if (data.stock !== undefined) updates.stock = data.stock;

// // //       await prize.update(updates, { transaction });
// // //       return this.toSummary(prize);
// // //     });
// // //   }

// // //   async deletePrize(creator: CreatorContext, prizeId: string) {
// // //     await this.findAccessible(creator, prizeId);

// // //     try {
// // //       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
// // //     } catch (err: any) {
// // //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// // //         throw new BadRequestError(
// // //           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
// // //         );
// // //       }
// // //       throw err;
// // //     }
// // //   }

// // //   private toSummary(prize: Prize) {
// // //     return {
// // //       id: prize.id,
// // //       locationId: prize.locationId,
// // //       inventory_item_id: prize.inventoryItemId,
// // //       name: prize.name,
// // //       category: prize.category,
// // //       ticket_cost: prize.ticketCost,
// // //       stock: prize.stock,
// // //       min_stock: prize.minStock,
// // //       is_active: prize.isActive,
// // //     };
// // //   }
// // // }

// // // export default new PrizeService();

// // // import prizeRepository from "../repositories/prize.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreatePrizeDTO, ReceiveStockDTO } from "../dto/prize.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import { Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import Prize from "../db/models/prize";
// // // import InventoryItem from "../db/models/inventoryItem";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // const locationRepository = new LocationRepository();

// // // class PrizeService {
// // //   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only add prizes for your own branch");
// // //     }
// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     // If this prize is linked to a real Inventory item, that item must
// // //     // exist and belong to the SAME branch - linking a prize at Branch A
// // //     // to stock physically sitting at Branch B would let a redemption
// // //     // there deplete inventory it has no real access to.
// // //     if (data.inventory_item_id) {
// // //       const item = await InventoryItem.findOne({
// // //         where: {
// // //           id: data.inventory_item_id,
// // //           tenantId: creator.tenantId,
// // //           locationId: data.locationId,
// // //         },
// // //       });
// // //       if (!item) {
// // //         throw new BadRequestError(
// // //           "inventory_item_id must reference an item at the same branch",
// // //         );
// // //       }
// // //     }

// // //     const prize = await prizeRepository.createForTenant(creator.tenantId, {
// // //       locationId: data.locationId,
// // //       inventoryItemId: data.inventory_item_id ?? null,
// // //       name: data.name,
// // //       category: data.category ?? "Toys",
// // //       ticketCost: data.ticket_cost,
// // //       stock: data.stock ?? 0,
// // //       minStock: data.min_stock ?? 10,
// // //       createdBy: creator.userId,
// // //     } as any);
// // //     return this.toSummary(prize);
// // //   }

// // //   async listPrizes(creator: CreatorContext) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? {}
// // //         : { locationId: creator.locationIds };
// // //     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
// // //       where: where as any,
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return prizes.map((p) => this.toSummary(p));
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     prizeId: string,
// // //   ): Promise<Prize> {
// // //     const prize = await prizeRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       prizeId,
// // //     );
// // //     if (!prize) throw new NotFoundError("Prize not found");
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(prize.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You don't have access to this branch's prizes");
// // //     }
// // //     return prize;
// // //   }

// // //   // Receiving stock updates the prize count directly - it does NOT
// // //   // touch a linked inventory item, since "receiving new prize stock"
// // //   // and "receiving new sellable inventory" are different real-world
// // //   // events even for the same physical product (a vendor delivery might
// // //   // be earmarked entirely for redemption, not for sale). Only the
// // //   // DEPLETION side (a redemption happening) is kept in sync - see
// // //   // redemptionService.
// // //   async receiveStock(
// // //     creator: CreatorContext,
// // //     prizeId: string,
// // //     data: ReceiveStockDTO,
// // //   ) {
// // //     await this.findAccessible(creator, prizeId);

// // //     return sequelize.transaction(async (transaction: Transaction) => {
// // //       const prize = await Prize.findOne({
// // //         where: { id: prizeId, tenantId: creator.tenantId },
// // //         transaction,
// // //         lock: Transaction.LOCK.UPDATE,
// // //       });
// // //       if (!prize) throw new NotFoundError("Prize not found");

// // //       await prize.update({ stock: prize.stock + data.qty }, { transaction });
// // //       return this.toSummary(prize);
// // //     });
// // //   }

// // //   async deletePrize(creator: CreatorContext, prizeId: string) {
// // //     await this.findAccessible(creator, prizeId);

// // //     try {
// // //       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
// // //     } catch (err: any) {
// // //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// // //         throw new BadRequestError(
// // //           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
// // //         );
// // //       }
// // //       throw err;
// // //     }
// // //   }

// // //   private toSummary(prize: Prize) {
// // //     return {
// // //       id: prize.id,
// // //       locationId: prize.locationId,
// // //       inventory_item_id: prize.inventoryItemId,
// // //       name: prize.name,
// // //       category: prize.category,
// // //       ticket_cost: prize.ticketCost,
// // //       stock: prize.stock,
// // //       min_stock: prize.minStock,
// // //     };
// // //   }
// // // }

// // // export default new PrizeService();

// // import prizeRepository from "../repositories/prize.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import {
// //   CreatePrizeDTO,
// //   ReceiveStockDTO,
// //   UpdatePrizeDTO,
// // } from "../dto/prize.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import { Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Prize from "../db/models/prize";
// // import InventoryItem from "../db/models/inventoryItem";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class PrizeService {
// //   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only add prizes for your own branch");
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

// //     // If this prize is linked to a real Inventory item, that item must
// //     // exist and belong to the SAME branch - linking a prize at Branch A
// //     // to stock physically sitting at Branch B would let a redemption
// //     // there deplete inventory it has no real access to.
// //     if (data.inventory_item_id) {
// //       const item = await InventoryItem.findOne({
// //         where: {
// //           id: data.inventory_item_id,
// //           tenantId: creator.tenantId,
// //           locationId: data.locationId,
// //         },
// //       });
// //       if (!item) {
// //         throw new BadRequestError(
// //           "inventory_item_id must reference an item at the same branch",
// //         );
// //       }
// //     }

// //     const prize = await prizeRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       inventoryItemId: data.inventory_item_id ?? null,
// //       name: data.name,
// //       category: data.category ?? "Toys",
// //       ticketCost: data.ticket_cost,
// //       stock: data.stock ?? 0,
// //       minStock: data.min_stock ?? 10,
// //       salePrice:
// //         data.sale_price != null ? Number(data.sale_price).toFixed(2) : null,
// //       createdBy: creator.userId,
// //     } as any);
// //     return this.toSummary(prize);
// //   }

// //   async listPrizes(creator: CreatorContext) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };
// //     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
// //       where: where as any,
// //       order: [["name", "ASC"]],
// //     });
// //     return prizes.map((p) => this.toSummary(p));
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     prizeId: string,
// //   ): Promise<Prize> {
// //     const prize = await prizeRepository.findByIdForTenant(
// //       creator.tenantId,
// //       prizeId,
// //     );
// //     if (!prize) throw new NotFoundError("Prize not found");
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(prize.locationId)
// //     ) {
// //       throw new ForbiddenError("You don't have access to this branch's prizes");
// //     }
// //     return prize;
// //   }

// //   // Receiving stock updates the prize count directly - it does NOT
// //   // touch a linked inventory item, since "receiving new prize stock"
// //   // and "receiving new sellable inventory" are different real-world
// //   // events even for the same physical product (a vendor delivery might
// //   // be earmarked entirely for redemption, not for sale). Only the
// //   // DEPLETION side (a redemption happening) is kept in sync - see
// //   // redemptionService.
// //   async receiveStock(
// //     creator: CreatorContext,
// //     prizeId: string,
// //     data: ReceiveStockDTO,
// //   ) {
// //     await this.findAccessible(creator, prizeId);

// //     return sequelize.transaction(async (transaction: Transaction) => {
// //       const prize = await Prize.findOne({
// //         where: { id: prizeId, tenantId: creator.tenantId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!prize) throw new NotFoundError("Prize not found");

// //       await prize.update({ stock: prize.stock + data.qty }, { transaction });
// //       return this.toSummary(prize);
// //     });
// //   }

// //   // NEW (Prize catalog disable/enable + direct stock set) - the
// //   // router restricts this to tenant_super_admin/location_admin
// //   // already (see prize.router.ts), findAccessible below additionally
// //   // confirms a location_admin only touches their OWN branch's prizes,
// //   // same branch-scoping every other prize action already has.
// //   async updatePrize(
// //     creator: CreatorContext,
// //     prizeId: string,
// //     data: UpdatePrizeDTO,
// //   ) {
// //     await this.findAccessible(creator, prizeId);

// //     return sequelize.transaction(async (transaction: Transaction) => {
// //       const prize = await Prize.findOne({
// //         where: { id: prizeId, tenantId: creator.tenantId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!prize) throw new NotFoundError("Prize not found");

// //       const updates: Partial<{
// //         isActive: boolean;
// //         stock: number;
// //         salePrice: string | null;
// //       }> = {};
// //       if (data.is_active !== undefined) updates.isActive = data.is_active;
// //       if (data.stock !== undefined) updates.stock = data.stock;
// //       if (data.sale_price !== undefined) {
// //         updates.salePrice =
// //           data.sale_price === null ? null : Number(data.sale_price).toFixed(2);
// //       }

// //       await prize.update(updates, { transaction });
// //       return this.toSummary(prize);
// //     });
// //   }

// //   async deletePrize(creator: CreatorContext, prizeId: string) {
// //     await this.findAccessible(creator, prizeId);

// //     try {
// //       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
// //         );
// //       }
// //       throw err;
// //     }
// //   }

// //   private toSummary(prize: Prize) {
// //     return {
// //       id: prize.id,
// //       locationId: prize.locationId,
// //       inventory_item_id: prize.inventoryItemId,
// //       name: prize.name,
// //       category: prize.category,
// //       ticket_cost: prize.ticketCost,
// //       stock: prize.stock,
// //       min_stock: prize.minStock,
// //       sale_price: prize.salePrice ?? null,
// //       is_active: prize.isActive,
// //     };
// //   }
// // }

// // export default new PrizeService();

// // // import prizeRepository from "../repositories/prize.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreatePrizeDTO, ReceiveStockDTO } from "../dto/prize.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import { Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import Prize from "../db/models/prize";
// // // import InventoryItem from "../db/models/inventoryItem";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // const locationRepository = new LocationRepository();

// // // class PrizeService {
// // //   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only add prizes for your own branch");
// // //     }
// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     // If this prize is linked to a real Inventory item, that item must
// // //     // exist and belong to the SAME branch - linking a prize at Branch A
// // //     // to stock physically sitting at Branch B would let a redemption
// // //     // there deplete inventory it has no real access to.
// // //     if (data.inventory_item_id) {
// // //       const item = await InventoryItem.findOne({
// // //         where: {
// // //           id: data.inventory_item_id,
// // //           tenantId: creator.tenantId,
// // //           locationId: data.locationId,
// // //         },
// // //       });
// // //       if (!item) {
// // //         throw new BadRequestError(
// // //           "inventory_item_id must reference an item at the same branch",
// // //         );
// // //       }
// // //     }

// // //     const prize = await prizeRepository.createForTenant(creator.tenantId, {
// // //       locationId: data.locationId,
// // //       inventoryItemId: data.inventory_item_id ?? null,
// // //       name: data.name,
// // //       category: data.category ?? "Toys",
// // //       ticketCost: data.ticket_cost,
// // //       stock: data.stock ?? 0,
// // //       minStock: data.min_stock ?? 10,
// // //       createdBy: creator.userId,
// // //     } as any);
// // //     return this.toSummary(prize);
// // //   }

// // //   async listPrizes(creator: CreatorContext) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? {}
// // //         : { locationId: creator.locationIds };
// // //     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
// // //       where: where as any,
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return prizes.map((p) => this.toSummary(p));
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     prizeId: string,
// // //   ): Promise<Prize> {
// // //     const prize = await prizeRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       prizeId,
// // //     );
// // //     if (!prize) throw new NotFoundError("Prize not found");
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(prize.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You don't have access to this branch's prizes");
// // //     }
// // //     return prize;
// // //   }

// // //   // Receiving stock updates the prize count directly - it does NOT
// // //   // touch a linked inventory item, since "receiving new prize stock"
// // //   // and "receiving new sellable inventory" are different real-world
// // //   // events even for the same physical product (a vendor delivery might
// // //   // be earmarked entirely for redemption, not for sale). Only the
// // //   // DEPLETION side (a redemption happening) is kept in sync - see
// // //   // redemptionService.
// // //   async receiveStock(
// // //     creator: CreatorContext,
// // //     prizeId: string,
// // //     data: ReceiveStockDTO,
// // //   ) {
// // //     await this.findAccessible(creator, prizeId);

// // //     return sequelize.transaction(async (transaction: Transaction) => {
// // //       const prize = await Prize.findOne({
// // //         where: { id: prizeId, tenantId: creator.tenantId },
// // //         transaction,
// // //         lock: Transaction.LOCK.UPDATE,
// // //       });
// // //       if (!prize) throw new NotFoundError("Prize not found");

// // //       await prize.update({ stock: prize.stock + data.qty }, { transaction });
// // //       return this.toSummary(prize);
// // //     });
// // //   }

// // //   async deletePrize(creator: CreatorContext, prizeId: string) {
// // //     await this.findAccessible(creator, prizeId);

// // //     try {
// // //       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
// // //     } catch (err: any) {
// // //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// // //         throw new BadRequestError(
// // //           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
// // //         );
// // //       }
// // //       throw err;
// // //     }
// // //   }

// // //   private toSummary(prize: Prize) {
// // //     return {
// // //       id: prize.id,
// // //       locationId: prize.locationId,
// // //       inventory_item_id: prize.inventoryItemId,
// // //       name: prize.name,
// // //       category: prize.category,
// // //       ticket_cost: prize.ticketCost,
// // //       stock: prize.stock,
// // //       min_stock: prize.minStock,
// // //     };
// // //   }
// // // }

// // // export default new PrizeService();

// // import prizeRepository from "../repositories/prize.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import {
// //   CreatePrizeDTO,
// //   ReceiveStockDTO,
// //   UpdatePrizeDTO,
// // } from "../dto/prize.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import { Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Prize from "../db/models/prize";
// // import InventoryItem from "../db/models/inventoryItem";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class PrizeService {
// //   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only add prizes for your own branch");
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

// //     // If this prize is linked to a real Inventory item, that item must
// //     // exist and belong to the SAME branch - linking a prize at Branch A
// //     // to stock physically sitting at Branch B would let a redemption
// //     // there deplete inventory it has no real access to.
// //     if (data.inventory_item_id) {
// //       const item = await InventoryItem.findOne({
// //         where: {
// //           id: data.inventory_item_id,
// //           tenantId: creator.tenantId,
// //           locationId: data.locationId,
// //         },
// //       });
// //       if (!item) {
// //         throw new BadRequestError(
// //           "inventory_item_id must reference an item at the same branch",
// //         );
// //       }
// //     }

// //     const prize = await prizeRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       inventoryItemId: data.inventory_item_id ?? null,
// //       name: data.name,
// //       category: data.category ?? "Toys",
// //       ticketCost: data.ticket_cost,
// //       stock: data.stock ?? 0,
// //       minStock: data.min_stock ?? 10,
// //       createdBy: creator.userId,
// //     } as any);
// //     return this.toSummary(prize);
// //   }

// //   async listPrizes(creator: CreatorContext) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };
// //     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
// //       where: where as any,
// //       order: [["name", "ASC"]],
// //     });
// //     return prizes.map((p) => this.toSummary(p));
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     prizeId: string,
// //   ): Promise<Prize> {
// //     const prize = await prizeRepository.findByIdForTenant(
// //       creator.tenantId,
// //       prizeId,
// //     );
// //     if (!prize) throw new NotFoundError("Prize not found");
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(prize.locationId)
// //     ) {
// //       throw new ForbiddenError("You don't have access to this branch's prizes");
// //     }
// //     return prize;
// //   }

// //   // Receiving stock updates the prize count directly - it does NOT
// //   // touch a linked inventory item, since "receiving new prize stock"
// //   // and "receiving new sellable inventory" are different real-world
// //   // events even for the same physical product (a vendor delivery might
// //   // be earmarked entirely for redemption, not for sale). Only the
// //   // DEPLETION side (a redemption happening) is kept in sync - see
// //   // redemptionService.
// //   async receiveStock(
// //     creator: CreatorContext,
// //     prizeId: string,
// //     data: ReceiveStockDTO,
// //   ) {
// //     await this.findAccessible(creator, prizeId);

// //     return sequelize.transaction(async (transaction: Transaction) => {
// //       const prize = await Prize.findOne({
// //         where: { id: prizeId, tenantId: creator.tenantId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!prize) throw new NotFoundError("Prize not found");

// //       await prize.update({ stock: prize.stock + data.qty }, { transaction });
// //       return this.toSummary(prize);
// //     });
// //   }

// //   // NEW (Prize catalog disable/enable + direct stock set) - the
// //   // router restricts this to tenant_super_admin/location_admin
// //   // already (see prize.router.ts), findAccessible below additionally
// //   // confirms a location_admin only touches their OWN branch's prizes,
// //   // same branch-scoping every other prize action already has.
// //   async updatePrize(
// //     creator: CreatorContext,
// //     prizeId: string,
// //     data: UpdatePrizeDTO,
// //   ) {
// //     await this.findAccessible(creator, prizeId);

// //     return sequelize.transaction(async (transaction: Transaction) => {
// //       const prize = await Prize.findOne({
// //         where: { id: prizeId, tenantId: creator.tenantId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!prize) throw new NotFoundError("Prize not found");

// //       const updates: Partial<{ isActive: boolean; stock: number }> = {};
// //       if (data.is_active !== undefined) updates.isActive = data.is_active;
// //       if (data.stock !== undefined) updates.stock = data.stock;

// //       await prize.update(updates, { transaction });
// //       return this.toSummary(prize);
// //     });
// //   }

// //   async deletePrize(creator: CreatorContext, prizeId: string) {
// //     await this.findAccessible(creator, prizeId);

// //     try {
// //       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
// //         );
// //       }
// //       throw err;
// //     }
// //   }

// //   private toSummary(prize: Prize) {
// //     return {
// //       id: prize.id,
// //       locationId: prize.locationId,
// //       inventory_item_id: prize.inventoryItemId,
// //       name: prize.name,
// //       category: prize.category,
// //       ticket_cost: prize.ticketCost,
// //       stock: prize.stock,
// //       min_stock: prize.minStock,
// //       is_active: prize.isActive,
// //     };
// //   }
// // }

// // export default new PrizeService();

// // import prizeRepository from "../repositories/prize.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreatePrizeDTO, ReceiveStockDTO } from "../dto/prize.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import { Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Prize from "../db/models/prize";
// // import InventoryItem from "../db/models/inventoryItem";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class PrizeService {
// //   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only add prizes for your own branch");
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

// //     // If this prize is linked to a real Inventory item, that item must
// //     // exist and belong to the SAME branch - linking a prize at Branch A
// //     // to stock physically sitting at Branch B would let a redemption
// //     // there deplete inventory it has no real access to.
// //     if (data.inventory_item_id) {
// //       const item = await InventoryItem.findOne({
// //         where: {
// //           id: data.inventory_item_id,
// //           tenantId: creator.tenantId,
// //           locationId: data.locationId,
// //         },
// //       });
// //       if (!item) {
// //         throw new BadRequestError(
// //           "inventory_item_id must reference an item at the same branch",
// //         );
// //       }
// //     }

// //     const prize = await prizeRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       inventoryItemId: data.inventory_item_id ?? null,
// //       name: data.name,
// //       category: data.category ?? "Toys",
// //       ticketCost: data.ticket_cost,
// //       stock: data.stock ?? 0,
// //       minStock: data.min_stock ?? 10,
// //       createdBy: creator.userId,
// //     } as any);
// //     return this.toSummary(prize);
// //   }

// //   async listPrizes(creator: CreatorContext) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };
// //     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
// //       where: where as any,
// //       order: [["name", "ASC"]],
// //     });
// //     return prizes.map((p) => this.toSummary(p));
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     prizeId: string,
// //   ): Promise<Prize> {
// //     const prize = await prizeRepository.findByIdForTenant(
// //       creator.tenantId,
// //       prizeId,
// //     );
// //     if (!prize) throw new NotFoundError("Prize not found");
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(prize.locationId)
// //     ) {
// //       throw new ForbiddenError("You don't have access to this branch's prizes");
// //     }
// //     return prize;
// //   }

// //   // Receiving stock updates the prize count directly - it does NOT
// //   // touch a linked inventory item, since "receiving new prize stock"
// //   // and "receiving new sellable inventory" are different real-world
// //   // events even for the same physical product (a vendor delivery might
// //   // be earmarked entirely for redemption, not for sale). Only the
// //   // DEPLETION side (a redemption happening) is kept in sync - see
// //   // redemptionService.
// //   async receiveStock(
// //     creator: CreatorContext,
// //     prizeId: string,
// //     data: ReceiveStockDTO,
// //   ) {
// //     await this.findAccessible(creator, prizeId);

// //     return sequelize.transaction(async (transaction: Transaction) => {
// //       const prize = await Prize.findOne({
// //         where: { id: prizeId, tenantId: creator.tenantId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!prize) throw new NotFoundError("Prize not found");

// //       await prize.update({ stock: prize.stock + data.qty }, { transaction });
// //       return this.toSummary(prize);
// //     });
// //   }

// //   async deletePrize(creator: CreatorContext, prizeId: string) {
// //     await this.findAccessible(creator, prizeId);

// //     try {
// //       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
// //         );
// //       }
// //       throw err;
// //     }
// //   }

// //   private toSummary(prize: Prize) {
// //     return {
// //       id: prize.id,
// //       locationId: prize.locationId,
// //       inventory_item_id: prize.inventoryItemId,
// //       name: prize.name,
// //       category: prize.category,
// //       ticket_cost: prize.ticketCost,
// //       stock: prize.stock,
// //       min_stock: prize.minStock,
// //     };
// //   }
// // }

// // export default new PrizeService();

// import prizeRepository from "../repositories/prize.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import {
//   CreatePrizeDTO,
//   ReceiveStockDTO,
//   UpdatePrizeDTO,
// } from "../dto/prize.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Prize from "../db/models/prize";
// import InventoryItem from "../db/models/inventoryItem";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// class PrizeService {
//   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError("You can only add prizes for your own branch");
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

//     // If this prize is linked to a real Inventory item, that item must
//     // exist and belong to the SAME branch - linking a prize at Branch A
//     // to stock physically sitting at Branch B would let a redemption
//     // there deplete inventory it has no real access to.
//     if (data.inventory_item_id) {
//       const item = await InventoryItem.findOne({
//         where: {
//           id: data.inventory_item_id,
//           tenantId: creator.tenantId,
//           locationId: data.locationId,
//         },
//       });
//       if (!item) {
//         throw new BadRequestError(
//           "inventory_item_id must reference an item at the same branch",
//         );
//       }
//     }

//     const prize = await prizeRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       inventoryItemId: data.inventory_item_id ?? null,
//       name: data.name,
//       category: await this.normalizeCategory(
//         creator.tenantId,
//         data.category ?? "Toys",
//       ),
//       ticketCost: data.ticket_cost,
//       stock: data.stock ?? 0,
//       minStock: data.min_stock ?? 10,
//       salePrice:
//         data.sale_price != null ? Number(data.sale_price).toFixed(2) : null,
//       createdBy: creator.userId,
//     } as any);
//     return this.toSummary(prize);
//   }

//   async listPrizes(creator: CreatorContext) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };
//     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
//       where: where as any,
//       order: [["name", "ASC"]],
//     });
//     return prizes.map((p) => this.toSummary(p));
//   }

//   // Categories are free text on the prize row (no separate table), so a
//   // "new category" is simply a new value. To stop "toys" / "Toys " / "TOYS"
//   // becoming three different categories we trim and re-use the casing of an
//   // already existing category (case-insensitive match) for this tenant.
//   private async normalizeCategory(
//     tenantId: string,
//     raw: string,
//     transaction?: Transaction,
//   ): Promise<string> {
//     const wanted = raw.trim().replace(/\s+/g, " ");
//     if (!wanted) return "Toys";
//     const rows = await Prize.findAll({
//       where: { tenantId },
//       attributes: ["category"],
//       group: ["category"],
//       transaction,
//     });
//     const hit = rows.find(
//       (r) => r.category.toLowerCase() === wanted.toLowerCase(),
//     );
//     return hit ? hit.category : wanted;
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     prizeId: string,
//   ): Promise<Prize> {
//     const prize = await prizeRepository.findByIdForTenant(
//       creator.tenantId,
//       prizeId,
//     );
//     if (!prize) throw new NotFoundError("Prize not found");
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(prize.locationId)
//     ) {
//       throw new ForbiddenError("You don't have access to this branch's prizes");
//     }
//     return prize;
//   }

//   // Receiving stock updates the prize count directly - it does NOT
//   // touch a linked inventory item, since "receiving new prize stock"
//   // and "receiving new sellable inventory" are different real-world
//   // events even for the same physical product (a vendor delivery might
//   // be earmarked entirely for redemption, not for sale). Only the
//   // DEPLETION side (a redemption happening) is kept in sync - see
//   // redemptionService.
//   async receiveStock(
//     creator: CreatorContext,
//     prizeId: string,
//     data: ReceiveStockDTO,
//   ) {
//     await this.findAccessible(creator, prizeId);

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const prize = await Prize.findOne({
//         where: { id: prizeId, tenantId: creator.tenantId },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!prize) throw new NotFoundError("Prize not found");

//       await prize.update({ stock: prize.stock + data.qty }, { transaction });
//       return this.toSummary(prize);
//     });
//   }

//   // NEW (Prize catalog disable/enable + direct stock set) - the
//   // router restricts this to tenant_super_admin/location_admin
//   // already (see prize.router.ts), findAccessible below additionally
//   // confirms a location_admin only touches their OWN branch's prizes,
//   // same branch-scoping every other prize action already has.
//   async updatePrize(
//     creator: CreatorContext,
//     prizeId: string,
//     data: UpdatePrizeDTO,
//   ) {
//     await this.findAccessible(creator, prizeId);

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const prize = await Prize.findOne({
//         where: { id: prizeId, tenantId: creator.tenantId },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!prize) throw new NotFoundError("Prize not found");

//       const updates: Partial<{
//         isActive: boolean;
//         stock: number;
//         salePrice: string | null;
//         name: string;
//         category: string;
//         ticketCost: number;
//         minStock: number;
//       }> = {};
//       if (data.is_active !== undefined) updates.isActive = data.is_active;
//       if (data.stock !== undefined) updates.stock = data.stock;
//       if (data.name !== undefined) updates.name = data.name;
//       if (data.category !== undefined) {
//         updates.category = await this.normalizeCategory(
//           creator.tenantId,
//           data.category,
//           transaction,
//         );
//       }
//       if (data.ticket_cost !== undefined) updates.ticketCost = data.ticket_cost;
//       if (data.min_stock !== undefined) updates.minStock = data.min_stock;
//       if (data.sale_price !== undefined) {
//         updates.salePrice =
//           data.sale_price === null ? null : Number(data.sale_price).toFixed(2);
//       }

//       await prize.update(updates, { transaction });
//       return this.toSummary(prize);
//     });
//   }

//   async deletePrize(creator: CreatorContext, prizeId: string) {
//     await this.findAccessible(creator, prizeId);

//     try {
//       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
//         );
//       }
//       throw err;
//     }
//   }

//   private toSummary(prize: Prize) {
//     return {
//       id: prize.id,
//       locationId: prize.locationId,
//       inventory_item_id: prize.inventoryItemId,
//       name: prize.name,
//       category: prize.category,
//       ticket_cost: prize.ticketCost,
//       stock: prize.stock,
//       min_stock: prize.minStock,
//       sale_price: prize.salePrice ?? null,
//       is_active: prize.isActive,
//     };
//   }
// }

// export default new PrizeService();

// // import prizeRepository from "../repositories/prize.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreatePrizeDTO, ReceiveStockDTO } from "../dto/prize.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import { Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Prize from "../db/models/prize";
// // import InventoryItem from "../db/models/inventoryItem";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class PrizeService {
// //   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only add prizes for your own branch");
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

// //     // If this prize is linked to a real Inventory item, that item must
// //     // exist and belong to the SAME branch - linking a prize at Branch A
// //     // to stock physically sitting at Branch B would let a redemption
// //     // there deplete inventory it has no real access to.
// //     if (data.inventory_item_id) {
// //       const item = await InventoryItem.findOne({
// //         where: {
// //           id: data.inventory_item_id,
// //           tenantId: creator.tenantId,
// //           locationId: data.locationId,
// //         },
// //       });
// //       if (!item) {
// //         throw new BadRequestError(
// //           "inventory_item_id must reference an item at the same branch",
// //         );
// //       }
// //     }

// //     const prize = await prizeRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       inventoryItemId: data.inventory_item_id ?? null,
// //       name: data.name,
// //       category: data.category ?? "Toys",
// //       ticketCost: data.ticket_cost,
// //       stock: data.stock ?? 0,
// //       minStock: data.min_stock ?? 10,
// //       createdBy: creator.userId,
// //     } as any);
// //     return this.toSummary(prize);
// //   }

// //   async listPrizes(creator: CreatorContext) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };
// //     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
// //       where: where as any,
// //       order: [["name", "ASC"]],
// //     });
// //     return prizes.map((p) => this.toSummary(p));
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     prizeId: string,
// //   ): Promise<Prize> {
// //     const prize = await prizeRepository.findByIdForTenant(
// //       creator.tenantId,
// //       prizeId,
// //     );
// //     if (!prize) throw new NotFoundError("Prize not found");
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(prize.locationId)
// //     ) {
// //       throw new ForbiddenError("You don't have access to this branch's prizes");
// //     }
// //     return prize;
// //   }

// //   // Receiving stock updates the prize count directly - it does NOT
// //   // touch a linked inventory item, since "receiving new prize stock"
// //   // and "receiving new sellable inventory" are different real-world
// //   // events even for the same physical product (a vendor delivery might
// //   // be earmarked entirely for redemption, not for sale). Only the
// //   // DEPLETION side (a redemption happening) is kept in sync - see
// //   // redemptionService.
// //   async receiveStock(
// //     creator: CreatorContext,
// //     prizeId: string,
// //     data: ReceiveStockDTO,
// //   ) {
// //     await this.findAccessible(creator, prizeId);

// //     return sequelize.transaction(async (transaction: Transaction) => {
// //       const prize = await Prize.findOne({
// //         where: { id: prizeId, tenantId: creator.tenantId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!prize) throw new NotFoundError("Prize not found");

// //       await prize.update({ stock: prize.stock + data.qty }, { transaction });
// //       return this.toSummary(prize);
// //     });
// //   }

// //   async deletePrize(creator: CreatorContext, prizeId: string) {
// //     await this.findAccessible(creator, prizeId);

// //     try {
// //       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
// //         );
// //       }
// //       throw err;
// //     }
// //   }

// //   private toSummary(prize: Prize) {
// //     return {
// //       id: prize.id,
// //       locationId: prize.locationId,
// //       inventory_item_id: prize.inventoryItemId,
// //       name: prize.name,
// //       category: prize.category,
// //       ticket_cost: prize.ticketCost,
// //       stock: prize.stock,
// //       min_stock: prize.minStock,
// //     };
// //   }
// // }

// // export default new PrizeService();

// import prizeRepository from "../repositories/prize.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import {
//   CreatePrizeDTO,
//   ReceiveStockDTO,
//   UpdatePrizeDTO,
// } from "../dto/prize.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Prize from "../db/models/prize";
// import InventoryItem from "../db/models/inventoryItem";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// class PrizeService {
//   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError("You can only add prizes for your own branch");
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

//     // If this prize is linked to a real Inventory item, that item must
//     // exist and belong to the SAME branch - linking a prize at Branch A
//     // to stock physically sitting at Branch B would let a redemption
//     // there deplete inventory it has no real access to.
//     if (data.inventory_item_id) {
//       const item = await InventoryItem.findOne({
//         where: {
//           id: data.inventory_item_id,
//           tenantId: creator.tenantId,
//           locationId: data.locationId,
//         },
//       });
//       if (!item) {
//         throw new BadRequestError(
//           "inventory_item_id must reference an item at the same branch",
//         );
//       }
//     }

//     const prize = await prizeRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       inventoryItemId: data.inventory_item_id ?? null,
//       name: data.name,
//       category: data.category ?? "Toys",
//       ticketCost: data.ticket_cost,
//       stock: data.stock ?? 0,
//       minStock: data.min_stock ?? 10,
//       createdBy: creator.userId,
//     } as any);
//     return this.toSummary(prize);
//   }

//   async listPrizes(creator: CreatorContext) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };
//     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
//       where: where as any,
//       order: [["name", "ASC"]],
//     });
//     return prizes.map((p) => this.toSummary(p));
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     prizeId: string,
//   ): Promise<Prize> {
//     const prize = await prizeRepository.findByIdForTenant(
//       creator.tenantId,
//       prizeId,
//     );
//     if (!prize) throw new NotFoundError("Prize not found");
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(prize.locationId)
//     ) {
//       throw new ForbiddenError("You don't have access to this branch's prizes");
//     }
//     return prize;
//   }

//   // Receiving stock updates the prize count directly - it does NOT
//   // touch a linked inventory item, since "receiving new prize stock"
//   // and "receiving new sellable inventory" are different real-world
//   // events even for the same physical product (a vendor delivery might
//   // be earmarked entirely for redemption, not for sale). Only the
//   // DEPLETION side (a redemption happening) is kept in sync - see
//   // redemptionService.
//   async receiveStock(
//     creator: CreatorContext,
//     prizeId: string,
//     data: ReceiveStockDTO,
//   ) {
//     await this.findAccessible(creator, prizeId);

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const prize = await Prize.findOne({
//         where: { id: prizeId, tenantId: creator.tenantId },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!prize) throw new NotFoundError("Prize not found");

//       await prize.update({ stock: prize.stock + data.qty }, { transaction });
//       return this.toSummary(prize);
//     });
//   }

//   // NEW (Prize catalog disable/enable + direct stock set) - the
//   // router restricts this to tenant_super_admin/location_admin
//   // already (see prize.router.ts), findAccessible below additionally
//   // confirms a location_admin only touches their OWN branch's prizes,
//   // same branch-scoping every other prize action already has.
//   async updatePrize(
//     creator: CreatorContext,
//     prizeId: string,
//     data: UpdatePrizeDTO,
//   ) {
//     await this.findAccessible(creator, prizeId);

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const prize = await Prize.findOne({
//         where: { id: prizeId, tenantId: creator.tenantId },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!prize) throw new NotFoundError("Prize not found");

//       const updates: Partial<{ isActive: boolean; stock: number }> = {};
//       if (data.is_active !== undefined) updates.isActive = data.is_active;
//       if (data.stock !== undefined) updates.stock = data.stock;

//       await prize.update(updates, { transaction });
//       return this.toSummary(prize);
//     });
//   }

//   async deletePrize(creator: CreatorContext, prizeId: string) {
//     await this.findAccessible(creator, prizeId);

//     try {
//       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
//         );
//       }
//       throw err;
//     }
//   }

//   private toSummary(prize: Prize) {
//     return {
//       id: prize.id,
//       locationId: prize.locationId,
//       inventory_item_id: prize.inventoryItemId,
//       name: prize.name,
//       category: prize.category,
//       ticket_cost: prize.ticketCost,
//       stock: prize.stock,
//       min_stock: prize.minStock,
//       is_active: prize.isActive,
//     };
//   }
// }

// export default new PrizeService();

// import prizeRepository from "../repositories/prize.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import { CreatePrizeDTO, ReceiveStockDTO } from "../dto/prize.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Prize from "../db/models/prize";
// import InventoryItem from "../db/models/inventoryItem";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// class PrizeService {
//   async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError("You can only add prizes for your own branch");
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

//     // If this prize is linked to a real Inventory item, that item must
//     // exist and belong to the SAME branch - linking a prize at Branch A
//     // to stock physically sitting at Branch B would let a redemption
//     // there deplete inventory it has no real access to.
//     if (data.inventory_item_id) {
//       const item = await InventoryItem.findOne({
//         where: {
//           id: data.inventory_item_id,
//           tenantId: creator.tenantId,
//           locationId: data.locationId,
//         },
//       });
//       if (!item) {
//         throw new BadRequestError(
//           "inventory_item_id must reference an item at the same branch",
//         );
//       }
//     }

//     const prize = await prizeRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       inventoryItemId: data.inventory_item_id ?? null,
//       name: data.name,
//       category: data.category ?? "Toys",
//       ticketCost: data.ticket_cost,
//       stock: data.stock ?? 0,
//       minStock: data.min_stock ?? 10,
//       createdBy: creator.userId,
//     } as any);
//     return this.toSummary(prize);
//   }

//   async listPrizes(creator: CreatorContext) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };
//     const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
//       where: where as any,
//       order: [["name", "ASC"]],
//     });
//     return prizes.map((p) => this.toSummary(p));
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     prizeId: string,
//   ): Promise<Prize> {
//     const prize = await prizeRepository.findByIdForTenant(
//       creator.tenantId,
//       prizeId,
//     );
//     if (!prize) throw new NotFoundError("Prize not found");
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(prize.locationId)
//     ) {
//       throw new ForbiddenError("You don't have access to this branch's prizes");
//     }
//     return prize;
//   }

//   // Receiving stock updates the prize count directly - it does NOT
//   // touch a linked inventory item, since "receiving new prize stock"
//   // and "receiving new sellable inventory" are different real-world
//   // events even for the same physical product (a vendor delivery might
//   // be earmarked entirely for redemption, not for sale). Only the
//   // DEPLETION side (a redemption happening) is kept in sync - see
//   // redemptionService.
//   async receiveStock(
//     creator: CreatorContext,
//     prizeId: string,
//     data: ReceiveStockDTO,
//   ) {
//     await this.findAccessible(creator, prizeId);

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const prize = await Prize.findOne({
//         where: { id: prizeId, tenantId: creator.tenantId },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!prize) throw new NotFoundError("Prize not found");

//       await prize.update({ stock: prize.stock + data.qty }, { transaction });
//       return this.toSummary(prize);
//     });
//   }

//   async deletePrize(creator: CreatorContext, prizeId: string) {
//     await this.findAccessible(creator, prizeId);

//     try {
//       await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
//         );
//       }
//       throw err;
//     }
//   }

//   private toSummary(prize: Prize) {
//     return {
//       id: prize.id,
//       locationId: prize.locationId,
//       inventory_item_id: prize.inventoryItemId,
//       name: prize.name,
//       category: prize.category,
//       ticket_cost: prize.ticketCost,
//       stock: prize.stock,
//       min_stock: prize.minStock,
//     };
//   }
// }

// export default new PrizeService();

import prizeRepository from "../repositories/prize.repository";
import { LocationRepository } from "../repositories/location.repository";
import {
  CreatePrizeDTO,
  ReceiveStockDTO,
  UpdatePrizeDTO,
} from "../dto/prize.dto";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import { Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Prize from "../db/models/prize";
import PrizeCategory from "../db/models/prizeCategory";
import InventoryItem from "../db/models/inventoryItem";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const locationRepository = new LocationRepository();

class PrizeService {
  async createPrize(creator: CreatorContext, data: CreatePrizeDTO) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new ForbiddenError("You can only add prizes for your own branch");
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

    // If this prize is linked to a real Inventory item, that item must
    // exist and belong to the SAME branch - linking a prize at Branch A
    // to stock physically sitting at Branch B would let a redemption
    // there deplete inventory it has no real access to.
    if (data.inventory_item_id) {
      const item = await InventoryItem.findOne({
        where: {
          id: data.inventory_item_id,
          tenantId: creator.tenantId,
          locationId: data.locationId,
        },
      });
      if (!item) {
        throw new BadRequestError(
          "inventory_item_id must reference an item at the same branch",
        );
      }
    }

    const prize = await prizeRepository.createForTenant(creator.tenantId, {
      locationId: data.locationId,
      inventoryItemId: data.inventory_item_id ?? null,
      name: data.name,
      category: await this.normalizeCategory(
        creator.tenantId,
        data.category ?? "Toys",
      ),
      ticketCost: data.ticket_cost,
      stock: data.stock ?? 0,
      minStock: data.min_stock ?? 10,
      salePrice:
        data.sale_price != null ? Number(data.sale_price).toFixed(2) : null,
      createdBy: creator.userId,
    } as any);
    return this.toSummary(prize);
  }

  async listPrizes(creator: CreatorContext) {
    const where =
      creator.role === "tenant_super_admin"
        ? {}
        : { locationId: creator.locationIds };
    const prizes = await prizeRepository.findAllForTenant(creator.tenantId, {
      where: where as any,
      order: [["name", "ASC"]],
    });
    return prizes.map((p) => this.toSummary(p));
  }

  // Categories are free text on the prize row (no separate table), so a
  // "new category" is simply a new value. To stop "toys" / "Toys " / "TOYS"
  // becoming three different categories we trim and re-use the casing of an
  // already existing category (case-insensitive match) for this tenant.
  private async normalizeCategory(
    tenantId: string,
    raw: string,
    transaction?: Transaction,
  ): Promise<string> {
    const wanted = raw.trim().replace(/\s+/g, " ");
    if (!wanted) return "Toys";
    const rows = await Prize.findAll({
      where: { tenantId },
      attributes: ["category"],
      group: ["category"],
      transaction,
    });
    const hit = rows.find(
      (r) => r.category.toLowerCase() === wanted.toLowerCase(),
    );
    if (hit) return hit.category;
    // A category created on its own (Manage categories) keeps its casing too.
    const own = await PrizeCategory.findAll({
      where: { tenantId },
      transaction,
    });
    const ownHit = own.find(
      (c) => c.name.toLowerCase() === wanted.toLowerCase(),
    );
    return ownHit ? ownHit.name : wanted;
  }

  // ---- Prize categories (managed from the Redemption screen) ----

  /** Every category in use or created on its own, with how many prizes use it. */
  async listCategories(creator: CreatorContext) {
    const prizes = await Prize.findAll({
      where: { tenantId: creator.tenantId },
      attributes: ["category"],
    });
    const counts = new Map<string, { name: string; count: number }>();
    for (const p of prizes) {
      const name = (p.category || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const cur = counts.get(key);
      if (cur) cur.count += 1;
      else counts.set(key, { name, count: 1 });
    }
    const own = await PrizeCategory.findAll({
      where: { tenantId: creator.tenantId },
    });
    for (const c of own) {
      const key = c.name.toLowerCase();
      if (!counts.has(key)) counts.set(key, { name: c.name, count: 0 });
    }
    return [...counts.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  async createCategory(creator: CreatorContext, rawName: string) {
    const name = String(rawName || "")
      .trim()
      .replace(/\s+/g, " ");
    if (!name) throw new BadRequestError("Enter a category name");
    if (name.length > 100)
      throw new BadRequestError("Category name is too long");
    const existing = (await this.listCategories(creator)).find(
      (c) => c.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) throw new ConflictError(`"${existing.name}" already exists`);
    await PrizeCategory.create({ tenantId: creator.tenantId, name });
    return { name, count: 0 };
  }

  /** Only a category with no prizes can be removed (so no prize is orphaned). */
  async deleteCategory(creator: CreatorContext, rawName: string) {
    const name = String(rawName || "").trim();
    const all = await this.listCategories(creator);
    const hit = all.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (!hit) throw new NotFoundError("Category not found");
    if (hit.count > 0) {
      throw new ConflictError(
        `${hit.count} prize${hit.count === 1 ? " uses" : "s use"} "${hit.name}". Move or delete them first.`,
      );
    }
    await PrizeCategory.destroy({
      where: { tenantId: creator.tenantId, name: hit.name },
    });
    return { name: hit.name };
  }

  private async findAccessible(
    creator: CreatorContext,
    prizeId: string,
  ): Promise<Prize> {
    const prize = await prizeRepository.findByIdForTenant(
      creator.tenantId,
      prizeId,
    );
    if (!prize) throw new NotFoundError("Prize not found");
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(prize.locationId)
    ) {
      throw new ForbiddenError("You don't have access to this branch's prizes");
    }
    return prize;
  }

  // Receiving stock updates the prize count directly - it does NOT
  // touch a linked inventory item, since "receiving new prize stock"
  // and "receiving new sellable inventory" are different real-world
  // events even for the same physical product (a vendor delivery might
  // be earmarked entirely for redemption, not for sale). Only the
  // DEPLETION side (a redemption happening) is kept in sync - see
  // redemptionService.
  async receiveStock(
    creator: CreatorContext,
    prizeId: string,
    data: ReceiveStockDTO,
  ) {
    await this.findAccessible(creator, prizeId);

    return sequelize.transaction(async (transaction: Transaction) => {
      const prize = await Prize.findOne({
        where: { id: prizeId, tenantId: creator.tenantId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });
      if (!prize) throw new NotFoundError("Prize not found");

      await prize.update({ stock: prize.stock + data.qty }, { transaction });
      return this.toSummary(prize);
    });
  }

  // NEW (Prize catalog disable/enable + direct stock set) - the
  // router restricts this to tenant_super_admin/location_admin
  // already (see prize.router.ts), findAccessible below additionally
  // confirms a location_admin only touches their OWN branch's prizes,
  // same branch-scoping every other prize action already has.
  async updatePrize(
    creator: CreatorContext,
    prizeId: string,
    data: UpdatePrizeDTO,
  ) {
    await this.findAccessible(creator, prizeId);

    return sequelize.transaction(async (transaction: Transaction) => {
      const prize = await Prize.findOne({
        where: { id: prizeId, tenantId: creator.tenantId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });
      if (!prize) throw new NotFoundError("Prize not found");

      const updates: Partial<{
        isActive: boolean;
        stock: number;
        salePrice: string | null;
        name: string;
        category: string;
        ticketCost: number;
        minStock: number;
      }> = {};
      if (data.is_active !== undefined) updates.isActive = data.is_active;
      if (data.stock !== undefined) updates.stock = data.stock;
      if (data.name !== undefined) updates.name = data.name;
      if (data.category !== undefined) {
        updates.category = await this.normalizeCategory(
          creator.tenantId,
          data.category,
          transaction,
        );
      }
      if (data.ticket_cost !== undefined) updates.ticketCost = data.ticket_cost;
      if (data.min_stock !== undefined) updates.minStock = data.min_stock;
      if (data.sale_price !== undefined) {
        updates.salePrice =
          data.sale_price === null ? null : Number(data.sale_price).toFixed(2);
      }

      await prize.update(updates, { transaction });
      return this.toSummary(prize);
    });
  }

  async deletePrize(creator: CreatorContext, prizeId: string) {
    await this.findAccessible(creator, prizeId);

    try {
      await prizeRepository.deleteForTenant(creator.tenantId, prizeId);
    } catch (err: any) {
      if (err?.name === "SequelizeForeignKeyConstraintError") {
        throw new BadRequestError(
          "This prize has already been redeemed by customers - set its stock to 0 instead of deleting, to keep that redemption history intact.",
        );
      }
      throw err;
    }
  }

  private toSummary(prize: Prize) {
    return {
      id: prize.id,
      locationId: prize.locationId,
      inventory_item_id: prize.inventoryItemId,
      name: prize.name,
      category: prize.category,
      ticket_cost: prize.ticketCost,
      stock: prize.stock,
      min_stock: prize.minStock,
      sale_price: prize.salePrice ?? null,
      is_active: prize.isActive,
    };
  }
}

export default new PrizeService();
