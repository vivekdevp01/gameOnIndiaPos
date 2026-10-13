// // // // // src/services/cardCategory.service.ts
// // // // //
// // // // // Card Categories - a dynamic, per-tenant list of card types
// // // // // (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// // // // // REAL physical stock (card_category_stock), independent of the old
// // // // // inventory_items.is_card_stock single generic pool (which card
// // // // // creation/reissue no longer reads as of this phase).
// // // // //
// // // // // Deliberately never stores an "issued count" per category - that is
// // // // // always derived live from cards.categoryId + cards.status, so it
// // // // // can't drift the way a duplicated counter can (see cardService's
// // // // // resetCard/reissueCard fixes, same phase).
// // // // //
// // // // // Category resolution priority (used by cardService at card-creation
// // // // // time, not exposed as its own endpoint): Package.defaultCategoryId
// // // // // -> amount-range match -> manual. See resolveCategoryId() below.
// // // // import { Op, Transaction } from "sequelize";
// // // // import CardCategory from "../db/models/cardCategory";
// // // // import CardCategoryStock from "../db/models/cardCategoryStock";
// // // // import Card from "../db/models/card";
// // // // import Package from "../db/models/package";
// // // // import Location from "../db/models/location";
// // // // import {
// // // //   BadRequestError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // // } from "../utils/errors/app.error";
// // // // import {
// // // //   CreateCardCategoryDTO,
// // // //   UpdateCardCategoryDTO,
// // // //   SetCategoryStockDTO,
// // // //   AdjustCategoryStockDTO,
// // // // } from "../dto/cardCategory.dto";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // // Thrown when a card-creation flow needs a category assigned but
// // // // // every candidate (the requested category, every configured fallback,
// // // // // and everything else) is out of physical stock. Carries the
// // // // // still-available options (there may be none) so the caller can show
// // // // // a manual picker instead of a flat failure.
// // // // export class CardStockExhaustedError extends ConflictError {
// // // //   constructor(
// // // //     public available: { categoryId: string; name: string; stockQty: number }[],
// // // //   ) {
// // // //     super(
// // // //       available.length === 0
// // // //         ? "No card stock available in any category at this branch - restock before issuing a new card."
// // // //         : "The requested card category is out of stock, and its configured fallback(s) are too.",
// // // //     );
// // // //   }
// // // // }

// // // // class CardCategoryService {
// // // //   private assertTenantAdmin(creator: CreatorContext) {
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       throw new ForbiddenError("Only a superadmin can manage card categories");
// // // //     }
// // // //   }

// // // //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(locationId)
// // // //     ) {
// // // //       throw new ForbiddenError("You can only manage stock at your own branch");
// // // //     }
// // // //   }

// // // //   // Live-derived counts (never stored) - how many cards of this
// // // //   // category are currently with a customer ("active"/"blocked"/
// // // //   // "expired") vs permanently gone ("lost"). "unassigned" cards of
// // // //   // this category are physically back in hand but not yet counted as
// // // //   // stock again until resetCard's fix runs (card.service.ts).
// // // //   private async getIssuedAndLostCounts(
// // // //     tenantId: string,
// // // //     categoryId: string,
// // // //   ): Promise<{ issued: number; lost: number }> {
// // // //     const [issued, lost] = await Promise.all([
// // // //       Card.count({
// // // //         where: {
// // // //           tenantId,
// // // //           categoryId,
// // // //           status: { [Op.in]: ["active", "blocked", "expired"] },
// // // //         },
// // // //       }),
// // // //       Card.count({ where: { tenantId, categoryId, status: "lost" } }),
// // // //     ]);
// // // //     return { issued, lost };
// // // //   }

// // // //   // List every category for this tenant, each enriched with: this
// // // //   // location's stock (if locationId given), and the live issued/lost
// // // //   // counts. activeOnly=true is what the cashier's card-creation
// // // //   // dropdown uses; the superadmin's management screen passes false to
// // // //   // see deactivated categories too.
// // // //   async listCategories(
// // // //     creator: CreatorContext,
// // // //     opts: { activeOnly: boolean; locationId?: string },
// // // //   ) {
// // // //     const where: any = { tenantId: creator.tenantId };
// // // //     if (opts.activeOnly) where.isActive = true;

// // // //     const categories = await CardCategory.findAll({
// // // //       where,
// // // //       order: [["name", "ASC"]],
// // // //     });

// // // //     const locationId = opts.locationId;
// // // //     const stockByCategory = new Map<string, number>();
// // // //     if (locationId) {
// // // //       const stockRows = await CardCategoryStock.findAll({
// // // //         where: { tenantId: creator.tenantId, locationId },
// // // //       });
// // // //       for (const row of stockRows)
// // // //         stockByCategory.set(row.categoryId, row.stockQty);
// // // //     }

// // // //     const results = [];
// // // //     for (const cat of categories) {
// // // //       const { issued, lost } = await this.getIssuedAndLostCounts(
// // // //         creator.tenantId,
// // // //         cat.id,
// // // //       );
// // // //       results.push({
// // // //         id: cat.id,
// // // //         name: cat.name,
// // // //         rechargeMin: cat.rechargeMin,
// // // //         rechargeMax: cat.rechargeMax,
// // // //         fallbackPriority: cat.fallbackPriority ?? [],
// // // //         isActive: cat.isActive,
// // // //         stockQty: locationId ? (stockByCategory.get(cat.id) ?? 0) : null,
// // // //         issued,
// // // //         lost,
// // // //       });
// // // //     }
// // // //     return results;
// // // //   }

// // // //   async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
// // // //     this.assertTenantAdmin(creator);

// // // //     if (
// // // //       data.rechargeMin != null &&
// // // //       data.rechargeMax != null &&
// // // //       data.rechargeMin > data.rechargeMax
// // // //     ) {
// // // //       throw new BadRequestError(
// // // //         "rechargeMin cannot be greater than rechargeMax",
// // // //       );
// // // //     }

// // // //     const category = await CardCategory.create({
// // // //       tenantId: creator.tenantId,
// // // //       name: data.name,
// // // //       rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
// // // //       rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
// // // //       fallbackPriority: data.fallbackPriority ?? null,
// // // //       isActive: true,
// // // //     } as any);

// // // //     // Same backfill the migration does for "Standard" - a brand new
// // // //     // category starts with a 0-stock row at every existing location
// // // //     // under this tenant, so setStock/adjustStock always have a row to
// // // //     // act on instead of having to special-case "row doesn't exist yet".
// // // //     const locations = await Location.findAll({
// // // //       where: { tenantId: creator.tenantId },
// // // //       attributes: ["id"],
// // // //     });
// // // //     if (locations.length > 0) {
// // // //       await CardCategoryStock.bulkCreate(
// // // //         locations.map((l) => ({
// // // //           tenantId: creator.tenantId,
// // // //           locationId: l.id,
// // // //           categoryId: category.id,
// // // //           stockQty: 0,
// // // //         })) as any,
// // // //       );
// // // //     }

// // // //     return category;
// // // //   }

// // // //   private async findAccessible(
// // // //     creator: CreatorContext,
// // // //     categoryId: string,
// // // //   ): Promise<CardCategory> {
// // // //     const category = await CardCategory.findOne({
// // // //       where: { id: categoryId, tenantId: creator.tenantId },
// // // //     });
// // // //     if (!category) throw new NotFoundError("Card category not found");
// // // //     return category;
// // // //   }

// // // //   async updateCategory(
// // // //     creator: CreatorContext,
// // // //     id: string,
// // // //     data: UpdateCardCategoryDTO,
// // // //   ) {
// // // //     this.assertTenantAdmin(creator);
// // // //     const category = await this.findAccessible(creator, id);

// // // //     const newMin =
// // // //       data.rechargeMin !== undefined
// // // //         ? data.rechargeMin
// // // //         : category.rechargeMin != null
// // // //           ? Number(category.rechargeMin)
// // // //           : null;
// // // //     const newMax =
// // // //       data.rechargeMax !== undefined
// // // //         ? data.rechargeMax
// // // //         : category.rechargeMax != null
// // // //           ? Number(category.rechargeMax)
// // // //           : null;
// // // //     if (newMin != null && newMax != null && newMin > newMax) {
// // // //       throw new BadRequestError(
// // // //         "rechargeMin cannot be greater than rechargeMax",
// // // //       );
// // // //     }

// // // //     const updates: any = {};
// // // //     if (data.name !== undefined) updates.name = data.name;
// // // //     if (data.rechargeMin !== undefined)
// // // //       updates.rechargeMin =
// // // //         data.rechargeMin != null ? String(data.rechargeMin) : null;
// // // //     if (data.rechargeMax !== undefined)
// // // //       updates.rechargeMax =
// // // //         data.rechargeMax != null ? String(data.rechargeMax) : null;
// // // //     if (data.fallbackPriority !== undefined)
// // // //       updates.fallbackPriority = data.fallbackPriority;
// // // //     if (data.isActive !== undefined) updates.isActive = data.isActive;

// // // //     await category.update(updates);
// // // //     return category;
// // // //   }

// // // //   // Hard delete, guarded - only when NOTHING in this tenant's history
// // // //   // references this category (no card was ever issued under it, no
// // // //   // package pins it as a default). Otherwise a reporting query on an
// // // //   // old card/package would resolve to a category that no longer
// // // //   // exists. The safe alternative is always isActive:false via
// // // //   // updateCategory, which this error message points to.
// // // //   async deleteCategory(creator: CreatorContext, id: string) {
// // // //     this.assertTenantAdmin(creator);
// // // //     const category = await this.findAccessible(creator, id);

// // // //     const [cardCount, packageCount] = await Promise.all([
// // // //       Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
// // // //       Package.count({
// // // //         where: { tenantId: creator.tenantId, defaultCategoryId: id },
// // // //       }),
// // // //     ]);
// // // //     if (cardCount > 0 || packageCount > 0) {
// // // //       throw new BadRequestError(
// // // //         `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
// // // //           `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
// // // //       );
// // // //     }

// // // //     await CardCategoryStock.destroy({
// // // //       where: { tenantId: creator.tenantId, categoryId: id },
// // // //     });
// // // //     await category.destroy();
// // // //   }

// // // //   async setStock(
// // // //     creator: CreatorContext,
// // // //     categoryId: string,
// // // //     data: SetCategoryStockDTO,
// // // //   ) {
// // // //     this.assertLocationAllowed(creator, data.locationId);
// // // //     await this.findAccessible(creator, categoryId);

// // // //     const [row] = await CardCategoryStock.findOrCreate({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         locationId: data.locationId,
// // // //         categoryId,
// // // //       },
// // // //       defaults: { stockQty: 0 } as any,
// // // //     });
// // // //     await row.update({ stockQty: data.stockQty });
// // // //     return row;
// // // //   }

// // // //   async adjustStock(
// // // //     creator: CreatorContext,
// // // //     categoryId: string,
// // // //     data: AdjustCategoryStockDTO,
// // // //   ) {
// // // //     this.assertLocationAllowed(creator, data.locationId);
// // // //     await this.findAccessible(creator, categoryId);

// // // //     const [row] = await CardCategoryStock.findOrCreate({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         locationId: data.locationId,
// // // //         categoryId,
// // // //       },
// // // //       defaults: { stockQty: 0 } as any,
// // // //     });
// // // //     const resultingQty = Math.max(0, row.stockQty + data.change);
// // // //     await row.update({ stockQty: resultingQty });
// // // //     return row;
// // // //   }

// // // //   // What the cashier's manual picker shows, and what a shortage
// // // //   // fallback screen shows too - active categories at this location,
// // // //   // stock-sorted (most available first), so a manual pick never
// // // //   // requires hunting for a non-empty option.
// // // //   async listAvailableForLocation(tenantId: string, locationId: string) {
// // // //     const categories = await CardCategory.findAll({
// // // //       where: { tenantId, isActive: true },
// // // //     });
// // // //     const stockRows = await CardCategoryStock.findAll({
// // // //       where: { tenantId, locationId },
// // // //     });
// // // //     const stockByCategory = new Map(
// // // //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// // // //     );

// // // //     return categories
// // // //       .map((c) => ({
// // // //         categoryId: c.id,
// // // //         name: c.name,
// // // //         stockQty: stockByCategory.get(c.id) ?? 0,
// // // //       }))
// // // //       .sort((a, b) => b.stockQty - a.stockQty);
// // // //   }

// // // //   // Package -> amount range -> null (manual). Pure lookup, no stock
// // // //   // touched here - resolveAndReserveStock (below) is what actually
// // // //   // decrements, and it's the only thing cardService calls at
// // // //   // creation/reissue time.
// // // //   private async resolveCategoryId(
// // // //     tenantId: string,
// // // //     opts: { packageId?: string | null; amount?: number | null },
// // // //   ): Promise<string | null> {
// // // //     if (opts.packageId) {
// // // //       const pkg = await Package.findOne({
// // // //         where: { id: opts.packageId, tenantId },
// // // //       });
// // // //       if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
// // // //     }

// // // //     if (opts.amount != null) {
// // // //       const categories = await CardCategory.findAll({
// // // //         where: {
// // // //           tenantId,
// // // //           isActive: true,
// // // //           rechargeMin: { [Op.not]: null },
// // // //           rechargeMax: { [Op.not]: null },
// // // //         },
// // // //       });
// // // //       const match = categories.find(
// // // //         (c) =>
// // // //           opts.amount! >= Number(c.rechargeMin) &&
// // // //           opts.amount! <= Number(c.rechargeMax),
// // // //       );
// // // //       if (match) return match.id;
// // // //     }

// // // //     return null;
// // // //   }

// // // //   // The one method card.service.ts actually calls, from
// // // //   // registerCustomerWithCard / reissueCard, inside their own
// // // //   // transaction. Does resolution (unless a category is already
// // // //   // explicitly given, e.g. a manual pick or an override) AND the
// // // //   // stock reservation atomically:
// // // //   //
// // // //   //   1. explicitCategoryId given (manual pick / override) -> use it
// // // //   //      directly, skip resolution.
// // // //   //   2. else resolve via Package -> Range. No match -> throw
// // // //   //      BadRequestError (caller must ask the cashier to pick
// // // //   //      manually - this is the "gap in config" safety net).
// // // //   //   3. Try to reserve 1 unit of that category's stock. If it's 0,
// // // //   //      walk its configured fallbackPriority in order, reserving the
// // // //   //      first one with stock > 0.
// // // //   //   4. If every candidate is at 0, throw CardStockExhaustedError
// // // //   //      with whatever categories at this location DO have stock
// // // //   //      left (possibly none), so the caller can offer a manual pick
// // // //   //      or a hard "totally out of stock" message.
// // // //   //
// // // //   // Returns { categoryId, substituted, requestedCategoryId }, letting
// // // //   // the caller show the "Bronze issued instead of Gold" banner.
// // // //   async resolveAndReserveStock(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     transaction: Transaction,
// // // //     opts: {
// // // //       explicitCategoryId?: string | null;
// // // //       packageId?: string | null;
// // // //       amount?: number | null;
// // // //     },
// // // //   ): Promise<{
// // // //     categoryId: string;
// // // //     substituted: boolean;
// // // //     requestedCategoryId: string;
// // // //   }> {
// // // //     const requestedCategoryId =
// // // //       opts.explicitCategoryId ?? (await this.resolveCategoryId(tenantId, opts));

// // // //     if (!requestedCategoryId) {
// // // //       throw new BadRequestError(
// // // //         "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
// // // //       );
// // // //     }

// // // //     const tryReserve = async (categoryId: string): Promise<boolean> => {
// // // //       const row = await CardCategoryStock.findOne({
// // // //         where: { tenantId, locationId, categoryId },
// // // //         transaction,
// // // //         lock: Transaction.LOCK.UPDATE,
// // // //       });
// // // //       if (!row || row.stockQty <= 0) return false;
// // // //       await row.update({ stockQty: row.stockQty - 1 }, { transaction });
// // // //       return true;
// // // //     };

// // // //     if (await tryReserve(requestedCategoryId)) {
// // // //       return {
// // // //         categoryId: requestedCategoryId,
// // // //         substituted: false,
// // // //         requestedCategoryId,
// // // //       };
// // // //     }

// // // //     const requestedCategory = await CardCategory.findOne({
// // // //       where: { id: requestedCategoryId, tenantId },
// // // //       transaction,
// // // //     });
// // // //     const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

// // // //     for (const fallbackId of fallbackChain) {
// // // //       if (await tryReserve(fallbackId)) {
// // // //         return {
// // // //           categoryId: fallbackId,
// // // //           substituted: true,
// // // //           requestedCategoryId,
// // // //         };
// // // //       }
// // // //     }

// // // //     // Every configured option is out - surface what (if anything) IS
// // // //     // still available at this location, outside transaction context
// // // //     // (read-only, just for the error payload).
// // // //     const available = (
// // // //       await this.listAvailableForLocation(tenantId, locationId)
// // // //     ).filter((c) => c.stockQty > 0);
// // // //     throw new CardStockExhaustedError(
// // // //       available.map((a) => ({
// // // //         categoryId: a.categoryId,
// // // //         name: a.name,
// // // //         stockQty: a.stockQty,
// // // //       })),
// // // //     );
// // // //   }

// // // //   // The symmetric opposite of resolveAndReserveStock - a card
// // // //   // returning to the pool (resetCard) or a category stock correction
// // // //   // bumps the SAME category's row back up by however much. Always the
// // // //   // card's own fixed categoryId, never recalculated from any amount -
// // // //   // see card.ts's comment on why category never changes after
// // // //   // creation.
// // // //   async releaseStockWithinTransaction(
// // // //     tenantId: string,
// // // //     locationId: string,
// // // //     categoryId: string | null,
// // // //     transaction: Transaction,
// // // //   ) {
// // // //     if (!categoryId) return; // pre-migration card with no category - nothing to credit back
// // // //     const row = await CardCategoryStock.findOne({
// // // //       where: { tenantId, locationId, categoryId },
// // // //       transaction,
// // // //       lock: Transaction.LOCK.UPDATE,
// // // //     });
// // // //     if (!row) return; // category/location combination not configured - nothing to credit
// // // //     await row.update({ stockQty: row.stockQty + 1 }, { transaction });
// // // //   }
// // // // }

// // // // export default new CardCategoryService();

// // // // src/services/cardCategory.service.ts
// // // //
// // // // Card Categories - a dynamic, per-tenant list of card types
// // // // (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// // // // REAL physical stock (card_category_stock), independent of the old
// // // // inventory_items.is_card_stock single generic pool (which card
// // // // creation/reissue no longer reads as of this phase).
// // // //
// // // // Deliberately never stores an "issued count" per category - that is
// // // // always derived live from cards.categoryId + cards.status, so it
// // // // can't drift the way a duplicated counter can (see cardService's
// // // // resetCard/reissueCard fixes, same phase).
// // // //
// // // // Category resolution priority (used by cardService at card-creation
// // // // time, not exposed as its own endpoint): Package.defaultCategoryId
// // // // -> amount-range match -> manual. See resolveCategoryId() below.
// // // import { Op, Transaction } from "sequelize";
// // // import CardCategory from "../db/models/cardCategory";
// // // import CardCategoryStock from "../db/models/cardCategoryStock";
// // // import Card from "../db/models/card";
// // // import Package from "../db/models/package";
// // // import Location from "../db/models/location";
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreateCardCategoryDTO,
// // //   UpdateCardCategoryDTO,
// // //   SetCategoryStockDTO,
// // //   AdjustCategoryStockDTO,
// // // } from "../dto/cardCategory.dto";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // // Thrown when a card-creation flow needs a category assigned but
// // // // every candidate (the requested category, every configured fallback,
// // // // and everything else) is out of physical stock. Carries the
// // // // still-available options (there may be none) so the caller can show
// // // // a manual picker instead of a flat failure.
// // // export class CardStockExhaustedError extends ConflictError {
// // //   constructor(
// // //     public available: { categoryId: string; name: string; stockQty: number }[],
// // //   ) {
// // //     super(
// // //       available.length === 0
// // //         ? "No card stock available in any category at this branch - restock before issuing a new card."
// // //         : "The requested card category is out of stock, and its configured fallback(s) are too.",
// // //     );
// // //   }
// // // }

// // // class CardCategoryService {
// // //   private assertTenantAdmin(creator: CreatorContext) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError("Only a superadmin can manage card categories");
// // //     }
// // //   }

// // //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only manage stock at your own branch");
// // //     }
// // //   }

// // //   // Live-derived counts (never stored) - how many cards of this
// // //   // category are currently with a customer ("active"/"blocked"/
// // //   // "expired") vs permanently gone ("lost"). "unassigned" cards of
// // //   // this category are physically back in hand but not yet counted as
// // //   // stock again until resetCard's fix runs (card.service.ts).
// // //   private async getIssuedAndLostCounts(
// // //     tenantId: string,
// // //     categoryId: string,
// // //   ): Promise<{ issued: number; lost: number }> {
// // //     const [issued, lost] = await Promise.all([
// // //       Card.count({
// // //         where: {
// // //           tenantId,
// // //           categoryId,
// // //           status: { [Op.in]: ["active", "blocked", "expired"] },
// // //         },
// // //       }),
// // //       Card.count({ where: { tenantId, categoryId, status: "lost" } }),
// // //     ]);
// // //     return { issued, lost };
// // //   }

// // //   // NEW - fallbackPriority can only point at OTHER categories that
// // //   // belong to the SAME location as the category being saved. Cross-
// // //   // location fallback made sense back when categories were
// // //   // tenant-wide; now that each branch has its own independent set, a
// // //   // fallback id from a different branch would never resolve to a
// // //   // card_category_stock row at this location anyway (resolveAndReserveStock's
// // //   // tryReserve would just always fail for it) - better to reject it
// // //   // up front than let it silently never work.
// // //   private async assertFallbackSameLocation(
// // //     tenantId: string,
// // //     locationId: string,
// // //     fallbackPriority: string[] | null | undefined,
// // //     selfId?: string,
// // //   ) {
// // //     if (!fallbackPriority || fallbackPriority.length === 0) return;
// // //     if (selfId && fallbackPriority.includes(selfId)) {
// // //       throw new BadRequestError("A category can't be its own fallback");
// // //     }
// // //     const rows = await CardCategory.findAll({
// // //       where: { id: fallbackPriority, tenantId, locationId },
// // //       attributes: ["id"],
// // //     });
// // //     if (rows.length !== fallbackPriority.length) {
// // //       throw new BadRequestError(
// // //         "Fallback categories must belong to the same branch as this category",
// // //       );
// // //     }
// // //   }

// // //   // List categories, each enriched with: this location's stock (if
// // //   // locationId given), and the live issued/lost counts. activeOnly=true
// // //   // is what the cashier's card-creation dropdown uses; the superadmin's
// // //   // management screen passes false to see deactivated categories too.
// // //   // locationId filters to just that branch's own categories - omitting
// // //   // it (superadmin's "All Branches" view) returns every branch's
// // //   // categories together, each still tagged with its own locationId so
// // //   // the UI can tell Jalandhar's "Gold" apart from Amritsar's "Gold".
// // //   async listCategories(
// // //     creator: CreatorContext,
// // //     opts: { activeOnly: boolean; locationId?: string },
// // //   ) {
// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (opts.activeOnly) where.isActive = true;
// // //     if (opts.locationId) where.locationId = opts.locationId;

// // //     const categories = await CardCategory.findAll({
// // //       where,
// // //       order: [["name", "ASC"]],
// // //     });

// // //     // A category's stock now lives at exactly one location - its own
// // //     // - so the lookup is just (tenantId, categoryId), no separate
// // //     // locationId cross-reference needed.
// // //     const stockRows = await CardCategoryStock.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         categoryId: categories.map((c) => c.id),
// // //       },
// // //     });
// // //     const stockByCategory = new Map(
// // //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// // //     );

// // //     const results = [];
// // //     for (const cat of categories) {
// // //       const { issued, lost } = await this.getIssuedAndLostCounts(
// // //         creator.tenantId,
// // //         cat.id,
// // //       );
// // //       results.push({
// // //         id: cat.id,
// // //         locationId: cat.locationId,
// // //         name: cat.name,
// // //         rechargeMin: cat.rechargeMin,
// // //         rechargeMax: cat.rechargeMax,
// // //         fallbackPriority: cat.fallbackPriority ?? [],
// // //         isActive: cat.isActive,
// // //         stockQty: stockByCategory.get(cat.id) ?? 0,
// // //         issued,
// // //         lost,
// // //       });
// // //     }
// // //     return results;
// // //   }

// // //   async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
// // //     this.assertTenantAdmin(creator);

// // //     const location = await Location.findOne({
// // //       where: { id: data.locationId, tenantId: creator.tenantId },
// // //     });
// // //     if (!location) throw new NotFoundError("Branch not found");

// // //     if (
// // //       data.rechargeMin != null &&
// // //       data.rechargeMax != null &&
// // //       data.rechargeMin > data.rechargeMax
// // //     ) {
// // //       throw new BadRequestError(
// // //         "rechargeMin cannot be greater than rechargeMax",
// // //       );
// // //     }
// // //     await this.assertFallbackSameLocation(
// // //       creator.tenantId,
// // //       data.locationId,
// // //       data.fallbackPriority,
// // //     );

// // //     const category = await CardCategory.create({
// // //       tenantId: creator.tenantId,
// // //       locationId: data.locationId,
// // //       name: data.name,
// // //       rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
// // //       rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
// // //       fallbackPriority: data.fallbackPriority ?? null,
// // //       isActive: true,
// // //     } as any);

// // //     // A brand new category starts with a single 0-stock row at its
// // //     // OWN location only - not bulk-created across every branch like
// // //     // before, since it can never be issued anywhere else.
// // //     await CardCategoryStock.create({
// // //       tenantId: creator.tenantId,
// // //       locationId: data.locationId,
// // //       categoryId: category.id,
// // //       stockQty: 0,
// // //     } as any);

// // //     return category;
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     categoryId: string,
// // //   ): Promise<CardCategory> {
// // //     const category = await CardCategory.findOne({
// // //       where: { id: categoryId, tenantId: creator.tenantId },
// // //     });
// // //     if (!category) throw new NotFoundError("Card category not found");
// // //     return category;
// // //   }

// // //   async updateCategory(
// // //     creator: CreatorContext,
// // //     id: string,
// // //     data: UpdateCardCategoryDTO,
// // //   ) {
// // //     this.assertTenantAdmin(creator);
// // //     const category = await this.findAccessible(creator, id);

// // //     const newMin =
// // //       data.rechargeMin !== undefined
// // //         ? data.rechargeMin
// // //         : category.rechargeMin != null
// // //           ? Number(category.rechargeMin)
// // //           : null;
// // //     const newMax =
// // //       data.rechargeMax !== undefined
// // //         ? data.rechargeMax
// // //         : category.rechargeMax != null
// // //           ? Number(category.rechargeMax)
// // //           : null;
// // //     if (newMin != null && newMax != null && newMin > newMax) {
// // //       throw new BadRequestError(
// // //         "rechargeMin cannot be greater than rechargeMax",
// // //       );
// // //     }
// // //     if (data.fallbackPriority !== undefined) {
// // //       await this.assertFallbackSameLocation(
// // //         creator.tenantId,
// // //         category.locationId,
// // //         data.fallbackPriority,
// // //         category.id,
// // //       );
// // //     }

// // //     const updates: any = {};
// // //     if (data.name !== undefined) updates.name = data.name;
// // //     if (data.rechargeMin !== undefined)
// // //       updates.rechargeMin =
// // //         data.rechargeMin != null ? String(data.rechargeMin) : null;
// // //     if (data.rechargeMax !== undefined)
// // //       updates.rechargeMax =
// // //         data.rechargeMax != null ? String(data.rechargeMax) : null;
// // //     if (data.fallbackPriority !== undefined)
// // //       updates.fallbackPriority = data.fallbackPriority;
// // //     if (data.isActive !== undefined) updates.isActive = data.isActive;

// // //     await category.update(updates);
// // //     return category;
// // //   }

// // //   // Hard delete, guarded - only when NOTHING in this tenant's history
// // //   // references this category (no card was ever issued under it, no
// // //   // package pins it as a default). Otherwise a reporting query on an
// // //   // old card/package would resolve to a category that no longer
// // //   // exists. The safe alternative is always isActive:false via
// // //   // updateCategory, which this error message points to.
// // //   async deleteCategory(creator: CreatorContext, id: string) {
// // //     this.assertTenantAdmin(creator);
// // //     const category = await this.findAccessible(creator, id);

// // //     const [cardCount, packageCount] = await Promise.all([
// // //       Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
// // //       Package.count({
// // //         where: { tenantId: creator.tenantId, defaultCategoryId: id },
// // //       }),
// // //     ]);
// // //     if (cardCount > 0 || packageCount > 0) {
// // //       throw new BadRequestError(
// // //         `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
// // //           `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
// // //       );
// // //     }

// // //     await CardCategoryStock.destroy({
// // //       where: { tenantId: creator.tenantId, categoryId: id },
// // //     });
// // //     await category.destroy();
// // //   }

// // //   // NEW - a category now belongs to exactly one location, so its
// // //   // stock can only ever be set/adjusted AT that same location. Before
// // //   // the per-location migration, a category was shared across every
// // //   // branch and findOrCreate would silently create a fresh 0-stock row
// // //   // for any locationId passed in - now that would be a stray row for
// // //   // a branch this category was never meant to exist at, so it's
// // //   // rejected outright instead.
// // //   private assertStockLocationMatches(
// // //     category: CardCategory,
// // //     locationId: string,
// // //   ) {
// // //     if (category.locationId !== locationId) {
// // //       throw new BadRequestError(
// // //         `"${category.name}" belongs to a different branch - its stock can only be managed there`,
// // //       );
// // //     }
// // //   }

// // //   async setStock(
// // //     creator: CreatorContext,
// // //     categoryId: string,
// // //     data: SetCategoryStockDTO,
// // //   ) {
// // //     this.assertLocationAllowed(creator, data.locationId);
// // //     const category = await this.findAccessible(creator, categoryId);
// // //     this.assertStockLocationMatches(category, data.locationId);

// // //     const [row] = await CardCategoryStock.findOrCreate({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId: data.locationId,
// // //         categoryId,
// // //       },
// // //       defaults: { stockQty: 0 } as any,
// // //     });
// // //     await row.update({ stockQty: data.stockQty });
// // //     return row;
// // //   }

// // //   async adjustStock(
// // //     creator: CreatorContext,
// // //     categoryId: string,
// // //     data: AdjustCategoryStockDTO,
// // //   ) {
// // //     this.assertLocationAllowed(creator, data.locationId);
// // //     const category = await this.findAccessible(creator, categoryId);
// // //     this.assertStockLocationMatches(category, data.locationId);

// // //     const [row] = await CardCategoryStock.findOrCreate({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId: data.locationId,
// // //         categoryId,
// // //       },
// // //       defaults: { stockQty: 0 } as any,
// // //     });
// // //     const resultingQty = Math.max(0, row.stockQty + data.change);
// // //     await row.update({ stockQty: resultingQty });
// // //     return row;
// // //   }

// // //   // What the cashier's manual picker shows, and what a shortage
// // //   // fallback screen shows too - active categories at this location,
// // //   // stock-sorted (most available first), so a manual pick never
// // //   // requires hunting for a non-empty option.
// // //   async listAvailableForLocation(tenantId: string, locationId: string) {
// // //     // FIXED - used to fetch every category in the tenant, then
// // //     // cross-reference stock for just this location, which is exactly
// // //     // how a category created at Jalandhar ended up "available" (with
// // //     // 0 stock) in Amritsar's dropdown. Now that a category belongs to
// // //     // one location, filtering by locationId here is both correct AND
// // //     // simpler.
// // //     const categories = await CardCategory.findAll({
// // //       where: { tenantId, locationId, isActive: true },
// // //     });
// // //     const stockRows = await CardCategoryStock.findAll({
// // //       where: { tenantId, locationId },
// // //     });
// // //     const stockByCategory = new Map(
// // //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// // //     );

// // //     return categories
// // //       .map((c) => ({
// // //         categoryId: c.id,
// // //         name: c.name,
// // //         stockQty: stockByCategory.get(c.id) ?? 0,
// // //       }))
// // //       .sort((a, b) => b.stockQty - a.stockQty);
// // //   }

// // //   // Package -> amount range -> null (manual). Pure lookup, no stock
// // //   // touched here - resolveAndReserveStock (below) is what actually
// // //   // decrements, and it's the only thing cardService calls at
// // //   // creation/reissue time.
// // //   private async resolveCategoryId(
// // //     tenantId: string,
// // //     locationId: string,
// // //     opts: { packageId?: string | null; amount?: number | null },
// // //   ): Promise<string | null> {
// // //     if (opts.packageId) {
// // //       const pkg = await Package.findOne({
// // //         where: { id: opts.packageId, tenantId },
// // //       });
// // //       if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
// // //     }

// // //     if (opts.amount != null) {
// // //       // FIXED - this used to scan every category in the TENANT for an
// // //       // amount-range match, which could resolve to a category
// // //       // belonging to a different branch than the one actually
// // //       // issuing the card. Since stock is only ever reserved at the
// // //       // issuing location, that wrong-branch category would just fail
// // //       // tryReserve (and its fallbacks, likely also from the wrong
// // //       // branch) and throw CardStockExhaustedError even when this
// // //       // branch had a perfectly good matching category with stock.
// // //       // Scoped to locationId now, same as everything else here.
// // //       const categories = await CardCategory.findAll({
// // //         where: {
// // //           tenantId,
// // //           locationId,
// // //           isActive: true,
// // //           rechargeMin: { [Op.not]: null },
// // //           rechargeMax: { [Op.not]: null },
// // //         },
// // //       });
// // //       const match = categories.find(
// // //         (c) =>
// // //           opts.amount! >= Number(c.rechargeMin) &&
// // //           opts.amount! <= Number(c.rechargeMax),
// // //       );
// // //       if (match) return match.id;
// // //     }

// // //     return null;
// // //   }

// // //   // The one method card.service.ts actually calls, from
// // //   // registerCustomerWithCard / reissueCard, inside their own
// // //   // transaction. Does resolution (unless a category is already
// // //   // explicitly given, e.g. a manual pick or an override) AND the
// // //   // stock reservation atomically:
// // //   //
// // //   //   1. explicitCategoryId given (manual pick / override) -> use it
// // //   //      directly, skip resolution.
// // //   //   2. else resolve via Package -> Range. No match -> throw
// // //   //      BadRequestError (caller must ask the cashier to pick
// // //   //      manually - this is the "gap in config" safety net).
// // //   //   3. Try to reserve 1 unit of that category's stock. If it's 0,
// // //   //      walk its configured fallbackPriority in order, reserving the
// // //   //      first one with stock > 0.
// // //   //   4. If every candidate is at 0, throw CardStockExhaustedError
// // //   //      with whatever categories at this location DO have stock
// // //   //      left (possibly none), so the caller can offer a manual pick
// // //   //      or a hard "totally out of stock" message.
// // //   //
// // //   // Returns { categoryId, substituted, requestedCategoryId }, letting
// // //   // the caller show the "Bronze issued instead of Gold" banner.
// // //   async resolveAndReserveStock(
// // //     tenantId: string,
// // //     locationId: string,
// // //     transaction: Transaction,
// // //     opts: {
// // //       explicitCategoryId?: string | null;
// // //       packageId?: string | null;
// // //       amount?: number | null;
// // //     },
// // //   ): Promise<{
// // //     categoryId: string;
// // //     substituted: boolean;
// // //     requestedCategoryId: string;
// // //   }> {
// // //     const requestedCategoryId =
// // //       opts.explicitCategoryId ??
// // //       (await this.resolveCategoryId(tenantId, locationId, opts));

// // //     if (!requestedCategoryId) {
// // //       throw new BadRequestError(
// // //         "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
// // //       );
// // //     }

// // //     const tryReserve = async (categoryId: string): Promise<boolean> => {
// // //       const row = await CardCategoryStock.findOne({
// // //         where: { tenantId, locationId, categoryId },
// // //         transaction,
// // //         lock: Transaction.LOCK.UPDATE,
// // //       });
// // //       if (!row || row.stockQty <= 0) return false;
// // //       await row.update({ stockQty: row.stockQty - 1 }, { transaction });
// // //       return true;
// // //     };

// // //     if (await tryReserve(requestedCategoryId)) {
// // //       return {
// // //         categoryId: requestedCategoryId,
// // //         substituted: false,
// // //         requestedCategoryId,
// // //       };
// // //     }

// // //     const requestedCategory = await CardCategory.findOne({
// // //       where: { id: requestedCategoryId, tenantId },
// // //       transaction,
// // //     });
// // //     const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

// // //     for (const fallbackId of fallbackChain) {
// // //       if (await tryReserve(fallbackId)) {
// // //         return {
// // //           categoryId: fallbackId,
// // //           substituted: true,
// // //           requestedCategoryId,
// // //         };
// // //       }
// // //     }

// // //     // Every configured option is out - surface what (if anything) IS
// // //     // still available at this location, outside transaction context
// // //     // (read-only, just for the error payload).
// // //     const available = (
// // //       await this.listAvailableForLocation(tenantId, locationId)
// // //     ).filter((c) => c.stockQty > 0);
// // //     throw new CardStockExhaustedError(
// // //       available.map((a) => ({
// // //         categoryId: a.categoryId,
// // //         name: a.name,
// // //         stockQty: a.stockQty,
// // //       })),
// // //     );
// // //   }

// // //   // The symmetric opposite of resolveAndReserveStock - a card
// // //   // returning to the pool (resetCard) or a category stock correction
// // //   // bumps the SAME category's row back up by however much. Always the
// // //   // card's own fixed categoryId, never recalculated from any amount -
// // //   // see card.ts's comment on why category never changes after
// // //   // creation.
// // //   async releaseStockWithinTransaction(
// // //     tenantId: string,
// // //     locationId: string,
// // //     categoryId: string | null,
// // //     transaction: Transaction,
// // //   ) {
// // //     if (!categoryId) return; // pre-migration card with no category - nothing to credit back
// // //     const row = await CardCategoryStock.findOne({
// // //       where: { tenantId, locationId, categoryId },
// // //       transaction,
// // //       lock: Transaction.LOCK.UPDATE,
// // //     });
// // //     if (!row) return; // category/location combination not configured - nothing to credit
// // //     await row.update({ stockQty: row.stockQty + 1 }, { transaction });
// // //   }
// // // }

// // // export default new CardCategoryService();

// // // src/services/cardCategory.service.ts
// // //
// // // Card Categories - a dynamic, per-tenant list of card types
// // // (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// // // REAL physical stock (card_category_stock), independent of the old
// // // inventory_items.is_card_stock single generic pool (which card
// // // creation/reissue no longer reads as of this phase).
// // //
// // // Deliberately never stores an "issued count" per category - that is
// // // always derived live from cards.categoryId + cards.status, so it
// // // can't drift the way a duplicated counter can (see cardService's
// // // resetCard/reissueCard fixes, same phase).
// // //
// // // Category resolution priority (used by cardService at card-creation
// // // time, not exposed as its own endpoint): Package.defaultCategoryId
// // // -> amount-range match -> manual. See resolveCategoryId() below.
// // import { Op, Transaction } from "sequelize";
// // import CardCategory from "../db/models/cardCategory";
// // import CardCategoryStock from "../db/models/cardCategoryStock";
// // import Card from "../db/models/card";
// // import Package from "../db/models/package";
// // import Location from "../db/models/location";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreateCardCategoryDTO,
// //   UpdateCardCategoryDTO,
// //   SetCategoryStockDTO,
// //   AdjustCategoryStockDTO,
// // } from "../dto/cardCategory.dto";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // Thrown when a card-creation flow needs a category assigned but
// // // every candidate (the requested category, every configured fallback,
// // // and everything else) is out of physical stock. Carries the
// // // still-available options (there may be none) so the caller can show
// // // a manual picker instead of a flat failure.
// // export class CardStockExhaustedError extends ConflictError {
// //   constructor(
// //     public available: { categoryId: string; name: string; stockQty: number }[],
// //   ) {
// //     super(
// //       available.length === 0
// //         ? "No card stock available in any category at this branch - restock before issuing a new card."
// //         : "The requested card category is out of stock, and its configured fallback(s) are too.",
// //     );
// //   }
// // }

// // class CardCategoryService {
// //   // Delete stays superadmin-only - it's permanent, and the safe
// //   // alternative (isActive:false via updateCategory, which a
// //   // location_admin CAN do) already exists for a manager who just
// //   // wants a category hidden.
// //   private assertSuperAdmin(creator: CreatorContext) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a superadmin can delete card categories");
// //     }
// //   }

// //   // NEW - create/update is no longer superadmin-only. A location_admin
// //   // can now manage categories at their OWN branch (safe to open up
// //   // once categories became per-location instead of tenant-wide - a
// //   // manager's change can no longer affect any other branch). Still
// //   // forbidden anywhere else: a location_admin can't touch a category
// //   // belonging to a branch not in their own locationIds.
// //   private assertCanManageCategory(creator: CreatorContext, locationId: string) {
// //     if (creator.role === "tenant_super_admin") return;
// //     if (
// //       creator.role === "location_admin" &&
// //       creator.locationIds.includes(locationId)
// //     ) {
// //       return;
// //     }
// //     throw new ForbiddenError(
// //       "Only a superadmin, or this branch's manager, can manage its card categories",
// //     );
// //   }

// //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError("You can only manage stock at your own branch");
// //     }
// //   }

// //   // Live-derived counts (never stored) - how many cards of this
// //   // category are currently with a customer ("active"/"blocked"/
// //   // "expired") vs permanently gone ("lost"). "unassigned" cards of
// //   // this category are physically back in hand but not yet counted as
// //   // stock again until resetCard's fix runs (card.service.ts).
// //   private async getIssuedAndLostCounts(
// //     tenantId: string,
// //     categoryId: string,
// //   ): Promise<{ issued: number; lost: number }> {
// //     const [issued, lost] = await Promise.all([
// //       Card.count({
// //         where: {
// //           tenantId,
// //           categoryId,
// //           status: { [Op.in]: ["active", "blocked", "expired"] },
// //         },
// //       }),
// //       Card.count({ where: { tenantId, categoryId, status: "lost" } }),
// //     ]);
// //     return { issued, lost };
// //   }

// //   // NEW - fallbackPriority can only point at OTHER categories that
// //   // belong to the SAME location as the category being saved. Cross-
// //   // location fallback made sense back when categories were
// //   // tenant-wide; now that each branch has its own independent set, a
// //   // fallback id from a different branch would never resolve to a
// //   // card_category_stock row at this location anyway (resolveAndReserveStock's
// //   // tryReserve would just always fail for it) - better to reject it
// //   // up front than let it silently never work.
// //   private async assertFallbackSameLocation(
// //     tenantId: string,
// //     locationId: string,
// //     fallbackPriority: string[] | null | undefined,
// //     selfId?: string,
// //   ) {
// //     if (!fallbackPriority || fallbackPriority.length === 0) return;
// //     if (selfId && fallbackPriority.includes(selfId)) {
// //       throw new BadRequestError("A category can't be its own fallback");
// //     }
// //     const rows = await CardCategory.findAll({
// //       where: { id: fallbackPriority, tenantId, locationId },
// //       attributes: ["id"],
// //     });
// //     if (rows.length !== fallbackPriority.length) {
// //       throw new BadRequestError(
// //         "Fallback categories must belong to the same branch as this category",
// //       );
// //     }
// //   }

// //   // List categories, each enriched with: this location's stock (if
// //   // locationId given), and the live issued/lost counts. activeOnly=true
// //   // is what the cashier's card-creation dropdown uses; the superadmin's
// //   // management screen passes false to see deactivated categories too.
// //   // locationId filters to just that branch's own categories - omitting
// //   // it (superadmin's "All Branches" view) returns every branch's
// //   // categories together, each still tagged with its own locationId so
// //   // the UI can tell Jalandhar's "Gold" apart from Amritsar's "Gold".
// //   async listCategories(
// //     creator: CreatorContext,
// //     opts: { activeOnly: boolean; locationId?: string },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (opts.activeOnly) where.isActive = true;
// //     if (opts.locationId) where.locationId = opts.locationId;

// //     const categories = await CardCategory.findAll({
// //       where,
// //       order: [["name", "ASC"]],
// //     });

// //     // A category's stock now lives at exactly one location - its own
// //     // - so the lookup is just (tenantId, categoryId), no separate
// //     // locationId cross-reference needed.
// //     const stockRows = await CardCategoryStock.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         categoryId: categories.map((c) => c.id),
// //       },
// //     });
// //     const stockByCategory = new Map(
// //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// //     );

// //     const results = [];
// //     for (const cat of categories) {
// //       const { issued, lost } = await this.getIssuedAndLostCounts(
// //         creator.tenantId,
// //         cat.id,
// //       );
// //       results.push({
// //         id: cat.id,
// //         locationId: cat.locationId,
// //         name: cat.name,
// //         rechargeMin: cat.rechargeMin,
// //         rechargeMax: cat.rechargeMax,
// //         fallbackPriority: cat.fallbackPriority ?? [],
// //         isActive: cat.isActive,
// //         stockQty: stockByCategory.get(cat.id) ?? 0,
// //         issued,
// //         lost,
// //       });
// //     }
// //     return results;
// //   }

// //   async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
// //     this.assertCanManageCategory(creator, data.locationId);

// //     const location = await Location.findOne({
// //       where: { id: data.locationId, tenantId: creator.tenantId },
// //     });
// //     if (!location) throw new NotFoundError("Branch not found");

// //     if (
// //       data.rechargeMin != null &&
// //       data.rechargeMax != null &&
// //       data.rechargeMin > data.rechargeMax
// //     ) {
// //       throw new BadRequestError(
// //         "rechargeMin cannot be greater than rechargeMax",
// //       );
// //     }
// //     await this.assertFallbackSameLocation(
// //       creator.tenantId,
// //       data.locationId,
// //       data.fallbackPriority,
// //     );

// //     const category = await CardCategory.create({
// //       tenantId: creator.tenantId,
// //       locationId: data.locationId,
// //       name: data.name,
// //       rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
// //       rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
// //       fallbackPriority: data.fallbackPriority ?? null,
// //       isActive: true,
// //     } as any);

// //     // A brand new category starts with a single 0-stock row at its
// //     // OWN location only - not bulk-created across every branch like
// //     // before, since it can never be issued anywhere else.
// //     await CardCategoryStock.create({
// //       tenantId: creator.tenantId,
// //       locationId: data.locationId,
// //       categoryId: category.id,
// //       stockQty: 0,
// //     } as any);

// //     return category;
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     categoryId: string,
// //   ): Promise<CardCategory> {
// //     const category = await CardCategory.findOne({
// //       where: { id: categoryId, tenantId: creator.tenantId },
// //     });
// //     if (!category) throw new NotFoundError("Card category not found");
// //     return category;
// //   }

// //   async updateCategory(
// //     creator: CreatorContext,
// //     id: string,
// //     data: UpdateCardCategoryDTO,
// //   ) {
// //     const category = await this.findAccessible(creator, id);
// //     this.assertCanManageCategory(creator, category.locationId);

// //     const newMin =
// //       data.rechargeMin !== undefined
// //         ? data.rechargeMin
// //         : category.rechargeMin != null
// //           ? Number(category.rechargeMin)
// //           : null;
// //     const newMax =
// //       data.rechargeMax !== undefined
// //         ? data.rechargeMax
// //         : category.rechargeMax != null
// //           ? Number(category.rechargeMax)
// //           : null;
// //     if (newMin != null && newMax != null && newMin > newMax) {
// //       throw new BadRequestError(
// //         "rechargeMin cannot be greater than rechargeMax",
// //       );
// //     }
// //     if (data.fallbackPriority !== undefined) {
// //       await this.assertFallbackSameLocation(
// //         creator.tenantId,
// //         category.locationId,
// //         data.fallbackPriority,
// //         category.id,
// //       );
// //     }

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.rechargeMin !== undefined)
// //       updates.rechargeMin =
// //         data.rechargeMin != null ? String(data.rechargeMin) : null;
// //     if (data.rechargeMax !== undefined)
// //       updates.rechargeMax =
// //         data.rechargeMax != null ? String(data.rechargeMax) : null;
// //     if (data.fallbackPriority !== undefined)
// //       updates.fallbackPriority = data.fallbackPriority;
// //     if (data.isActive !== undefined) updates.isActive = data.isActive;

// //     await category.update(updates);
// //     return category;
// //   }

// //   // Hard delete, guarded - only when NOTHING in this tenant's history
// //   // references this category (no card was ever issued under it, no
// //   // package pins it as a default). Otherwise a reporting query on an
// //   // old card/package would resolve to a category that no longer
// //   // exists. The safe alternative is always isActive:false via
// //   // updateCategory, which this error message points to.
// //   async deleteCategory(creator: CreatorContext, id: string) {
// //     this.assertSuperAdmin(creator);
// //     const category = await this.findAccessible(creator, id);

// //     const [cardCount, packageCount] = await Promise.all([
// //       Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
// //       Package.count({
// //         where: { tenantId: creator.tenantId, defaultCategoryId: id },
// //       }),
// //     ]);
// //     if (cardCount > 0 || packageCount > 0) {
// //       throw new BadRequestError(
// //         `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
// //           `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
// //       );
// //     }

// //     await CardCategoryStock.destroy({
// //       where: { tenantId: creator.tenantId, categoryId: id },
// //     });
// //     await category.destroy();
// //   }

// //   // NEW - a category now belongs to exactly one location, so its
// //   // stock can only ever be set/adjusted AT that same location. Before
// //   // the per-location migration, a category was shared across every
// //   // branch and findOrCreate would silently create a fresh 0-stock row
// //   // for any locationId passed in - now that would be a stray row for
// //   // a branch this category was never meant to exist at, so it's
// //   // rejected outright instead.
// //   private assertStockLocationMatches(
// //     category: CardCategory,
// //     locationId: string,
// //   ) {
// //     if (category.locationId !== locationId) {
// //       throw new BadRequestError(
// //         `"${category.name}" belongs to a different branch - its stock can only be managed there`,
// //       );
// //     }
// //   }

// //   async setStock(
// //     creator: CreatorContext,
// //     categoryId: string,
// //     data: SetCategoryStockDTO,
// //   ) {
// //     this.assertLocationAllowed(creator, data.locationId);
// //     const category = await this.findAccessible(creator, categoryId);
// //     this.assertStockLocationMatches(category, data.locationId);

// //     const [row] = await CardCategoryStock.findOrCreate({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         categoryId,
// //       },
// //       defaults: { stockQty: 0 } as any,
// //     });
// //     await row.update({ stockQty: data.stockQty });
// //     return row;
// //   }

// //   async adjustStock(
// //     creator: CreatorContext,
// //     categoryId: string,
// //     data: AdjustCategoryStockDTO,
// //   ) {
// //     this.assertLocationAllowed(creator, data.locationId);
// //     const category = await this.findAccessible(creator, categoryId);
// //     this.assertStockLocationMatches(category, data.locationId);

// //     const [row] = await CardCategoryStock.findOrCreate({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         categoryId,
// //       },
// //       defaults: { stockQty: 0 } as any,
// //     });
// //     const resultingQty = Math.max(0, row.stockQty + data.change);
// //     await row.update({ stockQty: resultingQty });
// //     return row;
// //   }

// //   // What the cashier's manual picker shows, and what a shortage
// //   // fallback screen shows too - active categories at this location,
// //   // stock-sorted (most available first), so a manual pick never
// //   // requires hunting for a non-empty option.
// //   async listAvailableForLocation(tenantId: string, locationId: string) {
// //     // FIXED - used to fetch every category in the tenant, then
// //     // cross-reference stock for just this location, which is exactly
// //     // how a category created at Jalandhar ended up "available" (with
// //     // 0 stock) in Amritsar's dropdown. Now that a category belongs to
// //     // one location, filtering by locationId here is both correct AND
// //     // simpler.
// //     const categories = await CardCategory.findAll({
// //       where: { tenantId, locationId, isActive: true },
// //     });
// //     const stockRows = await CardCategoryStock.findAll({
// //       where: { tenantId, locationId },
// //     });
// //     const stockByCategory = new Map(
// //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// //     );

// //     return categories
// //       .map((c) => ({
// //         categoryId: c.id,
// //         name: c.name,
// //         stockQty: stockByCategory.get(c.id) ?? 0,
// //       }))
// //       .sort((a, b) => b.stockQty - a.stockQty);
// //   }

// //   // Package -> amount range -> null (manual). Pure lookup, no stock
// //   // touched here - resolveAndReserveStock (below) is what actually
// //   // decrements, and it's the only thing cardService calls at
// //   // creation/reissue time.
// //   private async resolveCategoryId(
// //     tenantId: string,
// //     locationId: string,
// //     opts: { packageId?: string | null; amount?: number | null },
// //   ): Promise<string | null> {
// //     if (opts.packageId) {
// //       const pkg = await Package.findOne({
// //         where: { id: opts.packageId, tenantId },
// //       });
// //       if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
// //     }

// //     if (opts.amount != null) {
// //       // FIXED - this used to scan every category in the TENANT for an
// //       // amount-range match, which could resolve to a category
// //       // belonging to a different branch than the one actually
// //       // issuing the card. Since stock is only ever reserved at the
// //       // issuing location, that wrong-branch category would just fail
// //       // tryReserve (and its fallbacks, likely also from the wrong
// //       // branch) and throw CardStockExhaustedError even when this
// //       // branch had a perfectly good matching category with stock.
// //       // Scoped to locationId now, same as everything else here.
// //       const categories = await CardCategory.findAll({
// //         where: {
// //           tenantId,
// //           locationId,
// //           isActive: true,
// //           rechargeMin: { [Op.not]: null },
// //           rechargeMax: { [Op.not]: null },
// //         },
// //       });
// //       const match = categories.find(
// //         (c) =>
// //           opts.amount! >= Number(c.rechargeMin) &&
// //           opts.amount! <= Number(c.rechargeMax),
// //       );
// //       if (match) return match.id;
// //     }

// //     return null;
// //   }

// //   // The one method card.service.ts actually calls, from
// //   // registerCustomerWithCard / reissueCard, inside their own
// //   // transaction. Does resolution (unless a category is already
// //   // explicitly given, e.g. a manual pick or an override) AND the
// //   // stock reservation atomically:
// //   //
// //   //   1. explicitCategoryId given (manual pick / override) -> use it
// //   //      directly, skip resolution.
// //   //   2. else resolve via Package -> Range. No match -> throw
// //   //      BadRequestError (caller must ask the cashier to pick
// //   //      manually - this is the "gap in config" safety net).
// //   //   3. Try to reserve 1 unit of that category's stock. If it's 0,
// //   //      walk its configured fallbackPriority in order, reserving the
// //   //      first one with stock > 0.
// //   //   4. If every candidate is at 0, throw CardStockExhaustedError
// //   //      with whatever categories at this location DO have stock
// //   //      left (possibly none), so the caller can offer a manual pick
// //   //      or a hard "totally out of stock" message.
// //   //
// //   // Returns { categoryId, substituted, requestedCategoryId }, letting
// //   // the caller show the "Bronze issued instead of Gold" banner.
// //   async resolveAndReserveStock(
// //     tenantId: string,
// //     locationId: string,
// //     transaction: Transaction,
// //     opts: {
// //       explicitCategoryId?: string | null;
// //       packageId?: string | null;
// //       amount?: number | null;
// //     },
// //   ): Promise<{
// //     categoryId: string;
// //     substituted: boolean;
// //     requestedCategoryId: string;
// //   }> {
// //     const requestedCategoryId =
// //       opts.explicitCategoryId ??
// //       (await this.resolveCategoryId(tenantId, locationId, opts));

// //     if (!requestedCategoryId) {
// //       throw new BadRequestError(
// //         "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
// //       );
// //     }

// //     const tryReserve = async (categoryId: string): Promise<boolean> => {
// //       const row = await CardCategoryStock.findOne({
// //         where: { tenantId, locationId, categoryId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!row || row.stockQty <= 0) return false;
// //       await row.update({ stockQty: row.stockQty - 1 }, { transaction });
// //       return true;
// //     };

// //     if (await tryReserve(requestedCategoryId)) {
// //       return {
// //         categoryId: requestedCategoryId,
// //         substituted: false,
// //         requestedCategoryId,
// //       };
// //     }

// //     const requestedCategory = await CardCategory.findOne({
// //       where: { id: requestedCategoryId, tenantId },
// //       transaction,
// //     });
// //     const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

// //     for (const fallbackId of fallbackChain) {
// //       if (await tryReserve(fallbackId)) {
// //         return {
// //           categoryId: fallbackId,
// //           substituted: true,
// //           requestedCategoryId,
// //         };
// //       }
// //     }

// //     // Every configured option is out - surface what (if anything) IS
// //     // still available at this location, outside transaction context
// //     // (read-only, just for the error payload).
// //     const available = (
// //       await this.listAvailableForLocation(tenantId, locationId)
// //     ).filter((c) => c.stockQty > 0);
// //     throw new CardStockExhaustedError(
// //       available.map((a) => ({
// //         categoryId: a.categoryId,
// //         name: a.name,
// //         stockQty: a.stockQty,
// //       })),
// //     );
// //   }

// //   // The symmetric opposite of resolveAndReserveStock - a card
// //   // returning to the pool (resetCard) or a category stock correction
// //   // bumps the SAME category's row back up by however much. Always the
// //   // card's own fixed categoryId, never recalculated from any amount -
// //   // see card.ts's comment on why category never changes after
// //   // creation.
// //   async releaseStockWithinTransaction(
// //     tenantId: string,
// //     locationId: string,
// //     categoryId: string | null,
// //     transaction: Transaction,
// //   ) {
// //     if (!categoryId) return; // pre-migration card with no category - nothing to credit back
// //     const row = await CardCategoryStock.findOne({
// //       where: { tenantId, locationId, categoryId },
// //       transaction,
// //       lock: Transaction.LOCK.UPDATE,
// //     });
// //     if (!row) return; // category/location combination not configured - nothing to credit
// //     await row.update({ stockQty: row.stockQty + 1 }, { transaction });
// //   }
// // }

// // export default new CardCategoryService();

// // // // src/services/cardCategory.service.ts
// // // //
// // // // Card Categories - a dynamic, per-tenant list of card types
// // // // (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// // // // REAL physical stock (card_category_stock), independent of the old
// // // // inventory_items.is_card_stock single generic pool (which card
// // // // creation/reissue no longer reads as of this phase).
// // // //
// // // // Deliberately never stores an "issued count" per category - that is
// // // // always derived live from cards.categoryId + cards.status, so it
// // // // can't drift the way a duplicated counter can (see cardService's
// // // // resetCard/reissueCard fixes, same phase).
// // // //
// // // // Category resolution priority (used by cardService at card-creation
// // // // time, not exposed as its own endpoint): Package.defaultCategoryId
// // // // -> amount-range match -> manual. See resolveCategoryId() below.
// // // import { Op, Transaction } from "sequelize";
// // // import CardCategory from "../db/models/cardCategory";
// // // import CardCategoryStock from "../db/models/cardCategoryStock";
// // // import Card from "../db/models/card";
// // // import Package from "../db/models/package";
// // // import Location from "../db/models/location";
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreateCardCategoryDTO,
// // //   UpdateCardCategoryDTO,
// // //   SetCategoryStockDTO,
// // //   AdjustCategoryStockDTO,
// // // } from "../dto/cardCategory.dto";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // // Thrown when a card-creation flow needs a category assigned but
// // // // every candidate (the requested category, every configured fallback,
// // // // and everything else) is out of physical stock. Carries the
// // // // still-available options (there may be none) so the caller can show
// // // // a manual picker instead of a flat failure.
// // // export class CardStockExhaustedError extends ConflictError {
// // //   constructor(
// // //     public available: { categoryId: string; name: string; stockQty: number }[],
// // //   ) {
// // //     super(
// // //       available.length === 0
// // //         ? "No card stock available in any category at this branch - restock before issuing a new card."
// // //         : "The requested card category is out of stock, and its configured fallback(s) are too.",
// // //     );
// // //   }
// // // }

// // // class CardCategoryService {
// // //   private assertTenantAdmin(creator: CreatorContext) {
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError("Only a superadmin can manage card categories");
// // //     }
// // //   }

// // //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only manage stock at your own branch");
// // //     }
// // //   }

// // //   // Live-derived counts (never stored) - how many cards of this
// // //   // category are currently with a customer ("active"/"blocked"/
// // //   // "expired") vs permanently gone ("lost"). "unassigned" cards of
// // //   // this category are physically back in hand but not yet counted as
// // //   // stock again until resetCard's fix runs (card.service.ts).
// // //   private async getIssuedAndLostCounts(
// // //     tenantId: string,
// // //     categoryId: string,
// // //   ): Promise<{ issued: number; lost: number }> {
// // //     const [issued, lost] = await Promise.all([
// // //       Card.count({
// // //         where: {
// // //           tenantId,
// // //           categoryId,
// // //           status: { [Op.in]: ["active", "blocked", "expired"] },
// // //         },
// // //       }),
// // //       Card.count({ where: { tenantId, categoryId, status: "lost" } }),
// // //     ]);
// // //     return { issued, lost };
// // //   }

// // //   // List every category for this tenant, each enriched with: this
// // //   // location's stock (if locationId given), and the live issued/lost
// // //   // counts. activeOnly=true is what the cashier's card-creation
// // //   // dropdown uses; the superadmin's management screen passes false to
// // //   // see deactivated categories too.
// // //   async listCategories(
// // //     creator: CreatorContext,
// // //     opts: { activeOnly: boolean; locationId?: string },
// // //   ) {
// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (opts.activeOnly) where.isActive = true;

// // //     const categories = await CardCategory.findAll({
// // //       where,
// // //       order: [["name", "ASC"]],
// // //     });

// // //     const locationId = opts.locationId;
// // //     const stockByCategory = new Map<string, number>();
// // //     if (locationId) {
// // //       const stockRows = await CardCategoryStock.findAll({
// // //         where: { tenantId: creator.tenantId, locationId },
// // //       });
// // //       for (const row of stockRows)
// // //         stockByCategory.set(row.categoryId, row.stockQty);
// // //     }

// // //     const results = [];
// // //     for (const cat of categories) {
// // //       const { issued, lost } = await this.getIssuedAndLostCounts(
// // //         creator.tenantId,
// // //         cat.id,
// // //       );
// // //       results.push({
// // //         id: cat.id,
// // //         name: cat.name,
// // //         rechargeMin: cat.rechargeMin,
// // //         rechargeMax: cat.rechargeMax,
// // //         fallbackPriority: cat.fallbackPriority ?? [],
// // //         isActive: cat.isActive,
// // //         stockQty: locationId ? (stockByCategory.get(cat.id) ?? 0) : null,
// // //         issued,
// // //         lost,
// // //       });
// // //     }
// // //     return results;
// // //   }

// // //   async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
// // //     this.assertTenantAdmin(creator);

// // //     if (
// // //       data.rechargeMin != null &&
// // //       data.rechargeMax != null &&
// // //       data.rechargeMin > data.rechargeMax
// // //     ) {
// // //       throw new BadRequestError(
// // //         "rechargeMin cannot be greater than rechargeMax",
// // //       );
// // //     }

// // //     const category = await CardCategory.create({
// // //       tenantId: creator.tenantId,
// // //       name: data.name,
// // //       rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
// // //       rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
// // //       fallbackPriority: data.fallbackPriority ?? null,
// // //       isActive: true,
// // //     } as any);

// // //     // Same backfill the migration does for "Standard" - a brand new
// // //     // category starts with a 0-stock row at every existing location
// // //     // under this tenant, so setStock/adjustStock always have a row to
// // //     // act on instead of having to special-case "row doesn't exist yet".
// // //     const locations = await Location.findAll({
// // //       where: { tenantId: creator.tenantId },
// // //       attributes: ["id"],
// // //     });
// // //     if (locations.length > 0) {
// // //       await CardCategoryStock.bulkCreate(
// // //         locations.map((l) => ({
// // //           tenantId: creator.tenantId,
// // //           locationId: l.id,
// // //           categoryId: category.id,
// // //           stockQty: 0,
// // //         })) as any,
// // //       );
// // //     }

// // //     return category;
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     categoryId: string,
// // //   ): Promise<CardCategory> {
// // //     const category = await CardCategory.findOne({
// // //       where: { id: categoryId, tenantId: creator.tenantId },
// // //     });
// // //     if (!category) throw new NotFoundError("Card category not found");
// // //     return category;
// // //   }

// // //   async updateCategory(
// // //     creator: CreatorContext,
// // //     id: string,
// // //     data: UpdateCardCategoryDTO,
// // //   ) {
// // //     this.assertTenantAdmin(creator);
// // //     const category = await this.findAccessible(creator, id);

// // //     const newMin =
// // //       data.rechargeMin !== undefined
// // //         ? data.rechargeMin
// // //         : category.rechargeMin != null
// // //           ? Number(category.rechargeMin)
// // //           : null;
// // //     const newMax =
// // //       data.rechargeMax !== undefined
// // //         ? data.rechargeMax
// // //         : category.rechargeMax != null
// // //           ? Number(category.rechargeMax)
// // //           : null;
// // //     if (newMin != null && newMax != null && newMin > newMax) {
// // //       throw new BadRequestError(
// // //         "rechargeMin cannot be greater than rechargeMax",
// // //       );
// // //     }

// // //     const updates: any = {};
// // //     if (data.name !== undefined) updates.name = data.name;
// // //     if (data.rechargeMin !== undefined)
// // //       updates.rechargeMin =
// // //         data.rechargeMin != null ? String(data.rechargeMin) : null;
// // //     if (data.rechargeMax !== undefined)
// // //       updates.rechargeMax =
// // //         data.rechargeMax != null ? String(data.rechargeMax) : null;
// // //     if (data.fallbackPriority !== undefined)
// // //       updates.fallbackPriority = data.fallbackPriority;
// // //     if (data.isActive !== undefined) updates.isActive = data.isActive;

// // //     await category.update(updates);
// // //     return category;
// // //   }

// // //   // Hard delete, guarded - only when NOTHING in this tenant's history
// // //   // references this category (no card was ever issued under it, no
// // //   // package pins it as a default). Otherwise a reporting query on an
// // //   // old card/package would resolve to a category that no longer
// // //   // exists. The safe alternative is always isActive:false via
// // //   // updateCategory, which this error message points to.
// // //   async deleteCategory(creator: CreatorContext, id: string) {
// // //     this.assertTenantAdmin(creator);
// // //     const category = await this.findAccessible(creator, id);

// // //     const [cardCount, packageCount] = await Promise.all([
// // //       Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
// // //       Package.count({
// // //         where: { tenantId: creator.tenantId, defaultCategoryId: id },
// // //       }),
// // //     ]);
// // //     if (cardCount > 0 || packageCount > 0) {
// // //       throw new BadRequestError(
// // //         `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
// // //           `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
// // //       );
// // //     }

// // //     await CardCategoryStock.destroy({
// // //       where: { tenantId: creator.tenantId, categoryId: id },
// // //     });
// // //     await category.destroy();
// // //   }

// // //   async setStock(
// // //     creator: CreatorContext,
// // //     categoryId: string,
// // //     data: SetCategoryStockDTO,
// // //   ) {
// // //     this.assertLocationAllowed(creator, data.locationId);
// // //     await this.findAccessible(creator, categoryId);

// // //     const [row] = await CardCategoryStock.findOrCreate({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId: data.locationId,
// // //         categoryId,
// // //       },
// // //       defaults: { stockQty: 0 } as any,
// // //     });
// // //     await row.update({ stockQty: data.stockQty });
// // //     return row;
// // //   }

// // //   async adjustStock(
// // //     creator: CreatorContext,
// // //     categoryId: string,
// // //     data: AdjustCategoryStockDTO,
// // //   ) {
// // //     this.assertLocationAllowed(creator, data.locationId);
// // //     await this.findAccessible(creator, categoryId);

// // //     const [row] = await CardCategoryStock.findOrCreate({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId: data.locationId,
// // //         categoryId,
// // //       },
// // //       defaults: { stockQty: 0 } as any,
// // //     });
// // //     const resultingQty = Math.max(0, row.stockQty + data.change);
// // //     await row.update({ stockQty: resultingQty });
// // //     return row;
// // //   }

// // //   // What the cashier's manual picker shows, and what a shortage
// // //   // fallback screen shows too - active categories at this location,
// // //   // stock-sorted (most available first), so a manual pick never
// // //   // requires hunting for a non-empty option.
// // //   async listAvailableForLocation(tenantId: string, locationId: string) {
// // //     const categories = await CardCategory.findAll({
// // //       where: { tenantId, isActive: true },
// // //     });
// // //     const stockRows = await CardCategoryStock.findAll({
// // //       where: { tenantId, locationId },
// // //     });
// // //     const stockByCategory = new Map(
// // //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// // //     );

// // //     return categories
// // //       .map((c) => ({
// // //         categoryId: c.id,
// // //         name: c.name,
// // //         stockQty: stockByCategory.get(c.id) ?? 0,
// // //       }))
// // //       .sort((a, b) => b.stockQty - a.stockQty);
// // //   }

// // //   // Package -> amount range -> null (manual). Pure lookup, no stock
// // //   // touched here - resolveAndReserveStock (below) is what actually
// // //   // decrements, and it's the only thing cardService calls at
// // //   // creation/reissue time.
// // //   private async resolveCategoryId(
// // //     tenantId: string,
// // //     opts: { packageId?: string | null; amount?: number | null },
// // //   ): Promise<string | null> {
// // //     if (opts.packageId) {
// // //       const pkg = await Package.findOne({
// // //         where: { id: opts.packageId, tenantId },
// // //       });
// // //       if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
// // //     }

// // //     if (opts.amount != null) {
// // //       const categories = await CardCategory.findAll({
// // //         where: {
// // //           tenantId,
// // //           isActive: true,
// // //           rechargeMin: { [Op.not]: null },
// // //           rechargeMax: { [Op.not]: null },
// // //         },
// // //       });
// // //       const match = categories.find(
// // //         (c) =>
// // //           opts.amount! >= Number(c.rechargeMin) &&
// // //           opts.amount! <= Number(c.rechargeMax),
// // //       );
// // //       if (match) return match.id;
// // //     }

// // //     return null;
// // //   }

// // //   // The one method card.service.ts actually calls, from
// // //   // registerCustomerWithCard / reissueCard, inside their own
// // //   // transaction. Does resolution (unless a category is already
// // //   // explicitly given, e.g. a manual pick or an override) AND the
// // //   // stock reservation atomically:
// // //   //
// // //   //   1. explicitCategoryId given (manual pick / override) -> use it
// // //   //      directly, skip resolution.
// // //   //   2. else resolve via Package -> Range. No match -> throw
// // //   //      BadRequestError (caller must ask the cashier to pick
// // //   //      manually - this is the "gap in config" safety net).
// // //   //   3. Try to reserve 1 unit of that category's stock. If it's 0,
// // //   //      walk its configured fallbackPriority in order, reserving the
// // //   //      first one with stock > 0.
// // //   //   4. If every candidate is at 0, throw CardStockExhaustedError
// // //   //      with whatever categories at this location DO have stock
// // //   //      left (possibly none), so the caller can offer a manual pick
// // //   //      or a hard "totally out of stock" message.
// // //   //
// // //   // Returns { categoryId, substituted, requestedCategoryId }, letting
// // //   // the caller show the "Bronze issued instead of Gold" banner.
// // //   async resolveAndReserveStock(
// // //     tenantId: string,
// // //     locationId: string,
// // //     transaction: Transaction,
// // //     opts: {
// // //       explicitCategoryId?: string | null;
// // //       packageId?: string | null;
// // //       amount?: number | null;
// // //     },
// // //   ): Promise<{
// // //     categoryId: string;
// // //     substituted: boolean;
// // //     requestedCategoryId: string;
// // //   }> {
// // //     const requestedCategoryId =
// // //       opts.explicitCategoryId ?? (await this.resolveCategoryId(tenantId, opts));

// // //     if (!requestedCategoryId) {
// // //       throw new BadRequestError(
// // //         "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
// // //       );
// // //     }

// // //     const tryReserve = async (categoryId: string): Promise<boolean> => {
// // //       const row = await CardCategoryStock.findOne({
// // //         where: { tenantId, locationId, categoryId },
// // //         transaction,
// // //         lock: Transaction.LOCK.UPDATE,
// // //       });
// // //       if (!row || row.stockQty <= 0) return false;
// // //       await row.update({ stockQty: row.stockQty - 1 }, { transaction });
// // //       return true;
// // //     };

// // //     if (await tryReserve(requestedCategoryId)) {
// // //       return {
// // //         categoryId: requestedCategoryId,
// // //         substituted: false,
// // //         requestedCategoryId,
// // //       };
// // //     }

// // //     const requestedCategory = await CardCategory.findOne({
// // //       where: { id: requestedCategoryId, tenantId },
// // //       transaction,
// // //     });
// // //     const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

// // //     for (const fallbackId of fallbackChain) {
// // //       if (await tryReserve(fallbackId)) {
// // //         return {
// // //           categoryId: fallbackId,
// // //           substituted: true,
// // //           requestedCategoryId,
// // //         };
// // //       }
// // //     }

// // //     // Every configured option is out - surface what (if anything) IS
// // //     // still available at this location, outside transaction context
// // //     // (read-only, just for the error payload).
// // //     const available = (
// // //       await this.listAvailableForLocation(tenantId, locationId)
// // //     ).filter((c) => c.stockQty > 0);
// // //     throw new CardStockExhaustedError(
// // //       available.map((a) => ({
// // //         categoryId: a.categoryId,
// // //         name: a.name,
// // //         stockQty: a.stockQty,
// // //       })),
// // //     );
// // //   }

// // //   // The symmetric opposite of resolveAndReserveStock - a card
// // //   // returning to the pool (resetCard) or a category stock correction
// // //   // bumps the SAME category's row back up by however much. Always the
// // //   // card's own fixed categoryId, never recalculated from any amount -
// // //   // see card.ts's comment on why category never changes after
// // //   // creation.
// // //   async releaseStockWithinTransaction(
// // //     tenantId: string,
// // //     locationId: string,
// // //     categoryId: string | null,
// // //     transaction: Transaction,
// // //   ) {
// // //     if (!categoryId) return; // pre-migration card with no category - nothing to credit back
// // //     const row = await CardCategoryStock.findOne({
// // //       where: { tenantId, locationId, categoryId },
// // //       transaction,
// // //       lock: Transaction.LOCK.UPDATE,
// // //     });
// // //     if (!row) return; // category/location combination not configured - nothing to credit
// // //     await row.update({ stockQty: row.stockQty + 1 }, { transaction });
// // //   }
// // // }

// // // export default new CardCategoryService();

// // // src/services/cardCategory.service.ts
// // //
// // // Card Categories - a dynamic, per-tenant list of card types
// // // (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// // // REAL physical stock (card_category_stock), independent of the old
// // // inventory_items.is_card_stock single generic pool (which card
// // // creation/reissue no longer reads as of this phase).
// // //
// // // Deliberately never stores an "issued count" per category - that is
// // // always derived live from cards.categoryId + cards.status, so it
// // // can't drift the way a duplicated counter can (see cardService's
// // // resetCard/reissueCard fixes, same phase).
// // //
// // // Category resolution priority (used by cardService at card-creation
// // // time, not exposed as its own endpoint): Package.defaultCategoryId
// // // -> amount-range match -> manual. See resolveCategoryId() below.
// // import { Op, Transaction } from "sequelize";
// // import CardCategory from "../db/models/cardCategory";
// // import CardCategoryStock from "../db/models/cardCategoryStock";
// // import Card from "../db/models/card";
// // import Package from "../db/models/package";
// // import Location from "../db/models/location";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreateCardCategoryDTO,
// //   UpdateCardCategoryDTO,
// //   SetCategoryStockDTO,
// //   AdjustCategoryStockDTO,
// // } from "../dto/cardCategory.dto";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // Thrown when a card-creation flow needs a category assigned but
// // // every candidate (the requested category, every configured fallback,
// // // and everything else) is out of physical stock. Carries the
// // // still-available options (there may be none) so the caller can show
// // // a manual picker instead of a flat failure.
// // export class CardStockExhaustedError extends ConflictError {
// //   constructor(
// //     public available: { categoryId: string; name: string; stockQty: number }[],
// //   ) {
// //     super(
// //       available.length === 0
// //         ? "No card stock available in any category at this branch - restock before issuing a new card."
// //         : "The requested card category is out of stock, and its configured fallback(s) are too.",
// //     );
// //   }
// // }

// // class CardCategoryService {
// //   private assertTenantAdmin(creator: CreatorContext) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a superadmin can manage card categories");
// //     }
// //   }

// //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError("You can only manage stock at your own branch");
// //     }
// //   }

// //   // Live-derived counts (never stored) - how many cards of this
// //   // category are currently with a customer ("active"/"blocked"/
// //   // "expired") vs permanently gone ("lost"). "unassigned" cards of
// //   // this category are physically back in hand but not yet counted as
// //   // stock again until resetCard's fix runs (card.service.ts).
// //   private async getIssuedAndLostCounts(
// //     tenantId: string,
// //     categoryId: string,
// //   ): Promise<{ issued: number; lost: number }> {
// //     const [issued, lost] = await Promise.all([
// //       Card.count({
// //         where: {
// //           tenantId,
// //           categoryId,
// //           status: { [Op.in]: ["active", "blocked", "expired"] },
// //         },
// //       }),
// //       Card.count({ where: { tenantId, categoryId, status: "lost" } }),
// //     ]);
// //     return { issued, lost };
// //   }

// //   // NEW - fallbackPriority can only point at OTHER categories that
// //   // belong to the SAME location as the category being saved. Cross-
// //   // location fallback made sense back when categories were
// //   // tenant-wide; now that each branch has its own independent set, a
// //   // fallback id from a different branch would never resolve to a
// //   // card_category_stock row at this location anyway (resolveAndReserveStock's
// //   // tryReserve would just always fail for it) - better to reject it
// //   // up front than let it silently never work.
// //   private async assertFallbackSameLocation(
// //     tenantId: string,
// //     locationId: string,
// //     fallbackPriority: string[] | null | undefined,
// //     selfId?: string,
// //   ) {
// //     if (!fallbackPriority || fallbackPriority.length === 0) return;
// //     if (selfId && fallbackPriority.includes(selfId)) {
// //       throw new BadRequestError("A category can't be its own fallback");
// //     }
// //     const rows = await CardCategory.findAll({
// //       where: { id: fallbackPriority, tenantId, locationId },
// //       attributes: ["id"],
// //     });
// //     if (rows.length !== fallbackPriority.length) {
// //       throw new BadRequestError(
// //         "Fallback categories must belong to the same branch as this category",
// //       );
// //     }
// //   }

// //   // List categories, each enriched with: this location's stock (if
// //   // locationId given), and the live issued/lost counts. activeOnly=true
// //   // is what the cashier's card-creation dropdown uses; the superadmin's
// //   // management screen passes false to see deactivated categories too.
// //   // locationId filters to just that branch's own categories - omitting
// //   // it (superadmin's "All Branches" view) returns every branch's
// //   // categories together, each still tagged with its own locationId so
// //   // the UI can tell Jalandhar's "Gold" apart from Amritsar's "Gold".
// //   async listCategories(
// //     creator: CreatorContext,
// //     opts: { activeOnly: boolean; locationId?: string },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (opts.activeOnly) where.isActive = true;
// //     if (opts.locationId) where.locationId = opts.locationId;

// //     const categories = await CardCategory.findAll({
// //       where,
// //       order: [["name", "ASC"]],
// //     });

// //     // A category's stock now lives at exactly one location - its own
// //     // - so the lookup is just (tenantId, categoryId), no separate
// //     // locationId cross-reference needed.
// //     const stockRows = await CardCategoryStock.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         categoryId: categories.map((c) => c.id),
// //       },
// //     });
// //     const stockByCategory = new Map(
// //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// //     );

// //     const results = [];
// //     for (const cat of categories) {
// //       const { issued, lost } = await this.getIssuedAndLostCounts(
// //         creator.tenantId,
// //         cat.id,
// //       );
// //       results.push({
// //         id: cat.id,
// //         locationId: cat.locationId,
// //         name: cat.name,
// //         rechargeMin: cat.rechargeMin,
// //         rechargeMax: cat.rechargeMax,
// //         fallbackPriority: cat.fallbackPriority ?? [],
// //         isActive: cat.isActive,
// //         stockQty: stockByCategory.get(cat.id) ?? 0,
// //         issued,
// //         lost,
// //       });
// //     }
// //     return results;
// //   }

// //   async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
// //     this.assertTenantAdmin(creator);

// //     const location = await Location.findOne({
// //       where: { id: data.locationId, tenantId: creator.tenantId },
// //     });
// //     if (!location) throw new NotFoundError("Branch not found");

// //     if (
// //       data.rechargeMin != null &&
// //       data.rechargeMax != null &&
// //       data.rechargeMin > data.rechargeMax
// //     ) {
// //       throw new BadRequestError(
// //         "rechargeMin cannot be greater than rechargeMax",
// //       );
// //     }
// //     await this.assertFallbackSameLocation(
// //       creator.tenantId,
// //       data.locationId,
// //       data.fallbackPriority,
// //     );

// //     const category = await CardCategory.create({
// //       tenantId: creator.tenantId,
// //       locationId: data.locationId,
// //       name: data.name,
// //       rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
// //       rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
// //       fallbackPriority: data.fallbackPriority ?? null,
// //       isActive: true,
// //     } as any);

// //     // A brand new category starts with a single 0-stock row at its
// //     // OWN location only - not bulk-created across every branch like
// //     // before, since it can never be issued anywhere else.
// //     await CardCategoryStock.create({
// //       tenantId: creator.tenantId,
// //       locationId: data.locationId,
// //       categoryId: category.id,
// //       stockQty: 0,
// //     } as any);

// //     return category;
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     categoryId: string,
// //   ): Promise<CardCategory> {
// //     const category = await CardCategory.findOne({
// //       where: { id: categoryId, tenantId: creator.tenantId },
// //     });
// //     if (!category) throw new NotFoundError("Card category not found");
// //     return category;
// //   }

// //   async updateCategory(
// //     creator: CreatorContext,
// //     id: string,
// //     data: UpdateCardCategoryDTO,
// //   ) {
// //     this.assertTenantAdmin(creator);
// //     const category = await this.findAccessible(creator, id);

// //     const newMin =
// //       data.rechargeMin !== undefined
// //         ? data.rechargeMin
// //         : category.rechargeMin != null
// //           ? Number(category.rechargeMin)
// //           : null;
// //     const newMax =
// //       data.rechargeMax !== undefined
// //         ? data.rechargeMax
// //         : category.rechargeMax != null
// //           ? Number(category.rechargeMax)
// //           : null;
// //     if (newMin != null && newMax != null && newMin > newMax) {
// //       throw new BadRequestError(
// //         "rechargeMin cannot be greater than rechargeMax",
// //       );
// //     }
// //     if (data.fallbackPriority !== undefined) {
// //       await this.assertFallbackSameLocation(
// //         creator.tenantId,
// //         category.locationId,
// //         data.fallbackPriority,
// //         category.id,
// //       );
// //     }

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.rechargeMin !== undefined)
// //       updates.rechargeMin =
// //         data.rechargeMin != null ? String(data.rechargeMin) : null;
// //     if (data.rechargeMax !== undefined)
// //       updates.rechargeMax =
// //         data.rechargeMax != null ? String(data.rechargeMax) : null;
// //     if (data.fallbackPriority !== undefined)
// //       updates.fallbackPriority = data.fallbackPriority;
// //     if (data.isActive !== undefined) updates.isActive = data.isActive;

// //     await category.update(updates);
// //     return category;
// //   }

// //   // Hard delete, guarded - only when NOTHING in this tenant's history
// //   // references this category (no card was ever issued under it, no
// //   // package pins it as a default). Otherwise a reporting query on an
// //   // old card/package would resolve to a category that no longer
// //   // exists. The safe alternative is always isActive:false via
// //   // updateCategory, which this error message points to.
// //   async deleteCategory(creator: CreatorContext, id: string) {
// //     this.assertTenantAdmin(creator);
// //     const category = await this.findAccessible(creator, id);

// //     const [cardCount, packageCount] = await Promise.all([
// //       Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
// //       Package.count({
// //         where: { tenantId: creator.tenantId, defaultCategoryId: id },
// //       }),
// //     ]);
// //     if (cardCount > 0 || packageCount > 0) {
// //       throw new BadRequestError(
// //         `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
// //           `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
// //       );
// //     }

// //     await CardCategoryStock.destroy({
// //       where: { tenantId: creator.tenantId, categoryId: id },
// //     });
// //     await category.destroy();
// //   }

// //   // NEW - a category now belongs to exactly one location, so its
// //   // stock can only ever be set/adjusted AT that same location. Before
// //   // the per-location migration, a category was shared across every
// //   // branch and findOrCreate would silently create a fresh 0-stock row
// //   // for any locationId passed in - now that would be a stray row for
// //   // a branch this category was never meant to exist at, so it's
// //   // rejected outright instead.
// //   private assertStockLocationMatches(
// //     category: CardCategory,
// //     locationId: string,
// //   ) {
// //     if (category.locationId !== locationId) {
// //       throw new BadRequestError(
// //         `"${category.name}" belongs to a different branch - its stock can only be managed there`,
// //       );
// //     }
// //   }

// //   async setStock(
// //     creator: CreatorContext,
// //     categoryId: string,
// //     data: SetCategoryStockDTO,
// //   ) {
// //     this.assertLocationAllowed(creator, data.locationId);
// //     const category = await this.findAccessible(creator, categoryId);
// //     this.assertStockLocationMatches(category, data.locationId);

// //     const [row] = await CardCategoryStock.findOrCreate({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         categoryId,
// //       },
// //       defaults: { stockQty: 0 } as any,
// //     });
// //     await row.update({ stockQty: data.stockQty });
// //     return row;
// //   }

// //   async adjustStock(
// //     creator: CreatorContext,
// //     categoryId: string,
// //     data: AdjustCategoryStockDTO,
// //   ) {
// //     this.assertLocationAllowed(creator, data.locationId);
// //     const category = await this.findAccessible(creator, categoryId);
// //     this.assertStockLocationMatches(category, data.locationId);

// //     const [row] = await CardCategoryStock.findOrCreate({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         categoryId,
// //       },
// //       defaults: { stockQty: 0 } as any,
// //     });
// //     const resultingQty = Math.max(0, row.stockQty + data.change);
// //     await row.update({ stockQty: resultingQty });
// //     return row;
// //   }

// //   // What the cashier's manual picker shows, and what a shortage
// //   // fallback screen shows too - active categories at this location,
// //   // stock-sorted (most available first), so a manual pick never
// //   // requires hunting for a non-empty option.
// //   async listAvailableForLocation(tenantId: string, locationId: string) {
// //     // FIXED - used to fetch every category in the tenant, then
// //     // cross-reference stock for just this location, which is exactly
// //     // how a category created at Jalandhar ended up "available" (with
// //     // 0 stock) in Amritsar's dropdown. Now that a category belongs to
// //     // one location, filtering by locationId here is both correct AND
// //     // simpler.
// //     const categories = await CardCategory.findAll({
// //       where: { tenantId, locationId, isActive: true },
// //     });
// //     const stockRows = await CardCategoryStock.findAll({
// //       where: { tenantId, locationId },
// //     });
// //     const stockByCategory = new Map(
// //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// //     );

// //     return categories
// //       .map((c) => ({
// //         categoryId: c.id,
// //         name: c.name,
// //         stockQty: stockByCategory.get(c.id) ?? 0,
// //       }))
// //       .sort((a, b) => b.stockQty - a.stockQty);
// //   }

// //   // Package -> amount range -> null (manual). Pure lookup, no stock
// //   // touched here - resolveAndReserveStock (below) is what actually
// //   // decrements, and it's the only thing cardService calls at
// //   // creation/reissue time.
// //   private async resolveCategoryId(
// //     tenantId: string,
// //     locationId: string,
// //     opts: { packageId?: string | null; amount?: number | null },
// //   ): Promise<string | null> {
// //     if (opts.packageId) {
// //       const pkg = await Package.findOne({
// //         where: { id: opts.packageId, tenantId },
// //       });
// //       if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
// //     }

// //     if (opts.amount != null) {
// //       // FIXED - this used to scan every category in the TENANT for an
// //       // amount-range match, which could resolve to a category
// //       // belonging to a different branch than the one actually
// //       // issuing the card. Since stock is only ever reserved at the
// //       // issuing location, that wrong-branch category would just fail
// //       // tryReserve (and its fallbacks, likely also from the wrong
// //       // branch) and throw CardStockExhaustedError even when this
// //       // branch had a perfectly good matching category with stock.
// //       // Scoped to locationId now, same as everything else here.
// //       const categories = await CardCategory.findAll({
// //         where: {
// //           tenantId,
// //           locationId,
// //           isActive: true,
// //           rechargeMin: { [Op.not]: null },
// //           rechargeMax: { [Op.not]: null },
// //         },
// //       });
// //       const match = categories.find(
// //         (c) =>
// //           opts.amount! >= Number(c.rechargeMin) &&
// //           opts.amount! <= Number(c.rechargeMax),
// //       );
// //       if (match) return match.id;
// //     }

// //     return null;
// //   }

// //   // The one method card.service.ts actually calls, from
// //   // registerCustomerWithCard / reissueCard, inside their own
// //   // transaction. Does resolution (unless a category is already
// //   // explicitly given, e.g. a manual pick or an override) AND the
// //   // stock reservation atomically:
// //   //
// //   //   1. explicitCategoryId given (manual pick / override) -> use it
// //   //      directly, skip resolution.
// //   //   2. else resolve via Package -> Range. No match -> throw
// //   //      BadRequestError (caller must ask the cashier to pick
// //   //      manually - this is the "gap in config" safety net).
// //   //   3. Try to reserve 1 unit of that category's stock. If it's 0,
// //   //      walk its configured fallbackPriority in order, reserving the
// //   //      first one with stock > 0.
// //   //   4. If every candidate is at 0, throw CardStockExhaustedError
// //   //      with whatever categories at this location DO have stock
// //   //      left (possibly none), so the caller can offer a manual pick
// //   //      or a hard "totally out of stock" message.
// //   //
// //   // Returns { categoryId, substituted, requestedCategoryId }, letting
// //   // the caller show the "Bronze issued instead of Gold" banner.
// //   async resolveAndReserveStock(
// //     tenantId: string,
// //     locationId: string,
// //     transaction: Transaction,
// //     opts: {
// //       explicitCategoryId?: string | null;
// //       packageId?: string | null;
// //       amount?: number | null;
// //     },
// //   ): Promise<{
// //     categoryId: string;
// //     substituted: boolean;
// //     requestedCategoryId: string;
// //   }> {
// //     const requestedCategoryId =
// //       opts.explicitCategoryId ??
// //       (await this.resolveCategoryId(tenantId, locationId, opts));

// //     if (!requestedCategoryId) {
// //       throw new BadRequestError(
// //         "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
// //       );
// //     }

// //     const tryReserve = async (categoryId: string): Promise<boolean> => {
// //       const row = await CardCategoryStock.findOne({
// //         where: { tenantId, locationId, categoryId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!row || row.stockQty <= 0) return false;
// //       await row.update({ stockQty: row.stockQty - 1 }, { transaction });
// //       return true;
// //     };

// //     if (await tryReserve(requestedCategoryId)) {
// //       return {
// //         categoryId: requestedCategoryId,
// //         substituted: false,
// //         requestedCategoryId,
// //       };
// //     }

// //     const requestedCategory = await CardCategory.findOne({
// //       where: { id: requestedCategoryId, tenantId },
// //       transaction,
// //     });
// //     const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

// //     for (const fallbackId of fallbackChain) {
// //       if (await tryReserve(fallbackId)) {
// //         return {
// //           categoryId: fallbackId,
// //           substituted: true,
// //           requestedCategoryId,
// //         };
// //       }
// //     }

// //     // Every configured option is out - surface what (if anything) IS
// //     // still available at this location, outside transaction context
// //     // (read-only, just for the error payload).
// //     const available = (
// //       await this.listAvailableForLocation(tenantId, locationId)
// //     ).filter((c) => c.stockQty > 0);
// //     throw new CardStockExhaustedError(
// //       available.map((a) => ({
// //         categoryId: a.categoryId,
// //         name: a.name,
// //         stockQty: a.stockQty,
// //       })),
// //     );
// //   }

// //   // The symmetric opposite of resolveAndReserveStock - a card
// //   // returning to the pool (resetCard) or a category stock correction
// //   // bumps the SAME category's row back up by however much. Always the
// //   // card's own fixed categoryId, never recalculated from any amount -
// //   // see card.ts's comment on why category never changes after
// //   // creation.
// //   async releaseStockWithinTransaction(
// //     tenantId: string,
// //     locationId: string,
// //     categoryId: string | null,
// //     transaction: Transaction,
// //   ) {
// //     if (!categoryId) return; // pre-migration card with no category - nothing to credit back
// //     const row = await CardCategoryStock.findOne({
// //       where: { tenantId, locationId, categoryId },
// //       transaction,
// //       lock: Transaction.LOCK.UPDATE,
// //     });
// //     if (!row) return; // category/location combination not configured - nothing to credit
// //     await row.update({ stockQty: row.stockQty + 1 }, { transaction });
// //   }
// // }

// // export default new CardCategoryService();

// // src/services/cardCategory.service.ts
// //
// // Card Categories - a dynamic, per-tenant list of card types
// // (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// // REAL physical stock (card_category_stock), independent of the old
// // inventory_items.is_card_stock single generic pool (which card
// // creation/reissue no longer reads as of this phase).
// //
// // Deliberately never stores an "issued count" per category - that is
// // always derived live from cards.categoryId + cards.status, so it
// // can't drift the way a duplicated counter can (see cardService's
// // resetCard/reissueCard fixes, same phase).
// //
// // Category resolution priority (used by cardService at card-creation
// // time, not exposed as its own endpoint): Package.defaultCategoryId
// // -> amount-range match -> manual. See resolveCategoryId() below.
// import { Op, Transaction } from "sequelize";
// import CardCategory from "../db/models/cardCategory";
// import CardCategoryStock from "../db/models/cardCategoryStock";
// import Card from "../db/models/card";
// import Package from "../db/models/package";
// import Location from "../db/models/location";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CreateCardCategoryDTO,
//   UpdateCardCategoryDTO,
//   SetCategoryStockDTO,
//   AdjustCategoryStockDTO,
// } from "../dto/cardCategory.dto";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // Thrown when a card-creation flow needs a category assigned but
// // every candidate (the requested category, every configured fallback,
// // and everything else) is out of physical stock. Carries the
// // still-available options (there may be none) so the caller can show
// // a manual picker instead of a flat failure.
// export class CardStockExhaustedError extends ConflictError {
//   constructor(
//     public available: { categoryId: string; name: string; stockQty: number }[],
//   ) {
//     super(
//       available.length === 0
//         ? "No card stock available in any category at this branch - restock before issuing a new card."
//         : "The requested card category is out of stock, and its configured fallback(s) are too.",
//     );
//   }
// }

// class CardCategoryService {
//   // Delete stays superadmin-only - it's permanent, and the safe
//   // alternative (isActive:false via updateCategory, which a
//   // location_admin CAN do) already exists for a manager who just
//   // wants a category hidden.
//   private assertSuperAdmin(creator: CreatorContext) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a superadmin can delete card categories");
//     }
//   }

//   // NEW - create/update is no longer superadmin-only. A location_admin
//   // can now manage categories at their OWN branch (safe to open up
//   // once categories became per-location instead of tenant-wide - a
//   // manager's change can no longer affect any other branch). Still
//   // forbidden anywhere else: a location_admin can't touch a category
//   // belonging to a branch not in their own locationIds.
//   private assertCanManageCategory(creator: CreatorContext, locationId: string) {
//     if (creator.role === "tenant_super_admin") return;
//     if (
//       creator.role === "location_admin" &&
//       creator.locationIds.includes(locationId)
//     ) {
//       return;
//     }
//     throw new ForbiddenError(
//       "Only a superadmin, or this branch's manager, can manage its card categories",
//     );
//   }

//   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError("You can only manage stock at your own branch");
//     }
//   }

//   // Live-derived counts (never stored) - how many cards of this
//   // category are currently with a customer ("active"/"blocked"/
//   // "expired") vs permanently gone ("lost"). "unassigned" cards of
//   // this category are physically back in hand but not yet counted as
//   // stock again until resetCard's fix runs (card.service.ts).
//   private async getIssuedAndLostCounts(
//     tenantId: string,
//     categoryId: string,
//   ): Promise<{ issued: number; lost: number }> {
//     const [issued, lost] = await Promise.all([
//       Card.count({
//         where: {
//           tenantId,
//           categoryId,
//           status: { [Op.in]: ["active", "blocked", "expired"] },
//         },
//       }),
//       Card.count({ where: { tenantId, categoryId, status: "lost" } }),
//     ]);
//     return { issued, lost };
//   }

//   // NEW - fallbackPriority can only point at OTHER categories that
//   // belong to the SAME location as the category being saved. Cross-
//   // location fallback made sense back when categories were
//   // tenant-wide; now that each branch has its own independent set, a
//   // fallback id from a different branch would never resolve to a
//   // card_category_stock row at this location anyway (resolveAndReserveStock's
//   // tryReserve would just always fail for it) - better to reject it
//   // up front than let it silently never work.
//   private async assertFallbackSameLocation(
//     tenantId: string,
//     locationId: string,
//     fallbackPriority: string[] | null | undefined,
//     selfId?: string,
//   ) {
//     if (!fallbackPriority || fallbackPriority.length === 0) return;
//     if (selfId && fallbackPriority.includes(selfId)) {
//       throw new BadRequestError("A category can't be its own fallback");
//     }
//     const rows = await CardCategory.findAll({
//       where: { id: fallbackPriority, tenantId, locationId },
//       attributes: ["id"],
//     });
//     if (rows.length !== fallbackPriority.length) {
//       throw new BadRequestError(
//         "Fallback categories must belong to the same branch as this category",
//       );
//     }
//   }

//   // List categories, each enriched with: this location's stock (if
//   // locationId given), and the live issued/lost counts. activeOnly=true
//   // is what the cashier's card-creation dropdown uses; the superadmin's
//   // management screen passes false to see deactivated categories too.
//   // locationId filters to just that branch's own categories - omitting
//   // it (superadmin's "All Branches" view) returns every branch's
//   // categories together, each still tagged with its own locationId so
//   // the UI can tell Jalandhar's "Gold" apart from Amritsar's "Gold".
//   async listCategories(
//     creator: CreatorContext,
//     opts: { activeOnly: boolean; locationId?: string },
//   ) {
//     const where: any = { tenantId: creator.tenantId };
//     if (opts.activeOnly) where.isActive = true;
//     if (opts.locationId) where.locationId = opts.locationId;

//     const categories = await CardCategory.findAll({
//       where,
//       order: [["name", "ASC"]],
//     });

//     // A category's stock now lives at exactly one location - its own
//     // - so the lookup is just (tenantId, categoryId), no separate
//     // locationId cross-reference needed.
//     const stockRows = await CardCategoryStock.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         categoryId: categories.map((c) => c.id),
//       },
//     });
//     const stockByCategory = new Map(
//       stockRows.map((r) => [r.categoryId, r.stockQty]),
//     );

//     const results = [];
//     for (const cat of categories) {
//       const { issued, lost } = await this.getIssuedAndLostCounts(
//         creator.tenantId,
//         cat.id,
//       );
//       results.push({
//         id: cat.id,
//         locationId: cat.locationId,
//         name: cat.name,
//         rechargeMin: cat.rechargeMin,
//         rechargeMax: cat.rechargeMax,
//         fallbackPriority: cat.fallbackPriority ?? [],
//         isActive: cat.isActive,
//         stockQty: stockByCategory.get(cat.id) ?? 0,
//         issued,
//         lost,
//       });
//     }
//     return results;
//   }

//   async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
//     this.assertCanManageCategory(creator, data.locationId);

//     const location = await Location.findOne({
//       where: { id: data.locationId, tenantId: creator.tenantId },
//     });
//     if (!location) throw new NotFoundError("Branch not found");

//     if (
//       data.rechargeMin != null &&
//       data.rechargeMax != null &&
//       data.rechargeMin > data.rechargeMax
//     ) {
//       throw new BadRequestError(
//         "rechargeMin cannot be greater than rechargeMax",
//       );
//     }
//     await this.assertFallbackSameLocation(
//       creator.tenantId,
//       data.locationId,
//       data.fallbackPriority,
//     );

//     const category = await CardCategory.create({
//       tenantId: creator.tenantId,
//       locationId: data.locationId,
//       name: data.name,
//       rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
//       rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
//       fallbackPriority: data.fallbackPriority ?? null,
//       isActive: true,
//     } as any);

//     // A brand new category starts with a single 0-stock row at its
//     // OWN location only - not bulk-created across every branch like
//     // before, since it can never be issued anywhere else.
//     await CardCategoryStock.create({
//       tenantId: creator.tenantId,
//       locationId: data.locationId,
//       categoryId: category.id,
//       stockQty: 0,
//     } as any);

//     return category;
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     categoryId: string,
//   ): Promise<CardCategory> {
//     const category = await CardCategory.findOne({
//       where: { id: categoryId, tenantId: creator.tenantId },
//     });
//     if (!category) throw new NotFoundError("Card category not found");
//     return category;
//   }

//   async updateCategory(
//     creator: CreatorContext,
//     id: string,
//     data: UpdateCardCategoryDTO,
//   ) {
//     const category = await this.findAccessible(creator, id);
//     this.assertCanManageCategory(creator, category.locationId);

//     const newMin =
//       data.rechargeMin !== undefined
//         ? data.rechargeMin
//         : category.rechargeMin != null
//           ? Number(category.rechargeMin)
//           : null;
//     const newMax =
//       data.rechargeMax !== undefined
//         ? data.rechargeMax
//         : category.rechargeMax != null
//           ? Number(category.rechargeMax)
//           : null;
//     if (newMin != null && newMax != null && newMin > newMax) {
//       throw new BadRequestError(
//         "rechargeMin cannot be greater than rechargeMax",
//       );
//     }
//     if (data.fallbackPriority !== undefined) {
//       await this.assertFallbackSameLocation(
//         creator.tenantId,
//         category.locationId,
//         data.fallbackPriority,
//         category.id,
//       );
//     }

//     const updates: any = {};
//     if (data.name !== undefined) updates.name = data.name;
//     if (data.rechargeMin !== undefined)
//       updates.rechargeMin =
//         data.rechargeMin != null ? String(data.rechargeMin) : null;
//     if (data.rechargeMax !== undefined)
//       updates.rechargeMax =
//         data.rechargeMax != null ? String(data.rechargeMax) : null;
//     if (data.fallbackPriority !== undefined)
//       updates.fallbackPriority = data.fallbackPriority;
//     if (data.isActive !== undefined) updates.isActive = data.isActive;

//     await category.update(updates);
//     return category;
//   }

//   // Hard delete, guarded - only when NOTHING in this tenant's history
//   // references this category (no card was ever issued under it, no
//   // package pins it as a default). Otherwise a reporting query on an
//   // old card/package would resolve to a category that no longer
//   // exists. The safe alternative is always isActive:false via
//   // updateCategory, which this error message points to.
//   async deleteCategory(creator: CreatorContext, id: string) {
//     this.assertSuperAdmin(creator);
//     const category = await this.findAccessible(creator, id);

//     const [cardCount, packageCount] = await Promise.all([
//       Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
//       Package.count({
//         where: { tenantId: creator.tenantId, defaultCategoryId: id },
//       }),
//     ]);
//     if (cardCount > 0 || packageCount > 0) {
//       throw new BadRequestError(
//         `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
//           `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
//       );
//     }

//     // FIXED - the actual bug behind a confusing "out of stock" error
//     // showing up long after this category was deleted. A SIBLING
//     // category can still list this one in its own fallbackPriority
//     // (the card/package reference checks above never covered that).
//     // Left alone, resolveAndReserveStock's fallback walk would hit
//     // this now-destroyed category's id, find no CardCategoryStock row
//     // for it (silently treated as "0 stock"), and - if that dead id
//     // was the only configured fallback - report everything as
//     // exhausted even while OTHER, completely unrelated categories at
//     // this branch have plenty of real stock. Stripping the dead
//     // reference here, at delete time, is what actually prevents that.
//     const siblings = await CardCategory.findAll({
//       where: { tenantId: creator.tenantId, locationId: category.locationId },
//     });
//     for (const sibling of siblings) {
//       if (sibling.fallbackPriority?.includes(id)) {
//         await sibling.update({
//           fallbackPriority: sibling.fallbackPriority.filter(
//             (fid) => fid !== id,
//           ),
//         });
//       }
//     }

//     await CardCategoryStock.destroy({
//       where: { tenantId: creator.tenantId, categoryId: id },
//     });
//     await category.destroy();
//   }

//   // NEW - a category now belongs to exactly one location, so its
//   // stock can only ever be set/adjusted AT that same location. Before
//   // the per-location migration, a category was shared across every
//   // branch and findOrCreate would silently create a fresh 0-stock row
//   // for any locationId passed in - now that would be a stray row for
//   // a branch this category was never meant to exist at, so it's
//   // rejected outright instead.
//   private assertStockLocationMatches(
//     category: CardCategory,
//     locationId: string,
//   ) {
//     if (category.locationId !== locationId) {
//       throw new BadRequestError(
//         `"${category.name}" belongs to a different branch - its stock can only be managed there`,
//       );
//     }
//   }

//   async setStock(
//     creator: CreatorContext,
//     categoryId: string,
//     data: SetCategoryStockDTO,
//   ) {
//     this.assertLocationAllowed(creator, data.locationId);
//     const category = await this.findAccessible(creator, categoryId);
//     this.assertStockLocationMatches(category, data.locationId);

//     const [row] = await CardCategoryStock.findOrCreate({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         categoryId,
//       },
//       defaults: { stockQty: 0 } as any,
//     });
//     await row.update({ stockQty: data.stockQty });
//     return row;
//   }

//   async adjustStock(
//     creator: CreatorContext,
//     categoryId: string,
//     data: AdjustCategoryStockDTO,
//   ) {
//     this.assertLocationAllowed(creator, data.locationId);
//     const category = await this.findAccessible(creator, categoryId);
//     this.assertStockLocationMatches(category, data.locationId);

//     const [row] = await CardCategoryStock.findOrCreate({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         categoryId,
//       },
//       defaults: { stockQty: 0 } as any,
//     });
//     const resultingQty = Math.max(0, row.stockQty + data.change);
//     await row.update({ stockQty: resultingQty });
//     return row;
//   }

//   // What the cashier's manual picker shows, and what a shortage
//   // fallback screen shows too - active categories at this location,
//   // stock-sorted (most available first), so a manual pick never
//   // requires hunting for a non-empty option.
//   async listAvailableForLocation(tenantId: string, locationId: string) {
//     // FIXED - used to fetch every category in the tenant, then
//     // cross-reference stock for just this location, which is exactly
//     // how a category created at Jalandhar ended up "available" (with
//     // 0 stock) in Amritsar's dropdown. Now that a category belongs to
//     // one location, filtering by locationId here is both correct AND
//     // simpler.
//     const categories = await CardCategory.findAll({
//       where: { tenantId, locationId, isActive: true },
//     });
//     const stockRows = await CardCategoryStock.findAll({
//       where: { tenantId, locationId },
//     });
//     const stockByCategory = new Map(
//       stockRows.map((r) => [r.categoryId, r.stockQty]),
//     );

//     return categories
//       .map((c) => ({
//         categoryId: c.id,
//         name: c.name,
//         stockQty: stockByCategory.get(c.id) ?? 0,
//       }))
//       .sort((a, b) => b.stockQty - a.stockQty);
//   }

//   // Package -> amount range -> null (manual). Pure lookup, no stock
//   // touched here - resolveAndReserveStock (below) is what actually
//   // decrements, and it's the only thing cardService calls at
//   // creation/reissue time.
//   private async resolveCategoryId(
//     tenantId: string,
//     locationId: string,
//     opts: { packageId?: string | null; amount?: number | null },
//   ): Promise<string | null> {
//     if (opts.packageId) {
//       const pkg = await Package.findOne({
//         where: { id: opts.packageId, tenantId },
//       });
//       if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
//     }

//     if (opts.amount != null) {
//       // FIXED - this used to scan every category in the TENANT for an
//       // amount-range match, which could resolve to a category
//       // belonging to a different branch than the one actually
//       // issuing the card. Since stock is only ever reserved at the
//       // issuing location, that wrong-branch category would just fail
//       // tryReserve (and its fallbacks, likely also from the wrong
//       // branch) and throw CardStockExhaustedError even when this
//       // branch had a perfectly good matching category with stock.
//       // Scoped to locationId now, same as everything else here.
//       const categories = await CardCategory.findAll({
//         where: {
//           tenantId,
//           locationId,
//           isActive: true,
//           rechargeMin: { [Op.not]: null },
//           rechargeMax: { [Op.not]: null },
//         },
//       });
//       const match = categories.find(
//         (c) =>
//           opts.amount! >= Number(c.rechargeMin) &&
//           opts.amount! <= Number(c.rechargeMax),
//       );
//       if (match) return match.id;
//     }

//     return null;
//   }

//   // The one method card.service.ts actually calls, from
//   // registerCustomerWithCard / reissueCard, inside their own
//   // transaction. Does resolution (unless a category is already
//   // explicitly given, e.g. a manual pick or an override) AND the
//   // stock reservation atomically:
//   //
//   //   1. explicitCategoryId given (manual pick / override) -> use it
//   //      directly, skip resolution.
//   //   2. else resolve via Package -> Range. No match -> throw
//   //      BadRequestError (caller must ask the cashier to pick
//   //      manually - this is the "gap in config" safety net).
//   //   3. Try to reserve 1 unit of that category's stock. If it's 0,
//   //      walk its configured fallbackPriority in order, reserving the
//   //      first one with stock > 0.
//   //   4. If every candidate is at 0, throw CardStockExhaustedError
//   //      with whatever categories at this location DO have stock
//   //      left (possibly none), so the caller can offer a manual pick
//   //      or a hard "totally out of stock" message.
//   //
//   // Returns { categoryId, substituted, requestedCategoryId }, letting
//   // the caller show the "Bronze issued instead of Gold" banner.
//   async resolveAndReserveStock(
//     tenantId: string,
//     locationId: string,
//     transaction: Transaction,
//     opts: {
//       explicitCategoryId?: string | null;
//       packageId?: string | null;
//       amount?: number | null;
//     },
//   ): Promise<{
//     categoryId: string;
//     substituted: boolean;
//     requestedCategoryId: string;
//   }> {
//     const requestedCategoryId =
//       opts.explicitCategoryId ??
//       (await this.resolveCategoryId(tenantId, locationId, opts));

//     if (!requestedCategoryId) {
//       throw new BadRequestError(
//         "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
//       );
//     }

//     const tryReserve = async (categoryId: string): Promise<boolean> => {
//       const row = await CardCategoryStock.findOne({
//         where: { tenantId, locationId, categoryId },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!row || row.stockQty <= 0) return false;
//       await row.update({ stockQty: row.stockQty - 1 }, { transaction });
//       return true;
//     };

//     if (await tryReserve(requestedCategoryId)) {
//       return {
//         categoryId: requestedCategoryId,
//         substituted: false,
//         requestedCategoryId,
//       };
//     }

//     const requestedCategory = await CardCategory.findOne({
//       where: { id: requestedCategoryId, tenantId },
//       transaction,
//     });
//     const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

//     for (const fallbackId of fallbackChain) {
//       if (await tryReserve(fallbackId)) {
//         return {
//           categoryId: fallbackId,
//           substituted: true,
//           requestedCategoryId,
//         };
//       }
//     }

//     // Every configured option is out - surface what (if anything) IS
//     // still available at this location, outside transaction context
//     // (read-only, just for the error payload).
//     const available = (
//       await this.listAvailableForLocation(tenantId, locationId)
//     ).filter((c) => c.stockQty > 0);
//     throw new CardStockExhaustedError(
//       available.map((a) => ({
//         categoryId: a.categoryId,
//         name: a.name,
//         stockQty: a.stockQty,
//       })),
//     );
//   }

//   // The symmetric opposite of resolveAndReserveStock - a card
//   // returning to the pool (resetCard) or a category stock correction
//   // bumps the SAME category's row back up by however much. Always the
//   // card's own fixed categoryId, never recalculated from any amount -
//   // see card.ts's comment on why category never changes after
//   // creation.
//   async releaseStockWithinTransaction(
//     tenantId: string,
//     locationId: string,
//     categoryId: string | null,
//     transaction: Transaction,
//   ) {
//     if (!categoryId) return; // pre-migration card with no category - nothing to credit back
//     const row = await CardCategoryStock.findOne({
//       where: { tenantId, locationId, categoryId },
//       transaction,
//       lock: Transaction.LOCK.UPDATE,
//     });
//     if (!row) return; // category/location combination not configured - nothing to credit
//     await row.update({ stockQty: row.stockQty + 1 }, { transaction });
//   }
// }

// export default new CardCategoryService();

// // // src/services/cardCategory.service.ts
// // //
// // // Card Categories - a dynamic, per-tenant list of card types
// // // (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// // // REAL physical stock (card_category_stock), independent of the old
// // // inventory_items.is_card_stock single generic pool (which card
// // // creation/reissue no longer reads as of this phase).
// // //
// // // Deliberately never stores an "issued count" per category - that is
// // // always derived live from cards.categoryId + cards.status, so it
// // // can't drift the way a duplicated counter can (see cardService's
// // // resetCard/reissueCard fixes, same phase).
// // //
// // // Category resolution priority (used by cardService at card-creation
// // // time, not exposed as its own endpoint): Package.defaultCategoryId
// // // -> amount-range match -> manual. See resolveCategoryId() below.
// // import { Op, Transaction } from "sequelize";
// // import CardCategory from "../db/models/cardCategory";
// // import CardCategoryStock from "../db/models/cardCategoryStock";
// // import Card from "../db/models/card";
// // import Package from "../db/models/package";
// // import Location from "../db/models/location";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreateCardCategoryDTO,
// //   UpdateCardCategoryDTO,
// //   SetCategoryStockDTO,
// //   AdjustCategoryStockDTO,
// // } from "../dto/cardCategory.dto";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // Thrown when a card-creation flow needs a category assigned but
// // // every candidate (the requested category, every configured fallback,
// // // and everything else) is out of physical stock. Carries the
// // // still-available options (there may be none) so the caller can show
// // // a manual picker instead of a flat failure.
// // export class CardStockExhaustedError extends ConflictError {
// //   constructor(
// //     public available: { categoryId: string; name: string; stockQty: number }[],
// //   ) {
// //     super(
// //       available.length === 0
// //         ? "No card stock available in any category at this branch - restock before issuing a new card."
// //         : "The requested card category is out of stock, and its configured fallback(s) are too.",
// //     );
// //   }
// // }

// // class CardCategoryService {
// //   private assertTenantAdmin(creator: CreatorContext) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a superadmin can manage card categories");
// //     }
// //   }

// //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError("You can only manage stock at your own branch");
// //     }
// //   }

// //   // Live-derived counts (never stored) - how many cards of this
// //   // category are currently with a customer ("active"/"blocked"/
// //   // "expired") vs permanently gone ("lost"). "unassigned" cards of
// //   // this category are physically back in hand but not yet counted as
// //   // stock again until resetCard's fix runs (card.service.ts).
// //   private async getIssuedAndLostCounts(
// //     tenantId: string,
// //     categoryId: string,
// //   ): Promise<{ issued: number; lost: number }> {
// //     const [issued, lost] = await Promise.all([
// //       Card.count({
// //         where: {
// //           tenantId,
// //           categoryId,
// //           status: { [Op.in]: ["active", "blocked", "expired"] },
// //         },
// //       }),
// //       Card.count({ where: { tenantId, categoryId, status: "lost" } }),
// //     ]);
// //     return { issued, lost };
// //   }

// //   // List every category for this tenant, each enriched with: this
// //   // location's stock (if locationId given), and the live issued/lost
// //   // counts. activeOnly=true is what the cashier's card-creation
// //   // dropdown uses; the superadmin's management screen passes false to
// //   // see deactivated categories too.
// //   async listCategories(
// //     creator: CreatorContext,
// //     opts: { activeOnly: boolean; locationId?: string },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (opts.activeOnly) where.isActive = true;

// //     const categories = await CardCategory.findAll({
// //       where,
// //       order: [["name", "ASC"]],
// //     });

// //     const locationId = opts.locationId;
// //     const stockByCategory = new Map<string, number>();
// //     if (locationId) {
// //       const stockRows = await CardCategoryStock.findAll({
// //         where: { tenantId: creator.tenantId, locationId },
// //       });
// //       for (const row of stockRows)
// //         stockByCategory.set(row.categoryId, row.stockQty);
// //     }

// //     const results = [];
// //     for (const cat of categories) {
// //       const { issued, lost } = await this.getIssuedAndLostCounts(
// //         creator.tenantId,
// //         cat.id,
// //       );
// //       results.push({
// //         id: cat.id,
// //         name: cat.name,
// //         rechargeMin: cat.rechargeMin,
// //         rechargeMax: cat.rechargeMax,
// //         fallbackPriority: cat.fallbackPriority ?? [],
// //         isActive: cat.isActive,
// //         stockQty: locationId ? (stockByCategory.get(cat.id) ?? 0) : null,
// //         issued,
// //         lost,
// //       });
// //     }
// //     return results;
// //   }

// //   async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
// //     this.assertTenantAdmin(creator);

// //     if (
// //       data.rechargeMin != null &&
// //       data.rechargeMax != null &&
// //       data.rechargeMin > data.rechargeMax
// //     ) {
// //       throw new BadRequestError(
// //         "rechargeMin cannot be greater than rechargeMax",
// //       );
// //     }

// //     const category = await CardCategory.create({
// //       tenantId: creator.tenantId,
// //       name: data.name,
// //       rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
// //       rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
// //       fallbackPriority: data.fallbackPriority ?? null,
// //       isActive: true,
// //     } as any);

// //     // Same backfill the migration does for "Standard" - a brand new
// //     // category starts with a 0-stock row at every existing location
// //     // under this tenant, so setStock/adjustStock always have a row to
// //     // act on instead of having to special-case "row doesn't exist yet".
// //     const locations = await Location.findAll({
// //       where: { tenantId: creator.tenantId },
// //       attributes: ["id"],
// //     });
// //     if (locations.length > 0) {
// //       await CardCategoryStock.bulkCreate(
// //         locations.map((l) => ({
// //           tenantId: creator.tenantId,
// //           locationId: l.id,
// //           categoryId: category.id,
// //           stockQty: 0,
// //         })) as any,
// //       );
// //     }

// //     return category;
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     categoryId: string,
// //   ): Promise<CardCategory> {
// //     const category = await CardCategory.findOne({
// //       where: { id: categoryId, tenantId: creator.tenantId },
// //     });
// //     if (!category) throw new NotFoundError("Card category not found");
// //     return category;
// //   }

// //   async updateCategory(
// //     creator: CreatorContext,
// //     id: string,
// //     data: UpdateCardCategoryDTO,
// //   ) {
// //     this.assertTenantAdmin(creator);
// //     const category = await this.findAccessible(creator, id);

// //     const newMin =
// //       data.rechargeMin !== undefined
// //         ? data.rechargeMin
// //         : category.rechargeMin != null
// //           ? Number(category.rechargeMin)
// //           : null;
// //     const newMax =
// //       data.rechargeMax !== undefined
// //         ? data.rechargeMax
// //         : category.rechargeMax != null
// //           ? Number(category.rechargeMax)
// //           : null;
// //     if (newMin != null && newMax != null && newMin > newMax) {
// //       throw new BadRequestError(
// //         "rechargeMin cannot be greater than rechargeMax",
// //       );
// //     }

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.rechargeMin !== undefined)
// //       updates.rechargeMin =
// //         data.rechargeMin != null ? String(data.rechargeMin) : null;
// //     if (data.rechargeMax !== undefined)
// //       updates.rechargeMax =
// //         data.rechargeMax != null ? String(data.rechargeMax) : null;
// //     if (data.fallbackPriority !== undefined)
// //       updates.fallbackPriority = data.fallbackPriority;
// //     if (data.isActive !== undefined) updates.isActive = data.isActive;

// //     await category.update(updates);
// //     return category;
// //   }

// //   // Hard delete, guarded - only when NOTHING in this tenant's history
// //   // references this category (no card was ever issued under it, no
// //   // package pins it as a default). Otherwise a reporting query on an
// //   // old card/package would resolve to a category that no longer
// //   // exists. The safe alternative is always isActive:false via
// //   // updateCategory, which this error message points to.
// //   async deleteCategory(creator: CreatorContext, id: string) {
// //     this.assertTenantAdmin(creator);
// //     const category = await this.findAccessible(creator, id);

// //     const [cardCount, packageCount] = await Promise.all([
// //       Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
// //       Package.count({
// //         where: { tenantId: creator.tenantId, defaultCategoryId: id },
// //       }),
// //     ]);
// //     if (cardCount > 0 || packageCount > 0) {
// //       throw new BadRequestError(
// //         `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
// //           `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
// //       );
// //     }

// //     await CardCategoryStock.destroy({
// //       where: { tenantId: creator.tenantId, categoryId: id },
// //     });
// //     await category.destroy();
// //   }

// //   async setStock(
// //     creator: CreatorContext,
// //     categoryId: string,
// //     data: SetCategoryStockDTO,
// //   ) {
// //     this.assertLocationAllowed(creator, data.locationId);
// //     await this.findAccessible(creator, categoryId);

// //     const [row] = await CardCategoryStock.findOrCreate({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         categoryId,
// //       },
// //       defaults: { stockQty: 0 } as any,
// //     });
// //     await row.update({ stockQty: data.stockQty });
// //     return row;
// //   }

// //   async adjustStock(
// //     creator: CreatorContext,
// //     categoryId: string,
// //     data: AdjustCategoryStockDTO,
// //   ) {
// //     this.assertLocationAllowed(creator, data.locationId);
// //     await this.findAccessible(creator, categoryId);

// //     const [row] = await CardCategoryStock.findOrCreate({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         categoryId,
// //       },
// //       defaults: { stockQty: 0 } as any,
// //     });
// //     const resultingQty = Math.max(0, row.stockQty + data.change);
// //     await row.update({ stockQty: resultingQty });
// //     return row;
// //   }

// //   // What the cashier's manual picker shows, and what a shortage
// //   // fallback screen shows too - active categories at this location,
// //   // stock-sorted (most available first), so a manual pick never
// //   // requires hunting for a non-empty option.
// //   async listAvailableForLocation(tenantId: string, locationId: string) {
// //     const categories = await CardCategory.findAll({
// //       where: { tenantId, isActive: true },
// //     });
// //     const stockRows = await CardCategoryStock.findAll({
// //       where: { tenantId, locationId },
// //     });
// //     const stockByCategory = new Map(
// //       stockRows.map((r) => [r.categoryId, r.stockQty]),
// //     );

// //     return categories
// //       .map((c) => ({
// //         categoryId: c.id,
// //         name: c.name,
// //         stockQty: stockByCategory.get(c.id) ?? 0,
// //       }))
// //       .sort((a, b) => b.stockQty - a.stockQty);
// //   }

// //   // Package -> amount range -> null (manual). Pure lookup, no stock
// //   // touched here - resolveAndReserveStock (below) is what actually
// //   // decrements, and it's the only thing cardService calls at
// //   // creation/reissue time.
// //   private async resolveCategoryId(
// //     tenantId: string,
// //     opts: { packageId?: string | null; amount?: number | null },
// //   ): Promise<string | null> {
// //     if (opts.packageId) {
// //       const pkg = await Package.findOne({
// //         where: { id: opts.packageId, tenantId },
// //       });
// //       if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
// //     }

// //     if (opts.amount != null) {
// //       const categories = await CardCategory.findAll({
// //         where: {
// //           tenantId,
// //           isActive: true,
// //           rechargeMin: { [Op.not]: null },
// //           rechargeMax: { [Op.not]: null },
// //         },
// //       });
// //       const match = categories.find(
// //         (c) =>
// //           opts.amount! >= Number(c.rechargeMin) &&
// //           opts.amount! <= Number(c.rechargeMax),
// //       );
// //       if (match) return match.id;
// //     }

// //     return null;
// //   }

// //   // The one method card.service.ts actually calls, from
// //   // registerCustomerWithCard / reissueCard, inside their own
// //   // transaction. Does resolution (unless a category is already
// //   // explicitly given, e.g. a manual pick or an override) AND the
// //   // stock reservation atomically:
// //   //
// //   //   1. explicitCategoryId given (manual pick / override) -> use it
// //   //      directly, skip resolution.
// //   //   2. else resolve via Package -> Range. No match -> throw
// //   //      BadRequestError (caller must ask the cashier to pick
// //   //      manually - this is the "gap in config" safety net).
// //   //   3. Try to reserve 1 unit of that category's stock. If it's 0,
// //   //      walk its configured fallbackPriority in order, reserving the
// //   //      first one with stock > 0.
// //   //   4. If every candidate is at 0, throw CardStockExhaustedError
// //   //      with whatever categories at this location DO have stock
// //   //      left (possibly none), so the caller can offer a manual pick
// //   //      or a hard "totally out of stock" message.
// //   //
// //   // Returns { categoryId, substituted, requestedCategoryId }, letting
// //   // the caller show the "Bronze issued instead of Gold" banner.
// //   async resolveAndReserveStock(
// //     tenantId: string,
// //     locationId: string,
// //     transaction: Transaction,
// //     opts: {
// //       explicitCategoryId?: string | null;
// //       packageId?: string | null;
// //       amount?: number | null;
// //     },
// //   ): Promise<{
// //     categoryId: string;
// //     substituted: boolean;
// //     requestedCategoryId: string;
// //   }> {
// //     const requestedCategoryId =
// //       opts.explicitCategoryId ?? (await this.resolveCategoryId(tenantId, opts));

// //     if (!requestedCategoryId) {
// //       throw new BadRequestError(
// //         "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
// //       );
// //     }

// //     const tryReserve = async (categoryId: string): Promise<boolean> => {
// //       const row = await CardCategoryStock.findOne({
// //         where: { tenantId, locationId, categoryId },
// //         transaction,
// //         lock: Transaction.LOCK.UPDATE,
// //       });
// //       if (!row || row.stockQty <= 0) return false;
// //       await row.update({ stockQty: row.stockQty - 1 }, { transaction });
// //       return true;
// //     };

// //     if (await tryReserve(requestedCategoryId)) {
// //       return {
// //         categoryId: requestedCategoryId,
// //         substituted: false,
// //         requestedCategoryId,
// //       };
// //     }

// //     const requestedCategory = await CardCategory.findOne({
// //       where: { id: requestedCategoryId, tenantId },
// //       transaction,
// //     });
// //     const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

// //     for (const fallbackId of fallbackChain) {
// //       if (await tryReserve(fallbackId)) {
// //         return {
// //           categoryId: fallbackId,
// //           substituted: true,
// //           requestedCategoryId,
// //         };
// //       }
// //     }

// //     // Every configured option is out - surface what (if anything) IS
// //     // still available at this location, outside transaction context
// //     // (read-only, just for the error payload).
// //     const available = (
// //       await this.listAvailableForLocation(tenantId, locationId)
// //     ).filter((c) => c.stockQty > 0);
// //     throw new CardStockExhaustedError(
// //       available.map((a) => ({
// //         categoryId: a.categoryId,
// //         name: a.name,
// //         stockQty: a.stockQty,
// //       })),
// //     );
// //   }

// //   // The symmetric opposite of resolveAndReserveStock - a card
// //   // returning to the pool (resetCard) or a category stock correction
// //   // bumps the SAME category's row back up by however much. Always the
// //   // card's own fixed categoryId, never recalculated from any amount -
// //   // see card.ts's comment on why category never changes after
// //   // creation.
// //   async releaseStockWithinTransaction(
// //     tenantId: string,
// //     locationId: string,
// //     categoryId: string | null,
// //     transaction: Transaction,
// //   ) {
// //     if (!categoryId) return; // pre-migration card with no category - nothing to credit back
// //     const row = await CardCategoryStock.findOne({
// //       where: { tenantId, locationId, categoryId },
// //       transaction,
// //       lock: Transaction.LOCK.UPDATE,
// //     });
// //     if (!row) return; // category/location combination not configured - nothing to credit
// //     await row.update({ stockQty: row.stockQty + 1 }, { transaction });
// //   }
// // }

// // export default new CardCategoryService();

// // src/services/cardCategory.service.ts
// //
// // Card Categories - a dynamic, per-tenant list of card types
// // (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// // REAL physical stock (card_category_stock), independent of the old
// // inventory_items.is_card_stock single generic pool (which card
// // creation/reissue no longer reads as of this phase).
// //
// // Deliberately never stores an "issued count" per category - that is
// // always derived live from cards.categoryId + cards.status, so it
// // can't drift the way a duplicated counter can (see cardService's
// // resetCard/reissueCard fixes, same phase).
// //
// // Category resolution priority (used by cardService at card-creation
// // time, not exposed as its own endpoint): Package.defaultCategoryId
// // -> amount-range match -> manual. See resolveCategoryId() below.
// import { Op, Transaction } from "sequelize";
// import CardCategory from "../db/models/cardCategory";
// import CardCategoryStock from "../db/models/cardCategoryStock";
// import Card from "../db/models/card";
// import Package from "../db/models/package";
// import Location from "../db/models/location";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CreateCardCategoryDTO,
//   UpdateCardCategoryDTO,
//   SetCategoryStockDTO,
//   AdjustCategoryStockDTO,
// } from "../dto/cardCategory.dto";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // Thrown when a card-creation flow needs a category assigned but
// // every candidate (the requested category, every configured fallback,
// // and everything else) is out of physical stock. Carries the
// // still-available options (there may be none) so the caller can show
// // a manual picker instead of a flat failure.
// export class CardStockExhaustedError extends ConflictError {
//   constructor(
//     public available: { categoryId: string; name: string; stockQty: number }[],
//   ) {
//     super(
//       available.length === 0
//         ? "No card stock available in any category at this branch - restock before issuing a new card."
//         : "The requested card category is out of stock, and its configured fallback(s) are too.",
//     );
//   }
// }

// class CardCategoryService {
//   private assertTenantAdmin(creator: CreatorContext) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a superadmin can manage card categories");
//     }
//   }

//   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError("You can only manage stock at your own branch");
//     }
//   }

//   // Live-derived counts (never stored) - how many cards of this
//   // category are currently with a customer ("active"/"blocked"/
//   // "expired") vs permanently gone ("lost"). "unassigned" cards of
//   // this category are physically back in hand but not yet counted as
//   // stock again until resetCard's fix runs (card.service.ts).
//   private async getIssuedAndLostCounts(
//     tenantId: string,
//     categoryId: string,
//   ): Promise<{ issued: number; lost: number }> {
//     const [issued, lost] = await Promise.all([
//       Card.count({
//         where: {
//           tenantId,
//           categoryId,
//           status: { [Op.in]: ["active", "blocked", "expired"] },
//         },
//       }),
//       Card.count({ where: { tenantId, categoryId, status: "lost" } }),
//     ]);
//     return { issued, lost };
//   }

//   // NEW - fallbackPriority can only point at OTHER categories that
//   // belong to the SAME location as the category being saved. Cross-
//   // location fallback made sense back when categories were
//   // tenant-wide; now that each branch has its own independent set, a
//   // fallback id from a different branch would never resolve to a
//   // card_category_stock row at this location anyway (resolveAndReserveStock's
//   // tryReserve would just always fail for it) - better to reject it
//   // up front than let it silently never work.
//   private async assertFallbackSameLocation(
//     tenantId: string,
//     locationId: string,
//     fallbackPriority: string[] | null | undefined,
//     selfId?: string,
//   ) {
//     if (!fallbackPriority || fallbackPriority.length === 0) return;
//     if (selfId && fallbackPriority.includes(selfId)) {
//       throw new BadRequestError("A category can't be its own fallback");
//     }
//     const rows = await CardCategory.findAll({
//       where: { id: fallbackPriority, tenantId, locationId },
//       attributes: ["id"],
//     });
//     if (rows.length !== fallbackPriority.length) {
//       throw new BadRequestError(
//         "Fallback categories must belong to the same branch as this category",
//       );
//     }
//   }

//   // List categories, each enriched with: this location's stock (if
//   // locationId given), and the live issued/lost counts. activeOnly=true
//   // is what the cashier's card-creation dropdown uses; the superadmin's
//   // management screen passes false to see deactivated categories too.
//   // locationId filters to just that branch's own categories - omitting
//   // it (superadmin's "All Branches" view) returns every branch's
//   // categories together, each still tagged with its own locationId so
//   // the UI can tell Jalandhar's "Gold" apart from Amritsar's "Gold".
//   async listCategories(
//     creator: CreatorContext,
//     opts: { activeOnly: boolean; locationId?: string },
//   ) {
//     const where: any = { tenantId: creator.tenantId };
//     if (opts.activeOnly) where.isActive = true;
//     if (opts.locationId) where.locationId = opts.locationId;

//     const categories = await CardCategory.findAll({
//       where,
//       order: [["name", "ASC"]],
//     });

//     // A category's stock now lives at exactly one location - its own
//     // - so the lookup is just (tenantId, categoryId), no separate
//     // locationId cross-reference needed.
//     const stockRows = await CardCategoryStock.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         categoryId: categories.map((c) => c.id),
//       },
//     });
//     const stockByCategory = new Map(
//       stockRows.map((r) => [r.categoryId, r.stockQty]),
//     );

//     const results = [];
//     for (const cat of categories) {
//       const { issued, lost } = await this.getIssuedAndLostCounts(
//         creator.tenantId,
//         cat.id,
//       );
//       results.push({
//         id: cat.id,
//         locationId: cat.locationId,
//         name: cat.name,
//         rechargeMin: cat.rechargeMin,
//         rechargeMax: cat.rechargeMax,
//         fallbackPriority: cat.fallbackPriority ?? [],
//         isActive: cat.isActive,
//         stockQty: stockByCategory.get(cat.id) ?? 0,
//         issued,
//         lost,
//       });
//     }
//     return results;
//   }

//   async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
//     this.assertTenantAdmin(creator);

//     const location = await Location.findOne({
//       where: { id: data.locationId, tenantId: creator.tenantId },
//     });
//     if (!location) throw new NotFoundError("Branch not found");

//     if (
//       data.rechargeMin != null &&
//       data.rechargeMax != null &&
//       data.rechargeMin > data.rechargeMax
//     ) {
//       throw new BadRequestError(
//         "rechargeMin cannot be greater than rechargeMax",
//       );
//     }
//     await this.assertFallbackSameLocation(
//       creator.tenantId,
//       data.locationId,
//       data.fallbackPriority,
//     );

//     const category = await CardCategory.create({
//       tenantId: creator.tenantId,
//       locationId: data.locationId,
//       name: data.name,
//       rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
//       rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
//       fallbackPriority: data.fallbackPriority ?? null,
//       isActive: true,
//     } as any);

//     // A brand new category starts with a single 0-stock row at its
//     // OWN location only - not bulk-created across every branch like
//     // before, since it can never be issued anywhere else.
//     await CardCategoryStock.create({
//       tenantId: creator.tenantId,
//       locationId: data.locationId,
//       categoryId: category.id,
//       stockQty: 0,
//     } as any);

//     return category;
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     categoryId: string,
//   ): Promise<CardCategory> {
//     const category = await CardCategory.findOne({
//       where: { id: categoryId, tenantId: creator.tenantId },
//     });
//     if (!category) throw new NotFoundError("Card category not found");
//     return category;
//   }

//   async updateCategory(
//     creator: CreatorContext,
//     id: string,
//     data: UpdateCardCategoryDTO,
//   ) {
//     this.assertTenantAdmin(creator);
//     const category = await this.findAccessible(creator, id);

//     const newMin =
//       data.rechargeMin !== undefined
//         ? data.rechargeMin
//         : category.rechargeMin != null
//           ? Number(category.rechargeMin)
//           : null;
//     const newMax =
//       data.rechargeMax !== undefined
//         ? data.rechargeMax
//         : category.rechargeMax != null
//           ? Number(category.rechargeMax)
//           : null;
//     if (newMin != null && newMax != null && newMin > newMax) {
//       throw new BadRequestError(
//         "rechargeMin cannot be greater than rechargeMax",
//       );
//     }
//     if (data.fallbackPriority !== undefined) {
//       await this.assertFallbackSameLocation(
//         creator.tenantId,
//         category.locationId,
//         data.fallbackPriority,
//         category.id,
//       );
//     }

//     const updates: any = {};
//     if (data.name !== undefined) updates.name = data.name;
//     if (data.rechargeMin !== undefined)
//       updates.rechargeMin =
//         data.rechargeMin != null ? String(data.rechargeMin) : null;
//     if (data.rechargeMax !== undefined)
//       updates.rechargeMax =
//         data.rechargeMax != null ? String(data.rechargeMax) : null;
//     if (data.fallbackPriority !== undefined)
//       updates.fallbackPriority = data.fallbackPriority;
//     if (data.isActive !== undefined) updates.isActive = data.isActive;

//     await category.update(updates);
//     return category;
//   }

//   // Hard delete, guarded - only when NOTHING in this tenant's history
//   // references this category (no card was ever issued under it, no
//   // package pins it as a default). Otherwise a reporting query on an
//   // old card/package would resolve to a category that no longer
//   // exists. The safe alternative is always isActive:false via
//   // updateCategory, which this error message points to.
//   async deleteCategory(creator: CreatorContext, id: string) {
//     this.assertTenantAdmin(creator);
//     const category = await this.findAccessible(creator, id);

//     const [cardCount, packageCount] = await Promise.all([
//       Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
//       Package.count({
//         where: { tenantId: creator.tenantId, defaultCategoryId: id },
//       }),
//     ]);
//     if (cardCount > 0 || packageCount > 0) {
//       throw new BadRequestError(
//         `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
//           `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
//       );
//     }

//     await CardCategoryStock.destroy({
//       where: { tenantId: creator.tenantId, categoryId: id },
//     });
//     await category.destroy();
//   }

//   // NEW - a category now belongs to exactly one location, so its
//   // stock can only ever be set/adjusted AT that same location. Before
//   // the per-location migration, a category was shared across every
//   // branch and findOrCreate would silently create a fresh 0-stock row
//   // for any locationId passed in - now that would be a stray row for
//   // a branch this category was never meant to exist at, so it's
//   // rejected outright instead.
//   private assertStockLocationMatches(
//     category: CardCategory,
//     locationId: string,
//   ) {
//     if (category.locationId !== locationId) {
//       throw new BadRequestError(
//         `"${category.name}" belongs to a different branch - its stock can only be managed there`,
//       );
//     }
//   }

//   async setStock(
//     creator: CreatorContext,
//     categoryId: string,
//     data: SetCategoryStockDTO,
//   ) {
//     this.assertLocationAllowed(creator, data.locationId);
//     const category = await this.findAccessible(creator, categoryId);
//     this.assertStockLocationMatches(category, data.locationId);

//     const [row] = await CardCategoryStock.findOrCreate({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         categoryId,
//       },
//       defaults: { stockQty: 0 } as any,
//     });
//     await row.update({ stockQty: data.stockQty });
//     return row;
//   }

//   async adjustStock(
//     creator: CreatorContext,
//     categoryId: string,
//     data: AdjustCategoryStockDTO,
//   ) {
//     this.assertLocationAllowed(creator, data.locationId);
//     const category = await this.findAccessible(creator, categoryId);
//     this.assertStockLocationMatches(category, data.locationId);

//     const [row] = await CardCategoryStock.findOrCreate({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         categoryId,
//       },
//       defaults: { stockQty: 0 } as any,
//     });
//     const resultingQty = Math.max(0, row.stockQty + data.change);
//     await row.update({ stockQty: resultingQty });
//     return row;
//   }

//   // What the cashier's manual picker shows, and what a shortage
//   // fallback screen shows too - active categories at this location,
//   // stock-sorted (most available first), so a manual pick never
//   // requires hunting for a non-empty option.
//   async listAvailableForLocation(tenantId: string, locationId: string) {
//     // FIXED - used to fetch every category in the tenant, then
//     // cross-reference stock for just this location, which is exactly
//     // how a category created at Jalandhar ended up "available" (with
//     // 0 stock) in Amritsar's dropdown. Now that a category belongs to
//     // one location, filtering by locationId here is both correct AND
//     // simpler.
//     const categories = await CardCategory.findAll({
//       where: { tenantId, locationId, isActive: true },
//     });
//     const stockRows = await CardCategoryStock.findAll({
//       where: { tenantId, locationId },
//     });
//     const stockByCategory = new Map(
//       stockRows.map((r) => [r.categoryId, r.stockQty]),
//     );

//     return categories
//       .map((c) => ({
//         categoryId: c.id,
//         name: c.name,
//         stockQty: stockByCategory.get(c.id) ?? 0,
//       }))
//       .sort((a, b) => b.stockQty - a.stockQty);
//   }

//   // Package -> amount range -> null (manual). Pure lookup, no stock
//   // touched here - resolveAndReserveStock (below) is what actually
//   // decrements, and it's the only thing cardService calls at
//   // creation/reissue time.
//   private async resolveCategoryId(
//     tenantId: string,
//     locationId: string,
//     opts: { packageId?: string | null; amount?: number | null },
//   ): Promise<string | null> {
//     if (opts.packageId) {
//       const pkg = await Package.findOne({
//         where: { id: opts.packageId, tenantId },
//       });
//       if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
//     }

//     if (opts.amount != null) {
//       // FIXED - this used to scan every category in the TENANT for an
//       // amount-range match, which could resolve to a category
//       // belonging to a different branch than the one actually
//       // issuing the card. Since stock is only ever reserved at the
//       // issuing location, that wrong-branch category would just fail
//       // tryReserve (and its fallbacks, likely also from the wrong
//       // branch) and throw CardStockExhaustedError even when this
//       // branch had a perfectly good matching category with stock.
//       // Scoped to locationId now, same as everything else here.
//       const categories = await CardCategory.findAll({
//         where: {
//           tenantId,
//           locationId,
//           isActive: true,
//           rechargeMin: { [Op.not]: null },
//           rechargeMax: { [Op.not]: null },
//         },
//       });
//       const match = categories.find(
//         (c) =>
//           opts.amount! >= Number(c.rechargeMin) &&
//           opts.amount! <= Number(c.rechargeMax),
//       );
//       if (match) return match.id;
//     }

//     return null;
//   }

//   // The one method card.service.ts actually calls, from
//   // registerCustomerWithCard / reissueCard, inside their own
//   // transaction. Does resolution (unless a category is already
//   // explicitly given, e.g. a manual pick or an override) AND the
//   // stock reservation atomically:
//   //
//   //   1. explicitCategoryId given (manual pick / override) -> use it
//   //      directly, skip resolution.
//   //   2. else resolve via Package -> Range. No match -> throw
//   //      BadRequestError (caller must ask the cashier to pick
//   //      manually - this is the "gap in config" safety net).
//   //   3. Try to reserve 1 unit of that category's stock. If it's 0,
//   //      walk its configured fallbackPriority in order, reserving the
//   //      first one with stock > 0.
//   //   4. If every candidate is at 0, throw CardStockExhaustedError
//   //      with whatever categories at this location DO have stock
//   //      left (possibly none), so the caller can offer a manual pick
//   //      or a hard "totally out of stock" message.
//   //
//   // Returns { categoryId, substituted, requestedCategoryId }, letting
//   // the caller show the "Bronze issued instead of Gold" banner.
//   async resolveAndReserveStock(
//     tenantId: string,
//     locationId: string,
//     transaction: Transaction,
//     opts: {
//       explicitCategoryId?: string | null;
//       packageId?: string | null;
//       amount?: number | null;
//     },
//   ): Promise<{
//     categoryId: string;
//     substituted: boolean;
//     requestedCategoryId: string;
//   }> {
//     const requestedCategoryId =
//       opts.explicitCategoryId ??
//       (await this.resolveCategoryId(tenantId, locationId, opts));

//     if (!requestedCategoryId) {
//       throw new BadRequestError(
//         "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
//       );
//     }

//     const tryReserve = async (categoryId: string): Promise<boolean> => {
//       const row = await CardCategoryStock.findOne({
//         where: { tenantId, locationId, categoryId },
//         transaction,
//         lock: Transaction.LOCK.UPDATE,
//       });
//       if (!row || row.stockQty <= 0) return false;
//       await row.update({ stockQty: row.stockQty - 1 }, { transaction });
//       return true;
//     };

//     if (await tryReserve(requestedCategoryId)) {
//       return {
//         categoryId: requestedCategoryId,
//         substituted: false,
//         requestedCategoryId,
//       };
//     }

//     const requestedCategory = await CardCategory.findOne({
//       where: { id: requestedCategoryId, tenantId },
//       transaction,
//     });
//     const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

//     for (const fallbackId of fallbackChain) {
//       if (await tryReserve(fallbackId)) {
//         return {
//           categoryId: fallbackId,
//           substituted: true,
//           requestedCategoryId,
//         };
//       }
//     }

//     // Every configured option is out - surface what (if anything) IS
//     // still available at this location, outside transaction context
//     // (read-only, just for the error payload).
//     const available = (
//       await this.listAvailableForLocation(tenantId, locationId)
//     ).filter((c) => c.stockQty > 0);
//     throw new CardStockExhaustedError(
//       available.map((a) => ({
//         categoryId: a.categoryId,
//         name: a.name,
//         stockQty: a.stockQty,
//       })),
//     );
//   }

//   // The symmetric opposite of resolveAndReserveStock - a card
//   // returning to the pool (resetCard) or a category stock correction
//   // bumps the SAME category's row back up by however much. Always the
//   // card's own fixed categoryId, never recalculated from any amount -
//   // see card.ts's comment on why category never changes after
//   // creation.
//   async releaseStockWithinTransaction(
//     tenantId: string,
//     locationId: string,
//     categoryId: string | null,
//     transaction: Transaction,
//   ) {
//     if (!categoryId) return; // pre-migration card with no category - nothing to credit back
//     const row = await CardCategoryStock.findOne({
//       where: { tenantId, locationId, categoryId },
//       transaction,
//       lock: Transaction.LOCK.UPDATE,
//     });
//     if (!row) return; // category/location combination not configured - nothing to credit
//     await row.update({ stockQty: row.stockQty + 1 }, { transaction });
//   }
// }

// export default new CardCategoryService();

// src/services/cardCategory.service.ts
//
// Card Categories - a dynamic, per-tenant list of card types
// (Bronze/Silver/Gold/VIP, or just one "Standard"), each with its own
// REAL physical stock (card_category_stock), independent of the old
// inventory_items.is_card_stock single generic pool (which card
// creation/reissue no longer reads as of this phase).
//
// Deliberately never stores an "issued count" per category - that is
// always derived live from cards.categoryId + cards.status, so it
// can't drift the way a duplicated counter can (see cardService's
// resetCard/reissueCard fixes, same phase).
//
// Category resolution priority (used by cardService at card-creation
// time, not exposed as its own endpoint): Package.defaultCategoryId
// -> amount-range match -> manual. See resolveCategoryId() below.
import { Op, Transaction, fn, col, where as sequelizeWhere } from "sequelize";
import CardCategory from "../db/models/cardCategory";
import CardCategoryStock from "../db/models/cardCategoryStock";
import Card from "../db/models/card";
import Package from "../db/models/package";
import Location from "../db/models/location";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  CreateCardCategoryDTO,
  UpdateCardCategoryDTO,
  SetCategoryStockDTO,
  AdjustCategoryStockDTO,
} from "../dto/cardCategory.dto";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

// Thrown when a card-creation flow needs a category assigned but
// every candidate (the requested category, every configured fallback,
// and everything else) is out of physical stock. Carries the
// still-available options (there may be none) so the caller can show
// a manual picker instead of a flat failure.
export class CardStockExhaustedError extends ConflictError {
  constructor(
    public available: { categoryId: string; name: string; stockQty: number }[],
  ) {
    super(
      available.length === 0
        ? "No card stock available in any category at this branch - restock before issuing a new card."
        : "The requested card category is out of stock, and its configured fallback(s) are too.",
    );
  }
}

class CardCategoryService {
  // Delete stays superadmin-only - it's permanent, and the safe
  // alternative (isActive:false via updateCategory, which a
  // location_admin CAN do) already exists for a manager who just
  // wants a category hidden.
  private assertSuperAdmin(creator: CreatorContext) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a superadmin can delete card categories");
    }
  }

  // NEW - create/update is no longer superadmin-only. A location_admin
  // can now manage categories at their OWN branch (safe to open up
  // once categories became per-location instead of tenant-wide - a
  // manager's change can no longer affect any other branch). Still
  // forbidden anywhere else: a location_admin can't touch a category
  // belonging to a branch not in their own locationIds.
  private assertCanManageCategory(creator: CreatorContext, locationId: string) {
    if (creator.role === "tenant_super_admin") return;
    if (
      creator.role === "location_admin" &&
      creator.locationIds.includes(locationId)
    ) {
      return;
    }
    throw new ForbiddenError(
      "Only a superadmin, or this branch's manager, can manage its card categories",
    );
  }

  private assertLocationAllowed(creator: CreatorContext, locationId: string) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError("You can only manage stock at your own branch");
    }
  }

  // Live-derived counts (never stored) - how many cards of this
  // category are currently with a customer ("active"/"blocked"/
  // "expired") vs permanently gone ("lost"). "unassigned" cards of
  // this category are physically back in hand but not yet counted as
  // stock again until resetCard's fix runs (card.service.ts).
  private async getIssuedAndLostCounts(
    tenantId: string,
    categoryId: string,
  ): Promise<{ issued: number; lost: number }> {
    const [issued, lost] = await Promise.all([
      Card.count({
        where: {
          tenantId,
          categoryId,
          status: { [Op.in]: ["active", "blocked", "expired"] },
        },
      }),
      Card.count({ where: { tenantId, categoryId, status: "lost" } }),
    ]);
    return { issued, lost };
  }

  // NEW - fallbackPriority can only point at OTHER categories that
  // belong to the SAME location as the category being saved. Cross-
  // location fallback made sense back when categories were
  // tenant-wide; now that each branch has its own independent set, a
  // fallback id from a different branch would never resolve to a
  // card_category_stock row at this location anyway (resolveAndReserveStock's
  // tryReserve would just always fail for it) - better to reject it
  // up front than let it silently never work.
  private async assertFallbackSameLocation(
    tenantId: string,
    locationId: string,
    fallbackPriority: string[] | null | undefined,
    selfId?: string,
  ) {
    if (!fallbackPriority || fallbackPriority.length === 0) return;
    if (selfId && fallbackPriority.includes(selfId)) {
      throw new BadRequestError("A category can't be its own fallback");
    }
    const rows = await CardCategory.findAll({
      where: { id: fallbackPriority, tenantId, locationId },
      attributes: ["id"],
    });
    if (rows.length !== fallbackPriority.length) {
      throw new BadRequestError(
        "Fallback categories must belong to the same branch as this category",
      );
    }
  }

  // List categories, each enriched with: this location's stock (if
  // locationId given), and the live issued/lost counts. activeOnly=true
  // is what the cashier's card-creation dropdown uses; the superadmin's
  // management screen passes false to see deactivated categories too.
  // locationId filters to just that branch's own categories - omitting
  // it (superadmin's "All Branches" view) returns every branch's
  // categories together, each still tagged with its own locationId so
  // the UI can tell Jalandhar's "Gold" apart from Amritsar's "Gold".
  async listCategories(
    creator: CreatorContext,
    opts: { activeOnly: boolean; locationId?: string },
  ) {
    const where: any = { tenantId: creator.tenantId };
    if (opts.activeOnly) where.isActive = true;
    if (opts.locationId) where.locationId = opts.locationId;

    const categories = await CardCategory.findAll({
      where,
      order: [["name", "ASC"]],
    });

    // A category's stock now lives at exactly one location - its own
    // - so the lookup is just (tenantId, categoryId), no separate
    // locationId cross-reference needed.
    const stockRows = await CardCategoryStock.findAll({
      where: {
        tenantId: creator.tenantId,
        categoryId: categories.map((c) => c.id),
      },
    });
    const stockByCategory = new Map(
      stockRows.map((r) => [r.categoryId, r.stockQty]),
    );

    const results = [];
    for (const cat of categories) {
      const { issued, lost } = await this.getIssuedAndLostCounts(
        creator.tenantId,
        cat.id,
      );
      results.push({
        id: cat.id,
        locationId: cat.locationId,
        name: cat.name,
        rechargeMin: cat.rechargeMin,
        rechargeMax: cat.rechargeMax,
        fallbackPriority: cat.fallbackPriority ?? [],
        isActive: cat.isActive,
        stockQty: stockByCategory.get(cat.id) ?? 0,
        issued,
        lost,
      });
    }
    return results;
  }

  async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
    this.assertCanManageCategory(creator, data.locationId);

    const location = await Location.findOne({
      where: { id: data.locationId, tenantId: creator.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");

    if (
      data.rechargeMin != null &&
      data.rechargeMax != null &&
      data.rechargeMin > data.rechargeMax
    ) {
      throw new BadRequestError(
        "rechargeMin cannot be greater than rechargeMax",
      );
    }
    await this.assertFallbackSameLocation(
      creator.tenantId,
      data.locationId,
      data.fallbackPriority,
    );

    const category = await CardCategory.create({
      tenantId: creator.tenantId,
      locationId: data.locationId,
      name: data.name,
      rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
      rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
      fallbackPriority: data.fallbackPriority ?? null,
      isActive: true,
    } as any);

    // A brand new category starts with a single 0-stock row at its
    // OWN location only - not bulk-created across every branch like
    // before, since it can never be issued anywhere else.
    await CardCategoryStock.create({
      tenantId: creator.tenantId,
      locationId: data.locationId,
      categoryId: category.id,
      stockQty: 0,
    } as any);

    return category;
  }

  private async findAccessible(
    creator: CreatorContext,
    categoryId: string,
  ): Promise<CardCategory> {
    const category = await CardCategory.findOne({
      where: { id: categoryId, tenantId: creator.tenantId },
    });
    if (!category) throw new NotFoundError("Card category not found");
    return category;
  }

  async updateCategory(
    creator: CreatorContext,
    id: string,
    data: UpdateCardCategoryDTO,
  ) {
    const category = await this.findAccessible(creator, id);
    this.assertCanManageCategory(creator, category.locationId);

    const newMin =
      data.rechargeMin !== undefined
        ? data.rechargeMin
        : category.rechargeMin != null
          ? Number(category.rechargeMin)
          : null;
    const newMax =
      data.rechargeMax !== undefined
        ? data.rechargeMax
        : category.rechargeMax != null
          ? Number(category.rechargeMax)
          : null;
    if (newMin != null && newMax != null && newMin > newMax) {
      throw new BadRequestError(
        "rechargeMin cannot be greater than rechargeMax",
      );
    }
    if (data.fallbackPriority !== undefined) {
      await this.assertFallbackSameLocation(
        creator.tenantId,
        category.locationId,
        data.fallbackPriority,
        category.id,
      );
    }

    const updates: any = {};
    if (data.name !== undefined) updates.name = data.name;
    if (data.rechargeMin !== undefined)
      updates.rechargeMin =
        data.rechargeMin != null ? String(data.rechargeMin) : null;
    if (data.rechargeMax !== undefined)
      updates.rechargeMax =
        data.rechargeMax != null ? String(data.rechargeMax) : null;
    if (data.fallbackPriority !== undefined)
      updates.fallbackPriority = data.fallbackPriority;
    if (data.isActive !== undefined) updates.isActive = data.isActive;

    await category.update(updates);
    return category;
  }

  // Hard delete, guarded - only when NOTHING in this tenant's history
  // references this category (no card was ever issued under it, no
  // package pins it as a default). Otherwise a reporting query on an
  // old card/package would resolve to a category that no longer
  // exists. The safe alternative is always isActive:false via
  // updateCategory, which this error message points to.
  async deleteCategory(creator: CreatorContext, id: string) {
    this.assertSuperAdmin(creator);
    const category = await this.findAccessible(creator, id);

    const [cardCount, packageCount] = await Promise.all([
      Card.count({ where: { tenantId: creator.tenantId, categoryId: id } }),
      Package.count({
        where: { tenantId: creator.tenantId, defaultCategoryId: id },
      }),
    ]);
    if (cardCount > 0 || packageCount > 0) {
      throw new BadRequestError(
        `Can't delete "${category.name}" - ${cardCount} card(s) and ${packageCount} package(s) still reference it. ` +
          `Deactivate it instead (it stays hidden from new card creation, existing history is unaffected).`,
      );
    }

    // FIXED - the actual bug behind a confusing "out of stock" error
    // showing up long after this category was deleted. A SIBLING
    // category can still list this one in its own fallbackPriority
    // (the card/package reference checks above never covered that).
    // Left alone, resolveAndReserveStock's fallback walk would hit
    // this now-destroyed category's id, find no CardCategoryStock row
    // for it (silently treated as "0 stock"), and - if that dead id
    // was the only configured fallback - report everything as
    // exhausted even while OTHER, completely unrelated categories at
    // this branch have plenty of real stock. Stripping the dead
    // reference here, at delete time, is what actually prevents that.
    const siblings = await CardCategory.findAll({
      where: { tenantId: creator.tenantId, locationId: category.locationId },
    });
    for (const sibling of siblings) {
      if (sibling.fallbackPriority?.includes(id)) {
        await sibling.update({
          fallbackPriority: sibling.fallbackPriority.filter(
            (fid) => fid !== id,
          ),
        });
      }
    }

    await CardCategoryStock.destroy({
      where: { tenantId: creator.tenantId, categoryId: id },
    });
    await category.destroy();
  }

  // NEW - a category now belongs to exactly one location, so its
  // stock can only ever be set/adjusted AT that same location. Before
  // the per-location migration, a category was shared across every
  // branch and findOrCreate would silently create a fresh 0-stock row
  // for any locationId passed in - now that would be a stray row for
  // a branch this category was never meant to exist at, so it's
  // rejected outright instead.
  private assertStockLocationMatches(
    category: CardCategory,
    locationId: string,
  ) {
    if (category.locationId !== locationId) {
      throw new BadRequestError(
        `"${category.name}" belongs to a different branch - its stock can only be managed there`,
      );
    }
  }

  async setStock(
    creator: CreatorContext,
    categoryId: string,
    data: SetCategoryStockDTO,
  ) {
    this.assertLocationAllowed(creator, data.locationId);
    const category = await this.findAccessible(creator, categoryId);
    this.assertStockLocationMatches(category, data.locationId);

    const [row] = await CardCategoryStock.findOrCreate({
      where: {
        tenantId: creator.tenantId,
        locationId: data.locationId,
        categoryId,
      },
      defaults: { stockQty: 0 } as any,
    });
    await row.update({ stockQty: data.stockQty });
    return row;
  }

  async adjustStock(
    creator: CreatorContext,
    categoryId: string,
    data: AdjustCategoryStockDTO,
  ) {
    this.assertLocationAllowed(creator, data.locationId);
    const category = await this.findAccessible(creator, categoryId);
    this.assertStockLocationMatches(category, data.locationId);

    const [row] = await CardCategoryStock.findOrCreate({
      where: {
        tenantId: creator.tenantId,
        locationId: data.locationId,
        categoryId,
      },
      defaults: { stockQty: 0 } as any,
    });
    const resultingQty = Math.max(0, row.stockQty + data.change);
    await row.update({ stockQty: resultingQty });
    return row;
  }

  // What the cashier's manual picker shows, and what a shortage
  // fallback screen shows too - active categories at this location,
  // stock-sorted (most available first), so a manual pick never
  // requires hunting for a non-empty option.
  async listAvailableForLocation(tenantId: string, locationId: string) {
    // FIXED - used to fetch every category in the tenant, then
    // cross-reference stock for just this location, which is exactly
    // how a category created at Jalandhar ended up "available" (with
    // 0 stock) in Amritsar's dropdown. Now that a category belongs to
    // one location, filtering by locationId here is both correct AND
    // simpler.
    const categories = await CardCategory.findAll({
      where: { tenantId, locationId, isActive: true },
    });
    const stockRows = await CardCategoryStock.findAll({
      where: { tenantId, locationId },
    });
    const stockByCategory = new Map(
      stockRows.map((r) => [r.categoryId, r.stockQty]),
    );

    return categories
      .map((c) => ({
        categoryId: c.id,
        name: c.name,
        stockQty: stockByCategory.get(c.id) ?? 0,
      }))
      .sort((a, b) => b.stockQty - a.stockQty);
  }

  // FIXED (multi-branch Card Categories, the "out of stock, and its
  // fallback(s) are too" bug) - a card remembers the categoryId it was
  // LAST given (oldCard.categoryId on reissue, existingCard.categoryId
  // when an unassigned card is handed to a new customer). That id was
  // assigned at whichever branch physically had the card at the time -
  // which, in a multi-branch chain, is very often NOT the branch doing
  // today's reissue/registration. Categories are per-LOCATION since the
  // per-location migration, so a category id from branch A has no
  // card_category_stock row at branch B, and neither do any of its
  // fallbackPriority entries (every one of them is also an id that only
  // exists at branch A). Handed straight to resolveAndReserveStock as
  // an explicit pick, that guarantees CardStockExhaustedError at branch
  // B - even when branch B has its own category of the exact same name
  // (e.g. "VIP", "Standard") sitting right there with real stock, under
  // a different id. This is almost certainly what produced reports like
  // "I have 40 VIP and 6 Standard in stock, why is it saying out of
  // stock" - the 40 and 6 were real, just at a different branch than
  // the one the reissue/registration was actually happening at.
  //
  // This resolves a remembered categoryId for the CURRENT branch before
  // it's ever handed to resolveAndReserveStock:
  //   - same branch already -> the id is used as-is, nothing changes.
  //   - different branch -> look for an ACTIVE category at the current
  //     branch with the exact same name (case-insensitive) and use that
  //     category's own id instead - the best available equivalent, and
  //     usually exactly what the cashier expects ("this was a VIP card,
  //     give them a VIP card here too").
  //   - no name match at the current branch -> null. The caller then
  //     falls through to its OWN next fallback (package/amount-range
  //     resolution, or ultimately the manual-pick CategoryPickerModal)
  //     instead of being forced into a guaranteed failure.
  async resolveCrossBranchCategoryId(
    tenantId: string,
    targetLocationId: string,
    categoryId: string | null | undefined,
  ): Promise<string | null> {
    if (!categoryId) return null;

    const category = await CardCategory.findOne({
      where: { id: categoryId, tenantId },
    });
    if (!category) return null;
    if (category.locationId === targetLocationId) return categoryId;

    // FIXED - Op.iLike is PostgreSQL-only; this app runs on MySQL
    // (confirmed by the ER_PARSE_ERROR this caused - "ILIKE" isn't
    // valid MySQL syntax at all, so EVERY card creation/reissue/
    // registration request hit this and failed with a raw SQL error,
    // not just the cross-branch case this was meant to fix). A
    // dialect-agnostic case-insensitive compare - LOWER() on both
    // sides - works identically on MySQL and Postgres, so this isn't
    // tied to whichever database ends up running this in future either.
    const equivalent = await CardCategory.findOne({
      where: {
        [Op.and]: [
          { tenantId, locationId: targetLocationId, isActive: true },
          sequelizeWhere(fn("LOWER", col("name")), category.name.toLowerCase()),
        ],
      },
    });
    return equivalent?.id ?? null;
  }

  // Package -> amount range -> null (manual). Pure lookup, no stock
  // touched here - resolveAndReserveStock (below) is what actually
  // decrements, and it's the only thing cardService calls at
  // creation/reissue time.
  private async resolveCategoryId(
    tenantId: string,
    locationId: string,
    opts: { packageId?: string | null; amount?: number | null },
  ): Promise<string | null> {
    if (opts.packageId) {
      const pkg = await Package.findOne({
        where: { id: opts.packageId, tenantId },
      });
      if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
    }

    if (opts.amount != null) {
      // FIXED - this used to scan every category in the TENANT for an
      // amount-range match, which could resolve to a category
      // belonging to a different branch than the one actually
      // issuing the card. Since stock is only ever reserved at the
      // issuing location, that wrong-branch category would just fail
      // tryReserve (and its fallbacks, likely also from the wrong
      // branch) and throw CardStockExhaustedError even when this
      // branch had a perfectly good matching category with stock.
      // Scoped to locationId now, same as everything else here.
      const categories = await CardCategory.findAll({
        where: {
          tenantId,
          locationId,
          isActive: true,
          rechargeMin: { [Op.not]: null },
          rechargeMax: { [Op.not]: null },
        },
      });
      const match = categories.find(
        (c) =>
          opts.amount! >= Number(c.rechargeMin) &&
          opts.amount! <= Number(c.rechargeMax),
      );
      if (match) return match.id;
    }

    return null;
  }

  // The one method card.service.ts actually calls, from
  // registerCustomerWithCard / reissueCard, inside their own
  // transaction. Does resolution (unless a category is already
  // explicitly given, e.g. a manual pick or an override) AND the
  // stock reservation atomically:
  //
  //   1. explicitCategoryId given (manual pick / override) -> use it
  //      directly, skip resolution.
  //   2. else resolve via Package -> Range. No match -> throw
  //      BadRequestError (caller must ask the cashier to pick
  //      manually - this is the "gap in config" safety net).
  //   3. Try to reserve 1 unit of that category's stock. If it's 0,
  //      walk its configured fallbackPriority in order, reserving the
  //      first one with stock > 0.
  //   4. If every candidate is at 0, throw CardStockExhaustedError
  //      with whatever categories at this location DO have stock
  //      left (possibly none), so the caller can offer a manual pick
  //      or a hard "totally out of stock" message.
  //
  // Returns { categoryId, substituted, requestedCategoryId }, letting
  // the caller show the "Bronze issued instead of Gold" banner.
  async resolveAndReserveStock(
    tenantId: string,
    locationId: string,
    transaction: Transaction,
    opts: {
      explicitCategoryId?: string | null;
      packageId?: string | null;
      amount?: number | null;
    },
  ): Promise<{
    categoryId: string;
    substituted: boolean;
    requestedCategoryId: string;
  }> {
    const requestedCategoryId =
      opts.explicitCategoryId ??
      (await this.resolveCategoryId(tenantId, locationId, opts));

    if (!requestedCategoryId) {
      throw new BadRequestError(
        "Couldn't determine a card category for this amount - no matching category range is configured. Pick one manually.",
      );
    }

    const tryReserve = async (categoryId: string): Promise<boolean> => {
      const row = await CardCategoryStock.findOne({
        where: { tenantId, locationId, categoryId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });
      if (!row || row.stockQty <= 0) return false;
      await row.update({ stockQty: row.stockQty - 1 }, { transaction });
      return true;
    };

    if (await tryReserve(requestedCategoryId)) {
      return {
        categoryId: requestedCategoryId,
        substituted: false,
        requestedCategoryId,
      };
    }

    const requestedCategory = await CardCategory.findOne({
      where: { id: requestedCategoryId, tenantId },
      transaction,
    });
    const fallbackChain: string[] = requestedCategory?.fallbackPriority ?? [];

    for (const fallbackId of fallbackChain) {
      if (await tryReserve(fallbackId)) {
        return {
          categoryId: fallbackId,
          substituted: true,
          requestedCategoryId,
        };
      }
    }

    // Every configured option is out - surface what (if anything) IS
    // still available at this location, outside transaction context
    // (read-only, just for the error payload).
    const available = (
      await this.listAvailableForLocation(tenantId, locationId)
    ).filter((c) => c.stockQty > 0);
    throw new CardStockExhaustedError(
      available.map((a) => ({
        categoryId: a.categoryId,
        name: a.name,
        stockQty: a.stockQty,
      })),
    );
  }

  // The symmetric opposite of resolveAndReserveStock - a card
  // returning to the pool (resetCard) or a category stock correction
  // bumps the SAME category's row back up by however much. Always the
  // card's own fixed categoryId, never recalculated from any amount -
  // see card.ts's comment on why category never changes after
  // creation.
  async releaseStockWithinTransaction(
    tenantId: string,
    locationId: string,
    categoryId: string | null,
    transaction: Transaction,
  ) {
    if (!categoryId) return; // pre-migration card with no category - nothing to credit back
    const row = await CardCategoryStock.findOne({
      where: { tenantId, locationId, categoryId },
      transaction,
      lock: Transaction.LOCK.UPDATE,
    });
    if (!row) return; // category/location combination not configured - nothing to credit
    await row.update({ stockQty: row.stockQty + 1 }, { transaction });
  }
}

export default new CardCategoryService();
