// // // import { Op, col } from "sequelize";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import Card from "../db/models/card";
// // // import Customer from "../db/models/customer";
// // // import Location from "../db/models/location";
// // // import DirectSale from "../db/models/directSale";
// // // import Prize from "../db/models/prize";
// // // import Redemption from "../db/models/redemption";
// // // import Booking from "../db/models/booking";
// // // import BookingPayment from "../db/models/bookingPayment";
// // // import CustomerPackage from "../db/models/customerPackage";
// // // import Package from "../db/models/package";
// // // import Device from "../db/models/device";
// // // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // // import { getPartyCollection } from "./partyCollection.service";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // // FIXED - the actual timezone bug. new Date().setHours(0,0,0,0)
// // // // genuinely computes midnight in the SERVER's local timezone - on
// // // // Railway that's UTC, not IST. "Today" was therefore starting at
// // // // 5:30am IST instead of midnight IST, so anything done between
// // // // midnight and 5:30am IST was silently attributed to "yesterday",
// // // // and the dashboard's "today" window didn't line up with what a
// // // // person in India genuinely means by "today." Every date boundary
// // // // below is now computed explicitly in Asia/Kolkata.
// // // function istTodayISO(): string {
// // //   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // // }
// // // function istDateKey(d: Date): string {
// // //   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // // }
// // // function istMidnightUTC(isoDate: string): Date {
// // //   // An IST calendar date's midnight, expressed as the correct UTC
// // //   // instant (IST is UTC+5:30, fixed offset, no DST).
// // //   return new Date(`${isoDate}T00:00:00+05:30`);
// // // }
// // // function startOfToday(): Date {
// // //   return istMidnightUTC(istTodayISO());
// // // }
// // // // Lets the dashboard show any single day, not just today. Passing no
// // // // date keeps the existing live behavior (end bound is "right now," so
// // // // today's numbers keep updating through the day) - a specific date
// // // // uses the full IST 00:00-23:59:59 window instead, since a past day
// // // // is never still "in progress."
// // // function dayBounds(dateStr?: string): [Date, Date] {
// // //   if (!dateStr) {
// // //     return [startOfToday(), new Date()];
// // //   }
// // //   const start = istMidnightUTC(dateStr);
// // //   const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
// // //   return [start, end];
// // // }
// // // function startOfMonth(): Date {
// // //   const iso = istTodayISO();
// // //   const [y, m] = iso.split("-");
// // //   return istMidnightUTC(`${y}-${m}-01`);
// // // }
// // // function daysAgo(n: number): Date {
// // //   const iso = istTodayISO();
// // //   const d = new Date(`${iso}T00:00:00+05:30`);
// // //   d.setUTCDate(d.getUTCDate() - n);
// // //   return istMidnightUTC(istDateKey(d));
// // // }
// // // function dateKey(d: Date) {
// // //   return istDateKey(d);
// // // }

// // // class DashboardService {
// // //   // Revenue across a set of locationIds (or every branch if
// // //   // undefined), between two dates - the one shared building block
// // //   // both dashboards' revenue numbers are built from, so "revenue"
// // //   // means exactly the same thing everywhere it appears.
// // //   private async getRevenue(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     fromDate: Date,
// // //     toDate: Date,
// // //   ) {
// // //     const rechargeWhere: any = {
// // //       tenantId,
// // //       type: "recharge",
// // //       isReversed: false,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     // NEW - card reissue fees. These are WalletTransaction rows with
// // //     // type: "reissue_fee" - genuine money collected (a lost-card
// // //     // replacement fee), which eod.service.ts already counts toward
// // //     // its totals but this dashboard never queried for at all. This
// // //     // was the exact cause of the EOD-vs-Dashboard revenue mismatch
// // //     // reported.
// // //     // FIXED (Phase D3) - unlike rechargeWhere just above, this never
// // //     // filtered isReversed - a reversed card-reissue fee (the
// // //     // customer was refunded, the sale undone) still counted as real
// // //     // revenue here. Confirmed by reading the condition directly
// // //     // before fixing it.
// // //     const reissueWhere: any = {
// // //       tenantId,
// // //       type: "reissue_fee",
// // //       isReversed: false,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     const saleWhere: any = {
// // //       tenantId,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     const packageWhere: any = {
// // //       tenantId,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     // CHANGED - a payment on a CANCELLED booking (a voided party) is no
// // //     // longer counted as revenue. EOD's net figures already excluded it;
// // //     // the dashboard kept counting it, so the two disagreed.
// // //     const bookingWhere: any = { tenantId, status: { [Op.ne]: "cancelled" } };
// // //     if (locationIds) {
// // //       rechargeWhere.locationId = { [Op.in]: locationIds };
// // //       reissueWhere.locationId = { [Op.in]: locationIds };
// // //       saleWhere.locationId = { [Op.in]: locationIds };
// // //       packageWhere.locationId = { [Op.in]: locationIds };
// // //       bookingWhere.locationId = { [Op.in]: locationIds };
// // //     }

// // //     const [
// // //       rechargeTxs,
// // //       reissueTxs,
// // //       directSales,
// // //       customerPackages,
// // //       bookingPayments,
// // //     ] = await Promise.all([
// // //       WalletTransaction.findAll({ where: rechargeWhere }),
// // //       WalletTransaction.findAll({ where: reissueWhere }),
// // //       DirectSale.findAll({ where: saleWhere }),
// // //       CustomerPackage.findAll({ where: packageWhere }),
// // //       BookingPayment.findAll({
// // //         where: { createdAt: { [Op.between]: [fromDate, toDate] } },
// // //         include: [{ model: Booking, where: bookingWhere, attributes: [] }],
// // //       }),
// // //     ]);

// // //     const rechargeTotal = rechargeTxs.reduce(
// // //       (sum, t) => sum + parseFloat(t.finalAmount),
// // //       0,
// // //     );
// // //     const reissueTotal = reissueTxs.reduce(
// // //       (sum, t) => sum + parseFloat(t.finalAmount),
// // //       0,
// // //     );
// // //     const saleTotal = directSales.reduce(
// // //       (sum, s) => sum + parseFloat(s.totalAmount),
// // //       0,
// // //     );
// // //     // FIXED (Phase D3) - the actual double-count, confirmed live
// // //     // against a real database before this fix: package.service.ts's
// // //     // assignPackage() creates BOTH a WalletTransaction (type:
// // //     // "recharge", counted in rechargeTotal above) AND a
// // //     // CustomerPackage row (amountPaid) for the SAME money, whenever a
// // //     // card is attached and there's a real price/bonus/duration to
// // //     // record. Summing CustomerPackage.amountPaid unconditionally
// // //     // meant every such package sale was counted TWICE - a Rs.2000
// // //     // package assignment made "revenue_today" read Rs.4000.
// // //     // excludedByWalletTx mirrors assignPackage()'s own condition for
// // //     // when it creates that WalletTransaction (cardId set AND genuine
// // //     // value to record) - those rows are skipped here since
// // //     // rechargeTotal already has them. A package assigned with no card
// // //     // (or a genuinely zero-value one) never got a WalletTransaction
// // //     // at all, so CustomerPackage.amountPaid remains its only record
// // //     // and is correctly still counted.
// // //     const packageTotal = customerPackages.reduce((sum, p: any) => {
// // //       const alreadyCountedAsRecharge =
// // //         !!p.cardId &&
// // //         (Number(p.amountPaid) > 0 ||
// // //           Number(p.bonusCredited) > 0 ||
// // //           Number(p.durationHours) > 0);
// // //       return alreadyCountedAsRecharge ? sum : sum + parseFloat(p.amountPaid);
// // //     }, 0);
// // //     const bookingTotal = bookingPayments.reduce(
// // //       (sum, p) => sum + parseFloat(p.amount),
// // //       0,
// // //     );

// // //     return {
// // //       total:
// // //         rechargeTotal + reissueTotal + saleTotal + packageTotal + bookingTotal,
// // //       rechargeTxs,
// // //       reissueTxs,
// // //       directSales,
// // //       customerPackages,
// // //       bookingPayments,
// // //       rechargeTotal,
// // //       reissueTotal,
// // //       saleTotal,
// // //       packageTotal,
// // //       bookingTotal,
// // //     };
// // //   }

// // //   // Distinct customers with any wallet activity in the range - the
// // //   // actual "footfall" metric, since a customer might tap in and be
// // //   // recharged/deducted multiple times in one visit and should only
// // //   // count once.
// // //   private async getFootfall(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     fromDate: Date,
// // //     toDate: Date,
// // //   ) {
// // //     const where: any = {
// // //       tenantId,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// // //     const txs = await WalletTransaction.findAll({
// // //       where,
// // //       attributes: ["cardId"],
// // //     });
// // //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// // //     if (cardIds.length === 0) return 0;

// // //     const cards = await Card.findAll({
// // //       where: { id: cardIds },
// // //       attributes: ["customerId"],
// // //     });
// // //     return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
// // //   }

// // //   // CHANGED - replaces getTenderBreakdown(). The old one only looked at
// // //   // card recharges (type "recharge"), so Cash / Card / UPI on the Branch
// // //   // Dashboard never included party payments, direct sales or reissue
// // //   // fees - while the Revenue tile above them did. That is why the tiles
// // //   // added up to less than Revenue ("92,100 vs 60,000").
// // //   //
// // //   // This slices the SAME revenue getRevenue() already computed, two
// // //   // ways at once:
// // //   //   - by SOURCE  (card recharges, direct sales, reissue fees,
// // //   //                 packages without a card, party payments)
// // //   //   - by TENDER  (cash / card / upi)
// // //   // so Cash + Card + UPI (+ other + unaccounted) always equals Revenue,
// // //   // and the manager can see exactly where each rupee came from.
// // //   private async getCollectionSummary(
// // //     tenantId: string,
// // //     rev: Awaited<ReturnType<DashboardService["getRevenue"]>>,
// // //   ) {
// // //     type Bucket = {
// // //       cash: number;
// // //       card: number;
// // //       upi: number;
// // //       other: number;
// // //       unaccounted: number;
// // //     };
// // //     const newBucket = (): Bucket => ({
// // //       cash: 0,
// // //       card: 0,
// // //       upi: 0,
// // //       other: 0,
// // //       unaccounted: 0,
// // //     });
// // //     const addMode = (b: Bucket, mode: string, amount: number) => {
// // //       const key = String(mode).toLowerCase();
// // //       if (key === "cash" || key === "card" || key === "upi") b[key] += amount;
// // //       else b.other += amount;
// // //     };

// // //     // One walker for "rows that carry a paymentMode (or MIXED + split
// // //     // rows)" - wallet transactions and direct sales both fit.
// // //     const tally = async (
// // //       rows: { id: string; paymentMode: any; amount: number }[],
// // //     ) => {
// // //       const b = newBucket();
// // //       const mixed = rows.filter((r) => r.paymentMode === "MIXED");
// // //       const splitsById = new Map<string, any[]>();
// // //       if (mixed.length > 0) {
// // //         const all = await Promise.all(
// // //           mixed.map((r) =>
// // //             paymentSplitRepository.findByTransaction(tenantId, r.id),
// // //           ),
// // //         );
// // //         mixed.forEach((r, i) => splitsById.set(r.id, all[i]));
// // //       }
// // //       for (const r of rows) {
// // //         if (r.paymentMode === "MIXED") {
// // //           let splitSum = 0;
// // //           for (const sp of splitsById.get(r.id) ?? []) {
// // //             const amt = parseFloat(sp.amount);
// // //             addMode(b, sp.paymentMode, amt);
// // //             splitSum += amt;
// // //           }
// // //           const shortfall = Number((r.amount - splitSum).toFixed(2));
// // //           if (Math.abs(shortfall) > 0.01) b.unaccounted += shortfall;
// // //         } else if (r.paymentMode) {
// // //           addMode(b, r.paymentMode, r.amount);
// // //         } else {
// // //           b.other += r.amount;
// // //         }
// // //       }
// // //       return b;
// // //     };

// // //     // NEW - online (app / Razorpay) recharges have no cashier. They used to
// // //     // sit inside "Card recharges & new cards", so staff could not tell why
// // //     // a card/UPI figure was higher than what the machines showed. They are
// // //     // now their own source; nothing is added or lost - the recharge source
// // //     // just loses exactly what the online source gains.
// // //     const isOnline = (t: { cashierId?: string | null }) =>
// // //       t.cashierId === null || t.cashierId === undefined;
// // //     const storeRecharge = rev.rechargeTxs.filter((t) => !isOnline(t));
// // //     const onlineRecharge = rev.rechargeTxs.filter((t) => isOnline(t));
// // //     const toRow = (t: (typeof rev.rechargeTxs)[number]) => ({
// // //       id: t.id,
// // //       paymentMode: t.paymentMode,
// // //       amount: parseFloat(t.finalAmount),
// // //     });
// // //     const onlineTotal = onlineRecharge.reduce(
// // //       (sum, t) => sum + parseFloat(t.finalAmount),
// // //       0,
// // //     );

// // //     const [rechargeB, onlineB, reissueB, saleB] = await Promise.all([
// // //       tally(storeRecharge.map(toRow)),
// // //       tally(onlineRecharge.map(toRow)),
// // //       tally(
// // //         rev.reissueTxs.map((t) => ({
// // //           id: t.id,
// // //           paymentMode: t.paymentMode,
// // //           amount: parseFloat(t.finalAmount),
// // //         })),
// // //       ),
// // //       tally(
// // //         rev.directSales.map((s) => ({
// // //           id: s.id,
// // //           paymentMode: s.paymentMode,
// // //           amount: parseFloat(s.totalAmount),
// // //         })),
// // //       ),
// // //     ]);

// // //     // Packages sold WITHOUT a card have no wallet transaction and no
// // //     // payment mode on record, so their money can only be shown as
// // //     // "other". (Card-linked packages are already inside recharge.)
// // //     const packageOnly = (rev.customerPackages as any[]).filter(
// // //       (p) =>
// // //         !(
// // //           !!p.cardId &&
// // //           (Number(p.amountPaid) > 0 ||
// // //             Number(p.bonusCredited) > 0 ||
// // //             Number(p.durationHours) > 0)
// // //         ),
// // //     );
// // //     const packageB = newBucket();
// // //     packageB.other = packageOnly.reduce(
// // //       (sum, p) => sum + parseFloat(p.amountPaid),
// // //       0,
// // //     );

// // //     // rev.bookingPayments already excludes voided parties (see
// // //     // getRevenue), so this is the NET party money.
// // //     const partyB = newBucket();
// // //     for (const bp of rev.bookingPayments) {
// // //       addMode(partyB, bp.tender, parseFloat(bp.amount));
// // //     }

// // //     const r2 = (n: number) => Number(n.toFixed(2));
// // //     const mk = (
// // //       key: string,
// // //       label: string,
// // //       count: number,
// // //       amount: number,
// // //       b: Bucket,
// // //     ) => ({
// // //       key,
// // //       label,
// // //       count,
// // //       amount: r2(amount),
// // //       cash: r2(b.cash),
// // //       card: r2(b.card),
// // //       upi: r2(b.upi),
// // //       other: r2(b.other + b.unaccounted),
// // //     });
// // //     const sources = [
// // //       mk(
// // //         "recharge",
// // //         "Card recharges & new cards",
// // //         storeRecharge.length,
// // //         rev.rechargeTotal - onlineTotal,
// // //         rechargeB,
// // //       ),
// // //       mk(
// // //         "online",
// // //         "Online (app) payments",
// // //         onlineRecharge.length,
// // //         onlineTotal,
// // //         onlineB,
// // //       ),
// // //       mk(
// // //         "direct_sale",
// // //         "Direct sales",
// // //         rev.directSales.length,
// // //         rev.saleTotal,
// // //         saleB,
// // //       ),
// // //       mk(
// // //         "reissue_fee",
// // //         "Card reissue fees",
// // //         rev.reissueTxs.length,
// // //         rev.reissueTotal,
// // //         reissueB,
// // //       ),
// // //       mk(
// // //         "package_no_card",
// // //         "Packages (no card)",
// // //         packageOnly.length,
// // //         rev.packageTotal,
// // //         packageB,
// // //       ),
// // //       mk(
// // //         "party",
// // //         "Party payments",
// // //         rev.bookingPayments.length,
// // //         rev.bookingTotal,
// // //         partyB,
// // //       ),
// // //     ].filter((x) => x.count > 0 || x.amount > 0);

// // //     const all = [rechargeB, onlineB, reissueB, saleB, packageB, partyB];
// // //     const sum = (k: keyof Bucket) => all.reduce((s, b) => s + b[k], 0);
// // //     return {
// // //       sources,
// // //       tender: {
// // //         cash: sum("cash"),
// // //         card: sum("card"),
// // //         upi: sum("upi"),
// // //         other: sum("other"),
// // //         unaccounted: sum("unaccounted"),
// // //       },
// // //       party: {
// // //         total: r2(rev.bookingTotal),
// // //         count: rev.bookingPayments.length,
// // //         cash: r2(partyB.cash),
// // //         card: r2(partyB.card),
// // //         upi: r2(partyB.upi),
// // //       },
// // //       // NEW - online (app) money on its own, already inside tender above.
// // //       online: {
// // //         total: r2(onlineTotal),
// // //         count: onlineRecharge.length,
// // //         cash: r2(onlineB.cash),
// // //         card: r2(onlineB.card),
// // //         upi: r2(onlineB.upi),
// // //       },
// // //     };
// // //   }

// // //   // NEW - genuine Top Games, replacing the hardcoded `top_games: []`
// // //   // placeholder that was never implemented. Groups "deduct" wallet
// // //   // transactions (a device play) by device over the given range,
// // //   // same pattern eod.service.ts already uses for its own Game Report.
// // //   private async getTopGames(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     fromDate: Date,
// // //     toDate: Date,
// // //     limit = 5,
// // //   ) {
// // //     const where: any = {
// // //       tenantId,
// // //       type: "deduct",
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// // //     const txs = await WalletTransaction.findAll({
// // //       where,
// // //       attributes: ["deviceId", "finalAmount"],
// // //     });
// // //     if (txs.length === 0) return [];

// // //     const deviceIds = [
// // //       ...new Set(txs.map((t) => t.deviceId).filter(Boolean)),
// // //     ] as string[];
// // //     const devices = deviceIds.length
// // //       ? await Device.findAll({ where: { id: deviceIds } })
// // //       : [];
// // //     const deviceMap = new Map(devices.map((d) => [d.id, d.name]));

// // //     const grouped = new Map<string, { playCount: number; revenue: number }>();
// // //     for (const t of txs) {
// // //       const key = t.deviceId ?? "unknown";
// // //       const g = grouped.get(key) ?? { playCount: 0, revenue: 0 };
// // //       g.playCount += 1;
// // //       g.revenue += parseFloat(t.finalAmount);
// // //       grouped.set(key, g);
// // //     }

// // //     return [...grouped.entries()]
// // //       .map(([deviceId, g]) => ({
// // //         id: deviceId,
// // //         name: deviceMap.get(deviceId) ?? "Unknown device",
// // //         playCount: g.playCount,
// // //         revenue: Number(g.revenue.toFixed(2)),
// // //       }))
// // //       .sort((a, b) => b.revenue - a.revenue)
// // //       .slice(0, limit);
// // //   }

// // //   // Highest lifetime-recharge customers this month, ranked - grouped
// // //   // in memory the same way this whole service already handles
// // //   // per-customer aggregation elsewhere, since a GROUP BY across the
// // //   // card->customer join is more fragile than pulling the range and
// // //   // summing here.
// // //   private async getTopSpenders(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     limit = 10,
// // //   ) {
// // //     const where: any = {
// // //       tenantId,
// // //       type: "recharge",
// // //       isReversed: false,
// // //       createdAt: { [Op.gte]: startOfMonth() },
// // //     };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// // //     const txs = await WalletTransaction.findAll({
// // //       where,
// // //       attributes: ["cardId", "finalAmount"],
// // //     });
// // //     if (txs.length === 0) return [];

// // //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// // //     const cards = await Card.findAll({ where: { id: cardIds } });
// // //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// // //     const spendByCustomer = new Map<string, number>();
// // //     for (const t of txs) {
// // //       const card = cardMap.get(t.cardId);
// // //       if (!card?.customerId) continue;
// // //       spendByCustomer.set(
// // //         card.customerId,
// // //         (spendByCustomer.get(card.customerId) ?? 0) + parseFloat(t.finalAmount),
// // //       );
// // //     }

// // //     const ranked = [...spendByCustomer.entries()]
// // //       .sort((a, b) => b[1] - a[1])
// // //       .slice(0, limit);
// // //     const topCustomerIds = ranked.map(([id]) => id);
// // //     const customers = topCustomerIds.length
// // //       ? await Customer.findAll({ where: { id: topCustomerIds } })
// // //       : [];
// // //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// // //     return ranked.map(([customerId, amount]) => ({
// // //       id: customerId,
// // //       name: customerMap.get(customerId)?.name ?? "Unknown",
// // //       phone: customerMap.get(customerId)?.phone ?? "—",
// // //       totalSpentThisMonth: Number(amount.toFixed(2)),
// // //     }));
// // //   }

// // //   // Next few scheduled bookings, soonest first.
// // //   // FIXED - this only filtered by eventDate >= today, so a booking
// // //   // earlier TODAY (e.g. an 11:30am party, checked at 2:40pm) stayed
// // //   // in "upcoming" for the rest of the day even though it had already
// // //   // happened. Genuinely "upcoming" means the event's full date+time
// // //   // hasn't passed yet, not just that its calendar date is today or
// // //   // later - so this now pulls a slightly wider pool from the DB
// // //   // (today's date onward, same as before) and filters it down to
// // //   // only events whose eventDate+startTime instant is still in the
// // //   // future, before applying the real limit.
// // //   private async getUpcomingBookings(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     limit = 5,
// // //   ) {
// // //     const where: any = {
// // //       tenantId,
// // //       eventDate: { [Op.gte]: istTodayISO() },
// // //       status: { [Op.ne]: "cancelled" },
// // //     };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// // //     const bookings = await Booking.findAll({
// // //       where,
// // //       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
// // //       order: [
// // //         ["eventDate", "ASC"],
// // //         ["startTime", "ASC"],
// // //       ],
// // //       // Fetch a wider pool than the final limit - today's already-past
// // //       // bookings get filtered out below, so the DB limit alone could
// // //       // otherwise hand back a page that's mostly (or entirely) stale
// // //       // by the time it's filtered.
// // //       limit: limit + 10,
// // //     });

// // //     const now = new Date();
// // //     const stillUpcoming = bookings.filter((b: any) => {
// // //       if (!b.eventDate) return true;
// // //       const time = b.startTime
// // //         ? String(b.startTime).length <= 5
// // //           ? `${b.startTime}:00`
// // //           : b.startTime
// // //         : "23:59:59";
// // //       const eventInstant = new Date(`${b.eventDate}T${time}+05:30`);
// // //       return Number.isNaN(eventInstant.getTime()) || eventInstant >= now;
// // //     });

// // //     const locIds = [...new Set(stillUpcoming.map((b: any) => b.locationId))];
// // //     const locs = locIds.length
// // //       ? await Location.findAll({ where: { id: locIds } })
// // //       : [];
// // //     const locMap = new Map(locs.map((l) => [l.id, l.name]));

// // //     return stillUpcoming.slice(0, limit).map((b: any) => ({
// // //       id: b.id,
// // //       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
// // //       guestPhone: b.Customer?.phone ?? b.guestPhone ?? null,
// // //       category: b.category,
// // //       customCategory: b.customCategory,
// // //       eventDate: b.eventDate,
// // //       startTime: b.startTime,
// // //       durationHours: b.durationHours,
// // //       guestsAdults: b.guestsAdults ?? 0,
// // //       guestsChildren: b.guestsChildren ?? 0,
// // //       locationName: locMap.get(b.locationId) ?? "—",
// // //       status: b.status,
// // //     }));
// // //   }

// // //   // Which packages are actually selling this month, ranked by how
// // //   // many times each was sold.
// // //   private async getTopPackages(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     limit = 5,
// // //   ) {
// // //     const where: any = { tenantId, createdAt: { [Op.gte]: startOfMonth() } };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// // //     const assignments = await CustomerPackage.findAll({
// // //       where,
// // //       attributes: ["packageId", "amountPaid"],
// // //     });
// // //     if (assignments.length === 0) return [];

// // //     const packageIds = [...new Set(assignments.map((a) => a.packageId))];
// // //     const packages = await Package.findAll({ where: { id: packageIds } });
// // //     const packageMap = new Map(packages.map((p) => [p.id, p]));

// // //     const grouped = new Map<string, { count: number; revenue: number }>();
// // //     for (const a of assignments) {
// // //       const g = grouped.get(a.packageId) ?? { count: 0, revenue: 0 };
// // //       g.count += 1;
// // //       g.revenue += parseFloat(a.amountPaid);
// // //       grouped.set(a.packageId, g);
// // //     }

// // //     return [...grouped.entries()]
// // //       .map(([packageId, g]) => ({
// // //         id: packageId,
// // //         name: packageMap.get(packageId)?.name ?? "Unknown",
// // //         type: packageMap.get(packageId)?.type ?? "other",
// // //         salesCount: g.count,
// // //         revenue: Number(g.revenue.toFixed(2)),
// // //       }))
// // //       .sort((a, b) => b.salesCount - a.salesCount)
// // //       .slice(0, limit);
// // //   }

// // //   async getSuperAdminDashboard(
// // //     creator: CreatorContext,
// // //     selectedDate?: string,
// // //     selectedLocationId?: string,
// // //   ) {
// // //     const locations = await Location.findAll({
// // //       where: { tenantId: creator.tenantId, status: "active" },
// // //     });

// // //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// // //     const monthRevenue = await this.getRevenue(
// // //       creator.tenantId,
// // //       undefined,
// // //       startOfMonth(),
// // //       new Date(),
// // //     );
// // //     const footfall = await this.getFootfall(
// // //       creator.tenantId,
// // //       undefined,
// // //       dayStart,
// // //       dayEnd,
// // //     );

// // //     const [activeCards, allActiveCardsForLiability] = await Promise.all([
// // //       Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
// // //       Card.findAll({
// // //         where: { tenantId: creator.tenantId, status: "active" },
// // //         attributes: ["mainBalance", "bonusBalance"],
// // //       }),
// // //     ]);
// // //     const walletLiability = allActiveCardsForLiability.reduce(
// // //       (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// // //       0,
// // //     );

// // //     // 30-day revenue trend - one query per day would be 30 round
// // //     // trips, so pull the whole window once and group in memory
// // //     // instead. Now includes reissue fees too, same fix as getRevenue.
// // //     const rangeStart = daysAgo(29);
// // //     const rangeTxs = await WalletTransaction.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         type: "recharge",
// // //         isReversed: false,
// // //         createdAt: { [Op.gte]: rangeStart },
// // //       },
// // //       attributes: ["finalAmount", "createdAt"],
// // //     });
// // //     const rangeReissueTxs = await WalletTransaction.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         type: "reissue_fee",
// // //         createdAt: { [Op.gte]: rangeStart },
// // //       },
// // //       attributes: ["finalAmount", "createdAt"],
// // //     });
// // //     const rangeSales = await DirectSale.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         createdAt: { [Op.gte]: rangeStart },
// // //       },
// // //       attributes: ["totalAmount", "createdAt"],
// // //     });
// // //     const rangePackagesRaw = await CustomerPackage.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         createdAt: { [Op.gte]: rangeStart },
// // //       },
// // //       attributes: [
// // //         "amountPaid",
// // //         "createdAt",
// // //         "cardId",
// // //         "bonusCredited",
// // //         "durationHours",
// // //       ],
// // //     });
// // //     // FIXED (Phase D3) - same double-count as getRevenue() above: a
// // //     // card-linked package assignment with real value already has its
// // //     // own WalletTransaction counted in rangeTxs, so including its
// // //     // CustomerPackage.amountPaid here too would count it twice in
// // //     // both the 30-day trend chart and the revenue-source breakdown
// // //     // below.
// // //     const rangePackages = rangePackagesRaw.filter((p: any) => {
// // //       const alreadyCountedAsRecharge =
// // //         !!p.cardId &&
// // //         (Number(p.amountPaid) > 0 ||
// // //           Number(p.bonusCredited) > 0 ||
// // //           Number(p.durationHours) > 0);
// // //       return !alreadyCountedAsRecharge;
// // //     });
// // //     const rangeBookingPayments = await BookingPayment.findAll({
// // //       where: { createdAt: { [Op.gte]: rangeStart } },
// // //       include: [
// // //         {
// // //           model: Booking,
// // //           where: {
// // //             tenantId: creator.tenantId,
// // //             status: { [Op.ne]: "cancelled" },
// // //           },
// // //           attributes: [],
// // //         },
// // //       ],
// // //       attributes: ["amount", "createdAt"],
// // //     });
// // //     const byDate = new Map<string, number>();
// // //     for (let i = 0; i < 30; i++) {
// // //       byDate.set(dateKey(daysAgo(29 - i)), 0);
// // //     }
// // //     for (const t of rangeTxs) {
// // //       const key = dateKey(new Date(t.createdAt));
// // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// // //     }
// // //     for (const t of rangeReissueTxs) {
// // //       const key = dateKey(new Date(t.createdAt));
// // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// // //     }
// // //     for (const s of rangeSales) {
// // //       const key = dateKey(new Date(s.createdAt));
// // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
// // //     }
// // //     for (const p of rangePackages) {
// // //       const key = dateKey(new Date(p.createdAt));
// // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(p.amountPaid));
// // //     }
// // //     for (const bp of rangeBookingPayments) {
// // //       const key = dateKey(new Date(bp.createdAt));
// // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(bp.amount));
// // //     }
// // //     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
// // //       date,
// // //       revenue: Number(revenue.toFixed(2)),
// // //     }));

// // //     // Tenant-wide revenue source split, now genuinely 5 sources
// // //     // (reissue fees added) instead of 4.
// // //     const revenueBreakdown = {
// // //       recharge: Number(
// // //         rangeTxs
// // //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// // //           .toFixed(2),
// // //       ),
// // //       reissueFee: Number(
// // //         rangeReissueTxs
// // //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// // //           .toFixed(2),
// // //       ),
// // //       directSale: Number(
// // //         rangeSales
// // //           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
// // //           .toFixed(2),
// // //       ),
// // //       package: Number(
// // //         rangePackages
// // //           .reduce((sum, p) => sum + parseFloat(p.amountPaid), 0)
// // //           .toFixed(2),
// // //       ),
// // //       booking: Number(
// // //         rangeBookingPayments
// // //           .reduce((sum, bp) => sum + parseFloat(bp.amount), 0)
// // //           .toFixed(2),
// // //       ),
// // //     };

// // //     const lastMonthStart = new Date(startOfMonth());
// // //     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
// // //     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);

// // //     const branchRows = await Promise.all(
// // //       locations.map(async (loc) => {
// // //         const [
// // //           todayRev,
// // //           monthRev,
// // //           lastMonthRev,
// // //           foot,
// // //           monthTxs,
// // //           vipCount,
// // //           newCustomers,
// // //           totalCustomers,
// // //           branchCards,
// // //           branchLowStock,
// // //         ] = await Promise.all([
// // //           this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
// // //           this.getRevenue(
// // //             creator.tenantId,
// // //             [loc.id],
// // //             startOfMonth(),
// // //             new Date(),
// // //           ),
// // //           this.getRevenue(
// // //             creator.tenantId,
// // //             [loc.id],
// // //             lastMonthStart,
// // //             lastMonthEnd,
// // //           ),
// // //           this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
// // //           WalletTransaction.count({
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               locationId: loc.id,
// // //               type: "recharge",
// // //               isReversed: false,
// // //               createdAt: { [Op.gte]: startOfMonth() },
// // //             },
// // //           }),
// // //           Customer.count({
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               locationId: loc.id,
// // //               isVip: true,
// // //             },
// // //           }),
// // //           Customer.count({
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               locationId: loc.id,
// // //               createdAt: { [Op.gte]: startOfMonth() },
// // //             },
// // //           }),
// // //           Customer.count({
// // //             where: { tenantId: creator.tenantId, locationId: loc.id },
// // //           }),
// // //           Card.findAll({
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               issuedLocationId: loc.id,
// // //               status: "active",
// // //             },
// // //             attributes: ["mainBalance", "bonusBalance"],
// // //           }),
// // //           Prize.findAll({
// // //             where: {
// // //               tenantId: creator.tenantId,
// // //               locationId: loc.id,
// // //               stock: { [Op.lte]: col("min_stock") } as any,
// // //             },
// // //           }),
// // //         ]);

// // //         const growthPct =
// // //           lastMonthRev.total > 0
// // //             ? Number(
// // //                 (
// // //                   ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
// // //                   100
// // //                 ).toFixed(1),
// // //               )
// // //             : null;

// // //         const branchLiability = branchCards.reduce(
// // //           (sum, c) =>
// // //             sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// // //           0,
// // //         );

// // //         return {
// // //           id: loc.id,
// // //           name: loc.name,
// // //           revenue: Number(todayRev.total.toFixed(2)),
// // //           monthRevenue: Number(monthRev.total.toFixed(2)),
// // //           footfall: foot,
// // //           avgTransaction:
// // //             monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
// // //           vipCustomers: vipCount,
// // //           newCustomersThisMonth: newCustomers,
// // //           totalCustomers,
// // //           returningCustomers: Math.max(0, totalCustomers - newCustomers),
// // //           activeCards: branchCards.length,
// // //           walletLiability: Number(branchLiability.toFixed(2)),
// // //           lowStockItems: branchLowStock.map((p) => ({
// // //             id: p.id,
// // //             name: p.name,
// // //             stock: p.stock,
// // //           })),
// // //           growthPct,
// // //           uptime: 0,
// // //         };
// // //       }),
// // //     );

// // //     let bestBranch = null;
// // //     let worstBranch = null;
// // //     if (branchRows.length > 1) {
// // //       const sorted = [...branchRows].sort(
// // //         (a, b) => b.monthRevenue - a.monthRevenue,
// // //       );
// // //       bestBranch = sorted[0];
// // //       worstBranch = sorted[sorted.length - 1];
// // //     }

// // //     const alerts: { level: "danger" | "warning"; message: string }[] = [];
// // //     const branchesWithLowStock = branchRows.filter(
// // //       (b) => b.lowStockItems.length > 0,
// // //     );
// // //     if (branchesWithLowStock.length > 0) {
// // //       const totalLowStockItems = branchesWithLowStock.reduce(
// // //         (sum, b) => sum + b.lowStockItems.length,
// // //         0,
// // //       );
// // //       alerts.push({
// // //         level: "warning",
// // //         message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
// // //       });
// // //     }
// // //     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
// // //     if (zeroRevenueBranches.length > 0) {
// // //       alerts.push({
// // //         level: "warning",
// // //         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
// // //       });
// // //     }
// // //     const decliningBranches = branchRows.filter(
// // //       (b) => b.growthPct !== null && b.growthPct <= -15,
// // //     );
// // //     if (decliningBranches.length > 0) {
// // //       alerts.push({
// // //         level: "danger",
// // //         message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
// // //       });
// // //     }

// // //     const recentTxs = await WalletTransaction.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         type: "recharge",
// // //         isReversed: false,
// // //         ...(selectedDate
// // //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// // //           : {}),
// // //       },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: 25,
// // //     });
// // //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// // //     const recentCards = recentCardIds.length
// // //       ? await Card.findAll({ where: { id: recentCardIds } })
// // //       : [];
// // //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// // //     const recentCustomerIds = [
// // //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// // //     ] as string[];
// // //     const recentCustomers = recentCustomerIds.length
// // //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// // //       : [];
// // //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
// // //     const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

// // //     const recentActivity = recentTxs.map((t) => {
// // //       const card = recentCardMap.get(t.cardId);
// // //       const customer = card?.customerId
// // //         ? recentCustomerMap.get(card.customerId)
// // //         : null;
// // //       return {
// // //         id: t.id,
// // //         createdAt: t.createdAt,
// // //         amount: Number(t.finalAmount),
// // //         customerName: customer?.name ?? "Unknown",
// // //         branchName: recentLocationMap.get(t.locationId) ?? "—",
// // //         paymentMode: t.paymentMode,
// // //       };
// // //     });

// // //     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
// // //     const [topSpenders, upcomingBookings, topPackages, topGames] =
// // //       await Promise.all([
// // //         this.getTopSpenders(creator.tenantId, widgetScope),
// // //         this.getUpcomingBookings(creator.tenantId, widgetScope),
// // //         this.getTopPackages(creator.tenantId, widgetScope),
// // //         // NEW - genuinely real top games now, scoped the same way as
// // //         // the other branch-filterable widgets above, for the
// // //         // selected day's window.
// // //         this.getTopGames(creator.tenantId, widgetScope, dayStart, dayEnd),
// // //       ]);

// // //     const deviceScopeWhere: any = { tenantId: creator.tenantId };
// // //     if (selectedLocationId) deviceScopeWhere.locationId = selectedLocationId;
// // //     else deviceScopeWhere.locationId = { [Op.in]: locations.map((l) => l.id) };
// // //     const [deviceTotal, deviceActive] = await Promise.all([
// // //       Device.count({ where: deviceScopeWhere }),
// // //       Device.count({ where: { ...deviceScopeWhere, status: "active" } }),
// // //     ]);

// // //     return {
// // //       selected_date: selectedDate || null,
// // //       top_spenders: topSpenders,
// // //       upcoming_bookings: upcomingBookings,
// // //       top_packages: topPackages,
// // //       kpis: {
// // //         revenue_month: monthRevenue.total.toFixed(2),
// // //         branches: locations.length,
// // //         footfall,
// // //         cards: activeCards,
// // //         wallet_liability: walletLiability.toFixed(2),
// // //         total_customers: branchRows.reduce(
// // //           (sum, b) => sum + b.totalCustomers,
// // //           0,
// // //         ),
// // //         new_customers_this_month: branchRows.reduce(
// // //           (sum, b) => sum + b.newCustomersThisMonth,
// // //           0,
// // //         ),
// // //       },
// // //       devices: { online: deviceActive, total: deviceTotal },
// // //       revenue_series: revenueSeries,
// // //       revenue_breakdown: revenueBreakdown,
// // //       branch_rows: branchRows,
// // //       best_branch: bestBranch,
// // //       worst_branch: worstBranch,
// // //       recent_activity: recentActivity,
// // //       // FIXED - genuinely real data now, not a hardcoded placeholder.
// // //       top_games: topGames,
// // //       top_games_is_sample_data: false,
// // //       alerts,
// // //     };
// // //   }

// // //   async getStoreManagerDashboard(
// // //     creator: CreatorContext,
// // //     selectedDate?: string,
// // //   ) {
// // //     const locationIds = creator.locationIds;
// // //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// // //     const todayRevenue = await this.getRevenue(
// // //       creator.tenantId,
// // //       locationIds,
// // //       dayStart,
// // //       dayEnd,
// // //     );
// // //     const footfall = await this.getFootfall(
// // //       creator.tenantId,
// // //       locationIds,
// // //       dayStart,
// // //       dayEnd,
// // //     );
// // //     const collection = await this.getCollectionSummary(
// // //       creator.tenantId,
// // //       todayRevenue,
// // //     );
// // //     const tender = collection.tender;

// // //     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
// // //       Customer.count({
// // //         where: {
// // //           tenantId: creator.tenantId,
// // //           locationId: { [Op.in]: locationIds },
// // //         },
// // //       }),
// // //       Customer.count({
// // //         where: {
// // //           tenantId: creator.tenantId,
// // //           locationId: { [Op.in]: locationIds },
// // //           createdAt: { [Op.gte]: startOfMonth() },
// // //         },
// // //       }),
// // //     ]);

// // //     const redemptions = await Redemption.count({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId: { [Op.in]: locationIds },
// // //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// // //       },
// // //     });

// // //     const dayTxs = await WalletTransaction.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         type: "recharge",
// // //         isReversed: false,
// // //         locationId: { [Op.in]: locationIds },
// // //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// // //       },
// // //       attributes: ["finalAmount", "createdAt"],
// // //     });
// // //     const daySales = await DirectSale.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId: { [Op.in]: locationIds },
// // //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// // //       },
// // //       attributes: ["totalAmount", "createdAt"],
// // //     });
// // //     const byHour = new Map<string, number>();
// // //     for (let h = 0; h < 24; h++) {
// // //       byHour.set(String(h).padStart(2, "0") + ":00", 0);
// // //     }
// // //     for (const t of dayTxs) {
// // //       // FIXED - hour-of-day now genuinely read in IST, not server
// // //       // local time - same root cause as the day-boundary bug above.
// // //       const hour =
// // //         new Date(t.createdAt)
// // //           .toLocaleString("en-GB", {
// // //             timeZone: "Asia/Kolkata",
// // //             hour: "2-digit",
// // //             hour12: false,
// // //           })
// // //           .padStart(2, "0") + ":00";
// // //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// // //     }
// // //     // NEW - party payments and reissue fees were missing from the hourly
// // //     // chart, so its bars did not add up to Revenue.
// // //     for (const bp of todayRevenue.bookingPayments) {
// // //       const hour =
// // //         new Date(bp.createdAt)
// // //           .toLocaleString("en-GB", {
// // //             timeZone: "Asia/Kolkata",
// // //             hour: "2-digit",
// // //             hour12: false,
// // //           })
// // //           .padStart(2, "0") + ":00";
// // //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(bp.amount));
// // //     }
// // //     for (const rt of todayRevenue.reissueTxs) {
// // //       const hour =
// // //         new Date(rt.createdAt)
// // //           .toLocaleString("en-GB", {
// // //             timeZone: "Asia/Kolkata",
// // //             hour: "2-digit",
// // //             hour12: false,
// // //           })
// // //           .padStart(2, "0") + ":00";
// // //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(rt.finalAmount));
// // //     }
// // //     for (const s of daySales) {
// // //       const hour =
// // //         new Date(s.createdAt)
// // //           .toLocaleString("en-GB", {
// // //             timeZone: "Asia/Kolkata",
// // //             hour: "2-digit",
// // //             hour12: false,
// // //           })
// // //           .padStart(2, "0") + ":00";
// // //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
// // //     }
// // //     const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
// // //       hour,
// // //       revenue: Number(revenue.toFixed(2)),
// // //     }));

// // //     const lowStockPrizes = await Prize.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId: { [Op.in]: locationIds },
// // //         stock: { [Op.lte]: col("min_stock") } as any,
// // //       },
// // //     });

// // //     const recentTxs = await WalletTransaction.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId: { [Op.in]: locationIds },
// // //         type: "recharge",
// // //         isReversed: false,
// // //         ...(selectedDate
// // //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// // //           : {}),
// // //       },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: 25,
// // //     });
// // //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// // //     const recentCards = recentCardIds.length
// // //       ? await Card.findAll({ where: { id: recentCardIds } })
// // //       : [];
// // //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// // //     const recentCustomerIds = [
// // //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// // //     ] as string[];
// // //     const recentCustomers = recentCustomerIds.length
// // //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// // //       : [];
// // //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

// // //     const recentActivity = recentTxs.map((t) => {
// // //       const card = recentCardMap.get(t.cardId);
// // //       const customer = card?.customerId
// // //         ? recentCustomerMap.get(card.customerId)
// // //         : null;
// // //       return {
// // //         id: t.id,
// // //         createdAt: t.createdAt,
// // //         amount: Number(t.finalAmount),
// // //         customerName: customer?.name ?? "Unknown",
// // //         paymentMode: t.paymentMode,
// // //       };
// // //     });

// // //     const [topSpenders, upcomingBookings, topPackages, topGames] =
// // //       await Promise.all([
// // //         this.getTopSpenders(creator.tenantId, locationIds),
// // //         this.getUpcomingBookings(creator.tenantId, locationIds),
// // //         this.getTopPackages(creator.tenantId, locationIds),
// // //         // NEW - genuinely real top games for this branch's selected
// // //         // day window, replacing the hardcoded empty array.
// // //         this.getTopGames(creator.tenantId, locationIds, dayStart, dayEnd),
// // //       ]);

// // //     const [deviceTotal, deviceActive] = await Promise.all([
// // //       Device.count({
// // //         where: {
// // //           tenantId: creator.tenantId,
// // //           locationId: { [Op.in]: locationIds },
// // //         },
// // //       }),
// // //       Device.count({
// // //         where: {
// // //           tenantId: creator.tenantId,
// // //           locationId: { [Op.in]: locationIds },
// // //           status: "active",
// // //         },
// // //       }),
// // //     ]);

// // //     return {
// // //       selected_date: selectedDate || null,
// // //       top_spenders: topSpenders,
// // //       upcoming_bookings: upcomingBookings,
// // //       top_packages: topPackages,
// // //       kpis: {
// // //         revenue_today: todayRevenue.total.toFixed(2),
// // //         footfall,
// // //         active_devices: deviceActive,
// // //         device_total: deviceTotal,
// // //         redemptions,
// // //         total_customers: totalCustomers,
// // //         new_customers_this_month: newCustomersThisMonth,
// // //         returning_customers: Math.max(
// // //           0,
// // //           totalCustomers - newCustomersThisMonth,
// // //         ),
// // //         tender: {
// // //           cash: tender.cash.toFixed(2),
// // //           card: tender.card.toFixed(2),
// // //           upi: tender.upi.toFixed(2),
// // //           unaccounted: (tender.unaccounted ?? 0).toFixed(2),
// // //           // NEW - money with no payment mode on record (packages sold
// // //           // without a card). Zero on most days.
// // //           other: (tender.other ?? 0).toFixed(2),
// // //         },
// // //         // NEW - where today's collection came from, each source with its
// // //         // own cash / card / UPI split. Adds up to revenue_today.
// // //         collection_sources: collection.sources,
// // //         // NEW - party money on its own (already inside the tiles above).
// // //         party: collection.party,
// // //         online: collection.online, // NEW
// // //       },
// // //       hourly,
// // //       // FIXED - genuinely real data now.
// // //       top_games: topGames,
// // //       top_games_is_sample_data: false,
// // //       low_stock: lowStockPrizes.map((p) => ({
// // //         id: p.id,
// // //         name: p.name,
// // //         stock: p.stock,
// // //       })),
// // //       recent_activity: recentActivity,
// // //     };
// // //   }

// // //   async getAiInsights(creator: CreatorContext) {
// // //     const insights: {
// // //       title: string;
// // //       detail: string;
// // //       impact: "high" | "medium" | "low";
// // //     }[] = [];

// // //     const isSuper = creator.role === "tenant_super_admin";
// // //     const locationIds = isSuper ? undefined : creator.locationIds;

// // //     const monthRevenue = await this.getRevenue(
// // //       creator.tenantId,
// // //       locationIds,
// // //       startOfMonth(),
// // //       new Date(),
// // //     );
// // //     const lastMonthStart = new Date(startOfMonth());
// // //     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
// // //     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);
// // //     const lastMonthRevenue = await this.getRevenue(
// // //       creator.tenantId,
// // //       locationIds,
// // //       lastMonthStart,
// // //       lastMonthEnd,
// // //     );

// // //     if (lastMonthRevenue.total > 0) {
// // //       const change =
// // //         ((monthRevenue.total - lastMonthRevenue.total) /
// // //           lastMonthRevenue.total) *
// // //         100;
// // //       if (Math.abs(change) >= 5) {
// // //         insights.push({
// // //           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
// // //           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
// // //           impact:
// // //             change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
// // //         });
// // //       }
// // //     }

// // //     const prizeWhere: any = {
// // //       tenantId: creator.tenantId,
// // //       stock: { [Op.lte]: col("min_stock") } as any,
// // //     };
// // //     if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
// // //     const lowStockCount = await Prize.count({ where: prizeWhere });
// // //     if (lowStockCount > 0) {
// // //       insights.push({
// // //         title: "Prizes need restocking",
// // //         detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
// // //         impact: lowStockCount >= 5 ? "high" : "medium",
// // //       });
// // //     }

// // //     if (insights.length === 0) {
// // //       insights.push({
// // //         title: "Nothing unusual to report",
// // //         detail:
// // //           "Revenue and stock levels look steady - no immediate action needed.",
// // //         impact: "low",
// // //       });
// // //     }

// // //     return { source: "heuristics", insights };
// // //   }

// // //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       // FIXED - this only ever matched "recharge", so a card reissue
// // //       // fee (type: "reissue_fee") - real cash/card/upi genuinely
// // //       // collected at this till - never showed up in the shift tiles
// // //       // at all. Recharge/new-card-registration/package-sale all
// // //       // already use type:"recharge" (confirmed in card.service.ts and
// // //       // package.service.ts), so they were never the gap - reissue fee
// // //       // was the one money-collecting type missing from this list.
// // //       type: { [Op.in]: ["recharge", "reissue_fee"] },
// // //       isReversed: false,
// // //       createdAt: { [Op.gte]: startOfToday() },
// // //     };
// // //     const todayTxs = await WalletTransaction.findAll({ where });

// // //     const byTender: Record<string, number> = {
// // //       cash: 0,
// // //       card: 0,
// // //       upi: 0,
// // //       unaccounted: 0,
// // //     };
// // //     const mixedTodayTxs = todayTxs.filter((t) => t.paymentMode === "MIXED");
// // //     const todaySplitsByTxId = new Map<string, any[]>();
// // //     if (mixedTodayTxs.length > 0) {
// // //       const allSplits = await Promise.all(
// // //         mixedTodayTxs.map((t) =>
// // //           paymentSplitRepository.findByTransaction(creator.tenantId, t.id),
// // //         ),
// // //       );
// // //       mixedTodayTxs.forEach((t, i) =>
// // //         todaySplitsByTxId.set(t.id, allSplits[i]),
// // //       );
// // //     }
// // //     // NEW - money that arrived through the app (no cashier). It stays
// // //     // inside the totals below (it IS today's branch collection), but is
// // //     // also counted on its own so the till can see how much of the Card /
// // //     // UPI figure was never swiped or scanned at the counter.
// // //     const online = { total: 0, count: 0, cash: 0, card: 0, upi: 0 };
// // //     for (const t of todayTxs) {
// // //       const amount = parseFloat(t.finalAmount);
// // //       if (t.cashierId === null && t.type === "recharge") {
// // //         online.total += amount;
// // //         online.count += 1;
// // //         const k = String(t.paymentMode ?? "").toLowerCase();
// // //         if (k === "cash" || k === "card" || k === "upi") online[k] += amount;
// // //       }
// // //       if (t.paymentMode === "MIXED") {
// // //         const splits = todaySplitsByTxId.get(t.id) ?? [];
// // //         let splitSum = 0;
// // //         for (const s of splits) {
// // //           const key = s.paymentMode.toLowerCase();
// // //           const splitAmount = parseFloat(s.amount);
// // //           byTender[key] = (byTender[key] ?? 0) + splitAmount;
// // //           splitSum += splitAmount;
// // //         }
// // //         const shortfall = Number((amount - splitSum).toFixed(2));
// // //         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
// // //       } else if (t.paymentMode) {
// // //         const key = t.paymentMode.toLowerCase();
// // //         byTender[key] = (byTender[key] ?? 0) + amount;
// // //       }
// // //     }
// // //     // NEW - the shift used to be card recharges + reissue fees ONLY, so
// // //     // a party payment or a direct sale taken at this till never showed up
// // //     // in the Shift total, the Cash / Card / UPI tiles, the bill count or
// // //     // "Today's activity". Both are now added, each as its own line.
// // //     const todaySales = await DirectSale.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId,
// // //         createdAt: { [Op.gte]: startOfToday() },
// // //       },
// // //     });
// // //     const mixedSales = todaySales.filter((s) => s.paymentMode === "MIXED");
// // //     const saleSplitsById = new Map<string, any[]>();
// // //     if (mixedSales.length > 0) {
// // //       const allSplits = await Promise.all(
// // //         mixedSales.map((s) =>
// // //           paymentSplitRepository.findByTransaction(creator.tenantId, s.id),
// // //         ),
// // //       );
// // //       mixedSales.forEach((s, i) => saleSplitsById.set(s.id, allSplits[i]));
// // //     }
// // //     let saleTotal = 0;
// // //     for (const s of todaySales) {
// // //       const amount = parseFloat(s.totalAmount);
// // //       saleTotal += amount;
// // //       if (s.paymentMode === "MIXED") {
// // //         let splitSum = 0;
// // //         for (const sp of saleSplitsById.get(s.id) ?? []) {
// // //           const key = sp.paymentMode.toLowerCase();
// // //           const splitAmount = parseFloat(sp.amount);
// // //           byTender[key] = (byTender[key] ?? 0) + splitAmount;
// // //           splitSum += splitAmount;
// // //         }
// // //         const shortfall = Number((amount - splitSum).toFixed(2));
// // //         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
// // //       } else if (s.paymentMode) {
// // //         const key = s.paymentMode.toLowerCase();
// // //         byTender[key] = (byTender[key] ?? 0) + amount;
// // //       } else {
// // //         byTender.unaccounted += amount;
// // //       }
// // //     }

// // //     const party = await getPartyCollection({
// // //       tenantId: creator.tenantId,
// // //       locationIds: [locationId],
// // //       from: startOfToday(),
// // //       to: new Date(),
// // //     });
// // //     byTender.cash += party.byTender.cash;
// // //     byTender.card += party.byTender.card;
// // //     byTender.upi += party.byTender.upi;

// // //     const total =
// // //       byTender.cash + byTender.card + byTender.upi + byTender.unaccounted;

// // //     // NEW - "what actually happened" breakdown for the StatusBar
// // //     // Shift tile's dropdown, same spirit as the Card Categories stock
// // //     // badge's per-category dropdown. Grouped by what the cashier did
// // //     // (not raw tx type) so it reads like an activity log: how many
// // //     // recharges/new cards, how many package sales, how many reissue
// // //     // fees, and their rupee totals - independently tallyable against
// // //     // the till, without a separate query (todayTxs is already in hand).
// // //     const breakdownBuckets: Record<
// // //       string,
// // //       { label: string; count: number; amount: number }
// // //     > = {
// // //       recharge: { label: "Recharges & new cards", count: 0, amount: 0 },
// // //       package: { label: "Package sales", count: 0, amount: 0 },
// // //       reissue_fee: { label: "Card reissue fees", count: 0, amount: 0 },
// // //       // NEW - app payments, split out of "Recharges & new cards".
// // //       online: { label: "Online (app) payments", count: 0, amount: 0 },
// // //       // NEW - the two lines that were missing from the shift.
// // //       direct_sale: { label: "Direct sales", count: 0, amount: 0 },
// // //       party: { label: "Party payments", count: 0, amount: 0 },
// // //     };
// // //     for (const t of todayTxs) {
// // //       const amount = parseFloat(t.finalAmount);
// // //       const bucketKey =
// // //         t.type === "reissue_fee"
// // //           ? "reissue_fee"
// // //           : t.cashierId === null
// // //             ? "online"
// // //             : (t as any).packageId
// // //               ? "package"
// // //               : "recharge";
// // //       breakdownBuckets[bucketKey].count += 1;
// // //       breakdownBuckets[bucketKey].amount += amount;
// // //     }
// // //     breakdownBuckets.direct_sale.count = todaySales.length;
// // //     breakdownBuckets.direct_sale.amount = saleTotal;
// // //     breakdownBuckets.party.count = party.count;
// // //     breakdownBuckets.party.amount = party.total;
// // //     const breakdown: {
// // //       key: string;
// // //       label: string;
// // //       count: number;
// // //       amount: number;
// // //       isRevenue: boolean;
// // //     }[] = Object.entries(breakdownBuckets)
// // //       .filter(([, v]) => v.count > 0)
// // //       .map(([key, v]) => ({
// // //         key,
// // //         label: v.label,
// // //         count: v.count,
// // //         amount: Number(v.amount.toFixed(2)),
// // //         isRevenue: true,
// // //       }));

// // //     // NEW - migrated legacy customers must never be counted as a sale
// // //     // (type:"migration_credit", finalAmount:"0.00", no paymentMode -
// // //     // by design, card.service.ts never lets this touch revenue), but
// // //     // the cashier still asked to SEE it happened this shift. Queried
// // //     // separately from `where` above (which only matches
// // //     // recharge/reissue_fee) so it can never leak into cash/card/upi
// // //     // or `total`. isRevenue:false tells the frontend to render this
// // //     // bucket distinctly (e.g. grey, "not a sale") instead of as money
// // //     // collected at the till.
// // //     const migrationTxs = await WalletTransaction.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId,
// // //         type: "migration_credit",
// // //         createdAt: { [Op.gte]: startOfToday() },
// // //       },
// // //       attributes: ["id", "amountMain", "amountBonus"],
// // //     });
// // //     if (migrationTxs.length > 0) {
// // //       const migratedBalance = migrationTxs.reduce(
// // //         (sum, t: any) =>
// // //           sum +
// // //           parseFloat(t.amountMain || "0") +
// // //           parseFloat(t.amountBonus || "0"),
// // //         0,
// // //       );
// // //       breakdown.push({
// // //         key: "migration",
// // //         label: "Customers migrated (not a sale)",
// // //         count: migrationTxs.length,
// // //         amount: Number(migratedBalance.toFixed(2)),
// // //         isRevenue: false,
// // //       });
// // //     }

// // //     const customersWithDob = await Customer.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         locationId,
// // //         dob: { [Op.ne]: null },
// // //       },
// // //       attributes: ["id", "name", "dob"],
// // //     });

// // //     const today = new Date();
// // //     const in7Days = new Date();
// // //     in7Days.setDate(in7Days.getDate() + 7);

// // //     const upcomingBirthdays = customersWithDob
// // //       .map((c) => {
// // //         const dob = new Date(c.dob as any);
// // //         let thisYearBday = new Date(
// // //           today.getFullYear(),
// // //           dob.getMonth(),
// // //           dob.getDate(),
// // //         );
// // //         if (thisYearBday < today) {
// // //           thisYearBday = new Date(
// // //             today.getFullYear() + 1,
// // //             dob.getMonth(),
// // //             dob.getDate(),
// // //           );
// // //         }
// // //         return { customer: c, thisYearBday };
// // //       })
// // //       .filter(({ thisYearBday }) => thisYearBday <= in7Days)
// // //       .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
// // //       .map(({ customer, thisYearBday }) => ({
// // //         id: customer.id,
// // //         customerId: customer.id,
// // //         name: customer.name,
// // //         date: thisYearBday.toLocaleDateString("en-IN", {
// // //           day: "2-digit",
// // //           month: "short",
// // //         }),
// // //       }));

// // //     const [deviceTotal, deviceActive] = await Promise.all([
// // //       Device.count({ where: { tenantId: creator.tenantId, locationId } }),
// // //       Device.count({
// // //         where: {
// // //           tenantId: creator.tenantId,
// // //           locationId,
// // //           status: "active",
// // //         },
// // //       }),
// // //     ]);

// // //     // NEW - same "next few scheduled bookings" widget the admin/store
// // //     // manager dashboards already show, scoped to just this one branch
// // //     // (the till only cares about parties booked at its own location).
// // //     // Reuses the existing getUpcomingBookings() helper, no new query
// // //     // logic needed.
// // //     const upcomingBookings = await this.getUpcomingBookings(creator.tenantId, [
// // //       locationId,
// // //     ]);

// // //     return {
// // //       shift: {
// // //         total: Number(total.toFixed(2)),
// // //         cash: Number(byTender.cash.toFixed(2)),
// // //         card: Number(byTender.card.toFixed(2)),
// // //         upi: Number(byTender.upi.toFixed(2)),
// // //         unaccounted: Number((byTender.unaccounted ?? 0).toFixed(2)),
// // //         // CHANGED - bills now include direct sales and party payments.
// // //         count: todayTxs.length + todaySales.length + party.count,
// // //         breakdown, // NEW - StatusBar's Shift dropdown reads this
// // //         // NEW - party money on its own (already inside total / cash /
// // //         // card / upi above), so the till can show it as a separate line.
// // //         party: {
// // //           total: party.total,
// // //           count: party.count,
// // //           cash: party.byTender.cash,
// // //           card: party.byTender.card,
// // //           upi: party.byTender.upi,
// // //         },
// // //         // NEW - app / online money (already inside total / card / upi).
// // //         online: {
// // //           total: Number(online.total.toFixed(2)),
// // //           count: online.count,
// // //           cash: Number(online.cash.toFixed(2)),
// // //           card: Number(online.card.toFixed(2)),
// // //           upi: Number(online.upi.toFixed(2)),
// // //         },
// // //       },
// // //       devices: { online: deviceActive, total: deviceTotal },
// // //       flagged: [],
// // //       upcomingBirthdays,
// // //       upcomingBookings,
// // //     };
// // //   }
// // // }

// // // export default new DashboardService();

// // import { Op, col } from "sequelize";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import Card from "../db/models/card";
// // import Customer from "../db/models/customer";
// // import Location from "../db/models/location";
// // import DirectSale from "../db/models/directSale";
// // import Prize from "../db/models/prize";
// // import Redemption from "../db/models/redemption";
// // import Booking from "../db/models/booking";
// // import BookingPayment from "../db/models/bookingPayment";
// // import CustomerPackage from "../db/models/customerPackage";
// // import Package from "../db/models/package";
// // import Device from "../db/models/device";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import { getPartyCollection } from "./partyCollection.service";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // FIXED - the actual timezone bug. new Date().setHours(0,0,0,0)
// // // genuinely computes midnight in the SERVER's local timezone - on
// // // Railway that's UTC, not IST. "Today" was therefore starting at
// // // 5:30am IST instead of midnight IST, so anything done between
// // // midnight and 5:30am IST was silently attributed to "yesterday",
// // // and the dashboard's "today" window didn't line up with what a
// // // person in India genuinely means by "today." Every date boundary
// // // below is now computed explicitly in Asia/Kolkata.
// // function istTodayISO(): string {
// //   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }
// // function istDateKey(d: Date): string {
// //   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }
// // function istMidnightUTC(isoDate: string): Date {
// //   // An IST calendar date's midnight, expressed as the correct UTC
// //   // instant (IST is UTC+5:30, fixed offset, no DST).
// //   return new Date(`${isoDate}T00:00:00+05:30`);
// // }
// // function startOfToday(): Date {
// //   return istMidnightUTC(istTodayISO());
// // }
// // // Lets the dashboard show any single day, not just today. Passing no
// // // date keeps the existing live behavior (end bound is "right now," so
// // // today's numbers keep updating through the day) - a specific date
// // // uses the full IST 00:00-23:59:59 window instead, since a past day
// // // is never still "in progress."
// // function dayBounds(dateStr?: string): [Date, Date] {
// //   if (!dateStr) {
// //     return [startOfToday(), new Date()];
// //   }
// //   const start = istMidnightUTC(dateStr);
// //   const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
// //   return [start, end];
// // }
// // function startOfMonth(): Date {
// //   const iso = istTodayISO();
// //   const [y, m] = iso.split("-");
// //   return istMidnightUTC(`${y}-${m}-01`);
// // }
// // function daysAgo(n: number): Date {
// //   const iso = istTodayISO();
// //   const d = new Date(`${iso}T00:00:00+05:30`);
// //   d.setUTCDate(d.getUTCDate() - n);
// //   return istMidnightUTC(istDateKey(d));
// // }
// // function dateKey(d: Date) {
// //   return istDateKey(d);
// // }

// // class DashboardService {
// //   // Revenue across a set of locationIds (or every branch if
// //   // undefined), between two dates - the one shared building block
// //   // both dashboards' revenue numbers are built from, so "revenue"
// //   // means exactly the same thing everywhere it appears.
// //   private async getRevenue(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //   ) {
// //     const rechargeWhere: any = {
// //       tenantId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     // NEW - card reissue fees. These are WalletTransaction rows with
// //     // type: "reissue_fee" - genuine money collected (a lost-card
// //     // replacement fee), which eod.service.ts already counts toward
// //     // its totals but this dashboard never queried for at all. This
// //     // was the exact cause of the EOD-vs-Dashboard revenue mismatch
// //     // reported.
// //     // FIXED (Phase D3) - unlike rechargeWhere just above, this never
// //     // filtered isReversed - a reversed card-reissue fee (the
// //     // customer was refunded, the sale undone) still counted as real
// //     // revenue here. Confirmed by reading the condition directly
// //     // before fixing it.
// //     const reissueWhere: any = {
// //       tenantId,
// //       type: "reissue_fee",
// //       isReversed: false,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const saleWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const packageWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     // CHANGED - a payment on a CANCELLED booking (a voided party) is no
// //     // longer counted as revenue. EOD's net figures already excluded it;
// //     // the dashboard kept counting it, so the two disagreed.
// //     // NEW - a cancelled booking whose advance was KEPT (forfeited) still counts.
// //     const bookingWhere: any = {
// //       tenantId,
// //       [Op.or]: [
// //         { status: { [Op.ne]: "cancelled" } },
// //         { advanceForfeited: true },
// //       ],
// //     };
// //     if (locationIds) {
// //       rechargeWhere.locationId = { [Op.in]: locationIds };
// //       reissueWhere.locationId = { [Op.in]: locationIds };
// //       saleWhere.locationId = { [Op.in]: locationIds };
// //       packageWhere.locationId = { [Op.in]: locationIds };
// //       bookingWhere.locationId = { [Op.in]: locationIds };
// //     }

// //     const [
// //       rechargeTxs,
// //       reissueTxs,
// //       directSales,
// //       customerPackages,
// //       bookingPayments,
// //     ] = await Promise.all([
// //       WalletTransaction.findAll({ where: rechargeWhere }),
// //       WalletTransaction.findAll({ where: reissueWhere }),
// //       DirectSale.findAll({ where: saleWhere }),
// //       CustomerPackage.findAll({ where: packageWhere }),
// //       BookingPayment.findAll({
// //         where: { createdAt: { [Op.between]: [fromDate, toDate] } },
// //         include: [{ model: Booking, where: bookingWhere, attributes: [] }],
// //       }),
// //     ]);

// //     const rechargeTotal = rechargeTxs.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );
// //     const reissueTotal = reissueTxs.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );
// //     const saleTotal = directSales.reduce(
// //       (sum, s) => sum + parseFloat(s.totalAmount),
// //       0,
// //     );
// //     // FIXED (Phase D3) - the actual double-count, confirmed live
// //     // against a real database before this fix: package.service.ts's
// //     // assignPackage() creates BOTH a WalletTransaction (type:
// //     // "recharge", counted in rechargeTotal above) AND a
// //     // CustomerPackage row (amountPaid) for the SAME money, whenever a
// //     // card is attached and there's a real price/bonus/duration to
// //     // record. Summing CustomerPackage.amountPaid unconditionally
// //     // meant every such package sale was counted TWICE - a Rs.2000
// //     // package assignment made "revenue_today" read Rs.4000.
// //     // excludedByWalletTx mirrors assignPackage()'s own condition for
// //     // when it creates that WalletTransaction (cardId set AND genuine
// //     // value to record) - those rows are skipped here since
// //     // rechargeTotal already has them. A package assigned with no card
// //     // (or a genuinely zero-value one) never got a WalletTransaction
// //     // at all, so CustomerPackage.amountPaid remains its only record
// //     // and is correctly still counted.
// //     const packageTotal = customerPackages.reduce((sum, p: any) => {
// //       const alreadyCountedAsRecharge =
// //         !!p.cardId &&
// //         (Number(p.amountPaid) > 0 ||
// //           Number(p.bonusCredited) > 0 ||
// //           Number(p.durationHours) > 0);
// //       return alreadyCountedAsRecharge ? sum : sum + parseFloat(p.amountPaid);
// //     }, 0);
// //     const bookingTotal = bookingPayments.reduce(
// //       (sum, p) => sum + parseFloat(p.amount),
// //       0,
// //     );

// //     return {
// //       total:
// //         rechargeTotal + reissueTotal + saleTotal + packageTotal + bookingTotal,
// //       rechargeTxs,
// //       reissueTxs,
// //       directSales,
// //       customerPackages,
// //       bookingPayments,
// //       rechargeTotal,
// //       reissueTotal,
// //       saleTotal,
// //       packageTotal,
// //       bookingTotal,
// //     };
// //   }

// //   // Distinct customers with any wallet activity in the range - the
// //   // actual "footfall" metric, since a customer might tap in and be
// //   // recharged/deducted multiple times in one visit and should only
// //   // count once.
// //   private async getFootfall(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["cardId"],
// //     });
// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     if (cardIds.length === 0) return 0;

// //     const cards = await Card.findAll({
// //       where: { id: cardIds },
// //       attributes: ["customerId"],
// //     });
// //     return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
// //   }

// //   // CHANGED - replaces getTenderBreakdown(). The old one only looked at
// //   // card recharges (type "recharge"), so Cash / Card / UPI on the Branch
// //   // Dashboard never included party payments, direct sales or reissue
// //   // fees - while the Revenue tile above them did. That is why the tiles
// //   // added up to less than Revenue ("92,100 vs 60,000").
// //   //
// //   // This slices the SAME revenue getRevenue() already computed, two
// //   // ways at once:
// //   //   - by SOURCE  (card recharges, direct sales, reissue fees,
// //   //                 packages without a card, party payments)
// //   //   - by TENDER  (cash / card / upi)
// //   // so Cash + Card + UPI (+ other + unaccounted) always equals Revenue,
// //   // and the manager can see exactly where each rupee came from.
// //   private async getCollectionSummary(
// //     tenantId: string,
// //     rev: Awaited<ReturnType<DashboardService["getRevenue"]>>,
// //   ) {
// //     type Bucket = {
// //       cash: number;
// //       card: number;
// //       upi: number;
// //       other: number;
// //       unaccounted: number;
// //     };
// //     const newBucket = (): Bucket => ({
// //       cash: 0,
// //       card: 0,
// //       upi: 0,
// //       other: 0,
// //       unaccounted: 0,
// //     });
// //     const addMode = (b: Bucket, mode: string, amount: number) => {
// //       const key = String(mode).toLowerCase();
// //       if (key === "cash" || key === "card" || key === "upi") b[key] += amount;
// //       else b.other += amount;
// //     };

// //     // One walker for "rows that carry a paymentMode (or MIXED + split
// //     // rows)" - wallet transactions and direct sales both fit.
// //     const tally = async (
// //       rows: { id: string; paymentMode: any; amount: number }[],
// //     ) => {
// //       const b = newBucket();
// //       const mixed = rows.filter((r) => r.paymentMode === "MIXED");
// //       const splitsById = new Map<string, any[]>();
// //       if (mixed.length > 0) {
// //         const all = await Promise.all(
// //           mixed.map((r) =>
// //             paymentSplitRepository.findByTransaction(tenantId, r.id),
// //           ),
// //         );
// //         mixed.forEach((r, i) => splitsById.set(r.id, all[i]));
// //       }
// //       for (const r of rows) {
// //         if (r.paymentMode === "MIXED") {
// //           let splitSum = 0;
// //           for (const sp of splitsById.get(r.id) ?? []) {
// //             const amt = parseFloat(sp.amount);
// //             addMode(b, sp.paymentMode, amt);
// //             splitSum += amt;
// //           }
// //           const shortfall = Number((r.amount - splitSum).toFixed(2));
// //           if (Math.abs(shortfall) > 0.01) b.unaccounted += shortfall;
// //         } else if (r.paymentMode) {
// //           addMode(b, r.paymentMode, r.amount);
// //         } else {
// //           b.other += r.amount;
// //         }
// //       }
// //       return b;
// //     };

// //     // NEW - online (app / Razorpay) recharges have no cashier. They used to
// //     // sit inside "Card recharges & new cards", so staff could not tell why
// //     // a card/UPI figure was higher than what the machines showed. They are
// //     // now their own source; nothing is added or lost - the recharge source
// //     // just loses exactly what the online source gains.
// //     const isOnline = (t: { cashierId?: string | null }) =>
// //       t.cashierId === null || t.cashierId === undefined;
// //     const storeRecharge = rev.rechargeTxs.filter((t) => !isOnline(t));
// //     const onlineRecharge = rev.rechargeTxs.filter((t) => isOnline(t));
// //     const toRow = (t: (typeof rev.rechargeTxs)[number]) => ({
// //       id: t.id,
// //       paymentMode: t.paymentMode,
// //       amount: parseFloat(t.finalAmount),
// //     });
// //     const onlineTotal = onlineRecharge.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );

// //     const [rechargeB, onlineB, reissueB, saleB] = await Promise.all([
// //       tally(storeRecharge.map(toRow)),
// //       tally(onlineRecharge.map(toRow)),
// //       tally(
// //         rev.reissueTxs.map((t) => ({
// //           id: t.id,
// //           paymentMode: t.paymentMode,
// //           amount: parseFloat(t.finalAmount),
// //         })),
// //       ),
// //       tally(
// //         rev.directSales.map((s) => ({
// //           id: s.id,
// //           paymentMode: s.paymentMode,
// //           amount: parseFloat(s.totalAmount),
// //         })),
// //       ),
// //     ]);

// //     // Packages sold WITHOUT a card have no wallet transaction and no
// //     // payment mode on record, so their money can only be shown as
// //     // "other". (Card-linked packages are already inside recharge.)
// //     const packageOnly = (rev.customerPackages as any[]).filter(
// //       (p) =>
// //         !(
// //           !!p.cardId &&
// //           (Number(p.amountPaid) > 0 ||
// //             Number(p.bonusCredited) > 0 ||
// //             Number(p.durationHours) > 0)
// //         ),
// //     );
// //     const packageB = newBucket();
// //     packageB.other = packageOnly.reduce(
// //       (sum, p) => sum + parseFloat(p.amountPaid),
// //       0,
// //     );

// //     // rev.bookingPayments already excludes voided parties (see
// //     // getRevenue), so this is the NET party money.
// //     const partyB = newBucket();
// //     for (const bp of rev.bookingPayments) {
// //       addMode(partyB, bp.tender, parseFloat(bp.amount));
// //     }

// //     const r2 = (n: number) => Number(n.toFixed(2));
// //     const mk = (
// //       key: string,
// //       label: string,
// //       count: number,
// //       amount: number,
// //       b: Bucket,
// //     ) => ({
// //       key,
// //       label,
// //       count,
// //       amount: r2(amount),
// //       cash: r2(b.cash),
// //       card: r2(b.card),
// //       upi: r2(b.upi),
// //       other: r2(b.other + b.unaccounted),
// //     });
// //     const sources = [
// //       mk(
// //         "recharge",
// //         "Card recharges & new cards",
// //         storeRecharge.length,
// //         rev.rechargeTotal - onlineTotal,
// //         rechargeB,
// //       ),
// //       mk(
// //         "online",
// //         "Online (app) payments",
// //         onlineRecharge.length,
// //         onlineTotal,
// //         onlineB,
// //       ),
// //       mk(
// //         "direct_sale",
// //         "Direct sales",
// //         rev.directSales.length,
// //         rev.saleTotal,
// //         saleB,
// //       ),
// //       mk(
// //         "reissue_fee",
// //         "Card reissue fees",
// //         rev.reissueTxs.length,
// //         rev.reissueTotal,
// //         reissueB,
// //       ),
// //       mk(
// //         "package_no_card",
// //         "Packages (no card)",
// //         packageOnly.length,
// //         rev.packageTotal,
// //         packageB,
// //       ),
// //       mk(
// //         "party",
// //         "Party payments",
// //         rev.bookingPayments.length,
// //         rev.bookingTotal,
// //         partyB,
// //       ),
// //     ].filter((x) => x.count > 0 || x.amount > 0);

// //     const all = [rechargeB, onlineB, reissueB, saleB, packageB, partyB];
// //     const sum = (k: keyof Bucket) => all.reduce((s, b) => s + b[k], 0);
// //     return {
// //       sources,
// //       tender: {
// //         cash: sum("cash"),
// //         card: sum("card"),
// //         upi: sum("upi"),
// //         other: sum("other"),
// //         unaccounted: sum("unaccounted"),
// //       },
// //       party: {
// //         total: r2(rev.bookingTotal),
// //         count: rev.bookingPayments.length,
// //         cash: r2(partyB.cash),
// //         card: r2(partyB.card),
// //         upi: r2(partyB.upi),
// //       },
// //       // NEW - online (app) money on its own, already inside tender above.
// //       online: {
// //         total: r2(onlineTotal),
// //         count: onlineRecharge.length,
// //         cash: r2(onlineB.cash),
// //         card: r2(onlineB.card),
// //         upi: r2(onlineB.upi),
// //       },
// //     };
// //   }

// //   // NEW - genuine Top Games, replacing the hardcoded `top_games: []`
// //   // placeholder that was never implemented. Groups "deduct" wallet
// //   // transactions (a device play) by device over the given range,
// //   // same pattern eod.service.ts already uses for its own Game Report.
// //   private async getTopGames(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //     limit = 5,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       type: "deduct",
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["deviceId", "finalAmount"],
// //     });
// //     if (txs.length === 0) return [];

// //     const deviceIds = [
// //       ...new Set(txs.map((t) => t.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({ where: { id: deviceIds } })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d.name]));

// //     const grouped = new Map<string, { playCount: number; revenue: number }>();
// //     for (const t of txs) {
// //       const key = t.deviceId ?? "unknown";
// //       const g = grouped.get(key) ?? { playCount: 0, revenue: 0 };
// //       g.playCount += 1;
// //       g.revenue += parseFloat(t.finalAmount);
// //       grouped.set(key, g);
// //     }

// //     return [...grouped.entries()]
// //       .map(([deviceId, g]) => ({
// //         id: deviceId,
// //         name: deviceMap.get(deviceId) ?? "Unknown device",
// //         playCount: g.playCount,
// //         revenue: Number(g.revenue.toFixed(2)),
// //       }))
// //       .sort((a, b) => b.revenue - a.revenue)
// //       .slice(0, limit);
// //   }

// //   // Highest lifetime-recharge customers this month, ranked - grouped
// //   // in memory the same way this whole service already handles
// //   // per-customer aggregation elsewhere, since a GROUP BY across the
// //   // card->customer join is more fragile than pulling the range and
// //   // summing here.
// //   private async getTopSpenders(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 10,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.gte]: startOfMonth() },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["cardId", "finalAmount"],
// //     });
// //     if (txs.length === 0) return [];

// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     const cards = await Card.findAll({ where: { id: cardIds } });
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const spendByCustomer = new Map<string, number>();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card?.customerId) continue;
// //       spendByCustomer.set(
// //         card.customerId,
// //         (spendByCustomer.get(card.customerId) ?? 0) + parseFloat(t.finalAmount),
// //       );
// //     }

// //     const ranked = [...spendByCustomer.entries()]
// //       .sort((a, b) => b[1] - a[1])
// //       .slice(0, limit);
// //     const topCustomerIds = ranked.map(([id]) => id);
// //     const customers = topCustomerIds.length
// //       ? await Customer.findAll({ where: { id: topCustomerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     return ranked.map(([customerId, amount]) => ({
// //       id: customerId,
// //       name: customerMap.get(customerId)?.name ?? "Unknown",
// //       phone: customerMap.get(customerId)?.phone ?? "—",
// //       totalSpentThisMonth: Number(amount.toFixed(2)),
// //     }));
// //   }

// //   // Next few scheduled bookings, soonest first.
// //   // FIXED - this only filtered by eventDate >= today, so a booking
// //   // earlier TODAY (e.g. an 11:30am party, checked at 2:40pm) stayed
// //   // in "upcoming" for the rest of the day even though it had already
// //   // happened. Genuinely "upcoming" means the event's full date+time
// //   // hasn't passed yet, not just that its calendar date is today or
// //   // later - so this now pulls a slightly wider pool from the DB
// //   // (today's date onward, same as before) and filters it down to
// //   // only events whose eventDate+startTime instant is still in the
// //   // future, before applying the real limit.
// //   private async getUpcomingBookings(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 5,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       eventDate: { [Op.gte]: istTodayISO() },
// //       status: { [Op.ne]: "cancelled" },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const bookings = await Booking.findAll({
// //       where,
// //       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
// //       order: [
// //         ["eventDate", "ASC"],
// //         ["startTime", "ASC"],
// //       ],
// //       // Fetch a wider pool than the final limit - today's already-past
// //       // bookings get filtered out below, so the DB limit alone could
// //       // otherwise hand back a page that's mostly (or entirely) stale
// //       // by the time it's filtered.
// //       limit: limit + 10,
// //     });

// //     const now = new Date();
// //     const stillUpcoming = bookings.filter((b: any) => {
// //       if (!b.eventDate) return true;
// //       const time = b.startTime
// //         ? String(b.startTime).length <= 5
// //           ? `${b.startTime}:00`
// //           : b.startTime
// //         : "23:59:59";
// //       const eventInstant = new Date(`${b.eventDate}T${time}+05:30`);
// //       return Number.isNaN(eventInstant.getTime()) || eventInstant >= now;
// //     });

// //     const locIds = [...new Set(stillUpcoming.map((b: any) => b.locationId))];
// //     const locs = locIds.length
// //       ? await Location.findAll({ where: { id: locIds } })
// //       : [];
// //     const locMap = new Map(locs.map((l) => [l.id, l.name]));

// //     return stillUpcoming.slice(0, limit).map((b: any) => ({
// //       id: b.id,
// //       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
// //       guestPhone: b.Customer?.phone ?? b.guestPhone ?? null,
// //       category: b.category,
// //       customCategory: b.customCategory,
// //       eventDate: b.eventDate,
// //       startTime: b.startTime,
// //       durationHours: b.durationHours,
// //       guestsAdults: b.guestsAdults ?? 0,
// //       guestsChildren: b.guestsChildren ?? 0,
// //       locationName: locMap.get(b.locationId) ?? "—",
// //       status: b.status,
// //     }));
// //   }

// //   // Which packages are actually selling this month, ranked by how
// //   // many times each was sold.
// //   private async getTopPackages(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 5,
// //   ) {
// //     const where: any = { tenantId, createdAt: { [Op.gte]: startOfMonth() } };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const assignments = await CustomerPackage.findAll({
// //       where,
// //       attributes: ["packageId", "amountPaid"],
// //     });
// //     if (assignments.length === 0) return [];

// //     const packageIds = [...new Set(assignments.map((a) => a.packageId))];
// //     const packages = await Package.findAll({ where: { id: packageIds } });
// //     const packageMap = new Map(packages.map((p) => [p.id, p]));

// //     const grouped = new Map<string, { count: number; revenue: number }>();
// //     for (const a of assignments) {
// //       const g = grouped.get(a.packageId) ?? { count: 0, revenue: 0 };
// //       g.count += 1;
// //       g.revenue += parseFloat(a.amountPaid);
// //       grouped.set(a.packageId, g);
// //     }

// //     return [...grouped.entries()]
// //       .map(([packageId, g]) => ({
// //         id: packageId,
// //         name: packageMap.get(packageId)?.name ?? "Unknown",
// //         type: packageMap.get(packageId)?.type ?? "other",
// //         salesCount: g.count,
// //         revenue: Number(g.revenue.toFixed(2)),
// //       }))
// //       .sort((a, b) => b.salesCount - a.salesCount)
// //       .slice(0, limit);
// //   }

// //   async getSuperAdminDashboard(
// //     creator: CreatorContext,
// //     selectedDate?: string,
// //     selectedLocationId?: string,
// //   ) {
// //     const locations = await Location.findAll({
// //       where: { tenantId: creator.tenantId, status: "active" },
// //     });

// //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// //     const monthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       undefined,
// //       startOfMonth(),
// //       new Date(),
// //     );
// //     const footfall = await this.getFootfall(
// //       creator.tenantId,
// //       undefined,
// //       dayStart,
// //       dayEnd,
// //     );

// //     const [activeCards, allActiveCardsForLiability] = await Promise.all([
// //       Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
// //       Card.findAll({
// //         where: { tenantId: creator.tenantId, status: "active" },
// //         attributes: ["mainBalance", "bonusBalance"],
// //       }),
// //     ]);
// //     const walletLiability = allActiveCardsForLiability.reduce(
// //       (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// //       0,
// //     );

// //     // 30-day revenue trend - one query per day would be 30 round
// //     // trips, so pull the whole window once and group in memory
// //     // instead. Now includes reissue fees too, same fix as getRevenue.
// //     const rangeStart = daysAgo(29);
// //     const rangeTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const rangeReissueTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "reissue_fee",
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const rangeSales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["totalAmount", "createdAt"],
// //     });
// //     const rangePackagesRaw = await CustomerPackage.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: [
// //         "amountPaid",
// //         "createdAt",
// //         "cardId",
// //         "bonusCredited",
// //         "durationHours",
// //       ],
// //     });
// //     // FIXED (Phase D3) - same double-count as getRevenue() above: a
// //     // card-linked package assignment with real value already has its
// //     // own WalletTransaction counted in rangeTxs, so including its
// //     // CustomerPackage.amountPaid here too would count it twice in
// //     // both the 30-day trend chart and the revenue-source breakdown
// //     // below.
// //     const rangePackages = rangePackagesRaw.filter((p: any) => {
// //       const alreadyCountedAsRecharge =
// //         !!p.cardId &&
// //         (Number(p.amountPaid) > 0 ||
// //           Number(p.bonusCredited) > 0 ||
// //           Number(p.durationHours) > 0);
// //       return !alreadyCountedAsRecharge;
// //     });
// //     const rangeBookingPayments = await BookingPayment.findAll({
// //       where: { createdAt: { [Op.gte]: rangeStart } },
// //       include: [
// //         {
// //           model: Booking,
// //           where: {
// //             tenantId: creator.tenantId,
// //             [Op.or]: [
// //               { status: { [Op.ne]: "cancelled" } },
// //               { advanceForfeited: true },
// //             ],
// //           },
// //           attributes: [],
// //         },
// //       ],
// //       attributes: ["amount", "createdAt"],
// //     });
// //     const byDate = new Map<string, number>();
// //     for (let i = 0; i < 30; i++) {
// //       byDate.set(dateKey(daysAgo(29 - i)), 0);
// //     }
// //     for (const t of rangeTxs) {
// //       const key = dateKey(new Date(t.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     for (const t of rangeReissueTxs) {
// //       const key = dateKey(new Date(t.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     for (const s of rangeSales) {
// //       const key = dateKey(new Date(s.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
// //     }
// //     for (const p of rangePackages) {
// //       const key = dateKey(new Date(p.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(p.amountPaid));
// //     }
// //     for (const bp of rangeBookingPayments) {
// //       const key = dateKey(new Date(bp.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(bp.amount));
// //     }
// //     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
// //       date,
// //       revenue: Number(revenue.toFixed(2)),
// //     }));

// //     // Tenant-wide revenue source split, now genuinely 5 sources
// //     // (reissue fees added) instead of 4.
// //     const revenueBreakdown = {
// //       recharge: Number(
// //         rangeTxs
// //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       reissueFee: Number(
// //         rangeReissueTxs
// //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       directSale: Number(
// //         rangeSales
// //           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       package: Number(
// //         rangePackages
// //           .reduce((sum, p) => sum + parseFloat(p.amountPaid), 0)
// //           .toFixed(2),
// //       ),
// //       booking: Number(
// //         rangeBookingPayments
// //           .reduce((sum, bp) => sum + parseFloat(bp.amount), 0)
// //           .toFixed(2),
// //       ),
// //     };

// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);

// //     const branchRows = await Promise.all(
// //       locations.map(async (loc) => {
// //         const [
// //           todayRev,
// //           monthRev,
// //           lastMonthRev,
// //           foot,
// //           monthTxs,
// //           vipCount,
// //           newCustomers,
// //           totalCustomers,
// //           branchCards,
// //           branchLowStock,
// //         ] = await Promise.all([
// //           this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
// //           this.getRevenue(
// //             creator.tenantId,
// //             [loc.id],
// //             startOfMonth(),
// //             new Date(),
// //           ),
// //           this.getRevenue(
// //             creator.tenantId,
// //             [loc.id],
// //             lastMonthStart,
// //             lastMonthEnd,
// //           ),
// //           this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
// //           WalletTransaction.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               type: "recharge",
// //               isReversed: false,
// //               createdAt: { [Op.gte]: startOfMonth() },
// //             },
// //           }),
// //           Customer.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               isVip: true,
// //             },
// //           }),
// //           Customer.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               createdAt: { [Op.gte]: startOfMonth() },
// //             },
// //           }),
// //           Customer.count({
// //             where: { tenantId: creator.tenantId, locationId: loc.id },
// //           }),
// //           Card.findAll({
// //             where: {
// //               tenantId: creator.tenantId,
// //               issuedLocationId: loc.id,
// //               status: "active",
// //             },
// //             attributes: ["mainBalance", "bonusBalance"],
// //           }),
// //           Prize.findAll({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               stock: { [Op.lte]: col("min_stock") } as any,
// //             },
// //           }),
// //         ]);

// //         const growthPct =
// //           lastMonthRev.total > 0
// //             ? Number(
// //                 (
// //                   ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
// //                   100
// //                 ).toFixed(1),
// //               )
// //             : null;

// //         const branchLiability = branchCards.reduce(
// //           (sum, c) =>
// //             sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// //           0,
// //         );

// //         return {
// //           id: loc.id,
// //           name: loc.name,
// //           revenue: Number(todayRev.total.toFixed(2)),
// //           monthRevenue: Number(monthRev.total.toFixed(2)),
// //           footfall: foot,
// //           avgTransaction:
// //             monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
// //           vipCustomers: vipCount,
// //           newCustomersThisMonth: newCustomers,
// //           totalCustomers,
// //           returningCustomers: Math.max(0, totalCustomers - newCustomers),
// //           activeCards: branchCards.length,
// //           walletLiability: Number(branchLiability.toFixed(2)),
// //           lowStockItems: branchLowStock.map((p) => ({
// //             id: p.id,
// //             name: p.name,
// //             stock: p.stock,
// //           })),
// //           growthPct,
// //           uptime: 0,
// //         };
// //       }),
// //     );

// //     let bestBranch = null;
// //     let worstBranch = null;
// //     if (branchRows.length > 1) {
// //       const sorted = [...branchRows].sort(
// //         (a, b) => b.monthRevenue - a.monthRevenue,
// //       );
// //       bestBranch = sorted[0];
// //       worstBranch = sorted[sorted.length - 1];
// //     }

// //     const alerts: { level: "danger" | "warning"; message: string }[] = [];
// //     const branchesWithLowStock = branchRows.filter(
// //       (b) => b.lowStockItems.length > 0,
// //     );
// //     if (branchesWithLowStock.length > 0) {
// //       const totalLowStockItems = branchesWithLowStock.reduce(
// //         (sum, b) => sum + b.lowStockItems.length,
// //         0,
// //       );
// //       alerts.push({
// //         level: "warning",
// //         message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
// //       });
// //     }
// //     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
// //     if (zeroRevenueBranches.length > 0) {
// //       alerts.push({
// //         level: "warning",
// //         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
// //       });
// //     }
// //     const decliningBranches = branchRows.filter(
// //       (b) => b.growthPct !== null && b.growthPct <= -15,
// //     );
// //     if (decliningBranches.length > 0) {
// //       alerts.push({
// //         level: "danger",
// //         message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
// //       });
// //     }

// //     const recentTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         ...(selectedDate
// //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// //           : {}),
// //       },
// //       order: [["createdAt", "DESC"]],
// //       limit: 25,
// //     });
// //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// //     const recentCards = recentCardIds.length
// //       ? await Card.findAll({ where: { id: recentCardIds } })
// //       : [];
// //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// //     const recentCustomerIds = [
// //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const recentCustomers = recentCustomerIds.length
// //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// //       : [];
// //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
// //     const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

// //     const recentActivity = recentTxs.map((t) => {
// //       const card = recentCardMap.get(t.cardId);
// //       const customer = card?.customerId
// //         ? recentCustomerMap.get(card.customerId)
// //         : null;
// //       return {
// //         id: t.id,
// //         createdAt: t.createdAt,
// //         amount: Number(t.finalAmount),
// //         customerName: customer?.name ?? "Unknown",
// //         branchName: recentLocationMap.get(t.locationId) ?? "—",
// //         paymentMode: t.paymentMode,
// //       };
// //     });

// //     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
// //     const [topSpenders, upcomingBookings, topPackages, topGames] =
// //       await Promise.all([
// //         this.getTopSpenders(creator.tenantId, widgetScope),
// //         this.getUpcomingBookings(creator.tenantId, widgetScope),
// //         this.getTopPackages(creator.tenantId, widgetScope),
// //         // NEW - genuinely real top games now, scoped the same way as
// //         // the other branch-filterable widgets above, for the
// //         // selected day's window.
// //         this.getTopGames(creator.tenantId, widgetScope, dayStart, dayEnd),
// //       ]);

// //     const deviceScopeWhere: any = { tenantId: creator.tenantId };
// //     if (selectedLocationId) deviceScopeWhere.locationId = selectedLocationId;
// //     else deviceScopeWhere.locationId = { [Op.in]: locations.map((l) => l.id) };
// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({ where: deviceScopeWhere }),
// //       Device.count({ where: { ...deviceScopeWhere, status: "active" } }),
// //     ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_month: monthRevenue.total.toFixed(2),
// //         branches: locations.length,
// //         footfall,
// //         cards: activeCards,
// //         wallet_liability: walletLiability.toFixed(2),
// //         total_customers: branchRows.reduce(
// //           (sum, b) => sum + b.totalCustomers,
// //           0,
// //         ),
// //         new_customers_this_month: branchRows.reduce(
// //           (sum, b) => sum + b.newCustomersThisMonth,
// //           0,
// //         ),
// //       },
// //       devices: { online: deviceActive, total: deviceTotal },
// //       revenue_series: revenueSeries,
// //       revenue_breakdown: revenueBreakdown,
// //       branch_rows: branchRows,
// //       best_branch: bestBranch,
// //       worst_branch: worstBranch,
// //       recent_activity: recentActivity,
// //       // FIXED - genuinely real data now, not a hardcoded placeholder.
// //       top_games: topGames,
// //       top_games_is_sample_data: false,
// //       alerts,
// //     };
// //   }

// //   async getStoreManagerDashboard(
// //     creator: CreatorContext,
// //     selectedDate?: string,
// //   ) {
// //     const locationIds = creator.locationIds;
// //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// //     const todayRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       dayStart,
// //       dayEnd,
// //     );
// //     const footfall = await this.getFootfall(
// //       creator.tenantId,
// //       locationIds,
// //       dayStart,
// //       dayEnd,
// //     );
// //     const collection = await this.getCollectionSummary(
// //       creator.tenantId,
// //       todayRevenue,
// //     );
// //     const tender = collection.tender;

// //     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
// //       Customer.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //         },
// //       }),
// //       Customer.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //           createdAt: { [Op.gte]: startOfMonth() },
// //         },
// //       }),
// //     ]);

// //     const redemptions = await Redemption.count({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //     });

// //     const dayTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const daySales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //       attributes: ["totalAmount", "createdAt"],
// //     });
// //     const byHour = new Map<string, number>();
// //     for (let h = 0; h < 24; h++) {
// //       byHour.set(String(h).padStart(2, "0") + ":00", 0);
// //     }
// //     for (const t of dayTxs) {
// //       // FIXED - hour-of-day now genuinely read in IST, not server
// //       // local time - same root cause as the day-boundary bug above.
// //       const hour =
// //         new Date(t.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     // NEW - party payments and reissue fees were missing from the hourly
// //     // chart, so its bars did not add up to Revenue.
// //     for (const bp of todayRevenue.bookingPayments) {
// //       const hour =
// //         new Date(bp.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(bp.amount));
// //     }
// //     for (const rt of todayRevenue.reissueTxs) {
// //       const hour =
// //         new Date(rt.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(rt.finalAmount));
// //     }
// //     for (const s of daySales) {
// //       const hour =
// //         new Date(s.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
// //     }
// //     const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
// //       hour,
// //       revenue: Number(revenue.toFixed(2)),
// //     }));

// //     const lowStockPrizes = await Prize.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         stock: { [Op.lte]: col("min_stock") } as any,
// //       },
// //     });

// //     const recentTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         type: "recharge",
// //         isReversed: false,
// //         ...(selectedDate
// //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// //           : {}),
// //       },
// //       order: [["createdAt", "DESC"]],
// //       limit: 25,
// //     });
// //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// //     const recentCards = recentCardIds.length
// //       ? await Card.findAll({ where: { id: recentCardIds } })
// //       : [];
// //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// //     const recentCustomerIds = [
// //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const recentCustomers = recentCustomerIds.length
// //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// //       : [];
// //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

// //     const recentActivity = recentTxs.map((t) => {
// //       const card = recentCardMap.get(t.cardId);
// //       const customer = card?.customerId
// //         ? recentCustomerMap.get(card.customerId)
// //         : null;
// //       return {
// //         id: t.id,
// //         createdAt: t.createdAt,
// //         amount: Number(t.finalAmount),
// //         customerName: customer?.name ?? "Unknown",
// //         paymentMode: t.paymentMode,
// //       };
// //     });

// //     const [topSpenders, upcomingBookings, topPackages, topGames] =
// //       await Promise.all([
// //         this.getTopSpenders(creator.tenantId, locationIds),
// //         this.getUpcomingBookings(creator.tenantId, locationIds),
// //         this.getTopPackages(creator.tenantId, locationIds),
// //         // NEW - genuinely real top games for this branch's selected
// //         // day window, replacing the hardcoded empty array.
// //         this.getTopGames(creator.tenantId, locationIds, dayStart, dayEnd),
// //       ]);

// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //         },
// //       }),
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //           status: "active",
// //         },
// //       }),
// //     ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_today: todayRevenue.total.toFixed(2),
// //         footfall,
// //         active_devices: deviceActive,
// //         device_total: deviceTotal,
// //         redemptions,
// //         total_customers: totalCustomers,
// //         new_customers_this_month: newCustomersThisMonth,
// //         returning_customers: Math.max(
// //           0,
// //           totalCustomers - newCustomersThisMonth,
// //         ),
// //         tender: {
// //           cash: tender.cash.toFixed(2),
// //           card: tender.card.toFixed(2),
// //           upi: tender.upi.toFixed(2),
// //           unaccounted: (tender.unaccounted ?? 0).toFixed(2),
// //           // NEW - money with no payment mode on record (packages sold
// //           // without a card). Zero on most days.
// //           other: (tender.other ?? 0).toFixed(2),
// //         },
// //         // NEW - where today's collection came from, each source with its
// //         // own cash / card / UPI split. Adds up to revenue_today.
// //         collection_sources: collection.sources,
// //         // NEW - party money on its own (already inside the tiles above).
// //         party: collection.party,
// //         online: collection.online, // NEW
// //       },
// //       hourly,
// //       // FIXED - genuinely real data now.
// //       top_games: topGames,
// //       top_games_is_sample_data: false,
// //       low_stock: lowStockPrizes.map((p) => ({
// //         id: p.id,
// //         name: p.name,
// //         stock: p.stock,
// //       })),
// //       recent_activity: recentActivity,
// //     };
// //   }

// //   async getAiInsights(creator: CreatorContext) {
// //     const insights: {
// //       title: string;
// //       detail: string;
// //       impact: "high" | "medium" | "low";
// //     }[] = [];

// //     const isSuper = creator.role === "tenant_super_admin";
// //     const locationIds = isSuper ? undefined : creator.locationIds;

// //     const monthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       startOfMonth(),
// //       new Date(),
// //     );
// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);
// //     const lastMonthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       lastMonthStart,
// //       lastMonthEnd,
// //     );

// //     if (lastMonthRevenue.total > 0) {
// //       const change =
// //         ((monthRevenue.total - lastMonthRevenue.total) /
// //           lastMonthRevenue.total) *
// //         100;
// //       if (Math.abs(change) >= 5) {
// //         insights.push({
// //           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
// //           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
// //           impact:
// //             change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
// //         });
// //       }
// //     }

// //     const prizeWhere: any = {
// //       tenantId: creator.tenantId,
// //       stock: { [Op.lte]: col("min_stock") } as any,
// //     };
// //     if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
// //     const lowStockCount = await Prize.count({ where: prizeWhere });
// //     if (lowStockCount > 0) {
// //       insights.push({
// //         title: "Prizes need restocking",
// //         detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
// //         impact: lowStockCount >= 5 ? "high" : "medium",
// //       });
// //     }

// //     if (insights.length === 0) {
// //       insights.push({
// //         title: "Nothing unusual to report",
// //         detail:
// //           "Revenue and stock levels look steady - no immediate action needed.",
// //         impact: "low",
// //       });
// //     }

// //     return { source: "heuristics", insights };
// //   }

// //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       locationId,
// //       // FIXED - this only ever matched "recharge", so a card reissue
// //       // fee (type: "reissue_fee") - real cash/card/upi genuinely
// //       // collected at this till - never showed up in the shift tiles
// //       // at all. Recharge/new-card-registration/package-sale all
// //       // already use type:"recharge" (confirmed in card.service.ts and
// //       // package.service.ts), so they were never the gap - reissue fee
// //       // was the one money-collecting type missing from this list.
// //       type: { [Op.in]: ["recharge", "reissue_fee"] },
// //       isReversed: false,
// //       createdAt: { [Op.gte]: startOfToday() },
// //     };
// //     const todayTxs = await WalletTransaction.findAll({ where });

// //     const byTender: Record<string, number> = {
// //       cash: 0,
// //       card: 0,
// //       upi: 0,
// //       unaccounted: 0,
// //     };
// //     const mixedTodayTxs = todayTxs.filter((t) => t.paymentMode === "MIXED");
// //     const todaySplitsByTxId = new Map<string, any[]>();
// //     if (mixedTodayTxs.length > 0) {
// //       const allSplits = await Promise.all(
// //         mixedTodayTxs.map((t) =>
// //           paymentSplitRepository.findByTransaction(creator.tenantId, t.id),
// //         ),
// //       );
// //       mixedTodayTxs.forEach((t, i) =>
// //         todaySplitsByTxId.set(t.id, allSplits[i]),
// //       );
// //     }
// //     // NEW - money that arrived through the app (no cashier). It stays
// //     // inside the totals below (it IS today's branch collection), but is
// //     // also counted on its own so the till can see how much of the Card /
// //     // UPI figure was never swiped or scanned at the counter.
// //     const online = { total: 0, count: 0, cash: 0, card: 0, upi: 0 };
// //     for (const t of todayTxs) {
// //       const amount = parseFloat(t.finalAmount);
// //       if (t.cashierId === null && t.type === "recharge") {
// //         online.total += amount;
// //         online.count += 1;
// //         const k = String(t.paymentMode ?? "").toLowerCase();
// //         if (k === "cash" || k === "card" || k === "upi") online[k] += amount;
// //       }
// //       if (t.paymentMode === "MIXED") {
// //         const splits = todaySplitsByTxId.get(t.id) ?? [];
// //         let splitSum = 0;
// //         for (const s of splits) {
// //           const key = s.paymentMode.toLowerCase();
// //           const splitAmount = parseFloat(s.amount);
// //           byTender[key] = (byTender[key] ?? 0) + splitAmount;
// //           splitSum += splitAmount;
// //         }
// //         const shortfall = Number((amount - splitSum).toFixed(2));
// //         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
// //       } else if (t.paymentMode) {
// //         const key = t.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + amount;
// //       }
// //     }
// //     // NEW - the shift used to be card recharges + reissue fees ONLY, so
// //     // a party payment or a direct sale taken at this till never showed up
// //     // in the Shift total, the Cash / Card / UPI tiles, the bill count or
// //     // "Today's activity". Both are now added, each as its own line.
// //     const todaySales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         createdAt: { [Op.gte]: startOfToday() },
// //       },
// //     });
// //     const mixedSales = todaySales.filter((s) => s.paymentMode === "MIXED");
// //     const saleSplitsById = new Map<string, any[]>();
// //     if (mixedSales.length > 0) {
// //       const allSplits = await Promise.all(
// //         mixedSales.map((s) =>
// //           paymentSplitRepository.findByTransaction(creator.tenantId, s.id),
// //         ),
// //       );
// //       mixedSales.forEach((s, i) => saleSplitsById.set(s.id, allSplits[i]));
// //     }
// //     let saleTotal = 0;
// //     for (const s of todaySales) {
// //       const amount = parseFloat(s.totalAmount);
// //       saleTotal += amount;
// //       if (s.paymentMode === "MIXED") {
// //         let splitSum = 0;
// //         for (const sp of saleSplitsById.get(s.id) ?? []) {
// //           const key = sp.paymentMode.toLowerCase();
// //           const splitAmount = parseFloat(sp.amount);
// //           byTender[key] = (byTender[key] ?? 0) + splitAmount;
// //           splitSum += splitAmount;
// //         }
// //         const shortfall = Number((amount - splitSum).toFixed(2));
// //         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
// //       } else if (s.paymentMode) {
// //         const key = s.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + amount;
// //       } else {
// //         byTender.unaccounted += amount;
// //       }
// //     }

// //     const party = await getPartyCollection({
// //       tenantId: creator.tenantId,
// //       locationIds: [locationId],
// //       from: startOfToday(),
// //       to: new Date(),
// //     });
// //     byTender.cash += party.byTender.cash;
// //     byTender.card += party.byTender.card;
// //     byTender.upi += party.byTender.upi;

// //     const total =
// //       byTender.cash + byTender.card + byTender.upi + byTender.unaccounted;

// //     // NEW - "what actually happened" breakdown for the StatusBar
// //     // Shift tile's dropdown, same spirit as the Card Categories stock
// //     // badge's per-category dropdown. Grouped by what the cashier did
// //     // (not raw tx type) so it reads like an activity log: how many
// //     // recharges/new cards, how many package sales, how many reissue
// //     // fees, and their rupee totals - independently tallyable against
// //     // the till, without a separate query (todayTxs is already in hand).
// //     const breakdownBuckets: Record<
// //       string,
// //       { label: string; count: number; amount: number }
// //     > = {
// //       recharge: { label: "Recharges & new cards", count: 0, amount: 0 },
// //       package: { label: "Package sales", count: 0, amount: 0 },
// //       reissue_fee: { label: "Card reissue fees", count: 0, amount: 0 },
// //       // NEW - app payments, split out of "Recharges & new cards".
// //       online: { label: "Online (app) payments", count: 0, amount: 0 },
// //       // NEW - the two lines that were missing from the shift.
// //       direct_sale: { label: "Direct sales", count: 0, amount: 0 },
// //       party: { label: "Party payments", count: 0, amount: 0 },
// //     };
// //     for (const t of todayTxs) {
// //       const amount = parseFloat(t.finalAmount);
// //       const bucketKey =
// //         t.type === "reissue_fee"
// //           ? "reissue_fee"
// //           : t.cashierId === null
// //             ? "online"
// //             : (t as any).packageId
// //               ? "package"
// //               : "recharge";
// //       breakdownBuckets[bucketKey].count += 1;
// //       breakdownBuckets[bucketKey].amount += amount;
// //     }
// //     breakdownBuckets.direct_sale.count = todaySales.length;
// //     breakdownBuckets.direct_sale.amount = saleTotal;
// //     breakdownBuckets.party.count = party.count;
// //     breakdownBuckets.party.amount = party.total;
// //     const breakdown: {
// //       key: string;
// //       label: string;
// //       count: number;
// //       amount: number;
// //       isRevenue: boolean;
// //     }[] = Object.entries(breakdownBuckets)
// //       .filter(([, v]) => v.count > 0)
// //       .map(([key, v]) => ({
// //         key,
// //         label: v.label,
// //         count: v.count,
// //         amount: Number(v.amount.toFixed(2)),
// //         isRevenue: true,
// //       }));

// //     // NEW - migrated legacy customers must never be counted as a sale
// //     // (type:"migration_credit", finalAmount:"0.00", no paymentMode -
// //     // by design, card.service.ts never lets this touch revenue), but
// //     // the cashier still asked to SEE it happened this shift. Queried
// //     // separately from `where` above (which only matches
// //     // recharge/reissue_fee) so it can never leak into cash/card/upi
// //     // or `total`. isRevenue:false tells the frontend to render this
// //     // bucket distinctly (e.g. grey, "not a sale") instead of as money
// //     // collected at the till.
// //     const migrationTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         type: "migration_credit",
// //         createdAt: { [Op.gte]: startOfToday() },
// //       },
// //       attributes: ["id", "amountMain", "amountBonus"],
// //     });
// //     if (migrationTxs.length > 0) {
// //       const migratedBalance = migrationTxs.reduce(
// //         (sum, t: any) =>
// //           sum +
// //           parseFloat(t.amountMain || "0") +
// //           parseFloat(t.amountBonus || "0"),
// //         0,
// //       );
// //       breakdown.push({
// //         key: "migration",
// //         label: "Customers migrated (not a sale)",
// //         count: migrationTxs.length,
// //         amount: Number(migratedBalance.toFixed(2)),
// //         isRevenue: false,
// //       });
// //     }

// //     const customersWithDob = await Customer.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         dob: { [Op.ne]: null },
// //       },
// //       attributes: ["id", "name", "dob"],
// //     });

// //     const today = new Date();
// //     const in7Days = new Date();
// //     in7Days.setDate(in7Days.getDate() + 7);

// //     const upcomingBirthdays = customersWithDob
// //       .map((c) => {
// //         const dob = new Date(c.dob as any);
// //         let thisYearBday = new Date(
// //           today.getFullYear(),
// //           dob.getMonth(),
// //           dob.getDate(),
// //         );
// //         if (thisYearBday < today) {
// //           thisYearBday = new Date(
// //             today.getFullYear() + 1,
// //             dob.getMonth(),
// //             dob.getDate(),
// //           );
// //         }
// //         return { customer: c, thisYearBday };
// //       })
// //       .filter(({ thisYearBday }) => thisYearBday <= in7Days)
// //       .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
// //       .map(({ customer, thisYearBday }) => ({
// //         id: customer.id,
// //         customerId: customer.id,
// //         name: customer.name,
// //         date: thisYearBday.toLocaleDateString("en-IN", {
// //           day: "2-digit",
// //           month: "short",
// //         }),
// //       }));

// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({ where: { tenantId: creator.tenantId, locationId } }),
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId,
// //           status: "active",
// //         },
// //       }),
// //     ]);

// //     // NEW - same "next few scheduled bookings" widget the admin/store
// //     // manager dashboards already show, scoped to just this one branch
// //     // (the till only cares about parties booked at its own location).
// //     // Reuses the existing getUpcomingBookings() helper, no new query
// //     // logic needed.
// //     const upcomingBookings = await this.getUpcomingBookings(creator.tenantId, [
// //       locationId,
// //     ]);

// //     return {
// //       shift: {
// //         total: Number(total.toFixed(2)),
// //         cash: Number(byTender.cash.toFixed(2)),
// //         card: Number(byTender.card.toFixed(2)),
// //         upi: Number(byTender.upi.toFixed(2)),
// //         unaccounted: Number((byTender.unaccounted ?? 0).toFixed(2)),
// //         // CHANGED - bills now include direct sales and party payments.
// //         count: todayTxs.length + todaySales.length + party.count,
// //         breakdown, // NEW - StatusBar's Shift dropdown reads this
// //         // NEW - party money on its own (already inside total / cash /
// //         // card / upi above), so the till can show it as a separate line.
// //         party: {
// //           total: party.total,
// //           count: party.count,
// //           cash: party.byTender.cash,
// //           card: party.byTender.card,
// //           upi: party.byTender.upi,
// //         },
// //         // NEW - app / online money (already inside total / card / upi).
// //         online: {
// //           total: Number(online.total.toFixed(2)),
// //           count: online.count,
// //           cash: Number(online.cash.toFixed(2)),
// //           card: Number(online.card.toFixed(2)),
// //           upi: Number(online.upi.toFixed(2)),
// //         },
// //       },
// //       devices: { online: deviceActive, total: deviceTotal },
// //       flagged: [],
// //       upcomingBirthdays,
// //       upcomingBookings,
// //     };
// //   }
// // }

// // export default new DashboardService();

// // import { Op, col } from "sequelize";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import Card from "../db/models/card";
// // import Customer from "../db/models/customer";
// // import Location from "../db/models/location";
// // import DirectSale from "../db/models/directSale";
// // import Prize from "../db/models/prize";
// // import Redemption from "../db/models/redemption";
// // import Booking from "../db/models/booking";
// // import BookingPayment from "../db/models/bookingPayment";
// // import CustomerPackage from "../db/models/customerPackage";
// // import Package from "../db/models/package";
// // import Device from "../db/models/device";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import { getPartyCollection } from "./partyCollection.service";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // FIXED - the actual timezone bug. new Date().setHours(0,0,0,0)
// // // genuinely computes midnight in the SERVER's local timezone - on
// // // Railway that's UTC, not IST. "Today" was therefore starting at
// // // 5:30am IST instead of midnight IST, so anything done between
// // // midnight and 5:30am IST was silently attributed to "yesterday",
// // // and the dashboard's "today" window didn't line up with what a
// // // person in India genuinely means by "today." Every date boundary
// // // below is now computed explicitly in Asia/Kolkata.
// // function istTodayISO(): string {
// //   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }
// // function istDateKey(d: Date): string {
// //   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }
// // function istMidnightUTC(isoDate: string): Date {
// //   // An IST calendar date's midnight, expressed as the correct UTC
// //   // instant (IST is UTC+5:30, fixed offset, no DST).
// //   return new Date(`${isoDate}T00:00:00+05:30`);
// // }
// // function startOfToday(): Date {
// //   return istMidnightUTC(istTodayISO());
// // }
// // // Lets the dashboard show any single day, not just today. Passing no
// // // date keeps the existing live behavior (end bound is "right now," so
// // // today's numbers keep updating through the day) - a specific date
// // // uses the full IST 00:00-23:59:59 window instead, since a past day
// // // is never still "in progress."
// // function dayBounds(dateStr?: string): [Date, Date] {
// //   if (!dateStr) {
// //     return [startOfToday(), new Date()];
// //   }
// //   const start = istMidnightUTC(dateStr);
// //   const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
// //   return [start, end];
// // }
// // function startOfMonth(): Date {
// //   const iso = istTodayISO();
// //   const [y, m] = iso.split("-");
// //   return istMidnightUTC(`${y}-${m}-01`);
// // }
// // function daysAgo(n: number): Date {
// //   const iso = istTodayISO();
// //   const d = new Date(`${iso}T00:00:00+05:30`);
// //   d.setUTCDate(d.getUTCDate() - n);
// //   return istMidnightUTC(istDateKey(d));
// // }
// // function dateKey(d: Date) {
// //   return istDateKey(d);
// // }

// // class DashboardService {
// //   // Revenue across a set of locationIds (or every branch if
// //   // undefined), between two dates - the one shared building block
// //   // both dashboards' revenue numbers are built from, so "revenue"
// //   // means exactly the same thing everywhere it appears.
// //   private async getRevenue(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //   ) {
// //     const rechargeWhere: any = {
// //       tenantId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     // NEW - card reissue fees. These are WalletTransaction rows with
// //     // type: "reissue_fee" - genuine money collected (a lost-card
// //     // replacement fee), which eod.service.ts already counts toward
// //     // its totals but this dashboard never queried for at all. This
// //     // was the exact cause of the EOD-vs-Dashboard revenue mismatch
// //     // reported.
// //     // FIXED (Phase D3) - unlike rechargeWhere just above, this never
// //     // filtered isReversed - a reversed card-reissue fee (the
// //     // customer was refunded, the sale undone) still counted as real
// //     // revenue here. Confirmed by reading the condition directly
// //     // before fixing it.
// //     const reissueWhere: any = {
// //       tenantId,
// //       type: "reissue_fee",
// //       isReversed: false,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const saleWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const packageWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     // CHANGED - a payment on a CANCELLED booking (a voided party) is no
// //     // longer counted as revenue. EOD's net figures already excluded it;
// //     // the dashboard kept counting it, so the two disagreed.
// //     const bookingWhere: any = { tenantId, status: { [Op.ne]: "cancelled" } };
// //     if (locationIds) {
// //       rechargeWhere.locationId = { [Op.in]: locationIds };
// //       reissueWhere.locationId = { [Op.in]: locationIds };
// //       saleWhere.locationId = { [Op.in]: locationIds };
// //       packageWhere.locationId = { [Op.in]: locationIds };
// //       bookingWhere.locationId = { [Op.in]: locationIds };
// //     }

// //     const [
// //       rechargeTxs,
// //       reissueTxs,
// //       directSales,
// //       customerPackages,
// //       bookingPayments,
// //     ] = await Promise.all([
// //       WalletTransaction.findAll({ where: rechargeWhere }),
// //       WalletTransaction.findAll({ where: reissueWhere }),
// //       DirectSale.findAll({ where: saleWhere }),
// //       CustomerPackage.findAll({ where: packageWhere }),
// //       BookingPayment.findAll({
// //         where: { createdAt: { [Op.between]: [fromDate, toDate] } },
// //         include: [{ model: Booking, where: bookingWhere, attributes: [] }],
// //       }),
// //     ]);

// //     const rechargeTotal = rechargeTxs.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );
// //     const reissueTotal = reissueTxs.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );
// //     const saleTotal = directSales.reduce(
// //       (sum, s) => sum + parseFloat(s.totalAmount),
// //       0,
// //     );
// //     // FIXED (Phase D3) - the actual double-count, confirmed live
// //     // against a real database before this fix: package.service.ts's
// //     // assignPackage() creates BOTH a WalletTransaction (type:
// //     // "recharge", counted in rechargeTotal above) AND a
// //     // CustomerPackage row (amountPaid) for the SAME money, whenever a
// //     // card is attached and there's a real price/bonus/duration to
// //     // record. Summing CustomerPackage.amountPaid unconditionally
// //     // meant every such package sale was counted TWICE - a Rs.2000
// //     // package assignment made "revenue_today" read Rs.4000.
// //     // excludedByWalletTx mirrors assignPackage()'s own condition for
// //     // when it creates that WalletTransaction (cardId set AND genuine
// //     // value to record) - those rows are skipped here since
// //     // rechargeTotal already has them. A package assigned with no card
// //     // (or a genuinely zero-value one) never got a WalletTransaction
// //     // at all, so CustomerPackage.amountPaid remains its only record
// //     // and is correctly still counted.
// //     const packageTotal = customerPackages.reduce((sum, p: any) => {
// //       const alreadyCountedAsRecharge =
// //         !!p.cardId &&
// //         (Number(p.amountPaid) > 0 ||
// //           Number(p.bonusCredited) > 0 ||
// //           Number(p.durationHours) > 0);
// //       return alreadyCountedAsRecharge ? sum : sum + parseFloat(p.amountPaid);
// //     }, 0);
// //     const bookingTotal = bookingPayments.reduce(
// //       (sum, p) => sum + parseFloat(p.amount),
// //       0,
// //     );

// //     return {
// //       total:
// //         rechargeTotal + reissueTotal + saleTotal + packageTotal + bookingTotal,
// //       rechargeTxs,
// //       reissueTxs,
// //       directSales,
// //       customerPackages,
// //       bookingPayments,
// //       rechargeTotal,
// //       reissueTotal,
// //       saleTotal,
// //       packageTotal,
// //       bookingTotal,
// //     };
// //   }

// //   // Distinct customers with any wallet activity in the range - the
// //   // actual "footfall" metric, since a customer might tap in and be
// //   // recharged/deducted multiple times in one visit and should only
// //   // count once.
// //   private async getFootfall(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["cardId"],
// //     });
// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     if (cardIds.length === 0) return 0;

// //     const cards = await Card.findAll({
// //       where: { id: cardIds },
// //       attributes: ["customerId"],
// //     });
// //     return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
// //   }

// //   // CHANGED - replaces getTenderBreakdown(). The old one only looked at
// //   // card recharges (type "recharge"), so Cash / Card / UPI on the Branch
// //   // Dashboard never included party payments, direct sales or reissue
// //   // fees - while the Revenue tile above them did. That is why the tiles
// //   // added up to less than Revenue ("92,100 vs 60,000").
// //   //
// //   // This slices the SAME revenue getRevenue() already computed, two
// //   // ways at once:
// //   //   - by SOURCE  (card recharges, direct sales, reissue fees,
// //   //                 packages without a card, party payments)
// //   //   - by TENDER  (cash / card / upi)
// //   // so Cash + Card + UPI (+ other + unaccounted) always equals Revenue,
// //   // and the manager can see exactly where each rupee came from.
// //   private async getCollectionSummary(
// //     tenantId: string,
// //     rev: Awaited<ReturnType<DashboardService["getRevenue"]>>,
// //   ) {
// //     type Bucket = {
// //       cash: number;
// //       card: number;
// //       upi: number;
// //       other: number;
// //       unaccounted: number;
// //     };
// //     const newBucket = (): Bucket => ({
// //       cash: 0,
// //       card: 0,
// //       upi: 0,
// //       other: 0,
// //       unaccounted: 0,
// //     });
// //     const addMode = (b: Bucket, mode: string, amount: number) => {
// //       const key = String(mode).toLowerCase();
// //       if (key === "cash" || key === "card" || key === "upi") b[key] += amount;
// //       else b.other += amount;
// //     };

// //     // One walker for "rows that carry a paymentMode (or MIXED + split
// //     // rows)" - wallet transactions and direct sales both fit.
// //     const tally = async (
// //       rows: { id: string; paymentMode: any; amount: number }[],
// //     ) => {
// //       const b = newBucket();
// //       const mixed = rows.filter((r) => r.paymentMode === "MIXED");
// //       const splitsById = new Map<string, any[]>();
// //       if (mixed.length > 0) {
// //         const all = await Promise.all(
// //           mixed.map((r) =>
// //             paymentSplitRepository.findByTransaction(tenantId, r.id),
// //           ),
// //         );
// //         mixed.forEach((r, i) => splitsById.set(r.id, all[i]));
// //       }
// //       for (const r of rows) {
// //         if (r.paymentMode === "MIXED") {
// //           let splitSum = 0;
// //           for (const sp of splitsById.get(r.id) ?? []) {
// //             const amt = parseFloat(sp.amount);
// //             addMode(b, sp.paymentMode, amt);
// //             splitSum += amt;
// //           }
// //           const shortfall = Number((r.amount - splitSum).toFixed(2));
// //           if (Math.abs(shortfall) > 0.01) b.unaccounted += shortfall;
// //         } else if (r.paymentMode) {
// //           addMode(b, r.paymentMode, r.amount);
// //         } else {
// //           b.other += r.amount;
// //         }
// //       }
// //       return b;
// //     };

// //     // NEW - online (app / Razorpay) recharges have no cashier. They used to
// //     // sit inside "Card recharges & new cards", so staff could not tell why
// //     // a card/UPI figure was higher than what the machines showed. They are
// //     // now their own source; nothing is added or lost - the recharge source
// //     // just loses exactly what the online source gains.
// //     const isOnline = (t: { cashierId?: string | null }) =>
// //       t.cashierId === null || t.cashierId === undefined;
// //     const storeRecharge = rev.rechargeTxs.filter((t) => !isOnline(t));
// //     const onlineRecharge = rev.rechargeTxs.filter((t) => isOnline(t));
// //     const toRow = (t: (typeof rev.rechargeTxs)[number]) => ({
// //       id: t.id,
// //       paymentMode: t.paymentMode,
// //       amount: parseFloat(t.finalAmount),
// //     });
// //     const onlineTotal = onlineRecharge.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );

// //     const [rechargeB, onlineB, reissueB, saleB] = await Promise.all([
// //       tally(storeRecharge.map(toRow)),
// //       tally(onlineRecharge.map(toRow)),
// //       tally(
// //         rev.reissueTxs.map((t) => ({
// //           id: t.id,
// //           paymentMode: t.paymentMode,
// //           amount: parseFloat(t.finalAmount),
// //         })),
// //       ),
// //       tally(
// //         rev.directSales.map((s) => ({
// //           id: s.id,
// //           paymentMode: s.paymentMode,
// //           amount: parseFloat(s.totalAmount),
// //         })),
// //       ),
// //     ]);

// //     // Packages sold WITHOUT a card have no wallet transaction and no
// //     // payment mode on record, so their money can only be shown as
// //     // "other". (Card-linked packages are already inside recharge.)
// //     const packageOnly = (rev.customerPackages as any[]).filter(
// //       (p) =>
// //         !(
// //           !!p.cardId &&
// //           (Number(p.amountPaid) > 0 ||
// //             Number(p.bonusCredited) > 0 ||
// //             Number(p.durationHours) > 0)
// //         ),
// //     );
// //     const packageB = newBucket();
// //     packageB.other = packageOnly.reduce(
// //       (sum, p) => sum + parseFloat(p.amountPaid),
// //       0,
// //     );

// //     // rev.bookingPayments already excludes voided parties (see
// //     // getRevenue), so this is the NET party money.
// //     const partyB = newBucket();
// //     for (const bp of rev.bookingPayments) {
// //       addMode(partyB, bp.tender, parseFloat(bp.amount));
// //     }

// //     const r2 = (n: number) => Number(n.toFixed(2));
// //     const mk = (
// //       key: string,
// //       label: string,
// //       count: number,
// //       amount: number,
// //       b: Bucket,
// //     ) => ({
// //       key,
// //       label,
// //       count,
// //       amount: r2(amount),
// //       cash: r2(b.cash),
// //       card: r2(b.card),
// //       upi: r2(b.upi),
// //       other: r2(b.other + b.unaccounted),
// //     });
// //     const sources = [
// //       mk(
// //         "recharge",
// //         "Card recharges & new cards",
// //         storeRecharge.length,
// //         rev.rechargeTotal - onlineTotal,
// //         rechargeB,
// //       ),
// //       mk(
// //         "online",
// //         "Online (app) payments",
// //         onlineRecharge.length,
// //         onlineTotal,
// //         onlineB,
// //       ),
// //       mk(
// //         "direct_sale",
// //         "Direct sales",
// //         rev.directSales.length,
// //         rev.saleTotal,
// //         saleB,
// //       ),
// //       mk(
// //         "reissue_fee",
// //         "Card reissue fees",
// //         rev.reissueTxs.length,
// //         rev.reissueTotal,
// //         reissueB,
// //       ),
// //       mk(
// //         "package_no_card",
// //         "Packages (no card)",
// //         packageOnly.length,
// //         rev.packageTotal,
// //         packageB,
// //       ),
// //       mk(
// //         "party",
// //         "Party payments",
// //         rev.bookingPayments.length,
// //         rev.bookingTotal,
// //         partyB,
// //       ),
// //     ].filter((x) => x.count > 0 || x.amount > 0);

// //     const all = [rechargeB, onlineB, reissueB, saleB, packageB, partyB];
// //     const sum = (k: keyof Bucket) => all.reduce((s, b) => s + b[k], 0);
// //     return {
// //       sources,
// //       tender: {
// //         cash: sum("cash"),
// //         card: sum("card"),
// //         upi: sum("upi"),
// //         other: sum("other"),
// //         unaccounted: sum("unaccounted"),
// //       },
// //       party: {
// //         total: r2(rev.bookingTotal),
// //         count: rev.bookingPayments.length,
// //         cash: r2(partyB.cash),
// //         card: r2(partyB.card),
// //         upi: r2(partyB.upi),
// //       },
// //       // NEW - online (app) money on its own, already inside tender above.
// //       online: {
// //         total: r2(onlineTotal),
// //         count: onlineRecharge.length,
// //         cash: r2(onlineB.cash),
// //         card: r2(onlineB.card),
// //         upi: r2(onlineB.upi),
// //       },
// //     };
// //   }

// //   // NEW - genuine Top Games, replacing the hardcoded `top_games: []`
// //   // placeholder that was never implemented. Groups "deduct" wallet
// //   // transactions (a device play) by device over the given range,
// //   // same pattern eod.service.ts already uses for its own Game Report.
// //   private async getTopGames(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //     limit = 5,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       type: "deduct",
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["deviceId", "finalAmount"],
// //     });
// //     if (txs.length === 0) return [];

// //     const deviceIds = [
// //       ...new Set(txs.map((t) => t.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({ where: { id: deviceIds } })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d.name]));

// //     const grouped = new Map<string, { playCount: number; revenue: number }>();
// //     for (const t of txs) {
// //       const key = t.deviceId ?? "unknown";
// //       const g = grouped.get(key) ?? { playCount: 0, revenue: 0 };
// //       g.playCount += 1;
// //       g.revenue += parseFloat(t.finalAmount);
// //       grouped.set(key, g);
// //     }

// //     return [...grouped.entries()]
// //       .map(([deviceId, g]) => ({
// //         id: deviceId,
// //         name: deviceMap.get(deviceId) ?? "Unknown device",
// //         playCount: g.playCount,
// //         revenue: Number(g.revenue.toFixed(2)),
// //       }))
// //       .sort((a, b) => b.revenue - a.revenue)
// //       .slice(0, limit);
// //   }

// //   // Highest lifetime-recharge customers this month, ranked - grouped
// //   // in memory the same way this whole service already handles
// //   // per-customer aggregation elsewhere, since a GROUP BY across the
// //   // card->customer join is more fragile than pulling the range and
// //   // summing here.
// //   private async getTopSpenders(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 10,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.gte]: startOfMonth() },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["cardId", "finalAmount"],
// //     });
// //     if (txs.length === 0) return [];

// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     const cards = await Card.findAll({ where: { id: cardIds } });
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const spendByCustomer = new Map<string, number>();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card?.customerId) continue;
// //       spendByCustomer.set(
// //         card.customerId,
// //         (spendByCustomer.get(card.customerId) ?? 0) + parseFloat(t.finalAmount),
// //       );
// //     }

// //     const ranked = [...spendByCustomer.entries()]
// //       .sort((a, b) => b[1] - a[1])
// //       .slice(0, limit);
// //     const topCustomerIds = ranked.map(([id]) => id);
// //     const customers = topCustomerIds.length
// //       ? await Customer.findAll({ where: { id: topCustomerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     return ranked.map(([customerId, amount]) => ({
// //       id: customerId,
// //       name: customerMap.get(customerId)?.name ?? "Unknown",
// //       phone: customerMap.get(customerId)?.phone ?? "—",
// //       totalSpentThisMonth: Number(amount.toFixed(2)),
// //     }));
// //   }

// //   // Next few scheduled bookings, soonest first.
// //   // FIXED - this only filtered by eventDate >= today, so a booking
// //   // earlier TODAY (e.g. an 11:30am party, checked at 2:40pm) stayed
// //   // in "upcoming" for the rest of the day even though it had already
// //   // happened. Genuinely "upcoming" means the event's full date+time
// //   // hasn't passed yet, not just that its calendar date is today or
// //   // later - so this now pulls a slightly wider pool from the DB
// //   // (today's date onward, same as before) and filters it down to
// //   // only events whose eventDate+startTime instant is still in the
// //   // future, before applying the real limit.
// //   private async getUpcomingBookings(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 5,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       eventDate: { [Op.gte]: istTodayISO() },
// //       status: { [Op.ne]: "cancelled" },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const bookings = await Booking.findAll({
// //       where,
// //       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
// //       order: [
// //         ["eventDate", "ASC"],
// //         ["startTime", "ASC"],
// //       ],
// //       // Fetch a wider pool than the final limit - today's already-past
// //       // bookings get filtered out below, so the DB limit alone could
// //       // otherwise hand back a page that's mostly (or entirely) stale
// //       // by the time it's filtered.
// //       limit: limit + 10,
// //     });

// //     const now = new Date();
// //     const stillUpcoming = bookings.filter((b: any) => {
// //       if (!b.eventDate) return true;
// //       const time = b.startTime
// //         ? String(b.startTime).length <= 5
// //           ? `${b.startTime}:00`
// //           : b.startTime
// //         : "23:59:59";
// //       const eventInstant = new Date(`${b.eventDate}T${time}+05:30`);
// //       return Number.isNaN(eventInstant.getTime()) || eventInstant >= now;
// //     });

// //     const locIds = [...new Set(stillUpcoming.map((b: any) => b.locationId))];
// //     const locs = locIds.length
// //       ? await Location.findAll({ where: { id: locIds } })
// //       : [];
// //     const locMap = new Map(locs.map((l) => [l.id, l.name]));

// //     return stillUpcoming.slice(0, limit).map((b: any) => ({
// //       id: b.id,
// //       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
// //       guestPhone: b.Customer?.phone ?? b.guestPhone ?? null,
// //       category: b.category,
// //       customCategory: b.customCategory,
// //       eventDate: b.eventDate,
// //       startTime: b.startTime,
// //       durationHours: b.durationHours,
// //       guestsAdults: b.guestsAdults ?? 0,
// //       guestsChildren: b.guestsChildren ?? 0,
// //       locationName: locMap.get(b.locationId) ?? "—",
// //       status: b.status,
// //     }));
// //   }

// //   // Which packages are actually selling this month, ranked by how
// //   // many times each was sold.
// //   private async getTopPackages(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 5,
// //   ) {
// //     const where: any = { tenantId, createdAt: { [Op.gte]: startOfMonth() } };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const assignments = await CustomerPackage.findAll({
// //       where,
// //       attributes: ["packageId", "amountPaid"],
// //     });
// //     if (assignments.length === 0) return [];

// //     const packageIds = [...new Set(assignments.map((a) => a.packageId))];
// //     const packages = await Package.findAll({ where: { id: packageIds } });
// //     const packageMap = new Map(packages.map((p) => [p.id, p]));

// //     const grouped = new Map<string, { count: number; revenue: number }>();
// //     for (const a of assignments) {
// //       const g = grouped.get(a.packageId) ?? { count: 0, revenue: 0 };
// //       g.count += 1;
// //       g.revenue += parseFloat(a.amountPaid);
// //       grouped.set(a.packageId, g);
// //     }

// //     return [...grouped.entries()]
// //       .map(([packageId, g]) => ({
// //         id: packageId,
// //         name: packageMap.get(packageId)?.name ?? "Unknown",
// //         type: packageMap.get(packageId)?.type ?? "other",
// //         salesCount: g.count,
// //         revenue: Number(g.revenue.toFixed(2)),
// //       }))
// //       .sort((a, b) => b.salesCount - a.salesCount)
// //       .slice(0, limit);
// //   }

// //   async getSuperAdminDashboard(
// //     creator: CreatorContext,
// //     selectedDate?: string,
// //     selectedLocationId?: string,
// //   ) {
// //     const locations = await Location.findAll({
// //       where: { tenantId: creator.tenantId, status: "active" },
// //     });

// //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// //     const monthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       undefined,
// //       startOfMonth(),
// //       new Date(),
// //     );
// //     const footfall = await this.getFootfall(
// //       creator.tenantId,
// //       undefined,
// //       dayStart,
// //       dayEnd,
// //     );

// //     const [activeCards, allActiveCardsForLiability] = await Promise.all([
// //       Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
// //       Card.findAll({
// //         where: { tenantId: creator.tenantId, status: "active" },
// //         attributes: ["mainBalance", "bonusBalance"],
// //       }),
// //     ]);
// //     const walletLiability = allActiveCardsForLiability.reduce(
// //       (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// //       0,
// //     );

// //     // 30-day revenue trend - one query per day would be 30 round
// //     // trips, so pull the whole window once and group in memory
// //     // instead. Now includes reissue fees too, same fix as getRevenue.
// //     const rangeStart = daysAgo(29);
// //     const rangeTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const rangeReissueTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "reissue_fee",
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const rangeSales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["totalAmount", "createdAt"],
// //     });
// //     const rangePackagesRaw = await CustomerPackage.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: [
// //         "amountPaid",
// //         "createdAt",
// //         "cardId",
// //         "bonusCredited",
// //         "durationHours",
// //       ],
// //     });
// //     // FIXED (Phase D3) - same double-count as getRevenue() above: a
// //     // card-linked package assignment with real value already has its
// //     // own WalletTransaction counted in rangeTxs, so including its
// //     // CustomerPackage.amountPaid here too would count it twice in
// //     // both the 30-day trend chart and the revenue-source breakdown
// //     // below.
// //     const rangePackages = rangePackagesRaw.filter((p: any) => {
// //       const alreadyCountedAsRecharge =
// //         !!p.cardId &&
// //         (Number(p.amountPaid) > 0 ||
// //           Number(p.bonusCredited) > 0 ||
// //           Number(p.durationHours) > 0);
// //       return !alreadyCountedAsRecharge;
// //     });
// //     const rangeBookingPayments = await BookingPayment.findAll({
// //       where: { createdAt: { [Op.gte]: rangeStart } },
// //       include: [
// //         {
// //           model: Booking,
// //           where: {
// //             tenantId: creator.tenantId,
// //             status: { [Op.ne]: "cancelled" },
// //           },
// //           attributes: [],
// //         },
// //       ],
// //       attributes: ["amount", "createdAt"],
// //     });
// //     const byDate = new Map<string, number>();
// //     for (let i = 0; i < 30; i++) {
// //       byDate.set(dateKey(daysAgo(29 - i)), 0);
// //     }
// //     for (const t of rangeTxs) {
// //       const key = dateKey(new Date(t.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     for (const t of rangeReissueTxs) {
// //       const key = dateKey(new Date(t.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     for (const s of rangeSales) {
// //       const key = dateKey(new Date(s.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
// //     }
// //     for (const p of rangePackages) {
// //       const key = dateKey(new Date(p.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(p.amountPaid));
// //     }
// //     for (const bp of rangeBookingPayments) {
// //       const key = dateKey(new Date(bp.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(bp.amount));
// //     }
// //     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
// //       date,
// //       revenue: Number(revenue.toFixed(2)),
// //     }));

// //     // Tenant-wide revenue source split, now genuinely 5 sources
// //     // (reissue fees added) instead of 4.
// //     const revenueBreakdown = {
// //       recharge: Number(
// //         rangeTxs
// //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       reissueFee: Number(
// //         rangeReissueTxs
// //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       directSale: Number(
// //         rangeSales
// //           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       package: Number(
// //         rangePackages
// //           .reduce((sum, p) => sum + parseFloat(p.amountPaid), 0)
// //           .toFixed(2),
// //       ),
// //       booking: Number(
// //         rangeBookingPayments
// //           .reduce((sum, bp) => sum + parseFloat(bp.amount), 0)
// //           .toFixed(2),
// //       ),
// //     };

// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);

// //     const branchRows = await Promise.all(
// //       locations.map(async (loc) => {
// //         const [
// //           todayRev,
// //           monthRev,
// //           lastMonthRev,
// //           foot,
// //           monthTxs,
// //           vipCount,
// //           newCustomers,
// //           totalCustomers,
// //           branchCards,
// //           branchLowStock,
// //         ] = await Promise.all([
// //           this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
// //           this.getRevenue(
// //             creator.tenantId,
// //             [loc.id],
// //             startOfMonth(),
// //             new Date(),
// //           ),
// //           this.getRevenue(
// //             creator.tenantId,
// //             [loc.id],
// //             lastMonthStart,
// //             lastMonthEnd,
// //           ),
// //           this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
// //           WalletTransaction.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               type: "recharge",
// //               isReversed: false,
// //               createdAt: { [Op.gte]: startOfMonth() },
// //             },
// //           }),
// //           Customer.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               isVip: true,
// //             },
// //           }),
// //           Customer.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               createdAt: { [Op.gte]: startOfMonth() },
// //             },
// //           }),
// //           Customer.count({
// //             where: { tenantId: creator.tenantId, locationId: loc.id },
// //           }),
// //           Card.findAll({
// //             where: {
// //               tenantId: creator.tenantId,
// //               issuedLocationId: loc.id,
// //               status: "active",
// //             },
// //             attributes: ["mainBalance", "bonusBalance"],
// //           }),
// //           Prize.findAll({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               stock: { [Op.lte]: col("min_stock") } as any,
// //             },
// //           }),
// //         ]);

// //         const growthPct =
// //           lastMonthRev.total > 0
// //             ? Number(
// //                 (
// //                   ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
// //                   100
// //                 ).toFixed(1),
// //               )
// //             : null;

// //         const branchLiability = branchCards.reduce(
// //           (sum, c) =>
// //             sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// //           0,
// //         );

// //         return {
// //           id: loc.id,
// //           name: loc.name,
// //           revenue: Number(todayRev.total.toFixed(2)),
// //           monthRevenue: Number(monthRev.total.toFixed(2)),
// //           footfall: foot,
// //           avgTransaction:
// //             monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
// //           vipCustomers: vipCount,
// //           newCustomersThisMonth: newCustomers,
// //           totalCustomers,
// //           returningCustomers: Math.max(0, totalCustomers - newCustomers),
// //           activeCards: branchCards.length,
// //           walletLiability: Number(branchLiability.toFixed(2)),
// //           lowStockItems: branchLowStock.map((p) => ({
// //             id: p.id,
// //             name: p.name,
// //             stock: p.stock,
// //           })),
// //           growthPct,
// //           uptime: 0,
// //         };
// //       }),
// //     );

// //     let bestBranch = null;
// //     let worstBranch = null;
// //     if (branchRows.length > 1) {
// //       const sorted = [...branchRows].sort(
// //         (a, b) => b.monthRevenue - a.monthRevenue,
// //       );
// //       bestBranch = sorted[0];
// //       worstBranch = sorted[sorted.length - 1];
// //     }

// //     const alerts: { level: "danger" | "warning"; message: string }[] = [];
// //     const branchesWithLowStock = branchRows.filter(
// //       (b) => b.lowStockItems.length > 0,
// //     );
// //     if (branchesWithLowStock.length > 0) {
// //       const totalLowStockItems = branchesWithLowStock.reduce(
// //         (sum, b) => sum + b.lowStockItems.length,
// //         0,
// //       );
// //       alerts.push({
// //         level: "warning",
// //         message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
// //       });
// //     }
// //     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
// //     if (zeroRevenueBranches.length > 0) {
// //       alerts.push({
// //         level: "warning",
// //         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
// //       });
// //     }
// //     const decliningBranches = branchRows.filter(
// //       (b) => b.growthPct !== null && b.growthPct <= -15,
// //     );
// //     if (decliningBranches.length > 0) {
// //       alerts.push({
// //         level: "danger",
// //         message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
// //       });
// //     }

// //     const recentTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         ...(selectedDate
// //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// //           : {}),
// //       },
// //       order: [["createdAt", "DESC"]],
// //       limit: 25,
// //     });
// //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// //     const recentCards = recentCardIds.length
// //       ? await Card.findAll({ where: { id: recentCardIds } })
// //       : [];
// //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// //     const recentCustomerIds = [
// //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const recentCustomers = recentCustomerIds.length
// //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// //       : [];
// //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
// //     const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

// //     const recentActivity = recentTxs.map((t) => {
// //       const card = recentCardMap.get(t.cardId);
// //       const customer = card?.customerId
// //         ? recentCustomerMap.get(card.customerId)
// //         : null;
// //       return {
// //         id: t.id,
// //         createdAt: t.createdAt,
// //         amount: Number(t.finalAmount),
// //         customerName: customer?.name ?? "Unknown",
// //         branchName: recentLocationMap.get(t.locationId) ?? "—",
// //         paymentMode: t.paymentMode,
// //       };
// //     });

// //     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
// //     const [topSpenders, upcomingBookings, topPackages, topGames] =
// //       await Promise.all([
// //         this.getTopSpenders(creator.tenantId, widgetScope),
// //         this.getUpcomingBookings(creator.tenantId, widgetScope),
// //         this.getTopPackages(creator.tenantId, widgetScope),
// //         // NEW - genuinely real top games now, scoped the same way as
// //         // the other branch-filterable widgets above, for the
// //         // selected day's window.
// //         this.getTopGames(creator.tenantId, widgetScope, dayStart, dayEnd),
// //       ]);

// //     const deviceScopeWhere: any = { tenantId: creator.tenantId };
// //     if (selectedLocationId) deviceScopeWhere.locationId = selectedLocationId;
// //     else deviceScopeWhere.locationId = { [Op.in]: locations.map((l) => l.id) };
// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({ where: deviceScopeWhere }),
// //       Device.count({ where: { ...deviceScopeWhere, status: "active" } }),
// //     ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_month: monthRevenue.total.toFixed(2),
// //         branches: locations.length,
// //         footfall,
// //         cards: activeCards,
// //         wallet_liability: walletLiability.toFixed(2),
// //         total_customers: branchRows.reduce(
// //           (sum, b) => sum + b.totalCustomers,
// //           0,
// //         ),
// //         new_customers_this_month: branchRows.reduce(
// //           (sum, b) => sum + b.newCustomersThisMonth,
// //           0,
// //         ),
// //       },
// //       devices: { online: deviceActive, total: deviceTotal },
// //       revenue_series: revenueSeries,
// //       revenue_breakdown: revenueBreakdown,
// //       branch_rows: branchRows,
// //       best_branch: bestBranch,
// //       worst_branch: worstBranch,
// //       recent_activity: recentActivity,
// //       // FIXED - genuinely real data now, not a hardcoded placeholder.
// //       top_games: topGames,
// //       top_games_is_sample_data: false,
// //       alerts,
// //     };
// //   }

// //   async getStoreManagerDashboard(
// //     creator: CreatorContext,
// //     selectedDate?: string,
// //   ) {
// //     const locationIds = creator.locationIds;
// //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// //     const todayRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       dayStart,
// //       dayEnd,
// //     );
// //     const footfall = await this.getFootfall(
// //       creator.tenantId,
// //       locationIds,
// //       dayStart,
// //       dayEnd,
// //     );
// //     const collection = await this.getCollectionSummary(
// //       creator.tenantId,
// //       todayRevenue,
// //     );
// //     const tender = collection.tender;

// //     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
// //       Customer.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //         },
// //       }),
// //       Customer.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //           createdAt: { [Op.gte]: startOfMonth() },
// //         },
// //       }),
// //     ]);

// //     const redemptions = await Redemption.count({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //     });

// //     const dayTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const daySales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //       attributes: ["totalAmount", "createdAt"],
// //     });
// //     const byHour = new Map<string, number>();
// //     for (let h = 0; h < 24; h++) {
// //       byHour.set(String(h).padStart(2, "0") + ":00", 0);
// //     }
// //     for (const t of dayTxs) {
// //       // FIXED - hour-of-day now genuinely read in IST, not server
// //       // local time - same root cause as the day-boundary bug above.
// //       const hour =
// //         new Date(t.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     // NEW - party payments and reissue fees were missing from the hourly
// //     // chart, so its bars did not add up to Revenue.
// //     for (const bp of todayRevenue.bookingPayments) {
// //       const hour =
// //         new Date(bp.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(bp.amount));
// //     }
// //     for (const rt of todayRevenue.reissueTxs) {
// //       const hour =
// //         new Date(rt.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(rt.finalAmount));
// //     }
// //     for (const s of daySales) {
// //       const hour =
// //         new Date(s.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
// //     }
// //     const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
// //       hour,
// //       revenue: Number(revenue.toFixed(2)),
// //     }));

// //     const lowStockPrizes = await Prize.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         stock: { [Op.lte]: col("min_stock") } as any,
// //       },
// //     });

// //     const recentTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         type: "recharge",
// //         isReversed: false,
// //         ...(selectedDate
// //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// //           : {}),
// //       },
// //       order: [["createdAt", "DESC"]],
// //       limit: 25,
// //     });
// //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// //     const recentCards = recentCardIds.length
// //       ? await Card.findAll({ where: { id: recentCardIds } })
// //       : [];
// //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// //     const recentCustomerIds = [
// //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const recentCustomers = recentCustomerIds.length
// //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// //       : [];
// //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

// //     const recentActivity = recentTxs.map((t) => {
// //       const card = recentCardMap.get(t.cardId);
// //       const customer = card?.customerId
// //         ? recentCustomerMap.get(card.customerId)
// //         : null;
// //       return {
// //         id: t.id,
// //         createdAt: t.createdAt,
// //         amount: Number(t.finalAmount),
// //         customerName: customer?.name ?? "Unknown",
// //         paymentMode: t.paymentMode,
// //       };
// //     });

// //     const [topSpenders, upcomingBookings, topPackages, topGames] =
// //       await Promise.all([
// //         this.getTopSpenders(creator.tenantId, locationIds),
// //         this.getUpcomingBookings(creator.tenantId, locationIds),
// //         this.getTopPackages(creator.tenantId, locationIds),
// //         // NEW - genuinely real top games for this branch's selected
// //         // day window, replacing the hardcoded empty array.
// //         this.getTopGames(creator.tenantId, locationIds, dayStart, dayEnd),
// //       ]);

// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //         },
// //       }),
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //           status: "active",
// //         },
// //       }),
// //     ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_today: todayRevenue.total.toFixed(2),
// //         footfall,
// //         active_devices: deviceActive,
// //         device_total: deviceTotal,
// //         redemptions,
// //         total_customers: totalCustomers,
// //         new_customers_this_month: newCustomersThisMonth,
// //         returning_customers: Math.max(
// //           0,
// //           totalCustomers - newCustomersThisMonth,
// //         ),
// //         tender: {
// //           cash: tender.cash.toFixed(2),
// //           card: tender.card.toFixed(2),
// //           upi: tender.upi.toFixed(2),
// //           unaccounted: (tender.unaccounted ?? 0).toFixed(2),
// //           // NEW - money with no payment mode on record (packages sold
// //           // without a card). Zero on most days.
// //           other: (tender.other ?? 0).toFixed(2),
// //         },
// //         // NEW - where today's collection came from, each source with its
// //         // own cash / card / UPI split. Adds up to revenue_today.
// //         collection_sources: collection.sources,
// //         // NEW - party money on its own (already inside the tiles above).
// //         party: collection.party,
// //         online: collection.online, // NEW
// //       },
// //       hourly,
// //       // FIXED - genuinely real data now.
// //       top_games: topGames,
// //       top_games_is_sample_data: false,
// //       low_stock: lowStockPrizes.map((p) => ({
// //         id: p.id,
// //         name: p.name,
// //         stock: p.stock,
// //       })),
// //       recent_activity: recentActivity,
// //     };
// //   }

// //   async getAiInsights(creator: CreatorContext) {
// //     const insights: {
// //       title: string;
// //       detail: string;
// //       impact: "high" | "medium" | "low";
// //     }[] = [];

// //     const isSuper = creator.role === "tenant_super_admin";
// //     const locationIds = isSuper ? undefined : creator.locationIds;

// //     const monthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       startOfMonth(),
// //       new Date(),
// //     );
// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);
// //     const lastMonthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       lastMonthStart,
// //       lastMonthEnd,
// //     );

// //     if (lastMonthRevenue.total > 0) {
// //       const change =
// //         ((monthRevenue.total - lastMonthRevenue.total) /
// //           lastMonthRevenue.total) *
// //         100;
// //       if (Math.abs(change) >= 5) {
// //         insights.push({
// //           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
// //           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
// //           impact:
// //             change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
// //         });
// //       }
// //     }

// //     const prizeWhere: any = {
// //       tenantId: creator.tenantId,
// //       stock: { [Op.lte]: col("min_stock") } as any,
// //     };
// //     if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
// //     const lowStockCount = await Prize.count({ where: prizeWhere });
// //     if (lowStockCount > 0) {
// //       insights.push({
// //         title: "Prizes need restocking",
// //         detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
// //         impact: lowStockCount >= 5 ? "high" : "medium",
// //       });
// //     }

// //     if (insights.length === 0) {
// //       insights.push({
// //         title: "Nothing unusual to report",
// //         detail:
// //           "Revenue and stock levels look steady - no immediate action needed.",
// //         impact: "low",
// //       });
// //     }

// //     return { source: "heuristics", insights };
// //   }

// //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       locationId,
// //       // FIXED - this only ever matched "recharge", so a card reissue
// //       // fee (type: "reissue_fee") - real cash/card/upi genuinely
// //       // collected at this till - never showed up in the shift tiles
// //       // at all. Recharge/new-card-registration/package-sale all
// //       // already use type:"recharge" (confirmed in card.service.ts and
// //       // package.service.ts), so they were never the gap - reissue fee
// //       // was the one money-collecting type missing from this list.
// //       type: { [Op.in]: ["recharge", "reissue_fee"] },
// //       isReversed: false,
// //       createdAt: { [Op.gte]: startOfToday() },
// //     };
// //     const todayTxs = await WalletTransaction.findAll({ where });

// //     const byTender: Record<string, number> = {
// //       cash: 0,
// //       card: 0,
// //       upi: 0,
// //       unaccounted: 0,
// //     };
// //     const mixedTodayTxs = todayTxs.filter((t) => t.paymentMode === "MIXED");
// //     const todaySplitsByTxId = new Map<string, any[]>();
// //     if (mixedTodayTxs.length > 0) {
// //       const allSplits = await Promise.all(
// //         mixedTodayTxs.map((t) =>
// //           paymentSplitRepository.findByTransaction(creator.tenantId, t.id),
// //         ),
// //       );
// //       mixedTodayTxs.forEach((t, i) =>
// //         todaySplitsByTxId.set(t.id, allSplits[i]),
// //       );
// //     }
// //     // NEW - money that arrived through the app (no cashier). It stays
// //     // inside the totals below (it IS today's branch collection), but is
// //     // also counted on its own so the till can see how much of the Card /
// //     // UPI figure was never swiped or scanned at the counter.
// //     const online = { total: 0, count: 0, cash: 0, card: 0, upi: 0 };
// //     for (const t of todayTxs) {
// //       const amount = parseFloat(t.finalAmount);
// //       if (t.cashierId === null && t.type === "recharge") {
// //         online.total += amount;
// //         online.count += 1;
// //         const k = String(t.paymentMode ?? "").toLowerCase();
// //         if (k === "cash" || k === "card" || k === "upi") online[k] += amount;
// //       }
// //       if (t.paymentMode === "MIXED") {
// //         const splits = todaySplitsByTxId.get(t.id) ?? [];
// //         let splitSum = 0;
// //         for (const s of splits) {
// //           const key = s.paymentMode.toLowerCase();
// //           const splitAmount = parseFloat(s.amount);
// //           byTender[key] = (byTender[key] ?? 0) + splitAmount;
// //           splitSum += splitAmount;
// //         }
// //         const shortfall = Number((amount - splitSum).toFixed(2));
// //         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
// //       } else if (t.paymentMode) {
// //         const key = t.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + amount;
// //       }
// //     }
// //     // NEW - the shift used to be card recharges + reissue fees ONLY, so
// //     // a party payment or a direct sale taken at this till never showed up
// //     // in the Shift total, the Cash / Card / UPI tiles, the bill count or
// //     // "Today's activity". Both are now added, each as its own line.
// //     const todaySales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         createdAt: { [Op.gte]: startOfToday() },
// //       },
// //     });
// //     const mixedSales = todaySales.filter((s) => s.paymentMode === "MIXED");
// //     const saleSplitsById = new Map<string, any[]>();
// //     if (mixedSales.length > 0) {
// //       const allSplits = await Promise.all(
// //         mixedSales.map((s) =>
// //           paymentSplitRepository.findByTransaction(creator.tenantId, s.id),
// //         ),
// //       );
// //       mixedSales.forEach((s, i) => saleSplitsById.set(s.id, allSplits[i]));
// //     }
// //     let saleTotal = 0;
// //     for (const s of todaySales) {
// //       const amount = parseFloat(s.totalAmount);
// //       saleTotal += amount;
// //       if (s.paymentMode === "MIXED") {
// //         let splitSum = 0;
// //         for (const sp of saleSplitsById.get(s.id) ?? []) {
// //           const key = sp.paymentMode.toLowerCase();
// //           const splitAmount = parseFloat(sp.amount);
// //           byTender[key] = (byTender[key] ?? 0) + splitAmount;
// //           splitSum += splitAmount;
// //         }
// //         const shortfall = Number((amount - splitSum).toFixed(2));
// //         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
// //       } else if (s.paymentMode) {
// //         const key = s.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + amount;
// //       } else {
// //         byTender.unaccounted += amount;
// //       }
// //     }

// //     const party = await getPartyCollection({
// //       tenantId: creator.tenantId,
// //       locationIds: [locationId],
// //       from: startOfToday(),
// //       to: new Date(),
// //     });
// //     byTender.cash += party.byTender.cash;
// //     byTender.card += party.byTender.card;
// //     byTender.upi += party.byTender.upi;

// //     const total =
// //       byTender.cash + byTender.card + byTender.upi + byTender.unaccounted;

// //     // NEW - "what actually happened" breakdown for the StatusBar
// //     // Shift tile's dropdown, same spirit as the Card Categories stock
// //     // badge's per-category dropdown. Grouped by what the cashier did
// //     // (not raw tx type) so it reads like an activity log: how many
// //     // recharges/new cards, how many package sales, how many reissue
// //     // fees, and their rupee totals - independently tallyable against
// //     // the till, without a separate query (todayTxs is already in hand).
// //     const breakdownBuckets: Record<
// //       string,
// //       { label: string; count: number; amount: number }
// //     > = {
// //       recharge: { label: "Recharges & new cards", count: 0, amount: 0 },
// //       package: { label: "Package sales", count: 0, amount: 0 },
// //       reissue_fee: { label: "Card reissue fees", count: 0, amount: 0 },
// //       // NEW - app payments, split out of "Recharges & new cards".
// //       online: { label: "Online (app) payments", count: 0, amount: 0 },
// //       // NEW - the two lines that were missing from the shift.
// //       direct_sale: { label: "Direct sales", count: 0, amount: 0 },
// //       party: { label: "Party payments", count: 0, amount: 0 },
// //     };
// //     for (const t of todayTxs) {
// //       const amount = parseFloat(t.finalAmount);
// //       const bucketKey =
// //         t.type === "reissue_fee"
// //           ? "reissue_fee"
// //           : t.cashierId === null
// //             ? "online"
// //             : (t as any).packageId
// //               ? "package"
// //               : "recharge";
// //       breakdownBuckets[bucketKey].count += 1;
// //       breakdownBuckets[bucketKey].amount += amount;
// //     }
// //     breakdownBuckets.direct_sale.count = todaySales.length;
// //     breakdownBuckets.direct_sale.amount = saleTotal;
// //     breakdownBuckets.party.count = party.count;
// //     breakdownBuckets.party.amount = party.total;
// //     const breakdown: {
// //       key: string;
// //       label: string;
// //       count: number;
// //       amount: number;
// //       isRevenue: boolean;
// //     }[] = Object.entries(breakdownBuckets)
// //       .filter(([, v]) => v.count > 0)
// //       .map(([key, v]) => ({
// //         key,
// //         label: v.label,
// //         count: v.count,
// //         amount: Number(v.amount.toFixed(2)),
// //         isRevenue: true,
// //       }));

// //     // NEW - migrated legacy customers must never be counted as a sale
// //     // (type:"migration_credit", finalAmount:"0.00", no paymentMode -
// //     // by design, card.service.ts never lets this touch revenue), but
// //     // the cashier still asked to SEE it happened this shift. Queried
// //     // separately from `where` above (which only matches
// //     // recharge/reissue_fee) so it can never leak into cash/card/upi
// //     // or `total`. isRevenue:false tells the frontend to render this
// //     // bucket distinctly (e.g. grey, "not a sale") instead of as money
// //     // collected at the till.
// //     const migrationTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         type: "migration_credit",
// //         createdAt: { [Op.gte]: startOfToday() },
// //       },
// //       attributes: ["id", "amountMain", "amountBonus"],
// //     });
// //     if (migrationTxs.length > 0) {
// //       const migratedBalance = migrationTxs.reduce(
// //         (sum, t: any) =>
// //           sum +
// //           parseFloat(t.amountMain || "0") +
// //           parseFloat(t.amountBonus || "0"),
// //         0,
// //       );
// //       breakdown.push({
// //         key: "migration",
// //         label: "Customers migrated (not a sale)",
// //         count: migrationTxs.length,
// //         amount: Number(migratedBalance.toFixed(2)),
// //         isRevenue: false,
// //       });
// //     }

// //     const customersWithDob = await Customer.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         dob: { [Op.ne]: null },
// //       },
// //       attributes: ["id", "name", "dob"],
// //     });

// //     const today = new Date();
// //     const in7Days = new Date();
// //     in7Days.setDate(in7Days.getDate() + 7);

// //     const upcomingBirthdays = customersWithDob
// //       .map((c) => {
// //         const dob = new Date(c.dob as any);
// //         let thisYearBday = new Date(
// //           today.getFullYear(),
// //           dob.getMonth(),
// //           dob.getDate(),
// //         );
// //         if (thisYearBday < today) {
// //           thisYearBday = new Date(
// //             today.getFullYear() + 1,
// //             dob.getMonth(),
// //             dob.getDate(),
// //           );
// //         }
// //         return { customer: c, thisYearBday };
// //       })
// //       .filter(({ thisYearBday }) => thisYearBday <= in7Days)
// //       .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
// //       .map(({ customer, thisYearBday }) => ({
// //         id: customer.id,
// //         customerId: customer.id,
// //         name: customer.name,
// //         date: thisYearBday.toLocaleDateString("en-IN", {
// //           day: "2-digit",
// //           month: "short",
// //         }),
// //       }));

// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({ where: { tenantId: creator.tenantId, locationId } }),
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId,
// //           status: "active",
// //         },
// //       }),
// //     ]);

// //     // NEW - same "next few scheduled bookings" widget the admin/store
// //     // manager dashboards already show, scoped to just this one branch
// //     // (the till only cares about parties booked at its own location).
// //     // Reuses the existing getUpcomingBookings() helper, no new query
// //     // logic needed.
// //     const upcomingBookings = await this.getUpcomingBookings(creator.tenantId, [
// //       locationId,
// //     ]);

// //     return {
// //       shift: {
// //         total: Number(total.toFixed(2)),
// //         cash: Number(byTender.cash.toFixed(2)),
// //         card: Number(byTender.card.toFixed(2)),
// //         upi: Number(byTender.upi.toFixed(2)),
// //         unaccounted: Number((byTender.unaccounted ?? 0).toFixed(2)),
// //         // CHANGED - bills now include direct sales and party payments.
// //         count: todayTxs.length + todaySales.length + party.count,
// //         breakdown, // NEW - StatusBar's Shift dropdown reads this
// //         // NEW - party money on its own (already inside total / cash /
// //         // card / upi above), so the till can show it as a separate line.
// //         party: {
// //           total: party.total,
// //           count: party.count,
// //           cash: party.byTender.cash,
// //           card: party.byTender.card,
// //           upi: party.byTender.upi,
// //         },
// //         // NEW - app / online money (already inside total / card / upi).
// //         online: {
// //           total: Number(online.total.toFixed(2)),
// //           count: online.count,
// //           cash: Number(online.cash.toFixed(2)),
// //           card: Number(online.card.toFixed(2)),
// //           upi: Number(online.upi.toFixed(2)),
// //         },
// //       },
// //       devices: { online: deviceActive, total: deviceTotal },
// //       flagged: [],
// //       upcomingBirthdays,
// //       upcomingBookings,
// //     };
// //   }
// // }

// // export default new DashboardService();

// import { Op, col } from "sequelize";
// import WalletTransaction from "../db/models/walletTransaction";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import DirectSale from "../db/models/directSale";
// import Prize from "../db/models/prize";
// import Redemption from "../db/models/redemption";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import CustomerPackage from "../db/models/customerPackage";
// import Package from "../db/models/package";
// import Device from "../db/models/device";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import { getPartyCollection } from "./partyCollection.service";
// import cardRefundService from "./cardRefund.service";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // FIXED - the actual timezone bug. new Date().setHours(0,0,0,0)
// // genuinely computes midnight in the SERVER's local timezone - on
// // Railway that's UTC, not IST. "Today" was therefore starting at
// // 5:30am IST instead of midnight IST, so anything done between
// // midnight and 5:30am IST was silently attributed to "yesterday",
// // and the dashboard's "today" window didn't line up with what a
// // person in India genuinely means by "today." Every date boundary
// // below is now computed explicitly in Asia/Kolkata.
// function istTodayISO(): string {
//   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }
// function istDateKey(d: Date): string {
//   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }
// function istMidnightUTC(isoDate: string): Date {
//   // An IST calendar date's midnight, expressed as the correct UTC
//   // instant (IST is UTC+5:30, fixed offset, no DST).
//   return new Date(`${isoDate}T00:00:00+05:30`);
// }
// function startOfToday(): Date {
//   return istMidnightUTC(istTodayISO());
// }
// // Lets the dashboard show any single day, not just today. Passing no
// // date keeps the existing live behavior (end bound is "right now," so
// // today's numbers keep updating through the day) - a specific date
// // uses the full IST 00:00-23:59:59 window instead, since a past day
// // is never still "in progress."
// function dayBounds(dateStr?: string): [Date, Date] {
//   if (!dateStr) {
//     return [startOfToday(), new Date()];
//   }
//   const start = istMidnightUTC(dateStr);
//   const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
//   return [start, end];
// }
// function startOfMonth(): Date {
//   const iso = istTodayISO();
//   const [y, m] = iso.split("-");
//   return istMidnightUTC(`${y}-${m}-01`);
// }
// function daysAgo(n: number): Date {
//   const iso = istTodayISO();
//   const d = new Date(`${iso}T00:00:00+05:30`);
//   d.setUTCDate(d.getUTCDate() - n);
//   return istMidnightUTC(istDateKey(d));
// }
// function dateKey(d: Date) {
//   return istDateKey(d);
// }

// class DashboardService {
//   // Revenue across a set of locationIds (or every branch if
//   // undefined), between two dates - the one shared building block
//   // both dashboards' revenue numbers are built from, so "revenue"
//   // means exactly the same thing everywhere it appears.
//   private async getRevenue(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//   ) {
//     const rechargeWhere: any = {
//       tenantId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     // NEW - card reissue fees. These are WalletTransaction rows with
//     // type: "reissue_fee" - genuine money collected (a lost-card
//     // replacement fee), which eod.service.ts already counts toward
//     // its totals but this dashboard never queried for at all. This
//     // was the exact cause of the EOD-vs-Dashboard revenue mismatch
//     // reported.
//     // FIXED (Phase D3) - unlike rechargeWhere just above, this never
//     // filtered isReversed - a reversed card-reissue fee (the
//     // customer was refunded, the sale undone) still counted as real
//     // revenue here. Confirmed by reading the condition directly
//     // before fixing it.
//     const reissueWhere: any = {
//       tenantId,
//       type: "reissue_fee",
//       isReversed: false,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const saleWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const packageWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     // CHANGED - a payment on a CANCELLED booking (a voided party) is no
//     // longer counted as revenue. EOD's net figures already excluded it;
//     // the dashboard kept counting it, so the two disagreed.
//     // NEW - a cancelled booking whose advance was KEPT (forfeited) still counts.
//     const bookingWhere: any = {
//       tenantId,
//       [Op.or]: [
//         { status: { [Op.ne]: "cancelled" } },
//         { advanceForfeited: true },
//       ],
//     };
//     if (locationIds) {
//       rechargeWhere.locationId = { [Op.in]: locationIds };
//       reissueWhere.locationId = { [Op.in]: locationIds };
//       saleWhere.locationId = { [Op.in]: locationIds };
//       packageWhere.locationId = { [Op.in]: locationIds };
//       bookingWhere.locationId = { [Op.in]: locationIds };
//     }

//     const [
//       rechargeTxs,
//       reissueTxs,
//       directSales,
//       customerPackages,
//       bookingPayments,
//     ] = await Promise.all([
//       WalletTransaction.findAll({ where: rechargeWhere }),
//       WalletTransaction.findAll({ where: reissueWhere }),
//       DirectSale.findAll({ where: saleWhere }),
//       CustomerPackage.findAll({ where: packageWhere }),
//       BookingPayment.findAll({
//         where: { createdAt: { [Op.between]: [fromDate, toDate] } },
//         include: [{ model: Booking, where: bookingWhere, attributes: [] }],
//       }),
//     ]);

//     const rechargeTotal = rechargeTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const reissueTotal = reissueTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const saleTotal = directSales.reduce(
//       (sum, s) => sum + parseFloat(s.totalAmount),
//       0,
//     );
//     // FIXED (Phase D3) - the actual double-count, confirmed live
//     // against a real database before this fix: package.service.ts's
//     // assignPackage() creates BOTH a WalletTransaction (type:
//     // "recharge", counted in rechargeTotal above) AND a
//     // CustomerPackage row (amountPaid) for the SAME money, whenever a
//     // card is attached and there's a real price/bonus/duration to
//     // record. Summing CustomerPackage.amountPaid unconditionally
//     // meant every such package sale was counted TWICE - a Rs.2000
//     // package assignment made "revenue_today" read Rs.4000.
//     // excludedByWalletTx mirrors assignPackage()'s own condition for
//     // when it creates that WalletTransaction (cardId set AND genuine
//     // value to record) - those rows are skipped here since
//     // rechargeTotal already has them. A package assigned with no card
//     // (or a genuinely zero-value one) never got a WalletTransaction
//     // at all, so CustomerPackage.amountPaid remains its only record
//     // and is correctly still counted.
//     const packageTotal = customerPackages.reduce((sum, p: any) => {
//       const alreadyCountedAsRecharge =
//         !!p.cardId &&
//         (Number(p.amountPaid) > 0 ||
//           Number(p.bonusCredited) > 0 ||
//           Number(p.durationHours) > 0);
//       return alreadyCountedAsRecharge ? sum : sum + parseFloat(p.amountPaid);
//     }, 0);
//     const bookingTotal = bookingPayments.reduce(
//       (sum, p) => sum + parseFloat(p.amount),
//       0,
//     );

//     return {
//       total:
//         rechargeTotal + reissueTotal + saleTotal + packageTotal + bookingTotal,
//       rechargeTxs,
//       reissueTxs,
//       directSales,
//       customerPackages,
//       bookingPayments,
//       rechargeTotal,
//       reissueTotal,
//       saleTotal,
//       packageTotal,
//       bookingTotal,
//     };
//   }

//   // Distinct customers with any wallet activity in the range - the
//   // actual "footfall" metric, since a customer might tap in and be
//   // recharged/deducted multiple times in one visit and should only
//   // count once.
//   private async getFootfall(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//   ) {
//     const where: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };

//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["cardId"],
//     });
//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     if (cardIds.length === 0) return 0;

//     const cards = await Card.findAll({
//       where: { id: cardIds },
//       attributes: ["customerId"],
//     });
//     return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
//   }

//   // CHANGED - replaces getTenderBreakdown(). The old one only looked at
//   // card recharges (type "recharge"), so Cash / Card / UPI on the Branch
//   // Dashboard never included party payments, direct sales or reissue
//   // fees - while the Revenue tile above them did. That is why the tiles
//   // added up to less than Revenue ("92,100 vs 60,000").
//   //
//   // This slices the SAME revenue getRevenue() already computed, two
//   // ways at once:
//   //   - by SOURCE  (card recharges, direct sales, reissue fees,
//   //                 packages without a card, party payments)
//   //   - by TENDER  (cash / card / upi)
//   // so Cash + Card + UPI (+ other + unaccounted) always equals Revenue,
//   // and the manager can see exactly where each rupee came from.
//   private async getCollectionSummary(
//     tenantId: string,
//     rev: Awaited<ReturnType<DashboardService["getRevenue"]>>,
//   ) {
//     type Bucket = {
//       cash: number;
//       card: number;
//       upi: number;
//       other: number;
//       unaccounted: number;
//     };
//     const newBucket = (): Bucket => ({
//       cash: 0,
//       card: 0,
//       upi: 0,
//       other: 0,
//       unaccounted: 0,
//     });
//     const addMode = (b: Bucket, mode: string, amount: number) => {
//       const key = String(mode).toLowerCase();
//       if (key === "cash" || key === "card" || key === "upi") b[key] += amount;
//       else b.other += amount;
//     };

//     // One walker for "rows that carry a paymentMode (or MIXED + split
//     // rows)" - wallet transactions and direct sales both fit.
//     const tally = async (
//       rows: { id: string; paymentMode: any; amount: number }[],
//     ) => {
//       const b = newBucket();
//       const mixed = rows.filter((r) => r.paymentMode === "MIXED");
//       const splitsById = new Map<string, any[]>();
//       if (mixed.length > 0) {
//         const all = await Promise.all(
//           mixed.map((r) =>
//             paymentSplitRepository.findByTransaction(tenantId, r.id),
//           ),
//         );
//         mixed.forEach((r, i) => splitsById.set(r.id, all[i]));
//       }
//       for (const r of rows) {
//         if (r.paymentMode === "MIXED") {
//           let splitSum = 0;
//           for (const sp of splitsById.get(r.id) ?? []) {
//             const amt = parseFloat(sp.amount);
//             addMode(b, sp.paymentMode, amt);
//             splitSum += amt;
//           }
//           const shortfall = Number((r.amount - splitSum).toFixed(2));
//           if (Math.abs(shortfall) > 0.01) b.unaccounted += shortfall;
//         } else if (r.paymentMode) {
//           addMode(b, r.paymentMode, r.amount);
//         } else {
//           b.other += r.amount;
//         }
//       }
//       return b;
//     };

//     // NEW - online (app / Razorpay) recharges have no cashier. They used to
//     // sit inside "Card recharges & new cards", so staff could not tell why
//     // a card/UPI figure was higher than what the machines showed. They are
//     // now their own source; nothing is added or lost - the recharge source
//     // just loses exactly what the online source gains.
//     const isOnline = (t: { cashierId?: string | null }) =>
//       t.cashierId === null || t.cashierId === undefined;
//     const storeRecharge = rev.rechargeTxs.filter((t) => !isOnline(t));
//     const onlineRecharge = rev.rechargeTxs.filter((t) => isOnline(t));
//     const toRow = (t: (typeof rev.rechargeTxs)[number]) => ({
//       id: t.id,
//       paymentMode: t.paymentMode,
//       amount: parseFloat(t.finalAmount),
//     });
//     const onlineTotal = onlineRecharge.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );

//     const [rechargeB, onlineB, reissueB, saleB] = await Promise.all([
//       tally(storeRecharge.map(toRow)),
//       tally(onlineRecharge.map(toRow)),
//       tally(
//         rev.reissueTxs.map((t) => ({
//           id: t.id,
//           paymentMode: t.paymentMode,
//           amount: parseFloat(t.finalAmount),
//         })),
//       ),
//       tally(
//         rev.directSales.map((s) => ({
//           id: s.id,
//           paymentMode: s.paymentMode,
//           amount: parseFloat(s.totalAmount),
//         })),
//       ),
//     ]);

//     // Packages sold WITHOUT a card have no wallet transaction and no
//     // payment mode on record, so their money can only be shown as
//     // "other". (Card-linked packages are already inside recharge.)
//     const packageOnly = (rev.customerPackages as any[]).filter(
//       (p) =>
//         !(
//           !!p.cardId &&
//           (Number(p.amountPaid) > 0 ||
//             Number(p.bonusCredited) > 0 ||
//             Number(p.durationHours) > 0)
//         ),
//     );
//     const packageB = newBucket();
//     packageB.other = packageOnly.reduce(
//       (sum, p) => sum + parseFloat(p.amountPaid),
//       0,
//     );

//     // rev.bookingPayments already excludes voided parties (see
//     // getRevenue), so this is the NET party money.
//     const partyB = newBucket();
//     for (const bp of rev.bookingPayments) {
//       addMode(partyB, bp.tender, parseFloat(bp.amount));
//     }

//     const r2 = (n: number) => Number(n.toFixed(2));
//     const mk = (
//       key: string,
//       label: string,
//       count: number,
//       amount: number,
//       b: Bucket,
//     ) => ({
//       key,
//       label,
//       count,
//       amount: r2(amount),
//       cash: r2(b.cash),
//       card: r2(b.card),
//       upi: r2(b.upi),
//       other: r2(b.other + b.unaccounted),
//     });
//     const sources = [
//       mk(
//         "recharge",
//         "Card recharges & new cards",
//         storeRecharge.length,
//         rev.rechargeTotal - onlineTotal,
//         rechargeB,
//       ),
//       mk(
//         "online",
//         "Online (app) payments",
//         onlineRecharge.length,
//         onlineTotal,
//         onlineB,
//       ),
//       mk(
//         "direct_sale",
//         "Direct sales",
//         rev.directSales.length,
//         rev.saleTotal,
//         saleB,
//       ),
//       mk(
//         "reissue_fee",
//         "Card reissue fees",
//         rev.reissueTxs.length,
//         rev.reissueTotal,
//         reissueB,
//       ),
//       mk(
//         "package_no_card",
//         "Packages (no card)",
//         packageOnly.length,
//         rev.packageTotal,
//         packageB,
//       ),
//       mk(
//         "party",
//         "Party payments",
//         rev.bookingPayments.length,
//         rev.bookingTotal,
//         partyB,
//       ),
//     ].filter((x) => x.count > 0 || x.amount > 0);

//     const all = [rechargeB, onlineB, reissueB, saleB, packageB, partyB];
//     const sum = (k: keyof Bucket) => all.reduce((s, b) => s + b[k], 0);
//     return {
//       sources,
//       tender: {
//         cash: sum("cash"),
//         card: sum("card"),
//         upi: sum("upi"),
//         other: sum("other"),
//         unaccounted: sum("unaccounted"),
//       },
//       party: {
//         total: r2(rev.bookingTotal),
//         count: rev.bookingPayments.length,
//         cash: r2(partyB.cash),
//         card: r2(partyB.card),
//         upi: r2(partyB.upi),
//       },
//       // NEW - online (app) money on its own, already inside tender above.
//       online: {
//         total: r2(onlineTotal),
//         count: onlineRecharge.length,
//         cash: r2(onlineB.cash),
//         card: r2(onlineB.card),
//         upi: r2(onlineB.upi),
//       },
//     };
//   }

//   // NEW - genuine Top Games, replacing the hardcoded `top_games: []`
//   // placeholder that was never implemented. Groups "deduct" wallet
//   // transactions (a device play) by device over the given range,
//   // same pattern eod.service.ts already uses for its own Game Report.
//   private async getTopGames(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//     limit = 5,
//   ) {
//     const where: any = {
//       tenantId,
//       type: "deduct",
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };

//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["deviceId", "finalAmount"],
//     });
//     if (txs.length === 0) return [];

//     const deviceIds = [
//       ...new Set(txs.map((t) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({ where: { id: deviceIds } })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d.name]));

//     const grouped = new Map<string, { playCount: number; revenue: number }>();
//     for (const t of txs) {
//       const key = t.deviceId ?? "unknown";
//       const g = grouped.get(key) ?? { playCount: 0, revenue: 0 };
//       g.playCount += 1;
//       g.revenue += parseFloat(t.finalAmount);
//       grouped.set(key, g);
//     }

//     return [...grouped.entries()]
//       .map(([deviceId, g]) => ({
//         id: deviceId,
//         name: deviceMap.get(deviceId) ?? "Unknown device",
//         playCount: g.playCount,
//         revenue: Number(g.revenue.toFixed(2)),
//       }))
//       .sort((a, b) => b.revenue - a.revenue)
//       .slice(0, limit);
//   }

//   // Highest lifetime-recharge customers this month, ranked - grouped
//   // in memory the same way this whole service already handles
//   // per-customer aggregation elsewhere, since a GROUP BY across the
//   // card->customer join is more fragile than pulling the range and
//   // summing here.
//   private async getTopSpenders(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 10,
//   ) {
//     const where: any = {
//       tenantId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.gte]: startOfMonth() },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["cardId", "finalAmount"],
//     });
//     if (txs.length === 0) return [];

//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     const cards = await Card.findAll({ where: { id: cardIds } });
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const spendByCustomer = new Map<string, number>();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (!card?.customerId) continue;
//       spendByCustomer.set(
//         card.customerId,
//         (spendByCustomer.get(card.customerId) ?? 0) + parseFloat(t.finalAmount),
//       );
//     }

//     const ranked = [...spendByCustomer.entries()]
//       .sort((a, b) => b[1] - a[1])
//       .slice(0, limit);
//     const topCustomerIds = ranked.map(([id]) => id);
//     const customers = topCustomerIds.length
//       ? await Customer.findAll({ where: { id: topCustomerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     return ranked.map(([customerId, amount]) => ({
//       id: customerId,
//       name: customerMap.get(customerId)?.name ?? "Unknown",
//       phone: customerMap.get(customerId)?.phone ?? "—",
//       totalSpentThisMonth: Number(amount.toFixed(2)),
//     }));
//   }

//   // Next few scheduled bookings, soonest first.
//   // FIXED - this only filtered by eventDate >= today, so a booking
//   // earlier TODAY (e.g. an 11:30am party, checked at 2:40pm) stayed
//   // in "upcoming" for the rest of the day even though it had already
//   // happened. Genuinely "upcoming" means the event's full date+time
//   // hasn't passed yet, not just that its calendar date is today or
//   // later - so this now pulls a slightly wider pool from the DB
//   // (today's date onward, same as before) and filters it down to
//   // only events whose eventDate+startTime instant is still in the
//   // future, before applying the real limit.
//   private async getUpcomingBookings(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 5,
//   ) {
//     const where: any = {
//       tenantId,
//       eventDate: { [Op.gte]: istTodayISO() },
//       status: { [Op.ne]: "cancelled" },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const bookings = await Booking.findAll({
//       where,
//       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
//       order: [
//         ["eventDate", "ASC"],
//         ["startTime", "ASC"],
//       ],
//       // Fetch a wider pool than the final limit - today's already-past
//       // bookings get filtered out below, so the DB limit alone could
//       // otherwise hand back a page that's mostly (or entirely) stale
//       // by the time it's filtered.
//       limit: limit + 10,
//     });

//     const now = new Date();
//     const stillUpcoming = bookings.filter((b: any) => {
//       if (!b.eventDate) return true;
//       const time = b.startTime
//         ? String(b.startTime).length <= 5
//           ? `${b.startTime}:00`
//           : b.startTime
//         : "23:59:59";
//       const eventInstant = new Date(`${b.eventDate}T${time}+05:30`);
//       return Number.isNaN(eventInstant.getTime()) || eventInstant >= now;
//     });

//     const locIds = [...new Set(stillUpcoming.map((b: any) => b.locationId))];
//     const locs = locIds.length
//       ? await Location.findAll({ where: { id: locIds } })
//       : [];
//     const locMap = new Map(locs.map((l) => [l.id, l.name]));

//     return stillUpcoming.slice(0, limit).map((b: any) => ({
//       id: b.id,
//       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
//       guestPhone: b.Customer?.phone ?? b.guestPhone ?? null,
//       category: b.category,
//       customCategory: b.customCategory,
//       eventDate: b.eventDate,
//       startTime: b.startTime,
//       durationHours: b.durationHours,
//       guestsAdults: b.guestsAdults ?? 0,
//       guestsChildren: b.guestsChildren ?? 0,
//       locationName: locMap.get(b.locationId) ?? "—",
//       status: b.status,
//     }));
//   }

//   // Which packages are actually selling this month, ranked by how
//   // many times each was sold.
//   private async getTopPackages(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 5,
//   ) {
//     const where: any = { tenantId, createdAt: { [Op.gte]: startOfMonth() } };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const assignments = await CustomerPackage.findAll({
//       where,
//       attributes: ["packageId", "amountPaid"],
//     });
//     if (assignments.length === 0) return [];

//     const packageIds = [...new Set(assignments.map((a) => a.packageId))];
//     const packages = await Package.findAll({ where: { id: packageIds } });
//     const packageMap = new Map(packages.map((p) => [p.id, p]));

//     const grouped = new Map<string, { count: number; revenue: number }>();
//     for (const a of assignments) {
//       const g = grouped.get(a.packageId) ?? { count: 0, revenue: 0 };
//       g.count += 1;
//       g.revenue += parseFloat(a.amountPaid);
//       grouped.set(a.packageId, g);
//     }

//     return [...grouped.entries()]
//       .map(([packageId, g]) => ({
//         id: packageId,
//         name: packageMap.get(packageId)?.name ?? "Unknown",
//         type: packageMap.get(packageId)?.type ?? "other",
//         salesCount: g.count,
//         revenue: Number(g.revenue.toFixed(2)),
//       }))
//       .sort((a, b) => b.salesCount - a.salesCount)
//       .slice(0, limit);
//   }

//   async getSuperAdminDashboard(
//     creator: CreatorContext,
//     selectedDate?: string,
//     selectedLocationId?: string,
//   ) {
//     const locations = await Location.findAll({
//       where: { tenantId: creator.tenantId, status: "active" },
//     });

//     const [dayStart, dayEnd] = dayBounds(selectedDate);

//     const monthRevenue = await this.getRevenue(
//       creator.tenantId,
//       undefined,
//       startOfMonth(),
//       new Date(),
//     );
//     const footfall = await this.getFootfall(
//       creator.tenantId,
//       undefined,
//       dayStart,
//       dayEnd,
//     );

//     const [activeCards, allActiveCardsForLiability] = await Promise.all([
//       Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
//       Card.findAll({
//         where: { tenantId: creator.tenantId, status: "active" },
//         attributes: ["mainBalance", "bonusBalance"],
//       }),
//     ]);
//     const walletLiability = allActiveCardsForLiability.reduce(
//       (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
//       0,
//     );

//     // 30-day revenue trend - one query per day would be 30 round
//     // trips, so pull the whole window once and group in memory
//     // instead. Now includes reissue fees too, same fix as getRevenue.
//     const rangeStart = daysAgo(29);
//     const rangeTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const rangeReissueTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "reissue_fee",
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const rangeSales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const rangePackagesRaw = await CustomerPackage.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: [
//         "amountPaid",
//         "createdAt",
//         "cardId",
//         "bonusCredited",
//         "durationHours",
//       ],
//     });
//     // FIXED (Phase D3) - same double-count as getRevenue() above: a
//     // card-linked package assignment with real value already has its
//     // own WalletTransaction counted in rangeTxs, so including its
//     // CustomerPackage.amountPaid here too would count it twice in
//     // both the 30-day trend chart and the revenue-source breakdown
//     // below.
//     const rangePackages = rangePackagesRaw.filter((p: any) => {
//       const alreadyCountedAsRecharge =
//         !!p.cardId &&
//         (Number(p.amountPaid) > 0 ||
//           Number(p.bonusCredited) > 0 ||
//           Number(p.durationHours) > 0);
//       return !alreadyCountedAsRecharge;
//     });
//     const rangeBookingPayments = await BookingPayment.findAll({
//       where: { createdAt: { [Op.gte]: rangeStart } },
//       include: [
//         {
//           model: Booking,
//           where: {
//             tenantId: creator.tenantId,
//             [Op.or]: [
//               { status: { [Op.ne]: "cancelled" } },
//               { advanceForfeited: true },
//             ],
//           },
//           attributes: [],
//         },
//       ],
//       attributes: ["amount", "createdAt"],
//     });
//     const byDate = new Map<string, number>();
//     for (let i = 0; i < 30; i++) {
//       byDate.set(dateKey(daysAgo(29 - i)), 0);
//     }
//     for (const t of rangeTxs) {
//       const key = dateKey(new Date(t.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const t of rangeReissueTxs) {
//       const key = dateKey(new Date(t.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const s of rangeSales) {
//       const key = dateKey(new Date(s.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
//     }
//     for (const p of rangePackages) {
//       const key = dateKey(new Date(p.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(p.amountPaid));
//     }
//     for (const bp of rangeBookingPayments) {
//       const key = dateKey(new Date(bp.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(bp.amount));
//     }
//     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
//       date,
//       revenue: Number(revenue.toFixed(2)),
//     }));

//     // Tenant-wide revenue source split, now genuinely 5 sources
//     // (reissue fees added) instead of 4.
//     const revenueBreakdown = {
//       recharge: Number(
//         rangeTxs
//           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
//           .toFixed(2),
//       ),
//       reissueFee: Number(
//         rangeReissueTxs
//           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
//           .toFixed(2),
//       ),
//       directSale: Number(
//         rangeSales
//           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
//           .toFixed(2),
//       ),
//       package: Number(
//         rangePackages
//           .reduce((sum, p) => sum + parseFloat(p.amountPaid), 0)
//           .toFixed(2),
//       ),
//       booking: Number(
//         rangeBookingPayments
//           .reduce((sum, bp) => sum + parseFloat(bp.amount), 0)
//           .toFixed(2),
//       ),
//     };

//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);

//     const branchRows = await Promise.all(
//       locations.map(async (loc) => {
//         const [
//           todayRev,
//           monthRev,
//           lastMonthRev,
//           foot,
//           monthTxs,
//           vipCount,
//           newCustomers,
//           totalCustomers,
//           branchCards,
//           branchLowStock,
//         ] = await Promise.all([
//           this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
//           this.getRevenue(
//             creator.tenantId,
//             [loc.id],
//             startOfMonth(),
//             new Date(),
//           ),
//           this.getRevenue(
//             creator.tenantId,
//             [loc.id],
//             lastMonthStart,
//             lastMonthEnd,
//           ),
//           this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
//           WalletTransaction.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               type: "recharge",
//               isReversed: false,
//               createdAt: { [Op.gte]: startOfMonth() },
//             },
//           }),
//           Customer.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               isVip: true,
//             },
//           }),
//           Customer.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               createdAt: { [Op.gte]: startOfMonth() },
//             },
//           }),
//           Customer.count({
//             where: { tenantId: creator.tenantId, locationId: loc.id },
//           }),
//           Card.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               issuedLocationId: loc.id,
//               status: "active",
//             },
//             attributes: ["mainBalance", "bonusBalance"],
//           }),
//           Prize.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               stock: { [Op.lte]: col("min_stock") } as any,
//             },
//           }),
//         ]);

//         const growthPct =
//           lastMonthRev.total > 0
//             ? Number(
//                 (
//                   ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
//                   100
//                 ).toFixed(1),
//               )
//             : null;

//         const branchLiability = branchCards.reduce(
//           (sum, c) =>
//             sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
//           0,
//         );

//         return {
//           id: loc.id,
//           name: loc.name,
//           revenue: Number(todayRev.total.toFixed(2)),
//           monthRevenue: Number(monthRev.total.toFixed(2)),
//           footfall: foot,
//           avgTransaction:
//             monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
//           vipCustomers: vipCount,
//           newCustomersThisMonth: newCustomers,
//           totalCustomers,
//           returningCustomers: Math.max(0, totalCustomers - newCustomers),
//           activeCards: branchCards.length,
//           walletLiability: Number(branchLiability.toFixed(2)),
//           lowStockItems: branchLowStock.map((p) => ({
//             id: p.id,
//             name: p.name,
//             stock: p.stock,
//           })),
//           growthPct,
//           uptime: 0,
//         };
//       }),
//     );

//     let bestBranch = null;
//     let worstBranch = null;
//     if (branchRows.length > 1) {
//       const sorted = [...branchRows].sort(
//         (a, b) => b.monthRevenue - a.monthRevenue,
//       );
//       bestBranch = sorted[0];
//       worstBranch = sorted[sorted.length - 1];
//     }

//     const alerts: { level: "danger" | "warning"; message: string }[] = [];
//     const branchesWithLowStock = branchRows.filter(
//       (b) => b.lowStockItems.length > 0,
//     );
//     if (branchesWithLowStock.length > 0) {
//       const totalLowStockItems = branchesWithLowStock.reduce(
//         (sum, b) => sum + b.lowStockItems.length,
//         0,
//       );
//       alerts.push({
//         level: "warning",
//         message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
//       });
//     }
//     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
//     if (zeroRevenueBranches.length > 0) {
//       alerts.push({
//         level: "warning",
//         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
//       });
//     }
//     const decliningBranches = branchRows.filter(
//       (b) => b.growthPct !== null && b.growthPct <= -15,
//     );
//     if (decliningBranches.length > 0) {
//       alerts.push({
//         level: "danger",
//         message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
//       });
//     }

//     const recentTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         ...(selectedDate
//           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
//           : {}),
//       },
//       order: [["createdAt", "DESC"]],
//       limit: 25,
//     });
//     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
//     const recentCards = recentCardIds.length
//       ? await Card.findAll({ where: { id: recentCardIds } })
//       : [];
//     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
//     const recentCustomerIds = [
//       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const recentCustomers = recentCustomerIds.length
//       ? await Customer.findAll({ where: { id: recentCustomerIds } })
//       : [];
//     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
//     const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

//     const recentActivity = recentTxs.map((t) => {
//       const card = recentCardMap.get(t.cardId);
//       const customer = card?.customerId
//         ? recentCustomerMap.get(card.customerId)
//         : null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: Number(t.finalAmount),
//         customerName: customer?.name ?? "Unknown",
//         branchName: recentLocationMap.get(t.locationId) ?? "—",
//         paymentMode: t.paymentMode,
//       };
//     });

//     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
//     const [topSpenders, upcomingBookings, topPackages, topGames] =
//       await Promise.all([
//         this.getTopSpenders(creator.tenantId, widgetScope),
//         this.getUpcomingBookings(creator.tenantId, widgetScope),
//         this.getTopPackages(creator.tenantId, widgetScope),
//         // NEW - genuinely real top games now, scoped the same way as
//         // the other branch-filterable widgets above, for the
//         // selected day's window.
//         this.getTopGames(creator.tenantId, widgetScope, dayStart, dayEnd),
//       ]);

//     const deviceScopeWhere: any = { tenantId: creator.tenantId };
//     if (selectedLocationId) deviceScopeWhere.locationId = selectedLocationId;
//     else deviceScopeWhere.locationId = { [Op.in]: locations.map((l) => l.id) };
//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({ where: deviceScopeWhere }),
//       Device.count({ where: { ...deviceScopeWhere, status: "active" } }),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_month: monthRevenue.total.toFixed(2),
//         branches: locations.length,
//         footfall,
//         cards: activeCards,
//         wallet_liability: walletLiability.toFixed(2),
//         total_customers: branchRows.reduce(
//           (sum, b) => sum + b.totalCustomers,
//           0,
//         ),
//         new_customers_this_month: branchRows.reduce(
//           (sum, b) => sum + b.newCustomersThisMonth,
//           0,
//         ),
//       },
//       devices: { online: deviceActive, total: deviceTotal },
//       revenue_series: revenueSeries,
//       revenue_breakdown: revenueBreakdown,
//       branch_rows: branchRows,
//       best_branch: bestBranch,
//       worst_branch: worstBranch,
//       recent_activity: recentActivity,
//       // FIXED - genuinely real data now, not a hardcoded placeholder.
//       top_games: topGames,
//       top_games_is_sample_data: false,
//       alerts,
//     };
//   }

//   async getStoreManagerDashboard(
//     creator: CreatorContext,
//     selectedDate?: string,
//   ) {
//     const locationIds = creator.locationIds;
//     const [dayStart, dayEnd] = dayBounds(selectedDate);

//     const todayRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       dayStart,
//       dayEnd,
//     );
//     const footfall = await this.getFootfall(
//       creator.tenantId,
//       locationIds,
//       dayStart,
//       dayEnd,
//     );
//     const collection = await this.getCollectionSummary(
//       creator.tenantId,
//       todayRevenue,
//     );
//     const tender = collection.tender;

//     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
//       Customer.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//         },
//       }),
//       Customer.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//           createdAt: { [Op.gte]: startOfMonth() },
//         },
//       }),
//     ]);

//     const redemptions = await Redemption.count({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//     });

//     const dayTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const daySales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const byHour = new Map<string, number>();
//     for (let h = 0; h < 24; h++) {
//       byHour.set(String(h).padStart(2, "0") + ":00", 0);
//     }
//     for (const t of dayTxs) {
//       // FIXED - hour-of-day now genuinely read in IST, not server
//       // local time - same root cause as the day-boundary bug above.
//       const hour =
//         new Date(t.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
//     }
//     // NEW - party payments and reissue fees were missing from the hourly
//     // chart, so its bars did not add up to Revenue.
//     for (const bp of todayRevenue.bookingPayments) {
//       const hour =
//         new Date(bp.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(bp.amount));
//     }
//     for (const rt of todayRevenue.reissueTxs) {
//       const hour =
//         new Date(rt.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(rt.finalAmount));
//     }
//     for (const s of daySales) {
//       const hour =
//         new Date(s.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
//     }
//     const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
//       hour,
//       revenue: Number(revenue.toFixed(2)),
//     }));

//     const lowStockPrizes = await Prize.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         stock: { [Op.lte]: col("min_stock") } as any,
//       },
//     });

//     const recentTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         type: "recharge",
//         isReversed: false,
//         ...(selectedDate
//           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
//           : {}),
//       },
//       order: [["createdAt", "DESC"]],
//       limit: 25,
//     });
//     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
//     const recentCards = recentCardIds.length
//       ? await Card.findAll({ where: { id: recentCardIds } })
//       : [];
//     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
//     const recentCustomerIds = [
//       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const recentCustomers = recentCustomerIds.length
//       ? await Customer.findAll({ where: { id: recentCustomerIds } })
//       : [];
//     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

//     const recentActivity = recentTxs.map((t) => {
//       const card = recentCardMap.get(t.cardId);
//       const customer = card?.customerId
//         ? recentCustomerMap.get(card.customerId)
//         : null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: Number(t.finalAmount),
//         customerName: customer?.name ?? "Unknown",
//         paymentMode: t.paymentMode,
//       };
//     });

//     const [topSpenders, upcomingBookings, topPackages, topGames] =
//       await Promise.all([
//         this.getTopSpenders(creator.tenantId, locationIds),
//         this.getUpcomingBookings(creator.tenantId, locationIds),
//         this.getTopPackages(creator.tenantId, locationIds),
//         // NEW - genuinely real top games for this branch's selected
//         // day window, replacing the hardcoded empty array.
//         this.getTopGames(creator.tenantId, locationIds, dayStart, dayEnd),
//       ]);

//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//         },
//       }),
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//           status: "active",
//         },
//       }),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_today: todayRevenue.total.toFixed(2),
//         footfall,
//         active_devices: deviceActive,
//         device_total: deviceTotal,
//         redemptions,
//         total_customers: totalCustomers,
//         new_customers_this_month: newCustomersThisMonth,
//         returning_customers: Math.max(
//           0,
//           totalCustomers - newCustomersThisMonth,
//         ),
//         tender: {
//           cash: tender.cash.toFixed(2),
//           card: tender.card.toFixed(2),
//           upi: tender.upi.toFixed(2),
//           unaccounted: (tender.unaccounted ?? 0).toFixed(2),
//           // NEW - money with no payment mode on record (packages sold
//           // without a card). Zero on most days.
//           other: (tender.other ?? 0).toFixed(2),
//         },
//         // NEW - where today's collection came from, each source with its
//         // own cash / card / UPI split. Adds up to revenue_today.
//         collection_sources: collection.sources,
//         // NEW - party money on its own (already inside the tiles above).
//         party: collection.party,
//         online: collection.online, // NEW
//       },
//       hourly,
//       // FIXED - genuinely real data now.
//       top_games: topGames,
//       top_games_is_sample_data: false,
//       low_stock: lowStockPrizes.map((p) => ({
//         id: p.id,
//         name: p.name,
//         stock: p.stock,
//       })),
//       recent_activity: recentActivity,
//     };
//   }

//   async getAiInsights(creator: CreatorContext) {
//     const insights: {
//       title: string;
//       detail: string;
//       impact: "high" | "medium" | "low";
//     }[] = [];

//     const isSuper = creator.role === "tenant_super_admin";
//     const locationIds = isSuper ? undefined : creator.locationIds;

//     const monthRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       startOfMonth(),
//       new Date(),
//     );
//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);
//     const lastMonthRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       lastMonthStart,
//       lastMonthEnd,
//     );

//     if (lastMonthRevenue.total > 0) {
//       const change =
//         ((monthRevenue.total - lastMonthRevenue.total) /
//           lastMonthRevenue.total) *
//         100;
//       if (Math.abs(change) >= 5) {
//         insights.push({
//           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
//           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
//           impact:
//             change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
//         });
//       }
//     }

//     const prizeWhere: any = {
//       tenantId: creator.tenantId,
//       stock: { [Op.lte]: col("min_stock") } as any,
//     };
//     if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
//     const lowStockCount = await Prize.count({ where: prizeWhere });
//     if (lowStockCount > 0) {
//       insights.push({
//         title: "Prizes need restocking",
//         detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
//         impact: lowStockCount >= 5 ? "high" : "medium",
//       });
//     }

//     if (insights.length === 0) {
//       insights.push({
//         title: "Nothing unusual to report",
//         detail:
//           "Revenue and stock levels look steady - no immediate action needed.",
//         impact: "low",
//       });
//     }

//     return { source: "heuristics", insights };
//   }

//   async getCashierDashboard(creator: CreatorContext, locationId: string) {
//     const where: any = {
//       tenantId: creator.tenantId,
//       locationId,
//       // FIXED - this only ever matched "recharge", so a card reissue
//       // fee (type: "reissue_fee") - real cash/card/upi genuinely
//       // collected at this till - never showed up in the shift tiles
//       // at all. Recharge/new-card-registration/package-sale all
//       // already use type:"recharge" (confirmed in card.service.ts and
//       // package.service.ts), so they were never the gap - reissue fee
//       // was the one money-collecting type missing from this list.
//       type: { [Op.in]: ["recharge", "reissue_fee"] },
//       isReversed: false,
//       createdAt: { [Op.gte]: startOfToday() },
//     };
//     const todayTxs = await WalletTransaction.findAll({ where });

//     const byTender: Record<string, number> = {
//       cash: 0,
//       card: 0,
//       upi: 0,
//       unaccounted: 0,
//     };
//     const mixedTodayTxs = todayTxs.filter((t) => t.paymentMode === "MIXED");
//     const todaySplitsByTxId = new Map<string, any[]>();
//     if (mixedTodayTxs.length > 0) {
//       const allSplits = await Promise.all(
//         mixedTodayTxs.map((t) =>
//           paymentSplitRepository.findByTransaction(creator.tenantId, t.id),
//         ),
//       );
//       mixedTodayTxs.forEach((t, i) =>
//         todaySplitsByTxId.set(t.id, allSplits[i]),
//       );
//     }
//     // NEW - money that arrived through the app (no cashier). It stays
//     // inside the totals below (it IS today's branch collection), but is
//     // also counted on its own so the till can see how much of the Card /
//     // UPI figure was never swiped or scanned at the counter.
//     const online = { total: 0, count: 0, cash: 0, card: 0, upi: 0 };
//     for (const t of todayTxs) {
//       const amount = parseFloat(t.finalAmount);
//       if (t.cashierId === null && t.type === "recharge") {
//         online.total += amount;
//         online.count += 1;
//         const k = String(t.paymentMode ?? "").toLowerCase();
//         if (k === "cash" || k === "card" || k === "upi") online[k] += amount;
//       }
//       if (t.paymentMode === "MIXED") {
//         const splits = todaySplitsByTxId.get(t.id) ?? [];
//         let splitSum = 0;
//         for (const s of splits) {
//           const key = s.paymentMode.toLowerCase();
//           const splitAmount = parseFloat(s.amount);
//           byTender[key] = (byTender[key] ?? 0) + splitAmount;
//           splitSum += splitAmount;
//         }
//         const shortfall = Number((amount - splitSum).toFixed(2));
//         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
//       } else if (t.paymentMode) {
//         const key = t.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + amount;
//       }
//     }
//     // NEW - the shift used to be card recharges + reissue fees ONLY, so
//     // a party payment or a direct sale taken at this till never showed up
//     // in the Shift total, the Cash / Card / UPI tiles, the bill count or
//     // "Today's activity". Both are now added, each as its own line.
//     const todaySales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//     });
//     const mixedSales = todaySales.filter((s) => s.paymentMode === "MIXED");
//     const saleSplitsById = new Map<string, any[]>();
//     if (mixedSales.length > 0) {
//       const allSplits = await Promise.all(
//         mixedSales.map((s) =>
//           paymentSplitRepository.findByTransaction(creator.tenantId, s.id),
//         ),
//       );
//       mixedSales.forEach((s, i) => saleSplitsById.set(s.id, allSplits[i]));
//     }
//     let saleTotal = 0;
//     for (const s of todaySales) {
//       const amount = parseFloat(s.totalAmount);
//       saleTotal += amount;
//       if (s.paymentMode === "MIXED") {
//         let splitSum = 0;
//         for (const sp of saleSplitsById.get(s.id) ?? []) {
//           const key = sp.paymentMode.toLowerCase();
//           const splitAmount = parseFloat(sp.amount);
//           byTender[key] = (byTender[key] ?? 0) + splitAmount;
//           splitSum += splitAmount;
//         }
//         const shortfall = Number((amount - splitSum).toFixed(2));
//         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
//       } else if (s.paymentMode) {
//         const key = s.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + amount;
//       } else {
//         byTender.unaccounted += amount;
//       }
//     }

//     const party = await getPartyCollection({
//       tenantId: creator.tenantId,
//       locationIds: [locationId],
//       from: startOfToday(),
//       to: new Date(),
//     });
//     byTender.cash += party.byTender.cash;
//     byTender.card += party.byTender.card;
//     byTender.upi += party.byTender.upi;

//     // NEW - money handed back out of card balances today (card refunds).
//     // Tiles are returned already NET of these. Reversed sales are already
//     // excluded above (isReversed: false), so only balance refunds are
//     // subtracted - never the same money twice. A bank refund has no tile,
//     // so it only lowers the shift total.
//     const refundsToday = await cardRefundService.summarize(
//       creator.tenantId,
//       [locationId],
//       startOfToday(),
//       new Date(),
//     );
//     byTender.cash -= refundsToday.balance.byMode.CASH;
//     byTender.card -= refundsToday.balance.byMode.CARD;
//     byTender.upi -= refundsToday.balance.byMode.UPI;

//     const total =
//       byTender.cash +
//       byTender.card +
//       byTender.upi +
//       byTender.unaccounted -
//       refundsToday.balance.byMode.BANK;

//     // NEW - "what actually happened" breakdown for the StatusBar
//     // Shift tile's dropdown, same spirit as the Card Categories stock
//     // badge's per-category dropdown. Grouped by what the cashier did
//     // (not raw tx type) so it reads like an activity log: how many
//     // recharges/new cards, how many package sales, how many reissue
//     // fees, and their rupee totals - independently tallyable against
//     // the till, without a separate query (todayTxs is already in hand).
//     const breakdownBuckets: Record<
//       string,
//       { label: string; count: number; amount: number }
//     > = {
//       recharge: { label: "Recharges & new cards", count: 0, amount: 0 },
//       package: { label: "Package sales", count: 0, amount: 0 },
//       reissue_fee: { label: "Card reissue fees", count: 0, amount: 0 },
//       // NEW - app payments, split out of "Recharges & new cards".
//       online: { label: "Online (app) payments", count: 0, amount: 0 },
//       // NEW - the two lines that were missing from the shift.
//       direct_sale: { label: "Direct sales", count: 0, amount: 0 },
//       party: { label: "Party payments", count: 0, amount: 0 },
//     };
//     for (const t of todayTxs) {
//       const amount = parseFloat(t.finalAmount);
//       const bucketKey =
//         t.type === "reissue_fee"
//           ? "reissue_fee"
//           : t.cashierId === null
//             ? "online"
//             : (t as any).packageId
//               ? "package"
//               : "recharge";
//       breakdownBuckets[bucketKey].count += 1;
//       breakdownBuckets[bucketKey].amount += amount;
//     }
//     breakdownBuckets.direct_sale.count = todaySales.length;
//     breakdownBuckets.direct_sale.amount = saleTotal;
//     breakdownBuckets.party.count = party.count;
//     breakdownBuckets.party.amount = party.total;
//     const breakdown: {
//       key: string;
//       label: string;
//       count: number;
//       amount: number;
//       isRevenue: boolean;
//     }[] = Object.entries(breakdownBuckets)
//       .filter(([, v]) => v.count > 0)
//       .map(([key, v]) => ({
//         key,
//         label: v.label,
//         count: v.count,
//         amount: Number(v.amount.toFixed(2)),
//         isRevenue: true,
//       }));

//     // NEW - migrated legacy customers must never be counted as a sale
//     // (type:"migration_credit", finalAmount:"0.00", no paymentMode -
//     // by design, card.service.ts never lets this touch revenue), but
//     // the cashier still asked to SEE it happened this shift. Queried
//     // separately from `where` above (which only matches
//     // recharge/reissue_fee) so it can never leak into cash/card/upi
//     // or `total`. isRevenue:false tells the frontend to render this
//     // bucket distinctly (e.g. grey, "not a sale") instead of as money
//     // collected at the till.
//     const migrationTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         type: "migration_credit",
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//       attributes: ["id", "amountMain", "amountBonus"],
//     });
//     if (migrationTxs.length > 0) {
//       const migratedBalance = migrationTxs.reduce(
//         (sum, t: any) =>
//           sum +
//           parseFloat(t.amountMain || "0") +
//           parseFloat(t.amountBonus || "0"),
//         0,
//       );
//       breakdown.push({
//         key: "migration",
//         label: "Customers migrated (not a sale)",
//         count: migrationTxs.length,
//         amount: Number(migratedBalance.toFixed(2)),
//         isRevenue: false,
//       });
//     }

//     if (refundsToday.balance.count > 0) {
//       breakdown.push({
//         key: "card_refund",
//         label: "Card balance refunds (paid back)",
//         count: refundsToday.balance.count,
//         amount: Number((-refundsToday.balance.total).toFixed(2)),
//         isRevenue: false,
//       });
//     }

//     const customersWithDob = await Customer.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         dob: { [Op.ne]: null },
//       },
//       attributes: ["id", "name", "dob"],
//     });

//     const today = new Date();
//     const in7Days = new Date();
//     in7Days.setDate(in7Days.getDate() + 7);

//     const upcomingBirthdays = customersWithDob
//       .map((c) => {
//         const dob = new Date(c.dob as any);
//         let thisYearBday = new Date(
//           today.getFullYear(),
//           dob.getMonth(),
//           dob.getDate(),
//         );
//         if (thisYearBday < today) {
//           thisYearBday = new Date(
//             today.getFullYear() + 1,
//             dob.getMonth(),
//             dob.getDate(),
//           );
//         }
//         return { customer: c, thisYearBday };
//       })
//       .filter(({ thisYearBday }) => thisYearBday <= in7Days)
//       .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
//       .map(({ customer, thisYearBday }) => ({
//         id: customer.id,
//         customerId: customer.id,
//         name: customer.name,
//         date: thisYearBday.toLocaleDateString("en-IN", {
//           day: "2-digit",
//           month: "short",
//         }),
//       }));

//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({ where: { tenantId: creator.tenantId, locationId } }),
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId,
//           status: "active",
//         },
//       }),
//     ]);

//     // NEW - same "next few scheduled bookings" widget the admin/store
//     // manager dashboards already show, scoped to just this one branch
//     // (the till only cares about parties booked at its own location).
//     // Reuses the existing getUpcomingBookings() helper, no new query
//     // logic needed.
//     const upcomingBookings = await this.getUpcomingBookings(creator.tenantId, [
//       locationId,
//     ]);

//     return {
//       shift: {
//         total: Number(total.toFixed(2)),
//         cash: Number(byTender.cash.toFixed(2)),
//         card: Number(byTender.card.toFixed(2)),
//         upi: Number(byTender.upi.toFixed(2)),
//         unaccounted: Number((byTender.unaccounted ?? 0).toFixed(2)),
//         // CHANGED - bills now include direct sales and party payments.
//         count: todayTxs.length + todaySales.length + party.count,
//         // NEW - card refunds already taken out of the totals above
//         refunds: {
//           total: refundsToday.balance.total,
//           count: refundsToday.balance.count,
//           byMode: refundsToday.balance.byMode,
//         },
//         breakdown, // NEW - StatusBar's Shift dropdown reads this
//         // NEW - party money on its own (already inside total / cash /
//         // card / upi above), so the till can show it as a separate line.
//         party: {
//           total: party.total,
//           count: party.count,
//           cash: party.byTender.cash,
//           card: party.byTender.card,
//           upi: party.byTender.upi,
//         },
//         // NEW - app / online money (already inside total / card / upi).
//         online: {
//           total: Number(online.total.toFixed(2)),
//           count: online.count,
//           cash: Number(online.cash.toFixed(2)),
//           card: Number(online.card.toFixed(2)),
//           upi: Number(online.upi.toFixed(2)),
//         },
//       },
//       devices: { online: deviceActive, total: deviceTotal },
//       flagged: [],
//       upcomingBirthdays,
//       upcomingBookings,
//     };
//   }
// }

// export default new DashboardService();

// // import { Op, col } from "sequelize";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import Card from "../db/models/card";
// // import Customer from "../db/models/customer";
// // import Location from "../db/models/location";
// // import DirectSale from "../db/models/directSale";
// // import Prize from "../db/models/prize";
// // import Redemption from "../db/models/redemption";
// // import Booking from "../db/models/booking";
// // import BookingPayment from "../db/models/bookingPayment";
// // import CustomerPackage from "../db/models/customerPackage";
// // import Package from "../db/models/package";
// // import Device from "../db/models/device";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import { getPartyCollection } from "./partyCollection.service";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // FIXED - the actual timezone bug. new Date().setHours(0,0,0,0)
// // // genuinely computes midnight in the SERVER's local timezone - on
// // // Railway that's UTC, not IST. "Today" was therefore starting at
// // // 5:30am IST instead of midnight IST, so anything done between
// // // midnight and 5:30am IST was silently attributed to "yesterday",
// // // and the dashboard's "today" window didn't line up with what a
// // // person in India genuinely means by "today." Every date boundary
// // // below is now computed explicitly in Asia/Kolkata.
// // function istTodayISO(): string {
// //   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }
// // function istDateKey(d: Date): string {
// //   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }
// // function istMidnightUTC(isoDate: string): Date {
// //   // An IST calendar date's midnight, expressed as the correct UTC
// //   // instant (IST is UTC+5:30, fixed offset, no DST).
// //   return new Date(`${isoDate}T00:00:00+05:30`);
// // }
// // function startOfToday(): Date {
// //   return istMidnightUTC(istTodayISO());
// // }
// // // Lets the dashboard show any single day, not just today. Passing no
// // // date keeps the existing live behavior (end bound is "right now," so
// // // today's numbers keep updating through the day) - a specific date
// // // uses the full IST 00:00-23:59:59 window instead, since a past day
// // // is never still "in progress."
// // function dayBounds(dateStr?: string): [Date, Date] {
// //   if (!dateStr) {
// //     return [startOfToday(), new Date()];
// //   }
// //   const start = istMidnightUTC(dateStr);
// //   const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
// //   return [start, end];
// // }
// // function startOfMonth(): Date {
// //   const iso = istTodayISO();
// //   const [y, m] = iso.split("-");
// //   return istMidnightUTC(`${y}-${m}-01`);
// // }
// // function daysAgo(n: number): Date {
// //   const iso = istTodayISO();
// //   const d = new Date(`${iso}T00:00:00+05:30`);
// //   d.setUTCDate(d.getUTCDate() - n);
// //   return istMidnightUTC(istDateKey(d));
// // }
// // function dateKey(d: Date) {
// //   return istDateKey(d);
// // }

// // class DashboardService {
// //   // Revenue across a set of locationIds (or every branch if
// //   // undefined), between two dates - the one shared building block
// //   // both dashboards' revenue numbers are built from, so "revenue"
// //   // means exactly the same thing everywhere it appears.
// //   private async getRevenue(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //   ) {
// //     const rechargeWhere: any = {
// //       tenantId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     // NEW - card reissue fees. These are WalletTransaction rows with
// //     // type: "reissue_fee" - genuine money collected (a lost-card
// //     // replacement fee), which eod.service.ts already counts toward
// //     // its totals but this dashboard never queried for at all. This
// //     // was the exact cause of the EOD-vs-Dashboard revenue mismatch
// //     // reported.
// //     // FIXED (Phase D3) - unlike rechargeWhere just above, this never
// //     // filtered isReversed - a reversed card-reissue fee (the
// //     // customer was refunded, the sale undone) still counted as real
// //     // revenue here. Confirmed by reading the condition directly
// //     // before fixing it.
// //     const reissueWhere: any = {
// //       tenantId,
// //       type: "reissue_fee",
// //       isReversed: false,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const saleWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const packageWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     // CHANGED - a payment on a CANCELLED booking (a voided party) is no
// //     // longer counted as revenue. EOD's net figures already excluded it;
// //     // the dashboard kept counting it, so the two disagreed.
// //     const bookingWhere: any = { tenantId, status: { [Op.ne]: "cancelled" } };
// //     if (locationIds) {
// //       rechargeWhere.locationId = { [Op.in]: locationIds };
// //       reissueWhere.locationId = { [Op.in]: locationIds };
// //       saleWhere.locationId = { [Op.in]: locationIds };
// //       packageWhere.locationId = { [Op.in]: locationIds };
// //       bookingWhere.locationId = { [Op.in]: locationIds };
// //     }

// //     const [
// //       rechargeTxs,
// //       reissueTxs,
// //       directSales,
// //       customerPackages,
// //       bookingPayments,
// //     ] = await Promise.all([
// //       WalletTransaction.findAll({ where: rechargeWhere }),
// //       WalletTransaction.findAll({ where: reissueWhere }),
// //       DirectSale.findAll({ where: saleWhere }),
// //       CustomerPackage.findAll({ where: packageWhere }),
// //       BookingPayment.findAll({
// //         where: { createdAt: { [Op.between]: [fromDate, toDate] } },
// //         include: [{ model: Booking, where: bookingWhere, attributes: [] }],
// //       }),
// //     ]);

// //     const rechargeTotal = rechargeTxs.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );
// //     const reissueTotal = reissueTxs.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );
// //     const saleTotal = directSales.reduce(
// //       (sum, s) => sum + parseFloat(s.totalAmount),
// //       0,
// //     );
// //     // FIXED (Phase D3) - the actual double-count, confirmed live
// //     // against a real database before this fix: package.service.ts's
// //     // assignPackage() creates BOTH a WalletTransaction (type:
// //     // "recharge", counted in rechargeTotal above) AND a
// //     // CustomerPackage row (amountPaid) for the SAME money, whenever a
// //     // card is attached and there's a real price/bonus/duration to
// //     // record. Summing CustomerPackage.amountPaid unconditionally
// //     // meant every such package sale was counted TWICE - a Rs.2000
// //     // package assignment made "revenue_today" read Rs.4000.
// //     // excludedByWalletTx mirrors assignPackage()'s own condition for
// //     // when it creates that WalletTransaction (cardId set AND genuine
// //     // value to record) - those rows are skipped here since
// //     // rechargeTotal already has them. A package assigned with no card
// //     // (or a genuinely zero-value one) never got a WalletTransaction
// //     // at all, so CustomerPackage.amountPaid remains its only record
// //     // and is correctly still counted.
// //     const packageTotal = customerPackages.reduce((sum, p: any) => {
// //       const alreadyCountedAsRecharge =
// //         !!p.cardId &&
// //         (Number(p.amountPaid) > 0 ||
// //           Number(p.bonusCredited) > 0 ||
// //           Number(p.durationHours) > 0);
// //       return alreadyCountedAsRecharge ? sum : sum + parseFloat(p.amountPaid);
// //     }, 0);
// //     const bookingTotal = bookingPayments.reduce(
// //       (sum, p) => sum + parseFloat(p.amount),
// //       0,
// //     );

// //     return {
// //       total:
// //         rechargeTotal + reissueTotal + saleTotal + packageTotal + bookingTotal,
// //       rechargeTxs,
// //       reissueTxs,
// //       directSales,
// //       customerPackages,
// //       bookingPayments,
// //       rechargeTotal,
// //       reissueTotal,
// //       saleTotal,
// //       packageTotal,
// //       bookingTotal,
// //     };
// //   }

// //   // Distinct customers with any wallet activity in the range - the
// //   // actual "footfall" metric, since a customer might tap in and be
// //   // recharged/deducted multiple times in one visit and should only
// //   // count once.
// //   private async getFootfall(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["cardId"],
// //     });
// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     if (cardIds.length === 0) return 0;

// //     const cards = await Card.findAll({
// //       where: { id: cardIds },
// //       attributes: ["customerId"],
// //     });
// //     return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
// //   }

// //   // CHANGED - replaces getTenderBreakdown(). The old one only looked at
// //   // card recharges (type "recharge"), so Cash / Card / UPI on the Branch
// //   // Dashboard never included party payments, direct sales or reissue
// //   // fees - while the Revenue tile above them did. That is why the tiles
// //   // added up to less than Revenue ("92,100 vs 60,000").
// //   //
// //   // This slices the SAME revenue getRevenue() already computed, two
// //   // ways at once:
// //   //   - by SOURCE  (card recharges, direct sales, reissue fees,
// //   //                 packages without a card, party payments)
// //   //   - by TENDER  (cash / card / upi)
// //   // so Cash + Card + UPI (+ other + unaccounted) always equals Revenue,
// //   // and the manager can see exactly where each rupee came from.
// //   private async getCollectionSummary(
// //     tenantId: string,
// //     rev: Awaited<ReturnType<DashboardService["getRevenue"]>>,
// //   ) {
// //     type Bucket = {
// //       cash: number;
// //       card: number;
// //       upi: number;
// //       other: number;
// //       unaccounted: number;
// //     };
// //     const newBucket = (): Bucket => ({
// //       cash: 0,
// //       card: 0,
// //       upi: 0,
// //       other: 0,
// //       unaccounted: 0,
// //     });
// //     const addMode = (b: Bucket, mode: string, amount: number) => {
// //       const key = String(mode).toLowerCase();
// //       if (key === "cash" || key === "card" || key === "upi") b[key] += amount;
// //       else b.other += amount;
// //     };

// //     // One walker for "rows that carry a paymentMode (or MIXED + split
// //     // rows)" - wallet transactions and direct sales both fit.
// //     const tally = async (
// //       rows: { id: string; paymentMode: any; amount: number }[],
// //     ) => {
// //       const b = newBucket();
// //       const mixed = rows.filter((r) => r.paymentMode === "MIXED");
// //       const splitsById = new Map<string, any[]>();
// //       if (mixed.length > 0) {
// //         const all = await Promise.all(
// //           mixed.map((r) =>
// //             paymentSplitRepository.findByTransaction(tenantId, r.id),
// //           ),
// //         );
// //         mixed.forEach((r, i) => splitsById.set(r.id, all[i]));
// //       }
// //       for (const r of rows) {
// //         if (r.paymentMode === "MIXED") {
// //           let splitSum = 0;
// //           for (const sp of splitsById.get(r.id) ?? []) {
// //             const amt = parseFloat(sp.amount);
// //             addMode(b, sp.paymentMode, amt);
// //             splitSum += amt;
// //           }
// //           const shortfall = Number((r.amount - splitSum).toFixed(2));
// //           if (Math.abs(shortfall) > 0.01) b.unaccounted += shortfall;
// //         } else if (r.paymentMode) {
// //           addMode(b, r.paymentMode, r.amount);
// //         } else {
// //           b.other += r.amount;
// //         }
// //       }
// //       return b;
// //     };

// //     // NEW - online (app / Razorpay) recharges have no cashier. They used to
// //     // sit inside "Card recharges & new cards", so staff could not tell why
// //     // a card/UPI figure was higher than what the machines showed. They are
// //     // now their own source; nothing is added or lost - the recharge source
// //     // just loses exactly what the online source gains.
// //     const isOnline = (t: { cashierId?: string | null }) =>
// //       t.cashierId === null || t.cashierId === undefined;
// //     const storeRecharge = rev.rechargeTxs.filter((t) => !isOnline(t));
// //     const onlineRecharge = rev.rechargeTxs.filter((t) => isOnline(t));
// //     const toRow = (t: (typeof rev.rechargeTxs)[number]) => ({
// //       id: t.id,
// //       paymentMode: t.paymentMode,
// //       amount: parseFloat(t.finalAmount),
// //     });
// //     const onlineTotal = onlineRecharge.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );

// //     const [rechargeB, onlineB, reissueB, saleB] = await Promise.all([
// //       tally(storeRecharge.map(toRow)),
// //       tally(onlineRecharge.map(toRow)),
// //       tally(
// //         rev.reissueTxs.map((t) => ({
// //           id: t.id,
// //           paymentMode: t.paymentMode,
// //           amount: parseFloat(t.finalAmount),
// //         })),
// //       ),
// //       tally(
// //         rev.directSales.map((s) => ({
// //           id: s.id,
// //           paymentMode: s.paymentMode,
// //           amount: parseFloat(s.totalAmount),
// //         })),
// //       ),
// //     ]);

// //     // Packages sold WITHOUT a card have no wallet transaction and no
// //     // payment mode on record, so their money can only be shown as
// //     // "other". (Card-linked packages are already inside recharge.)
// //     const packageOnly = (rev.customerPackages as any[]).filter(
// //       (p) =>
// //         !(
// //           !!p.cardId &&
// //           (Number(p.amountPaid) > 0 ||
// //             Number(p.bonusCredited) > 0 ||
// //             Number(p.durationHours) > 0)
// //         ),
// //     );
// //     const packageB = newBucket();
// //     packageB.other = packageOnly.reduce(
// //       (sum, p) => sum + parseFloat(p.amountPaid),
// //       0,
// //     );

// //     // rev.bookingPayments already excludes voided parties (see
// //     // getRevenue), so this is the NET party money.
// //     const partyB = newBucket();
// //     for (const bp of rev.bookingPayments) {
// //       addMode(partyB, bp.tender, parseFloat(bp.amount));
// //     }

// //     const r2 = (n: number) => Number(n.toFixed(2));
// //     const mk = (
// //       key: string,
// //       label: string,
// //       count: number,
// //       amount: number,
// //       b: Bucket,
// //     ) => ({
// //       key,
// //       label,
// //       count,
// //       amount: r2(amount),
// //       cash: r2(b.cash),
// //       card: r2(b.card),
// //       upi: r2(b.upi),
// //       other: r2(b.other + b.unaccounted),
// //     });
// //     const sources = [
// //       mk(
// //         "recharge",
// //         "Card recharges & new cards",
// //         storeRecharge.length,
// //         rev.rechargeTotal - onlineTotal,
// //         rechargeB,
// //       ),
// //       mk(
// //         "online",
// //         "Online (app) payments",
// //         onlineRecharge.length,
// //         onlineTotal,
// //         onlineB,
// //       ),
// //       mk(
// //         "direct_sale",
// //         "Direct sales",
// //         rev.directSales.length,
// //         rev.saleTotal,
// //         saleB,
// //       ),
// //       mk(
// //         "reissue_fee",
// //         "Card reissue fees",
// //         rev.reissueTxs.length,
// //         rev.reissueTotal,
// //         reissueB,
// //       ),
// //       mk(
// //         "package_no_card",
// //         "Packages (no card)",
// //         packageOnly.length,
// //         rev.packageTotal,
// //         packageB,
// //       ),
// //       mk(
// //         "party",
// //         "Party payments",
// //         rev.bookingPayments.length,
// //         rev.bookingTotal,
// //         partyB,
// //       ),
// //     ].filter((x) => x.count > 0 || x.amount > 0);

// //     const all = [rechargeB, onlineB, reissueB, saleB, packageB, partyB];
// //     const sum = (k: keyof Bucket) => all.reduce((s, b) => s + b[k], 0);
// //     return {
// //       sources,
// //       tender: {
// //         cash: sum("cash"),
// //         card: sum("card"),
// //         upi: sum("upi"),
// //         other: sum("other"),
// //         unaccounted: sum("unaccounted"),
// //       },
// //       party: {
// //         total: r2(rev.bookingTotal),
// //         count: rev.bookingPayments.length,
// //         cash: r2(partyB.cash),
// //         card: r2(partyB.card),
// //         upi: r2(partyB.upi),
// //       },
// //       // NEW - online (app) money on its own, already inside tender above.
// //       online: {
// //         total: r2(onlineTotal),
// //         count: onlineRecharge.length,
// //         cash: r2(onlineB.cash),
// //         card: r2(onlineB.card),
// //         upi: r2(onlineB.upi),
// //       },
// //     };
// //   }

// //   // NEW - genuine Top Games, replacing the hardcoded `top_games: []`
// //   // placeholder that was never implemented. Groups "deduct" wallet
// //   // transactions (a device play) by device over the given range,
// //   // same pattern eod.service.ts already uses for its own Game Report.
// //   private async getTopGames(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //     limit = 5,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       type: "deduct",
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["deviceId", "finalAmount"],
// //     });
// //     if (txs.length === 0) return [];

// //     const deviceIds = [
// //       ...new Set(txs.map((t) => t.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({ where: { id: deviceIds } })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d.name]));

// //     const grouped = new Map<string, { playCount: number; revenue: number }>();
// //     for (const t of txs) {
// //       const key = t.deviceId ?? "unknown";
// //       const g = grouped.get(key) ?? { playCount: 0, revenue: 0 };
// //       g.playCount += 1;
// //       g.revenue += parseFloat(t.finalAmount);
// //       grouped.set(key, g);
// //     }

// //     return [...grouped.entries()]
// //       .map(([deviceId, g]) => ({
// //         id: deviceId,
// //         name: deviceMap.get(deviceId) ?? "Unknown device",
// //         playCount: g.playCount,
// //         revenue: Number(g.revenue.toFixed(2)),
// //       }))
// //       .sort((a, b) => b.revenue - a.revenue)
// //       .slice(0, limit);
// //   }

// //   // Highest lifetime-recharge customers this month, ranked - grouped
// //   // in memory the same way this whole service already handles
// //   // per-customer aggregation elsewhere, since a GROUP BY across the
// //   // card->customer join is more fragile than pulling the range and
// //   // summing here.
// //   private async getTopSpenders(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 10,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.gte]: startOfMonth() },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const txs = await WalletTransaction.findAll({
// //       where,
// //       attributes: ["cardId", "finalAmount"],
// //     });
// //     if (txs.length === 0) return [];

// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     const cards = await Card.findAll({ where: { id: cardIds } });
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const spendByCustomer = new Map<string, number>();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card?.customerId) continue;
// //       spendByCustomer.set(
// //         card.customerId,
// //         (spendByCustomer.get(card.customerId) ?? 0) + parseFloat(t.finalAmount),
// //       );
// //     }

// //     const ranked = [...spendByCustomer.entries()]
// //       .sort((a, b) => b[1] - a[1])
// //       .slice(0, limit);
// //     const topCustomerIds = ranked.map(([id]) => id);
// //     const customers = topCustomerIds.length
// //       ? await Customer.findAll({ where: { id: topCustomerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     return ranked.map(([customerId, amount]) => ({
// //       id: customerId,
// //       name: customerMap.get(customerId)?.name ?? "Unknown",
// //       phone: customerMap.get(customerId)?.phone ?? "—",
// //       totalSpentThisMonth: Number(amount.toFixed(2)),
// //     }));
// //   }

// //   // Next few scheduled bookings, soonest first.
// //   // FIXED - this only filtered by eventDate >= today, so a booking
// //   // earlier TODAY (e.g. an 11:30am party, checked at 2:40pm) stayed
// //   // in "upcoming" for the rest of the day even though it had already
// //   // happened. Genuinely "upcoming" means the event's full date+time
// //   // hasn't passed yet, not just that its calendar date is today or
// //   // later - so this now pulls a slightly wider pool from the DB
// //   // (today's date onward, same as before) and filters it down to
// //   // only events whose eventDate+startTime instant is still in the
// //   // future, before applying the real limit.
// //   private async getUpcomingBookings(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 5,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       eventDate: { [Op.gte]: istTodayISO() },
// //       status: { [Op.ne]: "cancelled" },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const bookings = await Booking.findAll({
// //       where,
// //       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
// //       order: [
// //         ["eventDate", "ASC"],
// //         ["startTime", "ASC"],
// //       ],
// //       // Fetch a wider pool than the final limit - today's already-past
// //       // bookings get filtered out below, so the DB limit alone could
// //       // otherwise hand back a page that's mostly (or entirely) stale
// //       // by the time it's filtered.
// //       limit: limit + 10,
// //     });

// //     const now = new Date();
// //     const stillUpcoming = bookings.filter((b: any) => {
// //       if (!b.eventDate) return true;
// //       const time = b.startTime
// //         ? String(b.startTime).length <= 5
// //           ? `${b.startTime}:00`
// //           : b.startTime
// //         : "23:59:59";
// //       const eventInstant = new Date(`${b.eventDate}T${time}+05:30`);
// //       return Number.isNaN(eventInstant.getTime()) || eventInstant >= now;
// //     });

// //     const locIds = [...new Set(stillUpcoming.map((b: any) => b.locationId))];
// //     const locs = locIds.length
// //       ? await Location.findAll({ where: { id: locIds } })
// //       : [];
// //     const locMap = new Map(locs.map((l) => [l.id, l.name]));

// //     return stillUpcoming.slice(0, limit).map((b: any) => ({
// //       id: b.id,
// //       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
// //       guestPhone: b.Customer?.phone ?? b.guestPhone ?? null,
// //       category: b.category,
// //       customCategory: b.customCategory,
// //       eventDate: b.eventDate,
// //       startTime: b.startTime,
// //       durationHours: b.durationHours,
// //       guestsAdults: b.guestsAdults ?? 0,
// //       guestsChildren: b.guestsChildren ?? 0,
// //       locationName: locMap.get(b.locationId) ?? "—",
// //       status: b.status,
// //     }));
// //   }

// //   // Which packages are actually selling this month, ranked by how
// //   // many times each was sold.
// //   private async getTopPackages(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 5,
// //   ) {
// //     const where: any = { tenantId, createdAt: { [Op.gte]: startOfMonth() } };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const assignments = await CustomerPackage.findAll({
// //       where,
// //       attributes: ["packageId", "amountPaid"],
// //     });
// //     if (assignments.length === 0) return [];

// //     const packageIds = [...new Set(assignments.map((a) => a.packageId))];
// //     const packages = await Package.findAll({ where: { id: packageIds } });
// //     const packageMap = new Map(packages.map((p) => [p.id, p]));

// //     const grouped = new Map<string, { count: number; revenue: number }>();
// //     for (const a of assignments) {
// //       const g = grouped.get(a.packageId) ?? { count: 0, revenue: 0 };
// //       g.count += 1;
// //       g.revenue += parseFloat(a.amountPaid);
// //       grouped.set(a.packageId, g);
// //     }

// //     return [...grouped.entries()]
// //       .map(([packageId, g]) => ({
// //         id: packageId,
// //         name: packageMap.get(packageId)?.name ?? "Unknown",
// //         type: packageMap.get(packageId)?.type ?? "other",
// //         salesCount: g.count,
// //         revenue: Number(g.revenue.toFixed(2)),
// //       }))
// //       .sort((a, b) => b.salesCount - a.salesCount)
// //       .slice(0, limit);
// //   }

// //   async getSuperAdminDashboard(
// //     creator: CreatorContext,
// //     selectedDate?: string,
// //     selectedLocationId?: string,
// //   ) {
// //     const locations = await Location.findAll({
// //       where: { tenantId: creator.tenantId, status: "active" },
// //     });

// //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// //     const monthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       undefined,
// //       startOfMonth(),
// //       new Date(),
// //     );
// //     const footfall = await this.getFootfall(
// //       creator.tenantId,
// //       undefined,
// //       dayStart,
// //       dayEnd,
// //     );

// //     const [activeCards, allActiveCardsForLiability] = await Promise.all([
// //       Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
// //       Card.findAll({
// //         where: { tenantId: creator.tenantId, status: "active" },
// //         attributes: ["mainBalance", "bonusBalance"],
// //       }),
// //     ]);
// //     const walletLiability = allActiveCardsForLiability.reduce(
// //       (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// //       0,
// //     );

// //     // 30-day revenue trend - one query per day would be 30 round
// //     // trips, so pull the whole window once and group in memory
// //     // instead. Now includes reissue fees too, same fix as getRevenue.
// //     const rangeStart = daysAgo(29);
// //     const rangeTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const rangeReissueTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "reissue_fee",
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const rangeSales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["totalAmount", "createdAt"],
// //     });
// //     const rangePackagesRaw = await CustomerPackage.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: [
// //         "amountPaid",
// //         "createdAt",
// //         "cardId",
// //         "bonusCredited",
// //         "durationHours",
// //       ],
// //     });
// //     // FIXED (Phase D3) - same double-count as getRevenue() above: a
// //     // card-linked package assignment with real value already has its
// //     // own WalletTransaction counted in rangeTxs, so including its
// //     // CustomerPackage.amountPaid here too would count it twice in
// //     // both the 30-day trend chart and the revenue-source breakdown
// //     // below.
// //     const rangePackages = rangePackagesRaw.filter((p: any) => {
// //       const alreadyCountedAsRecharge =
// //         !!p.cardId &&
// //         (Number(p.amountPaid) > 0 ||
// //           Number(p.bonusCredited) > 0 ||
// //           Number(p.durationHours) > 0);
// //       return !alreadyCountedAsRecharge;
// //     });
// //     const rangeBookingPayments = await BookingPayment.findAll({
// //       where: { createdAt: { [Op.gte]: rangeStart } },
// //       include: [
// //         {
// //           model: Booking,
// //           where: {
// //             tenantId: creator.tenantId,
// //             status: { [Op.ne]: "cancelled" },
// //           },
// //           attributes: [],
// //         },
// //       ],
// //       attributes: ["amount", "createdAt"],
// //     });
// //     const byDate = new Map<string, number>();
// //     for (let i = 0; i < 30; i++) {
// //       byDate.set(dateKey(daysAgo(29 - i)), 0);
// //     }
// //     for (const t of rangeTxs) {
// //       const key = dateKey(new Date(t.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     for (const t of rangeReissueTxs) {
// //       const key = dateKey(new Date(t.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     for (const s of rangeSales) {
// //       const key = dateKey(new Date(s.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
// //     }
// //     for (const p of rangePackages) {
// //       const key = dateKey(new Date(p.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(p.amountPaid));
// //     }
// //     for (const bp of rangeBookingPayments) {
// //       const key = dateKey(new Date(bp.createdAt));
// //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(bp.amount));
// //     }
// //     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
// //       date,
// //       revenue: Number(revenue.toFixed(2)),
// //     }));

// //     // Tenant-wide revenue source split, now genuinely 5 sources
// //     // (reissue fees added) instead of 4.
// //     const revenueBreakdown = {
// //       recharge: Number(
// //         rangeTxs
// //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       reissueFee: Number(
// //         rangeReissueTxs
// //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       directSale: Number(
// //         rangeSales
// //           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
// //           .toFixed(2),
// //       ),
// //       package: Number(
// //         rangePackages
// //           .reduce((sum, p) => sum + parseFloat(p.amountPaid), 0)
// //           .toFixed(2),
// //       ),
// //       booking: Number(
// //         rangeBookingPayments
// //           .reduce((sum, bp) => sum + parseFloat(bp.amount), 0)
// //           .toFixed(2),
// //       ),
// //     };

// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);

// //     const branchRows = await Promise.all(
// //       locations.map(async (loc) => {
// //         const [
// //           todayRev,
// //           monthRev,
// //           lastMonthRev,
// //           foot,
// //           monthTxs,
// //           vipCount,
// //           newCustomers,
// //           totalCustomers,
// //           branchCards,
// //           branchLowStock,
// //         ] = await Promise.all([
// //           this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
// //           this.getRevenue(
// //             creator.tenantId,
// //             [loc.id],
// //             startOfMonth(),
// //             new Date(),
// //           ),
// //           this.getRevenue(
// //             creator.tenantId,
// //             [loc.id],
// //             lastMonthStart,
// //             lastMonthEnd,
// //           ),
// //           this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
// //           WalletTransaction.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               type: "recharge",
// //               isReversed: false,
// //               createdAt: { [Op.gte]: startOfMonth() },
// //             },
// //           }),
// //           Customer.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               isVip: true,
// //             },
// //           }),
// //           Customer.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               createdAt: { [Op.gte]: startOfMonth() },
// //             },
// //           }),
// //           Customer.count({
// //             where: { tenantId: creator.tenantId, locationId: loc.id },
// //           }),
// //           Card.findAll({
// //             where: {
// //               tenantId: creator.tenantId,
// //               issuedLocationId: loc.id,
// //               status: "active",
// //             },
// //             attributes: ["mainBalance", "bonusBalance"],
// //           }),
// //           Prize.findAll({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               stock: { [Op.lte]: col("min_stock") } as any,
// //             },
// //           }),
// //         ]);

// //         const growthPct =
// //           lastMonthRev.total > 0
// //             ? Number(
// //                 (
// //                   ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
// //                   100
// //                 ).toFixed(1),
// //               )
// //             : null;

// //         const branchLiability = branchCards.reduce(
// //           (sum, c) =>
// //             sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// //           0,
// //         );

// //         return {
// //           id: loc.id,
// //           name: loc.name,
// //           revenue: Number(todayRev.total.toFixed(2)),
// //           monthRevenue: Number(monthRev.total.toFixed(2)),
// //           footfall: foot,
// //           avgTransaction:
// //             monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
// //           vipCustomers: vipCount,
// //           newCustomersThisMonth: newCustomers,
// //           totalCustomers,
// //           returningCustomers: Math.max(0, totalCustomers - newCustomers),
// //           activeCards: branchCards.length,
// //           walletLiability: Number(branchLiability.toFixed(2)),
// //           lowStockItems: branchLowStock.map((p) => ({
// //             id: p.id,
// //             name: p.name,
// //             stock: p.stock,
// //           })),
// //           growthPct,
// //           uptime: 0,
// //         };
// //       }),
// //     );

// //     let bestBranch = null;
// //     let worstBranch = null;
// //     if (branchRows.length > 1) {
// //       const sorted = [...branchRows].sort(
// //         (a, b) => b.monthRevenue - a.monthRevenue,
// //       );
// //       bestBranch = sorted[0];
// //       worstBranch = sorted[sorted.length - 1];
// //     }

// //     const alerts: { level: "danger" | "warning"; message: string }[] = [];
// //     const branchesWithLowStock = branchRows.filter(
// //       (b) => b.lowStockItems.length > 0,
// //     );
// //     if (branchesWithLowStock.length > 0) {
// //       const totalLowStockItems = branchesWithLowStock.reduce(
// //         (sum, b) => sum + b.lowStockItems.length,
// //         0,
// //       );
// //       alerts.push({
// //         level: "warning",
// //         message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
// //       });
// //     }
// //     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
// //     if (zeroRevenueBranches.length > 0) {
// //       alerts.push({
// //         level: "warning",
// //         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
// //       });
// //     }
// //     const decliningBranches = branchRows.filter(
// //       (b) => b.growthPct !== null && b.growthPct <= -15,
// //     );
// //     if (decliningBranches.length > 0) {
// //       alerts.push({
// //         level: "danger",
// //         message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
// //       });
// //     }

// //     const recentTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         ...(selectedDate
// //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// //           : {}),
// //       },
// //       order: [["createdAt", "DESC"]],
// //       limit: 25,
// //     });
// //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// //     const recentCards = recentCardIds.length
// //       ? await Card.findAll({ where: { id: recentCardIds } })
// //       : [];
// //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// //     const recentCustomerIds = [
// //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const recentCustomers = recentCustomerIds.length
// //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// //       : [];
// //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
// //     const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

// //     const recentActivity = recentTxs.map((t) => {
// //       const card = recentCardMap.get(t.cardId);
// //       const customer = card?.customerId
// //         ? recentCustomerMap.get(card.customerId)
// //         : null;
// //       return {
// //         id: t.id,
// //         createdAt: t.createdAt,
// //         amount: Number(t.finalAmount),
// //         customerName: customer?.name ?? "Unknown",
// //         branchName: recentLocationMap.get(t.locationId) ?? "—",
// //         paymentMode: t.paymentMode,
// //       };
// //     });

// //     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
// //     const [topSpenders, upcomingBookings, topPackages, topGames] =
// //       await Promise.all([
// //         this.getTopSpenders(creator.tenantId, widgetScope),
// //         this.getUpcomingBookings(creator.tenantId, widgetScope),
// //         this.getTopPackages(creator.tenantId, widgetScope),
// //         // NEW - genuinely real top games now, scoped the same way as
// //         // the other branch-filterable widgets above, for the
// //         // selected day's window.
// //         this.getTopGames(creator.tenantId, widgetScope, dayStart, dayEnd),
// //       ]);

// //     const deviceScopeWhere: any = { tenantId: creator.tenantId };
// //     if (selectedLocationId) deviceScopeWhere.locationId = selectedLocationId;
// //     else deviceScopeWhere.locationId = { [Op.in]: locations.map((l) => l.id) };
// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({ where: deviceScopeWhere }),
// //       Device.count({ where: { ...deviceScopeWhere, status: "active" } }),
// //     ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_month: monthRevenue.total.toFixed(2),
// //         branches: locations.length,
// //         footfall,
// //         cards: activeCards,
// //         wallet_liability: walletLiability.toFixed(2),
// //         total_customers: branchRows.reduce(
// //           (sum, b) => sum + b.totalCustomers,
// //           0,
// //         ),
// //         new_customers_this_month: branchRows.reduce(
// //           (sum, b) => sum + b.newCustomersThisMonth,
// //           0,
// //         ),
// //       },
// //       devices: { online: deviceActive, total: deviceTotal },
// //       revenue_series: revenueSeries,
// //       revenue_breakdown: revenueBreakdown,
// //       branch_rows: branchRows,
// //       best_branch: bestBranch,
// //       worst_branch: worstBranch,
// //       recent_activity: recentActivity,
// //       // FIXED - genuinely real data now, not a hardcoded placeholder.
// //       top_games: topGames,
// //       top_games_is_sample_data: false,
// //       alerts,
// //     };
// //   }

// //   async getStoreManagerDashboard(
// //     creator: CreatorContext,
// //     selectedDate?: string,
// //   ) {
// //     const locationIds = creator.locationIds;
// //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// //     const todayRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       dayStart,
// //       dayEnd,
// //     );
// //     const footfall = await this.getFootfall(
// //       creator.tenantId,
// //       locationIds,
// //       dayStart,
// //       dayEnd,
// //     );
// //     const collection = await this.getCollectionSummary(
// //       creator.tenantId,
// //       todayRevenue,
// //     );
// //     const tender = collection.tender;

// //     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
// //       Customer.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //         },
// //       }),
// //       Customer.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //           createdAt: { [Op.gte]: startOfMonth() },
// //         },
// //       }),
// //     ]);

// //     const redemptions = await Redemption.count({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //     });

// //     const dayTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //       attributes: ["finalAmount", "createdAt"],
// //     });
// //     const daySales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// //       },
// //       attributes: ["totalAmount", "createdAt"],
// //     });
// //     const byHour = new Map<string, number>();
// //     for (let h = 0; h < 24; h++) {
// //       byHour.set(String(h).padStart(2, "0") + ":00", 0);
// //     }
// //     for (const t of dayTxs) {
// //       // FIXED - hour-of-day now genuinely read in IST, not server
// //       // local time - same root cause as the day-boundary bug above.
// //       const hour =
// //         new Date(t.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     // NEW - party payments and reissue fees were missing from the hourly
// //     // chart, so its bars did not add up to Revenue.
// //     for (const bp of todayRevenue.bookingPayments) {
// //       const hour =
// //         new Date(bp.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(bp.amount));
// //     }
// //     for (const rt of todayRevenue.reissueTxs) {
// //       const hour =
// //         new Date(rt.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(rt.finalAmount));
// //     }
// //     for (const s of daySales) {
// //       const hour =
// //         new Date(s.createdAt)
// //           .toLocaleString("en-GB", {
// //             timeZone: "Asia/Kolkata",
// //             hour: "2-digit",
// //             hour12: false,
// //           })
// //           .padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
// //     }
// //     const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
// //       hour,
// //       revenue: Number(revenue.toFixed(2)),
// //     }));

// //     const lowStockPrizes = await Prize.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         stock: { [Op.lte]: col("min_stock") } as any,
// //       },
// //     });

// //     const recentTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         type: "recharge",
// //         isReversed: false,
// //         ...(selectedDate
// //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// //           : {}),
// //       },
// //       order: [["createdAt", "DESC"]],
// //       limit: 25,
// //     });
// //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// //     const recentCards = recentCardIds.length
// //       ? await Card.findAll({ where: { id: recentCardIds } })
// //       : [];
// //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// //     const recentCustomerIds = [
// //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const recentCustomers = recentCustomerIds.length
// //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// //       : [];
// //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

// //     const recentActivity = recentTxs.map((t) => {
// //       const card = recentCardMap.get(t.cardId);
// //       const customer = card?.customerId
// //         ? recentCustomerMap.get(card.customerId)
// //         : null;
// //       return {
// //         id: t.id,
// //         createdAt: t.createdAt,
// //         amount: Number(t.finalAmount),
// //         customerName: customer?.name ?? "Unknown",
// //         paymentMode: t.paymentMode,
// //       };
// //     });

// //     const [topSpenders, upcomingBookings, topPackages, topGames] =
// //       await Promise.all([
// //         this.getTopSpenders(creator.tenantId, locationIds),
// //         this.getUpcomingBookings(creator.tenantId, locationIds),
// //         this.getTopPackages(creator.tenantId, locationIds),
// //         // NEW - genuinely real top games for this branch's selected
// //         // day window, replacing the hardcoded empty array.
// //         this.getTopGames(creator.tenantId, locationIds, dayStart, dayEnd),
// //       ]);

// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //         },
// //       }),
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId: { [Op.in]: locationIds },
// //           status: "active",
// //         },
// //       }),
// //     ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_today: todayRevenue.total.toFixed(2),
// //         footfall,
// //         active_devices: deviceActive,
// //         device_total: deviceTotal,
// //         redemptions,
// //         total_customers: totalCustomers,
// //         new_customers_this_month: newCustomersThisMonth,
// //         returning_customers: Math.max(
// //           0,
// //           totalCustomers - newCustomersThisMonth,
// //         ),
// //         tender: {
// //           cash: tender.cash.toFixed(2),
// //           card: tender.card.toFixed(2),
// //           upi: tender.upi.toFixed(2),
// //           unaccounted: (tender.unaccounted ?? 0).toFixed(2),
// //           // NEW - money with no payment mode on record (packages sold
// //           // without a card). Zero on most days.
// //           other: (tender.other ?? 0).toFixed(2),
// //         },
// //         // NEW - where today's collection came from, each source with its
// //         // own cash / card / UPI split. Adds up to revenue_today.
// //         collection_sources: collection.sources,
// //         // NEW - party money on its own (already inside the tiles above).
// //         party: collection.party,
// //         online: collection.online, // NEW
// //       },
// //       hourly,
// //       // FIXED - genuinely real data now.
// //       top_games: topGames,
// //       top_games_is_sample_data: false,
// //       low_stock: lowStockPrizes.map((p) => ({
// //         id: p.id,
// //         name: p.name,
// //         stock: p.stock,
// //       })),
// //       recent_activity: recentActivity,
// //     };
// //   }

// //   async getAiInsights(creator: CreatorContext) {
// //     const insights: {
// //       title: string;
// //       detail: string;
// //       impact: "high" | "medium" | "low";
// //     }[] = [];

// //     const isSuper = creator.role === "tenant_super_admin";
// //     const locationIds = isSuper ? undefined : creator.locationIds;

// //     const monthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       startOfMonth(),
// //       new Date(),
// //     );
// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);
// //     const lastMonthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       lastMonthStart,
// //       lastMonthEnd,
// //     );

// //     if (lastMonthRevenue.total > 0) {
// //       const change =
// //         ((monthRevenue.total - lastMonthRevenue.total) /
// //           lastMonthRevenue.total) *
// //         100;
// //       if (Math.abs(change) >= 5) {
// //         insights.push({
// //           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
// //           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
// //           impact:
// //             change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
// //         });
// //       }
// //     }

// //     const prizeWhere: any = {
// //       tenantId: creator.tenantId,
// //       stock: { [Op.lte]: col("min_stock") } as any,
// //     };
// //     if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
// //     const lowStockCount = await Prize.count({ where: prizeWhere });
// //     if (lowStockCount > 0) {
// //       insights.push({
// //         title: "Prizes need restocking",
// //         detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
// //         impact: lowStockCount >= 5 ? "high" : "medium",
// //       });
// //     }

// //     if (insights.length === 0) {
// //       insights.push({
// //         title: "Nothing unusual to report",
// //         detail:
// //           "Revenue and stock levels look steady - no immediate action needed.",
// //         impact: "low",
// //       });
// //     }

// //     return { source: "heuristics", insights };
// //   }

// //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       locationId,
// //       // FIXED - this only ever matched "recharge", so a card reissue
// //       // fee (type: "reissue_fee") - real cash/card/upi genuinely
// //       // collected at this till - never showed up in the shift tiles
// //       // at all. Recharge/new-card-registration/package-sale all
// //       // already use type:"recharge" (confirmed in card.service.ts and
// //       // package.service.ts), so they were never the gap - reissue fee
// //       // was the one money-collecting type missing from this list.
// //       type: { [Op.in]: ["recharge", "reissue_fee"] },
// //       isReversed: false,
// //       createdAt: { [Op.gte]: startOfToday() },
// //     };
// //     const todayTxs = await WalletTransaction.findAll({ where });

// //     const byTender: Record<string, number> = {
// //       cash: 0,
// //       card: 0,
// //       upi: 0,
// //       unaccounted: 0,
// //     };
// //     const mixedTodayTxs = todayTxs.filter((t) => t.paymentMode === "MIXED");
// //     const todaySplitsByTxId = new Map<string, any[]>();
// //     if (mixedTodayTxs.length > 0) {
// //       const allSplits = await Promise.all(
// //         mixedTodayTxs.map((t) =>
// //           paymentSplitRepository.findByTransaction(creator.tenantId, t.id),
// //         ),
// //       );
// //       mixedTodayTxs.forEach((t, i) =>
// //         todaySplitsByTxId.set(t.id, allSplits[i]),
// //       );
// //     }
// //     // NEW - money that arrived through the app (no cashier). It stays
// //     // inside the totals below (it IS today's branch collection), but is
// //     // also counted on its own so the till can see how much of the Card /
// //     // UPI figure was never swiped or scanned at the counter.
// //     const online = { total: 0, count: 0, cash: 0, card: 0, upi: 0 };
// //     for (const t of todayTxs) {
// //       const amount = parseFloat(t.finalAmount);
// //       if (t.cashierId === null && t.type === "recharge") {
// //         online.total += amount;
// //         online.count += 1;
// //         const k = String(t.paymentMode ?? "").toLowerCase();
// //         if (k === "cash" || k === "card" || k === "upi") online[k] += amount;
// //       }
// //       if (t.paymentMode === "MIXED") {
// //         const splits = todaySplitsByTxId.get(t.id) ?? [];
// //         let splitSum = 0;
// //         for (const s of splits) {
// //           const key = s.paymentMode.toLowerCase();
// //           const splitAmount = parseFloat(s.amount);
// //           byTender[key] = (byTender[key] ?? 0) + splitAmount;
// //           splitSum += splitAmount;
// //         }
// //         const shortfall = Number((amount - splitSum).toFixed(2));
// //         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
// //       } else if (t.paymentMode) {
// //         const key = t.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + amount;
// //       }
// //     }
// //     // NEW - the shift used to be card recharges + reissue fees ONLY, so
// //     // a party payment or a direct sale taken at this till never showed up
// //     // in the Shift total, the Cash / Card / UPI tiles, the bill count or
// //     // "Today's activity". Both are now added, each as its own line.
// //     const todaySales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         createdAt: { [Op.gte]: startOfToday() },
// //       },
// //     });
// //     const mixedSales = todaySales.filter((s) => s.paymentMode === "MIXED");
// //     const saleSplitsById = new Map<string, any[]>();
// //     if (mixedSales.length > 0) {
// //       const allSplits = await Promise.all(
// //         mixedSales.map((s) =>
// //           paymentSplitRepository.findByTransaction(creator.tenantId, s.id),
// //         ),
// //       );
// //       mixedSales.forEach((s, i) => saleSplitsById.set(s.id, allSplits[i]));
// //     }
// //     let saleTotal = 0;
// //     for (const s of todaySales) {
// //       const amount = parseFloat(s.totalAmount);
// //       saleTotal += amount;
// //       if (s.paymentMode === "MIXED") {
// //         let splitSum = 0;
// //         for (const sp of saleSplitsById.get(s.id) ?? []) {
// //           const key = sp.paymentMode.toLowerCase();
// //           const splitAmount = parseFloat(sp.amount);
// //           byTender[key] = (byTender[key] ?? 0) + splitAmount;
// //           splitSum += splitAmount;
// //         }
// //         const shortfall = Number((amount - splitSum).toFixed(2));
// //         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
// //       } else if (s.paymentMode) {
// //         const key = s.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + amount;
// //       } else {
// //         byTender.unaccounted += amount;
// //       }
// //     }

// //     const party = await getPartyCollection({
// //       tenantId: creator.tenantId,
// //       locationIds: [locationId],
// //       from: startOfToday(),
// //       to: new Date(),
// //     });
// //     byTender.cash += party.byTender.cash;
// //     byTender.card += party.byTender.card;
// //     byTender.upi += party.byTender.upi;

// //     const total =
// //       byTender.cash + byTender.card + byTender.upi + byTender.unaccounted;

// //     // NEW - "what actually happened" breakdown for the StatusBar
// //     // Shift tile's dropdown, same spirit as the Card Categories stock
// //     // badge's per-category dropdown. Grouped by what the cashier did
// //     // (not raw tx type) so it reads like an activity log: how many
// //     // recharges/new cards, how many package sales, how many reissue
// //     // fees, and their rupee totals - independently tallyable against
// //     // the till, without a separate query (todayTxs is already in hand).
// //     const breakdownBuckets: Record<
// //       string,
// //       { label: string; count: number; amount: number }
// //     > = {
// //       recharge: { label: "Recharges & new cards", count: 0, amount: 0 },
// //       package: { label: "Package sales", count: 0, amount: 0 },
// //       reissue_fee: { label: "Card reissue fees", count: 0, amount: 0 },
// //       // NEW - app payments, split out of "Recharges & new cards".
// //       online: { label: "Online (app) payments", count: 0, amount: 0 },
// //       // NEW - the two lines that were missing from the shift.
// //       direct_sale: { label: "Direct sales", count: 0, amount: 0 },
// //       party: { label: "Party payments", count: 0, amount: 0 },
// //     };
// //     for (const t of todayTxs) {
// //       const amount = parseFloat(t.finalAmount);
// //       const bucketKey =
// //         t.type === "reissue_fee"
// //           ? "reissue_fee"
// //           : t.cashierId === null
// //             ? "online"
// //             : (t as any).packageId
// //               ? "package"
// //               : "recharge";
// //       breakdownBuckets[bucketKey].count += 1;
// //       breakdownBuckets[bucketKey].amount += amount;
// //     }
// //     breakdownBuckets.direct_sale.count = todaySales.length;
// //     breakdownBuckets.direct_sale.amount = saleTotal;
// //     breakdownBuckets.party.count = party.count;
// //     breakdownBuckets.party.amount = party.total;
// //     const breakdown: {
// //       key: string;
// //       label: string;
// //       count: number;
// //       amount: number;
// //       isRevenue: boolean;
// //     }[] = Object.entries(breakdownBuckets)
// //       .filter(([, v]) => v.count > 0)
// //       .map(([key, v]) => ({
// //         key,
// //         label: v.label,
// //         count: v.count,
// //         amount: Number(v.amount.toFixed(2)),
// //         isRevenue: true,
// //       }));

// //     // NEW - migrated legacy customers must never be counted as a sale
// //     // (type:"migration_credit", finalAmount:"0.00", no paymentMode -
// //     // by design, card.service.ts never lets this touch revenue), but
// //     // the cashier still asked to SEE it happened this shift. Queried
// //     // separately from `where` above (which only matches
// //     // recharge/reissue_fee) so it can never leak into cash/card/upi
// //     // or `total`. isRevenue:false tells the frontend to render this
// //     // bucket distinctly (e.g. grey, "not a sale") instead of as money
// //     // collected at the till.
// //     const migrationTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         type: "migration_credit",
// //         createdAt: { [Op.gte]: startOfToday() },
// //       },
// //       attributes: ["id", "amountMain", "amountBonus"],
// //     });
// //     if (migrationTxs.length > 0) {
// //       const migratedBalance = migrationTxs.reduce(
// //         (sum, t: any) =>
// //           sum +
// //           parseFloat(t.amountMain || "0") +
// //           parseFloat(t.amountBonus || "0"),
// //         0,
// //       );
// //       breakdown.push({
// //         key: "migration",
// //         label: "Customers migrated (not a sale)",
// //         count: migrationTxs.length,
// //         amount: Number(migratedBalance.toFixed(2)),
// //         isRevenue: false,
// //       });
// //     }

// //     const customersWithDob = await Customer.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId,
// //         dob: { [Op.ne]: null },
// //       },
// //       attributes: ["id", "name", "dob"],
// //     });

// //     const today = new Date();
// //     const in7Days = new Date();
// //     in7Days.setDate(in7Days.getDate() + 7);

// //     const upcomingBirthdays = customersWithDob
// //       .map((c) => {
// //         const dob = new Date(c.dob as any);
// //         let thisYearBday = new Date(
// //           today.getFullYear(),
// //           dob.getMonth(),
// //           dob.getDate(),
// //         );
// //         if (thisYearBday < today) {
// //           thisYearBday = new Date(
// //             today.getFullYear() + 1,
// //             dob.getMonth(),
// //             dob.getDate(),
// //           );
// //         }
// //         return { customer: c, thisYearBday };
// //       })
// //       .filter(({ thisYearBday }) => thisYearBday <= in7Days)
// //       .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
// //       .map(({ customer, thisYearBday }) => ({
// //         id: customer.id,
// //         customerId: customer.id,
// //         name: customer.name,
// //         date: thisYearBday.toLocaleDateString("en-IN", {
// //           day: "2-digit",
// //           month: "short",
// //         }),
// //       }));

// //     const [deviceTotal, deviceActive] = await Promise.all([
// //       Device.count({ where: { tenantId: creator.tenantId, locationId } }),
// //       Device.count({
// //         where: {
// //           tenantId: creator.tenantId,
// //           locationId,
// //           status: "active",
// //         },
// //       }),
// //     ]);

// //     // NEW - same "next few scheduled bookings" widget the admin/store
// //     // manager dashboards already show, scoped to just this one branch
// //     // (the till only cares about parties booked at its own location).
// //     // Reuses the existing getUpcomingBookings() helper, no new query
// //     // logic needed.
// //     const upcomingBookings = await this.getUpcomingBookings(creator.tenantId, [
// //       locationId,
// //     ]);

// //     return {
// //       shift: {
// //         total: Number(total.toFixed(2)),
// //         cash: Number(byTender.cash.toFixed(2)),
// //         card: Number(byTender.card.toFixed(2)),
// //         upi: Number(byTender.upi.toFixed(2)),
// //         unaccounted: Number((byTender.unaccounted ?? 0).toFixed(2)),
// //         // CHANGED - bills now include direct sales and party payments.
// //         count: todayTxs.length + todaySales.length + party.count,
// //         breakdown, // NEW - StatusBar's Shift dropdown reads this
// //         // NEW - party money on its own (already inside total / cash /
// //         // card / upi above), so the till can show it as a separate line.
// //         party: {
// //           total: party.total,
// //           count: party.count,
// //           cash: party.byTender.cash,
// //           card: party.byTender.card,
// //           upi: party.byTender.upi,
// //         },
// //         // NEW - app / online money (already inside total / card / upi).
// //         online: {
// //           total: Number(online.total.toFixed(2)),
// //           count: online.count,
// //           cash: Number(online.cash.toFixed(2)),
// //           card: Number(online.card.toFixed(2)),
// //           upi: Number(online.upi.toFixed(2)),
// //         },
// //       },
// //       devices: { online: deviceActive, total: deviceTotal },
// //       flagged: [],
// //       upcomingBirthdays,
// //       upcomingBookings,
// //     };
// //   }
// // }

// // export default new DashboardService();

// import { Op, col } from "sequelize";
// import WalletTransaction from "../db/models/walletTransaction";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import DirectSale from "../db/models/directSale";
// import Prize from "../db/models/prize";
// import Redemption from "../db/models/redemption";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import CustomerPackage from "../db/models/customerPackage";
// import Package from "../db/models/package";
// import Device from "../db/models/device";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import { getPartyCollection } from "./partyCollection.service";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // FIXED - the actual timezone bug. new Date().setHours(0,0,0,0)
// // genuinely computes midnight in the SERVER's local timezone - on
// // Railway that's UTC, not IST. "Today" was therefore starting at
// // 5:30am IST instead of midnight IST, so anything done between
// // midnight and 5:30am IST was silently attributed to "yesterday",
// // and the dashboard's "today" window didn't line up with what a
// // person in India genuinely means by "today." Every date boundary
// // below is now computed explicitly in Asia/Kolkata.
// function istTodayISO(): string {
//   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }
// function istDateKey(d: Date): string {
//   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }
// function istMidnightUTC(isoDate: string): Date {
//   // An IST calendar date's midnight, expressed as the correct UTC
//   // instant (IST is UTC+5:30, fixed offset, no DST).
//   return new Date(`${isoDate}T00:00:00+05:30`);
// }
// function startOfToday(): Date {
//   return istMidnightUTC(istTodayISO());
// }
// // Lets the dashboard show any single day, not just today. Passing no
// // date keeps the existing live behavior (end bound is "right now," so
// // today's numbers keep updating through the day) - a specific date
// // uses the full IST 00:00-23:59:59 window instead, since a past day
// // is never still "in progress."
// function dayBounds(dateStr?: string): [Date, Date] {
//   if (!dateStr) {
//     return [startOfToday(), new Date()];
//   }
//   const start = istMidnightUTC(dateStr);
//   const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
//   return [start, end];
// }
// function startOfMonth(): Date {
//   const iso = istTodayISO();
//   const [y, m] = iso.split("-");
//   return istMidnightUTC(`${y}-${m}-01`);
// }
// function daysAgo(n: number): Date {
//   const iso = istTodayISO();
//   const d = new Date(`${iso}T00:00:00+05:30`);
//   d.setUTCDate(d.getUTCDate() - n);
//   return istMidnightUTC(istDateKey(d));
// }
// function dateKey(d: Date) {
//   return istDateKey(d);
// }

// class DashboardService {
//   // Revenue across a set of locationIds (or every branch if
//   // undefined), between two dates - the one shared building block
//   // both dashboards' revenue numbers are built from, so "revenue"
//   // means exactly the same thing everywhere it appears.
//   private async getRevenue(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//   ) {
//     const rechargeWhere: any = {
//       tenantId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     // NEW - card reissue fees. These are WalletTransaction rows with
//     // type: "reissue_fee" - genuine money collected (a lost-card
//     // replacement fee), which eod.service.ts already counts toward
//     // its totals but this dashboard never queried for at all. This
//     // was the exact cause of the EOD-vs-Dashboard revenue mismatch
//     // reported.
//     // FIXED (Phase D3) - unlike rechargeWhere just above, this never
//     // filtered isReversed - a reversed card-reissue fee (the
//     // customer was refunded, the sale undone) still counted as real
//     // revenue here. Confirmed by reading the condition directly
//     // before fixing it.
//     const reissueWhere: any = {
//       tenantId,
//       type: "reissue_fee",
//       isReversed: false,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const saleWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const packageWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     // CHANGED - a payment on a CANCELLED booking (a voided party) is no
//     // longer counted as revenue. EOD's net figures already excluded it;
//     // the dashboard kept counting it, so the two disagreed.
//     // NEW - a cancelled booking whose advance was KEPT (forfeited) still counts.
//     const bookingWhere: any = {
//       tenantId,
//       [Op.or]: [
//         { status: { [Op.ne]: "cancelled" } },
//         { advanceForfeited: true },
//       ],
//     };
//     if (locationIds) {
//       rechargeWhere.locationId = { [Op.in]: locationIds };
//       reissueWhere.locationId = { [Op.in]: locationIds };
//       saleWhere.locationId = { [Op.in]: locationIds };
//       packageWhere.locationId = { [Op.in]: locationIds };
//       bookingWhere.locationId = { [Op.in]: locationIds };
//     }

//     const [
//       rechargeTxs,
//       reissueTxs,
//       directSales,
//       customerPackages,
//       bookingPayments,
//     ] = await Promise.all([
//       WalletTransaction.findAll({ where: rechargeWhere }),
//       WalletTransaction.findAll({ where: reissueWhere }),
//       DirectSale.findAll({ where: saleWhere }),
//       CustomerPackage.findAll({ where: packageWhere }),
//       BookingPayment.findAll({
//         where: { createdAt: { [Op.between]: [fromDate, toDate] } },
//         include: [{ model: Booking, where: bookingWhere, attributes: [] }],
//       }),
//     ]);

//     const rechargeTotal = rechargeTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const reissueTotal = reissueTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const saleTotal = directSales.reduce(
//       (sum, s) => sum + parseFloat(s.totalAmount),
//       0,
//     );
//     // FIXED (Phase D3) - the actual double-count, confirmed live
//     // against a real database before this fix: package.service.ts's
//     // assignPackage() creates BOTH a WalletTransaction (type:
//     // "recharge", counted in rechargeTotal above) AND a
//     // CustomerPackage row (amountPaid) for the SAME money, whenever a
//     // card is attached and there's a real price/bonus/duration to
//     // record. Summing CustomerPackage.amountPaid unconditionally
//     // meant every such package sale was counted TWICE - a Rs.2000
//     // package assignment made "revenue_today" read Rs.4000.
//     // excludedByWalletTx mirrors assignPackage()'s own condition for
//     // when it creates that WalletTransaction (cardId set AND genuine
//     // value to record) - those rows are skipped here since
//     // rechargeTotal already has them. A package assigned with no card
//     // (or a genuinely zero-value one) never got a WalletTransaction
//     // at all, so CustomerPackage.amountPaid remains its only record
//     // and is correctly still counted.
//     const packageTotal = customerPackages.reduce((sum, p: any) => {
//       const alreadyCountedAsRecharge =
//         !!p.cardId &&
//         (Number(p.amountPaid) > 0 ||
//           Number(p.bonusCredited) > 0 ||
//           Number(p.durationHours) > 0);
//       return alreadyCountedAsRecharge ? sum : sum + parseFloat(p.amountPaid);
//     }, 0);
//     const bookingTotal = bookingPayments.reduce(
//       (sum, p) => sum + parseFloat(p.amount),
//       0,
//     );

//     return {
//       total:
//         rechargeTotal + reissueTotal + saleTotal + packageTotal + bookingTotal,
//       rechargeTxs,
//       reissueTxs,
//       directSales,
//       customerPackages,
//       bookingPayments,
//       rechargeTotal,
//       reissueTotal,
//       saleTotal,
//       packageTotal,
//       bookingTotal,
//     };
//   }

//   // Distinct customers with any wallet activity in the range - the
//   // actual "footfall" metric, since a customer might tap in and be
//   // recharged/deducted multiple times in one visit and should only
//   // count once.
//   private async getFootfall(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//   ) {
//     const where: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };

//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["cardId"],
//     });
//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     if (cardIds.length === 0) return 0;

//     const cards = await Card.findAll({
//       where: { id: cardIds },
//       attributes: ["customerId"],
//     });
//     return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
//   }

//   // CHANGED - replaces getTenderBreakdown(). The old one only looked at
//   // card recharges (type "recharge"), so Cash / Card / UPI on the Branch
//   // Dashboard never included party payments, direct sales or reissue
//   // fees - while the Revenue tile above them did. That is why the tiles
//   // added up to less than Revenue ("92,100 vs 60,000").
//   //
//   // This slices the SAME revenue getRevenue() already computed, two
//   // ways at once:
//   //   - by SOURCE  (card recharges, direct sales, reissue fees,
//   //                 packages without a card, party payments)
//   //   - by TENDER  (cash / card / upi)
//   // so Cash + Card + UPI (+ other + unaccounted) always equals Revenue,
//   // and the manager can see exactly where each rupee came from.
//   private async getCollectionSummary(
//     tenantId: string,
//     rev: Awaited<ReturnType<DashboardService["getRevenue"]>>,
//   ) {
//     type Bucket = {
//       cash: number;
//       card: number;
//       upi: number;
//       other: number;
//       unaccounted: number;
//     };
//     const newBucket = (): Bucket => ({
//       cash: 0,
//       card: 0,
//       upi: 0,
//       other: 0,
//       unaccounted: 0,
//     });
//     const addMode = (b: Bucket, mode: string, amount: number) => {
//       const key = String(mode).toLowerCase();
//       if (key === "cash" || key === "card" || key === "upi") b[key] += amount;
//       else b.other += amount;
//     };

//     // One walker for "rows that carry a paymentMode (or MIXED + split
//     // rows)" - wallet transactions and direct sales both fit.
//     const tally = async (
//       rows: { id: string; paymentMode: any; amount: number }[],
//     ) => {
//       const b = newBucket();
//       const mixed = rows.filter((r) => r.paymentMode === "MIXED");
//       const splitsById = new Map<string, any[]>();
//       if (mixed.length > 0) {
//         const all = await Promise.all(
//           mixed.map((r) =>
//             paymentSplitRepository.findByTransaction(tenantId, r.id),
//           ),
//         );
//         mixed.forEach((r, i) => splitsById.set(r.id, all[i]));
//       }
//       for (const r of rows) {
//         if (r.paymentMode === "MIXED") {
//           let splitSum = 0;
//           for (const sp of splitsById.get(r.id) ?? []) {
//             const amt = parseFloat(sp.amount);
//             addMode(b, sp.paymentMode, amt);
//             splitSum += amt;
//           }
//           const shortfall = Number((r.amount - splitSum).toFixed(2));
//           if (Math.abs(shortfall) > 0.01) b.unaccounted += shortfall;
//         } else if (r.paymentMode) {
//           addMode(b, r.paymentMode, r.amount);
//         } else {
//           b.other += r.amount;
//         }
//       }
//       return b;
//     };

//     // NEW - online (app / Razorpay) recharges have no cashier. They used to
//     // sit inside "Card recharges & new cards", so staff could not tell why
//     // a card/UPI figure was higher than what the machines showed. They are
//     // now their own source; nothing is added or lost - the recharge source
//     // just loses exactly what the online source gains.
//     const isOnline = (t: { cashierId?: string | null }) =>
//       t.cashierId === null || t.cashierId === undefined;
//     const storeRecharge = rev.rechargeTxs.filter((t) => !isOnline(t));
//     const onlineRecharge = rev.rechargeTxs.filter((t) => isOnline(t));
//     const toRow = (t: (typeof rev.rechargeTxs)[number]) => ({
//       id: t.id,
//       paymentMode: t.paymentMode,
//       amount: parseFloat(t.finalAmount),
//     });
//     const onlineTotal = onlineRecharge.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );

//     const [rechargeB, onlineB, reissueB, saleB] = await Promise.all([
//       tally(storeRecharge.map(toRow)),
//       tally(onlineRecharge.map(toRow)),
//       tally(
//         rev.reissueTxs.map((t) => ({
//           id: t.id,
//           paymentMode: t.paymentMode,
//           amount: parseFloat(t.finalAmount),
//         })),
//       ),
//       tally(
//         rev.directSales.map((s) => ({
//           id: s.id,
//           paymentMode: s.paymentMode,
//           amount: parseFloat(s.totalAmount),
//         })),
//       ),
//     ]);

//     // Packages sold WITHOUT a card have no wallet transaction and no
//     // payment mode on record, so their money can only be shown as
//     // "other". (Card-linked packages are already inside recharge.)
//     const packageOnly = (rev.customerPackages as any[]).filter(
//       (p) =>
//         !(
//           !!p.cardId &&
//           (Number(p.amountPaid) > 0 ||
//             Number(p.bonusCredited) > 0 ||
//             Number(p.durationHours) > 0)
//         ),
//     );
//     const packageB = newBucket();
//     packageB.other = packageOnly.reduce(
//       (sum, p) => sum + parseFloat(p.amountPaid),
//       0,
//     );

//     // rev.bookingPayments already excludes voided parties (see
//     // getRevenue), so this is the NET party money.
//     const partyB = newBucket();
//     for (const bp of rev.bookingPayments) {
//       addMode(partyB, bp.tender, parseFloat(bp.amount));
//     }

//     const r2 = (n: number) => Number(n.toFixed(2));
//     const mk = (
//       key: string,
//       label: string,
//       count: number,
//       amount: number,
//       b: Bucket,
//     ) => ({
//       key,
//       label,
//       count,
//       amount: r2(amount),
//       cash: r2(b.cash),
//       card: r2(b.card),
//       upi: r2(b.upi),
//       other: r2(b.other + b.unaccounted),
//     });
//     const sources = [
//       mk(
//         "recharge",
//         "Card recharges & new cards",
//         storeRecharge.length,
//         rev.rechargeTotal - onlineTotal,
//         rechargeB,
//       ),
//       mk(
//         "online",
//         "Online (app) payments",
//         onlineRecharge.length,
//         onlineTotal,
//         onlineB,
//       ),
//       mk(
//         "direct_sale",
//         "Direct sales",
//         rev.directSales.length,
//         rev.saleTotal,
//         saleB,
//       ),
//       mk(
//         "reissue_fee",
//         "Card reissue fees",
//         rev.reissueTxs.length,
//         rev.reissueTotal,
//         reissueB,
//       ),
//       mk(
//         "package_no_card",
//         "Packages (no card)",
//         packageOnly.length,
//         rev.packageTotal,
//         packageB,
//       ),
//       mk(
//         "party",
//         "Party payments",
//         rev.bookingPayments.length,
//         rev.bookingTotal,
//         partyB,
//       ),
//     ].filter((x) => x.count > 0 || x.amount > 0);

//     const all = [rechargeB, onlineB, reissueB, saleB, packageB, partyB];
//     const sum = (k: keyof Bucket) => all.reduce((s, b) => s + b[k], 0);
//     return {
//       sources,
//       tender: {
//         cash: sum("cash"),
//         card: sum("card"),
//         upi: sum("upi"),
//         other: sum("other"),
//         unaccounted: sum("unaccounted"),
//       },
//       party: {
//         total: r2(rev.bookingTotal),
//         count: rev.bookingPayments.length,
//         cash: r2(partyB.cash),
//         card: r2(partyB.card),
//         upi: r2(partyB.upi),
//       },
//       // NEW - online (app) money on its own, already inside tender above.
//       online: {
//         total: r2(onlineTotal),
//         count: onlineRecharge.length,
//         cash: r2(onlineB.cash),
//         card: r2(onlineB.card),
//         upi: r2(onlineB.upi),
//       },
//     };
//   }

//   // NEW - genuine Top Games, replacing the hardcoded `top_games: []`
//   // placeholder that was never implemented. Groups "deduct" wallet
//   // transactions (a device play) by device over the given range,
//   // same pattern eod.service.ts already uses for its own Game Report.
//   private async getTopGames(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//     limit = 5,
//   ) {
//     const where: any = {
//       tenantId,
//       type: "deduct",
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };

//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["deviceId", "finalAmount"],
//     });
//     if (txs.length === 0) return [];

//     const deviceIds = [
//       ...new Set(txs.map((t) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({ where: { id: deviceIds } })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d.name]));

//     const grouped = new Map<string, { playCount: number; revenue: number }>();
//     for (const t of txs) {
//       const key = t.deviceId ?? "unknown";
//       const g = grouped.get(key) ?? { playCount: 0, revenue: 0 };
//       g.playCount += 1;
//       g.revenue += parseFloat(t.finalAmount);
//       grouped.set(key, g);
//     }

//     return [...grouped.entries()]
//       .map(([deviceId, g]) => ({
//         id: deviceId,
//         name: deviceMap.get(deviceId) ?? "Unknown device",
//         playCount: g.playCount,
//         revenue: Number(g.revenue.toFixed(2)),
//       }))
//       .sort((a, b) => b.revenue - a.revenue)
//       .slice(0, limit);
//   }

//   // Highest lifetime-recharge customers this month, ranked - grouped
//   // in memory the same way this whole service already handles
//   // per-customer aggregation elsewhere, since a GROUP BY across the
//   // card->customer join is more fragile than pulling the range and
//   // summing here.
//   private async getTopSpenders(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 10,
//   ) {
//     const where: any = {
//       tenantId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.gte]: startOfMonth() },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["cardId", "finalAmount"],
//     });
//     if (txs.length === 0) return [];

//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     const cards = await Card.findAll({ where: { id: cardIds } });
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const spendByCustomer = new Map<string, number>();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (!card?.customerId) continue;
//       spendByCustomer.set(
//         card.customerId,
//         (spendByCustomer.get(card.customerId) ?? 0) + parseFloat(t.finalAmount),
//       );
//     }

//     const ranked = [...spendByCustomer.entries()]
//       .sort((a, b) => b[1] - a[1])
//       .slice(0, limit);
//     const topCustomerIds = ranked.map(([id]) => id);
//     const customers = topCustomerIds.length
//       ? await Customer.findAll({ where: { id: topCustomerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     return ranked.map(([customerId, amount]) => ({
//       id: customerId,
//       name: customerMap.get(customerId)?.name ?? "Unknown",
//       phone: customerMap.get(customerId)?.phone ?? "—",
//       totalSpentThisMonth: Number(amount.toFixed(2)),
//     }));
//   }

//   // Next few scheduled bookings, soonest first.
//   // FIXED - this only filtered by eventDate >= today, so a booking
//   // earlier TODAY (e.g. an 11:30am party, checked at 2:40pm) stayed
//   // in "upcoming" for the rest of the day even though it had already
//   // happened. Genuinely "upcoming" means the event's full date+time
//   // hasn't passed yet, not just that its calendar date is today or
//   // later - so this now pulls a slightly wider pool from the DB
//   // (today's date onward, same as before) and filters it down to
//   // only events whose eventDate+startTime instant is still in the
//   // future, before applying the real limit.
//   private async getUpcomingBookings(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 5,
//   ) {
//     const where: any = {
//       tenantId,
//       eventDate: { [Op.gte]: istTodayISO() },
//       status: { [Op.ne]: "cancelled" },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const bookings = await Booking.findAll({
//       where,
//       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
//       order: [
//         ["eventDate", "ASC"],
//         ["startTime", "ASC"],
//       ],
//       // Fetch a wider pool than the final limit - today's already-past
//       // bookings get filtered out below, so the DB limit alone could
//       // otherwise hand back a page that's mostly (or entirely) stale
//       // by the time it's filtered.
//       limit: limit + 10,
//     });

//     const now = new Date();
//     const stillUpcoming = bookings.filter((b: any) => {
//       if (!b.eventDate) return true;
//       const time = b.startTime
//         ? String(b.startTime).length <= 5
//           ? `${b.startTime}:00`
//           : b.startTime
//         : "23:59:59";
//       const eventInstant = new Date(`${b.eventDate}T${time}+05:30`);
//       return Number.isNaN(eventInstant.getTime()) || eventInstant >= now;
//     });

//     const locIds = [...new Set(stillUpcoming.map((b: any) => b.locationId))];
//     const locs = locIds.length
//       ? await Location.findAll({ where: { id: locIds } })
//       : [];
//     const locMap = new Map(locs.map((l) => [l.id, l.name]));

//     return stillUpcoming.slice(0, limit).map((b: any) => ({
//       id: b.id,
//       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
//       guestPhone: b.Customer?.phone ?? b.guestPhone ?? null,
//       category: b.category,
//       customCategory: b.customCategory,
//       eventDate: b.eventDate,
//       startTime: b.startTime,
//       durationHours: b.durationHours,
//       guestsAdults: b.guestsAdults ?? 0,
//       guestsChildren: b.guestsChildren ?? 0,
//       locationName: locMap.get(b.locationId) ?? "—",
//       status: b.status,
//     }));
//   }

//   // Which packages are actually selling this month, ranked by how
//   // many times each was sold.
//   private async getTopPackages(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 5,
//   ) {
//     const where: any = { tenantId, createdAt: { [Op.gte]: startOfMonth() } };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const assignments = await CustomerPackage.findAll({
//       where,
//       attributes: ["packageId", "amountPaid"],
//     });
//     if (assignments.length === 0) return [];

//     const packageIds = [...new Set(assignments.map((a) => a.packageId))];
//     const packages = await Package.findAll({ where: { id: packageIds } });
//     const packageMap = new Map(packages.map((p) => [p.id, p]));

//     const grouped = new Map<string, { count: number; revenue: number }>();
//     for (const a of assignments) {
//       const g = grouped.get(a.packageId) ?? { count: 0, revenue: 0 };
//       g.count += 1;
//       g.revenue += parseFloat(a.amountPaid);
//       grouped.set(a.packageId, g);
//     }

//     return [...grouped.entries()]
//       .map(([packageId, g]) => ({
//         id: packageId,
//         name: packageMap.get(packageId)?.name ?? "Unknown",
//         type: packageMap.get(packageId)?.type ?? "other",
//         salesCount: g.count,
//         revenue: Number(g.revenue.toFixed(2)),
//       }))
//       .sort((a, b) => b.salesCount - a.salesCount)
//       .slice(0, limit);
//   }

//   async getSuperAdminDashboard(
//     creator: CreatorContext,
//     selectedDate?: string,
//     selectedLocationId?: string,
//   ) {
//     const locations = await Location.findAll({
//       where: { tenantId: creator.tenantId, status: "active" },
//     });

//     const [dayStart, dayEnd] = dayBounds(selectedDate);

//     const monthRevenue = await this.getRevenue(
//       creator.tenantId,
//       undefined,
//       startOfMonth(),
//       new Date(),
//     );
//     const footfall = await this.getFootfall(
//       creator.tenantId,
//       undefined,
//       dayStart,
//       dayEnd,
//     );

//     const [activeCards, allActiveCardsForLiability] = await Promise.all([
//       Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
//       Card.findAll({
//         where: { tenantId: creator.tenantId, status: "active" },
//         attributes: ["mainBalance", "bonusBalance"],
//       }),
//     ]);
//     const walletLiability = allActiveCardsForLiability.reduce(
//       (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
//       0,
//     );

//     // 30-day revenue trend - one query per day would be 30 round
//     // trips, so pull the whole window once and group in memory
//     // instead. Now includes reissue fees too, same fix as getRevenue.
//     const rangeStart = daysAgo(29);
//     const rangeTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const rangeReissueTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "reissue_fee",
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const rangeSales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const rangePackagesRaw = await CustomerPackage.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: [
//         "amountPaid",
//         "createdAt",
//         "cardId",
//         "bonusCredited",
//         "durationHours",
//       ],
//     });
//     // FIXED (Phase D3) - same double-count as getRevenue() above: a
//     // card-linked package assignment with real value already has its
//     // own WalletTransaction counted in rangeTxs, so including its
//     // CustomerPackage.amountPaid here too would count it twice in
//     // both the 30-day trend chart and the revenue-source breakdown
//     // below.
//     const rangePackages = rangePackagesRaw.filter((p: any) => {
//       const alreadyCountedAsRecharge =
//         !!p.cardId &&
//         (Number(p.amountPaid) > 0 ||
//           Number(p.bonusCredited) > 0 ||
//           Number(p.durationHours) > 0);
//       return !alreadyCountedAsRecharge;
//     });
//     const rangeBookingPayments = await BookingPayment.findAll({
//       where: { createdAt: { [Op.gte]: rangeStart } },
//       include: [
//         {
//           model: Booking,
//           where: {
//             tenantId: creator.tenantId,
//             [Op.or]: [
//               { status: { [Op.ne]: "cancelled" } },
//               { advanceForfeited: true },
//             ],
//           },
//           attributes: [],
//         },
//       ],
//       attributes: ["amount", "createdAt"],
//     });
//     const byDate = new Map<string, number>();
//     for (let i = 0; i < 30; i++) {
//       byDate.set(dateKey(daysAgo(29 - i)), 0);
//     }
//     for (const t of rangeTxs) {
//       const key = dateKey(new Date(t.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const t of rangeReissueTxs) {
//       const key = dateKey(new Date(t.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const s of rangeSales) {
//       const key = dateKey(new Date(s.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
//     }
//     for (const p of rangePackages) {
//       const key = dateKey(new Date(p.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(p.amountPaid));
//     }
//     for (const bp of rangeBookingPayments) {
//       const key = dateKey(new Date(bp.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(bp.amount));
//     }
//     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
//       date,
//       revenue: Number(revenue.toFixed(2)),
//     }));

//     // Tenant-wide revenue source split, now genuinely 5 sources
//     // (reissue fees added) instead of 4.
//     const revenueBreakdown = {
//       recharge: Number(
//         rangeTxs
//           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
//           .toFixed(2),
//       ),
//       reissueFee: Number(
//         rangeReissueTxs
//           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
//           .toFixed(2),
//       ),
//       directSale: Number(
//         rangeSales
//           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
//           .toFixed(2),
//       ),
//       package: Number(
//         rangePackages
//           .reduce((sum, p) => sum + parseFloat(p.amountPaid), 0)
//           .toFixed(2),
//       ),
//       booking: Number(
//         rangeBookingPayments
//           .reduce((sum, bp) => sum + parseFloat(bp.amount), 0)
//           .toFixed(2),
//       ),
//     };

//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);

//     const branchRows = await Promise.all(
//       locations.map(async (loc) => {
//         const [
//           todayRev,
//           monthRev,
//           lastMonthRev,
//           foot,
//           monthTxs,
//           vipCount,
//           newCustomers,
//           totalCustomers,
//           branchCards,
//           branchLowStock,
//         ] = await Promise.all([
//           this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
//           this.getRevenue(
//             creator.tenantId,
//             [loc.id],
//             startOfMonth(),
//             new Date(),
//           ),
//           this.getRevenue(
//             creator.tenantId,
//             [loc.id],
//             lastMonthStart,
//             lastMonthEnd,
//           ),
//           this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
//           WalletTransaction.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               type: "recharge",
//               isReversed: false,
//               createdAt: { [Op.gte]: startOfMonth() },
//             },
//           }),
//           Customer.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               isVip: true,
//             },
//           }),
//           Customer.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               createdAt: { [Op.gte]: startOfMonth() },
//             },
//           }),
//           Customer.count({
//             where: { tenantId: creator.tenantId, locationId: loc.id },
//           }),
//           Card.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               issuedLocationId: loc.id,
//               status: "active",
//             },
//             attributes: ["mainBalance", "bonusBalance"],
//           }),
//           Prize.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               stock: { [Op.lte]: col("min_stock") } as any,
//             },
//           }),
//         ]);

//         const growthPct =
//           lastMonthRev.total > 0
//             ? Number(
//                 (
//                   ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
//                   100
//                 ).toFixed(1),
//               )
//             : null;

//         const branchLiability = branchCards.reduce(
//           (sum, c) =>
//             sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
//           0,
//         );

//         return {
//           id: loc.id,
//           name: loc.name,
//           revenue: Number(todayRev.total.toFixed(2)),
//           monthRevenue: Number(monthRev.total.toFixed(2)),
//           footfall: foot,
//           avgTransaction:
//             monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
//           vipCustomers: vipCount,
//           newCustomersThisMonth: newCustomers,
//           totalCustomers,
//           returningCustomers: Math.max(0, totalCustomers - newCustomers),
//           activeCards: branchCards.length,
//           walletLiability: Number(branchLiability.toFixed(2)),
//           lowStockItems: branchLowStock.map((p) => ({
//             id: p.id,
//             name: p.name,
//             stock: p.stock,
//           })),
//           growthPct,
//           uptime: 0,
//         };
//       }),
//     );

//     let bestBranch = null;
//     let worstBranch = null;
//     if (branchRows.length > 1) {
//       const sorted = [...branchRows].sort(
//         (a, b) => b.monthRevenue - a.monthRevenue,
//       );
//       bestBranch = sorted[0];
//       worstBranch = sorted[sorted.length - 1];
//     }

//     const alerts: { level: "danger" | "warning"; message: string }[] = [];
//     const branchesWithLowStock = branchRows.filter(
//       (b) => b.lowStockItems.length > 0,
//     );
//     if (branchesWithLowStock.length > 0) {
//       const totalLowStockItems = branchesWithLowStock.reduce(
//         (sum, b) => sum + b.lowStockItems.length,
//         0,
//       );
//       alerts.push({
//         level: "warning",
//         message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
//       });
//     }
//     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
//     if (zeroRevenueBranches.length > 0) {
//       alerts.push({
//         level: "warning",
//         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
//       });
//     }
//     const decliningBranches = branchRows.filter(
//       (b) => b.growthPct !== null && b.growthPct <= -15,
//     );
//     if (decliningBranches.length > 0) {
//       alerts.push({
//         level: "danger",
//         message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
//       });
//     }

//     const recentTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         ...(selectedDate
//           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
//           : {}),
//       },
//       order: [["createdAt", "DESC"]],
//       limit: 25,
//     });
//     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
//     const recentCards = recentCardIds.length
//       ? await Card.findAll({ where: { id: recentCardIds } })
//       : [];
//     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
//     const recentCustomerIds = [
//       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const recentCustomers = recentCustomerIds.length
//       ? await Customer.findAll({ where: { id: recentCustomerIds } })
//       : [];
//     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
//     const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

//     const recentActivity = recentTxs.map((t) => {
//       const card = recentCardMap.get(t.cardId);
//       const customer = card?.customerId
//         ? recentCustomerMap.get(card.customerId)
//         : null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: Number(t.finalAmount),
//         customerName: customer?.name ?? "Unknown",
//         branchName: recentLocationMap.get(t.locationId) ?? "—",
//         paymentMode: t.paymentMode,
//       };
//     });

//     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
//     const [topSpenders, upcomingBookings, topPackages, topGames] =
//       await Promise.all([
//         this.getTopSpenders(creator.tenantId, widgetScope),
//         this.getUpcomingBookings(creator.tenantId, widgetScope),
//         this.getTopPackages(creator.tenantId, widgetScope),
//         // NEW - genuinely real top games now, scoped the same way as
//         // the other branch-filterable widgets above, for the
//         // selected day's window.
//         this.getTopGames(creator.tenantId, widgetScope, dayStart, dayEnd),
//       ]);

//     const deviceScopeWhere: any = { tenantId: creator.tenantId };
//     if (selectedLocationId) deviceScopeWhere.locationId = selectedLocationId;
//     else deviceScopeWhere.locationId = { [Op.in]: locations.map((l) => l.id) };
//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({ where: deviceScopeWhere }),
//       Device.count({ where: { ...deviceScopeWhere, status: "active" } }),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_month: monthRevenue.total.toFixed(2),
//         branches: locations.length,
//         footfall,
//         cards: activeCards,
//         wallet_liability: walletLiability.toFixed(2),
//         total_customers: branchRows.reduce(
//           (sum, b) => sum + b.totalCustomers,
//           0,
//         ),
//         new_customers_this_month: branchRows.reduce(
//           (sum, b) => sum + b.newCustomersThisMonth,
//           0,
//         ),
//       },
//       devices: { online: deviceActive, total: deviceTotal },
//       revenue_series: revenueSeries,
//       revenue_breakdown: revenueBreakdown,
//       branch_rows: branchRows,
//       best_branch: bestBranch,
//       worst_branch: worstBranch,
//       recent_activity: recentActivity,
//       // FIXED - genuinely real data now, not a hardcoded placeholder.
//       top_games: topGames,
//       top_games_is_sample_data: false,
//       alerts,
//     };
//   }

//   async getStoreManagerDashboard(
//     creator: CreatorContext,
//     selectedDate?: string,
//   ) {
//     const locationIds = creator.locationIds;
//     const [dayStart, dayEnd] = dayBounds(selectedDate);

//     const todayRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       dayStart,
//       dayEnd,
//     );
//     const footfall = await this.getFootfall(
//       creator.tenantId,
//       locationIds,
//       dayStart,
//       dayEnd,
//     );
//     const collection = await this.getCollectionSummary(
//       creator.tenantId,
//       todayRevenue,
//     );
//     const tender = collection.tender;

//     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
//       Customer.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//         },
//       }),
//       Customer.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//           createdAt: { [Op.gte]: startOfMonth() },
//         },
//       }),
//     ]);

//     const redemptions = await Redemption.count({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//     });

//     const dayTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const daySales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const byHour = new Map<string, number>();
//     for (let h = 0; h < 24; h++) {
//       byHour.set(String(h).padStart(2, "0") + ":00", 0);
//     }
//     for (const t of dayTxs) {
//       // FIXED - hour-of-day now genuinely read in IST, not server
//       // local time - same root cause as the day-boundary bug above.
//       const hour =
//         new Date(t.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
//     }
//     // NEW - party payments and reissue fees were missing from the hourly
//     // chart, so its bars did not add up to Revenue.
//     for (const bp of todayRevenue.bookingPayments) {
//       const hour =
//         new Date(bp.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(bp.amount));
//     }
//     for (const rt of todayRevenue.reissueTxs) {
//       const hour =
//         new Date(rt.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(rt.finalAmount));
//     }
//     for (const s of daySales) {
//       const hour =
//         new Date(s.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
//     }
//     const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
//       hour,
//       revenue: Number(revenue.toFixed(2)),
//     }));

//     const lowStockPrizes = await Prize.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         stock: { [Op.lte]: col("min_stock") } as any,
//       },
//     });

//     const recentTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         type: "recharge",
//         isReversed: false,
//         ...(selectedDate
//           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
//           : {}),
//       },
//       order: [["createdAt", "DESC"]],
//       limit: 25,
//     });
//     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
//     const recentCards = recentCardIds.length
//       ? await Card.findAll({ where: { id: recentCardIds } })
//       : [];
//     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
//     const recentCustomerIds = [
//       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const recentCustomers = recentCustomerIds.length
//       ? await Customer.findAll({ where: { id: recentCustomerIds } })
//       : [];
//     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

//     const recentActivity = recentTxs.map((t) => {
//       const card = recentCardMap.get(t.cardId);
//       const customer = card?.customerId
//         ? recentCustomerMap.get(card.customerId)
//         : null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: Number(t.finalAmount),
//         customerName: customer?.name ?? "Unknown",
//         paymentMode: t.paymentMode,
//       };
//     });

//     const [topSpenders, upcomingBookings, topPackages, topGames] =
//       await Promise.all([
//         this.getTopSpenders(creator.tenantId, locationIds),
//         this.getUpcomingBookings(creator.tenantId, locationIds),
//         this.getTopPackages(creator.tenantId, locationIds),
//         // NEW - genuinely real top games for this branch's selected
//         // day window, replacing the hardcoded empty array.
//         this.getTopGames(creator.tenantId, locationIds, dayStart, dayEnd),
//       ]);

//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//         },
//       }),
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//           status: "active",
//         },
//       }),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_today: todayRevenue.total.toFixed(2),
//         footfall,
//         active_devices: deviceActive,
//         device_total: deviceTotal,
//         redemptions,
//         total_customers: totalCustomers,
//         new_customers_this_month: newCustomersThisMonth,
//         returning_customers: Math.max(
//           0,
//           totalCustomers - newCustomersThisMonth,
//         ),
//         tender: {
//           cash: tender.cash.toFixed(2),
//           card: tender.card.toFixed(2),
//           upi: tender.upi.toFixed(2),
//           unaccounted: (tender.unaccounted ?? 0).toFixed(2),
//           // NEW - money with no payment mode on record (packages sold
//           // without a card). Zero on most days.
//           other: (tender.other ?? 0).toFixed(2),
//         },
//         // NEW - where today's collection came from, each source with its
//         // own cash / card / UPI split. Adds up to revenue_today.
//         collection_sources: collection.sources,
//         // NEW - party money on its own (already inside the tiles above).
//         party: collection.party,
//         online: collection.online, // NEW
//       },
//       hourly,
//       // FIXED - genuinely real data now.
//       top_games: topGames,
//       top_games_is_sample_data: false,
//       low_stock: lowStockPrizes.map((p) => ({
//         id: p.id,
//         name: p.name,
//         stock: p.stock,
//       })),
//       recent_activity: recentActivity,
//     };
//   }

//   async getAiInsights(creator: CreatorContext) {
//     const insights: {
//       title: string;
//       detail: string;
//       impact: "high" | "medium" | "low";
//     }[] = [];

//     const isSuper = creator.role === "tenant_super_admin";
//     const locationIds = isSuper ? undefined : creator.locationIds;

//     const monthRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       startOfMonth(),
//       new Date(),
//     );
//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);
//     const lastMonthRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       lastMonthStart,
//       lastMonthEnd,
//     );

//     if (lastMonthRevenue.total > 0) {
//       const change =
//         ((monthRevenue.total - lastMonthRevenue.total) /
//           lastMonthRevenue.total) *
//         100;
//       if (Math.abs(change) >= 5) {
//         insights.push({
//           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
//           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
//           impact:
//             change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
//         });
//       }
//     }

//     const prizeWhere: any = {
//       tenantId: creator.tenantId,
//       stock: { [Op.lte]: col("min_stock") } as any,
//     };
//     if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
//     const lowStockCount = await Prize.count({ where: prizeWhere });
//     if (lowStockCount > 0) {
//       insights.push({
//         title: "Prizes need restocking",
//         detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
//         impact: lowStockCount >= 5 ? "high" : "medium",
//       });
//     }

//     if (insights.length === 0) {
//       insights.push({
//         title: "Nothing unusual to report",
//         detail:
//           "Revenue and stock levels look steady - no immediate action needed.",
//         impact: "low",
//       });
//     }

//     return { source: "heuristics", insights };
//   }

//   async getCashierDashboard(creator: CreatorContext, locationId: string) {
//     const where: any = {
//       tenantId: creator.tenantId,
//       locationId,
//       // FIXED - this only ever matched "recharge", so a card reissue
//       // fee (type: "reissue_fee") - real cash/card/upi genuinely
//       // collected at this till - never showed up in the shift tiles
//       // at all. Recharge/new-card-registration/package-sale all
//       // already use type:"recharge" (confirmed in card.service.ts and
//       // package.service.ts), so they were never the gap - reissue fee
//       // was the one money-collecting type missing from this list.
//       type: { [Op.in]: ["recharge", "reissue_fee"] },
//       isReversed: false,
//       createdAt: { [Op.gte]: startOfToday() },
//     };
//     const todayTxs = await WalletTransaction.findAll({ where });

//     const byTender: Record<string, number> = {
//       cash: 0,
//       card: 0,
//       upi: 0,
//       unaccounted: 0,
//     };
//     const mixedTodayTxs = todayTxs.filter((t) => t.paymentMode === "MIXED");
//     const todaySplitsByTxId = new Map<string, any[]>();
//     if (mixedTodayTxs.length > 0) {
//       const allSplits = await Promise.all(
//         mixedTodayTxs.map((t) =>
//           paymentSplitRepository.findByTransaction(creator.tenantId, t.id),
//         ),
//       );
//       mixedTodayTxs.forEach((t, i) =>
//         todaySplitsByTxId.set(t.id, allSplits[i]),
//       );
//     }
//     // NEW - money that arrived through the app (no cashier). It stays
//     // inside the totals below (it IS today's branch collection), but is
//     // also counted on its own so the till can see how much of the Card /
//     // UPI figure was never swiped or scanned at the counter.
//     const online = { total: 0, count: 0, cash: 0, card: 0, upi: 0 };
//     for (const t of todayTxs) {
//       const amount = parseFloat(t.finalAmount);
//       if (t.cashierId === null && t.type === "recharge") {
//         online.total += amount;
//         online.count += 1;
//         const k = String(t.paymentMode ?? "").toLowerCase();
//         if (k === "cash" || k === "card" || k === "upi") online[k] += amount;
//       }
//       if (t.paymentMode === "MIXED") {
//         const splits = todaySplitsByTxId.get(t.id) ?? [];
//         let splitSum = 0;
//         for (const s of splits) {
//           const key = s.paymentMode.toLowerCase();
//           const splitAmount = parseFloat(s.amount);
//           byTender[key] = (byTender[key] ?? 0) + splitAmount;
//           splitSum += splitAmount;
//         }
//         const shortfall = Number((amount - splitSum).toFixed(2));
//         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
//       } else if (t.paymentMode) {
//         const key = t.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + amount;
//       }
//     }
//     // NEW - the shift used to be card recharges + reissue fees ONLY, so
//     // a party payment or a direct sale taken at this till never showed up
//     // in the Shift total, the Cash / Card / UPI tiles, the bill count or
//     // "Today's activity". Both are now added, each as its own line.
//     const todaySales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//     });
//     const mixedSales = todaySales.filter((s) => s.paymentMode === "MIXED");
//     const saleSplitsById = new Map<string, any[]>();
//     if (mixedSales.length > 0) {
//       const allSplits = await Promise.all(
//         mixedSales.map((s) =>
//           paymentSplitRepository.findByTransaction(creator.tenantId, s.id),
//         ),
//       );
//       mixedSales.forEach((s, i) => saleSplitsById.set(s.id, allSplits[i]));
//     }
//     let saleTotal = 0;
//     for (const s of todaySales) {
//       const amount = parseFloat(s.totalAmount);
//       saleTotal += amount;
//       if (s.paymentMode === "MIXED") {
//         let splitSum = 0;
//         for (const sp of saleSplitsById.get(s.id) ?? []) {
//           const key = sp.paymentMode.toLowerCase();
//           const splitAmount = parseFloat(sp.amount);
//           byTender[key] = (byTender[key] ?? 0) + splitAmount;
//           splitSum += splitAmount;
//         }
//         const shortfall = Number((amount - splitSum).toFixed(2));
//         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
//       } else if (s.paymentMode) {
//         const key = s.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + amount;
//       } else {
//         byTender.unaccounted += amount;
//       }
//     }

//     const party = await getPartyCollection({
//       tenantId: creator.tenantId,
//       locationIds: [locationId],
//       from: startOfToday(),
//       to: new Date(),
//     });
//     byTender.cash += party.byTender.cash;
//     byTender.card += party.byTender.card;
//     byTender.upi += party.byTender.upi;

//     const total =
//       byTender.cash + byTender.card + byTender.upi + byTender.unaccounted;

//     // NEW - "what actually happened" breakdown for the StatusBar
//     // Shift tile's dropdown, same spirit as the Card Categories stock
//     // badge's per-category dropdown. Grouped by what the cashier did
//     // (not raw tx type) so it reads like an activity log: how many
//     // recharges/new cards, how many package sales, how many reissue
//     // fees, and their rupee totals - independently tallyable against
//     // the till, without a separate query (todayTxs is already in hand).
//     const breakdownBuckets: Record<
//       string,
//       { label: string; count: number; amount: number }
//     > = {
//       recharge: { label: "Recharges & new cards", count: 0, amount: 0 },
//       package: { label: "Package sales", count: 0, amount: 0 },
//       reissue_fee: { label: "Card reissue fees", count: 0, amount: 0 },
//       // NEW - app payments, split out of "Recharges & new cards".
//       online: { label: "Online (app) payments", count: 0, amount: 0 },
//       // NEW - the two lines that were missing from the shift.
//       direct_sale: { label: "Direct sales", count: 0, amount: 0 },
//       party: { label: "Party payments", count: 0, amount: 0 },
//     };
//     for (const t of todayTxs) {
//       const amount = parseFloat(t.finalAmount);
//       const bucketKey =
//         t.type === "reissue_fee"
//           ? "reissue_fee"
//           : t.cashierId === null
//             ? "online"
//             : (t as any).packageId
//               ? "package"
//               : "recharge";
//       breakdownBuckets[bucketKey].count += 1;
//       breakdownBuckets[bucketKey].amount += amount;
//     }
//     breakdownBuckets.direct_sale.count = todaySales.length;
//     breakdownBuckets.direct_sale.amount = saleTotal;
//     breakdownBuckets.party.count = party.count;
//     breakdownBuckets.party.amount = party.total;
//     const breakdown: {
//       key: string;
//       label: string;
//       count: number;
//       amount: number;
//       isRevenue: boolean;
//     }[] = Object.entries(breakdownBuckets)
//       .filter(([, v]) => v.count > 0)
//       .map(([key, v]) => ({
//         key,
//         label: v.label,
//         count: v.count,
//         amount: Number(v.amount.toFixed(2)),
//         isRevenue: true,
//       }));

//     // NEW - migrated legacy customers must never be counted as a sale
//     // (type:"migration_credit", finalAmount:"0.00", no paymentMode -
//     // by design, card.service.ts never lets this touch revenue), but
//     // the cashier still asked to SEE it happened this shift. Queried
//     // separately from `where` above (which only matches
//     // recharge/reissue_fee) so it can never leak into cash/card/upi
//     // or `total`. isRevenue:false tells the frontend to render this
//     // bucket distinctly (e.g. grey, "not a sale") instead of as money
//     // collected at the till.
//     const migrationTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         type: "migration_credit",
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//       attributes: ["id", "amountMain", "amountBonus"],
//     });
//     if (migrationTxs.length > 0) {
//       const migratedBalance = migrationTxs.reduce(
//         (sum, t: any) =>
//           sum +
//           parseFloat(t.amountMain || "0") +
//           parseFloat(t.amountBonus || "0"),
//         0,
//       );
//       breakdown.push({
//         key: "migration",
//         label: "Customers migrated (not a sale)",
//         count: migrationTxs.length,
//         amount: Number(migratedBalance.toFixed(2)),
//         isRevenue: false,
//       });
//     }

//     const customersWithDob = await Customer.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         dob: { [Op.ne]: null },
//       },
//       attributes: ["id", "name", "dob"],
//     });

//     const today = new Date();
//     const in7Days = new Date();
//     in7Days.setDate(in7Days.getDate() + 7);

//     const upcomingBirthdays = customersWithDob
//       .map((c) => {
//         const dob = new Date(c.dob as any);
//         let thisYearBday = new Date(
//           today.getFullYear(),
//           dob.getMonth(),
//           dob.getDate(),
//         );
//         if (thisYearBday < today) {
//           thisYearBday = new Date(
//             today.getFullYear() + 1,
//             dob.getMonth(),
//             dob.getDate(),
//           );
//         }
//         return { customer: c, thisYearBday };
//       })
//       .filter(({ thisYearBday }) => thisYearBday <= in7Days)
//       .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
//       .map(({ customer, thisYearBday }) => ({
//         id: customer.id,
//         customerId: customer.id,
//         name: customer.name,
//         date: thisYearBday.toLocaleDateString("en-IN", {
//           day: "2-digit",
//           month: "short",
//         }),
//       }));

//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({ where: { tenantId: creator.tenantId, locationId } }),
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId,
//           status: "active",
//         },
//       }),
//     ]);

//     // NEW - same "next few scheduled bookings" widget the admin/store
//     // manager dashboards already show, scoped to just this one branch
//     // (the till only cares about parties booked at its own location).
//     // Reuses the existing getUpcomingBookings() helper, no new query
//     // logic needed.
//     const upcomingBookings = await this.getUpcomingBookings(creator.tenantId, [
//       locationId,
//     ]);

//     return {
//       shift: {
//         total: Number(total.toFixed(2)),
//         cash: Number(byTender.cash.toFixed(2)),
//         card: Number(byTender.card.toFixed(2)),
//         upi: Number(byTender.upi.toFixed(2)),
//         unaccounted: Number((byTender.unaccounted ?? 0).toFixed(2)),
//         // CHANGED - bills now include direct sales and party payments.
//         count: todayTxs.length + todaySales.length + party.count,
//         breakdown, // NEW - StatusBar's Shift dropdown reads this
//         // NEW - party money on its own (already inside total / cash /
//         // card / upi above), so the till can show it as a separate line.
//         party: {
//           total: party.total,
//           count: party.count,
//           cash: party.byTender.cash,
//           card: party.byTender.card,
//           upi: party.byTender.upi,
//         },
//         // NEW - app / online money (already inside total / card / upi).
//         online: {
//           total: Number(online.total.toFixed(2)),
//           count: online.count,
//           cash: Number(online.cash.toFixed(2)),
//           card: Number(online.card.toFixed(2)),
//           upi: Number(online.upi.toFixed(2)),
//         },
//       },
//       devices: { online: deviceActive, total: deviceTotal },
//       flagged: [],
//       upcomingBirthdays,
//       upcomingBookings,
//     };
//   }
// }

// export default new DashboardService();

// import { Op, col } from "sequelize";
// import WalletTransaction from "../db/models/walletTransaction";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import DirectSale from "../db/models/directSale";
// import Prize from "../db/models/prize";
// import Redemption from "../db/models/redemption";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import CustomerPackage from "../db/models/customerPackage";
// import Package from "../db/models/package";
// import Device from "../db/models/device";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import { getPartyCollection } from "./partyCollection.service";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // FIXED - the actual timezone bug. new Date().setHours(0,0,0,0)
// // genuinely computes midnight in the SERVER's local timezone - on
// // Railway that's UTC, not IST. "Today" was therefore starting at
// // 5:30am IST instead of midnight IST, so anything done between
// // midnight and 5:30am IST was silently attributed to "yesterday",
// // and the dashboard's "today" window didn't line up with what a
// // person in India genuinely means by "today." Every date boundary
// // below is now computed explicitly in Asia/Kolkata.
// function istTodayISO(): string {
//   return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }
// function istDateKey(d: Date): string {
//   return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }
// function istMidnightUTC(isoDate: string): Date {
//   // An IST calendar date's midnight, expressed as the correct UTC
//   // instant (IST is UTC+5:30, fixed offset, no DST).
//   return new Date(`${isoDate}T00:00:00+05:30`);
// }
// function startOfToday(): Date {
//   return istMidnightUTC(istTodayISO());
// }
// // Lets the dashboard show any single day, not just today. Passing no
// // date keeps the existing live behavior (end bound is "right now," so
// // today's numbers keep updating through the day) - a specific date
// // uses the full IST 00:00-23:59:59 window instead, since a past day
// // is never still "in progress."
// function dayBounds(dateStr?: string): [Date, Date] {
//   if (!dateStr) {
//     return [startOfToday(), new Date()];
//   }
//   const start = istMidnightUTC(dateStr);
//   const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
//   return [start, end];
// }
// function startOfMonth(): Date {
//   const iso = istTodayISO();
//   const [y, m] = iso.split("-");
//   return istMidnightUTC(`${y}-${m}-01`);
// }
// function daysAgo(n: number): Date {
//   const iso = istTodayISO();
//   const d = new Date(`${iso}T00:00:00+05:30`);
//   d.setUTCDate(d.getUTCDate() - n);
//   return istMidnightUTC(istDateKey(d));
// }
// function dateKey(d: Date) {
//   return istDateKey(d);
// }

// class DashboardService {
//   // Revenue across a set of locationIds (or every branch if
//   // undefined), between two dates - the one shared building block
//   // both dashboards' revenue numbers are built from, so "revenue"
//   // means exactly the same thing everywhere it appears.
//   private async getRevenue(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//   ) {
//     const rechargeWhere: any = {
//       tenantId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     // NEW - card reissue fees. These are WalletTransaction rows with
//     // type: "reissue_fee" - genuine money collected (a lost-card
//     // replacement fee), which eod.service.ts already counts toward
//     // its totals but this dashboard never queried for at all. This
//     // was the exact cause of the EOD-vs-Dashboard revenue mismatch
//     // reported.
//     // FIXED (Phase D3) - unlike rechargeWhere just above, this never
//     // filtered isReversed - a reversed card-reissue fee (the
//     // customer was refunded, the sale undone) still counted as real
//     // revenue here. Confirmed by reading the condition directly
//     // before fixing it.
//     const reissueWhere: any = {
//       tenantId,
//       type: "reissue_fee",
//       isReversed: false,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const saleWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const packageWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     // CHANGED - a payment on a CANCELLED booking (a voided party) is no
//     // longer counted as revenue. EOD's net figures already excluded it;
//     // the dashboard kept counting it, so the two disagreed.
//     const bookingWhere: any = { tenantId, status: { [Op.ne]: "cancelled" } };
//     if (locationIds) {
//       rechargeWhere.locationId = { [Op.in]: locationIds };
//       reissueWhere.locationId = { [Op.in]: locationIds };
//       saleWhere.locationId = { [Op.in]: locationIds };
//       packageWhere.locationId = { [Op.in]: locationIds };
//       bookingWhere.locationId = { [Op.in]: locationIds };
//     }

//     const [
//       rechargeTxs,
//       reissueTxs,
//       directSales,
//       customerPackages,
//       bookingPayments,
//     ] = await Promise.all([
//       WalletTransaction.findAll({ where: rechargeWhere }),
//       WalletTransaction.findAll({ where: reissueWhere }),
//       DirectSale.findAll({ where: saleWhere }),
//       CustomerPackage.findAll({ where: packageWhere }),
//       BookingPayment.findAll({
//         where: { createdAt: { [Op.between]: [fromDate, toDate] } },
//         include: [{ model: Booking, where: bookingWhere, attributes: [] }],
//       }),
//     ]);

//     const rechargeTotal = rechargeTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const reissueTotal = reissueTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const saleTotal = directSales.reduce(
//       (sum, s) => sum + parseFloat(s.totalAmount),
//       0,
//     );
//     // FIXED (Phase D3) - the actual double-count, confirmed live
//     // against a real database before this fix: package.service.ts's
//     // assignPackage() creates BOTH a WalletTransaction (type:
//     // "recharge", counted in rechargeTotal above) AND a
//     // CustomerPackage row (amountPaid) for the SAME money, whenever a
//     // card is attached and there's a real price/bonus/duration to
//     // record. Summing CustomerPackage.amountPaid unconditionally
//     // meant every such package sale was counted TWICE - a Rs.2000
//     // package assignment made "revenue_today" read Rs.4000.
//     // excludedByWalletTx mirrors assignPackage()'s own condition for
//     // when it creates that WalletTransaction (cardId set AND genuine
//     // value to record) - those rows are skipped here since
//     // rechargeTotal already has them. A package assigned with no card
//     // (or a genuinely zero-value one) never got a WalletTransaction
//     // at all, so CustomerPackage.amountPaid remains its only record
//     // and is correctly still counted.
//     const packageTotal = customerPackages.reduce((sum, p: any) => {
//       const alreadyCountedAsRecharge =
//         !!p.cardId &&
//         (Number(p.amountPaid) > 0 ||
//           Number(p.bonusCredited) > 0 ||
//           Number(p.durationHours) > 0);
//       return alreadyCountedAsRecharge ? sum : sum + parseFloat(p.amountPaid);
//     }, 0);
//     const bookingTotal = bookingPayments.reduce(
//       (sum, p) => sum + parseFloat(p.amount),
//       0,
//     );

//     return {
//       total:
//         rechargeTotal + reissueTotal + saleTotal + packageTotal + bookingTotal,
//       rechargeTxs,
//       reissueTxs,
//       directSales,
//       customerPackages,
//       bookingPayments,
//       rechargeTotal,
//       reissueTotal,
//       saleTotal,
//       packageTotal,
//       bookingTotal,
//     };
//   }

//   // Distinct customers with any wallet activity in the range - the
//   // actual "footfall" metric, since a customer might tap in and be
//   // recharged/deducted multiple times in one visit and should only
//   // count once.
//   private async getFootfall(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//   ) {
//     const where: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };

//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["cardId"],
//     });
//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     if (cardIds.length === 0) return 0;

//     const cards = await Card.findAll({
//       where: { id: cardIds },
//       attributes: ["customerId"],
//     });
//     return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
//   }

//   // CHANGED - replaces getTenderBreakdown(). The old one only looked at
//   // card recharges (type "recharge"), so Cash / Card / UPI on the Branch
//   // Dashboard never included party payments, direct sales or reissue
//   // fees - while the Revenue tile above them did. That is why the tiles
//   // added up to less than Revenue ("92,100 vs 60,000").
//   //
//   // This slices the SAME revenue getRevenue() already computed, two
//   // ways at once:
//   //   - by SOURCE  (card recharges, direct sales, reissue fees,
//   //                 packages without a card, party payments)
//   //   - by TENDER  (cash / card / upi)
//   // so Cash + Card + UPI (+ other + unaccounted) always equals Revenue,
//   // and the manager can see exactly where each rupee came from.
//   private async getCollectionSummary(
//     tenantId: string,
//     rev: Awaited<ReturnType<DashboardService["getRevenue"]>>,
//   ) {
//     type Bucket = {
//       cash: number;
//       card: number;
//       upi: number;
//       other: number;
//       unaccounted: number;
//     };
//     const newBucket = (): Bucket => ({
//       cash: 0,
//       card: 0,
//       upi: 0,
//       other: 0,
//       unaccounted: 0,
//     });
//     const addMode = (b: Bucket, mode: string, amount: number) => {
//       const key = String(mode).toLowerCase();
//       if (key === "cash" || key === "card" || key === "upi") b[key] += amount;
//       else b.other += amount;
//     };

//     // One walker for "rows that carry a paymentMode (or MIXED + split
//     // rows)" - wallet transactions and direct sales both fit.
//     const tally = async (
//       rows: { id: string; paymentMode: any; amount: number }[],
//     ) => {
//       const b = newBucket();
//       const mixed = rows.filter((r) => r.paymentMode === "MIXED");
//       const splitsById = new Map<string, any[]>();
//       if (mixed.length > 0) {
//         const all = await Promise.all(
//           mixed.map((r) =>
//             paymentSplitRepository.findByTransaction(tenantId, r.id),
//           ),
//         );
//         mixed.forEach((r, i) => splitsById.set(r.id, all[i]));
//       }
//       for (const r of rows) {
//         if (r.paymentMode === "MIXED") {
//           let splitSum = 0;
//           for (const sp of splitsById.get(r.id) ?? []) {
//             const amt = parseFloat(sp.amount);
//             addMode(b, sp.paymentMode, amt);
//             splitSum += amt;
//           }
//           const shortfall = Number((r.amount - splitSum).toFixed(2));
//           if (Math.abs(shortfall) > 0.01) b.unaccounted += shortfall;
//         } else if (r.paymentMode) {
//           addMode(b, r.paymentMode, r.amount);
//         } else {
//           b.other += r.amount;
//         }
//       }
//       return b;
//     };

//     // NEW - online (app / Razorpay) recharges have no cashier. They used to
//     // sit inside "Card recharges & new cards", so staff could not tell why
//     // a card/UPI figure was higher than what the machines showed. They are
//     // now their own source; nothing is added or lost - the recharge source
//     // just loses exactly what the online source gains.
//     const isOnline = (t: { cashierId?: string | null }) =>
//       t.cashierId === null || t.cashierId === undefined;
//     const storeRecharge = rev.rechargeTxs.filter((t) => !isOnline(t));
//     const onlineRecharge = rev.rechargeTxs.filter((t) => isOnline(t));
//     const toRow = (t: (typeof rev.rechargeTxs)[number]) => ({
//       id: t.id,
//       paymentMode: t.paymentMode,
//       amount: parseFloat(t.finalAmount),
//     });
//     const onlineTotal = onlineRecharge.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );

//     const [rechargeB, onlineB, reissueB, saleB] = await Promise.all([
//       tally(storeRecharge.map(toRow)),
//       tally(onlineRecharge.map(toRow)),
//       tally(
//         rev.reissueTxs.map((t) => ({
//           id: t.id,
//           paymentMode: t.paymentMode,
//           amount: parseFloat(t.finalAmount),
//         })),
//       ),
//       tally(
//         rev.directSales.map((s) => ({
//           id: s.id,
//           paymentMode: s.paymentMode,
//           amount: parseFloat(s.totalAmount),
//         })),
//       ),
//     ]);

//     // Packages sold WITHOUT a card have no wallet transaction and no
//     // payment mode on record, so their money can only be shown as
//     // "other". (Card-linked packages are already inside recharge.)
//     const packageOnly = (rev.customerPackages as any[]).filter(
//       (p) =>
//         !(
//           !!p.cardId &&
//           (Number(p.amountPaid) > 0 ||
//             Number(p.bonusCredited) > 0 ||
//             Number(p.durationHours) > 0)
//         ),
//     );
//     const packageB = newBucket();
//     packageB.other = packageOnly.reduce(
//       (sum, p) => sum + parseFloat(p.amountPaid),
//       0,
//     );

//     // rev.bookingPayments already excludes voided parties (see
//     // getRevenue), so this is the NET party money.
//     const partyB = newBucket();
//     for (const bp of rev.bookingPayments) {
//       addMode(partyB, bp.tender, parseFloat(bp.amount));
//     }

//     const r2 = (n: number) => Number(n.toFixed(2));
//     const mk = (
//       key: string,
//       label: string,
//       count: number,
//       amount: number,
//       b: Bucket,
//     ) => ({
//       key,
//       label,
//       count,
//       amount: r2(amount),
//       cash: r2(b.cash),
//       card: r2(b.card),
//       upi: r2(b.upi),
//       other: r2(b.other + b.unaccounted),
//     });
//     const sources = [
//       mk(
//         "recharge",
//         "Card recharges & new cards",
//         storeRecharge.length,
//         rev.rechargeTotal - onlineTotal,
//         rechargeB,
//       ),
//       mk(
//         "online",
//         "Online (app) payments",
//         onlineRecharge.length,
//         onlineTotal,
//         onlineB,
//       ),
//       mk(
//         "direct_sale",
//         "Direct sales",
//         rev.directSales.length,
//         rev.saleTotal,
//         saleB,
//       ),
//       mk(
//         "reissue_fee",
//         "Card reissue fees",
//         rev.reissueTxs.length,
//         rev.reissueTotal,
//         reissueB,
//       ),
//       mk(
//         "package_no_card",
//         "Packages (no card)",
//         packageOnly.length,
//         rev.packageTotal,
//         packageB,
//       ),
//       mk(
//         "party",
//         "Party payments",
//         rev.bookingPayments.length,
//         rev.bookingTotal,
//         partyB,
//       ),
//     ].filter((x) => x.count > 0 || x.amount > 0);

//     const all = [rechargeB, onlineB, reissueB, saleB, packageB, partyB];
//     const sum = (k: keyof Bucket) => all.reduce((s, b) => s + b[k], 0);
//     return {
//       sources,
//       tender: {
//         cash: sum("cash"),
//         card: sum("card"),
//         upi: sum("upi"),
//         other: sum("other"),
//         unaccounted: sum("unaccounted"),
//       },
//       party: {
//         total: r2(rev.bookingTotal),
//         count: rev.bookingPayments.length,
//         cash: r2(partyB.cash),
//         card: r2(partyB.card),
//         upi: r2(partyB.upi),
//       },
//       // NEW - online (app) money on its own, already inside tender above.
//       online: {
//         total: r2(onlineTotal),
//         count: onlineRecharge.length,
//         cash: r2(onlineB.cash),
//         card: r2(onlineB.card),
//         upi: r2(onlineB.upi),
//       },
//     };
//   }

//   // NEW - genuine Top Games, replacing the hardcoded `top_games: []`
//   // placeholder that was never implemented. Groups "deduct" wallet
//   // transactions (a device play) by device over the given range,
//   // same pattern eod.service.ts already uses for its own Game Report.
//   private async getTopGames(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//     limit = 5,
//   ) {
//     const where: any = {
//       tenantId,
//       type: "deduct",
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };

//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["deviceId", "finalAmount"],
//     });
//     if (txs.length === 0) return [];

//     const deviceIds = [
//       ...new Set(txs.map((t) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({ where: { id: deviceIds } })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d.name]));

//     const grouped = new Map<string, { playCount: number; revenue: number }>();
//     for (const t of txs) {
//       const key = t.deviceId ?? "unknown";
//       const g = grouped.get(key) ?? { playCount: 0, revenue: 0 };
//       g.playCount += 1;
//       g.revenue += parseFloat(t.finalAmount);
//       grouped.set(key, g);
//     }

//     return [...grouped.entries()]
//       .map(([deviceId, g]) => ({
//         id: deviceId,
//         name: deviceMap.get(deviceId) ?? "Unknown device",
//         playCount: g.playCount,
//         revenue: Number(g.revenue.toFixed(2)),
//       }))
//       .sort((a, b) => b.revenue - a.revenue)
//       .slice(0, limit);
//   }

//   // Highest lifetime-recharge customers this month, ranked - grouped
//   // in memory the same way this whole service already handles
//   // per-customer aggregation elsewhere, since a GROUP BY across the
//   // card->customer join is more fragile than pulling the range and
//   // summing here.
//   private async getTopSpenders(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 10,
//   ) {
//     const where: any = {
//       tenantId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.gte]: startOfMonth() },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const txs = await WalletTransaction.findAll({
//       where,
//       attributes: ["cardId", "finalAmount"],
//     });
//     if (txs.length === 0) return [];

//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     const cards = await Card.findAll({ where: { id: cardIds } });
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const spendByCustomer = new Map<string, number>();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (!card?.customerId) continue;
//       spendByCustomer.set(
//         card.customerId,
//         (spendByCustomer.get(card.customerId) ?? 0) + parseFloat(t.finalAmount),
//       );
//     }

//     const ranked = [...spendByCustomer.entries()]
//       .sort((a, b) => b[1] - a[1])
//       .slice(0, limit);
//     const topCustomerIds = ranked.map(([id]) => id);
//     const customers = topCustomerIds.length
//       ? await Customer.findAll({ where: { id: topCustomerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     return ranked.map(([customerId, amount]) => ({
//       id: customerId,
//       name: customerMap.get(customerId)?.name ?? "Unknown",
//       phone: customerMap.get(customerId)?.phone ?? "—",
//       totalSpentThisMonth: Number(amount.toFixed(2)),
//     }));
//   }

//   // Next few scheduled bookings, soonest first.
//   // FIXED - this only filtered by eventDate >= today, so a booking
//   // earlier TODAY (e.g. an 11:30am party, checked at 2:40pm) stayed
//   // in "upcoming" for the rest of the day even though it had already
//   // happened. Genuinely "upcoming" means the event's full date+time
//   // hasn't passed yet, not just that its calendar date is today or
//   // later - so this now pulls a slightly wider pool from the DB
//   // (today's date onward, same as before) and filters it down to
//   // only events whose eventDate+startTime instant is still in the
//   // future, before applying the real limit.
//   private async getUpcomingBookings(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 5,
//   ) {
//     const where: any = {
//       tenantId,
//       eventDate: { [Op.gte]: istTodayISO() },
//       status: { [Op.ne]: "cancelled" },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const bookings = await Booking.findAll({
//       where,
//       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
//       order: [
//         ["eventDate", "ASC"],
//         ["startTime", "ASC"],
//       ],
//       // Fetch a wider pool than the final limit - today's already-past
//       // bookings get filtered out below, so the DB limit alone could
//       // otherwise hand back a page that's mostly (or entirely) stale
//       // by the time it's filtered.
//       limit: limit + 10,
//     });

//     const now = new Date();
//     const stillUpcoming = bookings.filter((b: any) => {
//       if (!b.eventDate) return true;
//       const time = b.startTime
//         ? String(b.startTime).length <= 5
//           ? `${b.startTime}:00`
//           : b.startTime
//         : "23:59:59";
//       const eventInstant = new Date(`${b.eventDate}T${time}+05:30`);
//       return Number.isNaN(eventInstant.getTime()) || eventInstant >= now;
//     });

//     const locIds = [...new Set(stillUpcoming.map((b: any) => b.locationId))];
//     const locs = locIds.length
//       ? await Location.findAll({ where: { id: locIds } })
//       : [];
//     const locMap = new Map(locs.map((l) => [l.id, l.name]));

//     return stillUpcoming.slice(0, limit).map((b: any) => ({
//       id: b.id,
//       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
//       guestPhone: b.Customer?.phone ?? b.guestPhone ?? null,
//       category: b.category,
//       customCategory: b.customCategory,
//       eventDate: b.eventDate,
//       startTime: b.startTime,
//       durationHours: b.durationHours,
//       guestsAdults: b.guestsAdults ?? 0,
//       guestsChildren: b.guestsChildren ?? 0,
//       locationName: locMap.get(b.locationId) ?? "—",
//       status: b.status,
//     }));
//   }

//   // Which packages are actually selling this month, ranked by how
//   // many times each was sold.
//   private async getTopPackages(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 5,
//   ) {
//     const where: any = { tenantId, createdAt: { [Op.gte]: startOfMonth() } };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const assignments = await CustomerPackage.findAll({
//       where,
//       attributes: ["packageId", "amountPaid"],
//     });
//     if (assignments.length === 0) return [];

//     const packageIds = [...new Set(assignments.map((a) => a.packageId))];
//     const packages = await Package.findAll({ where: { id: packageIds } });
//     const packageMap = new Map(packages.map((p) => [p.id, p]));

//     const grouped = new Map<string, { count: number; revenue: number }>();
//     for (const a of assignments) {
//       const g = grouped.get(a.packageId) ?? { count: 0, revenue: 0 };
//       g.count += 1;
//       g.revenue += parseFloat(a.amountPaid);
//       grouped.set(a.packageId, g);
//     }

//     return [...grouped.entries()]
//       .map(([packageId, g]) => ({
//         id: packageId,
//         name: packageMap.get(packageId)?.name ?? "Unknown",
//         type: packageMap.get(packageId)?.type ?? "other",
//         salesCount: g.count,
//         revenue: Number(g.revenue.toFixed(2)),
//       }))
//       .sort((a, b) => b.salesCount - a.salesCount)
//       .slice(0, limit);
//   }

//   async getSuperAdminDashboard(
//     creator: CreatorContext,
//     selectedDate?: string,
//     selectedLocationId?: string,
//   ) {
//     const locations = await Location.findAll({
//       where: { tenantId: creator.tenantId, status: "active" },
//     });

//     const [dayStart, dayEnd] = dayBounds(selectedDate);

//     const monthRevenue = await this.getRevenue(
//       creator.tenantId,
//       undefined,
//       startOfMonth(),
//       new Date(),
//     );
//     const footfall = await this.getFootfall(
//       creator.tenantId,
//       undefined,
//       dayStart,
//       dayEnd,
//     );

//     const [activeCards, allActiveCardsForLiability] = await Promise.all([
//       Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
//       Card.findAll({
//         where: { tenantId: creator.tenantId, status: "active" },
//         attributes: ["mainBalance", "bonusBalance"],
//       }),
//     ]);
//     const walletLiability = allActiveCardsForLiability.reduce(
//       (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
//       0,
//     );

//     // 30-day revenue trend - one query per day would be 30 round
//     // trips, so pull the whole window once and group in memory
//     // instead. Now includes reissue fees too, same fix as getRevenue.
//     const rangeStart = daysAgo(29);
//     const rangeTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const rangeReissueTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "reissue_fee",
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const rangeSales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const rangePackagesRaw = await CustomerPackage.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: [
//         "amountPaid",
//         "createdAt",
//         "cardId",
//         "bonusCredited",
//         "durationHours",
//       ],
//     });
//     // FIXED (Phase D3) - same double-count as getRevenue() above: a
//     // card-linked package assignment with real value already has its
//     // own WalletTransaction counted in rangeTxs, so including its
//     // CustomerPackage.amountPaid here too would count it twice in
//     // both the 30-day trend chart and the revenue-source breakdown
//     // below.
//     const rangePackages = rangePackagesRaw.filter((p: any) => {
//       const alreadyCountedAsRecharge =
//         !!p.cardId &&
//         (Number(p.amountPaid) > 0 ||
//           Number(p.bonusCredited) > 0 ||
//           Number(p.durationHours) > 0);
//       return !alreadyCountedAsRecharge;
//     });
//     const rangeBookingPayments = await BookingPayment.findAll({
//       where: { createdAt: { [Op.gte]: rangeStart } },
//       include: [
//         {
//           model: Booking,
//           where: {
//             tenantId: creator.tenantId,
//             status: { [Op.ne]: "cancelled" },
//           },
//           attributes: [],
//         },
//       ],
//       attributes: ["amount", "createdAt"],
//     });
//     const byDate = new Map<string, number>();
//     for (let i = 0; i < 30; i++) {
//       byDate.set(dateKey(daysAgo(29 - i)), 0);
//     }
//     for (const t of rangeTxs) {
//       const key = dateKey(new Date(t.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const t of rangeReissueTxs) {
//       const key = dateKey(new Date(t.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const s of rangeSales) {
//       const key = dateKey(new Date(s.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
//     }
//     for (const p of rangePackages) {
//       const key = dateKey(new Date(p.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(p.amountPaid));
//     }
//     for (const bp of rangeBookingPayments) {
//       const key = dateKey(new Date(bp.createdAt));
//       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(bp.amount));
//     }
//     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
//       date,
//       revenue: Number(revenue.toFixed(2)),
//     }));

//     // Tenant-wide revenue source split, now genuinely 5 sources
//     // (reissue fees added) instead of 4.
//     const revenueBreakdown = {
//       recharge: Number(
//         rangeTxs
//           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
//           .toFixed(2),
//       ),
//       reissueFee: Number(
//         rangeReissueTxs
//           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
//           .toFixed(2),
//       ),
//       directSale: Number(
//         rangeSales
//           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
//           .toFixed(2),
//       ),
//       package: Number(
//         rangePackages
//           .reduce((sum, p) => sum + parseFloat(p.amountPaid), 0)
//           .toFixed(2),
//       ),
//       booking: Number(
//         rangeBookingPayments
//           .reduce((sum, bp) => sum + parseFloat(bp.amount), 0)
//           .toFixed(2),
//       ),
//     };

//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);

//     const branchRows = await Promise.all(
//       locations.map(async (loc) => {
//         const [
//           todayRev,
//           monthRev,
//           lastMonthRev,
//           foot,
//           monthTxs,
//           vipCount,
//           newCustomers,
//           totalCustomers,
//           branchCards,
//           branchLowStock,
//         ] = await Promise.all([
//           this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
//           this.getRevenue(
//             creator.tenantId,
//             [loc.id],
//             startOfMonth(),
//             new Date(),
//           ),
//           this.getRevenue(
//             creator.tenantId,
//             [loc.id],
//             lastMonthStart,
//             lastMonthEnd,
//           ),
//           this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
//           WalletTransaction.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               type: "recharge",
//               isReversed: false,
//               createdAt: { [Op.gte]: startOfMonth() },
//             },
//           }),
//           Customer.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               isVip: true,
//             },
//           }),
//           Customer.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               createdAt: { [Op.gte]: startOfMonth() },
//             },
//           }),
//           Customer.count({
//             where: { tenantId: creator.tenantId, locationId: loc.id },
//           }),
//           Card.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               issuedLocationId: loc.id,
//               status: "active",
//             },
//             attributes: ["mainBalance", "bonusBalance"],
//           }),
//           Prize.findAll({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               stock: { [Op.lte]: col("min_stock") } as any,
//             },
//           }),
//         ]);

//         const growthPct =
//           lastMonthRev.total > 0
//             ? Number(
//                 (
//                   ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
//                   100
//                 ).toFixed(1),
//               )
//             : null;

//         const branchLiability = branchCards.reduce(
//           (sum, c) =>
//             sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
//           0,
//         );

//         return {
//           id: loc.id,
//           name: loc.name,
//           revenue: Number(todayRev.total.toFixed(2)),
//           monthRevenue: Number(monthRev.total.toFixed(2)),
//           footfall: foot,
//           avgTransaction:
//             monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
//           vipCustomers: vipCount,
//           newCustomersThisMonth: newCustomers,
//           totalCustomers,
//           returningCustomers: Math.max(0, totalCustomers - newCustomers),
//           activeCards: branchCards.length,
//           walletLiability: Number(branchLiability.toFixed(2)),
//           lowStockItems: branchLowStock.map((p) => ({
//             id: p.id,
//             name: p.name,
//             stock: p.stock,
//           })),
//           growthPct,
//           uptime: 0,
//         };
//       }),
//     );

//     let bestBranch = null;
//     let worstBranch = null;
//     if (branchRows.length > 1) {
//       const sorted = [...branchRows].sort(
//         (a, b) => b.monthRevenue - a.monthRevenue,
//       );
//       bestBranch = sorted[0];
//       worstBranch = sorted[sorted.length - 1];
//     }

//     const alerts: { level: "danger" | "warning"; message: string }[] = [];
//     const branchesWithLowStock = branchRows.filter(
//       (b) => b.lowStockItems.length > 0,
//     );
//     if (branchesWithLowStock.length > 0) {
//       const totalLowStockItems = branchesWithLowStock.reduce(
//         (sum, b) => sum + b.lowStockItems.length,
//         0,
//       );
//       alerts.push({
//         level: "warning",
//         message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
//       });
//     }
//     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
//     if (zeroRevenueBranches.length > 0) {
//       alerts.push({
//         level: "warning",
//         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
//       });
//     }
//     const decliningBranches = branchRows.filter(
//       (b) => b.growthPct !== null && b.growthPct <= -15,
//     );
//     if (decliningBranches.length > 0) {
//       alerts.push({
//         level: "danger",
//         message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
//       });
//     }

//     const recentTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         ...(selectedDate
//           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
//           : {}),
//       },
//       order: [["createdAt", "DESC"]],
//       limit: 25,
//     });
//     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
//     const recentCards = recentCardIds.length
//       ? await Card.findAll({ where: { id: recentCardIds } })
//       : [];
//     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
//     const recentCustomerIds = [
//       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const recentCustomers = recentCustomerIds.length
//       ? await Customer.findAll({ where: { id: recentCustomerIds } })
//       : [];
//     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
//     const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

//     const recentActivity = recentTxs.map((t) => {
//       const card = recentCardMap.get(t.cardId);
//       const customer = card?.customerId
//         ? recentCustomerMap.get(card.customerId)
//         : null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: Number(t.finalAmount),
//         customerName: customer?.name ?? "Unknown",
//         branchName: recentLocationMap.get(t.locationId) ?? "—",
//         paymentMode: t.paymentMode,
//       };
//     });

//     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
//     const [topSpenders, upcomingBookings, topPackages, topGames] =
//       await Promise.all([
//         this.getTopSpenders(creator.tenantId, widgetScope),
//         this.getUpcomingBookings(creator.tenantId, widgetScope),
//         this.getTopPackages(creator.tenantId, widgetScope),
//         // NEW - genuinely real top games now, scoped the same way as
//         // the other branch-filterable widgets above, for the
//         // selected day's window.
//         this.getTopGames(creator.tenantId, widgetScope, dayStart, dayEnd),
//       ]);

//     const deviceScopeWhere: any = { tenantId: creator.tenantId };
//     if (selectedLocationId) deviceScopeWhere.locationId = selectedLocationId;
//     else deviceScopeWhere.locationId = { [Op.in]: locations.map((l) => l.id) };
//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({ where: deviceScopeWhere }),
//       Device.count({ where: { ...deviceScopeWhere, status: "active" } }),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_month: monthRevenue.total.toFixed(2),
//         branches: locations.length,
//         footfall,
//         cards: activeCards,
//         wallet_liability: walletLiability.toFixed(2),
//         total_customers: branchRows.reduce(
//           (sum, b) => sum + b.totalCustomers,
//           0,
//         ),
//         new_customers_this_month: branchRows.reduce(
//           (sum, b) => sum + b.newCustomersThisMonth,
//           0,
//         ),
//       },
//       devices: { online: deviceActive, total: deviceTotal },
//       revenue_series: revenueSeries,
//       revenue_breakdown: revenueBreakdown,
//       branch_rows: branchRows,
//       best_branch: bestBranch,
//       worst_branch: worstBranch,
//       recent_activity: recentActivity,
//       // FIXED - genuinely real data now, not a hardcoded placeholder.
//       top_games: topGames,
//       top_games_is_sample_data: false,
//       alerts,
//     };
//   }

//   async getStoreManagerDashboard(
//     creator: CreatorContext,
//     selectedDate?: string,
//   ) {
//     const locationIds = creator.locationIds;
//     const [dayStart, dayEnd] = dayBounds(selectedDate);

//     const todayRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       dayStart,
//       dayEnd,
//     );
//     const footfall = await this.getFootfall(
//       creator.tenantId,
//       locationIds,
//       dayStart,
//       dayEnd,
//     );
//     const collection = await this.getCollectionSummary(
//       creator.tenantId,
//       todayRevenue,
//     );
//     const tender = collection.tender;

//     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
//       Customer.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//         },
//       }),
//       Customer.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//           createdAt: { [Op.gte]: startOfMonth() },
//         },
//       }),
//     ]);

//     const redemptions = await Redemption.count({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//     });

//     const dayTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const daySales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.between]: [dayStart, dayEnd] },
//       },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const byHour = new Map<string, number>();
//     for (let h = 0; h < 24; h++) {
//       byHour.set(String(h).padStart(2, "0") + ":00", 0);
//     }
//     for (const t of dayTxs) {
//       // FIXED - hour-of-day now genuinely read in IST, not server
//       // local time - same root cause as the day-boundary bug above.
//       const hour =
//         new Date(t.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
//     }
//     // NEW - party payments and reissue fees were missing from the hourly
//     // chart, so its bars did not add up to Revenue.
//     for (const bp of todayRevenue.bookingPayments) {
//       const hour =
//         new Date(bp.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(bp.amount));
//     }
//     for (const rt of todayRevenue.reissueTxs) {
//       const hour =
//         new Date(rt.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(rt.finalAmount));
//     }
//     for (const s of daySales) {
//       const hour =
//         new Date(s.createdAt)
//           .toLocaleString("en-GB", {
//             timeZone: "Asia/Kolkata",
//             hour: "2-digit",
//             hour12: false,
//           })
//           .padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
//     }
//     const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
//       hour,
//       revenue: Number(revenue.toFixed(2)),
//     }));

//     const lowStockPrizes = await Prize.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         stock: { [Op.lte]: col("min_stock") } as any,
//       },
//     });

//     const recentTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         type: "recharge",
//         isReversed: false,
//         ...(selectedDate
//           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
//           : {}),
//       },
//       order: [["createdAt", "DESC"]],
//       limit: 25,
//     });
//     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
//     const recentCards = recentCardIds.length
//       ? await Card.findAll({ where: { id: recentCardIds } })
//       : [];
//     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
//     const recentCustomerIds = [
//       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const recentCustomers = recentCustomerIds.length
//       ? await Customer.findAll({ where: { id: recentCustomerIds } })
//       : [];
//     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

//     const recentActivity = recentTxs.map((t) => {
//       const card = recentCardMap.get(t.cardId);
//       const customer = card?.customerId
//         ? recentCustomerMap.get(card.customerId)
//         : null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: Number(t.finalAmount),
//         customerName: customer?.name ?? "Unknown",
//         paymentMode: t.paymentMode,
//       };
//     });

//     const [topSpenders, upcomingBookings, topPackages, topGames] =
//       await Promise.all([
//         this.getTopSpenders(creator.tenantId, locationIds),
//         this.getUpcomingBookings(creator.tenantId, locationIds),
//         this.getTopPackages(creator.tenantId, locationIds),
//         // NEW - genuinely real top games for this branch's selected
//         // day window, replacing the hardcoded empty array.
//         this.getTopGames(creator.tenantId, locationIds, dayStart, dayEnd),
//       ]);

//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//         },
//       }),
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId: { [Op.in]: locationIds },
//           status: "active",
//         },
//       }),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_today: todayRevenue.total.toFixed(2),
//         footfall,
//         active_devices: deviceActive,
//         device_total: deviceTotal,
//         redemptions,
//         total_customers: totalCustomers,
//         new_customers_this_month: newCustomersThisMonth,
//         returning_customers: Math.max(
//           0,
//           totalCustomers - newCustomersThisMonth,
//         ),
//         tender: {
//           cash: tender.cash.toFixed(2),
//           card: tender.card.toFixed(2),
//           upi: tender.upi.toFixed(2),
//           unaccounted: (tender.unaccounted ?? 0).toFixed(2),
//           // NEW - money with no payment mode on record (packages sold
//           // without a card). Zero on most days.
//           other: (tender.other ?? 0).toFixed(2),
//         },
//         // NEW - where today's collection came from, each source with its
//         // own cash / card / UPI split. Adds up to revenue_today.
//         collection_sources: collection.sources,
//         // NEW - party money on its own (already inside the tiles above).
//         party: collection.party,
//         online: collection.online, // NEW
//       },
//       hourly,
//       // FIXED - genuinely real data now.
//       top_games: topGames,
//       top_games_is_sample_data: false,
//       low_stock: lowStockPrizes.map((p) => ({
//         id: p.id,
//         name: p.name,
//         stock: p.stock,
//       })),
//       recent_activity: recentActivity,
//     };
//   }

//   async getAiInsights(creator: CreatorContext) {
//     const insights: {
//       title: string;
//       detail: string;
//       impact: "high" | "medium" | "low";
//     }[] = [];

//     const isSuper = creator.role === "tenant_super_admin";
//     const locationIds = isSuper ? undefined : creator.locationIds;

//     const monthRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       startOfMonth(),
//       new Date(),
//     );
//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth().getTime() - 1);
//     const lastMonthRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       lastMonthStart,
//       lastMonthEnd,
//     );

//     if (lastMonthRevenue.total > 0) {
//       const change =
//         ((monthRevenue.total - lastMonthRevenue.total) /
//           lastMonthRevenue.total) *
//         100;
//       if (Math.abs(change) >= 5) {
//         insights.push({
//           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
//           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
//           impact:
//             change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
//         });
//       }
//     }

//     const prizeWhere: any = {
//       tenantId: creator.tenantId,
//       stock: { [Op.lte]: col("min_stock") } as any,
//     };
//     if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
//     const lowStockCount = await Prize.count({ where: prizeWhere });
//     if (lowStockCount > 0) {
//       insights.push({
//         title: "Prizes need restocking",
//         detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
//         impact: lowStockCount >= 5 ? "high" : "medium",
//       });
//     }

//     if (insights.length === 0) {
//       insights.push({
//         title: "Nothing unusual to report",
//         detail:
//           "Revenue and stock levels look steady - no immediate action needed.",
//         impact: "low",
//       });
//     }

//     return { source: "heuristics", insights };
//   }

//   async getCashierDashboard(creator: CreatorContext, locationId: string) {
//     const where: any = {
//       tenantId: creator.tenantId,
//       locationId,
//       // FIXED - this only ever matched "recharge", so a card reissue
//       // fee (type: "reissue_fee") - real cash/card/upi genuinely
//       // collected at this till - never showed up in the shift tiles
//       // at all. Recharge/new-card-registration/package-sale all
//       // already use type:"recharge" (confirmed in card.service.ts and
//       // package.service.ts), so they were never the gap - reissue fee
//       // was the one money-collecting type missing from this list.
//       type: { [Op.in]: ["recharge", "reissue_fee"] },
//       isReversed: false,
//       createdAt: { [Op.gte]: startOfToday() },
//     };
//     const todayTxs = await WalletTransaction.findAll({ where });

//     const byTender: Record<string, number> = {
//       cash: 0,
//       card: 0,
//       upi: 0,
//       unaccounted: 0,
//     };
//     const mixedTodayTxs = todayTxs.filter((t) => t.paymentMode === "MIXED");
//     const todaySplitsByTxId = new Map<string, any[]>();
//     if (mixedTodayTxs.length > 0) {
//       const allSplits = await Promise.all(
//         mixedTodayTxs.map((t) =>
//           paymentSplitRepository.findByTransaction(creator.tenantId, t.id),
//         ),
//       );
//       mixedTodayTxs.forEach((t, i) =>
//         todaySplitsByTxId.set(t.id, allSplits[i]),
//       );
//     }
//     // NEW - money that arrived through the app (no cashier). It stays
//     // inside the totals below (it IS today's branch collection), but is
//     // also counted on its own so the till can see how much of the Card /
//     // UPI figure was never swiped or scanned at the counter.
//     const online = { total: 0, count: 0, cash: 0, card: 0, upi: 0 };
//     for (const t of todayTxs) {
//       const amount = parseFloat(t.finalAmount);
//       if (t.cashierId === null && t.type === "recharge") {
//         online.total += amount;
//         online.count += 1;
//         const k = String(t.paymentMode ?? "").toLowerCase();
//         if (k === "cash" || k === "card" || k === "upi") online[k] += amount;
//       }
//       if (t.paymentMode === "MIXED") {
//         const splits = todaySplitsByTxId.get(t.id) ?? [];
//         let splitSum = 0;
//         for (const s of splits) {
//           const key = s.paymentMode.toLowerCase();
//           const splitAmount = parseFloat(s.amount);
//           byTender[key] = (byTender[key] ?? 0) + splitAmount;
//           splitSum += splitAmount;
//         }
//         const shortfall = Number((amount - splitSum).toFixed(2));
//         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
//       } else if (t.paymentMode) {
//         const key = t.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + amount;
//       }
//     }
//     // NEW - the shift used to be card recharges + reissue fees ONLY, so
//     // a party payment or a direct sale taken at this till never showed up
//     // in the Shift total, the Cash / Card / UPI tiles, the bill count or
//     // "Today's activity". Both are now added, each as its own line.
//     const todaySales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//     });
//     const mixedSales = todaySales.filter((s) => s.paymentMode === "MIXED");
//     const saleSplitsById = new Map<string, any[]>();
//     if (mixedSales.length > 0) {
//       const allSplits = await Promise.all(
//         mixedSales.map((s) =>
//           paymentSplitRepository.findByTransaction(creator.tenantId, s.id),
//         ),
//       );
//       mixedSales.forEach((s, i) => saleSplitsById.set(s.id, allSplits[i]));
//     }
//     let saleTotal = 0;
//     for (const s of todaySales) {
//       const amount = parseFloat(s.totalAmount);
//       saleTotal += amount;
//       if (s.paymentMode === "MIXED") {
//         let splitSum = 0;
//         for (const sp of saleSplitsById.get(s.id) ?? []) {
//           const key = sp.paymentMode.toLowerCase();
//           const splitAmount = parseFloat(sp.amount);
//           byTender[key] = (byTender[key] ?? 0) + splitAmount;
//           splitSum += splitAmount;
//         }
//         const shortfall = Number((amount - splitSum).toFixed(2));
//         if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
//       } else if (s.paymentMode) {
//         const key = s.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + amount;
//       } else {
//         byTender.unaccounted += amount;
//       }
//     }

//     const party = await getPartyCollection({
//       tenantId: creator.tenantId,
//       locationIds: [locationId],
//       from: startOfToday(),
//       to: new Date(),
//     });
//     byTender.cash += party.byTender.cash;
//     byTender.card += party.byTender.card;
//     byTender.upi += party.byTender.upi;

//     const total =
//       byTender.cash + byTender.card + byTender.upi + byTender.unaccounted;

//     // NEW - "what actually happened" breakdown for the StatusBar
//     // Shift tile's dropdown, same spirit as the Card Categories stock
//     // badge's per-category dropdown. Grouped by what the cashier did
//     // (not raw tx type) so it reads like an activity log: how many
//     // recharges/new cards, how many package sales, how many reissue
//     // fees, and their rupee totals - independently tallyable against
//     // the till, without a separate query (todayTxs is already in hand).
//     const breakdownBuckets: Record<
//       string,
//       { label: string; count: number; amount: number }
//     > = {
//       recharge: { label: "Recharges & new cards", count: 0, amount: 0 },
//       package: { label: "Package sales", count: 0, amount: 0 },
//       reissue_fee: { label: "Card reissue fees", count: 0, amount: 0 },
//       // NEW - app payments, split out of "Recharges & new cards".
//       online: { label: "Online (app) payments", count: 0, amount: 0 },
//       // NEW - the two lines that were missing from the shift.
//       direct_sale: { label: "Direct sales", count: 0, amount: 0 },
//       party: { label: "Party payments", count: 0, amount: 0 },
//     };
//     for (const t of todayTxs) {
//       const amount = parseFloat(t.finalAmount);
//       const bucketKey =
//         t.type === "reissue_fee"
//           ? "reissue_fee"
//           : t.cashierId === null
//             ? "online"
//             : (t as any).packageId
//               ? "package"
//               : "recharge";
//       breakdownBuckets[bucketKey].count += 1;
//       breakdownBuckets[bucketKey].amount += amount;
//     }
//     breakdownBuckets.direct_sale.count = todaySales.length;
//     breakdownBuckets.direct_sale.amount = saleTotal;
//     breakdownBuckets.party.count = party.count;
//     breakdownBuckets.party.amount = party.total;
//     const breakdown: {
//       key: string;
//       label: string;
//       count: number;
//       amount: number;
//       isRevenue: boolean;
//     }[] = Object.entries(breakdownBuckets)
//       .filter(([, v]) => v.count > 0)
//       .map(([key, v]) => ({
//         key,
//         label: v.label,
//         count: v.count,
//         amount: Number(v.amount.toFixed(2)),
//         isRevenue: true,
//       }));

//     // NEW - migrated legacy customers must never be counted as a sale
//     // (type:"migration_credit", finalAmount:"0.00", no paymentMode -
//     // by design, card.service.ts never lets this touch revenue), but
//     // the cashier still asked to SEE it happened this shift. Queried
//     // separately from `where` above (which only matches
//     // recharge/reissue_fee) so it can never leak into cash/card/upi
//     // or `total`. isRevenue:false tells the frontend to render this
//     // bucket distinctly (e.g. grey, "not a sale") instead of as money
//     // collected at the till.
//     const migrationTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         type: "migration_credit",
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//       attributes: ["id", "amountMain", "amountBonus"],
//     });
//     if (migrationTxs.length > 0) {
//       const migratedBalance = migrationTxs.reduce(
//         (sum, t: any) =>
//           sum +
//           parseFloat(t.amountMain || "0") +
//           parseFloat(t.amountBonus || "0"),
//         0,
//       );
//       breakdown.push({
//         key: "migration",
//         label: "Customers migrated (not a sale)",
//         count: migrationTxs.length,
//         amount: Number(migratedBalance.toFixed(2)),
//         isRevenue: false,
//       });
//     }

//     const customersWithDob = await Customer.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId,
//         dob: { [Op.ne]: null },
//       },
//       attributes: ["id", "name", "dob"],
//     });

//     const today = new Date();
//     const in7Days = new Date();
//     in7Days.setDate(in7Days.getDate() + 7);

//     const upcomingBirthdays = customersWithDob
//       .map((c) => {
//         const dob = new Date(c.dob as any);
//         let thisYearBday = new Date(
//           today.getFullYear(),
//           dob.getMonth(),
//           dob.getDate(),
//         );
//         if (thisYearBday < today) {
//           thisYearBday = new Date(
//             today.getFullYear() + 1,
//             dob.getMonth(),
//             dob.getDate(),
//           );
//         }
//         return { customer: c, thisYearBday };
//       })
//       .filter(({ thisYearBday }) => thisYearBday <= in7Days)
//       .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
//       .map(({ customer, thisYearBday }) => ({
//         id: customer.id,
//         customerId: customer.id,
//         name: customer.name,
//         date: thisYearBday.toLocaleDateString("en-IN", {
//           day: "2-digit",
//           month: "short",
//         }),
//       }));

//     const [deviceTotal, deviceActive] = await Promise.all([
//       Device.count({ where: { tenantId: creator.tenantId, locationId } }),
//       Device.count({
//         where: {
//           tenantId: creator.tenantId,
//           locationId,
//           status: "active",
//         },
//       }),
//     ]);

//     // NEW - same "next few scheduled bookings" widget the admin/store
//     // manager dashboards already show, scoped to just this one branch
//     // (the till only cares about parties booked at its own location).
//     // Reuses the existing getUpcomingBookings() helper, no new query
//     // logic needed.
//     const upcomingBookings = await this.getUpcomingBookings(creator.tenantId, [
//       locationId,
//     ]);

//     return {
//       shift: {
//         total: Number(total.toFixed(2)),
//         cash: Number(byTender.cash.toFixed(2)),
//         card: Number(byTender.card.toFixed(2)),
//         upi: Number(byTender.upi.toFixed(2)),
//         unaccounted: Number((byTender.unaccounted ?? 0).toFixed(2)),
//         // CHANGED - bills now include direct sales and party payments.
//         count: todayTxs.length + todaySales.length + party.count,
//         breakdown, // NEW - StatusBar's Shift dropdown reads this
//         // NEW - party money on its own (already inside total / cash /
//         // card / upi above), so the till can show it as a separate line.
//         party: {
//           total: party.total,
//           count: party.count,
//           cash: party.byTender.cash,
//           card: party.byTender.card,
//           upi: party.byTender.upi,
//         },
//         // NEW - app / online money (already inside total / card / upi).
//         online: {
//           total: Number(online.total.toFixed(2)),
//           count: online.count,
//           cash: Number(online.cash.toFixed(2)),
//           card: Number(online.card.toFixed(2)),
//           upi: Number(online.upi.toFixed(2)),
//         },
//       },
//       devices: { online: deviceActive, total: deviceTotal },
//       flagged: [],
//       upcomingBirthdays,
//       upcomingBookings,
//     };
//   }
// }

// export default new DashboardService();

import { Op, col } from "sequelize";
import WalletTransaction from "../db/models/walletTransaction";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import { excludeSystemAccountCards } from "./customerVisibility";
import Location from "../db/models/location";
import DirectSale from "../db/models/directSale";
import Prize from "../db/models/prize";
import Redemption from "../db/models/redemption";
import Booking from "../db/models/booking";
import BookingPayment from "../db/models/bookingPayment";
import CustomerPackage from "../db/models/customerPackage";
import Package from "../db/models/package";
import Device from "../db/models/device";
import paymentSplitRepository from "../repositories/paymentSplit.repository";
import { getPartyCollection } from "./partyCollection.service";
import cardRefundService from "./cardRefund.service";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

// FIXED - the actual timezone bug. new Date().setHours(0,0,0,0)
// genuinely computes midnight in the SERVER's local timezone - on
// Railway that's UTC, not IST. "Today" was therefore starting at
// 5:30am IST instead of midnight IST, so anything done between
// midnight and 5:30am IST was silently attributed to "yesterday",
// and the dashboard's "today" window didn't line up with what a
// person in India genuinely means by "today." Every date boundary
// below is now computed explicitly in Asia/Kolkata.
function istTodayISO(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
function istDateKey(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
function istMidnightUTC(isoDate: string): Date {
  // An IST calendar date's midnight, expressed as the correct UTC
  // instant (IST is UTC+5:30, fixed offset, no DST).
  return new Date(`${isoDate}T00:00:00+05:30`);
}
function startOfToday(): Date {
  return istMidnightUTC(istTodayISO());
}
// Lets the dashboard show any single day, not just today. Passing no
// date keeps the existing live behavior (end bound is "right now," so
// today's numbers keep updating through the day) - a specific date
// uses the full IST 00:00-23:59:59 window instead, since a past day
// is never still "in progress."
function dayBounds(dateStr?: string): [Date, Date] {
  if (!dateStr) {
    return [startOfToday(), new Date()];
  }
  const start = istMidnightUTC(dateStr);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
  return [start, end];
}
function startOfMonth(): Date {
  const iso = istTodayISO();
  const [y, m] = iso.split("-");
  return istMidnightUTC(`${y}-${m}-01`);
}
function daysAgo(n: number): Date {
  const iso = istTodayISO();
  const d = new Date(`${iso}T00:00:00+05:30`);
  d.setUTCDate(d.getUTCDate() - n);
  return istMidnightUTC(istDateKey(d));
}
function dateKey(d: Date) {
  return istDateKey(d);
}

class DashboardService {
  // Revenue across a set of locationIds (or every branch if
  // undefined), between two dates - the one shared building block
  // both dashboards' revenue numbers are built from, so "revenue"
  // means exactly the same thing everywhere it appears.
  private async getRevenue(
    tenantId: string,
    locationIds: string[] | undefined,
    fromDate: Date,
    toDate: Date,
  ) {
    const rechargeWhere: any = {
      tenantId,
      type: "recharge",
      isReversed: false,
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    // NEW - card reissue fees. These are WalletTransaction rows with
    // type: "reissue_fee" - genuine money collected (a lost-card
    // replacement fee), which eod.service.ts already counts toward
    // its totals but this dashboard never queried for at all. This
    // was the exact cause of the EOD-vs-Dashboard revenue mismatch
    // reported.
    // FIXED (Phase D3) - unlike rechargeWhere just above, this never
    // filtered isReversed - a reversed card-reissue fee (the
    // customer was refunded, the sale undone) still counted as real
    // revenue here. Confirmed by reading the condition directly
    // before fixing it.
    const reissueWhere: any = {
      tenantId,
      type: "reissue_fee",
      isReversed: false,
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    const saleWhere: any = {
      tenantId,
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    const packageWhere: any = {
      tenantId,
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    // CHANGED - a payment on a CANCELLED booking (a voided party) is no
    // longer counted as revenue. EOD's net figures already excluded it;
    // the dashboard kept counting it, so the two disagreed.
    // NEW - a cancelled booking whose advance was KEPT (forfeited) still counts.
    const bookingWhere: any = {
      tenantId,
      [Op.or]: [
        { status: { [Op.ne]: "cancelled" } },
        { advanceForfeited: true },
      ],
    };
    if (locationIds) {
      rechargeWhere.locationId = { [Op.in]: locationIds };
      reissueWhere.locationId = { [Op.in]: locationIds };
      saleWhere.locationId = { [Op.in]: locationIds };
      packageWhere.locationId = { [Op.in]: locationIds };
      bookingWhere.locationId = { [Op.in]: locationIds };
    }

    const [
      rechargeTxs,
      reissueTxs,
      directSales,
      customerPackages,
      bookingPayments,
    ] = await Promise.all([
      WalletTransaction.findAll({ where: rechargeWhere }),
      WalletTransaction.findAll({ where: reissueWhere }),
      DirectSale.findAll({ where: saleWhere }),
      CustomerPackage.findAll({ where: packageWhere }),
      BookingPayment.findAll({
        where: { createdAt: { [Op.between]: [fromDate, toDate] } },
        include: [{ model: Booking, where: bookingWhere, attributes: [] }],
      }),
    ]);

    const rechargeTotal = rechargeTxs.reduce(
      (sum, t) => sum + parseFloat(t.finalAmount),
      0,
    );
    const reissueTotal = reissueTxs.reduce(
      (sum, t) => sum + parseFloat(t.finalAmount),
      0,
    );
    const saleTotal = directSales.reduce(
      (sum, s) => sum + parseFloat(s.totalAmount),
      0,
    );
    // FIXED (Phase D3) - the actual double-count, confirmed live
    // against a real database before this fix: package.service.ts's
    // assignPackage() creates BOTH a WalletTransaction (type:
    // "recharge", counted in rechargeTotal above) AND a
    // CustomerPackage row (amountPaid) for the SAME money, whenever a
    // card is attached and there's a real price/bonus/duration to
    // record. Summing CustomerPackage.amountPaid unconditionally
    // meant every such package sale was counted TWICE - a Rs.2000
    // package assignment made "revenue_today" read Rs.4000.
    // excludedByWalletTx mirrors assignPackage()'s own condition for
    // when it creates that WalletTransaction (cardId set AND genuine
    // value to record) - those rows are skipped here since
    // rechargeTotal already has them. A package assigned with no card
    // (or a genuinely zero-value one) never got a WalletTransaction
    // at all, so CustomerPackage.amountPaid remains its only record
    // and is correctly still counted.
    const packageTotal = customerPackages.reduce((sum, p: any) => {
      const alreadyCountedAsRecharge =
        !!p.cardId &&
        (Number(p.amountPaid) > 0 ||
          Number(p.bonusCredited) > 0 ||
          Number(p.durationHours) > 0);
      return alreadyCountedAsRecharge ? sum : sum + parseFloat(p.amountPaid);
    }, 0);
    const bookingTotal = bookingPayments.reduce(
      (sum, p) => sum + parseFloat(p.amount),
      0,
    );

    return {
      total:
        rechargeTotal + reissueTotal + saleTotal + packageTotal + bookingTotal,
      rechargeTxs,
      reissueTxs,
      directSales,
      customerPackages,
      bookingPayments,
      rechargeTotal,
      reissueTotal,
      saleTotal,
      packageTotal,
      bookingTotal,
    };
  }

  // Distinct customers with any wallet activity in the range - the
  // actual "footfall" metric, since a customer might tap in and be
  // recharged/deducted multiple times in one visit and should only
  // count once.
  private async getFootfall(
    tenantId: string,
    locationIds: string[] | undefined,
    fromDate: Date,
    toDate: Date,
  ) {
    const where: any = {
      tenantId,
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    if (locationIds) where.locationId = { [Op.in]: locationIds };

    const txs = await WalletTransaction.findAll({
      where,
      attributes: ["cardId"],
    });
    const cardIds = [...new Set(txs.map((t) => t.cardId))];
    if (cardIds.length === 0) return 0;

    const cards = await Card.findAll({
      where: { id: cardIds },
      attributes: ["customerId"],
    });
    return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
  }

  // CHANGED - replaces getTenderBreakdown(). The old one only looked at
  // card recharges (type "recharge"), so Cash / Card / UPI on the Branch
  // Dashboard never included party payments, direct sales or reissue
  // fees - while the Revenue tile above them did. That is why the tiles
  // added up to less than Revenue ("92,100 vs 60,000").
  //
  // This slices the SAME revenue getRevenue() already computed, two
  // ways at once:
  //   - by SOURCE  (card recharges, direct sales, reissue fees,
  //                 packages without a card, party payments)
  //   - by TENDER  (cash / card / upi)
  // so Cash + Card + UPI (+ other + unaccounted) always equals Revenue,
  // and the manager can see exactly where each rupee came from.
  private async getCollectionSummary(
    tenantId: string,
    rev: Awaited<ReturnType<DashboardService["getRevenue"]>>,
  ) {
    type Bucket = {
      cash: number;
      card: number;
      upi: number;
      other: number;
      unaccounted: number;
    };
    const newBucket = (): Bucket => ({
      cash: 0,
      card: 0,
      upi: 0,
      other: 0,
      unaccounted: 0,
    });
    const addMode = (b: Bucket, mode: string, amount: number) => {
      const key = String(mode).toLowerCase();
      if (key === "cash" || key === "card" || key === "upi") b[key] += amount;
      else b.other += amount;
    };

    // One walker for "rows that carry a paymentMode (or MIXED + split
    // rows)" - wallet transactions and direct sales both fit.
    const tally = async (
      rows: { id: string; paymentMode: any; amount: number }[],
    ) => {
      const b = newBucket();
      const mixed = rows.filter((r) => r.paymentMode === "MIXED");
      const splitsById = new Map<string, any[]>();
      if (mixed.length > 0) {
        const all = await Promise.all(
          mixed.map((r) =>
            paymentSplitRepository.findByTransaction(tenantId, r.id),
          ),
        );
        mixed.forEach((r, i) => splitsById.set(r.id, all[i]));
      }
      for (const r of rows) {
        if (r.paymentMode === "MIXED") {
          let splitSum = 0;
          for (const sp of splitsById.get(r.id) ?? []) {
            const amt = parseFloat(sp.amount);
            addMode(b, sp.paymentMode, amt);
            splitSum += amt;
          }
          const shortfall = Number((r.amount - splitSum).toFixed(2));
          if (Math.abs(shortfall) > 0.01) b.unaccounted += shortfall;
        } else if (r.paymentMode) {
          addMode(b, r.paymentMode, r.amount);
        } else {
          b.other += r.amount;
        }
      }
      return b;
    };

    // NEW - online (app / Razorpay) recharges have no cashier. They used to
    // sit inside "Card recharges & new cards", so staff could not tell why
    // a card/UPI figure was higher than what the machines showed. They are
    // now their own source; nothing is added or lost - the recharge source
    // just loses exactly what the online source gains.
    const isOnline = (t: { cashierId?: string | null }) =>
      t.cashierId === null || t.cashierId === undefined;
    const storeRecharge = rev.rechargeTxs.filter((t) => !isOnline(t));
    const onlineRecharge = rev.rechargeTxs.filter((t) => isOnline(t));
    const toRow = (t: (typeof rev.rechargeTxs)[number]) => ({
      id: t.id,
      paymentMode: t.paymentMode,
      amount: parseFloat(t.finalAmount),
    });
    const onlineTotal = onlineRecharge.reduce(
      (sum, t) => sum + parseFloat(t.finalAmount),
      0,
    );

    const [rechargeB, onlineB, reissueB, saleB] = await Promise.all([
      tally(storeRecharge.map(toRow)),
      tally(onlineRecharge.map(toRow)),
      tally(
        rev.reissueTxs.map((t) => ({
          id: t.id,
          paymentMode: t.paymentMode,
          amount: parseFloat(t.finalAmount),
        })),
      ),
      tally(
        rev.directSales.map((s) => ({
          id: s.id,
          paymentMode: s.paymentMode,
          amount: parseFloat(s.totalAmount),
        })),
      ),
    ]);

    // Packages sold WITHOUT a card have no wallet transaction and no
    // payment mode on record, so their money can only be shown as
    // "other". (Card-linked packages are already inside recharge.)
    const packageOnly = (rev.customerPackages as any[]).filter(
      (p) =>
        !(
          !!p.cardId &&
          (Number(p.amountPaid) > 0 ||
            Number(p.bonusCredited) > 0 ||
            Number(p.durationHours) > 0)
        ),
    );
    const packageB = newBucket();
    packageB.other = packageOnly.reduce(
      (sum, p) => sum + parseFloat(p.amountPaid),
      0,
    );

    // rev.bookingPayments already excludes voided parties (see
    // getRevenue), so this is the NET party money.
    const partyB = newBucket();
    for (const bp of rev.bookingPayments) {
      addMode(partyB, bp.tender, parseFloat(bp.amount));
    }

    const r2 = (n: number) => Number(n.toFixed(2));
    const mk = (
      key: string,
      label: string,
      count: number,
      amount: number,
      b: Bucket,
    ) => ({
      key,
      label,
      count,
      amount: r2(amount),
      cash: r2(b.cash),
      card: r2(b.card),
      upi: r2(b.upi),
      other: r2(b.other + b.unaccounted),
    });
    const sources = [
      mk(
        "recharge",
        "Card recharges & new cards",
        storeRecharge.length,
        rev.rechargeTotal - onlineTotal,
        rechargeB,
      ),
      mk(
        "online",
        "Online (app) payments",
        onlineRecharge.length,
        onlineTotal,
        onlineB,
      ),
      mk(
        "direct_sale",
        "Direct sales",
        rev.directSales.length,
        rev.saleTotal,
        saleB,
      ),
      mk(
        "reissue_fee",
        "Card reissue fees",
        rev.reissueTxs.length,
        rev.reissueTotal,
        reissueB,
      ),
      mk(
        "package_no_card",
        "Packages (no card)",
        packageOnly.length,
        rev.packageTotal,
        packageB,
      ),
      mk(
        "party",
        "Party payments",
        rev.bookingPayments.length,
        rev.bookingTotal,
        partyB,
      ),
    ].filter((x) => x.count > 0 || x.amount > 0);

    const all = [rechargeB, onlineB, reissueB, saleB, packageB, partyB];
    const sum = (k: keyof Bucket) => all.reduce((s, b) => s + b[k], 0);
    return {
      sources,
      tender: {
        cash: sum("cash"),
        card: sum("card"),
        upi: sum("upi"),
        other: sum("other"),
        unaccounted: sum("unaccounted"),
      },
      party: {
        total: r2(rev.bookingTotal),
        count: rev.bookingPayments.length,
        cash: r2(partyB.cash),
        card: r2(partyB.card),
        upi: r2(partyB.upi),
      },
      // NEW - online (app) money on its own, already inside tender above.
      online: {
        total: r2(onlineTotal),
        count: onlineRecharge.length,
        cash: r2(onlineB.cash),
        card: r2(onlineB.card),
        upi: r2(onlineB.upi),
      },
    };
  }

  // NEW - genuine Top Games, replacing the hardcoded `top_games: []`
  // placeholder that was never implemented. Groups "deduct" wallet
  // transactions (a device play) by device over the given range,
  // same pattern eod.service.ts already uses for its own Game Report.
  private async getTopGames(
    tenantId: string,
    locationIds: string[] | undefined,
    fromDate: Date,
    toDate: Date,
    limit = 5,
  ) {
    const where: any = {
      tenantId,
      type: "deduct",
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    if (locationIds) where.locationId = { [Op.in]: locationIds };

    const txs = await WalletTransaction.findAll({
      where,
      attributes: ["deviceId", "finalAmount"],
    });
    if (txs.length === 0) return [];

    const deviceIds = [
      ...new Set(txs.map((t) => t.deviceId).filter(Boolean)),
    ] as string[];
    const devices = deviceIds.length
      ? await Device.findAll({ where: { id: deviceIds } })
      : [];
    const deviceMap = new Map(devices.map((d) => [d.id, d.name]));

    const grouped = new Map<string, { playCount: number; revenue: number }>();
    for (const t of txs) {
      const key = t.deviceId ?? "unknown";
      const g = grouped.get(key) ?? { playCount: 0, revenue: 0 };
      g.playCount += 1;
      g.revenue += parseFloat(t.finalAmount);
      grouped.set(key, g);
    }

    return [...grouped.entries()]
      .map(([deviceId, g]) => ({
        id: deviceId,
        name: deviceMap.get(deviceId) ?? "Unknown device",
        playCount: g.playCount,
        revenue: Number(g.revenue.toFixed(2)),
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, limit);
  }

  // Highest lifetime-recharge customers this month, ranked - grouped
  // in memory the same way this whole service already handles
  // per-customer aggregation elsewhere, since a GROUP BY across the
  // card->customer join is more fragile than pulling the range and
  // summing here.
  private async getTopSpenders(
    tenantId: string,
    locationIds: string[] | undefined,
    limit = 10,
  ) {
    const where: any = {
      tenantId,
      type: "recharge",
      isReversed: false,
      createdAt: { [Op.gte]: startOfMonth() },
    };
    if (locationIds) where.locationId = { [Op.in]: locationIds };
    const txs = await WalletTransaction.findAll({
      where,
      attributes: ["cardId", "finalAmount"],
    });
    if (txs.length === 0) return [];

    const cardIds = [...new Set(txs.map((t) => t.cardId))];
    const cards = await Card.findAll({ where: { id: cardIds } });
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    const spendByCustomer = new Map<string, number>();
    for (const t of txs) {
      const card = cardMap.get(t.cardId);
      if (!card?.customerId) continue;
      spendByCustomer.set(
        card.customerId,
        (spendByCustomer.get(card.customerId) ?? 0) + parseFloat(t.finalAmount),
      );
    }

    const ranked = [...spendByCustomer.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);
    const topCustomerIds = ranked.map(([id]) => id);
    const customers = topCustomerIds.length
      ? await Customer.findAll({ where: { id: topCustomerIds } })
      : [];
    const customerMap = new Map(customers.map((c) => [c.id, c]));

    return ranked.map(([customerId, amount]) => ({
      id: customerId,
      name: customerMap.get(customerId)?.name ?? "Unknown",
      phone: customerMap.get(customerId)?.phone ?? "—",
      totalSpentThisMonth: Number(amount.toFixed(2)),
    }));
  }

  // Next few scheduled bookings, soonest first.
  // FIXED - this only filtered by eventDate >= today, so a booking
  // earlier TODAY (e.g. an 11:30am party, checked at 2:40pm) stayed
  // in "upcoming" for the rest of the day even though it had already
  // happened. Genuinely "upcoming" means the event's full date+time
  // hasn't passed yet, not just that its calendar date is today or
  // later - so this now pulls a slightly wider pool from the DB
  // (today's date onward, same as before) and filters it down to
  // only events whose eventDate+startTime instant is still in the
  // future, before applying the real limit.
  private async getUpcomingBookings(
    tenantId: string,
    locationIds: string[] | undefined,
    limit = 5,
  ) {
    const where: any = {
      tenantId,
      eventDate: { [Op.gte]: istTodayISO() },
      status: { [Op.ne]: "cancelled" },
    };
    if (locationIds) where.locationId = { [Op.in]: locationIds };
    const bookings = await Booking.findAll({
      where,
      include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
      order: [
        ["eventDate", "ASC"],
        ["startTime", "ASC"],
      ],
      // Fetch a wider pool than the final limit - today's already-past
      // bookings get filtered out below, so the DB limit alone could
      // otherwise hand back a page that's mostly (or entirely) stale
      // by the time it's filtered.
      limit: limit + 10,
    });

    const now = new Date();
    const stillUpcoming = bookings.filter((b: any) => {
      if (!b.eventDate) return true;
      const time = b.startTime
        ? String(b.startTime).length <= 5
          ? `${b.startTime}:00`
          : b.startTime
        : "23:59:59";
      const eventInstant = new Date(`${b.eventDate}T${time}+05:30`);
      return Number.isNaN(eventInstant.getTime()) || eventInstant >= now;
    });

    const locIds = [...new Set(stillUpcoming.map((b: any) => b.locationId))];
    const locs = locIds.length
      ? await Location.findAll({ where: { id: locIds } })
      : [];
    const locMap = new Map(locs.map((l) => [l.id, l.name]));

    return stillUpcoming.slice(0, limit).map((b: any) => ({
      id: b.id,
      guestName: b.Customer?.name ?? b.guestName ?? "Guest",
      guestPhone: b.Customer?.phone ?? b.guestPhone ?? null,
      category: b.category,
      customCategory: b.customCategory,
      eventDate: b.eventDate,
      startTime: b.startTime,
      durationHours: b.durationHours,
      guestsAdults: b.guestsAdults ?? 0,
      guestsChildren: b.guestsChildren ?? 0,
      locationName: locMap.get(b.locationId) ?? "—",
      status: b.status,
    }));
  }

  // Which packages are actually selling this month, ranked by how
  // many times each was sold.
  private async getTopPackages(
    tenantId: string,
    locationIds: string[] | undefined,
    limit = 5,
  ) {
    const where: any = { tenantId, createdAt: { [Op.gte]: startOfMonth() } };
    if (locationIds) where.locationId = { [Op.in]: locationIds };
    const assignments = await CustomerPackage.findAll({
      where,
      attributes: ["packageId", "amountPaid"],
    });
    if (assignments.length === 0) return [];

    const packageIds = [...new Set(assignments.map((a) => a.packageId))];
    const packages = await Package.findAll({ where: { id: packageIds } });
    const packageMap = new Map(packages.map((p) => [p.id, p]));

    const grouped = new Map<string, { count: number; revenue: number }>();
    for (const a of assignments) {
      const g = grouped.get(a.packageId) ?? { count: 0, revenue: 0 };
      g.count += 1;
      g.revenue += parseFloat(a.amountPaid);
      grouped.set(a.packageId, g);
    }

    return [...grouped.entries()]
      .map(([packageId, g]) => ({
        id: packageId,
        name: packageMap.get(packageId)?.name ?? "Unknown",
        type: packageMap.get(packageId)?.type ?? "other",
        salesCount: g.count,
        revenue: Number(g.revenue.toFixed(2)),
      }))
      .sort((a, b) => b.salesCount - a.salesCount)
      .slice(0, limit);
  }

  async getSuperAdminDashboard(
    creator: CreatorContext,
    selectedDate?: string,
    selectedLocationId?: string,
  ) {
    const locations = await Location.findAll({
      where: { tenantId: creator.tenantId, status: "active" },
    });

    const [dayStart, dayEnd] = dayBounds(selectedDate);

    const monthRevenue = await this.getRevenue(
      creator.tenantId,
      undefined,
      startOfMonth(),
      new Date(),
    );
    const footfall = await this.getFootfall(
      creator.tenantId,
      undefined,
      dayStart,
      dayEnd,
    );

    // Walk-in Sales accounts (Quick Sale) are not customer money owed - leave them out.
    const sysCards = await excludeSystemAccountCards(creator.tenantId);
    const [activeCards, allActiveCardsForLiability] = await Promise.all([
      Card.count({
        where: { tenantId: creator.tenantId, status: "active", ...sysCards },
      }),
      Card.findAll({
        where: { tenantId: creator.tenantId, status: "active", ...sysCards },
        attributes: ["mainBalance", "bonusBalance"],
      }),
    ]);
    const walletLiability = allActiveCardsForLiability.reduce(
      (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
      0,
    );

    // 30-day revenue trend - one query per day would be 30 round
    // trips, so pull the whole window once and group in memory
    // instead. Now includes reissue fees too, same fix as getRevenue.
    const rangeStart = daysAgo(29);
    const rangeTxs = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        type: "recharge",
        isReversed: false,
        createdAt: { [Op.gte]: rangeStart },
      },
      attributes: ["finalAmount", "createdAt"],
    });
    const rangeReissueTxs = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        type: "reissue_fee",
        createdAt: { [Op.gte]: rangeStart },
      },
      attributes: ["finalAmount", "createdAt"],
    });
    const rangeSales = await DirectSale.findAll({
      where: {
        tenantId: creator.tenantId,
        createdAt: { [Op.gte]: rangeStart },
      },
      attributes: ["totalAmount", "createdAt"],
    });
    const rangePackagesRaw = await CustomerPackage.findAll({
      where: {
        tenantId: creator.tenantId,
        createdAt: { [Op.gte]: rangeStart },
      },
      attributes: [
        "amountPaid",
        "createdAt",
        "cardId",
        "bonusCredited",
        "durationHours",
      ],
    });
    // FIXED (Phase D3) - same double-count as getRevenue() above: a
    // card-linked package assignment with real value already has its
    // own WalletTransaction counted in rangeTxs, so including its
    // CustomerPackage.amountPaid here too would count it twice in
    // both the 30-day trend chart and the revenue-source breakdown
    // below.
    const rangePackages = rangePackagesRaw.filter((p: any) => {
      const alreadyCountedAsRecharge =
        !!p.cardId &&
        (Number(p.amountPaid) > 0 ||
          Number(p.bonusCredited) > 0 ||
          Number(p.durationHours) > 0);
      return !alreadyCountedAsRecharge;
    });
    const rangeBookingPayments = await BookingPayment.findAll({
      where: { createdAt: { [Op.gte]: rangeStart } },
      include: [
        {
          model: Booking,
          where: {
            tenantId: creator.tenantId,
            [Op.or]: [
              { status: { [Op.ne]: "cancelled" } },
              { advanceForfeited: true },
            ],
          },
          attributes: [],
        },
      ],
      attributes: ["amount", "createdAt"],
    });
    const byDate = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      byDate.set(dateKey(daysAgo(29 - i)), 0);
    }
    for (const t of rangeTxs) {
      const key = dateKey(new Date(t.createdAt));
      byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
    }
    for (const t of rangeReissueTxs) {
      const key = dateKey(new Date(t.createdAt));
      byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
    }
    for (const s of rangeSales) {
      const key = dateKey(new Date(s.createdAt));
      byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
    }
    for (const p of rangePackages) {
      const key = dateKey(new Date(p.createdAt));
      byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(p.amountPaid));
    }
    for (const bp of rangeBookingPayments) {
      const key = dateKey(new Date(bp.createdAt));
      byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(bp.amount));
    }
    const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
      date,
      revenue: Number(revenue.toFixed(2)),
    }));

    // Tenant-wide revenue source split, now genuinely 5 sources
    // (reissue fees added) instead of 4.
    const revenueBreakdown = {
      recharge: Number(
        rangeTxs
          .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
          .toFixed(2),
      ),
      reissueFee: Number(
        rangeReissueTxs
          .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
          .toFixed(2),
      ),
      directSale: Number(
        rangeSales
          .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
          .toFixed(2),
      ),
      package: Number(
        rangePackages
          .reduce((sum, p) => sum + parseFloat(p.amountPaid), 0)
          .toFixed(2),
      ),
      booking: Number(
        rangeBookingPayments
          .reduce((sum, bp) => sum + parseFloat(bp.amount), 0)
          .toFixed(2),
      ),
    };

    const lastMonthStart = new Date(startOfMonth());
    lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
    const lastMonthEnd = new Date(startOfMonth().getTime() - 1);

    const branchRows = await Promise.all(
      locations.map(async (loc) => {
        const [
          todayRev,
          monthRev,
          lastMonthRev,
          foot,
          monthTxs,
          vipCount,
          newCustomers,
          totalCustomers,
          branchCards,
          branchLowStock,
        ] = await Promise.all([
          this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
          this.getRevenue(
            creator.tenantId,
            [loc.id],
            startOfMonth(),
            new Date(),
          ),
          this.getRevenue(
            creator.tenantId,
            [loc.id],
            lastMonthStart,
            lastMonthEnd,
          ),
          this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
          WalletTransaction.count({
            where: {
              tenantId: creator.tenantId,
              locationId: loc.id,
              type: "recharge",
              isReversed: false,
              createdAt: { [Op.gte]: startOfMonth() },
            },
          }),
          Customer.count({
            where: {
              tenantId: creator.tenantId,
              locationId: loc.id,
              isVip: true,
            },
          }),
          Customer.count({
            where: {
              tenantId: creator.tenantId,
              locationId: loc.id,
              createdAt: { [Op.gte]: startOfMonth() },
            },
          }),
          Customer.count({
            where: {
              tenantId: creator.tenantId,
              locationId: loc.id,
              isSystemAccount: false,
            },
          }),
          Card.findAll({
            where: {
              tenantId: creator.tenantId,
              issuedLocationId: loc.id,
              status: "active",
              ...sysCards,
            },
            attributes: ["mainBalance", "bonusBalance"],
          }),
          Prize.findAll({
            where: {
              tenantId: creator.tenantId,
              locationId: loc.id,
              stock: { [Op.lte]: col("min_stock") } as any,
            },
          }),
        ]);

        const growthPct =
          lastMonthRev.total > 0
            ? Number(
                (
                  ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
                  100
                ).toFixed(1),
              )
            : null;

        const branchLiability = branchCards.reduce(
          (sum, c) =>
            sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
          0,
        );

        return {
          id: loc.id,
          name: loc.name,
          revenue: Number(todayRev.total.toFixed(2)),
          monthRevenue: Number(monthRev.total.toFixed(2)),
          footfall: foot,
          avgTransaction:
            monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
          vipCustomers: vipCount,
          newCustomersThisMonth: newCustomers,
          totalCustomers,
          returningCustomers: Math.max(0, totalCustomers - newCustomers),
          activeCards: branchCards.length,
          walletLiability: Number(branchLiability.toFixed(2)),
          lowStockItems: branchLowStock.map((p) => ({
            id: p.id,
            name: p.name,
            stock: p.stock,
          })),
          growthPct,
          uptime: 0,
        };
      }),
    );

    let bestBranch = null;
    let worstBranch = null;
    if (branchRows.length > 1) {
      const sorted = [...branchRows].sort(
        (a, b) => b.monthRevenue - a.monthRevenue,
      );
      bestBranch = sorted[0];
      worstBranch = sorted[sorted.length - 1];
    }

    const alerts: { level: "danger" | "warning"; message: string }[] = [];
    const branchesWithLowStock = branchRows.filter(
      (b) => b.lowStockItems.length > 0,
    );
    if (branchesWithLowStock.length > 0) {
      const totalLowStockItems = branchesWithLowStock.reduce(
        (sum, b) => sum + b.lowStockItems.length,
        0,
      );
      alerts.push({
        level: "warning",
        message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
      });
    }
    const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
    if (zeroRevenueBranches.length > 0) {
      alerts.push({
        level: "warning",
        message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
      });
    }
    const decliningBranches = branchRows.filter(
      (b) => b.growthPct !== null && b.growthPct <= -15,
    );
    if (decliningBranches.length > 0) {
      alerts.push({
        level: "danger",
        message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
      });
    }

    const recentTxs = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        type: "recharge",
        isReversed: false,
        ...(selectedDate
          ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
          : {}),
      },
      order: [["createdAt", "DESC"]],
      limit: 25,
    });
    const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
    const recentCards = recentCardIds.length
      ? await Card.findAll({ where: { id: recentCardIds } })
      : [];
    const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
    const recentCustomerIds = [
      ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    const recentCustomers = recentCustomerIds.length
      ? await Customer.findAll({ where: { id: recentCustomerIds } })
      : [];
    const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
    const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

    const recentActivity = recentTxs.map((t) => {
      const card = recentCardMap.get(t.cardId);
      const customer = card?.customerId
        ? recentCustomerMap.get(card.customerId)
        : null;
      return {
        id: t.id,
        createdAt: t.createdAt,
        amount: Number(t.finalAmount),
        customerName: customer?.name ?? "Unknown",
        branchName: recentLocationMap.get(t.locationId) ?? "—",
        paymentMode: t.paymentMode,
      };
    });

    const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
    const [topSpenders, upcomingBookings, topPackages, topGames] =
      await Promise.all([
        this.getTopSpenders(creator.tenantId, widgetScope),
        this.getUpcomingBookings(creator.tenantId, widgetScope),
        this.getTopPackages(creator.tenantId, widgetScope),
        // NEW - genuinely real top games now, scoped the same way as
        // the other branch-filterable widgets above, for the
        // selected day's window.
        this.getTopGames(creator.tenantId, widgetScope, dayStart, dayEnd),
      ]);

    const deviceScopeWhere: any = { tenantId: creator.tenantId };
    if (selectedLocationId) deviceScopeWhere.locationId = selectedLocationId;
    else deviceScopeWhere.locationId = { [Op.in]: locations.map((l) => l.id) };
    const [deviceTotal, deviceActive] = await Promise.all([
      Device.count({ where: deviceScopeWhere }),
      Device.count({ where: { ...deviceScopeWhere, status: "active" } }),
    ]);

    return {
      selected_date: selectedDate || null,
      top_spenders: topSpenders,
      upcoming_bookings: upcomingBookings,
      top_packages: topPackages,
      kpis: {
        revenue_month: monthRevenue.total.toFixed(2),
        branches: locations.length,
        footfall,
        cards: activeCards,
        wallet_liability: walletLiability.toFixed(2),
        total_customers: branchRows.reduce(
          (sum, b) => sum + b.totalCustomers,
          0,
        ),
        new_customers_this_month: branchRows.reduce(
          (sum, b) => sum + b.newCustomersThisMonth,
          0,
        ),
      },
      devices: { online: deviceActive, total: deviceTotal },
      revenue_series: revenueSeries,
      revenue_breakdown: revenueBreakdown,
      branch_rows: branchRows,
      best_branch: bestBranch,
      worst_branch: worstBranch,
      recent_activity: recentActivity,
      // FIXED - genuinely real data now, not a hardcoded placeholder.
      top_games: topGames,
      top_games_is_sample_data: false,
      alerts,
    };
  }

  async getStoreManagerDashboard(
    creator: CreatorContext,
    selectedDate?: string,
  ) {
    const locationIds = creator.locationIds;
    const [dayStart, dayEnd] = dayBounds(selectedDate);

    const todayRevenue = await this.getRevenue(
      creator.tenantId,
      locationIds,
      dayStart,
      dayEnd,
    );
    const footfall = await this.getFootfall(
      creator.tenantId,
      locationIds,
      dayStart,
      dayEnd,
    );
    const collection = await this.getCollectionSummary(
      creator.tenantId,
      todayRevenue,
    );
    const tender = collection.tender;

    const [totalCustomers, newCustomersThisMonth] = await Promise.all([
      Customer.count({
        where: {
          tenantId: creator.tenantId,
          locationId: { [Op.in]: locationIds },
        },
      }),
      Customer.count({
        where: {
          tenantId: creator.tenantId,
          locationId: { [Op.in]: locationIds },
          createdAt: { [Op.gte]: startOfMonth() },
        },
      }),
    ]);

    const redemptions = await Redemption.count({
      where: {
        tenantId: creator.tenantId,
        locationId: { [Op.in]: locationIds },
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
    });

    const dayTxs = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        type: "recharge",
        isReversed: false,
        locationId: { [Op.in]: locationIds },
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
      attributes: ["finalAmount", "createdAt"],
    });
    const daySales = await DirectSale.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId: { [Op.in]: locationIds },
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
      attributes: ["totalAmount", "createdAt"],
    });
    const byHour = new Map<string, number>();
    for (let h = 0; h < 24; h++) {
      byHour.set(String(h).padStart(2, "0") + ":00", 0);
    }
    for (const t of dayTxs) {
      // FIXED - hour-of-day now genuinely read in IST, not server
      // local time - same root cause as the day-boundary bug above.
      const hour =
        new Date(t.createdAt)
          .toLocaleString("en-GB", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            hour12: false,
          })
          .padStart(2, "0") + ":00";
      byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
    }
    // NEW - party payments and reissue fees were missing from the hourly
    // chart, so its bars did not add up to Revenue.
    for (const bp of todayRevenue.bookingPayments) {
      const hour =
        new Date(bp.createdAt)
          .toLocaleString("en-GB", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            hour12: false,
          })
          .padStart(2, "0") + ":00";
      byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(bp.amount));
    }
    for (const rt of todayRevenue.reissueTxs) {
      const hour =
        new Date(rt.createdAt)
          .toLocaleString("en-GB", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            hour12: false,
          })
          .padStart(2, "0") + ":00";
      byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(rt.finalAmount));
    }
    for (const s of daySales) {
      const hour =
        new Date(s.createdAt)
          .toLocaleString("en-GB", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            hour12: false,
          })
          .padStart(2, "0") + ":00";
      byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
    }
    const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
      hour,
      revenue: Number(revenue.toFixed(2)),
    }));

    const lowStockPrizes = await Prize.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId: { [Op.in]: locationIds },
        stock: { [Op.lte]: col("min_stock") } as any,
      },
    });

    const recentTxs = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId: { [Op.in]: locationIds },
        type: "recharge",
        isReversed: false,
        ...(selectedDate
          ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
          : {}),
      },
      order: [["createdAt", "DESC"]],
      limit: 25,
    });
    const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
    const recentCards = recentCardIds.length
      ? await Card.findAll({ where: { id: recentCardIds } })
      : [];
    const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
    const recentCustomerIds = [
      ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    const recentCustomers = recentCustomerIds.length
      ? await Customer.findAll({ where: { id: recentCustomerIds } })
      : [];
    const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

    const recentActivity = recentTxs.map((t) => {
      const card = recentCardMap.get(t.cardId);
      const customer = card?.customerId
        ? recentCustomerMap.get(card.customerId)
        : null;
      return {
        id: t.id,
        createdAt: t.createdAt,
        amount: Number(t.finalAmount),
        customerName: customer?.name ?? "Unknown",
        paymentMode: t.paymentMode,
      };
    });

    const [topSpenders, upcomingBookings, topPackages, topGames] =
      await Promise.all([
        this.getTopSpenders(creator.tenantId, locationIds),
        this.getUpcomingBookings(creator.tenantId, locationIds),
        this.getTopPackages(creator.tenantId, locationIds),
        // NEW - genuinely real top games for this branch's selected
        // day window, replacing the hardcoded empty array.
        this.getTopGames(creator.tenantId, locationIds, dayStart, dayEnd),
      ]);

    const [deviceTotal, deviceActive] = await Promise.all([
      Device.count({
        where: {
          tenantId: creator.tenantId,
          locationId: { [Op.in]: locationIds },
        },
      }),
      Device.count({
        where: {
          tenantId: creator.tenantId,
          locationId: { [Op.in]: locationIds },
          status: "active",
        },
      }),
    ]);

    return {
      selected_date: selectedDate || null,
      top_spenders: topSpenders,
      upcoming_bookings: upcomingBookings,
      top_packages: topPackages,
      kpis: {
        revenue_today: todayRevenue.total.toFixed(2),
        footfall,
        active_devices: deviceActive,
        device_total: deviceTotal,
        redemptions,
        total_customers: totalCustomers,
        new_customers_this_month: newCustomersThisMonth,
        returning_customers: Math.max(
          0,
          totalCustomers - newCustomersThisMonth,
        ),
        tender: {
          cash: tender.cash.toFixed(2),
          card: tender.card.toFixed(2),
          upi: tender.upi.toFixed(2),
          unaccounted: (tender.unaccounted ?? 0).toFixed(2),
          // NEW - money with no payment mode on record (packages sold
          // without a card). Zero on most days.
          other: (tender.other ?? 0).toFixed(2),
        },
        // NEW - where today's collection came from, each source with its
        // own cash / card / UPI split. Adds up to revenue_today.
        collection_sources: collection.sources,
        // NEW - party money on its own (already inside the tiles above).
        party: collection.party,
        online: collection.online, // NEW
      },
      hourly,
      // FIXED - genuinely real data now.
      top_games: topGames,
      top_games_is_sample_data: false,
      low_stock: lowStockPrizes.map((p) => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
      })),
      recent_activity: recentActivity,
    };
  }

  async getAiInsights(creator: CreatorContext) {
    const insights: {
      title: string;
      detail: string;
      impact: "high" | "medium" | "low";
    }[] = [];

    const isSuper = creator.role === "tenant_super_admin";
    const locationIds = isSuper ? undefined : creator.locationIds;

    const monthRevenue = await this.getRevenue(
      creator.tenantId,
      locationIds,
      startOfMonth(),
      new Date(),
    );
    const lastMonthStart = new Date(startOfMonth());
    lastMonthStart.setUTCMonth(lastMonthStart.getUTCMonth() - 1);
    const lastMonthEnd = new Date(startOfMonth().getTime() - 1);
    const lastMonthRevenue = await this.getRevenue(
      creator.tenantId,
      locationIds,
      lastMonthStart,
      lastMonthEnd,
    );

    if (lastMonthRevenue.total > 0) {
      const change =
        ((monthRevenue.total - lastMonthRevenue.total) /
          lastMonthRevenue.total) *
        100;
      if (Math.abs(change) >= 5) {
        insights.push({
          title: change > 0 ? "Revenue trending up" : "Revenue trending down",
          detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
          impact:
            change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
        });
      }
    }

    const prizeWhere: any = {
      tenantId: creator.tenantId,
      stock: { [Op.lte]: col("min_stock") } as any,
    };
    if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
    const lowStockCount = await Prize.count({ where: prizeWhere });
    if (lowStockCount > 0) {
      insights.push({
        title: "Prizes need restocking",
        detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
        impact: lowStockCount >= 5 ? "high" : "medium",
      });
    }

    if (insights.length === 0) {
      insights.push({
        title: "Nothing unusual to report",
        detail:
          "Revenue and stock levels look steady - no immediate action needed.",
        impact: "low",
      });
    }

    return { source: "heuristics", insights };
  }

  async getCashierDashboard(creator: CreatorContext, locationId: string) {
    const where: any = {
      tenantId: creator.tenantId,
      locationId,
      // FIXED - this only ever matched "recharge", so a card reissue
      // fee (type: "reissue_fee") - real cash/card/upi genuinely
      // collected at this till - never showed up in the shift tiles
      // at all. Recharge/new-card-registration/package-sale all
      // already use type:"recharge" (confirmed in card.service.ts and
      // package.service.ts), so they were never the gap - reissue fee
      // was the one money-collecting type missing from this list.
      type: { [Op.in]: ["recharge", "reissue_fee"] },
      isReversed: false,
      createdAt: { [Op.gte]: startOfToday() },
    };
    const todayTxs = await WalletTransaction.findAll({ where });

    const byTender: Record<string, number> = {
      cash: 0,
      card: 0,
      upi: 0,
      unaccounted: 0,
    };
    const mixedTodayTxs = todayTxs.filter((t) => t.paymentMode === "MIXED");
    const todaySplitsByTxId = new Map<string, any[]>();
    if (mixedTodayTxs.length > 0) {
      const allSplits = await Promise.all(
        mixedTodayTxs.map((t) =>
          paymentSplitRepository.findByTransaction(creator.tenantId, t.id),
        ),
      );
      mixedTodayTxs.forEach((t, i) =>
        todaySplitsByTxId.set(t.id, allSplits[i]),
      );
    }
    // NEW - money that arrived through the app (no cashier). It stays
    // inside the totals below (it IS today's branch collection), but is
    // also counted on its own so the till can see how much of the Card /
    // UPI figure was never swiped or scanned at the counter.
    const online = { total: 0, count: 0, cash: 0, card: 0, upi: 0 };
    for (const t of todayTxs) {
      const amount = parseFloat(t.finalAmount);
      if (t.cashierId === null && t.type === "recharge") {
        online.total += amount;
        online.count += 1;
        const k = String(t.paymentMode ?? "").toLowerCase();
        if (k === "cash" || k === "card" || k === "upi") online[k] += amount;
      }
      if (t.paymentMode === "MIXED") {
        const splits = todaySplitsByTxId.get(t.id) ?? [];
        let splitSum = 0;
        for (const s of splits) {
          const key = s.paymentMode.toLowerCase();
          const splitAmount = parseFloat(s.amount);
          byTender[key] = (byTender[key] ?? 0) + splitAmount;
          splitSum += splitAmount;
        }
        const shortfall = Number((amount - splitSum).toFixed(2));
        if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
      } else if (t.paymentMode) {
        const key = t.paymentMode.toLowerCase();
        byTender[key] = (byTender[key] ?? 0) + amount;
      }
    }
    // NEW - the shift used to be card recharges + reissue fees ONLY, so
    // a party payment or a direct sale taken at this till never showed up
    // in the Shift total, the Cash / Card / UPI tiles, the bill count or
    // "Today's activity". Both are now added, each as its own line.
    const todaySales = await DirectSale.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId,
        createdAt: { [Op.gte]: startOfToday() },
      },
    });
    const mixedSales = todaySales.filter((s) => s.paymentMode === "MIXED");
    const saleSplitsById = new Map<string, any[]>();
    if (mixedSales.length > 0) {
      const allSplits = await Promise.all(
        mixedSales.map((s) =>
          paymentSplitRepository.findByTransaction(creator.tenantId, s.id),
        ),
      );
      mixedSales.forEach((s, i) => saleSplitsById.set(s.id, allSplits[i]));
    }
    let saleTotal = 0;
    for (const s of todaySales) {
      const amount = parseFloat(s.totalAmount);
      saleTotal += amount;
      if (s.paymentMode === "MIXED") {
        let splitSum = 0;
        for (const sp of saleSplitsById.get(s.id) ?? []) {
          const key = sp.paymentMode.toLowerCase();
          const splitAmount = parseFloat(sp.amount);
          byTender[key] = (byTender[key] ?? 0) + splitAmount;
          splitSum += splitAmount;
        }
        const shortfall = Number((amount - splitSum).toFixed(2));
        if (Math.abs(shortfall) > 0.01) byTender.unaccounted += shortfall;
      } else if (s.paymentMode) {
        const key = s.paymentMode.toLowerCase();
        byTender[key] = (byTender[key] ?? 0) + amount;
      } else {
        byTender.unaccounted += amount;
      }
    }

    const party = await getPartyCollection({
      tenantId: creator.tenantId,
      locationIds: [locationId],
      from: startOfToday(),
      to: new Date(),
    });
    byTender.cash += party.byTender.cash;
    byTender.card += party.byTender.card;
    byTender.upi += party.byTender.upi;

    // NEW - money handed back out of card balances today (card refunds).
    // Tiles are returned already NET of these. Reversed sales are already
    // excluded above (isReversed: false), so only balance refunds are
    // subtracted - never the same money twice. A bank refund has no tile,
    // so it only lowers the shift total.
    const refundsToday = await cardRefundService.summarize(
      creator.tenantId,
      [locationId],
      startOfToday(),
      new Date(),
    );
    byTender.cash -= refundsToday.balance.byMode.CASH;
    byTender.card -= refundsToday.balance.byMode.CARD;
    byTender.upi -= refundsToday.balance.byMode.UPI;

    const total =
      byTender.cash +
      byTender.card +
      byTender.upi +
      byTender.unaccounted -
      refundsToday.balance.byMode.BANK;

    // NEW - "what actually happened" breakdown for the StatusBar
    // Shift tile's dropdown, same spirit as the Card Categories stock
    // badge's per-category dropdown. Grouped by what the cashier did
    // (not raw tx type) so it reads like an activity log: how many
    // recharges/new cards, how many package sales, how many reissue
    // fees, and their rupee totals - independently tallyable against
    // the till, without a separate query (todayTxs is already in hand).
    const breakdownBuckets: Record<
      string,
      { label: string; count: number; amount: number }
    > = {
      recharge: { label: "Recharges & new cards", count: 0, amount: 0 },
      package: { label: "Package sales", count: 0, amount: 0 },
      reissue_fee: { label: "Card reissue fees", count: 0, amount: 0 },
      // NEW - app payments, split out of "Recharges & new cards".
      online: { label: "Online (app) payments", count: 0, amount: 0 },
      // NEW - the two lines that were missing from the shift.
      direct_sale: { label: "Direct sales", count: 0, amount: 0 },
      party: { label: "Party payments", count: 0, amount: 0 },
    };
    for (const t of todayTxs) {
      const amount = parseFloat(t.finalAmount);
      const bucketKey =
        t.type === "reissue_fee"
          ? "reissue_fee"
          : t.cashierId === null
            ? "online"
            : (t as any).packageId
              ? "package"
              : "recharge";
      breakdownBuckets[bucketKey].count += 1;
      breakdownBuckets[bucketKey].amount += amount;
    }
    breakdownBuckets.direct_sale.count = todaySales.length;
    breakdownBuckets.direct_sale.amount = saleTotal;
    breakdownBuckets.party.count = party.count;
    breakdownBuckets.party.amount = party.total;
    const breakdown: {
      key: string;
      label: string;
      count: number;
      amount: number;
      isRevenue: boolean;
    }[] = Object.entries(breakdownBuckets)
      .filter(([, v]) => v.count > 0)
      .map(([key, v]) => ({
        key,
        label: v.label,
        count: v.count,
        amount: Number(v.amount.toFixed(2)),
        isRevenue: true,
      }));

    // NEW - migrated legacy customers must never be counted as a sale
    // (type:"migration_credit", finalAmount:"0.00", no paymentMode -
    // by design, card.service.ts never lets this touch revenue), but
    // the cashier still asked to SEE it happened this shift. Queried
    // separately from `where` above (which only matches
    // recharge/reissue_fee) so it can never leak into cash/card/upi
    // or `total`. isRevenue:false tells the frontend to render this
    // bucket distinctly (e.g. grey, "not a sale") instead of as money
    // collected at the till.
    const migrationTxs = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId,
        type: "migration_credit",
        createdAt: { [Op.gte]: startOfToday() },
      },
      attributes: ["id", "amountMain", "amountBonus"],
    });
    if (migrationTxs.length > 0) {
      const migratedBalance = migrationTxs.reduce(
        (sum, t: any) =>
          sum +
          parseFloat(t.amountMain || "0") +
          parseFloat(t.amountBonus || "0"),
        0,
      );
      breakdown.push({
        key: "migration",
        label: "Customers migrated (not a sale)",
        count: migrationTxs.length,
        amount: Number(migratedBalance.toFixed(2)),
        isRevenue: false,
      });
    }

    if (refundsToday.balance.count > 0) {
      breakdown.push({
        key: "card_refund",
        label: "Card balance refunds (paid back)",
        count: refundsToday.balance.count,
        amount: Number((-refundsToday.balance.total).toFixed(2)),
        isRevenue: false,
      });
    }

    const customersWithDob = await Customer.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId,
        dob: { [Op.ne]: null },
      },
      attributes: ["id", "name", "dob"],
    });

    const today = new Date();
    const in7Days = new Date();
    in7Days.setDate(in7Days.getDate() + 7);

    const upcomingBirthdays = customersWithDob
      .map((c) => {
        const dob = new Date(c.dob as any);
        let thisYearBday = new Date(
          today.getFullYear(),
          dob.getMonth(),
          dob.getDate(),
        );
        if (thisYearBday < today) {
          thisYearBday = new Date(
            today.getFullYear() + 1,
            dob.getMonth(),
            dob.getDate(),
          );
        }
        return { customer: c, thisYearBday };
      })
      .filter(({ thisYearBday }) => thisYearBday <= in7Days)
      .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
      .map(({ customer, thisYearBday }) => ({
        id: customer.id,
        customerId: customer.id,
        name: customer.name,
        date: thisYearBday.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        }),
      }));

    const [deviceTotal, deviceActive] = await Promise.all([
      Device.count({ where: { tenantId: creator.tenantId, locationId } }),
      Device.count({
        where: {
          tenantId: creator.tenantId,
          locationId,
          status: "active",
        },
      }),
    ]);

    // NEW - same "next few scheduled bookings" widget the admin/store
    // manager dashboards already show, scoped to just this one branch
    // (the till only cares about parties booked at its own location).
    // Reuses the existing getUpcomingBookings() helper, no new query
    // logic needed.
    const upcomingBookings = await this.getUpcomingBookings(creator.tenantId, [
      locationId,
    ]);

    return {
      shift: {
        total: Number(total.toFixed(2)),
        cash: Number(byTender.cash.toFixed(2)),
        card: Number(byTender.card.toFixed(2)),
        upi: Number(byTender.upi.toFixed(2)),
        unaccounted: Number((byTender.unaccounted ?? 0).toFixed(2)),
        // CHANGED - bills now include direct sales and party payments.
        count: todayTxs.length + todaySales.length + party.count,
        // NEW - card refunds already taken out of the totals above
        refunds: {
          total: refundsToday.balance.total,
          count: refundsToday.balance.count,
          byMode: refundsToday.balance.byMode,
        },
        breakdown, // NEW - StatusBar's Shift dropdown reads this
        // NEW - party money on its own (already inside total / cash /
        // card / upi above), so the till can show it as a separate line.
        party: {
          total: party.total,
          count: party.count,
          cash: party.byTender.cash,
          card: party.byTender.card,
          upi: party.byTender.upi,
        },
        // NEW - app / online money (already inside total / card / upi).
        online: {
          total: Number(online.total.toFixed(2)),
          count: online.count,
          cash: Number(online.cash.toFixed(2)),
          card: Number(online.card.toFixed(2)),
          upi: Number(online.upi.toFixed(2)),
        },
      },
      devices: { online: deviceActive, total: deviceTotal },
      flagged: [],
      upcomingBirthdays,
      upcomingBookings,
    };
  }
}

export default new DashboardService();
