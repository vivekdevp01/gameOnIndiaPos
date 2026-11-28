// // // // // src/services/party.service.ts
// // // // import { Op, Transaction } from "sequelize";
// // // // import sequelize from "../db/models/sequelize";
// // // // import Party from "../db/models/party";
// // // // import Card from "../db/models/card";
// // // // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // // // import Booking from "../db/models/booking";
// // // // import BookingPayment from "../db/models/bookingPayment";
// // // // import cashDrawerService from "./cashDrawer.service";
// // // // import Package from "../db/models/package";
// // // // import Location from "../db/models/location";
// // // // import User from "../db/models/user";
// // // // import Customer from "../db/models/customer";
// // // // import Device from "../db/models/device";
// // // // import cardService from "./card.service";
// // // // import cardRepository from "../repositories/card.repository";
// // // // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // // // import auditLogService from "./auditLog.service";
// // // // import {
// // // //   CreatePartyDTO,
// // // //   ListPartiesDTO,
// // // //   AddCardsToPartyDTO,
// // // //   SetPartyPricingDTO,
// // // //   RemovePartyCardsDTO,
// // // // } from "../dto/party.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   ForbiddenError,
// // // //   NotFoundError,
// // // // } from "../utils/errors/app.error";
// // // // import { istDayBounds } from "../utils/date.util";
// // // // import { assertDevicesUsable } from "../utils/deviceAccess.util";

// // // // // MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// // // // // writes into a walk-in booking's `notes` field when it auto-creates
// // // // // one behind the scenes. This is the ONLY way voidParty (below) can
// // // // // tell "a booking that only ever existed FOR this party, safe to
// // // // // cancel outright" apart from "a real booking a customer actually
// // // // // made, never touch it" - there is no boolean flag on Booking for
// // // // // this (adding one is a schema migration; this marker needed none).
// // // // const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

// // // // // NEW - a store manager can discount a party by at most this much on their
// // // // // own. Anything bigger needs the super admin. Cashiers can't discount at all.
// // // // const MANAGER_MAX_DISCOUNT_PCT = 10;
// // // // const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // class PartyService {
// // // //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       !creator.locationIds.includes(locationId)
// // // //     ) {
// // // //       throw new ForbiddenError(
// // // //         "You can only manage parties at your own branch",
// // // //       );
// // // //     }
// // // //   }

// // // //   // ══════════════════════════════════════════════════════════════
// // // //   // The core of Phase C: creates ONE party record and issues EVERY
// // // //   // one of its cards in a single call, all inside one transaction -
// // // //   // if any card fails (a duplicate RFID, say), the whole party is
// // // //   // rolled back, never left half-issued.
// // // //   //
// // // //   // List price vs. final price, explicitly: cards.length x unitPrice
// // // //   // is the LIST total - what the package/rate actually says N cards
// // // //   // should cost. finalTotal is what the manager actually agreed with
// // // //   // the customer. The difference becomes discountAmount, and is only
// // // //   // ever allowed WITH a reason attached - that reason, and the
// // // //   // discount's size, are exactly what shows a super admin in the EOD
// // // //   // report later (Phase D) when a manager gave money off.
// // // //   // ══════════════════════════════════════════════════════════════
// // // //   // NEW - who may give how much discount (see MANAGER_MAX_DISCOUNT_PCT).
// // // //   private assertDiscountAllowed(
// // // //     creator: CreatorContext,
// // // //     discountAmount: number,
// // // //     listTotal: number,
// // // //   ) {
// // // //     if (discountAmount <= 0.004) return;
// // // //     if (creator.role === "tenant_super_admin") return;
// // // //     if (creator.role === "location_admin") {
// // // //       const pct = listTotal > 0 ? (discountAmount / listTotal) * 100 : 100;
// // // //       if (pct > MANAGER_MAX_DISCOUNT_PCT + 0.0001) {
// // // //         throw new ForbiddenError(
// // // //           `A manager can give at most ${MANAGER_MAX_DISCOUNT_PCT}% discount (this one is ${pct.toFixed(1)}%). Ask the super admin for a bigger discount.`,
// // // //         );
// // // //       }
// // // //       return;
// // // //     }
// // // //     throw new ForbiddenError(
// // // //       `Only a manager (up to ${MANAGER_MAX_DISCOUNT_PCT}%) or the super admin can give a discount`,
// // // //     );
// // // //   }

// // // //   // NEW - total money received on a party's booking so far.
// // // //   private async paidOnBooking(
// // // //     tenantId: string,
// // // //     bookingId: string | null,
// // // //     transaction?: Transaction,
// // // //   ): Promise<number> {
// // // //     if (!bookingId) return 0;
// // // //     const rows = await BookingPayment.findAll({
// // // //       where: { tenantId, bookingId },
// // // //       attributes: ["amount"],
// // // //       transaction,
// // // //     });
// // // //     return r2(rows.reduce((sum, r) => sum + Number(r.amount), 0));
// // // //   }

// // // //   // NEW - the bill can only be changed while the party is open.
// // // //   private assertOpen(party: Party) {
// // // //     if (party.status === "voided") {
// // // //       throw new BadRequestError("This party is voided");
// // // //     }
// // // //     if (party.settledAt) {
// // // //       throw new BadRequestError(
// // // //         "This party is already settled - the bill is locked and nothing can be added, removed or discounted any more",
// // // //       );
// // // //     }
// // // //   }

// // // //   // NEW - a card counts as "used" once any of its games was played or a
// // // //   // soft-play session was started on it. Used cards are never taken off.
// // // //   private async usedCardIds(
// // // //     tenantId: string,
// // // //     cardIds: string[],
// // // //   ): Promise<Set<string>> {
// // // //     const used = new Set<string>();
// // // //     if (!cardIds.length) return used;
// // // //     const ent = (await sequelize.query(
// // // //       `SELECT DISTINCT card_id AS id FROM card_game_entitlements
// // // //         WHERE tenant_id = :tenantId AND card_id IN (:ids) AND plays_used > 0`,
// // // //       { replacements: { tenantId, ids: cardIds }, type: "SELECT" as any },
// // // //     )) as any[];
// // // //     for (const r of ent) used.add(String(r.id));
// // // //     try {
// // // //       const sp = (await sequelize.query(
// // // //         `SELECT DISTINCT card_id AS id FROM soft_play_sessions WHERE card_id IN (:ids)`,
// // // //         { replacements: { ids: cardIds }, type: "SELECT" as any },
// // // //       )) as any[];
// // // //       for (const r of sp) used.add(String(r.id));
// // // //     } catch {
// // // //       // soft play isn't installed on every deployment - then nothing is used
// // // //     }
// // // //     return used;
// // // //   }

// // // //   // NEW - keep the booking's price equal to the party's final total (the same
// // // //   // rule createParty already follows).
// // // //   private async syncBookingPrice(
// // // //     party: Party,
// // // //     finalTotal: number,
// // // //     transaction: Transaction,
// // // //   ) {
// // // //     if (!party.bookingId) return;
// // // //     await Booking.update({ price: finalTotal.toFixed(2) } as any, {
// // // //       where: { id: party.bookingId, tenantId: party.tenantId },
// // // //       transaction,
// // // //     });
// // // //   }

// // // //   async createParty(creator: CreatorContext, data: CreatePartyDTO) {
// // // //     this.assertLocationAllowed(creator, data.locationId);

// // // //     let pkg: Package | null = null;
// // // //     if (data.packageId) {
// // // //       pkg = await Package.findOne({
// // // //         where: { id: data.packageId, tenantId: creator.tenantId },
// // // //       });
// // // //       if (!pkg) {
// // // //         throw new BadRequestError(`Package ${data.packageId} not found`);
// // // //       }
// // // //     }

// // // //     let booking: Booking | null = null;
// // // //     if (data.bookingId) {
// // // //       booking = await Booking.findOne({
// // // //         where: { id: data.bookingId, tenantId: creator.tenantId },
// // // //       });
// // // //       if (!booking) {
// // // //         throw new BadRequestError(`Booking ${data.bookingId} not found`);
// // // //       }
// // // //       if (booking.locationId !== data.locationId) {
// // // //         throw new BadRequestError(
// // // //           "This booking belongs to a different branch than this party",
// // // //         );
// // // //       }
// // // //       if (booking.status === "cancelled") {
// // // //         throw new BadRequestError(
// // // //           "Can't create a party against a cancelled booking",
// // // //         );
// // // //       }
// // // //     }

// // // //     // NEW - games: use what was sent, else the package's preset games.
// // // //     const devices =
// // // //       data.devices && data.devices.length > 0
// // // //         ? data.devices
// // // //         : ((pkg?.defaultDevices as any[] | null) ?? []).map((d: any) => ({
// // // //             deviceId: d.deviceId,
// // // //             ...(d.maxPlays != null ? { maxPlays: d.maxPlays } : {}),
// // // //           }));
// // // //     if (devices.length === 0) {
// // // //       throw new BadRequestError(
// // // //         "At least one allowed game is required for a party card (pick games, or choose a package that has games set)",
// // // //       );
// // // //     }
// // // //     // NEW - games may come from any branch the caller is allowed to use
// // // //     // (super admin: all branches of the tenant).
// // // //     // Games of a package the caller may use are pre-approved by the super
// // // //     // admin (this is how a 2-branch package works for a branch manager).
// // // //     const pkgPreset: string[] =
// // // //       pkg &&
// // // //       (creator.role === "tenant_super_admin" ||
// // // //         creator.locationIds.includes(pkg.locationId))
// // // //         ? ((pkg.defaultDevices as any[] | null) ?? []).map(
// // // //             (d: any) => d.deviceId,
// // // //           )
// // // //         : [];
// // // //     await assertDevicesUsable(
// // // //       creator,
// // // //       devices.map((d: any) => d.deviceId),
// // // //       pkgPreset,
// // // //     );

// // // //     const cardCount = data.cards.length;
// // // //     // FIXED - a packageId used to only supply the DEFAULT rate; a
// // // //     // caller-supplied unitPrice silently overrode it with no check
// // // //     // that it matched, so a package's real price could be undercut
// // // //     // (e.g. sent as ₹1 instead of the package's real ₹500) with zero
// // // //     // discountReason, zero audit trail, and no flag in EOD's
// // // //     // Discount Breakdown - the exact discount-accounting path this
// // // //     // schema otherwise enforces everywhere else. Once a package is
// // // //     // given, its basePrice is now the ONLY source for unitPrice; the
// // // //     // only way to charge less is finalTotal + a reason, same as
// // // //     // every other discount in this codebase.
// // // //     // CHANGED - no rate at all is allowed now (0 = "to be settled later").
// // // //     const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice ?? 0);
// // // //     const listTotal = Number((unitPrice * cardCount).toFixed(2));
// // // //     const finalTotal = data.finalTotal ?? listTotal;

// // // //     if (finalTotal > listTotal) {
// // // //       throw new BadRequestError(
// // // //         `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
// // // //       );
// // // //     }
// // // //     const discountAmount = Number((listTotal - finalTotal).toFixed(2));
// // // //     if (discountAmount > 0 && !data.discountReason) {
// // // //       throw new BadRequestError(
// // // //         `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
// // // //       );
// // // //     }
// // // //     // NEW - manager max 10%, cashier none, super admin any.
// // // //     this.assertDiscountAllowed(creator, discountAmount, listTotal);
// // // //     // NEW - the agreed total can't be below what's already been collected on
// // // //     // this booking (there are no refunds).
// // // //     if (booking) {
// // // //       const alreadyPaid = await this.paidOnBooking(
// // // //         creator.tenantId,
// // // //         booking.id,
// // // //       );
// // // //       if (finalTotal + 0.005 < alreadyPaid) {
// // // //         throw new BadRequestError(
// // // //           `₹${alreadyPaid} advance is already collected, but ${cardCount} card(s) come to only ₹${finalTotal}. The party total can't be below the advance - add more cards, ask a manager to raise the rate, or cancel the booking and refund the advance.`,
// // // //         );
// // // //       }
// // // //     }

// // // //     // Duplicate RFIDs within the same request would otherwise let one
// // // //     // physical tag silently claim two of the party's "N cards" -
// // // //     // caught here, before any card is touched, rather than as a
// // // //     // confusing partial failure mid-transaction.
// // // //     const rfids = data.cards.map((c) => c.rfidUid);
// // // //     if (new Set(rfids).size !== rfids.length) {
// // // //       throw new BadRequestError(
// // // //         "The same RFID was listed more than once for this party",
// // // //       );
// // // //     }

// // // //     const result = await sequelize.transaction(
// // // //       async (transaction: Transaction) => {
// // // //         const party = await Party.create(
// // // //           {
// // // //             tenantId: creator.tenantId,
// // // //             locationId: data.locationId,
// // // //             bookingId: data.bookingId ?? null,
// // // //             packageId: data.packageId ?? null,
// // // //             customerPackageId: data.customerPackageId ?? null,
// // // //             label: data.label.trim(),
// // // //             category: data.category,
// // // //             cardCount,
// // // //             unitPrice: unitPrice.toFixed(2),
// // // //             listTotal: listTotal.toFixed(2),
// // // //             discountAmount: discountAmount.toFixed(2),
// // // //             discountReason: data.discountReason ?? null,
// // // //             finalTotal: finalTotal.toFixed(2),
// // // //             softPlayMinutes: data.softPlayMinutes ?? null,
// // // //             gameEntitlements: devices,
// // // //             createdBy: creator.userId,
// // // //           } as any,
// // // //           { transaction },
// // // //         );

// // // //         const cards: Card[] = [];
// // // //         for (const c of data.cards) {
// // // //           const card = await cardService.issueGameCardWithinTransaction(
// // // //             creator,
// // // //             {
// // // //               cardType: "party",
// // // //               locationId: data.locationId,
// // // //               rfidUid: c.rfidUid,
// // // //               devices,
// // // //               validForMinutes: data.durationMinutes,
// // // //               partyLabel: data.label.trim(),
// // // //               customerPackageId: data.customerPackageId,
// // // //               partyId: party.id,
// // // //             } as any,
// // // //             transaction,
// // // //           );
// // // //           cards.push(card);
// // // //         }

// // // //         // The party's final price is the authoritative, final charge -
// // // //         // sync it onto the booking so balanceDue (computed as
// // // //         // booking.price - amountPaid, in booking.service.ts) is
// // // //         // correct the moment the party is created, without needing a
// // // //         // separate "edit booking price" step.
// // // //         if (booking) {
// // // //           await booking.update({ price: finalTotal.toFixed(2) } as any, {
// // // //             transaction,
// // // //           });
// // // //         }

// // // //         return { party, cards };
// // // //       },
// // // //     );

// // // //     return this.toDetail(result.party, result.cards);
// // // //   }

// // // //   async getParty(creator: CreatorContext, partyId: string) {
// // // //     const party = await this.findAccessible(creator, partyId);
// // // //     const cards = await Card.findAll({ where: { partyId: party.id } });
// // // //     // NEW - the linked booking's status, so the frontend can tell "this
// // // //     // event is over" (booking completed/cancelled) apart from "this
// // // //     // party record was a mistake" (party.status === voided) - two
// // // //     // genuinely different things that used to look identical to the
// // // //     // UI (addCardsToPartyModal had no way to know the event was
// // // //     // already over, so it would happily let staff add cards to a
// // // //     // finished party and only find out from a cryptic 400 on submit).
// // // //     const booking = party.bookingId
// // // //       ? await Booking.findOne({
// // // //           where: { id: party.bookingId, tenantId: creator.tenantId },
// // // //           attributes: ["id", "status"],
// // // //         })
// // // //       : null;
// // // //     return this.toDetail(party, cards, booking?.status ?? null);
// // // //   }

// // // //   async listParties(creator: CreatorContext, filters: ListPartiesDTO) {
// // // //     const where: any = { tenantId: creator.tenantId };
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       if (filters.locationId) where.locationId = filters.locationId;
// // // //     } else {
// // // //       where.locationId = { [Op.in]: creator.locationIds };
// // // //     }
// // // //     if (filters.bookingId) where.bookingId = filters.bookingId;
// // // //     // FIXED - was new Date(`${dateStr}T00:00:00`) with no UTC offset,
// // // //     // which this codebase's date.util.ts header comment exists
// // // //     // specifically to warn against: parsed in the SERVER's timezone
// // // //     // (UTC on Railway), not IST, silently shifting the whole day's
// // // //     // filter by 5h30m. A party created just after midnight IST could
// // // //     // be missed when filtering for "today," or wrongly included when
// // // //     // filtering for "yesterday." Every other report in this codebase
// // // //     // already uses istDayBounds - this was the one file that didn't.
// // // //     if (filters.startDate || filters.endDate) {
// // // //       const { start, end } = istDayBounds(
// // // //         filters.startDate ?? filters.endDate!,
// // // //         filters.endDate ?? filters.startDate,
// // // //       );
// // // //       where.createdAt = {};
// // // //       if (filters.startDate) where.createdAt[Op.gte] = start;
// // // //       if (filters.endDate) where.createdAt[Op.lte] = end;
// // // //     }

// // // //     // FIXED - the real cause of GET /parties 500ing every time
// // // //     // ("You have an error in your SQL syntax ... near ''20''" - a
// // // //     // LIMIT clause with a quoted string instead of a number). This
// // // //     // route has no validateRequestQuery/Zod coercion on it (unlike
// // // //     // POST /parties), so req.query.page/pageSize always arrive as
// // // //     // STRINGS straight off the URL ("20", not 20). "20" > 0 is still
// // // //     // true in JS, so the old `filters.pageSize && filters.pageSize >
// // // //     // 0 ? filters.pageSize : 25` kept the STRING "20" instead of
// // // //     // falling through to the numeric default - and Sequelize/mysql2
// // // //     // renders a string `limit` as a quoted literal, which MySQL
// // // //     // rejects outright. Number(...) here forces a real number before
// // // //     // it ever reaches Sequelize.
// // // //     const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
// // // //     const pageSize =
// // // //       Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 25;

// // // //     const { rows, count } = await Party.findAndCountAll({
// // // //       where,
// // // //       include: [
// // // //         { model: Location, attributes: ["id", "name"] },
// // // //         { model: User, as: "creator", attributes: ["id", "name"] },
// // // //         // NEW - status only, just enough for the list view to grey out
// // // //         // "Add Cards" once the event is actually over (booking
// // // //         // completed/cancelled) without a separate request per row.
// // // //         { model: Booking, attributes: ["id", "status"], required: false },
// // // //       ],
// // // //       order: [["createdAt", "DESC"]],
// // // //       limit: pageSize,
// // // //       offset: (page - 1) * pageSize,
// // // //     });

// // // //     // NEW - one grouped count query for this whole page of parties,
// // // //     // rather than a per-row lookup, to answer "is there anything LEFT
// // // //     // to decommission here" without fetching every card's full row.
// // // //     // A card still counts as "not yet decommissioned" as long as its
// // // //     // cardType hasn't been reset back to "customer" -
// // // //     // decommissionGameCard (card.service.ts) is what flips that, and
// // // //     // decommissionAllCards (below) is what loops it per card - once
// // // //     // every one of a party's cards has gone through that, this count
// // // //     // drops to zero and the frontend can stop offering the button
// // // //     // (same party staff don't need to repeat, and no misleading
// // // //     // "0 decommissioned" toast if they tried anyway).
// // // //     const partyIds = rows.map((p: any) => p.id);
// // // //     const undecommissionedCounts =
// // // //       partyIds.length > 0
// // // //         ? await Card.findAll({
// // // //             where: {
// // // //               partyId: { [Op.in]: partyIds },
// // // //               cardType: { [Op.ne]: "customer" },
// // // //             },
// // // //             attributes: [
// // // //               "partyId",
// // // //               [sequelize.fn("COUNT", sequelize.col("id")), "count"],
// // // //             ],
// // // //             group: ["partyId"],
// // // //             raw: true,
// // // //           })
// // // //         : [];
// // // //     const undecommissionedByParty = new Map<string, number>(
// // // //       undecommissionedCounts.map((r: any) => [r.partyId, Number(r.count)]),
// // // //     );

// // // //     // NEW - when each listed party's cards stop working (latest card expiry),
// // // //     // so the POS can show "time left" on every running party.
// // // //     const endRows =
// // // //       partyIds.length > 0
// // // //         ? ((await Card.findAll({
// // // //             where: { partyId: { [Op.in]: partyIds } },
// // // //             attributes: [
// // // //               "partyId",
// // // //               [sequelize.fn("MAX", sequelize.col("expires_at")), "endsAt"],
// // // //             ],
// // // //             group: ["partyId"],
// // // //             raw: true,
// // // //           })) as any[])
// // // //         : [];
// // // //     const endsAtByParty = new Map<string, any>(
// // // //       endRows.map((r: any) => [r.partyId, r.endsAt]),
// // // //     );

// // // //     // NEW - how much has been collected on each listed party's booking.
// // // //     const bookingIds = rows.map((p: any) => p.bookingId).filter(Boolean);
// // // //     const paidRows =
// // // //       bookingIds.length > 0
// // // //         ? ((await BookingPayment.findAll({
// // // //             where: {
// // // //               tenantId: creator.tenantId,
// // // //               bookingId: { [Op.in]: bookingIds },
// // // //             },
// // // //             attributes: [
// // // //               "bookingId",
// // // //               [sequelize.fn("SUM", sequelize.col("amount")), "paid"],
// // // //             ],
// // // //             group: ["bookingId"],
// // // //             raw: true,
// // // //           })) as any[])
// // // //         : [];
// // // //     const paidByBooking = new Map<string, number>(
// // // //       paidRows.map((r: any) => [r.bookingId, Number(r.paid)]),
// // // //     );

// // // //     return {
// // // //       parties: rows.map((p: any) => ({
// // // //         id: p.id,
// // // //         label: p.label,
// // // //         category: p.category,
// // // //         cardCount: p.cardCount,
// // // //         listTotal: p.listTotal,
// // // //         discountAmount: p.discountAmount,
// // // //         discountReason: p.discountReason,
// // // //         finalTotal: p.finalTotal,
// // // //         status: p.status,
// // // //         // NEW - open/settled/voided + money collected vs still due
// // // //         billingStatus: this.billingStatusOf(p),
// // // //         settledAt: p.settledAt ?? null,
// // // //         bookingId: p.bookingId ?? null,
// // // //         endsAt: endsAtByParty.get(p.id) ?? null,
// // // //         // NEW - the party's own per-card rate (POS 'add card' uses it)
// // // //         unitPrice: Number(p.unitPrice),
// // // //         amountPaid: r2(paidByBooking.get(p.bookingId) ?? 0),
// // // //         balanceDue: p.bookingId
// // // //           ? Math.max(
// // // //               0,
// // // //               r2(Number(p.finalTotal) - (paidByBooking.get(p.bookingId) ?? 0)),
// // // //             )
// // // //           : 0,
// // // //         // NEW - "completed"/"cancelled" means the event is over, even
// // // //         // though the PARTY record itself is still "active" (status
// // // //         // only ever flips to "voided" for a mistaken entry - two
// // // //         // different concepts, see getParty's comment).
// // // //         bookingStatus: p.Booking?.status ?? null,
// // // //         // NEW - true only while at least one of this party's cards is
// // // //         // still a live Game Card (not yet reset to "customer"). Once
// // // //         // decommissionAllCards has gone through every card, this goes
// // // //         // false and the frontend hides the "Decommission All Cards"
// // // //         // button instead of leaving it there to be clicked again on
// // // //         // an already-empty party.
// // // //         hasCardsToDecommission: (undecommissionedByParty.get(p.id) ?? 0) > 0,
// // // //         branchName: p.Location?.name ?? null,
// // // //         createdByName: p.creator?.name ?? null,
// // // //         createdAt: p.createdAt,
// // // //       })),
// // // //       pagination: {
// // // //         page,
// // // //         pageSize,
// // // //         total: count,
// // // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // // //       },
// // // //     };
// // // //   }

// // // //   // ══════════════════════════════════════════════════════════════
// // // //   // NEW - adds MORE cards to a party that's already running (e.g. 5
// // // //   // kids got cards already, 2 more just showed up for the SAME
// // // //   // birthday party) - without creating a second, disconnected Party
// // // //   // record. Every new card is issued with the SAME partyId as the
// // // //   // existing ones (via issueGameCardWithinTransaction's partyId
// // // //   // param, exactly like createParty uses it above), so its usage -
// // // //   // device taps, soft play, everything the Game Card Usage Report and
// // // //   // getParty's own card list already query by partyId - ties back to
// // // //   // this one party automatically. There is nothing to "link up"
// // // //   // afterwards; this is the whole point of this endpoint existing.
// // // //   //
// // // //   // Two things are deliberately COPIED from the party's own existing,
// // // //   // still-active cards rather than asked for again in the request:
// // // //   //   - which games/devices the new cards can play (the party's own
// // // //   //     gameEntitlements - every card in one party plays the same
// // // //   //     games, same as createParty's rule)
// // // //   //   - WHEN the new cards expire - BY DEFAULT they get the party's
// // // //   //     REMAINING time (an existing active card's expiresAt minus
// // // //   //     now), not a fresh full duration. A kid who joins an hour into
// // // //   //     a 2-hour party can't end up with cards valid for a fresh 2
// // // //   //     hours of their own; they stop when the rest of the party does.
// // // //   //     Passing data.durationMinutes explicitly OVERRIDES this and
// // // //   //     gives the new cards their own fresh window instead - staff's
// // // //   //     call, for whenever that's genuinely what's needed (the event
// // // //   //     itself ran long, say).
// // // //   // If every one of the party's existing cards has already expired
// // // //   // or been decommissioned AND no explicit durationMinutes was given,
// // // //   // there's nothing to match the new cards' timing against - this
// // // //   // throws (telling the caller to pass a custom duration, or create a
// // // //   // fresh party) rather than silently guessing a window.
// // // //   //
// // // //   // Pricing: defaults to the party's own existing unitPrice for the
// // // //   // new cards, ADDED ON TOP of the party's existing cardCount/
// // // //   // listTotal/finalTotal/discountAmount - same list-vs-final/
// // // //   // discount-reason accounting createParty enforces, just scoped to
// // // //   // this top-up batch. A discount reason already on the party is left
// // // //   // untouched unless THIS batch itself needs one.
// // // //   // ══════════════════════════════════════════════════════════════
// // // //   async addCardsToParty(
// // // //     creator: CreatorContext,
// // // //     partyId: string,
// // // //     data: AddCardsToPartyDTO,
// // // //   ) {
// // // //     const party = await this.findAccessible(creator, partyId);
// // // //     if (party.status === "voided") {
// // // //       throw new BadRequestError(
// // // //         "This party is voided - create a new party instead of adding cards to it",
// // // //       );
// // // //     }
// // // //     // NEW - a settled party is locked.
// // // //     this.assertOpen(party);
// // // //     // NEW - a cashier can't undercut the party's rate for the new cards
// // // //     // (that would be a discount with no reason / no cap).
// // // //     if (
// // // //       creator.role === "cashier" &&
// // // //       data.unitPrice != null &&
// // // //       Math.abs(Number(data.unitPrice) - Number(party.unitPrice)) > 0.004
// // // //     ) {
// // // //       throw new ForbiddenError(
// // // //         "Only a manager or the super admin can change the per-card rate",
// // // //       );
// // // //     }

// // // //     // NEW - once the linked booking is completed (or cancelled), the
// // // //     // event is over - no custom durationMinutes override should be
// // // //     // able to sneak new cards in after that, which is exactly the
// // // //     // loophole a "match" vs "custom" duration choice would otherwise
// // // //     // leave open (match-mode already throws once cards expire, but
// // // //     // custom-mode has no natural stopping point of its own). Void
// // // //     // stays available regardless - voiding a party is correcting a
// // // //     // mistaken record, a different action from issuing new cards for
// // // //     // a finished event, and the two shouldn't be coupled.
// // // //     if (party.bookingId) {
// // // //       const booking = await Booking.findOne({
// // // //         where: { id: party.bookingId, tenantId: creator.tenantId },
// // // //         attributes: ["id", "status"],
// // // //       });
// // // //       if (
// // // //         booking &&
// // // //         (booking.status === "completed" || booking.status === "cancelled")
// // // //       ) {
// // // //         throw new BadRequestError(
// // // //           `This party's booking is already ${booking.status} - the event is over, so no more cards can be added. Decommission the party's cards instead if they need freeing up.`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const rfids = data.cards.map((c) => c.rfidUid);
// // // //     if (new Set(rfids).size !== rfids.length) {
// // // //       throw new BadRequestError(
// // // //         "The same RFID was listed more than once for this request",
// // // //       );
// // // //     }

// // // //     // Timing: "match" (default - data.durationMinutes omitted) copies
// // // //     // the REMAINING time off one of the party's own still-active
// // // //     // cards, via the latest-expiring one as the template. An explicit
// // // //     // data.durationMinutes instead gives these new cards their OWN
// // // //     // fresh window, deliberately independent of the rest of the
// // // //     // party - for when staff genuinely wants that (the event itself
// // // //     // got extended, say), not just as a default anyone could land on
// // // //     // by accident.
// // // //     let validForMinutes: number;
// // // //     if (data.durationMinutes != null) {
// // // //       validForMinutes = Math.max(1, Math.round(data.durationMinutes));
// // // //     } else {
// // // //       const existingCards = await Card.findAll({
// // // //         where: { partyId: party.id, status: "active" },
// // // //         order: [["expiresAt", "DESC"]],
// // // //       });
// // // //       const template = existingCards[0];
// // // //       if (!template) {
// // // //         throw new BadRequestError(
// // // //           "None of this party's cards are still active, so there's nothing to match the new cards' timing to - give these new cards a custom duration instead, or create a new party",
// // // //         );
// // // //       }
// // // //       const remainingMs = template.expiresAt
// // // //         ? new Date(template.expiresAt as any).getTime() - Date.now()
// // // //         : null;
// // // //       if (remainingMs == null || remainingMs <= 0) {
// // // //         throw new BadRequestError(
// // // //           "This party's cards have already expired - give these new cards a custom duration instead, or create a new party",
// // // //         );
// // // //       }
// // // //       validForMinutes = Math.max(1, Math.round(remainingMs / 60_000));
// // // //     }

// // // //     const newCardCount = data.cards.length;
// // // //     const unitPrice =
// // // //       data.unitPrice != null ? Number(data.unitPrice) : Number(party.unitPrice);
// // // //     const listTotalForNew = Number((unitPrice * newCardCount).toFixed(2));
// // // //     const finalTotalForNew = data.finalTotal ?? listTotalForNew;

// // // //     if (finalTotalForNew > listTotalForNew) {
// // // //       throw new BadRequestError(
// // // //         `The agreed total (₹${finalTotalForNew}) can't be MORE than the list price for these new cards (₹${listTotalForNew}) - adjust the rate or card count instead if more should genuinely be charged.`,
// // // //       );
// // // //     }
// // // //     const discountForNew = Number(
// // // //       (listTotalForNew - finalTotalForNew).toFixed(2),
// // // //     );
// // // //     if (discountForNew > 0 && !data.discountReason) {
// // // //       throw new BadRequestError(
// // // //         `A reason is required to discount ₹${discountForNew} off these new cards' list price (₹${listTotalForNew} → ₹${finalTotalForNew}).`,
// // // //       );
// // // //     }

// // // //     // NEW - manager max 10%, cashier none, super admin any.
// // // //     this.assertDiscountAllowed(creator, discountForNew, listTotalForNew);

// // // //     const devices = (party.gameEntitlements as any) ?? [];

// // // //     await sequelize.transaction(async (transaction: Transaction) => {
// // // //       for (const c of data.cards) {
// // // //         await cardService.issueGameCardWithinTransaction(
// // // //           creator,
// // // //           {
// // // //             cardType: "party",
// // // //             locationId: party.locationId,
// // // //             rfidUid: c.rfidUid,
// // // //             devices,
// // // //             validForMinutes,
// // // //             partyLabel: party.label,
// // // //             customerPackageId: party.customerPackageId ?? undefined,
// // // //             partyId: party.id,
// // // //           } as any,
// // // //           transaction,
// // // //         );
// // // //       }

// // // //       await party.update(
// // // //         {
// // // //           cardCount: party.cardCount + newCardCount,
// // // //           listTotal: (Number(party.listTotal) + listTotalForNew).toFixed(2),
// // // //           discountAmount: (
// // // //             Number(party.discountAmount) + discountForNew
// // // //           ).toFixed(2),
// // // //           discountReason:
// // // //             discountForNew > 0 ? data.discountReason : party.discountReason,
// // // //           finalTotal: (Number(party.finalTotal) + finalTotalForNew).toFixed(2),
// // // //         } as any,
// // // //         { transaction },
// // // //       );
// // // //       // FIXED - the booking's price used to stay at the OLD total when cards
// // // //       // were added, so "balance due" never grew with them.
// // // //       await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
// // // //     });

// // // //     const allCards = await Card.findAll({ where: { partyId: party.id } });
// // // //     return this.toDetail(party, allCards);
// // // //   }

// // // //   // Voids a party WITHOUT touching the physical cards themselves -
// // // //   // they stay exactly as issued (still active, still usable for the
// // // //   // rest of the event). This only corrects the PARTY RECORD (a
// // // //   // mistaken entry, a duplicate party created by accident) and its
// // // //   // card-count/revenue reporting - matching the same isReversed /
// // // //   // isVoided pattern already used throughout this codebase
// // // //   // (wallet_transactions, party_card_assignments). If the cards
// // // //   // themselves genuinely need freeing up, decommissionGameCard
// // // //   // (card.service.ts) handles that separately, per card.
// // // //   //
// // // //   // ══════════════════════════════════════════════════════════════
// // // //   // FIXED - a confirmed real bug, found while testing: voiding a
// // // //   // walk-in party used to leave its auto-created Booking (see
// // // //   // CreatePartyModal.jsx's EOD NOTE) sitting there with status
// // // //   // "confirmed" forever. That stale booking then collided with
// // // //   // booking.service.ts's assertNoConflict same-day/same-
// // // //   // location/overlapping-time check the NEXT time a walk-in party was
// // // //   // created that day - the exact "This transaction already went
// // // //   // through..." / 409 error reported after voiding one party and
// // // //   // trying to create another. Now, voiding a party that has a linked
// // // //   // booking ALSO cancels that booking - but ONLY when it's safe to:
// // // //   // the booking's notes carry AUTO_WALKIN_BOOKING_MARKER, meaning it
// // // //   // was created FOR this party and nothing else ever used it. A real
// // // //   // booking a customer actually made (picked from the "Linked
// // // //   // booking" dropdown instead of walk-in) is never touched - only its
// // // //   // `price` was ever synced by createParty, never its lifecycle.
// // // //   //
// // // //   // Money already collected on that booking is NEVER edited on the
// // // //   // original BookingPayment row - this codebase never does that
// // // //   // (BookingPayment's own comment: "a payment record is never edited,
// // // //   // only ever appended"). Instead, exactly like a WalletTransaction
// // // //   // reversal or a corrected payment tender elsewhere in this
// // // //   // codebase, an OFFSETTING entry is inserted via
// // // //   // cashDrawerService.reverseMovementsForSource - the original
// // // //   // payment stays on record forever (full audit trail of what was
// // // //   // actually taken), but its effect on the cash drawer's running
// // // //   // balance and on EOD's party-revenue total is now genuinely
// // // //   // reversed, not silently left sitting there. See the matching fix
// // // //   // in eod.service.ts (bookingPayments now excludes a cancelled
// // // //   // booking's payments from its NET total) - these two fixes are a
// // // //   // pair, neither is complete without the other.
// // // //   // ══════════════════════════════════════════════════════════════
// // // //   async voidParty(creator: CreatorContext, partyId: string, reason: string) {
// // // //     const party = await this.findAccessible(creator, partyId);
// // // //     if (party.status === "voided") {
// // // //       throw new BadRequestError("This party is already voided");
// // // //     }
// // // //     // NEW - no refunds, so a settled party can't be voided either. (A test
// // // //     // party is removed by the super admin with "Remove test party".)
// // // //     if (party.settledAt) {
// // // //       throw new BadRequestError(
// // // //         "This party is settled and locked, so it can't be voided. If it was only a test, the super admin can remove it.",
// // // //       );
// // // //     }

// // // //     let bookingCancelled = false;
// // // //     let moneyReversed = 0;

// // // //     await sequelize.transaction(async (transaction: Transaction) => {
// // // //       await party.update(
// // // //         {
// // // //           status: "voided",
// // // //           voidedAt: new Date(),
// // // //           voidedBy: creator.userId,
// // // //           voidReason: reason,
// // // //         } as any,
// // // //         { transaction },
// // // //       );
// // // //       await PartyCardAssignment.update(
// // // //         {
// // // //           isVoided: true,
// // // //           voidedAt: new Date(),
// // // //           voidedBy: creator.userId,
// // // //           voidReason: reason,
// // // //         } as any,
// // // //         { where: { partyId: party.id, isVoided: false }, transaction },
// // // //       );

// // // //       if (party.bookingId) {
// // // //         const booking = await Booking.findOne({
// // // //           where: { id: party.bookingId, tenantId: creator.tenantId },
// // // //           transaction,
// // // //         });
// // // //         if (
// // // //           booking &&
// // // //           booking.status !== "cancelled" &&
// // // //           booking.status !== "completed" &&
// // // //           typeof booking.notes === "string" &&
// // // //           booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER)
// // // //         ) {
// // // //           await booking.update(
// // // //             {
// // // //               status: "cancelled",
// // // //               cancelledBy: creator.userId,
// // // //               cancelledAt: new Date(),
// // // //               cancelledReason: `Auto-created for party "${party.label}", which was voided (${reason})`,
// // // //             } as any,
// // // //             { transaction },
// // // //           );
// // // //           bookingCancelled = true;

// // // //           const payments = await BookingPayment.findAll({
// // // //             where: { bookingId: booking.id, tenantId: creator.tenantId },
// // // //             transaction,
// // // //           });
// // // //           moneyReversed = payments.reduce(
// // // //             (sum, p) => sum + Number(p.amount),
// // // //             0,
// // // //           );

// // // //           // NEW - actually reverse each payment's cash-drawer impact,
// // // //           // not just report the number. Deferred to AFTER this
// // // //           // transaction commits via Sequelize's own afterCommit hook -
// // // //           // the exact same convention cashDrawerHooks.service.ts
// // // //           // already uses for every other cash-drawer side effect in
// // // //           // this codebase, so a cash-drawer reversal can never "stick"
// // // //           // against a party-void that itself got rolled back, and
// // // //           // this transaction never risks a nested-transaction deadlock
// // // //           // against cashDrawerService's own internal locking.
// // // //           const paymentIds = payments.map((p) => p.id);
// // // //           const voidedBy = creator.userId;
// // // //           const partyLabel = party.label;
// // // //           transaction.afterCommit(() => {
// // // //             for (const paymentId of paymentIds) {
// // // //               cashDrawerService
// // // //                 .reverseMovementsForSource(
// // // //                   "booking_payment",
// // // //                   paymentId,
// // // //                   voidedBy,
// // // //                   `Party "${partyLabel}" voided`,
// // // //                 )
// // // //                 .catch((err) =>
// // // //                   console.error(
// // // //                     "[Party] Cash drawer reversal after void failed:",
// // // //                     err,
// // // //                   ),
// // // //                 );
// // // //             }
// // // //           });
// // // //         }
// // // //       }
// // // //     });

// // // //     // NEW - a voided party's cards must stop working. Each card is reset on its
// // // //     // own, so one jammed card never blocks the rest; failures are reported.
// // // //     const decommission = await this.decommissionAllCards(creator, party.id);

// // // //     return {
// // // //       id: party.id,
// // // //       status: "voided",
// // // //       decommission,
// // // //       bookingCancelled,
// // // //       // >0 only when this party's own auto-created booking is the one
// // // //       // that got cancelled AND money was actually taken on it - that
// // // //       // amount's cash-drawer entry (and EOD's party-revenue total) is
// // // //       // now genuinely reversed, not just flagged. If any of it was
// // // //       // physically handed over in cash, that part still needs handing
// // // //       // back to the customer - this fixes the BOOKS, not the drawer.
// // // //       moneyReversed: Number(moneyReversed.toFixed(2)),
// // // //     };
// // // //   }

// // // //   // ══════════════════════════════════════════════════════════════
// // // //   // NEW - the other half of the booking-completion flow: once an
// // // //   // event is actually over, every card issued FOR that party gets
// // // //   // reset back to a blank, reusable customer card in one action,
// // // //   // instead of a manager hunting down and decommissioning each RFID
// // // //   // one by one from the general card list. This is a convenience
// // // //   // wrapper, not a new decommission mechanism - each card still goes
// // // //   // through decommissionGameCard (card.service.ts) exactly as if
// // // //   // done individually, just looped here.
// // // //   //
// // // //   // Deliberately per-card, NOT one shared transaction: decommission-
// // // //   // GameCard already runs its own transaction per call (it has to -
// // // //   // it's also reachable standalone, outside any party context), and
// // // //   // a physical stack of cards being reset has no reason to succeed
// // // //   // or fail as one atomic unit - if 7 of 8 cards reset fine and the
// // // //   // 8th is jammed in a reader mid-tap or already reassigned
// // // //   // elsewhere, the other 7 should stay reset rather than rolling
// // // //   // back just because one was awkward. Results are collected per
// // // //   // card so the caller can see exactly which ones failed and why,
// // // //   // rather than one all-or-nothing error hiding which card was the
// // // //   // problem.
// // // //   //
// // // //   // Already-decommissioned cards (cardType === "customer") are
// // // //   // skipped up front rather than sent into decommissionGameCard,
// // // //   // which would otherwise throw on every single one of them - this
// // // //   // action is meant to be safely repeatable (e.g. called again after
// // // //   // a partial failure) without that noise.
// // // //   // ══════════════════════════════════════════════════════════════
// // // //   async decommissionAllCards(creator: CreatorContext, partyId: string) {
// // // //     const party = await this.findAccessible(creator, partyId);

// // // //     const cards = await Card.findAll({
// // // //       where: { partyId: party.id, cardType: { [Op.ne]: "customer" } },
// // // //     });

// // // //     if (cards.length === 0) {
// // // //       return {
// // // //         id: party.id,
// // // //         decommissioned: 0,
// // // //         failed: [] as { cardId: string; rfidUid: string; error: string }[],
// // // //       };
// // // //     }

// // // //     const failed: { cardId: string; rfidUid: string; error: string }[] = [];
// // // //     let decommissioned = 0;

// // // //     for (const card of cards) {
// // // //       try {
// // // //         await cardService.decommissionGameCard(creator, card.id);
// // // //         decommissioned += 1;
// // // //       } catch (err: any) {
// // // //         failed.push({
// // // //           cardId: card.id,
// // // //           rfidUid: card.rfidUid,
// // // //           error: err?.message ?? "Unknown error",
// // // //         });
// // // //       }
// // // //     }

// // // //     return { id: party.id, decommissioned, failed };
// // // //   }

// // // //   // ---------------------------------------------------------------------
// // // //   // NEW - open bill: see / change / settle a party's amount
// // // //   // ---------------------------------------------------------------------

// // // //   private billingStatusOf(party: Party): "open" | "settled" | "voided" {
// // // //     if (party.status === "voided") return "voided";
// // // //     return party.settledAt ? "settled" : "open";
// // // //   }

// // // //   private maxDiscountPctFor(role: string): number {
// // // //     if (role === "tenant_super_admin") return 100;
// // // //     if (role === "location_admin") return MANAGER_MAX_DISCOUNT_PCT;
// // // //     return 0;
// // // //   }

// // // //   // NEW - audit trail for printed bills. Every bill / test print / reprint
// // // //   // made from the POS leaves one entry ("Audit log" screen, action "export"),
// // // //   // so a test print can never be mistaken for a real bill later. Read-only on
// // // //   // the party itself; a failed audit write never blocks the print.
// // // //   async logBillPrint(
// // // //     creator: CreatorContext,
// // // //     partyId: string,
// // // //     input: {
// // // //       mode?: string;
// // // //       maskedCards?: boolean;
// // // //       detail?: string;
// // // //       combinedWith?: string[];
// // // //     },
// // // //   ) {
// // // //     const party = await this.findAccessible(creator, partyId);
// // // //     const mode = ["bill", "test", "reprint"].includes(String(input.mode))
// // // //       ? String(input.mode)
// // // //       : "bill";
// // // //     const detail = ["compact", "standard", "full"].includes(
// // // //       String(input.detail),
// // // //     )
// // // //       ? String(input.detail)
// // // //       : "standard";
// // // //     const actor = await User.findOne({
// // // //       where: { id: creator.userId },
// // // //       attributes: ["name"],
// // // //     });
// // // //     const label =
// // // //       mode === "test" ? "TEST print" : mode === "reprint" ? "Reprint" : "Print";
// // // //     await auditLogService.log({
// // // //       tenantId: creator.tenantId,
// // // //       locationId: party.locationId,
// // // //       actorId: creator.userId,
// // // //       actorName: actor?.name ?? null,
// // // //       actorRole: creator.role,
// // // //       action: "export",
// // // //       entityType: "party",
// // // //       entityId: party.id,
// // // //       summary:
// // // //         `${label} of party bill "${party.label}" (${this.billingStatusOf(party)}, ${
// // // //           input.maskedCards === false ? "full" : "masked"
// // // //         } card numbers)`.slice(0, 300),
// // // //       meta: {
// // // //         event: "party_bill_printed",
// // // //         mode,
// // // //         isTest: mode === "test",
// // // //         maskedCards: input.maskedCards !== false,
// // // //         detail,
// // // //         billingStatus: this.billingStatusOf(party),
// // // //         finalTotal: Number(party.finalTotal),
// // // //         cardCount: party.cardCount,
// // // //         combinedWith: Array.isArray(input.combinedWith)
// // // //           ? input.combinedWith.filter((x) => typeof x === "string").slice(0, 10)
// // // //           : [],
// // // //       },
// // // //     });
// // // //     return { logged: true, mode };
// // // //   }

// // // //   // Everything the "Settle party" screen needs in one call.
// // // //   async getBill(creator: CreatorContext, partyId: string) {
// // // //     const party = await this.findAccessible(creator, partyId);

// // // //     const payments = party.bookingId
// // // //       ? await BookingPayment.findAll({
// // // //           where: { tenantId: creator.tenantId, bookingId: party.bookingId },
// // // //           include: [
// // // //             {
// // // //               model: User,
// // // //               as: "RecordedByUser",
// // // //               attributes: ["name"],
// // // //               required: false,
// // // //             },
// // // //           ],
// // // //           order: [["createdAt", "ASC"]],
// // // //         })
// // // //       : [];
// // // //     const amountPaid = r2(payments.reduce((s, p) => s + Number(p.amount), 0));
// // // //     const finalTotal = Number(party.finalTotal);
// // // //     const listTotal = Number(party.listTotal);
// // // //     const discountAmount = Number(party.discountAmount);

// // // //     const cards = await Card.findAll({
// // // //       where: { tenantId: creator.tenantId, partyId: party.id },
// // // //     });
// // // //     const used = await this.usedCardIds(
// // // //       creator.tenantId,
// // // //       cards.map((c) => c.id),
// // // //     );
// // // //     const billingStatus = this.billingStatusOf(party);
// // // //     const balanceDue = Math.max(0, r2(finalTotal - amountPaid));

// // // //     // NEW - everything a PRINTED bill needs, on top of the money figures:
// // // //     // who the guest is, when the event is, who opened it, and for every
// // // //     // card how many plays it made and when (so the bill can list card
// // // //     // numbers with their timings). Read-only; nothing here changes the
// // // //     // existing fields below.
// // // //     const [booking, creatorUser] = await Promise.all([
// // // //       party.bookingId
// // // //         ? Booking.findOne({
// // // //             where: { id: party.bookingId, tenantId: creator.tenantId },
// // // //             attributes: [
// // // //               "guestName",
// // // //               "guestPhone",
// // // //               "customerId",
// // // //               "eventDate",
// // // //               "startTime",
// // // //               "durationHours",
// // // //             ],
// // // //           })
// // // //         : null,
// // // //       party.createdBy
// // // //         ? User.findOne({
// // // //             where: { id: party.createdBy },
// // // //             attributes: ["name"],
// // // //           })
// // // //         : null,
// // // //     ]);
// // // //     let guestName = booking?.guestName ?? null;
// // // //     let guestPhone = booking?.guestPhone ?? null;
// // // //     if ((!guestName || !guestPhone) && booking?.customerId) {
// // // //       const cu = await Customer.findOne({
// // // //         where: { id: booking.customerId, tenantId: creator.tenantId },
// // // //         attributes: ["name", "phone"],
// // // //       });
// // // //       guestName = guestName || cu?.name || null;
// // // //       guestPhone = guestPhone || cu?.phone || null;
// // // //     }
// // // //     // Every card this party ever issued - also the ones already decommissioned
// // // //     // (those no longer sit on the party, but they belong on its bill).
// // // //     const assignsAll = await PartyCardAssignment.findAll({
// // // //       where: { tenantId: creator.tenantId, partyId: party.id },
// // // //       attributes: ["cardId", "rfidUid", "createdAt"],
// // // //       order: [["createdAt", "ASC"]],
// // // //     });
// // // //     const issuedBy = new Map<string, Date>();
// // // //     const rfidOf = new Map<string, string>();
// // // //     for (const a of assignsAll) {
// // // //       if (!issuedBy.has(a.cardId)) issuedBy.set(a.cardId, a.createdAt);
// // // //       rfidOf.set(a.cardId, a.rfidUid);
// // // //     }
// // // //     for (const c of cards) rfidOf.set(c.id, c.rfidUid);
// // // //     const allCardIds = [
// // // //       ...new Set([...cards.map((c) => c.id), ...rfidOf.keys()]),
// // // //     ];
// // // //     // plays made on these cards since THIS party was opened (a party card is
// // // //     // reused for later parties, so older plays must not be counted).
// // // //     // Grouped per card AND per game so the bill can show both.
// // // //     const playRows = allCardIds.length
// // // //       ? ((await sequelize.query(
// // // //           `SELECT card_id AS cardId, device_id AS deviceId, COUNT(*) AS plays,
// // // //                   MIN(created_at) AS firstAt, MAX(created_at) AS lastAt
// // // //              FROM wallet_transactions
// // // //             WHERE tenant_id = :tenantId AND type = 'deduct'
// // // //               AND device_id IS NOT NULL AND card_id IN (:ids)
// // // //               AND created_at >= :since
// // // //               AND (is_reversed = 0 OR is_reversed IS NULL)
// // // //             GROUP BY card_id, device_id`,
// // // //           {
// // // //             replacements: {
// // // //               tenantId: creator.tenantId,
// // // //               ids: allCardIds,
// // // //               // explicit UTC string - a raw Date in `replacements` is
// // // //               // formatted in the server's local zone, DB stores UTC
// // // //               since: new Date(party.createdAt)
// // // //                 .toISOString()
// // // //                 .slice(0, 19)
// // // //                 .replace("T", " "),
// // // //             },
// // // //             type: "SELECT" as any,
// // // //           },
// // // //         )) as any[])
// // // //       : [];
// // // //     const asTime = (v: any) => new Date(v).getTime();
// // // //     // per card
// // // //     const cardAgg = new Map<
// // // //       string,
// // // //       { plays: number; firstAt: any; lastAt: any; games: Map<string, number> }
// // // //     >();
// // // //     // per game
// // // //     const gameAgg = new Map<string, { plays: number; cards: Set<string> }>();
// // // //     for (const r of playRows) {
// // // //       const cid = String(r.cardId);
// // // //       const did = String(r.deviceId);
// // // //       const n = Number(r.plays);
// // // //       const c = cardAgg.get(cid) ?? {
// // // //         plays: 0,
// // // //         firstAt: r.firstAt,
// // // //         lastAt: r.lastAt,
// // // //         games: new Map<string, number>(),
// // // //       };
// // // //       c.plays += n;
// // // //       if (asTime(r.firstAt) < asTime(c.firstAt)) c.firstAt = r.firstAt;
// // // //       if (asTime(r.lastAt) > asTime(c.lastAt)) c.lastAt = r.lastAt;
// // // //       c.games.set(did, (c.games.get(did) ?? 0) + n);
// // // //       cardAgg.set(cid, c);
// // // //       const g = gameAgg.get(did) ?? { plays: 0, cards: new Set<string>() };
// // // //       g.plays += n;
// // // //       g.cards.add(cid);
// // // //       gameAgg.set(did, g);
// // // //     }
// // // //     const onParty = new Set(cards.map((c) => c.id));

// // // //     // Games of this party: what the party was set up with (unlimited, or N
// // // //     // plays per card) plus any game a card actually played.
// // // //     const partyGames: { deviceId: string; maxPlays: number | null }[] = (
// // // //       ((party.gameEntitlements as any[]) ?? []) as any[]
// // // //     )
// // // //       .filter((g) => g && g.deviceId)
// // // //       .map((g) => ({
// // // //         deviceId: String(g.deviceId),
// // // //         maxPlays: g.maxPlays != null ? Number(g.maxPlays) : null,
// // // //       }));
// // // //     const gameIds = [
// // // //       ...new Set([...partyGames.map((g) => g.deviceId), ...gameAgg.keys()]),
// // // //     ];
// // // //     const deviceRows = gameIds.length
// // // //       ? await Device.findAll({
// // // //           where: { id: gameIds, tenantId: creator.tenantId },
// // // //           attributes: ["id", "name"],
// // // //         })
// // // //       : [];
// // // //     const deviceName = new Map<string, string>(
// // // //       deviceRows.map((d) => [d.id, d.name]),
// // // //     );
// // // //     const games = gameIds
// // // //       .map((id) => {
// // // //         const cfg = partyGames.find((g) => g.deviceId === id);
// // // //         const agg = gameAgg.get(id);
// // // //         return {
// // // //           deviceId: id,
// // // //           name: deviceName.get(id) ?? "Game",
// // // //           // included in the package? (false = played but not in the preset)
// // // //           included: !!cfg,
// // // //           unlimited: cfg ? cfg.maxPlays == null : false,
// // // //           maxPlays: cfg ? cfg.maxPlays : null, // per card; null = unlimited
// // // //           plays: agg?.plays ?? 0,
// // // //           cardsPlayed: agg ? agg.cards.size : 0,
// // // //         };
// // // //       })
// // // //       .sort((a, b) => a.name.localeCompare(b.name));

// // // //     const billCards = allCardIds
// // // //       .map((id) => {
// // // //         const pl = cardAgg.get(id);
// // // //         return {
// // // //           id,
// // // //           rfidUid: rfidOf.get(id) ?? "",
// // // //           issuedAt: issuedBy.get(id) ?? null,
// // // //           plays: pl ? pl.plays : 0,
// // // //           firstPlayAt: pl ? pl.firstAt : null,
// // // //           lastPlayAt: pl ? pl.lastAt : null,
// // // //           stillOnParty: onParty.has(id),
// // // //           // plays of this card per game (only games it actually played)
// // // //           gamePlays: pl
// // // //             ? [...pl.games.entries()].map(([deviceId, n]) => ({
// // // //                 deviceId,
// // // //                 name: deviceName.get(deviceId) ?? "Game",
// // // //                 plays: n,
// // // //               }))
// // // //             : [],
// // // //         };
// // // //       })
// // // //       .sort((a, b) => String(a.rfidUid).localeCompare(String(b.rfidUid)));
// // // //     let allPlays = 0;
// // // //     let firstMs = Infinity;
// // // //     let lastMs = -Infinity;
// // // //     for (const c of cardAgg.values()) {
// // // //       allPlays += c.plays;
// // // //       firstMs = Math.min(firstMs, asTime(c.firstAt));
// // // //       lastMs = Math.max(lastMs, asTime(c.lastAt));
// // // //     }
// // // //     const firstPlayAt = cardAgg.size ? new Date(firstMs) : null;
// // // //     const lastPlayAt = cardAgg.size ? new Date(lastMs) : null;

// // // //     return {
// // // //       id: party.id,
// // // //       label: party.label,
// // // //       // NEW - for the printed bill
// // // //       locationId: party.locationId,
// // // //       category: party.category,
// // // //       createdAt: party.createdAt,
// // // //       createdByName: creatorUser?.name ?? null,
// // // //       guestName,
// // // //       guestPhone,
// // // //       eventDate: booking?.eventDate ?? null,
// // // //       startTime: booking?.startTime ?? null,
// // // //       durationHours: booking ? Number(booking.durationHours) : null,
// // // //       totalPlays: allPlays,
// // // //       firstPlayAt,
// // // //       lastPlayAt,
// // // //       bookingId: party.bookingId,
// // // //       billingStatus,
// // // //       settledAt: party.settledAt ?? null,
// // // //       cardCount: party.cardCount,
// // // //       unitPrice: Number(party.unitPrice),
// // // //       listTotal,
// // // //       discountAmount,
// // // //       discountPct: listTotal > 0 ? r2((discountAmount / listTotal) * 100) : 0,
// // // //       discountReason: party.discountReason,
// // // //       finalTotal,
// // // //       amountPaid,
// // // //       balanceDue,
// // // //       canEdit: billingStatus === "open",
// // // //       canSettle:
// // // //         billingStatus === "open" &&
// // // //         (!party.bookingId || amountPaid + 0.005 >= finalTotal),
// // // //       maxDiscountPct: this.maxDiscountPctFor(creator.role),
// // // //       payments: payments.map((p: any) => ({
// // // //         id: p.id,
// // // //         amount: Number(p.amount),
// // // //         tender: p.tender,
// // // //         notes: p.notes,
// // // //         createdAt: p.createdAt,
// // // //         recordedByName: p.RecordedByUser?.name ?? null,
// // // //       })),
// // // //       cards: cards.map((c) => ({
// // // //         id: c.id,
// // // //         rfidUid: c.rfidUid,
// // // //         status: c.status,
// // // //         used: used.has(c.id),
// // // //       })),
// // // //       // NEW - every card of this party (incl. decommissioned ones) with its
// // // //       // plays and first/last tap - the card list of the printed bill
// // // //       billCards,
// // // //       games,
// // // //     };
// // // //   }

// // // //   // Change the rate and/or discount of an OPEN party (this is what you do at
// // // //   // the end of the party, once the discount is finally agreed).
// // // //   async setPricing(
// // // //     creator: CreatorContext,
// // // //     partyId: string,
// // // //     data: SetPartyPricingDTO,
// // // //   ) {
// // // //     // NEW - changing the rate is a price decision (a lower rate = a hidden
// // // //     // discount), so it is manager / super admin only, not just the route.
// // // //     if (creator.role === "cashier") {
// // // //       throw new ForbiddenError(
// // // //         "Only a manager or the super admin can change the rate or discount",
// // // //       );
// // // //     }
// // // //     const party = await this.findAccessible(creator, partyId);
// // // //     this.assertOpen(party);

// // // //     const oldList = Number(party.listTotal);
// // // //     const oldDiscount = Number(party.discountAmount);
// // // //     const oldFinal = Number(party.finalTotal);
// // // //     const oldUnit = Number(party.unitPrice);

// // // //     const unitPrice = data.unitPrice != null ? data.unitPrice : oldUnit;
// // // //     const listTotal =
// // // //       data.unitPrice != null ? r2(unitPrice * party.cardCount) : oldList;

// // // //     let discountAmount: number;
// // // //     if (data.discountAmount != null) {
// // // //       discountAmount = r2(data.discountAmount);
// // // //     } else if (data.discountPercent != null) {
// // // //       discountAmount = r2((listTotal * data.discountPercent) / 100);
// // // //     } else {
// // // //       // only the rate changed - keep the same discount PERCENT
// // // //       const oldPct = oldList > 0 ? oldDiscount / oldList : 0;
// // // //       discountAmount = r2(listTotal * oldPct);
// // // //     }
// // // //     if (discountAmount > listTotal + 0.004) {
// // // //       throw new BadRequestError(
// // // //         `The discount (₹${discountAmount}) can't be more than the list price (₹${listTotal})`,
// // // //       );
// // // //     }
// // // //     const reason =
// // // //       discountAmount > 0.004
// // // //         ? (data.discountReason ?? party.discountReason ?? null)
// // // //         : null;
// // // //     if (discountAmount > 0.004 && !reason) {
// // // //       throw new BadRequestError(
// // // //         `A reason is required to discount ₹${discountAmount} off ₹${listTotal}`,
// // // //       );
// // // //     }
// // // //     this.assertDiscountAllowed(creator, discountAmount, listTotal);

// // // //     const finalTotal = r2(listTotal - discountAmount);
// // // //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // // //     if (finalTotal + 0.005 < paid) {
// // // //       throw new BadRequestError(
// // // //         `₹${paid} has already been collected, so the party total can't go below that (this would be ₹${finalTotal}). There are no refunds.`,
// // // //       );
// // // //     }

// // // //     await sequelize.transaction(async (transaction: Transaction) => {
// // // //       await party.update(
// // // //         {
// // // //           unitPrice: unitPrice.toFixed(2),
// // // //           listTotal: listTotal.toFixed(2),
// // // //           discountAmount: discountAmount.toFixed(2),
// // // //           discountReason: reason,
// // // //           finalTotal: finalTotal.toFixed(2),
// // // //         } as any,
// // // //         { transaction },
// // // //       );
// // // //       await this.syncBookingPrice(party, finalTotal, transaction);
// // // //     });

// // // //     await auditLogService.log({
// // // //       tenantId: creator.tenantId,
// // // //       locationId: party.locationId,
// // // //       actorId: creator.userId,
// // // //       actorRole: creator.role,
// // // //       action: "update",
// // // //       entityType: "party",
// // // //       entityId: party.id,
// // // //       summary:
// // // //         `Party "${party.label}" bill changed: ₹${oldFinal} → ₹${finalTotal} (discount ₹${discountAmount})`.slice(
// // // //           0,
// // // //           300,
// // // //         ),
// // // //       meta: {
// // // //         event: "party_pricing_changed",
// // // //         before: {
// // // //           unitPrice: oldUnit,
// // // //           listTotal: oldList,
// // // //           discountAmount: oldDiscount,
// // // //           finalTotal: oldFinal,
// // // //         },
// // // //         after: { unitPrice, listTotal, discountAmount, finalTotal },
// // // //         reason,
// // // //       },
// // // //     });

// // // //     return this.getBill(creator, partyId);
// // // //   }

// // // //   // Take UNUSED cards off an open party. They go back to being plain cards and
// // // //   // the bill drops by the same number of cards (same discount percent).
// // // //   async removeCards(
// // // //     creator: CreatorContext,
// // // //     partyId: string,
// // // //     data: RemovePartyCardsDTO,
// // // //   ) {
// // // //     const party = await this.findAccessible(creator, partyId);
// // // //     this.assertOpen(party);

// // // //     const ids = Array.from(new Set(data.cardIds));
// // // //     const cards = await Card.findAll({
// // // //       where: {
// // // //         id: { [Op.in]: ids },
// // // //         tenantId: creator.tenantId,
// // // //         partyId: party.id,
// // // //       },
// // // //     });
// // // //     if (cards.length !== ids.length) {
// // // //       throw new BadRequestError(
// // // //         "Some of the selected cards don't belong to this party (or were already taken off)",
// // // //       );
// // // //     }
// // // //     const used = await this.usedCardIds(
// // // //       creator.tenantId,
// // // //       cards.map((c) => c.id),
// // // //     );
// // // //     if (used.size > 0) {
// // // //       const names = cards
// // // //         .filter((c) => used.has(c.id))
// // // //         .map((c) => c.rfidUid)
// // // //         .join(", ");
// // // //       throw new BadRequestError(
// // // //         `These cards were already used, so they can't be removed: ${names}. After the party is over, decommission them instead.`,
// // // //       );
// // // //     }
// // // //     const n = cards.length;
// // // //     if (party.cardCount - n < 1) {
// // // //       throw new BadRequestError(
// // // //         "A party must keep at least one card. To cancel the whole party use Void.",
// // // //       );
// // // //     }

// // // //     const oldList = Number(party.listTotal);
// // // //     const oldDiscount = Number(party.discountAmount);
// // // //     const oldFinal = Number(party.finalTotal);
// // // //     const unit = Number(party.unitPrice);
// // // //     const newList = Math.max(0, r2(oldList - n * unit));
// // // //     const pct = oldList > 0 ? oldDiscount / oldList : 0;
// // // //     const newDiscount = r2(newList * pct);
// // // //     const newFinal = r2(newList - newDiscount);
// // // //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // // //     if (newFinal + 0.005 < paid) {
// // // //       throw new BadRequestError(
// // // //         `₹${paid} has already been collected, so removing these cards would take the bill to ₹${newFinal} - below what was paid. There are no refunds, so keep the cards or adjust the discount first.`,
// // // //       );
// // // //     }

// // // //     await sequelize.transaction(async (transaction: Transaction) => {
// // // //       for (const card of cards) {
// // // //         await cardGameEntitlementRepository.deactivateAllForCard(
// // // //           creator.tenantId,
// // // //           card.id,
// // // //           transaction,
// // // //         );
// // // //         await cardRepository.updateForTenant(
// // // //           creator.tenantId,
// // // //           card.id,
// // // //           {
// // // //             cardType: "customer",
// // // //             status: "unassigned",
// // // //             partyLabel: null,
// // // //             expiresAt: null,
// // // //             customerPackageId: null,
// // // //             partyId: null,
// // // //             assignedAt: null,
// // // //           } as any,
// // // //           { transaction },
// // // //         );
// // // //       }
// // // //       await PartyCardAssignment.update(
// // // //         {
// // // //           isVoided: true,
// // // //           voidedAt: new Date(),
// // // //           voidedBy: creator.userId,
// // // //           voidReason: "Removed from party before use",
// // // //         } as any,
// // // //         {
// // // //           where: {
// // // //             partyId: party.id,
// // // //             cardId: { [Op.in]: cards.map((c) => c.id) },
// // // //             isVoided: false,
// // // //           },
// // // //           transaction,
// // // //         },
// // // //       );
// // // //       await party.update(
// // // //         {
// // // //           cardCount: party.cardCount - n,
// // // //           listTotal: newList.toFixed(2),
// // // //           discountAmount: newDiscount.toFixed(2),
// // // //           discountReason: newDiscount > 0.004 ? party.discountReason : null,
// // // //           finalTotal: newFinal.toFixed(2),
// // // //         } as any,
// // // //         { transaction },
// // // //       );
// // // //       await this.syncBookingPrice(party, newFinal, transaction);
// // // //     });

// // // //     await auditLogService.log({
// // // //       tenantId: creator.tenantId,
// // // //       locationId: party.locationId,
// // // //       actorId: creator.userId,
// // // //       actorRole: creator.role,
// // // //       action: "update",
// // // //       entityType: "party",
// // // //       entityId: party.id,
// // // //       summary:
// // // //         `Party "${party.label}": ${n} unused card(s) removed, bill ₹${oldFinal} → ₹${newFinal}`.slice(
// // // //           0,
// // // //           300,
// // // //         ),
// // // //       meta: {
// // // //         event: "party_cards_removed",
// // // //         cardIds: cards.map((c) => c.id),
// // // //         rfidUids: cards.map((c) => c.rfidUid),
// // // //         before: {
// // // //           cardCount: party.cardCount + n,
// // // //           listTotal: oldList,
// // // //           finalTotal: oldFinal,
// // // //         },
// // // //         after: {
// // // //           cardCount: party.cardCount,
// // // //           listTotal: newList,
// // // //           finalTotal: newFinal,
// // // //         },
// // // //       },
// // // //     });

// // // //     return this.getBill(creator, partyId);
// // // //   }

// // // //   // Lock the bill. Only possible once everything has been paid.
// // // //   async settleParty(creator: CreatorContext, partyId: string) {
// // // //     const party = await this.findAccessible(creator, partyId);
// // // //     this.assertOpen(party);

// // // //     // NEW - a cashier can't close a free (Rs 0) bill; a manager must set the
// // // //     // rate or knowingly mark it complimentary.
// // // //     if (creator.role === "cashier" && Number(party.finalTotal) <= 0) {
// // // //       throw new ForbiddenError(
// // // //         "This bill is Rs 0 - ask a manager to set the rate (or approve it as complimentary) before settling",
// // // //       );
// // // //     }

// // // //     if (party.bookingId) {
// // // //       const booking = await Booking.findOne({
// // // //         where: { id: party.bookingId, tenantId: creator.tenantId },
// // // //         attributes: ["id", "status"],
// // // //       });
// // // //       if (booking?.status === "cancelled") {
// // // //         throw new BadRequestError(
// // // //           "This party's booking is cancelled, so it can't be settled",
// // // //         );
// // // //       }
// // // //       const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // // //       const finalTotal = Number(party.finalTotal);
// // // //       if (paid + 0.005 < finalTotal) {
// // // //         throw new BadRequestError(
// // // //           `₹${r2(finalTotal - paid)} is still due (bill ₹${finalTotal}, paid ₹${paid}). Collect it first, then settle.`,
// // // //         );
// // // //       }
// // // //     }

// // // //     await party.update({
// // // //       settledAt: new Date(),
// // // //       settledBy: creator.userId,
// // // //     } as any);

// // // //     await auditLogService.log({
// // // //       tenantId: creator.tenantId,
// // // //       locationId: party.locationId,
// // // //       actorId: creator.userId,
// // // //       actorRole: creator.role,
// // // //       action: "update",
// // // //       entityType: "party",
// // // //       entityId: party.id,
// // // //       summary: `Party "${party.label}" settled at ₹${party.finalTotal}`.slice(
// // // //         0,
// // // //         300,
// // // //       ),
// // // //       meta: {
// // // //         event: "party_settled",
// // // //         finalTotal: Number(party.finalTotal),
// // // //         cardCount: party.cardCount,
// // // //       },
// // // //     });

// // // //     // NEW - the event is over and paid for: switch every party card off.
// // // //     const decommission = await this.decommissionAllCards(creator, partyId);

// // // //     const bill: any = await this.getBill(creator, partyId);
// // // //     bill.decommission = decommission;
// // // //     return bill;
// // // //   }

// // // //   private async findAccessible(creator: CreatorContext, partyId: string) {
// // // //     const party = await Party.findOne({
// // // //       where: { id: partyId, tenantId: creator.tenantId },
// // // //     });
// // // //     if (!party) {
// // // //       throw new NotFoundError("Party not found");
// // // //     }
// // // //     this.assertLocationAllowed(creator, party.locationId);
// // // //     return party;
// // // //   }

// // // //   private toDetail(
// // // //     party: Party,
// // // //     cards: Card[],
// // // //     bookingStatus: string | null = null,
// // // //   ) {
// // // //     return {
// // // //       id: party.id,
// // // //       locationId: party.locationId,
// // // //       bookingId: party.bookingId,
// // // //       // NEW - lets the frontend tell "this event is actually over"
// // // //       // (the booking is completed/cancelled) apart from "this party
// // // //       // record was voided" - different concepts, see getParty's
// // // //       // comment. null when there's no linked booking at all.
// // // //       bookingStatus,
// // // //       packageId: party.packageId,
// // // //       customerPackageId: party.customerPackageId,
// // // //       label: party.label,
// // // //       category: party.category,
// // // //       cardCount: party.cardCount,
// // // //       unitPrice: party.unitPrice,
// // // //       listTotal: party.listTotal,
// // // //       discountAmount: party.discountAmount,
// // // //       discountPct:
// // // //         Number(party.listTotal) > 0
// // // //           ? Number(
// // // //               (
// // // //                 (Number(party.discountAmount) / Number(party.listTotal)) *
// // // //                 100
// // // //               ).toFixed(2),
// // // //             )
// // // //           : 0,
// // // //       discountReason: party.discountReason,
// // // //       finalTotal: party.finalTotal,
// // // //       softPlayMinutes: party.softPlayMinutes,
// // // //       gameEntitlements: party.gameEntitlements,
// // // //       status: party.status,
// // // //       // NEW - open / settled / voided
// // // //       billingStatus: this.billingStatusOf(party),
// // // //       settledAt: party.settledAt ?? null,
// // // //       createdAt: party.createdAt,
// // // //       // NEW - same flag as listParties' row mapping (see that
// // // //       // comment): true only while at least one of these cards is
// // // //       // still a live Game Card, not yet reset back to "customer" by
// // // //       // decommissionAllCards. Derived here from the actual cards just
// // // //       // fetched, rather than a second query, since every caller of
// // // //       // toDetail already has them in hand.
// // // //       hasCardsToDecommission: cards.some((c) => c.cardType !== "customer"),
// // // //       cards: cards.map((c) => ({
// // // //         id: c.id,
// // // //         rfidUid: c.rfidUid,
// // // //         status: c.status,
// // // //         expiresAt: c.expiresAt,
// // // //       })),
// // // //     };
// // // //   }
// // // // }

// // // // export default new PartyService();

// // // // src/services/party.service.ts
// // // import { Op, Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import Party from "../db/models/party";
// // // import Card from "../db/models/card";
// // // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // // import Booking from "../db/models/booking";
// // // import BookingPayment from "../db/models/bookingPayment";
// // // import cashDrawerService from "./cashDrawer.service";
// // // import Package from "../db/models/package";
// // // import Location from "../db/models/location";
// // // import User from "../db/models/user";
// // // import Customer from "../db/models/customer";
// // // import Device from "../db/models/device";
// // // import cardService from "./card.service";
// // // import cardRepository from "../repositories/card.repository";
// // // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // // import auditLogService from "./auditLog.service";
// // // import {
// // //   CreatePartyDTO,
// // //   ListPartiesDTO,
// // //   AddCardsToPartyDTO,
// // //   SetPartyPricingDTO,
// // //   RemovePartyCardsDTO,
// // // } from "../dto/party.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import { istDayBounds } from "../utils/date.util";
// // // import { assertDevicesUsable } from "../utils/deviceAccess.util";
// // // import { isBranchScopedAdmin } from "../constants/roles.registry";

// // // // MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// // // // writes into a walk-in booking's `notes` field when it auto-creates
// // // // one behind the scenes. This is the ONLY way voidParty (below) can
// // // // tell "a booking that only ever existed FOR this party, safe to
// // // // cancel outright" apart from "a real booking a customer actually
// // // // made, never touch it" - there is no boolean flag on Booking for
// // // // this (adding one is a schema migration; this marker needed none).
// // // const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

// // // // NEW - a store manager can discount a party by at most this much on their
// // // // own. Anything bigger needs the super admin. Cashiers can't discount at all.
// // // const MANAGER_MAX_DISCOUNT_PCT = 10;
// // // const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // class PartyService {
// // //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only manage parties at your own branch",
// // //       );
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // The core of Phase C: creates ONE party record and issues EVERY
// // //   // one of its cards in a single call, all inside one transaction -
// // //   // if any card fails (a duplicate RFID, say), the whole party is
// // //   // rolled back, never left half-issued.
// // //   //
// // //   // List price vs. final price, explicitly: cards.length x unitPrice
// // //   // is the LIST total - what the package/rate actually says N cards
// // //   // should cost. finalTotal is what the manager actually agreed with
// // //   // the customer. The difference becomes discountAmount, and is only
// // //   // ever allowed WITH a reason attached - that reason, and the
// // //   // discount's size, are exactly what shows a super admin in the EOD
// // //   // report later (Phase D) when a manager gave money off.
// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW - who may give how much discount (see MANAGER_MAX_DISCOUNT_PCT).
// // //   private assertDiscountAllowed(
// // //     creator: CreatorContext,
// // //     discountAmount: number,
// // //     listTotal: number,
// // //   ) {
// // //     if (discountAmount <= 0.004) return;
// // //     if (creator.role === "tenant_super_admin") return;
// // //     if (isBranchScopedAdmin(creator.role)) {
// // //       const pct = listTotal > 0 ? (discountAmount / listTotal) * 100 : 100;
// // //       if (pct > MANAGER_MAX_DISCOUNT_PCT + 0.0001) {
// // //         throw new ForbiddenError(
// // //           `A manager can give at most ${MANAGER_MAX_DISCOUNT_PCT}% discount (this one is ${pct.toFixed(1)}%). Ask the super admin for a bigger discount.`,
// // //         );
// // //       }
// // //       return;
// // //     }
// // //     throw new ForbiddenError(
// // //       `Only a manager (up to ${MANAGER_MAX_DISCOUNT_PCT}%) or the super admin can give a discount`,
// // //     );
// // //   }

// // //   // NEW - total money received on a party's booking so far.
// // //   private async paidOnBooking(
// // //     tenantId: string,
// // //     bookingId: string | null,
// // //     transaction?: Transaction,
// // //   ): Promise<number> {
// // //     if (!bookingId) return 0;
// // //     const rows = await BookingPayment.findAll({
// // //       where: { tenantId, bookingId },
// // //       attributes: ["amount"],
// // //       transaction,
// // //     });
// // //     return r2(rows.reduce((sum, r) => sum + Number(r.amount), 0));
// // //   }

// // //   // NEW - the bill can only be changed while the party is open.
// // //   private assertOpen(party: Party) {
// // //     if (party.status === "voided") {
// // //       throw new BadRequestError("This party is voided");
// // //     }
// // //     if (party.settledAt) {
// // //       throw new BadRequestError(
// // //         "This party is already settled - the bill is locked and nothing can be added, removed or discounted any more",
// // //       );
// // //     }
// // //   }

// // //   // NEW - a card counts as "used" once any of its games was played or a
// // //   // soft-play session was started on it. Used cards are never taken off.
// // //   private async usedCardIds(
// // //     tenantId: string,
// // //     cardIds: string[],
// // //   ): Promise<Set<string>> {
// // //     const used = new Set<string>();
// // //     if (!cardIds.length) return used;
// // //     const ent = (await sequelize.query(
// // //       `SELECT DISTINCT card_id AS id FROM card_game_entitlements
// // //         WHERE tenant_id = :tenantId AND card_id IN (:ids) AND plays_used > 0`,
// // //       { replacements: { tenantId, ids: cardIds }, type: "SELECT" as any },
// // //     )) as any[];
// // //     for (const r of ent) used.add(String(r.id));
// // //     try {
// // //       const sp = (await sequelize.query(
// // //         `SELECT DISTINCT card_id AS id FROM soft_play_sessions WHERE card_id IN (:ids)`,
// // //         { replacements: { ids: cardIds }, type: "SELECT" as any },
// // //       )) as any[];
// // //       for (const r of sp) used.add(String(r.id));
// // //     } catch {
// // //       // soft play isn't installed on every deployment - then nothing is used
// // //     }
// // //     return used;
// // //   }

// // //   // NEW - keep the booking's price equal to the party's final total (the same
// // //   // rule createParty already follows).
// // //   private async syncBookingPrice(
// // //     party: Party,
// // //     finalTotal: number,
// // //     transaction: Transaction,
// // //   ) {
// // //     if (!party.bookingId) return;
// // //     await Booking.update({ price: finalTotal.toFixed(2) } as any, {
// // //       where: { id: party.bookingId, tenantId: party.tenantId },
// // //       transaction,
// // //     });
// // //   }

// // //   async createParty(creator: CreatorContext, data: CreatePartyDTO) {
// // //     this.assertLocationAllowed(creator, data.locationId);

// // //     let pkg: Package | null = null;
// // //     if (data.packageId) {
// // //       pkg = await Package.findOne({
// // //         where: { id: data.packageId, tenantId: creator.tenantId },
// // //       });
// // //       if (!pkg) {
// // //         throw new BadRequestError(`Package ${data.packageId} not found`);
// // //       }
// // //     }

// // //     let booking: Booking | null = null;
// // //     if (data.bookingId) {
// // //       booking = await Booking.findOne({
// // //         where: { id: data.bookingId, tenantId: creator.tenantId },
// // //       });
// // //       if (!booking) {
// // //         throw new BadRequestError(`Booking ${data.bookingId} not found`);
// // //       }
// // //       if (booking.locationId !== data.locationId) {
// // //         throw new BadRequestError(
// // //           "This booking belongs to a different branch than this party",
// // //         );
// // //       }
// // //       if (booking.status === "cancelled") {
// // //         throw new BadRequestError(
// // //           "Can't create a party against a cancelled booking",
// // //         );
// // //       }
// // //     }

// // //     // NEW - games: use what was sent, else the package's preset games.
// // //     const devices =
// // //       data.devices && data.devices.length > 0
// // //         ? data.devices
// // //         : ((pkg?.defaultDevices as any[] | null) ?? []).map((d: any) => ({
// // //             deviceId: d.deviceId,
// // //             ...(d.maxPlays != null ? { maxPlays: d.maxPlays } : {}),
// // //           }));
// // //     if (devices.length === 0) {
// // //       throw new BadRequestError(
// // //         "At least one allowed game is required for a party card (pick games, or choose a package that has games set)",
// // //       );
// // //     }
// // //     // NEW - games may come from any branch the caller is allowed to use
// // //     // (super admin: all branches of the tenant).
// // //     // Games of a package the caller may use are pre-approved by the super
// // //     // admin (this is how a 2-branch package works for a branch manager).
// // //     const pkgPreset: string[] =
// // //       pkg &&
// // //       (creator.role === "tenant_super_admin" ||
// // //         creator.locationIds.includes(pkg.locationId))
// // //         ? ((pkg.defaultDevices as any[] | null) ?? []).map(
// // //             (d: any) => d.deviceId,
// // //           )
// // //         : [];
// // //     await assertDevicesUsable(
// // //       creator,
// // //       devices.map((d: any) => d.deviceId),
// // //       pkgPreset,
// // //     );

// // //     const cardCount = data.cards.length;
// // //     // FIXED - a packageId used to only supply the DEFAULT rate; a
// // //     // caller-supplied unitPrice silently overrode it with no check
// // //     // that it matched, so a package's real price could be undercut
// // //     // (e.g. sent as ₹1 instead of the package's real ₹500) with zero
// // //     // discountReason, zero audit trail, and no flag in EOD's
// // //     // Discount Breakdown - the exact discount-accounting path this
// // //     // schema otherwise enforces everywhere else. Once a package is
// // //     // given, its basePrice is now the ONLY source for unitPrice; the
// // //     // only way to charge less is finalTotal + a reason, same as
// // //     // every other discount in this codebase.
// // //     // CHANGED - no rate at all is allowed now (0 = "to be settled later").
// // //     const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice ?? 0);
// // //     const listTotal = Number((unitPrice * cardCount).toFixed(2));
// // //     const finalTotal = data.finalTotal ?? listTotal;

// // //     if (finalTotal > listTotal) {
// // //       throw new BadRequestError(
// // //         `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
// // //       );
// // //     }
// // //     const discountAmount = Number((listTotal - finalTotal).toFixed(2));
// // //     if (discountAmount > 0 && !data.discountReason) {
// // //       throw new BadRequestError(
// // //         `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
// // //       );
// // //     }
// // //     // NEW - manager max 10%, cashier none, super admin any.
// // //     this.assertDiscountAllowed(creator, discountAmount, listTotal);
// // //     // NEW - the agreed total can't be below what's already been collected on
// // //     // this booking (there are no refunds).
// // //     if (booking) {
// // //       const alreadyPaid = await this.paidOnBooking(
// // //         creator.tenantId,
// // //         booking.id,
// // //       );
// // //       if (finalTotal + 0.005 < alreadyPaid) {
// // //         throw new BadRequestError(
// // //           `₹${alreadyPaid} advance is already collected, but ${cardCount} card(s) come to only ₹${finalTotal}. The party total can't be below the advance - add more cards, ask a manager to raise the rate, or cancel the booking and refund the advance.`,
// // //         );
// // //       }
// // //     }

// // //     // Duplicate RFIDs within the same request would otherwise let one
// // //     // physical tag silently claim two of the party's "N cards" -
// // //     // caught here, before any card is touched, rather than as a
// // //     // confusing partial failure mid-transaction.
// // //     const rfids = data.cards.map((c) => c.rfidUid);
// // //     if (new Set(rfids).size !== rfids.length) {
// // //       throw new BadRequestError(
// // //         "The same RFID was listed more than once for this party",
// // //       );
// // //     }

// // //     const result = await sequelize.transaction(
// // //       async (transaction: Transaction) => {
// // //         const party = await Party.create(
// // //           {
// // //             tenantId: creator.tenantId,
// // //             locationId: data.locationId,
// // //             bookingId: data.bookingId ?? null,
// // //             packageId: data.packageId ?? null,
// // //             customerPackageId: data.customerPackageId ?? null,
// // //             label: data.label.trim(),
// // //             category: data.category,
// // //             cardCount,
// // //             unitPrice: unitPrice.toFixed(2),
// // //             listTotal: listTotal.toFixed(2),
// // //             discountAmount: discountAmount.toFixed(2),
// // //             discountReason: data.discountReason ?? null,
// // //             finalTotal: finalTotal.toFixed(2),
// // //             softPlayMinutes: data.softPlayMinutes ?? null,
// // //             gameEntitlements: devices,
// // //             createdBy: creator.userId,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         const cards: Card[] = [];
// // //         for (const c of data.cards) {
// // //           const card = await cardService.issueGameCardWithinTransaction(
// // //             creator,
// // //             {
// // //               cardType: "party",
// // //               locationId: data.locationId,
// // //               rfidUid: c.rfidUid,
// // //               devices,
// // //               validForMinutes: data.durationMinutes,
// // //               partyLabel: data.label.trim(),
// // //               customerPackageId: data.customerPackageId,
// // //               partyId: party.id,
// // //             } as any,
// // //             transaction,
// // //           );
// // //           cards.push(card);
// // //         }

// // //         // The party's final price is the authoritative, final charge -
// // //         // sync it onto the booking so balanceDue (computed as
// // //         // booking.price - amountPaid, in booking.service.ts) is
// // //         // correct the moment the party is created, without needing a
// // //         // separate "edit booking price" step.
// // //         if (booking) {
// // //           await booking.update({ price: finalTotal.toFixed(2) } as any, {
// // //             transaction,
// // //           });
// // //         }

// // //         return { party, cards };
// // //       },
// // //     );

// // //     return this.toDetail(result.party, result.cards);
// // //   }

// // //   async getParty(creator: CreatorContext, partyId: string) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     const cards = await Card.findAll({ where: { partyId: party.id } });
// // //     // NEW - the linked booking's status, so the frontend can tell "this
// // //     // event is over" (booking completed/cancelled) apart from "this
// // //     // party record was a mistake" (party.status === voided) - two
// // //     // genuinely different things that used to look identical to the
// // //     // UI (addCardsToPartyModal had no way to know the event was
// // //     // already over, so it would happily let staff add cards to a
// // //     // finished party and only find out from a cryptic 400 on submit).
// // //     const booking = party.bookingId
// // //       ? await Booking.findOne({
// // //           where: { id: party.bookingId, tenantId: creator.tenantId },
// // //           attributes: ["id", "status"],
// // //         })
// // //       : null;
// // //     return this.toDetail(party, cards, booking?.status ?? null);
// // //   }

// // //   async listParties(creator: CreatorContext, filters: ListPartiesDTO) {
// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (creator.role === "tenant_super_admin") {
// // //       if (filters.locationId) where.locationId = filters.locationId;
// // //     } else {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     if (filters.bookingId) where.bookingId = filters.bookingId;
// // //     // FIXED - was new Date(`${dateStr}T00:00:00`) with no UTC offset,
// // //     // which this codebase's date.util.ts header comment exists
// // //     // specifically to warn against: parsed in the SERVER's timezone
// // //     // (UTC on Railway), not IST, silently shifting the whole day's
// // //     // filter by 5h30m. A party created just after midnight IST could
// // //     // be missed when filtering for "today," or wrongly included when
// // //     // filtering for "yesterday." Every other report in this codebase
// // //     // already uses istDayBounds - this was the one file that didn't.
// // //     if (filters.startDate || filters.endDate) {
// // //       const { start, end } = istDayBounds(
// // //         filters.startDate ?? filters.endDate!,
// // //         filters.endDate ?? filters.startDate,
// // //       );
// // //       where.createdAt = {};
// // //       if (filters.startDate) where.createdAt[Op.gte] = start;
// // //       if (filters.endDate) where.createdAt[Op.lte] = end;
// // //     }

// // //     // FIXED - the real cause of GET /parties 500ing every time
// // //     // ("You have an error in your SQL syntax ... near ''20''" - a
// // //     // LIMIT clause with a quoted string instead of a number). This
// // //     // route has no validateRequestQuery/Zod coercion on it (unlike
// // //     // POST /parties), so req.query.page/pageSize always arrive as
// // //     // STRINGS straight off the URL ("20", not 20). "20" > 0 is still
// // //     // true in JS, so the old `filters.pageSize && filters.pageSize >
// // //     // 0 ? filters.pageSize : 25` kept the STRING "20" instead of
// // //     // falling through to the numeric default - and Sequelize/mysql2
// // //     // renders a string `limit` as a quoted literal, which MySQL
// // //     // rejects outright. Number(...) here forces a real number before
// // //     // it ever reaches Sequelize.
// // //     const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
// // //     const pageSize =
// // //       Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 25;

// // //     const { rows, count } = await Party.findAndCountAll({
// // //       where,
// // //       include: [
// // //         { model: Location, attributes: ["id", "name"] },
// // //         { model: User, as: "creator", attributes: ["id", "name"] },
// // //         // NEW - status only, just enough for the list view to grey out
// // //         // "Add Cards" once the event is actually over (booking
// // //         // completed/cancelled) without a separate request per row.
// // //         { model: Booking, attributes: ["id", "status"], required: false },
// // //       ],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     // NEW - one grouped count query for this whole page of parties,
// // //     // rather than a per-row lookup, to answer "is there anything LEFT
// // //     // to decommission here" without fetching every card's full row.
// // //     // A card still counts as "not yet decommissioned" as long as its
// // //     // cardType hasn't been reset back to "customer" -
// // //     // decommissionGameCard (card.service.ts) is what flips that, and
// // //     // decommissionAllCards (below) is what loops it per card - once
// // //     // every one of a party's cards has gone through that, this count
// // //     // drops to zero and the frontend can stop offering the button
// // //     // (same party staff don't need to repeat, and no misleading
// // //     // "0 decommissioned" toast if they tried anyway).
// // //     const partyIds = rows.map((p: any) => p.id);
// // //     const undecommissionedCounts =
// // //       partyIds.length > 0
// // //         ? await Card.findAll({
// // //             where: {
// // //               partyId: { [Op.in]: partyIds },
// // //               cardType: { [Op.ne]: "customer" },
// // //             },
// // //             attributes: [
// // //               "partyId",
// // //               [sequelize.fn("COUNT", sequelize.col("id")), "count"],
// // //             ],
// // //             group: ["partyId"],
// // //             raw: true,
// // //           })
// // //         : [];
// // //     const undecommissionedByParty = new Map<string, number>(
// // //       undecommissionedCounts.map((r: any) => [r.partyId, Number(r.count)]),
// // //     );

// // //     // NEW - when each listed party's cards stop working (latest card expiry),
// // //     // so the POS can show "time left" on every running party.
// // //     const endRows =
// // //       partyIds.length > 0
// // //         ? ((await Card.findAll({
// // //             where: { partyId: { [Op.in]: partyIds } },
// // //             attributes: [
// // //               "partyId",
// // //               [sequelize.fn("MAX", sequelize.col("expires_at")), "endsAt"],
// // //             ],
// // //             group: ["partyId"],
// // //             raw: true,
// // //           })) as any[])
// // //         : [];
// // //     const endsAtByParty = new Map<string, any>(
// // //       endRows.map((r: any) => [r.partyId, r.endsAt]),
// // //     );

// // //     // NEW - how much has been collected on each listed party's booking.
// // //     const bookingIds = rows.map((p: any) => p.bookingId).filter(Boolean);
// // //     const paidRows =
// // //       bookingIds.length > 0
// // //         ? ((await BookingPayment.findAll({
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               bookingId: { [Op.in]: bookingIds },
// // //             },
// // //             attributes: [
// // //               "bookingId",
// // //               [sequelize.fn("SUM", sequelize.col("amount")), "paid"],
// // //             ],
// // //             group: ["bookingId"],
// // //             raw: true,
// // //           })) as any[])
// // //         : [];
// // //     const paidByBooking = new Map<string, number>(
// // //       paidRows.map((r: any) => [r.bookingId, Number(r.paid)]),
// // //     );

// // //     return {
// // //       parties: rows.map((p: any) => ({
// // //         id: p.id,
// // //         label: p.label,
// // //         category: p.category,
// // //         cardCount: p.cardCount,
// // //         listTotal: p.listTotal,
// // //         discountAmount: p.discountAmount,
// // //         discountReason: p.discountReason,
// // //         finalTotal: p.finalTotal,
// // //         status: p.status,
// // //         // NEW - open/settled/voided + money collected vs still due
// // //         billingStatus: this.billingStatusOf(p),
// // //         settledAt: p.settledAt ?? null,
// // //         bookingId: p.bookingId ?? null,
// // //         endsAt: endsAtByParty.get(p.id) ?? null,
// // //         // NEW - the party's own per-card rate (POS 'add card' uses it)
// // //         unitPrice: Number(p.unitPrice),
// // //         amountPaid: r2(paidByBooking.get(p.bookingId) ?? 0),
// // //         balanceDue: p.bookingId
// // //           ? Math.max(
// // //               0,
// // //               r2(Number(p.finalTotal) - (paidByBooking.get(p.bookingId) ?? 0)),
// // //             )
// // //           : 0,
// // //         // NEW - "completed"/"cancelled" means the event is over, even
// // //         // though the PARTY record itself is still "active" (status
// // //         // only ever flips to "voided" for a mistaken entry - two
// // //         // different concepts, see getParty's comment).
// // //         bookingStatus: p.Booking?.status ?? null,
// // //         // NEW - true only while at least one of this party's cards is
// // //         // still a live Game Card (not yet reset to "customer"). Once
// // //         // decommissionAllCards has gone through every card, this goes
// // //         // false and the frontend hides the "Decommission All Cards"
// // //         // button instead of leaving it there to be clicked again on
// // //         // an already-empty party.
// // //         hasCardsToDecommission: (undecommissionedByParty.get(p.id) ?? 0) > 0,
// // //         branchName: p.Location?.name ?? null,
// // //         createdByName: p.creator?.name ?? null,
// // //         createdAt: p.createdAt,
// // //       })),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW - adds MORE cards to a party that's already running (e.g. 5
// // //   // kids got cards already, 2 more just showed up for the SAME
// // //   // birthday party) - without creating a second, disconnected Party
// // //   // record. Every new card is issued with the SAME partyId as the
// // //   // existing ones (via issueGameCardWithinTransaction's partyId
// // //   // param, exactly like createParty uses it above), so its usage -
// // //   // device taps, soft play, everything the Game Card Usage Report and
// // //   // getParty's own card list already query by partyId - ties back to
// // //   // this one party automatically. There is nothing to "link up"
// // //   // afterwards; this is the whole point of this endpoint existing.
// // //   //
// // //   // Two things are deliberately COPIED from the party's own existing,
// // //   // still-active cards rather than asked for again in the request:
// // //   //   - which games/devices the new cards can play (the party's own
// // //   //     gameEntitlements - every card in one party plays the same
// // //   //     games, same as createParty's rule)
// // //   //   - WHEN the new cards expire - BY DEFAULT they get the party's
// // //   //     REMAINING time (an existing active card's expiresAt minus
// // //   //     now), not a fresh full duration. A kid who joins an hour into
// // //   //     a 2-hour party can't end up with cards valid for a fresh 2
// // //   //     hours of their own; they stop when the rest of the party does.
// // //   //     Passing data.durationMinutes explicitly OVERRIDES this and
// // //   //     gives the new cards their own fresh window instead - staff's
// // //   //     call, for whenever that's genuinely what's needed (the event
// // //   //     itself ran long, say).
// // //   // If every one of the party's existing cards has already expired
// // //   // or been decommissioned AND no explicit durationMinutes was given,
// // //   // there's nothing to match the new cards' timing against - this
// // //   // throws (telling the caller to pass a custom duration, or create a
// // //   // fresh party) rather than silently guessing a window.
// // //   //
// // //   // Pricing: defaults to the party's own existing unitPrice for the
// // //   // new cards, ADDED ON TOP of the party's existing cardCount/
// // //   // listTotal/finalTotal/discountAmount - same list-vs-final/
// // //   // discount-reason accounting createParty enforces, just scoped to
// // //   // this top-up batch. A discount reason already on the party is left
// // //   // untouched unless THIS batch itself needs one.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async addCardsToParty(
// // //     creator: CreatorContext,
// // //     partyId: string,
// // //     data: AddCardsToPartyDTO,
// // //   ) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     if (party.status === "voided") {
// // //       throw new BadRequestError(
// // //         "This party is voided - create a new party instead of adding cards to it",
// // //       );
// // //     }
// // //     // NEW - a settled party is locked.
// // //     this.assertOpen(party);
// // //     // NEW - a cashier can't undercut the party's rate for the new cards
// // //     // (that would be a discount with no reason / no cap).
// // //     if (
// // //       creator.role === "cashier" &&
// // //       data.unitPrice != null &&
// // //       Math.abs(Number(data.unitPrice) - Number(party.unitPrice)) > 0.004
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "Only a manager or the super admin can change the per-card rate",
// // //       );
// // //     }

// // //     // NEW - once the linked booking is completed (or cancelled), the
// // //     // event is over - no custom durationMinutes override should be
// // //     // able to sneak new cards in after that, which is exactly the
// // //     // loophole a "match" vs "custom" duration choice would otherwise
// // //     // leave open (match-mode already throws once cards expire, but
// // //     // custom-mode has no natural stopping point of its own). Void
// // //     // stays available regardless - voiding a party is correcting a
// // //     // mistaken record, a different action from issuing new cards for
// // //     // a finished event, and the two shouldn't be coupled.
// // //     if (party.bookingId) {
// // //       const booking = await Booking.findOne({
// // //         where: { id: party.bookingId, tenantId: creator.tenantId },
// // //         attributes: ["id", "status"],
// // //       });
// // //       if (
// // //         booking &&
// // //         (booking.status === "completed" || booking.status === "cancelled")
// // //       ) {
// // //         throw new BadRequestError(
// // //           `This party's booking is already ${booking.status} - the event is over, so no more cards can be added. Decommission the party's cards instead if they need freeing up.`,
// // //         );
// // //       }
// // //     }

// // //     const rfids = data.cards.map((c) => c.rfidUid);
// // //     if (new Set(rfids).size !== rfids.length) {
// // //       throw new BadRequestError(
// // //         "The same RFID was listed more than once for this request",
// // //       );
// // //     }

// // //     // Timing: "match" (default - data.durationMinutes omitted) copies
// // //     // the REMAINING time off one of the party's own still-active
// // //     // cards, via the latest-expiring one as the template. An explicit
// // //     // data.durationMinutes instead gives these new cards their OWN
// // //     // fresh window, deliberately independent of the rest of the
// // //     // party - for when staff genuinely wants that (the event itself
// // //     // got extended, say), not just as a default anyone could land on
// // //     // by accident.
// // //     let validForMinutes: number;
// // //     if (data.durationMinutes != null) {
// // //       validForMinutes = Math.max(1, Math.round(data.durationMinutes));
// // //     } else {
// // //       const existingCards = await Card.findAll({
// // //         where: { partyId: party.id, status: "active" },
// // //         order: [["expiresAt", "DESC"]],
// // //       });
// // //       const template = existingCards[0];
// // //       if (!template) {
// // //         throw new BadRequestError(
// // //           "None of this party's cards are still active, so there's nothing to match the new cards' timing to - give these new cards a custom duration instead, or create a new party",
// // //         );
// // //       }
// // //       const remainingMs = template.expiresAt
// // //         ? new Date(template.expiresAt as any).getTime() - Date.now()
// // //         : null;
// // //       if (remainingMs == null || remainingMs <= 0) {
// // //         throw new BadRequestError(
// // //           "This party's cards have already expired - give these new cards a custom duration instead, or create a new party",
// // //         );
// // //       }
// // //       validForMinutes = Math.max(1, Math.round(remainingMs / 60_000));
// // //     }

// // //     const newCardCount = data.cards.length;
// // //     const unitPrice =
// // //       data.unitPrice != null ? Number(data.unitPrice) : Number(party.unitPrice);
// // //     const listTotalForNew = Number((unitPrice * newCardCount).toFixed(2));
// // //     const finalTotalForNew = data.finalTotal ?? listTotalForNew;

// // //     if (finalTotalForNew > listTotalForNew) {
// // //       throw new BadRequestError(
// // //         `The agreed total (₹${finalTotalForNew}) can't be MORE than the list price for these new cards (₹${listTotalForNew}) - adjust the rate or card count instead if more should genuinely be charged.`,
// // //       );
// // //     }
// // //     const discountForNew = Number(
// // //       (listTotalForNew - finalTotalForNew).toFixed(2),
// // //     );
// // //     if (discountForNew > 0 && !data.discountReason) {
// // //       throw new BadRequestError(
// // //         `A reason is required to discount ₹${discountForNew} off these new cards' list price (₹${listTotalForNew} → ₹${finalTotalForNew}).`,
// // //       );
// // //     }

// // //     // NEW - manager max 10%, cashier none, super admin any.
// // //     this.assertDiscountAllowed(creator, discountForNew, listTotalForNew);

// // //     const devices = (party.gameEntitlements as any) ?? [];

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       for (const c of data.cards) {
// // //         await cardService.issueGameCardWithinTransaction(
// // //           creator,
// // //           {
// // //             cardType: "party",
// // //             locationId: party.locationId,
// // //             rfidUid: c.rfidUid,
// // //             devices,
// // //             validForMinutes,
// // //             partyLabel: party.label,
// // //             customerPackageId: party.customerPackageId ?? undefined,
// // //             partyId: party.id,
// // //           } as any,
// // //           transaction,
// // //         );
// // //       }

// // //       await party.update(
// // //         {
// // //           cardCount: party.cardCount + newCardCount,
// // //           listTotal: (Number(party.listTotal) + listTotalForNew).toFixed(2),
// // //           discountAmount: (
// // //             Number(party.discountAmount) + discountForNew
// // //           ).toFixed(2),
// // //           discountReason:
// // //             discountForNew > 0 ? data.discountReason : party.discountReason,
// // //           finalTotal: (Number(party.finalTotal) + finalTotalForNew).toFixed(2),
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       // FIXED - the booking's price used to stay at the OLD total when cards
// // //       // were added, so "balance due" never grew with them.
// // //       await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
// // //     });

// // //     const allCards = await Card.findAll({ where: { partyId: party.id } });
// // //     return this.toDetail(party, allCards);
// // //   }

// // //   // Voids a party WITHOUT touching the physical cards themselves -
// // //   // they stay exactly as issued (still active, still usable for the
// // //   // rest of the event). This only corrects the PARTY RECORD (a
// // //   // mistaken entry, a duplicate party created by accident) and its
// // //   // card-count/revenue reporting - matching the same isReversed /
// // //   // isVoided pattern already used throughout this codebase
// // //   // (wallet_transactions, party_card_assignments). If the cards
// // //   // themselves genuinely need freeing up, decommissionGameCard
// // //   // (card.service.ts) handles that separately, per card.
// // //   //
// // //   // ══════════════════════════════════════════════════════════════
// // //   // FIXED - a confirmed real bug, found while testing: voiding a
// // //   // walk-in party used to leave its auto-created Booking (see
// // //   // CreatePartyModal.jsx's EOD NOTE) sitting there with status
// // //   // "confirmed" forever. That stale booking then collided with
// // //   // booking.service.ts's assertNoConflict same-day/same-
// // //   // location/overlapping-time check the NEXT time a walk-in party was
// // //   // created that day - the exact "This transaction already went
// // //   // through..." / 409 error reported after voiding one party and
// // //   // trying to create another. Now, voiding a party that has a linked
// // //   // booking ALSO cancels that booking - but ONLY when it's safe to:
// // //   // the booking's notes carry AUTO_WALKIN_BOOKING_MARKER, meaning it
// // //   // was created FOR this party and nothing else ever used it. A real
// // //   // booking a customer actually made (picked from the "Linked
// // //   // booking" dropdown instead of walk-in) is never touched - only its
// // //   // `price` was ever synced by createParty, never its lifecycle.
// // //   //
// // //   // Money already collected on that booking is NEVER edited on the
// // //   // original BookingPayment row - this codebase never does that
// // //   // (BookingPayment's own comment: "a payment record is never edited,
// // //   // only ever appended"). Instead, exactly like a WalletTransaction
// // //   // reversal or a corrected payment tender elsewhere in this
// // //   // codebase, an OFFSETTING entry is inserted via
// // //   // cashDrawerService.reverseMovementsForSource - the original
// // //   // payment stays on record forever (full audit trail of what was
// // //   // actually taken), but its effect on the cash drawer's running
// // //   // balance and on EOD's party-revenue total is now genuinely
// // //   // reversed, not silently left sitting there. See the matching fix
// // //   // in eod.service.ts (bookingPayments now excludes a cancelled
// // //   // booking's payments from its NET total) - these two fixes are a
// // //   // pair, neither is complete without the other.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async voidParty(creator: CreatorContext, partyId: string, reason: string) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     if (party.status === "voided") {
// // //       throw new BadRequestError("This party is already voided");
// // //     }
// // //     // NEW - no refunds, so a settled party can't be voided either. (A test
// // //     // party is removed by the super admin with "Remove test party".)
// // //     if (party.settledAt) {
// // //       throw new BadRequestError(
// // //         "This party is settled and locked, so it can't be voided. If it was only a test, the super admin can remove it.",
// // //       );
// // //     }

// // //     let bookingCancelled = false;
// // //     let moneyReversed = 0;

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       await party.update(
// // //         {
// // //           status: "voided",
// // //           voidedAt: new Date(),
// // //           voidedBy: creator.userId,
// // //           voidReason: reason,
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       await PartyCardAssignment.update(
// // //         {
// // //           isVoided: true,
// // //           voidedAt: new Date(),
// // //           voidedBy: creator.userId,
// // //           voidReason: reason,
// // //         } as any,
// // //         { where: { partyId: party.id, isVoided: false }, transaction },
// // //       );

// // //       if (party.bookingId) {
// // //         const booking = await Booking.findOne({
// // //           where: { id: party.bookingId, tenantId: creator.tenantId },
// // //           transaction,
// // //         });
// // //         if (
// // //           booking &&
// // //           booking.status !== "cancelled" &&
// // //           booking.status !== "completed" &&
// // //           typeof booking.notes === "string" &&
// // //           booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER)
// // //         ) {
// // //           await booking.update(
// // //             {
// // //               status: "cancelled",
// // //               cancelledBy: creator.userId,
// // //               cancelledAt: new Date(),
// // //               cancelledReason: `Auto-created for party "${party.label}", which was voided (${reason})`,
// // //             } as any,
// // //             { transaction },
// // //           );
// // //           bookingCancelled = true;

// // //           const payments = await BookingPayment.findAll({
// // //             where: { bookingId: booking.id, tenantId: creator.tenantId },
// // //             transaction,
// // //           });
// // //           moneyReversed = payments.reduce(
// // //             (sum, p) => sum + Number(p.amount),
// // //             0,
// // //           );

// // //           // NEW - actually reverse each payment's cash-drawer impact,
// // //           // not just report the number. Deferred to AFTER this
// // //           // transaction commits via Sequelize's own afterCommit hook -
// // //           // the exact same convention cashDrawerHooks.service.ts
// // //           // already uses for every other cash-drawer side effect in
// // //           // this codebase, so a cash-drawer reversal can never "stick"
// // //           // against a party-void that itself got rolled back, and
// // //           // this transaction never risks a nested-transaction deadlock
// // //           // against cashDrawerService's own internal locking.
// // //           const paymentIds = payments.map((p) => p.id);
// // //           const voidedBy = creator.userId;
// // //           const partyLabel = party.label;
// // //           transaction.afterCommit(() => {
// // //             for (const paymentId of paymentIds) {
// // //               cashDrawerService
// // //                 .reverseMovementsForSource(
// // //                   "booking_payment",
// // //                   paymentId,
// // //                   voidedBy,
// // //                   `Party "${partyLabel}" voided`,
// // //                 )
// // //                 .catch((err) =>
// // //                   console.error(
// // //                     "[Party] Cash drawer reversal after void failed:",
// // //                     err,
// // //                   ),
// // //                 );
// // //             }
// // //           });
// // //         }
// // //       }
// // //     });

// // //     // NEW - a voided party's cards must stop working. Each card is reset on its
// // //     // own, so one jammed card never blocks the rest; failures are reported.
// // //     const decommission = await this.decommissionAllCards(creator, party.id);

// // //     return {
// // //       id: party.id,
// // //       status: "voided",
// // //       decommission,
// // //       bookingCancelled,
// // //       // >0 only when this party's own auto-created booking is the one
// // //       // that got cancelled AND money was actually taken on it - that
// // //       // amount's cash-drawer entry (and EOD's party-revenue total) is
// // //       // now genuinely reversed, not just flagged. If any of it was
// // //       // physically handed over in cash, that part still needs handing
// // //       // back to the customer - this fixes the BOOKS, not the drawer.
// // //       moneyReversed: Number(moneyReversed.toFixed(2)),
// // //     };
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW - the other half of the booking-completion flow: once an
// // //   // event is actually over, every card issued FOR that party gets
// // //   // reset back to a blank, reusable customer card in one action,
// // //   // instead of a manager hunting down and decommissioning each RFID
// // //   // one by one from the general card list. This is a convenience
// // //   // wrapper, not a new decommission mechanism - each card still goes
// // //   // through decommissionGameCard (card.service.ts) exactly as if
// // //   // done individually, just looped here.
// // //   //
// // //   // Deliberately per-card, NOT one shared transaction: decommission-
// // //   // GameCard already runs its own transaction per call (it has to -
// // //   // it's also reachable standalone, outside any party context), and
// // //   // a physical stack of cards being reset has no reason to succeed
// // //   // or fail as one atomic unit - if 7 of 8 cards reset fine and the
// // //   // 8th is jammed in a reader mid-tap or already reassigned
// // //   // elsewhere, the other 7 should stay reset rather than rolling
// // //   // back just because one was awkward. Results are collected per
// // //   // card so the caller can see exactly which ones failed and why,
// // //   // rather than one all-or-nothing error hiding which card was the
// // //   // problem.
// // //   //
// // //   // Already-decommissioned cards (cardType === "customer") are
// // //   // skipped up front rather than sent into decommissionGameCard,
// // //   // which would otherwise throw on every single one of them - this
// // //   // action is meant to be safely repeatable (e.g. called again after
// // //   // a partial failure) without that noise.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async decommissionAllCards(creator: CreatorContext, partyId: string) {
// // //     const party = await this.findAccessible(creator, partyId);

// // //     const cards = await Card.findAll({
// // //       where: { partyId: party.id, cardType: { [Op.ne]: "customer" } },
// // //     });

// // //     if (cards.length === 0) {
// // //       return {
// // //         id: party.id,
// // //         decommissioned: 0,
// // //         failed: [] as { cardId: string; rfidUid: string; error: string }[],
// // //       };
// // //     }

// // //     const failed: { cardId: string; rfidUid: string; error: string }[] = [];
// // //     let decommissioned = 0;

// // //     for (const card of cards) {
// // //       try {
// // //         await cardService.decommissionGameCard(creator, card.id);
// // //         decommissioned += 1;
// // //       } catch (err: any) {
// // //         failed.push({
// // //           cardId: card.id,
// // //           rfidUid: card.rfidUid,
// // //           error: err?.message ?? "Unknown error",
// // //         });
// // //       }
// // //     }

// // //     return { id: party.id, decommissioned, failed };
// // //   }

// // //   // ---------------------------------------------------------------------
// // //   // NEW - open bill: see / change / settle a party's amount
// // //   // ---------------------------------------------------------------------

// // //   private billingStatusOf(party: Party): "open" | "settled" | "voided" {
// // //     if (party.status === "voided") return "voided";
// // //     return party.settledAt ? "settled" : "open";
// // //   }

// // //   private maxDiscountPctFor(role: string): number {
// // //     if (role === "tenant_super_admin") return 100;
// // //     if (isBranchScopedAdmin(role)) return MANAGER_MAX_DISCOUNT_PCT;
// // //     return 0;
// // //   }

// // //   // NEW - audit trail for printed bills. Every bill / test print / reprint
// // //   // made from the POS leaves one entry ("Audit log" screen, action "export"),
// // //   // so a test print can never be mistaken for a real bill later. Read-only on
// // //   // the party itself; a failed audit write never blocks the print.
// // //   async logBillPrint(
// // //     creator: CreatorContext,
// // //     partyId: string,
// // //     input: {
// // //       mode?: string;
// // //       maskedCards?: boolean;
// // //       detail?: string;
// // //       combinedWith?: string[];
// // //     },
// // //   ) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     const mode = ["bill", "test", "reprint"].includes(String(input.mode))
// // //       ? String(input.mode)
// // //       : "bill";
// // //     const detail = ["compact", "standard", "full"].includes(
// // //       String(input.detail),
// // //     )
// // //       ? String(input.detail)
// // //       : "standard";
// // //     const actor = await User.findOne({
// // //       where: { id: creator.userId },
// // //       attributes: ["name"],
// // //     });
// // //     const label =
// // //       mode === "test" ? "TEST print" : mode === "reprint" ? "Reprint" : "Print";
// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       locationId: party.locationId,
// // //       actorId: creator.userId,
// // //       actorName: actor?.name ?? null,
// // //       actorRole: creator.role,
// // //       action: "export",
// // //       entityType: "party",
// // //       entityId: party.id,
// // //       summary:
// // //         `${label} of party bill "${party.label}" (${this.billingStatusOf(party)}, ${
// // //           input.maskedCards === false ? "full" : "masked"
// // //         } card numbers)`.slice(0, 300),
// // //       meta: {
// // //         event: "party_bill_printed",
// // //         mode,
// // //         isTest: mode === "test",
// // //         maskedCards: input.maskedCards !== false,
// // //         detail,
// // //         billingStatus: this.billingStatusOf(party),
// // //         finalTotal: Number(party.finalTotal),
// // //         cardCount: party.cardCount,
// // //         combinedWith: Array.isArray(input.combinedWith)
// // //           ? input.combinedWith.filter((x) => typeof x === "string").slice(0, 10)
// // //           : [],
// // //       },
// // //     });
// // //     return { logged: true, mode };
// // //   }

// // //   // Everything the "Settle party" screen needs in one call.
// // //   async getBill(creator: CreatorContext, partyId: string) {
// // //     const party = await this.findAccessible(creator, partyId);

// // //     const payments = party.bookingId
// // //       ? await BookingPayment.findAll({
// // //           where: { tenantId: creator.tenantId, bookingId: party.bookingId },
// // //           include: [
// // //             {
// // //               model: User,
// // //               as: "RecordedByUser",
// // //               attributes: ["name"],
// // //               required: false,
// // //             },
// // //           ],
// // //           order: [["createdAt", "ASC"]],
// // //         })
// // //       : [];
// // //     const amountPaid = r2(payments.reduce((s, p) => s + Number(p.amount), 0));
// // //     const finalTotal = Number(party.finalTotal);
// // //     const listTotal = Number(party.listTotal);
// // //     const discountAmount = Number(party.discountAmount);

// // //     const cards = await Card.findAll({
// // //       where: { tenantId: creator.tenantId, partyId: party.id },
// // //     });
// // //     const used = await this.usedCardIds(
// // //       creator.tenantId,
// // //       cards.map((c) => c.id),
// // //     );
// // //     const billingStatus = this.billingStatusOf(party);
// // //     const balanceDue = Math.max(0, r2(finalTotal - amountPaid));

// // //     // NEW - everything a PRINTED bill needs, on top of the money figures:
// // //     // who the guest is, when the event is, who opened it, and for every
// // //     // card how many plays it made and when (so the bill can list card
// // //     // numbers with their timings). Read-only; nothing here changes the
// // //     // existing fields below.
// // //     const [booking, creatorUser] = await Promise.all([
// // //       party.bookingId
// // //         ? Booking.findOne({
// // //             where: { id: party.bookingId, tenantId: creator.tenantId },
// // //             attributes: [
// // //               "guestName",
// // //               "guestPhone",
// // //               "customerId",
// // //               "eventDate",
// // //               "startTime",
// // //               "durationHours",
// // //             ],
// // //           })
// // //         : null,
// // //       party.createdBy
// // //         ? User.findOne({
// // //             where: { id: party.createdBy },
// // //             attributes: ["name"],
// // //           })
// // //         : null,
// // //     ]);
// // //     let guestName = booking?.guestName ?? null;
// // //     let guestPhone = booking?.guestPhone ?? null;
// // //     if ((!guestName || !guestPhone) && booking?.customerId) {
// // //       const cu = await Customer.findOne({
// // //         where: { id: booking.customerId, tenantId: creator.tenantId },
// // //         attributes: ["name", "phone"],
// // //       });
// // //       guestName = guestName || cu?.name || null;
// // //       guestPhone = guestPhone || cu?.phone || null;
// // //     }
// // //     // Every card this party ever issued - also the ones already decommissioned
// // //     // (those no longer sit on the party, but they belong on its bill).
// // //     const assignsAll = await PartyCardAssignment.findAll({
// // //       where: { tenantId: creator.tenantId, partyId: party.id },
// // //       attributes: ["cardId", "rfidUid", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //     });
// // //     const issuedBy = new Map<string, Date>();
// // //     const rfidOf = new Map<string, string>();
// // //     for (const a of assignsAll) {
// // //       if (!issuedBy.has(a.cardId)) issuedBy.set(a.cardId, a.createdAt);
// // //       rfidOf.set(a.cardId, a.rfidUid);
// // //     }
// // //     for (const c of cards) rfidOf.set(c.id, c.rfidUid);
// // //     const allCardIds = [
// // //       ...new Set([...cards.map((c) => c.id), ...rfidOf.keys()]),
// // //     ];
// // //     // plays made on these cards since THIS party was opened (a party card is
// // //     // reused for later parties, so older plays must not be counted).
// // //     // Grouped per card AND per game so the bill can show both.
// // //     const playRows = allCardIds.length
// // //       ? ((await sequelize.query(
// // //           `SELECT card_id AS cardId, device_id AS deviceId, COUNT(*) AS plays,
// // //                   MIN(created_at) AS firstAt, MAX(created_at) AS lastAt
// // //              FROM wallet_transactions
// // //             WHERE tenant_id = :tenantId AND type = 'deduct'
// // //               AND device_id IS NOT NULL AND card_id IN (:ids)
// // //               AND created_at >= :since
// // //               AND (is_reversed = 0 OR is_reversed IS NULL)
// // //             GROUP BY card_id, device_id`,
// // //           {
// // //             replacements: {
// // //               tenantId: creator.tenantId,
// // //               ids: allCardIds,
// // //               // explicit UTC string - a raw Date in `replacements` is
// // //               // formatted in the server's local zone, DB stores UTC
// // //               since: new Date(party.createdAt)
// // //                 .toISOString()
// // //                 .slice(0, 19)
// // //                 .replace("T", " "),
// // //             },
// // //             type: "SELECT" as any,
// // //           },
// // //         )) as any[])
// // //       : [];
// // //     const asTime = (v: any) => new Date(v).getTime();
// // //     // per card
// // //     const cardAgg = new Map<
// // //       string,
// // //       { plays: number; firstAt: any; lastAt: any; games: Map<string, number> }
// // //     >();
// // //     // per game
// // //     const gameAgg = new Map<string, { plays: number; cards: Set<string> }>();
// // //     for (const r of playRows) {
// // //       const cid = String(r.cardId);
// // //       const did = String(r.deviceId);
// // //       const n = Number(r.plays);
// // //       const c = cardAgg.get(cid) ?? {
// // //         plays: 0,
// // //         firstAt: r.firstAt,
// // //         lastAt: r.lastAt,
// // //         games: new Map<string, number>(),
// // //       };
// // //       c.plays += n;
// // //       if (asTime(r.firstAt) < asTime(c.firstAt)) c.firstAt = r.firstAt;
// // //       if (asTime(r.lastAt) > asTime(c.lastAt)) c.lastAt = r.lastAt;
// // //       c.games.set(did, (c.games.get(did) ?? 0) + n);
// // //       cardAgg.set(cid, c);
// // //       const g = gameAgg.get(did) ?? { plays: 0, cards: new Set<string>() };
// // //       g.plays += n;
// // //       g.cards.add(cid);
// // //       gameAgg.set(did, g);
// // //     }
// // //     const onParty = new Set(cards.map((c) => c.id));

// // //     // Games of this party: what the party was set up with (unlimited, or N
// // //     // plays per card) plus any game a card actually played.
// // //     const partyGames: { deviceId: string; maxPlays: number | null }[] = (
// // //       ((party.gameEntitlements as any[]) ?? []) as any[]
// // //     )
// // //       .filter((g) => g && g.deviceId)
// // //       .map((g) => ({
// // //         deviceId: String(g.deviceId),
// // //         maxPlays: g.maxPlays != null ? Number(g.maxPlays) : null,
// // //       }));
// // //     const gameIds = [
// // //       ...new Set([...partyGames.map((g) => g.deviceId), ...gameAgg.keys()]),
// // //     ];
// // //     const deviceRows = gameIds.length
// // //       ? await Device.findAll({
// // //           where: { id: gameIds, tenantId: creator.tenantId },
// // //           attributes: ["id", "name"],
// // //         })
// // //       : [];
// // //     const deviceName = new Map<string, string>(
// // //       deviceRows.map((d) => [d.id, d.name]),
// // //     );
// // //     const games = gameIds
// // //       .map((id) => {
// // //         const cfg = partyGames.find((g) => g.deviceId === id);
// // //         const agg = gameAgg.get(id);
// // //         return {
// // //           deviceId: id,
// // //           name: deviceName.get(id) ?? "Game",
// // //           // included in the package? (false = played but not in the preset)
// // //           included: !!cfg,
// // //           unlimited: cfg ? cfg.maxPlays == null : false,
// // //           maxPlays: cfg ? cfg.maxPlays : null, // per card; null = unlimited
// // //           plays: agg?.plays ?? 0,
// // //           cardsPlayed: agg ? agg.cards.size : 0,
// // //         };
// // //       })
// // //       .sort((a, b) => a.name.localeCompare(b.name));

// // //     const billCards = allCardIds
// // //       .map((id) => {
// // //         const pl = cardAgg.get(id);
// // //         return {
// // //           id,
// // //           rfidUid: rfidOf.get(id) ?? "",
// // //           issuedAt: issuedBy.get(id) ?? null,
// // //           plays: pl ? pl.plays : 0,
// // //           firstPlayAt: pl ? pl.firstAt : null,
// // //           lastPlayAt: pl ? pl.lastAt : null,
// // //           stillOnParty: onParty.has(id),
// // //           // plays of this card per game (only games it actually played)
// // //           gamePlays: pl
// // //             ? [...pl.games.entries()].map(([deviceId, n]) => ({
// // //                 deviceId,
// // //                 name: deviceName.get(deviceId) ?? "Game",
// // //                 plays: n,
// // //               }))
// // //             : [],
// // //         };
// // //       })
// // //       .sort((a, b) => String(a.rfidUid).localeCompare(String(b.rfidUid)));
// // //     let allPlays = 0;
// // //     let firstMs = Infinity;
// // //     let lastMs = -Infinity;
// // //     for (const c of cardAgg.values()) {
// // //       allPlays += c.plays;
// // //       firstMs = Math.min(firstMs, asTime(c.firstAt));
// // //       lastMs = Math.max(lastMs, asTime(c.lastAt));
// // //     }
// // //     const firstPlayAt = cardAgg.size ? new Date(firstMs) : null;
// // //     const lastPlayAt = cardAgg.size ? new Date(lastMs) : null;

// // //     return {
// // //       id: party.id,
// // //       label: party.label,
// // //       // NEW - for the printed bill
// // //       locationId: party.locationId,
// // //       category: party.category,
// // //       createdAt: party.createdAt,
// // //       createdByName: creatorUser?.name ?? null,
// // //       guestName,
// // //       guestPhone,
// // //       eventDate: booking?.eventDate ?? null,
// // //       startTime: booking?.startTime ?? null,
// // //       durationHours: booking ? Number(booking.durationHours) : null,
// // //       totalPlays: allPlays,
// // //       firstPlayAt,
// // //       lastPlayAt,
// // //       bookingId: party.bookingId,
// // //       billingStatus,
// // //       settledAt: party.settledAt ?? null,
// // //       cardCount: party.cardCount,
// // //       unitPrice: Number(party.unitPrice),
// // //       listTotal,
// // //       discountAmount,
// // //       discountPct: listTotal > 0 ? r2((discountAmount / listTotal) * 100) : 0,
// // //       discountReason: party.discountReason,
// // //       finalTotal,
// // //       amountPaid,
// // //       balanceDue,
// // //       canEdit: billingStatus === "open",
// // //       canSettle:
// // //         billingStatus === "open" &&
// // //         (!party.bookingId || amountPaid + 0.005 >= finalTotal),
// // //       maxDiscountPct: this.maxDiscountPctFor(creator.role),
// // //       payments: payments.map((p: any) => ({
// // //         id: p.id,
// // //         amount: Number(p.amount),
// // //         tender: p.tender,
// // //         notes: p.notes,
// // //         createdAt: p.createdAt,
// // //         recordedByName: p.RecordedByUser?.name ?? null,
// // //       })),
// // //       cards: cards.map((c) => ({
// // //         id: c.id,
// // //         rfidUid: c.rfidUid,
// // //         status: c.status,
// // //         used: used.has(c.id),
// // //       })),
// // //       // NEW - every card of this party (incl. decommissioned ones) with its
// // //       // plays and first/last tap - the card list of the printed bill
// // //       billCards,
// // //       games,
// // //     };
// // //   }

// // //   // Change the rate and/or discount of an OPEN party (this is what you do at
// // //   // the end of the party, once the discount is finally agreed).
// // //   async setPricing(
// // //     creator: CreatorContext,
// // //     partyId: string,
// // //     data: SetPartyPricingDTO,
// // //   ) {
// // //     // NEW - changing the rate is a price decision (a lower rate = a hidden
// // //     // discount), so it is manager / super admin only, not just the route.
// // //     if (creator.role === "cashier") {
// // //       throw new ForbiddenError(
// // //         "Only a manager or the super admin can change the rate or discount",
// // //       );
// // //     }
// // //     const party = await this.findAccessible(creator, partyId);
// // //     this.assertOpen(party);

// // //     const oldList = Number(party.listTotal);
// // //     const oldDiscount = Number(party.discountAmount);
// // //     const oldFinal = Number(party.finalTotal);
// // //     const oldUnit = Number(party.unitPrice);

// // //     const unitPrice = data.unitPrice != null ? data.unitPrice : oldUnit;
// // //     const listTotal =
// // //       data.unitPrice != null ? r2(unitPrice * party.cardCount) : oldList;

// // //     let discountAmount: number;
// // //     if (data.discountAmount != null) {
// // //       discountAmount = r2(data.discountAmount);
// // //     } else if (data.discountPercent != null) {
// // //       discountAmount = r2((listTotal * data.discountPercent) / 100);
// // //     } else {
// // //       // only the rate changed - keep the same discount PERCENT
// // //       const oldPct = oldList > 0 ? oldDiscount / oldList : 0;
// // //       discountAmount = r2(listTotal * oldPct);
// // //     }
// // //     if (discountAmount > listTotal + 0.004) {
// // //       throw new BadRequestError(
// // //         `The discount (₹${discountAmount}) can't be more than the list price (₹${listTotal})`,
// // //       );
// // //     }
// // //     const reason =
// // //       discountAmount > 0.004
// // //         ? (data.discountReason ?? party.discountReason ?? null)
// // //         : null;
// // //     if (discountAmount > 0.004 && !reason) {
// // //       throw new BadRequestError(
// // //         `A reason is required to discount ₹${discountAmount} off ₹${listTotal}`,
// // //       );
// // //     }
// // //     this.assertDiscountAllowed(creator, discountAmount, listTotal);

// // //     const finalTotal = r2(listTotal - discountAmount);
// // //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // //     if (finalTotal + 0.005 < paid) {
// // //       throw new BadRequestError(
// // //         `₹${paid} has already been collected, so the party total can't go below that (this would be ₹${finalTotal}). There are no refunds.`,
// // //       );
// // //     }

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       await party.update(
// // //         {
// // //           unitPrice: unitPrice.toFixed(2),
// // //           listTotal: listTotal.toFixed(2),
// // //           discountAmount: discountAmount.toFixed(2),
// // //           discountReason: reason,
// // //           finalTotal: finalTotal.toFixed(2),
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       await this.syncBookingPrice(party, finalTotal, transaction);
// // //     });

// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       locationId: party.locationId,
// // //       actorId: creator.userId,
// // //       actorRole: creator.role,
// // //       action: "update",
// // //       entityType: "party",
// // //       entityId: party.id,
// // //       summary:
// // //         `Party "${party.label}" bill changed: ₹${oldFinal} → ₹${finalTotal} (discount ₹${discountAmount})`.slice(
// // //           0,
// // //           300,
// // //         ),
// // //       meta: {
// // //         event: "party_pricing_changed",
// // //         before: {
// // //           unitPrice: oldUnit,
// // //           listTotal: oldList,
// // //           discountAmount: oldDiscount,
// // //           finalTotal: oldFinal,
// // //         },
// // //         after: { unitPrice, listTotal, discountAmount, finalTotal },
// // //         reason,
// // //       },
// // //     });

// // //     return this.getBill(creator, partyId);
// // //   }

// // //   // Take UNUSED cards off an open party. They go back to being plain cards and
// // //   // the bill drops by the same number of cards (same discount percent).
// // //   async removeCards(
// // //     creator: CreatorContext,
// // //     partyId: string,
// // //     data: RemovePartyCardsDTO,
// // //   ) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     this.assertOpen(party);

// // //     const ids = Array.from(new Set(data.cardIds));
// // //     const cards = await Card.findAll({
// // //       where: {
// // //         id: { [Op.in]: ids },
// // //         tenantId: creator.tenantId,
// // //         partyId: party.id,
// // //       },
// // //     });
// // //     if (cards.length !== ids.length) {
// // //       throw new BadRequestError(
// // //         "Some of the selected cards don't belong to this party (or were already taken off)",
// // //       );
// // //     }
// // //     const used = await this.usedCardIds(
// // //       creator.tenantId,
// // //       cards.map((c) => c.id),
// // //     );
// // //     if (used.size > 0) {
// // //       const names = cards
// // //         .filter((c) => used.has(c.id))
// // //         .map((c) => c.rfidUid)
// // //         .join(", ");
// // //       throw new BadRequestError(
// // //         `These cards were already used, so they can't be removed: ${names}. After the party is over, decommission them instead.`,
// // //       );
// // //     }
// // //     const n = cards.length;
// // //     if (party.cardCount - n < 1) {
// // //       throw new BadRequestError(
// // //         "A party must keep at least one card. To cancel the whole party use Void.",
// // //       );
// // //     }

// // //     const oldList = Number(party.listTotal);
// // //     const oldDiscount = Number(party.discountAmount);
// // //     const oldFinal = Number(party.finalTotal);
// // //     const unit = Number(party.unitPrice);
// // //     const newList = Math.max(0, r2(oldList - n * unit));
// // //     const pct = oldList > 0 ? oldDiscount / oldList : 0;
// // //     const newDiscount = r2(newList * pct);
// // //     const newFinal = r2(newList - newDiscount);
// // //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // //     if (newFinal + 0.005 < paid) {
// // //       throw new BadRequestError(
// // //         `₹${paid} has already been collected, so removing these cards would take the bill to ₹${newFinal} - below what was paid. There are no refunds, so keep the cards or adjust the discount first.`,
// // //       );
// // //     }

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       for (const card of cards) {
// // //         await cardGameEntitlementRepository.deactivateAllForCard(
// // //           creator.tenantId,
// // //           card.id,
// // //           transaction,
// // //         );
// // //         await cardRepository.updateForTenant(
// // //           creator.tenantId,
// // //           card.id,
// // //           {
// // //             cardType: "customer",
// // //             status: "unassigned",
// // //             partyLabel: null,
// // //             expiresAt: null,
// // //             customerPackageId: null,
// // //             partyId: null,
// // //             assignedAt: null,
// // //           } as any,
// // //           { transaction },
// // //         );
// // //       }
// // //       await PartyCardAssignment.update(
// // //         {
// // //           isVoided: true,
// // //           voidedAt: new Date(),
// // //           voidedBy: creator.userId,
// // //           voidReason: "Removed from party before use",
// // //         } as any,
// // //         {
// // //           where: {
// // //             partyId: party.id,
// // //             cardId: { [Op.in]: cards.map((c) => c.id) },
// // //             isVoided: false,
// // //           },
// // //           transaction,
// // //         },
// // //       );
// // //       await party.update(
// // //         {
// // //           cardCount: party.cardCount - n,
// // //           listTotal: newList.toFixed(2),
// // //           discountAmount: newDiscount.toFixed(2),
// // //           discountReason: newDiscount > 0.004 ? party.discountReason : null,
// // //           finalTotal: newFinal.toFixed(2),
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       await this.syncBookingPrice(party, newFinal, transaction);
// // //     });

// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       locationId: party.locationId,
// // //       actorId: creator.userId,
// // //       actorRole: creator.role,
// // //       action: "update",
// // //       entityType: "party",
// // //       entityId: party.id,
// // //       summary:
// // //         `Party "${party.label}": ${n} unused card(s) removed, bill ₹${oldFinal} → ₹${newFinal}`.slice(
// // //           0,
// // //           300,
// // //         ),
// // //       meta: {
// // //         event: "party_cards_removed",
// // //         cardIds: cards.map((c) => c.id),
// // //         rfidUids: cards.map((c) => c.rfidUid),
// // //         before: {
// // //           cardCount: party.cardCount + n,
// // //           listTotal: oldList,
// // //           finalTotal: oldFinal,
// // //         },
// // //         after: {
// // //           cardCount: party.cardCount,
// // //           listTotal: newList,
// // //           finalTotal: newFinal,
// // //         },
// // //       },
// // //     });

// // //     return this.getBill(creator, partyId);
// // //   }

// // //   // Lock the bill. Only possible once everything has been paid.
// // //   async settleParty(creator: CreatorContext, partyId: string) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     this.assertOpen(party);

// // //     // NEW - a cashier can't close a free (Rs 0) bill; a manager must set the
// // //     // rate or knowingly mark it complimentary.
// // //     if (creator.role === "cashier" && Number(party.finalTotal) <= 0) {
// // //       throw new ForbiddenError(
// // //         "This bill is Rs 0 - ask a manager to set the rate (or approve it as complimentary) before settling",
// // //       );
// // //     }

// // //     if (party.bookingId) {
// // //       const booking = await Booking.findOne({
// // //         where: { id: party.bookingId, tenantId: creator.tenantId },
// // //         attributes: ["id", "status"],
// // //       });
// // //       if (booking?.status === "cancelled") {
// // //         throw new BadRequestError(
// // //           "This party's booking is cancelled, so it can't be settled",
// // //         );
// // //       }
// // //       const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // //       const finalTotal = Number(party.finalTotal);
// // //       if (paid + 0.005 < finalTotal) {
// // //         throw new BadRequestError(
// // //           `₹${r2(finalTotal - paid)} is still due (bill ₹${finalTotal}, paid ₹${paid}). Collect it first, then settle.`,
// // //         );
// // //       }
// // //     }

// // //     await party.update({
// // //       settledAt: new Date(),
// // //       settledBy: creator.userId,
// // //     } as any);

// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       locationId: party.locationId,
// // //       actorId: creator.userId,
// // //       actorRole: creator.role,
// // //       action: "update",
// // //       entityType: "party",
// // //       entityId: party.id,
// // //       summary: `Party "${party.label}" settled at ₹${party.finalTotal}`.slice(
// // //         0,
// // //         300,
// // //       ),
// // //       meta: {
// // //         event: "party_settled",
// // //         finalTotal: Number(party.finalTotal),
// // //         cardCount: party.cardCount,
// // //       },
// // //     });

// // //     // NEW - the event is over and paid for: switch every party card off.
// // //     const decommission = await this.decommissionAllCards(creator, partyId);

// // //     const bill: any = await this.getBill(creator, partyId);
// // //     bill.decommission = decommission;
// // //     return bill;
// // //   }

// // //   private async findAccessible(creator: CreatorContext, partyId: string) {
// // //     const party = await Party.findOne({
// // //       where: { id: partyId, tenantId: creator.tenantId },
// // //     });
// // //     if (!party) {
// // //       throw new NotFoundError("Party not found");
// // //     }
// // //     this.assertLocationAllowed(creator, party.locationId);
// // //     return party;
// // //   }

// // //   private toDetail(
// // //     party: Party,
// // //     cards: Card[],
// // //     bookingStatus: string | null = null,
// // //   ) {
// // //     return {
// // //       id: party.id,
// // //       locationId: party.locationId,
// // //       bookingId: party.bookingId,
// // //       // NEW - lets the frontend tell "this event is actually over"
// // //       // (the booking is completed/cancelled) apart from "this party
// // //       // record was voided" - different concepts, see getParty's
// // //       // comment. null when there's no linked booking at all.
// // //       bookingStatus,
// // //       packageId: party.packageId,
// // //       customerPackageId: party.customerPackageId,
// // //       label: party.label,
// // //       category: party.category,
// // //       cardCount: party.cardCount,
// // //       unitPrice: party.unitPrice,
// // //       listTotal: party.listTotal,
// // //       discountAmount: party.discountAmount,
// // //       discountPct:
// // //         Number(party.listTotal) > 0
// // //           ? Number(
// // //               (
// // //                 (Number(party.discountAmount) / Number(party.listTotal)) *
// // //                 100
// // //               ).toFixed(2),
// // //             )
// // //           : 0,
// // //       discountReason: party.discountReason,
// // //       finalTotal: party.finalTotal,
// // //       softPlayMinutes: party.softPlayMinutes,
// // //       gameEntitlements: party.gameEntitlements,
// // //       status: party.status,
// // //       // NEW - open / settled / voided
// // //       billingStatus: this.billingStatusOf(party),
// // //       settledAt: party.settledAt ?? null,
// // //       createdAt: party.createdAt,
// // //       // NEW - same flag as listParties' row mapping (see that
// // //       // comment): true only while at least one of these cards is
// // //       // still a live Game Card, not yet reset back to "customer" by
// // //       // decommissionAllCards. Derived here from the actual cards just
// // //       // fetched, rather than a second query, since every caller of
// // //       // toDetail already has them in hand.
// // //       hasCardsToDecommission: cards.some((c) => c.cardType !== "customer"),
// // //       cards: cards.map((c) => ({
// // //         id: c.id,
// // //         rfidUid: c.rfidUid,
// // //         status: c.status,
// // //         expiresAt: c.expiresAt,
// // //       })),
// // //     };
// // //   }
// // // }

// // // export default new PartyService();

// // // // src/services/party.service.ts
// // // import { Op, Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import Party from "../db/models/party";
// // // import Card from "../db/models/card";
// // // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // // import Booking from "../db/models/booking";
// // // import BookingPayment from "../db/models/bookingPayment";
// // // import cashDrawerService from "./cashDrawer.service";
// // // import Package from "../db/models/package";
// // // import Location from "../db/models/location";
// // // import User from "../db/models/user";
// // // import Customer from "../db/models/customer";
// // // import Device from "../db/models/device";
// // // import cardService from "./card.service";
// // // import cardRepository from "../repositories/card.repository";
// // // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // // import auditLogService from "./auditLog.service";
// // // import {
// // //   CreatePartyDTO,
// // //   ListPartiesDTO,
// // //   AddCardsToPartyDTO,
// // //   SetPartyPricingDTO,
// // //   RemovePartyCardsDTO,
// // // } from "../dto/party.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import { istDayBounds } from "../utils/date.util";
// // // import { assertDevicesUsable } from "../utils/deviceAccess.util";

// // // // MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// // // // writes into a walk-in booking's `notes` field when it auto-creates
// // // // one behind the scenes. This is the ONLY way voidParty (below) can
// // // // tell "a booking that only ever existed FOR this party, safe to
// // // // cancel outright" apart from "a real booking a customer actually
// // // // made, never touch it" - there is no boolean flag on Booking for
// // // // this (adding one is a schema migration; this marker needed none).
// // // const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

// // // // NEW - a store manager can discount a party by at most this much on their
// // // // own. Anything bigger needs the super admin. Cashiers can't discount at all.
// // // const MANAGER_MAX_DISCOUNT_PCT = 10;
// // // const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // class PartyService {
// // //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only manage parties at your own branch",
// // //       );
// // //     }
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // The core of Phase C: creates ONE party record and issues EVERY
// // //   // one of its cards in a single call, all inside one transaction -
// // //   // if any card fails (a duplicate RFID, say), the whole party is
// // //   // rolled back, never left half-issued.
// // //   //
// // //   // List price vs. final price, explicitly: cards.length x unitPrice
// // //   // is the LIST total - what the package/rate actually says N cards
// // //   // should cost. finalTotal is what the manager actually agreed with
// // //   // the customer. The difference becomes discountAmount, and is only
// // //   // ever allowed WITH a reason attached - that reason, and the
// // //   // discount's size, are exactly what shows a super admin in the EOD
// // //   // report later (Phase D) when a manager gave money off.
// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW - who may give how much discount (see MANAGER_MAX_DISCOUNT_PCT).
// // //   private assertDiscountAllowed(
// // //     creator: CreatorContext,
// // //     discountAmount: number,
// // //     listTotal: number,
// // //   ) {
// // //     if (discountAmount <= 0.004) return;
// // //     if (creator.role === "tenant_super_admin") return;
// // //     if (creator.role === "location_admin") {
// // //       const pct = listTotal > 0 ? (discountAmount / listTotal) * 100 : 100;
// // //       if (pct > MANAGER_MAX_DISCOUNT_PCT + 0.0001) {
// // //         throw new ForbiddenError(
// // //           `A manager can give at most ${MANAGER_MAX_DISCOUNT_PCT}% discount (this one is ${pct.toFixed(1)}%). Ask the super admin for a bigger discount.`,
// // //         );
// // //       }
// // //       return;
// // //     }
// // //     throw new ForbiddenError(
// // //       `Only a manager (up to ${MANAGER_MAX_DISCOUNT_PCT}%) or the super admin can give a discount`,
// // //     );
// // //   }

// // //   // NEW - total money received on a party's booking so far.
// // //   private async paidOnBooking(
// // //     tenantId: string,
// // //     bookingId: string | null,
// // //     transaction?: Transaction,
// // //   ): Promise<number> {
// // //     if (!bookingId) return 0;
// // //     const rows = await BookingPayment.findAll({
// // //       where: { tenantId, bookingId },
// // //       attributes: ["amount"],
// // //       transaction,
// // //     });
// // //     return r2(rows.reduce((sum, r) => sum + Number(r.amount), 0));
// // //   }

// // //   // NEW - the bill can only be changed while the party is open.
// // //   private assertOpen(party: Party) {
// // //     if (party.status === "voided") {
// // //       throw new BadRequestError("This party is voided");
// // //     }
// // //     if (party.settledAt) {
// // //       throw new BadRequestError(
// // //         "This party is already settled - the bill is locked and nothing can be added, removed or discounted any more",
// // //       );
// // //     }
// // //   }

// // //   // NEW - a card counts as "used" once any of its games was played or a
// // //   // soft-play session was started on it. Used cards are never taken off.
// // //   private async usedCardIds(
// // //     tenantId: string,
// // //     cardIds: string[],
// // //   ): Promise<Set<string>> {
// // //     const used = new Set<string>();
// // //     if (!cardIds.length) return used;
// // //     const ent = (await sequelize.query(
// // //       `SELECT DISTINCT card_id AS id FROM card_game_entitlements
// // //         WHERE tenant_id = :tenantId AND card_id IN (:ids) AND plays_used > 0`,
// // //       { replacements: { tenantId, ids: cardIds }, type: "SELECT" as any },
// // //     )) as any[];
// // //     for (const r of ent) used.add(String(r.id));
// // //     try {
// // //       const sp = (await sequelize.query(
// // //         `SELECT DISTINCT card_id AS id FROM soft_play_sessions WHERE card_id IN (:ids)`,
// // //         { replacements: { ids: cardIds }, type: "SELECT" as any },
// // //       )) as any[];
// // //       for (const r of sp) used.add(String(r.id));
// // //     } catch {
// // //       // soft play isn't installed on every deployment - then nothing is used
// // //     }
// // //     return used;
// // //   }

// // //   // NEW - keep the booking's price equal to the party's final total (the same
// // //   // rule createParty already follows).
// // //   private async syncBookingPrice(
// // //     party: Party,
// // //     finalTotal: number,
// // //     transaction: Transaction,
// // //   ) {
// // //     if (!party.bookingId) return;
// // //     await Booking.update({ price: finalTotal.toFixed(2) } as any, {
// // //       where: { id: party.bookingId, tenantId: party.tenantId },
// // //       transaction,
// // //     });
// // //   }

// // //   async createParty(creator: CreatorContext, data: CreatePartyDTO) {
// // //     this.assertLocationAllowed(creator, data.locationId);

// // //     let pkg: Package | null = null;
// // //     if (data.packageId) {
// // //       pkg = await Package.findOne({
// // //         where: { id: data.packageId, tenantId: creator.tenantId },
// // //       });
// // //       if (!pkg) {
// // //         throw new BadRequestError(`Package ${data.packageId} not found`);
// // //       }
// // //     }

// // //     let booking: Booking | null = null;
// // //     if (data.bookingId) {
// // //       booking = await Booking.findOne({
// // //         where: { id: data.bookingId, tenantId: creator.tenantId },
// // //       });
// // //       if (!booking) {
// // //         throw new BadRequestError(`Booking ${data.bookingId} not found`);
// // //       }
// // //       if (booking.locationId !== data.locationId) {
// // //         throw new BadRequestError(
// // //           "This booking belongs to a different branch than this party",
// // //         );
// // //       }
// // //       if (booking.status === "cancelled") {
// // //         throw new BadRequestError(
// // //           "Can't create a party against a cancelled booking",
// // //         );
// // //       }
// // //     }

// // //     // NEW - games: use what was sent, else the package's preset games.
// // //     const devices =
// // //       data.devices && data.devices.length > 0
// // //         ? data.devices
// // //         : ((pkg?.defaultDevices as any[] | null) ?? []).map((d: any) => ({
// // //             deviceId: d.deviceId,
// // //             ...(d.maxPlays != null ? { maxPlays: d.maxPlays } : {}),
// // //           }));
// // //     if (devices.length === 0) {
// // //       throw new BadRequestError(
// // //         "At least one allowed game is required for a party card (pick games, or choose a package that has games set)",
// // //       );
// // //     }
// // //     // NEW - games may come from any branch the caller is allowed to use
// // //     // (super admin: all branches of the tenant).
// // //     // Games of a package the caller may use are pre-approved by the super
// // //     // admin (this is how a 2-branch package works for a branch manager).
// // //     const pkgPreset: string[] =
// // //       pkg &&
// // //       (creator.role === "tenant_super_admin" ||
// // //         creator.locationIds.includes(pkg.locationId))
// // //         ? ((pkg.defaultDevices as any[] | null) ?? []).map(
// // //             (d: any) => d.deviceId,
// // //           )
// // //         : [];
// // //     await assertDevicesUsable(
// // //       creator,
// // //       devices.map((d: any) => d.deviceId),
// // //       pkgPreset,
// // //     );

// // //     const cardCount = data.cards.length;
// // //     // FIXED - a packageId used to only supply the DEFAULT rate; a
// // //     // caller-supplied unitPrice silently overrode it with no check
// // //     // that it matched, so a package's real price could be undercut
// // //     // (e.g. sent as ₹1 instead of the package's real ₹500) with zero
// // //     // discountReason, zero audit trail, and no flag in EOD's
// // //     // Discount Breakdown - the exact discount-accounting path this
// // //     // schema otherwise enforces everywhere else. Once a package is
// // //     // given, its basePrice is now the ONLY source for unitPrice; the
// // //     // only way to charge less is finalTotal + a reason, same as
// // //     // every other discount in this codebase.
// // //     // CHANGED - no rate at all is allowed now (0 = "to be settled later").
// // //     const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice ?? 0);
// // //     const listTotal = Number((unitPrice * cardCount).toFixed(2));
// // //     const finalTotal = data.finalTotal ?? listTotal;

// // //     if (finalTotal > listTotal) {
// // //       throw new BadRequestError(
// // //         `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
// // //       );
// // //     }
// // //     const discountAmount = Number((listTotal - finalTotal).toFixed(2));
// // //     if (discountAmount > 0 && !data.discountReason) {
// // //       throw new BadRequestError(
// // //         `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
// // //       );
// // //     }
// // //     // NEW - manager max 10%, cashier none, super admin any.
// // //     this.assertDiscountAllowed(creator, discountAmount, listTotal);
// // //     // NEW - the agreed total can't be below what's already been collected on
// // //     // this booking (there are no refunds).
// // //     if (booking) {
// // //       const alreadyPaid = await this.paidOnBooking(
// // //         creator.tenantId,
// // //         booking.id,
// // //       );
// // //       if (finalTotal + 0.005 < alreadyPaid) {
// // //         throw new BadRequestError(
// // //           `₹${alreadyPaid} advance is already collected, but ${cardCount} card(s) come to only ₹${finalTotal}. The party total can't be below the advance - add more cards, ask a manager to raise the rate, or cancel the booking and refund the advance.`,
// // //         );
// // //       }
// // //     }

// // //     // Duplicate RFIDs within the same request would otherwise let one
// // //     // physical tag silently claim two of the party's "N cards" -
// // //     // caught here, before any card is touched, rather than as a
// // //     // confusing partial failure mid-transaction.
// // //     const rfids = data.cards.map((c) => c.rfidUid);
// // //     if (new Set(rfids).size !== rfids.length) {
// // //       throw new BadRequestError(
// // //         "The same RFID was listed more than once for this party",
// // //       );
// // //     }

// // //     const result = await sequelize.transaction(
// // //       async (transaction: Transaction) => {
// // //         const party = await Party.create(
// // //           {
// // //             tenantId: creator.tenantId,
// // //             locationId: data.locationId,
// // //             bookingId: data.bookingId ?? null,
// // //             packageId: data.packageId ?? null,
// // //             customerPackageId: data.customerPackageId ?? null,
// // //             label: data.label.trim(),
// // //             category: data.category,
// // //             cardCount,
// // //             unitPrice: unitPrice.toFixed(2),
// // //             listTotal: listTotal.toFixed(2),
// // //             discountAmount: discountAmount.toFixed(2),
// // //             discountReason: data.discountReason ?? null,
// // //             finalTotal: finalTotal.toFixed(2),
// // //             softPlayMinutes: data.softPlayMinutes ?? null,
// // //             gameEntitlements: devices,
// // //             createdBy: creator.userId,
// // //           } as any,
// // //           { transaction },
// // //         );

// // //         const cards: Card[] = [];
// // //         for (const c of data.cards) {
// // //           const card = await cardService.issueGameCardWithinTransaction(
// // //             creator,
// // //             {
// // //               cardType: "party",
// // //               locationId: data.locationId,
// // //               rfidUid: c.rfidUid,
// // //               devices,
// // //               validForMinutes: data.durationMinutes,
// // //               partyLabel: data.label.trim(),
// // //               customerPackageId: data.customerPackageId,
// // //               partyId: party.id,
// // //             } as any,
// // //             transaction,
// // //           );
// // //           cards.push(card);
// // //         }

// // //         // The party's final price is the authoritative, final charge -
// // //         // sync it onto the booking so balanceDue (computed as
// // //         // booking.price - amountPaid, in booking.service.ts) is
// // //         // correct the moment the party is created, without needing a
// // //         // separate "edit booking price" step.
// // //         if (booking) {
// // //           await booking.update({ price: finalTotal.toFixed(2) } as any, {
// // //             transaction,
// // //           });
// // //         }

// // //         return { party, cards };
// // //       },
// // //     );

// // //     return this.toDetail(result.party, result.cards);
// // //   }

// // //   async getParty(creator: CreatorContext, partyId: string) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     const cards = await Card.findAll({ where: { partyId: party.id } });
// // //     // NEW - the linked booking's status, so the frontend can tell "this
// // //     // event is over" (booking completed/cancelled) apart from "this
// // //     // party record was a mistake" (party.status === voided) - two
// // //     // genuinely different things that used to look identical to the
// // //     // UI (addCardsToPartyModal had no way to know the event was
// // //     // already over, so it would happily let staff add cards to a
// // //     // finished party and only find out from a cryptic 400 on submit).
// // //     const booking = party.bookingId
// // //       ? await Booking.findOne({
// // //           where: { id: party.bookingId, tenantId: creator.tenantId },
// // //           attributes: ["id", "status"],
// // //         })
// // //       : null;
// // //     return this.toDetail(party, cards, booking?.status ?? null);
// // //   }

// // //   async listParties(creator: CreatorContext, filters: ListPartiesDTO) {
// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (creator.role === "tenant_super_admin") {
// // //       if (filters.locationId) where.locationId = filters.locationId;
// // //     } else {
// // //       where.locationId = { [Op.in]: creator.locationIds };
// // //     }
// // //     if (filters.bookingId) where.bookingId = filters.bookingId;
// // //     // FIXED - was new Date(`${dateStr}T00:00:00`) with no UTC offset,
// // //     // which this codebase's date.util.ts header comment exists
// // //     // specifically to warn against: parsed in the SERVER's timezone
// // //     // (UTC on Railway), not IST, silently shifting the whole day's
// // //     // filter by 5h30m. A party created just after midnight IST could
// // //     // be missed when filtering for "today," or wrongly included when
// // //     // filtering for "yesterday." Every other report in this codebase
// // //     // already uses istDayBounds - this was the one file that didn't.
// // //     if (filters.startDate || filters.endDate) {
// // //       const { start, end } = istDayBounds(
// // //         filters.startDate ?? filters.endDate!,
// // //         filters.endDate ?? filters.startDate,
// // //       );
// // //       where.createdAt = {};
// // //       if (filters.startDate) where.createdAt[Op.gte] = start;
// // //       if (filters.endDate) where.createdAt[Op.lte] = end;
// // //     }

// // //     // FIXED - the real cause of GET /parties 500ing every time
// // //     // ("You have an error in your SQL syntax ... near ''20''" - a
// // //     // LIMIT clause with a quoted string instead of a number). This
// // //     // route has no validateRequestQuery/Zod coercion on it (unlike
// // //     // POST /parties), so req.query.page/pageSize always arrive as
// // //     // STRINGS straight off the URL ("20", not 20). "20" > 0 is still
// // //     // true in JS, so the old `filters.pageSize && filters.pageSize >
// // //     // 0 ? filters.pageSize : 25` kept the STRING "20" instead of
// // //     // falling through to the numeric default - and Sequelize/mysql2
// // //     // renders a string `limit` as a quoted literal, which MySQL
// // //     // rejects outright. Number(...) here forces a real number before
// // //     // it ever reaches Sequelize.
// // //     const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
// // //     const pageSize =
// // //       Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 25;

// // //     const { rows, count } = await Party.findAndCountAll({
// // //       where,
// // //       include: [
// // //         { model: Location, attributes: ["id", "name"] },
// // //         { model: User, as: "creator", attributes: ["id", "name"] },
// // //         // NEW - status only, just enough for the list view to grey out
// // //         // "Add Cards" once the event is actually over (booking
// // //         // completed/cancelled) without a separate request per row.
// // //         { model: Booking, attributes: ["id", "status"], required: false },
// // //       ],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     // NEW - one grouped count query for this whole page of parties,
// // //     // rather than a per-row lookup, to answer "is there anything LEFT
// // //     // to decommission here" without fetching every card's full row.
// // //     // A card still counts as "not yet decommissioned" as long as its
// // //     // cardType hasn't been reset back to "customer" -
// // //     // decommissionGameCard (card.service.ts) is what flips that, and
// // //     // decommissionAllCards (below) is what loops it per card - once
// // //     // every one of a party's cards has gone through that, this count
// // //     // drops to zero and the frontend can stop offering the button
// // //     // (same party staff don't need to repeat, and no misleading
// // //     // "0 decommissioned" toast if they tried anyway).
// // //     const partyIds = rows.map((p: any) => p.id);
// // //     const undecommissionedCounts =
// // //       partyIds.length > 0
// // //         ? await Card.findAll({
// // //             where: {
// // //               partyId: { [Op.in]: partyIds },
// // //               cardType: { [Op.ne]: "customer" },
// // //             },
// // //             attributes: [
// // //               "partyId",
// // //               [sequelize.fn("COUNT", sequelize.col("id")), "count"],
// // //             ],
// // //             group: ["partyId"],
// // //             raw: true,
// // //           })
// // //         : [];
// // //     const undecommissionedByParty = new Map<string, number>(
// // //       undecommissionedCounts.map((r: any) => [r.partyId, Number(r.count)]),
// // //     );

// // //     // NEW - when each listed party's cards stop working (latest card expiry),
// // //     // so the POS can show "time left" on every running party.
// // //     const endRows =
// // //       partyIds.length > 0
// // //         ? ((await Card.findAll({
// // //             where: { partyId: { [Op.in]: partyIds } },
// // //             attributes: [
// // //               "partyId",
// // //               [sequelize.fn("MAX", sequelize.col("expires_at")), "endsAt"],
// // //             ],
// // //             group: ["partyId"],
// // //             raw: true,
// // //           })) as any[])
// // //         : [];
// // //     const endsAtByParty = new Map<string, any>(
// // //       endRows.map((r: any) => [r.partyId, r.endsAt]),
// // //     );

// // //     // NEW - how much has been collected on each listed party's booking.
// // //     const bookingIds = rows.map((p: any) => p.bookingId).filter(Boolean);
// // //     const paidRows =
// // //       bookingIds.length > 0
// // //         ? ((await BookingPayment.findAll({
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               bookingId: { [Op.in]: bookingIds },
// // //             },
// // //             attributes: [
// // //               "bookingId",
// // //               [sequelize.fn("SUM", sequelize.col("amount")), "paid"],
// // //             ],
// // //             group: ["bookingId"],
// // //             raw: true,
// // //           })) as any[])
// // //         : [];
// // //     const paidByBooking = new Map<string, number>(
// // //       paidRows.map((r: any) => [r.bookingId, Number(r.paid)]),
// // //     );

// // //     return {
// // //       parties: rows.map((p: any) => ({
// // //         id: p.id,
// // //         label: p.label,
// // //         category: p.category,
// // //         cardCount: p.cardCount,
// // //         listTotal: p.listTotal,
// // //         discountAmount: p.discountAmount,
// // //         discountReason: p.discountReason,
// // //         finalTotal: p.finalTotal,
// // //         status: p.status,
// // //         // NEW - open/settled/voided + money collected vs still due
// // //         billingStatus: this.billingStatusOf(p),
// // //         settledAt: p.settledAt ?? null,
// // //         bookingId: p.bookingId ?? null,
// // //         endsAt: endsAtByParty.get(p.id) ?? null,
// // //         // NEW - the party's own per-card rate (POS 'add card' uses it)
// // //         unitPrice: Number(p.unitPrice),
// // //         amountPaid: r2(paidByBooking.get(p.bookingId) ?? 0),
// // //         balanceDue: p.bookingId
// // //           ? Math.max(
// // //               0,
// // //               r2(Number(p.finalTotal) - (paidByBooking.get(p.bookingId) ?? 0)),
// // //             )
// // //           : 0,
// // //         // NEW - "completed"/"cancelled" means the event is over, even
// // //         // though the PARTY record itself is still "active" (status
// // //         // only ever flips to "voided" for a mistaken entry - two
// // //         // different concepts, see getParty's comment).
// // //         bookingStatus: p.Booking?.status ?? null,
// // //         // NEW - true only while at least one of this party's cards is
// // //         // still a live Game Card (not yet reset to "customer"). Once
// // //         // decommissionAllCards has gone through every card, this goes
// // //         // false and the frontend hides the "Decommission All Cards"
// // //         // button instead of leaving it there to be clicked again on
// // //         // an already-empty party.
// // //         hasCardsToDecommission: (undecommissionedByParty.get(p.id) ?? 0) > 0,
// // //         branchName: p.Location?.name ?? null,
// // //         createdByName: p.creator?.name ?? null,
// // //         createdAt: p.createdAt,
// // //       })),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW - adds MORE cards to a party that's already running (e.g. 5
// // //   // kids got cards already, 2 more just showed up for the SAME
// // //   // birthday party) - without creating a second, disconnected Party
// // //   // record. Every new card is issued with the SAME partyId as the
// // //   // existing ones (via issueGameCardWithinTransaction's partyId
// // //   // param, exactly like createParty uses it above), so its usage -
// // //   // device taps, soft play, everything the Game Card Usage Report and
// // //   // getParty's own card list already query by partyId - ties back to
// // //   // this one party automatically. There is nothing to "link up"
// // //   // afterwards; this is the whole point of this endpoint existing.
// // //   //
// // //   // Two things are deliberately COPIED from the party's own existing,
// // //   // still-active cards rather than asked for again in the request:
// // //   //   - which games/devices the new cards can play (the party's own
// // //   //     gameEntitlements - every card in one party plays the same
// // //   //     games, same as createParty's rule)
// // //   //   - WHEN the new cards expire - BY DEFAULT they get the party's
// // //   //     REMAINING time (an existing active card's expiresAt minus
// // //   //     now), not a fresh full duration. A kid who joins an hour into
// // //   //     a 2-hour party can't end up with cards valid for a fresh 2
// // //   //     hours of their own; they stop when the rest of the party does.
// // //   //     Passing data.durationMinutes explicitly OVERRIDES this and
// // //   //     gives the new cards their own fresh window instead - staff's
// // //   //     call, for whenever that's genuinely what's needed (the event
// // //   //     itself ran long, say).
// // //   // If every one of the party's existing cards has already expired
// // //   // or been decommissioned AND no explicit durationMinutes was given,
// // //   // there's nothing to match the new cards' timing against - this
// // //   // throws (telling the caller to pass a custom duration, or create a
// // //   // fresh party) rather than silently guessing a window.
// // //   //
// // //   // Pricing: defaults to the party's own existing unitPrice for the
// // //   // new cards, ADDED ON TOP of the party's existing cardCount/
// // //   // listTotal/finalTotal/discountAmount - same list-vs-final/
// // //   // discount-reason accounting createParty enforces, just scoped to
// // //   // this top-up batch. A discount reason already on the party is left
// // //   // untouched unless THIS batch itself needs one.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async addCardsToParty(
// // //     creator: CreatorContext,
// // //     partyId: string,
// // //     data: AddCardsToPartyDTO,
// // //   ) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     if (party.status === "voided") {
// // //       throw new BadRequestError(
// // //         "This party is voided - create a new party instead of adding cards to it",
// // //       );
// // //     }
// // //     // NEW - a settled party is locked.
// // //     this.assertOpen(party);
// // //     // NEW - a cashier can't undercut the party's rate for the new cards
// // //     // (that would be a discount with no reason / no cap).
// // //     if (
// // //       creator.role === "cashier" &&
// // //       data.unitPrice != null &&
// // //       Math.abs(Number(data.unitPrice) - Number(party.unitPrice)) > 0.004
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "Only a manager or the super admin can change the per-card rate",
// // //       );
// // //     }

// // //     // NEW - once the linked booking is completed (or cancelled), the
// // //     // event is over - no custom durationMinutes override should be
// // //     // able to sneak new cards in after that, which is exactly the
// // //     // loophole a "match" vs "custom" duration choice would otherwise
// // //     // leave open (match-mode already throws once cards expire, but
// // //     // custom-mode has no natural stopping point of its own). Void
// // //     // stays available regardless - voiding a party is correcting a
// // //     // mistaken record, a different action from issuing new cards for
// // //     // a finished event, and the two shouldn't be coupled.
// // //     if (party.bookingId) {
// // //       const booking = await Booking.findOne({
// // //         where: { id: party.bookingId, tenantId: creator.tenantId },
// // //         attributes: ["id", "status"],
// // //       });
// // //       if (
// // //         booking &&
// // //         (booking.status === "completed" || booking.status === "cancelled")
// // //       ) {
// // //         throw new BadRequestError(
// // //           `This party's booking is already ${booking.status} - the event is over, so no more cards can be added. Decommission the party's cards instead if they need freeing up.`,
// // //         );
// // //       }
// // //     }

// // //     const rfids = data.cards.map((c) => c.rfidUid);
// // //     if (new Set(rfids).size !== rfids.length) {
// // //       throw new BadRequestError(
// // //         "The same RFID was listed more than once for this request",
// // //       );
// // //     }

// // //     // Timing: "match" (default - data.durationMinutes omitted) copies
// // //     // the REMAINING time off one of the party's own still-active
// // //     // cards, via the latest-expiring one as the template. An explicit
// // //     // data.durationMinutes instead gives these new cards their OWN
// // //     // fresh window, deliberately independent of the rest of the
// // //     // party - for when staff genuinely wants that (the event itself
// // //     // got extended, say), not just as a default anyone could land on
// // //     // by accident.
// // //     let validForMinutes: number;
// // //     if (data.durationMinutes != null) {
// // //       validForMinutes = Math.max(1, Math.round(data.durationMinutes));
// // //     } else {
// // //       const existingCards = await Card.findAll({
// // //         where: { partyId: party.id, status: "active" },
// // //         order: [["expiresAt", "DESC"]],
// // //       });
// // //       const template = existingCards[0];
// // //       if (!template) {
// // //         throw new BadRequestError(
// // //           "None of this party's cards are still active, so there's nothing to match the new cards' timing to - give these new cards a custom duration instead, or create a new party",
// // //         );
// // //       }
// // //       const remainingMs = template.expiresAt
// // //         ? new Date(template.expiresAt as any).getTime() - Date.now()
// // //         : null;
// // //       if (remainingMs == null || remainingMs <= 0) {
// // //         throw new BadRequestError(
// // //           "This party's cards have already expired - give these new cards a custom duration instead, or create a new party",
// // //         );
// // //       }
// // //       validForMinutes = Math.max(1, Math.round(remainingMs / 60_000));
// // //     }

// // //     const newCardCount = data.cards.length;
// // //     const unitPrice =
// // //       data.unitPrice != null ? Number(data.unitPrice) : Number(party.unitPrice);
// // //     const listTotalForNew = Number((unitPrice * newCardCount).toFixed(2));
// // //     const finalTotalForNew = data.finalTotal ?? listTotalForNew;

// // //     if (finalTotalForNew > listTotalForNew) {
// // //       throw new BadRequestError(
// // //         `The agreed total (₹${finalTotalForNew}) can't be MORE than the list price for these new cards (₹${listTotalForNew}) - adjust the rate or card count instead if more should genuinely be charged.`,
// // //       );
// // //     }
// // //     const discountForNew = Number(
// // //       (listTotalForNew - finalTotalForNew).toFixed(2),
// // //     );
// // //     if (discountForNew > 0 && !data.discountReason) {
// // //       throw new BadRequestError(
// // //         `A reason is required to discount ₹${discountForNew} off these new cards' list price (₹${listTotalForNew} → ₹${finalTotalForNew}).`,
// // //       );
// // //     }

// // //     // NEW - manager max 10%, cashier none, super admin any.
// // //     this.assertDiscountAllowed(creator, discountForNew, listTotalForNew);

// // //     const devices = (party.gameEntitlements as any) ?? [];

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       for (const c of data.cards) {
// // //         await cardService.issueGameCardWithinTransaction(
// // //           creator,
// // //           {
// // //             cardType: "party",
// // //             locationId: party.locationId,
// // //             rfidUid: c.rfidUid,
// // //             devices,
// // //             validForMinutes,
// // //             partyLabel: party.label,
// // //             customerPackageId: party.customerPackageId ?? undefined,
// // //             partyId: party.id,
// // //           } as any,
// // //           transaction,
// // //         );
// // //       }

// // //       await party.update(
// // //         {
// // //           cardCount: party.cardCount + newCardCount,
// // //           listTotal: (Number(party.listTotal) + listTotalForNew).toFixed(2),
// // //           discountAmount: (
// // //             Number(party.discountAmount) + discountForNew
// // //           ).toFixed(2),
// // //           discountReason:
// // //             discountForNew > 0 ? data.discountReason : party.discountReason,
// // //           finalTotal: (Number(party.finalTotal) + finalTotalForNew).toFixed(2),
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       // FIXED - the booking's price used to stay at the OLD total when cards
// // //       // were added, so "balance due" never grew with them.
// // //       await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
// // //     });

// // //     const allCards = await Card.findAll({ where: { partyId: party.id } });
// // //     return this.toDetail(party, allCards);
// // //   }

// // //   // Voids a party WITHOUT touching the physical cards themselves -
// // //   // they stay exactly as issued (still active, still usable for the
// // //   // rest of the event). This only corrects the PARTY RECORD (a
// // //   // mistaken entry, a duplicate party created by accident) and its
// // //   // card-count/revenue reporting - matching the same isReversed /
// // //   // isVoided pattern already used throughout this codebase
// // //   // (wallet_transactions, party_card_assignments). If the cards
// // //   // themselves genuinely need freeing up, decommissionGameCard
// // //   // (card.service.ts) handles that separately, per card.
// // //   //
// // //   // ══════════════════════════════════════════════════════════════
// // //   // FIXED - a confirmed real bug, found while testing: voiding a
// // //   // walk-in party used to leave its auto-created Booking (see
// // //   // CreatePartyModal.jsx's EOD NOTE) sitting there with status
// // //   // "confirmed" forever. That stale booking then collided with
// // //   // booking.service.ts's assertNoConflict same-day/same-
// // //   // location/overlapping-time check the NEXT time a walk-in party was
// // //   // created that day - the exact "This transaction already went
// // //   // through..." / 409 error reported after voiding one party and
// // //   // trying to create another. Now, voiding a party that has a linked
// // //   // booking ALSO cancels that booking - but ONLY when it's safe to:
// // //   // the booking's notes carry AUTO_WALKIN_BOOKING_MARKER, meaning it
// // //   // was created FOR this party and nothing else ever used it. A real
// // //   // booking a customer actually made (picked from the "Linked
// // //   // booking" dropdown instead of walk-in) is never touched - only its
// // //   // `price` was ever synced by createParty, never its lifecycle.
// // //   //
// // //   // Money already collected on that booking is NEVER edited on the
// // //   // original BookingPayment row - this codebase never does that
// // //   // (BookingPayment's own comment: "a payment record is never edited,
// // //   // only ever appended"). Instead, exactly like a WalletTransaction
// // //   // reversal or a corrected payment tender elsewhere in this
// // //   // codebase, an OFFSETTING entry is inserted via
// // //   // cashDrawerService.reverseMovementsForSource - the original
// // //   // payment stays on record forever (full audit trail of what was
// // //   // actually taken), but its effect on the cash drawer's running
// // //   // balance and on EOD's party-revenue total is now genuinely
// // //   // reversed, not silently left sitting there. See the matching fix
// // //   // in eod.service.ts (bookingPayments now excludes a cancelled
// // //   // booking's payments from its NET total) - these two fixes are a
// // //   // pair, neither is complete without the other.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async voidParty(creator: CreatorContext, partyId: string, reason: string) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     if (party.status === "voided") {
// // //       throw new BadRequestError("This party is already voided");
// // //     }
// // //     // NEW - no refunds, so a settled party can't be voided either. (A test
// // //     // party is removed by the super admin with "Remove test party".)
// // //     if (party.settledAt) {
// // //       throw new BadRequestError(
// // //         "This party is settled and locked, so it can't be voided. If it was only a test, the super admin can remove it.",
// // //       );
// // //     }

// // //     let bookingCancelled = false;
// // //     let moneyReversed = 0;

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       await party.update(
// // //         {
// // //           status: "voided",
// // //           voidedAt: new Date(),
// // //           voidedBy: creator.userId,
// // //           voidReason: reason,
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       await PartyCardAssignment.update(
// // //         {
// // //           isVoided: true,
// // //           voidedAt: new Date(),
// // //           voidedBy: creator.userId,
// // //           voidReason: reason,
// // //         } as any,
// // //         { where: { partyId: party.id, isVoided: false }, transaction },
// // //       );

// // //       if (party.bookingId) {
// // //         const booking = await Booking.findOne({
// // //           where: { id: party.bookingId, tenantId: creator.tenantId },
// // //           transaction,
// // //         });
// // //         if (
// // //           booking &&
// // //           booking.status !== "cancelled" &&
// // //           booking.status !== "completed" &&
// // //           typeof booking.notes === "string" &&
// // //           booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER)
// // //         ) {
// // //           await booking.update(
// // //             {
// // //               status: "cancelled",
// // //               cancelledBy: creator.userId,
// // //               cancelledAt: new Date(),
// // //               cancelledReason: `Auto-created for party "${party.label}", which was voided (${reason})`,
// // //             } as any,
// // //             { transaction },
// // //           );
// // //           bookingCancelled = true;

// // //           const payments = await BookingPayment.findAll({
// // //             where: { bookingId: booking.id, tenantId: creator.tenantId },
// // //             transaction,
// // //           });
// // //           moneyReversed = payments.reduce(
// // //             (sum, p) => sum + Number(p.amount),
// // //             0,
// // //           );

// // //           // NEW - actually reverse each payment's cash-drawer impact,
// // //           // not just report the number. Deferred to AFTER this
// // //           // transaction commits via Sequelize's own afterCommit hook -
// // //           // the exact same convention cashDrawerHooks.service.ts
// // //           // already uses for every other cash-drawer side effect in
// // //           // this codebase, so a cash-drawer reversal can never "stick"
// // //           // against a party-void that itself got rolled back, and
// // //           // this transaction never risks a nested-transaction deadlock
// // //           // against cashDrawerService's own internal locking.
// // //           const paymentIds = payments.map((p) => p.id);
// // //           const voidedBy = creator.userId;
// // //           const partyLabel = party.label;
// // //           transaction.afterCommit(() => {
// // //             for (const paymentId of paymentIds) {
// // //               cashDrawerService
// // //                 .reverseMovementsForSource(
// // //                   "booking_payment",
// // //                   paymentId,
// // //                   voidedBy,
// // //                   `Party "${partyLabel}" voided`,
// // //                 )
// // //                 .catch((err) =>
// // //                   console.error(
// // //                     "[Party] Cash drawer reversal after void failed:",
// // //                     err,
// // //                   ),
// // //                 );
// // //             }
// // //           });
// // //         }
// // //       }
// // //     });

// // //     // NEW - a voided party's cards must stop working. Each card is reset on its
// // //     // own, so one jammed card never blocks the rest; failures are reported.
// // //     const decommission = await this.decommissionAllCards(creator, party.id);

// // //     return {
// // //       id: party.id,
// // //       status: "voided",
// // //       decommission,
// // //       bookingCancelled,
// // //       // >0 only when this party's own auto-created booking is the one
// // //       // that got cancelled AND money was actually taken on it - that
// // //       // amount's cash-drawer entry (and EOD's party-revenue total) is
// // //       // now genuinely reversed, not just flagged. If any of it was
// // //       // physically handed over in cash, that part still needs handing
// // //       // back to the customer - this fixes the BOOKS, not the drawer.
// // //       moneyReversed: Number(moneyReversed.toFixed(2)),
// // //     };
// // //   }

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW - the other half of the booking-completion flow: once an
// // //   // event is actually over, every card issued FOR that party gets
// // //   // reset back to a blank, reusable customer card in one action,
// // //   // instead of a manager hunting down and decommissioning each RFID
// // //   // one by one from the general card list. This is a convenience
// // //   // wrapper, not a new decommission mechanism - each card still goes
// // //   // through decommissionGameCard (card.service.ts) exactly as if
// // //   // done individually, just looped here.
// // //   //
// // //   // Deliberately per-card, NOT one shared transaction: decommission-
// // //   // GameCard already runs its own transaction per call (it has to -
// // //   // it's also reachable standalone, outside any party context), and
// // //   // a physical stack of cards being reset has no reason to succeed
// // //   // or fail as one atomic unit - if 7 of 8 cards reset fine and the
// // //   // 8th is jammed in a reader mid-tap or already reassigned
// // //   // elsewhere, the other 7 should stay reset rather than rolling
// // //   // back just because one was awkward. Results are collected per
// // //   // card so the caller can see exactly which ones failed and why,
// // //   // rather than one all-or-nothing error hiding which card was the
// // //   // problem.
// // //   //
// // //   // Already-decommissioned cards (cardType === "customer") are
// // //   // skipped up front rather than sent into decommissionGameCard,
// // //   // which would otherwise throw on every single one of them - this
// // //   // action is meant to be safely repeatable (e.g. called again after
// // //   // a partial failure) without that noise.
// // //   // ══════════════════════════════════════════════════════════════
// // //   async decommissionAllCards(creator: CreatorContext, partyId: string) {
// // //     const party = await this.findAccessible(creator, partyId);

// // //     const cards = await Card.findAll({
// // //       where: { partyId: party.id, cardType: { [Op.ne]: "customer" } },
// // //     });

// // //     if (cards.length === 0) {
// // //       return {
// // //         id: party.id,
// // //         decommissioned: 0,
// // //         failed: [] as { cardId: string; rfidUid: string; error: string }[],
// // //       };
// // //     }

// // //     const failed: { cardId: string; rfidUid: string; error: string }[] = [];
// // //     let decommissioned = 0;

// // //     for (const card of cards) {
// // //       try {
// // //         await cardService.decommissionGameCard(creator, card.id);
// // //         decommissioned += 1;
// // //       } catch (err: any) {
// // //         failed.push({
// // //           cardId: card.id,
// // //           rfidUid: card.rfidUid,
// // //           error: err?.message ?? "Unknown error",
// // //         });
// // //       }
// // //     }

// // //     return { id: party.id, decommissioned, failed };
// // //   }

// // //   // ---------------------------------------------------------------------
// // //   // NEW - open bill: see / change / settle a party's amount
// // //   // ---------------------------------------------------------------------

// // //   private billingStatusOf(party: Party): "open" | "settled" | "voided" {
// // //     if (party.status === "voided") return "voided";
// // //     return party.settledAt ? "settled" : "open";
// // //   }

// // //   private maxDiscountPctFor(role: string): number {
// // //     if (role === "tenant_super_admin") return 100;
// // //     if (role === "location_admin") return MANAGER_MAX_DISCOUNT_PCT;
// // //     return 0;
// // //   }

// // //   // NEW - audit trail for printed bills. Every bill / test print / reprint
// // //   // made from the POS leaves one entry ("Audit log" screen, action "export"),
// // //   // so a test print can never be mistaken for a real bill later. Read-only on
// // //   // the party itself; a failed audit write never blocks the print.
// // //   async logBillPrint(
// // //     creator: CreatorContext,
// // //     partyId: string,
// // //     input: {
// // //       mode?: string;
// // //       maskedCards?: boolean;
// // //       detail?: string;
// // //       combinedWith?: string[];
// // //     },
// // //   ) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     const mode = ["bill", "test", "reprint"].includes(String(input.mode))
// // //       ? String(input.mode)
// // //       : "bill";
// // //     const detail = ["compact", "standard", "full"].includes(
// // //       String(input.detail),
// // //     )
// // //       ? String(input.detail)
// // //       : "standard";
// // //     const actor = await User.findOne({
// // //       where: { id: creator.userId },
// // //       attributes: ["name"],
// // //     });
// // //     const label =
// // //       mode === "test" ? "TEST print" : mode === "reprint" ? "Reprint" : "Print";
// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       locationId: party.locationId,
// // //       actorId: creator.userId,
// // //       actorName: actor?.name ?? null,
// // //       actorRole: creator.role,
// // //       action: "export",
// // //       entityType: "party",
// // //       entityId: party.id,
// // //       summary:
// // //         `${label} of party bill "${party.label}" (${this.billingStatusOf(party)}, ${
// // //           input.maskedCards === false ? "full" : "masked"
// // //         } card numbers)`.slice(0, 300),
// // //       meta: {
// // //         event: "party_bill_printed",
// // //         mode,
// // //         isTest: mode === "test",
// // //         maskedCards: input.maskedCards !== false,
// // //         detail,
// // //         billingStatus: this.billingStatusOf(party),
// // //         finalTotal: Number(party.finalTotal),
// // //         cardCount: party.cardCount,
// // //         combinedWith: Array.isArray(input.combinedWith)
// // //           ? input.combinedWith.filter((x) => typeof x === "string").slice(0, 10)
// // //           : [],
// // //       },
// // //     });
// // //     return { logged: true, mode };
// // //   }

// // //   // Everything the "Settle party" screen needs in one call.
// // //   async getBill(creator: CreatorContext, partyId: string) {
// // //     const party = await this.findAccessible(creator, partyId);

// // //     const payments = party.bookingId
// // //       ? await BookingPayment.findAll({
// // //           where: { tenantId: creator.tenantId, bookingId: party.bookingId },
// // //           include: [
// // //             {
// // //               model: User,
// // //               as: "RecordedByUser",
// // //               attributes: ["name"],
// // //               required: false,
// // //             },
// // //           ],
// // //           order: [["createdAt", "ASC"]],
// // //         })
// // //       : [];
// // //     const amountPaid = r2(payments.reduce((s, p) => s + Number(p.amount), 0));
// // //     const finalTotal = Number(party.finalTotal);
// // //     const listTotal = Number(party.listTotal);
// // //     const discountAmount = Number(party.discountAmount);

// // //     const cards = await Card.findAll({
// // //       where: { tenantId: creator.tenantId, partyId: party.id },
// // //     });
// // //     const used = await this.usedCardIds(
// // //       creator.tenantId,
// // //       cards.map((c) => c.id),
// // //     );
// // //     const billingStatus = this.billingStatusOf(party);
// // //     const balanceDue = Math.max(0, r2(finalTotal - amountPaid));

// // //     // NEW - everything a PRINTED bill needs, on top of the money figures:
// // //     // who the guest is, when the event is, who opened it, and for every
// // //     // card how many plays it made and when (so the bill can list card
// // //     // numbers with their timings). Read-only; nothing here changes the
// // //     // existing fields below.
// // //     const [booking, creatorUser] = await Promise.all([
// // //       party.bookingId
// // //         ? Booking.findOne({
// // //             where: { id: party.bookingId, tenantId: creator.tenantId },
// // //             attributes: [
// // //               "guestName",
// // //               "guestPhone",
// // //               "customerId",
// // //               "eventDate",
// // //               "startTime",
// // //               "durationHours",
// // //             ],
// // //           })
// // //         : null,
// // //       party.createdBy
// // //         ? User.findOne({
// // //             where: { id: party.createdBy },
// // //             attributes: ["name"],
// // //           })
// // //         : null,
// // //     ]);
// // //     let guestName = booking?.guestName ?? null;
// // //     let guestPhone = booking?.guestPhone ?? null;
// // //     if ((!guestName || !guestPhone) && booking?.customerId) {
// // //       const cu = await Customer.findOne({
// // //         where: { id: booking.customerId, tenantId: creator.tenantId },
// // //         attributes: ["name", "phone"],
// // //       });
// // //       guestName = guestName || cu?.name || null;
// // //       guestPhone = guestPhone || cu?.phone || null;
// // //     }
// // //     // Every card this party ever issued - also the ones already decommissioned
// // //     // (those no longer sit on the party, but they belong on its bill).
// // //     const assignsAll = await PartyCardAssignment.findAll({
// // //       where: { tenantId: creator.tenantId, partyId: party.id },
// // //       attributes: ["cardId", "rfidUid", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //     });
// // //     const issuedBy = new Map<string, Date>();
// // //     const rfidOf = new Map<string, string>();
// // //     for (const a of assignsAll) {
// // //       if (!issuedBy.has(a.cardId)) issuedBy.set(a.cardId, a.createdAt);
// // //       rfidOf.set(a.cardId, a.rfidUid);
// // //     }
// // //     for (const c of cards) rfidOf.set(c.id, c.rfidUid);
// // //     const allCardIds = [
// // //       ...new Set([...cards.map((c) => c.id), ...rfidOf.keys()]),
// // //     ];
// // //     // plays made on these cards since THIS party was opened (a party card is
// // //     // reused for later parties, so older plays must not be counted).
// // //     // Grouped per card AND per game so the bill can show both.
// // //     const playRows = allCardIds.length
// // //       ? ((await sequelize.query(
// // //           `SELECT card_id AS cardId, device_id AS deviceId, COUNT(*) AS plays,
// // //                   MIN(created_at) AS firstAt, MAX(created_at) AS lastAt
// // //              FROM wallet_transactions
// // //             WHERE tenant_id = :tenantId AND type = 'deduct'
// // //               AND device_id IS NOT NULL AND card_id IN (:ids)
// // //               AND created_at >= :since
// // //               AND (is_reversed = 0 OR is_reversed IS NULL)
// // //             GROUP BY card_id, device_id`,
// // //           {
// // //             replacements: {
// // //               tenantId: creator.tenantId,
// // //               ids: allCardIds,
// // //               // explicit UTC string - a raw Date in `replacements` is
// // //               // formatted in the server's local zone, DB stores UTC
// // //               since: new Date(party.createdAt)
// // //                 .toISOString()
// // //                 .slice(0, 19)
// // //                 .replace("T", " "),
// // //             },
// // //             type: "SELECT" as any,
// // //           },
// // //         )) as any[])
// // //       : [];
// // //     const asTime = (v: any) => new Date(v).getTime();
// // //     // per card
// // //     const cardAgg = new Map<
// // //       string,
// // //       { plays: number; firstAt: any; lastAt: any; games: Map<string, number> }
// // //     >();
// // //     // per game
// // //     const gameAgg = new Map<string, { plays: number; cards: Set<string> }>();
// // //     for (const r of playRows) {
// // //       const cid = String(r.cardId);
// // //       const did = String(r.deviceId);
// // //       const n = Number(r.plays);
// // //       const c = cardAgg.get(cid) ?? {
// // //         plays: 0,
// // //         firstAt: r.firstAt,
// // //         lastAt: r.lastAt,
// // //         games: new Map<string, number>(),
// // //       };
// // //       c.plays += n;
// // //       if (asTime(r.firstAt) < asTime(c.firstAt)) c.firstAt = r.firstAt;
// // //       if (asTime(r.lastAt) > asTime(c.lastAt)) c.lastAt = r.lastAt;
// // //       c.games.set(did, (c.games.get(did) ?? 0) + n);
// // //       cardAgg.set(cid, c);
// // //       const g = gameAgg.get(did) ?? { plays: 0, cards: new Set<string>() };
// // //       g.plays += n;
// // //       g.cards.add(cid);
// // //       gameAgg.set(did, g);
// // //     }
// // //     const onParty = new Set(cards.map((c) => c.id));

// // //     // Games of this party: what the party was set up with (unlimited, or N
// // //     // plays per card) plus any game a card actually played.
// // //     const partyGames: { deviceId: string; maxPlays: number | null }[] = (
// // //       ((party.gameEntitlements as any[]) ?? []) as any[]
// // //     )
// // //       .filter((g) => g && g.deviceId)
// // //       .map((g) => ({
// // //         deviceId: String(g.deviceId),
// // //         maxPlays: g.maxPlays != null ? Number(g.maxPlays) : null,
// // //       }));
// // //     const gameIds = [
// // //       ...new Set([...partyGames.map((g) => g.deviceId), ...gameAgg.keys()]),
// // //     ];
// // //     const deviceRows = gameIds.length
// // //       ? await Device.findAll({
// // //           where: { id: gameIds, tenantId: creator.tenantId },
// // //           attributes: ["id", "name"],
// // //         })
// // //       : [];
// // //     const deviceName = new Map<string, string>(
// // //       deviceRows.map((d) => [d.id, d.name]),
// // //     );
// // //     const games = gameIds
// // //       .map((id) => {
// // //         const cfg = partyGames.find((g) => g.deviceId === id);
// // //         const agg = gameAgg.get(id);
// // //         return {
// // //           deviceId: id,
// // //           name: deviceName.get(id) ?? "Game",
// // //           // included in the package? (false = played but not in the preset)
// // //           included: !!cfg,
// // //           unlimited: cfg ? cfg.maxPlays == null : false,
// // //           maxPlays: cfg ? cfg.maxPlays : null, // per card; null = unlimited
// // //           plays: agg?.plays ?? 0,
// // //           cardsPlayed: agg ? agg.cards.size : 0,
// // //         };
// // //       })
// // //       .sort((a, b) => a.name.localeCompare(b.name));

// // //     const billCards = allCardIds
// // //       .map((id) => {
// // //         const pl = cardAgg.get(id);
// // //         return {
// // //           id,
// // //           rfidUid: rfidOf.get(id) ?? "",
// // //           issuedAt: issuedBy.get(id) ?? null,
// // //           plays: pl ? pl.plays : 0,
// // //           firstPlayAt: pl ? pl.firstAt : null,
// // //           lastPlayAt: pl ? pl.lastAt : null,
// // //           stillOnParty: onParty.has(id),
// // //           // plays of this card per game (only games it actually played)
// // //           gamePlays: pl
// // //             ? [...pl.games.entries()].map(([deviceId, n]) => ({
// // //                 deviceId,
// // //                 name: deviceName.get(deviceId) ?? "Game",
// // //                 plays: n,
// // //               }))
// // //             : [],
// // //         };
// // //       })
// // //       .sort((a, b) => String(a.rfidUid).localeCompare(String(b.rfidUid)));
// // //     let allPlays = 0;
// // //     let firstMs = Infinity;
// // //     let lastMs = -Infinity;
// // //     for (const c of cardAgg.values()) {
// // //       allPlays += c.plays;
// // //       firstMs = Math.min(firstMs, asTime(c.firstAt));
// // //       lastMs = Math.max(lastMs, asTime(c.lastAt));
// // //     }
// // //     const firstPlayAt = cardAgg.size ? new Date(firstMs) : null;
// // //     const lastPlayAt = cardAgg.size ? new Date(lastMs) : null;

// // //     return {
// // //       id: party.id,
// // //       label: party.label,
// // //       // NEW - for the printed bill
// // //       locationId: party.locationId,
// // //       category: party.category,
// // //       createdAt: party.createdAt,
// // //       createdByName: creatorUser?.name ?? null,
// // //       guestName,
// // //       guestPhone,
// // //       eventDate: booking?.eventDate ?? null,
// // //       startTime: booking?.startTime ?? null,
// // //       durationHours: booking ? Number(booking.durationHours) : null,
// // //       totalPlays: allPlays,
// // //       firstPlayAt,
// // //       lastPlayAt,
// // //       bookingId: party.bookingId,
// // //       billingStatus,
// // //       settledAt: party.settledAt ?? null,
// // //       cardCount: party.cardCount,
// // //       unitPrice: Number(party.unitPrice),
// // //       listTotal,
// // //       discountAmount,
// // //       discountPct: listTotal > 0 ? r2((discountAmount / listTotal) * 100) : 0,
// // //       discountReason: party.discountReason,
// // //       finalTotal,
// // //       amountPaid,
// // //       balanceDue,
// // //       canEdit: billingStatus === "open",
// // //       canSettle:
// // //         billingStatus === "open" &&
// // //         (!party.bookingId || amountPaid + 0.005 >= finalTotal),
// // //       maxDiscountPct: this.maxDiscountPctFor(creator.role),
// // //       payments: payments.map((p: any) => ({
// // //         id: p.id,
// // //         amount: Number(p.amount),
// // //         tender: p.tender,
// // //         notes: p.notes,
// // //         createdAt: p.createdAt,
// // //         recordedByName: p.RecordedByUser?.name ?? null,
// // //       })),
// // //       cards: cards.map((c) => ({
// // //         id: c.id,
// // //         rfidUid: c.rfidUid,
// // //         status: c.status,
// // //         used: used.has(c.id),
// // //       })),
// // //       // NEW - every card of this party (incl. decommissioned ones) with its
// // //       // plays and first/last tap - the card list of the printed bill
// // //       billCards,
// // //       games,
// // //     };
// // //   }

// // //   // Change the rate and/or discount of an OPEN party (this is what you do at
// // //   // the end of the party, once the discount is finally agreed).
// // //   async setPricing(
// // //     creator: CreatorContext,
// // //     partyId: string,
// // //     data: SetPartyPricingDTO,
// // //   ) {
// // //     // NEW - changing the rate is a price decision (a lower rate = a hidden
// // //     // discount), so it is manager / super admin only, not just the route.
// // //     if (creator.role === "cashier") {
// // //       throw new ForbiddenError(
// // //         "Only a manager or the super admin can change the rate or discount",
// // //       );
// // //     }
// // //     const party = await this.findAccessible(creator, partyId);
// // //     this.assertOpen(party);

// // //     const oldList = Number(party.listTotal);
// // //     const oldDiscount = Number(party.discountAmount);
// // //     const oldFinal = Number(party.finalTotal);
// // //     const oldUnit = Number(party.unitPrice);

// // //     const unitPrice = data.unitPrice != null ? data.unitPrice : oldUnit;
// // //     const listTotal =
// // //       data.unitPrice != null ? r2(unitPrice * party.cardCount) : oldList;

// // //     let discountAmount: number;
// // //     if (data.discountAmount != null) {
// // //       discountAmount = r2(data.discountAmount);
// // //     } else if (data.discountPercent != null) {
// // //       discountAmount = r2((listTotal * data.discountPercent) / 100);
// // //     } else {
// // //       // only the rate changed - keep the same discount PERCENT
// // //       const oldPct = oldList > 0 ? oldDiscount / oldList : 0;
// // //       discountAmount = r2(listTotal * oldPct);
// // //     }
// // //     if (discountAmount > listTotal + 0.004) {
// // //       throw new BadRequestError(
// // //         `The discount (₹${discountAmount}) can't be more than the list price (₹${listTotal})`,
// // //       );
// // //     }
// // //     const reason =
// // //       discountAmount > 0.004
// // //         ? (data.discountReason ?? party.discountReason ?? null)
// // //         : null;
// // //     if (discountAmount > 0.004 && !reason) {
// // //       throw new BadRequestError(
// // //         `A reason is required to discount ₹${discountAmount} off ₹${listTotal}`,
// // //       );
// // //     }
// // //     this.assertDiscountAllowed(creator, discountAmount, listTotal);

// // //     const finalTotal = r2(listTotal - discountAmount);
// // //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // //     if (finalTotal + 0.005 < paid) {
// // //       throw new BadRequestError(
// // //         `₹${paid} has already been collected, so the party total can't go below that (this would be ₹${finalTotal}). There are no refunds.`,
// // //       );
// // //     }

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       await party.update(
// // //         {
// // //           unitPrice: unitPrice.toFixed(2),
// // //           listTotal: listTotal.toFixed(2),
// // //           discountAmount: discountAmount.toFixed(2),
// // //           discountReason: reason,
// // //           finalTotal: finalTotal.toFixed(2),
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       await this.syncBookingPrice(party, finalTotal, transaction);
// // //     });

// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       locationId: party.locationId,
// // //       actorId: creator.userId,
// // //       actorRole: creator.role,
// // //       action: "update",
// // //       entityType: "party",
// // //       entityId: party.id,
// // //       summary:
// // //         `Party "${party.label}" bill changed: ₹${oldFinal} → ₹${finalTotal} (discount ₹${discountAmount})`.slice(
// // //           0,
// // //           300,
// // //         ),
// // //       meta: {
// // //         event: "party_pricing_changed",
// // //         before: {
// // //           unitPrice: oldUnit,
// // //           listTotal: oldList,
// // //           discountAmount: oldDiscount,
// // //           finalTotal: oldFinal,
// // //         },
// // //         after: { unitPrice, listTotal, discountAmount, finalTotal },
// // //         reason,
// // //       },
// // //     });

// // //     return this.getBill(creator, partyId);
// // //   }

// // //   // Take UNUSED cards off an open party. They go back to being plain cards and
// // //   // the bill drops by the same number of cards (same discount percent).
// // //   async removeCards(
// // //     creator: CreatorContext,
// // //     partyId: string,
// // //     data: RemovePartyCardsDTO,
// // //   ) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     this.assertOpen(party);

// // //     const ids = Array.from(new Set(data.cardIds));
// // //     const cards = await Card.findAll({
// // //       where: {
// // //         id: { [Op.in]: ids },
// // //         tenantId: creator.tenantId,
// // //         partyId: party.id,
// // //       },
// // //     });
// // //     if (cards.length !== ids.length) {
// // //       throw new BadRequestError(
// // //         "Some of the selected cards don't belong to this party (or were already taken off)",
// // //       );
// // //     }
// // //     const used = await this.usedCardIds(
// // //       creator.tenantId,
// // //       cards.map((c) => c.id),
// // //     );
// // //     if (used.size > 0) {
// // //       const names = cards
// // //         .filter((c) => used.has(c.id))
// // //         .map((c) => c.rfidUid)
// // //         .join(", ");
// // //       throw new BadRequestError(
// // //         `These cards were already used, so they can't be removed: ${names}. After the party is over, decommission them instead.`,
// // //       );
// // //     }
// // //     const n = cards.length;
// // //     if (party.cardCount - n < 1) {
// // //       throw new BadRequestError(
// // //         "A party must keep at least one card. To cancel the whole party use Void.",
// // //       );
// // //     }

// // //     const oldList = Number(party.listTotal);
// // //     const oldDiscount = Number(party.discountAmount);
// // //     const oldFinal = Number(party.finalTotal);
// // //     const unit = Number(party.unitPrice);
// // //     const newList = Math.max(0, r2(oldList - n * unit));
// // //     const pct = oldList > 0 ? oldDiscount / oldList : 0;
// // //     const newDiscount = r2(newList * pct);
// // //     const newFinal = r2(newList - newDiscount);
// // //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // //     if (newFinal + 0.005 < paid) {
// // //       throw new BadRequestError(
// // //         `₹${paid} has already been collected, so removing these cards would take the bill to ₹${newFinal} - below what was paid. There are no refunds, so keep the cards or adjust the discount first.`,
// // //       );
// // //     }

// // //     await sequelize.transaction(async (transaction: Transaction) => {
// // //       for (const card of cards) {
// // //         await cardGameEntitlementRepository.deactivateAllForCard(
// // //           creator.tenantId,
// // //           card.id,
// // //           transaction,
// // //         );
// // //         await cardRepository.updateForTenant(
// // //           creator.tenantId,
// // //           card.id,
// // //           {
// // //             cardType: "customer",
// // //             status: "unassigned",
// // //             partyLabel: null,
// // //             expiresAt: null,
// // //             customerPackageId: null,
// // //             partyId: null,
// // //             assignedAt: null,
// // //           } as any,
// // //           { transaction },
// // //         );
// // //       }
// // //       await PartyCardAssignment.update(
// // //         {
// // //           isVoided: true,
// // //           voidedAt: new Date(),
// // //           voidedBy: creator.userId,
// // //           voidReason: "Removed from party before use",
// // //         } as any,
// // //         {
// // //           where: {
// // //             partyId: party.id,
// // //             cardId: { [Op.in]: cards.map((c) => c.id) },
// // //             isVoided: false,
// // //           },
// // //           transaction,
// // //         },
// // //       );
// // //       await party.update(
// // //         {
// // //           cardCount: party.cardCount - n,
// // //           listTotal: newList.toFixed(2),
// // //           discountAmount: newDiscount.toFixed(2),
// // //           discountReason: newDiscount > 0.004 ? party.discountReason : null,
// // //           finalTotal: newFinal.toFixed(2),
// // //         } as any,
// // //         { transaction },
// // //       );
// // //       await this.syncBookingPrice(party, newFinal, transaction);
// // //     });

// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       locationId: party.locationId,
// // //       actorId: creator.userId,
// // //       actorRole: creator.role,
// // //       action: "update",
// // //       entityType: "party",
// // //       entityId: party.id,
// // //       summary:
// // //         `Party "${party.label}": ${n} unused card(s) removed, bill ₹${oldFinal} → ₹${newFinal}`.slice(
// // //           0,
// // //           300,
// // //         ),
// // //       meta: {
// // //         event: "party_cards_removed",
// // //         cardIds: cards.map((c) => c.id),
// // //         rfidUids: cards.map((c) => c.rfidUid),
// // //         before: {
// // //           cardCount: party.cardCount + n,
// // //           listTotal: oldList,
// // //           finalTotal: oldFinal,
// // //         },
// // //         after: {
// // //           cardCount: party.cardCount,
// // //           listTotal: newList,
// // //           finalTotal: newFinal,
// // //         },
// // //       },
// // //     });

// // //     return this.getBill(creator, partyId);
// // //   }

// // //   // Lock the bill. Only possible once everything has been paid.
// // //   async settleParty(creator: CreatorContext, partyId: string) {
// // //     const party = await this.findAccessible(creator, partyId);
// // //     this.assertOpen(party);

// // //     // NEW - a cashier can't close a free (Rs 0) bill; a manager must set the
// // //     // rate or knowingly mark it complimentary.
// // //     if (creator.role === "cashier" && Number(party.finalTotal) <= 0) {
// // //       throw new ForbiddenError(
// // //         "This bill is Rs 0 - ask a manager to set the rate (or approve it as complimentary) before settling",
// // //       );
// // //     }

// // //     if (party.bookingId) {
// // //       const booking = await Booking.findOne({
// // //         where: { id: party.bookingId, tenantId: creator.tenantId },
// // //         attributes: ["id", "status"],
// // //       });
// // //       if (booking?.status === "cancelled") {
// // //         throw new BadRequestError(
// // //           "This party's booking is cancelled, so it can't be settled",
// // //         );
// // //       }
// // //       const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// // //       const finalTotal = Number(party.finalTotal);
// // //       if (paid + 0.005 < finalTotal) {
// // //         throw new BadRequestError(
// // //           `₹${r2(finalTotal - paid)} is still due (bill ₹${finalTotal}, paid ₹${paid}). Collect it first, then settle.`,
// // //         );
// // //       }
// // //     }

// // //     await party.update({
// // //       settledAt: new Date(),
// // //       settledBy: creator.userId,
// // //     } as any);

// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       locationId: party.locationId,
// // //       actorId: creator.userId,
// // //       actorRole: creator.role,
// // //       action: "update",
// // //       entityType: "party",
// // //       entityId: party.id,
// // //       summary: `Party "${party.label}" settled at ₹${party.finalTotal}`.slice(
// // //         0,
// // //         300,
// // //       ),
// // //       meta: {
// // //         event: "party_settled",
// // //         finalTotal: Number(party.finalTotal),
// // //         cardCount: party.cardCount,
// // //       },
// // //     });

// // //     // NEW - the event is over and paid for: switch every party card off.
// // //     const decommission = await this.decommissionAllCards(creator, partyId);

// // //     const bill: any = await this.getBill(creator, partyId);
// // //     bill.decommission = decommission;
// // //     return bill;
// // //   }

// // //   private async findAccessible(creator: CreatorContext, partyId: string) {
// // //     const party = await Party.findOne({
// // //       where: { id: partyId, tenantId: creator.tenantId },
// // //     });
// // //     if (!party) {
// // //       throw new NotFoundError("Party not found");
// // //     }
// // //     this.assertLocationAllowed(creator, party.locationId);
// // //     return party;
// // //   }

// // //   private toDetail(
// // //     party: Party,
// // //     cards: Card[],
// // //     bookingStatus: string | null = null,
// // //   ) {
// // //     return {
// // //       id: party.id,
// // //       locationId: party.locationId,
// // //       bookingId: party.bookingId,
// // //       // NEW - lets the frontend tell "this event is actually over"
// // //       // (the booking is completed/cancelled) apart from "this party
// // //       // record was voided" - different concepts, see getParty's
// // //       // comment. null when there's no linked booking at all.
// // //       bookingStatus,
// // //       packageId: party.packageId,
// // //       customerPackageId: party.customerPackageId,
// // //       label: party.label,
// // //       category: party.category,
// // //       cardCount: party.cardCount,
// // //       unitPrice: party.unitPrice,
// // //       listTotal: party.listTotal,
// // //       discountAmount: party.discountAmount,
// // //       discountPct:
// // //         Number(party.listTotal) > 0
// // //           ? Number(
// // //               (
// // //                 (Number(party.discountAmount) / Number(party.listTotal)) *
// // //                 100
// // //               ).toFixed(2),
// // //             )
// // //           : 0,
// // //       discountReason: party.discountReason,
// // //       finalTotal: party.finalTotal,
// // //       softPlayMinutes: party.softPlayMinutes,
// // //       gameEntitlements: party.gameEntitlements,
// // //       status: party.status,
// // //       // NEW - open / settled / voided
// // //       billingStatus: this.billingStatusOf(party),
// // //       settledAt: party.settledAt ?? null,
// // //       createdAt: party.createdAt,
// // //       // NEW - same flag as listParties' row mapping (see that
// // //       // comment): true only while at least one of these cards is
// // //       // still a live Game Card, not yet reset back to "customer" by
// // //       // decommissionAllCards. Derived here from the actual cards just
// // //       // fetched, rather than a second query, since every caller of
// // //       // toDetail already has them in hand.
// // //       hasCardsToDecommission: cards.some((c) => c.cardType !== "customer"),
// // //       cards: cards.map((c) => ({
// // //         id: c.id,
// // //         rfidUid: c.rfidUid,
// // //         status: c.status,
// // //         expiresAt: c.expiresAt,
// // //       })),
// // //     };
// // //   }
// // // }

// // // export default new PartyService();

// // // src/services/party.service.ts
// // import { Op, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Party from "../db/models/party";
// // import Card from "../db/models/card";
// // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // import Booking from "../db/models/booking";
// // import BookingPayment from "../db/models/bookingPayment";
// // import cashDrawerService from "./cashDrawer.service";
// // import Package from "../db/models/package";
// // import Location from "../db/models/location";
// // import User from "../db/models/user";
// // import Customer from "../db/models/customer";
// // import Device from "../db/models/device";
// // import cardService from "./card.service";
// // import cardRepository from "../repositories/card.repository";
// // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // import auditLogService from "./auditLog.service";
// // import {
// //   CreatePartyDTO,
// //   ListPartiesDTO,
// //   AddCardsToPartyDTO,
// //   SetPartyPricingDTO,
// //   RemovePartyCardsDTO,
// // } from "../dto/party.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import { refundAllNetInTx, netPaidOnBooking } from "./bookingRefund.service";
// // import { istDayBounds } from "../utils/date.util";
// // import { assertDevicesUsable } from "../utils/deviceAccess.util";
// // import { isBranchScopedAdmin } from "../constants/roles.registry";

// // // MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// // // writes into a walk-in booking's `notes` field when it auto-creates
// // // one behind the scenes. This is the ONLY way voidParty (below) can
// // // tell "a booking that only ever existed FOR this party, safe to
// // // cancel outright" apart from "a real booking a customer actually
// // // made, never touch it" - there is no boolean flag on Booking for
// // // this (adding one is a schema migration; this marker needed none).
// // const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

// // // NEW - a store manager can discount a party by at most this much on their
// // // own. Anything bigger needs the super admin. Cashiers can't discount at all.
// // const MANAGER_MAX_DISCOUNT_PCT = 10;
// // const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class PartyService {
// //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage parties at your own branch",
// //       );
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // The core of Phase C: creates ONE party record and issues EVERY
// //   // one of its cards in a single call, all inside one transaction -
// //   // if any card fails (a duplicate RFID, say), the whole party is
// //   // rolled back, never left half-issued.
// //   //
// //   // List price vs. final price, explicitly: cards.length x unitPrice
// //   // is the LIST total - what the package/rate actually says N cards
// //   // should cost. finalTotal is what the manager actually agreed with
// //   // the customer. The difference becomes discountAmount, and is only
// //   // ever allowed WITH a reason attached - that reason, and the
// //   // discount's size, are exactly what shows a super admin in the EOD
// //   // report later (Phase D) when a manager gave money off.
// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - who may give how much discount (see MANAGER_MAX_DISCOUNT_PCT).
// //   private assertDiscountAllowed(
// //     creator: CreatorContext,
// //     discountAmount: number,
// //     listTotal: number,
// //   ) {
// //     if (discountAmount <= 0.004) return;
// //     if (creator.role === "tenant_super_admin") return;
// //     if (isBranchScopedAdmin(creator.role)) {
// //       const pct = listTotal > 0 ? (discountAmount / listTotal) * 100 : 100;
// //       if (pct > MANAGER_MAX_DISCOUNT_PCT + 0.0001) {
// //         throw new ForbiddenError(
// //           `A manager can give at most ${MANAGER_MAX_DISCOUNT_PCT}% discount (this one is ${pct.toFixed(1)}%). Ask the super admin for a bigger discount.`,
// //         );
// //       }
// //       return;
// //     }
// //     throw new ForbiddenError(
// //       `Only a manager (up to ${MANAGER_MAX_DISCOUNT_PCT}%) or the super admin can give a discount`,
// //     );
// //   }

// //   // NEW - total money received on a party's booking so far.
// //   private async paidOnBooking(
// //     tenantId: string,
// //     bookingId: string | null,
// //     transaction?: Transaction,
// //   ): Promise<number> {
// //     if (!bookingId) return 0;
// //     const rows = await BookingPayment.findAll({
// //       where: { tenantId, bookingId },
// //       attributes: ["amount"],
// //       transaction,
// //     });
// //     return r2(rows.reduce((sum, r) => sum + Number(r.amount), 0));
// //   }

// //   // NEW - the bill can only be changed while the party is open.
// //   private assertOpen(party: Party) {
// //     if (party.status === "voided") {
// //       throw new BadRequestError("This party is voided");
// //     }
// //     if (party.settledAt) {
// //       throw new BadRequestError(
// //         "This party is already settled - the bill is locked and nothing can be added, removed or discounted any more",
// //       );
// //     }
// //   }

// //   // NEW - a card counts as "used" once any of its games was played or a
// //   // soft-play session was started on it. Used cards are never taken off.
// //   private async usedCardIds(
// //     tenantId: string,
// //     cardIds: string[],
// //   ): Promise<Set<string>> {
// //     const used = new Set<string>();
// //     if (!cardIds.length) return used;
// //     const ent = (await sequelize.query(
// //       `SELECT DISTINCT card_id AS id FROM card_game_entitlements
// //         WHERE tenant_id = :tenantId AND card_id IN (:ids) AND plays_used > 0`,
// //       { replacements: { tenantId, ids: cardIds }, type: "SELECT" as any },
// //     )) as any[];
// //     for (const r of ent) used.add(String(r.id));
// //     try {
// //       const sp = (await sequelize.query(
// //         `SELECT DISTINCT card_id AS id FROM soft_play_sessions WHERE card_id IN (:ids)`,
// //         { replacements: { ids: cardIds }, type: "SELECT" as any },
// //       )) as any[];
// //       for (const r of sp) used.add(String(r.id));
// //     } catch {
// //       // soft play isn't installed on every deployment - then nothing is used
// //     }
// //     return used;
// //   }

// //   // NEW - keep the booking's price equal to the party's final total (the same
// //   // rule createParty already follows).
// //   private async syncBookingPrice(
// //     party: Party,
// //     finalTotal: number,
// //     transaction: Transaction,
// //   ) {
// //     if (!party.bookingId) return;
// //     await Booking.update({ price: finalTotal.toFixed(2) } as any, {
// //       where: { id: party.bookingId, tenantId: party.tenantId },
// //       transaction,
// //     });
// //   }

// //   async createParty(creator: CreatorContext, data: CreatePartyDTO) {
// //     this.assertLocationAllowed(creator, data.locationId);

// //     let pkg: Package | null = null;
// //     if (data.packageId) {
// //       pkg = await Package.findOne({
// //         where: { id: data.packageId, tenantId: creator.tenantId },
// //       });
// //       if (!pkg) {
// //         throw new BadRequestError(`Package ${data.packageId} not found`);
// //       }
// //     }

// //     let booking: Booking | null = null;
// //     if (data.bookingId) {
// //       booking = await Booking.findOne({
// //         where: { id: data.bookingId, tenantId: creator.tenantId },
// //       });
// //       if (!booking) {
// //         throw new BadRequestError(`Booking ${data.bookingId} not found`);
// //       }
// //       if (booking.locationId !== data.locationId) {
// //         throw new BadRequestError(
// //           "This booking belongs to a different branch than this party",
// //         );
// //       }
// //       if (booking.status === "cancelled") {
// //         throw new BadRequestError(
// //           "Can't create a party against a cancelled booking",
// //         );
// //       }
// //     }

// //     // NEW - games: use what was sent, else the package's preset games.
// //     const devices =
// //       data.devices && data.devices.length > 0
// //         ? data.devices
// //         : ((pkg?.defaultDevices as any[] | null) ?? []).map((d: any) => ({
// //             deviceId: d.deviceId,
// //             ...(d.maxPlays != null ? { maxPlays: d.maxPlays } : {}),
// //           }));
// //     if (devices.length === 0) {
// //       throw new BadRequestError(
// //         "At least one allowed game is required for a party card (pick games, or choose a package that has games set)",
// //       );
// //     }
// //     // NEW - games may come from any branch the caller is allowed to use
// //     // (super admin: all branches of the tenant).
// //     // Games of a package the caller may use are pre-approved by the super
// //     // admin (this is how a 2-branch package works for a branch manager).
// //     const pkgPreset: string[] =
// //       pkg &&
// //       (creator.role === "tenant_super_admin" ||
// //         creator.locationIds.includes(pkg.locationId))
// //         ? ((pkg.defaultDevices as any[] | null) ?? []).map(
// //             (d: any) => d.deviceId,
// //           )
// //         : [];
// //     await assertDevicesUsable(
// //       creator,
// //       devices.map((d: any) => d.deviceId),
// //       pkgPreset,
// //     );

// //     const cardCount = data.cards.length;
// //     // FIXED - a packageId used to only supply the DEFAULT rate; a
// //     // caller-supplied unitPrice silently overrode it with no check
// //     // that it matched, so a package's real price could be undercut
// //     // (e.g. sent as ₹1 instead of the package's real ₹500) with zero
// //     // discountReason, zero audit trail, and no flag in EOD's
// //     // Discount Breakdown - the exact discount-accounting path this
// //     // schema otherwise enforces everywhere else. Once a package is
// //     // given, its basePrice is now the ONLY source for unitPrice; the
// //     // only way to charge less is finalTotal + a reason, same as
// //     // every other discount in this codebase.
// //     // CHANGED - no rate at all is allowed now (0 = "to be settled later").
// //     const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice ?? 0);
// //     const listTotal = Number((unitPrice * cardCount).toFixed(2));
// //     const finalTotal = data.finalTotal ?? listTotal;

// //     if (finalTotal > listTotal) {
// //       throw new BadRequestError(
// //         `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
// //       );
// //     }
// //     const discountAmount = Number((listTotal - finalTotal).toFixed(2));
// //     if (discountAmount > 0 && !data.discountReason) {
// //       throw new BadRequestError(
// //         `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
// //       );
// //     }
// //     // NEW - manager max 10%, cashier none, super admin any.
// //     this.assertDiscountAllowed(creator, discountAmount, listTotal);
// //     // NEW - the agreed total can't be below what's already been collected on
// //     // this booking (there are no refunds).
// //     if (booking) {
// //       const alreadyPaid = await this.paidOnBooking(
// //         creator.tenantId,
// //         booking.id,
// //       );
// //       if (finalTotal + 0.005 < alreadyPaid) {
// //         throw new BadRequestError(
// //           `₹${alreadyPaid} advance is already collected, but ${cardCount} card(s) come to only ₹${finalTotal}. The party total can't be below the advance - add more cards, ask a manager to raise the rate, or cancel the booking and refund the advance.`,
// //         );
// //       }
// //     }

// //     // Duplicate RFIDs within the same request would otherwise let one
// //     // physical tag silently claim two of the party's "N cards" -
// //     // caught here, before any card is touched, rather than as a
// //     // confusing partial failure mid-transaction.
// //     const rfids = data.cards.map((c) => c.rfidUid);
// //     if (new Set(rfids).size !== rfids.length) {
// //       throw new BadRequestError(
// //         "The same RFID was listed more than once for this party",
// //       );
// //     }

// //     const result = await sequelize.transaction(
// //       async (transaction: Transaction) => {
// //         const party = await Party.create(
// //           {
// //             tenantId: creator.tenantId,
// //             locationId: data.locationId,
// //             bookingId: data.bookingId ?? null,
// //             packageId: data.packageId ?? null,
// //             customerPackageId: data.customerPackageId ?? null,
// //             label: data.label.trim(),
// //             category: data.category,
// //             cardCount,
// //             unitPrice: unitPrice.toFixed(2),
// //             listTotal: listTotal.toFixed(2),
// //             discountAmount: discountAmount.toFixed(2),
// //             discountReason: data.discountReason ?? null,
// //             finalTotal: finalTotal.toFixed(2),
// //             softPlayMinutes: data.softPlayMinutes ?? null,
// //             gameEntitlements: devices,
// //             createdBy: creator.userId,
// //           } as any,
// //           { transaction },
// //         );

// //         const cards: Card[] = [];
// //         for (const c of data.cards) {
// //           const card = await cardService.issueGameCardWithinTransaction(
// //             creator,
// //             {
// //               cardType: "party",
// //               locationId: data.locationId,
// //               rfidUid: c.rfidUid,
// //               devices,
// //               validForMinutes: data.durationMinutes,
// //               partyLabel: data.label.trim(),
// //               customerPackageId: data.customerPackageId,
// //               partyId: party.id,
// //             } as any,
// //             transaction,
// //           );
// //           cards.push(card);
// //         }

// //         // The party's final price is the authoritative, final charge -
// //         // sync it onto the booking so balanceDue (computed as
// //         // booking.price - amountPaid, in booking.service.ts) is
// //         // correct the moment the party is created, without needing a
// //         // separate "edit booking price" step.
// //         if (booking) {
// //           await booking.update({ price: finalTotal.toFixed(2) } as any, {
// //             transaction,
// //           });
// //         }

// //         return { party, cards };
// //       },
// //     );

// //     return this.toDetail(result.party, result.cards);
// //   }

// //   async getParty(creator: CreatorContext, partyId: string) {
// //     const party = await this.findAccessible(creator, partyId);
// //     const cards = await Card.findAll({ where: { partyId: party.id } });
// //     // NEW - the linked booking's status, so the frontend can tell "this
// //     // event is over" (booking completed/cancelled) apart from "this
// //     // party record was a mistake" (party.status === voided) - two
// //     // genuinely different things that used to look identical to the
// //     // UI (addCardsToPartyModal had no way to know the event was
// //     // already over, so it would happily let staff add cards to a
// //     // finished party and only find out from a cryptic 400 on submit).
// //     const booking = party.bookingId
// //       ? await Booking.findOne({
// //           where: { id: party.bookingId, tenantId: creator.tenantId },
// //           attributes: ["id", "status"],
// //         })
// //       : null;
// //     return this.toDetail(party, cards, booking?.status ?? null);
// //   }

// //   async listParties(creator: CreatorContext, filters: ListPartiesDTO) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role === "tenant_super_admin") {
// //       if (filters.locationId) where.locationId = filters.locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (filters.bookingId) where.bookingId = filters.bookingId;
// //     // FIXED - was new Date(`${dateStr}T00:00:00`) with no UTC offset,
// //     // which this codebase's date.util.ts header comment exists
// //     // specifically to warn against: parsed in the SERVER's timezone
// //     // (UTC on Railway), not IST, silently shifting the whole day's
// //     // filter by 5h30m. A party created just after midnight IST could
// //     // be missed when filtering for "today," or wrongly included when
// //     // filtering for "yesterday." Every other report in this codebase
// //     // already uses istDayBounds - this was the one file that didn't.
// //     if (filters.startDate || filters.endDate) {
// //       const { start, end } = istDayBounds(
// //         filters.startDate ?? filters.endDate!,
// //         filters.endDate ?? filters.startDate,
// //       );
// //       where.createdAt = {};
// //       if (filters.startDate) where.createdAt[Op.gte] = start;
// //       if (filters.endDate) where.createdAt[Op.lte] = end;
// //     }

// //     // FIXED - the real cause of GET /parties 500ing every time
// //     // ("You have an error in your SQL syntax ... near ''20''" - a
// //     // LIMIT clause with a quoted string instead of a number). This
// //     // route has no validateRequestQuery/Zod coercion on it (unlike
// //     // POST /parties), so req.query.page/pageSize always arrive as
// //     // STRINGS straight off the URL ("20", not 20). "20" > 0 is still
// //     // true in JS, so the old `filters.pageSize && filters.pageSize >
// //     // 0 ? filters.pageSize : 25` kept the STRING "20" instead of
// //     // falling through to the numeric default - and Sequelize/mysql2
// //     // renders a string `limit` as a quoted literal, which MySQL
// //     // rejects outright. Number(...) here forces a real number before
// //     // it ever reaches Sequelize.
// //     const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
// //     const pageSize =
// //       Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 25;

// //     const { rows, count } = await Party.findAndCountAll({
// //       where,
// //       include: [
// //         { model: Location, attributes: ["id", "name"] },
// //         { model: User, as: "creator", attributes: ["id", "name"] },
// //         // NEW - status only, just enough for the list view to grey out
// //         // "Add Cards" once the event is actually over (booking
// //         // completed/cancelled) without a separate request per row.
// //         { model: Booking, attributes: ["id", "status"], required: false },
// //       ],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     // NEW - one grouped count query for this whole page of parties,
// //     // rather than a per-row lookup, to answer "is there anything LEFT
// //     // to decommission here" without fetching every card's full row.
// //     // A card still counts as "not yet decommissioned" as long as its
// //     // cardType hasn't been reset back to "customer" -
// //     // decommissionGameCard (card.service.ts) is what flips that, and
// //     // decommissionAllCards (below) is what loops it per card - once
// //     // every one of a party's cards has gone through that, this count
// //     // drops to zero and the frontend can stop offering the button
// //     // (same party staff don't need to repeat, and no misleading
// //     // "0 decommissioned" toast if they tried anyway).
// //     const partyIds = rows.map((p: any) => p.id);
// //     const undecommissionedCounts =
// //       partyIds.length > 0
// //         ? await Card.findAll({
// //             where: {
// //               partyId: { [Op.in]: partyIds },
// //               cardType: { [Op.ne]: "customer" },
// //             },
// //             attributes: [
// //               "partyId",
// //               [sequelize.fn("COUNT", sequelize.col("id")), "count"],
// //             ],
// //             group: ["partyId"],
// //             raw: true,
// //           })
// //         : [];
// //     const undecommissionedByParty = new Map<string, number>(
// //       undecommissionedCounts.map((r: any) => [r.partyId, Number(r.count)]),
// //     );

// //     // NEW - when each listed party's cards stop working (latest card expiry),
// //     // so the POS can show "time left" on every running party.
// //     const endRows =
// //       partyIds.length > 0
// //         ? ((await Card.findAll({
// //             where: { partyId: { [Op.in]: partyIds } },
// //             attributes: [
// //               "partyId",
// //               [sequelize.fn("MAX", sequelize.col("expires_at")), "endsAt"],
// //             ],
// //             group: ["partyId"],
// //             raw: true,
// //           })) as any[])
// //         : [];
// //     const endsAtByParty = new Map<string, any>(
// //       endRows.map((r: any) => [r.partyId, r.endsAt]),
// //     );

// //     // NEW - how much has been collected on each listed party's booking.
// //     const bookingIds = rows.map((p: any) => p.bookingId).filter(Boolean);
// //     const paidRows =
// //       bookingIds.length > 0
// //         ? ((await BookingPayment.findAll({
// //             where: {
// //               tenantId: creator.tenantId,
// //               bookingId: { [Op.in]: bookingIds },
// //             },
// //             attributes: [
// //               "bookingId",
// //               [sequelize.fn("SUM", sequelize.col("amount")), "paid"],
// //             ],
// //             group: ["bookingId"],
// //             raw: true,
// //           })) as any[])
// //         : [];
// //     const paidByBooking = new Map<string, number>(
// //       paidRows.map((r: any) => [r.bookingId, Number(r.paid)]),
// //     );

// //     return {
// //       parties: rows.map((p: any) => ({
// //         id: p.id,
// //         label: p.label,
// //         category: p.category,
// //         cardCount: p.cardCount,
// //         listTotal: p.listTotal,
// //         discountAmount: p.discountAmount,
// //         discountReason: p.discountReason,
// //         finalTotal: p.finalTotal,
// //         status: p.status,
// //         // NEW - open/settled/voided + money collected vs still due
// //         billingStatus: this.billingStatusOf(p),
// //         settledAt: p.settledAt ?? null,
// //         bookingId: p.bookingId ?? null,
// //         endsAt: endsAtByParty.get(p.id) ?? null,
// //         // NEW - the party's own per-card rate (POS 'add card' uses it)
// //         unitPrice: Number(p.unitPrice),
// //         amountPaid: r2(paidByBooking.get(p.bookingId) ?? 0),
// //         balanceDue: p.bookingId
// //           ? Math.max(
// //               0,
// //               r2(Number(p.finalTotal) - (paidByBooking.get(p.bookingId) ?? 0)),
// //             )
// //           : 0,
// //         // NEW - "completed"/"cancelled" means the event is over, even
// //         // though the PARTY record itself is still "active" (status
// //         // only ever flips to "voided" for a mistaken entry - two
// //         // different concepts, see getParty's comment).
// //         bookingStatus: p.Booking?.status ?? null,
// //         // NEW - true only while at least one of this party's cards is
// //         // still a live Game Card (not yet reset to "customer"). Once
// //         // decommissionAllCards has gone through every card, this goes
// //         // false and the frontend hides the "Decommission All Cards"
// //         // button instead of leaving it there to be clicked again on
// //         // an already-empty party.
// //         hasCardsToDecommission: (undecommissionedByParty.get(p.id) ?? 0) > 0,
// //         branchName: p.Location?.name ?? null,
// //         createdByName: p.creator?.name ?? null,
// //         createdAt: p.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - adds MORE cards to a party that's already running (e.g. 5
// //   // kids got cards already, 2 more just showed up for the SAME
// //   // birthday party) - without creating a second, disconnected Party
// //   // record. Every new card is issued with the SAME partyId as the
// //   // existing ones (via issueGameCardWithinTransaction's partyId
// //   // param, exactly like createParty uses it above), so its usage -
// //   // device taps, soft play, everything the Game Card Usage Report and
// //   // getParty's own card list already query by partyId - ties back to
// //   // this one party automatically. There is nothing to "link up"
// //   // afterwards; this is the whole point of this endpoint existing.
// //   //
// //   // Two things are deliberately COPIED from the party's own existing,
// //   // still-active cards rather than asked for again in the request:
// //   //   - which games/devices the new cards can play (the party's own
// //   //     gameEntitlements - every card in one party plays the same
// //   //     games, same as createParty's rule)
// //   //   - WHEN the new cards expire - BY DEFAULT they get the party's
// //   //     REMAINING time (an existing active card's expiresAt minus
// //   //     now), not a fresh full duration. A kid who joins an hour into
// //   //     a 2-hour party can't end up with cards valid for a fresh 2
// //   //     hours of their own; they stop when the rest of the party does.
// //   //     Passing data.durationMinutes explicitly OVERRIDES this and
// //   //     gives the new cards their own fresh window instead - staff's
// //   //     call, for whenever that's genuinely what's needed (the event
// //   //     itself ran long, say).
// //   // If every one of the party's existing cards has already expired
// //   // or been decommissioned AND no explicit durationMinutes was given,
// //   // there's nothing to match the new cards' timing against - this
// //   // throws (telling the caller to pass a custom duration, or create a
// //   // fresh party) rather than silently guessing a window.
// //   //
// //   // Pricing: defaults to the party's own existing unitPrice for the
// //   // new cards, ADDED ON TOP of the party's existing cardCount/
// //   // listTotal/finalTotal/discountAmount - same list-vs-final/
// //   // discount-reason accounting createParty enforces, just scoped to
// //   // this top-up batch. A discount reason already on the party is left
// //   // untouched unless THIS batch itself needs one.
// //   // ══════════════════════════════════════════════════════════════
// //   async addCardsToParty(
// //     creator: CreatorContext,
// //     partyId: string,
// //     data: AddCardsToPartyDTO,
// //   ) {
// //     const party = await this.findAccessible(creator, partyId);
// //     if (party.status === "voided") {
// //       throw new BadRequestError(
// //         "This party is voided - create a new party instead of adding cards to it",
// //       );
// //     }
// //     // NEW - a settled party is locked.
// //     this.assertOpen(party);
// //     // NEW - a cashier can't undercut the party's rate for the new cards
// //     // (that would be a discount with no reason / no cap).
// //     if (
// //       creator.role === "cashier" &&
// //       data.unitPrice != null &&
// //       Math.abs(Number(data.unitPrice) - Number(party.unitPrice)) > 0.004
// //     ) {
// //       throw new ForbiddenError(
// //         "Only a manager or the super admin can change the per-card rate",
// //       );
// //     }

// //     // NEW - once the linked booking is completed (or cancelled), the
// //     // event is over - no custom durationMinutes override should be
// //     // able to sneak new cards in after that, which is exactly the
// //     // loophole a "match" vs "custom" duration choice would otherwise
// //     // leave open (match-mode already throws once cards expire, but
// //     // custom-mode has no natural stopping point of its own). Void
// //     // stays available regardless - voiding a party is correcting a
// //     // mistaken record, a different action from issuing new cards for
// //     // a finished event, and the two shouldn't be coupled.
// //     if (party.bookingId) {
// //       const booking = await Booking.findOne({
// //         where: { id: party.bookingId, tenantId: creator.tenantId },
// //         attributes: ["id", "status"],
// //       });
// //       if (
// //         booking &&
// //         (booking.status === "completed" || booking.status === "cancelled")
// //       ) {
// //         throw new BadRequestError(
// //           `This party's booking is already ${booking.status} - the event is over, so no more cards can be added. Decommission the party's cards instead if they need freeing up.`,
// //         );
// //       }
// //     }

// //     const rfids = data.cards.map((c) => c.rfidUid);
// //     if (new Set(rfids).size !== rfids.length) {
// //       throw new BadRequestError(
// //         "The same RFID was listed more than once for this request",
// //       );
// //     }

// //     // Timing: "match" (default - data.durationMinutes omitted) copies
// //     // the REMAINING time off one of the party's own still-active
// //     // cards, via the latest-expiring one as the template. An explicit
// //     // data.durationMinutes instead gives these new cards their OWN
// //     // fresh window, deliberately independent of the rest of the
// //     // party - for when staff genuinely wants that (the event itself
// //     // got extended, say), not just as a default anyone could land on
// //     // by accident.
// //     let validForMinutes: number;
// //     if (data.durationMinutes != null) {
// //       validForMinutes = Math.max(1, Math.round(data.durationMinutes));
// //     } else {
// //       const existingCards = await Card.findAll({
// //         where: { partyId: party.id, status: "active" },
// //         order: [["expiresAt", "DESC"]],
// //       });
// //       const template = existingCards[0];
// //       if (!template) {
// //         throw new BadRequestError(
// //           "None of this party's cards are still active, so there's nothing to match the new cards' timing to - give these new cards a custom duration instead, or create a new party",
// //         );
// //       }
// //       const remainingMs = template.expiresAt
// //         ? new Date(template.expiresAt as any).getTime() - Date.now()
// //         : null;
// //       if (remainingMs == null || remainingMs <= 0) {
// //         throw new BadRequestError(
// //           "This party's cards have already expired - give these new cards a custom duration instead, or create a new party",
// //         );
// //       }
// //       validForMinutes = Math.max(1, Math.round(remainingMs / 60_000));
// //     }

// //     const newCardCount = data.cards.length;
// //     const unitPrice =
// //       data.unitPrice != null ? Number(data.unitPrice) : Number(party.unitPrice);
// //     const listTotalForNew = Number((unitPrice * newCardCount).toFixed(2));
// //     const finalTotalForNew = data.finalTotal ?? listTotalForNew;

// //     if (finalTotalForNew > listTotalForNew) {
// //       throw new BadRequestError(
// //         `The agreed total (₹${finalTotalForNew}) can't be MORE than the list price for these new cards (₹${listTotalForNew}) - adjust the rate or card count instead if more should genuinely be charged.`,
// //       );
// //     }
// //     const discountForNew = Number(
// //       (listTotalForNew - finalTotalForNew).toFixed(2),
// //     );
// //     if (discountForNew > 0 && !data.discountReason) {
// //       throw new BadRequestError(
// //         `A reason is required to discount ₹${discountForNew} off these new cards' list price (₹${listTotalForNew} → ₹${finalTotalForNew}).`,
// //       );
// //     }

// //     // NEW - manager max 10%, cashier none, super admin any.
// //     this.assertDiscountAllowed(creator, discountForNew, listTotalForNew);

// //     const devices = (party.gameEntitlements as any) ?? [];

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       for (const c of data.cards) {
// //         await cardService.issueGameCardWithinTransaction(
// //           creator,
// //           {
// //             cardType: "party",
// //             locationId: party.locationId,
// //             rfidUid: c.rfidUid,
// //             devices,
// //             validForMinutes,
// //             partyLabel: party.label,
// //             customerPackageId: party.customerPackageId ?? undefined,
// //             partyId: party.id,
// //           } as any,
// //           transaction,
// //         );
// //       }

// //       await party.update(
// //         {
// //           cardCount: party.cardCount + newCardCount,
// //           listTotal: (Number(party.listTotal) + listTotalForNew).toFixed(2),
// //           discountAmount: (
// //             Number(party.discountAmount) + discountForNew
// //           ).toFixed(2),
// //           discountReason:
// //             discountForNew > 0 ? data.discountReason : party.discountReason,
// //           finalTotal: (Number(party.finalTotal) + finalTotalForNew).toFixed(2),
// //         } as any,
// //         { transaction },
// //       );
// //       // FIXED - the booking's price used to stay at the OLD total when cards
// //       // were added, so "balance due" never grew with them.
// //       await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
// //     });

// //     const allCards = await Card.findAll({ where: { partyId: party.id } });
// //     return this.toDetail(party, allCards);
// //   }

// //   // Voids a party WITHOUT touching the physical cards themselves -
// //   // they stay exactly as issued (still active, still usable for the
// //   // rest of the event). This only corrects the PARTY RECORD (a
// //   // mistaken entry, a duplicate party created by accident) and its
// //   // card-count/revenue reporting - matching the same isReversed /
// //   // isVoided pattern already used throughout this codebase
// //   // (wallet_transactions, party_card_assignments). If the cards
// //   // themselves genuinely need freeing up, decommissionGameCard
// //   // (card.service.ts) handles that separately, per card.
// //   //
// //   // ══════════════════════════════════════════════════════════════
// //   // FIXED - a confirmed real bug, found while testing: voiding a
// //   // walk-in party used to leave its auto-created Booking (see
// //   // CreatePartyModal.jsx's EOD NOTE) sitting there with status
// //   // "confirmed" forever. That stale booking then collided with
// //   // booking.service.ts's assertNoConflict same-day/same-
// //   // location/overlapping-time check the NEXT time a walk-in party was
// //   // created that day - the exact "This transaction already went
// //   // through..." / 409 error reported after voiding one party and
// //   // trying to create another. Now, voiding a party that has a linked
// //   // booking ALSO cancels that booking - but ONLY when it's safe to:
// //   // the booking's notes carry AUTO_WALKIN_BOOKING_MARKER, meaning it
// //   // was created FOR this party and nothing else ever used it. A real
// //   // booking a customer actually made (picked from the "Linked
// //   // booking" dropdown instead of walk-in) is never touched - only its
// //   // `price` was ever synced by createParty, never its lifecycle.
// //   //
// //   // Money already collected on that booking is NEVER edited on the
// //   // original BookingPayment row - this codebase never does that
// //   // (BookingPayment's own comment: "a payment record is never edited,
// //   // only ever appended"). Instead, exactly like a WalletTransaction
// //   // reversal or a corrected payment tender elsewhere in this
// //   // codebase, an OFFSETTING entry is inserted via
// //   // cashDrawerService.reverseMovementsForSource - the original
// //   // payment stays on record forever (full audit trail of what was
// //   // actually taken), but its effect on the cash drawer's running
// //   // balance and on EOD's party-revenue total is now genuinely
// //   // reversed, not silently left sitting there. See the matching fix
// //   // in eod.service.ts (bookingPayments now excludes a cancelled
// //   // booking's payments from its NET total) - these two fixes are a
// //   // pair, neither is complete without the other.
// //   // ══════════════════════════════════════════════════════════════
// //   async voidParty(
// //     creator: CreatorContext,
// //     partyId: string,
// //     reason: string,
// //     advanceAction?: "refund" | "keep",
// //   ) {
// //     const party = await this.findAccessible(creator, partyId);
// //     if (party.status === "voided") {
// //       throw new BadRequestError("This party is already voided");
// //     }
// //     // A settled party can't be voided either. (A test party is removed by the
// //     // super admin with "Remove test party".)
// //     if (party.settledAt) {
// //       throw new BadRequestError(
// //         "This party is settled and locked, so it can't be voided. If it was only a test, the super admin can remove it.",
// //       );
// //     }

// //     // CHANGED (Phase 1) - a party on a REAL booking that already holds money
// //     // must say what happens to that money. Nothing is guessed.
// //     if (party.bookingId) {
// //       const b = await Booking.findOne({
// //         where: { id: party.bookingId, tenantId: creator.tenantId },
// //       });
// //       const isAuto =
// //         !!b &&
// //         typeof b.notes === "string" &&
// //         b.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);
// //       if (b && !isAuto && b.status !== "cancelled") {
// //         const net = await netPaidOnBooking(creator.tenantId, b.id);
// //         if (net > 0 && !advanceAction) {
// //           throw new BadRequestError(
// //             `This party's booking holds ₹${net.toFixed(2)} paid. Choose: refund it, or keep it on the booking.`,
// //           );
// //         }
// //       }
// //     }

// //     let bookingCancelled = false;
// //     let moneyReversed = 0;

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       await party.update(
// //         {
// //           status: "voided",
// //           voidedAt: new Date(),
// //           voidedBy: creator.userId,
// //           voidReason: reason,
// //         } as any,
// //         { transaction },
// //       );
// //       await PartyCardAssignment.update(
// //         {
// //           isVoided: true,
// //           voidedAt: new Date(),
// //           voidedBy: creator.userId,
// //           voidReason: reason,
// //         } as any,
// //         { where: { partyId: party.id, isVoided: false }, transaction },
// //       );

// //       if (party.bookingId) {
// //         const booking = await Booking.findOne({
// //           where: { id: party.bookingId, tenantId: creator.tenantId },
// //           transaction,
// //         });
// //         if (
// //           booking &&
// //           booking.status !== "cancelled" &&
// //           booking.status !== "completed"
// //         ) {
// //           const isAuto =
// //             typeof booking.notes === "string" &&
// //             booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);

// //           if (isAuto) {
// //             await booking.update(
// //               {
// //                 status: "cancelled",
// //                 cancelledBy: creator.userId,
// //                 cancelledAt: new Date(),
// //                 cancelledReason: `Auto-created for party "${party.label}", which was voided (${reason})`,
// //               } as any,
// //               { transaction },
// //             );
// //             bookingCancelled = true;

// //             const payments = await BookingPayment.findAll({
// //               where: { bookingId: booking.id, tenantId: creator.tenantId },
// //               transaction,
// //             });
// //             moneyReversed = payments.reduce(
// //               (sum, p) => sum + Number(p.amount),
// //               0,
// //             );
// //             // CHANGED (Phase 1) - the drawer reversal now happens INSIDE this
// //             // transaction (it used to run after commit and could fail
// //             // silently). If the drawer day is closed the whole void rolls
// //             // back instead of leaving books and drawer disagreeing.
// //             for (const p of payments) {
// //               if (p.kind === "refund") continue;
// //               await cashDrawerService.reverseMovementsForSourceInTx(
// //                 "booking_payment",
// //                 p.id,
// //                 creator.userId,
// //                 `Party "${party.label}" voided`,
// //                 transaction,
// //               );
// //             }
// //           } else if (advanceAction === "refund") {
// //             // Real booking stays open (the event may still happen); only the
// //             // money goes back, as proper refund rows + drawer outflow.
// //             moneyReversed = await refundAllNetInTx(
// //               {
// //                 tenantId: creator.tenantId,
// //                 booking,
// //                 reason: `Party "${party.label}" voided (${reason})`.slice(
// //                   0,
// //                   250,
// //                 ),
// //                 actorId: creator.userId,
// //               },
// //               transaction,
// //             );
// //           }
// //         }
// //       }
// //     });

// //     // NEW - a voided party's cards must stop working. Each card is reset on its
// //     // own, so one jammed card never blocks the rest; failures are reported.
// //     const decommission = await this.decommissionAllCards(creator, party.id);

// //     return {
// //       id: party.id,
// //       status: "voided",
// //       decommission,
// //       bookingCancelled,
// //       // >0 only when this party's own auto-created booking is the one
// //       // that got cancelled AND money was actually taken on it - that
// //       // amount's cash-drawer entry (and EOD's party-revenue total) is
// //       // now genuinely reversed, not just flagged. If any of it was
// //       // physically handed over in cash, that part still needs handing
// //       // back to the customer - this fixes the BOOKS, not the drawer.
// //       moneyReversed: Number(moneyReversed.toFixed(2)),
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - the other half of the booking-completion flow: once an
// //   // event is actually over, every card issued FOR that party gets
// //   // reset back to a blank, reusable customer card in one action,
// //   // instead of a manager hunting down and decommissioning each RFID
// //   // one by one from the general card list. This is a convenience
// //   // wrapper, not a new decommission mechanism - each card still goes
// //   // through decommissionGameCard (card.service.ts) exactly as if
// //   // done individually, just looped here.
// //   //
// //   // Deliberately per-card, NOT one shared transaction: decommission-
// //   // GameCard already runs its own transaction per call (it has to -
// //   // it's also reachable standalone, outside any party context), and
// //   // a physical stack of cards being reset has no reason to succeed
// //   // or fail as one atomic unit - if 7 of 8 cards reset fine and the
// //   // 8th is jammed in a reader mid-tap or already reassigned
// //   // elsewhere, the other 7 should stay reset rather than rolling
// //   // back just because one was awkward. Results are collected per
// //   // card so the caller can see exactly which ones failed and why,
// //   // rather than one all-or-nothing error hiding which card was the
// //   // problem.
// //   //
// //   // Already-decommissioned cards (cardType === "customer") are
// //   // skipped up front rather than sent into decommissionGameCard,
// //   // which would otherwise throw on every single one of them - this
// //   // action is meant to be safely repeatable (e.g. called again after
// //   // a partial failure) without that noise.
// //   // ══════════════════════════════════════════════════════════════
// //   async decommissionAllCards(creator: CreatorContext, partyId: string) {
// //     const party = await this.findAccessible(creator, partyId);

// //     const cards = await Card.findAll({
// //       where: { partyId: party.id, cardType: { [Op.ne]: "customer" } },
// //     });

// //     if (cards.length === 0) {
// //       return {
// //         id: party.id,
// //         decommissioned: 0,
// //         failed: [] as { cardId: string; rfidUid: string; error: string }[],
// //       };
// //     }

// //     const failed: { cardId: string; rfidUid: string; error: string }[] = [];
// //     let decommissioned = 0;

// //     for (const card of cards) {
// //       try {
// //         await cardService.decommissionGameCard(creator, card.id);
// //         decommissioned += 1;
// //       } catch (err: any) {
// //         failed.push({
// //           cardId: card.id,
// //           rfidUid: card.rfidUid,
// //           error: err?.message ?? "Unknown error",
// //         });
// //       }
// //     }

// //     return { id: party.id, decommissioned, failed };
// //   }

// //   // ---------------------------------------------------------------------
// //   // NEW - open bill: see / change / settle a party's amount
// //   // ---------------------------------------------------------------------

// //   private billingStatusOf(party: Party): "open" | "settled" | "voided" {
// //     if (party.status === "voided") return "voided";
// //     return party.settledAt ? "settled" : "open";
// //   }

// //   private maxDiscountPctFor(role: string): number {
// //     if (role === "tenant_super_admin") return 100;
// //     if (isBranchScopedAdmin(role)) return MANAGER_MAX_DISCOUNT_PCT;
// //     return 0;
// //   }

// //   // NEW - audit trail for printed bills. Every bill / test print / reprint
// //   // made from the POS leaves one entry ("Audit log" screen, action "export"),
// //   // so a test print can never be mistaken for a real bill later. Read-only on
// //   // the party itself; a failed audit write never blocks the print.
// //   async logBillPrint(
// //     creator: CreatorContext,
// //     partyId: string,
// //     input: {
// //       mode?: string;
// //       maskedCards?: boolean;
// //       detail?: string;
// //       combinedWith?: string[];
// //     },
// //   ) {
// //     const party = await this.findAccessible(creator, partyId);
// //     const mode = ["bill", "test", "reprint"].includes(String(input.mode))
// //       ? String(input.mode)
// //       : "bill";
// //     const detail = ["compact", "standard", "full"].includes(
// //       String(input.detail),
// //     )
// //       ? String(input.detail)
// //       : "standard";
// //     const actor = await User.findOne({
// //       where: { id: creator.userId },
// //       attributes: ["name"],
// //     });
// //     const label =
// //       mode === "test" ? "TEST print" : mode === "reprint" ? "Reprint" : "Print";
// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       locationId: party.locationId,
// //       actorId: creator.userId,
// //       actorName: actor?.name ?? null,
// //       actorRole: creator.role,
// //       action: "export",
// //       entityType: "party",
// //       entityId: party.id,
// //       summary:
// //         `${label} of party bill "${party.label}" (${this.billingStatusOf(party)}, ${
// //           input.maskedCards === false ? "full" : "masked"
// //         } card numbers)`.slice(0, 300),
// //       meta: {
// //         event: "party_bill_printed",
// //         mode,
// //         isTest: mode === "test",
// //         maskedCards: input.maskedCards !== false,
// //         detail,
// //         billingStatus: this.billingStatusOf(party),
// //         finalTotal: Number(party.finalTotal),
// //         cardCount: party.cardCount,
// //         combinedWith: Array.isArray(input.combinedWith)
// //           ? input.combinedWith.filter((x) => typeof x === "string").slice(0, 10)
// //           : [],
// //       },
// //     });
// //     return { logged: true, mode };
// //   }

// //   // Everything the "Settle party" screen needs in one call.
// //   async getBill(creator: CreatorContext, partyId: string) {
// //     const party = await this.findAccessible(creator, partyId);

// //     const payments = party.bookingId
// //       ? await BookingPayment.findAll({
// //           where: { tenantId: creator.tenantId, bookingId: party.bookingId },
// //           include: [
// //             {
// //               model: User,
// //               as: "RecordedByUser",
// //               attributes: ["name"],
// //               required: false,
// //             },
// //           ],
// //           order: [["createdAt", "ASC"]],
// //         })
// //       : [];
// //     const amountPaid = r2(payments.reduce((s, p) => s + Number(p.amount), 0));
// //     const finalTotal = Number(party.finalTotal);
// //     const listTotal = Number(party.listTotal);
// //     const discountAmount = Number(party.discountAmount);

// //     const cards = await Card.findAll({
// //       where: { tenantId: creator.tenantId, partyId: party.id },
// //     });
// //     const used = await this.usedCardIds(
// //       creator.tenantId,
// //       cards.map((c) => c.id),
// //     );
// //     const billingStatus = this.billingStatusOf(party);
// //     const balanceDue = Math.max(0, r2(finalTotal - amountPaid));

// //     // NEW - everything a PRINTED bill needs, on top of the money figures:
// //     // who the guest is, when the event is, who opened it, and for every
// //     // card how many plays it made and when (so the bill can list card
// //     // numbers with their timings). Read-only; nothing here changes the
// //     // existing fields below.
// //     const [booking, creatorUser] = await Promise.all([
// //       party.bookingId
// //         ? Booking.findOne({
// //             where: { id: party.bookingId, tenantId: creator.tenantId },
// //             attributes: [
// //               "guestName",
// //               "guestPhone",
// //               "customerId",
// //               "eventDate",
// //               "startTime",
// //               "durationHours",
// //             ],
// //           })
// //         : null,
// //       party.createdBy
// //         ? User.findOne({
// //             where: { id: party.createdBy },
// //             attributes: ["name"],
// //           })
// //         : null,
// //     ]);
// //     let guestName = booking?.guestName ?? null;
// //     let guestPhone = booking?.guestPhone ?? null;
// //     if ((!guestName || !guestPhone) && booking?.customerId) {
// //       const cu = await Customer.findOne({
// //         where: { id: booking.customerId, tenantId: creator.tenantId },
// //         attributes: ["name", "phone"],
// //       });
// //       guestName = guestName || cu?.name || null;
// //       guestPhone = guestPhone || cu?.phone || null;
// //     }
// //     // Every card this party ever issued - also the ones already decommissioned
// //     // (those no longer sit on the party, but they belong on its bill).
// //     const assignsAll = await PartyCardAssignment.findAll({
// //       where: { tenantId: creator.tenantId, partyId: party.id },
// //       attributes: ["cardId", "rfidUid", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const issuedBy = new Map<string, Date>();
// //     const rfidOf = new Map<string, string>();
// //     for (const a of assignsAll) {
// //       if (!issuedBy.has(a.cardId)) issuedBy.set(a.cardId, a.createdAt);
// //       rfidOf.set(a.cardId, a.rfidUid);
// //     }
// //     for (const c of cards) rfidOf.set(c.id, c.rfidUid);
// //     const allCardIds = [
// //       ...new Set([...cards.map((c) => c.id), ...rfidOf.keys()]),
// //     ];
// //     // plays made on these cards since THIS party was opened (a party card is
// //     // reused for later parties, so older plays must not be counted).
// //     // Grouped per card AND per game so the bill can show both.
// //     const playRows = allCardIds.length
// //       ? ((await sequelize.query(
// //           `SELECT card_id AS cardId, device_id AS deviceId, COUNT(*) AS plays,
// //                   MIN(created_at) AS firstAt, MAX(created_at) AS lastAt
// //              FROM wallet_transactions
// //             WHERE tenant_id = :tenantId AND type = 'deduct'
// //               AND device_id IS NOT NULL AND card_id IN (:ids)
// //               AND created_at >= :since
// //               AND (is_reversed = 0 OR is_reversed IS NULL)
// //             GROUP BY card_id, device_id`,
// //           {
// //             replacements: {
// //               tenantId: creator.tenantId,
// //               ids: allCardIds,
// //               // explicit UTC string - a raw Date in `replacements` is
// //               // formatted in the server's local zone, DB stores UTC
// //               since: new Date(party.createdAt)
// //                 .toISOString()
// //                 .slice(0, 19)
// //                 .replace("T", " "),
// //             },
// //             type: "SELECT" as any,
// //           },
// //         )) as any[])
// //       : [];
// //     const asTime = (v: any) => new Date(v).getTime();
// //     // per card
// //     const cardAgg = new Map<
// //       string,
// //       { plays: number; firstAt: any; lastAt: any; games: Map<string, number> }
// //     >();
// //     // per game
// //     const gameAgg = new Map<string, { plays: number; cards: Set<string> }>();
// //     for (const r of playRows) {
// //       const cid = String(r.cardId);
// //       const did = String(r.deviceId);
// //       const n = Number(r.plays);
// //       const c = cardAgg.get(cid) ?? {
// //         plays: 0,
// //         firstAt: r.firstAt,
// //         lastAt: r.lastAt,
// //         games: new Map<string, number>(),
// //       };
// //       c.plays += n;
// //       if (asTime(r.firstAt) < asTime(c.firstAt)) c.firstAt = r.firstAt;
// //       if (asTime(r.lastAt) > asTime(c.lastAt)) c.lastAt = r.lastAt;
// //       c.games.set(did, (c.games.get(did) ?? 0) + n);
// //       cardAgg.set(cid, c);
// //       const g = gameAgg.get(did) ?? { plays: 0, cards: new Set<string>() };
// //       g.plays += n;
// //       g.cards.add(cid);
// //       gameAgg.set(did, g);
// //     }
// //     const onParty = new Set(cards.map((c) => c.id));

// //     // Games of this party: what the party was set up with (unlimited, or N
// //     // plays per card) plus any game a card actually played.
// //     const partyGames: { deviceId: string; maxPlays: number | null }[] = (
// //       ((party.gameEntitlements as any[]) ?? []) as any[]
// //     )
// //       .filter((g) => g && g.deviceId)
// //       .map((g) => ({
// //         deviceId: String(g.deviceId),
// //         maxPlays: g.maxPlays != null ? Number(g.maxPlays) : null,
// //       }));
// //     const gameIds = [
// //       ...new Set([...partyGames.map((g) => g.deviceId), ...gameAgg.keys()]),
// //     ];
// //     const deviceRows = gameIds.length
// //       ? await Device.findAll({
// //           where: { id: gameIds, tenantId: creator.tenantId },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const deviceName = new Map<string, string>(
// //       deviceRows.map((d) => [d.id, d.name]),
// //     );
// //     const games = gameIds
// //       .map((id) => {
// //         const cfg = partyGames.find((g) => g.deviceId === id);
// //         const agg = gameAgg.get(id);
// //         return {
// //           deviceId: id,
// //           name: deviceName.get(id) ?? "Game",
// //           // included in the package? (false = played but not in the preset)
// //           included: !!cfg,
// //           unlimited: cfg ? cfg.maxPlays == null : false,
// //           maxPlays: cfg ? cfg.maxPlays : null, // per card; null = unlimited
// //           plays: agg?.plays ?? 0,
// //           cardsPlayed: agg ? agg.cards.size : 0,
// //         };
// //       })
// //       .sort((a, b) => a.name.localeCompare(b.name));

// //     const billCards = allCardIds
// //       .map((id) => {
// //         const pl = cardAgg.get(id);
// //         return {
// //           id,
// //           rfidUid: rfidOf.get(id) ?? "",
// //           issuedAt: issuedBy.get(id) ?? null,
// //           plays: pl ? pl.plays : 0,
// //           firstPlayAt: pl ? pl.firstAt : null,
// //           lastPlayAt: pl ? pl.lastAt : null,
// //           stillOnParty: onParty.has(id),
// //           // plays of this card per game (only games it actually played)
// //           gamePlays: pl
// //             ? [...pl.games.entries()].map(([deviceId, n]) => ({
// //                 deviceId,
// //                 name: deviceName.get(deviceId) ?? "Game",
// //                 plays: n,
// //               }))
// //             : [],
// //         };
// //       })
// //       .sort((a, b) => String(a.rfidUid).localeCompare(String(b.rfidUid)));
// //     let allPlays = 0;
// //     let firstMs = Infinity;
// //     let lastMs = -Infinity;
// //     for (const c of cardAgg.values()) {
// //       allPlays += c.plays;
// //       firstMs = Math.min(firstMs, asTime(c.firstAt));
// //       lastMs = Math.max(lastMs, asTime(c.lastAt));
// //     }
// //     const firstPlayAt = cardAgg.size ? new Date(firstMs) : null;
// //     const lastPlayAt = cardAgg.size ? new Date(lastMs) : null;

// //     return {
// //       id: party.id,
// //       label: party.label,
// //       // NEW - for the printed bill
// //       locationId: party.locationId,
// //       category: party.category,
// //       createdAt: party.createdAt,
// //       createdByName: creatorUser?.name ?? null,
// //       guestName,
// //       guestPhone,
// //       eventDate: booking?.eventDate ?? null,
// //       startTime: booking?.startTime ?? null,
// //       durationHours: booking ? Number(booking.durationHours) : null,
// //       totalPlays: allPlays,
// //       firstPlayAt,
// //       lastPlayAt,
// //       bookingId: party.bookingId,
// //       billingStatus,
// //       settledAt: party.settledAt ?? null,
// //       cardCount: party.cardCount,
// //       unitPrice: Number(party.unitPrice),
// //       listTotal,
// //       discountAmount,
// //       discountPct: listTotal > 0 ? r2((discountAmount / listTotal) * 100) : 0,
// //       discountReason: party.discountReason,
// //       finalTotal,
// //       amountPaid,
// //       balanceDue,
// //       canEdit: billingStatus === "open",
// //       canSettle:
// //         billingStatus === "open" &&
// //         (!party.bookingId || amountPaid + 0.005 >= finalTotal),
// //       maxDiscountPct: this.maxDiscountPctFor(creator.role),
// //       payments: payments.map((p: any) => ({
// //         id: p.id,
// //         amount: Number(p.amount),
// //         tender: p.tender,
// //         notes: p.notes,
// //         createdAt: p.createdAt,
// //         recordedByName: p.RecordedByUser?.name ?? null,
// //         // NEW (Phase 1) - lets the bill show refunds as their own lines
// //         kind: p.kind ?? "payment",
// //         refundOfPaymentId: p.refundOfPaymentId ?? null,
// //       })),
// //       cards: cards.map((c) => ({
// //         id: c.id,
// //         rfidUid: c.rfidUid,
// //         status: c.status,
// //         used: used.has(c.id),
// //       })),
// //       // NEW - every card of this party (incl. decommissioned ones) with its
// //       // plays and first/last tap - the card list of the printed bill
// //       billCards,
// //       games,
// //     };
// //   }

// //   // Change the rate and/or discount of an OPEN party (this is what you do at
// //   // the end of the party, once the discount is finally agreed).
// //   async setPricing(
// //     creator: CreatorContext,
// //     partyId: string,
// //     data: SetPartyPricingDTO,
// //   ) {
// //     // NEW - changing the rate is a price decision (a lower rate = a hidden
// //     // discount), so it is manager / super admin only, not just the route.
// //     if (creator.role === "cashier") {
// //       throw new ForbiddenError(
// //         "Only a manager or the super admin can change the rate or discount",
// //       );
// //     }
// //     const party = await this.findAccessible(creator, partyId);
// //     this.assertOpen(party);

// //     const oldList = Number(party.listTotal);
// //     const oldDiscount = Number(party.discountAmount);
// //     const oldFinal = Number(party.finalTotal);
// //     const oldUnit = Number(party.unitPrice);

// //     const unitPrice = data.unitPrice != null ? data.unitPrice : oldUnit;
// //     const listTotal =
// //       data.unitPrice != null ? r2(unitPrice * party.cardCount) : oldList;

// //     let discountAmount: number;
// //     if (data.discountAmount != null) {
// //       discountAmount = r2(data.discountAmount);
// //     } else if (data.discountPercent != null) {
// //       discountAmount = r2((listTotal * data.discountPercent) / 100);
// //     } else {
// //       // only the rate changed - keep the same discount PERCENT
// //       const oldPct = oldList > 0 ? oldDiscount / oldList : 0;
// //       discountAmount = r2(listTotal * oldPct);
// //     }
// //     if (discountAmount > listTotal + 0.004) {
// //       throw new BadRequestError(
// //         `The discount (₹${discountAmount}) can't be more than the list price (₹${listTotal})`,
// //       );
// //     }
// //     const reason =
// //       discountAmount > 0.004
// //         ? (data.discountReason ?? party.discountReason ?? null)
// //         : null;
// //     if (discountAmount > 0.004 && !reason) {
// //       throw new BadRequestError(
// //         `A reason is required to discount ₹${discountAmount} off ₹${listTotal}`,
// //       );
// //     }
// //     this.assertDiscountAllowed(creator, discountAmount, listTotal);

// //     const finalTotal = r2(listTotal - discountAmount);
// //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// //     if (finalTotal + 0.005 < paid) {
// //       throw new BadRequestError(
// //         `₹${paid} has already been collected, so the party total can't go below that (this would be ₹${finalTotal}). There are no refunds.`,
// //       );
// //     }

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       await party.update(
// //         {
// //           unitPrice: unitPrice.toFixed(2),
// //           listTotal: listTotal.toFixed(2),
// //           discountAmount: discountAmount.toFixed(2),
// //           discountReason: reason,
// //           finalTotal: finalTotal.toFixed(2),
// //         } as any,
// //         { transaction },
// //       );
// //       await this.syncBookingPrice(party, finalTotal, transaction);
// //     });

// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       locationId: party.locationId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action: "update",
// //       entityType: "party",
// //       entityId: party.id,
// //       summary:
// //         `Party "${party.label}" bill changed: ₹${oldFinal} → ₹${finalTotal} (discount ₹${discountAmount})`.slice(
// //           0,
// //           300,
// //         ),
// //       meta: {
// //         event: "party_pricing_changed",
// //         before: {
// //           unitPrice: oldUnit,
// //           listTotal: oldList,
// //           discountAmount: oldDiscount,
// //           finalTotal: oldFinal,
// //         },
// //         after: { unitPrice, listTotal, discountAmount, finalTotal },
// //         reason,
// //       },
// //     });

// //     return this.getBill(creator, partyId);
// //   }

// //   // Take UNUSED cards off an open party. They go back to being plain cards and
// //   // the bill drops by the same number of cards (same discount percent).
// //   async removeCards(
// //     creator: CreatorContext,
// //     partyId: string,
// //     data: RemovePartyCardsDTO,
// //   ) {
// //     const party = await this.findAccessible(creator, partyId);
// //     this.assertOpen(party);

// //     const ids = Array.from(new Set(data.cardIds));
// //     const cards = await Card.findAll({
// //       where: {
// //         id: { [Op.in]: ids },
// //         tenantId: creator.tenantId,
// //         partyId: party.id,
// //       },
// //     });
// //     if (cards.length !== ids.length) {
// //       throw new BadRequestError(
// //         "Some of the selected cards don't belong to this party (or were already taken off)",
// //       );
// //     }
// //     const used = await this.usedCardIds(
// //       creator.tenantId,
// //       cards.map((c) => c.id),
// //     );
// //     if (used.size > 0) {
// //       const names = cards
// //         .filter((c) => used.has(c.id))
// //         .map((c) => c.rfidUid)
// //         .join(", ");
// //       throw new BadRequestError(
// //         `These cards were already used, so they can't be removed: ${names}. After the party is over, decommission them instead.`,
// //       );
// //     }
// //     const n = cards.length;
// //     if (party.cardCount - n < 1) {
// //       throw new BadRequestError(
// //         "A party must keep at least one card. To cancel the whole party use Void.",
// //       );
// //     }

// //     const oldList = Number(party.listTotal);
// //     const oldDiscount = Number(party.discountAmount);
// //     const oldFinal = Number(party.finalTotal);
// //     const unit = Number(party.unitPrice);
// //     const newList = Math.max(0, r2(oldList - n * unit));
// //     const pct = oldList > 0 ? oldDiscount / oldList : 0;
// //     const newDiscount = r2(newList * pct);
// //     const newFinal = r2(newList - newDiscount);
// //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// //     if (newFinal + 0.005 < paid) {
// //       throw new BadRequestError(
// //         `₹${paid} has already been collected, so removing these cards would take the bill to ₹${newFinal} - below what was paid. There are no refunds, so keep the cards or adjust the discount first.`,
// //       );
// //     }

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       for (const card of cards) {
// //         await cardGameEntitlementRepository.deactivateAllForCard(
// //           creator.tenantId,
// //           card.id,
// //           transaction,
// //         );
// //         await cardRepository.updateForTenant(
// //           creator.tenantId,
// //           card.id,
// //           {
// //             cardType: "customer",
// //             status: "unassigned",
// //             partyLabel: null,
// //             expiresAt: null,
// //             customerPackageId: null,
// //             partyId: null,
// //             assignedAt: null,
// //           } as any,
// //           { transaction },
// //         );
// //       }
// //       await PartyCardAssignment.update(
// //         {
// //           isVoided: true,
// //           voidedAt: new Date(),
// //           voidedBy: creator.userId,
// //           voidReason: "Removed from party before use",
// //         } as any,
// //         {
// //           where: {
// //             partyId: party.id,
// //             cardId: { [Op.in]: cards.map((c) => c.id) },
// //             isVoided: false,
// //           },
// //           transaction,
// //         },
// //       );
// //       await party.update(
// //         {
// //           cardCount: party.cardCount - n,
// //           listTotal: newList.toFixed(2),
// //           discountAmount: newDiscount.toFixed(2),
// //           discountReason: newDiscount > 0.004 ? party.discountReason : null,
// //           finalTotal: newFinal.toFixed(2),
// //         } as any,
// //         { transaction },
// //       );
// //       await this.syncBookingPrice(party, newFinal, transaction);
// //     });

// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       locationId: party.locationId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action: "update",
// //       entityType: "party",
// //       entityId: party.id,
// //       summary:
// //         `Party "${party.label}": ${n} unused card(s) removed, bill ₹${oldFinal} → ₹${newFinal}`.slice(
// //           0,
// //           300,
// //         ),
// //       meta: {
// //         event: "party_cards_removed",
// //         cardIds: cards.map((c) => c.id),
// //         rfidUids: cards.map((c) => c.rfidUid),
// //         before: {
// //           cardCount: party.cardCount + n,
// //           listTotal: oldList,
// //           finalTotal: oldFinal,
// //         },
// //         after: {
// //           cardCount: party.cardCount,
// //           listTotal: newList,
// //           finalTotal: newFinal,
// //         },
// //       },
// //     });

// //     return this.getBill(creator, partyId);
// //   }

// //   // Lock the bill. Only possible once everything has been paid.
// //   async settleParty(creator: CreatorContext, partyId: string) {
// //     const party = await this.findAccessible(creator, partyId);
// //     this.assertOpen(party);

// //     // NEW - a cashier can't close a free (Rs 0) bill; a manager must set the
// //     // rate or knowingly mark it complimentary.
// //     if (creator.role === "cashier" && Number(party.finalTotal) <= 0) {
// //       throw new ForbiddenError(
// //         "This bill is Rs 0 - ask a manager to set the rate (or approve it as complimentary) before settling",
// //       );
// //     }

// //     if (party.bookingId) {
// //       const booking = await Booking.findOne({
// //         where: { id: party.bookingId, tenantId: creator.tenantId },
// //         attributes: ["id", "status"],
// //       });
// //       if (booking?.status === "cancelled") {
// //         throw new BadRequestError(
// //           "This party's booking is cancelled, so it can't be settled",
// //         );
// //       }
// //       const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// //       const finalTotal = Number(party.finalTotal);
// //       if (paid + 0.005 < finalTotal) {
// //         throw new BadRequestError(
// //           `₹${r2(finalTotal - paid)} is still due (bill ₹${finalTotal}, paid ₹${paid}). Collect it first, then settle.`,
// //         );
// //       }
// //     }

// //     await party.update({
// //       settledAt: new Date(),
// //       settledBy: creator.userId,
// //     } as any);

// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       locationId: party.locationId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action: "update",
// //       entityType: "party",
// //       entityId: party.id,
// //       summary: `Party "${party.label}" settled at ₹${party.finalTotal}`.slice(
// //         0,
// //         300,
// //       ),
// //       meta: {
// //         event: "party_settled",
// //         finalTotal: Number(party.finalTotal),
// //         cardCount: party.cardCount,
// //       },
// //     });

// //     // NEW - the event is over and paid for: switch every party card off.
// //     const decommission = await this.decommissionAllCards(creator, partyId);

// //     const bill: any = await this.getBill(creator, partyId);
// //     bill.decommission = decommission;
// //     return bill;
// //   }

// //   private async findAccessible(creator: CreatorContext, partyId: string) {
// //     const party = await Party.findOne({
// //       where: { id: partyId, tenantId: creator.tenantId },
// //     });
// //     if (!party) {
// //       throw new NotFoundError("Party not found");
// //     }
// //     this.assertLocationAllowed(creator, party.locationId);
// //     return party;
// //   }

// //   private toDetail(
// //     party: Party,
// //     cards: Card[],
// //     bookingStatus: string | null = null,
// //   ) {
// //     return {
// //       id: party.id,
// //       locationId: party.locationId,
// //       bookingId: party.bookingId,
// //       // NEW - lets the frontend tell "this event is actually over"
// //       // (the booking is completed/cancelled) apart from "this party
// //       // record was voided" - different concepts, see getParty's
// //       // comment. null when there's no linked booking at all.
// //       bookingStatus,
// //       packageId: party.packageId,
// //       customerPackageId: party.customerPackageId,
// //       label: party.label,
// //       category: party.category,
// //       cardCount: party.cardCount,
// //       unitPrice: party.unitPrice,
// //       listTotal: party.listTotal,
// //       discountAmount: party.discountAmount,
// //       discountPct:
// //         Number(party.listTotal) > 0
// //           ? Number(
// //               (
// //                 (Number(party.discountAmount) / Number(party.listTotal)) *
// //                 100
// //               ).toFixed(2),
// //             )
// //           : 0,
// //       discountReason: party.discountReason,
// //       finalTotal: party.finalTotal,
// //       softPlayMinutes: party.softPlayMinutes,
// //       gameEntitlements: party.gameEntitlements,
// //       status: party.status,
// //       // NEW - open / settled / voided
// //       billingStatus: this.billingStatusOf(party),
// //       settledAt: party.settledAt ?? null,
// //       createdAt: party.createdAt,
// //       // NEW - same flag as listParties' row mapping (see that
// //       // comment): true only while at least one of these cards is
// //       // still a live Game Card, not yet reset back to "customer" by
// //       // decommissionAllCards. Derived here from the actual cards just
// //       // fetched, rather than a second query, since every caller of
// //       // toDetail already has them in hand.
// //       hasCardsToDecommission: cards.some((c) => c.cardType !== "customer"),
// //       cards: cards.map((c) => ({
// //         id: c.id,
// //         rfidUid: c.rfidUid,
// //         status: c.status,
// //         expiresAt: c.expiresAt,
// //       })),
// //     };
// //   }
// // }

// // export default new PartyService();

// // // src/services/party.service.ts
// // import { Op, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import Party from "../db/models/party";
// // import Card from "../db/models/card";
// // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // import Booking from "../db/models/booking";
// // import BookingPayment from "../db/models/bookingPayment";
// // import cashDrawerService from "./cashDrawer.service";
// // import Package from "../db/models/package";
// // import Location from "../db/models/location";
// // import User from "../db/models/user";
// // import Customer from "../db/models/customer";
// // import Device from "../db/models/device";
// // import cardService from "./card.service";
// // import cardRepository from "../repositories/card.repository";
// // import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// // import auditLogService from "./auditLog.service";
// // import {
// //   CreatePartyDTO,
// //   ListPartiesDTO,
// //   AddCardsToPartyDTO,
// //   SetPartyPricingDTO,
// //   RemovePartyCardsDTO,
// // } from "../dto/party.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import { istDayBounds } from "../utils/date.util";
// // import { assertDevicesUsable } from "../utils/deviceAccess.util";

// // // MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// // // writes into a walk-in booking's `notes` field when it auto-creates
// // // one behind the scenes. This is the ONLY way voidParty (below) can
// // // tell "a booking that only ever existed FOR this party, safe to
// // // cancel outright" apart from "a real booking a customer actually
// // // made, never touch it" - there is no boolean flag on Booking for
// // // this (adding one is a schema migration; this marker needed none).
// // const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

// // // NEW - a store manager can discount a party by at most this much on their
// // // own. Anything bigger needs the super admin. Cashiers can't discount at all.
// // const MANAGER_MAX_DISCOUNT_PCT = 10;
// // const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class PartyService {
// //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage parties at your own branch",
// //       );
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // The core of Phase C: creates ONE party record and issues EVERY
// //   // one of its cards in a single call, all inside one transaction -
// //   // if any card fails (a duplicate RFID, say), the whole party is
// //   // rolled back, never left half-issued.
// //   //
// //   // List price vs. final price, explicitly: cards.length x unitPrice
// //   // is the LIST total - what the package/rate actually says N cards
// //   // should cost. finalTotal is what the manager actually agreed with
// //   // the customer. The difference becomes discountAmount, and is only
// //   // ever allowed WITH a reason attached - that reason, and the
// //   // discount's size, are exactly what shows a super admin in the EOD
// //   // report later (Phase D) when a manager gave money off.
// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - who may give how much discount (see MANAGER_MAX_DISCOUNT_PCT).
// //   private assertDiscountAllowed(
// //     creator: CreatorContext,
// //     discountAmount: number,
// //     listTotal: number,
// //   ) {
// //     if (discountAmount <= 0.004) return;
// //     if (creator.role === "tenant_super_admin") return;
// //     if (creator.role === "location_admin") {
// //       const pct = listTotal > 0 ? (discountAmount / listTotal) * 100 : 100;
// //       if (pct > MANAGER_MAX_DISCOUNT_PCT + 0.0001) {
// //         throw new ForbiddenError(
// //           `A manager can give at most ${MANAGER_MAX_DISCOUNT_PCT}% discount (this one is ${pct.toFixed(1)}%). Ask the super admin for a bigger discount.`,
// //         );
// //       }
// //       return;
// //     }
// //     throw new ForbiddenError(
// //       `Only a manager (up to ${MANAGER_MAX_DISCOUNT_PCT}%) or the super admin can give a discount`,
// //     );
// //   }

// //   // NEW - total money received on a party's booking so far.
// //   private async paidOnBooking(
// //     tenantId: string,
// //     bookingId: string | null,
// //     transaction?: Transaction,
// //   ): Promise<number> {
// //     if (!bookingId) return 0;
// //     const rows = await BookingPayment.findAll({
// //       where: { tenantId, bookingId },
// //       attributes: ["amount"],
// //       transaction,
// //     });
// //     return r2(rows.reduce((sum, r) => sum + Number(r.amount), 0));
// //   }

// //   // NEW - the bill can only be changed while the party is open.
// //   private assertOpen(party: Party) {
// //     if (party.status === "voided") {
// //       throw new BadRequestError("This party is voided");
// //     }
// //     if (party.settledAt) {
// //       throw new BadRequestError(
// //         "This party is already settled - the bill is locked and nothing can be added, removed or discounted any more",
// //       );
// //     }
// //   }

// //   // NEW - a card counts as "used" once any of its games was played or a
// //   // soft-play session was started on it. Used cards are never taken off.
// //   private async usedCardIds(
// //     tenantId: string,
// //     cardIds: string[],
// //   ): Promise<Set<string>> {
// //     const used = new Set<string>();
// //     if (!cardIds.length) return used;
// //     const ent = (await sequelize.query(
// //       `SELECT DISTINCT card_id AS id FROM card_game_entitlements
// //         WHERE tenant_id = :tenantId AND card_id IN (:ids) AND plays_used > 0`,
// //       { replacements: { tenantId, ids: cardIds }, type: "SELECT" as any },
// //     )) as any[];
// //     for (const r of ent) used.add(String(r.id));
// //     try {
// //       const sp = (await sequelize.query(
// //         `SELECT DISTINCT card_id AS id FROM soft_play_sessions WHERE card_id IN (:ids)`,
// //         { replacements: { ids: cardIds }, type: "SELECT" as any },
// //       )) as any[];
// //       for (const r of sp) used.add(String(r.id));
// //     } catch {
// //       // soft play isn't installed on every deployment - then nothing is used
// //     }
// //     return used;
// //   }

// //   // NEW - keep the booking's price equal to the party's final total (the same
// //   // rule createParty already follows).
// //   private async syncBookingPrice(
// //     party: Party,
// //     finalTotal: number,
// //     transaction: Transaction,
// //   ) {
// //     if (!party.bookingId) return;
// //     await Booking.update({ price: finalTotal.toFixed(2) } as any, {
// //       where: { id: party.bookingId, tenantId: party.tenantId },
// //       transaction,
// //     });
// //   }

// //   async createParty(creator: CreatorContext, data: CreatePartyDTO) {
// //     this.assertLocationAllowed(creator, data.locationId);

// //     let pkg: Package | null = null;
// //     if (data.packageId) {
// //       pkg = await Package.findOne({
// //         where: { id: data.packageId, tenantId: creator.tenantId },
// //       });
// //       if (!pkg) {
// //         throw new BadRequestError(`Package ${data.packageId} not found`);
// //       }
// //     }

// //     let booking: Booking | null = null;
// //     if (data.bookingId) {
// //       booking = await Booking.findOne({
// //         where: { id: data.bookingId, tenantId: creator.tenantId },
// //       });
// //       if (!booking) {
// //         throw new BadRequestError(`Booking ${data.bookingId} not found`);
// //       }
// //       if (booking.locationId !== data.locationId) {
// //         throw new BadRequestError(
// //           "This booking belongs to a different branch than this party",
// //         );
// //       }
// //       if (booking.status === "cancelled") {
// //         throw new BadRequestError(
// //           "Can't create a party against a cancelled booking",
// //         );
// //       }
// //     }

// //     // NEW - games: use what was sent, else the package's preset games.
// //     const devices =
// //       data.devices && data.devices.length > 0
// //         ? data.devices
// //         : ((pkg?.defaultDevices as any[] | null) ?? []).map((d: any) => ({
// //             deviceId: d.deviceId,
// //             ...(d.maxPlays != null ? { maxPlays: d.maxPlays } : {}),
// //           }));
// //     if (devices.length === 0) {
// //       throw new BadRequestError(
// //         "At least one allowed game is required for a party card (pick games, or choose a package that has games set)",
// //       );
// //     }
// //     // NEW - games may come from any branch the caller is allowed to use
// //     // (super admin: all branches of the tenant).
// //     // Games of a package the caller may use are pre-approved by the super
// //     // admin (this is how a 2-branch package works for a branch manager).
// //     const pkgPreset: string[] =
// //       pkg &&
// //       (creator.role === "tenant_super_admin" ||
// //         creator.locationIds.includes(pkg.locationId))
// //         ? ((pkg.defaultDevices as any[] | null) ?? []).map(
// //             (d: any) => d.deviceId,
// //           )
// //         : [];
// //     await assertDevicesUsable(
// //       creator,
// //       devices.map((d: any) => d.deviceId),
// //       pkgPreset,
// //     );

// //     const cardCount = data.cards.length;
// //     // FIXED - a packageId used to only supply the DEFAULT rate; a
// //     // caller-supplied unitPrice silently overrode it with no check
// //     // that it matched, so a package's real price could be undercut
// //     // (e.g. sent as ₹1 instead of the package's real ₹500) with zero
// //     // discountReason, zero audit trail, and no flag in EOD's
// //     // Discount Breakdown - the exact discount-accounting path this
// //     // schema otherwise enforces everywhere else. Once a package is
// //     // given, its basePrice is now the ONLY source for unitPrice; the
// //     // only way to charge less is finalTotal + a reason, same as
// //     // every other discount in this codebase.
// //     // CHANGED - no rate at all is allowed now (0 = "to be settled later").
// //     const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice ?? 0);
// //     const listTotal = Number((unitPrice * cardCount).toFixed(2));
// //     const finalTotal = data.finalTotal ?? listTotal;

// //     if (finalTotal > listTotal) {
// //       throw new BadRequestError(
// //         `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
// //       );
// //     }
// //     const discountAmount = Number((listTotal - finalTotal).toFixed(2));
// //     if (discountAmount > 0 && !data.discountReason) {
// //       throw new BadRequestError(
// //         `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
// //       );
// //     }
// //     // NEW - manager max 10%, cashier none, super admin any.
// //     this.assertDiscountAllowed(creator, discountAmount, listTotal);
// //     // NEW - the agreed total can't be below what's already been collected on
// //     // this booking (there are no refunds).
// //     if (booking) {
// //       const alreadyPaid = await this.paidOnBooking(
// //         creator.tenantId,
// //         booking.id,
// //       );
// //       if (finalTotal + 0.005 < alreadyPaid) {
// //         throw new BadRequestError(
// //           `₹${alreadyPaid} advance is already collected, but ${cardCount} card(s) come to only ₹${finalTotal}. The party total can't be below the advance - add more cards, ask a manager to raise the rate, or cancel the booking and refund the advance.`,
// //         );
// //       }
// //     }

// //     // Duplicate RFIDs within the same request would otherwise let one
// //     // physical tag silently claim two of the party's "N cards" -
// //     // caught here, before any card is touched, rather than as a
// //     // confusing partial failure mid-transaction.
// //     const rfids = data.cards.map((c) => c.rfidUid);
// //     if (new Set(rfids).size !== rfids.length) {
// //       throw new BadRequestError(
// //         "The same RFID was listed more than once for this party",
// //       );
// //     }

// //     const result = await sequelize.transaction(
// //       async (transaction: Transaction) => {
// //         const party = await Party.create(
// //           {
// //             tenantId: creator.tenantId,
// //             locationId: data.locationId,
// //             bookingId: data.bookingId ?? null,
// //             packageId: data.packageId ?? null,
// //             customerPackageId: data.customerPackageId ?? null,
// //             label: data.label.trim(),
// //             category: data.category,
// //             cardCount,
// //             unitPrice: unitPrice.toFixed(2),
// //             listTotal: listTotal.toFixed(2),
// //             discountAmount: discountAmount.toFixed(2),
// //             discountReason: data.discountReason ?? null,
// //             finalTotal: finalTotal.toFixed(2),
// //             softPlayMinutes: data.softPlayMinutes ?? null,
// //             gameEntitlements: devices,
// //             createdBy: creator.userId,
// //           } as any,
// //           { transaction },
// //         );

// //         const cards: Card[] = [];
// //         for (const c of data.cards) {
// //           const card = await cardService.issueGameCardWithinTransaction(
// //             creator,
// //             {
// //               cardType: "party",
// //               locationId: data.locationId,
// //               rfidUid: c.rfidUid,
// //               devices,
// //               validForMinutes: data.durationMinutes,
// //               partyLabel: data.label.trim(),
// //               customerPackageId: data.customerPackageId,
// //               partyId: party.id,
// //             } as any,
// //             transaction,
// //           );
// //           cards.push(card);
// //         }

// //         // The party's final price is the authoritative, final charge -
// //         // sync it onto the booking so balanceDue (computed as
// //         // booking.price - amountPaid, in booking.service.ts) is
// //         // correct the moment the party is created, without needing a
// //         // separate "edit booking price" step.
// //         if (booking) {
// //           await booking.update({ price: finalTotal.toFixed(2) } as any, {
// //             transaction,
// //           });
// //         }

// //         return { party, cards };
// //       },
// //     );

// //     return this.toDetail(result.party, result.cards);
// //   }

// //   async getParty(creator: CreatorContext, partyId: string) {
// //     const party = await this.findAccessible(creator, partyId);
// //     const cards = await Card.findAll({ where: { partyId: party.id } });
// //     // NEW - the linked booking's status, so the frontend can tell "this
// //     // event is over" (booking completed/cancelled) apart from "this
// //     // party record was a mistake" (party.status === voided) - two
// //     // genuinely different things that used to look identical to the
// //     // UI (addCardsToPartyModal had no way to know the event was
// //     // already over, so it would happily let staff add cards to a
// //     // finished party and only find out from a cryptic 400 on submit).
// //     const booking = party.bookingId
// //       ? await Booking.findOne({
// //           where: { id: party.bookingId, tenantId: creator.tenantId },
// //           attributes: ["id", "status"],
// //         })
// //       : null;
// //     return this.toDetail(party, cards, booking?.status ?? null);
// //   }

// //   async listParties(creator: CreatorContext, filters: ListPartiesDTO) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role === "tenant_super_admin") {
// //       if (filters.locationId) where.locationId = filters.locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (filters.bookingId) where.bookingId = filters.bookingId;
// //     // FIXED - was new Date(`${dateStr}T00:00:00`) with no UTC offset,
// //     // which this codebase's date.util.ts header comment exists
// //     // specifically to warn against: parsed in the SERVER's timezone
// //     // (UTC on Railway), not IST, silently shifting the whole day's
// //     // filter by 5h30m. A party created just after midnight IST could
// //     // be missed when filtering for "today," or wrongly included when
// //     // filtering for "yesterday." Every other report in this codebase
// //     // already uses istDayBounds - this was the one file that didn't.
// //     if (filters.startDate || filters.endDate) {
// //       const { start, end } = istDayBounds(
// //         filters.startDate ?? filters.endDate!,
// //         filters.endDate ?? filters.startDate,
// //       );
// //       where.createdAt = {};
// //       if (filters.startDate) where.createdAt[Op.gte] = start;
// //       if (filters.endDate) where.createdAt[Op.lte] = end;
// //     }

// //     // FIXED - the real cause of GET /parties 500ing every time
// //     // ("You have an error in your SQL syntax ... near ''20''" - a
// //     // LIMIT clause with a quoted string instead of a number). This
// //     // route has no validateRequestQuery/Zod coercion on it (unlike
// //     // POST /parties), so req.query.page/pageSize always arrive as
// //     // STRINGS straight off the URL ("20", not 20). "20" > 0 is still
// //     // true in JS, so the old `filters.pageSize && filters.pageSize >
// //     // 0 ? filters.pageSize : 25` kept the STRING "20" instead of
// //     // falling through to the numeric default - and Sequelize/mysql2
// //     // renders a string `limit` as a quoted literal, which MySQL
// //     // rejects outright. Number(...) here forces a real number before
// //     // it ever reaches Sequelize.
// //     const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
// //     const pageSize =
// //       Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 25;

// //     const { rows, count } = await Party.findAndCountAll({
// //       where,
// //       include: [
// //         { model: Location, attributes: ["id", "name"] },
// //         { model: User, as: "creator", attributes: ["id", "name"] },
// //         // NEW - status only, just enough for the list view to grey out
// //         // "Add Cards" once the event is actually over (booking
// //         // completed/cancelled) without a separate request per row.
// //         { model: Booking, attributes: ["id", "status"], required: false },
// //       ],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     // NEW - one grouped count query for this whole page of parties,
// //     // rather than a per-row lookup, to answer "is there anything LEFT
// //     // to decommission here" without fetching every card's full row.
// //     // A card still counts as "not yet decommissioned" as long as its
// //     // cardType hasn't been reset back to "customer" -
// //     // decommissionGameCard (card.service.ts) is what flips that, and
// //     // decommissionAllCards (below) is what loops it per card - once
// //     // every one of a party's cards has gone through that, this count
// //     // drops to zero and the frontend can stop offering the button
// //     // (same party staff don't need to repeat, and no misleading
// //     // "0 decommissioned" toast if they tried anyway).
// //     const partyIds = rows.map((p: any) => p.id);
// //     const undecommissionedCounts =
// //       partyIds.length > 0
// //         ? await Card.findAll({
// //             where: {
// //               partyId: { [Op.in]: partyIds },
// //               cardType: { [Op.ne]: "customer" },
// //             },
// //             attributes: [
// //               "partyId",
// //               [sequelize.fn("COUNT", sequelize.col("id")), "count"],
// //             ],
// //             group: ["partyId"],
// //             raw: true,
// //           })
// //         : [];
// //     const undecommissionedByParty = new Map<string, number>(
// //       undecommissionedCounts.map((r: any) => [r.partyId, Number(r.count)]),
// //     );

// //     // NEW - when each listed party's cards stop working (latest card expiry),
// //     // so the POS can show "time left" on every running party.
// //     const endRows =
// //       partyIds.length > 0
// //         ? ((await Card.findAll({
// //             where: { partyId: { [Op.in]: partyIds } },
// //             attributes: [
// //               "partyId",
// //               [sequelize.fn("MAX", sequelize.col("expires_at")), "endsAt"],
// //             ],
// //             group: ["partyId"],
// //             raw: true,
// //           })) as any[])
// //         : [];
// //     const endsAtByParty = new Map<string, any>(
// //       endRows.map((r: any) => [r.partyId, r.endsAt]),
// //     );

// //     // NEW - how much has been collected on each listed party's booking.
// //     const bookingIds = rows.map((p: any) => p.bookingId).filter(Boolean);
// //     const paidRows =
// //       bookingIds.length > 0
// //         ? ((await BookingPayment.findAll({
// //             where: {
// //               tenantId: creator.tenantId,
// //               bookingId: { [Op.in]: bookingIds },
// //             },
// //             attributes: [
// //               "bookingId",
// //               [sequelize.fn("SUM", sequelize.col("amount")), "paid"],
// //             ],
// //             group: ["bookingId"],
// //             raw: true,
// //           })) as any[])
// //         : [];
// //     const paidByBooking = new Map<string, number>(
// //       paidRows.map((r: any) => [r.bookingId, Number(r.paid)]),
// //     );

// //     return {
// //       parties: rows.map((p: any) => ({
// //         id: p.id,
// //         label: p.label,
// //         category: p.category,
// //         cardCount: p.cardCount,
// //         listTotal: p.listTotal,
// //         discountAmount: p.discountAmount,
// //         discountReason: p.discountReason,
// //         finalTotal: p.finalTotal,
// //         status: p.status,
// //         // NEW - open/settled/voided + money collected vs still due
// //         billingStatus: this.billingStatusOf(p),
// //         settledAt: p.settledAt ?? null,
// //         bookingId: p.bookingId ?? null,
// //         endsAt: endsAtByParty.get(p.id) ?? null,
// //         // NEW - the party's own per-card rate (POS 'add card' uses it)
// //         unitPrice: Number(p.unitPrice),
// //         amountPaid: r2(paidByBooking.get(p.bookingId) ?? 0),
// //         balanceDue: p.bookingId
// //           ? Math.max(
// //               0,
// //               r2(Number(p.finalTotal) - (paidByBooking.get(p.bookingId) ?? 0)),
// //             )
// //           : 0,
// //         // NEW - "completed"/"cancelled" means the event is over, even
// //         // though the PARTY record itself is still "active" (status
// //         // only ever flips to "voided" for a mistaken entry - two
// //         // different concepts, see getParty's comment).
// //         bookingStatus: p.Booking?.status ?? null,
// //         // NEW - true only while at least one of this party's cards is
// //         // still a live Game Card (not yet reset to "customer"). Once
// //         // decommissionAllCards has gone through every card, this goes
// //         // false and the frontend hides the "Decommission All Cards"
// //         // button instead of leaving it there to be clicked again on
// //         // an already-empty party.
// //         hasCardsToDecommission: (undecommissionedByParty.get(p.id) ?? 0) > 0,
// //         branchName: p.Location?.name ?? null,
// //         createdByName: p.creator?.name ?? null,
// //         createdAt: p.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - adds MORE cards to a party that's already running (e.g. 5
// //   // kids got cards already, 2 more just showed up for the SAME
// //   // birthday party) - without creating a second, disconnected Party
// //   // record. Every new card is issued with the SAME partyId as the
// //   // existing ones (via issueGameCardWithinTransaction's partyId
// //   // param, exactly like createParty uses it above), so its usage -
// //   // device taps, soft play, everything the Game Card Usage Report and
// //   // getParty's own card list already query by partyId - ties back to
// //   // this one party automatically. There is nothing to "link up"
// //   // afterwards; this is the whole point of this endpoint existing.
// //   //
// //   // Two things are deliberately COPIED from the party's own existing,
// //   // still-active cards rather than asked for again in the request:
// //   //   - which games/devices the new cards can play (the party's own
// //   //     gameEntitlements - every card in one party plays the same
// //   //     games, same as createParty's rule)
// //   //   - WHEN the new cards expire - BY DEFAULT they get the party's
// //   //     REMAINING time (an existing active card's expiresAt minus
// //   //     now), not a fresh full duration. A kid who joins an hour into
// //   //     a 2-hour party can't end up with cards valid for a fresh 2
// //   //     hours of their own; they stop when the rest of the party does.
// //   //     Passing data.durationMinutes explicitly OVERRIDES this and
// //   //     gives the new cards their own fresh window instead - staff's
// //   //     call, for whenever that's genuinely what's needed (the event
// //   //     itself ran long, say).
// //   // If every one of the party's existing cards has already expired
// //   // or been decommissioned AND no explicit durationMinutes was given,
// //   // there's nothing to match the new cards' timing against - this
// //   // throws (telling the caller to pass a custom duration, or create a
// //   // fresh party) rather than silently guessing a window.
// //   //
// //   // Pricing: defaults to the party's own existing unitPrice for the
// //   // new cards, ADDED ON TOP of the party's existing cardCount/
// //   // listTotal/finalTotal/discountAmount - same list-vs-final/
// //   // discount-reason accounting createParty enforces, just scoped to
// //   // this top-up batch. A discount reason already on the party is left
// //   // untouched unless THIS batch itself needs one.
// //   // ══════════════════════════════════════════════════════════════
// //   async addCardsToParty(
// //     creator: CreatorContext,
// //     partyId: string,
// //     data: AddCardsToPartyDTO,
// //   ) {
// //     const party = await this.findAccessible(creator, partyId);
// //     if (party.status === "voided") {
// //       throw new BadRequestError(
// //         "This party is voided - create a new party instead of adding cards to it",
// //       );
// //     }
// //     // NEW - a settled party is locked.
// //     this.assertOpen(party);
// //     // NEW - a cashier can't undercut the party's rate for the new cards
// //     // (that would be a discount with no reason / no cap).
// //     if (
// //       creator.role === "cashier" &&
// //       data.unitPrice != null &&
// //       Math.abs(Number(data.unitPrice) - Number(party.unitPrice)) > 0.004
// //     ) {
// //       throw new ForbiddenError(
// //         "Only a manager or the super admin can change the per-card rate",
// //       );
// //     }

// //     // NEW - once the linked booking is completed (or cancelled), the
// //     // event is over - no custom durationMinutes override should be
// //     // able to sneak new cards in after that, which is exactly the
// //     // loophole a "match" vs "custom" duration choice would otherwise
// //     // leave open (match-mode already throws once cards expire, but
// //     // custom-mode has no natural stopping point of its own). Void
// //     // stays available regardless - voiding a party is correcting a
// //     // mistaken record, a different action from issuing new cards for
// //     // a finished event, and the two shouldn't be coupled.
// //     if (party.bookingId) {
// //       const booking = await Booking.findOne({
// //         where: { id: party.bookingId, tenantId: creator.tenantId },
// //         attributes: ["id", "status"],
// //       });
// //       if (
// //         booking &&
// //         (booking.status === "completed" || booking.status === "cancelled")
// //       ) {
// //         throw new BadRequestError(
// //           `This party's booking is already ${booking.status} - the event is over, so no more cards can be added. Decommission the party's cards instead if they need freeing up.`,
// //         );
// //       }
// //     }

// //     const rfids = data.cards.map((c) => c.rfidUid);
// //     if (new Set(rfids).size !== rfids.length) {
// //       throw new BadRequestError(
// //         "The same RFID was listed more than once for this request",
// //       );
// //     }

// //     // Timing: "match" (default - data.durationMinutes omitted) copies
// //     // the REMAINING time off one of the party's own still-active
// //     // cards, via the latest-expiring one as the template. An explicit
// //     // data.durationMinutes instead gives these new cards their OWN
// //     // fresh window, deliberately independent of the rest of the
// //     // party - for when staff genuinely wants that (the event itself
// //     // got extended, say), not just as a default anyone could land on
// //     // by accident.
// //     let validForMinutes: number;
// //     if (data.durationMinutes != null) {
// //       validForMinutes = Math.max(1, Math.round(data.durationMinutes));
// //     } else {
// //       const existingCards = await Card.findAll({
// //         where: { partyId: party.id, status: "active" },
// //         order: [["expiresAt", "DESC"]],
// //       });
// //       const template = existingCards[0];
// //       if (!template) {
// //         throw new BadRequestError(
// //           "None of this party's cards are still active, so there's nothing to match the new cards' timing to - give these new cards a custom duration instead, or create a new party",
// //         );
// //       }
// //       const remainingMs = template.expiresAt
// //         ? new Date(template.expiresAt as any).getTime() - Date.now()
// //         : null;
// //       if (remainingMs == null || remainingMs <= 0) {
// //         throw new BadRequestError(
// //           "This party's cards have already expired - give these new cards a custom duration instead, or create a new party",
// //         );
// //       }
// //       validForMinutes = Math.max(1, Math.round(remainingMs / 60_000));
// //     }

// //     const newCardCount = data.cards.length;
// //     const unitPrice =
// //       data.unitPrice != null ? Number(data.unitPrice) : Number(party.unitPrice);
// //     const listTotalForNew = Number((unitPrice * newCardCount).toFixed(2));
// //     const finalTotalForNew = data.finalTotal ?? listTotalForNew;

// //     if (finalTotalForNew > listTotalForNew) {
// //       throw new BadRequestError(
// //         `The agreed total (₹${finalTotalForNew}) can't be MORE than the list price for these new cards (₹${listTotalForNew}) - adjust the rate or card count instead if more should genuinely be charged.`,
// //       );
// //     }
// //     const discountForNew = Number(
// //       (listTotalForNew - finalTotalForNew).toFixed(2),
// //     );
// //     if (discountForNew > 0 && !data.discountReason) {
// //       throw new BadRequestError(
// //         `A reason is required to discount ₹${discountForNew} off these new cards' list price (₹${listTotalForNew} → ₹${finalTotalForNew}).`,
// //       );
// //     }

// //     // NEW - manager max 10%, cashier none, super admin any.
// //     this.assertDiscountAllowed(creator, discountForNew, listTotalForNew);

// //     const devices = (party.gameEntitlements as any) ?? [];

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       for (const c of data.cards) {
// //         await cardService.issueGameCardWithinTransaction(
// //           creator,
// //           {
// //             cardType: "party",
// //             locationId: party.locationId,
// //             rfidUid: c.rfidUid,
// //             devices,
// //             validForMinutes,
// //             partyLabel: party.label,
// //             customerPackageId: party.customerPackageId ?? undefined,
// //             partyId: party.id,
// //           } as any,
// //           transaction,
// //         );
// //       }

// //       await party.update(
// //         {
// //           cardCount: party.cardCount + newCardCount,
// //           listTotal: (Number(party.listTotal) + listTotalForNew).toFixed(2),
// //           discountAmount: (
// //             Number(party.discountAmount) + discountForNew
// //           ).toFixed(2),
// //           discountReason:
// //             discountForNew > 0 ? data.discountReason : party.discountReason,
// //           finalTotal: (Number(party.finalTotal) + finalTotalForNew).toFixed(2),
// //         } as any,
// //         { transaction },
// //       );
// //       // FIXED - the booking's price used to stay at the OLD total when cards
// //       // were added, so "balance due" never grew with them.
// //       await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
// //     });

// //     const allCards = await Card.findAll({ where: { partyId: party.id } });
// //     return this.toDetail(party, allCards);
// //   }

// //   // Voids a party WITHOUT touching the physical cards themselves -
// //   // they stay exactly as issued (still active, still usable for the
// //   // rest of the event). This only corrects the PARTY RECORD (a
// //   // mistaken entry, a duplicate party created by accident) and its
// //   // card-count/revenue reporting - matching the same isReversed /
// //   // isVoided pattern already used throughout this codebase
// //   // (wallet_transactions, party_card_assignments). If the cards
// //   // themselves genuinely need freeing up, decommissionGameCard
// //   // (card.service.ts) handles that separately, per card.
// //   //
// //   // ══════════════════════════════════════════════════════════════
// //   // FIXED - a confirmed real bug, found while testing: voiding a
// //   // walk-in party used to leave its auto-created Booking (see
// //   // CreatePartyModal.jsx's EOD NOTE) sitting there with status
// //   // "confirmed" forever. That stale booking then collided with
// //   // booking.service.ts's assertNoConflict same-day/same-
// //   // location/overlapping-time check the NEXT time a walk-in party was
// //   // created that day - the exact "This transaction already went
// //   // through..." / 409 error reported after voiding one party and
// //   // trying to create another. Now, voiding a party that has a linked
// //   // booking ALSO cancels that booking - but ONLY when it's safe to:
// //   // the booking's notes carry AUTO_WALKIN_BOOKING_MARKER, meaning it
// //   // was created FOR this party and nothing else ever used it. A real
// //   // booking a customer actually made (picked from the "Linked
// //   // booking" dropdown instead of walk-in) is never touched - only its
// //   // `price` was ever synced by createParty, never its lifecycle.
// //   //
// //   // Money already collected on that booking is NEVER edited on the
// //   // original BookingPayment row - this codebase never does that
// //   // (BookingPayment's own comment: "a payment record is never edited,
// //   // only ever appended"). Instead, exactly like a WalletTransaction
// //   // reversal or a corrected payment tender elsewhere in this
// //   // codebase, an OFFSETTING entry is inserted via
// //   // cashDrawerService.reverseMovementsForSource - the original
// //   // payment stays on record forever (full audit trail of what was
// //   // actually taken), but its effect on the cash drawer's running
// //   // balance and on EOD's party-revenue total is now genuinely
// //   // reversed, not silently left sitting there. See the matching fix
// //   // in eod.service.ts (bookingPayments now excludes a cancelled
// //   // booking's payments from its NET total) - these two fixes are a
// //   // pair, neither is complete without the other.
// //   // ══════════════════════════════════════════════════════════════
// //   async voidParty(creator: CreatorContext, partyId: string, reason: string) {
// //     const party = await this.findAccessible(creator, partyId);
// //     if (party.status === "voided") {
// //       throw new BadRequestError("This party is already voided");
// //     }
// //     // NEW - no refunds, so a settled party can't be voided either. (A test
// //     // party is removed by the super admin with "Remove test party".)
// //     if (party.settledAt) {
// //       throw new BadRequestError(
// //         "This party is settled and locked, so it can't be voided. If it was only a test, the super admin can remove it.",
// //       );
// //     }

// //     let bookingCancelled = false;
// //     let moneyReversed = 0;

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       await party.update(
// //         {
// //           status: "voided",
// //           voidedAt: new Date(),
// //           voidedBy: creator.userId,
// //           voidReason: reason,
// //         } as any,
// //         { transaction },
// //       );
// //       await PartyCardAssignment.update(
// //         {
// //           isVoided: true,
// //           voidedAt: new Date(),
// //           voidedBy: creator.userId,
// //           voidReason: reason,
// //         } as any,
// //         { where: { partyId: party.id, isVoided: false }, transaction },
// //       );

// //       if (party.bookingId) {
// //         const booking = await Booking.findOne({
// //           where: { id: party.bookingId, tenantId: creator.tenantId },
// //           transaction,
// //         });
// //         if (
// //           booking &&
// //           booking.status !== "cancelled" &&
// //           booking.status !== "completed" &&
// //           typeof booking.notes === "string" &&
// //           booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER)
// //         ) {
// //           await booking.update(
// //             {
// //               status: "cancelled",
// //               cancelledBy: creator.userId,
// //               cancelledAt: new Date(),
// //               cancelledReason: `Auto-created for party "${party.label}", which was voided (${reason})`,
// //             } as any,
// //             { transaction },
// //           );
// //           bookingCancelled = true;

// //           const payments = await BookingPayment.findAll({
// //             where: { bookingId: booking.id, tenantId: creator.tenantId },
// //             transaction,
// //           });
// //           moneyReversed = payments.reduce(
// //             (sum, p) => sum + Number(p.amount),
// //             0,
// //           );

// //           // NEW - actually reverse each payment's cash-drawer impact,
// //           // not just report the number. Deferred to AFTER this
// //           // transaction commits via Sequelize's own afterCommit hook -
// //           // the exact same convention cashDrawerHooks.service.ts
// //           // already uses for every other cash-drawer side effect in
// //           // this codebase, so a cash-drawer reversal can never "stick"
// //           // against a party-void that itself got rolled back, and
// //           // this transaction never risks a nested-transaction deadlock
// //           // against cashDrawerService's own internal locking.
// //           const paymentIds = payments.map((p) => p.id);
// //           const voidedBy = creator.userId;
// //           const partyLabel = party.label;
// //           transaction.afterCommit(() => {
// //             for (const paymentId of paymentIds) {
// //               cashDrawerService
// //                 .reverseMovementsForSource(
// //                   "booking_payment",
// //                   paymentId,
// //                   voidedBy,
// //                   `Party "${partyLabel}" voided`,
// //                 )
// //                 .catch((err) =>
// //                   console.error(
// //                     "[Party] Cash drawer reversal after void failed:",
// //                     err,
// //                   ),
// //                 );
// //             }
// //           });
// //         }
// //       }
// //     });

// //     // NEW - a voided party's cards must stop working. Each card is reset on its
// //     // own, so one jammed card never blocks the rest; failures are reported.
// //     const decommission = await this.decommissionAllCards(creator, party.id);

// //     return {
// //       id: party.id,
// //       status: "voided",
// //       decommission,
// //       bookingCancelled,
// //       // >0 only when this party's own auto-created booking is the one
// //       // that got cancelled AND money was actually taken on it - that
// //       // amount's cash-drawer entry (and EOD's party-revenue total) is
// //       // now genuinely reversed, not just flagged. If any of it was
// //       // physically handed over in cash, that part still needs handing
// //       // back to the customer - this fixes the BOOKS, not the drawer.
// //       moneyReversed: Number(moneyReversed.toFixed(2)),
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - the other half of the booking-completion flow: once an
// //   // event is actually over, every card issued FOR that party gets
// //   // reset back to a blank, reusable customer card in one action,
// //   // instead of a manager hunting down and decommissioning each RFID
// //   // one by one from the general card list. This is a convenience
// //   // wrapper, not a new decommission mechanism - each card still goes
// //   // through decommissionGameCard (card.service.ts) exactly as if
// //   // done individually, just looped here.
// //   //
// //   // Deliberately per-card, NOT one shared transaction: decommission-
// //   // GameCard already runs its own transaction per call (it has to -
// //   // it's also reachable standalone, outside any party context), and
// //   // a physical stack of cards being reset has no reason to succeed
// //   // or fail as one atomic unit - if 7 of 8 cards reset fine and the
// //   // 8th is jammed in a reader mid-tap or already reassigned
// //   // elsewhere, the other 7 should stay reset rather than rolling
// //   // back just because one was awkward. Results are collected per
// //   // card so the caller can see exactly which ones failed and why,
// //   // rather than one all-or-nothing error hiding which card was the
// //   // problem.
// //   //
// //   // Already-decommissioned cards (cardType === "customer") are
// //   // skipped up front rather than sent into decommissionGameCard,
// //   // which would otherwise throw on every single one of them - this
// //   // action is meant to be safely repeatable (e.g. called again after
// //   // a partial failure) without that noise.
// //   // ══════════════════════════════════════════════════════════════
// //   async decommissionAllCards(creator: CreatorContext, partyId: string) {
// //     const party = await this.findAccessible(creator, partyId);

// //     const cards = await Card.findAll({
// //       where: { partyId: party.id, cardType: { [Op.ne]: "customer" } },
// //     });

// //     if (cards.length === 0) {
// //       return {
// //         id: party.id,
// //         decommissioned: 0,
// //         failed: [] as { cardId: string; rfidUid: string; error: string }[],
// //       };
// //     }

// //     const failed: { cardId: string; rfidUid: string; error: string }[] = [];
// //     let decommissioned = 0;

// //     for (const card of cards) {
// //       try {
// //         await cardService.decommissionGameCard(creator, card.id);
// //         decommissioned += 1;
// //       } catch (err: any) {
// //         failed.push({
// //           cardId: card.id,
// //           rfidUid: card.rfidUid,
// //           error: err?.message ?? "Unknown error",
// //         });
// //       }
// //     }

// //     return { id: party.id, decommissioned, failed };
// //   }

// //   // ---------------------------------------------------------------------
// //   // NEW - open bill: see / change / settle a party's amount
// //   // ---------------------------------------------------------------------

// //   private billingStatusOf(party: Party): "open" | "settled" | "voided" {
// //     if (party.status === "voided") return "voided";
// //     return party.settledAt ? "settled" : "open";
// //   }

// //   private maxDiscountPctFor(role: string): number {
// //     if (role === "tenant_super_admin") return 100;
// //     if (role === "location_admin") return MANAGER_MAX_DISCOUNT_PCT;
// //     return 0;
// //   }

// //   // NEW - audit trail for printed bills. Every bill / test print / reprint
// //   // made from the POS leaves one entry ("Audit log" screen, action "export"),
// //   // so a test print can never be mistaken for a real bill later. Read-only on
// //   // the party itself; a failed audit write never blocks the print.
// //   async logBillPrint(
// //     creator: CreatorContext,
// //     partyId: string,
// //     input: {
// //       mode?: string;
// //       maskedCards?: boolean;
// //       detail?: string;
// //       combinedWith?: string[];
// //     },
// //   ) {
// //     const party = await this.findAccessible(creator, partyId);
// //     const mode = ["bill", "test", "reprint"].includes(String(input.mode))
// //       ? String(input.mode)
// //       : "bill";
// //     const detail = ["compact", "standard", "full"].includes(
// //       String(input.detail),
// //     )
// //       ? String(input.detail)
// //       : "standard";
// //     const actor = await User.findOne({
// //       where: { id: creator.userId },
// //       attributes: ["name"],
// //     });
// //     const label =
// //       mode === "test" ? "TEST print" : mode === "reprint" ? "Reprint" : "Print";
// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       locationId: party.locationId,
// //       actorId: creator.userId,
// //       actorName: actor?.name ?? null,
// //       actorRole: creator.role,
// //       action: "export",
// //       entityType: "party",
// //       entityId: party.id,
// //       summary:
// //         `${label} of party bill "${party.label}" (${this.billingStatusOf(party)}, ${
// //           input.maskedCards === false ? "full" : "masked"
// //         } card numbers)`.slice(0, 300),
// //       meta: {
// //         event: "party_bill_printed",
// //         mode,
// //         isTest: mode === "test",
// //         maskedCards: input.maskedCards !== false,
// //         detail,
// //         billingStatus: this.billingStatusOf(party),
// //         finalTotal: Number(party.finalTotal),
// //         cardCount: party.cardCount,
// //         combinedWith: Array.isArray(input.combinedWith)
// //           ? input.combinedWith.filter((x) => typeof x === "string").slice(0, 10)
// //           : [],
// //       },
// //     });
// //     return { logged: true, mode };
// //   }

// //   // Everything the "Settle party" screen needs in one call.
// //   async getBill(creator: CreatorContext, partyId: string) {
// //     const party = await this.findAccessible(creator, partyId);

// //     const payments = party.bookingId
// //       ? await BookingPayment.findAll({
// //           where: { tenantId: creator.tenantId, bookingId: party.bookingId },
// //           include: [
// //             {
// //               model: User,
// //               as: "RecordedByUser",
// //               attributes: ["name"],
// //               required: false,
// //             },
// //           ],
// //           order: [["createdAt", "ASC"]],
// //         })
// //       : [];
// //     const amountPaid = r2(payments.reduce((s, p) => s + Number(p.amount), 0));
// //     const finalTotal = Number(party.finalTotal);
// //     const listTotal = Number(party.listTotal);
// //     const discountAmount = Number(party.discountAmount);

// //     const cards = await Card.findAll({
// //       where: { tenantId: creator.tenantId, partyId: party.id },
// //     });
// //     const used = await this.usedCardIds(
// //       creator.tenantId,
// //       cards.map((c) => c.id),
// //     );
// //     const billingStatus = this.billingStatusOf(party);
// //     const balanceDue = Math.max(0, r2(finalTotal - amountPaid));

// //     // NEW - everything a PRINTED bill needs, on top of the money figures:
// //     // who the guest is, when the event is, who opened it, and for every
// //     // card how many plays it made and when (so the bill can list card
// //     // numbers with their timings). Read-only; nothing here changes the
// //     // existing fields below.
// //     const [booking, creatorUser] = await Promise.all([
// //       party.bookingId
// //         ? Booking.findOne({
// //             where: { id: party.bookingId, tenantId: creator.tenantId },
// //             attributes: [
// //               "guestName",
// //               "guestPhone",
// //               "customerId",
// //               "eventDate",
// //               "startTime",
// //               "durationHours",
// //             ],
// //           })
// //         : null,
// //       party.createdBy
// //         ? User.findOne({
// //             where: { id: party.createdBy },
// //             attributes: ["name"],
// //           })
// //         : null,
// //     ]);
// //     let guestName = booking?.guestName ?? null;
// //     let guestPhone = booking?.guestPhone ?? null;
// //     if ((!guestName || !guestPhone) && booking?.customerId) {
// //       const cu = await Customer.findOne({
// //         where: { id: booking.customerId, tenantId: creator.tenantId },
// //         attributes: ["name", "phone"],
// //       });
// //       guestName = guestName || cu?.name || null;
// //       guestPhone = guestPhone || cu?.phone || null;
// //     }
// //     // Every card this party ever issued - also the ones already decommissioned
// //     // (those no longer sit on the party, but they belong on its bill).
// //     const assignsAll = await PartyCardAssignment.findAll({
// //       where: { tenantId: creator.tenantId, partyId: party.id },
// //       attributes: ["cardId", "rfidUid", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const issuedBy = new Map<string, Date>();
// //     const rfidOf = new Map<string, string>();
// //     for (const a of assignsAll) {
// //       if (!issuedBy.has(a.cardId)) issuedBy.set(a.cardId, a.createdAt);
// //       rfidOf.set(a.cardId, a.rfidUid);
// //     }
// //     for (const c of cards) rfidOf.set(c.id, c.rfidUid);
// //     const allCardIds = [
// //       ...new Set([...cards.map((c) => c.id), ...rfidOf.keys()]),
// //     ];
// //     // plays made on these cards since THIS party was opened (a party card is
// //     // reused for later parties, so older plays must not be counted).
// //     // Grouped per card AND per game so the bill can show both.
// //     const playRows = allCardIds.length
// //       ? ((await sequelize.query(
// //           `SELECT card_id AS cardId, device_id AS deviceId, COUNT(*) AS plays,
// //                   MIN(created_at) AS firstAt, MAX(created_at) AS lastAt
// //              FROM wallet_transactions
// //             WHERE tenant_id = :tenantId AND type = 'deduct'
// //               AND device_id IS NOT NULL AND card_id IN (:ids)
// //               AND created_at >= :since
// //               AND (is_reversed = 0 OR is_reversed IS NULL)
// //             GROUP BY card_id, device_id`,
// //           {
// //             replacements: {
// //               tenantId: creator.tenantId,
// //               ids: allCardIds,
// //               // explicit UTC string - a raw Date in `replacements` is
// //               // formatted in the server's local zone, DB stores UTC
// //               since: new Date(party.createdAt)
// //                 .toISOString()
// //                 .slice(0, 19)
// //                 .replace("T", " "),
// //             },
// //             type: "SELECT" as any,
// //           },
// //         )) as any[])
// //       : [];
// //     const asTime = (v: any) => new Date(v).getTime();
// //     // per card
// //     const cardAgg = new Map<
// //       string,
// //       { plays: number; firstAt: any; lastAt: any; games: Map<string, number> }
// //     >();
// //     // per game
// //     const gameAgg = new Map<string, { plays: number; cards: Set<string> }>();
// //     for (const r of playRows) {
// //       const cid = String(r.cardId);
// //       const did = String(r.deviceId);
// //       const n = Number(r.plays);
// //       const c = cardAgg.get(cid) ?? {
// //         plays: 0,
// //         firstAt: r.firstAt,
// //         lastAt: r.lastAt,
// //         games: new Map<string, number>(),
// //       };
// //       c.plays += n;
// //       if (asTime(r.firstAt) < asTime(c.firstAt)) c.firstAt = r.firstAt;
// //       if (asTime(r.lastAt) > asTime(c.lastAt)) c.lastAt = r.lastAt;
// //       c.games.set(did, (c.games.get(did) ?? 0) + n);
// //       cardAgg.set(cid, c);
// //       const g = gameAgg.get(did) ?? { plays: 0, cards: new Set<string>() };
// //       g.plays += n;
// //       g.cards.add(cid);
// //       gameAgg.set(did, g);
// //     }
// //     const onParty = new Set(cards.map((c) => c.id));

// //     // Games of this party: what the party was set up with (unlimited, or N
// //     // plays per card) plus any game a card actually played.
// //     const partyGames: { deviceId: string; maxPlays: number | null }[] = (
// //       ((party.gameEntitlements as any[]) ?? []) as any[]
// //     )
// //       .filter((g) => g && g.deviceId)
// //       .map((g) => ({
// //         deviceId: String(g.deviceId),
// //         maxPlays: g.maxPlays != null ? Number(g.maxPlays) : null,
// //       }));
// //     const gameIds = [
// //       ...new Set([...partyGames.map((g) => g.deviceId), ...gameAgg.keys()]),
// //     ];
// //     const deviceRows = gameIds.length
// //       ? await Device.findAll({
// //           where: { id: gameIds, tenantId: creator.tenantId },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const deviceName = new Map<string, string>(
// //       deviceRows.map((d) => [d.id, d.name]),
// //     );
// //     const games = gameIds
// //       .map((id) => {
// //         const cfg = partyGames.find((g) => g.deviceId === id);
// //         const agg = gameAgg.get(id);
// //         return {
// //           deviceId: id,
// //           name: deviceName.get(id) ?? "Game",
// //           // included in the package? (false = played but not in the preset)
// //           included: !!cfg,
// //           unlimited: cfg ? cfg.maxPlays == null : false,
// //           maxPlays: cfg ? cfg.maxPlays : null, // per card; null = unlimited
// //           plays: agg?.plays ?? 0,
// //           cardsPlayed: agg ? agg.cards.size : 0,
// //         };
// //       })
// //       .sort((a, b) => a.name.localeCompare(b.name));

// //     const billCards = allCardIds
// //       .map((id) => {
// //         const pl = cardAgg.get(id);
// //         return {
// //           id,
// //           rfidUid: rfidOf.get(id) ?? "",
// //           issuedAt: issuedBy.get(id) ?? null,
// //           plays: pl ? pl.plays : 0,
// //           firstPlayAt: pl ? pl.firstAt : null,
// //           lastPlayAt: pl ? pl.lastAt : null,
// //           stillOnParty: onParty.has(id),
// //           // plays of this card per game (only games it actually played)
// //           gamePlays: pl
// //             ? [...pl.games.entries()].map(([deviceId, n]) => ({
// //                 deviceId,
// //                 name: deviceName.get(deviceId) ?? "Game",
// //                 plays: n,
// //               }))
// //             : [],
// //         };
// //       })
// //       .sort((a, b) => String(a.rfidUid).localeCompare(String(b.rfidUid)));
// //     let allPlays = 0;
// //     let firstMs = Infinity;
// //     let lastMs = -Infinity;
// //     for (const c of cardAgg.values()) {
// //       allPlays += c.plays;
// //       firstMs = Math.min(firstMs, asTime(c.firstAt));
// //       lastMs = Math.max(lastMs, asTime(c.lastAt));
// //     }
// //     const firstPlayAt = cardAgg.size ? new Date(firstMs) : null;
// //     const lastPlayAt = cardAgg.size ? new Date(lastMs) : null;

// //     return {
// //       id: party.id,
// //       label: party.label,
// //       // NEW - for the printed bill
// //       locationId: party.locationId,
// //       category: party.category,
// //       createdAt: party.createdAt,
// //       createdByName: creatorUser?.name ?? null,
// //       guestName,
// //       guestPhone,
// //       eventDate: booking?.eventDate ?? null,
// //       startTime: booking?.startTime ?? null,
// //       durationHours: booking ? Number(booking.durationHours) : null,
// //       totalPlays: allPlays,
// //       firstPlayAt,
// //       lastPlayAt,
// //       bookingId: party.bookingId,
// //       billingStatus,
// //       settledAt: party.settledAt ?? null,
// //       cardCount: party.cardCount,
// //       unitPrice: Number(party.unitPrice),
// //       listTotal,
// //       discountAmount,
// //       discountPct: listTotal > 0 ? r2((discountAmount / listTotal) * 100) : 0,
// //       discountReason: party.discountReason,
// //       finalTotal,
// //       amountPaid,
// //       balanceDue,
// //       canEdit: billingStatus === "open",
// //       canSettle:
// //         billingStatus === "open" &&
// //         (!party.bookingId || amountPaid + 0.005 >= finalTotal),
// //       maxDiscountPct: this.maxDiscountPctFor(creator.role),
// //       payments: payments.map((p: any) => ({
// //         id: p.id,
// //         amount: Number(p.amount),
// //         tender: p.tender,
// //         notes: p.notes,
// //         createdAt: p.createdAt,
// //         recordedByName: p.RecordedByUser?.name ?? null,
// //       })),
// //       cards: cards.map((c) => ({
// //         id: c.id,
// //         rfidUid: c.rfidUid,
// //         status: c.status,
// //         used: used.has(c.id),
// //       })),
// //       // NEW - every card of this party (incl. decommissioned ones) with its
// //       // plays and first/last tap - the card list of the printed bill
// //       billCards,
// //       games,
// //     };
// //   }

// //   // Change the rate and/or discount of an OPEN party (this is what you do at
// //   // the end of the party, once the discount is finally agreed).
// //   async setPricing(
// //     creator: CreatorContext,
// //     partyId: string,
// //     data: SetPartyPricingDTO,
// //   ) {
// //     // NEW - changing the rate is a price decision (a lower rate = a hidden
// //     // discount), so it is manager / super admin only, not just the route.
// //     if (creator.role === "cashier") {
// //       throw new ForbiddenError(
// //         "Only a manager or the super admin can change the rate or discount",
// //       );
// //     }
// //     const party = await this.findAccessible(creator, partyId);
// //     this.assertOpen(party);

// //     const oldList = Number(party.listTotal);
// //     const oldDiscount = Number(party.discountAmount);
// //     const oldFinal = Number(party.finalTotal);
// //     const oldUnit = Number(party.unitPrice);

// //     const unitPrice = data.unitPrice != null ? data.unitPrice : oldUnit;
// //     const listTotal =
// //       data.unitPrice != null ? r2(unitPrice * party.cardCount) : oldList;

// //     let discountAmount: number;
// //     if (data.discountAmount != null) {
// //       discountAmount = r2(data.discountAmount);
// //     } else if (data.discountPercent != null) {
// //       discountAmount = r2((listTotal * data.discountPercent) / 100);
// //     } else {
// //       // only the rate changed - keep the same discount PERCENT
// //       const oldPct = oldList > 0 ? oldDiscount / oldList : 0;
// //       discountAmount = r2(listTotal * oldPct);
// //     }
// //     if (discountAmount > listTotal + 0.004) {
// //       throw new BadRequestError(
// //         `The discount (₹${discountAmount}) can't be more than the list price (₹${listTotal})`,
// //       );
// //     }
// //     const reason =
// //       discountAmount > 0.004
// //         ? (data.discountReason ?? party.discountReason ?? null)
// //         : null;
// //     if (discountAmount > 0.004 && !reason) {
// //       throw new BadRequestError(
// //         `A reason is required to discount ₹${discountAmount} off ₹${listTotal}`,
// //       );
// //     }
// //     this.assertDiscountAllowed(creator, discountAmount, listTotal);

// //     const finalTotal = r2(listTotal - discountAmount);
// //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// //     if (finalTotal + 0.005 < paid) {
// //       throw new BadRequestError(
// //         `₹${paid} has already been collected, so the party total can't go below that (this would be ₹${finalTotal}). There are no refunds.`,
// //       );
// //     }

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       await party.update(
// //         {
// //           unitPrice: unitPrice.toFixed(2),
// //           listTotal: listTotal.toFixed(2),
// //           discountAmount: discountAmount.toFixed(2),
// //           discountReason: reason,
// //           finalTotal: finalTotal.toFixed(2),
// //         } as any,
// //         { transaction },
// //       );
// //       await this.syncBookingPrice(party, finalTotal, transaction);
// //     });

// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       locationId: party.locationId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action: "update",
// //       entityType: "party",
// //       entityId: party.id,
// //       summary:
// //         `Party "${party.label}" bill changed: ₹${oldFinal} → ₹${finalTotal} (discount ₹${discountAmount})`.slice(
// //           0,
// //           300,
// //         ),
// //       meta: {
// //         event: "party_pricing_changed",
// //         before: {
// //           unitPrice: oldUnit,
// //           listTotal: oldList,
// //           discountAmount: oldDiscount,
// //           finalTotal: oldFinal,
// //         },
// //         after: { unitPrice, listTotal, discountAmount, finalTotal },
// //         reason,
// //       },
// //     });

// //     return this.getBill(creator, partyId);
// //   }

// //   // Take UNUSED cards off an open party. They go back to being plain cards and
// //   // the bill drops by the same number of cards (same discount percent).
// //   async removeCards(
// //     creator: CreatorContext,
// //     partyId: string,
// //     data: RemovePartyCardsDTO,
// //   ) {
// //     const party = await this.findAccessible(creator, partyId);
// //     this.assertOpen(party);

// //     const ids = Array.from(new Set(data.cardIds));
// //     const cards = await Card.findAll({
// //       where: {
// //         id: { [Op.in]: ids },
// //         tenantId: creator.tenantId,
// //         partyId: party.id,
// //       },
// //     });
// //     if (cards.length !== ids.length) {
// //       throw new BadRequestError(
// //         "Some of the selected cards don't belong to this party (or were already taken off)",
// //       );
// //     }
// //     const used = await this.usedCardIds(
// //       creator.tenantId,
// //       cards.map((c) => c.id),
// //     );
// //     if (used.size > 0) {
// //       const names = cards
// //         .filter((c) => used.has(c.id))
// //         .map((c) => c.rfidUid)
// //         .join(", ");
// //       throw new BadRequestError(
// //         `These cards were already used, so they can't be removed: ${names}. After the party is over, decommission them instead.`,
// //       );
// //     }
// //     const n = cards.length;
// //     if (party.cardCount - n < 1) {
// //       throw new BadRequestError(
// //         "A party must keep at least one card. To cancel the whole party use Void.",
// //       );
// //     }

// //     const oldList = Number(party.listTotal);
// //     const oldDiscount = Number(party.discountAmount);
// //     const oldFinal = Number(party.finalTotal);
// //     const unit = Number(party.unitPrice);
// //     const newList = Math.max(0, r2(oldList - n * unit));
// //     const pct = oldList > 0 ? oldDiscount / oldList : 0;
// //     const newDiscount = r2(newList * pct);
// //     const newFinal = r2(newList - newDiscount);
// //     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// //     if (newFinal + 0.005 < paid) {
// //       throw new BadRequestError(
// //         `₹${paid} has already been collected, so removing these cards would take the bill to ₹${newFinal} - below what was paid. There are no refunds, so keep the cards or adjust the discount first.`,
// //       );
// //     }

// //     await sequelize.transaction(async (transaction: Transaction) => {
// //       for (const card of cards) {
// //         await cardGameEntitlementRepository.deactivateAllForCard(
// //           creator.tenantId,
// //           card.id,
// //           transaction,
// //         );
// //         await cardRepository.updateForTenant(
// //           creator.tenantId,
// //           card.id,
// //           {
// //             cardType: "customer",
// //             status: "unassigned",
// //             partyLabel: null,
// //             expiresAt: null,
// //             customerPackageId: null,
// //             partyId: null,
// //             assignedAt: null,
// //           } as any,
// //           { transaction },
// //         );
// //       }
// //       await PartyCardAssignment.update(
// //         {
// //           isVoided: true,
// //           voidedAt: new Date(),
// //           voidedBy: creator.userId,
// //           voidReason: "Removed from party before use",
// //         } as any,
// //         {
// //           where: {
// //             partyId: party.id,
// //             cardId: { [Op.in]: cards.map((c) => c.id) },
// //             isVoided: false,
// //           },
// //           transaction,
// //         },
// //       );
// //       await party.update(
// //         {
// //           cardCount: party.cardCount - n,
// //           listTotal: newList.toFixed(2),
// //           discountAmount: newDiscount.toFixed(2),
// //           discountReason: newDiscount > 0.004 ? party.discountReason : null,
// //           finalTotal: newFinal.toFixed(2),
// //         } as any,
// //         { transaction },
// //       );
// //       await this.syncBookingPrice(party, newFinal, transaction);
// //     });

// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       locationId: party.locationId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action: "update",
// //       entityType: "party",
// //       entityId: party.id,
// //       summary:
// //         `Party "${party.label}": ${n} unused card(s) removed, bill ₹${oldFinal} → ₹${newFinal}`.slice(
// //           0,
// //           300,
// //         ),
// //       meta: {
// //         event: "party_cards_removed",
// //         cardIds: cards.map((c) => c.id),
// //         rfidUids: cards.map((c) => c.rfidUid),
// //         before: {
// //           cardCount: party.cardCount + n,
// //           listTotal: oldList,
// //           finalTotal: oldFinal,
// //         },
// //         after: {
// //           cardCount: party.cardCount,
// //           listTotal: newList,
// //           finalTotal: newFinal,
// //         },
// //       },
// //     });

// //     return this.getBill(creator, partyId);
// //   }

// //   // Lock the bill. Only possible once everything has been paid.
// //   async settleParty(creator: CreatorContext, partyId: string) {
// //     const party = await this.findAccessible(creator, partyId);
// //     this.assertOpen(party);

// //     // NEW - a cashier can't close a free (Rs 0) bill; a manager must set the
// //     // rate or knowingly mark it complimentary.
// //     if (creator.role === "cashier" && Number(party.finalTotal) <= 0) {
// //       throw new ForbiddenError(
// //         "This bill is Rs 0 - ask a manager to set the rate (or approve it as complimentary) before settling",
// //       );
// //     }

// //     if (party.bookingId) {
// //       const booking = await Booking.findOne({
// //         where: { id: party.bookingId, tenantId: creator.tenantId },
// //         attributes: ["id", "status"],
// //       });
// //       if (booking?.status === "cancelled") {
// //         throw new BadRequestError(
// //           "This party's booking is cancelled, so it can't be settled",
// //         );
// //       }
// //       const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
// //       const finalTotal = Number(party.finalTotal);
// //       if (paid + 0.005 < finalTotal) {
// //         throw new BadRequestError(
// //           `₹${r2(finalTotal - paid)} is still due (bill ₹${finalTotal}, paid ₹${paid}). Collect it first, then settle.`,
// //         );
// //       }
// //     }

// //     await party.update({
// //       settledAt: new Date(),
// //       settledBy: creator.userId,
// //     } as any);

// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       locationId: party.locationId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action: "update",
// //       entityType: "party",
// //       entityId: party.id,
// //       summary: `Party "${party.label}" settled at ₹${party.finalTotal}`.slice(
// //         0,
// //         300,
// //       ),
// //       meta: {
// //         event: "party_settled",
// //         finalTotal: Number(party.finalTotal),
// //         cardCount: party.cardCount,
// //       },
// //     });

// //     // NEW - the event is over and paid for: switch every party card off.
// //     const decommission = await this.decommissionAllCards(creator, partyId);

// //     const bill: any = await this.getBill(creator, partyId);
// //     bill.decommission = decommission;
// //     return bill;
// //   }

// //   private async findAccessible(creator: CreatorContext, partyId: string) {
// //     const party = await Party.findOne({
// //       where: { id: partyId, tenantId: creator.tenantId },
// //     });
// //     if (!party) {
// //       throw new NotFoundError("Party not found");
// //     }
// //     this.assertLocationAllowed(creator, party.locationId);
// //     return party;
// //   }

// //   private toDetail(
// //     party: Party,
// //     cards: Card[],
// //     bookingStatus: string | null = null,
// //   ) {
// //     return {
// //       id: party.id,
// //       locationId: party.locationId,
// //       bookingId: party.bookingId,
// //       // NEW - lets the frontend tell "this event is actually over"
// //       // (the booking is completed/cancelled) apart from "this party
// //       // record was voided" - different concepts, see getParty's
// //       // comment. null when there's no linked booking at all.
// //       bookingStatus,
// //       packageId: party.packageId,
// //       customerPackageId: party.customerPackageId,
// //       label: party.label,
// //       category: party.category,
// //       cardCount: party.cardCount,
// //       unitPrice: party.unitPrice,
// //       listTotal: party.listTotal,
// //       discountAmount: party.discountAmount,
// //       discountPct:
// //         Number(party.listTotal) > 0
// //           ? Number(
// //               (
// //                 (Number(party.discountAmount) / Number(party.listTotal)) *
// //                 100
// //               ).toFixed(2),
// //             )
// //           : 0,
// //       discountReason: party.discountReason,
// //       finalTotal: party.finalTotal,
// //       softPlayMinutes: party.softPlayMinutes,
// //       gameEntitlements: party.gameEntitlements,
// //       status: party.status,
// //       // NEW - open / settled / voided
// //       billingStatus: this.billingStatusOf(party),
// //       settledAt: party.settledAt ?? null,
// //       createdAt: party.createdAt,
// //       // NEW - same flag as listParties' row mapping (see that
// //       // comment): true only while at least one of these cards is
// //       // still a live Game Card, not yet reset back to "customer" by
// //       // decommissionAllCards. Derived here from the actual cards just
// //       // fetched, rather than a second query, since every caller of
// //       // toDetail already has them in hand.
// //       hasCardsToDecommission: cards.some((c) => c.cardType !== "customer"),
// //       cards: cards.map((c) => ({
// //         id: c.id,
// //         rfidUid: c.rfidUid,
// //         status: c.status,
// //         expiresAt: c.expiresAt,
// //       })),
// //     };
// //   }
// // }

// // export default new PartyService();

// // src/services/party.service.ts
// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Party from "../db/models/party";
// import Card from "../db/models/card";
// import PartyCardAssignment from "../db/models/partyCardAssignment";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import cashDrawerService from "./cashDrawer.service";
// import Package from "../db/models/package";
// import Location from "../db/models/location";
// import User from "../db/models/user";
// import Customer from "../db/models/customer";
// import Device from "../db/models/device";
// import cardService from "./card.service";
// import cardRepository from "../repositories/card.repository";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// import auditLogService from "./auditLog.service";
// import {
//   CreatePartyDTO,
//   ListPartiesDTO,
//   AddCardsToPartyDTO,
//   SetPartyPricingDTO,
//   RemovePartyCardsDTO,
// } from "../dto/party.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   refundAllNetInTx,
//   refundAmountInTx,
//   netPaidOnBooking,
// } from "./bookingRefund.service";
// import PartyCharge from "../db/models/partyCharge";
// import Tenant from "../db/models/tenant";
// import { istDayBounds } from "../utils/date.util";
// import { assertDevicesUsable } from "../utils/deviceAccess.util";
// import { isBranchScopedAdmin } from "../constants/roles.registry";

// // MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// // writes into a walk-in booking's `notes` field when it auto-creates
// // one behind the scenes. This is the ONLY way voidParty (below) can
// // tell "a booking that only ever existed FOR this party, safe to
// // cancel outright" apart from "a real booking a customer actually
// // made, never touch it" - there is no boolean flag on Booking for
// // this (adding one is a schema migration; this marker needed none).
// const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

// // NEW - a store manager can discount a party by at most this much on their
// // own. Anything bigger needs the super admin. Cashiers can't discount at all.
// const MANAGER_MAX_DISCOUNT_PCT = 10;
// // Phase 2 - a branch manager can let go of up to this much (in total) on one
// // party's charges; above it only the owner can waive.
// const MANAGER_MAX_WAIVE_RS = 500;
// const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class PartyService {
//   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage parties at your own branch",
//       );
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // The core of Phase C: creates ONE party record and issues EVERY
//   // one of its cards in a single call, all inside one transaction -
//   // if any card fails (a duplicate RFID, say), the whole party is
//   // rolled back, never left half-issued.
//   //
//   // List price vs. final price, explicitly: cards.length x unitPrice
//   // is the LIST total - what the package/rate actually says N cards
//   // should cost. finalTotal is what the manager actually agreed with
//   // the customer. The difference becomes discountAmount, and is only
//   // ever allowed WITH a reason attached - that reason, and the
//   // discount's size, are exactly what shows a super admin in the EOD
//   // report later (Phase D) when a manager gave money off.
//   // ══════════════════════════════════════════════════════════════
//   // NEW - who may give how much discount (see MANAGER_MAX_DISCOUNT_PCT).
//   private assertDiscountAllowed(
//     creator: CreatorContext,
//     discountAmount: number,
//     listTotal: number,
//   ) {
//     if (discountAmount <= 0.004) return;
//     if (creator.role === "tenant_super_admin") return;
//     if (isBranchScopedAdmin(creator.role)) {
//       const pct = listTotal > 0 ? (discountAmount / listTotal) * 100 : 100;
//       if (pct > MANAGER_MAX_DISCOUNT_PCT + 0.0001) {
//         throw new ForbiddenError(
//           `A manager can give at most ${MANAGER_MAX_DISCOUNT_PCT}% discount (this one is ${pct.toFixed(1)}%). Ask the super admin for a bigger discount.`,
//         );
//       }
//       return;
//     }
//     throw new ForbiddenError(
//       `Only a manager (up to ${MANAGER_MAX_DISCOUNT_PCT}%) or the super admin can give a discount`,
//     );
//   }

//   // NEW - total money received on a party's booking so far.
//   private async paidOnBooking(
//     tenantId: string,
//     bookingId: string | null,
//     transaction?: Transaction,
//   ): Promise<number> {
//     if (!bookingId) return 0;
//     const rows = await BookingPayment.findAll({
//       where: { tenantId, bookingId },
//       attributes: ["amount"],
//       transaction,
//     });
//     return r2(rows.reduce((sum, r) => sum + Number(r.amount), 0));
//   }

//   // NEW - the bill can only be changed while the party is open.
//   private assertOpen(party: Party) {
//     if (party.status === "voided") {
//       throw new BadRequestError("This party is voided");
//     }
//     if (party.settledAt) {
//       throw new BadRequestError(
//         "This party is already settled - the bill is locked and nothing can be added, removed or discounted any more",
//       );
//     }
//   }

//   // NEW - a card counts as "used" once any of its games was played or a
//   // soft-play session was started on it. Used cards are never taken off.
//   private async usedCardIds(
//     tenantId: string,
//     cardIds: string[],
//   ): Promise<Set<string>> {
//     const used = new Set<string>();
//     if (!cardIds.length) return used;
//     const ent = (await sequelize.query(
//       `SELECT DISTINCT card_id AS id FROM card_game_entitlements
//         WHERE tenant_id = :tenantId AND card_id IN (:ids) AND plays_used > 0`,
//       { replacements: { tenantId, ids: cardIds }, type: "SELECT" as any },
//     )) as any[];
//     for (const r of ent) used.add(String(r.id));
//     try {
//       const sp = (await sequelize.query(
//         `SELECT DISTINCT card_id AS id FROM soft_play_sessions WHERE card_id IN (:ids)`,
//         { replacements: { ids: cardIds }, type: "SELECT" as any },
//       )) as any[];
//       for (const r of sp) used.add(String(r.id));
//     } catch {
//       // soft play isn't installed on every deployment - then nothing is used
//     }
//     return used;
//   }

//   // NEW - keep the booking's price equal to the party's final total (the same
//   // rule createParty already follows).
//   // Phase 2 - the extra charges (missing-card fee, extras, net of waive).
//   private async chargesOf(
//     tenantId: string,
//     partyId: string,
//     transaction?: Transaction,
//   ) {
//     const rows = await PartyCharge.findAll({
//       where: { tenantId, partyId },
//       order: [["createdAt", "ASC"]],
//       transaction,
//     });
//     let gross = 0;
//     let waived = 0;
//     for (const c of rows) {
//       gross += Number(c.amount);
//       waived += Number(c.waivedAmount);
//     }
//     return {
//       rows,
//       gross: r2(gross),
//       waived: r2(waived),
//       net: r2(gross - waived),
//     };
//   }

//   // the booking's price = cards total + extra charges (net of waive)
//   private async syncBookingPrice(
//     party: Party,
//     finalTotal: number,
//     transaction: Transaction,
//   ) {
//     if (!party.bookingId) return;
//     const ch = await this.chargesOf(party.tenantId, party.id, transaction);
//     finalTotal = r2(finalTotal + ch.net);
//     await Booking.update({ price: finalTotal.toFixed(2) } as any, {
//       where: { id: party.bookingId, tenantId: party.tenantId },
//       transaction,
//     });
//   }

//   async createParty(creator: CreatorContext, data: CreatePartyDTO) {
//     this.assertLocationAllowed(creator, data.locationId);

//     // Phase 2 - walk-in in ONE step. Only meaningful when no booking is given.
//     const walkIn = !data.bookingId ? data.walkIn : undefined;
//     // a retry of the same attempt returns the party that attempt already made
//     if (walkIn?.clientRequestId) {
//       const prior = await BookingPayment.findOne({
//         where: {
//           tenantId: creator.tenantId,
//           clientRequestId: walkIn.clientRequestId,
//         },
//       });
//       if (prior) {
//         const priorParty = await Party.findOne({
//           where: { tenantId: creator.tenantId, bookingId: prior.bookingId },
//         });
//         if (priorParty) {
//           const cs = await Card.findAll({ where: { partyId: priorParty.id } });
//           return this.toDetail(priorParty, cs);
//         }
//       }
//     }

//     let pkg: Package | null = null;
//     if (data.packageId) {
//       pkg = await Package.findOne({
//         where: { id: data.packageId, tenantId: creator.tenantId },
//       });
//       if (!pkg) {
//         throw new BadRequestError(`Package ${data.packageId} not found`);
//       }
//     }

//     let booking: Booking | null = null;
//     if (data.bookingId) {
//       booking = await Booking.findOne({
//         where: { id: data.bookingId, tenantId: creator.tenantId },
//       });
//       if (!booking) {
//         throw new BadRequestError(`Booking ${data.bookingId} not found`);
//       }
//       if (booking.locationId !== data.locationId) {
//         throw new BadRequestError(
//           "This booking belongs to a different branch than this party",
//         );
//       }
//       if (booking.status === "cancelled") {
//         throw new BadRequestError(
//           "Can't create a party against a cancelled booking",
//         );
//       }
//     }

//     // NEW - games: use what was sent, else the package's preset games.
//     const devices =
//       data.devices && data.devices.length > 0
//         ? data.devices
//         : ((pkg?.defaultDevices as any[] | null) ?? []).map((d: any) => ({
//             deviceId: d.deviceId,
//             ...(d.maxPlays != null ? { maxPlays: d.maxPlays } : {}),
//           }));
//     if (devices.length === 0) {
//       throw new BadRequestError(
//         "At least one allowed game is required for a party card (pick games, or choose a package that has games set)",
//       );
//     }
//     // NEW - games may come from any branch the caller is allowed to use
//     // (super admin: all branches of the tenant).
//     // Games of a package the caller may use are pre-approved by the super
//     // admin (this is how a 2-branch package works for a branch manager).
//     const pkgPreset: string[] =
//       pkg &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(pkg.locationId))
//         ? ((pkg.defaultDevices as any[] | null) ?? []).map(
//             (d: any) => d.deviceId,
//           )
//         : [];
//     await assertDevicesUsable(
//       creator,
//       devices.map((d: any) => d.deviceId),
//       pkgPreset,
//     );

//     const cardCount = data.cards.length;
//     // FIXED - a packageId used to only supply the DEFAULT rate; a
//     // caller-supplied unitPrice silently overrode it with no check
//     // that it matched, so a package's real price could be undercut
//     // (e.g. sent as ₹1 instead of the package's real ₹500) with zero
//     // discountReason, zero audit trail, and no flag in EOD's
//     // Discount Breakdown - the exact discount-accounting path this
//     // schema otherwise enforces everywhere else. Once a package is
//     // given, its basePrice is now the ONLY source for unitPrice; the
//     // only way to charge less is finalTotal + a reason, same as
//     // every other discount in this codebase.
//     // CHANGED - no rate at all is allowed now (0 = "to be settled later").
//     const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice ?? 0);
//     const listTotal = Number((unitPrice * cardCount).toFixed(2));
//     const finalTotal = data.finalTotal ?? listTotal;

//     if (finalTotal > listTotal) {
//       throw new BadRequestError(
//         `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
//       );
//     }
//     const walkInAdvance = r2(Number(walkIn?.advanceAmount ?? 0));
//     if (walkInAdvance > 0) {
//       if (!walkIn?.tender) {
//         throw new BadRequestError("Pick how the advance is being paid");
//       }
//       if (walkInAdvance > finalTotal + 0.005) {
//         throw new BadRequestError(
//           `The advance (₹${walkInAdvance}) can't be more than the party total (₹${finalTotal})`,
//         );
//       }
//     }
//     const discountAmount = Number((listTotal - finalTotal).toFixed(2));
//     if (discountAmount > 0 && !data.discountReason) {
//       throw new BadRequestError(
//         `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
//       );
//     }
//     // NEW - manager max 10%, cashier none, super admin any.
//     this.assertDiscountAllowed(creator, discountAmount, listTotal);
//     // NEW - the agreed total can't be below what's already been collected on
//     // this booking (there are no refunds).
//     if (booking) {
//       const alreadyPaid = await this.paidOnBooking(
//         creator.tenantId,
//         booking.id,
//       );
//       if (finalTotal + 0.005 < alreadyPaid) {
//         throw new BadRequestError(
//           `₹${alreadyPaid} advance is already collected, but ${cardCount} card(s) come to only ₹${finalTotal}. The party total can't be below the advance - add more cards, ask a manager to raise the rate, or cancel the booking and refund the advance.`,
//         );
//       }
//     }

//     // Duplicate RFIDs within the same request would otherwise let one
//     // physical tag silently claim two of the party's "N cards" -
//     // caught here, before any card is touched, rather than as a
//     // confusing partial failure mid-transaction.
//     const rfids = data.cards.map((c) => c.rfidUid);
//     if (new Set(rfids).size !== rfids.length) {
//       throw new BadRequestError(
//         "The same RFID was listed more than once for this party",
//       );
//     }

//     const result = await sequelize.transaction(
//       async (transaction: Transaction) => {
//         // Phase 2 - the hidden walk-in booking (+ its advance) is made in the
//         // SAME transaction as the party, so a failure anywhere leaves nothing
//         // half-done behind.
//         let walkInBookingId: string | null = null;
//         if (walkIn) {
//           const ist = new Date(Date.now() + 330 * 60 * 1000);
//           const wb = await Booking.create(
//             {
//               tenantId: creator.tenantId,
//               locationId: data.locationId,
//               customerId: null,
//               guestName: (walkIn.guestName || data.label).trim().slice(0, 150),
//               guestPhone: walkIn.guestPhone?.trim() || null,
//               category: data.category as any,
//               customCategory:
//                 data.category === "other" ? "Walk-in party" : null,
//               eventDate: ist.toISOString().slice(0, 10),
//               startTime: ist.toISOString().slice(11, 16),
//               durationHours: String(
//                 Math.max(0.25, Number((data.durationMinutes / 60).toFixed(2))),
//               ),
//               guestsAdults: 0,
//               guestsChildren: cardCount,
//               price: finalTotal.toFixed(2),
//               status: "confirmed",
//               source: "in_store",
//               notes: `${AUTO_WALKIN_BOOKING_MARKER} Auto-created for a walk-in party`,
//               createdByUserId: creator.userId,
//               confirmedBy: creator.userId,
//               confirmedAt: new Date(),
//             } as any,
//             { transaction },
//           );
//           walkInBookingId = wb.id;
//           if (walkInAdvance > 0) {
//             await BookingPayment.create(
//               {
//                 tenantId: creator.tenantId,
//                 bookingId: wb.id,
//                 amount: walkInAdvance.toFixed(2),
//                 tender: walkIn.tender,
//                 notes: `Party: ${data.label.trim()}`.slice(0, 255),
//                 recordedBy: creator.userId,
//                 kind: "payment",
//                 clientRequestId: walkIn.clientRequestId ?? null,
//               } as any,
//               { transaction },
//             );
//           }
//         }
//         const party = await Party.create(
//           {
//             tenantId: creator.tenantId,
//             locationId: data.locationId,
//             bookingId: data.bookingId ?? walkInBookingId,
//             packageId: data.packageId ?? null,
//             customerPackageId: data.customerPackageId ?? null,
//             label: data.label.trim(),
//             category: data.category,
//             cardCount,
//             unitPrice: unitPrice.toFixed(2),
//             listTotal: listTotal.toFixed(2),
//             discountAmount: discountAmount.toFixed(2),
//             discountReason: data.discountReason ?? null,
//             finalTotal: finalTotal.toFixed(2),
//             softPlayMinutes: data.softPlayMinutes ?? null,
//             gameEntitlements: devices,
//             createdBy: creator.userId,
//           } as any,
//           { transaction },
//         );

//         const cards: Card[] = [];
//         for (const c of data.cards) {
//           const card = await cardService.issueGameCardWithinTransaction(
//             creator,
//             {
//               cardType: "party",
//               locationId: data.locationId,
//               rfidUid: c.rfidUid,
//               devices,
//               validForMinutes: data.durationMinutes,
//               partyLabel: data.label.trim(),
//               customerPackageId: data.customerPackageId,
//               partyId: party.id,
//             } as any,
//             transaction,
//           );
//           cards.push(card);
//         }

//         // The party's final price is the authoritative, final charge -
//         // sync it onto the booking so balanceDue (computed as
//         // booking.price - amountPaid, in booking.service.ts) is
//         // correct the moment the party is created, without needing a
//         // separate "edit booking price" step.
//         if (booking) {
//           await booking.update({ price: finalTotal.toFixed(2) } as any, {
//             transaction,
//           });
//         }

//         return { party, cards };
//       },
//     );

//     return this.toDetail(result.party, result.cards);
//   }

//   async getParty(creator: CreatorContext, partyId: string) {
//     const party = await this.findAccessible(creator, partyId);
//     const cards = await Card.findAll({ where: { partyId: party.id } });
//     // NEW - the linked booking's status, so the frontend can tell "this
//     // event is over" (booking completed/cancelled) apart from "this
//     // party record was a mistake" (party.status === voided) - two
//     // genuinely different things that used to look identical to the
//     // UI (addCardsToPartyModal had no way to know the event was
//     // already over, so it would happily let staff add cards to a
//     // finished party and only find out from a cryptic 400 on submit).
//     const booking = party.bookingId
//       ? await Booking.findOne({
//           where: { id: party.bookingId, tenantId: creator.tenantId },
//           attributes: ["id", "status"],
//         })
//       : null;
//     return this.toDetail(party, cards, booking?.status ?? null);
//   }

//   async listParties(creator: CreatorContext, filters: ListPartiesDTO) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (filters.bookingId) where.bookingId = filters.bookingId;
//     // FIXED - was new Date(`${dateStr}T00:00:00`) with no UTC offset,
//     // which this codebase's date.util.ts header comment exists
//     // specifically to warn against: parsed in the SERVER's timezone
//     // (UTC on Railway), not IST, silently shifting the whole day's
//     // filter by 5h30m. A party created just after midnight IST could
//     // be missed when filtering for "today," or wrongly included when
//     // filtering for "yesterday." Every other report in this codebase
//     // already uses istDayBounds - this was the one file that didn't.
//     if (filters.startDate || filters.endDate) {
//       const { start, end } = istDayBounds(
//         filters.startDate ?? filters.endDate!,
//         filters.endDate ?? filters.startDate,
//       );
//       where.createdAt = {};
//       if (filters.startDate) where.createdAt[Op.gte] = start;
//       if (filters.endDate) where.createdAt[Op.lte] = end;
//     }

//     // FIXED - the real cause of GET /parties 500ing every time
//     // ("You have an error in your SQL syntax ... near ''20''" - a
//     // LIMIT clause with a quoted string instead of a number). This
//     // route has no validateRequestQuery/Zod coercion on it (unlike
//     // POST /parties), so req.query.page/pageSize always arrive as
//     // STRINGS straight off the URL ("20", not 20). "20" > 0 is still
//     // true in JS, so the old `filters.pageSize && filters.pageSize >
//     // 0 ? filters.pageSize : 25` kept the STRING "20" instead of
//     // falling through to the numeric default - and Sequelize/mysql2
//     // renders a string `limit` as a quoted literal, which MySQL
//     // rejects outright. Number(...) here forces a real number before
//     // it ever reaches Sequelize.
//     const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
//     const pageSize =
//       Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 25;

//     const { rows, count } = await Party.findAndCountAll({
//       where,
//       include: [
//         { model: Location, attributes: ["id", "name"] },
//         { model: User, as: "creator", attributes: ["id", "name"] },
//         // NEW - status only, just enough for the list view to grey out
//         // "Add Cards" once the event is actually over (booking
//         // completed/cancelled) without a separate request per row.
//         { model: Booking, attributes: ["id", "status"], required: false },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     // NEW - one grouped count query for this whole page of parties,
//     // rather than a per-row lookup, to answer "is there anything LEFT
//     // to decommission here" without fetching every card's full row.
//     // A card still counts as "not yet decommissioned" as long as its
//     // cardType hasn't been reset back to "customer" -
//     // decommissionGameCard (card.service.ts) is what flips that, and
//     // decommissionAllCards (below) is what loops it per card - once
//     // every one of a party's cards has gone through that, this count
//     // drops to zero and the frontend can stop offering the button
//     // (same party staff don't need to repeat, and no misleading
//     // "0 decommissioned" toast if they tried anyway).
//     const partyIds = rows.map((p: any) => p.id);
//     const undecommissionedCounts =
//       partyIds.length > 0
//         ? await Card.findAll({
//             where: {
//               partyId: { [Op.in]: partyIds },
//               cardType: { [Op.ne]: "customer" },
//             },
//             attributes: [
//               "partyId",
//               [sequelize.fn("COUNT", sequelize.col("id")), "count"],
//             ],
//             group: ["partyId"],
//             raw: true,
//           })
//         : [];
//     const undecommissionedByParty = new Map<string, number>(
//       undecommissionedCounts.map((r: any) => [r.partyId, Number(r.count)]),
//     );

//     // NEW - when each listed party's cards stop working (latest card expiry),
//     // so the POS can show "time left" on every running party.
//     const endRows =
//       partyIds.length > 0
//         ? ((await Card.findAll({
//             where: { partyId: { [Op.in]: partyIds } },
//             attributes: [
//               "partyId",
//               [sequelize.fn("MAX", sequelize.col("expires_at")), "endsAt"],
//             ],
//             group: ["partyId"],
//             raw: true,
//           })) as any[])
//         : [];
//     const endsAtByParty = new Map<string, any>(
//       endRows.map((r: any) => [r.partyId, r.endsAt]),
//     );

//     // NEW - how much has been collected on each listed party's booking.
//     const bookingIds = rows.map((p: any) => p.bookingId).filter(Boolean);
//     const paidRows =
//       bookingIds.length > 0
//         ? ((await BookingPayment.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               bookingId: { [Op.in]: bookingIds },
//             },
//             attributes: [
//               "bookingId",
//               [sequelize.fn("SUM", sequelize.col("amount")), "paid"],
//             ],
//             group: ["bookingId"],
//             raw: true,
//           })) as any[])
//         : [];
//     const paidByBooking = new Map<string, number>(
//       paidRows.map((r: any) => [r.bookingId, Number(r.paid)]),
//     );
//     // Phase 2 - net extra charges per party
//     const chargeRows =
//       partyIds.length > 0
//         ? ((await PartyCharge.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               partyId: { [Op.in]: partyIds },
//             },
//             attributes: ["partyId", "amount", "waivedAmount"],
//             raw: true,
//           })) as any[])
//         : [];
//     const chargesByParty = new Map<string, number>();
//     for (const c of chargeRows) {
//       chargesByParty.set(
//         c.partyId,
//         r2(
//           (chargesByParty.get(c.partyId) ?? 0) +
//             Number(c.amount) -
//             Number(c.waivedAmount),
//         ),
//       );
//     }

//     return {
//       parties: rows.map((p: any) => ({
//         id: p.id,
//         label: p.label,
//         category: p.category,
//         cardCount: p.cardCount,
//         listTotal: p.listTotal,
//         discountAmount: p.discountAmount,
//         discountReason: p.discountReason,
//         finalTotal: p.finalTotal,
//         status: p.status,
//         // NEW - open/settled/voided + money collected vs still due
//         billingStatus: this.billingStatusOf(p),
//         settledAt: p.settledAt ?? null,
//         bookingId: p.bookingId ?? null,
//         endsAt: endsAtByParty.get(p.id) ?? null,
//         // NEW - the party's own per-card rate (POS 'add card' uses it)
//         unitPrice: Number(p.unitPrice),
//         amountPaid: r2(paidByBooking.get(p.bookingId) ?? 0),
//         chargesTotal: chargesByParty.get(p.id) ?? 0,
//         balanceDue: p.bookingId
//           ? Math.max(
//               0,
//               r2(
//                 Number(p.finalTotal) +
//                   (chargesByParty.get(p.id) ?? 0) -
//                   (paidByBooking.get(p.bookingId) ?? 0),
//               ),
//             )
//           : 0,
//         // NEW - "completed"/"cancelled" means the event is over, even
//         // though the PARTY record itself is still "active" (status
//         // only ever flips to "voided" for a mistaken entry - two
//         // different concepts, see getParty's comment).
//         bookingStatus: p.Booking?.status ?? null,
//         // NEW - true only while at least one of this party's cards is
//         // still a live Game Card (not yet reset to "customer"). Once
//         // decommissionAllCards has gone through every card, this goes
//         // false and the frontend hides the "Decommission All Cards"
//         // button instead of leaving it there to be clicked again on
//         // an already-empty party.
//         hasCardsToDecommission: (undecommissionedByParty.get(p.id) ?? 0) > 0,
//         branchName: p.Location?.name ?? null,
//         createdByName: p.creator?.name ?? null,
//         createdAt: p.createdAt,
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW - adds MORE cards to a party that's already running (e.g. 5
//   // kids got cards already, 2 more just showed up for the SAME
//   // birthday party) - without creating a second, disconnected Party
//   // record. Every new card is issued with the SAME partyId as the
//   // existing ones (via issueGameCardWithinTransaction's partyId
//   // param, exactly like createParty uses it above), so its usage -
//   // device taps, soft play, everything the Game Card Usage Report and
//   // getParty's own card list already query by partyId - ties back to
//   // this one party automatically. There is nothing to "link up"
//   // afterwards; this is the whole point of this endpoint existing.
//   //
//   // Two things are deliberately COPIED from the party's own existing,
//   // still-active cards rather than asked for again in the request:
//   //   - which games/devices the new cards can play (the party's own
//   //     gameEntitlements - every card in one party plays the same
//   //     games, same as createParty's rule)
//   //   - WHEN the new cards expire - BY DEFAULT they get the party's
//   //     REMAINING time (an existing active card's expiresAt minus
//   //     now), not a fresh full duration. A kid who joins an hour into
//   //     a 2-hour party can't end up with cards valid for a fresh 2
//   //     hours of their own; they stop when the rest of the party does.
//   //     Passing data.durationMinutes explicitly OVERRIDES this and
//   //     gives the new cards their own fresh window instead - staff's
//   //     call, for whenever that's genuinely what's needed (the event
//   //     itself ran long, say).
//   // If every one of the party's existing cards has already expired
//   // or been decommissioned AND no explicit durationMinutes was given,
//   // there's nothing to match the new cards' timing against - this
//   // throws (telling the caller to pass a custom duration, or create a
//   // fresh party) rather than silently guessing a window.
//   //
//   // Pricing: defaults to the party's own existing unitPrice for the
//   // new cards, ADDED ON TOP of the party's existing cardCount/
//   // listTotal/finalTotal/discountAmount - same list-vs-final/
//   // discount-reason accounting createParty enforces, just scoped to
//   // this top-up batch. A discount reason already on the party is left
//   // untouched unless THIS batch itself needs one.
//   // ══════════════════════════════════════════════════════════════
//   async addCardsToParty(
//     creator: CreatorContext,
//     partyId: string,
//     data: AddCardsToPartyDTO,
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     if (party.status === "voided") {
//       throw new BadRequestError(
//         "This party is voided - create a new party instead of adding cards to it",
//       );
//     }
//     // NEW - a settled party is locked.
//     this.assertOpen(party);
//     // NEW - a cashier can't undercut the party's rate for the new cards
//     // (that would be a discount with no reason / no cap).
//     if (
//       creator.role === "cashier" &&
//       data.unitPrice != null &&
//       Math.abs(Number(data.unitPrice) - Number(party.unitPrice)) > 0.004
//     ) {
//       throw new ForbiddenError(
//         "Only a manager or the super admin can change the per-card rate",
//       );
//     }

//     // NEW - once the linked booking is completed (or cancelled), the
//     // event is over - no custom durationMinutes override should be
//     // able to sneak new cards in after that, which is exactly the
//     // loophole a "match" vs "custom" duration choice would otherwise
//     // leave open (match-mode already throws once cards expire, but
//     // custom-mode has no natural stopping point of its own). Void
//     // stays available regardless - voiding a party is correcting a
//     // mistaken record, a different action from issuing new cards for
//     // a finished event, and the two shouldn't be coupled.
//     if (party.bookingId) {
//       const booking = await Booking.findOne({
//         where: { id: party.bookingId, tenantId: creator.tenantId },
//         attributes: ["id", "status"],
//       });
//       if (
//         booking &&
//         (booking.status === "completed" || booking.status === "cancelled")
//       ) {
//         throw new BadRequestError(
//           `This party's booking is already ${booking.status} - the event is over, so no more cards can be added. Decommission the party's cards instead if they need freeing up.`,
//         );
//       }
//     }

//     const rfids = data.cards.map((c) => c.rfidUid);
//     if (new Set(rfids).size !== rfids.length) {
//       throw new BadRequestError(
//         "The same RFID was listed more than once for this request",
//       );
//     }

//     // Timing: "match" (default - data.durationMinutes omitted) copies
//     // the REMAINING time off one of the party's own still-active
//     // cards, via the latest-expiring one as the template. An explicit
//     // data.durationMinutes instead gives these new cards their OWN
//     // fresh window, deliberately independent of the rest of the
//     // party - for when staff genuinely wants that (the event itself
//     // got extended, say), not just as a default anyone could land on
//     // by accident.
//     let validForMinutes: number;
//     if (data.durationMinutes != null) {
//       validForMinutes = Math.max(1, Math.round(data.durationMinutes));
//     } else {
//       const existingCards = await Card.findAll({
//         where: { partyId: party.id, status: "active" },
//         order: [["expiresAt", "DESC"]],
//       });
//       const template = existingCards[0];
//       if (!template) {
//         throw new BadRequestError(
//           "None of this party's cards are still active, so there's nothing to match the new cards' timing to - give these new cards a custom duration instead, or create a new party",
//         );
//       }
//       const remainingMs = template.expiresAt
//         ? new Date(template.expiresAt as any).getTime() - Date.now()
//         : null;
//       if (remainingMs == null || remainingMs <= 0) {
//         throw new BadRequestError(
//           "This party's cards have already expired - give these new cards a custom duration instead, or create a new party",
//         );
//       }
//       validForMinutes = Math.max(1, Math.round(remainingMs / 60_000));
//     }

//     const newCardCount = data.cards.length;
//     const unitPrice =
//       data.unitPrice != null ? Number(data.unitPrice) : Number(party.unitPrice);
//     const listTotalForNew = Number((unitPrice * newCardCount).toFixed(2));
//     const finalTotalForNew = data.finalTotal ?? listTotalForNew;

//     if (finalTotalForNew > listTotalForNew) {
//       throw new BadRequestError(
//         `The agreed total (₹${finalTotalForNew}) can't be MORE than the list price for these new cards (₹${listTotalForNew}) - adjust the rate or card count instead if more should genuinely be charged.`,
//       );
//     }
//     const discountForNew = Number(
//       (listTotalForNew - finalTotalForNew).toFixed(2),
//     );
//     if (discountForNew > 0 && !data.discountReason) {
//       throw new BadRequestError(
//         `A reason is required to discount ₹${discountForNew} off these new cards' list price (₹${listTotalForNew} → ₹${finalTotalForNew}).`,
//       );
//     }

//     // NEW - manager max 10%, cashier none, super admin any.
//     this.assertDiscountAllowed(creator, discountForNew, listTotalForNew);

//     const devices = (party.gameEntitlements as any) ?? [];

//     await sequelize.transaction(async (transaction: Transaction) => {
//       for (const c of data.cards) {
//         await cardService.issueGameCardWithinTransaction(
//           creator,
//           {
//             cardType: "party",
//             locationId: party.locationId,
//             rfidUid: c.rfidUid,
//             devices,
//             validForMinutes,
//             partyLabel: party.label,
//             customerPackageId: party.customerPackageId ?? undefined,
//             partyId: party.id,
//           } as any,
//           transaction,
//         );
//       }

//       await this.resetLostCardTally(party, transaction);
//       await party.update(
//         {
//           cardCount: party.cardCount + newCardCount,
//           listTotal: (Number(party.listTotal) + listTotalForNew).toFixed(2),
//           discountAmount: (
//             Number(party.discountAmount) + discountForNew
//           ).toFixed(2),
//           discountReason:
//             discountForNew > 0 ? data.discountReason : party.discountReason,
//           finalTotal: (Number(party.finalTotal) + finalTotalForNew).toFixed(2),
//         } as any,
//         { transaction },
//       );
//       // FIXED - the booking's price used to stay at the OLD total when cards
//       // were added, so "balance due" never grew with them.
//       await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
//     });

//     const allCards = await Card.findAll({ where: { partyId: party.id } });
//     return this.toDetail(party, allCards);
//   }

//   // Voids a party WITHOUT touching the physical cards themselves -
//   // they stay exactly as issued (still active, still usable for the
//   // rest of the event). This only corrects the PARTY RECORD (a
//   // mistaken entry, a duplicate party created by accident) and its
//   // card-count/revenue reporting - matching the same isReversed /
//   // isVoided pattern already used throughout this codebase
//   // (wallet_transactions, party_card_assignments). If the cards
//   // themselves genuinely need freeing up, decommissionGameCard
//   // (card.service.ts) handles that separately, per card.
//   //
//   // ══════════════════════════════════════════════════════════════
//   // FIXED - a confirmed real bug, found while testing: voiding a
//   // walk-in party used to leave its auto-created Booking (see
//   // CreatePartyModal.jsx's EOD NOTE) sitting there with status
//   // "confirmed" forever. That stale booking then collided with
//   // booking.service.ts's assertNoConflict same-day/same-
//   // location/overlapping-time check the NEXT time a walk-in party was
//   // created that day - the exact "This transaction already went
//   // through..." / 409 error reported after voiding one party and
//   // trying to create another. Now, voiding a party that has a linked
//   // booking ALSO cancels that booking - but ONLY when it's safe to:
//   // the booking's notes carry AUTO_WALKIN_BOOKING_MARKER, meaning it
//   // was created FOR this party and nothing else ever used it. A real
//   // booking a customer actually made (picked from the "Linked
//   // booking" dropdown instead of walk-in) is never touched - only its
//   // `price` was ever synced by createParty, never its lifecycle.
//   //
//   // Money already collected on that booking is NEVER edited on the
//   // original BookingPayment row - this codebase never does that
//   // (BookingPayment's own comment: "a payment record is never edited,
//   // only ever appended"). Instead, exactly like a WalletTransaction
//   // reversal or a corrected payment tender elsewhere in this
//   // codebase, an OFFSETTING entry is inserted via
//   // cashDrawerService.reverseMovementsForSource - the original
//   // payment stays on record forever (full audit trail of what was
//   // actually taken), but its effect on the cash drawer's running
//   // balance and on EOD's party-revenue total is now genuinely
//   // reversed, not silently left sitting there. See the matching fix
//   // in eod.service.ts (bookingPayments now excludes a cancelled
//   // booking's payments from its NET total) - these two fixes are a
//   // pair, neither is complete without the other.
//   // ══════════════════════════════════════════════════════════════
//   async voidParty(
//     creator: CreatorContext,
//     partyId: string,
//     reason: string,
//     advanceAction?: "refund" | "keep",
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     if (party.status === "voided") {
//       throw new BadRequestError("This party is already voided");
//     }
//     // A settled party can't be voided either. (A test party is removed by the
//     // super admin with "Remove test party".)
//     if (party.settledAt) {
//       throw new BadRequestError(
//         "This party is settled and locked, so it can't be voided. If it was only a test, the super admin can remove it.",
//       );
//     }

//     // CHANGED (Phase 1) - a party on a REAL booking that already holds money
//     // must say what happens to that money. Nothing is guessed.
//     if (party.bookingId) {
//       const b = await Booking.findOne({
//         where: { id: party.bookingId, tenantId: creator.tenantId },
//       });
//       const isAuto =
//         !!b &&
//         typeof b.notes === "string" &&
//         b.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);
//       if (b && !isAuto && b.status !== "cancelled") {
//         const net = await netPaidOnBooking(creator.tenantId, b.id);
//         if (net > 0 && !advanceAction) {
//           throw new BadRequestError(
//             `This party's booking holds ₹${net.toFixed(2)} paid. Choose: refund it, or keep it on the booking.`,
//           );
//         }
//       }
//     }

//     let bookingCancelled = false;
//     let moneyReversed = 0;

//     await sequelize.transaction(async (transaction: Transaction) => {
//       await party.update(
//         {
//           status: "voided",
//           voidedAt: new Date(),
//           voidedBy: creator.userId,
//           voidReason: reason,
//         } as any,
//         { transaction },
//       );
//       await PartyCardAssignment.update(
//         {
//           isVoided: true,
//           voidedAt: new Date(),
//           voidedBy: creator.userId,
//           voidReason: reason,
//         } as any,
//         { where: { partyId: party.id, isVoided: false }, transaction },
//       );

//       if (party.bookingId) {
//         const booking = await Booking.findOne({
//           where: { id: party.bookingId, tenantId: creator.tenantId },
//           transaction,
//         });
//         if (
//           booking &&
//           booking.status !== "cancelled" &&
//           booking.status !== "completed"
//         ) {
//           const isAuto =
//             typeof booking.notes === "string" &&
//             booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);

//           if (isAuto) {
//             await booking.update(
//               {
//                 status: "cancelled",
//                 cancelledBy: creator.userId,
//                 cancelledAt: new Date(),
//                 cancelledReason: `Auto-created for party "${party.label}", which was voided (${reason})`,
//               } as any,
//               { transaction },
//             );
//             bookingCancelled = true;

//             const payments = await BookingPayment.findAll({
//               where: { bookingId: booking.id, tenantId: creator.tenantId },
//               transaction,
//             });
//             moneyReversed = payments.reduce(
//               (sum, p) => sum + Number(p.amount),
//               0,
//             );
//             // CHANGED (Phase 1) - the drawer reversal now happens INSIDE this
//             // transaction (it used to run after commit and could fail
//             // silently). If the drawer day is closed the whole void rolls
//             // back instead of leaving books and drawer disagreeing.
//             for (const p of payments) {
//               if (p.kind === "refund") continue;
//               await cashDrawerService.reverseMovementsForSourceInTx(
//                 "booking_payment",
//                 p.id,
//                 creator.userId,
//                 `Party "${party.label}" voided`,
//                 transaction,
//               );
//             }
//           } else if (advanceAction === "refund") {
//             // Real booking stays open (the event may still happen); only the
//             // money goes back, as proper refund rows + drawer outflow.
//             moneyReversed = await refundAllNetInTx(
//               {
//                 tenantId: creator.tenantId,
//                 booking,
//                 reason: `Party "${party.label}" voided (${reason})`.slice(
//                   0,
//                   250,
//                 ),
//                 actorId: creator.userId,
//               },
//               transaction,
//             );
//           }
//         }
//       }
//     });

//     // NEW - a voided party's cards must stop working. Each card is reset on its
//     // own, so one jammed card never blocks the rest; failures are reported.
//     const decommission = await this.decommissionAllCards(creator, party.id);

//     return {
//       id: party.id,
//       status: "voided",
//       decommission,
//       bookingCancelled,
//       // >0 only when this party's own auto-created booking is the one
//       // that got cancelled AND money was actually taken on it - that
//       // amount's cash-drawer entry (and EOD's party-revenue total) is
//       // now genuinely reversed, not just flagged. If any of it was
//       // physically handed over in cash, that part still needs handing
//       // back to the customer - this fixes the BOOKS, not the drawer.
//       moneyReversed: Number(moneyReversed.toFixed(2)),
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW - the other half of the booking-completion flow: once an
//   // event is actually over, every card issued FOR that party gets
//   // reset back to a blank, reusable customer card in one action,
//   // instead of a manager hunting down and decommissioning each RFID
//   // one by one from the general card list. This is a convenience
//   // wrapper, not a new decommission mechanism - each card still goes
//   // through decommissionGameCard (card.service.ts) exactly as if
//   // done individually, just looped here.
//   //
//   // Deliberately per-card, NOT one shared transaction: decommission-
//   // GameCard already runs its own transaction per call (it has to -
//   // it's also reachable standalone, outside any party context), and
//   // a physical stack of cards being reset has no reason to succeed
//   // or fail as one atomic unit - if 7 of 8 cards reset fine and the
//   // 8th is jammed in a reader mid-tap or already reassigned
//   // elsewhere, the other 7 should stay reset rather than rolling
//   // back just because one was awkward. Results are collected per
//   // card so the caller can see exactly which ones failed and why,
//   // rather than one all-or-nothing error hiding which card was the
//   // problem.
//   //
//   // Already-decommissioned cards (cardType === "customer") are
//   // skipped up front rather than sent into decommissionGameCard,
//   // which would otherwise throw on every single one of them - this
//   // action is meant to be safely repeatable (e.g. called again after
//   // a partial failure) without that noise.
//   // ══════════════════════════════════════════════════════════════
//   async decommissionAllCards(creator: CreatorContext, partyId: string) {
//     const party = await this.findAccessible(creator, partyId);

//     const cards = await Card.findAll({
//       where: { partyId: party.id, cardType: { [Op.ne]: "customer" } },
//     });

//     if (cards.length === 0) {
//       return {
//         id: party.id,
//         decommissioned: 0,
//         failed: [] as { cardId: string; rfidUid: string; error: string }[],
//       };
//     }

//     const failed: { cardId: string; rfidUid: string; error: string }[] = [];
//     let decommissioned = 0;

//     for (const card of cards) {
//       try {
//         await cardService.decommissionGameCard(creator, card.id);
//         decommissioned += 1;
//       } catch (err: any) {
//         failed.push({
//           cardId: card.id,
//           rfidUid: card.rfidUid,
//           error: err?.message ?? "Unknown error",
//         });
//       }
//     }

//     return { id: party.id, decommissioned, failed };
//   }

//   // ---------------------------------------------------------------------
//   // NEW - open bill: see / change / settle a party's amount
//   // ---------------------------------------------------------------------

//   private billingStatusOf(party: Party): "open" | "settled" | "voided" {
//     if (party.status === "voided") return "voided";
//     return party.settledAt ? "settled" : "open";
//   }

//   private maxDiscountPctFor(role: string): number {
//     if (role === "tenant_super_admin") return 100;
//     if (isBranchScopedAdmin(role)) return MANAGER_MAX_DISCOUNT_PCT;
//     return 0;
//   }

//   // NEW - audit trail for printed bills. Every bill / test print / reprint
//   // made from the POS leaves one entry ("Audit log" screen, action "export"),
//   // so a test print can never be mistaken for a real bill later. Read-only on
//   // the party itself; a failed audit write never blocks the print.
//   async logBillPrint(
//     creator: CreatorContext,
//     partyId: string,
//     input: {
//       mode?: string;
//       maskedCards?: boolean;
//       detail?: string;
//       combinedWith?: string[];
//     },
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     const mode = ["bill", "test", "reprint"].includes(String(input.mode))
//       ? String(input.mode)
//       : "bill";
//     const detail = ["compact", "standard", "full"].includes(
//       String(input.detail),
//     )
//       ? String(input.detail)
//       : "standard";
//     const actor = await User.findOne({
//       where: { id: creator.userId },
//       attributes: ["name"],
//     });
//     const label =
//       mode === "test" ? "TEST print" : mode === "reprint" ? "Reprint" : "Print";
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorName: actor?.name ?? null,
//       actorRole: creator.role,
//       action: "export",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `${label} of party bill "${party.label}" (${this.billingStatusOf(party)}, ${
//           input.maskedCards === false ? "full" : "masked"
//         } card numbers)`.slice(0, 300),
//       meta: {
//         event: "party_bill_printed",
//         mode,
//         isTest: mode === "test",
//         maskedCards: input.maskedCards !== false,
//         detail,
//         billingStatus: this.billingStatusOf(party),
//         finalTotal: Number(party.finalTotal),
//         cardCount: party.cardCount,
//         combinedWith: Array.isArray(input.combinedWith)
//           ? input.combinedWith.filter((x) => typeof x === "string").slice(0, 10)
//           : [],
//       },
//     });
//     return { logged: true, mode };
//   }

//   // Everything the "Settle party" screen needs in one call.
//   async getBill(creator: CreatorContext, partyId: string) {
//     const party = await this.findAccessible(creator, partyId);

//     const payments = party.bookingId
//       ? await BookingPayment.findAll({
//           where: { tenantId: creator.tenantId, bookingId: party.bookingId },
//           include: [
//             {
//               model: User,
//               as: "RecordedByUser",
//               attributes: ["name"],
//               required: false,
//             },
//           ],
//           order: [["createdAt", "ASC"]],
//         })
//       : [];
//     const amountPaid = r2(payments.reduce((s, p) => s + Number(p.amount), 0));
//     const finalTotal = Number(party.finalTotal);
//     const listTotal = Number(party.listTotal);
//     const discountAmount = Number(party.discountAmount);

//     const cards = await Card.findAll({
//       where: { tenantId: creator.tenantId, partyId: party.id },
//     });
//     const used = await this.usedCardIds(
//       creator.tenantId,
//       cards.map((c) => c.id),
//     );
//     const billingStatus = this.billingStatusOf(party);
//     // Phase 2 - extra charges (missing cards, extras) net of any waive
//     const ch = await this.chargesOf(creator.tenantId, party.id);
//     const grandTotal = r2(finalTotal + ch.net);
//     const balanceDue = Math.max(0, r2(grandTotal - amountPaid));
//     const excessPaid = party.bookingId
//       ? Math.max(0, r2(amountPaid - grandTotal))
//       : 0;
//     const tenantFee = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["id", "partyLostCardFee"],
//     });

//     // NEW - everything a PRINTED bill needs, on top of the money figures:
//     // who the guest is, when the event is, who opened it, and for every
//     // card how many plays it made and when (so the bill can list card
//     // numbers with their timings). Read-only; nothing here changes the
//     // existing fields below.
//     const [booking, creatorUser] = await Promise.all([
//       party.bookingId
//         ? Booking.findOne({
//             where: { id: party.bookingId, tenantId: creator.tenantId },
//             attributes: [
//               "guestName",
//               "guestPhone",
//               "customerId",
//               "eventDate",
//               "startTime",
//               "durationHours",
//             ],
//           })
//         : null,
//       party.createdBy
//         ? User.findOne({
//             where: { id: party.createdBy },
//             attributes: ["name"],
//           })
//         : null,
//     ]);
//     let guestName = booking?.guestName ?? null;
//     let guestPhone = booking?.guestPhone ?? null;
//     if ((!guestName || !guestPhone) && booking?.customerId) {
//       const cu = await Customer.findOne({
//         where: { id: booking.customerId, tenantId: creator.tenantId },
//         attributes: ["name", "phone"],
//       });
//       guestName = guestName || cu?.name || null;
//       guestPhone = guestPhone || cu?.phone || null;
//     }
//     // Every card this party ever issued - also the ones already decommissioned
//     // (those no longer sit on the party, but they belong on its bill).
//     const assignsAll = await PartyCardAssignment.findAll({
//       where: { tenantId: creator.tenantId, partyId: party.id },
//       attributes: ["cardId", "rfidUid", "createdAt"],
//       order: [["createdAt", "ASC"]],
//     });
//     const issuedBy = new Map<string, Date>();
//     const rfidOf = new Map<string, string>();
//     for (const a of assignsAll) {
//       if (!issuedBy.has(a.cardId)) issuedBy.set(a.cardId, a.createdAt);
//       rfidOf.set(a.cardId, a.rfidUid);
//     }
//     for (const c of cards) rfidOf.set(c.id, c.rfidUid);
//     const allCardIds = [
//       ...new Set([...cards.map((c) => c.id), ...rfidOf.keys()]),
//     ];
//     // plays made on these cards since THIS party was opened (a party card is
//     // reused for later parties, so older plays must not be counted).
//     // Grouped per card AND per game so the bill can show both.
//     const playRows = allCardIds.length
//       ? ((await sequelize.query(
//           `SELECT card_id AS cardId, device_id AS deviceId, COUNT(*) AS plays,
//                   MIN(created_at) AS firstAt, MAX(created_at) AS lastAt
//              FROM wallet_transactions
//             WHERE tenant_id = :tenantId AND type = 'deduct'
//               AND device_id IS NOT NULL AND card_id IN (:ids)
//               AND created_at >= :since
//               AND (is_reversed = 0 OR is_reversed IS NULL)
//             GROUP BY card_id, device_id`,
//           {
//             replacements: {
//               tenantId: creator.tenantId,
//               ids: allCardIds,
//               // explicit UTC string - a raw Date in `replacements` is
//               // formatted in the server's local zone, DB stores UTC
//               since: new Date(party.createdAt)
//                 .toISOString()
//                 .slice(0, 19)
//                 .replace("T", " "),
//             },
//             type: "SELECT" as any,
//           },
//         )) as any[])
//       : [];
//     const asTime = (v: any) => new Date(v).getTime();
//     // per card
//     const cardAgg = new Map<
//       string,
//       { plays: number; firstAt: any; lastAt: any; games: Map<string, number> }
//     >();
//     // per game
//     const gameAgg = new Map<string, { plays: number; cards: Set<string> }>();
//     for (const r of playRows) {
//       const cid = String(r.cardId);
//       const did = String(r.deviceId);
//       const n = Number(r.plays);
//       const c = cardAgg.get(cid) ?? {
//         plays: 0,
//         firstAt: r.firstAt,
//         lastAt: r.lastAt,
//         games: new Map<string, number>(),
//       };
//       c.plays += n;
//       if (asTime(r.firstAt) < asTime(c.firstAt)) c.firstAt = r.firstAt;
//       if (asTime(r.lastAt) > asTime(c.lastAt)) c.lastAt = r.lastAt;
//       c.games.set(did, (c.games.get(did) ?? 0) + n);
//       cardAgg.set(cid, c);
//       const g = gameAgg.get(did) ?? { plays: 0, cards: new Set<string>() };
//       g.plays += n;
//       g.cards.add(cid);
//       gameAgg.set(did, g);
//     }
//     const onParty = new Set(cards.map((c) => c.id));

//     // Games of this party: what the party was set up with (unlimited, or N
//     // plays per card) plus any game a card actually played.
//     const partyGames: { deviceId: string; maxPlays: number | null }[] = (
//       ((party.gameEntitlements as any[]) ?? []) as any[]
//     )
//       .filter((g) => g && g.deviceId)
//       .map((g) => ({
//         deviceId: String(g.deviceId),
//         maxPlays: g.maxPlays != null ? Number(g.maxPlays) : null,
//       }));
//     const gameIds = [
//       ...new Set([...partyGames.map((g) => g.deviceId), ...gameAgg.keys()]),
//     ];
//     const deviceRows = gameIds.length
//       ? await Device.findAll({
//           where: { id: gameIds, tenantId: creator.tenantId },
//           attributes: ["id", "name"],
//         })
//       : [];
//     const deviceName = new Map<string, string>(
//       deviceRows.map((d) => [d.id, d.name]),
//     );
//     const games = gameIds
//       .map((id) => {
//         const cfg = partyGames.find((g) => g.deviceId === id);
//         const agg = gameAgg.get(id);
//         return {
//           deviceId: id,
//           name: deviceName.get(id) ?? "Game",
//           // included in the package? (false = played but not in the preset)
//           included: !!cfg,
//           unlimited: cfg ? cfg.maxPlays == null : false,
//           maxPlays: cfg ? cfg.maxPlays : null, // per card; null = unlimited
//           plays: agg?.plays ?? 0,
//           cardsPlayed: agg ? agg.cards.size : 0,
//         };
//       })
//       .sort((a, b) => a.name.localeCompare(b.name));

//     const billCards = allCardIds
//       .map((id) => {
//         const pl = cardAgg.get(id);
//         return {
//           id,
//           rfidUid: rfidOf.get(id) ?? "",
//           issuedAt: issuedBy.get(id) ?? null,
//           plays: pl ? pl.plays : 0,
//           firstPlayAt: pl ? pl.firstAt : null,
//           lastPlayAt: pl ? pl.lastAt : null,
//           stillOnParty: onParty.has(id),
//           // plays of this card per game (only games it actually played)
//           gamePlays: pl
//             ? [...pl.games.entries()].map(([deviceId, n]) => ({
//                 deviceId,
//                 name: deviceName.get(deviceId) ?? "Game",
//                 plays: n,
//               }))
//             : [],
//         };
//       })
//       .sort((a, b) => String(a.rfidUid).localeCompare(String(b.rfidUid)));
//     let allPlays = 0;
//     let firstMs = Infinity;
//     let lastMs = -Infinity;
//     for (const c of cardAgg.values()) {
//       allPlays += c.plays;
//       firstMs = Math.min(firstMs, asTime(c.firstAt));
//       lastMs = Math.max(lastMs, asTime(c.lastAt));
//     }
//     const firstPlayAt = cardAgg.size ? new Date(firstMs) : null;
//     const lastPlayAt = cardAgg.size ? new Date(lastMs) : null;

//     return {
//       id: party.id,
//       label: party.label,
//       // NEW - for the printed bill
//       locationId: party.locationId,
//       category: party.category,
//       createdAt: party.createdAt,
//       createdByName: creatorUser?.name ?? null,
//       guestName,
//       guestPhone,
//       eventDate: booking?.eventDate ?? null,
//       startTime: booking?.startTime ?? null,
//       durationHours: booking ? Number(booking.durationHours) : null,
//       totalPlays: allPlays,
//       firstPlayAt,
//       lastPlayAt,
//       bookingId: party.bookingId,
//       billingStatus,
//       settledAt: party.settledAt ?? null,
//       cardCount: party.cardCount,
//       unitPrice: Number(party.unitPrice),
//       listTotal,
//       discountAmount,
//       discountPct: listTotal > 0 ? r2((discountAmount / listTotal) * 100) : 0,
//       discountReason: party.discountReason,
//       finalTotal,
//       // Phase 2 - cards total + charges - waived = what the customer owes
//       chargesTotal: ch.net,
//       waivedTotal: ch.waived,
//       grandTotal,
//       excessPaid,
//       cardsReturned: party.cardsReturned ?? null,
//       lostCardFee: Number(tenantFee?.partyLostCardFee ?? 50),
//       maxWaiveManager: MANAGER_MAX_WAIVE_RS,
//       charges: ch.rows.map((c) => ({
//         id: c.id,
//         kind: c.kind,
//         label: c.label,
//         qty: c.qty,
//         unitAmount: Number(c.unitAmount),
//         amount: Number(c.amount),
//         waivedAmount: Number(c.waivedAmount),
//         waiveReason: c.waiveReason,
//       })),
//       amountPaid,
//       balanceDue,
//       canEdit: billingStatus === "open",
//       canSettle:
//         billingStatus === "open" &&
//         (!party.bookingId || amountPaid + 0.005 >= grandTotal),
//       maxDiscountPct: this.maxDiscountPctFor(creator.role),
//       payments: payments.map((p: any) => ({
//         id: p.id,
//         amount: Number(p.amount),
//         tender: p.tender,
//         notes: p.notes,
//         createdAt: p.createdAt,
//         recordedByName: p.RecordedByUser?.name ?? null,
//         // NEW (Phase 1) - lets the bill show refunds as their own lines
//         kind: p.kind ?? "payment",
//         refundOfPaymentId: p.refundOfPaymentId ?? null,
//       })),
//       cards: cards.map((c) => ({
//         id: c.id,
//         rfidUid: c.rfidUid,
//         status: c.status,
//         used: used.has(c.id),
//       })),
//       // NEW - every card of this party (incl. decommissioned ones) with its
//       // plays and first/last tap - the card list of the printed bill
//       billCards,
//       games,
//     };
//   }

//   // Change the rate and/or discount of an OPEN party (this is what you do at
//   // the end of the party, once the discount is finally agreed).
//   async setPricing(
//     creator: CreatorContext,
//     partyId: string,
//     data: SetPartyPricingDTO,
//   ) {
//     // NEW - changing the rate is a price decision (a lower rate = a hidden
//     // discount), so it is manager / super admin only, not just the route.
//     if (creator.role === "cashier") {
//       throw new ForbiddenError(
//         "Only a manager or the super admin can change the rate or discount",
//       );
//     }
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);

//     const oldList = Number(party.listTotal);
//     const oldDiscount = Number(party.discountAmount);
//     const oldFinal = Number(party.finalTotal);
//     const oldUnit = Number(party.unitPrice);

//     const unitPrice = data.unitPrice != null ? data.unitPrice : oldUnit;
//     const listTotal =
//       data.unitPrice != null ? r2(unitPrice * party.cardCount) : oldList;

//     let discountAmount: number;
//     if (data.discountAmount != null) {
//       discountAmount = r2(data.discountAmount);
//     } else if (data.discountPercent != null) {
//       discountAmount = r2((listTotal * data.discountPercent) / 100);
//     } else {
//       // only the rate changed - keep the same discount PERCENT
//       const oldPct = oldList > 0 ? oldDiscount / oldList : 0;
//       discountAmount = r2(listTotal * oldPct);
//     }
//     if (discountAmount > listTotal + 0.004) {
//       throw new BadRequestError(
//         `The discount (₹${discountAmount}) can't be more than the list price (₹${listTotal})`,
//       );
//     }
//     const reason =
//       discountAmount > 0.004
//         ? (data.discountReason ?? party.discountReason ?? null)
//         : null;
//     if (discountAmount > 0.004 && !reason) {
//       throw new BadRequestError(
//         `A reason is required to discount ₹${discountAmount} off ₹${listTotal}`,
//       );
//     }
//     this.assertDiscountAllowed(creator, discountAmount, listTotal);

//     const finalTotal = r2(listTotal - discountAmount);
//     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
//     const chNow = await this.chargesOf(creator.tenantId, party.id);
//     if (finalTotal + chNow.net + 0.005 < paid) {
//       throw new BadRequestError(
//         `₹${paid} has already been collected, so the bill can't go below that (this would be ₹${r2(finalTotal + chNow.net)}). Refund the extra from the Payments list first, then change the rate.`,
//       );
//     }

//     await sequelize.transaction(async (transaction: Transaction) => {
//       await party.update(
//         {
//           unitPrice: unitPrice.toFixed(2),
//           listTotal: listTotal.toFixed(2),
//           discountAmount: discountAmount.toFixed(2),
//           discountReason: reason,
//           finalTotal: finalTotal.toFixed(2),
//         } as any,
//         { transaction },
//       );
//       await this.syncBookingPrice(party, finalTotal, transaction);
//     });

//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `Party "${party.label}" bill changed: ₹${oldFinal} → ₹${finalTotal} (discount ₹${discountAmount})`.slice(
//           0,
//           300,
//         ),
//       meta: {
//         event: "party_pricing_changed",
//         before: {
//           unitPrice: oldUnit,
//           listTotal: oldList,
//           discountAmount: oldDiscount,
//           finalTotal: oldFinal,
//         },
//         after: { unitPrice, listTotal, discountAmount, finalTotal },
//         reason,
//       },
//     });

//     return this.getBill(creator, partyId);
//   }

//   // Take UNUSED cards off an open party. They go back to being plain cards and
//   // the bill drops by the same number of cards (same discount percent).
//   async removeCards(
//     creator: CreatorContext,
//     partyId: string,
//     data: RemovePartyCardsDTO,
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);

//     const ids = Array.from(new Set(data.cardIds));
//     const cards = await Card.findAll({
//       where: {
//         id: { [Op.in]: ids },
//         tenantId: creator.tenantId,
//         partyId: party.id,
//       },
//     });
//     if (cards.length !== ids.length) {
//       throw new BadRequestError(
//         "Some of the selected cards don't belong to this party (or were already taken off)",
//       );
//     }
//     const used = await this.usedCardIds(
//       creator.tenantId,
//       cards.map((c) => c.id),
//     );
//     if (used.size > 0) {
//       const names = cards
//         .filter((c) => used.has(c.id))
//         .map((c) => c.rfidUid)
//         .join(", ");
//       throw new BadRequestError(
//         `These cards were already used, so they can't be removed: ${names}. After the party is over, decommission them instead.`,
//       );
//     }
//     const n = cards.length;
//     if (party.cardCount - n < 1) {
//       throw new BadRequestError(
//         "A party must keep at least one card. To cancel the whole party use Void.",
//       );
//     }

//     const oldList = Number(party.listTotal);
//     const oldDiscount = Number(party.discountAmount);
//     const oldFinal = Number(party.finalTotal);
//     const unit = Number(party.unitPrice);
//     const newList = Math.max(0, r2(oldList - n * unit));
//     const pct = oldList > 0 ? oldDiscount / oldList : 0;
//     const newDiscount = r2(newList * pct);
//     const newFinal = r2(newList - newDiscount);
//     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
//     const chNow = await this.chargesOf(creator.tenantId, party.id);
//     if (newFinal + chNow.net + 0.005 < paid) {
//       throw new BadRequestError(
//         `₹${paid} has already been collected, so removing these cards would take the bill to ₹${r2(newFinal + chNow.net)} - below what was paid. Refund the extra from the Payments list first, or keep the cards.`,
//       );
//     }

//     await sequelize.transaction(async (transaction: Transaction) => {
//       for (const card of cards) {
//         await cardGameEntitlementRepository.deactivateAllForCard(
//           creator.tenantId,
//           card.id,
//           transaction,
//         );
//         await cardRepository.updateForTenant(
//           creator.tenantId,
//           card.id,
//           {
//             cardType: "customer",
//             status: "unassigned",
//             partyLabel: null,
//             expiresAt: null,
//             customerPackageId: null,
//             partyId: null,
//             assignedAt: null,
//           } as any,
//           { transaction },
//         );
//       }
//       await PartyCardAssignment.update(
//         {
//           isVoided: true,
//           voidedAt: new Date(),
//           voidedBy: creator.userId,
//           voidReason: "Removed from party before use",
//         } as any,
//         {
//           where: {
//             partyId: party.id,
//             cardId: { [Op.in]: cards.map((c) => c.id) },
//             isVoided: false,
//           },
//           transaction,
//         },
//       );
//       // Phase 2 - the "cards returned" tally was for the old card count
//       await this.resetLostCardTally(party, transaction);
//       await party.update(
//         {
//           cardCount: party.cardCount - n,
//           listTotal: newList.toFixed(2),
//           discountAmount: newDiscount.toFixed(2),
//           discountReason: newDiscount > 0.004 ? party.discountReason : null,
//           finalTotal: newFinal.toFixed(2),
//         } as any,
//         { transaction },
//       );
//       await this.syncBookingPrice(party, newFinal, transaction);
//     });

//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `Party "${party.label}": ${n} unused card(s) removed, bill ₹${oldFinal} → ₹${newFinal}`.slice(
//           0,
//           300,
//         ),
//       meta: {
//         event: "party_cards_removed",
//         cardIds: cards.map((c) => c.id),
//         rfidUids: cards.map((c) => c.rfidUid),
//         before: {
//           cardCount: party.cardCount + n,
//           listTotal: oldList,
//           finalTotal: oldFinal,
//         },
//         after: {
//           cardCount: party.cardCount,
//           listTotal: newList,
//           finalTotal: newFinal,
//         },
//       },
//     });

//     return this.getBill(creator, partyId);
//   }

//   // Lock the bill. Only possible once everything has been paid.
//   // ══════════════════════════════════════════════════════════════
//   // Phase 2 - CHARGES on the bill
//   //   * missing cards: the cashier types ONE number (cards that came back);
//   //     the system works out missing = issued - returned and charges the fee
//   //   * extra lines (manager)
//   //   * waive (manager up to ₹500 in total per party, owner any amount) - the
//   //     original amount stays on the row, the waived part is recorded with a
//   //     reason and who did it, so reports can show it
//   // ══════════════════════════════════════════════════════════════
//   private async resetLostCardTally(party: Party, transaction: Transaction) {
//     if (party.cardsReturned == null) return;
//     await PartyCharge.destroy({
//       where: { tenantId: party.tenantId, partyId: party.id, kind: "lost_card" },
//       transaction,
//     });
//     await party.update({ cardsReturned: null } as any, { transaction });
//   }

//   private async afterChargeChange(party: Party, transaction: Transaction) {
//     await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
//   }

//   async setLostCards(
//     creator: CreatorContext,
//     partyId: string,
//     data: { cardsReturned: number; feePerCard?: number },
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);
//     const returned = Math.floor(Number(data.cardsReturned));
//     if (!Number.isFinite(returned) || returned < 0) {
//       throw new BadRequestError("Enter how many cards came back (0 or more)");
//     }
//     if (returned > party.cardCount) {
//       throw new BadRequestError(
//         `This party has only ${party.cardCount} card(s) - ${returned} can't come back`,
//       );
//     }
//     const tenant = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["id", "partyLostCardFee"],
//     });
//     let fee = Number(tenant?.partyLostCardFee ?? 50);
//     if (data.feePerCard != null) {
//       if (creator.role === "cashier") {
//         throw new ForbiddenError(
//           "Only a manager or the owner can change the fee per card",
//         );
//       }
//       fee = r2(Number(data.feePerCard));
//       if (fee < 0) throw new BadRequestError("Fee can't be negative");
//     }
//     const missing = party.cardCount - returned;

//     await sequelize.transaction(async (transaction: Transaction) => {
//       const existing = await PartyCharge.findOne({
//         where: {
//           tenantId: creator.tenantId,
//           partyId: party.id,
//           kind: "lost_card",
//         },
//         transaction,
//       });
//       await party.update({ cardsReturned: returned } as any, { transaction });
//       if (missing === 0 || fee <= 0) {
//         if (existing) await existing.destroy({ transaction });
//       } else {
//         const amount = r2(missing * fee);
//         const keepWaive = existing
//           ? Math.min(Number(existing.waivedAmount), amount)
//           : 0;
//         const values: any = {
//           label: `${missing} card${missing === 1 ? "" : "s"} not returned`,
//           qty: missing,
//           unitAmount: fee.toFixed(2),
//           amount: amount.toFixed(2),
//           waivedAmount: keepWaive.toFixed(2),
//         };
//         if (keepWaive === 0) {
//           values.waiveReason = null;
//           values.waivedBy = null;
//           values.waivedAt = null;
//         }
//         if (existing) await existing.update(values, { transaction });
//         else
//           await PartyCharge.create(
//             {
//               tenantId: creator.tenantId,
//               locationId: party.locationId,
//               partyId: party.id,
//               kind: "lost_card",
//               createdBy: creator.userId,
//               ...values,
//             } as any,
//             { transaction },
//           );
//       }
//       await this.afterChargeChange(party, transaction);
//     });

//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `Party "${party.label}": ${returned} of ${party.cardCount} cards returned` +
//         (missing > 0 ? `, ${missing} missing x ₹${fee}` : "").slice(0, 300),
//       meta: {
//         event: "party_cards_tally",
//         issued: party.cardCount,
//         returned,
//         missing,
//         feePerCard: fee,
//       },
//     });
//     return this.getBill(creator, partyId);
//   }

//   async addCharge(
//     creator: CreatorContext,
//     partyId: string,
//     data: { label: string; amount: number },
//   ) {
//     if (creator.role === "cashier") {
//       throw new ForbiddenError("Only a manager or the owner can add a charge");
//     }
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);
//     const amount = r2(Number(data.amount));
//     if (!(amount > 0)) throw new BadRequestError("Amount must be above ₹0");
//     const label = String(data.label || "").trim();
//     if (label.length < 2) throw new BadRequestError("Give the charge a name");

//     await sequelize.transaction(async (transaction: Transaction) => {
//       await PartyCharge.create(
//         {
//           tenantId: creator.tenantId,
//           locationId: party.locationId,
//           partyId: party.id,
//           kind: "extra",
//           label: label.slice(0, 150),
//           qty: 1,
//           unitAmount: amount.toFixed(2),
//           amount: amount.toFixed(2),
//           createdBy: creator.userId,
//         } as any,
//         { transaction },
//       );
//       await this.afterChargeChange(party, transaction);
//     });
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `Party "${party.label}": charge added - ${label} ₹${amount}`.slice(
//           0,
//           300,
//         ),
//       meta: { event: "party_charge_added", label, amount },
//     });
//     return this.getBill(creator, partyId);
//   }

//   async removeCharge(
//     creator: CreatorContext,
//     partyId: string,
//     chargeId: string,
//   ) {
//     if (creator.role === "cashier") {
//       throw new ForbiddenError(
//         "Only a manager or the owner can remove a charge",
//       );
//     }
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);
//     const charge = await PartyCharge.findOne({
//       where: { id: chargeId, tenantId: creator.tenantId, partyId: party.id },
//     });
//     if (!charge) throw new NotFoundError("Charge not found");
//     if (charge.kind !== "extra") {
//       throw new BadRequestError(
//         "Missing-card charges follow the cards-returned number - change that number instead",
//       );
//     }
//     await sequelize.transaction(async (transaction: Transaction) => {
//       await charge.destroy({ transaction });
//       await this.afterChargeChange(party, transaction);
//     });
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `Party "${party.label}": charge removed - ${charge.label} ₹${charge.amount}`.slice(
//           0,
//           300,
//         ),
//       meta: { event: "party_charge_removed", label: charge.label },
//     });
//     return this.getBill(creator, partyId);
//   }

//   // waivedAmount is the TOTAL waived on that line (0 = take the waive back).
//   async waiveCharge(
//     creator: CreatorContext,
//     partyId: string,
//     chargeId: string,
//     data: { waivedAmount: number; reason?: string },
//   ) {
//     if (creator.role === "cashier") {
//       throw new ForbiddenError(
//         "Only a manager or the owner can waive a charge",
//       );
//     }
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);
//     const charge = await PartyCharge.findOne({
//       where: { id: chargeId, tenantId: creator.tenantId, partyId: party.id },
//     });
//     if (!charge) throw new NotFoundError("Charge not found");
//     const want = r2(Number(data.waivedAmount));
//     if (!(want >= 0) || want > Number(charge.amount) + 0.005) {
//       throw new BadRequestError(
//         `Waive between ₹0 and ₹${charge.amount} on this line`,
//       );
//     }
//     const reason = String(data.reason ?? "").trim();
//     if (want > 0 && reason.length < 5) {
//       throw new BadRequestError("Write a reason for the waive (5+ characters)");
//     }
//     if (creator.role !== "tenant_super_admin") {
//       const ch = await this.chargesOf(creator.tenantId, party.id);
//       const others = r2(ch.waived - Number(charge.waivedAmount));
//       if (others + want > MANAGER_MAX_WAIVE_RS + 0.005) {
//         throw new ForbiddenError(
//           `A manager can waive up to ₹${MANAGER_MAX_WAIVE_RS} on one party (₹${r2(
//             others + want,
//           )} asked). Ask the owner for more.`,
//         );
//       }
//     }
//     await sequelize.transaction(async (transaction: Transaction) => {
//       await charge.update(
//         {
//           waivedAmount: want.toFixed(2),
//           waiveReason: want > 0 ? reason.slice(0, 250) : null,
//           waivedBy: want > 0 ? creator.userId : null,
//           waivedAt: want > 0 ? new Date() : null,
//         } as any,
//         { transaction },
//       );
//       await this.afterChargeChange(party, transaction);
//     });
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `Party "${party.label}": ₹${want} waived on "${charge.label}" (${reason || "waive removed"})`.slice(
//           0,
//           300,
//         ),
//       meta: {
//         event: "party_charge_waived",
//         label: charge.label,
//         amount: Number(charge.amount),
//         waived: want,
//         reason,
//       },
//     });
//     return this.getBill(creator, partyId);
//   }

//   // CHANGED (Phase 2) - settle is ONE transaction now:
//   //   check the bill is paid  ->  (if more was paid than the bill, hand the
//   //   extra back or turn it into a bill line - the manager chooses)  ->  lock
//   //   the party  ->  complete the booking.
//   // Either everything happens or nothing does. The cards are switched off right
//   // after (each card on its own, as before, so one jammed card never blocks).
//   async settleParty(
//     creator: CreatorContext,
//     partyId: string,
//     opts: { excessAction?: "refund" | "items"; extraLabel?: string } = {},
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);

//     const ch0 = await this.chargesOf(creator.tenantId, party.id);
//     const grand0 = r2(Number(party.finalTotal) + ch0.net);

//     // a cashier can't close a free (Rs 0) bill; a manager must set the rate or
//     // knowingly mark it complimentary.
//     if (creator.role === "cashier" && grand0 <= 0) {
//       throw new ForbiddenError(
//         "This bill is Rs 0 - ask a manager to set the rate (or approve it as complimentary) before settling",
//       );
//     }

//     let excessHandled = 0;
//     let excessAction: string | null = null;

//     await sequelize.transaction(async (transaction: Transaction) => {
//       // lock the party row so two people can't settle it at the same time
//       const fresh = await Party.findOne({
//         where: { id: party.id, tenantId: creator.tenantId },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });
//       if (!fresh || fresh.settledAt) {
//         throw new BadRequestError("This party is already settled");
//       }
//       let booking: Booking | null = null;
//       if (fresh.bookingId) {
//         booking = await Booking.findOne({
//           where: { id: fresh.bookingId, tenantId: creator.tenantId },
//           transaction,
//           lock: transaction.LOCK.UPDATE,
//         });
//         if (booking?.status === "cancelled") {
//           throw new BadRequestError(
//             "This party's booking is cancelled, so it can't be settled",
//           );
//         }
//         const ch = await this.chargesOf(
//           creator.tenantId,
//           fresh.id,
//           transaction,
//         );
//         let grand = r2(Number(fresh.finalTotal) + ch.net);
//         const paid = await this.paidOnBooking(
//           creator.tenantId,
//           fresh.bookingId,
//           transaction,
//         );
//         if (paid + 0.005 < grand) {
//           throw new BadRequestError(
//             `₹${r2(grand - paid)} is still due (bill ₹${grand}, paid ₹${paid}). Collect it first, then settle.`,
//           );
//         }
//         const excess = r2(paid - grand);
//         if (excess > 0.005) {
//           if (!opts.excessAction) {
//             throw new BadRequestError(
//               `₹${excess} more was paid than the bill (₹${grand}). Choose what to do with it: hand it back, or add it to the bill as extra items.`,
//             );
//           }
//           if (creator.role === "cashier") {
//             throw new ForbiddenError(
//               "More was paid than the bill - ask a manager to settle this one",
//             );
//           }
//           if (opts.excessAction === "refund") {
//             await refundAmountInTx(
//               {
//                 tenantId: creator.tenantId,
//                 booking: booking!,
//                 amount: excess,
//                 reason: `Paid more than the final bill of party "${fresh.label}"`,
//                 actorId: creator.userId,
//               },
//               transaction,
//             );
//           } else {
//             await PartyCharge.create(
//               {
//                 tenantId: creator.tenantId,
//                 locationId: fresh.locationId,
//                 partyId: fresh.id,
//                 kind: "extra",
//                 label: (opts.extraLabel?.trim() || "Extra items").slice(0, 150),
//                 qty: 1,
//                 unitAmount: excess.toFixed(2),
//                 amount: excess.toFixed(2),
//                 createdBy: creator.userId,
//               } as any,
//               { transaction },
//             );
//             grand = r2(grand + excess);
//           }
//           excessHandled = excess;
//           excessAction = opts.excessAction;
//         }
//         // the booking carries the final bill and is completed with the party
//         const updates: any = { price: grand.toFixed(2) };
//         if (booking && booking.status !== "completed") {
//           updates.status = "completed";
//         }
//         await Booking.update(updates, {
//           where: { id: fresh.bookingId, tenantId: creator.tenantId },
//           transaction,
//         });
//       }
//       await fresh.update(
//         { settledAt: new Date(), settledBy: creator.userId } as any,
//         { transaction },
//       );
//     });

//     const ch1 = await this.chargesOf(creator.tenantId, party.id);
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary: `Party "${party.label}" settled at ₹${r2(
//         Number(party.finalTotal) + ch1.net,
//       )}`.slice(0, 300),
//       meta: {
//         event: "party_settled",
//         finalTotal: Number(party.finalTotal),
//         chargesTotal: ch1.net,
//         waivedTotal: ch1.waived,
//         cardCount: party.cardCount,
//         cardsReturned: party.cardsReturned ?? null,
//         excessHandled,
//         excessAction,
//       },
//     });

//     // the event is over and paid for: switch every party card off.
//     const decommission = await this.decommissionAllCards(creator, partyId);

//     const bill: any = await this.getBill(creator, partyId);
//     bill.decommission = decommission;
//     bill.excessHandled = excessHandled;
//     return bill;
//   }

//   private async findAccessible(creator: CreatorContext, partyId: string) {
//     const party = await Party.findOne({
//       where: { id: partyId, tenantId: creator.tenantId },
//     });
//     if (!party) {
//       throw new NotFoundError("Party not found");
//     }
//     this.assertLocationAllowed(creator, party.locationId);
//     return party;
//   }

//   private toDetail(
//     party: Party,
//     cards: Card[],
//     bookingStatus: string | null = null,
//   ) {
//     return {
//       id: party.id,
//       locationId: party.locationId,
//       bookingId: party.bookingId,
//       // NEW - lets the frontend tell "this event is actually over"
//       // (the booking is completed/cancelled) apart from "this party
//       // record was voided" - different concepts, see getParty's
//       // comment. null when there's no linked booking at all.
//       bookingStatus,
//       packageId: party.packageId,
//       customerPackageId: party.customerPackageId,
//       label: party.label,
//       category: party.category,
//       cardCount: party.cardCount,
//       unitPrice: party.unitPrice,
//       listTotal: party.listTotal,
//       discountAmount: party.discountAmount,
//       discountPct:
//         Number(party.listTotal) > 0
//           ? Number(
//               (
//                 (Number(party.discountAmount) / Number(party.listTotal)) *
//                 100
//               ).toFixed(2),
//             )
//           : 0,
//       discountReason: party.discountReason,
//       finalTotal: party.finalTotal,
//       softPlayMinutes: party.softPlayMinutes,
//       gameEntitlements: party.gameEntitlements,
//       status: party.status,
//       // NEW - open / settled / voided
//       billingStatus: this.billingStatusOf(party),
//       settledAt: party.settledAt ?? null,
//       createdAt: party.createdAt,
//       // NEW - same flag as listParties' row mapping (see that
//       // comment): true only while at least one of these cards is
//       // still a live Game Card, not yet reset back to "customer" by
//       // decommissionAllCards. Derived here from the actual cards just
//       // fetched, rather than a second query, since every caller of
//       // toDetail already has them in hand.
//       hasCardsToDecommission: cards.some((c) => c.cardType !== "customer"),
//       cards: cards.map((c) => ({
//         id: c.id,
//         rfidUid: c.rfidUid,
//         status: c.status,
//         expiresAt: c.expiresAt,
//       })),
//     };
//   }
// }

// export default new PartyService();

// // src/services/party.service.ts
// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import Party from "../db/models/party";
// import Card from "../db/models/card";
// import PartyCardAssignment from "../db/models/partyCardAssignment";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import cashDrawerService from "./cashDrawer.service";
// import Package from "../db/models/package";
// import Location from "../db/models/location";
// import User from "../db/models/user";
// import Customer from "../db/models/customer";
// import Device from "../db/models/device";
// import cardService from "./card.service";
// import cardRepository from "../repositories/card.repository";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// import auditLogService from "./auditLog.service";
// import {
//   CreatePartyDTO,
//   ListPartiesDTO,
//   AddCardsToPartyDTO,
//   SetPartyPricingDTO,
//   RemovePartyCardsDTO,
// } from "../dto/party.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import { istDayBounds } from "../utils/date.util";
// import { assertDevicesUsable } from "../utils/deviceAccess.util";

// // MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// // writes into a walk-in booking's `notes` field when it auto-creates
// // one behind the scenes. This is the ONLY way voidParty (below) can
// // tell "a booking that only ever existed FOR this party, safe to
// // cancel outright" apart from "a real booking a customer actually
// // made, never touch it" - there is no boolean flag on Booking for
// // this (adding one is a schema migration; this marker needed none).
// const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

// // NEW - a store manager can discount a party by at most this much on their
// // own. Anything bigger needs the super admin. Cashiers can't discount at all.
// const MANAGER_MAX_DISCOUNT_PCT = 10;
// const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class PartyService {
//   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage parties at your own branch",
//       );
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // The core of Phase C: creates ONE party record and issues EVERY
//   // one of its cards in a single call, all inside one transaction -
//   // if any card fails (a duplicate RFID, say), the whole party is
//   // rolled back, never left half-issued.
//   //
//   // List price vs. final price, explicitly: cards.length x unitPrice
//   // is the LIST total - what the package/rate actually says N cards
//   // should cost. finalTotal is what the manager actually agreed with
//   // the customer. The difference becomes discountAmount, and is only
//   // ever allowed WITH a reason attached - that reason, and the
//   // discount's size, are exactly what shows a super admin in the EOD
//   // report later (Phase D) when a manager gave money off.
//   // ══════════════════════════════════════════════════════════════
//   // NEW - who may give how much discount (see MANAGER_MAX_DISCOUNT_PCT).
//   private assertDiscountAllowed(
//     creator: CreatorContext,
//     discountAmount: number,
//     listTotal: number,
//   ) {
//     if (discountAmount <= 0.004) return;
//     if (creator.role === "tenant_super_admin") return;
//     if (creator.role === "location_admin") {
//       const pct = listTotal > 0 ? (discountAmount / listTotal) * 100 : 100;
//       if (pct > MANAGER_MAX_DISCOUNT_PCT + 0.0001) {
//         throw new ForbiddenError(
//           `A manager can give at most ${MANAGER_MAX_DISCOUNT_PCT}% discount (this one is ${pct.toFixed(1)}%). Ask the super admin for a bigger discount.`,
//         );
//       }
//       return;
//     }
//     throw new ForbiddenError(
//       `Only a manager (up to ${MANAGER_MAX_DISCOUNT_PCT}%) or the super admin can give a discount`,
//     );
//   }

//   // NEW - total money received on a party's booking so far.
//   private async paidOnBooking(
//     tenantId: string,
//     bookingId: string | null,
//     transaction?: Transaction,
//   ): Promise<number> {
//     if (!bookingId) return 0;
//     const rows = await BookingPayment.findAll({
//       where: { tenantId, bookingId },
//       attributes: ["amount"],
//       transaction,
//     });
//     return r2(rows.reduce((sum, r) => sum + Number(r.amount), 0));
//   }

//   // NEW - the bill can only be changed while the party is open.
//   private assertOpen(party: Party) {
//     if (party.status === "voided") {
//       throw new BadRequestError("This party is voided");
//     }
//     if (party.settledAt) {
//       throw new BadRequestError(
//         "This party is already settled - the bill is locked and nothing can be added, removed or discounted any more",
//       );
//     }
//   }

//   // NEW - a card counts as "used" once any of its games was played or a
//   // soft-play session was started on it. Used cards are never taken off.
//   private async usedCardIds(
//     tenantId: string,
//     cardIds: string[],
//   ): Promise<Set<string>> {
//     const used = new Set<string>();
//     if (!cardIds.length) return used;
//     const ent = (await sequelize.query(
//       `SELECT DISTINCT card_id AS id FROM card_game_entitlements
//         WHERE tenant_id = :tenantId AND card_id IN (:ids) AND plays_used > 0`,
//       { replacements: { tenantId, ids: cardIds }, type: "SELECT" as any },
//     )) as any[];
//     for (const r of ent) used.add(String(r.id));
//     try {
//       const sp = (await sequelize.query(
//         `SELECT DISTINCT card_id AS id FROM soft_play_sessions WHERE card_id IN (:ids)`,
//         { replacements: { ids: cardIds }, type: "SELECT" as any },
//       )) as any[];
//       for (const r of sp) used.add(String(r.id));
//     } catch {
//       // soft play isn't installed on every deployment - then nothing is used
//     }
//     return used;
//   }

//   // NEW - keep the booking's price equal to the party's final total (the same
//   // rule createParty already follows).
//   private async syncBookingPrice(
//     party: Party,
//     finalTotal: number,
//     transaction: Transaction,
//   ) {
//     if (!party.bookingId) return;
//     await Booking.update({ price: finalTotal.toFixed(2) } as any, {
//       where: { id: party.bookingId, tenantId: party.tenantId },
//       transaction,
//     });
//   }

//   async createParty(creator: CreatorContext, data: CreatePartyDTO) {
//     this.assertLocationAllowed(creator, data.locationId);

//     let pkg: Package | null = null;
//     if (data.packageId) {
//       pkg = await Package.findOne({
//         where: { id: data.packageId, tenantId: creator.tenantId },
//       });
//       if (!pkg) {
//         throw new BadRequestError(`Package ${data.packageId} not found`);
//       }
//     }

//     let booking: Booking | null = null;
//     if (data.bookingId) {
//       booking = await Booking.findOne({
//         where: { id: data.bookingId, tenantId: creator.tenantId },
//       });
//       if (!booking) {
//         throw new BadRequestError(`Booking ${data.bookingId} not found`);
//       }
//       if (booking.locationId !== data.locationId) {
//         throw new BadRequestError(
//           "This booking belongs to a different branch than this party",
//         );
//       }
//       if (booking.status === "cancelled") {
//         throw new BadRequestError(
//           "Can't create a party against a cancelled booking",
//         );
//       }
//     }

//     // NEW - games: use what was sent, else the package's preset games.
//     const devices =
//       data.devices && data.devices.length > 0
//         ? data.devices
//         : ((pkg?.defaultDevices as any[] | null) ?? []).map((d: any) => ({
//             deviceId: d.deviceId,
//             ...(d.maxPlays != null ? { maxPlays: d.maxPlays } : {}),
//           }));
//     if (devices.length === 0) {
//       throw new BadRequestError(
//         "At least one allowed game is required for a party card (pick games, or choose a package that has games set)",
//       );
//     }
//     // NEW - games may come from any branch the caller is allowed to use
//     // (super admin: all branches of the tenant).
//     // Games of a package the caller may use are pre-approved by the super
//     // admin (this is how a 2-branch package works for a branch manager).
//     const pkgPreset: string[] =
//       pkg &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(pkg.locationId))
//         ? ((pkg.defaultDevices as any[] | null) ?? []).map(
//             (d: any) => d.deviceId,
//           )
//         : [];
//     await assertDevicesUsable(
//       creator,
//       devices.map((d: any) => d.deviceId),
//       pkgPreset,
//     );

//     const cardCount = data.cards.length;
//     // FIXED - a packageId used to only supply the DEFAULT rate; a
//     // caller-supplied unitPrice silently overrode it with no check
//     // that it matched, so a package's real price could be undercut
//     // (e.g. sent as ₹1 instead of the package's real ₹500) with zero
//     // discountReason, zero audit trail, and no flag in EOD's
//     // Discount Breakdown - the exact discount-accounting path this
//     // schema otherwise enforces everywhere else. Once a package is
//     // given, its basePrice is now the ONLY source for unitPrice; the
//     // only way to charge less is finalTotal + a reason, same as
//     // every other discount in this codebase.
//     // CHANGED - no rate at all is allowed now (0 = "to be settled later").
//     const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice ?? 0);
//     const listTotal = Number((unitPrice * cardCount).toFixed(2));
//     const finalTotal = data.finalTotal ?? listTotal;

//     if (finalTotal > listTotal) {
//       throw new BadRequestError(
//         `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
//       );
//     }
//     const discountAmount = Number((listTotal - finalTotal).toFixed(2));
//     if (discountAmount > 0 && !data.discountReason) {
//       throw new BadRequestError(
//         `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
//       );
//     }
//     // NEW - manager max 10%, cashier none, super admin any.
//     this.assertDiscountAllowed(creator, discountAmount, listTotal);
//     // NEW - the agreed total can't be below what's already been collected on
//     // this booking (there are no refunds).
//     if (booking) {
//       const alreadyPaid = await this.paidOnBooking(
//         creator.tenantId,
//         booking.id,
//       );
//       if (finalTotal + 0.005 < alreadyPaid) {
//         throw new BadRequestError(
//           `₹${alreadyPaid} advance is already collected, but ${cardCount} card(s) come to only ₹${finalTotal}. The party total can't be below the advance - add more cards, ask a manager to raise the rate, or cancel the booking and refund the advance.`,
//         );
//       }
//     }

//     // Duplicate RFIDs within the same request would otherwise let one
//     // physical tag silently claim two of the party's "N cards" -
//     // caught here, before any card is touched, rather than as a
//     // confusing partial failure mid-transaction.
//     const rfids = data.cards.map((c) => c.rfidUid);
//     if (new Set(rfids).size !== rfids.length) {
//       throw new BadRequestError(
//         "The same RFID was listed more than once for this party",
//       );
//     }

//     const result = await sequelize.transaction(
//       async (transaction: Transaction) => {
//         const party = await Party.create(
//           {
//             tenantId: creator.tenantId,
//             locationId: data.locationId,
//             bookingId: data.bookingId ?? null,
//             packageId: data.packageId ?? null,
//             customerPackageId: data.customerPackageId ?? null,
//             label: data.label.trim(),
//             category: data.category,
//             cardCount,
//             unitPrice: unitPrice.toFixed(2),
//             listTotal: listTotal.toFixed(2),
//             discountAmount: discountAmount.toFixed(2),
//             discountReason: data.discountReason ?? null,
//             finalTotal: finalTotal.toFixed(2),
//             softPlayMinutes: data.softPlayMinutes ?? null,
//             gameEntitlements: devices,
//             createdBy: creator.userId,
//           } as any,
//           { transaction },
//         );

//         const cards: Card[] = [];
//         for (const c of data.cards) {
//           const card = await cardService.issueGameCardWithinTransaction(
//             creator,
//             {
//               cardType: "party",
//               locationId: data.locationId,
//               rfidUid: c.rfidUid,
//               devices,
//               validForMinutes: data.durationMinutes,
//               partyLabel: data.label.trim(),
//               customerPackageId: data.customerPackageId,
//               partyId: party.id,
//             } as any,
//             transaction,
//           );
//           cards.push(card);
//         }

//         // The party's final price is the authoritative, final charge -
//         // sync it onto the booking so balanceDue (computed as
//         // booking.price - amountPaid, in booking.service.ts) is
//         // correct the moment the party is created, without needing a
//         // separate "edit booking price" step.
//         if (booking) {
//           await booking.update({ price: finalTotal.toFixed(2) } as any, {
//             transaction,
//           });
//         }

//         return { party, cards };
//       },
//     );

//     return this.toDetail(result.party, result.cards);
//   }

//   async getParty(creator: CreatorContext, partyId: string) {
//     const party = await this.findAccessible(creator, partyId);
//     const cards = await Card.findAll({ where: { partyId: party.id } });
//     // NEW - the linked booking's status, so the frontend can tell "this
//     // event is over" (booking completed/cancelled) apart from "this
//     // party record was a mistake" (party.status === voided) - two
//     // genuinely different things that used to look identical to the
//     // UI (addCardsToPartyModal had no way to know the event was
//     // already over, so it would happily let staff add cards to a
//     // finished party and only find out from a cryptic 400 on submit).
//     const booking = party.bookingId
//       ? await Booking.findOne({
//           where: { id: party.bookingId, tenantId: creator.tenantId },
//           attributes: ["id", "status"],
//         })
//       : null;
//     return this.toDetail(party, cards, booking?.status ?? null);
//   }

//   async listParties(creator: CreatorContext, filters: ListPartiesDTO) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (filters.bookingId) where.bookingId = filters.bookingId;
//     // FIXED - was new Date(`${dateStr}T00:00:00`) with no UTC offset,
//     // which this codebase's date.util.ts header comment exists
//     // specifically to warn against: parsed in the SERVER's timezone
//     // (UTC on Railway), not IST, silently shifting the whole day's
//     // filter by 5h30m. A party created just after midnight IST could
//     // be missed when filtering for "today," or wrongly included when
//     // filtering for "yesterday." Every other report in this codebase
//     // already uses istDayBounds - this was the one file that didn't.
//     if (filters.startDate || filters.endDate) {
//       const { start, end } = istDayBounds(
//         filters.startDate ?? filters.endDate!,
//         filters.endDate ?? filters.startDate,
//       );
//       where.createdAt = {};
//       if (filters.startDate) where.createdAt[Op.gte] = start;
//       if (filters.endDate) where.createdAt[Op.lte] = end;
//     }

//     // FIXED - the real cause of GET /parties 500ing every time
//     // ("You have an error in your SQL syntax ... near ''20''" - a
//     // LIMIT clause with a quoted string instead of a number). This
//     // route has no validateRequestQuery/Zod coercion on it (unlike
//     // POST /parties), so req.query.page/pageSize always arrive as
//     // STRINGS straight off the URL ("20", not 20). "20" > 0 is still
//     // true in JS, so the old `filters.pageSize && filters.pageSize >
//     // 0 ? filters.pageSize : 25` kept the STRING "20" instead of
//     // falling through to the numeric default - and Sequelize/mysql2
//     // renders a string `limit` as a quoted literal, which MySQL
//     // rejects outright. Number(...) here forces a real number before
//     // it ever reaches Sequelize.
//     const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
//     const pageSize =
//       Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 25;

//     const { rows, count } = await Party.findAndCountAll({
//       where,
//       include: [
//         { model: Location, attributes: ["id", "name"] },
//         { model: User, as: "creator", attributes: ["id", "name"] },
//         // NEW - status only, just enough for the list view to grey out
//         // "Add Cards" once the event is actually over (booking
//         // completed/cancelled) without a separate request per row.
//         { model: Booking, attributes: ["id", "status"], required: false },
//       ],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     // NEW - one grouped count query for this whole page of parties,
//     // rather than a per-row lookup, to answer "is there anything LEFT
//     // to decommission here" without fetching every card's full row.
//     // A card still counts as "not yet decommissioned" as long as its
//     // cardType hasn't been reset back to "customer" -
//     // decommissionGameCard (card.service.ts) is what flips that, and
//     // decommissionAllCards (below) is what loops it per card - once
//     // every one of a party's cards has gone through that, this count
//     // drops to zero and the frontend can stop offering the button
//     // (same party staff don't need to repeat, and no misleading
//     // "0 decommissioned" toast if they tried anyway).
//     const partyIds = rows.map((p: any) => p.id);
//     const undecommissionedCounts =
//       partyIds.length > 0
//         ? await Card.findAll({
//             where: {
//               partyId: { [Op.in]: partyIds },
//               cardType: { [Op.ne]: "customer" },
//             },
//             attributes: [
//               "partyId",
//               [sequelize.fn("COUNT", sequelize.col("id")), "count"],
//             ],
//             group: ["partyId"],
//             raw: true,
//           })
//         : [];
//     const undecommissionedByParty = new Map<string, number>(
//       undecommissionedCounts.map((r: any) => [r.partyId, Number(r.count)]),
//     );

//     // NEW - when each listed party's cards stop working (latest card expiry),
//     // so the POS can show "time left" on every running party.
//     const endRows =
//       partyIds.length > 0
//         ? ((await Card.findAll({
//             where: { partyId: { [Op.in]: partyIds } },
//             attributes: [
//               "partyId",
//               [sequelize.fn("MAX", sequelize.col("expires_at")), "endsAt"],
//             ],
//             group: ["partyId"],
//             raw: true,
//           })) as any[])
//         : [];
//     const endsAtByParty = new Map<string, any>(
//       endRows.map((r: any) => [r.partyId, r.endsAt]),
//     );

//     // NEW - how much has been collected on each listed party's booking.
//     const bookingIds = rows.map((p: any) => p.bookingId).filter(Boolean);
//     const paidRows =
//       bookingIds.length > 0
//         ? ((await BookingPayment.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               bookingId: { [Op.in]: bookingIds },
//             },
//             attributes: [
//               "bookingId",
//               [sequelize.fn("SUM", sequelize.col("amount")), "paid"],
//             ],
//             group: ["bookingId"],
//             raw: true,
//           })) as any[])
//         : [];
//     const paidByBooking = new Map<string, number>(
//       paidRows.map((r: any) => [r.bookingId, Number(r.paid)]),
//     );

//     return {
//       parties: rows.map((p: any) => ({
//         id: p.id,
//         label: p.label,
//         category: p.category,
//         cardCount: p.cardCount,
//         listTotal: p.listTotal,
//         discountAmount: p.discountAmount,
//         discountReason: p.discountReason,
//         finalTotal: p.finalTotal,
//         status: p.status,
//         // NEW - open/settled/voided + money collected vs still due
//         billingStatus: this.billingStatusOf(p),
//         settledAt: p.settledAt ?? null,
//         bookingId: p.bookingId ?? null,
//         endsAt: endsAtByParty.get(p.id) ?? null,
//         // NEW - the party's own per-card rate (POS 'add card' uses it)
//         unitPrice: Number(p.unitPrice),
//         amountPaid: r2(paidByBooking.get(p.bookingId) ?? 0),
//         balanceDue: p.bookingId
//           ? Math.max(
//               0,
//               r2(Number(p.finalTotal) - (paidByBooking.get(p.bookingId) ?? 0)),
//             )
//           : 0,
//         // NEW - "completed"/"cancelled" means the event is over, even
//         // though the PARTY record itself is still "active" (status
//         // only ever flips to "voided" for a mistaken entry - two
//         // different concepts, see getParty's comment).
//         bookingStatus: p.Booking?.status ?? null,
//         // NEW - true only while at least one of this party's cards is
//         // still a live Game Card (not yet reset to "customer"). Once
//         // decommissionAllCards has gone through every card, this goes
//         // false and the frontend hides the "Decommission All Cards"
//         // button instead of leaving it there to be clicked again on
//         // an already-empty party.
//         hasCardsToDecommission: (undecommissionedByParty.get(p.id) ?? 0) > 0,
//         branchName: p.Location?.name ?? null,
//         createdByName: p.creator?.name ?? null,
//         createdAt: p.createdAt,
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW - adds MORE cards to a party that's already running (e.g. 5
//   // kids got cards already, 2 more just showed up for the SAME
//   // birthday party) - without creating a second, disconnected Party
//   // record. Every new card is issued with the SAME partyId as the
//   // existing ones (via issueGameCardWithinTransaction's partyId
//   // param, exactly like createParty uses it above), so its usage -
//   // device taps, soft play, everything the Game Card Usage Report and
//   // getParty's own card list already query by partyId - ties back to
//   // this one party automatically. There is nothing to "link up"
//   // afterwards; this is the whole point of this endpoint existing.
//   //
//   // Two things are deliberately COPIED from the party's own existing,
//   // still-active cards rather than asked for again in the request:
//   //   - which games/devices the new cards can play (the party's own
//   //     gameEntitlements - every card in one party plays the same
//   //     games, same as createParty's rule)
//   //   - WHEN the new cards expire - BY DEFAULT they get the party's
//   //     REMAINING time (an existing active card's expiresAt minus
//   //     now), not a fresh full duration. A kid who joins an hour into
//   //     a 2-hour party can't end up with cards valid for a fresh 2
//   //     hours of their own; they stop when the rest of the party does.
//   //     Passing data.durationMinutes explicitly OVERRIDES this and
//   //     gives the new cards their own fresh window instead - staff's
//   //     call, for whenever that's genuinely what's needed (the event
//   //     itself ran long, say).
//   // If every one of the party's existing cards has already expired
//   // or been decommissioned AND no explicit durationMinutes was given,
//   // there's nothing to match the new cards' timing against - this
//   // throws (telling the caller to pass a custom duration, or create a
//   // fresh party) rather than silently guessing a window.
//   //
//   // Pricing: defaults to the party's own existing unitPrice for the
//   // new cards, ADDED ON TOP of the party's existing cardCount/
//   // listTotal/finalTotal/discountAmount - same list-vs-final/
//   // discount-reason accounting createParty enforces, just scoped to
//   // this top-up batch. A discount reason already on the party is left
//   // untouched unless THIS batch itself needs one.
//   // ══════════════════════════════════════════════════════════════
//   async addCardsToParty(
//     creator: CreatorContext,
//     partyId: string,
//     data: AddCardsToPartyDTO,
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     if (party.status === "voided") {
//       throw new BadRequestError(
//         "This party is voided - create a new party instead of adding cards to it",
//       );
//     }
//     // NEW - a settled party is locked.
//     this.assertOpen(party);
//     // NEW - a cashier can't undercut the party's rate for the new cards
//     // (that would be a discount with no reason / no cap).
//     if (
//       creator.role === "cashier" &&
//       data.unitPrice != null &&
//       Math.abs(Number(data.unitPrice) - Number(party.unitPrice)) > 0.004
//     ) {
//       throw new ForbiddenError(
//         "Only a manager or the super admin can change the per-card rate",
//       );
//     }

//     // NEW - once the linked booking is completed (or cancelled), the
//     // event is over - no custom durationMinutes override should be
//     // able to sneak new cards in after that, which is exactly the
//     // loophole a "match" vs "custom" duration choice would otherwise
//     // leave open (match-mode already throws once cards expire, but
//     // custom-mode has no natural stopping point of its own). Void
//     // stays available regardless - voiding a party is correcting a
//     // mistaken record, a different action from issuing new cards for
//     // a finished event, and the two shouldn't be coupled.
//     if (party.bookingId) {
//       const booking = await Booking.findOne({
//         where: { id: party.bookingId, tenantId: creator.tenantId },
//         attributes: ["id", "status"],
//       });
//       if (
//         booking &&
//         (booking.status === "completed" || booking.status === "cancelled")
//       ) {
//         throw new BadRequestError(
//           `This party's booking is already ${booking.status} - the event is over, so no more cards can be added. Decommission the party's cards instead if they need freeing up.`,
//         );
//       }
//     }

//     const rfids = data.cards.map((c) => c.rfidUid);
//     if (new Set(rfids).size !== rfids.length) {
//       throw new BadRequestError(
//         "The same RFID was listed more than once for this request",
//       );
//     }

//     // Timing: "match" (default - data.durationMinutes omitted) copies
//     // the REMAINING time off one of the party's own still-active
//     // cards, via the latest-expiring one as the template. An explicit
//     // data.durationMinutes instead gives these new cards their OWN
//     // fresh window, deliberately independent of the rest of the
//     // party - for when staff genuinely wants that (the event itself
//     // got extended, say), not just as a default anyone could land on
//     // by accident.
//     let validForMinutes: number;
//     if (data.durationMinutes != null) {
//       validForMinutes = Math.max(1, Math.round(data.durationMinutes));
//     } else {
//       const existingCards = await Card.findAll({
//         where: { partyId: party.id, status: "active" },
//         order: [["expiresAt", "DESC"]],
//       });
//       const template = existingCards[0];
//       if (!template) {
//         throw new BadRequestError(
//           "None of this party's cards are still active, so there's nothing to match the new cards' timing to - give these new cards a custom duration instead, or create a new party",
//         );
//       }
//       const remainingMs = template.expiresAt
//         ? new Date(template.expiresAt as any).getTime() - Date.now()
//         : null;
//       if (remainingMs == null || remainingMs <= 0) {
//         throw new BadRequestError(
//           "This party's cards have already expired - give these new cards a custom duration instead, or create a new party",
//         );
//       }
//       validForMinutes = Math.max(1, Math.round(remainingMs / 60_000));
//     }

//     const newCardCount = data.cards.length;
//     const unitPrice =
//       data.unitPrice != null ? Number(data.unitPrice) : Number(party.unitPrice);
//     const listTotalForNew = Number((unitPrice * newCardCount).toFixed(2));
//     const finalTotalForNew = data.finalTotal ?? listTotalForNew;

//     if (finalTotalForNew > listTotalForNew) {
//       throw new BadRequestError(
//         `The agreed total (₹${finalTotalForNew}) can't be MORE than the list price for these new cards (₹${listTotalForNew}) - adjust the rate or card count instead if more should genuinely be charged.`,
//       );
//     }
//     const discountForNew = Number(
//       (listTotalForNew - finalTotalForNew).toFixed(2),
//     );
//     if (discountForNew > 0 && !data.discountReason) {
//       throw new BadRequestError(
//         `A reason is required to discount ₹${discountForNew} off these new cards' list price (₹${listTotalForNew} → ₹${finalTotalForNew}).`,
//       );
//     }

//     // NEW - manager max 10%, cashier none, super admin any.
//     this.assertDiscountAllowed(creator, discountForNew, listTotalForNew);

//     const devices = (party.gameEntitlements as any) ?? [];

//     await sequelize.transaction(async (transaction: Transaction) => {
//       for (const c of data.cards) {
//         await cardService.issueGameCardWithinTransaction(
//           creator,
//           {
//             cardType: "party",
//             locationId: party.locationId,
//             rfidUid: c.rfidUid,
//             devices,
//             validForMinutes,
//             partyLabel: party.label,
//             customerPackageId: party.customerPackageId ?? undefined,
//             partyId: party.id,
//           } as any,
//           transaction,
//         );
//       }

//       await party.update(
//         {
//           cardCount: party.cardCount + newCardCount,
//           listTotal: (Number(party.listTotal) + listTotalForNew).toFixed(2),
//           discountAmount: (
//             Number(party.discountAmount) + discountForNew
//           ).toFixed(2),
//           discountReason:
//             discountForNew > 0 ? data.discountReason : party.discountReason,
//           finalTotal: (Number(party.finalTotal) + finalTotalForNew).toFixed(2),
//         } as any,
//         { transaction },
//       );
//       // FIXED - the booking's price used to stay at the OLD total when cards
//       // were added, so "balance due" never grew with them.
//       await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
//     });

//     const allCards = await Card.findAll({ where: { partyId: party.id } });
//     return this.toDetail(party, allCards);
//   }

//   // Voids a party WITHOUT touching the physical cards themselves -
//   // they stay exactly as issued (still active, still usable for the
//   // rest of the event). This only corrects the PARTY RECORD (a
//   // mistaken entry, a duplicate party created by accident) and its
//   // card-count/revenue reporting - matching the same isReversed /
//   // isVoided pattern already used throughout this codebase
//   // (wallet_transactions, party_card_assignments). If the cards
//   // themselves genuinely need freeing up, decommissionGameCard
//   // (card.service.ts) handles that separately, per card.
//   //
//   // ══════════════════════════════════════════════════════════════
//   // FIXED - a confirmed real bug, found while testing: voiding a
//   // walk-in party used to leave its auto-created Booking (see
//   // CreatePartyModal.jsx's EOD NOTE) sitting there with status
//   // "confirmed" forever. That stale booking then collided with
//   // booking.service.ts's assertNoConflict same-day/same-
//   // location/overlapping-time check the NEXT time a walk-in party was
//   // created that day - the exact "This transaction already went
//   // through..." / 409 error reported after voiding one party and
//   // trying to create another. Now, voiding a party that has a linked
//   // booking ALSO cancels that booking - but ONLY when it's safe to:
//   // the booking's notes carry AUTO_WALKIN_BOOKING_MARKER, meaning it
//   // was created FOR this party and nothing else ever used it. A real
//   // booking a customer actually made (picked from the "Linked
//   // booking" dropdown instead of walk-in) is never touched - only its
//   // `price` was ever synced by createParty, never its lifecycle.
//   //
//   // Money already collected on that booking is NEVER edited on the
//   // original BookingPayment row - this codebase never does that
//   // (BookingPayment's own comment: "a payment record is never edited,
//   // only ever appended"). Instead, exactly like a WalletTransaction
//   // reversal or a corrected payment tender elsewhere in this
//   // codebase, an OFFSETTING entry is inserted via
//   // cashDrawerService.reverseMovementsForSource - the original
//   // payment stays on record forever (full audit trail of what was
//   // actually taken), but its effect on the cash drawer's running
//   // balance and on EOD's party-revenue total is now genuinely
//   // reversed, not silently left sitting there. See the matching fix
//   // in eod.service.ts (bookingPayments now excludes a cancelled
//   // booking's payments from its NET total) - these two fixes are a
//   // pair, neither is complete without the other.
//   // ══════════════════════════════════════════════════════════════
//   async voidParty(creator: CreatorContext, partyId: string, reason: string) {
//     const party = await this.findAccessible(creator, partyId);
//     if (party.status === "voided") {
//       throw new BadRequestError("This party is already voided");
//     }
//     // NEW - no refunds, so a settled party can't be voided either. (A test
//     // party is removed by the super admin with "Remove test party".)
//     if (party.settledAt) {
//       throw new BadRequestError(
//         "This party is settled and locked, so it can't be voided. If it was only a test, the super admin can remove it.",
//       );
//     }

//     let bookingCancelled = false;
//     let moneyReversed = 0;

//     await sequelize.transaction(async (transaction: Transaction) => {
//       await party.update(
//         {
//           status: "voided",
//           voidedAt: new Date(),
//           voidedBy: creator.userId,
//           voidReason: reason,
//         } as any,
//         { transaction },
//       );
//       await PartyCardAssignment.update(
//         {
//           isVoided: true,
//           voidedAt: new Date(),
//           voidedBy: creator.userId,
//           voidReason: reason,
//         } as any,
//         { where: { partyId: party.id, isVoided: false }, transaction },
//       );

//       if (party.bookingId) {
//         const booking = await Booking.findOne({
//           where: { id: party.bookingId, tenantId: creator.tenantId },
//           transaction,
//         });
//         if (
//           booking &&
//           booking.status !== "cancelled" &&
//           booking.status !== "completed" &&
//           typeof booking.notes === "string" &&
//           booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER)
//         ) {
//           await booking.update(
//             {
//               status: "cancelled",
//               cancelledBy: creator.userId,
//               cancelledAt: new Date(),
//               cancelledReason: `Auto-created for party "${party.label}", which was voided (${reason})`,
//             } as any,
//             { transaction },
//           );
//           bookingCancelled = true;

//           const payments = await BookingPayment.findAll({
//             where: { bookingId: booking.id, tenantId: creator.tenantId },
//             transaction,
//           });
//           moneyReversed = payments.reduce(
//             (sum, p) => sum + Number(p.amount),
//             0,
//           );

//           // NEW - actually reverse each payment's cash-drawer impact,
//           // not just report the number. Deferred to AFTER this
//           // transaction commits via Sequelize's own afterCommit hook -
//           // the exact same convention cashDrawerHooks.service.ts
//           // already uses for every other cash-drawer side effect in
//           // this codebase, so a cash-drawer reversal can never "stick"
//           // against a party-void that itself got rolled back, and
//           // this transaction never risks a nested-transaction deadlock
//           // against cashDrawerService's own internal locking.
//           const paymentIds = payments.map((p) => p.id);
//           const voidedBy = creator.userId;
//           const partyLabel = party.label;
//           transaction.afterCommit(() => {
//             for (const paymentId of paymentIds) {
//               cashDrawerService
//                 .reverseMovementsForSource(
//                   "booking_payment",
//                   paymentId,
//                   voidedBy,
//                   `Party "${partyLabel}" voided`,
//                 )
//                 .catch((err) =>
//                   console.error(
//                     "[Party] Cash drawer reversal after void failed:",
//                     err,
//                   ),
//                 );
//             }
//           });
//         }
//       }
//     });

//     // NEW - a voided party's cards must stop working. Each card is reset on its
//     // own, so one jammed card never blocks the rest; failures are reported.
//     const decommission = await this.decommissionAllCards(creator, party.id);

//     return {
//       id: party.id,
//       status: "voided",
//       decommission,
//       bookingCancelled,
//       // >0 only when this party's own auto-created booking is the one
//       // that got cancelled AND money was actually taken on it - that
//       // amount's cash-drawer entry (and EOD's party-revenue total) is
//       // now genuinely reversed, not just flagged. If any of it was
//       // physically handed over in cash, that part still needs handing
//       // back to the customer - this fixes the BOOKS, not the drawer.
//       moneyReversed: Number(moneyReversed.toFixed(2)),
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW - the other half of the booking-completion flow: once an
//   // event is actually over, every card issued FOR that party gets
//   // reset back to a blank, reusable customer card in one action,
//   // instead of a manager hunting down and decommissioning each RFID
//   // one by one from the general card list. This is a convenience
//   // wrapper, not a new decommission mechanism - each card still goes
//   // through decommissionGameCard (card.service.ts) exactly as if
//   // done individually, just looped here.
//   //
//   // Deliberately per-card, NOT one shared transaction: decommission-
//   // GameCard already runs its own transaction per call (it has to -
//   // it's also reachable standalone, outside any party context), and
//   // a physical stack of cards being reset has no reason to succeed
//   // or fail as one atomic unit - if 7 of 8 cards reset fine and the
//   // 8th is jammed in a reader mid-tap or already reassigned
//   // elsewhere, the other 7 should stay reset rather than rolling
//   // back just because one was awkward. Results are collected per
//   // card so the caller can see exactly which ones failed and why,
//   // rather than one all-or-nothing error hiding which card was the
//   // problem.
//   //
//   // Already-decommissioned cards (cardType === "customer") are
//   // skipped up front rather than sent into decommissionGameCard,
//   // which would otherwise throw on every single one of them - this
//   // action is meant to be safely repeatable (e.g. called again after
//   // a partial failure) without that noise.
//   // ══════════════════════════════════════════════════════════════
//   async decommissionAllCards(creator: CreatorContext, partyId: string) {
//     const party = await this.findAccessible(creator, partyId);

//     const cards = await Card.findAll({
//       where: { partyId: party.id, cardType: { [Op.ne]: "customer" } },
//     });

//     if (cards.length === 0) {
//       return {
//         id: party.id,
//         decommissioned: 0,
//         failed: [] as { cardId: string; rfidUid: string; error: string }[],
//       };
//     }

//     const failed: { cardId: string; rfidUid: string; error: string }[] = [];
//     let decommissioned = 0;

//     for (const card of cards) {
//       try {
//         await cardService.decommissionGameCard(creator, card.id);
//         decommissioned += 1;
//       } catch (err: any) {
//         failed.push({
//           cardId: card.id,
//           rfidUid: card.rfidUid,
//           error: err?.message ?? "Unknown error",
//         });
//       }
//     }

//     return { id: party.id, decommissioned, failed };
//   }

//   // ---------------------------------------------------------------------
//   // NEW - open bill: see / change / settle a party's amount
//   // ---------------------------------------------------------------------

//   private billingStatusOf(party: Party): "open" | "settled" | "voided" {
//     if (party.status === "voided") return "voided";
//     return party.settledAt ? "settled" : "open";
//   }

//   private maxDiscountPctFor(role: string): number {
//     if (role === "tenant_super_admin") return 100;
//     if (role === "location_admin") return MANAGER_MAX_DISCOUNT_PCT;
//     return 0;
//   }

//   // NEW - audit trail for printed bills. Every bill / test print / reprint
//   // made from the POS leaves one entry ("Audit log" screen, action "export"),
//   // so a test print can never be mistaken for a real bill later. Read-only on
//   // the party itself; a failed audit write never blocks the print.
//   async logBillPrint(
//     creator: CreatorContext,
//     partyId: string,
//     input: {
//       mode?: string;
//       maskedCards?: boolean;
//       detail?: string;
//       combinedWith?: string[];
//     },
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     const mode = ["bill", "test", "reprint"].includes(String(input.mode))
//       ? String(input.mode)
//       : "bill";
//     const detail = ["compact", "standard", "full"].includes(
//       String(input.detail),
//     )
//       ? String(input.detail)
//       : "standard";
//     const actor = await User.findOne({
//       where: { id: creator.userId },
//       attributes: ["name"],
//     });
//     const label =
//       mode === "test" ? "TEST print" : mode === "reprint" ? "Reprint" : "Print";
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorName: actor?.name ?? null,
//       actorRole: creator.role,
//       action: "export",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `${label} of party bill "${party.label}" (${this.billingStatusOf(party)}, ${
//           input.maskedCards === false ? "full" : "masked"
//         } card numbers)`.slice(0, 300),
//       meta: {
//         event: "party_bill_printed",
//         mode,
//         isTest: mode === "test",
//         maskedCards: input.maskedCards !== false,
//         detail,
//         billingStatus: this.billingStatusOf(party),
//         finalTotal: Number(party.finalTotal),
//         cardCount: party.cardCount,
//         combinedWith: Array.isArray(input.combinedWith)
//           ? input.combinedWith.filter((x) => typeof x === "string").slice(0, 10)
//           : [],
//       },
//     });
//     return { logged: true, mode };
//   }

//   // Everything the "Settle party" screen needs in one call.
//   async getBill(creator: CreatorContext, partyId: string) {
//     const party = await this.findAccessible(creator, partyId);

//     const payments = party.bookingId
//       ? await BookingPayment.findAll({
//           where: { tenantId: creator.tenantId, bookingId: party.bookingId },
//           include: [
//             {
//               model: User,
//               as: "RecordedByUser",
//               attributes: ["name"],
//               required: false,
//             },
//           ],
//           order: [["createdAt", "ASC"]],
//         })
//       : [];
//     const amountPaid = r2(payments.reduce((s, p) => s + Number(p.amount), 0));
//     const finalTotal = Number(party.finalTotal);
//     const listTotal = Number(party.listTotal);
//     const discountAmount = Number(party.discountAmount);

//     const cards = await Card.findAll({
//       where: { tenantId: creator.tenantId, partyId: party.id },
//     });
//     const used = await this.usedCardIds(
//       creator.tenantId,
//       cards.map((c) => c.id),
//     );
//     const billingStatus = this.billingStatusOf(party);
//     const balanceDue = Math.max(0, r2(finalTotal - amountPaid));

//     // NEW - everything a PRINTED bill needs, on top of the money figures:
//     // who the guest is, when the event is, who opened it, and for every
//     // card how many plays it made and when (so the bill can list card
//     // numbers with their timings). Read-only; nothing here changes the
//     // existing fields below.
//     const [booking, creatorUser] = await Promise.all([
//       party.bookingId
//         ? Booking.findOne({
//             where: { id: party.bookingId, tenantId: creator.tenantId },
//             attributes: [
//               "guestName",
//               "guestPhone",
//               "customerId",
//               "eventDate",
//               "startTime",
//               "durationHours",
//             ],
//           })
//         : null,
//       party.createdBy
//         ? User.findOne({
//             where: { id: party.createdBy },
//             attributes: ["name"],
//           })
//         : null,
//     ]);
//     let guestName = booking?.guestName ?? null;
//     let guestPhone = booking?.guestPhone ?? null;
//     if ((!guestName || !guestPhone) && booking?.customerId) {
//       const cu = await Customer.findOne({
//         where: { id: booking.customerId, tenantId: creator.tenantId },
//         attributes: ["name", "phone"],
//       });
//       guestName = guestName || cu?.name || null;
//       guestPhone = guestPhone || cu?.phone || null;
//     }
//     // Every card this party ever issued - also the ones already decommissioned
//     // (those no longer sit on the party, but they belong on its bill).
//     const assignsAll = await PartyCardAssignment.findAll({
//       where: { tenantId: creator.tenantId, partyId: party.id },
//       attributes: ["cardId", "rfidUid", "createdAt"],
//       order: [["createdAt", "ASC"]],
//     });
//     const issuedBy = new Map<string, Date>();
//     const rfidOf = new Map<string, string>();
//     for (const a of assignsAll) {
//       if (!issuedBy.has(a.cardId)) issuedBy.set(a.cardId, a.createdAt);
//       rfidOf.set(a.cardId, a.rfidUid);
//     }
//     for (const c of cards) rfidOf.set(c.id, c.rfidUid);
//     const allCardIds = [
//       ...new Set([...cards.map((c) => c.id), ...rfidOf.keys()]),
//     ];
//     // plays made on these cards since THIS party was opened (a party card is
//     // reused for later parties, so older plays must not be counted).
//     // Grouped per card AND per game so the bill can show both.
//     const playRows = allCardIds.length
//       ? ((await sequelize.query(
//           `SELECT card_id AS cardId, device_id AS deviceId, COUNT(*) AS plays,
//                   MIN(created_at) AS firstAt, MAX(created_at) AS lastAt
//              FROM wallet_transactions
//             WHERE tenant_id = :tenantId AND type = 'deduct'
//               AND device_id IS NOT NULL AND card_id IN (:ids)
//               AND created_at >= :since
//               AND (is_reversed = 0 OR is_reversed IS NULL)
//             GROUP BY card_id, device_id`,
//           {
//             replacements: {
//               tenantId: creator.tenantId,
//               ids: allCardIds,
//               // explicit UTC string - a raw Date in `replacements` is
//               // formatted in the server's local zone, DB stores UTC
//               since: new Date(party.createdAt)
//                 .toISOString()
//                 .slice(0, 19)
//                 .replace("T", " "),
//             },
//             type: "SELECT" as any,
//           },
//         )) as any[])
//       : [];
//     const asTime = (v: any) => new Date(v).getTime();
//     // per card
//     const cardAgg = new Map<
//       string,
//       { plays: number; firstAt: any; lastAt: any; games: Map<string, number> }
//     >();
//     // per game
//     const gameAgg = new Map<string, { plays: number; cards: Set<string> }>();
//     for (const r of playRows) {
//       const cid = String(r.cardId);
//       const did = String(r.deviceId);
//       const n = Number(r.plays);
//       const c = cardAgg.get(cid) ?? {
//         plays: 0,
//         firstAt: r.firstAt,
//         lastAt: r.lastAt,
//         games: new Map<string, number>(),
//       };
//       c.plays += n;
//       if (asTime(r.firstAt) < asTime(c.firstAt)) c.firstAt = r.firstAt;
//       if (asTime(r.lastAt) > asTime(c.lastAt)) c.lastAt = r.lastAt;
//       c.games.set(did, (c.games.get(did) ?? 0) + n);
//       cardAgg.set(cid, c);
//       const g = gameAgg.get(did) ?? { plays: 0, cards: new Set<string>() };
//       g.plays += n;
//       g.cards.add(cid);
//       gameAgg.set(did, g);
//     }
//     const onParty = new Set(cards.map((c) => c.id));

//     // Games of this party: what the party was set up with (unlimited, or N
//     // plays per card) plus any game a card actually played.
//     const partyGames: { deviceId: string; maxPlays: number | null }[] = (
//       ((party.gameEntitlements as any[]) ?? []) as any[]
//     )
//       .filter((g) => g && g.deviceId)
//       .map((g) => ({
//         deviceId: String(g.deviceId),
//         maxPlays: g.maxPlays != null ? Number(g.maxPlays) : null,
//       }));
//     const gameIds = [
//       ...new Set([...partyGames.map((g) => g.deviceId), ...gameAgg.keys()]),
//     ];
//     const deviceRows = gameIds.length
//       ? await Device.findAll({
//           where: { id: gameIds, tenantId: creator.tenantId },
//           attributes: ["id", "name"],
//         })
//       : [];
//     const deviceName = new Map<string, string>(
//       deviceRows.map((d) => [d.id, d.name]),
//     );
//     const games = gameIds
//       .map((id) => {
//         const cfg = partyGames.find((g) => g.deviceId === id);
//         const agg = gameAgg.get(id);
//         return {
//           deviceId: id,
//           name: deviceName.get(id) ?? "Game",
//           // included in the package? (false = played but not in the preset)
//           included: !!cfg,
//           unlimited: cfg ? cfg.maxPlays == null : false,
//           maxPlays: cfg ? cfg.maxPlays : null, // per card; null = unlimited
//           plays: agg?.plays ?? 0,
//           cardsPlayed: agg ? agg.cards.size : 0,
//         };
//       })
//       .sort((a, b) => a.name.localeCompare(b.name));

//     const billCards = allCardIds
//       .map((id) => {
//         const pl = cardAgg.get(id);
//         return {
//           id,
//           rfidUid: rfidOf.get(id) ?? "",
//           issuedAt: issuedBy.get(id) ?? null,
//           plays: pl ? pl.plays : 0,
//           firstPlayAt: pl ? pl.firstAt : null,
//           lastPlayAt: pl ? pl.lastAt : null,
//           stillOnParty: onParty.has(id),
//           // plays of this card per game (only games it actually played)
//           gamePlays: pl
//             ? [...pl.games.entries()].map(([deviceId, n]) => ({
//                 deviceId,
//                 name: deviceName.get(deviceId) ?? "Game",
//                 plays: n,
//               }))
//             : [],
//         };
//       })
//       .sort((a, b) => String(a.rfidUid).localeCompare(String(b.rfidUid)));
//     let allPlays = 0;
//     let firstMs = Infinity;
//     let lastMs = -Infinity;
//     for (const c of cardAgg.values()) {
//       allPlays += c.plays;
//       firstMs = Math.min(firstMs, asTime(c.firstAt));
//       lastMs = Math.max(lastMs, asTime(c.lastAt));
//     }
//     const firstPlayAt = cardAgg.size ? new Date(firstMs) : null;
//     const lastPlayAt = cardAgg.size ? new Date(lastMs) : null;

//     return {
//       id: party.id,
//       label: party.label,
//       // NEW - for the printed bill
//       locationId: party.locationId,
//       category: party.category,
//       createdAt: party.createdAt,
//       createdByName: creatorUser?.name ?? null,
//       guestName,
//       guestPhone,
//       eventDate: booking?.eventDate ?? null,
//       startTime: booking?.startTime ?? null,
//       durationHours: booking ? Number(booking.durationHours) : null,
//       totalPlays: allPlays,
//       firstPlayAt,
//       lastPlayAt,
//       bookingId: party.bookingId,
//       billingStatus,
//       settledAt: party.settledAt ?? null,
//       cardCount: party.cardCount,
//       unitPrice: Number(party.unitPrice),
//       listTotal,
//       discountAmount,
//       discountPct: listTotal > 0 ? r2((discountAmount / listTotal) * 100) : 0,
//       discountReason: party.discountReason,
//       finalTotal,
//       amountPaid,
//       balanceDue,
//       canEdit: billingStatus === "open",
//       canSettle:
//         billingStatus === "open" &&
//         (!party.bookingId || amountPaid + 0.005 >= finalTotal),
//       maxDiscountPct: this.maxDiscountPctFor(creator.role),
//       payments: payments.map((p: any) => ({
//         id: p.id,
//         amount: Number(p.amount),
//         tender: p.tender,
//         notes: p.notes,
//         createdAt: p.createdAt,
//         recordedByName: p.RecordedByUser?.name ?? null,
//       })),
//       cards: cards.map((c) => ({
//         id: c.id,
//         rfidUid: c.rfidUid,
//         status: c.status,
//         used: used.has(c.id),
//       })),
//       // NEW - every card of this party (incl. decommissioned ones) with its
//       // plays and first/last tap - the card list of the printed bill
//       billCards,
//       games,
//     };
//   }

//   // Change the rate and/or discount of an OPEN party (this is what you do at
//   // the end of the party, once the discount is finally agreed).
//   async setPricing(
//     creator: CreatorContext,
//     partyId: string,
//     data: SetPartyPricingDTO,
//   ) {
//     // NEW - changing the rate is a price decision (a lower rate = a hidden
//     // discount), so it is manager / super admin only, not just the route.
//     if (creator.role === "cashier") {
//       throw new ForbiddenError(
//         "Only a manager or the super admin can change the rate or discount",
//       );
//     }
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);

//     const oldList = Number(party.listTotal);
//     const oldDiscount = Number(party.discountAmount);
//     const oldFinal = Number(party.finalTotal);
//     const oldUnit = Number(party.unitPrice);

//     const unitPrice = data.unitPrice != null ? data.unitPrice : oldUnit;
//     const listTotal =
//       data.unitPrice != null ? r2(unitPrice * party.cardCount) : oldList;

//     let discountAmount: number;
//     if (data.discountAmount != null) {
//       discountAmount = r2(data.discountAmount);
//     } else if (data.discountPercent != null) {
//       discountAmount = r2((listTotal * data.discountPercent) / 100);
//     } else {
//       // only the rate changed - keep the same discount PERCENT
//       const oldPct = oldList > 0 ? oldDiscount / oldList : 0;
//       discountAmount = r2(listTotal * oldPct);
//     }
//     if (discountAmount > listTotal + 0.004) {
//       throw new BadRequestError(
//         `The discount (₹${discountAmount}) can't be more than the list price (₹${listTotal})`,
//       );
//     }
//     const reason =
//       discountAmount > 0.004
//         ? (data.discountReason ?? party.discountReason ?? null)
//         : null;
//     if (discountAmount > 0.004 && !reason) {
//       throw new BadRequestError(
//         `A reason is required to discount ₹${discountAmount} off ₹${listTotal}`,
//       );
//     }
//     this.assertDiscountAllowed(creator, discountAmount, listTotal);

//     const finalTotal = r2(listTotal - discountAmount);
//     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
//     if (finalTotal + 0.005 < paid) {
//       throw new BadRequestError(
//         `₹${paid} has already been collected, so the party total can't go below that (this would be ₹${finalTotal}). There are no refunds.`,
//       );
//     }

//     await sequelize.transaction(async (transaction: Transaction) => {
//       await party.update(
//         {
//           unitPrice: unitPrice.toFixed(2),
//           listTotal: listTotal.toFixed(2),
//           discountAmount: discountAmount.toFixed(2),
//           discountReason: reason,
//           finalTotal: finalTotal.toFixed(2),
//         } as any,
//         { transaction },
//       );
//       await this.syncBookingPrice(party, finalTotal, transaction);
//     });

//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `Party "${party.label}" bill changed: ₹${oldFinal} → ₹${finalTotal} (discount ₹${discountAmount})`.slice(
//           0,
//           300,
//         ),
//       meta: {
//         event: "party_pricing_changed",
//         before: {
//           unitPrice: oldUnit,
//           listTotal: oldList,
//           discountAmount: oldDiscount,
//           finalTotal: oldFinal,
//         },
//         after: { unitPrice, listTotal, discountAmount, finalTotal },
//         reason,
//       },
//     });

//     return this.getBill(creator, partyId);
//   }

//   // Take UNUSED cards off an open party. They go back to being plain cards and
//   // the bill drops by the same number of cards (same discount percent).
//   async removeCards(
//     creator: CreatorContext,
//     partyId: string,
//     data: RemovePartyCardsDTO,
//   ) {
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);

//     const ids = Array.from(new Set(data.cardIds));
//     const cards = await Card.findAll({
//       where: {
//         id: { [Op.in]: ids },
//         tenantId: creator.tenantId,
//         partyId: party.id,
//       },
//     });
//     if (cards.length !== ids.length) {
//       throw new BadRequestError(
//         "Some of the selected cards don't belong to this party (or were already taken off)",
//       );
//     }
//     const used = await this.usedCardIds(
//       creator.tenantId,
//       cards.map((c) => c.id),
//     );
//     if (used.size > 0) {
//       const names = cards
//         .filter((c) => used.has(c.id))
//         .map((c) => c.rfidUid)
//         .join(", ");
//       throw new BadRequestError(
//         `These cards were already used, so they can't be removed: ${names}. After the party is over, decommission them instead.`,
//       );
//     }
//     const n = cards.length;
//     if (party.cardCount - n < 1) {
//       throw new BadRequestError(
//         "A party must keep at least one card. To cancel the whole party use Void.",
//       );
//     }

//     const oldList = Number(party.listTotal);
//     const oldDiscount = Number(party.discountAmount);
//     const oldFinal = Number(party.finalTotal);
//     const unit = Number(party.unitPrice);
//     const newList = Math.max(0, r2(oldList - n * unit));
//     const pct = oldList > 0 ? oldDiscount / oldList : 0;
//     const newDiscount = r2(newList * pct);
//     const newFinal = r2(newList - newDiscount);
//     const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
//     if (newFinal + 0.005 < paid) {
//       throw new BadRequestError(
//         `₹${paid} has already been collected, so removing these cards would take the bill to ₹${newFinal} - below what was paid. There are no refunds, so keep the cards or adjust the discount first.`,
//       );
//     }

//     await sequelize.transaction(async (transaction: Transaction) => {
//       for (const card of cards) {
//         await cardGameEntitlementRepository.deactivateAllForCard(
//           creator.tenantId,
//           card.id,
//           transaction,
//         );
//         await cardRepository.updateForTenant(
//           creator.tenantId,
//           card.id,
//           {
//             cardType: "customer",
//             status: "unassigned",
//             partyLabel: null,
//             expiresAt: null,
//             customerPackageId: null,
//             partyId: null,
//             assignedAt: null,
//           } as any,
//           { transaction },
//         );
//       }
//       await PartyCardAssignment.update(
//         {
//           isVoided: true,
//           voidedAt: new Date(),
//           voidedBy: creator.userId,
//           voidReason: "Removed from party before use",
//         } as any,
//         {
//           where: {
//             partyId: party.id,
//             cardId: { [Op.in]: cards.map((c) => c.id) },
//             isVoided: false,
//           },
//           transaction,
//         },
//       );
//       await party.update(
//         {
//           cardCount: party.cardCount - n,
//           listTotal: newList.toFixed(2),
//           discountAmount: newDiscount.toFixed(2),
//           discountReason: newDiscount > 0.004 ? party.discountReason : null,
//           finalTotal: newFinal.toFixed(2),
//         } as any,
//         { transaction },
//       );
//       await this.syncBookingPrice(party, newFinal, transaction);
//     });

//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary:
//         `Party "${party.label}": ${n} unused card(s) removed, bill ₹${oldFinal} → ₹${newFinal}`.slice(
//           0,
//           300,
//         ),
//       meta: {
//         event: "party_cards_removed",
//         cardIds: cards.map((c) => c.id),
//         rfidUids: cards.map((c) => c.rfidUid),
//         before: {
//           cardCount: party.cardCount + n,
//           listTotal: oldList,
//           finalTotal: oldFinal,
//         },
//         after: {
//           cardCount: party.cardCount,
//           listTotal: newList,
//           finalTotal: newFinal,
//         },
//       },
//     });

//     return this.getBill(creator, partyId);
//   }

//   // Lock the bill. Only possible once everything has been paid.
//   async settleParty(creator: CreatorContext, partyId: string) {
//     const party = await this.findAccessible(creator, partyId);
//     this.assertOpen(party);

//     // NEW - a cashier can't close a free (Rs 0) bill; a manager must set the
//     // rate or knowingly mark it complimentary.
//     if (creator.role === "cashier" && Number(party.finalTotal) <= 0) {
//       throw new ForbiddenError(
//         "This bill is Rs 0 - ask a manager to set the rate (or approve it as complimentary) before settling",
//       );
//     }

//     if (party.bookingId) {
//       const booking = await Booking.findOne({
//         where: { id: party.bookingId, tenantId: creator.tenantId },
//         attributes: ["id", "status"],
//       });
//       if (booking?.status === "cancelled") {
//         throw new BadRequestError(
//           "This party's booking is cancelled, so it can't be settled",
//         );
//       }
//       const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
//       const finalTotal = Number(party.finalTotal);
//       if (paid + 0.005 < finalTotal) {
//         throw new BadRequestError(
//           `₹${r2(finalTotal - paid)} is still due (bill ₹${finalTotal}, paid ₹${paid}). Collect it first, then settle.`,
//         );
//       }
//     }

//     await party.update({
//       settledAt: new Date(),
//       settledBy: creator.userId,
//     } as any);

//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       locationId: party.locationId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action: "update",
//       entityType: "party",
//       entityId: party.id,
//       summary: `Party "${party.label}" settled at ₹${party.finalTotal}`.slice(
//         0,
//         300,
//       ),
//       meta: {
//         event: "party_settled",
//         finalTotal: Number(party.finalTotal),
//         cardCount: party.cardCount,
//       },
//     });

//     // NEW - the event is over and paid for: switch every party card off.
//     const decommission = await this.decommissionAllCards(creator, partyId);

//     const bill: any = await this.getBill(creator, partyId);
//     bill.decommission = decommission;
//     return bill;
//   }

//   private async findAccessible(creator: CreatorContext, partyId: string) {
//     const party = await Party.findOne({
//       where: { id: partyId, tenantId: creator.tenantId },
//     });
//     if (!party) {
//       throw new NotFoundError("Party not found");
//     }
//     this.assertLocationAllowed(creator, party.locationId);
//     return party;
//   }

//   private toDetail(
//     party: Party,
//     cards: Card[],
//     bookingStatus: string | null = null,
//   ) {
//     return {
//       id: party.id,
//       locationId: party.locationId,
//       bookingId: party.bookingId,
//       // NEW - lets the frontend tell "this event is actually over"
//       // (the booking is completed/cancelled) apart from "this party
//       // record was voided" - different concepts, see getParty's
//       // comment. null when there's no linked booking at all.
//       bookingStatus,
//       packageId: party.packageId,
//       customerPackageId: party.customerPackageId,
//       label: party.label,
//       category: party.category,
//       cardCount: party.cardCount,
//       unitPrice: party.unitPrice,
//       listTotal: party.listTotal,
//       discountAmount: party.discountAmount,
//       discountPct:
//         Number(party.listTotal) > 0
//           ? Number(
//               (
//                 (Number(party.discountAmount) / Number(party.listTotal)) *
//                 100
//               ).toFixed(2),
//             )
//           : 0,
//       discountReason: party.discountReason,
//       finalTotal: party.finalTotal,
//       softPlayMinutes: party.softPlayMinutes,
//       gameEntitlements: party.gameEntitlements,
//       status: party.status,
//       // NEW - open / settled / voided
//       billingStatus: this.billingStatusOf(party),
//       settledAt: party.settledAt ?? null,
//       createdAt: party.createdAt,
//       // NEW - same flag as listParties' row mapping (see that
//       // comment): true only while at least one of these cards is
//       // still a live Game Card, not yet reset back to "customer" by
//       // decommissionAllCards. Derived here from the actual cards just
//       // fetched, rather than a second query, since every caller of
//       // toDetail already has them in hand.
//       hasCardsToDecommission: cards.some((c) => c.cardType !== "customer"),
//       cards: cards.map((c) => ({
//         id: c.id,
//         rfidUid: c.rfidUid,
//         status: c.status,
//         expiresAt: c.expiresAt,
//       })),
//     };
//   }
// }

// export default new PartyService();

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
import Customer from "../db/models/customer";
import Device from "../db/models/device";
import cardService from "./card.service";
import cardRepository from "../repositories/card.repository";
import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
import auditLogService from "./auditLog.service";
import {
  CreatePartyDTO,
  ListPartiesDTO,
  AddCardsToPartyDTO,
  ExtendPartyDTO,
  SetPartyPricingDTO,
  RemovePartyCardsDTO,
} from "../dto/party.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  refundAllNetInTx,
  refundAmountInTx,
  netPaidOnBooking,
} from "./bookingRefund.service";
import PartyCharge from "../db/models/partyCharge";
import Tenant from "../db/models/tenant";
import { istDayBounds } from "../utils/date.util";
import { assertDevicesUsable } from "../utils/deviceAccess.util";
import { isBranchScopedAdmin } from "../constants/roles.registry";

// MUST stay byte-for-byte identical to the prefix CreatePartyModal.jsx
// writes into a walk-in booking's `notes` field when it auto-creates
// one behind the scenes. This is the ONLY way voidParty (below) can
// tell "a booking that only ever existed FOR this party, safe to
// cancel outright" apart from "a real booking a customer actually
// made, never touch it" - there is no boolean flag on Booking for
// this (adding one is a schema migration; this marker needed none).
const AUTO_WALKIN_BOOKING_MARKER = "[party-walkin-auto]";

// NEW - a store manager can discount a party by at most this much on their
// own. Anything bigger needs the super admin. Cashiers can't discount at all.
const MANAGER_MAX_DISCOUNT_PCT = 10;
// Phase 2 - a branch manager can let go of up to this much (in total) on one
// party's charges; above it only the owner can waive.
const MANAGER_MAX_WAIVE_RS = 500;
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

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
  // NEW - who may give how much discount (see MANAGER_MAX_DISCOUNT_PCT).
  private assertDiscountAllowed(
    creator: CreatorContext,
    discountAmount: number,
    listTotal: number,
  ) {
    if (discountAmount <= 0.004) return;
    if (creator.role === "tenant_super_admin") return;
    if (isBranchScopedAdmin(creator.role)) {
      const pct = listTotal > 0 ? (discountAmount / listTotal) * 100 : 100;
      if (pct > MANAGER_MAX_DISCOUNT_PCT + 0.0001) {
        throw new ForbiddenError(
          `A manager can give at most ${MANAGER_MAX_DISCOUNT_PCT}% discount (this one is ${pct.toFixed(1)}%). Ask the super admin for a bigger discount.`,
        );
      }
      return;
    }
    throw new ForbiddenError(
      `Only a manager (up to ${MANAGER_MAX_DISCOUNT_PCT}%) or the super admin can give a discount`,
    );
  }

  // NEW - total money received on a party's booking so far.
  private async paidOnBooking(
    tenantId: string,
    bookingId: string | null,
    transaction?: Transaction,
  ): Promise<number> {
    if (!bookingId) return 0;
    const rows = await BookingPayment.findAll({
      where: { tenantId, bookingId },
      attributes: ["amount"],
      transaction,
    });
    return r2(rows.reduce((sum, r) => sum + Number(r.amount), 0));
  }

  // NEW - the bill can only be changed while the party is open.
  private assertOpen(party: Party) {
    if (party.status === "voided") {
      throw new BadRequestError("This party is voided");
    }
    if (party.settledAt) {
      throw new BadRequestError(
        "This party is already settled - the bill is locked and nothing can be added, removed or discounted any more",
      );
    }
  }

  // NEW - a card counts as "used" once any of its games was played or a
  // soft-play session was started on it. Used cards are never taken off.
  private async usedCardIds(
    tenantId: string,
    cardIds: string[],
  ): Promise<Set<string>> {
    const used = new Set<string>();
    if (!cardIds.length) return used;
    const ent = (await sequelize.query(
      `SELECT DISTINCT card_id AS id FROM card_game_entitlements
        WHERE tenant_id = :tenantId AND card_id IN (:ids) AND plays_used > 0`,
      { replacements: { tenantId, ids: cardIds }, type: "SELECT" as any },
    )) as any[];
    for (const r of ent) used.add(String(r.id));
    try {
      const sp = (await sequelize.query(
        `SELECT DISTINCT card_id AS id FROM soft_play_sessions WHERE card_id IN (:ids)`,
        { replacements: { ids: cardIds }, type: "SELECT" as any },
      )) as any[];
      for (const r of sp) used.add(String(r.id));
    } catch {
      // soft play isn't installed on every deployment - then nothing is used
    }
    return used;
  }

  // NEW - keep the booking's price equal to the party's final total (the same
  // rule createParty already follows).
  // Phase 2 - the extra charges (missing-card fee, extras, net of waive).
  private async chargesOf(
    tenantId: string,
    partyId: string,
    transaction?: Transaction,
  ) {
    const rows = await PartyCharge.findAll({
      where: { tenantId, partyId },
      order: [["createdAt", "ASC"]],
      transaction,
    });
    let gross = 0;
    let waived = 0;
    for (const c of rows) {
      gross += Number(c.amount);
      waived += Number(c.waivedAmount);
    }
    return {
      rows,
      gross: r2(gross),
      waived: r2(waived),
      net: r2(gross - waived),
    };
  }

  // the booking's price = cards total + extra charges (net of waive)
  private async syncBookingPrice(
    party: Party,
    finalTotal: number,
    transaction: Transaction,
  ) {
    if (!party.bookingId) return;
    const ch = await this.chargesOf(party.tenantId, party.id, transaction);
    finalTotal = r2(finalTotal + ch.net);
    await Booking.update({ price: finalTotal.toFixed(2) } as any, {
      where: { id: party.bookingId, tenantId: party.tenantId },
      transaction,
    });
  }

  async createParty(creator: CreatorContext, data: CreatePartyDTO) {
    this.assertLocationAllowed(creator, data.locationId);

    // Phase 2 - walk-in in ONE step. Only meaningful when no booking is given.
    const walkIn = !data.bookingId ? data.walkIn : undefined;
    // a retry of the same attempt returns the party that attempt already made
    if (walkIn?.clientRequestId) {
      const prior = await BookingPayment.findOne({
        where: {
          tenantId: creator.tenantId,
          clientRequestId: walkIn.clientRequestId,
        },
      });
      if (prior) {
        const priorParty = await Party.findOne({
          where: { tenantId: creator.tenantId, bookingId: prior.bookingId },
        });
        if (priorParty) {
          const cs = await Card.findAll({ where: { partyId: priorParty.id } });
          return this.toDetail(priorParty, cs);
        }
      }
    }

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

    // NEW - games: use what was sent, else the package's preset games.
    const devices =
      data.devices && data.devices.length > 0
        ? data.devices
        : ((pkg?.defaultDevices as any[] | null) ?? []).map((d: any) => ({
            deviceId: d.deviceId,
            ...(d.maxPlays != null ? { maxPlays: d.maxPlays } : {}),
          }));
    if (devices.length === 0) {
      throw new BadRequestError(
        "At least one allowed game is required for a party card (pick games, or choose a package that has games set)",
      );
    }
    // NEW - games may come from any branch the caller is allowed to use
    // (super admin: all branches of the tenant).
    // Games of a package the caller may use are pre-approved by the super
    // admin (this is how a 2-branch package works for a branch manager).
    const pkgPreset: string[] =
      pkg &&
      (creator.role === "tenant_super_admin" ||
        creator.locationIds.includes(pkg.locationId))
        ? ((pkg.defaultDevices as any[] | null) ?? []).map(
            (d: any) => d.deviceId,
          )
        : [];
    await assertDevicesUsable(
      creator,
      devices.map((d: any) => d.deviceId),
      pkgPreset,
    );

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
    // CHANGED - no rate at all is allowed now (0 = "to be settled later").
    const unitPrice = pkg ? Number(pkg.basePrice) : Number(data.unitPrice ?? 0);
    const listTotal = Number((unitPrice * cardCount).toFixed(2));
    const finalTotal = data.finalTotal ?? listTotal;

    if (finalTotal > listTotal) {
      throw new BadRequestError(
        `The agreed total (₹${finalTotal}) can't be MORE than the list price (₹${listTotal}) - adjust the unit price or card count instead if more should genuinely be charged.`,
      );
    }
    const walkInAdvance = r2(Number(walkIn?.advanceAmount ?? 0));
    if (walkInAdvance > 0) {
      if (!walkIn?.tender) {
        throw new BadRequestError("Pick how the advance is being paid");
      }
      if (walkInAdvance > finalTotal + 0.005) {
        throw new BadRequestError(
          `The advance (₹${walkInAdvance}) can't be more than the party total (₹${finalTotal})`,
        );
      }
    }
    const discountAmount = Number((listTotal - finalTotal).toFixed(2));
    if (discountAmount > 0 && !data.discountReason) {
      throw new BadRequestError(
        `A reason is required to discount ₹${discountAmount} off the list price (₹${listTotal} → ₹${finalTotal}).`,
      );
    }
    // NEW - manager max 10%, cashier none, super admin any.
    this.assertDiscountAllowed(creator, discountAmount, listTotal);
    // NEW - the agreed total can't be below what's already been collected on
    // this booking (there are no refunds).
    if (booking) {
      const alreadyPaid = await this.paidOnBooking(
        creator.tenantId,
        booking.id,
      );
      if (finalTotal + 0.005 < alreadyPaid) {
        throw new BadRequestError(
          `₹${alreadyPaid} advance is already collected, but ${cardCount} card(s) come to only ₹${finalTotal}. The party total can't be below the advance - add more cards, ask a manager to raise the rate, or cancel the booking and refund the advance.`,
        );
      }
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
        // Phase 2 - the hidden walk-in booking (+ its advance) is made in the
        // SAME transaction as the party, so a failure anywhere leaves nothing
        // half-done behind.
        let walkInBookingId: string | null = null;
        if (walkIn) {
          const ist = new Date(Date.now() + 330 * 60 * 1000);
          const wb = await Booking.create(
            {
              tenantId: creator.tenantId,
              locationId: data.locationId,
              customerId: null,
              guestName: (walkIn.guestName || data.label).trim().slice(0, 150),
              guestPhone: walkIn.guestPhone?.trim() || null,
              category: data.category as any,
              customCategory:
                data.category === "other" ? "Walk-in party" : null,
              eventDate: ist.toISOString().slice(0, 10),
              startTime: ist.toISOString().slice(11, 16),
              durationHours: String(
                Math.max(0.25, Number((data.durationMinutes / 60).toFixed(2))),
              ),
              guestsAdults: 0,
              guestsChildren: cardCount,
              price: finalTotal.toFixed(2),
              status: "confirmed",
              source: "in_store",
              notes: `${AUTO_WALKIN_BOOKING_MARKER} Auto-created for a walk-in party`,
              createdByUserId: creator.userId,
              confirmedBy: creator.userId,
              confirmedAt: new Date(),
            } as any,
            { transaction },
          );
          walkInBookingId = wb.id;
          if (walkInAdvance > 0) {
            await BookingPayment.create(
              {
                tenantId: creator.tenantId,
                bookingId: wb.id,
                amount: walkInAdvance.toFixed(2),
                tender: walkIn.tender,
                notes: `Party: ${data.label.trim()}`.slice(0, 255),
                recordedBy: creator.userId,
                kind: "payment",
                clientRequestId: walkIn.clientRequestId ?? null,
              } as any,
              { transaction },
            );
          }
        }
        const party = await Party.create(
          {
            tenantId: creator.tenantId,
            locationId: data.locationId,
            bookingId: data.bookingId ?? walkInBookingId,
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
            gameEntitlements: devices,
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
              devices,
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
          attributes: [
            "id",
            "status",
            "eventDate",
            "startTime",
            "durationHours",
          ],
        })
      : null;
    // Phase 3 - timing facts for the "Add cards" choices
    let bookingEndsAt: Date | null = null;
    if (booking?.eventDate && booking.startTime) {
      const start = new Date(
        `${String(booking.eventDate).slice(0, 10)}T${String(
          booking.startTime,
        ).slice(0, 5)}:00+05:30`,
      );
      if (!Number.isNaN(start.getTime())) {
        bookingEndsAt = new Date(
          start.getTime() + Number(booking.durationHours || 0) * 3600_000,
        );
      }
    }
    const latestExp = cards.reduce(
      (m, c) =>
        c.expiresAt ? Math.max(m, new Date(c.expiresAt as any).getTime()) : m,
      0,
    );
    const firstWindowMinutes =
      latestExp > 0
        ? Math.max(
            5,
            Math.round(
              (latestExp - new Date(party.createdAt as any).getTime()) /
                300_000,
            ) * 5,
          )
        : null;
    return this.toDetail(party, cards, booking?.status ?? null, {
      bookingEndsAt,
      firstWindowMinutes,
    });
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

    // NEW - when each listed party's cards stop working (latest card expiry),
    // so the POS can show "time left" on every running party.
    const endRows =
      partyIds.length > 0
        ? ((await Card.findAll({
            where: { partyId: { [Op.in]: partyIds } },
            attributes: [
              "partyId",
              [sequelize.fn("MAX", sequelize.col("expires_at")), "endsAt"],
            ],
            group: ["partyId"],
            raw: true,
          })) as any[])
        : [];
    const endsAtByParty = new Map<string, any>(
      endRows.map((r: any) => [r.partyId, r.endsAt]),
    );

    // NEW - how much has been collected on each listed party's booking.
    const bookingIds = rows.map((p: any) => p.bookingId).filter(Boolean);
    const paidRows =
      bookingIds.length > 0
        ? ((await BookingPayment.findAll({
            where: {
              tenantId: creator.tenantId,
              bookingId: { [Op.in]: bookingIds },
            },
            attributes: [
              "bookingId",
              [sequelize.fn("SUM", sequelize.col("amount")), "paid"],
            ],
            group: ["bookingId"],
            raw: true,
          })) as any[])
        : [];
    const paidByBooking = new Map<string, number>(
      paidRows.map((r: any) => [r.bookingId, Number(r.paid)]),
    );
    // Phase 2 - net extra charges per party
    const chargeRows =
      partyIds.length > 0
        ? ((await PartyCharge.findAll({
            where: {
              tenantId: creator.tenantId,
              partyId: { [Op.in]: partyIds },
            },
            attributes: ["partyId", "amount", "waivedAmount"],
            raw: true,
          })) as any[])
        : [];
    const chargesByParty = new Map<string, number>();
    for (const c of chargeRows) {
      chargesByParty.set(
        c.partyId,
        r2(
          (chargesByParty.get(c.partyId) ?? 0) +
            Number(c.amount) -
            Number(c.waivedAmount),
        ),
      );
    }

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
        // NEW - open/settled/voided + money collected vs still due
        billingStatus: this.billingStatusOf(p),
        settledAt: p.settledAt ?? null,
        bookingId: p.bookingId ?? null,
        endsAt: endsAtByParty.get(p.id) ?? null,
        // NEW - the party's own per-card rate (POS 'add card' uses it)
        unitPrice: Number(p.unitPrice),
        amountPaid: r2(paidByBooking.get(p.bookingId) ?? 0),
        chargesTotal: chargesByParty.get(p.id) ?? 0,
        balanceDue: p.bookingId
          ? Math.max(
              0,
              r2(
                Number(p.finalTotal) +
                  (chargesByParty.get(p.id) ?? 0) -
                  (paidByBooking.get(p.bookingId) ?? 0),
              ),
            )
          : 0,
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
    // NEW - a settled party is locked.
    this.assertOpen(party);
    // NEW - a cashier can't undercut the party's rate for the new cards
    // (that would be a discount with no reason / no cap).
    if (
      creator.role === "cashier" &&
      data.unitPrice != null &&
      Math.abs(Number(data.unitPrice) - Number(party.unitPrice)) > 0.004
    ) {
      throw new ForbiddenError(
        "Only a manager or the super admin can change the per-card rate",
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

    // NEW - manager max 10%, cashier none, super admin any.
    this.assertDiscountAllowed(creator, discountForNew, listTotalForNew);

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

      await this.resetLostCardTally(party, transaction);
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
      // FIXED - the booking's price used to stay at the OLD total when cards
      // were added, so "balance due" never grew with them.
      await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
    });

    const allCards = await Card.findAll({ where: { partyId: party.id } });
    return this.toDetail(party, allCards);
  }

  // ══════════════════════════════════════════════════════════════
  // Phase 3 - EXTEND. The party ran long: every live card (or just the ones
  // picked) gets `minutes` more, counted from whichever is later - its
  // current end or right now. Only while the party is open and its event is
  // not over. A cashier may add up to 60 min at a time; more is a manager /
  // owner decision. Every extension is written to the audit log.
  // ══════════════════════════════════════════════════════════════
  async extendPartyCards(
    creator: CreatorContext,
    partyId: string,
    data: ExtendPartyDTO,
  ) {
    const party = await this.findAccessible(creator, partyId);
    this.assertOpen(party);
    if (creator.role === "cashier" && data.minutes > 60) {
      throw new ForbiddenError(
        "A cashier can extend by up to 60 minutes at a time. Ask a manager for more.",
      );
    }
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
          `This party's booking is already ${booking.status} - the event is over, so time can't be extended.`,
        );
      }
    }
    const where: any = {
      partyId: party.id,
      status: { [Op.in]: ["active", "expired"] },
    };
    if (data.cardIds?.length) where.id = { [Op.in]: data.cardIds };
    const cards = await Card.findAll({ where });
    if (cards.length === 0) {
      throw new BadRequestError("There is no card on this party to extend");
    }
    const now = Date.now();
    await sequelize.transaction(async (transaction: Transaction) => {
      for (const c of cards) {
        const base = Math.max(
          now,
          c.expiresAt ? new Date(c.expiresAt as any).getTime() : now,
        );
        await c.update(
          {
            expiresAt: new Date(base + data.minutes * 60_000),
            status: "active",
          } as any,
          { transaction },
        );
      }
    });
    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "update",
      entityType: "party",
      entityId: party.id,
      summary:
        `Party "${party.label}": +${data.minutes} min on ${cards.length} card(s)${
          data.reason ? ` - ${data.reason}` : ""
        }`.slice(0, 300),
      meta: {
        event: "party_cards_extended",
        minutes: data.minutes,
        cards: cards.length,
        reason: data.reason ?? null,
      },
    } as any);
    return this.getParty(creator, party.id);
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
  async voidParty(
    creator: CreatorContext,
    partyId: string,
    reason: string,
    advanceAction?: "refund" | "keep",
  ) {
    const party = await this.findAccessible(creator, partyId);
    if (party.status === "voided") {
      throw new BadRequestError("This party is already voided");
    }
    // A settled party can't be voided either. (A test party is removed by the
    // super admin with "Remove test party".)
    if (party.settledAt) {
      throw new BadRequestError(
        "This party is settled and locked, so it can't be voided. If it was only a test, the super admin can remove it.",
      );
    }

    // CHANGED (Phase 1) - a party on a REAL booking that already holds money
    // must say what happens to that money. Nothing is guessed.
    if (party.bookingId) {
      const b = await Booking.findOne({
        where: { id: party.bookingId, tenantId: creator.tenantId },
      });
      const isAuto =
        !!b &&
        typeof b.notes === "string" &&
        b.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);
      if (b && !isAuto && b.status !== "cancelled") {
        const net = await netPaidOnBooking(creator.tenantId, b.id);
        if (net > 0 && !advanceAction) {
          throw new BadRequestError(
            `This party's booking holds ₹${net.toFixed(2)} paid. Choose: refund it, or keep it on the booking.`,
          );
        }
      }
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
          booking.status !== "completed"
        ) {
          const isAuto =
            typeof booking.notes === "string" &&
            booking.notes.startsWith(AUTO_WALKIN_BOOKING_MARKER);

          if (isAuto) {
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
            // CHANGED (Phase 1) - the drawer reversal now happens INSIDE this
            // transaction (it used to run after commit and could fail
            // silently). If the drawer day is closed the whole void rolls
            // back instead of leaving books and drawer disagreeing.
            for (const p of payments) {
              if (p.kind === "refund") continue;
              await cashDrawerService.reverseMovementsForSourceInTx(
                "booking_payment",
                p.id,
                creator.userId,
                `Party "${party.label}" voided`,
                transaction,
              );
            }
          } else if (advanceAction === "refund") {
            // Real booking stays open (the event may still happen); only the
            // money goes back, as proper refund rows + drawer outflow.
            moneyReversed = await refundAllNetInTx(
              {
                tenantId: creator.tenantId,
                booking,
                reason: `Party "${party.label}" voided (${reason})`.slice(
                  0,
                  250,
                ),
                actorId: creator.userId,
              },
              transaction,
            );
          }
        }
      }
    });

    // NEW - a voided party's cards must stop working. Each card is reset on its
    // own, so one jammed card never blocks the rest; failures are reported.
    const decommission = await this.decommissionAllCards(creator, party.id);

    return {
      id: party.id,
      status: "voided",
      decommission,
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

  // ---------------------------------------------------------------------
  // NEW - open bill: see / change / settle a party's amount
  // ---------------------------------------------------------------------

  private billingStatusOf(party: Party): "open" | "settled" | "voided" {
    if (party.status === "voided") return "voided";
    return party.settledAt ? "settled" : "open";
  }

  private maxDiscountPctFor(role: string): number {
    if (role === "tenant_super_admin") return 100;
    if (isBranchScopedAdmin(role)) return MANAGER_MAX_DISCOUNT_PCT;
    return 0;
  }

  // NEW - audit trail for printed bills. Every bill / test print / reprint
  // made from the POS leaves one entry ("Audit log" screen, action "export"),
  // so a test print can never be mistaken for a real bill later. Read-only on
  // the party itself; a failed audit write never blocks the print.
  async logBillPrint(
    creator: CreatorContext,
    partyId: string,
    input: {
      mode?: string;
      maskedCards?: boolean;
      detail?: string;
      combinedWith?: string[];
    },
  ) {
    const party = await this.findAccessible(creator, partyId);
    const mode = ["bill", "test", "reprint"].includes(String(input.mode))
      ? String(input.mode)
      : "bill";
    const detail = ["compact", "standard", "full"].includes(
      String(input.detail),
    )
      ? String(input.detail)
      : "standard";
    const actor = await User.findOne({
      where: { id: creator.userId },
      attributes: ["name"],
    });
    const label =
      mode === "test" ? "TEST print" : mode === "reprint" ? "Reprint" : "Print";
    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorName: actor?.name ?? null,
      actorRole: creator.role,
      action: "export",
      entityType: "party",
      entityId: party.id,
      summary:
        `${label} of party bill "${party.label}" (${this.billingStatusOf(party)}, ${
          input.maskedCards === false ? "full" : "masked"
        } card numbers)`.slice(0, 300),
      meta: {
        event: "party_bill_printed",
        mode,
        isTest: mode === "test",
        maskedCards: input.maskedCards !== false,
        detail,
        billingStatus: this.billingStatusOf(party),
        finalTotal: Number(party.finalTotal),
        cardCount: party.cardCount,
        combinedWith: Array.isArray(input.combinedWith)
          ? input.combinedWith.filter((x) => typeof x === "string").slice(0, 10)
          : [],
      },
    });
    return { logged: true, mode };
  }

  // Everything the "Settle party" screen needs in one call.
  async getBill(creator: CreatorContext, partyId: string) {
    const party = await this.findAccessible(creator, partyId);

    const payments = party.bookingId
      ? await BookingPayment.findAll({
          where: { tenantId: creator.tenantId, bookingId: party.bookingId },
          include: [
            {
              model: User,
              as: "RecordedByUser",
              attributes: ["name"],
              required: false,
            },
          ],
          order: [["createdAt", "ASC"]],
        })
      : [];
    const amountPaid = r2(payments.reduce((s, p) => s + Number(p.amount), 0));
    const finalTotal = Number(party.finalTotal);
    const listTotal = Number(party.listTotal);
    const discountAmount = Number(party.discountAmount);

    const cards = await Card.findAll({
      where: { tenantId: creator.tenantId, partyId: party.id },
    });
    const used = await this.usedCardIds(
      creator.tenantId,
      cards.map((c) => c.id),
    );
    const billingStatus = this.billingStatusOf(party);
    // Phase 2 - extra charges (missing cards, extras) net of any waive
    const ch = await this.chargesOf(creator.tenantId, party.id);
    const grandTotal = r2(finalTotal + ch.net);
    const balanceDue = Math.max(0, r2(grandTotal - amountPaid));
    const excessPaid = party.bookingId
      ? Math.max(0, r2(amountPaid - grandTotal))
      : 0;
    const tenantFee = await Tenant.findByPk(creator.tenantId, {
      attributes: ["id", "partyLostCardFee"],
    });

    // NEW - everything a PRINTED bill needs, on top of the money figures:
    // who the guest is, when the event is, who opened it, and for every
    // card how many plays it made and when (so the bill can list card
    // numbers with their timings). Read-only; nothing here changes the
    // existing fields below.
    const [booking, creatorUser] = await Promise.all([
      party.bookingId
        ? Booking.findOne({
            where: { id: party.bookingId, tenantId: creator.tenantId },
            attributes: [
              "guestName",
              "guestPhone",
              "customerId",
              "eventDate",
              "startTime",
              "durationHours",
            ],
          })
        : null,
      party.createdBy
        ? User.findOne({
            where: { id: party.createdBy },
            attributes: ["name"],
          })
        : null,
    ]);
    let guestName = booking?.guestName ?? null;
    let guestPhone = booking?.guestPhone ?? null;
    if ((!guestName || !guestPhone) && booking?.customerId) {
      const cu = await Customer.findOne({
        where: { id: booking.customerId, tenantId: creator.tenantId },
        attributes: ["name", "phone"],
      });
      guestName = guestName || cu?.name || null;
      guestPhone = guestPhone || cu?.phone || null;
    }
    // Every card this party ever issued - also the ones already decommissioned
    // (those no longer sit on the party, but they belong on its bill).
    const assignsAll = await PartyCardAssignment.findAll({
      where: { tenantId: creator.tenantId, partyId: party.id },
      attributes: ["cardId", "rfidUid", "createdAt"],
      order: [["createdAt", "ASC"]],
    });
    const issuedBy = new Map<string, Date>();
    const rfidOf = new Map<string, string>();
    for (const a of assignsAll) {
      if (!issuedBy.has(a.cardId)) issuedBy.set(a.cardId, a.createdAt);
      rfidOf.set(a.cardId, a.rfidUid);
    }
    for (const c of cards) rfidOf.set(c.id, c.rfidUid);
    const allCardIds = [
      ...new Set([...cards.map((c) => c.id), ...rfidOf.keys()]),
    ];
    // plays made on these cards since THIS party was opened (a party card is
    // reused for later parties, so older plays must not be counted).
    // Grouped per card AND per game so the bill can show both.
    const playRows = allCardIds.length
      ? ((await sequelize.query(
          `SELECT card_id AS cardId, device_id AS deviceId, COUNT(*) AS plays,
                  MIN(created_at) AS firstAt, MAX(created_at) AS lastAt
             FROM wallet_transactions
            WHERE tenant_id = :tenantId AND type = 'deduct'
              AND device_id IS NOT NULL AND card_id IN (:ids)
              AND created_at >= :since
              AND (is_reversed = 0 OR is_reversed IS NULL)
            GROUP BY card_id, device_id`,
          {
            replacements: {
              tenantId: creator.tenantId,
              ids: allCardIds,
              // explicit UTC string - a raw Date in `replacements` is
              // formatted in the server's local zone, DB stores UTC
              since: new Date(party.createdAt)
                .toISOString()
                .slice(0, 19)
                .replace("T", " "),
            },
            type: "SELECT" as any,
          },
        )) as any[])
      : [];
    const asTime = (v: any) => new Date(v).getTime();
    // per card
    const cardAgg = new Map<
      string,
      { plays: number; firstAt: any; lastAt: any; games: Map<string, number> }
    >();
    // per game
    const gameAgg = new Map<string, { plays: number; cards: Set<string> }>();
    for (const r of playRows) {
      const cid = String(r.cardId);
      const did = String(r.deviceId);
      const n = Number(r.plays);
      const c = cardAgg.get(cid) ?? {
        plays: 0,
        firstAt: r.firstAt,
        lastAt: r.lastAt,
        games: new Map<string, number>(),
      };
      c.plays += n;
      if (asTime(r.firstAt) < asTime(c.firstAt)) c.firstAt = r.firstAt;
      if (asTime(r.lastAt) > asTime(c.lastAt)) c.lastAt = r.lastAt;
      c.games.set(did, (c.games.get(did) ?? 0) + n);
      cardAgg.set(cid, c);
      const g = gameAgg.get(did) ?? { plays: 0, cards: new Set<string>() };
      g.plays += n;
      g.cards.add(cid);
      gameAgg.set(did, g);
    }
    const onParty = new Set(cards.map((c) => c.id));

    // Games of this party: what the party was set up with (unlimited, or N
    // plays per card) plus any game a card actually played.
    const partyGames: { deviceId: string; maxPlays: number | null }[] = (
      ((party.gameEntitlements as any[]) ?? []) as any[]
    )
      .filter((g) => g && g.deviceId)
      .map((g) => ({
        deviceId: String(g.deviceId),
        maxPlays: g.maxPlays != null ? Number(g.maxPlays) : null,
      }));
    const gameIds = [
      ...new Set([...partyGames.map((g) => g.deviceId), ...gameAgg.keys()]),
    ];
    const deviceRows = gameIds.length
      ? await Device.findAll({
          where: { id: gameIds, tenantId: creator.tenantId },
          attributes: ["id", "name"],
        })
      : [];
    const deviceName = new Map<string, string>(
      deviceRows.map((d) => [d.id, d.name]),
    );
    const games = gameIds
      .map((id) => {
        const cfg = partyGames.find((g) => g.deviceId === id);
        const agg = gameAgg.get(id);
        return {
          deviceId: id,
          name: deviceName.get(id) ?? "Game",
          // included in the package? (false = played but not in the preset)
          included: !!cfg,
          unlimited: cfg ? cfg.maxPlays == null : false,
          maxPlays: cfg ? cfg.maxPlays : null, // per card; null = unlimited
          plays: agg?.plays ?? 0,
          cardsPlayed: agg ? agg.cards.size : 0,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    const billCards = allCardIds
      .map((id) => {
        const pl = cardAgg.get(id);
        return {
          id,
          rfidUid: rfidOf.get(id) ?? "",
          issuedAt: issuedBy.get(id) ?? null,
          plays: pl ? pl.plays : 0,
          firstPlayAt: pl ? pl.firstAt : null,
          lastPlayAt: pl ? pl.lastAt : null,
          stillOnParty: onParty.has(id),
          // plays of this card per game (only games it actually played)
          gamePlays: pl
            ? [...pl.games.entries()].map(([deviceId, n]) => ({
                deviceId,
                name: deviceName.get(deviceId) ?? "Game",
                plays: n,
              }))
            : [],
        };
      })
      .sort((a, b) => String(a.rfidUid).localeCompare(String(b.rfidUid)));
    let allPlays = 0;
    let firstMs = Infinity;
    let lastMs = -Infinity;
    for (const c of cardAgg.values()) {
      allPlays += c.plays;
      firstMs = Math.min(firstMs, asTime(c.firstAt));
      lastMs = Math.max(lastMs, asTime(c.lastAt));
    }
    const firstPlayAt = cardAgg.size ? new Date(firstMs) : null;
    const lastPlayAt = cardAgg.size ? new Date(lastMs) : null;

    return {
      id: party.id,
      label: party.label,
      // NEW - for the printed bill
      locationId: party.locationId,
      category: party.category,
      createdAt: party.createdAt,
      createdByName: creatorUser?.name ?? null,
      guestName,
      guestPhone,
      eventDate: booking?.eventDate ?? null,
      startTime: booking?.startTime ?? null,
      durationHours: booking ? Number(booking.durationHours) : null,
      totalPlays: allPlays,
      firstPlayAt,
      lastPlayAt,
      bookingId: party.bookingId,
      billingStatus,
      settledAt: party.settledAt ?? null,
      cardCount: party.cardCount,
      unitPrice: Number(party.unitPrice),
      listTotal,
      discountAmount,
      discountPct: listTotal > 0 ? r2((discountAmount / listTotal) * 100) : 0,
      discountReason: party.discountReason,
      finalTotal,
      // Phase 2 - cards total + charges - waived = what the customer owes
      chargesTotal: ch.net,
      waivedTotal: ch.waived,
      grandTotal,
      excessPaid,
      cardsReturned: party.cardsReturned ?? null,
      lostCardFee: Number(tenantFee?.partyLostCardFee ?? 50),
      maxWaiveManager: MANAGER_MAX_WAIVE_RS,
      charges: ch.rows.map((c) => ({
        id: c.id,
        kind: c.kind,
        label: c.label,
        qty: c.qty,
        unitAmount: Number(c.unitAmount),
        amount: Number(c.amount),
        waivedAmount: Number(c.waivedAmount),
        waiveReason: c.waiveReason,
      })),
      amountPaid,
      balanceDue,
      canEdit: billingStatus === "open",
      canSettle:
        billingStatus === "open" &&
        (!party.bookingId || amountPaid + 0.005 >= grandTotal),
      maxDiscountPct: this.maxDiscountPctFor(creator.role),
      payments: payments.map((p: any) => ({
        id: p.id,
        amount: Number(p.amount),
        tender: p.tender,
        notes: p.notes,
        createdAt: p.createdAt,
        recordedByName: p.RecordedByUser?.name ?? null,
        // NEW (Phase 1) - lets the bill show refunds as their own lines
        kind: p.kind ?? "payment",
        refundOfPaymentId: p.refundOfPaymentId ?? null,
      })),
      cards: cards.map((c) => ({
        id: c.id,
        rfidUid: c.rfidUid,
        status: c.status,
        used: used.has(c.id),
      })),
      // NEW - every card of this party (incl. decommissioned ones) with its
      // plays and first/last tap - the card list of the printed bill
      billCards,
      games,
    };
  }

  // Change the rate and/or discount of an OPEN party (this is what you do at
  // the end of the party, once the discount is finally agreed).
  async setPricing(
    creator: CreatorContext,
    partyId: string,
    data: SetPartyPricingDTO,
  ) {
    // NEW - changing the rate is a price decision (a lower rate = a hidden
    // discount), so it is manager / super admin only, not just the route.
    if (creator.role === "cashier") {
      throw new ForbiddenError(
        "Only a manager or the super admin can change the rate or discount",
      );
    }
    const party = await this.findAccessible(creator, partyId);
    this.assertOpen(party);

    const oldList = Number(party.listTotal);
    const oldDiscount = Number(party.discountAmount);
    const oldFinal = Number(party.finalTotal);
    const oldUnit = Number(party.unitPrice);

    const unitPrice = data.unitPrice != null ? data.unitPrice : oldUnit;
    const listTotal =
      data.unitPrice != null ? r2(unitPrice * party.cardCount) : oldList;

    let discountAmount: number;
    if (data.discountAmount != null) {
      discountAmount = r2(data.discountAmount);
    } else if (data.discountPercent != null) {
      discountAmount = r2((listTotal * data.discountPercent) / 100);
    } else {
      // only the rate changed - keep the same discount PERCENT
      const oldPct = oldList > 0 ? oldDiscount / oldList : 0;
      discountAmount = r2(listTotal * oldPct);
    }
    if (discountAmount > listTotal + 0.004) {
      throw new BadRequestError(
        `The discount (₹${discountAmount}) can't be more than the list price (₹${listTotal})`,
      );
    }
    const reason =
      discountAmount > 0.004
        ? (data.discountReason ?? party.discountReason ?? null)
        : null;
    if (discountAmount > 0.004 && !reason) {
      throw new BadRequestError(
        `A reason is required to discount ₹${discountAmount} off ₹${listTotal}`,
      );
    }
    this.assertDiscountAllowed(creator, discountAmount, listTotal);

    const finalTotal = r2(listTotal - discountAmount);
    const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
    const chNow = await this.chargesOf(creator.tenantId, party.id);
    if (finalTotal + chNow.net + 0.005 < paid) {
      throw new BadRequestError(
        `₹${paid} has already been collected, so the bill can't go below that (this would be ₹${r2(finalTotal + chNow.net)}). Refund the extra from the Payments list first, then change the rate.`,
      );
    }

    await sequelize.transaction(async (transaction: Transaction) => {
      await party.update(
        {
          unitPrice: unitPrice.toFixed(2),
          listTotal: listTotal.toFixed(2),
          discountAmount: discountAmount.toFixed(2),
          discountReason: reason,
          finalTotal: finalTotal.toFixed(2),
        } as any,
        { transaction },
      );
      await this.syncBookingPrice(party, finalTotal, transaction);
    });

    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "update",
      entityType: "party",
      entityId: party.id,
      summary:
        `Party "${party.label}" bill changed: ₹${oldFinal} → ₹${finalTotal} (discount ₹${discountAmount})`.slice(
          0,
          300,
        ),
      meta: {
        event: "party_pricing_changed",
        before: {
          unitPrice: oldUnit,
          listTotal: oldList,
          discountAmount: oldDiscount,
          finalTotal: oldFinal,
        },
        after: { unitPrice, listTotal, discountAmount, finalTotal },
        reason,
      },
    });

    return this.getBill(creator, partyId);
  }

  // Take UNUSED cards off an open party. They go back to being plain cards and
  // the bill drops by the same number of cards (same discount percent).
  async removeCards(
    creator: CreatorContext,
    partyId: string,
    data: RemovePartyCardsDTO,
  ) {
    const party = await this.findAccessible(creator, partyId);
    this.assertOpen(party);

    const ids = Array.from(new Set(data.cardIds));
    const cards = await Card.findAll({
      where: {
        id: { [Op.in]: ids },
        tenantId: creator.tenantId,
        partyId: party.id,
      },
    });
    if (cards.length !== ids.length) {
      throw new BadRequestError(
        "Some of the selected cards don't belong to this party (or were already taken off)",
      );
    }
    const used = await this.usedCardIds(
      creator.tenantId,
      cards.map((c) => c.id),
    );
    if (used.size > 0) {
      const names = cards
        .filter((c) => used.has(c.id))
        .map((c) => c.rfidUid)
        .join(", ");
      throw new BadRequestError(
        `These cards were already used, so they can't be removed: ${names}. After the party is over, decommission them instead.`,
      );
    }
    const n = cards.length;
    if (party.cardCount - n < 1) {
      throw new BadRequestError(
        "A party must keep at least one card. To cancel the whole party use Void.",
      );
    }

    const oldList = Number(party.listTotal);
    const oldDiscount = Number(party.discountAmount);
    const oldFinal = Number(party.finalTotal);
    const unit = Number(party.unitPrice);
    const newList = Math.max(0, r2(oldList - n * unit));
    const pct = oldList > 0 ? oldDiscount / oldList : 0;
    const newDiscount = r2(newList * pct);
    const newFinal = r2(newList - newDiscount);
    const paid = await this.paidOnBooking(creator.tenantId, party.bookingId);
    const chNow = await this.chargesOf(creator.tenantId, party.id);
    if (newFinal + chNow.net + 0.005 < paid) {
      throw new BadRequestError(
        `₹${paid} has already been collected, so removing these cards would take the bill to ₹${r2(newFinal + chNow.net)} - below what was paid. Refund the extra from the Payments list first, or keep the cards.`,
      );
    }

    await sequelize.transaction(async (transaction: Transaction) => {
      for (const card of cards) {
        await cardGameEntitlementRepository.deactivateAllForCard(
          creator.tenantId,
          card.id,
          transaction,
        );
        await cardRepository.updateForTenant(
          creator.tenantId,
          card.id,
          {
            cardType: "customer",
            status: "unassigned",
            partyLabel: null,
            expiresAt: null,
            customerPackageId: null,
            partyId: null,
            assignedAt: null,
          } as any,
          { transaction },
        );
      }
      await PartyCardAssignment.update(
        {
          isVoided: true,
          voidedAt: new Date(),
          voidedBy: creator.userId,
          voidReason: "Removed from party before use",
        } as any,
        {
          where: {
            partyId: party.id,
            cardId: { [Op.in]: cards.map((c) => c.id) },
            isVoided: false,
          },
          transaction,
        },
      );
      // Phase 2 - the "cards returned" tally was for the old card count
      await this.resetLostCardTally(party, transaction);
      await party.update(
        {
          cardCount: party.cardCount - n,
          listTotal: newList.toFixed(2),
          discountAmount: newDiscount.toFixed(2),
          discountReason: newDiscount > 0.004 ? party.discountReason : null,
          finalTotal: newFinal.toFixed(2),
        } as any,
        { transaction },
      );
      await this.syncBookingPrice(party, newFinal, transaction);
    });

    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "update",
      entityType: "party",
      entityId: party.id,
      summary:
        `Party "${party.label}": ${n} unused card(s) removed, bill ₹${oldFinal} → ₹${newFinal}`.slice(
          0,
          300,
        ),
      meta: {
        event: "party_cards_removed",
        cardIds: cards.map((c) => c.id),
        rfidUids: cards.map((c) => c.rfidUid),
        before: {
          cardCount: party.cardCount + n,
          listTotal: oldList,
          finalTotal: oldFinal,
        },
        after: {
          cardCount: party.cardCount,
          listTotal: newList,
          finalTotal: newFinal,
        },
      },
    });

    return this.getBill(creator, partyId);
  }

  // Lock the bill. Only possible once everything has been paid.
  // ══════════════════════════════════════════════════════════════
  // Phase 2 - CHARGES on the bill
  //   * missing cards: the cashier types ONE number (cards that came back);
  //     the system works out missing = issued - returned and charges the fee
  //   * extra lines (manager)
  //   * waive (manager up to ₹500 in total per party, owner any amount) - the
  //     original amount stays on the row, the waived part is recorded with a
  //     reason and who did it, so reports can show it
  // ══════════════════════════════════════════════════════════════
  private async resetLostCardTally(party: Party, transaction: Transaction) {
    if (party.cardsReturned == null) return;
    await PartyCharge.destroy({
      where: { tenantId: party.tenantId, partyId: party.id, kind: "lost_card" },
      transaction,
    });
    await party.update({ cardsReturned: null } as any, { transaction });
  }

  private async afterChargeChange(party: Party, transaction: Transaction) {
    await this.syncBookingPrice(party, Number(party.finalTotal), transaction);
  }

  async setLostCards(
    creator: CreatorContext,
    partyId: string,
    data: { cardsReturned: number; feePerCard?: number },
  ) {
    const party = await this.findAccessible(creator, partyId);
    this.assertOpen(party);
    const returned = Math.floor(Number(data.cardsReturned));
    if (!Number.isFinite(returned) || returned < 0) {
      throw new BadRequestError("Enter how many cards came back (0 or more)");
    }
    if (returned > party.cardCount) {
      throw new BadRequestError(
        `This party has only ${party.cardCount} card(s) - ${returned} can't come back`,
      );
    }
    const tenant = await Tenant.findByPk(creator.tenantId, {
      attributes: ["id", "partyLostCardFee"],
    });
    let fee = Number(tenant?.partyLostCardFee ?? 50);
    if (data.feePerCard != null) {
      if (creator.role === "cashier") {
        throw new ForbiddenError(
          "Only a manager or the owner can change the fee per card",
        );
      }
      fee = r2(Number(data.feePerCard));
      if (fee < 0) throw new BadRequestError("Fee can't be negative");
    }
    const missing = party.cardCount - returned;

    await sequelize.transaction(async (transaction: Transaction) => {
      const existing = await PartyCharge.findOne({
        where: {
          tenantId: creator.tenantId,
          partyId: party.id,
          kind: "lost_card",
        },
        transaction,
      });
      await party.update({ cardsReturned: returned } as any, { transaction });
      if (missing === 0 || fee <= 0) {
        if (existing) await existing.destroy({ transaction });
      } else {
        const amount = r2(missing * fee);
        const keepWaive = existing
          ? Math.min(Number(existing.waivedAmount), amount)
          : 0;
        const values: any = {
          label: `${missing} card${missing === 1 ? "" : "s"} not returned`,
          qty: missing,
          unitAmount: fee.toFixed(2),
          amount: amount.toFixed(2),
          waivedAmount: keepWaive.toFixed(2),
        };
        if (keepWaive === 0) {
          values.waiveReason = null;
          values.waivedBy = null;
          values.waivedAt = null;
        }
        if (existing) await existing.update(values, { transaction });
        else
          await PartyCharge.create(
            {
              tenantId: creator.tenantId,
              locationId: party.locationId,
              partyId: party.id,
              kind: "lost_card",
              createdBy: creator.userId,
              ...values,
            } as any,
            { transaction },
          );
      }
      await this.afterChargeChange(party, transaction);
    });

    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "update",
      entityType: "party",
      entityId: party.id,
      summary:
        `Party "${party.label}": ${returned} of ${party.cardCount} cards returned` +
        (missing > 0 ? `, ${missing} missing x ₹${fee}` : "").slice(0, 300),
      meta: {
        event: "party_cards_tally",
        issued: party.cardCount,
        returned,
        missing,
        feePerCard: fee,
      },
    });
    return this.getBill(creator, partyId);
  }

  async addCharge(
    creator: CreatorContext,
    partyId: string,
    data: { label: string; amount: number },
  ) {
    if (creator.role === "cashier") {
      throw new ForbiddenError("Only a manager or the owner can add a charge");
    }
    const party = await this.findAccessible(creator, partyId);
    this.assertOpen(party);
    const amount = r2(Number(data.amount));
    if (!(amount > 0)) throw new BadRequestError("Amount must be above ₹0");
    const label = String(data.label || "").trim();
    if (label.length < 2) throw new BadRequestError("Give the charge a name");

    await sequelize.transaction(async (transaction: Transaction) => {
      await PartyCharge.create(
        {
          tenantId: creator.tenantId,
          locationId: party.locationId,
          partyId: party.id,
          kind: "extra",
          label: label.slice(0, 150),
          qty: 1,
          unitAmount: amount.toFixed(2),
          amount: amount.toFixed(2),
          createdBy: creator.userId,
        } as any,
        { transaction },
      );
      await this.afterChargeChange(party, transaction);
    });
    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "update",
      entityType: "party",
      entityId: party.id,
      summary:
        `Party "${party.label}": charge added - ${label} ₹${amount}`.slice(
          0,
          300,
        ),
      meta: { event: "party_charge_added", label, amount },
    });
    return this.getBill(creator, partyId);
  }

  async removeCharge(
    creator: CreatorContext,
    partyId: string,
    chargeId: string,
  ) {
    if (creator.role === "cashier") {
      throw new ForbiddenError(
        "Only a manager or the owner can remove a charge",
      );
    }
    const party = await this.findAccessible(creator, partyId);
    this.assertOpen(party);
    const charge = await PartyCharge.findOne({
      where: { id: chargeId, tenantId: creator.tenantId, partyId: party.id },
    });
    if (!charge) throw new NotFoundError("Charge not found");
    if (charge.kind !== "extra") {
      throw new BadRequestError(
        "Missing-card charges follow the cards-returned number - change that number instead",
      );
    }
    await sequelize.transaction(async (transaction: Transaction) => {
      await charge.destroy({ transaction });
      await this.afterChargeChange(party, transaction);
    });
    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "update",
      entityType: "party",
      entityId: party.id,
      summary:
        `Party "${party.label}": charge removed - ${charge.label} ₹${charge.amount}`.slice(
          0,
          300,
        ),
      meta: { event: "party_charge_removed", label: charge.label },
    });
    return this.getBill(creator, partyId);
  }

  // waivedAmount is the TOTAL waived on that line (0 = take the waive back).
  async waiveCharge(
    creator: CreatorContext,
    partyId: string,
    chargeId: string,
    data: { waivedAmount: number; reason?: string },
  ) {
    if (creator.role === "cashier") {
      throw new ForbiddenError(
        "Only a manager or the owner can waive a charge",
      );
    }
    const party = await this.findAccessible(creator, partyId);
    this.assertOpen(party);
    const charge = await PartyCharge.findOne({
      where: { id: chargeId, tenantId: creator.tenantId, partyId: party.id },
    });
    if (!charge) throw new NotFoundError("Charge not found");
    const want = r2(Number(data.waivedAmount));
    if (!(want >= 0) || want > Number(charge.amount) + 0.005) {
      throw new BadRequestError(
        `Waive between ₹0 and ₹${charge.amount} on this line`,
      );
    }
    const reason = String(data.reason ?? "").trim();
    if (want > 0 && reason.length < 5) {
      throw new BadRequestError("Write a reason for the waive (5+ characters)");
    }
    if (creator.role !== "tenant_super_admin") {
      const ch = await this.chargesOf(creator.tenantId, party.id);
      const others = r2(ch.waived - Number(charge.waivedAmount));
      if (others + want > MANAGER_MAX_WAIVE_RS + 0.005) {
        throw new ForbiddenError(
          `A manager can waive up to ₹${MANAGER_MAX_WAIVE_RS} on one party (₹${r2(
            others + want,
          )} asked). Ask the owner for more.`,
        );
      }
    }
    await sequelize.transaction(async (transaction: Transaction) => {
      await charge.update(
        {
          waivedAmount: want.toFixed(2),
          waiveReason: want > 0 ? reason.slice(0, 250) : null,
          waivedBy: want > 0 ? creator.userId : null,
          waivedAt: want > 0 ? new Date() : null,
        } as any,
        { transaction },
      );
      await this.afterChargeChange(party, transaction);
    });
    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "update",
      entityType: "party",
      entityId: party.id,
      summary:
        `Party "${party.label}": ₹${want} waived on "${charge.label}" (${reason || "waive removed"})`.slice(
          0,
          300,
        ),
      meta: {
        event: "party_charge_waived",
        label: charge.label,
        amount: Number(charge.amount),
        waived: want,
        reason,
      },
    });
    return this.getBill(creator, partyId);
  }

  // CHANGED (Phase 2) - settle is ONE transaction now:
  //   check the bill is paid  ->  (if more was paid than the bill, hand the
  //   extra back or turn it into a bill line - the manager chooses)  ->  lock
  //   the party  ->  complete the booking.
  // Either everything happens or nothing does. The cards are switched off right
  // after (each card on its own, as before, so one jammed card never blocks).
  async settleParty(
    creator: CreatorContext,
    partyId: string,
    opts: { excessAction?: "refund" | "items"; extraLabel?: string } = {},
  ) {
    const party = await this.findAccessible(creator, partyId);
    this.assertOpen(party);

    const ch0 = await this.chargesOf(creator.tenantId, party.id);
    const grand0 = r2(Number(party.finalTotal) + ch0.net);

    // a cashier can't close a free (Rs 0) bill; a manager must set the rate or
    // knowingly mark it complimentary.
    if (creator.role === "cashier" && grand0 <= 0) {
      throw new ForbiddenError(
        "This bill is Rs 0 - ask a manager to set the rate (or approve it as complimentary) before settling",
      );
    }

    let excessHandled = 0;
    let excessAction: string | null = null;

    await sequelize.transaction(async (transaction: Transaction) => {
      // lock the party row so two people can't settle it at the same time
      const fresh = await Party.findOne({
        where: { id: party.id, tenantId: creator.tenantId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!fresh || fresh.settledAt) {
        throw new BadRequestError("This party is already settled");
      }
      let booking: Booking | null = null;
      if (fresh.bookingId) {
        booking = await Booking.findOne({
          where: { id: fresh.bookingId, tenantId: creator.tenantId },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (booking?.status === "cancelled") {
          throw new BadRequestError(
            "This party's booking is cancelled, so it can't be settled",
          );
        }
        const ch = await this.chargesOf(
          creator.tenantId,
          fresh.id,
          transaction,
        );
        let grand = r2(Number(fresh.finalTotal) + ch.net);
        const paid = await this.paidOnBooking(
          creator.tenantId,
          fresh.bookingId,
          transaction,
        );
        if (paid + 0.005 < grand) {
          throw new BadRequestError(
            `₹${r2(grand - paid)} is still due (bill ₹${grand}, paid ₹${paid}). Collect it first, then settle.`,
          );
        }
        const excess = r2(paid - grand);
        if (excess > 0.005) {
          if (!opts.excessAction) {
            throw new BadRequestError(
              `₹${excess} more was paid than the bill (₹${grand}). Choose what to do with it: hand it back, or add it to the bill as extra items.`,
            );
          }
          if (creator.role === "cashier") {
            throw new ForbiddenError(
              "More was paid than the bill - ask a manager to settle this one",
            );
          }
          if (opts.excessAction === "refund") {
            await refundAmountInTx(
              {
                tenantId: creator.tenantId,
                booking: booking!,
                amount: excess,
                reason: `Paid more than the final bill of party "${fresh.label}"`,
                actorId: creator.userId,
              },
              transaction,
            );
          } else {
            await PartyCharge.create(
              {
                tenantId: creator.tenantId,
                locationId: fresh.locationId,
                partyId: fresh.id,
                kind: "extra",
                label: (opts.extraLabel?.trim() || "Extra items").slice(0, 150),
                qty: 1,
                unitAmount: excess.toFixed(2),
                amount: excess.toFixed(2),
                createdBy: creator.userId,
              } as any,
              { transaction },
            );
            grand = r2(grand + excess);
          }
          excessHandled = excess;
          excessAction = opts.excessAction;
        }
        // the booking carries the final bill and is completed with the party
        const updates: any = { price: grand.toFixed(2) };
        if (booking && booking.status !== "completed") {
          updates.status = "completed";
        }
        await Booking.update(updates, {
          where: { id: fresh.bookingId, tenantId: creator.tenantId },
          transaction,
        });
      }
      await fresh.update(
        { settledAt: new Date(), settledBy: creator.userId } as any,
        { transaction },
      );
    });

    const ch1 = await this.chargesOf(creator.tenantId, party.id);
    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: party.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "update",
      entityType: "party",
      entityId: party.id,
      summary: `Party "${party.label}" settled at ₹${r2(
        Number(party.finalTotal) + ch1.net,
      )}`.slice(0, 300),
      meta: {
        event: "party_settled",
        finalTotal: Number(party.finalTotal),
        chargesTotal: ch1.net,
        waivedTotal: ch1.waived,
        cardCount: party.cardCount,
        cardsReturned: party.cardsReturned ?? null,
        excessHandled,
        excessAction,
      },
    });

    // the event is over and paid for: switch every party card off.
    const decommission = await this.decommissionAllCards(creator, partyId);

    const bill: any = await this.getBill(creator, partyId);
    bill.decommission = decommission;
    bill.excessHandled = excessHandled;
    return bill;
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
    timing: {
      bookingEndsAt: Date | null;
      firstWindowMinutes: number | null;
    } | null = null,
  ) {
    return {
      // Phase 3 - lets the "Add cards" screen offer real timing choices
      bookingEndsAt: timing?.bookingEndsAt ?? null,
      firstWindowMinutes: timing?.firstWindowMinutes ?? null,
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
      // NEW - open / settled / voided
      billingStatus: this.billingStatusOf(party),
      settledAt: party.settledAt ?? null,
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
