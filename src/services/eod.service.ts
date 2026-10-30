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
// // import Party from "../db/models/party";
// // import Booking from "../db/models/booking";
// // import BookingPayment from "../db/models/bookingPayment";
// // import Coupon from "../db/models/coupon";
// // import { istStart, istEnd, istDateLabel } from "../utils/date.util";
// // import DirectSale from "../db/models/directSale";
// // import DirectSaleItem from "../db/models/directSaleItem";
// // import { BadRequestError } from "../utils/errors/app.error";
// // // NEW (Phase 5) - device-wise ticket/gift stock, for the EOD low-stock
// // // alert section below. Deliberately queried inline in computeForRange()
// // // rather than importing deviceStock.service.ts, to keep this file's
// // // existing self-contained query pattern and avoid pulling in that
// // // service's own dependencies.
// // import DeviceStock from "../db/models/deviceStock";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const COLLECTION_TYPES = ["recharge", "reissue_fee"];
// // const CARD_COLLECTION_TYPES = ["recharge"];
// // const DIRECT_SALE_TYPES = ["reissue_fee"];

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

// // // "new_card"  = this card's FIRST (non-reversed) recharge ever.
// // // "recharge"  = every later top-up on an existing card.
// // type RechargeKind = "new_card" | "recharge";

// // interface StaffStat {
// //   cashierId: string | null;
// //   cashierName: string;
// //   total: number; // gross (unchanged meaning - what the old field held)
// //   count: number; // gross ops (unchanged meaning)
// //   netTotal: number;
// //   reversedAmount: number;
// //   reversedCount: number;
// //   newCards: number; // net count
// //   newCardAmount: number;
// //   recharges: number; // net count
// //   rechargeAmount: number;
// //   reissues: number; // net count
// //   reissueAmount: number;
// //   byMode: Record<string, { amount: number; count: number }>;
// // }

// // interface ProductLine {
// //   kind: RechargeKind;
// //   packageId: string | null;
// //   name: string;
// //   discountPct: number;
// //   customUnit: number;
// //   qty: number;
// //   grossAmount: number;
// //   reversedQty: number;
// //   reversedAmount: number;
// // }

// // interface DiscountRow {
// //   cashierId: string | null;
// //   cashierName: string;
// //   discountPct: number;
// //   count: number;
// //   originalAmount: number;
// //   discountAmount: number;
// //   chargedAmount: number;
// // }

// // const r2 = (n: number) => Number(n.toFixed(2));

// // // FIXED (Phase D1) - istStart/istEnd/istDateLabel used to be defined
// // // locally in this file (and separately, slightly differently, in
// // // cashDrawer.service.ts) - now a single shared module
// // // (src/utils/date.util.ts), imported above, so every file agrees on
// // // what "today" in IST actually means.
// // function maskPhone(p?: string | null) {
// //   if (!p) return null;
// //   const s = String(p);
// //   return `${"X".repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`;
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
// //     const start = istStart(dateStr);
// //     const end = istEnd(endStr ?? dateStr);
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
// //         previousRangeLabel: `${istDateLabel(prev.start)} to ${istDateLabel(prev.end)}`,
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

// //     // referenceId on every reversal row is "reversal-<originalTransactionId>"
// //     // - the only link back to the original.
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
// //         // NEW - cashier included so a reversal of an out-of-range sale
// //         // can still be attributed to the right staff member by name.
// //         include: [{ model: User, as: "cashier", attributes: ["id", "name"] }],
// //       });
// //       for (const o of fetchedOriginals) txnById.set(o.id, o);
// //     }

// //     // ---------- NEW: New Card vs Recharge classification ----------
// //     // A recharge is "new_card" if it is at-or-before that card's first
// //     // NON-reversed recharge ever (so a mistaken first recharge that was
// //     // reversed and redone still counts as ONE new card, not zero).
// //     // Everything later on the same card is a plain "recharge".
// //     const allRecharges = [...txnById.values()].filter(
// //       (t) => t.type === "recharge",
// //     );
// //     const kindCardIds = [
// //       ...new Set(
// //         allRecharges.map((t) => t.cardId).filter((id): id is string => !!id),
// //       ),
// //     ];
// //     const firstNonReversedAt = new Map<string, number>();
// //     if (kindCardIds.length > 0) {
// //       const priorRows = await WalletTransaction.findAll({
// //         where: {
// //           tenantId,
// //           type: "recharge",
// //           isReversed: { [Op.not]: true },
// //           cardId: { [Op.in]: kindCardIds },
// //         },
// //         attributes: ["cardId", "createdAt"],
// //         order: [["createdAt", "ASC"]],
// //       });
// //       for (const r of priorRows) {
// //         if (r.cardId && !firstNonReversedAt.has(r.cardId)) {
// //           firstNonReversedAt.set(r.cardId, new Date(r.createdAt).getTime());
// //         }
// //       }
// //     }
// //     const kindOf = (t: WalletTransaction): RechargeKind => {
// //       if (!t.cardId) return "recharge"; // no card to be "new" on
// //       const first = firstNonReversedAt.get(t.cardId);
// //       if (first === undefined) return "new_card";
// //       return new Date(t.createdAt).getTime() <= first ? "new_card" : "recharge";
// //     };

// //     const kindBuckets: Record<RechargeKind, ModeBucket> = {
// //       new_card: emptyBucket(),
// //       recharge: emptyBucket(),
// //     };
// //     const kindByMode: Record<RechargeKind, Record<string, ModeBucket>> = {
// //       new_card: {},
// //       recharge: {},
// //     };

// //     // ---------- NEW: per-cashier stats ----------
// //     const staffMap = new Map<string, StaffStat>();
// //     const cashierNameOf = (t: WalletTransaction) =>
// //       (t as any).cashier?.name ??
// //       (t.cashierId ? "Staff member" : "Online / System");
// //     const getStaff = (cashierId: string | null, cashierName: string) => {
// //       const key = cashierId ?? "system";
// //       let s = staffMap.get(key);
// //       if (!s) {
// //         s = {
// //           cashierId,
// //           cashierName,
// //           total: 0,
// //           count: 0,
// //           netTotal: 0,
// //           reversedAmount: 0,
// //           reversedCount: 0,
// //           newCards: 0,
// //           newCardAmount: 0,
// //           recharges: 0,
// //           rechargeAmount: 0,
// //           reissues: 0,
// //           reissueAmount: 0,
// //           byMode: {},
// //         };
// //         staffMap.set(key, s);
// //       }
// //       return s;
// //     };
// //     const addStaffMode = (
// //       s: StaffStat,
// //       mode: string,
// //       amount: number,
// //       sign: 1 | -1,
// //     ) => {
// //       if (!s.byMode[mode]) s.byMode[mode] = { amount: 0, count: 0 };
// //       s.byMode[mode].amount += sign * amount;
// //       s.byMode[mode].count += sign;
// //     };

// //     // ---------- NEW: product (package) breakdown, split by kind ----------
// //     const productMap = new Map<string, ProductLine>();
// //     const productKeyOf = (t: WalletTransaction, kind: RechargeKind) => {
// //       const pct = Number(t.discountPct) || 0;
// //       const pkg = t.packageId ?? null;
// //       const unit = pkg ? 0 : Math.round(Number(t.amountMain));
// //       return {
// //         key: `${kind}|${pkg ?? "custom"}|${unit}|${pct}`,
// //         pct,
// //         pkg,
// //         unit,
// //       };
// //     };
// //     const getProduct = (t: WalletTransaction, kind: RechargeKind) => {
// //       const { key, pct, pkg, unit } = productKeyOf(t, kind);
// //       let p = productMap.get(key);
// //       if (!p) {
// //         p = {
// //           kind,
// //           packageId: pkg,
// //           name: pkg ? "" : `Custom Rs. ${unit}`,
// //           discountPct: pct,
// //           customUnit: unit,
// //           qty: 0,
// //           grossAmount: 0,
// //           reversedQty: 0,
// //           reversedAmount: 0,
// //         };
// //         productMap.set(key, p);
// //       }
// //       return p;
// //     };

// //     // PASS 1 - every forward (gross) transaction.
// //     for (const t of txs) {
// //       const amount = Number(t.finalAmount);
// //       const mode = t.paymentMode || "OTHER";

// //       if (CARD_COLLECTION_TYPES.includes(t.type)) {
// //         const bucket = getBucket(cardCollectionByMode, mode);
// //         bucket.grossAmount += amount;
// //         bucket.grossCount += 1;
// //         bucket.netAmount += amount;

// //         // NEW - same sale, also filed under new_card / recharge
// //         const kind = kindOf(t);
// //         const kb = kindBuckets[kind];
// //         kb.grossAmount += amount;
// //         kb.grossCount += 1;
// //         kb.netAmount += amount;
// //         const kbm = getBucket(kindByMode[kind], mode);
// //         kbm.grossAmount += amount;
// //         kbm.grossCount += 1;
// //         kbm.netAmount += amount;

// //         const prod = getProduct(t, kind);
// //         prod.qty += 1;
// //         prod.grossAmount += amount;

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

// //       // NEW - cashier stats (gross side)
// //       if (COLLECTION_TYPES.includes(t.type)) {
// //         const s = getStaff(t.cashierId, cashierNameOf(t));
// //         s.total += amount;
// //         s.count += 1;
// //         s.netTotal += amount;
// //         addStaffMode(s, mode, amount, 1);
// //         if (t.type === "recharge") {
// //           if (kindOf(t) === "new_card") {
// //             s.newCards += 1;
// //             s.newCardAmount += amount;
// //           } else {
// //             s.recharges += 1;
// //             s.rechargeAmount += amount;
// //           }
// //         } else if (t.type === "reissue_fee") {
// //           s.reissues += 1;
// //           s.reissueAmount += amount;
// //         }
// //       }

// //       if (t.type === "refund") refundTotal += amount;
// //       if (t.packageId && t.type === "recharge") {
// //         packageSalesTotal += amount;
// //         packageSalesCount += 1;
// //       }
// //       if (mode === "MIXED") {
// //         splitTenderTotal += amount;
// //         splitTenderCount += 1;
// //       }
// //     }

// //     // Item-level lines used to build the 3 separate Direct Sale tables.
// //     const directSaleLines: {
// //       itemName: string;
// //       category: "inventory" | "redemption" | "reissue";
// //       mode: string;
// //       qty: number;
// //       amount: number;
// //     }[] = [];
// //     let reissueFeeTotal = 0;
// //     let reissueFeeCount = 0;

// //     // PASS 2 - reversals + reissue fees.
// //     for (const t of txs) {
// //       const amount = Number(t.finalAmount);

// //       if (t.type === "reissue_fee") {
// //         reissueFeeTotal += amount;
// //         reissueFeeCount += 1;
// //         directSaleLines.push({
// //           itemName: "Card Reissue (Lost Card)",
// //           category: "reissue",
// //           mode: t.paymentMode || "OTHER",
// //           qty: 1,
// //           amount,
// //         });
// //       }

// //       if (t.type !== "reversal") continue;
// //       reversalTotal += amount;
// //       reversalCount += 1;

// //       const originalId = t.referenceId?.replace(/^reversal-/, "");
// //       const original = originalId ? txnById.get(originalId) : undefined;

// //       if (original?.type === "deduct") {
// //         // Genuinely a GAME reversal, not a money one.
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

// //         // NEW - subtract from the right new_card / recharge bucket
// //         const kind = kindOf(original);
// //         const kb = kindBuckets[kind];
// //         kb.reversedAmount += amount;
// //         kb.reversedCount += 1;
// //         kb.netAmount -= amount;
// //         const kbm = getBucket(kindByMode[kind], originalMode);
// //         kbm.reversedAmount += amount;
// //         kbm.reversedCount += 1;
// //         kbm.netAmount -= amount;

// //         const prod = getProduct(original, kind);
// //         prod.reversedQty += 1;
// //         prod.reversedAmount += amount;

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

// //       // NEW - cashier stats (reversal side). Attributed to the cashier
// //       // who made the ORIGINAL sale, so their net = what actually stuck.
// //       if (COLLECTION_TYPES.includes(original.type)) {
// //         const s = getStaff(original.cashierId, cashierNameOf(original));
// //         s.reversedAmount += amount;
// //         s.reversedCount += 1;
// //         s.netTotal -= amount;
// //         addStaffMode(s, originalMode, amount, -1);
// //         if (original.type === "recharge") {
// //           if (kindOf(original) === "new_card") {
// //             s.newCards -= 1;
// //             s.newCardAmount -= amount;
// //           } else {
// //             s.recharges -= 1;
// //             s.rechargeAmount -= amount;
// //           }
// //         } else if (original.type === "reissue_fee") {
// //           s.reissues -= 1;
// //           s.reissueAmount -= amount;
// //         }
// //       }
// //     }

// //     // ---------- NEW: discount breakdown (who gave how much) ----------
// //     // ASSUMPTION (verify once): finalAmount is the CHARGED amount (after
// //     // discount), so original = charged / (1 - pct/100). Reversed sales
// //     // are excluded - a voided sale's discount never really happened.
// //     // FIXED (Phase D2) - this used to re-derive each sale's discount
// //     // from discountPct via a formula (original = charged / (1 -
// //     // pct/100)) - an INDIRECT approximation, built before coupons
// //     // existed as a real, linked concept. Since Phase A,
// //     // wallet_transactions.discount_amount is the exact, authoritative
// //     // amount a coupon actually took off - no formula needed, no
// //     // rounding drift possible. discountPct itself is kept only as a
// //     // backward-compat display value (card.service.ts computes it as
// //     // an equivalent percentage), never as the source of the rupee
// //     // amount anymore.
// //     const discountMap = new Map<string, DiscountRow>();
// //     for (const t of txs) {
// //       if (!COLLECTION_TYPES.includes(t.type)) continue;
// //       if ((t as any).isReversed) continue;
// //       const discountAmount = Number((t as any).discountAmount) || 0;
// //       if (discountAmount <= 0) continue;
// //       const charged = Number(t.finalAmount);
// //       const original = charged + discountAmount;
// //       const pct = Number(t.discountPct) || 0;
// //       const key = `${t.cashierId ?? "system"}|${pct}`;
// //       const row = discountMap.get(key) ?? {
// //         cashierId: t.cashierId,
// //         cashierName: cashierNameOf(t),
// //         discountPct: pct,
// //         count: 0,
// //         originalAmount: 0,
// //         discountAmount: 0,
// //         chargedAmount: 0,
// //       };
// //       row.count += 1;
// //       row.originalAmount += original;
// //       row.discountAmount += discountAmount;
// //       row.chargedAmount += charged;
// //       discountMap.set(key, row);
// //     }
// //     const discountRows = [...discountMap.values()]
// //       .map((r) => ({
// //         ...r,
// //         originalAmount: r2(r.originalAmount),
// //         discountAmount: r2(r.discountAmount),
// //         chargedAmount: r2(r.chargedAmount),
// //       }))
// //       .sort((a, b) => b.discountAmount - a.discountAmount);
// //     const discountTotals = discountRows.reduce(
// //       (acc, r) => ({
// //         count: acc.count + r.count,
// //         originalAmount: acc.originalAmount + r.originalAmount,
// //         discountAmount: acc.discountAmount + r.discountAmount,
// //         chargedAmount: acc.chargedAmount + r.chargedAmount,
// //       }),
// //       { count: 0, originalAmount: 0, discountAmount: 0, chargedAmount: 0 },
// //     );
// //     const discountTotal = discountTotals.discountAmount;
// //     const discountCount = discountTotals.count;

// //     // ---------- Coupon usage (Phase D2) ----------
// //     // NEW - EOD never had any coupon section at all before this.
// //     // Since Phase A, every discounted sale carries its coupon_id
// //     // directly on the wallet_transactions row - no guessing, no
// //     // matching by timestamp, just a straight read. Grouped BY COUPON
// //     // (not by cashier, the way discountBreakdown above is) since
// //     // "which coupon, used how many times, took off how much" is the
// //     // actual question here - exactly what this tenant's coupon
// //     // program is for, given discounts here only ever come from a
// //     // coupon in the first place.
// //     const couponTxs = txs.filter(
// //       (t) => COLLECTION_TYPES.includes(t.type) && (t as any).couponId,
// //     );
// //     const couponIds = [
// //       ...new Set(couponTxs.map((t) => (t as any).couponId as string)),
// //     ];
// //     const couponRecords = couponIds.length
// //       ? await Coupon.findAll({
// //           where: { id: { [Op.in]: couponIds }, tenantId },
// //         })
// //       : [];
// //     const couponById = new Map(couponRecords.map((c) => [c.id, c]));

// //     interface CouponUsageRow {
// //       couponId: string;
// //       code: string;
// //       type: "percent" | "flat";
// //       value: number;
// //       lifetimeUsed: number;
// //       usageLimit: number;
// //       usesToday: number;
// //       reversedToday: number;
// //       discountAmount: number;
// //       chargedAmount: number;
// //       originalAmount: number;
// //     }
// //     const couponUsageMap = new Map<string, CouponUsageRow>();
// //     const couponSaleRows: {
// //       at: Date;
// //       couponCode: string;
// //       cardId: string;
// //       cashierName: string;
// //       originalAmount: number;
// //       discountAmount: number;
// //       chargedAmount: number;
// //       mode: string;
// //       reversed: boolean;
// //     }[] = [];

// //     for (const t of couponTxs) {
// //       const couponId = (t as any).couponId as string;
// //       const coupon = couponById.get(couponId);
// //       const code = coupon?.code ?? "(deleted coupon)";
// //       const discountAmount = Number((t as any).discountAmount) || 0;
// //       const chargedAmount = Number(t.finalAmount);
// //       const originalAmount = chargedAmount + discountAmount;

// //       const row =
// //         couponUsageMap.get(couponId) ??
// //         ({
// //           couponId,
// //           code,
// //           type: coupon?.type ?? "flat",
// //           value: coupon ? Number(coupon.value) : 0,
// //           lifetimeUsed: coupon?.usedCount ?? 0,
// //           usageLimit: coupon?.usageLimit ?? 0,
// //           usesToday: 0,
// //           reversedToday: 0,
// //           discountAmount: 0,
// //           chargedAmount: 0,
// //           originalAmount: 0,
// //         } as CouponUsageRow);

// //       if ((t as any).isReversed) {
// //         row.reversedToday += 1;
// //       } else {
// //         row.usesToday += 1;
// //         row.discountAmount += discountAmount;
// //         row.chargedAmount += chargedAmount;
// //         row.originalAmount += originalAmount;
// //       }
// //       couponUsageMap.set(couponId, row);

// //       couponSaleRows.push({
// //         at: t.createdAt,
// //         couponCode: code,
// //         cardId: t.cardId,
// //         cashierName: cashierNameOf(t),
// //         originalAmount,
// //         discountAmount,
// //         chargedAmount,
// //         mode: t.paymentMode || "OTHER",
// //         reversed: !!(t as any).isReversed,
// //       });
// //     }

// //     const couponUsageRows = [...couponUsageMap.values()]
// //       .map((r) => ({
// //         ...r,
// //         discountAmount: r2(r.discountAmount),
// //         chargedAmount: r2(r.chargedAmount),
// //         originalAmount: r2(r.originalAmount),
// //       }))
// //       .sort((a, b) => b.discountAmount - a.discountAmount);

// //     couponSaleRows.sort((a, b) => b.at.getTime() - a.at.getTime());

// //     const couponUsage = {
// //       hasCoupons: couponUsageRows.length > 0,
// //       totals: {
// //         discountedSales: couponTxs.filter((t) => !(t as any).isReversed).length,
// //         reversedSales: couponTxs.filter((t) => (t as any).isReversed).length,
// //         discountAmount: r2(
// //           couponUsageRows.reduce((s, r) => s + r.discountAmount, 0),
// //         ),
// //         chargedAmount: r2(
// //           couponUsageRows.reduce((s, r) => s + r.chargedAmount, 0),
// //         ),
// //         originalAmount: r2(
// //           couponUsageRows.reduce((s, r) => s + r.originalAmount, 0),
// //         ),
// //       },
// //       byCoupon: couponUsageRows,
// //       rows: couponSaleRows,
// //     };

// //     // ---------- Migrated-customer count (Phase D, info only) ----------
// //     // NEW - migration_credit is deliberately NOT in COLLECTION_TYPES
// //     // (confirmed above - it never has been), so a migrated customer's
// //     // opening balance has never counted as revenue anywhere in this
// //     // file. This is a pure headcount, kept completely separate from
// //     // every financial figure: how many customers were migrated inside
// //     // today's window, and - since "how many have we migrated in
// //     // total, ever" is also useful to know without maintaining a
// //     // separate running counter anywhere - a lifetime count too,
// //     // computed fresh each time by counting the real rows rather than
// //     // trusting a number that could drift out of sync. One cheap
// //     // COUNT query, not a per-row fetch.
// //     const migratedToday = txs.filter(
// //       (t) => t.type === "migration_credit",
// //     ).length;
// //     const migratedAllTime = await WalletTransaction.count({
// //       where: { tenantId, type: "migration_credit", ...locWhere },
// //     });
// //     const migrationInfo = { migratedToday, migratedAllTime };

// //     // Pulls in the Direct Sale table (inventory + redemption sales).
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

// //     const lineMap = new Map<
// //       string,
// //       {
// //         itemName: string;
// //         category: "inventory" | "redemption";
// //         mode: string;
// //         qty: number;
// //         amount: number;
// //       }
// //     >();
// //     const saleCountByCategory = { inventory: 0, redemption: 0 };

// //     for (const sale of productDirectSales) {
// //       const mode = sale.paymentMode || "OTHER";
// //       const saleAmount = Number(sale.totalAmount);
// //       const bucket = getBucket(directSaleByMode, mode);
// //       bucket.grossAmount += saleAmount;
// //       bucket.grossCount += 1;
// //       bucket.netAmount += saleAmount;

// //       const items = (sale as any).DirectSaleItems ?? [];
// //       const saleIsRedemption = items.some((i: any) => i.prizeId);
// //       saleCountByCategory[saleIsRedemption ? "redemption" : "inventory"] += 1;

// //       for (const item of items) {
// //         const category: "inventory" | "redemption" = item.prizeId
// //           ? "redemption"
// //           : "inventory";
// //         const key = `${category}|${item.itemName}|${mode}`;
// //         const existing = lineMap.get(key) ?? {
// //           itemName: item.itemName,
// //           category,
// //           mode,
// //           qty: 0,
// //           amount: 0,
// //         };
// //         existing.qty += item.qty;
// //         existing.amount += Number(item.lineTotal);
// //         lineMap.set(key, existing);
// //       }
// //     }
// //     directSaleLines.push(...lineMap.values());
// //     directSaleLines.sort((a, b) => b.amount - a.amount);

// //     const inventoryTotal = directSaleLines
// //       .filter((l) => l.category === "inventory")
// //       .reduce((s, l) => s + l.amount, 0);
// //     const redemptionTotal = directSaleLines
// //       .filter((l) => l.category === "redemption")
// //       .reduce((s, l) => s + l.amount, 0);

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

// //     // ---------- Party revenue ----------
// //     // NEW - every booking in this system IS a party (birthday,
// //     // anniversary, corporate event, reunion, get-together, or
// //     // other - there's no other use of the bookings table), so every
// //     // booking_payments row collected inside this window is genuinely
// //     // party revenue. This is deliberately a SEPARATE question from
// //     // "which parties were CREATED today" (the `parties` section
// //     // further down): an advance collected today might be for a party
// //     // happening next month, and a party being set up today might
// //     // have had its advance collected weeks earlier. Confirmed before
// //     // this change: booking_payments was never read anywhere in this
// //     // file, so this money was entirely absent from Total Collection
// //     // regardless of payment mode - not just a cash-drawer gap, an
// //     // EOD-report gap.
// //     const bookingPayments = await BookingPayment.findAll({
// //       where: { tenantId, createdAt: { [Op.between]: [start, end] } },
// //       include: [
// //         {
// //           model: Booking,
// //           // FIXED - added "status". party.service.ts's voidParty can
// //           // now cancel a walk-in party's auto-created booking when
// //           // the party itself is voided (and reverse its cash-drawer
// //           // impact via cashDrawerService.reverseMovementsForSource) -
// //           // but this query used to have no way to even SEE that the
// //           // booking got cancelled, so a voided party's money kept
// //           // counting as real revenue here forever. status is what
// //           // the net-vs-reversed split just below actually checks.
// //           attributes: ["id", "locationId", "status"],
// //           required: true,
// //           where: locationScope
// //             ? { locationId: { [Op.in]: locationScope } }
// //             : {},
// //         },
// //       ],
// //     });
// //     const partyRevenueByTender: Record<
// //       string,
// //       { amount: number; count: number }
// //     > = {};
// //     let partyRevenueGrossTotal = 0;
// //     let partyRevenueReversedTotal = 0;
// //     let partyRevenueReversedCount = 0;
// //     for (const p of bookingPayments) {
// //       const amount = Number(p.amount);
// //       partyRevenueGrossTotal += amount;

// //       // FIXED - a booking that's since been CANCELLED (today, that
// //       // only ever happens via voidParty auto-cancelling the walk-in
// //       // booking it created for a now-voided party) used to still
// //       // count its payment as real revenue here forever - the exact
// //       // "I voided the party but the money never left EOD" gap. Same
// //       // gross/reversed/net split cardCollection already uses
// //       // elsewhere in this file: excluded from the NET total (its
// //       // cash-drawer impact is reversed too - see
// //       // cashDrawerService.reverseMovementsForSource), but tracked
// //       // separately so a voided party's money is visibly accounted
// //       // for, not silently vanished.
// //       if ((p as any).Booking?.status === "cancelled") {
// //         partyRevenueReversedTotal += amount;
// //         partyRevenueReversedCount += 1;
// //         continue;
// //       }

// //       const tender = p.tender;
// //       if (!partyRevenueByTender[tender]) {
// //         partyRevenueByTender[tender] = { amount: 0, count: 0 };
// //       }
// //       partyRevenueByTender[tender].amount += amount;
// //       partyRevenueByTender[tender].count += 1;
// //     }
// //     const partyRevenueNetTotal =
// //       partyRevenueGrossTotal - partyRevenueReversedTotal;
// //     const partyRevenue = {
// //       // NET figures - same field names (total/count) the frontend
// //       // (EODFinancialSummary.jsx) and the PDF builders already read,
// //       // now correctly excluding voided/cancelled bookings' payments.
// //       total: r2(partyRevenueNetTotal),
// //       count: bookingPayments.length - partyRevenueReversedCount,
// //       byTender: partyRevenueByTender,
// //       // NEW - transparency on what got excluded and why, same spirit
// //       // as moneySaleReversedTotal/Count elsewhere in this report.
// //       grossTotal: r2(partyRevenueGrossTotal),
// //       reversedTotal: r2(partyRevenueReversedTotal),
// //       reversedCount: partyRevenueReversedCount,
// //     };

// //     // FIXED - party revenue now genuinely counted in Total Collection,
// //     // same as card collection and direct sale always were.
// //     // totalCollection (the GROSS hero figure) uses the gross total;
// //     // netTotalCollection uses partyRevenue.total, which is now the
// //     // NET-of-reversal figure (see above) - no longer always equal to
// //     // gross, now that a voided party's auto-booking can actually
// //     // reverse its payment.
// //     const totalCollection = grossTotalCollection + partyRevenue.grossTotal;
// //     const netTotalCollection =
// //       cardCollectionTotal + directSaleTotal + partyRevenue.total;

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

// //     // NEW - finalize the product lines (names resolved now that the
// //     // package lookup above has run).
// //     const productLines = [...productMap.values()]
// //       .map((p) => {
// //         const netQty = p.qty - p.reversedQty;
// //         const netAmount = p.grossAmount - p.reversedAmount;
// //         const unitAmount =
// //           p.packageId === null
// //             ? p.customUnit
// //             : p.qty > 0
// //               ? r2(p.grossAmount / p.qty)
// //               : 0;
// //         return {
// //           kind: p.kind,
// //           packageId: p.packageId,
// //           name: p.packageId
// //             ? (packageNameById.get(p.packageId) ?? "Unknown package")
// //             : p.name,
// //           discountPct: p.discountPct,
// //           unitAmount,
// //           qty: p.qty,
// //           reversedQty: p.reversedQty,
// //           netQty,
// //           grossAmount: r2(p.grossAmount),
// //           reversedAmount: r2(p.reversedAmount),
// //           netAmount: r2(netAmount),
// //         };
// //       })
// //       .sort((a, b) =>
// //         a.kind === b.kind
// //           ? b.netAmount - a.netAmount
// //           : a.kind === "new_card"
// //             ? -1
// //             : 1,
// //       );
// //     const productTotals = (kind: RechargeKind) => {
// //       const rows = productLines.filter((l) => l.kind === kind);
// //       return {
// //         qty: rows.reduce((s, l) => s + l.netQty, 0),
// //         amount: r2(rows.reduce((s, l) => s + l.netAmount, 0)),
// //       };
// //     };

// //     const withNetCount = (b: ModeBucket) => ({
// //       ...b,
// //       netCount: b.grossCount - b.reversedCount,
// //     });
// //     const kindShare = (b: ModeBucket) =>
// //       cardCollectionTotal > 0
// //         ? Number(((b.netAmount / cardCollectionTotal) * 100).toFixed(1))
// //         : 0;

// //     const financial = {
// //       cardCollection: {
// //         byMode: cardCollectionByMode,
// //         total: cardCollectionTotal,
// //         grossTotal: cardCollectionGrossTotal,
// //         // NEW - New Card Issue vs Recharge (same money as byMode above,
// //         // just sliced by kind - the two always add up to the same total)
// //         byKind: {
// //           newCard: {
// //             ...withNetCount(kindBuckets.new_card),
// //             sharePct: kindShare(kindBuckets.new_card),
// //           },
// //           recharge: {
// //             ...withNetCount(kindBuckets.recharge),
// //             sharePct: kindShare(kindBuckets.recharge),
// //           },
// //         },
// //         byKindAndMode: {
// //           newCard: kindByMode.new_card,
// //           recharge: kindByMode.recharge,
// //         },
// //       },
// //       directSale: {
// //         byMode: directSaleByMode,
// //         total: directSaleTotal,
// //         grossTotal: directSaleGrossTotal,
// //         lineItems: directSaleLines,
// //         categoryTotals: {
// //           inventory: {
// //             total: inventoryTotal,
// //             saleCount: saleCountByCategory.inventory,
// //           },
// //           redemption: {
// //             total: redemptionTotal,
// //             saleCount: saleCountByCategory.redemption,
// //           },
// //           reissue: { total: reissueFeeTotal, count: reissueFeeCount },
// //         },
// //       },
// //       bySource,
// //       saleModes,
// //       quickPayment,
// //       packageBreakdown,
// //       // NEW - product-wise qty, split New Card Issue / Recharge
// //       productBreakdown: {
// //         lines: productLines,
// //         totals: {
// //           newCard: productTotals("new_card"),
// //           recharge: productTotals("recharge"),
// //         },
// //       },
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
// //       // Same shape as before - now derived from discountBreakdown below
// //       // so the two numbers can never disagree.
// //       discounts: {
// //         total: r2(discountTotal),
// //         count: discountCount,
// //       },
// //       // NEW - empty rows when no discount was given that day (the PDF /
// //       // email / UI hide this whole section when hasDiscounts is false)
// //       discountBreakdown: {
// //         hasDiscounts: discountRows.length > 0,
// //         rows: discountRows,
// //         totals: {
// //           count: discountTotals.count,
// //           originalAmount: r2(discountTotals.originalAmount),
// //           discountAmount: r2(discountTotals.discountAmount),
// //           chargedAmount: r2(discountTotals.chargedAmount),
// //         },
// //       },
// //       // NEW (Phase D2) - which coupons were used, how many times, and
// //       // how much they took off - genuinely new, EOD had no coupon
// //       // section at all before this.
// //       couponUsage,
// //       packageSales: { total: packageSalesTotal, count: packageSalesCount },
// //       splitTender: { total: splitTenderTotal, count: splitTenderCount },
// //       // NEW - money collected via booking_payments in this window
// //       // (party advances/balances) - now actually part of Total
// //       // Collection, see the comment above where totalCollection is
// //       // computed.
// //       partyRevenue,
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

// //     // NEW - card replacement list, built from reissue_fee transactions.
// //     // Customers are loaded WITHOUT an attribute list on purpose: if a
// //     // column is named differently than expected, we get undefined
// //     // instead of a SQL error that would take the whole report down.
// //     const reissueTxs = txs.filter((t) => t.type === "reissue_fee");
// //     const replacementCustomerIds = [
// //       ...new Set(
// //         reissueTxs
// //           .map((t) => (t.cardId ? customerIdByCard.get(t.cardId) : undefined))
// //           .filter((id): id is string => !!id),
// //       ),
// //     ];
// //     const replacementCustomers = replacementCustomerIds.length
// //       ? await Customer.findAll({
// //           where: { id: replacementCustomerIds, tenantId },
// //         })
// //       : [];
// //     const customerById = new Map(
// //       replacementCustomers.map((c) => [c.id, c as any]),
// //     );
// //     const cardReplacements = reissueTxs
// //       .map((t) => {
// //         const custId = t.cardId ? customerIdByCard.get(t.cardId) : undefined;
// //         const cust = custId ? customerById.get(custId) : undefined;
// //         return {
// //           at: t.createdAt,
// //           cardRef: t.cardId ? String(t.cardId).slice(0, 8).toUpperCase() : "—",
// //           customerName: cust?.name ?? "—",
// //           customerPhoneMasked: maskPhone(cust?.phone),
// //           processedBy: cashierNameOf(t),
// //           mode: t.paymentMode || "OTHER",
// //           fee: Number(t.finalAmount),
// //           reversed: !!(t as any).isReversed,
// //         };
// //       })
// //       .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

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
// //       cardReplacements, // NEW
// //     };

// //     // ---------- Parties created in this window ----------
// //     // FIXED - this used to just group party_card_assignments rows by
// //     // their free-text partyLabel and count them - "how many cards for
// //     // a label spelled exactly this way", nothing about which package,
// //     // what it cost, or whether a discount was given. Now reads the
// //     // real parties table directly (see party.service.ts /
// //     // 20261004180000-create-parties.ts) for the actual record: label,
// //     // category (birthday/anniversary/corporate/reunion/get-together/
// //     // other - not just birthdays), package used, card count, list
// //     // price, discount (amount AND %, with the reason a manager had to
// //     // give for it), and the final agreed total. A party's own
// //     // card_count/list_total/discount_amount/final_total are frozen at
// //     // creation and read from the parties row itself, never re-derived
// //     // by counting live cards.party_id links - so these numbers stay
// //     // exactly right even after every one of a party's physical cards
// //     // is later decommissioned and reused for something else entirely
// //     // (confirmed directly against a real database before relying on
// //     // this).
// //     const partyWhere: any = {
// //       tenantId,
// //       createdAt: { [Op.between]: [start, end] },
// //     };
// //     if (locationScope) partyWhere.locationId = { [Op.in]: locationScope };
// //     const partyRows = await Party.findAll({
// //       where: partyWhere,
// //       include: [
// //         { model: Package, attributes: ["id", "name"] },
// //         { model: User, as: "creator", attributes: ["id", "name"] },
// //       ],
// //       order: [["createdAt", "DESC"]],
// //     });
// //     const parties = partyRows.map((p: any) => {
// //       const listTotal = Number(p.listTotal);
// //       const discountAmount = Number(p.discountAmount);
// //       const discountPct =
// //         listTotal > 0
// //           ? Number(((discountAmount / listTotal) * 100).toFixed(2))
// //           : 0;
// //       return {
// //         id: p.id,
// //         label: p.label,
// //         category: p.category,
// //         packageName: p.Package?.name ?? null,
// //         cardCount: p.cardCount,
// //         unitPrice: Number(p.unitPrice),
// //         listTotal,
// //         discountAmount,
// //         discountPct,
// //         discountReason: p.discountReason,
// //         finalTotal: Number(p.finalTotal),
// //         createdByName: p.creator?.name ?? "—",
// //         status: p.status,
// //         // NEW - no cap was put on how much a manager can discount a
// //         // party (the earlier agreed rule), but anything over 25%
// //         // surfaces loudly right here instead of quietly blending in
// //         // with everything else, so a super admin reviewing the day
// //         // actually sees it.
// //         highDiscount: discountPct > 25,
// //       };
// //     });
// //     const activeParties = parties.filter((p) => p.status === "active");
// //     const partyTotals = {
// //       count: activeParties.length,
// //       totalCards: activeParties.reduce((s, p) => s + p.cardCount, 0),
// //       totalListValue: r2(activeParties.reduce((s, p) => s + p.listTotal, 0)),
// //       totalDiscount: r2(
// //         activeParties.reduce((s, p) => s + p.discountAmount, 0),
// //       ),
// //       totalFinalValue: r2(activeParties.reduce((s, p) => s + p.finalTotal, 0)),
// //       highDiscountCount: activeParties.filter((p) => p.highDiscount).length,
// //       voidedCount: parties.length - activeParties.length,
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
// //     // `total` and `count` keep their old meaning (gross) so existing
// //     // consumers don't break; everything else is new.
// //     const staffBreakdown = [...staffMap.values()]
// //       .map((s) => ({
// //         cashierId: s.cashierId,
// //         cashierName: s.cashierName,
// //         total: r2(s.total),
// //         count: s.count,
// //         netTotal: r2(s.netTotal),
// //         reversedAmount: r2(s.reversedAmount),
// //         reversedCount: s.reversedCount,
// //         newCards: s.newCards,
// //         newCardAmount: r2(s.newCardAmount),
// //         recharges: s.recharges,
// //         rechargeAmount: r2(s.rechargeAmount),
// //         reissues: s.reissues,
// //         reissueAmount: r2(s.reissueAmount),
// //         byMode: Object.fromEntries(
// //           Object.entries(s.byMode).map(([m, v]) => [
// //             m,
// //             { amount: r2(v.amount), count: v.count },
// //           ]),
// //         ),
// //       }))
// //       .sort((a, b) => b.netTotal - a.netTotal);
// //     const staffTotals = staffBreakdown.reduce(
// //       (acc, s) => ({
// //         total: acc.total + s.total,
// //         netTotal: acc.netTotal + s.netTotal,
// //         count: acc.count + s.count,
// //         reversedAmount: acc.reversedAmount + s.reversedAmount,
// //         newCards: acc.newCards + s.newCards,
// //         recharges: acc.recharges + s.recharges,
// //         reissues: acc.reissues + s.reissues,
// //       }),
// //       {
// //         total: 0,
// //         netTotal: 0,
// //         count: 0,
// //         reversedAmount: 0,
// //         newCards: 0,
// //         recharges: 0,
// //         reissues: 0,
// //       },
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
// //         reason: {
// //           [Op.and]: [
// //             { [Op.ne]: "card_issued" },
// //             { [Op.notLike]: "Direct sale%" },
// //             { [Op.notLike]: "Redeemed via prize counter%" },
// //           ],
// //         },
// //       },
// //       include: [{ model: InventoryItem, attributes: ["id", "name"] }],
// //     });

// //     const movementMap = new Map<
// //       string,
// //       { itemName: string; reason: string; changeQty: number }
// //     >();
// //     for (const m of inventoryMovements as any[]) {
// //       const itemName = m.InventoryItem?.name ?? "Unknown item";
// //       const reason = m.reason || "Adjustment";
// //       const key = `${itemName}|${reason}`;
// //       const existing = movementMap.get(key) ?? {
// //         itemName,
// //         reason,
// //         changeQty: 0,
// //       };
// //       existing.changeQty += m.changeQty;
// //       movementMap.set(key, existing);
// //     }

// //     const inventory = {
// //       ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
// //       ticketsRedeemed: {
// //         count: ticketsRedeemedCount,
// //         total: ticketsRedeemedTotal,
// //       },
// //       movements: [...movementMap.values()],
// //     };

// //     // ---------- G. Device ticket/gift stock alerts (Phase 5) ----------
// //     // NEW - a LIVE snapshot of which devices are currently at/below
// //     // their reorderLevel for ticket paper / gift stock - NOT scoped to
// //     // [start, end] like everything else in this report. "Low stock
// //     // right now" is a current-state fact (how much paper is left in
// //     // the machine today), not something that happened "during" the
// //     // EOD window - scoping it to the date range would make yesterday's
// //     // EOD show today's stock level, or hide a shortage that started
// //     // mid-range. locationScope (branch access) still applies, same as
// //     // every other section.
// //     const stockWhere: any = { tenantId };
// //     if (locationScope) stockWhere.locationId = { [Op.in]: locationScope };
// //     const allDeviceStock = await DeviceStock.findAll({
// //       where: stockWhere,
// //       include: [
// //         { model: Device, attributes: ["id", "name"] },
// //         { association: "item", attributes: ["id", "name", "category", "unit"] },
// //       ],
// //     });
// //     const deviceStockAlerts = (allDeviceStock as any[])
// //       .filter((row) => row.quantity <= row.reorderLevel)
// //       .map((row) => ({
// //         deviceId: row.deviceId,
// //         deviceName: row.Device?.name ?? "Unknown device",
// //         itemName: row.item?.name ?? "Unknown item",
// //         category: row.item?.category ?? null,
// //         unit: row.item?.unit ?? "pcs",
// //         quantity: row.quantity,
// //         reorderLevel: row.reorderLevel,
// //         outOfStock: row.quantity <= 0,
// //       }))
// //       .sort((a, b) => a.quantity - b.quantity);

// //     return {
// //       range: { start, end },
// //       financial,
// //       cardIssuance,
// //       // NEW - replaces the old label-grouped partyBookings with the
// //       // real parties table detail (see above).
// //       parties: { rows: parties, totals: partyTotals },
// //       // NEW (Phase D) - pure headcount, deliberately never folded
// //       // into any revenue figure (see the comment above where this is
// //       // computed).
// //       migrationInfo,
// //       gameReport,
// //       topGames,
// //       zeroRevenueMachines,
// //       gameCardByType,
// //       staffBreakdown,
// //       staffTotals, // NEW
// //       inventory,
// //       // NEW (Phase 5) - live low-stock alert list, see the comment
// //       // above where it's computed.
// //       deviceStockAlerts,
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
// import Party from "../db/models/party";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import Coupon from "../db/models/coupon";
// import { istStart, istEnd, istDateLabel } from "../utils/date.util";
// import DirectSale from "../db/models/directSale";
// import DirectSaleItem from "../db/models/directSaleItem";
// import PaymentSplit from "../db/models/paymentSplit";
// import { BadRequestError } from "../utils/errors/app.error";
// // NEW (Phase 5) - device-wise ticket/gift stock, for the EOD low-stock
// // alert section below. Deliberately queried inline in computeForRange()
// // rather than importing deviceStock.service.ts, to keep this file's
// // existing self-contained query pattern and avoid pulling in that
// // service's own dependencies.
// import DeviceStock from "../db/models/deviceStock";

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

// // "new_card"  = this card's FIRST (non-reversed) recharge ever.
// // "recharge"  = every later top-up on an existing card.
// type RechargeKind = "new_card" | "recharge";

// interface StaffStat {
//   cashierId: string | null;
//   cashierName: string;
//   total: number; // gross (unchanged meaning - what the old field held)
//   count: number; // gross ops (unchanged meaning)
//   netTotal: number;
//   reversedAmount: number;
//   reversedCount: number;
//   newCards: number; // net count
//   newCardAmount: number;
//   recharges: number; // net count
//   rechargeAmount: number;
//   reissues: number; // net count
//   reissueAmount: number;
//   byMode: Record<string, { amount: number; count: number }>;
// }

// interface ProductLine {
//   kind: RechargeKind;
//   packageId: string | null;
//   name: string;
//   discountPct: number;
//   customUnit: number;
//   qty: number;
//   grossAmount: number;
//   reversedQty: number;
//   reversedAmount: number;
// }

// interface DiscountRow {
//   cashierId: string | null;
//   cashierName: string;
//   discountPct: number;
//   count: number;
//   originalAmount: number;
//   discountAmount: number;
//   chargedAmount: number;
// }

// const r2 = (n: number) => Number(n.toFixed(2));

// // FIXED (Phase D1) - istStart/istEnd/istDateLabel used to be defined
// // locally in this file (and separately, slightly differently, in
// // cashDrawer.service.ts) - now a single shared module
// // (src/utils/date.util.ts), imported above, so every file agrees on
// // what "today" in IST actually means.
// function maskPhone(p?: string | null) {
//   if (!p) return null;
//   const s = String(p);
//   return `${"X".repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`;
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
//     const start = istStart(dateStr);
//     const end = istEnd(endStr ?? dateStr);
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
//         previousRangeLabel: `${istDateLabel(prev.start)} to ${istDateLabel(prev.end)}`,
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

//     // referenceId on every reversal row is "reversal-<originalTransactionId>"
//     // - the only link back to the original.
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
//         // NEW - cashier included so a reversal of an out-of-range sale
//         // can still be attributed to the right staff member by name.
//         include: [{ model: User, as: "cashier", attributes: ["id", "name"] }],
//       });
//       for (const o of fetchedOriginals) txnById.set(o.id, o);
//     }

//     // ---------- NEW: New Card vs Recharge classification ----------
//     // A recharge is "new_card" if it is at-or-before that card's first
//     // NON-reversed recharge ever (so a mistaken first recharge that was
//     // reversed and redone still counts as ONE new card, not zero).
//     // Everything later on the same card is a plain "recharge".
//     const allRecharges = [...txnById.values()].filter(
//       (t) => t.type === "recharge",
//     );
//     const kindCardIds = [
//       ...new Set(
//         allRecharges.map((t) => t.cardId).filter((id): id is string => !!id),
//       ),
//     ];
//     const firstNonReversedAt = new Map<string, number>();
//     if (kindCardIds.length > 0) {
//       const priorRows = await WalletTransaction.findAll({
//         where: {
//           tenantId,
//           type: "recharge",
//           isReversed: { [Op.not]: true },
//           cardId: { [Op.in]: kindCardIds },
//         },
//         attributes: ["cardId", "createdAt"],
//         order: [["createdAt", "ASC"]],
//       });
//       for (const r of priorRows) {
//         if (r.cardId && !firstNonReversedAt.has(r.cardId)) {
//           firstNonReversedAt.set(r.cardId, new Date(r.createdAt).getTime());
//         }
//       }
//     }
//     const kindOf = (t: WalletTransaction): RechargeKind => {
//       if (!t.cardId) return "recharge"; // no card to be "new" on
//       const first = firstNonReversedAt.get(t.cardId);
//       if (first === undefined) return "new_card";
//       return new Date(t.createdAt).getTime() <= first ? "new_card" : "recharge";
//     };

//     const kindBuckets: Record<RechargeKind, ModeBucket> = {
//       new_card: emptyBucket(),
//       recharge: emptyBucket(),
//     };
//     const kindByMode: Record<RechargeKind, Record<string, ModeBucket>> = {
//       new_card: {},
//       recharge: {},
//     };

//     // ---------- NEW: per-cashier stats ----------
//     const staffMap = new Map<string, StaffStat>();
//     const cashierNameOf = (t: WalletTransaction) =>
//       (t as any).cashier?.name ??
//       (t.cashierId ? "Staff member" : "Online / System");
//     const getStaff = (cashierId: string | null, cashierName: string) => {
//       const key = cashierId ?? "system";
//       let s = staffMap.get(key);
//       if (!s) {
//         s = {
//           cashierId,
//           cashierName,
//           total: 0,
//           count: 0,
//           netTotal: 0,
//           reversedAmount: 0,
//           reversedCount: 0,
//           newCards: 0,
//           newCardAmount: 0,
//           recharges: 0,
//           rechargeAmount: 0,
//           reissues: 0,
//           reissueAmount: 0,
//           byMode: {},
//         };
//         staffMap.set(key, s);
//       }
//       return s;
//     };
//     const addStaffMode = (
//       s: StaffStat,
//       mode: string,
//       amount: number,
//       sign: 1 | -1,
//     ) => {
//       if (!s.byMode[mode]) s.byMode[mode] = { amount: 0, count: 0 };
//       s.byMode[mode].amount += sign * amount;
//       s.byMode[mode].count += sign;
//     };

//     // ---------- NEW: product (package) breakdown, split by kind ----------
//     const productMap = new Map<string, ProductLine>();
//     const productKeyOf = (t: WalletTransaction, kind: RechargeKind) => {
//       const pct = Number(t.discountPct) || 0;
//       const pkg = t.packageId ?? null;
//       const unit = pkg ? 0 : Math.round(Number(t.amountMain));
//       return {
//         key: `${kind}|${pkg ?? "custom"}|${unit}|${pct}`,
//         pct,
//         pkg,
//         unit,
//       };
//     };
//     const getProduct = (t: WalletTransaction, kind: RechargeKind) => {
//       const { key, pct, pkg, unit } = productKeyOf(t, kind);
//       let p = productMap.get(key);
//       if (!p) {
//         p = {
//           kind,
//           packageId: pkg,
//           name: pkg ? "" : `Custom Rs. ${unit}`,
//           discountPct: pct,
//           customUnit: unit,
//           qty: 0,
//           grossAmount: 0,
//           reversedQty: 0,
//           reversedAmount: 0,
//         };
//         productMap.set(key, p);
//       }
//       return p;
//     };

//     // PASS 1 - every forward (gross) transaction.
//     for (const t of txs) {
//       const amount = Number(t.finalAmount);
//       const mode = t.paymentMode || "OTHER";

//       if (CARD_COLLECTION_TYPES.includes(t.type)) {
//         const bucket = getBucket(cardCollectionByMode, mode);
//         bucket.grossAmount += amount;
//         bucket.grossCount += 1;
//         bucket.netAmount += amount;

//         // NEW - same sale, also filed under new_card / recharge
//         const kind = kindOf(t);
//         const kb = kindBuckets[kind];
//         kb.grossAmount += amount;
//         kb.grossCount += 1;
//         kb.netAmount += amount;
//         const kbm = getBucket(kindByMode[kind], mode);
//         kbm.grossAmount += amount;
//         kbm.grossCount += 1;
//         kbm.netAmount += amount;

//         const prod = getProduct(t, kind);
//         prod.qty += 1;
//         prod.grossAmount += amount;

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

//       // NEW - cashier stats (gross side)
//       if (COLLECTION_TYPES.includes(t.type)) {
//         const s = getStaff(t.cashierId, cashierNameOf(t));
//         s.total += amount;
//         s.count += 1;
//         s.netTotal += amount;
//         addStaffMode(s, mode, amount, 1);
//         if (t.type === "recharge") {
//           if (kindOf(t) === "new_card") {
//             s.newCards += 1;
//             s.newCardAmount += amount;
//           } else {
//             s.recharges += 1;
//             s.rechargeAmount += amount;
//           }
//         } else if (t.type === "reissue_fee") {
//           s.reissues += 1;
//           s.reissueAmount += amount;
//         }
//       }

//       if (t.type === "refund") refundTotal += amount;
//       if (t.packageId && t.type === "recharge") {
//         packageSalesTotal += amount;
//         packageSalesCount += 1;
//       }
//       if (mode === "MIXED") {
//         splitTenderTotal += amount;
//         splitTenderCount += 1;
//       }
//     }

//     // Item-level lines used to build the 3 separate Direct Sale tables.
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
//         // Genuinely a GAME reversal, not a money one.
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

//         // NEW - subtract from the right new_card / recharge bucket
//         const kind = kindOf(original);
//         const kb = kindBuckets[kind];
//         kb.reversedAmount += amount;
//         kb.reversedCount += 1;
//         kb.netAmount -= amount;
//         const kbm = getBucket(kindByMode[kind], originalMode);
//         kbm.reversedAmount += amount;
//         kbm.reversedCount += 1;
//         kbm.netAmount -= amount;

//         const prod = getProduct(original, kind);
//         prod.reversedQty += 1;
//         prod.reversedAmount += amount;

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

//       // NEW - cashier stats (reversal side). Attributed to the cashier
//       // who made the ORIGINAL sale, so their net = what actually stuck.
//       if (COLLECTION_TYPES.includes(original.type)) {
//         const s = getStaff(original.cashierId, cashierNameOf(original));
//         s.reversedAmount += amount;
//         s.reversedCount += 1;
//         s.netTotal -= amount;
//         addStaffMode(s, originalMode, amount, -1);
//         if (original.type === "recharge") {
//           if (kindOf(original) === "new_card") {
//             s.newCards -= 1;
//             s.newCardAmount -= amount;
//           } else {
//             s.recharges -= 1;
//             s.rechargeAmount -= amount;
//           }
//         } else if (original.type === "reissue_fee") {
//           s.reissues -= 1;
//           s.reissueAmount -= amount;
//         }
//       }
//     }

//     // ---------- NEW: discount breakdown (who gave how much) ----------
//     // ASSUMPTION (verify once): finalAmount is the CHARGED amount (after
//     // discount), so original = charged / (1 - pct/100). Reversed sales
//     // are excluded - a voided sale's discount never really happened.
//     // FIXED (Phase D2) - this used to re-derive each sale's discount
//     // from discountPct via a formula (original = charged / (1 -
//     // pct/100)) - an INDIRECT approximation, built before coupons
//     // existed as a real, linked concept. Since Phase A,
//     // wallet_transactions.discount_amount is the exact, authoritative
//     // amount a coupon actually took off - no formula needed, no
//     // rounding drift possible. discountPct itself is kept only as a
//     // backward-compat display value (card.service.ts computes it as
//     // an equivalent percentage), never as the source of the rupee
//     // amount anymore.
//     const discountMap = new Map<string, DiscountRow>();
//     for (const t of txs) {
//       if (!COLLECTION_TYPES.includes(t.type)) continue;
//       if ((t as any).isReversed) continue;
//       const discountAmount = Number((t as any).discountAmount) || 0;
//       if (discountAmount <= 0) continue;
//       const charged = Number(t.finalAmount);
//       const original = charged + discountAmount;
//       const pct = Number(t.discountPct) || 0;
//       const key = `${t.cashierId ?? "system"}|${pct}`;
//       const row = discountMap.get(key) ?? {
//         cashierId: t.cashierId,
//         cashierName: cashierNameOf(t),
//         discountPct: pct,
//         count: 0,
//         originalAmount: 0,
//         discountAmount: 0,
//         chargedAmount: 0,
//       };
//       row.count += 1;
//       row.originalAmount += original;
//       row.discountAmount += discountAmount;
//       row.chargedAmount += charged;
//       discountMap.set(key, row);
//     }
//     const discountRows = [...discountMap.values()]
//       .map((r) => ({
//         ...r,
//         originalAmount: r2(r.originalAmount),
//         discountAmount: r2(r.discountAmount),
//         chargedAmount: r2(r.chargedAmount),
//       }))
//       .sort((a, b) => b.discountAmount - a.discountAmount);
//     const discountTotals = discountRows.reduce(
//       (acc, r) => ({
//         count: acc.count + r.count,
//         originalAmount: acc.originalAmount + r.originalAmount,
//         discountAmount: acc.discountAmount + r.discountAmount,
//         chargedAmount: acc.chargedAmount + r.chargedAmount,
//       }),
//       { count: 0, originalAmount: 0, discountAmount: 0, chargedAmount: 0 },
//     );
//     const discountTotal = discountTotals.discountAmount;
//     const discountCount = discountTotals.count;

//     // ---------- Coupon usage (Phase D2) ----------
//     // NEW - EOD never had any coupon section at all before this.
//     // Since Phase A, every discounted sale carries its coupon_id
//     // directly on the wallet_transactions row - no guessing, no
//     // matching by timestamp, just a straight read. Grouped BY COUPON
//     // (not by cashier, the way discountBreakdown above is) since
//     // "which coupon, used how many times, took off how much" is the
//     // actual question here - exactly what this tenant's coupon
//     // program is for, given discounts here only ever come from a
//     // coupon in the first place.
//     const couponTxs = txs.filter(
//       (t) => COLLECTION_TYPES.includes(t.type) && (t as any).couponId,
//     );
//     const couponIds = [
//       ...new Set(couponTxs.map((t) => (t as any).couponId as string)),
//     ];
//     const couponRecords = couponIds.length
//       ? await Coupon.findAll({
//           where: { id: { [Op.in]: couponIds }, tenantId },
//         })
//       : [];
//     const couponById = new Map(couponRecords.map((c) => [c.id, c]));

//     interface CouponUsageRow {
//       couponId: string;
//       code: string;
//       type: "percent" | "flat";
//       value: number;
//       lifetimeUsed: number;
//       usageLimit: number;
//       usesToday: number;
//       reversedToday: number;
//       discountAmount: number;
//       chargedAmount: number;
//       originalAmount: number;
//     }
//     const couponUsageMap = new Map<string, CouponUsageRow>();
//     const couponSaleRows: {
//       at: Date;
//       couponCode: string;
//       cardId: string;
//       cashierName: string;
//       originalAmount: number;
//       discountAmount: number;
//       chargedAmount: number;
//       mode: string;
//       reversed: boolean;
//     }[] = [];

//     for (const t of couponTxs) {
//       const couponId = (t as any).couponId as string;
//       const coupon = couponById.get(couponId);
//       const code = coupon?.code ?? "(deleted coupon)";
//       const discountAmount = Number((t as any).discountAmount) || 0;
//       const chargedAmount = Number(t.finalAmount);
//       const originalAmount = chargedAmount + discountAmount;

//       const row =
//         couponUsageMap.get(couponId) ??
//         ({
//           couponId,
//           code,
//           type: coupon?.type ?? "flat",
//           value: coupon ? Number(coupon.value) : 0,
//           lifetimeUsed: coupon?.usedCount ?? 0,
//           usageLimit: coupon?.usageLimit ?? 0,
//           usesToday: 0,
//           reversedToday: 0,
//           discountAmount: 0,
//           chargedAmount: 0,
//           originalAmount: 0,
//         } as CouponUsageRow);

//       if ((t as any).isReversed) {
//         row.reversedToday += 1;
//       } else {
//         row.usesToday += 1;
//         row.discountAmount += discountAmount;
//         row.chargedAmount += chargedAmount;
//         row.originalAmount += originalAmount;
//       }
//       couponUsageMap.set(couponId, row);

//       couponSaleRows.push({
//         at: t.createdAt,
//         couponCode: code,
//         cardId: t.cardId,
//         cashierName: cashierNameOf(t),
//         originalAmount,
//         discountAmount,
//         chargedAmount,
//         mode: t.paymentMode || "OTHER",
//         reversed: !!(t as any).isReversed,
//       });
//     }

//     const couponUsageRows = [...couponUsageMap.values()]
//       .map((r) => ({
//         ...r,
//         discountAmount: r2(r.discountAmount),
//         chargedAmount: r2(r.chargedAmount),
//         originalAmount: r2(r.originalAmount),
//       }))
//       .sort((a, b) => b.discountAmount - a.discountAmount);

//     couponSaleRows.sort((a, b) => b.at.getTime() - a.at.getTime());

//     const couponUsage = {
//       hasCoupons: couponUsageRows.length > 0,
//       totals: {
//         discountedSales: couponTxs.filter((t) => !(t as any).isReversed).length,
//         reversedSales: couponTxs.filter((t) => (t as any).isReversed).length,
//         discountAmount: r2(
//           couponUsageRows.reduce((s, r) => s + r.discountAmount, 0),
//         ),
//         chargedAmount: r2(
//           couponUsageRows.reduce((s, r) => s + r.chargedAmount, 0),
//         ),
//         originalAmount: r2(
//           couponUsageRows.reduce((s, r) => s + r.originalAmount, 0),
//         ),
//       },
//       byCoupon: couponUsageRows,
//       rows: couponSaleRows,
//     };

//     // ---------- Migrated-customer count (Phase D, info only) ----------
//     // NEW - migration_credit is deliberately NOT in COLLECTION_TYPES
//     // (confirmed above - it never has been), so a migrated customer's
//     // opening balance has never counted as revenue anywhere in this
//     // file. This is a pure headcount, kept completely separate from
//     // every financial figure: how many customers were migrated inside
//     // today's window, and - since "how many have we migrated in
//     // total, ever" is also useful to know without maintaining a
//     // separate running counter anywhere - a lifetime count too,
//     // computed fresh each time by counting the real rows rather than
//     // trusting a number that could drift out of sync. One cheap
//     // COUNT query, not a per-row fetch.
//     const migratedToday = txs.filter(
//       (t) => t.type === "migration_credit",
//     ).length;
//     const migratedAllTime = await WalletTransaction.count({
//       where: { tenantId, type: "migration_credit", ...locWhere },
//     });
//     const migrationInfo = { migratedToday, migratedAllTime };

//     // Pulls in the Direct Sale table (inventory + redemption sales).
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

//     // NEW - split ("MIXED") payments, broken down by the real tender.
//     // byMode above still shows one "MIXED" row exactly as before (totals
//     // are untouched); this is an ADDITIONAL breakdown read from the
//     // payment_splits table, which was already being written on every
//     // split sale but never surfaced in the EOD report.
//     type SplitAmt = { amount: number; count: number };
//     const emptySplit = (): Record<"CASH" | "UPI" | "CARD", SplitAmt> => ({
//       CASH: { amount: 0, count: 0 },
//       UPI: { amount: 0, count: 0 },
//       CARD: { amount: 0, count: 0 },
//     });
//     const splitCard = emptySplit();
//     const splitDirect = emptySplit();
//     const splitRows: {
//       id: string;
//       source: "card_collection" | "direct_sale";
//       time: Date;
//       cashierName: string | null;
//       total: number;
//       parts: { mode: string; amount: number }[];
//       unallocated: number;
//     }[] = [];

//     const mixedWallet = txs.filter(
//       (t) =>
//         t.paymentMode === "MIXED" &&
//         !(t as any).isReversed &&
//         (CARD_COLLECTION_TYPES.includes(t.type) ||
//           DIRECT_SALE_TYPES.includes(t.type)),
//     );
//     const mixedSales = productDirectSales.filter(
//       (s) => s.paymentMode === "MIXED",
//     );
//     const mixedIds = [
//       ...mixedWallet.map((t) => t.id),
//       ...mixedSales.map((s) => s.id),
//     ];
//     const splitsByTxn = new Map<string, { mode: string; amount: number }[]>();
//     if (mixedIds.length > 0) {
//       const splitRowsDb = await PaymentSplit.findAll({
//         where: { tenantId, transactionId: { [Op.in]: mixedIds } },
//       });
//       for (const r of splitRowsDb) {
//         const list = splitsByTxn.get(r.transactionId) ?? [];
//         list.push({ mode: r.paymentMode, amount: Number(r.amount) });
//         splitsByTxn.set(r.transactionId, list);
//       }
//     }
//     const addSplit = (
//       target: Record<"CASH" | "UPI" | "CARD", SplitAmt>,
//       id: string,
//       source: "card_collection" | "direct_sale",
//       time: Date,
//       cashierName: string | null,
//       total: number,
//     ) => {
//       const parts = splitsByTxn.get(id) ?? [];
//       let allocated = 0;
//       for (const p of parts) {
//         const m = p.mode as "CASH" | "UPI" | "CARD";
//         if (!target[m]) continue;
//         target[m].amount += p.amount;
//         target[m].count += 1;
//         allocated += p.amount;
//       }
//       splitRows.push({
//         id,
//         source,
//         time,
//         cashierName,
//         total,
//         parts,
//         unallocated: Number((total - allocated).toFixed(2)),
//       });
//     };
//     for (const t of mixedWallet) {
//       const isCard = CARD_COLLECTION_TYPES.includes(t.type);
//       addSplit(
//         isCard ? splitCard : splitDirect,
//         t.id,
//         isCard ? "card_collection" : "direct_sale",
//         t.createdAt,
//         cashierNameOf(t),
//         Number(t.finalAmount),
//       );
//     }
//     for (const s of mixedSales) {
//       addSplit(
//         splitDirect,
//         s.id,
//         "direct_sale",
//         s.createdAt,
//         null,
//         Number(s.totalAmount),
//       );
//     }
//     splitRows.sort((a, b) => +new Date(b.time) - +new Date(a.time));

//     const mergeModeTables = (
//       a: Record<string, ModeBucket>,
//       b: Record<string, ModeBucket>,
//     ): Record<string, ModeBucket> => {
//       const out: Record<string, ModeBucket> = {};
//       for (const tbl of [a, b]) {
//         for (const [m, v] of Object.entries(tbl)) {
//           const o = out[m] ?? emptyBucket();
//           o.grossAmount += v.grossAmount;
//           o.grossCount += v.grossCount;
//           o.reversedAmount += v.reversedAmount;
//           o.reversedCount += v.reversedCount;
//           o.netAmount += v.netAmount;
//           out[m] = o;
//         }
//       }
//       return out;
//     };
//     const buildTrueByMode = (
//       table: Record<string, ModeBucket>,
//       split: Record<"CASH" | "UPI" | "CARD", SplitAmt>,
//     ) => {
//       const direct = (m: string) => table[m]?.netAmount ?? 0;
//       const mixedNet = table.MIXED?.netAmount ?? 0;
//       const splitSum = split.CASH.amount + split.UPI.amount + split.CARD.amount;
//       const other = Object.entries(table)
//         .filter(([m]) => !["CASH", "UPI", "CARD", "MIXED"].includes(m))
//         .reduce((s, [, v]) => s + v.netAmount, 0);
//       return {
//         CASH: r2(direct("CASH") + split.CASH.amount),
//         UPI: r2(direct("UPI") + split.UPI.amount),
//         CARD: r2(direct("CARD") + split.CARD.amount),
//         other: r2(other),
//         unallocated: r2(mixedNet - splitSum),
//         fromSplit: {
//           CASH: r2(split.CASH.amount),
//           UPI: r2(split.UPI.amount),
//           CARD: r2(split.CARD.amount),
//         },
//         total: r2(Object.values(table).reduce((s, v) => s + v.netAmount, 0)),
//       };
//     };
//     directSaleLines.sort((a, b) => b.amount - a.amount);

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

//     // ---------- Party revenue ----------
//     // NEW - every booking in this system IS a party (birthday,
//     // anniversary, corporate event, reunion, get-together, or
//     // other - there's no other use of the bookings table), so every
//     // booking_payments row collected inside this window is genuinely
//     // party revenue. This is deliberately a SEPARATE question from
//     // "which parties were CREATED today" (the `parties` section
//     // further down): an advance collected today might be for a party
//     // happening next month, and a party being set up today might
//     // have had its advance collected weeks earlier. Confirmed before
//     // this change: booking_payments was never read anywhere in this
//     // file, so this money was entirely absent from Total Collection
//     // regardless of payment mode - not just a cash-drawer gap, an
//     // EOD-report gap.
//     const bookingPayments = await BookingPayment.findAll({
//       where: { tenantId, createdAt: { [Op.between]: [start, end] } },
//       include: [
//         {
//           model: Booking,
//           // FIXED - added "status". party.service.ts's voidParty can
//           // now cancel a walk-in party's auto-created booking when
//           // the party itself is voided (and reverse its cash-drawer
//           // impact via cashDrawerService.reverseMovementsForSource) -
//           // but this query used to have no way to even SEE that the
//           // booking got cancelled, so a voided party's money kept
//           // counting as real revenue here forever. status is what
//           // the net-vs-reversed split just below actually checks.
//           attributes: ["id", "locationId", "status"],
//           required: true,
//           where: locationScope
//             ? { locationId: { [Op.in]: locationScope } }
//             : {},
//         },
//       ],
//     });
//     const partyRevenueByTender: Record<
//       string,
//       { amount: number; count: number }
//     > = {};
//     let partyRevenueGrossTotal = 0;
//     let partyRevenueReversedTotal = 0;
//     let partyRevenueReversedCount = 0;
//     for (const p of bookingPayments) {
//       const amount = Number(p.amount);
//       partyRevenueGrossTotal += amount;

//       // FIXED - a booking that's since been CANCELLED (today, that
//       // only ever happens via voidParty auto-cancelling the walk-in
//       // booking it created for a now-voided party) used to still
//       // count its payment as real revenue here forever - the exact
//       // "I voided the party but the money never left EOD" gap. Same
//       // gross/reversed/net split cardCollection already uses
//       // elsewhere in this file: excluded from the NET total (its
//       // cash-drawer impact is reversed too - see
//       // cashDrawerService.reverseMovementsForSource), but tracked
//       // separately so a voided party's money is visibly accounted
//       // for, not silently vanished.
//       if ((p as any).Booking?.status === "cancelled") {
//         partyRevenueReversedTotal += amount;
//         partyRevenueReversedCount += 1;
//         continue;
//       }

//       const tender = p.tender;
//       if (!partyRevenueByTender[tender]) {
//         partyRevenueByTender[tender] = { amount: 0, count: 0 };
//       }
//       partyRevenueByTender[tender].amount += amount;
//       partyRevenueByTender[tender].count += 1;
//     }
//     const partyRevenueNetTotal =
//       partyRevenueGrossTotal - partyRevenueReversedTotal;
//     const partyRevenue = {
//       // NET figures - same field names (total/count) the frontend
//       // (EODFinancialSummary.jsx) and the PDF builders already read,
//       // now correctly excluding voided/cancelled bookings' payments.
//       total: r2(partyRevenueNetTotal),
//       count: bookingPayments.length - partyRevenueReversedCount,
//       byTender: partyRevenueByTender,
//       // NEW - transparency on what got excluded and why, same spirit
//       // as moneySaleReversedTotal/Count elsewhere in this report.
//       grossTotal: r2(partyRevenueGrossTotal),
//       reversedTotal: r2(partyRevenueReversedTotal),
//       reversedCount: partyRevenueReversedCount,
//     };

//     // FIXED - party revenue now genuinely counted in Total Collection,
//     // same as card collection and direct sale always were.
//     // totalCollection (the GROSS hero figure) uses the gross total;
//     // netTotalCollection uses partyRevenue.total, which is now the
//     // NET-of-reversal figure (see above) - no longer always equal to
//     // gross, now that a voided party's auto-booking can actually
//     // reverse its payment.
//     const totalCollection = grossTotalCollection + partyRevenue.grossTotal;
//     const netTotalCollection =
//       cardCollectionTotal + directSaleTotal + partyRevenue.total;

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

//     // NEW - finalize the product lines (names resolved now that the
//     // package lookup above has run).
//     const productLines = [...productMap.values()]
//       .map((p) => {
//         const netQty = p.qty - p.reversedQty;
//         const netAmount = p.grossAmount - p.reversedAmount;
//         const unitAmount =
//           p.packageId === null
//             ? p.customUnit
//             : p.qty > 0
//               ? r2(p.grossAmount / p.qty)
//               : 0;
//         return {
//           kind: p.kind,
//           packageId: p.packageId,
//           name: p.packageId
//             ? (packageNameById.get(p.packageId) ?? "Unknown package")
//             : p.name,
//           discountPct: p.discountPct,
//           unitAmount,
//           qty: p.qty,
//           reversedQty: p.reversedQty,
//           netQty,
//           grossAmount: r2(p.grossAmount),
//           reversedAmount: r2(p.reversedAmount),
//           netAmount: r2(netAmount),
//         };
//       })
//       .sort((a, b) =>
//         a.kind === b.kind
//           ? b.netAmount - a.netAmount
//           : a.kind === "new_card"
//             ? -1
//             : 1,
//       );
//     const productTotals = (kind: RechargeKind) => {
//       const rows = productLines.filter((l) => l.kind === kind);
//       return {
//         qty: rows.reduce((s, l) => s + l.netQty, 0),
//         amount: r2(rows.reduce((s, l) => s + l.netAmount, 0)),
//       };
//     };

//     const withNetCount = (b: ModeBucket) => ({
//       ...b,
//       netCount: b.grossCount - b.reversedCount,
//     });
//     const kindShare = (b: ModeBucket) =>
//       cardCollectionTotal > 0
//         ? Number(((b.netAmount / cardCollectionTotal) * 100).toFixed(1))
//         : 0;

//     const financial = {
//       cardCollection: {
//         byMode: cardCollectionByMode,
//         total: cardCollectionTotal,
//         grossTotal: cardCollectionGrossTotal,
//         // NEW - New Card Issue vs Recharge (same money as byMode above,
//         // just sliced by kind - the two always add up to the same total)
//         byKind: {
//           newCard: {
//             ...withNetCount(kindBuckets.new_card),
//             sharePct: kindShare(kindBuckets.new_card),
//           },
//           recharge: {
//             ...withNetCount(kindBuckets.recharge),
//             sharePct: kindShare(kindBuckets.recharge),
//           },
//         },
//         byKindAndMode: {
//           newCard: kindByMode.new_card,
//           recharge: kindByMode.recharge,
//         },
//       },
//       directSale: {
//         byMode: directSaleByMode,
//         total: directSaleTotal,
//         grossTotal: directSaleGrossTotal,
//         lineItems: directSaleLines,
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
//       // NEW - product-wise qty, split New Card Issue / Recharge
//       productBreakdown: {
//         lines: productLines,
//         totals: {
//           newCard: productTotals("new_card"),
//           recharge: productTotals("recharge"),
//         },
//       },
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
//       // Same shape as before - now derived from discountBreakdown below
//       // so the two numbers can never disagree.
//       discounts: {
//         total: r2(discountTotal),
//         count: discountCount,
//       },
//       // NEW - empty rows when no discount was given that day (the PDF /
//       // email / UI hide this whole section when hasDiscounts is false)
//       discountBreakdown: {
//         hasDiscounts: discountRows.length > 0,
//         rows: discountRows,
//         totals: {
//           count: discountTotals.count,
//           originalAmount: r2(discountTotals.originalAmount),
//           discountAmount: r2(discountTotals.discountAmount),
//           chargedAmount: r2(discountTotals.chargedAmount),
//         },
//       },
//       // NEW (Phase D2) - which coupons were used, how many times, and
//       // how much they took off - genuinely new, EOD had no coupon
//       // section at all before this.
//       couponUsage,
//       packageSales: { total: packageSalesTotal, count: packageSalesCount },
//       splitTender: { total: splitTenderTotal, count: splitTenderCount },
//       // NEW - what each split payment really was (Cash / UPI / Card),
//       // plus the cash that should physically be in the drawer.
//       splitBreakdown: {
//         cardCollection: splitCard,
//         directSale: splitDirect,
//         combined: {
//           CASH: {
//             amount: r2(splitCard.CASH.amount + splitDirect.CASH.amount),
//             count: splitCard.CASH.count + splitDirect.CASH.count,
//           },
//           UPI: {
//             amount: r2(splitCard.UPI.amount + splitDirect.UPI.amount),
//             count: splitCard.UPI.count + splitDirect.UPI.count,
//           },
//           CARD: {
//             amount: r2(splitCard.CARD.amount + splitDirect.CARD.amount),
//             count: splitCard.CARD.count + splitDirect.CARD.count,
//           },
//         },
//         rows: splitRows,
//       },
//       // NEW - "true" totals: every split payment dealt out into the
//       // mode it was actually paid in, so Cash / UPI / Card here are the
//       // real money by tender (e.g. Cash 20,000 + 600 from a split =
//       // 20,600). Cash + UPI + Card + other + unallocated === total.
//       trueByMode: {
//         cardCollection: buildTrueByMode(cardCollectionByMode, splitCard),
//         directSale: buildTrueByMode(directSaleByMode, splitDirect),
//         combined: buildTrueByMode(
//           mergeModeTables(cardCollectionByMode, directSaleByMode),
//           {
//             CASH: {
//               amount: splitCard.CASH.amount + splitDirect.CASH.amount,
//               count: splitCard.CASH.count + splitDirect.CASH.count,
//             },
//             UPI: {
//               amount: splitCard.UPI.amount + splitDirect.UPI.amount,
//               count: splitCard.UPI.count + splitDirect.UPI.count,
//             },
//             CARD: {
//               amount: splitCard.CARD.amount + splitDirect.CARD.amount,
//               count: splitCard.CARD.count + splitDirect.CARD.count,
//             },
//           },
//         ),
//       },
//       cashInHand: {
//         pureCash: r2(
//           (cardCollectionByMode.CASH?.netAmount ?? 0) +
//             (directSaleByMode.CASH?.netAmount ?? 0),
//         ),
//         cashFromSplit: r2(splitCard.CASH.amount + splitDirect.CASH.amount),
//         total: r2(
//           (cardCollectionByMode.CASH?.netAmount ?? 0) +
//             (directSaleByMode.CASH?.netAmount ?? 0) +
//             splitCard.CASH.amount +
//             splitDirect.CASH.amount,
//         ),
//       },
//       // NEW - money collected via booking_payments in this window
//       // (party advances/balances) - now actually part of Total
//       // Collection, see the comment above where totalCollection is
//       // computed.
//       partyRevenue,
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

//     // NEW - card replacement list, built from reissue_fee transactions.
//     // Customers are loaded WITHOUT an attribute list on purpose: if a
//     // column is named differently than expected, we get undefined
//     // instead of a SQL error that would take the whole report down.
//     const reissueTxs = txs.filter((t) => t.type === "reissue_fee");
//     const replacementCustomerIds = [
//       ...new Set(
//         reissueTxs
//           .map((t) => (t.cardId ? customerIdByCard.get(t.cardId) : undefined))
//           .filter((id): id is string => !!id),
//       ),
//     ];
//     const replacementCustomers = replacementCustomerIds.length
//       ? await Customer.findAll({
//           where: { id: replacementCustomerIds, tenantId },
//         })
//       : [];
//     const customerById = new Map(
//       replacementCustomers.map((c) => [c.id, c as any]),
//     );
//     const cardReplacements = reissueTxs
//       .map((t) => {
//         const custId = t.cardId ? customerIdByCard.get(t.cardId) : undefined;
//         const cust = custId ? customerById.get(custId) : undefined;
//         return {
//           at: t.createdAt,
//           cardRef: t.cardId ? String(t.cardId).slice(0, 8).toUpperCase() : "—",
//           customerName: cust?.name ?? "—",
//           customerPhoneMasked: maskPhone(cust?.phone),
//           processedBy: cashierNameOf(t),
//           mode: t.paymentMode || "OTHER",
//           fee: Number(t.finalAmount),
//           reversed: !!(t as any).isReversed,
//         };
//       })
//       .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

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
//       cardReplacements, // NEW
//     };

//     // ---------- Parties created in this window ----------
//     // FIXED - this used to just group party_card_assignments rows by
//     // their free-text partyLabel and count them - "how many cards for
//     // a label spelled exactly this way", nothing about which package,
//     // what it cost, or whether a discount was given. Now reads the
//     // real parties table directly (see party.service.ts /
//     // 20261004180000-create-parties.ts) for the actual record: label,
//     // category (birthday/anniversary/corporate/reunion/get-together/
//     // other - not just birthdays), package used, card count, list
//     // price, discount (amount AND %, with the reason a manager had to
//     // give for it), and the final agreed total. A party's own
//     // card_count/list_total/discount_amount/final_total are frozen at
//     // creation and read from the parties row itself, never re-derived
//     // by counting live cards.party_id links - so these numbers stay
//     // exactly right even after every one of a party's physical cards
//     // is later decommissioned and reused for something else entirely
//     // (confirmed directly against a real database before relying on
//     // this).
//     const partyWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [start, end] },
//     };
//     if (locationScope) partyWhere.locationId = { [Op.in]: locationScope };
//     const partyRows = await Party.findAll({
//       where: partyWhere,
//       include: [
//         { model: Package, attributes: ["id", "name"] },
//         { model: User, as: "creator", attributes: ["id", "name"] },
//       ],
//       order: [["createdAt", "DESC"]],
//     });
//     const parties = partyRows.map((p: any) => {
//       const listTotal = Number(p.listTotal);
//       const discountAmount = Number(p.discountAmount);
//       const discountPct =
//         listTotal > 0
//           ? Number(((discountAmount / listTotal) * 100).toFixed(2))
//           : 0;
//       return {
//         id: p.id,
//         label: p.label,
//         category: p.category,
//         packageName: p.Package?.name ?? null,
//         cardCount: p.cardCount,
//         unitPrice: Number(p.unitPrice),
//         listTotal,
//         discountAmount,
//         discountPct,
//         discountReason: p.discountReason,
//         finalTotal: Number(p.finalTotal),
//         createdByName: p.creator?.name ?? "—",
//         status: p.status,
//         // NEW - no cap was put on how much a manager can discount a
//         // party (the earlier agreed rule), but anything over 25%
//         // surfaces loudly right here instead of quietly blending in
//         // with everything else, so a super admin reviewing the day
//         // actually sees it.
//         highDiscount: discountPct > 25,
//       };
//     });
//     const activeParties = parties.filter((p) => p.status === "active");
//     const partyTotals = {
//       count: activeParties.length,
//       totalCards: activeParties.reduce((s, p) => s + p.cardCount, 0),
//       totalListValue: r2(activeParties.reduce((s, p) => s + p.listTotal, 0)),
//       totalDiscount: r2(
//         activeParties.reduce((s, p) => s + p.discountAmount, 0),
//       ),
//       totalFinalValue: r2(activeParties.reduce((s, p) => s + p.finalTotal, 0)),
//       highDiscountCount: activeParties.filter((p) => p.highDiscount).length,
//       voidedCount: parties.length - activeParties.length,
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
//     // `total` and `count` keep their old meaning (gross) so existing
//     // consumers don't break; everything else is new.
//     const staffBreakdown = [...staffMap.values()]
//       .map((s) => ({
//         cashierId: s.cashierId,
//         cashierName: s.cashierName,
//         total: r2(s.total),
//         count: s.count,
//         netTotal: r2(s.netTotal),
//         reversedAmount: r2(s.reversedAmount),
//         reversedCount: s.reversedCount,
//         newCards: s.newCards,
//         newCardAmount: r2(s.newCardAmount),
//         recharges: s.recharges,
//         rechargeAmount: r2(s.rechargeAmount),
//         reissues: s.reissues,
//         reissueAmount: r2(s.reissueAmount),
//         byMode: Object.fromEntries(
//           Object.entries(s.byMode).map(([m, v]) => [
//             m,
//             { amount: r2(v.amount), count: v.count },
//           ]),
//         ),
//       }))
//       .sort((a, b) => b.netTotal - a.netTotal);
//     const staffTotals = staffBreakdown.reduce(
//       (acc, s) => ({
//         total: acc.total + s.total,
//         netTotal: acc.netTotal + s.netTotal,
//         count: acc.count + s.count,
//         reversedAmount: acc.reversedAmount + s.reversedAmount,
//         newCards: acc.newCards + s.newCards,
//         recharges: acc.recharges + s.recharges,
//         reissues: acc.reissues + s.reissues,
//       }),
//       {
//         total: 0,
//         netTotal: 0,
//         count: 0,
//         reversedAmount: 0,
//         newCards: 0,
//         recharges: 0,
//         reissues: 0,
//       },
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
//         reason: {
//           [Op.and]: [
//             { [Op.ne]: "card_issued" },
//             { [Op.notLike]: "Direct sale%" },
//             { [Op.notLike]: "Redeemed via prize counter%" },
//           ],
//         },
//       },
//       include: [{ model: InventoryItem, attributes: ["id", "name"] }],
//     });

//     const movementMap = new Map<
//       string,
//       { itemName: string; reason: string; changeQty: number }
//     >();
//     for (const m of inventoryMovements as any[]) {
//       const itemName = m.InventoryItem?.name ?? "Unknown item";
//       const reason = m.reason || "Adjustment";
//       const key = `${itemName}|${reason}`;
//       const existing = movementMap.get(key) ?? {
//         itemName,
//         reason,
//         changeQty: 0,
//       };
//       existing.changeQty += m.changeQty;
//       movementMap.set(key, existing);
//     }

//     const inventory = {
//       ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
//       ticketsRedeemed: {
//         count: ticketsRedeemedCount,
//         total: ticketsRedeemedTotal,
//       },
//       movements: [...movementMap.values()],
//     };

//     // ---------- G. Device ticket/gift stock alerts (Phase 5) ----------
//     // NEW - a LIVE snapshot of which devices are currently at/below
//     // their reorderLevel for ticket paper / gift stock - NOT scoped to
//     // [start, end] like everything else in this report. "Low stock
//     // right now" is a current-state fact (how much paper is left in
//     // the machine today), not something that happened "during" the
//     // EOD window - scoping it to the date range would make yesterday's
//     // EOD show today's stock level, or hide a shortage that started
//     // mid-range. locationScope (branch access) still applies, same as
//     // every other section.
//     const stockWhere: any = { tenantId };
//     if (locationScope) stockWhere.locationId = { [Op.in]: locationScope };
//     const allDeviceStock = await DeviceStock.findAll({
//       where: stockWhere,
//       include: [
//         { model: Device, attributes: ["id", "name"] },
//         { association: "item", attributes: ["id", "name", "category", "unit"] },
//       ],
//     });
//     const deviceStockAlerts = (allDeviceStock as any[])
//       .filter((row) => row.quantity <= row.reorderLevel)
//       .map((row) => ({
//         deviceId: row.deviceId,
//         deviceName: row.Device?.name ?? "Unknown device",
//         itemName: row.item?.name ?? "Unknown item",
//         category: row.item?.category ?? null,
//         unit: row.item?.unit ?? "pcs",
//         quantity: row.quantity,
//         reorderLevel: row.reorderLevel,
//         outOfStock: row.quantity <= 0,
//       }))
//       .sort((a, b) => a.quantity - b.quantity);

//     return {
//       range: { start, end },
//       financial,
//       cardIssuance,
//       // NEW - replaces the old label-grouped partyBookings with the
//       // real parties table detail (see above).
//       parties: { rows: parties, totals: partyTotals },
//       // NEW (Phase D) - pure headcount, deliberately never folded
//       // into any revenue figure (see the comment above where this is
//       // computed).
//       migrationInfo,
//       gameReport,
//       topGames,
//       zeroRevenueMachines,
//       gameCardByType,
//       staffBreakdown,
//       staffTotals, // NEW
//       inventory,
//       // NEW (Phase 5) - live low-stock alert list, see the comment
//       // above where it's computed.
//       deviceStockAlerts,
//     };
//   }
// }
// // hello
// export default new EodService();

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
// import Party from "../db/models/party";
// import Booking from "../db/models/booking";
// import BookingPayment from "../db/models/bookingPayment";
// import Coupon from "../db/models/coupon";
// import { istStart, istEnd, istDateLabel } from "../utils/date.util";
// import DirectSale from "../db/models/directSale";
// import DirectSaleItem from "../db/models/directSaleItem";
// import { BadRequestError } from "../utils/errors/app.error";
// // NEW (Phase 5) - device-wise ticket/gift stock, for the EOD low-stock
// // alert section below. Deliberately queried inline in computeForRange()
// // rather than importing deviceStock.service.ts, to keep this file's
// // existing self-contained query pattern and avoid pulling in that
// // service's own dependencies.
// import DeviceStock from "../db/models/deviceStock";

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

// // "new_card"  = this card's FIRST (non-reversed) recharge ever.
// // "recharge"  = every later top-up on an existing card.
// type RechargeKind = "new_card" | "recharge";

// interface StaffStat {
//   cashierId: string | null;
//   cashierName: string;
//   total: number; // gross (unchanged meaning - what the old field held)
//   count: number; // gross ops (unchanged meaning)
//   netTotal: number;
//   reversedAmount: number;
//   reversedCount: number;
//   newCards: number; // net count
//   newCardAmount: number;
//   recharges: number; // net count
//   rechargeAmount: number;
//   reissues: number; // net count
//   reissueAmount: number;
//   byMode: Record<string, { amount: number; count: number }>;
// }

// interface ProductLine {
//   kind: RechargeKind;
//   packageId: string | null;
//   name: string;
//   discountPct: number;
//   customUnit: number;
//   qty: number;
//   grossAmount: number;
//   reversedQty: number;
//   reversedAmount: number;
// }

// interface DiscountRow {
//   cashierId: string | null;
//   cashierName: string;
//   discountPct: number;
//   count: number;
//   originalAmount: number;
//   discountAmount: number;
//   chargedAmount: number;
// }

// const r2 = (n: number) => Number(n.toFixed(2));

// // FIXED (Phase D1) - istStart/istEnd/istDateLabel used to be defined
// // locally in this file (and separately, slightly differently, in
// // cashDrawer.service.ts) - now a single shared module
// // (src/utils/date.util.ts), imported above, so every file agrees on
// // what "today" in IST actually means.
// function maskPhone(p?: string | null) {
//   if (!p) return null;
//   const s = String(p);
//   return `${"X".repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`;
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
//     const start = istStart(dateStr);
//     const end = istEnd(endStr ?? dateStr);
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
//         previousRangeLabel: `${istDateLabel(prev.start)} to ${istDateLabel(prev.end)}`,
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

//     // referenceId on every reversal row is "reversal-<originalTransactionId>"
//     // - the only link back to the original.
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
//         // NEW - cashier included so a reversal of an out-of-range sale
//         // can still be attributed to the right staff member by name.
//         include: [{ model: User, as: "cashier", attributes: ["id", "name"] }],
//       });
//       for (const o of fetchedOriginals) txnById.set(o.id, o);
//     }

//     // ---------- NEW: New Card vs Recharge classification ----------
//     // A recharge is "new_card" if it is at-or-before that card's first
//     // NON-reversed recharge ever (so a mistaken first recharge that was
//     // reversed and redone still counts as ONE new card, not zero).
//     // Everything later on the same card is a plain "recharge".
//     const allRecharges = [...txnById.values()].filter(
//       (t) => t.type === "recharge",
//     );
//     const kindCardIds = [
//       ...new Set(
//         allRecharges.map((t) => t.cardId).filter((id): id is string => !!id),
//       ),
//     ];
//     const firstNonReversedAt = new Map<string, number>();
//     if (kindCardIds.length > 0) {
//       const priorRows = await WalletTransaction.findAll({
//         where: {
//           tenantId,
//           type: "recharge",
//           isReversed: { [Op.not]: true },
//           cardId: { [Op.in]: kindCardIds },
//         },
//         attributes: ["cardId", "createdAt"],
//         order: [["createdAt", "ASC"]],
//       });
//       for (const r of priorRows) {
//         if (r.cardId && !firstNonReversedAt.has(r.cardId)) {
//           firstNonReversedAt.set(r.cardId, new Date(r.createdAt).getTime());
//         }
//       }
//     }
//     const kindOf = (t: WalletTransaction): RechargeKind => {
//       if (!t.cardId) return "recharge"; // no card to be "new" on
//       const first = firstNonReversedAt.get(t.cardId);
//       if (first === undefined) return "new_card";
//       return new Date(t.createdAt).getTime() <= first ? "new_card" : "recharge";
//     };

//     const kindBuckets: Record<RechargeKind, ModeBucket> = {
//       new_card: emptyBucket(),
//       recharge: emptyBucket(),
//     };
//     const kindByMode: Record<RechargeKind, Record<string, ModeBucket>> = {
//       new_card: {},
//       recharge: {},
//     };

//     // ---------- NEW: per-cashier stats ----------
//     const staffMap = new Map<string, StaffStat>();
//     const cashierNameOf = (t: WalletTransaction) =>
//       (t as any).cashier?.name ??
//       (t.cashierId ? "Staff member" : "Online / System");
//     const getStaff = (cashierId: string | null, cashierName: string) => {
//       const key = cashierId ?? "system";
//       let s = staffMap.get(key);
//       if (!s) {
//         s = {
//           cashierId,
//           cashierName,
//           total: 0,
//           count: 0,
//           netTotal: 0,
//           reversedAmount: 0,
//           reversedCount: 0,
//           newCards: 0,
//           newCardAmount: 0,
//           recharges: 0,
//           rechargeAmount: 0,
//           reissues: 0,
//           reissueAmount: 0,
//           byMode: {},
//         };
//         staffMap.set(key, s);
//       }
//       return s;
//     };
//     const addStaffMode = (
//       s: StaffStat,
//       mode: string,
//       amount: number,
//       sign: 1 | -1,
//     ) => {
//       if (!s.byMode[mode]) s.byMode[mode] = { amount: 0, count: 0 };
//       s.byMode[mode].amount += sign * amount;
//       s.byMode[mode].count += sign;
//     };

//     // ---------- NEW: product (package) breakdown, split by kind ----------
//     const productMap = new Map<string, ProductLine>();
//     const productKeyOf = (t: WalletTransaction, kind: RechargeKind) => {
//       const pct = Number(t.discountPct) || 0;
//       const pkg = t.packageId ?? null;
//       const unit = pkg ? 0 : Math.round(Number(t.amountMain));
//       return {
//         key: `${kind}|${pkg ?? "custom"}|${unit}|${pct}`,
//         pct,
//         pkg,
//         unit,
//       };
//     };
//     const getProduct = (t: WalletTransaction, kind: RechargeKind) => {
//       const { key, pct, pkg, unit } = productKeyOf(t, kind);
//       let p = productMap.get(key);
//       if (!p) {
//         p = {
//           kind,
//           packageId: pkg,
//           name: pkg ? "" : `Custom Rs. ${unit}`,
//           discountPct: pct,
//           customUnit: unit,
//           qty: 0,
//           grossAmount: 0,
//           reversedQty: 0,
//           reversedAmount: 0,
//         };
//         productMap.set(key, p);
//       }
//       return p;
//     };

//     // PASS 1 - every forward (gross) transaction.
//     for (const t of txs) {
//       const amount = Number(t.finalAmount);
//       const mode = t.paymentMode || "OTHER";

//       if (CARD_COLLECTION_TYPES.includes(t.type)) {
//         const bucket = getBucket(cardCollectionByMode, mode);
//         bucket.grossAmount += amount;
//         bucket.grossCount += 1;
//         bucket.netAmount += amount;

//         // NEW - same sale, also filed under new_card / recharge
//         const kind = kindOf(t);
//         const kb = kindBuckets[kind];
//         kb.grossAmount += amount;
//         kb.grossCount += 1;
//         kb.netAmount += amount;
//         const kbm = getBucket(kindByMode[kind], mode);
//         kbm.grossAmount += amount;
//         kbm.grossCount += 1;
//         kbm.netAmount += amount;

//         const prod = getProduct(t, kind);
//         prod.qty += 1;
//         prod.grossAmount += amount;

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

//       // NEW - cashier stats (gross side)
//       if (COLLECTION_TYPES.includes(t.type)) {
//         const s = getStaff(t.cashierId, cashierNameOf(t));
//         s.total += amount;
//         s.count += 1;
//         s.netTotal += amount;
//         addStaffMode(s, mode, amount, 1);
//         if (t.type === "recharge") {
//           if (kindOf(t) === "new_card") {
//             s.newCards += 1;
//             s.newCardAmount += amount;
//           } else {
//             s.recharges += 1;
//             s.rechargeAmount += amount;
//           }
//         } else if (t.type === "reissue_fee") {
//           s.reissues += 1;
//           s.reissueAmount += amount;
//         }
//       }

//       if (t.type === "refund") refundTotal += amount;
//       if (t.packageId && t.type === "recharge") {
//         packageSalesTotal += amount;
//         packageSalesCount += 1;
//       }
//       if (mode === "MIXED") {
//         splitTenderTotal += amount;
//         splitTenderCount += 1;
//       }
//     }

//     // Item-level lines used to build the 3 separate Direct Sale tables.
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
//         // Genuinely a GAME reversal, not a money one.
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

//         // NEW - subtract from the right new_card / recharge bucket
//         const kind = kindOf(original);
//         const kb = kindBuckets[kind];
//         kb.reversedAmount += amount;
//         kb.reversedCount += 1;
//         kb.netAmount -= amount;
//         const kbm = getBucket(kindByMode[kind], originalMode);
//         kbm.reversedAmount += amount;
//         kbm.reversedCount += 1;
//         kbm.netAmount -= amount;

//         const prod = getProduct(original, kind);
//         prod.reversedQty += 1;
//         prod.reversedAmount += amount;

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

//       // NEW - cashier stats (reversal side). Attributed to the cashier
//       // who made the ORIGINAL sale, so their net = what actually stuck.
//       if (COLLECTION_TYPES.includes(original.type)) {
//         const s = getStaff(original.cashierId, cashierNameOf(original));
//         s.reversedAmount += amount;
//         s.reversedCount += 1;
//         s.netTotal -= amount;
//         addStaffMode(s, originalMode, amount, -1);
//         if (original.type === "recharge") {
//           if (kindOf(original) === "new_card") {
//             s.newCards -= 1;
//             s.newCardAmount -= amount;
//           } else {
//             s.recharges -= 1;
//             s.rechargeAmount -= amount;
//           }
//         } else if (original.type === "reissue_fee") {
//           s.reissues -= 1;
//           s.reissueAmount -= amount;
//         }
//       }
//     }

//     // ---------- NEW: discount breakdown (who gave how much) ----------
//     // ASSUMPTION (verify once): finalAmount is the CHARGED amount (after
//     // discount), so original = charged / (1 - pct/100). Reversed sales
//     // are excluded - a voided sale's discount never really happened.
//     // FIXED (Phase D2) - this used to re-derive each sale's discount
//     // from discountPct via a formula (original = charged / (1 -
//     // pct/100)) - an INDIRECT approximation, built before coupons
//     // existed as a real, linked concept. Since Phase A,
//     // wallet_transactions.discount_amount is the exact, authoritative
//     // amount a coupon actually took off - no formula needed, no
//     // rounding drift possible. discountPct itself is kept only as a
//     // backward-compat display value (card.service.ts computes it as
//     // an equivalent percentage), never as the source of the rupee
//     // amount anymore.
//     const discountMap = new Map<string, DiscountRow>();
//     for (const t of txs) {
//       if (!COLLECTION_TYPES.includes(t.type)) continue;
//       if ((t as any).isReversed) continue;
//       const discountAmount = Number((t as any).discountAmount) || 0;
//       if (discountAmount <= 0) continue;
//       const charged = Number(t.finalAmount);
//       const original = charged + discountAmount;
//       const pct = Number(t.discountPct) || 0;
//       const key = `${t.cashierId ?? "system"}|${pct}`;
//       const row = discountMap.get(key) ?? {
//         cashierId: t.cashierId,
//         cashierName: cashierNameOf(t),
//         discountPct: pct,
//         count: 0,
//         originalAmount: 0,
//         discountAmount: 0,
//         chargedAmount: 0,
//       };
//       row.count += 1;
//       row.originalAmount += original;
//       row.discountAmount += discountAmount;
//       row.chargedAmount += charged;
//       discountMap.set(key, row);
//     }
//     const discountRows = [...discountMap.values()]
//       .map((r) => ({
//         ...r,
//         originalAmount: r2(r.originalAmount),
//         discountAmount: r2(r.discountAmount),
//         chargedAmount: r2(r.chargedAmount),
//       }))
//       .sort((a, b) => b.discountAmount - a.discountAmount);
//     const discountTotals = discountRows.reduce(
//       (acc, r) => ({
//         count: acc.count + r.count,
//         originalAmount: acc.originalAmount + r.originalAmount,
//         discountAmount: acc.discountAmount + r.discountAmount,
//         chargedAmount: acc.chargedAmount + r.chargedAmount,
//       }),
//       { count: 0, originalAmount: 0, discountAmount: 0, chargedAmount: 0 },
//     );
//     const discountTotal = discountTotals.discountAmount;
//     const discountCount = discountTotals.count;

//     // ---------- Coupon usage (Phase D2) ----------
//     // NEW - EOD never had any coupon section at all before this.
//     // Since Phase A, every discounted sale carries its coupon_id
//     // directly on the wallet_transactions row - no guessing, no
//     // matching by timestamp, just a straight read. Grouped BY COUPON
//     // (not by cashier, the way discountBreakdown above is) since
//     // "which coupon, used how many times, took off how much" is the
//     // actual question here - exactly what this tenant's coupon
//     // program is for, given discounts here only ever come from a
//     // coupon in the first place.
//     const couponTxs = txs.filter(
//       (t) => COLLECTION_TYPES.includes(t.type) && (t as any).couponId,
//     );
//     const couponIds = [
//       ...new Set(couponTxs.map((t) => (t as any).couponId as string)),
//     ];
//     const couponRecords = couponIds.length
//       ? await Coupon.findAll({
//           where: { id: { [Op.in]: couponIds }, tenantId },
//         })
//       : [];
//     const couponById = new Map(couponRecords.map((c) => [c.id, c]));

//     interface CouponUsageRow {
//       couponId: string;
//       code: string;
//       type: "percent" | "flat";
//       value: number;
//       lifetimeUsed: number;
//       usageLimit: number;
//       usesToday: number;
//       reversedToday: number;
//       discountAmount: number;
//       chargedAmount: number;
//       originalAmount: number;
//     }
//     const couponUsageMap = new Map<string, CouponUsageRow>();
//     const couponSaleRows: {
//       at: Date;
//       couponCode: string;
//       cardId: string;
//       cashierName: string;
//       originalAmount: number;
//       discountAmount: number;
//       chargedAmount: number;
//       mode: string;
//       reversed: boolean;
//     }[] = [];

//     for (const t of couponTxs) {
//       const couponId = (t as any).couponId as string;
//       const coupon = couponById.get(couponId);
//       const code = coupon?.code ?? "(deleted coupon)";
//       const discountAmount = Number((t as any).discountAmount) || 0;
//       const chargedAmount = Number(t.finalAmount);
//       const originalAmount = chargedAmount + discountAmount;

//       const row =
//         couponUsageMap.get(couponId) ??
//         ({
//           couponId,
//           code,
//           type: coupon?.type ?? "flat",
//           value: coupon ? Number(coupon.value) : 0,
//           lifetimeUsed: coupon?.usedCount ?? 0,
//           usageLimit: coupon?.usageLimit ?? 0,
//           usesToday: 0,
//           reversedToday: 0,
//           discountAmount: 0,
//           chargedAmount: 0,
//           originalAmount: 0,
//         } as CouponUsageRow);

//       if ((t as any).isReversed) {
//         row.reversedToday += 1;
//       } else {
//         row.usesToday += 1;
//         row.discountAmount += discountAmount;
//         row.chargedAmount += chargedAmount;
//         row.originalAmount += originalAmount;
//       }
//       couponUsageMap.set(couponId, row);

//       couponSaleRows.push({
//         at: t.createdAt,
//         couponCode: code,
//         cardId: t.cardId,
//         cashierName: cashierNameOf(t),
//         originalAmount,
//         discountAmount,
//         chargedAmount,
//         mode: t.paymentMode || "OTHER",
//         reversed: !!(t as any).isReversed,
//       });
//     }

//     const couponUsageRows = [...couponUsageMap.values()]
//       .map((r) => ({
//         ...r,
//         discountAmount: r2(r.discountAmount),
//         chargedAmount: r2(r.chargedAmount),
//         originalAmount: r2(r.originalAmount),
//       }))
//       .sort((a, b) => b.discountAmount - a.discountAmount);

//     couponSaleRows.sort((a, b) => b.at.getTime() - a.at.getTime());

//     const couponUsage = {
//       hasCoupons: couponUsageRows.length > 0,
//       totals: {
//         discountedSales: couponTxs.filter((t) => !(t as any).isReversed).length,
//         reversedSales: couponTxs.filter((t) => (t as any).isReversed).length,
//         discountAmount: r2(
//           couponUsageRows.reduce((s, r) => s + r.discountAmount, 0),
//         ),
//         chargedAmount: r2(
//           couponUsageRows.reduce((s, r) => s + r.chargedAmount, 0),
//         ),
//         originalAmount: r2(
//           couponUsageRows.reduce((s, r) => s + r.originalAmount, 0),
//         ),
//       },
//       byCoupon: couponUsageRows,
//       rows: couponSaleRows,
//     };

//     // ---------- Migrated-customer count (Phase D, info only) ----------
//     // NEW - migration_credit is deliberately NOT in COLLECTION_TYPES
//     // (confirmed above - it never has been), so a migrated customer's
//     // opening balance has never counted as revenue anywhere in this
//     // file. This is a pure headcount, kept completely separate from
//     // every financial figure: how many customers were migrated inside
//     // today's window, and - since "how many have we migrated in
//     // total, ever" is also useful to know without maintaining a
//     // separate running counter anywhere - a lifetime count too,
//     // computed fresh each time by counting the real rows rather than
//     // trusting a number that could drift out of sync. One cheap
//     // COUNT query, not a per-row fetch.
//     const migratedToday = txs.filter(
//       (t) => t.type === "migration_credit",
//     ).length;
//     const migratedAllTime = await WalletTransaction.count({
//       where: { tenantId, type: "migration_credit", ...locWhere },
//     });
//     const migrationInfo = { migratedToday, migratedAllTime };

//     // Pulls in the Direct Sale table (inventory + redemption sales).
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

//     // ---------- Party revenue ----------
//     // NEW - every booking in this system IS a party (birthday,
//     // anniversary, corporate event, reunion, get-together, or
//     // other - there's no other use of the bookings table), so every
//     // booking_payments row collected inside this window is genuinely
//     // party revenue. This is deliberately a SEPARATE question from
//     // "which parties were CREATED today" (the `parties` section
//     // further down): an advance collected today might be for a party
//     // happening next month, and a party being set up today might
//     // have had its advance collected weeks earlier. Confirmed before
//     // this change: booking_payments was never read anywhere in this
//     // file, so this money was entirely absent from Total Collection
//     // regardless of payment mode - not just a cash-drawer gap, an
//     // EOD-report gap.
//     const bookingPayments = await BookingPayment.findAll({
//       where: { tenantId, createdAt: { [Op.between]: [start, end] } },
//       include: [
//         {
//           model: Booking,
//           // FIXED - added "status". party.service.ts's voidParty can
//           // now cancel a walk-in party's auto-created booking when
//           // the party itself is voided (and reverse its cash-drawer
//           // impact via cashDrawerService.reverseMovementsForSource) -
//           // but this query used to have no way to even SEE that the
//           // booking got cancelled, so a voided party's money kept
//           // counting as real revenue here forever. status is what
//           // the net-vs-reversed split just below actually checks.
//           attributes: ["id", "locationId", "status"],
//           required: true,
//           where: locationScope
//             ? { locationId: { [Op.in]: locationScope } }
//             : {},
//         },
//       ],
//     });
//     const partyRevenueByTender: Record<
//       string,
//       { amount: number; count: number }
//     > = {};
//     let partyRevenueGrossTotal = 0;
//     let partyRevenueReversedTotal = 0;
//     let partyRevenueReversedCount = 0;
//     for (const p of bookingPayments) {
//       const amount = Number(p.amount);
//       partyRevenueGrossTotal += amount;

//       // FIXED - a booking that's since been CANCELLED (today, that
//       // only ever happens via voidParty auto-cancelling the walk-in
//       // booking it created for a now-voided party) used to still
//       // count its payment as real revenue here forever - the exact
//       // "I voided the party but the money never left EOD" gap. Same
//       // gross/reversed/net split cardCollection already uses
//       // elsewhere in this file: excluded from the NET total (its
//       // cash-drawer impact is reversed too - see
//       // cashDrawerService.reverseMovementsForSource), but tracked
//       // separately so a voided party's money is visibly accounted
//       // for, not silently vanished.
//       if ((p as any).Booking?.status === "cancelled") {
//         partyRevenueReversedTotal += amount;
//         partyRevenueReversedCount += 1;
//         continue;
//       }

//       const tender = p.tender;
//       if (!partyRevenueByTender[tender]) {
//         partyRevenueByTender[tender] = { amount: 0, count: 0 };
//       }
//       partyRevenueByTender[tender].amount += amount;
//       partyRevenueByTender[tender].count += 1;
//     }
//     const partyRevenueNetTotal =
//       partyRevenueGrossTotal - partyRevenueReversedTotal;
//     const partyRevenue = {
//       // NET figures - same field names (total/count) the frontend
//       // (EODFinancialSummary.jsx) and the PDF builders already read,
//       // now correctly excluding voided/cancelled bookings' payments.
//       total: r2(partyRevenueNetTotal),
//       count: bookingPayments.length - partyRevenueReversedCount,
//       byTender: partyRevenueByTender,
//       // NEW - transparency on what got excluded and why, same spirit
//       // as moneySaleReversedTotal/Count elsewhere in this report.
//       grossTotal: r2(partyRevenueGrossTotal),
//       reversedTotal: r2(partyRevenueReversedTotal),
//       reversedCount: partyRevenueReversedCount,
//     };

//     // FIXED - party revenue now genuinely counted in Total Collection,
//     // same as card collection and direct sale always were.
//     // totalCollection (the GROSS hero figure) uses the gross total;
//     // netTotalCollection uses partyRevenue.total, which is now the
//     // NET-of-reversal figure (see above) - no longer always equal to
//     // gross, now that a voided party's auto-booking can actually
//     // reverse its payment.
//     const totalCollection = grossTotalCollection + partyRevenue.grossTotal;
//     const netTotalCollection =
//       cardCollectionTotal + directSaleTotal + partyRevenue.total;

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

//     // NEW - finalize the product lines (names resolved now that the
//     // package lookup above has run).
//     const productLines = [...productMap.values()]
//       .map((p) => {
//         const netQty = p.qty - p.reversedQty;
//         const netAmount = p.grossAmount - p.reversedAmount;
//         const unitAmount =
//           p.packageId === null
//             ? p.customUnit
//             : p.qty > 0
//               ? r2(p.grossAmount / p.qty)
//               : 0;
//         return {
//           kind: p.kind,
//           packageId: p.packageId,
//           name: p.packageId
//             ? (packageNameById.get(p.packageId) ?? "Unknown package")
//             : p.name,
//           discountPct: p.discountPct,
//           unitAmount,
//           qty: p.qty,
//           reversedQty: p.reversedQty,
//           netQty,
//           grossAmount: r2(p.grossAmount),
//           reversedAmount: r2(p.reversedAmount),
//           netAmount: r2(netAmount),
//         };
//       })
//       .sort((a, b) =>
//         a.kind === b.kind
//           ? b.netAmount - a.netAmount
//           : a.kind === "new_card"
//             ? -1
//             : 1,
//       );
//     const productTotals = (kind: RechargeKind) => {
//       const rows = productLines.filter((l) => l.kind === kind);
//       return {
//         qty: rows.reduce((s, l) => s + l.netQty, 0),
//         amount: r2(rows.reduce((s, l) => s + l.netAmount, 0)),
//       };
//     };

//     const withNetCount = (b: ModeBucket) => ({
//       ...b,
//       netCount: b.grossCount - b.reversedCount,
//     });
//     const kindShare = (b: ModeBucket) =>
//       cardCollectionTotal > 0
//         ? Number(((b.netAmount / cardCollectionTotal) * 100).toFixed(1))
//         : 0;

//     const financial = {
//       cardCollection: {
//         byMode: cardCollectionByMode,
//         total: cardCollectionTotal,
//         grossTotal: cardCollectionGrossTotal,
//         // NEW - New Card Issue vs Recharge (same money as byMode above,
//         // just sliced by kind - the two always add up to the same total)
//         byKind: {
//           newCard: {
//             ...withNetCount(kindBuckets.new_card),
//             sharePct: kindShare(kindBuckets.new_card),
//           },
//           recharge: {
//             ...withNetCount(kindBuckets.recharge),
//             sharePct: kindShare(kindBuckets.recharge),
//           },
//         },
//         byKindAndMode: {
//           newCard: kindByMode.new_card,
//           recharge: kindByMode.recharge,
//         },
//       },
//       directSale: {
//         byMode: directSaleByMode,
//         total: directSaleTotal,
//         grossTotal: directSaleGrossTotal,
//         lineItems: directSaleLines,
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
//       // NEW - product-wise qty, split New Card Issue / Recharge
//       productBreakdown: {
//         lines: productLines,
//         totals: {
//           newCard: productTotals("new_card"),
//           recharge: productTotals("recharge"),
//         },
//       },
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
//       // Same shape as before - now derived from discountBreakdown below
//       // so the two numbers can never disagree.
//       discounts: {
//         total: r2(discountTotal),
//         count: discountCount,
//       },
//       // NEW - empty rows when no discount was given that day (the PDF /
//       // email / UI hide this whole section when hasDiscounts is false)
//       discountBreakdown: {
//         hasDiscounts: discountRows.length > 0,
//         rows: discountRows,
//         totals: {
//           count: discountTotals.count,
//           originalAmount: r2(discountTotals.originalAmount),
//           discountAmount: r2(discountTotals.discountAmount),
//           chargedAmount: r2(discountTotals.chargedAmount),
//         },
//       },
//       // NEW (Phase D2) - which coupons were used, how many times, and
//       // how much they took off - genuinely new, EOD had no coupon
//       // section at all before this.
//       couponUsage,
//       packageSales: { total: packageSalesTotal, count: packageSalesCount },
//       splitTender: { total: splitTenderTotal, count: splitTenderCount },
//       // NEW - money collected via booking_payments in this window
//       // (party advances/balances) - now actually part of Total
//       // Collection, see the comment above where totalCollection is
//       // computed.
//       partyRevenue,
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

//     // NEW - card replacement list, built from reissue_fee transactions.
//     // Customers are loaded WITHOUT an attribute list on purpose: if a
//     // column is named differently than expected, we get undefined
//     // instead of a SQL error that would take the whole report down.
//     const reissueTxs = txs.filter((t) => t.type === "reissue_fee");
//     const replacementCustomerIds = [
//       ...new Set(
//         reissueTxs
//           .map((t) => (t.cardId ? customerIdByCard.get(t.cardId) : undefined))
//           .filter((id): id is string => !!id),
//       ),
//     ];
//     const replacementCustomers = replacementCustomerIds.length
//       ? await Customer.findAll({
//           where: { id: replacementCustomerIds, tenantId },
//         })
//       : [];
//     const customerById = new Map(
//       replacementCustomers.map((c) => [c.id, c as any]),
//     );
//     const cardReplacements = reissueTxs
//       .map((t) => {
//         const custId = t.cardId ? customerIdByCard.get(t.cardId) : undefined;
//         const cust = custId ? customerById.get(custId) : undefined;
//         return {
//           at: t.createdAt,
//           cardRef: t.cardId ? String(t.cardId).slice(0, 8).toUpperCase() : "—",
//           customerName: cust?.name ?? "—",
//           customerPhoneMasked: maskPhone(cust?.phone),
//           processedBy: cashierNameOf(t),
//           mode: t.paymentMode || "OTHER",
//           fee: Number(t.finalAmount),
//           reversed: !!(t as any).isReversed,
//         };
//       })
//       .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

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
//       cardReplacements, // NEW
//     };

//     // ---------- Parties created in this window ----------
//     // FIXED - this used to just group party_card_assignments rows by
//     // their free-text partyLabel and count them - "how many cards for
//     // a label spelled exactly this way", nothing about which package,
//     // what it cost, or whether a discount was given. Now reads the
//     // real parties table directly (see party.service.ts /
//     // 20261004180000-create-parties.ts) for the actual record: label,
//     // category (birthday/anniversary/corporate/reunion/get-together/
//     // other - not just birthdays), package used, card count, list
//     // price, discount (amount AND %, with the reason a manager had to
//     // give for it), and the final agreed total. A party's own
//     // card_count/list_total/discount_amount/final_total are frozen at
//     // creation and read from the parties row itself, never re-derived
//     // by counting live cards.party_id links - so these numbers stay
//     // exactly right even after every one of a party's physical cards
//     // is later decommissioned and reused for something else entirely
//     // (confirmed directly against a real database before relying on
//     // this).
//     const partyWhere: any = {
//       tenantId,
//       createdAt: { [Op.between]: [start, end] },
//     };
//     if (locationScope) partyWhere.locationId = { [Op.in]: locationScope };
//     const partyRows = await Party.findAll({
//       where: partyWhere,
//       include: [
//         { model: Package, attributes: ["id", "name"] },
//         { model: User, as: "creator", attributes: ["id", "name"] },
//       ],
//       order: [["createdAt", "DESC"]],
//     });
//     const parties = partyRows.map((p: any) => {
//       const listTotal = Number(p.listTotal);
//       const discountAmount = Number(p.discountAmount);
//       const discountPct =
//         listTotal > 0
//           ? Number(((discountAmount / listTotal) * 100).toFixed(2))
//           : 0;
//       return {
//         id: p.id,
//         label: p.label,
//         category: p.category,
//         packageName: p.Package?.name ?? null,
//         cardCount: p.cardCount,
//         unitPrice: Number(p.unitPrice),
//         listTotal,
//         discountAmount,
//         discountPct,
//         discountReason: p.discountReason,
//         finalTotal: Number(p.finalTotal),
//         createdByName: p.creator?.name ?? "—",
//         status: p.status,
//         // NEW - no cap was put on how much a manager can discount a
//         // party (the earlier agreed rule), but anything over 25%
//         // surfaces loudly right here instead of quietly blending in
//         // with everything else, so a super admin reviewing the day
//         // actually sees it.
//         highDiscount: discountPct > 25,
//       };
//     });
//     const activeParties = parties.filter((p) => p.status === "active");
//     const partyTotals = {
//       count: activeParties.length,
//       totalCards: activeParties.reduce((s, p) => s + p.cardCount, 0),
//       totalListValue: r2(activeParties.reduce((s, p) => s + p.listTotal, 0)),
//       totalDiscount: r2(
//         activeParties.reduce((s, p) => s + p.discountAmount, 0),
//       ),
//       totalFinalValue: r2(activeParties.reduce((s, p) => s + p.finalTotal, 0)),
//       highDiscountCount: activeParties.filter((p) => p.highDiscount).length,
//       voidedCount: parties.length - activeParties.length,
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
//     // `total` and `count` keep their old meaning (gross) so existing
//     // consumers don't break; everything else is new.
//     const staffBreakdown = [...staffMap.values()]
//       .map((s) => ({
//         cashierId: s.cashierId,
//         cashierName: s.cashierName,
//         total: r2(s.total),
//         count: s.count,
//         netTotal: r2(s.netTotal),
//         reversedAmount: r2(s.reversedAmount),
//         reversedCount: s.reversedCount,
//         newCards: s.newCards,
//         newCardAmount: r2(s.newCardAmount),
//         recharges: s.recharges,
//         rechargeAmount: r2(s.rechargeAmount),
//         reissues: s.reissues,
//         reissueAmount: r2(s.reissueAmount),
//         byMode: Object.fromEntries(
//           Object.entries(s.byMode).map(([m, v]) => [
//             m,
//             { amount: r2(v.amount), count: v.count },
//           ]),
//         ),
//       }))
//       .sort((a, b) => b.netTotal - a.netTotal);
//     const staffTotals = staffBreakdown.reduce(
//       (acc, s) => ({
//         total: acc.total + s.total,
//         netTotal: acc.netTotal + s.netTotal,
//         count: acc.count + s.count,
//         reversedAmount: acc.reversedAmount + s.reversedAmount,
//         newCards: acc.newCards + s.newCards,
//         recharges: acc.recharges + s.recharges,
//         reissues: acc.reissues + s.reissues,
//       }),
//       {
//         total: 0,
//         netTotal: 0,
//         count: 0,
//         reversedAmount: 0,
//         newCards: 0,
//         recharges: 0,
//         reissues: 0,
//       },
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
//         reason: {
//           [Op.and]: [
//             { [Op.ne]: "card_issued" },
//             { [Op.notLike]: "Direct sale%" },
//             { [Op.notLike]: "Redeemed via prize counter%" },
//           ],
//         },
//       },
//       include: [{ model: InventoryItem, attributes: ["id", "name"] }],
//     });

//     const movementMap = new Map<
//       string,
//       { itemName: string; reason: string; changeQty: number }
//     >();
//     for (const m of inventoryMovements as any[]) {
//       const itemName = m.InventoryItem?.name ?? "Unknown item";
//       const reason = m.reason || "Adjustment";
//       const key = `${itemName}|${reason}`;
//       const existing = movementMap.get(key) ?? {
//         itemName,
//         reason,
//         changeQty: 0,
//       };
//       existing.changeQty += m.changeQty;
//       movementMap.set(key, existing);
//     }

//     const inventory = {
//       ticketsWon: { count: ticketsWonCount, total: ticketsWonTotal },
//       ticketsRedeemed: {
//         count: ticketsRedeemedCount,
//         total: ticketsRedeemedTotal,
//       },
//       movements: [...movementMap.values()],
//     };

//     // ---------- G. Device ticket/gift stock alerts (Phase 5) ----------
//     // NEW - a LIVE snapshot of which devices are currently at/below
//     // their reorderLevel for ticket paper / gift stock - NOT scoped to
//     // [start, end] like everything else in this report. "Low stock
//     // right now" is a current-state fact (how much paper is left in
//     // the machine today), not something that happened "during" the
//     // EOD window - scoping it to the date range would make yesterday's
//     // EOD show today's stock level, or hide a shortage that started
//     // mid-range. locationScope (branch access) still applies, same as
//     // every other section.
//     const stockWhere: any = { tenantId };
//     if (locationScope) stockWhere.locationId = { [Op.in]: locationScope };
//     const allDeviceStock = await DeviceStock.findAll({
//       where: stockWhere,
//       include: [
//         { model: Device, attributes: ["id", "name"] },
//         { association: "item", attributes: ["id", "name", "category", "unit"] },
//       ],
//     });
//     const deviceStockAlerts = (allDeviceStock as any[])
//       .filter((row) => row.quantity <= row.reorderLevel)
//       .map((row) => ({
//         deviceId: row.deviceId,
//         deviceName: row.Device?.name ?? "Unknown device",
//         itemName: row.item?.name ?? "Unknown item",
//         category: row.item?.category ?? null,
//         unit: row.item?.unit ?? "pcs",
//         quantity: row.quantity,
//         reorderLevel: row.reorderLevel,
//         outOfStock: row.quantity <= 0,
//       }))
//       .sort((a, b) => a.quantity - b.quantity);

//     return {
//       range: { start, end },
//       financial,
//       cardIssuance,
//       // NEW - replaces the old label-grouped partyBookings with the
//       // real parties table detail (see above).
//       parties: { rows: parties, totals: partyTotals },
//       // NEW (Phase D) - pure headcount, deliberately never folded
//       // into any revenue figure (see the comment above where this is
//       // computed).
//       migrationInfo,
//       gameReport,
//       topGames,
//       zeroRevenueMachines,
//       gameCardByType,
//       staffBreakdown,
//       staffTotals, // NEW
//       inventory,
//       // NEW (Phase 5) - live low-stock alert list, see the comment
//       // above where it's computed.
//       deviceStockAlerts,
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
import Party from "../db/models/party";
import Booking from "../db/models/booking";
import BookingPayment from "../db/models/bookingPayment";
import Coupon from "../db/models/coupon";
import { istStart, istEnd, istDateLabel } from "../utils/date.util";
import DirectSale from "../db/models/directSale";
import DirectSaleItem from "../db/models/directSaleItem";
import PaymentSplit from "../db/models/paymentSplit";
import { BadRequestError } from "../utils/errors/app.error";
// NEW (Phase 5) - device-wise ticket/gift stock, for the EOD low-stock
// alert section below. Deliberately queried inline in computeForRange()
// rather than importing deviceStock.service.ts, to keep this file's
// existing self-contained query pattern and avoid pulling in that
// service's own dependencies.
import DeviceStock from "../db/models/deviceStock";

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

// "new_card"  = this card's FIRST (non-reversed) recharge ever.
// "recharge"  = every later top-up on an existing card.
type RechargeKind = "new_card" | "recharge";

interface StaffStat {
  cashierId: string | null;
  cashierName: string;
  total: number; // gross (unchanged meaning - what the old field held)
  count: number; // gross ops (unchanged meaning)
  netTotal: number;
  reversedAmount: number;
  reversedCount: number;
  newCards: number; // net count
  newCardAmount: number;
  recharges: number; // net count
  rechargeAmount: number;
  reissues: number; // net count
  reissueAmount: number;
  byMode: Record<string, { amount: number; count: number }>;
}

interface ProductLine {
  kind: RechargeKind;
  packageId: string | null;
  name: string;
  discountPct: number;
  customUnit: number;
  qty: number;
  grossAmount: number;
  reversedQty: number;
  reversedAmount: number;
}

interface DiscountRow {
  cashierId: string | null;
  cashierName: string;
  discountPct: number;
  count: number;
  originalAmount: number;
  discountAmount: number;
  chargedAmount: number;
}

const r2 = (n: number) => Number(n.toFixed(2));

// FIXED (Phase D1) - istStart/istEnd/istDateLabel used to be defined
// locally in this file (and separately, slightly differently, in
// cashDrawer.service.ts) - now a single shared module
// (src/utils/date.util.ts), imported above, so every file agrees on
// what "today" in IST actually means.
function maskPhone(p?: string | null) {
  if (!p) return null;
  const s = String(p);
  return `${"X".repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`;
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
    const start = istStart(dateStr);
    const end = istEnd(endStr ?? dateStr);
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
        previousRangeLabel: `${istDateLabel(prev.start)} to ${istDateLabel(prev.end)}`,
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

    // referenceId on every reversal row is "reversal-<originalTransactionId>"
    // - the only link back to the original.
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
        // NEW - cashier included so a reversal of an out-of-range sale
        // can still be attributed to the right staff member by name.
        include: [{ model: User, as: "cashier", attributes: ["id", "name"] }],
      });
      for (const o of fetchedOriginals) txnById.set(o.id, o);
    }

    // ---------- NEW: New Card vs Recharge classification ----------
    // A recharge is "new_card" if it is at-or-before that card's first
    // NON-reversed recharge ever (so a mistaken first recharge that was
    // reversed and redone still counts as ONE new card, not zero).
    // Everything later on the same card is a plain "recharge".
    const allRecharges = [...txnById.values()].filter(
      (t) => t.type === "recharge",
    );
    const kindCardIds = [
      ...new Set(
        allRecharges.map((t) => t.cardId).filter((id): id is string => !!id),
      ),
    ];
    const firstNonReversedAt = new Map<string, number>();
    if (kindCardIds.length > 0) {
      const priorRows = await WalletTransaction.findAll({
        where: {
          tenantId,
          type: "recharge",
          isReversed: { [Op.not]: true },
          cardId: { [Op.in]: kindCardIds },
        },
        attributes: ["cardId", "createdAt"],
        order: [["createdAt", "ASC"]],
      });
      for (const r of priorRows) {
        if (r.cardId && !firstNonReversedAt.has(r.cardId)) {
          firstNonReversedAt.set(r.cardId, new Date(r.createdAt).getTime());
        }
      }
    }
    const kindOf = (t: WalletTransaction): RechargeKind => {
      if (!t.cardId) return "recharge"; // no card to be "new" on
      const first = firstNonReversedAt.get(t.cardId);
      if (first === undefined) return "new_card";
      return new Date(t.createdAt).getTime() <= first ? "new_card" : "recharge";
    };

    const kindBuckets: Record<RechargeKind, ModeBucket> = {
      new_card: emptyBucket(),
      recharge: emptyBucket(),
    };
    const kindByMode: Record<RechargeKind, Record<string, ModeBucket>> = {
      new_card: {},
      recharge: {},
    };

    // ---------- NEW: per-cashier stats ----------
    const staffMap = new Map<string, StaffStat>();
    const cashierNameOf = (t: WalletTransaction) =>
      (t as any).cashier?.name ??
      (t.cashierId ? "Staff member" : "Online / System");
    const getStaff = (cashierId: string | null, cashierName: string) => {
      const key = cashierId ?? "system";
      let s = staffMap.get(key);
      if (!s) {
        s = {
          cashierId,
          cashierName,
          total: 0,
          count: 0,
          netTotal: 0,
          reversedAmount: 0,
          reversedCount: 0,
          newCards: 0,
          newCardAmount: 0,
          recharges: 0,
          rechargeAmount: 0,
          reissues: 0,
          reissueAmount: 0,
          byMode: {},
        };
        staffMap.set(key, s);
      }
      return s;
    };
    const addStaffMode = (
      s: StaffStat,
      mode: string,
      amount: number,
      sign: 1 | -1,
    ) => {
      if (!s.byMode[mode]) s.byMode[mode] = { amount: 0, count: 0 };
      s.byMode[mode].amount += sign * amount;
      s.byMode[mode].count += sign;
    };

    // ---------- NEW: product (package) breakdown, split by kind ----------
    const productMap = new Map<string, ProductLine>();
    const productKeyOf = (t: WalletTransaction, kind: RechargeKind) => {
      const pct = Number(t.discountPct) || 0;
      const pkg = t.packageId ?? null;
      const unit = pkg ? 0 : Math.round(Number(t.amountMain));
      return {
        key: `${kind}|${pkg ?? "custom"}|${unit}|${pct}`,
        pct,
        pkg,
        unit,
      };
    };
    const getProduct = (t: WalletTransaction, kind: RechargeKind) => {
      const { key, pct, pkg, unit } = productKeyOf(t, kind);
      let p = productMap.get(key);
      if (!p) {
        p = {
          kind,
          packageId: pkg,
          name: pkg ? "" : `Custom Rs. ${unit}`,
          discountPct: pct,
          customUnit: unit,
          qty: 0,
          grossAmount: 0,
          reversedQty: 0,
          reversedAmount: 0,
        };
        productMap.set(key, p);
      }
      return p;
    };

    // PASS 1 - every forward (gross) transaction.
    for (const t of txs) {
      const amount = Number(t.finalAmount);
      const mode = t.paymentMode || "OTHER";

      if (CARD_COLLECTION_TYPES.includes(t.type)) {
        const bucket = getBucket(cardCollectionByMode, mode);
        bucket.grossAmount += amount;
        bucket.grossCount += 1;
        bucket.netAmount += amount;

        // NEW - same sale, also filed under new_card / recharge
        const kind = kindOf(t);
        const kb = kindBuckets[kind];
        kb.grossAmount += amount;
        kb.grossCount += 1;
        kb.netAmount += amount;
        const kbm = getBucket(kindByMode[kind], mode);
        kbm.grossAmount += amount;
        kbm.grossCount += 1;
        kbm.netAmount += amount;

        const prod = getProduct(t, kind);
        prod.qty += 1;
        prod.grossAmount += amount;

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

      // NEW - cashier stats (gross side)
      if (COLLECTION_TYPES.includes(t.type)) {
        const s = getStaff(t.cashierId, cashierNameOf(t));
        s.total += amount;
        s.count += 1;
        s.netTotal += amount;
        addStaffMode(s, mode, amount, 1);
        if (t.type === "recharge") {
          if (kindOf(t) === "new_card") {
            s.newCards += 1;
            s.newCardAmount += amount;
          } else {
            s.recharges += 1;
            s.rechargeAmount += amount;
          }
        } else if (t.type === "reissue_fee") {
          s.reissues += 1;
          s.reissueAmount += amount;
        }
      }

      if (t.type === "refund") refundTotal += amount;
      if (t.packageId && t.type === "recharge") {
        packageSalesTotal += amount;
        packageSalesCount += 1;
      }
      if (mode === "MIXED") {
        splitTenderTotal += amount;
        splitTenderCount += 1;
      }
    }

    // Item-level lines used to build the 3 separate Direct Sale tables.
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
        // Genuinely a GAME reversal, not a money one.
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

        // NEW - subtract from the right new_card / recharge bucket
        const kind = kindOf(original);
        const kb = kindBuckets[kind];
        kb.reversedAmount += amount;
        kb.reversedCount += 1;
        kb.netAmount -= amount;
        const kbm = getBucket(kindByMode[kind], originalMode);
        kbm.reversedAmount += amount;
        kbm.reversedCount += 1;
        kbm.netAmount -= amount;

        const prod = getProduct(original, kind);
        prod.reversedQty += 1;
        prod.reversedAmount += amount;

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

      // NEW - cashier stats (reversal side). Attributed to the cashier
      // who made the ORIGINAL sale, so their net = what actually stuck.
      if (COLLECTION_TYPES.includes(original.type)) {
        const s = getStaff(original.cashierId, cashierNameOf(original));
        s.reversedAmount += amount;
        s.reversedCount += 1;
        s.netTotal -= amount;
        addStaffMode(s, originalMode, amount, -1);
        if (original.type === "recharge") {
          if (kindOf(original) === "new_card") {
            s.newCards -= 1;
            s.newCardAmount -= amount;
          } else {
            s.recharges -= 1;
            s.rechargeAmount -= amount;
          }
        } else if (original.type === "reissue_fee") {
          s.reissues -= 1;
          s.reissueAmount -= amount;
        }
      }
    }

    // ---------- NEW: discount breakdown (who gave how much) ----------
    // ASSUMPTION (verify once): finalAmount is the CHARGED amount (after
    // discount), so original = charged / (1 - pct/100). Reversed sales
    // are excluded - a voided sale's discount never really happened.
    // FIXED (Phase D2) - this used to re-derive each sale's discount
    // from discountPct via a formula (original = charged / (1 -
    // pct/100)) - an INDIRECT approximation, built before coupons
    // existed as a real, linked concept. Since Phase A,
    // wallet_transactions.discount_amount is the exact, authoritative
    // amount a coupon actually took off - no formula needed, no
    // rounding drift possible. discountPct itself is kept only as a
    // backward-compat display value (card.service.ts computes it as
    // an equivalent percentage), never as the source of the rupee
    // amount anymore.
    const discountMap = new Map<string, DiscountRow>();
    for (const t of txs) {
      if (!COLLECTION_TYPES.includes(t.type)) continue;
      if ((t as any).isReversed) continue;
      const discountAmount = Number((t as any).discountAmount) || 0;
      if (discountAmount <= 0) continue;
      const charged = Number(t.finalAmount);
      const original = charged + discountAmount;
      const pct = Number(t.discountPct) || 0;
      const key = `${t.cashierId ?? "system"}|${pct}`;
      const row = discountMap.get(key) ?? {
        cashierId: t.cashierId,
        cashierName: cashierNameOf(t),
        discountPct: pct,
        count: 0,
        originalAmount: 0,
        discountAmount: 0,
        chargedAmount: 0,
      };
      row.count += 1;
      row.originalAmount += original;
      row.discountAmount += discountAmount;
      row.chargedAmount += charged;
      discountMap.set(key, row);
    }
    const discountRows = [...discountMap.values()]
      .map((r) => ({
        ...r,
        originalAmount: r2(r.originalAmount),
        discountAmount: r2(r.discountAmount),
        chargedAmount: r2(r.chargedAmount),
      }))
      .sort((a, b) => b.discountAmount - a.discountAmount);
    const discountTotals = discountRows.reduce(
      (acc, r) => ({
        count: acc.count + r.count,
        originalAmount: acc.originalAmount + r.originalAmount,
        discountAmount: acc.discountAmount + r.discountAmount,
        chargedAmount: acc.chargedAmount + r.chargedAmount,
      }),
      { count: 0, originalAmount: 0, discountAmount: 0, chargedAmount: 0 },
    );
    const discountTotal = discountTotals.discountAmount;
    const discountCount = discountTotals.count;

    // ---------- Coupon usage (Phase D2) ----------
    // NEW - EOD never had any coupon section at all before this.
    // Since Phase A, every discounted sale carries its coupon_id
    // directly on the wallet_transactions row - no guessing, no
    // matching by timestamp, just a straight read. Grouped BY COUPON
    // (not by cashier, the way discountBreakdown above is) since
    // "which coupon, used how many times, took off how much" is the
    // actual question here - exactly what this tenant's coupon
    // program is for, given discounts here only ever come from a
    // coupon in the first place.
    const couponTxs = txs.filter(
      (t) => COLLECTION_TYPES.includes(t.type) && (t as any).couponId,
    );
    const couponIds = [
      ...new Set(couponTxs.map((t) => (t as any).couponId as string)),
    ];
    const couponRecords = couponIds.length
      ? await Coupon.findAll({
          where: { id: { [Op.in]: couponIds }, tenantId },
        })
      : [];
    const couponById = new Map(couponRecords.map((c) => [c.id, c]));

    interface CouponUsageRow {
      couponId: string;
      code: string;
      type: "percent" | "flat";
      value: number;
      lifetimeUsed: number;
      usageLimit: number;
      usesToday: number;
      reversedToday: number;
      discountAmount: number;
      chargedAmount: number;
      originalAmount: number;
    }
    const couponUsageMap = new Map<string, CouponUsageRow>();
    const couponSaleRows: {
      at: Date;
      couponCode: string;
      cardId: string;
      cashierName: string;
      originalAmount: number;
      discountAmount: number;
      chargedAmount: number;
      mode: string;
      reversed: boolean;
    }[] = [];

    for (const t of couponTxs) {
      const couponId = (t as any).couponId as string;
      const coupon = couponById.get(couponId);
      const code = coupon?.code ?? "(deleted coupon)";
      const discountAmount = Number((t as any).discountAmount) || 0;
      const chargedAmount = Number(t.finalAmount);
      const originalAmount = chargedAmount + discountAmount;

      const row =
        couponUsageMap.get(couponId) ??
        ({
          couponId,
          code,
          type: coupon?.type ?? "flat",
          value: coupon ? Number(coupon.value) : 0,
          lifetimeUsed: coupon?.usedCount ?? 0,
          usageLimit: coupon?.usageLimit ?? 0,
          usesToday: 0,
          reversedToday: 0,
          discountAmount: 0,
          chargedAmount: 0,
          originalAmount: 0,
        } as CouponUsageRow);

      if ((t as any).isReversed) {
        row.reversedToday += 1;
      } else {
        row.usesToday += 1;
        row.discountAmount += discountAmount;
        row.chargedAmount += chargedAmount;
        row.originalAmount += originalAmount;
      }
      couponUsageMap.set(couponId, row);

      couponSaleRows.push({
        at: t.createdAt,
        couponCode: code,
        cardId: t.cardId,
        cashierName: cashierNameOf(t),
        originalAmount,
        discountAmount,
        chargedAmount,
        mode: t.paymentMode || "OTHER",
        reversed: !!(t as any).isReversed,
      });
    }

    const couponUsageRows = [...couponUsageMap.values()]
      .map((r) => ({
        ...r,
        discountAmount: r2(r.discountAmount),
        chargedAmount: r2(r.chargedAmount),
        originalAmount: r2(r.originalAmount),
      }))
      .sort((a, b) => b.discountAmount - a.discountAmount);

    couponSaleRows.sort((a, b) => b.at.getTime() - a.at.getTime());

    const couponUsage = {
      hasCoupons: couponUsageRows.length > 0,
      totals: {
        discountedSales: couponTxs.filter((t) => !(t as any).isReversed).length,
        reversedSales: couponTxs.filter((t) => (t as any).isReversed).length,
        discountAmount: r2(
          couponUsageRows.reduce((s, r) => s + r.discountAmount, 0),
        ),
        chargedAmount: r2(
          couponUsageRows.reduce((s, r) => s + r.chargedAmount, 0),
        ),
        originalAmount: r2(
          couponUsageRows.reduce((s, r) => s + r.originalAmount, 0),
        ),
      },
      byCoupon: couponUsageRows,
      rows: couponSaleRows,
    };

    // ---------- Migrated-customer count (Phase D, info only) ----------
    // NEW - migration_credit is deliberately NOT in COLLECTION_TYPES
    // (confirmed above - it never has been), so a migrated customer's
    // opening balance has never counted as revenue anywhere in this
    // file. This is a pure headcount, kept completely separate from
    // every financial figure: how many customers were migrated inside
    // today's window, and - since "how many have we migrated in
    // total, ever" is also useful to know without maintaining a
    // separate running counter anywhere - a lifetime count too,
    // computed fresh each time by counting the real rows rather than
    // trusting a number that could drift out of sync. One cheap
    // COUNT query, not a per-row fetch.
    const migratedToday = txs.filter(
      (t) => t.type === "migration_credit",
    ).length;
    const migratedAllTime = await WalletTransaction.count({
      where: { tenantId, type: "migration_credit", ...locWhere },
    });
    const migrationInfo = { migratedToday, migratedAllTime };

    // Pulls in the Direct Sale table (inventory + redemption sales).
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

    // NEW - split ("MIXED") payments, broken down by the real tender.
    // byMode above still shows one "MIXED" row exactly as before (totals
    // are untouched); this is an ADDITIONAL breakdown read from the
    // payment_splits table, which was already being written on every
    // split sale but never surfaced in the EOD report.
    type SplitAmt = { amount: number; count: number };
    const emptySplit = (): Record<"CASH" | "UPI" | "CARD", SplitAmt> => ({
      CASH: { amount: 0, count: 0 },
      UPI: { amount: 0, count: 0 },
      CARD: { amount: 0, count: 0 },
    });
    const splitCard = emptySplit();
    const splitDirect = emptySplit();
    const splitRows: {
      id: string;
      source: "card_collection" | "direct_sale";
      time: Date;
      cashierName: string | null;
      total: number;
      parts: { mode: string; amount: number }[];
      unallocated: number;
    }[] = [];

    const mixedWallet = txs.filter(
      (t) =>
        t.paymentMode === "MIXED" &&
        !(t as any).isReversed &&
        (CARD_COLLECTION_TYPES.includes(t.type) ||
          DIRECT_SALE_TYPES.includes(t.type)),
    );
    const mixedSales = productDirectSales.filter(
      (s) => s.paymentMode === "MIXED",
    );
    const mixedIds = [
      ...mixedWallet.map((t) => t.id),
      ...mixedSales.map((s) => s.id),
    ];
    const splitsByTxn = new Map<string, { mode: string; amount: number }[]>();
    if (mixedIds.length > 0) {
      const splitRowsDb = await PaymentSplit.findAll({
        where: { tenantId, transactionId: { [Op.in]: mixedIds } },
      });
      for (const r of splitRowsDb) {
        const list = splitsByTxn.get(r.transactionId) ?? [];
        list.push({ mode: r.paymentMode, amount: Number(r.amount) });
        splitsByTxn.set(r.transactionId, list);
      }
    }
    const addSplit = (
      target: Record<"CASH" | "UPI" | "CARD", SplitAmt>,
      id: string,
      source: "card_collection" | "direct_sale",
      time: Date,
      cashierName: string | null,
      total: number,
    ) => {
      const parts = splitsByTxn.get(id) ?? [];
      let allocated = 0;
      for (const p of parts) {
        const m = p.mode as "CASH" | "UPI" | "CARD";
        if (!target[m]) continue;
        target[m].amount += p.amount;
        target[m].count += 1;
        allocated += p.amount;
      }
      splitRows.push({
        id,
        source,
        time,
        cashierName,
        total,
        parts,
        unallocated: Number((total - allocated).toFixed(2)),
      });
    };
    for (const t of mixedWallet) {
      const isCard = CARD_COLLECTION_TYPES.includes(t.type);
      addSplit(
        isCard ? splitCard : splitDirect,
        t.id,
        isCard ? "card_collection" : "direct_sale",
        t.createdAt,
        cashierNameOf(t),
        Number(t.finalAmount),
      );
    }
    for (const s of mixedSales) {
      addSplit(
        splitDirect,
        s.id,
        "direct_sale",
        s.createdAt,
        null,
        Number(s.totalAmount),
      );
    }
    splitRows.sort((a, b) => +new Date(b.time) - +new Date(a.time));

    const mergeModeTables = (
      a: Record<string, ModeBucket>,
      b: Record<string, ModeBucket>,
    ): Record<string, ModeBucket> => {
      const out: Record<string, ModeBucket> = {};
      for (const tbl of [a, b]) {
        for (const [m, v] of Object.entries(tbl)) {
          const o = out[m] ?? emptyBucket();
          o.grossAmount += v.grossAmount;
          o.grossCount += v.grossCount;
          o.reversedAmount += v.reversedAmount;
          o.reversedCount += v.reversedCount;
          o.netAmount += v.netAmount;
          out[m] = o;
        }
      }
      return out;
    };
    const buildTrueByMode = (
      table: Record<string, ModeBucket>,
      split: Record<"CASH" | "UPI" | "CARD", SplitAmt>,
    ) => {
      const direct = (m: string) => table[m]?.netAmount ?? 0;
      const mixedNet = table.MIXED?.netAmount ?? 0;
      const splitSum = split.CASH.amount + split.UPI.amount + split.CARD.amount;
      const other = Object.entries(table)
        .filter(([m]) => !["CASH", "UPI", "CARD", "MIXED"].includes(m))
        .reduce((s, [, v]) => s + v.netAmount, 0);
      return {
        CASH: r2(direct("CASH") + split.CASH.amount),
        UPI: r2(direct("UPI") + split.UPI.amount),
        CARD: r2(direct("CARD") + split.CARD.amount),
        other: r2(other),
        unallocated: r2(mixedNet - splitSum),
        fromSplit: {
          CASH: r2(split.CASH.amount),
          UPI: r2(split.UPI.amount),
          CARD: r2(split.CARD.amount),
        },
        total: r2(Object.values(table).reduce((s, v) => s + v.netAmount, 0)),
      };
    };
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

    // ---------- Party revenue ----------
    // NEW - every booking in this system IS a party (birthday,
    // anniversary, corporate event, reunion, get-together, or
    // other - there's no other use of the bookings table), so every
    // booking_payments row collected inside this window is genuinely
    // party revenue. This is deliberately a SEPARATE question from
    // "which parties were CREATED today" (the `parties` section
    // further down): an advance collected today might be for a party
    // happening next month, and a party being set up today might
    // have had its advance collected weeks earlier. Confirmed before
    // this change: booking_payments was never read anywhere in this
    // file, so this money was entirely absent from Total Collection
    // regardless of payment mode - not just a cash-drawer gap, an
    // EOD-report gap.
    const bookingPayments = await BookingPayment.findAll({
      where: { tenantId, createdAt: { [Op.between]: [start, end] } },
      include: [
        {
          model: Booking,
          // FIXED - added "status". party.service.ts's voidParty can
          // now cancel a walk-in party's auto-created booking when
          // the party itself is voided (and reverse its cash-drawer
          // impact via cashDrawerService.reverseMovementsForSource) -
          // but this query used to have no way to even SEE that the
          // booking got cancelled, so a voided party's money kept
          // counting as real revenue here forever. status is what
          // the net-vs-reversed split just below actually checks.
          attributes: [
            "id",
            "locationId",
            "status",
            // NEW (detail only) - so the report can name WHICH party
            // each rupee belongs to, not just a bare total.
            "guestName",
            "category",
            "eventDate",
            "startTime",
            "price",
            "guestsAdults",
            "guestsChildren",
          ],
          required: true,
          where: locationScope
            ? { locationId: { [Op.in]: locationScope } }
            : {},
          include: [
            {
              model: Customer,
              attributes: ["name", "phone"],
              required: false,
            },
          ],
        },
        {
          model: User,
          as: "RecordedByUser",
          attributes: ["name"],
          required: false,
        },
      ],
      order: [["createdAt", "ASC"]],
    });

    // NEW - detail for the party revenue breakdown. Pure READ-ONLY
    // lookups used only to build `partyRevenue.payments` / `.bookings`
    // below; they never touch any total.
    //  1) the party record (its label, e.g. "Aarav's 7th Birthday")
    //     for each booking, 2) everything ever paid on those bookings
    //     (all time) so we can show "paid so far / balance due".
    const bookingIds = Array.from(
      new Set(bookingPayments.map((bp) => bp.bookingId)),
    );
    const partyLabelByBooking = new Map<string, string>();
    const paidAllTimeByBooking = new Map<string, number>();
    if (bookingIds.length > 0) {
      const linkedParties = await Party.findAll({
        where: { tenantId, bookingId: { [Op.in]: bookingIds } },
        attributes: ["bookingId", "label", "status"],
      });
      for (const lp of linkedParties) {
        if (lp.bookingId && lp.status !== "voided") {
          partyLabelByBooking.set(lp.bookingId, lp.label);
        } else if (lp.bookingId && !partyLabelByBooking.has(lp.bookingId)) {
          partyLabelByBooking.set(lp.bookingId, lp.label);
        }
      }
      const allPaid = await BookingPayment.findAll({
        where: { tenantId, bookingId: { [Op.in]: bookingIds } },
        attributes: ["bookingId", "amount"],
      });
      for (const ap of allPaid) {
        paidAllTimeByBooking.set(
          ap.bookingId,
          (paidAllTimeByBooking.get(ap.bookingId) || 0) + Number(ap.amount),
        );
      }
    }
    const partyPaymentRows: any[] = [];
    const partyBookingMap = new Map<string, any>();

    const partyRevenueByTender: Record<
      string,
      { amount: number; count: number }
    > = {};
    let partyRevenueGrossTotal = 0;
    let partyRevenueReversedTotal = 0;
    let partyRevenueReversedCount = 0;
    for (const p of bookingPayments) {
      const amount = Number(p.amount);
      partyRevenueGrossTotal += amount;

      // NEW - build the human-readable detail row for this payment.
      const bk: any = (p as any).Booking;
      const isReversed = bk?.status === "cancelled";
      const bookingTotal = Number(bk?.price || 0);
      const paidSoFar = paidAllTimeByBooking.get(p.bookingId) || 0;
      const displayName =
        partyLabelByBooking.get(p.bookingId) ||
        bk?.guestName ||
        bk?.Customer?.name ||
        "Party booking";
      partyPaymentRows.push({
        id: p.id,
        bookingId: p.bookingId,
        partyName: displayName,
        customerName: bk?.Customer?.name || bk?.guestName || null,
        customerPhone: bk?.Customer?.phone || bk?.guestPhone || null,
        category: bk?.category || "other",
        eventDate: bk?.eventDate || null,
        amount: r2(amount),
        tender: p.tender,
        notes: p.notes || null,
        receivedAt: p.createdAt,
        receivedBy: (p as any).RecordedByUser?.name || "—",
        bookingStatus: bk?.status || null,
        reversed: isReversed,
      });
      let g = partyBookingMap.get(p.bookingId);
      if (!g) {
        g = {
          bookingId: p.bookingId,
          partyName: displayName,
          customerName: bk?.Customer?.name || bk?.guestName || null,
          customerPhone: bk?.Customer?.phone || null,
          category: bk?.category || "other",
          eventDate: bk?.eventDate || null,
          guests: (bk?.guestsAdults || 0) + (bk?.guestsChildren || 0),
          bookingTotal: r2(bookingTotal),
          paidAllTime: r2(paidSoFar),
          balanceDue: isReversed
            ? 0
            : r2(Math.max(0, bookingTotal - paidSoFar)),
          receivedInWindow: 0,
          paymentsInWindow: 0,
          bookingStatus: bk?.status || null,
          reversed: isReversed,
          tenders: {} as Record<string, number>,
        };
        partyBookingMap.set(p.bookingId, g);
      }
      g.receivedInWindow = r2(g.receivedInWindow + amount);
      g.paymentsInWindow += 1;
      g.tenders[p.tender] = r2((g.tenders[p.tender] || 0) + amount);

      // FIXED - a booking that's since been CANCELLED (today, that
      // only ever happens via voidParty auto-cancelling the walk-in
      // booking it created for a now-voided party) used to still
      // count its payment as real revenue here forever - the exact
      // "I voided the party but the money never left EOD" gap. Same
      // gross/reversed/net split cardCollection already uses
      // elsewhere in this file: excluded from the NET total (its
      // cash-drawer impact is reversed too - see
      // cashDrawerService.reverseMovementsForSource), but tracked
      // separately so a voided party's money is visibly accounted
      // for, not silently vanished.
      if ((p as any).Booking?.status === "cancelled") {
        partyRevenueReversedTotal += amount;
        partyRevenueReversedCount += 1;
        continue;
      }

      const tender = p.tender;
      if (!partyRevenueByTender[tender]) {
        partyRevenueByTender[tender] = { amount: 0, count: 0 };
      }
      partyRevenueByTender[tender].amount += amount;
      partyRevenueByTender[tender].count += 1;
    }
    const partyRevenueNetTotal =
      partyRevenueGrossTotal - partyRevenueReversedTotal;
    const partyRevenue = {
      // NET figures - same field names (total/count) the frontend
      // (EODFinancialSummary.jsx) and the PDF builders already read,
      // now correctly excluding voided/cancelled bookings' payments.
      total: r2(partyRevenueNetTotal),
      count: bookingPayments.length - partyRevenueReversedCount,
      byTender: partyRevenueByTender,
      // NEW - transparency on what got excluded and why, same spirit
      // as moneySaleReversedTotal/Count elsewhere in this report.
      grossTotal: r2(partyRevenueGrossTotal),
      reversedTotal: r2(partyRevenueReversedTotal),
      reversedCount: partyRevenueReversedCount,
      // NEW (additive only - every field above is unchanged) -
      // per-payment lines and per-party roll-up so the report can
      // explain WHO paid, for WHICH party, HOW, and what is still due.
      payments: partyPaymentRows,
      bookings: Array.from(partyBookingMap.values()),
    };

    // FIXED - party revenue now genuinely counted in Total Collection,
    // same as card collection and direct sale always were.
    // totalCollection (the GROSS hero figure) uses the gross total;
    // netTotalCollection uses partyRevenue.total, which is now the
    // NET-of-reversal figure (see above) - no longer always equal to
    // gross, now that a voided party's auto-booking can actually
    // reverse its payment.
    const totalCollection = grossTotalCollection + partyRevenue.grossTotal;
    const netTotalCollection =
      cardCollectionTotal + directSaleTotal + partyRevenue.total;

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

    // NEW - finalize the product lines (names resolved now that the
    // package lookup above has run).
    const productLines = [...productMap.values()]
      .map((p) => {
        const netQty = p.qty - p.reversedQty;
        const netAmount = p.grossAmount - p.reversedAmount;
        const unitAmount =
          p.packageId === null
            ? p.customUnit
            : p.qty > 0
              ? r2(p.grossAmount / p.qty)
              : 0;
        return {
          kind: p.kind,
          packageId: p.packageId,
          name: p.packageId
            ? (packageNameById.get(p.packageId) ?? "Unknown package")
            : p.name,
          discountPct: p.discountPct,
          unitAmount,
          qty: p.qty,
          reversedQty: p.reversedQty,
          netQty,
          grossAmount: r2(p.grossAmount),
          reversedAmount: r2(p.reversedAmount),
          netAmount: r2(netAmount),
        };
      })
      .sort((a, b) =>
        a.kind === b.kind
          ? b.netAmount - a.netAmount
          : a.kind === "new_card"
            ? -1
            : 1,
      );
    const productTotals = (kind: RechargeKind) => {
      const rows = productLines.filter((l) => l.kind === kind);
      return {
        qty: rows.reduce((s, l) => s + l.netQty, 0),
        amount: r2(rows.reduce((s, l) => s + l.netAmount, 0)),
      };
    };

    const withNetCount = (b: ModeBucket) => ({
      ...b,
      netCount: b.grossCount - b.reversedCount,
    });
    const kindShare = (b: ModeBucket) =>
      cardCollectionTotal > 0
        ? Number(((b.netAmount / cardCollectionTotal) * 100).toFixed(1))
        : 0;

    const financial = {
      cardCollection: {
        byMode: cardCollectionByMode,
        total: cardCollectionTotal,
        grossTotal: cardCollectionGrossTotal,
        // NEW - New Card Issue vs Recharge (same money as byMode above,
        // just sliced by kind - the two always add up to the same total)
        byKind: {
          newCard: {
            ...withNetCount(kindBuckets.new_card),
            sharePct: kindShare(kindBuckets.new_card),
          },
          recharge: {
            ...withNetCount(kindBuckets.recharge),
            sharePct: kindShare(kindBuckets.recharge),
          },
        },
        byKindAndMode: {
          newCard: kindByMode.new_card,
          recharge: kindByMode.recharge,
        },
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
      // NEW - product-wise qty, split New Card Issue / Recharge
      productBreakdown: {
        lines: productLines,
        totals: {
          newCard: productTotals("new_card"),
          recharge: productTotals("recharge"),
        },
      },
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
      // Same shape as before - now derived from discountBreakdown below
      // so the two numbers can never disagree.
      discounts: {
        total: r2(discountTotal),
        count: discountCount,
      },
      // NEW - empty rows when no discount was given that day (the PDF /
      // email / UI hide this whole section when hasDiscounts is false)
      discountBreakdown: {
        hasDiscounts: discountRows.length > 0,
        rows: discountRows,
        totals: {
          count: discountTotals.count,
          originalAmount: r2(discountTotals.originalAmount),
          discountAmount: r2(discountTotals.discountAmount),
          chargedAmount: r2(discountTotals.chargedAmount),
        },
      },
      // NEW (Phase D2) - which coupons were used, how many times, and
      // how much they took off - genuinely new, EOD had no coupon
      // section at all before this.
      couponUsage,
      packageSales: { total: packageSalesTotal, count: packageSalesCount },
      splitTender: { total: splitTenderTotal, count: splitTenderCount },
      // NEW - what each split payment really was (Cash / UPI / Card),
      // plus the cash that should physically be in the drawer.
      splitBreakdown: {
        cardCollection: splitCard,
        directSale: splitDirect,
        combined: {
          CASH: {
            amount: r2(splitCard.CASH.amount + splitDirect.CASH.amount),
            count: splitCard.CASH.count + splitDirect.CASH.count,
          },
          UPI: {
            amount: r2(splitCard.UPI.amount + splitDirect.UPI.amount),
            count: splitCard.UPI.count + splitDirect.UPI.count,
          },
          CARD: {
            amount: r2(splitCard.CARD.amount + splitDirect.CARD.amount),
            count: splitCard.CARD.count + splitDirect.CARD.count,
          },
        },
        rows: splitRows,
      },
      // NEW - "true" totals: every split payment dealt out into the
      // mode it was actually paid in, so Cash / UPI / Card here are the
      // real money by tender (e.g. Cash 20,000 + 600 from a split =
      // 20,600). Cash + UPI + Card + other + unallocated === total.
      trueByMode: {
        cardCollection: buildTrueByMode(cardCollectionByMode, splitCard),
        directSale: buildTrueByMode(directSaleByMode, splitDirect),
        combined: buildTrueByMode(
          mergeModeTables(cardCollectionByMode, directSaleByMode),
          {
            CASH: {
              amount: splitCard.CASH.amount + splitDirect.CASH.amount,
              count: splitCard.CASH.count + splitDirect.CASH.count,
            },
            UPI: {
              amount: splitCard.UPI.amount + splitDirect.UPI.amount,
              count: splitCard.UPI.count + splitDirect.UPI.count,
            },
            CARD: {
              amount: splitCard.CARD.amount + splitDirect.CARD.amount,
              count: splitCard.CARD.count + splitDirect.CARD.count,
            },
          },
        ),
      },
      cashInHand: {
        pureCash: r2(
          (cardCollectionByMode.CASH?.netAmount ?? 0) +
            (directSaleByMode.CASH?.netAmount ?? 0),
        ),
        cashFromSplit: r2(splitCard.CASH.amount + splitDirect.CASH.amount),
        total: r2(
          (cardCollectionByMode.CASH?.netAmount ?? 0) +
            (directSaleByMode.CASH?.netAmount ?? 0) +
            splitCard.CASH.amount +
            splitDirect.CASH.amount,
        ),
      },
      // NEW - money collected via booking_payments in this window
      // (party advances/balances) - now actually part of Total
      // Collection, see the comment above where totalCollection is
      // computed.
      partyRevenue,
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

    // NEW - card replacement list, built from reissue_fee transactions.
    // Customers are loaded WITHOUT an attribute list on purpose: if a
    // column is named differently than expected, we get undefined
    // instead of a SQL error that would take the whole report down.
    const reissueTxs = txs.filter((t) => t.type === "reissue_fee");
    const replacementCustomerIds = [
      ...new Set(
        reissueTxs
          .map((t) => (t.cardId ? customerIdByCard.get(t.cardId) : undefined))
          .filter((id): id is string => !!id),
      ),
    ];
    const replacementCustomers = replacementCustomerIds.length
      ? await Customer.findAll({
          where: { id: replacementCustomerIds, tenantId },
        })
      : [];
    const customerById = new Map(
      replacementCustomers.map((c) => [c.id, c as any]),
    );
    const cardReplacements = reissueTxs
      .map((t) => {
        const custId = t.cardId ? customerIdByCard.get(t.cardId) : undefined;
        const cust = custId ? customerById.get(custId) : undefined;
        return {
          at: t.createdAt,
          cardRef: t.cardId ? String(t.cardId).slice(0, 8).toUpperCase() : "—",
          customerName: cust?.name ?? "—",
          customerPhoneMasked: maskPhone(cust?.phone),
          processedBy: cashierNameOf(t),
          mode: t.paymentMode || "OTHER",
          fee: Number(t.finalAmount),
          reversed: !!(t as any).isReversed,
        };
      })
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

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
      cardReplacements, // NEW
    };

    // ---------- Parties created in this window ----------
    // FIXED - this used to just group party_card_assignments rows by
    // their free-text partyLabel and count them - "how many cards for
    // a label spelled exactly this way", nothing about which package,
    // what it cost, or whether a discount was given. Now reads the
    // real parties table directly (see party.service.ts /
    // 20261004180000-create-parties.ts) for the actual record: label,
    // category (birthday/anniversary/corporate/reunion/get-together/
    // other - not just birthdays), package used, card count, list
    // price, discount (amount AND %, with the reason a manager had to
    // give for it), and the final agreed total. A party's own
    // card_count/list_total/discount_amount/final_total are frozen at
    // creation and read from the parties row itself, never re-derived
    // by counting live cards.party_id links - so these numbers stay
    // exactly right even after every one of a party's physical cards
    // is later decommissioned and reused for something else entirely
    // (confirmed directly against a real database before relying on
    // this).
    const partyWhere: any = {
      tenantId,
      createdAt: { [Op.between]: [start, end] },
    };
    if (locationScope) partyWhere.locationId = { [Op.in]: locationScope };
    const partyRows = await Party.findAll({
      where: partyWhere,
      include: [
        { model: Package, attributes: ["id", "name"] },
        { model: User, as: "creator", attributes: ["id", "name"] },
      ],
      order: [["createdAt", "DESC"]],
    });
    const parties = partyRows.map((p: any) => {
      const listTotal = Number(p.listTotal);
      const discountAmount = Number(p.discountAmount);
      const discountPct =
        listTotal > 0
          ? Number(((discountAmount / listTotal) * 100).toFixed(2))
          : 0;
      return {
        id: p.id,
        label: p.label,
        category: p.category,
        packageName: p.Package?.name ?? null,
        cardCount: p.cardCount,
        unitPrice: Number(p.unitPrice),
        listTotal,
        discountAmount,
        discountPct,
        discountReason: p.discountReason,
        finalTotal: Number(p.finalTotal),
        createdByName: p.creator?.name ?? "—",
        status: p.status,
        // NEW - "open" = the bill can still change, "settled" = locked.
        // (A voided party is reported as "voided".) Lets the report show
        // which parties are still estimates.
        billingStatus:
          p.status === "voided"
            ? "voided"
            : (p as any).settledAt
              ? "settled"
              : "open",
        // NEW - no cap was put on how much a manager can discount a
        // party (the earlier agreed rule), but anything over 25%
        // surfaces loudly right here instead of quietly blending in
        // with everything else, so a super admin reviewing the day
        // actually sees it.
        highDiscount: discountPct > 25,
      };
    });
    const activeParties = parties.filter((p) => p.status === "active");
    const partyTotals = {
      count: activeParties.length,
      totalCards: activeParties.reduce((s, p) => s + p.cardCount, 0),
      totalListValue: r2(activeParties.reduce((s, p) => s + p.listTotal, 0)),
      totalDiscount: r2(
        activeParties.reduce((s, p) => s + p.discountAmount, 0),
      ),
      totalFinalValue: r2(activeParties.reduce((s, p) => s + p.finalTotal, 0)),
      highDiscountCount: activeParties.filter((p) => p.highDiscount).length,
      voidedCount: parties.length - activeParties.length,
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
    // `total` and `count` keep their old meaning (gross) so existing
    // consumers don't break; everything else is new.
    const staffBreakdown = [...staffMap.values()]
      .map((s) => ({
        cashierId: s.cashierId,
        cashierName: s.cashierName,
        total: r2(s.total),
        count: s.count,
        netTotal: r2(s.netTotal),
        reversedAmount: r2(s.reversedAmount),
        reversedCount: s.reversedCount,
        newCards: s.newCards,
        newCardAmount: r2(s.newCardAmount),
        recharges: s.recharges,
        rechargeAmount: r2(s.rechargeAmount),
        reissues: s.reissues,
        reissueAmount: r2(s.reissueAmount),
        byMode: Object.fromEntries(
          Object.entries(s.byMode).map(([m, v]) => [
            m,
            { amount: r2(v.amount), count: v.count },
          ]),
        ),
      }))
      .sort((a, b) => b.netTotal - a.netTotal);
    const staffTotals = staffBreakdown.reduce(
      (acc, s) => ({
        total: acc.total + s.total,
        netTotal: acc.netTotal + s.netTotal,
        count: acc.count + s.count,
        reversedAmount: acc.reversedAmount + s.reversedAmount,
        newCards: acc.newCards + s.newCards,
        recharges: acc.recharges + s.recharges,
        reissues: acc.reissues + s.reissues,
      }),
      {
        total: 0,
        netTotal: 0,
        count: 0,
        reversedAmount: 0,
        newCards: 0,
        recharges: 0,
        reissues: 0,
      },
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

    // ---------- G. Device ticket/gift stock alerts (Phase 5) ----------
    // NEW - a LIVE snapshot of which devices are currently at/below
    // their reorderLevel for ticket paper / gift stock - NOT scoped to
    // [start, end] like everything else in this report. "Low stock
    // right now" is a current-state fact (how much paper is left in
    // the machine today), not something that happened "during" the
    // EOD window - scoping it to the date range would make yesterday's
    // EOD show today's stock level, or hide a shortage that started
    // mid-range. locationScope (branch access) still applies, same as
    // every other section.
    const stockWhere: any = { tenantId };
    if (locationScope) stockWhere.locationId = { [Op.in]: locationScope };
    const allDeviceStock = await DeviceStock.findAll({
      where: stockWhere,
      include: [
        { model: Device, attributes: ["id", "name"] },
        { association: "item", attributes: ["id", "name", "category", "unit"] },
      ],
    });
    const deviceStockAlerts = (allDeviceStock as any[])
      .filter((row) => row.quantity <= row.reorderLevel)
      .map((row) => ({
        deviceId: row.deviceId,
        deviceName: row.Device?.name ?? "Unknown device",
        itemName: row.item?.name ?? "Unknown item",
        category: row.item?.category ?? null,
        unit: row.item?.unit ?? "pcs",
        quantity: row.quantity,
        reorderLevel: row.reorderLevel,
        outOfStock: row.quantity <= 0,
      }))
      .sort((a, b) => a.quantity - b.quantity);

    return {
      range: { start, end },
      financial,
      cardIssuance,
      // NEW - replaces the old label-grouped partyBookings with the
      // real parties table detail (see above).
      parties: { rows: parties, totals: partyTotals },
      // NEW (Phase D) - pure headcount, deliberately never folded
      // into any revenue figure (see the comment above where this is
      // computed).
      migrationInfo,
      gameReport,
      topGames,
      zeroRevenueMachines,
      gameCardByType,
      staffBreakdown,
      staffTotals, // NEW
      inventory,
      // NEW (Phase 5) - live low-stock alert list, see the comment
      // above where it's computed.
      deviceStockAlerts,
    };
  }
}
// hello
export default new EodService();
