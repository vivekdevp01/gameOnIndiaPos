// src/services/party.service.ts
import { Op, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import Party from "../db/models/party";
import Card from "../db/models/card";
import PartyCardAssignment from "../db/models/partyCardAssignment";
import Booking from "../db/models/booking";
import BookingPayment from "../db/models/bookingPayment";
import cashDrawerService from "./cashDrawer.service";
import Package from "../db/models/package";
import Location from "../db/models/location";
import User from "../db/models/user";
import cardService from "./card.service";
import {
  CreatePartyDTO,
  ListPartiesDTO,
  AddCardsToPartyDTO,
} from "../dto/party.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import { istDayBounds } from "../utils/date.util";

// MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// writes into a walk-in booking's `notes` field when it auto-creates
// one behind the scenes. This is the ONLY way voidParty (below) can
// tell "a booking that only ever existed FOR this party, safe to
// cancel outright" apart from "a real booking a customer actually
// made, never touch it" - there is no boolean flag on Booking for
// this (adding one is a schema migration; this marker needed none).
const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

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
    // NEW - the linked booking's status, so the frontend can tell "this
    // event is over" (booking completed/cancelled) apart from "this
    // party record was a mistake" (party.status === voided) - two
    // genuinely different things that used to look identical to the
    // UI (addCardsToPartyModal had no way to know the event was
    // already over, so it would happily let staff add cards to a
    // finished party and only find out from a cryptic 400 on submit).
    const booking = party.bookingId
      ? await Booking.findOne({
          where: { id: party.bookingId, tenantId: creator.tenantId },
          attributes: ["id", "status"],
        })
      : null;
    return this.toDetail(party, cards, booking?.status ?? null);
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
        // NEW - status only, just enough for the list view to grey out
        // "Add Cards" once the event is actually over (booking
        // completed/cancelled) without a separate request per row.
        { model: Booking, attributes: ["id", "status"], required: false },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    // NEW - one grouped count query for this whole page of parties,
    // rather than a per-row lookup, to answer "is there anything LEFT
    // to decommission here" without fetching every card's full row.
    // A card still counts as "not yet decommissioned" as long as its
    // cardType hasn't been reset back to "customer" -
    // decommissionGameCard (card.service.ts) is what flips that, and
    // decommissionAllCards (below) is what loops it per card - once
    // every one of a party's cards has gone through that, this count
    // drops to zero and the frontend can stop offering the button
    // (same party staff don't need to repeat, and no misleading
    // "0 decommissioned" toast if they tried anyway).
    const partyIds = rows.map((p: any) => p.id);
    const undecommissionedCounts =
      partyIds.length > 0
        ? await Card.findAll({
            where: {
              partyId: { [Op.in]: partyIds },
              cardType: { [Op.ne]: "customer" },
            },
            attributes: [
              "partyId",
              [sequelize.fn("COUNT", sequelize.col("id")), "count"],
            ],
            group: ["partyId"],
            raw: true,
          })
        : [];
    const undecommissionedByParty = new Map<string, number>(
      undecommissionedCounts.map((r: any) => [r.partyId, Number(r.count)]),
    );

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
        // NEW - "completed"/"cancelled" means the event is over, even
        // though the PARTY record itself is still "active" (status
        // only ever flips to "voided" for a mistaken entry - two
        // different concepts, see getParty's comment).
        bookingStatus: p.Booking?.status ?? null,
        // NEW - true only while at least one of this party's cards is
        // still a live Game Card (not yet reset to "customer"). Once
        // decommissionAllCards has gone through every card, this goes
        // false and the frontend hides the "Decommission All Cards"
        // button instead of leaving it there to be clicked again on
        // an already-empty party.
        hasCardsToDecommission: (undecommissionedByParty.get(p.id) ?? 0) > 0,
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

  // ══════════════════════════════════════════════════════════════
  // NEW - adds MORE cards to a party that's already running (e.g. 5
  // kids got cards already, 2 more just showed up for the SAME
  // birthday party) - without creating a second, disconnected Party
  // record. Every new card is issued with the SAME partyId as the
  // existing ones (via issueGameCardWithinTransaction's partyId
  // param, exactly like createParty uses it above), so its usage -
  // device taps, soft play, everything the Game Card Usage Report and
  // getParty's own card list already query by partyId - ties back to
  // this one party automatically. There is nothing to "link up"
  // afterwards; this is the whole point of this endpoint existing.
  //
  // Two things are deliberately COPIED from the party's own existing,
  // still-active cards rather than asked for again in the request:
  //   - which games/devices the new cards can play (the party's own
  //     gameEntitlements - every card in one party plays the same
  //     games, same as createParty's rule)
  //   - WHEN the new cards expire - BY DEFAULT they get the party's
  //     REMAINING time (an existing active card's expiresAt minus
  //     now), not a fresh full duration. A kid who joins an hour into
  //     a 2-hour party can't end up with cards valid for a fresh 2
  //     hours of their own; they stop when the rest of the party does.
  //     Passing data.durationMinutes explicitly OVERRIDES this and
  //     gives the new cards their own fresh window instead - staff's
  //     call, for whenever that's genuinely what's needed (the event
  //     itself ran long, say).
  // If every one of the party's existing cards has already expired
  // or been decommissioned AND no explicit durationMinutes was given,
  // there's nothing to match the new cards' timing against - this
  // throws (telling the caller to pass a custom duration, or create a
  // fresh party) rather than silently guessing a window.
  //
  // Pricing: defaults to the party's own existing unitPrice for the
  // new cards, ADDED ON TOP of the party's existing cardCount/
  // listTotal/finalTotal/discountAmount - same list-vs-final/
  // discount-reason accounting createParty enforces, just scoped to
  // this top-up batch. A discount reason already on the party is left
  // untouched unless THIS batch itself needs one.
  // ══════════════════════════════════════════════════════════════
  async addCardsToParty(
    creator: CreatorContext,
    partyId: string,
    data: AddCardsToPartyDTO,
  ) {
    const party = await this.findAccessible(creator, partyId);
    if (party.status === "voided") {
      throw new BadRequestError(
        "This party is voided - create a new party instead of adding cards to it",
      );
    }

    // NEW - once the linked booking is completed (or cancelled), the
    // event is over - no custom durationMinutes override should be
    // able to sneak new cards in after that, which is exactly the
    // loophole a "match" vs "custom" duration choice would otherwise
    // leave open (match-mode already throws once cards expire, but
    // custom-mode has no natural stopping point of its own). Void
    // stays available regardless - voiding a party is correcting a
    // mistaken record, a different action from issuing new cards for
    // a finished event, and the two shouldn't be coupled.
    if (party.bookingId) {
      const booking = await Booking.findOne({
        where: { id: party.bookingId, tenantId: creator.tenantId },
        attributes: ["id", "status"],
      });
      if (
        booking &&
        (booking.status === "completed" || booking.status === "cancelled")
      ) {
        throw new BadRequestError(
          `This party's booking is already ${booking.status} - the event is over, so no more cards can be added. Decommission the party's cards instead if they need freeing up.`,
        );
      }
    }

    const rfids = data.cards.map((c) => c.rfidUid);
    if (new Set(rfids).size !== rfids.length) {
      throw new BadRequestError(
        "The same RFID was listed more than once for this request",
      );
    }

    // Timing: "match" (default - data.durationMinutes omitted) copies
    // the REMAINING time off one of the party's own still-active
    // cards, via the latest-expiring one as the template. An explicit
    // data.durationMinutes instead gives these new cards their OWN
    // fresh window, deliberately independent of the rest of the
    // party - for when staff genuinely wants that (the event itself
    // got extended, say), not just as a default anyone could land on
    // by accident.
    let validForMinutes: number;
    if (data.durationMinutes != null) {
      validForMinutes = Math.max(1, Math.round(data.durationMinutes));
    } else {
      const existingCards = await Card.findAll({
        where: { partyId: party.id, status: "active" },
        order: [["expiresAt", "DESC"]],
      });
      const template = existingCards[0];
      if (!template) {
        throw new BadRequestError(
          "None of this party's cards are still active, so there's nothing to match the new cards' timing to - give these new cards a custom duration instead, or create a new party",
        );
      }
      const remainingMs = template.expiresAt
        ? new Date(template.expiresAt as any).getTime() - Date.now()
        : null;
      if (remainingMs == null || remainingMs <= 0) {
        throw new BadRequestError(
          "This party's cards have already expired - give these new cards a custom duration instead, or create a new party",
        );
      }
      validForMinutes = Math.max(1, Math.round(remainingMs / 60_000));
    }

    const newCardCount = data.cards.length;
    const unitPrice =
      data.unitPrice != null ? Number(data.unitPrice) : Number(party.unitPrice);
    const listTotalForNew = Number((unitPrice * newCardCount).toFixed(2));
    const finalTotalForNew = data.finalTotal ?? listTotalForNew;

    if (finalTotalForNew > listTotalForNew) {
      throw new BadRequestError(
        `The agreed total (₹${finalTotalForNew}) can't be MORE than the list price for these new cards (₹${listTotalForNew}) - adjust the rate or card count instead if more should genuinely be charged.`,
      );
    }
    const discountForNew = Number(
      (listTotalForNew - finalTotalForNew).toFixed(2),
    );
    if (discountForNew > 0 && !data.discountReason) {
      throw new BadRequestError(
        `A reason is required to discount ₹${discountForNew} off these new cards' list price (₹${listTotalForNew} → ₹${finalTotalForNew}).`,
      );
    }

    const devices = (party.gameEntitlements as any) ?? [];

    await sequelize.transaction(async (transaction: Transaction) => {
      for (const c of data.cards) {
        await cardService.issueGameCardWithinTransaction(
          creator,
          {
            cardType: "party",
            locationId: party.locationId,
            rfidUid: c.rfidUid,
            devices,
            validForMinutes,
            partyLabel: party.label,
            customerPackageId: party.customerPackageId ?? undefined,
            partyId: party.id,
          } as any,
          transaction,
        );
      }

      await party.update(
        {
          cardCount: party.cardCount + newCardCount,
          listTotal: (Number(party.listTotal) + listTotalForNew).toFixed(2),
          discountAmount: (
            Number(party.discountAmount) + discountForNew
          ).toFixed(2),
          discountReason:
            discountForNew > 0 ? data.discountReason : party.discountReason,
          finalTotal: (Number(party.finalTotal) + finalTotalForNew).toFixed(2),
        } as any,
        { transaction },
      );
    });

    const allCards = await Card.findAll({ where: { partyId: party.id } });
    return this.toDetail(party, allCards);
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
  //
  // ══════════════════════════════════════════════════════════════
  // FIXED - a confirmed real bug, found while testing: voiding a
  // walk-in party used to leave its auto-created Booking (see
  // CreatePartyModal.jsx's EOD NOTE) sitting there with status
  // "confirmed" forever. That stale booking then collided with
  // booking.service.ts's assertNoConflict same-day/same-
  // location/overlapping-time check the NEXT time a walk-in party was
  // created that day - the exact "This transaction already went
  // through..." / 409 error reported after voiding one party and
  // trying to create another. Now, voiding a party that has a linked
  // booking ALSO cancels that booking - but ONLY when it's safe to:
  // the booking's notes carry AUTO_WALKIN_BOOKING_MARKER, meaning it
  // was created FOR this party and nothing else ever used it. A real
  // booking a customer actually made (picked from the "Linked
  // booking" dropdown instead of walk-in) is never touched - only its
  // `price` was ever synced by createParty, never its lifecycle.
  //
  // Money already collected on that booking is NEVER edited on the
  // original BookingPayment row - this codebase never does that
  // (BookingPayment's own comment: "a payment record is never edited,
  // only ever appended"). Instead, exactly like a WalletTransaction
  // reversal or a corrected payment tender elsewhere in this
  // codebase, an OFFSETTING entry is inserted via
  // cashDrawerService.reverseMovementsForSource - the original
  // payment stays on record forever (full audit trail of what was
  // actually taken), but its effect on the cash drawer's running
  // balance and on EOD's party-revenue total is now genuinely
  // reversed, not silently left sitting there. See the matching fix
  // in eod.service.ts (bookingPayments now excludes a cancelled
  // booking's payments from its NET total) - these two fixes are a
  // pair, neither is complete without the other.
  // ══════════════════════════════════════════════════════════════
  async voidParty(creator: CreatorContext, partyId: string, reason: string) {
    const party = await this.findAccessible(creator, partyId);
    if (party.status === "voided") {
      throw new BadRequestError("This party is already voided");
    }

    let bookingCancelled = false;
    let moneyReversed = 0;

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

      if (party.bookingId) {
        const booking = await Booking.findOne({
          where: { id: party.bookingId, tenantId: creator.tenantId },
          transaction,
        });
        if (
          booking &&
          booking.status !== "cancelled" &&
          booking.status !== "completed" &&
          typeof booking.notes === "string" &&
          booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER)
        ) {
          await booking.update(
            {
              status: "cancelled",
              cancelledBy: creator.userId,
              cancelledAt: new Date(),
              cancelledReason: `Auto-created for party "${party.label}", which was voided (${reason})`,
            } as any,
            { transaction },
          );
          bookingCancelled = true;

          const payments = await BookingPayment.findAll({
            where: { bookingId: booking.id, tenantId: creator.tenantId },
            transaction,
          });
          moneyReversed = payments.reduce(
            (sum, p) => sum + Number(p.amount),
            0,
          );

          // NEW - actually reverse each payment's cash-drawer impact,
          // not just report the number. Deferred to AFTER this
          // transaction commits via Sequelize's own afterCommit hook -
          // the exact same convention cashDrawerHooks.service.ts
          // already uses for every other cash-drawer side effect in
          // this codebase, so a cash-drawer reversal can never "stick"
          // against a party-void that itself got rolled back, and
          // this transaction never risks a nested-transaction deadlock
          // against cashDrawerService's own internal locking.
          const paymentIds = payments.map((p) => p.id);
          const voidedBy = creator.userId;
          const partyLabel = party.label;
          transaction.afterCommit(() => {
            for (const paymentId of paymentIds) {
              cashDrawerService
                .reverseMovementsForSource(
                  "booking_payment",
                  paymentId,
                  voidedBy,
                  `Party "${partyLabel}" voided`,
                )
                .catch((err) =>
                  console.error(
                    "[Party] Cash drawer reversal after void failed:",
                    err,
                  ),
                );
            }
          });
        }
      }
    });

    return {
      id: party.id,
      status: "voided",
      bookingCancelled,
      // >0 only when this party's own auto-created booking is the one
      // that got cancelled AND money was actually taken on it - that
      // amount's cash-drawer entry (and EOD's party-revenue total) is
      // now genuinely reversed, not just flagged. If any of it was
      // physically handed over in cash, that part still needs handing
      // back to the customer - this fixes the BOOKS, not the drawer.
      moneyReversed: Number(moneyReversed.toFixed(2)),
    };
  }

  // ══════════════════════════════════════════════════════════════
  // NEW - the other half of the booking-completion flow: once an
  // event is actually over, every card issued FOR that party gets
  // reset back to a blank, reusable customer card in one action,
  // instead of a manager hunting down and decommissioning each RFID
  // one by one from the general card list. This is a convenience
  // wrapper, not a new decommission mechanism - each card still goes
  // through decommissionGameCard (card.service.ts) exactly as if
  // done individually, just looped here.
  //
  // Deliberately per-card, NOT one shared transaction: decommission-
  // GameCard already runs its own transaction per call (it has to -
  // it's also reachable standalone, outside any party context), and
  // a physical stack of cards being reset has no reason to succeed
  // or fail as one atomic unit - if 7 of 8 cards reset fine and the
  // 8th is jammed in a reader mid-tap or already reassigned
  // elsewhere, the other 7 should stay reset rather than rolling
  // back just because one was awkward. Results are collected per
  // card so the caller can see exactly which ones failed and why,
  // rather than one all-or-nothing error hiding which card was the
  // problem.
  //
  // Already-decommissioned cards (cardType === "customer") are
  // skipped up front rather than sent into decommissionGameCard,
  // which would otherwise throw on every single one of them - this
  // action is meant to be safely repeatable (e.g. called again after
  // a partial failure) without that noise.
  // ══════════════════════════════════════════════════════════════
  async decommissionAllCards(creator: CreatorContext, partyId: string) {
    const party = await this.findAccessible(creator, partyId);

    const cards = await Card.findAll({
      where: { partyId: party.id, cardType: { [Op.ne]: "customer" } },
    });

    if (cards.length === 0) {
      return {
        id: party.id,
        decommissioned: 0,
        failed: [] as { cardId: string; rfidUid: string; error: string }[],
      };
    }

    const failed: { cardId: string; rfidUid: string; error: string }[] = [];
    let decommissioned = 0;

    for (const card of cards) {
      try {
        await cardService.decommissionGameCard(creator, card.id);
        decommissioned += 1;
      } catch (err: any) {
        failed.push({
          cardId: card.id,
          rfidUid: card.rfidUid,
          error: err?.message ?? "Unknown error",
        });
      }
    }

    return { id: party.id, decommissioned, failed };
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

  private toDetail(
    party: Party,
    cards: Card[],
    bookingStatus: string | null = null,
  ) {
    return {
      id: party.id,
      locationId: party.locationId,
      bookingId: party.bookingId,
      // NEW - lets the frontend tell "this event is actually over"
      // (the booking is completed/cancelled) apart from "this party
      // record was voided" - different concepts, see getParty's
      // comment. null when there's no linked booking at all.
      bookingStatus,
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
      // NEW - same flag as listParties' row mapping (see that
      // comment): true only while at least one of these cards is
      // still a live Game Card, not yet reset back to "customer" by
      // decommissionAllCards. Derived here from the actual cards just
      // fetched, rather than a second query, since every caller of
      // toDetail already has them in hand.
      hasCardsToDecommission: cards.some((c) => c.cardType !== "customer"),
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
