// src/services/cardCategoryChange.service.ts
//
// Changing the category of a card that is already out with a customer.
//
// Why this exists: a card's category is also a stock claim. When a card is
// issued (or an old customer is migrated and handed a new card) one piece of
// that category's stock is used up. If the category on the card is wrong -
// the software said Silver, the plastic in the customer's hand is Gold - the
// stock numbers are wrong too, so fixing only the label is not enough.
//
// The rule used everywhere in this file:
//   the card WAS counted against its old category  -> old category stock +1
//   the card IS (physically) the new category      -> new category stock -1
// Both happen in ONE database transaction, so stock can never drift.
//
// The only exception is a card that has no category at all (some migrated
// cards): nothing was ever counted against it, so there is nothing to give
// back. Whether to also take one from the new category's stock is the
// manager's choice (adjustStock), and defaults to "no".
//
// Everything is branch-scoped: a card can only move to a category of the
// SAME branch it was issued at.
import { Op, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Card from "../db/models/card";
import CardCategory from "../db/models/cardCategory";
import CardCategoryStock from "../db/models/cardCategoryStock";
import Customer from "../db/models/customer";
import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
import User from "../db/models/user";
import auditLogService from "./auditLog.service";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface CategoryChangeItem {
  cardId: string;
  categoryId: string;
}

export interface CategoryChangeOptions {
  reason: string;
  // undefined = decide per card: swap stock when the card currently has a
  // category, leave stock alone when it has none.
  adjustStock?: boolean;
  dryRun?: boolean;
  ipAddress?: string | null;
}

const MAX_BATCH = 500;

class CardCategoryChangeService {
  private assertBranchAllowed(creator: CreatorContext, locationId: string) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "That card belongs to a branch you cannot manage",
      );
    }
  }

  // ---- single card --------------------------------------------------
  async changeCategory(
    creator: CreatorContext,
    cardId: string,
    categoryId: string,
    opts: CategoryChangeOptions,
  ) {
    const result = await this.apply(
      creator,
      [{ cardId, categoryId }],
      opts,
      true,
    );
    return result;
  }

  // ---- many cards (bulk fix + dry run) -------------------------------
  async applyBatch(
    creator: CreatorContext,
    items: CategoryChangeItem[],
    opts: CategoryChangeOptions,
  ) {
    return this.apply(creator, items, opts, false);
  }

  private async apply(
    creator: CreatorContext,
    items: CategoryChangeItem[],
    opts: CategoryChangeOptions,
    failOnFirstProblem: boolean,
  ) {
    if (items.length === 0) throw new BadRequestError("Nothing to change");
    if (items.length > MAX_BATCH) {
      throw new BadRequestError(`At most ${MAX_BATCH} cards at a time`);
    }
    const ids = items.map((i) => i.cardId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestError("The same card is listed twice");
    }

    const out = await sequelize.transaction(async (transaction) => {
      const cards = await Card.findAll({
        where: { id: ids, tenantId: creator.tenantId, deletedAt: null },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });
      const cardMap = new Map(cards.map((c) => [c.id, c]));

      const catIds = [
        ...new Set([
          ...items.map((i) => i.categoryId),
          ...cards.map((c) => c.categoryId).filter(Boolean),
        ]),
      ] as string[];
      const categories = await CardCategory.findAll({
        where: { id: catIds, tenantId: creator.tenantId },
        transaction,
      });
      const catMap = new Map(categories.map((c) => [c.id, c]));

      const changes: {
        card: Card;
        fromId: string | null;
        toId: string;
        stockMoved: boolean;
      }[] = [];
      const skipped: { cardId: string; rfidUid?: string; reason: string }[] =
        [];
      const skip = (cardId: string, reason: string, rfidUid?: string) => {
        if (failOnFirstProblem) throw new BadRequestError(reason);
        skipped.push({ cardId, rfidUid, reason });
      };

      for (const item of items) {
        const card = cardMap.get(item.cardId);
        if (!card) {
          if (failOnFirstProblem) throw new NotFoundError("Card not found");
          skip(item.cardId, "Card not found");
          continue;
        }
        this.assertBranchAllowed(creator, card.issuedLocationId);

        if ((card as any).cardType && (card as any).cardType !== "customer") {
          skip(
            card.id,
            "Only normal customer cards have a category",
            card.rfidUid,
          );
          continue;
        }
        if (card.status === "lost") {
          skip(card.id, "A lost card cannot be changed", card.rfidUid);
          continue;
        }
        const target = catMap.get(item.categoryId);
        if (!target) {
          skip(card.id, "That category does not exist", card.rfidUid);
          continue;
        }
        if (target.locationId !== card.issuedLocationId) {
          skip(
            card.id,
            "That category belongs to a different branch than the card",
            card.rfidUid,
          );
          continue;
        }
        if (!target.isActive) {
          skip(card.id, `${target.name} is switched off`, card.rfidUid);
          continue;
        }
        if (card.categoryId === target.id) {
          skip(card.id, `Already ${target.name}`, card.rfidUid);
          continue;
        }
        const hadCategory = !!card.categoryId;
        const stockMoved =
          opts.adjustStock === undefined ? hadCategory : opts.adjustStock;
        changes.push({
          card,
          fromId: card.categoryId,
          toId: target.id,
          stockMoved,
        });
      }

      // ---- stock arithmetic, per branch + category -------------------
      // key "locationId|categoryId" -> net change in pieces
      const delta = new Map<string, number>();
      const bump = (loc: string, cat: string, by: number) => {
        const k = `${loc}|${cat}`;
        delta.set(k, (delta.get(k) ?? 0) + by);
      };
      for (const c of changes) {
        if (!c.stockMoved) continue;
        if (c.fromId) bump(c.card.issuedLocationId, c.fromId, +1);
        bump(c.card.issuedLocationId, c.toId, -1);
      }

      // Lock and read every stock row we touch.
      const stockRows = new Map<string, CardCategoryStock>();
      for (const key of delta.keys()) {
        const [locationId, categoryId] = key.split("|");
        const [row] = await CardCategoryStock.findOrCreate({
          where: { tenantId: creator.tenantId, locationId, categoryId },
          defaults: { stockQty: 0 } as any,
          transaction,
          lock: Transaction.LOCK.UPDATE,
        });
        stockRows.set(key, row);
      }

      // Never let stock go negative: all-or-nothing with a clear message.
      const short: string[] = [];
      for (const [key, by] of delta) {
        const row = stockRows.get(key)!;
        if (row.stockQty + by < 0) {
          const name = catMap.get(row.categoryId)?.name ?? row.categoryId;
          short.push(`${name}: stock ${row.stockQty}, need ${-by}`);
        }
      }
      if (short.length > 0) {
        throw new ConflictError(
          `Not enough card stock - add stock first. ${short.join("; ")}`,
        );
      }

      const stockSummary = [...delta.entries()].map(([key, by]) => {
        const row = stockRows.get(key)!;
        return {
          categoryId: row.categoryId,
          name: catMap.get(row.categoryId)?.name ?? "",
          before: row.stockQty,
          after: row.stockQty + by,
          change: by,
        };
      });

      if (!opts.dryRun) {
        for (const [key, by] of delta) {
          const row = stockRows.get(key)!;
          await row.update({ stockQty: row.stockQty + by }, { transaction });
        }
        for (const c of changes) {
          await c.card.update({ categoryId: c.toId }, { transaction });
        }
      }

      return {
        changes: changes.map((c) => ({
          cardId: c.card.id,
          rfidUid: c.card.rfidUid,
          locationId: c.card.issuedLocationId,
          from: c.fromId
            ? { id: c.fromId, name: catMap.get(c.fromId)?.name ?? "" }
            : null,
          to: { id: c.toId, name: catMap.get(c.toId)?.name ?? "" },
          stockMoved: c.stockMoved,
        })),
        skipped,
        stock: stockSummary,
      };
    });

    if (!opts.dryRun && out.changes.length > 0) {
      const actor = await User.findByPk(creator.userId);
      const first = out.changes[0];
      await auditLogService.log({
        tenantId: creator.tenantId,
        locationId: first.locationId,
        actorId: creator.userId,
        actorName: actor?.name ?? null,
        actorRole: creator.role,
        action: "update",
        entityType: "card_category_change",
        entityId: out.changes.length === 1 ? first.cardId : null,
        summary:
          out.changes.length === 1
            ? `Card ${first.rfidUid}: category ${first.from?.name ?? "none"} -> ${first.to.name}. ${opts.reason}`
            : `${out.changes.length} cards re-categorised. ${opts.reason}`,
        meta: {
          reason: opts.reason,
          adjustStock: opts.adjustStock ?? "auto",
          changes: out.changes,
          stock: out.stock,
        },
        ipAddress: opts.ipAddress ?? null,
      });
    }

    return {
      dryRun: !!opts.dryRun,
      changed: out.changes.length,
      skippedCount: out.skipped.length,
      changes: out.changes,
      skipped: out.skipped,
      stock: out.stock,
    };
  }

  // ---- the list the bulk-fix screen shows -----------------------------
  // Customer cards of one branch with their current category and, when we
  // can work it out, the category their balance-at-migration points to.
  // The suggestion is only a suggestion: the manager decides.
  async listForFix(
    creator: CreatorContext,
    q: {
      locationId: string;
      categoryId?: string; // current category filter; "none" = no category
      migratedOnly?: boolean;
      search?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    this.assertBranchAllowed(creator, q.locationId);
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 50;

    const where: any = {
      tenantId: creator.tenantId,
      issuedLocationId: q.locationId,
      deletedAt: null,
      status: { [Op.ne]: "lost" },
      cardType: "customer",
    };
    if (q.categoryId === "none") where.categoryId = null;
    else if (q.categoryId) where.categoryId = q.categoryId;
    if (q.search?.trim()) {
      const s = `%${q.search.trim()}%`;
      const matchedCustomers = await Customer.findAll({
        attributes: ["id"],
        where: {
          tenantId: creator.tenantId,
          [Op.or]: [{ name: { [Op.like]: s } }, { phone: { [Op.like]: s } }],
        },
        limit: 500,
      });
      where[Op.or] = [
        { rfidUid: { [Op.like]: s } },
        ...(matchedCustomers.length
          ? [{ customerId: matchedCustomers.map((c) => c.id) }]
          : []),
      ];
    }

    if (q.migratedOnly) {
      const claimed = await LegacyMigrationClaim.findAll({
        attributes: ["cardId"],
        where: { tenantId: creator.tenantId, cardId: { [Op.ne]: null } },
      });
      const claimedIds = [...new Set(claimed.map((c) => c.cardId!))];
      where.id = claimedIds.length
        ? claimedIds
        : "00000000-0000-0000-0000-000000000000";
    }

    const { rows, count } = await Card.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    const cardIds = rows.map((c) => c.id);
    const claims = cardIds.length
      ? await LegacyMigrationClaim.findAll({
          where: { tenantId: creator.tenantId, cardId: cardIds },
          order: [["claimedAt", "DESC"]],
        })
      : [];
    // Prefer an active claim; otherwise the newest one.
    const claimByCard = new Map<string, LegacyMigrationClaim>();
    for (const c of claims) {
      const prev = claimByCard.get(c.cardId!);
      if (!prev || (prev.status !== "active" && c.status === "active")) {
        claimByCard.set(c.cardId!, c);
      }
    }

    const categories = await CardCategory.findAll({
      where: { tenantId: creator.tenantId, locationId: q.locationId },
      order: [["rechargeMin", "ASC"]],
    });
    const catName = new Map(categories.map((c) => [c.id, c.name]));
    const ranged = categories.filter(
      (c) => c.isActive && c.rechargeMin !== null && c.rechargeMax !== null,
    );

    const customerIds = [
      ...new Set(rows.map((r) => r.customerId).filter(Boolean)),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({ where: { id: customerIds } })
      : [];
    const custMap = new Map(customers.map((c) => [c.id, c]));

    return {
      total: count,
      page,
      pageSize,
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        isActive: c.isActive,
        rechargeMin: c.rechargeMin,
        rechargeMax: c.rechargeMax,
      })),
      cards: rows.map((card) => {
        const claim = claimByCard.get(card.id);
        const migratedTotal = claim
          ? Number(claim.amountMain) + Number(claim.amountBonus)
          : null;
        const suggested =
          migratedTotal === null
            ? null
            : (ranged.find(
                (c) =>
                  migratedTotal >= Number(c.rechargeMin) &&
                  migratedTotal <= Number(c.rechargeMax),
              ) ?? null);
        const cust = card.customerId ? custMap.get(card.customerId) : null;
        return {
          cardId: card.id,
          rfidUid: card.rfidUid,
          status: card.status,
          customerName: cust?.name ?? null,
          customerPhone: cust?.phone ?? null,
          currentCategory: card.categoryId
            ? { id: card.categoryId, name: catName.get(card.categoryId) ?? "" }
            : null,
          migrated: !!claim,
          migratedMain: claim ? Number(claim.amountMain) : null,
          migratedBonus: claim ? Number(claim.amountBonus) : null,
          migratedTotal,
          suggestedCategory:
            suggested && suggested.id !== card.categoryId
              ? { id: suggested.id, name: suggested.name }
              : null,
        };
      }),
    };
  }
}

export default new CardCategoryChangeService();
