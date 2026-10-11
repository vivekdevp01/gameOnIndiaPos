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
import { Op, Transaction } from "sequelize";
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
  private assertTenantAdmin(creator: CreatorContext) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a superadmin can manage card categories");
    }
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

  // List every category for this tenant, each enriched with: this
  // location's stock (if locationId given), and the live issued/lost
  // counts. activeOnly=true is what the cashier's card-creation
  // dropdown uses; the superadmin's management screen passes false to
  // see deactivated categories too.
  async listCategories(
    creator: CreatorContext,
    opts: { activeOnly: boolean; locationId?: string },
  ) {
    const where: any = { tenantId: creator.tenantId };
    if (opts.activeOnly) where.isActive = true;

    const categories = await CardCategory.findAll({
      where,
      order: [["name", "ASC"]],
    });

    const locationId = opts.locationId;
    const stockByCategory = new Map<string, number>();
    if (locationId) {
      const stockRows = await CardCategoryStock.findAll({
        where: { tenantId: creator.tenantId, locationId },
      });
      for (const row of stockRows)
        stockByCategory.set(row.categoryId, row.stockQty);
    }

    const results = [];
    for (const cat of categories) {
      const { issued, lost } = await this.getIssuedAndLostCounts(
        creator.tenantId,
        cat.id,
      );
      results.push({
        id: cat.id,
        name: cat.name,
        rechargeMin: cat.rechargeMin,
        rechargeMax: cat.rechargeMax,
        fallbackPriority: cat.fallbackPriority ?? [],
        isActive: cat.isActive,
        stockQty: locationId ? (stockByCategory.get(cat.id) ?? 0) : null,
        issued,
        lost,
      });
    }
    return results;
  }

  async createCategory(creator: CreatorContext, data: CreateCardCategoryDTO) {
    this.assertTenantAdmin(creator);

    if (
      data.rechargeMin != null &&
      data.rechargeMax != null &&
      data.rechargeMin > data.rechargeMax
    ) {
      throw new BadRequestError(
        "rechargeMin cannot be greater than rechargeMax",
      );
    }

    const category = await CardCategory.create({
      tenantId: creator.tenantId,
      name: data.name,
      rechargeMin: data.rechargeMin != null ? String(data.rechargeMin) : null,
      rechargeMax: data.rechargeMax != null ? String(data.rechargeMax) : null,
      fallbackPriority: data.fallbackPriority ?? null,
      isActive: true,
    } as any);

    // Same backfill the migration does for "Standard" - a brand new
    // category starts with a 0-stock row at every existing location
    // under this tenant, so setStock/adjustStock always have a row to
    // act on instead of having to special-case "row doesn't exist yet".
    const locations = await Location.findAll({
      where: { tenantId: creator.tenantId },
      attributes: ["id"],
    });
    if (locations.length > 0) {
      await CardCategoryStock.bulkCreate(
        locations.map((l) => ({
          tenantId: creator.tenantId,
          locationId: l.id,
          categoryId: category.id,
          stockQty: 0,
        })) as any,
      );
    }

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
    this.assertTenantAdmin(creator);
    const category = await this.findAccessible(creator, id);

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
    this.assertTenantAdmin(creator);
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

    await CardCategoryStock.destroy({
      where: { tenantId: creator.tenantId, categoryId: id },
    });
    await category.destroy();
  }

  async setStock(
    creator: CreatorContext,
    categoryId: string,
    data: SetCategoryStockDTO,
  ) {
    this.assertLocationAllowed(creator, data.locationId);
    await this.findAccessible(creator, categoryId);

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
    await this.findAccessible(creator, categoryId);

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
    const categories = await CardCategory.findAll({
      where: { tenantId, isActive: true },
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

  // Package -> amount range -> null (manual). Pure lookup, no stock
  // touched here - resolveAndReserveStock (below) is what actually
  // decrements, and it's the only thing cardService calls at
  // creation/reissue time.
  private async resolveCategoryId(
    tenantId: string,
    opts: { packageId?: string | null; amount?: number | null },
  ): Promise<string | null> {
    if (opts.packageId) {
      const pkg = await Package.findOne({
        where: { id: opts.packageId, tenantId },
      });
      if (pkg?.defaultCategoryId) return pkg.defaultCategoryId;
    }

    if (opts.amount != null) {
      const categories = await CardCategory.findAll({
        where: {
          tenantId,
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
      opts.explicitCategoryId ?? (await this.resolveCategoryId(tenantId, opts));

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
