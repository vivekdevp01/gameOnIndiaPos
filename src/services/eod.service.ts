// // // // import { Op, WhereOptions } from "sequelize";
// // // // import WalletTransaction from "../db/models/walletTransaction";
// // // // import Card from "../db/models/card";
// // // // import Customer from "../db/models/customer";
// // // // import Device from "../db/models/device";
// // // // import Location from "../db/models/location";
// // // // import User from "../db/models/user";
// // // // import Package from "../db/models/package";
// // // // import CardResetLog from "../db/models/cardResetingLog";
// // // // import InventoryMovement from "../db/models/inventoryMovement";
// // // // import InventoryItem from "../db/models/inventoryItem";
// // // // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // // // import { BadRequestError } from "../utils/errors/app.error";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // const COLLECTION_TYPES = ["recharge", "reissue_fee"];
// // // // const CARD_COLLECTION_TYPES = ["recharge"];
// // // // const DIRECT_SALE_TYPES = ["reissue_fee"];

// // // // class EodService {
// // // //   private resolveLocationScope(creator: CreatorContext, locationId?: string) {
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       return locationId ? [locationId] : null;
// // // //     }
// // // //     if (locationId && !creator.locationIds.includes(locationId)) {
// // // //       throw new BadRequestError("You don't have access to that branch");
// // // //     }
// // // //     return locationId ? [locationId] : creator.locationIds;
// // // //   }

// // // //   private dayBounds(dateStr: string, endStr?: string) {
// // // //     const start = new Date(`${dateStr}T00:00:00.000`);
// // // //     const end = new Date(`${endStr ?? dateStr}T23:59:59.999`);
// // // //     if (isNaN(start.getTime()) || isNaN(end.getTime())) {
// // // //       throw new BadRequestError("Invalid date range");
// // // //     }
// // // //     if (end < start) {
// // // //       throw new BadRequestError("End date can't be before start date");
// // // //     }
// // // //     return { start, end };
// // // //   }

// // // //   private previousEquivalentRange(start: Date, end: Date) {
// // // //     const spanMs = end.getTime() - start.getTime();
// // // //     const prevEnd = new Date(start.getTime() - 1);
// // // //     const prevStart = new Date(prevEnd.getTime() - spanMs);
// // // //     return { start: prevStart, end: prevEnd };
// // // //   }

// // // //   async getEODSummary(
// // // //     creator: CreatorContext,
// // // //     filters: {
// // // //       locationId?: string;
// // // //       startDate: string;
// // // //       endDate?: string;
// // // //       compareToPrevious?: boolean;
// // // //     },
// // // //   ) {
// // // //     const locationScope = this.resolveLocationScope(
// // // //       creator,
// // // //       filters.locationId,
// // // //     );
// // // //     const { start, end } = this.dayBounds(filters.startDate, filters.endDate);

// // // //     const current = await this.computeForRange(
// // // //       creator.tenantId,
// // // //       locationScope,
// // // //       start,
// // // //       end,
// // // //     );

// // // //     let comparison: any = null;
// // // //     if (filters.compareToPrevious) {
// // // //       const prev = this.previousEquivalentRange(start, end);
// // // //       const previous = await this.computeForRange(
// // // //         creator.tenantId,
// // // //         locationScope,
// // // //         prev.start,
// // // //         prev.end,
// // // //       );
// // // //       const currTotal = current.financial.totalCollection;
// // // //       const prevTotal = previous.financial.totalCollection;
// // // //       const changePct =
// // // //         prevTotal > 0
// // // //           ? Number((((currTotal - prevTotal) / prevTotal) * 100).toFixed(1))
// // // //           : null;
// // // //       comparison = {
// // // //         previousRangeLabel: `${prev.start.toISOString().slice(0, 10)} to ${prev.end.toISOString().slice(0, 10)}`,
// // // //         previousTotalCollection: prevTotal,
// // // //         changePct,
// // // //       };
// // // //     }

// // // //     return { ...current, comparison };
// // // //   }

// // // //   private async computeForRange(
// // // //     tenantId: string,
// // // //     locationScope: string[] | null,
// // // //     start: Date,
// // // //     end: Date,
// // // //   ) {
// // // //     const locWhere: WhereOptions = locationScope
// // // //       ? { locationId: { [Op.in]: locationScope } }
// // // //       : {};

// // // //     const txs = await WalletTransaction.findAll({
// // // //       where: {
// // // //         tenantId,
// // // //         createdAt: { [Op.between]: [start, end] },
// // // //         ...locWhere,
// // // //       },
// // // //       include: [
// // // //         { model: Device, attributes: ["id", "name", "machineNo"] },
// // // //         { model: Location, attributes: ["id", "name"] },
// // // //         { model: User, as: "cashier", attributes: ["id", "name"] },
// // // //       ],
// // // //     });

// // // //     // ---------- A. Financial ----------
// // // //     const cardCollectionByMode: Record<
// // // //       string,
// // // //       { amount: number; count: number }
// // // //     > = {};
// // // //     const directSaleByMode: Record<string, { amount: number; count: number }> =
// // // //       {};
// // // //     const bySource = {
// // // //       online: { amount: 0, count: 0 },
// // // //       store: { amount: 0, count: 0 },
// // // //     };
// // // //     // NEW - the mutually-exclusive App/Cash/UPI/Card split, purely
// // // //     // for the EOD email's per-mode breakdown (cardCollectionByMode
// // // //     // above stays as-is for the existing PDF/dashboard, which don't
// // // //     // need this distinction). "app" always means an ONLINE (customer
// // // //     // app) recharge regardless of its own paymentMode - since an app
// // // //     // recharge is almost always UPI/gateway under the hood, folding
// // // //     // it into the UPI bucket too would double-count that money. Only
// // // //     // IN-STORE transactions get split by mode; every app recharge
// // // //     // goes into its own bucket instead. app + cash + upi + card +
// // // //     // other always sums exactly to cardCollectionTotal.
// // // //     const saleModes: Record<string, { amount: number; count: number }> = {};
// // // //     let reversalTotal = 0;
// // // //     let reversalCount = 0;
// // // //     let moneySaleReversedTotal = 0;
// // // //     let moneySaleReversedCount = 0;
// // // //     let refundTotal = 0;
// // // //     let reissueFeeTotal = 0;
// // // //     let discountTotal = 0;
// // // //     let discountCount = 0;
// // // //     let packageSalesTotal = 0;
// // // //     let packageSalesCount = 0;
// // // //     let splitTenderTotal = 0;
// // // //     let splitTenderCount = 0;

// // // //     const addToModeTable = (
// // // //       table: Record<string, { amount: number; count: number }>,
// // // //       mode: string,
// // // //       amount: number,
// // // //     ) => {
// // // //       if (!table[mode]) table[mode] = { amount: 0, count: 0 };
// // // //       table[mode].amount += amount;
// // // //       table[mode].count += 1;
// // // //     };

// // // //     for (const t of txs) {
// // // //       const amount = Number(t.finalAmount);
// // // //       const mode = t.paymentMode || "OTHER";

// // // //       if (CARD_COLLECTION_TYPES.includes(t.type)) {
// // // //         addToModeTable(cardCollectionByMode, mode, amount);
// // // //         const source = t.cashierId === null ? "online" : "store";
// // // //         bySource[source].amount += amount;
// // // //         bySource[source].count += 1;

// // // //         // NEW - see saleModes comment above.
// // // //         if (source === "online") {
// // // //           addToModeTable(saleModes, "app", amount);
// // // //         } else if (mode === "CASH" || mode === "UPI" || mode === "CARD") {
// // // //           addToModeTable(saleModes, mode.toLowerCase(), amount);
// // // //         } else {
// // // //           addToModeTable(saleModes, "other", amount);
// // // //         }
// // // //       }
// // // //       if (DIRECT_SALE_TYPES.includes(t.type)) {
// // // //         addToModeTable(directSaleByMode, mode, amount);
// // // //       }
// // // //       if (t.type === "reversal") {
// // // //         reversalTotal += amount;
// // // //         reversalCount += 1;
// // // //         const delta = Number(t.amountMain) + Number(t.amountBonus);
// // // //         if (delta < 0) {
// // // //           moneySaleReversedTotal += amount;
// // // //           moneySaleReversedCount += 1;
// // // //         }
// // // //       }
// // // //       if (t.type === "refund") refundTotal += amount;
// // // //       if (t.type === "reissue_fee") reissueFeeTotal += amount;
// // // //       if (Number(t.discountPct) > 0) {
// // // //         discountTotal += amount * (Number(t.discountPct) / 100);
// // // //         discountCount += 1;
// // // //       }
// // // //       if (t.packageId && t.type === "recharge") {
// // // //         packageSalesTotal += amount;
// // // //         packageSalesCount += 1;
// // // //       }
// // // //       if (mode === "MIXED") {
// // // //         splitTenderTotal += amount;
// // // //         splitTenderCount += 1;
// // // //       }
// // // //     }

// // // //     const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
// // // //       (s, v) => s + v.amount,
// // // //       0,
// // // //     );
// // // //     const directSaleTotal = Object.values(directSaleByMode).reduce(
// // // //       (s, v) => s + v.amount,
// // // //       0,
// // // //     );
// // // //     const grossTotalCollection = cardCollectionTotal + directSaleTotal;
// // // //     const netTotalCollection = grossTotalCollection - moneySaleReversedTotal;

// // // //     const quickPaymentMap = new Map<
// // // //       number,
// // // //       { amount: number; count: number; total: number }
// // // //     >();
// // // //     for (const t of txs) {
// // // //       if (t.type !== "recharge") continue;
// // // //       const amt = Math.round(Number(t.amountMain));
// // // //       if (amt <= 0) continue;
// // // //       const existing = quickPaymentMap.get(amt) ?? {
// // // //         amount: amt,
// // // //         count: 0,
// // // //         total: 0,
// // // //       };
// // // //       existing.count += 1;
// // // //       existing.total += amt;
// // // //       quickPaymentMap.set(amt, existing);
// // // //     }
// // // //     const quickPayment = [...quickPaymentMap.values()].sort(
// // // //       (a, b) => b.amount - a.amount,
// // // //     );

// // // //     const packageIds = [
// // // //       ...new Set(
// // // //         txs.filter((t) => t.packageId).map((t) => t.packageId as string),
// // // //       ),
// // // //     ];
// // // //     const packages = packageIds.length
// // // //       ? await Package.findAll({
// // // //           where: { id: packageIds, tenantId },
// // // //           attributes: ["id", "name"],
// // // //         })
// // // //       : [];
// // // //     const packageNameById = new Map(packages.map((p) => [p.id, p.name]));

// // // //     const packageMap = new Map<
// // // //       string,
// // // //       { packageId: string; packageName: string; count: number; total: number }
// // // //     >();
// // // //     for (const t of txs) {
// // // //       if (t.type !== "recharge" || !t.packageId) continue;
// // // //       const existing = packageMap.get(t.packageId) ?? {
// // // //         packageId: t.packageId,
// // // //         packageName: packageNameById.get(t.packageId) ?? "Unknown package",
// // // //         count: 0,
// // // //         total: 0,
// // // //       };
// // // //       existing.count += 1;
// // // //       existing.total += Number(t.finalAmount);
// // // //       packageMap.set(t.packageId, existing);
// // // //     }
// // // //     const packageBreakdown = [...packageMap.values()].sort(
// // // //       (a, b) => b.total - a.total,
// // // //     );

// // // //     const financial = {
// // // //       cardCollection: {
// // // //         byMode: cardCollectionByMode,
// // // //         total: cardCollectionTotal,
// // // //       },
// // // //       directSale: { byMode: directSaleByMode, total: directSaleTotal },
// // // //       bySource,
// // // //       saleModes, // NEW - {cash, upi, card, app, other?} each {amount, count}, mutually exclusive
// // // //       quickPayment,
// // // //       packageBreakdown,
// // // //       totalCollection: grossTotalCollection,
// // // //       netTotalCollection,
// // // //       reversalTotal,
// // // //       reversalCount,
// // // //       moneySaleReversedTotal,
// // // //       moneySaleReversedCount,
// // // //       refundTotal,
// // // //       reissueFeeTotal,
// // // //       discounts: {
// // // //         total: Number(discountTotal.toFixed(2)),
// // // //         count: discountCount,
// // // //       },
// // // //       packageSales: { total: packageSalesTotal, count: packageSalesCount },
// // // //       splitTender: { total: splitTenderTotal, count: splitTenderCount },
// // // //     };

// // // //     // ---------- B. Card issuance ----------
// // // //     const cardWhere: WhereOptions = locationScope
// // // //       ? { issuedLocationId: { [Op.in]: locationScope } }
// // // //       : {};
// // // //     const [newCardsIssued, resetLogs] = await Promise.all([
// // // //       Card.count({
// // // //         where: {
// // // //           tenantId,
// // // //           createdAt: { [Op.between]: [start, end] },
// // // //           ...cardWhere,
// // // //         },
// // // //       }),
// // // //       CardResetLog.count({
// // // //         where: { tenantId, createdAt: { [Op.between]: [start, end] } },
// // // //       }),
// // // //     ]);

// // // //     const newCustomerIds = new Set(
// // // //       (
// // // //         await Customer.findAll({
// // // //           where: {
// // // //             tenantId,
// // // //             createdAt: { [Op.between]: [start, end] },
// // // //             ...(locationScope
// // // //               ? { locationId: { [Op.in]: locationScope } }
// // // //               : {}),
// // // //           },
// // // //           attributes: ["id"],
// // // //         })
// // // //       ).map((c) => c.id),
// // // //     );

// // // //     let newCustomerRevenue = 0;
// // // //     let returningCustomerRevenue = 0;
// // // //     let vipRevenue = 0;
// // // //     const vipCustomerIds = new Set(
// // // //       (
// // // //         await Customer.findAll({
// // // //           where: { tenantId, isVip: true },
// // // //           attributes: ["id"],
// // // //         })
// // // //       ).map((c) => c.id),
// // // //     );

// // // //     const cardIds = [...new Set(txs.map((t) => t.cardId).filter(Boolean))];
// // // //     const cardsForTxs = cardIds.length
// // // //       ? await Card.findAll({
// // // //           where: { id: cardIds, tenantId },
// // // //           attributes: ["id", "customerId"],
// // // //         })
// // // //       : [];
// // // //     const customerIdByCard = new Map(
// // // //       cardsForTxs.map((c) => [c.id, c.customerId]),
// // // //     );

// // // //     for (const t of txs) {
// // // //       if (!CARD_COLLECTION_TYPES.includes(t.type)) continue;
// // // //       const amount = Number(t.finalAmount);
// // // //       const custId = customerIdByCard.get(t.cardId);
// // // //       if (custId && newCustomerIds.has(custId)) newCustomerRevenue += amount;
// // // //       else returningCustomerRevenue += amount;
// // // //       if (custId && vipCustomerIds.has(custId)) vipRevenue += amount;
// // // //     }

// // // //     let cardStock: {
// // // //       itemName: string;
// // // //       remaining: number;
// // // //       lowStock: boolean;
// // // //       outOfStock: boolean;
// // // //     } | null = null;
// // // //     if (locationScope && locationScope.length === 1) {
// // // //       const stockItem = await InventoryItem.findOne({
// // // //         where: {
// // // //           tenantId,
// // // //           locationId: locationScope[0],
// // // //           isCardStock: true,
// // // //         },
// // // //       });
// // // //       if (stockItem) {
// // // //         cardStock = {
// // // //           itemName: stockItem.name,
// // // //           remaining: stockItem.stockQty,
// // // //           lowStock: stockItem.stockQty <= stockItem.reorderLevel,
// // // //           outOfStock: stockItem.stockQty <= 0,
// // // //         };
// // // //       }
// // // //     }

// // // //     const cardIssuance = {
// // // //       newCardsIssued,
// // // //       cardsReset: resetLogs,
// // // //       newCustomerCount: newCustomerIds.size,
// // // //       newCustomerRevenue,
// // // //       returningCustomerRevenue,
// // // //       vipRevenue,
// // // //       cardStock,
// // // //     };

// // // //     // ---------- NEW - Party bookings ----------
// // // //     // Uses the permanent assignment log, filtered to this range and
// // // //     // excluding voided (mistake) entries - grouped by label so
// // // //     // "Sharma Birthday: 10 cards" shows up exactly like a genuine EOD
// // // //     // line item, unaffected by tomorrow's reuse/decommission of the
// // // //     // same physical cards, and unaffected by a corrected double-tap.
// // // //     const partyLocWhere = locationScope
// // // //       ? { locationId: { [Op.in]: locationScope } }
// // // //       : {};
// // // //     const partyAssignments = await PartyCardAssignment.findAll({
// // // //       where: {
// // // //         tenantId,
// // // //         createdAt: { [Op.between]: [start, end] },
// // // //         isVoided: false,
// // // //         ...partyLocWhere,
// // // //       },
// // // //     });
// // // //     const partyBookingMap = new Map<string, { label: string; count: number }>();
// // // //     for (const a of partyAssignments) {
// // // //       const key = a.partyLabel || "(no label)";
// // // //       const existing = partyBookingMap.get(key) ?? { label: key, count: 0 };
// // // //       existing.count += 1;
// // // //       partyBookingMap.set(key, existing);
// // // //     }
// // // //     const partyBookings = [...partyBookingMap.values()].sort(
// // // //       (a, b) => b.count - a.count,
// // // //     );

// // // //     // ---------- C. Game report (deduct = a play) ----------
// // // //     const gameMap = new Map<
// // // //       string,
// // // //       {
// // // //         deviceId: string | null;
// // // //         deviceName: string;
// // // //         playCount: number;
// // // //         amount: number;
// // // //       }
// // // //     >();
// // // //     for (const t of txs) {
// // // //       if (t.type !== "deduct") continue;
// // // //       const key = t.deviceId ?? "unknown";
// // // //       const existing = gameMap.get(key) ?? {
// // // //         deviceId: t.deviceId,
// // // //         deviceName: (t as any).Device?.name ?? "Unknown device",
// // // //         playCount: 0,
// // // //         amount: 0,
// // // //       };
// // // //       existing.playCount += 1;
// // // //       existing.amount += Number(t.finalAmount);
// // // //       gameMap.set(key, existing);
// // // //     }
// // // //     const gameReport = [...gameMap.values()]
// // // //       .map((g) => ({
// // // //         ...g,
// // // //         avgPerPlay:
// // // //           g.playCount > 0 ? Number((g.amount / g.playCount).toFixed(2)) : 0,
// // // //       }))
// // // //       .sort((a, b) => b.amount - a.amount);
// // // //     const topGames = gameReport.slice(0, 5);
// // // //     const zeroRevenueMachines = gameReport.filter(
// // // //       (g) => g.playCount > 0 && g.amount === 0,
// // // //     );

// // // //     // ---------- D. Game Card usage ----------
// // // //     const gameCardByType: Record<string, number> = {
// // // //       master: 0,
// // // //       technician: 0,
// // // //       soft_play_exit: 0,
// // // //       party: 0,
// // // //     };
// // // //     for (const t of txs) {
// // // //       if (t.cardType && t.cardType !== "customer" && t.type === "deduct") {
// // // //         gameCardByType[t.cardType] = (gameCardByType[t.cardType] || 0) + 1;
// // // //       }
// // // //     }

// // // //     // ---------- E. Staff / cashier breakdown ----------
// // // //     const cashierMap = new Map<
// // // //       string,
// // // //       {
// // // //         cashierId: string | null;
// // // //         cashierName: string;
// // // //         total: number;
// // // //         count: number;
// // // //       }
// // // //     >();
// // // //     for (const t of txs) {
// // // //       if (!COLLECTION_TYPES.includes(t.type)) continue;
// // // //       const key = t.cashierId ?? "system";
// // // //       const existing = cashierMap.get(key) ?? {
// // // //         cashierId: t.cashierId,
// // // //         cashierName: (t as any).cashier?.name ?? "Online / System",
// // // //         total: 0,
// // // //         count: 0,
// // // //       };
// // // //       existing.total += Number(t.finalAmount);
// // // //       existing.count += 1;
// // // //       cashierMap.set(key, existing);
// // // //     }
// // // //     const staffBreakdown = [...cashierMap.values()].sort(
// // // //       (a, b) => b.total - a.total,
// // // //     );

// // // //     // ---------- F. Tickets / inventory ----------
// // // //     let ticketsWonCount = 0;
// // // //     let ticketsWonTotal = 0;
// // // //     let ticketsRedeemedCount = 0;
// // // //     let ticketsRedeemedTotal = 0;
// // // //     for (const t of txs) {
// // // //       if (t.type === "ticket_credit") {
// // // //         ticketsWonCount += 1;
// // // //         ticketsWonTotal += t.amountTickets || 0;
// // // //       }
// // // //       if (t.type === "ticket_redeem") {
// // // //         ticketsRedeemedCount += 1;
// // // //         ticketsRedeemedTotal += Math.abs(t.amountTickets || 0);
// // // //       }
// // // //     }

// // // //     const inventoryMovements = await InventoryMovement.findAll({
// // // //       where: {
// // // //         tenantId,
// // // //         createdAt: { [Op.between]: [start, end] },
// // // //         reason: { [Op.ne]: "card_issued" },
// // // //       },
// // // //       include: [{ model: InventoryItem, attributes: ["id", "name"] }],
// // // //     });

// // // //     const inventory = {
// // // //       ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
// // // //       ticketsRedeemed: {
// // // //         count: ticketsRedeemedCount,
// // // //         total: ticketsRedeemedTotal,
// // // //       },
// // // //       movements: inventoryMovements.map((m: any) => ({
// // // //         itemName: m.InventoryItem?.name ?? "Unknown item",
// // // //         changeQty: m.changeQty,
// // // //         reason: m.reason,
// // // //       })),
// // // //     };

// // // //     return {
// // // //       range: { start, end },
// // // //       financial,
// // // //       cardIssuance,
// // // //       partyBookings,
// // // //       gameReport,
// // // //       topGames,
// // // //       zeroRevenueMachines,
// // // //       gameCardByType,
// // // //       staffBreakdown,
// // // //       inventory,
// // // //     };
// // // //   }
// // // // }

// // // // export default new EodService();

// // // import { Op, WhereOptions } from "sequelize";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import Card from "../db/models/card";
// // // import Customer from "../db/models/customer";
// // // import Device from "../db/models/device";
// // // import Location from "../db/models/location";
// // // import User from "../db/models/user";
// // // import Package from "../db/models/package";
// // // import CardResetLog from "../db/models/cardResetingLog";
// // // import InventoryMovement from "../db/models/inventoryMovement";
// // // import InventoryItem from "../db/models/inventoryItem";
// // // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // // // Genuinely the actual root cause of inventory/redemption product
// // // // sales never appearing in EOD at all: this service never imported
// // // // or queried the DirectSale/DirectSaleItem tables, which is
// // // // genuinely where ALL product sales (plain inventory sales AND
// // // // redemption-triggered sales - both flow through the exact same
// // // // createDirectSale() in directSale.service.ts) actually live.
// // // import DirectSale from "../db/models/directSale";
// // // import DirectSaleItem from "../db/models/directSaleItem";
// // // import { BadRequestError } from "../utils/errors/app.error";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // const COLLECTION_TYPES = ["recharge", "reissue_fee"];
// // // const CARD_COLLECTION_TYPES = ["recharge"];
// // // const DIRECT_SALE_TYPES = ["reissue_fee"];

// // // class EodService {
// // //   private resolveLocationScope(creator: CreatorContext, locationId?: string) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       return locationId ? [locationId] : null;
// // //     }
// // //     if (locationId && !creator.locationIds.includes(locationId)) {
// // //       throw new BadRequestError("You don't have access to that branch");
// // //     }
// // //     return locationId ? [locationId] : creator.locationIds;
// // //   }

// // //   private dayBounds(dateStr: string, endStr?: string) {
// // //     const start = new Date(`${dateStr}T00:00:00.000`);
// // //     const end = new Date(`${endStr ?? dateStr}T23:59:59.999`);
// // //     if (isNaN(start.getTime()) || isNaN(end.getTime())) {
// // //       throw new BadRequestError("Invalid date range");
// // //     }
// // //     if (end < start) {
// // //       throw new BadRequestError("End date can't be before start date");
// // //     }
// // //     return { start, end };
// // //   }

// // //   private previousEquivalentRange(start: Date, end: Date) {
// // //     const spanMs = end.getTime() - start.getTime();
// // //     const prevEnd = new Date(start.getTime() - 1);
// // //     const prevStart = new Date(prevEnd.getTime() - spanMs);
// // //     return { start: prevStart, end: prevEnd };
// // //   }

// // //   async getEODSummary(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       locationId?: string;
// // //       startDate: string;
// // //       endDate?: string;
// // //       compareToPrevious?: boolean;
// // //     },
// // //   ) {
// // //     const locationScope = this.resolveLocationScope(
// // //       creator,
// // //       filters.locationId,
// // //     );
// // //     const { start, end } = this.dayBounds(filters.startDate, filters.endDate);

// // //     const current = await this.computeForRange(
// // //       creator.tenantId,
// // //       locationScope,
// // //       start,
// // //       end,
// // //     );

// // //     let comparison: any = null;
// // //     if (filters.compareToPrevious) {
// // //       const prev = this.previousEquivalentRange(start, end);
// // //       const previous = await this.computeForRange(
// // //         creator.tenantId,
// // //         locationScope,
// // //         prev.start,
// // //         prev.end,
// // //       );
// // //       const currTotal = current.financial.totalCollection;
// // //       const prevTotal = previous.financial.totalCollection;
// // //       const changePct =
// // //         prevTotal > 0
// // //           ? Number((((currTotal - prevTotal) / prevTotal) * 100).toFixed(1))
// // //           : null;
// // //       comparison = {
// // //         previousRangeLabel: `${prev.start.toISOString().slice(0, 10)} to ${prev.end.toISOString().slice(0, 10)}`,
// // //         previousTotalCollection: prevTotal,
// // //         changePct,
// // //       };
// // //     }

// // //     return { ...current, comparison };
// // //   }

// // //   private async computeForRange(
// // //     tenantId: string,
// // //     locationScope: string[] | null,
// // //     start: Date,
// // //     end: Date,
// // //   ) {
// // //     const locWhere: WhereOptions = locationScope
// // //       ? { locationId: { [Op.in]: locationScope } }
// // //       : {};

// // //     const txs = await WalletTransaction.findAll({
// // //       where: {
// // //         tenantId,
// // //         createdAt: { [Op.between]: [start, end] },
// // //         ...locWhere,
// // //       },
// // //       include: [
// // //         { model: Device, attributes: ["id", "name", "machineNo"] },
// // //         { model: Location, attributes: ["id", "name"] },
// // //         { model: User, as: "cashier", attributes: ["id", "name"] },
// // //       ],
// // //     });

// // //     // ---------- A. Financial ----------
// // //     const cardCollectionByMode: Record<
// // //       string,
// // //       { amount: number; count: number }
// // //     > = {};
// // //     const directSaleByMode: Record<string, { amount: number; count: number }> =
// // //       {};
// // //     const bySource = {
// // //       online: { amount: 0, count: 0 },
// // //       store: { amount: 0, count: 0 },
// // //     };
// // //     // The mutually-exclusive App/Cash/UPI/Card split, purely for the
// // //     // EOD email's per-mode breakdown (cardCollectionByMode above
// // //     // stays as-is for the existing PDF/dashboard, which don't need
// // //     // this distinction). "app" always means an ONLINE (customer app)
// // //     // recharge regardless of its own paymentMode - since an app
// // //     // recharge is almost always UPI/gateway under the hood, folding
// // //     // it into the UPI bucket too would double-count that money. Only
// // //     // IN-STORE transactions get split by mode; every app recharge
// // //     // goes into its own bucket instead. app + cash + upi + card +
// // //     // other always sums exactly to cardCollectionTotal.
// // //     const saleModes: Record<string, { amount: number; count: number }> = {};
// // //     let reversalTotal = 0;
// // //     let reversalCount = 0;
// // //     let moneySaleReversedTotal = 0;
// // //     let moneySaleReversedCount = 0;
// // //     // Genuinely a SEPARATE bucket from moneySaleReversedTotal above.
// // //     // A customer's game/soft-play session being voided is a
// // //     // completely different event from a recharge being refunded -
// // //     // mixing them into one number made it impossible to tell "how
// // //     // much actual money did we give back" from "how many free
// // //     // replays did we grant" (exactly the distinction asked for).
// // //     let gameReversalTotal = 0;
// // //     let gameReversalCount = 0;
// // //     let refundTotal = 0;
// // //     let reissueFeeTotal = 0;
// // //     let discountTotal = 0;
// // //     let discountCount = 0;
// // //     let packageSalesTotal = 0;
// // //     let packageSalesCount = 0;
// // //     let splitTenderTotal = 0;
// // //     let splitTenderCount = 0;
// // //     // NEW - forward-only sums, NEVER touched by reversal subtraction
// // //     // below. This is what genuinely feeds the "Gross Collection"
// // //     // banner in EODFinancialSummary.jsx - "how much money moved
// // //     // through the till today, period" - kept deliberately distinct
// // //     // from cardCollectionByMode/directSaleByMode, which DO get netted
// // //     // by reversals (those feed the by-mode tables and the "Net
// // //     // Collection" banner instead).
// // //     let grossCardCollectionTotal = 0;
// // //     let grossDirectSaleTotal = 0;

// // //     const addToModeTable = (
// // //       table: Record<string, { amount: number; count: number }>,
// // //       mode: string,
// // //       amount: number,
// // //     ) => {
// // //       if (!table[mode]) table[mode] = { amount: 0, count: 0 };
// // //       table[mode].amount += amount;
// // //       table[mode].count += 1;
// // //     };

// // //     // Needed to classify each reversal by what it ORIGINALLY reversed
// // //     // (a game play vs. a recharge vs. a reissue fee), and to know
// // //     // which mode/bucket to net the reversed amount back out of.
// // //     // referenceId on every reversal row is genuinely
// // //     // "reversal-<originalTransactionId>" (see card.service.ts's
// // //     // reverseTransaction()) - that's the only link back to the
// // //     // original, since the reversal row itself never copies the
// // //     // original's deviceId or paymentMode onto itself.
// // //     const txnById = new Map(txs.map((t) => [t.id, t]));
// // //     const reversalRows = txs.filter((t) => t.type === "reversal");
// // //     const missingOriginalIds = [
// // //       ...new Set(
// // //         reversalRows
// // //           .map((t) => t.referenceId?.replace(/^reversal-/, ""))
// // //           .filter((id): id is string => !!id && !txnById.has(id)),
// // //       ),
// // //     ];
// // //     // Covers a reversal processed today for a transaction that was
// // //     // originally created on an earlier day (outside this range) -
// // //     // without this, those originals would be invisible to the lookup
// // //     // below and we'd silently fall back to the old "can't tell what
// // //     // this was" behavior for them specifically.
// // //     if (missingOriginalIds.length > 0) {
// // //       const fetchedOriginals = await WalletTransaction.findAll({
// // //         where: { id: missingOriginalIds, tenantId },
// // //       });
// // //       for (const o of fetchedOriginals) txnById.set(o.id, o);
// // //     }

// // //     for (const t of txs) {
// // //       const amount = Number(t.finalAmount);
// // //       const mode = t.paymentMode || "OTHER";

// // //       if (CARD_COLLECTION_TYPES.includes(t.type)) {
// // //         addToModeTable(cardCollectionByMode, mode, amount);
// // //         grossCardCollectionTotal += amount; // NEW - never reversal-subtracted
// // //         const source = t.cashierId === null ? "online" : "store";
// // //         bySource[source].amount += amount;
// // //         bySource[source].count += 1;

// // //         if (source === "online") {
// // //           addToModeTable(saleModes, "app", amount);
// // //         } else if (mode === "CASH" || mode === "UPI" || mode === "CARD") {
// // //           addToModeTable(saleModes, mode.toLowerCase(), amount);
// // //         } else {
// // //           addToModeTable(saleModes, "other", amount);
// // //         }
// // //       }
// // //       if (DIRECT_SALE_TYPES.includes(t.type)) {
// // //         addToModeTable(directSaleByMode, mode, amount);
// // //         grossDirectSaleTotal += amount; // NEW
// // //       }

// // //       if (t.type === "reversal") {
// // //         reversalTotal += amount;
// // //         reversalCount += 1;

// // //         const originalId = t.referenceId?.replace(/^reversal-/, "");
// // //         const original = originalId ? txnById.get(originalId) : undefined;

// // //         if (original?.type === "deduct") {
// // //           // Genuinely a GAME reversal, not a money one. Kept
// // //           // completely separate from moneySaleReversedTotal below -
// // //           // the game's play-count/amount itself gets subtracted back
// // //           // out of gameReport further down, where the device is
// // //           // actually known.
// // //           gameReversalTotal += amount;
// // //           gameReversalCount += 1;
// // //         } else {
// // //           const delta = Number(t.amountMain) + Number(t.amountBonus);
// // //           if (delta < 0) {
// // //             moneySaleReversedTotal += amount;
// // //             moneySaleReversedCount += 1;
// // //           }

// // //           // Genuinely nets the reversed amount back out of the
// // //           // ORIGINAL mode's bucket, instead of leaving the original
// // //           // recharge/reissue permanently counted in Card Collection /
// // //           // Direct Sale "by mode" even after it was undone. This is
// // //           // what makes Cash/Card/UPI totals (and the "Total" below
// // //           // them) genuinely NET rather than gross. grossCardCollection
// // //           // Total/grossDirectSaleTotal above are deliberately NOT
// // //           // touched here - that's what keeps them genuinely gross.
// // //           if (original) {
// // //             const originalMode = original.paymentMode || "OTHER";

// // //             if (CARD_COLLECTION_TYPES.includes(original.type)) {
// // //               if (cardCollectionByMode[originalMode]) {
// // //                 cardCollectionByMode[originalMode].amount -= amount;
// // //                 cardCollectionByMode[originalMode].count -= 1;
// // //               }
// // //               const originalSource =
// // //                 original.cashierId === null ? "online" : "store";
// // //               bySource[originalSource].amount -= amount;
// // //               bySource[originalSource].count -= 1;

// // //               if (originalSource === "online") {
// // //                 if (saleModes.app) {
// // //                   saleModes.app.amount -= amount;
// // //                   saleModes.app.count -= 1;
// // //                 }
// // //               } else if (
// // //                 originalMode === "CASH" ||
// // //                 originalMode === "UPI" ||
// // //                 originalMode === "CARD"
// // //               ) {
// // //                 const key = originalMode.toLowerCase();
// // //                 if (saleModes[key]) {
// // //                   saleModes[key].amount -= amount;
// // //                   saleModes[key].count -= 1;
// // //                 }
// // //               } else if (saleModes.other) {
// // //                 saleModes.other.amount -= amount;
// // //                 saleModes.other.count -= 1;
// // //               }
// // //             }

// // //             if (DIRECT_SALE_TYPES.includes(original.type)) {
// // //               if (directSaleByMode[originalMode]) {
// // //                 directSaleByMode[originalMode].amount -= amount;
// // //                 directSaleByMode[originalMode].count -= 1;
// // //               }
// // //             }
// // //           }
// // //         }
// // //       }

// // //       if (t.type === "refund") refundTotal += amount;
// // //       if (t.type === "reissue_fee") reissueFeeTotal += amount;
// // //       if (Number(t.discountPct) > 0) {
// // //         discountTotal += amount * (Number(t.discountPct) / 100);
// // //         discountCount += 1;
// // //       }
// // //       if (t.packageId && t.type === "recharge") {
// // //         packageSalesTotal += amount;
// // //         packageSalesCount += 1;
// // //       }
// // //       if (mode === "MIXED") {
// // //         splitTenderTotal += amount;
// // //         splitTenderCount += 1;
// // //       }
// // //     }

// // //     // Pulls in the Direct Sale table eod.service never queried
// // //     // before. Both a plain inventory product sale AND a
// // //     // redemption-triggered sale flow through the exact same
// // //     // DirectSale/DirectSaleItem tables (see directSale.service.ts's
// // //     // createDirectSale) - one fetch here genuinely covers both at
// // //     // once. No reversal flow exists for this table, so it
// // //     // contributes equally to both gross and net - genuinely correct,
// // //     // since a product sale that was never reversed has nothing to
// // //     // net out.
// // //     const directSaleWhere: WhereOptions = locationScope
// // //       ? { locationId: { [Op.in]: locationScope } }
// // //       : {};
// // //     const productDirectSales = await DirectSale.findAll({
// // //       where: {
// // //         tenantId,
// // //         createdAt: { [Op.between]: [start, end] },
// // //         ...directSaleWhere,
// // //       },
// // //       include: [{ model: DirectSaleItem }],
// // //     });
// // //     let productDirectSaleTotal = 0;
// // //     for (const sale of productDirectSales) {
// // //       const mode = sale.paymentMode || "OTHER";
// // //       addToModeTable(directSaleByMode, mode, Number(sale.totalAmount));
// // //       productDirectSaleTotal += Number(sale.totalAmount);
// // //     }
// // //     grossDirectSaleTotal += productDirectSaleTotal; // NEW - counts toward gross too
// // //     const productDirectSaleItemCount = productDirectSales.reduce(
// // //       (sum, sale) => sum + ((sale as any).DirectSaleItems?.length ?? 0),
// // //       0,
// // //     );

// // //     const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
// // //       (s, v) => s + v.amount,
// // //       0,
// // //     );
// // //     const directSaleTotal = Object.values(directSaleByMode).reduce(
// // //       (s, v) => s + v.amount,
// // //       0,
// // //     );
// // //     // FIXED - genuinely restored as TWO distinct numbers, matching
// // //     // what EODFinancialSummary.jsx's UI already shows side-by-side
// // //     // (Gross Collection vs Net Collection). Gross is the forward-only
// // //     // sum (never touched by reversal subtraction) - "how much money
// // //     // genuinely moved through the till today, period." Net is the
// // //     // sum of the by-mode tables above, which already have every
// // //     // reversal subtracted directly out of them at the source - "what
// // //     // we're genuinely left holding after corrections." This also
// // //     // means cardCollectionTotal/directSaleTotal (bound to the
// // //     // "Card Collection (by mode)" and "Direct Sale (by mode)" cards'
// // //     // own Total rows) are genuinely NET too - exactly what was asked
// // //     // for.
// // //     const grossTotalCollection =
// // //       grossCardCollectionTotal + grossDirectSaleTotal;
// // //     const totalCollection = grossTotalCollection;
// // //     const netTotalCollection = cardCollectionTotal + directSaleTotal;

// // //     const quickPaymentMap = new Map<
// // //       number,
// // //       { amount: number; count: number; total: number }
// // //     >();
// // //     for (const t of txs) {
// // //       if (t.type !== "recharge") continue;
// // //       const amt = Math.round(Number(t.amountMain));
// // //       if (amt <= 0) continue;
// // //       const existing = quickPaymentMap.get(amt) ?? {
// // //         amount: amt,
// // //         count: 0,
// // //         total: 0,
// // //       };
// // //       existing.count += 1;
// // //       existing.total += amt;
// // //       quickPaymentMap.set(amt, existing);
// // //     }
// // //     const quickPayment = [...quickPaymentMap.values()].sort(
// // //       (a, b) => b.amount - a.amount,
// // //     );

// // //     const packageIds = [
// // //       ...new Set(
// // //         txs.filter((t) => t.packageId).map((t) => t.packageId as string),
// // //       ),
// // //     ];
// // //     const packages = packageIds.length
// // //       ? await Package.findAll({
// // //           where: { id: packageIds, tenantId },
// // //           attributes: ["id", "name"],
// // //         })
// // //       : [];
// // //     const packageNameById = new Map(packages.map((p) => [p.id, p.name]));

// // //     const packageMap = new Map<
// // //       string,
// // //       { packageId: string; packageName: string; count: number; total: number }
// // //     >();
// // //     for (const t of txs) {
// // //       if (t.type !== "recharge" || !t.packageId) continue;
// // //       const existing = packageMap.get(t.packageId) ?? {
// // //         packageId: t.packageId,
// // //         packageName: packageNameById.get(t.packageId) ?? "Unknown package",
// // //         count: 0,
// // //         total: 0,
// // //       };
// // //       existing.count += 1;
// // //       existing.total += Number(t.finalAmount);
// // //       packageMap.set(t.packageId, existing);
// // //     }
// // //     const packageBreakdown = [...packageMap.values()].sort(
// // //       (a, b) => b.total - a.total,
// // //     );

// // //     const financial = {
// // //       cardCollection: {
// // //         byMode: cardCollectionByMode,
// // //         total: cardCollectionTotal,
// // //       },
// // //       // directSale.total now genuinely includes product/redemption
// // //       // sales, not just reissue fees. reissueFeeTotal below stays as
// // //       // its own clearly-labeled number so "how much was reissue fees
// // //       // vs. how much was actual merchandise" is genuinely answerable
// // //       // without digging through byMode.
// // //       directSale: {
// // //         byMode: directSaleByMode,
// // //         total: directSaleTotal,
// // //         productSales: {
// // //           total: productDirectSaleTotal,
// // //           saleCount: productDirectSales.length,
// // //           itemCount: productDirectSaleItemCount,
// // //         },
// // //       },
// // //       bySource,
// // //       saleModes, // {cash, upi, card, app, other?} each {amount, count}, mutually exclusive
// // //       quickPayment,
// // //       packageBreakdown,
// // //       // "Total" (Gross Collection banner) stays genuinely gross -
// // //       // never reversal-subtracted. netTotalCollection (Net Collection
// // //       // banner) is genuinely net.
// // //       totalCollection,
// // //       netTotalCollection,
// // //       reversalTotal,
// // //       reversalCount,
// // //       moneySaleReversedTotal,
// // //       moneySaleReversedCount,
// // //       // The game-specific reversal split asked for, completely
// // //       // separate from money reversals above.
// // //       gameReversalTotal,
// // //       gameReversalCount,
// // //       refundTotal,
// // //       reissueFeeTotal,
// // //       discounts: {
// // //         total: Number(discountTotal.toFixed(2)),
// // //         count: discountCount,
// // //       },
// // //       packageSales: { total: packageSalesTotal, count: packageSalesCount },
// // //       splitTender: { total: splitTenderTotal, count: splitTenderCount },
// // //     };

// // //     // ---------- B. Card issuance ----------
// // //     // Genuinely UNTOUCHED - exactly as before.
// // //     const cardWhere: WhereOptions = locationScope
// // //       ? { issuedLocationId: { [Op.in]: locationScope } }
// // //       : {};
// // //     const [newCardsIssued, resetLogs] = await Promise.all([
// // //       Card.count({
// // //         where: {
// // //           tenantId,
// // //           createdAt: { [Op.between]: [start, end] },
// // //           ...cardWhere,
// // //         },
// // //       }),
// // //       CardResetLog.count({
// // //         where: { tenantId, createdAt: { [Op.between]: [start, end] } },
// // //       }),
// // //     ]);

// // //     const newCustomerIds = new Set(
// // //       (
// // //         await Customer.findAll({
// // //           where: {
// // //             tenantId,
// // //             createdAt: { [Op.between]: [start, end] },
// // //             ...(locationScope
// // //               ? { locationId: { [Op.in]: locationScope } }
// // //               : {}),
// // //           },
// // //           attributes: ["id"],
// // //         })
// // //       ).map((c) => c.id),
// // //     );

// // //     let newCustomerRevenue = 0;
// // //     let returningCustomerRevenue = 0;
// // //     let vipRevenue = 0;
// // //     const vipCustomerIds = new Set(
// // //       (
// // //         await Customer.findAll({
// // //           where: { tenantId, isVip: true },
// // //           attributes: ["id"],
// // //         })
// // //       ).map((c) => c.id),
// // //     );

// // //     const cardIds = [...new Set(txs.map((t) => t.cardId).filter(Boolean))];
// // //     const cardsForTxs = cardIds.length
// // //       ? await Card.findAll({
// // //           where: { id: cardIds, tenantId },
// // //           attributes: ["id", "customerId"],
// // //         })
// // //       : [];
// // //     const customerIdByCard = new Map(
// // //       cardsForTxs.map((c) => [c.id, c.customerId]),
// // //     );

// // //     for (const t of txs) {
// // //       if (!CARD_COLLECTION_TYPES.includes(t.type)) continue;
// // //       const amount = Number(t.finalAmount);
// // //       const custId = customerIdByCard.get(t.cardId);
// // //       if (custId && newCustomerIds.has(custId)) newCustomerRevenue += amount;
// // //       else returningCustomerRevenue += amount;
// // //       if (custId && vipCustomerIds.has(custId)) vipRevenue += amount;
// // //     }

// // //     let cardStock: {
// // //       itemName: string;
// // //       remaining: number;
// // //       lowStock: boolean;
// // //       outOfStock: boolean;
// // //     } | null = null;
// // //     if (locationScope && locationScope.length === 1) {
// // //       const stockItem = await InventoryItem.findOne({
// // //         where: {
// // //           tenantId,
// // //           locationId: locationScope[0],
// // //           isCardStock: true,
// // //         },
// // //       });
// // //       if (stockItem) {
// // //         cardStock = {
// // //           itemName: stockItem.name,
// // //           remaining: stockItem.stockQty,
// // //           lowStock: stockItem.stockQty <= stockItem.reorderLevel,
// // //           outOfStock: stockItem.stockQty <= 0,
// // //         };
// // //       }
// // //     }

// // //     const cardIssuance = {
// // //       newCardsIssued,
// // //       cardsReset: resetLogs,
// // //       newCustomerCount: newCustomerIds.size,
// // //       newCustomerRevenue,
// // //       returningCustomerRevenue,
// // //       vipRevenue,
// // //       cardStock,
// // //     };

// // //     // ---------- Party bookings ----------
// // //     // Genuinely UNTOUCHED - exactly as before.
// // //     const partyLocWhere = locationScope
// // //       ? { locationId: { [Op.in]: locationScope } }
// // //       : {};
// // //     const partyAssignments = await PartyCardAssignment.findAll({
// // //       where: {
// // //         tenantId,
// // //         createdAt: { [Op.between]: [start, end] },
// // //         isVoided: false,
// // //         ...partyLocWhere,
// // //       },
// // //     });
// // //     const partyBookingMap = new Map<string, { label: string; count: number }>();
// // //     for (const a of partyAssignments) {
// // //       const key = a.partyLabel || "(no label)";
// // //       const existing = partyBookingMap.get(key) ?? { label: key, count: 0 };
// // //       existing.count += 1;
// // //       partyBookingMap.set(key, existing);
// // //     }
// // //     const partyBookings = [...partyBookingMap.values()].sort(
// // //       (a, b) => b.count - a.count,
// // //     );

// // //     // ---------- C. Game report (deduct = a play) ----------
// // //     const gameMap = new Map<
// // //       string,
// // //       {
// // //         deviceId: string | null;
// // //         deviceName: string;
// // //         playCount: number;
// // //         amount: number;
// // //       }
// // //     >();
// // //     for (const t of txs) {
// // //       if (t.type !== "deduct") continue;
// // //       const key = t.deviceId ?? "unknown";
// // //       const existing = gameMap.get(key) ?? {
// // //         deviceId: t.deviceId,
// // //         deviceName: (t as any).Device?.name ?? "Unknown device",
// // //         playCount: 0,
// // //         amount: 0,
// // //       };
// // //       existing.playCount += 1;
// // //       existing.amount += Number(t.finalAmount);
// // //       gameMap.set(key, existing);
// // //     }

// // //     // Subtracts a reversed play back out of its device's entry,
// // //     // using the same original-transaction lookup built above.
// // //     // Without this, a voided Soft Play session (or any machine
// // //     // reversal) stayed permanently counted in both play-count and
// // //     // revenue for that device, even though the customer was refunded.
// // //     for (const r of reversalRows) {
// // //       const originalId = r.referenceId?.replace(/^reversal-/, "");
// // //       const original = originalId ? txnById.get(originalId) : undefined;
// // //       if (original?.type !== "deduct") continue;

// // //       const key = original.deviceId ?? "unknown";
// // //       const existing = gameMap.get(key);
// // //       if (!existing) continue;

// // //       existing.playCount = Math.max(0, existing.playCount - 1);
// // //       existing.amount = Math.max(0, existing.amount - Number(r.finalAmount));
// // //     }

// // //     const gameReport = [...gameMap.values()]
// // //       .map((g) => ({
// // //         ...g,
// // //         avgPerPlay:
// // //           g.playCount > 0 ? Number((g.amount / g.playCount).toFixed(2)) : 0,
// // //       }))
// // //       .sort((a, b) => b.amount - a.amount);
// // //     const topGames = gameReport.slice(0, 5);
// // //     const zeroRevenueMachines = gameReport.filter(
// // //       (g) => g.playCount > 0 && g.amount === 0,
// // //     );

// // //     // ---------- D. Game Card usage ----------
// // //     // Genuinely UNTOUCHED - exactly as before (Master/Technician/
// // //     // Soft Play exit/Party card counts).
// // //     const gameCardByType: Record<string, number> = {
// // //       master: 0,
// // //       technician: 0,
// // //       soft_play_exit: 0,
// // //       party: 0,
// // //     };
// // //     for (const t of txs) {
// // //       if (t.cardType && t.cardType !== "customer" && t.type === "deduct") {
// // //         gameCardByType[t.cardType] = (gameCardByType[t.cardType] || 0) + 1;
// // //       }
// // //     }

// // //     // ---------- E. Staff / cashier breakdown ----------
// // //     // Genuinely UNTOUCHED - exactly as before.
// // //     const cashierMap = new Map<
// // //       string,
// // //       {
// // //         cashierId: string | null;
// // //         cashierName: string;
// // //         total: number;
// // //         count: number;
// // //       }
// // //     >();
// // //     for (const t of txs) {
// // //       if (!COLLECTION_TYPES.includes(t.type)) continue;
// // //       const key = t.cashierId ?? "system";
// // //       const existing = cashierMap.get(key) ?? {
// // //         cashierId: t.cashierId,
// // //         cashierName: (t as any).cashier?.name ?? "Online / System",
// // //         total: 0,
// // //         count: 0,
// // //       };
// // //       existing.total += Number(t.finalAmount);
// // //       existing.count += 1;
// // //       cashierMap.set(key, existing);
// // //     }
// // //     const staffBreakdown = [...cashierMap.values()].sort(
// // //       (a, b) => b.total - a.total,
// // //     );

// // //     // ---------- F. Tickets / inventory ----------
// // //     // Genuinely UNTOUCHED - exactly as before.
// // //     let ticketsWonCount = 0;
// // //     let ticketsWonTotal = 0;
// // //     let ticketsRedeemedCount = 0;
// // //     let ticketsRedeemedTotal = 0;
// // //     for (const t of txs) {
// // //       if (t.type === "ticket_credit") {
// // //         ticketsWonCount += 1;
// // //         ticketsWonTotal += t.amountTickets || 0;
// // //       }
// // //       if (t.type === "ticket_redeem") {
// // //         ticketsRedeemedCount += 1;
// // //         ticketsRedeemedTotal += Math.abs(t.amountTickets || 0);
// // //       }
// // //     }

// // //     const inventoryMovements = await InventoryMovement.findAll({
// // //       where: {
// // //         tenantId,
// // //         createdAt: { [Op.between]: [start, end] },
// // //         reason: { [Op.ne]: "card_issued" },
// // //       },
// // //       include: [{ model: InventoryItem, attributes: ["id", "name"] }],
// // //     });

// // //     const inventory = {
// // //       ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
// // //       ticketsRedeemed: {
// // //         count: ticketsRedeemedCount,
// // //         total: ticketsRedeemedTotal,
// // //       },
// // //       movements: inventoryMovements.map((m: any) => ({
// // //         itemName: m.InventoryItem?.name ?? "Unknown item",
// // //         changeQty: m.changeQty,
// // //         reason: m.reason,
// // //       })),
// // //     };

// // //     return {
// // //       range: { start, end },
// // //       financial,
// // //       cardIssuance,
// // //       partyBookings,
// // //       gameReport,
// // //       topGames,
// // //       zeroRevenueMachines,
// // //       gameCardByType,
// // //       staffBreakdown,
// // //       inventory,
// // //     };
// // //   }
// // // }

// // // export default new EodService();

// // import { Op, WhereOptions } from "sequelize";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import Card from "../db/models/card";
// // import Customer from "../db/models/customer";
// // import Device from "../db/models/device";
// // import Location from "../db/models/location";
// // import User from "../db/models/user";
// // import Package from "../db/models/package";
// // import CardResetLog from "../db/models/cardResetingLog";
// // import InventoryMovement from "../db/models/inventoryMovement";
// // import InventoryItem from "../db/models/inventoryItem";
// // import PartyCardAssignment from "../db/models/partyCardAssignment";
// // import DirectSale from "../db/models/directSale";
// // import DirectSaleItem from "../db/models/directSaleItem";
// // import { BadRequestError } from "../utils/errors/app.error";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const COLLECTION_TYPES = ["recharge", "reissue_fee"];
// // const CARD_COLLECTION_TYPES = ["recharge"];
// // const DIRECT_SALE_TYPES = ["reissue_fee"];

// // // NEW - every mode bucket now carries gross/reversed/net separately,
// // // instead of a single collapsed "amount" - this is genuinely what
// // // lets the UI show "₹13,000 − ₹1,000 reversed = ₹12,000" for Cash,
// // // instead of silently presenting a netted number with no visible
// // // subtraction at all.
// // interface ModeBucket {
// //   grossAmount: number;
// //   grossCount: number;
// //   reversedAmount: number;
// //   reversedCount: number;
// //   netAmount: number;
// // }

// // function emptyBucket(): ModeBucket {
// //   return {
// //     grossAmount: 0,
// //     grossCount: 0,
// //     reversedAmount: 0,
// //     reversedCount: 0,
// //     netAmount: 0,
// //   };
// // }

// // class EodService {
// //   private resolveLocationScope(creator: CreatorContext, locationId?: string) {
// //     if (creator.role === "tenant_super_admin") {
// //       return locationId ? [locationId] : null;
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
// //     const cardCollectionByMode: Record<string, ModeBucket> = {};
// //     const directSaleByMode: Record<string, ModeBucket> = {};
// //     const bySource = {
// //       online: { amount: 0, count: 0 },
// //       store: { amount: 0, count: 0 },
// //     };
// //     const saleModes: Record<string, { amount: number; count: number }> = {};
// //     let reversalTotal = 0;
// //     let reversalCount = 0;
// //     let moneySaleReversedTotal = 0;
// //     let moneySaleReversedCount = 0;
// //     let gameReversalTotal = 0;
// //     let gameReversalCount = 0;
// //     let refundTotal = 0;
// //     let discountTotal = 0;
// //     let discountCount = 0;
// //     let packageSalesTotal = 0;
// //     let packageSalesCount = 0;
// //     let splitTenderTotal = 0;
// //     let splitTenderCount = 0;

// //     const getBucket = (
// //       table: Record<string, ModeBucket>,
// //       mode: string,
// //     ): ModeBucket => {
// //       if (!table[mode]) table[mode] = emptyBucket();
// //       return table[mode];
// //     };
// //     const addToModeTable = (
// //       table: Record<string, { amount: number; count: number }>,
// //       mode: string,
// //       amount: number,
// //     ) => {
// //       if (!table[mode]) table[mode] = { amount: 0, count: 0 };
// //       table[mode].amount += amount;
// //       table[mode].count += 1;
// //     };

// //     // referenceId on every reversal row is genuinely
// //     // "reversal-<originalTransactionId>" (see card.service.ts's
// //     // reverseTransaction()) - that's the only link back to the
// //     // original, since the reversal row itself never copies the
// //     // original's deviceId or paymentMode onto itself.
// //     const txnById = new Map(txs.map((t) => [t.id, t]));
// //     const reversalRows = txs.filter((t) => t.type === "reversal");
// //     const missingOriginalIds = [
// //       ...new Set(
// //         reversalRows
// //           .map((t) => t.referenceId?.replace(/^reversal-/, ""))
// //           .filter((id): id is string => !!id && !txnById.has(id)),
// //       ),
// //     ];
// //     if (missingOriginalIds.length > 0) {
// //       const fetchedOriginals = await WalletTransaction.findAll({
// //         where: { id: missingOriginalIds, tenantId },
// //       });
// //       for (const o of fetchedOriginals) txnById.set(o.id, o);
// //     }

// //     // PASS 1 - every forward (gross) transaction, into grossAmount/
// //     // grossCount only. Reversals are handled entirely in PASS 2 below
// //     // so order never matters regardless of how txs happens to sort.
// //     for (const t of txs) {
// //       const amount = Number(t.finalAmount);
// //       const mode = t.paymentMode || "OTHER";

// //       if (CARD_COLLECTION_TYPES.includes(t.type)) {
// //         const bucket = getBucket(cardCollectionByMode, mode);
// //         bucket.grossAmount += amount;
// //         bucket.grossCount += 1;
// //         bucket.netAmount += amount;

// //         const source = t.cashierId === null ? "online" : "store";
// //         bySource[source].amount += amount;
// //         bySource[source].count += 1;

// //         if (source === "online") {
// //           addToModeTable(saleModes, "app", amount);
// //         } else if (mode === "CASH" || mode === "UPI" || mode === "CARD") {
// //           addToModeTable(saleModes, mode.toLowerCase(), amount);
// //         } else {
// //           addToModeTable(saleModes, "other", amount);
// //         }
// //       }
// //       if (DIRECT_SALE_TYPES.includes(t.type)) {
// //         const bucket = getBucket(directSaleByMode, mode);
// //         bucket.grossAmount += amount;
// //         bucket.grossCount += 1;
// //         bucket.netAmount += amount;
// //       }

// //       if (t.type === "refund") refundTotal += amount;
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

// //     // NEW - genuinely itemized Reissue/Lost-Card list. Every
// //     // reissue_fee transaction IS a lost-card replacement in this
// //     // system (reissueCard() always marks the old card "lost" - see
// //     // card.service.ts) - this is its own proper section now, not a
// //     // single collapsed number.
// //     const reissueEntries: {
// //       transactionId: string;
// //       receiptNumber: string | null;
// //       amount: number;
// //       paymentMode: string;
// //       createdAt: Date;
// //     }[] = [];
// //     let reissueFeeTotal = 0;

// //     // PASS 2 - reversals, now that every original gross amount is in
// //     // place. Classifies each reversal by what it ORIGINALLY reversed
// //     // (game play vs. recharge vs. reissue fee) and subtracts the
// //     // reversed amount back out of the correct mode's bucket -
// //     // genuinely visible as reversedAmount, not silently absorbed.
// //     for (const t of txs) {
// //       const amount = Number(t.finalAmount);

// //       if (t.type === "reissue_fee") {
// //         reissueFeeTotal += amount;
// //         reissueEntries.push({
// //           transactionId: t.id,
// //           receiptNumber: t.receiptNumber,
// //           amount,
// //           paymentMode: t.paymentMode || "OTHER",
// //           createdAt: t.createdAt,
// //         });
// //       }

// //       if (t.type !== "reversal") continue;
// //       reversalTotal += amount;
// //       reversalCount += 1;

// //       const originalId = t.referenceId?.replace(/^reversal-/, "");
// //       const original = originalId ? txnById.get(originalId) : undefined;

// //       if (original?.type === "deduct") {
// //         // Genuinely a GAME reversal, not a money one - subtracted
// //         // from gameReport further down instead, where the device is
// //         // actually known.
// //         gameReversalTotal += amount;
// //         gameReversalCount += 1;
// //         continue;
// //       }

// //       const delta = Number(t.amountMain) + Number(t.amountBonus);
// //       if (delta < 0) {
// //         moneySaleReversedTotal += amount;
// //         moneySaleReversedCount += 1;
// //       }

// //       if (!original) continue;
// //       const originalMode = original.paymentMode || "OTHER";

// //       if (CARD_COLLECTION_TYPES.includes(original.type)) {
// //         const bucket = getBucket(cardCollectionByMode, originalMode);
// //         bucket.reversedAmount += amount;
// //         bucket.reversedCount += 1;
// //         bucket.netAmount -= amount;

// //         const originalSource = original.cashierId === null ? "online" : "store";
// //         bySource[originalSource].amount -= amount;
// //         bySource[originalSource].count -= 1;

// //         if (originalSource === "online") {
// //           if (saleModes.app) {
// //             saleModes.app.amount -= amount;
// //             saleModes.app.count -= 1;
// //           }
// //         } else if (
// //           originalMode === "CASH" ||
// //           originalMode === "UPI" ||
// //           originalMode === "CARD"
// //         ) {
// //           const key = originalMode.toLowerCase();
// //           if (saleModes[key]) {
// //             saleModes[key].amount -= amount;
// //             saleModes[key].count -= 1;
// //           }
// //         } else if (saleModes.other) {
// //           saleModes.other.amount -= amount;
// //           saleModes.other.count -= 1;
// //         }
// //       }

// //       if (DIRECT_SALE_TYPES.includes(original.type)) {
// //         const bucket = getBucket(directSaleByMode, originalMode);
// //         bucket.reversedAmount += amount;
// //         bucket.reversedCount += 1;
// //         bucket.netAmount -= amount;
// //       }
// //     }

// //     // NEW - genuinely pulls in the Direct Sale table eod.service
// //     // never queried before. Items with a prizeId came from a
// //     // REDEMPTION (the customer was handing in tickets/points for a
// //     // prize and chose to top-pay the difference, or similar);  items
// //     // with only inventoryItemId are a PLAIN product sale with no
// //     // redemption involved - the two are kept in genuinely separate
// //     // itemized tables below, each with real product names.
// //     const directSaleWhere: WhereOptions = locationScope
// //       ? { locationId: { [Op.in]: locationScope } }
// //       : {};
// //     const productDirectSales = await DirectSale.findAll({
// //       where: {
// //         tenantId,
// //         createdAt: { [Op.between]: [start, end] },
// //         ...directSaleWhere,
// //       },
// //       include: [{ model: DirectSaleItem }],
// //     });

// //     const inventoryItemMap = new Map<
// //       string,
// //       { itemName: string; qty: number; amount: number; saleCount: number }
// //     >();
// //     const redemptionItemMap = new Map<
// //       string,
// //       { itemName: string; qty: number; amount: number; saleCount: number }
// //     >();
// //     let inventorySalesTotal = 0;
// //     let redemptionSalesTotal = 0;
// //     let inventorySaleCount = 0;
// //     let redemptionSaleCount = 0;

// //     for (const sale of productDirectSales) {
// //       const mode = sale.paymentMode || "OTHER";
// //       const saleAmount = Number(sale.totalAmount);
// //       const bucket = getBucket(directSaleByMode, mode);
// //       bucket.grossAmount += saleAmount;
// //       bucket.grossCount += 1;
// //       bucket.netAmount += saleAmount;

// //       const items = (sale as any).DirectSaleItems ?? [];
// //       // A sale is "redemption" if ANY line in it came from a prize
// //       // (prizeId set); otherwise it's a plain inventory sale. Mixed
// //       // carts are rare but genuinely possible - counted as
// //       // redemption since a prize was involved.
// //       const isRedemption = items.some((i: any) => i.prizeId);
// //       if (isRedemption) {
// //         redemptionSalesTotal += saleAmount;
// //         redemptionSaleCount += 1;
// //       } else {
// //         inventorySalesTotal += saleAmount;
// //         inventorySaleCount += 1;
// //       }

// //       for (const item of items) {
// //         const targetMap = item.prizeId ? redemptionItemMap : inventoryItemMap;
// //         const key = item.itemName;
// //         const existing = targetMap.get(key) ?? {
// //           itemName: item.itemName,
// //           qty: 0,
// //           amount: 0,
// //           saleCount: 0,
// //         };
// //         existing.qty += item.qty;
// //         existing.amount += Number(item.lineTotal);
// //         existing.saleCount += 1;
// //         targetMap.set(key, existing);
// //       }
// //     }

// //     const inventorySaleItems = [...inventoryItemMap.values()].sort(
// //       (a, b) => b.amount - a.amount,
// //     );
// //     const redemptionSaleItems = [...redemptionItemMap.values()].sort(
// //       (a, b) => b.amount - a.amount,
// //     );

// //     // ---------- Totals ----------
// //     const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
// //       (s, v) => s + v.netAmount,
// //       0,
// //     );
// //     const cardCollectionGrossTotal = Object.values(cardCollectionByMode).reduce(
// //       (s, v) => s + v.grossAmount,
// //       0,
// //     );
// //     const directSaleTotal = Object.values(directSaleByMode).reduce(
// //       (s, v) => s + v.netAmount,
// //       0,
// //     );
// //     const directSaleGrossTotal = Object.values(directSaleByMode).reduce(
// //       (s, v) => s + v.grossAmount,
// //       0,
// //     );
// //     const grossTotalCollection =
// //       cardCollectionGrossTotal + directSaleGrossTotal;
// //     const totalCollection = grossTotalCollection;
// //     const netTotalCollection = cardCollectionTotal + directSaleTotal;

// //     const quickPaymentMap = new Map<
// //       number,
// //       { amount: number; count: number; total: number }
// //     >();
// //     for (const t of txs) {
// //       if (t.type !== "recharge") continue;
// //       const amt = Math.round(Number(t.amountMain));
// //       if (amt <= 0) continue;
// //       const existing = quickPaymentMap.get(amt) ?? {
// //         amount: amt,
// //         count: 0,
// //         total: 0,
// //       };
// //       existing.count += 1;
// //       existing.total += amt;
// //       quickPaymentMap.set(amt, existing);
// //     }
// //     const quickPayment = [...quickPaymentMap.values()].sort(
// //       (a, b) => b.amount - a.amount,
// //     );

// //     const packageIds = [
// //       ...new Set(
// //         txs.filter((t) => t.packageId).map((t) => t.packageId as string),
// //       ),
// //     ];
// //     const packages = packageIds.length
// //       ? await Package.findAll({
// //           where: { id: packageIds, tenantId },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const packageNameById = new Map(packages.map((p) => [p.id, p.name]));

// //     const packageMap = new Map<
// //       string,
// //       { packageId: string; packageName: string; count: number; total: number }
// //     >();
// //     for (const t of txs) {
// //       if (t.type !== "recharge" || !t.packageId) continue;
// //       const existing = packageMap.get(t.packageId) ?? {
// //         packageId: t.packageId,
// //         packageName: packageNameById.get(t.packageId) ?? "Unknown package",
// //         count: 0,
// //         total: 0,
// //       };
// //       existing.count += 1;
// //       existing.total += Number(t.finalAmount);
// //       packageMap.set(t.packageId, existing);
// //     }
// //     const packageBreakdown = [...packageMap.values()].sort(
// //       (a, b) => b.total - a.total,
// //     );

// //     const financial = {
// //       cardCollection: {
// //         byMode: cardCollectionByMode, // each mode: {grossAmount, grossCount, reversedAmount, reversedCount, netAmount}
// //         total: cardCollectionTotal, // NET
// //         grossTotal: cardCollectionGrossTotal,
// //       },
// //       directSale: {
// //         byMode: directSaleByMode,
// //         total: directSaleTotal, // NET
// //         grossTotal: directSaleGrossTotal,
// //         // NEW - three genuinely distinct, properly-labeled sections.
// //         reissue: {
// //           total: reissueFeeTotal,
// //           count: reissueEntries.length,
// //           entries: reissueEntries,
// //         },
// //         inventorySales: {
// //           total: inventorySalesTotal,
// //           saleCount: inventorySaleCount,
// //           items: inventorySaleItems,
// //         },
// //         redemptionSales: {
// //           total: redemptionSalesTotal,
// //           saleCount: redemptionSaleCount,
// //           items: redemptionSaleItems,
// //         },
// //       },
// //       bySource,
// //       saleModes,
// //       quickPayment,
// //       packageBreakdown,
// //       totalCollection,
// //       netTotalCollection,
// //       reversalTotal,
// //       reversalCount,
// //       moneySaleReversedTotal,
// //       moneySaleReversedCount,
// //       gameReversalTotal,
// //       gameReversalCount,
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
// //     // Genuinely UNTOUCHED - exactly as before.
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

// //     let cardStock: {
// //       itemName: string;
// //       remaining: number;
// //       lowStock: boolean;
// //       outOfStock: boolean;
// //     } | null = null;
// //     if (locationScope && locationScope.length === 1) {
// //       const stockItem = await InventoryItem.findOne({
// //         where: {
// //           tenantId,
// //           locationId: locationScope[0],
// //           isCardStock: true,
// //         },
// //       });
// //       if (stockItem) {
// //         cardStock = {
// //           itemName: stockItem.name,
// //           remaining: stockItem.stockQty,
// //           lowStock: stockItem.stockQty <= stockItem.reorderLevel,
// //           outOfStock: stockItem.stockQty <= 0,
// //         };
// //       }
// //     }

// //     const cardIssuance = {
// //       newCardsIssued,
// //       cardsReset: resetLogs,
// //       newCustomerCount: newCustomerIds.size,
// //       newCustomerRevenue,
// //       returningCustomerRevenue,
// //       vipRevenue,
// //       cardStock,
// //     };

// //     // ---------- Party bookings ----------
// //     // Genuinely UNTOUCHED - exactly as before.
// //     const partyLocWhere = locationScope
// //       ? { locationId: { [Op.in]: locationScope } }
// //       : {};
// //     const partyAssignments = await PartyCardAssignment.findAll({
// //       where: {
// //         tenantId,
// //         createdAt: { [Op.between]: [start, end] },
// //         isVoided: false,
// //         ...partyLocWhere,
// //       },
// //     });
// //     const partyBookingMap = new Map<string, { label: string; count: number }>();
// //     for (const a of partyAssignments) {
// //       const key = a.partyLabel || "(no label)";
// //       const existing = partyBookingMap.get(key) ?? { label: key, count: 0 };
// //       existing.count += 1;
// //       partyBookingMap.set(key, existing);
// //     }
// //     const partyBookings = [...partyBookingMap.values()].sort(
// //       (a, b) => b.count - a.count,
// //     );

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
// //     for (const r of reversalRows) {
// //       const originalId = r.referenceId?.replace(/^reversal-/, "");
// //       const original = originalId ? txnById.get(originalId) : undefined;
// //       if (original?.type !== "deduct") continue;

// //       const key = original.deviceId ?? "unknown";
// //       const existing = gameMap.get(key);
// //       if (!existing) continue;

// //       existing.playCount = Math.max(0, existing.playCount - 1);
// //       existing.amount = Math.max(0, existing.amount - Number(r.finalAmount));
// //     }
// //     const gameReport = [...gameMap.values()]
// //       .map((g) => ({
// //         ...g,
// //         avgPerPlay:
// //           g.playCount > 0 ? Number((g.amount / g.playCount).toFixed(2)) : 0,
// //       }))
// //       .sort((a, b) => b.amount - a.amount);
// //     const topGames = gameReport.slice(0, 5);
// //     const zeroRevenueMachines = gameReport.filter(
// //       (g) => g.playCount > 0 && g.amount === 0,
// //     );

// //     // ---------- D. Game Card usage ----------
// //     // Genuinely UNTOUCHED - exactly as before.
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
// //     // Genuinely UNTOUCHED - exactly as before.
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
// //     // Genuinely UNTOUCHED - exactly as before.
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
// //         reason: { [Op.ne]: "card_issued" },
// //       },
// //       include: [{ model: InventoryItem, attributes: ["id", "name"] }],
// //     });

// //     const inventory = {
// //       ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
// //       ticketsRedeemed: {
// //         count: ticketsRedeemedCount,
// //         total: ticketsRedeemedTotal,
// //       },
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
// //       partyBookings,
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
// import PartyCardAssignment from "../db/models/partyCardAssignment";
// import DirectSale from "../db/models/directSale";
// import DirectSaleItem from "../db/models/directSaleItem";
// import { BadRequestError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }

// const COLLECTION_TYPES = ["recharge", "reissue_fee"];
// const CARD_COLLECTION_TYPES = ["recharge"];
// const DIRECT_SALE_TYPES = ["reissue_fee"];

// interface ModeBucket {
//   grossAmount: number;
//   grossCount: number;
//   reversedAmount: number;
//   reversedCount: number;
//   netAmount: number;
// }

// function emptyBucket(): ModeBucket {
//   return {
//     grossAmount: 0,
//     grossCount: 0,
//     reversedAmount: 0,
//     reversedCount: 0,
//     netAmount: 0,
//   };
// }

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
//     const cardCollectionByMode: Record<string, ModeBucket> = {};
//     const directSaleByMode: Record<string, ModeBucket> = {};
//     const bySource = {
//       online: { amount: 0, count: 0 },
//       store: { amount: 0, count: 0 },
//     };
//     const saleModes: Record<string, { amount: number; count: number }> = {};
//     let reversalTotal = 0;
//     let reversalCount = 0;
//     let moneySaleReversedTotal = 0;
//     let moneySaleReversedCount = 0;
//     let gameReversalTotal = 0;
//     let gameReversalCount = 0;
//     let refundTotal = 0;
//     let discountTotal = 0;
//     let discountCount = 0;
//     let packageSalesTotal = 0;
//     let packageSalesCount = 0;
//     let splitTenderTotal = 0;
//     let splitTenderCount = 0;

//     const getBucket = (
//       table: Record<string, ModeBucket>,
//       mode: string,
//     ): ModeBucket => {
//       if (!table[mode]) table[mode] = emptyBucket();
//       return table[mode];
//     };
//     const addToModeTable = (
//       table: Record<string, { amount: number; count: number }>,
//       mode: string,
//       amount: number,
//     ) => {
//       if (!table[mode]) table[mode] = { amount: 0, count: 0 };
//       table[mode].amount += amount;
//       table[mode].count += 1;
//     };

//     const txnById = new Map(txs.map((t) => [t.id, t]));
//     const reversalRows = txs.filter((t) => t.type === "reversal");
//     const missingOriginalIds = [
//       ...new Set(
//         reversalRows
//           .map((t) => t.referenceId?.replace(/^reversal-/, ""))
//           .filter((id): id is string => !!id && !txnById.has(id)),
//       ),
//     ];
//     if (missingOriginalIds.length > 0) {
//       const fetchedOriginals = await WalletTransaction.findAll({
//         where: { id: missingOriginalIds, tenantId },
//       });
//       for (const o of fetchedOriginals) txnById.set(o.id, o);
//     }

//     // PASS 1 - every forward (gross) transaction.
//     for (const t of txs) {
//       const amount = Number(t.finalAmount);
//       const mode = t.paymentMode || "OTHER";

//       if (CARD_COLLECTION_TYPES.includes(t.type)) {
//         const bucket = getBucket(cardCollectionByMode, mode);
//         bucket.grossAmount += amount;
//         bucket.grossCount += 1;
//         bucket.netAmount += amount;

//         const source = t.cashierId === null ? "online" : "store";
//         bySource[source].amount += amount;
//         bySource[source].count += 1;

//         if (source === "online") {
//           addToModeTable(saleModes, "app", amount);
//         } else if (mode === "CASH" || mode === "UPI" || mode === "CARD") {
//           addToModeTable(saleModes, mode.toLowerCase(), amount);
//         } else {
//           addToModeTable(saleModes, "other", amount);
//         }
//       }
//       if (DIRECT_SALE_TYPES.includes(t.type)) {
//         const bucket = getBucket(directSaleByMode, mode);
//         bucket.grossAmount += amount;
//         bucket.grossCount += 1;
//         bucket.netAmount += amount;
//       }

//       if (t.type === "refund") refundTotal += amount;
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

//     // Item-level lines, tagged by category - genuinely still used to
//     // build THREE separate tables on the frontend (Inventory,
//     // Redemption, Reissue), filtered by category client-side. Each
//     // line carries its own payment mode.
//     const directSaleLines: {
//       itemName: string;
//       category: "inventory" | "redemption" | "reissue";
//       mode: string;
//       qty: number;
//       amount: number;
//     }[] = [];
//     let reissueFeeTotal = 0;
//     let reissueFeeCount = 0;

//     // PASS 2 - reversals + reissue fees.
//     for (const t of txs) {
//       const amount = Number(t.finalAmount);

//       if (t.type === "reissue_fee") {
//         reissueFeeTotal += amount;
//         reissueFeeCount += 1;
//         directSaleLines.push({
//           itemName: "Card Reissue (Lost Card)",
//           category: "reissue",
//           mode: t.paymentMode || "OTHER",
//           qty: 1,
//           amount,
//         });
//       }

//       if (t.type !== "reversal") continue;
//       reversalTotal += amount;
//       reversalCount += 1;

//       const originalId = t.referenceId?.replace(/^reversal-/, "");
//       const original = originalId ? txnById.get(originalId) : undefined;

//       if (original?.type === "deduct") {
//         gameReversalTotal += amount;
//         gameReversalCount += 1;
//         continue;
//       }

//       const delta = Number(t.amountMain) + Number(t.amountBonus);
//       if (delta < 0) {
//         moneySaleReversedTotal += amount;
//         moneySaleReversedCount += 1;
//       }

//       if (!original) continue;
//       const originalMode = original.paymentMode || "OTHER";

//       if (CARD_COLLECTION_TYPES.includes(original.type)) {
//         const bucket = getBucket(cardCollectionByMode, originalMode);
//         bucket.reversedAmount += amount;
//         bucket.reversedCount += 1;
//         bucket.netAmount -= amount;

//         const originalSource = original.cashierId === null ? "online" : "store";
//         bySource[originalSource].amount -= amount;
//         bySource[originalSource].count -= 1;

//         if (originalSource === "online") {
//           if (saleModes.app) {
//             saleModes.app.amount -= amount;
//             saleModes.app.count -= 1;
//           }
//         } else if (
//           originalMode === "CASH" ||
//           originalMode === "UPI" ||
//           originalMode === "CARD"
//         ) {
//           const key = originalMode.toLowerCase();
//           if (saleModes[key]) {
//             saleModes[key].amount -= amount;
//             saleModes[key].count -= 1;
//           }
//         } else if (saleModes.other) {
//           saleModes.other.amount -= amount;
//           saleModes.other.count -= 1;
//         }
//       }

//       if (DIRECT_SALE_TYPES.includes(original.type)) {
//         const bucket = getBucket(directSaleByMode, originalMode);
//         bucket.reversedAmount += amount;
//         bucket.reversedCount += 1;
//         bucket.netAmount -= amount;
//       }
//     }

//     // Pulls in the Direct Sale table (plain inventory sales AND
//     // redemption-triggered sales both live here).
//     const directSaleWhere: WhereOptions = locationScope
//       ? { locationId: { [Op.in]: locationScope } }
//       : {};
//     const productDirectSales = await DirectSale.findAll({
//       where: {
//         tenantId,
//         createdAt: { [Op.between]: [start, end] },
//         ...directSaleWhere,
//       },
//       include: [{ model: DirectSaleItem }],
//     });

//     const lineMap = new Map<
//       string,
//       {
//         itemName: string;
//         category: "inventory" | "redemption";
//         mode: string;
//         qty: number;
//         amount: number;
//       }
//     >();
//     // NEW - genuinely per-SALE (not per-item) counts, used for the
//     // "X sales" label in each separate table's total row.
//     const saleCountByCategory = { inventory: 0, redemption: 0 };

//     for (const sale of productDirectSales) {
//       const mode = sale.paymentMode || "OTHER";
//       const saleAmount = Number(sale.totalAmount);
//       const bucket = getBucket(directSaleByMode, mode);
//       bucket.grossAmount += saleAmount;
//       bucket.grossCount += 1;
//       bucket.netAmount += saleAmount;

//       const items = (sale as any).DirectSaleItems ?? [];
//       const saleIsRedemption = items.some((i: any) => i.prizeId);
//       saleCountByCategory[saleIsRedemption ? "redemption" : "inventory"] += 1;

//       for (const item of items) {
//         const category: "inventory" | "redemption" = item.prizeId
//           ? "redemption"
//           : "inventory";
//         const key = `${category}|${item.itemName}|${mode}`;
//         const existing = lineMap.get(key) ?? {
//           itemName: item.itemName,
//           category,
//           mode,
//           qty: 0,
//           amount: 0,
//         };
//         existing.qty += item.qty;
//         existing.amount += Number(item.lineTotal);
//         lineMap.set(key, existing);
//       }
//     }
//     directSaleLines.push(...lineMap.values());
//     directSaleLines.sort((a, b) => b.amount - a.amount);

//     // NEW - the three explicit category totals, used for the
//     // "Inventory + Redemption + Reissue = Direct Sale Total"
//     // transparency breakdown on the frontend.
//     const inventoryTotal = directSaleLines
//       .filter((l) => l.category === "inventory")
//       .reduce((s, l) => s + l.amount, 0);
//     const redemptionTotal = directSaleLines
//       .filter((l) => l.category === "redemption")
//       .reduce((s, l) => s + l.amount, 0);

//     // ---------- Totals ----------
//     const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
//       (s, v) => s + v.netAmount,
//       0,
//     );
//     const cardCollectionGrossTotal = Object.values(cardCollectionByMode).reduce(
//       (s, v) => s + v.grossAmount,
//       0,
//     );
//     const directSaleTotal = Object.values(directSaleByMode).reduce(
//       (s, v) => s + v.netAmount,
//       0,
//     );
//     const directSaleGrossTotal = Object.values(directSaleByMode).reduce(
//       (s, v) => s + v.grossAmount,
//       0,
//     );
//     const grossTotalCollection =
//       cardCollectionGrossTotal + directSaleGrossTotal;
//     const totalCollection = grossTotalCollection;
//     const netTotalCollection = cardCollectionTotal + directSaleTotal;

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
//         grossTotal: cardCollectionGrossTotal,
//       },
//       directSale: {
//         byMode: directSaleByMode,
//         total: directSaleTotal,
//         grossTotal: directSaleGrossTotal,
//         lineItems: directSaleLines,
//         // NEW - the three category totals, for the transparency
//         // addition row + for building 3 separate tables.
//         categoryTotals: {
//           inventory: {
//             total: inventoryTotal,
//             saleCount: saleCountByCategory.inventory,
//           },
//           redemption: {
//             total: redemptionTotal,
//             saleCount: saleCountByCategory.redemption,
//           },
//           reissue: { total: reissueFeeTotal, count: reissueFeeCount },
//         },
//       },
//       bySource,
//       saleModes,
//       quickPayment,
//       packageBreakdown,
//       totalCollection,
//       netTotalCollection,
//       reversalTotal,
//       reversalCount,
//       moneySaleReversedTotal,
//       moneySaleReversedCount,
//       gameReversalTotal,
//       gameReversalCount,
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

//     let cardStock: {
//       itemName: string;
//       remaining: number;
//       lowStock: boolean;
//       outOfStock: boolean;
//     } | null = null;
//     if (locationScope && locationScope.length === 1) {
//       const stockItem = await InventoryItem.findOne({
//         where: {
//           tenantId,
//           locationId: locationScope[0],
//           isCardStock: true,
//         },
//       });
//       if (stockItem) {
//         cardStock = {
//           itemName: stockItem.name,
//           remaining: stockItem.stockQty,
//           lowStock: stockItem.stockQty <= stockItem.reorderLevel,
//           outOfStock: stockItem.stockQty <= 0,
//         };
//       }
//     }

//     const cardIssuance = {
//       newCardsIssued,
//       cardsReset: resetLogs,
//       newCustomerCount: newCustomerIds.size,
//       newCustomerRevenue,
//       returningCustomerRevenue,
//       vipRevenue,
//       cardStock,
//     };

//     // ---------- Party bookings ----------
//     const partyLocWhere = locationScope
//       ? { locationId: { [Op.in]: locationScope } }
//       : {};
//     const partyAssignments = await PartyCardAssignment.findAll({
//       where: {
//         tenantId,
//         createdAt: { [Op.between]: [start, end] },
//         isVoided: false,
//         ...partyLocWhere,
//       },
//     });
//     const partyBookingMap = new Map<string, { label: string; count: number }>();
//     for (const a of partyAssignments) {
//       const key = a.partyLabel || "(no label)";
//       const existing = partyBookingMap.get(key) ?? { label: key, count: 0 };
//       existing.count += 1;
//       partyBookingMap.set(key, existing);
//     }
//     const partyBookings = [...partyBookingMap.values()].sort(
//       (a, b) => b.count - a.count,
//     );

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
//     for (const r of reversalRows) {
//       const originalId = r.referenceId?.replace(/^reversal-/, "");
//       const original = originalId ? txnById.get(originalId) : undefined;
//       if (original?.type !== "deduct") continue;

//       const key = original.deviceId ?? "unknown";
//       const existing = gameMap.get(key);
//       if (!existing) continue;

//       existing.playCount = Math.max(0, existing.playCount - 1);
//       existing.amount = Math.max(0, existing.amount - Number(r.finalAmount));
//     }
//     const gameReport = [...gameMap.values()]
//       .map((g) => ({
//         ...g,
//         avgPerPlay:
//           g.playCount > 0 ? Number((g.amount / g.playCount).toFixed(2)) : 0,
//       }))
//       .sort((a, b) => b.amount - a.amount);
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
//       partyBookings,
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
import PartyCardAssignment from "../db/models/partyCardAssignment";
import DirectSale from "../db/models/directSale";
import DirectSaleItem from "../db/models/directSaleItem";
import { BadRequestError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
}

const COLLECTION_TYPES = ["recharge", "reissue_fee"];
const CARD_COLLECTION_TYPES = ["recharge"];
const DIRECT_SALE_TYPES = ["reissue_fee"];

interface ModeBucket {
  grossAmount: number;
  grossCount: number;
  reversedAmount: number;
  reversedCount: number;
  netAmount: number;
}

function emptyBucket(): ModeBucket {
  return {
    grossAmount: 0,
    grossCount: 0,
    reversedAmount: 0,
    reversedCount: 0,
    netAmount: 0,
  };
}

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
    const cardCollectionByMode: Record<string, ModeBucket> = {};
    const directSaleByMode: Record<string, ModeBucket> = {};
    const bySource = {
      online: { amount: 0, count: 0 },
      store: { amount: 0, count: 0 },
    };
    const saleModes: Record<string, { amount: number; count: number }> = {};
    let reversalTotal = 0;
    let reversalCount = 0;
    let moneySaleReversedTotal = 0;
    let moneySaleReversedCount = 0;
    let gameReversalTotal = 0;
    let gameReversalCount = 0;
    let refundTotal = 0;
    let discountTotal = 0;
    let discountCount = 0;
    let packageSalesTotal = 0;
    let packageSalesCount = 0;
    let splitTenderTotal = 0;
    let splitTenderCount = 0;

    const getBucket = (
      table: Record<string, ModeBucket>,
      mode: string,
    ): ModeBucket => {
      if (!table[mode]) table[mode] = emptyBucket();
      return table[mode];
    };
    const addToModeTable = (
      table: Record<string, { amount: number; count: number }>,
      mode: string,
      amount: number,
    ) => {
      if (!table[mode]) table[mode] = { amount: 0, count: 0 };
      table[mode].amount += amount;
      table[mode].count += 1;
    };

    // referenceId on every reversal row is genuinely
    // "reversal-<originalTransactionId>" (see card.service.ts's
    // reverseTransaction()) - that's the only link back to the
    // original, since the reversal row itself never copies the
    // original's deviceId or paymentMode onto itself.
    const txnById = new Map(txs.map((t) => [t.id, t]));
    const reversalRows = txs.filter((t) => t.type === "reversal");
    const missingOriginalIds = [
      ...new Set(
        reversalRows
          .map((t) => t.referenceId?.replace(/^reversal-/, ""))
          .filter((id): id is string => !!id && !txnById.has(id)),
      ),
    ];
    if (missingOriginalIds.length > 0) {
      const fetchedOriginals = await WalletTransaction.findAll({
        where: { id: missingOriginalIds, tenantId },
      });
      for (const o of fetchedOriginals) txnById.set(o.id, o);
    }

    // PASS 1 - every forward (gross) transaction.
    for (const t of txs) {
      const amount = Number(t.finalAmount);
      const mode = t.paymentMode || "OTHER";

      if (CARD_COLLECTION_TYPES.includes(t.type)) {
        const bucket = getBucket(cardCollectionByMode, mode);
        bucket.grossAmount += amount;
        bucket.grossCount += 1;
        bucket.netAmount += amount;

        const source = t.cashierId === null ? "online" : "store";
        bySource[source].amount += amount;
        bySource[source].count += 1;

        if (source === "online") {
          addToModeTable(saleModes, "app", amount);
        } else if (mode === "CASH" || mode === "UPI" || mode === "CARD") {
          addToModeTable(saleModes, mode.toLowerCase(), amount);
        } else {
          addToModeTable(saleModes, "other", amount);
        }
      }
      if (DIRECT_SALE_TYPES.includes(t.type)) {
        const bucket = getBucket(directSaleByMode, mode);
        bucket.grossAmount += amount;
        bucket.grossCount += 1;
        bucket.netAmount += amount;
      }

      if (t.type === "refund") refundTotal += amount;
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

    // Item-level lines used to build the 3 separate Direct Sale
    // tables (Inventory / Redemption / Card Reissue), each line
    // carrying its own payment mode.
    const directSaleLines: {
      itemName: string;
      category: "inventory" | "redemption" | "reissue";
      mode: string;
      qty: number;
      amount: number;
    }[] = [];
    let reissueFeeTotal = 0;
    let reissueFeeCount = 0;

    // PASS 2 - reversals + reissue fees.
    for (const t of txs) {
      const amount = Number(t.finalAmount);

      if (t.type === "reissue_fee") {
        reissueFeeTotal += amount;
        reissueFeeCount += 1;
        directSaleLines.push({
          itemName: "Card Reissue (Lost Card)",
          category: "reissue",
          mode: t.paymentMode || "OTHER",
          qty: 1,
          amount,
        });
      }

      if (t.type !== "reversal") continue;
      reversalTotal += amount;
      reversalCount += 1;

      const originalId = t.referenceId?.replace(/^reversal-/, "");
      const original = originalId ? txnById.get(originalId) : undefined;

      if (original?.type === "deduct") {
        // Genuinely a GAME reversal, not a money one - subtracted
        // from gameReport further down, where the device is known.
        gameReversalTotal += amount;
        gameReversalCount += 1;
        continue;
      }

      const delta = Number(t.amountMain) + Number(t.amountBonus);
      if (delta < 0) {
        moneySaleReversedTotal += amount;
        moneySaleReversedCount += 1;
      }

      if (!original) continue;
      const originalMode = original.paymentMode || "OTHER";

      if (CARD_COLLECTION_TYPES.includes(original.type)) {
        const bucket = getBucket(cardCollectionByMode, originalMode);
        bucket.reversedAmount += amount;
        bucket.reversedCount += 1;
        bucket.netAmount -= amount;

        const originalSource = original.cashierId === null ? "online" : "store";
        bySource[originalSource].amount -= amount;
        bySource[originalSource].count -= 1;

        if (originalSource === "online") {
          if (saleModes.app) {
            saleModes.app.amount -= amount;
            saleModes.app.count -= 1;
          }
        } else if (
          originalMode === "CASH" ||
          originalMode === "UPI" ||
          originalMode === "CARD"
        ) {
          const key = originalMode.toLowerCase();
          if (saleModes[key]) {
            saleModes[key].amount -= amount;
            saleModes[key].count -= 1;
          }
        } else if (saleModes.other) {
          saleModes.other.amount -= amount;
          saleModes.other.count -= 1;
        }
      }

      if (DIRECT_SALE_TYPES.includes(original.type)) {
        const bucket = getBucket(directSaleByMode, originalMode);
        bucket.reversedAmount += amount;
        bucket.reversedCount += 1;
        bucket.netAmount -= amount;
      }
    }

    // Pulls in the Direct Sale table (plain inventory sales AND
    // redemption-triggered sales both live here - see
    // directSale.service.ts's createDirectSale).
    const directSaleWhere: WhereOptions = locationScope
      ? { locationId: { [Op.in]: locationScope } }
      : {};
    const productDirectSales = await DirectSale.findAll({
      where: {
        tenantId,
        createdAt: { [Op.between]: [start, end] },
        ...directSaleWhere,
      },
      include: [{ model: DirectSaleItem }],
    });

    const lineMap = new Map<
      string,
      {
        itemName: string;
        category: "inventory" | "redemption";
        mode: string;
        qty: number;
        amount: number;
      }
    >();
    const saleCountByCategory = { inventory: 0, redemption: 0 };

    for (const sale of productDirectSales) {
      const mode = sale.paymentMode || "OTHER";
      const saleAmount = Number(sale.totalAmount);
      const bucket = getBucket(directSaleByMode, mode);
      bucket.grossAmount += saleAmount;
      bucket.grossCount += 1;
      bucket.netAmount += saleAmount;

      const items = (sale as any).DirectSaleItems ?? [];
      const saleIsRedemption = items.some((i: any) => i.prizeId);
      saleCountByCategory[saleIsRedemption ? "redemption" : "inventory"] += 1;

      for (const item of items) {
        const category: "inventory" | "redemption" = item.prizeId
          ? "redemption"
          : "inventory";
        const key = `${category}|${item.itemName}|${mode}`;
        const existing = lineMap.get(key) ?? {
          itemName: item.itemName,
          category,
          mode,
          qty: 0,
          amount: 0,
        };
        existing.qty += item.qty;
        existing.amount += Number(item.lineTotal);
        lineMap.set(key, existing);
      }
    }
    directSaleLines.push(...lineMap.values());
    directSaleLines.sort((a, b) => b.amount - a.amount);

    const inventoryTotal = directSaleLines
      .filter((l) => l.category === "inventory")
      .reduce((s, l) => s + l.amount, 0);
    const redemptionTotal = directSaleLines
      .filter((l) => l.category === "redemption")
      .reduce((s, l) => s + l.amount, 0);

    // ---------- Totals ----------
    const cardCollectionTotal = Object.values(cardCollectionByMode).reduce(
      (s, v) => s + v.netAmount,
      0,
    );
    const cardCollectionGrossTotal = Object.values(cardCollectionByMode).reduce(
      (s, v) => s + v.grossAmount,
      0,
    );
    const directSaleTotal = Object.values(directSaleByMode).reduce(
      (s, v) => s + v.netAmount,
      0,
    );
    const directSaleGrossTotal = Object.values(directSaleByMode).reduce(
      (s, v) => s + v.grossAmount,
      0,
    );
    const grossTotalCollection =
      cardCollectionGrossTotal + directSaleGrossTotal;
    const totalCollection = grossTotalCollection;
    const netTotalCollection = cardCollectionTotal + directSaleTotal;

    // Quick Payment Report, now with reversal-netting too - a
    // ₹1,000 recharge that was later reversed shows up as reversed
    // within its own bucket, with netTotal reflecting it.
    const quickPaymentMap = new Map<
      number,
      {
        amount: number;
        count: number;
        total: number;
        reversedCount: number;
        reversedTotal: number;
      }
    >();
    for (const t of txs) {
      if (t.type !== "recharge") continue;
      const amt = Math.round(Number(t.amountMain));
      if (amt <= 0) continue;
      const existing = quickPaymentMap.get(amt) ?? {
        amount: amt,
        count: 0,
        total: 0,
        reversedCount: 0,
        reversedTotal: 0,
      };
      existing.count += 1;
      existing.total += amt;
      quickPaymentMap.set(amt, existing);
    }
    for (const r of reversalRows) {
      const originalId = r.referenceId?.replace(/^reversal-/, "");
      const original = originalId ? txnById.get(originalId) : undefined;
      if (original?.type !== "recharge") continue;
      const amt = Math.round(Number(original.amountMain));
      const bucket = quickPaymentMap.get(amt);
      if (!bucket) continue;
      bucket.reversedCount += 1;
      bucket.reversedTotal += amt;
    }
    const quickPayment = [...quickPaymentMap.values()]
      .map((q) => ({ ...q, netTotal: q.total - q.reversedTotal }))
      .sort((a, b) => b.amount - a.amount);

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
        grossTotal: cardCollectionGrossTotal,
      },
      directSale: {
        byMode: directSaleByMode,
        total: directSaleTotal,
        grossTotal: directSaleGrossTotal,
        lineItems: directSaleLines,
        categoryTotals: {
          inventory: {
            total: inventoryTotal,
            saleCount: saleCountByCategory.inventory,
          },
          redemption: {
            total: redemptionTotal,
            saleCount: saleCountByCategory.redemption,
          },
          reissue: { total: reissueFeeTotal, count: reissueFeeCount },
        },
      },
      bySource,
      saleModes,
      quickPayment,
      packageBreakdown,
      totalCollection,
      netTotalCollection,
      reversalTotal,
      reversalCount,
      moneySaleReversedTotal,
      moneySaleReversedCount,
      gameReversalTotal,
      gameReversalCount,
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
      cardStock,
    };

    // ---------- Party bookings ----------
    const partyLocWhere = locationScope
      ? { locationId: { [Op.in]: locationScope } }
      : {};
    const partyAssignments = await PartyCardAssignment.findAll({
      where: {
        tenantId,
        createdAt: { [Op.between]: [start, end] },
        isVoided: false,
        ...partyLocWhere,
      },
    });
    const partyBookingMap = new Map<string, { label: string; count: number }>();
    for (const a of partyAssignments) {
      const key = a.partyLabel || "(no label)";
      const existing = partyBookingMap.get(key) ?? { label: key, count: 0 };
      existing.count += 1;
      partyBookingMap.set(key, existing);
    }
    const partyBookings = [...partyBookingMap.values()].sort(
      (a, b) => b.count - a.count,
    );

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
    for (const r of reversalRows) {
      const originalId = r.referenceId?.replace(/^reversal-/, "");
      const original = originalId ? txnById.get(originalId) : undefined;
      if (original?.type !== "deduct") continue;

      const key = original.deviceId ?? "unknown";
      const existing = gameMap.get(key);
      if (!existing) continue;

      existing.playCount = Math.max(0, existing.playCount - 1);
      existing.amount = Math.max(0, existing.amount - Number(r.finalAmount));
    }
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

    // FIXED - "Direct sale" and "Redeemed via prize counter" movements
    // are now shown WITH their payment mode and amount in the
    // Inventory/Redemption Direct Sale tables above - repeating them
    // here (with none of that context, just a bare "-5") was pure
    // confusing duplication. This section now genuinely exists for
    // only what those tables DON'T cover: manual stock adjustments,
    // damage, restocks, corrections.
    const inventoryMovements = await InventoryMovement.findAll({
      where: {
        tenantId,
        createdAt: { [Op.between]: [start, end] },
        reason: {
          [Op.and]: [
            { [Op.ne]: "card_issued" },
            { [Op.notLike]: "Direct sale%" },
            { [Op.notLike]: "Redeemed via prize counter%" },
          ],
        },
      },
      include: [{ model: InventoryItem, attributes: ["id", "name"] }],
    });

    const movementMap = new Map<
      string,
      { itemName: string; reason: string; changeQty: number }
    >();
    for (const m of inventoryMovements as any[]) {
      const itemName = m.InventoryItem?.name ?? "Unknown item";
      const reason = m.reason || "Adjustment";
      const key = `${itemName}|${reason}`;
      const existing = movementMap.get(key) ?? {
        itemName,
        reason,
        changeQty: 0,
      };
      existing.changeQty += m.changeQty;
      movementMap.set(key, existing);
    }

    const inventory = {
      ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
      ticketsRedeemed: {
        count: ticketsRedeemedCount,
        total: ticketsRedeemedTotal,
      },
      movements: [...movementMap.values()],
    };

    return {
      range: { start, end },
      financial,
      cardIssuance,
      partyBookings,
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
