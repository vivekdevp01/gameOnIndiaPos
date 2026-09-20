// // import { Op, WhereOptions } from "sequelize";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import Card from "../db/models/card";
// // import Customer from "../db/models/customer";
// // import Device from "../db/models/device";
// // import Location from "../db/models/location";
// // import User from "../db/models/user";
// // import CardResetLog from "../db/models/cardResetingLog";
// // import InventoryMovement from "../db/models/inventoryMovement";
// // import InventoryItem from "../db/models/inventoryItem";
// // import { BadRequestError } from "../utils/errors/app.error";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // Money-collecting types - what actually adds cash/UPI/card money to the
// // // business, as opposed to `deduct` (a play, driven by the device, no
// // // tender involved) or a pure balance adjustment.
// // const COLLECTION_TYPES = ["recharge", "reissue_fee"];
// // // Everything a WALLET/customer-card recharge is - the "Card Collection"
// // // section of the reference report.
// // const CARD_COLLECTION_TYPES = ["recharge"];
// // // Counter/direct items not tied to a wallet top-up.
// // const DIRECT_SALE_TYPES = ["reissue_fee"];

// // class EodService {
// //   private resolveLocationScope(creator: CreatorContext, locationId?: string) {
// //     if (creator.role === "tenant_super_admin") {
// //       return locationId ? [locationId] : null; // null = every branch
// //     }
// //     if (locationId && !creator.locationIds.includes(locationId)) {
// //       throw new BadRequestError("You don't have access to that branch");
// //     }
// //     return locationId ? [locationId] : creator.locationIds;
// //   }

// //   private dayBounds(dateStr: string, endStr?: string) {
// //     const start = new Date(`${dateStr}T00:00:00.000`);
// //     const end = new Date(`${endStr ?? dateStr}T23:59:59.999`);
// //     if (isNaN(start.getTime()) || isNaN(end.getTime())) {
// //       throw new BadRequestError("Invalid date range");
// //     }
// //     if (end < start) {
// //       throw new BadRequestError("End date can't be before start date");
// //     }
// //     return { start, end };
// //   }

// //   // Same calendar-length window immediately BEFORE the requested one -
// //   // "today vs yesterday", "this week vs last week", whatever span was
// //   // asked for, shifted back by its own length. Used for the trend %.
// //   private previousEquivalentRange(start: Date, end: Date) {
// //     const spanMs = end.getTime() - start.getTime();
// //     const prevEnd = new Date(start.getTime() - 1);
// //     const prevStart = new Date(prevEnd.getTime() - spanMs);
// //     return { start: prevStart, end: prevEnd };
// //   }

// //   async getEODSummary(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       startDate: string;
// //       endDate?: string;
// //       compareToPrevious?: boolean;
// //     },
// //   ) {
// //     const locationScope = this.resolveLocationScope(
// //       creator,
// //       filters.locationId,
// //     );
// //     const { start, end } = this.dayBounds(filters.startDate, filters.endDate);

// //     const current = await this.computeForRange(
// //       creator.tenantId,
// //       locationScope,
// //       start,
// //       end,
// //     );

// //     let comparison: any = null;
// //     if (filters.compareToPrevious) {
// //       const prev = this.previousEquivalentRange(start, end);
// //       const previous = await this.computeForRange(
// //         creator.tenantId,
// //         locationScope,
// //         prev.start,
// //         prev.end,
// //       );
// //       const currTotal = current.financial.totalCollection;
// //       const prevTotal = previous.financial.totalCollection;
// //       const changePct =
// //         prevTotal > 0
// //           ? Number((((currTotal - prevTotal) / prevTotal) * 100).toFixed(1))
// //           : null;
// //       comparison = {
// //         previousRangeLabel: `${prev.start.toISOString().slice(0, 10)} to ${prev.end.toISOString().slice(0, 10)}`,
// //         previousTotalCollection: prevTotal,
// //         changePct,
// //       };
// //     }

// //     return { ...current, comparison };
// //   }

// //   private async computeForRange(
// //     tenantId: string,
// //     locationScope: string[] | null,
// //     start: Date,
// //     end: Date,
// //   ) {
// //     const locWhere: WhereOptions = locationScope
// //       ? { locationId: { [Op.in]: locationScope } }
// //       : {};

// //     const txs = await WalletTransaction.findAll({
// //       where: {
// //         tenantId,
// //         createdAt: { [Op.between]: [start, end] },
// //         ...locWhere,
// //       },
// //       include: [
// //         { model: Device, attributes: ["id", "name", "machineNo"] },
// //         { model: Location, attributes: ["id", "name"] },
// //         { model: User, as: "cashier", attributes: ["id", "name"] },
// //       ],
// //     });

// //     // ---------- A. Financial ----------
// //     const cardCollectionByMode: Record<string, number> = {};
// //     const directSaleByMode: Record<string, number> = {};
// //     let reversalTotal = 0;
// //     let refundTotal = 0;
// //     let reissueFeeTotal = 0;
// //     let discountTotal = 0;
// //     let discountCount = 0;
// //     let packageSalesTotal = 0;
// //     let packageSalesCount = 0;
// //     let splitTenderTotal = 0;
// //     let splitTenderCount = 0;

// //     for (const t of txs) {
// //       const amount = Number(t.finalAmount);
// //       const mode = t.paymentMode || "OTHER";

// //       if (CARD_COLLECTION_TYPES.includes(t.type)) {
// //         cardCollectionByMode[mode] = (cardCollectionByMode[mode] || 0) + amount;
// //       }
// //       if (DIRECT_SALE_TYPES.includes(t.type)) {
// //         directSaleByMode[mode] = (directSaleByMode[mode] || 0) + amount;
// //       }
// //       if (t.type === "reversal") reversalTotal += amount;
// //       if (t.type === "refund") refundTotal += amount;
// //       if (t.type === "reissue_fee") reissueFeeTotal += amount;
// //       if (Number(t.discountPct) > 0) {
// //         discountTotal += amount * (Number(t.discountPct) / 100);
// //         discountCount += 1;
// //       }
// //       if (t.packageId && t.type === "recharge") {
// //         packageSalesTotal += amount;
// //         packageSalesCount += 1;
// //       }
// //       if (mode === "MIXED") {
// //         splitTenderTotal += amount;
// //         splitTenderCount += 1;
// //       }
// //     }

// //     const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
// //       (s, v) => s + v,
// //       0,
// //     );
// //     const directSaleTotal = Object.values(directSaleByMode).reduce(
// //       (s, v) => s + v,
// //       0,
// //     );

// //     const financial = {
// //       cardCollection: {
// //         byMode: cardCollectionByMode,
// //         total: cardCollectionTotal,
// //       },
// //       directSale: { byMode: directSaleByMode, total: directSaleTotal },
// //       totalCollection: cardCollectionTotal + directSaleTotal,
// //       reversalTotal,
// //       refundTotal,
// //       reissueFeeTotal,
// //       discounts: {
// //         total: Number(discountTotal.toFixed(2)),
// //         count: discountCount,
// //       },
// //       packageSales: { total: packageSalesTotal, count: packageSalesCount },
// //       splitTender: { total: splitTenderTotal, count: splitTenderCount },
// //     };

// //     // ---------- B. Card issuance ----------
// //     const cardWhere: WhereOptions = locationScope
// //       ? { issuedLocationId: { [Op.in]: locationScope } }
// //       : {};
// //     const [newCardsIssued, resetLogs] = await Promise.all([
// //       Card.count({
// //         where: {
// //           tenantId,
// //           createdAt: { [Op.between]: [start, end] },
// //           ...cardWhere,
// //         },
// //       }),
// //       CardResetLog.count({
// //         where: { tenantId, createdAt: { [Op.between]: [start, end] } },
// //       }),
// //     ]);

// //     const newCustomerIds = new Set(
// //       (
// //         await Customer.findAll({
// //           where: {
// //             tenantId,
// //             createdAt: { [Op.between]: [start, end] },
// //             ...(locationScope
// //               ? { locationId: { [Op.in]: locationScope } }
// //               : {}),
// //           },
// //           attributes: ["id"],
// //         })
// //       ).map((c) => c.id),
// //     );

// //     let newCustomerRevenue = 0;
// //     let returningCustomerRevenue = 0;
// //     let vipRevenue = 0;
// //     const vipCustomerIds = new Set(
// //       (
// //         await Customer.findAll({
// //           where: { tenantId, isVip: true },
// //           attributes: ["id"],
// //         })
// //       ).map((c) => c.id),
// //     );

// //     // Need each tx's owning customer - cheapest way without an extra
// //     // query per row is via the card the tx is against.
// //     const cardIds = [...new Set(txs.map((t) => t.cardId).filter(Boolean))];
// //     const cardsForTxs = cardIds.length
// //       ? await Card.findAll({
// //           where: { id: cardIds, tenantId },
// //           attributes: ["id", "customerId"],
// //         })
// //       : [];
// //     const customerIdByCard = new Map(
// //       cardsForTxs.map((c) => [c.id, c.customerId]),
// //     );

// //     for (const t of txs) {
// //       if (!CARD_COLLECTION_TYPES.includes(t.type)) continue;
// //       const amount = Number(t.finalAmount);
// //       const custId = customerIdByCard.get(t.cardId);
// //       if (custId && newCustomerIds.has(custId)) newCustomerRevenue += amount;
// //       else returningCustomerRevenue += amount;
// //       if (custId && vipCustomerIds.has(custId)) vipRevenue += amount;
// //     }

// //     const cardIssuance = {
// //       newCardsIssued,
// //       cardsReset: resetLogs,
// //       newCustomerCount: newCustomerIds.size,
// //       newCustomerRevenue,
// //       returningCustomerRevenue,
// //       vipRevenue,
// //     };

// //     // ---------- C. Game report (deduct = a play) ----------
// //     const gameMap = new Map<
// //       string,
// //       {
// //         deviceId: string | null;
// //         deviceName: string;
// //         playCount: number;
// //         amount: number;
// //       }
// //     >();
// //     for (const t of txs) {
// //       if (t.type !== "deduct") continue;
// //       const key = t.deviceId ?? "unknown";
// //       const existing = gameMap.get(key) ?? {
// //         deviceId: t.deviceId,
// //         deviceName: (t as any).Device?.name ?? "Unknown device",
// //         playCount: 0,
// //         amount: 0,
// //       };
// //       existing.playCount += 1;
// //       existing.amount += Number(t.finalAmount);
// //       gameMap.set(key, existing);
// //     }
// //     const gameReport = [...gameMap.values()].sort(
// //       (a, b) => b.amount - a.amount,
// //     );
// //     const topGames = gameReport.slice(0, 5);
// //     // A machine with real play activity but zero revenue - likely a
// //     // pricing misconfiguration or a payment-recording gap worth a
// //     // manager's attention (this exact pattern showed up in the
// //     // reference PDF: PUNK BLUE and SOFT PLAY OUT, both ₹0 despite
// //     // 50-80 plays each).
// //     const zeroRevenueMachines = gameReport.filter(
// //       (g) => g.playCount > 0 && g.amount === 0,
// //     );

// //     // ---------- D. Game Card usage (master/technician/soft_play_exit/party) ----------
// //     const gameCardByType: Record<string, number> = {
// //       master: 0,
// //       technician: 0,
// //       soft_play_exit: 0,
// //       party: 0,
// //     };
// //     for (const t of txs) {
// //       if (t.cardType && t.cardType !== "customer" && t.type === "deduct") {
// //         gameCardByType[t.cardType] = (gameCardByType[t.cardType] || 0) + 1;
// //       }
// //     }

// //     // ---------- E. Staff / cashier breakdown ----------
// //     const cashierMap = new Map<
// //       string,
// //       {
// //         cashierId: string | null;
// //         cashierName: string;
// //         total: number;
// //         count: number;
// //       }
// //     >();
// //     for (const t of txs) {
// //       if (!COLLECTION_TYPES.includes(t.type)) continue;
// //       const key = t.cashierId ?? "system";
// //       const existing = cashierMap.get(key) ?? {
// //         cashierId: t.cashierId,
// //         cashierName: (t as any).cashier?.name ?? "Online / System",
// //         total: 0,
// //         count: 0,
// //       };
// //       existing.total += Number(t.finalAmount);
// //       existing.count += 1;
// //       cashierMap.set(key, existing);
// //     }
// //     const staffBreakdown = [...cashierMap.values()].sort(
// //       (a, b) => b.total - a.total,
// //     );

// //     // ---------- F. Tickets / inventory ----------
// //     let ticketsWonCount = 0;
// //     let ticketsWonTotal = 0;
// //     let ticketsRedeemedCount = 0;
// //     let ticketsRedeemedTotal = 0;
// //     for (const t of txs) {
// //       if (t.type === "ticket_credit") {
// //         ticketsWonCount += 1;
// //         ticketsWonTotal += t.amountTickets || 0;
// //       }
// //       if (t.type === "ticket_redeem") {
// //         ticketsRedeemedCount += 1;
// //         ticketsRedeemedTotal += Math.abs(t.amountTickets || 0);
// //       }
// //     }

// //     const inventoryMovements = await InventoryMovement.findAll({
// //       where: {
// //         tenantId,
// //         createdAt: { [Op.between]: [start, end] },
// //         reason: { [Op.ne]: "card_issued" }, // card stock deductions aren't a "sale"
// //       },
// //       include: [{ model: InventoryItem, attributes: ["id", "name"] }],
// //     });

// //     const inventory = {
// //       ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
// //       ticketsRedeemed: {
// //         count: ticketsRedeemedCount,
// //         total: ticketsRedeemedTotal,
// //       },
// //       // Raw movement rows for the period - the precise "which prize,
// //       // how many" breakdown needs the Prize/Redemption model, which
// //       // I haven't seen yet - flagged in the reply, not guessed at here.
// //       movements: inventoryMovements.map((m: any) => ({
// //         itemName: m.InventoryItem?.name ?? "Unknown item",
// //         changeQty: m.changeQty,
// //         reason: m.reason,
// //       })),
// //     };

// //     return {
// //       range: { start, end },
// //       financial,
// //       cardIssuance,
// //       gameReport,
// //       topGames,
// //       zeroRevenueMachines,
// //       gameCardByType,
// //       staffBreakdown,
// //       inventory,
// //     };
// //   }
// // }

// // export default new EodService();
// import { Op, WhereOptions } from "sequelize";
// import WalletTransaction from "../db/models/walletTransaction";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import Device from "../db/models/device";
// import Location from "../db/models/location";
// import User from "../db/models/user";
// import Package from "../db/models/package";
// import CardResetLog from "../db/models/cardResetingLog";
// import InventoryMovement from "../db/models/inventoryMovement";
// import InventoryItem from "../db/models/inventoryItem";
// import { BadRequestError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }

// const COLLECTION_TYPES = ["recharge", "reissue_fee"];
// const CARD_COLLECTION_TYPES = ["recharge"];
// const DIRECT_SALE_TYPES = ["reissue_fee"];

// class EodService {
//   private resolveLocationScope(creator: CreatorContext, locationId?: string) {
//     if (creator.role === "tenant_super_admin") {
//       return locationId ? [locationId] : null;
//     }
//     if (locationId && !creator.locationIds.includes(locationId)) {
//       throw new BadRequestError("You don't have access to that branch");
//     }
//     return locationId ? [locationId] : creator.locationIds;
//   }

//   private dayBounds(dateStr: string, endStr?: string) {
//     const start = new Date(`${dateStr}T00:00:00.000`);
//     const end = new Date(`${endStr ?? dateStr}T23:59:59.999`);
//     if (isNaN(start.getTime()) || isNaN(end.getTime())) {
//       throw new BadRequestError("Invalid date range");
//     }
//     if (end < start) {
//       throw new BadRequestError("End date can't be before start date");
//     }
//     return { start, end };
//   }

//   private previousEquivalentRange(start: Date, end: Date) {
//     const spanMs = end.getTime() - start.getTime();
//     const prevEnd = new Date(start.getTime() - 1);
//     const prevStart = new Date(prevEnd.getTime() - spanMs);
//     return { start: prevStart, end: prevEnd };
//   }

//   async getEODSummary(
//     creator: CreatorContext,
//     filters: {
//       locationId?: string;
//       startDate: string;
//       endDate?: string;
//       compareToPrevious?: boolean;
//     },
//   ) {
//     const locationScope = this.resolveLocationScope(
//       creator,
//       filters.locationId,
//     );
//     const { start, end } = this.dayBounds(filters.startDate, filters.endDate);

//     const current = await this.computeForRange(
//       creator.tenantId,
//       locationScope,
//       start,
//       end,
//     );

//     let comparison: any = null;
//     if (filters.compareToPrevious) {
//       const prev = this.previousEquivalentRange(start, end);
//       const previous = await this.computeForRange(
//         creator.tenantId,
//         locationScope,
//         prev.start,
//         prev.end,
//       );
//       const currTotal = current.financial.totalCollection;
//       const prevTotal = previous.financial.totalCollection;
//       const changePct =
//         prevTotal > 0
//           ? Number((((currTotal - prevTotal) / prevTotal) * 100).toFixed(1))
//           : null;
//       comparison = {
//         previousRangeLabel: `${prev.start.toISOString().slice(0, 10)} to ${prev.end.toISOString().slice(0, 10)}`,
//         previousTotalCollection: prevTotal,
//         changePct,
//       };
//     }

//     return { ...current, comparison };
//   }

//   private async computeForRange(
//     tenantId: string,
//     locationScope: string[] | null,
//     start: Date,
//     end: Date,
//   ) {
//     const locWhere: WhereOptions = locationScope
//       ? { locationId: { [Op.in]: locationScope } }
//       : {};

//     const txs = await WalletTransaction.findAll({
//       where: {
//         tenantId,
//         createdAt: { [Op.between]: [start, end] },
//         ...locWhere,
//       },
//       include: [
//         { model: Device, attributes: ["id", "name", "machineNo"] },
//         { model: Location, attributes: ["id", "name"] },
//         { model: User, as: "cashier", attributes: ["id", "name"] },
//       ],
//     });

//     // ---------- A. Financial ----------
//     const cardCollectionByMode: Record<
//       string,
//       { amount: number; count: number }
//     > = {};
//     const directSaleByMode: Record<string, { amount: number; count: number }> =
//       {};
//     const bySource = {
//       online: { amount: 0, count: 0 },
//       store: { amount: 0, count: 0 },
//     };
//     let reversalTotal = 0;
//     let refundTotal = 0;
//     let reissueFeeTotal = 0;
//     let discountTotal = 0;
//     let discountCount = 0;
//     let packageSalesTotal = 0;
//     let packageSalesCount = 0;
//     let splitTenderTotal = 0;
//     let splitTenderCount = 0;

//     const addToModeTable = (
//       table: Record<string, { amount: number; count: number }>,
//       mode: string,
//       amount: number,
//     ) => {
//       if (!table[mode]) table[mode] = { amount: 0, count: 0 };
//       table[mode].amount += amount;
//       table[mode].count += 1;
//     };

//     for (const t of txs) {
//       const amount = Number(t.finalAmount);
//       const mode = t.paymentMode || "OTHER";

//       if (CARD_COLLECTION_TYPES.includes(t.type)) {
//         addToModeTable(cardCollectionByMode, mode, amount);
//         const source = t.cashierId === null ? "online" : "store";
//         bySource[source].amount += amount;
//         bySource[source].count += 1;
//       }
//       if (DIRECT_SALE_TYPES.includes(t.type)) {
//         addToModeTable(directSaleByMode, mode, amount);
//       }
//       if (t.type === "reversal") reversalTotal += amount;
//       if (t.type === "refund") refundTotal += amount;
//       if (t.type === "reissue_fee") reissueFeeTotal += amount;
//       if (Number(t.discountPct) > 0) {
//         discountTotal += amount * (Number(t.discountPct) / 100);
//         discountCount += 1;
//       }
//       if (t.packageId && t.type === "recharge") {
//         packageSalesTotal += amount;
//         packageSalesCount += 1;
//       }
//       if (mode === "MIXED") {
//         splitTenderTotal += amount;
//         splitTenderCount += 1;
//       }
//     }

//     const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
//       (s, v) => s + v.amount,
//       0,
//     );
//     const directSaleTotal = Object.values(directSaleByMode).reduce(
//       (s, v) => s + v.amount,
//       0,
//     );

//     // NEW - "Quick Payment Report": grouped by the exact recharge
//     // amount charged (₹1000 × 21, ₹2000 × 12...), matching the
//     // reference report's own section by that name - lets a manager
//     // verify "21 people paid exactly ₹1000", not just one lump total.
//     const quickPaymentMap = new Map<
//       number,
//       { amount: number; count: number; total: number }
//     >();
//     for (const t of txs) {
//       if (t.type !== "recharge") continue;
//       const amt = Math.round(Number(t.amountMain));
//       if (amt <= 0) continue;
//       const existing = quickPaymentMap.get(amt) ?? {
//         amount: amt,
//         count: 0,
//         total: 0,
//       };
//       existing.count += 1;
//       existing.total += amt;
//       quickPaymentMap.set(amt, existing);
//     }
//     const quickPayment = [...quickPaymentMap.values()].sort(
//       (a, b) => b.amount - a.amount,
//     );

//     // NEW - "konsa package ke kitne card bane" - grouped by
//     // packageId with the package's real name looked up.
//     const packageIds = [
//       ...new Set(
//         txs.filter((t) => t.packageId).map((t) => t.packageId as string),
//       ),
//     ];
//     const packages = packageIds.length
//       ? await Package.findAll({
//           where: { id: packageIds, tenantId },
//           attributes: ["id", "name"],
//         })
//       : [];
//     const packageNameById = new Map(packages.map((p) => [p.id, p.name]));

//     const packageMap = new Map<
//       string,
//       { packageId: string; packageName: string; count: number; total: number }
//     >();
//     for (const t of txs) {
//       if (t.type !== "recharge" || !t.packageId) continue;
//       const existing = packageMap.get(t.packageId) ?? {
//         packageId: t.packageId,
//         packageName: packageNameById.get(t.packageId) ?? "Unknown package",
//         count: 0,
//         total: 0,
//       };
//       existing.count += 1;
//       existing.total += Number(t.finalAmount);
//       packageMap.set(t.packageId, existing);
//     }
//     const packageBreakdown = [...packageMap.values()].sort(
//       (a, b) => b.total - a.total,
//     );

//     const financial = {
//       cardCollection: {
//         byMode: cardCollectionByMode,
//         total: cardCollectionTotal,
//       },
//       directSale: { byMode: directSaleByMode, total: directSaleTotal },
//       bySource,
//       quickPayment,
//       packageBreakdown,
//       totalCollection: cardCollectionTotal + directSaleTotal,
//       reversalTotal,
//       refundTotal,
//       reissueFeeTotal,
//       discounts: {
//         total: Number(discountTotal.toFixed(2)),
//         count: discountCount,
//       },
//       packageSales: { total: packageSalesTotal, count: packageSalesCount },
//       splitTender: { total: splitTenderTotal, count: splitTenderCount },
//     };

//     // ---------- B. Card issuance ----------
//     const cardWhere: WhereOptions = locationScope
//       ? { issuedLocationId: { [Op.in]: locationScope } }
//       : {};
//     const [newCardsIssued, resetLogs] = await Promise.all([
//       Card.count({
//         where: {
//           tenantId,
//           createdAt: { [Op.between]: [start, end] },
//           ...cardWhere,
//         },
//       }),
//       CardResetLog.count({
//         where: { tenantId, createdAt: { [Op.between]: [start, end] } },
//       }),
//     ]);

//     const newCustomerIds = new Set(
//       (
//         await Customer.findAll({
//           where: {
//             tenantId,
//             createdAt: { [Op.between]: [start, end] },
//             ...(locationScope
//               ? { locationId: { [Op.in]: locationScope } }
//               : {}),
//           },
//           attributes: ["id"],
//         })
//       ).map((c) => c.id),
//     );

//     let newCustomerRevenue = 0;
//     let returningCustomerRevenue = 0;
//     let vipRevenue = 0;
//     const vipCustomerIds = new Set(
//       (
//         await Customer.findAll({
//           where: { tenantId, isVip: true },
//           attributes: ["id"],
//         })
//       ).map((c) => c.id),
//     );

//     const cardIds = [...new Set(txs.map((t) => t.cardId).filter(Boolean))];
//     const cardsForTxs = cardIds.length
//       ? await Card.findAll({
//           where: { id: cardIds, tenantId },
//           attributes: ["id", "customerId"],
//         })
//       : [];
//     const customerIdByCard = new Map(
//       cardsForTxs.map((c) => [c.id, c.customerId]),
//     );

//     for (const t of txs) {
//       if (!CARD_COLLECTION_TYPES.includes(t.type)) continue;
//       const amount = Number(t.finalAmount);
//       const custId = customerIdByCard.get(t.cardId);
//       if (custId && newCustomerIds.has(custId)) newCustomerRevenue += amount;
//       else returningCustomerRevenue += amount;
//       if (custId && vipCustomerIds.has(custId)) vipRevenue += amount;
//     }

//     const cardIssuance = {
//       newCardsIssued,
//       cardsReset: resetLogs,
//       newCustomerCount: newCustomerIds.size,
//       newCustomerRevenue,
//       returningCustomerRevenue,
//       vipRevenue,
//     };

//     // ---------- C. Game report (deduct = a play) ----------
//     const gameMap = new Map<
//       string,
//       {
//         deviceId: string | null;
//         deviceName: string;
//         playCount: number;
//         amount: number;
//       }
//     >();
//     for (const t of txs) {
//       if (t.type !== "deduct") continue;
//       const key = t.deviceId ?? "unknown";
//       const existing = gameMap.get(key) ?? {
//         deviceId: t.deviceId,
//         deviceName: (t as any).Device?.name ?? "Unknown device",
//         playCount: 0,
//         amount: 0,
//       };
//       existing.playCount += 1;
//       existing.amount += Number(t.finalAmount);
//       gameMap.set(key, existing);
//     }
//     const gameReport = [...gameMap.values()].sort(
//       (a, b) => b.amount - a.amount,
//     );
//     const topGames = gameReport.slice(0, 5);
//     const zeroRevenueMachines = gameReport.filter(
//       (g) => g.playCount > 0 && g.amount === 0,
//     );

//     // ---------- D. Game Card usage ----------
//     const gameCardByType: Record<string, number> = {
//       master: 0,
//       technician: 0,
//       soft_play_exit: 0,
//       party: 0,
//     };
//     for (const t of txs) {
//       if (t.cardType && t.cardType !== "customer" && t.type === "deduct") {
//         gameCardByType[t.cardType] = (gameCardByType[t.cardType] || 0) + 1;
//       }
//     }

//     // ---------- E. Staff / cashier breakdown ----------
//     const cashierMap = new Map<
//       string,
//       {
//         cashierId: string | null;
//         cashierName: string;
//         total: number;
//         count: number;
//       }
//     >();
//     for (const t of txs) {
//       if (!COLLECTION_TYPES.includes(t.type)) continue;
//       const key = t.cashierId ?? "system";
//       const existing = cashierMap.get(key) ?? {
//         cashierId: t.cashierId,
//         cashierName: (t as any).cashier?.name ?? "Online / System",
//         total: 0,
//         count: 0,
//       };
//       existing.total += Number(t.finalAmount);
//       existing.count += 1;
//       cashierMap.set(key, existing);
//     }
//     const staffBreakdown = [...cashierMap.values()].sort(
//       (a, b) => b.total - a.total,
//     );

//     // ---------- F. Tickets / inventory ----------
//     let ticketsWonCount = 0;
//     let ticketsWonTotal = 0;
//     let ticketsRedeemedCount = 0;
//     let ticketsRedeemedTotal = 0;
//     for (const t of txs) {
//       if (t.type === "ticket_credit") {
//         ticketsWonCount += 1;
//         ticketsWonTotal += t.amountTickets || 0;
//       }
//       if (t.type === "ticket_redeem") {
//         ticketsRedeemedCount += 1;
//         ticketsRedeemedTotal += Math.abs(t.amountTickets || 0);
//       }
//     }

//     const inventoryMovements = await InventoryMovement.findAll({
//       where: {
//         tenantId,
//         createdAt: { [Op.between]: [start, end] },
//         reason: { [Op.ne]: "card_issued" },
//       },
//       include: [{ model: InventoryItem, attributes: ["id", "name"] }],
//     });

//     const inventory = {
//       ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
//       ticketsRedeemed: {
//         count: ticketsRedeemedCount,
//         total: ticketsRedeemedTotal,
//       },
//       movements: inventoryMovements.map((m: any) => ({
//         itemName: m.InventoryItem?.name ?? "Unknown item",
//         changeQty: m.changeQty,
//         reason: m.reason,
//       })),
//     };

//     return {
//       range: { start, end },
//       financial,
//       cardIssuance,
//       gameReport,
//       topGames,
//       zeroRevenueMachines,
//       gameCardByType,
//       staffBreakdown,
//       inventory,
//     };
//   }
// }

// export default new EodService();

import { Op, WhereOptions } from "sequelize";
import WalletTransaction from "../db/models/walletTransaction";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import Device from "../db/models/device";
import Location from "../db/models/location";
import User from "../db/models/user";
import Package from "../db/models/package";
import CardResetLog from "../db/models/cardResetingLog";
import InventoryMovement from "../db/models/inventoryMovement";
import InventoryItem from "../db/models/inventoryItem";
import { BadRequestError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
}

const COLLECTION_TYPES = ["recharge", "reissue_fee"];
const CARD_COLLECTION_TYPES = ["recharge"];
const DIRECT_SALE_TYPES = ["reissue_fee"];

class EodService {
  private resolveLocationScope(creator: CreatorContext, locationId?: string) {
    if (creator.role === "tenant_super_admin") {
      return locationId ? [locationId] : null;
    }
    if (locationId && !creator.locationIds.includes(locationId)) {
      throw new BadRequestError("You don't have access to that branch");
    }
    return locationId ? [locationId] : creator.locationIds;
  }

  private dayBounds(dateStr: string, endStr?: string) {
    const start = new Date(`${dateStr}T00:00:00.000`);
    const end = new Date(`${endStr ?? dateStr}T23:59:59.999`);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestError("Invalid date range");
    }
    if (end < start) {
      throw new BadRequestError("End date can't be before start date");
    }
    return { start, end };
  }

  private previousEquivalentRange(start: Date, end: Date) {
    const spanMs = end.getTime() - start.getTime();
    const prevEnd = new Date(start.getTime() - 1);
    const prevStart = new Date(prevEnd.getTime() - spanMs);
    return { start: prevStart, end: prevEnd };
  }

  async getEODSummary(
    creator: CreatorContext,
    filters: {
      locationId?: string;
      startDate: string;
      endDate?: string;
      compareToPrevious?: boolean;
    },
  ) {
    const locationScope = this.resolveLocationScope(
      creator,
      filters.locationId,
    );
    const { start, end } = this.dayBounds(filters.startDate, filters.endDate);

    const current = await this.computeForRange(
      creator.tenantId,
      locationScope,
      start,
      end,
    );

    let comparison: any = null;
    if (filters.compareToPrevious) {
      const prev = this.previousEquivalentRange(start, end);
      const previous = await this.computeForRange(
        creator.tenantId,
        locationScope,
        prev.start,
        prev.end,
      );
      const currTotal = current.financial.totalCollection;
      const prevTotal = previous.financial.totalCollection;
      const changePct =
        prevTotal > 0
          ? Number((((currTotal - prevTotal) / prevTotal) * 100).toFixed(1))
          : null;
      comparison = {
        previousRangeLabel: `${prev.start.toISOString().slice(0, 10)} to ${prev.end.toISOString().slice(0, 10)}`,
        previousTotalCollection: prevTotal,
        changePct,
      };
    }

    return { ...current, comparison };
  }

  private async computeForRange(
    tenantId: string,
    locationScope: string[] | null,
    start: Date,
    end: Date,
  ) {
    const locWhere: WhereOptions = locationScope
      ? { locationId: { [Op.in]: locationScope } }
      : {};

    const txs = await WalletTransaction.findAll({
      where: {
        tenantId,
        createdAt: { [Op.between]: [start, end] },
        ...locWhere,
      },
      include: [
        { model: Device, attributes: ["id", "name", "machineNo"] },
        { model: Location, attributes: ["id", "name"] },
        { model: User, as: "cashier", attributes: ["id", "name"] },
      ],
    });

    // ---------- A. Financial ----------
    // const cardCollectionByMode: Record<
    //   string,
    //   { amount: number; count: number }
    // > = {};
    // const directSaleByMode: Record<string, { amount: number; count: number }> =
    //   {};
    // const bySource = {
    //   online: { amount: 0, count: 0 },
    //   store: { amount: 0, count: 0 },
    // };
    // let reversalTotal = 0;
    // let refundTotal = 0;
    // let reissueFeeTotal = 0;
    // let discountTotal = 0;
    // let discountCount = 0;
    // let packageSalesTotal = 0;
    // let packageSalesCount = 0;
    // let splitTenderTotal = 0;
    // let splitTenderCount = 0;

    // const addToModeTable = (
    //   table: Record<string, { amount: number; count: number }>,
    //   mode: string,
    //   amount: number,
    // ) => {
    //   if (!table[mode]) table[mode] = { amount: 0, count: 0 };
    //   table[mode].amount += amount;
    //   table[mode].count += 1;
    // };

    // for (const t of txs) {
    //   const amount = Number(t.finalAmount);
    //   const mode = t.paymentMode || "OTHER";

    //   if (CARD_COLLECTION_TYPES.includes(t.type)) {
    //     addToModeTable(cardCollectionByMode, mode, amount);
    //     const source = t.cashierId === null ? "online" : "store";
    //     bySource[source].amount += amount;
    //     bySource[source].count += 1;
    //   }
    //   if (DIRECT_SALE_TYPES.includes(t.type)) {
    //     addToModeTable(directSaleByMode, mode, amount);
    //   }
    //   if (t.type === "reversal") reversalTotal += amount;
    //   if (t.type === "refund") refundTotal += amount;
    //   if (t.type === "reissue_fee") reissueFeeTotal += amount;
    //   if (Number(t.discountPct) > 0) {
    //     discountTotal += amount * (Number(t.discountPct) / 100);
    //     discountCount += 1;
    //   }
    //   if (t.packageId && t.type === "recharge") {
    //     packageSalesTotal += amount;
    //     packageSalesCount += 1;
    //   }
    //   if (mode === "MIXED") {
    //     splitTenderTotal += amount;
    //     splitTenderCount += 1;
    //   }
    // }

    // const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
    //   (s, v) => s + v.amount,
    //   0,
    // );
    // const directSaleTotal = Object.values(directSaleByMode).reduce(
    //   (s, v) => s + v.amount,
    //   0,
    // );

    // const quickPaymentMap = new Map<
    //   number,
    //   { amount: number; count: number; total: number }
    // >();
    // for (const t of txs) {
    //   if (t.type !== "recharge") continue;
    //   const amt = Math.round(Number(t.amountMain));
    //   if (amt <= 0) continue;
    //   const existing = quickPaymentMap.get(amt) ?? {
    //     amount: amt,
    //     count: 0,
    //     total: 0,
    //   };
    //   existing.count += 1;
    //   existing.total += amt;
    //   quickPaymentMap.set(amt, existing);
    // }
    // const quickPayment = [...quickPaymentMap.values()].sort(
    //   (a, b) => b.amount - a.amount,
    // );

    // const packageIds = [
    //   ...new Set(
    //     txs.filter((t) => t.packageId).map((t) => t.packageId as string),
    //   ),
    // ];
    // const packages = packageIds.length
    //   ? await Package.findAll({
    //       where: { id: packageIds, tenantId },
    //       attributes: ["id", "name"],
    //     })
    //   : [];
    // const packageNameById = new Map(packages.map((p) => [p.id, p.name]));

    // const packageMap = new Map<
    //   string,
    //   { packageId: string; packageName: string; count: number; total: number }
    // >();
    // for (const t of txs) {
    //   if (t.type !== "recharge" || !t.packageId) continue;
    //   const existing = packageMap.get(t.packageId) ?? {
    //     packageId: t.packageId,
    //     packageName: packageNameById.get(t.packageId) ?? "Unknown package",
    //     count: 0,
    //     total: 0,
    //   };
    //   existing.count += 1;
    //   existing.total += Number(t.finalAmount);
    //   packageMap.set(t.packageId, existing);
    // }
    // const packageBreakdown = [...packageMap.values()].sort(
    //   (a, b) => b.total - a.total,
    // );

    // const financial = {
    //   cardCollection: {
    //     byMode: cardCollectionByMode,
    //     total: cardCollectionTotal,
    //   },
    //   directSale: { byMode: directSaleByMode, total: directSaleTotal },
    //   bySource,
    //   quickPayment,
    //   packageBreakdown,
    //   totalCollection: cardCollectionTotal + directSaleTotal,
    //   reversalTotal,
    //   refundTotal,
    //   reissueFeeTotal,
    //   discounts: {
    //     total: Number(discountTotal.toFixed(2)),
    //     count: discountCount,
    //   },
    //   packageSales: { total: packageSalesTotal, count: packageSalesCount },
    //   splitTender: { total: splitTenderTotal, count: splitTenderCount },
    // };
    // ---------- A. Financial ----------
    const cardCollectionByMode: Record<
      string,
      { amount: number; count: number }
    > = {};
    const directSaleByMode: Record<string, { amount: number; count: number }> =
      {};
    const bySource = {
      online: { amount: 0, count: 0 },
      store: { amount: 0, count: 0 },
    };
    let reversalTotal = 0;
    let reversalCount = 0; // NEW
    // NEW - specifically the reversals that undid a MONEY-collecting
    // transaction (a recharge/refund/adjustment), not a game-play
    // reversal. reverseLastTransaction's own sign logic already
    // encodes this: reversing a CREDIT_TYPE (recharge/refund/
    // adjustment/ticket_credit) flips the delta negative - so a
    // negative amountMain+amountBonus on a reversal row means real
    // sale money left the till today. This is exactly what needs to
    // be subtracted from Total Collection to get a genuinely
    // reconcilable "what we actually kept" figure - "sale mein minus"
    // wasn't happening before this.
    let moneySaleReversedTotal = 0;
    let moneySaleReversedCount = 0;
    let refundTotal = 0;
    let reissueFeeTotal = 0;
    let discountTotal = 0;
    let discountCount = 0;
    let packageSalesTotal = 0;
    let packageSalesCount = 0;
    let splitTenderTotal = 0;
    let splitTenderCount = 0;

    const addToModeTable = (
      table: Record<string, { amount: number; count: number }>,
      mode: string,
      amount: number,
    ) => {
      if (!table[mode]) table[mode] = { amount: 0, count: 0 };
      table[mode].amount += amount;
      table[mode].count += 1;
    };

    for (const t of txs) {
      const amount = Number(t.finalAmount);
      const mode = t.paymentMode || "OTHER";

      if (CARD_COLLECTION_TYPES.includes(t.type)) {
        addToModeTable(cardCollectionByMode, mode, amount);
        const source = t.cashierId === null ? "online" : "store";
        bySource[source].amount += amount;
        bySource[source].count += 1;
      }
      if (DIRECT_SALE_TYPES.includes(t.type)) {
        addToModeTable(directSaleByMode, mode, amount);
      }
      //   if (t.type === "reversal") {
      //     reversalTotal += amount;
      //     reversalCount += 1;
      //     const delta = Number(t.amountMain) + Number(t.amountBonus);
      //     if (delta < 0) {
      //       moneySaleReversedTotal += Math.abs(delta);
      //       moneySaleReversedCount += 1;
      //     }
      //   }
      if (t.type === "reversal") {
        reversalTotal += amount;
        reversalCount += 1;
        // FIXED - the actual bug. amountMain+amountBonus is the
        // WALLET balance delta (includes bonus, since bonus really
        // does leave the customer's wallet on a reversal). But
        // "sale" was never bonus - bonus was always free money on
        // top. A reversal's own finalAmount already mirrors the
        // ORIGINAL transaction's finalAmount exactly (see
        // reverseLastTransaction: finalAmount =
        // Math.abs(original.finalAmount)), and a recharge's
        // finalAmount was always main-only (post-discount) to begin
        // with - so `amount` (= t.finalAmount) here is already
        // EXACTLY the sale figure being undone. No bonus math needed
        // at all; using amountMain+amountBonus was double-counting
        // bonus into "sale reversed" that was never sale.
        //
        // Sign check still uses amountMain+amountBonus purely to
        // detect WHICH KIND of transaction this reversal undid (a
        // credit like recharge/refund vs a debit like a play) -
        // that classification logic is correct as-is; only the
        // AMOUNT subtracted was wrong.
        const delta = Number(t.amountMain) + Number(t.amountBonus);
        if (delta < 0) {
          moneySaleReversedTotal += amount;
          moneySaleReversedCount += 1;
        }
      }
      if (t.type === "refund") refundTotal += amount;
      if (t.type === "reissue_fee") reissueFeeTotal += amount;
      if (Number(t.discountPct) > 0) {
        discountTotal += amount * (Number(t.discountPct) / 100);
        discountCount += 1;
      }
      if (t.packageId && t.type === "recharge") {
        packageSalesTotal += amount;
        packageSalesCount += 1;
      }
      if (mode === "MIXED") {
        splitTenderTotal += amount;
        splitTenderCount += 1;
      }
    }

    const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
      (s, v) => s + v.amount,
      0,
    );
    const directSaleTotal = Object.values(directSaleByMode).reduce(
      (s, v) => s + v.amount,
      0,
    );
    const grossTotalCollection = cardCollectionTotal + directSaleTotal;
    // NEW - the actual figure that answers "sale mein minus ho raha
    // hai na" - gross collection minus whatever sale money was
    // reversed the same day.
    const netTotalCollection = grossTotalCollection - moneySaleReversedTotal;

    const quickPaymentMap = new Map<
      number,
      { amount: number; count: number; total: number }
    >();
    for (const t of txs) {
      if (t.type !== "recharge") continue;
      const amt = Math.round(Number(t.amountMain));
      if (amt <= 0) continue;
      const existing = quickPaymentMap.get(amt) ?? {
        amount: amt,
        count: 0,
        total: 0,
      };
      existing.count += 1;
      existing.total += amt;
      quickPaymentMap.set(amt, existing);
    }
    const quickPayment = [...quickPaymentMap.values()].sort(
      (a, b) => b.amount - a.amount,
    );

    const packageIds = [
      ...new Set(
        txs.filter((t) => t.packageId).map((t) => t.packageId as string),
      ),
    ];
    const packages = packageIds.length
      ? await Package.findAll({
          where: { id: packageIds, tenantId },
          attributes: ["id", "name"],
        })
      : [];
    const packageNameById = new Map(packages.map((p) => [p.id, p.name]));

    const packageMap = new Map<
      string,
      { packageId: string; packageName: string; count: number; total: number }
    >();
    for (const t of txs) {
      if (t.type !== "recharge" || !t.packageId) continue;
      const existing = packageMap.get(t.packageId) ?? {
        packageId: t.packageId,
        packageName: packageNameById.get(t.packageId) ?? "Unknown package",
        count: 0,
        total: 0,
      };
      existing.count += 1;
      existing.total += Number(t.finalAmount);
      packageMap.set(t.packageId, existing);
    }
    const packageBreakdown = [...packageMap.values()].sort(
      (a, b) => b.total - a.total,
    );

    const financial = {
      cardCollection: {
        byMode: cardCollectionByMode,
        total: cardCollectionTotal,
      },
      directSale: { byMode: directSaleByMode, total: directSaleTotal },
      bySource,
      quickPayment,
      packageBreakdown,
      totalCollection: grossTotalCollection,
      netTotalCollection, // NEW
      reversalTotal,
      reversalCount, // NEW
      moneySaleReversedTotal, // NEW
      moneySaleReversedCount, // NEW
      refundTotal,
      reissueFeeTotal,
      discounts: {
        total: Number(discountTotal.toFixed(2)),
        count: discountCount,
      },
      packageSales: { total: packageSalesTotal, count: packageSalesCount },
      splitTender: { total: splitTenderTotal, count: splitTenderCount },
    };

    // ---------- B. Card issuance ----------
    const cardWhere: WhereOptions = locationScope
      ? { issuedLocationId: { [Op.in]: locationScope } }
      : {};
    const [newCardsIssued, resetLogs] = await Promise.all([
      Card.count({
        where: {
          tenantId,
          createdAt: { [Op.between]: [start, end] },
          ...cardWhere,
        },
      }),
      CardResetLog.count({
        where: { tenantId, createdAt: { [Op.between]: [start, end] } },
      }),
    ]);

    const newCustomerIds = new Set(
      (
        await Customer.findAll({
          where: {
            tenantId,
            createdAt: { [Op.between]: [start, end] },
            ...(locationScope
              ? { locationId: { [Op.in]: locationScope } }
              : {}),
          },
          attributes: ["id"],
        })
      ).map((c) => c.id),
    );

    let newCustomerRevenue = 0;
    let returningCustomerRevenue = 0;
    let vipRevenue = 0;
    const vipCustomerIds = new Set(
      (
        await Customer.findAll({
          where: { tenantId, isVip: true },
          attributes: ["id"],
        })
      ).map((c) => c.id),
    );

    const cardIds = [...new Set(txs.map((t) => t.cardId).filter(Boolean))];
    const cardsForTxs = cardIds.length
      ? await Card.findAll({
          where: { id: cardIds, tenantId },
          attributes: ["id", "customerId"],
        })
      : [];
    const customerIdByCard = new Map(
      cardsForTxs.map((c) => [c.id, c.customerId]),
    );

    for (const t of txs) {
      if (!CARD_COLLECTION_TYPES.includes(t.type)) continue;
      const amount = Number(t.finalAmount);
      const custId = customerIdByCard.get(t.cardId);
      if (custId && newCustomerIds.has(custId)) newCustomerRevenue += amount;
      else returningCustomerRevenue += amount;
      if (custId && vipCustomerIds.has(custId)) vipRevenue += amount;
    }

    // NEW - card stock. Physical card stock is inherently a
    // per-branch concept (each branch keeps its own box of blank
    // cards) - doesn't make sense summed across branches, so this
    // only populates when scoped to exactly ONE branch. When "All
    // branches" is selected (locationScope null or multiple), this
    // stays null and the frontend shows a neutral "pick one branch"
    // message rather than a misleading combined number.
    let cardStock: {
      itemName: string;
      remaining: number;
      lowStock: boolean;
      outOfStock: boolean;
    } | null = null;
    if (locationScope && locationScope.length === 1) {
      const stockItem = await InventoryItem.findOne({
        where: {
          tenantId,
          locationId: locationScope[0],
          isCardStock: true,
        },
      });
      if (stockItem) {
        cardStock = {
          itemName: stockItem.name,
          remaining: stockItem.stockQty,
          lowStock: stockItem.stockQty <= stockItem.reorderLevel,
          outOfStock: stockItem.stockQty <= 0,
        };
      }
    }

    const cardIssuance = {
      newCardsIssued,
      cardsReset: resetLogs,
      newCustomerCount: newCustomerIds.size,
      newCustomerRevenue,
      returningCustomerRevenue,
      vipRevenue,
      cardStock, // NEW
    };

    // ---------- C. Game report (deduct = a play) ----------
    const gameMap = new Map<
      string,
      {
        deviceId: string | null;
        deviceName: string;
        playCount: number;
        amount: number;
      }
    >();
    for (const t of txs) {
      if (t.type !== "deduct") continue;
      const key = t.deviceId ?? "unknown";
      const existing = gameMap.get(key) ?? {
        deviceId: t.deviceId,
        deviceName: (t as any).Device?.name ?? "Unknown device",
        playCount: 0,
        amount: 0,
      };
      existing.playCount += 1;
      existing.amount += Number(t.finalAmount);
      gameMap.set(key, existing);
    }
    // NEW - avgPerPlay, derived straight from the two numbers already
    // being tracked per machine - no extra query needed.
    const gameReport = [...gameMap.values()]
      .map((g) => ({
        ...g,
        avgPerPlay:
          g.playCount > 0 ? Number((g.amount / g.playCount).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
    const topGames = gameReport.slice(0, 5);
    const zeroRevenueMachines = gameReport.filter(
      (g) => g.playCount > 0 && g.amount === 0,
    );

    // ---------- D. Game Card usage ----------
    const gameCardByType: Record<string, number> = {
      master: 0,
      technician: 0,
      soft_play_exit: 0,
      party: 0,
    };
    for (const t of txs) {
      if (t.cardType && t.cardType !== "customer" && t.type === "deduct") {
        gameCardByType[t.cardType] = (gameCardByType[t.cardType] || 0) + 1;
      }
    }

    // ---------- E. Staff / cashier breakdown ----------
    const cashierMap = new Map<
      string,
      {
        cashierId: string | null;
        cashierName: string;
        total: number;
        count: number;
      }
    >();
    for (const t of txs) {
      if (!COLLECTION_TYPES.includes(t.type)) continue;
      const key = t.cashierId ?? "system";
      const existing = cashierMap.get(key) ?? {
        cashierId: t.cashierId,
        cashierName: (t as any).cashier?.name ?? "Online / System",
        total: 0,
        count: 0,
      };
      existing.total += Number(t.finalAmount);
      existing.count += 1;
      cashierMap.set(key, existing);
    }
    const staffBreakdown = [...cashierMap.values()].sort(
      (a, b) => b.total - a.total,
    );

    // ---------- F. Tickets / inventory ----------
    let ticketsWonCount = 0;
    let ticketsWonTotal = 0;
    let ticketsRedeemedCount = 0;
    let ticketsRedeemedTotal = 0;
    for (const t of txs) {
      if (t.type === "ticket_credit") {
        ticketsWonCount += 1;
        ticketsWonTotal += t.amountTickets || 0;
      }
      if (t.type === "ticket_redeem") {
        ticketsRedeemedCount += 1;
        ticketsRedeemedTotal += Math.abs(t.amountTickets || 0);
      }
    }

    const inventoryMovements = await InventoryMovement.findAll({
      where: {
        tenantId,
        createdAt: { [Op.between]: [start, end] },
        reason: { [Op.ne]: "card_issued" },
      },
      include: [{ model: InventoryItem, attributes: ["id", "name"] }],
    });

    const inventory = {
      ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
      ticketsRedeemed: {
        count: ticketsRedeemedCount,
        total: ticketsRedeemedTotal,
      },
      movements: inventoryMovements.map((m: any) => ({
        itemName: m.InventoryItem?.name ?? "Unknown item",
        changeQty: m.changeQty,
        reason: m.reason,
      })),
    };

    return {
      range: { start, end },
      financial,
      cardIssuance,
      gameReport,
      topGames,
      zeroRevenueMachines,
      gameCardByType,
      staffBreakdown,
      inventory,
    };
  }
}

export default new EodService();
