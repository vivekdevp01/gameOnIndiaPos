// // // // // src/services/dashboard.service.ts
// // // // //
// // // // // Powers both role-specific dashboards Dashboard.jsx already expects
// // // // // (useSuperAdminDashboard / useStoreManagerDashboard) - the frontend
// // // // // shape was already designed, this is what actually fills it with
// // // // // real numbers.
// // // // //
// // // // // Revenue is deliberately scoped to wallet recharges + direct sales -
// // // // // the two most frequent, direct sources of real money. Booking
// // // // // revenue isn't included yet; worth adding once this is confirmed
// // // // // working, not before.
// // // // //
// // // // // Devices online/total and "top games by plays" are DELIBERATELY
// // // // // DUMMY for now (clearly marked isSampleData: true in the response) -
// // // // // no RFID readers or device/play tracking exist yet. The frontend
// // // // // should show a "Sample data" badge on these specific sections,
// // // // // matching the existing pattern already used elsewhere in this
// // // // // codebase (useCashierDashboard's birthdaysToday placeholder).
// // // // import { Op, col } from "sequelize";
// // // // import WalletTransaction from "../db/models/walletTransaction";
// // // // import Card from "../db/models/card";
// // // // import Customer from "../db/models/customer";
// // // // import Location from "../db/models/location";
// // // // import DirectSale from "../db/models/directSale";
// // // // import Prize from "../db/models/prize";
// // // // import Redemption from "../db/models/redemption";
// // // // import paymentSplitRepository from "../repositories/paymentSplit.repository";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // function startOfToday() {
// // // //   const d = new Date();
// // // //   d.setHours(0, 0, 0, 0);
// // // //   return d;
// // // // }
// // // // // NEW - lets the dashboard show any single day, not just today.
// // // // // Passing no date keeps the existing live behavior (end bound is
// // // // // "right now," so today's numbers keep updating through the day) -
// // // // // a specific date uses the full 00:00-23:59 window instead, since a
// // // // // past day is never still "in progress."
// // // // function dayBounds(dateStr?: string): [Date, Date] {
// // // //   if (!dateStr) {
// // // //     return [startOfToday(), new Date()];
// // // //   }
// // // //   return [new Date(`${dateStr}T00:00:00`), new Date(`${dateStr}T23:59:59`)];
// // // // }
// // // // function startOfMonth() {
// // // //   const d = new Date();
// // // //   d.setDate(1);
// // // //   d.setHours(0, 0, 0, 0);
// // // //   return d;
// // // // }
// // // // function daysAgo(n: number) {
// // // //   const d = new Date();
// // // //   d.setDate(d.getDate() - n);
// // // //   d.setHours(0, 0, 0, 0);
// // // //   return d;
// // // // }
// // // // function dateKey(d: Date) {
// // // //   return d.toISOString().slice(0, 10);
// // // // }

// // // // class DashboardService {
// // // //   // Revenue across a set of locationIds (or every branch if
// // // //   // undefined), between two dates - the one shared building block
// // // //   // both dashboards' revenue numbers are built from, so "revenue"
// // // //   // means exactly the same thing everywhere it appears.
// // // //   private async getRevenue(
// // // //     tenantId: string,
// // // //     locationIds: string[] | undefined,
// // // //     fromDate: Date,
// // // //     toDate: Date,
// // // //   ) {
// // // //     const rechargeWhere: any = {
// // // //       tenantId,
// // // //       type: "recharge",
// // // //       isReversed: false,
// // // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // // //     };
// // // //     const saleWhere: any = {
// // // //       tenantId,
// // // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // // //     };
// // // //     if (locationIds) {
// // // //       rechargeWhere.locationId = { [Op.in]: locationIds };
// // // //       saleWhere.locationId = { [Op.in]: locationIds };
// // // //     }

// // // //     const [rechargeTxs, directSales] = await Promise.all([
// // // //       WalletTransaction.findAll({ where: rechargeWhere }),
// // // //       DirectSale.findAll({ where: saleWhere }),
// // // //     ]);

// // // //     const rechargeTotal = rechargeTxs.reduce(
// // // //       (sum, t) => sum + parseFloat(t.finalAmount),
// // // //       0,
// // // //     );
// // // //     const saleTotal = directSales.reduce(
// // // //       (sum, s) => sum + parseFloat(s.totalAmount),
// // // //       0,
// // // //     );

// // // //     return { total: rechargeTotal + saleTotal, rechargeTxs, directSales };
// // // //   }

// // // //   // Distinct customers with any wallet activity in the range - the
// // // //   // actual "footfall" metric, since a customer might tap in and be
// // // //   // recharged/deducted multiple times in one visit and should only
// // // //   // count once.
// // // //   private async getFootfall(
// // // //     tenantId: string,
// // // //     locationIds: string[] | undefined,
// // // //     fromDate: Date,
// // // //     toDate: Date,
// // // //   ) {
// // // //     const where: any = {
// // // //       tenantId,
// // // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // // //     };
// // // //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// // // //     const txs = await WalletTransaction.findAll({
// // // //       where,
// // // //       attributes: ["cardId"],
// // // //     });
// // // //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// // // //     if (cardIds.length === 0) return 0;

// // // //     const cards = await Card.findAll({
// // // //       where: { id: cardIds },
// // // //       attributes: ["customerId"],
// // // //     });
// // // //     return new Set(cards.map((c) => c.customerId).filter(Boolean)).size;
// // // //   }

// // // //   private async getTenderBreakdown(
// // // //     tenantId: string,
// // // //     locationIds: string[] | undefined,
// // // //     fromDate: Date,
// // // //     toDate: Date,
// // // //   ) {
// // // //     const where: any = {
// // // //       tenantId,
// // // //       type: "recharge",
// // // //       isReversed: false,
// // // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // // //     };
// // // //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// // // //     const txs = await WalletTransaction.findAll({ where });
// // // //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };

// // // //     for (const t of txs) {
// // // //       if (t.paymentMode === "MIXED") {
// // // //         const splits = await paymentSplitRepository.findByTransaction(
// // // //           tenantId,
// // // //           t.id,
// // // //         );
// // // //         for (const s of splits) {
// // // //           const key = s.paymentMode.toLowerCase();
// // // //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// // // //         }
// // // //       } else if (t.paymentMode) {
// // // //         const key = t.paymentMode.toLowerCase();
// // // //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// // // //       }
// // // //     }
// // // //     return byTender;
// // // //   }

// // // //   async getSuperAdminDashboard(creator: CreatorContext, selectedDate?: string) {
// // // //     const locations = await Location.findAll({
// // // //       where: { tenantId: creator.tenantId, status: "active" },
// // // //     });

// // // //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// // // //     const monthRevenue = await this.getRevenue(
// // // //       creator.tenantId,
// // // //       undefined,
// // // //       startOfMonth(),
// // // //       new Date(),
// // // //     );
// // // //     const footfall = await this.getFootfall(
// // // //       creator.tenantId,
// // // //       undefined,
// // // //       dayStart,
// // // //       dayEnd,
// // // //     );

// // // //     const [activeCards, allActiveCardsForLiability] = await Promise.all([
// // // //       Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
// // // //       Card.findAll({
// // // //         where: { tenantId: creator.tenantId, status: "active" },
// // // //         attributes: ["mainBalance", "bonusBalance"],
// // // //       }),
// // // //     ]);
// // // //     const walletLiability = allActiveCardsForLiability.reduce(
// // // //       (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// // // //       0,
// // // //     );

// // // //     // 30-day revenue trend - one query per day would be 30 round
// // // //     // trips, so pull the whole window once and group in memory
// // // //     // instead, same tradeoff already accepted throughout
// // // //     // report.service.ts for date-range aggregations.
// // // //     const rangeStart = daysAgo(29);
// // // //     const rangeTxs = await WalletTransaction.findAll({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         type: "recharge",
// // // //         isReversed: false,
// // // //         createdAt: { [Op.gte]: rangeStart },
// // // //       },
// // // //       attributes: ["finalAmount", "createdAt"],
// // // //     });
// // // //     const rangeSales = await DirectSale.findAll({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         createdAt: { [Op.gte]: rangeStart },
// // // //       },
// // // //       attributes: ["totalAmount", "createdAt"],
// // // //     });
// // // //     const byDate = new Map<string, number>();
// // // //     for (let i = 0; i < 30; i++) {
// // // //       byDate.set(dateKey(daysAgo(29 - i)), 0);
// // // //     }
// // // //     for (const t of rangeTxs) {
// // // //       const key = dateKey(new Date(t.createdAt));
// // // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// // // //     }
// // // //     for (const s of rangeSales) {
// // // //       const key = dateKey(new Date(s.createdAt));
// // // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
// // // //     }
// // // //     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
// // // //       date,
// // // //       revenue: Number(revenue.toFixed(2)),
// // // //     }));

// // // //     // Tenant-wide revenue source split - recharge vs direct sale, for
// // // //     // a "where is our money actually coming from" chart. Reuses the
// // // //     // same 30-day pull above rather than querying again.
// // // //     const revenueBreakdown = {
// // // //       recharge: Number(
// // // //         rangeTxs
// // // //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// // // //           .toFixed(2),
// // // //       ),
// // // //       directSale: Number(
// // // //         rangeSales
// // // //           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
// // // //           .toFixed(2),
// // // //       ),
// // // //     };

// // // //     // Real per-branch comparison, now with enough detail to actually
// // // //     // answer "which branch is doing well and which isn't" - not just
// // // //     // today's revenue, but this month's, average transaction size,
// // // //     // how many VIPs it has, how many genuinely new customers signed
// // // //     // up this month, and real month-over-month growth. This is what
// // // //     // powers the comparison chart and table on the frontend.
// // // //     const lastMonthStart = new Date(startOfMonth());
// // // //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// // // //     const lastMonthEnd = new Date(startOfMonth());
// // // //     lastMonthEnd.setMilliseconds(-1);

// // // //     const branchRows = await Promise.all(
// // // //       locations.map(async (loc) => {
// // // //         const [
// // // //           todayRev,
// // // //           monthRev,
// // // //           lastMonthRev,
// // // //           foot,
// // // //           monthTxs,
// // // //           vipCount,
// // // //           newCustomers,
// // // //           totalCustomers,
// // // //           branchCards,
// // // //           branchLowStock,
// // // //         ] = await Promise.all([
// // // //           this.getRevenue(creator.tenantId, [loc.id], dayStart, dayEnd),
// // // //           this.getRevenue(
// // // //             creator.tenantId,
// // // //             [loc.id],
// // // //             startOfMonth(),
// // // //             new Date(),
// // // //           ),
// // // //           this.getRevenue(
// // // //             creator.tenantId,
// // // //             [loc.id],
// // // //             lastMonthStart,
// // // //             lastMonthEnd,
// // // //           ),
// // // //           this.getFootfall(creator.tenantId, [loc.id], dayStart, dayEnd),
// // // //           WalletTransaction.count({
// // // //             where: {
// // // //               tenantId: creator.tenantId,
// // // //               locationId: loc.id,
// // // //               type: "recharge",
// // // //               isReversed: false,
// // // //               createdAt: { [Op.gte]: startOfMonth() },
// // // //             },
// // // //           }),
// // // //           Customer.count({
// // // //             where: {
// // // //               tenantId: creator.tenantId,
// // // //               locationId: loc.id,
// // // //               isVip: true,
// // // //             },
// // // //           }),
// // // //           Customer.count({
// // // //             where: {
// // // //               tenantId: creator.tenantId,
// // // //               locationId: loc.id,
// // // //               createdAt: { [Op.gte]: startOfMonth() },
// // // //             },
// // // //           }),
// // // //           // Total customers ever registered at this branch, not just
// // // //           // this month - needed for the "new vs returning" breakdown
// // // //           // when a specific branch is selected.
// // // //           Customer.count({
// // // //             where: { tenantId: creator.tenantId, locationId: loc.id },
// // // //           }),
// // // //           Card.findAll({
// // // //             where: {
// // // //               tenantId: creator.tenantId,
// // // //               issuedLocationId: loc.id,
// // // //               status: "active",
// // // //             },
// // // //             attributes: ["mainBalance", "bonusBalance"],
// // // //           }),
// // // //           Prize.findAll({
// // // //             where: {
// // // //               tenantId: creator.tenantId,
// // // //               locationId: loc.id,
// // // //               stock: { [Op.lte]: col("min_stock") } as any,
// // // //             },
// // // //           }),
// // // //         ]);

// // // //         const growthPct =
// // // //           lastMonthRev.total > 0
// // // //             ? Number(
// // // //                 (
// // // //                   ((monthRev.total - lastMonthRev.total) / lastMonthRev.total) *
// // // //                   100
// // // //                 ).toFixed(1),
// // // //               )
// // // //             : null; // genuinely no prior month to compare against - not the same as 0% growth

// // // //         const branchLiability = branchCards.reduce(
// // // //           (sum, c) =>
// // // //             sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// // // //           0,
// // // //         );

// // // //         return {
// // // //           id: loc.id,
// // // //           name: loc.name,
// // // //           revenue: Number(todayRev.total.toFixed(2)),
// // // //           monthRevenue: Number(monthRev.total.toFixed(2)),
// // // //           footfall: foot,
// // // //           avgTransaction:
// // // //             monthTxs > 0 ? Number((monthRev.total / monthTxs).toFixed(2)) : 0,
// // // //           vipCustomers: vipCount,
// // // //           newCustomersThisMonth: newCustomers,
// // // //           totalCustomers,
// // // //           returningCustomers: Math.max(0, totalCustomers - newCustomers),
// // // //           activeCards: branchCards.length,
// // // //           walletLiability: Number(branchLiability.toFixed(2)),
// // // //           lowStockItems: branchLowStock.map((p) => ({
// // // //             id: p.id,
// // // //             name: p.name,
// // // //             stock: p.stock,
// // // //           })),
// // // //           growthPct,
// // // //           // DUMMY - no device tracking yet, see file header note.
// // // //           uptime: 0,
// // // //         };
// // // //       }),
// // // //     );

// // // //     // Best/worst branch, by this month's revenue - the direct answer
// // // //     // to "which store is doing well and which isn't." Only computed
// // // //     // when there's more than one branch, since "best of one" isn't a
// // // //     // meaningful comparison.
// // // //     let bestBranch = null;
// // // //     let worstBranch = null;
// // // //     if (branchRows.length > 1) {
// // // //       const sorted = [...branchRows].sort(
// // // //         (a, b) => b.monthRevenue - a.monthRevenue,
// // // //       );
// // // //       bestBranch = sorted[0];
// // // //       worstBranch = sorted[sorted.length - 1];
// // // //     }

// // // //     // Real alerts, computed from actual data - not stored anywhere,
// // // //     // just derived fresh each time the dashboard loads.
// // // //     const alerts: { level: "danger" | "warning"; message: string }[] = [];
// // // //     const branchesWithLowStock = branchRows.filter(
// // // //       (b) => b.lowStockItems.length > 0,
// // // //     );
// // // //     if (branchesWithLowStock.length > 0) {
// // // //       const totalLowStockItems = branchesWithLowStock.reduce(
// // // //         (sum, b) => sum + b.lowStockItems.length,
// // // //         0,
// // // //       );
// // // //       alerts.push({
// // // //         level: "warning",
// // // //         message: `${totalLowStockItems} prize${totalLowStockItems === 1 ? "" : "s"} low on stock — ${branchesWithLowStock.map((b) => `${b.name} (${b.lowStockItems.length})`).join(", ")}`,
// // // //       });
// // // //     }
// // // //     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
// // // //     if (zeroRevenueBranches.length > 0) {
// // // //       alerts.push({
// // // //         level: "warning",
// // // //         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue ${selectedDate ? `on ${selectedDate}` : "today"}: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
// // // //       });
// // // //     }
// // // //     const decliningBranches = branchRows.filter(
// // // //       (b) => b.growthPct !== null && b.growthPct <= -15,
// // // //     );
// // // //     if (decliningBranches.length > 0) {
// // // //       alerts.push({
// // // //         level: "danger",
// // // //         message: `${decliningBranches.map((b) => b.name).join(", ")} down 15%+ vs last month - worth a closer look`,
// // // //       });
// // // //     }

// // // //     // Real recent activity feed - last 25 transactions, resolved to
// // // //     // actual customer/branch/staff names, not just raw IDs. Scoped
// // // //     // to the selected date when one is chosen, so the feed matches
// // // //     // whichever day the rest of the dashboard is showing rather than
// // // //     // always being "most recent regardless of date."
// // // //     const recentTxs = await WalletTransaction.findAll({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         type: "recharge",
// // // //         isReversed: false,
// // // //         ...(selectedDate
// // // //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// // // //           : {}),
// // // //       },
// // // //       order: [["createdAt", "DESC"]],
// // // //       limit: 25,
// // // //     });
// // // //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// // // //     const recentCards = recentCardIds.length
// // // //       ? await Card.findAll({ where: { id: recentCardIds } })
// // // //       : [];
// // // //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// // // //     const recentCustomerIds = [
// // // //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// // // //     ] as string[];
// // // //     const recentCustomers = recentCustomerIds.length
// // // //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// // // //       : [];
// // // //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));
// // // //     const recentLocationMap = new Map(locations.map((l) => [l.id, l.name]));

// // // //     const recentActivity = recentTxs.map((t) => {
// // // //       const card = recentCardMap.get(t.cardId);
// // // //       const customer = card?.customerId
// // // //         ? recentCustomerMap.get(card.customerId)
// // // //         : null;
// // // //       return {
// // // //         id: t.id,
// // // //         createdAt: t.createdAt,
// // // //         amount: Number(t.finalAmount),
// // // //         customerName: customer?.name ?? "Unknown",
// // // //         branchName: recentLocationMap.get(t.locationId) ?? "—",
// // // //         paymentMode: t.paymentMode,
// // // //       };
// // // //     });

// // // //     return {
// // // //       selected_date: selectedDate || null,
// // // //       kpis: {
// // // //         revenue_month: monthRevenue.total.toFixed(2),
// // // //         branches: locations.length,
// // // //         footfall,
// // // //         cards: activeCards,
// // // //         wallet_liability: walletLiability.toFixed(2),
// // // //         total_customers: branchRows.reduce(
// // // //           (sum, b) => sum + b.totalCustomers,
// // // //           0,
// // // //         ),
// // // //         new_customers_this_month: branchRows.reduce(
// // // //           (sum, b) => sum + b.newCustomersThisMonth,
// // // //           0,
// // // //         ),
// // // //       },
// // // //       devices: { online: 0, total: 0, isSampleData: true },
// // // //       revenue_series: revenueSeries,
// // // //       revenue_breakdown: revenueBreakdown,
// // // //       branch_rows: branchRows,
// // // //       best_branch: bestBranch,
// // // //       worst_branch: worstBranch,
// // // //       recent_activity: recentActivity,
// // // //       top_games: [],
// // // //       top_games_is_sample_data: true,
// // // //       alerts,
// // // //     };
// // // //   }

// // // //   async getStoreManagerDashboard(
// // // //     creator: CreatorContext,
// // // //     selectedDate?: string,
// // // //   ) {
// // // //     const locationIds = creator.locationIds;
// // // //     const [dayStart, dayEnd] = dayBounds(selectedDate);

// // // //     const todayRevenue = await this.getRevenue(
// // // //       creator.tenantId,
// // // //       locationIds,
// // // //       dayStart,
// // // //       dayEnd,
// // // //     );
// // // //     const footfall = await this.getFootfall(
// // // //       creator.tenantId,
// // // //       locationIds,
// // // //       dayStart,
// // // //       dayEnd,
// // // //     );
// // // //     const tender = await this.getTenderBreakdown(
// // // //       creator.tenantId,
// // // //       locationIds,
// // // //       dayStart,
// // // //       dayEnd,
// // // //     );

// // // //     // Customer breakdown for this branch specifically - total ever
// // // //     // registered here, how many are new this month, the rest are
// // // //     // returning. Mirrors the same fields branchRows already carries
// // // //     // for superadmin's per-branch drawer, so both views tell the
// // // //     // same story. Deliberately NOT date-scoped by selectedDate - this
// // // //     // is "who this branch has ever had," not tied to a single day.
// // // //     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
// // // //       Customer.count({
// // // //         where: {
// // // //           tenantId: creator.tenantId,
// // // //           locationId: { [Op.in]: locationIds },
// // // //         },
// // // //       }),
// // // //       Customer.count({
// // // //         where: {
// // // //           tenantId: creator.tenantId,
// // // //           locationId: { [Op.in]: locationIds },
// // // //           createdAt: { [Op.gte]: startOfMonth() },
// // // //         },
// // // //       }),
// // // //     ]);

// // // //     const redemptions = await Redemption.count({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         locationId: { [Op.in]: locationIds },
// // // //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// // // //       },
// // // //     });

// // // //     // Hourly breakdown for the selected day - same "pull once, group
// // // //     // in memory" tradeoff as the 30-day series above.
// // // //     const dayTxs = await WalletTransaction.findAll({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         type: "recharge",
// // // //         isReversed: false,
// // // //         locationId: { [Op.in]: locationIds },
// // // //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// // // //       },
// // // //       attributes: ["finalAmount", "createdAt"],
// // // //     });
// // // //     const daySales = await DirectSale.findAll({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         locationId: { [Op.in]: locationIds },
// // // //         createdAt: { [Op.between]: [dayStart, dayEnd] },
// // // //       },
// // // //       attributes: ["totalAmount", "createdAt"],
// // // //     });
// // // //     const byHour = new Map<string, number>();
// // // //     for (let h = 0; h < 24; h++) {
// // // //       byHour.set(String(h).padStart(2, "0") + ":00", 0);
// // // //     }
// // // //     for (const t of dayTxs) {
// // // //       const hour =
// // // //         String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
// // // //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// // // //     }
// // // //     for (const s of daySales) {
// // // //       const hour =
// // // //         String(new Date(s.createdAt).getHours()).padStart(2, "0") + ":00";
// // // //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(s.totalAmount));
// // // //     }
// // // //     const hourly = [...byHour.entries()].map(([hour, revenue]) => ({
// // // //       hour,
// // // //       revenue: Number(revenue.toFixed(2)),
// // // //     }));

// // // //     const lowStockPrizes = await Prize.findAll({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         locationId: { [Op.in]: locationIds },
// // // //         stock: { [Op.lte]: col("min_stock") } as any,
// // // //       },
// // // //     });

// // // //     // Recent activity at this branch, scoped to the selected day when
// // // //     // one is chosen - same reasoning as the superadmin version.
// // // //     const recentTxs = await WalletTransaction.findAll({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         locationId: { [Op.in]: locationIds },
// // // //         type: "recharge",
// // // //         isReversed: false,
// // // //         ...(selectedDate
// // // //           ? { createdAt: { [Op.between]: [dayStart, dayEnd] } }
// // // //           : {}),
// // // //       },
// // // //       order: [["createdAt", "DESC"]],
// // // //       limit: 25,
// // // //     });
// // // //     const recentCardIds = [...new Set(recentTxs.map((t) => t.cardId))];
// // // //     const recentCards = recentCardIds.length
// // // //       ? await Card.findAll({ where: { id: recentCardIds } })
// // // //       : [];
// // // //     const recentCardMap = new Map(recentCards.map((c) => [c.id, c]));
// // // //     const recentCustomerIds = [
// // // //       ...new Set(recentCards.map((c) => c.customerId).filter(Boolean)),
// // // //     ] as string[];
// // // //     const recentCustomers = recentCustomerIds.length
// // // //       ? await Customer.findAll({ where: { id: recentCustomerIds } })
// // // //       : [];
// // // //     const recentCustomerMap = new Map(recentCustomers.map((c) => [c.id, c]));

// // // //     const recentActivity = recentTxs.map((t) => {
// // // //       const card = recentCardMap.get(t.cardId);
// // // //       const customer = card?.customerId
// // // //         ? recentCustomerMap.get(card.customerId)
// // // //         : null;
// // // //       return {
// // // //         id: t.id,
// // // //         createdAt: t.createdAt,
// // // //         amount: Number(t.finalAmount),
// // // //         customerName: customer?.name ?? "Unknown",
// // // //         paymentMode: t.paymentMode,
// // // //       };
// // // //     });

// // // //     return {
// // // //       selected_date: selectedDate || null,
// // // //       kpis: {
// // // //         revenue_today: todayRevenue.total.toFixed(2),
// // // //         footfall,
// // // //         active_devices: 0,
// // // //         device_total: 0,
// // // //         devices_is_sample_data: true,
// // // //         redemptions,
// // // //         total_customers: totalCustomers,
// // // //         new_customers_this_month: newCustomersThisMonth,
// // // //         returning_customers: Math.max(
// // // //           0,
// // // //           totalCustomers - newCustomersThisMonth,
// // // //         ),
// // // //         tender: {
// // // //           cash: tender.cash.toFixed(2),
// // // //           card: tender.card.toFixed(2),
// // // //           upi: tender.upi.toFixed(2),
// // // //         },
// // // //       },
// // // //       hourly,
// // // //       top_games: [],
// // // //       top_games_is_sample_data: true,
// // // //       low_stock: lowStockPrizes.map((p) => ({
// // // //         id: p.id,
// // // //         name: p.name,
// // // //         stock: p.stock,
// // // //       })),
// // // //       recent_activity: recentActivity,
// // // //     };
// // // //   }
// // // //   // Simple rule-based insights, NOT an actual Claude API call - the
// // // //   // frontend already has a fallback label for exactly this case
// // // //   // ("Smart heuristics" vs "Powered by Claude Sonnet 4.6"), so this
// // // //   // returns source: "heuristics" honestly rather than pretending to
// // // //   // be AI-generated. A real LLM-backed version is a separate,
// // // //   // deliberate scope decision for later, not something to silently
// // // //   // fake here.
// // // //   async getAiInsights(creator: CreatorContext) {
// // // //     const insights: {
// // // //       title: string;
// // // //       detail: string;
// // // //       impact: "high" | "medium" | "low";
// // // //     }[] = [];

// // // //     const isSuper = creator.role === "tenant_super_admin";
// // // //     const locationIds = isSuper ? undefined : creator.locationIds;

// // // //     const monthRevenue = await this.getRevenue(
// // // //       creator.tenantId,
// // // //       locationIds,
// // // //       startOfMonth(),
// // // //       new Date(),
// // // //     );
// // // //     const lastMonthStart = new Date(startOfMonth());
// // // //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// // // //     const lastMonthEnd = new Date(startOfMonth());
// // // //     lastMonthEnd.setMilliseconds(-1);
// // // //     const lastMonthRevenue = await this.getRevenue(
// // // //       creator.tenantId,
// // // //       locationIds,
// // // //       lastMonthStart,
// // // //       lastMonthEnd,
// // // //     );

// // // //     if (lastMonthRevenue.total > 0) {
// // // //       const change =
// // // //         ((monthRevenue.total - lastMonthRevenue.total) /
// // // //           lastMonthRevenue.total) *
// // // //         100;
// // // //       if (Math.abs(change) >= 5) {
// // // //         insights.push({
// // // //           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
// // // //           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
// // // //           impact:
// // // //             change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
// // // //         });
// // // //       }
// // // //     }

// // // //     const prizeWhere: any = {
// // // //       tenantId: creator.tenantId,
// // // //       stock: { [Op.lte]: col("min_stock") } as any,
// // // //     };
// // // //     if (locationIds) prizeWhere.locationId = { [Op.in]: locationIds };
// // // //     const lowStockCount = await Prize.count({ where: prizeWhere });
// // // //     if (lowStockCount > 0) {
// // // //       insights.push({
// // // //         title: "Prizes need restocking",
// // // //         detail: `${lowStockCount} prize${lowStockCount === 1 ? " is" : "s are"} at or below its minimum stock level.`,
// // // //         impact: lowStockCount >= 5 ? "high" : "medium",
// // // //       });
// // // //     }

// // // //     if (insights.length === 0) {
// // // //       insights.push({
// // // //         title: "Nothing unusual to report",
// // // //         detail:
// // // //           "Revenue and stock levels look steady - no immediate action needed.",
// // // //         impact: "low",
// // // //       });
// // // //     }

// // // //     return { source: "heuristics", insights };
// // // //   }
// // // //   // Powers CashierPOS.jsx's own till-screen dashboard - a narrower,
// // // //   // single-branch view than either of the two above. shift and
// // // //   // birthdaysToday are genuinely real; devices/flagged stay dummy for
// // // //   // the same reason as everywhere else in this file (no reader/device
// // // //   // tracking yet) - CashierPOS.jsx already shows its own "Sample
// // // //   // data" badge for the birthday section when this returns nothing,
// // // //   // so devices/flagged being empty here doesn't need a separate flag.
// // // //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// // // //     const where: any = {
// // // //       tenantId: creator.tenantId,
// // // //       locationId,
// // // //       type: "recharge",
// // // //       isReversed: false,
// // // //       createdAt: { [Op.gte]: startOfToday() },
// // // //     };
// // // //     const todayTxs = await WalletTransaction.findAll({ where });

// // // //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };
// // // //     for (const t of todayTxs) {
// // // //       if (t.paymentMode === "MIXED") {
// // // //         const splits = await paymentSplitRepository.findByTransaction(
// // // //           creator.tenantId,
// // // //           t.id,
// // // //         );
// // // //         for (const s of splits) {
// // // //           const key = s.paymentMode.toLowerCase();
// // // //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// // // //         }
// // // //       } else if (t.paymentMode) {
// // // //         const key = t.paymentMode.toLowerCase();
// // // //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// // // //       }
// // // //     }
// // // //     const total = byTender.cash + byTender.card + byTender.upi;

// // // //     // Birthdays this week at this branch - fetched once, filtered in
// // // //     // memory (month/day match regardless of year), since a raw SQL
// // // //     // MONTH()/DAY() comparison across dialects isn't worth the
// // // //     // fragility for what's typically a small branch customer list.
// // // //     const customersWithDob = await Customer.findAll({
// // // //       where: {
// // // //         tenantId: creator.tenantId,
// // // //         locationId,
// // // //         dob: { [Op.ne]: null },
// // // //       },
// // // //       attributes: ["id", "name", "dob"],
// // // //     });

// // // //     const today = new Date();
// // // //     const in7Days = new Date();
// // // //     in7Days.setDate(in7Days.getDate() + 7);

// // // //     const upcomingBirthdays = customersWithDob
// // // //       .map((c) => {
// // // //         const dob = new Date(c.dob as any);
// // // //         // Build this year's occurrence of their birthday to compare
// // // //         // against "today through +7 days" - wrapping December into
// // // //         // January when the window crosses a year boundary.
// // // //         let thisYearBday = new Date(
// // // //           today.getFullYear(),
// // // //           dob.getMonth(),
// // // //           dob.getDate(),
// // // //         );
// // // //         if (thisYearBday < today) {
// // // //           thisYearBday = new Date(
// // // //             today.getFullYear() + 1,
// // // //             dob.getMonth(),
// // // //             dob.getDate(),
// // // //           );
// // // //         }
// // // //         return { customer: c, thisYearBday };
// // // //       })
// // // //       .filter(({ thisYearBday }) => thisYearBday <= in7Days)
// // // //       .sort((a, b) => a.thisYearBday.getTime() - b.thisYearBday.getTime())
// // // //       .map(({ customer, thisYearBday }) => ({
// // // //         id: customer.id,
// // // //         customerId: customer.id,
// // // //         name: customer.name,
// // // //         date: thisYearBday.toLocaleDateString("en-IN", {
// // // //           day: "2-digit",
// // // //           month: "short",
// // // //         }),
// // // //       }));

// // // //     return {
// // // //       shift: {
// // // //         total: Number(total.toFixed(2)),
// // // //         cash: Number(byTender.cash.toFixed(2)),
// // // //         card: Number(byTender.card.toFixed(2)),
// // // //         upi: Number(byTender.upi.toFixed(2)),
// // // //         count: todayTxs.length,
// // // //       },
// // // //       devices: { online: 0, total: 0 },
// // // //       flagged: [],
// // // //       upcomingBirthdays,
// // // //     };
// // // //   }
// // // // }

// // // // export default new DashboardService();
// // // // src/services/dashboard.service.ts
// // // //
// // // // Powers both role-specific dashboards Dashboard.jsx already expects
// // // // (useSuperAdminDashboard / useStoreManagerDashboard) - the frontend
// // // // shape was already designed, this is what actually fills it with
// // // // real numbers.
// // // //
// // // // Revenue is deliberately scoped to wallet recharges + direct sales -
// // // // the two most frequent, direct sources of real money. Booking
// // // // revenue isn't included yet; worth adding once this is confirmed
// // // // working, not before.
// // // //
// // // // Devices online/total and "top games by plays" are DELIBERATELY
// // // // DUMMY for now (clearly marked isSampleData: true in the response) -
// // // // no RFID readers or device/play tracking exist yet. The frontend
// // // // should show a "Sample data" badge on these specific sections,
// // // // matching the existing pattern already used elsewhere in this
// // // // codebase (useCashierDashboard's birthdaysToday placeholder).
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
// // // import paymentSplitRepository from "../repositories/paymentSplit.repository";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // function startOfToday() {
// // //   const d = new Date();
// // //   d.setHours(0, 0, 0, 0);
// // //   return d;
// // // }
// // // // NEW - lets the dashboard show any single day, not just today.
// // // // Passing no date keeps the existing live behavior (end bound is
// // // // "right now," so today's numbers keep updating through the day) -
// // // // a specific date uses the full 00:00-23:59 window instead, since a
// // // // past day is never still "in progress."
// // // function dayBounds(dateStr?: string): [Date, Date] {
// // //   if (!dateStr) {
// // //     return [startOfToday(), new Date()];
// // //   }
// // //   return [new Date(`${dateStr}T00:00:00`), new Date(`${dateStr}T23:59:59`)];
// // // }
// // // function startOfMonth() {
// // //   const d = new Date();
// // //   d.setDate(1);
// // //   d.setHours(0, 0, 0, 0);
// // //   return d;
// // // }
// // // function daysAgo(n: number) {
// // //   const d = new Date();
// // //   d.setDate(d.getDate() - n);
// // //   d.setHours(0, 0, 0, 0);
// // //   return d;
// // // }
// // // function dateKey(d: Date) {
// // //   return d.toISOString().slice(0, 10);
// // // }

// // // class DashboardService {
// // //   // Revenue across a set of locationIds (or every branch if
// // //   // undefined), between two dates - the one shared building block
// // //   // both dashboards' revenue numbers are built from, so "revenue"
// // //   // means exactly the same thing everywhere it appears.
// // //   //
// // //   // EXTENDED - now includes Booking and Package revenue alongside
// // //   // recharges and direct sales, since real money collected for a
// // //   // birthday party booking or a VIP package is genuine revenue that
// // //   // was previously invisible on this dashboard. Booking revenue uses
// // //   // BookingPayment.amount (what was actually collected), not
// // //   // Booking.price (the full agreed price, which may not be fully
// // //   // paid yet) - and is scoped via a join to Booking since
// // //   // BookingPayment itself doesn't carry tenantId/locationId directly.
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
// // //     const saleWhere: any = {
// // //       tenantId,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     const packageWhere: any = {
// // //       tenantId,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     const bookingWhere: any = { tenantId };
// // //     if (locationIds) {
// // //       rechargeWhere.locationId = { [Op.in]: locationIds };
// // //       saleWhere.locationId = { [Op.in]: locationIds };
// // //       packageWhere.locationId = { [Op.in]: locationIds };
// // //       bookingWhere.locationId = { [Op.in]: locationIds };
// // //     }

// // //     const [rechargeTxs, directSales, customerPackages, bookingPayments] =
// // //       await Promise.all([
// // //         WalletTransaction.findAll({ where: rechargeWhere }),
// // //         DirectSale.findAll({ where: saleWhere }),
// // //         CustomerPackage.findAll({ where: packageWhere }),
// // //         BookingPayment.findAll({
// // //           where: { createdAt: { [Op.between]: [fromDate, toDate] } },
// // //           include: [{ model: Booking, where: bookingWhere, attributes: [] }],
// // //         }),
// // //       ]);

// // //     const rechargeTotal = rechargeTxs.reduce(
// // //       (sum, t) => sum + parseFloat(t.finalAmount),
// // //       0,
// // //     );
// // //     const saleTotal = directSales.reduce(
// // //       (sum, s) => sum + parseFloat(s.totalAmount),
// // //       0,
// // //     );
// // //     const packageTotal = customerPackages.reduce(
// // //       (sum, p) => sum + parseFloat(p.amountPaid),
// // //       0,
// // //     );
// // //     const bookingTotal = bookingPayments.reduce(
// // //       (sum, p) => sum + parseFloat(p.amount),
// // //       0,
// // //     );

// // //     return {
// // //       total: rechargeTotal + saleTotal + packageTotal + bookingTotal,
// // //       rechargeTxs,
// // //       directSales,
// // //       customerPackages,
// // //       bookingPayments,
// // //       rechargeTotal,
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

// // //   private async getTenderBreakdown(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     fromDate: Date,
// // //     toDate: Date,
// // //   ) {
// // //     const where: any = {
// // //       tenantId,
// // //       type: "recharge",
// // //       isReversed: false,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// // //     const txs = await WalletTransaction.findAll({ where });
// // //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };

// // //     for (const t of txs) {
// // //       if (t.paymentMode === "MIXED") {
// // //         const splits = await paymentSplitRepository.findByTransaction(
// // //           tenantId,
// // //           t.id,
// // //         );
// // //         for (const s of splits) {
// // //           const key = s.paymentMode.toLowerCase();
// // //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// // //         }
// // //       } else if (t.paymentMode) {
// // //         const key = t.paymentMode.toLowerCase();
// // //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// // //       }
// // //     }
// // //     return byTender;
// // //   }

// // //   // VIP customers, most recently marked first - the actual answer to
// // //   // "who are they," not just a count.
// // //   private async getVipList(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     limit = 10,
// // //   ) {
// // //     const where: any = { tenantId, isVip: true };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// // //     const vips = await Customer.findAll({
// // //       where,
// // //       order: [["createdAt", "DESC"]],
// // //       limit,
// // //     });
// // //     const customerIds = vips.map((c) => c.id);
// // //     const cards = customerIds.length
// // //       ? await Card.findAll({
// // //           where: { customerId: { [Op.in]: customerIds }, status: "active" },
// // //         })
// // //       : [];
// // //     const cardByCustomer = new Map(cards.map((c) => [c.customerId, c]));

// // //     return vips.map((c) => {
// // //       const card = cardByCustomer.get(c.id);
// // //       return {
// // //         id: c.id,
// // //         name: c.name,
// // //         phone: c.phone,
// // //         balance: card
// // //           ? Number(
// // //               (
// // //                 parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
// // //               ).toFixed(2),
// // //             )
// // //           : 0,
// // //       };
// // //     });
// // //   }

// // //   // Highest lifetime-recharge customers this month, ranked - grouped
// // //   // in memory the same way this whole service already handles
// // //   // per-customer aggregation elsewhere (getCustomerActivityReport-
// // //   // style), since a GROUP BY across the card->customer join is more
// // //   // fragile than pulling the range and summing here.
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

// // //   // Next few scheduled bookings, soonest first - a real, live answer
// // //   // to "what parties are coming up," not just a link to the Bookings
// // //   // page. Falls back to guestName when there's no linked Customer
// // //   // (a walk-in booking without an account), matching the exact
// // //   // fallback pattern BookingCalendar.jsx already uses.
// // //   private async getUpcomingBookings(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     limit = 5,
// // //   ) {
// // //     const where: any = {
// // //       tenantId,
// // //       eventDate: { [Op.gte]: dateKey(new Date()) },
// // //       status: { [Op.ne]: "cancelled" },
// // //     };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// // //     const bookings = await Booking.findAll({
// // //       where,
// // //       include: [{ model: Customer, attributes: ["id", "name"] }],
// // //       order: [
// // //         ["eventDate", "ASC"],
// // //         ["startTime", "ASC"],
// // //       ],
// // //       limit,
// // //     });

// // //     return bookings.map((b: any) => ({
// // //       id: b.id,
// // //       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
// // //       category: b.category,
// // //       customCategory: b.customCategory,
// // //       eventDate: b.eventDate,
// // //       startTime: b.startTime,
// // //       status: b.status,
// // //     }));
// // //   }

// // //   // Which packages are actually selling this month, ranked by how
// // //   // many times each was sold - the "is our VIP package or birthday
// // //   // package doing better" answer.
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

// // //   async getSuperAdminDashboard(creator: CreatorContext, selectedDate?: string) {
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
// // //     // instead, same tradeoff already accepted throughout
// // //     // report.service.ts for date-range aggregations.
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
// // //     const rangeSales = await DirectSale.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         createdAt: { [Op.gte]: rangeStart },
// // //       },
// // //       attributes: ["totalAmount", "createdAt"],
// // //     });
// // //     const rangePackages = await CustomerPackage.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         createdAt: { [Op.gte]: rangeStart },
// // //       },
// // //       attributes: ["amountPaid", "createdAt"],
// // //     });
// // //     const rangeBookingPayments = await BookingPayment.findAll({
// // //       where: { createdAt: { [Op.gte]: rangeStart } },
// // //       include: [
// // //         {
// // //           model: Booking,
// // //           where: { tenantId: creator.tenantId },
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

// // //     // Tenant-wide revenue source split across all 4 real sources, for
// // //     // a genuine "where is our money actually coming from" chart.
// // //     // Reuses the same 30-day pulls above rather than querying again.
// // //     const revenueBreakdown = {
// // //       recharge: Number(
// // //         rangeTxs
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

// // //     // Real per-branch comparison, now with enough detail to actually
// // //     // answer "which branch is doing well and which isn't" - not just
// // //     // today's revenue, but this month's, average transaction size,
// // //     // how many VIPs it has, how many genuinely new customers signed
// // //     // up this month, and real month-over-month growth. This is what
// // //     // powers the comparison chart and table on the frontend.
// // //     const lastMonthStart = new Date(startOfMonth());
// // //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// // //     const lastMonthEnd = new Date(startOfMonth());
// // //     lastMonthEnd.setMilliseconds(-1);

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
// // //           // Total customers ever registered at this branch, not just
// // //           // this month - needed for the "new vs returning" breakdown
// // //           // when a specific branch is selected.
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
// // //             : null; // genuinely no prior month to compare against - not the same as 0% growth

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
// // //           // DUMMY - no device tracking yet, see file header note.
// // //           uptime: 0,
// // //         };
// // //       }),
// // //     );

// // //     // Best/worst branch, by this month's revenue - the direct answer
// // //     // to "which store is doing well and which isn't." Only computed
// // //     // when there's more than one branch, since "best of one" isn't a
// // //     // meaningful comparison.
// // //     let bestBranch = null;
// // //     let worstBranch = null;
// // //     if (branchRows.length > 1) {
// // //       const sorted = [...branchRows].sort(
// // //         (a, b) => b.monthRevenue - a.monthRevenue,
// // //       );
// // //       bestBranch = sorted[0];
// // //       worstBranch = sorted[sorted.length - 1];
// // //     }

// // //     // Real alerts, computed from actual data - not stored anywhere,
// // //     // just derived fresh each time the dashboard loads.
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

// // //     // Real recent activity feed - last 25 transactions, resolved to
// // //     // actual customer/branch/staff names, not just raw IDs. Scoped
// // //     // to the selected date when one is chosen, so the feed matches
// // //     // whichever day the rest of the dashboard is showing rather than
// // //     // always being "most recent regardless of date."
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

// // //     const [vipList, topSpenders, upcomingBookings, topPackages] =
// // //       await Promise.all([
// // //         this.getVipList(creator.tenantId, undefined),
// // //         this.getTopSpenders(creator.tenantId, undefined),
// // //         this.getUpcomingBookings(creator.tenantId, undefined),
// // //         this.getTopPackages(creator.tenantId, undefined),
// // //       ]);

// // //     return {
// // //       selected_date: selectedDate || null,
// // //       vip_list: vipList,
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
// // //       devices: { online: 0, total: 0, isSampleData: true },
// // //       revenue_series: revenueSeries,
// // //       revenue_breakdown: revenueBreakdown,
// // //       branch_rows: branchRows,
// // //       best_branch: bestBranch,
// // //       worst_branch: worstBranch,
// // //       recent_activity: recentActivity,
// // //       top_games: [],
// // //       top_games_is_sample_data: true,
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
// // //     const tender = await this.getTenderBreakdown(
// // //       creator.tenantId,
// // //       locationIds,
// // //       dayStart,
// // //       dayEnd,
// // //     );

// // //     // Customer breakdown for this branch specifically - total ever
// // //     // registered here, how many are new this month, the rest are
// // //     // returning. Mirrors the same fields branchRows already carries
// // //     // for superadmin's per-branch drawer, so both views tell the
// // //     // same story. Deliberately NOT date-scoped by selectedDate - this
// // //     // is "who this branch has ever had," not tied to a single day.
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

// // //     // Hourly breakdown for the selected day - same "pull once, group
// // //     // in memory" tradeoff as the 30-day series above.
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
// // //       const hour =
// // //         String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
// // //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// // //     }
// // //     for (const s of daySales) {
// // //       const hour =
// // //         String(new Date(s.createdAt).getHours()).padStart(2, "0") + ":00";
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

// // //     // Recent activity at this branch, scoped to the selected day when
// // //     // one is chosen - same reasoning as the superadmin version.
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

// // //     const [vipList, topSpenders, upcomingBookings, topPackages] =
// // //       await Promise.all([
// // //         this.getVipList(creator.tenantId, locationIds),
// // //         this.getTopSpenders(creator.tenantId, locationIds),
// // //         this.getUpcomingBookings(creator.tenantId, locationIds),
// // //         this.getTopPackages(creator.tenantId, locationIds),
// // //       ]);

// // //     return {
// // //       selected_date: selectedDate || null,
// // //       vip_list: vipList,
// // //       top_spenders: topSpenders,
// // //       upcoming_bookings: upcomingBookings,
// // //       top_packages: topPackages,
// // //       kpis: {
// // //         revenue_today: todayRevenue.total.toFixed(2),
// // //         footfall,
// // //         active_devices: 0,
// // //         device_total: 0,
// // //         devices_is_sample_data: true,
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
// // //         },
// // //       },
// // //       hourly,
// // //       top_games: [],
// // //       top_games_is_sample_data: true,
// // //       low_stock: lowStockPrizes.map((p) => ({
// // //         id: p.id,
// // //         name: p.name,
// // //         stock: p.stock,
// // //       })),
// // //       recent_activity: recentActivity,
// // //     };
// // //   }
// // //   // Simple rule-based insights, NOT an actual Claude API call - the
// // //   // frontend already has a fallback label for exactly this case
// // //   // ("Smart heuristics" vs "Powered by Claude Sonnet 4.6"), so this
// // //   // returns source: "heuristics" honestly rather than pretending to
// // //   // be AI-generated. A real LLM-backed version is a separate,
// // //   // deliberate scope decision for later, not something to silently
// // //   // fake here.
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
// // //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// // //     const lastMonthEnd = new Date(startOfMonth());
// // //     lastMonthEnd.setMilliseconds(-1);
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
// // //   // Powers CashierPOS.jsx's own till-screen dashboard - a narrower,
// // //   // single-branch view than either of the two above. shift and
// // //   // birthdaysToday are genuinely real; devices/flagged stay dummy for
// // //   // the same reason as everywhere else in this file (no reader/device
// // //   // tracking yet) - CashierPOS.jsx already shows its own "Sample
// // //   // data" badge for the birthday section when this returns nothing,
// // //   // so devices/flagged being empty here doesn't need a separate flag.
// // //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       type: "recharge",
// // //       isReversed: false,
// // //       createdAt: { [Op.gte]: startOfToday() },
// // //     };
// // //     const todayTxs = await WalletTransaction.findAll({ where });

// // //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };
// // //     for (const t of todayTxs) {
// // //       if (t.paymentMode === "MIXED") {
// // //         const splits = await paymentSplitRepository.findByTransaction(
// // //           creator.tenantId,
// // //           t.id,
// // //         );
// // //         for (const s of splits) {
// // //           const key = s.paymentMode.toLowerCase();
// // //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// // //         }
// // //       } else if (t.paymentMode) {
// // //         const key = t.paymentMode.toLowerCase();
// // //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// // //       }
// // //     }
// // //     const total = byTender.cash + byTender.card + byTender.upi;

// // //     // Birthdays this week at this branch - fetched once, filtered in
// // //     // memory (month/day match regardless of year), since a raw SQL
// // //     // MONTH()/DAY() comparison across dialects isn't worth the
// // //     // fragility for what's typically a small branch customer list.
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
// // //         // Build this year's occurrence of their birthday to compare
// // //         // against "today through +7 days" - wrapping December into
// // //         // January when the window crosses a year boundary.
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

// // //     return {
// // //       shift: {
// // //         total: Number(total.toFixed(2)),
// // //         cash: Number(byTender.cash.toFixed(2)),
// // //         card: Number(byTender.card.toFixed(2)),
// // //         upi: Number(byTender.upi.toFixed(2)),
// // //         count: todayTxs.length,
// // //       },
// // //       devices: { online: 0, total: 0 },
// // //       flagged: [],
// // //       upcomingBirthdays,
// // //     };
// // //   }
// // // }

// // // export default new DashboardService();
// // // src/services/dashboard.service.ts
// // //
// // // Powers both role-specific dashboards Dashboard.jsx already expects
// // // (useSuperAdminDashboard / useStoreManagerDashboard) - the frontend
// // // shape was already designed, this is what actually fills it with
// // // real numbers.
// // //
// // // Revenue is deliberately scoped to wallet recharges + direct sales -
// // // the two most frequent, direct sources of real money. Booking
// // // revenue isn't included yet; worth adding once this is confirmed
// // // working, not before.
// // //
// // // Devices online/total and "top games by plays" are DELIBERATELY
// // // DUMMY for now (clearly marked isSampleData: true in the response) -
// // // no RFID readers or device/play tracking exist yet. The frontend
// // // should show a "Sample data" badge on these specific sections,
// // // matching the existing pattern already used elsewhere in this
// // // codebase (useCashierDashboard's birthdaysToday placeholder).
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
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // function startOfToday() {
// //   const d = new Date();
// //   d.setHours(0, 0, 0, 0);
// //   return d;
// // }
// // // NEW - lets the dashboard show any single day, not just today.
// // // Passing no date keeps the existing live behavior (end bound is
// // // "right now," so today's numbers keep updating through the day) -
// // // a specific date uses the full 00:00-23:59 window instead, since a
// // // past day is never still "in progress."
// // function dayBounds(dateStr?: string): [Date, Date] {
// //   if (!dateStr) {
// //     return [startOfToday(), new Date()];
// //   }
// //   return [new Date(`${dateStr}T00:00:00`), new Date(`${dateStr}T23:59:59`)];
// // }
// // function startOfMonth() {
// //   const d = new Date();
// //   d.setDate(1);
// //   d.setHours(0, 0, 0, 0);
// //   return d;
// // }
// // function daysAgo(n: number) {
// //   const d = new Date();
// //   d.setDate(d.getDate() - n);
// //   d.setHours(0, 0, 0, 0);
// //   return d;
// // }
// // function dateKey(d: Date) {
// //   return d.toISOString().slice(0, 10);
// // }

// // class DashboardService {
// //   // Revenue across a set of locationIds (or every branch if
// //   // undefined), between two dates - the one shared building block
// //   // both dashboards' revenue numbers are built from, so "revenue"
// //   // means exactly the same thing everywhere it appears.
// //   //
// //   // EXTENDED - now includes Booking and Package revenue alongside
// //   // recharges and direct sales, since real money collected for a
// //   // birthday party booking or a VIP package is genuine revenue that
// //   // was previously invisible on this dashboard. Booking revenue uses
// //   // BookingPayment.amount (what was actually collected), not
// //   // Booking.price (the full agreed price, which may not be fully
// //   // paid yet) - and is scoped via a join to Booking since
// //   // BookingPayment itself doesn't carry tenantId/locationId directly.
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
// //     const saleWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const packageWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const bookingWhere: any = { tenantId };
// //     if (locationIds) {
// //       rechargeWhere.locationId = { [Op.in]: locationIds };
// //       saleWhere.locationId = { [Op.in]: locationIds };
// //       packageWhere.locationId = { [Op.in]: locationIds };
// //       bookingWhere.locationId = { [Op.in]: locationIds };
// //     }

// //     const [rechargeTxs, directSales, customerPackages, bookingPayments] =
// //       await Promise.all([
// //         WalletTransaction.findAll({ where: rechargeWhere }),
// //         DirectSale.findAll({ where: saleWhere }),
// //         CustomerPackage.findAll({ where: packageWhere }),
// //         BookingPayment.findAll({
// //           where: { createdAt: { [Op.between]: [fromDate, toDate] } },
// //           include: [{ model: Booking, where: bookingWhere, attributes: [] }],
// //         }),
// //       ]);

// //     const rechargeTotal = rechargeTxs.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );
// //     const saleTotal = directSales.reduce(
// //       (sum, s) => sum + parseFloat(s.totalAmount),
// //       0,
// //     );
// //     const packageTotal = customerPackages.reduce(
// //       (sum, p) => sum + parseFloat(p.amountPaid),
// //       0,
// //     );
// //     const bookingTotal = bookingPayments.reduce(
// //       (sum, p) => sum + parseFloat(p.amount),
// //       0,
// //     );

// //     return {
// //       total: rechargeTotal + saleTotal + packageTotal + bookingTotal,
// //       rechargeTxs,
// //       directSales,
// //       customerPackages,
// //       bookingPayments,
// //       rechargeTotal,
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

// //   private async getTenderBreakdown(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// //     const txs = await WalletTransaction.findAll({ where });
// //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };

// //     for (const t of txs) {
// //       if (t.paymentMode === "MIXED") {
// //         const splits = await paymentSplitRepository.findByTransaction(
// //           tenantId,
// //           t.id,
// //         );
// //         for (const s of splits) {
// //           const key = s.paymentMode.toLowerCase();
// //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// //         }
// //       } else if (t.paymentMode) {
// //         const key = t.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// //       }
// //     }
// //     return byTender;
// //   }

// //   // VIP customers, most recently marked first - the actual answer to
// //   // "who are they," not just a count.
// //   private async getVipList(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 10,
// //   ) {
// //     const where: any = { tenantId, isVip: true };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const vips = await Customer.findAll({
// //       where,
// //       order: [["createdAt", "DESC"]],
// //       limit,
// //     });
// //     const customerIds = vips.map((c) => c.id);
// //     const cards = customerIds.length
// //       ? await Card.findAll({
// //           where: { customerId: { [Op.in]: customerIds }, status: "active" },
// //         })
// //       : [];
// //     const cardByCustomer = new Map(cards.map((c) => [c.customerId, c]));

// //     return vips.map((c) => {
// //       const card = cardByCustomer.get(c.id);
// //       return {
// //         id: c.id,
// //         name: c.name,
// //         phone: c.phone,
// //         balance: card
// //           ? Number(
// //               (parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)).toFixed(2),
// //             )
// //           : 0,
// //       };
// //     });
// //   }

// //   // Highest lifetime-recharge customers this month, ranked - grouped
// //   // in memory the same way this whole service already handles
// //   // per-customer aggregation elsewhere (getCustomerActivityReport-
// //   // style), since a GROUP BY across the card->customer join is more
// //   // fragile than pulling the range and summing here.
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

// //   // Next few scheduled bookings, soonest first - a real, live answer
// //   // to "what parties are coming up," not just a link to the Bookings
// //   // page. Falls back to guestName when there's no linked Customer
// //   // (a walk-in booking without an account), matching the exact
// //   // fallback pattern BookingCalendar.jsx already uses.
// //   private async getUpcomingBookings(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 5,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       eventDate: { [Op.gte]: dateKey(new Date()) },
// //       status: { [Op.ne]: "cancelled" },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const bookings = await Booking.findAll({
// //       where,
// //       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
// //       order: [["eventDate", "ASC"], ["startTime", "ASC"]],
// //       limit,
// //     });

// //     const locIds = [...new Set(bookings.map((b: any) => b.locationId))];
// //     const locs = locIds.length
// //       ? await Location.findAll({ where: { id: locIds } })
// //       : [];
// //     const locMap = new Map(locs.map((l) => [l.id, l.name]));

// //     return bookings.map((b: any) => ({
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
// //   // many times each was sold - the "is our VIP package or birthday
// //   // package doing better" answer.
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
// //       (sum, c) =>
// //         sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
// //       0,
// //     );

// //     // 30-day revenue trend - one query per day would be 30 round
// //     // trips, so pull the whole window once and group in memory
// //     // instead, same tradeoff already accepted throughout
// //     // report.service.ts for date-range aggregations.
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
// //     const rangeSales = await DirectSale.findAll({
// //       where: { tenantId: creator.tenantId, createdAt: { [Op.gte]: rangeStart } },
// //       attributes: ["totalAmount", "createdAt"],
// //     });
// //     const rangePackages = await CustomerPackage.findAll({
// //       where: { tenantId: creator.tenantId, createdAt: { [Op.gte]: rangeStart } },
// //       attributes: ["amountPaid", "createdAt"],
// //     });
// //     const rangeBookingPayments = await BookingPayment.findAll({
// //       where: { createdAt: { [Op.gte]: rangeStart } },
// //       include: [{ model: Booking, where: { tenantId: creator.tenantId }, attributes: [] }],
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

// //     // Tenant-wide revenue source split across all 4 real sources, for
// //     // a genuine "where is our money actually coming from" chart.
// //     // Reuses the same 30-day pulls above rather than querying again.
// //     const revenueBreakdown = {
// //       recharge: Number(
// //         rangeTxs.reduce((sum, t) => sum + parseFloat(t.finalAmount), 0).toFixed(2),
// //       ),
// //       directSale: Number(
// //         rangeSales.reduce((sum, s) => sum + parseFloat(s.totalAmount), 0).toFixed(2),
// //       ),
// //       package: Number(
// //         rangePackages.reduce((sum, p) => sum + parseFloat(p.amountPaid), 0).toFixed(2),
// //       ),
// //       booking: Number(
// //         rangeBookingPayments.reduce((sum, bp) => sum + parseFloat(bp.amount), 0).toFixed(2),
// //       ),
// //     };

// //     // Real per-branch comparison, now with enough detail to actually
// //     // answer "which branch is doing well and which isn't" - not just
// //     // today's revenue, but this month's, average transaction size,
// //     // how many VIPs it has, how many genuinely new customers signed
// //     // up this month, and real month-over-month growth. This is what
// //     // powers the comparison chart and table on the frontend.
// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth());
// //     lastMonthEnd.setMilliseconds(-1);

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
// //           this.getRevenue(creator.tenantId, [loc.id], startOfMonth(), new Date()),
// //           this.getRevenue(creator.tenantId, [loc.id], lastMonthStart, lastMonthEnd),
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
// //             where: { tenantId: creator.tenantId, locationId: loc.id, isVip: true },
// //           }),
// //           Customer.count({
// //             where: {
// //               tenantId: creator.tenantId,
// //               locationId: loc.id,
// //               createdAt: { [Op.gte]: startOfMonth() },
// //             },
// //           }),
// //           // Total customers ever registered at this branch, not just
// //           // this month - needed for the "new vs returning" breakdown
// //           // when a specific branch is selected.
// //           Customer.count({
// //             where: { tenantId: creator.tenantId, locationId: loc.id },
// //           }),
// //           Card.findAll({
// //             where: { tenantId: creator.tenantId, issuedLocationId: loc.id, status: "active" },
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
// //                 (((monthRev.total - lastMonthRev.total) / lastMonthRev.total) * 100).toFixed(1),
// //               )
// //             : null; // genuinely no prior month to compare against - not the same as 0% growth

// //         const branchLiability = branchCards.reduce(
// //           (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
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
// //           // DUMMY - no device tracking yet, see file header note.
// //           uptime: 0,
// //         };
// //       }),
// //     );

// //     // Best/worst branch, by this month's revenue - the direct answer
// //     // to "which store is doing well and which isn't." Only computed
// //     // when there's more than one branch, since "best of one" isn't a
// //     // meaningful comparison.
// //     let bestBranch = null;
// //     let worstBranch = null;
// //     if (branchRows.length > 1) {
// //       const sorted = [...branchRows].sort((a, b) => b.monthRevenue - a.monthRevenue);
// //       bestBranch = sorted[0];
// //       worstBranch = sorted[sorted.length - 1];
// //     }

// //     // Real alerts, computed from actual data - not stored anywhere,
// //     // just derived fresh each time the dashboard loads.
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

// //     // Real recent activity feed - last 25 transactions, resolved to
// //     // actual customer/branch/staff names, not just raw IDs. Scoped
// //     // to the selected date when one is chosen, so the feed matches
// //     // whichever day the rest of the dashboard is showing rather than
// //     // always being "most recent regardless of date."
// //     const recentTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         type: "recharge",
// //         isReversed: false,
// //         ...(selectedDate ? { createdAt: { [Op.between]: [dayStart, dayEnd] } } : {}),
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

// //     // FIXED - the actual bug: these 4 widgets always showed the whole
// //     // tenant's data regardless of which branch was selected in the
// //     // dashboard's branch filter. widgetScope resolves to that one
// //     // branch when selectedLocationId is passed, or stays undefined
// //     // (all branches) otherwise - same "undefined means everything"
// //     // convention every other scoped query in this file already uses.
// //     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
// //     const [vipList, topSpenders, upcomingBookings, topPackages] = await Promise.all([
// //       this.getVipList(creator.tenantId, widgetScope),
// //       this.getTopSpenders(creator.tenantId, widgetScope),
// //       this.getUpcomingBookings(creator.tenantId, widgetScope),
// //       this.getTopPackages(creator.tenantId, widgetScope),
// //     ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       vip_list: vipList,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_month: monthRevenue.total.toFixed(2),
// //         branches: locations.length,
// //         footfall,
// //         cards: activeCards,
// //         wallet_liability: walletLiability.toFixed(2),
// //         total_customers: branchRows.reduce((sum, b) => sum + b.totalCustomers, 0),
// //         new_customers_this_month: branchRows.reduce(
// //           (sum, b) => sum + b.newCustomersThisMonth,
// //           0,
// //         ),
// //       },
// //       devices: { online: 0, total: 0, isSampleData: true },
// //       revenue_series: revenueSeries,
// //       revenue_breakdown: revenueBreakdown,
// //       branch_rows: branchRows,
// //       best_branch: bestBranch,
// //       worst_branch: worstBranch,
// //       recent_activity: recentActivity,
// //       top_games: [],
// //       top_games_is_sample_data: true,
// //       alerts,
// //     };
// //   }

// //   async getStoreManagerDashboard(creator: CreatorContext, selectedDate?: string) {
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
// //     const tender = await this.getTenderBreakdown(
// //       creator.tenantId,
// //       locationIds,
// //       dayStart,
// //       dayEnd,
// //     );

// //     // Customer breakdown for this branch specifically - total ever
// //     // registered here, how many are new this month, the rest are
// //     // returning. Mirrors the same fields branchRows already carries
// //     // for superadmin's per-branch drawer, so both views tell the
// //     // same story. Deliberately NOT date-scoped by selectedDate - this
// //     // is "who this branch has ever had," not tied to a single day.
// //     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
// //       Customer.count({
// //         where: { tenantId: creator.tenantId, locationId: { [Op.in]: locationIds } },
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

// //     // Hourly breakdown for the selected day - same "pull once, group
// //     // in memory" tradeoff as the 30-day series above.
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
// //       const hour = String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     for (const s of daySales) {
// //       const hour = String(new Date(s.createdAt).getHours()).padStart(2, "0") + ":00";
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

// //     // Recent activity at this branch, scoped to the selected day when
// //     // one is chosen - same reasoning as the superadmin version.
// //     const recentTxs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         locationId: { [Op.in]: locationIds },
// //         type: "recharge",
// //         isReversed: false,
// //         ...(selectedDate ? { createdAt: { [Op.between]: [dayStart, dayEnd] } } : {}),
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

// //     const [vipList, topSpenders, upcomingBookings, topPackages] = await Promise.all([
// //       this.getVipList(creator.tenantId, locationIds),
// //       this.getTopSpenders(creator.tenantId, locationIds),
// //       this.getUpcomingBookings(creator.tenantId, locationIds),
// //       this.getTopPackages(creator.tenantId, locationIds),
// //     ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       vip_list: vipList,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_today: todayRevenue.total.toFixed(2),
// //         footfall,
// //         active_devices: 0,
// //         device_total: 0,
// //         devices_is_sample_data: true,
// //         redemptions,
// //         total_customers: totalCustomers,
// //         new_customers_this_month: newCustomersThisMonth,
// //         returning_customers: Math.max(0, totalCustomers - newCustomersThisMonth),
// //         tender: {
// //           cash: tender.cash.toFixed(2),
// //           card: tender.card.toFixed(2),
// //           upi: tender.upi.toFixed(2),
// //         },
// //       },
// //       hourly,
// //       top_games: [],
// //       top_games_is_sample_data: true,
// //       low_stock: lowStockPrizes.map((p) => ({
// //         id: p.id,
// //         name: p.name,
// //         stock: p.stock,
// //       })),
// //       recent_activity: recentActivity,
// //     };
// //   }
// //   // Simple rule-based insights, NOT an actual Claude API call - the
// //   // frontend already has a fallback label for exactly this case
// //   // ("Smart heuristics" vs "Powered by Claude Sonnet 4.6"), so this
// //   // returns source: "heuristics" honestly rather than pretending to
// //   // be AI-generated. A real LLM-backed version is a separate,
// //   // deliberate scope decision for later, not something to silently
// //   // fake here.
// //   async getAiInsights(creator: CreatorContext) {
// //     const insights: { title: string; detail: string; impact: "high" | "medium" | "low" }[] = [];

// //     const isSuper = creator.role === "tenant_super_admin";
// //     const locationIds = isSuper ? undefined : creator.locationIds;

// //     const monthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       startOfMonth(),
// //       new Date(),
// //     );
// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth());
// //     lastMonthEnd.setMilliseconds(-1);
// //     const lastMonthRevenue = await this.getRevenue(
// //       creator.tenantId,
// //       locationIds,
// //       lastMonthStart,
// //       lastMonthEnd,
// //     );

// //     if (lastMonthRevenue.total > 0) {
// //       const change =
// //         ((monthRevenue.total - lastMonthRevenue.total) / lastMonthRevenue.total) * 100;
// //       if (Math.abs(change) >= 5) {
// //         insights.push({
// //           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
// //           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
// //           impact: change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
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
// //         detail: "Revenue and stock levels look steady - no immediate action needed.",
// //         impact: "low",
// //       });
// //     }

// //     return { source: "heuristics", insights };
// //   }
// //   // Powers CashierPOS.jsx's own till-screen dashboard - a narrower,
// //   // single-branch view than either of the two above. shift and
// //   // birthdaysToday are genuinely real; devices/flagged stay dummy for
// //   // the same reason as everywhere else in this file (no reader/device
// //   // tracking yet) - CashierPOS.jsx already shows its own "Sample
// //   // data" badge for the birthday section when this returns nothing,
// //   // so devices/flagged being empty here doesn't need a separate flag.
// //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       locationId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.gte]: startOfToday() },
// //     };
// //     const todayTxs = await WalletTransaction.findAll({ where });

// //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };
// //     for (const t of todayTxs) {
// //       if (t.paymentMode === "MIXED") {
// //         const splits = await paymentSplitRepository.findByTransaction(
// //           creator.tenantId,
// //           t.id,
// //         );
// //         for (const s of splits) {
// //           const key = s.paymentMode.toLowerCase();
// //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// //         }
// //       } else if (t.paymentMode) {
// //         const key = t.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// //       }
// //     }
// //     const total = byTender.cash + byTender.card + byTender.upi;

// //     // Birthdays this week at this branch - fetched once, filtered in
// //     // memory (month/day match regardless of year), since a raw SQL
// //     // MONTH()/DAY() comparison across dialects isn't worth the
// //     // fragility for what's typically a small branch customer list.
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
// //         // Build this year's occurrence of their birthday to compare
// //         // against "today through +7 days" - wrapping December into
// //         // January when the window crosses a year boundary.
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

// //     return {
// //       shift: {
// //         total: Number(total.toFixed(2)),
// //         cash: Number(byTender.cash.toFixed(2)),
// //         card: Number(byTender.card.toFixed(2)),
// //         upi: Number(byTender.upi.toFixed(2)),
// //         count: todayTxs.length,
// //       },
// //       devices: { online: 0, total: 0 },
// //       flagged: [],
// //       upcomingBirthdays,
// //     };
// //   }
// // }

// // export default new DashboardService();

// // src/services/dashboard.service.ts
// //
// // Powers both role-specific dashboards Dashboard.jsx already expects
// // (useSuperAdminDashboard / useStoreManagerDashboard) - the frontend
// // shape was already designed, this is what actually fills it with
// // real numbers.
// //
// // Revenue is deliberately scoped to wallet recharges + direct sales -
// // the two most frequent, direct sources of real money. Booking
// // revenue isn't included yet; worth adding once this is confirmed
// // working, not before.
// //
// // Devices online/total and "top games by plays" are DELIBERATELY
// // DUMMY for now (clearly marked isSampleData: true in the response) -
// // no RFID readers or device/play tracking exist yet. The frontend
// // should show a "Sample data" badge on these specific sections,
// // matching the existing pattern already used elsewhere in this
// // codebase (useCashierDashboard's birthdaysToday placeholder).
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
// import paymentSplitRepository from "../repositories/paymentSplit.repository";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// function startOfToday() {
//   const d = new Date();
//   d.setHours(0, 0, 0, 0);
//   return d;
// }
// // NEW - lets the dashboard show any single day, not just today.
// // Passing no date keeps the existing live behavior (end bound is
// // "right now," so today's numbers keep updating through the day) -
// // a specific date uses the full 00:00-23:59 window instead, since a
// // past day is never still "in progress."
// function dayBounds(dateStr?: string): [Date, Date] {
//   if (!dateStr) {
//     return [startOfToday(), new Date()];
//   }
//   return [new Date(`${dateStr}T00:00:00`), new Date(`${dateStr}T23:59:59`)];
// }
// function startOfMonth() {
//   const d = new Date();
//   d.setDate(1);
//   d.setHours(0, 0, 0, 0);
//   return d;
// }
// function daysAgo(n: number) {
//   const d = new Date();
//   d.setDate(d.getDate() - n);
//   d.setHours(0, 0, 0, 0);
//   return d;
// }
// function dateKey(d: Date) {
//   return d.toISOString().slice(0, 10);
// }

// class DashboardService {
//   // Revenue across a set of locationIds (or every branch if
//   // undefined), between two dates - the one shared building block
//   // both dashboards' revenue numbers are built from, so "revenue"
//   // means exactly the same thing everywhere it appears.
//   //
//   // EXTENDED - now includes Booking and Package revenue alongside
//   // recharges and direct sales, since real money collected for a
//   // birthday party booking or a VIP package is genuine revenue that
//   // was previously invisible on this dashboard. Booking revenue uses
//   // BookingPayment.amount (what was actually collected), not
//   // Booking.price (the full agreed price, which may not be fully
//   // paid yet) - and is scoped via a join to Booking since
//   // BookingPayment itself doesn't carry tenantId/locationId directly.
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
//     const saleWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const packageWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const bookingWhere: any = { tenantId };
//     if (locationIds) {
//       rechargeWhere.locationId = { [Op.in]: locationIds };
//       saleWhere.locationId = { [Op.in]: locationIds };
//       packageWhere.locationId = { [Op.in]: locationIds };
//       bookingWhere.locationId = { [Op.in]: locationIds };
//     }

//     const [rechargeTxs, directSales, customerPackages, bookingPayments] =
//       await Promise.all([
//         WalletTransaction.findAll({ where: rechargeWhere }),
//         DirectSale.findAll({ where: saleWhere }),
//         CustomerPackage.findAll({ where: packageWhere }),
//         BookingPayment.findAll({
//           where: { createdAt: { [Op.between]: [fromDate, toDate] } },
//           include: [{ model: Booking, where: bookingWhere, attributes: [] }],
//         }),
//       ]);

//     const rechargeTotal = rechargeTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const saleTotal = directSales.reduce(
//       (sum, s) => sum + parseFloat(s.totalAmount),
//       0,
//     );
//     const packageTotal = customerPackages.reduce(
//       (sum, p) => sum + parseFloat(p.amountPaid),
//       0,
//     );
//     const bookingTotal = bookingPayments.reduce(
//       (sum, p) => sum + parseFloat(p.amount),
//       0,
//     );

//     return {
//       total: rechargeTotal + saleTotal + packageTotal + bookingTotal,
//       rechargeTxs,
//       directSales,
//       customerPackages,
//       bookingPayments,
//       rechargeTotal,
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

//   private async getTenderBreakdown(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//   ) {
//     const where: any = {
//       tenantId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };

//     const txs = await WalletTransaction.findAll({ where });
//     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };

//     for (const t of txs) {
//       if (t.paymentMode === "MIXED") {
//         const splits = await paymentSplitRepository.findByTransaction(
//           tenantId,
//           t.id,
//         );
//         for (const s of splits) {
//           const key = s.paymentMode.toLowerCase();
//           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
//         }
//       } else if (t.paymentMode) {
//         const key = t.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
//       }
//     }
//     return byTender;
//   }

//   // Highest lifetime-recharge customers this month, ranked - grouped
//   // in memory the same way this whole service already handles
//   // per-customer aggregation elsewhere (getCustomerActivityReport-
//   // style), since a GROUP BY across the card->customer join is more
//   // fragile than pulling the range and summing here.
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

//   // Next few scheduled bookings, soonest first - a real, live answer
//   // to "what parties are coming up," not just a link to the Bookings
//   // page. Falls back to guestName when there's no linked Customer
//   // (a walk-in booking without an account), matching the exact
//   // fallback pattern BookingCalendar.jsx already uses.
//   private async getUpcomingBookings(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 5,
//   ) {
//     const where: any = {
//       tenantId,
//       eventDate: { [Op.gte]: dateKey(new Date()) },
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
//       limit,
//     });

//     const locIds = [...new Set(bookings.map((b: any) => b.locationId))];
//     const locs = locIds.length
//       ? await Location.findAll({ where: { id: locIds } })
//       : [];
//     const locMap = new Map(locs.map((l) => [l.id, l.name]));

//     return bookings.map((b: any) => ({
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
//   // many times each was sold - the "is our VIP package or birthday
//   // package doing better" answer.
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
//     // instead, same tradeoff already accepted throughout
//     // report.service.ts for date-range aggregations.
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
//     const rangeSales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const rangePackages = await CustomerPackage.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         createdAt: { [Op.gte]: rangeStart },
//       },
//       attributes: ["amountPaid", "createdAt"],
//     });
//     const rangeBookingPayments = await BookingPayment.findAll({
//       where: { createdAt: { [Op.gte]: rangeStart } },
//       include: [
//         {
//           model: Booking,
//           where: { tenantId: creator.tenantId },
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

//     // Tenant-wide revenue source split across all 4 real sources, for
//     // a genuine "where is our money actually coming from" chart.
//     // Reuses the same 30-day pulls above rather than querying again.
//     const revenueBreakdown = {
//       recharge: Number(
//         rangeTxs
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

//     // Real per-branch comparison, now with enough detail to actually
//     // answer "which branch is doing well and which isn't" - not just
//     // today's revenue, but this month's, average transaction size,
//     // how many VIPs it has, how many genuinely new customers signed
//     // up this month, and real month-over-month growth. This is what
//     // powers the comparison chart and table on the frontend.
//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth());
//     lastMonthEnd.setMilliseconds(-1);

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
//           // Total customers ever registered at this branch, not just
//           // this month - needed for the "new vs returning" breakdown
//           // when a specific branch is selected.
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
//             : null; // genuinely no prior month to compare against - not the same as 0% growth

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
//           // DUMMY - no device tracking yet, see file header note.
//           uptime: 0,
//         };
//       }),
//     );

//     // Best/worst branch, by this month's revenue - the direct answer
//     // to "which store is doing well and which isn't." Only computed
//     // when there's more than one branch, since "best of one" isn't a
//     // meaningful comparison.
//     let bestBranch = null;
//     let worstBranch = null;
//     if (branchRows.length > 1) {
//       const sorted = [...branchRows].sort(
//         (a, b) => b.monthRevenue - a.monthRevenue,
//       );
//       bestBranch = sorted[0];
//       worstBranch = sorted[sorted.length - 1];
//     }

//     // Real alerts, computed from actual data - not stored anywhere,
//     // just derived fresh each time the dashboard loads.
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

//     // Real recent activity feed - last 25 transactions, resolved to
//     // actual customer/branch/staff names, not just raw IDs. Scoped
//     // to the selected date when one is chosen, so the feed matches
//     // whichever day the rest of the dashboard is showing rather than
//     // always being "most recent regardless of date."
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

//     // FIXED - the actual bug: these 4 widgets always showed the whole
//     // tenant's data regardless of which branch was selected in the
//     // dashboard's branch filter. widgetScope resolves to that one
//     // branch when selectedLocationId is passed, or stays undefined
//     // (all branches) otherwise - same "undefined means everything"
//     // convention every other scoped query in this file already uses.
//     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
//     const [topSpenders, upcomingBookings, topPackages] = await Promise.all([
//       this.getTopSpenders(creator.tenantId, widgetScope),
//       this.getUpcomingBookings(creator.tenantId, widgetScope),
//       this.getTopPackages(creator.tenantId, widgetScope),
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
//       devices: { online: 0, total: 0, isSampleData: true },
//       revenue_series: revenueSeries,
//       revenue_breakdown: revenueBreakdown,
//       branch_rows: branchRows,
//       best_branch: bestBranch,
//       worst_branch: worstBranch,
//       recent_activity: recentActivity,
//       top_games: [],
//       top_games_is_sample_data: true,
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
//     const tender = await this.getTenderBreakdown(
//       creator.tenantId,
//       locationIds,
//       dayStart,
//       dayEnd,
//     );

//     // Customer breakdown for this branch specifically - total ever
//     // registered here, how many are new this month, the rest are
//     // returning. Mirrors the same fields branchRows already carries
//     // for superadmin's per-branch drawer, so both views tell the
//     // same story. Deliberately NOT date-scoped by selectedDate - this
//     // is "who this branch has ever had," not tied to a single day.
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

//     // Hourly breakdown for the selected day - same "pull once, group
//     // in memory" tradeoff as the 30-day series above.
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
//       const hour =
//         String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const s of daySales) {
//       const hour =
//         String(new Date(s.createdAt).getHours()).padStart(2, "0") + ":00";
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

//     // Recent activity at this branch, scoped to the selected day when
//     // one is chosen - same reasoning as the superadmin version.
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

//     const [topSpenders, upcomingBookings, topPackages] = await Promise.all([
//       this.getTopSpenders(creator.tenantId, locationIds),
//       this.getUpcomingBookings(creator.tenantId, locationIds),
//       this.getTopPackages(creator.tenantId, locationIds),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_today: todayRevenue.total.toFixed(2),
//         footfall,
//         active_devices: 0,
//         device_total: 0,
//         devices_is_sample_data: true,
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
//         },
//       },
//       hourly,
//       top_games: [],
//       top_games_is_sample_data: true,
//       low_stock: lowStockPrizes.map((p) => ({
//         id: p.id,
//         name: p.name,
//         stock: p.stock,
//       })),
//       recent_activity: recentActivity,
//     };
//   }
//   // Simple rule-based insights, NOT an actual Claude API call - the
//   // frontend already has a fallback label for exactly this case
//   // ("Smart heuristics" vs "Powered by Claude Sonnet 4.6"), so this
//   // returns source: "heuristics" honestly rather than pretending to
//   // be AI-generated. A real LLM-backed version is a separate,
//   // deliberate scope decision for later, not something to silently
//   // fake here.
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
//     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth());
//     lastMonthEnd.setMilliseconds(-1);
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
//   // Powers CashierPOS.jsx's own till-screen dashboard - a narrower,
//   // single-branch view than either of the two above. shift and
//   // birthdaysToday are genuinely real; devices/flagged stay dummy for
//   // the same reason as everywhere else in this file (no reader/device
//   // tracking yet) - CashierPOS.jsx already shows its own "Sample
//   // data" badge for the birthday section when this returns nothing,
//   // so devices/flagged being empty here doesn't need a separate flag.
//   async getCashierDashboard(creator: CreatorContext, locationId: string) {
//     const where: any = {
//       tenantId: creator.tenantId,
//       locationId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.gte]: startOfToday() },
//     };
//     const todayTxs = await WalletTransaction.findAll({ where });

//     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };
//     for (const t of todayTxs) {
//       if (t.paymentMode === "MIXED") {
//         const splits = await paymentSplitRepository.findByTransaction(
//           creator.tenantId,
//           t.id,
//         );
//         for (const s of splits) {
//           const key = s.paymentMode.toLowerCase();
//           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
//         }
//       } else if (t.paymentMode) {
//         const key = t.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
//       }
//     }
//     const total = byTender.cash + byTender.card + byTender.upi;

//     // Birthdays this week at this branch - fetched once, filtered in
//     // memory (month/day match regardless of year), since a raw SQL
//     // MONTH()/DAY() comparison across dialects isn't worth the
//     // fragility for what's typically a small branch customer list.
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
//         // Build this year's occurrence of their birthday to compare
//         // against "today through +7 days" - wrapping December into
//         // January when the window crosses a year boundary.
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

//     return {
//       shift: {
//         total: Number(total.toFixed(2)),
//         cash: Number(byTender.cash.toFixed(2)),
//         card: Number(byTender.card.toFixed(2)),
//         upi: Number(byTender.upi.toFixed(2)),
//         count: todayTxs.length,
//       },
//       devices: { online: 0, total: 0 },
//       flagged: [],
//       upcomingBirthdays,
//     };
//   }
// }

// export default new DashboardService();

// // // // src/services/dashboard.service.ts
// // // //
// // // // Powers both role-specific dashboards Dashboard.jsx already expects
// // // // (useSuperAdminDashboard / useStoreManagerDashboard) - the frontend
// // // // shape was already designed, this is what actually fills it with
// // // // real numbers.
// // // //
// // // // Revenue is deliberately scoped to wallet recharges + direct sales -
// // // // the two most frequent, direct sources of real money. Booking
// // // // revenue isn't included yet; worth adding once this is confirmed
// // // // working, not before.
// // // //
// // // // Devices online/total and "top games by plays" are DELIBERATELY
// // // // DUMMY for now (clearly marked isSampleData: true in the response) -
// // // // no RFID readers or device/play tracking exist yet. The frontend
// // // // should show a "Sample data" badge on these specific sections,
// // // // matching the existing pattern already used elsewhere in this
// // // // codebase (useCashierDashboard's birthdaysToday placeholder).
// // // import { Op, col } from "sequelize";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import Card from "../db/models/card";
// // // import Customer from "../db/models/customer";
// // // import Location from "../db/models/location";
// // // import DirectSale from "../db/models/directSale";
// // // import Prize from "../db/models/prize";
// // // import Redemption from "../db/models/redemption";
// // // import paymentSplitRepository from "../repositories/paymentSplit.repository";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // function startOfToday() {
// // //   const d = new Date();
// // //   d.setHours(0, 0, 0, 0);
// // //   return d;
// // // }
// // // // NEW - lets the dashboard show any single day, not just today.
// // // // Passing no date keeps the existing live behavior (end bound is
// // // // "right now," so today's numbers keep updating through the day) -
// // // // a specific date uses the full 00:00-23:59 window instead, since a
// // // // past day is never still "in progress."
// // // function dayBounds(dateStr?: string): [Date, Date] {
// // //   if (!dateStr) {
// // //     return [startOfToday(), new Date()];
// // //   }
// // //   return [new Date(`${dateStr}T00:00:00`), new Date(`${dateStr}T23:59:59`)];
// // // }
// // // function startOfMonth() {
// // //   const d = new Date();
// // //   d.setDate(1);
// // //   d.setHours(0, 0, 0, 0);
// // //   return d;
// // // }
// // // function daysAgo(n: number) {
// // //   const d = new Date();
// // //   d.setDate(d.getDate() - n);
// // //   d.setHours(0, 0, 0, 0);
// // //   return d;
// // // }
// // // function dateKey(d: Date) {
// // //   return d.toISOString().slice(0, 10);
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
// // //     const saleWhere: any = {
// // //       tenantId,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     if (locationIds) {
// // //       rechargeWhere.locationId = { [Op.in]: locationIds };
// // //       saleWhere.locationId = { [Op.in]: locationIds };
// // //     }

// // //     const [rechargeTxs, directSales] = await Promise.all([
// // //       WalletTransaction.findAll({ where: rechargeWhere }),
// // //       DirectSale.findAll({ where: saleWhere }),
// // //     ]);

// // //     const rechargeTotal = rechargeTxs.reduce(
// // //       (sum, t) => sum + parseFloat(t.finalAmount),
// // //       0,
// // //     );
// // //     const saleTotal = directSales.reduce(
// // //       (sum, s) => sum + parseFloat(s.totalAmount),
// // //       0,
// // //     );

// // //     return { total: rechargeTotal + saleTotal, rechargeTxs, directSales };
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

// // //   private async getTenderBreakdown(
// // //     tenantId: string,
// // //     locationIds: string[] | undefined,
// // //     fromDate: Date,
// // //     toDate: Date,
// // //   ) {
// // //     const where: any = {
// // //       tenantId,
// // //       type: "recharge",
// // //       isReversed: false,
// // //       createdAt: { [Op.between]: [fromDate, toDate] },
// // //     };
// // //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// // //     const txs = await WalletTransaction.findAll({ where });
// // //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };

// // //     for (const t of txs) {
// // //       if (t.paymentMode === "MIXED") {
// // //         const splits = await paymentSplitRepository.findByTransaction(
// // //           tenantId,
// // //           t.id,
// // //         );
// // //         for (const s of splits) {
// // //           const key = s.paymentMode.toLowerCase();
// // //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// // //         }
// // //       } else if (t.paymentMode) {
// // //         const key = t.paymentMode.toLowerCase();
// // //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// // //       }
// // //     }
// // //     return byTender;
// // //   }

// // //   async getSuperAdminDashboard(creator: CreatorContext, selectedDate?: string) {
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
// // //     // instead, same tradeoff already accepted throughout
// // //     // report.service.ts for date-range aggregations.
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
// // //     const rangeSales = await DirectSale.findAll({
// // //       where: {
// // //         tenantId: creator.tenantId,
// // //         createdAt: { [Op.gte]: rangeStart },
// // //       },
// // //       attributes: ["totalAmount", "createdAt"],
// // //     });
// // //     const byDate = new Map<string, number>();
// // //     for (let i = 0; i < 30; i++) {
// // //       byDate.set(dateKey(daysAgo(29 - i)), 0);
// // //     }
// // //     for (const t of rangeTxs) {
// // //       const key = dateKey(new Date(t.createdAt));
// // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(t.finalAmount));
// // //     }
// // //     for (const s of rangeSales) {
// // //       const key = dateKey(new Date(s.createdAt));
// // //       byDate.set(key, (byDate.get(key) ?? 0) + parseFloat(s.totalAmount));
// // //     }
// // //     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
// // //       date,
// // //       revenue: Number(revenue.toFixed(2)),
// // //     }));

// // //     // Tenant-wide revenue source split - recharge vs direct sale, for
// // //     // a "where is our money actually coming from" chart. Reuses the
// // //     // same 30-day pull above rather than querying again.
// // //     const revenueBreakdown = {
// // //       recharge: Number(
// // //         rangeTxs
// // //           .reduce((sum, t) => sum + parseFloat(t.finalAmount), 0)
// // //           .toFixed(2),
// // //       ),
// // //       directSale: Number(
// // //         rangeSales
// // //           .reduce((sum, s) => sum + parseFloat(s.totalAmount), 0)
// // //           .toFixed(2),
// // //       ),
// // //     };

// // //     // Real per-branch comparison, now with enough detail to actually
// // //     // answer "which branch is doing well and which isn't" - not just
// // //     // today's revenue, but this month's, average transaction size,
// // //     // how many VIPs it has, how many genuinely new customers signed
// // //     // up this month, and real month-over-month growth. This is what
// // //     // powers the comparison chart and table on the frontend.
// // //     const lastMonthStart = new Date(startOfMonth());
// // //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// // //     const lastMonthEnd = new Date(startOfMonth());
// // //     lastMonthEnd.setMilliseconds(-1);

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
// // //           // Total customers ever registered at this branch, not just
// // //           // this month - needed for the "new vs returning" breakdown
// // //           // when a specific branch is selected.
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
// // //             : null; // genuinely no prior month to compare against - not the same as 0% growth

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
// // //           // DUMMY - no device tracking yet, see file header note.
// // //           uptime: 0,
// // //         };
// // //       }),
// // //     );

// // //     // Best/worst branch, by this month's revenue - the direct answer
// // //     // to "which store is doing well and which isn't." Only computed
// // //     // when there's more than one branch, since "best of one" isn't a
// // //     // meaningful comparison.
// // //     let bestBranch = null;
// // //     let worstBranch = null;
// // //     if (branchRows.length > 1) {
// // //       const sorted = [...branchRows].sort(
// // //         (a, b) => b.monthRevenue - a.monthRevenue,
// // //       );
// // //       bestBranch = sorted[0];
// // //       worstBranch = sorted[sorted.length - 1];
// // //     }

// // //     // Real alerts, computed from actual data - not stored anywhere,
// // //     // just derived fresh each time the dashboard loads.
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

// // //     // Real recent activity feed - last 25 transactions, resolved to
// // //     // actual customer/branch/staff names, not just raw IDs. Scoped
// // //     // to the selected date when one is chosen, so the feed matches
// // //     // whichever day the rest of the dashboard is showing rather than
// // //     // always being "most recent regardless of date."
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

// // //     return {
// // //       selected_date: selectedDate || null,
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
// // //       devices: { online: 0, total: 0, isSampleData: true },
// // //       revenue_series: revenueSeries,
// // //       revenue_breakdown: revenueBreakdown,
// // //       branch_rows: branchRows,
// // //       best_branch: bestBranch,
// // //       worst_branch: worstBranch,
// // //       recent_activity: recentActivity,
// // //       top_games: [],
// // //       top_games_is_sample_data: true,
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
// // //     const tender = await this.getTenderBreakdown(
// // //       creator.tenantId,
// // //       locationIds,
// // //       dayStart,
// // //       dayEnd,
// // //     );

// // //     // Customer breakdown for this branch specifically - total ever
// // //     // registered here, how many are new this month, the rest are
// // //     // returning. Mirrors the same fields branchRows already carries
// // //     // for superadmin's per-branch drawer, so both views tell the
// // //     // same story. Deliberately NOT date-scoped by selectedDate - this
// // //     // is "who this branch has ever had," not tied to a single day.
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

// // //     // Hourly breakdown for the selected day - same "pull once, group
// // //     // in memory" tradeoff as the 30-day series above.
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
// // //       const hour =
// // //         String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
// // //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// // //     }
// // //     for (const s of daySales) {
// // //       const hour =
// // //         String(new Date(s.createdAt).getHours()).padStart(2, "0") + ":00";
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

// // //     // Recent activity at this branch, scoped to the selected day when
// // //     // one is chosen - same reasoning as the superadmin version.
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

// // //     return {
// // //       selected_date: selectedDate || null,
// // //       kpis: {
// // //         revenue_today: todayRevenue.total.toFixed(2),
// // //         footfall,
// // //         active_devices: 0,
// // //         device_total: 0,
// // //         devices_is_sample_data: true,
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
// // //         },
// // //       },
// // //       hourly,
// // //       top_games: [],
// // //       top_games_is_sample_data: true,
// // //       low_stock: lowStockPrizes.map((p) => ({
// // //         id: p.id,
// // //         name: p.name,
// // //         stock: p.stock,
// // //       })),
// // //       recent_activity: recentActivity,
// // //     };
// // //   }
// // //   // Simple rule-based insights, NOT an actual Claude API call - the
// // //   // frontend already has a fallback label for exactly this case
// // //   // ("Smart heuristics" vs "Powered by Claude Sonnet 4.6"), so this
// // //   // returns source: "heuristics" honestly rather than pretending to
// // //   // be AI-generated. A real LLM-backed version is a separate,
// // //   // deliberate scope decision for later, not something to silently
// // //   // fake here.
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
// // //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// // //     const lastMonthEnd = new Date(startOfMonth());
// // //     lastMonthEnd.setMilliseconds(-1);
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
// // //   // Powers CashierPOS.jsx's own till-screen dashboard - a narrower,
// // //   // single-branch view than either of the two above. shift and
// // //   // birthdaysToday are genuinely real; devices/flagged stay dummy for
// // //   // the same reason as everywhere else in this file (no reader/device
// // //   // tracking yet) - CashierPOS.jsx already shows its own "Sample
// // //   // data" badge for the birthday section when this returns nothing,
// // //   // so devices/flagged being empty here doesn't need a separate flag.
// // //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// // //     const where: any = {
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       type: "recharge",
// // //       isReversed: false,
// // //       createdAt: { [Op.gte]: startOfToday() },
// // //     };
// // //     const todayTxs = await WalletTransaction.findAll({ where });

// // //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };
// // //     for (const t of todayTxs) {
// // //       if (t.paymentMode === "MIXED") {
// // //         const splits = await paymentSplitRepository.findByTransaction(
// // //           creator.tenantId,
// // //           t.id,
// // //         );
// // //         for (const s of splits) {
// // //           const key = s.paymentMode.toLowerCase();
// // //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// // //         }
// // //       } else if (t.paymentMode) {
// // //         const key = t.paymentMode.toLowerCase();
// // //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// // //       }
// // //     }
// // //     const total = byTender.cash + byTender.card + byTender.upi;

// // //     // Birthdays this week at this branch - fetched once, filtered in
// // //     // memory (month/day match regardless of year), since a raw SQL
// // //     // MONTH()/DAY() comparison across dialects isn't worth the
// // //     // fragility for what's typically a small branch customer list.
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
// // //         // Build this year's occurrence of their birthday to compare
// // //         // against "today through +7 days" - wrapping December into
// // //         // January when the window crosses a year boundary.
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

// // //     return {
// // //       shift: {
// // //         total: Number(total.toFixed(2)),
// // //         cash: Number(byTender.cash.toFixed(2)),
// // //         card: Number(byTender.card.toFixed(2)),
// // //         upi: Number(byTender.upi.toFixed(2)),
// // //         count: todayTxs.length,
// // //       },
// // //       devices: { online: 0, total: 0 },
// // //       flagged: [],
// // //       upcomingBirthdays,
// // //     };
// // //   }
// // // }

// // // export default new DashboardService();
// // // src/services/dashboard.service.ts
// // //
// // // Powers both role-specific dashboards Dashboard.jsx already expects
// // // (useSuperAdminDashboard / useStoreManagerDashboard) - the frontend
// // // shape was already designed, this is what actually fills it with
// // // real numbers.
// // //
// // // Revenue is deliberately scoped to wallet recharges + direct sales -
// // // the two most frequent, direct sources of real money. Booking
// // // revenue isn't included yet; worth adding once this is confirmed
// // // working, not before.
// // //
// // // Devices online/total and "top games by plays" are DELIBERATELY
// // // DUMMY for now (clearly marked isSampleData: true in the response) -
// // // no RFID readers or device/play tracking exist yet. The frontend
// // // should show a "Sample data" badge on these specific sections,
// // // matching the existing pattern already used elsewhere in this
// // // codebase (useCashierDashboard's birthdaysToday placeholder).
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
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // function startOfToday() {
// //   const d = new Date();
// //   d.setHours(0, 0, 0, 0);
// //   return d;
// // }
// // // NEW - lets the dashboard show any single day, not just today.
// // // Passing no date keeps the existing live behavior (end bound is
// // // "right now," so today's numbers keep updating through the day) -
// // // a specific date uses the full 00:00-23:59 window instead, since a
// // // past day is never still "in progress."
// // function dayBounds(dateStr?: string): [Date, Date] {
// //   if (!dateStr) {
// //     return [startOfToday(), new Date()];
// //   }
// //   return [new Date(`${dateStr}T00:00:00`), new Date(`${dateStr}T23:59:59`)];
// // }
// // function startOfMonth() {
// //   const d = new Date();
// //   d.setDate(1);
// //   d.setHours(0, 0, 0, 0);
// //   return d;
// // }
// // function daysAgo(n: number) {
// //   const d = new Date();
// //   d.setDate(d.getDate() - n);
// //   d.setHours(0, 0, 0, 0);
// //   return d;
// // }
// // function dateKey(d: Date) {
// //   return d.toISOString().slice(0, 10);
// // }

// // class DashboardService {
// //   // Revenue across a set of locationIds (or every branch if
// //   // undefined), between two dates - the one shared building block
// //   // both dashboards' revenue numbers are built from, so "revenue"
// //   // means exactly the same thing everywhere it appears.
// //   //
// //   // EXTENDED - now includes Booking and Package revenue alongside
// //   // recharges and direct sales, since real money collected for a
// //   // birthday party booking or a VIP package is genuine revenue that
// //   // was previously invisible on this dashboard. Booking revenue uses
// //   // BookingPayment.amount (what was actually collected), not
// //   // Booking.price (the full agreed price, which may not be fully
// //   // paid yet) - and is scoped via a join to Booking since
// //   // BookingPayment itself doesn't carry tenantId/locationId directly.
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
// //     const saleWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const packageWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     const bookingWhere: any = { tenantId };
// //     if (locationIds) {
// //       rechargeWhere.locationId = { [Op.in]: locationIds };
// //       saleWhere.locationId = { [Op.in]: locationIds };
// //       packageWhere.locationId = { [Op.in]: locationIds };
// //       bookingWhere.locationId = { [Op.in]: locationIds };
// //     }

// //     const [rechargeTxs, directSales, customerPackages, bookingPayments] =
// //       await Promise.all([
// //         WalletTransaction.findAll({ where: rechargeWhere }),
// //         DirectSale.findAll({ where: saleWhere }),
// //         CustomerPackage.findAll({ where: packageWhere }),
// //         BookingPayment.findAll({
// //           where: { createdAt: { [Op.between]: [fromDate, toDate] } },
// //           include: [{ model: Booking, where: bookingWhere, attributes: [] }],
// //         }),
// //       ]);

// //     const rechargeTotal = rechargeTxs.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );
// //     const saleTotal = directSales.reduce(
// //       (sum, s) => sum + parseFloat(s.totalAmount),
// //       0,
// //     );
// //     const packageTotal = customerPackages.reduce(
// //       (sum, p) => sum + parseFloat(p.amountPaid),
// //       0,
// //     );
// //     const bookingTotal = bookingPayments.reduce(
// //       (sum, p) => sum + parseFloat(p.amount),
// //       0,
// //     );

// //     return {
// //       total: rechargeTotal + saleTotal + packageTotal + bookingTotal,
// //       rechargeTxs,
// //       directSales,
// //       customerPackages,
// //       bookingPayments,
// //       rechargeTotal,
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

// //   private async getTenderBreakdown(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     fromDate: Date,
// //     toDate: Date,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.between]: [fromDate, toDate] },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };

// //     const txs = await WalletTransaction.findAll({ where });
// //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };

// //     for (const t of txs) {
// //       if (t.paymentMode === "MIXED") {
// //         const splits = await paymentSplitRepository.findByTransaction(
// //           tenantId,
// //           t.id,
// //         );
// //         for (const s of splits) {
// //           const key = s.paymentMode.toLowerCase();
// //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// //         }
// //       } else if (t.paymentMode) {
// //         const key = t.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// //       }
// //     }
// //     return byTender;
// //   }

// //   // VIP customers, most recently marked first - the actual answer to
// //   // "who are they," not just a count.
// //   private async getVipList(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 10,
// //   ) {
// //     const where: any = { tenantId, isVip: true };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const vips = await Customer.findAll({
// //       where,
// //       order: [["createdAt", "DESC"]],
// //       limit,
// //     });
// //     const customerIds = vips.map((c) => c.id);
// //     const cards = customerIds.length
// //       ? await Card.findAll({
// //           where: { customerId: { [Op.in]: customerIds }, status: "active" },
// //         })
// //       : [];
// //     const cardByCustomer = new Map(cards.map((c) => [c.customerId, c]));

// //     return vips.map((c) => {
// //       const card = cardByCustomer.get(c.id);
// //       return {
// //         id: c.id,
// //         name: c.name,
// //         phone: c.phone,
// //         balance: card
// //           ? Number(
// //               (
// //                 parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)
// //               ).toFixed(2),
// //             )
// //           : 0,
// //       };
// //     });
// //   }

// //   // Highest lifetime-recharge customers this month, ranked - grouped
// //   // in memory the same way this whole service already handles
// //   // per-customer aggregation elsewhere (getCustomerActivityReport-
// //   // style), since a GROUP BY across the card->customer join is more
// //   // fragile than pulling the range and summing here.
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

// //   // Next few scheduled bookings, soonest first - a real, live answer
// //   // to "what parties are coming up," not just a link to the Bookings
// //   // page. Falls back to guestName when there's no linked Customer
// //   // (a walk-in booking without an account), matching the exact
// //   // fallback pattern BookingCalendar.jsx already uses.
// //   private async getUpcomingBookings(
// //     tenantId: string,
// //     locationIds: string[] | undefined,
// //     limit = 5,
// //   ) {
// //     const where: any = {
// //       tenantId,
// //       eventDate: { [Op.gte]: dateKey(new Date()) },
// //       status: { [Op.ne]: "cancelled" },
// //     };
// //     if (locationIds) where.locationId = { [Op.in]: locationIds };
// //     const bookings = await Booking.findAll({
// //       where,
// //       include: [{ model: Customer, attributes: ["id", "name"] }],
// //       order: [
// //         ["eventDate", "ASC"],
// //         ["startTime", "ASC"],
// //       ],
// //       limit,
// //     });

// //     return bookings.map((b: any) => ({
// //       id: b.id,
// //       guestName: b.Customer?.name ?? b.guestName ?? "Guest",
// //       category: b.category,
// //       customCategory: b.customCategory,
// //       eventDate: b.eventDate,
// //       startTime: b.startTime,
// //       status: b.status,
// //     }));
// //   }

// //   // Which packages are actually selling this month, ranked by how
// //   // many times each was sold - the "is our VIP package or birthday
// //   // package doing better" answer.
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

// //   async getSuperAdminDashboard(creator: CreatorContext, selectedDate?: string) {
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
// //     // instead, same tradeoff already accepted throughout
// //     // report.service.ts for date-range aggregations.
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
// //     const rangeSales = await DirectSale.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["totalAmount", "createdAt"],
// //     });
// //     const rangePackages = await CustomerPackage.findAll({
// //       where: {
// //         tenantId: creator.tenantId,
// //         createdAt: { [Op.gte]: rangeStart },
// //       },
// //       attributes: ["amountPaid", "createdAt"],
// //     });
// //     const rangeBookingPayments = await BookingPayment.findAll({
// //       where: { createdAt: { [Op.gte]: rangeStart } },
// //       include: [
// //         {
// //           model: Booking,
// //           where: { tenantId: creator.tenantId },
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

// //     // Tenant-wide revenue source split across all 4 real sources, for
// //     // a genuine "where is our money actually coming from" chart.
// //     // Reuses the same 30-day pulls above rather than querying again.
// //     const revenueBreakdown = {
// //       recharge: Number(
// //         rangeTxs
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

// //     // Real per-branch comparison, now with enough detail to actually
// //     // answer "which branch is doing well and which isn't" - not just
// //     // today's revenue, but this month's, average transaction size,
// //     // how many VIPs it has, how many genuinely new customers signed
// //     // up this month, and real month-over-month growth. This is what
// //     // powers the comparison chart and table on the frontend.
// //     const lastMonthStart = new Date(startOfMonth());
// //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth());
// //     lastMonthEnd.setMilliseconds(-1);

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
// //           // Total customers ever registered at this branch, not just
// //           // this month - needed for the "new vs returning" breakdown
// //           // when a specific branch is selected.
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
// //             : null; // genuinely no prior month to compare against - not the same as 0% growth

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
// //           // DUMMY - no device tracking yet, see file header note.
// //           uptime: 0,
// //         };
// //       }),
// //     );

// //     // Best/worst branch, by this month's revenue - the direct answer
// //     // to "which store is doing well and which isn't." Only computed
// //     // when there's more than one branch, since "best of one" isn't a
// //     // meaningful comparison.
// //     let bestBranch = null;
// //     let worstBranch = null;
// //     if (branchRows.length > 1) {
// //       const sorted = [...branchRows].sort(
// //         (a, b) => b.monthRevenue - a.monthRevenue,
// //       );
// //       bestBranch = sorted[0];
// //       worstBranch = sorted[sorted.length - 1];
// //     }

// //     // Real alerts, computed from actual data - not stored anywhere,
// //     // just derived fresh each time the dashboard loads.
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

// //     // Real recent activity feed - last 25 transactions, resolved to
// //     // actual customer/branch/staff names, not just raw IDs. Scoped
// //     // to the selected date when one is chosen, so the feed matches
// //     // whichever day the rest of the dashboard is showing rather than
// //     // always being "most recent regardless of date."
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

// //     const [vipList, topSpenders, upcomingBookings, topPackages] =
// //       await Promise.all([
// //         this.getVipList(creator.tenantId, undefined),
// //         this.getTopSpenders(creator.tenantId, undefined),
// //         this.getUpcomingBookings(creator.tenantId, undefined),
// //         this.getTopPackages(creator.tenantId, undefined),
// //       ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       vip_list: vipList,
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
// //       devices: { online: 0, total: 0, isSampleData: true },
// //       revenue_series: revenueSeries,
// //       revenue_breakdown: revenueBreakdown,
// //       branch_rows: branchRows,
// //       best_branch: bestBranch,
// //       worst_branch: worstBranch,
// //       recent_activity: recentActivity,
// //       top_games: [],
// //       top_games_is_sample_data: true,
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
// //     const tender = await this.getTenderBreakdown(
// //       creator.tenantId,
// //       locationIds,
// //       dayStart,
// //       dayEnd,
// //     );

// //     // Customer breakdown for this branch specifically - total ever
// //     // registered here, how many are new this month, the rest are
// //     // returning. Mirrors the same fields branchRows already carries
// //     // for superadmin's per-branch drawer, so both views tell the
// //     // same story. Deliberately NOT date-scoped by selectedDate - this
// //     // is "who this branch has ever had," not tied to a single day.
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

// //     // Hourly breakdown for the selected day - same "pull once, group
// //     // in memory" tradeoff as the 30-day series above.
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
// //       const hour =
// //         String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
// //       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
// //     }
// //     for (const s of daySales) {
// //       const hour =
// //         String(new Date(s.createdAt).getHours()).padStart(2, "0") + ":00";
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

// //     // Recent activity at this branch, scoped to the selected day when
// //     // one is chosen - same reasoning as the superadmin version.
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

// //     const [vipList, topSpenders, upcomingBookings, topPackages] =
// //       await Promise.all([
// //         this.getVipList(creator.tenantId, locationIds),
// //         this.getTopSpenders(creator.tenantId, locationIds),
// //         this.getUpcomingBookings(creator.tenantId, locationIds),
// //         this.getTopPackages(creator.tenantId, locationIds),
// //       ]);

// //     return {
// //       selected_date: selectedDate || null,
// //       vip_list: vipList,
// //       top_spenders: topSpenders,
// //       upcoming_bookings: upcomingBookings,
// //       top_packages: topPackages,
// //       kpis: {
// //         revenue_today: todayRevenue.total.toFixed(2),
// //         footfall,
// //         active_devices: 0,
// //         device_total: 0,
// //         devices_is_sample_data: true,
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
// //         },
// //       },
// //       hourly,
// //       top_games: [],
// //       top_games_is_sample_data: true,
// //       low_stock: lowStockPrizes.map((p) => ({
// //         id: p.id,
// //         name: p.name,
// //         stock: p.stock,
// //       })),
// //       recent_activity: recentActivity,
// //     };
// //   }
// //   // Simple rule-based insights, NOT an actual Claude API call - the
// //   // frontend already has a fallback label for exactly this case
// //   // ("Smart heuristics" vs "Powered by Claude Sonnet 4.6"), so this
// //   // returns source: "heuristics" honestly rather than pretending to
// //   // be AI-generated. A real LLM-backed version is a separate,
// //   // deliberate scope decision for later, not something to silently
// //   // fake here.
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
// //     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
// //     const lastMonthEnd = new Date(startOfMonth());
// //     lastMonthEnd.setMilliseconds(-1);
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
// //   // Powers CashierPOS.jsx's own till-screen dashboard - a narrower,
// //   // single-branch view than either of the two above. shift and
// //   // birthdaysToday are genuinely real; devices/flagged stay dummy for
// //   // the same reason as everywhere else in this file (no reader/device
// //   // tracking yet) - CashierPOS.jsx already shows its own "Sample
// //   // data" badge for the birthday section when this returns nothing,
// //   // so devices/flagged being empty here doesn't need a separate flag.
// //   async getCashierDashboard(creator: CreatorContext, locationId: string) {
// //     const where: any = {
// //       tenantId: creator.tenantId,
// //       locationId,
// //       type: "recharge",
// //       isReversed: false,
// //       createdAt: { [Op.gte]: startOfToday() },
// //     };
// //     const todayTxs = await WalletTransaction.findAll({ where });

// //     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };
// //     for (const t of todayTxs) {
// //       if (t.paymentMode === "MIXED") {
// //         const splits = await paymentSplitRepository.findByTransaction(
// //           creator.tenantId,
// //           t.id,
// //         );
// //         for (const s of splits) {
// //           const key = s.paymentMode.toLowerCase();
// //           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
// //         }
// //       } else if (t.paymentMode) {
// //         const key = t.paymentMode.toLowerCase();
// //         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
// //       }
// //     }
// //     const total = byTender.cash + byTender.card + byTender.upi;

// //     // Birthdays this week at this branch - fetched once, filtered in
// //     // memory (month/day match regardless of year), since a raw SQL
// //     // MONTH()/DAY() comparison across dialects isn't worth the
// //     // fragility for what's typically a small branch customer list.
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
// //         // Build this year's occurrence of their birthday to compare
// //         // against "today through +7 days" - wrapping December into
// //         // January when the window crosses a year boundary.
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

// //     return {
// //       shift: {
// //         total: Number(total.toFixed(2)),
// //         cash: Number(byTender.cash.toFixed(2)),
// //         card: Number(byTender.card.toFixed(2)),
// //         upi: Number(byTender.upi.toFixed(2)),
// //         count: todayTxs.length,
// //       },
// //       devices: { online: 0, total: 0 },
// //       flagged: [],
// //       upcomingBirthdays,
// //     };
// //   }
// // }

// // export default new DashboardService();
// // src/services/dashboard.service.ts
// //
// // Powers both role-specific dashboards Dashboard.jsx already expects
// // (useSuperAdminDashboard / useStoreManagerDashboard) - the frontend
// // shape was already designed, this is what actually fills it with
// // real numbers.
// //
// // Revenue is deliberately scoped to wallet recharges + direct sales -
// // the two most frequent, direct sources of real money. Booking
// // revenue isn't included yet; worth adding once this is confirmed
// // working, not before.
// //
// // Devices online/total and "top games by plays" are DELIBERATELY
// // DUMMY for now (clearly marked isSampleData: true in the response) -
// // no RFID readers or device/play tracking exist yet. The frontend
// // should show a "Sample data" badge on these specific sections,
// // matching the existing pattern already used elsewhere in this
// // codebase (useCashierDashboard's birthdaysToday placeholder).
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
// import paymentSplitRepository from "../repositories/paymentSplit.repository";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// function startOfToday() {
//   const d = new Date();
//   d.setHours(0, 0, 0, 0);
//   return d;
// }
// // NEW - lets the dashboard show any single day, not just today.
// // Passing no date keeps the existing live behavior (end bound is
// // "right now," so today's numbers keep updating through the day) -
// // a specific date uses the full 00:00-23:59 window instead, since a
// // past day is never still "in progress."
// function dayBounds(dateStr?: string): [Date, Date] {
//   if (!dateStr) {
//     return [startOfToday(), new Date()];
//   }
//   return [new Date(`${dateStr}T00:00:00`), new Date(`${dateStr}T23:59:59`)];
// }
// function startOfMonth() {
//   const d = new Date();
//   d.setDate(1);
//   d.setHours(0, 0, 0, 0);
//   return d;
// }
// function daysAgo(n: number) {
//   const d = new Date();
//   d.setDate(d.getDate() - n);
//   d.setHours(0, 0, 0, 0);
//   return d;
// }
// function dateKey(d: Date) {
//   return d.toISOString().slice(0, 10);
// }

// class DashboardService {
//   // Revenue across a set of locationIds (or every branch if
//   // undefined), between two dates - the one shared building block
//   // both dashboards' revenue numbers are built from, so "revenue"
//   // means exactly the same thing everywhere it appears.
//   //
//   // EXTENDED - now includes Booking and Package revenue alongside
//   // recharges and direct sales, since real money collected for a
//   // birthday party booking or a VIP package is genuine revenue that
//   // was previously invisible on this dashboard. Booking revenue uses
//   // BookingPayment.amount (what was actually collected), not
//   // Booking.price (the full agreed price, which may not be fully
//   // paid yet) - and is scoped via a join to Booking since
//   // BookingPayment itself doesn't carry tenantId/locationId directly.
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
//     const saleWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const packageWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     const bookingWhere: any = { tenantId };
//     if (locationIds) {
//       rechargeWhere.locationId = { [Op.in]: locationIds };
//       saleWhere.locationId = { [Op.in]: locationIds };
//       packageWhere.locationId = { [Op.in]: locationIds };
//       bookingWhere.locationId = { [Op.in]: locationIds };
//     }

//     const [rechargeTxs, directSales, customerPackages, bookingPayments] =
//       await Promise.all([
//         WalletTransaction.findAll({ where: rechargeWhere }),
//         DirectSale.findAll({ where: saleWhere }),
//         CustomerPackage.findAll({ where: packageWhere }),
//         BookingPayment.findAll({
//           where: { createdAt: { [Op.between]: [fromDate, toDate] } },
//           include: [{ model: Booking, where: bookingWhere, attributes: [] }],
//         }),
//       ]);

//     const rechargeTotal = rechargeTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const saleTotal = directSales.reduce(
//       (sum, s) => sum + parseFloat(s.totalAmount),
//       0,
//     );
//     const packageTotal = customerPackages.reduce(
//       (sum, p) => sum + parseFloat(p.amountPaid),
//       0,
//     );
//     const bookingTotal = bookingPayments.reduce(
//       (sum, p) => sum + parseFloat(p.amount),
//       0,
//     );

//     return {
//       total: rechargeTotal + saleTotal + packageTotal + bookingTotal,
//       rechargeTxs,
//       directSales,
//       customerPackages,
//       bookingPayments,
//       rechargeTotal,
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

//   private async getTenderBreakdown(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     fromDate: Date,
//     toDate: Date,
//   ) {
//     const where: any = {
//       tenantId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.between]: [fromDate, toDate] },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };

//     const txs = await WalletTransaction.findAll({ where });
//     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };

//     for (const t of txs) {
//       if (t.paymentMode === "MIXED") {
//         const splits = await paymentSplitRepository.findByTransaction(
//           tenantId,
//           t.id,
//         );
//         for (const s of splits) {
//           const key = s.paymentMode.toLowerCase();
//           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
//         }
//       } else if (t.paymentMode) {
//         const key = t.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
//       }
//     }
//     return byTender;
//   }

//   // VIP customers, most recently marked first - the actual answer to
//   // "who are they," not just a count.
//   private async getVipList(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 10,
//   ) {
//     const where: any = { tenantId, isVip: true };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const vips = await Customer.findAll({
//       where,
//       order: [["createdAt", "DESC"]],
//       limit,
//     });
//     const customerIds = vips.map((c) => c.id);
//     const cards = customerIds.length
//       ? await Card.findAll({
//           where: { customerId: { [Op.in]: customerIds }, status: "active" },
//         })
//       : [];
//     const cardByCustomer = new Map(cards.map((c) => [c.customerId, c]));

//     return vips.map((c) => {
//       const card = cardByCustomer.get(c.id);
//       return {
//         id: c.id,
//         name: c.name,
//         phone: c.phone,
//         balance: card
//           ? Number(
//               (parseFloat(card.mainBalance) + parseFloat(card.bonusBalance)).toFixed(2),
//             )
//           : 0,
//       };
//     });
//   }

//   // Highest lifetime-recharge customers this month, ranked - grouped
//   // in memory the same way this whole service already handles
//   // per-customer aggregation elsewhere (getCustomerActivityReport-
//   // style), since a GROUP BY across the card->customer join is more
//   // fragile than pulling the range and summing here.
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

//   // Next few scheduled bookings, soonest first - a real, live answer
//   // to "what parties are coming up," not just a link to the Bookings
//   // page. Falls back to guestName when there's no linked Customer
//   // (a walk-in booking without an account), matching the exact
//   // fallback pattern BookingCalendar.jsx already uses.
//   private async getUpcomingBookings(
//     tenantId: string,
//     locationIds: string[] | undefined,
//     limit = 5,
//   ) {
//     const where: any = {
//       tenantId,
//       eventDate: { [Op.gte]: dateKey(new Date()) },
//       status: { [Op.ne]: "cancelled" },
//     };
//     if (locationIds) where.locationId = { [Op.in]: locationIds };
//     const bookings = await Booking.findAll({
//       where,
//       include: [{ model: Customer, attributes: ["id", "name", "phone"] }],
//       order: [["eventDate", "ASC"], ["startTime", "ASC"]],
//       limit,
//     });

//     const locIds = [...new Set(bookings.map((b: any) => b.locationId))];
//     const locs = locIds.length
//       ? await Location.findAll({ where: { id: locIds } })
//       : [];
//     const locMap = new Map(locs.map((l) => [l.id, l.name]));

//     return bookings.map((b: any) => ({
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
//   // many times each was sold - the "is our VIP package or birthday
//   // package doing better" answer.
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
//       (sum, c) =>
//         sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
//       0,
//     );

//     // 30-day revenue trend - one query per day would be 30 round
//     // trips, so pull the whole window once and group in memory
//     // instead, same tradeoff already accepted throughout
//     // report.service.ts for date-range aggregations.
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
//     const rangeSales = await DirectSale.findAll({
//       where: { tenantId: creator.tenantId, createdAt: { [Op.gte]: rangeStart } },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const rangePackages = await CustomerPackage.findAll({
//       where: { tenantId: creator.tenantId, createdAt: { [Op.gte]: rangeStart } },
//       attributes: ["amountPaid", "createdAt"],
//     });
//     const rangeBookingPayments = await BookingPayment.findAll({
//       where: { createdAt: { [Op.gte]: rangeStart } },
//       include: [{ model: Booking, where: { tenantId: creator.tenantId }, attributes: [] }],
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

//     // Tenant-wide revenue source split across all 4 real sources, for
//     // a genuine "where is our money actually coming from" chart.
//     // Reuses the same 30-day pulls above rather than querying again.
//     const revenueBreakdown = {
//       recharge: Number(
//         rangeTxs.reduce((sum, t) => sum + parseFloat(t.finalAmount), 0).toFixed(2),
//       ),
//       directSale: Number(
//         rangeSales.reduce((sum, s) => sum + parseFloat(s.totalAmount), 0).toFixed(2),
//       ),
//       package: Number(
//         rangePackages.reduce((sum, p) => sum + parseFloat(p.amountPaid), 0).toFixed(2),
//       ),
//       booking: Number(
//         rangeBookingPayments.reduce((sum, bp) => sum + parseFloat(bp.amount), 0).toFixed(2),
//       ),
//     };

//     // Real per-branch comparison, now with enough detail to actually
//     // answer "which branch is doing well and which isn't" - not just
//     // today's revenue, but this month's, average transaction size,
//     // how many VIPs it has, how many genuinely new customers signed
//     // up this month, and real month-over-month growth. This is what
//     // powers the comparison chart and table on the frontend.
//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth());
//     lastMonthEnd.setMilliseconds(-1);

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
//           this.getRevenue(creator.tenantId, [loc.id], startOfMonth(), new Date()),
//           this.getRevenue(creator.tenantId, [loc.id], lastMonthStart, lastMonthEnd),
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
//             where: { tenantId: creator.tenantId, locationId: loc.id, isVip: true },
//           }),
//           Customer.count({
//             where: {
//               tenantId: creator.tenantId,
//               locationId: loc.id,
//               createdAt: { [Op.gte]: startOfMonth() },
//             },
//           }),
//           // Total customers ever registered at this branch, not just
//           // this month - needed for the "new vs returning" breakdown
//           // when a specific branch is selected.
//           Customer.count({
//             where: { tenantId: creator.tenantId, locationId: loc.id },
//           }),
//           Card.findAll({
//             where: { tenantId: creator.tenantId, issuedLocationId: loc.id, status: "active" },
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
//                 (((monthRev.total - lastMonthRev.total) / lastMonthRev.total) * 100).toFixed(1),
//               )
//             : null; // genuinely no prior month to compare against - not the same as 0% growth

//         const branchLiability = branchCards.reduce(
//           (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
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
//           // DUMMY - no device tracking yet, see file header note.
//           uptime: 0,
//         };
//       }),
//     );

//     // Best/worst branch, by this month's revenue - the direct answer
//     // to "which store is doing well and which isn't." Only computed
//     // when there's more than one branch, since "best of one" isn't a
//     // meaningful comparison.
//     let bestBranch = null;
//     let worstBranch = null;
//     if (branchRows.length > 1) {
//       const sorted = [...branchRows].sort((a, b) => b.monthRevenue - a.monthRevenue);
//       bestBranch = sorted[0];
//       worstBranch = sorted[sorted.length - 1];
//     }

//     // Real alerts, computed from actual data - not stored anywhere,
//     // just derived fresh each time the dashboard loads.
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

//     // Real recent activity feed - last 25 transactions, resolved to
//     // actual customer/branch/staff names, not just raw IDs. Scoped
//     // to the selected date when one is chosen, so the feed matches
//     // whichever day the rest of the dashboard is showing rather than
//     // always being "most recent regardless of date."
//     const recentTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         ...(selectedDate ? { createdAt: { [Op.between]: [dayStart, dayEnd] } } : {}),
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

//     // FIXED - the actual bug: these 4 widgets always showed the whole
//     // tenant's data regardless of which branch was selected in the
//     // dashboard's branch filter. widgetScope resolves to that one
//     // branch when selectedLocationId is passed, or stays undefined
//     // (all branches) otherwise - same "undefined means everything"
//     // convention every other scoped query in this file already uses.
//     const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
//     const [vipList, topSpenders, upcomingBookings, topPackages] = await Promise.all([
//       this.getVipList(creator.tenantId, widgetScope),
//       this.getTopSpenders(creator.tenantId, widgetScope),
//       this.getUpcomingBookings(creator.tenantId, widgetScope),
//       this.getTopPackages(creator.tenantId, widgetScope),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       vip_list: vipList,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_month: monthRevenue.total.toFixed(2),
//         branches: locations.length,
//         footfall,
//         cards: activeCards,
//         wallet_liability: walletLiability.toFixed(2),
//         total_customers: branchRows.reduce((sum, b) => sum + b.totalCustomers, 0),
//         new_customers_this_month: branchRows.reduce(
//           (sum, b) => sum + b.newCustomersThisMonth,
//           0,
//         ),
//       },
//       devices: { online: 0, total: 0, isSampleData: true },
//       revenue_series: revenueSeries,
//       revenue_breakdown: revenueBreakdown,
//       branch_rows: branchRows,
//       best_branch: bestBranch,
//       worst_branch: worstBranch,
//       recent_activity: recentActivity,
//       top_games: [],
//       top_games_is_sample_data: true,
//       alerts,
//     };
//   }

//   async getStoreManagerDashboard(creator: CreatorContext, selectedDate?: string) {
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
//     const tender = await this.getTenderBreakdown(
//       creator.tenantId,
//       locationIds,
//       dayStart,
//       dayEnd,
//     );

//     // Customer breakdown for this branch specifically - total ever
//     // registered here, how many are new this month, the rest are
//     // returning. Mirrors the same fields branchRows already carries
//     // for superadmin's per-branch drawer, so both views tell the
//     // same story. Deliberately NOT date-scoped by selectedDate - this
//     // is "who this branch has ever had," not tied to a single day.
//     const [totalCustomers, newCustomersThisMonth] = await Promise.all([
//       Customer.count({
//         where: { tenantId: creator.tenantId, locationId: { [Op.in]: locationIds } },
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

//     // Hourly breakdown for the selected day - same "pull once, group
//     // in memory" tradeoff as the 30-day series above.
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
//       const hour = String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const s of daySales) {
//       const hour = String(new Date(s.createdAt).getHours()).padStart(2, "0") + ":00";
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

//     // Recent activity at this branch, scoped to the selected day when
//     // one is chosen - same reasoning as the superadmin version.
//     const recentTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         type: "recharge",
//         isReversed: false,
//         ...(selectedDate ? { createdAt: { [Op.between]: [dayStart, dayEnd] } } : {}),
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

//     const [vipList, topSpenders, upcomingBookings, topPackages] = await Promise.all([
//       this.getVipList(creator.tenantId, locationIds),
//       this.getTopSpenders(creator.tenantId, locationIds),
//       this.getUpcomingBookings(creator.tenantId, locationIds),
//       this.getTopPackages(creator.tenantId, locationIds),
//     ]);

//     return {
//       selected_date: selectedDate || null,
//       vip_list: vipList,
//       top_spenders: topSpenders,
//       upcoming_bookings: upcomingBookings,
//       top_packages: topPackages,
//       kpis: {
//         revenue_today: todayRevenue.total.toFixed(2),
//         footfall,
//         active_devices: 0,
//         device_total: 0,
//         devices_is_sample_data: true,
//         redemptions,
//         total_customers: totalCustomers,
//         new_customers_this_month: newCustomersThisMonth,
//         returning_customers: Math.max(0, totalCustomers - newCustomersThisMonth),
//         tender: {
//           cash: tender.cash.toFixed(2),
//           card: tender.card.toFixed(2),
//           upi: tender.upi.toFixed(2),
//         },
//       },
//       hourly,
//       top_games: [],
//       top_games_is_sample_data: true,
//       low_stock: lowStockPrizes.map((p) => ({
//         id: p.id,
//         name: p.name,
//         stock: p.stock,
//       })),
//       recent_activity: recentActivity,
//     };
//   }
//   // Simple rule-based insights, NOT an actual Claude API call - the
//   // frontend already has a fallback label for exactly this case
//   // ("Smart heuristics" vs "Powered by Claude Sonnet 4.6"), so this
//   // returns source: "heuristics" honestly rather than pretending to
//   // be AI-generated. A real LLM-backed version is a separate,
//   // deliberate scope decision for later, not something to silently
//   // fake here.
//   async getAiInsights(creator: CreatorContext) {
//     const insights: { title: string; detail: string; impact: "high" | "medium" | "low" }[] = [];

//     const isSuper = creator.role === "tenant_super_admin";
//     const locationIds = isSuper ? undefined : creator.locationIds;

//     const monthRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       startOfMonth(),
//       new Date(),
//     );
//     const lastMonthStart = new Date(startOfMonth());
//     lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
//     const lastMonthEnd = new Date(startOfMonth());
//     lastMonthEnd.setMilliseconds(-1);
//     const lastMonthRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       lastMonthStart,
//       lastMonthEnd,
//     );

//     if (lastMonthRevenue.total > 0) {
//       const change =
//         ((monthRevenue.total - lastMonthRevenue.total) / lastMonthRevenue.total) * 100;
//       if (Math.abs(change) >= 5) {
//         insights.push({
//           title: change > 0 ? "Revenue trending up" : "Revenue trending down",
//           detail: `This month's revenue is ${Math.abs(change).toFixed(0)}% ${change > 0 ? "higher" : "lower"} than the same point last month.`,
//           impact: change > 0 ? "low" : Math.abs(change) >= 20 ? "high" : "medium",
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
//         detail: "Revenue and stock levels look steady - no immediate action needed.",
//         impact: "low",
//       });
//     }

//     return { source: "heuristics", insights };
//   }
//   // Powers CashierPOS.jsx's own till-screen dashboard - a narrower,
//   // single-branch view than either of the two above. shift and
//   // birthdaysToday are genuinely real; devices/flagged stay dummy for
//   // the same reason as everywhere else in this file (no reader/device
//   // tracking yet) - CashierPOS.jsx already shows its own "Sample
//   // data" badge for the birthday section when this returns nothing,
//   // so devices/flagged being empty here doesn't need a separate flag.
//   async getCashierDashboard(creator: CreatorContext, locationId: string) {
//     const where: any = {
//       tenantId: creator.tenantId,
//       locationId,
//       type: "recharge",
//       isReversed: false,
//       createdAt: { [Op.gte]: startOfToday() },
//     };
//     const todayTxs = await WalletTransaction.findAll({ where });

//     const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };
//     for (const t of todayTxs) {
//       if (t.paymentMode === "MIXED") {
//         const splits = await paymentSplitRepository.findByTransaction(
//           creator.tenantId,
//           t.id,
//         );
//         for (const s of splits) {
//           const key = s.paymentMode.toLowerCase();
//           byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
//         }
//       } else if (t.paymentMode) {
//         const key = t.paymentMode.toLowerCase();
//         byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
//       }
//     }
//     const total = byTender.cash + byTender.card + byTender.upi;

//     // Birthdays this week at this branch - fetched once, filtered in
//     // memory (month/day match regardless of year), since a raw SQL
//     // MONTH()/DAY() comparison across dialects isn't worth the
//     // fragility for what's typically a small branch customer list.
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
//         // Build this year's occurrence of their birthday to compare
//         // against "today through +7 days" - wrapping December into
//         // January when the window crosses a year boundary.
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

//     return {
//       shift: {
//         total: Number(total.toFixed(2)),
//         cash: Number(byTender.cash.toFixed(2)),
//         card: Number(byTender.card.toFixed(2)),
//         upi: Number(byTender.upi.toFixed(2)),
//         count: todayTxs.length,
//       },
//       devices: { online: 0, total: 0 },
//       flagged: [],
//       upcomingBirthdays,
//     };
//   }
// }

// export default new DashboardService();

// src/services/dashboard.service.ts
//
// Powers both role-specific dashboards Dashboard.jsx already expects
// (useSuperAdminDashboard / useStoreManagerDashboard) - the frontend
// shape was already designed, this is what actually fills it with
// real numbers.
//
// Revenue is deliberately scoped to wallet recharges + direct sales -
// the two most frequent, direct sources of real money. Booking
// revenue isn't included yet; worth adding once this is confirmed
// working, not before.
//
// Devices online/total and "top games by plays" are DELIBERATELY
// DUMMY for now (clearly marked isSampleData: true in the response) -
// no RFID readers or device/play tracking exist yet. The frontend
// should show a "Sample data" badge on these specific sections,
// matching the existing pattern already used elsewhere in this
// codebase (useCashierDashboard's birthdaysToday placeholder).
import { Op, col } from "sequelize";
import WalletTransaction from "../db/models/walletTransaction";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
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

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
// NEW - lets the dashboard show any single day, not just today.
// Passing no date keeps the existing live behavior (end bound is
// "right now," so today's numbers keep updating through the day) -
// a specific date uses the full 00:00-23:59 window instead, since a
// past day is never still "in progress."
function dayBounds(dateStr?: string): [Date, Date] {
  if (!dateStr) {
    return [startOfToday(), new Date()];
  }
  return [new Date(`${dateStr}T00:00:00`), new Date(`${dateStr}T23:59:59`)];
}
function startOfMonth() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}
function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}
function dateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

class DashboardService {
  // Revenue across a set of locationIds (or every branch if
  // undefined), between two dates - the one shared building block
  // both dashboards' revenue numbers are built from, so "revenue"
  // means exactly the same thing everywhere it appears.
  //
  // EXTENDED - now includes Booking and Package revenue alongside
  // recharges and direct sales, since real money collected for a
  // birthday party booking or a VIP package is genuine revenue that
  // was previously invisible on this dashboard. Booking revenue uses
  // BookingPayment.amount (what was actually collected), not
  // Booking.price (the full agreed price, which may not be fully
  // paid yet) - and is scoped via a join to Booking since
  // BookingPayment itself doesn't carry tenantId/locationId directly.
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
    const saleWhere: any = {
      tenantId,
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    const packageWhere: any = {
      tenantId,
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    const bookingWhere: any = { tenantId };
    if (locationIds) {
      rechargeWhere.locationId = { [Op.in]: locationIds };
      saleWhere.locationId = { [Op.in]: locationIds };
      packageWhere.locationId = { [Op.in]: locationIds };
      bookingWhere.locationId = { [Op.in]: locationIds };
    }

    const [rechargeTxs, directSales, customerPackages, bookingPayments] =
      await Promise.all([
        WalletTransaction.findAll({ where: rechargeWhere }),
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
    const saleTotal = directSales.reduce(
      (sum, s) => sum + parseFloat(s.totalAmount),
      0,
    );
    const packageTotal = customerPackages.reduce(
      (sum, p) => sum + parseFloat(p.amountPaid),
      0,
    );
    const bookingTotal = bookingPayments.reduce(
      (sum, p) => sum + parseFloat(p.amount),
      0,
    );

    return {
      total: rechargeTotal + saleTotal + packageTotal + bookingTotal,
      rechargeTxs,
      directSales,
      customerPackages,
      bookingPayments,
      rechargeTotal,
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

  private async getTenderBreakdown(
    tenantId: string,
    locationIds: string[] | undefined,
    fromDate: Date,
    toDate: Date,
  ) {
    const where: any = {
      tenantId,
      type: "recharge",
      isReversed: false,
      createdAt: { [Op.between]: [fromDate, toDate] },
    };
    if (locationIds) where.locationId = { [Op.in]: locationIds };

    const txs = await WalletTransaction.findAll({ where });
    const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };

    for (const t of txs) {
      if (t.paymentMode === "MIXED") {
        const splits = await paymentSplitRepository.findByTransaction(
          tenantId,
          t.id,
        );
        for (const s of splits) {
          const key = s.paymentMode.toLowerCase();
          byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
        }
      } else if (t.paymentMode) {
        const key = t.paymentMode.toLowerCase();
        byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
      }
    }
    return byTender;
  }

  // Highest lifetime-recharge customers this month, ranked - grouped
  // in memory the same way this whole service already handles
  // per-customer aggregation elsewhere (getCustomerActivityReport-
  // style), since a GROUP BY across the card->customer join is more
  // fragile than pulling the range and summing here.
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

  // Next few scheduled bookings, soonest first - a real, live answer
  // to "what parties are coming up," not just a link to the Bookings
  // page. Falls back to guestName when there's no linked Customer
  // (a walk-in booking without an account), matching the exact
  // fallback pattern BookingCalendar.jsx already uses.
  private async getUpcomingBookings(
    tenantId: string,
    locationIds: string[] | undefined,
    limit = 5,
  ) {
    const where: any = {
      tenantId,
      eventDate: { [Op.gte]: dateKey(new Date()) },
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
      limit,
    });

    const locIds = [...new Set(bookings.map((b: any) => b.locationId))];
    const locs = locIds.length
      ? await Location.findAll({ where: { id: locIds } })
      : [];
    const locMap = new Map(locs.map((l) => [l.id, l.name]));

    return bookings.map((b: any) => ({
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
  // many times each was sold - the "is our VIP package or birthday
  // package doing better" answer.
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

    const [activeCards, allActiveCardsForLiability] = await Promise.all([
      Card.count({ where: { tenantId: creator.tenantId, status: "active" } }),
      Card.findAll({
        where: { tenantId: creator.tenantId, status: "active" },
        attributes: ["mainBalance", "bonusBalance"],
      }),
    ]);
    const walletLiability = allActiveCardsForLiability.reduce(
      (sum, c) => sum + parseFloat(c.mainBalance) + parseFloat(c.bonusBalance),
      0,
    );

    // 30-day revenue trend - one query per day would be 30 round
    // trips, so pull the whole window once and group in memory
    // instead, same tradeoff already accepted throughout
    // report.service.ts for date-range aggregations.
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
    const rangeSales = await DirectSale.findAll({
      where: {
        tenantId: creator.tenantId,
        createdAt: { [Op.gte]: rangeStart },
      },
      attributes: ["totalAmount", "createdAt"],
    });
    const rangePackages = await CustomerPackage.findAll({
      where: {
        tenantId: creator.tenantId,
        createdAt: { [Op.gte]: rangeStart },
      },
      attributes: ["amountPaid", "createdAt"],
    });
    const rangeBookingPayments = await BookingPayment.findAll({
      where: { createdAt: { [Op.gte]: rangeStart } },
      include: [
        {
          model: Booking,
          where: { tenantId: creator.tenantId },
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

    // Tenant-wide revenue source split across all 4 real sources, for
    // a genuine "where is our money actually coming from" chart.
    // Reuses the same 30-day pulls above rather than querying again.
    const revenueBreakdown = {
      recharge: Number(
        rangeTxs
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

    // Real per-branch comparison, now with enough detail to actually
    // answer "which branch is doing well and which isn't" - not just
    // today's revenue, but this month's, average transaction size,
    // how many VIPs it has, how many genuinely new customers signed
    // up this month, and real month-over-month growth. This is what
    // powers the comparison chart and table on the frontend.
    const lastMonthStart = new Date(startOfMonth());
    lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
    const lastMonthEnd = new Date(startOfMonth());
    lastMonthEnd.setMilliseconds(-1);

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
          // Total customers ever registered at this branch, not just
          // this month - needed for the "new vs returning" breakdown
          // when a specific branch is selected.
          Customer.count({
            where: { tenantId: creator.tenantId, locationId: loc.id },
          }),
          Card.findAll({
            where: {
              tenantId: creator.tenantId,
              issuedLocationId: loc.id,
              status: "active",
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
            : null; // genuinely no prior month to compare against - not the same as 0% growth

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
          // DUMMY - no device tracking yet, see file header note.
          uptime: 0,
        };
      }),
    );

    // Best/worst branch, by this month's revenue - the direct answer
    // to "which store is doing well and which isn't." Only computed
    // when there's more than one branch, since "best of one" isn't a
    // meaningful comparison.
    let bestBranch = null;
    let worstBranch = null;
    if (branchRows.length > 1) {
      const sorted = [...branchRows].sort(
        (a, b) => b.monthRevenue - a.monthRevenue,
      );
      bestBranch = sorted[0];
      worstBranch = sorted[sorted.length - 1];
    }

    // Real alerts, computed from actual data - not stored anywhere,
    // just derived fresh each time the dashboard loads.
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

    // Real recent activity feed - last 25 transactions, resolved to
    // actual customer/branch/staff names, not just raw IDs. Scoped
    // to the selected date when one is chosen, so the feed matches
    // whichever day the rest of the dashboard is showing rather than
    // always being "most recent regardless of date."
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

    // FIXED - the actual bug: these 4 widgets always showed the whole
    // tenant's data regardless of which branch was selected in the
    // dashboard's branch filter. widgetScope resolves to that one
    // branch when selectedLocationId is passed, or stays undefined
    // (all branches) otherwise - same "undefined means everything"
    // convention every other scoped query in this file already uses.
    const widgetScope = selectedLocationId ? [selectedLocationId] : undefined;
    const [topSpenders, upcomingBookings, topPackages] = await Promise.all([
      this.getTopSpenders(creator.tenantId, widgetScope),
      this.getUpcomingBookings(creator.tenantId, widgetScope),
      this.getTopPackages(creator.tenantId, widgetScope),
    ]);

    // FIXED - this used to be a hardcoded { online: 0, total: 0,
    // isSampleData: true } placeholder. There's no real-time
    // connectivity tracking anywhere in this codebase yet (no
    // lastSeenAt/heartbeat field on Device, no ping from the reader
    // gateway) - building genuine "is this machine responding right
    // now" tracking is a real feature on its own, not something to
    // guess at here. What IS available and honest right now: real
    // counts of devices marked active vs the tenant's total device
    // count. Scoped to the selected branch when one is chosen, same
    // as every other widget above.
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
      top_games: [],
      top_games_is_sample_data: true,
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
    const tender = await this.getTenderBreakdown(
      creator.tenantId,
      locationIds,
      dayStart,
      dayEnd,
    );

    // Customer breakdown for this branch specifically - total ever
    // registered here, how many are new this month, the rest are
    // returning. Mirrors the same fields branchRows already carries
    // for superadmin's per-branch drawer, so both views tell the
    // same story. Deliberately NOT date-scoped by selectedDate - this
    // is "who this branch has ever had," not tied to a single day.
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

    // Hourly breakdown for the selected day - same "pull once, group
    // in memory" tradeoff as the 30-day series above.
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
      const hour =
        String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
      byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
    }
    for (const s of daySales) {
      const hour =
        String(new Date(s.createdAt).getHours()).padStart(2, "0") + ":00";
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

    // Recent activity at this branch, scoped to the selected day when
    // one is chosen - same reasoning as the superadmin version.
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

    const [topSpenders, upcomingBookings, topPackages] = await Promise.all([
      this.getTopSpenders(creator.tenantId, locationIds),
      this.getUpcomingBookings(creator.tenantId, locationIds),
      this.getTopPackages(creator.tenantId, locationIds),
    ]);

    // FIXED - same as the super admin dashboard: replaced the
    // hardcoded { active_devices: 0, device_total: 0,
    // devices_is_sample_data: true } placeholder with real counts of
    // this manager's own devices marked active vs their total count.
    // Genuine real-time "is it responding right now" tracking would
    // need a lastSeenAt/heartbeat field this codebase doesn't have
    // yet - that's a real feature to build separately, not something
    // to fake here.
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
        },
      },
      hourly,
      top_games: [],
      top_games_is_sample_data: true,
      low_stock: lowStockPrizes.map((p) => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
      })),
      recent_activity: recentActivity,
    };
  }
  // Simple rule-based insights, NOT an actual Claude API call - the
  // frontend already has a fallback label for exactly this case
  // ("Smart heuristics" vs "Powered by Claude Sonnet 4.6"), so this
  // returns source: "heuristics" honestly rather than pretending to
  // be AI-generated. A real LLM-backed version is a separate,
  // deliberate scope decision for later, not something to silently
  // fake here.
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
    lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
    const lastMonthEnd = new Date(startOfMonth());
    lastMonthEnd.setMilliseconds(-1);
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
  // Powers CashierPOS.jsx's own till-screen dashboard - a narrower,
  // single-branch view than either of the two above. shift and
  // birthdaysToday are genuinely real; devices/flagged stay dummy for
  // the same reason as everywhere else in this file (no reader/device
  // tracking yet) - CashierPOS.jsx already shows its own "Sample
  // data" badge for the birthday section when this returns nothing,
  // so devices/flagged being empty here doesn't need a separate flag.
  async getCashierDashboard(creator: CreatorContext, locationId: string) {
    const where: any = {
      tenantId: creator.tenantId,
      locationId,
      type: "recharge",
      isReversed: false,
      createdAt: { [Op.gte]: startOfToday() },
    };
    const todayTxs = await WalletTransaction.findAll({ where });

    const byTender: Record<string, number> = { cash: 0, card: 0, upi: 0 };
    for (const t of todayTxs) {
      if (t.paymentMode === "MIXED") {
        const splits = await paymentSplitRepository.findByTransaction(
          creator.tenantId,
          t.id,
        );
        for (const s of splits) {
          const key = s.paymentMode.toLowerCase();
          byTender[key] = (byTender[key] ?? 0) + parseFloat(s.amount);
        }
      } else if (t.paymentMode) {
        const key = t.paymentMode.toLowerCase();
        byTender[key] = (byTender[key] ?? 0) + parseFloat(t.finalAmount);
      }
    }
    const total = byTender.cash + byTender.card + byTender.upi;

    // Birthdays this week at this branch - fetched once, filtered in
    // memory (month/day match regardless of year), since a raw SQL
    // MONTH()/DAY() comparison across dialects isn't worth the
    // fragility for what's typically a small branch customer list.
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
        // Build this year's occurrence of their birthday to compare
        // against "today through +7 days" - wrapping December into
        // January when the window crosses a year boundary.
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

    return {
      shift: {
        total: Number(total.toFixed(2)),
        cash: Number(byTender.cash.toFixed(2)),
        card: Number(byTender.card.toFixed(2)),
        upi: Number(byTender.upi.toFixed(2)),
        count: todayTxs.length,
      },
      devices: { online: 0, total: 0 },
      flagged: [],
      upcomingBirthdays,
    };
  }
}

export default new DashboardService();
