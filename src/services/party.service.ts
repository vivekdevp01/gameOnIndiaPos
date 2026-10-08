// src/services/party.service.ts
import { Op, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Party from "../db/models/party";
import Card from "../db/models/card";
import PartyCardAssignment from "../db/models/partyCardAssignment";
import Booking from "../db/models/booking";
import Package from "../db/models/package";
import Location from "../db/models/location";
import User from "../db/models/user";
import cardService from "./card.service";
import { CreatePartyDTO, ListPartiesDTO } from "../dto/party.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import { istDayBounds } from "../utils/date.util";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class PartyService {
  private assertLocationAllowed(creator: CreatorContext, locationId: string) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only manage parties at your own branch",
      );
    }
  }

  // ══════════════════════════════════════════════════════════════
  // The core of Phase C: creates ONE party record and issues EVERY
  // one of its cards in a single call, all inside one transaction -
  // if any card fails (a duplicate RFID, say), the whole party is
  // rolled back, never left half-issued.
  //
  // List price vs. final price, explicitly: cards.length x unitPrice
  // is the LIST total - what the package/rate actually says N cards
  // should cost. finalTotal is what the manager actually agreed with
  // the customer. The difference becomes discountAmount, and is only
  // ever allowed WITH a reason attached - that reason, and the
  // discount's size, are exactly what shows a super admin in the EOD
  // report later (Phase D) when a manager gave money off.
  // ══════════════════════════════════════════════════════════════
  async createParty(creator: CreatorContext, data: CreatePartyDTO) {
    this.assertLocationAllowed(creator, data.locationId);

    let pkg: Package | null = null;
    if (data.packageId) {
      pkg = await Package.findOne({
        where: { id: data.packageId, tenantId: creator.tenantId },
      });
      if (!pkg) {
        throw new BadRequestError(`Package ${data.packageId} not found`);
      }
    }

    let booking: Booking | null = null;
    if (data.bookingId) {
      booking = await Booking.findOne({
        where: { id: data.bookingId, tenantId: creator.tenantId },
      });
      if (!booking) {
        throw new BadRequestError(`Booking ${data.bookingId} not found`);
      }
      if (booking.locationId !== data.locationId) {
        throw new BadRequestError(
          "This booking belongs to a different branch than this party",
        );
      }
      if (booking.status === "cancelled") {
        throw new BadRequestError(
          "Can't create a party against a cancelled booking",
        );
      }
    }

    const cardCount = data.cards.length;
    // FIXED - a packageId used to only supply the DEFAULT rate; a
    // caller-supplied unitPrice silently overrode it with no check
    // that it matched, so a package's real price could be undercut
    // (e.g. sent as ₹1 instead of the package's real ₹500) with zero
    // discountReason, zero audit trail, and no flag in EOD's
    // Discount Breakdown - the exact discount-accounting path this
    // schema otherwise enforces everywhere else. Once a package is
    // given, its basePrice is now the ONLY source for unitPrice; the
    // only way to charge less is finalTotal + a reason, same as
    // every other discount in this codebase.
    const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice);
    const listTotal = Number((unitPrice * cardCount).toFixed(2));
    const finalTotal = data.finalTotal ?? listTotal;

    if (finalTotal > listTotal) {
      throw new BadRequestError(
        `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
      );
    }
    const discountAmount = Number((listTotal - finalTotal).toFixed(2));
    if (discountAmount > 0 && !data.discountReason) {
      throw new BadRequestError(
        `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
      );
    }

    // Duplicate RFIDs within the same request would otherwise let one
    // physical tag silently claim two of the party's "N cards" -
    // caught here, before any card is touched, rather than as a
    // confusing partial failure mid-transaction.
    const rfids = data.cards.map((c) => c.rfidUid);
    if (new Set(rfids).size !== rfids.length) {
      throw new BadRequestError(
        "The same RFID was listed more than once for this party",
      );
    }

    const result = await sequelize.transaction(
      async (transaction: Transaction) => {
        const party = await Party.create(
          {
            tenantId: creator.tenantId,
            locationId: data.locationId,
            bookingId: data.bookingId ?? null,
            packageId: data.packageId ?? null,
            customerPackageId: data.customerPackageId ?? null,
            label: data.label.trim(),
            category: data.category,
            cardCount,
            unitPrice: unitPrice.toFixed(2),
            listTotal: listTotal.toFixed(2),
            discountAmount: discountAmount.toFixed(2),
            discountReason: data.discountReason ?? null,
            finalTotal: finalTotal.toFixed(2),
            softPlayMinutes: data.softPlayMinutes ?? null,
            gameEntitlements: data.devices,
            createdBy: creator.userId,
          } as any,
          { transaction },
        );

        const cards: Card[] = [];
        for (const c of data.cards) {
          const card = await cardService.issueGameCardWithinTransaction(
            creator,
            {
              cardType: "party",
              locationId: data.locationId,
              rfidUid: c.rfidUid,
              devices: data.devices,
              validForMinutes: data.durationMinutes,
              partyLabel: data.label.trim(),
              customerPackageId: data.customerPackageId,
              partyId: party.id,
            } as any,
            transaction,
          );
          cards.push(card);
        }

        // The party's final price is the authoritative, final charge -
        // sync it onto the booking so balanceDue (computed as
        // booking.price - amountPaid, in booking.service.ts) is
        // correct the moment the party is created, without needing a
        // separate "edit booking price" step.
        if (booking) {
          await booking.update({ price: finalTotal.toFixed(2) } as any, {
            transaction,
          });
        }

        return { party, cards };
      },
    );

    return this.toDetail(result.party, result.cards);
  }

  async getParty(creator: CreatorContext, partyId: string) {
    const party = await this.findAccessible(creator, partyId);
    const cards = await Card.findAll({ where: { partyId: party.id } });
    return this.toDetail(party, cards);
  }

  async listParties(creator: CreatorContext, filters: ListPartiesDTO) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role === "tenant_super_admin") {
      if (filters.locationId) where.locationId = filters.locationId;
    } else {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (filters.bookingId) where.bookingId = filters.bookingId;
    // FIXED - was new Date(`${dateStr}T00:00:00`) with no UTC offset,
    // which this codebase's date.util.ts header comment exists
    // specifically to warn against: parsed in the SERVER's timezone
    // (UTC on Railway), not IST, silently shifting the whole day's
    // filter by 5h30m. A party created just after midnight IST could
    // be missed when filtering for "today," or wrongly included when
    // filtering for "yesterday." Every other report in this codebase
    // already uses istDayBounds - this was the one file that didn't.
    if (filters.startDate || filters.endDate) {
      const { start, end } = istDayBounds(
        filters.startDate ?? filters.endDate!,
        filters.endDate ?? filters.startDate,
      );
      where.createdAt = {};
      if (filters.startDate) where.createdAt[Op.gte] = start;
      if (filters.endDate) where.createdAt[Op.lte] = end;
    }

    // FIXED - the real cause of GET /parties 500ing every time
    // ("You have an error in your SQL syntax ... near ''20''" - a
    // LIMIT clause with a quoted string instead of a number). This
    // route has no validateRequestQuery/Zod coercion on it (unlike
    // POST /parties), so req.query.page/pageSize always arrive as
    // STRINGS straight off the URL ("20", not 20). "20" > 0 is still
    // true in JS, so the old `filters.pageSize && filters.pageSize >
    // 0 ? filters.pageSize : 25` kept the STRING "20" instead of
    // falling through to the numeric default - and Sequelize/mysql2
    // renders a string `limit` as a quoted literal, which MySQL
    // rejects outright. Number(...) here forces a real number before
    // it ever reaches Sequelize.
    const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
    const pageSize =
      Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 25;

    const { rows, count } = await Party.findAndCountAll({
      where,
      include: [
        { model: Location, attributes: ["id", "name"] },
        { model: User, as: "creator", attributes: ["id", "name"] },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return {
      parties: rows.map((p: any) => ({
        id: p.id,
        label: p.label,
        category: p.category,
        cardCount: p.cardCount,
        listTotal: p.listTotal,
        discountAmount: p.discountAmount,
        discountReason: p.discountReason,
        finalTotal: p.finalTotal,
        status: p.status,
        branchName: p.Location?.name ?? null,
        createdByName: p.creator?.name ?? null,
        createdAt: p.createdAt,
      })),
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  // Voids a party WITHOUT touching the physical cards themselves -
  // they stay exactly as issued (still active, still usable for the
  // rest of the event). This only corrects the PARTY RECORD (a
  // mistaken entry, a duplicate party created by accident) and its
  // card-count/revenue reporting - matching the same isReversed /
  // isVoided pattern already used throughout this codebase
  // (wallet_transactions, party_card_assignments). If the cards
  // themselves genuinely need freeing up, decommissionGameCard
  // (card.service.ts) handles that separately, per card.
  async voidParty(creator: CreatorContext, partyId: string, reason: string) {
    const party = await this.findAccessible(creator, partyId);
    if (party.status === "voided") {
      throw new BadRequestError("This party is already voided");
    }

    await sequelize.transaction(async (transaction: Transaction) => {
      await party.update(
        {
          status: "voided",
          voidedAt: new Date(),
          voidedBy: creator.userId,
          voidReason: reason,
        } as any,
        { transaction },
      );
      await PartyCardAssignment.update(
        {
          isVoided: true,
          voidedAt: new Date(),
          voidedBy: creator.userId,
          voidReason: reason,
        } as any,
        { where: { partyId: party.id, isVoided: false }, transaction },
      );
    });

    return { id: party.id, status: "voided" };
  }

  private async findAccessible(creator: CreatorContext, partyId: string) {
    const party = await Party.findOne({
      where: { id: partyId, tenantId: creator.tenantId },
    });
    if (!party) {
      throw new NotFoundError("Party not found");
    }
    this.assertLocationAllowed(creator, party.locationId);
    return party;
  }

  private toDetail(party: Party, cards: Card[]) {
    return {
      id: party.id,
      locationId: party.locationId,
      bookingId: party.bookingId,
      packageId: party.packageId,
      customerPackageId: party.customerPackageId,
      label: party.label,
      category: party.category,
      cardCount: party.cardCount,
      unitPrice: party.unitPrice,
      listTotal: party.listTotal,
      discountAmount: party.discountAmount,
      discountPct:
        Number(party.listTotal) > 0
          ? Number(
              (
                (Number(party.discountAmount) / Number(party.listTotal)) *
                100
              ).toFixed(2),
            )
          : 0,
      discountReason: party.discountReason,
      finalTotal: party.finalTotal,
      softPlayMinutes: party.softPlayMinutes,
      gameEntitlements: party.gameEntitlements,
      status: party.status,
      createdAt: party.createdAt,
      cards: cards.map((c) => ({
        id: c.id,
        rfidUid: c.rfidUid,
        status: c.status,
        expiresAt: c.expiresAt,
      })),
    };
  }
}

export default new PartyService();
