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
//     if (locationIds) {
//       rechargeWhere.locationId = { [Op.in]: locationIds };
//       saleWhere.locationId = { [Op.in]: locationIds };
//     }

//     const [rechargeTxs, directSales] = await Promise.all([
//       WalletTransaction.findAll({ where: rechargeWhere }),
//       DirectSale.findAll({ where: saleWhere }),
//     ]);

//     const rechargeTotal = rechargeTxs.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );
//     const saleTotal = directSales.reduce(
//       (sum, s) => sum + parseFloat(s.totalAmount),
//       0,
//     );

//     return { total: rechargeTotal + saleTotal, rechargeTxs, directSales };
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

//   async getSuperAdminDashboard(creator: CreatorContext) {
//     const locations = await Location.findAll({
//       where: { tenantId: creator.tenantId, status: "active" },
//     });

//     const monthRevenue = await this.getRevenue(
//       creator.tenantId,
//       undefined,
//       startOfMonth(),
//       new Date(),
//     );
//     const footfall = await this.getFootfall(
//       creator.tenantId,
//       undefined,
//       startOfToday(),
//       new Date(),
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
//     const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
//       date,
//       revenue: Number(revenue.toFixed(2)),
//     }));

//     // Tenant-wide revenue source split - recharge vs direct sale, for
//     // a "where is our money actually coming from" chart. Reuses the
//     // same 30-day pull above rather than querying again.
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
//         ] = await Promise.all([
//           this.getRevenue(
//             creator.tenantId,
//             [loc.id],
//             startOfToday(),
//             new Date(),
//           ),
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
//           this.getFootfall(
//             creator.tenantId,
//             [loc.id],
//             startOfToday(),
//             new Date(),
//           ),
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
//     const lowStockCount = await Prize.count({
//       where: {
//         tenantId: creator.tenantId,
//         stock: { [Op.lte]: col("minStock") } as any,
//       },
//     });
//     if (lowStockCount > 0) {
//       alerts.push({
//         level: "warning",
//         message: `${lowStockCount} prize${lowStockCount === 1 ? "" : "s"} running low on stock across your branches`,
//       });
//     }
//     const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
//     if (zeroRevenueBranches.length > 0) {
//       alerts.push({
//         level: "warning",
//         message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue today: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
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

//     return {
//       kpis: {
//         revenue_month: monthRevenue.total.toFixed(2),
//         branches: locations.length,
//         footfall,
//         cards: activeCards,
//         wallet_liability: walletLiability.toFixed(2),
//       },
//       devices: { online: 0, total: 0, isSampleData: true },
//       revenue_series: revenueSeries,
//       revenue_breakdown: revenueBreakdown,
//       branch_rows: branchRows,
//       best_branch: bestBranch,
//       worst_branch: worstBranch,
//       top_games: [],
//       top_games_is_sample_data: true,
//       alerts,
//     };
//   }

//   async getStoreManagerDashboard(creator: CreatorContext) {
//     const locationIds = creator.locationIds;

//     const todayRevenue = await this.getRevenue(
//       creator.tenantId,
//       locationIds,
//       startOfToday(),
//       new Date(),
//     );
//     const footfall = await this.getFootfall(
//       creator.tenantId,
//       locationIds,
//       startOfToday(),
//       new Date(),
//     );
//     const tender = await this.getTenderBreakdown(
//       creator.tenantId,
//       locationIds,
//       startOfToday(),
//       new Date(),
//     );

//     const redemptions = await Redemption.count({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//     });

//     // Hourly breakdown of today's revenue - same "pull once, group in
//     // memory" tradeoff as the 30-day series above.
//     const todayTxs = await WalletTransaction.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         type: "recharge",
//         isReversed: false,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//       attributes: ["finalAmount", "createdAt"],
//     });
//     const todaySales = await DirectSale.findAll({
//       where: {
//         tenantId: creator.tenantId,
//         locationId: { [Op.in]: locationIds },
//         createdAt: { [Op.gte]: startOfToday() },
//       },
//       attributes: ["totalAmount", "createdAt"],
//     });
//     const byHour = new Map<string, number>();
//     for (let h = 0; h < 24; h++) {
//       byHour.set(String(h).padStart(2, "0") + ":00", 0);
//     }
//     for (const t of todayTxs) {
//       const hour =
//         String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
//       byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
//     }
//     for (const s of todaySales) {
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
//         stock: { [Op.lte]: col("minStock") } as any,
//       },
//     });

//     return {
//       kpis: {
//         revenue_today: todayRevenue.total.toFixed(2),
//         footfall,
//         active_devices: 0,
//         device_total: 0,
//         devices_is_sample_data: true,
//         redemptions,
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
//       stock: { [Op.lte]: col("minStock") } as any,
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
    if (locationIds) {
      rechargeWhere.locationId = { [Op.in]: locationIds };
      saleWhere.locationId = { [Op.in]: locationIds };
    }

    const [rechargeTxs, directSales] = await Promise.all([
      WalletTransaction.findAll({ where: rechargeWhere }),
      DirectSale.findAll({ where: saleWhere }),
    ]);

    const rechargeTotal = rechargeTxs.reduce(
      (sum, t) => sum + parseFloat(t.finalAmount),
      0,
    );
    const saleTotal = directSales.reduce(
      (sum, s) => sum + parseFloat(s.totalAmount),
      0,
    );

    return { total: rechargeTotal + saleTotal, rechargeTxs, directSales };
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

  async getSuperAdminDashboard(creator: CreatorContext) {
    const locations = await Location.findAll({
      where: { tenantId: creator.tenantId, status: "active" },
    });

    const monthRevenue = await this.getRevenue(
      creator.tenantId,
      undefined,
      startOfMonth(),
      new Date(),
    );
    const footfall = await this.getFootfall(
      creator.tenantId,
      undefined,
      startOfToday(),
      new Date(),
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
    const revenueSeries = [...byDate.entries()].map(([date, revenue]) => ({
      date,
      revenue: Number(revenue.toFixed(2)),
    }));

    // Tenant-wide revenue source split - recharge vs direct sale, for
    // a "where is our money actually coming from" chart. Reuses the
    // same 30-day pull above rather than querying again.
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
        ] = await Promise.all([
          this.getRevenue(
            creator.tenantId,
            [loc.id],
            startOfToday(),
            new Date(),
          ),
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
          this.getFootfall(
            creator.tenantId,
            [loc.id],
            startOfToday(),
            new Date(),
          ),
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
    const lowStockCount = await Prize.count({
      where: {
        tenantId: creator.tenantId,
        stock: { [Op.lte]: col("minStock") } as any,
      },
    });
    if (lowStockCount > 0) {
      alerts.push({
        level: "warning",
        message: `${lowStockCount} prize${lowStockCount === 1 ? "" : "s"} running low on stock across your branches`,
      });
    }
    const zeroRevenueBranches = branchRows.filter((b) => b.revenue === 0);
    if (zeroRevenueBranches.length > 0) {
      alerts.push({
        level: "warning",
        message: `${zeroRevenueBranches.length} branch${zeroRevenueBranches.length === 1 ? "" : "es"} with no recorded revenue today: ${zeroRevenueBranches.map((b) => b.name).join(", ")}`,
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

    return {
      kpis: {
        revenue_month: monthRevenue.total.toFixed(2),
        branches: locations.length,
        footfall,
        cards: activeCards,
        wallet_liability: walletLiability.toFixed(2),
      },
      devices: { online: 0, total: 0, isSampleData: true },
      revenue_series: revenueSeries,
      revenue_breakdown: revenueBreakdown,
      branch_rows: branchRows,
      best_branch: bestBranch,
      worst_branch: worstBranch,
      top_games: [],
      top_games_is_sample_data: true,
      alerts,
    };
  }

  async getStoreManagerDashboard(creator: CreatorContext) {
    const locationIds = creator.locationIds;

    const todayRevenue = await this.getRevenue(
      creator.tenantId,
      locationIds,
      startOfToday(),
      new Date(),
    );
    const footfall = await this.getFootfall(
      creator.tenantId,
      locationIds,
      startOfToday(),
      new Date(),
    );
    const tender = await this.getTenderBreakdown(
      creator.tenantId,
      locationIds,
      startOfToday(),
      new Date(),
    );

    const redemptions = await Redemption.count({
      where: {
        tenantId: creator.tenantId,
        locationId: { [Op.in]: locationIds },
        createdAt: { [Op.gte]: startOfToday() },
      },
    });

    // Hourly breakdown of today's revenue - same "pull once, group in
    // memory" tradeoff as the 30-day series above.
    const todayTxs = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        type: "recharge",
        isReversed: false,
        locationId: { [Op.in]: locationIds },
        createdAt: { [Op.gte]: startOfToday() },
      },
      attributes: ["finalAmount", "createdAt"],
    });
    const todaySales = await DirectSale.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId: { [Op.in]: locationIds },
        createdAt: { [Op.gte]: startOfToday() },
      },
      attributes: ["totalAmount", "createdAt"],
    });
    const byHour = new Map<string, number>();
    for (let h = 0; h < 24; h++) {
      byHour.set(String(h).padStart(2, "0") + ":00", 0);
    }
    for (const t of todayTxs) {
      const hour =
        String(new Date(t.createdAt).getHours()).padStart(2, "0") + ":00";
      byHour.set(hour, (byHour.get(hour) ?? 0) + parseFloat(t.finalAmount));
    }
    for (const s of todaySales) {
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
        stock: { [Op.lte]: col("minStock") } as any,
      },
    });

    return {
      kpis: {
        revenue_today: todayRevenue.total.toFixed(2),
        footfall,
        active_devices: 0,
        device_total: 0,
        devices_is_sample_data: true,
        redemptions,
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
      stock: { [Op.lte]: col("minStock") } as any,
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
